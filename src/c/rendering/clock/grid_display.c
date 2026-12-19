#include "./grid_display.h"
#include "../../fonts/font_lookup.h"
#include "../../features/feature_icon_assets.h"
#include "../../data/watch_ui.h"
#include "../../features/feature_rules.h"
#include "../../features/feature_health.h"
#include "../../features/feature_timezone.h"
#include "../../platform/platform_layout.h"
#include "./clock_anim.h"
#include "./tile_anim.h"

#define GRID_SIZE 4
#define GRID_CELLS (GRID_SIZE * GRID_SIZE)
#define GRID_PAD_SIDES PL_GRID_PAD_SIDES
#define GRID_PAD_TOPBOTTOM PL_GRID_PAD_TOPBOTTOM
#define GRID_EXTRA_BUFFER PL_GRID_EXTRA_BUFFER

static WatchData *s_data;
static Layer *s_panel_layer;
static GRect s_cell_frame[GRID_CELLS];
static GFont s_font;
static char s_cell_text[GRID_CELLS][2]; // 1 char + NUL; TextLayer keeps a pointer, not a copy
static FontSlot s_font_slot = FONT_SLOT_EMPTY;
static int16_t s_grid_x0, s_grid_y0, s_cell_w, s_cell_h;
static int16_t s_grid_base_y0;   // top of the four-row grid; s_grid_y0 is shifted down half a row when the last row is OFF

static bool grid_update_origin(void) {   // true when the grid moved (the cell frames must follow)
  bool three = s_data && s_data->grid_row[3] == GRID_ROW_OFF;
  int16_t y0 = (int16_t)(s_grid_base_y0 + (three ? s_cell_h / 2 : 0));
  bool moved = y0 != s_grid_y0;
  s_grid_y0 = y0;
  return moved;
}

static const char *ordinal_suffix(int day) {
  int mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return "TH";
  switch (day % 10) {
    case 1: return "ST";
    case 2: return "ND";
    case 3: return "RD";
    default: return "TH";
  }
}

static void set_cell(int idx, char c) {
  s_cell_text[idx][0] = c;
  s_cell_text[idx][1] = '\0';
}

// ---- clock animation ---------------------------------------------------------------------------------------------
// Every cell goes from the character it showed to the one it shows now through a few random characters of the same
// kind (digit / letter), one step every STEP_MS. Cells start one after another: on launch from the upper left corner
// in reading order, on a change only the cells that changed, left to right. Styles: flip board and drum roll draw each
// step as a picture effect (tile_anim.h, colour watches), letter scramble just changes the character (any watch).
#define STEP_MS_FLIP 90
#define STEP_MS_LIGHT 70
#define MATRIX_MS 2200   // the whole rain, every cell reveals while the heads pass it
static bool s_anim_valid;
static TileEngine *s_engine;
static char s_from[GRID_CELLS];
static uint16_t s_delay[GRID_CELLS];
static uint8_t s_steps[GRID_CELLS];
static uint16_t s_step_ms;
static uint8_t s_anim_style;

static CaSeq cell_seq(uint8_t c, uint32_t elapsed_ms, bool *started) {
  char to = s_cell_text[c][0];
  *started = elapsed_ms >= s_delay[c] && s_from[c] != to;
  if (!*started) { CaSeq s = { s_from[c], s_from[c], 0, false }; return s; }
  return ca_seq(s_from[c], to, c, s_steps[c], s_step_ms, elapsed_ms - s_delay[c]);
}

