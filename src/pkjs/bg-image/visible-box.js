// The part of the screen in which a background picture can actually be seen, per clock layout.
// Bar: the panel at the bottom hides the picture below the bar (on the round watch the bar's arc starts higher
// at the centre and lower at the sides: the lowest point counts, so no sliver beside the arc ever lacks picture).
// Top (panel drawn over the picture, nothing hidden), Big Digital and Grid use the whole screen.
// Keep the numbers in step with platform_layout.h (PL_PANEL_H, PL_BAR_TOP, PL_BAR_DROP) and layout_controller.c.
// A picture is requested, fitted and sent for this box only, and the watch draws it centred in it (bg_image_cache.c).
var platform = require('../platform');

// emery: panel 76 of 228 rows; gabbro: panel 108 of 260 rows, bar arc dropped by 20.
var GEOMETRY = {
  emery: { panelH: 76, designH: 228, barDrop: 0 },
  gabbro: { panelH: 108, designH: 260, barDrop: 20 }
};

function boxFor(layout, name) {
  var g = GEOMETRY[name || platform.name] || GEOMETRY.emery;
  var h = platform.h;
  if (layout === 'digital') return { y: 0, h: Math.min(h, g.designH - g.panelH + g.barDrop) };
  return { y: 0, h: h };
}

module.exports = { boxFor: boxFor, GEOMETRY: GEOMETRY };
