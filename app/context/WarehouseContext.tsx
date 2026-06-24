"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { toast } from "sonner";
import { io } from "socket.io-client";

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  quantity: number;
  unitWeight: number; // in Kg
  totalWeight: number; // quantity * unitWeight
  location: string;
  status: "In Stock" | "Low Stock" | "Empty";
  minStock: number;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "Admin" | "Pegawai";
  status: "Aktif" | "Nonaktif";
}

export interface Transaction {
  id: string;
  type: "Masuk" | "Keluar";
  itemSku: string;
  itemName: string;
  quantity: number;
  weight: number; // in Kg
  operatorName: string;
  verificationStatus: "pending" | "verified" | "unverified" | "skipped";
  weightBefore: number | null;
  weightAfter: number | null;
  weightExpected: number | null;
  timestamp: string;
}

export interface SensorData {
  suhu: number; // in °C
  kelembapan: number; // in %
  asap: boolean; // true = Terdeteksi, false = Normal
  beratTotal: number; // in Kg
}

export interface NotificationAlert {
  id: string;
  title: string;
  message: string;
  type: "info" | "warning" | "danger" | "success";
  timestamp: string;
  read: boolean;
}

export interface DeviceStatus {
  id: string;
  deviceId: string;
  deviceName: string;
  type: string;
  isOnline: boolean;
  lastSeen: string;
  battery: number | null;
}

export interface WeightValidation {
  actualWeight: number;
  expectedWeight: number;
  deviation: number;
  deviationPct: number;
  status: "normal" | "warning" | "anomaly" | "critical";
  loadCellActive: boolean;
  timestamp?: string;
}

export interface WeightAnomaly {
  id: string;
  actualWeight: number;
  expectedWeight: number;
  deviation: number;
  deviationPct: number;
  severity: "warning" | "anomaly" | "critical" | "surplus";
  message: string;
  resolved: boolean;
  resolvedBy: string | null;
  resolvedAt: string | null;
  timestamp: string;
}

