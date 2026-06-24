require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding database...');

  // 1. Clean existing records
  await prisma.mqttLog.deleteMany();
  await prisma.deviceStatus.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.notificationAlert.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.sensorData.deleteMany();

  // 2. Seed Employees
  const employees = [
    { id: "EMP-001", name: "Budi Santoso", email: "budi@smartwarehouse.com", phone: "081234567890", role: "Admin", status: "Aktif", password: "123" },
    { id: "EMP-002", name: "Siti Rahma", email: "siti@smartwarehouse.com", phone: "089876543210", role: "Pegawai", status: "Aktif", password: "123" },
    { id: "EMP-003", name: "Agus Wijaya", email: "agus@smartwarehouse.com", phone: "085544332211", role: "Pegawai", status: "Aktif", password: "123" },
    { id: "EMP-004", name: "Rian Saputra", email: "rian@smartwarehouse.com", phone: "082233445566", role: "Pegawai", status: "Nonaktif", password: "123" }
  ];

  for (const emp of employees) {
    await prisma.employee.create({ data: emp });
  }
  console.log('Seeded employees.');

  // 3. Seed Inventory Items
  const items = [
    { id: "1", name: "Semen Padang", sku: "QR-SEMEN-001", category: "Bahan Bangunan", quantity: 120, unitWeight: 50, totalWeight: 6000, location: "Gudang Utama A1", status: "In Stock", minStock: 20 },
    { id: "2", name: "Besi Beton 12mm", sku: "QR-BESI-002", category: "Logam & Konstruksi", quantity: 180, unitWeight: 9, totalWeight: 1620, location: "Gudang Utama B3", status: "In Stock", minStock: 30 },
    { id: "3", name: "Kabel Tembaga Roll", sku: "QR-TEMBAGA-003", category: "Kelistrikan", quantity: 15, unitWeight: 20, totalWeight: 300, location: "Rak Komponen C2", status: "Low Stock", minStock: 20 },
    { id: "4", name: "Baja WF 150 (6m)", sku: "QR-BAJA-004", category: "Logam & Konstruksi", quantity: 0, unitWeight: 84, totalWeight: 0, location: "Yard Area D", status: "Empty", minStock: 5 },
    { id: "5", name: "Cat Tembok Putih 20L", sku: "QR-CAT-005", category: "Finishing", quantity: 45, unitWeight: 25, totalWeight: 1125, location: "Gudang Cairan B5", status: "In Stock", minStock: 10 }
  ];

  for (const item of items) {
    await prisma.inventoryItem.create({ data: item });
  }
  console.log('Seeded inventory items.');

  // 4. Seed Transactions
  const transactions = [
    { id: "TX-001", type: "Masuk", itemSku: "QR-SEMEN-001", itemName: "Semen Padang", quantity: 50, weight: 2500, operatorName: "Siti Rahma", timestamp: new Date("2026-06-03T08:30:15Z") },
    { id: "TX-002", type: "Masuk", itemSku: "QR-BESI-002", itemName: "Besi Beton 12mm", quantity: 100, weight: 900, operatorName: "Agus Wijaya", timestamp: new Date("2026-06-03T09:15:42Z") },
    { id: "TX-003", type: "Keluar", itemSku: "QR-TEMBAGA-003", itemName: "Kabel Tembaga Roll", quantity: 10, weight: 200, operatorName: "Siti Rahma", timestamp: new Date("2026-06-03T10:45:00Z") },
    { id: "TX-004", type: "Keluar", itemSku: "QR-SEMEN-001", itemName: "Semen Padang", quantity: 20, weight: 1000, operatorName: "Agus Wijaya", timestamp: new Date("2026-06-03T11:20:10Z") }
  ];

  for (const tx of transactions) {
    await prisma.transaction.create({ data: tx });
  }
  console.log('Seeded transactions.');

  // 5. Seed Notifications
  const notifications = [
    { id: "NT-001", title: "Sistem Aktif", message: "Smart Warehouse IoT Monitor berhasil berjalan.", type: "success", timestamp: new Date("2026-06-03T08:00:00Z"), read: true },
    { id: "NT-002", title: "Stok Menipis", message: "Kabel Tembaga Roll (QR-TEMBAGA-003) di bawah batas minimum.", type: "warning", timestamp: new Date("2026-06-03T10:45:00Z"), read: false }
  ];

  for (const note of notifications) {
    await prisma.notificationAlert.create({ data: note });
  }
  console.log('Seeded notification alerts.');

  // 6. Seed initial Sensor Data
  await prisma.sensorData.create({
    data: {
      suhu: 26.8,
      kelembapan: 58,
      asap: false,
      beratTotal: 9045, // Semen Padang(6000) + Besi Beton(1620) + Tembaga(300) + Cat(1125)
      timestamp: new Date()
    }
  });
  console.log('Seeded initial sensor data.');

  // 7. Seed IoT Devices
  const devices = [
    { deviceId: "DHT22-001", deviceName: "Sensor Suhu & Kelembapan - Gudang Utama", type: "sensor_suhu", isOnline: true, battery: 92 },
    { deviceId: "MQ2-001", deviceName: "Sensor Asap & Gas - Gudang Utama", type: "sensor_asap", isOnline: true, battery: 87 },
    { deviceId: "HX711-001", deviceName: "Load Cell Berat - Rak A1", type: "sensor_berat", isOnline: true, battery: null },
    { deviceId: "HX711-002", deviceName: "Load Cell Berat - Rak B3", type: "sensor_berat", isOnline: false, battery: null },
    { deviceId: "ESP32-CAM-001", deviceName: "QR Scanner Camera - Pintu Masuk", type: "qr_scanner", isOnline: true, battery: null }
  ];

  for (const device of devices) {
    await prisma.deviceStatus.create({ data: device });
  }
  console.log('Seeded IoT devices.');

  // 8. Seed initial MQTT Logs
  const mqttLogs = [
    { direction: "inbound", topic: "gudang/sensors", payload: JSON.stringify({ suhu: 26.8, kelembapan: 58, asap: false }), timestamp: new Date() },
    { direction: "inbound", topic: "gudang/device/status", payload: JSON.stringify({ deviceId: "DHT22-001", isOnline: true, battery: 92 }), timestamp: new Date() }
  ];

  for (const log of mqttLogs) {
    await prisma.mqttLog.create({ data: log });
  }
  console.log('Seeded MQTT logs.');

  console.log('Database seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
