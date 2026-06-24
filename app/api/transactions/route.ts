import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET() {
  try {
    const transactions = await prisma.transaction.findMany({
      orderBy: { timestamp: 'desc' }
    });
    return NextResponse.json(transactions);
  } catch (error) {
    console.error("Get transactions error:", error);
    return NextResponse.json({ error: 'Gagal mengambil data transaksi' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, itemSku, itemName, quantity, weight, operatorName } = body;

    if (!type || !itemSku || !itemName || quantity === undefined || weight === undefined || !operatorName) {
      return NextResponse.json({ error: 'Semua data transaksi harus diisi.' }, { status: 400 });
    }

    // 1. Find item by SKU
    const item = await prisma.inventoryItem.findUnique({
      where: { sku: itemSku }
    });

    if (!item) {
      return NextResponse.json({ error: `Barang dengan SKU ${itemSku} tidak ditemukan.` }, { status: 404 });
    }

    // 2. Calculate new quantity and status
    const delta = type === "Masuk" ? parseInt(quantity) : -parseInt(quantity);
    const newQty = Math.max(0, item.quantity + delta);

    let newStatus: "In Stock" | "Low Stock" | "Empty" = "In Stock";
    if (newQty === 0) newStatus = "Empty";
    else if (newQty <= item.minStock) newStatus = "Low Stock";

    // 3. Capture load cell weight BEFORE transaction (for verification)
    const weightValidation = (global as any).weightValidation;
    const weightBefore = weightValidation ? weightValidation.getLastActualWeight() : null;

    // 4. Update the item in database
    const updatedItem = await prisma.inventoryItem.update({
      where: { id: item.id },
      data: {
        quantity: newQty,
        totalWeight: newQty * item.unitWeight,
        status: newStatus
      }
    });

    // 5. Fetch all items to recalculate expected total weight
    const allItems = await prisma.inventoryItem.findMany({ orderBy: { name: 'asc' } });
    const newBeratTotal = allItems.reduce((acc: number, curr: any) => acc + curr.quantity * curr.unitWeight, 0);

    // 6. Calculate expected weight after transaction for verification
    const weightExpected = newBeratTotal;

    // 7. Record the transaction with verification fields
    const txId = `TX-${Date.now().toString().slice(-6)}`;
    const newTx = await prisma.transaction.create({
      data: {
        id: txId,
        type,
        itemSku,
        itemName,
        quantity: parseInt(quantity),
        weight: parseFloat(weight),
        operatorName,
        verificationStatus: weightBefore ? 'pending' : 'skipped',
        weightBefore: weightBefore || null,
        weightExpected: weightExpected,
        timestamp: new Date()
      }
    });

    // 8. Register pending verification for weight validation engine
    if (weightBefore && weightValidation) {
      weightValidation.addPendingVerification({
        transactionId: txId,
        expectedWeightAfter: weightExpected,
        weightBefore: weightBefore,
        createdAt: Date.now()
      });
    }

    // Fetch latest sensor reading to keep other parameters unchanged
    const latestSensor = await prisma.sensorData.findFirst({
      orderBy: { timestamp: 'desc' }
    });
    const suhu = latestSensor ? latestSensor.suhu : 26.8;
    const kelembapan = latestSensor ? latestSensor.kelembapan : 58;
    const asap = latestSensor ? latestSensor.asap : false;

    // Log new sensor telemetry record
    await prisma.sensorData.create({
      data: {
        suhu,
        kelembapan,
        asap,
        beratTotal: newBeratTotal,
        timestamp: new Date()
      }
    });

    // 9. Broadcast updates to all Socket.io clients
    if ((global as any).io) {
      const io = (global as any).io;
      io.emit('transaction', newTx);
      io.emit('inventory_update', allItems);
      io.emit('sensors', { suhu, kelembapan, asap, beratTotal: newBeratTotal });
    }

    // 10. Trigger low stock alert if it falls below minStock
    if (newQty <= item.minStock && item.quantity > item.minStock) {
      const alert = await prisma.notificationAlert.create({
        data: {
          id: `NT-${Date.now()}`,
          title: "Stok Menipis!",
          message: `Stok ${item.name} (${item.sku}) berkurang ke ${newQty} unit.`,
          type: "warning",
          timestamp: new Date()
        }
      });
      if ((global as any).io) {
        (global as any).io.emit('notification', alert);
      }
    }

    return NextResponse.json(newTx);
  } catch (error: any) {
    console.error("Create transaction error:", error);
    return NextResponse.json({ error: 'Gagal mencatat transaksi.' }, { status: 500 });
  }
}

