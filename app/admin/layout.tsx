"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWarehouse } from "../context/WarehouseContext";
import { Sidebar } from "../components/Sidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { currentUser } = useWarehouse();

  // Simple client-side guard
  useEffect(() => {
    const storedUser = localStorage.getItem("wh_user");
    if (!storedUser && !currentUser) {
      router.push("/");
    } else {
      const user = currentUser || JSON.parse(storedUser!);
      if (user.role !== "Admin") {
        router.push("/pegawai");
      }
    }
  }, [currentUser, router]);

  // If loading or wrong role, render placeholder briefly
  if (!currentUser && typeof window !== "undefined" && !localStorage.getItem("wh_user")) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground text-xs font-medium">
        Memeriksa otorisasi...
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-background text-foreground animate-fade-in">
      {/* Collapsible/Responsive sidebar */}
      <Sidebar />

      {/* Main Admin Scroll View */}
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden lg:pl-64">
        {/* Content area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
          {children}
        </main>
      </div>

    </div>
  );
}
