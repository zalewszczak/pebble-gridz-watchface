// Host test of the round side-edge icon stacking (icon above / below the text), using the real primitive_layout.c and
// icon_stack.h with a fake pebble.h (every character 7 px wide, icons 16 px, 4 px gap after an icon).
//   cd tests/c && cc -std=gnu11 -Wall -Wextra -Ifake -I../../src/c icon_stack_test.c ../../src/c/features/primitives/primitive_layout.c -o /tmp/icon_stack_test && /tmp/icon_stack_test
#include <stdio.h>
#include "features/feature_slot.h"
#include "features/primitives/primitive_layout.h"
#include "features/icon_stack.h"

int16_t feature_icons_plus_gap_width(int icon_kind) { (void)icon_kind; return 20; }

static int fails;
#define CHECK(c) do { if (!(c)) { printf("FAIL line %d: %s\n", __LINE__, #c); fails++; } } while (0)

static void add_icon(PrimitiveFeature *f) { PrimitiveInstance *p = &f->items[f->count++]; memset(p, 0, sizeof *p); p->kind = PRIMITIVE_KIND_ICON; p->icon_kind = 14; }
static void add_text(PrimitiveFeature *f, const char *t) { PrimitiveInstance *p = &f->items[f->count++]; memset(p, 0, sizeof *p); p->kind = PRIMITIVE_KIND_TEXT; strcpy(p->text, t); }
static void add_space(PrimitiveFeature *f) { PrimitiveInstance *p = &f->items[f->count++]; memset(p, 0, sizeof *p); p->kind = PRIMITIVE_KIND_SPACE; }

static FeatureSlot slot_with(bool left, int8_t stack) {
  FeatureSlot s; memset(&s, 0, sizeof s);
  s.is_top = true; s.is_left = left; s.is_middle = true; s.icon_stack = stack;
  return s;
}

