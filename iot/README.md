# Panduan Koneksi IoT → Smart Warehouse

## Alur Kerja Sistem

```
┌──────────────────────┐                                   ┌──────────────────┐
│    ESP32 Sensor Node │                                   │   Web Dashboard  │
│                      │                                   │   (Next.js)      │
│  DHT22  → suhu       │     MQTT Publish                  │                  │
│         → kelembapan │ ─────────────────►  MQTT Broker   │  /admin          │
│  MQ2    → asap/gas   │   gudang/sensors    (HiveMQ)      │  /pegawai        │
│  HX711  → berat      │                       │           │  /pegawai/scan   │
│  LCD    → display    │                       │ Subscribe  │    ↑             │
│  Buzzer → alarm      │                       ▼           │    │ QR Scan     │
│  LED    → indikator  │               ┌──────────────┐    │    │ (kamera HP) │
│                      │               │  server.js   │────┤    │             │
│                      │  gudang/      │  Socket.io   │    │                  │
│                      │◄─commands──── │  PostgreSQL  │    │                  │
│  (terima perintah    │               └──────────────┘    └──────────────────┘
│   dari dashboard)    │
└──────────────────────┘
```

> **QR Code scanning dilakukan dari web app** (`/pegawai/scan`) menggunakan kamera HP/tablet.
> ESP32 hanya mengirim data sensor (suhu, kelembapan, asap, berat).

---

## Hardware yang Digunakan

| Komponen | Fungsi | Pin ESP32 |
|----------|--------|-----------|
| ESP32 DevKit V1 | Mikrokontroler + WiFi | - |
| DHT22 | Sensor suhu & kelembapan | GPIO 15 |
| MQ2 | Sensor asap/gas (analog) | GPIO 34 |
| HX711 + Load Cell | Sensor berat barang | DT: GPIO 4, SCK: GPIO 5 |
| LCD 16x2 I2C | Display lokal | SDA/SCL (default) |
| LED Merah | Indikator bahaya | GPIO 27 |
| Buzzer | Alarm suara | GPIO 26 |

---

## Langkah-Langkah Koneksi

### 1. Install Library di Arduino IDE

Buka **Sketch > Include Library > Manage Libraries**, install semua:

| Library | Author | Fungsi |
|---------|--------|--------|
| PubSubClient | Nick O'Leary | MQTT client |
| ArduinoJson | Benoit Blanchon | Buat/parse JSON payload |
| DHT sensor library for ESPx | Bernd Giesecke | DHT22 sensor |
| HX711 | Bogdan Necula | Load cell |
| LiquidCrystal I2C | Frank de Brabander | LCD display |

### 2. Edit Konfigurasi WiFi

Buka file `iot/esp32_sensor.ino`, ganti baris berikut:

```cpp
const char* WIFI_SSID     = "NAMA_WIFI_ANDA";     // ← Ganti dengan SSID WiFi Anda
const char* WIFI_PASSWORD  = "PASSWORD_WIFI_ANDA";  // ← Ganti dengan password WiFi
```

> **PENTING:** ESP32 dan komputer server harus di jaringan yang SAMA,
> atau keduanya punya akses internet (untuk connect ke broker publik HiveMQ).

### 3. Pastikan MQTT Broker Sama

Di file `.env` server:
```
MQTT_BROKER_URL="mqtt://broker.hivemq.com:1883"
```

Di kode ESP32:
```cpp
const char* MQTT_BROKER = "broker.hivemq.com";  // ← Harus sama!
const int   MQTT_PORT   = 1883;
```

### 4. Upload ke ESP32

1. Arduino IDE → **Tools > Board > ESP32 Dev Module**
2. Pilih COM Port yang benar
3. Klik **Upload**

### 5. Jalankan Server

```bash
npm run dev
```

---

## Cara Verifikasi Koneksi Berhasil

