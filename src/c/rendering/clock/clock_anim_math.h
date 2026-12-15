#pragma once

// Pure integer maths shared by all clock animations (no Pebble types, so it also compiles and is tested on a
// host machine, see tests/c/clock_anim_math_test.c). Everything is fixed point: progress/phase values are Q16
// (0..65536 = 0..100 %), wheel positions are Q8 digit units.
//
// Pebble CPUs have no FPU worth using and every frame is a full redraw, so the animations are built from a few
// cheap ideas instead of per-pixel effects:
//  * a "wheel" (odometer drum): a digit position that moves continuously through the symbols of its drum,
//  * easing curves (cubic out, back out with overshoot, quintic out) turning time into wheel/phase progress,
//  * per-row source mappings (flip card, slide, wobble, glitch) used to copy rows of two cached pictures of the
//    digit into the frame buffer -- a vertical squash is just "which source row feeds this row".

#include <stdint.h>
#include <stdbool.h>

#define CA_ONE 65536

static inline int32_t ca_clamp_q16(int32_t t) { return t < 0 ? 0 : (t > CA_ONE ? CA_ONE : t); }

// (n << 16) / d for n < d, without a 64-bit divide (libgcc's __udivmoddi4 costs ~1 KB of code). n below 65536
// (ms, always) fits the shifted value in 32 bits; the fallback only keeps absurd durations from overflowing.
static inline int32_t ca_div_q16(uint32_t n, uint32_t d) {
  if (n < 65536u) return (int32_t)((n << 16) / d);
  return (int32_t)(((n >> 8) << 16) / (d >> 8 ? d >> 8 : 1u));
}

// Four digits equal? (libc's memcmp is a 92 byte function the linker would otherwise pull in for this.)
static inline bool ca_same4(const uint8_t *a, const uint8_t *b) {
  return a[0] == b[0] && a[1] == b[1] && a[2] == b[2] && a[3] == b[3];
}

// a * 65536 / d for |a| <= 65536 and d > 0 (sign kept), in 32-bit arithmetic: the numerator is shifted by 15 and the
// denominator halved, so nothing needs libgcc's 64-bit divide. Used for "how far into a window is phase".
static inline int32_t ca_ratio_q16(int32_t a, int32_t d) {
  bool neg = a < 0;
  uint32_t u = neg ? (uint32_t)(-a) : (uint32_t)a;
  if (u > 65536u) u = 65536u;
  uint32_t half = (uint32_t)d >> 1;
  if (half == 0) half = 1;
  int32_t q = (int32_t)((u << 15) / half);
  return neg ? -q : q;
}

// Time -> progress of one element that starts `delay_ms` after the animation and then runs `dur_ms`.
static inline int32_t ca_local(uint32_t elapsed_ms, uint32_t delay_ms, uint32_t dur_ms) {
  if (elapsed_ms <= delay_ms) return 0;
  if (dur_ms == 0) return CA_ONE;
  uint32_t e = elapsed_ms - delay_ms;
  if (e >= dur_ms) return CA_ONE;
  return ca_div_q16(e, dur_ms);
}

// ---- easing (input and output Q16) -----------------------------------------------------------------------------
static inline int32_t ca_ease_out_cubic(int32_t t) {
  int64_t u = CA_ONE - ca_clamp_q16(t);
  int64_t u3 = (((u * u) >> 16) * u) >> 16;
  return (int32_t)(CA_ONE - u3);
}
static inline int32_t ca_ease_out_quint(int32_t t) {
  int64_t u = CA_ONE - ca_clamp_q16(t);
  int64_t u2 = (u * u) >> 16, u4 = (u2 * u2) >> 16, u5 = (u4 * u) >> 16;
  return (int32_t)(CA_ONE - u5);
}
static inline int32_t ca_ease_in_out(int32_t t) {   // smoothstep
  int64_t x = ca_clamp_q16(t);
  int64_t x2 = (x * x) >> 16;
  return (int32_t)((x2 * (3 * (int64_t)CA_ONE - 2 * x)) >> 16);
}
// Overshoots to ~110 % and settles back (the "slot machine" stop).
static inline int32_t ca_ease_out_back(int32_t t) {
  const int64_t c1 = 111514;            // 1.70158
  const int64_t c3 = c1 + CA_ONE;
  int64_t x = (int64_t)ca_clamp_q16(t) - CA_ONE;
  int64_t x2 = (x * x) >> 16;
  int64_t x3 = (x2 * x) >> 16;
  return (int32_t)(CA_ONE + ((c3 * x3) >> 16) + ((c1 * x2) >> 16));
}

static inline uint32_t ca_hash32(uint32_t x) {
  x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16;
  return x;
}

// Sine for the wobble: one period in 64 steps, amplitude +-127.
static const int8_t CA_SIN64[64] = {
  0, 12, 24, 36, 48, 59, 70, 80, 90, 98, 106, 112, 117, 121, 124, 126,
  127, 126, 124, 121, 117, 112, 106, 98, 90, 80, 70, 59, 48, 36, 24, 12,
  0, -12, -24, -36, -48, -59, -70, -80, -90, -98, -106, -112, -117, -121, -124, -126,
  -127, -126, -124, -121, -117, -112, -106, -98, -90, -80, -70, -59, -48, -36, -24, -12
};
static inline int32_t ca_sin64(int32_t i) { return CA_SIN64[i & 63]; }

