// Derived settings-page state
var presetsLookups = require('../presets-lookups');
var CORNER_CATEGORIES = presetsLookups.CORNER_CATEGORIES;
var EXAMPLE_STYLE_COUNT = Math.min(9, Object.keys(require('../example-style-presets')).length); // one button per preset, never more than 9
var platform = require('../platform');
var slotAvailability = require('../settings/slot-availability');
var EXAMPLE_STYLE_IMAGES = platform.shapeImages(require('../data/generated/example-style-images'));
var EXAMPLE_STYLE_PRESETS = require('../example-style-presets');

function deriveConfigState(current) {
  var testModeChecked = current.testMode ? 'checked' : '';
  var testDisabled = current.testMode ? '' : 'disabled';
  var rawLogEntries = current.rawMessageLog || [];
  var mostRecentRawChunk = rawLogEntries.length ? rawLogEntries[rawLogEntries.length - 1].dict : null;
  var debugTextareaInitial = (current.debugOverrideEnabled && current.debugOverrideData)
    ? current.debugOverrideData
    : (mostRecentRawChunk ? JSON.stringify(mostRecentRawChunk, null, 2) : '');
  var secondsChecked = current.showSeconds ? 'checked' : '';
  var cornerFontId = parseInt(current.cornerFont || '27', 10);

  // Pebble Round 2 (gabbro) has no heart-rate sensor: its two heart-rate contents (1, 100) are hidden there.
  var HR_CONTENT_IDS = [1, 100];
  var cornerCategoriesForClient = !platform.round ? CORNER_CATEGORIES : CORNER_CATEGORIES.map(function (cat) {
    var items = cat.items.filter(function (it) { return HR_CONTENT_IDS.indexOf(it.id) === -1; });
    return items.length === cat.items.length ? cat : { id: cat.id, label: cat.label, icon: cat.icon, items: items };
  });

  var exampleStylesButtonsHtml = '';
  for (var exStyleI = 1; exStyleI <= EXAMPLE_STYLE_COUNT; exStyleI++) {
    var exStyleImg = EXAMPLE_STYLE_IMAGES[String(exStyleI)];
    var exStyleHasPreset = EXAMPLE_STYLE_PRESETS[String(exStyleI)] != null;
    exampleStylesButtonsHtml +=
      '<button type="button" class="example-style-btn" onclick="openExampleStyleModal(' + exStyleI + ')"' +
      (exStyleHasPreset ? '' : ' disabled') + '>' +
      (exStyleImg
        ? '<img data-ex-img="' + exStyleI + '" alt="Example style ' + exStyleI + '">' // src is filled in by the page script (one copy of the data)
        : '<span class="example-style-btn-empty">' + exStyleI + '</span>') +
      '</button>';
  }
  var markerStyleNum = 3;
  var isBitmapMarkerStyle = false;
  var bitmapCornerOverride = false;

  var bottomStyleVal = 'grid';
  if (['digital', 'digitalTop', 'bigDigital', 'grid'].indexOf(bottomStyleVal) < 0) bottomStyleVal = 'digital';
  var digitalSidesVal = current.digitalSides || 'none';
  if (['none', 'left', 'right', 'both'].indexOf(digitalSidesVal) < 0) digitalSidesVal = 'none';
  var clockFontId = parseInt(current.clockFont != null ? current.clockFont : '8', 10);
  if (isNaN(clockFontId)) clockFontId = 8;

  var edgeAvail = slotAvailability.computeSlotAvailability(bottomStyleVal, digitalSidesVal, !!current.incompatibleSlots, !!platform.round, parseInt(current.gridRow3, 10) === 11);
  function hexFromPackedByte(byte) {
    var b = parseInt(byte, 10);
    if (isNaN(b)) return '#000000';
    var r2 = (b >> 4) & 3, g2 = (b >> 2) & 3, b2 = b & 3;
    function ch(v) { var h = (v * 85).toString(16); return h.length < 2 ? '0' + h : h; }
    return '#' + ch(r2) + ch(g2) + ch(b2);
  }
  function resolveInitialColors(bgByte, textByte, accentByte) {
    return {
      bg: hexFromPackedByte(bgByte),
      text: hexFromPackedByte(textByte),
      accent: hexFromPackedByte(accentByte)
    };
  }
  var initialColors = resolveInitialColors(current.customBg || '255', current.customText || '192', current.customAccent || '192');
  var initialNightColors = resolveInitialColors(current.nightCustomBg || '192', current.nightCustomText || '255', current.nightCustomAccent || '255');

  return {
    testModeChecked: testModeChecked,
    testDisabled: testDisabled,
    rawLogEntries: rawLogEntries,
    mostRecentRawChunk: mostRecentRawChunk,
    debugTextareaInitial: debugTextareaInitial,
    secondsChecked: secondsChecked,
    cornerFontId: cornerFontId,
    clockFontId: clockFontId,
    bottomStyleVal: bottomStyleVal,
    digitalSidesVal: digitalSidesVal,
    cornerCategoriesForClient: cornerCategoriesForClient,
    exampleStylesButtonsHtml: exampleStylesButtonsHtml,
    markerStyleNum: markerStyleNum,
    isBitmapMarkerStyle: isBitmapMarkerStyle,
    bitmapCornerOverride: bitmapCornerOverride,
    edgeAvail: edgeAvail,
    initialColors: initialColors,
    initialNightColors: initialNightColors
  };
}

module.exports = {
  EXAMPLE_STYLE_COUNT: EXAMPLE_STYLE_COUNT,
  deriveConfigState: deriveConfigState
};
