// Converts saved CONFIG_* settings into validated numeric values and byte
var settings = require('./settings');
var platform = require('../platform');
var slotAvailability = require('./slot-availability');
var getSetting = settings.getSetting;
var presetsLookups = require('../presets-lookups');
var MAX_FEATURES = presetsLookups.MAX_FEATURES;
var FONT_MAX_CONTENT_ID = presetsLookups.FONT_MAX_CONTENT_ID;
var MARKER_STYLE_PRESET_FIELDS = {}; // analog marker presets removed; the wire slots are kept with defaults

// Fonts that are not part of this watchface (Silkscreen 49 was retired earlier): a saved choice falls back to Gothic 32 (id 3).
var DROPPED_FONTS = [32, 33, 41, 45, 49, 100, 101, 102, 103, 104, 105, 106];
function retiredFont(id) { return DROPPED_FONTS.indexOf(id) >= 0 ? 3 : id; }
function clampFontId(v) { return retiredFont(clampInt(v, 0, FONT_MAX_CONTENT_ID, 1)); }

function tempUnitCode() {
  var v = getSetting('CONFIG_TEMP_UNIT', 'C');
  if (v === 'F') return 1;
  if (v === 'K') return 2;
  return 0;
}

function windSpeedUnitCode() {
  var v = getSetting('CONFIG_WIND_SPEED_UNIT', 'kmh');
  if (v === 'mph') return 1;
  if (v === 'ms') return 2;
  if (v === 'kn') return 3;
  return 0;
}

function showSecondsCode() {
  return (getSetting('CONFIG_SHOW_SECONDS', 'false') === 'true') ? 1 : 0;
}

function customColorByte(key, fallbackByte) {
  var v = parseInt(getSetting(key, String(fallbackByte)), 10);
  if (isNaN(v) || v < 0 || v > 255) return fallbackByte;
  return v;
}
function customBgByte() { return customColorByte('CONFIG_CUSTOM_BG', 0xFF); }
function customTextByte() { return customColorByte('CONFIG_CUSTOM_TEXT', 0xC0); }
function customAccentByte() { return customColorByte('CONFIG_CUSTOM_ACCENT', 0xC0); }

function nightSchemeEnabledCode() {
  return getSetting('CONFIG_NIGHT_ENABLED', 'false') === 'true' ? 1 : 0;
}
function nightCustomBgByte() { return customColorByte('CONFIG_NIGHT_CUSTOM_BG', 0xC0); }
function nightCustomTextByte() { return customColorByte('CONFIG_NIGHT_CUSTOM_TEXT', 0xFF); }
function nightCustomAccentByte() { return customColorByte('CONFIG_NIGHT_CUSTOM_ACCENT', 0xFF); }

function weatherIconStyleCode() {
  var id = parseInt(getSetting('CONFIG_WEATHER_ICON_STYLE', '1'), 10);
  if (isNaN(id) || id < 0 || id > 2) id = 1;
  return id;
}
function aqiUnitCode() {
  var id = parseInt(getSetting('CONFIG_AQI_UNIT', '0'), 10);
  if (isNaN(id) || id < 0 || id > 1) id = 0;
  return id;
}
function altitudeUnitCode() {
  var id = parseInt(getSetting('CONFIG_ALTITUDE_UNIT', '0'), 10);
  if (isNaN(id) || id < 0 || id > 1) id = 0;
  return id;
}

function shakeSecondsCode() {
  var secs = parseInt(getSetting('CONFIG_SHAKE_LABEL_SECONDS', '3'), 10);
  if (isNaN(secs) || secs < 1) secs = 1;
  if (secs > 30) secs = 30;
  return secs;
}

function shadowTranslucentCode() { return getSetting('CONFIG_SHADOW_TRANSLUCENT', 'true') === 'true' ? 1 : 0; }
function shadowAngleCode() { return clampInt(getSetting('CONFIG_SHADOW_ANGLE', '120'), 0, 359, 120); }

var MARKER_STYLE_CUSTOM = 8;
var MARKER_STYLE_DEFAULT = 3;
function storedMarkerStyleId() {
  var id = parseInt(getSetting('CONFIG_BIG_ANALOG_MARKER_STYLE', String(MARKER_STYLE_DEFAULT)), 10);
  if (isNaN(id) || id < 0 || id > 20) id = MARKER_STYLE_DEFAULT;
  return id;
}
function activeMarkerPresetFields() {
  return MARKER_STYLE_PRESET_FIELDS[String(storedMarkerStyleId())] || null;
}
function bigAnalogMarkerStyleCode() {
  var id = storedMarkerStyleId();
  return MARKER_STYLE_PRESET_FIELDS[String(id)] ? MARKER_STYLE_CUSTOM : id;
}
function bitmapMarkerInvertCode() { return getSetting('CONFIG_BITMAP_MARKER_INVERT', 'false') === 'true' ? 1 : 0; }


function drawFeaturesBeneathHandsCode() { return getSetting('CONFIG_DRAW_FEATURES_BENEATH_HANDS', 'false') === 'true' ? 1 : 0; }

var MARKER_BORDER_MIN = 0, MARKER_BORDER_MAX = 100;
function clampInt(v, lo, hi, fallback) {
  var n = parseInt(v, 10);
  if (isNaN(n)) return fallback;
  if (n < lo) return lo;
  if (n > hi) return hi;
  return n;
}
var CUSTOM_MARKER_KEY_FIELDS = {
  CONFIG_MARKER_TEXT_TARGET: ['text', 'Target'],
  CONFIG_MARKER_TEXT_FONT: ['text', 'Font'],
  CONFIG_MARKER_TEXT_OFFSET: ['text', 'Offset'],
  CONFIG_MARKER_TEXT_HOUR_MASK: ['text', 'HourMask'],
  CONFIG_MARKER_TEXT_SEC_MASK: ['text', 'SecMask'],
  CONFIG_MARKER_TEXT_ROMAN: ['text', 'Roman']
};
['hour', 'sec'].forEach(function (kind) {
  ['Style', 'Thickness', 'InnerThickness', 'InnerEcc', 'OuterEcc', 'InnerBorder', 'OuterBorder', 'Translucent', 'Color'].forEach(function (field) {
    var key = 'CONFIG_CUSTOM_' + (kind === 'hour' ? 'HOUR' : 'SEC') + '_' + field.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase();
    CUSTOM_MARKER_KEY_FIELDS[key] = [kind, field];
  });
});
function customMarkerSetting(key, fallback) {
  var preset = activeMarkerPresetFields();
  var where = CUSTOM_MARKER_KEY_FIELDS[key];
  if (preset && where) return preset[where[0]][where[1]];
  return getSetting(key, fallback);
}
function customMarkerStyleCode(key, fallback) { return clampInt(customMarkerSetting(key, fallback), 0, 4, fallback); }
function customMarkerBorderCode(key, fallback) { return clampInt(customMarkerSetting(key, fallback), MARKER_BORDER_MIN, MARKER_BORDER_MAX, fallback); }

