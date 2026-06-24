"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useWarehouse, InventoryItem } from "../../context/WarehouseContext";
import { Search, Plus, Edit2, Trash2, X, Layers, MapPin, Printer, Download, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

export default function AdminInventory() {
  const { items, addItem, updateItem, deleteItem, categories: dbCategories } = useWarehouse();
  
  // Search & Filter state
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Add Modal State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSku, setNewSku] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newQuantity, setNewQuantity] = useState(0);
  const [newUnitWeight, setNewUnitWeight] = useState(1);
  const [newLocation, setNewLocation] = useState("");
  const [newMinStock, setNewMinStock] = useState(10);

  // Edit Modal State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editQuantity, setEditQuantity] = useState(0);
  const [editUnitWeight, setEditUnitWeight] = useState(1);
  const [editLocation, setEditLocation] = useState("");
  const [editMinStock, setEditMinStock] = useState(10);

  // Categories list
  const categories = ["All", ...dbCategories.map(c => c.name), "Lainnya"];

  // Filter items
  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) || 
                          item.sku.toLowerCase().includes(search.toLowerCase()) ||
                          item.location.toLowerCase().includes(search.toLowerCase());
    
    const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
    const matchesStatus = statusFilter === "All" || item.status === statusFilter;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Print & Download states
  const [actionState, setActionState] = useState<{ mode: "PRINT" | "DOWNLOAD" | "DOWNLOAD_ALL", id: string | "ALL" } | null>(null);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!actionState) return;

    const executeAction = async () => {
      // Allow DOM to paint
      await new Promise(r => setTimeout(r, 400));

      const container = document.getElementById("print-or-download-container");
      if (!container) {
        toast.error("Gagal: Kontainer gambar tidak ditemukan di sistem.");
        setActionState(null);
        return;
      }

      if (actionState.mode === "PRINT") {
        window.print();
        setActionState(null);
      } 
      else if (actionState.mode === "DOWNLOAD") {
        const badge = container.querySelector(".print-badge") as HTMLElement;
        if (badge) {
          try {
            // Some browsers require explicit width and height options or wait for SVG
            const canvas = await html2canvas(badge, { scale: 3, backgroundColor: "#ffffff", logging: false });
            const url = canvas.toDataURL("image/png");
            const a = document.createElement("a");
            a.href = url;
            const item = items.find(i => i.id === actionState.id);
            a.download = `Label_QR_${item?.sku || "item"}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            toast.success("Label QR Code berhasil diunduh!");
          } catch (e: any) {
            console.error(e);
            toast.error(`Gagal render gambar: ${e.message || "Unknown error"}`);
          }
        } else {
           toast.error("Gagal: Elemen badge tidak ditemukan.");
        }
        setActionState(null);
      }
      else if (actionState.mode === "DOWNLOAD_ALL") {
        try {
          toast.info("Sedang men-generate PDF, mohon tunggu sebentar...");
          const badges = container.querySelectorAll(".print-badge");
          
          if (badges.length === 0) {
             toast.error("Tidak ada data label untuk di-generate.");
             setActionState(null);
             return;
          }

          const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
          const a4Width = 210;
          const a4Height = 297;
          const margin = 10;
          const spacing = 5;
          let currentX = margin;
          let currentY = margin;
          let rowHeight = 0;
          
          for (let i = 0; i < badges.length; i++) {
            const badge = badges[i] as HTMLElement;
            const canvas = await html2canvas(badge, { scale: 2, backgroundColor: "#ffffff", logging: false });
            const imgData = canvas.toDataURL("image/png");
            
            const badgeW = 45; // mm width on PDF
            const badgeH = (canvas.height * badgeW) / canvas.width;
            
            if (currentX + badgeW > a4Width - margin) {
              currentX = margin;
              currentY += rowHeight + spacing;
              rowHeight = 0;
            }
            
            if (currentY + badgeH > a4Height - margin) {
              pdf.addPage();
              currentX = margin;
              currentY = margin;
              rowHeight = 0;
            }
            
            pdf.addImage(imgData, "PNG", currentX, currentY, badgeW, badgeH);
            currentX += badgeW + spacing;
            rowHeight = Math.max(rowHeight, badgeH);
          }
          
          pdf.save("Semua_Label_QR_Gudang.pdf");
          toast.success("PDF berhasil diunduh!");
        } catch (e: any) {
          console.error(e);
          toast.error(`Gagal render PDF: ${e.message || "Unknown error"}`);
        }
        setActionState(null);
      }
    };

    executeAction();
  }, [actionState, items]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newSku || !newLocation) return;

    addItem({
      name: newName,
      sku: newSku,
      category: newCategory || (dbCategories.length > 0 ? dbCategories[0].name : "Lainnya"),
      quantity: Number(newQuantity),
      unitWeight: Number(newUnitWeight),
      location: newLocation,
      minStock: Number(newMinStock)
    });

    // Reset form
    setNewName("");
    setNewSku("");
    setNewCategory("");
    setNewQuantity(0);
    setNewUnitWeight(1);
    setNewLocation("");
    setNewMinStock(10);
    setIsAddOpen(false);
  };

  const handleEditClick = (item: InventoryItem) => {
    setEditingItem(item);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditQuantity(item.quantity);
    setEditUnitWeight(item.unitWeight);
    setEditLocation(item.location);
    setEditMinStock(item.minStock);
    setIsEditOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editName || !editLocation) return;

    updateItem(editingItem.id, {
      name: editName,
      category: editCategory,
      quantity: Number(editQuantity),
      unitWeight: Number(editUnitWeight),
      location: editLocation,
      minStock: Number(editMinStock)
    });

    setIsEditOpen(false);
    setEditingItem(null);
  };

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
    <div className="space-y-6">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body > *:not(.print-badge-container) {
            display: none !important;
          }
          body {
            background: none !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
          }
          .print-badge-container, .print-badge-container * {
            visibility: visible;
          }
          .print-badge-container {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            display: flex !important;
            flex-wrap: wrap !important;
            gap: 12px !important;
            justify-content: flex-start !important;
            background: white !important;
          }
          .print-badge {
            width: 160px !important;
            border: 1px solid #000 !important;
            padding: 8px !important;
            border-radius: 6px !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            page-break-inside: avoid;
            margin-bottom: 12px;
            background: white !important;
          }
          .print-badge * {
            color: #000 !important;
          }
        }
      `}} />

      {/* Off-screen Print/Download View Container */}
      {mounted && actionState && createPortal(
        <div 
          id="print-or-download-container"
          className="print-badge-container"
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            width: "210mm",
            backgroundColor: "white",
            padding: "20px",
            zIndex: -9999,
            display: "flex",
            flexWrap: "wrap",
            gap: "12px",
            justifyContent: "flex-start",
          }}
        >
          {items
            .filter(item => actionState.id === "ALL" || item.id === actionState.id)
            .map(item => (
              <div 
                key={`print-${item.id}`} 
                className="print-badge"
                style={{
                  width: "150px",
                  border: "1.5px solid #333",
                  borderRadius: "4px",
                  padding: "6px 8px 8px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  backgroundColor: "#ffffff",
                  fontFamily: "Arial, Helvetica, sans-serif",
                  gap: "0px",
                }}
              >
                {/* Header */}
                <div style={{
                  width: "100%",
                  borderBottom: "1px dashed #aaa",
                  paddingBottom: "4px",
                  textAlign: "center",
                }}>
                  <div style={{
                    fontSize: "6px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "2px",
                    color: "#888",
                  }}>SMART WAREHOUSE</div>
                  <div style={{
                    fontSize: "7px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    color: "#333",
                    marginTop: "1px",
                  }}>LABEL BARCODE RAK</div>
                </div>

                {/* QR Code */}
                <div style={{ padding: "4px 0 2px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <QRCodeSVG
                    value={item.sku}
                    size={80}
                    level="H"
                    includeMargin={false}
                  />
                </div>

                {/* SKU Code */}
                <div style={{ width: "100%", textAlign: "center", marginTop: "2px" }}>
                  <span style={{
                    display: "inline-block",
                    fontFamily: "'Courier New', Courier, monospace",
                    fontSize: "8px",
                    fontWeight: 900,
                    color: "#000",
                    border: "1.5px solid #000",
                    padding: "2px 6px",
                    borderRadius: "2px",
                    backgroundColor: "#f0f0f0",
                    letterSpacing: "0.5px",
                    lineHeight: "1.3",
                  }}>
                    {item.sku}
                  </span>
                </div>

                {/* Item Name */}
                <div style={{
                  fontSize: "7.5px",
                  fontWeight: 800,
                  color: "#222",
                  marginTop: "3px",
                  lineHeight: "1.2",
                  textAlign: "center",
                  width: "100%",
                  wordBreak: "break-word",
                }}>
                  {item.name}
                </div>

                {/* Category & Location */}
                <div style={{
                  fontSize: "6px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "#888",
                  marginTop: "2px",
                  textAlign: "center",
                  lineHeight: "1.2",
                }}>
                  {item.category} • <span style={{ fontFamily: "'Courier New', Courier, monospace" }}>{item.location}</span>
                </div>
              </div>
            ))}
        </div>,
        document.body
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border pb-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Master Data Barang</h2>
          <p className="text-xs text-muted-foreground mt-1">Kelola stok inventory, ambang batas minimum, lokasi dan kode QR barang</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActionState({ mode: "PRINT", id: "ALL" })}
            className="flex items-center justify-center gap-2 py-2.5 px-3 bg-secondary border border-border hover:bg-secondary/80 text-foreground rounded-lg text-xs font-bold transition cursor-pointer"
            title="Cetak Semua QR Code"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Cetak Semua</span>
          </button>
          <button
            onClick={() => setIsAddOpen(true)}
            className="flex items-center justify-center gap-2 py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-xs font-bold transition shadow-lg shadow-primary/25 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Barang</span>
          </button>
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
            className="w-full pl-10 pr-4 py-2 bg-secondary border border-border rounded-lg text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary transition"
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
              className="py-1.5 px-3 bg-secondary border border-border rounded-lg focus:outline-none focus:border-primary text-foreground cursor-pointer text-xs"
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
              className="py-1.5 px-3 bg-secondary border border-border rounded-lg focus:outline-none focus:border-primary text-foreground cursor-pointer text-xs"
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
                <th className="py-3.5 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-muted-foreground">
                    Tidak ditemukan barang pencocokan filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => (
                  <tr key={item.id} className="hover:bg-secondary/15 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-primary">{item.sku}</td>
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
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setActionState({ mode: "PRINT", id: item.id })}
                          title="Cetak QR Label"
                          className="p-1.5 rounded hover:bg-blue-500/10 text-muted-foreground hover:text-blue-500 border border-border cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleEditClick(item)}
                          title="Edit"
                          className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground border border-border cursor-pointer ml-1"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if(confirm(`Yakin hapus ${item.name} dari database?`)) {
                              deleteItem(item.id);
                            }
                          }}
                          title="Hapus"
                          className="p-1.5 rounded hover:bg-red-500/10 text-muted-foreground hover:text-red-500 border border-border cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md glass border border-border rounded-xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <span className="text-sm font-bold text-foreground uppercase tracking-wider">Tambah Barang Master Baru</span>
              <button 
                onClick={() => setIsAddOpen(false)}
                className="p-1 rounded bg-secondary hover:bg-secondary/80 border border-border cursor-pointer"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5 col-span-2">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Nama Barang</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Semen Gresik 50Kg"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground placeholder-muted-foreground/60 focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Kode SKU / QR</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: QR-CAT-008"
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground font-mono placeholder-muted-foreground/60 focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Kategori</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  >
                    {categories.slice(1).map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Stok Awal (Unit)</label>
                  <input
                    type="number"
                    min="0"
                    value={newQuantity}
                    onChange={(e) => setNewQuantity(Number(e.target.value))}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Berat per Unit (Kg)</label>
                  <input
                    type="number"
                    min="1"
                    value={newUnitWeight}
                    onChange={(e) => setNewUnitWeight(Number(e.target.value))}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Min. Stock Alert</label>
                  <input
                    type="number"
                    min="1"
                    value={newMinStock}
                    onChange={(e) => setNewMinStock(Number(e.target.value))}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Lokasi Penyimpanan</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Rak Utama A4"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground placeholder-muted-foreground/60 focus:outline-none focus:border-primary text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-bold transition shadow-lg cursor-pointer"
              >
                Simpan ke Database Master
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditOpen && editingItem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md glass border border-border rounded-xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <div>
                <span className="text-sm font-bold text-foreground uppercase tracking-wider block">Ubah Master Barang</span>
                <span className="text-[10px] text-primary font-mono mt-0.5 block">{editingItem.sku}</span>
              </div>
              <button 
                onClick={() => {
                  setIsEditOpen(false);
                  setEditingItem(null);
                }}
                className="p-1 rounded bg-secondary hover:bg-secondary/80 border border-border cursor-pointer"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5 col-span-2">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Nama Barang</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Kategori</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  >
                    {categories.slice(1).map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Lokasi Penyimpanan</label>
                  <input
                    type="text"
                    required
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Kuantitas Stok (Unit)</label>
                  <input
                    type="number"
                    min="0"
                    value={editQuantity}
                    onChange={(e) => setEditQuantity(Number(e.target.value))}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Berat per Unit (Kg)</label>
                  <input
                    type="number"
                    min="1"
                    value={editUnitWeight}
                    onChange={(e) => setEditUnitWeight(Number(e.target.value))}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Min. Stock Alert</label>
                  <input
                    type="number"
                    min="1"
                    value={editMinStock}
                    onChange={(e) => setEditMinStock(Number(e.target.value))}
                    className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-bold transition shadow-lg cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
