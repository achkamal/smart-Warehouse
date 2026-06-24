require('dotenv').config();
const { createServer } = require('http');
const next = require('next');
const { Server } = require('socket.io');
const mqtt = require('mqtt');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const port = parseInt(process.env.PORT || '3000', 10);
const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

// Initialize database adapter for Prisma inside server.js
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Share pg pool and prisma client instances globally so Next.js API routes reuse them
global.prisma = prisma;
global.pgPool = pool;

// Track server start time for uptime
const serverStartTime = Date.now();

// Track last sensor timestamp for deduplication (2 second window)
let lastSensorTimestamp = 0;
let lastAlerts = { temp: 0, gas: 0, stock: 0, humidity: 0, weightAnomaly: 0 };

// =============================================
// WEIGHT VALIDATION ENGINE - State Tracking
// =============================================
let lastActualWeight = 0;           // Last weight reading from HX711 load cell
let lastWeightLogTimestamp = 0;     // Throttle weight logs (every 30 seconds)
let pendingVerifications = [];      // Transactions waiting for weight verification

// Track MQTT connection status
let mqttConnected = false;
let mqttBrokerUrl = '';

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    handle(req, res);
  });

  // Attach Socket.io
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST", "PUT", "DELETE"]
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket client connected: ${socket.id}`);

    // If client connects, send them the latest sensor reading immediately
    prisma.sensorData.findFirst({
      orderBy: { timestamp: 'desc' }
    }).then(latest => {
      if (latest) {
        socket.emit('sensors', {
          suhu: latest.suhu,
          kelembapan: latest.kelembapan,
          asap: latest.asap,
          beratTotal: latest.beratTotal
        });
      }
    }).catch(err => console.error("Error fetching latest sensor reading for client:", err));

    // Send MQTT connection status to newly connected client
    socket.emit('mqtt_status', { connected: mqttConnected, broker: mqttBrokerUrl });

    // Send device statuses to newly connected client
    prisma.deviceStatus.findMany().then(devices => {
      socket.emit('device_status', devices);
    }).catch(err => console.error("Error fetching device statuses:", err));

    socket.on('disconnect', () => {
      console.log(`Socket client disconnected: ${socket.id}`);
    });
  });

  // Expose socket.io server globally so API route handlers can broadcast events
  global.io = io;

  // Expose server metadata globally for health endpoint
  global.serverMeta = {
    startTime: serverStartTime,
    getMqttStatus: () => ({ connected: mqttConnected, broker: mqttBrokerUrl }),
    getSocketClientCount: () => io.engine.clientsCount || 0
  };

  // Expose weight validation state globally for API routes
  global.weightValidation = {
    getLastActualWeight: () => lastActualWeight,
    getPendingVerifications: () => pendingVerifications,
    addPendingVerification: (v) => pendingVerifications.push(v),
  };

  // ============================================
  // MQTT Client Setup with Multi-Topic Support
  // ============================================
  const brokerUrl = process.env.MQTT_BROKER_URL || 'mqtt://broker.hivemq.com:1883';
  mqttBrokerUrl = brokerUrl;
  console.log(`Connecting to MQTT broker at ${brokerUrl}...`);

  const mqttClient = mqtt.connect(brokerUrl, {
    reconnectPeriod: 5000,      // Auto-reconnect every 5 seconds
    connectTimeout: 10000,      // 10 second connection timeout
    clean: true,
    clientId: `smartwarehouse_${Date.now()}`
  });

  // Expose MQTT client globally for API routes to publish commands
  global.mqttClient = mqttClient;

  // MQTT Topics to subscribe
  const MQTT_TOPICS = [
    'gudang/sensors',         // Sensor telemetry data
    'gudang/device/status',   // IoT device online/offline status
    'gudang/alerts',          // Direct alerts from hardware devices
    'warehouse/sensors',      // From ESP32
    'warehouse/rfid',         // From ESP32
    'warehouse/alert'         // From ESP32
  ];

  mqttClient.on('connect', () => {
    mqttConnected = true;
    console.log('Connected to MQTT Broker.');

    // Subscribe to all topics
    mqttClient.subscribe(MQTT_TOPICS, (err) => {
      if (!err) {
        console.log(`Subscribed to MQTT topics: ${MQTT_TOPICS.join(', ')}`);
      } else {
        console.error('MQTT Subscription error:', err);
      }
    });

    // Broadcast MQTT status to all socket clients
    io.emit('mqtt_status', { connected: true, broker: brokerUrl });
  });

  mqttClient.on('reconnect', () => {
    console.log('MQTT: Attempting reconnection...');
  });

  mqttClient.on('close', () => {
    mqttConnected = false;
    console.log('MQTT: Connection closed.');
    io.emit('mqtt_status', { connected: false, broker: brokerUrl });
  });

  mqttClient.on('offline', () => {
    mqttConnected = false;
    console.log('MQTT: Client went offline.');
    io.emit('mqtt_status', { connected: false, broker: brokerUrl });
  });

  // ============================================
  // MQTT Message Handler (Multi-Topic)
  // ============================================
  mqttClient.on('message', async (topic, message) => {
    const raw = message.toString();
    console.log(`MQTT [${topic}]:`, raw);

    try {
      const payload = JSON.parse(raw);

      // Log inbound MQTT message for audit
      await prisma.mqttLog.create({
        data: {
          direction: 'inbound',
          topic,
          payload: raw
        }
      }).catch(err => console.error('Failed to log MQTT message:', err));

      // ---- Topic: gudang/sensors ----
      if (topic === 'gudang/sensors') {
        await handleSensorMessage(payload, io);
      }

      else if (topic === 'warehouse/sensors') {
        // Map ESP32 payload {"weight": x, "stock": y, "temperature": z, "gas": w}
        const mappedPayload = {
          berat: payload.weight,
          stock: payload.stock,
          suhu: payload.temperature,
          asap: payload.gas > 300, // matched with ESP32 threshold
          kelembapan: 50 // default since ESP32 didn't send humidity yet
        };
        await handleSensorMessage(mappedPayload, io);
      }

      // ---- Topic: gudang/device/status ----
      else if (topic === 'gudang/device/status') {
        await handleDeviceStatusMessage(payload, io);
      }

      // ---- Topic: gudang/alerts OR warehouse/alert ----
      else if (topic === 'gudang/alerts' || topic === 'warehouse/alert') {
        await handleDeviceAlert(payload, io);
      }

      // ---- Topic: warehouse/rfid (ESP32) ----
      else if (topic === 'warehouse/rfid') {
        // Expected payload: { uid: "...", name: "..." }
        const uid = payload.uid;
        const scanName = payload.name;
        
        if (uid) {
          // Look up employee by RFID UID
          const employee = await prisma.employee.findUnique({
            where: { rfidUid: uid }
          });
          
          const employeeId = employee ? employee.id : null;
          const employeeName = employee ? employee.name : scanName || "Tidak Dikenal";
          
          // Get start of today to only check today's attendance
          const startOfToday = new Date();
          startOfToday.setHours(0, 0, 0, 0);

          // Find the last attendance log for this UID today
          const lastLog = await prisma.attendance.findFirst({
            where: { 
              uid,
              timestamp: { gte: startOfToday }
            },
            orderBy: { timestamp: 'desc' }
          });

          // Toggle logic: If last was Masuk, then Keluar. Otherwise Masuk.
          const nextType = (lastLog && lastLog.type === "Masuk") ? "Keluar" : "Masuk";

          // Save the new attendance log
          const newAttendance = await prisma.attendance.create({
            data: {
              employeeId,
              employeeName,
              uid,
              type: nextType
            }
          });

          // Publish back to MQTT so ESP32 can display the name
          if (global.mqttClient) {
            global.mqttClient.publish('warehouse/rfid/response', JSON.stringify({
              uid: uid,
              name: employeeName
            }));
          }

          // Broadcast attendance update specifically
          io.emit('attendance_update', newAttendance);
        }

        // Still broadcast raw scan for other UI components (like quick login/scanner)
        io.emit('rfid_scan', payload);
      }

    } catch (err) {
      console.error(`Error processing MQTT message on topic ${topic}:`, err);
    }
  });

  mqttClient.on('error', (err) => {
    mqttConnected = false;
    console.warn('MQTT connection error (using simulation fallback):', err.message);
  });

  // ============================================
  // Sensor Message Handler
  // ============================================
  async function handleSensorMessage(payload, io) {
    const now = Date.now();

    // Deduplication: skip if same reading within 2 seconds
    if (now - lastSensorTimestamp < 2000) {
      console.log('MQTT sensor message deduplicated (within 2s window).');
      return;
    }
    lastSensorTimestamp = now;

    // Berat bisa datang dari 2 sumber:
    // 1. Langsung dari HX711 load cell ESP32 (field "berat" di payload)
    // 2. Dihitung dari inventory items di database (fallback)
    let beratTotal;
    let isFromLoadCell = false;
    if (payload.berat !== undefined) {
      // Data berat langsung dari load cell hardware
      beratTotal = parseFloat(payload.berat);
      isFromLoadCell = true;
      console.log(`Berat dari HX711 load cell: ${beratTotal} kg`);
    } else {
      // Fallback: hitung dari database
      const items = await prisma.inventoryItem.findMany();
      beratTotal = items.reduce((acc, curr) => acc + curr.quantity * curr.unitWeight, 0);
    }

    // Track actual weight from load cell for validation engine
    if (isFromLoadCell) {
      lastActualWeight = beratTotal;
    }

    const suhu = (payload.suhu !== undefined && !isNaN(parseFloat(payload.suhu))) ? parseFloat(payload.suhu) : 26.8;
    const kelembapan = (payload.kelembapan !== undefined && !isNaN(parseInt(payload.kelembapan))) ? parseInt(payload.kelembapan) : 58;
    const asap = !!payload.asap;

    // Log sensor reading to database
    await prisma.sensorData.create({
      data: { suhu, kelembapan, asap, beratTotal }
    });

    // Broadcast to all socket clients
    io.emit('sensors', { suhu, kelembapan, asap, beratTotal });

    // =============================================
    // WEIGHT VALIDATION ENGINE - Cross-Validation
    // =============================================
    if (isFromLoadCell) {
      await performWeightValidation(beratTotal, now, io);
      await checkPendingTransactionVerifications(beratTotal, now, io);
    }

    // ---- Automated Notifications ----

    // Throttle interval for alerts (60 seconds)
    const ALERT_COOLDOWN = 60000;

    // Temperature alerts
    if (suhu > 40 && (now - lastAlerts.temp > ALERT_COOLDOWN)) {
      lastAlerts.temp = now;
      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}-temp-crit`,
          title: "SUHU CRITICAL!",
          message: `Sensor mendeteksi suhu ruangan gudang mencapai ${suhu.toFixed(1)}°C.`,
          type: "danger"
        }
      });
      io.emit('notification', alert);
    } else if (suhu > 35 && (now - lastAlerts.temp > ALERT_COOLDOWN)) {
      lastAlerts.temp = now;
      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}-temp-warm`,
          title: "Suhu Hangat",
          message: `Suhu ruangan meningkat ke ${suhu.toFixed(1)}°C.`,
          type: "warning"
        }
      });
      io.emit('notification', alert);
    }

    // Smoke/gas alert
    if (asap && (now - lastAlerts.gas > ALERT_COOLDOWN)) {
      lastAlerts.gas = now;
      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}-smoke`,
          title: "BAHAYA ASAP!",
          message: "ASAP/GAS MENCOLOK TERDETEKSI DI DALAM GUDANG!",
          type: "danger"
        }
      });
      io.emit('notification', alert);
    }

    // Stock alert (from ESP32 load cell)
    if (payload.stock !== undefined && payload.stock < 5 && (now - lastAlerts.stock > ALERT_COOLDOWN)) {
      lastAlerts.stock = now;
      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}-stock-low`,
          title: "Kekurangan Stock Fisik!",
          message: `Sensor beban mendeteksi sisa stok barang di rak hanya ${payload.stock} unit (kurang dari batas aman).`,
          type: "warning"
        }
      });
      io.emit('notification', alert);
    }

    // Humidity alerts
    if (kelembapan < 30 && (now - lastAlerts.humidity > ALERT_COOLDOWN)) {
      lastAlerts.humidity = now;
      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}-hum-low`,
          title: "Kelembapan Rendah",
          message: `Kelembapan udara turun ke ${kelembapan}%. Risiko debu dan kelistrikan statis meningkat.`,
          type: "warning"
        }
      });
      io.emit('notification', alert);
    } else if (kelembapan > 75 && (now - lastAlerts.humidity > ALERT_COOLDOWN)) {
      lastAlerts.humidity = now;
      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}-hum-high`,
          title: "Kelembapan Tinggi",
          message: `Kelembapan udara naik ke ${kelembapan}%. Risiko jamur dan korosi pada barang.`,
          type: "warning"
        }
      });
      io.emit('notification', alert);
    }
  }

  // ============================================
  // Weight Validation Engine - Core Function
  // ============================================
  async function performWeightValidation(actualWeight, now, io) {
    // Throttle weight logs: only log every 30 seconds
    if (now - lastWeightLogTimestamp < 30000) return;
    lastWeightLogTimestamp = now;

    // Calculate expected weight from database inventory
    const items = await prisma.inventoryItem.findMany();
    const expectedWeight = items.reduce((acc, curr) => acc + curr.quantity * curr.unitWeight, 0);

    const deviation = actualWeight - expectedWeight;
    const deviationPct = expectedWeight > 0 ? (Math.abs(deviation) / expectedWeight) * 100 : 0;

    // Determine validation status based on deviation percentage
    let status = 'normal';
    if (deviationPct > 15) status = 'critical';
    else if (deviationPct > 5) status = 'anomaly';
    else if (deviationPct > 2) status = 'warning';

    // Log to WeightLog
    await prisma.weightLog.create({
      data: {
        actualWeight,
        expectedWeight,
        deviation,
        deviationPct,
        status
      }
    });

    // Build validation data for broadcast
    const validationData = {
      actualWeight,
      expectedWeight,
      deviation,
      deviationPct: parseFloat(deviationPct.toFixed(2)),
      status,
      timestamp: new Date().toISOString()
    };

    // Broadcast to all socket clients
    io.emit('weight_validation', validationData);

    // If anomaly detected, create anomaly record & alert
    const ANOMALY_COOLDOWN = 300000; // 5 minutes between anomaly alerts
    if (status !== 'normal' && (now - lastAlerts.weightAnomaly > ANOMALY_COOLDOWN)) {
      lastAlerts.weightAnomaly = now;

      let severity = status;
      let message = '';

      if (deviation > 0) {
        // Actual > Expected: surplus (barang belum di-scan masuk)
        severity = 'surplus';
        message = `Berat fisik (${actualWeight.toFixed(1)} kg) LEBIH BERAT ${Math.abs(deviation).toFixed(1)} kg dari stok sistem (${expectedWeight.toFixed(1)} kg). Kemungkinan ada barang masuk yang belum di-scan.`;
      } else {
        // Actual < Expected: barang hilang/belum di-scan keluar
        message = `Berat fisik (${actualWeight.toFixed(1)} kg) LEBIH RINGAN ${Math.abs(deviation).toFixed(1)} kg dari stok sistem (${expectedWeight.toFixed(1)} kg). Kemungkinan ada barang keluar yang tidak tercatat.`;
      }

      const anomaly = await prisma.weightAnomaly.create({
        data: {
          actualWeight,
          expectedWeight,
          deviation,
          deviationPct,
          severity,
          message
        }
      });

      // Create notification alert
      const alertType = status === 'critical' ? 'danger' : 'warning';
      const alertTitle = deviation > 0
        ? 'Surplus Berat Terdeteksi'
        : 'Kekurangan Berat Terdeteksi';

      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}-weight`,
          title: alertTitle,
          message: message,
          type: alertType
        }
      });
      io.emit('notification', alert);
      io.emit('weight_anomaly', anomaly);
    }
  }

  // ============================================
  // Transaction Verification - Post-Scan Check
  // ============================================
  async function checkPendingTransactionVerifications(actualWeight, now, io) {
    if (pendingVerifications.length === 0) return;

    const VERIFICATION_WINDOW = 60000; // 60 seconds to verify
    const WEIGHT_TOLERANCE = 2.0;      // 2 kg tolerance for load cell accuracy

    const stillPending = [];

    for (const pv of pendingVerifications) {
      const elapsed = now - pv.createdAt;

      // If within verification window, check weight
      if (elapsed < VERIFICATION_WINDOW) {
        const weightDelta = Math.abs(actualWeight - pv.expectedWeightAfter);

        if (weightDelta <= WEIGHT_TOLERANCE) {
          // Weight matches expected! Transaction verified ✅
          await prisma.transaction.update({
            where: { id: pv.transactionId },
            data: {
              verificationStatus: 'verified',
              weightAfter: actualWeight
            }
          });

          io.emit('transaction_verified', {
            transactionId: pv.transactionId,
            status: 'verified',
            weightAfter: actualWeight
          });

          console.log(`Transaction ${pv.transactionId} VERIFIED (weight delta: ${weightDelta.toFixed(2)} kg)`);
        } else {
          // Still waiting - keep in pending
          stillPending.push(pv);
        }
      } else {
        // Verification window expired - mark as unverified
        await prisma.transaction.update({
          where: { id: pv.transactionId },
          data: {
            verificationStatus: 'unverified',
            weightAfter: actualWeight
          }
        });

        io.emit('transaction_verified', {
          transactionId: pv.transactionId,
          status: 'unverified',
          weightAfter: actualWeight
        });

        // Create alert for unverified transaction
        const alert = await prisma.notificationAlert.create({
          data: {
            id: `NT-${Date.now()}-txv`,
            title: 'Transaksi Tidak Terverifikasi',
            message: `Transaksi ${pv.transactionId} tidak terverifikasi oleh sensor berat. Berat aktual tidak sesuai harapan.`,
            type: 'warning'
          }
        });
        io.emit('notification', alert);

        console.log(`Transaction ${pv.transactionId} UNVERIFIED (expired, weight delta: ${Math.abs(actualWeight - pv.expectedWeightAfter).toFixed(2)} kg)`);
      }
    }

    pendingVerifications = stillPending;
  }

  // ============================================
  // Device Status Message Handler
  // ============================================
  async function handleDeviceStatusMessage(payload, io) {
    // Expected payload: { deviceId, deviceName, type, isOnline, battery? }
    const { deviceId, deviceName, type, isOnline, battery } = payload;

    if (!deviceId) {
      console.warn('Device status message missing deviceId');
      return;
    }

    const device = await prisma.deviceStatus.upsert({
      where: { deviceId },
      create: {
        deviceId,
        deviceName: deviceName || `Device ${deviceId}`,
        type: type || 'unknown',
        isOnline: !!isOnline,
        battery: battery != null ? parseInt(battery) : null,
        lastSeen: new Date()
      },
      update: {
        isOnline: !!isOnline,
        battery: battery != null ? parseInt(battery) : null,
        lastSeen: new Date(),
        ...(deviceName && { deviceName }),
        ...(type && { type })
      }
    });

    // Broadcast device status to all socket clients
    const allDevices = await prisma.deviceStatus.findMany();
    io.emit('device_status', allDevices);

    // If device went offline, create a notification
    if (!isOnline) {
      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}-dev`,
          title: "Perangkat Offline",
          message: `${device.deviceName} (${device.deviceId}) tidak terhubung ke jaringan.`,
          type: "warning"
        }
      });
      io.emit('notification', alert);
    }
  }

  // ============================================
  // Direct Device Alert Handler
  // ============================================
  async function handleDeviceAlert(payload, io) {
    let title = payload.title || "Alert dari Perangkat";
    let message = payload.message || "Perangkat IoT mengirim peringatan.";
    let type = payload.type || "danger";

    if (payload.type === "gas" && payload.status === "danger") {
      title = "Peringatan Fisik: ASAP!";
      message = "Sensor MQ2 perangkat keras mendeteksi gas berbahaya!";
      type = "danger";
    }

    const alert = await prisma.notificationAlert.create({
      data: {
        id: `NT-${Date.now()}-hw`,
        title,
        message,
        type
      }
    });
    io.emit('notification', alert);
  }

  // ============================================
  // Start HTTP Server
  // ============================================
  httpServer.listen(port, () => {
    console.log(`> Smart Warehouse Server running at http://localhost:${port}`);
  });
}).catch(err => {
  console.error("Failed to start custom server:", err);
  process.exit(1);
});
