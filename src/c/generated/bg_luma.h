// GENERATED FILE -- do not hand-edit.
// Produced by scripts/generate-bg-luma.py: mean brightness (0-254, 255 = unknown) of the built-in pictures.
#pragma once

#include <pebble.h>

#ifdef PBL_ROUND
static const uint8_t BG_PRESET_LUMA[] = { 117, 68, 80, 89, 83, 160, 103, 147, 120 };
static const uint8_t WBG_LUMA[][20] = {
  { 125, 37, 130, 38, 129, 40, 166, 60, 121, 40, 105, 38, 85, 37, 165, 70, 68, 32, 121, 47 },
};
#define BG_PRESET_LUMA_N 9
#define WBG_LUMA_N 1
#else
static const uint8_t BG_PRESET_LUMA[] = { 191, 210, 79, 127, 150, 118, 223, 207, 56 };
static const uint8_t WBG_LUMA[][20] = {
  { 125, 38, 131, 40, 129, 40, 166, 60, 121, 43, 105, 39, 86, 38, 166, 70, 72, 35, 121, 48 },
};
#define BG_PRESET_LUMA_N 9
#define WBG_LUMA_N 1
#endif

// Brightness of predefined background n (1-based), 255 when unknown.
static inline uint8_t bg_preset_luma(uint8_t n) { return (n >= 1 && n <= BG_PRESET_LUMA_N) ? BG_PRESET_LUMA[n - 1] : 255; }

// Brightness of the weather background for style (1-based), weather class wx and time of day, with the same
// fallbacks as weatherbg_picture(): other time of day, then clear sky. 255 when unknown.
static inline uint8_t weatherbg_luma(uint8_t style, uint8_t wx, bool night) {
  if (style < 1 || style > WBG_LUMA_N) return 255;
  if (wx > 9) wx = 0;
  const uint8_t *r = WBG_LUMA[style - 1];
  uint8_t v = r[wx * 2 + (night ? 1 : 0)];
  if (v == 255) v = r[wx * 2 + (night ? 0 : 1)];
  if (v == 255) v = r[night ? 1 : 0];
  if (v == 255) v = r[night ? 0 : 1];
  return v;
}
