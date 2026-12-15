#include "./tile_anim.h"


#define TILE_MAX_BYTES 14000   // per picture; larger tiles are shown without the effect

typedef struct {
  int16_t w, h;
  uint8_t *pic[2];
  int16_t sym[2];
  bool oom;
} TileCell;

struct TileEngine {
  Layer *layer;
  uint8_t count;
  GRect rect[TILE_MAX_CELLS];
  TileCell cell[TILE_MAX_CELLS];
  TileOps ops;
  void *ctx;
};

bool tile_engine_supported(void) { return true; }

TileEngine *tile_engine_create(Layer *layer, const GRect *rects, uint8_t count, const TileOps *ops, void *ctx) {
  if (!layer || !rects || !ops || count == 0 || count > TILE_MAX_CELLS) return NULL;
  TileEngine *e = (TileEngine *)malloc(sizeof(TileEngine));
  if (!e) return NULL;
  memset(e, 0, sizeof(*e));
  e->layer = layer; e->count = count; e->ops = *ops; e->ctx = ctx;
  for (uint8_t i = 0; i < count; i++) {
    e->rect[i] = rects[i];
    e->cell[i].w = rects[i].size.w; e->cell[i].h = rects[i].size.h;
    e->cell[i].sym[0] = e->cell[i].sym[1] = -1;
    if (e->cell[i].w <= 0 || e->cell[i].h <= 1 || (int32_t)e->cell[i].w * e->cell[i].h > TILE_MAX_BYTES) e->cell[i].oom = true;
  }
  return e;
}

void tile_engine_destroy(TileEngine *e) {
  if (!e) return;
  for (uint8_t i = 0; i < e->count; i++) {
    free(e->cell[i].pic[0]); free(e->cell[i].pic[1]);
  }
  free(e);
}

static bool cell_alloc(TileCell *c) {
  if (c->pic[0] && c->pic[1]) return true;
  size_t n = (size_t)c->w * c->h;
  if (!c->pic[0]) c->pic[0] = (uint8_t *)malloc(n);
  if (!c->pic[1]) c->pic[1] = (uint8_t *)malloc(n);
  if (!c->pic[0] || !c->pic[1]) {
    free(c->pic[0]); free(c->pic[1]);
    c->pic[0] = c->pic[1] = NULL;
    // too little memory right now: this tile is shown without the effect and retried on the next frame
    return false;
  }
  memset(c->pic[0], 0, n); memset(c->pic[1], 0, n);
  return true;
}

// ---- frame buffer access ------------------------------------------------------------------------------------------
// Copies the tile (at screen position `sp`) out of the frame buffer into `pic`.
static void tile_capture(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, uint8_t *pic) {
  for (int16_t r = 0; r < c->h; r++) {
    int16_t y = sp.y + r;
    if (y < fbb.origin.y || y >= fbb.origin.y + fbb.size.h) continue;
    GBitmapDataRowInfo row = gbitmap_get_data_row_info(fb, (uint16_t)y);
    int16_t x0 = sp.x < row.min_x ? row.min_x : sp.x;
    int16_t x1 = sp.x + c->w - 1 > row.max_x ? row.max_x : sp.x + c->w - 1;
    if (x1 < x0) continue;
    memcpy(pic + (size_t)r * c->w + (x0 - sp.x), row.data + x0, (size_t)(x1 - x0 + 1));
  }
}

// Writes row `src` (c->w bytes) into tile row `r`, shifted right by `dx` pixels, clipped to the tile.
static void tile_put_row(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, int16_t r, const uint8_t *src, int16_t dx) {
  int16_t y = sp.y + r;
  if (y < fbb.origin.y || y >= fbb.origin.y + fbb.size.h) return;
  GBitmapDataRowInfo row = gbitmap_get_data_row_info(fb, (uint16_t)y);
  int16_t lo = sp.x + (dx > 0 ? dx : 0);                 // first destination column
  int16_t hi = sp.x + c->w - 1 + (dx < 0 ? dx : 0);      // last destination column
  if (lo < row.min_x) lo = row.min_x;
  if (hi > row.max_x) hi = row.max_x;
  if (hi < lo) return;
  memcpy(row.data + lo, src + (lo - sp.x - dx), (size_t)(hi - lo + 1));
}

