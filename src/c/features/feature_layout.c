#include "./feature_layout.h"
#include "./feature_render.h"
#include "../platform/platform_layout.h"
#include "../rendering/render_math.h"
#include "./primitives/primitive_catalogue.h"
#include "./icon_stack.h"

#define FEATURE_LAYOUT_CORNER_INSET_PX 2

static bool primitive_sequence_enabled(const uint8_t ids[10]) { return ids[0] != PRIM_ID_NONE; }
static bool primitive_sequence_needs_second_refresh(const uint8_t ids[10]) {
  for (int i = 0; i < 10 && ids[i] != PRIM_ID_NONE; i++)
    if (primitive_catalogue_refresh_class_for((PrimitiveId)ids[i]) == PRIMITIVE_REFRESH_SECOND) return true;
  return false;
}

// One edge-line slot: `idx` is the edge_line_* index (0..7), which is also the slot index.
static void set_edge_slot(FeaturesState *state, int idx, bool is_top, bool is_left, bool is_middle, bool is_edge,
                          int16_t top_offset, int16_t bottom_shift, bool center_horizontal) {
  const WatchData *d = state->data;
  state->slots[idx] = (FeatureSlot){
    .active = primitive_sequence_enabled(d->edge_line_primitive_ids[idx]), .color_mode = d->edge_line_color_mode[idx],
    .is_top = is_top, .is_left = is_left, .is_middle = is_middle, .is_edge = is_edge,
    .top_offset = top_offset, .bottom_shift = bottom_shift, .middle_inset = 0,
    .center_horizontal = center_horizontal, .center_vertical = false, .allow_outline = true,
    .needs_second_refresh = primitive_sequence_needs_second_refresh(d->edge_line_primitive_ids[idx]),
  };
}

static void set_corner_slot(FeaturesState *state, int corner, bool is_top, bool is_left,
                            int16_t top_offset, int16_t bottom_shift) {
  const WatchData *d = state->data;
  state->slots[SLOT_CORNER_TL + corner] = (FeatureSlot){
    .active = primitive_sequence_enabled(d->corner_primitive_ids[corner]), .color_mode = d->corner_color_mode[corner],
    .is_top = is_top, .is_left = is_left, .is_middle = false, .is_edge = true,
    .top_offset = top_offset, .bottom_shift = bottom_shift,
    .center_horizontal = false, .center_vertical = false, .allow_outline = true,
    .needs_second_refresh = primitive_sequence_needs_second_refresh(d->corner_primitive_ids[corner]),
  };
}

// Icon in a row of its own (a per-slot option, icon_row_opt). Round side slots already got an outward row from
// round_stack_icons (kept only when the option is on); any other slot of a row pair whose partner row is empty puts
// its icons into the partner's row: the first row of a pair downwards, the second upwards. Corners have no partner.
static void apply_icon_rows(FeaturesState *state) {
  static const int partner[8] = {1, 0, 3, 2, 5, 4, 7, 6};
  for (int i = 0; i < FEATURES_MAX_SLOTS; i++) {
    FeatureSlot *slot = &state->slots[i];
    // read the option from the settings: the slot structs were just rebuilt by the layout and do not hold it yet
    const bool wanted = state->data && ((state->data->icon_row_mask >> i) & 1u);
    if (!slot->active || !wanted) { slot->icon_stack = ICON_STACK_NONE; continue; }
    if (slot->icon_stack != ICON_STACK_NONE || i >= 8 || state->slots[partner[i]].active) continue;
    const int8_t dir = (i & 1) ? ICON_STACK_ABOVE : ICON_STACK_BELOW;
    if (icon_stack_fits(slot->top_offset - 2, dir, CORNER_ROW_H, 0, PBL_DISPLAY_HEIGHT)) slot->icon_stack = dir;
  }
}

