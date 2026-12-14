'use strict';
// Sunrise / sunset come from the weather plugin (what Pebble OS shows too); our own calculation is the fallback.
const test = require('node:test');
const assert = require('node:assert');
global.localStorage = { getItem: () => null, setItem() {}, removeItem() {}, length: 0, key() { return null; } };
global.Pebble = { getActiveWatchInfo: () => ({ platform: 'emery' }) };
const ws = require('../../src/pkjs/weather/weather-source.js');
const geometry = require('../../src/pkjs/astronomy/geometry.js');

const now = new Date(2026, 11, 10, 12, 0, 0);
const day = n => new Date(2026, 11, 10 + n, 0, 0, 0).getTime();
const at = (n, h, m) => day(n) + (h * 60 + m) * 60000;
function plugin(extra) {
  return Object.assign({ temperature: { numericValue: { value: 5, unit: 'C' } } }, extra);
}
test('plugin sun times of today and tomorrow are taken from the daily series', () => {
  const w = plugin({
    daily_sunrise: { series: { timestamp: { values: [at(0, 7, 34) / 1000, at(1, 7, 35) / 1000] }, start: day(0) / 1000, stepSec: 86400 } },
    daily_sunset: { series: { timestamp: { values: [at(0, 16, 1) / 1000, at(1, 16, 1) / 1000] }, start: day(0) / 1000, stepSec: 86400 } }
  });
  const snap = ws.buildSnapshot(w, null, now);
  assert.ok(snap.sunTimes, 'sunTimes present');
  assert.strictEqual(snap.sunTimes.todayRise.getTime(), at(0, 7, 34));
  assert.strictEqual(snap.sunTimes.todaySet.getTime(), at(0, 16, 1));
  assert.strictEqual(snap.sunTimes.tomorrowRise.getTime(), at(1, 7, 35));
});
test('plain sunrise / sunset properties are placed on the right day', () => {
  const w = plugin({ sunrise: { timestamp: { value: at(1, 7, 35) / 1000 } }, sunset: { timestamp: { value: at(0, 16, 1) / 1000 } } });
  const snap = ws.buildSnapshot(w, null, now);
  assert.strictEqual(snap.sunTimes.todayRise, null);
  assert.strictEqual(snap.sunTimes.todaySet.getTime(), at(0, 16, 1));
  assert.strictEqual(snap.sunTimes.tomorrowRise.getTime(), at(1, 7, 35));
});
test('no plugin sun data: sunTimes is null and our own calculation is used', () => {
  assert.strictEqual(ws.buildSnapshot(plugin({}), null, now).sunTimes, null);
});
test('own calculation counts the Sun on the horizon at -0.833 degrees (a few minutes later than 0)', () => {
  const d = new Date(2026, 11, 10, 0, 0, 0);
  const geo = g => g.sunAlt;
  const a = geometry.findRiseSet(d, 48.2, 16.37, geo), b = geometry.findRiseSet(d, 48.2, 16.37, geo, -0.833);
  assert.ok(b.rise < a.rise && b.set > a.set, 'sunrise earlier and sunset later');
  const mins = (b.set - a.set) / 60000;
  assert.ok(mins > 3 && mins < 10, 'difference ' + mins);
});