// ---- clock digits ------------------------------------------------------------------------------------------------
// The four digits of HH:MM as the layouts show them: [0] hour tens, [1] hour ones, [2] minute tens, [3] minute ones.
// 12 hour style shows 12 (not 0) after midnight.
static inline void ca_digits(int hour24, int minute, bool style24h, uint8_t out[4]) {
  int h = hour24;
  if (!style24h) { h %= 12; if (h == 0) h = 12; }
  out[0] = (uint8_t)(h / 10); out[1] = (uint8_t)(h % 10);
  out[2] = (uint8_t)(minute / 10); out[3] = (uint8_t)(minute % 10);
}
// Number of symbols on the drum of digit `idx` (the hour tens drum only has the values that can occur).
static inline uint8_t ca_digit_base(uint8_t idx, bool style24h) {
  switch (idx) { case 0: return style24h ? 3 : 2; case 2: return 6; default: return 10; }
}

// ---- wheel (odometer drum) ---------------------------------------------------------------------------------------
typedef struct { uint8_t a, b; uint8_t frac; } CaWheel;   // symbol shown, the one scrolling in after it, 0..255 scrolled

// `eased` is the Q16 eased progress (may exceed 1 for an overshoot). The drum travels from `from` up to `to` (always
// upwards, like an odometer); `spin_if_equal` makes an unchanged digit do one full lap (start-up flourish), `extra_laps`
// adds whole laps (slot machine).
static inline CaWheel ca_wheel(uint8_t from, uint8_t to, uint8_t base, uint8_t extra_laps, bool spin_if_equal, int32_t eased) {
  CaWheel w;
  int32_t travel = ((int32_t)to - (int32_t)from + base) % base;
  if (travel == 0 && spin_if_equal) travel = base;
  if (travel > 0) travel += (int32_t)extra_laps * base;
  int32_t pos = (int32_t)from * 256 + ((travel * eased) >> 8);   // 32-bit: travel is at most a few dozen, eased about 65536
  int32_t lap = (int32_t)base * 256;
  pos %= lap; if (pos < 0) pos += lap;
  w.a = (uint8_t)((pos >> 8) % base);
  w.frac = (uint8_t)(pos & 255);
  w.b = (uint8_t)((w.a + 1) % base);
  return w;
}

// ---- symbol sequences (flip board / scramble) --------------------------------------------------------------------
// A cell goes from `from` to `to` through `steps` intermediate random symbols of the same class (digit, upper
// case letter or other), one every `step_ms`.
static inline char ca_random_like(char target, uint32_t seed) {
  uint32_t r = ca_hash32(seed);
  if (target >= '0' && target <= '9') return (char)('0' + r % 10);
  if (target >= 'A' && target <= 'Z') return (char)('A' + r % 26);
  if (target >= 'a' && target <= 'z') return (char)('a' + r % 26);
  return target;
}
static inline char ca_next_like(char c) {
  if (c >= '0' && c <= '9') return (char)('0' + (c - '0' + 1) % 10);
  if (c >= 'A' && c <= 'Z') return (char)('A' + (c - 'A' + 1) % 26);
  if (c >= 'a' && c <= 'z') return (char)('a' + (c - 'a' + 1) % 26);
  return c;
}
typedef struct { char a, b; int32_t phase; bool done; } CaSeq;
// `t_ms` = time since this cell started. Step k goes from symbol k to symbol k+1 (symbol 0 = from, symbol steps+1 = to).
static inline CaSeq ca_seq(char from, char to, uint8_t cell, uint8_t steps, uint32_t step_ms, uint32_t t_ms) {
  CaSeq s;
  uint32_t total = (uint32_t)(steps + 1) * step_ms;
  s.done = t_ms >= total;
  if (s.done) { s.a = s.b = to; s.phase = CA_ONE; return s; }
  uint32_t k = t_ms / step_ms;
  s.phase = ca_div_q16(t_ms % step_ms, step_ms);
  char sym_a = k == 0 ? from : ca_random_like(to, (uint32_t)cell * 977u + k * 131u);
  char sym_b = (k + 1 >= (uint32_t)steps + 1) ? to : ca_random_like(to, (uint32_t)cell * 977u + (k + 1) * 131u);
  if (k == 0) sym_a = from;
  if (sym_b == sym_a) sym_b = ca_next_like(sym_b);   // every step must visibly change
  s.a = sym_a; s.b = sym_b;
  return s;
}

// ---- row mappings for cached pictures (h = tile height) ----------------------------------------------------------
// Each returns, for destination row r of the tile, the source picture (0 = old/A, 1 = new/B) and the source row.
typedef struct { uint8_t pic; int16_t row; } CaRow;

// Flip card: first half the old top flap falls (squashes towards the middle line) uncovering the new top half; second
// half the new bottom flap swings down over the old bottom half.
static inline CaRow ca_flip_row(int16_t r, int16_t h, int32_t phase) {
  CaRow o; int32_t mid = h / 2;
  phase = ca_clamp_q16(phase);
  if (phase < CA_ONE / 2) {
    int32_t q = phase * 2;
    int32_t hh = (int32_t)(((int64_t)mid * (CA_ONE - q)) >> 16);   // height of the falling old top flap
    if (r >= mid) { o.pic = 0; o.row = r; }
    else if (r >= mid - hh && hh > 0) { o.pic = 0; o.row = (int16_t)(((int32_t)(r - (mid - hh)) * mid) / hh); if (o.row >= mid) o.row = (int16_t)(mid - 1); }
    else { o.pic = 1; o.row = r; }
  } else {
    int32_t q = (phase - CA_ONE / 2) * 2;
    int32_t hh = (int32_t)(((int64_t)(h - mid) * q) >> 16);         // height of the new bottom flap
    if (r < mid) { o.pic = 1; o.row = r; }
    else if (r < mid + hh && hh > 0) { o.pic = 1; o.row = (int16_t)(mid + ((int32_t)(r - mid) * (h - mid)) / hh); if (o.row >= h) o.row = (int16_t)(h - 1); }
    else { o.pic = 0; o.row = r; }
  }
  return o;
}