static void tile_state(void *ctx, uint8_t cell, uint32_t elapsed_ms, TileState *out) {
  (void)ctx;
  bool started;
  CaSeq s = cell_seq(cell, elapsed_ms, &started);
  out->a = s.a; out->b = s.b; out->phase = s.phase;
  TileMode m = TILE_FLIP;
  switch (s_anim_style) {
    case CLOCK_ANIM_GRID_DRUM: m = TILE_SLIDE; break;
    case CLOCK_ANIM_GRID_RGB: m = TILE_RGB; break;
    case CLOCK_ANIM_GRID_DITHER: m = TILE_DITHER; break;
    case CLOCK_ANIM_GRID_MOSAIC: m = TILE_MOSAIC; break;
    case CLOCK_ANIM_GRID_ZIPPER: m = TILE_ZIPPER; break;
    case CLOCK_ANIM_GRID_ROTO: m = TILE_ROTO; break;
    case CLOCK_ANIM_GRID_MELT: m = TILE_MELT; break;
    case CLOCK_ANIM_GRID_IRIS: m = TILE_IRIS; break;
    case CLOCK_ANIM_GRID_CRT: m = TILE_CRT; break;
    case CLOCK_ANIM_GRID_TWISTER: m = TILE_TWISTER; break;
    case CLOCK_ANIM_GRID_CHROMA: m = TILE_CHROMA; break;
    case CLOCK_ANIM_GRID_CMY: m = TILE_CMY; break;
    case CLOCK_ANIM_GRID_COPPER: m = TILE_COPPER; break;
    case CLOCK_ANIM_GRID_SWEEP: m = TILE_SWEEP; break;
    case CLOCK_ANIM_GRID_PLASMA: m = TILE_PLASMA; break;
    case CLOCK_ANIM_GRID_RAINBOW: m = TILE_RAINBOW; break;
    case CLOCK_ANIM_GRID_POP: m = TILE_POP; break;
    case CLOCK_ANIM_GRID_RAIN: m = TILE_RAIN; break;
    case CLOCK_ANIM_GRID_RIPPLE: m = TILE_RIPPLE; break;
    case CLOCK_ANIM_GRID_LED: m = TILE_LED; break;
    case CLOCK_ANIM_GRID_MATRIX: m = TILE_MATRIX; break;
    default: break;
  }
  out->mode = (started && !s.done) ? m : TILE_IDLE;
  if (!started) { out->a = out->b = s_from[cell]; }
  else if (s.done) { out->a = out->b = s_cell_text[cell][0]; }
}

// Draws the 16 characters `chars` into the panel with the clock's colours and outline.
static void draw_cells(GContext *ctx, const char *chars) {
  GColor bg, main_color, accent_color;
  watch_ui_get_active_color_scheme(s_data, time(NULL), &bg, &main_color, &accent_color);
  const GPoint *offs = NULL; int n = 0;
  if (s_data->outline_style != 0) feature_icon_assets_get_outline_offsets(s_data->outline_style, &offs, &n);
  for (int i = 0; i < GRID_CELLS; i++) {
    if (chars[i] == ' ') continue;
    char text[2] = { chars[i], '\0' };
    if (offs) {
      graphics_context_set_text_color(ctx, bg);
      for (int k = 0; k < n; k++) {
        GRect r = s_cell_frame[i];
        r.origin.x += offs[k].x; r.origin.y += offs[k].y;
        graphics_draw_text(ctx, text, s_font, r, GTextOverflowModeFill, GTextAlignmentCenter, NULL);
      }
    }
    const int row = i / GRID_SIZE;
    GColor fill = main_color;
    switch (s_data->grid_color[row]) {
      case 1: fill = accent_color; break;
      case 2: fill = bg; break;
      case 3: fill = (GColor){ .argb = s_data->grid_custom[row] }; break;
      default: break;
    }
    graphics_context_set_text_color(ctx, fill);
    graphics_draw_text(ctx, text, s_font, s_cell_frame[i], GTextOverflowModeFill, GTextAlignmentCenter, NULL);
  }
}

