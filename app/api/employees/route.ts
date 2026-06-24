import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET() {
  try {
    const employees = await prisma.employee.findMany({
      orderBy: { id: 'asc' }
    });
    return NextResponse.json(employees);
  } catch (error) {
    console.error("Get employees error:", error);
    return NextResponse.json({ error: 'Gagal mengambil data pegawai' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, phone, role, status } = body;

    if (!name || !email || !phone || !role || !status) {
      return NextResponse.json({ error: 'Semua data pegawai harus diisi.' }, { status: 400 });
    }

    // Generate next EMP ID
    const count = await prisma.employee.count();
    const newId = `EMP-00${count + 1}`;

    const newEmp = await prisma.employee.create({
      data: {
        id: newId,
        name,
        email,
        phone,
        role,
        status,
        password: "123" // Default password
      }
    });

    // Broadcast employee list update
    if ((global as any).io) {
      const allEmps = await prisma.employee.findMany({ orderBy: { id: 'asc' } });
      (global as any).io.emit("employee_update", allEmps);
    }

    return NextResponse.json(newEmp);
  } catch (error: any) {
    console.error("Create employee error:", error);
    return NextResponse.json({ error: 'Gagal menambahkan pegawai.' }, { status: 500 });
  }
}
