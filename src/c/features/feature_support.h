#pragma once

#include <pebble.h>
#include "../data/watch_data.h"

// Small helpers shared by the feature values, icons and primitives.

// Draws the Moon with its lit portion for `phase_pct` (0-100, illuminated
// fraction) and whether it is waxing. Pixels outside `bounds` are skipped.
void feature_draw_moon_phase(GContext *ctx, GRect bounds, GPoint center, int16_t radius,
                             uint8_t phase_pct, bool waxing, GColor lit_color);

// Compact Moon-phase name ("New", "WxCr", "1stQ", ...).


// Compact condition label suitable for narrow feature slots.
