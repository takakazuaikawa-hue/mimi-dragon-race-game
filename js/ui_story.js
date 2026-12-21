// =============================================================================
// ui_story.js — 物語・相談の画面（CODEMAP §6・分割第3弾）。
// =============================================================================
// ★2026-07-18 コンセプト一新：「異世界新聞・聖龍日報」→ 密着ドキュメンタリー『ミミ、爆走中。』
//   リサーチ（推し活プラットフォームWeverse/bubble・Netflixの話数閲覧・FUDGE系WEBマガジン）より、
//   若い読者が熱心に読む3要素＝①推しとの距離の近さ ②大サムネ＋EP番号の「次を見たくなる」導線
//   ③余白と太い短い見出し。ホーム＝TikTok配信と同じ世界（ミミは配信者）なので、物語＝
//   「彼女の公式密着ドキュメンタリー」が最も自然。章＝EPISODE・小イベント＝OFF SHOT・
//   相談役＝MENTORS（証言者）。記事体の本文は「取材ノート＋証言」としてそのまま活きる。
//   renderStory / renderStoryChapter / renderConsult / showStoryEvent。クラス名（.news-*）は
//   互換のため維持（スキンはstyle.cssで全面刷新）。参照（STORY_CHAPTERS/STORY_CAST/Dialogue/DLG/
//   getStoryFlag/epilogueStart/playShinganCutin/photoOr/showStoryArt/chapterDisplayTitle/
//   storyUnlockAt/castUnlockAt/fmtCoins 等）は不変。
//   ★完全に表示専用＝着順・オッズ・配当・経済に非干渉（[[race-math-immutable]]）。
// =============================================================================

// シリーズヒーロー（旧・新聞題字）。leftMeta/rightMeta＝ロゴ下のメタ情報チップ2つ。
function _newsMast(leftMeta, rightMeta) {
  const m = el("div", "news-mast");
  m.innerHTML =
    `<div class="news-mast-top"><span>MIMI&nbsp;OFFICIAL</span><span class="live-dot"></span><span>DOCUMENTARY&nbsp;SERIES</span></div>` +
    `<div class="news-title">ミミ、爆走中<span class="ttl-dot">。</span></div>` +
    `<div class="news-sub">RUN,&nbsp;BUNNY,&nbsp;RUN</div>` +
    `<div class="news-mast-rule">${leftMeta ? `<span>${leftMeta}</span>` : ""}${rightMeta ? `<span>${rightMeta}</span>` : ""}</div>`;
  return m;
}
// 見出し罫（rubric）。labelHTML はHTML可（件数バッジ等）。
function _newsRubric(labelHTML) { return el("div", "news-rubric", labelHTML); }

// ★門番の薄いラッパ（正本は data_assets.js の advisorMet/castNameSafe/castSymbolSafe/castColorSafe/castStrangerSeen）。
//   読み込み順の事故で未定義でも落とさず「伏せる側」へ倒す＝fail-closed（ネタバレは取り消せない・非表示は無害）。
function _csMet(k)      { return (typeof advisorMet === "function") ? !!advisorMet(k) : false; }
function _csName(k)     { return (typeof castNameSafe === "function") ? castNameSafe(k) : "？？？"; }
function _csSym(k)      { return (typeof castSymbolSafe === "function") ? castSymbolSafe(k) : "❓"; }
function _csColor(k)    { return (typeof castColorSafe === "function") ? castColorSafe(k) : "#8a8175"; }
function _csStranger()  { return (typeof castStrangerSeen === "function") ? !!castStrangerSeen() : false; }

