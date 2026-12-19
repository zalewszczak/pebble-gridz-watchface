#include "./dial_layer.h"
#include "./bg_image_cache.h"
#include "./dial_cache.h"
#include "../../data/watch_ui.h"
#include "../status/status_label.h"

// The background layer (named "dial" for historical reasons: it replaced Modern's dial). It draws the
// background colour and, depending on custom_bg_mode, a predefined / uploaded / weather / plugin picture;
// a picture is drawn once into a cache that is blitted afterwards, a plain colour is just filled (no cache). The digital clock, the panels and the complications
// are separate layers drawn on top, so a clock tick never reloads the picture.

// Heap kept free beyond the cache bitmap itself before a failed cache is tried again (the picture decoder and the
// animations need room too; failing again right away would only waste the frame).
#define DIAL_CACHE_RETRY_SPARE 6000

typedef struct {
  WatchData *data;
  DialCache cache;
  bool bg_ok;             // the last static draw managed to draw the background image
  uint8_t bg_fail_streak; // consecutive rebuilds where it did not
} DialState;

static uint32_t sig_mix(uint32_t h, uint32_t v) {
  // FNV-1a over the 4 bytes of v.
  for (int i = 0; i < 4; i++) {
    h ^= (v >> (8 * i)) & 0xFF;
    h *= 16777619u;
  }
  return h;
}

static uint32_t bg_static_signature(const WatchData *d, GSize size, GColor bg) {
  uint32_t h = 2166136261u;
  h = sig_mix(h, ((uint32_t)size.w << 16) | (uint16_t)size.h);
  h = sig_mix(h, (uint32_t)bg.argb);
  // Custom background image (selection, or the uploaded image's stamp).
  h = sig_mix(h, bg_image_signature(d));
  h = sig_mix(h, d->bg_translucent ? 1u : 0u);
  return h ? h : 1u;
}

static void bg_draw_static(GContext *ctx, DialState *state, GRect bounds, GPoint origin,
                           const WatchData *d, GColor bg) {
  graphics_context_set_fill_color(ctx, bg);
  graphics_fill_rect(ctx, bounds, 0, GCornerNone);
  state->bg_ok = bg_image_draw(ctx, d, bounds, origin, bg);
}

static void dial_update_proc(Layer *layer, GContext *ctx) {
  DialState *state = (DialState *)layer_get_data(layer);
  WatchData *d = state->data;
  if (!d) return;

  GRect bounds = layer_get_bounds(layer);
  GPoint origin = layer_get_frame(layer).origin; // the layer sits directly under the root layer

  GColor bg, main_color, accent_color;
  watch_ui_get_active_color_scheme(d, time(NULL), &bg, &main_color, &accent_color);

  // A plain colour (or a picture that is not there): fill and done. Caching it would cost a full-screen bitmap
  // (45.6 KB on emery, 67.6 KB on gabbro) for what is one rectangle fill.
  if (bg_image_is_blank(d)) {
    dial_cache_release(&state->cache);
    state->cache.failed = false;
    state->bg_ok = true;
    state->bg_fail_streak = 0;
    graphics_context_set_fill_color(ctx, bg);
    graphics_fill_rect(ctx, bounds, 0, GCornerNone);
    return;
  }

  uint32_t sig = bg_static_signature(d, bounds.size, bg);

  // Fast path: nothing static changed -> one blit.
  if (dial_cache_valid(&state->cache, sig, bounds.size) &&
      dial_cache_blit(ctx, &state->cache, origin)) {
    return;
  }

  // Rebuild: draw once, then snapshot. The old cache is freed first so two full-layer bitmaps never coexist.
  dial_cache_release(&state->cache);
  bg_draw_static(ctx, state, bounds, origin, d, bg);

  if (dial_cache_failed(&state->cache, sig)) {
    // Out of memory when the cache was last built: this frame was drawn uncached (the picture decoded from its resource
    // again). Do not stay uncached for good: with a predefined / weather picture on the round watch every animation frame
    // would decode two PNG bands again, which is slow and, whenever a decode finds no free block, shows a frame without
    // the picture -- the flicker. Try to capture again as soon as the heap has room for the bitmap (an animation freed its
    // buffers, a transfer ended); the heap check keeps a still-full heap from being hit with a failing allocation per frame.
    if (state->bg_ok && heap_bytes_free() >= (uint32_t)bounds.size.w * bounds.size.h + DIAL_CACHE_RETRY_SPARE) {
      dial_cache_capture(ctx, &state->cache, bounds.size, origin, sig);
    }
    return;
  }

  // The picture could not be drawn (transient out-of-memory or storage hiccup): do not freeze that into
  // the cache and do not flash an error; draw again next frame. Only a failure that keeps repeating is reported.
  if (!state->bg_ok) {
    if (state->bg_fail_streak < 255) state->bg_fail_streak++;
    if (state->bg_fail_streak < 4) {
      layer_mark_dirty(layer);
    } else if (state->bg_fail_streak == 4) {
      status_label_set("BG: image failed", STATUS_WARNING_COLOR, false);
    }
    return;
  }
  state->bg_fail_streak = 0;
  dial_cache_capture(ctx, &state->cache, bounds.size, origin, sig);
}

Layer *dial_layer_create(GRect frame) {
  Layer *layer = layer_create_with_data(frame, sizeof(DialState));
  if (!layer) return NULL;
  DialState *state = (DialState *)layer_get_data(layer);
  state->data = NULL;
  state->bg_ok = true;
  state->bg_fail_streak = 0;
  dial_cache_init(&state->cache);
  layer_set_update_proc(layer, dial_update_proc);
  return layer;
}

void dial_layer_destroy(Layer *layer) {
  if (!layer) return;
  DialState *state = (DialState *)layer_get_data(layer);
  dial_cache_release(&state->cache);
  layer_destroy(layer);
}

void dial_layer_set_data(Layer *layer, WatchData *data) {
  DialState *state = (DialState *)layer_get_data(layer);
  state->data = data;
  layer_mark_dirty(layer);
}

void dial_layer_release_cache(Layer *layer) {
  if (!layer) return;
  DialState *state = (DialState *)layer_get_data(layer);
  dial_cache_release(&state->cache);
  state->cache.failed = false;
}