// Slide up (odometer drum): the old picture scrolls out at the top, the new one follows from below.
static inline CaRow ca_slide_row(int16_t r, int16_t h, int32_t phase) {
  CaRow o;
  int32_t off = (int32_t)(((int64_t)ca_clamp_q16(phase) * h) >> 16);
  int32_t s = r + off;
  if (s < h) { o.pic = 0; o.row = (int16_t)s; } else { o.pic = 1; o.row = (int16_t)(s - h); }
  return o;
}

// Wobble in (start-up): the new picture rises from below while its rows swing sideways by a sine whose amplitude
// dies out. Returns the source row in picture B (or -1: not covered yet, show the old/background) and a pixel shift.
typedef struct { int16_t row; int16_t dx; } CaWobble;
static inline CaWobble ca_wobble_in(int16_t r, int16_t h, int32_t phase, uint32_t tick, int16_t amp_px) {
  CaWobble o;
  int32_t e = ca_ease_out_cubic(phase);
  int32_t rise = (int32_t)(((int64_t)h * (CA_ONE - e)) >> 16);
  int32_t s = r + rise;
  o.row = s < h ? (int16_t)s : (int16_t)-1;
  int32_t inv = CA_ONE - e;
  int32_t amp = (int32_t)(((int64_t)amp_px * ((((int64_t)inv * inv) >> 16))) >> 16);
  o.dx = (int16_t)((amp * ca_sin64((int32_t)(r * 4) + (int32_t)tick)) >> 7);
  return o;
}
// Glitch swap (time change): rows in 3 px bands switch from old to new at random moments while the bands jitter
// sideways; shifts are zero at both ends.
typedef struct { uint8_t pic; int16_t dx; } CaGlitch;
static inline CaGlitch ca_glitch_row(int16_t r, int32_t phase, uint32_t tick, int16_t amp_px) {
  CaGlitch o;
  uint32_t band = (uint32_t)r / 3u;
  uint32_t when = ca_hash32(band * 2654435761u) & 1023u;           // 0..1023: the moment this band switches
  o.pic = (uint32_t)(ca_clamp_q16(phase) >> 6) > when ? 1 : 0;
  int32_t k = (int32_t)(((int64_t)4 * ca_clamp_q16(phase) * (CA_ONE - ca_clamp_q16(phase))) >> 16);   // 0..1..0
  int32_t j = (int32_t)(ca_hash32(band * 40503u + (tick >> 1) * 7919u) & 31u) - 16;
  o.dx = (int16_t)(((int64_t)j * amp_px * k) >> 20);                 // j/16 * amp * k
  return o;
}

// ---- more effects (deal, RGB split, dither, mosaic, zipper, bounce) -------------------------------------------------
// Easing that bounces like a dropped ball: 0 -> 1 with three decaying bounces.
static inline int32_t ca_ease_out_bounce(int32_t t) {
  // Q16 constants (7.5625, 1/2.75, 2/2.75, 1.5/2.75, 2.5/2.75, 2.25/2.75, 2.625/2.75, .75, .9375, .984375): integers on
  // purpose, a double literal here drags in the soft-float library (~1 KB).
  const int64_t n1 = 495616;
  int64_t x = ca_clamp_q16(t), k;
  if (x < 23831) return (int32_t)((n1 * x >> 16) * x >> 16);
  if (x < 47662) { k = x - 35746; return (int32_t)(((n1 * k >> 16) * k >> 16) + 49152); }
  if (x < 59578) { k = x - 53620; return (int32_t)(((n1 * k >> 16) * k >> 16) + 61440); }
  k = x - 62557;
  return (int32_t)(((n1 * k >> 16) * k >> 16) + 64512);
}

// 8x8 Bayer ordered-dither value (0..63) for pixel (x, y): a permutation of 0..63 over every 8x8 block.
static inline uint8_t ca_bayer8(int x, int y) {
  int xx = x ^ y;
  return (uint8_t)(((xx & 1) << 5) | ((y & 1) << 4) | ((xx & 2) << 2) | ((y & 2) << 1) | ((xx & 4) >> 1) | ((y & 4) >> 2));
}

// Dither wipe: pixel (column col of width w) shows the NEW picture when this is true. phase Q16. The wipe sweeps left to
// right (the right edge lags by 32 of the 64 dither levels).
static inline bool ca_dither_new(int x, int y, int col, int w, int32_t phase) {
  int32_t p96 = (int32_t)(((int64_t)ca_clamp_q16(phase) * 96) >> 16);
  int32_t lag = w > 0 ? (col * 32) / w : 0;
  return (int32_t)ca_bayer8(x, y) < p96 - lag;
}

// Mosaic: block exponent (0..4: 1..16 px blocks) and which picture (0 old, 1 new) at `phase`: the old picture
// gets blockier, then the new one sharpens up again.
typedef struct { uint8_t pic; uint8_t exp; } CaMosaic;
static inline CaMosaic ca_mosaic(int32_t phase) {
  CaMosaic m; int32_t p = ca_clamp_q16(phase);
  if (p >= CA_ONE) { m.pic = 1; m.exp = 0; return m; }
  int32_t step = (int32_t)(((int64_t)p * 10) >> 16);   // 0..9
  if (step < 5) { m.pic = 0; m.exp = (uint8_t)step; } else { m.pic = 1; m.exp = (uint8_t)(9 - step); }
  return m;
}

// Zipper: even rows of the new picture slide in from the left, odd rows from the right. Returns the pixel shift of
// the new picture's row r (it is at its place when 0); rows start a little apart.
static inline int16_t ca_zipper_shift(int16_t r, int16_t w, int32_t phase) {
  int32_t start = (int32_t)((r % 6) * (CA_ONE / 24));
  int32_t local = ca_clamp_q16(ca_ratio_q16(ca_clamp_q16(phase) - start, CA_ONE - 5 * (CA_ONE / 24)));
  int32_t e = ca_ease_out_cubic(local);
  int32_t d = (int32_t)(((int64_t)w * (CA_ONE - e)) >> 16);
  return (int16_t)((r & 1) ? d : -d);
}

