#include <string.h>
#include "./watch_defaults.h"
#include "./watch_ui.h"
#include "../timing/beep.h"
#include "../features/primitives/primitive_ids.h"

// Packed GColor8 values.
#define COLOR_WHITE 0xFF
#define COLOR_BLACK 0xC0

// Font id 27 in fonts/font_lookup.c: Digital Dream (id 14 is Bitcount Grid since
// the font table was renumbered). Keep in sync with FONT_TABLE and with
// DEFAULT_CORNER_FONT in the phone code (settings-codecs.js).
#define FONT_ID_DIGITAL_DREAM 27


void watch_defaults_apply(WatchData *d) {
  memset(d, 0, sizeof(*d));

  // Primitive-only default feature sequences. Slot identity and feature IDs
  // are phone-local; these are the exact instructions the renderer consumes.
  d->edge_line_primitive_ids[0][0] = PRIM_BATTERY_LOGO_ICON;
  d->edge_line_primitive_ids[2][0] = PRIM_WEATHER_CONDITION_ICON;
  d->edge_line_primitive_ids[2][1] = PRIM_CURRENT_TEMP_TEXT;
  d->corner_primitive_ids[1][0] = PRIM_WEEKDAY_SHORT_UPPER;
  d->corner_primitive_ids[3][0] = PRIM_DAY_OF_MONTH;
  // Digital Bar, Leco XL clock (on B&W the font table maps it to Leco 36).
  d->bottom_style = 11;
  d->clock_font = 8;
  d->incompatible_slots = 0;
  for (int i = 0; i < 8; i++) d->edge_line_color_mode[i] = 0;

  // White main and accent colors on a black background.
  d->border_weather_mode = 0;
  d->custom_bg = COLOR_BLACK;
  d->custom_text = COLOR_WHITE;
  d->custom_accent = COLOR_WHITE;
  d->night_custom_bg = COLOR_BLACK;
  d->night_custom_text = COLOR_WHITE;
  d->night_custom_accent = COLOR_WHITE;

  d->shake_seconds = 3;
  d->startup_clock_anim_mode = 4;   // animate the clock ...
  d->clock_anim_style = 3;          // ... with the light style of the layout (wire number: 0 = Random, then the real styles) ...
  d->clock_anim_speed = 4;          // ... lasting 2 seconds
  d->clock_anim_when = 1;           // ... on every minute
  for (int i = 0; i < 4; i++) d->grid_custom[i] = 0xFF;   // white until a row picks a custom colour
  for (int i = 0; i < 4; i++) d->grid_row[i] = (uint8_t)i;   // Grid: clock, weekday, day of month, month
  memset(d->grid_phone, '-', sizeof(d->grid_phone));
  d->outline_style = 1;
  d->corner_font = FONT_ID_DIGITAL_DREAM;
  d->icon_style = 1;
  d->daily_step_goal = 10000;

  d->bg_scheme_override = 0;


  d->hourly_vibe_interval_min = 30;
  d->hourly_vibe_days_mask = 127;
  d->beep_volume = BEEP_VOLUME_DEFAULT;
  d->hourly_vibe_override_quiet = true;
}
