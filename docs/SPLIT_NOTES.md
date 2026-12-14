# Gridz: what changed in the split

Gridz -- Grid layout only.

Weather backgrounds: Golden Gate (unchanged).

## Code removed

- Bar/Top clock panel (clock_display, bar_curve), Big Digital (big_digital_display, big_digital_lookup, talldigits art, translucent setting), side columns, layout picker (hidden: fixed), animation lists of other layouts, fonts that are neither grid-compatible nor used by complications.
- bottom_style is always 11; the watch rejects other values.


## Resources no longer referenced by package.json

See DROPPED_RESOURCES.txt (relative to resources/). Safe to delete from the resources folder of this app:

- common/fonts: 2 file(s)
- common/images/talldigits: 77 file(s)
- square/weatherbg/manhattan: 40 file(s)

## Not done / caveats

- The watch C code was NOT compiled with the Pebble SDK and not run on a watch or emulator. Host checks only: PKJS tests, host C tests (clock_anim_math, icon_stack, tile_effects), gcc -fsyntax-only on layout/animation files with a stub header, settings page rendered in headless Chromium for emery and gabbro (no JS errors).
- Settings page JS still contains drawing code of the other layouts in config-preview.js (phone only, no effect on the .pbw size); battery-estimate.js still has the other layouts' branches.
- Saved settings: each app has its own storage and UUID; a saved animation "Random" or style number may differ from the old Digitz.
- New example-style thumbnails were not regenerated (needs Playwright rendering of the page with fonts from the network).
- generate-weather-icon-previews.js fails here (pngjs missing), as before.