function customHourStyleCode() { return customMarkerStyleCode('CONFIG_CUSTOM_HOUR_STYLE', 0); }
function customHourThicknessCode() { return clampInt(customMarkerSetting('CONFIG_CUSTOM_HOUR_THICKNESS', '3'), 0, 20, 3); }
function customHourInnerThicknessCode() { return clampInt(customMarkerSetting('CONFIG_CUSTOM_HOUR_INNER_THICKNESS', '3'), 1, 20, 3); }
function customHourInnerEccCode() { return clampInt(customMarkerSetting('CONFIG_CUSTOM_HOUR_INNER_ECC', platform.eccDefault), 0, 100, parseInt(platform.eccDefault, 10)); }
function customHourOuterEccCode() { return clampInt(customMarkerSetting('CONFIG_CUSTOM_HOUR_OUTER_ECC', platform.eccDefault), 0, 100, parseInt(platform.eccDefault, 10)); }
function customHourInnerBorderCode() { return customMarkerBorderCode('CONFIG_CUSTOM_HOUR_INNER_BORDER', 20); }
function customHourOuterBorderCode() {
  var outer = customMarkerBorderCode('CONFIG_CUSTOM_HOUR_OUTER_BORDER', 100);
  var inner = customHourInnerBorderCode();
  return outer < inner ? inner : outer;
}
function customHourTranslucentCode() { return customMarkerSetting('CONFIG_CUSTOM_HOUR_TRANSLUCENT', 'false') === 'true' ? 1 : 0; }
function customHourColorCode() { return clampInt(customMarkerSetting('CONFIG_CUSTOM_HOUR_COLOR', '0'), 0, 2, 0); }
function customSecStyleCode() { return customMarkerStyleCode('CONFIG_CUSTOM_SEC_STYLE', 0); }
function customSecThicknessCode() { return clampInt(customMarkerSetting('CONFIG_CUSTOM_SEC_THICKNESS', '1'), 0, 10, 1); }
function customSecInnerThicknessCode() { return clampInt(customMarkerSetting('CONFIG_CUSTOM_SEC_INNER_THICKNESS', '1'), 1, 10, 1); }
function customSecInnerEccCode() { return clampInt(customMarkerSetting('CONFIG_CUSTOM_SEC_INNER_ECC', platform.eccDefault), 0, 100, parseInt(platform.eccDefault, 10)); }
function customSecOuterEccCode() { return clampInt(customMarkerSetting('CONFIG_CUSTOM_SEC_OUTER_ECC', platform.eccDefault), 0, 100, parseInt(platform.eccDefault, 10)); }
function customSecInnerBorderCode() { return customMarkerBorderCode('CONFIG_CUSTOM_SEC_INNER_BORDER', 70); }
function customSecOuterBorderCode() {
  var outer = customMarkerBorderCode('CONFIG_CUSTOM_SEC_OUTER_BORDER', 100);
  var inner = customSecInnerBorderCode();
  return outer < inner ? inner : outer;
}
function customSecTranslucentCode() { return customMarkerSetting('CONFIG_CUSTOM_SEC_TRANSLUCENT', 'false') === 'true' ? 1 : 0; }
function customSecColorCode() { return clampInt(customMarkerSetting('CONFIG_CUSTOM_SEC_COLOR', '0'), 0, 2, 0); }
function markerTextTargetCode() { return clampInt(customMarkerSetting('CONFIG_MARKER_TEXT_TARGET', '0'), 0, 2, 0); }
function markerTextFontCode() { return retiredFont(clampInt(customMarkerSetting('CONFIG_MARKER_TEXT_FONT', '0'), 0, FONT_MAX_CONTENT_ID, 0)); }
function markerTextOffsetCode() { return clampInt(customMarkerSetting('CONFIG_MARKER_TEXT_OFFSET', '0'), -50, 50, 0); }
function markerTextHourMaskCode() { return clampInt(customMarkerSetting('CONFIG_MARKER_TEXT_HOUR_MASK', '4095'), 0, 4095, 4095); }
function markerTextSecMaskCode() { return clampInt(customMarkerSetting('CONFIG_MARKER_TEXT_SEC_MASK', '4095'), 0, 4095, 4095); }
function markerTextRomanCode() { return customMarkerSetting('CONFIG_MARKER_TEXT_ROMAN', 'false') === 'true' ? 1 : 0; }

function handStyleFieldCode(key, fallback) { return clampInt(getSetting(key, fallback), 0, 10, fallback); }
function handColorFieldCode(key, fallback) { return clampInt(getSetting(key, fallback), 0, 2, fallback); }
function handMainColorFieldCode(key, fallback) { return clampInt(getSetting(key, fallback), 0, 3, fallback); }
function handOutlineEnabledCode(key) { return getSetting(key, 'false') === 'true' ? 1 : 0; }
function handTranslucentCode(key) { return getSetting(key, 'false') === 'true' ? 1 : 0; }
function handShadowEnabledCode(key) { return getSetting(key, 'false') === 'true' ? 1 : 0; }
function handShadowDistanceCode(key) { return clampInt(getSetting(key, '2'), 1, 5, 2); }
function handMiddleOffsetCode(key) { return clampInt(getSetting(key, '0'), -40, 80, 0); }
function handSecondaryWidthCode(key) { return clampInt(getSetting(key, '6'), 1, 40, 6); }
function handHollowCode(key) { return getSetting(key, 'false') === 'true' ? 1 : 0; }
function handHollowThicknessCode(key) { return clampInt(getSetting(key, '1'), 1, 40, 1); }

function handHourStyleCode() { return handStyleFieldCode('CONFIG_HAND_HOUR_STYLE', 1); }
function handHourWidthCode() { return clampInt(getSetting('CONFIG_HAND_HOUR_WIDTH', '12'), 1, 40, 12); }
function handHourLengthCode() { return clampInt(getSetting('CONFIG_HAND_HOUR_LENGTH', '51'), 10, 100, 51); }
function handHourBackOffsetCode() { return clampInt(getSetting('CONFIG_HAND_HOUR_BACK_OFFSET', '0'), -40, 40, 0); }
function handHourMiddleOffsetCode() { return handMiddleOffsetCode('CONFIG_HAND_HOUR_MIDDLE_OFFSET'); }
function handHourSecondaryWidthCode() { return handSecondaryWidthCode('CONFIG_HAND_HOUR_SECONDARY_WIDTH'); }
function handHourColorCode() { return handMainColorFieldCode('CONFIG_HAND_HOUR_COLOR', 0); }
function handHourOutlineEnabledCode() { return handOutlineEnabledCode('CONFIG_HAND_HOUR_OUTLINE_ENABLED'); }
function handHourOutlineColorCode() { return handColorFieldCode('CONFIG_HAND_HOUR_OUTLINE_COLOR', 0); }
function handHourTranslucentCode() { return handTranslucentCode('CONFIG_HAND_HOUR_TRANSLUCENT'); }
function handHourShadowEnabledCode() { return handShadowEnabledCode('CONFIG_HAND_HOUR_SHADOW_ENABLED'); }
function handHourShadowDistanceCode() { return handShadowDistanceCode('CONFIG_HAND_HOUR_SHADOW_DISTANCE'); }
function handHourHollowCode() { return handHollowCode('CONFIG_HAND_HOUR_HOLLOW'); }
function handHourHollowThicknessCode() { return handHollowThicknessCode('CONFIG_HAND_HOUR_HOLLOW_THICKNESS'); }

