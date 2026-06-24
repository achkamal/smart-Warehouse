# Smart Warehouse System - IoT Dashboard

Sistem pemantauan inventaris gudang berbasis IoT (Internet of Things) yang terintegrasi secara real-time. Aplikasi ini dibangun menggunakan Next.js (Fullstack) untuk visualisasi dashboard dan kontrol perangkat, dipadukan dengan ESP32 sebagai modul sensor lapangan.

---

## 👥 Team Members

* **Ferren Diovalda** — Lead Full Stack Developer
* **Achmad Kamal** — Hardware Engineer and Frontend Engineer
* **Nicholas Devin Daniardi** — Hardware Engineer
* **Aga Gading Ewangga** — UI/UX
* **Muhammad Radit Ardiansyah** — Project Manager


## 🚀 Fitur Utama

- **Real-Time Sensor Monitoring**: Pemantauan suhu, kelembapan, asap/gas berbahaya, serta berat barang di rak.
- **Auto Stock Tracking**: Perhitungan stok secara otomatis berdasarkan berat barang yang diterima dari Load Cell.
- **Safety Alarm & Alert System**: Deteksi asap/gas menggunakan MQ-2 yang memicu alarm lokal (Buzzer & LED) dan notifikasi instan pada web dashboard secara real-time.
- **Device Management**: Pemantauan status online/offline perangkat IoT yang terhubung secara visual.
- **QR Code Scanner**: Pencatatan aktivitas keluar-masuk barang secara digital via kamera web/smartphone.

---

## 🛠️ Tech Stack

### Web & Backend (Next.js)
- **Framework**: Next.js 16 (App Router) dengan TypeScript
- **Styling**: Tailwind CSS & Shadcn UI
- **Database**: PostgreSQL dengan Prisma ORM
- **Real-time Communication**: Socket.io & MQTT Client (`mqtt` package)

### IoT Node (ESP32)
- **Microcontroller**: ESP32 DevKit V1
- **Sensors**: DHT22 (Suhu & Kelembapan), MQ-2 (Gas/Asap), HX711 + Load Cell 5kg (Berat)
- **Actuators**: Active Buzzer, LED Merah, LCD 16x2 I2C
- **Protocol**: MQTT (PubSubClient) & WiFi

---

## 📖 Panduan Integrasi IoT & Hardware

Bagi Anda yang ingin merakit hardware dan mengintegrasikannya dengan sistem ini, silakan baca dokumentasi berikut:

* 📚 **[PANDUAN PEMULA - Cara Implementasi IoT & Perakitan](file:///d:/_Lectures/IoT%20SmartWarehouse/smart-warehouse/iot/PANDUAN_PEMULA.md)**  
  *Panduan ramah pemula langkah demi langkah (bahasa Indonesia) tentang cara belanja komponen, menyusun kabel (wiring), menginstal Arduino IDE & library, serta melakukan kalibrasi sensor berat/asap.*
* ⚙️ **[Dokumentasi Teknis & Format MQTT](file:///d:/_Lectures/IoT%20SmartWarehouse/smart-warehouse/iot/README.md)**  
  *Panduan referensi teknis mengenai wiring diagram singkat, daftar library, topik MQTT (Publish/Subscribe), payload JSON, serta simulasi tanpa hardware.*

---

## 🏁 Memulai Pengembangan Lokal (Setup Server)

### 1. Prasyarat
Pastikan komputer Anda sudah terinstal:
- [Node.js](https://nodejs.org/) (versi 18+)
- [PostgreSQL](https://www.postgresql.org/) database server

### 2. Instalasi Dependensi
Clone repository ini kemudian jalankan:
```bash
npm install
```

### 3. Konfigurasi Environment (`.env`)
Buat atau edit file `.env` di folder utama proyek:
```env
DATABASE_URL="postgresql://postgres:PASSWORD_ANDA@localhost:5432/smart_warehouse?schema=public"
MQTT_BROKER_URL="mqtt://broker.hivemq.com:1883"
PORT=3000
```
*Sesuaikan `PASSWORD_ANDA` dengan password database PostgreSQL lokal Anda.*

### 4. Setup Database & Migrasi Prisma
Jalankan migrasi database agar tabel-tabel terbuat otomatis:
```bash
npx prisma migrate dev --name init
```

### 5. Jalankan Server Pengembangan
Untuk menyalakan server Next.js yang terhubung dengan WebSocket & MQTT Broker:
```bash
npm run dev
```
Buka [http://localhost:3000](http://localhost:3000) di browser Anda.
