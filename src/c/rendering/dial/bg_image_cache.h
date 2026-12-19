#pragma once

#include <pebble.h>
#include "../../data/watch_data.h"

// The custom background image. Never kept decoded in RAM: it is drawn while the
// background layer's cache is (re)built (dial_cache.c), then forgotten. A plain colour
// background has no image and no cache at all.

// Draws the selected image (predefined resource, or the uploaded one from
// persistent storage) centred in `bounds`. `origin` is the layer's screen
// position. Does nothing when the feature is off.
// With d->bg_translucent set, every other pixel (checkerboard) of the drawn
// image is replaced by `bg`, so the plain background colour shows through.
// Returns false only when an image was supposed to be drawn but could not be
// (out of memory, storage read problem); the caller retries instead of caching.
bool bg_image_draw(GContext *ctx, const WatchData *d, GRect bounds, GPoint origin, GColor bg);

// Identifies what bg_image_draw() would draw (0 = nothing), for the cache
// signature: changes whenever the selected image changes.
uint32_t bg_image_signature(const WatchData *d);

// True when bg_image_draw() would draw nothing (plain colour, or no picture available): no cache is needed then.
bool bg_image_is_blank(const WatchData *d);
