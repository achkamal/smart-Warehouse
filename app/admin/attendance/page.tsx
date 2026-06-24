"use client";

import React, { useState } from "react";
import { useWarehouse } from "../../context/WarehouseContext";
import { Clock, UserCheck, ArrowRightLeft, Search, Filter } from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

export default function AttendancePage() {
  const { attendanceLogs } = useWarehouse();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"Semua" | "Masuk" | "Keluar">("Semua");

  const filteredLogs = attendanceLogs.filter(log => {
    const matchesSearch = log.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) || log.uid.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === "Semua" || log.type === filterType;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-emerald-500" />
            Riwayat Presensi RFID
          </h2>
          <p className="text-sm text-muted-foreground">
            Pantau jam masuk dan keluar karyawan di area gudang secara real-time.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-border bg-card shadow-sm flex items-start gap-4">
          <div className="p-3 bg-blue-500/10 text-blue-500 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Total Presensi Hari Ini</p>
            <h4 className="text-2xl font-bold mt-1">
              {attendanceLogs.filter(l => new Date(l.timestamp).toDateString() === new Date().toDateString()).length}
            </h4>
          </div>
        </div>
        
        <div className="p-5 rounded-2xl border border-border bg-card shadow-sm flex items-start gap-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl">
            <ArrowRightLeft className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Masuk / Keluar</p>
            <h4 className="text-2xl font-bold mt-1 flex items-baseline gap-2">
              <span className="text-emerald-500">{attendanceLogs.filter(l => l.type === "Masuk" && new Date(l.timestamp).toDateString() === new Date().toDateString()).length}</span>
              <span className="text-muted-foreground text-sm font-normal">/</span>
              <span className="text-rose-500">{attendanceLogs.filter(l => l.type === "Keluar" && new Date(l.timestamp).toDateString() === new Date().toDateString()).length}</span>
            </h4>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm flex flex-col">
        {/* Toolbar */}
        <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-3 justify-between items-center bg-secondary/30">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Cari nama atau UID..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
          </div>
          <button 
            onClick={() => setFilterType(prev => prev === "Semua" ? "Masuk" : prev === "Masuk" ? "Keluar" : "Semua")}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border rounded-xl transition-colors w-full sm:w-auto justify-center ${
              filterType === "Masuk" 
                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" 
                : filterType === "Keluar"
                ? "bg-rose-500/10 text-rose-600 border-rose-500/20"
                : "text-muted-foreground bg-background border-border hover:bg-secondary"
            }`}
          >
            <Filter className="w-4 h-4" />
            {filterType === "Semua" ? "Filter: Semua" : `Filter: ${filterType}`}
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-semibold">Waktu</th>
                <th className="px-6 py-4 font-semibold">Nama Karyawan</th>
                <th className="px-6 py-4 font-semibold">UID Kartu</th>
                <th className="px-6 py-4 font-semibold">Tipe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">
                    Tidak ada data presensi ditemukan
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-secondary/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-medium text-foreground">
                        {format(new Date(log.timestamp), "HH:mm:ss")}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {format(new Date(log.timestamp), "dd MMM yyyy", { locale: id })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-foreground">{log.employeeName}</div>
                      {!log.employeeId && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 border border-amber-500/20 mt-1 inline-block">
                          Belum Ditautkan
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono text-xs px-2 py-1 bg-secondary rounded-md border border-border">
                        {log.uid}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        log.type === "Masuk" 
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${log.type === "Masuk" ? "bg-emerald-500" : "bg-rose-500"}`}></span>
                        {log.type}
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
