import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET() {
  try {
    const anomalies = await prisma.weightAnomaly.findMany({
      orderBy: { timestamp: 'desc' },
      take: 50
    });
    return NextResponse.json(anomalies);
  } catch (error) {
    console.error("Get weight anomalies error:", error);
    return NextResponse.json({ error: 'Gagal mengambil data anomali berat.' }, { status: 500 });
  }
}

// PATCH to resolve an anomaly
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, resolvedBy } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID anomali harus diisi.' }, { status: 400 });
    }

    const updated = await prisma.weightAnomaly.update({
      where: { id },
      data: {
        resolved: true,
        resolvedBy: resolvedBy || 'Admin',
        resolvedAt: new Date()
      }
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Resolve anomaly error:", error);
    return NextResponse.json({ error: 'Gagal menyelesaikan anomali.' }, { status: 500 });
  }
}