// ★絵文字→線のアイコン（2026-12-06・安っぽさ監査 docs/CHEAP_DESIGN_AUDIT_20261206.md）。
//   データ側（STORY_CAST.symbol・小話の ic・料理の icon 等）は絵文字のまま、描く所だけ js/ui_icons.js の gi() に置き換える。
//   対応の無い絵文字は fb（既定 "sparkles"）。紀行・SNS・スカウト・ポロ・ごはん（ui_kiko/kiko_serial/ui_sns/sns/ui_scout/poro/meals）からも呼ぶ。
const _EMO_GI = {
  "🐲":"dragon","🐉":"dragon","📊":"chart","📈":"chart","🏠":"home","🏡":"home","🏘":"users","🎤":"megaphone","🎙":"megaphone","📣":"megaphone",
  "☄":"star","⭐":"star","🌌":"moon","🌙":"moon","❓":"help","❔":"help","🔒":"lock","🔓":"unlock","🍜":"soup","🍙":"meal","🍢":"food","🍽":"meal","🍖":"food","🥢":"meal",
  "🍶":"droplet","💧":"droplet","♨":"bath","🌅":"sunrise","🌧":"umbrella","🌳":"trees","🌲":"trees","🎉":"party","🎫":"ticket","📷":"camera","📸":"camera",
  "🏃":"race","🗼":"landmark","🏆":"trophy","🏅":"medal","✨":"sparkles","🎁":"gift","🏝":"map","🗺":"map","🧭":"compass","📖":"book","📜":"scroll","📄":"scroll","📰":"scroll",
  "✍":"notebook","💬":"comment","📱":"phone","🎬":"film","✉":"mail","💌":"mail","🔍":"search","📌":"pin","📍":"pin","💥":"zap","⚡":"zap","🔥":"flame",
  "🌸":"leaf","🍃":"leaf","🌿":"leaf","🌱":"sprout","🌾":"sprout","❤":"heart","🤍":"heart","💗":"heart","💕":"heart","🥹":"heart","🔖":"bookmark","✈":"send",
  "🐰":"user","👤":"user","🌋":"mountain","🪨":"mountain","⛰":"mountain","🌊":"waves","☁":"fog","🌫":"fog","🐾":"paw","👣":"footprints","⏱":"clock","⏰":"clock",
  "🎯":"target","🏟":"flag","🏁":"flag","👀":"eye","🔮":"eye","✅":"check","🙏":"hand","🫳":"hand","👋":"hand","🐟":"fish","🛏":"bed","👗":"shirt","⚠":"alert",
  "🛒":"cart","🧳":"luggage","🎒":"bag","☀":"sun","🌤":"sun","💰":"wallet","🐣":"sprout","🔔":"bell","🆕":"bell","🎵":"music","🛍":"bag","🏪":"store","⛺":"tent",
  "👑":"crown","💎":"gem","🧒":"user","🧵":"shirt","🏺":"droplet","🍚":"meal","🍛":"meal","🍡":"food","🥟":"food","🍵":"soup","🍲":"soup","🍱":"meal","🦐":"fish","🦑":"fish","🥩":"food"
};
function _emo2gi(e, fb, cls) {
  if (typeof gi !== "function") return e || "";
  const k = String(e || "").replace(/\uFE0F/g, "").trim();
  return gi(_EMO_GI[k] || fb || "sparkles", cls);
}
// 顧問の章印（番組の印章）。記号は門番 castSymbolSafe の結果から引く＝未登場は「？」、伏線段階のお姉さんは月（正体の☄は出さない）。
function _csSeal(k) {
  const s = _csSym(k);
  return `<span class="st-seal">${_emo2gi(s, "help")}</span>`;
}
// 伏せ字の黒帯（■の並びの代わり）。w＝帯の長さ（字数）。
function _stRedact(w) { return `<span class="news-censor st-redact" style="--rw:${w || 4}em" aria-label="伏せ字"></span>`; }
// 未公開回の封印（フィルムの背面＋鍵）。
function _stFilmSeal() { return `<span class="sym st-film"><span class="st-film-lock">${_emo2gi("🔒")}</span><span class="st-film-t">SEALED</span></span>`; }
try { if (typeof document !== "undefined" && document.head) setTimeout(() => _stInjectCss(), 0); } catch (e) {}
function _stInjectCss() {
  if (document.getElementById("gi-story")) return;
  const st = document.createElement("style"); st.id = "gi-story";
  st.textContent =
    ".st-seal{display:inline-flex;align-items:center;justify-content:center;width:1.9em;height:1.9em;border-radius:50%;" +
      "color:var(--na,#c8ccd4);border:2px solid currentColor;box-shadow:inset 0 0 0 3px rgba(0,0,0,.35),0 0 0 3px rgba(255,255,255,.06);background:rgba(0,0,0,.25)}" +
    ".st-seal .gi{width:1em;height:1em;vertical-align:0}" +
    ".news-art:not(.news-art-consult) .news-photo-s .sym .st-seal{font-size:34px}" +
    ".news-art-consult .news-photo-s .sym .st-seal{font-size:19px}" +
    ".st-film{flex-direction:column;gap:6px;color:#9aa1ad;background:" +
      "repeating-linear-gradient(90deg,transparent 0 10px,rgba(255,255,255,.07) 10px 18px) top/100% 9px no-repeat," +
      "repeating-linear-gradient(90deg,transparent 0 10px,rgba(255,255,255,.07) 10px 18px) bottom/100% 9px no-repeat," +
      "repeating-linear-gradient(135deg,rgba(255,255,255,.025) 0 6px,transparent 6px 12px)}" +
    ".news-art:not(.news-art-consult) .news-photo-s .sym.st-film{justify-content:flex-start;align-items:flex-end;padding:16px 18px 0 0;opacity:.9;color:#b9c0cb}" +
    ".st-film-lock{display:inline-flex;align-items:center;justify-content:center;width:1.5em;height:1.5em;border-radius:50%;border:1.5px solid rgba(255,255,255,.25)}" +
    ".st-film-lock .gi{width:.62em;height:.62em;vertical-align:0}" +
    ".st-film-t{font-size:9px;font-weight:900;letter-spacing:.32em;opacity:.8}" +
    ".news-art-consult .st-film-lock{font-size:30px}.news-art-consult .st-film-t{display:none}" +
    ".st-redact{display:inline-block;width:var(--rw,4em);max-width:100%;height:.78em;vertical-align:-.04em;border-radius:2px;" +
      "background:repeating-linear-gradient(135deg,#3a3f48 0 5px,#2c3038 5px 10px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}" +
    ".news-btn .gi,.news-done-t .gi{margin-right:4px}" +
    ".news-brief-ic .gi{color:var(--naccent,#ff5c7a)}" +
    ".news-clip-ic .gi{width:1em;height:1em;color:var(--naccent,#ff5c7a)}" +
    ".news-art-go .gi{width:15px;height:15px;vertical-align:0;fill:currentColor}" +
    ".news-irrev .gi{margin-right:3px}" +
    ".mm-ic .gi{vertical-align:-.15em}";
  document.head.appendChild(st);
}

