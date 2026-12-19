// Miniature watch preview renderer
var platform = require('../platform');
module.exports =
'function hasPreviewContent(contentId) {' +
'  var el = document.getElementById(contentId);' +
'  if (!el) return false;' +
'  var customEl = document.getElementById(contentId.replace(/Content$/, \"\") + \"CustomPrims\");' +
'  if (customEl && customEl.value && composerPreviewLabel(customEl.value)) return true;' +
'  var v = parseInt(el.value, 10);' +
'  return v !== 0 && !!primitiveDecompositionText(v);' +
'}' +

'function slotAvailable(wrapId) {' +
'  var avail = computeSlotAvailability();' +
'  switch (wrapId) {' +
'    case "cornerTLWrap": case "cornerTRWrap": case "cornerBLWrap": case "cornerBRWrap":' +
'      return !avail.cornersGrayed;' +
'    case "upperMiddleWrap": return avail.upper;' +
'    case "bottomMiddleWrap": return avail.bottom;' +
'    case "middleLeftWrap": return avail.left;' +
'    case "middleRightWrap": return avail.right;' +
'    default: return false;' +
'  }' +
'}' +

'function previewSlotIconScale(contentId) {' +
'  var el = document.getElementById(contentId.replace(/Content$/, "") + "BigIcon");' +
'  return (el && el.value === "1") ? 2 : 1;' +
'}' +
'function previewSlotWidth(ctx, contentId, fontCss) {' +
'  var contentEl = document.getElementById(contentId);' +
'  if (!contentEl) return 0;' +
'  var content = parseInt(contentEl.value, 10);' +
'  var customEl = document.getElementById(contentId.replace(/Content$/, \"\") + \"CustomPrims\");' +
'  var label = (customEl && customEl.value) ? composerPreviewLabel(customEl.value) : \"\";' +
'  if (!label) label = primitiveDecompositionText(content, true);' +
'  if (!label) return 0;' +
'  var fm = /([0-9.]+)px/.exec(fontCss);' +
'  var fontPx = fm ? parseFloat(fm[1]) : 10;' +
'  ctx.font = fontCss;' +
'  var segs = previewLabelSegments(label, fontPx, previewSlotIconScale(contentId)), total = 0;' +
'  for (var i = 0; i < segs.length; i++) {' +
'    total += segs[i].icon ? segs[i].icon.width : (segs[i].gap ? segs[i].gap : ctx.measureText(segs[i].text).width);' +
'  }' +
'  return total;' +
'}' +
// Same rule as bar_curve.c: radius of the round Bar's top edge from the width of its main complication.
'function roundBarRadius(w) {' +
'  if (!(w > 0)) return 611;' +
'  var x = Math.floor(w / 2) + 6, s = 5, r = Math.floor((x * x + s * s) / (2 * s));' +
'  return Math.max(400, Math.min(1800, r));' +
'}' +
'var PV_HIDE_SLOTS = false;' +
'function drawCornerSlot(ctx, contentId, colorId, x, y, textAlign, colors, fontCss) {' +
'  if (PV_HIDE_SLOTS) return;' +
'  var contentEl = document.getElementById(contentId);' +
'  var colorEl = document.getElementById(colorId);' +
'  if (!contentEl || !colorEl) return;' +
'  var content = parseInt(contentEl.value, 10);' +
'  var customEl = document.getElementById(contentId.replace(/Content$/, \"\") + \"CustomPrims\");' +
'  var label = (customEl && customEl.value) ? composerPreviewLabel(customEl.value) : \"\";' +
'  if (!label) label = primitiveDecompositionText(content, true);' +
'  if (!label) return;' +
'  var mode = parseInt(colorEl.value, 10);' +
'  var color = colors.text, alpha = 1;' +
'  if (mode === 1) { color = colors.accent; }' +
'  else if (mode === 2) { color = colors.accent; alpha = 0.55; }' +
'  else if (mode === 3) { color = "#4caf50"; }' +
'  var fm = /([0-9.]+)px/.exec(fontCss);' +
'  var fontPx = fm ? parseFloat(fm[1]) : 10;' +
'  ctx.font = fontCss;' +
'  ctx.textBaseline = "top";' +
'  ctx.globalAlpha = alpha;' +
'  ctx.fillStyle = color;' +
'  var segs = previewLabelSegments(label, fontPx, previewSlotIconScale(contentId));' +
'  var total = 0, i;' +
'  for (i = 0; i < segs.length; i++) {' +
'    if (segs[i].icon) { segs[i].width = segs[i].icon.width; }' +
'    else if (segs[i].gap) { segs[i].width = segs[i].gap; }' +
'    else { segs[i].width = ctx.measureText(segs[i].text).width; }' +
'    total += segs[i].width;' +
'  }' +
'  var cx = (textAlign === "center") ? x - total / 2 : (textAlign === "right" ? x - total : x);' +
'  ctx.textAlign = "left";' +
'  for (i = 0; i < segs.length; i++) {' +
'    if (segs[i].icon) {' +
'      var ic = segs[i].icon;' +
'      var iy = y + (fontPx - ic.height) / 2;' +
'      drawPreviewIcon(ctx, ic, cx, iy, color);' +
'    } else {' +
'      ctx.fillStyle = color;' +
'      ctx.fillText(segs[i].text, cx, y);' +
'    }' +
'    cx += segs[i].width;' +
'  }' +
'  ctx.globalAlpha = 1;' +
'}' +

