"use client";

import React, { useState } from "react";
import { useWarehouse } from "../context/WarehouseContext";
import { SensorCard } from "../components/SensorCard";
import { Thermometer, Droplets, Flame, Search, QrCode, ClipboardList, MapPin, Layers } from "lucide-react";
import Link from "next/link";

export default function PegawaiDashboard() {
  const { sensors, items } = useWarehouse();
  const [search, setSearch] = useState("");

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

  // Filter items for quick lookup
  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase()) || 
    item.sku.toLowerCase().includes(search.toLowerCase()) ||
    item.location.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Welcome header banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-card to-secondary/35 border border-border relative overflow-hidden glass">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-foreground sm:text-xl">Halo, Selamat Bekerja!</h2>
            <p className="text-xs text-muted-foreground mt-1">Gunakan smartphone/tablet untuk memindai barang masuk/keluar di gudang.</p>
          </div>
          <Link 
            href="/pegawai/scan"
            className="flex items-center justify-center gap-2 py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-emerald-950/20 cursor-pointer self-start sm:self-auto"
          >
            <QrCode className="w-4 h-4" />
            <span>Mulai Scan Barang</span>
          </Link>
        </div>
      </div>

      {/* IoT Status block */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Status Lingkungan Gudang (Sensor IoT)</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SensorCard
            title="Suhu Ruangan"
            value={sensors.suhu.toFixed(1)}
            unit="°C"
            subtitle="Batas Aman: <38°C"
            status={getTempStatus(sensors.suhu)}
            icon={Thermometer}
            iconColor="blue-500"
          />
          <SensorCard
            title="Kelembapan Udara"
            value={sensors.kelembapan}
            unit="%"
            subtitle="Normal: 30% - 75%"
            status={getHumStatus(sensors.kelembapan)}
            icon={Droplets}
            iconColor="teal-500"
          />
          <SensorCard
            title="Detektor Asap"
            value={sensors.asap ? "BAHAYA ASAP!" : "AMAN (NORMAL)"}
            subtitle="Pendeteksi Bahaya Api"
            status={getSmokeStatus(sensors.asap)}
            icon={Flame}
            iconColor="red-500"
          />
        </div>
      </div>

      {/* Stock lookup search table */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Pencarian Cepat Ketersediaan Stok</h3>
          
          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-3 w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Cari SKU, nama barang, rak..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-card border border-border rounded-lg text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-emerald-500 transition"
            />
          </div>
        </div>

        {/* List of items */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.length === 0 ? (
            <div className="col-span-full py-8 text-center text-muted-foreground text-xs">
              Barang tidak ditemukan.
            </div>
          ) : (
            filteredItems.map(item => (
              <div 
                key={item.id} 
                className="p-4 rounded-xl border border-border bg-card glass flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs">{item.sku}</span>
                    <span className={`inline-flex px-1.5 py-0.5 rounded font-bold text-[8px] uppercase ${
                      item.status === "Empty" 
                        ? "bg-red-500/10 text-red-500 border border-red-500/20"
                        : item.status === "Low Stock"
                        ? "bg-amber-500/10 text-amber-650 border border-amber-500/20"
                        : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                    }`}>
                      {item.status === "In Stock" ? "Tersedia" : item.status === "Low Stock" ? "Menipis" : "Habis"}
                    </span>
                  </div>
                  <h4 className="font-semibold text-foreground mt-1.5 text-xs">{item.name}</h4>
                  <div className="mt-3 space-y-1 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-muted-foreground/80" />
                      <span>{item.category}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-muted-foreground/80" />
                      <span>Lokasi: {item.location}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t border-border pt-3 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Jumlah Stok</span>
                  <span className="font-semibold text-foreground font-mono">{item.quantity} unit ({item.totalWeight.toLocaleString()} Kg)</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}
