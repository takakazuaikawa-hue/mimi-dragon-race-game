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
    return chapterRead("4") &&
      getRaceDragons(race).some(dragon => dragon.id === "seram") && hasSeramSketch();
  }
  // すでに自分で残した組なら、出走表を開き直す前に天候と翼を見比べられる。
  // 竜を買っていない一戦にも八頭ぶんの映像がある。古い手帖に映像がなければ何も作らない。
  function addSeramFilm(routes) {
    const C=window.ShinganCinema;
    if(!C?.filmFor || !available())return;
    const saved=notes().reverse();
    const entry=saved.map(n=>({n,tape:C.filmFor(state.player,n)}))
      .find(({tape})=>tape?.rows.some(row=>row[0]==="seram"));
    if(!entry)return;
    const {n,tape}=entry,race=RACES.find(r=>r.id===n.raceId);
    const course=watchCourse(race);
    const replay=el("button","rj-sky-replay");
    replay.type="button";
    const face=el("img","");
    face.src="images/dragons/seram.png";face.alt="";
    const text=el("span","");
    text.append(el("b","","▶ 第"+n.completedRace+"戦のセラムを見返す"),
      el("small","",race.cup+"　"+course.section+"からゴールまで"));
    replay.append(face,text);
    replay.onclick=async()=>{
      if(replay.disabled)return;
      replay.disabled=true;
      try{
        const c=C.ordinary(tape),mid=course.phase==="mid",r=raceSplitRanks(c,"seram");
        const route=mid?[r.early,r.mid,r.final]:[r.mid,r.final];
        const path=route.join(" → ")+"着";
        const end=await C.show(c,{focus:"seram",notebook:true,title:"第"+n.completedRace+"戦　"+course.section,
          from:raceSplitTime(c.timeline,mid?1/3:2/3),endLabel:"セラム　"+path,next:"発見の記録へ"});
        if(end>=.999)text.lastChild.textContent=course.section+"から　"+path;
      }finally{
        replay.disabled=false;
        if(replay.isConnected)replay.focus({preventScroll:true});
      }
    };
    routes.append(replay);
  }
  window.appendSeramWatchRoutes = function (host) {
    if (!hasSeramSketch()) return;
    const races = RACES.filter(race => race.rank <= state.player.rank && getRaceDragons(race).some(dragon => dragon.id === "seram"));
    const wind = races.find(race => race.mid === "aerial_wind_lane" || race.late === "tailwind_straight");
    const contrast = races.find(race => race.weather === "clear" && race !== wind && race.mid!=="aerial_wind_lane") || races.find(race => race !== wind);
    const routes = el("div", "rj-watch-routes");
    addSeramFilm(routes);
    if (wind || contrast) {
      routes.appendChild(el("p", "", "次の一戦で、セラムが抜くとしたら？"));
      for(const race of new Set([wind,contrast].filter(Boolean))) {
        const button = el("button","secondary");
        button.type="button";
        button.append(el("small","",race.cup+" 第"+race.number+"R"),el("b","",watchCourse(race).section),el("small","","出走表へ ›"));
        button.setAttribute("aria-label",raceFullName(race)+"　"+watchCourse(race).section+"の出走表へ");
        button.dataset.watch=race.id;
        button.onclick = () => {
          window.JourneyLinks?.remember("finding","dragon_trace","seram");
          state.ui.runnerQuery={id:"seram",count:state.player.completedRaces};
          state.ui.seramRace=race.id;
          renderRaceDetail(race);
        };
        routes.appendChild(button);
      }
    }
    if(routes.childElementCount)host.appendChild(routes);
  };
  window.appendSeramWatchPrediction = function (host, current) {
    if (!canWatch(current.race)) return;
    const raceId = current.race.id, count = state.player.completedRaces || 0;
    const course = watchCourse(current.race);
    const box = el("details", "rj-watch");
    const head = el("summary", ""), face = el("img", "");
    face.src = "images/dragons/seram.png"; face.alt = "";
    head.append(face, document.createTextNode("セラムの" + course.section + "を追う"));
    box.append(head);
    box.open = state.ui.seramRace === raceId || !!(current.fieldWatchDraft?.raceId === raceId && current.fieldWatchDraft?.count === count);
    delete state.ui.seramRace;
    box.appendChild(el("p", "", "櫓で風を待っていたセラム。" + course.ability + "が効くこの区間で、順位は？"));
    const hint=el("small","","券は別の子でも。ここで選ぶと、結果で翼を見返せます。");
    hint.setAttribute("role","status");
    box.appendChild(hint);
    const refresh=()=>{
      const active=current.fieldWatchDraft?.raceId===raceId&&current.fieldWatchDraft.count===count;
      box.querySelector("summary").lastChild.textContent="セラムの"+course.section+"を追う"+(active?"　✓":"");
      hint.textContent=active ? (current.watchSection ? "つけた印はそのまま。結果でセラムも見返せます。" : "中継の「印を追う」でセラムへ。券は別の子でも。")
        : "券は別の子でも。ここで選ぶと、結果で翼を見返せます。";
    };
    box.addEventListener("watch-change",refresh);
    refresh();
    const actions = el("div", "rj-watch-actions");
    const choices = [["rise", "順位を上げる"], ["hold", "順位は上がらない"]];
    for (const [guess, label] of choices) {
      const button = el("button", "secondary", label);
      button.dataset.guess = guess;
      const chosen = current.fieldWatchDraft;
      button.setAttribute("aria-pressed", String(chosen?.raceId === raceId && chosen.count === count && chosen.guess === guess));
      button.onclick = () => {
        if (state.current !== current || current.race.id !== raceId || (state.player.completedRaces || 0) !== count) return;
        const undo=button.getAttribute('aria-pressed')==='true';
        current.fieldWatchDraft = undo?null:{ raceId, count, guess, phase: course.phase, section: course.section };
        for (const option of actions.children) option.setAttribute("aria-pressed", String(!undo&&option === button));
        refresh();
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
    return DRAGONS.map(d => ({ id: d.id, name: d.id === "poro" && !(typeof poroFound === "function" && poroFound()) ? (typeof PORO_UNNAMED !== "undefined" ? PORO_UNNAMED : "ちび紫竜") : d.name }));
  }
  function notes() { return ReadingJournal.normalizeNotes(state.player.readingNotes, catalog()); }
  function ranks(n) { return n.selections.map(s => esc(s.name) + " " + s.rank + "着").join("・"); }
  function art(n) { return `<img src="images/dragons/${esc(n.trace?.dragonId || n.selections[0].dragonId)}.png" alt="" decoding="async" onerror="this.hidden=true">`; }
  function help() {
    if (typeof showInfoPopup === "function") showInfoPopup("読みの手帖", '<p>予想した理由と、実際にどこで抜いたかを６戦まで残せます。次の出走表で同じ竜を見つけたら「前の手帖」を開いてみよう。</p><p>紀行の「読みの手帖」で映像を見返せます。いっぱいになったら結果画面で一戦ずつ入れ替えられます。</p>');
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
  function insertReplay(target,n,current,tape=null,back=null){
    const C=window.ShinganCinema;
    if(!C||!available()||(!current?.timeline&&!tape))return;
    const watch=n.fieldWatch&&(current?C.observation(current,n.fieldWatch):tape.rows.some(row=>row[0]==='seram'));
    const focus=n.trace?.dragonId||n.selections[0].dragonId;
    const pick=n.selections.find(s=>s.dragonId===focus);
    const path=pick&&n.trace?[n.trace.earlyRank,n.trace.midRank,pick.rank]:null;
    const label=path&&typeof commentaryName==='function'?commentaryName(focus)+'　'+path.join(' → ')+'着':'あの走りをもう一度';
    const b=el('button','rj-replay',watch?'▶ セラムの区間を見る':'▶ '+label);
    if(path&&!watch)b.setAttribute('aria-label',pick.name+'の走りをもう一度　序盤'+path[0]+'番手、中盤'+path[1]+'番手、'+path[2]+'着');
    b.type='button';
    b.onclick=async()=>{
      if(b.disabled)return;
      b.disabled=true;
      try{
        const c=current||C.ordinary(tape),opt=C.observation(c,n.fieldWatch);
        await C.show({race:c.race,raceResult:c.raceResult,oddsResult:c.oddsResult,timeline:c.timeline},
          {...(opt||{focus,notebook:true,title:n.raceName}), next:back||(current?'結果に戻る':'手帖へ')});
      }finally{b.disabled=false;}
    };
    target.before(b);
    // その日、自分で印をつけた区間。賭けた子のフル映像と両方を開ける。
    if(!current && tape && n.mark) {
      const c=window.RaceCompare?.markedFilm(n,tape);
      if(c) {
        const clips=document.createDocumentFragment();
        RaceCompare.appendResult(clips,c,back||"手帖へ");
        target.before(clips);
      }
    }
    // 以前の手帖で予言された側だけを追っていた場合にも、自分で選んだ相手の映像を残す。
    for(const row of n.selections){
      if(row.dragonId===(watch?'seram':focus))continue;
      const other=el('button','rj-replay rj-also');
      other.type='button';
      other.textContent='▶ '+(typeof commentaryName==='function'?commentaryName(row.dragonId):row.name)+'を追う';
      other.onclick=async()=>{
        if(other.disabled)return;
        other.disabled=true;
        try{
          const c=current||C.ordinary(tape);
          await C.show({race:c.race,raceResult:c.raceResult,oddsResult:c.oddsResult,timeline:c.timeline},
            {focus:row.dragonId,notebook:true,title:row.name+'　'+n.raceName,next:back||(current?'結果に戻る':'手帖へ')});
        }finally{other.disabled=false;}
      };
      target.before(other);
    }
  }
  // 思い出の映像も同じ保存単位。書き込めなければ入れ替え前の六戦を丸ごと戻す。
  function commitPages(pages, added, current) {
    const p = state.player;
    const oldNotes = p.readingNotes, oldFilms = p.readingFilms, oldFlags = p.flags;
    p.readingNotes = pages;
    p.flags = {...oldFlags, readingNoteKept:true};
    window.ShinganCinema?.keepFilms(p, added, current);
    if (saveGame() !== false) return true;
    for (const [key, value] of Object.entries({readingNotes:oldNotes,readingFilms:oldFilms,flags:oldFlags})) {
      if (value === undefined) delete p[key]; else p[key] = value;
    }
    return false;
  }
  function choosePage(pages, added, apply) {
    const dlg = el("dialog","rj-swap");
    const title = added ? "どの一戦と入れ替える？" : "この一戦を外しますか？";
    dlg.setAttribute("aria-label",title);
    const cancel = el("button","rj-cancel","やめる");
    cancel.onclick = () => dlg.close();
    dlg.append(el("h3","",title));
    if (added) dlg.append(el("p","rj-new-page", "残す一戦　" + ranks(added)));
    dlg.append(el("p","",added ? "手帖は６戦まで。選んだ一戦は映像も一緒に外れます。" : "映像も手帖から外れます。"));
    const choices = el("div","rj-swap-choices");
    let target = added ? null : pages[0];
    const ok = el("button","rj-apply",added ? "選んだ一戦と入れ替える" : "手帖から外す");
    ok.disabled = !target;
    for (const old of pages) {
      const item = el(added ? "button" : "div","rj-choice",art(old) + '<span><small>' +
        old.completedRace + '戦目　' + esc(old.raceName) + '</small>' + ranks(old) + '</span>');
      if (added) {
        item.type = "button";
        item.setAttribute("aria-pressed","false");
        item.onclick = () => {
          target = old; ok.disabled = false;
          for (const it of choices.children) it.setAttribute("aria-pressed",String(it===item));
          ok.textContent = old.completedRace + "戦目と入れ替える";
        };
      }
      choices.append(item);
    }
    const message = el("small","rj-swap-error");
    message.role = "alert";
    ok.onclick = () => {
      if (!target || ok.disabled) return;
      if (apply(target)) dlg.close();
      else message.textContent = "保存できません。前の手帖はそのままです。";
    };
    const pair = el("div","rj-swap-cta");
    pair.append(cancel,ok);
    dlg.append(choices,message,pair);
    document.body.append(dlg);dlg.onclose=()=>dlg.remove();
    dlg.showModal();
    cancel.focus({preventScroll:true});
  }
  window.appendReadingJournalResult = function (app, current) {
    if (!available()) return;
    const n = candidate(current); if (!n) { window.ShinganAtlasUI?.homeward?.(app,"notes"); return; }
    const saved = notes().some(x => x.id === n.id), box = el("div", "rj-result");
    const watchLine = ReadingJournal.fieldWatchLine(n.fieldWatch);
    box.innerHTML = art(n) + `<div><small>${esc(ReadingJournal.oracleAccount(n) || ReadingJournal.reasonLabel(n.reason) + "で選んだ、一戦")}</small><b>${ranks(n)}</b>${watchLine ? `<p class="rj-watch-result">${esc(watchLine)}</p>` : ""}<button class="rj-pin"${saved ? " disabled" : ""}>${saved ? "✓ 読みの手帖に残した" : "この読みを、手帖に残す"}</button></div><button class="rj-help" aria-label="読みの手帖について">？</button>`;
    box.querySelector(".rj-help").onclick = help;
    const board=app.querySelector('.rs-board .rb-head');
    if(board){
      const link=el('button','rj-jump',saved?'✓ 手帖':'手帖へ ↓');
      link.type='button';
      link.setAttribute('aria-label','今回の予想を読みの手帖で見る');
      link.onclick=()=>{
        box.scrollIntoView({block:'center'});
        box.querySelector('.rj-replay,.rj-pin:enabled,.rj-help')?.focus({preventScroll:true});
      };
      board.append(link);
    }
    const pin = box.querySelector(".rj-pin");
    if (n.mark) {
      const v=window.RaceCompare?.record?.(current);
      if(v){
        const who=v.seen.map(s=>raceStudyName(s.d)).join("と");
        const tag=el("small","rj-saved-mark");
        tag.textContent="観戦の印　"+who+"　／　"+v.label;
        pin.before(tag);
        if(!saved)pin.textContent="予想と観戦の印を残す";
      }
    }
    if (!saved && ReadingJournal.pin(notes(), n).full) {
      pin.dataset.full = "true";
      pin.textContent = "手帖は６戦分　入れ替えて残す";
    }
    if(n.fieldWatch||n.trace)insertReplay(box.querySelector(".rj-pin"),n,current);
    const update = (target) => {
      if (state.current !== current || !pin.isConnected) return false;
      const kept = notes();
      if (target && !kept.some(page => page.id === target.id)) return false;
      const change = ReadingJournal.pin(target ? ReadingJournal.remove(kept,target.id) : kept, n);
      if (!change.added || !commitPages(change.notes,n,current)) return false;
      pin.disabled = true; delete pin.dataset.full;
      pin.textContent = "✓ 読みの手帖に残した";
      const shortcut=board?.querySelector('.rj-jump');
      if(shortcut)shortcut.textContent='✓ 手帖';
      if (typeof refreshResultActions === "function") refreshResultActions();
      if (typeof _showUnlockToast === "function") _showUnlockToast("この一戦の読みを、手帖に残した。");
      return true;
    };
    pin.onclick = () => {
      const kept = notes();
      if (ReadingJournal.pin(kept,n).full) { choosePage(kept,n,update); return; }
      if (!update()) pin.textContent = "保存できません　もう一度";
    };
    app.appendChild(box);
    window.ShinganAtlasUI?.homeward?.(app,"notes");
  };
  // 手帖からも配信席からも、まだピンを留められる実在の一戦だけを取り出す。
  window.pendingReadingPage = function () {
    if (!available() || !state.current?.settled) return null;
    const n=candidate(state.current);
    return n && !notes().some(row=>row.id===n.id) ? n : null;
  };
  window.resumeReadingPage = function (label,go) {
    if (!window.pendingReadingPage()) return;
    renderResult();
    const pin=document.querySelector(".rj-result .rj-pin");
    if(!pin)return;
    pin.closest("details")?.setAttribute("open","");
    const comeBack=el("button","rj-shelf-back",label);
    comeBack.onclick=go;
    pin.after(comeBack);
    requestAnimationFrame(()=>{
      if(!pin.isConnected)return;
      pin.scrollIntoView({block:"center",behavior:"instant"});
      pin.focus({preventScroll:true});
    });
  };
  // 取材とレースのどちらからも、保存した一戦を直接開く。
  window.readingRoute=function(id) {
    const kept=available()?notes():[],pending=window.pendingReadingPage();
    const selected=id?kept.find(n=>n.id===id):kept.at(-1);
    if(selected||(!id&&pending)){
      const latest=selected||pending;
      const tape=selected&&window.ShinganCinema?.filmFor(state.player,selected);
      const what=tape?"中継を見返す":selected?"自分の予想を見返す":"結果へ戻って残す";
      return {name:"読みの手帖",detail:"第"+latest.completedRace+"戦　"+what,icon:"notebook",go:()=>{
        state.ui._openReadingJournal=true;
        renderKiko();
        const row=Array.from(document.querySelectorAll("[data-remove-note]")).find(b=>b.dataset.removeNote===id);
        (row?.closest(".rj-note")||document.querySelector(".rj-notebook"))?.scrollIntoView({block:"start"});
      }};
    }
    if(!id&&window.FirstFlight?.reel?.(state.player)&&typeof kikoSerialDone==="function"&&kikoSerialDone("s01")){
      return {name:"初戦を見返す",detail:"紀行の第１回　あの朝の中継",icon:"film",go:()=>{
        renderKikoEpisode("s01");
        document.querySelector(".ff-film")?.scrollIntoView({block:"center"});
      }};
    }
  };
  function addRaceLink(button,n,tape){
    if(!window.JourneyLinks||typeof playerBroke!=="function"||playerBroke())return;
    const runners=new Set(n.selections.map(d=>d.dragonId));
    if(tape){
      const field=tape.rows.map(row=>row[0]);
      for(const id of n.mark?.ids||[])if(field.includes(id))runners.add(id);
      if(n.fieldWatch&&field.includes("seram"))runners.add("seram");
    }
    const list=el("details","rj-seek");
    list.append(el("summary","","この子が出る組を探す"));
    for(const id of runners) {
      const act=JourneyLinks.followRunner(id);
      if(!act||act.icon!=="flag")continue;
      const next=el("button","rj-races");
      const face=el("img","");
      face.src="images/dragons/"+id+".png";face.alt="";
      next.type="button";
      next.append(face,el("b","",esc(act.name)),el("small","",esc(act.detail)+" ›"));
      next.onclick=()=>{if(next.isConnected){ JourneyLinks.remember("reading",n.id);act.go(); }};
      list.append(next);
    }
    if(list.children.length>1)button.before(list);
  }
  window.appendReadingJournalSection = function (app) {
    if (!available()) return;
    const saved = notes(), fresh = !(state.player.flags || {}).readingJournalSeen, box = el("section", "rj-notebook");
    box.innerHTML = `<div class="rj-notebook-head"><div><small>レースの記録</small><h3>読みの手帖 ${fresh ? '<span class="rj-new">NEW</span>' : ""}</h3></div><button class="rj-help" aria-label="読みの手帖について">？</button></div>` +
      (saved.length ? `<details class="rj-entries"${state.ui._openReadingJournal ? " open" : ""}><summary>残した一戦を読み返す <small>${saved.length} / 6</small></summary><div class="rj-cards">` + saved.slice().reverse().map(n =>
        `<article class="rj-note">${art(n)}<div class="rj-note-copy"><small>${n.completedRace}戦め · ${esc(n.raceName)}</small><h4>${esc(ReadingJournal.oracleAccount(n) || ReadingJournal.reasonLabel(n.reason) + "で、この子を選んだ。")}</h4><p>${ranks(n)}<br>${n.hit ? "このときの券は的中。" : "このときの券は届かなかった。"}</p>` +
        (n.trace ? `<p class="rj-trace">${n.selections.length>1 ? esc(n.selections.find(pick=>pick.dragonId===n.trace.dragonId)?.name)+"　" : ""}序盤${n.trace.earlyRank}番手 → 中盤${n.trace.midRank}番手<br>${esc(n.trace.section)}${n.trace.stat ? " · " + esc(n.trace.stat) : ""}</p>` : "") +
        (n.fieldWatch ? `<p>${esc(ReadingJournal.fieldWatchLine(n.fieldWatch))}</p>` : "") +
        `<button class="rj-remove" data-remove-note="${esc(n.id)}">この一戦を手帖から外す</button></div></article>`).join("") + '</div></details>' : '<p class="rj-empty">結果画面で、残したい一戦を選べます。<br>外れた読みも、次に比べる手掛かりになる。</p>') +
      (window.pendingReadingPage() ? '<button class="rj-return-result">いまの結果へ戻って、一戦を残す</button>' : "");
    box.querySelector(".rj-help").onclick = help;
    const backToResult = box.querySelector(".rj-return-result");
    if (backToResult) backToResult.onclick = () => window.resumeReadingPage("読みの手帖に戻る",()=>{
      state.ui._openReadingJournal=true;
      renderKiko();
      document.querySelector(".rj-notebook-head")?.scrollIntoView({block:"center"});
    });
    const details = box.querySelector("details");
    if (details) details.addEventListener("toggle", () => { if (details.open && !(state.player.flags || {}).readingJournalSeen) { state.player.flags = state.player.flags || {}; state.player.flags.readingJournalSeen = true; const badge = box.querySelector(".rj-new"); if (badge) badge.remove(); saveGame(); } });
    box.querySelectorAll('[data-remove-note]').forEach(button => {
      const n=saved.find(x=>x.id===button.dataset.removeNote);
      const C=window.ShinganCinema,tape=n&&C?.filmFor(state.player,n);
      if(tape)insertReplay(button,n,null,tape);
      if(n)addRaceLink(button,n,tape);
      button.onclick = () => choosePage([n],null,old=>{
        if(!button.isConnected)return false;
        const previous = notes();
        if(!previous.some(note => note.id === old.id))return false;
        if(!commitPages(ReadingJournal.remove(previous,old.id)))return false;
        const y = window.scrollY;
        state.ui._openReadingJournal = true;
        renderKiko();
        window.scrollTo(0, y);
        return true;
      });
    });
    state.ui._openReadingJournal = false; app.appendChild(box);
  };
  // 賭ける直前の手帖は出走表の中で開く。別画面に遷移して券や金額を消さない。
  window.appendReadingJournalReminder = function (app, race) {
    if (!available()) return;
    const ids = typeof getRaceDragons === "function" ? getRaceDragons(race).map(d => d.id) : [];
    const kept = notes(), n = ReadingJournal.forRace(kept, race, ids);
    if (!n) return;
    function participants(note) {
      const people=note.selections.filter(s=>ids.includes(s.dragonId));
      if(note.mark) {
        const film=window.ShinganCinema?.filmFor(state.player,note);
        for(const id of note.mark.ids){
          if(!ids.includes(id)||!film?.rows.some(r=>r[0]===id)||people.some(s=>s.dragonId===id))continue;
          const d=DRAGONS.find(d=>d.id===id);
          if(d)people.push({dragonId:id,name:raceStudyName(d)});
        }
      }
      return people;
    }
    const same = participants(n);
    const box = el("div", "rj-reminder");
    const names = same.map(s=>s.name).join("・");
    if (names) box.dataset.runner = names;
    const heading = same.length ? names + "が走った日" : "同じ地域で見た一戦";
    box.append(el("b","ff-note-head",esc(heading)));
    function page(note) {
      const a = el("article","rj-history");
      const t = note.trace;
      const selected = t && note.selections.find(pick=>pick.dragonId===t.dragonId);
      const why = ReadingJournal.oracleAccount(note) || ReadingJournal.reasonLabel(note.reason) + "で予想";
      a.append(el("small","", note.completedRace + "戦目　" + esc(note.raceName)));
      a.append(el("p","",esc(why)+"　"+ (note.hit ? "的中" : "はずれ")));
      if (selected) {
        a.append(el("b","rj-split",esc(selected.name) + "　" + t.earlyRank + " → " + t.midRank + " → " + selected.rank + "着"));
        if (t.section) a.append(el("small","",esc(t.section) + (t.stat ? "　" + esc(t.stat) : "")));
        if (note.selections.length>1) a.append(el("small","", ranks(note)));
      } else a.append(el("b","rj-split",ranks(note)));
      if (note.fieldWatch) a.append(el("p","rj-watch-result",esc(ReadingJournal.fieldWatchLine(note.fieldWatch))));
      const tape = window.ShinganCinema?.filmFor(state.player,note);
      const end = el("div","rj-history-actions");
      a.append(end);
      if (tape) insertReplay(end,note,null,tape,"出走表に戻る");
      for (const pick of participants(note)) {
        const find = el("button","rj-find",esc(pick.name)+"の出走欄へ ↓");
        find.onclick = () => {
          const card = document.querySelector('.bet-pick-card[data-id="'+pick.dragonId+'"]');
          if (!card) return;
          card.scrollIntoView({block:"center"});
          card.querySelector(".bp-pick")?.focus({preventScroll:true});
        };
        end.append(find);
      }
      return a;
    }
    box.append(page(n));
    const rest = kept.slice().reverse().filter(old=>old.id!==n.id);
    if (rest.length) {
      const more = el("details","rj-older");
      more.append(el("summary","", "ほかの " + rest.length + " 戦を見る"));
      for (const old of rest) more.append(page(old));
      box.append(more);
    }
    app.appendChild(box);
  };
})();
