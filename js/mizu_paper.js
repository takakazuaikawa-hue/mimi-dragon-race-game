// ミズの出走表。２頭のどちらが先かを見立ててから、いつも通り自分の券を買う。
// 参照するのは表示中の単勝、試走とミズの分析。改めて抽選しない。丸は賭けの選択には渡さない。
(function (root) {
  "use strict";
  const phases = ["early", "mid", "late"];
  const labels = ["序盤", "中盤", "終盤"];
  const nameOf = d => d.id === "poro" && typeof poroFound === "function" && !poroFound()
    ? (typeof PORO_UNNAMED !== "undefined" ? PORO_UNNAMED : "ちび紫竜") : typeof commentaryName === "function" ? commentaryName(d.id) : d.name;
  const fullName = d => typeof raceStudyName === "function" ? raceStudyName(d) : d.name;
  function compare(race, entries, market, advice) {
    const favorite = market.oddsData.find(o => o.popularityRank === 1);
    const first = favorite && entries.find(d => d.id === favorite.dragonId);
    if (!first || !advice.honmei || !advice.taikou) return null;
    const role = first.name === advice.honmei.name ? "taikou" : "honmei";
    const second = entries.find(d => d.name === advice[role].name);
    if (!second || first === second) return null;
    const dragons = [first, second];
    const sectors = phases.map((phase, i) => {
      const field = getSection(phase, race[phase]);
      const weights = field.weights || {};
      const key = Object.keys(weights).filter(k => weights[k] > 0).sort((a,b) => weights[b] - weights[a])[0];
      return { phase, label:labels[i], terrain:field.label, skill:TERM_STAT_JP[key],
        grades:dragons.map(d => statRank(d.stats[key])),
        gap: Math.abs(first.stats[key] - second.stats[key]) };
    });
    const start = sectors.reduce((a,b) => a.gap > b.gap ? a : b);
    return { dragons, sectors, start, role, favorite, advice };
  }
  function prepare(c) {
    delete c.mizuSheet;
    if (typeof advisorMet !== "function" || !advisorMet("mizu") || c._celestiaRevealed) return;
    const advice = generateMizuAnalysis(c.race, c.oddsResult, c.trialForms);
    const sheet = compare(c.race, getRaceDragons(c.race), c.oddsResult, advice);
    if (sheet) c.mizuSheet = { ...sheet, raceId:c.race.id, view:sheet.start, selected:null };
  }
  // 手帳に丸をつけた一頭から、同じ相手と走る姿へ。投票は別に受け取る。
  function pair(c, opening = false) {
    const sheet = c?.mizuSheet;
    if (!sheet || c._celestiaRevealed || !c.race || sheet.raceId !== c.race.id) return [];
    if (!sheet.selected && !(opening && sheet.invited)) return [];
    const ids = sheet.dragons.map(d => d.id);
    return ids[1] === sheet.selected ? ids.reverse() : ids;
  }
  function markRows(sheet) {
    for (const row of document.querySelectorAll(".bet-pick-card")) {
      row.classList.toggle("mi-pencilled", row.dataset.id === sheet.selected);
    }
  }
  function appendEntry(host, c, panel = false) {
    const sheet = c.mizuSheet;
    if (!sheet || c._celestiaRevealed || sheet.raceId !== c.race.id) return false;
    const { dragons, sectors, favorite, advice, role } = sheet;
    // 最初は出走表の上。３話以後、または手帖で区間を選んで来た日は、相談を開いた時だけ。
    if (panel !== !!(chapterRead("3") || (typeof activeRaceStudy === "function" && activeRaceStudy(c.race)))) return false;
    sheet.invited = !panel && !state.player.firstComparison;
    const box = el("section", "mi-sheet");
    const header = el("div","mi-pencil");
    header.innerHTML = '<b>ミズの出走表</b><span>手帳の予想・賭け金なし</span>';
    box.append(header,el("h3",null,"この二頭、どっちが先にゴールする？"));
    const weather = el("div","mi-terrain");
    const selector = el("div","mi-sectors");
    const row = el("div","mi-pair");
    const reply = el("div","mi-reply");
    reply.setAttribute("aria-live","polite");
    function paint() {
      [...selector.children].forEach((b,i) => b.setAttribute("aria-pressed",String(sheet.view === sectors[i])));
      weather.textContent = sheet.view.terrain + "で効くのは、" + sheet.view.skill;
      [...row.children].forEach((b,i) => {
        b.setAttribute("aria-pressed",String(dragons[i].id === sheet.selected));
        b.querySelector(".mi-grade").textContent = sheet.view.skill + " " + sheet.view.grades[i];
      });
      const pick = dragons.find(d => d.id === sheet.selected);
      const fav = nameOf(dragons[0]);
      reply.replaceChildren();
      if (!pick) {
        const morning = !state.player.firstComparison && dragons.find(d => d.id === state.player.firstFlight?.id);
        reply.textContent = morning
          ? "「あら、" + nameOf(morning) + "を知ってるの？　先に来ると思う子に、丸をつけてみて」"
          : "「" + fav + "に票が集まってるわね。あなたの丸はどっち？」";
        return;
      }
      const chosen = el("button","mi-to-slip");
      chosen.type = "button";
      chosen.textContent = "○ " + nameOf(pick) + "の欄へ　" + (panel ? "↑" : "↓");
      chosen.onclick = () => {
        const card = Array.from(document.querySelectorAll(".bet-pick-card")).find(r => r.dataset.id === pick.id);
        if (!card || c !== state.current) return;
        (card.querySelector(".bp-pick") || card).focus({ preventScroll:true });
        card.scrollIntoView({block:"center", behavior:"auto"});
      };
      reply.append(chosen,el("small",null,"券は別の子でもOK"));

    }
    sectors.forEach(s => {
      const b = el("button", "", s.label);
      b.type = "button";
      b.onclick = () => { sheet.view = s; root.Sfx?.play?.("tick"); paint(); };
      selector.append(b);
    });
    dragons.forEach((d,i) => {
      const odds = i ? advice[role].winOdds : favorite.winOdds;
      const title = i ? (role === "honmei" ? "ミズの本命" : "ミズの対抗") : role === "taikou" ? "１番人気・本命" : "１番人気";
      const b = el("button", "mi-runner");
      b.type = "button";
      b.setAttribute("aria-label", fullName(d) + "が先と予想する　" + title + "　単勝" + odds.toFixed(1) + "倍");
      b.innerHTML = '<span>' + title + '</span><img alt="" src="images/dragons/' + d.id + '.png">' +
        '<b>' + nameOf(d) + ' <em>' + odds.toFixed(1) + '倍</em></b>' +
        '<small>' + STYLE_LABEL[d.style] + ' <i class="mi-grade"></i></small>';
      b.onclick = () => {
        if (c.mizuSheet !== sheet) return;
        sheet.selected = sheet.selected === d.id ? null : d.id;
        sheet.tested = sheet.selected && sheet.view;
        root.Sfx?.play?.("tick");
        paint();
        markRows(sheet);
      };
      row.append(b);
    });
    box.append(selector,weather,row,reply);
    // 最初の誘いからは、すぐに二頭を並べる。二度目からは普段の出走表を先に見られる。
    if (!panel && state.player.firstComparison && !sheet.selected) {
      const fold = el("details","mi-fold");
      fold.append(el("summary", null, "ミズと見比べる　" + dragons.map(nameOf).join(" と ")), box);
      host.appendChild(fold);
    } else host.appendChild(box);
    paint();
    return true;
  }
  function outcome(c) {
    const sheet = c.mizuSheet;
    if (!sheet?.selected || !sheet.tested || !c.settled || c._celestiaRevealed ||
        sheet.raceId !== c.race.id || !c.raceResult) return null;
    const [a, b] = sheet.dragons.map(d => {
      const row = c.raceResult.entries.find(e => e.dragon.id === d.id);
      if (!row) return null;
      const split = c.timeline ? raceSplitRanks(c, d.id) : null;
      return { d, name:nameOf(d), rank:row.rank, early:split?.early, mid:split?.mid };
    });
    if (!a || !b) return null;
    const [pick, other] = sheet.selected === a.d.id ? [a,b] : [b,a];
    const right = pick.rank < other.rank;
    const [front, back] = right ? [pick, other] : [other, pick];
    const stage = front.mid > back.mid ? "終盤に" : front.early > back.early ? "序盤は後ろ。そこから" : "";
    const note = stage ? stage + front.name + "が" + back.name + "をかわした！"
      : front.name + "が" + back.name + "より先にゴール。";
    return { pick, other, front, right, note, phase:sheet.tested.phase };
  }
  function keep(p,c) {
    const result = outcome(c);
    if (!result) return;
    const { pick, other, phase } = result;
    // 見比べた２頭だけ。読みの手帖の記帳、章の解放条件、賭けの勝敗とは独立。
    if (!p.firstComparison) p.firstComparison = { raceId:c.race.id,
      runner:pick.d.id, rival:other.d.id, rank:pick.rank, otherRank:other.rank, phase };
  }
  function appendResult(host,c) {
    const result = outcome(c);
    if (!result) return;
    const { pick, other, right, note, phase } = result;
    const box = el("section","mi-sheet mi-verdict");
    const hasSplits = pick.early && other.early;
    const j = phases.indexOf(phase);
    const label = hasSplits ? ["序盤","中盤","ゴール"] : ["ゴール"];
    const tested = c.mizuSheet.tested;
    let feedback = note;
    if (hasSplits && j >= 0) {
      const a = [pick.early,pick.mid,pick.rank], b = [other.early,other.mid,other.rank];
      const ahead = a[j] < b[j], key = tested.terrain || label[j];
      const before = j > 0 && a[j-1] < b[j-1];
      if (j < 2 && ahead !== right) feedback = key + "では" + (ahead ? pick : other).name + "が前。そこから" + (right ? pick : other).name + "が逆転！";
      else if (j && before !== ahead) feedback = key + "で" + (ahead ? pick : other).name + "が" + (ahead ? other : pick).name + "をかわした！";
      else if (j && a[j] < a[j-1]) feedback = key + "で" + pick.name + "が" + (a[j-1]-a[j]) + "頭抜き。" + (right ? "先にゴール！" : other.name + "には届かず。");
      else if (j < 2) feedback = key + "で前にいた" + (ahead ? pick : other).name + "が、ゴールでも先。";
    }
    const line = (r, i) => '<div class="mi-results' + (r.rank < (i ? pick : other).rank ? ' ahead' : '') + '">' +
      '<span>' + (i ? "" : "〇 ") + r.name + '</span>' +
      (hasSplits ? '<b>' + r.early + '番手</b><b>' + r.mid + '番手</b>' : '') + '<b>' + r.rank + '着</b></div>';
    box.innerHTML = '<div class="mi-pencil"><b>ミズと見た二頭</b><span>' + (right ? "読みどおり！" : "逆だった！") + '</span></div>' +
      '<p>' + feedback + '</p><div class="mi-results"><span>〇 わたしの予想</span>' + label.map((s,i) =>
      '<small' + (hasSplits && i === j ? ' class="mi-here"' : '') + '>' + s + '</small>').join("") +
      '</div>' + line(pick,0) + line(other,1);
    if (c.timeline && root.ShinganCinema?.show) {
      const b = el("button", "mi-watch","▶　" + pick.name + "と" + other.name + "を追う");
      b.type = "button";
      b.onclick = async () => {
        if (b.disabled || !b.isConnected || state.current !== c) return;
        b.disabled = true;
        try {
          await root.ShinganCinema.show({ race:c.race, raceResult:c.raceResult, oddsResult:c.oddsResult, timeline:c.timeline },
            { focus:pick.d.id, rival:other.d.id, notebook:true, pairFinish:true, title:"ミズと見た二頭", next:"結果に戻る" });
        } finally {
          b.disabled = false;
          if (b.isConnected) b.focus({ preventScroll:true });
        }
      };
      box.appendChild(b);
    }
    host.appendChild(box);
  }
  root.MizuPaper = { prepare, pair, appendEntry, keep, outcome, appendResult };
})(window);
