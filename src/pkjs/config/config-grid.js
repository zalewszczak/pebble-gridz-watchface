// Grid layout contents popup: the Style section's "Grid contents" button (same look and behaviour as the Background
// style button) opens the shared relocation popup (preview on top, Save/Cancel) with four horizontal scroll wheels,
// one per Grid row. Each wheel scrolls continuously (after the last value comes the first again); the value in the
// middle, under the orange selector, is the one that is used. A Timezone row shows its zone dropdown below the wheel.
//
// The wheels write to the same hidden inputs the old dropdowns used (gridRow0..3 = row type, gridTz0..3 = timezone
// index), so presets, the live preview, the settings collection and the style codecs did not change.
var platform = require('../platform');
var primitiveDecompose = require('./primitive-decompose');

var ZONES = primitiveDecompose.TIMEZONE_ZONES;

// [WatchData.grid_row number (see rendering/clock/grid_display.h), wheel label]. Wheel order = this order.
var WHEEL_TYPES = [
  [0, 'CLOCK'], [1, 'WEEKDAY'], [2, 'MONTHDAY'], [3, 'MONTHNAME'], [4, 'DATE'], [6, 'STEPS'], [5, 'HEART RATE'],
  [7, 'TEMPERATURE'], [8, 'CONDITIONS'], [9, 'TIMEZONE'], [10, 'ALTITUDE'], [11, 'OFF']
];
function wheelTypes() {
  // no heart rate sensor on gabbro (the same rule the dropdown had)
  return WHEEL_TYPES.filter(function (t) { return !(t[0] === 5 && platform.name === 'gabbro'); });
}

var ITEM_W = 108;   // px per wheel value ("TEMPERATURE" is the widest)
var COPIES = 9;     // the value list is repeated this often; the wheel re-centres itself when it settles

function cleanRow(v, r) {
  var types = wheelTypes();
  v = parseInt(v, 10);
  if (v === 11 && r !== 3) return r;   // only row 4 can be OFF
  return (v >= 0 && v <= 11 && types.some(function (t) { return t[0] === v; })) ? v : r;
}
function cleanTz(v) {
  v = parseInt(v, 10);
  return (v >= 0 && v <= 18) ? v : 0;
}

// The button (legend row with a miniature of the grid) and the popup body, which stays hidden until the popup
// takes it over (see openRelocPopup).
function gridSectionHtml(current, esc, legendHtml) {
  var html = legendHtml('grid', 'Grid contents', '<canvas id="gridThumbCanvas" width="68" height="68"></canvas>', 'openRelocPopup(\'grid\')');
  html += '<div class="subsection-body" id="subsec-grid" style="display:none;">';
  for (var r = 0; r < 4; r++) {
    var cur = cleanRow(current['gridRow' + r], r), tz = cleanTz(current['gridTz' + r]);
    html += '<div class="gw-row">' +
      '<div class="gw-label">Row ' + (r + 1) + '</div>' +
      '<div class="gw" id="gw-' + r + '"><div class="gw-hl"></div><div class="gw-scroll" id="gwScroll-' + r + '" onscroll="gridWheelScroll(' + r + ')"></div></div>' +
      '<input type="hidden" id="gridRow' + r + '" value="' + cur + '">' +
      '<select id="gridTz' + r + '" onchange="gridTzChange()" class="gw-tz" style="' + (cur === 9 ? '' : 'display:none;') + '">' +
      ZONES.map(function (z) { return '<option value="' + z.index + '"' + (z.index === tz ? ' selected' : '') + '>' + esc(z.label) + '</option>'; }).join('') +
      '</select>' +
      '</div>';
  }
  html += '</div>';
  return html;
}