function renderStory() {
  state.ui.screen = "story";
  _stInjectCss();
  recomputeAssets(state);
  const total = assetsPeak(state);   // 公開条件の進捗＝解放判定と同じ到達最高で見せる（バーとロックがズレない）
  const app = beginScreen();

  const news = el("div", "news");
  const completed = state.player.completedRaces || 0;
  const unlockedCount = STORY_CHAPTERS.filter(ch => (typeof chapterAvailable === "function") ? chapterAvailable(ch.id) : (total >= storyUnlockAt(ch.id))).length;

  // シリーズヒーロー
  news.appendChild(_newsMast(`ここまで ${completed} 戦`, `EP ${unlockedCount}／${STORY_CHAPTERS.length} 公開中`));

  // シノプシス（あらすじ）
  const lead = el("div", "news-lead");
  lead.innerHTML =
    `身ひとつで島に流れ着いたバニー娘が、竜レースで人生を取り返すまで。` +
    `本人も知らなかった舞台裏を、<b>5人の証言</b>と未公開映像で追う。島で重ねた出会いと体験が、次の物語につながる。`;
  news.appendChild(lead);
  if (window.FirstFlight) {
    news.appendChild(FirstFlight.replayButton(state.player));
    const first = FirstFlight.filmButton(state.player, "物語へ戻る");
    if (first) news.appendChild(first);
  }
  const path = typeof chapterDestination === "function" ? chapterDestination() : null;

  // EPISODES（章一覧）＝話数カード
  news.appendChild(_newsRubric(`EPISODES <span class="news-rub-n">本編・全${STORY_CHAPTERS.length}話</span>`));
  const arts = el("div", "news-arts");
  STORY_CHAPTERS.forEach((ch, _ci) => {
    // ★「解禁（＝読める）」と「登場（＝読んだ）」は別物。ここを混同していたのが本丸の穴。
    //   新規スタートの総資産は 1000+村2000＝3000＝第2話のしきい値ちょうど。旧コードは unlocked だけで
    //   カードを開いていたため、1行も読まないうちに chapterDisplayTitle（＝STORY_CAST.name の本名）で
    //   「ミズ・アオラ」、肩書「エコノミスト」、顔写真、テーマ色が一面に出ていた（第5話も総資産1億で
    //   「セレスティア・ブラックメテオ／世界の天井／神眼」が未読のまま露出＝R3違反）。
    //   未読の記事は「読める」ことだけ伝え、寄稿者の名・顔・記号・肩書・章題（章題にも名が入る）は伏せる。
    const unlocked = (typeof chapterAvailable === "function") ? chapterAvailable(ch.id) : (total >= storyUnlockAt(ch.id));   // 「読める」か（前章既読＋実績・正本）
    const route = !unlocked && path?.id === ch.id ? path : null;
    const met = _csMet(ch.cast);                      // 出会ったか（しきい値 AND その章を読んだ・R1）
    const cast = STORY_CAST[ch.cast];
    const art = el("button", "news-art" + (route ? " ff-next-story" : unlocked ? "" : " locked"));
    art.disabled = !unlocked && !route;
    // テーマ色も門番経由（未登場は無彩色）。解禁済みでも未読なら寄稿者はまだ他人＝色でも正体を出さない。
    if (cast) art.style.setProperty("--na", _csColor(ch.cast));
    const photo = !unlocked
      ? `<span class="news-photo-s locked">${_stFilmSeal()}</span>`
      : met
        ? `<span class="news-photo-s">${photoOr(storyArtPath(ch.id, "thumbnail"), `<span class="sym">${cast ? _csSeal(ch.cast) : `<span class="st-seal">${_emo2gi("🎬")}</span>`}</span>`)}</span>`
        // 未読＝顔写真を出さない。記号は門番経由（？／セレスティアの伏線段階だけ月）。
        : `<span class="news-photo-s"><span class="sym">${cast ? _csSeal(ch.cast) : `<span class="st-seal">${_emo2gi("🎬")}</span>`}</span></span>`;
    // EP番号＝カードの主役（Netflix式の話数導線）。EDはFINAL。
    const epNo = ch.id === "ED" ? "FINAL" : `EP.${String(_ci + 1).padStart(2, "0")}`;
    const kicker = route ? `${epNo} ─ 次の出会いへ` : !unlocked ? `${epNo} ─ COMING SOON`
      : met ? `${epNo} ─ ${cast ? cast.tag : (ch.id === "ED" ? "最終回" : "特報")}`
      : `${epNo} <span class="news-stamp">NEW</span>`;
    const head = route ? route.label : !unlocked ? _stRedact(6)
      : met ? chapterDisplayTitle(ch)
      // 未視聴の見出しは「第N話」だけ（ED は元から名を含まない）。固有名を出さずに予告する（R7）。
      : (ch.id === "ED" ? "エンディング" : `第${ch.id}話　${_stRedact(4)}`);
    const lead2 = route ? (route.home === route.label ? "ここから向かう" : route.home) : !unlocked
      ? `公開条件 ／ ${(typeof chapterUnlockHint === "function" && chapterUnlockHint(ch.id)) || ("総資産 " + fmtCoins(storyUnlockAt(ch.id)) + " で公開")}`
      : met ? (ch.id === "ED" ? "次なる物語へ——最終話。" : ch.title)
      : "未視聴 ／ タップで再生";
    // ★F7（2026-08-01・章デザイン監査）：開いた瞬間に取り消せない状態遷移が走る章がある
    //   （第5話＝epilogueStart で終章が起動する／導入VNは二度と再生されない）。
    //   再生前に知らせる手段が無かったので、解禁済みかつ未読の時だけ1行添える。
    //   ★固有名は出さない（R7＝未読の章の登場人物・章題を伏せる規則）。
    let irrev = "";
    try {
      const _cm = (typeof chapterMeta === "function") ? chapterMeta(ch.id) : null;
      const _read = (typeof chapterRead === "function") ? chapterRead(ch.id) : false;
      if (unlocked && !_read && _cm && _cm.irreversible && _cm.irreversible.length) {
        irrev = `<span class="news-irrev">${_emo2gi("⚠")}再生すると物語が次の段階へ進みます（戻せません）</span>`;
      }
    } catch (e) {}
    art.innerHTML = photo +
      `<span class="news-art-tx"><span class="news-kicker">${kicker}</span>` +
        `<span class="news-head">${head}</span><span class="news-lead2">${lead2}</span>${irrev}</span>` +
      (route ? '<span class="news-art-go">›</span>' : unlocked ? `<span class="news-art-go">${gi("play")}</span>` : `<span class="news-art-seal">${gi("lock")}</span>`);
    if (unlocked) art.onclick = () => renderStoryChapter(ch.id);
    else if (route) art.onclick = route.go;
    arts.appendChild(art);
  });
  news.appendChild(arts);

  // ★特別號＝クリア後の送り出し（B3解消・docs/GAME_FLOW_REDESIGN.md §3）。ED到達後のみ掲載。
  //   物語の側から「次はこれで遊べる」を記事として案内する（表示専用・goto導線のみ）。
  // edFlagの実体は state.player.epilogue（epilogue_engine.js epData()）＝ state.epilogue ではない
  // （誤パス参照だと実EDで特別號が出ない＝QAで自分が偽パスを作って自己合格していた反省込み）。
  const _edReached = (typeof epData === "function") ? !!epData().edFlag
    : !!(state.player && state.player.epilogue && state.player.epilogue.edFlag);
  if (typeof STORY_EXTRA_ISSUE !== "undefined" && _edReached) {
    news.appendChild(_newsRubric(`SPECIAL <span class="news-rub-n">クリア後の島</span>`));
    const ex = el("div", "news-lead");
    ex.textContent = STORY_EXTRA_ISSUE.lead;
    news.appendChild(ex);
    const exArts = el("div", "news-arts");
    STORY_EXTRA_ISSUE.articles.forEach(a => {
      const art = el("button", "news-art");
      art.innerHTML =
        `<span class="news-photo-s"><span class="sym"><span class="st-seal">${_emo2gi(a.icon)}</span></span></span>` +
        `<span class="news-art-tx"><span class="news-kicker">AFTER STORY</span>` +
          `<span class="news-head">${a.title}</span><span class="news-lead2">${a.body}</span></span>` +
        `<span class="news-art-go">▸</span>`;
      art.onclick = () => { if (typeof goto === "function") goto(a.go); };
      exArts.appendChild(art);
    });
    news.appendChild(exArts);
    news.appendChild(el("div", "news-quote", STORY_EXTRA_ISSUE.quote));
  }

  // 號外コラム（小イベント＝短い挿話・進行で解放・再読可）。js/data_story_events.js
  if (typeof storyEvents === "function") {
    const evs = storyEvents();
    const st = (typeof storyEventsStats === "function") ? storyEventsStats() : { got: evs.length, total: evs.length, unread: 0 };
    news.appendChild(_newsRubric(`OFF SHOT <span class="news-rub-n">こぼれ話 ${st.got}／${st.total}${st.unread ? `・NEW ${st.unread}` : ""}</span>`));
    if (!evs.length) {
      news.appendChild(el("div", "news-empty", "——撮れ高はこれから。物語が進むと、カメラに映らなかった小さな話が届く。"));
    } else {
      const briefs = el("div", "news-briefs");
      evs.forEach(e => {
        const read = (typeof storyEventRead === "function") ? storyEventRead(e.id) : true;
        const b = el("button", "news-brief" + (read ? "" : " unread"));
        b.innerHTML =
          `<span class="news-brief-h">${read ? "" : `<span class="news-stamp">NEW</span>`}<span class="news-brief-ic">${_emo2gi(e.ic, "scroll")}</span>${e.title}</span>` +
          (e.who ? `<span class="news-brief-b">── ${e.who}</span>` : "");
        b.onclick = () => showStoryEvent(e);
        briefs.appendChild(b);
      });
      news.appendChild(briefs);
    }
  }

  // フッター（操作ボタン）
  const foot = el("div", "news-foot");
  const btns = el("div", "news-btns");
  const consultBtn = el("button", "news-btn", gi("users") + "MENTORS ─ 証言者たち"); consultBtn.onclick = () => renderConsult();
  btns.appendChild(consultBtn);
  if (state.ui && state.ui.debug && typeof Dialogue !== "undefined") {
    const demoBtn = el("button", "news-btn", "▶ 立ち絵デモ"); demoBtn.onclick = () => Dialogue.demo();
    btns.appendChild(demoBtn);
  }
  const back = el("button", "news-btn prim", gi("home") + "ホームへ"); back.onclick = () => renderHome();
  btns.appendChild(back);
  foot.appendChild(btns);
  news.appendChild(foot);

  app.appendChild(news);
}

