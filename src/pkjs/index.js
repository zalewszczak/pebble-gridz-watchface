// The settings page tree is ~2 MB of source; load it only when the page is opened.
function configPage() { return require('./config-page'); }
var platform = require('./platform');
var changelogState = require('./settings/changelog-state');
var CHANGELOG = require('./data/changelog');
var servicelog = require('./servicelog');

require('./settings/settings-migration');

var settings = require('./settings/settings');
var getSetting = settings.getSetting;
var setSetting = settings.setSetting;
var settingsCodecs = require('./settings/settings-codecs');
var outlineEnabledCode = settingsCodecs.outlineEnabledCode;
var messageEncoder = require('./comms/message-encoder');
var sendFlatDict = messageEncoder.sendFlatDict;
var buildFullKeysetDict = messageEncoder.buildFullKeysetDict;
var messageQueue = require('./comms/message-queue');
var bgImageSync = require('./bg-image/bg-image-sync');
var pluginBg = require('./bg-image/plugin-bg');
var enqueueFlatDict = messageQueue.enqueueFlatDict;
var refreshManager = require('./refresh-manager');
var refreshAndSend = refreshManager.refreshAndSend;
var scheduleRefresh = refreshManager.scheduleRefresh;
var pluginManager = require('./plugins/plugin-manager');
var phoneMedia = require('./plugins/phone-media');
var preferences = require('./plugins/preferences');
var firstRun = require('./settings/first-run');
var firstStyle = require('./settings/first-style');
var configBridge = require('./plugins/config-bridge');
var startBatterySaverHourlyCheck = refreshManager.startBatterySaverHourlyCheck;

var scheduledStyle = require('./scheduled-style');

function serveScheduledStyle() {
  var r = scheduledStyle.applyDue(Date.now());
  if (r.applied) {
    console.log('gridz: scheduled style applied from My style slot ' + r.slot);
    pluginManager.setSlots(pluginManager.getSlots());
    sendFlatDict({});
    pluginBg.apply();
    bgImageSync.syncIfNeeded();
    refreshAndSend(false, false);
  }
  return r.applied;
}

firstStyle.init();
firstRun.seedIfFresh();

function applyFirstRunPreferences(styleStart) {
  if (!firstRun.pending() && !styleStart) return;
  preferences.capture(5000, function (prefs) {
    if (!firstRun.applyPreferences(prefs, pluginManager, styleStart)) return;
    sendFlatDict({});
    refreshAndSend(false, false);
  });
}

// A new plugin picture can be bright or dark enough to flip the color scheme (option "Day/night
// colors from picture brightness"): push the settings again, but only when the verdict changed.
pluginBg.setOnScheme(function () { if (bgImageSync.schemeChanged()) sendFlatDict({}); });

// "A different picture each day": when midnight passes, push the new selection.
setInterval(function () { if (bgImageSync.cycleChanged()) { sendFlatDict({}); bgImageSync.syncIfNeeded(); } }, 60000);

Pebble.addEventListener('ready', function () {
  console.log('gridz: PKJS ready, capabilities OK, starting first refresh');
  messageQueue.resetKnown(); // a (re)started watch app holds nothing yet
  pluginManager.init(function () { messageEncoder.sendFeatureLayout(); });
  phoneMedia.init(function (dict) { enqueueFlatDict(dict); messageEncoder.sendFeatureLayout(); }, function (art) { enqueueFlatDict({ MEDIA_ART: art }); });
  pluginBg.apply();
  var styleStart = firstStyle.pending();
  // The style first, then the user's preferred complications on top of it (they arrive later, asynchronously).
  firstStyle.run(function (applied) {
    if (!applied) return;
    sendFlatDict({});
    refreshAndSend(false, false);
    bgImageSync.syncIfNeeded();
  });
  applyFirstRunPreferences(styleStart);
  serveScheduledStyle();
  refreshAndSend(false, false);
  scheduleRefresh();
  startBatterySaverHourlyCheck();
});

Pebble.addEventListener('appmessage', function (e) {
  // The watch asking for data (startup, retry, shake refresh) may have lost what it held: send everything again.
  if (e && e.payload && e.payload.REQUEST_UPDATE) messageQueue.resetKnown();
  if (e && e.payload && e.payload.REQUEST_SCHEDULED_STYLE) {
    if (!serveScheduledStyle()) {
      messageQueue.enqueueFlatDict({ 'NEXT_STYLE_CHECK': scheduledStyle.nextCheckSeconds(Date.now()) });
    }
  }
  if (e && e.payload && e.payload.BG_IMG_STAMP !== undefined) {
    bgImageSync.noteWatchStamp(e.payload.BG_IMG_STAMP);
  }
  if (e && e.payload && e.payload.REQUEST_UPDATE) {
    refreshAndSend(false, true);
    bgImageSync.syncIfNeeded();
  }
  if (e && e.payload && e.payload.BATTERY_SAVER_PHASE !== undefined) {
    refreshManager.setBatterySaverPhase(e.payload.BATTERY_SAVER_PHASE);
  }
});

