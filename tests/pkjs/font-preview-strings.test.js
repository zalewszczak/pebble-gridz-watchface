const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
// Every font's "preview" CSS must be a list of valid declarations: a stray comma (font-family: 'A', 'B', font-weight: 700)
// makes the whole canvas font string invalid, so the settings preview silently draws a fallback font.
test('font preview strings are valid CSS declarations', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'pkjs', 'presets-lookups.js'), 'utf8');
  const re = /preview: '((?:[^'\\]|\\.)*)'/g;
  let m, n = 0;
  while ((m = re.exec(src))) {
    const css = m[1].replace(/\\'/g, "'");
    const fam = /font-family:\s*([^;]+)/.exec(css);
    if (!/font-family/.test(css)) continue;
    n++;
    assert.ok(fam, css);
    assert.ok(!/font-(weight|style)\s*:/.test(fam[1]), 'declaration run-on in: ' + css);
  }
  assert.ok(n > 10);
});