// 小イベントを読む（再読可・開封で既読・閉じたら物語画面を再描画して速報バッジ更新）。號外の切り抜き風。
function showStoryEvent(e) {
  if (typeof readStoryEvent === "function") readStoryEvent(e.id);
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop news-clip");
  const close = () => { ov.remove(); if (state.ui.screen === "story" && typeof renderStory === "function") renderStory(); };
  box.innerHTML =
    `<div class="news-clip-mast"><span>OFF&nbsp;SHOT</span><span>ミミ、爆走中。</span><span>こぼれ話</span></div>` +
    `<img class="news-clip-art" src="images/story/events/${e.id}.webp?v=1" alt="" decoding="async" onerror="this.remove()">` +   // ★2026-12-11 こぼれ話の挿絵（無い話は出さない）
    `<div class="news-clip-ic">${_emo2gi(e.ic, "scroll")}</div>` +
    `<div class="news-clip-head">${e.title}</div>` +
    (e.who ? `<div class="news-clip-by">── ${e.who}</div>` : "") +
    `<div class="news-clip-body">${String(e.body || "").replace(/[<>&]/g, m => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[m])).replace(/\n/g, "<br>")}</div>`;
  const btns = el("div", "news-btns");
  const ok = el("button", "news-btn prim", "とじる"); ok.onclick = () => close();
  btns.appendChild(ok); box.appendChild(btns);
  ov.appendChild(box); ov.onclick = (ev) => { if (ev.target === ov) close(); };
  document.body.appendChild(ov);
  if (window.Sfx) Sfx.play("tick");
}

function _storyEconomyButton() {
  const button = el("button", "news-btn prim news-done-go", gi("wallet") + (typeof ShinganFinale !== "undefined" && !getStoryFlag("gameCleared") ? ShinganFinale.label(state.player) : "島の収支と次の手を確かめる") + " ▶");
  button.onclick = () => getStoryFlag("gameCleared") ? renderEconomy() : renderShinganRace();
  return button;
}

