#include "./feature_support.h"
#include "../platform/platform_sizes.h"
#include "../data/watch_ui.h"
#include "../rendering/render_math.h"

void feature_draw_moon_phase(GContext *ctx, GRect bounds, GPoint center, int16_t radius,
                             uint8_t phase_pct, bool waxing, GColor lit_color) {
  int32_t k100 = phase_pct, side = waxing ? 1 : -1;
  int16_t x0 = center.x - radius, x1 = center.x + radius;
  int16_t y0 = center.y - radius, y1 = center.y + radius;
  for (int16_t y = y0; y <= y1; y++) {
    int16_t dy = y - center.y;
    int32_t term = (int32_t)radius * radius - (int32_t)dy * dy;
    if (term < 0) continue;
    int16_t half_width = (int16_t)render_math_isqrt32(term);
    bool gibbous = k100 > 50;
    int32_t a = gibbous ? (radius * (2 * k100 - 100)) / 100 : (radius * (100 - 2 * k100)) / 100;
    int32_t ellipse_w = (a * half_width) / (radius == 0 ? 1 : radius);
    for (int16_t x = x0 + (radius - half_width); x <= x1 - (radius - half_width); x++) {
      if (x < bounds.origin.x || x >= bounds.origin.x + bounds.size.w ||
          y < bounds.origin.y || y >= bounds.origin.y + bounds.size.h) continue;
      int16_t dx = x - center.x;
      bool lit = gibbous ? (side * dx > -ellipse_w) : (side * dx >= ellipse_w);
      graphics_context_set_fill_color(ctx, lit ? lit_color : GColorDarkGray);
      graphics_fill_rect(ctx, GRect(x, y, 1, 1), 0, GCornerNone);
    }
  }
  graphics_context_set_stroke_color(ctx, GColorBlack);
  graphics_context_set_stroke_width(ctx, 1);
  graphics_draw_circle(ctx, center, radius);
}