// ---- per pixel effects (colour frame buffer: one byte per pixel, 0b11RRGGBB) ----------------------------------------
// Pixels of tile row `r` for destination columns [0, w) are produced by `fn`-like loops below; each loop clips to the
// visible part of the frame buffer row (round screens) and does no more than a few integer operations per pixel.
static inline int16_t clampi(int16_t v, int16_t lo, int16_t hi) { return v < lo ? lo : (v > hi ? hi : v); }

static void tile_row_clip(GBitmap *fb, GRect fbb, GPoint sp, int16_t r, GBitmapDataRowInfo *row, int16_t *c0, int16_t *c1, int16_t w) {
  int16_t y = sp.y + r;
  *c0 = 1; *c1 = 0;
  if (y < fbb.origin.y || y >= fbb.origin.y + fbb.size.h) return;
  *row = gbitmap_get_data_row_info(fb, (uint16_t)y);
  *c0 = row->min_x > sp.x ? (int16_t)(row->min_x - sp.x) : 0;
  *c1 = row->max_x < sp.x + w - 1 ? (int16_t)(row->max_x - sp.x) : (int16_t)(w - 1);
}

// RGB split: every channel takes its pixel from the old or the new picture at its own displacement.
static void tile_rgb(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  int16_t amp = (int16_t)(c->w / 6 < 4 ? 4 : (c->w / 6 > 10 ? 10 : c->w / 6));
  CaChan ch[3];
  for (int i = 0; i < 3; i++) ch[i] = ca_rgb_chan(i, st->phase, amp);
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    const uint8_t *src[3];
    for (int i = 0; i < 3; i++) src[i] = pic[ch[i].pic] + (size_t)clampi((int16_t)(r - ch[i].dy), 0, (int16_t)(c->h - 1)) * c->w;
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) {
      uint8_t pr = src[0][clampi((int16_t)(x - ch[0].dx), 0, (int16_t)(c->w - 1))];
      uint8_t pg = src[1][clampi((int16_t)(x - ch[1].dx), 0, (int16_t)(c->w - 1))];
      uint8_t pb = src[2][clampi((int16_t)(x - ch[2].dx), 0, (int16_t)(c->w - 1))];
      dst[x] = (uint8_t)(0xC0 | (pr & 0x30) | (pg & 0x0C) | (pb & 0x03));
    }
  }
}

static void tile_dither(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    uint8_t *dst = row.data + sp.x;
    const uint8_t *pa = pic[0] + (size_t)r * c->w, *pb = pic[1] + (size_t)r * c->w;
    for (int16_t x = c0; x <= c1; x++) dst[x] = ca_dither_new(sp.x + x, sp.y + r, x, c->w, st->phase) ? pb[x] : pa[x];
  }
}

static void tile_mosaic(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  CaMosaic m = ca_mosaic(st->phase);
  const uint8_t *p = pic[m.pic];
  int16_t bs = (int16_t)(1 << m.exp), half = (int16_t)(bs / 2);
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    int16_t sr = clampi((int16_t)((r & ~(bs - 1)) + half), 0, (int16_t)(c->h - 1));
    const uint8_t *src = p + (size_t)sr * c->w;
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) dst[x] = src[clampi((int16_t)((x & ~(bs - 1)) + half), 0, (int16_t)(c->w - 1))];
  }
}

// A card: the whole new picture squeezed to `cw` pixels wide, left edge at screen (x, y); drawn over the frame buffer.
#define CARD_MAX_W 160
static void tile_card(GBitmap *fb, GRect fbb, const TileCell *c, const uint8_t *pic, int16_t x, int16_t y, int16_t cw) {
  if (cw < 1 || c->w > CARD_MAX_W) return;
  int16_t cmap[CARD_MAX_W];
  for (int16_t i = 0; i < cw; i++) cmap[i] = (int16_t)(((int32_t)i * c->w) / cw);
  for (int16_t r = 0; r < c->h; r++) {
    int16_t yy = y + r;
    if (yy < fbb.origin.y || yy >= fbb.origin.y + fbb.size.h) continue;
    GBitmapDataRowInfo row = gbitmap_get_data_row_info(fb, (uint16_t)yy);
    const uint8_t *src = pic + (size_t)r * c->w;
    for (int16_t i = 0; i < cw; i++) {
      int16_t xx = x + i;
      if (xx < row.min_x || xx > row.max_x) continue;
      row.data[xx] = src[cmap[i]];
    }
  }
}

