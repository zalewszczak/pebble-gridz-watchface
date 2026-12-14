// Helpers the "More styles" popup and the plugin background showcase use to read the watchface's GitHub folder: a fetch
// from the page first, then through the phone app (plugins/github-fetch.js). Trimmed from Modern's config-downloaded.js.
var REPO = 'zalewszczak/pebble-gridz-watchface';

function downloadedCss() {
  return '' +
'  .dl-debug { font-size: 11px; margin-bottom: 8px; color: var(--text-muted, #888); }' +
'  .dl-debug pre { white-space: pre-wrap; word-break: break-all; margin: 4px 0 0; font-size: 10px; user-select: text; -webkit-user-select: text; }' +
'  .dl-status { font-size: 12px; color: var(--text-muted, #888); margin: 8px 0 6px; }' +
'  .dl-cell { background: #2a2a2e; border: 2px solid transparent; position: relative; display: flex; align-items: center; justify-content: center; padding: 2px; }' +
'  .dl-cell img { max-width: 100%; max-height: 100%; width: auto; height: auto; }';
}

function downloadedScript() {
  return '' +
'var DL_REPO = ' + JSON.stringify(REPO) + ';' +
'var dlLog = [];' +
'function dlNote(line) { dlLog.push(line); var t = document.getElementById("dlDebugText"); if (t) t.textContent = dlLog.join("\\n"); }' +
'function dlShowDebug(on) { var d = document.getElementById("dlDebug"); if (d) d.style.display = on ? "" : "none"; dlNote(""); }' +
'function dlErr(e) { return (e && (e.name ? e.name + ": " : "") + (e.message || e)) || "unknown"; }' +
// GET through the phone app (no web view restrictions); resolves { text } or { b64 }
'function dlViaPhone(url, binary) {' +
'  return new Promise(function (resolve, reject) {' +
'    if (typeof Pebble === "undefined" || !Pebble.sendMessage) { reject(new Error("no phone bridge in this page")); return; }' +
'    Pebble.sendMessage("pkjs", { type: "fetch", url: url, binary: !!binary }).then(function (r) {' +
'      if (r && !r.error && (r.text !== undefined || r.b64 !== undefined)) resolve(r);' +
'      else reject(new Error((r && r.error) || "phone app gave no answer") + (r && r.text ? " " + r.text : ""));' +
'    }, function (e) { reject(new Error("phone bridge: " + dlErr(e))); });' +
'  });' +
'}' +
// list: the page first, then the phone app
'function dlFetchText(url) {' +
'  return fetch(url).then(function (r) {' +
'    dlNote("direct fetch " + url.split("/").pop() + ": HTTP " + r.status);' +
'    if (!r.ok) return r.text().then(function (t) { throw new Error("HTTP " + r.status + " " + t.slice(0, 200)); });' +
'    return r.text();' +
'  }).catch(function (e) {' +
'    dlNote("direct fetch failed: " + dlErr(e));' +
'    return dlViaPhone(url, false).then(function (r) { dlNote("via phone app: ok"); return r.text; });' +
'  });' +
'}' +
'function dlFetchList(url) { return dlFetchText(url).then(function (t) { return JSON.parse(t); }); }' +
'';
}

module.exports = { downloadedCss: downloadedCss, downloadedScript: downloadedScript, REPO: REPO };
