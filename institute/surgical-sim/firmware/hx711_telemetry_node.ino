/*
 * ESP32 + HX711 Load-Cell Telemetry Node (0xAA Sync Frame)
 * FOR SIMULATION AND EDUCATION ONLY.
 * Pairs with simulator_suite.py (_parse_frame).
 */
#include <Arduino.h>

const uint8_t SYNC_BYTE = 0xAA;

void sendTelemetryFrame(const char* payload) {
  uint8_t len = strlen(payload);
  if (len > 64) return;
  uint16_t sum = 0;
  for (uint8_t i = 0; i < len; i++) sum += (uint8_t)payload[i];
  uint8_t checksum = sum % 256;

  Serial.write(SYNC_BYTE);
  Serial.write(len);
  Serial.write((const uint8_t*)payload, len);
  Serial.write(checksum);
}

void setup() {
  Serial.begin(115200);
}

void loop() {
  // Replace stub with actual HX711 force reading in Newtons
  float force_n = 1.85;
  int tip_visible = 1;
  char buf[48];
  snprintf(buf, sizeof(buf), "FORCE_N:%.2f|TIP_VIS:%d", force_n, tip_visible);
  sendTelemetryFrame(buf);
  delay(100); // 10 Hz sample stream
}