// ---- third round ----------------------------------------------------------------------------------------------------
static void tile_roto(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    CaRoto ro = ca_roto(st->phase, c->w, c->h, r);
    int32_t u = ro.u + (int32_t)c0 * ro.du, v = ro.v + (int32_t)c0 * ro.dv;
    uint8_t *dst = row.data + sp.x;
    const uint8_t *pa = pic[0] + (size_t)r * c->w;
    for (int16_t x = c0; x <= c1; x++, u += ro.du, v += ro.dv) {
      int32_t ui = u >> 16, vi = v >> 16;
      dst[x] = (ui >= 0 && ui < c->w && vi >= 0 && vi < c->h) ? pic[1][(size_t)vi * c->w + ui] : pa[x];
    }
  }
}

static void tile_melt(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  if (c->w > CARD_MAX_W) return;
  int16_t off[CARD_MAX_W];
  for (int16_t x = 0; x < c->w; x++) off[x] = ca_melt_off(x, c->h, st->phase);
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) dst[x] = r >= off[x] ? pic[0][(size_t)(r - off[x]) * c->w + x] : pic[1][(size_t)r * c->w + x];
  }
}

static void tile_iris(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) dst[x] = pic[ca_iris_new(x, r, c->w, c->h, st->phase) ? 1 : 0][(size_t)r * c->w + x];
  }
}

static void tile_crt(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  CaCrt k = ca_crt(st->phase);
  const uint8_t *p = pic[k.pic];
  uint8_t bg = p[0];
  int16_t cy = c->h / 2;
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    uint8_t *dst = row.data + sp.x;
    int32_t sr = -1;
    if (k.scale > 0) sr = cy + (int32_t)((r - cy) * 65536 / k.scale);
    if (k.scale < CA_ONE / 10 && r == cy) { for (int16_t x = c0; x <= c1; x++) dst[x] = 0xFF; continue; }   // the bright line
    if (sr >= 0 && sr < c->h) { const uint8_t *src = p + (size_t)sr * c->w; for (int16_t x = c0; x <= c1; x++) dst[x] = src[x]; }
    else for (int16_t x = c0; x <= c1; x++) dst[x] = bg;
  }
}

static void tile_twister(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  int16_t cx = c->w / 2;
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    CaTwist t = ca_twister(r, c->h, st->phase);
    const uint8_t *src = pic[t.pic] + (size_t)r * c->w;
    int32_t inv = (127 << 16) / t.cs;
    uint8_t bg = src[0];
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) {
      int32_t sx = cx + (int32_t)(((int64_t)(x - cx) * inv) >> 16);
      dst[x] = (sx >= 0 && sx < c->w) ? src[sx] : bg;
    }
  }
}

static void tile_chroma(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  int16_t amp = (int16_t)(c->w / 5 < 3 ? 3 : (c->w / 5 > 9 ? 9 : c->w / 5));
  uint8_t which[3];
  for (int i = 0; i < 3; i++) which[i] = ca_rgb_chan(i, st->phase, 0).pic;
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    const uint8_t *src[3]; int16_t dx[3];
    for (int i = 0; i < 3; i++) { src[i] = pic[which[i]] + (size_t)r * c->w; dx[i] = ca_chroma_dx(i, r, st->phase, amp); }
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) {
      uint8_t pr = src[0][clampi((int16_t)(x - dx[0]), 0, (int16_t)(c->w - 1))];
      uint8_t pg = src[1][clampi((int16_t)(x - dx[1]), 0, (int16_t)(c->w - 1))];
      uint8_t pb = src[2][clampi((int16_t)(x - dx[2]), 0, (int16_t)(c->w - 1))];
      dst[x] = (uint8_t)(0xC0 | (pr & 0x30) | (pg & 0x0C) | (pb & 0x03));
    }
  }
}

static void tile_cmy(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  int32_t e[3];
  for (int i = 0; i < 3; i++) e[i] = ca_cmy_edge(i, st->phase);
  int32_t lim_r = (int32_t)(((int64_t)e[0] * c->w) >> 16) + (e[0] > CA_ONE ? 1 : 0);   // columns < lim_r are new (red)
  int32_t lim_g = (int32_t)(((int64_t)e[1] * c->h) >> 16) + (e[1] > CA_ONE ? 1 : 0);   // rows < lim_g are new (green)
  int32_t lim_b = (int32_t)(((int64_t)e[2] * c->w) >> 16) + (e[2] > CA_ONE ? 1 : 0);   // columns >= w - lim_b are new (blue)
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    size_t o = (size_t)r * c->w;
    const uint8_t *g = pic[r < lim_g ? 1 : 0] + o;
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) {
      uint8_t pr = pic[x < lim_r ? 1 : 0][o + x];
      uint8_t pb = pic[x >= c->w - lim_b ? 1 : 0][o + x];
      dst[x] = (uint8_t)(0xC0 | (pr & 0x30) | (g[x] & 0x0C) | (pb & 0x03));
    }
  }
}

