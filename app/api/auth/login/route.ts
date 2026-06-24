import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, role } = body;

    if (!email || !password) {
      return NextResponse.json({ error: 'Email dan kata sandi harus diisi.' }, { status: 400 });
    }

    // Find the employee in the database
    const employee = await prisma.employee.findUnique({
      where: { email }
    });

    if (!employee) {
      return NextResponse.json({ error: 'Pegawai tidak ditemukan.' }, { status: 404 });
    }

    if (employee.status !== 'Aktif') {
      return NextResponse.json({ error: 'Akun pegawai Anda berstatus Nonaktif.' }, { status: 403 });
    }

    // Check simple plaintext password
    if (employee.password !== password) {
      return NextResponse.json({ error: 'Kata sandi salah.' }, { status: 401 });
    }

    // Optional role check
    if (role && employee.role !== role) {
      return NextResponse.json({ error: `Role Anda bukan ${role}.` }, { status: 403 });
    }

    return NextResponse.json(employee);
  } catch (error: any) {
    console.error("Login API Error:", error);
    return NextResponse.json({ error: 'Terjadi kesalahan sistem' }, { status: 500 });
  }
}