// Second button, below "Grid contents": the colour of each row (main / accent / background / a custom colour).
var COLOR_ROLES = [[0, 'Main'], [1, 'Accent'], [2, 'Background'], [3, 'Custom']];
function gridColorsSectionHtml(current, esc, legendHtml) {
  var html = legendHtml('gridcolors', 'Grid row colors', '<canvas id="gridColorsThumbCanvas" width="68" height="68"></canvas>', 'openRelocPopup(\'gridcolors\')');
  html += '<div class="subsection-body" id="subsec-gridcolors" style="display:none;">';
  for (var r = 0; r < 4; r++) {
    var role = parseInt(current['gridColor' + r], 10); if (!(role >= 0 && role <= 3)) role = 0;
    var custom = parseInt(current['gridCustom' + r], 10); if (!(custom >= 0 && custom <= 255)) custom = 255;
    html += '<div class="gw-row">' +
      '<div class="gw-label">Row ' + (r + 1) + '</div>' +
      '<div class="mode-btn-group" id="gcGroup-' + r + '">' +
      COLOR_ROLES.map(function (c) {
        return '<button type="button" class="mode-btn' + (c[0] === role ? ' active' : '') + '" data-value="' + c[0] + '" onclick="gridColorPick(' + r + ',' + c[0] + ')"><span>' + c[1] + '</span></button>';
      }).join('') +
      '</div>' +
      '<input type="hidden" id="gridColor' + r + '" value="' + role + '">' +
      '<input type="hidden" id="gridCustom' + r + '" value="' + custom + '">' +
      '<div id="gcCustomRow-' + r + '" style="margin-top:6px;' + (role === 3 ? '' : 'display:none;') + '">' +
      '<div style="display:flex;align-items:center;gap:8px;font-size:13px;">Custom color <button type="button" class="gc-swatch" id="gcCustomSwatch-' + r + '" onclick="openColorPicker(\'gridrow' + r + '\')" style="width:44px;height:28px;border:2px solid #888;border-radius:6px;padding:0;"></button></div>' +
      '<div class="help" style="margin-top:4px;color:#ff9200;font-weight:700;">A custom color stays the same: it does not follow the day / night color scheme, nor the automatic colors picked from the background picture.</div>' +
      '</div>' +
      '</div>';
  }
  html += '</div>';
  return html;
}

function gridCss() {
  return '' +
'  #relocModal[data-kind="grid"] .modal-box, #relocModal[data-kind="gridcolors"] .modal-box { height: auto; max-height: 92vh; }\n' +
'  #subsecpreview-gridcolors canvas, #subsecpreview-gridcolors2 canvas { width: 100%; height: 100%; display: block; }\n' +
'  #subsecpreview-grid canvas { width: 100%; height: 100%; display: block; }\n' +
'  .gw-row { margin-top: 14px; }\n' +
'  .gw-label { font-size: 12px; font-weight: 700; color: var(--text-faint); margin-bottom: 4px; }\n' +
'  .gw { position: relative; height: 42px; border: 1px solid var(--border); border-radius: 6px; background: var(--btn-bg); overflow: hidden; box-sizing: border-box; }\n' +
'  .gw-hl { position: absolute; top: 0; bottom: 0; left: 50%; width: ' + ITEM_W + 'px; margin-left: -' + (ITEM_W / 2) + 'px; background: #ff9200; box-shadow: inset 0 2px 4px rgba(0,0,0,0.35); pointer-events: none; z-index: 0; }\n' +
'  .gw-scroll { position: relative; z-index: 1; display: flex; height: 100%; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none; -webkit-overflow-scrolling: touch; overscroll-behavior-x: contain;' +
' -webkit-mask-image: linear-gradient(to right, transparent 0, #000 16%, #000 84%, transparent 100%); mask-image: linear-gradient(to right, transparent 0, #000 16%, #000 84%, transparent 100%); }\n' +
'  .gw-scroll::-webkit-scrollbar { display: none; }\n' +
'  .gw-item { flex: 0 0 ' + ITEM_W + 'px; width: ' + ITEM_W + 'px; display: flex; align-items: center; justify-content: center; box-sizing: border-box; font-size: 12px; font-weight: 700; letter-spacing: 0.2px; color: var(--text-strong); scroll-snap-align: center; border-right: 1px solid var(--border); cursor: pointer; white-space: nowrap; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }\n' +
'  .gw-item.sel { color: #fff; border-right-color: transparent; }\n' +
'  .gw-tz { margin-top: 8px; }\n';
}