function handMinStyleCode() { return handStyleFieldCode('CONFIG_HAND_MIN_STYLE', 1); }
function handMinWidthCode() { return clampInt(getSetting('CONFIG_HAND_MIN_WIDTH', '18'), 1, 40, 18); }
function handMinLengthCode() { return clampInt(getSetting('CONFIG_HAND_MIN_LENGTH', '78'), 10, 100, 78); }
function handMinBackOffsetCode() { return clampInt(getSetting('CONFIG_HAND_MIN_BACK_OFFSET', '0'), -40, 40, 0); }
function handMinMiddleOffsetCode() { return handMiddleOffsetCode('CONFIG_HAND_MIN_MIDDLE_OFFSET'); }
function handMinSecondaryWidthCode() { return handSecondaryWidthCode('CONFIG_HAND_MIN_SECONDARY_WIDTH'); }
function handMinColorCode() { return handMainColorFieldCode('CONFIG_HAND_MIN_COLOR', 0); }
function handMinOutlineEnabledCode() { return handOutlineEnabledCode('CONFIG_HAND_MIN_OUTLINE_ENABLED'); }
function handMinOutlineColorCode() { return handColorFieldCode('CONFIG_HAND_MIN_OUTLINE_COLOR', 0); }
function handMinTranslucentCode() { return handTranslucentCode('CONFIG_HAND_MIN_TRANSLUCENT'); }
function handMinShadowEnabledCode() { return handShadowEnabledCode('CONFIG_HAND_MIN_SHADOW_ENABLED'); }
function handMinShadowDistanceCode() { return handShadowDistanceCode('CONFIG_HAND_MIN_SHADOW_DISTANCE'); }
function handMinHollowCode() { return handHollowCode('CONFIG_HAND_MIN_HOLLOW'); }
function handMinHollowThicknessCode() { return handHollowThicknessCode('CONFIG_HAND_MIN_HOLLOW_THICKNESS'); }

function handSecStyleCode() { return handStyleFieldCode('CONFIG_HAND_SEC_STYLE', 0); }
function handSecWidthCode() { return clampInt(getSetting('CONFIG_HAND_SEC_WIDTH', '2'), 1, 40, 2); }
function handSecLengthCode() { return clampInt(getSetting('CONFIG_HAND_SEC_LENGTH', '85'), 10, 100, 85); }
function handSecBackOffsetCode() { return clampInt(getSetting('CONFIG_HAND_SEC_BACK_OFFSET', '0'), -40, 40, 0); }
function handSecMiddleOffsetCode() { return handMiddleOffsetCode('CONFIG_HAND_SEC_MIDDLE_OFFSET'); }
function handSecSecondaryWidthCode() { return handSecondaryWidthCode('CONFIG_HAND_SEC_SECONDARY_WIDTH'); }
function handSecColorCode() { return handMainColorFieldCode('CONFIG_HAND_SEC_COLOR', 1); }
function handSecOutlineEnabledCode() { return handOutlineEnabledCode('CONFIG_HAND_SEC_OUTLINE_ENABLED'); }
function handSecOutlineColorCode() { return handColorFieldCode('CONFIG_HAND_SEC_OUTLINE_COLOR', 0); }
function handSecTranslucentCode() { return handTranslucentCode('CONFIG_HAND_SEC_TRANSLUCENT'); }
function handSecShadowEnabledCode() { return handShadowEnabledCode('CONFIG_HAND_SEC_SHADOW_ENABLED'); }
function handSecShadowDistanceCode() { return handShadowDistanceCode('CONFIG_HAND_SEC_SHADOW_DISTANCE'); }
function handSecHollowCode() { return handHollowCode('CONFIG_HAND_SEC_HOLLOW'); }
function handSecHollowThicknessCode() { return handHollowThicknessCode('CONFIG_HAND_SEC_HOLLOW_THICKNESS'); }

function centerCircleRadiusCode() { return clampInt(getSetting('CONFIG_CENTER_CIRCLE_RADIUS', '3'), 0, 30, 3); }
// 0 = no outline, else the outline colour (0 main, 1 accent, 2 background) + 1.
function centerCircleOutlineCode() {
  var v = getSetting('CONFIG_CENTER_CIRCLE_OUTLINE', 'off');
  return v === 'off' ? 0 : clampInt(v, 0, 2, 0) + 1;
}
function centerCircleColorCode() { return handColorFieldCode('CONFIG_CENTER_CIRCLE_COLOR', 0); }

// The edge-line settings are stored under their plain keys (Gridz has a single context; Modern kept a second
// set of keys for its analog dial).
function dualContextSetting(baseKey, fallback) {
  return getSetting(baseKey, fallback);
}
// Which complication lines the current layout offers (shared with the page and the preview: settings/slot-availability.js).
function dualContextAvail() {
  var style = getSetting('CONFIG_BOTTOM_STYLE', 'grid');
  return slotAvailability.computeSlotAvailability(style,
    getSetting('CONFIG_DIGITAL_SIDES', 'none'), getSetting('CONFIG_INCOMPATIBLE_SLOTS', 'false') === 'true', !!platform.round, gridRowCode(3) === 11);
}
function dualContextVisible(edgeKey) {
  return !!dualContextAvail()[edgeKey];
}
function analogEdgeAvailability() {
  return {
    upper: dualContextVisible('upper'), upper2: dualContextVisible('upper2'),
    bottom: dualContextVisible('bottom'), bottom2: dualContextVisible('bottom2'),
    left: dualContextVisible('left'), right: dualContextVisible('right')
  };
}

