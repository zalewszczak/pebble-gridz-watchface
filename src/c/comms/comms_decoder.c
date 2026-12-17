#include <pebble.h>
#include <stddef.h>
#include <string.h>
#include "./comms_decoder.h"
#include "../generated/message_key_index.h"

// Decoder tables keep common fields compact; special transforms remain explicit.
// Wire keys are stored as MK_* offsets from MESSAGE_KEY_MESSAGE_TYPE.

#define NELEM(a) ((uint8_t)(sizeof(a) / sizeof((a)[0])))

// Plain-copy fields: low nibble is the value type, high nibble the change flag.

typedef enum {
  F_U8 = 0,     // d->FIELD = t->value->uint8;
  F_BOOL,       // d->FIELD = t->value->uint8 != 0;
  F_I16,        // d->FIELD = t->value->int16;
  F_U16,        // d->FIELD = t->value->uint16;
  F_U32,        // d->FIELD = t->value->uint32;
  F_TIME,       // d->FIELD = (time_t)t->value->int32;
  // Invalid values fall back to 0 for bounded byte settings.
  F_U8_MAX1,    // d->FIELD = (v <= 1) ? v : 0;
  F_U8_MAX2,    // d->FIELD = (v <= 2) ? v : 0;
} SimpleFieldType;

// Change flags are stored as (bit index + 1) in the high nibble.
#define FL_NONE   (0u << 4)
#define FL_LAYOUT (1u << 4)

#define FLAG_BITS(tf) ((uint32_t)(1u << ((tf) >> 4)) >> 1)

_Static_assert(FLAG_BITS(FL_NONE)   == 0,                   "FL_NONE must raise nothing");
_Static_assert(FLAG_BITS(FL_LAYOUT) == COMMS_CHANGE_LAYOUT, "FL_LAYOUT out of sync with comms.h");

typedef struct {
  uint8_t  key_index; // MESSAGE_KEY_MESSAGE_TYPE + key_index.
  uint8_t  type_flag; // SimpleFieldType | FL_*.
  uint16_t offset;    // offsetof(WatchData, field).
} SimpleFieldMapping; // 4 bytes.

// Applied to every message, including invalid payloads.
static const SimpleFieldMapping SIMPLE_FIELD_MAP[] = {
  { MK_DATA_VALID, F_BOOL, offsetof(WatchData, valid) },
  { MK_ERROR_CODE, F_U8, offsetof(WatchData, error_code) },
  { MK_DAILY_STEP_GOAL, F_U16, offsetof(WatchData, daily_step_goal) },
  { MK_WEATHER_ICON_CATEGORY, F_U8, offsetof(WatchData, weather_icon_category) },
  { MK_WEATHER_ICON_COLOR, F_U8, offsetof(WatchData, weather_icon_color) },
  { MK_WEATHER_WX_NOW, F_U8, offsetof(WatchData, weather_wx_now) },
  { MK_SUN_RISE, F_TIME, offsetof(WatchData, sun_rise) },
  { MK_SUN_SET, F_TIME, offsetof(WatchData, sun_set) },
  { MK_SUN_RISE_TOMORROW, F_TIME, offsetof(WatchData, sun_rise_tomorrow) },
  { MK_WEATHER_LAST_UPDATE, F_TIME, offsetof(WatchData, weather_last_update) },
  // Kept separate from MARKER_RINGS because they are independent fields.
  { MK_HOURLY_VIBE_START_MIN, F_U16, offsetof(WatchData, hourly_vibe_start_min) },
  { MK_HOURLY_VIBE_END_MIN, F_U16, offsetof(WatchData, hourly_vibe_end_min) },
  { MK_NEXT_STYLE_CHECK, F_TIME, offsetof(WatchData, next_style_check) },
  { MK_SHOW_SECONDS, F_BOOL, offsetof(WatchData, show_seconds) },
  { MK_SHAKE_ONLY_MASK, F_U16, offsetof(WatchData, shake_only_mask) },
  { MK_BIG_ICON_MASK, F_U16, offsetof(WatchData, big_icon_mask) },
  { MK_ICON_ROW_MASK, F_U16, offsetof(WatchData, icon_row_mask) },
  { MK_SHAKE_ANIM_MODE, F_U8, offsetof(WatchData, shake_anim_mode) },
  { MK_NIGHT_SCHEME_ENABLED, F_BOOL, offsetof(WatchData, night_scheme_enabled) },
};

