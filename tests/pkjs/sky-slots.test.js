// Planet and ISS complications are phone slots now (they used to be worked out on the watch from its clock).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const SRC = path.join(__dirname, '..', '..', 'src');
const PRIM = require(path.join(SRC, 'pkjs/config/primitive-ids-generated.js'));
const slots = require(path.join(SRC, 'pkjs/comms/phone-slots.js'));
const F = slots.FLAGS;

const H = 3600;
const day0 = Math.floor(Date.UTC(2026, 11, 10) / 1000);
const hh = (s) => { const d = new Date(s * 1000); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
function run(id, a, nowS, errorCode) {
  const c = { s: { errorCode: errorCode || 0, loc: '', w: {}, x: {}, a: a, fc: [] }, u: {}, nowMs: nowS * 1000, plugins: [] };
  const r = slots.compile([id], [0], c);
  assert.strictEqual(r.ids[0], PRIM.PRIM_PHONE_SLOT);
  const b = r.bytes, icon = !!(b[0] & F.ICON);
  return icon ? { icon: true, kind: b[2], color: b[1], flags: b[0] }
    : { icon: false, text: String.fromCharCode.apply(null, b.slice(3, 3 + b[2])), color: b[1], flags: b[0] };
}
// sun up 06:00..15:00 UTC; Venus up 14:00..20:00, Mars rises 22:00 (set 23:59 next day irrelevant), others none
const A = {
  sunRise: day0 + 6 * H, sunSet: day0 + 15 * H,
  pRise: [0, day0 + 14 * H, day0 + 22 * H, 0, 0], pSet: [0, day0 + 20 * H, day0 + 30 * H, 0, 0],
  issNext: day0 + 18 * H + 47 * 60, issErr: 0
};

test('visible planets: none in daylight, counted after dusk, margin around rise and set', () => {
  assert.strictEqual(run(PRIM.PRIM_PLANETS_VISIBLE_COUNT, A, day0 + 14.5 * H).text, '0 planets');   // Venus up but still day
  assert.strictEqual(run(PRIM.PRIM_PLANETS_VISIBLE_COUNT, A, day0 + 17 * H).text, '1 planet');
  assert.strictEqual(run(PRIM.PRIM_PLANETS_VISIBLE_VALUE, A, day0 + 17 * H).text, '1');
  assert.strictEqual(run(PRIM.PRIM_PLANETS_VISIBLE_COUNT, A, day0 + 22.5 * H).text, '1 planet');     // Venus set 20:00 + margin passed; Mars rose
  assert.strictEqual(run(PRIM.PRIM_PLANETS_VISIBLE_COUNT, A, day0 + 20 * H + 170).text, '1 planet'); // inside the 3-minute margin after set
});

test('next planet to rise', () => {
  assert.strictEqual(run(PRIM.PRIM_NEXT_PLANET_RISE, A, day0 + 12 * H).text, 'VEN ' + hh(A.pRise[1]));
  assert.strictEqual(run(PRIM.PRIM_NEXT_PLANET_NAME, A, day0 + 12 * H).text, 'VEN');
  assert.strictEqual(run(PRIM.PRIM_NEXT_PLANET_TIME, A, day0 + 12 * H).text, hh(A.pRise[1]));
  assert.strictEqual(run(PRIM.PRIM_NEXT_PLANET_NAME, A, day0 + 15 * H).text, 'MAR');
  assert.strictEqual(run(PRIM.PRIM_NEXT_PLANET_RISE, A, day0 + 23 * H).text, 'N/A');
});

test('errors are red ERR n, missing values grey', () => {
  const e = run(PRIM.PRIM_NEXT_PLANET_RISE, A, day0, 3);
  assert.strictEqual(e.text, 'ERR 3'); assert.strictEqual(e.color, 0xF0); assert.ok(e.flags & F.FORCE);
  const ic = run(PRIM.PRIM_PLANETS_VISIBLE_ICON, A, day0, 3);
  assert.ok(ic.icon); assert.strictEqual(ic.kind, 23); assert.strictEqual(ic.color, 0xF0);
});

test('ISS pass: time, icon, error and missing', () => {
  assert.strictEqual(run(PRIM.PRIM_ISS_NEXT_PASS, A, day0).text, hh(A.issNext));
  const ic = run(PRIM.PRIM_ISS_ICON, A, day0);
  assert.ok(ic.icon); assert.strictEqual(ic.kind, 25); assert.strictEqual(ic.color, 0xFF);
  assert.strictEqual(run(PRIM.PRIM_ISS_NEXT_PASS, Object.assign({}, A, { issErr: 4 }), day0).text, 'ERR 4');
  const none = run(PRIM.PRIM_ISS_NEXT_PASS, Object.assign({}, A, { issNext: 0 }), day0);
  assert.strictEqual(none.text, 'N/A'); assert.strictEqual(none.color, 0xEA);
});

test('nextChangeMs: earliest boundary ahead, then none', () => {
  const snap = slots.snapshot();
  const keep = snap.a; snap.a = A;
  try {
    assert.strictEqual(slots.nextChangeMs((day0 + 5 * H) * 1000), (day0 + 6 * H - 1800) * 1000 + 1000);
    assert.strictEqual(slots.nextChangeMs((day0 + 40 * H) * 1000), 0);
  } finally { snap.a = keep; }
});
