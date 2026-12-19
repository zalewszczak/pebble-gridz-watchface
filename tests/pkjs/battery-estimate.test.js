const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { estimateBatteryUsage: est, primitiveKinds } = require(path.join(__dirname, '../../src/pkjs/settings/battery-estimate.js'));

// The calibration below is the gabbro (round) one; the square watches scale it down (last test).
const ENV = { round: true, avail: {}, primSeq: {}, primKind: {}, aqiPrims: [], issPrims: [], auroraPrims: [] };
// The model still contains the Bar/Top branches (not reachable in this watchface); the tests of those use them explicitly.
const run = (s) => est(Object.assign({ CONFIG_BOTTOM_STYLE: 'digital' }, s || {}), ENV);
const row = (r, id) => r.rows.find((x) => x.id === id);

test('defaults: the minute redraw, sensors and a refresh already cost something ("low", 4 segments)', () => {
  const r = run();
  assert.strictEqual(r.segments, 4);
  assert.strictEqual(r.label, 'low');
  assert.ok(row(r, 'base') && row(r, 'layout') && row(r, 'bg_fill'));
  assert.ok(r.total > 20 && r.total < 60);
});

test('layout costs: Grid and Big Digital cost more than Bar / Top, seconds only exist in Bar / Top', () => {
  const bar = row(run({ CONFIG_BOTTOM_STYLE: 'digital' }), 'layout').raw;
  assert.ok(row(run({ CONFIG_BOTTOM_STYLE: 'grid' }), 'layout').raw > bar);
  assert.ok(row(run({ CONFIG_BOTTOM_STYLE: 'bigDigital' }), 'layout').raw > bar);
  assert.ok(!row(run({ CONFIG_BOTTOM_STYLE: 'grid', CONFIG_SHOW_SECONDS: 'true' }), 'seconds'));
});

test('clock outline: Big Digital pays more, and nothing when the digits are translucent', () => {
  const big = row(run({ CONFIG_BOTTOM_STYLE: 'bigDigital', CONFIG_OUTLINE_ENABLED: '2' }), 'clock_outline').raw;
  const thin = row(run({ CONFIG_BOTTOM_STYLE: 'digital', CONFIG_OUTLINE_ENABLED: '1' }), 'clock_outline').raw;
  assert.ok(big > thin);
  assert.ok(!row(run({ CONFIG_BOTTOM_STYLE: 'bigDigital', CONFIG_OUTLINE_ENABLED: '2', CONFIG_BIG_DIGIT_TRANSPARENT: 'true' }), 'clock_outline'));
});

test('second hand dominates and pushes the estimate to 1 segment', () => {
  const r = run({ CONFIG_SHOW_SECONDS: 'true' });
  assert.strictEqual(r.segments, 1);
  assert.strictEqual(r.rows[0].id, 'seconds');
  assert.ok(r.raw > 100);
  assert.ok(Math.abs(r.rows.reduce((a, x) => a + x.pct, 0) - 100) < 1e-6, 'scaled to 100%');
});

test('rows are sorted from the most taxing', () => {
  const r = run({ CONFIG_SHOW_SECONDS: 'true', CONFIG_HAND_HOUR_OUTLINE_ENABLED: 'true' });
  for (let i = 1; i < r.rows.length; i++) assert.ok(r.rows[i - 1].raw >= r.rows[i].raw);
});

test('battery saver reduces the seconds cost', () => {
  const a = run({ CONFIG_SHOW_SECONDS: 'true' });
  const b = run({ CONFIG_SHOW_SECONDS: 'true', CONFIG_BATTERY_SAVER_ENABLED: 'true' });
  assert.ok(b.raw < a.raw);
});

test('thick outline costs more than thin', () => {
  const thin = run({ CONFIG_HAND_HOUR_OUTLINE_ENABLED: 'true', CONFIG_OUTLINE_ENABLED: '1' });
  const thick = run({ CONFIG_HAND_HOUR_OUTLINE_ENABLED: 'true', CONFIG_OUTLINE_ENABLED: '2' });
  assert.ok(row(thick, 'hand_outline').raw > row(thin, 'hand_outline').raw);
});