static uint32_t apply_simple_fields(DictionaryIterator *iter, WatchData *d,
                                    const SimpleFieldMapping *map, uint8_t count) {
  const uint32_t base = MESSAGE_KEY_MESSAGE_TYPE; // Shared wire-key base.
  uint32_t changes = 0;
  for (uint8_t i = 0; i < count; i++) {
    const SimpleFieldMapping *m = &map[i];
    Tuple *st = dict_find(iter, base + m->key_index);
    if (!st) continue;
    uint8_t *dst = (uint8_t *)d + m->offset;
    uint8_t tf = m->type_flag;
    uint8_t type = tf & 0x0F;
    switch (type) {
      case F_U8:   *dst = st->value->uint8; break;
      case F_BOOL: *(bool *)dst = st->value->uint8 != 0; break;
      case F_I16:  *(int16_t *)dst = st->value->int16; break;
      case F_U16:  *(uint16_t *)dst = st->value->uint16; break;
      case F_U32:  *(uint32_t *)dst = st->value->uint32; break;
      case F_TIME: *(time_t *)dst = (time_t)st->value->int32; break;
      case F_U8_MAX2: {
        uint8_t v = st->value->uint8;
        *dst = (v <= 2) ? v : 0;
        break;
      }
      default: { // F_U8_MAX1
        uint8_t v = st->value->uint8;
        *dst = (v <= 1) ? v : 0;
        break;
      }
    }
    changes |= FLAG_BITS(tf); // 0 when the high nibble is FL_NONE
  }
  return changes;
}

// Byte-array fields use packed wire data; excess bytes and partial elements are ignored.

typedef struct {
  uint8_t  key_index;
  uint8_t  elem_size; // Element size in bytes: 1, 2, or 4.
  uint16_t offset;    // offsetof(WatchData, array).
  uint16_t max_bytes; // Destination capacity in bytes.
} BlobFieldMapping;   // 6 bytes.


// Applied to every message, including invalid payloads.
static const BlobFieldMapping BLOB_FIELD_MAP[] = {
  { MK_CORNER_COLOR_MODE, 1, offsetof(WatchData, corner_color_mode), 4 },
  { MK_CORNER_PRIMITIVE_IDS, 1, offsetof(WatchData, corner_primitive_ids), 40 }, // 4 * 10, see watch_data.h
  { MK_CORNER_PRIMITIVE_AUX, 1, offsetof(WatchData, corner_primitive_aux), 40 },
  { MK_EDGE_LINE_PRIMITIVE_IDS, 1, offsetof(WatchData, edge_line_primitive_ids), 80 }, // 8 * 10, see watch_data.h
  { MK_EDGE_LINE_PRIMITIVE_AUX, 1, offsetof(WatchData, edge_line_primitive_aux), 80 },
  // Phone slot table: every phone-computed complication value (see PHONE_SLOT_* in watch_data.h). Applied to
  // every message, including invalid payloads, so error states reach the display.
  { MK_PHONE_SLOTS, 1, offsetof(WatchData, phone_slots), PHONE_SLOTS_BYTES },
  { MK_MEDIA_INFO, 1, offsetof(WatchData, media_info), sizeof(((WatchData *)0)->media_info) },
  { MK_MEDIA_ART, 1, offsetof(WatchData, media_art), MEDIA_ART_MAX_BYTES },
  { MK_GRID_PHONE, 1, offsetof(WatchData, grid_phone), sizeof(((WatchData *)0)->grid_phone) },
};

// Applied only for valid payloads.
static const BlobFieldMapping BLOB_FIELD_MAP_VALID[] = {
};

static void apply_blob_fields(DictionaryIterator *iter, WatchData *d,
                              const BlobFieldMapping *map, uint8_t count) {
  const uint32_t base = MESSAGE_KEY_MESSAGE_TYPE;
  for (uint8_t i = 0; i < count; i++) {
    const BlobFieldMapping *m = &map[i];
    Tuple *t = dict_find(iter, base + m->key_index);
    if (!t) continue;
    uint16_t len = t->length;
    if (len > m->max_bytes) len = m->max_bytes;
    len &= (uint16_t)~(uint16_t)(m->elem_size - 1); // Whole elements only.
    memcpy((uint8_t *)d + m->offset, t->value->data, len);
  }
}

