import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET() {
  try {
    const devices = await prisma.deviceStatus.findMany({
      orderBy: { lastSeen: 'desc' }
    });
    return NextResponse.json(devices);
  } catch (error) {
    console.error('Get devices error:', error);
    return NextResponse.json({ error: 'Gagal mengambil data perangkat.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { deviceId, deviceName, type } = body;

    if (!deviceId || !deviceName || !type) {
      return NextResponse.json(
        { error: 'Device ID, nama perangkat, dan tipe harus diisi.' },
        { status: 400 }
      );
    }

    // Check if device already exists
    const existing = await prisma.deviceStatus.findUnique({
      where: { deviceId }
    });

    if (existing) {
      return NextResponse.json(
        { error: `Perangkat dengan ID "${deviceId}" sudah terdaftar.` },
        { status: 409 }
      );
    }

    const newDevice = await prisma.deviceStatus.create({
      data: {
        deviceId,
        deviceName,
        type,
        isOnline: false,
        lastSeen: new Date()
      }
    });

    // Broadcast device list update
    if ((global as any).io) {
      const allDevices = await prisma.deviceStatus.findMany({ orderBy: { lastSeen: 'desc' } });
      (global as any).io.emit('device_status', allDevices);
    }

    return NextResponse.json(newDevice);
  } catch (error: any) {
    console.error('Create device error:', error);
    return NextResponse.json({ error: 'Gagal mendaftarkan perangkat.' }, { status: 500 });
  }
}
