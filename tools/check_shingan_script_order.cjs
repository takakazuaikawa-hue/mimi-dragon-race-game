'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs');
const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*src="([^"?]+)(?:\?[^" ]*)?"/g)].map(m => m[1]);
const before = (a, b) => { assert(scripts.includes(a), a); assert(scripts.includes(b), b); assert(scripts.indexOf(a) < scripts.indexOf(b), a + ' must load before ' + b); };
for (const dependency of ['shingan_economy_lab', 'shingan_prototype_engine', 'shingan_trial_bridge', 'shingan_recovery', 'island_life_loop', 'island_discovery', 'island_care']) before('js/' + dependency + '.js', 'js/shingan_festival.js');
before('js/island_discovery.js', 'js/island_care.js');
before('js/island_discovery_stories.js', 'js/island_discovery.js');
before('js/shingan_festival.js', 'js/shingan_festival_ui.js');
before('js/shingan_race.js', 'js/shingan_pairs.js');
before('js/shingan_festival.js', 'js/shingan_report.js');
before('js/shingan_pairs.js', 'js/shingan_press.js');
before('js/shingan_press.js', 'js/shingan_press_ui.js');
before('js/shingan_press_ui.js', 'js/shingan_report.js');
before('js/shingan_economy_lab.js', 'js/shingan_island_game.js');
before('js/shingan_island_game.js', 'js/shingan_island_ui.js');
before('js/shingan_island_ui.js', 'js/shingan_report.js');
before('js/shingan_cinema.js', 'js/shingan_relay.js');
before('js/shingan_cinema.js', 'js/shingan_baton.js');
for (const reader of ['shingan_journal_ui', 'shingan_coach', 'shingan_endnotes']) {
  before('js/shingan_journal.js', 'js/' + reader + '.js');
  before('js/shingan_pairs.js', 'js/' + reader + '.js');
}
for (const moduleName of ['shingan_stands', 'shingan_baton', 'shingan_coach', 'shingan_endnotes']) {
  before('js/' + moduleName + '.js', 'js/main.js');
}
before('js/shingan_relay.js', 'js/shingan_report.js');
before('js/shingan_report.js', 'js/shingan_finale.js');
before('js/shingan_finale.js', 'js/shingan_festival_ui.js');
assert.equal(scripts.at(-1), 'js/main.js', 'boot must wait for both the island and festival modules');
console.log('PASS browser dependency order: real discovery/life records exist before the festival captures them, and main boots last');
