import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET() {
  try {
    // 1. Get latest reading
    const current = await prisma.sensorData.findFirst({
      orderBy: { timestamp: 'desc' }
    });

    // If no readings, return default mock
    const defaultSensors = {
      suhu: 26.8,
      kelembapan: 58,
      asap: false,
      beratTotal: 0
    };

    // Calculate current total weight from items database
    const items = await prisma.inventoryItem.findMany();
    const currentWeight = items.reduce((acc, curr) => acc + curr.quantity * curr.unitWeight, 0);

    const activeSensors = current ? {
      suhu: current.suhu,
      kelembapan: current.kelembapan,
      asap: current.asap,
      beratTotal: currentWeight
    } : { ...defaultSensors, beratTotal: currentWeight };

    // 2. Fetch history (last 6 logs) for charts, sorted chronologically
    const historyLogs = await prisma.sensorData.findMany({
      take: 6,
      orderBy: { timestamp: 'desc' }
    });
    // Reverse to chronological order
    historyLogs.reverse();

    // Map logs to format required by chart
    const history = historyLogs.map(log => {
      const timeStr = new Date(log.timestamp).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      return {
        label: timeStr,
        suhu: log.suhu,
        kelembapan: log.kelembapan
      };
    });

    // If history is empty, populate with some default timeline entries
    if (history.length === 0) {
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const time = new Date(now.getTime() - i * 60 * 60 * 1000);
        const timeStr = time.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });
        history.push({
          label: timeStr,
          suhu: 25.0 + Math.random() * 3,
          kelembapan: 55 + Math.floor(Math.random() * 10)
        });
      }
    }

    // 3. Compute distributions: sum totalWeight group by category
    const categorySum = await prisma.inventoryItem.groupBy({
      by: ['category'],
      _sum: {
        totalWeight: true
      }
    });

    // Make list of categories distributions
    const distribution = categorySum.map(group => ({
      category: group.category,
      weight: group._sum.totalWeight || 0
    }));

    return NextResponse.json({
      current: activeSensors,
      history,
      distribution
    });
  } catch (error) {
    console.error("Get sensors telemetry error:", error);
    return NextResponse.json({ error: 'Gagal mengambil telemetri sensor.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { suhu, kelembapan, asap } = body;

    if (suhu === undefined || kelembapan === undefined || asap === undefined) {
      return NextResponse.json({ error: 'Data suhu, kelembapan, dan asap harus diisi.' }, { status: 400 });
    }

    // Calculate total weight from items database
    const items = await prisma.inventoryItem.findMany();
    const beratTotal = items.reduce((acc, curr) => acc + curr.quantity * curr.unitWeight, 0);

    const suhuVal = parseFloat(suhu);
    const kelembapanVal = parseInt(kelembapan);
    const asapVal = !!asap;

    // Log telemetry record
    const log = await prisma.sensorData.create({
      data: {
        suhu: suhuVal,
        kelembapan: kelembapanVal,
        asap: asapVal,
        beratTotal
      }
    });

    // Broadcast to all Socket.io clients
    if ((global as any).io) {
      (global as any).io.emit('sensors', { suhu: suhuVal, kelembapan: kelembapanVal, asap: asapVal, beratTotal });
    }

    // Automated warnings trigger
    if (suhuVal > 40) {
      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}`,
          title: "SUHU CRITICAL!",
          message: `Sensor mendeteksi suhu ruangan gudang mencapai ${suhuVal.toFixed(1)}°C.`,
          type: "danger"
        }
      });
      if ((global as any).io) (global as any).io.emit('notification', alert);
    } else if (suhuVal > 35) {
      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}`,
          title: "Suhu Hangat",
          message: `Suhu ruangan meningkat ke ${suhuVal.toFixed(1)}°C.`,
          type: "warning"
        }
      });
      if ((global as any).io) (global as any).io.emit('notification', alert);
    }

    if (asapVal) {
      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}`,
          title: "BAHAYA ASAP!",
          message: "ASAP/GAS MENCOLOK TERDETEKSI DI DALAM GUDANG!",
          type: "danger"
        }
      });
      if ((global as any).io) (global as any).io.emit('notification', alert);
    }

    return NextResponse.json(log);
  } catch (error: any) {
    console.error("Post sensor update error:", error);
    return NextResponse.json({ error: 'Gagal memperbarui sensor.' }, { status: 500 });
  }
}
