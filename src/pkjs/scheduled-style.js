// Scheduled "My styles"
var settings = require('./settings/settings');
var getSetting = settings.getSetting;
var setSetting = settings.setSetting;
var remapPresetPluginSlots = require('./settings/plugin-slot-remap').remapPresetPluginSlots;
var PRIM_PLUGIN_TEXT = require('./config/primitive-ids-generated').PRIM_PLUGIN_TEXT;
var otherPlatformSlotsInUse = require('./config/config-plugins').otherPlatformSlotsInUse;

var SLOT_COUNT = 6;
var DAY_MS = 24 * 60 * 60 * 1000;
var DUE_TOLERANCE_MS = 90 * 1000;

var FIELD_MAP = {
  showSeconds: ['CONFIG_SHOW_SECONDS', 'b'],
  bottomStyleValue: ['CONFIG_BOTTOM_STYLE', 's'],
  digitalSides: ['CONFIG_DIGITAL_SIDES', 's'],
  clockFont: ['CONFIG_CLOCK_FONT', 's'],
  incompatibleSlots: ['CONFIG_INCOMPATIBLE_SLOTS', 'b'],
  upperMiddleLine1Shake: ['CONFIG_UPPER_MIDDLE_LINE1_SHAKE', 's'],
  upperMiddleLine1IconRow: ['CONFIG_UPPER_MIDDLE_LINE1_ICON_ROW', 's'],
  upperMiddleLine1BigIcon: ['CONFIG_UPPER_MIDDLE_LINE1_BIG_ICON', 's'],
  upperMiddleLine2Shake: ['CONFIG_UPPER_MIDDLE_LINE2_SHAKE', 's'],
  upperMiddleLine2IconRow: ['CONFIG_UPPER_MIDDLE_LINE2_ICON_ROW', 's'],
  upperMiddleLine2BigIcon: ['CONFIG_UPPER_MIDDLE_LINE2_BIG_ICON', 's'],
  bottomMiddleLine1Shake: ['CONFIG_BOTTOM_MIDDLE_LINE1_SHAKE', 's'],
  bottomMiddleLine1IconRow: ['CONFIG_BOTTOM_MIDDLE_LINE1_ICON_ROW', 's'],
  bottomMiddleLine1BigIcon: ['CONFIG_BOTTOM_MIDDLE_LINE1_BIG_ICON', 's'],
  bottomMiddleLine2Shake: ['CONFIG_BOTTOM_MIDDLE_LINE2_SHAKE', 's'],
  bottomMiddleLine2IconRow: ['CONFIG_BOTTOM_MIDDLE_LINE2_ICON_ROW', 's'],
  bottomMiddleLine2BigIcon: ['CONFIG_BOTTOM_MIDDLE_LINE2_BIG_ICON', 's'],
  middleLeftLine1Shake: ['CONFIG_MIDDLE_LEFT_LINE1_SHAKE', 's'],
  middleLeftLine1IconRow: ['CONFIG_MIDDLE_LEFT_LINE1_ICON_ROW', 's'],
  middleLeftLine1BigIcon: ['CONFIG_MIDDLE_LEFT_LINE1_BIG_ICON', 's'],
  middleLeftLine2Shake: ['CONFIG_MIDDLE_LEFT_LINE2_SHAKE', 's'],
  middleLeftLine2IconRow: ['CONFIG_MIDDLE_LEFT_LINE2_ICON_ROW', 's'],
  middleLeftLine2BigIcon: ['CONFIG_MIDDLE_LEFT_LINE2_BIG_ICON', 's'],
  middleRightLine1Shake: ['CONFIG_MIDDLE_RIGHT_LINE1_SHAKE', 's'],
  middleRightLine1IconRow: ['CONFIG_MIDDLE_RIGHT_LINE1_ICON_ROW', 's'],
  middleRightLine1BigIcon: ['CONFIG_MIDDLE_RIGHT_LINE1_BIG_ICON', 's'],
  middleRightLine2Shake: ['CONFIG_MIDDLE_RIGHT_LINE2_SHAKE', 's'],
  middleRightLine2IconRow: ['CONFIG_MIDDLE_RIGHT_LINE2_ICON_ROW', 's'],
  middleRightLine2BigIcon: ['CONFIG_MIDDLE_RIGHT_LINE2_BIG_ICON', 's'],
  cornerTLShake: ['CONFIG_CORNER_TL_SHAKE', 's'],
  cornerTLIconRow: ['CONFIG_CORNER_TL_ICON_ROW', 's'],
  cornerTLBigIcon: ['CONFIG_CORNER_TL_BIG_ICON', 's'],
  cornerTRShake: ['CONFIG_CORNER_TR_SHAKE', 's'],
  cornerTRIconRow: ['CONFIG_CORNER_TR_ICON_ROW', 's'],
  cornerTRBigIcon: ['CONFIG_CORNER_TR_BIG_ICON', 's'],
  cornerBLShake: ['CONFIG_CORNER_BL_SHAKE', 's'],
  cornerBLIconRow: ['CONFIG_CORNER_BL_ICON_ROW', 's'],
  cornerBLBigIcon: ['CONFIG_CORNER_BL_BIG_ICON', 's'],
  cornerBRShake: ['CONFIG_CORNER_BR_SHAKE', 's'],
  cornerBRIconRow: ['CONFIG_CORNER_BR_ICON_ROW', 's'],
  cornerBRBigIcon: ['CONFIG_CORNER_BR_BIG_ICON', 's'],
  useCustomBg: ['CONFIG_USE_CUSTOM_BG', 'b'],
  bgSource: ['CONFIG_BG_SOURCE', 's'],
  useWeatherBg: ['CONFIG_USE_WEATHER_BG', 'b'],
  weatherBgStyle: ['CONFIG_WEATHER_BG_STYLE', 's'],
  bgTranslucent: ['CONFIG_BG_TRANSLUCENT', 'b'],
  usePluginBg: ['CONFIG_USE_PLUGIN_BG', 'b'],
  pluginBgSource: ['CONFIG_PLUGIN_BG_SOURCE', 's'],
  pluginBgDither: ['CONFIG_PLUGIN_BG_DITHER', 's'],
  pluginBgColor: ['CONFIG_PLUGIN_BG_COLOR', 's'],
  pluginBgFit: ['CONFIG_PLUGIN_BG_FIT', 's'],
  bgAutoScheme: ['CONFIG_BG_AUTO_SCHEME', 'b'],
  shadowTranslucent: ['CONFIG_SHADOW_TRANSLUCENT', 's'],
  shadowAngle: ['CONFIG_SHADOW_ANGLE', 's'],
  markerTextTarget: ['CONFIG_MARKER_TEXT_TARGET', 's'],
  markerTextFont: ['CONFIG_MARKER_TEXT_FONT', 's'],
  markerTextOffset: ['CONFIG_MARKER_TEXT_OFFSET', 's'],
  markerTextRoman: ['CONFIG_MARKER_TEXT_ROMAN', 'b'],
  centerCircleRadius: ['CONFIG_CENTER_CIRCLE_RADIUS', 's'],
  centerCircleColor: ['CONFIG_CENTER_CIRCLE_COLOR', 's'],
  centerCircleOutline: ['CONFIG_CENTER_CIRCLE_OUTLINE', 's'],
  pluginBgCache: ['CONFIG_PLUGIN_BG_CACHE', 'b'],
  outlineStyle: ['CONFIG_OUTLINE_ENABLED', 's'],
  customBgValue: ['CONFIG_CUSTOM_BG', 's'],
  customTextValue: ['CONFIG_CUSTOM_TEXT', 's'],
  customAccentValue: ['CONFIG_CUSTOM_ACCENT', 's'],
  nightEnabled: ['CONFIG_NIGHT_ENABLED', 'b'],
  nightCustomBgValue: ['CONFIG_NIGHT_CUSTOM_BG', 's'],
  nightCustomTextValue: ['CONFIG_NIGHT_CUSTOM_TEXT', 's'],
  nightCustomAccentValue: ['CONFIG_NIGHT_CUSTOM_ACCENT', 's'],
  cornerFont: ['CONFIG_CORNER_FONT', 's'],
  weatherIconStyle: ['CONFIG_WEATHER_ICON_STYLE', 's'],
  cornerTL: ['CONFIG_CORNER_TL', 's'],
  cornerTLCustomPrims: ['CONFIG_CORNER_TL_CUSTOM_PRIMS', 's'],
  cornerTLColor: ['CONFIG_CORNER_TL_COLOR', 's'],
  cornerTR: ['CONFIG_CORNER_TR', 's'],
  cornerTRCustomPrims: ['CONFIG_CORNER_TR_CUSTOM_PRIMS', 's'],
  cornerTRColor: ['CONFIG_CORNER_TR_COLOR', 's'],
  cornerBL: ['CONFIG_CORNER_BL', 's'],
  cornerBLCustomPrims: ['CONFIG_CORNER_BL_CUSTOM_PRIMS', 's'],
  cornerBLColor: ['CONFIG_CORNER_BL_COLOR', 's'],
  cornerBR: ['CONFIG_CORNER_BR', 's'],
  cornerBRCustomPrims: ['CONFIG_CORNER_BR_CUSTOM_PRIMS', 's'],
  cornerBRColor: ['CONFIG_CORNER_BR_COLOR', 's'],
  bottomMiddleLine2Content: ['CONFIG_BOTTOM_MIDDLE_LINE2_CONTENT', 's'],
  bottomMiddleLine2CustomPrims: ['CONFIG_BOTTOM_MIDDLE_LINE2_CUSTOM_PRIMS', 's'],
  bottomMiddleLine2Color: ['CONFIG_BOTTOM_MIDDLE_LINE2_COLOR', 's'],
  stepGoal: ['CONFIG_STEP_GOAL', 's'],
  startupClockAnimMode: ['CONFIG_STARTUP_CLOCK_ANIM_MODE', 's'],
  clockAnimStyles: ['CONFIG_CLOCK_ANIM_STYLES', 's'],
  clockAnimWhen: ['CONFIG_CLOCK_ANIM_WHEN', 's'],
  clockAnimMode: ['CONFIG_CLOCK_ANIM_MODE', 's'], clockAnimSel: ['CONFIG_CLOCK_ANIM_SEL', 's'],
  clockAnimSpeed: ['CONFIG_CLOCK_ANIM_SPEED', 's'],
  gridRow0: ['CONFIG_GRID_ROW_0', 's'], gridRow1: ['CONFIG_GRID_ROW_1', 's'],
  gridRow2: ['CONFIG_GRID_ROW_2', 's'], gridRow3: ['CONFIG_GRID_ROW_3', 's'],
  gridTz0: ['CONFIG_GRID_TZ_0', 's'], gridTz1: ['CONFIG_GRID_TZ_1', 's'],
  gridTz2: ['CONFIG_GRID_TZ_2', 's'], gridTz3: ['CONFIG_GRID_TZ_3', 's'],
  gridColor0: ['CONFIG_GRID_COLOR_0', 's'], gridColor1: ['CONFIG_GRID_COLOR_1', 's'], gridColor2: ['CONFIG_GRID_COLOR_2', 's'], gridColor3: ['CONFIG_GRID_COLOR_3', 's'],
  gridCustom0: ['CONFIG_GRID_CUSTOM_0', 's'], gridCustom1: ['CONFIG_GRID_CUSTOM_1', 's'], gridCustom2: ['CONFIG_GRID_CUSTOM_2', 's'], gridCustom3: ['CONFIG_GRID_CUSTOM_3', 's'],
  bgCycle: ['CONFIG_BG_CYCLE', 's'],
  bgAnimMode: ['CONFIG_BG_ANIM_MODE', 's'],
  shakeAnimMode: ['CONFIG_SHAKE_ANIM_MODE', 's'],
  shakeLabelSeconds: ['CONFIG_SHAKE_LABEL_SECONDS', 's']
};

