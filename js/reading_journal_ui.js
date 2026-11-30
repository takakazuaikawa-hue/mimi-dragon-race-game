// The midgame's own decisions become optional, personal evidence later.
(function () {
  "use strict";
  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const available = () => typeof ReadingJournal !== "undefined" && typeof chapterRead === "function" && chapterRead("3");
  function hasSeramSketch() {
    return typeof IslandDiscovery !== "undefined" && IslandDiscovery.exportDiscoveries(state.player.islandDiscovery)
      .some(finding => finding.caseId === "dragon_trace");
  }
  function watchCourse(race) {
    const phase = race.mid === "aerial_wind_lane" ? "mid" : "late";
    const section = getSection(phase, race[phase]);
    return { phase, section: section.label, ability: termTopStats(section.weights, 1)[0] };
  }
  function canWatch(race) {
    return chapterRead("4") && !chapterRead("5") && !raceSinceChapter("4") &&
      getRaceDragons(race).some(dragon => dragon.id === "seram") && hasSeramSketch();
  }
  window.appendSeramWatchRoutes = function (host) {
    if (!hasSeramSketch()) return;
    const races = RACES.filter(race => race.rank <= state.player.rank && getRaceDragons(race).some(dragon => dragon.id === "seram"));
    const wind = races.find(race => race.mid === "aerial_wind_lane" || race.late === "tailwind_straight");
    const contrast = races.find(race => race.weather === "clear" && race !== wind) || races.find(race => race !== wind);
    const choices = [...new Set([wind, contrast].filter(Boolean))];
    if (!choices.length) return;
    const routes = el("div", "rj-watch-routes");
    routes.appendChild(el("p", "", "櫓で風を待っていたセラム。競走でも、どこで順位を動かすか追ってみよう。"));
    choices.forEach(race => {
      const button = el("button", "secondary", raceFullName(race) + " · " + watchCourse(race).section + "を見る");
      button.onclick = () => renderRaceDetail(race);
      routes.appendChild(button);
    });
    host.appendChild(routes);
  };
  window.appendSeramWatchPrediction = function (host, current) {
    if (!canWatch(current.race)) return;
    const raceId = current.race.id, count = state.player.completedRaces || 0;
    const course = watchCourse(current.race);
    const box = el("section", "rj-watch");
    box.appendChild(el("h3", "", "櫓で見た翼を、出走表でも追う"));
    box.appendChild(el("p", "", "セラムは風が変わるのを待って翼を開いた。この一戦の「" + course.section + "」で問われるのは" + course.ability + "。区間の前と後で、順位はどう動く？"));
    box.appendChild(el("small", "", "観察する竜と、券で選ぶ竜は別でも大丈夫。"));
    const actions = el("div", "rj-watch-actions");
    const choices = [["rise", "順位を上げる"], ["hold", "順位は上がらない"]];
    for (const [guess, label] of choices) {
      const button = el("button", "secondary", label);
      button.dataset.guess = guess;
      const chosen = current.fieldWatchDraft;
      button.setAttribute("aria-pressed", String(chosen?.raceId === raceId && chosen.count === count && chosen.guess === guess));
      button.onclick = () => {
        if (state.current !== current || current.race.id !== raceId || (state.player.completedRaces || 0) !== count) return;
        current.fieldWatchDraft = { raceId, count, guess, phase: course.phase, section: course.section };
        for (const option of actions.children) option.setAttribute("aria-pressed", String(option === button));
      };
      actions.appendChild(button);
    }
    box.appendChild(actions);
    host.appendChild(box);
  };
  window.lockSeramWatch = function (current) {
    const draft = current.fieldWatchDraft;
    current.fieldWatchDraft = null;
    current.fieldWatch = draft && draft.raceId === current.race.id && draft.count === (state.player.completedRaces || 0) && canWatch(current.race) ? draft : null;
  };
  function watchedResult(current) {
    const w = current.fieldWatch;
    if (!w || w.raceId !== current.race.id || w.count + 1 !== state.player.completedRaces) return null;
    const splits = raceSplitRanks(current, "seram");
    if (!splits) return null;
    return { section: w.section, guess: w.guess, before: w.phase === "mid" ? splits.early : splits.mid, after: w.phase === "mid" ? splits.mid : splits.final };
  }
  function catalog() {
    return DRAGONS.map(d => ({ id: d.id, name: d.id === "poro" && !(typeof poroFound === "function" && poroFound()) ? "泣き虫の竜" : d.name }));
  }
  function notes() { return ReadingJournal.normalizeNotes(state.player.readingNotes, catalog()); }
  function ranks(n) { return n.selections.map(s => esc(s.name) + " " + s.rank + "着").join("・"); }
  function art(n) { return `<img src="images/dragons/${esc(n.selections[0].dragonId)}.png" alt="" decoding="async" onerror="this.hidden=true">`; }
  function help() {
    if (typeof showInfoPopup === "function") showInfoPopup("読みの手帖", '<p>第3話から、結果画面で気になった一戦を6つまで残せます。賭ける前に選んだ理由と、そのレースで実際に見た着順を保存します。当たった経験も、外れた経験も残せます。</p><p>次に同じ竜や地域の出走表を見ると、前の読みを振り返れます。終章の「最後の一面」へも持ち込めます。過去の的中は、次の的中を保証しません。</p><p>手帖に追加報酬や完成ノルマはありません。保存しなくても進行できます。</p>');
  }
  function candidate(c) {
    let trace = null;
    try {
      const s = typeof betStoryOf === "function" && betStoryOf(c);
      const row = s && c.raceResult.entries.find(e => e.dragon.name === s.fullName);
      if (row) trace = { dragonId: row.dragon.id, earlyRank: s.a, midRank: s.b, section: s.sec, stat: s.stat, pace: s.pace, popularity: s.pop };
    } catch (e) {}
    return ReadingJournal.capture(state.player, c, catalog(), { raceName: typeof raceFullName === "function" ? raceFullName(c.race) : c.race.cup, trace, fieldWatch: watchedResult(c) });
  }
  window.appendReadingJournalResult = function (app, current) {
    if (!available()) return;
    const n = candidate(current); if (!n) return;
    const saved = notes().some(x => x.id === n.id), box = el("div", "rj-result");
    const watchLine = ReadingJournal.fieldWatchLine(n.fieldWatch);
    box.innerHTML = art(n) + `<div><small>${esc(ReadingJournal.oracleAccount(n) || ReadingJournal.reasonLabel(n.reason) + "で選んだ、一戦")}</small><b>${ranks(n)}</b>${watchLine ? `<p class="rj-watch-result">${esc(watchLine)}</p>` : ""}<button class="rj-pin"${saved ? " disabled" : ""}>${saved ? "✓ 読みの手帖に残した" : "この読みを、手帖に残す"}</button></div><button class="rj-help" aria-label="読みの手帖について">？</button>`;
    box.querySelector(".rj-help").onclick = help;
    box.querySelector(".rj-pin").onclick = () => {
      const pinned = ReadingJournal.pin(notes(), n);
      if (pinned.full) { state.ui._openReadingJournal = true; renderKiko(); return; }
      if (pinned.added) {
        state.player.readingNotes = pinned.notes;
        (state.player.flags || (state.player.flags = {})).readingNoteKept = true;
        saveGame();
      }
      const button = box.querySelector(".rj-pin"); button.disabled = true; button.textContent = "✓ 読みの手帖に残した";
      // Keeping this note may complete the island route to the next chapter.
      // Refresh the existing result cue without rerunning settlement/effects.
      if (typeof nextGoal === "function") {
        const goal = nextGoal(), cue = document.querySelector("#app .rs-nextgoal");
        if (goal && cue) {
          const title = cue.querySelector(".rng-t"), hint = cue.querySelector(".rng-h");
          if (title) title.textContent = goalIconSafe(goal) + " " + goalTitleSafe(goal);
          if (hint) hint.textContent = goalHintSafe(goal);
          if (goal.go && (!goal.goIf || goal.goIf()) && (!goal.directIf || goal.directIf())) cue.onclick = () => goal.go();
        }
      }
      if (typeof refreshResultActions === "function") refreshResultActions();
      if (typeof _showUnlockToast === "function") _showUnlockToast("✍️ この一戦の読みを、手帖に残した。");
    };
    app.appendChild(box);
  };
  window.appendReadingJournalSection = function (app) {
    if (!available()) return;
    const saved = notes(), fresh = !(state.player.flags || {}).readingJournalSeen, box = el("section", "rj-notebook");
    box.innerHTML = `<div class="rj-notebook-head"><div><small>中盤から、積み重なる読み</small><h3>読みの手帖 ${fresh ? '<span class="rj-new">NEW</span>' : ""}</h3></div><button class="rj-help" aria-label="読みの手帖について">？</button></div>` +
      '<p class="rj-intro">あの時の読みを、次の出走表へ。</p>' +
      (saved.length ? `<details class="rj-entries"${state.ui._openReadingJournal ? " open" : ""}><summary>残した一戦を読み返す <small>${saved.length} / 6</small></summary><div class="rj-cards">` + saved.slice().reverse().map(n =>
        `<article class="rj-note">${art(n)}<div class="rj-note-copy"><small>${n.completedRace}戦め · ${esc(n.raceName)}</small><h4>${esc(ReadingJournal.oracleAccount(n) || ReadingJournal.reasonLabel(n.reason) + "で、この子を選んだ。")}</h4><p>${ranks(n)}<br>${n.hit ? "このときの券は的中。" : "このときの券は届かなかった。"}</p>` +
        (n.trace ? `<p class="rj-trace">序盤${n.trace.earlyRank}番手 → 中盤${n.trace.midRank}番手<br>${esc(n.trace.section)}${n.trace.stat ? " · " + esc(n.trace.stat) : ""}</p>` : "") +
        (n.fieldWatch ? `<p>${esc(ReadingJournal.fieldWatchLine(n.fieldWatch))}</p>` : "") +
        `<button class="rj-remove" data-remove-note="${esc(n.id)}">この一戦を手帖から外す</button></div></article>`).join("") + '</div></details>' : '<p class="rj-empty">結果画面で、残したい一戦を選べます。<br>外れた読みも、次に比べる手掛かりになる。</p>') +
      '<p class="rj-next">この手帖は、終章の「最後の一面」にも持ち込めます。</p>' +
      (state.current && state.current.settled && candidate(state.current) && !saved.some(n => n.id === candidate(state.current).id) ? '<button class="rj-return-result">いまの結果へ戻って、一戦を残す</button>' : "");
    box.querySelector(".rj-help").onclick = help;
    const backToResult = box.querySelector(".rj-return-result"); if (backToResult) backToResult.onclick = () => renderResult();
    const details = box.querySelector("details");
    if (details) details.addEventListener("toggle", () => { if (details.open && !(state.player.flags || {}).readingJournalSeen) { state.player.flags = state.player.flags || {}; state.player.flags.readingJournalSeen = true; const badge = box.querySelector(".rj-new"); if (badge) badge.remove(); saveGame(); } });
    box.querySelectorAll('[data-remove-note]').forEach(button => { button.onclick = () => {
      const previous = notes();
      // 旧セーブで初めて整理する場合も、本人が一戦を選んで残した実績を保つ。
      if (previous.some(note => note.id === button.dataset.removeNote && note.completedRace <= state.player.completedRaces)) {
        (state.player.flags || (state.player.flags = {})).readingNoteKept = true;
      }
      state.player.readingNotes = ReadingJournal.remove(previous, button.dataset.removeNote); state.ui._openReadingJournal = true; saveGame(); const y = window.scrollY; renderKiko(); window.scrollTo(0, y);
    }; });
    state.ui._openReadingJournal = false; app.appendChild(box);
  };
  window.appendReadingJournalReminder = function (app, race) {
    if (!available()) return;
    const ids = typeof getRaceDragons === "function" ? getRaceDragons(race).map(d => d.id) : [];
    const n = ReadingJournal.forRace(notes(), race, ids); if (!n) return;
    const same = n.selections.filter(s => ids.includes(s.dragonId));
    const box = el("details", "rj-reminder");
    box.innerHTML = `<summary>${same.length ? esc(same.map(s => s.name).join("・")) + (n.oracleDragonId ? "が載った、前の一戦。" : "を、前にも読んだ。") : "この地域で残した、前の読み。"}<small>手帖を開く</small></summary><p>${esc(n.raceName)}では、${esc(ReadingJournal.oracleAccount(n) || ReadingJournal.reasonLabel(n.reason) + "で予想した。")}<br>${ranks(n)}。${n.hit ? "そのときは的中した。" : "そのときは届かなかった。"}</p><p>今日は別の一戦。今回の出走表と見比べよう。</p><button class="rj-open-journal">紀行で読み返す</button>`;
    box.querySelector("button").onclick = () => { state.ui._openReadingJournal = true; renderKiko(); };
    app.appendChild(box);
  };
})();
