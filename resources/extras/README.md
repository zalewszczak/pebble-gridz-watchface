# Extra files read from GitHub

The settings page reads these folders from the repository (zalewszczak/pebble-gridz-watchface) at run time.

## `<round|square>/styles/` : the MORE button of Example styles
A style is two files with the same number: `<n>.png` (the screenshot, 260x260 round / 200x228 square) and `<n>.json`
(`{ title, description, author, preset: { ...Style export JSON without the __ header keys... } }`).
Round watches read `round/styles`, Pebble Time 2 reads `square/styles`. A style needs both files to be listed.

1. Reddit top image grid (round and square)
2. NASA APOD grid (round and square; also listed under Plugin background examples)

`styles.json` in each folder is written by `node scripts/build-styles-manifest.js` (run it after adding or changing a style).
A style with `"pluginBackgroundShowcase": true` appears under Background -> PLUGIN -> Plugin background examples.
