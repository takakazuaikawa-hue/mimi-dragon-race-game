// =========================================================================
// ui_scout.js — 竜スカウト「発見＆交渉」UI（poro.js の renderScout を上書き）
// =========================================================================
// 設計：docs/SCOUT_NEGOTIATION_DESIGN.md ／ データ：data_scout.js ／ ロジック：scout_engine.js
//   ロケ段階ハブ（マスク）→ 発見 → ラウンド制の読み合い交渉 → 成立／決裂。
// ★成立の払い出し（collection.scouted/seen＋raiseAffection＋epPush）は既存と同一。
// ★poro.js の後に読み込む＝renderScout を後勝ちで上書き（ui_mall_rpg と同じ流儀）。
// =========================================================================

let _scoutSess = null;     // 進行中の交渉セッション（scout_engine.createScoutSession）
let _scoutMeetD = null;    // 交渉中の竜
let _scoutMeetLoc = null;  // 交渉中のロケ

// ── ハブ：ロケ段階開放＋マスク ───────────────────────────────────────────
// C1解消：読み合いの核ルールの恒常ヘルプ（？ボタン＋初回自動表示・docs/GAME_FLOW_REDESIGN.md）
// ★遊びかたは短く。ここは「困ったときに開く」場所であって、遊ぶ前に読ませる
//   説明書ではない（ユーザー指摘：読んでも大したことがない文章が多く、読む気が失せる）。
//   旧版は7項目・約400字あり、しかも廃止した「交渉術」を説明したままの嘘になっていた。
// ★見た目だけの追加CSS（2026-12-06・絵文字→線のアイコン）。地形は地図ピン、旅費は共通の金貨（giCoin）。
function _scIconCss() {
  if (typeof document === "undefined" || document.getElementById("gi-scout")) return;
  const st = document.createElement("style"); st.id = "gi-scout";
  st.textContent =
    ".sc-loc-ic.sc-pin{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;font-size:15px;" +
      "border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:linear-gradient(135deg,#f6d27a,#c9902f);color:#2a1d08;" +
      "box-shadow:0 2px 6px rgba(0,0,0,.45),inset 0 0 0 1.5px rgba(255,255,255,.35);filter:none}" +
    ".sc-loc-ic.sc-pin .gi{transform:rotate(45deg);width:16px;height:16px;vertical-align:0}" +
    ".sc-loc--locked .sc-loc-ic.sc-pin{background:#3a434a;color:#9aa6ae}" +
    ".sc-loc.has-photo .sc-loc-ic.sc-pin{font-size:15px}" +
    ".sp-ic .gi,.sg-ic .gi{width:24px;height:24px;vertical-align:0;color:#ffe6a8}" +
    ".sp-tag .gi,.sc-sec .gi,.stable-sec .gi,.scout-bar .gi,.sc-cost .gi,.sc-meter-l .gi,.sc-lore-t .gi,.scw-lore .gi,.sc-memo .gi,.sc-discover .gi,.sc-nearwin .gi,.scw-sub .gi{width:1.1em;height:1.1em;margin-right:3px;vertical-align:-.2em}" +
    ".sc-loc-hintb .gi{width:1em;height:1em;margin-right:3px;vertical-align:-.14em}" +
    "#app h2 > .gi.sc-h{width:1em;height:1em;margin-right:6px;vertical-align:-.12em;color:#ffe6a8}" +
    ".mm-ic .gi{vertical-align:-.15em}";
  document.head.appendChild(st);
}
try { if (typeof document !== "undefined") setTimeout(() => _scIconCss(), 0); } catch (e) {}
function showScoutHelp() {
  showInfoPopup("竜と仲よくなる",
    // ★2026-09-24：旧「向いた方を押す／満ちたら踊る」（廃止したダンス方式）の説明が残っていた＝今の「しのびあし」に合わせた
    `<div class="mm-row"><span class="mm-ic">${gi("footprints")}</span><div><b>しのびあしで近づく</b><small>竜に見られないよう、草やぶや岩のかげを伝って近づく。黄色いマスは見られている。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${gi("heart")}</span><div><b>竜のよこで話しかける</b><small>♡のマスに立ったら、話題を3つから選ぶ。好きな話題は竜ごとに決まっている。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${gi("refresh")}</span><div><b>断られても平気</b><small>竜は消えない。何度でも会いにいける。</small></div></div>` +
    `<div class="mm-note">この遊びはレースの着順・オッズ・配当に影響しません。</div>`);
}