// Typewriter: the 16 cells are one line of text in reading order (a row end is a carriage return). No pictures: the old
// characters are deleted from the last cell back, then the new ones typed from the first, with a bar as the cursor.
static const CaTypeCfg TYPE_CFG = { .del = 22, .pause = 120, .key = 40, .jit = 70, .lead = 300, .tail = 600 };
static int16_t s_glyph_w;   // width of a digit: where the bar goes inside an empty cell
static uint32_t type_seed(void) {
  uint32_t h = 0;
  for (int i = 0; i < GRID_CELLS; i++) h = h * 31u + (uint8_t)s_cell_text[i][0];
  return h;
}
static void draw_typewriter(GContext *ctx, uint32_t el) {
  bool launch = clock_anim_kind() == CLOCK_ANIM_STARTUP;
  CaType ty = ca_type(&TYPE_CFG, GRID_CELLS, launch, type_seed(), el);
  char chars[GRID_CELLS];
  for (int i = 0; i < GRID_CELLS; i++) {
    bool shown = ty.typing ? i < ty.new_n : i < ty.old_n;
    chars[i] = !shown ? ' ' : (ty.typing ? s_cell_text[i][0] : s_from[i]);
  }
  draw_cells(ctx, chars);
  if (ty.cursor < 0) return;
  GColor bg, main_color, accent_color;
  watch_ui_get_active_color_scheme(s_data, time(NULL), &bg, &main_color, &accent_color);
  int pos = ty.cursor, cell = pos >= GRID_CELLS ? GRID_CELLS - 1 : pos;
  int16_t row = cell / GRID_SIZE, col = cell % GRID_SIZE;
  int16_t cx = (int16_t)(s_grid_x0 + col * s_cell_w + s_cell_w / 2), cy = (int16_t)(s_grid_y0 + row * s_cell_h + s_cell_h / 2);
  int16_t half = (int16_t)(s_glyph_w / 2 + 1);
  int16_t x = pos >= GRID_CELLS ? (int16_t)(cx + half) : (int16_t)(cx - half);
  int16_t fh = (int16_t)(font_lookup_height(s_data->clock_font) * 2 / 3);
  graphics_context_set_fill_color(ctx, main_color);
  graphics_fill_rect(ctx, GRect(x, (int16_t)(cy - fh / 2), 3, fh), 0, GCornerNone);
}

static void tile_draw(void *ctx, GContext *g, const int16_t *sym) {
  (void)ctx;
  char chars[GRID_CELLS];
  for (int i = 0; i < GRID_CELLS; i++) chars[i] = sym[i] == TILE_SYM_SKIP ? ' ' : (char)sym[i];
  draw_cells(g, chars);
}

// Cells are drawn straight into the panel layer so each character can get the same outline as the other text
// (outline_style 0/1/2, drawn in the background colour like the Big Digital digits).
static void grid_panel_update(Layer *layer, GContext *ctx) {
  (void)layer;
  if (!s_data || !s_font) return;
  if (s_anim_valid && clock_anim_active()) {
    uint32_t el = clock_anim_elapsed_ms();
    if (s_anim_style == CLOCK_ANIM_GRID_TYPE) { draw_typewriter(ctx, el); return; }
    if (s_engine) {
      tile_engine_draw(s_engine, ctx, el, el / 33);
      if (s_anim_style == CLOCK_ANIM_GRID_MATRIX)   // the rain covers the whole screen, not just the digits
        tile_matrix_overlay(ctx, (int32_t)(((el < 60000u ? el : 60000u) << 16) / MATRIX_MS), el / 33);   // 32-bit: no 64-bit division routine
      return;
    }
    char chars[GRID_CELLS];
    for (int i = 0; i < GRID_CELLS; i++) {   // light: the character just changes
      bool started;
      CaSeq s = cell_seq((uint8_t)i, el, &started);
      chars[i] = !started ? s_from[i] : (s.done ? s_cell_text[i][0] : (s.phase >= CA_ONE / 2 ? s.b : s.a));
    }
    draw_cells(ctx, chars);
    return;
  }
  char chars[GRID_CELLS];
  for (int i = 0; i < GRID_CELLS; i++) chars[i] = s_cell_text[i][0];
  draw_cells(ctx, chars);
}

// ---- the text of a row (always four characters) ---------------------------------------------------------------------
static void put2(char *o, int v) { o[0] = (char)('0' + (v / 10) % 10); o[1] = (char)('0' + v % 10); }

// HHMM like the clock row (12 hour style: 01-12, never 00).
static void put_time(char *o, int hour, int minute) {
  if (!clock_is_24h_style()) {
    hour = hour % 12;
    if (hour == 0) hour = 12;
  }
  put2(o, hour);
  put2(o + 2, minute);
}

static void upper_name(const struct tm *t, const char *fmt, char *buf, size_t n) {
  strftime(buf, n, fmt, t);
  feature_rules_to_upper_str(buf);
}

// Heart rate: the last real reading is kept so the row is never empty (two dashes until the first one).
static int s_last_bpm;

