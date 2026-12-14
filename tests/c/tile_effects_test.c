// Host test: runs every tile effect over a fake 8 bit frame buffer under AddressSanitizer (no out of bounds reads/writes)
// and checks the first and last frame equal the old / new picture.
//   cc -std=gnu11 -fsanitize=address,undefined -Ifake -I../../src/c/rendering/clock tile_effects_test.c ../../src/c/rendering/clock/tile_anim.c -o /tmp/tile_fx
#include "pebble.h"
#include "tile_anim.h"
#include <stdio.h>
#define FW 120
#define FH 100
struct GBitmap { uint8_t px[FW * FH]; };
static GBitmap g_fb;
GRect gbitmap_get_bounds(const GBitmap *b) { (void)b; return GRect(0, 0, FW, FH); }
GBitmapDataRowInfo gbitmap_get_data_row_info(const GBitmap *b, uint16_t y) { GBitmapDataRowInfo r = { (uint8_t *)b->px + y * FW, 0, FW - 1 }; return r; }
GBitmap *graphics_capture_frame_buffer(GContext *g) { (void)g; return &g_fb; }
bool graphics_release_frame_buffer(GContext *g, GBitmap *b) { (void)g; (void)b; return true; }
GPoint layer_convert_point_to_screen(const Layer *l, GPoint p) { (void)l; return p; }

static int fails;
#define CHECK(c) do { if (!(c)) { printf("FAIL line %d: %s\n", __LINE__, #c); fails++; } } while (0)
static int g_mode; static int32_t g_phase; static int g_sym;
static void st(void *c, uint8_t cell, uint32_t el, TileState *o) { (void)c; (void)cell; (void)el; o->a = 0; o->b = 1; o->phase = g_phase; o->mode = (uint8_t)g_mode; }
// symbol 0 = diagonal stripes on 0xC0 background, 1 = filled blob on background
static void draw(void *c, GContext *g, const int16_t *sym) {
  (void)c; (void)g;
  g_sym = sym[0];
  for (int y = 0; y < FH; y++) for (int x = 0; x < FW; x++) {
    uint8_t v = 0xC0;
    if (sym[0] == 0 && x >= 10 && x < 40 && y >= 10 && y < 70 && ((x + y) % 7) < 3) v = 0xF0;
    if (sym[0] == 1 && x >= 15 && x < 45 && y >= 20 && y < 80 && (x - 30) * (x - 30) + (y - 50) * (y - 50) < 700) v = 0xCF;
    g_fb.px[y * FW + x] = v;
  }
}
int main(void) {
  GRect rect = GRect(5, 5, 50, 80);
  static const TileOps ops = { st, draw };
  int modes[] = { TILE_RAINBOW, TILE_POP, TILE_RAIN, TILE_RIPPLE, TILE_LED };
  for (unsigned m = 0; m < sizeof(modes) / sizeof(modes[0]); m++) {
    TileEngine *e = tile_engine_create(NULL + 1, &rect, 1, &ops, NULL);
    CHECK(e);
    g_mode = modes[m];
    uint8_t first[50 * 80], last[50 * 80]; int changed_mid = 0; (void)0;
    for (int ph = 0; ph <= 64; ph++) {
      g_phase = ph * (CA_ONE / 64);
      for (int pass = 0; pass < 2; pass++) tile_engine_draw(e, NULL, 0, (uint32_t)ph);   // pass 0 captures, pass 1 composes
      if (ph == 0 || ph == 64) {
        uint8_t *dst = ph == 0 ? first : last;
        for (int y = 0; y < 80; y++) memcpy(dst + y * 50, g_fb.px + (y + 5) * FW + 5, 50);
      } else if (ph == 16 || ph == 48) {
        for (int y = 0; y < 80; y++) for (int x = 0; x < 50; x++) if (g_fb.px[(y + 5) * FW + 5 + x] != 0xC0) changed_mid++;
      }
    }
    // reference pictures
    uint8_t ref0[50 * 80], ref1[50 * 80];
    int16_t s0 = 0, s1 = 1; draw(NULL, NULL, &s0); for (int y = 0; y < 80; y++) memcpy(ref0 + y * 50, g_fb.px + (y + 5) * FW + 5, 50);
    draw(NULL, NULL, &s1); for (int y = 0; y < 80; y++) memcpy(ref1 + y * 50, g_fb.px + (y + 5) * FW + 5, 50);
    printf("mode %d: first==old %d last==new %d mid lit px %d\n", modes[m], !memcmp(first, ref0, sizeof first), !memcmp(last, ref1, sizeof last), changed_mid);
    CHECK(!memcmp(first, ref0, sizeof first));
    CHECK(!memcmp(last, ref1, sizeof last));
    CHECK(changed_mid > 0);
    tile_engine_destroy(e);
  }
  printf(fails ? "%d FAILURES\n" : "all ok\n", fails);
  return fails != 0;
}
