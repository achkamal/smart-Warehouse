import { NextResponse } from 'next/server';
import { prisma } from '../../../../../lib/prisma';

export async function POST(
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

    const updated = await prisma.employee.update({
      where: { id },
      data: {
        password: "123" // Reset to default
      }
    });

    return NextResponse.json({ success: true, name: updated.name });
  } catch (error: any) {
    console.error("Reset password error:", error);
    return NextResponse.json({ error: 'Gagal mereset kata sandi pegawai.' }, { status: 500 });
  }
}
