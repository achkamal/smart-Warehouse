# Product Requirements Document (PRD)

## Smart Warehouse System Berbasis IoT

### 1. Overview

Smart Warehouse System adalah aplikasi web yang terintegrasi dengan perangkat IoT untuk memantau inventaris gudang secara real-time. Sistem menggabungkan sensor lingkungan, sensor berat, dan QR Code tracking untuk meningkatkan efisiensi pengelolaan stok dan keamanan gudang.

---

## 2. Objectives

- Memantau stok barang secara real-time.
- Mencatat barang masuk dan keluar secara digital.
- Memantau kondisi lingkungan gudang.
- Memberikan notifikasi bahaya secara real-time.
- Menyediakan laporan dan analitik operasional gudang.

---

## 3. Tech Stack

### Frontend

- Next.js
- TypeScript
- Tailwind CSS
- Shadcn UI

### Backend

- Next.js Fullstack
- Prisma ORM
- PostgreSQL

### IoT & Realtime

- MQTT
- WebSocket / Socket.io

---

## 4. User Roles

### Admin

- Melihat data stok barang.
- Melihat data sensor real-time:
  - Suhu
  - Kelembapan
  - Asap
  - Berat stok (Kg)

- Melihat laporan dan analitik.
- Melihat riwayat barang masuk dan keluar.
- Mengelola data pegawai (CRUD).

### Pegawai

- Scan QR Code barang menggunakan kamera.
- Mencatat barang masuk.
- Mencatat barang keluar.
- Melihat data stok barang.
- Melihat data sensor real-time.
- Melihat riwayat transaksi miliknya sendiri.

---

## 5. Features

### Authentication

- Login.
- Role-based access (Admin & Pegawai).

### Inventory Management

- Monitoring stok berdasarkan berat.
- Data master barang.
- Status ketersediaan stok.

### QR Code Tracking

- Scan QR Code menggunakan kamera.
- Pencatatan otomatis barang masuk dan keluar.

### Sensor Monitoring

- Suhu (°C).
- Kelembapan (%).
- Asap/Gas.
- Berat barang (Kg).

### Real-Time Notification

- Notifikasi saat asap melebihi ambang batas.
- Notifikasi suhu tidak normal.
- Notifikasi perubahan stok signifikan.
- Notifikasi ditampilkan secara real-time ke semua pengguna.

### Analytics & Reporting

- Grafik stok barang.
- Grafik suhu dan kelembapan.
- Statistik barang masuk dan keluar.
- Riwayat aktivitas gudang.

### Employee Management

- Tambah pegawai.
- Edit pegawai.
- Hapus pegawai.
- Reset akun pegawai.

---

## 6. Non-Functional Requirements

- Real-time data update menggunakan MQTT dan Socket.io.
- Responsive untuk desktop dan tablet.
- Penyimpanan histori aktivitas pada PostgreSQL.
- Sistem aman dengan autentikasi dan otorisasi berbasis role.
