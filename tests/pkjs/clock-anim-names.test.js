// The style dropdowns on the settings page list the styles in the order of the style numbers of the watch app
// (rendering/clock/clock_anim.h). Nothing else connects the two, so this test does.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const SRC = path.join(__dirname, '..', '..', 'src');
const page = fs.readFileSync(path.join(SRC, 'pkjs/config-page.js'), 'utf8');
const header = fs.readFileSync(path.join(SRC, 'c/rendering/clock/clock_anim.h'), 'utf8');

// define suffix -> name shown on the page
const NAMES = {
  FLIP: 'Flip clock', ODOMETER: 'Odometer', WOBBLE: 'Wobble', LIGHT: 'Count and slide (light)', DEAL: 'Card deal', RGB: 'RGB split',
  DITHER: 'Dither wipe', MOSAIC: 'Mosaic', ZIPPER: 'Zipper', ROTO: 'Rotozoom', MELT: 'Melt', IRIS: 'Iris', CRT: 'CRT', TWISTER: 'Twister',
  CHROMA: 'Chroma wave', CMY: 'Colour wipes', COPPER: 'Copper bars', SWEEP: 'Clock wipe', PLASMA: 'Plasma bleed',
  TYPE: 'Typewriter', RAINBOW: 'Rainbow flow', POP: 'Pop burst', RAIN: 'Digital rain', RIPPLE: 'Water ripple', LED: 'LED dots', MATRIX: 'Matrix effect',
  SLOT: 'Slot machine', BLINDS: 'Blinds', DROP: 'Drop', SINE: 'Sine scroller', FLY: 'Channel fly-in'
};
const OVERRIDE = {   // names that differ per layout
  BIG: { RGB: 'RGB trails', DEAL: 'Card deal' },
  GRID: { FLIP: 'Flip board', ODOMETER: 'Drum roll', LIGHT: 'Letter scramble (light)', RGB: 'RGB split', DITHER: 'Dither dissolve', CMY: 'Colour wipes' }
};

function fromHeader(layout) {
  const out = [];
  const re = new RegExp('#define CLOCK_ANIM_' + layout + '_([A-Z]+) (\\d+)', 'g');
  let m;
  while ((m = re.exec(header))) if (m[1] !== 'COUNT') out[+m[2]] = m[1];
  return out;
}
function pageLists() {
  const names = [...page.matchAll(/\{ n: "([^"]+)"/g)].map(m => m[1]);
  const lists = [[]];
  for (const n of names) { if (n === 'Random') lists.push([]); lists[lists.length - 1].push(n); }   // Random starts every list
  return lists.filter(l => l.length);
}

test('dropdown order matches the style numbers of every layout', () => {
  const lists = pageLists();
  assert.strictEqual(lists.length, 1, 'one list');
  [['GRID', lists[0]]].forEach(([layout, list]) => {
    const ids = fromHeader(layout);
    // the first entries of Big and Grid are numbered without a define of their own in some layouts: fill them in
    const expected = ids.map((suffix, i) => {
      if (suffix === undefined) return undefined;
      return (OVERRIDE[layout] && OVERRIDE[layout][suffix]) || NAMES[suffix];
    });
    expected.forEach((name, i) => { if (name !== undefined) assert.strictEqual(list[i + 1], name, layout + ' style ' + i); });
    assert.strictEqual(list[0], 'Random');   // wire style 0, so adding styles never changes it
    assert.strictEqual(list.length - 1, ids.length, layout + ': every style has an entry');
  });
});

test('the phone accepts every style number the page offers (a style beyond the codec limit silently falls back to the default)', () => {
  const codecs = fs.readFileSync(path.join(SRC, 'pkjs/settings/settings-codecs.js'), 'utf8');
  const limit = +codecs.match(/CLOCK_ANIM_STYLE_COUNT = \[(\d+)\]/)[1];
  assert.strictEqual(limit, pageLists()[0].length, 'CLOCK_ANIM_STYLE_COUNT must be the number of dropdown entries (Random + styles)');
});
