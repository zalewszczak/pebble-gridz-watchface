#include <pebble.h>
#include "./layout_controller.h"
#include "../rendering/dial/dial_layer.h"
#include "../rendering/dial/bg_progress.h"
#include "../rendering/dial/bg_image_store.h"
#include "../rendering/status/status_label.h"
#include "../rendering/clock/grid_display.h"
#include "../features/features_layer.h"
#include "../features/feature_layout.h"
#include "../platform/platform_layout.h"

static WatchData *s_data;
static Window *s_window;
static Layer *s_dial_layer;     // background
static Layer *s_progress_layer; // background picture download progress
static Layer *s_features_layer; // complications
static uint8_t s_current_layout_style = 255;

Layer *layout_controller_dial_layer(void) { return s_dial_layer; }
Layer *layout_controller_bg_progress_layer(void) { return s_progress_layer; }
Layer *layout_controller_features_layer(void) { return s_features_layer; }

// The plugin background picture needs a RAM buffer about the size of the background cache.
// When the heap is too full for both, the cache is dropped (it is rebuilt on the next
// draw, uncached if there is still no room).
static void release_dial_cache_for_picture(void) { dial_layer_release_cache(s_dial_layer); }

void layout_controller_init(WatchData *data, Window *window) {
  bg_image_store_set_memory_relief(release_dial_cache_for_picture);
  s_data = data;
  s_window = window;
  s_current_layout_style = 255;
}

void layout_controller_unload(void) {
  clock_anim_stop();
  if (s_dial_layer) {
    dial_layer_destroy(s_dial_layer);
    s_dial_layer = NULL;
  }
  if (s_progress_layer) {
    bg_progress_layer_destroy(s_progress_layer);
    s_progress_layer = NULL;
  }
  grid_display_destroy_panel();
  if (s_features_layer) {
    features_layer_destroy(s_features_layer);
    s_features_layer = NULL;
  }
  s_current_layout_style = 255;
}

void layout_controller_deinit(void) {
  layout_controller_unload();
  s_data = NULL;
  s_window = NULL;
}

// ---- clock animation hooks ------------------------------------------------------------------------------------------
static uint32_t clock_anim_begin_hook(ClockAnimKind kind, const uint8_t prev[4], const uint8_t now[4]) {
  if (!s_data) return 0;
  return grid_display_anim_begin(kind, prev, now);
}
// One redraw of the clock layer -- the grid reads the animation's elapsed time when it draws. (No data refresh
// here, unlike layout_controller_mark_clock_dirty: the grid texts only change on ticks.)
static void clock_anim_frame_hook(void) {
  if (grid_display_panel_layer()) layer_mark_dirty(grid_display_panel_layer());
}
static void clock_anim_end_hook(void) { grid_display_anim_end(); }
const ClockAnimHooks *layout_controller_clock_anim_hooks(void) {
  static const ClockAnimHooks hooks = { clock_anim_begin_hook, clock_anim_frame_hook, clock_anim_end_hook };
  return &hooks;
}

void layout_controller_mark_clock_dirty(void) { grid_display_refresh(); }

void layout_controller_handle_unobstructed(AnimationProgress progress) {
  (void)progress;
  if (!s_window || !s_data) return;

  Layer *root = window_get_root_layer(s_window);
  GRect full_bounds = layer_get_bounds(root);
  GRect unobstructed = layer_get_unobstructed_bounds(root);
  int16_t obstruction_h = full_bounds.size.h - unobstructed.size.h;
  if (obstruction_h < 0) obstruction_h = 0;

  // The background shrinks from the bottom so it stays centred in the visible area.
  if (s_dial_layer) {
    int16_t new_h = unobstructed.size.h;
    if (new_h < 0) new_h = 0;
    GRect frame = layer_get_frame(s_dial_layer);
    if (frame.size.h != new_h) {
      frame.size.h = new_h;
      layer_set_frame(s_dial_layer, frame);
    }
    layer_mark_dirty(s_dial_layer);
  }
  if (s_progress_layer) {
    GRect frame = layer_get_frame(s_progress_layer);
    if (s_dial_layer) frame.size.h = layer_get_frame(s_dial_layer).size.h;
    layer_set_frame(s_progress_layer, frame);
    layer_mark_dirty(s_progress_layer);
  }

  layout_controller_mark_clock_dirty();
  if (s_features_layer) layer_mark_dirty(s_features_layer);
}

void layout_controller_apply(void) {
  if (!s_window || !s_data) return;
  clock_anim_stop();   // a font or layout change invalidates a running animation

  Layer *root = window_get_root_layer(s_window);
  GRect bounds = layer_get_bounds(root);
  uint8_t style = s_data->bottom_style;

  if (style == s_current_layout_style && s_dial_layer != NULL) {
    // Same layout: only a different clock font can have changed.
    if (grid_display_panel_layer()) grid_display_apply_font();
    layout_controller_mark_clock_dirty();
    return;
  }

  layout_controller_unload();
  s_current_layout_style = style;

  // 1. Background: full screen in every layout.
  s_dial_layer = dial_layer_create(GRect(0, 0, bounds.size.w, bounds.size.h));
  layer_add_child(root, s_dial_layer);
  s_progress_layer = bg_progress_layer_create(GRect(0, 0, bounds.size.w, bounds.size.h));
  if (s_progress_layer) layer_add_child(root, s_progress_layer);

  // 2. Clock and complications use the design rectangle (the whole screen on the round watch).
  const GRect design = GRect(PL_OFF_X, PL_OFF_Y, PL_DESIGN_W, PL_DESIGN_H);
  grid_display_create_panel(root, design);

  // 3. Complications, in the design rectangle.
  s_features_layer = features_layer_create(design);
  layer_add_child(root, s_features_layer);

  status_label_bring_to_front(root);
  dial_layer_set_data(s_dial_layer, s_data);
  bg_progress_layer_set_data(s_progress_layer, s_data);
  features_layer_set_data(s_features_layer, s_data);

  layout_controller_handle_unobstructed(0);
}
