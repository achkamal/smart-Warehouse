import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET() {
  try {
    // 1. Calculate expected weight from inventory database
    const items = await prisma.inventoryItem.findMany();
    const expectedWeight = items.reduce((acc: number, curr: any) => acc + curr.quantity * curr.unitWeight, 0);

    // 2. Get last actual weight from load cell (via global state)
    const weightValidation = (global as any).weightValidation;
    const actualWeight = weightValidation ? weightValidation.getLastActualWeight() : 0;

    // 3. Calculate deviation
    const deviation = actualWeight - expectedWeight;
    const deviationPct = expectedWeight > 0 ? (Math.abs(deviation) / expectedWeight) * 100 : 0;

    // 4. Determine status
    let status = 'normal';
    if (deviationPct > 15) status = 'critical';
    else if (deviationPct > 5) status = 'anomaly';
    else if (deviationPct > 2) status = 'warning';

    // 5. Get latest weight logs (last 20)
    const recentLogs = await prisma.weightLog.findMany({
      take: 20,
      orderBy: { timestamp: 'desc' }
    });

    // 6. Get unresolved anomalies
    const unresolvedAnomalies = await prisma.weightAnomaly.findMany({
      where: { resolved: false },
      orderBy: { timestamp: 'desc' },
      take: 10
    });

    // 7. Get transaction verification stats
    const [totalTx, verifiedTx, unverifiedTx, pendingTx, skippedTx] = await Promise.all([
      prisma.transaction.count(),
      prisma.transaction.count({ where: { verificationStatus: 'verified' } }),
      prisma.transaction.count({ where: { verificationStatus: 'unverified' } }),
      prisma.transaction.count({ where: { verificationStatus: 'pending' } }),
      prisma.transaction.count({ where: { verificationStatus: 'skipped' } })
    ]);

    const verificationRate = totalTx > 0 
      ? ((verifiedTx / (totalTx - skippedTx)) * 100) || 0
      : 0;

    return NextResponse.json({
      current: {
        actualWeight,
        expectedWeight,
        deviation: parseFloat(deviation.toFixed(2)),
        deviationPct: parseFloat(deviationPct.toFixed(2)),
        status,
        loadCellActive: actualWeight > 0
      },
      recentLogs: recentLogs.reverse(),
      unresolvedAnomalies,
      verificationStats: {
        total: totalTx,
        verified: verifiedTx,
        unverified: unverifiedTx,
        pending: pendingTx,
        skipped: skippedTx,
        verificationRate: parseFloat(verificationRate.toFixed(1))
      }
    });
  } catch (error) {
    console.error("Weight validation API error:", error);
    return NextResponse.json({ error: 'Gagal mengambil data validasi berat.' }, { status: 500 });
  }
}
