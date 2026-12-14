// Minimal stand-in for the Pebble SDK header: just enough types for host tests of layout code.
#pragma once
#include <stdint.h>
#include <stdbool.h>
#include <string.h>
#include <stdlib.h>
#include <time.h>
typedef struct { int16_t x, y; } GPoint;
typedef struct { int16_t w, h; } GSize;
typedef struct { GPoint origin; GSize size; } GRect;
#define GRect(x, y, w, h) ((GRect){{(x), (y)}, {(w), (h)}})
#define GRectZero ((GRect){{0, 0}, {0, 0}})
typedef struct { uint8_t argb; } GColor;
typedef void *GFont;
typedef void GContext;
typedef void Layer;
typedef int GTextOverflowMode;
typedef int GTextAlignment;
#define GTextOverflowModeTrailingEllipsis 0
#define GTextAlignmentLeft 0
#define GTextAlignmentCenter 1
#define PBL_ROUND 1
#define PBL_DISPLAY_WIDTH 260
#define PBL_DISPLAY_HEIGHT 260
// every character is 7 px wide in the tests
static inline GSize graphics_text_layout_get_content_size(const char *t, GFont f, GRect r, GTextOverflowMode o, GTextAlignment a) {
  (void)f; (void)r; (void)o; (void)a; GSize s = { (int16_t)(strlen(t) * 7), 14 }; return s;
}
#include "pebble_gfx.h"