static void grid_row_text(uint8_t type, uint8_t tz_index, int row, const struct tm *t, time_t now, char *o) {
  char buf[12];
  o[0] = o[1] = o[2] = o[3] = ' ';
  o[4] = '\0';
  switch (type) {
    case GRID_ROW_OFF: break;   // four spaces
    case GRID_ROW_WEEKDAY:
      upper_name(t, "%A", buf, sizeof(buf));
      for (int i = 0; i < 4 && buf[i]; i++) o[i] = buf[i];
      break;
    case GRID_ROW_DAY: {   // 14TH
      const char *suffix = ordinal_suffix(t->tm_mday);
      put2(o, t->tm_mday);
      o[2] = suffix[0]; o[3] = suffix[1];
      break;
    }
    case GRID_ROW_MONTH:
      upper_name(t, "%B", buf, sizeof(buf));
      for (int i = 0; i < 4 && buf[i]; i++) o[i] = buf[i];
      break;
    case GRID_ROW_DATE:    // FR03
      upper_name(t, "%A", buf, sizeof(buf));
      o[0] = buf[0] ? buf[0] : ' ';
      o[1] = buf[0] && buf[1] ? buf[1] : ' ';
      put2(o + 2, t->tm_mday);
      break;
    case GRID_ROW_HEART_RATE: {
#ifndef PBL_PLATFORM_GABBRO
      int bpm = feature_health_peek_current_bpm();
      if (bpm > 0) s_last_bpm = bpm;
#endif
      o[0] = 'H';
      if (s_last_bpm <= 0) { o[1] = 'R'; o[2] = o[3] = '-'; }
      else if (s_last_bpm <= 99) { o[1] = 'R'; put2(o + 2, s_last_bpm); }
      else {
        int v = s_last_bpm > 999 ? 999 : s_last_bpm;
        o[1] = (char)('0' + v / 100); put2(o + 2, v % 100);
      }
      break;
    }
    case GRID_ROW_STEPS: {
      int32_t steps = (int32_t)feature_health_sum_today(HealthMetricStepCount);
      if (steps < 0) steps = 0;
      if (steps <= 9999) {
        o[0] = (char)('0' + steps / 1000); o[1] = (char)('0' + (steps / 100) % 10); put2(o + 2, (int)(steps % 100));
      } else {                       // 11403 -> 11K4 (rounded to hundreds)
        int32_t tenths = (steps + 50) / 100;   // 114
        if (tenths > 999) tenths = 999;        // 99K9 is the most that fits
        put2(o, (int)(tenths / 10)); o[2] = 'K'; o[3] = (char)('0' + tenths % 10);
      }
      break;
    }
    case GRID_ROW_TEMPERATURE:
      memcpy(o, s_data->grid_phone, 4);
      break;
    case GRID_ROW_CONDITIONS:
      memcpy(o, s_data->grid_phone + 4, 4);
      break;
    case GRID_ROW_ALTITUDE:
      memcpy(o, s_data->grid_phone + 8, 4);
      break;
    case GRID_ROW_TIMEZONE: {
      const TimezoneInfo *tz = feature_timezone_get(tz_index);
      if (!tz) { o[0] = o[1] = o[2] = o[3] = '-'; break; }
      time_t local = now + (time_t)feature_timezone_current_offset_min(tz, now) * 60;
      int32_t secs = (int32_t)(((local % 86400) + 86400) % 86400);
      put_time(o, secs / 3600, (secs % 3600) / 60);
      break;
    }
    default:   // GRID_ROW_CLOCK
      put_time(o, t->tm_hour, t->tm_min);
      break;
  }
  (void)row;
}

// True once the cells show real text (the first refresh just fills them in; the launch animation plays from blank).
static bool s_cells_ready;
// True while grid_display_anim_begin() asks for the new text: it must be applied, not animated again.
static bool s_applying;

