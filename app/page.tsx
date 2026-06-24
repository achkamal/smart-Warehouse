"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWarehouse } from "./context/WarehouseContext";
import { 
  Warehouse, 
  ShieldAlert, 
  Activity, 
  ArrowRight, 
  Lock, 
  Mail,
  Flame,
  Thermometer,
  Droplets,
  Scale,
  Sun,
  Moon
} from "lucide-react";

export default function Login() {
  const router = useRouter();
  const { logInAs, currentUser, sensors, transactions, theme, toggleTheme } = useWarehouse();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState<"Admin" | "Pegawai">("Admin");
  const [isLoading, setIsLoading] = useState(false);

  // If already logged in, redirect to correct page
  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === "Admin") {
        router.push("/admin");
      } else {
        router.push("/pegawai");
      }
    }
  }, [currentUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    await logInAs(selectedRole, email, password);
    setIsLoading(false);
  };

  const handleQuickLogin = (role: "Admin" | "Pegawai") => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      logInAs(role);
    }, 500);
  };

  // Safe slice of recent activities for teaser
  const recentTxs = transactions.slice(0, 3);

  return (
    <main className="min-h-screen flex flex-col lg:flex-row bg-background text-foreground overflow-hidden relative">
      
      {/* Floating Theme Toggler at top right corner */}
      <div className="absolute top-4 right-4 z-30">
        <button
          onClick={toggleTheme}
          title={theme === "light" ? "Mode Gelap" : "Mode Terang"}
          className="p-2.5 rounded-xl text-muted-foreground hover:text-foreground bg-card border border-border cursor-pointer transition-colors shadow-lg"
        >
          {theme === "light" ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5 text-yellow-400" />}
        </button>
      </div>

      {/* Left pane: IoT Status Teaser (Hidden on mobile) */}
      <section className="hidden lg:flex lg:w-1/2 bg-card/25 relative flex-col justify-between p-12 border-r border-border">
        
        {/* Glow ambient effects */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-600/10 rounded-full blur-[120px] pointer-events-none" />

        {/* Brand header */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="p-2 rounded-xl bg-primary/10 border border-primary/20 text-primary">
            <Warehouse className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground leading-none">Smart Warehouse</h1>
            <p className="text-xs text-muted-foreground mt-1">IoT Integrated Monitoring & Tracking System</p>
          </div>
        </div>

        {/* Live IoT Status Screen */}
        <div className="my-auto max-w-lg space-y-6 relative z-10">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              <span className="h-1.5 w-1.5 rounded-full bg-primary/80 animate-ping" />
              Live IoT Feed
            </span>
            <h2 className="text-2xl font-bold text-foreground tracking-tight">Pantau Keadaan Gudang secara Real-Time</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Mengintegrasikan pembacaan sensor suhu, tingkat kelembapan, konsentrasi asap gas berbahaya, dan sensor berat komparatif barang dalam satu visualisasi modern.
            </p>
          </div>

          {/* Quick Info Grid */}
          <div className="grid grid-cols-2 gap-4">
            
            {/* Suhu */}
            <div className={`p-4 rounded-xl border glass flex items-center gap-3 transition-colors duration-300 ${
              sensors.suhu > 40 ? "border-red-500/40 bg-red-500/5" : "border-border bg-card/60"
            }`}>
              <div className={`p-2 rounded-lg ${sensors.suhu > 40 ? "bg-red-500/10 text-red-500" : "bg-secondary text-muted-foreground"}`}>
                <Thermometer className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-[10px] text-muted-foreground uppercase font-semibold">Suhu Ruangan</span>
                <span className={`text-base font-bold font-mono ${sensors.suhu > 40 ? "text-red-500" : "text-foreground"}`}>
                  {sensors.suhu.toFixed(1)} °C
                </span>
              </div>
            </div>

            {/* Kelembapan */}
            <div className="p-4 rounded-xl border border-border bg-card/60 glass flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary text-muted-foreground">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-[10px] text-muted-foreground uppercase font-semibold">Kelembapan</span>
                <span className="text-base font-bold font-mono text-foreground">
                  {sensors.kelembapan} %
                </span>
              </div>
            </div>

            {/* Asap */}
            <div className={`p-4 rounded-xl border glass flex items-center gap-3 transition-colors duration-300 ${
              sensors.asap ? "border-red-500/40 bg-red-500/5" : "border-border bg-card/60"
            }`}>
              <div className={`p-2 rounded-lg ${sensors.asap ? "bg-red-500/10 text-red-550 animate-pulse" : "bg-secondary text-muted-foreground"}`}>
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-[10px] text-muted-foreground uppercase font-semibold">Sensor Asap</span>
                <span className={`text-xs font-bold ${sensors.asap ? "text-red-550" : "text-emerald-600 dark:text-emerald-400"}`}>
                  {sensors.asap ? "BAHAYA ASAP!" : "AMAN (NORMAL)"}
                </span>
              </div>
            </div>

            {/* Berat Total */}
            <div className="p-4 rounded-xl border border-border bg-card/60 glass flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary text-muted-foreground">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-[10px] text-muted-foreground uppercase font-semibold">Stok Aktif</span>
                <span className="text-base font-bold font-mono text-foreground truncate max-w-[120px] block">
                  {sensors.beratTotal.toLocaleString("id-ID", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} Kg
                </span>
              </div>
            </div>

          </div>

          {/* Activity ticker teaser */}
          <div className="p-4 rounded-xl border border-border/80 bg-card/30 glass">
            <div className="flex items-center gap-2 mb-2 text-muted-foreground text-xs font-semibold">
              <Activity className="w-3.5 h-3.5 text-primary" />
              <span>Aktivitas Alur Barang Terakhir</span>
            </div>
            <div className="space-y-1.5">
              {recentTxs.map(tx => (
                <div key={tx.id} className="flex justify-between text-[11px] border-b border-border/40 pb-1.5 last:border-0 last:pb-0">
                  <span className="text-foreground font-medium">
                    {tx.operatorName} mencatat {tx.type === "Masuk" ? "penerimaan" : "pengeluaran"} <strong>{tx.itemName}</strong>
                  </span>
                  <span className="text-muted-foreground font-mono text-[9px]">{tx.timestamp.split(" ")[1]}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Footer info */}
        <div className="text-xs text-muted-foreground relative z-10">
          <span>&copy; {new Date().getFullYear()} SmartWarehouse Systems. All rights reserved.</span>
        </div>
      </section>

      {/* Right pane: Auth Form */}
      <section className="flex-1 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20 xl:px-28 relative">
        {/* Fire Alert screen takeover layout */}
        {sensors.asap && (
          <div className="absolute inset-0 bg-red-500/10 backdrop-blur-xs border-4 border-red-500 pointer-events-none z-10 alarm-bg-red flex flex-col items-center justify-center">
            <div className="p-4 rounded-full bg-red-500 text-white animate-bounce shadow-xl">
              <ShieldAlert className="w-10 h-10" />
            </div>
            <span className="mt-3 text-red-600 dark:text-red-400 text-lg font-bold uppercase tracking-wider animate-pulse">
              SIRENE BAHAYA AKTIF - ASAP TERDETEKSI
            </span>
          </div>
        )}

        <div className="max-w-md w-full mx-auto space-y-8">
          {/* Logo mobile */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <Warehouse className="w-8 h-8 text-primary" />
            <div>
              <span className="font-bold text-foreground text-lg block leading-none">SmartWarehouse</span>
              <span className="text-[10px] text-muted-foreground">IoT Management Portal</span>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Selamat Datang Kembali</h2>
            <p className="text-xs text-muted-foreground">Masuk dengan akun Anda untuk memantau & mencatat transaksi gudang.</p>
          </div>

          {/* Form container */}
          <div className="p-6 rounded-2xl border border-border bg-card/60 glass relative">
            
            {/* Roles tab selectors */}
            <div className="flex bg-secondary p-1 rounded-lg border border-border mb-6">
              <button
                type="button"
                onClick={() => setSelectedRole("Admin")}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  selectedRole === "Admin"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Administrator
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole("Pegawai")}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  selectedRole === "Pegawai"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Pegawai Gudang
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">Alamat Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
                  <input
                    type="email"
                    required
                    placeholder={selectedRole === "Admin" ? "budi@smartwarehouse.com" : "siti@smartwarehouse.com"}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-background border border-border rounded-lg text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">Kata Sandi</label>
                  <a href="#" className="text-[10px] text-primary hover:underline font-medium">Lupa sandi?</a>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-background border border-border rounded-lg text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition"
                  />
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isLoading}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-bold tracking-wide transition cursor-pointer shadow-lg ${
                  selectedRole === "Admin"
                    ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/20"
                    : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/20"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isLoading ? (
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Masuk ke Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Quick click demo tools */}
            <div className="mt-6 border-t border-border pt-5">
              <span className="block text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-3 text-center">Akses Cepat Demo</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickLogin("Admin")}
                  disabled={isLoading}
                  className="py-2 px-3 border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-semibold rounded-lg transition cursor-pointer text-center"
                >
                  Demo Admin (Budi)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickLogin("Pegawai")}
                  disabled={isLoading}
                  className="py-2 px-3 border border-emerald-500/20 bg-emerald-600/5 hover:bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold rounded-lg transition cursor-pointer text-center"
                >
                  Demo Pegawai (Siti)
                </button>
              </div>
            </div>

          </div>
        </div>
      </section>

    </main>
  );
}