export interface VerificationStats {
  total: number;
  verified: number;
  unverified: number;
  pending: number;
  skipped: number;
  verificationRate: number;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Attendance {
  id: string;
  employeeId: string | null;
  employeeName: string;
  uid: string;
  type: "Masuk" | "Keluar";
  timestamp: string;
}

interface WarehouseContextType {
  categories: Category[];
  addCategory: (cat: Omit<Category, "id" | "createdAt" | "updatedAt">) => void;
  updateCategory: (id: string, cat: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  currentUser: Employee | null;
  setCurrentUser: (user: Employee | null) => void;
  items: InventoryItem[];
  addItem: (item: Omit<InventoryItem, "id" | "totalWeight" | "status">) => void;
  updateItem: (id: string, item: Partial<InventoryItem>) => void;
  deleteItem: (id: string) => void;
  employees: Employee[];
  addEmployee: (emp: Omit<Employee, "id">) => void;
  updateEmployee: (id: string, emp: Partial<Employee>) => void;
  deleteEmployee: (id: string) => void;
  resetEmployeePassword: (id: string) => void;
  transactions: Transaction[];
  addTransaction: (tx: Omit<Transaction, "id" | "timestamp" | "verificationStatus" | "weightBefore" | "weightAfter" | "weightExpected">) => void;
  sensors: SensorData;
  updateSensors: (data: Partial<SensorData>) => void;
  notifications: NotificationAlert[];
  addNotification: (title: string, message: string, type: "info" | "warning" | "danger" | "success") => void;
  markAllNotificationsAsRead: () => void;
  clearNotifications: () => void;
  logInAs: (role: "Admin" | "Pegawai", email?: string, password?: string) => Promise<boolean>;
  logOut: () => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  devices: DeviceStatus[];
  mqttConnected: boolean;
  publishMqttCommand: (topic: string, payload: any) => Promise<boolean>;
  attendanceLogs: Attendance[];
  weightValidation: WeightValidation;
  weightAnomalies: WeightAnomaly[];
  verificationStats: VerificationStats;
  resolveAnomaly: (id: string) => void;
}

const WarehouseContext = createContext<WarehouseContextType | undefined>(undefined);

// Initial inventory state
const initialItems: InventoryItem[] = [
  { id: "1", name: "Semen Padang", sku: "QR-SEMEN-001", category: "Bahan Bangunan", quantity: 120, unitWeight: 50, totalWeight: 6000, location: "Gudang Utama A1", status: "In Stock", minStock: 20 },
  { id: "2", name: "Besi Beton 12mm", sku: "QR-BESI-002", category: "Logam & Konstruksi", quantity: 180, unitWeight: 9, totalWeight: 1620, location: "Gudang Utama B3", status: "In Stock", minStock: 30 },
  { id: "3", name: "Kabel Tembaga Roll", sku: "QR-TEMBAGA-003", category: "Kelistrikan", quantity: 15, unitWeight: 20, totalWeight: 300, location: "Rak Komponen C2", status: "Low Stock", minStock: 20 },
  { id: "4", name: "Baja WF 150 (6m)", sku: "QR-BAJA-004", category: "Logam & Konstruksi", quantity: 0, unitWeight: 84, totalWeight: 0, location: "Yard Area D", status: "Empty", minStock: 5 },
  { id: "5", name: "Cat Tembok Putih 20L", sku: "QR-CAT-005", category: "Finishing", quantity: 45, unitWeight: 25, totalWeight: 1125, location: "Gudang Cairan B5", status: "In Stock", minStock: 10 }
];

// Initial employees state
const initialEmployees: Employee[] = [
  { id: "EMP-001", name: "Budi Santoso", email: "budi@smartwarehouse.com", phone: "081234567890", role: "Admin", status: "Aktif" },
  { id: "EMP-002", name: "Siti Rahma", email: "siti@smartwarehouse.com", phone: "089876543210", role: "Pegawai", status: "Aktif" },
  { id: "EMP-003", name: "Agus Wijaya", email: "agus@smartwarehouse.com", phone: "085544332211", role: "Pegawai", status: "Aktif" },
  { id: "EMP-004", name: "Rian Saputra", email: "rian@smartwarehouse.com", phone: "082233445566", role: "Pegawai", status: "Nonaktif" }
];

// Initial transactions state
const initialTransactions: Transaction[] = [
  { id: "TX-001", type: "Masuk", itemSku: "QR-SEMEN-001", itemName: "Semen Padang", quantity: 50, weight: 2500, operatorName: "Siti Rahma", verificationStatus: "skipped", weightBefore: null, weightAfter: null, weightExpected: null, timestamp: "2026-06-03 08:30:15" },
  { id: "TX-002", type: "Masuk", itemSku: "QR-BESI-002", itemName: "Besi Beton 12mm", quantity: 100, weight: 900, operatorName: "Agus Wijaya", verificationStatus: "skipped", weightBefore: null, weightAfter: null, weightExpected: null, timestamp: "2026-06-03 09:15:42" },
  { id: "TX-003", type: "Keluar", itemSku: "QR-TEMBAGA-003", itemName: "Kabel Tembaga Roll", quantity: 10, weight: 200, operatorName: "Siti Rahma", verificationStatus: "skipped", weightBefore: null, weightAfter: null, weightExpected: null, timestamp: "2026-06-03 10:45:00" },
  { id: "TX-004", type: "Keluar", itemSku: "QR-SEMEN-001", itemName: "Semen Padang", quantity: 20, weight: 1000, operatorName: "Agus Wijaya", verificationStatus: "skipped", weightBefore: null, weightAfter: null, weightExpected: null, timestamp: "2026-06-03 11:20:10" }
];

// Initial notifications state
const initialNotifications: NotificationAlert[] = [
  { id: "NT-001", title: "Sistem Aktif", message: "Smart Warehouse IoT Monitor berhasil berjalan.", type: "success", timestamp: "2026-06-03 08:00:00", read: true },
  { id: "NT-002", title: "Stok Menipis", message: "Kabel Tembaga Roll (QR-TEMBAGA-003) di bawah batas minimum.", type: "warning", timestamp: "2026-06-03 10:45:00", read: false }
];

export const WarehouseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<Employee | null>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [notifications, setNotifications] = useState<NotificationAlert[]>([]);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [devices, setDevices] = useState<DeviceStatus[]>([]);
  const [mqttConnected, setMqttConnected] = useState(false);
  const [attendanceLogs, setAttendanceLogs] = useState<Attendance[]>([]);
  const [weightValidation, setWeightValidation] = useState<WeightValidation>({
    actualWeight: 0,
    expectedWeight: 0,
    deviation: 0,
    deviationPct: 0,
    status: "normal",
    loadCellActive: false
  });
  const [weightAnomalies, setWeightAnomalies] = useState<WeightAnomaly[]>([]);
  const [verificationStats, setVerificationStats] = useState<VerificationStats>({
    total: 0, verified: 0, unverified: 0, pending: 0, skipped: 0, verificationRate: 0
  });