// RGB split: the three colour channels of a tile change from the old to the new picture one after another and are
// displaced against each other (red left, blue right, green up/down) while they do, so the digit smears into
// colour fringes and converges. ch 0 = red, 1 = green, 2 = blue. Shifts are 0 at both ends.
typedef struct { uint8_t pic; int16_t dx, dy; } CaChan;
static inline CaChan ca_rgb_chan(int ch, int32_t phase, int16_t amp_px) {
  CaChan o;
  int32_t start = ch * (CA_ONE * 18 / 100), window = CA_ONE * 64 / 100;
  int32_t q = ca_ratio_q16(ca_clamp_q16(phase) - start, window);
  q = ca_clamp_q16(q);
  o.pic = q >= CA_ONE / 2 ? 1 : 0;
  int32_t k = (int32_t)(((int64_t)4 * q * (CA_ONE - q)) >> 16);   // 0..1..0
  int32_t s = (int32_t)(((int64_t)amp_px * k) >> 16);
  o.dx = (int16_t)(ch == 0 ? -s : (ch == 2 ? s : 0));
  o.dy = (int16_t)(ch == 1 ? s / 2 : 0);
  return o;
}

// Card deal: the card flies from (x0, y0) to its place (x1, y1) with ease-out, bulging along an arc, and turns like a
// thrown card (its width is squeezed by |cos| of one full turn). Returns position of the card's left/top and its width.
typedef struct { int16_t x, y, w; } CaCard;
static inline CaCard ca_deal(int32_t phase, int16_t x0, int16_t y0, int16_t x1, int16_t y1, int16_t w, int16_t arc_px) {
  CaCard c;
  int32_t e = ca_ease_out_cubic(phase);
  int32_t p = ca_clamp_q16(phase);
  int32_t bulge = (int32_t)(((int64_t)ca_sin64((p >> 11)) * arc_px) >> 7);   // half sine over the flight, 0 at both ends
  // half period of CA_SIN64 is 32 steps: p>>11 = 0..32
  c.x = (int16_t)(x0 + (int16_t)(((int64_t)(x1 - x0) * e) >> 16));
  c.y = (int16_t)(y0 + (int16_t)(((int64_t)(y1 - y0) * e) >> 16) - bulge);
  int32_t ang = (int32_t)(((int64_t)e * 64) >> 16);                       // one full turn
  int32_t cs = ca_sin64(ang + 16); if (cs < 0) cs = -cs;                   // |cos|, 0..127
  int32_t ww = (int32_t)w * cs / 127;
  int32_t minw = w / 6 < 2 ? 2 : w / 6;
  if (ww < minw) ww = minw;
  if (p >= CA_ONE) ww = w;
  c.w = (int16_t)ww;
  c.x = (int16_t)(c.x + (w - c.w) / 2);
  return c;
}

// ---- third round: rotozoom, melt, iris, CRT, twister (plain) and chroma wave, colour wipes, copper bars (RGB) -------

// Rotozoomer (the classic): the new picture spins and zooms in. Returns the source position (Q16 pixels) of the
// tile pixel (x=0, row r) and the step per pixel. Pixels that map outside the picture keep the old picture.
typedef struct { int32_t u, v, du, dv; } CaRoto;
static inline CaRoto ca_roto(int32_t phase, int16_t w, int16_t h, int16_t r) {
  CaRoto o;
  int32_t e = ca_ease_out_cubic(phase);
  int32_t z = 40 + (int32_t)(((int64_t)216 * e) >> 16);                 // zoom, Q8: 0.16x .. 1x
  int32_t ang = (int32_t)(((int64_t)(CA_ONE - e) * 96) >> 16);          // 1.5 turns that unwind to 0
  int32_t s = ca_sin64(ang), c = ca_sin64(ang + 16);                    // sin, cos (-127..127)
  int64_t K = 16777216 / (127 * z);      /* 256 * CA_ONE */             // 1/zoom with the /127 folded in, Q16
  int32_t cx = w / 2, cy = h / 2, dy = r - cy, dx0 = -cx;
  o.du = (int32_t)(c * K);
  o.dv = (int32_t)(-s * K);
  o.u = (cx << 16) + (int32_t)(((int64_t)(dx0 * c + dy * s) * K));
  o.v = (cy << 16) + (int32_t)(((int64_t)(-dx0 * s + dy * c) * K));
  return o;
}

// Screen melt (Doom): the old picture's columns slide down at different moments, the new picture is under them.
// Returns how many rows column `col` has dropped (>= h: gone).
static inline int16_t ca_melt_off(int16_t col, int16_t h, int32_t phase) {
  int32_t delay = (int32_t)((ca_hash32((uint32_t)col * 2246822519u + 7u) & 0xFFFFu) * 40 / 100);   // 0..0.4
  int32_t local = ca_ratio_q16(ca_clamp_q16(phase) - delay, CA_ONE - CA_ONE * 40 / 100);
  local = ca_clamp_q16(local);
  int32_t q = (int32_t)(((int64_t)local * local) >> 16);                 // accelerates like falling
  return (int16_t)(((int64_t)q * (h + h / 8)) >> 16);
}

// Iris: a circle opens from the centre (dithered edge) and shows the new picture. true = pixel shows the new picture.
static inline bool ca_iris_new(int x, int y, int w, int h, int32_t phase) {
  int32_t dx = x - w / 2, dy = y - h / 2;
  int32_t maxr2 = (w / 2) * (w / 2) + (h / 2) * (h / 2) + 1;
  int32_t e = ca_ease_in_out(phase);
  // radius^2 grows linearly with the eased phase (area grows evenly), plus margin for the dither band
  int32_t band = maxr2 / 24 + 1;
  int32_t r2 = (int32_t)(((int64_t)(maxr2 + 2 * band) * e) >> 16);
  return dx * dx + dy * dy + (ca_bayer8(x, y) - 32) * band / 16 <= r2 - band;
}

