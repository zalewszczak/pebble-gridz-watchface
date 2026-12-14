#pragma once

// Round watch (gabbro), side-edge complications: when a complication has an icon and text, the icon is drawn in its own
// row ABOVE the text (upper slot of a pair) or BELOW it (lower slot), centred on the text, instead of beside it. The two
// slots of a side group are one row apart, so beside each other their icons and texts would crowd; stacked this way the
// pair reads icon / text / text / icon and nothing overlaps.
//
// Pure arithmetic (no Pebble types), so tests/c/icon_stack_test.c can run it on the host.

#include <stdbool.h>
#include <stdint.h>

#define ICON_STACK_NONE 0
#define ICON_STACK_ABOVE (-1)  // icons in the row above the text (upper slot)
#define ICON_STACK_BELOW 1     // icons in the row below the text (lower slot)
#define ICON_STACK_GAP 2       // px between two icons that share the row

// Does the extra icon row fit between min_y and max_y (screen rows)? `row_y` = top of the slot's text row.
static inline bool icon_stack_fits(int16_t row_y, int8_t dir, int16_t row_h, int16_t min_y, int16_t max_y) {
  if (dir == ICON_STACK_ABOVE) return row_y - row_h >= min_y;
  if (dir == ICON_STACK_BELOW) return row_y + 2 * row_h <= max_y;
  return false;
}

// Left edge (in slot-box coordinates) of the icon group: centred on the text, but never outside the slot box. The
// text starts at `text_start` and is `text_w` wide, the icons together are `icons_w` wide.
static inline int16_t icon_stack_x(int16_t text_start, int16_t text_w, int16_t icons_w, int16_t box_w) {
  int16_t x = text_start + text_w / 2 - icons_w / 2;
  if (x + icons_w > box_w) x = box_w - icons_w;
  if (x < 0) x = 0;
  return x;
}
