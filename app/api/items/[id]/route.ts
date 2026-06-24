import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.inventoryItem.findUnique({
      where: { id }
    });

    if (!existing) {
      return NextResponse.json({ error: 'Barang tidak ditemukan.' }, { status: 404 });
    }

    const quantity = body.quantity !== undefined ? parseInt(body.quantity) : existing.quantity;
    const unitWeight = body.unitWeight !== undefined ? parseFloat(body.unitWeight) : existing.unitWeight;
    const minStock = body.minStock !== undefined ? parseInt(body.minStock) : existing.minStock;

    const totalWeight = quantity * unitWeight;
    let status: "In Stock" | "Low Stock" | "Empty" = "In Stock";
    if (quantity === 0) status = "Empty";
    else if (quantity <= minStock) status = "Low Stock";

    const updated = await prisma.inventoryItem.update({
      where: { id },
      data: {
        ...body,
        quantity,
        unitWeight,
        minStock,
        totalWeight,
        status
      }
    });

    // Broadcast inventory update to all socket clients
    if ((global as any).io) {
      const allItems = await prisma.inventoryItem.findMany({ orderBy: { name: 'asc' } });
      (global as any).io.emit("inventory_update", allItems);
    }

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("Update inventory item error:", error);
    return NextResponse.json({ error: 'Gagal memperbarui barang.' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await prisma.inventoryItem.findUnique({
      where: { id }
    });

    if (!existing) {
      return NextResponse.json({ error: 'Barang tidak ditemukan.' }, { status: 404 });
    }

    await prisma.inventoryItem.delete({
      where: { id }
    });

    // Broadcast inventory update to all socket clients
    if ((global as any).io) {
      const allItems = await prisma.inventoryItem.findMany({ orderBy: { name: 'asc' } });
      (global as any).io.emit("inventory_update", allItems);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Delete inventory item error:", error);
    return NextResponse.json({ error: 'Gagal menghapus barang.' }, { status: 500 });
  }
}