'var PREVIEW_ICON_OUTLINE_THIN = [[-1,0],[1,0],[0,-1],[0,1]];' +
'var PREVIEW_ICON_OUTLINE_THICK = [[-1,0],[1,0],[0,-1],[0,1],[-2,0],[2,0],[0,-2],[0,2],[1,1],[-1,1],[-1,-1],[1,-1]];' +
'var PREVIEW_TINT_CACHE = {};' +

'var PREVIEW_FLAME_URI = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'14\' viewBox=\'0 0 12 14\'><polygon fill=\'#000\' points=\'6,0 8,3 11,7 11,10 9,13 6,14 3,13 1,10 1,7 3,5 4,8 5,4\'/></svg>");' +
'var PREVIEW_HI_URI = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'14\' viewBox=\'0 0 12 14\'><path fill=\'#000\' d=\'M0 0h12v2H0zM5 3h2l5 5H8v6H4V8H0z\'/></svg>");' +
'var PREVIEW_LO_URI = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'14\' viewBox=\'0 0 12 14\'><path fill=\'#000\' d=\'M0 12h12v2H0zM4 0h4v6h4l-5 5H5L0 6h4z\'/></svg>");' +
'function previewIconSource(style, name) {' +
'  if (name === "__flame") return PREVIEW_FLAME_URI;' +
'  if (name === "__hi") return PREVIEW_HI_URI;' +
'  if (name === "__lo") return PREVIEW_LO_URI;' +
'  var set = (typeof PREVIEW_ICON_IMAGES !== "undefined") ? PREVIEW_ICON_IMAGES[style] : null;' +
'  return set ? set[name] : null;' +
'}' +

'function previewIconForToken(token, iconPx) {' +
'  if (typeof PREVIEW_ICON_TOKENS === "undefined") return null;' +
'  var name = PREVIEW_ICON_TOKENS[token];' +
'  if (!name) return null;' +
'  var styleEl = document.getElementById("weatherIconStyle");' +
'  var style = styleEl ? String(parseInt(styleEl.value, 10) || 0) : "1";' +
'  var src = previewIconSource(style, name);' +
'  if (!src) return null;' +
'  var img = getCachedImage(src);' +
'  if (!img.complete || !img.naturalWidth) return null;' +
'  var f = iconPx / 16;' +
'  return { name: name, style: style, factor: f, width: img.naturalWidth * f, height: img.naturalHeight * f };' +
'}' +

'function previewLabelSegments(label, fontPx, iconScale) {' +
'  var parts = label.split(/(\\([A-Za-z]+\\)|\\uE000)/);' +
'  var iconPx = Math.max(8, Math.round(fontPx * 1.15)) * (iconScale || 1);' +
'  var out = [];' +
'  for (var i = 0; i < parts.length; i++) {' +
'    var p = parts[i];' +
'    if (!p) continue;' +
'    if (p === "\\uE000") { out.push({ text: "", gap: Math.round(fontPx * 0.4) }); continue; }' +
'    var m = /^\\(([A-Za-z]+)\\)$/.exec(p);' +
'    var ic = m ? previewIconForToken(m[1], iconPx) : null;' +
'    if (ic) out.push({ icon: ic });' +
'    else out.push({ text: p });' +
'  }' +
'  return out;' +
'}' +

'function previewHexLuma(hex) {' +
'  var c = hexToRgb(hex);' +
'  return ((c.r >> 6) * 3 + (c.g >> 6) * 6 + (c.b >> 6));' +
'}' +

'function tintPreviewIcon(img, hex) {' +
'  var key = img.src.length + ":" + img.src.slice(-40) + ":" + hex;' +
'  if (PREVIEW_TINT_CACHE[key]) return PREVIEW_TINT_CACHE[key];' +
'  var cv = document.createElement("canvas");' +
'  cv.width = img.naturalWidth; cv.height = img.naturalHeight;' +
'  var c2 = cv.getContext("2d");' +
'  c2.drawImage(img, 0, 0);' +
'  var data = c2.getImageData(0, 0, cv.width, cv.height);' +
'  var d = data.data, n = d.length / 4, k, hasClear = false, lo = 1e9, hi = -1;' +
'  for (k = 0; k < n; k++) {' +
'    if (d[k*4+3] < 128) { hasClear = true; continue; }' +
'    var l = d[k*4] * 0.3 + d[k*4+1] * 0.59 + d[k*4+2] * 0.11;' +
'    if (l < lo) lo = l; if (l > hi) hi = l;' +
'  }' +
'  var mid = (lo + hi) / 2;' +
'  var rgb = hexToRgb(hex);' +
'  for (k = 0; k < n; k++) {' +
'    var opaque = d[k*4+3] >= 128;' +
'    var ink = opaque;' +
'    if (opaque && !hasClear) { var l2 = d[k*4] * 0.3 + d[k*4+1] * 0.59 + d[k*4+2] * 0.11; ink = (hi === lo) || l2 <= mid; }' +
'    d[k*4] = rgb.r; d[k*4+1] = rgb.g; d[k*4+2] = rgb.b; d[k*4+3] = ink ? 255 : 0;' +
'  }' +
'  c2.putImageData(data, 0, 0);' +
'  PREVIEW_TINT_CACHE[key] = cv;' +
'  return cv;' +
'}' +

