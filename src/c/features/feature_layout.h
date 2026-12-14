#pragma once

#include <pebble.h>
#include "../data/watch_data.h"
#include "./feature_slot.h"

// Settings-driven complication layout. Decides which slots are active and where they sit for the
// selected digital layout (bottom_style), inside the design rectangle (platform_layout.h).
void feature_layout_recompute(FeaturesState *state);

// bottom_style: this watchface has one layout (Grid); the phone always sends 11 and the watch only accepts it.
#define BOTTOM_STYLE_GRID 11
