const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const world = vm.createContext({ state: { player: { rank: 1, completedRaces: 1 }, ui: {}, current: null } });
for (const name of ["data_dragons", "data_courses", "data_weather", "data_ranks", "data_races", "data_dragons_ext", "bet_story"]) {
  const file = require.resolve("../js/" + name + ".js");
  vm.runInContext(fs.readFileSync(file, "utf8"), world, { filename: file });
}

const run = source => JSON.parse(vm.runInContext("JSON.stringify(" + source + ")", world));
const study = { raceId: "race_grandclock_1", count: 1, runners: [{ id: "rubel", role: "picked", early: 1, mid: 1, final: 2 }] };
world.study = study;

// In the real newcomer roster Rubel has no second race. The route still
// offers a genuine stylistic comparison on a different section.
const rookie = run("raceStudyChoices(study, RACES)[0]");
assert.equal(rookie.target.rank, 1);
assert.notEqual(rookie.target.id, study.raceId);
assert.notEqual(rookie.dragon.id, "rubel");
assert.equal(rookie.dragon.style, rookie.reference.style);
assert.notEqual(rookie.origin[rookie.phase], rookie.target[rookie.phase]);
const roster = run("getRaceDragonIds(RACES.find(race => race.id === '" + rookie.target.id + "'))");
assert(roster.includes(rookie.dragon.id));

world.state.player.rank = 2;
const local = run("raceStudyChoices(study, RACES)[0]");
assert.equal(local.dragon.id, "rubel");
assert.equal(local.phase, "late");
assert.notEqual(local.origin.late, local.target.late);

world.state.player.lastRaceStudy = study;
world.state.ui.raceStudy = { raceId: local.target.id, dragonId: "rubel", count: 1 };
assert.equal(run("activeRaceStudy(RACES.find(race => race.id === state.ui.raceStudy.raceId)).dragon.id"), "rubel");
world.state.player.completedRaces = 2;
assert.equal(run("activeRaceStudy(RACES.find(race => race.id === state.ui.raceStudy.raceId))"), null);
console.log("PASS real newcomer rosters, different terrain, same runner when it enters, and stale study selection rejected");