// Full color art ignores the text color, so its outline has to contrast with the art's own rim (the opaque pixels
// touching a transparent one), exactly like the generator's rim_is_light() does for the watch. Cached per image.
'var PREVIEW_RIM_CACHE = {};' +
'function previewRimLight(img) {' +
'  var key = img.src.length + ":" + img.src.slice(-40);' +
'  if (PREVIEW_RIM_CACHE.hasOwnProperty(key)) return PREVIEW_RIM_CACHE[key];' +
'  var light = false;' +
'  try {' +
'    var w = img.naturalWidth, h = img.naturalHeight;' +
'    var cv = document.createElement("canvas"); cv.width = w; cv.height = h;' +
'    var c2 = cv.getContext("2d"); c2.drawImage(img, 0, 0);' +
'    var d = c2.getImageData(0, 0, w, h).data, total = 0, n = 0, x, y;' +
'    function solid(px, py) { return px >= 0 && py >= 0 && px < w && py < h && d[(py * w + px) * 4 + 3] >= 128; }' +
'    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {' +
'      if (!solid(x, y) || (solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1))) continue;' +
'      var k = (y * w + x) * 4;' +
'      total += Math.round(d[k] / 85) * 3 + Math.round(d[k + 1] / 85) * 6 + Math.round(d[k + 2] / 85); n++;' +
'    }' +
'    light = n > 0 && total / n >= 9;' +
'  } catch (e) { return false; }' +
'  PREVIEW_RIM_CACHE[key] = light;' +
'  return light;' +
'}' +
'function drawPreviewIcon(ctx, ic, x, y, hex) {' +
'  var img = getCachedImage(previewIconSource(ic.style, ic.name));' +
'  if (!img.complete || !img.naturalWidth) return;' +
'  var f = ic.factor;' +
'  var oEl = document.getElementById("outlineStyle");' +
'  var outline = oEl ? parseInt(oEl.value, 10) || 0 : 0;' +
'  var prevSmooth = ctx.imageSmoothingEnabled;' +
'  ctx.imageSmoothingEnabled = false;' +
'  if (outline) {' +
'    var outHex = previewHexLuma(hex) >= 9 ? "#000000" : "#ffffff";' +
'    if (ic.style === "2") outHex = previewRimLight(img) ? "#000000" : "#ffffff";' +
'    var sil = img;' +
'    if (ic.style === "2") {' +
'      var hs = previewIconSource("1", ic.name);' +
'      var himg = hs ? getCachedImage(hs) : null;' +
'      sil = (himg && himg.complete && himg.naturalWidth) ? himg : null;' +
'    }' +
'    if (sil) {' +
'      var tc = tintPreviewIcon(sil, outHex);' +
'      var offs = outline >= 2 ? PREVIEW_ICON_OUTLINE_THICK : PREVIEW_ICON_OUTLINE_THIN;' +
'      for (var o = 0; o < offs.length; o++) {' +
'        ctx.drawImage(tc, x + offs[o][0] * f, y + offs[o][1] * f, tc.width * f, tc.height * f);' +
'      }' +
'    }' +
'  }' +
'  if (ic.style === "2") ctx.drawImage(img, x, y, img.naturalWidth * f, img.naturalHeight * f);' +
'  else { var main = tintPreviewIcon(img, hex); ctx.drawImage(main, x, y, main.width * f, main.height * f); }' +
'  ctx.imageSmoothingEnabled = prevSmooth;' +
'}' +



'var MARKER_PREVIEW_IMG_CACHE = {};' +
'function hexToRgb(hex) {' +
'  var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || "");' +
'  if (!m) return { r: 0, g: 0, b: 0 };' +
'  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };' +
'}' +
'var MARKER_TINT_CACHE = {};' +

