# Panduan Lengkap Implementasi IoT Smart Warehouse untuk Pemula

Panduan ini dirancang khusus untuk pemula yang ingin merakit hardware dan menghubungkannya dengan sistem **Smart Warehouse**. Kita akan membahas langkah demi langkah, mulai dari belanja komponen, merakit kabel, instalasi software, kalibrasi sensor, hingga pengujian.

---

## Daftar Isi
1. [Konsep Dasar & Alur Kerja](#1-konsep-dasar--alur-kerja)
2. [Daftar Komponen (Hardware) yang Diperlukan](#2-daftar-komponen-hardware-yang-diperlukan)
3. [Skema Hubungan Kabel (Wiring Diagram)](#3-skema-hubungan-kabel-wiring-diagram)
4. [Persiapan Software (Arduino IDE)](#4-persiapan-software-arduino-ide)
5. [Langkah Kalibrasi Sensor (Paling Penting!)](#5-langkah-kalibrasi-sensor-paling-penting)
6. [Konfigurasi & Upload Kode ke ESP32](#6-konfigurasi--upload-kode-ke-esp32)
7. [Pengujian & Integrasi dengan Dashboard](#7-pengujian--integrasi-dengan-dashboard)
8. [Solusi Masalah Umum (Troubleshooting)](#8-solusi-masalah-umum-troubleshooting)

---

## 1. Konsep Dasar & Alur Kerja

Sebelum mulai merakit, mari kita pahami bagaimana sistem ini bekerja secara sederhana:

```
[Sensor di Gudang] ──(Kabel)──► [ESP32] ──(WiFi)──► [MQTT Broker (HiveMQ)] ◄──(Internet)──► [Server Next.js (Dashboard)]
```

* **ESP32** bertindak sebagai "otak" di lapangan. Dia membaca data fisik dari sensor, lalu mengubahnya menjadi format digital (JSON).
* **MQTT Broker (HiveMQ)** bertindak sebagai "kantor pos". ESP32 mengirim data sensor (Publish) ke MQTT, dan Server Next.js mengambil data tersebut (Subscribe) dari MQTT.
* **Server Next.js** memproses data tersebut dan menampilkannya di halaman web dashboard secara real-time menggunakan **Socket.io**.
* **Dashboard** juga bisa mengirim perintah balik (seperti mematikan alarm) melalui Server ke MQTT, lalu diterima oleh ESP32.

---

## 2. Daftar Komponen (Hardware) yang Diperlukan

Anda dapat membeli komponen-komponen ini di toko online (Tokopedia/Shopee) dengan mencari kata kunci berikut:

1. **ESP32 DevKit V1 (30 Pin)** (1 unit) - Mikrokontroler utama yang memiliki fitur WiFi bawaan.
2. **Sensor Suhu & Kelembapan DHT22 / AM2302** (1 unit) - Pilih DHT22 karena lebih akurat dibanding DHT11.
3. **Sensor Gas/Asap MQ-2** (1 unit) - Untuk mendeteksi potensi kebakaran/kebocoran gas.
4. **Sensor Berat: Load Cell (Kapasitas 5kg atau 10kg)** + **Modul HX711** (1 paket) - Untuk mendeteksi berat barang di rak.
5. **LCD Display 16x2 dengan Modul I2C** (1 unit) - Untuk menampilkan informasi suhu/berat langsung di rak gudang. *Pastikan membeli yang sudah disolder dengan modul I2C (hanya butuh 4 kabel).*
6. **Active Buzzer 5V** (1 unit) - Sebagai alarm suara jika ada asap atau bahaya.
7. **LED Merah** + **Resistor 220 Ohm** (1 unit) - Sebagai indikator visual bahaya.
8. **Breadboard (Papan Prototype)** & **Kabel Jumper (Male-to-Male & Female-to-Female)** - Untuk menghubungkan komponen tanpa perlu menyolder.
9. **Kabel Micro USB** - Untuk menghubungkan ESP32 ke Laptop/Komputer (pastikan kabel data, bukan kabel charger biasa).

---

## 3. Skema Hubungan Kabel (Wiring Diagram)

Berikut adalah panduan menyambungkan pin-pin sensor ke pin ESP32 menggunakan breadboard.

> [!WARNING]  
> **Perhatikan Tegangan Daya (VCC):**
> * Sensor DHT22 dan Modul LCD I2C dapat bekerja pada **3.3V**.
> * Modul HX711 dan Sensor MQ-2 membutuhkan tegangan **5V** (sambungkan ke pin **VIN** atau **5V** pada ESP32) agar bekerja optimal.
> * Jangan sekali-kali menghubungkan kabel tegangan (VCC/VIN) langsung ke GND karena dapat merusak ESP32 (konsleting).

### Tabel Koneksi Pin

| Komponen / Sensor | Pin Komponen | Pin ESP32 | Keterangan |
| :--- | :--- | :--- | :--- |
| **DHT22 (Suhu)** | VCC | 3V3 / 3.3V | Daya |
| | DATA / OUT | **GPIO 15** | Data Sensor |
| | GND | GND | Ground |
| **MQ-2 (Asap)** | VCC | VIN / 5V | Daya (Butuh 5V) |
| | A0 (Analog Out) | **GPIO 34** | Data Analog (Nilai 0 - 4095) |
| | GND | GND | Ground |
| **HX711 (Berat)** | VCC | VIN / 5V | Daya Modul HX711 |
| | GND | GND | Ground |
| | DT (Data) | **GPIO 4** | Data Berat |
| | SCK (Clock) | **GPIO 5** | Clock Berat |
| *(Koneksi HX711 ke Load Cell)* | *Merah/Hitam/Hijau/Putih* | *E+/E-/A-/A+* | *Sesuai warna kabel Load Cell ke terminal HX711* |
| **LCD 16x2 I2C** | VCC | 3V3 atau VIN | Daya |
| | GND | GND | Ground |
| | SDA | **GPIO 21 (SDA)** | Data I2C |
| | SCL | **GPIO 22 (SCL)** | Clock I2C |
| **Buzzer (Alarm)** | Kaki Panjang (+) | **GPIO 26** | Kontrol Bunyi |
| | Kaki Pendek (-) | GND | Ground |
| **LED Merah** | Kaki Panjang (+) | Resistor 220 Ohm → **GPIO 27** | Kontrol Lampu |
| | Kaki Pendek (-) | GND | Ground |

---

## 4. Persiapan Software (Arduino IDE)

Untuk memasukkan kode ke ESP32, kita menggunakan software **Arduino IDE**. Ikuti langkah instalasinya berikut:

### Langkah A: Download & Install Arduino IDE
1. Download Arduino IDE terbaru dari situs resmi: [https://www.arduino.cc/en/software](https://www.arduino.cc/en/software)
2. Lakukan instalasi di laptop/komputer Anda hingga selesai.

### Langkah B: Daftarkan Board ESP32 ke Arduino IDE
Secara default, Arduino IDE hanya mengenali Arduino Uno/Mega. Kita perlu menambahkan library agar mengenali ESP32:
1. Buka Arduino IDE.
2. Klik menu **File > Preferences**.
3. Pada kolom **Additional Boards Manager URLs**, masukkan URL berikut:
   ```text
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
4. Klik **OK**.
5. Buka menu **Tools > Board > Boards Manager...**
6. Cari dengan mengetik `esp32` di kolom pencarian.
7. Pilih Board **esp32** oleh **Espressif Systems**, lalu klik **Install**. Tunggu hingga proses download selesai.

### Langkah C: Install Library Pendukung
Buka menu **Sketch > Include Library > Manage Libraries...** lalu cari dan install library berikut satu per satu:

1. **PubSubClient** (oleh Nick O'Leary) - Untuk koneksi MQTT.
2. **ArduinoJson** (oleh Benoit Blanchon) - Untuk mengolah data berformat JSON.
3. **DHT sensor library for ESPx** (oleh Bernd Giesecke) - Untuk membaca sensor DHT22.
4. **HX711 Arduino Library** (oleh Bogdan Necula) - Untuk membaca sensor berat Load Cell.
5. **LiquidCrystal I2C** (oleh Frank de Brabander) - Untuk mengontrol layar LCD.

---

## 5. Langkah Kalibrasi Sensor (Paling Penting!)

Dua sensor dalam proyek ini memerlukan proses penyesuaian (kalibrasi) agar nilainya akurat di dunia nyata.

### A. Kalibrasi Sensor Berat (HX711 + Load Cell)
Jika Anda langsung menggunakan program utama, nilai berat barang pasti akan kacau (bisa ribuan kg atau minus). Hal ini karena setiap besi Load Cell memiliki sensitivitas yang berbeda.

**Cara Menemukan Faktor Kalibrasi Anda:**
1. Siapkan sebuah benda pembanding yang sudah Anda ketahui berat pastinya (misal: botol air mineral isi penuh = **0.5 kg** atau handphone yang beratnya sekitar **0.2 kg**).
2. Buat file baru di Arduino IDE, lalu upload script kalibrasi sederhana di bawah ini:

```cpp
#include <HX711.h>
HX711 scale;
#define DT_PIN 4
#define SCK_PIN 5

void setup() {
  Serial.begin(115200);
  scale.begin(DT_PIN, SCK_PIN);
  scale.set_scale(); // Reset skala ke 1
  scale.tare();      // Nol-kan timbangan (pastikan tidak ada beban di atas sensor!)
  Serial.println("Timbangan di-nolkan. Taruh benda dengan berat yang diketahui!");
}

void loop() {
  if (scale.is_ready()) {
    long reading = scale.get_units(10);
    Serial.print("Nilai Mentah: ");
    Serial.println(reading);
  }
  delay(1000);
}
```

3. Buka **Serial Monitor** (Tools > Serial Monitor) dan set baudrate ke **115200**.
4. Biarkan timbangan kosong saat pertama menyala. Setelah tulisan `"Taruh benda..."` muncul, letakkan benda pembanding (misal botol **0.5 kg**).
5. Lihat angka "Nilai Mentah" yang tercetak. Misal nilainya adalah **210**.
6. Hitung **Faktor Kalibrasi**:
   $$\text{Faktor Kalibrasi} = \frac{\text{Nilai Mentah}}{\text{Berat Benda}}$$
   Contoh: 
   $$\text{Faktor Kalibrasi} = \frac{210}{0.5} = 420$$
7. Catat angka **420** ini. Masukkan angka tersebut ke kode utama `esp32_sensor.ino` pada baris:
   ```cpp
   scale.set_scale(420); // Ganti 420 dengan hasil perhitungan Anda
   ```

---

### B. Kalibrasi Sensor Gas/Asap (MQ-2)
Sensor MQ-2 membaca konsentrasi gas secara analog (nilai 0 - 4095 pada ESP32).
* Di udara normal/bersih, nilai pembacaan biasanya berkisar antara **100 s.d 400**.
* Jika terkena asap rokok/kertas terbakar, nilainya akan melonjak naik ke **800 - 2000**.

**Langkah Kalibrasi:**
1. Nyalakan alat di udara bersih selama 2-5 menit agar sensor MQ-2 panas terlebih dahulu (heating up).
2. Lihat nilai gas mentah di Serial Monitor.
3. Berikan asap pembanding (misal asap dari tisu dibakar/korek api gas) dekat dengan kepala sensor. Perhatikan kenaikan nilainya.
4. Tentukan nilai tengah sebagai batas (threshold) bahaya. Di kode utama, batas diatur pada `700`:
   ```cpp
   #define SMOKE_THRESHOLD 700  // Jika nilai > 700, buzzer & alarm menyala
   ```
   *Jika sensor terlalu sensitif (sering menyala sendiri), naikkan angka ini menjadi `900` atau `1000`.*

---

## 6. Konfigurasi & Upload Kode ke ESP32

Setelah hardware siap dan library terpasang, ikuti langkah berikut untuk memasang program utama:

1. Hubungkan ESP32 ke Laptop menggunakan kabel Micro USB.
2. Buka file [esp32_sensor.ino](file:///d:/_Lectures/IoT%20SmartWarehouse/smart-warehouse/iot/esp32_sensor.ino) di Arduino IDE.
3. Cari bagian konfigurasi WiFi pada baris **43 - 44**:
   ```cpp
   const char* WIFI_SSID     = "NAMA_WIFI_ANDA";     // Ganti dengan SSID/Nama Wifi Rumah/Hotspot HP Anda
   const char* WIFI_PASSWORD  = "PASSWORD_WIFI_ANDA";  // Ganti dengan password WiFi tersebut
   ```
4. Pastikan Broker MQTT menggunakan HiveMQ yang sama dengan `.env` di server web Next.js Anda (secara default menggunakan `broker.hivemq.com` port `1883`).
5. Masukkan nilai **Faktor Kalibrasi** berat Anda pada fungsi `setup()` (sekitar baris **115**):
   ```cpp
   scale.set_scale(HASIL_KALIBRASI_ANDA); // Masukkan angka hasil perhitungan tadi
   ```
6. Pilih board di Arduino IDE: **Tools > Board > ESP32 Arduino > ESP32 Dev Module**.
7. Pilih port koneksi USB: **Tools > Port** (pilih COM3, COM4, atau sesuaikan dengan port ESP32 Anda).
8. Klik tombol **Upload** (ikon panah kanan di pojok kiri atas).
9. Tunggu hingga proses kompilasi selesai dan muncul tulisan `Done uploading`.

> [!TIP]  
> Jika saat proses upload muncul tulisan `Connecting...___...___`, tekan dan tahan tombol **BOOT** pada board ESP32 Anda selama 2-3 detik hingga proses penulisan flash dimulai.

---

## 7. Pengujian & Integrasi dengan Dashboard

### Langkah 1: Jalankan Web Dashboard & Server
1. Buka Terminal baru di vscode/cmd di folder project utama (`smart-warehouse`).
2. Jalankan perintah untuk mengaktifkan server:
   ```bash
   npm run dev
   ```
3. Buka dashboard di browser Anda pada alamat: [http://localhost:3000](http://localhost:3000)

### Langkah 2: Cek Serial Monitor di Arduino IDE
1. Buka **Tools > Serial Monitor** di Arduino IDE.
2. Pastikan baudrate diatur ke **115200**.
3. Anda akan melihat log koneksi seperti ini:
   ```text
   === Smart Warehouse IoT Sensor Node ===
   [OK] HX711 Load Cell ready
   [OK] DHT22 Sensor ready
   [OK] MQ2 Gas Sensor ready
   Menghubungkan WiFi: WIFI-RUMAH...
   WiFi terhubung! IP: 192.168.1.15
   Menghubungkan MQTT... Terhubung!
   Subscribed: gudang/commands
   [MQTT] Data terkirim: {"suhu":28.5,"kelembapan":65,"asap":false,"berat":1.50,"gas_raw":210}
   ```

### Langkah 3: Interaksi Real-Time
1. **Uji Suhu/Kelembapan**: Tiup sensor DHT22 perlahan. Nilai suhu dan kelembapan di dashboard web akan berubah secara real-time dalam waktu 5 detik.
2. **Uji Sensor Berat**: Taruh beban di timbangan. Rak penyimpanan pada dashboard admin akan menampilkan perubahan berat & estimasi jumlah barang secara otomatis.
3. **Uji Alarm Asap**: Dekatkan asap ke sensor MQ-2. 
   * LED merah di ESP32 akan berkedip dan Buzzer akan berbunyi keras.
   * LCD akan bertuliskan `!!! WARNING !!! ASAP TERDETEKSI`.
   * Dashboard web secara instan akan memunculkan banner notifikasi bahaya kebakaran di bagian atas layar.
4. **Uji Kontrol dari Dashboard**: Klik tombol "Matikan Alarm" (Buzzer Off) di dashboard admin web. Buzzer dan LED merah pada ESP32 Anda akan langsung mati seketika!

---

## 8. Solusi Masalah Umum (Troubleshooting)

### 1. ESP32 Gagal Konek ke WiFi (Muter/Restart terus-menerus)
* **Penyebab**: Sinyal WiFi lemah, nama/password SSID salah, atau ESP32 tidak mendukung jaringan 5GHz.
* **Solusi**: Pastikan Anda menghubungkan ESP32 ke WiFi dengan frekuensi **2.4 GHz** (ESP32 tidak mendukung WiFi 5 GHz). Coba gunakan fitur Hotspot Tethering dari Handphone Anda sebagai alternatif.

### 2. MQTT Gagal Terkoneksi (Error `rc=-2` atau `rc=-4`)
* **Penyebab**: Jaringan internet Anda memblokir koneksi port MQTT (port 1883), atau server broker sedang down.
* **Solusi**: Coba gunakan koneksi internet hotspot HP Anda yang biasanya tidak memblokir port tersebut. Atau pastikan server web Anda dan ESP32 menggunakan broker publik yang sama.

### 3. Nilai Sensor Berat (HX711) Tidak Berubah / Konstan Nol
* **Penyebab**: Kabel Load Cell ke modul HX711 terbalik, atau pin DT/SCK tertukar.
* **Solusi**: Periksa kembali urutan warna kabel Load Cell (Merah, Hitam, Putih, Hijau) ke modul HX711. Pastikan pin DT terhubung ke GPIO 4 dan SCK ke GPIO 5.

### 4. LCD I2C Tidak Menampilkan Tulisan (Hanya Kotak Putih/Blank)
* **Penyebab**: Kontras LCD terlalu rendah atau alamat I2C salah.
* **Solusi**: Putar sekrup kecil berwarna biru (potensiometer kontras) di bagian belakang modul LCD I2C menggunakan obeng kecil hingga tulisan terlihat jelas. Jika masih blank, periksa apakah alamat LCD Anda `0x27` atau `0x3F` dengan memindai alamat I2C.

---

Selamat berkreasi! Jika Anda menemui kendala lain, jangan ragu untuk bertanya. Proyek ini sangat seru untuk dipelajari sebagai langkah awal memasuki dunia Internet of Things (IoT)!
