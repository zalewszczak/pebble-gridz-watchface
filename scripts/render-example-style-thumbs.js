#!/usr/bin/env node
// Renders resources/{square,round}/example-styles/<n>.png from the settings-page preview itself: for every
// example style the page is loaded for that platform, the style is applied exactly as the "Apply this style" button
// does, and the preview canvas is saved. Needs Playwright (+ Chromium). Run before generate-example-style-previews.js.
var fs = require('fs');
var path = require('path');
var cp = require('child_process');
var pw;
try { pw = require('playwright'); } catch (e) { console.error('Playwright is required: ' + e.message); process.exit(1); }

var SHAPES = [['emery', 'square'], ['gabbro', 'round']];
var TMP = path.join(require('os').tmpdir(), 'gridz-thumbs');
fs.mkdirSync(TMP, { recursive: true });

(async function () {
  var browser = await pw.chromium.launch();
  for (var si = 0; si < SHAPES.length; si++) {
    var plat = SHAPES[si][0], dir = SHAPES[si][1];
    var html = path.join(TMP, plat + '.html');
    cp.execFileSync('node', [path.join(__dirname, 'render-settings-page.js'), plat, html], { stdio: 'ignore' });
    var page = await browser.newPage({ viewport: { width: 420, height: 900 } });
    await page.route(/^https?:/, function (r) { return r.abort(); });
    await page.goto('file://' + html);
    await page.waitForTimeout(1200);
    var count = await page.evaluate(function () { return EXAMPLE_STYLE_COUNT; });
    var outDir = path.join(__dirname, '..', 'resources', dir, 'example-styles');
    fs.mkdirSync(outDir, { recursive: true });
    for (var n = 1; n <= count; n++) {
      await page.evaluate(function (i) { applyStyleCornersJson(EXAMPLE_STYLE_PRESETS[String(i)].preset); }, n);
      await page.waitForTimeout(700);
      var uri = await page.evaluate(function () { updatePreview(); return document.getElementById('previewCanvas').toDataURL('image/png'); });
      fs.writeFileSync(path.join(outDir, n + '.png'), Buffer.from(uri.split(',')[1], 'base64'));
    }
    console.log(plat + ': wrote ' + count + ' thumbnails to ' + path.relative(process.cwd(), outDir));
    await page.close();
  }
  await browser.close();
  process.exit(0);
})();
