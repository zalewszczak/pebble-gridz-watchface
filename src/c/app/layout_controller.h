#pragma once

#include <pebble.h>
#include "../data/watch_data.h"
#include "../rendering/clock/clock_anim.h"

// Owns the application-level composition of the layers, bottom to top: the background ("dial" layer),
// the background progress bar, the clock (Digital Bar / Top panel, Big Digital or Grid), the complications
// and the status label.
void layout_controller_init(WatchData *data, Window *window);
void layout_controller_deinit(void);

void layout_controller_apply(void);
void layout_controller_unload(void);
void layout_controller_handle_unobstructed(AnimationProgress progress);

Layer *layout_controller_dial_layer(void);
Layer *layout_controller_bg_progress_layer(void);
// The clock layers read the time when they are drawn; call this on every tick (and whenever something they
// show changes) to redraw them.
void layout_controller_mark_clock_dirty(void);
Layer *layout_controller_features_layer(void);
// Hooks that connect the clock animation timeline (rendering/clock/clock_anim.h) to the active layout.
const ClockAnimHooks *layout_controller_clock_anim_hooks(void);
