import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.employee.findUnique({
      where: { id }
    });

    if (!existing) {
      return NextResponse.json({ error: 'Pegawai tidak ditemukan.' }, { status: 404 });
    }

    const updated = await prisma.employee.update({
      where: { id },
      data: body
    });

    // Broadcast employee list update
    if ((global as any).io) {
      const allEmps = await prisma.employee.findMany({ orderBy: { id: 'asc' } });
      (global as any).io.emit("employee_update", allEmps);
    }

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("Update employee error:", error);
    return NextResponse.json({ error: 'Gagal memperbarui data pegawai.' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await prisma.employee.findUnique({
      where: { id }
    });

    if (!existing) {
      return NextResponse.json({ error: 'Pegawai tidak ditemukan.' }, { status: 404 });
    }

    await prisma.employee.delete({
      where: { id }
    });

    // Broadcast employee list update
    if ((global as any).io) {
      const allEmps = await prisma.employee.findMany({ orderBy: { id: 'asc' } });
      (global as any).io.emit("employee_update", allEmps);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Delete employee error:", error);
    return NextResponse.json({ error: 'Gagal menghapus pegawai.' }, { status: 500 });
  }
}