// CRT switch-off/on: the old picture is squashed to a bright line, then the new one grows from it.
// Returns the vertical scale (Q16, 1 = full height) and which picture (0 old, 1 new).
typedef struct { int32_t scale; uint8_t pic; } CaCrt;
static inline CaCrt ca_crt(int32_t phase) {
  CaCrt o; int32_t p = ca_clamp_q16(phase);
  if (p < CA_ONE / 2) { o.pic = 0; int32_t u = p * 2; o.scale = CA_ONE - (int32_t)(((int64_t)u * u) >> 16); }
  else { o.pic = 1; int32_t u = (p - CA_ONE / 2) * 2; o.scale = ca_ease_out_cubic(u); }
  if (p >= CA_ONE) o.scale = CA_ONE;
  return o;
}

// Twister: the picture is a ribbon twisting about the vertical axis, the angle varies with the row; where the back
// shows, it is the new picture. Returns per row: column scale |cos| (0..127) and picture; angle advances with phase.
typedef struct { uint8_t cs; uint8_t pic; } CaTwist;
static inline CaTwist ca_twister(int16_t r, int16_t h, int32_t phase) {
  CaTwist o;
  int32_t turn = (int32_t)(((int64_t)ca_clamp_q16(phase) * 32) >> 16);          // half a turn over the whole run (32/64)
  int32_t twist = (int32_t)(r * 24 / (h > 0 ? h : 1));                           // up to 3/8 turn along the tile
  // fade the row twist out at both ends so that the picture is flat at phase 0 and 1
  int32_t p = ca_clamp_q16(phase);
  int32_t k = (int32_t)(((int64_t)4 * p * (CA_ONE - p)) >> 16);
  int32_t ang = turn + (int32_t)(((int64_t)twist * k) >> 16) ;
  int32_t c = ca_sin64(ang + 16);                    // cos
  o.pic = (turn >= 32) ? 1 : (c < 0 ? 1 : 0);
  if (c < 0) c = -c;
  if (p >= CA_ONE) { o.cs = 127; o.pic = 1; return o; }
  o.cs = (uint8_t)(c < 6 ? 6 : c);
  return o;
}

// Chroma wave: each colour channel gets its own sine ripple (a horizontal shift per row), peaking mid-run, and swaps
// old to new at its own moment. Returns the channel's shift for row r.
static inline int16_t ca_chroma_dx(int ch, int16_t r, int32_t phase, int16_t amp) {
  int32_t p = ca_clamp_q16(phase);
  int32_t k = (int32_t)(((int64_t)4 * p * (CA_ONE - p)) >> 16);
  int32_t sn = ca_sin64(r * (3 + ch) + ch * 21 + (int32_t)((int64_t)p * 40 >> 16));
  return (int16_t)(((int64_t)sn * amp * k) >> 23);
}

// Colour wipes: red wipes in from the left, green from the top, blue from the right, each with its own timing, so
// the edges pass through the secondary colours. Returns the channel's wipe position e (Q16); > CA_ONE = finished.
// Channel ch shows the NEW picture at (x, y) when: ch0 x*65536 < e*w, ch1 y*65536 < e*h, ch2 (w-1-x)*65536 < e*w.
static inline int32_t ca_cmy_edge(int ch, int32_t phase) {
  int32_t start = ch * (CA_ONE * 15 / 100), win = CA_ONE * 70 / 100;
  int32_t q = ca_clamp_q16(ca_ratio_q16(ca_clamp_q16(phase) - start, win));
  if (q >= CA_ONE) return CA_ONE + 1;
  return ca_ease_in_out(q);
}

// Copper bars: coloured bars (channel masks 0b11RRGGBB bits) sweep down the digit while it changes from the old to
// the new picture along a moving line. Returns the mask for row r (0xFF = untouched) and which picture.
typedef struct { uint8_t mask; uint8_t pic; } CaCopper;
static inline CaCopper ca_copper(int16_t r, int16_t h, int32_t phase) {
  static const uint8_t MASKS[6] = { 0xF0, 0xCC, 0xC3, 0xFC, 0xCF, 0xF3 };   // R, G, B, RG, GB, RB
  CaCopper o; int32_t p = ca_clamp_q16(phase);
  int32_t pos = (r * CA_ONE) / (h ? h : 1);                // row position 0..1
  int32_t sweep = (int32_t)(((int64_t)p * (CA_ONE + CA_ONE / 2)) >> 16) - CA_ONE / 4;   // -0.25 .. 1.25
  o.pic = pos < sweep ? 1 : 0;
  int32_t k = (int32_t)(((int64_t)4 * p * (CA_ONE - p)) >> 16);
  int32_t band = (r / 3 + (int32_t)(((int64_t)p * 30) >> 16)) % 6;
  o.mask = (k < CA_ONE / 10 || p >= CA_ONE) ? 0xFF : MASKS[band];
  return o;
}

