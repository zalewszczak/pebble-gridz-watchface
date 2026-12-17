'use strict';
// The Grid contents popup (four scroll wheels) keeps the old hidden fields, so presets and the watch message are unchanged.
const test = require('node:test');
const assert = require('node:assert');

function page(platform, current) {
  global.Pebble = { getActiveWatchInfo: () => ({ platform }) };
  global.localStorage = { getItem: () => null, setItem() {}, removeItem() {}, length: 0, key() { return null; } };
  Object.keys(require.cache).forEach((k) => { if (k.includes('/src/pkjs/')) delete require.cache[k]; });
  return require('../../src/pkjs/config-page.js').buildConfigHtml(Object.assign({ bottomStyle: 'grid', liveMode: false }, current));
}

test('grid popup: button, popup body, four hidden row fields and four timezone dropdowns', () => {
  const html = page('emery', { gridRow0: '0', gridRow1: '1', gridRow2: '9', gridRow3: '3', gridTz2: '4' });
  assert.ok(html.includes("openRelocPopup('grid')"));
  assert.ok(html.includes('id="subsec-grid"'));
  assert.ok(html.includes('id="gridThumbCanvas"'));
  for (let r = 0; r < 4; r++) {
    assert.ok(html.includes('<input type="hidden" id="gridRow' + r + '"'), 'hidden gridRow' + r);
    assert.ok(html.includes('<select id="gridTz' + r + '"'), 'gridTz' + r);
    assert.ok(!html.includes('<select id="gridRow' + r + '"'), 'old dropdown gridRow' + r + ' still there');
  }
  assert.ok(html.includes('<input type="hidden" id="gridRow2" value="9">'));
  // only a Timezone row shows its zone dropdown
  assert.ok(/id="gridTz2"[^>]*style="[^"]*"/.test(html) && !/id="gridTz2"[^>]*display:none/.test(html));
  assert.ok(/id="gridTz0"[^>]*display:none/.test(html));
});

test('grid popup: wheel values in the requested order, heart rate only where there is a sensor', () => {
  const grid = require('../../src/pkjs/config/config-grid.js');
  const labels = (p) => { page(p, {}); return require('../../src/pkjs/config/config-grid.js').wheelTypes().map((t) => t[1]); };
  const emery = labels('emery'), gabbro = labels('gabbro');
  assert.deepStrictEqual(gabbro, ['CLOCK', 'WEEKDAY', 'MONTHDAY', 'MONTHNAME', 'DATE', 'STEPS', 'TEMPERATURE', 'CONDITIONS', 'TIMEZONE', 'ALTITUDE', 'OFF']);
  assert.deepStrictEqual(emery.filter((l) => l !== 'HEART RATE'), gabbro);
  assert.ok(grid.gridScript().includes('"TEMPERATURE"'));
});