'var FONT_IMG_TINT_CACHE = {};' +
'function getTintedFontImageCanvas(src, tintColor) {' +
'  var cacheKey = src + "|" + tintColor;' +
'  if (FONT_IMG_TINT_CACHE[cacheKey]) return FONT_IMG_TINT_CACHE[cacheKey];' +
'  var img = getCachedImage(src);' +
'  if (!img.complete || !img.naturalWidth) return null;' +
'  var iw = img.naturalWidth, ih = img.naturalHeight;' +
'  try {' +
'    var off = document.createElement("canvas");' +
'    off.width = iw; off.height = ih;' +
'    var octx = off.getContext("2d");' +
'    octx.drawImage(img, 0, 0, iw, ih);' +
'    var imageData = octx.getImageData(0, 0, iw, ih);' +
'    var rgb = hexToRgb(tintColor);' +
'    var data = imageData.data;' +
'    for (var i = 0; i < data.length; i += 4) {' +
'      if (data[i + 3] > 0) {' +
'        data[i] = rgb.r;' +
'        data[i + 1] = rgb.g;' +
'        data[i + 2] = rgb.b;' +
'      }' +
'    }' +
'    octx.putImageData(imageData, 0, 0);' +
'    FONT_IMG_TINT_CACHE[cacheKey] = off;' +
'    return off;' +
'  } catch (e) {' +
'    return null;' +
'  }' +
'}' +

'function markerReach(w, h, pct) {' +
'  var reachMin = Math.min(w / 4, h / 4), reachMax = Math.max(w / 2, h / 2);' +
'  return reachMin + (reachMax - reachMin) * pct / 100;' +
'}' +
'function pointOnRing(cx, cy, w, h, angle, pct, eccentricityPct) {' +
'  var sinV = Math.sin(angle), cosV = Math.cos(angle);' +
'  var reach = markerReach(w, h, pct);' +
'  var circlePt = { x: cx + reach * sinV, y: cy - reach * cosV };' +
'  if (!eccentricityPct) return circlePt;' +
'  var hw = w / 2, hh = h / 2, reachMax = Math.max(hw, hh);' +
'  var rectHw = reach * hw / reachMax, rectHh = reach * hh / reachMax;' +
'  var adx = Math.abs(sinV), ady = Math.abs(cosV);' +
'  var tx = adx === 0 ? Infinity : rectHw / adx, ty = ady === 0 ? Infinity : rectHh / ady;' +
'  var t = Math.min(tx, ty);' +
'  var rectPt = { x: cx + t * sinV, y: cy - t * cosV };' +
'  return {' +
'    x: circlePt.x + (rectPt.x - circlePt.x) * eccentricityPct / 100,' +
'    y: circlePt.y + (rectPt.y - circlePt.y) * eccentricityPct / 100' +
'  };' +
'}' +
'function romanNumeral(num) {' +
'  if (num <= 0) return String(num);' +
'  var VALUES = [50, 40, 10, 9, 5, 4, 1], SYMBOLS = ["L", "XL", "X", "IX", "V", "IV", "I"];' +
'  var out = "";' +
'  for (var i = 0; i < VALUES.length && num > 0; i++) { while (num >= VALUES[i]) { out += SYMBOLS[i]; num -= VALUES[i]; } }' +
'  return out;' +
'}' +

'var PREVIEW_IMAGE_CACHE = {};' +
'function getCachedImage(src) {' +
'  var img = PREVIEW_IMAGE_CACHE[src];' +
'  if (!img) {' +
'    img = new Image();' +
'    img.onload = function () { updatePreview(); };' +
'    img.src = src;' +
'    PREVIEW_IMAGE_CACHE[src] = img;' +
'  }' +
'  return img;' +
'}' +