function buildCurrent() {
  return {
    updateMins: getSetting('CONFIG_UPDATE_MINS', '60'),
    tempUnit: getSetting('CONFIG_TEMP_UNIT', 'C'),
    windSpeedUnit: getSetting('CONFIG_WIND_SPEED_UNIT', 'kmh'),
    showSeconds: getSetting('CONFIG_SHOW_SECONDS', 'false') === 'true',
    customBg: getSetting('CONFIG_CUSTOM_BG', '255'),
    customText: getSetting('CONFIG_CUSTOM_TEXT', '192'),
    customAccent: getSetting('CONFIG_CUSTOM_ACCENT', '192'),
    nightEnabled: getSetting('CONFIG_NIGHT_ENABLED', 'false') === 'true',
    nightCustomBg: getSetting('CONFIG_NIGHT_CUSTOM_BG', '192'),
    nightCustomText: getSetting('CONFIG_NIGHT_CUSTOM_TEXT', '255'),
    nightCustomAccent: getSetting('CONFIG_NIGHT_CUSTOM_ACCENT', '255'),
    weatherIconStyle: getSetting('CONFIG_WEATHER_ICON_STYLE', '1'),
    aqiUnit: getSetting('CONFIG_AQI_UNIT', '0'),
    altitudeUnit: getSetting('CONFIG_ALTITUDE_UNIT', '0'),
    shakeLabelSeconds: getSetting('CONFIG_SHAKE_LABEL_SECONDS', '3'),
    shadowTranslucent: getSetting('CONFIG_SHADOW_TRANSLUCENT', 'true'),
    shadowAngle: getSetting('CONFIG_SHADOW_ANGLE', '120'),
    bottomStyle: getSetting('CONFIG_BOTTOM_STYLE', 'grid'),
    digitalSides: getSetting('CONFIG_DIGITAL_SIDES', 'none'),
    clockFont: getSetting('CONFIG_CLOCK_FONT', '8'),
    incompatibleSlots: getSetting('CONFIG_INCOMPATIBLE_SLOTS', 'false') === 'true',
    upperMiddleLine1Shake: getSetting('CONFIG_UPPER_MIDDLE_LINE1_SHAKE', '0'),
    upperMiddleLine1IconRow: getSetting('CONFIG_UPPER_MIDDLE_LINE1_ICON_ROW', ''),
    upperMiddleLine1BigIcon: getSetting('CONFIG_UPPER_MIDDLE_LINE1_BIG_ICON', '0'),
    upperMiddleLine2Shake: getSetting('CONFIG_UPPER_MIDDLE_LINE2_SHAKE', '0'),
    upperMiddleLine2IconRow: getSetting('CONFIG_UPPER_MIDDLE_LINE2_ICON_ROW', ''),
    upperMiddleLine2BigIcon: getSetting('CONFIG_UPPER_MIDDLE_LINE2_BIG_ICON', '0'),
    bottomMiddleLine1Shake: getSetting('CONFIG_BOTTOM_MIDDLE_LINE1_SHAKE', '0'),
    bottomMiddleLine1IconRow: getSetting('CONFIG_BOTTOM_MIDDLE_LINE1_ICON_ROW', ''),
    bottomMiddleLine1BigIcon: getSetting('CONFIG_BOTTOM_MIDDLE_LINE1_BIG_ICON', '0'),
    bottomMiddleLine2Shake: getSetting('CONFIG_BOTTOM_MIDDLE_LINE2_SHAKE', '0'),
    bottomMiddleLine2IconRow: getSetting('CONFIG_BOTTOM_MIDDLE_LINE2_ICON_ROW', ''),
    bottomMiddleLine2BigIcon: getSetting('CONFIG_BOTTOM_MIDDLE_LINE2_BIG_ICON', '0'),
    middleLeftLine1Shake: getSetting('CONFIG_MIDDLE_LEFT_LINE1_SHAKE', '0'),
    middleLeftLine1IconRow: getSetting('CONFIG_MIDDLE_LEFT_LINE1_ICON_ROW', ''),
    middleLeftLine1BigIcon: getSetting('CONFIG_MIDDLE_LEFT_LINE1_BIG_ICON', '0'),
    middleLeftLine2Shake: getSetting('CONFIG_MIDDLE_LEFT_LINE2_SHAKE', '0'),
    middleLeftLine2IconRow: getSetting('CONFIG_MIDDLE_LEFT_LINE2_ICON_ROW', ''),
    middleLeftLine2BigIcon: getSetting('CONFIG_MIDDLE_LEFT_LINE2_BIG_ICON', '0'),
    middleRightLine1Shake: getSetting('CONFIG_MIDDLE_RIGHT_LINE1_SHAKE', '0'),
    middleRightLine1IconRow: getSetting('CONFIG_MIDDLE_RIGHT_LINE1_ICON_ROW', ''),
    middleRightLine1BigIcon: getSetting('CONFIG_MIDDLE_RIGHT_LINE1_BIG_ICON', '0'),
    middleRightLine2Shake: getSetting('CONFIG_MIDDLE_RIGHT_LINE2_SHAKE', '0'),
    middleRightLine2IconRow: getSetting('CONFIG_MIDDLE_RIGHT_LINE2_ICON_ROW', ''),
    middleRightLine2BigIcon: getSetting('CONFIG_MIDDLE_RIGHT_LINE2_BIG_ICON', '0'),
    cornerTLShake: getSetting('CONFIG_CORNER_TL_SHAKE', '0'),
    cornerTLIconRow: getSetting('CONFIG_CORNER_TL_ICON_ROW', ''),
    cornerTLBigIcon: getSetting('CONFIG_CORNER_TL_BIG_ICON', '0'),
    cornerTRShake: getSetting('CONFIG_CORNER_TR_SHAKE', '0'),
    cornerTRIconRow: getSetting('CONFIG_CORNER_TR_ICON_ROW', ''),
    cornerTRBigIcon: getSetting('CONFIG_CORNER_TR_BIG_ICON', '0'),
    cornerBLShake: getSetting('CONFIG_CORNER_BL_SHAKE', '0'),
    cornerBLIconRow: getSetting('CONFIG_CORNER_BL_ICON_ROW', ''),
    cornerBLBigIcon: getSetting('CONFIG_CORNER_BL_BIG_ICON', '0'),
    cornerBRShake: getSetting('CONFIG_CORNER_BR_SHAKE', '0'),
    cornerBRIconRow: getSetting('CONFIG_CORNER_BR_ICON_ROW', ''),
    cornerBRBigIcon: getSetting('CONFIG_CORNER_BR_BIG_ICON', '0'),
    useCustomBg: getSetting('CONFIG_USE_CUSTOM_BG', 'false') === 'true',
    bgSource: getSetting('CONFIG_BG_SOURCE', 'p:1'),
    useWeatherBg: getSetting('CONFIG_USE_WEATHER_BG', 'false') === 'true',
    weatherBgStyle: getSetting('CONFIG_WEATHER_BG_STYLE', ''),
    bgTranslucent: getSetting('CONFIG_BG_TRANSLUCENT', 'false') === 'true',
    bgCycle: getSetting('CONFIG_BG_CYCLE', '0'),
    usePluginBg: getSetting('CONFIG_USE_PLUGIN_BG', 'false') === 'true',
    pluginBgStatus: pluginBg.status(),
    pluginBgRaw: pluginBg.rawPayload(),
    pluginBgSig: pluginBg.signature(),
    pluginBgSource: getSetting('CONFIG_PLUGIN_BG_SOURCE', ''),
    pluginBgDither: getSetting('CONFIG_PLUGIN_BG_DITHER', 'fs'),
    pluginBgColor: getSetting('CONFIG_PLUGIN_BG_COLOR', 'neutral'),
    pluginBgFit: getSetting('CONFIG_PLUGIN_BG_FIT', 'fill'),
    bgAutoScheme: getSetting('CONFIG_BG_AUTO_SCHEME', 'false') === 'true',
    pluginBgCache: getSetting('CONFIG_PLUGIN_BG_CACHE', 'false') === 'true',
    mediaStatus: phoneMedia.status(),
    permissionsDenied: require('./settings/permissions').get(),
    bgSlots: bgImageSync.getSlots(),
    bitmapMarkerInvert: getSetting('CONFIG_BITMAP_MARKER_INVERT', 'false') === 'true',
    bitmapCornerOverride: getSetting('CONFIG_BITMAP_CORNER_OVERRIDE', 'false') === 'true',
    indexMarginAuto: getSetting('CONFIG_INDEX_MARGIN_AUTO', 'true') !== 'false',
    indexMargins: [getSetting('CONFIG_INDEX_MARGIN_TOP', ''), getSetting('CONFIG_INDEX_MARGIN_BOTTOM', ''),
      getSetting('CONFIG_INDEX_MARGIN_LEFT', ''), getSetting('CONFIG_INDEX_MARGIN_RIGHT', '')],
    lastIndexStyle: getSetting('CONFIG_LAST_INDEX_STYLE', '3'),
    drawFeaturesBeneathHands: getSetting('CONFIG_DRAW_FEATURES_BENEATH_HANDS', 'false') === 'true',
    customHourStyle: getSetting('CONFIG_CUSTOM_HOUR_STYLE', '0'),
    customHourThickness: getSetting('CONFIG_CUSTOM_HOUR_THICKNESS', '3'),
    customHourInnerThickness: getSetting('CONFIG_CUSTOM_HOUR_INNER_THICKNESS', '3'),
    customHourInnerEcc: getSetting('CONFIG_CUSTOM_HOUR_INNER_ECC', platform.eccDefault),
    customHourOuterEcc: getSetting('CONFIG_CUSTOM_HOUR_OUTER_ECC', platform.eccDefault),
    customHourInnerBorder: getSetting('CONFIG_CUSTOM_HOUR_INNER_BORDER', '20'),
    customHourOuterBorder: getSetting('CONFIG_CUSTOM_HOUR_OUTER_BORDER', '100'),
    customHourTranslucent: getSetting('CONFIG_CUSTOM_HOUR_TRANSLUCENT', 'false'),
    customHourColor: getSetting('CONFIG_CUSTOM_HOUR_COLOR', '0'),
    customSecStyle: getSetting('CONFIG_CUSTOM_SEC_STYLE', '0'),
    customSecThickness: getSetting('CONFIG_CUSTOM_SEC_THICKNESS', '1'),
    customSecInnerThickness: getSetting('CONFIG_CUSTOM_SEC_INNER_THICKNESS', '1'),
    customSecInnerEcc: getSetting('CONFIG_CUSTOM_SEC_INNER_ECC', platform.eccDefault),
    customSecOuterEcc: getSetting('CONFIG_CUSTOM_SEC_OUTER_ECC', platform.eccDefault),
    customSecInnerBorder: getSetting('CONFIG_CUSTOM_SEC_INNER_BORDER', '70'),
    customSecOuterBorder: getSetting('CONFIG_CUSTOM_SEC_OUTER_BORDER', '100'),
    customSecTranslucent: getSetting('CONFIG_CUSTOM_SEC_TRANSLUCENT', 'false'),
    customSecColor: getSetting('CONFIG_CUSTOM_SEC_COLOR', '0'),
    markerTextTarget: getSetting('CONFIG_MARKER_TEXT_TARGET', '0'),
    markerTextFont: getSetting('CONFIG_MARKER_TEXT_FONT', '0'),
    markerTextOffset: getSetting('CONFIG_MARKER_TEXT_OFFSET', '0'),
    markerTextHourMask: getSetting('CONFIG_MARKER_TEXT_HOUR_MASK', '4095'),
    markerTextSecMask: getSetting('CONFIG_MARKER_TEXT_SEC_MASK', '4095'),
    markerTextRoman: getSetting('CONFIG_MARKER_TEXT_ROMAN', 'false'),
    handHourStyle: getSetting('CONFIG_HAND_HOUR_STYLE', '1'),
    handHourWidth: getSetting('CONFIG_HAND_HOUR_WIDTH', '12'),
    handHourLength: getSetting('CONFIG_HAND_HOUR_LENGTH', '51'),
    handHourBackOffset: getSetting('CONFIG_HAND_HOUR_BACK_OFFSET', '0'),
    handHourMiddleOffset: getSetting('CONFIG_HAND_HOUR_MIDDLE_OFFSET', '0'),
    handHourSecondaryWidth: getSetting('CONFIG_HAND_HOUR_SECONDARY_WIDTH', '6'),
    handHourColor: getSetting('CONFIG_HAND_HOUR_COLOR', '0'),
    handHourOutlineEnabled: getSetting('CONFIG_HAND_HOUR_OUTLINE_ENABLED', 'false'),
    handHourOutlineColor: getSetting('CONFIG_HAND_HOUR_OUTLINE_COLOR', '0'),
    handHourTranslucent: getSetting('CONFIG_HAND_HOUR_TRANSLUCENT', 'false'),
    handHourShadowEnabled: getSetting('CONFIG_HAND_HOUR_SHADOW_ENABLED', 'false'),
    handHourShadowDistance: getSetting('CONFIG_HAND_HOUR_SHADOW_DISTANCE', '2'),
    handHourHollow: getSetting('CONFIG_HAND_HOUR_HOLLOW', 'false'),
    handHourHollowThickness: getSetting('CONFIG_HAND_HOUR_HOLLOW_THICKNESS', '1'),
    handMinStyle: getSetting('CONFIG_HAND_MIN_STYLE', '1'),
    handMinWidth: getSetting('CONFIG_HAND_MIN_WIDTH', '18'),
    handMinLength: getSetting('CONFIG_HAND_MIN_LENGTH', '78'),
    handMinBackOffset: getSetting('CONFIG_HAND_MIN_BACK_OFFSET', '0'),
    handMinMiddleOffset: getSetting('CONFIG_HAND_MIN_MIDDLE_OFFSET', '0'),
    handMinSecondaryWidth: getSetting('CONFIG_HAND_MIN_SECONDARY_WIDTH', '6'),
    handMinColor: getSetting('CONFIG_HAND_MIN_COLOR', '0'),
    handMinOutlineEnabled: getSetting('CONFIG_HAND_MIN_OUTLINE_ENABLED', 'false'),
    handMinOutlineColor: getSetting('CONFIG_HAND_MIN_OUTLINE_COLOR', '0'),
    handMinTranslucent: getSetting('CONFIG_HAND_MIN_TRANSLUCENT', 'false'),
    handMinShadowEnabled: getSetting('CONFIG_HAND_MIN_SHADOW_ENABLED', 'false'),
    handMinShadowDistance: getSetting('CONFIG_HAND_MIN_SHADOW_DISTANCE', '2'),
    handMinHollow: getSetting('CONFIG_HAND_MIN_HOLLOW', 'false'),
    handMinHollowThickness: getSetting('CONFIG_HAND_MIN_HOLLOW_THICKNESS', '1'),
    handSecStyle: getSetting('CONFIG_HAND_SEC_STYLE', '0'),
    handSecWidth: getSetting('CONFIG_HAND_SEC_WIDTH', '2'),
    handSecLength: getSetting('CONFIG_HAND_SEC_LENGTH', '85'),
    handSecBackOffset: getSetting('CONFIG_HAND_SEC_BACK_OFFSET', '0'),
    handSecMiddleOffset: getSetting('CONFIG_HAND_SEC_MIDDLE_OFFSET', '0'),
    handSecSecondaryWidth: getSetting('CONFIG_HAND_SEC_SECONDARY_WIDTH', '6'),
    handSecColor: getSetting('CONFIG_HAND_SEC_COLOR', '1'),
    handSecOutlineEnabled: getSetting('CONFIG_HAND_SEC_OUTLINE_ENABLED', 'false'),
    handSecOutlineColor: getSetting('CONFIG_HAND_SEC_OUTLINE_COLOR', '0'),
    handSecTranslucent: getSetting('CONFIG_HAND_SEC_TRANSLUCENT', 'false'),
    handSecShadowEnabled: getSetting('CONFIG_HAND_SEC_SHADOW_ENABLED', 'false'),
    handSecShadowDistance: getSetting('CONFIG_HAND_SEC_SHADOW_DISTANCE', '2'),
    handSecHollow: getSetting('CONFIG_HAND_SEC_HOLLOW', 'false'),
    handSecHollowThickness: getSetting('CONFIG_HAND_SEC_HOLLOW_THICKNESS', '1'),
    centerCircleRadius: getSetting('CONFIG_CENTER_CIRCLE_RADIUS', '3'),
    centerCircleColor: getSetting('CONFIG_CENTER_CIRCLE_COLOR', '0'),
    centerCircleOutline: getSetting('CONFIG_CENTER_CIRCLE_OUTLINE', 'off'),
    upperMiddleLine1ContentAnalog: getSetting('CONFIG_UPPER_MIDDLE_LINE1_CONTENT', getSetting('CONFIG_UPPER_MIDDLE_LINE1_CONTENT', '0')),
    upperMiddleLine1ColorAnalog: getSetting('CONFIG_UPPER_MIDDLE_LINE1_COLOR', getSetting('CONFIG_UPPER_MIDDLE_LINE1_COLOR', '0')),
    upperMiddleLine2ContentAnalog: getSetting('CONFIG_UPPER_MIDDLE_LINE2_CONTENT', getSetting('CONFIG_UPPER_MIDDLE_LINE2_CONTENT', '0')),
    upperMiddleLine2ColorAnalog: getSetting('CONFIG_UPPER_MIDDLE_LINE2_COLOR', getSetting('CONFIG_UPPER_MIDDLE_LINE2_COLOR', '0')),
    bottomMiddleLine1ContentAnalog: getSetting('CONFIG_BOTTOM_MIDDLE_LINE1_CONTENT', getSetting('CONFIG_BOTTOM_MIDDLE_LINE1_CONTENT', '105')),
    bottomMiddleLine1ColorAnalog: getSetting('CONFIG_BOTTOM_MIDDLE_LINE1_COLOR', getSetting('CONFIG_BOTTOM_MIDDLE_LINE1_COLOR', '0')),
    bottomMiddleLine2Content: getSetting('CONFIG_BOTTOM_MIDDLE_LINE2_CONTENT', '0'),
    bottomMiddleLine2Color: getSetting('CONFIG_BOTTOM_MIDDLE_LINE2_COLOR', '0'),
    middleLeftLine1ContentAnalog: getSetting('CONFIG_MIDDLE_LEFT_LINE1_CONTENT', getSetting('CONFIG_MIDDLE_LEFT_LINE1_CONTENT', '0')),
    middleLeftLine1ColorAnalog: getSetting('CONFIG_MIDDLE_LEFT_LINE1_COLOR', getSetting('CONFIG_MIDDLE_LEFT_LINE1_COLOR', '0')),
    middleLeftLine2ContentAnalog: getSetting('CONFIG_MIDDLE_LEFT_LINE2_CONTENT', getSetting('CONFIG_MIDDLE_LEFT_LINE2_CONTENT', '0')),
    middleLeftLine2ColorAnalog: getSetting('CONFIG_MIDDLE_LEFT_LINE2_COLOR', getSetting('CONFIG_MIDDLE_LEFT_LINE2_COLOR', '0')),
    middleRightLine1ContentAnalog: getSetting('CONFIG_MIDDLE_RIGHT_LINE1_CONTENT', getSetting('CONFIG_MIDDLE_RIGHT_LINE1_CONTENT', '0')),
    middleRightLine1ColorAnalog: getSetting('CONFIG_MIDDLE_RIGHT_LINE1_COLOR', getSetting('CONFIG_MIDDLE_RIGHT_LINE1_COLOR', '0')),
    middleRightLine2ContentAnalog: getSetting('CONFIG_MIDDLE_RIGHT_LINE2_CONTENT', getSetting('CONFIG_MIDDLE_RIGHT_LINE2_CONTENT', '0')),
    middleRightLine2ColorAnalog: getSetting('CONFIG_MIDDLE_RIGHT_LINE2_COLOR', getSetting('CONFIG_MIDDLE_RIGHT_LINE2_COLOR', '0')),
    upperMiddleLine1CustomPrimsAnalog: getSetting('CONFIG_UPPER_MIDDLE_LINE1_CUSTOM_PRIMS', ''),
    upperMiddleLine2CustomPrimsAnalog: getSetting('CONFIG_UPPER_MIDDLE_LINE2_CUSTOM_PRIMS', ''),
    bottomMiddleLine1CustomPrimsAnalog: getSetting('CONFIG_BOTTOM_MIDDLE_LINE1_CUSTOM_PRIMS', ''),
    middleLeftLine1CustomPrimsAnalog: getSetting('CONFIG_MIDDLE_LEFT_LINE1_CUSTOM_PRIMS', ''),
    middleLeftLine2CustomPrimsAnalog: getSetting('CONFIG_MIDDLE_LEFT_LINE2_CUSTOM_PRIMS', ''),
    middleRightLine1CustomPrimsAnalog: getSetting('CONFIG_MIDDLE_RIGHT_LINE1_CUSTOM_PRIMS', ''),
    middleRightLine2CustomPrimsAnalog: getSetting('CONFIG_MIDDLE_RIGHT_LINE2_CUSTOM_PRIMS', ''),
    bottomMiddleLine2CustomPrims: getSetting('CONFIG_BOTTOM_MIDDLE_LINE2_CUSTOM_PRIMS', ''),
    cornerTL: getSetting('CONFIG_CORNER_TL', '0'),
    cornerTR: getSetting('CONFIG_CORNER_TR', '0'),
    cornerBL: getSetting('CONFIG_CORNER_BL', '0'),
    cornerBR: getSetting('CONFIG_CORNER_BR', '0'),
    cornerTLCustomPrims: getSetting('CONFIG_CORNER_TL_CUSTOM_PRIMS', ''),
    cornerTRCustomPrims: getSetting('CONFIG_CORNER_TR_CUSTOM_PRIMS', ''),
    cornerBLCustomPrims: getSetting('CONFIG_CORNER_BL_CUSTOM_PRIMS', ''),
    cornerBRCustomPrims: getSetting('CONFIG_CORNER_BR_CUSTOM_PRIMS', ''),
    cornerTLColor: getSetting('CONFIG_CORNER_TL_COLOR', '0'),
    cornerTRColor: getSetting('CONFIG_CORNER_TR_COLOR', '0'),
    cornerBLColor: getSetting('CONFIG_CORNER_BL_COLOR', '0'),
    cornerBRColor: getSetting('CONFIG_CORNER_BR_COLOR', '0'),
    stepGoal: getSetting('CONFIG_STEP_GOAL', '10000'),
    startupClockAnimMode: getSetting('CONFIG_STARTUP_CLOCK_ANIM_MODE', '4'),
    clockAnimStyles: getSetting('CONFIG_CLOCK_ANIM_STYLES', '3'),
    clockAnimWhen: getSetting('CONFIG_CLOCK_ANIM_WHEN', '1'),
    clockAnimMode: getSetting('CONFIG_CLOCK_ANIM_MODE', ''), clockAnimSel: getSetting('CONFIG_CLOCK_ANIM_SEL', ''),
    clockAnimSpeed: getSetting('CONFIG_CLOCK_ANIM_SPEED', '4'),
    gridRow0: getSetting('CONFIG_GRID_ROW_0', '0'), gridRow1: getSetting('CONFIG_GRID_ROW_1', '1'),
    gridRow2: getSetting('CONFIG_GRID_ROW_2', '2'), gridRow3: getSetting('CONFIG_GRID_ROW_3', '3'),
    gridTz0: getSetting('CONFIG_GRID_TZ_0', '0'), gridTz1: getSetting('CONFIG_GRID_TZ_1', '0'),
    gridTz2: getSetting('CONFIG_GRID_TZ_2', '0'), gridTz3: getSetting('CONFIG_GRID_TZ_3', '0'),
    gridColor0: getSetting('CONFIG_GRID_COLOR_0', '0'), gridColor1: getSetting('CONFIG_GRID_COLOR_1', '0'),
    gridColor2: getSetting('CONFIG_GRID_COLOR_2', '0'), gridColor3: getSetting('CONFIG_GRID_COLOR_3', '0'),
    gridCustom0: getSetting('CONFIG_GRID_CUSTOM_0', '255'), gridCustom1: getSetting('CONFIG_GRID_CUSTOM_1', '255'),
    gridCustom2: getSetting('CONFIG_GRID_CUSTOM_2', '255'), gridCustom3: getSetting('CONFIG_GRID_CUSTOM_3', '255'),
    bgAnimMode: getSetting('CONFIG_BG_ANIM_MODE', '0'),
    shakeAnimMode: getSetting('CONFIG_SHAKE_ANIM_MODE', '0'),
    shakeHandsTranslucent: getSetting('CONFIG_SHAKE_HANDS_TRANSLUCENT', 'false') === 'true',
    outlineStyle: String(outlineEnabledCode()),
    batterySaverEnabled: getSetting('CONFIG_BATTERY_SAVER_ENABLED', 'false') === 'true',
    cornerFont: getSetting('CONFIG_CORNER_FONT', '27'),
    testMode: getSetting('CONFIG_TEST_MODE', 'false') === 'true',
    testDateTime: getSetting('CONFIG_TEST_DATETIME', ''),
    drawDebug: getSetting('CONFIG_DRAW_DEBUG', 'false') === 'true',
    hourlyVibeMode: getSetting('CONFIG_HOURLY_VIBE_MODE', '0'),
    hourlyVibeIntervalMin: getSetting('CONFIG_HOURLY_VIBE_INTERVAL_MIN', '30'),
    hourlyVibePattern: getSetting('CONFIG_HOURLY_VIBE_PATTERN', '0'),
    btLostVibe: getSetting('CONFIG_BT_LOST_VIBE', '0'),
    hourlyVibeSound: getSetting('CONFIG_HOURLY_VIBE_SOUND', '0'),
    btLostBeep: getSetting('CONFIG_BT_LOST_BEEP', '0'),
    beepVolume: getSetting('CONFIG_BEEP_VOLUME', '50'),
    hourlyVibeStartTime: getSetting('CONFIG_HOURLY_VIBE_START_TIME', '00:00'),
    hourlyVibeEndTime: getSetting('CONFIG_HOURLY_VIBE_END_TIME', '00:00'),
    hourlyVibeDaysMask: getSetting('CONFIG_HOURLY_VIBE_DAYS_MASK', '127'),
    hourlyVibeOverrideQuiet: getSetting('CONFIG_HOURLY_VIBE_OVERRIDE_QUIET', 'true') === 'true',
    rawMessageLog: messageQueue.rawLog(),
    debugOverrideEnabled: getSetting('CONFIG_DEBUG_OVERRIDE_ENABLED', 'false') === 'true',
    debugOverrideData: getSetting('CONFIG_DEBUG_OVERRIDE_DATA', ''),
    fullKeysetJson: JSON.stringify(buildFullKeysetDict(), null, 2),
    serviceLogs: servicelog.snapshotAll(),
    presetSlot1Name: getSetting('CONFIG_PRESET_1_NAME', ''),
    presetSlot1Json: getSetting('CONFIG_PRESET_1_JSON', ''),
    presetSlot1Image: getSetting('CONFIG_PRESET_1_IMAGE', ''),
    presetSlot2Name: getSetting('CONFIG_PRESET_2_NAME', ''),
    presetSlot2Json: getSetting('CONFIG_PRESET_2_JSON', ''),
    presetSlot2Image: getSetting('CONFIG_PRESET_2_IMAGE', ''),
    presetSlot3Name: getSetting('CONFIG_PRESET_3_NAME', ''),
    presetSlot3Json: getSetting('CONFIG_PRESET_3_JSON', ''),
    presetSlot3Image: getSetting('CONFIG_PRESET_3_IMAGE', ''),
    presetSlot4Name: getSetting('CONFIG_PRESET_4_NAME', ''),
    presetSlot4Json: getSetting('CONFIG_PRESET_4_JSON', ''),
    presetSlot4Image: getSetting('CONFIG_PRESET_4_IMAGE', ''),
    presetSlot5Name: getSetting('CONFIG_PRESET_5_NAME', ''),
    presetSlot5Json: getSetting('CONFIG_PRESET_5_JSON', ''),
    presetSlot5Image: getSetting('CONFIG_PRESET_5_IMAGE', ''),
    presetSlot6Name: getSetting('CONFIG_PRESET_6_NAME', ''),
    presetSlot6Json: getSetting('CONFIG_PRESET_6_JSON', ''),
    presetSlot6Image: getSetting('CONFIG_PRESET_6_IMAGE', ''),
    presetSlot1Schedule: getSetting('CONFIG_PRESET_1_SCHEDULE', ''),
    presetSlot2Schedule: getSetting('CONFIG_PRESET_2_SCHEDULE', ''),
    presetSlot3Schedule: getSetting('CONFIG_PRESET_3_SCHEDULE', ''),
    presetSlot4Schedule: getSetting('CONFIG_PRESET_4_SCHEDULE', ''),
    presetSlot5Schedule: getSetting('CONFIG_PRESET_5_SCHEDULE', ''),
    presetSlot6Schedule: getSetting('CONFIG_PRESET_6_SCHEDULE', ''),
    scheduleKnownIds: scheduledStyle.knownIds(),
    pluginCatalogue: pluginManager.readCatalogue(),
    preferences: preferences.snapshot(),
    pluginSlots: pluginManager.getSlots(),
    weatherSource: getSetting('CONFIG_WEATHER_SOURCE', 'plugin'),
    changelogSeen: changelogState.seenForPage(CHANGELOG[0].version, firstRun.pending())
  };
}