### Di Serial Monitor Arduino IDE (baud 115200):
```
=== Smart Warehouse IoT Sensor Node ===
[OK] HX711 Load Cell ready
[OK] DHT22 Sensor ready
[OK] MQ2 Gas Sensor ready
Menghubungkan WiFi: NAMA_WIFI...
WiFi terhubung! IP: 192.168.1.105
Menghubungkan MQTT... Terhubung!
Subscribed: gudang/commands
[MQTT] Data terkirim: {"suhu":27.3,"kelembapan":62,"asap":false,"berat":2.45,"gas_raw":150}
```

### Di Terminal Server:
```
> Smart Warehouse Server running at http://localhost:3000
Connected to MQTT Broker.
Subscribed to MQTT topics: gudang/sensors, gudang/device/status, gudang/alerts
MQTT [gudang/sensors]: {"suhu":27.3,"kelembapan":62,"asap":false,"berat":2.45,"gas_raw":150}
Berat dari HX711 load cell: 2.45 kg
```

### Di Dashboard Browser:
- Sensor Card "Suhu" menampilkan 27.3°C
- Sensor Card "Kelembapan" menampilkan 62%
- Sensor Card "Berat" menampilkan 2.45 Kg
- Jika MQ2 mendeteksi asap → notifikasi BAHAYA muncul real-time

### Via Health Check API:
```bash
curl http://localhost:3000/api/health
```
```json
{
  "status": "ok",
  "mqtt": { "connected": true, "broker": "mqtt://broker.hivemq.com:1883" },
  "database": { "connected": true },
  "devices": { "total": 1, "online": 1 }
}
```

---

## MQTT Topics Reference

### ESP32 → Server (Publish)

| Topic | Interval | Payload |
|-------|----------|---------|
| `gudang/sensors` | Setiap 5 detik | `{"suhu":27.3,"kelembapan":62,"asap":false,"berat":2.45}` |
| `gudang/device/status` | Setiap 30 detik | `{"deviceId":"ESP32-GUDANG-001","isOnline":true}` |
| `gudang/alerts` | Saat bahaya | `{"title":"BAHAYA ASAP!","message":"...","type":"danger"}` |

### Server → ESP32 (Commands)

| Topic | Trigger | Payload | Efek di ESP32 |
|-------|---------|---------|---------------|
| `gudang/commands` | Dari dashboard | `{"action":"buzzer_on"}` | Nyalakan buzzer + LED |
| `gudang/commands` | Dari dashboard | `{"action":"buzzer_off"}` | Matikan buzzer + LED |
| `gudang/commands` | Dari dashboard | `{"action":"reset"}` | Restart ESP32 |

Untuk mengirim perintah dari frontend:
```tsx
const { publishMqttCommand } = useWarehouse();
await publishMqttCommand("gudang/commands", { action: "buzzer_on" });
```

---

## Testing Tanpa Hardware

Jika belum punya ESP32, gunakan salah satu cara ini:

### Opsi A: Simulator Panel di Dashboard
Sudah ada di halaman admin — klik tombol "Simulator IoT Control" di pojok kanan bawah.

### Opsi B: MQTTX App (GUI)
Download [MQTTX](https://mqttx.app/), connect ke `broker.hivemq.com:1883`, publish ke topic `gudang/sensors`:
```json
{"suhu": 35.5, "kelembapan": 78, "asap": true, "berat": 5.2}
```

### Opsi C: Command Line
```bash
mosquitto_pub -h broker.hivemq.com -t "gudang/sensors" -m '{"suhu":42,"kelembapan":80,"asap":true,"berat":3.5}'
```

---

## Wiring Diagram (Ringkasan)

```
ESP32 DevKit V1
┌─────────────────────┐
│ GPIO 15 ──── DHT22 (DATA)
│ GPIO 34 ──── MQ2 (AOUT)
│ GPIO 4  ──── HX711 (DT)
│ GPIO 5  ──── HX711 (SCK)
│ GPIO 27 ──── LED Merah (+)
│ GPIO 26 ──── Buzzer (+)
│ SDA     ──── LCD I2C (SDA)
│ SCL     ──── LCD I2C (SCL)
│ 3.3V    ──── DHT22 (VCC), LCD (VCC)
│ 5V/VIN  ──── MQ2 (VCC), HX711 (VCC)
│ GND     ──── Semua GND
└─────────────────────┘
```
