#include <HX711.h>
#include <SPI.h>
#include <MFRC522.h>
#include <DHTesp.h>
#include <WiFi.h>
#include <PubSubClient.h>

// =====================
// WIFI & MQTT SETTINGS
// =====================
const char* ssid = "iwak";         // GANTI DENGAN WIFI ANDA
const char* password = "12345677"; // GANTI DENGAN PASSWORD WIFI
const char* mqtt_server = "broker.hivemq.com";
const int mqtt_port = 1883;

WiFiClient espClient;
PubSubClient client(espClient);

// =====================
// HX711 LOAD CELL
// =====================
#define DT 16 // Disesuaikan dengan wiring kalibrasi
#define SCK 4 // Disesuaikan dengan wiring kalibrasi
HX711 scale;

// =====================
// RFID RC522
// =====================
#define SS_PIN 13
#define RST_PIN 17
MFRC522 rfid(SS_PIN, RST_PIN);

// =====================
// DHT22
// =====================
#define DHTPIN 15
DHTesp dhtSensor;

// =====================
// MQ2 GAS SENSOR
// =====================
#define MQ2PIN 34

// =====================
// LED & BUZZER
// =====================
#define LED_RED 27
#define BUZZER 26

// Timer untuk publish data sensor secara berkala (tanpa delay memblokir RFID)
unsigned long lastMsg = 0;
unsigned long lastRfidRead = 0; // Timer untuk jeda RFID

void callback(char* topic, byte* payload, unsigned int length) {
  String messageTemp;
  for (int i = 0; i < length; i++) {
    messageTemp += (char)payload[i];
  }
  
  if (String(topic) == "warehouse/rfid/response") {
    int nameStart = messageTemp.indexOf("\"name\":\"") + 8;
    int nameEnd = messageTemp.indexOf("\"", nameStart);
    if (nameStart > 7 && nameEnd > nameStart) {
      String namaKaryawan = messageTemp.substring(nameStart, nameEnd);
      
      // BEEP & LED
      digitalWrite(BUZZER, HIGH);
      digitalWrite(LED_RED, HIGH);
      delay(300);
      digitalWrite(BUZZER, LOW);
      digitalWrite(LED_RED, LOW);
      delay(1500);
    }
  }
}

void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Connecting to ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\nWiFi connected");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    String clientId = "ESP32WarehouseClient-";
    clientId += String(random(0xffff), HEX);
    
    if (client.connect(clientId.c_str())) {
      Serial.println("connected to MQTT Broker");
      client.subscribe("warehouse/rfid/response");
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

void setup() {
  Serial.begin(115200);

  // Setup WiFi dan MQTT
  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);

  // =====================
  // HX711 SETUP
  // =====================
  scale.begin(DT, SCK);
  scale.set_scale(-106240); // Faktor kalibrasi yang sudah didapatkan
  scale.tare();

  // =====================
  // RFID SETUP
  // =====================
  SPI.begin(); // PENTING: Gunakan default agar tidak bentrok dengan pin SS MFRC522
  rfid.PCD_Init();
  delay(4);
  Serial.print("RFID Firmware Version: ");
  rfid.PCD_DumpVersionToSerial();

  // =====================
  // DHT22 SETUP
  // =====================
  dhtSensor.setup(DHTPIN, DHTesp::DHT22);

  // =====================
  // MQ2 SETUP
  // =====================
  pinMode(MQ2PIN, INPUT);

  // =====================
  // LED & BUZZER SETUP
  // =====================
  pinMode(LED_RED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // =====================
  // RFID DETECT 
  // =====================
  if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
    if (millis() - lastRfidRead >= 4000) {
      lastRfidRead = millis();
      
      String uidString = "";
      for (byte i = 0; i < rfid.uid.size; i++) {
        if (rfid.uid.uidByte[i] < 0x10) {
          uidString += "0";
        }
        uidString += String(rfid.uid.uidByte[i], HEX);
      }
      uidString.toUpperCase();

      Serial.print("RFID terdeteksi : ");
      Serial.println(uidString);

      String rfidPayload = "{\"uid\":\"" + uidString + "\"}";
      client.publish("warehouse/rfid", rfidPayload.c_str());
    }
    
    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();
  }

  // =====================
  // SENSOR READING (Kirim data tiap 2 detik)
  // =====================
  unsigned long now = millis();
  if (now - lastMsg > 2000) {
    lastMsg = now;

    // LOAD CELL
    // Gunakan 1 pembacaan (atau maksimal 3) agar tidak memblokir sensor RFID
    float weight = scale.get_units(1); 
    if (weight < 0) weight = 0;
    int jumlahBarang = round(weight / 1.0); // 1kg per unit barang

    // DHT22
    TempAndHumidity data = dhtSensor.getTempAndHumidity();
    String tempStr = String(data.temperature);
    if (tempStr == "nan" || tempStr == "NAN") {
      tempStr = "null"; // JSON yang valid untuk nilai kosong
    }

    // MQ2 GAS
    int gasValue = analogRead(MQ2PIN);

    // SERIAL MONITOR
    Serial.print("Berat: "); Serial.print(weight, 3); Serial.println(" kg");
    Serial.print("Jumlah Barang: "); Serial.println(jumlahBarang);
    Serial.print("Suhu: "); Serial.print(data.temperature); Serial.println(" C");
    Serial.print("Gas Value: "); Serial.println(gasValue);

    // WARNING ASAP
    if (gasValue > 301) {
      Serial.println("WARNING: ASAP TERDETEKSI!") ;
      digitalWrite(LED_RED, HIGH);
      digitalWrite(BUZZER, HIGH);

      client.publish("warehouse/alert", "{\"type\":\"gas\",\"status\":\"danger\"}");
    } else {
      digitalWrite(LED_RED, LOW);
      digitalWrite(BUZZER, LOW);
    }

    // KEMAS DATA SENSOR KE JSON LALU PUBLISH KE MQTT
    String sensorPayload = "{";
    sensorPayload += "\"weight\":" + String(weight, 3) + ",";
    sensorPayload += "\"stock\":" + String(jumlahBarang) + ",";
    sensorPayload += "\"temperature\":" + tempStr + ",";
    sensorPayload += "\"gas\":" + String(gasValue);
    sensorPayload += "}";
    
    client.publish("warehouse/sensors", sensorPayload.c_str());
    Serial.println("====================");
  }
}