// Unified font ids (src/c/fonts/font_lookup.c). 8 = Leco XL, the main clock's default.
function clockFontCode() {
  return retiredFont(clampInt(getSetting('CONFIG_CLOCK_FONT', '8'), 0, FONT_MAX_CONTENT_ID, 8));
}
function incompatibleSlotsCode() { return getSetting('CONFIG_INCOMPATIBLE_SLOTS', 'false') === 'true' ? 1 : 0; }
// The single bottom_style byte the watch reads (see feature_layout.h): Bar 0/2/3/4 (sides none/right/left/both),
// Top = the same + 5, Big Digital 10, Grid 11. On B&W watches Big Digital is sent as Grid.
function bottomStyleCode() { return 11; }   // grid only

function upperMiddleLine1ContentCode() {
  var id = parseInt(dualContextSetting('CONFIG_UPPER_MIDDLE_LINE1_CONTENT', '0'), 10);
  if (isNaN(id) || id < 0 || id > MAX_FEATURES) id = 0;
  if (!dualContextVisible('upper')) return 0;
  return id;
}
function upperMiddleLine1ColorModeCode() {
  var id = parseInt(dualContextSetting('CONFIG_UPPER_MIDDLE_LINE1_COLOR', '0'), 10);
  if (isNaN(id) || id < 0 || id > 3) id = 0;
  if (!dualContextVisible('upper')) return 0;
  return id;
}
function upperMiddleLine2ContentCode() {
  var id = parseInt(dualContextSetting('CONFIG_UPPER_MIDDLE_LINE2_CONTENT', '0'), 10);
  if (isNaN(id) || id < 0 || id > MAX_FEATURES) id = 0;
  if (!dualContextVisible('upper2')) return 0;
  return id;
}
function upperMiddleLine2ColorModeCode() {
  var id = parseInt(dualContextSetting('CONFIG_UPPER_MIDDLE_LINE2_COLOR', '0'), 10);
  if (isNaN(id) || id < 0 || id > 3) id = 0;
  if (!dualContextVisible('upper2')) return 0;
  return id;
}
function bottomMiddleLine1ContentCode() {
  var id = parseInt(dualContextSetting('CONFIG_BOTTOM_MIDDLE_LINE1_CONTENT', '105'), 10);
  if (isNaN(id) || id < 0 || id > MAX_FEATURES) id = 0;
  if (!dualContextVisible('bottom')) return 0;
  return id;
}
function bottomMiddleLine1ColorModeCode() {
  var id = parseInt(dualContextSetting('CONFIG_BOTTOM_MIDDLE_LINE1_COLOR', '0'), 10);
  if (isNaN(id) || id < 0 || id > 3) id = 0;
  if (!dualContextVisible('bottom')) return 0;
  return id;
}
function bottomMiddleLine2ContentCode() {
  var id = parseInt(getSetting('CONFIG_BOTTOM_MIDDLE_LINE2_CONTENT', '0'), 10);
  if (isNaN(id) || id < 0 || id > MAX_FEATURES) id = 0;
  if (!analogEdgeAvailability().bottom2) return 0;
  return id;
}
function bottomMiddleLine2ColorModeCode() {
  var id = parseInt(getSetting('CONFIG_BOTTOM_MIDDLE_LINE2_COLOR', '0'), 10);
  if (isNaN(id) || id < 0 || id > 3) id = 0;
  if (!analogEdgeAvailability().bottom2) return 0;
  return id;
}
function middleLeftLine1ContentCode() {
  var id = parseInt(dualContextSetting('CONFIG_MIDDLE_LEFT_LINE1_CONTENT', '0'), 10);
  if (isNaN(id) || id < 0 || id > MAX_FEATURES) id = 0;
  if (!dualContextVisible('left')) return 0;
  return id;
}
function middleLeftLine1ColorModeCode() {
  var id = parseInt(dualContextSetting('CONFIG_MIDDLE_LEFT_LINE1_COLOR', '0'), 10);
  if (isNaN(id) || id < 0 || id > 3) id = 0;
  if (!dualContextVisible('left')) return 0;
  return id;
}
function middleLeftLine2ContentCode() {
  var id = parseInt(dualContextSetting('CONFIG_MIDDLE_LEFT_LINE2_CONTENT', '0'), 10);
  if (isNaN(id) || id < 0 || id > MAX_FEATURES) id = 0;
  if (!dualContextVisible('left')) return 0;
  return id;
}
function middleLeftLine2ColorModeCode() {
  var id = parseInt(dualContextSetting('CONFIG_MIDDLE_LEFT_LINE2_COLOR', '0'), 10);
  if (isNaN(id) || id < 0 || id > 3) id = 0;
  if (!dualContextVisible('left')) return 0;
  return id;
}
function middleRightLine1ContentCode() {
  var id = parseInt(dualContextSetting('CONFIG_MIDDLE_RIGHT_LINE1_CONTENT', '0'), 10);
  if (isNaN(id) || id < 0 || id > MAX_FEATURES) id = 0;
  if (!dualContextVisible('right')) return 0;
  return id;
}
function middleRightLine1ColorModeCode() {
  var id = parseInt(dualContextSetting('CONFIG_MIDDLE_RIGHT_LINE1_COLOR', '0'), 10);
  if (isNaN(id) || id < 0 || id > 3) id = 0;
  if (!dualContextVisible('right')) return 0;
  return id;
}
function middleRightLine2ContentCode() {
  var id = parseInt(dualContextSetting('CONFIG_MIDDLE_RIGHT_LINE2_CONTENT', '0'), 10);
  if (isNaN(id) || id < 0 || id > MAX_FEATURES) id = 0;
  if (!dualContextVisible('right')) return 0;
  return id;
}
function middleRightLine2ColorModeCode() {
  var id = parseInt(dualContextSetting('CONFIG_MIDDLE_RIGHT_LINE2_COLOR', '0'), 10);
  if (isNaN(id) || id < 0 || id > 3) id = 0;
  if (!dualContextVisible('right')) return 0;
  return id;
}