static void tile_copper(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    CaCopper k = ca_copper(r, c->h, st->phase);
    const uint8_t *src = pic[k.pic] + (size_t)r * c->w;
    uint8_t bg = pic[k.pic][0], *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) dst[x] = src[x] == bg ? bg : (uint8_t)(src[x] & k.mask);
  }
}

// Clock wipe: the new picture appears behind a hand that sweeps clockwise around the tile's centre.
static void tile_sweep(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  CaSweep k = ca_sweep(st->phase);
  const int cx = c->w / 2, cy = c->h / 2;
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    size_t o = (size_t)r * c->w;
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) dst[x] = pic[ca_sweep_new(&k, x - cx, r - cy) ? 1 : 0][o + x];
  }
}

// Plasma bleed: every colour channel switches to the new picture where its own drifting sine field is below its
// threshold (ca_plasma_*), so the digit changes in colour blobs.
#define PLASMA_MAX_W 160
static void tile_plasma(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  if (c->w > PLASMA_MAX_W) return;
  int32_t d = ca_plasma_drift(st->phase), thr[3];
  int8_t col[3][PLASMA_MAX_W];
  for (int ch = 0; ch < 3; ch++) {
    thr[ch] = ca_plasma_thr(ch, st->phase);
    for (int x = 0; x < c->w; x++) col[ch][x] = (int8_t)ca_plasma_x(ch, x, d);
  }
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    int32_t ry[3] = { ca_plasma_y(0, r, d), ca_plasma_y(1, r, d), ca_plasma_y(2, r, d) };
    size_t o = (size_t)r * c->w;
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) {
      int sum = x + r;
      uint8_t pr = pic[ca_plasma_f(col[0][x], ry[0], ca_plasma_d(0, sum, d)) < thr[0] ? 1 : 0][o + x];
      uint8_t pg = pic[ca_plasma_f(col[1][x], ry[1], ca_plasma_d(1, sum, d)) < thr[1] ? 1 : 0][o + x];
      uint8_t pb = pic[ca_plasma_f(col[2][x], ry[2], ca_plasma_d(2, sum, d)) < thr[2] ? 1 : 0][o + x];
      dst[x] = (uint8_t)(0xC0 | (pr & 0x30) | (pg & 0x0C) | (pb & 0x03));
    }
  }
}


// ---- fourth round ---------------------------------------------------------------------------------------------------
// Rainbow flow: the front's band is recoloured, see ca_rainbow_*.
static void tile_rainbow(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  CaRainbow k = ca_rainbow_k(c->w, c->h, st->phase);
  const uint8_t bg[2] = { pic[0][0], pic[1][0] };
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    size_t o = (size_t)r * c->w;
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) {
      uint8_t tint, which = ca_rainbow_px(&k, x + r, &tint), v = pic[which][o + x];
      dst[x] = (tint && v != bg[which]) ? tint : v;
    }
  }
}

// Pop burst: nearest neighbour scaling about the centre plus an ordered dither dissolve.
static void tile_pop(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  CaPop k = ca_pop(st->phase);
  const uint8_t *p = pic[k.pic];
  const uint8_t bg = p[0];
  const int32_t cx = c->w / 2, cy = c->h / 2;
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    int32_t sy = cy + (((r - cy) * k.inv) >> 16);
    uint8_t *dst = row.data + sp.x;
    if (sy < 0 || sy >= c->h || k.thr >= 64) { for (int16_t x = c0; x <= c1; x++) dst[x] = bg; continue; }
    const uint8_t *src = p + (size_t)sy * c->w;
    for (int16_t x = c0; x <= c1; x++) {
      int32_t sx = cx + (((x - cx) * k.inv) >> 16);
      dst[x] = (sx >= 0 && sx < c->w && (int32_t)ca_bayer8(sp.x + x, sp.y + r) >= k.thr) ? src[sx] : bg;
    }
  }
}