// ---- Clock wipe ----------------------------------------------------------------------------------------------------
// A clock hand sweeps clockwise from 12 o'clock around the centre of the picture; everything it has passed shows the
// new picture. Per frame the hand's direction is looked up once (interpolated in the 64 step sine table); per pixel
// it is one multiply-add and two compares, no division and no angle maths.
// kind: 0 = nothing new yet, 1 = everything new, 2 = hand in the first half turn, 3 = in the second.
typedef struct { int32_t a, b; uint8_t kind; } CaSweep;
static inline CaSweep ca_sweep(int32_t phase) {
  CaSweep o; o.a = 0; o.b = 0; o.kind = 0;
  int32_t p = ca_clamp_q16(phase);
  if (p <= 0) return o;
  if (p >= CA_ONE) { o.kind = 1; return o; }
  int32_t pos = p * 64, i = pos >> 16, f = pos & 0xFFFF;
  int32_t s0 = CA_SIN64[i & 63], s1 = CA_SIN64[(i + 1) & 63];
  int32_t c0 = CA_SIN64[(i + 16) & 63], c1 = CA_SIN64[(i + 17) & 63];
  int32_t s = s0 + (((s1 - s0) * f) >> 16), c = c0 + (((c1 - c0) * f) >> 16);
  o.a = -c; o.b = -s;                       // cross product of (dx, dy) with the hand's direction (sin, -cos)
  o.kind = p < CA_ONE / 2 ? 2 : 3;
  return o;
}
// True when the pixel (dx, dy) from the centre (y grows downwards) has been passed by the hand.
static inline bool ca_sweep_new(const CaSweep *k, int dx, int dy) {
  if (k->kind <= 1) return k->kind == 1;
  int32_t x = k->a * dx + k->b * dy;
  return k->kind == 2 ? (dx >= 0 && x >= 0) : !(dx <= 0 && x <= 0);
}

// ---- Plasma bleed --------------------------------------------------------------------------------------------------
// The demoscene plasma: a field of summed sines. Every colour channel has its own field (different frequencies and
// phase) that drifts while the effect runs. A pixel's channel switches from the old to the new picture where its
// field is below that channel's threshold, and the thresholds rise one channel after another, so colour fringes grow
// in organic blobs and the digit "bleeds" into the new one. Per pixel: three table reads and a compare per channel;
// the x and y terms are looked up once per column and per row.
static const uint8_t CA_PL_K[3][3] = { { 2, 3, 1 }, { 3, 2, 2 }, { 2, 2, 3 } };   // x, y, diagonal frequency per channel
static inline int32_t ca_plasma_drift(int32_t phase) { return (ca_clamp_q16(phase) * 24) >> 16; }
static inline int32_t ca_plasma_x(int ch, int x, int32_t d) { return CA_SIN64[(x * CA_PL_K[ch][0] + ch * 21 + d) & 63]; }
static inline int32_t ca_plasma_y(int ch, int y, int32_t d) { return CA_SIN64[(y * CA_PL_K[ch][1] + ch * 13 - d) & 63]; }
static inline int32_t ca_plasma_d(int ch, int s, int32_t d) { return CA_SIN64[(s * CA_PL_K[ch][2] + ch * 37 + 2 * d) & 63]; }
static inline int32_t ca_plasma_f(int32_t sx, int32_t sy, int32_t sd) { return ((sx + sy + sd + 381) * 86) >> 8; }   // 0..255
// Threshold of a channel: 0 at the start (nothing new), 257 at the end (everything new).
static inline int32_t ca_plasma_thr(int ch, int32_t phase) {
  int32_t q = ca_clamp_q16(ca_ratio_q16(ca_clamp_q16(phase) - ch * (CA_ONE * 15 / 100), CA_ONE * 70 / 100));
  return (ca_ease_in_out(q) * 257) >> 16;
}

// ---- Typewriter ----------------------------------------------------------------------------------------------------
// The clock is `n` characters in a row (the Grid: its 16 cells in reading order, so the cursor wraps from one row to the
// next like a carriage return). The old text is deleted from the end (backspace), the cursor waits a moment, then the
// new text is typed from the start with a random gap before every key (a few keys get a longer "thinking" pause), and
// the cursor blinks for a little while after the last key before it goes away. A launch has nothing to delete.
// No pictures at all: the layout just draws `old_n` characters of the old text or `new_n` of the new one, plus a bar.
typedef struct { uint16_t del, pause, key, jit, lead, tail; } CaTypeCfg;   // ms: per deletion, before typing, base key gap, extra random gap, before the first deletion, cursor blink after the end
// Time at which character i (0-based) is typed.
static inline uint32_t ca_type_at(const CaTypeCfg *c, uint8_t n, bool launch, uint8_t i, uint32_t seed) {
  uint32_t t = c->lead + (launch ? 0u : (uint32_t)n * c->del + c->pause);
  for (uint8_t j = 0; j <= i; j++) {
    uint32_t h = ca_hash32(seed * 131u + (uint32_t)j * 7919u + 3u);
    t += c->key + h % ((uint32_t)c->jit + 1u) + ((h >> 20) % 9u == 0 ? (uint32_t)c->key * 2u : 0u);
  }
  return t;
}
static inline uint32_t ca_type_len(const CaTypeCfg *c, uint8_t n, bool launch, uint32_t seed) {
  return ca_type_at(c, n, launch, (uint8_t)(n - 1), seed) + c->tail;
}
typedef struct {
  uint8_t old_n;    // characters of the OLD text still shown (while !typing)
  uint8_t new_n;    // characters of the NEW text typed so far (while typing)
  bool typing;      // true once the first new character is in
  int8_t cursor;    // insertion point 0..n, -1 = cursor not shown right now (blink off phase, or done)
} CaType;
static inline CaType ca_type(const CaTypeCfg *c, uint8_t n, bool launch, uint32_t seed, uint32_t el) {
  CaType r; r.old_n = launch ? 0 : n; r.new_n = 0; r.typing = false; r.cursor = -1;
  uint32_t last = 0, t = c->lead + (launch ? 0u : (uint32_t)n * c->del + c->pause);
  if (!launch && el >= c->lead) {
    uint32_t k = (el - c->lead) / c->del;
    if (k > n) k = n;
    r.old_n = (uint8_t)(n - k);
    if (k > 0) last = c->lead + k * c->del;
  }
  for (uint8_t j = 0; j < n; j++) {
    uint32_t h = ca_hash32(seed * 131u + (uint32_t)j * 7919u + 3u);
    t += c->key + h % ((uint32_t)c->jit + 1u) + ((h >> 20) % 9u == 0 ? (uint32_t)c->key * 2u : 0u);
    if (t > el) break;
    r.new_n = (uint8_t)(j + 1); r.typing = true; last = t;
  }
  uint32_t end_t = t;   // the time of the last key, when the loop ran through (otherwise still in the future)
  bool done = r.new_n == n;
  if (done && el >= end_t + c->tail) return r;                   // the cursor has gone
  uint32_t since = el - last;
  bool on = since < 140u || ((since / 240u) & 1u) == 0;          // solid while keys are pressed, then blinking
  if (on) r.cursor = (int8_t)(r.typing ? r.new_n : r.old_n);
  return r;
}

