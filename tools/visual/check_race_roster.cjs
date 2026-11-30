// BASE_URL points to a running copy of the game, as in check_race_cameras.cjs.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");

async function checkRoster() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
    args: ["--mute-audio", "--enable-unsafe-swiftshader"]
  });
  try {
    const page = await browser.newPage({ viewport: { width: 440, height: 800 }, isMobile: true });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    // Observe the limbs returned by the production builder. Keep a single
    // entry per ID as switching venues disposes and replaces the scene.
    await page.route("**/js/race_chase_legs.js*", async route => {
      const response = await route.fetch();
      const observer = `
        window.rosterModels = new Map();
        const buildRaceLegs = rcChaseLegs;
        rcChaseLegs = function (T, id, body, ...args) {
          const rig = buildRaceLegs(T, id, body, ...args);
          rosterModels.set(id, {body, rig});
          return rig;
        };`;
      await route.fulfill({ response, body: await response.text() + observer });
    });
    const url = new URL("index.html", process.env.BASE_URL || "http://localhost:8767");
    url.searchParams.set("racePreview", "race_grandclock_1");
    await page.goto(url.href, { waitUntil: "domcontentloaded", timeout: 90000 });
    const choices = page.getByLabel("観戦するレース");
    const venues = await choices.locator("option").evaluateAll(opts => opts.map(o => o.value));
    const ids = await page.evaluate(() => DRAGONS.map(d => d.id));
    const remaining = new Set(ids);
    for (const venue of venues) {
      if (await choices.inputValue() !== venue) await choices.selectOption(venue);
      await page.waitForFunction(id => state.current?.race?.id === id && state.current.racePlayer?.cameraReady,
        venue, { timeout: 90000 });
      const entrants = await page.evaluate(() => state.current.timeline.dragons.map(d => d.id));
      const pending = entrants.filter(id => remaining.has(id));
      if (!pending.length) continue;
      await page.evaluate(ids => {
        const {racePlayer, timeline} = state.current;
        document.querySelector('[data-view="chase"]').click();
        const dial = document.querySelector('input[aria-label="観戦角度"]');
        const runners = ids.map(id => {
          const {body, rig} = rosterModels.get(id);
          if (!rig || new Set(rig.legs.map(l => l.side + ":" + l.fore)).size !== 4)
            throw Error(id + " missing limb");
          const wing = _rcDragonRigV2(id).rig.parts.find(p => p.role === "wing");
          const wings = [];
          let face;
          body.traverse(part => {
            if (wing && part.material?.map?.image === wing._single) wings.push(part);
            if (part.userData.nares) face = part;
          });
          if (!face || face.userData.nares.length !== 2 || wings.length !== (wing ? 2 : 0))
            throw Error(id + " incomplete racing model");
          return { id, rig, wings };
        });
        const point = new THREE.Vector3();
        for (const [t, angle] of [[.14, -55], [.53, 48], [.84, 90]]) {
          dial.value = String(angle);
          dial.dispatchEvent(new Event("input"));
          const motion = runners.map(() => Array.from({length: 4}, () => ({ min: Infinity, max: -Infinity })));
          for (let frame = 0; frame < 12; frame++) {
            racePlayer.seek(t + frame * .095 / timeline.durationSecHint);
            runners.forEach(({id, rig, wings}, i) => {
              rig.legs.forEach((leg, j) => {
                const angles = [leg.root.rotation.z, leg.hinge.rotation.z, leg.ankle.rotation.z];
                if (!angles.every(Number.isFinite)) throw Error(id + " invalid limb pose");
                const range = motion[i][j];
                range.min = Math.min(range.min, angles[0]);
                range.max = Math.max(range.max, angles[0]);
              });
              for (const mesh of wings) {
                const positions = mesh.geometry.attributes.position, side = Math.sign(mesh.position.z);
                for (let k = 0; k < positions.count; k++) {
                  point.fromBufferAttribute(positions, k).applyMatrix4(mesh.matrix);
                  if (!(side * point.z > 0)) throw Error(id + " wing crossed the spine");
                }
              }
            });
          }
          motion.forEach((legs, i) => {
            if (legs.some(range => range.max - range.min < 1e-5))
              throw Error(runners[i].id + " stationary leg at " + t);
          });
        }
      }, pending);
      pending.forEach(id => remaining.delete(id));
      console.log(venue, ids.length - remaining.size + "/" + ids.length);
      if (!remaining.size) break;
    }
    assert.deepEqual([...remaining], [], "every dragon must enter a race");
    assert.deepEqual(errors, [], "race console errors");
  } finally {
    await browser.close();
  }
}
checkRoster().catch(error => { console.error(error); process.exitCode = 1; });
