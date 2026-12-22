#!/usr/bin/env node
// 確認用: node tools/check_mimi_caster.js [本数] [見る段階]。ミミの実況の育ち方（js/mimi_caster.js）を全段階で通す。
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, ".."), N = parseInt(process.argv[2], 10) || 200;
const noop = () => {};
const fakeEl = () => new Proxy({}, { get: (t, k) => (k === "style" || k === "dataset" || k === "classList") ? fakeEl() : (typeof k === "string" && k in t ? t[k] : noop), set: () => true });
const sandbox = { console, window: {}, document: { createElement: fakeEl, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: noop, body: fakeEl(), documentElement: fakeEl() },
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, navigator: { userAgent: "node", maxTouchPoints: 0 }, location: { search: "", href: "" },
  Image: function () { return fakeEl(); }, Audio: function () { return { play: () => Promise.resolve(), pause: noop, addEventListener: noop }; },
  requestAnimationFrame: noop, cancelAnimationFrame: noop, setTimeout, clearTimeout, setInterval, clearInterval, performance: { now: () => Date.now() }, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) };
sandbox.window = sandbox; sandbox.globalThis = sandbox; vm.createContext(sandbox);
const FILES = ["js/utils.js", "js/data_dragons.js", "js/data_courses.js", "js/data_weather.js", "js/data_ranks.js", "js/data_races.js", "js/data_dragons_ext.js", "js/race_engine.js", "js/odds_engine.js", "js/broadcast_engine.js", "js/commentary_data.js", "js/race_timeline_engine.js", "js/data_commentators.js", "js/race_broadcast.js", "js/mimi_caster.js", "js/data_broadcast_lines.js", "js/data_broadcast_rare.js", "js/data_broadcast_chatter.js"];
const parts = ["var state = { player: { collection: {}, lastCommentator: null } };"];
for (const f of FILES) parts.push("\n//# " + f + "\n" + fs.readFileSync(path.join(ROOT, f), "utf8"));
parts.push(";({ RACES, runRace, simulateMarket, buildRaceTimeline, buildBroadcast, RACE_COMMENTATORS, commentaryName, bcRaceDesk, tlRng, mimiCasterStage, mimiCasterScript, mimiCasterDesk, MIMI_CASTER_STEPS, state })");
const S = vm.runInContext(parts.join("\n"), sandbox, { filename: "bundle.js" });

const assert = require("node:assert/strict");
const names = id => S.commentaryName(id), races = S.RACES.filter(r => r && r.id), show = process.argv[3];
assert.deepEqual([0, 2, 3, 9, 10, 24, 25, 400].map(n => { S.state.player.completedRaces = n; return S.mimiCasterStage(); }), [0, 0, 1, 1, 2, 2, 3, 3]);
let samples = 0, shortest = 99;
for (let i = 0; i < N; i++) for (const [stage, done] of [[0, 0], [1, S.MIMI_CASTER_STEPS[0]], [2, S.MIMI_CASTER_STEPS[1]], [2, 15]]) {
  const race = races[i % races.length]; S.state.player.completedRaces = done;
  sandbox.raceRandom = S.tlRng(i + 1); vm.runInContext("Math.random = raceRandom", sandbox);
  const raceResult = S.runRace(race), oddsResult = S.simulateMarket(race), tl = S.buildRaceTimeline(race, raceResult, oddsResult, null);
  const bc = S.buildBroadcast(tl, { race, raceResult, oddsResult }, { nameOf: names, commentator: S.RACE_COMMENTATORS[i % S.RACE_COMMENTATORS.length] });
  const seed = i * 3, script = S.mimiCasterScript(bc.script, stage, seed);
  const desk = S.bcRaceDesk(tl, script, names, S.mimiCasterDesk(tl, script, names, stage, seed));
  const wire = tl.crossings[0].tau, step = 1 / (20 * tl.durationSecHint), print = show === String(stage) && i < 2;
  if (print) script.filter(r => /entry|countdown/.test(r.tag)).forEach(r => console.log("  入場", r.side === "call" ? "ミミ" : "解説", r.line));
  let last = "", lastColor = "", since = 0;
  const speak = (t, r) => {
    const where = race.id + " " + stage + " " + t + " " + r.call;
    assert.ok(r.call && !/[{}]|undefined|null/.test(r.call + r.color), where);
    assert.ok(r.call.length <= 40, where);
    if (stage === 0) assert.ok(!/番手|先頭|一着|実況/.test(r.call), where);
    if (print && r.call !== last) console.log((t * tl.durationSecHint).toFixed(1).padStart(5), "ミミ", r.call);
    if (print && r.color && r.color !== lastColor) console.log("      解説", r.color);
    if (r.call !== last) { if (last) shortest = Math.min(shortest, (t - since) * tl.durationSecHint); since = t; }
    last = r.call; lastColor = r.color; samples++;
  };
  for (let t = 0; t < 1; t += step) speak(t, desk(t));
  speak(1, desk(1));
  assert.ok(desk(wire).call.includes(names(tl.crossings[0].id)) && desk(1).call.includes(names(tl.crossings[0].id)) || stage > 0, race.id + " goal");
  assert.deepEqual(desk(wire * .5), desk(wire * .5));
}
console.log(JSON.stringify({ races: N, samples, shortest: +shortest.toFixed(2) }));