// スカウトの場所→崑崙の景色写真（ui_konron_map.js の KM_SCOUT_HINT と同じ対応＝地図で「竜の気配」が出る場所）
const SCOUT_LOC_PHOTO = { grass: "ryusha", jungle: "lumina", cliff: "kibishis", volcano: "bangara", sea: "sena", sky: "dakon" };
function renderScout() {
  if (typeof poroScoutUnlocked === "function" && !poroScoutUnlocked()) {   // Ⓒ 無反応→🔒案内でフィードバック。
    if (typeof poroAppraisalWaiting === "function" && poroAppraisalWaiting()?.left === 0 && typeof renderCollection === "function") {
      renderCollection(); return;
    }
    if (typeof renderHome === "function") renderHome();
    if (typeof showInfoPopup === "function") showInfoPopup("ドラゴンスカウト",
      `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>まだ開いていません</b><small>レースを勝ち進み、相棒と出会うと、新しい竜を探しに行けるようになります。</small></div></div>`);
    return;
  }
  state.ui.screen = "scout";
  _scIconCss();
  const app = beginScreen();
  const h2 = el("h2", null, gi("search", "sc-h") + "竜スカウト <button class=\"info-q\" title=\"読み合いのルール\">？</button>");
  h2.querySelector(".info-q").onclick = () => showScoutHelp();
  app.appendChild(h2);
  h2.querySelector(".info-q").setAttribute("aria-label","竜の近くまで行くには？");
  const arrived = state.ui.newScoutPlace;
  delete state.ui.newScoutPlace;

  const owned = Object.keys(state.player.collection || {}).filter(id => id !== "poro" && state.player.collection[id] && state.player.collection[id].scouted).length;   // スカウトで仲間にした竜だけ（見ただけの竜は数えない）
  app.appendChild(el("div", "scout-bar", `${gi("home")}龍舎の竜：<b>${owned}</b>頭　｜　${giCoin()} <b>${(state.player.coins || 0).toLocaleString("ja-JP")}</b>`));

  if (typeof chapterRead === "function" && chapterRead("5") && typeof stalkReportDepart === "function" && typeof SHINGAN_ROSTER !== "undefined") {
    const missing = SHINGAN_ROSTER.filter(r => r.id !== "poro" && !(state.player.collection[r.id] && state.player.collection[r.id].scouted));
    if (missing.length) {
      const report = el("section", "card c4-route scout-report");
      report.appendChild(el("h3", null, "聖龍レースに呼びたい竜"));
      report.appendChild(el("p", null, "会いたい竜を選ぶと、近くまで送ってもらえる。"));
      const targets = el("div", "scout-report-targets");
      missing.forEach(r => {
        const d = dragonById(r.id); if (!d) return;
        const loc = scoutLocation(scoutDragonHome(d));
        const b = el("button", "scout-report-target");
        const image = el("img"); image.src = "images/dragons/" + d.id + ".png"; image.alt = ""; image.loading = "lazy";
        const label = el("span"); label.appendChild(el("b", null, d.name)); label.appendChild(el("small", null, loc.name + "へ · 旅費は手配済み"));
        b.appendChild(image); b.appendChild(label);
        b.onclick = () => stalkReportDepart(r.id); targets.appendChild(b);
      });
      report.appendChild(targets);
      app.appendChild(report);
    }
  }

  app.appendChild(el("div", "stable-sec", gi("map") + "旅に出る場所をえらぶ"));
  const grid = el("div", "sc-loc-grid");
  // 崑崙の地図「竜の気配」から来たときは、その場所のカードを印つきで目立たせて画面内に寄せる（一度きり）。
  const fromHint = state.ui.scoutFrom || null;
  state.ui.scoutFrom = null;
  let hintCard = null;
  SCOUT_LOCATIONS.forEach(loc => {
    const open = scoutLocationUnlocked(loc.id);
    if (open) {
      const all = dragonsAtLocation(loc.id);
      const col = (state.player && state.player.collection) || {};
      const done = all.filter(d => col[d.id] && col[d.id].scouted).length;
      const allDone = all.length > 0 && done >= all.length;
      const cost = loc.cost || 0;
      const canPay = (state.player.coins || 0) >= cost;
      const card = el("button", "sc-loc" + (allDone ? " sc-loc--done" : (canPay ? "" : " sc-loc--poor")),
        `<span class="sc-loc-ic sc-pin">${_emo2gi(loc.ic, "pin")}</span>` +
        `<span class="sc-loc-bd"><b>${loc.name}</b><i class="sc-loc-tier">${loc.tier}</i>` +
          (allDone ? "" : `<i class="sc-loc-cost">旅費 ${giCoin()}${cost.toLocaleString("ja-JP")}</i>`) + `</span>` +
        `<span class="sc-loc-mood">${loc.mood}</span>` +
        `<span class="sc-loc-cnt">${allDone ? gi("check") + " この場の竜とは みんな仲良し" : `棲む竜 <b>${all.length}</b>頭・出会い <b>${done}</b>`}</span>`);
      card.onclick = () => scoutEnterLocation(loc.id);
      // 場所の景色＝崑崙の地図と同じ写真（旧＝絵文字＋文字だけで、地図の写真カードと比べて仮組みに見えた）
      if (SCOUT_LOC_PHOTO[loc.id]) { card.classList.add("has-photo"); card.style.setProperty("--ph", `url('images/konron/spots/${SCOUT_LOC_PHOTO[loc.id]}.webp')`); }
      if (fromHint === loc.id || arrived === loc.id) {
        card.classList.add("sc-loc--hint");
        card.insertAdjacentHTML("afterbegin", `<span class="sc-loc-hintb">${gi("paw")}${arrived === loc.id ? "新しい旅先" : "気配のした場所"}</span>`);
        hintCard = card;
      }
      grid.appendChild(card);
    } else {
      const card = el("div", "sc-loc sc-loc--locked",
        `<span class="sc-loc-ic sc-pin">${gi("lock")}</span>` +
        `<span class="sc-loc-bd"><b>？？？</b><i class="sc-loc-tier">${loc.tier}</i></span>` +
        `<span class="sc-loc-mood">まだ行けない場所。</span>` +
        `<span class="sc-loc-cnt">${loc.unlockLabel}</span>`);
      grid.appendChild(card);
    }
  });
  app.appendChild(grid);
  if (hintCard) setTimeout(() => { try { hintCard.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} }, 60);

  const actions = el("div", "actions");
  if (fromHint && typeof renderKonronMap === "function") {
    const mapBtn = el("button", "secondary", gi("map") + " 地図へ戻る"); mapBtn.onclick = () => renderKonronMap();
    actions.appendChild(mapBtn);
  }
  const stBtn = el("button", "secondary", gi("home") + " 龍舎へ"); stBtn.onclick = () => { if (typeof renderStable === "function") renderStable(); };
  const back = el("button", null, "ホームへ戻る"); back.onclick = () => renderHome();
  actions.appendChild(stBtn); actions.appendChild(back);
  app.appendChild(actions);
}