'var GRID_WEEKDAY_NAMES = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];' +
'var GRID_MONTH_NAMES = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];' +
'function gridOrdinalSuffix(day) {' +
'  var mod100 = day % 100;' +
'  if (mod100 >= 11 && mod100 <= 13) return "TH";' +
'  switch (day % 10) { case 1: return "ST"; case 2: return "ND"; case 3: return "RD"; default: return "TH"; }' +
'}' +
// Everything below draws in "design units": the 200x228 rectangle the watch
// lays complications out in. updatePreview() translates/scales the context so one design unit = one
// design pixel on the watch; on round watches the design rectangle sits centred on the larger screen.
'var PV = (function () {' +
'  if (' + (platform.round ? 'true' : 'false') + ') return { dw: 260, dh: 260, panel: 108, row: 24, side: 34, inset: 5, gridPadS: 42, gridPadTB: 42, round: true };' +
'  return { dw: 200, dh: 228, panel: 76, row: 24, side: 68, inset: 5, gridPadS: 10, gridPadTB: 24 };' +
'})();' +
'function previewCornerFont() {' +
'  var sel = document.getElementById("cornerFont");' +
'  var opt = sel.options[sel.selectedIndex];' +
'  var entry = fontLookupEntry(sel.value);' +
'  var px = Math.max(7, Math.round(entry.height * 1));' +
'  return canvasFontFor(opt.getAttribute("data-preview") || "", px, sel.value);' +
'}' +
'function digitalClockArea(sides) {' +
'  if (sides === "right") return { x: 0, w: PV.dw - PV.side };' +
'  if (sides === "left") return { x: PV.side, w: PV.dw - PV.side };' +
'  if (sides === "both") return PV.round ? { x: 0, w: PV.dw } : { x: PV.side, w: PV.dw - 2 * PV.side };' +
'  return { x: 0, w: PV.dw };' +
'}' +
// Round layouts (feature_layout.c, round_layout_recompute): absolute rows, edge groups inset by the circle's chord.
'function roundChordInset(boxY) {' +
'  var r = 130, top = boxY + 2 - r, bottom = boxY + 22 - r;' +
'  var dy = Math.max(Math.abs(top), Math.abs(bottom));' +
'  if (dy >= r) return r;' +
'  return Math.round(r - Math.sqrt(r * r - dy * dy) + 2);' +
'}' +
'function drawRoundSlots(ctx, colors, rmode, fontCss) {' +
'  var avail = computeSlotAvailability();' +
'  function put(id, colorId, boxY, mode) {' +
'    var x = mode === "center" ? 130 : (mode === "left" ? roundChordInset(boxY) : 260 - roundChordInset(boxY));' +
'    drawCornerSlot(ctx, id, colorId, x, boxY + 3, mode, colors, fontCss);' +
'  }' +
'  function edge(name, boxY, mode) { put(name + "Content", name + "Color", boxY, mode); }' +
'  function corner(name, boxY, mode) { if (avail.cornerOk && !avail.cornerOk[name.slice(6)]) return; put(name, name + "Color", boxY, mode); }' +
'  if (rmode === "grid" || rmode === "bigDigital") {' +
'    var big = rmode === "bigDigital";' +
'    edge("upperMiddleLine1", big ? 4 : 8, "center"); edge("upperMiddleLine2", big ? 22 : 26, "center");' +
'    edge("bottomMiddleLine1", big ? 214 : 210, "center"); edge("bottomMiddleLine2", big ? 232 : 228, "center");' +
'    if (big) { corner("cornerTL", 40, "center"); corner("cornerBL", 196, "center"); } else { corner("cornerTL", 44, "center"); corner("cornerBL", 192, "center"); }' +
'    edge("middleLeftLine1", 106, "left"); edge("middleLeftLine2", 130, "left");' +
'    edge("middleRightLine1", 106, "right"); edge("middleRightLine2", 130, "right");' +
'    return;' +
'  }' +
'  var isTop = rmode === "top", H = 108, barTop = 260 - H;' +
'  edge("bottomMiddleLine1", isTop ? H - 26 : barTop + 6, "center");' +
'  edge("upperMiddleLine1", isTop ? 260 - 28 : 6, "center");' +
'  edge("bottomMiddleLine2", isTop ? 4 : 260 - 28, "center");' +
'  var y = 130 - 24 + (isTop ? 0 : -8) + (isTop ? 16 : 0);' +
'  edge("middleLeftLine1", y, "left"); edge("middleLeftLine2", y + 24, "left");' +
'  edge("middleRightLine1", y, "right"); edge("middleRightLine2", y + 24, "right");' +
'  var sy = isTop ? 34 : barTop + 26;' +
'  corner("cornerTL", sy, "left"); corner("cornerBL", sy + 24, "left");' +
'  corner("cornerTR", sy, "right"); corner("cornerBR", sy + 24, "right");' +
'}' +
'function drawDigitalRows(ctx, colors, clockArea, isTop, fontCss) {' +
'  if (PV.round) return;' +
'  var avail = computeSlotAvailability();' +
'  var inner = isTop ? PV.panel : PV.dh - PV.panel;' +
'  var dir = isTop ? -1 : 1;' +
'  var r1 = inner, r2 = inner + dir * PV.row, r3 = inner + dir * 2 * PV.row;' +
'  var xi = PV.inset;' +
'  if (avail.left) {' +
'    drawCornerSlot(ctx, "middleLeftLine1Content", "middleLeftLine1Color", xi, r1, "left", colors, fontCss);' +
'    drawCornerSlot(ctx, "middleLeftLine2Content", "middleLeftLine2Color", xi, r2, "left", colors, fontCss);' +
'  }' +
'  if (avail.right) {' +
'    drawCornerSlot(ctx, "middleRightLine1Content", "middleRightLine1Color", PV.dw - xi, r1, "right", colors, fontCss);' +
'    drawCornerSlot(ctx, "middleRightLine2Content", "middleRightLine2Color", PV.dw - xi, r2, "right", colors, fontCss);' +
'  }' +
'  drawCornerSlot(ctx, "upperMiddleLine1Content", "upperMiddleLine1Color", xi, r3, "left", colors, fontCss);' +
'  drawCornerSlot(ctx, "upperMiddleLine2Content", "upperMiddleLine2Color", PV.dw - xi, r3, "right", colors, fontCss);' +
'  drawCornerSlot(ctx, "bottomMiddleLine1Content", "bottomMiddleLine1Color", clockArea.x + clockArea.w / 2, r3, "center", colors, fontCss);' +
'}' +
'function drawCornerSlots(ctx, colors, fontCss, topY, bottomY) {' +
'  var xi = PV.inset;' +
'  drawCornerSlot(ctx, "cornerTL", "cornerTLColor", xi, topY + xi, "left", colors, fontCss);' +
'  drawCornerSlot(ctx, "cornerTR", "cornerTRColor", PV.dw - xi, topY + xi, "right", colors, fontCss);' +
'  drawCornerSlot(ctx, "cornerBL", "cornerBLColor", xi, bottomY - PV.row + 10, "left", colors, fontCss);' +
'  drawCornerSlot(ctx, "cornerBR", "cornerBRColor", PV.dw - xi, bottomY - PV.row + 10, "right", colors, fontCss);' +
'}' +
'function outlineOffsets() {' +
'  var o = parseInt((document.getElementById("outlineStyle") || {}).value, 10) || 0;' +
'  if (o === 0) return [];' +
'  if (o === 1) return [[-1,0],[1,0],[0,-1],[0,1]];' +
'  return [[-1,0],[1,0],[0,-1],[0,1],[-2,0],[2,0],[0,-2],[0,2],[1,1],[-1,1],[-1,-1],[1,-1]];' +
'}' +
'function fillTextOutlined(ctx, txt, x, y, colors, alpha) {' +
'  var offs = outlineOffsets();' +
'  ctx.fillStyle = colors.bg;' +
'  for (var i = 0; i < offs.length; i++) ctx.fillText(txt, x + offs[i][0], y + offs[i][1]);' +
'  ctx.fillStyle = colors.text;' +
'  var prev = ctx.globalAlpha; if (alpha) ctx.globalAlpha = alpha;' +
'  ctx.fillText(txt, x, y);' +
'  ctx.globalAlpha = prev;' +
'}' +
'function roundClockHalfH() {' +
'  var e = fontLookupEntry(document.getElementById("clockFont").value);' +
'  return Math.round((e.height || 40) / 2);' +
'}' +
'function drawClockText(ctx, colors, now, showSeconds, cx, cy, big) {' +
'  var sel = document.getElementById("clockFont");' +
'  var opt = sel.options[sel.selectedIndex] || sel.options[0];' +
'  var entry = fontLookupEntry(sel.value);' +
'  var hh = now.getHours(), mm = now.getMinutes();' +
'  var txt = (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm;' +
'  if (showSeconds) { var ss = now.getSeconds(); txt += ":" + (ss < 10 ? "0" : "") + ss; }' +
'  var px = Math.max(10, Math.round(entry.sizePx * 1));' +
'  if (big) px = 160;' +
'  var images = (typeof FONT_PREVIEW_IMAGES !== "undefined") ? FONT_PREVIEW_IMAGES[sel.value] : null;' +
'  var src = images && images.clock;' +
'  if (!big && src && !showSeconds && !FontManager.customName(sel.value)) {' +
'    var tinted = getTintedFontImageCanvas(src, colors.text);' +
'    if (tinted) {' +
'      var th = px, tw = th * (tinted.width / tinted.height);' +
'      ctx.drawImage(tinted, cx - tw / 2, cy - th / 2, tw, th);' +
'      return;' +
'    }' +
'  }' +
'  ctx.font = canvasFontFor(opt.getAttribute("data-preview") || "", px, sel.value);' +
'  ctx.fillStyle = colors.text;' +
'  ctx.textAlign = "center"; ctx.textBaseline = "middle";' +
'  if (big) { var tw2 = ctx.measureText(txt).width, maxW = PV.dw - 8; if (tw2 > maxW) { ctx.font = canvasFontFor(opt.getAttribute("data-preview") || "", Math.floor(px * maxW / tw2), sel.value); } }' +
'  if (big) { var bt = document.getElementById("bigDigitTransparent"); fillTextOutlined(ctx, txt, cx, cy, colors, (bt && bt.checked) ? 0.5 : 0); }' +
'  else ctx.fillText(txt, cx, cy);' +
'}' +
'function gridPreviewRow(type, now) {' +
'  var day = now.getDate(), h = now.getHours(), m = now.getMinutes();' +
'  var hh = h;' +
'  var p2 = function (n) { return ("0" + n).slice(-2); };' +
'  var tu = (document.getElementById("tempUnit") || {}).value;' +
'  var imperial = (document.getElementById("altitudeUnit") || {}).value === "1";' +
'  switch (type) {' +
'    case 1: return (GRID_WEEKDAY_NAMES[now.getDay()] + "    ").slice(0, 4);' +
'    case 2: return p2(day) + gridOrdinalSuffix(day);' +
'    case 3: return (GRID_MONTH_NAMES[now.getMonth()] + "    ").slice(0, 4);' +
'    case 4: return GRID_WEEKDAY_NAMES[now.getDay()].slice(0, 2) + p2(day);' +
'    case 5: return "HR72";' +   // sample values: the watch uses its sensors / the phone's weather data
'    case 6: return "5231";' +
'    case 7: return tu === "F" ? "+70F" : (tu === "K" ? "294K" : "+21C");' +
'    case 8: return "PCLD";' +
'    case 9: return p2(hh) + p2(m);' +
'    case 10: return imperial ? "280F" : "085M";' +
'    case 11: return "    ";' +
'    default: return p2(hh) + p2(m);' +
'  }' +
'}' +
'function drawGridPreview(ctx, colors, now) {' +
'  var sel = document.getElementById("clockFont");' +
'  var opt = sel.options[sel.selectedIndex] || sel.options[0];' +
'  var entry = fontLookupEntry(sel.value);' +
'  var gridW = PV.dw - 2 * PV.gridPadS, gridH = PV.dh - 2 * PV.gridPadTB;' +
'  var cellW = gridW / 4, cellH = gridH / 4;' +
'  var threeRows = gridThreeRows(), yOff = threeRows ? cellH / 2 : 0;' +
'  var px = Math.max(10, Math.round(entry.sizePx * 1));' +
'  ctx.font = canvasFontFor(opt.getAttribute("data-preview") || "", px, sel.value);' +
'  ctx.fillStyle = colors.text;' +
'  ctx.textAlign = "center"; ctx.textBaseline = "middle";' +
'  var rows = [];' +
'  for (var gr = 0; gr < 4; gr++) rows.push(gridPreviewRow(parseInt(document.getElementById("gridRow" + gr).value, 10) || 0, now));' +
'  for (var r = 0; r < 4; r++) {' +
'    var rowRole = parseInt(document.getElementById("gridColor" + r).value, 10) || 0;' +
'    var rowText = rowRole === 3 ? hexFromByte(parseInt(document.getElementById("gridCustom" + r).value, 10) & 255) : (rowRole === 1 ? colors.accent : (rowRole === 2 ? colors.bg : colors.text));' +
'    var rowColors = { bg: colors.bg, text: rowText, accent: colors.accent };' +
'    for (var c = 0; c < 4; c++) {' +
'      fillTextOutlined(ctx, rows[r].charAt(c), PV.gridPadS + c * cellW + cellW / 2, PV.gridPadTB + yOff + r * cellH + cellH / 2, rowColors, 0);' +
'    }' +
'  }' +
'}' +

