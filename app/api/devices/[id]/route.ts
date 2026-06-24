import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.deviceStatus.findUnique({
      where: { id }
    });

    if (!existing) {
      return NextResponse.json({ error: 'Perangkat tidak ditemukan.' }, { status: 404 });
    }

    const updated = await prisma.deviceStatus.update({
      where: { id },
      data: {
        ...(body.deviceName !== undefined && { deviceName: body.deviceName }),
        ...(body.type !== undefined && { type: body.type }),
        ...(body.isOnline !== undefined && { isOnline: body.isOnline }),
        ...(body.battery !== undefined && { battery: body.battery }),
        lastSeen: new Date()
      }
    });

    // Broadcast device list update
    if ((global as any).io) {
      const allDevices = await prisma.deviceStatus.findMany({ orderBy: { lastSeen: 'desc' } });
      (global as any).io.emit('device_status', allDevices);
    }

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error('Update device error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui perangkat.' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await prisma.deviceStatus.findUnique({
      where: { id }
    });

    if (!existing) {
      return NextResponse.json({ error: 'Perangkat tidak ditemukan.' }, { status: 404 });
    }

    await prisma.deviceStatus.delete({
      where: { id }
    });

    // Broadcast device list update
    if ((global as any).io) {
      const allDevices = await prisma.deviceStatus.findMany({ orderBy: { lastSeen: 'desc' } });
      (global as any).io.emit('device_status', allDevices);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete device error:', error);
    return NextResponse.json({ error: 'Gagal menghapus perangkat.' }, { status: 500 });
  }
}
