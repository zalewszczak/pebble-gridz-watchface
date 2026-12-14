'use strict';
// The settings page is one big generated string: a stray quote breaks it without any other test noticing.
const test = require('node:test');
const assert = require('node:assert');

test('config-page.js loads and builds html with every clock animation style entry', () => {
  global.Pebble = { getActiveWatchInfo: () => ({ platform: 'emery' }) };
  global.localStorage = { getItem: () => null, setItem() {}, removeItem() {}, length: 0, key() { return null; } };
  const { buildConfigHtml } = require('../../src/pkjs/config-page.js');
  const html = buildConfigHtml({ bottomStyle: 'grid', startupClockAnimMode: '4', clockAnimStyles: '', liveMode: false });
  assert.ok(html.includes('id="clockAnimCheck"'));
  for (const name of ['Card deal', 'RGB split', 'Rotozoom', 'Melt', 'Iris', 'CRT', 'Twister', 'Chroma wave', 'Colour wipes', 'Copper bars']) {
    assert.ok(html.includes('n: "' + name + '"'), 'missing style ' + name);
  }
});