// ---- Rainbow flow --------------------------------------------------------------------------------------------------
// A diagonal front sweeps over the tile from the top left. Behind it the new picture, ahead of it the old one; inside
// the front (half the tile's diagonal wide) the lit pixels are recoloured from a 12 colour rainbow that is indexed by the
// pixel's diagonal position and scrolls with time, so the colours seem to diffuse through the digit. Colours are 0b11RRGGBB.
static const uint8_t CA_RAINBOW[12] = { 0xF0, 0xF8, 0xFC, 0xEC, 0xCC, 0xCE, 0xCF, 0xCB, 0xC3, 0xE3, 0xF3, 0xF2 };
typedef struct { int32_t front; int32_t band; int32_t shift; } CaRainbow;
static inline CaRainbow ca_rainbow_k(int w, int h, int32_t phase) {
  CaRainbow k; int32_t span = w + h;
  k.band = span / 2 < 8 ? 8 : span / 2;
  k.front = (int32_t)(((int64_t)(span + k.band) * ca_clamp_q16(phase)) >> 16);
  k.shift = (ca_clamp_q16(phase) * 36) >> 16;
  return k;
}
// Which picture (0 old, 1 new) pixel diagonal position s = x + y shows, and the rainbow colour (0 = none) it is tinted with.
static inline uint8_t ca_rainbow_px(const CaRainbow *k, int s, uint8_t *tint) {
  int32_t rel = k->front - s;
  *tint = 0;
  if (rel <= 0) return 0;
  if (rel >= k->band) return 1;
  *tint = CA_RAINBOW[(uint32_t)((s >> 1) + k->shift) % 12u];
  return rel * 2 > k->band ? 1 : 0;
}

// ---- Pop burst -----------------------------------------------------------------------------------------------------
// The old picture swells up (nearest neighbour scaling about the tile centre, a source step per destination pixel in
// Q16) while an ordered dither eats it away as if it burst; then the new picture pops out of nothing, from 40 % size up
// with an overshoot, while the same dither fills it in. One multiply per pixel and axis, no tables.
typedef struct { int32_t inv; uint8_t pic; int32_t thr; } CaPop;   // inv = 1 / scale (Q16), thr = dither levels (0..64) that are gone
static inline CaPop ca_pop(int32_t phase) {
  CaPop r; int32_t p = ca_clamp_q16(phase), sc;
  if (p < CA_ONE / 2) {
    int32_t q = ca_clamp_q16(p * 2), e = (int32_t)(((int64_t)q * q) >> 16);
    sc = CA_ONE + (int32_t)(((int64_t)e * 59000) >> 16);
    r.pic = 0; r.thr = (q * 64) >> 16;
  } else {
    int32_t q = ca_clamp_q16((p - CA_ONE / 2) * 2);
    sc = 26214 + (int32_t)(((int64_t)39322 * ca_ease_out_back(q)) >> 16);
    r.pic = 1; r.thr = ((CA_ONE - q) * 64) >> 16;
  }
  if (sc < 8192) sc = 8192;
  r.inv = (int32_t)(0x40000000u / (uint32_t)(sc >> 2));
  return r;
}

// ---- Digital rain ----------------------------------------------------------------------------------------------------
// Matrix style: every 3 pixel wide strip has a bright head that falls from the top at its own moment. Above the head
// the new picture is left behind (its lit pixels in a green that fades with the distance to the head), the head itself
// is a pale green two pixel line, below it the old picture waits.
static inline int ca_rain_tail(int h) { return h / 3 < 6 ? 6 : h / 3; }
static inline int ca_rain_head(int strip, int h, int32_t phase) {
  int32_t off = (int32_t)(ca_hash32((uint32_t)strip * 2654435761u + 77u) % 45u) * (CA_ONE / 100);
  int32_t q = ca_clamp_q16(ca_ratio_q16(ca_clamp_q16(phase) - off, CA_ONE * 56 / 100));
  return (int)(((int64_t)(h + ca_rain_tail(h) + 2) * q) >> 16) - 1;
}
// 0 old pixel, 1 new pixel, 2 trail (green level 1..3 in *g), 3 head.
static inline uint8_t ca_rain_px(int y, int head, int tail, int *g) {
  if (y > head) return 0;
  if (y > head - 2) return 3;
  if (y > head - tail) { *g = 3 - ((head - y) * 3) / tail; return 2; }
  return 1;
}

