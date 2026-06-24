"use client";

import React, { useState, useEffect, useRef } from "react";
import { useWarehouse, InventoryItem } from "../../context/WarehouseContext";
import { QrCode, ArrowDownLeft, ArrowUpRight, Scale, Info, Check } from "lucide-react";
import { toast } from "sonner";

export default function PegawaiScan() {
  const { items, addTransaction, currentUser } = useWarehouse();

  // Scan states
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [isScanning, setIsScanning] = useState(true);
  const [scanType, setScanType] = useState<"Masuk" | "Keluar">("Masuk");
  const [quantity, setQuantity] = useState<number | "">(1);
  const [isSuccess, setIsSuccess] = useState(false);
  const [lastLoggedTx, setLastLoggedTx] = useState<any>(null);

  const qrCodeInstanceRef = useRef<any>(null);

  // Initialize and run html5-qrcode camera scanner
  useEffect(() => {
    let active = true;
    let scanner: any = null;

    const startScanner = async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!active) return;

        const container = document.getElementById("qr-reader-container");
        if (!container) return;

        scanner = new Html5Qrcode("qr-reader-container");
        qrCodeInstanceRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: (width: number, height: number) => {
              const size = Math.min(width, height) * 0.7;
              return { width: size, height: size };
            }
          },
          (decodedText: string) => {
            const matched = items.find(
              i => i.sku === decodedText || i.sku.toLowerCase() === decodedText.toLowerCase()
            );
            if (matched) {
              setSelectedItem(matched);
              setIsScanning(false);
              setQuantity(1);
              toast.success(`QR Code terdeteksi: ${matched.sku} - ${matched.name}`);
              
              if (scanner && scanner.isScanning) {
                scanner.stop().catch((err: any) => console.error("Error stopping scanner on success", err));
              }
            } else {
              toast.error(`QR Code tidak dikenal: "${decodedText}"`);
            }
          },
          () => {
            // Silence scanning frame parse errors
          }
        );
      } catch (err: any) {
        console.error("Camera scanner startup failed:", err);
      }
    };

    if (isScanning && !isSuccess && !selectedItem) {
      // Small delay to ensure div is rendered and mounted in DOM
      const timer = setTimeout(() => {
        startScanner();
      }, 300);
      return () => {
        clearTimeout(timer);
        active = false;
        if (scanner && scanner.isScanning) {
          scanner.stop().catch((err: any) => console.error("Error stopping scanner on cleanup", err));
        }
      };
    }

    return () => {
      active = false;
      if (scanner && scanner.isScanning) {
        scanner.stop().catch((err: any) => console.error("Error stopping scanner on cleanup", err));
      }
    };
  }, [isScanning, isSuccess, selectedItem, items]);

  // Trigger simulated QR camera detection
  const handleSimulateQRScan = (sku: string) => {
    if (sku === "none") {
      setSelectedItem(null);
      setIsScanning(true);
      return;
    }
    const matched = items.find(i => i.sku === sku);
    if (matched) {
      setSelectedItem(matched);
      setIsScanning(false);
      setQuantity(1);
      toast.success(`QR Code terdeteksi: ${matched.sku} - ${matched.name}`);
    }
  };

  const handleSubmitTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !currentUser) return;

    const parsedQty = Number(quantity) || 1;

    if (scanType === "Keluar" && selectedItem.quantity < parsedQty) {
      toast.error(`Gagal: Stok ${selectedItem.name} tidak mencukupi (Tersisa: ${selectedItem.quantity} unit)`);
      return;
    }

    const weight = parsedQty * selectedItem.unitWeight;
    const operator = currentUser.name;

    addTransaction({
      type: scanType,
      itemSku: selectedItem.sku,
      itemName: selectedItem.name,
      quantity: parsedQty,
      weight,
      operatorName: operator
    });

    setLastLoggedTx({
      name: selectedItem.name,
      sku: selectedItem.sku,
      type: scanType,
      quantity: parsedQty,
      weight
    });

    setIsSuccess(true);
    setSelectedItem(null);
  };

  const handleResetScanner = () => {
    setIsSuccess(false);
    setLastLoggedTx(null);
    setIsScanning(true);
    setSelectedItem(null);
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      
      {/* Header */}
      <div className="border-b border-border pb-4">
        <h2 className="text-lg font-bold tracking-tight text-foreground">Scan QR Code Barang</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Catat barang masuk atau keluar menggunakan kamera scan QR</p>
      </div>

      {/* Success State */}
      {isSuccess && lastLoggedTx && (
        <div className="glass border border-emerald-500/25 bg-emerald-500/5 rounded-2xl p-6 text-center space-y-4 animate-in fade-in zoom-in-95 duration-150">
          <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
            <Check className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-foreground">Transaksi Berhasil Dicatat</h3>
            <p className="text-xs text-muted-foreground">Database gudang telah diperbarui secara real-time.</p>
          </div>

          <div className="p-4 rounded-xl bg-secondary border border-border text-left text-xs space-y-2.5">
            <div className="flex justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Barang</span>
              <span className="font-semibold text-foreground">{lastLoggedTx.name}</span>
            </div>
            <div className="flex justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Kode SKU</span>
              <span className="font-mono text-foreground font-bold">{lastLoggedTx.sku}</span>
            </div>
            <div className="flex justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Tipe Alur</span>
              <span className={`font-semibold ${lastLoggedTx.type === "Masuk" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                Barang {lastLoggedTx.type}
              </span>
            </div>
            <div className="flex justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Volume Jumlah</span>
              <span className="font-semibold text-foreground font-mono">{lastLoggedTx.quantity} unit</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Muatan</span>
              <span className="font-semibold text-foreground font-mono">{lastLoggedTx.weight} Kg</span>
            </div>
          </div>

          <button
            onClick={handleResetScanner}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-emerald-950/20 cursor-pointer"
          >
            Pindai QR Barang Lain
          </button>
        </div>
      )}

      {/* Main Scanner viewport layout */}
      {!isSuccess && isScanning && (
        <div className="space-y-5">
          {/* Camera Viewfinder mockup */}
          <div className="relative aspect-square w-full rounded-2xl border-2 border-border bg-card overflow-hidden flex flex-col items-center justify-center">
            
            {/* Real Camera Feed */}
            <div className="absolute inset-0 overflow-hidden bg-black z-0">
              <div 
                id="qr-reader-container" 
                className="w-full h-full [&>video]:object-cover [&>video]:w-full [&>video]:h-full [&>div]:hidden"
              />
            </div>

            {/* Viewfinder scanner neon target box */}
            <div className="absolute w-48 h-48 border-2 border-emerald-500/60 rounded-2xl flex items-center justify-center z-10">
              <div className="absolute inset-0 border-2 border-emerald-500 rounded-2xl animate-pulse" />
              {/* Laser scanning bar horizontal */}
              <div className="absolute left-0 right-0 h-[2px] bg-emerald-400 shadow-[0_0_10px_#10b981] top-1/2 -translate-y-1/2 animate-bounce" />
            </div>

            {/* Camera active overlay */}
            <div className="absolute top-4 left-4 flex items-center gap-1 text-[10px] text-muted-foreground bg-secondary/80 backdrop-blur-xs py-1 px-2.5 rounded-full border border-border z-10">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
              <span>KAMERA AKTIF</span>
            </div>

            {/* Instruction overlay */}
            <div className="absolute bottom-4 text-center px-4 z-10">
              <span className="text-[10px] text-muted-foreground tracking-wide font-medium bg-secondary border border-border px-3 py-1.5 rounded-full">
                Arahkan kamera ke kode QR barang
              </span>
            </div>

            {/* Visual Icon backdrop */}
            <QrCode className="w-16 h-16 text-muted-foreground/10 absolute z-0" />
          </div>

          {/* QR Scan controller selectors */}
          <div className="p-4 rounded-xl border border-border bg-card glass space-y-3">
            <span className="block text-[10px] font-bold text-muted-foreground uppercase tracking-widest text-center">Detektor QR Kamera</span>
            
            <div className="space-y-1.5">
              <label className="text-[10px] text-muted-foreground font-semibold block">Simulasikan Deteksi Kamera (Alternatif):</label>
              <select
                onChange={(e) => handleSimulateQRScan(e.target.value)}
                defaultValue="none"
                className="w-full p-2.5 bg-card border border-border rounded-lg text-xs text-foreground cursor-pointer focus:outline-none focus:border-emerald-500"
              >
                <option value="none">-- Kamera Belum Mendeteksi QR --</option>
                {items.map(item => (
                  <option key={item.id} value={item.sku}>
                    Scan: {item.name} ({item.sku})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Transaction input form unlocked after scan */}
      {!isSuccess && !isScanning && selectedItem && (
        <div className="glass border border-border rounded-2xl p-5 space-y-4 animate-in fade-in zoom-in-95 duration-100">
          
          {/* Header metadata */}
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block">Scan Teridentifikasi</span>
              <span className="text-base font-bold text-foreground mt-0.5 block">{selectedItem.name}</span>
            </div>
            <button
              onClick={() => { setSelectedItem(null); setIsScanning(true); }}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground underline cursor-pointer"
            >
              Batal / Reset
            </button>
          </div>

          <form onSubmit={handleSubmitTransaction} className="space-y-4 text-xs">
            
            {/* Readonly details grid */}
            <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-secondary border border-border">
              <div>
                <span className="text-[10px] text-muted-foreground font-bold block uppercase tracking-wider">SKU CODE</span>
                <span className="font-mono text-blue-500 dark:text-blue-400 font-bold mt-0.5 block">{selectedItem.sku}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground font-bold block uppercase tracking-wider">LOKASI RAK</span>
                <span className="text-foreground font-semibold mt-0.5 block">{selectedItem.location}</span>
              </div>
              <div className="col-span-2 border-t border-border pt-2 mt-2 flex justify-between items-center">
                <span className="text-muted-foreground">Stok Tersedia Saat Ini:</span>
                <span className="font-bold text-foreground font-mono">{selectedItem.quantity} unit ({selectedItem.totalWeight.toLocaleString()} Kg)</span>
              </div>
            </div>

            {/* Type selector: Masuk vs Keluar */}
            <div className="space-y-1.5">
              <label className="text-zinc-400 dark:text-muted-foreground font-bold uppercase tracking-wider block">Tipe Pencatatan</label>
              <div className="grid grid-cols-2 gap-2 bg-secondary p-1 rounded-lg border border-border">
                <button
                  type="button"
                  onClick={() => setScanType("Masuk")}
                  className={`flex items-center justify-center gap-1.5 py-2.5 font-bold rounded transition-all cursor-pointer ${
                    scanType === "Masuk"
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  <span>Barang Masuk</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScanType("Keluar")}
                  className={`flex items-center justify-center gap-1.5 py-2.5 font-bold rounded transition-all cursor-pointer ${
                    scanType === "Keluar"
                      ? "bg-red-650 text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>Barang Keluar</span>
                </button>
              </div>
            </div>

            {/* Quantity */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-muted-foreground font-bold uppercase tracking-wider block">Kuantitas (Unit)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={quantity}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "") {
                      setQuantity("");
                    } else {
                      setQuantity(Number(val));
                    }
                  }}
                  className="w-full p-2.5 bg-card border border-border rounded-lg text-foreground font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Weight multiplication */}
              <div className="space-y-1.5">
                <label className="text-muted-foreground font-bold uppercase tracking-wider block">Estimasi Beban (Kg)</label>
                <div className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground font-mono font-semibold flex items-center justify-between">
                  <span>{(Number(quantity) || 0) * selectedItem.unitWeight} Kg</span>
                  <Scale className="w-3.5 h-3.5 text-muted-foreground" />
                </div>
              </div>
            </div>

            {/* Helper tips */}
            <div className="p-2.5 rounded-lg bg-secondary border border-border text-[10px] text-muted-foreground flex items-start gap-2">
              <Info className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0 mt-0.5" />
              <span>
                Penerimaan/Pengeluaran akan tercatat atas nama Anda. Pastikan kuantitas fisik sesuai dengan isian form sebelum dikirim.
              </span>
            </div>

            {/* Submit button */}
            <button
              type="submit"
              className={`w-full py-3 rounded-xl text-xs font-bold tracking-wide transition cursor-pointer shadow-lg ${
                scanType === "Masuk"
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/20"
                  : "bg-red-600 hover:bg-red-500 text-white shadow-red-950/20"
              }`}
            >
              Kirim Pencatatan Transaksi
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