function drawDebugCode() { return getSetting('CONFIG_DRAW_DEBUG', 'false') === 'true' ? 1 : 0; }
function hourlyVibeModeCode() { return clampInt(getSetting('CONFIG_HOURLY_VIBE_MODE', '0'), 0, 2, 0); }
function hourlyVibeIntervalMinCode() { return clampInt(getSetting('CONFIG_HOURLY_VIBE_INTERVAL_MIN', '30'), 1, 180, 30); }
function btLostVibeCode() { return clampInt(getSetting('CONFIG_BT_LOST_VIBE', '0'), 0, 3, 0); }
// Vibration pattern: 0=short, 1=double, 2=long, 3=off (3 keeps the values stored before "Off" existed valid).
function hourlyVibePatternCode() { return clampInt(getSetting('CONFIG_HOURLY_VIBE_PATTERN', '0'), 0, 3, 0); }
// Beeps (watches with a speaker): 0=off, 1=short, 2=long, 3=double.
var beepOptions = require('../config/beep-options');
function hourlyVibeSoundCode() {
  var v = clampInt(getSetting('CONFIG_HOURLY_VIBE_SOUND', '0'), 0, 255, 0);
  return beepOptions.isValid(beepOptions.HOURLY, v) ? v : 0;
}
function btLostBeepCode() {
  var v = clampInt(getSetting('CONFIG_BT_LOST_BEEP', '0'), 0, 255, 0);
  return beepOptions.isValid(beepOptions.DISCONNECT, v) ? v : 0;
}
// 10-100 percent in steps of 10, default 50.
function beepVolumeCode() {
  var v = clampInt(getSetting('CONFIG_BEEP_VOLUME', '50'), 10, 100, 50);
  return Math.round(v / 10) * 10;
}
function minutesSinceMidnight(hhmm) {
  var parts = String(hhmm || '00:00').split(':');
  var h = clampInt(parts[0], 0, 23, 0), m = clampInt(parts[1], 0, 59, 0);
  return h * 60 + m;
}
function hourlyVibeStartMinCode() { return minutesSinceMidnight(getSetting('CONFIG_HOURLY_VIBE_START_TIME', '00:00')); }
function hourlyVibeEndMinCode() { return minutesSinceMidnight(getSetting('CONFIG_HOURLY_VIBE_END_TIME', '00:00')); }
function hourlyVibeDaysMaskCode() { return clampInt(getSetting('CONFIG_HOURLY_VIBE_DAYS_MASK', '127'), 0, 127, 127); }
function hourlyVibeOverrideQuietCode() { return getSetting('CONFIG_HOURLY_VIBE_OVERRIDE_QUIET', 'true') === 'true' ? 1 : 0; }
function startupClockAnimModeCode() {
  var v = parseInt(getSetting('CONFIG_STARTUP_CLOCK_ANIM_MODE', '4'), 10);
  if (isNaN(v)) v = 4;
  // 2 complications flip on start, 4 animate the clock when the time changes, 16 animate it on start, 32 animate it when other Grid rows change (8 marks a page that has
  // both switches; older settings had one switch for both, so 4 alone then also means "on start")
  if ((v & 4) && !(v & 8)) v |= 16 | 32;
  return v & 54;
}
// Clock animation style per layout, stored as "bar,top,big,grid". The style numbers mean something different in each
// layout (see CLOCK_ANIM_STYLES in config-page.js and clock_anim.h on the watch); the watch only gets the active one.
var CLOCK_ANIM_LAYOUT_INDEX = { grid: 0 };
// One more than the real styles: wire value 0 is "Random" (a different style at every animation), 1..25 the real ones.
var CLOCK_ANIM_STYLE_COUNT = [26];
// The light style (no picture capture, no extra RAM): letter scramble.
var CLOCK_ANIM_STYLE_DEFAULT = [3];
function clockAnimStylesList() {
  var parts = String(getSetting('CONFIG_CLOCK_ANIM_STYLES', '')).split(',');
  var out = [];
  for (var i = 0; i < 1; i++) {
    var v = parseInt(parts[i], 10);
    out.push((isNaN(v) || v < 0 || v >= CLOCK_ANIM_STYLE_COUNT[i]) ? CLOCK_ANIM_STYLE_DEFAULT[i] : v);
  }
  return out;
}
function clockAnimStyleCode() {
  return clockAnimStylesList()[0];
}
// 0 = on start and every hour, 1 = on start and every minute
// Length of one clock animation in half seconds: 2 (1 s, quick) ... 16 (8 s), default 4 (2 s).
function clockAnimSpeedCode() { return clampInt(getSetting('CONFIG_CLOCK_ANIM_SPEED', '4'), 2, 16, 4); }
function clockAnimWhenCode() { return getSetting('CONFIG_CLOCK_ANIM_WHEN', '1') === '0' ? 0 : 1; }

// Several animations (settings page popup): mode 1 = one style (CONFIG_CLOCK_ANIM_STYLES), 2 = cycle through the selected
// ones in order, 3 = pick one of the selected at random. A page saved before the popup existed has no mode: its style 0
// ("Random") then means mode 3 with every style selected.
// CONFIG_CLOCK_ANIM_SEL lists the selected real styles of each layout (0-based, layouts divided by "|").
function clockAnimLayoutIdx() {
  return 0;
}
function clockAnimModeValue() {
  var m = String(getSetting('CONFIG_CLOCK_ANIM_MODE', ''));
  if (m === '1' || m === '2' || m === '3') return m;
  return clockAnimStyleCode() === 0 ? '3' : '1';
}
function clockAnimSelection() {
  var li = clockAnimLayoutIdx();
  var parts = String(getSetting('CONFIG_CLOCK_ANIM_SEL', '')).split('|');
  var real = CLOCK_ANIM_STYLE_COUNT[li] - 1, out = [];
  String(parts[li] || '').split(',').forEach(function (x) {
    var v = parseInt(x, 10);
    if (!isNaN(v) && v >= 0 && v < real && out.indexOf(v) < 0) out.push(v);
  });
  return out.sort(function (a, b) { return a - b; });
}
function clockAnimOrderCode() {
  var m = clockAnimModeValue();
  if (m === '3') return 2;                                   // random (no selection = every style)
  return (m === '2' && clockAnimSelection().length > 1) ? 1 : 0;
}
function clockAnimMaskBytes() {
  var bytes = [0, 0, 0, 0];
  if (clockAnimOrderCode() === 0) return bytes;
  clockAnimSelection().forEach(function (v) { bytes[v >> 3] |= 1 << (v & 7); });
  return bytes;
}
// The page raises this each time its play button asks the watch to demonstrate the style now chosen (0 = no request).
function clockAnimPlayCode() { return clampInt(getSetting('CONFIG_CLOCK_ANIM_PLAY', '0'), 0, 255, 0); }
// Grid layout rows (see grid_display.c): row type 0-10, or 11 = OFF for the last row (default = the classic Grid: clock, weekday, day, month) and the
// timezone index 0-18 used when the row shows a timezone.
function gridRowCode(i) {
  var v = parseInt(getSetting('CONFIG_GRID_ROW_' + i, String(i)), 10);
  if (v === 11) return i === 3 ? 11 : i;   // 11 = OFF, last row only: a three-row grid
  return (v >= 0 && v <= 10) ? v : i;
}
// Grid row colour: 0 main, 1 accent, 2 background, 3 custom (gridCustomCode = a Pebble colour byte, white by default).
function gridColorCode(i) {
  var v = parseInt(getSetting('CONFIG_GRID_COLOR_' + i, '0'), 10);
  return (v >= 0 && v <= 3) ? v : 0;
}
function gridCustomCode(i) {
  var v = parseInt(getSetting('CONFIG_GRID_CUSTOM_' + i, '255'), 10);
  return (v >= 0 && v <= 255) ? v : 255;
}
function gridTzCode(i) {
  var v = parseInt(getSetting('CONFIG_GRID_TZ_' + i, '0'), 10);
  return (v >= 0 && v <= 18) ? v : 0;
}
// The watch only needs to know whether the ring is on: 0 off, 1 weather, 2 calendar. Everything that decides
// what it looks like is built on the phone (border/border-data.js) and sent as BORDER_DATA.
function borderWeatherModeCode() { return 0; } // border ring removed; the wire slot is kept
function borderWeatherSchemeCode() {
  var v = parseInt(getSetting('CONFIG_BORDER_WEATHER_SCHEME', '0'), 10);
  return (v === 1 || v === 2) ? v : 0;
}
function borderWeatherShakeCode() { return getSetting('CONFIG_BORDER_WEATHER_SHAKE', 'false') === 'true' ? 1 : 0; }
function borderWeatherSemiCode() { return getSetting('CONFIG_BORDER_WEATHER_SEMI', 'false') === 'true' ? 1 : 0; }
function bgTranslucentCode() { return getSetting('CONFIG_BG_TRANSLUCENT', 'false') === 'true' ? 1 : 0; }
function shakeHandsTranslucentCode() { return getSetting('CONFIG_SHAKE_HANDS_TRANSLUCENT', 'false') === 'true' ? 1 : 0; }
function borderWeatherPxCode() {
  var v = parseInt(getSetting('CONFIG_BORDER_WEATHER_PX', '8'), 10);
  if (isNaN(v)) v = 8;
  return Math.max(2, Math.min(40, v));
}
function bgAnimModeCode() {
  var v = parseInt(getSetting('CONFIG_BG_ANIM_MODE', '0'), 10);
  return (v === 1 || v === 2) ? v : 0;
}
function shakeAnimModeCode() {
  var v = parseInt(getSetting('CONFIG_SHAKE_ANIM_MODE', '0'), 10);
  if (isNaN(v)) return 0;
  // stored bits: 1 smooth second hand, 2 all complications flip, 8 only the "show on shake" ones flip -> watch bits 0, 1, 2
  return (v & 3) | ((v & 8) ? 4 : 0);
}
function outlineEnabledCode() {
  var raw = getSetting('CONFIG_OUTLINE_ENABLED', '1');
  if (raw === 'true') return 1;
  if (raw === 'false') return 0;
  var v = parseInt(raw, 10);
  return [0, 1, 2].indexOf(v) === -1 ? 1 : v;
}
function batterySaverEnabledCode() { return getSetting('CONFIG_BATTERY_SAVER_ENABLED', 'false') === 'true' ? 1 : 0; }
var DEFAULT_CORNER_FONT = 27;
function cornerFontCode() {
  return retiredFont(clampInt(getSetting('CONFIG_CORNER_FONT', String(DEFAULT_CORNER_FONT)), 0, FONT_MAX_CONTENT_ID, DEFAULT_CORNER_FONT));
}

