// Active watch platform: 'emery' (Time 2, 200x228) or 'gabbro' (Round 2, 260x260).
var KEY = 'LAST_PLATFORM';

function detect() {
  var name = null;
  try {
    var info = Pebble.getActiveWatchInfo && Pebble.getActiveWatchInfo();
    if (info && info.platform) name = String(info.platform).toLowerCase();
  } catch (e) { }
  try {
    if (name) localStorage.setItem(KEY, name);
    else name = localStorage.getItem(KEY);
  } catch (e) { }
  return name || 'emery';
}

var name = detect();
var round = name === 'gabbro';
// Watches with a built-in speaker (PBL_SPEAKER in the Pebble SDK): Pebble Time 2.
var speaker = name === 'emery';

// Human readable name of the connected watch for the About popup.
var LABELS = { emery: 'Pebble Time 2', gabbro: 'Pebble Round 2',
  basalt: 'Pebble Time', chalk: 'Pebble Time Round', aplite: 'Pebble' };
function labelOf(n) {
  var cap = String(n || 'emery').replace(/^[a-z]/, function (c) { return c.toUpperCase(); });
  return LABELS[n] ? LABELS[n] + ' / ' + cap : cap;
}

// Generated image tables are { <id>: dataUri, round: { <id>: dataUri } }.
// Returns the table for the active shape (round art over square art), without the nested key.
function shapeImages(table) {
  var out = {}, k;
  for (k in table) if (k !== 'round' && table.hasOwnProperty(k)) out[k] = table[k];
  if (round && table.round) for (k in table.round) if (table.round.hasOwnProperty(k) && table.round[k]) out[k] = table.round[k];
  return out;
}

// Default eccentricity (%) of the custom indices: round watches follow the circle, square ones the screen edges.
var eccDefault = round ? '0' : '100';

module.exports = {
  eccDefault: eccDefault,
  shapeImages: shapeImages,
  name: name,
  round: round,
  speaker: speaker,
  label: labelOf(name),
  w: round ? 260 : 200,
  h: round ? 260 : 228,
  suffix: round ? '_R' : ''
};
