#!/usr/bin/env node
// 確認用: node tools/sim_telop_stale.js [本数]。本編が使う実況を実際の順位・仕掛け・決勝線と照合。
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
const FILES = ["js/utils.js", "js/data_dragons.js", "js/data_courses.js", "js/data_weather.js", "js/data_ranks.js", "js/data_races.js", "js/data_dragons_ext.js", "js/race_engine.js", "js/odds_engine.js", "js/broadcast_engine.js", "js/commentary_data.js", "js/race_timeline_engine.js", "js/data_commentators.js", "js/race_broadcast.js", "js/data_broadcast_lines.js", "js/data_broadcast_rare.js", "js/data_broadcast_chatter.js"];
const parts = ["var state = { player: { collection: {}, lastCommentator: null } };"];
for (const f of FILES) parts.push("\n//# " + f + "\n" + fs.readFileSync(path.join(ROOT, f), "utf8"));
parts.push(";({ RACES, runRace, simulateMarket, buildRaceTimeline, buildBroadcast, RACE_COMMENTATORS, commentaryName, bcRaceDesk, tlRng })");
const S = vm.runInContext(parts.join("\n"), sandbox, { filename: "bundle.js" });

const assert = require("node:assert/strict");
const races = S.RACES.filter(race => race && race.id);
const names = id => S.commentaryName(id);
let samples = 0, passes = 0, kicks = 0;
for (let i = 0; i < N; i++) {
  const race = races[i % races.length];
  sandbox.raceRandom = S.tlRng(i + 1);
  vm.runInContext("Math.random = raceRandom", sandbox);
  const raceResult = S.runRace(race), oddsResult = S.simulateMarket(race);
  const tl = S.buildRaceTimeline(race, raceResult, oddsResult, null);
  const ctx = { race, raceResult, oddsResult };
  const opts = { nameOf: names, commentator: S.RACE_COMMENTATORS[i % S.RACE_COMMENTATORS.length] };
  const { script } = S.buildBroadcast(tl, ctx, opts);
  const desk = S.bcRaceDesk(tl, script, names);
  const goalLines = new Set(script.filter(row => row.tag === "goal").map(row => row.line));
  const wire = tl.crossings[0].tau, step = 1 / (24 * tl.durationSecHint);
  let lastLine;
  for (let t = .045; t < wire; t += step) {
    const order = tl.standingsAt(t), { call, color } = desk(t, order);
    const where = race.id + " seed=" + (i + 1) + " t=" + t + " " + call;
    assert.ok(!goalLines.has(call) && !goalLines.has(color), where);
    const pass = call.match(/^(.+)が(.+)をかわして(先頭|[23]番手)！$/);
    if (pass) {
      const rank = pass[3] === "先頭" ? 0 : Number(pass[3][0]) - 1;
      const id = order[rank], rival = order.find(other => names(other) === pass[2]);
      assert.equal(names(id), pass[1], where);
      assert.ok(rival && tl.progressAt(id, t) > tl.progressAt(rival, t), where);
      if (call !== lastLine) passes++;
    }
    const kick = call.match(/^(.+)が仕掛けた！$/);
    if (kick) {
      const d = tl.dragons.find(dragon => names(dragon.id) === kick[1]);
      assert.ok(d && d.events.some(e => {
        const age = (t - e.u * d.finishTau) * tl.durationSecHint;
        return e.reserveKick && age >= 0 && age <= 1.8 + 1e-7;
      }), where);
      if (call !== lastLine) kicks++;
    }
    const pair = call.match(/^先頭は(.+)、2番手は(.+)です。$/);
    if (pair) assert.deepEqual(pair.slice(1), [names(order[0]), names(order[1])], where);
    samples++;
    lastLine = call;
  }
  const before = desk(wire - step);
  assert.ok(desk(wire).call.includes(names(tl.crossings[0].id)), race.id + " at finish");
  assert.deepEqual(desk(wire - step), before, race.id + " replay");
}
console.log(JSON.stringify({ races: N, samples, passes, kicks }));