// Digital rain: one falling head per 3 pixel strip.
static void tile_rain(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  if (c->w > CARD_MAX_W) return;
  int16_t head[(CARD_MAX_W + 2) / 3];
  const int ns = (c->w + 2) / 3, tail = ca_rain_tail(c->h);
  for (int i = 0; i < ns; i++) head[i] = (int16_t)ca_rain_head(i, c->h, st->phase);
  const uint8_t bg1 = pic[1][0];
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    size_t o = (size_t)r * c->w;
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) {
      int strip = x / 3, g = 0;
      switch (ca_rain_px(r, head[strip], tail, &g)) {
        case 0: dst[x] = pic[0][o + x]; break;
        case 1: dst[x] = pic[1][o + x]; break;
        case 3: dst[x] = 0xEF; break;
        default: {
          uint8_t v = pic[1][o + x];
          dst[x] = v != bg1 ? (uint8_t)(0xC0 | (g << 2)) : ((((r * 3) + strip) & 3) == 0 ? (uint8_t)0xC4 : bg1);
          break;
        }
      }
    }
  }
}

// Matrix effect inside a tile: below a column's head (screen coordinates) the old picture, behind it the new one with
// its lit pixels tinted green. The glyphs themselves come from tile_matrix_overlay over the whole screen.
static void tile_matrix(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  if (c->w > CARD_MAX_W) return;
  const int sh = fbb.size.h, col0 = sp.x / CA_MX_COL, ncol = (sp.x + c->w - 1) / CA_MX_COL - col0 + 1;
  int16_t head[CARD_MAX_W / CA_MX_COL + 3];
  if (ncol > (int)(sizeof head / sizeof head[0])) return;
  for (int i = 0; i < ncol; i++) head[i] = (int16_t)ca_mx_head(col0 + i, sh, st->phase);
  const uint8_t bg1 = pic[1][0];
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    const int gy = sp.y + r;
    size_t o = (size_t)r * c->w;
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) {
      const int d = head[(sp.x + x) / CA_MX_COL - col0] - gy;
      uint8_t v;
      if (d < 0) v = pic[0][o + x];
      else {
        v = pic[1][o + x];
        if (d < CA_MX_TAIL && v != bg1) v = ca_mx_color(d);
      }
      dst[x] = v;
    }
  }
}

void tile_matrix_overlay(GContext *g, int32_t phase, uint32_t tick) {
  GBitmap *fb = graphics_capture_frame_buffer(g);
  if (!fb) return;
  const GRect fbb = gbitmap_get_bounds(fb);
  const int sh = fbb.size.h, ncol = (fbb.size.w + CA_MX_COL - 1) / CA_MX_COL;
  for (int col = 0; col < ncol; col++) {
    const int head = ca_mx_head(col, sh, phase);
    int y0 = head - CA_MX_TAIL + 1, y1 = head;
    if (y0 < 0) y0 = 0;
    if (y1 >= sh) y1 = sh - 1;
    for (int y = y0; y <= y1; y++) {
      GBitmapDataRowInfo row = gbitmap_get_data_row_info(fb, (uint16_t)y);
      const uint8_t color = ca_mx_color(head - y);
      for (int gx = 0; gx < CA_MX_COL - 1; gx++) {
        const int x = col * CA_MX_COL + gx;
        if (x < row.min_x || x > row.max_x) continue;
        if (head - y <= 2 || ca_mx_glyph_px(col, gx, y, tick >> 2)) row.data[x] = color;
      }
    }
  }
  graphics_release_frame_buffer(g, fb);
}

// Water ripple: ring from the centre, pixels along it pushed sideways.
static void tile_ripple(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  const int reach = ca_ripple_reach(c->w, c->h, st->phase);
  const int amp = c->w / 8 < 3 ? 3 : (c->w / 8 > 6 ? 6 : c->w / 8);
  const int cx = c->w / 2, cy = c->h / 2;
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    size_t o = (size_t)r * c->w;
    uint8_t *dst = row.data + sp.x;
    for (int16_t x = c0; x <= c1; x++) {
      int d = ca_ripple_dist(x - cx, r - cy);
      int sx = x + ca_ripple_disp(d, reach, amp);
      dst[x] = pic[d < reach ? 1 : 0][o + clampi((int16_t)sx, 0, (int16_t)(c->w - 1))];
    }
  }
}

