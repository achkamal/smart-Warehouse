"use client";

import React from "react";
import { useWarehouse } from "../context/WarehouseContext";
import { SensorCard } from "../components/SensorCard";
import { SensorCharts } from "../components/SensorCharts";
import { WeightValidationCard } from "../components/WeightValidationCard";
import { 
  Thermometer, 
  Droplets, 
  Flame, 
  Scale, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Users, 
  Package, 
  AlertTriangle,
  ShieldCheck,
  ShieldX,
  Clock,
  ChevronRight
} from "lucide-react";
import Link from "next/link";

export default function AdminDashboard() {
  const { sensors, transactions, items, employees } = useWarehouse();

  // Determine status thresholds
  const getTempStatus = (t: number) => {
    if (t > 40) return "danger";
    if (t > 35) return "warning";
    return "normal";
  };

  const getHumStatus = (h: number) => {
    if (h < 30 || h > 75) return "warning";
    return "normal";
  };

  const getSmokeStatus = (s: boolean) => {
    return s ? "danger" : "normal";
  };

  const getWeightStatus = (w: number) => {
    if (w > 18000) return "danger";
    if (w > 15000) return "warning";
    return "normal";
  };

  // Safe slice of recent transactions
  const recentTransactions = transactions.slice(0, 5);

  // Stats calculation
  const totalItemsCount = items.length;
  const activeEmployeesCount = employees.filter(e => e.status === "Aktif").length;
  const lowStockItemsCount = items.filter(i => i.status === "Low Stock" || i.status === "Empty").length;

  // Verification badge renderer
  const getVerificationBadge = (status?: string) => {
    switch (status) {
      case "verified":
        return (
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <ShieldCheck className="w-3 h-3" />
            Terverifikasi
          </span>
        );
      case "unverified":
        return (
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
            <ShieldX className="w-3 h-3" />
            Tidak Valid
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 animate-pulse">
            <Clock className="w-3 h-3" />
            Menunggu
          </span>
        );
      case "skipped":
        return (
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-zinc-500/10 text-zinc-500 border border-zinc-500/20">
            <ChevronRight className="w-3 h-3" />
            Dilewati
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-zinc-500/10 text-zinc-500 border border-zinc-500/20">
            <ChevronRight className="w-3 h-3" />
            -
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border pb-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Overview Dashboard</h2>
          <p className="text-xs text-muted-foreground mt-1">Status dan pemantauan IoT Smart Warehouse secara real-time</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground font-mono">
            Pembaruan Terakhir: <strong className="text-foreground">Baru Saja</strong>
          </span>
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        </div>
      </div>

      {/* Main Grid: Statistics summaries */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Master Barang Card */}
        <div className="p-4 rounded-xl border border-border bg-card glass flex items-center justify-between">
          <div>
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block">Master Barang</span>
            <span className="text-2xl font-bold text-foreground mt-1 block">{totalItemsCount}</span>
            <span className="text-[10px] text-muted-foreground mt-0.5 block">Kategori Konstruksi, Kelistrikan, Finishing</span>
          </div>
          <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            <Package className="w-5 h-5" />
          </div>
        </div>

        {/* Low Stock Alert */}
        <div className="p-4 rounded-xl border border-border bg-card glass flex items-center justify-between">
          <div>
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block">Stok Menipis / Habis</span>
            <span className="text-2xl font-bold text-amber-600 dark:text-amber-500 mt-1 block">{lowStockItemsCount}</span>
            <span className="text-[10px] text-muted-foreground mt-0.5 block">Butuh restock atau pengadaan segera</span>
          </div>
          <div className={`p-2.5 rounded-lg border ${
            lowStockItemsCount > 0 
              ? "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20 animate-pulse" 
              : "bg-secondary text-muted-foreground border-border"
          }`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        {/* Active Employees */}
        <div className="p-4 rounded-xl border border-border bg-card glass flex items-center justify-between">
          <div>
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block">Pegawai Aktif</span>
            <span className="text-2xl font-bold text-foreground mt-1 block">{activeEmployeesCount}</span>
            <span className="text-[10px] text-muted-foreground mt-0.5 block">Operator yang memiliki hak akses log</span>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Sensor grid status card */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Pembacaan Telemetri Sensor IoT</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SensorCard
            title="Suhu Lingkungan"
            value={sensors.suhu.toFixed(1)}
            unit="°C"
            subtitle="Batas Aman: <38°C"
            status={getTempStatus(sensors.suhu)}
            icon={Thermometer}
            iconColor="blue-500"
            trend={sensors.suhu > 40 ? "Panas Berlebih" : "Suhu Terjaga"}
          />
          <SensorCard
            title="Kelembapan Udara"
            value={sensors.kelembapan}
            unit="%"
            subtitle="Normal: 30% - 75%"
            status={getHumStatus(sensors.kelembapan)}
            icon={Droplets}
            iconColor="teal-500"
            trend="Relatif Stabil"
          />
          <SensorCard
            title="Detektor Asap & Gas"
            value={sensors.asap ? "TERDETEKSI" : "NORMAL"}
            subtitle="Pendeteksi Bahaya Api"
            status={getSmokeStatus(sensors.asap)}
            icon={Flame}
            iconColor="red-500"
            trend={sensors.asap ? "SIAGA SATU" : "Aman Konduktif"}
          />
          <SensorCard
            title="Berat Kapasitas Stok"
            value={sensors.beratTotal.toLocaleString("id-ID", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
            unit="Kg"
            subtitle="Kapasitas Maks: 18.000 Kg"
            status={getWeightStatus(sensors.beratTotal)}
            icon={Scale}
            iconColor="amber-500"
            trend={`${((sensors.beratTotal / 18000) * 100).toFixed(0)}% Kapasitas`}
          />
        </div>
      </div>

      {/* Weight Validation Section */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Validasi Berat &amp; Integritas Stok</h3>
        <WeightValidationCard />
      </div>

      {/* Charts Visualization Layout */}
      <SensorCharts />

      {/* Recent Activities Section */}
      <div className="glass border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Log Transaksi Alur Gudang Terbaru</h3>
            <p className="text-xs text-muted-foreground">Pencatatan real-time QR Code barang masuk/keluar</p>
          </div>
          <Link 
            href="/admin/reports" 
            className="text-xs font-semibold text-primary hover:text-primary/80 transition"
          >
            Lihat Semua Log
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Tipe</th>
                <th className="py-3 px-4">Barang</th>
                <th className="py-3 px-4">SKU Code</th>
                <th className="py-3 px-4 text-right">Kuantitas</th>
                <th className="py-3 px-4 text-right">Total Berat</th>
                <th className="py-3 px-4">Operator</th>
                <th className="py-3 px-4 text-center">Verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {recentTransactions.map((tx, idx) => (
                <tr key={tx.id || idx} className="hover:bg-secondary/20 transition">
                  <td className="py-3 px-4 text-muted-foreground font-mono">{tx.timestamp}</td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold text-[10px] ${
                      tx.type === "Masuk" 
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                        : "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20"
                    }`}>
                      {tx.type === "Masuk" ? (
                        <>
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                          Masuk
                        </>
                      ) : (
                        <>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          Keluar
                        </>
                      )}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-foreground">{tx.itemName}</td>
                  <td className="py-3 px-4 text-muted-foreground font-mono">{tx.itemSku}</td>
                  <td className="py-3 px-4 text-right text-foreground font-mono">{tx.quantity} unit</td>
                  <td className="py-3 px-4 text-right text-foreground font-mono">{tx.weight} Kg</td>
                  <td className="py-3 px-4 text-muted-foreground">{tx.operatorName}</td>
                  <td className="py-3 px-4 text-center">
                    {getVerificationBadge(tx.verificationStatus)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