// Scattered single-byte fields that always travel together as one group are packed
// into one wire blob instead of one AppMessage key per field. Every field here is u8 or
// bool (bool's wire/storage representation is identical: a single 0/1 byte), so one shared
// apply function covers all groups -- just a list of destination offsets, applied
// positionally against the incoming blob's bytes. The order of each table must match the
// order the phone builds the blob in (comms/message-encoder.js).
static void apply_scattered_u8_blob(DictionaryIterator *iter, WatchData *d, uint8_t key_index,
                                     const uint16_t *offsets, uint8_t count) {
  Tuple *t = dict_find(iter, MESSAGE_KEY_MESSAGE_TYPE + key_index);
  if (!t) return;
  uint16_t len = t->length;
  if (len > count) len = count; // defensive: never read past either side's declared field count
  const uint8_t *src = t->value->data;
  for (uint16_t i = 0; i < len; i++) {
    *((uint8_t *)d + offsets[i]) = src[i];
  }
}

// Plain settings, set on every settings push.
static const uint16_t SETTINGS_BLOB_OFFSETS[] = {
  offsetof(WatchData, shake_seconds),
  offsetof(WatchData, startup_clock_anim_mode),
  offsetof(WatchData, outline_style),
  offsetof(WatchData, corner_font),
  offsetof(WatchData, hourly_vibe_mode),
  offsetof(WatchData, hourly_vibe_interval_min),
  offsetof(WatchData, hourly_vibe_pattern),
  offsetof(WatchData, hourly_vibe_days_mask),
  offsetof(WatchData, icon_style),
  offsetof(WatchData, battery_saver_enabled),
  offsetof(WatchData, draw_debug),
  offsetof(WatchData, hourly_vibe_override_quiet),
  offsetof(WatchData, custom_bg_mode),
  offsetof(WatchData, custom_bg_preset),
  offsetof(WatchData, border_weather_mode),
  offsetof(WatchData, border_weather_shake),
  offsetof(WatchData, primitive_tight_mask_lo),
  offsetof(WatchData, primitive_tight_mask_hi),
  offsetof(WatchData, bg_translucent),
  offsetof(WatchData, shake_hands_translucent),
  offsetof(WatchData, bt_lost_vibe),
  offsetof(WatchData, bg_scheme_override),
  offsetof(WatchData, hourly_vibe_sound),
  offsetof(WatchData, bt_lost_beep),
  offsetof(WatchData, beep_volume),
  // Gridz additions: appended so the earlier positions never move.
  offsetof(WatchData, bottom_style),
  offsetof(WatchData, clock_font),
  offsetof(WatchData, incompatible_slots),
  offsetof(WatchData, clock_anim_style),
  offsetof(WatchData, clock_anim_when),
  offsetof(WatchData, clock_anim_speed),
  offsetof(WatchData, grid_row[0]),
  offsetof(WatchData, grid_row[1]),
  offsetof(WatchData, grid_row[2]),
  offsetof(WatchData, grid_row[3]),
  offsetof(WatchData, grid_tz[0]),
  offsetof(WatchData, grid_tz[1]),
  offsetof(WatchData, grid_tz[2]),
  offsetof(WatchData, grid_tz[3]),
  offsetof(WatchData, grid_color[0]),
  offsetof(WatchData, grid_color[1]),
  offsetof(WatchData, grid_color[2]),
  offsetof(WatchData, grid_color[3]),
  offsetof(WatchData, grid_custom[0]),
  offsetof(WatchData, grid_custom[1]),
  offsetof(WatchData, grid_custom[2]),
  offsetof(WatchData, grid_custom[3]),
  offsetof(WatchData, clock_anim_order),
  offsetof(WatchData, clock_anim_mask[0]),
  offsetof(WatchData, clock_anim_mask[1]),
  offsetof(WatchData, clock_anim_mask[2]),
  offsetof(WatchData, clock_anim_mask[3]),
  offsetof(WatchData, clock_anim_play),
};

