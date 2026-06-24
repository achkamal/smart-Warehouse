"use client";

import React, { useState } from "react";
import { useWarehouse } from "../../context/WarehouseContext";
import { Key, Save } from "lucide-react";
import { toast } from "sonner";

export default function ProfilePage() {
  const { currentUser } = useWarehouse();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Kata sandi baru dan konfirmasi tidak cocok!");
      return;
    }
    if (newPassword.length < 3) {
      toast.error("Kata sandi minimal 3 karakter.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/employees/${currentUser?.id}/password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Gagal mengubah kata sandi");

      toast.success(data.message || "Kata sandi berhasil diubah");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Profil Saya</h1>
        <p className="text-sm text-muted-foreground">Kelola informasi akun dan keamanan Anda.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Informasi Akun */}
        <div className="glass border border-border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border/50">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center font-bold text-lg">
              {currentUser.name.substring(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="font-semibold">{currentUser.name}</h2>
              <p className="text-xs text-muted-foreground">{currentUser.role} • {currentUser.id}</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-xs text-muted-foreground">Email</label>
              <p className="text-sm font-medium">{currentUser.email}</p>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Nomor Telepon</label>
              <p className="text-sm font-medium">{currentUser.phone}</p>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Status Akun</label>
              <p className="text-sm font-medium text-emerald-500">{currentUser.status}</p>
            </div>
          </div>
        </div>

        {/* Ganti Kata Sandi */}
        <div className="glass border border-border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-border/50">
            <Key className="w-5 h-5 text-emerald-500" />
            <h2 className="font-semibold">Ubah Kata Sandi</h2>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Kata Sandi Saat Ini</label>
              <input
                type="password"
                required
                value={oldPassword}
                onChange={e => setOldPassword(e.target.value)}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                placeholder="Masukkan kata sandi lama"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Kata Sandi Baru</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                placeholder="Kata sandi baru"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Konfirmasi Kata Sandi Baru</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                placeholder="Ulangi kata sandi baru"
              />
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Simpan Kata Sandi
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
