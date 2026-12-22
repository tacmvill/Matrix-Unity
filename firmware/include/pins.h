// PIXELCORE S3, révision 1.0 : brochage de l'ESP32-S3-WROOM-1 (N16R8)
#pragma once

// HUB75
#define PIN_R1 1
#define PIN_G1 2
#define PIN_B1 4
#define PIN_R2 5
#define PIN_G2 6
#define PIN_B2 10
#define PIN_A 11
#define PIN_B 12
#define PIN_C 13
#define PIN_D 14
#define PIN_E 15
#define PIN_CLK 16
#define PIN_LAT 17
#define PIN_OE 18

// I2C : BMI270 et CH455G
#define PIN_SDA 8
#define PIN_SCL 9
#define PIN_IMU_INT 7

// Micro I2S ICS-43434
#define PIN_MIC_BCLK 38
#define PIN_MIC_WS 39
#define PIN_MIC_DATA 40

// LED RGB, buzzer, LED de debug
#define PIN_LED_R 42
#define PIN_LED_G 41
#define PIN_LED_B 48
#define PIN_BUZZER 47
#define PIN_LED_DEBUG 3

// Boutons (UP et DOWN partagent l'UART0)
#define PIN_BTN_UP 43
#define PIN_BTN_DOWN 44
#define PIN_BTN_BOOT 0
#define PIN_SW_FRONT 21

// IO35, IO36, IO37 : réservées à la PSRAM. IO19, IO20 : USB.
