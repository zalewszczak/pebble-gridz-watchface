// Builds the settings object in the configuration webview and returns it
module.exports =
'function collectSettings(forceRefresh) {' +
'  var mins = parseInt(document.getElementById("updateMins").value, 10);' +
'  if (isNaN(mins) || mins < 5) mins = 60;' +
'  if (mins > 180) mins = 180;' +
'  var showSecondsVal = document.getElementById("showSeconds").checked;' +
'  var avail = computeSlotAvailability();' +
'  function dualCtxVal(base, field, ctx) {' +
'    var el = document.getElementById(base + field);' +
'    return el ? el.value : "0";' +
'  }' +
'  var settings = {' +
'    CONFIG_UPDATE_MINS: mins,' +
'    CONFIG_TEMP_UNIT: document.getElementById("tempUnit").value,' +
'    CONFIG_WIND_SPEED_UNIT: document.getElementById("windSpeedUnit").value,' +
'    CONFIG_AQI_UNIT: document.getElementById("aqiUnit").value,' +
'    CONFIG_ALTITUDE_UNIT: document.getElementById("altitudeUnit").value,' +
'    CONFIG_WEATHER_ICON_STYLE: document.getElementById("weatherIconStyle").value,' +
'    CONFIG_SHOW_SECONDS: showSecondsVal,' +
'    CONFIG_BOTTOM_STYLE: document.getElementById("bottomStyleValue").value,' +
'    CONFIG_DIGITAL_SIDES: document.getElementById("digitalSides").value,' +
'    CONFIG_INCOMPATIBLE_SLOTS: document.getElementById("incompatibleSlots").checked,' +
'    CONFIG_CLOCK_FONT: document.getElementById("clockFont").value,' +
'    CONFIG_CUSTOM_BG: document.getElementById("customBgValue").value,' +
'    CONFIG_CUSTOM_TEXT: document.getElementById("customTextValue").value,' +
'    CONFIG_CUSTOM_ACCENT: document.getElementById("customAccentValue").value,' +
'    CONFIG_NIGHT_ENABLED: document.getElementById("nightEnabled").checked,' +
'    CONFIG_NIGHT_CUSTOM_BG: document.getElementById("nightCustomBgValue").value,' +
'    CONFIG_NIGHT_CUSTOM_TEXT: document.getElementById("nightCustomTextValue").value,' +
'    CONFIG_NIGHT_CUSTOM_ACCENT: document.getElementById("nightCustomAccentValue").value,' +
'    CONFIG_UPPER_MIDDLE_LINE1_SHAKE: document.getElementById("upperMiddleLine1Shake").value,' +
'    CONFIG_UPPER_MIDDLE_LINE1_ICON_ROW: document.getElementById("upperMiddleLine1IconRow").value,' +
'    CONFIG_UPPER_MIDDLE_LINE1_BIG_ICON: document.getElementById("upperMiddleLine1BigIcon").value,' +
'    CONFIG_UPPER_MIDDLE_LINE2_SHAKE: document.getElementById("upperMiddleLine2Shake").value,' +
'    CONFIG_UPPER_MIDDLE_LINE2_ICON_ROW: document.getElementById("upperMiddleLine2IconRow").value,' +
'    CONFIG_UPPER_MIDDLE_LINE2_BIG_ICON: document.getElementById("upperMiddleLine2BigIcon").value,' +
'    CONFIG_BOTTOM_MIDDLE_LINE1_SHAKE: document.getElementById("bottomMiddleLine1Shake").value,' +
'    CONFIG_BOTTOM_MIDDLE_LINE1_ICON_ROW: document.getElementById("bottomMiddleLine1IconRow").value,' +
'    CONFIG_BOTTOM_MIDDLE_LINE1_BIG_ICON: document.getElementById("bottomMiddleLine1BigIcon").value,' +
'    CONFIG_BOTTOM_MIDDLE_LINE2_SHAKE: document.getElementById("bottomMiddleLine2Shake").value,' +
'    CONFIG_BOTTOM_MIDDLE_LINE2_ICON_ROW: document.getElementById("bottomMiddleLine2IconRow").value,' +
'    CONFIG_BOTTOM_MIDDLE_LINE2_BIG_ICON: document.getElementById("bottomMiddleLine2BigIcon").value,' +
'    CONFIG_MIDDLE_LEFT_LINE1_SHAKE: document.getElementById("middleLeftLine1Shake").value,' +
'    CONFIG_MIDDLE_LEFT_LINE1_ICON_ROW: document.getElementById("middleLeftLine1IconRow").value,' +
'    CONFIG_MIDDLE_LEFT_LINE1_BIG_ICON: document.getElementById("middleLeftLine1BigIcon").value,' +
'    CONFIG_MIDDLE_LEFT_LINE2_SHAKE: document.getElementById("middleLeftLine2Shake").value,' +
'    CONFIG_MIDDLE_LEFT_LINE2_ICON_ROW: document.getElementById("middleLeftLine2IconRow").value,' +
'    CONFIG_MIDDLE_LEFT_LINE2_BIG_ICON: document.getElementById("middleLeftLine2BigIcon").value,' +
'    CONFIG_MIDDLE_RIGHT_LINE1_SHAKE: document.getElementById("middleRightLine1Shake").value,' +
'    CONFIG_MIDDLE_RIGHT_LINE1_ICON_ROW: document.getElementById("middleRightLine1IconRow").value,' +
'    CONFIG_MIDDLE_RIGHT_LINE1_BIG_ICON: document.getElementById("middleRightLine1BigIcon").value,' +
'    CONFIG_MIDDLE_RIGHT_LINE2_SHAKE: document.getElementById("middleRightLine2Shake").value,' +
'    CONFIG_MIDDLE_RIGHT_LINE2_ICON_ROW: document.getElementById("middleRightLine2IconRow").value,' +
'    CONFIG_MIDDLE_RIGHT_LINE2_BIG_ICON: document.getElementById("middleRightLine2BigIcon").value,' +
'    CONFIG_CORNER_TL_SHAKE: document.getElementById("cornerTLShake").value,' +
'    CONFIG_CORNER_TL_ICON_ROW: document.getElementById("cornerTLIconRow").value,' +
'    CONFIG_CORNER_TL_BIG_ICON: document.getElementById("cornerTLBigIcon").value,' +
'    CONFIG_CORNER_TR_SHAKE: document.getElementById("cornerTRShake").value,' +
'    CONFIG_CORNER_TR_ICON_ROW: document.getElementById("cornerTRIconRow").value,' +
'    CONFIG_CORNER_TR_BIG_ICON: document.getElementById("cornerTRBigIcon").value,' +
'    CONFIG_CORNER_BL_SHAKE: document.getElementById("cornerBLShake").value,' +
'    CONFIG_CORNER_BL_ICON_ROW: document.getElementById("cornerBLIconRow").value,' +
'    CONFIG_CORNER_BL_BIG_ICON: document.getElementById("cornerBLBigIcon").value,' +
'    CONFIG_CORNER_BR_SHAKE: document.getElementById("cornerBRShake").value,' +
'    CONFIG_CORNER_BR_ICON_ROW: document.getElementById("cornerBRIconRow").value,' +
'    CONFIG_CORNER_BR_BIG_ICON: document.getElementById("cornerBRBigIcon").value,' +
'    CONFIG_USE_CUSTOM_BG: document.getElementById("useCustomBg").checked,' +
'    CONFIG_BG_SOURCE: document.getElementById("bgSource").value,' +
'    CONFIG_USE_WEATHER_BG: document.getElementById("useWeatherBg").checked,' +
'    CONFIG_WEATHER_BG_STYLE: document.getElementById("weatherBgStyle").value,' +
'    CONFIG_BG_TRANSLUCENT: document.getElementById("bgTranslucent").checked,' +
'    CONFIG_BG_CYCLE: document.getElementById("bgCycle") ? document.getElementById("bgCycle").value : "0",' +
'    CONFIG_USE_PLUGIN_BG: document.getElementById("usePluginBg").checked,' +
'    CONFIG_PLUGIN_BG_SOURCE: document.getElementById("pluginBgSource").value,' +
'    CONFIG_PLUGIN_BG_DITHER: document.getElementById("pluginBgDither").value,' +
'    CONFIG_PLUGIN_BG_COLOR: document.getElementById("pluginBgColor").value,' +
'    CONFIG_PLUGIN_BG_FIT: document.getElementById("pluginBgFit").value,' +
'    CONFIG_BG_AUTO_SCHEME: document.getElementById("bgAutoScheme") ? document.getElementById("bgAutoScheme").checked : false,' +
'    CONFIG_PLUGIN_BG_CACHE: document.getElementById("pluginBgCache").checked,' +
'    CONFIG_BG_SLOT_UPDATES: (typeof bgSlotUpdates === "object" && bgSlotUpdates) ? bgSlotUpdates : {},' +
'    CONFIG_UPPER_MIDDLE_LINE1_CONTENT: dualCtxVal("upperMiddleLine1", "Content", "analog"),' +
'    CONFIG_UPPER_MIDDLE_LINE1_COLOR: dualCtxVal("upperMiddleLine1", "Color", "analog"),' +
'    CONFIG_UPPER_MIDDLE_LINE2_CONTENT: dualCtxVal("upperMiddleLine2", "Content", "analog"),' +
'    CONFIG_UPPER_MIDDLE_LINE2_COLOR: dualCtxVal("upperMiddleLine2", "Color", "analog"),' +
'    CONFIG_BOTTOM_MIDDLE_LINE1_CONTENT: dualCtxVal("bottomMiddleLine1", "Content", "analog"),' +
'    CONFIG_BOTTOM_MIDDLE_LINE1_COLOR: dualCtxVal("bottomMiddleLine1", "Color", "analog"),' +
'    CONFIG_BOTTOM_MIDDLE_LINE2_CONTENT: !avail.bottom2 ? "0" : document.getElementById("bottomMiddleLine2Content").value,' +
'    CONFIG_BOTTOM_MIDDLE_LINE2_COLOR: document.getElementById("bottomMiddleLine2Color").value,' +
'    CONFIG_MIDDLE_LEFT_LINE1_CONTENT: dualCtxVal("middleLeftLine1", "Content", "analog"),' +
'    CONFIG_MIDDLE_LEFT_LINE1_COLOR: dualCtxVal("middleLeftLine1", "Color", "analog"),' +
'    CONFIG_MIDDLE_LEFT_LINE2_CONTENT: dualCtxVal("middleLeftLine2", "Content", "analog"),' +
'    CONFIG_MIDDLE_LEFT_LINE2_COLOR: dualCtxVal("middleLeftLine2", "Color", "analog"),' +
'    CONFIG_MIDDLE_RIGHT_LINE1_CONTENT: dualCtxVal("middleRightLine1", "Content", "analog"),' +
'    CONFIG_MIDDLE_RIGHT_LINE1_COLOR: dualCtxVal("middleRightLine1", "Color", "analog"),' +
'    CONFIG_MIDDLE_RIGHT_LINE2_CONTENT: dualCtxVal("middleRightLine2", "Content", "analog"),' +
'    CONFIG_MIDDLE_RIGHT_LINE2_COLOR: dualCtxVal("middleRightLine2", "Color", "analog"),' +
'    CONFIG_STARTUP_CLOCK_ANIM_MODE: document.getElementById("startupClockAnimMode").value,' +
'    CONFIG_CLOCK_ANIM_STYLES: document.getElementById("clockAnimStyles").value,' +
'    CONFIG_CLOCK_ANIM_WHEN: document.getElementById("clockAnimWhen").value,' +
'    CONFIG_CLOCK_ANIM_MODE: document.getElementById("clockAnimMode").value, CONFIG_CLOCK_ANIM_SEL: document.getElementById("clockAnimSel").value, CONFIG_CLOCK_ANIM_PLAY: document.getElementById("clockAnimPlay").value,' +
'    CONFIG_CLOCK_ANIM_SPEED: document.getElementById("clockAnimSpeed").value,' +
'    CONFIG_GRID_ROW_0: document.getElementById("gridRow0").value, CONFIG_GRID_ROW_1: document.getElementById("gridRow1").value,' +
'    CONFIG_GRID_ROW_2: document.getElementById("gridRow2").value, CONFIG_GRID_ROW_3: document.getElementById("gridRow3").value,' +
'    CONFIG_GRID_TZ_0: document.getElementById("gridTz0").value, CONFIG_GRID_TZ_1: document.getElementById("gridTz1").value,' +
'    CONFIG_GRID_TZ_2: document.getElementById("gridTz2").value, CONFIG_GRID_TZ_3: document.getElementById("gridTz3").value,' +
'    CONFIG_GRID_COLOR_0: document.getElementById("gridColor0").value, CONFIG_GRID_COLOR_1: document.getElementById("gridColor1").value,' +
'    CONFIG_GRID_COLOR_2: document.getElementById("gridColor2").value, CONFIG_GRID_COLOR_3: document.getElementById("gridColor3").value,' +
'    CONFIG_GRID_CUSTOM_0: document.getElementById("gridCustom0").value, CONFIG_GRID_CUSTOM_1: document.getElementById("gridCustom1").value,' +
'    CONFIG_GRID_CUSTOM_2: document.getElementById("gridCustom2").value, CONFIG_GRID_CUSTOM_3: document.getElementById("gridCustom3").value,' +
'    CONFIG_BG_ANIM_MODE: document.getElementById("bgAnimMode").value,' +
'    CONFIG_SHAKE_ANIM_MODE: document.getElementById("shakeAnimMode").value,' +
'    CONFIG_OUTLINE_ENABLED: document.getElementById("outlineStyle").value,' +
'    CONFIG_BATTERY_SAVER_ENABLED: document.getElementById("batterySaverEnabled").checked,' +
'    CONFIG_CORNER_FONT: document.getElementById("cornerFont").value,' +
'    CONFIG_CORNER_TL: document.getElementById("cornerTL").value,' +
'    CONFIG_CORNER_TR: document.getElementById("cornerTR").value,' +
'    CONFIG_CORNER_BL: document.getElementById("cornerBL").value,' +
'    CONFIG_CORNER_BR: document.getElementById("cornerBR").value,' +
'    CONFIG_CORNER_TL_COLOR: document.getElementById("cornerTLColor").value,' +
'    CONFIG_CORNER_TR_COLOR: document.getElementById("cornerTRColor").value,' +
'    CONFIG_CORNER_BL_COLOR: document.getElementById("cornerBLColor").value,' +
'    CONFIG_CORNER_BR_COLOR: document.getElementById("cornerBRColor").value,' +
'    CONFIG_UPPER_MIDDLE_LINE1_CUSTOM_PRIMS: dualCtxVal("upperMiddleLine1", "CustomPrims", "analog"),' +
'    CONFIG_UPPER_MIDDLE_LINE2_CUSTOM_PRIMS: dualCtxVal("upperMiddleLine2", "CustomPrims", "analog"),' +
'    CONFIG_BOTTOM_MIDDLE_LINE1_CUSTOM_PRIMS: dualCtxVal("bottomMiddleLine1", "CustomPrims", "analog"),' +
'    CONFIG_MIDDLE_LEFT_LINE1_CUSTOM_PRIMS: dualCtxVal("middleLeftLine1", "CustomPrims", "analog"),' +
'    CONFIG_MIDDLE_LEFT_LINE2_CUSTOM_PRIMS: dualCtxVal("middleLeftLine2", "CustomPrims", "analog"),' +
'    CONFIG_MIDDLE_RIGHT_LINE1_CUSTOM_PRIMS: dualCtxVal("middleRightLine1", "CustomPrims", "analog"),' +
'    CONFIG_MIDDLE_RIGHT_LINE2_CUSTOM_PRIMS: dualCtxVal("middleRightLine2", "CustomPrims", "analog"),' +
'    CONFIG_BOTTOM_MIDDLE_LINE2_CUSTOM_PRIMS: !avail.bottom2 ? "" : document.getElementById("bottomMiddleLine2CustomPrims").value,' +
'    CONFIG_CORNER_TL_CUSTOM_PRIMS: document.getElementById("cornerTLCustomPrims").value,' +
'    CONFIG_CORNER_TR_CUSTOM_PRIMS: document.getElementById("cornerTRCustomPrims").value,' +
'    CONFIG_CORNER_BL_CUSTOM_PRIMS: document.getElementById("cornerBLCustomPrims").value,' +
'    CONFIG_CORNER_BR_CUSTOM_PRIMS: document.getElementById("cornerBRCustomPrims").value,' +
'    CONFIG_STEP_GOAL: document.getElementById("stepGoal").value,' +
'    CONFIG_SHAKE_LABEL_SECONDS: document.getElementById("shakeLabelSeconds").value,' +
'    CONFIG_TEST_MODE: document.getElementById("testMode").checked,' +
'    CONFIG_TEST_DATETIME: document.getElementById("testDateTime").value,' +
'    CONFIG_DEBUG_OVERRIDE_ENABLED: document.getElementById("debugOverrideEnabled").checked,' +
'    CONFIG_DEBUG_OVERRIDE_DATA: document.getElementById("debugData").value,' +
'    CONFIG_PRESET_1_NAME: document.getElementById("presetSlot1Name").value,' +
'    CONFIG_PRESET_1_JSON: document.getElementById("presetSlot1Json").value,' +
'    CONFIG_PRESET_1_IMAGE: document.getElementById("presetSlot1Image").value,' +
'    CONFIG_PRESET_2_NAME: document.getElementById("presetSlot2Name").value,' +
'    CONFIG_PRESET_2_JSON: document.getElementById("presetSlot2Json").value,' +
'    CONFIG_PRESET_2_IMAGE: document.getElementById("presetSlot2Image").value,' +
'    CONFIG_PRESET_3_NAME: document.getElementById("presetSlot3Name").value,' +
'    CONFIG_PRESET_3_JSON: document.getElementById("presetSlot3Json").value,' +
'    CONFIG_PRESET_3_IMAGE: document.getElementById("presetSlot3Image").value,' +
'    CONFIG_PRESET_4_NAME: document.getElementById("presetSlot4Name").value,' +
'    CONFIG_PRESET_4_JSON: document.getElementById("presetSlot4Json").value,' +
'    CONFIG_PRESET_4_IMAGE: document.getElementById("presetSlot4Image").value,' +
'    CONFIG_PRESET_5_NAME: document.getElementById("presetSlot5Name").value,' +
'    CONFIG_PRESET_5_JSON: document.getElementById("presetSlot5Json").value,' +
'    CONFIG_PRESET_5_IMAGE: document.getElementById("presetSlot5Image").value,' +
'    CONFIG_PRESET_6_NAME: document.getElementById("presetSlot6Name").value,' +
'    CONFIG_PRESET_6_JSON: document.getElementById("presetSlot6Json").value,' +
'    CONFIG_PRESET_6_IMAGE: document.getElementById("presetSlot6Image").value,' +
'    CONFIG_PRESET_1_SCHEDULE: document.getElementById("presetSlot1Schedule").value,' +
'    CONFIG_PRESET_2_SCHEDULE: document.getElementById("presetSlot2Schedule").value,' +
'    CONFIG_PRESET_3_SCHEDULE: document.getElementById("presetSlot3Schedule").value,' +
'    CONFIG_PRESET_4_SCHEDULE: document.getElementById("presetSlot4Schedule").value,' +
'    CONFIG_PRESET_5_SCHEDULE: document.getElementById("presetSlot5Schedule").value,' +
'    CONFIG_PRESET_6_SCHEDULE: document.getElementById("presetSlot6Schedule").value,' +
'    CONFIG_DRAW_DEBUG: document.getElementById("drawDebug").checked,' +
'    CONFIG_HOURLY_VIBE_MODE: document.getElementById("hourlyVibeMode").value,' +
'    CONFIG_HOURLY_VIBE_INTERVAL_MIN: document.getElementById("hourlyVibeIntervalMin").value,' +
'    CONFIG_HOURLY_VIBE_PATTERN: document.getElementById("hourlyVibePattern").value,' +
'    CONFIG_BT_LOST_VIBE: document.getElementById("btLostVibe").value,' +
'    CONFIG_HOURLY_VIBE_SOUND: document.getElementById("hourlyVibeSound").value,' +
'    CONFIG_BT_LOST_BEEP: document.getElementById("btLostBeep").value,' +
'    CONFIG_BEEP_VOLUME: document.getElementById("beepVolume").value,' +
'    CONFIG_HOURLY_VIBE_START_TIME: document.getElementById("hourlyVibeStartTime").value,' +
'    CONFIG_HOURLY_VIBE_END_TIME: document.getElementById("hourlyVibeEndTime").value,' +
'    CONFIG_HOURLY_VIBE_DAYS_MASK: document.getElementById("hourlyVibeDaysMask").value,' +
'    CONFIG_HOURLY_VIBE_OVERRIDE_QUIET: (function () { var el = document.getElementById("hourlyVibeOverrideQuiet"); return el ? el.checked : true; })()' +
'  };' +
'  settings.CONFIG_FORCE_REFRESH = !!forceRefresh;' +
'  var wsEl = document.getElementById("weatherSource");' +
'  settings.CONFIG_WEATHER_SOURCE = (wsEl ? (wsEl.disabled ? wsEl.getAttribute("data-stored") : wsEl.value) : "plugin") || "plugin";' +
'  pluginGcSlots();' +
'  settings.CONFIG_PLUGIN_SLOTS = JSON.stringify(PLUGIN_SLOTS);' +
'  return settings;' +
'}' +
'function save(forceRefresh) {' +
'  var settings = collectSettings(forceRefresh);' +
'  if (LIVE.active) { liveSend(settings, true); return; }' +
'  if (typeof CL_SEEN_PENDING === "string" && CL_SEEN_PENDING) settings.CONFIG_CHANGELOG_SEEN = CL_SEEN_PENDING;' +
'  var returnTo = getQueryParam("return_to", "pebblejs://close#");' +
'  document.location = returnTo + encodeURIComponent(JSON.stringify(settings));' +
'}' +
'function phoneAction(payload) {' +
'  if (LIVE.active) { return Pebble.sendMessage("pkjs", { type: "action", payload: payload }).then(function () { liveStatus("Sent"); }, function () { liveStatus("Not sent: no connection to the phone app", true); }); }' +
'  var returnTo = getQueryParam("return_to", "pebblejs://close#");' +
'  document.location = returnTo + encodeURIComponent(JSON.stringify(payload));' +
'}' +
'var LIVE = { active: false, last: "", seen: "", busy: false, timer: null };' +
'function liveStatus(text, isError) {' +
'  var el = document.getElementById("liveStatus");' +
'  if (!el) return;' +
'  el.textContent = text;' +
'  el.style.color = isError ? "#d9822b" : "";' +
'}' +
'function liveJson(settings) {' +
'  var copy = {};' +
'  for (var k in settings) if (k !== "CONFIG_FORCE_REFRESH" && k !== "CONFIG_BG_SLOT_UPDATES" && k !== "CONFIG_DL_INDEX_UPDATE" && k !== "CONFIG_DL_LIBRARY_OPS") copy[k] = settings[k];' +
'  copy.__bg = Object.keys(settings.CONFIG_BG_SLOT_UPDATES || {}).join(",");' +
'  var lib = settings.CONFIG_DL_LIBRARY_OPS;' +
'  copy.__lib = lib ? lib.add.map(function (a) { return a.name; }).join(",") + "|" + lib.remove.join(",") : "";' +
'  copy.__dl = settings.CONFIG_DL_INDEX_UPDATE ? (settings.CONFIG_DL_INDEX_UPDATE.name || "clear") : "";' +
'  return JSON.stringify(copy);' +
'}' +
'function liveSend(settings, force) {' +
'  if (LIVE.busy) return;' +
'  LIVE.busy = true;' +
'  var json = liveJson(settings);' +
'  var sentBg = {};' +
'  for (var bk in (settings.CONFIG_BG_SLOT_UPDATES || {})) sentBg[bk] = true;' +
'  liveStatus("Sending\u2026");' +
'  Pebble.sendMessage("pkjs", { type: "settings", settings: settings }).then(function (reply) {' +
'    LIVE.busy = false;' +
'    if (reply && reply.ok === false) { liveStatus("Phone app reported an error", true); return; }' +
'    LIVE.last = json;' +
'    if (typeof bgSlotUpdates === "object") { for (var k in sentBg) delete bgSlotUpdates[k]; }' +
'    if (settings.CONFIG_DL_LIBRARY_OPS && typeof dlLibOpsSent === "function") dlLibOpsSent(settings.CONFIG_DL_LIBRARY_OPS);' +
'    if (settings.CONFIG_DL_INDEX_UPDATE && typeof dlUpdate !== "undefined" && dlUpdate === settings.CONFIG_DL_INDEX_UPDATE) dlUpdate = null;' +
'    liveStatus(force ? "Sent to the watch" : "Live \u2013 changes are sent to the watch");' +
'  }, function () {' +
'    LIVE.busy = false;' +
'    liveStatus("Could not reach the phone app \u2013 will retry", true);' +
'  });' +
'}' +
'function liveTick() {' +
'  if (LIVE.active && typeof pluginImageSync === "function") pluginImageSync();' +
'  if (!LIVE.active || LIVE.busy) return;' +
'  if (typeof AP !== "undefined" && AP.open) return;' + // the animation popup sends its own demo / final settings
'  var settings;' +
'  try { settings = collectSettings(false); } catch (e) { return; }' +
'  var json = liveJson(settings);' +
'  if (json === LIVE.last) { LIVE.seen = json; return; }' +
'  if (json !== LIVE.seen) { LIVE.seen = json; return; }' +
'  liveSend(settings, false);' +
'}' +
'function setModeUi(kind) {' +
'  var btn = document.getElementById("saveBtn");' +
'  if (btn) btn.textContent = (kind === "live") ? "Send" : "Save";' +
'  try { document.title = "Gridz Settings (" + kind + ")"; } catch (e) {}' +
'}' +
'function liveInit() {' +
'  if (typeof LIVE_MODE === "undefined" || !LIVE_MODE) { setModeUi("legacy"); return; }' +
'  if (typeof Pebble === "undefined" || typeof Pebble.sendMessage !== "function") { setModeUi("warn"); return; }' +
'  setModeUi("live");' +
'  LIVE.active = true;' +
'  try { LIVE.last = liveJson(collectSettings(false)); } catch (e) { LIVE.last = ""; }' +
'  LIVE.seen = LIVE.last;' +
'  liveStatus("Live \u2013 changes are sent to the watch");' +
'  LIVE.timer = setInterval(liveTick, 800);' +
'}' +
'function getQueryParam(name, defaultValue) {' +
'  var query = location.search.substring(1);' +
'  var vars = query.split("&");' +
'  for (var i = 0; i < vars.length; i++) {' +
'    var pair = vars[i].split("=");' +
'    if (pair[0] === name) return decodeURIComponent(pair[1] || "");' +
'  }' +
'  return defaultValue;' +
'}' +
'';
