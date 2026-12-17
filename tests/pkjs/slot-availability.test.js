const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { computeSlotAvailability: avail } = require(path.join(__dirname, '../../src/pkjs/settings/slot-availability.js'));

test('Bar and Top: upper and bottom lines always, side columns only for the sides that are on', () => {
  ['digital', 'digitalTop'].forEach((style) => {
    assert.deepStrictEqual(avail(style, 'none', false), { upper: true, upper2: true, bottom: true, bottom2: false, left: false, right: false, cornersGrayed: false });
    assert.deepStrictEqual(avail(style, 'left', false), { upper: true, upper2: true, bottom: true, bottom2: false, left: true, right: false, cornersGrayed: false });
    assert.deepStrictEqual(avail(style, 'right', false), { upper: true, upper2: true, bottom: true, bottom2: false, left: false, right: true, cornersGrayed: false });
    assert.deepStrictEqual(avail(style, 'both', false), { upper: true, upper2: true, bottom: true, bottom2: false, left: true, right: true, cornersGrayed: false });
  });
});

test('Big Digital: one centre line top and bottom (line 1 only), no side columns, whatever the sides setting says', () => {
  assert.deepStrictEqual(avail('bigDigital', 'both', false), { upper: true, upper2: false, bottom: true, bottom2: false, left: false, right: false, cornersGrayed: false });
});

test('Grid: no centre lines unless "Incompatible complications" is on', () => {
  assert.deepStrictEqual(avail('grid', 'both', false), { upper: false, upper2: false, bottom: false, bottom2: false, left: false, right: false, cornersGrayed: false });
  assert.deepStrictEqual(avail('grid', 'both', true), { upper: true, upper2: false, bottom: true, bottom2: false, left: false, right: false, cornersGrayed: false });
});

test('the settings page gets the same function', () => {
  const injected = new Function('return (' + avail.toString() + ')')();
  assert.deepStrictEqual(injected('grid', 'none', true), avail('grid', 'none', true));
});

test('round: Grid has all four edge groups and no corners', () => {
  const a = avail('grid', 'none', false, true);
  assert.deepStrictEqual([a.upper, a.bottom, a.left, a.right, a.cornersGrayed], [true, true, true, true, true]);
});

test('round: Big Digital uses the top-left and bottom-left corners as a third line', () => {
  const a = avail('bigDigital', 'both', false, true);
  assert.deepStrictEqual(a.cornerOk, { TL: true, TR: false, BL: true, BR: false });
});

test('round: Bar / Top always have the edge groups, corners follow "Side complications"', () => {
  const a = avail('digital', 'left', false, true);
  assert.deepStrictEqual([a.upper, a.upper2, a.bottom, a.left, a.right], [true, false, true, true, true]);   // upper: the extra top-edge (Bar) / bottom-edge (Top) line
  assert.strictEqual(avail('digitalTop', 'none', false, true).upper, true);
  assert.deepStrictEqual(a.cornerOk, { TL: true, TR: false, BL: true, BR: false });
  assert.deepStrictEqual(avail('digitalTop', 'both', false, true).cornerOk, { TL: true, TR: true, BL: true, BR: true });
});

test('grid with the last row OFF (three rows) frees the top and bottom centre lines on square screens', () => {
  const g = avail('grid', 'none', false, false, true);
  assert.strictEqual(g.upper, true);
  assert.strictEqual(g.bottom, true);
  const f = avail('grid', 'none', false, false, false);
  assert.strictEqual(f.upper, false);
  assert.strictEqual(avail('digital', 'none', false, false, true).upper2, true);
});
