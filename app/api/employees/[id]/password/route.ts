import { NextResponse } from 'next/server';
import { prisma } from '../../../../../lib/prisma';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { oldPassword, newPassword } = body;

    if (!oldPassword || !newPassword) {
      return NextResponse.json({ error: 'Kata sandi lama dan baru harus diisi.' }, { status: 400 });
    }

    const employee = await prisma.employee.findUnique({
      where: { id }
    });

    if (!employee) {
      return NextResponse.json({ error: 'Pegawai tidak ditemukan.' }, { status: 404 });
    }

    if (employee.password !== oldPassword) {
      return NextResponse.json({ error: 'Kata sandi lama salah.' }, { status: 400 });
    }

    await prisma.employee.update({
      where: { id },
      data: {
        password: newPassword
      }
    });

    return NextResponse.json({ success: true, message: 'Kata sandi berhasil diperbarui.' });
  } catch (error: any) {
    console.error("Change password error:", error);
    return NextResponse.json({ error: 'Gagal merubah kata sandi.' }, { status: 500 });
  }
}