var DUAL_MAP = {
  upperMiddleLine1Content: ['CONFIG_UPPER_MIDDLE_LINE1_CONTENT'],
  upperMiddleLine1Color: ['CONFIG_UPPER_MIDDLE_LINE1_COLOR'],
  upperMiddleLine1CustomPrims: ['CONFIG_UPPER_MIDDLE_LINE1_CUSTOM_PRIMS'],
  upperMiddleLine2Content: ['CONFIG_UPPER_MIDDLE_LINE2_CONTENT'],
  upperMiddleLine2Color: ['CONFIG_UPPER_MIDDLE_LINE2_COLOR'],
  upperMiddleLine2CustomPrims: ['CONFIG_UPPER_MIDDLE_LINE2_CUSTOM_PRIMS'],
  bottomMiddleLine1Content: ['CONFIG_BOTTOM_MIDDLE_LINE1_CONTENT'],
  bottomMiddleLine1Color: ['CONFIG_BOTTOM_MIDDLE_LINE1_COLOR'],
  bottomMiddleLine1CustomPrims: ['CONFIG_BOTTOM_MIDDLE_LINE1_CUSTOM_PRIMS'],
  middleLeftLine1Content: ['CONFIG_MIDDLE_LEFT_LINE1_CONTENT'],
  middleLeftLine1Color: ['CONFIG_MIDDLE_LEFT_LINE1_COLOR'],
  middleLeftLine1CustomPrims: ['CONFIG_MIDDLE_LEFT_LINE1_CUSTOM_PRIMS'],
  middleLeftLine2Content: ['CONFIG_MIDDLE_LEFT_LINE2_CONTENT'],
  middleLeftLine2Color: ['CONFIG_MIDDLE_LEFT_LINE2_COLOR'],
  middleLeftLine2CustomPrims: ['CONFIG_MIDDLE_LEFT_LINE2_CUSTOM_PRIMS'],
  middleRightLine1Content: ['CONFIG_MIDDLE_RIGHT_LINE1_CONTENT'],
  middleRightLine1Color: ['CONFIG_MIDDLE_RIGHT_LINE1_COLOR'],
  middleRightLine1CustomPrims: ['CONFIG_MIDDLE_RIGHT_LINE1_CUSTOM_PRIMS'],
  middleRightLine2Content: ['CONFIG_MIDDLE_RIGHT_LINE2_CONTENT'],
  middleRightLine2Color: ['CONFIG_MIDDLE_RIGHT_LINE2_COLOR'],
  middleRightLine2CustomPrims: ['CONFIG_MIDDLE_RIGHT_LINE2_CUSTOM_PRIMS']
};

