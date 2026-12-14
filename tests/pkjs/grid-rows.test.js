// Grid rows that need phone data: temperature, conditions, altitude (4 characters each, 12 bytes in total).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');
const SRC = path.join(__dirname, '..', '..', 'src');
const slots = require(path.join(SRC, 'pkjs/comms/phone-slots.js'));

function texts(w, x, u, nowMs, a) {
  const c = { s: { errorCode: 0, loc: '', w: w || {}, x: x || {}, a: a || {}, fc: [] }, u: Object.assign({ temp: 0, alt: 0 }, u), plugins: [],
    nowMs: nowMs === undefined ? new Date(2026, 11, 12, 12, 0, 0).getTime() : nowMs }; // noon unless a test says otherwise
  const b = slots.gridTexts(c);
  assert.strictEqual(b.length, 12);
  const s = String.fromCharCode.apply(null, b);
  return [s.slice(0, 4), s.slice(4, 8), s.slice(8, 12)];
}

test('no data: dashes', () => {
  assert.deepStrictEqual(texts(), ['----', '----', '----']);
});

test('temperature: plus and two digits (three digits from 100), or minus and two digits, then the unit', () => {
  assert.strictEqual(texts({ tempC: 23.4 })[0], '+23C');
  assert.strictEqual(texts({ tempC: 0 })[0], '+00C');
  assert.strictEqual(texts({ tempC: 99.4 })[0], '+99C');
  assert.strictEqual(texts({ tempC: 100 })[0], '100C');
  assert.strictEqual(texts({ tempC: -5 })[0], '-05C');
  assert.strictEqual(texts({ tempC: 21 }, {}, { temp: 1 })[0], '+69F');
  assert.strictEqual(texts({ tempC: 21 }, {}, { temp: 2 })[0], '294K');
  assert.strictEqual(texts({ tempC: -150 })[0], '-99C');
});

test('conditions: four-letter abbreviations', () => {
  const c = (cond, cloud) => texts({ cond, cloud })[1];
  assert.strictEqual(c(0, 5), 'SUN ');
  assert.strictEqual(c(0, 40), 'PCLD');
  assert.strictEqual(c(0, 75), 'CLDY');
  assert.strictEqual(c(0, 95), 'OVRC');
  assert.strictEqual(c(1, 0), 'FOG ');
  assert.strictEqual(c(2, 0), 'RAIN');
  assert.strictEqual(c(3, 0), 'SNOW');
  assert.strictEqual(c(4, 0), 'STRM');
});

test('conditions: a clear sky at night says CLR, not SUN', () => {
  const at = (h, a) => texts({ cond: 0, cloud: 5 }, {}, {}, new Date(2026, 11, 12, h, 0, 0).getTime(), a)[1];
  assert.strictEqual(at(12), 'SUN ');                 // no sun times: plain 7-19 h split
  assert.strictEqual(at(23), 'CLR ');
  assert.strictEqual(at(3), 'CLR ');
  const rise = Math.floor(new Date(2026, 11, 12, 7, 45, 0).getTime() / 1000), set = Math.floor(new Date(2026, 11, 12, 16, 30, 0).getTime() / 1000);
  assert.strictEqual(at(17, { sunRise: rise, sunSet: set }), 'SUN ');   // within the 30 min dusk window
  assert.strictEqual(at(18, { sunRise: rise, sunSet: set }), 'CLR ');   // after dusk, though before 19:00
  // clouds still win over the day/night split
  assert.strictEqual(texts({ cond: 0, cloud: 40 }, {}, {}, new Date(2026, 11, 12, 23, 0, 0).getTime())[1], 'PCLD');
});

test('altitude: 3 digits, from 1000 thousands and tenths with K', () => {
  const a = (altM, alt) => texts({}, { altM }, { alt })[2];
  assert.strictEqual(a(85, 0), '085M');
  assert.strictEqual(a(2452, 0), '2K5M');
  assert.strictEqual(a(1712, 1), '5K6F');     // 5617 ft
  assert.strictEqual(a(100, 1), '328F');
  assert.strictEqual(a(1000, 0), '1K0M');
  assert.strictEqual(a(8849, 0), '8K8M');
  assert.strictEqual(a(20000, 0), '9K9M');
  assert.strictEqual(a(-12, 0), '-12M');
});

test('settings blob: the phone sends exactly the entries the watch decoder lists', () => {
  const dec = fs.readFileSync(path.join(SRC, 'c/comms/comms_decoder.c'), 'utf8');
  const table = dec.slice(dec.indexOf('SETTINGS_BLOB_OFFSETS[]'), dec.indexOf('};', dec.indexOf('SETTINGS_BLOB_OFFSETS[]')));
  const watch = (table.match(/offsetof\(/g) || []).length;
  const enc = fs.readFileSync(path.join(SRC, 'pkjs/comms/message-encoder.js'), 'utf8');
  const arr = enc.slice(enc.indexOf("dict['SETTINGS_U8_BLOB'] = ["), enc.indexOf('];', enc.indexOf("dict['SETTINGS_U8_BLOB'] = [")));
  const phone = arr.replace(/\/\/.*$/gm, '').replace(/primitiveTightMask\(\) & 255, \(primitiveTightMask\(\) >> 8\) & 255/, 'a(), b()').match(/\w+\.?\w*\(\d?\)/g) || [];
  assert.strictEqual(phone.length, watch);
});
