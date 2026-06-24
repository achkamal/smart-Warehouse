"use client";

import React, { useState } from "react";
import { useWarehouse } from "../../context/WarehouseContext";
import { Search, Layers, MapPin } from "lucide-react";

export default function PegawaiInventory() {
  const { items } = useWarehouse();
  
  // Search & Filter state
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Categories list
  const categories = ["All", "Bahan Bangunan", "Logam & Konstruksi", "Kelistrikan", "Finishing", "Lainnya"];

  // Filter items
  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) || 
                          item.sku.toLowerCase().includes(search.toLowerCase()) ||
                          item.location.toLowerCase().includes(search.toLowerCase());
    
    const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
    const matchesStatus = statusFilter === "All" || item.status === statusFilter;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "Empty":
        return "bg-red-500/10 text-red-500 dark:text-red-400 border border-red-500/20";
      case "Low Stock":
        return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20";
      case "In Stock":
      default:
        return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20";
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border pb-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Data Stok Barang</h2>
          <p className="text-xs text-muted-foreground mt-1">Lihat dan pantau stok inventory, lokasi, serta kode QR barang (Read Only)</p>
        </div>
      </div>

      {/* Search and Filters Block */}
      <div className="p-4 rounded-xl border border-border bg-card glass flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Cari barang, SKU, atau lokasi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-secondary border border-border rounded-lg text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-emerald-500 transition"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap gap-3 w-full md:w-auto items-center">
          {/* Category */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Kategori:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="py-1.5 px-3 bg-secondary border border-border rounded-lg focus:outline-none focus:border-emerald-500 text-foreground cursor-pointer text-xs"
            >
              {categories.map(c => (
                <option key={c} value={c}>{c === "All" ? "Semua Kategori" : c}</option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-1.5 px-3 bg-secondary border border-border rounded-lg focus:outline-none focus:border-emerald-500 text-foreground cursor-pointer text-xs"
            >
              <option value="All">Semua Status</option>
              <option value="In Stock">In Stock (Tersedia)</option>
              <option value="Low Stock">Low Stock (Menipis)</option>
              <option value="Empty">Empty (Habis)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table listing */}
      <div className="glass border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-secondary text-muted-foreground font-semibold uppercase tracking-wider">
                <th className="py-3.5 px-4">SKU / QR</th>
                <th className="py-3.5 px-4">Nama Barang</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4">Lokasi Rak</th>
                <th className="py-3.5 px-4 text-right">Kuantitas</th>
                <th className="py-3.5 px-4 text-right">Berat Satuan</th>
                <th className="py-3.5 px-4 text-right">Berat Total</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    Tidak ditemukan barang pencocokan filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => (
                  <tr key={item.id} className="hover:bg-secondary/15 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-500">{item.sku}</td>
                    <td className="py-3.5 px-4 font-semibold text-foreground">{item.name}</td>
                    <td className="py-3.5 px-4 text-foreground">
                      <span className="flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-muted-foreground" />
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                        {item.location}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-foreground">
                      {item.quantity} unit
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-muted-foreground">
                      {item.unitWeight} Kg
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-foreground">
                      {item.totalWeight.toLocaleString("id-ID")} Kg
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex px-2 py-0.5 rounded-full font-bold text-[9px] uppercase ${getStatusBadgeClass(item.status)}`}>
                        {item.status === "In Stock" ? "Tersedia" : item.status === "Low Stock" ? "Menipis" : "Habis"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