// 専用画面：1話を読む（新聞の特集一面＝大見出し＋寄稿者＋ハーフトーン写真＋本文）
// 読み終えた直後の一枚（上の renderStoryChapter）。行き先は、その話で会った人が授けるものに合わせる。
//   レースに進む話は、すっからかん・空腹なら先に立て直す。終章の帳簿はいつでも確認できる。
function _storyDoneBox(ch, cast) {
  const box = el("div", "news-done");
  const _ep = (ch.id === "ED") ? "最終話" : ("第" + ch.id + "話");
  box.appendChild(el("div", "news-done-t", gi("check") + _ep + "を、読み終えた"));
  if (ch.id === "ED") return box;
  const path = typeof chapterDestination === "function" ? chapterDestination() : null;
  if (path && ch.id !== "5") {
    const next = el("button", "news-btn prim news-done-go", path.label + "　›");
    next.onclick = path.go; box.appendChild(next);
    return box;
  }
  if (ch.id === "5" && typeof renderEconomy === "function") {
    box.appendChild(_storyEconomyButton());
    return box;
  }
  const broke = (typeof playerBroke === "function") && playerBroke();
  const hungry = (typeof hungryNeedsMeal === "function") && hungryNeedsMeal();
  let label, go;
  if (broke) { label = gi("home") + "ホームで立て直す ▶"; go = () => renderHome(); }
  else if (hungry) { label = gi("meal") + "ごはんを食べて、レースへ ▶"; go = () => renderMeals(); }
  else if (ch.cast === "sumika" && typeof renderLifeTree === "function") { label = gi("home") + "スミカの宿題（くらし）を見にいく ▶"; go = () => renderLifeTree(); }
  else if (ch.cast === "makura" && typeof renderCollection === "function" && (typeof dexUnlocked !== "function" || dexUnlocked())) { label = gi("book") + "推し竜の記録（図鑑）を開く ▶"; go = () => renderCollection(); }
  else if (ch.cast === "mizu") { label = gi("chart") + "市場を見る目で、次の出走表へ ▶"; go = () => renderRaceSelect(); }
  else if (ch.cast === "sake") { label = gi("eye") + "竜を見る目で、次の出走表へ ▶"; go = () => renderRaceSelect(); }
  else { label = gi("race") + "次のレースへ ▶"; go = () => renderRaceSelect(); }
  const b = el("button", "news-btn prim news-done-go", label);
  b.onclick = go;
  box.appendChild(b);
  return box;
}

function storyEncounterOptions(ch, replay = false) {
  const places = { "1": "レース場の門前", "2": "夜市の出走表", "3": "村の行政窓口", "4": "場外の配信席", "5": "祠の前の観客席" };
  // 選んだ竜はこの一回の出会いで保持する。再読時は本編の記録に触れない。
  const options = places[ch.id] ? {
    encounter: { episode: "EPISODE " + String(ch.id).padStart(2, "0") + " / 出会い", place: places[ch.id] },
    fifth: ch.id === "5", preloadBackgrounds: ch.id === "5"
  } : {};
  if (ch.id === "4" && window.MakuraSignal) MakuraSignal.attach(options,state.player,replay);
  if (ch.id === "5" && window.ShinganFinale) options.interlude = async action => {
    if (action === "rosso") {
      const watched = await window.ShinganCinema.opening(id => { options.lastFilmed = id; });
      return [{s:"makura", t:watched && watched !== "rosso"
        ? commentaryName(watched)+"を抜いたロッソ、タイガもかわして一着ぅっ！"
        : "六番手から五頭抜き！　ロッソだああっ！", e:"panic", name:"マクラの実況", exit:["mimi","celestia"]}];
    }
    if (action === "letters") return ShinganFinale.letters();
    if (action === "wager") return ShinganFinale.wager();
    if (action === "eye") return ShinganFinale.openEye();
    if (action === "cheer") {
      // 当たり外れにかかわらず、いつもなら隣にいる人へ振り向く。
      const cheers = {
        raiou: ["ライオウ、出たっ！　ほら、やっぱりあの翼……！", "一着っ！　わたしも当てましたよ！　ね、見ました？"],
        fugaku: ["フガク！　そうっ、坂の上まで、そのままっ！", "……ああ、ライオウかあ。でも、フガクのあの踏ん張り、見ました！？"],
        souten: ["ソウテン、今っ！　前にライオウがいるよっ！", "ああっ、届かなかった……！　でも、今の追い上げ、見ました！？"]
      };
      const [call, turn] = cheers[options.pick] || ["あっ、フガク！　がんばれ、もう少しっ！", "ライオウが一着だ！　ね、フガクも最後まで、すごかったですね！"];
      return [
        {s:"mimi",t:call,e:"smile",tableau:"dusk_hill",place:"あの日と同じ坂",exit:["celestia"],lens:"offerFlag",action:"赤い旗を振る"},
        {s:"mimi",t:turn,e:"smile",lens:"loneFlag",place:"一着　ライオウ",action:"隣を振り向く"}
      ];
    }
    if (action === "stairs") {
      options.returned = true;
      const exit = ShinganFinale.atStairs(options.pick);
      if (replay) exit[exit.length-1].action = "記事に戻る";
      return exit;
    }
    if (action !== "forecast") return;
    options.pick = await ShinganFinale.forecast();
    if (options.pick) return [{s:"mimi", t:"今日は、" + _sgName(options.pick) + "です！　昨日の練習で……。", e:"smile",place:"きょうの最終組　発走前"}];
  };
  return options;
}

