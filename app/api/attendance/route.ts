import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');

    // Access prisma from global (defined in server.js)
    const prisma = (global as any).prisma;
    if (!prisma) {
      return NextResponse.json({ error: 'Database tidak siap' }, { status: 500 });
    }

    const attendanceLogs = await prisma.attendance.findMany({
      take: limit,
      orderBy: { timestamp: 'desc' }
    });

    return NextResponse.json(attendanceLogs);
  } catch (error) {
    console.error('Failed to fetch attendance:', error);
    return NextResponse.json({ error: 'Gagal mengambil data presensi' }, { status: 500 });
  }
}
