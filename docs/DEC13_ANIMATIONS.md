# Six new clock animations (all three layouts)

Style numbers (the settings page lists them in the same order; "Random" is always one past the last style):

| Style | Top / Bar | Big Digital | Grid |
|---|---|---|---|
| Typewriter | 19 | 11 | 18 |
| Rainbow flow | 20 | 12 | 19 |
| Pop burst | 21 | 13 | 20 |
| Digital rain | 22 | 14 | 21 |
| Water ripple | 23 | 15 | 22 |
| LED dots | 24 | 16 | 23 |

A saved "Random" choice (old number 19 / 11 / 18) now points at Typewriter; pick Random again once.

## Limits they were designed against
- The frame timer runs at 30 fps and every frame is a full redraw, so an effect may add only cheap per-pixel work on top of it.
- Tile styles (Top/Bar, Grid) copy the tile out of the frame buffer into two pictures (max 14 000 bytes each, allocated only while
  the animation runs, freed afterwards). The six styles add no persistent RAM; the Typewriter needs none at all.
- Round gabbro (260x260): every row is clipped with `tile_row_clip` (rows are shorter at the top and bottom).
- Integer maths only: Q16 fixed point, a 64 entry sine table, an 8x8 Bayer table, hashes. No floats, no square roots
  (the ripple uses the octagon distance approximation), no 64 bit divides.
- Big Digital draws bitmaps with sub-bitmaps; the new styles stay at 20 to 60 sub-bitmap draws per digit, like Plasma bleed.

## The effects (demoscene ideas)
- Typewriter: no pictures. The layout draws N characters of the old text (backspace from the end) or of the new text (typed from
  the start, random gap per key, a few longer "thinking" pauses), plus a bar cursor that is solid while typing, blinks when idle and
  disappears shortly after the last key. Grid: 16 cells in reading order, so the cursor jumps to the next row like Return.
  `ca_type()` in clock_anim_math.h.
- Rainbow flow: a diagonal front; inside it the lit pixels take colours from a 12 colour rainbow indexed by diagonal position
  plus time (palette cycling), so the colours seem to diffuse through the digit.
- Pop burst: nearest neighbour zoom about the centre plus ordered dither dissolve; old swells and bursts, new pops out with overshoot.
  Big Digital: 10x12 blocks fly apart and shrink, then converge and grow.
- Digital rain: per 3 px strip (4 px on Big) a head with a hashed start falls; new picture behind it in fading green.
- Water ripple: expanding ring, new picture inside, a sine displaces pixels sideways along the ring.
- LED dots: the picture is read as 4x4 pixel LEDs (colour of the centre pixel) that shrink to nothing and grow back.

## Tested here / not tested
- Host tests (`tests/c`): `clock_anim_math_test.c` (new helpers), `tile_effects_test.c` (runs the five picture effects over a fake
  frame buffer under AddressSanitizer; first frame = old picture, last = new picture).
- Syntax-checked against a stub Pebble header only. NOT compiled with the Pebble SDK and NOT run on a watch or emulator:
  cursor size/position, colours and the look of every effect still need a look on emery and gabbro.
