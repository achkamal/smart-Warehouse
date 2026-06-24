import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sku = searchParams.get('sku');

    if (!sku) {
      return NextResponse.json(
        { error: 'Parameter SKU harus diisi.' },
        { status: 400 }
      );
    }

    // Find item by SKU
    const item = await prisma.inventoryItem.findUnique({
      where: { sku }
    });

    if (!item) {
      return NextResponse.json(
        { error: `Barang dengan SKU "${sku}" tidak ditemukan.`, found: false },
        { status: 404 }
      );
    }

    // Fetch last 10 transactions for this item
    const recentTransactions = await prisma.transaction.findMany({
      where: { itemSku: sku },
      orderBy: { timestamp: 'desc' },
      take: 10
    });

    return NextResponse.json({
      found: true,
      item,
      recentTransactions
    });
  } catch (error: any) {
    console.error('Item lookup error:', error);
    return NextResponse.json(
      { error: 'Gagal mencari data barang.' },
      { status: 500 }
    );
  }
}