// ---- Water ripple -----------------------------------------------------------------------------------------------------
// A ring spreads from the tile centre. Inside it the new picture, outside the old one, and along the ring (16 px
// wide) the pixels are pushed sideways by a sine that fades towards the ring's edges, like a drop in a pond.
// Distance is the usual cheap octagon approximation, no square root.
#define CA_RIPPLE_BAND 16
static inline int ca_ripple_dist(int dx, int dy) {
  int ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy;
  return ax > ay ? ax + (ay >> 1) : ay + (ax >> 1);
}
static inline int ca_ripple_reach(int w, int h, int32_t phase) {
  int mx = w > h ? w : h, mn = w > h ? h : w;
  int maxd = mx / 2 + mn / 4 + 2;
  return (int)(((int64_t)(maxd + 2 * CA_RIPPLE_BAND) * ca_clamp_q16(phase)) >> 16) - CA_RIPPLE_BAND;
}
// Sideways push (px) of a pixel at distance d from the centre, amp_px at most.
static inline int ca_ripple_disp(int d, int reach, int amp_px) {
  int dd = d - reach, ad = dd < 0 ? -dd : dd;
  if (ad >= CA_RIPPLE_BAND) return 0;
  return (int)((CA_SIN64[((dd * 6) & 63)] * (CA_RIPPLE_BAND - ad) * amp_px) >> 11);
}

// ---- LED dots --------------------------------------------------------------------------------------------------------
// The picture is read as a matrix of 4x4 pixel LEDs (each takes the colour of the pixel at its centre). The old picture
// shrinks to ever smaller dots and goes dark, the new one lights up from small dots to full size and then becomes the
// real picture again. Ring 0 = the 2x2 centre, 1 = the edge pixels, 2 = the corners of an LED.
static const uint8_t CA_LED_RING[16] = { 2, 1, 1, 2,  1, 0, 0, 1,  1, 0, 0, 1,  2, 1, 1, 2 };
typedef struct { uint8_t pic; uint8_t k; } CaLed;   // k rings are lit; 4 = the real picture
static inline CaLed ca_led(int32_t phase) {
  CaLed r; int32_t p = ca_clamp_q16(phase), s;
  if (p < CA_ONE / 2) { r.pic = 0; s = CA_ONE - ca_clamp_q16(p * 2); } else { r.pic = 1; s = ca_clamp_q16((p - CA_ONE / 2) * 2); }
  r.k = s >= CA_ONE * 85 / 100 ? 4 : (s >= CA_ONE * 60 / 100 ? 3 : (s >= CA_ONE * 35 / 100 ? 2 : (s >= CA_ONE * 12 / 100 ? 1 : 0)));
  return r;
}
static inline bool ca_led_lit(int x, int y, uint8_t k) { return CA_LED_RING[((y & 3) << 2) | (x & 3)] < k; }

// ---- Matrix effect (CLOCK_ANIM_GRID_MATRIX) -------------------------------------------------------------------------
// A rain of green glyphs over the whole screen like the film: every 6 px wide column has a head that falls from above
// the screen to below it, followed by a tail of 5x7 katakana-like glyphs that fade from bright to dark green and keep
// changing. Heads are in screen coordinates, so a tile (tile_matrix) and the full screen pass (tile_matrix_overlay)
// line up. Below a column's head is still the old picture, behind it the new one.
#define CA_MX_COL 6
#define CA_MX_ROW 8
#define CA_MX_TAIL 72
static const uint8_t CA_MX_GLYPH[16][7] = {
  {0x1F,0x04,0x1F,0x04,0x0E,0x15,0x04}, {0x04,0x1F,0x04,0x0E,0x15,0x0E,0x04}, {0x1F,0x01,0x02,0x04,0x0A,0x11,0x00},
  {0x0E,0x01,0x01,0x1F,0x05,0x09,0x11}, {0x04,0x04,0x1F,0x04,0x0A,0x11,0x01}, {0x1F,0x11,0x01,0x02,0x04,0x04,0x08},
  {0x0A,0x1F,0x0A,0x0A,0x02,0x04,0x08}, {0x04,0x0E,0x15,0x04,0x04,0x04,0x04}, {0x1E,0x02,0x02,0x1F,0x02,0x02,0x1E},
  {0x11,0x11,0x0A,0x04,0x0A,0x11,0x11}, {0x0E,0x11,0x01,0x06,0x04,0x00,0x04}, {0x1F,0x01,0x05,0x0A,0x04,0x0A,0x10},
  {0x04,0x08,0x1F,0x08,0x0E,0x09,0x06}, {0x02,0x1F,0x02,0x0E,0x12,0x0A,0x04}, {0x1F,0x01,0x01,0x01,0x01,0x01,0x1F},
  {0x04,0x1F,0x15,0x1F,0x04,0x04,0x08} };
static inline int ca_mx_head(int col, int screen_h, int32_t phase) {
  int32_t off = (int32_t)(ca_hash32((uint32_t)col * 2246822519u + 5u) % 38u) * (CA_ONE / 100);
  int32_t q = ca_clamp_q16(ca_ratio_q16(ca_clamp_q16(phase) - off, CA_ONE * 62 / 100));
  return (int)(((int64_t)(screen_h + CA_MX_TAIL + 4) * q) >> 16) - 2;
}
// Is glyph pixel (gx 0..5 inside the column, screen row gy) lit? `bucket` makes the glyphs change over time.
static inline bool ca_mx_glyph_px(int col, int gx, int gy, uint32_t bucket) {
  int py = gy % CA_MX_ROW, row = gy / CA_MX_ROW;
  if (gx > 4 || py > 6) return false;
  uint32_t g = ca_hash32((uint32_t)col * 7919u + (uint32_t)row * 104729u + (bucket + (uint32_t)row) / (1u + (uint32_t)(row % 3))) & 15u;
  return (CA_MX_GLYPH[g][py] >> (4 - gx)) & 1u;
}
// Colour byte d pixels behind the head: pale head, then bright, mid and dark green.
static inline uint8_t ca_mx_color(int d) {
  return d <= 2 ? 0xEF : (d < CA_MX_TAIL / 5 ? 0xCC : (d < CA_MX_TAIL * 3 / 5 ? 0xC8 : 0xC4));
}
