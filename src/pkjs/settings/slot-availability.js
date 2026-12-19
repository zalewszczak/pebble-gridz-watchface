// Which complication positions the current clock layout leaves room for.
// One pure function, used by the phone (settings-codecs, config-state) and, via toString(), by the settings page
// itself, so the three can never disagree. It takes everything as arguments.
//
//   bottomStyle   'digital' (Bar), 'digitalTop' (Top), 'bigDigital' or 'grid'
//   digitalSides  'none' | 'left' | 'right' | 'both' (Bar / Top layouts only)
//   incompatible  the "Incompatible complications" checkbox: Grid then also shows its upper and bottom lines
//   threeRows     Grid only: its fourth row is OFF (three rows, room for the top-centre and bottom-centre lines)
//   round         the round watch (gabbro): its layouts have their own slot sets (feature_layout.c, round_layout_recompute)
//
// upper2 / bottom2 are the second lines: the square layouts have only line 1 of the bottom (Bar / Top / Big / Grid) and of the
// top centre (Big / Grid); upper2 is the right column's row 3 in Bar / Top. Round has both lines everywhere.
// Returns { upper, upper2, bottom, bottom2, left, right, cornersGrayed, cornerOk }. "upper" is row 3 of a side column (Bar / Top) or
// the top centre lines (Big Digital, round Grid); "bottom" is the line in the clock area (Bar / Top) or the bottom
// centre lines (Big Digital, round Grid); left / right are rows 1-2 of a side column (round: the two-line edge groups).
// The four corners are available in every square layout; `cornerOk` ({TL, TR, BL, BR}) exists on round only, where
// the corner slots are the "side complications" of Bar / Top, the third top/bottom line of Big Digital, and unused in Grid.
function computeSlotAvailability(bottomStyle, digitalSides, incompatible, round, threeRows) {
  // threeRows: the Grid's last row is OFF, which leaves a free band above and below the grid for the centre lines
  var inc = !!incompatible || (!!threeRows && bottomStyle === 'grid');
  if (round) {
    var leftOn = digitalSides === 'left' || digitalSides === 'both';
    var rightOn = digitalSides === 'right' || digitalSides === 'both';
    if (bottomStyle === 'grid') {
      // three rows: the grid sits half a row lower, which leaves room for one more line in each centre cluster (TL above, BL below)
      return { upper: true, upper2: true, bottom: true, bottom2: true, left: true, right: true, cornersGrayed: !threeRows,
               cornerOk: { TL: !!threeRows, TR: false, BL: !!threeRows, BR: false } };
    }
    if (bottomStyle === 'bigDigital') {
      return { upper: true, upper2: true, bottom: true, bottom2: true, left: true, right: true, cornersGrayed: false,
               cornerOk: { TL: true, TR: false, BL: true, BR: false } };
    }
    // Bar: one extra line at the top edge of the screen; Top: one at the bottom edge (upperMiddleLine1 in both).
    return { upper: true, upper2: false, bottom: true, bottom2: true, left: true, right: true, cornersGrayed: false,
             cornerOk: { TL: leftOn, TR: rightOn, BL: leftOn, BR: rightOn } };
  }
  if (bottomStyle === 'grid') return { upper: inc, upper2: false, bottom: inc, bottom2: false, left: false, right: false, cornersGrayed: false };
  if (bottomStyle === 'bigDigital') return { upper: true, upper2: false, bottom: true, bottom2: false, left: false, right: false, cornersGrayed: false };
  return {
    upper: true, upper2: true, bottom: true, bottom2: false,
    left: digitalSides === 'left' || digitalSides === 'both',
    right: digitalSides === 'right' || digitalSides === 'both',
    cornersGrayed: false
  };
}

module.exports = { computeSlotAvailability: computeSlotAvailability };
