#pragma once

#include <pebble.h>

// AppMessage chunk types. Values must match PKJS MSG_TYPE.
typedef enum {
  MSG_TYPE_STATUS = 0,      // status/error/location
  MSG_TYPE_WEATHER = 1,     // current weather
  MSG_TYPE_ASTRONOMY = 2,   // Sun/Moon/planet data
  MSG_TYPE_SKY_EFFECTS = 3, // aurora/meteors/ISS
  MSG_TYPE_FEATURES = 4,    // feature layout/content
  MSG_TYPE_SETTINGS = 5,    // display settings
} MsgType;

// Sized for the largest inbound AppMessage chunk.
#define APPMSG_INBOX_SIZE 1200
#define APPMSG_OUTBOX_SIZE 64

// Forecast slots: 0-5 = 1-6 hours ahead, 6-8 = 1-3 days ahead (the original
// layout, kept so saved settings keep their meaning), 9-14 = 7-12 hours ahead.
#define FORECAST_SLOT_COUNT 15

// Phone slot table (PHONE_SLOTS): PKJS compiles every complication value that is a pure function of
// phone-side data into one slot; the watch draws a slot without interpreting it. Each record is
//   text slot: [flags][colour][len][len bytes of text, no NUL]
//   icon slot: [flags][colour][icon kind][aux lo][aux hi]
// and the table ends with PHONE_SLOT_END (or at the end of the buffer). `colour` is a packed GColor8.
// Must match pkjs/comms/phone-slots.js.
#define PHONE_SLOT_ICON   0x01  // icon record (otherwise text)
#define PHONE_SLOT_MAIN   0x02  // use the slot's main colour in COLOR mode (colour byte ignored)
#define PHONE_SLOT_FORCE  0x04  // always draw in `colour`, whatever the colour mode (errors, N/A grey)
#define PHONE_SLOT_PUNCT  0x08  // text record laid out tightly (units, punctuation)
#define PHONE_SLOT_FLAG   0x10  // icon record: aux_flag (night, charging, unknown, crossed out ...)
#define PHONE_SLOT_TICKER 0x20  // text record: up to 45 characters, shown through a 15-character window that scrolls on shake
#define PHONE_SLOT_END    0xFF
#define PHONE_SLOTS_BYTES 320

#define MEDIA_ART_MAX_BYTES 256           // 16x16 GColor8 pixels (12x12 on the B&W watches)

