"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useWarehouse } from "../context/WarehouseContext";
import { 
  QrCode, 
  History, 
  LayoutGrid, 
  LogOut, 
  Bell,
  Warehouse,
  CheckCheck,
  Trash2,
  Sun,
  Moon,
  User,
  Boxes
} from "lucide-react";

export const PegawaiNav: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { 
    currentUser, 
    logOut, 
    notifications, 
    markAllNotificationsAsRead, 
    clearNotifications,
    theme,
    toggleTheme 
  } = useWarehouse();
  const [showNotifications, setShowNotifications] = useState(false);

  const navItems = [
    { name: "Dashboard", path: "/pegawai", icon: LayoutGrid },
    { name: "Stok Barang", path: "/pegawai/inventory", icon: Boxes },
    { name: "Scan QR Code", path: "/pegawai/scan", icon: QrCode },
    { name: "Riwayat Saya", path: "/pegawai/history", icon: History },
    { name: "Profil Saya", path: "/pegawai/profile", icon: User },
  ];

  const handleLogout = () => {
    logOut();
    router.push("/");
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="bg-card text-foreground lg:pl-64 border-b border-border">
      {/* Top Header bar */}
      <header className="w-full bg-card border-b border-border h-16 px-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <Warehouse className="w-5 h-5 text-emerald-500" />
          <div>
            <span className="font-bold text-foreground text-sm block leading-none">SmartWarehouse</span>
            <span className="text-[10px] text-muted-foreground">Pegawai Panel</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* User metadata display */}
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-semibold text-foreground">{currentUser?.name || "Siti Rahma"}</span>
            <span className="text-[9px] text-muted-foreground">ID: {currentUser?.id || "EMP-002"}</span>
          </div>

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            title={theme === "light" ? "Mode Gelap" : "Mode Terang"}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground bg-secondary border border-border cursor-pointer transition-colors"
          >
            {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-yellow-400" />}
          </button>

          {/* Notifications bell */}
          <div className="relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground bg-secondary border border-border cursor-pointer transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white font-mono text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* Quick Logout */}
          <button 
            onClick={handleLogout}
            title="Keluar"
            className="p-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-950/20 bg-secondary border border-border cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Floating Notification Tray */}
      {showNotifications && (
        <div className="fixed top-18 right-4 z-50 w-80 glass border border-border rounded-xl shadow-2xl p-4 flex flex-col max-h-[350px]">
          <div className="flex items-center justify-between border-b border-border pb-2 mb-3">
            <span className="text-xs font-bold text-foreground uppercase tracking-wider">Notifikasi IoT</span>
            <div className="flex gap-2">
              <button 
                onClick={markAllNotificationsAsRead}
                title="Tandai dibaca"
                className="p-1 rounded bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <CheckCheck className="w-3 h-3" />
              </button>
              <button 
                onClick={clearNotifications}
                title="Hapus semua"
                className="p-1 rounded bg-secondary hover:bg-secondary/80 text-red-400 hover:text-red-300 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {notifications.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground text-xs">Tidak ada notifikasi aktif.</div>
            ) : (
              notifications.map(n => (
                <div 
                  key={n.id} 
                  className={`p-2 rounded border text-[11px] transition ${
                    n.type === "danger" 
                      ? "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
                      : n.type === "warning"
                      ? "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400"
                      : n.type === "success"
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                      : "bg-secondary border-border text-foreground"
                  } ${!n.read ? "border-l-2 border-l-primary" : ""}`}
                >
                  <div className="flex justify-between items-start mb-0.5">
                    <span className="font-semibold">{n.title}</span>
                    <span className="text-[8px] text-muted-foreground font-mono">{n.timestamp.split(" ")[1]}</span>
                  </div>
                  <p className="text-[10px] leading-relaxed text-muted-foreground">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Desktop navigation bar (collapsible left menu alternative) */}
      <aside className="hidden lg:flex flex-col justify-between w-64 border-r border-border bg-card fixed left-0 top-0 bottom-0 z-30">
        <div>
          <div className="h-16 flex items-center gap-2.5 px-6 border-b border-border">
            <Warehouse className="w-6 h-6 text-emerald-500" />
            <div>
              <span className="font-bold text-foreground tracking-tight text-sm block">SmartWarehouse</span>
              <span className="text-[9px] text-muted-foreground font-mono">Pegawai Workspace</span>
            </div>
          </div>

          <div className="p-4 mx-3 my-4 bg-background/60 border border-border/40 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-600/25 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-400 text-xs">
                {currentUser?.name.substring(0, 2).toUpperCase() || "PE"}
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-foreground truncate">{currentUser?.name || "Siti Rahma"}</span>
                <span className="block text-[9px] text-muted-foreground font-medium">Pegawai Gudang</span>
              </div>
            </div>
          </div>

          <nav className="px-4 space-y-1">
            <span className="block text-[9px] font-bold text-muted-foreground uppercase tracking-widest px-3 mb-2">Aksi Pegawai</span>
            {navItems.map(item => {
              const active = pathname === item.path;
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium border transition-all duration-150 ${
                    active
                      ? "bg-emerald-600/10 text-emerald-500 border-emerald-500/20"
                      : "text-muted-foreground border-transparent hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-emerald-500" : "text-muted-foreground"}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-border">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-red-500 hover:bg-red-500/10 hover:text-red-400 border border-transparent hover:border-red-500/25 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-red-500/80" />
            <span>Keluar Sesi</span>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Tab navigation bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-border flex justify-around items-center z-40 px-2">
        {navItems.map(item => {
          const active = pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.path}
              className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-medium transition ${
                active 
                  ? "text-emerald-500" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className={`w-5 h-5 mb-1 ${active ? "text-emerald-500" : "text-muted-foreground"}`} />
              <span>{item.name.split(" ")[0]}</span> {/* Display first word */}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
