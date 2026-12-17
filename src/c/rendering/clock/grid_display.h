#pragma once

#include <pebble.h>
#include "../../data/watch_data.h"
#include "./clock_anim.h"

// The "Grid" layout: a 4x4 grid of single-character TextLayers (HH:MM,
// weekday, day-of-month + ordinal suffix, month name), built in a loop
// rather than 16 hand-declared layers -- see grid_display.c. Uses the
// SAME clock_font field as every other digital layout (a real text font,
// unlike Big Digital's 100+ bitmap-style reuse of that field), so
// grid_display_apply_font() works exactly like clock_display's own.
void grid_display_init(WatchData *data);
void grid_display_deinit(void);

Layer *grid_display_panel_layer(void);
void grid_display_create_panel(Layer *parent, GRect frame);
void grid_display_destroy_panel(void);

// What a Grid row can show (WatchData.grid_row, same numbers as the phone's settings page). Each row is four characters.
typedef enum {
  GRID_ROW_CLOCK = 0,      // HHMM
  GRID_ROW_WEEKDAY,        // MOND
  GRID_ROW_DAY,            // 14TH
  GRID_ROW_MONTH,          // JANU
  GRID_ROW_DATE,           // FR03
  GRID_ROW_HEART_RATE,     // HR85 / H125 (last reading is kept), HR-- until the first one
  GRID_ROW_STEPS,          // 0123 / 11K4
  GRID_ROW_TEMPERATURE,    // 023C / -05F  (phone)
  GRID_ROW_CONDITIONS,     // SUN_ CLDY PCLD  (phone)
  GRID_ROW_TIMEZONE,       // time in another zone, like the clock
  GRID_ROW_ALTITUDE,       // 085M / 2K5M  (phone)
  GRID_ROW_OFF,            // blank; on the last row only: the grid has three rows and sits centred, freeing a band above and below
  GRID_ROW_COUNT
} GridRowType;

// Recomputes all 16 characters and their color from the current time and
// color scheme -- call once at creation and again on every minute tick
// (there's no seconds row to need finer granularity).
void grid_display_refresh(void);
// (Re)resolves clock_font into a GFont and applies it to all 16 cells --
// call once at creation and again on COMMS_CHANGE_CLOCK_FONT.
void grid_display_apply_font(void);

// Clock animation hooks (see clock_anim.h). begin() returns the length in ms (0 = nothing changes); it must be called
// BEFORE the grid is refreshed for the new time, because it needs the characters the grid shows now.
uint32_t grid_display_anim_begin(ClockAnimKind kind, const uint8_t prev[4], const uint8_t now[4]);
void grid_display_anim_end(void);