void grid_display_refresh(void) {
  if (!s_data || !s_panel_layer) return;
  if (grid_update_origin()) grid_display_apply_font();
  time_t now = time(NULL);
  struct tm *t = localtime(&now);

  char next[GRID_CELLS];
  bool differs = false, other_than_time = false;
  for (int r = 0; r < GRID_SIZE; r++) {
    char row[5];
    uint8_t type = s_data->grid_row[r];
    grid_row_text(type, s_data->grid_tz[r], r, t, now, row);
    bool time_row = type == GRID_ROW_CLOCK || type == GRID_ROW_TIMEZONE || type >= GRID_ROW_COUNT;
    for (int i = 0; i < 4; i++) {
      char c = row[i] ? row[i] : ' ';
      next[r * 4 + i] = c;
      if (c != s_cell_text[r * 4 + i][0]) { differs = true; if (!time_row) other_than_time = true; }
    }
  }

  // Another row chosen, a new temperature or heart rate, the date rolling over ...: play the clock animation for
  // the cells that changed. Time rows alone are left to the clock's own trigger (every hour / every time), which
  // runs on the tick before this refresh.
  if (differs && other_than_time && s_cells_ready && !s_applying && s_font) {
    s_applying = true;
    bool started = clock_anim_content_changed();   // calls back into grid_display_anim_begin() -> refresh with s_applying
    s_applying = false;
    if (started) { layer_mark_dirty(s_panel_layer); return; }
  }

  for (int i = 0; i < GRID_CELLS; i++) set_cell(i, next[i]);
  s_cells_ready = true;
  layer_mark_dirty(s_panel_layer);
}

void grid_display_apply_font(void) {
  if (!s_data) return;
  grid_update_origin();
  s_font = font_lookup_resolve(&s_font_slot, s_data->clock_font);
  // Same technique as clock_display.c's own digital clock: a fixed
  // per-cell box tall enough for the tallest font would leave every
  // shorter font sitting high in its cell (Pebble draws text top-aligned
  // within its box), so instead each cell's own box is resized to the
  // selected font's real height + fine-tune offset and re-centered on
  // that cell's fixed center point -- text_layer_set_font() alone
  // doesn't touch layout, so this has to happen here too, not just at
  // creation.
  int16_t font_h = font_lookup_height(s_data->clock_font) + font_lookup_y_offset(s_data->clock_font);
  for (int i = 0; i < GRID_CELLS; i++) {
    int16_t row = i / GRID_SIZE, col = i % GRID_SIZE;
    int16_t cell_cy = s_grid_y0 + row * s_cell_h + s_cell_h / 2;
    s_cell_frame[i] = GRect(s_grid_x0 + col * s_cell_w - GRID_EXTRA_BUFFER / 2, cell_cy - font_h / 2,
                            s_cell_w + GRID_EXTRA_BUFFER, font_h + GRID_EXTRA_BUFFER);
  }
  if (s_panel_layer) layer_mark_dirty(s_panel_layer);
}

