"use client";

import React, { useState } from "react";
import { useWarehouse, Employee } from "../../context/WarehouseContext";
import { Search, Plus, Edit2, Trash2, X, KeyRound, Ban, UserCheck } from "lucide-react";

export default function AdminEmployees() {
  const { employees, addEmployee, updateEmployee, deleteEmployee, resetEmployeePassword } = useWarehouse();
  
  // Search & Filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Add Employee State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newRole, setNewRole] = useState<"Admin" | "Pegawai">("Pegawai");
  const [newStatus, setNewStatus] = useState<"Aktif" | "Nonaktif">("Aktif");

  // Edit Employee State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editRole, setEditRole] = useState<"Admin" | "Pegawai">("Pegawai");
  const [editStatus, setEditStatus] = useState<"Aktif" | "Nonaktif">("Aktif");

  // Filter logic
  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = emp.name.toLowerCase().includes(search.toLowerCase()) ||
                          emp.email.toLowerCase().includes(search.toLowerCase()) ||
                          emp.phone.includes(search);
    
    const matchesRole = roleFilter === "All" || emp.role === roleFilter;
    const matchesStatus = statusFilter === "All" || emp.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newEmail || !newPhone) return;

    addEmployee({
      name: newName,
      email: newEmail,
      phone: newPhone,
      role: newRole,
      status: newStatus
    });

    // Reset Form
    setNewName("");
    setNewEmail("");
    setNewPhone("");
    setNewRole("Pegawai");
    setNewStatus("Aktif");
    setIsAddOpen(false);
  };

  const handleEditClick = (emp: Employee) => {
    setEditingEmp(emp);
    setEditName(emp.name);
    setEditEmail(emp.email);
    setEditPhone(emp.phone);
    setEditRole(emp.role);
    setEditStatus(emp.status);
    setIsEditOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmp || !editName || !editEmail || !editPhone) return;

    updateEmployee(editingEmp.id, {
      name: editName,
      email: editEmail,
      phone: editPhone,
      role: editRole,
      status: editStatus
    });

    setIsEditOpen(false);
    setEditingEmp(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border pb-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Kelola Pegawai & Hak Akses</h2>
          <p className="text-xs text-muted-foreground mt-1">Kelola data pegawai, hak akses masuk (role) dan status keaktifan di gudang</p>
        </div>
        <button
          onClick={() => setIsAddOpen(true)}
          className="flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition shadow-lg shadow-emerald-900/20 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Pegawai Baru</span>
        </button>
      </div>

      {/* Filters Block */}
      <div className="p-4 rounded-xl border border-border bg-card glass flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Cari pegawai berdasarkan nama, email, hp..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-secondary border border-border rounded-lg text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary transition"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 w-full md:w-auto items-center">
          {/* Role filter */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Peran:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="py-1.5 px-3 bg-secondary border border-border rounded-lg focus:outline-none focus:border-primary text-foreground cursor-pointer text-xs"
            >
              <option value="All">Semua Peran</option>
              <option value="Admin">Administrator</option>
              <option value="Pegawai">Pegawai Gudang</option>
            </select>
          </div>

          {/* Status filter */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Status Keaktifan:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-1.5 px-3 bg-secondary border border-border rounded-lg focus:outline-none focus:border-primary text-foreground cursor-pointer text-xs"
            >
              <option value="All">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </div>
        </div>
      </div>

      {/* Employees Table List */}
      <div className="glass border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-secondary text-muted-foreground font-semibold uppercase tracking-wider">
                <th className="py-3.5 px-4">ID Pegawai</th>
                <th className="py-3.5 px-4">Nama Lengkap</th>
                <th className="py-3.5 px-4">Alamat Email</th>
                <th className="py-3.5 px-4">No. Telp / HP</th>
                <th className="py-3.5 px-4">Hak Akses Role</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center">Aksi / Kontrol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    Tidak ditemukan pegawai.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map(emp => (
                  <tr key={emp.id} className="hover:bg-secondary/15 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-muted-foreground">{emp.id}</td>
                    <td className="py-3.5 px-4 font-semibold text-foreground">{emp.name}</td>
                    <td className="py-3.5 px-4 text-foreground">{emp.email}</td>
                    <td className="py-3.5 px-4 text-muted-foreground font-mono">{emp.phone}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-bold text-[9px] uppercase border ${
                        emp.role === "Admin"
                          ? "bg-blue-500/10 text-blue-650 dark:text-blue-400 border-blue-500/20"
                          : "bg-emerald-500/10 text-emerald-650 dark:text-emerald-400 border-emerald-500/20"
                      }`}>
                        {emp.role === "Admin" ? "Administrator" : "Pegawai Gudang"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold text-[9px] uppercase border ${
                        emp.status === "Aktif"
                          ? "bg-emerald-500/10 text-emerald-650 dark:text-emerald-400 border-emerald-500/20"
                          : "bg-red-500/10 text-red-650 dark:text-red-400 border-red-500/20"
                      }`}>
                        {emp.status === "Aktif" ? <UserCheck className="w-2.5 h-2.5" /> : <Ban className="w-2.5 h-2.5" />}
                        {emp.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => resetEmployeePassword(emp.id)}
                          title="Reset Kata Sandi"
                          className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground border border-border cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-primary" />
                        </button>
                        <button
                          onClick={() => handleEditClick(emp)}
                          title="Ubah Profil"
                          className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground border border-border cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if(confirm(`Yakin nonaktifkan/hapus akses pegawai ${emp.name}?`)) {
                              deleteEmployee(emp.id);
                            }
                          }}
                          title="Hapus / Nonaktifkan"
                          className="p-1.5 rounded hover:bg-red-500/10 text-muted-foreground hover:text-red-550 border border-border cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Employee Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md glass border border-border rounded-xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <span className="text-sm font-bold text-foreground uppercase tracking-wider">Tambah Pegawai Baru</span>
              <button 
                onClick={() => setIsAddOpen(false)}
                className="p-1 rounded bg-secondary hover:bg-secondary/80 border border-border cursor-pointer"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Rendi Hermawan"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground placeholder-muted-foreground/60 focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Alamat Email</label>
                  <input
                    type="email"
                    required
                    placeholder="Contoh: rendi@smartwarehouse.com"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground placeholder-muted-foreground/60 focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Nomor Telepon / HP</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 081299887766"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground font-mono placeholder-muted-foreground/60 focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1.5">
                    <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Hak Akses Role</label>
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as "Admin" | "Pegawai")}
                      className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                    >
                      <option value="Pegawai">Pegawai Gudang</option>
                      <option value="Admin">Administrator</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Status Awal</label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as "Aktif" | "Nonaktif")}
                      className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Nonaktif">Nonaktif</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold transition shadow-lg cursor-pointer"
              >
                Tambah & Simpan Pegawai
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Employee Modal */}
      {isEditOpen && editingEmp && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md glass border border-border rounded-xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <div>
                <span className="text-sm font-bold text-foreground uppercase tracking-wider block">Ubah Profil Pegawai</span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono mt-0.5 block">{editingEmp.id}</span>
              </div>
              <button 
                onClick={() => {
                  setIsEditOpen(false);
                  setEditingEmp(null);
                }}
                className="p-1 rounded bg-secondary hover:bg-secondary/80 border border-border cursor-pointer"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Alamat Email</label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Nomor Telepon / HP</label>
                  <input
                    type="text"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground font-mono focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1.5">
                    <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Hak Akses Role</label>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as "Admin" | "Pegawai")}
                      className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                    >
                      <option value="Pegawai">Pegawai Gudang</option>
                      <option value="Admin">Administrator</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Status</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as "Aktif" | "Nonaktif")}
                      className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Nonaktif">Nonaktif</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold transition shadow-lg cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
