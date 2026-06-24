import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET() {
  try {
    // 1. Check database connectivity
    let dbConnected = false;
    try {
      await prisma.$queryRawUnsafe('SELECT 1');
      dbConnected = true;
    } catch {
      dbConnected = false;
    }

    // 2. Get MQTT status from server metadata
    const serverMeta = (global as any).serverMeta;
    const mqttStatus = serverMeta?.getMqttStatus?.() || { connected: false, broker: 'unknown' };
    const socketClients = serverMeta?.getSocketClientCount?.() || 0;
    const uptimeMs = serverMeta?.startTime ? Date.now() - serverMeta.startTime : 0;

    // 3. Get last sensor reading timestamp
    const lastSensor = await prisma.sensorData.findFirst({
      orderBy: { timestamp: 'desc' },
      select: { timestamp: true }
    });

    // 4. Get device statuses summary
    const devices = await prisma.deviceStatus.findMany();
    const onlineDevices = devices.filter(d => d.isOnline).length;

    // 5. Get count of unread notifications
    const unreadNotifications = await prisma.notificationAlert.count({
      where: { read: false }
    });

    const overallStatus = dbConnected && mqttStatus.connected ? 'ok' : 
                          dbConnected ? 'degraded' : 'error';

    return NextResponse.json({
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: {
        ms: uptimeMs,
        human: formatUptime(uptimeMs)
      },
      mqtt: {
        connected: mqttStatus.connected,
        broker: mqttStatus.broker
      },
      database: {
        connected: dbConnected
      },
      socketio: {
        clientsConnected: socketClients
      },
      devices: {
        total: devices.length,
        online: onlineDevices,
        offline: devices.length - onlineDevices
      },
      lastSensorReading: lastSensor?.timestamp || null,
      unreadNotifications
    });
  } catch (error: any) {
    console.error('Health check error:', error);
    return NextResponse.json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: error.message
    }, { status: 500 });
  }
}

function formatUptime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`;
  if (hours > 0) return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}
