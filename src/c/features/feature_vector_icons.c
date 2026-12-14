#include "./feature_vector_icons.h"
#include "./feature_icon_atlas.h"

void feature_vector_icons_battery(GContext *ctx, GPoint top_left, GColor color, int charge) {
  graphics_context_set_fill_color(ctx, color);
  graphics_fill_rect(ctx, GRect(top_left.x + 2, top_left.y, 4, 2), 0, GCornerNone); // nub
  graphics_context_set_stroke_color(ctx, color);
  graphics_context_set_stroke_width(ctx, 1);
  graphics_draw_rect(ctx, GRect(top_left.x, top_left.y + 2, 8, 12));
  int16_t charge_pixels = (charge == 0) ? 0 : (8 * charge / 100);
  graphics_fill_rect(ctx, GRect(top_left.x + 2, top_left.y + 4 + (8 - charge_pixels), 4, charge_pixels), 0, GCornerNone); // fill
}



void feature_vector_icons_pressure_trend(GContext *ctx, GPoint top_left, uint8_t trend, GColor color) {
  GPoint center = GPoint(top_left.x + 5, top_left.y + 6);
  graphics_context_set_stroke_color(ctx, color);
  graphics_context_set_stroke_width(ctx, 2);
  if (trend == 1) { // rising
    graphics_draw_line(ctx, GPoint(center.x, center.y + 5), GPoint(center.x, center.y - 5));
    graphics_draw_line(ctx, GPoint(center.x, center.y - 5), GPoint(center.x - 3, center.y - 2));
    graphics_draw_line(ctx, GPoint(center.x, center.y - 5), GPoint(center.x + 3, center.y - 2));
  } else if (trend == 2) { // falling
    graphics_draw_line(ctx, GPoint(center.x, center.y - 5), GPoint(center.x, center.y + 5));
    graphics_draw_line(ctx, GPoint(center.x, center.y + 5), GPoint(center.x - 3, center.y + 2));
    graphics_draw_line(ctx, GPoint(center.x, center.y + 5), GPoint(center.x + 3, center.y + 2));
  } else { // flat
    graphics_draw_line(ctx, GPoint(center.x - 5, center.y), GPoint(center.x + 5, center.y));
  }
}



void feature_vector_icons_wind_direction(GContext *ctx, GPoint top_left, int16_t from_deg, GColor color) {
  GPoint center = GPoint(top_left.x + 6, top_left.y + 6);
  int32_t angle = (int32_t)(((from_deg + 180) % 360) * TRIG_MAX_ANGLE) / 360;
  int16_t len = 6;
  GPoint tip = GPoint(center.x + (len * sin_lookup(angle)) / TRIG_MAX_RATIO,
                       center.y - (len * cos_lookup(angle)) / TRIG_MAX_RATIO);
  GPoint tail = GPoint(center.x - (len * sin_lookup(angle)) / TRIG_MAX_RATIO,
                        center.y + (len * cos_lookup(angle)) / TRIG_MAX_RATIO);
  graphics_context_set_stroke_color(ctx, color);
  graphics_context_set_stroke_width(ctx, 1);
  graphics_draw_line(ctx, tail, tip);
  int32_t back_angle1 = angle + (TRIG_MAX_ANGLE * 150) / 360;
  int32_t back_angle2 = angle - (TRIG_MAX_ANGLE * 150) / 360;
  GPoint h1 = GPoint(tip.x + (4 * sin_lookup(back_angle1)) / TRIG_MAX_RATIO, tip.y - (4 * cos_lookup(back_angle1)) / TRIG_MAX_RATIO);
  GPoint h2 = GPoint(tip.x + (4 * sin_lookup(back_angle2)) / TRIG_MAX_RATIO, tip.y - (4 * cos_lookup(back_angle2)) / TRIG_MAX_RATIO);
  graphics_draw_line(ctx, tip, h1);
  graphics_draw_line(ctx, tip, h2);
}