var EDGE_CUSTOM_PRIMS_SLOTS = [
  { key: 'CONFIG_UPPER_MIDDLE_LINE1_CUSTOM_PRIMS', dual: true, edge: 'upper' },
  { key: 'CONFIG_UPPER_MIDDLE_LINE2_CUSTOM_PRIMS', dual: true, edge: 'upper' },
  { key: 'CONFIG_BOTTOM_MIDDLE_LINE1_CUSTOM_PRIMS', dual: true, edge: 'bottom' },
  { key: 'CONFIG_BOTTOM_MIDDLE_LINE2_CUSTOM_PRIMS', dual: false, edge: 'bottom' },
  { key: 'CONFIG_MIDDLE_LEFT_LINE1_CUSTOM_PRIMS', dual: true, edge: 'left' },
  { key: 'CONFIG_MIDDLE_LEFT_LINE2_CUSTOM_PRIMS', dual: true, edge: 'left' },
  { key: 'CONFIG_MIDDLE_RIGHT_LINE1_CUSTOM_PRIMS', dual: true, edge: 'right' },
  { key: 'CONFIG_MIDDLE_RIGHT_LINE2_CUSTOM_PRIMS', dual: true, edge: 'right' }
];
function edgeCustomPrimsStrings() {
  return EDGE_CUSTOM_PRIMS_SLOTS.map(function (def) {
    if (def.dual) {
      if (!dualContextVisible(def.edge)) return '';
      return String(dualContextSetting(def.key, '') || '');
    }
    if (!analogEdgeAvailability()[def.edge]) return '';
    return String(getSetting(def.key, '') || '');
  });
}
function cornerContentBytes() {
  var keys = ['CONFIG_CORNER_TL', 'CONFIG_CORNER_TR', 'CONFIG_CORNER_BL', 'CONFIG_CORNER_BR'];
  return keys.map(function (k) {
    var id = parseInt(getSetting(k, '0'), 10);
    if (isNaN(id) || id < 0 || id > MAX_FEATURES) id = 0;
    return id;
  });
}
function cornerColorModeBytes() {
  var keys = ['CONFIG_CORNER_TL_COLOR', 'CONFIG_CORNER_TR_COLOR', 'CONFIG_CORNER_BL_COLOR', 'CONFIG_CORNER_BR_COLOR'];
  return keys.map(function (k) {
    var id = parseInt(getSetting(k, '0'), 10);
    if (isNaN(id) || id < 0 || id > 3) id = 0;
    return id;
  });
}
function dailyStepGoalValue() {
  var v = parseInt(getSetting('CONFIG_STEP_GOAL', '10000'), 10);
  if (isNaN(v) || v < 1000) v = 10000;
  if (v > 60000) v = 60000;
  return v;
}

var SHAKE_ONLY_SETTINGS = [
  'CONFIG_UPPER_MIDDLE_LINE1_SHAKE',
  'CONFIG_UPPER_MIDDLE_LINE2_SHAKE',
  'CONFIG_BOTTOM_MIDDLE_LINE1_SHAKE',
  'CONFIG_BOTTOM_MIDDLE_LINE2_SHAKE',
  'CONFIG_MIDDLE_LEFT_LINE1_SHAKE',
  'CONFIG_MIDDLE_LEFT_LINE2_SHAKE',
  'CONFIG_MIDDLE_RIGHT_LINE1_SHAKE',
  'CONFIG_MIDDLE_RIGHT_LINE2_SHAKE',
  'CONFIG_CORNER_TL_SHAKE',
  'CONFIG_CORNER_TR_SHAKE',
  'CONFIG_CORNER_BL_SHAKE',
  'CONFIG_CORNER_BR_SHAKE',
];
function shakeOnlyMaskCode() {
  var mask = 0;
  for (var i = 0; i < SHAKE_ONLY_SETTINGS.length; i++) {
    if (getSetting(SHAKE_ONLY_SETTINGS[i], '0') === '1') mask |= (1 << i);
  }
  return mask;
}

