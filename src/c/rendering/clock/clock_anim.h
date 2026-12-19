#pragma once

// Clock animations ("Animate clock" in the Animation section of the settings page).
//
// This module owns the TIMELINE: when an animation starts (on launch, on the hour or every minute), how far it has
// come, and the 30 fps frame timer that redraws the clock layers while it runs. It knows nothing about how a layout
// draws; the layout (grid_display.c) registers hooks and reads
// clock_anim_elapsed() when it draws. The maths shared by all layouts is in clock_anim_math.h, the frame-buffer
// picture engine used by the flip/odometer/wobble styles in tile_anim.h.
//
// Style numbers (WatchData.clock_anim_style); the settings page lists the same names in the same order
// (CLOCK_ANIM_STYLES in config-page.js):
//    0 flip board, 1 drum roll, 2 letter scramble (light), 3 RGB split, 4 dither
//                       dissolve, 5 mosaic, 6 zipper, 7 rotozoom, 8 melt, 9 iris, 10 CRT, 11 twister, 12 chroma wave,
//                       13 colour wipes, 14 copper bars, 15 clock wipe, 16 plasma bleed,
//                       17 typewriter, 18 rainbow flow, 19 pop burst, 20 digital rain, 21 water ripple, 22 LED dots, 23 matrix effect

#include <pebble.h>
#include "../../data/watch_data.h"
#include "./clock_anim_math.h"

#define CLOCK_ANIM_GRID_RGB 3
#define CLOCK_ANIM_GRID_DITHER 4
#define CLOCK_ANIM_GRID_MOSAIC 5
#define CLOCK_ANIM_GRID_ZIPPER 6
#define CLOCK_ANIM_GRID_ROTO 7
#define CLOCK_ANIM_GRID_MELT 8
#define CLOCK_ANIM_GRID_IRIS 9
#define CLOCK_ANIM_GRID_CRT 10
#define CLOCK_ANIM_GRID_TWISTER 11
#define CLOCK_ANIM_GRID_CHROMA 12
#define CLOCK_ANIM_GRID_CMY 13
#define CLOCK_ANIM_GRID_COPPER 14
#define CLOCK_ANIM_GRID_SWEEP 15
#define CLOCK_ANIM_GRID_PLASMA 16
#define CLOCK_ANIM_GRID_TYPE 17
#define CLOCK_ANIM_GRID_RAINBOW 18
#define CLOCK_ANIM_GRID_POP 19
#define CLOCK_ANIM_GRID_RAIN 20
#define CLOCK_ANIM_GRID_RIPPLE 21
#define CLOCK_ANIM_GRID_LED 22
#define CLOCK_ANIM_GRID_MATRIX 23
#define CLOCK_ANIM_GRID_COUNT 24
// Style number 0 is "Random" (so adding styles never changes it); style n >= 1 is real style n-1. For Random: every time an animation starts, a style
// other than the previous random pick is chosen from the real styles (see clock_anim_style()).
#define CLOCK_ANIM_GRID_FLIP 0
#define CLOCK_ANIM_GRID_DRUM 1
#define CLOCK_ANIM_GRID_SCRAMBLE 2

typedef enum { CLOCK_ANIM_STARTUP = 1, CLOCK_ANIM_CHANGE = 2 } ClockAnimKind;

typedef struct {
  // Called when an animation is about to start. `prev` is what the clock showed before (all zeros at start-up),
  // `now` what it shows from now on. Returns the animation's length in ms, 0 = this layout/style has nothing to animate.
  uint32_t (*begin)(ClockAnimKind kind, const uint8_t prev[4], const uint8_t now[4]);
  void (*frame)(void);   // mark the clock layers dirty
  void (*end)(void);     // the animation finished or was stopped: free whatever begin() allocated
} ClockAnimHooks;

void clock_anim_init(const WatchData *data, const ClockAnimHooks *hooks);
void clock_anim_deinit(void);

// The "Animate clock" checkbox is on.
bool clock_anim_enabled(void);        // on start or on time change
bool clock_anim_on_start(void);
bool clock_anim_on_change(void);
bool clock_anim_on_rows(void);
// Selected style, clamped to the styles the current layout has.
uint8_t clock_anim_style(void);

// Start-up animation (once per launch); call after the layout exists.
void clock_anim_start_launch(void);
// Call on every clock tick (units_changed as given by the tick service): starts the hour/minute change animation.
void clock_anim_on_tick(const struct tm *tick_time, TimeUnits units_changed);
// The layout's content changed for a reason other than the clock ticking (the Grid: another row selected, a new
// temperature, a new heart rate ...): plays the current style once for what changed. Returns false (and does nothing)
// when the animation is off, the watch is not awake or the clock has not been shown yet.
bool clock_anim_content_changed(void);
// Aborts a running animation (the layout changes, the screen is obstructed ...); the layouts draw the static clock.
void clock_anim_stop(void);

// Plays the current style once without touching the real time: the "before" is faked
// (the last minute of the previous hour for hourly triggers, one minute back for per-minute).
// No-op unless the animation is enabled and the watch is awake.
void clock_anim_preview(void);
// True while the running animation is such a preview (the clock does not really change: the Grid, whose cells
// show the same text before and after, then invents a previous state to animate from).
bool clock_anim_is_preview(void);

bool clock_anim_active(void);
ClockAnimKind clock_anim_kind(void);
uint32_t clock_anim_elapsed_ms(void);
uint32_t clock_anim_duration_ms(void);
// Digits before and after the running animation (see ClockAnimHooks.begin).
const uint8_t *clock_anim_prev_digits(void);
const uint8_t *clock_anim_now_digits(void);
// 24 hour style as the layouts see it.
bool clock_anim_24h(void);
