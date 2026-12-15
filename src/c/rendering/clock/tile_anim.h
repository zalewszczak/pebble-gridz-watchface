#pragma once

// Frame-buffer "tile" animations for text clocks (flip card, odometer drum, wobble, glitch).
//
// The Pebble drawing API cannot scale or clip text, but the frame buffer can be read and written directly. A layout
// that wants to animate describes its clock as a few rectangular TILES (one per changing character, or one for the
// whole time) and gives the engine two callbacks. Each frame the engine
//   1. asks per tile what it should show (state: symbol A -> symbol B at phase p, and which effect),
//   2. has the layout draw the whole clock normally, with the symbol the engine asks for in each tile,
//   3. copies the tile out of the frame buffer when it needs a picture it does not have yet (a tile keeps two
//      pictures, the one it comes from and the one it goes to), and
//   4. composes the effect over the frame buffer from the two pictures by copying rows (memcpy, no per-pixel maths).
// Because the pictures are taken from the real drawing, fonts, outlines and whatever background is behind the text
// come out exactly as in the static clock. Cost per frame is the normal draw plus a few KB of row copies; memory is
// two w*h byte pictures per animating tile while the animation runs (allocated on first use, freed at the end).
//
// Colour watches only (8 bit frame buffer); tile_engine_supported() stays as a guard for the light-style fallback.
#include <pebble.h>
#include "./clock_anim_math.h"

#define TILE_MAX_CELLS 16
// Passed to TileOps.draw as a tile's symbol when the tile is completely overwritten by its effect this frame: draw nothing.
#define TILE_SYM_SKIP (-1)

// TILE_DEAL: the new picture flies in as a card from the left screen edge (over the old one, which stays in place).
// TILE_RGB: red, green and blue channels change one after another, displaced against each other (per pixel bit masks).
// TILE_DITHER: ordered-dither dissolve sweeping left to right. TILE_MOSAIC: pixelates the old picture, then
// un-pixelates the new one. TILE_ZIPPER: rows slide in alternately from the left and the right.
typedef enum { TILE_IDLE = 0, TILE_FLIP, TILE_SLIDE, TILE_WOBBLE_IN, TILE_GLITCH, TILE_DEAL, TILE_RGB, TILE_DITHER, TILE_MOSAIC, TILE_ZIPPER,
               TILE_ROTO, TILE_MELT, TILE_IRIS, TILE_CRT, TILE_TWISTER, TILE_CHROMA, TILE_CMY, TILE_COPPER, TILE_SWEEP, TILE_PLASMA,
               TILE_RAINBOW, TILE_POP, TILE_RAIN, TILE_RIPPLE, TILE_LED, TILE_MATRIX } TileMode;
// ROTO: rotozoomer. MELT: old columns drip down (Doom screen melt). IRIS: dithered circle opens. CRT: squashed to a
// bright line and grown again. TWISTER: twisting ribbon turns old into new. CHROMA: per channel sine ripples.
// CMY: red/green/blue wipe in from left/top/right. COPPER: coloured channel-mask bars sweep over the digit.
// SWEEP: a clock hand wipes the new picture in. PLASMA: per channel sine fields (demoscene plasma) decide where each
// colour channel has already changed.
// RAINBOW: a diagonal front recolours the lit pixels from a scrolling rainbow. POP: the old picture swells and bursts
// (dither), the new one pops out of nothing. RAIN: Matrix style falling heads leave the new picture behind in green.
// RIPPLE: a ring spreads from the centre and bends the pixels along it. LED: the picture is read as 4x4 pixel LEDs
// that shrink away and light up again.

typedef struct {
  int16_t a, b;     // symbols (the layout's own numbering): shown before / after
  int32_t phase;    // Q16 progress from a to b
  uint8_t mode;     // TileMode; TILE_IDLE shows symbol `a` as it is
} TileState;

typedef struct {
  // Fills in what tile `cell` shows `elapsed_ms` into the animation.
  void (*state)(void *ctx, uint8_t cell, uint32_t elapsed_ms, TileState *out);
  // Draws the whole clock into `g`, tile `c` showing symbol `sym[c]`.
  void (*draw)(void *ctx, GContext *g, const int16_t *sym);
} TileOps;

typedef struct TileEngine TileEngine;

bool tile_engine_supported(void);
// Matrix effect: draws the falling glyphs over the whole screen (call after tile_engine_draw). phase Q16, tick = frame counter.
void tile_matrix_overlay(GContext *g, int32_t phase, uint32_t tick);
// `rects` are the tiles in `layer` coordinates; they must not overlap. Returns NULL when unsupported or out of memory.
TileEngine *tile_engine_create(Layer *layer, const GRect *rects, uint8_t count, const TileOps *ops, void *ctx);
void tile_engine_destroy(TileEngine *engine);
// Call from the layer's update proc instead of drawing the clock yourself.
void tile_engine_draw(TileEngine *engine, GContext *g, uint32_t elapsed_ms, uint32_t tick);