// ── 探索「けはい探し」＝遭遇の前の1手（SCOUT_REBORN §A）────────────────
// 「場所をタップ＝即遭遇」の無味乾燥を廃し、“どう探すか”の選択とお供の支度を挟む。
let _scoutGiftMeal = null;   // 持参する手土産（MEALSの1品・入場時に確定）
function scoutEnterLocation(locId) {
  const loc = scoutLocation(locId);
  const pool = unscoutedAtLocation(locId);
  if (!pool.length) {
    showInfoPopup(`${loc.name}`,
      `<div class="mm-row"><span class="mm-ic">${gi("check")}</span><div><b>この場の竜とは、もう みんな仲良くなった。</b><small>別の場所をのぞいてみよう。</small></div></div>`);
    return;
  }
  _scoutMeetLoc = locId; _scoutGiftMeal = null;
  // 🐾 縦切り試作：草むらだけ新ミニゲーム「しのびあし」へ（js/scout_stalk.js）。
  //   他の場所は従来の流れのまま＝試作の評価が済んだら全ロケ置き換えを判断する。
  if (typeof stalkAvailable === "function" && stalkAvailable(locId)) { stalkDepart(locId); return; }
  _scoutRenderProbe();
}
// 支度画面：探し方3択＋手土産。旅費はここでは引かない（出発を選んだ瞬間に精算）。
function _scoutRenderProbe() {
  const locId = _scoutMeetLoc, loc = scoutLocation(locId);
  const probes = (typeof scoutProbes === "function") ? scoutProbes(locId) : [];
  state.ui.screen = "scout";
  const app = beginScreen();
  const bg = _scBgTag(locId, "sc-stage-bg");
  const head = el("div", "sc-probe-hero");
  head.innerHTML =
    bg +
    `<div class="sc-stage-vig"></div>` +
    `<div class="sc-probe-t"><b>${_emo2gi(loc.ic, "pin")} ${loc.name}</b><small>${loc.mood}</small></div>`;
  app.appendChild(head);

  // 手土産＝実食済みメニューから1品（大好物なら特大効果）。持たずに行ってもよい。
  const eaten = (typeof MEALS !== "undefined" && typeof mealEaten === "function")
    ? MEALS.filter(m => !m.quiz && mealEaten(m.id)) : [];
  if (eaten.length) {
    app.appendChild(el("div", "sc-sec", gi("gift") + "手土産をひとつ持っていく？"));
    const row = el("div", "sc-gift-row");
    const mk = (m) => {
      const price = (m && typeof mealPrice === "function") ? mealPrice(m) : 0;
      const on = _scoutGiftMeal && m && _scoutGiftMeal.id === m.id;
      const b = el("button", "sc-gift" + (on ? " on" : ""),
        m ? `<span class="sg-ic">${_emo2gi(m.icon, "meal")}</span><span class="sg-nm">${m.name}</span><small>−${price.toLocaleString("ja-JP")}</small>`
          : `<span class="sg-ic">${gi("close")}</span><span class="sg-nm">持たない</span><small>0</small>`);
      b.onclick = () => { _scoutGiftMeal = (on || !m) ? null : m; _scoutRenderProbe(); };
      return b;
    };
    row.appendChild(mk(null));
    eaten.forEach(m => row.appendChild(mk(m)));
    app.appendChild(row);
  }

  // 探し方3択
  app.appendChild(el("div", "sc-sec", gi("search") + "どうやって探す？"));
  const cost = loc.cost || 0;
  const giftCost = (_scoutGiftMeal && typeof mealPrice === "function") ? mealPrice(_scoutGiftMeal) : 0;
  const total = cost + giftCost;
  const canPay = (state.player.coins || 0) >= total;
  const list = el("div", "sc-probe-list");
  probes.forEach(p => {
    const b = el("button", "sc-probe" + (canPay ? "" : " poor"),
      `<span class="sp-ic">${_emo2gi(p.ic, "search")}</span>` +
      `<span class="sp-bd"><b>${p.name}</b><small>${p.fl}</small></span>` +
      `<span class="sp-tag">${p.wary < 0 ? gi("leaf") + "警戒うすめ" : p.wary > 0 ? gi("zap") + "警戒つよめ" : gi("target") + "素直"}</span>`);
    b.onclick = () => { if (canPay) _scoutDoProbe(p.id); };
    list.appendChild(b);
  });
  app.appendChild(list);
  app.appendChild(el("div", "sc-cost",
    `${giCoin()} 旅費 <b>${cost.toLocaleString("ja-JP")}</b>` +
    (giftCost ? `　＋ 手土産 <b>${giftCost.toLocaleString("ja-JP")}</b>` : "") +
    `　＝ <b>${total.toLocaleString("ja-JP")}</b>　（所持 ${(state.player.coins || 0).toLocaleString("ja-JP")}）` +
    (canPay ? "" : `<span class="sc-poor-note">コインが足りません</span>`)));

  const actions = el("div", "actions");
  const back = el("button", "secondary", "← 場所をえらび直す"); back.onclick = () => renderScout();
  actions.appendChild(back);
  app.appendChild(actions);
}
// 出発＝精算して遭遇へ。probe が「誰に会うか」「どれだけ警戒されるか」を変える。
function _scoutDoProbe(probeId) {
  const locId = _scoutMeetLoc, loc = scoutLocation(locId);
  const pool = unscoutedAtLocation(locId);
  if (!pool.length) { renderScout(); return; }
  const probe = (typeof scoutProbe === "function") ? scoutProbe(locId, probeId) : null;
  const cost = loc.cost || 0;
  const giftCost = (_scoutGiftMeal && typeof mealPrice === "function") ? mealPrice(_scoutGiftMeal) : 0;
  if ((state.player.coins || 0) < cost + giftCost) return;
  state.player.coins -= (cost + giftCost);
  if (typeof updateHeader === "function") updateHeader();
  state.player._scoutTrips = (state.player._scoutTrips || 0) + 1;   // 遠征回数（表示メタ）
  if (typeof saveGame === "function") saveGame();

  const started = (typeof scoutStartWithProbe === "function")
    ? scoutStartWithProbe(pool, locId, probe)
    : { dragon: pool[0], sess: createScoutSession(pool[0].id, locId) };
  _scoutMeetD = started.dragon; _scoutSess = started.sess;
  _scoutSess.gift = _scoutGiftMeal || null;
  // 小発見＝この地に棲む別の竜の名（次に来る動機）
  const found = (typeof scoutProbeFind === "function") ? scoutProbeFind(_scoutSess, pool, _scoutMeetD.id, probe) : null;
  // 📜 断章I「出会いの噂」＝遭遇で解禁（新規なら演出つき・図鑑に永久収集）
  const loreNew = (typeof dragonLoreUnlock === "function") ? dragonLoreUnlock(_scoutMeetD.id, 1) : null;
  _scoutRenderEncounter(true, null,
    { lore: loreNew, loreLv: 1, probe: probe, probeFind: found });
}

