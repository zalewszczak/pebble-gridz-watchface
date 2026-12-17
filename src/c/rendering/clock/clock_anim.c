#include "./clock_anim.h"
#include "../../power/battery_saver.h"
#include "../../features/feature_layout.h"

#define FRAME_MS 33   // 30 fps: the Pebble animation frame interval, and about what a full redraw can sustain

static const WatchData *s_data;
static ClockAnimHooks s_hooks;
static AppTimer *s_timer;
static bool s_active;
static bool s_launch_played;
static uint8_t s_run_style, s_last_random = 255, s_last_cycle = 255;
static bool s_run_valid;         // s_run_style is the style of the animation being started or running
static bool s_preview;           // the running animation is a settings-page preview: what is shown now is not a change
static ClockAnimKind s_kind;
static uint32_t s_start_ms, s_elapsed_ms, s_duration_ms;
static uint32_t s_natural_ms;    // length the layout designed the animation for; s_duration_ms is what the speed setting asks for
static uint8_t s_prev[4], s_now[4];
static uint8_t s_shown[4];       // digits as of the last tick, the "before" of the next change
static bool s_shown_valid;

static uint32_t now_ms(void) {
  time_t sec; uint16_t ms;
  time_ms(&sec, &ms);
  return (uint32_t)sec * 1000u + ms;
}

bool clock_anim_24h(void) { return clock_is_24h_style(); }

static void read_now(const struct tm *t, uint8_t out[4]) {
  ca_digits(t->tm_hour, t->tm_min, clock_is_24h_style(), out);
}

// startup_clock_anim_mode: bit 16 = animate the clock on start, bit 4 = animate it when the time changes.
bool clock_anim_on_start(void) {
  return s_data && (s_data->startup_clock_anim_mode & 16) != 0;
}
bool clock_anim_on_change(void) {
  return s_data && (s_data->startup_clock_anim_mode & 4) != 0;
}
// bit 32 = animate when other rows' data change (Grid)
bool clock_anim_on_rows(void) {
  return s_data && (s_data->startup_clock_anim_mode & 32) != 0;
}
bool clock_anim_enabled(void) {
  return clock_anim_on_start() || clock_anim_on_change() || clock_anim_on_rows();
}

// Number of real styles of the layout on screen (the "Random" entry comes after them).
static uint8_t real_style_count(void) {
  return CLOCK_ANIM_GRID_COUNT;
}

// The style of the animation that is starting or running. Random is decided once per animation, in start().
uint8_t clock_anim_style(void) {
  if (!s_data) return 0;
  if (s_run_valid) return s_run_style;
  uint8_t style = s_data->clock_anim_style;
  return (style >= 1 && style - 1 < real_style_count()) ? (uint8_t)(style - 1) : 0;
}

static void pick_run_style(void) {
  const uint8_t n = real_style_count();
  uint8_t wire = s_data->clock_anim_style;
  uint8_t style;
  // Several chosen animations: cycle through them or pick one at random.
  uint32_t mask = (uint32_t)s_data->clock_anim_mask[0] | ((uint32_t)s_data->clock_anim_mask[1] << 8) |
                  ((uint32_t)s_data->clock_anim_mask[2] << 16) | ((uint32_t)s_data->clock_anim_mask[3] << 24);
  if (n < 32) mask &= (1u << n) - 1u;
  if (s_data->clock_anim_order == 2 && mask == 0 && n > 1) mask = n < 32 ? (1u << n) - 1u : 0xFFFFFFFFu;   // random of "all"
  if (s_data->clock_anim_order != 0 && mask != 0) {
    uint8_t count = 0, idx = 0;
    for (uint8_t i = 0; i < n; i++) if (mask & (1u << i)) count++;
    if (s_data->clock_anim_order == 1) {
      uint8_t pick = 255;   // the next chosen style after the previous one, wrapping round
      for (uint8_t step = 1; step <= n && pick == 255; step++) {
        uint8_t c = (uint8_t)((s_last_cycle < n ? s_last_cycle + step : step - 1) % n);
        if (mask & (1u << c)) pick = c;
      }
      idx = pick == 255 ? 0 : pick;
      s_last_cycle = idx;
    } else {
      uint8_t k = (uint8_t)(ca_hash32(now_ms() ^ 0x5bd1e995u) % (uint32_t)count);
      if (count > 1 && s_last_random < n && (mask & (1u << s_last_random))) {
        // never the same one twice in a row: pick among the others
        uint8_t others = (uint8_t)(count - 1);
        k = (uint8_t)(ca_hash32(now_ms() ^ 0x5bd1e995u) % (uint32_t)others);
        uint8_t seen = 0;
        for (uint8_t i = 0; i < n; i++) {
          if (!(mask & (1u << i)) || i == s_last_random) continue;
          if (seen++ == k) { idx = i; break; }
        }
      } else {
        uint8_t seen = 0;
        for (uint8_t i = 0; i < n; i++) if ((mask & (1u << i)) && seen++ == k) { idx = i; break; }
      }
      s_last_random = idx;
    }
    s_run_style = idx;
    s_run_valid = true;
    return;
  }
  if (wire == 0 && n > 1) {
    uint8_t idx = (uint8_t)(ca_hash32(now_ms() ^ 0x5bd1e995u) % (uint32_t)(n - 1));
    if (s_last_random < n && idx >= s_last_random) idx++;   // never the same one twice in a row
    s_last_random = idx;
    style = idx;
  } else {
    style = (wire >= 1 && wire - 1 < n) ? (uint8_t)(wire - 1) : 0;
  }
  s_run_style = style;
  s_run_valid = true;
}