function renderStoryChapter(chId, justMet = false) {
  // 読み終えた印は、その章をすぐ描くときだけ使う（別の画面へ逸れたら残さない＝あとで開いた時に誤って「読み終えた」を出さない）
  if (state.ui && state.ui._storyJustRead && state.ui._storyJustRead !== chId) state.ui._storyJustRead = null;
  const ch = STORY_CHAPTERS.find(c => c.id === chId);
  recomputeAssets(state);
  if (!ch || ((typeof chapterAvailable === "function") ? !chapterAvailable(ch.id) : (assetsPeak(state) < storyUnlockAt(ch.id)))) { if (state.ui) state.ui._storyJustRead = null; renderStory(); return; }
  // 読み飛ばしガード：手前に“解禁済みなのに未読”の話が残っていたら、先にそこから読んでもらう（順番厳守）。
  //   ＝総資産だけで終章へ飛び、配信も体験しないまま結末のセリフを踏む断絶を防ぐ（表示のみ・レース数値に非干渉）。
  if (typeof getStoryFlag === "function") {
    var _order = ["1", "2", "3", "4", "5", "ED"], _i = _order.indexOf(chId);
    for (var _k = 0; _k < _i; _k++) {
      var _pid = _order[_k];
      if ((typeof chapterAvailable === "function") ? !chapterAvailable(_pid) : (assetsPeak(state) < storyUnlockAt(_pid))) continue;   // まだ解禁前の話は飛ばして良い
      if (!getStoryFlag("_chapter_intro_" + _pid)) {
        if (typeof showInfoPopup === "function") showInfoPopup("先に前のお話を",
          `<div class="mm-row"><span class="mm-ic">${gi("book")}</span><div><b>ちょっと待って！</b><small>いきなり結末まで飛ぶと、ミミが置いてけぼりで泣いちゃう。まずは手前のお話から、順番にどうぞ。</small></div></div>`);
        if (state.ui) state.ui._storyJustRead = null;
        renderStory();
        return;
      }
    }
  }
  state.ui.screen = "story_read";
  const cast = STORY_CAST[ch.cast];
  // ▼▼ 物語ロジック（不変・表示専用の演出トリガ）▼▼
  // 初回は出会いが終わってから既読と登場を確定。中断・再読で失わない。
  if (window.Dialogue && window.DLG && typeof getStoryFlag === "function" && !getStoryFlag("_chapter_intro_" + ch.id)) {
    if (state.ui._storyEncounterPending === ch.id) return;
    state.ui._storyEncounterPending = ch.id;
    const openingPlayer = state.player;
    const opening = beginScreen();
    opening.appendChild(el("div", "news-lead", "出会いの場面へ……"));
    const options = storyEncounterOptions(ch);
    const fifth = ch.id === "5" && window.ShinganFinale && typeof renderShinganRace === "function";
    const lines = DLG.chapterIntro(ch, cast);
    const _introP = Dialogue.play(ch.id === "1" && window.FirstFlight ? FirstFlight.meeting(openingPlayer, lines) : lines, options);
    Promise.resolve(_introP).then(() => {
      if (state.player !== openingPlayer) return;
      delete state.ui._storyEncounterPending;
      if (typeof setStoryFlag === "function") setStoryFlag("_chapter_intro_" + ch.id, true);
      try { if (typeof setStoryFlag === "function") setStoryFlag("_chapter_read_race_" + ch.id, (state.player.completedRaces || 0)); } catch (e) {}
      // 初読後はホームへ。続きの窓口はプレイヤーが選んで開く。
      // 記事と出会いの再生は物語一覧からいつでも開ける。
      if (ch.id === "4" && options.called) setStoryFlag("makuraCalled",options.called);
      if (fifth) {
        if (options.pick) setStoryFlag("shrineForecast", options.pick);
        if (options.lastFilmed === "poro") setStoryFlag("makuraLastFilmed", options.lastFilmed);
        if (options.returned) setStoryFlag("shrineFlagReturned", true);
        epilogueStart();
        if (state.ui.screen !== "story_read") return;
        renderHome({ fromFifth: true });
        return;
      }
      if (ch.id === "5" && typeof playShinganCutin === "function") playShinganCutin();
      // ★第1話を新しいセーブで初めて見た時は、記事の朗読（6段落）とレース一覧を挟まず、注目レースの出走表へ直行する
      //   （2026-11-23・ユーザー指摘「初回の楽しさが分かるまでに読む量が多すぎる」）。サケの最後の一言
      //   「見てこい。……戻ったら、どの竜が気になったか聞かせろ」から、そのまま竜を選ぶ場面へつなぐ。
      //   記事は「物語」からいつでも読める（既読の印は出会いで付いている）。
      if (ch.id === "1" && state.ui.screen === "story_read" && !((state.player.completedRaces || 0) > 0)) {
        let _feat = null;
        try { _feat = (typeof nextRaceSuggestion === "function") ? nextRaceSuggestion().race : null; } catch (e) {}
        if (_feat && typeof renderRaceDetail === "function") { renderRaceDetail(_feat); return; }
        if (typeof renderRaceSelect === "function") { renderRaceSelect(); return; }
      }
      if (state.ui.screen === "story_read") renderStoryChapter(ch.id, true);
    });
    return;
  }
  // フォールバック：2勝より先に第3/4章へ到達していた場合のみ、章を開いた時にポロ発見アークを再生。
  if (typeof maybePlayPoroArcOnChapter === "function") maybePlayPoroArcOnChapter(ch.id);
  // 小出しⒷⒸ：ポロ発見済み＆該当章(4=マクラ/5=セレスティア)を読んだ後、初回だけ後日談を再生。
  if (typeof maybePlayPoroFollowupOnChapter === "function") maybePlayPoroFollowupOnChapter(ch.id);
  // 第4話「マクラと推し竜文化」を開く＝図鑑（推し竜の記録）を解放。
  if (ch.id === "4" && typeof setStoryFlag === "function" && !getStoryFlag("metMakura")) setStoryFlag("metMakura", true);
  // 第5話「セレスティアの神眼」を開く＝終章の窓口を開く。
  if (ch.id === "5" && typeof epilogueStart === "function") epilogueStart();
  // ▲▲ 物語ロジックここまで ▲▲

  // いま聞いた言葉をその場で試せる入口へ。記事・朗読は物語を開いて読む時だけ。
  // 読了の記録は入れない。ポロとの出会い・図鑑など、章の効果は上で一度だけ受け取る。
  if (justMet === true) {
    if (ch.id === "2" && typeof nextRaceSuggestion === "function" && typeof renderRaceDetail === "function") {
      const race = nextRaceSuggestion()?.race;
      if (race) { renderRaceDetail(race); return; }
    }
    if (ch.id === "3" && typeof renderChapterThreeJourney === "function") { renderChapterThreeJourney(); return; }
    if (ch.id === "4" && typeof renderChapterFourJourney === "function") { renderChapterFourJourney(true); return; }
  }

  const app = beginScreen();   // 上部に「← 物語」
  const news = el("div", "news news-article");
  // ★絵と大きな文字で読み終えて戻ってきた直後だけ、紙面の先頭に「読み終えた」と、その話で開いた遊びへの出口を1つ
  //   （2026-11-13・Codex 3回め #8：「読み終える」を押すと同じ本文の冒頭へ戻るだけで、会った人への興味を次の遊びへ渡す手がなかった）。
  const justRead = state.ui && state.ui._storyJustRead === ch.id;
  if (justRead) { state.ui._storyJustRead = null; try { news.appendChild(_storyDoneBox(ch, cast)); } catch (e) {} }

  // EPバッジ（話数）＋エピソードタイトル（headline）。旧タイトルは肩の subhead に降ろす。
  const _epIdx = STORY_CHAPTERS.findIndex(c => c.id === ch.id);
  const _epNo = ch.id === "ED" ? "FINAL EPISODE" : `EPISODE ${String(_epIdx + 1).padStart(2, "0")}`;
  news.appendChild(el("div", "news-kicker news-kicker-lg",
    `${_epNo}${cast ? `<span class="ep-cast"> ─ ${cast.tag}</span>` : ""}`));
  news.appendChild(el("div", "news-headline", ch.headline || chapterDisplayTitle(ch)));
  news.appendChild(el("div", "news-subhead", ch.title));
  if (cast) news.appendChild(el("div", "news-byline", `出演：${cast.name}（${cast.tag}）　／　授けるもの＝${cast.gives}`));
  if (ch.id !== "ED" && window.Dialogue && window.DLG) {
    const encounter = el("button", "news-btn news-encounter-replay", "出会いの場面をもう一度");
    encounter.onclick = () => {
      encounter.disabled = true;
      Promise.resolve(Dialogue.play(DLG.chapterIntro(ch, cast), storyEncounterOptions(ch, true)))
        .finally(() => { encounter.disabled = false; });
    };
    news.appendChild(encounter);
  }
  // リード＝あらすじ（本文の前に1段）
  if (ch.lead) news.appendChild(el("div", "news-lead", ch.lead));

  // キービジュアル（タップで全画面）
  const photo = el("div", "news-photo viewable");
  photo.innerHTML =
    `<div class="news-photo-img"><img class="news-story-art" src="${storyArtPath(ch.id)}" alt="" width="683" height="1024" decoding="async" onerror="this.onerror=null;this.src='${storyArtPath(ch.id, "fallback")}'">` +
      `<span class="news-photo-zoom">${gi("search")} 全画面</span></div>` +
    `<div class="news-cap"><span class="news-cap-tag">SCENE</span>${ch.scene || ""}</div>`;
  photo.onclick = () => showStoryArt(ch);
  news.appendChild(photo);

  // 本文（明朝＝ナレーションの声・両端揃え）
  // ★本文は「読ませる」場面。初読は段落ごとに文字を送って出し、出し切るまで
  //   先へ進めない（流し読みで飛ばせない）。既読なら即座に全文。js/story_reveal.js
  const bodyEl = el("div", "news-text");
  news.appendChild(bodyEl);

  // フッター
  const foot = el("div", "news-foot");
  const btns = el("div", "news-btns");
  // ★読み方の入口をここに一つ置く（2026-11-13）。全画面の読み物は初読のときに自動で開くだけで、
  //   あとから同じ形で読み返す入口が無かった。本文はこのページにいつでもある＝二つの読み方をここで選べる。
  if (ch.id === "4" && typeof buyPhoneAndGoLive === "function" && !getStoryFlag("phoneBought")) {
    const terms = (state.player.coins || 0) >= 3000 ? "3,000コインで購入" : "マクラが立て替え";
    const phone = el("button", "news-btn prim", gi("phone") + "マクラに相談して配信用スマホを持つ（" + terms + "）");
    phone.onclick = () => buyPhoneAndGoLive();
    btns.appendChild(phone);
  } else if (ch.id === "4" && typeof renderChapterFourJourney === "function") {
    const desk = el("button", "news-btn prim", gi("phone") + "マクラの配信席で、自分の一枚に届いた反応を読む");
    desk.onclick = () => renderChapterFourJourney(true);
    btns.appendChild(desk);
  }
  if (ch.id === "5" && !justRead && typeof renderEconomy === "function") btns.appendChild(_storyEconomyButton());
  if (typeof srOpenReader === "function") {
    const again = el("button", "news-btn", gi("film") + "絵と大きな文字で読む");
    again.onclick = () => srOpenReader(ch, (finished) => { if (finished) { state.ui._storyJustRead = ch.id; renderStoryChapter(ch.id); } });
    btns.appendChild(again);
  }
  const back = el("button", "news-btn prim", "◀ エピソード一覧へ"); back.onclick = () => renderStory();
  btns.appendChild(back);
  foot.appendChild(btns);
  news.appendChild(foot);
  app.appendChild(news);

  // ★本文の読み方。小さい縦画面に記事レイアウト（見出し＋写真＋小さな本文）を
  //   詰めても読みにくいだけなので（ユーザー指摘）、初読は<全画面の絵＋大きな文字>で
  //   1段落ずつ読ませる。読み終えたらこの記事ページに戻り、以後は全文を読み返せる。
  if (typeof srRevealInto === "function") srRevealInto(bodyEl, ch.body, ch.id);
  else bodyEl.textContent = ch.body || "";
  // ★会話が終わってから開く（2026-11-13）。以前は導入の立ち絵会話と同時にこの全画面を開いていたので、
  //   会話の裏で1段落めの文字送りが済んでしまい、会話を送り終えると「別の朗読カードが残っている」ように見えた
  //   （Codex の通し試験：話→会話→朗読カード→×→本文、と読み方が三つに割れる）。
  //   会話 → 絵と大きな文字 → 本文 の一本道にする。会話の列の最後尾を待つ＝ポロの場面が続いても重ならない。
  //   「本文で読む」を選んだ話（srSkipped）は、開き直しても自動では開かない。
  if (typeof srOpenReader === "function" && typeof srRead === "function" && !srRead(ch.id)
      && !(typeof srSkipped === "function" && srSkipped(ch.id))) {
    const _open = () => {
      if (state.ui.screen !== "story_read" || !bodyEl.isConnected) return;       // 待つあいだに別の画面へ移った
      if (document.getElementById("sg-cutin")) { setTimeout(_open, 300); return; }   // 第5話：開眼のカットインが出ているあいだは待つ
      srOpenReader(ch, (finished) => { if (finished) { state.ui._storyJustRead = ch.id; renderStoryChapter(ch.id); } });
    };
    let _tail = null;
    try { if (window.Dialogue && typeof Dialogue.play === "function") _tail = Dialogue.play([]); } catch (e) {}
    if (_tail && _tail.then) _tail.then(() => setTimeout(_open, 60)); else _open();
  }
}