// ── 交渉エンカウンター画面（土台再設計）─────────────────────────────────
// 商業の定石＝①相手が主役（ポケモン捕獲：竜のHD-2Dスプライトを舞台中央に）②選択のたび相手が
// 目に見えて反応（ペルソナ交渉：しぐさ吹き出し＋リアクションアニメ）③緊張の可視化（太いデュアル
// ゲージ＋成立/逃走マーカー＋一手ごとのデルタ演出）。数式（scoutResolve）は一切不変＝表示層のみ。
// 舞台背景：①専用絵(images/scoutbg/・Codex納品=CODEX_ORDER_SCOUT_MALL.md §A)
//   ②未納品なら観光写真へ自動フォールバック ③どちらも無ければ静かに消える（404で崩れない）。
const SCOUT_LOC_BG = {
  grass: "images/scoutbg/grass.webp", jungle: "images/scoutbg/jungle.webp", cliff: "images/scoutbg/cliff.webp",
  sky: "images/scoutbg/sky.webp", volcano: "images/scoutbg/volcano.webp", sea: "images/scoutbg/sea.webp"
};
const SCOUT_LOC_BG_FB = {
  grass:   "images/konron/spots/mango_orchard.webp",
  jungle:  "images/konron/spots/susufuka.webp",
  cliff:   "images/konron/spots/kibishis.webp",
  sky:     "images/konron/spots/hoshimi.webp",
  volcano: "images/konron/spots/bangara.webp",
  sea:     "images/konron/spots/sena.webp"
};
function _scBgTag(locId, cls) {
  const a = SCOUT_LOC_BG[locId], b = SCOUT_LOC_BG_FB[locId];
  if (!a && !b) return "";
  return `<img class="${cls}" src="${a || b}" alt="" decoding="async" data-fb="${b || ""}"` +
    ` onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.dataset.fb='';}else{this.remove();}">`;
}
// キー抜き済みHD-2Dスプライトを流し込む（race_canvasのキャッシュ＝_ecSpriteURLを再利用）。
function _scSpriteInto(imgEl, id) {
  try { if (typeof _rcDragonSprite === "function") _rcDragonSprite(id); } catch (e) {}
  let tries = 0;
  const poll = setInterval(() => {
    tries++;
    let u = null;
    try { u = (typeof _ecSpriteURL === "function") ? _ecSpriteURL(id) : null; } catch (e) {}
    if (u && imgEl.isConnected) { imgEl.src = u; imgEl.classList.add("on"); clearInterval(poll); }
    else if (tries > 60 || !imgEl.isConnected) clearInterval(poll);
  }, 50);   // ★120ms→50ms＝焼き上がりから表示までの遅れを縮める（出現カードの絵が遅い対策）
}
function _scoutBar(label, val, max, cls, goalLabel, delta, pulse) {
  const pct = Math.max(0, Math.min(100, Math.round((val / max) * 100)));
  return `<div class="sc-meter ${cls}${pulse ? " sc-meter--pulse" : ""}">` +
    `<span class="sc-meter-l">${label}</span>` +
    `<span class="sc-meter-t"><i style="width:${pct}%"></i><em class="sc-meter-goal">${goalLabel}</em></span>` +
    (delta ? `<span class="sc-meter-delta ${delta > 0 ? "up" : "down"}">${delta > 0 ? "+" + delta : delta}</span>` : "") +
    `</div>`;
}
// 反応の種類→スプライトのリアクション（表示のみ）。
const SCOUT_FX_CLASS = { great: "sc-hit-great", good: "sc-hit-good", soothe: "sc-hit-good", bad: "sc-hit-bad", neutral: "sc-hit-neutral", observe: "sc-hit-neutral" };
function _scoutRenderEncounter(first, lastReaction, fx) {
  const d = _scoutMeetD, sess = _scoutSess, loc = scoutLocation(_scoutMeetLoc);
  if (!d || !sess) { renderScout(); return; }
  state.ui.screen = "scout";
  const app = beginScreen();
  fx = fx || {};

  // ── 舞台：遠征先の景色 × 竜のスプライト × しぐさ吹き出し ──
  const mood = SCOUT_MOODS[sess.mood] || {};
  const bg = _scBgTag(_scoutMeetLoc, "sc-stage-bg");
  const nearWin = sess.trust >= SCOUT_TRUST_GOAL * 0.72;
  // ★距離演出3段（SCOUT_REBORN §B）：警戒が解けるほど竜が“近づいて”見える＝ゲージを絵で語る。
  const dist = sess.wary >= 55 ? " sc-far" : (sess.wary >= 28 ? " sc-mid" : " sc-near");
  const stage = el("div", "sc-stage");
  stage.innerHTML =
    bg +
    `<div class="sc-stage-vig"></div>` +
    `<div class="sc-meet-tag"><b>${d.name}</b><small>${_emo2gi(loc.ic, "pin")} ${loc.name}・気性 ${typeof poroTemperLabel === "function" ? poroTemperLabel(d) : "—"}</small></div>` +
    `<div class="sc-drg-wrap${dist}${first ? " sc-reveal" : ""}${fx.outcome ? " " + (SCOUT_FX_CLASS[fx.outcome] || "") : ""}" style="--dc:${(typeof dragonColor === "function") ? dragonColor(d) : (d.color || "#caa24a")}">` +
      `<img class="sc-drg" alt="">` +
    `</div>` +
    `<div class="sc-bubble">` +
      `<div class="sc-bubble-tx">${sess.gesture}</div>` +
      (sess.revealed
        ? `<div class="sc-bubble-read">${mood.ic || ""} <b>${mood.name || "？"}</b>${(mood.reads || [""])[0] ? "──" + (mood.reads || [""])[0] : ""}</div>`
        : `<div class="sc-bubble-hint">（このしぐさは、何の気持ち……？）</div>`) +
    `</div>`;
  app.appendChild(stage);
  _scSpriteInto(stage.querySelector(".sc-drg"), d.id);
  // 探索の手ごたえ→遭遇の一文（“どう探したか”が物語になる）
  if (first) {
    if (fx.probe) app.appendChild(el("div", "sc-probe-log", `${fx.probe.ic} ${fx.probe.hit}`));
    app.appendChild(el("div", "sc-discover", `${gi("paw")}${loc.mood.replace(/。$/, "")}——<b>${d.name}</b>が、そっと姿を見せた。`));
    if (fx.probeFind) {
      const fd = el("div", "sc-find",
        `${gi("eye")}<b>小発見</b>：この地にはもう一頭、<b>${fx.probeFind.name}</b> が棲んでいるらしい。`);
      // P2-10：見つけた相手をその場で図鑑に確認できる（既知の断章があれば読める）
      if (typeof showDragonDetail === "function") {
        const b = el("button", "sc-find-go", gi("book") + " 図鑑で見る");
        b.onclick = () => showDragonDetail(fx.probeFind.id);
        fd.appendChild(b);
      }
      app.appendChild(fd);
    }
  }

  // ── 緊張のデュアルゲージ（成立/逃走マーカー＋デルタ演出＋大詰めパルス）──
  const meters = el("div", "sc-meters");
  meters.innerHTML =
    _scoutBar(gi("heart") + "信頼", sess.trust, SCOUT_TRUST_GOAL, "sc-trust", "成立", fx.dt, nearWin) +
    _scoutBar(gi("eye") + "警戒", sess.wary, SCOUT_WARY_MAX, "sc-wary", "逃走", fx.dw, false);
  app.appendChild(meters);
  if (nearWin) app.appendChild(el("div", "sc-nearwin", gi("sparkles") + "あと少しで、心が通じそう……！"));

  // 直前の反応（竜の返事）
  if (lastReaction) app.appendChild(el("div", "sc-react", lastReaction));
  // 📓 新しくメモできた瞬間＝上達の手ざわり
  if (fx.memoNew) app.appendChild(el("div", "sc-memo-new",
    `${gi("notebook")}メモした：<b style="color:${SCOUT_CAT_COLOR[fx.memoNew] || "#caa24a"}">${fx.memoNew}</b> の技が、この子には効く。`));

  // 📜 伝承（スカウト体験の核＝竜ごとの読み物が少しずつ解禁され図鑑に集まる）
  //   新規解禁＝金の演出つき／再訪の初手＝既知の断章Iを静かに再掲（読み返せる）。
  const loreT = (typeof dragonLoreTexts === "function") ? dragonLoreTexts(d.id) : null;
  if (fx.lore) {
    const lp = el("div", "sc-lore new");
    lp.innerHTML = `<div class="sc-lore-t">${gi("scroll")}${DRAGON_LORE_TITLES[(fx.loreLv || 1) - 1]}——図鑑に刻まれた</div>` +
      `<div class="sc-lore-tx">${fx.lore}</div>`;
    app.appendChild(lp);
  } else if (first && loreT && typeof dragonLoreLv === "function" && dragonLoreLv(d.id) >= 1) {
    const lp = el("div", "sc-lore");
    lp.innerHTML = `<div class="sc-lore-t">${gi("scroll")}島の噂</div><div class="sc-lore-tx">${loreT[0]}</div>`;
    app.appendChild(lp);
  }

  // ── 遊び本体（話しかけ → ダンス）────────────────────────────────────
  // ★旧「手札から交渉術を選ぶ」は廃止（クイズであってゲームではなかった）。
  //   竜の向きを読んで十字キーで話題を当て、興味が満ちたらダンスへ持ち込む。
  //   ループは scout_game.js が持ち、ここは器を渡すだけ。
  //   1手ごとに画面を描き直さない（描き直すとループが切れて手ざわりが死ぬ）。
  // ★発見の読み物とゲームは画面を分ける。
  //   一緒に出すと、竜と十字キーが1画面に収まらない（実測981px＞910px）。
  //   竜の動きを見て押す遊びなので、両方が見えなければ成立しない。
  //   初回は「発見」を読ませて、ボタンでゲームに入る＝物語としても素直。
  if (first && !sess.started) {
    const go = el("div", "actions");
    const b1 = el("button", "sc-start", gi("comment") + " 話しかけてみる ▶");
    b1.onclick = () => { sess.started = true; _scoutRenderEncounter(false, null, {}); };
    go.appendChild(b1);
    app.appendChild(go);
    const q = el("div", "actions");
    const b2 = el("button", "secondary", "× そっとしておく");
    b2.onclick = () => { if (typeof sgStop === "function") sgStop(); _scoutSess = null; renderScout(); };
    q.appendChild(b2);
    app.appendChild(q);
    return;
  }
  if (typeof sgMountTalk === "function") {
    app.classList.add("sc-playing");   // 遊ぶ間は舞台を詰めて、竜とキーを1画面に収める
    sgMountTalk(app, sess, d,
      (res) => { sess.status = "win"; _scoutWin(res); },
      (res) => { sess.status = "lose"; _scoutLose(res); });
    // 手土産＝1回だけの切り札。話しかけの最中にいつでも切れる。
    if (sess.gift && !sess.usedGift) {
      const exWrap = el("div", "sc-extras");
      const g = el("button", "sc-extra sc-extra--gift", `<span>${gi("gift")}</span> ${sess.gift.name}を差し出す`);
      g.onclick = () => _scoutGive();
      exWrap.appendChild(g);
      app.appendChild(exWrap);
    }
    const actions = el("div", "actions");
    const give = el("button", "secondary", "× 交渉をやめる");
    give.onclick = () => { if (typeof sgStop === "function") sgStop(); _scoutSess = null; renderScout(); };
    actions.appendChild(give);
    app.appendChild(actions);
    return;
  }

  // 手札（旧経路・scout_game.js が読めなかったときの保険）
  const { hand, extras } = scoutHand(sess, 5);
  // ★交渉メモ（学習）＝この竜に前回効いた技カテゴリ。再訪ほど有利になる＝上達の可視化。
  const memo = (typeof scoutMemoGet === "function") ? scoutMemoGet(d.id) : [];
  app.appendChild(el("div", "sc-hand-lbl",
    "交渉術をえらぶ" + (memo.length ? `<span class="sc-memo">${gi("notebook")}メモ：${memo.map(c => `<i style="color:${SCOUT_CAT_COLOR[c] || "#caa24a"}">${c}</i>`).join("・")} が効いた</span>` : "")));
  const handWrap = el("div", "sc-hand");
  hand.forEach(a => {
    const known = memo.indexOf(a.cat) >= 0;
    // カテゴリSVG（Codex納品 images/nav/cat_*.svg）→無ければ従来の絵文字へ自動フォールバック
    const ck = (typeof SCOUT_CAT_ICON !== "undefined") ? SCOUT_CAT_ICON[a.cat] : null;
    const icHtml = ck
      ? `<img class="sc-cat-ic" src="images/nav/cat_${ck}.svg" alt=""` +
        ` onerror="this.replaceWith(document.createTextNode('${a.ic}'))">`
      : a.ic;
    const b = el("button", "sc-app" + (known ? " known" : ""),
      `<span class="sc-app-ic">${icHtml}</span><b>${a.name}</b><small>${a.fl}</small>` +
      (known ? `<i class="sc-app-memo">前回◎</i>` : ""));
    b.style.borderLeftColor = (SCOUT_CAT_COLOR[a.cat] || "#caa24a");
    b.onclick = () => _scoutAct(a.id);
    handWrap.appendChild(b);
  });
  app.appendChild(handWrap);

  const exWrap = el("div", "sc-extras");
  // 🎁 手土産＝持参していれば1回だけ切れる強カード（大好物なら特大）
  if (sess.gift && !sess.usedGift) {
    const g = el("button", "sc-extra sc-extra--gift", `<span>${gi("gift")}</span> ${sess.gift.name}を差し出す`);
    g.onclick = () => _scoutGive();
    exWrap.appendChild(g);
  }
  extras.forEach(a => {
    const dis = (a.special === "soothe" && sess.usedPaho);
    const b = el("button", "sc-extra" + (a.id === "pahopaho" ? " sc-extra--paho" : "") + (a.id === "interpret" ? " sc-extra--poro" : ""),
      `<span>${a.ic}</span> ${a.name}`);
    if (dis) b.disabled = true;
    b.onclick = () => _scoutAct(a.id);
    exWrap.appendChild(b);
  });
  app.appendChild(exWrap);

  const actions = el("div", "actions");
  const give = el("button", "secondary", "× 交渉をやめる"); give.onclick = () => { _scoutSess = null; renderScout(); };
  actions.appendChild(give);
  app.appendChild(actions);
}

// ★ここに《ぱほぱほ》のカットインを入れたが撤去した（2026-08-05）。
//   この _scoutAct を含む旧交渉フロー（_scoutRenderProbe → 37の技）は、
//   しのびあしの全ロケ展開で**到達不能**になっている（scout_stalk.js の stalkAvailable が
//   常に true を返し、その手前で return する）。ここに演出を足しても永久に出ない。
//   ＝この一帯を触るときは、まず「今その画面に行けるのか」を確かめること。

// ── 1手の実行 ────────────────────────────────────────────────────────────
function _scoutAct(approachId) {
  const sess = _scoutSess; if (!sess) return;
  const t0 = sess.trust, w0 = sess.wary;   // デルタ演出用（表示のみ・数式は scoutResolve のまま）
  const res = scoutResolve(sess, approachId);
  if (res.outcome === "spent") { return; }   // ぱほぱほ使用済み
  // 効果音（存在するものだけ・表示専用）
  if (window.Sfx && Sfx.play) {
    if (res.outcome === "great") Sfx.play("legendary");
    else if (res.outcome === "good" || res.outcome === "soothe") Sfx.play("coin");
    else if (res.outcome === "bad") { (Sfx.play("buzz") || Sfx.play("click")); }
    else Sfx.play("click");
  }
  // 📓 交渉メモ＝効いた技のカテゴリを竜ごとに学習（次に会う時の攻略情報）
  let memoNew = null;
  if (res.outcome === "great" || res.outcome === "good") {
    const a = (typeof scoutApproach === "function") ? scoutApproach(approachId) : null;
    if (a && a.cat && typeof scoutMemoAdd === "function" && scoutMemoAdd(_scoutMeetD.id, a.cat)) memoNew = a.cat;
  }
  if (sess.status === "win") { _scoutWin(); return; }
  if (sess.status === "lose") { _scoutLose(); return; }
  // 📜 断章II「島の逸話」＝心を開きかけた瞬間（信頼が成立ラインの半分に到達）に解禁
  const goal = (typeof SCOUT_TRUST_GOAL !== "undefined") ? SCOUT_TRUST_GOAL : 100;
  const lore2 = (sess.trust >= goal * 0.5 && typeof dragonLoreUnlock === "function")
    ? dragonLoreUnlock(_scoutMeetD.id, 2) : null;
  _scoutRenderEncounter(false, res.reactionText,
    { outcome: res.outcome, dt: sess.trust - t0, dw: sess.wary - w0, lore: lore2, loreLv: 2, memoNew: memoNew });
}

// 🎁 手土産を差し出す（1回だけ・大好物なら特大）。scoutGift は既存判定式に非干渉。
function _scoutGive() {
  const sess = _scoutSess; if (!sess || !sess.gift) return;
  const t0 = sess.trust, w0 = sess.wary;
  const fav = (typeof dragonFavFood === "function") ? dragonFavFood(_scoutMeetD) : null;
  const isFav = !!(fav && fav.id === sess.gift.id);
  const res = scoutGift(sess, isFav);
  if (res.outcome === "spent" || res.outcome === "end") return;
  try { if (window.Sfx) Sfx.play(isFav ? "legendary" : "coin"); } catch (e) {}
  // 大好物を当てたら図鑑に記録（龍舎のお世話と同じ台帳）
  if (isFav) { try { const e = poroColEntry(_scoutMeetD.id); if (e && !e.favFound) { e.favFound = true; if (typeof saveGame === "function") saveGame(); } } catch (e2) {} }
  const line = isFav
    ? `${_scoutMeetD.name}の鼻がぴくりと動いた——<b>大好物だ！</b> 目つきが、一気にやわらぐ。`
    : `${_scoutMeetD.name}はおずおずと近づき、${sess.gift.name}のにおいを嗅いだ。`;
  if (sess.status === "win") { _scoutWin(); return; }
  _scoutRenderEncounter(false, line,
    { outcome: res.outcome, dt: sess.trust - t0, dw: sess.wary - w0 });
}

// 🎉 成立の祝祭（SCOUT_REBORN §C）：竜が画面いっぱいに駆け寄り、紙吹雪が舞う。
// 純演出＝1.1秒で自動消滅。スプライトは既存のキー抜きキャッシュを再利用。
function _scoutWinFx(d) {
  try {
    if (typeof el !== "function" || typeof document === "undefined") return;
    const ex = document.getElementById("sc-winfx"); if (ex) ex.remove();
    const ov = el("div", "sc-winfx"); ov.id = "sc-winfx";
    ov.innerHTML = `<div class="scw-burst"></div><img class="scw-drg" alt="">` +
      `<div class="scw-conf">${Array.from({ length: 18 }, (_, i) =>
        `<i style="--i:${i};--x:${(i * 37) % 100}%;--c:${["#ffd76a", "#ff8db0", "#7fe0b0", "#8fc4ff"][i % 4]}"></i>`).join("")}</div>`;
    document.body.appendChild(ov);
    const im = ov.querySelector(".scw-drg");
    if (typeof _scSpriteInto === "function") _scSpriteInto(im, d.id);
    setTimeout(() => { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 1150);
  } catch (e) {}
}

// ── 成立＝心を開く → 既存の払い出し ──────────────────────────────────────
function _scoutCommitFriendship(d, report = false) {
  const e = poroColEntry(d.id);
  const prev = report ? { ...e } : null;
  const isNew = !e.scouted;
  e.scouted = true; e.seen = true;
  // 仲間、好感度、断章をまとめて一度だけ保存。直前の現地写真は維持。
  if (typeof raiseAffection === "function") raiseAffection(d.id, 12, false);
  const lore3 = (typeof dragonLoreUnlock === "function") ? dragonLoreUnlock(d.id, 3, false) : null;
  if (typeof saveGame === "function" && saveGame() === false && report) {
    for (const k of ["scouted", "seen", "affection", "loreLv"]) {
      if (Object.hasOwn(prev,k)) e[k] = prev[k]; else delete e[k];
    }
    return null;
  }
  // Friendships become genuine scouting material for the festival. Contracting
  // a required dragon does not also complete the island's economic rescue.
  // 🎺 新しい竜の当たり音（実ファイル・2026-07-30）。初成立だけ鳴らし、再訪は従来の合成音。
  if (isNew && window.Sfx && Sfx.sting) Sfx.sting("sting-newdragon.mp3");
  else if (window.Sfx && Sfx.play) Sfx.play("legendary");
  return { dragon: d, isNew, loreNew: !!lore3 };
}
function _scoutWin(receipt, returnTo, trip) {
  const committed = receipt && receipt.dragon ? receipt : _scoutCommitFriendship(_scoutMeetD);
  const d = committed.dragon, isNew = committed.isNew;
  _scoutSess = null;
  _scoutWinFx(d);   // 🎉 成立の祝祭（駆け寄り＋紙吹雪）
  // 📜 断章III「伝承の真相」＝成立の報酬。★全文はここで読ませない＝**無言で解禁**し、
  //   「増えた」1行だけ添える（図鑑をのぞく動機づけ／STALK_TALK_DIRECTIVE §2）。
  _scoutWinPop(d, isNew, committed.loreNew, returnTo, trip);
}

// 🤝 成立ポップ（ユーザー決裁＝**絵が主役**・4行以内）。
//   タイトル／大きなスプライト（レア枠リング）／1行のクラス＆気性／断章の1行だけ。
//   ミミの台詞・重複説明・注意書きは載せない（増やさないこと）。
function _scoutWinPop(d, isNew, loreNew, returnTo = renderScout, trip) {
  const tier = (typeof stalkTier === "function") ? stalkTier(_scoutMeetLoc, d.id) : 0;
  const T = (typeof STALK_TIER !== "undefined" && STALK_TIER[tier]) ? STALK_TIER[tier] : { nm: "", cls: "t0" };
  const temper = (typeof stalkTemper === "function" && typeof STALK_TEMPER_JA !== "undefined")
    ? STALK_TEMPER_JA[stalkTemper(d)]
    : ((typeof poroTemperLabel === "function") ? poroTemperLabel(d) : "—");
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop infopop scw-pop " + T.cls);
  const route = trip && window.ScoutTrail?.routes[d.id];
  const site = route && window.IslandMail?.sites?.[d.id];
  if (route) box.classList.add("scw-trip");
  box.innerHTML =
    `<div class="navpop-t"><span>${d.name}と</span> <span style="white-space:nowrap">ともだちに！</span></div>` +
    `<div class="scw-art"><div class="scw-ring"></div><img class="scw-img" alt=""></div>` +   // カードが作れない時の従来表示（下で差し替え）
    (route
      ? `<div class="scw-sub scw-guide">助っ人　<b>${route[0]}</b><small>${route[1]}</small></div>`
      : `<div class="scw-sub">${T.nm ? `${gi("sparkles")}${T.nm}クラス・` : ""}気性 ${temper}</div>`) +
    (loreNew ? `<div class="scw-lore">${gi("scroll")}断章IIIが図鑑に増えた</div>` : "");
  const btns = el("div", "navpop-btns");
  // 📖 図鑑は**上に重ねて**開く（閉じれば成立ポップに戻る＝八竜集結の結線を壊さない）。
  const colBtn = el("button", "secondary scw-col", gi("book") + " 図鑑で見る");
  colBtn.onclick = () => { if (typeof showDragonDetail === "function") showDragonDetail(d.id,{afterScout:close}); };
  const withPlace=returnTo?.place;
  const ok = el("button", "navpop-go", trip && withPlace && withPlace.length<=4 ? "一緒に"+withPlace+"へ" : trip ? "一緒に戻る" : "スカウトへ");
  const close = (detour) => {
    if (!ov.isConnected) return;
    ov.remove();
    // 図鑑から屋台へ行く時も、まず一緒に帰る。通常スカウトの集結と取材の記録を飛ばさない。
    const owner=state.player;
    const resume=typeof detour!=="function"?returnTo:async()=>{
      await returnTo();
      if(state.player===owner)detour();
    };
    if (!_maybeEightAssembly(isNew, resume)) resume();
  };
  ok.onclick = () => close();
  btns.appendChild(colBtn); btns.appendChild(ok);
  box.appendChild(btns);
  ov.appendChild(box);
  ov.onclick = (ev) => { if (ev.target === ov) close(); };
  document.body.appendChild(ov);
  // 🃏 竜V2：仲間になった竜のカードが裏→表にめくれる（レア度で光る）。紙吹雪（1.1秒）が終わってからめくる。
  if (typeof tcgFlipReveal === "function") {
    try {
      // 取材の一枚は自分が青いマスに立ったときだけ。図鑑のカードは従来どおり。
      const photo = site && trip.glimpse && window.ShinganAlbum?.lookout(d.id);
      const field = site && {
        photo, place: site.name,
        buddy: trip.aided ? commentaryName(trip.aided) : "",
        caption: photo && STALK_REPLIES[d.id]?.[1]
      };
      box.querySelector(".scw-art").replaceWith(tcgFlipReveal(d, 1.05, field));
      return;
    } catch (e) {}
  }
  if (typeof _scSpriteInto === "function") _scSpriteInto(box.querySelector(".scw-img"), d.id);
}

// ── G1: 八竜集結（8頭目成立の夜・1回だけ）───────────────────────────────
// 表示専用のVN。終章中なら決意、終章前なら予告のトーン（NARRATIVE_DESIGN §6-2）。
function _maybeEightAssembly(isNew, returnTo = renderScout) {
  try {
    if (!isNew) return false;
    if (!(typeof scoutedRoster === "function" && scoutedRoster().length >= 8)) return false;
    if (typeof getStoryFlag === "function" && getStoryFlag("eightDragonsAssembled")) return false;
    if (!(window.Dialogue && Dialogue.play)) return false;
    if (typeof setStoryFlag === "function") setStoryFlag("eightDragonsAssembled", true);
    const inEp = (typeof epilogueOn === "function") && epilogueOn();
    const hasPoro = (typeof poroFound === "function") && poroFound();
    const script = [
      { s: "narrator", t: "龍舎に、八つ目の寝床が埋まった。……その夜。だれに呼ばれたわけでもなく、竜たちが庭に集まってくる。", bg: "images/bg/stable.webp" }
    ];
    if (hasPoro) script.push(["narrator", "輪のまんなかで、ポロがうれしそうにころんと転がった。——ここが真ん中だと言わんばかりに。"]);
    script.push(
      ["mimi", "わ、わ。みんな、どうしたの……？", "happy"],
      ["narrator", "八対の目が、まっすぐミミを見ている。強いからじゃない。速いからでもない。——好きで選んだ、八頭。"],
      ["mimi", "……うん。覚えてるよ。ひとりずつ、心が通じた日のこと。", "default"]
    );
    if (inEp) script.push(["mimi", "淘汰なんかに、この島は渡さない。{w:400}……その時が来たら、いっしょに走ろうね。", "default"]);
    else script.push(["mimi", "なんだろう。……この子たちとなら、どんな“最後”が来ても、だいじょうぶな気がする。", "smile"]);
    script.push(["narrator", "八竜、そろい踏み。——この夜のことを、島はのちに「集結」と呼ぶ。"]);
    Dialogue.play(script, { force: true }).then(() => returnTo());
    return true;
  } catch (err) { return false; }
}

// ── 決裂＝逃走（再挑戦可） ────────────────────────────────────────────────
// ── 決裂＝逃走（再挑戦可）。★挫折を“攻略情報”に変える（SCOUT_REBORN §B）──
function _scoutLose() {
  const d = _scoutMeetD, sess = _scoutSess;
  // 最後まで読めなかった心情を開示＝「今日は何の気分だったのか」が分かって次に活きる
  const m = (sess && SCOUT_MOODS[sess.mood]) || null;
  const memo = (typeof scoutMemoGet === "function") ? scoutMemoGet(d.id) : [];
  _scoutSess = null;
  showInfoPopup(`${d.name} は去っていった……`,
    `<div class="mm-row"><span class="mm-ic">${gi("wind")}</span><div><b>警戒を解けなかった。</b><small>竜は逃げただけ。何度でも会いにいける（失うのは旅費だけ）。</small></div></div>` +
    (m ? `<div class="sc-lose-read"><b>${m.ic || "🐲"} 今日は「${m.name}」の気分だったらしい。</b>` +
         `<span>${(m.reads || [""])[0] || ""}</span></div>` : "") +
    (memo.length
      ? `<div class="mm-row"><span class="mm-ic">${gi("notebook")}</span><div><b>メモに残った</b><small>この子には <u>${memo.join("・")}</u> の技が効いた。次はそこから。</small></div></div>`
      : `<div class="mm-row"><span class="mm-ic">${gi("lightbulb")}</span><div><b>次の一手</b><small>迷ったら「👀観察」で気持ちを確かめてから動くのも手。</small></div></div>`),
    () => renderScout());
}
