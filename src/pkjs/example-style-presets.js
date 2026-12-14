// Hand-authored example styles for this watchface. Each entry is a set of settings-page element ids and
// values (the same keys "Style export" produces); applying one sets those controls and leaves everything else.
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
    slots: { cornerBL: [10, 0], cornerBR: [73, 0] } },
  { title: 'Paper', description: 'Dark serif digits on a light background with a red accent.',
    set: { clockFont: '43', customBgValue: '255', customTextValue: '192', customAccentValue: '240', outlineStyle: '0' },
    slots: { bottomMiddleLine1: [105, 1], cornerTR: [23, 1], cornerBR: [22, 1] } },
  { title: 'Night shift', description: 'Dim red digits on black for the bedside table; seconds off, nothing else.',
    set: { clockFont: '54', customTextValue: '224', customAccentValue: '224', showSeconds: false },
    slots: { bottomMiddleLine1: [12, 0] } }
];

function make() {
  var out = {};
  SPECS.forEach(function (spec, i) {
    out[String(i + 1)] = { title: spec.title, description: spec.description, preset: build(spec) };
    if (spec.plugins) out[String(i + 1)].plugins = spec.plugins;
  });
  return out;
}

module.exports = make();