// Consolidated settings fields: EDGE_LINE_COLOR_MODE is a fixed byte layout, COLORS is unpacked field-by-field.
static void apply_consolidated_fields(DictionaryIterator *iter, WatchData *d) {
  const uint32_t base = MESSAGE_KEY_MESSAGE_TYPE;
  Tuple *t;

  // EDGE_LINE_COLOR_MODE is a primitive-only payload: eight color-mode bytes, one per slot.
  if ((t = dict_find(iter, base + MK_EDGE_LINE_COLOR_MODE)) && t->length >= 8) {
    memcpy(d->edge_line_color_mode, t->value->data, 8);
  }

  // COLORS: six custom colors; night_scheme_enabled is sent separately.
  if ((t = dict_find(iter, base + MK_COLORS)) && t->length >= 6) {
    uint8_t *b = t->value->data;
    d->custom_bg = b[0];
    d->custom_text = b[1];
    d->custom_accent = b[2];
    d->night_custom_bg = b[3];
    d->night_custom_text = b[4];
    d->night_custom_accent = b[5];
  }
}


CommsChangeFlags comms_decoder_apply(DictionaryIterator *iter, WatchData *data) {
  WatchData *d = data;
  const uint32_t base = MESSAGE_KEY_MESSAGE_TYPE;
  Tuple *t;

  // Apply common settings and grouped fields before valid-payload fields.
  const uint8_t old_style = d->bottom_style, old_clock_font = d->clock_font;
  const uint8_t old_anim_style = d->clock_anim_style, old_anim_when = d->clock_anim_when, old_anim_speed = d->clock_anim_speed;
  const uint8_t old_anim_on = d->startup_clock_anim_mode & 52;
  const uint8_t old_anim_order = d->clock_anim_order, old_anim_play = d->clock_anim_play;
  uint8_t old_anim_mask[4]; memcpy(old_anim_mask, d->clock_anim_mask, 4);
  uint32_t changes = apply_simple_fields(iter, d, SIMPLE_FIELD_MAP, NELEM(SIMPLE_FIELD_MAP));
  apply_consolidated_fields(iter, d);
  apply_blob_fields(iter, d, BLOB_FIELD_MAP, NELEM(BLOB_FIELD_MAP));
  // The track position is a snapshot; remember when it was taken so the watch can keep it moving.
  if (dict_find(iter, MESSAGE_KEY_MESSAGE_TYPE + MK_MEDIA_INFO)) d->media_stamp = time(NULL);
  apply_scattered_u8_blob(iter, d, MK_SETTINGS_U8_BLOB, SETTINGS_BLOB_OFFSETS, NELEM(SETTINGS_BLOB_OFFSETS));
  // Only the layouts this watchface has (1 was the analog watch of the codebase this one grew from).
  switch (d->bottom_style) {
    case 11: break;
    default: d->bottom_style = 0; break;
  }
  if (d->bottom_style != old_style || d->clock_font != old_clock_font) changes |= COMMS_CHANGE_LAYOUT;
  // Changing the animation choice (dropdown, checkbox, trigger) asks for a preview of it.
  // The settings page's play button sends the demo style with a play counter, then puts the real choice back with the counter at
  // 0: that second message must not start another preview.
  const bool play_restore = old_anim_play != 0 && d->clock_anim_play == 0;
  if (!play_restore && (d->clock_anim_style != old_anim_style || d->clock_anim_when != old_anim_when || d->clock_anim_speed != old_anim_speed || d->clock_font != old_clock_font ||
      (d->startup_clock_anim_mode & 52) != old_anim_on || d->clock_anim_order != old_anim_order || memcmp(old_anim_mask, d->clock_anim_mask, 4) != 0 ||
      (d->clock_anim_play != old_anim_play && d->clock_anim_play != 0))) changes |= COMMS_CHANGE_CLOCK_ANIM;
  // Feature layout and values are recomputed for every decoded message.
  changes |= COMMS_CHANGE_FEATURES;

  if (!d->valid) return changes;
  d->error_code = 0;

  apply_blob_fields(iter, d, BLOB_FIELD_MAP_VALID, NELEM(BLOB_FIELD_MAP_VALID));
  return changes;
}
