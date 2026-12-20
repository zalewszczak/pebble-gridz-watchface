// Hand-authored example styles for this watchface. Each entry is a set of settings-page element ids and
// values (the same keys "Style export" produces); applying one sets those controls; settings it does not list take their default (see withDefaults below).
// The thumbnails in resources/<shape>/example-styles/<n>.png are rendered from the settings-page preview by
// scripts/render-example-style-thumbs.js (needs Playwright) and embedded by generate-example-style-previews.js.
// Colours are Pebble 8-bit colour bytes (0xC0 | r<<4 | g<<2 | b): 192 black, 255 white, 240 red, 204 green,
// 195 blue, 252 yellow, 248 orange, 207 cyan, 194 dark blue, 213 dark grey.
var platform = require('./platform');

var BASE = {
  bottomStyleValue: 'grid', clockFont: '8', showSeconds: false, digitalSides: 'none',
  useCustomBg: false, useWeatherBg: false, usePluginBg: false, bgTranslucent: false,
  customBgValue: '192', customTextValue: '255', customAccentValue: '255',
  nightEnabled: false, incompatibleSlots: false, cornerFont: '27', outlineStyle: '0', weatherIconStyle: '1',
  stepGoal: '10000', shakeLabelSeconds: '3',
  // Animation section: the clock animates on every minute with the light style of each layout
  // (Bar/Top count + slide, Big odometer, Grid letter scramble: no extra RAM).
  startupClockAnimMode: '4', clockAnimCheck: true, startupFlipCheck: false, clockAnimStyles: '3', clockAnimWhen: '1', clockAnimSpeed: '4'
};
var SLOT_KEYS = ['cornerTL', 'cornerTR', 'cornerBL', 'cornerBR', 'upperMiddleLine1', 'upperMiddleLine2',
  'bottomMiddleLine1', 'bottomMiddleLine2', 'middleLeftLine1', 'middleLeftLine2', 'middleRightLine1', 'middleRightLine2'];

// spec.slots: { slotKey: [contentId, colourIndex] }
function build(spec) {
  var o = {}, k;
  for (k in BASE) o[k] = BASE[k];
  for (k in spec.set) o[k] = spec.set[k];
  SLOT_KEYS.forEach(function (key) {
    var v = (spec.slots && spec.slots[key]) || [0, 0];
    var contentKey = (key.indexOf('corner') === 0) ? key : key + 'Content';
    o[contentKey] = String(v[0]);
    o[key + 'Color'] = String(v[1]);
    o[key + 'CustomPrims'] = '';
    o[key + 'Shake'] = '0';
    o[key + 'BigIcon'] = '0';
  });
  return o;
}

var SPECS = [
  { title: 'Green grid', description: 'Four-by-four character grid: time, weekday, day and month.',
    set: { bottomStyleValue: 'grid', clockFont: '8', customTextValue: '204', customAccentValue: '204' },
    slots: { cornerTL: [10, 0], cornerTR: [73, 0] } },
  { title: 'Outlined grid', description: 'Grid over a picture; the background-colour outline keeps the characters readable.',
    set: { bottomStyleValue: 'grid', clockFont: '6', outlineStyle: '1', useCustomBg: true, bgSource: 'p:1', customBgValue: '192',
           customTextValue: '255', customAccentValue: '255' },
    slots: { cornerBL: [10, 0], cornerBR: [73, 0] } }
];

// Styles exported from the settings page (Style export) as they were: example-style-exports.json, in this order.
var EXPORTS = require('./example-style-exports.json');

function make() {
  var out = {}, n = 0;
  SPECS.forEach(function (spec) {
    out[String(++n)] = { title: spec.title, description: spec.description, preset: build(spec) };
    if (spec.plugins) out[String(n)].plugins = spec.plugins;
  });
  EXPORTS.forEach(function (e) {
    if (e.roundOnly && !platform.round) return; // a style made for the round screen is not offered on emery
    // roundPreset replaces the preset on round watches only (the square one does not fit the round screen).
    out[String(++n)] = { title: e.title, description: e.description, preset: (platform.round && e.roundPreset) || e.preset };
  });
  return out;
}

// A style should describe the whole look: settings an example does not mention take the page's default instead of
// keeping whatever the previous style left behind (background source, icon rows, animation, grid colours...).
var DEFAULTS = require('./example-style-defaults.json');
function withDefaults(presets) {
  Object.keys(presets).forEach(function (n) {
    var p = presets[n].preset;
    if (!p) return;
    Object.keys(DEFAULTS).forEach(function (k) { if (!(k in p)) p[k] = DEFAULTS[k]; });
  });
  return presets;
}

module.exports = withDefaults(make());
