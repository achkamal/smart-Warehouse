import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const hours = parseInt(searchParams.get('hours') || '24');
    const limit = Math.min(parseInt(searchParams.get('limit') || '100'), 500); // Max 500

    // Calculate the "since" timestamp
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    // Fetch sensor history within the time window
    const sensorHistory = await prisma.sensorData.findMany({
      where: {
        timestamp: { gte: since }
      },
      orderBy: { timestamp: 'asc' },
      take: limit
    });

    // Format each entry for charts
    const data = sensorHistory.map(entry => ({
      id: entry.id,
      suhu: entry.suhu,
      kelembapan: entry.kelembapan,
      asap: entry.asap,
      beratTotal: entry.beratTotal,
      timestamp: entry.timestamp,
      label: new Date(entry.timestamp).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      })
    }));

    // Compute basic statistics
    const stats = data.length > 0
      ? {
          avgSuhu: parseFloat((data.reduce((s, d) => s + d.suhu, 0) / data.length).toFixed(1)),
          avgKelembapan: Math.round(data.reduce((s, d) => s + d.kelembapan, 0) / data.length),
          maxSuhu: parseFloat(Math.max(...data.map(d => d.suhu)).toFixed(1)),
          minSuhu: parseFloat(Math.min(...data.map(d => d.suhu)).toFixed(1)),
          maxKelembapan: Math.max(...data.map(d => d.kelembapan)),
          minKelembapan: Math.min(...data.map(d => d.kelembapan)),
          smokeEvents: data.filter(d => d.asap).length
        }
      : null;

    return NextResponse.json({
      hours,
      limit,
      since: since.toISOString(),
      count: data.length,
      stats,
      data
    });
  } catch (error: any) {
    console.error('Sensor history error:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil histori sensor.' },
      { status: 500 }
    );
  }
}
