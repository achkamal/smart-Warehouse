"use client";

import React from "react";
import { useWarehouse } from "../context/WarehouseContext";
import {
  Scale,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  TrendingDown,
  TrendingUp,
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  ChevronRight,
} from "lucide-react";

export const WeightValidationCard: React.FC = () => {
  const {
    weightValidation,
    weightAnomalies,
    verificationStats,
    resolveAnomaly,
  } = useWarehouse();

  const {
    actualWeight,
    expectedWeight,
    deviation,
    deviationPct,
    status,
    loadCellActive,
  } = weightValidation;

  // Status styling
  const getStatusConfig = () => {
    switch (status) {
      case "critical":
        return {
          bg: "bg-red-500/5 border-red-500/30",
          glow: "glow-red",
          icon: ShieldX,
          iconColor: "text-red-500",
          badge: "bg-red-500/20 text-red-600 dark:text-red-400 border-red-500/30",
          badgeText: "KRITIS",
          barColor: "bg-red-500",
        };
      case "anomaly":
        return {
          bg: "bg-orange-500/5 border-orange-500/30",
          glow: "glow-amber",
          icon: ShieldAlert,
          iconColor: "text-orange-500",
          badge: "bg-orange-500/20 text-orange-600 dark:text-orange-400 border-orange-500/30",
          badgeText: "ANOMALI",
          barColor: "bg-orange-500",
        };
      case "warning":
        return {
          bg: "bg-amber-500/5 border-amber-500/30",
          glow: "",
          icon: ShieldAlert,
          iconColor: "text-amber-500",
          badge: "bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30",
          badgeText: "PERINGATAN",
          barColor: "bg-amber-500",
        };
      default:
        return {
          bg: "bg-emerald-500/5 border-emerald-500/20",
          glow: "glow-green",
          icon: ShieldCheck,
          iconColor: "text-emerald-500",
          badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
          badgeText: "NORMAL",
          barColor: "bg-emerald-500",
        };
    }
  };

  const cfg = getStatusConfig();
  const StatusIcon = cfg.icon;

  // Match percentage (100% = perfect match)
  const matchPct = Math.max(0, 100 - deviationPct);

  return (
    <div className="space-y-4">
      {/* Main Cross-Validation Card */}
      <div className={`relative overflow-hidden rounded-xl border p-5 transition-all duration-300 ${cfg.bg} ${cfg.glow} glass`}>
        {/* Decorative bg */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--background),transparent)] opacity-40 pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-lg bg-secondary border border-border ${cfg.iconColor}`}>
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-foreground block">Validasi Berat Silang</span>
              <span className="text-[10px] text-muted-foreground">Load Cell vs Stok Sistem</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {loadCellActive ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                LOAD CELL AKTIF
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-500/10 text-zinc-500 border border-zinc-500/20">
                <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full" />
                OFFLINE
              </span>
            )}
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.badge}`}>
              <StatusIcon className="w-3 h-3 mr-1" />
              {cfg.badgeText}
            </span>
          </div>
        </div>

        {/* Weight Comparison */}
        <div className="mt-4 grid grid-cols-3 gap-3 relative z-10">
          {/* Actual Weight */}
          <div className="p-3 rounded-lg bg-secondary/60 border border-border text-center">
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block">Berat Fisik</span>
            <span className="text-xl font-bold text-foreground mt-1 block font-mono">
              {actualWeight.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </span>
            <span className="text-[10px] text-muted-foreground">Kg (Load Cell)</span>
          </div>

          {/* vs indicator */}
          <div className="flex flex-col items-center justify-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              deviation > 0 
                ? "bg-blue-500/10 text-blue-500 border border-blue-500/20" 
                : deviation < 0 
                ? "bg-red-500/10 text-red-500 border border-red-500/20"
                : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
            }`}>
              {deviation > 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : deviation < 0 ? (
                <TrendingDown className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
            </div>
            <span className={`text-sm font-bold font-mono mt-1 ${
              deviation > 0 ? "text-blue-500" : deviation < 0 ? "text-red-500" : "text-emerald-500"
            }`}>
              {deviation > 0 ? "+" : ""}{deviation.toFixed(1)} kg
            </span>
            <span className="text-[10px] text-muted-foreground">Selisih</span>
          </div>

          {/* Expected Weight */}
          <div className="p-3 rounded-lg bg-secondary/60 border border-border text-center">
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block">Stok Sistem</span>
            <span className="text-xl font-bold text-foreground mt-1 block font-mono">
              {expectedWeight.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </span>
            <span className="text-[10px] text-muted-foreground">Kg (Database)</span>
          </div>
        </div>

        {/* Match Bar */}
        <div className="mt-4 relative z-10">
          <div className="flex items-center justify-between text-[10px] mb-1">
            <span className="text-muted-foreground font-bold uppercase tracking-wider">Tingkat Kecocokan</span>
            <span className="font-bold text-foreground font-mono">{matchPct.toFixed(1)}%</span>
          </div>
          <div className="w-full h-2 bg-secondary rounded-full overflow-hidden border border-border">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${cfg.barColor}`}
              style={{ width: `${Math.min(100, matchPct)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-1">
            <span>Deviasi: {deviationPct.toFixed(2)}%</span>
            <span>
              {deviation > 0
                ? "Surplus: kemungkinan barang belum di-scan masuk"
                : deviation < 0
                ? "Defisit: kemungkinan barang hilang/belum di-scan keluar"
                : "Stok fisik sesuai dengan catatan sistem"
              }
            </span>
          </div>
        </div>
      </div>

      {/* Bottom row: Verification Stats + Anomaly List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Transaction Verification Stats */}
        <div className="glass border border-border rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-blue-500" />
            <span className="text-xs font-bold text-foreground">Verifikasi Transaksi</span>
          </div>
          <div className="text-[10px] text-muted-foreground mb-3">
            Setiap transaksi QR Code divalidasi oleh sensor berat load cell
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-emerald-500/5 border border-emerald-500/15 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <div>
                <span className="font-bold text-foreground block">{verificationStats.verified}</span>
                <span className="text-[10px] text-muted-foreground">Terverifikasi</span>
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-red-500/5 border border-red-500/15 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-red-500 shrink-0" />
              <div>
                <span className="font-bold text-foreground block">{verificationStats.unverified}</span>
                <span className="text-[10px] text-muted-foreground">Tidak Valid</span>
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-500/5 border border-amber-500/15 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500 shrink-0" />
              <div>
                <span className="font-bold text-foreground block">{verificationStats.pending}</span>
                <span className="text-[10px] text-muted-foreground">Menunggu</span>
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-zinc-500/5 border border-zinc-500/15 flex items-center gap-2">
              <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
              <div>
                <span className="font-bold text-foreground block">{verificationStats.skipped}</span>
                <span className="text-[10px] text-muted-foreground">Dilewati</span>
              </div>
            </div>
          </div>

          {/* Verification Rate */}
          <div className="mt-3 p-2.5 rounded-lg bg-secondary border border-border">
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="text-muted-foreground font-bold uppercase tracking-wider">Rate Verifikasi</span>
              <span className="font-bold text-foreground font-mono">{verificationStats.verificationRate}%</span>
            </div>
            <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden border border-border">
              <div
                className="h-full rounded-full bg-blue-500 transition-all duration-500"
                style={{ width: `${Math.min(100, verificationStats.verificationRate)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Anomaly List */}
        <div className="glass border border-border rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span className="text-xs font-bold text-foreground">Anomali Berat</span>
            </div>
            {weightAnomalies.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                {weightAnomalies.length} aktif
              </span>
            )}
          </div>

          {weightAnomalies.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-emerald-500/40" />
              <span className="text-xs block">Tidak ada anomali berat yang terdeteksi</span>
              <span className="text-[10px] block mt-0.5">Stok fisik sesuai dengan catatan sistem</span>
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {weightAnomalies.map((anomaly) => (
                <div
                  key={anomaly.id}
                  className={`p-3 rounded-lg border text-xs ${
                    anomaly.severity === "critical"
                      ? "bg-red-500/5 border-red-500/20"
                      : anomaly.severity === "surplus"
                      ? "bg-blue-500/5 border-blue-500/20"
                      : "bg-amber-500/5 border-amber-500/20"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                          anomaly.severity === "critical"
                            ? "bg-red-500/20 text-red-600 dark:text-red-400"
                            : anomaly.severity === "surplus"
                            ? "bg-blue-500/20 text-blue-600 dark:text-blue-400"
                            : "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                        }`}>
                          {anomaly.severity === "surplus" ? "SURPLUS" : anomaly.severity.toUpperCase()}
                        </span>
                        <span className="text-muted-foreground text-[10px] font-mono">
                          {anomaly.deviationPct.toFixed(1)}%
                        </span>
                      </div>
                      <p className="text-muted-foreground text-[10px] leading-relaxed truncate">{anomaly.message}</p>
                      <span className="text-[9px] text-muted-foreground/60 font-mono mt-1 block">
                        {new Date(anomaly.timestamp).toLocaleString("id-ID")}
                      </span>
                    </div>
                    <button
                      onClick={() => resolveAnomaly(anomaly.id)}
                      className="shrink-0 px-2 py-1 rounded-md text-[10px] font-bold bg-secondary hover:bg-emerald-500/10 hover:text-emerald-600 text-muted-foreground border border-border transition cursor-pointer"
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
