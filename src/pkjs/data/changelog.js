// changelog.js -- release notes shown by the "NEW!" button in the settings page.
//
// Newest version FIRST. When you bump "version" in package.json, add a new entry on top here (keep its version
// identical to package.json -- tests/pkjs/changelog.test.js checks that) and add short bullets while you work.
// Keep every bullet to one short sentence. The version at index 0 is what the NEW! button pulses for.
module.exports = [
  { version: '1.0.0', items: [
    'Character grid clock: four rows that each show time, date, weather, health or other data.',
    'Complications around the grid: time, date, weather, health, battery, astronomy and plugin data.',
    'Backgrounds from your own picture, weather pictures or plugins, with day and night colour schemes.',
    'Clock and row animations on start-up, on the hour, every minute or when a row changes.',
    'Shake the watch to show extra complications.',
    'Settings page with live preview, saved styles, example styles, export and import.'
  ] }
];
