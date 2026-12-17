// Clock animation settings: per-layout style storage and what is sent to the watch.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const CODECS = path.join(__dirname, '../../src/pkjs/settings/settings-codecs.js');
function run(platformName, store, script) {
  const code = `
    const store = ${JSON.stringify(store)};
    global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; }, get length() { return Object.keys(store).length; }, key: i => Object.keys(store)[i] };
    global.Pebble = { getActiveWatchInfo: () => ({ platform: ${JSON.stringify(platformName)} }) };
    const c = require(${JSON.stringify(CODECS)});
    console.log(JSON.stringify(${script}));`;
  return JSON.parse(execFileSync(process.execPath, ['-e', code], { encoding: 'utf8' }).trim().split('\n').pop());
}

test('animation bit 4 survives the mode mask and the default style is the light one', () => {
  assert.strictEqual(run('emery', { CONFIG_STARTUP_CLOCK_ANIM_MODE: '6' }, 'c.startupClockAnimModeCode()'), 54);   // older page: one switch meant start and change
  assert.strictEqual(run('emery', { CONFIG_STARTUP_CLOCK_ANIM_MODE: '12' }, 'c.startupClockAnimModeCode()'), 4);   // new page: on time change only
  assert.strictEqual(run('emery', { CONFIG_STARTUP_CLOCK_ANIM_MODE: '24' }, 'c.startupClockAnimModeCode()'), 16);  // on start only
  assert.strictEqual(run('emery', {}, 'c.clockAnimStyleCode()'), 3);
  assert.strictEqual(run('emery', {}, 'c.startupClockAnimModeCode()'), 52);                                  // clock animation on by default
});

test('the stored style is sent; out of range falls back to the default', () => {
  assert.strictEqual(run('emery', { CONFIG_CLOCK_ANIM_STYLES: '8' }, 'c.clockAnimStyleCode()'), 8);
  // Random is the entry after the last real style; one past that is not valid
  assert.strictEqual(run('emery', { CONFIG_CLOCK_ANIM_STYLES: '25' }, 'c.clockAnimStyleCode()'), 25);
  assert.strictEqual(run('emery', { CONFIG_CLOCK_ANIM_STYLES: '26' }, 'c.clockAnimStyleCode()'), 3);
  assert.strictEqual(run('emery', { CONFIG_CLOCK_ANIM_STYLES: 'x' }, 'c.clockAnimStyleCode()'), 3);
});

test('when: every minute by default, hourly when chosen', () => {
  assert.strictEqual(run('emery', {}, 'c.clockAnimWhenCode()'), 1);      // every minute by default
  assert.strictEqual(run('emery', { CONFIG_CLOCK_ANIM_WHEN: '0' }, 'c.clockAnimWhenCode()'), 0);
  assert.strictEqual(run('emery', { CONFIG_CLOCK_ANIM_WHEN: '1' }, 'c.clockAnimWhenCode()'), 1);
  assert.strictEqual(run('emery', {}, 'c.clockAnimSpeedCode()'), 4);
  assert.strictEqual(run('emery', { CONFIG_CLOCK_ANIM_SPEED: '16' }, 'c.clockAnimSpeedCode()'), 16);
  assert.strictEqual(run('emery', { CONFIG_CLOCK_ANIM_SPEED: '1' }, 'c.clockAnimSpeedCode()'), 2);
});