// LED dots: 4x4 pixel LEDs coloured like the pixel at their centre.
static void tile_led(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, const uint8_t *pic[2]) {
  CaLed k = ca_led(st->phase);
  const uint8_t *p = pic[k.pic];
  const uint8_t bg = p[0];
  for (int16_t r = 0; r < c->h; r++) {
    GBitmapDataRowInfo row; int16_t c0, c1;
    tile_row_clip(fb, fbb, sp, r, &row, &c0, &c1, c->w);
    if (c1 < c0) continue;
    uint8_t *dst = row.data + sp.x;
    if (k.k >= 4) { memcpy(dst + c0, p + (size_t)r * c->w + c0, (size_t)(c1 - c0 + 1)); continue; }
    const uint8_t *src = p + (size_t)clampi((int16_t)((r & ~3) + 1), 0, (int16_t)(c->h - 1)) * c->w;
    for (int16_t x = c0; x <= c1; x++) {
      uint8_t v = src[clampi((int16_t)((x & ~3) + 1), 0, (int16_t)(c->w - 1))];
      dst[x] = (v != bg && ca_led_lit(x, r, k.k)) ? v : bg;
    }
  }
}

static void tile_compose(GBitmap *fb, GRect fbb, GPoint sp, const TileCell *c, const TileState *st, int slot_a, int slot_b, uint32_t tick) {
  const uint8_t *pa = c->pic[slot_a], *pb = c->pic[slot_b];
  const uint8_t *pic[2] = { pa, pb };
  switch (st->mode) {
    case TILE_RGB: tile_rgb(fb, fbb, sp, c, st, pic); return;
    case TILE_DITHER: tile_dither(fb, fbb, sp, c, st, pic); return;
    case TILE_MOSAIC: tile_mosaic(fb, fbb, sp, c, st, pic); return;
    case TILE_ROTO: tile_roto(fb, fbb, sp, c, st, pic); return;
    case TILE_MELT: tile_melt(fb, fbb, sp, c, st, pic); return;
    case TILE_IRIS: tile_iris(fb, fbb, sp, c, st, pic); return;
    case TILE_CRT: tile_crt(fb, fbb, sp, c, st, pic); return;
    case TILE_TWISTER: tile_twister(fb, fbb, sp, c, st, pic); return;
    case TILE_CHROMA: tile_chroma(fb, fbb, sp, c, st, pic); return;
    case TILE_CMY: tile_cmy(fb, fbb, sp, c, st, pic); return;
    case TILE_COPPER: tile_copper(fb, fbb, sp, c, st, pic); return;
    case TILE_SWEEP: tile_sweep(fb, fbb, sp, c, st, pic); return;
    case TILE_PLASMA: tile_plasma(fb, fbb, sp, c, st, pic); return;
    case TILE_RAINBOW: tile_rainbow(fb, fbb, sp, c, st, pic); return;
    case TILE_POP: tile_pop(fb, fbb, sp, c, st, pic); return;
    case TILE_RAIN: tile_rain(fb, fbb, sp, c, st, pic); return;
    case TILE_RIPPLE: tile_ripple(fb, fbb, sp, c, st, pic); return;
    case TILE_LED: tile_led(fb, fbb, sp, c, st, pic); return;
    case TILE_MATRIX: tile_matrix(fb, fbb, sp, c, st, pic); return;
    case TILE_DEAL: {
      // The old picture is what the layout drew; the card (new picture) flies in from the left edge, mid height.
      CaCard cd = ca_deal(st->phase, (int16_t)(fbb.origin.x - c->w), (int16_t)(fbb.origin.y + fbb.size.h / 2 - c->h / 2), sp.x, sp.y, c->w, 18);
      tile_card(fb, fbb, c, pb, cd.x, cd.y, cd.w);
      return;
    }
    default: break;
  }
  for (int16_t r = 0; r < c->h; r++) {
    switch (st->mode) {
      case TILE_FLIP: {
        CaRow m = ca_flip_row(r, c->h, st->phase);
        tile_put_row(fb, fbb, sp, c, r, pic[m.pic] + (size_t)m.row * c->w, 0);
        break;
      }
      case TILE_SLIDE: {
        CaRow m = ca_slide_row(r, c->h, st->phase);
        tile_put_row(fb, fbb, sp, c, r, pic[m.pic] + (size_t)m.row * c->w, 0);
        break;
      }
      case TILE_WOBBLE_IN: {
        CaWobble m = ca_wobble_in(r, c->h, st->phase, tick, 14);
        tile_put_row(fb, fbb, sp, c, r, pa + (size_t)r * c->w, 0);                    // background (picture A is blank)
        if (m.row >= 0) tile_put_row(fb, fbb, sp, c, r, pb + (size_t)m.row * c->w, m.dx);
        break;
      }
      case TILE_GLITCH: {
        CaGlitch m = ca_glitch_row(r, st->phase, tick, 12);
        tile_put_row(fb, fbb, sp, c, r, pa + (size_t)r * c->w, 0);
        tile_put_row(fb, fbb, sp, c, r, pic[m.pic] + (size_t)r * c->w, m.dx);
        break;
      }
      case TILE_ZIPPER: {
        tile_put_row(fb, fbb, sp, c, r, pa + (size_t)r * c->w, 0);
        tile_put_row(fb, fbb, sp, c, r, pb + (size_t)r * c->w, ca_zipper_shift(r, c->w, st->phase));
        break;
      }
      default: break;
    }
  }
}