// =========================================================================
// 相談 (consult)：ドキュメンタリーの「MENTORS＝証言者」名鑑。出会った顧問の視点を載せる。
// Flavor only; never affects race math.
// =========================================================================
function renderConsult() {
  state.ui.screen = "consult";
  recomputeAssets(state);
  const total = assetsPeak(state);   // 公開条件の進捗＝解放判定と同じ到達最高で見せる（バーとロックがズレない）
  const app = beginScreen();

  const news = el("div", "news");
  news.appendChild(_newsMast("MENTORS", "5人の証言者"));
  const lead = el("div", "news-lead");
  lead.innerHTML =
    `答えではなく、<b>視点</b>をくれる人たち。ミミが島で出会った5人が、それぞれの眼でレースと暮らしを読み解く。`;
  news.appendChild(lead);

  news.appendChild(_newsRubric(`MENTORS <span class="news-rub-n">証言者名鑑</span>`));
  // C5解消：各顧問の「機能としての効果」を1行明記（特に神眼1.1倍の在り処＝レース詳細画面）。
  const CONSULT_EFFECT = {
    celestia: gi("eye") + " 効果：レース詳細の「1着を聞く」＝その竜の単勝・複勝が最低1.1倍で確実（答えは知れ渡り配当は縮む・使うかは任意）",
    _default: gi("book") + " 効果：予想の視点を授ける読みもの（レース結果への介入なし）"
  };
  const arts = el("div", "news-arts");
  Object.keys(STORY_CAST).forEach(k => {
    const c = STORY_CAST[k];
    // ★門番：登場の述語は advisorMet（総資産しきい値 AND その章を読んだ）だけ。旧判定 total>=castUnlockAt では
    //   新規スタートの総資産3000＝ミズのしきい値のため、第2話を1行も読まずに名簿へ顔・氏名・肩書・決めゼリフが出ていた。
    const unlocked = _csMet(k);
    const art = el("div", "news-art news-art-consult" + (unlocked ? "" : " locked"));
    art.style.setProperty("--na", _csColor(k));   // 未登場は無彩色＝テーマ色から正体を推測させない
    if (unlocked) {
      const photo = k === "celestia"
        ? `<span class="news-photo-s" style="${CELESTIA_PORTRAIT}"></span>`
        : `<span class="news-photo-s">${photoOr("images/cast/" + k + ".png", `<span class="sym">${_csSeal(k)}</span>`)}</span>`;
      art.innerHTML = photo +
        `<span class="news-art-tx"><span class="news-kicker">${c.tag}</span>` +
          `<span class="news-head">${_csName(k)}</span>` +
          `<span class="news-lead2">${c.focus}　／　授けるもの＝${c.gives}</span>` +
          `<span class="news-quote">「${c.consult}」</span>` +
          `<span class="news-lead2">${CONSULT_EFFECT[k] || CONSULT_EFFECT._default}</span></span>`;
    } else {
      // 未登場：名前・記号は門番経由のみ（セレスティアの伏線段階だけ「あのお姉さん🌌」＝本名・☄️・肩書・神眼は伏せる）。
      const stranger = (k === "celestia") && _csStranger();
      const chId = (STORY_CHAPTERS.find(x => x.cast === k) || {}).id;
      // 案内の出し分け：しきい値未達なら金額、到達済み・章未読なら「第N話を読むと初登場」（固有名は出さない・R7）。
      const hint = (total >= castUnlockAt(k) && chId)
        ? `第${chId}話を読むと初登場`
        : `総資産 ${fmtCoins(castUnlockAt(k))} にて初登場`;
      art.innerHTML =
        `<span class="news-photo-s locked">${stranger ? `<span class="sym">${_csSeal(k)}</span>` : _stFilmSeal()}</span>` +
        `<span class="news-art-tx"><span class="news-kicker">${stranger ? "素性不明" : "？？？"}</span>` +
          `<span class="news-head">${stranger ? _csName(k) : _stRedact(5)}</span>` +
          `<span class="news-lead2">${hint}</span></span>`;
    }
    arts.appendChild(art);
  });
  news.appendChild(arts);

  const foot = el("div", "news-foot");
  const btns = el("div", "news-btns");
  const storyBtn = el("button", "news-btn", gi("film") + "エピソード一覧へ"); storyBtn.onclick = () => renderStory();
  const back = el("button", "news-btn prim", gi("home") + "ホームへ"); back.onclick = () => renderHome();
  btns.appendChild(storyBtn); btns.appendChild(back);
  foot.appendChild(btns);
  news.appendChild(foot);
  app.appendChild(news);
}
