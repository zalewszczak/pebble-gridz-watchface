# Changes of 13 Dec 2026 (nothing in the C part could be compiled or run here; see "Checked" below)

## Grid contents popup (settings page)
- The four Grid row dropdowns are gone. The Style section has a "Grid contents" button (miniature of the four rows,
  names of the chosen rows underneath) that opens the shared popup used by Background style: live preview on top,
  Save / Cancel. Source: `src/pkjs/config/config-grid.js`.
- Four horizontal wheels, one per row. The value under the orange selector is used; the list repeats endlessly
  (9 copies, re-centred silently when the wheel settles). Tap a value to bring it to the middle.
- A TIMEZONE row shows its zone dropdown right below its wheel.
- Same hidden fields as before (`gridRow0..3`, `gridTz0..3`), so presets, My styles, the preview and the watch message
  are unchanged. Order: CLOCK, WEEKDAY, MONTHDAY, MONTHNAME, DATE, STEPS, [HEART RATE], TEMPERATURE, CONDITIONS,
  TIMEZONE, ALTITUDE. HEART RATE is not in your list; I kept it (not on gabbro, as before) so a stored row 5 stays
  reachable. Delete the `[5, 'HEART RATE']` entry in `WHEEL_TYPES` to drop it.

## Duration
- Animation slider label "Speed" -> "Duration" (setting key `clockAnimSpeed` unchanged, so saved settings survive).

## Grid weather at night
- Clear sky at night now reads `CLR ` instead of `SUN ` (same day/night rule as everything else: sunrise/sunset when
  known, otherwise 7-19 h). Clouds still win (`PCLD` etc.).

## Gabbro: icons of the side-edge complications
- Left/right edge slots (upper = line 1, lower = line 2 of each side group): if the complication has an icon AND text,
  the icon moves out of the line, centred on the text, ABOVE it for the upper slot and BELOW it for the lower slot.
  Icon-only and text-only complications are untouched; pills are untouched.
- Where the extra row would reach into the clock panel it is skipped (icon stays beside the text):
  Top layout: upper slots (their row above would touch the panel); Bar layout: lower slots stop above the bar.
  Grid / Big Digital: both always stack. Review these four cases on the watch.
- Files: `features/icon_stack.h` (geometry), `feature_layout.c` (which slots), `primitive_layout.c` (x positions),
  `primitive_renderer.c` (draws icons one row up/down). Host test: `tests/c/icon_stack_test.c`.
- The Top/Bar digital layouts' corner "side columns" (SLOT_CORNER_*) were not changed.

## Gabbro background flicker (predefined and weather pictures)
- Cause (from reading the code, not measured): the background is drawn once into a 260x260 cache bitmap (67 KB). If that
  allocation failed once (e.g. while the startup animation held memory) the cache stayed off until the settings changed;
  every animation frame then decoded the two PNG halves again and any frame where a decode found no free block showed
  no picture. Uploaded images are drawn from RAM (no decode), hence unaffected.
- Fix: `dial_layer.c` now retries the capture as soon as the heap has room again (bitmap + 6 KB), and `dial_cache.c`
  logs "dial cache: no memory for ... (heap free N)" so you can see in the logs whether this was the reason.
  If you still see flicker AND that log line keeps appearing, the heap really is too small for the cache during the
  animation; the next step would be a smaller animation buffer budget on gabbro.

## Emulator tests that "started and did nothing"
- `tests/emulator/lib/capture.js` printed its result but never exited: the phone code keeps a repeating sky-update timer,
  and the capture's shim turned every wait of 5 s or more into 0 ms, so it spun forever sending duplicate messages.
  `run.js` waited for it with no timeout and no output, so after "== emery (28 scenarios)" nothing happened.
- Now: only the queue's own 5 s start-up wait is skipped, other long timers never fire, the process exits explicitly,
  `run.js` kills a capture after 60 s with a clear error, and it prints "installing..." and a live "... scenario" line.
  Captures are now deterministic (they varied between runs before).
- Also fixed the self-test failure "complication 96 is in no tour scenario": the wide complications are now batched
  over the line slots (emery now has 29 scenarios).
- If it still stalls after "installing on the emery emulator", the culprit is `pebble install`/the emulator itself
  (first start can take a minute); run `pebble install --emulator emery` by hand to see.

## Checked
- `npm test` in tests/: 121 pass. New: tests/pkjs/grid-popup.test.js, night CLR test, tests/c/icon_stack_test.c
  (compiles the real primitive_layout.c with a fake pebble.h: `cd tests/c && cc -std=gnu11 -Ifake -I../../src/c icon_stack_test.c ../../src/c/features/primitives/primitive_layout.c -o /tmp/t && /tmp/t`).
- The settings page was loaded in Chromium (emery and gabbro): wheel selection, wrap-around, timezone dropdown, Save, Cancel.
- NOT run: the watch C code on a real watch/emulator (layout of the stacked icons, flicker fix).