uint32_t grid_display_anim_begin(ClockAnimKind kind, const uint8_t prev[4], const uint8_t now[4]) {
  (void)prev; (void)now;
  if (!s_data || !s_panel_layer || !s_font) return 0;
  grid_display_anim_end();
  bool launch = kind == CLOCK_ANIM_STARTUP;
  if (launch) {
    for (int i = 0; i < GRID_CELLS; i++) s_from[i] = ' ';
  } else {
    for (int i = 0; i < GRID_CELLS; i++) s_from[i] = s_cell_text[i][0];   // what the grid shows now
    bool was_applying = s_applying;
    s_applying = true;
    grid_display_refresh();                                               // ... and what it shows from now on
    s_applying = was_applying;
    if (clock_anim_is_preview()) {
      // A settings preview: the grid already shows the current time, so nothing would change. Animate from
      // other characters instead (a space stays a space: only the filled cells move).
      for (int i = 0; i < GRID_CELLS; i++) {
        char to = s_cell_text[i][0];
        if (to == ' ') continue;
        char from = (char)('A' + ca_hash32((uint32_t)i * 17u + (uint32_t)to) % 26u);
        s_from[i] = from == to ? (char)(from == 'Z' ? 'A' : from + 1) : from;
      }
    }
  }
  uint8_t style = clock_anim_style();
  bool tiles = style != CLOCK_ANIM_GRID_SCRAMBLE && style != CLOCK_ANIM_GRID_TYPE && tile_engine_supported();
  s_anim_style = style;
  if (style == CLOCK_ANIM_GRID_TYPE) {
    GSize gs = graphics_text_layout_get_content_size("0", s_font, GRect(0, 0, 100, 100), GTextOverflowModeFill, GTextAlignmentLeft);
    s_glyph_w = gs.w;
    s_anim_valid = true;
    return ca_type_len(&TYPE_CFG, GRID_CELLS, launch, type_seed()) + 40;
  }
  // Flip board, drum and scramble run each cell through a few random characters; the later styles do ONE effect
  // from the old to the new character (steps 0), a bit slower, and the cells follow each other faster.
  bool direct = tiles && style >= CLOCK_ANIM_GRID_RGB;
  s_step_ms = style == CLOCK_ANIM_GRID_MATRIX && tiles ? MATRIX_MS : (direct ? 420 : (tiles ? STEP_MS_FLIP : STEP_MS_LIGHT));
  uint32_t end = 0, rank = 0;
  for (int i = 0; i < GRID_CELLS; i++) {
    char to = s_cell_text[i][0];
    bool changes = s_from[i] != to;
    s_steps[i] = direct ? 0 : (launch ? (uint8_t)(2 + ca_hash32((uint32_t)i * 31u + 5u) % 3u) : 2);
    s_delay[i] = style == CLOCK_ANIM_GRID_MATRIX ? 0 : (uint16_t)((launch ? (uint32_t)i * (direct ? 60u : 100u) : rank * (direct ? 60u : 70u)));
    if (changes) {
      rank++;
      uint32_t e = (uint32_t)s_delay[i] + (uint32_t)(s_steps[i] + 1) * s_step_ms;
      if (e > end) end = e;
    }
  }
  if (end == 0 && !(style == CLOCK_ANIM_GRID_MATRIX && tiles)) return 0;
  if (style == CLOCK_ANIM_GRID_MATRIX && tiles) end = MATRIX_MS;
  s_anim_valid = true;
  if (tiles) {
    // One tile per cell: the cell column wide, as tall as the font (disjoint from its neighbours).
    GRect rects[GRID_CELLS];
    int16_t font_h = font_lookup_height(s_data->clock_font) + font_lookup_y_offset(s_data->clock_font);
    int16_t th = font_h + 6 < s_cell_h ? font_h + 6 : s_cell_h;
    for (int i = 0; i < GRID_CELLS; i++) {
      int16_t row = i / GRID_SIZE, col = i % GRID_SIZE;
      int16_t cy = s_grid_y0 + row * s_cell_h + s_cell_h / 2;
      rects[i] = GRect(s_grid_x0 + col * s_cell_w, cy - th / 2, s_cell_w, th);
    }
    static const TileOps ops = { tile_state, tile_draw };
    s_engine = tile_engine_create(s_panel_layer, rects, GRID_CELLS, &ops, NULL);   // NULL = out of memory: light style
  }
  return end + 40;
}

void grid_display_anim_end(void) {
  s_anim_valid = false;
  if (s_engine) { tile_engine_destroy(s_engine); s_engine = NULL; }
}

void grid_display_init(WatchData *data) {
  s_data = data;
}

void grid_display_deinit(void) {
  grid_display_anim_end();
  s_font = NULL;
  font_lookup_release(&s_font_slot);
  s_data = NULL;
}

Layer *grid_display_panel_layer(void) {
  return s_panel_layer;
}

void grid_display_create_panel(Layer *parent, GRect frame) {
  s_panel_layer = layer_create(frame);
  layer_add_child(parent, s_panel_layer);

  int16_t grid_w = frame.size.w - 2 * GRID_PAD_SIDES;
  int16_t grid_h = frame.size.h - 2 * GRID_PAD_TOPBOTTOM;
  s_grid_x0 = GRID_PAD_SIDES;
  s_grid_base_y0 = GRID_PAD_TOPBOTTOM;
  s_cell_w = grid_w / GRID_SIZE;
  s_cell_h = grid_h / GRID_SIZE;

  layer_set_update_proc(s_panel_layer, grid_panel_update);
  for (int i = 0; i < GRID_CELLS; i++) { s_cell_text[i][0] = ' '; s_cell_text[i][1] = '\0'; }
  s_cells_ready = false;   // the first refresh fills the cells without an animation

  grid_display_apply_font();
  grid_display_refresh();
}

void grid_display_destroy_panel(void) {
  grid_display_anim_end();
  s_cells_ready = false;
  if (!s_panel_layer) return;
  layer_destroy(s_panel_layer);
  s_panel_layer = NULL;
}
