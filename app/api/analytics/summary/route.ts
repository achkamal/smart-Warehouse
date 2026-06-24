import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    // Date range filter
    const dateFilter: any = {};
    if (from) dateFilter.gte = new Date(from);
    if (to) dateFilter.lte = new Date(to);

    const timestampWhere = Object.keys(dateFilter).length > 0
      ? { timestamp: dateFilter }
      : {};

    // 1. Transaction summary
    const transactions = await prisma.transaction.findMany({
      where: timestampWhere
    });

    const totalMasuk = transactions.filter(t => t.type === 'Masuk');
    const totalKeluar = transactions.filter(t => t.type === 'Keluar');

    const transactionSummary = {
      totalTransactions: transactions.length,
      masuk: {
        count: totalMasuk.length,
        totalQuantity: totalMasuk.reduce((sum, t) => sum + t.quantity, 0),
        totalWeight: totalMasuk.reduce((sum, t) => sum + t.weight, 0)
      },
      keluar: {
        count: totalKeluar.length,
        totalQuantity: totalKeluar.reduce((sum, t) => sum + t.quantity, 0),
        totalWeight: totalKeluar.reduce((sum, t) => sum + t.weight, 0)
      }
    };

    // 2. Sensor averages
    const sensorData = await prisma.sensorData.findMany({
      where: timestampWhere
    });

    const sensorSummary = sensorData.length > 0
      ? {
          count: sensorData.length,
          avgSuhu: parseFloat((sensorData.reduce((sum, s) => sum + s.suhu, 0) / sensorData.length).toFixed(1)),
          avgKelembapan: Math.round(sensorData.reduce((sum, s) => sum + s.kelembapan, 0) / sensorData.length),
          maxSuhu: parseFloat(Math.max(...sensorData.map(s => s.suhu)).toFixed(1)),
          minSuhu: parseFloat(Math.min(...sensorData.map(s => s.suhu)).toFixed(1)),
          smokeDetectedCount: sensorData.filter(s => s.asap).length
        }
      : {
          count: 0,
          avgSuhu: 0,
          avgKelembapan: 0,
          maxSuhu: 0,
          minSuhu: 0,
          smokeDetectedCount: 0
        };

    // 3. Alert count by type
    const alerts = await prisma.notificationAlert.findMany({
      where: timestampWhere
    });

    const alertSummary = {
      total: alerts.length,
      danger: alerts.filter(a => a.type === 'danger').length,
      warning: alerts.filter(a => a.type === 'warning').length,
      info: alerts.filter(a => a.type === 'info').length,
      success: alerts.filter(a => a.type === 'success').length
    };

    // 4. Inventory distribution by category
    const categoryDistribution = await prisma.inventoryItem.groupBy({
      by: ['category'],
      _sum: { totalWeight: true, quantity: true },
      _count: { id: true }
    });

    const distribution = categoryDistribution.map(group => ({
      category: group.category,
      itemCount: group._count.id,
      totalQuantity: group._sum.quantity || 0,
      totalWeight: group._sum.totalWeight || 0
    }));

    // 5. Top 5 most transacted items
    const itemFrequency: Record<string, { sku: string; name: string; count: number; totalQty: number }> = {};
    transactions.forEach(t => {
      if (!itemFrequency[t.itemSku]) {
        itemFrequency[t.itemSku] = { sku: t.itemSku, name: t.itemName, count: 0, totalQty: 0 };
      }
      itemFrequency[t.itemSku].count += 1;
      itemFrequency[t.itemSku].totalQty += t.quantity;
    });

    const topItems = Object.values(itemFrequency)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return NextResponse.json({
      period: {
        from: from || 'all',
        to: to || 'all'
      },
      transactions: transactionSummary,
      sensors: sensorSummary,
      alerts: alertSummary,
      distribution,
      topItems
    });
  } catch (error: any) {
    console.error('Analytics summary error:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data analitik.' },
      { status: 500 }
    );
  }
}
