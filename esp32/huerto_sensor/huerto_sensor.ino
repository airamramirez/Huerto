/*
  Sensor de huerto - ESP32
  -------------------------------------------------------------
  Lee una vez al día la humedad del suelo (sensor capacitivo v1.2/v2.0)
  y la temperatura del suelo (DS18B20 sumergible), la apunta en tu hoja
  de Google (a través de su Apps Script) y se duerme 24 h (deep sleep).
  La app del móvil lee las lecturas de esa hoja.

  Conexiones:
    Sensor capacitivo AOUT -> GPIO34 (ADC1: funciona con WiFi activo)
    Sensor capacitivo VCC  -> GPIO25 (lo alimentamos sólo al medir: alarga su vida y ahorra batería)
    DS18B20 DATA           -> GPIO4  (+ resistencia de 4,7 kΩ entre DATA y 3,3 V)
    DS18B20 VCC            -> 3,3 V
    Batería (opcional)     -> divisor 100k/100k -> GPIO35

  Librerías (Gestor de librerías del IDE de Arduino):
    - OneWire (Paul Stoffregen)
    - DallasTemperature (Miles Burton)
    - ArduinoJson (Benoit Blanchon) v7

  CALIBRACIÓN (importante):
    1. Pon CALIBRANDO = true y sube el sketch. Abre el monitor serie a 115200.
    2. Sensor al aire y seco   -> anota el valor RAW  -> RAW_SECO
    3. Sensor metido en un vaso de agua (hasta la línea) -> RAW_AGUA
    4. Pon esos valores abajo, CALIBRANDO = false y vuelve a subir.
*/
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ArduinoJson.h>

// ---------------- CONFIGURACIÓN ----------------
const char* WIFI_SSID     = "TU_WIFI";
const char* WIFI_PASS     = "TU_CLAVE_WIFI";
// Los dos datos siguientes salen del menú de tu hoja: 🌱 Huerto → Ver claves
const char* URL_HOJA      = "https://script.google.com/macros/s/PEGA_AQUI_TU_ID/exec";
const char* CLAVE_ESP32   = "PEGA_AQUI_LA_CLAVE_DE_LA_ESP32";
const char* SENSOR_ID     = "huerto1";   // ponlo también en el bancal, dentro de la app

const int   RAW_SECO      = 3200;   // lectura al aire (calibrar)
const int   RAW_AGUA      = 1350;   // lectura en agua (calibrar)
const bool  CALIBRANDO    = false;

const uint64_t HORAS_ENTRE_LECTURAS = 24;
// ------------------------------------------------

const int PIN_HUMEDAD     = 34;
const int PIN_HUMEDAD_VCC = 25;
const int PIN_DS18B20     = 4;
const int PIN_BATERIA     = 35;

OneWire oneWire(PIN_DS18B20);
DallasTemperature ds(&oneWire);

int leerHumedadRaw() {
  pinMode(PIN_HUMEDAD_VCC, OUTPUT);
  digitalWrite(PIN_HUMEDAD_VCC, HIGH);
  delay(500);  // estabilizar el sensor
  long suma = 0;
  const int N = 20;
  for (int i = 0; i < N; i++) {
    suma += analogRead(PIN_HUMEDAD);
    delay(20);
  }
  digitalWrite(PIN_HUMEDAD_VCC, LOW);
  return suma / N;
}

float rawAPorcentaje(int raw) {
  float pct = 100.0 * (RAW_SECO - raw) / float(RAW_SECO - RAW_AGUA);
  return constrain(pct, 0.0, 100.0);
}

float leerTemperatura() {
  ds.begin();
  ds.requestTemperatures();
  float t = ds.getTempCByIndex(0);
  if (t == DEVICE_DISCONNECTED_C || t < -40 || t > 85) return NAN;
  return t;
}

float leerBateria() {
  // Divisor 1:2 -> multiplicamos por 2. analogReadMilliVolts ya aplica la calibración del ADC.
  uint32_t mv = 0;
  for (int i = 0; i < 10; i++) mv += analogReadMilliVolts(PIN_BATERIA);
  return (mv / 10.0) * 2.0 / 1000.0;
}

bool conectarWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  unsigned long inicio = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - inicio < 20000) delay(250);
  return WiFi.status() == WL_CONNECTED;
}

bool enviar(float humedad, int raw, float temp, float bateria) {
  JsonDocument doc;
  doc["accion"] = "lectura";
  doc["clave"] = CLAVE_ESP32;
  doc["sensor_id"] = SENSOR_ID;
  doc["humedad"] = round(humedad * 10) / 10.0;
  doc["humedad_raw"] = raw;
  if (!isnan(temp)) doc["temperatura"] = round(temp * 10) / 10.0;
  if (bateria > 0.5) doc["bateria"] = round(bateria * 100) / 100.0;
  String cuerpo;
  serializeJson(doc, cuerpo);

  for (int intento = 1; intento <= 3; intento++) {
    WiFiClientSecure cliente;
    // Cifra la conexión pero no comprueba el certificado de Google (más sencillo y
    // suficiente para datos de un sensor). Para comprobarlo usa cliente.setCACert(...).
    cliente.setInsecure();
    HTTPClient http;
    http.begin(cliente, URL_HOJA);
    http.setTimeout(20000);  // Apps Script puede tardar unos segundos en responder
    // Google guarda el dato y responde con una redirección (302) a la página con el resultado
    http.setFollowRedirects(HTTPC_FORCE_FOLLOW_REDIRECTS);
    http.addHeader("Content-Type", "application/json");
    int code = http.POST(cuerpo);
    String respuesta = code > 0 ? http.getString() : "";
    http.end();
    Serial.printf("Envío %d -> HTTP %d %s\n", intento, code, respuesta.c_str());

    if (code == 200 && respuesta.indexOf("\"ok\":true") >= 0) return true;
    if (respuesta.indexOf("Clave incorrecta") >= 0) {
      Serial.println("La CLAVE_ESP32 no coincide con la de la hoja");
      return false;
    }
    // 302 sin seguir: el script ya se ejecutó y lo normal es que la lectura esté guardada
    if (code == 302) return true;
    delay(5000 * intento);
  }
  return false;
}

void dormir(uint64_t segundos) {
  Serial.printf("Durmiendo %llu s\n", segundos);
  Serial.flush();
  esp_sleep_enable_timer_wakeup(segundos * 1000000ULL);
  esp_deep_sleep_start();
}

void setup() {
  Serial.begin(115200);
  delay(200);
  analogReadResolution(12);
  analogSetPinAttenuation(PIN_HUMEDAD, ADC_11db);

  if (CALIBRANDO) {
    while (true) {
      Serial.printf("RAW humedad: %d   Temp: %.1f °C\n", leerHumedadRaw(), leerTemperatura());
      delay(1000);
    }
  }

  int raw = leerHumedadRaw();
  float humedad = rawAPorcentaje(raw);
  float temp = leerTemperatura();
  float bat = leerBateria();
  Serial.printf("Humedad %.1f%% (raw %d)  Temp %.1f °C  Bat %.2f V\n", humedad, raw, temp, bat);

  bool ok = conectarWiFi() && enviar(humedad, raw, temp, bat);
  WiFi.disconnect(true);
  WiFi.mode(WIFI_OFF);

  // Si falla el envío, reintenta en 1 hora en vez de esperar al día siguiente
  dormir(ok ? HORAS_ENTRE_LECTURAS * 3600ULL : 3600ULL);
}

void loop() {}
