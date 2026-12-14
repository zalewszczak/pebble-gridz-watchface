// Shared resource layout for the generators.
//   resources/square/  200x228 art (Pebble Time 2, emery)
//   resources/round/   260x260 art (Pebble Round 2, gabbro), same file names as square/
//   resources/common/  size-independent assets (fonts, preview-only sources, icons for emery/gabbro)
// shapedMedia() lists the square file for emery and the round twin for gabbro. A picture without a round twin
// is simply absent on that platform (the generated C tables return 0 for it); pass fallback=true only for art
// the C code cannot do without (marker indices): gabbro then reuses the square file.
var fs = require('fs');
var path = require('path');

var ROOT = path.join(__dirname, '..', '..');
var RES = path.join(ROOT, 'resources');
var PLATFORM = { square: 'emery', round: 'gabbro' };
// gabbro cannot decode a whole 260 x 260 PNG at once (heap), so a background may be cut into
// horizontal bands by scripts/split-gabbro-backgrounds.py: resources/round/<dir>/halves/<name>_h<i>.png.
var ROUND_PARTS = 2;
// Gabbro cannot decode a whole 260x260 PNG (tested on the watch), so round backgrounds are always used as the two bands
// made by split-gabbro-backgrounds.py (2 resources per picture). To save space, only the weather background packs that
// exist in resources/{square,round}/weatherbg/ are built in (round: golden_gate only).
var warned = {};

function dir(shape, sub) { return path.join(RES, shape, sub || ''); }
function exists(rel) { return fs.existsSync(path.join(RES, rel)); }

// Band files (rel paths under resources/) of a picture in the given shape folder, or [] when it was not split.
// Both watches decode a picture one band at a time (a whole one often fails to allocate), see scripts/split-gabbro-backgrounds.py.
function partRels(shape, rel) {
  var d = path.posix.dirname(rel), base = path.posix.basename(rel, '.png'), out = [];
  for (var i = 0; i < ROUND_PARTS; i++) {
    var r = shape + '/' + d + '/halves/' + base + '_h' + i + '.png';
    if (!exists(r)) return [];
    out.push(r);
  }
  return out;
}
function roundPartRels(rel) { return partRels('round', rel); }
function squarePartRels(rel) { return partRels('square', rel); }

// Media entries for one picture that exists in both shapes. rel is relative to the shape folder.
function shapedMedia(name, rel, fallback) {
  var roundRel = 'round/' + rel;
  var haveRound = exists(roundRel);
  var out = [];
  var sqParts = squarePartRels(rel);
  if (sqParts.length) sqParts.forEach(function (f, i) { out.push({ type: 'bitmap', name: name + '_P' + i, file: f, targetPlatforms: [PLATFORM.square] }); });
  else out.push({ type: 'bitmap', name: name, file: 'square/' + rel, targetPlatforms: [PLATFORM.square] });
  if (haveRound) {
    var parts = roundPartRels(rel);
    if (parts.length) parts.forEach(function (f, i) { out.push({ type: 'bitmap', name: name + '_P' + i, file: f, targetPlatforms: [PLATFORM.round] }); });
    else out.push({ type: 'bitmap', name: name, file: roundRel, targetPlatforms: [PLATFORM.round] });
  }
  else if (fallback) {
    // Only for art the C code cannot do without; costs .pbw size, so use sparingly.
    if (!warned[rel]) { warned[rel] = 1; console.log('  note: no round/' + rel + ' yet - gabbro falls back to square/' + rel); }
    out.push({ type: 'bitmap', name: name, file: 'square/' + rel, targetPlatforms: [PLATFORM.round] });
  } else if (!warned[rel]) { warned[rel] = 1; console.log('  note: no round/' + rel + ' yet - not available on gabbro'); }
  return out;
}

// Common media (fonts, ...) go into both watches' packs.
function commonMedia(type, name, rel) { return { type: type, name: name, file: 'common/' + rel, targetPlatforms: [PLATFORM.square, PLATFORM.round] }; }

function dataUri(file) { return 'data:image/png;base64,' + fs.readFileSync(file).toString('base64'); }

module.exports = { ROOT: ROOT, RES: RES, dir: dir, exists: exists, shapedMedia: shapedMedia, roundPartRels: roundPartRels, squarePartRels: squarePartRels, partRels: partRels, commonMedia: commonMedia, dataUri: dataUri, PLATFORM: PLATFORM };
