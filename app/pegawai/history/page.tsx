"use client";

import React, { useState } from "react";
import { useWarehouse } from "../../context/WarehouseContext";
import { Search, ArrowDownLeft, ArrowUpRight, History } from "lucide-react";

export default function PegawaiHistory() {
  const { transactions, currentUser } = useWarehouse();
  const [search, setSearch] = useState("");

  // Filter transactions handled by CURRENT operator only
  const myTransactions = transactions.filter(tx => {
    // Check if operator name contains or matches current user's name
    const operatorName = tx.operatorName.toLowerCase();
    const currentName = currentUser ? currentUser.name.toLowerCase() : "siti";
    return operatorName.includes(currentName) || currentName.includes(operatorName);
  });

  const filteredMyTxs = myTransactions.filter(tx => 
    tx.itemName.toLowerCase().includes(search.toLowerCase()) ||
    tx.itemSku.toLowerCase().includes(search.toLowerCase()) ||
    tx.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-md mx-auto space-y-6">
      
      {/* Header */}
      <div className="border-b border-border pb-4">
        <h2 className="text-lg font-bold tracking-tight text-foreground">Riwayat Pencatatan Saya</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Daftar rekaman transaksi QR Code barang masuk/keluar yang telah Anda catat</p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Cari SKU, nama barang, atau ID transaksi..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-card border border-border rounded-xl text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-emerald-500 transition"
        />
      </div>

      {/* History log block list */}
      <div className="space-y-3">
        {filteredMyTxs.length === 0 ? (
          <div className="glass border border-border rounded-2xl p-8 text-center text-muted-foreground text-xs flex flex-col items-center gap-2">
            <History className="w-8 h-8 text-muted-foreground/30" />
            <span>Belum ada transaksi yang tercatat oleh Anda.</span>
          </div>
        ) : (
          filteredMyTxs.map((tx, idx) => (
            <div 
              key={tx.id || idx}
              className="glass border border-border rounded-xl p-4 flex items-center justify-between text-xs hover:border-muted-foreground/30 transition"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-muted-foreground text-[10px]">{tx.id}</span>
                  <span className="text-[10px] text-muted-foreground font-mono">{tx.timestamp.split(" ")[1]} ({tx.timestamp.split(" ")[0]})</span>
                </div>
                <h4 className="font-semibold text-foreground truncate max-w-[200px]">{tx.itemName}</h4>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-muted-foreground text-[10px]">{tx.itemSku}</span>
                  <span className="text-muted-foreground/40">•</span>
                  <span className="text-muted-foreground text-[11px] font-semibold">{tx.quantity} unit ({tx.weight} Kg)</span>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[9px] uppercase border ${
                  tx.type === "Masuk"
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                    : "bg-red-500/10 text-red-650 dark:text-red-400 border-red-500/25"
                }`}>
                  {tx.type === "Masuk" ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                  {tx.type}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
}