var UI_ONLY_IDS = ['showAllColorPresets', '__pluginSlots', 'borderWeatherEnabled', 'borderWeatherModeSel'];

function knownIds() {
  var ids = [];
  var k;
  for (k in FIELD_MAP) if (FIELD_MAP.hasOwnProperty(k)) ids.push(k);
  for (k in DUAL_MAP) if (DUAL_MAP.hasOwnProperty(k)) ids.push(k);
  return ids.concat(UI_ONLY_IDS);
}

function toStored(kind, v) {
  if (kind === 'b') return (v === true || v === 'true') ? 'true' : 'false';
  return String(v);
}

function applyPreset(preset) {
  var written = 0;
  var id;
  // The slot table is shared by every platform: merge the style's plugin sources into it instead of replacing it.
  if (preset && Object.prototype.toString.call(preset.__pluginSlots) === '[object Array]') {
    var curSlots = [];
    try { curSlots = JSON.parse(getSetting('CONFIG_PLUGIN_SLOTS', '[]')); } catch (e) { curSlots = []; }
    var merged = remapPresetPluginSlots(preset, curSlots, otherPlatformSlotsInUse(require('./platform').suffix), PRIM_PLUGIN_TEXT);
    preset = merged.preset;
    preset.__pluginSlots = merged.slots;
  }
  // Styles saved before the ring had a source (off / weather / calendar): weather style 1-4 meant weather, 0 off.
  if (preset && preset.borderSource === undefined && preset.borderWeatherMode !== undefined) {
  }
  for (id in preset) {
    if (!preset.hasOwnProperty(id)) continue;
    var v = preset[id];
    if (v === null || v === undefined || v === '') continue;
    if (id === '__pluginSlots') {
      if (Object.prototype.toString.call(v) === '[object Array]') {
        var slots = [];
        for (var si = 0; si < 12; si++) slots.push(typeof v[si] === 'string' ? v[si] : '');
        setSetting('CONFIG_PLUGIN_SLOTS', JSON.stringify(slots));
        written++;
      }
      continue;
    }
    var f = FIELD_MAP[id];
    if (f) {
      setSetting(f[0], toStored(f[1], v));
      written++;
      continue;
    }
    var d = DUAL_MAP[id];
    if (d) {
      setSetting(d[0], String(v));
      written++;
    }
  }
  return written;
}

