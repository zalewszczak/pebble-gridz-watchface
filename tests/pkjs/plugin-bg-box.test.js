'use strict';
// Plugin background pictures are fitted to the part of the screen that can be seen in the chosen layout.
const test = require('node:test');
const assert = require('node:assert');
global.Pebble = { getActiveWatchInfo: () => ({ platform: 'emery' }) };
global.localStorage = { getItem: () => null, setItem() {}, removeItem() {}, length: 0, key() { return null; } };
const box = require('../../src/pkjs/bg-image/visible-box.js');
const factory = require('../../src/pkjs/bg-image/plugin-image.js').factory;

test('visible box per layout', () => {
  assert.deepStrictEqual(box.boxFor('digital', 'emery'), { y: 0, h: 152 });
  assert.deepStrictEqual(box.boxFor('digitalTop', 'emery'), { y: 0, h: 228 });
  assert.deepStrictEqual(box.boxFor('grid', 'emery'), { y: 0, h: 228 });
  assert.deepStrictEqual(box.boxFor('bigDigital', 'emery'), { y: 0, h: 228 });
});

test('a picture rendered for the Bar box is as tall as the box, not the screen', () => {
  const pi = factory({ w: 200, h: 228, round: false });
  const w = 40, h = 40, rgba = new Array(w * h * 4).fill(128);
  const img = { w, h, rgba, signature: 'x' };
  const full = pi.render(img, { fit: 'fill' });
  const bar = pi.render(img, { fit: 'fill', box: { y: 0, h: 152 } });
  assert.strictEqual(full.h, 228);
  assert.strictEqual(bar.w, 200);
  assert.strictEqual(bar.h, 152);
  assert.ok(bar.bytes.length < full.bytes.length * 0.7);
  const small = pi.render(img, { fit: '50', box: { y: 0, h: 152 } });
  assert.ok(small.h <= 152 && small.w <= 200);
});
