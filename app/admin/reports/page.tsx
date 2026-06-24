"use client";

import React, { useState } from "react";
import { useWarehouse } from "../../context/WarehouseContext";
import { Search, ArrowDownLeft, ArrowUpRight, FileSpreadsheet, Download, BarChart2, ShieldCheck, ShieldX, Clock, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

export default function AdminReports() {
  const { transactions } = useWarehouse();
  
  // Search & filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");

  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = tx.itemName.toLowerCase().includes(search.toLowerCase()) ||
                          tx.itemSku.toLowerCase().includes(search.toLowerCase()) ||
                          tx.operatorName.toLowerCase().includes(search.toLowerCase());
    
    const matchesType = typeFilter === "All" || tx.type === typeFilter;

    return matchesSearch && matchesType;
  });

  // Calculate totals
  const totalMasukQty = transactions.filter(t => t.type === "Masuk").reduce((acc, curr) => acc + curr.quantity, 0);
  const totalKeluarQty = transactions.filter(t => t.type === "Keluar").reduce((acc, curr) => acc + curr.quantity, 0);
  const totalMasukWeight = transactions.filter(t => t.type === "Masuk").reduce((acc, curr) => acc + curr.weight, 0);
  const totalKeluarWeight = transactions.filter(t => t.type === "Keluar").reduce((acc, curr) => acc + curr.weight, 0);

  const handleExport = (format: "Excel" | "PDF") => {
    try {
      if (format === "Excel") {
        const worksheet = XLSX.utils.json_to_sheet(
          filteredTransactions.map(tx => ({
            "ID Transaksi": tx.id,
            "Waktu": tx.timestamp,
            "Tipe Alur": tx.type,
            "Nama Barang": tx.itemName,
            "SKU Code": tx.itemSku,
            "Kuantitas": tx.quantity,
            "Total Berat (Kg)": tx.weight,
            "Operator": tx.operatorName,
            "Verifikasi Berat": tx.verificationStatus || "-"
          }))
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan");
        XLSX.writeFile(workbook, "SmartWarehouse_Laporan.xlsx");
        toast.success("Laporan berhasil diekspor ke Excel!");
      } else {
        const doc = new jsPDF();
        
        doc.text("Laporan & Analitik Gudang", 14, 15);
        doc.setFontSize(10);
        doc.text(`Total Transaksi: ${filteredTransactions.length}`, 14, 22);
        
        const tableColumn = ["ID", "Waktu", "Tipe", "Nama Barang", "SKU", "Kuantitas", "Berat", "Operator", "Verifikasi"];
        const tableRows = filteredTransactions.map(tx => [
          tx.id,
          tx.timestamp,
          tx.type,
          tx.itemName,
          tx.itemSku,
          `${tx.quantity} unit`,
          `${tx.weight} Kg`,
          tx.operatorName,
          tx.verificationStatus || "-"
        ]);

        autoTable(doc, {
          head: [tableColumn],
          body: tableRows,
          startY: 30,
          styles: { fontSize: 8 },
        });
        
        doc.save("SmartWarehouse_Laporan.pdf");
        toast.success("Laporan berhasil diekspor ke PDF!");
      }
    } catch (error) {
      console.error(error);
      toast.error("Gagal mengekspor laporan.");
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border pb-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Laporan & Analitik Gudang</h2>
          <p className="text-xs text-muted-foreground mt-1">Pantau dan ekspor data riwayat transaksi barang masuk & keluar beserta berat stok</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleExport("Excel")}
            className="flex items-center justify-center gap-1.5 py-2 px-3.5 bg-secondary border border-border hover:bg-secondary/80 text-foreground rounded-lg text-xs font-semibold transition cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <span>Ekspor Excel</span>
          </button>
          <button
            onClick={() => handleExport("PDF")}
            className="flex items-center justify-center gap-1.5 py-2 px-3.5 bg-secondary border border-border hover:bg-secondary/80 text-foreground rounded-lg text-xs font-semibold transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-blue-500" />
            <span>Unduh PDF</span>
          </button>
        </div>
      </div>

      {/* Summaries Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Barang Masuk */}
        <div className="p-4 rounded-xl border border-border bg-card glass">
          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block">Volume Barang Masuk</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-450 font-mono">{totalMasukQty}</span>
            <span className="text-xs text-muted-foreground">Unit</span>
          </div>
          <span className="text-[10px] text-muted-foreground block mt-1">Total berat: {totalMasukWeight.toLocaleString()} Kg</span>
        </div>

        {/* Total Barang Keluar */}
        <div className="p-4 rounded-xl border border-border bg-card glass">
          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block">Volume Barang Keluar</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-2xl font-bold text-red-600 dark:text-red-450 font-mono">{totalKeluarQty}</span>
            <span className="text-xs text-muted-foreground">Unit</span>
          </div>
          <span className="text-[10px] text-muted-foreground block mt-1">Total berat: {totalKeluarWeight.toLocaleString()} Kg</span>
        </div>

        {/* Frekuensi Scan */}
        <div className="p-4 rounded-xl border border-border bg-card glass">
          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block">Frekuensi Scan Transaksi</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-2xl font-bold text-foreground font-mono">{transactions.length}</span>
            <span className="text-xs text-muted-foreground">Operasi</span>
          </div>
          <span className="text-[10px] text-muted-foreground block mt-1">Dipindai via scanner QR Code</span>
        </div>

        {/* Rerata Berat */}
        <div className="p-4 rounded-xl border border-border bg-card glass">
          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block">Rerata Berat Transaksi</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-2xl font-bold text-primary font-mono">
              {transactions.length > 0 
                ? (transactions.reduce((acc, c) => acc + c.weight, 0) / transactions.length).toFixed(0) 
                : 0}
            </span>
            <span className="text-xs text-muted-foreground">Kg/Operasi</span>
          </div>
          <span className="text-[10px] text-muted-foreground block mt-1">Distribusi berat total logistik</span>
        </div>

      </div>

      {/* Analytics Visual Section */}
      <div className="glass border border-border rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4 border-b border-border pb-3">
          <BarChart2 className="w-5 h-5 text-primary" />
          <div>
            <h3 className="text-sm font-semibold text-foreground">Analitik Volume Logistik</h3>
            <p className="text-xs text-muted-foreground">Komparasi total berat muatan Barang Masuk vs Keluar (Kg)</p>
          </div>
        </div>

        {/* Custom Comparison Bar Visual */}
        <div className="space-y-6 py-2">
          {/* Incoming bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-emerald-600 dark:text-emerald-450">Volume Muatan Masuk</span>
              <span className="text-foreground font-mono">{totalMasukWeight.toLocaleString()} Kg</span>
            </div>
            <div className="w-full bg-secondary h-6 rounded-lg overflow-hidden border border-border flex items-center">
              <div 
                className="bg-gradient-to-r from-emerald-500 to-teal-650 h-full rounded-r transition-all duration-700"
                style={{ width: `${totalMasukWeight + totalKeluarWeight > 0 ? (totalMasukWeight / (totalMasukWeight + totalKeluarWeight)) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* Outgoing bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-red-600 dark:text-red-450">Volume Muatan Keluar</span>
              <span className="text-foreground font-mono">{totalKeluarWeight.toLocaleString()} Kg</span>
            </div>
            <div className="w-full bg-secondary h-6 rounded-lg overflow-hidden border border-border flex items-center">
              <div 
                className="bg-gradient-to-r from-red-500 to-rose-600 h-full rounded-r transition-all duration-700"
                style={{ width: `${totalMasukWeight + totalKeluarWeight > 0 ? (totalKeluarWeight / (totalMasukWeight + totalKeluarWeight)) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Log Transactions list */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Audit Trail / Log Transaksi Lengkap</h3>
        
        {/* Filters */}
        <div className="p-4 rounded-xl border border-border bg-card glass flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Cari berdasarkan nama barang, SKU, atau operator..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-secondary border border-border rounded-lg text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs text-muted-foreground w-full md:w-auto">
            <span>Filter Transaksi:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="py-1.5 px-3 bg-secondary border border-border rounded-lg focus:outline-none focus:border-primary text-foreground cursor-pointer w-full md:w-auto text-xs"
            >
              <option value="All">Semua Transaksi</option>
              <option value="Masuk">Barang Masuk (Check-in)</option>
              <option value="Keluar">Barang Keluar (Check-out)</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="glass border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-secondary text-muted-foreground font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">ID Transaksi</th>
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Tipe Alur</th>
                  <th className="py-3 px-4">Nama Barang</th>
                  <th className="py-3 px-4 font-mono">SKU Code</th>
                  <th className="py-3 px-4 text-right">Kuantitas</th>
                  <th className="py-3 px-4 text-right">Total Berat</th>
                  <th className="py-3 px-4">Operator</th>
                  <th className="py-3 px-4 text-center">Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-muted-foreground">
                      Belum ada rekaman log transaksi barang.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx, idx) => (
                    <tr key={tx.id || idx} className="hover:bg-secondary/15 transition">
                      <td className="py-3 px-4 font-mono font-bold text-muted-foreground">{tx.id}</td>
                      <td className="py-3 px-4 text-muted-foreground font-mono">{tx.timestamp}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold text-[9px] uppercase border ${
                          tx.type === "Masuk"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                            : "bg-red-500/10 text-red-650 dark:text-red-400 border-red-500/25"
                        }`}>
                          {tx.type === "Masuk" ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-foreground">{tx.itemName}</td>
                      <td className="py-3 px-4 text-muted-foreground font-mono">{tx.itemSku}</td>
                      <td className="py-3 px-4 text-right text-foreground font-mono">{tx.quantity} unit</td>
                      <td className="py-3 px-4 text-right text-foreground font-mono font-semibold">{tx.weight} Kg</td>
                      <td className="py-3 px-4 text-muted-foreground">{tx.operatorName}</td>
                      <td className="py-3 px-4 text-center">
                        {tx.verificationStatus === "verified" ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            <ShieldCheck className="w-3 h-3" /> Terverifikasi
                          </span>
                        ) : tx.verificationStatus === "unverified" ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
                            <ShieldX className="w-3 h-3" /> Tidak Valid
                          </span>
                        ) : tx.verificationStatus === "pending" ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 animate-pulse">
                            <Clock className="w-3 h-3" /> Menunggu
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-zinc-500/10 text-zinc-500 border border-zinc-500/20">
                            <ChevronRight className="w-3 h-3" /> {tx.verificationStatus === "skipped" ? "Dilewati" : "-"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
}