// ---- client side. Written as a real function (so it can be tested in a browser) and serialised into the page. ----
function gridClient(CFG) {
  var ALL = CFG.types, W = CFG.itemW, COPIES = CFG.copies, MID = Math.floor(COPIES / 2);
  // Only the last row can be switched OFF (code 11): the grid then has three rows.
  function typesOf(r) { return r === 3 ? ALL : ALL.filter(function (t) { return t[0] !== 11; }); }
  function nOf(r) { return typesOf(r).length; }
  var wheels = [];
  function byId(id) { return document.getElementById(id); }
  function indexOfCode(r, code) {
    var TYPES = typesOf(r), N = TYPES.length;
    for (var i = 0; i < N; i++) if (TYPES[i][0] === code) return i;
    return 0;
  }
  function build() {
    for (var r = 0; r < 4; r++) {
      var sc = byId('gwScroll-' + r);
      if (!sc || wheels[r]) continue;
      var html = '', TYPES = typesOf(r), N = TYPES.length;
      for (var c = 0; c < COPIES; c++) for (var i = 0; i < N; i++) {
        html += '<div class="gw-item" onclick="gridWheelPick(' + r + ',' + (c * N + i) + ')">' + TYPES[i][1] + '</div>';
      }
      sc.innerHTML = html;
      wheels[r] = { sc: sc, idx: -1, timer: 0, down: false };
      (function (w, row) {
        sc.addEventListener('touchstart', function () { w.down = true; }, { passive: true });
        sc.addEventListener('touchend', function () { w.down = false; settleLater(row); }, { passive: true });
        sc.addEventListener('touchcancel', function () { w.down = false; settleLater(row); }, { passive: true });
      })(wheels[r], r);
    }
  }
  function mark(r, idx) {
    var w = wheels[r], kids = w.sc.children;
    if (w.idx >= 0 && kids[w.idx]) kids[w.idx].className = 'gw-item';
    if (kids[idx]) kids[idx].className = 'gw-item sel';
    w.idx = idx;
  }
  function jump(r, idx) {
    var w = wheels[r], sc = w.sc;
    var snap = sc.style.scrollSnapType;
    sc.style.scrollSnapType = 'none';
    sc.scrollLeft = idx * W;
    // restore the snapping on the next frame, after the browser has taken the new position
    requestAnimationFrame(function () { sc.style.scrollSnapType = snap; });
  }
  function commit(r, typeIdx) {
    var code = typesOf(r)[typeIdx][0];
    var input = byId('gridRow' + r);
    if (input.value === String(code)) return;
    input.value = String(code);
    var tz = byId('gridTz' + r);
    if (tz) tz.style.display = code === 9 ? '' : 'none';
    if (typeof updatePreview === 'function') updatePreview();
    // the fourth row switches the extra complication buttons between N/A and available
    if (typeof renderSlotPicker === 'function') renderSlotPicker();
    window.gridRefreshThumb();
  }
  function settle(r) {
    var w = wheels[r];
    if (!w || w.down) return;
    var N = nOf(r), idx = Math.round(w.sc.scrollLeft / W);
    var target = MID * N + (((idx % N) + N) % N);
    if (idx !== target) { jump(r, target); mark(r, target); }
  }
  function settleLater(r) {
    var w = wheels[r];
    clearTimeout(w.timer);
    w.timer = setTimeout(function () { settle(r); }, 160);
  }
  window.gridWheelScroll = function (r) {
    var w = wheels[r], N = nOf(r);
    if (!w) return;
    var idx = Math.round(w.sc.scrollLeft / W);
    if (idx < 0) idx = 0;
    if (idx >= COPIES * N) idx = COPIES * N - 1;
    if (idx !== w.idx) {
      mark(r, idx);
      commit(r, ((idx % N) + N) % N);
    }
    settleLater(r);
    // a very hard fling can reach the outer copies before it settles: re-centre at once then
    if (!w.down && (idx < N || idx >= (COPIES - 1) * N)) settle(r);
  };
  window.gridWheelPick = function (r, idx) {
    var w = wheels[r];
    if (!w) return;
    if (w.sc.scrollTo) w.sc.scrollTo({ left: idx * W, behavior: 'smooth' }); else w.sc.scrollLeft = idx * W;
  };
  // Called when the popup opens (the wheels need their on-screen width) and when the window is resized.
  window.gridWheelsInit = function () {
    build();
    for (var r = 0; r < 4; r++) {
      var w = wheels[r];
      if (!w) continue;
      var pad = Math.max(0, (w.sc.clientWidth - W) / 2);
      w.sc.style.paddingLeft = pad + 'px';
      w.sc.style.paddingRight = pad + 'px';
      var code = parseInt(byId('gridRow' + r).value, 10);
      var N = nOf(r), idx = MID * N + indexOfCode(r, code);
      w.idx = -1;
      jump(r, idx);
      mark(r, idx);
      var tz = byId('gridTz' + r);
      if (tz) tz.style.display = code === 9 ? '' : 'none';
    }
  };
  window.gridTzChange = function () {
    if (typeof updatePreview === 'function') updatePreview();
    window.gridRefreshThumb();
  };
  window.onGridRowChange = window.gridTzChange; // old name, kept for anything that still calls it
  window.addEventListener('resize', function () {
    var modal = byId('relocModal');
    if (modal && modal.getAttribute('data-kind') === 'grid' && /open/.test(modal.className)) window.gridWheelsInit();
  });

  // ---- the miniature in the button: the four rows as they would read on the watch ----
  var thumbSig = '';
  function labelOf(code) {
    for (var i = 0; i < ALL.length; i++) if (ALL[i][0] === code) return ALL[i][1];
    return '';
  }
  window.gridRowsText = function () {
    var out = [], now = new Date();
    for (var r = 0; r < 4; r++) {
      var code = parseInt(byId('gridRow' + r).value, 10) || 0;
      out.push(typeof gridPreviewRow === 'function' ? gridPreviewRow(code, now) : '????');
    }
    return out;
  };
  window.gridRefreshThumb = function () {
    var cv = byId('gridThumbCanvas');
    if (!cv) return;
    var rows = window.gridRowsText(), names = [];
    for (var r = 0; r < 4; r++) {
      var code = parseInt(byId('gridRow' + r).value, 10);
      names.push(labelOf(code));
      var tzSel = byId('gridTz' + r);   // also covers a Cancel, which restores the hidden values behind the wheels' back
      if (tzSel) tzSel.style.display = code === 9 ? '' : 'none';
    }
    if (typeof setSubsubheaderText === 'function') setSubsubheaderText('grid', names.join(' · ').toLowerCase().replace(/(^| )(\w)/g, function (m, a, b) { return a + b.toUpperCase(); }));
    var color = '#888';
    try { color = getComputedStyle(cv.parentNode).color || color; } catch (e) { }
    var sig = rows.join('|') + color;
    if (sig === thumbSig) return;
    thumbSig = sig;
    var ctx = cv.getContext('2d'), S = cv.width, cell = S / 4;
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + Math.round(cell * 0.82) + 'px ui-monospace, Menlo, Consolas, monospace';
    for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) {
      var ch = rows[y].charAt(x);
      if (ch && ch !== ' ') ctx.fillText(ch, x * cell + cell / 2, y * cell + cell / 2 + 1);
    }
  };
  build();
}

function gridScript() {
  var cfg = { types: wheelTypes(), itemW: ITEM_W, copies: COPIES };
  return '(' + gridClient.toString() + ')(' + JSON.stringify(cfg) + ');\n';
}

module.exports = {
  gridSectionHtml: gridSectionHtml,
  gridColorsSectionHtml: gridColorsSectionHtml,
  gridCss: gridCss,
  gridScript: gridScript,
  gridClient: gridClient,   // exported for the browser test
  WHEEL_TYPES: WHEEL_TYPES,
  wheelTypes: wheelTypes,
  ITEM_W: ITEM_W,
  COPIES: COPIES
};