var BIG_ICON_SETTINGS = [
  'CONFIG_UPPER_MIDDLE_LINE1_BIG_ICON',
  'CONFIG_UPPER_MIDDLE_LINE2_BIG_ICON',
  'CONFIG_BOTTOM_MIDDLE_LINE1_BIG_ICON',
  'CONFIG_BOTTOM_MIDDLE_LINE2_BIG_ICON',
  'CONFIG_MIDDLE_LEFT_LINE1_BIG_ICON',
  'CONFIG_MIDDLE_LEFT_LINE2_BIG_ICON',
  'CONFIG_MIDDLE_RIGHT_LINE1_BIG_ICON',
  'CONFIG_MIDDLE_RIGHT_LINE2_BIG_ICON',
  'CONFIG_CORNER_TL_BIG_ICON',
  'CONFIG_CORNER_TR_BIG_ICON',
  'CONFIG_CORNER_BL_BIG_ICON',
  'CONFIG_CORNER_BR_BIG_ICON',
];
function bigIconMaskCode() {
  var mask = 0;
  for (var i = 0; i < BIG_ICON_SETTINGS.length; i++) {
    if (getSetting(BIG_ICON_SETTINGS[i], '0') === '1') mask |= (1 << i);
  }
  return mask;
}

var ICON_ROW_SETTINGS = [
  'CONFIG_UPPER_MIDDLE_LINE1_ICON_ROW',
  'CONFIG_UPPER_MIDDLE_LINE2_ICON_ROW',
  'CONFIG_BOTTOM_MIDDLE_LINE1_ICON_ROW',
  'CONFIG_BOTTOM_MIDDLE_LINE2_ICON_ROW',
  'CONFIG_MIDDLE_LEFT_LINE1_ICON_ROW',
  'CONFIG_MIDDLE_LEFT_LINE2_ICON_ROW',
  'CONFIG_MIDDLE_RIGHT_LINE1_ICON_ROW',
  'CONFIG_MIDDLE_RIGHT_LINE2_ICON_ROW',
  'CONFIG_CORNER_TL_ICON_ROW',
  'CONFIG_CORNER_TR_ICON_ROW',
  'CONFIG_CORNER_BL_ICON_ROW',
  'CONFIG_CORNER_BR_ICON_ROW',
];
// '' = automatic: on for the round watch's middle-left / middle-right rows (slots 4-7), which have always drawn their icon above / below the text
function iconRowMaskCode() {
  var mask = 0;
  for (var i = 0; i < ICON_ROW_SETTINGS.length; i++) {
    var v = getSetting(ICON_ROW_SETTINGS[i], '');
    if (v === '1' || (v !== '0' && platform.round && i >= 4 && i <= 7)) mask |= (1 << i);
  }
  return mask;
}

