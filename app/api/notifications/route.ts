import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET() {
  try {
    const alerts = await prisma.notificationAlert.findMany({
      orderBy: { timestamp: 'desc' }
    });
    return NextResponse.json(alerts);
  } catch (error) {
    console.error("Get notifications error:", error);
    return NextResponse.json({ error: 'Gagal mengambil notifikasi.' }, { status: 500 });
  }
}

export async function POST() {
  try {
    // Mark all notifications as read
    await prisma.notificationAlert.updateMany({
      data: { read: true }
    });

    const updatedAlerts = await prisma.notificationAlert.findMany({
      orderBy: { timestamp: 'desc' }
    });

    return NextResponse.json(updatedAlerts);
  } catch (error) {
    console.error("Mark notifications read error:", error);
    return NextResponse.json({ error: 'Gagal menandai notifikasi.' }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    // Clear all notifications
    await prisma.notificationAlert.deleteMany();

    return NextResponse.json([]);
  } catch (error) {
    console.error("Clear notifications error:", error);
    return NextResponse.json({ error: 'Gagal menghapus notifikasi.' }, { status: 500 });
  }
}