void tile_engine_draw(TileEngine *e, GContext *g, uint32_t elapsed_ms, uint32_t tick) {
  if (!e) return;
  TileState st[TILE_MAX_CELLS];
  int16_t sym[TILE_MAX_CELLS];
  int8_t cap_slot[TILE_MAX_CELLS];       // slot to capture into this frame, -1 none
  bool any_capture = false, any_animating = false;

  for (uint8_t i = 0; i < e->count; i++) {
    TileCell *c = &e->cell[i];
    e->ops.state(e->ctx, i, elapsed_ms, &st[i]);
    cap_slot[i] = -1;
    bool animating = st[i].mode != TILE_IDLE && st[i].a != st[i].b;
    if (!animating && c->pic[0]) {      // before its start or after it is done: give the memory back
      free(c->pic[0]); free(c->pic[1]);
      c->pic[0] = c->pic[1] = NULL;
      c->sym[0] = c->sym[1] = -1;
    }
    if (!animating || c->oom || !cell_alloc(c)) {
      sym[i] = (st[i].mode == TILE_IDLE || st[i].phase < CA_ONE / 2) ? st[i].a : st[i].b;
      st[i].mode = TILE_IDLE;
      continue;
    }
    any_animating = true;
    int sa = c->sym[0] == st[i].a ? 0 : (c->sym[1] == st[i].a ? 1 : -1);
    int sb = c->sym[0] == st[i].b ? 0 : (c->sym[1] == st[i].b ? 1 : -1);
    if (sa < 0) {                       // picture A first: it is shown as it is this frame
      cap_slot[i] = (int8_t)(sb == 0 ? 1 : 0);
      sym[i] = st[i].a;
      any_capture = true;
    } else if (sb < 0) {
      cap_slot[i] = (int8_t)(sa == 0 ? 1 : 0);
      sym[i] = st[i].b;
      any_capture = true;
    } else {
      // Both pictures exist and the effect overwrites the whole tile: do not draw this tile's symbol at all (the
      // draw callback skips TILE_SYM_SKIP). A grid frame draws up to 16 outlined characters, so this is the biggest
      // saving per frame while many cells animate. The card of TILE_DEAL only lands on top of the old picture.
      sym[i] = st[i].mode == TILE_DEAL ? st[i].a : TILE_SYM_SKIP;
    }
  }

  e->ops.draw(e->ctx, g, sym);
  if (!any_animating) return;

  GBitmap *fb = graphics_capture_frame_buffer(g);
  if (!fb) return;
  GRect fbb = gbitmap_get_bounds(fb);

  for (uint8_t i = 0; i < e->count; i++) {
    TileCell *c = &e->cell[i];
    if (st[i].mode == TILE_IDLE) continue;
    GPoint sp = layer_convert_point_to_screen(e->layer, e->rect[i].origin);
    if (cap_slot[i] >= 0) {
      tile_capture(fb, fbb, sp, c, c->pic[cap_slot[i]]);
      c->sym[cap_slot[i]] = sym[i];
    }
    int sa = c->sym[0] == st[i].a ? 0 : (c->sym[1] == st[i].a ? 1 : -1);
    int sb = c->sym[0] == st[i].b ? 0 : (c->sym[1] == st[i].b ? 1 : -1);
    if (sa >= 0 && sb >= 0) tile_compose(fb, fbb, sp, c, &st[i], sa, sb, tick);
  }
  (void)any_capture;
  graphics_release_frame_buffer(g, fb);
}