function parseSchedule(raw) {
  if (!raw) return null;
  var o;
  try { o = JSON.parse(raw); } catch (e) { return null; }
  if (!o || o.enabled !== true) return null;
  var days = parseInt(o.days, 10);
  if (isNaN(days)) days = 127;
  days = days & 127;
  if (days === 0) return null;
  var m = /^(\d{1,2}):(\d{2})$/.exec(String(o.time || ''));
  if (!m) return null;
  var hh = parseInt(m[1], 10), mm = parseInt(m[2], 10);
  if (hh > 23 || mm > 59) return null;
  return { days: days, hour: hh, minute: mm };
}

function readPreset(n) {
  var raw = getSetting('CONFIG_PRESET_' + n + '_JSON', '');
  if (!raw) return null;
  try {
    var p = JSON.parse(raw);
    return (p && typeof p === 'object') ? p : null;
  } catch (e) { return null; }
}

function activeSchedule(n) {
  var s = parseSchedule(getSetting('CONFIG_PRESET_' + n + '_SCHEDULE', ''));
  if (!s) return null;
  return readPreset(n) ? s : null;
}

function numSetting(key) {
  var v = parseInt(getSetting(key, '0'), 10);
  return isNaN(v) ? 0 : v;
}

function occurrenceAfter(sched, afterMs) {
  var start = new Date(afterMs);
  for (var i = 0; i <= 8; i++) {
    var c = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, sched.hour, sched.minute, 0, 0);
    var t = c.getTime();
    if (t > afterMs && (sched.days & (1 << c.getDay()))) return t;
  }
  return null;
}