  const [sensors, setSensors] = useState<SensorData>({
    suhu: 26.8,
    kelembapan: 58,
    asap: false,
    beratTotal: 0
  });

  // Sync theme with DOM element
  useEffect(() => {
    if (typeof window !== "undefined") {
      const root = window.document.documentElement;
      if (theme === "dark") {
        root.classList.add("dark");
      } else {
        root.classList.remove("dark");
      }
      localStorage.setItem("wh_theme", theme);
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === "light" ? "dark" : "light"));
  };

  // Persists helper
  const saveState = (key: string, data: any) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(key, JSON.stringify(data));
    }
  };

  // Load initial data and establish Socket.io connection on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedUser = localStorage.getItem("wh_user");
      const storedTheme = localStorage.getItem("wh_theme");

      if (storedUser) setCurrentUser(JSON.parse(storedUser));
      if (storedTheme) setTheme(storedTheme as "light" | "dark");
    }

    const loadData = async () => {
      try {
        const headers = { 'ngrok-skip-browser-warning': 'true' };
        const [itemsRes, empsRes, txsRes, notesRes, sensorsRes, devicesRes, attRes, catRes, wvRes] = await Promise.all([
          fetch('/api/items', { headers }),
          fetch('/api/employees', { headers }),
          fetch('/api/transactions', { headers }),
          fetch('/api/notifications', { headers }),
          fetch('/api/sensors', { headers }),
          fetch('/api/devices', { headers }),
          fetch('/api/attendance', { headers }),
          fetch('/api/categories', { headers }),
          fetch('/api/weight-validation', { headers })
        ]);

        if (itemsRes.ok) setItems(await itemsRes.json());
        if (empsRes.ok) setEmployees(await empsRes.json());
        if (txsRes.ok) setTransactions(await txsRes.json());
        if (notesRes.ok) setNotifications(await notesRes.json());
        if (sensorsRes.ok) {
          const sensorsData = await sensorsRes.json();
          setSensors(sensorsData.current);
        }
        if (devicesRes.ok) setDevices(await devicesRes.json());
        if (attRes.ok) setAttendanceLogs(await attRes.json());
        if (catRes.ok) setCategories(await catRes.json());
        if (wvRes.ok) {
          const wvData = await wvRes.json();
          setWeightValidation(wvData.current);
          setWeightAnomalies(wvData.unresolvedAnomalies || []);
          setVerificationStats(wvData.verificationStats || { total: 0, verified: 0, unverified: 0, pending: 0, skipped: 0, verificationRate: 0 });
        }
      } catch (err) {
        console.error("Gagal memuat data dari server:", err);
      }
    };

    loadData();

    // Setup Socket.io connection
    const socket = io({
      extraHeaders: {
        "ngrok-skip-browser-warning": "true"
      }
    });

    socket.on("connect", () => {
      console.log("Terhubung ke Socket.io server");
    });

    socket.on("sensors", (data) => {
      setSensors(prev => ({ ...prev, ...data }));
    });

    socket.on("notification", (data) => {
      setNotifications(prev => {
        // Prevent duplicates
        if (prev.some(n => n.id === data.id)) return prev;
        
        // Alert using toast depending on severity
        if (data.type === "danger") {
          toast.error(`${data.title}: ${data.message}`, { duration: 6000 });
        } else if (data.type === "warning") {
          toast.warning(`${data.title}: ${data.message}`, { duration: 4000 });
        } else if (data.type === "success") {
          toast.success(`${data.title}: ${data.message}`);
        } else {
          toast.info(`${data.title}: ${data.message}`);
        }
        return [data, ...prev].slice(0, 50);
      });
    });

    socket.on("transaction", (data) => {
      setTransactions(prev => {
        if (prev.some(t => t.id === data.id)) return prev;
        return [data, ...prev];
      });
    });

    socket.on("inventory_update", (updatedItems) => {
      setItems(updatedItems);
    });

    socket.on("employee_update", (updatedEmployees) => {
      setEmployees(updatedEmployees);
      
      // If the current logged-in employee was deleted or changed to inactive, force logout
      if (typeof window !== "undefined") {
        const storedUser = localStorage.getItem("wh_user");
        if (storedUser) {
          const currentUserObj = JSON.parse(storedUser) as Employee;
          const currentInDb = updatedEmployees.find((e: Employee) => e.id === currentUserObj.id);
          if (!currentInDb || currentInDb.status !== "Aktif") {
            setCurrentUser(null);
            localStorage.removeItem("wh_user");
            toast.error("Akun Anda telah dinonaktifkan atau dihapus oleh administrator.");
          } else {
            // Update profile info in state/local storage if modified
            setCurrentUser(currentInDb);
            saveState("wh_user", currentInDb);
          }
        }
      }
    });

    // IoT Device status updates
    socket.on("device_status", (updatedDevices) => {
      setDevices(updatedDevices);
    });

    // MQTT connection status
    socket.on("mqtt_status", (status: { connected: boolean }) => {
      setMqttConnected(status.connected);
    });

    // RFID Scan event from ESP32
    socket.on("rfid_scan", (data) => {
      toast.info(`Kartu RFID Ditempel: ${data.name} (${data.uid})`, { duration: 5000 });
      // TODO: Here you could auto-fill a scanner form or auto-login the user
    });

    socket.on("attendance_update", (data) => {
      setAttendanceLogs(prev => [data, ...prev].slice(0, 100));
      toast.success(`${data.employeeName} berhasil ${data.type} pada ${new Date(data.timestamp).toLocaleTimeString('id-ID')}`);
    });

    // Weight validation real-time updates
    socket.on("weight_validation", (data) => {
      setWeightValidation(prev => ({ ...prev, ...data, loadCellActive: true }));
    });

    socket.on("weight_anomaly", (data) => {
      setWeightAnomalies(prev => {
        if (prev.some(a => a.id === data.id)) return prev;
        return [data, ...prev].slice(0, 20);
      });
    });

    // Transaction verification updates
    socket.on("transaction_verified", (data) => {
      setTransactions(prev => prev.map(tx =>
        tx.id === data.transactionId
          ? { ...tx, verificationStatus: data.status, weightAfter: data.weightAfter }
          : tx
      ));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Login handler
  const logInAs = async (role: "Admin" | "Pegawai", email?: string, password?: string): Promise<boolean> => {
    try {
      if (email && password) {
        // Authenticate with password
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true'
          },
          body: JSON.stringify({ email, password, role })
        });
        const data = await res.json();
        
        if (res.ok) {
          setCurrentUser(data);
          saveState("wh_user", data);
          toast.success(`Berhasil login sebagai ${data.name} (${data.role})`);
          return true;
        } else {
          toast.error(data.error || 'Login gagal.');
          return false;
        }
      } else {
        // Quick demo login fallback: find matching active employee
        const matched = employees.find(e => e.role === role && e.status === "Aktif");
        if (matched) {
          setCurrentUser(matched);
          saveState("wh_user", matched);
          toast.success(`Berhasil login sebagai ${matched.name} (${matched.role}) (Demo)`);
          return true;
        } else {
          toast.error(`Tidak ada pegawai aktif dengan role ${role}`);
          return false;
        }
      }
    } catch (err) {
      toast.error('Gagal terhubung ke server autentikasi.');
      return false;
    }
  };

  const logOut = () => {
    setCurrentUser(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem("wh_user");
    }
    toast.info("Berhasil logout dari sistem");
  };

  // Add Notification (mostly local feedback)
  const addNotification = (title: string, message: string, type: "info" | "warning" | "danger" | "success") => {
    if (type === "danger") {
      toast.error(`${title}: ${message}`);
    } else if (type === "warning") {
      toast.warning(`${title}: ${message}`);
    } else if (type === "success") {
      toast.success(`${title}: ${message}`);
    } else {
      toast.info(`${title}: ${message}`);
    }
  };

  const markAllNotificationsAsRead = async () => {
    try {
      const res = await fetch('/api/notifications', { 
        method: 'POST',
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
        toast.success("Semua notifikasi ditandai telah dibaca");
      }
    } catch (err) {
      console.error("Gagal menandai notifikasi:", err);
    }
  };

  const clearNotifications = async () => {
    try {
      const res = await fetch('/api/notifications', { 
        method: 'DELETE',
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      if (res.ok) {
        setNotifications([]);
        toast.info("Riwayat notifikasi dibersihkan");
      }
    } catch (err) {
      console.error("Gagal menghapus notifikasi:", err);
    }
  };

  // Category Management (CRUD)
  const addCategory = async (catData: Omit<Category, "id" | "createdAt" | "updatedAt">) => {
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify(catData)
      });
      const data = await res.json();
      if (res.ok) {
        setCategories(prev => [data, ...prev]);
        toast.success(`Kategori ${data.name} berhasil ditambahkan.`);
      } else {
        toast.error(data.error || 'Gagal menambahkan kategori.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  const updateCategory = async (id: string, updatedData: Partial<Category>) => {
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify(updatedData)
      });
      const data = await res.json();
      if (res.ok) {
        setCategories(prev => prev.map(c => c.id === id ? data : c));
        toast.success(`Kategori berhasil diperbarui.`);
      } else {
        toast.error(data.error || 'Gagal memperbarui kategori.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'DELETE',
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      if (res.ok) {
        setCategories(prev => prev.filter(c => c.id !== id));
        toast.success('Kategori berhasil dihapus.');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Gagal menghapus kategori.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  // Item Management (CRUD)
  const addItem = async (itemData: Omit<InventoryItem, "id" | "totalWeight" | "status">) => {
    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(itemData)
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Barang ${data.name} berhasil ditambahkan.`);
      } else {
        toast.error(data.error || 'Gagal menambahkan barang.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  const updateItem = async (id: string, updatedData: Partial<InventoryItem>) => {
    try {
      const res = await fetch(`/api/items/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(updatedData)
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Barang ${data.name} berhasil diperbarui.`);
      } else {
        toast.error(data.error || 'Gagal memperbarui barang.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  const deleteItem = async (id: string) => {
    try {
      const res = await fetch(`/api/items/${id}`, {
        method: 'DELETE',
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      if (res.ok) {
        toast.success('Barang berhasil dihapus.');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Gagal menghapus barang.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  // Employee Management (CRUD)
  const addEmployee = async (empData: Omit<Employee, "id">) => {
    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(empData)
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Pegawai ${data.name} berhasil ditambahkan.`);
      } else {
        toast.error(data.error || 'Gagal menambahkan pegawai.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  const updateEmployee = async (id: string, updatedData: Partial<Employee>) => {
    try {
      const res = await fetch(`/api/employees/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(updatedData)
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Profil ${data.name} berhasil diperbarui.`);
      } else {
        toast.error(data.error || 'Gagal memperbarui profil pegawai.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  const deleteEmployee = async (id: string) => {
    try {
      const res = await fetch(`/api/employees/${id}`, {
        method: 'DELETE',
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      if (res.ok) {
        toast.success('Pegawai berhasil dinonaktifkan/dihapus.');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Gagal menghapus pegawai.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  const resetEmployeePassword = async (id: string) => {
    try {
      const res = await fetch(`/api/employees/${id}/reset`, {
        method: 'POST',
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Kata sandi pegawai ${data.name} di-reset ke '123'!`);
      } else {
        toast.error(data.error || 'Gagal mereset kata sandi pegawai.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  // Transaction Management
  const addTransaction = async (txData: Omit<Transaction, "id" | "timestamp" | "verificationStatus" | "weightBefore" | "weightAfter" | "weightExpected">) => {
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(txData)
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Gagal mencatat transaksi.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  // Resolve Weight Anomaly
  const resolveAnomaly = async (id: string) => {
    try {
      const res = await fetch('/api/weight-anomalies', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({ id, resolvedBy: currentUser?.name || 'Admin' })
      });
      if (res.ok) {
        setWeightAnomalies(prev => prev.filter(a => a.id !== id));
        toast.success('Anomali berat berhasil diselesaikan.');
      } else {
        toast.error('Gagal menyelesaikan anomali.');
      }
    } catch (err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  // Sensor Updates
  const updateSensors = async (data: Partial<SensorData>) => {
    // Update local state immediately for fast feedback (sliders response)
    setSensors(prev => {
      const next = { ...prev, ...data };
      
      // Update backend in the background
      fetch('/api/sensors', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({
          suhu: next.suhu,
          kelembapan: next.kelembapan,
          asap: next.asap
        })
      }).catch(err => console.error("Gagal mengirim telemetri ke server:", err));
      
      return next;
    });
  };

  // Send MQTT command to IoT devices
  const publishMqttCommand = async (topic: string, payload: any): Promise<boolean> => {
    try {
      const res = await fetch('/api/mqtt/publish', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({ topic, payload })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Perintah MQTT berhasil dikirim ke ${topic}`);
        return true;
      } else {
        toast.error(data.error || 'Gagal mengirim perintah MQTT.');
        return false;
      }
    } catch (err) {
      toast.error('Gagal menghubungi server MQTT.');
      return false;
    }
  };

  return (
    <WarehouseContext.Provider
      value={{
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        currentUser,
        setCurrentUser,
        items,
        addItem,
        updateItem,
        deleteItem,
        employees,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        resetEmployeePassword,
        transactions,
        addTransaction,
        sensors,
        updateSensors,
        notifications,
        addNotification,
        markAllNotificationsAsRead,
        clearNotifications,
        logInAs,
        logOut,
        theme,
        toggleTheme,
        devices,
        mqttConnected,
        publishMqttCommand,
        attendanceLogs,
        weightValidation,
        weightAnomalies,
        verificationStats,
        resolveAnomaly
      }}
    >
      {children}
    </WarehouseContext.Provider>
  );
};

export const useWarehouse = () => {
  const context = useContext(WarehouseContext);
  if (context === undefined) {
    throw new Error("useWarehouse must be used within a WarehouseProvider");
  }
  return context;
};
