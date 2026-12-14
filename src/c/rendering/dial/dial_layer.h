#pragma once

#include <pebble.h>
#include "../../data/watch_data.h"

// The background layer: background colour plus the optional picture (predefined, uploaded, weather or
// plugin), cached after the first draw. (Named "dial" because it replaced Modern's dial layer.)
Layer *dial_layer_create(GRect frame);
void dial_layer_destroy(Layer *layer);
void dial_layer_set_data(Layer *layer, WatchData *data);

// Frees the cached bitmap and drawing resources; the next draw rebuilds them. Used to make room for the
// plugin background picture.
void dial_layer_release_cache(Layer *layer);