function latestOccurrenceUpTo(sched, afterMs, limitMs) {
  var t = Math.max(afterMs, limitMs - 8 * DAY_MS);
  var last = 0;
  for (var i = 0; i < 16; i++) {
    var o = occurrenceAfter(sched, t);
    if (o === null || o > limitMs) break;
    last = o;
    t = o;
  }
  return last;
}

function baseMs(n, nowMs) {
  var armed = numSetting('SCHEDULE_ARMED_AT_' + n);
  if (!armed) {
    armed = nowMs;
    setSetting('SCHEDULE_ARMED_AT_' + n, String(armed));
  }
  return Math.max(armed, numSetting('SCHEDULE_LAST_APPLIED_' + n));
}

function nextCheckSeconds(nowMs) {
  var best = null;
  for (var n = 1; n <= SLOT_COUNT; n++) {
    var s = activeSchedule(n);
    if (!s) continue;
    var o = occurrenceAfter(s, baseMs(n, nowMs));
    if (o !== null && (best === null || o < best)) best = o;
  }
  return best === null ? 0 : Math.floor(best / 1000);
}

function applyDue(nowMs) {
  var limit = nowMs + DUE_TOLERANCE_MS;
  var due = [];
  for (var n = 1; n <= SLOT_COUNT; n++) {
    var s = activeSchedule(n);
    if (!s) continue;
    var o = latestOccurrenceUpTo(s, baseMs(n, nowMs), limit);
    if (o) due.push({ slot: n, at: o });
  }
  if (!due.length) return { applied: false, slot: 0 };

  var winner = due[0];
  for (var i = 1; i < due.length; i++) {
    if (due[i].at >= winner.at) winner = due[i];
  }
  for (var j = 0; j < due.length; j++) {
    setSetting('SCHEDULE_LAST_APPLIED_' + due[j].slot, String(due[j].at));
  }
  applyPreset(readPreset(winner.slot));
  return { applied: true, slot: winner.slot };
}

function persistSlotSchedule(n, raw, nowMs) {
  raw = raw || '';
  var key = 'CONFIG_PRESET_' + n + '_SCHEDULE';
  var prev = getSetting(key, '');
  setSetting(key, raw);
  if (raw !== prev) {
    setSetting('SCHEDULE_ARMED_AT_' + n, String(nowMs));
    setSetting('SCHEDULE_LAST_APPLIED_' + n, '0');
  }
}

module.exports = {
  SLOT_COUNT: SLOT_COUNT,
  FIELD_MAP: FIELD_MAP,
  DUAL_MAP: DUAL_MAP,
  UI_ONLY_IDS: UI_ONLY_IDS,
  knownIds: knownIds,
  applyPreset: applyPreset,
  parseSchedule: parseSchedule,
  occurrenceAfter: occurrenceAfter,
  nextCheckSeconds: nextCheckSeconds,
  applyDue: applyDue,
  persistSlotSchedule: persistSlotSchedule
};
