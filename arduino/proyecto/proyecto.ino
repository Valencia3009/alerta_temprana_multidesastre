#include <Wire.h>

// -------------------------
// Pines
// -------------------------
const int TRIG_PIN   = 7;   // Ultrasónico
const int ECHO_PIN   = 6;

const int MQ2_PIN    = A0;  // Salida analógica del MQ-2

const int BUZZER_PIN = 8;   // Buzzer activo

// ADXL345 (I2C)
const byte ADXL345_ADDR = 0x53; // Dirección I2C del ADXL345

// Baseline (reposo) para detección de sismo
int16_t baseX = 0, baseY = 0, baseZ = 0;

// Umbrales (puedes afinarlos luego)
const long  TH_FLOOD_DISTANCE_CM = 10;   // < 10 cm => inundación
const int   TH_SMOKE             = 300;  // > 300 => humo
const int   TH_QUAKE_DELTA       = 80;   // cambio de +/-80 en cualquier eje => sismo

// Tiempo entre lecturas
const unsigned long LOOP_DELAY_MS = 200;

// -------------------------
// Funciones auxiliares
// -------------------------

// Leer distancia del ultrasónico en cm
long readUltrasonicCM() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duracion = pulseIn(ECHO_PIN, HIGH, 30000); // timeout 30ms
  if (duracion == 0) {
    return -1; // sin lectura
  }

  long distancia = duracion * 0.034 / 2;
  return distancia;
}

// Leer humo del MQ-2 (0-1023)
int readMQ2() {
  return analogRead(MQ2_PIN);
}

// Funciones I2C para ADXL345
void writeRegister(byte reg, byte value) {
  Wire.beginTransmission(ADXL345_ADDR);
  Wire.write(reg);
  Wire.write(value);
  Wire.endTransmission();
}

void readRegisters(byte startReg, byte count, byte *dest) {
  Wire.beginTransmission(ADXL345_ADDR);
  Wire.write(startReg);
  Wire.endTransmission(false); // restart
  Wire.requestFrom(ADXL345_ADDR, count);
  byte i = 0;
  while (Wire.available() && i < count) {
    dest[i++] = Wire.read();
  }
}

void readADXL345(int16_t &x, int16_t &y, int16_t &z) {
  byte buffer[6];
  readRegisters(0x32, 6, buffer); // DATAX0..DATAZ1
  x = (int16_t)((buffer[1] << 8) | buffer[0]);
  y = (int16_t)((buffer[3] << 8) | buffer[2]);
  z = (int16_t)((buffer[5] << 8) | buffer[4]);
}

// Beep sencillo del buzzer
void beep(unsigned int ms) {
  digitalWrite(BUZZER_PIN, HIGH);
  delay(ms);
  digitalWrite(BUZZER_PIN, LOW);
}

// -------------------------
// SETUP
// -------------------------
void setup() {
  Serial.begin(9600);

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(MQ2_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  // Inicializar I2C
  Wire.begin();

  // Configurar ADXL345
  // DATA_FORMAT: full resolution, +/-2g
  writeRegister(0x31, 0x08);
  // POWER_CTL: poner en modo medida
  writeRegister(0x2D, 0x08);

  // Tomar muestras iniciales para baseline (reposo)
  delay(200);
  long sumX = 0, sumY = 0, sumZ = 0;
  const int samples = 50;
  for (int i = 0; i < samples; i++) {
    int16_t x, y, z;
    readADXL345(x, y, z);
    sumX += x;
    sumY += y;
    sumZ += z;
    delay(10);
  }
  baseX = sumX / samples;
  baseY = sumY / samples;
  baseZ = sumZ / samples;

  Serial.println("Sistema de alerta multi-desastre iniciado.");
  Serial.print("Baseline ADXL345 -> X: "); Serial.print(baseX);
  Serial.print(" Y: "); Serial.print(baseY);
  Serial.print(" Z: "); Serial.println(baseZ);
}

// -------------------------
// LOOP PRINCIPAL
// -------------------------
void loop() {
  // banderas por tipo de desastre
  bool alertaInundacion = false;
  bool alertaIncendio   = false;
  bool alertaSismo      = false;

  // ---- 1) Inundación (ultrasónico) ----
  long dist = readUltrasonicCM();
  if (dist > 0) {
    if (dist <= TH_FLOOD_DISTANCE_CM) {
      alertaInundacion = true;
      Serial.print("ALERTA_INUNDACION dist=");
      Serial.println(dist);
    } else {
      Serial.print("Nivel agua OK dist=");
      Serial.println(dist);
    }
  } else {
    Serial.println("Ultrasonico sin lectura");
  }

  // ---- 2) Incendio / humo (MQ-2) ----
  int humo = readMQ2();
  if (humo >= TH_SMOKE) {
    alertaIncendio = true;
    Serial.print("ALERTA_INCENDIO humo=");
    Serial.println(humo);
  } else {
    Serial.print("Humo bajo: ");
    Serial.println(humo);
  }

  // ---- 3) Sismo (ADXL345) ----
  int16_t ax, ay, az;
  readADXL345(ax, ay, az);

  int16_t dx = ax - baseX;
  int16_t dy = ay - baseY;
  int16_t dz = az - baseZ;

  bool sismoDetectado = (abs(dx) > TH_QUAKE_DELTA) ||
                        (abs(dy) > TH_QUAKE_DELTA) ||
                        (abs(dz) > TH_QUAKE_DELTA);

  if (sismoDetectado) {
    alertaSismo = true;
    Serial.print("ALERTA_SISMO ax="); Serial.print(ax);
    Serial.print(" ay="); Serial.print(ay);
    Serial.print(" az="); Serial.println(az);
  } else {
    Serial.print("Vibracion normal ax="); Serial.print(ax);
    Serial.print(" ay="); Serial.print(ay);
    Serial.print(" az="); Serial.println(az);
  }

  // ---- Buzzer según alerta ----
  if (alertaInundacion || alertaIncendio || alertaSismo) {
    // tres beeps cortos cuando hay CUALQUIER alerta
    for (int i = 0; i < 3; i++) {
      beep(150);
      delay(150);
    }
  }

  Serial.println("----------------------");
  delay(LOOP_DELAY_MS);
}