int main(void) {
  GFont font = 0;

  // --- the geometry helpers
  CHECK(icon_stack_fits(106, ICON_STACK_ABOVE, 24, 0, 260));
  CHECK(!icon_stack_fits(106, ICON_STACK_ABOVE, 24, 100, 260));   // would reach above min_y
  CHECK(icon_stack_fits(130, ICON_STACK_BELOW, 24, 0, 260));
  CHECK(!icon_stack_fits(130, ICON_STACK_BELOW, 24, 0, 170));     // 130 + 48 = 178 > 170
  CHECK(!icon_stack_fits(130, ICON_STACK_NONE, 24, 0, 260));
  CHECK(icon_stack_x(0, 35, 16, 68) == 9);       // centred on 35 px of text
  CHECK(icon_stack_x(0, 7, 16, 68) == 0);        // narrow text: not left of the box
  CHECK(icon_stack_x(40, 28, 16, 68) == 46);     // right-aligned 28 px text starts at 40: centre 54 - 8
  CHECK(icon_stack_x(50, 18, 40, 68) == 28);     // wide icon group is pushed back inside the box (68 - 40)

  // --- icon + text, upper slot, left aligned: icon above, text starts at the box edge
  {
    PrimitiveFeature f; memset(&f, 0, sizeof f);
    add_icon(&f); add_text(&f, "12345");           // text 35 px
    FeatureSlot s = slot_with(true, ICON_STACK_ABOVE);
    primitive_layout_compute(&f, &s, font, 14);
    CHECK(f.icon_row == ICON_STACK_ABOVE);
    CHECK(f.items[1].x_offset == 0);                // text at the left edge, no icon in front of it
    CHECK(f.total_width == 35);
    CHECK(f.items[0].x_offset == 9);                // 35/2 - 16/2
  }
  // --- same, lower slot, right aligned: text ends at the right edge, icon below it
  {
    PrimitiveFeature f; memset(&f, 0, sizeof f);
    add_text(&f, "12345"); add_icon(&f);
    FeatureSlot s = slot_with(false, ICON_STACK_BELOW);
    primitive_layout_compute(&f, &s, font, 14);
    CHECK(f.icon_row == ICON_STACK_BELOW);
    CHECK(f.items[0].x_offset == 68 - 35);
    CHECK(f.total_width == 35);                      // no gap before the (stacked) icon
    CHECK(f.items[1].x_offset == 68 - 35 + 35 / 2 - 8);
  }
  // --- icon only: stays beside (there is no text), unchanged layout
  {
    PrimitiveFeature f; memset(&f, 0, sizeof f);
    add_icon(&f);
    FeatureSlot s = slot_with(true, ICON_STACK_ABOVE);
    primitive_layout_compute(&f, &s, font, 14);
    CHECK(f.icon_row == 0);
    CHECK(f.items[0].x_offset == 0);
  }
  // --- text only: nothing to do
  {
    PrimitiveFeature f; memset(&f, 0, sizeof f);
    add_text(&f, "ABC");
    FeatureSlot s = slot_with(true, ICON_STACK_ABOVE);
    primitive_layout_compute(&f, &s, font, 14);
    CHECK(f.icon_row == 0 && f.items[0].x_offset == 0);
  }
  // --- not a stacking slot: icon stays in front of the text exactly as before
  {
    PrimitiveFeature f; memset(&f, 0, sizeof f);
    add_icon(&f); add_text(&f, "99");
    FeatureSlot s = slot_with(true, ICON_STACK_NONE);
    primitive_layout_compute(&f, &s, font, 14);
    CHECK(f.icon_row == 0 && f.items[0].x_offset == 0 && f.items[1].x_offset == 20);
  }
  // --- a pill hugs everything beside each other: no stacking
  {
    PrimitiveFeature f; memset(&f, 0, sizeof f);
    add_icon(&f); add_text(&f, "99");
    FeatureSlot s = slot_with(true, ICON_STACK_ABOVE); s.draw_pill = true;
    primitive_layout_compute(&f, &s, font, 14);
    CHECK(f.icon_row == 0 && f.items[1].x_offset == 20);
  }
  // --- icon, space, text: the space that separated them disappears, trailing text unaffected
  {
    PrimitiveFeature f; memset(&f, 0, sizeof f);
    add_icon(&f); add_space(&f); add_text(&f, "AB");
    FeatureSlot s = slot_with(true, ICON_STACK_ABOVE);
    primitive_layout_compute(&f, &s, font, 14);
    CHECK(f.icon_row == ICON_STACK_ABOVE && f.items[2].x_offset == 0 && f.total_width == 14);
  }
  // --- two icons share the row, centred together on the text: [icon text icon text]
  {
    PrimitiveFeature f; memset(&f, 0, sizeof f);
    add_icon(&f); add_text(&f, "12"); add_icon(&f); add_text(&f, "34"); // text 14 + 14 = 28
    FeatureSlot s = slot_with(true, ICON_STACK_ABOVE);
    primitive_layout_compute(&f, &s, font, 14);
    CHECK(f.total_width == 28);
    CHECK(f.items[1].x_offset == 0 && f.items[3].x_offset == 14);
    // icons 16 + 2 + 16 = 34 wide, centred on 14 -> x = 14 - 17 = -3 -> clamped to 0
    CHECK(f.items[0].x_offset == 0 && f.items[2].x_offset == 18);
  }
  // --- the layout recomputes cleanly: a second call after the slot lost its stacking resets the row
  {
    PrimitiveFeature f; memset(&f, 0, sizeof f);
    add_icon(&f); add_text(&f, "12");
    FeatureSlot s = slot_with(true, ICON_STACK_ABOVE);
    primitive_layout_compute(&f, &s, font, 14);
    CHECK(f.icon_row == ICON_STACK_ABOVE);
    s.icon_stack = ICON_STACK_NONE;
    primitive_layout_compute(&f, &s, font, 14);
    CHECK(f.icon_row == 0 && f.items[1].x_offset == 20);
  }

  if (fails) { printf("%d check(s) failed\n", fails); return 1; }
  printf("icon_stack: all checks passed\n");
  return 0;
}