test('shorter refresh interval costs more', () => {
  const slow = run({ CONFIG_UPDATE_MINS: '180' });
  const fast = run({ CONFIG_UPDATE_MINS: '15' });
  assert.ok(fast.raw > slow.raw);
});

test('hourly vibration adds a row', () => {
  const r = run({ CONFIG_HOURLY_VIBE_MODE: '1', CONFIG_HOURLY_VIBE_START_TIME: '08:00', CONFIG_HOURLY_VIBE_END_TIME: '20:00' });
  assert.ok(r.rows.some((x) => /vib/i.test(x.id)));
});

test('segment thresholds', () => {
  const f = (t) => (t < 20 ? 5 : t < 40 ? 4 : t < 60 ? 3 : t < 80 ? 2 : 1);
  assert.strictEqual(f(19.9), 5);
  assert.strictEqual(f(20), 4);
  assert.strictEqual(f(79.9), 2);
  assert.strictEqual(f(80), 1);
  const r = run({ CONFIG_SHOW_SECONDS: 'true' });
  assert.strictEqual(r.segments, f(r.total));
});

test('primitiveKinds classifies primitives', () => {
  const k = primitiveKinds({});
  assert.ok(k && typeof k === "object");
});

test('seconds always carry at least 60% of the total', () => {
  const heavy = { CONFIG_SHOW_SECONDS: 'true', CONFIG_HAND_HOUR_OUTLINE_ENABLED: 'true', CONFIG_HAND_MIN_OUTLINE_ENABLED: 'true',
    CONFIG_HAND_HOUR_TRANSLUCENT: 'true', CONFIG_UPDATE_MINS: '15', CONFIG_OUTLINE_ENABLED: '2', CONFIG_USE_CUSTOM_BG: 'true', CONFIG_BG_TRANSLUCENT: 'true' };
  const r = run(heavy);
  assert.ok(row(r, 'seconds').pct >= 59.99, String(row(r, 'seconds').pct));
  const c = run({ CONFIG_SHOW_SECONDS: 'true' });
  assert.ok(row(c, 'seconds').pct >= 59.99);
});

test('smooth second hand on shake with the second hand off only costs the animation time, not a live second hand', () => {
  const off = run({ CONFIG_SHAKE_ANIM_MODE: '1' });
  assert.ok(row(off, 'shake_smooth'));
  assert.ok(!row(off, 'seconds'));
  assert.ok(!off.secondsLive);
});

test('startup complication animation is listed on its own', () => {
  assert.ok(row(run({ CONFIG_STARTUP_CLOCK_ANIM_MODE: '2' }), 'startup_flip'));
  assert.ok(!row(run({ CONFIG_STARTUP_CLOCK_ANIM_MODE: '2' }), 'startup_hands'));
  assert.ok(row(run({ CONFIG_STARTUP_CLOCK_ANIM_MODE: '1' }), 'startup_hands'));
});

test('battery saver off adds a penalty of roughly 12% of battery life', () => {
  const on = run({ CONFIG_BATTERY_SAVER_ENABLED: 'true' });
  const off = run({ CONFIG_BATTERY_SAVER_ENABLED: 'false' });
  assert.ok(!row(on, 'no_saver'));
  assert.ok(row(off, 'no_saver'));
  const d = off.reduction - on.reduction;
  assert.ok(d > 9 && d < 15, String(d));
});