Pebble.addEventListener('showConfiguration', function () {
  var html;
  try {
    html = configPage().buildConfigHtml(buildCurrent());
  } catch (e) {
    // never leave the phone with an empty reply: show what went wrong instead
    console.log('gridz: settings page failed to build - ' + (e && e.stack || e));
    html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<body style="font-family:sans-serif;padding:16px"><h3>Gridz settings could not be built</h3><pre style="white-space:pre-wrap">' +
      String(e && e.stack || e).replace(/[<&]/g, function (c) { return c === '<' ? '&lt;' : '&amp;'; }) + '</pre></body>';
  }
  Pebble.openURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
});

Pebble.addEventListener('webviewclosed', function (e) {
  if (!e || !e.response) return;
  var raw = e.response;
  try {
    raw = decodeURIComponent(raw);
  } catch (err) {
  }

  var settings;
  try {
    settings = JSON.parse(raw);
  } catch (err) {
    console.log('gridz: failed to parse settings response: ' + err.message);
    return;
  }
  applySettingsObject(settings);
});

function applySettingsObject(settings) {

  if (settings.CONFIG_SEND_FULL_KEYSET) {
    try {
      var keyset = JSON.parse(settings.CONFIG_FULL_KEYSET_DATA);
      if (keyset && typeof keyset === 'object') {
        enqueueFlatDict(keyset);
        console.log('gridz: full keyset debug send queued');
      } else {
        console.log('gridz: full keyset debug send skipped -- not a JSON object');
      }
    } catch (err) {
      console.log('gridz: full keyset debug send failed to parse: ' + err.message);
    }
    return;
  }

  if (settings.CONFIG_PLAY_SOUND !== undefined) {
    // "Play" button of the sound pickers: the watch plays it and nothing else changes.
    messageEncoder.sendBeepPreview(parseInt(settings.CONFIG_PLAY_SOUND, 10) || 0, parseInt(settings.CONFIG_PLAY_VOLUME, 10) || 50);
    return;
  }

  if (settings.CONFIG_SEND_FAKE_WEATHER) {
    try {
      var fakeWeather = JSON.parse(settings.CONFIG_FAKE_WEATHER_DATA);
      if (fakeWeather && typeof fakeWeather === 'object') {
        messageEncoder.sendFakeWeather(fakeWeather);
        console.log('gridz: fake weather debug send queued');
      } else {
        console.log('gridz: fake weather debug send skipped -- not a JSON object');
      }
    } catch (err) {
      console.log('gridz: fake weather debug send failed to parse: ' + err.message);
    }
    return;
  }

  if (settings.CONFIG_CHANGELOG_SEEN) changelogState.markSeen(String(settings.CONFIG_CHANGELOG_SEEN));

  firstRun.markDone();
  var weatherSourceBefore = getSetting('CONFIG_WEATHER_SOURCE', 'plugin');

  setSetting('CONFIG_UPDATE_MINS', settings.CONFIG_UPDATE_MINS || '60');
  setSetting('CONFIG_TEMP_UNIT', (settings.CONFIG_TEMP_UNIT === 'F' || settings.CONFIG_TEMP_UNIT === 'K') ? settings.CONFIG_TEMP_UNIT : 'C');
  setSetting('CONFIG_WIND_SPEED_UNIT', settings.CONFIG_WIND_SPEED_UNIT || 'kmh');
  setSetting('CONFIG_SHOW_SECONDS', settings.CONFIG_SHOW_SECONDS ? 'true' : 'false');
  setSetting('CONFIG_CUSTOM_BG', settings.CONFIG_CUSTOM_BG || '255');
  setSetting('CONFIG_CUSTOM_TEXT', settings.CONFIG_CUSTOM_TEXT || '192');
  setSetting('CONFIG_CUSTOM_ACCENT', settings.CONFIG_CUSTOM_ACCENT || '192');
  setSetting('CONFIG_NIGHT_ENABLED', settings.CONFIG_NIGHT_ENABLED ? 'true' : 'false');
  setSetting('CONFIG_NIGHT_CUSTOM_BG', settings.CONFIG_NIGHT_CUSTOM_BG || '192');
  setSetting('CONFIG_NIGHT_CUSTOM_TEXT', settings.CONFIG_NIGHT_CUSTOM_TEXT || '255');
  setSetting('CONFIG_NIGHT_CUSTOM_ACCENT', settings.CONFIG_NIGHT_CUSTOM_ACCENT || '255');
  setSetting('CONFIG_WEATHER_ICON_STYLE', settings.CONFIG_WEATHER_ICON_STYLE || '1');
  setSetting('CONFIG_AQI_UNIT', settings.CONFIG_AQI_UNIT || '0');
  setSetting('CONFIG_ALTITUDE_UNIT', settings.CONFIG_ALTITUDE_UNIT || '0');
  setSetting('CONFIG_SHAKE_LABEL_SECONDS', settings.CONFIG_SHAKE_LABEL_SECONDS || '3');
  setSetting('CONFIG_SHADOW_TRANSLUCENT', settings.CONFIG_SHADOW_TRANSLUCENT || 'true');
  setSetting('CONFIG_SHADOW_ANGLE', settings.CONFIG_SHADOW_ANGLE || '120');
  setSetting('CONFIG_BOTTOM_STYLE', settings.CONFIG_BOTTOM_STYLE || 'grid');
  setSetting('CONFIG_DIGITAL_SIDES', settings.CONFIG_DIGITAL_SIDES || 'none');
  setSetting('CONFIG_INCOMPATIBLE_SLOTS', settings.CONFIG_INCOMPATIBLE_SLOTS ? 'true' : 'false');
  setSetting('CONFIG_CLOCK_FONT', settings.CONFIG_CLOCK_FONT || '8');
  setSetting('CONFIG_UPPER_MIDDLE_LINE1_SHAKE', settings.CONFIG_UPPER_MIDDLE_LINE1_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_UPPER_MIDDLE_LINE1_ICON_ROW', settings.CONFIG_UPPER_MIDDLE_LINE1_ICON_ROW === '1' ? '1' : (settings.CONFIG_UPPER_MIDDLE_LINE1_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_UPPER_MIDDLE_LINE1_BIG_ICON', settings.CONFIG_UPPER_MIDDLE_LINE1_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_UPPER_MIDDLE_LINE2_SHAKE', settings.CONFIG_UPPER_MIDDLE_LINE2_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_UPPER_MIDDLE_LINE2_ICON_ROW', settings.CONFIG_UPPER_MIDDLE_LINE2_ICON_ROW === '1' ? '1' : (settings.CONFIG_UPPER_MIDDLE_LINE2_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_UPPER_MIDDLE_LINE2_BIG_ICON', settings.CONFIG_UPPER_MIDDLE_LINE2_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_BOTTOM_MIDDLE_LINE1_SHAKE', settings.CONFIG_BOTTOM_MIDDLE_LINE1_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_BOTTOM_MIDDLE_LINE1_ICON_ROW', settings.CONFIG_BOTTOM_MIDDLE_LINE1_ICON_ROW === '1' ? '1' : (settings.CONFIG_BOTTOM_MIDDLE_LINE1_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_BOTTOM_MIDDLE_LINE1_BIG_ICON', settings.CONFIG_BOTTOM_MIDDLE_LINE1_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_BOTTOM_MIDDLE_LINE2_SHAKE', settings.CONFIG_BOTTOM_MIDDLE_LINE2_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_BOTTOM_MIDDLE_LINE2_ICON_ROW', settings.CONFIG_BOTTOM_MIDDLE_LINE2_ICON_ROW === '1' ? '1' : (settings.CONFIG_BOTTOM_MIDDLE_LINE2_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_BOTTOM_MIDDLE_LINE2_BIG_ICON', settings.CONFIG_BOTTOM_MIDDLE_LINE2_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_MIDDLE_LEFT_LINE1_SHAKE', settings.CONFIG_MIDDLE_LEFT_LINE1_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_MIDDLE_LEFT_LINE1_ICON_ROW', settings.CONFIG_MIDDLE_LEFT_LINE1_ICON_ROW === '1' ? '1' : (settings.CONFIG_MIDDLE_LEFT_LINE1_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_MIDDLE_LEFT_LINE1_BIG_ICON', settings.CONFIG_MIDDLE_LEFT_LINE1_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_MIDDLE_LEFT_LINE2_SHAKE', settings.CONFIG_MIDDLE_LEFT_LINE2_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_MIDDLE_LEFT_LINE2_ICON_ROW', settings.CONFIG_MIDDLE_LEFT_LINE2_ICON_ROW === '1' ? '1' : (settings.CONFIG_MIDDLE_LEFT_LINE2_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_MIDDLE_LEFT_LINE2_BIG_ICON', settings.CONFIG_MIDDLE_LEFT_LINE2_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_MIDDLE_RIGHT_LINE1_SHAKE', settings.CONFIG_MIDDLE_RIGHT_LINE1_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_MIDDLE_RIGHT_LINE1_ICON_ROW', settings.CONFIG_MIDDLE_RIGHT_LINE1_ICON_ROW === '1' ? '1' : (settings.CONFIG_MIDDLE_RIGHT_LINE1_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_MIDDLE_RIGHT_LINE1_BIG_ICON', settings.CONFIG_MIDDLE_RIGHT_LINE1_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_MIDDLE_RIGHT_LINE2_SHAKE', settings.CONFIG_MIDDLE_RIGHT_LINE2_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_MIDDLE_RIGHT_LINE2_ICON_ROW', settings.CONFIG_MIDDLE_RIGHT_LINE2_ICON_ROW === '1' ? '1' : (settings.CONFIG_MIDDLE_RIGHT_LINE2_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_MIDDLE_RIGHT_LINE2_BIG_ICON', settings.CONFIG_MIDDLE_RIGHT_LINE2_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_CORNER_TL_SHAKE', settings.CONFIG_CORNER_TL_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_CORNER_TL_ICON_ROW', settings.CONFIG_CORNER_TL_ICON_ROW === '1' ? '1' : (settings.CONFIG_CORNER_TL_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_CORNER_TL_BIG_ICON', settings.CONFIG_CORNER_TL_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_CORNER_TR_SHAKE', settings.CONFIG_CORNER_TR_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_CORNER_TR_ICON_ROW', settings.CONFIG_CORNER_TR_ICON_ROW === '1' ? '1' : (settings.CONFIG_CORNER_TR_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_CORNER_TR_BIG_ICON', settings.CONFIG_CORNER_TR_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_CORNER_BL_SHAKE', settings.CONFIG_CORNER_BL_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_CORNER_BL_ICON_ROW', settings.CONFIG_CORNER_BL_ICON_ROW === '1' ? '1' : (settings.CONFIG_CORNER_BL_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_CORNER_BL_BIG_ICON', settings.CONFIG_CORNER_BL_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_CORNER_BR_SHAKE', settings.CONFIG_CORNER_BR_SHAKE === '1' ? '1' : '0');
    setSetting('CONFIG_CORNER_BR_ICON_ROW', settings.CONFIG_CORNER_BR_ICON_ROW === '1' ? '1' : (settings.CONFIG_CORNER_BR_ICON_ROW === '0' ? '0' : ''));
  setSetting('CONFIG_CORNER_BR_BIG_ICON', settings.CONFIG_CORNER_BR_BIG_ICON === '1' ? '1' : '0');
  setSetting('CONFIG_USE_CUSTOM_BG', settings.CONFIG_USE_CUSTOM_BG ? 'true' : 'false');
  setSetting('CONFIG_BG_SOURCE', settings.CONFIG_BG_SOURCE || 'p:1');
  setSetting('CONFIG_USE_WEATHER_BG', settings.CONFIG_USE_WEATHER_BG ? 'true' : 'false');
  setSetting('CONFIG_WEATHER_BG_STYLE', settings.CONFIG_WEATHER_BG_STYLE || '');
  setSetting('CONFIG_BG_TRANSLUCENT', settings.CONFIG_BG_TRANSLUCENT ? 'true' : 'false');
  setSetting('CONFIG_BG_CYCLE', (settings.CONFIG_BG_CYCLE === '1' || settings.CONFIG_BG_CYCLE === '2') ? settings.CONFIG_BG_CYCLE : '0');
  setSetting('CONFIG_USE_PLUGIN_BG', settings.CONFIG_USE_PLUGIN_BG ? 'true' : 'false');
  setSetting('CONFIG_PLUGIN_BG_SOURCE', settings.CONFIG_PLUGIN_BG_SOURCE || '');
  setSetting('CONFIG_PLUGIN_BG_DITHER', ['none', 'fs', 'atkinson', 'bayer4', 'bayer8'].indexOf(settings.CONFIG_PLUGIN_BG_DITHER) >= 0 ? settings.CONFIG_PLUGIN_BG_DITHER : 'fs');
  setSetting('CONFIG_PLUGIN_BG_COLOR', ['neutral', 'vivid', 'soft', 'bw', 'sepia'].indexOf(settings.CONFIG_PLUGIN_BG_COLOR) >= 0 ? settings.CONFIG_PLUGIN_BG_COLOR : 'neutral');
  setSetting('CONFIG_PLUGIN_BG_FIT', ['fill', 'full', '75', '50', 'center'].indexOf(settings.CONFIG_PLUGIN_BG_FIT) >= 0 ? settings.CONFIG_PLUGIN_BG_FIT : 'fill');
  setSetting('CONFIG_BG_AUTO_SCHEME', settings.CONFIG_BG_AUTO_SCHEME ? 'true' : 'false');
  setSetting('CONFIG_PLUGIN_BG_CACHE', settings.CONFIG_PLUGIN_BG_CACHE ? 'true' : 'false');
  bgImageSync.applySlotUpdates(settings.CONFIG_BG_SLOT_UPDATES);
  setSetting('CONFIG_UPPER_MIDDLE_LINE1_CONTENT', (settings.CONFIG_UPPER_MIDDLE_LINE1_CONTENT_ANALOG || settings.CONFIG_UPPER_MIDDLE_LINE1_CONTENT) || '0');
  setSetting('CONFIG_UPPER_MIDDLE_LINE1_COLOR', (settings.CONFIG_UPPER_MIDDLE_LINE1_COLOR_ANALOG || settings.CONFIG_UPPER_MIDDLE_LINE1_COLOR) || '0');
  setSetting('CONFIG_UPPER_MIDDLE_LINE2_CONTENT', (settings.CONFIG_UPPER_MIDDLE_LINE2_CONTENT_ANALOG || settings.CONFIG_UPPER_MIDDLE_LINE2_CONTENT) || '0');
  setSetting('CONFIG_UPPER_MIDDLE_LINE2_COLOR', (settings.CONFIG_UPPER_MIDDLE_LINE2_COLOR_ANALOG || settings.CONFIG_UPPER_MIDDLE_LINE2_COLOR) || '0');
  setSetting('CONFIG_BOTTOM_MIDDLE_LINE1_CONTENT', (settings.CONFIG_BOTTOM_MIDDLE_LINE1_CONTENT_ANALOG || settings.CONFIG_BOTTOM_MIDDLE_LINE1_CONTENT) || '105');
  setSetting('CONFIG_BOTTOM_MIDDLE_LINE1_COLOR', (settings.CONFIG_BOTTOM_MIDDLE_LINE1_COLOR_ANALOG || settings.CONFIG_BOTTOM_MIDDLE_LINE1_COLOR) || '0');
  setSetting('CONFIG_BOTTOM_MIDDLE_LINE2_CONTENT', settings.CONFIG_BOTTOM_MIDDLE_LINE2_CONTENT || '0');
  setSetting('CONFIG_BOTTOM_MIDDLE_LINE2_COLOR', settings.CONFIG_BOTTOM_MIDDLE_LINE2_COLOR || '0');
  setSetting('CONFIG_MIDDLE_LEFT_LINE1_CONTENT', (settings.CONFIG_MIDDLE_LEFT_LINE1_CONTENT_ANALOG || settings.CONFIG_MIDDLE_LEFT_LINE1_CONTENT) || '0');
  setSetting('CONFIG_MIDDLE_LEFT_LINE1_COLOR', (settings.CONFIG_MIDDLE_LEFT_LINE1_COLOR_ANALOG || settings.CONFIG_MIDDLE_LEFT_LINE1_COLOR) || '0');
  setSetting('CONFIG_MIDDLE_LEFT_LINE2_CONTENT', (settings.CONFIG_MIDDLE_LEFT_LINE2_CONTENT_ANALOG || settings.CONFIG_MIDDLE_LEFT_LINE2_CONTENT) || '0');
  setSetting('CONFIG_MIDDLE_LEFT_LINE2_COLOR', (settings.CONFIG_MIDDLE_LEFT_LINE2_COLOR_ANALOG || settings.CONFIG_MIDDLE_LEFT_LINE2_COLOR) || '0');
  setSetting('CONFIG_MIDDLE_RIGHT_LINE1_CONTENT', (settings.CONFIG_MIDDLE_RIGHT_LINE1_CONTENT_ANALOG || settings.CONFIG_MIDDLE_RIGHT_LINE1_CONTENT) || '0');
  setSetting('CONFIG_MIDDLE_RIGHT_LINE1_COLOR', (settings.CONFIG_MIDDLE_RIGHT_LINE1_COLOR_ANALOG || settings.CONFIG_MIDDLE_RIGHT_LINE1_COLOR) || '0');
  setSetting('CONFIG_MIDDLE_RIGHT_LINE2_CONTENT', (settings.CONFIG_MIDDLE_RIGHT_LINE2_CONTENT_ANALOG || settings.CONFIG_MIDDLE_RIGHT_LINE2_CONTENT) || '0');
  setSetting('CONFIG_MIDDLE_RIGHT_LINE2_COLOR', (settings.CONFIG_MIDDLE_RIGHT_LINE2_COLOR_ANALOG || settings.CONFIG_MIDDLE_RIGHT_LINE2_COLOR) || '0');
  setSetting('CONFIG_CORNER_TL', settings.CONFIG_CORNER_TL || '0');
  setSetting('CONFIG_CORNER_TR', settings.CONFIG_CORNER_TR || '0');
  setSetting('CONFIG_CORNER_BL', settings.CONFIG_CORNER_BL || '0');
  setSetting('CONFIG_CORNER_BR', settings.CONFIG_CORNER_BR || '0');
  setSetting('CONFIG_UPPER_MIDDLE_LINE1_CUSTOM_PRIMS', (settings.CONFIG_UPPER_MIDDLE_LINE1_CUSTOM_PRIMS_ANALOG || settings.CONFIG_UPPER_MIDDLE_LINE1_CUSTOM_PRIMS) || '');
  setSetting('CONFIG_UPPER_MIDDLE_LINE2_CUSTOM_PRIMS', (settings.CONFIG_UPPER_MIDDLE_LINE2_CUSTOM_PRIMS_ANALOG || settings.CONFIG_UPPER_MIDDLE_LINE2_CUSTOM_PRIMS) || '');
  setSetting('CONFIG_BOTTOM_MIDDLE_LINE1_CUSTOM_PRIMS', (settings.CONFIG_BOTTOM_MIDDLE_LINE1_CUSTOM_PRIMS_ANALOG || settings.CONFIG_BOTTOM_MIDDLE_LINE1_CUSTOM_PRIMS) || '');
  setSetting('CONFIG_MIDDLE_LEFT_LINE1_CUSTOM_PRIMS', (settings.CONFIG_MIDDLE_LEFT_LINE1_CUSTOM_PRIMS_ANALOG || settings.CONFIG_MIDDLE_LEFT_LINE1_CUSTOM_PRIMS) || '');
  setSetting('CONFIG_MIDDLE_LEFT_LINE2_CUSTOM_PRIMS', (settings.CONFIG_MIDDLE_LEFT_LINE2_CUSTOM_PRIMS_ANALOG || settings.CONFIG_MIDDLE_LEFT_LINE2_CUSTOM_PRIMS) || '');
  setSetting('CONFIG_MIDDLE_RIGHT_LINE1_CUSTOM_PRIMS', (settings.CONFIG_MIDDLE_RIGHT_LINE1_CUSTOM_PRIMS_ANALOG || settings.CONFIG_MIDDLE_RIGHT_LINE1_CUSTOM_PRIMS) || '');
  setSetting('CONFIG_MIDDLE_RIGHT_LINE2_CUSTOM_PRIMS', (settings.CONFIG_MIDDLE_RIGHT_LINE2_CUSTOM_PRIMS_ANALOG || settings.CONFIG_MIDDLE_RIGHT_LINE2_CUSTOM_PRIMS) || '');
  setSetting('CONFIG_BOTTOM_MIDDLE_LINE2_CUSTOM_PRIMS', settings.CONFIG_BOTTOM_MIDDLE_LINE2_CUSTOM_PRIMS || '');
  setSetting('CONFIG_CORNER_TL_CUSTOM_PRIMS', settings.CONFIG_CORNER_TL_CUSTOM_PRIMS || '');
  setSetting('CONFIG_CORNER_TR_CUSTOM_PRIMS', settings.CONFIG_CORNER_TR_CUSTOM_PRIMS || '');
  setSetting('CONFIG_CORNER_BL_CUSTOM_PRIMS', settings.CONFIG_CORNER_BL_CUSTOM_PRIMS || '');
  setSetting('CONFIG_CORNER_BR_CUSTOM_PRIMS', settings.CONFIG_CORNER_BR_CUSTOM_PRIMS || '');
  setSetting('CONFIG_CORNER_TL_COLOR', settings.CONFIG_CORNER_TL_COLOR || '0');
  setSetting('CONFIG_CORNER_TR_COLOR', settings.CONFIG_CORNER_TR_COLOR || '0');
  setSetting('CONFIG_CORNER_BL_COLOR', settings.CONFIG_CORNER_BL_COLOR || '0');
  setSetting('CONFIG_CORNER_BR_COLOR', settings.CONFIG_CORNER_BR_COLOR || '0');
  setSetting('CONFIG_STEP_GOAL', settings.CONFIG_STEP_GOAL || '10000');
  setSetting('CONFIG_STARTUP_CLOCK_ANIM_MODE', settings.CONFIG_STARTUP_CLOCK_ANIM_MODE || '4');
  setSetting('CONFIG_CLOCK_ANIM_STYLES', settings.CONFIG_CLOCK_ANIM_STYLES || '3');
  setSetting('CONFIG_CLOCK_ANIM_WHEN', settings.CONFIG_CLOCK_ANIM_WHEN || '1');
  setSetting('CONFIG_CLOCK_ANIM_MODE', settings.CONFIG_CLOCK_ANIM_MODE || '');
  setSetting('CONFIG_CLOCK_ANIM_SEL', settings.CONFIG_CLOCK_ANIM_SEL || '');
  setSetting('CONFIG_CLOCK_ANIM_PLAY', String(settings.CONFIG_CLOCK_ANIM_PLAY || '0'));
  setSetting('CONFIG_CLOCK_ANIM_SPEED', settings.CONFIG_CLOCK_ANIM_SPEED || '4');
  for (var gi = 0; gi < 4; gi++) {
    setSetting('CONFIG_GRID_ROW_' + gi, String(settings['CONFIG_GRID_ROW_' + gi] !== undefined ? settings['CONFIG_GRID_ROW_' + gi] : gi));
    setSetting('CONFIG_GRID_TZ_' + gi, String(settings['CONFIG_GRID_TZ_' + gi] || '0'));
    setSetting('CONFIG_GRID_COLOR_' + gi, String(settings['CONFIG_GRID_COLOR_' + gi] || '0'));
    setSetting('CONFIG_GRID_CUSTOM_' + gi, String(settings['CONFIG_GRID_CUSTOM_' + gi] || '255'));
  }
  setSetting('CONFIG_BG_ANIM_MODE', settings.CONFIG_BG_ANIM_MODE || '0');
  setSetting('CONFIG_SHAKE_ANIM_MODE', settings.CONFIG_SHAKE_ANIM_MODE || '0');
  setSetting('CONFIG_OUTLINE_ENABLED', settings.CONFIG_OUTLINE_ENABLED || '1');
  setSetting('CONFIG_BATTERY_SAVER_ENABLED', settings.CONFIG_BATTERY_SAVER_ENABLED ? 'true' : 'false');
  setSetting('CONFIG_CORNER_FONT', settings.CONFIG_CORNER_FONT || '27');
  setSetting('CONFIG_TEST_MODE', settings.CONFIG_TEST_MODE ? 'true' : 'false');
  setSetting('CONFIG_TEST_DATETIME', settings.CONFIG_TEST_DATETIME || '');
  setSetting('CONFIG_DEBUG_OVERRIDE_ENABLED', settings.CONFIG_DEBUG_OVERRIDE_ENABLED ? 'true' : 'false');
  setSetting('CONFIG_DEBUG_OVERRIDE_DATA', settings.CONFIG_DEBUG_OVERRIDE_DATA || '');
  setSetting('CONFIG_PRESET_1_NAME', settings.CONFIG_PRESET_1_NAME || '');
  setSetting('CONFIG_PRESET_1_JSON', settings.CONFIG_PRESET_1_JSON || '');
  setSetting('CONFIG_PRESET_1_IMAGE', settings.CONFIG_PRESET_1_IMAGE || '');
  setSetting('CONFIG_PRESET_2_NAME', settings.CONFIG_PRESET_2_NAME || '');
  setSetting('CONFIG_PRESET_2_JSON', settings.CONFIG_PRESET_2_JSON || '');
  setSetting('CONFIG_PRESET_2_IMAGE', settings.CONFIG_PRESET_2_IMAGE || '');
  setSetting('CONFIG_PRESET_3_NAME', settings.CONFIG_PRESET_3_NAME || '');
  setSetting('CONFIG_PRESET_3_JSON', settings.CONFIG_PRESET_3_JSON || '');
  setSetting('CONFIG_PRESET_3_IMAGE', settings.CONFIG_PRESET_3_IMAGE || '');
  setSetting('CONFIG_PRESET_4_NAME', settings.CONFIG_PRESET_4_NAME || '');
  setSetting('CONFIG_PRESET_4_JSON', settings.CONFIG_PRESET_4_JSON || '');
  setSetting('CONFIG_PRESET_4_IMAGE', settings.CONFIG_PRESET_4_IMAGE || '');
  setSetting('CONFIG_PRESET_5_NAME', settings.CONFIG_PRESET_5_NAME || '');
  setSetting('CONFIG_PRESET_5_JSON', settings.CONFIG_PRESET_5_JSON || '');
  setSetting('CONFIG_PRESET_5_IMAGE', settings.CONFIG_PRESET_5_IMAGE || '');
  setSetting('CONFIG_PRESET_6_NAME', settings.CONFIG_PRESET_6_NAME || '');
  setSetting('CONFIG_PRESET_6_JSON', settings.CONFIG_PRESET_6_JSON || '');
  setSetting('CONFIG_PRESET_6_IMAGE', settings.CONFIG_PRESET_6_IMAGE || '');
  (function () {
    var nowMs = Date.now();
    for (var n = 1; n <= scheduledStyle.SLOT_COUNT; n++) {
      scheduledStyle.persistSlotSchedule(n, settings['CONFIG_PRESET_' + n + '_SCHEDULE'], nowMs);
    }
  })();
  setSetting('CONFIG_DRAW_DEBUG', settings.CONFIG_DRAW_DEBUG ? 'true' : 'false');
  setSetting('CONFIG_HOURLY_VIBE_MODE', settings.CONFIG_HOURLY_VIBE_MODE || '0');
  setSetting('CONFIG_HOURLY_VIBE_INTERVAL_MIN', settings.CONFIG_HOURLY_VIBE_INTERVAL_MIN || '30');
  setSetting('CONFIG_HOURLY_VIBE_PATTERN', settings.CONFIG_HOURLY_VIBE_PATTERN || '0');
  setSetting('CONFIG_BT_LOST_VIBE', settings.CONFIG_BT_LOST_VIBE || '0');
  setSetting('CONFIG_HOURLY_VIBE_SOUND', settings.CONFIG_HOURLY_VIBE_SOUND || '0');
  setSetting('CONFIG_BT_LOST_BEEP', settings.CONFIG_BT_LOST_BEEP || '0');
  setSetting('CONFIG_BEEP_VOLUME', settings.CONFIG_BEEP_VOLUME || '50');
  setSetting('CONFIG_HOURLY_VIBE_START_TIME', settings.CONFIG_HOURLY_VIBE_START_TIME || '00:00');
  setSetting('CONFIG_HOURLY_VIBE_END_TIME', settings.CONFIG_HOURLY_VIBE_END_TIME || '00:00');
  setSetting('CONFIG_HOURLY_VIBE_DAYS_MASK', settings.CONFIG_HOURLY_VIBE_DAYS_MASK || '127');
  setSetting('CONFIG_HOURLY_VIBE_OVERRIDE_QUIET', settings.CONFIG_HOURLY_VIBE_OVERRIDE_QUIET === false ? 'false' : 'true');
  if (settings.CONFIG_WEATHER_SOURCE) setSetting('CONFIG_WEATHER_SOURCE', (/^plugin:[^\s]+$/.test(settings.CONFIG_WEATHER_SOURCE) ? settings.CONFIG_WEATHER_SOURCE : 'plugin'));
  if (settings.CONFIG_PLUGIN_SLOTS !== undefined) pluginManager.setSlots(settings.CONFIG_PLUGIN_SLOTS);

  sendFlatDict({});
  pluginBg.apply();
  bgImageSync.syncIfNeeded();

  scheduleRefresh();
  // Changing the weather source must show its data now, not after the next scheduled fetch: force
  // past the "fetched recently, location unchanged" shortcut.
  var sourceChanged = getSetting('CONFIG_WEATHER_SOURCE', 'plugin') !== weatherSourceBefore;
  refreshAndSend(!!settings.CONFIG_FORCE_REFRESH || sourceChanged, false);
}

configBridge.install(function () {
  var current = buildCurrent();
  current.liveMode = true;
  return configPage().buildConfigHtml(current);
}, applySettingsObject, pluginManager, preferences);