typedef struct {
  // Payload/status state.
  bool valid;              // true after a valid payload has been received.
  uint8_t error_code;      // 0=none, 1=no location, 2=calculation, 3=send failure.

  bool show_seconds;       // show seconds in the main clock.

  // Digital layout (see feature_layout.h for the values) and the font of the main clock. For Big Digital
  // (bottom_style 10) clock_font >= 100 selects the digit-art style (value - 100) instead of a text font.
  uint8_t bottom_style;
  uint8_t clock_font;
  // 1 = also show the top/bottom centre lines in Grid even though they sit over the grid cells.
  uint8_t incompatible_slots;

  // Primitive-only feature configuration. Content/feature IDs are resolved
  // on the phone and never stored or interpreted by the watch.
  uint8_t corner_color_mode[4];
  uint8_t corner_primitive_ids[4][10];
  uint8_t corner_primitive_aux[4][10];
  uint16_t daily_step_goal;
  uint8_t edge_line_color_mode[8];
  uint8_t edge_line_primitive_ids[8][10];
  uint8_t edge_line_primitive_aux[8][10];

  // Day color scheme, stored as packed Pebble color values.
  uint8_t custom_bg;
  uint8_t custom_text;
  uint8_t custom_accent;

  // Optional night color scheme.
  bool night_scheme_enabled;
  // Set by the phone while a plugin background picture picks the scheme by its brightness:
  // 0 = follow sunrise/sunset, 1 = day colors, 2 = night colors (even if the night scheme is off),
  // 3 = the watch decides by the brightness of the built-in picture it shows (predefined image / weather background).
  uint8_t bg_scheme_override;
  uint8_t night_custom_bg;
  uint8_t night_custom_text;
  uint8_t night_custom_accent;

  uint8_t shake_seconds;   // duration of the shake animation, in seconds.
  // Bit i set = feature slot i (feature_slot.h's slot enum order) is only
  // shown while the watch has been shaken, for shake_seconds.
  uint16_t shake_only_mask;
  // Bit i set = the icons of feature slot i are drawn twice as large (same slot order as shake_only_mask).
  uint16_t big_icon_mask;
  // Bit i set = the icons of feature slot i get a row of their own (above or below the text), where one is free.
  uint16_t icon_row_mask;
  uint8_t startup_clock_anim_mode; // Bit mask: 1=hands sweep in on launch (unused in Gridz), 2=complications flip in on launch, 4=animate the clock, 0=off.
  // Clock animation (bit 4 above): the style number means something different per layout, see rendering/clock/clock_anim.h.
  uint8_t clock_anim_style;
  uint8_t clock_anim_when; // 0 = on start and every hour, 1 = on start and every minute.
  uint8_t clock_anim_speed; // Length of one animation in half seconds (2 = 1 s ... 16 = 8 s); 0 = 4.
  // Several animations: order 0 = the single style above, 1 = cycle through the styles in clock_anim_mask in order, 2 = pick
  // one of them at random. Bit i of the mask (little endian bytes) = real style i. clock_anim_play changes (never to 0)
  // whenever the settings page's play button asks for a preview of the style now chosen.
  uint8_t clock_anim_order;
  uint8_t clock_anim_mask[4];
  uint8_t clock_anim_play;
  // Grid layout: what each of the four rows shows (GridRowType in rendering/clock/grid_display.h) and, for a timezone
  // row, the zone number (feature_timezone.c). grid_phone = four characters each of temperature, conditions and
  // altitude, finished by the phone (comms/phone-slots.js) and shown as they are.
  uint8_t grid_row[4];
  uint8_t grid_tz[4];
  // Colour of each Grid row: 0 main, 1 accent, 2 background, 3 = grid_custom[row] (a Pebble colour byte).
  uint8_t grid_color[4];
  uint8_t grid_custom[4];
  char grid_phone[12];
  uint8_t shake_anim_mode; // bit 0: smooth second hand on shake; bit 1: all complications flip on shake; bit 2: only the shown-on-shake ones flip.

  uint8_t outline_style;   // 0=none, 1=thin, 2=thick.

  bool battery_saver_enabled; // reduce updates to save power.

  uint8_t corner_font;     // feature text font ID.

 // 0 = no outline, else outline color + 1 (1=main, 2=accent, 3=background); +3 for a thick outline (4..6).



  // Custom background image drawn behind the markers. 0 = off (plain
  // background colour), 1 = predefined image number custom_bg_preset (a
  // bitmap resource, see generated/background_presets.h), 2 = one of the
  // user's uploaded images, user slot custom_bg_preset (1-9), which the phone
  // transferred into persistent storage ahead of time (see
  // rendering/dial/bg_image_store.h), 3 = weather background (style
  // custom_bg_preset), 4 = picture from a plugin: the phone has already scaled,
  // colour-processed and dithered it, and keeps it in RAM only (the plugin slot
  // of bg_image_store.h), so it is empty after every restart until re-sent.
  uint8_t custom_bg_mode;
  // Weather-border switches that the input code still reads: mode 0 = off (the ring itself no longer exists),
  // shake = only while the "show on shake" window is open.
  uint8_t border_weather_mode;
  uint8_t border_weather_shake;
  // Translucent background image: only every other pixel (checkerboard) of the
  // image is drawn, the rest stays the background colour. 0 = off.
  uint8_t bg_translucent;
  // Hands turn semi-transparent for the duration of the shake animation. 0 = off.
  uint8_t shake_hands_translucent;
  // Bit mask of slots using explicit tight primitive spacing (corner bits 0-3,
  // edge/middle bits 4-11).
  uint8_t primitive_tight_mask_lo;
  uint8_t primitive_tight_mask_hi;
  uint8_t custom_bg_preset; // 1-based predefined image number (mode 1) or user slot 1-9 (mode 2).



  // Phone slot table, see PHONE_SLOT_* above. Persisted with the rest, so the complications are
  // filled straight after a restart, before the phone has sent anything.
  uint8_t phone_slots[PHONE_SLOTS_BYTES];
  // Music: [0] = 0 none / 1 playing / 2 paused, [1..2] = position in seconds and [3..4] = track length in
  // seconds (little endian, 0 = unknown). media_stamp is the watch time the position was received at.
  // (The progress bar and elapsed time are advanced on the watch, so they stay watch-side.)
  uint8_t media_info[5];
  uint8_t media_art[MEDIA_ART_MAX_BYTES]; // row-major GColor8, PL_ICON_DRAW x PL_ICON_DRAW; all zero = none
  time_t media_stamp;
  uint8_t weather_wx_now; // detailed class of the current weather (see forecast_wx); drives the weather background.

  // Phone-computed weather icon category (0-6) and its packed colour. The icon itself stays on the
  // watch because day/night art depends on the watch clock; both fields are sent together with
  // weather_last_update (> 0 once weather has been received).
  uint8_t weather_icon_category;
  uint8_t weather_icon_color;

  uint8_t icon_style; // 0=simple, 1=hollow, 2=full color. Applies to weather AND plain feature icons alike (was weather-only; wire key is still MK_WEATHER_ICON_STYLE, see comms_decoder.c).

  // Weather freshness.

  time_t weather_last_update;

  time_t sun_rise;         // today’s sunrise; 0 if unavailable.
  time_t sun_set;          // today’s sunset; 0 if unavailable.
  time_t sun_rise_tomorrow; // fallback next sunrise.

  // Hourly vibration schedule.
  uint8_t hourly_vibe_mode; // 0=off, 1=hourly, 2=interval.
  uint8_t hourly_vibe_interval_min; // interval for mode 2.
  uint8_t hourly_vibe_pattern; // 0=short, 1=double, 2=long, 3=off.
  uint8_t hourly_vibe_sound;   // beep with the hourly indication: a BeepKind id from timing/beep.h, 0 = off (needs a speaker).
  uint8_t bt_lost_beep;        // beep when the phone connection is lost: a BeepKind id from timing/beep.h, 0 = off (needs a speaker).
  uint8_t beep_volume;         // speaker volume of all beeps, 10-100 percent in steps of 10 (default 50).
  uint8_t bt_lost_vibe;        // vibrate when the phone connection is lost: 0=off, 1=short, 2=double, 3=long.
  uint16_t hourly_vibe_start_min; // start minute of day.
  uint16_t hourly_vibe_end_min; // end minute; equal means all day.

  uint8_t hourly_vibe_days_mask; // bit 0=Sun through bit 6=Sat.

  bool hourly_vibe_override_quiet; // vibrate during Quiet Time when true.

  // Scheduled "My styles": epoch second at which the phone wants to be asked
  // to apply a scheduled style (0 = nothing scheduled). The phone computes
  // it and sends it with every settings push; the watch only has to notice
  // when the time has come and nudge PKJS, which may not be running.
  time_t next_style_check;

  bool draw_debug;
} WatchData;