static void finish(void) {
  if (s_timer) { app_timer_cancel(s_timer); s_timer = NULL; }
  bool was_active = s_active;
  s_active = false;
  s_run_valid = false;
  if (was_active && s_hooks.end) s_hooks.end();
  if (was_active && s_hooks.frame) s_hooks.frame();   // one more redraw: the static clock
}

static void frame_cb(void *context) {
  (void)context;
  s_timer = NULL;
  if (!s_active) return;
  uint32_t e = now_ms() - s_start_ms;
  if (e >= s_duration_ms) { s_elapsed_ms = s_natural_ms; finish(); return; }
  // The layouts time everything for s_natural_ms; the speed setting stretches or squeezes that to s_duration_ms.
  s_elapsed_ms = s_natural_ms == s_duration_ms ? e : (uint32_t)(e * s_natural_ms / s_duration_ms);
  s_timer = app_timer_register(FRAME_MS, frame_cb, NULL);
  if (s_hooks.frame) s_hooks.frame();
}

static void start(ClockAnimKind kind, const uint8_t prev[4], const uint8_t now[4], bool preview) {
  if (!s_data || !s_hooks.begin) return;
  if (s_active) finish();
  memcpy(s_prev, prev, 4);
  memcpy(s_now, now, 4);
  s_kind = kind;
  s_preview = preview;
  pick_run_style();
  uint32_t duration = s_hooks.begin(kind, s_prev, s_now);
  if (duration == 0) { s_run_valid = false; return; }
  s_natural_ms = duration;
  { uint8_t half = s_data->clock_anim_speed; if (half < 2 || half > 16) half = 4; s_duration_ms = (uint32_t)half * 500u; }
  s_elapsed_ms = 0;
  s_start_ms = now_ms();
  s_active = true;
  s_timer = app_timer_register(FRAME_MS, frame_cb, NULL);
  if (s_hooks.frame) s_hooks.frame();
}

void clock_anim_start_launch(void) {
  time_t now = time(NULL);
  struct tm *t = localtime(&now);
  read_now(t, s_shown);
  s_shown_valid = true;
  if (s_launch_played || !clock_anim_on_start()) return;
  s_launch_played = true;
  static const uint8_t zeros[4] = { 0, 0, 0, 0 };
  start(CLOCK_ANIM_STARTUP, zeros, s_shown, false);
}

void clock_anim_on_tick(const struct tm *tick_time, TimeUnits units_changed) {
  uint8_t now[4];
  read_now(tick_time, now);
  uint8_t before[4];
  bool had = s_shown_valid;
  memcpy(before, s_shown, 4);
  memcpy(s_shown, now, 4);
  s_shown_valid = true;
  if (!had || !clock_anim_on_change()) return;
  if (battery_saver_phase() != BATTERY_SAVER_AWAKE) return;
  TimeUnits wanted = (s_data->clock_anim_when == 1) ? MINUTE_UNIT : HOUR_UNIT;
  if (!(units_changed & wanted)) return;
  if (ca_same4(before, now)) return;
  start(CLOCK_ANIM_CHANGE, before, now, false);
}

bool clock_anim_content_changed(void) {
  if (!s_data || !s_shown_valid || !clock_anim_on_rows()) return false;
  if (battery_saver_phase() != BATTERY_SAVER_AWAKE) return false;
  start(CLOCK_ANIM_CHANGE, s_shown, s_shown, false);
  return s_active;
}

void clock_anim_preview(void) {
  if (!clock_anim_enabled() || battery_saver_phase() != BATTERY_SAVER_AWAKE) return;
  time_t now = time(NULL);
  struct tm cur = *localtime(&now);
  time_t back = 60;
  if (s_data->clock_anim_when != 1) back += (time_t)cur.tm_min * 60 + cur.tm_sec;
  time_t then = now - back;
  struct tm old = *localtime(&then);
  uint8_t prev[4], cur_d[4];
  read_now(&old, prev);
  read_now(&cur, cur_d);
  start(CLOCK_ANIM_CHANGE, prev, cur_d, true);
}

void clock_anim_stop(void) { if (s_active) finish(); }

bool clock_anim_active(void) { return s_active; }
bool clock_anim_is_preview(void) { return s_preview; }
ClockAnimKind clock_anim_kind(void) { return s_kind; }
uint32_t clock_anim_elapsed_ms(void) { return s_elapsed_ms; }
// The length the layout designed its animation for: clock_anim_elapsed_ms() runs along this timeline whatever the speed setting.
uint32_t clock_anim_duration_ms(void) { return s_natural_ms; }
const uint8_t *clock_anim_prev_digits(void) { return s_prev; }
const uint8_t *clock_anim_now_digits(void) { return s_now; }

void clock_anim_init(const WatchData *data, const ClockAnimHooks *hooks) {
  s_data = data;
  s_hooks = *hooks;
  s_active = false;
  s_timer = NULL;
  s_launch_played = false;
  s_run_valid = false;
  s_shown_valid = false;
}

void clock_anim_deinit(void) {
  if (s_timer) { app_timer_cancel(s_timer); s_timer = NULL; }
  s_active = false;
  s_data = NULL;
  memset(&s_hooks, 0, sizeof(s_hooks));
}
