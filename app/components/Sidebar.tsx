"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useWarehouse } from "../context/WarehouseContext";
import {
  LayoutDashboard,
  Boxes,
  Users,
  FilePieChart,
  LogOut,
  Menu,
  X,
  Warehouse,
  Bell,
  CheckCheck,
  Trash2,
  Sun,
  Moon,
  QrCode,
  UserCheck,
  Tags
} from "lucide-react";

export const Sidebar: React.FC = () => {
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
  const [isOpen, setIsOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const menuItems = [
    { name: "Overview", path: "/admin", icon: LayoutDashboard },
    { name: "Barang", path: "/admin/inventory", icon: Boxes },
    { name: "Kategori Barang", path: "/admin/categories", icon: Tags },
    { name: "Kelola Pegawai", path: "/admin/employees", icon: Users },
    { name: "Presensi RFID", path: "/admin/attendance", icon: UserCheck },
    { name: "Laporan & Log", path: "/admin/reports", icon: FilePieChart },
  ];

  const handleLogout = () => {
    logOut();
    router.push("/");
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <>
      {/* Mobile top bar */}
      <header className="lg:hidden w-full bg-card border-b border-border h-16 px-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <Warehouse className="w-6 h-6 text-blue-500" />
          <span className="font-bold text-foreground tracking-tight text-sm">SmartWarehouse</span>
          <span className="text-[9px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded font-bold uppercase">
            Admin
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* Theme Toggle mobile */}
          <button
            onClick={toggleTheme}
            title={theme === "light" ? "Mode Gelap" : "Mode Terang"}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground bg-secondary border border-border cursor-pointer transition-colors"
          >
            {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-yellow-400" />}
          </button>

          {/* Notification bell mobile */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground bg-secondary border border-border cursor-pointer transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white font-mono text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          <button
            onClick={() => setIsOpen(!isOpen)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground bg-secondary border border-border cursor-pointer transition-colors"
          >
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Backdrop for mobile drawer */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-card border-r border-border flex flex-col justify-between transform transition-transform duration-300 lg:translate-x-0 lg:h-screen ${isOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Brand header */}
          <div className="h-16 flex items-center gap-2.5 px-6 border-b border-border">
            <Warehouse className="w-7 h-7 text-blue-500" />
            <div>
              <span className="font-bold text-foreground tracking-tight text-base block">SmartWarehouse</span>
              <span className="text-[10px] text-muted-foreground font-mono">IoT Integrated Web v1.0</span>
            </div>
          </div>

          {/* User profile info block */}
          <div className="p-4 mx-3 my-4 bg-background border border-border/60 rounded-xl flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-600/25 border border-blue-500/30 flex items-center justify-center font-bold text-blue-500 text-sm">
              {currentUser?.name.substring(0, 2).toUpperCase() || "AD"}
            </div>
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-foreground truncate">{currentUser?.name || "Budi Santoso"}</span>
              <span className="block text-[10px] text-muted-foreground font-medium">Administrator</span>
            </div>
          </div>

          {/* Nav menu links */}
          <nav className="flex-1 px-4 space-y-1.5">
            <span className="block text-[9px] font-bold text-muted-foreground uppercase tracking-widest px-3 mb-2">Menu Utama</span>
            {menuItems.map(item => {
              const active = pathname === item.path;
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium border transition-all duration-150 ${active
                      ? "bg-blue-600/10 text-blue-500 border-blue-500/20"
                      : "text-muted-foreground border-transparent hover:bg-secondary hover:text-foreground"
                    }`}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-blue-500" : "text-muted-foreground"}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-border space-y-2">
          {/* Theme Toggle desktop */}
          <div className="hidden lg:block">
            <button
              onClick={toggleTheme}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border border-transparent hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3">
                {theme === "light" ? <Moon className="w-4 h-4 text-muted-foreground" /> : <Sun className="w-4 h-4 text-yellow-400" />}
                <span>{theme === "light" ? "Mode Gelap" : "Mode Terang"}</span>
              </div>
              <span className="text-[10px] bg-secondary border border-border px-1.5 py-0.5 rounded font-mono">
                {theme.toUpperCase()}
              </span>
            </button>
          </div>

          {/* Notification bell desktop */}
          <div className="hidden lg:block relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${showNotifications
                  ? "bg-secondary text-foreground border-border"
                  : "text-muted-foreground border-transparent hover:bg-secondary hover:text-foreground"
                }`}
            >
              <div className="flex items-center gap-3">
                <Bell className="w-4 h-4 text-muted-foreground" />
                <span>Pusat Notifikasi</span>
              </div>
              {unreadCount > 0 && (
                <span className="bg-red-500 text-white font-mono text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-red-500 hover:bg-red-500/10 hover:text-red-400 border border-transparent hover:border-red-500/25 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-red-500/80" />
            <span>Keluar Sistem</span>
          </button>
        </div>
      </aside>

      {/* Floating Notification Tray */}
      {showNotifications && (
        <div className="fixed top-18 right-4 lg:top-auto lg:bottom-18 lg:left-68 z-50 w-80 glass border border-border rounded-xl shadow-2xl p-4 flex flex-col max-h-[400px]">
          <div className="flex items-center justify-between border-b border-border pb-2 mb-3">
            <span className="text-xs font-bold text-foreground uppercase tracking-wider">Notifikasi IoT</span>
            <div className="flex gap-2">
              <button
                onClick={markAllNotificationsAsRead}
                title="Tandai semua dibaca"
                className="p-1 rounded bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={clearNotifications}
                title="Hapus semua"
                className="p-1 rounded bg-secondary hover:bg-secondary/80 text-red-400 hover:text-red-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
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
                  className={`p-2.5 rounded-lg border text-xs transition ${n.type === "danger"
                      ? "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
                      : n.type === "warning"
                        ? "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400"
                        : n.type === "success"
                          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                          : "bg-secondary border-border text-foreground"
                    } ${!n.read ? "border-l-4 border-l-primary" : ""}`}
                >
                  <div className="flex justify-between items-start mb-0.5">
                    <span className="font-semibold">{n.title}</span>
                    <span className="text-[9px] text-muted-foreground font-mono">{n.timestamp.split(" ")[1]}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </>
  );
};