module.exports = {
  shakeOnlyMaskCode: shakeOnlyMaskCode,
  iconRowMaskCode: iconRowMaskCode,
  bigIconMaskCode: bigIconMaskCode,
  edgeCustomPrimsStrings: edgeCustomPrimsStrings,
  EDGE_CUSTOM_PRIMS_SLOTS: EDGE_CUSTOM_PRIMS_SLOTS,
  clampFontId: clampFontId,
  tempUnitCode: tempUnitCode,
  windSpeedUnitCode: windSpeedUnitCode,
  showSecondsCode: showSecondsCode,
  customColorByte: customColorByte,
  customBgByte: customBgByte,
  customTextByte: customTextByte,
  customAccentByte: customAccentByte,
  nightSchemeEnabledCode: nightSchemeEnabledCode,
  nightCustomBgByte: nightCustomBgByte,
  nightCustomTextByte: nightCustomTextByte,
  nightCustomAccentByte: nightCustomAccentByte,
  weatherIconStyleCode: weatherIconStyleCode,
  aqiUnitCode: aqiUnitCode,
  altitudeUnitCode: altitudeUnitCode,
  shakeSecondsCode: shakeSecondsCode,
  shadowTranslucentCode: shadowTranslucentCode,
  shadowAngleCode: shadowAngleCode,
  bigAnalogMarkerStyleCode: bigAnalogMarkerStyleCode,
  drawFeaturesBeneathHandsCode: drawFeaturesBeneathHandsCode,
  bitmapMarkerInvertCode: bitmapMarkerInvertCode,
  borderWeatherModeCode: borderWeatherModeCode,
  borderWeatherPxCode: borderWeatherPxCode,
  borderWeatherSchemeCode: borderWeatherSchemeCode,
  borderWeatherShakeCode: borderWeatherShakeCode,
  borderWeatherSemiCode: borderWeatherSemiCode,
  bgTranslucentCode: bgTranslucentCode,
  shakeHandsTranslucentCode: shakeHandsTranslucentCode,
  clampInt: clampInt,
  customMarkerStyleCode: customMarkerStyleCode,
  customMarkerBorderCode: customMarkerBorderCode,
  customHourStyleCode: customHourStyleCode,
  customHourThicknessCode: customHourThicknessCode,
  customHourInnerThicknessCode: customHourInnerThicknessCode,
  customHourInnerEccCode: customHourInnerEccCode,
  customHourOuterEccCode: customHourOuterEccCode,
  customHourInnerBorderCode: customHourInnerBorderCode,
  customHourOuterBorderCode: customHourOuterBorderCode,
  customHourTranslucentCode: customHourTranslucentCode,
  customHourColorCode: customHourColorCode,
  customSecStyleCode: customSecStyleCode,
  customSecThicknessCode: customSecThicknessCode,
  customSecInnerThicknessCode: customSecInnerThicknessCode,
  customSecInnerEccCode: customSecInnerEccCode,
  customSecOuterEccCode: customSecOuterEccCode,
  customSecInnerBorderCode: customSecInnerBorderCode,
  customSecOuterBorderCode: customSecOuterBorderCode,
  customSecTranslucentCode: customSecTranslucentCode,
  customSecColorCode: customSecColorCode,
  markerTextTargetCode: markerTextTargetCode,
  markerTextFontCode: markerTextFontCode,
  markerTextOffsetCode: markerTextOffsetCode,
  markerTextHourMaskCode: markerTextHourMaskCode,
  markerTextSecMaskCode: markerTextSecMaskCode,
  markerTextRomanCode: markerTextRomanCode,
  handStyleFieldCode: handStyleFieldCode,
  handColorFieldCode: handColorFieldCode,
  handMainColorFieldCode: handMainColorFieldCode,
  handOutlineEnabledCode: handOutlineEnabledCode,
  handTranslucentCode: handTranslucentCode,
  handShadowEnabledCode: handShadowEnabledCode,
  handShadowDistanceCode: handShadowDistanceCode,
  handMiddleOffsetCode: handMiddleOffsetCode,
  handSecondaryWidthCode: handSecondaryWidthCode,
  handHollowCode: handHollowCode,
  handHollowThicknessCode: handHollowThicknessCode,
  handHourStyleCode: handHourStyleCode,
  handHourWidthCode: handHourWidthCode,
  handHourLengthCode: handHourLengthCode,
  handHourBackOffsetCode: handHourBackOffsetCode,
  handHourMiddleOffsetCode: handHourMiddleOffsetCode,
  handHourSecondaryWidthCode: handHourSecondaryWidthCode,
  handHourColorCode: handHourColorCode,
  handHourOutlineEnabledCode: handHourOutlineEnabledCode,
  handHourOutlineColorCode: handHourOutlineColorCode,
  handHourTranslucentCode: handHourTranslucentCode,
  handHourShadowEnabledCode: handHourShadowEnabledCode,
  handHourShadowDistanceCode: handHourShadowDistanceCode,
  handHourHollowCode: handHourHollowCode,
  handHourHollowThicknessCode: handHourHollowThicknessCode,
  handMinStyleCode: handMinStyleCode,
  handMinWidthCode: handMinWidthCode,
  handMinLengthCode: handMinLengthCode,
  handMinBackOffsetCode: handMinBackOffsetCode,
  handMinMiddleOffsetCode: handMinMiddleOffsetCode,
  handMinSecondaryWidthCode: handMinSecondaryWidthCode,
  handMinColorCode: handMinColorCode,
  handMinOutlineEnabledCode: handMinOutlineEnabledCode,
  handMinOutlineColorCode: handMinOutlineColorCode,
  handMinTranslucentCode: handMinTranslucentCode,
  handMinShadowEnabledCode: handMinShadowEnabledCode,
  handMinShadowDistanceCode: handMinShadowDistanceCode,
  handMinHollowCode: handMinHollowCode,
  handMinHollowThicknessCode: handMinHollowThicknessCode,
  handSecStyleCode: handSecStyleCode,
  handSecWidthCode: handSecWidthCode,
  handSecLengthCode: handSecLengthCode,
  handSecBackOffsetCode: handSecBackOffsetCode,
  handSecMiddleOffsetCode: handSecMiddleOffsetCode,
  handSecSecondaryWidthCode: handSecSecondaryWidthCode,
  handSecColorCode: handSecColorCode,
  handSecOutlineEnabledCode: handSecOutlineEnabledCode,
  handSecOutlineColorCode: handSecOutlineColorCode,
  handSecTranslucentCode: handSecTranslucentCode,
  handSecShadowEnabledCode: handSecShadowEnabledCode,
  handSecShadowDistanceCode: handSecShadowDistanceCode,
  handSecHollowCode: handSecHollowCode,
  handSecHollowThicknessCode: handSecHollowThicknessCode,
  centerCircleRadiusCode: centerCircleRadiusCode,
  centerCircleColorCode: centerCircleColorCode,
  centerCircleOutlineCode: centerCircleOutlineCode,
  dualContextSetting: dualContextSetting,
  analogEdgeAvailability: analogEdgeAvailability,
  dualContextVisible: dualContextVisible,
  upperMiddleLine1ContentCode: upperMiddleLine1ContentCode,
  upperMiddleLine1ColorModeCode: upperMiddleLine1ColorModeCode,
  upperMiddleLine2ContentCode: upperMiddleLine2ContentCode,
  upperMiddleLine2ColorModeCode: upperMiddleLine2ColorModeCode,
  bottomMiddleLine1ContentCode: bottomMiddleLine1ContentCode,
  bottomMiddleLine1ColorModeCode: bottomMiddleLine1ColorModeCode,
  bottomMiddleLine2ContentCode: bottomMiddleLine2ContentCode,
  bottomMiddleLine2ColorModeCode: bottomMiddleLine2ColorModeCode,
  middleLeftLine1ContentCode: middleLeftLine1ContentCode,
  middleLeftLine1ColorModeCode: middleLeftLine1ColorModeCode,
  middleLeftLine2ContentCode: middleLeftLine2ContentCode,
  middleLeftLine2ColorModeCode: middleLeftLine2ColorModeCode,
  middleRightLine1ContentCode: middleRightLine1ContentCode,
  middleRightLine1ColorModeCode: middleRightLine1ColorModeCode,
  middleRightLine2ContentCode: middleRightLine2ContentCode,
  middleRightLine2ColorModeCode: middleRightLine2ColorModeCode,
  drawDebugCode: drawDebugCode,
  hourlyVibeModeCode: hourlyVibeModeCode,
  hourlyVibeIntervalMinCode: hourlyVibeIntervalMinCode,
  hourlyVibePatternCode: hourlyVibePatternCode,
  btLostVibeCode: btLostVibeCode,
  hourlyVibeSoundCode: hourlyVibeSoundCode,
  btLostBeepCode: btLostBeepCode,
  beepVolumeCode: beepVolumeCode,
  minutesSinceMidnight: minutesSinceMidnight,
  hourlyVibeStartMinCode: hourlyVibeStartMinCode,
  hourlyVibeEndMinCode: hourlyVibeEndMinCode,
  hourlyVibeDaysMaskCode: hourlyVibeDaysMaskCode,
  hourlyVibeOverrideQuietCode: hourlyVibeOverrideQuietCode,
  startupClockAnimModeCode: startupClockAnimModeCode,
  clockAnimStyleCode: clockAnimStyleCode,
  gridRowCode: gridRowCode,
  gridTzCode: gridTzCode,
  gridColorCode: gridColorCode,
  gridCustomCode: gridCustomCode,
  clockAnimWhenCode: clockAnimWhenCode,
  clockAnimOrderCode: clockAnimOrderCode,
  clockAnimMaskBytes: clockAnimMaskBytes,
  clockAnimPlayCode: clockAnimPlayCode,
  clockAnimModeValue: clockAnimModeValue,
  clockAnimSelection: clockAnimSelection,
  clockAnimSpeedCode: clockAnimSpeedCode,
  clockAnimStylesList: clockAnimStylesList,
  bgAnimModeCode: bgAnimModeCode,
  shakeAnimModeCode: shakeAnimModeCode,
  outlineEnabledCode: outlineEnabledCode,
  batterySaverEnabledCode: batterySaverEnabledCode,
  cornerFontCode: cornerFontCode,
  clockFontCode: clockFontCode,
  incompatibleSlotsCode: incompatibleSlotsCode,
  bottomStyleCode: bottomStyleCode,
  DEFAULT_CORNER_FONT: DEFAULT_CORNER_FONT,
  cornerContentBytes: cornerContentBytes,
  cornerColorModeBytes: cornerColorModeBytes,
  dailyStepGoalValue: dailyStepGoalValue
};
