import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET() {
  try {
    const items = await prisma.inventoryItem.findMany({
      orderBy: { name: 'asc' }
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error("Get inventory items error:", error);
    return NextResponse.json({ error: 'Gagal mengambil data barang' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, sku, category, quantity, unitWeight, location, minStock } = body;

    if (!name || !sku || !category || quantity === undefined || unitWeight === undefined || !location || minStock === undefined) {
      return NextResponse.json({ error: 'Semua data barang harus diisi.' }, { status: 400 });
    }

    const totalWeight = quantity * unitWeight;
    let status: "In Stock" | "Low Stock" | "Empty" = "In Stock";
    if (quantity === 0) status = "Empty";
    else if (quantity <= minStock) status = "Low Stock";

    const newItem = await prisma.inventoryItem.create({
      data: {
        id: `ITEM-${Date.now()}`,
        name,
        sku,
        category,
        quantity: parseInt(quantity),
        unitWeight: parseFloat(unitWeight),
        totalWeight,
        location,
        status,
        minStock: parseInt(minStock)
      }
    });

    // Broadcast inventory update to all socket clients
    if ((global as any).io) {
      const allItems = await prisma.inventoryItem.findMany({ orderBy: { name: 'asc' } });
      (global as any).io.emit("inventory_update", allItems);
    }

    return NextResponse.json(newItem);
  } catch (error: any) {
    console.error("Create inventory item error:", error);
    return NextResponse.json({ error: 'Gagal menyimpan barang baru.' }, { status: 500 });
  }
}