#ifdef PBL_ROUND
// ---- round screen (260x260 circle) ------------------------------------------------------------------------------
// Round layouts place every slot by an absolute row position (box_y, screen coordinates; the features layer covers the
// whole screen) and, for the edge groups, an x inset taken from the circle's chord at that row so text never meets the
// cut-off. Row numbers below were chosen for the 260 px circle and are untested on a watch (docs/ROUND_LAYOUT_NOTES.md).
#define RSLOT_CENTER 0 // centred on the screen
#define RSLOT_LEFT 1   // text aligned to the left edge of the circle at that row
#define RSLOT_RIGHT 2  // text aligned to the right edge of the circle at that row

static int16_t round_chord_inset(int16_t box_y) {
  const int16_t r = PBL_DISPLAY_WIDTH / 2;
  int16_t top = box_y + 2 - r, bottom = box_y + CORNER_ROW_H - 2 - r; // visible text band, relative to the centre
  int16_t dy = top < 0 ? -top : top;
  int16_t dy2 = bottom < 0 ? -bottom : bottom;
  if (dy2 > dy) dy = dy2;
  if (dy >= r) return r;
  int32_t rem = (int32_t)r * r - (int32_t)dy * dy, x = r;
  while (x * x > rem) x--; // integer square root
  return (int16_t)(r - x + 2);
}

static void round_slot(FeaturesState *state, int slot, const uint8_t *ids, uint8_t color_mode,
                       int16_t box_y, int mode) {
  state->slots[slot] = (FeatureSlot){
    .active = primitive_sequence_enabled(ids), .color_mode = color_mode,
    .is_top = true, .is_left = mode != RSLOT_RIGHT, .is_middle = mode != RSLOT_CENTER, .is_edge = false,
    .top_offset = box_y + 2, .bottom_shift = 0,
    .middle_inset = mode == RSLOT_CENTER ? 0 : round_chord_inset(box_y),
    .center_horizontal = mode == RSLOT_CENTER, .center_vertical = false, .allow_outline = true,
    .needs_second_refresh = primitive_sequence_needs_second_refresh(ids),
  };
}
static void round_edge_slot(FeaturesState *state, int slot, int line, int16_t box_y, int mode) {
  const WatchData *d = state->data;
  round_slot(state, slot, d->edge_line_primitive_ids[line], d->edge_line_color_mode[line], box_y, mode);
}
static void round_corner_slot(FeaturesState *state, int slot, int corner, int16_t box_y, int mode) {
  const WatchData *d = state->data;
  round_slot(state, slot, d->corner_primitive_ids[corner], d->corner_color_mode[corner], box_y, mode);
}

// A group of edge slots (rows listed top to bottom) that is only partly active: one active slot is centred in the
// group's span, several are spread over it, so a lone complication sits in the middle of its edge instead of at the
// end of an empty pair. Fully active (or fully empty) groups keep their rows.
static void round_spread_group(FeaturesState *state, const int *slots, const int16_t *rows, int n, int mode) {
  int idx[4], k = 0;
  for (int i = 0; i < n && k < 4; i++) {
    if (state->slots[slots[i]].active) idx[k++] = i;
  }
  if (k == 0 || k == n) return;
  const int16_t first = rows[0], last = rows[n - 1];
  for (int j = 0; j < k; j++) {
    const int16_t y = k == 1 ? (first + last) / 2 : first + (last - first) * j / (k - 1);
    FeatureSlot *slot = &state->slots[slots[idx[j]]];
    slot->top_offset = y + 2;
    slot->middle_inset = mode == RSLOT_CENTER ? 0 : round_chord_inset(y);
  }
}

// Side-edge groups: the upper slot of each pair puts its icon above its text, the lower slot below it, so the two lines
// of a pair never run into each other. The extra row has to stay on the sky side of the clock panel / bar: with the Top
// layout the upper slot keeps its icon beside the text (the row above would reach into the panel), with the Bar the lower
// slot stops above the bar.
static void round_stack_icons(FeaturesState *state, int16_t min_y, int16_t max_y) {
  static const int upper[] = {SLOT_LEFT_L1, SLOT_RIGHT_L1}, lower[] = {SLOT_LEFT_L2, SLOT_RIGHT_L2};
  for (int i = 0; i < 2; i++) {
    FeatureSlot *u = &state->slots[upper[i]], *l = &state->slots[lower[i]];
    u->icon_stack = icon_stack_fits(u->top_offset - 2, ICON_STACK_ABOVE, CORNER_ROW_H, min_y, max_y) ? ICON_STACK_ABOVE : ICON_STACK_NONE;
    l->icon_stack = icon_stack_fits(l->top_offset - 2, ICON_STACK_BELOW, CORNER_ROW_H, min_y, max_y) ? ICON_STACK_BELOW : ICON_STACK_NONE;
  }
}

