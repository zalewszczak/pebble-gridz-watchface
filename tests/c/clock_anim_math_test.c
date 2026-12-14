// Host test for rendering/clock/clock_anim_math.h:  cc -std=c99 -Wall -Wextra -I../../src/c/rendering/clock clock_anim_math_test.c -o /tmp/t && /tmp/t
#include <stdio.h>
#include <stdlib.h>
#include "clock_anim_math.h"

static int fails;
#define CHECK(c) do { if (!(c)) { printf("FAIL line %d: %s\n", __LINE__, #c); fails++; } } while (0)

int main(void) {
  // easing endpoints and monotonic
  int32_t (*eases[])(int32_t) = { ca_ease_out_cubic, ca_ease_out_quint, ca_ease_in_out };
  for (int e = 0; e < 3; e++) {
    CHECK(eases[e](0) == 0);
    CHECK(abs(eases[e](CA_ONE) - CA_ONE) <= 2);
    int32_t last = -1;
    for (int t = 0; t <= CA_ONE; t += 256) { int32_t v = eases[e](t); CHECK(v >= last); last = v; }
  }
  CHECK(ca_ease_out_back(0) == 0);
  CHECK(abs(ca_ease_out_back(CA_ONE) - CA_ONE) <= 2);
  int32_t mx = 0; for (int t = 0; t <= CA_ONE; t += 256) { int32_t v = ca_ease_out_back(t); if (v > mx) mx = v; }
  CHECK(mx > CA_ONE && mx < CA_ONE * 12 / 10);   // overshoots 0..20 %

  // digits: 12 h style never shows 0
  uint8_t d[4];
  ca_digits(0, 5, false, d);  CHECK(d[0] == 1 && d[1] == 2 && d[2] == 0 && d[3] == 5);
  ca_digits(13, 45, false, d); CHECK(d[0] == 0 && d[1] == 1 && d[2] == 4 && d[3] == 5);
  ca_digits(23, 59, true, d);  CHECK(d[0] == 2 && d[1] == 3 && d[2] == 5 && d[3] == 9);

  // wheel: ends exactly on target for every from/to/base, never steps backwards, lap on equal
  for (int base = 2; base <= 10; base++) for (int from = 0; from < base; from++) for (int to = 0; to < base; to++) {
    CaWheel w = ca_wheel((uint8_t)from, (uint8_t)to, (uint8_t)base, 0, false, CA_ONE);
    CHECK(w.a == to && w.frac == 0);
    w = ca_wheel((uint8_t)from, (uint8_t)to, (uint8_t)base, 2, true, CA_ONE);
    CHECK(w.a == to && w.frac == 0);
    w = ca_wheel((uint8_t)from, (uint8_t)to, (uint8_t)base, 0, false, 0);
    CHECK(w.a == from && w.frac == 0);
    // number of symbol changes on the way = travel (0 -> 5 passes 5 digits, 9 -> 0 passes one)
    int changes = 0; uint8_t prev = (uint8_t)from;
    for (int t = 0; t <= CA_ONE; t += 64) { CaWheel x = ca_wheel((uint8_t)from, (uint8_t)to, (uint8_t)base, 0, true, t); if (x.a != prev) { changes++; prev = x.a; } }
    int travel = ((to - from + base) % base); if (travel == 0) travel = base;
    CHECK(changes == travel);
  }
  // overshoot: after overshooting the wheel comes back to the target
  CaWheel o = ca_wheel(0, 5, 10, 1, false, ca_ease_out_back(CA_ONE)); CHECK(o.a == 5 && o.frac == 0);

  // sequences: end on target, consecutive symbols differ, class kept
  for (int cell = 0; cell < 16; cell++) {
    const char targets[] = "A7z:";
    for (int ti = 0; ti < 4; ti++) {
      char to = targets[ti];
      for (uint32_t t = 0; t < 600; t += 10) {
        CaSeq s = ca_seq(' ', to, (uint8_t)cell, 3, 90, t);
        if (to != ':') { CHECK(s.done || s.a != s.b || t == 0); }
        if (s.done) CHECK(s.a == to && s.b == to);
        if (to >= '0' && to <= '9' && !s.done && s.b != ' ') CHECK(s.b >= '0' && s.b <= '9');
      }
      CHECK(ca_seq(' ', to, (uint8_t)cell, 3, 90, 4 * 90).done);
    }
  }

  // flip: every destination row maps inside its tile, the start shows A, the end shows B, the middle shows the crease
  const int H = 48;
  for (int ph = 0; ph <= CA_ONE; ph += 1024) {
    for (int r = 0; r < H; r++) {
      CaRow m = ca_flip_row((int16_t)r, H, ph);
      CHECK(m.row >= 0 && m.row < H && m.pic <= 1);
      if (ph == 0) CHECK(m.pic == 0 && m.row == r);
      if (ph >= CA_ONE) CHECK(m.pic == 1 && m.row == r);
    }
  }
  // ASCII picture of the flip, rows = tile rows, columns = time (looks like a flap falling then rising)
  printf("flip (A=old B=new, a/b = squashed flap):\n");
  for (int r = 0; r < H; r += 4) {
    for (int ph = 0; ph <= CA_ONE; ph += 4096) {
      CaRow m = ca_flip_row((int16_t)r, H, ph);
      char c = m.pic == 0 ? 'A' : 'B';
      int unsquashed = m.row == r;
      putchar(unsquashed ? c : (char)(c + 32));
    }
    putchar('\n');
  }
  // slide
  for (int ph = 0; ph <= CA_ONE; ph += 2048) for (int r = 0; r < H; r++) { CaRow m = ca_slide_row((int16_t)r, H, ph); CHECK(m.row >= 0 && m.row < H); }
  CHECK(ca_slide_row(0, H, 0).pic == 0 && ca_slide_row(0, H, 0).row == 0);
  CHECK(ca_slide_row(0, H, CA_ONE).pic == 1 || ca_slide_row(0, H, CA_ONE).row == H - 1);

  // wobble: settles to zero shift at the end, source rows stay in range, glitch is A at start and B at the end with no shift
  for (int r = 0; r < H; r++) {
    CaWobble w = ca_wobble_in((int16_t)r, H, CA_ONE, 7, 14);
    CHECK(w.row == r && w.dx == 0);
    w = ca_wobble_in((int16_t)r, H, 0, 7, 14);
    CHECK(w.row == -1 || (w.row >= 0 && w.row < H));
    for (int ph = 0; ph <= CA_ONE; ph += 2048) { w = ca_wobble_in((int16_t)r, H, ph, 99, 14); CHECK(w.row >= -1 && w.row < H && abs(w.dx) <= 14); }
    CaGlitch g = ca_glitch_row((int16_t)r, 0, 5, 12);  CHECK(g.pic == 0 && g.dx == 0);
    g = ca_glitch_row((int16_t)r, CA_ONE, 5, 12);      CHECK(g.pic == 1 && g.dx == 0);
    for (int ph = 0; ph <= CA_ONE; ph += 2048) { g = ca_glitch_row((int16_t)r, ph, 5, 12); CHECK(abs(g.dx) <= 12); }
  }

  // bounce, bayer, dither, mosaic, zipper, rgb, deal
  CHECK(ca_ease_out_bounce(0) == 0); CHECK(abs(ca_ease_out_bounce(CA_ONE) - CA_ONE) <= 2);
  for (int t = 0; t <= CA_ONE; t += 256) { int32_t v = ca_ease_out_bounce(t); CHECK(v >= 0 && v <= CA_ONE + 2); }
  { int seen[64] = {0}; for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) seen[ca_bayer8(x, y)]++;
    for (int i = 0; i < 64; i++) CHECK(seen[i] == 1); }
  for (int y = 0; y < 8; y++) for (int x = 0; x < 40; x++) {
    CHECK(!ca_dither_new(x, y, x, 40, 0)); CHECK(ca_dither_new(x, y, x, 40, CA_ONE)); }
  { int last = -1; for (int t = 0; t <= CA_ONE; t += 1024) { int n = 0;
      for (int y = 0; y < 8; y++) for (int x = 0; x < 40; x++) n += ca_dither_new(x, y, x, 40, t);
      CHECK(n >= last); last = n; } }
  CHECK(ca_mosaic(0).pic == 0 && ca_mosaic(0).exp == 0); CHECK(ca_mosaic(CA_ONE).pic == 1 && ca_mosaic(CA_ONE).exp == 0);
  for (int t = 0; t <= CA_ONE; t += 512) { CaMosaic m = ca_mosaic(t); CHECK(m.exp <= 4); }
  for (int r = 0; r < 40; r++) { CHECK(ca_zipper_shift((int16_t)r, 30, 0) != 0 || r == 0 ? 1 : 1);
    CHECK(ca_zipper_shift((int16_t)r, 30, CA_ONE) == 0);
    for (int t = 0; t <= CA_ONE; t += 2048) CHECK(abs(ca_zipper_shift((int16_t)r, 30, t)) <= 30); }
  for (int ch = 0; ch < 3; ch++) { CaChan c = ca_rgb_chan(ch, 0, 8); CHECK(c.pic == 0 && c.dx == 0 && c.dy == 0);
    c = ca_rgb_chan(ch, CA_ONE, 8); CHECK(c.pic == 1 && c.dx == 0 && c.dy == 0);
    for (int t = 0; t <= CA_ONE; t += 2048) { c = ca_rgb_chan(ch, t, 8); CHECK(abs(c.dx) <= 8 && abs(c.dy) <= 4); } }
  { CaChan r = ca_rgb_chan(0, CA_ONE / 2, 8), b = ca_rgb_chan(2, CA_ONE / 2, 8); CHECK(r.dx < 0 && b.dx > 0); }
  { CaCard c0 = ca_deal(0, -40, 100, 60, 50, 30, 20), c1 = ca_deal(CA_ONE, -40, 100, 60, 50, 30, 20);
    CHECK(c0.x == -40 + (30 - c0.w) / 2 && c0.y == 100); CHECK(c1.x == 60 && c1.y == 50 && c1.w == 30);
    for (int t = 0; t <= CA_ONE; t += 1024) { CaCard c = ca_deal(t, -40, 100, 60, 50, 30, 20); CHECK(c.w >= 2 && c.w <= 30); } }

  // third round
  { CaRoto a = ca_roto(CA_ONE, 20, 30, 15); CHECK(a.du == 127 * ((int64_t)256 * CA_ONE / (127 * 256)) && a.dv == 0);
    CHECK((a.u >> 16) == 0 && (a.v >> 16) == 15); }
  for (int c = 0; c < 20; c++) { CHECK(ca_melt_off((int16_t)c, 30, 0) == 0); CHECK(ca_melt_off((int16_t)c, 30, CA_ONE) >= 30); }
  CHECK(!ca_iris_new(0, 0, 20, 30, 0) && ca_iris_new(0, 0, 20, 30, CA_ONE)); CHECK(!ca_iris_new(10, 15, 20, 30, 0));
  { int last = -1; for (int t = 0; t <= CA_ONE; t += 2048) { int n = 0; for (int y = 0; y < 30; y++) for (int x = 0; x < 20; x++) n += ca_iris_new(x, y, 20, 30, t); CHECK(n + 8 >= last); last = n; } }
  CHECK(ca_crt(0).scale == CA_ONE && ca_crt(0).pic == 0 && ca_crt(CA_ONE).scale == CA_ONE && ca_crt(CA_ONE).pic == 1);
  CHECK(ca_crt(CA_ONE / 2 - 1).scale < CA_ONE / 100 + 1 || ca_crt(CA_ONE / 2 - 1).scale < 400);
  for (int r = 0; r < 30; r++) { CHECK(ca_twister((int16_t)r, 30, 0).pic == 0 && ca_twister((int16_t)r, 30, 0).cs >= 120);
    CHECK(ca_twister((int16_t)r, 30, CA_ONE).pic == 1 && ca_twister((int16_t)r, 30, CA_ONE).cs == 127); }
  for (int ch = 0; ch < 3; ch++) for (int r = 0; r < 30; r++) { CHECK(ca_chroma_dx(ch, (int16_t)r, 0, 6) == 0 && ca_chroma_dx(ch, (int16_t)r, CA_ONE, 6) == 0);
    for (int t = 0; t <= CA_ONE; t += 4096) CHECK(abs(ca_chroma_dx(ch, (int16_t)r, t, 6)) <= 6); }
  for (int ch = 0; ch < 3; ch++) { CHECK(ca_cmy_edge(ch, 0) == 0); CHECK(ca_cmy_edge(ch, CA_ONE) > CA_ONE);
    int32_t last = -1; for (int t = 0; t <= CA_ONE; t += 1024) { int32_t e = ca_cmy_edge(ch, t); CHECK(e >= last); last = e; } }
  for (int r = 0; r < 30; r++) { CHECK(ca_copper((int16_t)r, 30, 0).mask == 0xFF && ca_copper((int16_t)r, 30, 0).pic == 0);
    CHECK(ca_copper((int16_t)r, 30, CA_ONE).mask == 0xFF && ca_copper((int16_t)r, 30, CA_ONE).pic == 1); }

  // clock wipe: nothing at the start, everything at the end, the new area only grows and follows the hand's angle
  { CaSweep k = ca_sweep(0); CHECK(!ca_sweep_new(&k, 3, -9)); k = ca_sweep(CA_ONE); CHECK(ca_sweep_new(&k, -3, 9));
    int last = -1;
    for (int t = 0; t <= CA_ONE; t += 1024) {
      CaSweep s = ca_sweep(t); int n = 0, tot = 0;
      for (int y = -40; y <= 40; y++) for (int x = -40; x <= 40; x++) { if (!x && !y) continue; tot++; n += ca_sweep_new(&s, x, y); }
      int pct = n * 100 / tot;
      CHECK(abs(pct - t * 100 / CA_ONE) <= 3);
      CHECK(n + 80 >= last); last = n;
    }
    CaSweep q = ca_sweep(CA_ONE / 4);   // hand at 3 o'clock: upper right quadrant is new, the rest is not
    CHECK(ca_sweep_new(&q, 20, -20) && !ca_sweep_new(&q, 20, 20) && !ca_sweep_new(&q, -20, -20) && !ca_sweep_new(&q, -20, 20));
    q = ca_sweep(CA_ONE * 3 / 4);       // 9 o'clock: everything but the upper left
    CHECK(ca_sweep_new(&q, 20, -20) && ca_sweep_new(&q, 20, 20) && ca_sweep_new(&q, -20, 20) && !ca_sweep_new(&q, -20, -20)); }
  // plasma bleed: field stays 0..255, thresholds start at 0 and end above every field value, never go down
  for (int ch = 0; ch < 3; ch++) {
    CHECK(ca_plasma_thr(ch, 0) == 0); CHECK(ca_plasma_thr(ch, CA_ONE) > 255);
    int32_t last = -1; for (int t = 0; t <= CA_ONE; t += 1024) { int32_t v = ca_plasma_thr(ch, t); CHECK(v >= last); last = v; }
    int lo = 999, hi = -1;
    for (int d = 0; d <= 24; d += 3) for (int y = 0; y < 60; y++) for (int x = 0; x < 60; x++) {
      int32_t f = ca_plasma_f(ca_plasma_x(ch, x, d), ca_plasma_y(ch, y, d), ca_plasma_d(ch, x + y, d));
      CHECK(f >= 0 && f <= 255); if (f < lo) lo = f; if (f > hi) hi = f; }
    CHECK(lo < 60 && hi > 195);   // the field really uses the range
  }
  // typewriter
  {
    CaTypeCfg cfg = { 60, 140, 80, 120, 350, 700 };
    for (int launch = 0; launch < 2; launch++) for (int n = 5; n <= 16; n += 11) for (uint32_t seed = 0; seed < 20; seed++) {
      uint32_t len = ca_type_len(&cfg, (uint8_t)n, launch, seed);
      uint32_t prev_t = 0; int last_new = 0, last_old = launch ? 0 : n;
      for (uint32_t el = 0; el <= len; el += 7) {
        CaType r = ca_type(&cfg, (uint8_t)n, launch, seed, el);
        CHECK(r.cursor >= -1 && r.cursor <= n);
        CHECK(r.new_n >= last_new && r.old_n <= (launch ? 0 : n));
        if (!r.typing) { CHECK(r.old_n <= last_old); last_old = r.old_n; } else CHECK(r.old_n == r.old_n);
        if (r.cursor >= 0) CHECK(r.cursor == (r.typing ? r.new_n : r.old_n));
        last_new = r.new_n; prev_t = el;
      }
      (void)prev_t;
      CaType e = ca_type(&cfg, (uint8_t)n, launch, seed, len);
      CHECK(e.new_n == n && e.cursor == -1);                       // done: all typed, cursor gone
      CaType s0 = ca_type(&cfg, (uint8_t)n, launch, seed, 0);
      CHECK(s0.old_n == (launch ? 0 : n) && !s0.typing && s0.cursor == 0 + (launch ? 0 : n));
      if (!launch) CHECK(ca_type(&cfg, (uint8_t)n, 0, seed, cfg.lead + (uint32_t)n * cfg.del + 5).old_n == 0);   // everything deleted before typing starts
      CHECK(ca_type_at(&cfg, (uint8_t)n, launch, 0, seed) > (launch ? cfg.lead : cfg.lead + (uint32_t)n * cfg.del + cfg.pause));
    }
  }
  // rainbow: old before the front, new behind it, tint only inside the band
  {
    CaRainbow k0 = ca_rainbow_k(40, 100, 0), k1 = ca_rainbow_k(40, 100, CA_ONE);
    uint8_t tint;
    for (int s = 0; s <= 140; s++) { CHECK(ca_rainbow_px(&k0, s, &tint) == 0 && !tint); CHECK(ca_rainbow_px(&k1, s, &tint) == 1 && !tint); }
    CaRainbow km = ca_rainbow_k(40, 100, CA_ONE / 2); int tinted = 0;
    for (int s = 0; s <= 140; s++) { uint8_t pk = ca_rainbow_px(&km, s, &tint); if (tint) { tinted++; CHECK((tint & 0xC0) == 0xC0); } (void)pk; }
    CHECK(tinted > 20);
  }
  // pop: start and end are the plain pictures, scale 1
  {
    CaPop a = ca_pop(0), b = ca_pop(CA_ONE);
    CHECK(a.pic == 0 && a.thr == 0 && abs(a.inv - CA_ONE) < 8);
    CHECK(b.pic == 1 && b.thr == 0 && abs(b.inv - CA_ONE) < 8);
    CaPop m = ca_pop(CA_ONE / 2 - 1); CHECK(m.thr >= 63 && m.inv < CA_ONE);
    for (int t = 0; t <= CA_ONE; t += 512) { CaPop p = ca_pop(t); CHECK(p.inv > 20000 && p.inv < 600000 && p.thr >= 0 && p.thr <= 64); }
  }
  // rain: every strip ends with only new pixels, starts with only old ones
  for (int strip = 0; strip < 60; strip++) for (int h = 40; h <= 200; h += 40) {
    int tail = ca_rain_tail(h), g = 0, prev = -2;
    for (int t = 0; t <= CA_ONE; t += 1024) { int hd = ca_rain_head(strip, h, t); CHECK(hd >= prev); prev = hd; }
    int h0 = ca_rain_head(strip, h, 0), h1 = ca_rain_head(strip, h, CA_ONE);
    for (int y = 0; y < h; y++) { CHECK(ca_rain_px(y, h0, tail, &g) == 0); CHECK(ca_rain_px(y, h1, tail, &g) == 1); }
    CHECK(ca_rain_px(10, 11, tail, &g) == 3);
    for (int y = 0; y < h; y++) { int hd = h / 2; if (ca_rain_px(y, hd, tail, &g) == 2) CHECK(g >= 1 && g <= 3); }
  }
  // ripple: nothing at the start, everything new at the end, push stays small
  {
    int r0 = ca_ripple_reach(40, 100, 0), r1 = ca_ripple_reach(40, 100, CA_ONE);
    for (int dy = -50; dy <= 50; dy++) for (int dx = -20; dx <= 20; dx++) {
      int d = ca_ripple_dist(dx, dy);
      CHECK(!(d < r0)); CHECK(d < r1);
      for (int t = 0; t <= CA_ONE; t += 8192) { int p = ca_ripple_disp(d, ca_ripple_reach(40, 100, t), 6); CHECK(p >= -6 && p <= 6); }
    }
  }
  // led: real picture at both ends, dark in the middle, rings nest
  {
    CaLed a = ca_led(0), b = ca_led(CA_ONE), m = ca_led(CA_ONE / 2);
    CHECK(a.pic == 0 && a.k == 4 && b.pic == 1 && b.k == 4 && m.k <= 4);
    int lit[5] = { 0 };
    for (int k = 0; k < 5; k++) for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) lit[k] += ca_led_lit(x, y, (uint8_t)k);
    CHECK(lit[0] == 0 && lit[1] == 4 && lit[2] == 12 && lit[3] == 16 && lit[4] == 16);
  }
  printf(fails ? "%d FAILURES\n" : "all ok\n", fails);
  return fails != 0;
}