test('battery life reduction: seconds 50-65%, never reaches 100%, row cuts add up', () => {
  const sec = run({ CONFIG_SHOW_SECONDS: 'true' });
  assert.ok(sec.reduction > 50 && sec.reduction < 65, String(sec.reduction));
  assert.ok(run().reduction < 35);
  const sum = sec.rows.reduce((a, x) => a + x.cut, 0);
  assert.ok(Math.abs(sum - sec.reduction) < 1e-6);
  const huge = est({ CONFIG_SHOW_SECONDS: 'true', CONFIG_UPDATE_MINS: '5', CONFIG_OUTLINE_ENABLED: '2' }, ENV);
  assert.ok(huge.reduction < 100);
});

test('emery shows about 50% where gabbro shows about 70% for the same load', () => {
  const heavy = { CONFIG_SHOW_SECONDS: 'true', CONFIG_BATTERY_SAVER_ENABLED: 'false', CONFIG_BOTTOM_STYLE: 'digitalTop' };   // not Bar: round Bar adds its arc
  const round = est(heavy, ENV);
  const square = est(heavy, Object.assign({}, ENV, { round: false }));
  assert.ok(Math.abs(square.reduction / round.reduction - 5 / 7) < 1e-9);
  assert.ok(square.reduction < round.reduction);
  assert.ok(square.reduction > 35 && square.reduction < 60, String(square.reduction));
  const sumCuts = square.rows.reduce((a, r) => a + r.cut, 0);
  assert.ok(Math.abs(sumCuts - square.reduction) < 1e-6);
});

test('clock animation cost follows the Duration setting and the battery saver', () => {
  const base = { CONFIG_STARTUP_CLOCK_ANIM_MODE: '4', CONFIG_CLOCK_ANIM_WHEN: '1' };
  const cost = (extra) => row(run(Object.assign({}, base, extra)), 'clock_anim').raw;
  const slow = cost({ CONFIG_CLOCK_ANIM_SPEED: '8' });
  const normal = cost({ CONFIG_CLOCK_ANIM_SPEED: '4' });
  const fast = cost({ CONFIG_CLOCK_ANIM_SPEED: '2' });
  assert.ok(fast < normal && normal < slow);
  // square screens scale with the length, the round one a bit faster than that and costs more for the same Duration
  const sq = (extra) => row(est(Object.assign({ CONFIG_BOTTOM_STYLE: 'digital' }, base, extra), Object.assign({}, ENV, { round: false })), 'clock_anim').raw;
  assert.ok(Math.abs(sq({ CONFIG_CLOCK_ANIM_SPEED: '8' }) / sq({ CONFIG_CLOCK_ANIM_SPEED: '4' }) - 2) < 0.01);
  if (ENV.round) {
    assert.ok(Math.abs(slow / normal - Math.pow(2, 1.25)) < 0.01);
    assert.ok(normal > sq({ CONFIG_CLOCK_ANIM_SPEED: '4' }));
  } else {
    assert.ok(Math.abs(slow / normal - 2) < 0.01);
  }
  assert.ok(cost({ CONFIG_CLOCK_ANIM_WHEN: '0' }) < normal);
  assert.ok(cost({ CONFIG_BATTERY_SAVER_ENABLED: 'true' }) < normal);
});

test('a shake-only seconds complication does not count as an all-day seconds redraw', () => {
  const env = Object.assign({}, ENV, { avail: { upper: true }, primSeq: { 5: [1] }, primKind: { 1: ['t', 'seconds'] } });
  const base = { CONFIG_BOTTOM_STYLE: 'grid', CONFIG_UPPER_MIDDLE_LINE1_CONTENT: '5' };
  const always = est(Object.assign({ CONFIG_UPPER_MIDDLE_LINE1_SHAKE: '0' }, base), env);
  const onShake = est(Object.assign({ CONFIG_UPPER_MIDDLE_LINE1_SHAKE: '1' }, base), env);
  assert.ok(always.rows.find((x) => x.id === 'seconds_comp'));
  assert.ok(!onShake.rows.find((x) => x.id === 'seconds_comp'));
  assert.ok(onShake.rows.find((x) => x.id === 'shake_seconds'));
  assert.ok(onShake.total < always.total / 2);
});
