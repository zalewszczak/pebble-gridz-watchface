#pragma once

#include <pebble.h>
#include "./platform_sizes.h"

// Screen geometry of the digital layouts, in one place, so the square and round variants are a table
// of numbers and not scattered edits.
//
// The watch draws on a "design rectangle" (PL_DESIGN_W x PL_DESIGN_H):
//  - emery  : the whole 200x228 screen (offset 0,0).
//  - gabbro : the whole 260x260 round screen. Complications get absolute rows with an inset taken from the circle's
//    chord at that row, Grid is a 176 px square, the Bar panel has an arc as its top edge (see feature_layout.c and
//    docs/ROUND_LAYOUT_NOTES.md).


#if defined(PBL_ROUND)
// Round: the layouts are drawn on the whole 260x260 screen (every slot has its own absolute row, see
// feature_layout.c), so the design rectangle is the screen.
#define PL_DESIGN_W 260
#define PL_DESIGN_H 260
#define PL_OFF_X 0
#define PL_OFF_Y 0
#else
#define PL_DESIGN_W 200
#define PL_DESIGN_H 228
#define PL_OFF_X 0
#define PL_OFF_Y 0
#endif

#if defined(PBL_ROUND)
// Grid: a 176 px square centred on the circle (its corners are 124.5 px from the centre, radius 130).
#define PL_GRID_PAD_SIDES 42
#define PL_GRID_PAD_TOPBOTTOM 42
#define PL_GRID_EXTRA_BUFFER 20
#else
#define PL_GRID_PAD_SIDES 10
#define PL_GRID_PAD_TOPBOTTOM 24
#define PL_GRID_EXTRA_BUFFER 20
#endif

// Top edge of the bar panel inside the design rectangle (emery 152).

#ifdef PBL_ROUND
// Round Bar: its top edge is an arc (the limb of a planet in front of the background). The panel layer reaches
// PL_BAR_CURVE px above the bar; PL_BAR_R is the radius of the circle for chord 260 and sagitta 14, the arc's apex is
// the layer's top edge.
#define PL_BAR_CURVE 14
#define PL_BAR_R 611
// Curvature of the arc follows the length of the complication on the bar (rendering/clock/bar_curve.c). Radii in px:
// the larger the flatter. MIN is the most curved arc that still leaves no background behind the side complications
// and the clock, MAX is nearly flat (for a text as wide as the screen), DEFAULT applies while that line is empty.
// Tweak these to taste; TEXT_SAG is how far the ends of the text may reach below the apex, MARGIN extra half-width.
// The whole bar (arc included) sits PL_BAR_DROP px lower than the nominal bar top, so the arc rises less into the sky.
#define PL_BAR_DROP 20
#else
#define PL_BAR_CURVE 0
#define PL_BAR_DROP 0
#endif
