#pragma once

#include <pebble.h>

// Sizes shared by emery and gabbro (both colour; the former B&W set was dropped with flint/diorite).
#define PL_CORNER_ROW_H 24            // text row height of a feature slot
#define PL_CORNER_BOX_W 68            // width of a feature slot box
#define PL_PILL_PAD 15                // horizontal padding of a "pill" slot
#define PL_ICON_W 16                  // icon width in layout
#define PL_ICON_ROWS 12               // icon height used for vertical centring
#define PL_ICON_DRAW 16               // drawn size of every square icon
#define PL_SUN_ICON_DRAW_W 20         // sunrise/sunset glyph width
#define PL_SUN_ICON_ROWS 10           // sunrise/sunset glyph rows
#define PL_ICON_TEXT_GAP 7            // gap between text and a following icon
#define PL_ICON_PX(n) (n)             // a pixel distance that scales with the icon size
#define PL_DEFAULT_UPPER_OFFSET 24    // custom-ring layout fallbacks
#define PL_DEFAULT_BOTTOM_SHIFT 20
#define PL_PRIMITIVE_FEATURE_MAX 10   // feature items kept per slot (wire format carries 10)
#define PL_PROGRESS_BAR_W 28          // media progress bar width
