#pragma once

#include <pebble.h>
#include "../platform/platform_sizes.h"
#include "../data/watch_data.h"
#include "./primitives/primitive_storage.h"
#include "./feature_icon_atlas.h"

// Shared feature-row geometry used by both layout and rendering.
#define CORNER_ROW_H PL_CORNER_ROW_H

// Internal primitive-only feature-layer data model shared by layout and drawing

// Round watches (gabbro) carry all twelve slots too: the square design is centred on the screen and the
// slots are moved inward where the circle would clip them (feature_layout.c).
#define FEATURES_MAX_SLOTS 12
#define CORNER_BOX_W PL_CORNER_BOX_W

typedef struct FeatureSlot {
  bool active;
  bool shake_only;
  bool big_icons;      // icons drawn 2x (feature_icons_set_zoom)
  bool icon_row_opt;   // the user wants the icons in a row of their own
  uint8_t color_mode;

  bool is_top;
  bool is_left;
  bool is_middle;
  bool is_edge;
  int16_t top_offset;
  int16_t bottom_shift;
  int16_t middle_inset;
  bool center_horizontal;
  bool center_vertical;
  bool allow_outline;
  bool needs_second_refresh;

  // Digital layouts: the slot sits in its own box (the clock area) rather than in a CORNER_BOX_W wide column.
  bool custom_box;
  int16_t box_x;
  int16_t box_w;

  // Extra shift applied on top of the layout position (round watches: moves a slot inside the circle).
  int16_t dx;
  int16_t dy;
  // Round Bar layout: the slot moves up together with the bar when the bottom of the screen is obstructed (a
  // timeline notification). Slots in the sky above the bar stay where they are.
  bool lifts;

  // Round side-edge slots: draw the icons in their own row above (ICON_STACK_ABOVE) or below (ICON_STACK_BELOW) the text
  // instead of beside it (feature_layout.c decides, primitive_layout.c / primitive_renderer.c do it). 0 = beside.
  int8_t icon_stack;

  bool draw_pill;
  GColor pill_bg;
  PrimitiveFeature primitives;
} FeatureSlot;

typedef struct {
  WatchData *data;
  FeatureSlot slots[FEATURES_MAX_SLOTS];
  int16_t lift;   // px the obstruction currently pushes the bar (and the slots that lift with it) up
  // Per slot and item of its primitives: what icon was last drawn there, for the icon slide animation. Kept apart from
  // the slots because those are rebuilt (memset / reassigned) on every refresh -- a change of icon is noticed by
  // comparing with what this remembers.
  IconAnim icon_anim[FEATURES_MAX_SLOTS][PRIMITIVE_FEATURE_MAX];
} FeaturesState;

enum {
  SLOT_UPPER_L1 = 0, SLOT_UPPER_L2,
  SLOT_BOTTOM_L1, SLOT_BOTTOM_L2,
  SLOT_LEFT_L1, SLOT_LEFT_L2,
  SLOT_RIGHT_L1, SLOT_RIGHT_L2,
  SLOT_CORNER_TL, SLOT_CORNER_TR, SLOT_CORNER_BL, SLOT_CORNER_BR,
};