'var PREVIEW_IMAGE_CACHE = {};' +
'function getCachedImage(src) {' +
'  var img = PREVIEW_IMAGE_CACHE[src];' +
'  if (!img) {' +
'    img = new Image();' +
'    img.onload = function () { updatePreview(); };' +
'    img.src = src;' +
'    PREVIEW_IMAGE_CACHE[src] = img;' +
'  }' +
'  return img;' +
'}' +
// Day/night colors as the plain clock would pick them (what the simple preview shows).
'function plainPreviewColors() {' +
'  var nightActive = document.getElementById("nightEnabled").checked && isNightNowApprox();' +
'  return nightActive ? nightColors() : dayColors();' +
'}' +
// "Day/night colors from picture brightness": bright pictures use the day colors, dark ones the night colors.
'function previewPictureIsBright() {' +
'  var ab = document.getElementById("bgAutoScheme"), ar = document.getElementById("bgAutoSchemeRow");' +
'  var auto = !!(ab && ab.checked && ar && ar.style.display !== "none");' +
'  if (!auto) return null;' +
'  var src = null;' +
'  try { src = bgActiveSource(); } catch (e) { }' +
'  if (!src) return null;' +
'  try {' +
'    var c = document.createElement("canvas"); c.width = 16; c.height = 16;' +
'    var x = c.getContext("2d"); x.drawImage(src, 0, 0, 16, 16);' +
'    var d = x.getImageData(0, 0, 16, 16).data, sum = 0;' +
'    for (var i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];' +
'    return sum / 256 >= 110;' +
'  } catch (e) { return null; }' +
'}' +
'function realPreviewColors() {' +
'  var bright = previewPictureIsBright();' +
'  if (bright === null) return plainPreviewColors();' +
'  return bright ? dayColors() : nightColors();' +
'}' +
'function updatePreview() {' +
'  if (typeof CURRENT_SLOT_KEY !== "undefined" && CURRENT_SLOT_KEY && typeof renderSlotEditPreview === "function") { try { renderSlotEditPreview(); } catch (e) {} }' +
'  var canvas = document.getElementById("previewCanvas");' +
'  if (!canvas || !canvas.getContext) return;' +
'  var nightActive = document.getElementById("nightEnabled").checked && isNightNowApprox();' +
'  var activeColors = nightActive ? nightColors() : dayColors();' +
'  renderPreviewInto(canvas, activeColors);' +
'  var pbg = document.getElementById("slotPickerBg");' +
'  if (pbg && pbg.offsetParent !== null) { PV_HIDE_SLOTS = true; try { renderPreviewInto(pbg, activeColors); } finally { PV_HIDE_SLOTS = false; } }' +
'  if (typeof rpDrawPreview === "function") rpDrawPreview(activeColors);' +
'}' +
// Draws the whole watch preview (current settings) onto any canvas with the given {bg,text,accent} colors. The main
// preview uses the active scheme; the color scheme picker calls it once per scheme to show realistic thumbnails.
'function renderPreviewInto(canvas, colors) {' +
'  var ctx = canvas.getContext("2d");' +
'  var w = canvas.width, h = canvas.height;' +
'  ctx.setTransform(1, 0, 0, 1, 0, 0);' +
'  ctx.clearRect(0, 0, w, h);' +
'  var now = new Date();' +
'  var style = currentBottomStyle();' +
'  var secondsBox = document.getElementById("showSeconds");' +
'  var showSeconds = secondsBox.checked && !secondsBox.disabled && (style === "digital" || style === "digitalTop");' +
// Full-screen background (user colour / image / weather image), whatever the shape.
'  ctx.fillStyle = colors.bg;' +
'  ctx.fillRect(0, 0, w, h);' +
'  drawCustomBackgroundPreview(ctx, w, h);' +
// Screen -> design transform: scale so the design rectangle fills the canvas width (round: the
// design is 200/260 of the screen and sits centred).
'  var screenW = (SCREEN_ROUND ? 260 : 200);' +
'  var screenH = (SCREEN_ROUND ? 260 : 228);' +
'  var s = w / screenW;' +
'  var offX = (screenW - PV.dw) / 2, offY = (screenH - PV.dh) / 2;' +
'  ctx.setTransform(s, 0, 0, s, offX * s, offY * s);' +
'  var fontCss = previewCornerFont();' +
'  var sides = document.getElementById("digitalSides").value;' +
'  var area = digitalClockArea(style === "digital" || style === "digitalTop" ? sides : "none");' +
'  var avail0 = computeSlotAvailability();' +
'  if (style === "digital") {' +
// Panel fill reaches the real screen edges (bottom bar spreads out on round).
'    ctx.fillStyle = colors.bg;' +
'    if (PV.round) {' +
// Arc-shaped top edge: the radius follows the width of the main complication (bar_curve.c); apex = layer top.
'      var barR = roundBarRadius(avail0.bottom ? previewSlotWidth(ctx, "bottomMiddleLine1Content", fontCss) : 0);' +
'      ctx.beginPath(); ctx.arc(130, PV.dh - PV.panel - 14 + 20 + barR, barR, 0, Math.PI * 2); ctx.fill();' +
'      drawRoundSlots(ctx, colors, "bar", fontCss);' +
'      drawClockText(ctx, colors, now, showSeconds, area.x + area.w / 2, PV.dh - 28 - roundClockHalfH(), false);' +
'    } else {' +
'    ctx.fillRect(-offX, PV.dh - PV.panel, screenW, screenH - offY - (PV.dh - PV.panel));' +
'    drawCornerSlots(ctx, colors, fontCss, 0, PV.dh - PV.panel);' +
'    drawDigitalRows(ctx, colors, area, false, fontCss);' +
'    drawClockText(ctx, colors, now, showSeconds, area.x + area.w / 2, PV.dh - PV.panel + 24, false);' +
'    }' +
'  } else if (style === "digitalTop") {' +
'    if (PV.round) {' +
'      drawRoundSlots(ctx, colors, "top", fontCss);' +
'      drawClockText(ctx, colors, now, showSeconds, area.x + area.w / 2, 28 + roundClockHalfH(), false);' +
'    } else {' +
'    drawCornerSlots(ctx, colors, fontCss, PV.panel, PV.dh);' +
'    drawDigitalRows(ctx, colors, area, true, fontCss);' +
'    drawClockText(ctx, colors, now, showSeconds, area.x + area.w / 2, 44, false);' +
'    }' +
'  } else if (style === "bigDigital") {' +
'    if (PV.round) drawRoundSlots(ctx, colors, "bigDigital", fontCss);' +
'    else {' +
'    drawCornerSlots(ctx, colors, fontCss, 0, PV.dh);' +
'    var bi = 42;' +
'    drawCornerSlot(ctx, "upperMiddleLine1Content", "upperMiddleLine1Color", PV.dw / 2, bi, "center", colors, fontCss);' +
'    drawCornerSlot(ctx, "bottomMiddleLine1Content", "bottomMiddleLine1Color", PV.dw / 2, PV.dh - bi, "center", colors, fontCss);' +
'    }' +
'    drawClockText(ctx, colors, now, false, PV.dw / 2, PV.dh / 2, true);' +
'  } else {' +
'    if (PV.round) drawRoundSlots(ctx, colors, "grid", fontCss); else {' +
'      drawCornerSlots(ctx, colors, fontCss, 0, PV.dh);' +
'      if (computeSlotAvailability().upper) {' +
'        var gi = 42;' +
'        drawCornerSlot(ctx, "upperMiddleLine1Content", "upperMiddleLine1Color", PV.dw / 2, gi, "center", colors, fontCss);' +
'        drawCornerSlot(ctx, "bottomMiddleLine1Content", "bottomMiddleLine1Color", PV.dw / 2, PV.dh - gi, "center", colors, fontCss);' +
'      }' +
'    }' +
'    drawGridPreview(ctx, colors, now);' +
'  }' +
'  ctx.setTransform(1, 0, 0, 1, 0, 0);' +
'}' +
'';
