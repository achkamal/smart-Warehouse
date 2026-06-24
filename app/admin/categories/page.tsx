"use client";

import React, { useState } from "react";
import { useWarehouse } from "../../context/WarehouseContext";
import { Plus, Edit2, Trash2, X, Tags } from "lucide-react";

export default function AdminCategories() {
  const { categories, addCategory, updateCategory, deleteCategory } = useWarehouse();
  
  // Add Modal State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");

  // Edit Modal State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName) return;
    addCategory({ name: newName, description: newDescription });
    setNewName("");
    setNewDescription("");
    setIsAddOpen(false);
  };

  const handleEditClick = (cat: any) => {
    setEditingCategory(cat);
    setEditName(cat.name);
    setEditDescription(cat.description || "");
    setIsEditOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editName) return;
    updateCategory(editingCategory.id, { name: editName, description: editDescription });
    setIsEditOpen(false);
    setEditingCategory(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border pb-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl flex items-center gap-2">
            <Tags className="w-6 h-6 text-primary" /> Kategori Barang
          </h2>
          <p className="text-xs text-muted-foreground mt-1">Kelola master data kategori untuk pengelompokan item inventory</p>
        </div>
        <div className="flex items-center">
          <button
            onClick={() => setIsAddOpen(true)}
            className="flex items-center justify-center gap-2 py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-xs font-bold transition shadow-lg shadow-primary/25 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kategori</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="glass border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-secondary text-muted-foreground font-semibold uppercase tracking-wider">
                <th className="py-3.5 px-4">Nama Kategori</th>
                <th className="py-3.5 px-4">Deskripsi</th>
                <th className="py-3.5 px-4 text-center w-24">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-muted-foreground">
                    Belum ada data kategori.
                  </td>
                </tr>
              ) : (
                categories.map(cat => (
                  <tr key={cat.id} className="hover:bg-secondary/15 transition">
                    <td className="py-3.5 px-4 font-semibold text-foreground">{cat.name}</td>
                    <td className="py-3.5 px-4 text-muted-foreground">{cat.description || "-"}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleEditClick(cat)}
                          title="Edit"
                          className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground border border-border cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if(confirm(`Yakin hapus kategori "${cat.name}"?`)) {
                              deleteCategory(cat.id);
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
              <span className="text-sm font-bold text-foreground uppercase tracking-wider">Tambah Kategori Baru</span>
              <button 
                onClick={() => setIsAddOpen(false)}
                className="p-1 rounded bg-secondary hover:bg-secondary/80 border border-border cursor-pointer"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Nama Kategori</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Bahan Bangunan"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground placeholder-muted-foreground/60 focus:outline-none focus:border-primary text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Deskripsi (Opsional)</label>
                <textarea
                  placeholder="Catatan mengenai kategori..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground placeholder-muted-foreground/60 focus:outline-none focus:border-primary text-xs min-h-[80px]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-bold transition shadow-lg cursor-pointer"
              >
                Simpan Kategori
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditOpen && editingCategory && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md glass border border-border rounded-xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <span className="text-sm font-bold text-foreground uppercase tracking-wider block">Ubah Kategori</span>
              <button 
                onClick={() => {
                  setIsEditOpen(false);
                  setEditingCategory(null);
                }}
                className="p-1 rounded bg-secondary hover:bg-secondary/80 border border-border cursor-pointer"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Nama Kategori</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-muted-foreground font-semibold uppercase tracking-wider block">Deskripsi (Opsional)</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full p-2.5 bg-secondary border border-border rounded-lg text-foreground focus:outline-none focus:border-primary text-xs min-h-[80px]"
                />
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
