#include <pebble.h>
#include "../../platform/platform_sizes.h"
#include "./bg_image_cache.h"
#include "./bg_image_store.h"
#include "./bg_picture.h"
#include "./fb_row.h"
#include "../../generated/background_presets.h"
#include "../../generated/weather_backgrounds.h"
#include "../../data/watch_ui.h"
#include "../../features/feature_layout.h"
#include "../../platform/platform_layout.h"

// Weather background (mode 3): style = custom_bg_preset (1-based). The picture
// follows the current weather class and day/night (sunrise/sunset).
static BgPicture weather_bg_picture(const WatchData *d) {
  bool night = !watch_ui_is_daylight(d, time(NULL));
  uint8_t wx = d->valid ? d->weather_wx_now : 0;
  return weatherbg_picture(d->custom_bg_preset, wx, night);
}

// The rows of the layer in which a plugin picture can be seen: the Bar panel hides everything below its (lowest) top
// edge. The Top panel does not hide the picture, so it (like Big Digital and Grid) shows the whole screen. The phone
// fits the picture into exactly this box (src/pkjs/bg-image/visible-box.js), so it is drawn centred in it.
// 2 = whole layer.
static uint8_t plugin_box_kind(const WatchData *d) {
  return 2;
}

static GRect plugin_box(const WatchData *d, GRect bounds) {
  const uint8_t kind = plugin_box_kind(d);
  (void)kind;
  return bounds;
}

uint32_t bg_image_signature(const WatchData *d) {
  if (d->custom_bg_mode == 1 && bg_preset_resource_id(d->custom_bg_preset) != 0) {
    return 0x10000u | d->custom_bg_preset;
  }
  if (d->custom_bg_mode == 3) {
    uint32_t id = weather_bg_picture(d).id[0];
    return id ? (0x30000000u | id) : 0;
  }
  if (d->custom_bg_mode == 4) {
    // 0x4... = "from a plugin": the RAM picture's stamp is 0 while there is none (not
    // received yet, emptied, or the watchface just restarted) and changes with every new picture.
    // (the layout's box is mixed in: a layout change must redraw the picture)
    return (0x40000000u | (bg_image_store_stamp(BG_IMG_PLUGIN_SLOT) & 0x3FFFFFFFu)) ^ ((uint32_t)plugin_box_kind(d) * 0x01000193u);
  }
  if (d->custom_bg_mode == 2) {
    // 0x2... = "uploaded"; the slot's stamp is 0 while that slot is empty or
    // still being transferred, and changes when its image is replaced.
    return (bg_image_store_stamp(d->custom_bg_preset) ^ 0x20000000u) + d->custom_bg_preset;
  }
  return 0;
}

// True when bg_image_draw() would draw nothing: a plain background colour, or a picture that is not there (not in this
// build, slot empty, nothing received from the plugin yet). The dial then fills the layer directly and keeps no cache.
bool bg_image_is_blank(const WatchData *d) {
  switch (d->custom_bg_mode) {
    case 1: return bg_preset_resource_id(d->custom_bg_preset) == 0;
    case 2: return bg_image_store_stamp(d->custom_bg_preset) == 0;
    case 3: return weather_bg_picture(d).id[0] == 0;
    case 4: return bg_image_store_stamp(BG_IMG_PLUGIN_SLOT) == 0 && !bg_image_store_ram_failed();
    default: return true;
  }
}

// Translucent mode: replace every other pixel (checkerboard, same parity the
// weather border leaves free) of the freshly drawn image with the background
// colour. Works directly on the frame buffer (8-bit); skipped if it cannot be
// captured (then the image just stays opaque).
static void bg_make_translucent(GContext *ctx, GRect bounds, GPoint origin, GColor bg) {
  GBitmap *fb = graphics_capture_frame_buffer(ctx);
  if (!fb) return;
  if (fb_is_8bit(fb)) {
    const GRect fbb = gbitmap_get_bounds(fb);
    const int w = bounds.size.w, h = bounds.size.h;
    if (origin.x >= fbb.origin.x && origin.y >= fbb.origin.y &&
        origin.x + w <= fbb.origin.x + fbb.size.w && origin.y + h <= fbb.origin.y + fbb.size.h) {
      for (int y = 0; y < h; y++) {
        const FbRow row = fb_row8(fb, (int16_t)(origin.y + y));
        for (int x = (y & 1) ? 0 : 1; x < w; x += 2) {
          const int fx = origin.x + x;
          if (fx >= row.min_x && fx <= row.max_x) row.data[fx] = bg.argb; // odd (x + y)
        }
      }
    }
  }
  graphics_release_frame_buffer(ctx, fb);
}

bool bg_image_draw(GContext *ctx, const WatchData *d, GRect bounds, GPoint origin, GColor bg) {
  if (d->custom_bg_mode == 1 || d->custom_bg_mode == 3) {
    BgPicture pic = (d->custom_bg_mode == 3) ? weather_bg_picture(d) : bg_preset_picture(d->custom_bg_preset);
    if (pic.id[0] == 0) return true; // that predefined image is not in this build
    if (!bg_picture_draw(ctx, bounds, pic)) return false;
  } else if (d->custom_bg_mode == 2) {
    if (bg_image_store_stamp(d->custom_bg_preset) == 0) return true; // slot empty / not received yet
    if (!bg_image_store_draw(d->custom_bg_preset, ctx, bounds, origin)) return false;
  } else if (d->custom_bg_mode == 4) {
    // The picture is already processed and sized by the phone for the visible box; it is drawn centred in it.
    if (bg_image_store_stamp(BG_IMG_PLUGIN_SLOT) == 0) return !bg_image_store_ram_failed(); // none yet / removed; false = out of memory (reported by the dial)
    if (!bg_image_store_draw(BG_IMG_PLUGIN_SLOT, ctx, plugin_box(d, bounds), origin)) return false;
  }
  if (d->bg_translucent && d->custom_bg_mode >= 1 && d->custom_bg_mode <= 4) {
    bg_make_translucent(ctx, bounds, origin, bg);
  }
  return true;
}