static void round_layout_recompute(FeaturesState *state) {
  // Grid: two lines above, two below and two on each side of the grid square (8 edge slots, no corners).
  round_edge_slot(state, SLOT_UPPER_L1, 0, 8, RSLOT_CENTER);
  round_edge_slot(state, SLOT_UPPER_L2, 1, 26, RSLOT_CENTER);
  round_edge_slot(state, SLOT_BOTTOM_L1, 2, 210, RSLOT_CENTER);
  round_edge_slot(state, SLOT_BOTTOM_L2, 3, 228, RSLOT_CENTER);
  if (state->data->grid_row[3] == 11 /* GRID_ROW_OFF: the grid sits half a row lower, room for one more line per cluster */) {
    round_corner_slot(state, SLOT_CORNER_TL, 0, 44, RSLOT_CENTER);
    round_corner_slot(state, SLOT_CORNER_BL, 2, 192, RSLOT_CENTER);
  }
  round_edge_slot(state, SLOT_LEFT_L1, 4, 106, RSLOT_LEFT);
  round_edge_slot(state, SLOT_LEFT_L2, 5, 130, RSLOT_LEFT);
  round_edge_slot(state, SLOT_RIGHT_L1, 6, 106, RSLOT_RIGHT);
  round_edge_slot(state, SLOT_RIGHT_L2, 7, 130, RSLOT_RIGHT);
  { static const int up[] = {SLOT_UPPER_L1, SLOT_UPPER_L2}, dn[] = {SLOT_BOTTOM_L1, SLOT_BOTTOM_L2};
    static const int lf[] = {SLOT_LEFT_L1, SLOT_LEFT_L2}, rt[] = {SLOT_RIGHT_L1, SLOT_RIGHT_L2};
    static const int16_t r_up[] = {8, 26}, r_dn[] = {210, 228}, r_side[] = {106, 130};
    round_spread_group(state, up, r_up, 2, RSLOT_CENTER); round_spread_group(state, dn, r_dn, 2, RSLOT_CENTER);
    round_spread_group(state, lf, r_side, 2, RSLOT_LEFT); round_spread_group(state, rt, r_side, 2, RSLOT_RIGHT); }
  round_stack_icons(state, 0, PBL_DISPLAY_HEIGHT);   // the whole height is free
  apply_icon_rows(state);
}
#endif // PBL_ROUND

void feature_layout_recompute(FeaturesState *state) {
  for (int i = 0; i < FEATURES_MAX_SLOTS; i++) state->slots[i].active = false;

  WatchData *d = state->data;
  if (!d) return;

#ifdef PBL_ROUND
  round_layout_recompute(state);
  return;
#endif

  // Square: with "Incompatible complications" on, the grid has one top-centre and one bottom-centre line, pulled
  // inward by one row from the screen edge; otherwise only the corners. No side columns.
  if (d->incompatible_slots || d->grid_row[3] == 11 /* GRID_ROW_OFF: three rows leave room for the centre lines */) {
    set_edge_slot(state, SLOT_UPPER_L1, true, true, false, false, CORNER_ROW_H, 0, true);
    set_edge_slot(state, SLOT_BOTTOM_L1, false, true, false, false, 0, CORNER_ROW_H, true);
  }

  // Corners always draw what corner_primitive_ids[] says.
  set_corner_slot(state, 0, true,  true,  FEATURE_LAYOUT_CORNER_INSET_PX, 0);
  set_corner_slot(state, 1, true,  false, FEATURE_LAYOUT_CORNER_INSET_PX, 0);
  set_corner_slot(state, 2, false, true,  0, 0);
  set_corner_slot(state, 3, false, false, 0, 0);
  apply_icon_rows(state);
}