void feature_vector_icons_compass(GContext *ctx, GPoint top_left, int16_t heading_deg,
                               GColor north_color, GColor other_color) {
  GPoint center = GPoint(top_left.x + 6, top_left.y + 6);
  int32_t north_angle = (int32_t)((((360 - (heading_deg % 360)) % 360) * TRIG_MAX_ANGLE)) / 360;

  for (int k = 0; k < 4; k++) {
    int32_t angle = north_angle + (int32_t)k * (TRIG_MAX_ANGLE / 4);
    bool is_north = (k == 0);
    int16_t len = is_north ? 6 : 4;
    GColor color = is_north ? north_color : other_color;
    GPoint tip = GPoint(center.x + (len * sin_lookup(angle)) / TRIG_MAX_RATIO,
                         center.y - (len * cos_lookup(angle)) / TRIG_MAX_RATIO);
    graphics_context_set_stroke_color(ctx, color);
    graphics_context_set_stroke_width(ctx, 1);
    graphics_draw_line(ctx, center, tip);
    int32_t head_len = is_north ? 3 : 2;
    int32_t back_angle1 = angle + (TRIG_MAX_ANGLE * 150) / 360;
    int32_t back_angle2 = angle - (TRIG_MAX_ANGLE * 150) / 360;
    GPoint h1 = GPoint(tip.x + (head_len * sin_lookup(back_angle1)) / TRIG_MAX_RATIO, tip.y - (head_len * cos_lookup(back_angle1)) / TRIG_MAX_RATIO);
    GPoint h2 = GPoint(tip.x + (head_len * sin_lookup(back_angle2)) / TRIG_MAX_RATIO, tip.y - (head_len * cos_lookup(back_angle2)) / TRIG_MAX_RATIO);
    graphics_draw_line(ctx, tip, h1);
    graphics_draw_line(ctx, tip, h2);
  }
}



void feature_vector_icons_phone(GContext *ctx, GPoint top_left, int size, GColor color, int level, bool unknown) {
  int w = (size * 5) / 8;            // 10 on 16, 7 on 12
  int h = size - 1;
  int x = top_left.x + (size - w) / 2 - 1;
  int y = top_left.y;
  graphics_context_set_stroke_color(ctx, color);
  graphics_context_set_fill_color(ctx, color);
  graphics_context_set_stroke_width(ctx, 1);
  graphics_draw_round_rect(ctx, GRect(x, y, w, h), 2);
  // Speaker slot at the top.
  graphics_draw_line(ctx, GPoint(x + w / 2 - 1, y + 2), GPoint(x + w / 2 + 1, y + 2));
  if (unknown) return;
  // Charge as a bar filling the body from the bottom (screen area between slot and edge).
  int inner_h = h - 6;
  int fill = (inner_h * level) / 100;
  if (level > 0 && fill < 1) fill = 1;
  graphics_fill_rect(ctx, GRect(x + 2, y + h - 2 - fill, w - 4, fill), 0, GCornerNone); // x+2 .. x+w-3: one clear pixel before the right outline, as on the left
}

void feature_vector_icons_media_art(GContext *ctx, GPoint top_left, int size, const uint8_t *pixels, GColor frame) {
  bool any = false;
  if (pixels) {
    for (int i = 0; i < size * size; i++) {
      if (pixels[i] & 0xC0) { any = true; break; }
    }
  }
  if (!any) {
    graphics_context_set_stroke_color(ctx, frame);
    graphics_context_set_stroke_width(ctx, 1);
    graphics_draw_rect(ctx, GRect(top_left.x, top_left.y, size, size));
    icon_atlas_draw(ctx, GPoint(top_left.x + (size - 16) / 2 + 2, top_left.y), ICON_CELL_MEDIA_NOTE, NULL, 0, 0, frame, frame, 16, 16);
    return;
  }
  for (int yy = 0; yy < size; yy++) {
    for (int xx = 0; xx < size; xx++) {
      uint8_t b = pixels[yy * size + xx];
      if (!(b & 0xC0)) continue;
      GColor c; c.argb = b;
      graphics_context_set_stroke_color(ctx, c);
      graphics_draw_pixel(ctx, GPoint(top_left.x + xx, top_left.y + yy));
    }
  }
}

void feature_vector_icons_progress_bar(GContext *ctx, GPoint top_left, int width, int pct, bool unknown, GColor color) {
  graphics_context_set_stroke_color(ctx, color);
  graphics_context_set_fill_color(ctx, color);
  graphics_context_set_stroke_width(ctx, 1);
  if (unknown) { // length unknown: dotted track only
    for (int x = 0; x < width; x += 3) graphics_draw_pixel(ctx, GPoint(top_left.x + x, top_left.y + 2));
    return;
  }
  graphics_draw_rect(ctx, GRect(top_left.x, top_left.y, width, 5));
  int fill = ((width - 2) * (pct < 0 ? 0 : (pct > 100 ? 100 : pct))) / 100;
  if (fill > 0) graphics_fill_rect(ctx, GRect(top_left.x + 1, top_left.y + 1, fill, 3), 0, GCornerNone);
}
