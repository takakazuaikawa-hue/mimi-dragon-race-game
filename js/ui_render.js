/**
 * ui_render.js — all screen renderers.
 *
 * Screens implemented (in render-function form, dispatched by main.js):
 *   home / race_select / race_detail / race_run / result / analysis /
 *   village / collection / help.
 *
 * DOM helpers `$` and `el` live in utils.js.
 *
 * EXTENSION POINT — new screen:
 *   1. Add render<NewScreen>() following the pattern (set state.ui.screen,
 *      clear #app, append elements, end with .actions buttons).
 *   2. Wire it into the rerenderCurrent map in main.js.
 *   3. Add a navigation button on the home screen (or wherever entry lives).
 */

function updateHeader() {
  const coinEl = $("coin-display");
  const next = fmtCoins(state.player.coins);
  // Pop the counter whenever the balance actually changes (win / spend), so the
  // header gives a beat of feedback instead of silently swapping numbers.
  if (coinEl && coinEl.dataset.v != null && coinEl.dataset.v !== next) {
    coinEl.classList.remove("coin-bump"); void coinEl.offsetWidth; coinEl.classList.add("coin-bump");
  }
  if (coinEl) { coinEl.textContent = next; coinEl.dataset.v = next; }
  $("rank-display").textContent = state.player.rank;
  _hdIconsOnce();
}
// ★金貨・ランク章の SVG はグラデーションの id（gi-cg / gi-rg）が固定。共通ヘッダーが隠れる画面（出走表など）では
//   先頭の定義が display:none の中になり、後ろの硬貨が色を失う（実測：出走表の所持コインがくすむ）。呼ぶたびに id を振り直す。
let _giUid = 0;
function _giUniq(svg) { const n = ++_giUid; return String(svg).replace(/gi-(cg|rg)/g, "gi-$1-u" + n); }
function giCoinU(cls) { return (typeof giCoin === "function") ? _giUniq(giCoin(cls)) : ""; }
function giRankU(cls) { return (typeof giRank === "function") ? _giUniq(giRank(cls)) : ""; }
// 説明の窓の中のミミの一言の印＝🐰ではなくミミ本人の顔（いまの衣装の立ち絵から切り出し）。切り出せない時は人の図像。
function _mimiFaceIc() {
  const st = (typeof mimiAvatarStyle === "function") ? mimiAvatarStyle("smile") : "";
  return st ? `<span class="mm-mimi-face" style="${st.replace(/"/g, "&quot;")}"></span>` : gi("user");
}
// 顧問の記号（castSymbolSafe の絵文字）→ 線の図像。ui_story.js の _emo2gi（対応表の正本）を借りる。無ければそのまま。
function _castGi(sym, cls) { return (typeof _emo2gi === "function") ? _emo2gi(sym, "help", cls) : (sym || ""); }
// ★この受け持ち（共通ヘッダー・確認窓・トースト・鑑賞モード・会話の章印）の図像の見た目。style.css には書かない（同時作業の衝突を避ける）。
(function () {
  try {
    if (typeof document === "undefined" || document.getElementById("gi-render")) return;
    const st = document.createElement("style"); st.id = "gi-render";
    st.textContent =
      // 左上のロゴ＝金の円章に線の竜
      "#header .hd-crest.hd-crest-gi{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;font-size:0;border-radius:50%;" +
        "color:#3a2208;background:radial-gradient(circle at 35% 30%,#fff1bd 0,#f2c14e 48%,#b07a22 100%);" +
        "box-shadow:inset 0 0 0 1.5px rgba(122,78,18,.85),inset 0 0 0 3px rgba(255,240,190,.45),0 1px 4px rgba(0,0,0,.55);filter:none}" +
      "#header .hd-crest.hd-crest-gi .gi{width:19px;height:19px;vertical-align:0;stroke-width:2.1}" +
      "@media (max-width:520px){#header .hd-crest.hd-crest-gi{width:24px;height:24px}#header .hd-crest.hd-crest-gi .gi{width:16px;height:16px}}" +
      // 確認窓の大きな紋
      ".navpop-ic>.gi{width:.9em;height:.9em;color:var(--gold-bright,#f5d27a);vertical-align:0}" +
      ".navpop-warn{display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:50%;color:#ff8a78;" +
        "background:radial-gradient(circle,rgba(255,96,72,.22),rgba(255,96,72,.06) 70%);box-shadow:inset 0 0 0 1.5px rgba(255,138,120,.55)}" +
      ".navpop-warn .gi{width:34px;height:34px;vertical-align:0;stroke-width:2.1}" +
      // トースト（共通・解放）の頭の紋
      ".share-toast{width:max-content;max-width:min(92vw,420px);box-sizing:border-box}" +
      ".unlock-toast{width:max-content;box-sizing:border-box}" +
      ".unlock-toast.ut-has-ic{display:flex;align-items:center;gap:8px;text-align:left;border-radius:16px}" +
      ".share-toast .st-ic,.unlock-toast .ut-ic{display:inline-flex;align-items:center;justify-content:center;margin-right:6px;vertical-align:-.15em}" +
      ".unlock-toast .ut-ic{flex:none;margin-right:0}" +
      ".share-toast .st-ic .gi:not(.gi-goldcoin){color:#ffd870}" +
      ".unlock-toast .ut-ic .gi:not(.gi-goldcoin):not(.gi-rankbadge){width:1.3em;height:1.3em;color:#ffcf6e;vertical-align:0}" +
      ".unlock-toast .ut-ic .gi-goldcoin,.unlock-toast .ut-ic .gi-rankbadge{width:1.35em;height:1.35em;vertical-align:0}" +
      // 鑑賞モードの表情＝ミミの顔
      ".mv-expr.face{width:40px;height:36px}" +
      ".mv-expr-face{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;font-size:12px;font-weight:800;color:#3a2410;background:#f6e3d3;" +
        "box-shadow:0 0 0 1.5px rgba(255,255,255,.9),0 1px 3px rgba(0,0,0,.35)}" +
      ".mv-expr.face:not(.on) .mv-expr-face{filter:saturate(.75);opacity:.78}" +
      ".mv-x .gi,.mv-done .gi{vertical-align:-.18em}" +
      // 物語の一枚絵が無い時の章印（大きな面）
      ".sv-sym .st-seal{font-size:40px;opacity:1}" +
      ".cel-head .gi,.sg-kicker .gi{vertical-align:-.18em}" +
      ".mm-mimi-face{display:inline-block;width:24px;height:24px;border-radius:50%;vertical-align:middle;box-shadow:0 0 0 1.5px rgba(255,255,255,.85),0 1px 3px rgba(0,0,0,.35)}" +
      ".topback-btn .gi{width:1.1em;height:1.1em;vertical-align:-.2em}" +
      // 会話（VN）で絵の無い話者の代わりの章印（名前札は名前だけ＝記号は出ていない）
      ".dlg-standee-sym .st-seal{font-size:.48em;color:color-mix(in srgb,var(--cg,#caa24a) 70%,#fff);background:rgba(10,8,6,.55)}";
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
})();
// ★共通ヘッダーの🪙🏅（index.html に直書きの絵文字）を、ゲーム独自の金貨・ランク章へ一度だけ差し替える（2026-12-06・表示のみ）。
function _hdIconsOnce() {
  if (_hdIconsOnce.done || typeof giCoin !== "function") return;
  const c = document.querySelector("#header .hd-coin .hd-pill-ic"), r = document.querySelector("#header .hd-rank .hd-pill-ic");
  if (!c || !r) return;
  c.innerHTML = giCoinU(); r.innerHTML = giRankU();
  // 左上のロゴの🐲 → 竜の紋（金の円章に線の竜）。大きさと色は下の gi-render で整える。
  const crest = document.querySelector("#header .hd-crest");
  if (crest && typeof gi === "function") { crest.innerHTML = gi("dragon"); crest.classList.add("hd-crest-gi"); crest.setAttribute("aria-hidden", "true"); }
  _hdIconsOnce.done = true;
}

// =====================================================================
// Screen transition controller — gives navigation a sense of depth and a
// tactile feel, so moving between menus reads like a polished app instead
// of a hard cut. Every screen render routes its app.innerHTML="" through
// beginScreen(), which picks a forward/back slide (by screen depth), a
// "into the race" zoom, or an expand-from-the-tapped-card hero transition.
// =====================================================================
const SCREEN_DEPTH = {
  title: 0, home: 1,
  race_select: 2, village: 2, collection: 2, assets: 2, help: 2, settings: 2, mall: 2, stable: 2, scout: 2,
  story: 3, consult: 3, race_detail: 3, life_tree: 3, life_collection: 3, active_skills: 3, economy: 3, collection_score: 3, poro_gourmet: 3,
  story_read: 4, race_run: 4, result: 5, race_talk: 5, analysis: 6,
  kiko: 2, kiko_read: 3
};
let _prevScreen = null;
let _heroRect = null;   // rect of a tapped card, to expand from on the next screen

// ★PC枠のときだけ起きる「スクロールが利かない」の対策（ユーザー報告：モールで下が見られない）。
//   PC幅では #app（幅470の端末枠）がスクローラで、その左右は body の余白。body は overflow:hidden
//   なので、**余白の上でホイールを回すとどこもスクロールしない**＝画面が固まって見えた。
//   実測：#app の上で回せば 0→273 と最下部まで動く／余白の上では 0 のまま。
//   余白で回したぶんを #app に渡す。モーダルが開いている間は背後を動かさない。
(function () {
  if (typeof document === "undefined") return;
  document.addEventListener("wheel", function (e) {
    const app = document.getElementById("app");
    if (!app || app.scrollHeight <= app.clientHeight + 2) return;
    if (e.target && e.target.closest && e.target.closest("#app")) return;      // 枠の中は素の挙動のまま
    if (document.querySelector(".navpop-ov, .mm-ov, .info-ov, .mv-ov, .rpg-wagon-ov, .stalk-reveal, .stalk-winfx, dialog[open]")) return;
    app.scrollTop += e.deltaY;
  }, { passive: true });
})();

// 縦長の端末はページ、PCの端末枠は #app がスクロールする。両方で同じ目線へ送る。
function scrollPlayAreaBy(amount) {
  if (!Number.isFinite(amount)) return;
  const app=document.getElementById("app");
  if (app && /^(auto|scroll)$/.test(getComputedStyle(app).overflowY) && app.scrollHeight > app.clientHeight+1)
    app.scrollTop += amount;
  else window.scrollBy(0,amount);
}
// 画面の下端で折り込みを開いたとき、見出しだけが残り本文が下に隠れないようにする。
// 既に読めるときや自動復元はそのまま。長い内容は冒頭まで、短い内容は末尾まで見せる。
if(typeof document!=="undefined" && document.addEventListener)document.addEventListener("click",e=>{
  const item=e.target.closest?.("#app details:not([open]) > summary");
  if(!item || e.target.closest?.("button,a,input,dialog,.navpop-ov,.info-ov"))return;
  const panel=item.parentElement;
  requestAnimationFrame(()=>{
    if(!panel.isConnected||!panel.open)return;
    const app=document.getElementById("app");
    const visible=window.visualViewport?.height || innerHeight;
    const frame=app.getBoundingClientRect();
    const bottom=Math.min(visible,frame.bottom);
    const dock=app.querySelector(".rs-dock,.bet-slip");
    const limit=dock&&getComputedStyle(dock).position==="fixed"?Math.min(dock.getBoundingClientRect().top,bottom):bottom;
    const rect=panel.getBoundingClientRect();
    const top=Math.max(0,frame.top)+(state.ui.screen==="race_detail"?(app.querySelector(".bd-head")?.offsetHeight||0):76);
    const show=Math.min(rect.height,Math.max(115,Math.min(335,limit-top-16)));
    const by=rect.top+show+12-limit;
    if(by>1 && rect.top>top)scrollPlayAreaBy(Math.min(rect.top-top,by));
  });
});
function beginScreen() {
  const app = $("app");
  const screen = state.ui.screen;
  if (window.Dialogue?.refreshRaceTalk) Dialogue.refreshRaceTalk();
  const prev = _prevScreen;
  // ホームで始まった暮らしの授与を、次の画面のボタンに重ねない。
  if (prev === "home" && screen !== "home") document.getElementById("lt-cutin")?.remove();
  if (!["race_select","race_detail","meals"].includes(screen)) {
    window.JourneyLinks?.dropSheet?.();
    delete state.ui.placeTrial;
    delete state.ui.wideTrial;
    delete state.ui.poroTrip;
    delete state.ui.raceOrigin;
    delete state.ui.runnerQuery;
  }
  // ★画面のテーマ級クラスは、外す名前を列挙せず**毎回ぜんぶ外す**（2026-12-10）。
  //   列挙だと新しい画面のクラス（id-page＝min-height:100vh・c4-journey・sg-page・sc-playing）が漏れ、
  //   次の画面へ持ち越されていた。特にレースは余白と高さの持ち越しで走る絵が縮んだ（ユーザー報告「巡った後は小さい」）。
  //   #app のクラスは各画面が beginScreen() のあとで付け直す決まり（docs/SCREEN_SIZE_RULES.md §6）。
  app.className = "";   // 観光(.kt-page)/暮らし(.lr-page)/紀行(.kiko-page)/メディア(.yt-page)のテーマ・ホームのはみ出しクリップ(hl-clip)を他画面へ漏らさない
  // ★kw-page（島歩き）を足した理由（2026-08-01・ユーザー報告「島の一枚絵が消えた」）：
  //   scene_konron.js が #app に付けたきり、誰も外していなかった。.kw-page は #app を
  //   display:flex／column にするので、島の観光ページ(.kt-page)へ戻ると **ヒーローの一枚絵が潰れる**。
  //   つまり「島を歩く → 島の地図へ戻る」を一度でもやると、以後ずっと絵が出ない。
  //   テーマ級のクラスは、付けた画面で外すのではなく全画面共通のここで剥がすのが正しい（上の並びと同じ扱い）。
  if (screen !== "home") document.body.classList.remove("home-mode");   // ホーム以外は#header表示
  // ★BUGFIX：title-mode は body を position:fixed / overflow:hidden にする全画面レイアウト。
  //   従来 renderHome でしか外しておらず、タイトルからホームを経由せずに他画面へ入ると
  //   固定レイアウトが残り、内容が画面より長い画面（結果＝答え合わせ等）が**スクロール不能**になっていた。
  //   全画面共通の入口であるここで外すのが正しい（home-mode と同じ扱い）。
  if (screen !== "title") document.body.classList.remove("title-mode");
  if (typeof syncVolumeFab === "function") syncVolumeFab();              // 🔊 全画面常設の音量ボタンを画面に合わせて表示/非表示
  var _scmBn = document.getElementById("scm-bnav-host"); if (_scmBn) _scmBn.remove();   // モールのフロート下部ナビ(body直下fixed)を毎遷移で外す（モールで再設置）
  // 解放の帯(body直下fixed・progression.js)はホーム専用＝ほかの画面へ連れて行かない。帯自身の見張りに加えて、ここでも確実に外す。
  if (screen !== "home") { try { document.querySelectorAll(".unlock-banner").forEach(function (x) { x.remove(); }); } catch (e) {} }
  if (prev !== screen) { window.scrollTo(0, 0); app.scrollTop=0; }   // start every new screen at the top

  // Hero "expand from the tapped card" (race card → detail) takes priority.
  if (_heroRect && screen === "race_detail") {
    const from = _heroRect; _heroRect = null;
    app.innerHTML = "";
    _prevScreen = screen;
    requestAnimationFrame(() => flipExpand(app, from));
    return app;
  }

  let cls = "nav-same";
  if (prev !== screen) {
    if (screen === "race_run") {
      cls = "nav-racestart";                 // anticipation zoom into the broadcast
    } else {
      const a = SCREEN_DEPTH[prev] != null ? SCREEN_DEPTH[prev] : 0;
      const b = SCREEN_DEPTH[screen] != null ? SCREEN_DEPTH[screen] : 0;
      cls = b >= a ? "nav-fwd" : "nav-back";
    }
    if (prev && window.Sfx) Sfx.play(screen === "race_run" ? "streak" : "nav");
  }
  app.classList.add(cls);
  app.innerHTML = "";
  _prevScreen = screen;
  // quick back button pinned at the very top of sub-pages (sticky), so you don't have to
  // scroll to the bottom. Menu pages → ホーム / drill-downs → their parent. (Bottom stays too.)
  const TOP_BACK = {
    chapter_three_journey: "home", chapter_four_journey: "home", island_discovery: "konron_map",
    race_select: "home", assets: "home", village: "assets", collection: "home", help: "home", story: "home", consult: "home", settings: "home", mall: "home", stable: "home", scout: "home", goals: "home", meals: "home",
    poro_gourmet: "home",   // クリア後ミニゲームも迷子にしない（mall_rpgはラン中断防止のため意図的に無し＝race_runと同じ例外）
    sns: "home", konron_map: "home",   // SNSは戻る導線が無かった／観光は自前バックが画面下＝上部stickyを補う
    life_tree: "assets", life_collection: "assets", active_skills: "assets", economy: "assets", collection_score: "assets", story_read: "story",
    konron_guide: "kiko",   // ★ガイドブックは紀行の連載「#島さんぽ」へ引っ越した（2026-07-31 IA統合）
    konron_gallery: "konron_map",
    konron_travelnote: "konron_map",   // 旅ノートは“次どこ行く？”の道具＝おでかけの持ち物として島に残す
    kiko: "home", media: "home",   // 📖紀行・📱メディア（2026-07-30 IA再編）
    kiko_read: "kiko"              // 📄 連載の1回 → 紀行へ
  };
  const BACK_TGT = {
    home: { l: "← ホーム", f: renderHome }, assets: { l: "← 暮らし", f: renderAssets }, story: { l: "← 物語", f: renderStory },
    konron_map: { l: "← おでかけ", f: (typeof renderKonronMap === "function" ? renderKonronMap : renderHome) },
    kiko: { l: "← " + gi("book") + " 紀行", f: (typeof renderKiko === "function" ? renderKiko : renderHome) }
  };
  let bt = BACK_TGT[TOP_BACK[screen]];
  // スマホから見に来た回だけ、そのまま番組と手紙を行き来できるようにする。
  const phonePage=["story","story_read","consult","sns"].includes(screen);
  if(!phonePage)delete state.ui.mediaBack;
  else if(prev==="media")state.ui.mediaBack=true;
  if(state.ui.mediaBack&&screen!=="story_read"&&typeof renderMediaHub==="function")
    bt={l:"← "+mediaHubName(),f:renderMediaHub};
  // ★紀行のカテゴリから来た時は、上部stickyの戻り先を「← 📖 紀行」へ差し替える（ユーザー指摘：
  //   カテゴリへ移動した後、紀行へ戻る導線が無い）。旗は紀行のチップが立て、対象画面の外へ出たら消える
  //   ＝他の入口（ホームのタブ等）から来た時の戻り先は従来のまま。
  const _KIKO_TGT = { meals: 1, collection: 1, konron_guide: 1, konron_gallery: 1, story: 1, story_read: 1, life_collection: 1, collection_score: 1 };
  if (state.ui._kikoBack) {
    if (_KIKO_TGT[screen]) bt = BACK_TGT.kiko;
    else if (screen !== "kiko") state.ui._kikoBack = false;   // 対象外へ移動＝旗を畳む（kiko自身に戻った時も下で畳む）
    if (screen === "kiko") state.ui._kikoBack = false;
  }
  if (bt) {
    const tb = el("div", "topback");
    const b = el("button", "topback-btn", bt.l);
    b.onclick = () => bt.f();
    tb.appendChild(b);
    if (!["scout","poro_gourmet","story_read","settings"].includes(screen)) window.JourneyLinks?.hook(tb,screen);
    app.appendChild(tb);
  }
  return app;
}

// FLIP "container transform": animate the freshly-rendered screen out from
// the rect of the element that was tapped (translateY/scale only — never
// touches layout, so it's safe to run over canvas-backed screens too).
function flipExpand(app, from) {
  const to = app.getBoundingClientRect();
  if (!from || !to.width || !to.height) return;
  const sx = Math.max(0.05, from.width / to.width);
  const sy = Math.max(0.05, from.height / to.height);
  const tx = from.left - to.left;
  const ty = from.top - to.top;
  app.style.transformOrigin = "top left";
  app.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + sx + "," + sy + ")";
  app.style.opacity = "0.55";
  void app.offsetWidth;                       // commit the start frame
  app.style.transition = "transform .28s cubic-bezier(.22,.61,.36,1), opacity .24s ease";
  app.style.transform = "none";
  app.style.opacity = "1";
  window.setTimeout(() => {
    app.style.transition = ""; app.style.transformOrigin = "";
    app.style.transform = ""; app.style.opacity = "";
  }, 320);
}

// =========================================================================
// Title screen — the commercial first impression. The painted background and
// transparent title-logo asset sit over the CSS sky fallback. Hides the dev
// HUD header for a clean opening beat.
// =========================================================================
function renderTitle() {
  state.ui.screen = "title";
  document.body.classList.add("title-mode");
  const app = beginScreen();
  const wrap = el("div", "title-screen");
  wrap.innerHTML = `
    <div class="title-bg"></div>
    <div class="title-stars"></div>
    <div class="title-moon"></div>
    <div class="title-photo">${typeof photoOr === "function" ? photoOr("images/title_bg2.webp?v=1", "") : ""}</div>
    <div class="title-inner">
      <div class="title-head">
        <h1 class="title-logo title-logo--image">
          <span class="title-logo-wrap">
            <img class="title-logo-art" src="images/title_logo2.webp?v=1" width="990" height="643" alt="ミミのドラゴンレース紀行" decoding="async">
          </span>
        </h1>
        <canvas id="title-dragon" class="title-dragon" width="184" height="120"></canvas>
      </div>
      <!-- ★サブタイトルは画像に焼かずHTMLの文字にする。旧ロゴは焼き込みだったため
           明るい背景で沈み、しかも「レベルアップ」だけ芯がほぼ黒で描かれていて
           どこに置いても読めなかった。文字にすれば背景がどう変わっても必ず読める。
           ★置き場所はロゴ直下ではなく画面の下寄り（2026-08-04・実機指摘）。
           ロゴ直下だと空・遠景の城・飛ぶ竜という「絵の主要な部分」を塞いでいた。
           ミミの腿のあたりなら、隠すのは衣装の布だけで済む。 -->
      <p class="title-sub">転生したらバニーガールだった私の<br>汎用スキル《ぱほぱほ》だけが<b>レベルアップ</b>な件</p>
      <div class="title-actions"></div>
    </div>`;
  app.appendChild(wrap);

  // ── 下段：意匠板 → 罫線 → 飾りバー2本（2026-08-04）──────────────────────
  // 以前はここに「意匠板」「素の角丸ピル」「絵文字の丸ボタン」という別々の言語の
  // 3つが並んでいて、せっかくの板が浮いていた。部品シートの罫線とバーで語彙を揃える。
  const acts = wrap.querySelector(".title-actions");
  // ★意匠板（ui_plaque.webp）を敷くので、文字は板の中の面へ寄せるため span で包む
  // ★合図はテキスト、当たりは画面ぜんぶ（タイトル画面の慣例・リサーチ結果）。
  //   文言は世界観に寄せる（本作は「紀行」なので"旅"）。
  const start = el("button", "title-cta", "タップして旅をはじめる");
  const enter = () => window.FirstFlight?.firstTime() ? FirstFlight.show() : renderHome();
  start.onclick = e => { e.stopPropagation(); enter(); };
  acts.appendChild(start);

  acts.appendChild(el("div", "title-rule"));

  const menu = el("div", "title-menu");
  // §40 — 一枚絵を“全景”で鑑賞するモード：テキスト/UIを任意に隠して全画面表示。
  // タップでテキストに戻る。表示専用（状態は変えない）。
  const artBtn = el("button", "title-bar", "");
  artBtn.innerHTML = "<span>イラスト</span>";
  artBtn.onclick = (e) => { e.stopPropagation(); wrap.classList.add("art-only"); };
  menu.appendChild(artBtn);
  // 音量は常設の🔊丸ボタンが担っていたが、意匠の中で浮くのでタイトルでは隠し、ここへ移す。
  const volBtn = el("button", "title-bar", "");
  volBtn.innerHTML = "<span>音量</span>";
  volBtn.onclick = (e) => { e.stopPropagation(); if (typeof showVolumePanel === "function") showVolumePanel(); };
  menu.appendChild(volBtn);
  // 画面合わせ（js/screen_adjust.js）：機種やホーム画面に置いた時期で上下がずれる時に、プレイヤーが合わせる
  if (window.ScreenAdjust) {
    const fitBtn = el("button", "title-bar", "");
    fitBtn.innerHTML = "<span>画面合わせ</span>";
    fitBtn.onclick = (e) => { e.stopPropagation(); ScreenAdjust.open(); };
    menu.appendChild(fitBtn);
  }
  acts.appendChild(menu);
  wrap.appendChild(el("div", "title-artback", "タップでテキストを表示"));
  // ★画面ぜんぶが開始の当たり。ただしイラスト鑑賞中は「戻る」が先＝ここで始めない
  //   （鑑賞に入った直後の指がそのままゲームを始めてしまうのを防ぐ）。
  //   イラスト／音量のバーは自分で stopPropagation するのでここへは来ない。
  wrap.addEventListener("click", () => {
    if (wrap.classList.contains("art-only")) { wrap.classList.remove("art-only"); return; }
    enter();
  });

  // animated pixel-dragon mascot (reuses the race sprite); self-stops on screen change
  const cv = document.getElementById("title-dragon");
  if (cv && cv.getContext && typeof rcDrawDragon === "function") {
    const tctx = cv.getContext("2d");
    let g = 1.7;
    (function frame() {
      if (!document.body.contains(cv)) return;
      // ★省電力（2026-11-14）：一枚絵（.photo-fill）があるあいだ、この竜は CSS で隠れている（display:none）。
      //   隠れていても毎秒60回描き続けていた＝タイトルで待つあいだの無駄な熱。見えないあいだは描かず、0.6秒ごとに見え方だけ確かめる
      //   （絵の読み込みに失敗して竜が表に出たら、その時から動き出す）。
      if (!cv.getClientRects().length) { setTimeout(frame, 600); return; }
      tctx.clearRect(0, 0, cv.width, cv.height);
      g += 0.11;
      rcDrawDragon(tctx, {
        x: cv.width / 2 + 7, y: cv.height / 2 + 28 + Math.sin(g * 0.5) * 5, scale: 1.9, noBuild: true,
        color: "#ffd54a", style: "escape", gait: g, flap: g * 0.6, lean: 0.5, glow: 0.6
      });
      requestAnimationFrame(frame);
    })();
  }
}

// 称号スイッチャー（ホーム左上のプロフィールから）：取得済み（習い事を極めた）称号を
// ホーム表示用に切り替える。表示専用＝着順/オッズ/配当・経済には一切干渉しない。
// 習い事以外で手に入る称号（グルメレースSS／崑崙の旅の記録を全部埋める）。表示専用。
function extraTitles() {
  const p = state.player || {}, out = [];
  try {
    if (p.poroGourmet && p.poroGourmet.rewards && p.poroGourmet.rewards.title) out.push({ id: "t_gourmet", icon: "🍢", title: "グルメの友" });
    if (p.kurashi && p.kurashi.travelOutfit) out.push({ id: "t_konron", icon: "📷", title: "崑崙路の写真家" });
  } catch (e) {}
  return out;
}
function showTitleSwitcher() {
  const p = state.player;
  const as = p.activeSkills || {};
  const earned = (typeof ACTIVE_SKILLS !== "undefined" ? ACTIVE_SKILLS : []).filter(s => (as[s.id] || 0) >= s.levels.length).concat(extraTitles());
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop titlepop");
  const close = () => ov.remove();
  if (!earned.length) {
    box.innerHTML =
      `<div class="navpop-ic">${giRankU()}</div><div class="navpop-t">称号をえらぶ</div>` +
      `<div class="navpop-d">まだ称号がありません。<br>「習い事」を極めるなどで獲得できます。</div>`;
    const btns = el("div", "navpop-btns");
    const cancel = el("button", "navpop-cancel", "閉じる"); cancel.onclick = close;
    const go = el("button", "navpop-go", "習い事へ ▶"); go.onclick = () => { close(); renderActiveSkills(); };
    btns.appendChild(cancel); btns.appendChild(go); box.appendChild(btns);
  } else {
    box.innerHTML =
      `<div class="navpop-ic">${giRankU()}</div><div class="navpop-t">称号をえらぶ</div>` +
      `<div class="navpop-d">ホームに飾る称号を切り替えます。</div>`;
    const list = el("div", "titlepop-list");
    const cur = p.equippedTitle || null;
    const mkRow = (id, label) => {
      const on = (cur === id);
      const b = el("button", "titlepop-row" + (on ? " on" : ""), `<span>${label}</span>${on ? `<span class="titlepop-chk">✓</span>` : ""}`);
      b.onclick = () => {
        p.equippedTitle = id;
        if (typeof saveGame === "function") saveGame();
        close();
        if (typeof updateHeader === "function") updateHeader();
        renderHome();
      };
      return b;
    };
    list.appendChild(mkRow(null, gi("close") + " 称号なし"));
    earned.forEach(s => list.appendChild(mkRow(s.id, `${(typeof mmGi === "function") ? mmGi(s.icon) : s.icon} ${s.title}`)));
    box.appendChild(list);
    const btns = el("div", "navpop-btns");
    const cancel = el("button", "navpop-cancel", "閉じる"); cancel.onclick = close;
    btns.appendChild(cancel); box.appendChild(btns);
  }
  ov.appendChild(box);
  ov.onclick = (e) => { if (e.target === ov) close(); };
  document.body.appendChild(ov);
}

// 🛍️ モール解放判定：レースで初めて的中すると解放（flags.everHit）。既存セーブ救済として
// 単勝勝利歴・衣装の購入/入手歴・着替え歴があれば解放済み扱い（巻き戻さない）。表示専用。
function mallUnlocked() {
  // ★解放条件を「第2話読了」から「ブニクロ普段着が買えるだけ稼いだ」へ変更（ユーザー指示）。
  //   順序が逆転した：旧＝2話→モール／新＝モール→ブニクロ購入→2話。
  //   これで2話の手前に「稼いで、初めて自分の服を買う」という助走区間が生まれる。
  //   ★現在の所持コインではなく maxCoinsReached（史上最高額＝減らない）で見る。
  //     所持額で見ると、服を買った瞬間にモールが閉じるという最悪の挙動になる。
  const p = (state && state.player) || {};
  if ((p.maxCoinsReached || 0) >= ((typeof buniqroPrice === "function") ? buniqroPrice() : 2000) &&
      ((p.completedRaces || 0) >= 2 || (p.flags || {})._unlocked_mall)) return true;
  // 旧仕様で既に開いていたセーブは開いたまま（巻き戻さない）。
  if ((p.flags || {}).mallIntroSeen) return true;
  return !!(typeof getStoryFlag === "function" && getStoryFlag("_chapter_intro_2"));
}

// 👗 初陣祝いVN（サケが『ジャングルバニー』を贈る＝勝負服第一号）。
// ★モールより前に置く（ユーザー指示）。初レースを走り切った時点で、勝敗を問わず1回だけ。
//   モールはまだ開いていないので、台詞で店に言及してはいけない。代わりに「銭が貯まったら
//   ちゃんとした店で選べる」と予告し、モール解放（＝ブニクロが買える額）への動機にする。
// 呼び出し＝結果画面（renderResult）。サケは第1話固定＝最初から登場済みなので門番は素通し。
function sakeOutfitGiftScript(met, observedNames, first) {
  const named = met && observedNames && observedNames.length;
  const shisho = met && typeof getStoryFlag === "function" && getStoryFlag("_event_fired_debt_intro");
  let answer = named ? observedNames.join("と") + "です。ゴールまで、目が離せませんでした！" : "目の前で走ると、紙の名前だけ見ていたときと違いました。";
  if (first && met) {
    const here = first.met ? "朝の" : "";
    const place = first.rank === 1 ? "一着" : first.rank + "着";
    const chase = first.mid > first.rank ? "最後に" + (first.mid - first.rank) + "頭も抜いて、" :
      first.early === 1 && first.rank > 1 ? "最初は先頭だったのに、" : "";
    const tail = !first.betOn ? "……賭けたのは、別の子なんですけど。" :
      first.hit ? "わたしの券、当たったんですっ！" : "外れたのに、まだドキドキしてます。";
    answer = here + first.full + "！　" + chase + place + "でした。" + tail;
  }
  const before = met ? [
    { s: "sake", t: "どの竜が、いちばん気になった？", bg: "images/bg/first_meeting_gate.webp" },
    { s: "mimi", t: answer, e: first?.hit ? "happy" : "default" },
    { s: "sake", t: "いい顔だ。ほら、初陣祝いだ。『ジャングルバニー』。お前の勝負服だぞ。", e: "smile" },
    // 声の台帳が文を拾えるよう、場合分けは台詞ごとに丸ごと書く。
    shisho ? { s: "mimi", t: "スープに、お金に、服まで……。あの、サケさん。師匠って呼んでもいいですか？", e: "panic" }
      : { s: "mimi", t: "え、わたしに……？　今、着てみてもいいですか？", e: "panic" },
    shisho ? { s: "sake", t: "好きにしろ。……袖を通してみろ。", e: "smile" }
      : { s: "sake", t: "ああ。似合うはずだ。", e: "smile" }
  ] : [
    { s: "narrator", t: "レース場の出口で、門前の女がミミに布の包みを差し出した。" },
    { s: "sake", t: "走り切ったな。ほら、初陣祝いだ。" },
    { s: "mimi", t: "え、いただいていいんですか……？", e: "panic" },
    { s: "sake", t: "『ジャングルバニー』。走り出したやつに渡す服だ。まず、それを羽織れ。" }
  ];
  const after = [
    { ...(!met ? { s: "mimi", t: "わあ……！　ありがとうございますっ。" }
      : shisho ? { s: "mimi", t: "わあ……！　どうですか、師匠っ！" }
      : { s: "mimi", t: "わあ……！　どうですか、サケさんっ！" }), e: "happy", bg: "images/bg/first_meeting_gate.webp" },
    { s: "sake", t: "悪くないな。次は自分の稼ぎで、普段着を選びに行くか。", e: "smile" }
  ];
  if (!met) before.concat(after).forEach(line => { if (line.s === "sake") line.name = "門前の女"; });
  return { before, after };
}

const pendingGifts = new WeakSet();
function playSakeOutfitGiftVN(resume=false, loan=false) {
  const recipient = state.player;
  const f = recipient.flags || (recipient.flags = {});
  if (!window.Dialogue || pendingGifts.has(recipient)) return false;
  if (resume ? !f.sakeGiftWaiting : f.sakeGiftSeen) return false;
  if (!(typeof advisorMet === "function" && advisorMet("sake"))) return false;
  pendingGifts.add(recipient);
  // 服の所持はその場で確定。話を聞くか、いつ袖を通すかは別にする。
  if (!resume) {
    f.sakeGiftSeen = true;
    f.sakeGiftWaiting = true;
    if (loan) f.sakeGiftLoan = true;
    if (!Array.isArray(recipient.outfitsWon)) recipient.outfitsWon = [];
    if (!recipient.outfitsWon.includes("jungle")) recipient.outfitsWon.push("jungle");
    if (typeof saveGame === "function") saveGame();
  }
  const met = typeof chapterRead === "function" && chapterRead("1");
  const current = resume ? {} : state.current || {}, entries = current.raceResult?.entries || [];
  const observed = (current.bet?.selections || []).map(id => entries.find(entry => entry.dragon?.id === id)?.dragon.name).filter(Boolean);
  const story = window.FirstFlight;
  const script = sakeOutfitGiftScript(met, observed, story?.run(recipient));
  const before = script.before;
  if (met && story?.runners?.(recipient).length === 8) {
    before[0].action = "出走表を指さす";
    before[0].interlude = "tell";
    before.splice(1,1);
  }
  // 紙を指す → 借用書を見つける → 裏返す。ホームで後から読んでも同じ一場面。
  if (met && f.sakeGiftLoan && story?.storyLoan) {
    const at = before[0].interlude === "tell" ? 1 : 2;
    before[at] = { ...before[at], ...{ s: "sake", t: "よし。これは初陣祝いだ。『ジャングルバニー』。走り出したやつの勝負服だ。" } };
    before.splice(at,0,...story.storyLoan());
  }
  let worn = false;
  function tryOn() {
    if (worn || state.player !== recipient) return;
    worn = true;
    if (!recipient.outfit || recipient.outfit === "sukanpin") {
      if (typeof wearOutfit === "function") wearOutfit("jungle"); else recipient.outfit = "jungle";
    } else if (typeof outfitImg === "function") script.after[0].img = outfitImg("jungle","happy");
    if (typeof saveGame === "function") saveGame();
    try { window.Sfx?.play("unlock"); } catch (_) {}
  }
  before[before.length-1].interlude = "tryOn";
  before[before.length-1].action = "袖を通す";
  const interlude = async key => {
    if (state.player !== recipient) return [];
    if (key === "tell") return [story.answer(await story.point(recipient))];
    if (key === "tryOn") {
      tryOn();
      return script.after;
    }
  };
  Dialogue.play(before, {raceTalkKey:"firstGift",islandPair:true,interlude,folio:story?.slip}).then(()=>{
    pendingGifts.delete(recipient);
    if (state.player !== recipient) return;
    tryOn();
    delete f.sakeGiftWaiting;
    delete f.sakeGiftLoan;
    if (typeof saveGame === "function") saveGame();
    if (state.ui.screen === "result" && typeof rerenderCurrent === "function") rerenderCurrent();
    else if (state.ui.screen === "home") homeQueueArrive({});   // 祝いの話のあとで、紀行を書き始める場面へ
  });
  return true;
}

function restoreSakeGiftOffer() {
  if (!state.player.flags?.sakeGiftWaiting || pendingGifts.has(state.player) ||
      !window.Dialogue?.offerRaceTalk || Dialogue.isFast?.()) return;
  Dialogue.offerRaceTalk(0,()=>playSakeOutfitGiftVN(true));
}

// 🛍️ モール開通のお祝いVN（サケが使い方を解説）。衣装ギフトは初陣祝いへ移したので、
// ここは「約束していた店に、ようやく手が届いた」という到達の一幕に徹する。
// 呼び出し＝モール初訪問時（ui_mall.js）。ホームではVNを出さない鉄則があるため、
// ホーム側は cut-in（progression.js）→「今すぐ見る▸」→ここ、の順で繋ぐ。表示メタのみ・コイン非消費。
function playMallIntroVN() {
  const f = state.player.flags || (state.player.flags = {});
  if (f.mallIntroSeen) return false;
  return !!window.FirstVisits?.arrive("mall");   // 台詞は first_visits.js
}

// 📱 配信モード判定：スマホ購入（第4話マクラ後）で配信ホーム化＝LIVE/視聴者/フォロワー/コメント入力/ハート/
// ギフト/SNSが解禁。それまでは静かモード（立ち絵/独り言/背景/目標/村人の声は残す）。docs/PROGRESSION_DESIGN.md。
// 表示専用＝レース数値に非干渉。
function broadcastOn() {
  return typeof getStoryFlag === "function" && !!getStoryFlag("phoneBought");
}
// 📱 スマホを買って配信を始める＝マクラに背中を押される一幕(VN)→ phoneBought を立てて配信ホーム化
// （LIVE/視聴者/フォロワー/コメント/SNS解禁）。買える額(3千)なら支払い／足りなければマクラが立て替え（無料）。
// ★表示専用＝レース着順/オッズ/配当には非干渉（コインの支払いは衣装購入と同じメタ消費）。docs/PROGRESSION_DESIGN.md
function buyPhoneAndGoLive(pencil = false) {
  if (typeof getStoryFlag === "function" && getStoryFlag("phoneBought")) return;
  const buyer = state.player;
  if (window._phoneBuying && window._phoneBuying.buyer === buyer && window._phoneBuying.flags === buyer.flags) return;
  const sale = { buyer, flags: buyer.flags };
  window._phoneBuying = sale;
  // ここまでの出来事は手帖に。買ったあとの出来事だけが投稿になる（ui_kiko.js のあゆみ）。
  try { GOALS.filter(g => goalDone(g)).forEach(g => _kikoAyumiWhen(g)); } catch (e) {}
  const cost = 3000;
  const afford = (buyer.coins || 0) >= cost;
  const release = () => { if (window._phoneBuying === sale) delete window._phoneBuying; };
  var _finish = function () {
    if (window._phoneBuying !== sale || state.player !== buyer || buyer.flags !== sale.flags || getStoryFlag("phoneBought")) return;
    if (afford !== ((buyer.coins || 0) >= cost)) {
      if (typeof showInfoPopup === "function") showInfoPopup(gi("phone") + " スマホの相談", "所持金が変わりました。いまの条件で、もう一度マクラに相談できます。");
      return;
    }
    if (afford) buyer.coins -= cost;
    if (typeof setStoryFlag === "function") setStoryFlag("phoneBought", true);
    if (typeof saveGame === "function" && saveGame() === false) {
      if (afford) buyer.coins += cost;
      setStoryFlag("phoneBought", false);
      showInfoPopup("スマホの相談","保存できなかったので、受け取り前に戻しました。");
      return;
    }
    try { if (window.Sfx) Sfx.play("legendary"); } catch (e) {}
    // 受け取りの次は、島で撮った写真とさっきの中継。投稿するかどうかは本人が決める。
    if (state.ui?.screen === "chapter_four_journey" && typeof renderChapterFourJourney === "function") {
      renderChapterFourJourney(true);
      snsSyncCamera();
      _igCompose({pencil:pencil===true});
    } else if (typeof renderHome === "function") renderHome();
  };
  if (window.Dialogue && Dialogue.play && typeof STORY_CAST !== "undefined") {
    const script = [
      {s:"makura",e:"smile",bg:"images/bg/studio.webp",t:afford
        ? "配信用のスマホ、これね。三千コイン、確かに受け取ったよ。"
        : "配信用のスマホ、三千コインはあたしが立て替えとく。ごはん代まで使っちゃだめよ。"},
      {s:"mimi",e:"panic",t:"あっ、もうわたしの名前が！　……何を載せたらいいんでしょう？"},
      {s:"makura",e:"smile",t:"ほら、ミミちゃんが一番長く眺めてるの、どの写真？",action:"写真を選ぶ"}
    ];
    try {
      return Dialogue.play(script, { force:true, islandPair:true }).then(_finish, function () {
        if (window._phoneBuying === sale && state.player === buyer && typeof showInfoPopup === "function")
          showInfoPopup(gi("phone") + " スマホの相談", "相談を中断しました。もう一度マクラに会いに行けます。");
      }).finally(release);
    } catch (err) { release(); throw err; }
  }
  try { _finish(); } finally { release(); }
}

// 汎用インフォポップアップ（？ボタン用）：説明はふだん隠し、気になった時だけ読む（オンボーディング方針）。
// onClose（任意）＝閉じた時に1回だけ呼ぶ。スカウト成立→八竜集結VN、配信開通→マクラのツアー等の
// 「ポップの後に続きを再生する」結線が使う（従来は第3引数が黙って無視されていた）。
// action（任意）＝{ label, fn }。渡すと「とじる（脇役）＋その場から行ける主役ボタン」の2択になる。
// ★足した理由（2026-08-01・P-9）：案内文で「◯◯へ行ってね」と書くだけの導線が実際に迷子を生んでいた
//   （空腹ポップが、IA再編で廃止済みの「ホームの🍽ごはん」を案内し続けていた）。
//   文字で行き先を書くくらいなら、その場から行けるようにする。
function showInfoPopup(title, html, onClose, action) {
  // ★会話（VN）の最中に出すと、立ち絵とセリフの上に説明が重なる（実機で確認：初回チュートリアル等）。
  //   会話が閉じるのを待ってから出す（最大20秒で打ち切り＝出し損ねない）。
  if (window.Dialogue && Dialogue.isOpen && Dialogue.isOpen() && !(showInfoPopup._t0 && Date.now() - showInfoPopup._t0 > 20000)) {
    if (!showInfoPopup._t0) showInfoPopup._t0 = Date.now();
    setTimeout(() => showInfoPopup(title, html, onClose, action), 400);
    return;
  }
  showInfoPopup._t0 = 0;
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop infopop");
  box.innerHTML = `<div class="navpop-t">${title}</div><div class="infopop-body">${html}</div>`;
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    ov.remove();
    if (typeof onClose === "function") { try { onClose(); } catch (e) {} }
  };
  const btns = el("div", "navpop-btns");
  if (action && action.label && typeof action.fn === "function") {
    const cancel = el("button", "navpop-x", "とじる"); cancel.onclick = close;   // 脇役＝ガラス
    const go = el("button", "navpop-go", action.label);                          // 主役＝金
    go.onclick = () => { close(); try { if (window.Sfx) Sfx.play("nav"); } catch (e) {} try { action.fn(); } catch (e) {} };
    btns.appendChild(cancel); btns.appendChild(go);
  } else {
    const ok = el("button", "navpop-go", "わかった！"); ok.onclick = close;
    btns.appendChild(ok);
  }
  box.appendChild(btns);
  ov.appendChild(box);
  ov.onclick = (e) => { if (e.target === ov) close(); };
  document.body.appendChild(ov);
}

// 🔊 音量パネル（都度呼び出し）。BGM／効果音の音量スライダー＋ミュート。
// 表示専用＝着順・オッズ・配当には一切非干渉（音だけ）。設定は localStorage に保存。
function showVolumePanel() {
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop vol-panel");
  const isMuted = () => !!(window.Sfx && Sfx.isMuted && Sfx.isMuted());
  const bgmV = Math.round(((window.RaceBgm && RaceBgm.getVolume) ? RaceBgm.getVolume() : 1) * 100);
  const sfxV = Math.round(((window.Sfx && Sfx.getVolume) ? Sfx.getVolume() : 1) * 100);
  const forceOn = !!(window.Sfx && Sfx.isForceSound && Sfx.isForceSound());
  box.innerHTML =
    `<div class="navpop-t">${gi("volume")} 音量</div>` +
    `<div class="vol-mute-row"><span class="vol-mute-lb">${isMuted() ? gi("mute") + " ミュート中" : gi("volume") + " サウンド ON"}</span>` +
      `<button class="set-toggle${isMuted() ? "" : " on"} vol-mute-btn">${isMuted() ? "OFF" : "ON"}</button></div>` +
    `<div class="vol-row"><span class="vol-ic">${gi("waves")}</span><span class="vol-lb">BGM</span>` +
      `<input type="range" class="vol-slider vol-bgm" min="0" max="100" value="${bgmV}"><span class="vol-pct vol-bgm-pct">${bgmV}%</span></div>` +
    `<div class="vol-row"><span class="vol-ic">${gi("volume")}</span><span class="vol-lb">効果音</span>` +
      `<input type="range" class="vol-slider vol-sfx" min="0" max="100" value="${sfxV}"><span class="vol-pct vol-sfx-pct">${sfxV}%</span></div>` +
    `<div class="vol-row"><span class="vol-ic">${gi("comment")}</span><span class="vol-lb">会話の声</span>` +
      `<input type="range" class="vol-slider vol-voice" min="0" max="100" value="${!window.Voice || Voice.preferenceOff() ? 0 : Math.round(Voice.getVolume() * 100)}" aria-label="会話の声の大きさ"><span class="vol-pct vol-voice-pct"></span></div>` +
    // ★端末の消音スイッチとの主導権。Webから消音状態は読めないので「いま消音中」とは出せない。
    //   代わりに、どちらを上位にするかを本人に選ばせる（既定＝端末を尊重）。
    `<div class="vol-row vol-force"><span class="vol-ic">${gi("phone")}</span>` +
      `<span class="vol-lb vol-force-lb">本体が消音でも鳴らす</span>` +
      `<button class="set-toggle${forceOn ? " on" : ""} vol-force-btn">${forceOn ? "ON" : "OFF"}</button></div>` +
    `<div class="vol-note">スマホを消音（マナーモード）にしていると、通常このゲームの音も鳴りません。` +
      `消音のままでも音を聞きたいときは、上を ON にしてください。</div>` +
    `<div class="vol-note">レースの結果・オッズ・配当には影響しません</div>`;
  const btns = el("div", "navpop-btns");
  const ok = el("button", "navpop-go", "とじる"); ok.onclick = () => ov.remove();
  btns.appendChild(ok); box.appendChild(btns);
  ov.appendChild(box);
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);

  const bgmS = box.querySelector(".vol-bgm"), sfxS = box.querySelector(".vol-sfx");
  const bgmP = box.querySelector(".vol-bgm-pct"), sfxP = box.querySelector(".vol-sfx-pct");
  const muteBtn = box.querySelector(".vol-mute-btn");
  const forceBtn = box.querySelector(".vol-force-btn");
  if (forceBtn) forceBtn.onclick = () => {
    const on = !(window.Sfx && Sfx.isForceSound && Sfx.isForceSound());
    if (window.Sfx && Sfx.setForceSound) Sfx.setForceSound(on);
    forceBtn.textContent = on ? "ON" : "OFF";
    forceBtn.classList.toggle("on", on);
    // ONにした直後は「鳴るようになった」ことが分かるよう1音鳴らす（ミュート中は鳴らさない）
    if (on && window.Sfx && Sfx.play && !isMuted()) { try { Sfx.play("click"); } catch (e) {} }
  };
  const voiceS = box.querySelector(".vol-voice"), voiceP = box.querySelector(".vol-voice-pct");
  // 0％まで下げると、声を切る。
  voiceS.oninput = () => { const v = +voiceS.value; syncVoice(); Voice.setOff(!v); if (v) Voice.setVolume(v / 100); };
  // 離した瞬間に、サケのひと言で大きさを確かめられる。
  voiceS.onchange = () => { if (window.Voice && !document.querySelector(".dlg-overlay:not(.hidden)")) Voice.playLine({ s: "sake", t: "講義はしない。まず一回、好きな竜に賭けてこい。……話は、その後だ。" }); };
  function syncVoice() {
    voiceS.disabled = !window.Voice || isMuted();
    voiceP.textContent = +voiceS.value ? voiceS.value + "%" : "OFF";
  }
  const syncMuted = () => { syncVoice(); const m = isMuted(); bgmS.disabled = m; sfxS.disabled = m; box.classList.toggle("vol-muted", m); };
  syncMuted();
  bgmS.oninput = () => { const v = +bgmS.value; bgmP.textContent = v + "%"; if (window.RaceBgm && RaceBgm.setVolume) RaceBgm.setVolume(v / 100); };
  sfxS.oninput = () => { const v = +sfxS.value; sfxP.textContent = v + "%"; if (window.Sfx && Sfx.setVolume) Sfx.setVolume(v / 100); };
  sfxS.onchange = () => { if (window.Sfx && Sfx.play && !isMuted()) Sfx.play("tick"); };  // 離した瞬間に試聴
  muteBtn.onclick = () => {
    const m = !isMuted();
    if (window.Sfx && Sfx.setMuted) Sfx.setMuted(m);
    if (window.RaceBgm && RaceBgm.setMuted) RaceBgm.setMuted(m);
    muteBtn.textContent = m ? "OFF" : "ON";
    muteBtn.classList.toggle("on", !m);
    box.querySelector(".vol-mute-lb").innerHTML = m ? gi("mute") + " ミュート中" : gi("volume") + " サウンド ON";
    if (!m && window.Sfx && Sfx.play) Sfx.play("click");
    syncMuted();
    if (typeof mountVolumeFab === "function") mountVolumeFab();   // FABアイコンも即同期
  };
}
// 🔊 グローバル常設の音量ボタン（全画面で同じ位置＝既存作品の作法／consistent placement）。
// 画面に一つだけ。押しに行く行やボタンを隠さない位置で使い回す。
function mountVolumeFab() {
  let fab = document.getElementById("vol-fab");
  if (!fab) {
    fab = el("button", "vol-fab", gi("volume")); fab.id = "vol-fab"; fab.title = "音量";
    fab.onclick = (e) => { e.stopPropagation(); if (typeof showVolumePanel === "function") showVolumePanel(); };
    (document.getElementById("header") || document.body).appendChild(fab);
  }
  // アイコンは常にミュート状態を映す（🔇のまま🔊表示…の食い違いを防ぐ）
  const _fabM = (window.Sfx && Sfx.isMuted && Sfx.isMuted()) ? "mute" : "volume";
  if (fab.dataset.ic !== _fabM) { fab.innerHTML = gi(_fabM); fab.dataset.ic = _fabM; }
  return fab;
}
// 画面に応じて表示/非表示（beginScreen から毎遷移で呼ぶ）。ホームはナビに⚙️設定（🎚音量）があり
// 下部が密なので隠す。タイトル・レース・物語・結果・設定など他の全画面では表示。
function syncVolumeFab() {
  const fab = mountVolumeFab();
  const screen = state.ui && state.ui.screen;
  // ホーム＝ナビに音量があり下部が密／モール＝没入ミニゲームで戦闘デッキやD-padと重なるため隠す
  // レース中＝操作バーに専用のミュート(.rc-mute)がある＝右下の丸が「全ログ」ボタンに重なるだけなので隠す
  fab.style.display = (screen === "home" || screen === "mall" || screen === "race_run") ? "none" : "flex";
  // 出走表だけ専用見出しに移す。次の画面で app の中身が消える前に共通見出しへ戻す。
  const header = document.getElementById("header");
  if(header && fab.parentNode!==header) header.appendChild(fab);
}

// 💰 お金のしくみ（通貨マップ）：どの数字が何のためにあり、何につながるかを1枚で明示。
// 設計：1通貨1役割／コイン→資産→解放（物語・衣装・お店）の一方向の流れを見せる。
function showMoneyMap() {
  // ★内訳の並びは assets_engine.js の ASSET_PARTS から引く（説明文だけ古くなる事故を防ぐ）。
  const parts = (typeof assetPartsLabel === "function") ? assetPartsLabel() : "コイン＋村＋施設＋暮らし＋名声＋竜";
  // ★救済額も定数から。RESCUE_COINS を触ったら説明文が自動で追従する。
  const r1 = (typeof RESCUE_COINS !== "undefined" && RESCUE_COINS[1]) ? RESCUE_COINS[1] : 300;
  // まだ出会っていない仕組み（モール・配信）の行は、解放されるまで見せない（ネタバレ・情報過多を避ける）。
  const _mallOpen = (typeof mallUnlocked === "function") && mallUnlocked();
  const _bcOn = (typeof broadcastOn === "function") && broadcastOn();
  // 資産は「借金を返し終えて開示される概念」。開示前は資産・解放判定の行を出さない（物語の順番を守る）。
  const _assetsOpen = (typeof assetsConceptOpen !== "function") || assetsConceptOpen();
  showInfoPopup(gi("wallet") + " お金のしくみ", `
    ${_assetsOpen ? `<div class="mm-flow">${giCoinU()} 勝つ → ${gi("landmark")} 育つ → ${gi("unlock")} 解放される</div>` : ""}
    <div class="mm-row"><span class="mm-ic">${giCoinU()}</span><div><b>コイン</b><small>賭けるお金。配当・${(state.player.completedRaces || 0) >= 1 ? "紀行の売上・" : ""}救済で増え、賭け・お買い物で減る。<u>お財布はこれ一つ</u>です。</small></div></div>
    ${_assetsOpen ? `<div class="mm-row"><span class="mm-ic">${gi("landmark")}</span><div><b>資産</b><small>いま持っているものの合計＝${parts}。<u>使えば減り、島に投資すればコインが施設に変わるだけで合計は保たれる</u>。内訳はいつでも開けます。</small></div></div>
    <div class="mm-row"><span class="mm-ic">${gi("unlock")}</span><div><b>解放は「これまでの最高額」で判定</b><small>お話やお店が開く条件だけは、<u>これまでに届いた一番高い資産</u>で見ます。だから資産を使っても、読めた話が読めなくなることはありません。</small></div></div>` : ""}
    <div class="mm-row"><span class="mm-ic">${giRankU()}</span><div><b>ランク</b><small>出走と勝利で昇格。新しいレースが解放される。</small></div></div>
    <div class="mm-row"><span class="mm-ic">${gi("hand")}</span><div><b>救済</b><small>コインが0でも大丈夫。暮らしレベル1で <b>${fmtCoins(r1)}</b> から始まり、暮らしと名声が育つほど増えます。借金ではありません。</small></div></div>
    ${_mallOpen ? `<div class="mm-row"><span class="mm-ic">${gi("bag")}</span><div><b>モールの持ちもの</b><small>お買い物ダンジョンの中だけで使う <b>${gi("coin")}G</b>・<b>${gi("ticket")}チケット</b>・<b>${gi("sparkles")}評判</b>。<u>衣装の購入はコイン</u>で、Gでは買えません。</small></div></div>` : ""}
    ${_bcOn ? `<div class="mm-row"><span class="mm-ic">${gi("eye")}</span><div><b>視聴者・いいね</b><small>配信のにぎわい（飾り）。勝負には影響しない。</small></div></div>` : ""}`);
}

// Minimal-text nav: tapping a menu button opens a small description popup with
// 進む（proceed）/ キャンセル, so the home stays uncluttered but every button explains itself.
function showNavConfirm(icon, title, desc, onGo, goLabel) {
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop");
  box.innerHTML =
    `<div class="navpop-ic">${icon}</div><div class="navpop-t">${title}</div><div class="navpop-d">${desc}</div>` +
    `<div class="navpop-btns"><button class="navpop-cancel">キャンセル</button><button class="navpop-go">${goLabel || "進む ▶"}</button></div>`;
  ov.appendChild(box);
  document.body.appendChild(ov);
  const close = () => ov.remove();
  box.querySelector(".navpop-cancel").onclick = close;
  ov.onclick = (e) => { if (e.target === ov) close(); };
  box.querySelector(".navpop-go").onclick = () => { close(); onGo(); };
}
// データのリセット（取り返しがつかない操作＝ブラウザ標準の confirm ではなくゲーム内の確認で、失うものを明記）
function confirmResetGame() {
  showNavConfirm(`<span class="navpop-warn">${gi("alert")}</span>`, "データをリセット",
    "すべての進行・コイン・衣装・図鑑の記録が消えて、最初からになります。<br><b>元には戻せません。</b>",
    () => {
      resetGame();
      // ★空の記録を残すと「続きがある人」と見なされ、プロローグが始まらない。記録ごと消し、
      //   画面の途中の状態も持ち越さないよう、起動からやり直す（タイトル → プロローグ）。
      //   音量など端末の設定は別の鍵なので残る。
      try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
      location.replace(location.pathname);
    }, "リセットする");
}


// =========================================================================
// §30 — 暮らしと資産 (total-asset / lifestyle) screen.
// Two layers (§9): A. numeric breakdown, B. ミミの生活. Plus story progress +
// the life-asset list (auto-unlocked + purchasable cosmetics). This screen is
// read/cosmetic only — it never changes coins except via an explicit purchase,
// and never touches race results.
// =========================================================================
// =========================================================================
// §38 — 「無心する」演出（破産リカバリー）。ホームの無心ボタンから呼ぶ。受け取る額 =
// calculateRescueCoins（基準の救済額）。額の計算は一切変えず、“受け取り方”を黒背景の
// 「ぱほぱほ。。。」という小芝居にしただけ（着順/オッズ/配当には非干渉）。
// =========================================================================
// ★おなかが空っぽで走れないときの一枚（2026-11-13）。以前は、レースを選び、竜を選び、理由を選び、券を千切る
//   ところまで進んでから「次のレースの前に、ひと休み」で止めていた＝5手ぶんの行き止まり。走れないと分かっているなら、
//   入口で言う（ホームのボタン・結果画面の「次へ」・レース選択・賭け画面）。出走表の下見はできるよう画面は出す。
//   金欠（playerBroke）のときは金欠の一枚が出るので、こちらは出さない。hunger.js を読むだけ。
function hungryNeedsMeal() {
  try {
    if (typeof hungerCanRace !== "function" || hungerCanRace()) return false;
    return !((typeof playerBroke === "function") && playerBroke());
  } catch (e) { return false; }
}
function hungryCtaEl() {
  const free = (typeof hungerFreeMealOk === "function") && hungerFreeMealOk();
  const b = el("button", "broke-cta hungry-cta",
    `<span class="broke-ic">${gi("meal")}</span><span class="broke-tx"><b>おなかが空いて、予想に集中できない</b><small>${free ? "きょうは1品、店のおごりが出ます。" : "ひと皿食べて、次のレースへ。"}</small></span><span class="broke-go">ごはんへ ▸</span>`);
  b.onclick = () => { if(window.JourneyLinks) JourneyLinks.holdSheet(); else renderMeals(); };
  return b;
}

function showMushinOverlay() {
  if (document.getElementById("mushin-ov")) return;
  const ov = el("div", "mushin-overlay"); ov.id = "mushin-ov";
  const amt = (typeof calculateRescueCoins === "function") ? calculateRescueCoins(state, state.player.rank) : 300;
  ov.innerHTML =
    `<div class="mushin-card">` +
      `<div class="mushin-q">村のみんなに……</div>` +
      `<div class="mushin-title">無心する？</div>` +
      // ★「基準額」はゲームの裏側の言葉だった（Codex の通し試験 2026-11-13）。暮らしの言葉で言う。額は読むだけ。
      `<div class="mushin-sub">そっと頭を下げて、少しだけ分けてもらう。<br>みんなが持ち寄ってくれるのは <b>${fmtCoins(amt)}</b> コイン。</div>` +
    `</div>`;
  const card = ov.querySelector(".mushin-card");
  const go = el("button", "mushin-go", gi("hand") + " 無心する");
  go.onclick = () => runMushin(ov, amt);
  card.appendChild(go);
  // ★やめる道も残す（誤タップで開いたとき、無心する以外に出口が無かった）
  const no = el("button", "mushin-no", "やめておく");
  no.onclick = () => ov.remove();
  card.appendChild(no);
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
}

// 黒背景に「ぱほぱほ。。。」を少しずつ出してから、受け取り画面へ。
function runMushin(ov, amt) {
  ov.classList.add("dark");
  // ★ここに立ち絵を出す案（2026-08-05）は試作して撤回した。生成した絵の質が
  //   この場面の静けさに見合わず、暗転＋文字だけのほうが強い。素の暗転を正とする。
  ov.innerHTML = `<div class="mushin-paho" id="mushin-paho"></div>`;
  const box = ov.querySelector("#mushin-paho");
  // ★2回め以降は暗転を短く、タップで先へ（2026-11-13・Codex 3回め §3：村の人が「もう袋に分けてあるよ」と慣れていく横で、
  //   溜めの演出は毎回はじめてと同じ約3秒だった）。初回の静けさはそのまま。
  //   以前は暗転中に地をタップすると窓ごと消え（確認の窓の「外を押すと閉じる」が残っていた）、受け取りの画面を飛ばしていた。
  const repeat = (state.player.brokeCount || 0) >= 1;
  const lines = repeat ? ["ぱほぱほ。。。"] : ["ぱほ。。。", "ぱほぱほ。。。", "ぱほぱほ。。。ぱほぱほ。。。"];
  let i = 0, fin = false;
  const finish = () => { if (fin) return; fin = true; finishMushin(ov, amt); };
  // 「無心する」を押した click がこの窓まで上がってくるので、すぐには付けない（押した瞬間に飛ばさない・二度押しも拾わない）
  ov.onclick = null;
  setTimeout(() => { if (!fin) ov.onclick = () => finish(); }, 350);
  (function step() {
    if (fin) return;
    if (i < lines.length) {
      box.appendChild(el("div", "paho-line", lines[i]));
      try { if (window.Sfx) Sfx.play("tick"); } catch (e) {}
      i++;
      setTimeout(step, 760);
    } else {
      setTimeout(finish, repeat ? 480 : 720);
    }
  })();
}

// ★無心のあとの一往復（2026-11-13）。以前は「ありがとう。…次は、当てる。」の一行だけで、恥ずかしい失敗が
//   額を受け取る手続きに見えていた（Codex の通し試験：救済の通知として受け取った／顔のある反応が無い）。
//   渡す村の人の一言と、ミミの取り繕いを、回数（n＝これで何回め）で変える＝繰り返すほど笑いになる。
//   額が最初の服の3着ぶん以上なら、ミミが額そのものに驚く（1回だけ）。額・回数は読むだけ。ミミは反応するだけ。
function mushinTalk(n, amt) {
  let big = false;
  try {
    const pr = (typeof buniqroPrice === "function") ? buniqroPrice() : 1500;
    big = amt >= pr * 3 && !(state.player.flags || {})._mushinBigSeen;
    if (big && typeof setStoryFlag === "function") setStoryFlag("_mushinBigSeen", true);
  } catch (e) {}
  if (big) return ["ランクが上がりゃ、張る額も上がる。持っていきな。", "こ、こんなに……!?　あの普段着が、三着は買えちゃいますよ!?"];
  if (n <= 1) return ["顔を上げな。腹が減ってちゃ、竜も見えんよ。", "あ、ありがとうございます……！　次は、当てますっ。"];
  if (n === 2) return ["おや、また来たね。……まあ、持っていきな。", "うう、すみません……！　こんどこそ、当てます。……たぶん。"];
  if (n === 3) return ["はいはい。もう袋に分けてあるよ。", "じゅ、準備がいい……！　ありがとうございますっ。"];
  const pool = [
    ["今日は早かったねえ。", "……き、記録、更新です。"],
    ["まいど。", "まいど、じゃないんです……！　でも、ありがとうございますっ。"],
    ["竜より先に、お前さんの顔を覚えたよ。", "こ、光栄……なのかな……。"]
  ];
  return pool[(n - 4) % pool.length];
}

function finishMushin(ov, amt) {
  state.player.coins += amt;                          // 額・計算は不変（基準の救済額）
  state.player.brokeCount = (state.player.brokeCount || 0) + 1;   // 終章伏線：破産回数（救済額には非干渉・演出のみ）
  const _talk = mushinTalk(state.player.brokeCount, amt);
  try { state.ui._walletEvt = { k: "mushin", n: state.player.brokeCount, amt: amt }; } catch (e) {}   // ホームに戻ったときの一言（ui_home.js homeWalletLine）
  // ✍️ 紀行の素材：すっからかんで頭を下げた日も、記事になる（額は読むだけ・書き戻さない）
  try { if (typeof kikoMatPush === "function") kikoMatPush("broke", { amt: amt, n: state.player.brokeCount }); } catch (e) {}
  if (typeof bumpMaxCoins === "function") bumpMaxCoins();
  if (typeof recomputeAssets === "function") recomputeAssets(state);
  if (typeof saveGame === "function") saveGame();
  try { if (window.Sfx) Sfx.play("coin"); } catch (e) {}
  ov.classList.remove("dark"); ov.classList.add("done");
  ov.innerHTML =
    `<div class="mushin-card">` +
      `<div class="mushin-got-ic">${giCoinU("gi-xl")}</div>` +
      `<div class="mushin-got">村のみんなが、そっと握らせてくれた</div>` +
      `<div class="mushin-amt">+${fmtCoins(amt)}<span> コイン</span></div>` +
      `<div class="mushin-talk"><i>村の人</i>「${_talk[0]}」</div>` +
      `<div class="mushin-talk mimi"><i>ミミ</i>「${_talk[1]}」</div>` +
    `</div>`;
  const done = el("button", "mushin-go", "立て直す ▶");
  done.onclick = () => {
    ov.remove();
    if (typeof updateHeader === "function") updateHeader();
    // 終章伏線：破産3回超で「知らないお姉さん」が現れる（VN再生時は内部で renderHome する）。
    if (typeof maybeStrangerCameo === "function" && maybeStrangerCameo()) return;
    renderHome();
  };
  ov.querySelector(".mushin-card").appendChild(done);
}

// §38 — スキルツリー解放カットイン。地味な生活アップグレードを大げさに祝う“ばかばかしさ”。
// 表示専用：状態は一切変えない。約1.1秒で自動消滅／タップで即スキップ。
const LT_CUTIN_LINES = [
  "ミミ、また一歩……！", "これが、再起の証……！", "暮らしが、進化した。", "村が、どよめいた。",
  "伝説は、こうして紡がれる。", "世界が、ミミに気づきはじめる。", "今日も、生きててえらい。", "聖龍も、頷いている。"
];
let _ltCutinTimer = null;
function showLifeCutin(node, award) {
  try {
    const ex = document.getElementById("lt-cutin"); if (ex) ex.remove();
    if (_ltCutinTimer) { clearTimeout(_ltCutinTimer); _ltCutinTimer = null; }
    const branch = (typeof LIFE_BRANCHES !== "undefined") ? LIFE_BRANCHES.find(b => b.id === node.branch) : null;
    const color = (branch && branch.color) || "#e6b24a";
    const sub = award?.quip || LT_CUTIN_LINES[Math.floor(Math.random() * LT_CUTIN_LINES.length)];
    const ov = el("div", "lt-cutin"); ov.id = "lt-cutin";
    ov.style.setProperty("--bc", color);
    ov.innerHTML =
      `<div class="lt-cutin-flash"></div><div class="lt-cutin-lines"></div>` +
      `<div class="lt-cutin-band"><div class="lt-cutin-inner">` +
        `<div class="lt-cutin-ic">${((e,fb)=>{const r=(typeof mmGi==="function")?mmGi(e,"gi-xl"):"";return /<svg/.test(r)?r:gi(fb,"gi-xl");})(node.icon,"sprout")}</div>` +
        `<div class="lt-cutin-tx">` +
          `<div class="lt-cutin-kicker">${award?.at ? gi("sprout")+" "+award.at : branch ? ((typeof mmGi==="function"&&/<svg/.test(mmGi(branch.icon)))?mmGi(branch.icon):gi("sprout")) + " くらしツリー（" + branch.name + "）解放！" : gi("sprout") + " くらしツリー解放！"}</div>` +
          `<div class="lt-cutin-title">${node.title}</div>` +
          `<div class="lt-cutin-sub">${sub}</div>` +
        `</div>` +
      `</div></div>`;
    ov.onclick = () => { if (_ltCutinTimer) { clearTimeout(_ltCutinTimer); _ltCutinTimer = null; } ov.remove(); };
    document.body.appendChild(ov);
    try { if (window.Sfx) Sfx.play("unlock"); } catch (e) {}
    // 🎉 S5：くらしツリーの取得/授与にも小さめの祝祭（カットインと同時・別レイヤ）
    try { if (typeof celebrate === "function") celebrate("grant", { y: window.innerHeight * 0.5 }); } catch (e) {}
    _ltCutinTimer = setTimeout(() => {
      const o = document.getElementById("lt-cutin");
      if (o) { o.classList.add("out"); setTimeout(() => { if (o) o.remove(); }, 260); }
      _ltCutinTimer = null;
    }, 2400);   // ★1150→2400ms（2026-08-03 実機指摘「クリックする前に消えて読めない」。見た目は不変・タップ即閉じは維持）
  } catch (e) {}
}

// 第5話「セレスティアの神眼」開眼カットイン。生命淘汰の神眼が開く荘厳な一枚（表示専用＝状態は一切変えない）。
// 約2.6秒で自動消滅／タップで即スキップ。showLifeCutin と同じ流儀（body直下オーバーレイ・SFX・自動消滅）。
let _sgCutinTimer = null;
function playShinganCutin() {
  try {
    const ex = document.getElementById("sg-cutin"); if (ex) ex.remove();
    if (_sgCutinTimer) { clearTimeout(_sgCutinTimer); _sgCutinTimer = null; }
    const ov = el("div", "sg-cutin"); ov.id = "sg-cutin";
    ov.innerHTML =
      `<img class="sg-celestia" src="images/cast/stand/celestia_serious.webp" alt="神眼を開くセレスティア" onload="this.parentNode.classList.add('has-celestia')" onerror="this.remove()">` +
      `<div class="sg-flash"></div><div class="sg-rays"></div>` +
      `<div class="sg-meteors"><i></i><i></i><i></i></div>` +
      `<div class="sg-eye-wrap"><div class="sg-eye"><div class="sg-iris"><div class="sg-pupil"></div></div></div><div class="sg-ring"></div></div>` +
      `<div class="sg-text"><div class="sg-kicker">${_castGi("☄")} 生命淘汰の神眼</div><div class="sg-title">開 眼</div>` +
        `<div class="sg-sub">一着でゴールする竜が、視える</div></div>` +
      `<div class="sg-skip">タップでスキップ</div>`;
    const close = () => {
      if (_sgCutinTimer) { clearTimeout(_sgCutinTimer); _sgCutinTimer = null; }
      const o = document.getElementById("sg-cutin");
      if (o) { o.classList.add("out"); setTimeout(() => { if (o) o.remove(); }, 320); }
    };
    ov.onclick = close;
    document.body.appendChild(ov);
    try { if (window.Sfx) Sfx.play("legendary"); } catch (e) {}
    _sgCutinTimer = setTimeout(close, 2600);
  } catch (e) {}
}

// §30/§38 — 暮らしと資産：総資産から貯まる「暮らしポイント」を生活の方向（食/住/装/移/遊/格）に
// 振り分けて、約200の生活アップグレードを解放していく“くらしスキルツリー”。完全に表示専用のメタ進行で、
// コイン・着順・オッズ・配当・賭け経済には一切触れない。

// 章の“予告用”タイトル。章題そのものに顧問の名が入っている（例「第5話　セレスティアの神眼」）ので、
// まだ出会っていない相手の章は章番号だけに伏せる（R7＝予告はしてよいが固有名は出さない）。読めば本来の章題に戻る。
function chapterTeaseTitle(ch) {
  if (!ch) return "";
  const met = (typeof advisorMet === "function") && advisorMet(ch.cast);   // fail-closed：判定できなければ伏せる
  if (met) return ch.title || ("物語 " + ch.id);
  return ch.id === "ED" ? "エンディング" : "第" + ch.id + "話";
}

// =========================================================================
// Story-unlock popup (a) — shown when a 総資産 threshold is crossed during a
// race. Reuses the same CG placeholder slot. `chapters` is an array; it chains
// via 次へ so multiple unlocks in one race show one after another.
// =========================================================================
// ★撤去（2026-07）：レース直後の全画面解放モーダル showStoryUnlock は「いきなり出て雑」（ユーザー指摘）のため廃止。
//   解放告知は結果明細の1行＋物語ナビ🆕バッジ＋次のホーム到着のカットイン（progression.js _showStoryCutin）へ。
//   関連CSS（.story-unlock-*/.su-*/.story-cg-*）は現状未使用だが、.story-cg-art/.su-cast-sym の一部が
//   .consult-port と同じセレクタを共有するため style.css には残置（呼び出しの復活は禁止）。

// (b) advisor "voice" element for a gameplay screen, or null if none met yet.
//   context "race"   → most-advanced race advisor met (Sake→Mizu→Makura→Celestia)
//   context "assets" → Sumika (lifestyle / 総資産)
function advisorVoiceEl(context) {
  const order = context === "assets" ? ["sumika"] : ["celestia", "makura", "mizu", "sake"];
  let key = null;
  for (const k of order) { if (STORY_RACE_VOICE[k] && (typeof advisorMet === "function") && advisorMet(k)) { key = k; break; } }   // ★BUGFIX：既読も要る／fail-closed：判定できなければ喋らせない
  if (!key) return null;
  const c = STORY_CAST[key];
  const box = el("div", "card advisor-voice");
  box.style.setProperty("--cg", c.color);
  box.innerHTML =
    `<span class="av-sym">${c.symbol}</span>` +
    `<span class="av-body"><span class="av-name">${c.name}<small>（${c.tag}）</small></span>` +
    `<span class="av-line">${storyVoiceLine(key, context === "assets" ? "assets" : "race")}</span></span>`;
  return box;
}

// Image drop-in (1)(2): returns `fallbackHTML` plus an <img> that loads a real
// asset from `src` if present (fades in over the fallback) and removes itself on
// 404 so only the placeholder shows. See images/README.md for the convention.
function photoOr(src, fallbackHTML) {
  return fallbackHTML +
    `<img class="photo-fill" alt="" loading="lazy" decoding="async" src="${src}" onload="this.classList.add('loaded')" onerror="this.remove()">`;
}

// =========================================================================
// (3) Celestia's 神眼 — opt-in consult on the race-detail screen.
// 解放＝総資産1億 か、または「救済」＝破産3回超で“知らないお姉さん”に出会う（js/epilogue_engine.js）。
// 1着を教える代わりに、答えが知れ渡り、その竜の**単勝も複勝も実際の馬券どおり最低の1.1倍**まで弾ける。
// 着順は不変・プレイヤー任意・1レースのみ＝[[race-math-immutable]]の“意図された唯一の例外”。
// ＝「教わった1頭を単勝/複勝で1.1倍は確実に取れる」(救済) かつ「知るだけでは大きく勝てない」(教訓)。
// =========================================================================
function applyCelestiaCollapse(oddsResult, dragonId) {
  const od = oddsResult.oddsData.find(o => o.dragonId === dragonId);
  if (od) {
    od.winOdds = 1.1;                              // 単勝＝最低1.1倍（実際の馬券の最低配当）
    od.placeOdds = Math.min(od.placeOdds, 1.1);    // 複勝＝最低1.1倍まで弾ける
    od._celestia = true;
  }
}
function consultCelestia() {
  const c = state.current;
  if (!c || c._celestiaRevealed || celestiaIsResting()) return;
  if (!c._fixedResult) c._fixedResult = runRace(c.race, c.trialForms);  // fix the result so the reveal is TRUE and the race plays to it
  const winId = c._fixedResult.entries[0].dragon.id;
  applyCelestiaCollapse(c.oddsResult, winId);   // 単勝・複勝とも最低1.1倍へ
  c._celestiaRevealed = winId;
  renderRaceDetail(c.race, { consultation: true });
  revealAdvice(document.querySelector(".celestia-box.revealed"));
}
// 相談を開いたとき、答えが画面下の購入欄に隠れた分だけ送る。
function returnToRunners() {
  const runner = document.querySelector(".bet-pick-card.selected") || document.querySelector(".bet-tabs");
  runner?.scrollIntoView({block:"center"});
}
function revealAdvice(box) {
  if (!box) return;
  requestAnimationFrame(() => {
    if (!box.isConnected || state.ui.screen !== "race_detail") return;
    const dock = document.querySelector(".bd-slip");
    const limit = Math.min(innerHeight, dock?.getBoundingClientRect().top ?? innerHeight) - 10;
    const rect = box.getBoundingClientRect();
    const top = document.querySelector(".bd-head")?.getBoundingClientRect().bottom || 0;
    const tabs = box.closest(".advisor-hub")?.querySelector(".adv-tabs");
    const first = tabs?.getBoundingClientRect().top ?? rect.top;
    // タブを全て残すと、背の低い画面で「自分で選ぶ」まで投票欄の裏に潜る。
    // 収まらない時は返事の先頭を優先する。詳しい長文も冒頭から読める位置へ。
    const start = rect.bottom - first <= limit - top - 7 ? first : rect.top;
    const delta = Math.min(rect.bottom - limit, start - top - 7);
    if (delta > 0 || rect.top < top) scrollPlayAreaBy(delta > 0 ? delta : rect.top-top-7);
  });
}
// 町に残ったあと、彼女から新しい一着を聞くことはできない。発券中の一戦だけは表示を保つ。
function celestiaIsResting() {
  if (state.current?._celestiaRevealed) return false;
  const f = state.player?.shingan?.festival;
  return !!(state.player?.flags?.gameCleared || (typeof getStoryFlag === "function" && getStoryFlag("gameCleared")) ||
    (f?.active?.rules === 3 && f.active.receipt?.success && ["dawn","pier"].includes(f.story?.step)));
}
function celestiaSectionEl() {
  const c = state.current;
  if (!c?.race || celestiaIsResting()) return null;
  const revealed = (typeof advisorMet === "function") && advisorMet("celestia");   // 第5話で正体判明＝本名・☄️・「神眼」解禁
  const stranger = (typeof castStrangerSeen === "function") && castStrangerSeen();
  if (!revealed && !stranger) return null;   // まだ出会っていない
  const sym = (typeof castSymbolSafe === "function") ? castSymbolSafe("celestia") : "🌌";
  const who = String((typeof castNameSafe === "function") ? castNameSafe("celestia") : "あのお姉さん").split("・")[0];
  const box = el("div", "card celestia-box");
  box.style.setProperty("--cg", revealed ? castColorSafe("celestia") : "#7a6aa0");
  if (c._celestiaRevealed) {
    const win = DRAGONS.find(d => d.id === c._celestiaRevealed);
    const nm = win ? win.name : "？";
    box.classList.add("revealed");
    box.innerHTML =
      `<div class="cel-head">${_castGi(sym)} ${who}</div>` +
      `<div class="cel-reveal">「一着は、<b>${nm}</b>だよ」</div>` +
      '<div class="cel-warn">みんながこの子に賭けて、単勝も複勝も <b>1.1倍</b>。</div>';
    const find = el("button", "cel-ask cel-find", nm + "の出走欄へ　↑");
    find.onclick = () => {
      const target = document.querySelector(".bet-pick-card.cel-named");
      if (!target) return;
      target.scrollIntoView({block:"center"});
      target.querySelector(".bp-pick")?.focus({preventScroll:true});
    };
    box.appendChild(find);
  } else {
    box.classList.add("cel-open");
    box.innerHTML =
      `<div class="cel-head">${_castGi(sym)} ${who}</div>` +
      '<div class="cel-reveal">「みんなにも聞こえちゃうよ。それでも、聞く？」</div>' +
      '<div class="cel-warn">教わった竜の単勝・複勝は <b>1.1倍</b> になります。</div>';
    const row = el("div", "cel-choice");
    const yes = el("button", "cel-ask", "一着を聞く");
    yes.onclick = () => { if (box.isConnected && !celestiaIsResting()) consultCelestia(); };
    const no = el("button", "cel-ask ghost", "自分で選ぶ");
    no.onclick = () => {
      box.closest(".advisor-hub")?.querySelector('.adv-tab[data-key="celestia"]')?.click();
      returnToRunners();
    };
    row.append(yes, no); box.appendChild(row);
  }
  return box;
}

// =========================================================================
// Story screen (specs 31–34): a chapter reader with a 一枚絵CG placeholder slot
// per chapter (themed by the introduced advisor; ready to drop real art into
// later) + the long「件。」chapter text. Read/cosmetic only — gated by asset
// level, never touches race math.
// =========================================================================
// §40 — ストーリー一枚絵の全画面ビューア。CGを全景(contain)で見せ、ADV風のテキストを
// 任意に表示/非表示できる（画面タップで切替）。表示専用：状態・物語進行は変えない。
function showStoryArt(ch) {
  if (!ch) return;
  const ex = document.getElementById("story-viewer"); if (ex) ex.remove();
  const cast = (typeof STORY_CAST !== "undefined") ? STORY_CAST[ch.cast] : null;
  const ov = el("div", "story-viewer"); ov.id = "story-viewer";
  if (cast) ov.style.setProperty("--cg", cast.color);
  // ★ここは「絵を見る」場所。本文は置かない。
  //   以前は 562字の本文を 13.5px・max-height:36vh のスクロール箱に詰めていて、
  //   小さな字＋縦スクロールで読みにくかった（ユーザー指摘：スクロールバー出てる）。
  //   本文を読むのは全画面リーダー（story_reveal.js）と記事ページの役目。
  //   ここには絵と、その場面の一行だけを置き、読み直しはボタンから渡す。
  ov.innerHTML =
    `<div class="sv-art">${typeof photoOr === "function" ? photoOr(storyArtPath(ch.id, "thumbnail"), `<span class="sv-sym"><span class="st-seal">${_castGi(cast ? cast.symbol : "🐲")}</span></span>`) : ""}</div>` +
    `<div class="sv-textbox">` +
      `<div class="sv-title">${ch.title || ""}${cast ? ` <span class="sv-cast">— ${cast.name}</span>` : ""}</div>` +
      (ch.scene ? `<div class="sv-scene">${ch.scene}</div>` : "") +
      `<button class="sv-reread">${gi("book")} 本文をもう一度読む</button>` +
    `</div>` +
    `<div class="sv-hint">画面タップで テキスト表示/非表示</div>` +
    `<button class="sv-close" aria-label="閉じる">×</button>`;
  const toggle = () => ov.classList.toggle("text-hidden");
  ov.querySelector(".sv-art").onclick = toggle;
  ov.querySelector(".sv-textbox").onclick = (e) => { e.stopPropagation(); toggle(); };
  ov.querySelector(".sv-close").onclick = (e) => { e.stopPropagation(); ov.remove(); };
  const rr = ov.querySelector(".sv-reread");
  if (rr) rr.onclick = (e) => {
    e.stopPropagation();
    ov.remove();
    if (typeof srOpenReader === "function") srOpenReader(ch, () => {});
  };
  document.body.appendChild(ov);
}

// 物語の表示タイトル＝キャラクター名（エンディングだけ「エンディング」のまま）。
function chapterDisplayTitle(ch) {
  if (ch.id === "ED") return "エンディング";
  const c = STORY_CAST[ch.cast];
  return (c && c.name) || ch.title;
}

// §09 §24 V1 Village screen
function renderVillage() {
  state.ui.screen = "village";
  runEventHooks("onVillageUpdate", { villageLevel: state.player.villageLevel });
  const app = beginScreen();
  app.classList.add("lv-page", "vil-page");   // 暮らしの一員＝琥珀の部屋。村は写真の牧場を頭に置く（2026-12-09）
  const v = state.player.village || { level: 1, name: "竜の村", facilities: {}, unlockedDragonIds: [] };
  // いま実際に受け取れる額（最大の賭け金の5回ぶんまで・assets_engine.js）。下の「道のり」は表の基準額のまま。
  const rescue = (typeof calculateRescueCoins === "function") ? calculateRescueCoins(state, state.player.rank) : (RESCUE_COINS[v.level] || 300);
  const villMult = VILLAGE_MULT[v.level] || 1.0;
  app.appendChild(el("h2", null, "暮らしの拠点"));   // 村名は下のヒーローに出す（見出しと二重にしない）

  // 村ヒーロー：名前＋レベル＋一言
  const hero = el("div", "card vil-hero vil-hero--photo");
  hero.innerHTML =
    `<div class="vil-hero-ph" aria-hidden="true"></div>` +
    `<div class="vil-hero-top"><div class="vil-hero-id"><div class="vil-name">${v.name}</div>` +
      `<div class="vil-sub">ミミと竜たちが暮らす、再起の拠点。</div></div>` +
      `<div class="vil-lv"><span>暮らしLv</span><b>${v.level}</b></div></div>`;
  app.appendChild(hero);

  // 村の効果（救済・賭金倍率・解放竜）をタイルで
  const stats = el("div", "vil-stats");
  const stat = (ic, k, val, sub) =>
    `<div class="vil-stat"><div class="vil-stat-ic">${ic}</div><div class="vil-stat-k">${k}</div>` +
    `<div class="vil-stat-v">${val}</div><div class="vil-stat-s">${sub}</div></div>`;
  stats.innerHTML =
    stat(gi("hand"), "救済コイン", fmtCoins(rescue), "破産時に支給") +
    stat(gi("target"), "賭金倍率", "×" + villMult.toFixed(1), "上限が広がる") +   // 下の「道のり」と同じ小数1桁表記
    stat(gi("dragon"), "解放した竜", `${(v.unlockedDragonIds || []).length}/${DRAGONS.length}`, "図鑑と連動");
  app.appendChild(stats);

  // ── 村レベルの道のり ──────────────────────────────────────────────
  // ★ここには以前「村の施設」6枠（竜見せ広場・予想新聞社・応援席・ライダー詰所・
  //   竜舎・交換所）が灰色で並び、下に「順次アップデート」と書いてあった。
  //   実際には施設の値を0から上げるコードがどこにも無く、永久に「未解放」だった
  //   （ユーザー指摘：これは貼ってフラグの残りですかね？ なぜ放置されてるの？）。
  //   初期構想の名残で、ゲームはその後スカウト・モール・暮らしへ育っている。
  //   開かない扉を6つ見せるより、<実際に動いている>村レベルの伸びと、
  //   次のレベルで本当に変わる数値を見せる。数値は既存の表そのまま（表示だけ）。
  const nextLv = v.level + 1;
  const need = v.level * 100;                 // state.js gainVillageExp と同じ式
  const have = Math.max(0, Math.min(need, v.exp || 0));
  const pct = need > 0 ? Math.round(have / need * 100) : 100;
  app.appendChild(el("div", "as-sec", "村の育ち"));
  const road = el("div", "card vil-road");
  if (v.level >= 10) {
    road.innerHTML =
      `<div class="vil-road-top"><b>暮らしLv 10</b><span>ここまで</span></div>` +
      `<div class="vil-road-bar"><i style="width:100%"></i></div>` +
      `<div class="vil-road-note">村はもう満ちている。あとは、走るだけ。</div>`;
  } else {
    road.innerHTML =
      `<div class="vil-road-top"><b>Lv ${v.level} → ${nextLv}</b><span>${have} / ${need}</span></div>` +
      `<div class="vil-road-bar"><i style="width:${pct}%"></i></div>` +
      `<div class="vil-road-next">` +
        `<div class="vil-road-cell"><span>${gi("hand")} 救済コイン</span>` +
          `<b>${fmtCoins(RESCUE_COINS[v.level] || 300)} → ${fmtCoins(RESCUE_COINS[nextLv] || 0)}</b></div>` +
        `<div class="vil-road-cell"><span>${gi("target")} 賭金倍率</span>` +
          // 「×2 → ×3」と「×1 → ×1.5」が混ざると桁が揃わないので小数1桁で固定
          `<b>×${(VILLAGE_MULT[v.level] || 1.0).toFixed(1)} → ` +
          `×${(VILLAGE_MULT[nextLv] || 1.0).toFixed(1)}</b></div>` +
      `</div>` +
      `<div class="vil-road-note">村は<b>的中</b>で育つ。上のランクほど大きく伸びる。</div>`;
  }
  app.appendChild(road);

  const actions = el("div", "actions");
  const home = el("button", "secondary", "ホームへ"); home.onclick = renderHome;
  actions.appendChild(home);
  app.appendChild(actions);
}

// 専用画面：設定（旧・竜の村の枠）。サウンド／情報量／村のようす／データをまとめる。表示・設定のみ。
function renderSettings() {
  state.ui.screen = "settings";
  const app = beginScreen();   // 上部に「← ホーム」
  const _setH = el("h2", null, "設定");
  // 見出しを7回タップ＝開発者モードの切り替え（隠し扉。1.5秒あくと数え直し）
  let _taps = 0, _tapAt = 0;
  _setH.onclick = () => {
    const now = Date.now(); if (now - _tapAt > 1500) _taps = 0; _tapAt = now;
    if (++_taps < 7) return;
    _taps = 0;
    const on = !devModeOn(); setDevMode(on);
    if (!on) { state.ui.debug = false; const cb = document.getElementById("debug-toggle"); if (cb) cb.checked = false; }
    if (typeof flashShareToast === "function") flashShareToast(on ? "🛠 開発者モード ON" : "開発者モード OFF");
    renderSettings();
  };
  app.appendChild(_setH);

  // サウンド ON/OFF（効果音・歓声・BGM をまとめて切替）
  const muted = !!(window.Sfx && Sfx.isMuted && Sfx.isMuted());
  const sound = el("div", "set-row",
    `<span class="set-ic">${gi(muted ? "mute" : "volume")}</span>` +
    `<span class="set-tx"><span class="set-nm">サウンド</span><span class="set-sub">効果音・歓声・BGM</span></span>`);
  const sBtn = el("button", "set-toggle" + (muted ? "" : " on"), muted ? "OFF" : "ON");
  sBtn.onclick = () => {
    const m = !(window.Sfx && Sfx.isMuted && Sfx.isMuted());
    if (window.Sfx && Sfx.setMuted) Sfx.setMuted(m);
    if (window.RaceBgm && RaceBgm.setMuted) RaceBgm.setMuted(m);
    if (!m && window.Sfx && Sfx.play) Sfx.play("click");
    renderSettings();
  };
  const volBtn = el("button", "set-toggle on set-vol-open", gi("volume") + " 音量");
  volBtn.onclick = () => { if (typeof showVolumePanel === "function") showVolumePanel(); };
  sound.appendChild(volBtn);
  sound.appendChild(sBtn);
  app.appendChild(sound);

  // 画面合わせ（js/screen_adjust.js）：上下のずれ・切れ・余白をプレイヤーが合わせる。既定は何もしない
  if (window.ScreenAdjust) {
    const fit = el("div", "set-row",
      `<span class="set-ic">${gi("ruler")}</span>` +
      `<span class="set-tx"><span class="set-nm">画面合わせ</span><span class="set-sub">上下が切れる・余る時に</span></span>`);
    const fitBtn = el("button", "set-toggle on", "調整");
    fitBtn.onclick = () => ScreenAdjust.open();
    fit.appendChild(fitBtn);
    app.appendChild(fit);
  }

  // 情報量（ヘッダのセレクタと同じ設定。簡易/標準/詳細/エキスパート）
  app.appendChild(el("div", "as-sec", "情報量（表示する数値の多さ）"));
  const INFO = [["simple", "簡易"], ["standard", "標準"], ["advanced", "詳細"], ["expert", "エキスパート"]];
  const seg = el("div", "set-seg");
  INFO.forEach(pair => {
    const b = el("button", "set-seg-b" + (state.ui.infoLevel === pair[0] ? " on" : ""), pair[1]);
    b.onclick = () => {
      state.ui.infoLevel = pair[0];
      if (typeof saveGame === "function") saveGame();
      const sel = document.getElementById("info-level"); if (sel) sel.value = pair[0];
      renderSettings();
    };
    seg.appendChild(b);
  });
  app.appendChild(seg);
  // いま選んでいる段階で何が増えるか（buildDragonPanel のタブ／答え合わせの分析節と一致させる）
  const INFO_DESC = {
    simple: "出走表と、勝因・ペースだけ。数字は最小限。",
    standard: "＋試走タブ。答え合わせに人気竜の分析・妙味・賭けの評価。",
    advanced: "＋妙味タブ。答え合わせにスタミナ・天候の読み。",
    expert: "＋上位3頭の「強さの内訳」（基礎力〜運まで全部）。"
  };
  app.appendChild(el("div", "as-hint2", INFO_DESC[state.ui.infoLevel] || ""));

  // ★撤去（2026-07-31・IA整理）：ここにあった「竜の村のようす」カード（救済・賭金倍率・解放竜）は
  //   暮らし画面の「🏅 暮らしレベル」カードと同じ内容の重複表示だった。もともと村画面が
  //   孤立していたので設定に入口を足した応急処置だったが、暮らしが正面の置き場所になったので不要。
  //   村のフル画面（施設ロードマップ）へは 暮らし → 🏘️竜の村 から入る。

  // 予想入門・ヘルプ（ホームのナビから移設＝ここから開く）
  if (typeof renderHelp === "function") {
    app.appendChild(el("div", "as-sec", "予想入門・ヘルプ"));
    const help = el("div", "set-data");
    const bHelp = el("button", "secondary", gi("book") + " 予想入門をひらく"); bHelp.onclick = () => renderHelp();
    help.appendChild(bHelp);
    app.appendChild(help);
  }

  // データ
  app.appendChild(el("div", "as-sec", "データ"));
  const data = el("div", "set-data");
  const bTitle = el("button", "secondary", gi("home") + " タイトルへ"); bTitle.onclick = () => renderTitle();
  const bReset = el("button", "set-danger", gi("refresh") + " リセット");
  bReset.onclick = () => confirmResetGame();
  data.appendChild(bTitle); data.appendChild(bReset);
  app.appendChild(data);
  // 版数＝index.html の ?v=（不具合報告のとき「どの版か」がわかるように。スマホのキャッシュ確認にも）
  try {
    const _sv = document.querySelector('script[src*="?v="]');
    const _v = _sv ? (_sv.getAttribute("src").split("?v=")[1] || "") : "";
    if (_v) app.appendChild(el("div", "set-ver", `版 ${_v}`));
  } catch (e) {}

  // 🛠 デバッグ（実機=スマホでも使えるよう設定内に常設。ヘッダのチェックと同期）
  // ここでの操作は所持コイン/所持品/ランク等のメタ操作のみ＝レースの着順・オッズ・配当計算には一切触れない。
  // ★開発者だけの隠し扉（2026-09-24）：普段はこの欄ごと出さない＝プレイヤーがコイン付与などを触れない。
  //   出し方＝URL に ?debug=1 を付けて開く／この画面の見出し「⚙️ 設定」を7回タップ（nav.js devModeOn）。
  if (devModeOn() || state.ui.debug) {
  app.appendChild(el("div", "as-sec", "デバッグ"));
  const dbgRow = el("div", "set-row",
    `<span class="set-ic">${gi("settings")}</span><span class="set-tx"><span class="set-nm">デバッグモード</span><span class="set-sub">開発用ツール（コイン付与など）を表示</span></span>`);
  const dBtn = el("button", "set-toggle" + (state.ui.debug ? " on" : ""), state.ui.debug ? "ON" : "OFF");
  dBtn.onclick = () => {
    state.ui.debug = !state.ui.debug;
    const cb = document.getElementById("debug-toggle"); if (cb) cb.checked = state.ui.debug;
    if (typeof saveGame === "function") saveGame();
    renderSettings();
  };
  dbgRow.appendChild(dBtn);
  app.appendChild(dbgRow);
  if (state.ui.debug) {
    // =====================================================================
    // ★デバッグ盤の整理（2026-08-01・F3）— docs/CHAPTER_STATE_DESIGN.md
    // =====================================================================
    // 以前は「足した順」に並んだ平らなボタン列で、いちばん要る情報＝**いま自分が
    // どの状態にいるか**が画面に無かった。用途で4つに分ける：
    //   ① いまの状態（現在章・整合・主要な数値）… まずこれを見る
    //   ② 章へジャンプ                       … 状態を作る
    //   ③ 数値をいじる／山場へ直行             … 部分的に作る
    //   ④ 診断（🩺レスポンシブ・章の整合）／画面ジャンプ
    // すべてメタ操作＝レースの着順・オッズ・配当には触れない。

    // ── ① いまの状態 ──────────────────────────────────────────────
    if (typeof chapterVerifyAll === "function") {
      app.appendChild(el("div", "as-sec", "① いまの状態"));
      const rep = (function () { try { return chapterVerifyAll(); } catch (e) { return { current: "?", problems: ["診断に失敗: " + e.message] }; } })();
      const meta = (typeof chapterMeta === "function") ? chapterMeta(rep.current) : null;
      const p = state.player || {};
      const peak = (typeof assetsPeak === "function") ? assetsPeak(state) : (p.assetsPeak || 0);
      const bad = rep.problems && rep.problems.length;
      const now = el("div", "set-dbgnow" + (bad ? " ng" : ""));
      now.innerHTML =
        `<div class="set-dbgnow-h">${bad ? "⚠️" : "✅"} 現在章：<b>${meta ? meta.title : rep.current}</b>` +
          (rep.devJumped ? ` <span class="set-dbgnow-tag">開発ジャンプ済み</span>` : "") + `</div>` +
        `<div class="set-dbgnow-g">` +
          `<span>🪙 ${fmtCoins(p.coins || 0)}</span>` +
          `<span>🏦 到達最高 ${fmtCoins(peak)}</span>` +
          `<span>🏅 ランク ${p.rank || 1}</span>` +
          `<span>🐲 ${p.completedRaces || 0}走 / ${p.wins || 0}勝</span>` +
          `<span>🌳 暮らしLv ${p.villageLevel || (p.village && p.village.level) || 1}</span>` +
          `<span>🍖 おなか ${(typeof hungerGet === "function") ? hungerGet() : "-"}</span>` +
        `</div>` +
        (bad
          ? `<div class="set-dbgnow-p">` + rep.problems.map(s => `<div>・${String(s).replace(/</g, "&lt;")}</div>`).join("") + `</div>`
          : `<div class="set-dbgnow-ok">整合：問題なし</div>`);
      app.appendChild(now);
    }

    // ── ② 章へジャンプ ────────────────────────────────────────────
    if (typeof CHAPTERS !== "undefined" && typeof chapterApply === "function") {
      app.appendChild(el("div", "as-sec", "② 章へジャンプ"));
      const chg = el("div", "set-jump");
      CHAPTERS.forEach(c => {
        const b = el("button", "set-jump-b", `<b>${c.id}</b><span>${c.title.replace(/^第(\d)話　/, "$1: ")}</span>`);
        b.title = "タップ＝その章の“手前”に立つ（導入VNを見られる）／長押し・右クリック＝読了状態で立つ";
        const jump = (read) => {
          const r = chapterApply(c.id, { read: !!read });
          if (typeof Sfx !== "undefined" && Sfx.play) Sfx.play("nav");
          if (typeof updateHeader === "function") updateHeader();
          renderSettings();
          if (typeof showInfoPopup === "function") showInfoPopup(
            (r.problems.length ? "⚠️ " : "✅ ") + (read ? "読了で" : "手前に") + "立ちました：" + c.title,
            `<div class="mm-row"><span class="mm-ic">🧩</span><div><b>満たした要求 ${r.applied.length} 件</b><small>${r.applied.length ? r.applied.join("、") : "すでに全て満たしていました"}</small></div></div>` +
            (r.problems.length
              ? `<div class="mm-row"><span class="mm-ic">⚠️</span><div><b>整合の問題</b><small>${r.problems.map(s => String(s).replace(/</g, "&lt;")).join("<br>")}</small></div></div>`
              : `<div class="mm-row"><span class="mm-ic">✅</span><div><b>整合：問題なし</b><small>この state はその章として辻褄が合っています。</small></div></div>`) +
            // ★2026-12-11 表の要求と、実際の解放判定（chapterAvailable）を並べて見せる。「問題なし」でも章が SEALED のままになる食い違いを隠さない（Codex 指摘）
            ((!read && c.storyId && typeof chapterAvailable === "function" && !chapterAvailable(c.storyId))
              ? `<div class="mm-row"><span class="mm-ic">🔒</span><div><b>実際の解放条件はまだ未達</b><small>${(typeof chapterUnlockHint === "function" ? chapterUnlockHint(c.storyId) : "") || "条件を確認してください"}${(typeof chapterOmenOk === "function" && typeof CHAPTER_OMEN !== "undefined" && CHAPTER_OMEN[c.storyId] && !chapterOmenOk(c.storyId)) ? "<br>（島の予兆をまだ踏んでいません）" : ""}</small></div></div>`
              : (!read && c.storyId && typeof chapterAvailable === "function") ? `<div class="mm-row"><span class="mm-ic">📖</span><div><b>実際に読めます</b><small>物語一覧から開けます。</small></div></div>` : "") +
            (c.irreversible ? `<div class="mm-note">※この章は開くと戻せません：${c.irreversible.join(" ／ ")}</div>` : "") +
            `<div class="mm-note">※メタ操作のみ。レースの着順・オッズ・配当には触れていません。</div>`);
        };
        b.onclick = () => jump(false);
        b.oncontextmenu = (e) => { e.preventDefault(); jump(true); };
        chg.appendChild(b);
      });
      app.appendChild(chg);
      app.appendChild(el("div", "as-hint2",
        "タップ＝その章の<b>手前</b>に立つ（＝まだ未読なので、導入VN・カットイン・不可逆な副作用を実機で確認できる）。" +
        "<b>右クリック／長押し</b>＝読了状態で立つ。" +
        "満たすべき条件は <code>js/data_chapters.js</code> の1枚の表から作られ、同じ表で整合も検算されます" +
        "（再現と検算がズレない）。<b>本番セーブが動きます</b>ので確認用のセーブでどうぞ。"));
    }

    app.appendChild(el("div", "as-sec", "③ 数値をいじる"));
    const grid = el("div", "set-debug");
    const act = (label, fn) => {
      const b = el("button", "set-dbg-b", label);
      b.onclick = () => {
        fn();
        if (typeof bumpMaxCoins === "function") bumpMaxCoins();
        if (typeof recomputeAssets === "function") recomputeAssets(state);
        if (typeof saveGame === "function") saveGame();
        updateHeader(); renderSettings();
      };
      return b;
    };
    grid.appendChild(act("💰 +1万", () => { state.player.coins += 10000; }));
    grid.appendChild(act("💰 +100万", () => { state.player.coins += 1000000; }));
    grid.appendChild(act("💰 +1億", () => { state.player.coins += 100000000; }));
    grid.appendChild(act("🪙 コインを0に", () => { state.player.coins = 0; }));
    grid.appendChild(act("🏅 ランク+1", () => { state.player.rank = Math.min(7, (state.player.rank || 1) + 1); }));
    grid.appendChild(act("👗 全衣装を所持", () => { state.player.outfitsBought = OUTFITS.filter(o => o.acquire && o.acquire.price != null).map(o => o.id); }));
    // 終章テスト用：第5話は総資産1億で解放。これで一気に開ける状態＋全機能解放にする。
    grid.appendChild(act("🌌 終章テスト準備（総資産2億）", () => {
      state.player.maxCoinsReached = Math.max(state.player.maxCoinsReached || 0, 200000000);
      if (typeof setStoryFlag === "function") ["poroFound", "dragonScoutUnlocked", "dragonStableUnlocked", "metMakura", "celestiaStrangerSeen"].forEach(f => setStoryFlag(f, true));
      if (state.player.flags) state.player.flags.everHit = true;
    }));
    grid.appendChild(act("☄️ 絶滅メーターを残り10に", () => {
      if (typeof epilogueStart === "function") epilogueStart();
      const e = (typeof epData === "function") ? epData() : null;
      if (e) { e.active = true; e.finalReady = false; e.edFlag = false; e.meter = 10; }
    }));
    grid.appendChild(act("👁️ 神眼カットイン再生", () => { if (typeof playShinganCutin === "function") playShinganCutin(); }));
    app.appendChild(grid);

    // ☄️ 終章＝神眼レースの直行（実機デバッグ用）。上の「終章テスト準備」は第5話までの
    // 解放で、神眼レースのゲート（第5話既読＋到達資産10億＋8頭スカウト）は開かない。
    // ここは解放を満たして画面まで飛ばす＋能力表のプリセットまで入れる＝1タップで山場に立てる。
    if (typeof shinganDevUnlock === "function") {
      app.appendChild(el("div", "as-sec", "④ 山場へ直行（神眼レース）"));
      const sgg = el("div", "set-debug");
      const ongoing = !!state.player.shingan?.festival || !!getStoryFlag("gameCleared");
      const open = el("button", "set-dbg-b", ongoing ? "保存中の終章を開く" : "終章を解放して窓口へ");
      open.onclick = () => {
        if (!ongoing) { shinganDevUnlock({ replay: true }); saveGame(); }
        renderShinganRace();
      };
      sgg.appendChild(open);
      app.appendChild(sgg);
      app.appendChild(el("div", "as-hint2", "解放すると第5話既読・ポロ発見・八頭の取材済み状態を保存します。確認用のセーブで使ってください。進行中の終章は続きから開きます。"));
    }
    app.appendChild(el("div", "as-hint2", "※メタ操作のみ（コイン/所持/ランク/物語の解放）。レースの着順・オッズ・配当の計算には触れません。島祭の帳簿はミミの財布と別です。"));

    // 🩺 レスポンシブ自己診断（js/devcheck.js）：横溢れ/横向きクリップ/16px未満input/壊れ表示/100vh残存を機械検出。
    if (typeof responsiveSelfCheck === "function") {
      const showRep = (rep) => {
        const ov = el("div", "navpop-ov");
        const box = el("div", "navpop");
        const body = (rep.problems && rep.problems.length)
          ? "<ul style='text-align:left;margin:9px 0;padding-left:18px;line-height:1.55;font-size:12px'>" + rep.problems.map(p => "<li>" + String(p).replace(/</g, "&lt;") + "</li>").join("") + "</ul>"
          : "<div style='margin:12px 0;color:#7fd6a0'>この範囲では問題は見つかりませんでした 🎉</div>";
        box.innerHTML = `<div class="navpop-t">🩺 自己診断　${rep.verdict}</div>` +
          `<div style="font-size:11.5px;color:#9fb0b8;margin-bottom:2px">${rep.viewport}　${rep.framed ? "PC/タブレット枠" : "スマホ全幅"}</div>${body}`;
        const btns = el("div", "navpop-btns");
        const ok = el("button", "navpop-go", "とじる"); ok.onclick = () => ov.remove(); btns.appendChild(ok); box.appendChild(btns);
        ov.appendChild(box); ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
        document.body.appendChild(ov);
      };
      app.appendChild(el("div", "as-sec", "⑤ 診断（🩺レスポンシブ）"));
      const dg = el("div", "set-debug");
      const d1 = el("button", "set-dbg-b", "🩺 今の画面を診断");
      d1.onclick = () => showRep(responsiveSelfCheck());
      const d2 = el("button", "set-dbg-b", "🔁 全画面を巡回診断");
      d2.onclick = () => { if (typeof responsiveSelfCheckAll === "function") responsiveSelfCheckAll().then(showRep); else showRep(responsiveSelfCheck()); };
      dg.appendChild(d1); dg.appendChild(d2);
      app.appendChild(dg);
      app.appendChild(el("div", "as-hint2", "現在の画面サイズで検査します。スマホ実機やプレビューを 360 / 740×360（横）/ 1280 にして実行すると効果的（docs/RESPONSIVE_GUARDRAILS.md）。"));
    }

    // 🧭 画面ジャンプ：全画面に番号で直接ジャンプ（開発・確認の高速化。js/nav.js SCREEN_INDEX）。
    if (typeof SCREEN_INDEX !== "undefined" && typeof goto === "function") {
      app.appendChild(el("div", "as-sec", "⑥ 画面ジャンプ（番号で直接表示）"));
      const jg = el("div", "set-jump");
      SCREEN_INDEX.forEach(s => {
        const b = el("button", "set-jump-b", `<b>${s.no}</b><span>${s.label}</span>`);
        b.title = s.id + "　（URL：?go=" + s.id + "）";
        b.onclick = () => { if (typeof goto === "function") goto(s.id); };
        jg.appendChild(b);
      });
      app.appendChild(jg);
      app.appendChild(el("div", "as-hint2", "URLでも直接起動できます：<code>?go=meals</code> のように画面IDを指定（<code>&debug=1</code> でデバッグもON）。"));
    }
  }
  }   // ← 開発者モードのときだけ（上の if）

  // おまけ：エンディング＆スタッフロール。★クリア後だけ（未クリアで再生すると顧問5人の立ち絵・全5話の
  // 一枚絵・結末まで丸ごとネタバレし、gameCleared まで立ってしまう＝新規セーブで実際に再生できていた）。
  // 主条件＝最終決戦の完走（epData().edFlag：正規ルート epilogue_engine.js:epilogueClear が立てる唯一の印。
  // gameCleared は正規ルートでは立たないので、これ単独でガードすると永久ロックになる）。
  const edUnlocked = (function () {
    try {
      if (state.ui && state.ui.debug) return true;                                   // デバッグ中は動作確認のため開ける
      if (typeof epData === "function" && epData().edFlag) return true;              // 最終決戦を完走した（正規クリア）
      return (typeof getStoryFlag === "function") && !!getStoryFlag("gameCleared");  // 既に一度クリア済みのセーブ
    } catch (e) { return false; }   // fail-closed：判定できないときは伏せる（ネタバレは取り消せない）
  })();
  app.appendChild(el("div", "as-sec", "おまけ"));
  if (!edUnlocked) {
    // 🔒条件明示（進行の作法）。ネタバレになるので登場人物・結末には触れず、条件だけを出す。
    const edLock = el("div", "set-row",
      `<span class="set-ic">${gi("lock")}</span><span class="set-tx"><span class="set-nm">エンディングを観る</span><span class="set-sub">最終決戦をクリアすると解放されます</span></span>`);
    const edLockBtn = el("button", "set-toggle", gi("lock"));
    edLockBtn.disabled = true;
    edLock.appendChild(edLockBtn);
    app.appendChild(edLock);
  } else {
    const edRow = el("div", "set-row",
      `<span class="set-ic">${gi("film")}</span><span class="set-tx"><span class="set-nm">エンディングを観る</span><span class="set-sub">送り出し＋スタッフロール</span></span>`);
    const edBtn = el("button", "set-toggle on", "▶ 再生");
    edBtn.onclick = () => {
      if (window.Sfx && Sfx.play) Sfx.play("click");
      if (window.Ending && Ending.play) {
        Ending.play().then(() => {
          // 本編クリア＝エンディング完走。★F4（2026-08-01）：ここに直書きしていた解放処理を
          //   epilogue_engine.js の markGameCleared() へ集約した。正規クリア（神眼→ED）でも
          //   同じ関数・同じ瞬間に呼ばれる＝実装がひとつ。docs/CHAPTER_STATE_DESIGN.md
          try {
            // ★2026-12-11 デバッグの試写では記録しない（最終決戦を完走していない保存にクリア印を立てない＝Codex 指摘）。
            const _realClear = (typeof epData === "function" && epData().edFlag) || (typeof getStoryFlag === "function" && getStoryFlag("gameCleared"));
            if (_realClear && typeof markGameCleared === "function") markGameCleared();
            else if (typeof flashShareToast === "function") flashShareToast("試写のため、クリアの記録は残していません");
            if (state.ui.screen === "settings") renderSettings();
          } catch (e) {}
        });
      }
    };
    edRow.appendChild(edBtn);
    app.appendChild(edRow);
  }

  // ポロのグルメレース（クリア後解放・仕様§7）。表示専用ミニゲーム。
  if (typeof poroGourmetUnlocked === "function" && poroGourmetUnlocked()) {
    const pgRow = el("div", "set-row",
      `<span class="set-ic">${gi("food")}</span><span class="set-tx"><span class="set-nm">ポロのグルメレース</span><span class="set-sub">食べ物を集めて走る・スコアアタック</span></span>`);
    const pgBtn = el("button", "set-toggle on", "▶ 遊ぶ");
    pgBtn.onclick = () => { if (window.Sfx && Sfx.play) Sfx.play("click"); renderPoroGourmet(); };
    pgRow.appendChild(pgBtn);
    app.appendChild(pgRow);
  }

  app.appendChild(el("div", "set-ver", "ミミのドラゴンレース紀行"));

  const actions = el("div", "actions");
  const back = el("button", "secondary", "← ホームへ戻る"); back.onclick = () => renderHome();
  actions.appendChild(back);
  app.appendChild(actions);
}

// 専用ポップアップ：ミミの鑑賞＆きせかえビューア（ホームでミミ本体タップ→起動）。
// 大きな立ち絵＋名前＋説明を見せ、◀▶／スワイプ／←→キー／ドットで「所持している衣装」をめくる。
// めくった瞬間に無料で着替わり（wearOutfit）、閉じるとホームへ反映。表示専用＝レース数値不変。
function showMimiViewer() {
  if (document.getElementById("mimi-viewer")) return;
  const owned = OUTFITS.filter(o => outfitOwned(o));
  if (!owned.length) return;
  let idx = Math.max(0, owned.findIndex(o => o.id === currentOutfitId()));
  let expr = "default";
  // 表情えらび：絵文字の顔ではなく、ミミ本人の顔（いま着ている衣装の立ち絵から切り出し＝mimiAvatarStyle）を並べる（モールの試着室と同じ作り）。
  const EXPRS = [["default", "ふつう"], ["smile", "にっこり"], ["happy", "わくわく"], ["panic", "あせり"]];

  // 没入フルスクリーン構成：画像を主役（画面いっぱい）に、操作系は上下バーへ薄く重ねる。
  // ★鑑賞モードはホームより大きく見せるのが目的（小さくしない）。
  const ov = el("div", "mv-ov");
  ov.id = "mimi-viewer";
  ov.innerHTML =
    '<div class="mv-top">' +
      '<span class="mv-mode">' + gi("eye") + ' 鑑賞モード</span>' +
      '<span class="mv-count"></span>' +
      '<button class="mv-x" aria-label="とじる">' + gi("close") + '</button>' +
    '</div>' +
    '<button class="mv-nav mv-prev" aria-label="前の衣装">‹</button>' +
    '<div class="mv-imgwrap"><img class="mv-img" alt="ミミ" decoding="async"></div>' +
    '<button class="mv-nav mv-next" aria-label="次の衣装">›</button>' +
    '<div class="mv-bottom">' +
      '<div class="mv-info"><div class="mv-nm"></div><div class="mv-fl"></div></div>' +
      '<div class="mv-exprs"></div>' +
      '<div class="mv-dots"></div>' +
      '<div class="mv-acts"></div>' +
    '</div>';
  document.body.appendChild(ov);

  const img = ov.querySelector(".mv-img");
  const imgwrap = ov.querySelector(".mv-imgwrap");
  const nm = ov.querySelector(".mv-nm");
  const fl = ov.querySelector(".mv-fl");
  const cnt = ov.querySelector(".mv-count");
  const dots = ov.querySelector(".mv-dots");
  const exprRow = ov.querySelector(".mv-exprs");

  // 表情トグル（鑑賞用・表示のみ）
  EXPRS.forEach(([k, lb]) => {
    const b = el("button", "mv-expr face" + (k === expr ? " on" : ""), `<span class="mv-expr-face"></span>`);
    b.dataset.expr = k; b.title = lb; b.setAttribute("aria-label", "表情：" + lb);
    b.onclick = (e) => {
      e.stopPropagation();
      expr = k;
      exprRow.querySelectorAll(".mv-expr").forEach(x => x.classList.remove("on"));
      b.classList.add("on");
      paint(0);
    };
    exprRow.appendChild(b);
  });

  // 所持衣装ドット（タップでジャンプ）
  owned.forEach((o, i) => {
    const d = el("span", "mv-dot");
    d.title = o.name;
    d.onclick = (e) => { e.stopPropagation(); idx = i; paint(0); };
    dots.appendChild(d);
  });

  // ★立ち絵の透過バウンディングボックスを実測し、“キャラ本体”が画面いっぱいになるよう拡大。
  // 素材は512×768で左右に透過余白あり→contain任せだとキャラが小さい。余白ぶん拡大＝ホームより大きく見せる。
  // 余白は画面外へ（overflow:hidden）。同origin配信なのでgetImageDataは可（透過判定で実績あり）。
  const RATIO = 768 / 512, bboxCache = {};
  function applyFit(bb) {
    const wrap = imgwrap.getBoundingClientRect();
    if (!wrap.width || !wrap.height) return;
    const padTop = 46;                                   // 頭が上バーに隠れない余白
    const availW = wrap.width * 0.96;
    const availH = window.innerHeight - padTop - 56;     // 足元は下パネルのグラデへ沈める前提でフル高近く使う
    let imgW = Math.min(availW / bb.charW, (availH / bb.charH) / RATIO);
    imgW = Math.min(imgW, 760);                          // 過度なアップスケール抑制
    const imgH = imgW * RATIO;
    img.style.maxWidth = "none"; img.style.maxHeight = "none";
    img.style.width = Math.round(imgW) + "px";
    img.style.height = Math.round(imgH) + "px";
    img.style.position = "relative";
    img.style.left = Math.round((0.5 - bb.cx) * imgW) + "px";   // キャラ本体を水平センターへ
    img.style.opacity = "1";
  }
  function fitImage() {
    const o = owned[idx];
    if (bboxCache[o.id]) { applyFit(bboxCache[o.id]); return; }
    const im = new Image();
    im.onload = () => {
      let bb = { cx: 0.5, charW: 0.62, charH: 0.98 };
      try {
        const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
        const g = c.getContext("2d"); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let minX = c.width, maxX = 0, minY = c.height, maxY = 0, any = false;
        for (let y = 0; y < c.height; y += 3) for (let xx = 0; xx < c.width; xx += 3) {
          if (d[(y * c.width + xx) * 4 + 3] > 18) { any = true; if (xx < minX) minX = xx; if (xx > maxX) maxX = xx; if (y < minY) minY = y; if (y > maxY) maxY = y; }
        }
        if (any) bb = { cx: ((minX + maxX) / 2) / c.width, charW: Math.max(0.2, (maxX - minX) / c.width), charH: Math.max(0.5, (maxY - minY) / c.height) };
      } catch (e) {}
      bboxCache[o.id] = bb; applyFit(bb);
    };
    im.onerror = () => applyFit({ cx: 0.5, charW: 0.62, charH: 0.98 });
    im.src = outfitImg(o.id, expr);
  }
  function paint(dir) {
    const o = owned[idx];
    if (typeof wearOutfit === "function") wearOutfit(o.id); else state.player.outfit = o.id;   // 無料で即着替え（保存込み）
    const src = outfitImg(o.id, expr), fbSmile = outfitImg(o.id, "smile"), fbDef = outfitImg(o.id, "default");
    img.style.opacity = "0";
    img.onerror = function () { this.onerror = function () { this.onerror = null; this.src = fbDef; }; this.src = fbSmile; };
    img.src = src;
    fitImage();
    nm.textContent = o.name;
    fl.textContent = o.flavor || "";
    cnt.textContent = (idx + 1) + " / " + owned.length;
    dots.querySelectorAll(".mv-dot").forEach((d, i) => d.classList.toggle("on", i === idx));
    // 表情ボタンの顔＝いま着た衣装の顔に合わせ直す（切り出せない時は表情の名前の頭文字）
    exprRow.querySelectorAll(".mv-expr").forEach(b => {
      const f = b.querySelector(".mv-expr-face"); if (!f) return;
      const st = (typeof mimiAvatarStyle === "function") ? mimiAvatarStyle(b.dataset.expr) : "";
      if (st) { f.setAttribute("style", st); f.textContent = ""; } else { f.removeAttribute("style"); f.textContent = (b.title || "").slice(0, 1); }
    });
    if (dir) {
      imgwrap.classList.remove("mv-slide-l", "mv-slide-r");
      void imgwrap.offsetWidth;
      imgwrap.classList.add(dir > 0 ? "mv-slide-r" : "mv-slide-l");
    }
  }
  function go(d) { idx = (idx + d + owned.length) % owned.length; paint(d); }

  ov.querySelector(".mv-prev").onclick = (e) => { e.stopPropagation(); go(-1); };
  ov.querySelector(".mv-next").onclick = (e) => { e.stopPropagation(); go(1); };
  ov.querySelector(".mv-x").onclick = (e) => { e.stopPropagation(); close(); };

  // アクション：モールで買う（解放後のみ）／この姿でホームへ
  const acts = ov.querySelector(".mv-acts");
  if (typeof mallUnlocked === "function" && mallUnlocked()) {
    const shop = el("button", "mv-shop", gi("bag") + " モールで新しい服を買う");
    shop.onclick = (e) => { e.stopPropagation(); close(); renderMall(); };
    acts.appendChild(shop);
  }
  const done = el("button", "mv-done", gi("check") + " この姿でホームへ");
  done.onclick = (e) => { e.stopPropagation(); close(); };
  acts.appendChild(done);

  // スワイプ（左右で前後の衣装へ）。スワイプ直後の click で閉じないよう suppressClick でガード。
  let sx = 0, sw = false, suppressClick = false;
  imgwrap.addEventListener("pointerdown", (e) => { sx = e.clientX; sw = true; });
  imgwrap.addEventListener("pointerup", (e) => {
    if (!sw) return; sw = false;
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 40) { suppressClick = true; go(dx < 0 ? 1 : -1); }
  });
  imgwrap.addEventListener("pointercancel", () => { sw = false; });

  // キーボード（←→で切替・Escで閉じる）
  function onKey(e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    else if (e.key === "Escape") close();
  }
  window.addEventListener("keydown", onKey);
  const onResize = () => fitImage();
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", onResize);

  // 背景（画像の外側＝余白）タップで閉じる。スワイプ直後は閉じない。
  ov.addEventListener("click", (e) => {
    if (suppressClick) { suppressClick = false; return; }
    if (e.target === ov || (e.target.classList && e.target.classList.contains("mv-imgwrap"))) close();
  });

  function close() {
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("orientationchange", onResize);
    if (ov.parentNode) ov.remove();
    if (state.ui.screen === "home") renderHome();   // 着替えをホームへ反映
  }

  paint(0);
}

// 専用画面：ショッピングモール（ミミのきせかえ）。コイン購入＋条件解放、着替えは無料。
// 立ち絵を実際に差し替える表示専用コスメ。着順・オッズ・配当には非干渉。

// §07 §20 Help / Tutorial screen — §10 explains all V1 prediction concepts.
function renderHelp() {
  state.ui.screen = "help";
  const app = beginScreen();
  app.appendChild(el("h2", null, "予想入門"));
  // E4解消：島の話し言葉（単竜/複竜/ワイド竜）と帳面の正式表記（単勝/複勝/ワイド）の対応をここで一度だけ明示。
  app.appendChild(el("div", "as-hint2", "島のみんなは賭式を <b>単竜（＝単勝・1着を当てる）／複竜（＝複勝・3着以内）／ワイド竜（＝ワイド・2頭とも3着以内）</b>と呼びます。呼び名がちがうだけで、中身は同じです。"));

  // オンボーディング方針：説明は既定で閉じる（読みたい時だけ開く）。🆕/✓で初見かどうか一目で分かり、
  // 開いた項目は既読として保存される。
  if (!state.player.tutSeen) state.player.tutSeen = {};
  const seen = state.player.tutSeen;
  app.appendChild(el("div", "as-hint2", `気になる項目だけ開いて読めます　<span class="as-hint"><i class="hs-dot" aria-hidden="true"></i>＝未読 ／ ✓＝読了</span>`));
  const section = (key, title, body) => {
    const d = document.createElement("details");
    d.className = "help-sec" + (seen[key] ? " seen" : "");
    d.innerHTML =
      `<summary><span class="hs-badge">${seen[key] ? "✓" : '<i class="hs-dot" aria-label="未読"></i>'}</span>${title}</summary>` +
      `<div class="hs-body">${body.map(l => `<div>${l}</div>`).join("")}</div>`;
    d.addEventListener("toggle", () => {
      if (d.open && !seen[key]) {
        seen[key] = true;
        if (typeof saveGame === "function") saveGame();
        d.classList.add("seen");
        const b = d.querySelector(".hs-badge"); if (b) b.textContent = "✓";
      }
    });
    return d;
  };

  // 💰 お金のしくみ（共通モーダル）＝数値の関係はいつでもここから
  const mm = el("button", "help-money", gi("wallet") + " お金のしくみ — コイン・総資産・暮らしPの関係");
  mm.onclick = () => showMoneyMap();
  app.appendChild(mm);

  app.appendChild(section("heart", "このゲームの心臓", [
    "<b>市場のオッズと真の実力のズレを読み、賭けで利益を出す</b>予想カジノです。",
    "1番人気が強いとは限りません。コース・脚質・スタミナ・ペースを読むほど、勝率は上がります。"
  ]));

  app.appendChild(section("types", "賭式は3種類", [
    "<b>単竜</b>：1頭を選び、1着のみ的中。最も高いリターン、最も難しい。",
    "<b>複竜</b>：1頭を選び、3着以内で的中。安全寄り、堅実なリターン。",
    "<b>ワイド竜</b>：2頭を選び、両方が3着以内で的中。本命＋穴の組合せで妙味の塊。"
  ]));

  // ★同着＝賭けが成立しない、という帳場のルール。終章の最終決戦で効いてくる伏線でもあるが、
  //   ここでは戦術ではなく**ただの帳場の決まりごと**として置く（答えを教えない）。
  //   詰まった人が最後に引きに来る場所なので、辞書としてここに無いと逃げ場がなくなる。
  app.appendChild(section("deadheat", "同着になったら", [
    "鼻先が完全に並び、写真判定でも分けられないとき——その決着は <b>同着</b> として記録されます。",
    "聖龍レースでは、当たりが同着になったとき、配当は <b>1.0倍</b>。賭けたぶんが、そのまま返ってきます。",
    "同着は竜の <b>名誉にも、勝敗にもならない</b>——という古い言い伝えから続く、この島の決まりごとです。勝った竜も、負けた竜も、いないのですから。"
  ]));

  app.appendChild(section("odds", "オッズの読み方", [
    "オッズは「市場の人気投票」から計算され、真の勝率とは <b>ズレます</b>。",
    "前走勝利・新聞印・派手な見た目・ファン人気で人気が集まり、オッズは下がります。",
    "そのズレ＝<b>妙味</b>。市場が見落としている適性を見つけるのが予想家の仕事です。"
  ]));

  app.appendChild(section("course", "コース3区間", [
    "レースは<b>序盤・中盤・終盤</b>の3セクション。各々で必要な能力が違います。",
    "例：終盤=長い直線 → 速度+翼+スタミナ重視。終盤=最終大旋回 → 回転+気性重視。",
    "出走表で各セクションを確認し、適性を持つ竜を探しましょう。"
  ]));

  app.appendChild(section("pace", "脚質とペース", [
    "<b>逃げ</b>＝早く前へ。<b>先行</b>＝前位安定。<b>差し</b>＝中盤伸び。<b>追込</b>＝最終後方一気。",
    "逃げ・先行が多い＝ペースが上がり、スタミナ薄い前残り型は終盤で <b>崩壊</b> します。",
    "逆にスローペースなら差し・追込が届かず、逃げ・先行が残ります。"
  ]));

  app.appendChild(section("stamina", "スタミナ", [
    "各竜は「スタミナプール」を持ち、レース中にセクションごとに消費。",
    "ハイペース・苦手な区間・距離の長さで消費が増えます。",
    "終盤に残り20%以下＝崩壊判定、ペナルティで大きく失速します。"
  ]));

  app.appendChild(section("value", "妙味の探し方", [
    "1. 1番人気の<b>弱点</b>を探す（今日のコースに合わないステータス）",
    "2. 中位人気で<b>適性が刺さっている</b>竜を探す（オッズ10倍以上で勝率10%なら+EV）",
    "3. <b>ワイド竜</b>で本命＋妙味馬を組む（1着を当てなくても勝てる）",
    "4. 詳細モード以上では「妙味の手がかり」セクションがヒントを出します"
  ]));

  app.appendChild(section("infolv", "情報量レベル", [
    "ヘッダの「情報量」セレクタで表示量を調整できます。",
    "<b>簡易</b>=入門。<b>標準</b>=デフォルト。<b>詳細</b>=妙味手がかり＋分析項目追加。<b>エキスパート</b>=上位3頭の強さの内訳まで。"
  ]));

  // ★数字は定数から埋める（直書きしない）。RESCUE_COINS を触れば説明が自動で追従する。
  //   実際の救済は base に暮らし/名声/村のボーナスが乗るので、いま見込める額も出す。
  const _r1 = (typeof RESCUE_COINS !== "undefined" && RESCUE_COINS[1]) ? RESCUE_COINS[1] : 300;
  const _rMax = (typeof RESCUE_COINS !== "undefined" && RESCUE_COINS[10]) ? RESCUE_COINS[10] : 0;
  const _rNow = (typeof calculateRescueCoins === "function") ? calculateRescueCoins(state, state.player.rank) : 0;
  app.appendChild(section("rescue", "救済システム", [
    `コインが0になっても安心。サケ・ウダダが島の予備コインを渡してくれます（暮らしレベル1で <b>${fmtCoins(_r1)}</b>` +
      (_rMax ? `、暮らしレベル10まで育てば <b>${fmtCoins(_rMax)}</b>` : "") + `）。`,
    `暮らしと名声が育つほど上乗せされます。ただし一度に受け取れるのは、いまの最大の賭け金の${(typeof RESCUE_MAX_BETS !== "undefined") ? RESCUE_MAX_BETS : 5}回ぶんまで。<b>いまのあなたの救済見込みは ${fmtCoins(_rNow)}</b>。`,
    "借金ではありません。小さく賭けて立て直しましょう。"
  ]));

  const actions = el("div", "actions");
  const home = el("button", null, "ホームへ"); home.onclick = renderHome;
  actions.appendChild(home);
  app.appendChild(actions);
}

// §09 §8,§9,§10 Collection screen
// 図鑑専用：HD-2Dスプライトはレースの「鼻先(右端)アンカー」契約のまま(x,y,scale)を図鑑の
// 小さいcanvasにそのまま当てはめると、実画像の縦横比によっては胴体がキャンバス外へはみ出て
// 半分しか映らない（ユーザー指摘）。図鑑では実アスペクト比から余白内にきっちり収まるx/y/scale
// を計算し直す＝レース側のrcDrawDragonSprite本体・座標契約には一切触れない（表示のみ・安全）。
function _dexFitSprite(id, cw, ch, padX, padYTop, padYBottom) {
  try {
    if (typeof _rcDragonSprite !== "function") return null;
    const e = _rcDragonSprite(id);
    if (!e || !e.ok || !e.box) return null;   // 未ロード＝呼び出し側で従来の固定値にフォールバック
    const ar = e.box.w / e.box.h;
    const availH = ch - padYTop - padYBottom, availW = cw - padX * 2;
    let hpx = availH, wpx = hpx * ar;
    if (wpx > availW) { wpx = availW; hpx = wpx / ar; }   // 横長の竜は幅基準に収め直す
    const mul = (typeof RC_SIZE_MUL !== "undefined" && RC_SIZE_MUL[id]) || 1;
    const scale = hpx / ((typeof RC_DSP_H !== "undefined" ? RC_DSP_H : 46) * mul);
    // ★2026-12-08：枠の中で上下左右の真ん中に置く。横長の竜は幅で収まるので、足を下端に付けると上が大きく空き、
    //   縦長の竜は左に寄っていた（ユーザー指摘「カードの竜の位置が変」）。x＝鼻先側の端、y＝足元。
    return { x: (cw + wpx) / 2, y: padYTop + (availH + hpx) / 2, scale };
  } catch (e) { return null; }
}
// ── 竜図鑑＝トレーディングカード（表示のみ・数値非干渉）────────────────────────────────
// レア度は竜の格（tier）から：若竜(1-2)/中堅(3-4)/竜王級(5)/祝祭級(6)/神格(7)/固有(物語の12頭)。
// 竜データには tier を持たせていないので、図鑑側に表を置く（js/data_dragons_ext.js の SEEDS と同じ値）。
const DEX_TIER = {
  kogane: 1, susu: 1, nagi: 1, goro: 1, chiri: 1, akane: 2, tsumuji: 2, yoi: 2, hibana: 2, shio: 2, kabe: 2,
  benio: 3, kazemaru: 3, sazare: 3, murasame: 3, taiga: 3, yumeji: 3, shakunetsu: 4, hayate: 4, arashi: 4, konron: 4, shirahae: 4, kirari: 4,
  guren: 5, raijin: 5, sora: 5, banju: 5, gekka: 5, senpu: 5, enma: 6, hayao: 6, tenku: 6, gozan: 6, yugiri: 6, reppu: 6,
  goka: 7, raiou: 7, souten: 7, fugaku: 7, yomi: 7
};
function dexRarity(d) {
  const t = DEX_TIER[d.id];
  if (!t) return { key: "legend", label: "固有", stars: 6 };
  if (t >= 7) return { key: "ur", label: "神格", stars: 5 };
  if (t === 6) return { key: "ssr", label: "祝祭級", stars: 4 };
  if (t === 5) return { key: "sr", label: "竜王級", stars: 3 };
  if (t >= 3) return { key: "r", label: "中堅", stars: 2 };
  return { key: "c", label: "若竜", stars: 1 };
}
// 図鑑の章＝系統ごと（図鑑番号はこの順に 001〜）。固有（物語の12頭）を先頭に。
const DEX_SECTIONS = [
  { ic: gi("crown"), title: "固有竜", ids: ["rubel", "seram", "poro", "gando", "miruka", "baran", "rosso", "momu", "phenix", "raika", "stella", "glaze"] },
  { ic: gi("flame"), title: "炎の系統", ids: ["susu", "hibana", "benio", "shakunetsu", "guren", "enma", "goka"] },
  { ic: gi("zap"), title: "疾風の系統", ids: ["akane", "kazemaru", "hayate", "raijin", "hayao", "raiou"] },
  { ic: gi("mountain"), title: "岩の系統", ids: ["goro", "kabe", "taiga", "konron", "banju", "gozan", "fugaku"] },
  { ic: gi("send"), title: "翼の系統", ids: ["nagi", "shio", "arashi", "sora", "tenku", "souten"] },
  { ic: gi("refresh"), title: "旋風の系統", ids: ["tsumuji", "sazare", "kirari", "senpu", "reppu"] },
  { ic: gi("fog"), title: "霧の系統", ids: ["yoi", "murasame", "shirahae", "gekka", "yugiri", "yomi"] },
  { ic: gi("sparkles"), title: "雲と金鱗", ids: ["chiri", "yumeji", "kogane"] }
];
function dexSections() {   // 章に無い竜（将来の追加分）は「その他」に拾う＝図鑑から漏れない
  const all = DEX_SECTIONS.reduce((a, s) => a.concat(s.ids), []);
  const rest = DRAGONS.filter(d => all.indexOf(d.id) < 0).map(d => d.id);
  const out = DEX_SECTIONS.map(s => ({ ic: s.ic, title: s.title, ids: s.ids.filter(id => DRAGONS.some(d => d.id === id)) }));
  if (rest.length) out.push({ ic: gi("star"), title: "その他", ids: rest });
  return out;
}
function dexNo(id) {
  let n = 0, hit = 0;
  dexSections().forEach(s => s.ids.forEach(x => { n++; if (x === id) hit = n; }));
  return hit || (DRAGONS.findIndex(d => d.id === id) + 1);
}
function dexSectionOf(id) { const s = dexSections().find(x => x.ids.indexOf(id) >= 0); return s ? s.title : ""; }
// 未発見カードのシルエット（竜の絵を黒一色に）。絵が読めるまで false。
function _dexPaintSilhouette(cv, d) {
  const e = (typeof _rcDragonSprite === "function") ? _rcDragonSprite(d.id) : null;
  if (!e || !e.ok || !e.box) return false;
  const W = +cv.dataset.w || 126, H = +cv.dataset.h || 88, k = _dexHiDPI(cv, W, H), ctx = cv.getContext("2d");
  const src = e.cv || e.img, b = e.box, padX = W * 0.07, padT = H * 0.1, padB = H * 0.14;
  let h = H - padT - padB, w = h * b.w / b.h;
  if (w > W - padX * 2) { w = W - padX * 2; h = w * b.h / b.w; }
  ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.drawImage(src, b.x, b.y, b.w, b.h, (W - w) / 2, padT + (H - padT - padB - h) / 2, w, h);   // 真ん中に（上の _dexFitSprite と同じ）
  ctx.globalCompositeOperation = "source-in"; ctx.fillStyle = "rgba(6,5,14,0.94)"; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
  return true;
}
// カードを「手に入れた」瞬間（スカウト成立）：裏→表にめくれて、レア度で光る。表示のみ・数値非干渉。
// delay＝めくり始めるまでの秒（成立の紙吹雪と重ならないように呼び出し側が渡す）。
function tcgFlipReveal(d, delay, field) {
  const entry = (state.player.collection || {})[d.id] || { records: {} };
  const rar = dexRarity(d), no = dexNo(d.id);
  const box = el("div", "tcg-reveal rar-" + rar.key);
  box.style.setProperty("--d", (delay == null ? 0.45 : delay) + "s");
  const scale = el("div", "tcg-flip"), flip = el("div", "tcg-flip-in");
  const front = _tcgCardEl(d, no, Object.assign({}, entry, { seen: true }), false);
  front.classList.add("tcg-side-front");
  if (field) {
    // 仲間になった瞬間は観戦回数より出会いの記憶を。何も撮らなければ通常の竜の絵。
    const foot = front.querySelector(".tcg-foot");
    front.querySelector(".tcg-traits").remove();
    if (field.photo) {
      front.classList.add("scw-photo");
      front.querySelector(".tcg-art").replaceChildren(field.photo);
      foot.textContent = field.caption || field.place;
    } else {
      foot.textContent = field.buddy ? field.buddy + "と会いに行った日" : "はじめて話せた日";
    }
  }
  const back = el("div", "tcg-card back tcg-side-back");
  back.setAttribute("aria-hidden","true");
  back.innerHTML = `<div class="tcg-back"><div class="tcg-back-emb">竜</div><div class="tcg-back-q">？？？</div><div class="tcg-back-no">No.${String(no).padStart(3, "0")}</div></div>`;
  flip.appendChild(front); flip.appendChild(back); scale.appendChild(flip);
  box.appendChild(el("div", "tcg-rays")); box.appendChild(scale);
  box.appendChild(el("div", "tcg-burst"));
  box.appendChild(el("div", "tcg-pop", field ? field.place : rar.label + "　" + "★".repeat(rar.stars)));
  const cv = front.querySelector("canvas");
  if (cv) { cv.dataset.did = d.id; let n = 0; const t = () => { if (!_dexPaintCard(cv, d) && ++n < 25 && document.body.contains(cv)) setTimeout(t, 120); }; setTimeout(t, 0); }
  setTimeout(() => { try { if (window.Sfx) Sfx.play("tick"); } catch (e) {} }, (delay == null ? 0.45 : delay) * 1000);
  return box;
}
// big＝詳細ポップの大きいカード（アートを大きく・フレーバー文つき・傾けるとホロが光る）
function _tcgCardEl(d, no, entry, big, lore) {
  const seen = !!(entry && entry.seen), fav = !!(entry && entry.favorite);
  const rar = dexRarity(d), num = "No." + String(no).padStart(3, "0");
  const card = el("div", "tcg-card rar-" + rar.key + (!seen ? " unseen" : "") + (big ? " big" : "") + (fav ? " fav" : ""));
  card.style.setProperty("--dc", (typeof dragonColor === "function") ? dragonColor(d) : (d.color || "#888"));
  if (!seen) {    // 未発見＝竜のシルエット（誰かはわからない。枠でレア度だけ見える）
    card.innerHTML = `<div class="tcg-face">` +
      `<div class="tcg-top"><span class="tcg-name">？？？</span></div>` +
      `<div class="tcg-art"><canvas width="172" height="120" data-w="172" data-h="120" data-sil="1"></canvas><span class="tcg-q">？</span></div>` +
      `<div class="tcg-band"><span class="tcg-class">${rar.label}</span><span class="tcg-no">${num}</span></div>` +
      `<div class="tcg-foot"><span>未発見</span></div></div>`;
    return card;
  }
  const rc = (entry && entry.records) || {};
  const aw = big ? 252 : 172, ah = big ? 176 : 120;   // ★2026-12-08：小さいカードも絵を大きく（一覧は2列）
  // ★脚質（逃げ・差し…）は帯に出すので、特徴の札からは同じ語を除く（「逃げ」が二度並んでいた）。一覧は2つまで。
  const traits = (d.traits || []).filter(t => t !== STYLE_LABEL[d.style]).slice(0, big ? 3 : 2).map(t => `<i>${t}</i>`).join("");
  card.innerHTML =
    `<div class="tcg-face">` +
      `<div class="tcg-top"><span class="tcg-name">${d.name}</span></div>` +
      (big ? `<div class="tcg-kind">分類：${(d.name.match(/^(.+?竜)/) || [, d.name])[1]}　／　${dexSectionOf(d.id)}</div>` : "") +
      `<div class="tcg-art"><span class="tcg-rar">${"★".repeat(rar.stars)}</span>${entry && entry.scouted ? `<span class="tcg-ally">仲間</span>` : ""}<canvas width="${aw}" height="${ah}" data-w="${aw}" data-h="${ah}"></canvas>${fav ? `<span class="tcg-fav">★</span>` : ""}</div>` +
      `<div class="tcg-band"><span class="tcg-style">${STYLE_LABEL[d.style] || ""}</span><span class="tcg-class">${rar.label}</span><span class="tcg-no">${num}</span></div>` +
      `<div class="tcg-traits">${traits}</div>` +
      (big && d.portraitTone ? `<div class="tcg-flavor">— ${d.portraitTone} —</div>` : "") +
      (big
        ? `<div class="tcg-box"><div class="tcg-recs">` +
            [["観戦", rc.racesSeen], ["1着", rc.winsSeen], ["複圏", rc.top3Seen], ["賭け", rc.playerBetCount], ["的中", rc.playerHitCount]]
              .map(([k, v]) => `<div><span>${k}</span><b>${v || 0}</b></div>`).join("") +
            `</div><div class="tcg-lore">${lore || "観戦・予想を重ねると、気性・適性・物語が解放される。"}</div></div>` +
          `<div class="tcg-foot"><span>${rar.label}　${"★".repeat(rar.stars)}</span><span>${num} / ${DRAGONS.length}</span></div>`
        : `<div class="tcg-foot"><span>観戦 <b>${rc.racesSeen || 0}</b></span><span>1着 <b>${rc.winsSeen || 0}</b></span></div>`) +
    `</div><div class="tcg-holo"></div><div class="tcg-glare"></div>`;
  return card;
}
// 大きいカードを指（マウス）の位置に合わせて傾け、光沢を動かす
function _tcgTilt(card) {
  const set = (x, y) => {
    card.style.setProperty("--rx", ((0.5 - y) * 14).toFixed(2) + "deg");
    card.style.setProperty("--ry", ((x - 0.5) * 18).toFixed(2) + "deg");
    card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
  };
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    set(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)));
  });
  card.addEventListener("pointerleave", () => set(0.5, 0.5));
  set(0.5, 0.35);
}

// §41 — 図鑑：竜カードの詳細ポップ（大きめスプライト＋特徴＋記録＋解放ノート＋お気に入り）。
let _dexFilter = "all";
function showCollectionDragonDetail(d) {   // ※poro.js の showDragonDetail(id) と名前衝突していたため改名（図鑑=オブジェクト渡し）。
  const entry = (state.player.collection || {})[d.id];
  if (!entry || !entry.seen) return;
  const r = entry.records || {};
  const notes = (typeof getCollectionNoteText === "function") ? getCollectionNoteText(entry, d) : [];
  const ex = document.getElementById("dex-detail"); if (ex) ex.remove();
  const col = (typeof dragonColor === "function") ? dragonColor(d) : (d.color || "#888");
  const ov = el("div", "dex-detail-ov"); ov.id = "dex-detail";
  ov.style.setProperty("--dc", col);
  const card = el("div", "card dex-detail");
  card.innerHTML = `<button class="dex-detail-x" aria-label="閉じる">×</button>`;
  // 大きいカード（トレーディングカード）＝竜が羽ばたき、指で傾けるとホロが光る
  const big = _tcgCardEl(d, dexNo(d.id), entry, true, notes[0]);
  card.appendChild(big);
  const rest = el("div", "dd-rest");
  rest.innerHTML =
    (notes.length > 1 ? `<div class="dd-notes">${notes.slice(1).map(n => `<div class="dd-note">${gi("notebook")} ${n}</div>`).join("")}</div>` : "") +   // 1行目はカードのテキスト欄
    // ★立体で見る（2026-12-08）：レースの立体の竜を、指で回して見られる（js/dex_dragon_3d.js・表示のみ）
    (typeof dexShow3D === "function" ? `<button class="dd-3d">${gi("refresh")} 立体で見る（回せます）</button>` : "") +
    `<button class="dd-fav ${entry.favorite ? "on" : ""}">${entry.favorite ? "★ お気に入り" : "☆ お気に入りに追加"}</button>`;
  card.appendChild(rest);
  { const b3 = rest.querySelector(".dd-3d"); if (b3) b3.onclick = (e) => { e.stopPropagation(); dexShow3D(d); }; }
  ov.appendChild(card);
  document.body.appendChild(ov);
  _tcgTilt(big);
  const cv = big.querySelector(".tcg-art canvas");
  if (cv && cv.getContext && typeof rcDrawDragon === "function") {
    // 竜V2：高解像度で描き、リグがある竜はポップを開いている間ゆっくり羽ばたかせる（表示のみ）
    const W = 252, H = 176;
    const k = _dexHiDPI(cv, W, H), cx = cv.getContext("2d"), t0 = performance.now();
    const paint = () => {
      if (!document.body.contains(cv)) return;
      const _fit = _dexFitSprite(d.id, W, H, 14, 16, 22);
      const g = (performance.now() - t0) / 1000 * 3.2;
      const _o = _fit ? { id: d.id, x: _fit.x, y: _fit.y, scale: _fit.scale, color: col, style: d.style, gait: g, flap: 1.0, lean: 0.25, glow: 0.5 }
        : { id: d.id, x: 140, y: 150, scale: 2.4, color: col, style: d.style, gait: g, flap: 1.0, lean: 0.25, glow: 0.5 };
      cx.setTransform(k, 0, 0, k, 0, 0); cx.clearRect(0, 0, W, H);
      rcDrawDragon(cx, _o);
      requestAnimationFrame(paint);
    };
    paint();
  }
  card.querySelector(".dex-detail-x").onclick = () => ov.remove();
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  card.querySelector(".dd-fav").onclick = () => {
    const en = ensureCollectionEntry(d.id);
    en.favorite = !en.favorite;
    const list = state.player.village.favoriteDragonIds;
    if (en.favorite && !list.includes(d.id)) list.push(d.id);
    else if (!en.favorite) { const i = list.indexOf(d.id); if (i >= 0) list.splice(i, 1); }
    saveGame(); ov.remove(); renderCollection();
  };
}

// ── 図鑑カードのミニ竜を描く ──────────────────────────────────────────────
// ★竜のスプライト（ref.pngのトレース）は非同期で読み込まれるので、画面を組んだ
//   その場で描くと**52枚すべて白紙**になる（実測）。_dexFitSprite が null を返す間は
//   手続き描画にも寸法が渡らず、カードが空のまま残っていた。
//   → 描画を関数に切り出し、絵が乗るまで数回だけ描き直す。読み込み済みなら1回で終わる。
// 竜の絵は高精細（V2・幅1000px）なので、キャンバスを端末の画素密度で作る（CSSサイズのままだとスマホでぼやける）。
// 戻り値＝描画座標にかける倍率。論理サイズ w×h で描けばよい。
function _dexHiDPI(cv, w, h, cssSize) {   // cssSize＝表示寸法をCSSに任せていない canvas だけ true
  const k = Math.min(3, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(w * k)) {
    cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    if (cssSize) { cv.style.width = w + "px"; cv.style.height = h + "px"; }
  }
  return k;
}
function _dexPaintCard(cv, d) {
  if (!cv || !cv.getContext || typeof rcDrawDragon !== "function") return false;
  try {
    const W = +cv.dataset.w || 78, H = +cv.dataset.h || 56;   // トレカのアート窓（126×88）／旧ミニ（78×56）
    const fit = (typeof _dexFitSprite === "function") ? _dexFitSprite(d.id, W, H, W * 0.07, H * 0.1, H * 0.14) : null;
    const col = (typeof dragonColor === "function") ? dragonColor(d) : (d.color || "#888");
    const o = fit ? { id: d.id, x: fit.x, y: fit.y, scale: fit.scale, color: col, style: d.style, gait: 0, flap: 1.0, lean: 0.25, glow: 0.4 }
                  : { id: d.id, x: W * 0.54, y: H * 0.68, scale: 0.72 * W / 78, color: col, style: d.style, gait: 0, flap: 1.0, lean: 0.25, glow: 0.4 };
    const ctx = cv.getContext("2d");
    const k = _dexHiDPI(cv, W, H);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, H);
    rcDrawDragon(ctx, o);
    return !!fit;                                   // fit が来ていれば本番の絵が乗っている
  } catch (e) { return false; }
}
function _dexRepaintUntilReady(grid) {
  if (!grid) return;
  let tries = 0;
  const tick = () => {
    tries++;
    let pending = 0;
    grid.querySelectorAll("canvas[data-did]").forEach(cv => {
      const d = (typeof DRAGONS !== "undefined") ? DRAGONS.find(x => x.id === cv.dataset.did) : null;
      if (!d) return;
      try { if (typeof _rcDragonSprite === "function") _rcDragonSprite(d.id); } catch (e) {}   // 読み込みを促す
      if (!(cv.dataset.sil ? _dexPaintSilhouette(cv, d) : _dexPaintCard(cv, d))) pending++;
    });
    if (pending && tries < 12 && document.body.contains(grid)) setTimeout(tick, 140);
  };
  setTimeout(tick, 60);
}

function renderCollection() {
  if (typeof dexUnlocked === "function" && !dexUnlocked()) {   // Ⓐ 早期解放を封じる：図鑑は初的中で開く（mall型の案内つき）。
    if (typeof renderHome === "function") renderHome();
    if (typeof showInfoPopup === "function") showInfoPopup(gi("book") + " 竜図鑑",
      `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>まだ開いていません</b><small>レースで<u>はじめて的中</u>すると、出会った竜を図鑑に記録できます。</small></div></div>`);
    return;
  }
  state.ui.screen = "collection";
  const app = beginScreen();
  window.FirstVisits?.arrive("dex");
  const _h = el("h2", "dex-h", "竜図鑑");
  const _help = el("button", "dex-help", "？");
  _help.setAttribute("aria-label", "竜図鑑の見かた");
  _help.onclick = () => showInfoPopup(gi("book") + " 竜図鑑の見かた",
    `<div class="mm-row"><span class="mm-ic">${gi("users")}</span><div><b>スカウトでカードを手に入れる</b><small>竜スカウトで心を開いてくれた竜は、カードがめくれて「仲間」の印がつきます。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">★</span><div><b>レア度＝竜の格</b><small>若竜（銀）→中堅（青）→竜王級（金）→祝祭級（薔薇金）→神格（虹）。物語の12頭は固有（黒金）。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">？</span><div><b>シルエット＝まだ会っていない竜</b><small>その竜が走るレースを観戦すると図鑑に載ります。枠の色でレア度だけ先にわかります。</small></div></div>`);
  _h.appendChild(_help);
  app.appendChild(_h);
  const seenCount = Object.values(state.player.collection || {}).filter(e => e.seen).length;
  const _ls = (typeof dragonLoreStats === "function") ? dragonLoreStats() : null;
  app.appendChild(el("div", "card", `見た竜: <b>${seenCount}</b> / ${DRAGONS.length} 種` +
    (_ls ? `　｜　${gi("scroll")} 伝承 <b>${_ls.got}</b> / ${_ls.total}` : "")));

  // 🔍 鑑定待ちの仔（出会いの会話のあと、結果が届くまでのあいだだけ・poro.js）。
  try {
    const _pw = (typeof poroAppraisalCardHtml === "function") ? poroAppraisalCardHtml() : "";
    if (_pw) {
      app.insertAdjacentHTML("beforeend", _pw);
      if (typeof poroAppraisalWaiting === "function" && poroAppraisalWaiting()?.left === 0) {
        const receive = el("button", "secondary poro-appraisal-receive", "鑑定の知らせを受け取る");
        receive.onclick = () => { if (typeof maybePlayPoroBeat === "function") maybePlayPoroBeat(false, () => { if (state.ui.screen === "collection") renderCollection(); }); };
        app.appendChild(receive);
      }
    }
  } catch (e) {}

  // §37 — 図鑑コンプリート報酬の進捗
  try {
    const total = DRAGONS.length || 1;
    const pct = Math.round(seenCount / total * 100);
    const got = state.player.collectionRewards || [];
    const chips = COLLECTION_MILESTONES.map(m => {
      const claimed = got.indexOf(String(m.frac)) >= 0;
      const reached = seenCount / total + 1e-9 >= m.frac;
      return `<div class="dex-chip ${claimed ? "claimed" : (reached ? "ready" : "")}">${Math.round(m.frac * 100)}%</div>`;
    }).join("");
    const prog = el("div", "card dex-prog");
    prog.innerHTML =
      `<div class="dex-prog-top"><span>図鑑コンプリート報酬</span><b>${pct}%</b></div>` +
      `<div class="dex-prog-bar"><div class="dex-prog-fill" style="width:${pct}%"></div></div>` +
      `<div class="dex-chips">${chips}</div>`;
    app.appendChild(prog);
  } catch (e) {}

  // フィルタ（すべて / 見た / お気に入り）
  const fbar = el("div", "dex-filter");
  [["all", "すべて"], ["seen", "見た"], ["fav", "★"]].forEach(([k, lbl]) => {
    const c = el("button", "dex-fchip" + (_dexFilter === k ? " on" : ""), lbl);
    c.onclick = () => { _dexFilter = k; renderCollection(); };
    fbar.appendChild(c);
  });
  app.appendChild(fbar);

  // 竜カード＝トレーディングカード風。系統ごとの章（収集数つき）・未発見はシルエット・スカウトした竜は「仲間」の印。表示のみ。
  const grid = el("div", "dex-book");
  let shown = 0;
  dexSections().forEach(sec => {
    const ds = sec.ids.map(id => DRAGONS.find(d => d.id === id)).filter(Boolean);
    const got = ds.filter(d => { const en = (state.player.collection || {})[d.id]; return en && en.seen; }).length;
    const cards = [];
    ds.forEach(d => {
      const entry = (state.player.collection || {})[d.id];
      const seen = !!(entry && entry.seen), fav = !!(entry && entry.favorite);
      if (_dexFilter === "seen" && !seen) return;
      if (_dexFilter === "fav" && !fav) return;
      const card = _tcgCardEl(d, dexNo(d.id), entry, false);
      card.dataset.did = d.id;
      card.style.setProperty("--i", shown);
      shown++;
      const cv = card.querySelector("canvas");
      if (cv && cv.getContext) { cv.dataset.did = d.id; if (cv.dataset.sil) _dexPaintSilhouette(cv, d); else _dexPaintCard(cv, d); }
      if (seen) card.onclick = () => showCollectionDragonDetail(d);
      cards.push(card);
    });
    if (!cards.length) return;
    const pct = Math.round(got / (ds.length || 1) * 100);
    const head = el("div", "dex-sec" + (got === ds.length ? " done" : ""));
    head.innerHTML = `<span class="dex-sec-ic">${sec.ic}</span><b>${sec.title}</b>` +
      `<span class="dex-sec-cnt">${got === ds.length ? "コンプ！" : `あと${ds.length - got}頭`}　${got}/${ds.length}</span>` +
      `<i class="dex-sec-bar"><em style="width:${pct}%"></em></i>`;
    grid.appendChild(head);
    const g = el("div", "dex-grid tcg");
    cards.forEach(c => g.appendChild(c));
    grid.appendChild(g);
  });
  app.appendChild(grid);
  _dexRepaintUntilReady(grid);   // ★スプライトは非同期ロード＝初回描画では間に合わない（下の注記）
  if (shown === 0)
    app.appendChild(el("div", "condition-line", _dexFilter === "fav"
      ? "お気に入りはまだありません（カード詳細から★を付けられます）。"
      : "まだ見た竜がいません。レースを観戦すると図鑑に記録されます。"));
  app.appendChild(el("div", "condition-line",
    "カードをタップで詳細。ノート解放: 1戦=基本 / 3戦=気性 / 5戦=適性 / 2賭=市場印象 / 8戦+複圏=物語"));

  const actions = el("div", "actions");
  const home = el("button", null, "ホームへ"); home.onclick = renderHome;
  actions.appendChild(home);
  app.appendChild(actions);
}

// §37 — 本日の注目レース: a daily-rotating spotlight among unlocked races. Gives
// the day a focal point + a once-daily completion bonus (a meta-reward like the
// login bonus — it does NOT change the race's odds / finish / payout formula).
function featuredRaceToday(completed = state.player?.completedRaces || 0) {
  const unlocked = RACES.filter(r => r.rank <= state.player.rank);
  const pool = unlocked.length ? unlocked : RACES;
  // ★はじめの3戦は「第1レース（はじめの一歩）」を注目に固定する（2026-11-12・ユーザー決裁）。
  //   注目は日替わりなので、初日に当たるレース次第で最初の体験が大きく変わっていた。
  //   実測（エンジンを読み取り専用で各500回）：新人競竜杯 第5レースは、1番人気（単勝2.1倍）が0勝。
  //   初めての人が本命を選ぶかぎり必ず負ける。第1レースは同じ条件で1番人気の勝率が約27%。
  //   ★どのレースを目立たせるかを替えるだけ。着順・オッズ・配当の計算には触れていない。
  try {
    if (completed < 3) {
      const first = pool.find(r => r.id === "race_grandclock_1");
      if (first) return first;
    }
  } catch (e) {}
  const day = (typeof _epochDay === "function") ? _epochDay() : 0;
  return pool[((day % pool.length) + pool.length) % pool.length];
}
// 「次の一戦」として薦めるレース（2026-11-13・表示のみ）。
//   ★以前はホームの「次の一戦」もレース選択の一番上のカードも、いつも「本日の注目レース」だった。
//     注目の達成ボーナスは1日1回なので、受け取ったあとも同じレースを薦めつづけ、同じレースを何度も走ることになっていた
//     （Codex の通し試験「Aの3戦目、同じレースの反復」）。
//   ★受け取る前＝注目レース（ボーナスの案内つき）。受け取ったあと＝いまのランク帯の、注目とも直前とも違うレース。
//     1戦走るごとに順ぐりに替わる（完走数で回す＝同じ画面を開き直しても変わらない）。
//   ★薦める先を替えるだけ。ボーナスの判定（settleRace の featuredRaceToday）・着順・オッズ・配当には触れない。
//   ★はじめの3戦のあいだは第5レースを薦めない（1番人気が0/500勝の計測。featuredRaceToday の注記と同じ理由）。
function nextRaceSuggestion() {
  const feat = featuredRaceToday();
  try {
    const claimed = (typeof _epochDay === "function") && state.player.featuredDoneDay === _epochDay();
    if (!claimed || !feat) return { race: feat, featured: true };
    const p = state.player, done = p.completedRaces || 0;
    const lastId = (state.current && state.current.race && state.current.race.id) || "";
    const unlocked = RACES.filter(r => r.rank <= p.rank);
    const ok = r => r.id !== feat.id && r.id !== lastId && !(done < 3 && r.id === "race_grandclock_5");
    let cands = unlocked.filter(r => r.rank === p.rank && ok(r));        // いまのランク帯が先（昇格の条件がここで進む）
    if (!cands.length) cands = unlocked.filter(ok);
    if (!cands.length) return { race: feat, featured: true };
    return { race: cands[done % cands.length], featured: false };
  } catch (e) { return { race: feat, featured: true }; }
}
// 開催地域のコース写真（島の地図のスポットと共用・無ければ空文字）。表示のみ。
function _regionCoursePhoto(region) {
  try {
    if (!region || typeof KONRON_SPOTS === "undefined") return "";
    for (const id in KONRON_SPOTS) { const sp = KONRON_SPOTS[id]; if (sp && sp.region === region && sp.photo) return sp.photo; }
  } catch (e) {}
  return "";
}
function featuredBonusAmount() {
  return Math.max(300, Math.floor((state.player.maxCoinsReached || 0) * 0.015));
}

// 精算では、完走数を増やしてから日替わりを照合する。表示も同じ時点を使う。
function featuredAvailable(race) {
  const today = typeof _epochDay === "function" && _epochDay();
  return today !== false && today != null && state.player.featuredDoneDay !== today &&
    race?.id === featuredRaceToday((state.player.completedRaces || 0) + 1)?.id;
}

// §37 — 図鑑コンプ報酬: milestone rewards as the dragon collection fills in.
const COLLECTION_MILESTONES = [
  { frac: 0.25, mult: 1, label: "図鑑 25%" },
  { frac: 0.50, mult: 2, label: "図鑑 50%" },
  { frac: 0.75, mult: 3, label: "図鑑 75%" },
  { frac: 1.00, mult: 6, label: "図鑑コンプリート" }
];
function collectionSeenCount() {
  return Object.values(state.player.collection || {}).filter(e => e && e.seen).length;
}
// Grant any newly-reached collection milestones; returns the awards granted this
// call ({label, reward}) so the result screen can celebrate them.
function checkCollectionRewards() {
  const total = DRAGONS.length || 1;
  const frac = collectionSeenCount() / total;
  const got = state.player.collectionRewards || (state.player.collectionRewards = []);
  const base = Math.max(500, Math.floor((state.player.maxCoinsReached || 0) * 0.01));
  const granted = [];
  COLLECTION_MILESTONES.forEach(m => {
    const key = String(m.frac);
    if (frac + 1e-9 >= m.frac && got.indexOf(key) < 0) {
      got.push(key);
      const reward = base * m.mult;
      state.player.coins += reward;
      granted.push({ label: m.label, reward });
    }
  });
  return granted;
}

// reusable photo header banner (image + scrim + title); CSS stone-plate fallback
function screenHeader(title, imgSrc) {
  const h = el("div", "screen-header");
  h.innerHTML =
    (typeof photoOr === "function" ? photoOr(imgSrc, "") : "") +
    `<div class="screen-header-scrim"></div><div class="screen-header-title">${title}</div>`;
  return h;
}

// 格付けバッジ（杯名はそのまま＋格を併記＝案A）。表示のみで収支ロジックは不変。
const RACE_GRADE = { 1: "新人", 2: "1勝", 3: "OP", 4: "L", 5: "GⅢ", 6: "GⅡ", 7: "GⅠ" };
function gradeBadgeHTML(rank) {
  const g = RACE_GRADE[rank] || ("R" + rank);
  const tier = rank >= 7 ? "g1" : rank >= 6 ? "g2" : rank >= 5 ? "g3" : rank >= 4 ? "gl" : "gn";
  return `<span class="grade-badge ${tier}">${g}</span>`;
}
// レース番号＝時間帯（朝→夜）。第一〜第五の並びを直感的に。
//   ★絵文字（🌅☀️🌇🌆🌙）をやめ、線のアイコン＋時間帯ごとの「日の帯」の色に（2026-12-06・表示のみ）。
const RACE_TIME_LABEL = { 1: ["sunrise", "朝"], 2: ["sun", "昼"], 3: ["sunset", "夕"], 4: ["sunset", "薄暮"], 5: ["moon", "夜"] };
function raceTimeTag(n) {
  const t = RACE_TIME_LABEL[n];
  return t ? `<span class="rs-time rt-${n}">${gi(t[0])}${t[1]}</span>` : `<span class="rs-time">第${n}</span>`;
}
function renderRaceSelect(options) {
  // 出走表の矢印で戻った一度だけ、読んでいた組を元の位置に戻す。
  // 投票後の「次のレース」や別の入口まで前の組に飛ばさない。
  const from = options?.fromCard;
  // ★新しいセーブでは、どの入口から来ても先に第1話の出会いを通す（2026-11-23）。サケは「最初から会っている」扱いなのに、
  //   第1話を読まずにレースへ行けたため、名乗る前のサケが名前つきで助言し、初陣祝いは名無しの「門前の女」が渡す
  //   食い違いが出ていた。出会いが済むと ui_story.js がそのまま注目レースの出走表へ送る＝遠回りにならない。
  if (typeof chapterRead === "function" && !chapterRead("1") && !((state.player.completedRaces || 0) > 0)
      && typeof renderStoryChapter === "function") { renderStoryChapter("1"); return; }
  delete state.ui.raceOrigin;
  state.ui.screen = "race_select";
  // ★開幕のミミの一言（first_race_intro_mimi）が終わった直後に、Lv.1「ドロミズすすりマン」を
  //   授ける（ユーザー案）。称号システムがここで一気に伝わり、しかも笑いになる。
  //   runEventHooks は喋り終わりの Promise を返すので、その後に出す＝セリフに被らない。
  // ★財布が空で後回しにした助言（3連敗の賭式の話など・event_hooks.js deferWhileBroke）は、立て直してから最初のここで出す
  //   （2026-11-14）。会話の列は直列なので、上のフックの会話のすぐあとに続く。
  const _selTalk = runEventHooks("beforeRaceSelect");
  const _laterTalk = (typeof flushDeferredEvents === "function") ? flushDeferredEvents() : null;
  Promise.all([_selTalk, _laterTalk]).then(function () {
    try { if (typeof maybeCelebrateLiving === "function") maybeCelebrateLiving(); } catch (e) {}
  });
  const app = beginScreen();
  app.appendChild(screenHeader("レース選択", "images/race_header.webp"));
  if (typeof chapterDestination === "function") {
    const dest = chapterDestination(), ticket = state.ui.backTo;
    const ofSerial = ticket?.kind === "serial" && typeof kikoSerialNext === "function" && kikoSerialNext();
    if (state.ui.poroTrip != null && state.ui.poroTrip === state.player.completedRaces && !poroFound()) {
      const awaiting = poroAppraisalWaiting();
      const goal = awaiting ? "鑑定中　あと" + awaiting.left + "戦。どの組を走っても、結果画面に知らせが届く" :
        "相棒探し　どの子でも単勝あと" + Math.max(0, 2 - (state.player.wins || 0)) + "勝で、レース場の裏へ";
      app.appendChild(el("div", "jl-intent", goal));
    } else if(ticket?.kind==="shelf" && ticket.count===state.player.completedRaces && ["島さんぽ","フォト日記"].includes(ticket.id)) {
      app.appendChild(el("div","jl-intent","単勝で一着を当てると、"+ticket.id+"へ"));
    } else if (state.ui.placeTrial || state.ui.wideTrial) {
      app.appendChild(el("div","jl-intent",window.TracksideTalk?.trialIntent() || (state.ui.wideTrial?"ワイド":"複勝")));
    } else if (ofSerial && !ofSerial.ready && ofSerial.ep.id === ticket.id) {
      app.appendChild(el("div", "jl-intent", "連載 第" + ofSerial.no + "回　" + kikoNeedHtml(ofSerial.needs[0])));
    } else if (dest?.type === "race" && state.player.completedRaces > 0 && !window.JourneyLinks?.query()) {
      const word = dest.id === "2" && _gBuniqro() ? dest.home + "　どのレースでも、勝ち負けは自由" :
        dest.id === "3" && !(state.player.wins > 0) ? "単勝で一着を当てると、島におでかけ" :
        Number(dest.id) >= 4 ? chapterGapLeft(String(dest.id - 1)) <= 1 ? "次の一戦のあと、新しい出会いへ" : dest.home : dest.home;
      app.appendChild(el("div", "jl-intent", "第" + dest.id + "話へ　" + word));
    }
  }
  window.ShinganAtlasUI?.homeward?.(app,"notes");

  // ★金欠ガード（2026-08-02・実機プレイ指摘「コイン0でもレースに進めてしまう」）。
  //   賭けられないのにレースを選ばせるのは行き止まり。目立つ一枚を最上部に置き、無心へ送る。
  //   レース一覧自体は下見できるよう残す（表示専用・数値非干渉）。
  if ((typeof playerBroke === "function") ? playerBroke() : (((state.player && state.player.coins) || 0) <= 0)) {
    const bk = el("button", "broke-cta",
      `<span class="broke-ic">${gi("hand")}</span><span class="broke-tx"><b>${((state.player && state.player.coins) || 0) <= 0 ? "コインが尽きています" : "ごはん代が足りません"}</b><small>ホームで「無心する」と、村のみんなが少しずつ分けてくれます</small></span><span class="broke-go">▸</span>`);
    bk.onclick = () => renderHome();
    app.appendChild(bk);
  } else if (hungryNeedsMeal()) {
    app.appendChild(hungryCtaEl());
  }

  // 本日の注目レース — a prominent, daily-rotating spotlight
  try {
    // 受け取り前＝本日の注目レース／受け取り後＝別の「つぎの一戦」（nextRaceSuggestion）。
    const _sug = nextRaceSuggestion();
    const feat = _sug.race;
    if (feat && !window.JourneyLinks?.query()) {
      const claimed = (typeof _epochDay === "function") && state.player.featuredDoneDay === _epochDay();
      const fc = el("div", "feat-race");
      const theme = REGION_THEME[feat.region];
      if (theme) fc.style.setProperty("--region-accent", theme.accent);
      fc.innerHTML =
        `<div class="feat-tag">${_sug.featured ? "★ 本日の注目レース ★" : "★ つぎの一戦 ★"}</div>` +
        `<div class="feat-name">${gradeBadgeHTML(feat.rank)}${raceFullName(feat)}</div>` +
        `<div class="feat-meta">ランク${feat.rank}　${RANKS[feat.rank].label}　｜　${DISTANCE[feat.distance].label}　｜　${WEATHERS[feat.weather].label}</div>` +
        `<div class="feat-purpose">${raceBlurb(feat)}</div>` +
        `<div class="feat-reward ${claimed ? "done" : ""}">${claimed ? "本日の参加賞は 受取済み ✓" : featuredAvailable(feat) ? gi("gift") + " 結果にかかわらず、完走で参加賞" : "次の一戦から、注目レースが入れ替わります"}</div>` +
        `<button class="feat-go">${_sug.featured ? "注目レースへ ▶" : "このレースへ ▶"}</button>`;
      const _fph = _regionCoursePhoto(feat.region);   // 注目カードの背にもコースの写真（右側にうっすら）
      if (_fph) { fc.classList.add("feat-photo"); fc.style.setProperty("--feat-photo", `url("${_fph}")`); }
      fc.querySelector(".feat-go").onclick = () => renderRaceDetail(feat);
      app.appendChild(fc);
    }
  } catch (e) {}

  // 1枚のレースカード（カード全体タップ＋地方アクセント＋時間帯/距離/天候/上限＋コース早→中→後＋目的）
  // hideRegion: 地域別タブでは見出しに地域名があるので、カード名から冗長な地域接頭辞を外す。
  const buildRaceCard = (r, locked, hideRegion) => {
    const theme = REGION_THEME[r.region];
    const card = el("div", "rs-card" + (locked ? " locked" : ""));
    if (theme) { card.setAttribute("data-region", r.region); card.style.setProperty("--region-accent", theme.accent); }
    const wager = fmtCoins(RANKS[r.rank].maxWager * (VILLAGE_MULT[state.player.villageLevel] || 1));
    let name = raceFullName(r);
    if (hideRegion) {
      // 地域別タブ：見出しに地域名があるので接頭の地域名を外す。さらにグレード章（新人/1勝…）が
      // 続く場合はグレードバッジと重複するので外し、「新人 新人競竜杯」のような二重表記を避ける。
      if (name.indexOf(r.region) === 0) name = name.slice(r.region.length).replace(/^[ 　]+/, "");
      const gl = RACE_GRADE[r.rank];
      if (gl && name.indexOf(gl) === 0) name = name.slice(gl.length).replace(/^[ 　]+/, "");
    }
    card.innerHTML =
      `<div class="rs-card-main">` +
        `<div class="rs-head">${raceTimeTag(r.number)}` +
          `<span class="rs-name">${gradeBadgeHTML(r.rank)}${name}</span></div>` +
        `<div class="rs-meta"><span class="rs-chip">${DISTANCE[r.distance].label}</span>` +
          `<span class="rs-chip">${WEATHERS[r.weather].label}</span>` +
          `<span class="rs-chip wager">上限 ${wager}</span></div>` +
        `<div class="rs-course"><span>${getSection("early", r.early).label}</span><i>→</i><span>${getSection("mid", r.mid).label}</span><i>→</i><span>${getSection("late", r.late).label}</span></div>` +
        (locked ? `<div class="rs-lock">${gi("lock")} ランク${r.rank} で解放</div>` : `<div class="rs-purpose">${raceBlurb(r)}</div>`) +
      `</div>` +
      `<div class="rs-arrow" aria-hidden="true">${locked ? gi("lock") : "▶"}</div>`;
    if (!locked) {
      card.dataset.race = r.id;
      card.setAttribute("role", "button");
      card.tabIndex = 0;
      card.onkeydown = ev => {
        if ((ev.key === "Enter" || ev.key === " ") && !ev.repeat) { ev.preventDefault(); card.click(); }
      };
      card.onclick = () => {
        _heroRect = card.getBoundingClientRect();
        state.ui.raceOrigin = {id:r.id, top:_heroRect.top};
        renderRaceDetail(r);
      };
    }
    return card;
  };

  // 選び方を2系統で切替：📍場所（地域）別＝第一〜第五が見やすい ／ 🏆格（ランク）別。
  const byRank = {}, byRegion = {};
  RACES.forEach(r => { (byRank[r.rank] = byRank[r.rank] || []).push(r); (byRegion[r.region] = byRegion[r.region] || []).push(r); });
  const ranks = Object.keys(byRank).map(Number).sort((a, b) => a - b);
  const regions = Object.keys(byRegion);   // RACES定義順（おおむねランク昇順）

  // ── 操作バー（sticky）：並べ替え（地域順/格順）＋表示フィルタ（今いける/すべて）。
  //    旧「モード→タブ→カード」の往復をやめ、1スクロールのグループ表示で全体を一望できる。
  let mode = state.ui.raceMode || "region";
  if (state.ui.raceShowLocked == null) state.ui.raceShowLocked = false;
  const ctrl = el("div", "rs-ctrl");
  const sortSeg = el("div", "rs-seg");
  const sRegion = el("button", "rs-seg-b", gi("pin") + " 地域順");
  const sRank = el("button", "rs-seg-b", gi("trophy") + " 格順");
  sortSeg.appendChild(sRegion); sortSeg.appendChild(sRank);
  const lockToggle = el("button", "rs-lockbtn", "");
  ctrl.appendChild(sortSeg); ctrl.appendChild(lockToggle);
  window.JourneyLinks?.filterBar(ctrl);
  // ★距離しぼり（P-7・2026-08-01）。
  //   実測：第4話相当（ランク4）で35レース＝**5.7画面ぶんのスクロール**。長い。
  //   ただし直し方として「検索ボックス」は採らない。レースに覚えられる固有名が無く
  //   （「グランドクロック第三」等）、プレイヤーは**打ち込む言葉を持っていない**＝空振りする。
  //   「おすすめレース」も置かない。どれが自分に良いかを画面が教えるのは答えを渡すこと。
  //   置くのは**プレイヤー自身の仮説を試す道具**：勝敗を分けるのは距離なので、
  //   「短距離は逃げが残るのでは？」と思った人が短距離だけ並べて確かめられるようにする。
  //   ★純粋な表示フィルタ。着順・オッズ・配当・出走表には一切触れない。
  const DIST_SEG = [["all", "全部"], ["short", "短"], ["mid", "中"], ["long", "長"], ["marathon", "超長"]];
  if (!state.ui.raceDist) state.ui.raceDist = "all";
  const distSeg = el("div", "rs-seg rs-seg--dist");
  const distBtns = DIST_SEG.map(([k, lb]) => {
    const b = el("button", "rs-seg-b", lb);
    b.onclick = () => { state.ui.raceDist = k; syncCtrl(); renderList(); };
    distSeg.appendChild(b); return { k: k, b: b };
  });
  // ★2段目としてひとまとまりにする（📏だけ1段目の右端に取り残されるのを防ぐ）
  const distRow = el("div", "rs-distrow");
  distRow.appendChild(el("span", "rs-seg-lb", gi("ruler") + " 距離"));
  distRow.appendChild(distSeg);
  ctrl.appendChild(distRow);
  app.appendChild(ctrl);

  // 連載の帯から該当する組を出す。追っている竜もそこを走るなら、カメラの目印を保つ。
  const course = typeof kikoSerialCourseTarget === "function" && kikoSerialCourseTarget();
  if (course && window.JourneyLinks && JourneyLinks.query()?.region!==course.region) {
    const runner=JourneyLinks.query()?.id;
    const keep=runner && JourneyLinks.byRunner({region:course.region}).some(a=>a.d.id===runner);
    const pick=el("button","rs-kiko",
      `<span class="rs-kiko-k">連載 第${course.no}回</span><span class="rs-kiko-t">${kikoNeedHtml(course.text)}</span>`);
    pick.type="button";
    pick.appendChild(el("small","rs-kiko-go",runner&&!keep?"竜を外して絞る ›":"ここで絞る ›"));
    pick.onclick=()=>{
      const n=kikoSerialNext();
      if(n?.no===course.no)JourneyLinks.remember("serial",n.ep.id);
      JourneyLinks.filterCourse(course.region,keep?runner:undefined);
    };
    app.appendChild(pick);
  }
  const listWrap = el("div", "rs-list");
  app.appendChild(listWrap);

  function renderList() {
    listWrap.innerHTML = "";
    const showLocked = state.ui.raceShowLocked;
    const groups = [];
    if (mode === "region") {
      regions.forEach(reg => {
        const races = (byRegion[reg] || []).slice().sort((a, b) => a.number - b.number || a.rank - b.rank);
        groups.push({ title: reg.replace(/地域$/, ""), sub: "第一〜第五（朝→夜）", races, hideRegion: true });
      });
    } else {
      ranks.forEach(rk => {
        const races = (byRank[rk] || []).slice().sort((a, b) => a.region.localeCompare(b.region) || a.number - b.number);
        groups.push({ title: (RANKS[rk] && RANKS[rk].label) || ("ランク" + rk), sub: races.length + "レース", races, grade: rk });
      });
    }
    let shownAny = 0, hiddenLocked = 0;
    const dist = state.ui.raceDist || "all";
    groups.forEach(g => {
      const inDist = g.races.filter(r => (dist === "all" || r.distance === dist) && (!window.JourneyLinks || JourneyLinks.matches(r)));
      const vis = inDist.filter(r => showLocked || r.rank <= state.player.rank);
      hiddenLocked += inDist.length - vis.length;
      if (!vis.length) return;
      shownAny += vis.length;
      const sub = vis.length === g.races.length ? g.sub : vis.length + "レース";
      const head = el("div", "rs-grp-head",
        `<b>${mode === "rank" ? gradeBadgeHTML(g.grade) : gi("pin", "rs-grp-pin")}${g.title}</b><span>${sub}</span>`);
      // ★地域の見出しに、そのコースの写真を敷く（2026-11-12）。文字だけの一覧だったレース選択に、
      //   「どんな場所で走るのか」を絵で出す。写真は島の地図のコース写真（KONRON_SPOTS の region つき）を読むだけ。
      if (mode !== "rank") {
        const _ph = _regionCoursePhoto(vis[0] && vis[0].region);
        if (_ph) { head.classList.add("rs-grp-photo"); head.style.backgroundImage = `linear-gradient(90deg, rgba(8,12,16,.86) 0%, rgba(8,12,16,.55) 46%, rgba(8,12,16,.12) 100%), url("${_ph}")`; }
      }
      listWrap.appendChild(head);
      const body = el("div", "rs-rank-body");
      vis.forEach(r => body.appendChild(buildRaceCard(r, r.rank > state.player.rank, g.hideRegion)));
      listWrap.appendChild(body);
    });
    if (!shownAny) {
      listWrap.appendChild(el("div","condition-line",dist!=="all"?"この距離で今走れる組はありません。":"この条件で今走れる組はありません。"));
      const reset=el("button","secondary rs-clear-search",dist!=="all"?"すべての距離で探す":"絞り込みをすべて解除");
      reset.type="button";reset.onclick=()=>{
        if(dist==="all")delete state.ui.runnerQuery;
        state.ui.raceDist="all";renderRaceSelect();
      };
      listWrap.appendChild(reset);
    }
    else if (!showLocked && hiddenLocked > 0) listWrap.appendChild(el("div", "rs-morehint", `${gi("lock")} ほか ${hiddenLocked} レースはランクを上げると解放（「すべて表示」でプレビュー）`));
  }
  function syncCtrl() {
    sRegion.classList.toggle("on", mode === "region");
    sRank.classList.toggle("on", mode === "rank");
    lockToggle.classList.toggle("on", state.ui.raceShowLocked);
    lockToggle.innerHTML = state.ui.raceShowLocked ? gi("unlock") + " すべて表示中" : "▶ 今いけるレース";
    distBtns.forEach(function (d) { d.b.classList.toggle("on", (state.ui.raceDist || "all") === d.k); });
  }
  sRegion.onclick = () => { mode = "region"; state.ui.raceMode = "region"; syncCtrl(); renderList(); };
  sRank.onclick = () => { mode = "rank"; state.ui.raceMode = "rank"; syncCtrl(); renderList(); };
  lockToggle.onclick = () => { state.ui.raceShowLocked = !state.ui.raceShowLocked; syncCtrl(); renderList(); };
  syncCtrl(); renderList();

  const way = window.JourneyLinks?.backAction("race_select");
  if (way) {
    const link = el("button", "jl-result-return", "‹ " + JourneyLinks.backLabel(way));
    link.type = "button"; link.onclick = way.go;
    app.appendChild(link);
  }
  if (from && Number.isFinite(from.top)) {
    const recent = Array.from(listWrap.querySelectorAll(".rs-card[data-race]")).find(c=>c.dataset.race===from.id);
    if (recent) {
      recent.classList.add("rs-recent");
      recent.setAttribute("aria-current","true");
      recent.querySelector(".rs-arrow").innerHTML = "確認済<br>▶";
      requestAnimationFrame(() => {
        if (!recent.isConnected || state.ui.screen!=="race_select") return;
        const r = recent.getBoundingClientRect(), min = ctrl.offsetHeight + 6;
        const y = Math.max(min,Math.min(from.top,innerHeight-r.height-6));
        scrollPlayAreaBy(r.top-y);
        recent.focus({preventScroll:true});
      });
    }
  }
  const back = el("button", "secondary", "ホームへ"); back.onclick = renderHome;
  app.appendChild(back);
}

// Reusable fold/expand (accordion) section — lets the player control how much of
// each info block is shown, so the bet flow isn't buried under reference data.
function uiCollapsible(headerHTML, openByDefault) {
  const wrap = el("div", "ui-collapse" + (openByDefault ? " open" : ""));
  const head = el("button", "ui-collapse-head",
    `<span class="uc-title">${headerHTML}</span><span class="uc-chev">▾</span>`);
  const body = el("div", "ui-collapse-body");
  head.onclick = () => wrap.classList.toggle("open");
  wrap.appendChild(head); wrap.appendChild(body);
  return { wrap, body };
}

// ── レース条件の用語ヘルプ ────────────────────────────────────────────
// 格・距離・天候・地形のチップをタップすると開く説明。
// ★重要：文章は data_ranks / data_weather / data_courses の実データから機械的に
//   導出する（weights の上位2つ＝効く能力）。手で書いた説明文を別に持つと、
//   コースや天候を足したときに説明だけ古くなって嘘をつくため。
const TERM_STAT_JP = { speed: "速さ", stamina: "底力", fire: "闘志", wing: "翼", turn: "旋回", nerve: "気性" };

// weights マップ（合計1.0）から、効く能力を重い順に n 個返す。
function termTopStats(weights, n) {
  return Object.keys(weights || {})
    .filter(k => weights[k] > 0)
    .sort((a, b) => weights[b] - weights[a])
    .slice(0, n || 2)
    .map(k => TERM_STAT_JP[k] || k);
}

function termRow(ic, label, sub) {
  return `<div class="mm-row"><span class="mm-ic">${ic}</span><div><b>${label}</b><small>${sub}</small></div></div>`;
}

function showRaceTermInfo(kind, race) {
  if (kind === "rank") {
    const r = RANKS[race.rank] || {};
    const cap = r.maxWager * (VILLAGE_MULT[state.player.villageLevel] || 1);
    const available = Math.floor(Math.min(state.player.coins,cap));
    const c = state.current, w = $("wager"), onSheet = c?.race === race && w && $("slip-mini");
    const editStake = onSheet && available > 0 ? {label:"賭け金を変える",fn:()=>{
      if (c !== state.current || !w.isConnected) return;
      if (onSheet.closest(".bd-slip")?.classList.contains("collapsed")) onSheet.click();
      $("wager-minus")?.focus({preventScroll:true});
    }} : null;
    showInfoPopup(`${giRankU()} ${r.label}（R${race.rank}）`,
      termRow(giCoinU(), `この一戦の上限　${fmtCoins(cap)}コイン`, `暮らしLv${state.player.villageLevel}の補正込み。手持ちから使えるのは${fmtCoins(available)}コインまで。`) +
      termRow(gi("chart"), `単勝は最大${r.capsWin}倍`, "一着を当てたときの倍率。竜を選ぶと払戻額が見えます。") +
      termRow(gi("eye"), "Rはレースの格", "上の格ほど評判や戦績で人気が動きます。「相談」のドラゴン情報で、人気と能力を見比べられます。"),
      null,editStake);
    return;
  }
  if (kind === "distance") {
    const d = DISTANCE[race.distance] || {};
    const heavy = d.mult > 1;
    showInfoPopup(`${gi("ruler")} ${d.label}`,
      termRow(gi("ruler"), "走る距離", "長いほどスタミナの消耗が激しくなります。") +
      termRow(gi("heart"), heavy ? "底力が重要" : (d.mult < 1 ? "底力より速さ" : "バランス型"),
        heavy
          ? `距離が長いぶんスタミナの減りが約${Math.round(d.mult * 100)}%。底力の低い竜は終盤で失速しやすくなります。`
          : (d.mult < 1
            ? "短いのでスタミナ切れは起きにくく、速さと出だしがそのまま結果になりやすい条件です。"
            : "極端に有利不利の出にくい標準の距離です。竜の総合力が素直に出ます。")));
    return;
  }
  if (kind === "weather") {
    const w = WEATHERS[race.weather] || {};
    const top = termTopStats(w.weights, 2);
    showInfoPopup(`${raceWeatherIc(race.weather)} ${w.label}`,
      termRow(raceWeatherIc(race.weather), "当日の天候", "天候によって、どの能力が結果に効くかが変わります。") +
      termRow(gi("sparkles"), `この天候で効くのは「${top.join("・")}」`, `${w.label}の日は、この能力が高い竜ほど本来の力を出せます。出走表で見比べてみてください。`));
    return;
  }
  // early / mid / late ＝ コースの地形
  const phaseJP = { early: "序盤", mid: "中盤", late: "終盤" }[kind];
  const s = getSection(kind, race[kind]);
  if (!s) return;
  const top = termTopStats(s.weights, 2);
  let body =
    termRow(gi("map"), `${phaseJP}の地形`, "コースは序盤・中盤・終盤で地形が変わり、区間ごとに効く能力が違います。") +
    termRow(gi("sparkles"), `ここで効くのは「${top.join("・")}」`, `${s.label}では、この能力が高い竜が前に出やすくなります。`);
  if (s.terrain) {
    body += termRow(gi("heart"), `${TERM_STAT_JP[s.terrain.stat] || s.terrain.stat}が低いと消耗する`,
      `${s.label}は走るだけでスタミナを削る地形です。${TERM_STAT_JP[s.terrain.stat] || ""}が足りない竜は、ここで消耗して後半に響きます。`);
  }
  showInfoPopup(`${gi("map")} ${s.label}`, body);
}
// 天候の印（絵文字の代わり・表示のみ）
function raceWeatherIc(key) {
  return gi({ clear: "sun", rain: "umbrella", strong_wind: "wind", thunder: "zap", fog: "fog" }[key] || "sun");
}

// ★前の一戦の学び → 次の出走表（2026-11-23・Codex 指摘「『速さで負けた』などの反省が、次の出走表で何を見ればいいかにつながらない」）。
//   結果から1つだけ「流れ」か「人気」の学びを取り出して保存し、次の出走表の上に、今回の出走表で同じ所を見る数字と並べて出す。
//   読むだけ・表示用（着順・オッズ・払戻には触れない）。何も学びが無い一戦なら消す。
function raceLessonOf(c) {
  const rr = c && c.raceResult, od = c && c.oddsResult;
  if (!rr || !od || !rr.entries || !rr.entries.length) return null;
  const pace = (rr.pace && rr.pace.type) || "standard";
  const win = rr.entries[0].dragon;
  const fav = od.oddsData.find(o => o.popularityRank === 1);
  const favE = fav && rr.entries.find(e => e.dragon.id === fav.dragonId);
  const front = s => s === "escape" || s === "front";
  if ((pace === "high" || pace === "very_high") && !front(win.style))
    return { kind: "fast", text: "流れが速い一戦で、後ろから来た" + win.name + "が勝った" };
  if (pace === "slow" && front(win.style))
    return { kind: "slow", text: "流れが落ち着いて、前に行った" + win.name + "がそのまま残った" };
  if (favE && favE.rank > 3)
    return { kind: "favfade", text: "1番人気の" + favE.dragon.name + "が" + favE.rank + "着に沈んだ" };
  return null;
}
function raceLessonStrip(race, oddsResult) {
  const L = state.player && state.player.lastLesson;
  if (!L || !L.text || !((state.player.completedRaces || 0) > 0)) return null;
  let now = "";
  if (L.kind === "fast" || L.kind === "slow") {
    const ds = getRaceDragons(race);
    const n = ds.filter(d => d.style === "escape" || d.style === "front").length;
    now = `この出走表の逃げ・先行は <b>${n}頭</b>（${ds.length}頭中）。前に行く竜が多いほど、流れは速くなりやすい。`;
  } else if (L.kind === "favfade") {
    const f = oddsResult.oddsData.find(o => o.popularityRank === 1);
    const d = f && DRAGONS.find(x => x.id === f.dragonId);
    if (d) now = `今回の1番人気は <b>${d.name}</b>（単${f.winOdds.toFixed(1)}）。人気の理由が、このコースに合っているか見てみよう。`;
  }
  if (!now) return null;
  const s = el("div", "bd-lesson");
  s.innerHTML = `<span class="bd-lesson-k">${gi("notebook")} 前の一戦から</span><span class="bd-lesson-t">${L.text}。</span><span class="bd-lesson-n">${now}</span>`;
  return s;
}

function renderRaceDetail(race, options = {}) {
  // ★新しいセーブでは、どの入口から来ても先に第1話の出会いを通す（2026-11-23）。サケは「最初から会っている」扱いなのに、
  //   第1話を読まずにレースへ行けたため、名乗る前のサケが名前つきで助言し、初陣祝いは名無しの「門前の女」が渡す
  //   食い違いが出ていた。出会いが済むと ui_story.js がそのまま注目レースの出走表へ送る＝遠回りにならない。
  if (typeof chapterRead === "function" && !chapterRead("1") && !((state.player.completedRaces || 0) > 0)
      && typeof renderStoryChapter === "function") { renderStoryChapter("1"); return; }
  state.ui.screen = "race_detail";
  if (typeof rcWarmFieldGuide === "function") rcWarmFieldGuide(race);
  // 後回しにした助言が、レース選択を通らずに賭け画面へ来た場合でも、賭ける前に出る（ふつうはレース選択で出し終えている＝何もしない）
  // 一着を聞いた後の描き直しは新しい出走ではない。助言や応援を二度発火しない。
  // 食事から戻るときも、一度見た出走表の続き。試走の調子、券、観戦の印を引き継ぐ。
  const resumed = options?.fromMeal && window.JourneyLinks?.heldSheet()===race;
  window.JourneyLinks?.dropSheet();
  const redraw = resumed || (options?.consultation && state.current?.race === race && !!state.current._celestiaRevealed);
  const atTrack = redraw ? (state.current.trackVoices || []) : [];
  if (!redraw) {
    try { if (typeof flushDeferredEvents === "function") flushDeferredEvents(); } catch (e) {}
    runEventHooks("afterRaceSelect", { race, onSheet:atTrack });
  }

  // §09 §12-16 Entry encouragement opportunity (may modify entries).
  state.current = state.current || {};
  state.current.trackVoices = atTrack;
  if (!redraw) {
    delete state.current.watchSection;
    delete state.current.fieldWatchDraft;
    delete state.current.fieldWatch;
    // 新しい出走表と直前の決着を組み合わせて、架空の一戦を手帖に残さない。
    // 直前の的中／外れは、ごはんのおごりと帰宅時のせりふのために残す。
    if (state.current.settled) {
      delete state.current.raceResult;
      delete state.current.settled;
      delete state.current.timeline;
      delete state.current._betStory;
    }
  }
  // (3) Celestia consult is per-race: reset its reveal when a NEW race opens.
  const _prevRaceId = state.current.race && state.current.race.id;
  if (_prevRaceId !== race.id) { state.current._celestiaRevealed = null; state.current._fixedResult = null; state.current._openAdvisor = null; }
  const _consultActive = !!state.current._celestiaRevealed && _prevRaceId === race.id;
  const sameSheet = resumed || _consultActive;
  const offer = redraw ? state.current._encouragementOverride : maybeOfferEntryEncouragement(race);
  if (!redraw && offer) {
    state.current._encouragementOverride = offer;
    // queue the story dialogue — 立ち絵つきのセリフ演出で（未ロード時は従来モーダルへ）
    if (typeof Dialogue !== "undefined" && Dialogue.play) {
      Dialogue.play(offer.offer.dialogue.map(([speaker, text]) => ({ s: speaker, t: text })));
    } else {
      offer.offer.dialogue.forEach(([speaker, text]) => showEvent(speakerLabel(speaker), text));
    }
  } else if (!redraw) {
    state.current._encouragementOverride = null;
  }

  // Compute odds (market simulation).
  if (!redraw) runEventHooks("beforeEntryList", { race });
  // When Celestia's 神眼 has been consulted this race, REUSE the (collapsed)
  // odds + fixed forms so the reveal stays consistent; otherwise compute fresh.
  const oddsResult = sameSheet ? state.current.oddsResult : simulateMarket(race);
  // Generate trial-run forms shown to the player (cached so they stay
  // consistent during this race-detail session per §07 §11).
  const trialForms = sameSheet ? state.current.trialForms
    : (() => { const tf = {}; getRaceDragons(race).forEach(d => tf[d.id] = generateForm(d)); return tf; })();

  Object.assign(state.current, { race, oddsResult, trialForms, bet: sameSheet && state.current.bet ? state.current.bet : { type: state.ui.wideTrial ? "wide" : state.ui.placeTrial ? "place" : "win", selections: [], wager: 100 } });
  if (!redraw) {
    for (const hook of ["afterEntryList", "beforeDragonPreview", "afterDragonPreview"]) {
      runEventHooks(hook, { race, onSheet:atTrack });
    }
  }

  const app = beginScreen();
  // ★金欠ガード（2026-08-02）：レース選択と同じ一枚を賭け画面にも。賭けられないまま
  //   スリップまで進んで詰まるのを防ぐ（出走表の下見はできるよう画面自体は出す）。
  if ((typeof playerBroke === "function") ? playerBroke() : (((state.player && state.player.coins) || 0) <= 0)) {
    const bk = el("button", "broke-cta",
      `<span class="broke-ic">${gi("hand")}</span><span class="broke-tx"><b>${((state.player && state.player.coins) || 0) <= 0 ? "コインが尽きています" : "ごはん代が足りません"}</b><small>ホームで「無心する」と、村のみんなが少しずつ分けてくれます</small></span><span class="broke-go">▸</span>`);
    bk.onclick = () => renderHome();
    app.appendChild(bk);
  } else if (hungryNeedsMeal()) {
    app.appendChild(hungryCtaEl());
  }
  // Popularity-sorted entries — shared by the pick cards and the dragon-info table.
  const sorted = [...oddsResult.oddsData].sort((a, b) => a.popularityRank - b.popularityRank);
  const betCap = RANKS[race.rank].maxWager * (VILLAGE_MULT[state.player.villageLevel] || 1.0);

  // ===== ★賭け画面リデザイン（2026-07・A骨格＋C演出＝docs/RESEARCH_BETTING_UX.md）＝
  // 「上=レース情報(sticky) / 中=賭式タブ＋出走カード / 下=常設ベットスリップ(sticky・親指ゾーン)」。
  // 数値エンジン(simulateMarket/betOdds/validateBet/runRace)は不変＝表示/UX層のみ。 =====
  const theme = REGION_THEME[race.region];
  const head = el("div", "bd-head");
  if (theme) {
    head.style.setProperty("--region-from", theme.from);
    head.style.setProperty("--region-to", theme.to);
    head.style.setProperty("--region-accent", theme.accent);
  }
  // ★v2（2026-11-26・docs/RACE_SCREENS_V2_DESIGN.md §2）：上の帯は「戻る・レース名・所持コイン」の1行＋条件＋コースの図。
  //   共通ヘッダ（作品名・コイン・ランク）はこの画面では隠し、コインの役目をこの帯が持つ（レース中の画面と同じやり方）。
  //   コースの図＝序盤・中盤・終盤の地形と「効く能力」。効く能力は地形の説明（押すと開く）と同じデータ＝公開情報。
  const _fullNm = raceFullName(race);
  const _shortNm = race.cup ? `${race.cup} 第${race.number}R` : _fullNm;
  const _region = _fullNm.split(" ")[0] || "";
  const _cs = ["early", "mid", "late"].map((ph, i) => {
    const sec = getSection(ph, race[ph]) || {};
    let ic = "";
    try { if (typeof rcThemeOf === "function" && typeof rcTerrainGi === "function") ic = rcTerrainGi(rcThemeOf(race[ph])); } catch (e) {}
    const dem = (typeof termTopStats === "function") ? (termTopStats(sec.weights, 1)[0] || "") : "";
    return `<button type="button" class="bd-cs" data-term="${ph}"><i>${["序盤", "中盤", "終盤"][i]}</i>` +
      `<b><span class="bd-cs-ic">${ic}</span>${sec.label || ""}</b>${dem ? `<small>${dem}が効く</small>` : ""}</button>`;
  }).join("");
  head.innerHTML = `
    <div class="bd-head-top">
      <button class="bd-back" id="back-race-select" type="button" aria-label="レース選択へ戻る">←</button>
      <div class="bd-title"><b>${_shortNm}</b><span class="bd-sub">${_region}</span></div>
      <span class="bd-coin" title="所持コイン"><i>${giCoinU()}</i><b>${fmtCoins(Math.floor(state.player.coins || 0))}</b></span>
    </div>
    <div class="bd-chips">
      <button type="button" class="bd-chip" data-term="rank" aria-label="${RANKS[race.rank].label}の格と賭け金の上限">${giRankU()} R${race.rank} 上限</button>
      <button type="button" class="bd-chip" data-term="distance">${gi("ruler")} ${DISTANCE[race.distance].label}</button>
      <button type="button" class="bd-chip" data-term="weather">${raceWeatherIc(race.weather)} ${WEATHERS[race.weather].label}</button>
    </div>
    <div class="bd-course">${_cs}</div>`;
  if (featuredAvailable(race)) {
    const subtitle = head.querySelector(".bd-sub");
    if (subtitle) subtitle.innerHTML = _region + `　<b class="feature-pay">★ 完走で参加賞</b>`;
  }
  app.appendChild(head);
  const volume=document.getElementById("vol-fab");
  if (volume) head.querySelector(".bd-head-top").appendChild(volume);
  // 格・距離・天候・地形はタップで意味を開く（用語を覚えていなくても賭けの判断ができるように）。
  if (window.appendSeramWatchPrediction) appendSeramWatchPrediction(app, state.current);
  // 差し替わる出走表を最初の画面から触れるよう、任意の読物は同じ見出しの下に置く。
  // 自分で選んだ比較とミズに渡す手帖は、押した結果なのでその場に出す。
  const notebook = el("details", "ff-sheet-notes");
  if (typeof appendReadingJournalReminder === "function") appendReadingJournalReminder(notebook, race);
  try {
    if (!resumed) window.MizuPaper?.prepare(state.current);
    if (!window.MizuPaper?.appendEntry(app, state.current) && !appendRaceStudyPreview(app, race)) {
      const lesson = raceLessonStrip(race, oddsResult);
      if (lesson) notebook.appendChild(lesson);
    }
  } catch (e) {}
  head.querySelectorAll("[data-term]").forEach(b => {
    b.onclick = () => {
      window.Sfx?.play("tick");
      const id = b.dataset.term;
      if (!window.RaceCompare?.open(state.current, id, sorted.map(row => row.dragonId), () =>
          RaceCompare.sync(state.current, head, pickGrid))) showRaceTermInfo(id, race);
    };
  });

  appendJourneyVoices(notebook, atTrack);
  if (notebook.childElementCount) {
    const memory = notebook.querySelector(".rj-reminder");
    const voices = [...notebook.querySelectorAll(".ff-trackside b")].map(b => b.textContent);
    const label = [
      memory ? "前の手帖" + (memory.dataset.runner ? "　" + memory.dataset.runner : "") : (notebook.querySelector(".bd-lesson") ? "前の一戦" : ""),
      voices.length ? voices[0] + "の話" : ""
    ].filter(Boolean).join(" ・ ");
    const legend = el("summary", "");
    legend.textContent = label;
    notebook.prepend(legend);
    app.appendChild(notebook);
  }

  // -- advisor voice line, shown atop a panel once that advisor has been met --
  function advVoiceHeader(key) {
    const cast = STORY_CAST[key];
    if (!cast || !((typeof advisorMet === "function") && advisorMet(key))) return null;   // ★BUGFIX：既読も要る／fail-closed：判定できなければ出さない
    const v = el("div", "adv-voice");
    v.style.setProperty("--cg", cast.color);
    v.innerHTML =
      `<span class="adv-voice-sym">${cast.symbol}</span>` +
      `<span class="adv-voice-body"><span class="adv-voice-name">${cast.name.split("・")[0]}<small>（${cast.tag}）</small></span>` +
      `<span class="adv-voice-line">${storyVoiceLine(key, "consult") || cast.consult}</span></span>`;
    return v;
  }

  // -- the hub itself: a row of advisor marks + a single panel host below --
  function buildAdvisorHub() {
    const ADVS = [
      { key: "mizu",     label: "分析予想",     build: buildMizuPanel, gated: true },
      { key: "makura",   label: "ドラゴン情報", build: buildDragonPanel },
      { key: "sumika",   label: "財政状況",     build: buildFinancePanel },
      { key: "celestia", label: "1着を聞く",    build: buildCelestiaPanel, gated: true },
    ];
    const hub = el("div", "advisor-hub");
    const cap = el("div", "adv-hub-cap", gi("search") + " この一戦をさらに調べる");
    const back = el("button", "ff-adv-back", "出走表へ ↑");
    back.type = "button";
    back.onclick = returnToRunners;
    cap.appendChild(back);
    hub.appendChild(cap);
    const tabRow = el("div", "adv-tabs");
    const host = el("div", "adv-panel-host");
    const btnByKey = {};
    ADVS.forEach(a => {
      // ★門番：出走表(マクラ)・財政(スミカ)は“常に見られる中核情報”なのでパネルは開けたままにし、
      //   まだ出会っていない相手の「正体」だけを伏せる（名前・記号・テーマ色は castNameSafe 系を通す）。
      //   従来は gated の無いタブが短絡して advisorMet を一度も見ず、初回の賭け画面から本名が出ていた。
      let locked = !!a.gated && !((typeof advisorMet === "function") && advisorMet(a.key));   // fail-closed：判定できなければロック
      const name = String((typeof castNameSafe === "function") ? castNameSafe(a.key) : "？？？").split("・")[0];
      const sym = (typeof castSymbolSafe === "function") ? castSymbolSafe(a.key) : "❓";
      const color = (typeof castColorSafe === "function") ? castColorSafe(a.key) : "#8a8175";
      // 救済（破産3回超で“お姉さん”に出会う）でも1着は聞ける。正体（本名/☄️）は castNameSafe 側が第5話まで伏せる。
      if (a.key === "celestia") {
        if (celestiaIsResting()) return;
        if (typeof castStrangerSeen === "function" && castStrangerSeen()) locked = false;
      }
      // 未遭遇の人物の能力も、使えない機能の名前も見せない。救済で会ったお姉さんは従来どおり。
      if (locked) return;
      const b = el("button", "adv-tab");
      b.dataset.key = a.key;
      b.style.setProperty("--cg", color);
      b.innerHTML =
        `<span class="adv-mark">${name.includes("？") ? gi(a.key === "sumika" ? "wallet" : a.key === "makura" ? "dragon" : "comment") : _castGi(sym)}</span>` +
        `<span class="adv-tab-label">${a.label}</span>` +
        `<span class="adv-tab-name">${name}</span>`;
      b.onclick = () => {
        setOpen(state.current._openAdvisor === a.key ? null : a.key);
        if (state.current._openAdvisor) revealAdvice(host);
      };
      btnByKey[a.key] = b;
      tabRow.appendChild(b);
    });
    hub.appendChild(tabRow);
    hub.appendChild(host);
    // ミズに会ったら、出走表の二頭をその場で見比べられる。初回説明のモーダルは重ねない。
    function setOpen(key) {
      if (!btnByKey[key]) key = null;
      state.current._openAdvisor = key || null;
      Object.keys(btnByKey).forEach(k => btnByKey[k].classList.toggle("active", k === key));
      host.innerHTML = "";
      host.classList.toggle("open", !!key);
      if (key) {
        const a = ADVS.find(x => x.key === key);
        if (a) { const p = a.build(); if (p) { window.RaceCompare?.rows(p,sorted); host.appendChild(p); } }
      }
    }
    setOpen(state.current._openAdvisor || null);   // restore across same-race re-renders
    return hub;
  }

  // -- ミズ：分析予想パネル — 人気の理由を分解→はがした実力評価で本命/対抗/穴。
  //    総資産3000でミズと出会うまではロック表示（彼女の章「ミズの分析予想」に対応）。 --
  function buildMizuPanel() {
    const unlocked = (typeof advisorMet === "function") && advisorMet("mizu");   // ★BUGFIX：既読も要る／fail-closed
    if (!unlocked) {
      const wrap = el("div", "card adv-panel adv-locked mizu-locked");
      wrap.style.setProperty("--cg", (typeof castColorSafe === "function") ? castColorSafe("mizu") : "#8a8175");   // 未登場＝無彩色
      wrap.innerHTML =
        `<div class="cel-lock-row"><span class="cel-lock-sym">${gi("lock")}</span>` +
        `<div class="cel-lock-body"><div class="cel-lock-title">分析予想は、まだ読めない</div>` +
        `<div class="cel-lock-sub">第2話を読むと、人気の理由と、本命・対抗・穴の予想を聞けます。</div></div></div>`;
      return wrap;
    }
    const a = state.current.mizuSheet?.advice || generateMizuAnalysis(race, oddsResult, state.current.trialForms);
    const wrap = el("div", "card adv-panel mizu-panel");
    const v = advVoiceHeader("mizu"); if (v) wrap.appendChild(v);
    // 人気の理由を分解（はがす前）
    const pop = el("div", "mz-pop");
    pop.innerHTML = `<div class="mz-h">人気の理由を分解</div>` +
      a.popular.map(p =>
        `<div class="mz-pop-row${p.overhyped ? " over" : ""}" data-place="${p.popRank}">` +
        `<span class="mz-pop-rank">${p.popRank}番人気</span>` +
        `<span class="mz-pop-body"><b>${p.name}</b><span class="mz-pop-reason">${p.reason}</span></span>` +
        `<span class="mz-pop-verdict">${p.verdict}</span></div>`
      ).join("");
    wrap.appendChild(pop);
    // はがした上での本命・対抗・穴
    const picks = el("div", "mz-picks");
    const card = (role, label, p) =>
      `<div class="mz-pick ${role}" data-place="${p.popRank}">` +
      `<span class="mz-badge">${label}</span>` +
      `<span class="mz-pick-main"><b>${p.name}</b>` +
      `<span class="mz-pick-meta">${p.popRank}番人気・単${p.winOdds.toFixed(1)}・${p.style}</span>` +
      `<span class="mz-pick-why">${p.why}</span></span></div>`;
    picks.innerHTML = `<div class="mz-h">人気をはがした、私の予想</div>` +
      card("honmei", "◎ 本命", a.honmei) +
      card("taikou", "○ 対抗", a.taikou) +
      card("ana", "★ 穴", a.ana);
    wrap.appendChild(picks);
    window.MizuPaper?.appendEntry(wrap, state.current, true);
    wrap.appendChild(el("div", "mz-foot", "※ オッズは観客の願望が混ざった値。これは公開情報からの実力評価による予想で、的中を保証するものではありません。"));
    return wrap;
  }

  // -- スミカ：財政状況パネル（所持金から賭け金の目安を提案。タップで賭金へセット） --
  function buildFinancePanel() {
    const wrap = el("div", "card adv-panel fin-panel");
    const v = advVoiceHeader("sumika"); if (v) wrap.appendChild(v);
    const coins = Math.max(0, Math.floor(state.player.coins));
    const cap = Math.floor(betCap);
    const head = el("div", "fin-head");
    head.innerHTML =
      `<div class="fin-stat"><span class="fin-k">所持金</span><span class="fin-v">${fmtCoins(coins)}</span></div>` +
      `<div class="fin-stat"><span class="fin-k">この一戦の上限</span><span class="fin-v">${fmtCoins(cap)}</span></div>`;
    wrap.appendChild(head);
    wrap.appendChild(el("div", "fin-lead", "いまの所持金から、無理なく賭けられる目安です。タップすると賭金にセットします。"));
    const tiers = [
      { label: "手堅く",     pct: 0.05, cls: "t-safe", note: "日々を切らさない最小の勝負" },
      { label: "ほどほど",   pct: 0.10, cls: "t-mid",  note: "生活と両立する標準の賭け" },
      { label: "勝負どころ", pct: 0.20, cls: "t-bold", note: "自信があるときの上限目安" },
    ];
    const amtOf = pct => Math.max(1, Math.min(Math.floor(coins * pct), cap, coins));
    const row = el("div", "fin-tiers");
    const tip = el("div", "fin-tip");
    // 一戦の上限が低いとき、同額の提案を異なる三通りのように見せない。
    const amounts = new Set();
    tiers.forEach(t => {
      const amt = amtOf(t.pct);
      if (amounts.has(amt)) return;
      amounts.add(amt);
      const b = el("button", "fin-tier " + t.cls);
      b.innerHTML =
        `<span class="ft-label">${t.label}</span>` +
        `<span class="ft-amt">${fmtCoins(amt)}</span>` +
        `<span class="ft-pct">${amt >= cap ? "一戦の上限" : "所持の約" + Math.round(amt/Math.max(1,coins)*100) + "%"}</span>` +
        `<span class="ft-note">${t.note}</span>`;
      b.onclick = () => {
        if (typeof setWager === "function") setWager(amt);   // keeps slider + chips in sync
        else { const w = $("wager"); if (w) w.value = amt; if (typeof updateExpected === "function") updateExpected(); }
        row.querySelectorAll(".fin-tier").forEach(x => x.classList.remove("chosen"));
        b.classList.add("chosen");
        const need = !(state.current.betSel && state.current.betSel.length);
        tip.textContent = `賭け金を${fmtCoins(amt)}コインにしました。`;
        const view = el("button", "", need ? "この額で竜を選ぶ ↑" : "選んだ竜を確認する ↑");
        view.type = "button";
        view.onclick = returnToRunners;
        tip.appendChild(view);
      };
      row.appendChild(b);
    });
    wrap.appendChild(row);
    wrap.appendChild(tip);
    wrap.appendChild(el("div", "fin-caution", "全額は賭けない——余力が、次の一戦を生みます。"));
    return wrap;
  }

  // -- セレスティア：1着を聞く（出会っていれば2段階の神眼、未登場ならロック表示） --
  // 解放＝第5話を読んで出会う（advisorMet）or「救済」＝破産3回超で“知らないお姉さん”に出会う（js/epilogue_engine.js）。
  function buildCelestiaPanel() {
    // ★門番：総資産だけで開くと、第5話未読でも神眼（結果固定＋オッズ1.1倍）というゲーム効果まで発動してしまう。
    //   同じ画面のタブは advisorMet で🔒なので自己矛盾にもなっていた。advisorMet に統一（fail-closed）。
    const met = (typeof advisorMet === "function") && advisorMet("celestia");
    const stranger = (typeof castStrangerSeen === "function") && castStrangerSeen();
    if (met || stranger) { const cel = celestiaSectionEl(); if (cel) return cel; }
    const wrap = el("div", "card adv-panel cel-locked");
    wrap.style.setProperty("--cg", (typeof castColorSafe === "function") ? castColorSafe("celestia") : "#8a8175");   // 未登場＝無彩色（色でキャラを推測させない）
    wrap.innerHTML =
      `<div class="cel-lock-row"><span class="cel-lock-sym">${gi("lock")}</span>` +
      `<div class="cel-lock-body"><div class="cel-lock-title">“1着を聞ける相手” には、まだ出会っていない</div>` +
      `<div class="cel-lock-sub">島を巡り、第5話で出会う人。どこかで、先にすれ違うことがあるかもしれません。</div></div></div>`;
    return wrap;
  }

  // ===== Betting panel — 賭式タブ＋出走カード（読む場所＝選ぶ場所）。
  // 2段ステップは廃止＝下部の常設スリップ（親指ゾーン）に賭金・払戻・出走を集約。
  const effMax = Math.max(1, Math.floor(Math.min(betCap, state.player.coins)));
  const wagerInit = Math.max(1, Math.min((sameSheet && state.current.bet && state.current.bet.wager) || Math.min(100, effMax), effMax));
  const panel = el("div", "bet-panel bd-list");
  panel.innerHTML = `
    <div class="bet-tabs bd-tabs">
      <button data-type="win" class="active">単勝<small>1着だけ</small></button>
      <button data-type="place">複勝<small>3着以内</small></button>
      <button data-type="wide">ワイド<small>2頭とも3着内</small></button>
    </div>
    <div class="bet-pick">
      <div class="bet-pick-head">
        <span id="pick-instruction" aria-live="polite"></span>
        <span class="pick-count" id="pick-count"></span>
      </div>
      <div class="bet-pick-grid" id="bet-pick-grid"></div>
    </div>
  `;
  app.appendChild(panel);
  // ★初戦だけは「一着の一頭を選ぶ」ことに絞る。複勝・ワイド・相談・財政は2戦めから出す（表示だけ。券の計算は同じ単勝）。
  const coach = window.FirstFlight?.coach?.(state.player, sorted);
  if (coach) {
    state.current.bet.type = "win";
    head.classList.add("ff-first"); panel.classList.add("ff-first");
    panel.prepend(coach);
  }

  // 深掘り（ミズ分析/出走表/財政/神眼）は出走カードの下＝進行はスリップだけで完結する。
  const advisors = buildAdvisorHub();
  // ★出走表に増えるのは一戦にひとつ（docs/PLAYER_JOURNEY.md）：2戦め＝倍率、3戦め＝複勝、4戦め＝今日の道、5戦め＝ワイドと相談。
  //   自分から券の種類や見比べる竜を選んで来た時は、それに要る物を先に出す。
  const raceNo = (state.player.completedRaces || 0) + 1;
  const sheetStep = coach ? 1 : state.ui.wideTrial || _consultActive ? 5
    : Math.max(raceNo, activeRaceStudy(race) || window.JourneyLinks?.query() ? 4 : state.ui.placeTrial ? 3 : 2);
  const stepUp = !coach && raceNo <= 5 && sheetStep === raceNo ? window.FirstFlight?.stepUp?.(raceNo) : null;
  if (stepUp) panel.prepend(stepUp);
  if (coach || stepUp) window.FirstLessons?.arrive(raceNo, state.current);
  const quietSheet = !coach && sheetStep < 5;
  if (quietSheet) for (const part of [panel, head]) {
    part.classList.add("ff-quiet");
    if (sheetStep < 4) part.classList.add("ff-noroad");
    if (sheetStep < 3) part.classList.add("ff-winonly");
  }
  if (coach || quietSheet) advisors.hidden = true;
  app.appendChild(advisors);
  const consult = el("button", "bd-chip ff-adv-go", gi("comment") + " 相談 ↓"); if (quietSheet) consult.style.display = "none";
  consult.type = "button";
  consult.onclick = () => {
    advisors.scrollIntoView({block:"center"});
    advisors.querySelector(".adv-tab.active, .adv-tab")?.focus({preventScroll:true});
  };
  head.querySelector(".bd-chips").appendChild(consult);

  // ===== 常設ベットスリップ（sticky bottom・研究②tap-to-slip＋クイック賭金＋払戻ヒーロー） =====
  // ★v2 育つ賭け札（FanDuel のシート：小さな要約から始まり、押すと全部へ広がる）。
  //   畳んだ状態＝選んだ竜・賭け金→的中時の払戻・出走ボタン。賭け金を変えたい時だけ広げる。
  //   常に全部開いていた頃は、360×640 で画面の45%をスリップが占めていた。
  const slip = el("div", "bd-slip" + (state.ui.slipOpen ? "" : " collapsed"));
  slip.innerHTML = `
    <div class="bet-sel-sum" id="bet-sel-sum"></div>
    <button class="slip-mini" id="slip-mini" type="button" aria-label="賭け金を変える"></button>
    <button class="slip-fold" id="slip-fold" type="button">▴ たたむ</button>
    <div class="slip-wager">
      <button class="wager-step" id="wager-minus" type="button" aria-label="減らす">−</button>
      <span class="wager-amount"><input id="wager" class="wager-big" type="text" inputmode="numeric" value="${wagerInit}"><span class="wager-unit">コイン</span></span>
      <button class="wager-step" id="wager-plus" type="button" aria-label="増やす">＋</button>
      <span class="wager-quick" id="wager-chips"></span>
    </div>
    <div class="payout-box empty" id="expected-payout"><div class="po-hint">竜と賭金を選ぶと払戻が表示されます</div></div>
    <!-- ★根拠(どうしてこの子?)はここから撤去。スキップできる位置だと「選ばない」が大多数になり
         C-3の答え合わせが育たないため、出走確定の投票券ダイアログで必ず選ばせる方式に変更。 -->
    <div class="slip-actions"><button id="bet-confirm" type="button" disabled>${gi("bell")} 出走直前！この予想で観る ▶</button></div>
    <div class="condition-line slip-note">所持 ${fmtCoins(state.player.coins)} ／ この一戦の上限 ${fmtCoins(betCap)}<span class="cl-note">（暮らしLv${state.player.villageLevel}補正込）</span></div>
  `;
  app.appendChild(slip);
  window.RaceCompare?.connect(advisors, head, slip);

  // ---- tappable dragon selection (replaces the sel-a/sel-b dropdowns) ----
  // Preserve the in-progress pick across a Celestia consult re-render — otherwise
  // asking 神眼 would silently wipe the player's already-tapped selection.
  state.current.betSel = (sameSheet && state.current.bet && state.current.bet.selections)
    ? state.current.bet.selections.filter(id => id && sorted.some(row => row.dragonId === id)) : []; // 金額表示用の空欄は選んだ頭数に含めない
  const pickGrid = $("bet-pick-grid");
  const pickCardById = {};
  const targetStudy=app.querySelector(".race-study-preview") && activeRaceStudy(race);
  const wanted=window.JourneyLinks?.query()?.id || targetStudy?.dragon?.id;
  const maxSelFor = type => (type === "wide" ? 2 : 1);
  // 出走欄の目印と、出会いの条件を混ぜない。相談を開いても「聞く」を押すまでは予言しない。
  const partner = state.ui.poroTrip != null && state.ui.poroTrip===state.player.completedRaces && !poroFound();
  const needWin = partner && (state.player.wins||0)<2;
  const pickInstruction = (type, n) => type === "wide"
    ? n === 2 ? "この2頭がともに3着以内で的中" : n ? "一緒に3着以内に入る、もう1頭は？" : "3着以内に入りそうな2頭は？"
    : type === "place" ? (n ? "この子が3着以内で的中" : "3着以内に残れそうな1頭は？")
    : needWin ? n && state.player.wins===1 ? "一着なら、あの子に会える" : "相棒探し　単勝あと"+(2-(state.player.wins||0))+"勝"
    : n ? "この子が1着で的中" : "1着になるのは、どの子？";

  function renderPickState() {
    const type = state.current.bet.type;
    const max = maxSelFor(type);
    const sel = state.current.betSel;
    sorted.forEach(od => {
      const card = pickCardById[od.dragonId];
      const at = sel.indexOf(od.dragonId);
      card.classList.toggle("selected", at >= 0);
      const pick = card.querySelector(".bp-pick");
      pick.setAttribute("aria-pressed", String(at >= 0));
      card.querySelector(".bp-sprite")?.setAttribute("aria-pressed", String(at >= 0));
      const odds = card.querySelector(type === "place" ? ".bp-place b" : ".bp-win b").textContent;
      pick.setAttribute("aria-label", (card.classList.contains("cel-named") ? "教わった一着　" : "") + card.querySelector(".bp-name").textContent + "を選ぶ　" +
        (type === "wide" ? "ワイド" : (type === "place" ? "複勝" : "単勝") + odds + "倍"));
      const ord = card.querySelector(".bp-order");
      if (at >= 0) { ord.textContent = max > 1 ? (at === 0 ? "①" : "②") : "✓"; ord.style.display = "flex"; }
      else ord.style.display = "none";
      card.querySelector(".bp-win").classList.toggle("dim", type === "place");
      card.querySelector(".bp-place").classList.toggle("dim", type === "win");
    });
    panel.querySelectorAll(".bet-tabs button").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.type === type);
      btn.setAttribute("aria-pressed", String(btn.dataset.type === type));
    });
    $("pick-instruction").textContent = pickInstruction(type, sel.length);
    $("pick-count").textContent = `${sel.length} / ${max}`;
    coach?.update(sel[0]);
  }

  function togglePick(id) {
    const sel = state.current.betSel;
    const max = maxSelFor(state.current.bet.type);
    const at = sel.indexOf(id);
    if (at >= 0) sel.splice(at, 1);                   // tap again to deselect
    else { if (sel.length >= max) sel.shift(); sel.push(id); }  // drop oldest when full
    renderPickState();
    updateExpected();
  }

  // ★出走表の行に竜の姿を出す（2026-11-12・ユーザー指示「まず見た目が製品になっていること」）。
  //   それまでは16pxの紋章と文字と数字だけで「信じる一頭」を選ばせていた（絵は「▾見る」を開いた中だけ）。
  //   絵は images/dragons/<id>.png（透過・レース画面と同じもの）を読むだけ＝表示のみ。読めなければ枠ごと消える。
  sorted.forEach(od => {
    const d = DRAGONS.find(x => x.id === od.dragonId);
    const rk = od.popularityRank;
    const card = el("div", "bet-pick-card");
    if (wanted===d.id) card.classList.add("jl-wanted");
    const named = state.current._celestiaRevealed === d.id;
    if (named) card.classList.add("cel-named");
    if (state.current.mizuSheet?.selected === d.id) card.classList.add("mi-pencilled");
    card.tabIndex = -1;
    card.dataset.id = d.id;
    card.style.setProperty("--waku", dragonColor(d));   // 枠色バー＝竜のアイデンティティ（勝負服相当）
    card.style.setProperty("--wakut", (typeof dragonChipInk === "function") ? dragonChipInk(dragonColor(d)) : "#fff");
    card.innerHTML = `
      <span class="bp-order" style="display:none"></span>
      <span class="bp-art"><img src="images/dragons/${d.id}.png?v=${typeof RC_DRAGON_ART_V !== "undefined" ? RC_DRAGON_ART_V : 1}" alt="" loading="${coach ? "eager" : "lazy"}" decoding="async" onerror="this.remove()"><span class="bp-pop p${rk <= 3 ? rk : ""}"><b>${rk}</b><small>人気</small></span></span>
      <span class="bp-main">
        <span class="bp-name">${d.name}</span>
        ${named ? '<span class="cel-card-mark">教わった一着</span>' : window.FirstFlight?.mark(state.player, d.id) || ""}
        <span class="bp-sub"><span class="style-${d.style}">${STYLE_LABEL[d.style]}</span>${d.newspaperMark ? `<span class="bp-mark">${d.newspaperMark}</span>` : ""}<span class="bp-form">${recentResultLabel(d.recentResult)}</span>${typeof rivalTagHtml === "function" ? rivalTagHtml(d.id) : ""}</span>
      </span>
      <span class="bp-odds">
        <span class="bp-win"><small>単勝</small><b>${od.winOdds.toFixed(1)}</b></span>
        <span class="bp-place"><small>複勝</small><b>${od.placeOdds.toFixed(1)}</b></span>
      </span>
      <button class="bp-pick" type="button"></button>
      <button class="bp-more" type="button" aria-expanded="false" aria-label="${d.name}をもっと見る">▾ 見る</button>
      <span class="bp-drawer" hidden></span>
    `;
    card.querySelector(".bp-pick").onclick = () => togglePick(d.id);
    // ★A-1 段階開示：カード本体のタップは「選ぶ」のまま。ここだけ別ボタンにして
    //   ①ぱっと見 →②気配 →③データ を1段ずつ開く（伝播を止めないと選択と二重発火する）。
    const moreBtn = card.querySelector(".bp-more");
    const drawer = card.querySelector(".bp-drawer");
    let lv = 0;   // 0=閉 1=気配 2=気配+データ
    // ★C4 竜の姿（2026-08-02・実機プレイ指摘「買う竜の姿が見えた方が買いやすい」）。
    //   レース画面と同じ HD-2D スプライト（images/dragons/<id>.png）を「▾見る」の1段目に出す。
    //   グレー背景のキー抜き・被写体bboxはレース側の _rcDragonSprite をそのまま再利用
    //   （二重実装しない）。読めるまでは何も出さず、読めなければ枠ごと出さない（fail-safe）。
    const paintSprite = (host, tries) => {
      if (!host.isConnected) return;                        // ドロワーが閉じられたら中断
      if (typeof _rcDragonSprite !== "function") return;
      const e2 = _rcDragonSprite(d.id);
      if (e2.bad) { host.remove(); return; }
      if (!e2.ok) { if ((tries || 0) < 40) setTimeout(() => paintSprite(host, (tries || 0) + 1), 120); else host.remove(); return; }
      const box = e2.box, src = e2.cv || e2.img;
      const H = 96, s = H / box.h, W = Math.round(box.w * s);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cv = document.createElement("canvas");
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      const g = cv.getContext("2d");
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      g.drawImage(src, box.x, box.y, box.w, box.h, 0, 0, cv.width, cv.height);
      host.innerHTML = ""; host.appendChild(cv);
    };
    const openTo = (n) => {
      lv = n;
      moreBtn.setAttribute("aria-expanded", String(n > 0));
      moreBtn.setAttribute("aria-label", d.name + ["をもっと見る","のデータも見る","の詳細をとじる"][n]);
      if (n === 0) { drawer.hidden = true; drawer.innerHTML = ""; moreBtn.textContent = "▾ 見る"; card.classList.remove("expanded"); return; }
      const f = state.current.trialForms[d.id];
      // v2：特徴の行はカードの表から外して、開いた中の先頭へ（カードは名前とオッズが主役）
      let html = `<span class="bp-traits">特徴　${d.traits.join("・")}</span><span class="bp-tell">${gi("eye")} ${paddockTell(d, f)}</span>`;
      const sectors = ["early","mid","late"].map(phase => getSection(phase, race[phase]));
      html += '<span class="ff-watch-title">気になる区間に印をつける</span><span class="ff-route-stats">' + sectors.map((t,i) => {
        const key = Object.keys(t.weights).sort((a,b) => t.weights[b] - t.weights[a])[0];
        return '<button type="button" data-index="' + i + '" aria-pressed="false"><small>' + t.label + '</small>' + TERM_STAT_JP[key] + ' <b>' + statRank(d.stats[key]) + '</b></button>';
      }).join("") + '</span>';
      if (n >= 2) {
        // ③データ＝既存の出走表の内容をここへ“移設”（新規データは作らない）
        const S = [["速", d.stats.speed], ["耐", d.stats.stamina], ["回", d.stats.turn],
                   ["翼", d.stats.wing], ["火", d.stats.fire], ["気", d.stats.nerve]];
        html += `<span class="bp-data">` +
          `<span class="bpd-row"><i>近走</i>${recentResultLabel(d.recentResult)}　<i>脚質</i>${STYLE_LABEL[d.style]}${d.newspaperMark ? `　<i>印</i>${d.newspaperMark}` : ""}</span>` +
          `<span class="bpd-stats">${S.map(([k, v]) => `<b class="rank-${statRank(v)}">${k}${statRank(v)}</b>`).join("")}</span>` +
          (f ? `<span class="bpd-row"><i>試走</i>${trialNote(d, f)}</span>` : "") +
          `</span>`;
      }
      drawer.innerHTML = html; drawer.hidden = false;
      // 竜の姿は innerHTML の後に差す（毎回作り直し＝段の切替でも消えない）
      const spHost = el("button", "bp-sprite");
      spHost.type = "button";
      spHost.setAttribute("aria-label", d.name + "を選ぶ");
      spHost.setAttribute("aria-pressed", String(state.current.betSel.includes(d.id)));
      spHost.onclick = () => togglePick(d.id);
      drawer.insertBefore(spHost, drawer.firstChild);
      paintSprite(spHost, 0);
      moreBtn.textContent = n >= 2 ? "▴ とじる" : "▾ データも見る";
      card.classList.add("expanded");
      const sync = () => window.RaceCompare?.sync(state.current, head, pickGrid);
      for (const b of drawer.querySelectorAll(".ff-route-stats button")) {
        b.onclick = () => {
          if (!card.isConnected || state.current.race !== race) return;
          if (b.getAttribute("aria-pressed") === "true") delete state.current.watchSection;
          else state.current.watchSection = { race, id:d.id, index:Number(b.dataset.index) };
          sync();
        };
      }
      sync();
      requestAnimationFrame(() => {
        if (!card.isConnected || !lv) return;
        const ceiling = Math.max(0, head.getBoundingClientRect().bottom) + 8;
        const floor = Math.min(innerHeight, slip.getBoundingClientRect().top) - 8;
        const rect = card.getBoundingClientRect();
        if (rect.bottom <= floor && rect.top >= ceiling) return;
        const target = rect.height > floor - ceiling ? drawer.querySelector(".ff-route-stats").getBoundingClientRect() : rect;
        scrollPlayAreaBy(target.top + target.height/2 - (ceiling + floor)/2);
      });
    };
    const step = (ev) => { ev.stopPropagation(); ev.preventDefault(); openTo(lv >= 2 ? 0 : lv + 1); };
    moreBtn.onclick = step;
    if(wanted===d.id){
      const preview=app.querySelector(".race-study-preview");
      const jump=el("button","jl-runner-card");
      jump.type="button";
      const face=new Image();face.src="images/dragons/"+d.id+".png";face.alt="";
      jump.append(face,el("b","",raceStudyName(d)+"の能力を見る　↓"));
      jump.onclick=()=>{
        moreBtn.focus({preventScroll:true});openTo(Math.max(1,lv));
      };
      if(preview)preview.appendChild(jump);
      else pickGrid.before(jump);
    }
    // 標準のボタンにしたので Enter / Space はクリックと同じ一度だけ。
    pickCardById[d.id] = card;
    pickGrid.appendChild(card);
  });

  window.RaceCompare?.sync(state.current, head, pickGrid);
  window.TracksideTalk?.practice?.(panel.querySelector(".bet-pick-head"));
  // Tabs — switch bet type, trimming the selection to the new max.
  panel.querySelectorAll(".bet-tabs button").forEach(btn => {
    btn.onclick = () => {
      state.current.bet.type = btn.dataset.type;
      if (state.ui.placeTrial && btn.dataset.type !== "place") delete state.ui.placeTrial;
      if (state.ui.wideTrial && btn.dataset.type !== "wide") delete state.ui.wideTrial;
      const max = maxSelFor(btn.dataset.type);
      if (state.current.betSel.length > max) state.current.betSel = state.current.betSel.slice(0, max);
      runEventHooks("beforeBet", { race, bet: state.current.bet });
      renderPickState();
      updateExpected();
      // オッズ変動フラッシュ（B案から拝借・表示演出のみ）＝賭式切替で参照オッズが変わる瞬間を光らせる
      pickGrid.querySelectorAll(".bp-odds b").forEach(o => { o.classList.remove("flash"); void o.offsetWidth; o.classList.add("flash"); });
    };
  });
  // ---- Stake controls: −/+ stepper + fraction chips（スリップ内・キーボード不要）。 ----
  const stepAmt = betStepSize(effMax);
  const wagerCur = () => { const n = parseInt(String($("wager").value || "").replace(/[^0-9]/g, ""), 10); return Number.isNaN(n) ? 0 : n; };
  function setWager(v) {
    v = Math.round(v); if (Number.isNaN(v)) v = 0;
    v = Math.max(1, Math.min(v, effMax));
    const w = $("wager"); if (w) w.value = v;
    const cg = $("wager-chips"); if (cg) cg.querySelectorAll(".wchip").forEach(c => c.classList.toggle("chosen", +c.dataset.amt === v));
    updateExpected();
  }
  $("wager-minus").onclick = () => setWager(wagerCur() - stepAmt);
  $("wager-plus").onclick = () => setWager(wagerCur() + stepAmt);
  $("wager").oninput = () => updateExpected();          // optional manual typing
  $("wager").onblur = () => setWager(wagerCur());       // clamp once they finish typing
  const chipsEl = $("wager-chips");
  [{ l: "¼", a: Math.round(effMax * 0.25) }, { l: "½", a: Math.round(effMax * 0.5) }, { l: "最大", a: effMax }].forEach(c => {
    const amt = Math.max(1, Math.min(c.a, effMax));
    const chip = el("button", "wchip");
    chip.type = "button"; chip.dataset.amt = amt;
    chip.innerHTML = `<span class="wchip-amt">${fmtCoins(amt)}</span><span class="wchip-sub">${c.l}</span>`;
    chip.onclick = () => setWager(amt);
    chipsEl.appendChild(chip);
  });

  const eye = advisors.querySelector('.adv-tab[data-key="celestia"]');
  if (needWin && eye && !state.current._celestiaRevealed && chapterRead("5")) {
    const help = el("button", "jl-ask-eye", "セレスティアに相談");
    help.type="button";
    help.onclick=()=>{
      eye.focus({preventScroll:true});
      if(!eye.classList.contains("active"))eye.click();
      else revealAdvice(advisors.querySelector(".celestia-box"));
    };
    const row=el("div","jl-partner");
    const target=pickGrid.parentNode.querySelector(".jl-runner-card");
    if(target)row.append(target);
    row.append(help);pickGrid.before(row);
  }

  // ※ onclickに直接渡すとclickイベントが skipDialog 扱いになり確認（投票券）を飛ばして即出走する
  //   （潜在バグが常設スリップ化で顕在化＝ラッパで明示的に引数なし呼び出し）。
  $("bet-confirm").onclick = () => onConfirmBet();
  const _slipToggle = open => { state.ui.slipOpen = !!open; slip.classList.toggle("collapsed", !open); try { if (window.Sfx) Sfx.play("tick"); } catch (e) {} };
  $("slip-mini").onclick = () => _slipToggle(true);
  $("slip-fold").onclick = () => _slipToggle(false);
  const fromSeram = state.ui.backTo?.kind === "finding" && state.ui.backTo.focus === "seram"
    && wanted==="seram" && window.JourneyLinks?.backAction("race_detail");
  $("back-race-select").onclick = fromSeram ? fromSeram.go : () => {
    const fromCard = state.ui.raceOrigin;
    renderRaceSelect(fromCard?.id===race.id ? {fromCard} : undefined);
  };
  if(fromSeram){
    $("back-race-select").setAttribute("aria-label","セラムの発見の記録へ戻る");
    $("back-race-select").classList.add("rj-back");
    $("back-race-select").textContent="‹ 手帖";
  }

  // ※根拠の宣言はスリップから投票券ダイアログ（showBetConfirm）へ移設した。
  //   スリップ上だと「選ばない」で通過できてしまい、C-3の答え合わせが育たなかったため。

  renderPickState();
  updateExpected();   // initial payout hint + confirm-disabled state

  // -- マクラ：ドラゴン情報パネル — 出走表 / 試走 / 妙味 をタブで1つずつ。中身は常に
  //    見られる中核情報。マクラと出会うと彼女の声が上に乗る。 --
  function buildDragonPanel() {
    const wrap = el("div", "card adv-panel");
    const v = advVoiceHeader("makura"); if (v) wrap.appendChild(v);
    const showTrial = state.ui.infoLevel !== "simple";
    const showValue = state.ui.infoLevel === "advanced" || state.ui.infoLevel === "expert";
    const anaTabs = el("div", "ana-tabs");
    anaTabs.innerHTML =
      `<button data-pane="form" class="active">出走表</button>` +
      (showTrial ? `<button data-pane="trial">試走</button>` : "") +
      (showValue ? `<button data-pane="value">妙味</button>` : "");
    wrap.appendChild(anaTabs);

    // -- pane: 出走表 (entry table) --
    const paneForm = el("div", "ana-pane active"); paneForm.dataset.pane = "form";
    const tbl = el("table", "entry-table");
    // ★出走表の作り直し（2026-08-01・ユーザー指摘「レイアウトひどくない？」）。
    //   実測：表の必要幅478px に対し入る幅385px＝93pxはみ出し。しかも包みが overflow-x:visible で
    //   横スクロールもできないため、列が潰れて**竜名が1文字ずつ縦に折り返り**、行の高さが153〜193pxになっていた。
    //   （PC想定の14列テーブルを、縦持ち固定幅の画面にそのまま置いていたのが元）。
    //   直し方：横スクロールを足す“つぎはぎ”ではなく、**列を畳む**。情報は1つも捨てない。
    //     ・能力6列（速耐回翼火気）→ 1列に横並び。見出しの並び順がそのまま凡例になる
    //     ・特徴（「先行 / 素直 / 人気」）→ 竜名の下の小さな行へ。比べる数値ではなく説明文なので列に向かない
    //   14列 → 8列。念のため包み側に overflow-x:auto を残し、狭い端末でも潰れずに流れるようにする。
    tbl.innerHTML = `
      <thead><tr>
        <th>人気</th><th>竜名</th><th>脚質</th>
        <th class="et-stats-h" title="速さ・耐久・旋回・翼・火・気性">速耐回翼火気</th>
        <th>印</th><th>近</th>
        <th>単</th><th>複</th>
      </tr></thead>
    `;
    const tbody = el("tbody");
    sorted.forEach(od => {
      const d = DRAGONS.find(x => x.id === od.dragonId);
      const tr = el("tr");
      const rk = od.popularityRank;
      // 能力6つは見出し「速耐回翼火気」と同じ順で横に並べる＝見出しがそのまま凡例になる
      const stats = [d.stats.speed, d.stats.stamina, d.stats.turn, d.stats.wing, d.stats.fire, d.stats.nerve]
        .map(v => `<i class="rank-${statRank(v)}">${statRank(v)}</i>`).join("");
      tr.innerHTML = `
        <td><span class="popularity-rank p${rk<=3?rk:""}">${rk}</span></td>
        <td class="et-name"><span class="dragon-icon-row">${dragonIcon(d)}<b>${d.name}</b></span>
          <span class="dragon-traits">${d.traits.join("・")}</span></td>
        <td class="style-${d.style}">${STYLE_LABEL[d.style]}</td>
        <td class="et-stats">${stats}</td>
        <td class="mark">${d.newspaperMark || "-"}</td>
        <td class="num">${recentResultLabel(d.recentResult)}</td>
        <td class="num odds-win">${od.winOdds.toFixed(1)}</td>
        <td class="num odds-place">${od.placeOdds.toFixed(1)}</td>
      `;
      if (state.ui.debug) {
        tr.appendChild(el("td", "debug-info", `pop=${od.popularityPower.toFixed(1)} winP=${(od.marketWinProb*100).toFixed(1)}% placeP=${(od.marketPlaceProb*100).toFixed(1)}%`));
      }
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    paneForm.appendChild(tbl);
    wrap.appendChild(paneForm);

    // -- pane: 試走サマリー (standard+) --
    if (showTrial) {
      const paneTrial = el("div", "ana-pane"); paneTrial.dataset.pane = "trial";
      const trialTbl = el("table", "trial-table");
      // ★見出しから「試走」を外す（2026-08-01）。この表そのものが試走なので、
      //   3列に同じ語を繰り返しても情報が増えない。列幅だけを食って竜名を潰していた。
      trialTbl.innerHTML = `<thead><tr>
        <th>竜名</th><th>体調</th><th>集中</th>
        <th>出足</th><th>旋回</th><th>終い</th>
        <th>呼吸</th><th>注釈</th>
      </tr></thead>`;
      const tbody2 = el("tbody");
      sorted.forEach(od => {
        const d = DRAGONS.find(x => x.id === od.dragonId);
        const f = state.current.trialForms[d.id];
        const cls = v => v >= 75 ? "trial-good" : v >= 55 ? "trial-mid" : "trial-bad";
        const note = trialNote(d, f);
        const tr = el("tr");
        tr.innerHTML = `
          <td><b>${d.name}</b></td>
          <td class="${cls(f.bodyCondition)}">${statRank(f.bodyCondition)}</td>
          <td class="${cls(f.focus)}">${statRank(f.focus)}</td>
          <td class="${cls(f.trialStart)}">${statRank(f.trialStart)}</td>
          <td class="${cls(f.trialTurn)}">${statRank(f.trialTurn)}</td>
          <td class="${cls(f.trialFinish)}">${statRank(f.trialFinish)}</td>
          <td class="${cls(f.riderSync)}">${statRank(f.riderSync)}</td>
          <td class="trial-note">${note}</td>
        `;
        tbody2.appendChild(tr);
      });
      trialTbl.appendChild(tbody2);
      paneTrial.appendChild(trialTbl);
      wrap.appendChild(paneTrial);
    }

    // -- pane: 妙味の手がかり (advanced/expert) --
    if (showValue) {
      const paneValue = el("div", "ana-pane"); paneValue.dataset.pane = "value";
      const hints = generateValueHints(race, oddsResult, state.current.trialForms);
      hints.forEach(h => paneValue.appendChild(el("div", "value-hint", h)));
      wrap.appendChild(paneValue);
    }

    // tab wiring — switch the visible pane (scoped to THIS panel)
    anaTabs.querySelectorAll("button").forEach(btn => {
      btn.onclick = () => {
        anaTabs.querySelectorAll("button").forEach(x => x.classList.remove("active"));
        btn.classList.add("active");
        wrap.querySelectorAll(".ana-pane").forEach(p => p.classList.toggle("active", p.dataset.pane === btn.dataset.pane));
      };
    });
    return wrap;
  }

}

// 竜の丸アイコン＝竜V2の絵から「顔」を切り出したもの（2026-09-24・旧＝色の丸＋頭文字の仮アイコン）。
// 絵は非同期で読むので、まず色の丸＋頭文字で出し、読めしだい顔に差し替える（表示のみ）。
const _dragonFaceCache = Object.create(null);
function dragonFaceURL(id) {
  if (_dragonFaceCache[id]) return _dragonFaceCache[id];
  if (typeof _rcDragonSprite !== "function") return null;
  const e = _rcDragonSprite(id);
  if (!e || !e.ok || !e.box) return null;
  try {
    const src = e.cv || e.img, b = e.box;
    // 鼻先（右端15%）の不透明な画素の平均の高さ＝頭の高さ。翼の無い竜・首の低い竜でも顔に合う
    const probe = document.createElement("canvas"); probe.width = b.w; probe.height = b.h;
    const px = probe.getContext("2d"); px.drawImage(src, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
    const x0 = Math.floor(b.w * 0.85), d = px.getImageData(x0, 0, b.w - x0, b.h).data;
    let sy = 0, n = 0;
    for (let i = 3, k = 0; i < d.length; i += 4 * 3, k += 3) { if (d[i] > 60) { sy += Math.floor((k) / (b.w - x0)); n++; } }
    const headY = n ? sy / n : b.h * 0.4;
    const s = Math.round(Math.min(b.h * 0.62, b.w * 0.40));
    const cx = b.w - s * 0.5 - b.w * 0.02, cy = Math.max(s / 2, Math.min(b.h - s / 2, headY - s * 0.05));
    const out = document.createElement("canvas"); out.width = out.height = 64;
    out.getContext("2d").drawImage(probe, cx - s / 2, cy - s / 2, s, s, 0, 0, 64, 64);
    return (_dragonFaceCache[id] = out.toDataURL());
  } catch (err) { return null; }
}
let _dragonFaceTimer = 0, _dragonFaceTries = 0;
function _paintDragonFaces() {
  _dragonFaceTimer = 0;
  let pending = 0;
  document.querySelectorAll(".dragon-icon[data-did]:not(.has-face)").forEach(sp => {
    const u = dragonFaceURL(sp.dataset.did);
    if (u) { sp.style.backgroundImage = `url(${u})`; sp.classList.add("has-face"); } else pending++;
  });
  if (pending && ++_dragonFaceTries < 25) _dragonFaceTimer = setTimeout(_paintDragonFaces, 160);
}
function dragonIcon(d) {
  if (!_dragonFaceTimer) { _dragonFaceTries = 0; _dragonFaceTimer = setTimeout(_paintDragonFaces, 0); }
  return `<span class="dragon-icon" data-did="${d.id}" style="background-color:${dragonColor(d)}">${d.name.charAt(0)}</span>`;
}

function trialNote(d, f) {
  const notes = [];
  if (f.bodyCondition >= 75) notes.push("鱗のツヤ良");
  else if (f.bodyCondition < 50) notes.push("足取り重い");
  if (f.trialStart >= 80) notes.push("発走◎");
  else if (f.trialStart < 50) notes.push("出遅れ気味");
  if (f.trialFinish >= 80) notes.push("終い伸びる");
  else if (f.trialFinish < 50) notes.push("終い甘い");
  if (f.trialTurn >= 80) notes.push("旋回滑らか");
  else if (f.trialTurn < 50) notes.push("旋回外膨れ");
  if (f.riderSync >= 80) notes.push("呼吸◎");
  if (notes.length === 0) notes.push("並み");
  return notes.join("／");
}

// ★CORE_LOOP_UX A-1：パドックの「気配」＝1行の観察文。
//   ⚠️新情報の捏造は禁止。trialForm（体調/集中/発走/旋回/終い/呼吸）と脚質という
//   “既に開示されている数値”を、擬人的な観察の言葉に言い換えるだけ（trialNote の情緒版）。
//   同じ竜・同じレースでは常に同じ文＝毎回変わるとオカルトになり信頼を損ねるため決定的に選ぶ。
function paddockTell(d, f) {
  if (!f) return "係の人と並んで、ゲートを見ている。";
  const t = [];
  if (f.focus >= 78) t.push("ゲートの一点だけを見つめて、微動だにしない。");
  else if (f.focus < 48) t.push("観客席のほうを何度も見ている。気が散っているみたい。");
  if (f.bodyCondition >= 78) t.push("鱗が陽に光って、歩くたび筋肉が波打つ。");
  else if (f.bodyCondition < 48) t.push("足取りがどこか重い。歩幅がいつもより狭い。");
  if (f.trialStart >= 80) t.push("前脚で地面を掻いて、飛び出したそうにしている。");
  else if (f.trialStart < 48) t.push("まだ寝ぼけた顔。号砲で起きるタイプかも。");
  if (f.trialFinish >= 80) t.push("尻尾がゆっくり大きく振れている。余力を隠している。");
  else if (f.trialFinish < 48) t.push("時々、息を大きく吐いている。");
  if (f.riderSync >= 80) t.push("騎手が首を撫でると、耳がぴくりと応えた。");
  if (!t.length) t.push(d.style === "escape" ?   // ★脚質キーは escape/chase（旧 nige/oikomi のままで、この2文が一度も出ていなかった）
     "落ち着いている。逃げる子にしては、静かすぎるくらい。"
    : d.style === "chase" ? "列の後ろで、じっと順番を待っている。"
      : "特に変わった様子はない。いつもどおり。");
  // 決定的に1つ選ぶ（竜ID×体調でインデックス固定）
  let h = 0; for (let i = 0; i < d.id.length; i++) h = (h * 31 + d.id.charCodeAt(i)) >>> 0;
  return t[(h + Math.round(f.bodyCondition)) % t.length];
}

function generateValueHints(race, oddsResult, trialForms) {
  // Quick rough estimate: weight basePower + coursePower fit, compare to popularityPower
  const hints = [];
  const items = getRaceDragons(race).map(d => {
    const cp = coursePower(d, race);
    const wp = weightedStat(d.stats, WEATHERS[race.weather].weights);
    const f = trialForms[d.id];
    const fp = formPower(f);
    const fit = basePower(d) * 0.35 + cp.total * 0.20 + wp * 0.10 + fp * 0.15;
    const od = oddsResult.oddsData.find(o => o.dragonId === d.id);
    return { d, fit, popularityPower: od.popularityPower, popRank: od.popularityRank, winOdds: od.winOdds };
  });
  // Sort by fit-vs-popularity gap
  items.sort((a,b) => (b.fit - b.popularityPower) - (a.fit - a.popularityPower));
  const top = items.slice(0,2);
  const bot = items.slice(-2);
  top.forEach(it => {
    if (it.fit - it.popularityPower > 5) {
      hints.push(`${gi("lightbulb")} ${it.d.name} (${it.popRank}番人気・単${it.winOdds.toFixed(1)}): コース適性が市場評価より高い (推定差 +${(it.fit - it.popularityPower).toFixed(1)})`);
    }
  });
  bot.forEach(it => {
    if (it.popularityPower - it.fit > 5) {
      hints.push(`${gi("info")} ${it.d.name} (${it.popRank}番人気・単${it.winOdds.toFixed(1)}): 市場が過剰評価の可能性 (推定差 -${(it.popularityPower - it.fit).toFixed(1)})`);
    }
  });
  if (hints.length === 0) hints.push("今回は市場と実力の差が小さい平穏なレースです。");
  return hints;
}

// ミズの分析予想 — 人気の理由を（公開情報の）成分に分解し、人気バイアスを「はがした」
// 実力評価から本命・対抗・穴を出す。fit は generateValueHints と同じ公開情報ベースの
// 合成値（持ち能力・コース適性・天候・調子）で、レース結果や「このレースで効く力」を
// 明かすものではない＝予想であって正解ではない。
function generateMizuAnalysis(race, oddsResult, trialForms) {
  const items = getRaceDragons(race).map(d => {
    const cp = coursePower(d, race);
    const wp = weightedStat(d.stats, WEATHERS[race.weather].weights);
    const fp = formPower(trialForms[d.id]);
    const fit = basePower(d) * 0.35 + cp.total * 0.20 + wp * 0.10 + fp * 0.15;
    const od = oddsResult.oddsData.find(o => o.dragonId === d.id) || {};
    return { d, fit, pop: od.popularityPower || 0, popRank: od.popularityRank || 99,
             winOdds: od.winOdds || 0, comp: od.components || {} };
  });
  const byFit = [...items].sort((a, b) => b.fit - a.fit);
  byFit.forEach((it, i) => { it.fitRank = i + 1; });
  const byPop = [...items].sort((a, b) => a.popRank - b.popRank);

  // why a favorite is popular — pick the strongest VISIBLE driver (incl. pure hype)
  const reasonFor = it => {
    const c = it.comp, d = it.d, cands = [];
    if ((d.recentResult || 60) >= 88) cands.push(["近走の高い評価", 3.0]);
    else if ((d.recentResult || 60) >= 74) cands.push(["前走の好走", 2.6]);
    if (d.newspaperMark === "◎") cands.push(["新聞の本命◎印", 2.4]);
    else if (d.newspaperMark === "○") cands.push(["新聞の対抗○印", 2.0]);
    if ((c.visiblePower || 0) >= 72) cands.push(["持ち数字の高さ", 1.9]);
    if ((c.fanBias || 0) >= 68 || (c.publicImage || 0) >= 68) cands.push(["ファン人気・知名度", 1.6]);
    if ((c.courseReputation || 0) >= 72) cands.push(["コース実績の評判", 1.3]);
    if ((c.formImpression || 0) >= 70) cands.push(["パドックの好調感", 1.1]);
    cands.sort((x, y) => y[1] - x[1]);
    return cands.length ? cands[0][0] : "全体的な安定感";
  };
  // Compare ability RANK vs popularity RANK — robust to the fit/pop scale gap
  // (pop weights sum to 1.0, fit to 0.8, so raw pop−fit is always positive).
  const popular = byPop.slice(0, 3).map(it => {
    const gap = it.fitRank - it.popRank;             // +: popularity ahead of ability
    return {
      name: it.d.name, popRank: it.popRank, winOdds: it.winOdds, reason: reasonFor(it),
      overhyped: gap >= 2,
      verdict: gap >= 2 ? `実力評価は${it.fitRank}番手——人気先行`
        : gap <= -1 ? "人気以上に実力上位"
          : "支持に実力が伴う"
    };
  });

  // peel popularity away → rank by ability; 穴 = most undervalued among the unpopular
  const honmei = byFit[0], taikou = byFit[1];
  const anaPool = items.filter(it => it.popRank >= 4 && it !== honmei && it !== taikou);
  const ana = anaPool.length
    ? anaPool.slice().sort((x, y) => (y.popRank - y.fitRank) - (x.popRank - x.fitRank))[0]
    : (byFit.find(it => it !== honmei && it !== taikou) || byFit[2] || byFit[0]);

  const why = (it, role) =>
    role === "honmei" ? `実力評価1番手。${it.popRank <= 2 ? "人気でも中身が伴う" : "人気以上の総合力"}。`
      : role === "taikou" ? "実力評価2番手。展開ひとつで逆転も。"
        : `市場は${it.popRank}番人気と低評価だが、実力評価は${it.fitRank}番手。妙味は十分。`;
  const fmt = (it, role) => ({ name: it.d.name, popRank: it.popRank, winOdds: it.winOdds,
                               style: STYLE_LABEL[it.d.style], why: why(it, role) });
  return { popular, honmei: fmt(honmei, "honmei"), taikou: fmt(taikou, "taikou"), ana: fmt(ana, "ana") };
}

function recentResultLabel(v) {
  if (v >= 90) return "好調";
  if (v >= 75) return "好走";
  if (v >= 55) return "普通";
  return "凡走";
}

// Stake stepper increment — a "nice" round step scaled to the effective max, so
// the −/+ buttons feel right whether this race's cap is 100 or 1,000,000.
function betStepSize(max) {
  if (max <= 50) return 5;
  if (max <= 200) return 10;
  if (max <= 1000) return 50;
  if (max <= 5000) return 100;
  if (max <= 20000) return 500;
  if (max <= 100000) return 1000;
  if (max <= 1000000) return 10000;
  return Math.max(1, Math.round(max / 100));
}

function updateExpected() {
  const c = state.current;
  const type = document.querySelector(".bet-tabs button.active").dataset.type;
  const sel = c.betSel || [];                         // tappable-card selection (pick order)
  const a = sel[0] || "";
  const b = sel[1] || "";
  const wager = parseInt($("wager").value, 10);
  c.bet = { type, selections: type === "wide" ? [a, b] : [a], wager: Number.isNaN(wager) ? 0 : wager };

  const box = $("expected-payout");
  const confirmBtn = $("bet-confirm");
  const wagerEl = $("wager");
  box.style.color = "";                             // clear any prior inline error tint
  box.classList.remove("empty", "valid", "invalid");
  if (wagerEl) wagerEl.classList.remove("invalid");
  const mini = $("slip-mini");
  const setHint = (cls, msg) => {
    if (mini) { mini.className = "slip-mini " + cls; mini.innerHTML = `<span class="sm-hint">${msg}</span><span class="sm-chev">賭け金 ▾</span>`; }
    box.classList.add(cls);
    box.innerHTML = `<div class="po-hint">${msg}</div>`;
    if (confirmBtn) confirmBtn.disabled = true;
    if (wagerEl && cls === "invalid") wagerEl.classList.add("invalid");   // 入力欄にも赤枠で即時フィードバック
    const _ss = $("bet-sel-sum"); if (_ss) _ss.innerHTML = "";
  };

  // 1) incomplete selection → friendly prompt, confirm stays disabled
  if (!(a && (type !== "wide" || b))) {
    setHint("empty", (type === "wide" ? "2頭" : "竜") + "と賭金を選ぶと払戻が表示されます");
    return;
  }
  // 2) validation (wager range / coins / cap / duplicate) → inline reason
  const err = validateBet(c.bet, c.race);
  if (err) { setHint("invalid", err); return; }
  // 3) valid → structured odds / payout / profit readout
  let odds, payout;
  try {
    odds = betOdds(c.bet, c.oddsResult);
    payout = Math.floor(c.bet.wager * odds);
  } catch (e) { setHint("invalid", "オッズ計算エラー"); return; }
  box.classList.add("valid");
  // ステップ2でも「誰に・どの賭式で」を常時表示（賭金をいじっている間に本命を見失わない）
  const ss = $("bet-sel-sum");
  if (ss) {
    const tL = { win: "単勝", place: "複勝", wide: "ワイド" }[type] || type;
    // 竜の色の丸札＋名前（出走表・レース中の札・順位表と同じ記号＝docs/RESEARCH_RACE_VISUAL.md §3C）
    const nm = id => { const d = DRAGONS.find(x => x.id === id); return d ? `<i class="dchip-dot" style="--c:${dragonColor(d)}"></i>${d.name}` : ""; };
    ss.innerHTML =
      `<span class="bss-tix">${gi("ticket")}</span><b class="bss-nm">${nm(a)}${type === "wide" ? " ＋ " + nm(b) : ""}</b>` +
      `<span class="bss-odds">${tL} <b>${odds.toFixed(1)}</b>倍</span>`;
  }
  // 畳んだ賭け札の要約：賭け金 → 的中時の払戻（押すと広がって賭け金を変えられる）
  if (mini) {
    const allIn = c.bet.wager > 0 && c.bet.wager >= Math.floor(state.player.coins);
    mini.className = "slip-mini valid" + (allIn ? " ff-all-in" : "");
    mini.innerHTML = `<span class="sm-k">${allIn ? "全額" : "賭け金"}</span><b class="sm-w">${fmtCoins(c.bet.wager)}</b><span class="sm-arrow">→</span>` +
      `<span class="sm-k">${payout === c.bet.wager ? "払戻" : "的中なら"}</span><b class="sm-pay">${fmtCoins(payout)}${payout === c.bet.wager ? " (±0)" : ""}</b><span class="sm-chev">変更 ▾</span>`;
  }
  // 払戻をヒーロー数字に（リスク＝ハズレ時も対で明示）
  box.innerHTML =
    `<div class="po-hero"><span class="pl-k">的中なら</span><span class="pl-v">${fmtCoins(payout)}<small>コイン</small></span></div>` +
    `<div class="po-sub"><span class="po-profit">${payout === c.bet.wager ? "収支 ±0" : "利益 +" + fmtCoins(payout - c.bet.wager)}</span><span class="po-loss">ハズレ時 −${fmtCoins(c.bet.wager)}</span></div>`;
  // ★A-3 ライブ化：金額が前回と変わった時だけ弾ませる（毎回光ると麻痺するので変化時のみ）。
  if (box._lastPayout !== payout) {
    const v = box.querySelector(".pl-v");
    if (v) { v.classList.remove("bump"); void v.offsetWidth; v.classList.add("bump"); }
    box._lastPayout = payout;
  }
  if (confirmBtn) confirmBtn.disabled = false;
}

function onConfirmBet(skipDialog) {
  const c = state.current;
  const err = validateBet(c.bet, c.race);
  if (err) {
    const ep = document.getElementById("expected-payout");
    // ほかの注意書き（setHint の invalid）と同じ見た目で（旧＝「エラー:」＋直書きの赤字）
    if (ep) { ep.classList.add("invalid"); ep.innerHTML = '<div class="po-hint"></div>'; ep.firstChild.textContent = err; }
    return;
  }
  // §07 §13 confirmation dialog to prevent accidental bets.
  if (!skipDialog) {
    showBetConfirm();
    return;
  }
  // ★A-2→C-3：この一戦の「根拠」を確定。state.current は永続しないので player 側にも写す
  //   （リロードを跨いでも結果画面で答え合わせできるように）。表示専用メタ＝数値に非干渉。
  c.betReasonUsed = c.betReason || state.player.betReason || "kan";
  if (!ReadingJournal.oracleSelection(c) || c.bet.type === "wide") state.player.betReason = c.betReasonUsed;
  if (window.lockSeramWatch) lockSeramWatch(c);
  c.raceStudy = activeRaceStudy(c.race);
  state.ui.raceStudy = null;
  // Deduct wager up-front
  state.player.coins -= c.bet.wager;
  updateHeader();
  saveGame();
  runEventHooks("afterBet", { race: c.race, bet: c.bet });
  // Run race using the trial-run forms shown to the player.
  runEventHooks("duringRace", { race: c.race });
  // (3) reuse the result Celestia's 神眼 already fixed, so the reveal stays true.
  const raceResult = c._fixedResult || runRace(c.race, c.trialForms);
  // Spec #27: broadcast cache invalidated for each new race run.
  c.broadcast = null; c.commentary = null; c.broadcastState = null;
  // Canvas-race rebuild: drop the old timeline + stop any running player.
  c.timeline = null;
  if (typeof stopRacePlayer === "function") stopRacePlayer();
  // Spec #29: recap is rebuilt per race; result-screen hooks fire once.
  // Spec #37: the win-moment celebration also re-arms for the new race.
  c.recap = null; c.recapTab = "result"; c._moreOpen = false; c.resultHooksRan = false; c.celebrated = false;
  // ★C-3の門番も再武装。state.current はレース間で使い回されるため、ここで戻さないと
  //   2戦目以降の「根拠の通算成績」が記録されない（実プレイで発見・1戦目だけ記録されていた）。
  c._reasonScored = false;
  // ★同じ型の取りこぼしが、あと2つあった（2026-11-12 通しプレイで発覚）。
  //   _poroArcTried：戻していなかったので、ポロの物語は「読み込み後の最初の1戦」でしか試されず、
  //     同じ回のうちに2勝しても相棒と出会えなかった（実測：4勝してもポロ未登場・目標だけ達成ずみ）。
  //   _rivalScored：前のレースのライバル対決の結果が、次のレースにもそのまま出ていた。
  c._poroArcTried = false;
  c._rivalScored = null;
  c.raceResult = raceResult;
  c._fixedResult = null; c._celestiaRevealed = null;   // consult is consumed by the run
  const betResult = resolveBet(c.bet, raceResult, c.oddsResult);
  c.betResult = betResult;
  // Defer the payout + all result-derived progression to the result screen so
  // watching the race never spoils the outcome via the coin counter. settleRace()
  // runs exactly once on 答え合わせ. The up-front wager deduction is already saved.
  c.settled = false;
  // Durability: persist the owed payout so an abandoned race (reload/close mid-watch)
  // is still credited on next load — state.current itself is not persisted.
  state.player.pendingPayout = (c.betResult && c.betResult.payout) || 0;
  saveGame();
  // レース直前の煽り（立ち絵）→ 閉じてからレース映像へ。結果は既に runRace で確定済み・不変。
  // ★出すのは「はじめての一戦」と「大勝負」だけ（2026-11-13）。以前は毎レース出ていて、券を千切ったあとに
  //   もう一度会話を送らないと走り出さなかった（Codex の通し試験「この手順をもう済ませたのにまだ走らない」）。
  //   しかも台詞は賭金とランクで決まるので、同じ賭け方だと毎回同じ一言だった。
  //   大勝負＝賭金500以上で、しかも賭ける前の財布の半分以上（ここでは賭金は引かれたあとなので、足して比べる）。
  //   それ以外は、千切ったらそのまま入場へ（入場の実況と、キャスターのミミがそこに居る）。
  const _hypeFirst = ((state.player.completedRaces || 0) < 1);
  const _hypeBig = (c.bet.wager >= 500) && (c.bet.wager >= ((state.player.coins || 0) + c.bet.wager) * 0.5);
  // ★最後のコインを全部賭けた（賭けたら財布が0）ときも言う（2026-11-13・data_dialogue.js preRaceAllIn）。
  //   服を買って残り100、その100を賭ける——いちばん貧乏な勝負どころなのに、賭金が小さいので「大勝負」に入らず黙っていた。
  //   無心1回につき1度だけ（毎戦ぜんぶ賭ける人に、毎戦は出さない）。賭金・所持は読むだけ。
  const _bc = state.player.brokeCount || 0;
  const _hypeAllIn = !_hypeFirst && c.bet.wager > 0 && (state.player.coins || 0) <= 0 && state.ui._allInSaidAt !== _bc;
  if (_hypeAllIn) state.ui._allInSaidAt = _bc;
  // 全部賭けた一戦の印（当てて帰ってきたときの、ホームの一言に使う・ui_home.js homeWalletLine）
  if (c.bet.wager > 0 && (state.player.coins || 0) <= 0) state.ui._allInRace = (state.player.completedRaces || 0) + 1;
  if (window.DLG && DLG.PRE_RACE_HYPE && window.Dialogue && Dialogue.play && (_hypeFirst || _hypeBig || _hypeAllIn)) {
    const _lines = (_hypeAllIn && typeof DLG.preRaceAllIn === "function") ? DLG.preRaceAllIn(c.bet, _bc) : DLG.preRace(c.race, c.bet);
    Dialogue.play(_lines).then(renderRaceRun);
  } else {
    renderRaceRun();
  }
}

// §settlement (477a0b7) — apply the race outcome to the wallet + progression
// exactly once, when the result screen (答え合わせ) is reached. Kept out of
// onConfirmBet so the coin counter doesn't reveal the result before the player
// watches the race. state.current is not persisted, so no reload double-settle.
function settleRace() {
  const c = state.current;
  if (c.settled || !c.betResult || !c.raceResult) return;
  c.settled = true;
  state.player.pendingPayout = 0;   // consumed normally — nothing to reconcile on next load
  const betResult = c.betResult, raceResult = c.raceResult;
  // ★このレースの実績反映“前”に、いま読める未読章を控える（レース後に新しく読めるようになった章を差分で出すため）。
  const _availBefore = new Set((typeof chapterAvailable === "function")
    ? STORY_CHAPTERS.filter(ch => chapterAvailable(ch.id) && !chapterRead(ch.id)).map(ch => ch.id) : []);
  // Award payout
  state.player.coins += betResult.payout;
  state.player.completedRaces += 1;
  try { window.FirstFlight?.record(state.player, c); } catch (e) { console.warn("初戦の記録", e); }
  try { window.MizuPaper?.keep(state.player, c); } catch (e) { console.warn("ミズとの見比べ",e); }
  state.player.completedByRank[c.race.rank] = (state.player.completedByRank[c.race.rank] || 0) + 1;
  // ※衣装の初回付与＝サケの初陣祝いVN（playSakeOutfitGiftVN）。発火は結果画面の描画後。
  //   ここ（settleRace）ではフラグも立てない＝VN側の sakeGiftSeen 一本で管理する。
  // ★ランク実力レール：的中（式別不問）を帯別に記録（RANK_UNLOCK.hitsAtLowerRank の材料）。
  if (betResult.hit) {
    if (!state.player.hitsByRank) state.player.hitsByRank = {};
    state.player.hitsByRank[c.race.rank] = (state.player.hitsByRank[c.race.rank] || 0) + 1;
  }
  if (betResult.hit && c.bet.type === "win") {
    state.player.wins += 1;
    state.player.winsByRank[c.race.rank] = (state.player.winsByRank[c.race.rank] || 0) + 1;
  }
  // §37 Tier 2 — win streak (連勝). Any hit extends it; a miss breaks it. At
  // milestone streaks a "連勝ボーナス" is paid (scaled by THIS payout, so it
  // tracks the bet size / rank). The base payout formula is unchanged.
  const prevStreak = state.player.streak || 0;
  let streakBonus = 0, streakMilestone = 0;
  // 🛍️ モール解放トリガー（初的中）。フラグは即保存系（settle内）、イベント本体は結果画面で再生。
  if (!state.player.flags) state.player.flags = {};
  c.firstHitEver = !!betResult.hit && !state.player.flags.everHit;
  if(c.firstHitEver) {
    try { window.FirstDispatch?.keepHit(state.player,c); }
    catch(e){ console.warn("紀行の半券",e); }
  }
  if (betResult.hit) state.player.flags.everHit = true;
  // 目標「ワイド／複勝を当てる」＝“単勝の外”の的中で立てる（表示専用フラグ・レース数値に非干渉）
  if (betResult.hit && c.bet.type !== "win") state.player.flags.firstWideHit = true;
  if (betResult.hit) {
    state.player.streak = prevStreak + 1;
    if (state.player.streak > (state.player.bestStreak || 0)) state.player.bestStreak = state.player.streak;
    const f = STREAK_BONUS_FACTOR[state.player.streak];
    if (f) { streakBonus = Math.floor(betResult.payout * f); streakMilestone = state.player.streak; state.player.coins += streakBonus; }
  } else {
    state.player.streak = 0;
  }
  c.streakInfo = {
    streak: state.player.streak, best: state.player.bestStreak || 0, prev: prevStreak,
    broke: (!betResult.hit && prevStreak >= 2), bonus: streakBonus, milestone: streakMilestone
  };
  updateCollectionFromRace(raceResult, c.bet, betResult);
  // §37 — 注目レース日次ボーナス + 図鑑コンプ報酬 (meta-rewards; not part of payout).
  // ★state.current は次のレースでも同じオブジェクトを使い回す。ここで毎回 0 に戻さないと、
  //   もらった日の ＋300 が残りつづけ、2戦め以降の結果画面と「📦 今回の獲得」に
  //   「注目レース達成 ＋300」が**入っていないのに**出つづける（2026-11-12 通しプレイで発覚。
  //   実測：所持 1,695→1,595 なのに ＋300 の表示）。額・支払いの条件は変えていない＝表示を事実に合わせるだけ。
  c.featuredBonus = 0;
  try {
    const fday = (typeof _epochDay === "function") ? _epochDay() : null;
    if (fday != null && c.race && typeof featuredRaceToday === "function" &&
        featuredRaceToday().id === c.race.id && state.player.featuredDoneDay !== fday) {
      state.player.featuredDoneDay = fday;
      const fb = featuredBonusAmount();
      state.player.coins += fb;
      c.featuredBonus = fb;
    }
  } catch (e) {}
  try { c.collectionAwards = (typeof checkCollectionRewards === "function") ? checkCollectionRewards() : []; }
  catch (e) { c.collectionAwards = []; }
  gainVillageExp(c.race, betResult && betResult.hit, raceResult._newDragonsThisRace || 0);
  c.milestoneVoices = [];
  checkEconomyMilestones(betResult, c.milestoneVoices);
  const _rank0 = state.player.rank;
  c.rankReaction = "";
  checkRankProgression();
  // §30 — update total-asset progression from the payout (after coins/village/
  // rank/collection have settled). 資産は現在の純資産・assetsPeak だけが単調増加。
  bumpMaxCoins();
  const prevStage = state.assets.unlockedLifeStages || 0;
  const prevTotal = state.player.totalAssets || 0;
  const ra = recomputeAssets(state);
  const newTotal = state.player.totalAssets || 0;
  // (a) story: このレースの実績で「新しく読めるようになった」章（前は読めず、今は読める・未読）。
  //     ★総資産のしきい値跨ぎではなく chapterAvailable の差分＝1レースで複数話がまとめて出ない（前章既読が要る）。
  const justUnlocked = (typeof chapterAvailable === "function")
    ? STORY_CHAPTERS.filter(ch => ch.id !== "ED" && chapterAvailable(ch.id) && !chapterRead(ch.id) && !_availBefore.has(ch.id))
    : [];
  if (ra.level > prevStage || justUnlocked.length) {
    runEventHooks("onStoryUnlock", { stage: ra.level, chapter: ra.unlockedStory, chapters: justUnlocked });
  }
  // 終章：絶滅メーターの綱引き（終章中のみ・内部ガード。表示メタ＝着順/オッズ/配当には非干渉）。
  if (typeof doomTick === "function") {
    doomTick();                                                      // レース確定＝淘汰が前進
    if (betResult.hit) epPush(c.bet.type === "win" ? "win" : "hit"); // 守り手予想家の信頼＝評判
    if (ra.level > prevStage) epPush("assetLevel");                  // 暮らし向上＝経済発展
  }
  // 📦 獲得台帳（このレースで増えたもの一覧＝結果画面の「今回の獲得」。表示専用・数値はここまでで確定済み）
  try {
    let _mission = false;
    // ★デイリーミッションは画面から外れている（_dailyMissionText は未使用）＝古いセーブの記録だけに反応して「達成！」が出ないよう判定しない
    c.gainLedger = {
      hit: !!betResult.hit, payout: betResult.payout, wager: betResult.wager,
      streakBonus, featuredBonus: c.featuredBonus || 0,
      collectionCoins: (c.collectionAwards || []).reduce((a, x) => a + (x.reward || 0), 0),
      collectionLabels: (c.collectionAwards || []).map(x => x.label),
      // ★資産は純資産になったので増減どちらもありうる（負ければ減る）。符号ごと持つ。
      assetsDelta: newTotal - prevTotal,
      rankUp: state.player.rank > _rank0 ? state.player.rank : 0,
      // ★台帳の「📜 物語が解放」も章題をそのまま出すと未登場の名が漏れる（例「第5話　セレスティアの神眼」）。
      //   ここに載る章は必ず未読なので、章番号だけの見出しに伏せる（R7）。
      storyUnlocked: justUnlocked.map(ch => chapterTeaseTitle(ch)),
      mission: _mission
    };
  } catch (e) { c.gainLedger = null; }
  // ✍️ 紀行の素材（このレースから「記事のネタ」を1件だけ拾う）。表示専用メタ＝ここまでの
  //   数値には一切触れない。記事の生成はホーム到着時（kikoMaybeWrite）で、ここは仕込むだけ。
  try {
    if (typeof kikoMatPush === "function") {
      const _rn = (typeof raceFullName === "function") ? raceFullName(c.race) : ((c.race && c.race.cup) || "レース");
      if (betResult.hit) {
        const _od = (typeof betOdds === "function") ? betOdds(c.bet, c.oddsResult) : 0;
        const _dg = (c.bet.selections || []).map(id => {
          const d = (typeof DRAGONS !== "undefined") && DRAGONS.find(x => x.id === id); return d ? d.name : "";
        }).filter(Boolean).join("＋") || "あの子";
        const _mult = betResult.wager > 0 ? (betResult.payout / betResult.wager) : 0;
        const _base = { race: _rn, dragon: _dg, odds: _od.toFixed(1), payout: betResult.payout,
                        type: ({ win: "単勝", place: "複勝", wide: "ワイド" }[c.bet.type] || "") };
        const oracleId = ReadingJournal.oracleSelection(c);
        if (oracleId) _base.oracleTicket = {oracleDragonId:oracleId, betType:c.bet.type,
          selections:c.bet.selections.map(id => ({dragonId:id,name:DRAGONS.find(d=>d.id===id).name}))};
        if (_mult >= 10) kikoMatPush("bigwin", Object.assign({ mult: _mult.toFixed(1) }, _base));
        else if (c.bet.type === "win") kikoMatPush("win", _base);
      } else if ([3, 5, 8, 12, 17, 23, 30].indexOf(state.player.missRun || 0) >= 0) {
        // ★連敗の記事は節目だけ（3・5・8・12…）。以前は3連敗以降ずっと毎レース素材が入り、
        //   「8連敗→9つづき→10連敗」と同じ文面の記事が1戦ごとに並んでいた（通しプレイで確認）。
        kikoMatPush("lose3", { run: state.player.missRun, race: _rn });
      }
      // クラスが上がった日（勝っていなくても上がる＝そのまま記事のネタになる）
      if (state.player.rank > _rank0) kikoMatPush("rankup", { rank: state.player.rank, wins: state.player.wins || 0 });
    }
  } catch (e) {}
  // ✍️ コースの記録（地域ごとの出走・的中・さいごに見た一着）＝連載「島ぐらし」のコースの回が読む。
  //   ★ここまでで着順も払戻も確定済み。結果を写し取るだけで、数値には一切書き戻さない。
  try {
    if (typeof kikoCourseNote === "function") {
      const _w = raceResult && raceResult.entries && raceResult.entries[0] && raceResult.entries[0].dragon;
      kikoCourseNote(c.race, !!betResult.hit, (_w && _w.name) || "");
    }
  } catch (e) {}
  try {
    state.player.lastLesson = raceLessonOf(c);
    state.player.lastRaceStudy = rememberRaceStudy(c);
  } catch (e) {}
  saveGame();
  updateHeader();
  // ★レース直後に全画面モーダルは出さない（「いきなり出て雑」＝ユーザー指摘）。
  //   解放は結果明細の1行（storyUnlocked）で静かに触れ、物語ナビのバッジ＋次のホーム到着時のカットインで案内する。
}

// §07 §13 Bet confirmation modal.
function showBetConfirm() {
  const c = state.current;
  const oracle = ReadingJournal.oracleSelection(c);
  const taught = !!oracle && c.bet.type !== "wide";
  const typeLabel = { win: "単勝", place: "複勝", wide: "ワイド" }[c.bet.type];
  const sel = c.bet.selections.map((id,i) => {
    const d=DRAGONS.find(d=>d.id===id);
    const name=typeof raceStudyName==="function"?raceStudyName(d):d.name;
    return "<span>"+(i?" ＋ ":"")+name+"</span>";
  }).join("");
  const odds = betOdds(c.bet, c.oddsResult);
  const payout = Math.floor(c.bet.wager * odds);
  const overlay = document.getElementById("event-overlay");
  // ★投票券モチーフ（C演出）：半券つきチケット→「千切って出走」。表示のみ＝数値は betOdds のまま。
  const serial = `No.${String((state.player.completedRaces || 0) + 1).padStart(4, "0")}`;   // 通算何戦目か（旧＝レースIDの断片「LDERA4」が見えていた）
  // 前回の賭けの理由（2戦目から。初回は選ばせる）。BET_REASONS に無い古い値は無視＝選ばせる側に倒す。
  const _firstTix = !(state.player.completedRaces || 0);   // 初戦の理由は二択（言葉をまだ知らない人に四択を読ませない）
  const _prevReason = ((state.player.completedRaces || 0) >= 1 && state.player.betReason && BET_REASONS[state.player.betReason]) ? state.player.betReason : null;
  document.getElementById("event-speaker").innerHTML = gi("ticket") + " 聖龍レース投票券";
  document.getElementById("event-text").innerHTML =
    `<div class="tix" id="tix-card">` +
      `<div class="tix-main">` +
        `<div class="tix-head"><span class="tix-brand">聖龍競竜会 公認</span><span class="tix-serial">${serial}</span></div>` +
        `<div class="tix-race">${raceFullName(c.race)}</div>` +
        `<div class="tix-sel"><span class="tix-type">${typeLabel}</span><b>${sel}</b></div>` +
        `<div class="tix-rows">` +
          `<span class="tix-row"><small>${c.bet.wager >= Math.floor(state.player.coins) ? "所持金の全額" : "賭金"}</small><b>${fmtCoins(c.bet.wager)}</b></span>` +
          `<span class="tix-row"><small>オッズ</small><b>${odds.toFixed(1)}倍</b></span>` +
          `<span class="tix-row tix-pay"><small>的中払戻</small><b>${fmtCoins(payout)}</b></span>` +
        `</div>` +
      `</div>` +
      `<div class="tix-stub"><span>半券</span><b>${typeLabel}</b><i>${odds.toFixed(1)}</i></div>` +
    `</div>` +
    // ★根拠の宣言をここへ移設（スリップ上ではスキップされ「選ばない」が大多数になっていた）。
    //   選ばないと出走ボタンが押せない＝必ず1つ選ぶ。結果画面C-3の答え合わせの材料になる。
    (payout === c.bet.wager ? '<div class="bcf-even">当たっても収支は ±0。１コイン未満は切り捨てです。</div>' : "") +
    (taught ? `<div class="bcf-reason bcf-taught">${gi("star")} ${chapterRead("5") ? "セレスティア" : "あのお姉さん"}から聞いた一着<small>的中は記録されます。理由別の成績には含めません。</small></div>` :
    `<div class="bcf-reason" id="bcf-reason">` +
      `<div class="bcf-q">${oracle ? "相手を選んだ決め手は？" : c.bet.type === "wide" ? "この2頭を選んだ決め手は？" : "この子を選んだ決め手は？"}<small>${_prevReason ? "前回の理由を選択中" : "ひとつ選んで、レースのあとに答え合わせ"}</small></div>` +
      `<div class="bcf-chips">` +
        `<button type="button" class="bcf-chip${_prevReason === "kan" ? " chosen" : ""}" data-r="kan">${gi("heart")} ${_firstTix ? "この子が好き" : "好み"}</button>` +
        (_firstTix ? "" : `<button type="button" class="bcf-chip${_prevReason === "data" ? " chosen" : ""}" data-r="data">${gi("chart")} 能力データ</button>`) +
        `<button type="button" class="bcf-chip${_prevReason === "tell" ? " chosen" : ""}" data-r="${_firstTix ? "data" : "tell"}">${gi("flag")} ${_firstTix ? "強そう" : "レース展開"}</button>` +
        (_firstTix ? "" : `<button type="button" class="bcf-chip${_prevReason === "value" ? " chosen" : ""}" data-r="value">${gi("gem")} うまみ<small class="bcf-sub">配当の割に来そう</small></button>`) +
      `</div>` +
    `</div>`);
  // Swap close button for two buttons（出走＝主ボタン／やめる＝副）
  const closeBtn = document.getElementById("event-close");
  closeBtn.style.display = "none";
  let existing = document.getElementById("bet-confirm-actions");
  if (existing) existing.remove();
  const actions = document.createElement("div");
  actions.id = "bet-confirm-actions";
  const no = document.createElement("button");
  const allIn = c.bet.wager >= Math.floor(state.player.coins);
  no.textContent = allIn ? "金額を変える" : "選び直す";
  no.className = "secondary";
  no.onclick = () => {
    closeBetConfirm();
    if (allIn) {
      $("slip-mini")?.click();
      $("wager")?.focus({preventScroll: true});
      $("wager")?.select();
    }
  };
  const yes = document.createElement("button"); yes.innerHTML = gi("ticket") + " 千切って出走"; yes.className = "bcf-go";
  // 根拠を選ぶまで出走だけを隠し、選び直しへはいつでも戻れる。
  //   以前は disabled で灰色表示していたが、押せないボタンが見えている状態は
  //   規制されている感じ＝心理的ストレスになる。選んだ瞬間に下からせり出させて、
  //   「選んだから次に進める」という前向きな因果として見せる。
  // ★2戦目からは、前回の理由を選んだ状態で出す（2026-11-12）。
  //   毎回かならず選び直させると、3戦目には「もう済ませた手続きなのにまだ走らない」になる
  //   （Codex の通し試験）。初回だけは問いとして選ばせ、以後は変えたいときだけ押す。
  //   理由別の戦績（reasonStats）はこれまでどおり、出走した時点の理由で記録される。
  if (taught || _prevReason) {
    // Existing save keys are shared by the result display. A taught ticket
    // is marked by its oracle ID and does not update the player's own choice.
    state.current.betReason = _prevReason || "kan";
  } else {
    actions.classList.add("pending");
    state.current.betReason = null;
  }
  (function wireReasonChips() {
    const host = document.getElementById("bcf-reason"); if (!host) return;
    host.querySelectorAll(".bcf-chip").forEach(chip => {
      chip.setAttribute("aria-pressed", String(chip.classList.contains("chosen")));
      chip.onclick = () => {
        state.current.betReason = chip.dataset.r;
        host.querySelector(".bcf-q small").textContent = "レースのあとに答え合わせ";
        host.querySelectorAll(".bcf-chip").forEach(x => x.setAttribute("aria-pressed", String(x === chip)));
        host.querySelectorAll(".bcf-chip").forEach(x => x.classList.toggle("chosen", x === chip));
        actions.classList.remove("pending");
        try { if (window.Sfx) Sfx.play("tick"); } catch (e) {}
      };
    });
  })();
  yes.onclick = () => {
    if (!state.current.betReason) return;   // 二重防御：未選択なら出走させない
    // E1（docs/HUNGER_ECONOMY_DESIGN.md）：おなかが空っぽなら出走できない（表示ゲートのみ・
    // レース数値不変・FTUE=最初の3レースは素通し）。ごはんへ誘導して中止。
    if (typeof hungerCanRace === "function" && !hungerCanRace()) {
      closeBetConfirm();
      // ★G9：空腹UIとキャラの結線＝第1話の「まず食え」をサケの声で再演（門番advisorMet・fail-closed）。
      const sakeLine = (typeof advisorMet === "function" && advisorMet("sake"))
        ? `<div class="mm-row"><span class="mm-ic">${_castGi((typeof castSymbolSafe === "function") ? castSymbolSafe("sake") : "🐲")}</span><div><b>サケ</b><small>「まず食え。……話は、その後だ。」</small></div></div>` : "";
      // ★P-9（2026-08-01・ユーザー指摘）：ここは「ホームの🍽ごはんへ」と案内していたが、
      //   🍽ごはんタブはIA再編で廃止済み＝存在しない場所を指していた。しかもボタンが無く、
      //   走れないと言われた側は自力で辿るしかなかった。行き先を文字で書かず、ここから飛ばす。
      const _freeMeal = (typeof hungerFreeMealOk === "function") && hungerFreeMealOk();
      // ★ごはん代も足りないなら、行き先はごはんではなく無心（詰み回避②・hunger.js hungerStuck）。
      if (typeof hungerStuck === "function" && hungerStuck()) {
        if (typeof showInfoPopup === "function") showInfoPopup(gi("meal") + " 次のレースの前に、ひと休み",
          sakeLine +
          `<div class="mm-row"><span class="mm-ic">${gi("hand")}</span><div><b>ごはん代が足りません</b><small>ホームで「無心する」と、村のみんなが少しずつ分けてくれます。</small></div></div>`,
          null,
          { label: gi("home") + " ホームへ ▸", fn: function () { if (typeof renderHome === "function") renderHome(); } });
        return;
      }
      if (typeof showInfoPopup === "function") showInfoPopup(gi("meal") + " 次のレースの前に、ひと休み",
        sakeLine +
        `<div class="mm-row"><span class="mm-ic">${gi("meal")}</span><div><b>ごはんを食べよう</b><small>` +
          (_freeMeal ? "きょうは一品、店のおごりです。" : "") +
          `食べたら、選んだ竜をそのままに、この出走表へ戻れます。</small></div></div>`,
        null,
        { label: gi("meal") + " ごはんへ ▸", fn: function () { if(window.JourneyLinks) JourneyLinks.holdSheet(); else renderMeals(); } });
      return;
    }
    const t = document.getElementById("tix-card");
    yes.disabled = true; no.disabled = true;
    // ★千切り演出（2026-08-02・実機デモでユーザー決裁：破断面=A案の毛羽3px／落ち方=短い落下＋消え）。
    //   3つの学び：
    //   ①半券は transform で飛ばしても .tix の overflow:hidden に切られて**一度も見えていなかった**
    //     → 分身を body 直下(fixed)に置いて券の外で飛ばす。
    //   ②「ちぎった感」の核心は**抜けた跡が空白のまま残る**こと（ユーザー指摘）
    //     → 券の外枠幅を固定し、半券の場所ごと clip-path で切り落とす（再センタリングさせない）。
    //   ③失敗＝b055268（幅を縮めるだけ）は「短くなった」であって「破れた」ではない。演出の合否は数値でなく見た目。
    //   表示専用＝レースの数値・進行に非干渉。失敗時は catch で従来の tear（CSSフェード）に落ちる。
    const _tixTear = (tt) => {
      const st = tt.querySelector(".tix-stub"), mn = tt.querySelector(".tix-main");
      if (!st || !mn) return;
      // 毛羽の破断面（決定的乱数＝毎回同じ形。side: right=本体の右端 / left=半券の左端）
      const teeth = (amp, step, X, H, side) => {
        let seed = 7;
        const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
        const edge = []; let y = 0;
        while (y < H) {
          const dy = step * (0.6 + rnd() * 0.8), dx = amp * (0.35 + rnd() * 0.65);
          y = Math.min(H, y + dy);
          edge.push([dx, Math.round(y - dy / 2)], [0, Math.round(y)]);
        }
        if (side === "right") {
          const pts = ["0px 0px", X + "px 0px"];
          edge.forEach(([dx, py]) => pts.push((X - dx) + "px " + py + "px"));
          pts.push("0px " + H + "px");
          return "polygon(" + pts.join(", ") + ")";
        }
        const pts = [amp + "px 0px", "100% 0px", "100% " + H + "px", amp + "px " + H + "px"];
        edge.slice().reverse().forEach(([dx, py]) => pts.push((amp - dx) + "px " + py + "px"));
        return "polygon(" + pts.join(", ") + ")";
      };
      const H = tt.offsetHeight, boundary = st.offsetLeft;
      const sr = st.getBoundingClientRect();
      tt.style.width = tt.offsetWidth + "px";     // ②外枠は動かさない＝抜けた跡が空白で残る
      st.style.visibility = "hidden";
      tt.style.clipPath = teeth(3, 7, boundary + 2, H, "right");
      // 動きを減らす設定の人には飛ばさない（切り落としだけで意味は通る）
      if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const c = st.cloneNode(true);
      c.className = "tix-stub tix-stub-fly";
      Object.assign(c.style, {
        position: "fixed", left: sr.left + "px", top: sr.top + "px",
        width: sr.width + "px", height: sr.height + "px", margin: "0", zIndex: 9999,
        visibility: "visible", pointerEvents: "none",
        background: "repeating-linear-gradient(0deg, rgba(120,96,60,.05) 0 1px, transparent 1px 4px), #f4ead2",
        borderLeft: "none", boxShadow: "0 8px 18px rgba(0,0,0,.45)",
        clipPath: teeth(3, 7, 0, Math.round(sr.height), "left"),
        transition: "transform .5s cubic-bezier(.3,.1,.6,1), opacity .5s ease"
      });
      document.body.appendChild(c);
      void c.offsetWidth;                          // 開始位置を確定（rAFに頼らない＝1押しで確実に動く）
      // ★飛距離はごく短く（2026-08-02・ユーザー決裁「落下距離を短く。元のままがちょうどよかった」）。
      //   数値は改修前のCSS（.tix.tear .tix-stub）と同じ 18px/-14px/14deg＝その場でふわりと外れて消える。
      setTimeout(() => { c.style.transform = "translate(18px, -14px) rotate(14deg)"; c.style.opacity = "0"; }, 20);
      setTimeout(() => { try { c.remove(); } catch (e) {} }, 650);   // モーダルより後まで残さない
    };
    if (t) {
      try { _tixTear(t); } catch (e) {}            // fail-safe：失敗しても従来の tear に落ちる
      t.classList.add("tear");
      try { if (window.Sfx) Sfx.play("tick"); } catch (e) {}
    }
    setTimeout(() => {
      closeBetConfirm();
      if (typeof hungerSpendRace === "function") try { hungerSpendRace(); } catch (e) {}   // 出走＝おなか−25
      onConfirmBet(true);
    }, t ? 420 : 0);
  };
  actions.appendChild(no); actions.appendChild(yes);
  closeBtn.parentNode.appendChild(actions);
  overlay.classList.remove("hidden");
}
function closeBetConfirm() {
  const overlay = document.getElementById("event-overlay");
  overlay.classList.add("hidden");
  document.getElementById("event-close").style.display = "";
  const a = document.getElementById("bet-confirm-actions");
  if (a) a.remove();
}

// =========================================================================
// Spec #27: Phase-based pixel race broadcast
// =========================================================================

// Comfortable race-call cadence: ~1 short line per 1.1 seconds at 1x.
// Specs §27 §9.3 imply 6-18 lines per phase, so a 5-phase race fits roughly
// 50-80 lines → 60-90 seconds at 1x with no input required.
const AUTO_TICK_MS = 1100;

/**
 * In-race view (rebuilt as a continuous <canvas> race).
 *
 * The numerical result is decided already; here we only VISUALISE it. We still
 * build the broadcast + commentary (the recap & telop read them), then build a
 * continuous timeline (race_timeline_engine.js) whose finish order is guaranteed
 * identical to raceResult, and hand it to the canvas player (race_canvas.js).
 */
function renderRaceRun() {
  state.ui.screen = "race_run";
  const c = state.current;
  // If a player is already animating this race, don't tear it down on an
  // incidental rerender (e.g. the debug / info-level toggles call us again).
  const currentHost=document.getElementById("race-canvas-host");
  if(currentHost && (c.racePlayer || currentHost._loadingMeeting===c))return;

  // タイムライン（画面の物理位置の source）を先に作り、実況/HUDの順位もこれに合わせる
  // ＝中盤の「先頭/N番手」が画面と一致（表示専用・着順/結果/配当は不変）。
  if (!c.timeline) {
    c.timeline = buildRaceTimeline(c.race, c.raceResult, c.oddsResult, c.bet);
  }
  if (!c.broadcast) {
    c.broadcast = buildBroadcastData(c.race, c.raceResult, c.bet, c.oddsResult, c.timeline);
    c.commentary = buildAllCommentary(c.broadcast, { race: c.race, bet: c.bet, oddsResult: c.oddsResult, raceResult: c.raceResult });
  }
  if (window.Dialogue && Dialogue.dismiss) Dialogue.dismiss();   // 出走直前に保留中の立ち絵セリフを閉じる（レース上に被せない）
  const app = beginScreen();
  const host = el("div"); host.id = "race-canvas-host";
  app.appendChild(host);

  // ★出走前のロード画面。ここで2つを裏で済ませてから走り出す：
  //   ①実況の放送台本を組み立てる（レースを最初から最後まで読み切る計算）
  //   ②背景画像を先読みする（従来は走り出してから間に合わず、後から絵が差し替わっていた）
  //   どちらも「走りながら」やると、序盤がガタつくか、絵が出ないまま始まってしまう。
  const startNow = () => {
    startRaceCanvas(host, {
      race: c.race, raceResult: c.raceResult, oddsResult: c.oddsResult, bet: c.bet,
      betResult: c.betResult, trialForms: c.trialForms,
      timeline: c.timeline, commentary: c.commentary, broadcast: c.broadcast,
      broadcastScript: c.broadcastScript,
      watchSection:c.watchSection?.race === c.race ? c.watchSection :
        c.fieldWatch?.raceId===c.race.id ? {race:c.race,id:"seram",index:c.fieldWatch.phase==="mid"?1:2} : null,
      paperPair:window.MizuPaper?.pair?.(c),
      // ★台本を書いたときの解説者をそのまま渡す。ここを渡さないとレース画面が
      //   独自に抽選し直し、名前と顔だけ別人になる（ウンメの札でサケが喋る）。
      raceCommentator: c.raceCommentator
    });
  };
  host._loadingMeeting=c;
  showRaceLoading(host,c,()=>{delete host._loadingMeeting;startNow();});
  // （レース隅のマスコット竜は撤去：レース画面には不要。音量ボタンはグローバル常設 mountVolumeFab）
}

function stopAutoTimer() {
  const bs = state.current && state.current.broadcastState;
  if (bs && bs.timer) { clearTimeout(bs.timer); bs.timer = null; }
  // Canvas race player cleanup (RAF loop + listeners).
  if (typeof stopRacePlayer === "function") stopRacePlayer();
}

function startAutoTimer() {
  const bs = state.current && state.current.broadcastState;
  if (!bs) return;
  stopAutoTimer();
  if (!bs.autoMode) return;
  scheduleNextTick();
}

// §28 §5.2: each phase has its own telop tempo (faster near the finish), so we
// reschedule a one-shot timer using the CURRENT phase's tempoMs rather than a
// fixed interval.
function scheduleNextTick() {
  const c = state.current;
  const bs = c && c.broadcastState;
  if (!bs || !bs.autoMode) return;
  const q = c.commentary[bs.phaseIdx];
  const tempo = (q && q.tempoMs) ? q.tempoMs : AUTO_TICK_MS;
  bs.timer = setTimeout(autoTick, Math.max(140, tempo / bs.speed));
}

function autoTick() {
  const c = state.current;
  const bs = c && c.broadcastState;
  if (!bs) return;
  bs.timer = null;
  if (state.ui.screen !== "race_run") { stopAutoTimer(); return; }
  // Pause while a Mimi/Sake event overlay is showing so we don't talk over it.
  const overlay = document.getElementById("event-overlay");
  if (overlay && !overlay.classList.contains("hidden")) { scheduleNextTick(); return; }
  // End-of-race: stop auto and wait for the user to click "結果を見る".
  const lastPhaseIdx = c.broadcast.phases.length - 1;
  if (bs.phaseIdx === lastPhaseIdx
      && bs.lineIdx >= c.commentary[lastPhaseIdx].lines.length - 1) {
    bs.autoMode = false;
    renderBroadcastScreen();
    return;
  }
  stepLineOrPhase();
  scheduleNextTick();
}

/**
 * Renders/updates the broadcast screen.
 *
 * Two-pass rendering:
 *  1. First call: build the persistent shell (header / scene with 8 dragon
 *     nodes / rank bar / bet / mimi / controls / log).
 *  2. Subsequent calls (and every phase change): update positions, classes,
 *     and content WITHOUT rebuilding DOM, so CSS transitions can animate
 *     "passing / being passed" position changes.
 */
function renderBroadcastScreen() {
  const c = state.current;
  let wrap = document.getElementById("broadcast-wrap");
  if (!wrap || wrap.dataset.raceId !== c.race.id) {
    wrap = buildBroadcastShell(c);
    const app = beginScreen();
    app.appendChild(wrap);
  }
  updateBroadcastFrame(wrap, c);
}

function buildBroadcastShell(c) {
  const wrap = el("div", "broadcast-wrap");
  wrap.id = "broadcast-wrap";
  wrap.dataset.raceId = c.race.id;
  wrap.innerHTML = `
    <div id="bc-header" class="broadcast-header"></div>
    <div id="bc-scene" class="broadcast-scene"></div>
    <div id="bc-rankbar" class="broadcast-rank-bar"></div>
    <div id="bc-bet" class="broadcast-bet" style="display:none"></div>
    <div id="bc-mimi" class="broadcast-mimi">
      <div class="avatar"></div><div class="lines" id="mimi-lines"></div>
    </div>
    <div id="bc-controls" class="broadcast-controls"></div>
    <div id="bc-log" class="broadcast-log" style="display:none"></div>
  `;
  // Layered parallax backdrop (a night dragon-racing stadium). Sits behind the
  // dragons; common to the horizontal camera modes, faded out for the vertical
  // perspective cameras (which paint their own receding road). Pure CSS in
  // style.css under `.scene-bg`.
  const scene = wrap.querySelector("#bc-scene");
  scene.innerHTML = `
    <div class="scene-bg" aria-hidden="true">
      <div class="sky"></div>
      <div class="ridge"></div>
      <div class="moon"></div>
      <div class="tower"></div>
      <div class="skyline"></div>
      <div class="crowd"></div>
      <div class="rail"></div>
      <div class="track"></div>
      <div class="vignette"></div>
    </div>`;
  // Pre-create persistent dragon nodes for all 8 entries so transitions can
  // animate the same DOM elements through every phase change.
  c.raceResult.entries.forEach(entry => {
    const node = buildPixelDragon(entry, c.broadcast.phases[0], c.bet, -30, 30);
    node.dataset.id = entry.dragon.id;
    node.style.opacity = "0";  // start hidden, frame update will reveal
    scene.appendChild(node);
  });
  return wrap;
}

function updateBroadcastFrame(wrap, c) {
  const bs = c.broadcastState;
  const phase = c.broadcast.phases[bs.phaseIdx];
  const phaseQueue = c.commentary[bs.phaseIdx];
  const shownLines = phaseQueue.lines.slice(0, bs.lineIdx + 1);

  // --- Header ---
  wrap.querySelector("#bc-header").innerHTML = `
    <div>
      <div class="phase-label">[${phase.label}] ${phase.sectionName}</div>
      <div>${raceFullName(c.race)}</div>
    </div>
    <div>
      <span class="weather-chip">${WEATHERS[c.race.weather].label}</span>
      <span> 残り ${phase.distanceRemaining}m</span>
    </div>`;

  // --- Scene: update persistent dragons ---
  updateBroadcastScene(wrap.querySelector("#bc-scene"), phase, c.bet);

  // --- Ranking bar ---
  const rankBar = wrap.querySelector("#bc-rankbar");
  rankBar.innerHTML = "";
  phase.orderedEntries.forEach((e, i) => {
    const id = e.dragon.id;
    const popRank = c.oddsResult.oddsData.find(o => o.dragonId === id).popularityRank;
    const isTarget = c.bet && c.bet.selections.includes(id);
    const cls = isTarget ? "target" : (popRank === 1 ? "fav" : "");
    rankBar.appendChild(el("span", `rank-pos ${cls}`,
      `${i + 1}: ${commentaryName(id)}`));
  });

  // --- Bet status ---
  //   ※ここは旧・テロップ式観戦画面（現行の観戦は race_canvas.js の startRaceCanvas）。
  //     CORE_LOOP_UX B の期待メーターは実際に描画される race_canvas 側に実装している。
  const betEl = wrap.querySelector("#bc-bet");
  if (c.bet && c.bet.selections.length) {
    betEl.style.display = "";
    betEl.innerHTML = gi("target") + " " + String(phase.bettingStatus.summary).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  } else {
    betEl.style.display = "none";
  }

  // --- Mimi commentary (§28 §5.1 telop: latest line large, a couple fading
  // prior lines — never a tall growing stack; full text lives in 全ログ). ---
  const linesEl = wrap.querySelector("#mimi-lines");
  linesEl.innerHTML = "";
  const recent = shownLines.slice(-3);
  recent.forEach((line, i) => {
    const isLatest = i === recent.length - 1;
    const d = document.createElement("div");
    d.className = isLatest ? "line is-latest" : "line-prev";
    d.textContent = line;
    linesEl.appendChild(d);
  });
  linesEl.scrollTop = linesEl.scrollHeight;

  // --- Controls ---
  // Watch-mode: the race auto-plays start→finish so the player just watches
  // the dragons (§27 — no pause). Only speed / skip / log conveniences remain.
  const controls = wrap.querySelector("#bc-controls");
  controls.innerHTML = "";
  const atEnd = bs.phaseIdx === c.broadcast.phases.length - 1
      && bs.lineIdx >= c.commentary[bs.phaseIdx].lines.length - 1;
  if (!atEnd) {
    const speedBtn = makeBtn(`速度 ${bs.speed}×`, cycleSpeed, { secondary: bs.speed === 1 });
    if (bs.speed > 1) speedBtn.classList.add("speed-active");
    controls.appendChild(speedBtn);
    controls.appendChild(makeBtn(gi("next") + " スキップ", skipToResult, { secondary: true }));
  }
  controls.appendChild(makeBtn(gi("scroll") + " 全ログ", toggleLog, { secondary: true }));
  if (atEnd) {
    controls.appendChild(makeBtn("結果を見る", renderResult));
  }

  // --- Log panel ---
  const logEl = wrap.querySelector("#bc-log");
  if (bs.showLog) {
    logEl.style.display = "";
    logEl.innerHTML = "";
    c.broadcast.phases.forEach((p, i) => {
      logEl.appendChild(el("div", "log-phase", `【${p.label} ${p.sectionName}】`));
      c.commentary[i].lines.forEach(line => logEl.appendChild(el("div", "log-line", line)));
    });
  } else {
    logEl.style.display = "none";
  }
}

/**
 * Update dragon positions in-place so CSS transitions animate the change.
 * Focus entries get on-screen layout slots; non-focus dragons drift to the
 * left edge with low opacity (still mounted, so re-entry animates back).
 */
function updateBroadcastScene(scene, phase, bet) {
  scene.setAttribute("data-mode", phase.visualMode);

  const focusEntries = phase.focusDragonIds
    .map(id => phase.orderedEntries.find(e => e.dragon.id === id))
    .filter(Boolean)
    .sort((a, b) => phase.currRankMap[a.dragon.id] - phase.currRankMap[b.dragon.id]);
  const N = focusEntries.length;
  const layout = phaseLayoutFor(phase.id, N, phase.visualMode);
  const focusSlot = {};
  focusEntries.forEach((entry, i) => {
    focusSlot[entry.dragon.id] = { left: layout.left(i), bottom: layout.bottom(i) };
  });

  // Update every persistent dragon node.
  scene.querySelectorAll(".pixel-dragon").forEach(node => {
    const id = node.dataset.id;
    const entry = phase.orderedEntries.find(e => e.dragon.id === id);
    if (!entry) return;
    const rank = phase.currRankMap[id];
    // Position
    if (focusSlot[id]) {
      node.style.left = focusSlot[id].left + "%";
      node.style.bottom = focusSlot[id].bottom + "px";
      node.style.opacity = "1";
      node.style.zIndex = String(20 - rank);
    } else {
      // Drift off to the left edge while still mounted
      node.style.left = "-18%";
      node.style.bottom = "30px";
      node.style.opacity = "0.0";
    }
    // Rank tag
    const tag = node.querySelector(".rank-tag");
    if (tag) {
      tag.textContent = rank;
      tag.className = `rank-tag r${rank}`;
    }
    // Class flags
    node.classList.toggle("collapsed", !!entry.collapse);
    node.classList.toggle("bet-target", !!(bet && bet.selections.includes(id)));
    // Sprite pose follows camera mode + race state (face us / show backs /
    // exhausted / final-sprint lean / default run).
    node.dataset.pose = poseFor(phase.visualMode, rank, entry, phase.id);
    // Rank class controls bob speed & z-index in CSS
    node.classList.forEach(cn => { if (/^rank-\d+$/.test(cn)) node.classList.remove(cn); });
    node.classList.add(`rank-${rank}`);
  });
}

// §27 §8.2 layout per phase + visual mode (positioning rules independent of CSS camera).
function phaseLayoutFor(phaseId, N, visualMode) {
  // 後方視点: 縦並びでleaderが奥(上)、follower手前(下)。
  if (visualMode === "back_camera") {
    return {
      left:   i => 50 + (i % 2 === 0 ? -8 : 8) - (i * 1),
      bottom: i => 30 + i * 28      // leader top, follower bottom
    };
  }
  // 前方視点: leaderが手前(下大きく)、follower奥(上小さく)。
  if (visualMode === "front_camera") {
    return {
      left:   i => 50 + (i % 2 === 0 ? 6 : -6) + (i * 1),
      bottom: i => 18 + i * 22      // leader bottom, followers receding up
    };
  }
  if (phaseId === "development") {
    return {
      left: i => 80 - (N > 1 ? i * 40 / (N - 1) : 0),
      bottom: i => 32 + (i % 2) * 18 + (i >= 2 ? 4 : 0)
    };
  }
  if (phaseId === "late") {
    // leader anchored at 80% (not 90) so the rank-1/bet-target's glow + 🎯
    // reticle never clip the right edge (sprite box is 56px ≈ 7.5%).
    return {
      left: i => 80 - (N > 1 ? i * 60 / (N - 1) : 0),
      bottom: i => 28 + (i % 2) * 30 + i * 4
    };
  }
  if (phaseId === "finish") {
    return {
      left: i => 78 - (N > 1 ? i * 48 / (N - 1) : 0),
      bottom: i => 30 + (i % 2) * 22 + (i >= 2 ? 6 : 0)
    };
  }
  return {
    left: i => 80 - (N > 1 ? i * 60 / (N - 1) : 0),
    bottom: i => 30 + (i % 2) * 22 + (i >= 2 ? 6 : 0)
  };
}

/**
 * §27: which sprite pose to show. Driven by camera mode + race state so the
 * dragon's body language matches what's happening:
 *   tired  — stamina-collapsed (へばっている), any camera
 *   back   — back_camera (pack breaking away up-track, we see their backs)
 *   front  — front_camera (charging toward the lens, cute faces to viewer)
 *   goal   — leader in the closing stages (ゴール直前, leaning, mouth open)
 *   side   — default right-facing run
 */
function poseFor(visualMode, rank, entry, phaseId) {
  if (entry.collapse) return "tired";
  if (visualMode === "back_camera") return "back";
  if (visualMode === "front_camera") return "front";
  if ((phaseId === "finish" || phaseId === "late") && rank === 1) return "goal";
  return "side";
}

function buildPixelDragon(entry, phase, bet, leftPct, bottomPx) {
  const d = entry.dragon;
  const rank = phase.currRankMap[d.id];
  const color = dragonColor(d);
  const wrap = el("div", "pixel-dragon");
  wrap.dataset.style = d.style;
  wrap.dataset.pose = poseFor(phase.visualMode, rank, entry, phase.id);
  wrap.classList.add(`rank-${rank}`);
  if (bet && bet.selections.includes(d.id)) wrap.classList.add("bet-target");
  if (entry.collapse) wrap.classList.add("collapsed");
  wrap.style.left = leftPct + "%";
  wrap.style.bottom = bottomPx + "px";
  // One cohesive sprite. Every part for every pose is present; CSS shows/hides
  // and re-poses them per [data-pose] / [data-style] so we never rebuild DOM.
  wrap.innerHTML = `
    <span class="rank-tag r${rank}">${rank}</span>
    <div class="shadow"></div>
    <div class="sprite" style="--c:${color}">
      <div class="tail"></div>
      <div class="wing far"></div>
      <div class="wing near"></div>
      <div class="torso"></div>
      <div class="belly"></div>
      <div class="spine"></div>
      <div class="legs"></div>
      <div class="horn l"></div>
      <div class="horn r"></div>
      <div class="brow"></div>
      <div class="eye l"></div>
      <div class="eye r"></div>
      <div class="cheek l"></div>
      <div class="cheek r"></div>
      <div class="mouth"></div>
      <div class="sweat"></div>
    </div>
    <span class="name-tag">${d.name.replace(/^.+竜/, "")}</span>
  `;
  return wrap;
}

function makeBtn(label, onClick, opts) {
  const b = el("button", opts && opts.secondary ? "secondary" : "", label);
  b.onclick = onClick;
  return b;
}

// ---- Playback control ----

function stepLineOrPhase() {
  const c = state.current;
  const bs = c.broadcastState;
  const phaseCommentary = c.commentary[bs.phaseIdx];
  if (bs.lineIdx < phaseCommentary.lines.length - 1) {
    bs.lineIdx += Math.max(1, Math.floor(bs.speed));  // larger steps at higher speed
    bs.lineIdx = Math.min(bs.lineIdx, phaseCommentary.lines.length - 1);
  } else if (bs.phaseIdx < c.broadcast.phases.length - 1) {
    bs.phaseIdx += 1;
    bs.lineIdx = 0;
  } else {
    // End of broadcast — auto-stop
    if (bs.autoMode) toggleAuto();
  }
  renderBroadcastScreen();
}

function stepPhase(delta) {
  const c = state.current;
  const bs = c.broadcastState;
  const next = bs.phaseIdx + delta;
  if (next < 0 || next >= c.broadcast.phases.length) return;
  bs.phaseIdx = next;
  bs.lineIdx = 0;
  renderBroadcastScreen();
}

function toggleAuto() {
  const bs = state.current.broadcastState;
  bs.autoMode = !bs.autoMode;
  startAutoTimer();
  renderBroadcastScreen();
}

function cycleSpeed() {
  const bs = state.current.broadcastState;
  bs.speed = bs.speed === 1 ? 2 : bs.speed === 2 ? 3 : 1;
  startAutoTimer();
  renderBroadcastScreen();
}

function skipToResult() {
  const bs = state.current.broadcastState;
  stopAutoTimer();
  bs.autoMode = false;
  renderResult();
}

function toggleLog() {
  const bs = state.current.broadcastState;
  bs.showLog = !bs.showLog;
  renderBroadcastScreen();
}

function staminaBar(e) {
  const ratio = clamp(e.staminaRatio, 0, 1);
  return `<span class="stamina-bar"><div style="width:${(ratio*100).toFixed(0)}%"></div></span>`;
}

function debugDumpRace(rr) {
  return rr.entries.map(e =>
    `${e.rank}. ${e.dragon.name} | fp=${e.finalPower.toFixed(1)} bp=${e.basePower.toFixed(1)} cp=${e.coursePower.total.toFixed(1)} wp=${e.weatherPower.toFixed(1)} fmp=${e.formPower.toFixed(1)} pp=${e.pacePower.toFixed(1)} pos=${e.positionPower.toFixed(1)} rnd=${e.randomPower.toFixed(1)} stAdj=${e.staminaAdjustment.toFixed(1)} stRem=${e.staminaRemaining.toFixed(1)}`
  ).join("\n") + `\nPace: ${rr.pace.type} (idx=${rr.pace.index.toFixed(1)})`;
}

// =========================================================================
// Spec #29 — post-race recap / 答え合わせ screen (tabbed).
// Tabs: 結果 / 払い戻し / 勝負所 / 分析 / 次のヒント / 実況ログ (§29 §9.1)
// First view shows 着順 + 的中/不的中 + 払い戻し + 短い勝負所 (§29 §9.2).
// The recap NEVER changes the race result or payout (§29 §12).
// =========================================================================
const RECAP_TABS = [
  { id: "result",  label: "結果" },
  { id: "payout",  label: "払い戻し" },
  { id: "highlights", label: "勝負所" },
  { id: "analysis", label: "分析" },
  { id: "hints",   label: "次のヒント" },
  { id: "log",     label: "実況ログ" }
];

function renderRaceTalk() {
  state.ui.screen = "race_talk";
  const app = beginScreen();
  app.appendChild(el("h2", null, "レース後の話"));
  const home = el("button", "secondary", "← ホームへ");
  home.onclick = renderHome;
  app.appendChild(home);
}

function renderResult() {
  state.ui.screen = "result";
  const c = state.current;
  // Settle the wallet + progression now that the race is over — once per race
  // (c.settled guard), before the bankruptcy/reaction hooks that read coins.
  settleRace();
  // Stop any running broadcast auto-timer when leaving the race screen.
  stopAutoTimer();

  // Build the recap once per race (reuses analysis; never mutates result/payout).
  if (!c.recap) {
    c.recap = buildRecap({
      race: c.race, raceResult: c.raceResult, oddsResult: c.oddsResult,
      bet: c.bet, betResult: c.betResult, broadcastData: c.broadcast,
      timeline: c.timeline, commentary: c.commentary
    });
  }
  if (!c.recapTab) c.recapTab = "result";

  // Mimi/Sake reaction after race result + bankruptcy — fire exactly once.
  if (!c.resultHooksRan) {
    const r = c.betResult;
    const winnerOd = c.oddsResult.oddsData.find(o => o.dragonId === c.raceResult.entries[0].dragon.id);
    const recipient = state.player;
    const prepareTalk = () => {
      const firstGift = window.Dialogue && window.FirstFlight?.storyLoan && !state.player.flags?.sakeGiftSeen &&
        typeof advisorMet === "function" && advisorMet("sake") && typeof chapterRead === "function" && chapterRead("1") ? {} : null;
      runEventHooks("afterRaceResult", { race: c.race, hit: r.hit, popularityRank: winnerOd.popularityRank,
        bigLoss: !r.hit && r.wager >= 500, firstGift });
      const rescue = state.player.coins <= 0 ? runEventHooks("onBankruptcy", { race: c.race }) : null;
      if (typeof maybePlayPoroArcOnWin === "function") maybePlayPoroArcOnWin();
      playSakeOutfitGiftVN(false, firstGift?.loan);
      if (rescue && rescue.then) rescue.then(() => ((window.Dialogue && Dialogue.play) ? Dialogue.play([]) : null))
        .then(() => { if (state.player === recipient && state.current === c && state.player.coins <= 0 && state.ui.screen === "result") renderHome(); });
    };
    // 結果の数字を見せたあと、専用ボタンから話を聞ける。精算・贈り物の所持はこの場で確定する。
    const tier = r.hit && typeof resultTierOf === "function" ? resultTierOf(r) : 0;
    const delay = tier > 0 ? 900 + tier * 220 + 1400 : 2000;
    if (window.Dialogue?.offerRaceTalk) Dialogue.offerRaceTalk(delay, prepareTalk);
    else prepareTalk();
    // 🎉 的中時＝結果画面のファンファーレ（「ファンファーレの日々」）。1レースにつき1回だけ・単発（ループ無し）。
    //   結果は zone=other なので bgm_zones は奪わず、ホームへ戻ると自然停止。外れは従来どおり無音。
    if (r.hit && window.RaceBgm && RaceBgm.playFile) { try { RaceBgm.playFile("bgm/racebgm/fanfare-days.mp3", { once: true }); } catch (e) {} }
    c.resultHooksRan = true;
  }

  // 🛍️ モール解放＝第2話既読ゲート（E3解消）。初的中のお祝いは📖図鑑cut-in（progression.js）が担い、
  // サケの衣装ギフトVNはモール初訪問時（ui_mall.js → playMallIntroVN）へ移設した（2026-07）。

  drawRecapScreen();
}

function showRecapTab(id) {
  state.current.recapTab = id;
  drawRecapScreen();
}

function drawRecapScreen() {
  const c = state.current;
  const recap = c.recap;
  const app = beginScreen();
  app.appendChild(el("h2", null, "答え合わせ"));
  // ★はじめの三戦は「選んだ子が、どこで決まったか」だけを出し、残りは一つに畳む（docs/PLAYER_JOURNEY_SCENES.md）。
  const plain = (state.player.completedRaces || 0) <= 3 && !ReadingJournal.oracleSelection(c);
  let more = app;
  if (plain) {
    app.classList.add("rs-plain");
    more = el("details", "rs-more");
    more.open = !!c._moreOpen;
    more.appendChild(el("summary", "", "着順と、くわしい結果"));
    more.addEventListener("toggle", () => { c._moreOpen = more.open; });
  }

  // --- Reward hero: lead with the emotional verdict (spec #37 Tier 1) ---
  const ps = recap.payoutSummary;
  if (ps) {
    app.appendChild(buildResultHero(ps, resultTierOf(ps), c));
    window.MizuPaper?.appendResult(app, c);
    window.RaceCompare?.appendResult(app,c);
    try { const _bd = resultBoardEl(c); if (_bd) more.appendChild(_bd); } catch (e) {}
    if (state.player.completedRaces === 1 && window.FirstFlight) {
      const first = FirstFlight.filmButton(state.player, "結果に戻る");
      if (first) more.appendChild(first);
    }
    // ★C-3 根拠の答え合わせ（A-2の宣言と対）＋C-2 不的中の敗因1行。
    //   記録は1レース1回だけ（タブ切替の再描画で二重計上しないよう c._reasonScored で門番）。
    const rk = c.betReasonUsed || state.player.betReason;
    const R = BET_REASONS[rk];
    if (R) {
      const oracleId = ReadingJournal.oracleSelection(c);
      const ownPartner = oracleId && c.bet.type === "wide" && c.raceResult.entries.find(e => e.dragon.id !== oracleId && c.bet.selections.includes(e.dragon.id));
      if (!c._reasonScored) { recordReasonResult(rk, !!ps.hit, c); c._reasonScored = true; }
      const st = (state.player.reasonStats || {})[rk] || { w: 0, l: 0 };
      // ★C-4 リベンジ／C-2 図鑑導線（js/rival.js・表示専用）。
      //   記録は1レース1回だけ（タブ切替の再描画で上書き連打しないよう _rivalScored で門番）。
      let _rv = { revenged: false, name: "" };
      if (typeof rivalSettle === "function") {
        if (!c._rivalScored) { _rv = rivalSettle(c, !!ps.hit); c._rivalScored = _rv; }
        else _rv = c._rivalScored;
      }
      const box = el("div", "rs-reason" + (ps.hit ? " hit" : " miss"));
      // ★理由への返事は「自分の竜と、見た区間」を名指す（js/bet_story.js・確定済みの事実を読むだけ）。
      //   読めないときだけ、従来の総括文（BET_REASONS の win/lose）へ落ちる。
      const _turn = plain ? turningPoint(c, rk) : null;
      const _reply = _turn?.line || (typeof reasonReplyLine === "function" && reasonReplyLine(c, rk)) || (ps.hit ? R.win : R.lose);
      const _trace = (typeof betStoryTraceHtml === "function") ? betStoryTraceHtml(c, rk, _turn?.at) : "";
      const _miss = !ps.hit && !plain ? missReasonLine(c) : "";
      box.innerHTML =
        (plain ? '<h3 class="rsr-h">どこで決まった？</h3>' : "") +
        (_turn && window.FirstLessons ? '<div class="rsr-talk">' + FirstLessons.resultTalk(_turn, _turn.name).map(([who, line]) =>
          `<p class="by-${who}"><i aria-hidden="true"${who === "mimi" ? ` style="${mimiAvatarStyle(_turn.hit ? "happy" : "panic").replace(/"/g, "&quot;")}"` : ""}></i><span><b>${who === "mimi" ? "ミミ" : "サケ"}</b>${line}</span></p>`).join("") + "</div>"
          : `<div class="rsr-top"><span class="rsr-ic">${R.ic}</span><span class="rsr-msg">${_reply}</span></div>`) +
        _trace +
        (_miss ? `<div class="rsr-miss">${_miss}</div>` : "") +
        (_rv.revenged ? `<div class="rsr-revenge">${gi("swords")} ${_rv.name} に、借りを返した。</div>` : "") +
        (plain ? "" : oracleId && c.bet.type !== "wide" ? '<div class="rsr-stat">教わった一着。理由別の成績には含めません。</div>' :
          `<div class="rsr-stat">${R.ic} ${R.name}での予想　<b>${st.w}勝${st.l}敗</b>${ownPartner ? "（今回、自分で選んだ相手は" + ownPartner.dragon.name + "）" : ""}</div>`);
      if (_trace && c.timeline && window.ShinganCinema?.show) {
        const s = betStoryOf(c);
        for (const [j, cell] of [...box.querySelectorAll(".rsr-tr")].entries()) {
          const name = cell.querySelector("small")?.textContent || ["序盤","中盤","終盤"][j];
          const part = el("button", cell.className + " ff-segment");
          part.type = "button";
          part.setAttribute("aria-label", s.name + "の" + name + "を再生　" + cell.textContent);
          part.append(...cell.childNodes);
          cell.replaceWith(part);
          part.onclick = async () => {
            if (part.disabled || !part.isConnected || state.current !== c) return;
            const from = j === 0 ? 0 : raceSplitTime(c.timeline, j / 3);
            const to = j === 2 ? 1 : raceSplitTime(c.timeline, (j + 1) / 3);
            part.disabled = true;
            try {
              await ShinganCinema.show({ race:c.race, raceResult:c.raceResult, oddsResult:c.oddsResult, timeline:c.timeline },
                { focus:s.id, notebook:true, from, to, title:s.name + "　" + name, next:"結果に戻る" });
            } finally { part.disabled = false; if (part.isConnected) part.focus({preventScroll:true}); }
          };
        }
      }
      // ★負けた相手を「名前のある相手」にする＝図鑑へ1タップで飛べる導線。
      //   ここで初めて、負けが次のレースの動機になる。
      if (!ps.hit && typeof rivalPickFrom === "function") {
        const foe = rivalPickFrom(c);
        // ★showCollectionDragonDetail は未観戦だと黙って return する＝押しても何も起きない
        //   死にボタンになる。走った直後なので実際は必ず seen だが、条件はここで明示して守る。
        const _foeSeen = foe && ((state.player.collection || {})[foe.id] || {}).seen;
        if (foe && _foeSeen) {
          const chip = el("button", (plain ? "secondary " : "") + "rsr-dexlink", `${gi("book")} ${foe.name} を図鑑で見る`);
          chip.type = "button";
          chip.onclick = () => { if (typeof showCollectionDragonDetail === "function") showCollectionDragonDetail(foe); };
          (plain ? more : box).appendChild(chip);
        }
      }
      app.appendChild(box);
    }
  }
  // 📦 今回の獲得（リワード台帳）：配当以外も含め「このレースで何が増えたか」を1枚に明示。
  if (plain) app.appendChild(more);
  appendJourneyVoices(app, c.milestoneVoices);
  appendRaceStudyResult(more, c);
  if (typeof appendReadingJournalResult === "function") appendReadingJournalResult(more, c);
  // ボーナス系バナーもここに統合（桜井流「ごほうびは分かりやすく・まとめて見せる」）。
  try {
    const g = c.gainLedger;
    if (g) {
      const rows = [];
      const R = (ic, label, val, cls) => rows.push(`<div class="rs-lg-row ${cls || ""}"><span class="ic">${ic}</span><span class="lb">${label}</span><b>${val}</b></div>`);
      if (g.hit) R(giCoinU(), "配当", "＋" + fmtCoins(g.payout), "gain");
      else R(gi("coin"), "賭金", "−" + fmtCoins(g.wager), "loss");
      if (g.streakBonus > 0) R(gi("flame"), "連勝ボーナス", "＋" + fmtCoins(g.streakBonus), "gain");
      if (g.featuredBonus > 0) R(gi("star"), "注目レース達成", "＋" + fmtCoins(g.featuredBonus), "gain");
      g.collectionLabels.forEach((lb, i) => R(gi("book"), lb, "＋" + fmtCoins(c.collectionAwards[i].reward), "gain"));
      // ★この一戦でお財布がどう動いたかの合計（2026-11-13）。外れ（賭金 −100）なのに注目や図鑑のごほうびで財布は増えている、
      //   というときに、上の「ハズレ」と財布の増減が食い違って見えた（Codex の通し試験）。台帳の数字を足すだけ。
      //   足すものが賭けの結果だけ（＝上の行と同じ数字）のときは出さない。
      try {
        const _extra = (g.streakBonus || 0) + (g.featuredBonus || 0) + (g.collectionCoins || 0);
        if (_extra > 0) {
          const _net = (g.hit ? g.payout : 0) - (g.wager || 0) + _extra;
          // 当たりのときは上の行が「配当（賭金込みの受け取り）」なので、賭金を引いたことを題に書く＝上の行を足した数と食い違わない。
          const _lb = g.hit ? ("賭金 −" + fmtCoins(g.wager || 0) + " を引いて、お財布は") : "この一戦で、お財布は";
          R(gi("wallet"), _lb, (_net >= 0 ? "＋" : "−") + fmtCoins(Math.abs(_net)), "sum " + (_net >= 0 ? "gain" : "loss"));
        }
      } catch (e) {}
      // ★資産は「借金を返し終えて開示される概念」（assetsConceptOpen）。開示前に「資産 ＋2万」が出ると、
      //   負けたのに増えた理由も分からず、開示の物語も先に割れる → 開示後だけ出す。
      const _assetsOpen = (typeof assetsConceptOpen !== "function") || assetsConceptOpen();
      if (_assetsOpen && g.assetsDelta > 0) R(gi("landmark"), "資産", "＋" + fmtCoins(g.assetsDelta), "asset");
      else if (_assetsOpen && g.assetsDelta < 0) R(gi("landmark"), "資産", "−" + fmtCoins(-g.assetsDelta), "loss");
      if (g.rankUp) R(giRankU(), "ランク昇格！", "ランク" + g.rankUp, "rankup");
      // ★解放は結果画面では静かに1行だけ（章題は出さず「新しい話が届いた」）。詳しい案内は物語ナビ/ホーム側で。
      //   ★この行だけタップで物語へ飛ばす（rs-lg-go）。「次のレースへ」を連打してホームに戻らない人には
      //   ここが唯一の即時告知なのに、ただの表示で押せず鈴（ホーム到着時のカットイン）まで気づけなかった。
      if (g.storyUnlocked && g.storyUnlocked.length) R(gi("book"), "新しい話が届いた", "〈物語〉へ ▶", "rankup rs-lg-go");
      if (g.mission) R(gi("calendar"), "デイリーミッション「出走」", "達成！", "asset");
      const box = el("div", "rs-ledger");
      box.innerHTML = `<div class="rs-lg-t">${gi("package")} 今回の獲得</div>` + rows.join("");
      // 台帳の他の行は表示のまま（触らない）。押せる行だけに導線を付ける。
      const goRow = box.querySelector(".rs-lg-go");
      if (goRow) {
        goRow.setAttribute("role", "button");
        goRow.tabIndex = 0;
        const goStory = () => {
          try { if (window.Sfx) Sfx.play("nav"); } catch (e) {}
          if (typeof renderStory === "function") renderStory();
        };
        goRow.onclick = goStory;
        goRow.onkeydown = ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); goStory(); } };
      }

      // 昇格と新しい話は、畳まずに見せる。
      if (plain && (g.rankUp || g.storyUnlocked?.length)) more.before(box); else more.appendChild(box);
    } else {
      if (c.featuredBonus) app.appendChild(el("div", "rs-bonus", `${gi("star")} 注目レース達成ボーナス　<b>＋${fmtCoins(c.featuredBonus)}</b>`));
      (c.collectionAwards || []).forEach(a => app.appendChild(el("div", "rs-bonus rs-bonus-dex", `${gi("book")} ${a.label} 達成！　<b>＋${fmtCoins(a.reward)}</b>`)));
    }
  } catch (e) {}
  // ★撤去：結果画面の相談役ひとことカード（旧 .rs-advisor / spec #37）。
  //   「調子いいときほど気配を見ろ」のような情緒だけの台詞で、次に何をすればいいかの
  //   判断材料がゼロだった。毎レース必ず出るぶん、獲得明細と次の目標の間に挟まって
  //   読み飛ばす癖をつけてしまう。キャラの声は、立ち絵つきの物語と各相談役パネル
  //   （分析予想／出走表／財政）＝そのキャラが実際に情報を持っている場所に集約する。
  // next-goal nudge (north star) — keep a target in view after every race
  // ★ここの「次の目標」を、ホームの札と同じ目標にそろえる（2026-11-13）。
  //   以前は別の系統（nextGoals＝ランクの条件）を出していて、ホームの札は「はじめて的中する」、結果画面は
  //   「ランク2 地方小杯 — R1戦で 的中あと2回（完走あと4戦／所持2,000でも解放）」と、目標が2つあった。
  //   しかも後者は3つの条件を1行に詰めた内部の言葉で、毎戦これを読まされていた（Codex の通し試験：
  //   「失敗のたびの…大きな次ランク条件を処理し、次の投票を作る感覚になる」）。
  //   主役＝ホームの札と同じ目標（goals.js nextGoal・伏せ字の決まりも同じ）。ランクは「いちばん近い道」だけを1行で添える。
  const goalButton = buildResultGoal();
  if (goalButton) (state.player.completedRaces === 1 ? more : app).appendChild(goalButton);

  // --- Tab bar ---
  // E4：1章は分析/次のヒントを伏せる（勘レース）。現タブが伏せ対象なら結果へ戻す（保険）。
  const _anaOn = (typeof analysisUnlocked !== "function") || analysisUnlocked();
  const _hidden = t => !_anaOn && (t === "analysis" || t === "hints");
  if (_hidden(c.recapTab)) c.recapTab = "result";
  const bar = el("div", "recap-tabs");
  RECAP_TABS.forEach(t => {
    if (_hidden(t.id)) return;
    const b = el("button", "recap-tab" + (c.recapTab === t.id ? " active" : ""), t.label);
    b.onclick = () => showRecapTab(t.id);
    bar.appendChild(b);
  });
  more.appendChild(bar);

  // --- Tab body ---
  const body = el("div", "recap-body");
  ({
    result: recapTabResult,
    payout: recapTabPayout,
    highlights: recapTabHighlights,
    analysis: recapTabAnalysis,
    hints: recapTabHints,
    log: recapTabLog
  }[c.recapTab] || recapTabResult)(body, recap, c);
  more.appendChild(body);

  // 次の一手（docs/GAME_EXPERIENCE_DESIGN.md §3・M1）：勝ち飯/負け飯＝「結果→島時間」の結線。
  // 提案チップ1〜2個だけ・押しつけない（下の従来ボタンは常に有効）。表示専用。
  const _nx = (typeof nextSuggestRow === "function")
    ? nextSuggestRow("result", { hit: !!(c.betResult && c.betResult.hit) }) : null;
  if (_nx) more.appendChild(_nx);

  // --- Persistent actions（導線：ホーム／詳しい分析＝副、次のレース＝主CTA） ---
  // ★次の操作のすぐ上に、この一戦のあとのお財布とおなか（2026-11-13）。結果は画面のいちばん上にあり、
  //   ここまで降りてくると「で、いまいくら持っていて、次は走れるのか」が見えなかった（Codex の通し試験：
  //   「その一戦で何が残ったかを、次の操作の近くに置くとよい」）。確定済みの数字を読むだけ。
  const _eatFirst = hungryNeedsMeal();
  // ★お財布の列と主役のボタンは、画面の下端に残す（2026-11-13・Codex 3回め #6）。結果を開いた最初の画面では、
  //   全8頭・勝負どころ・島時間を送った先にしか無く、毎戦スクロールして探していた。読むのは上で、進むのは下でいつでも。
  //   いちばん下まで送ると、ふだんの位置に収まる（position: sticky）。右下の音量ボタンは、この画面だけ帯の上へ逃がす（style.css）。
  const dock = el("div", "rs-dock");
  const raceTalkSlot = el("div", "race-talk-slot");
  raceTalkSlot.id = "race-talk-slot";
  const intent = window.JourneyLinks?.backAction("result");
  if (intent && ["serial","shelf"].includes(state.ui.backTo?.kind)) {
    const b = el("button","jl-result-return",gi(intent.icon||"notebook") + " " + intent.name + "　" + intent.detail + "　›");
    const serial=state.ui.backTo.kind==="serial" && typeof kikoSerialNext==="function" && kikoSerialNext();
    const today=serial?.ready && !serial.ep.direct && serial.ep.id===state.ui.backTo.id && JourneyLinks.serial(serial);
    if(today) {
      b.textContent="連載 第"+serial.no+"回　"+kikoSerialSpot(serial.ep).name+"へ ›";
      b.onclick=today.go;
    }else b.onclick=intent.go;
    dock.appendChild(b);
  }
  const returnRow = el("div", "sa-race-return");
  window.ShinganAtlasUI?.homeward?.(returnRow, "notes");
  if (returnRow.childElementCount) {
    const back = returnRow.firstChild, keep = app.querySelector(".rj-result .rj-pin");
    back.textContent = "作戦メモを島へ";
    if (keep && !keep.disabled && !keep.dataset.full) {
      const toIsland = back.onclick;
      back.textContent = "手帖に残して島へ";
      back.onclick = () => {
        if (!keep.disabled) keep.click();
        if (keep.disabled && back.isConnected) toIsland();
      };
      keep.addEventListener("click", () => {
        if (keep.disabled) back.textContent = "✓ 手帖を持って島へ";
      });
    }
    returnRow.prepend(raceTalkSlot);
    dock.appendChild(returnRow);
  } else dock.appendChild(raceTalkSlot);
  try {
    const g = c.gainLedger;
    const _net = g ? ((g.hit ? g.payout : 0) - (g.wager || 0) + (g.streakBonus || 0) + (g.featuredBonus || 0) + (g.collectionCoins || 0)) : null;
    const _hg = (typeof hungerGet === "function") ? hungerGet() : null;
    dock.appendChild(el("div", "rs-wallet",
      `<span class="rw-i${(state.player.coins || 0) <= 0 ? " low" : ""}"><i>お財布</i><b>${fmtCoins(state.player.coins || 0)}</b>` +
        (_net != null ? `<em class="${_net >= 0 ? "up" : "down"}">${_net >= 0 ? "＋" : "−"}${fmtCoins(Math.abs(_net))}</em>` : "") + `</span>` +
      (_hg != null ? `<span class="rw-i${_eatFirst || _hg <= 0 ? " low" : ""}"><i>おなか</i><b>${_hg}</b><small>／100</small></span>` : "")));
  } catch (e) {}

  dock.appendChild(buildResultActions(c));
  app.appendChild(dock);
  if (window.Dialogue?.refreshRaceTalk) Dialogue.refreshRaceTalk();
}

// 結果が出た時も、同じ画面で読みを手帖に残した時も、章と行き先を同時に更新する。
function buildResultGoal() {
  try {
    const _ng = (typeof nextGoal === "function") ? nextGoal() : null;
    const goals = (typeof nextGoals === "function") ? nextGoals(state) : [];
    const _rk = goals.find(g => g.kind === "rank");
    let _h = "";
    const _path = _ng && ["readCh2","readCh3","meetMakura","meetCelestia"].includes(_ng.id) &&
      typeof chapterDestination === "function" ? chapterDestination() : null;
    if (_path) {
      _h += `<span class="rng-k">第${_path.id}話へ</span><span class="rng-t">${gi("book")} ${_path.home.replace(/^第[０-９0-9]+話[　 ]*/, "")}</span>` +
        (_path.type === "detour" && _path.home !== _path.label ? `<span class="rng-h">${_path.label}</span>` : "");
    } else if (_ng) {
      const _hint = (typeof goalHintSafe === "function") ? goalHintSafe(_ng) : "";
      _h += `<span class="rng-k">いまの目標</span>` +
        `<span class="rng-t">${(typeof goalIconSvg === "function") ? goalIconSvg(_ng) : ((typeof goalIconSafe === "function") ? goalIconSafe(_ng) : _ng.icon)} ${(typeof goalTitleSafe === "function") ? goalTitleSafe(_ng) : _ng.title}</span>` +
        (_hint ? `<span class="rng-h">${(typeof mmGiText === "function") ? mmGiText(_hint) : _hint}</span>` : "");
    }
    if (_rk) _h += `<span class="rng-r">${giRankU()} ${String(_rk.label).split(" ")[0]}へ　<b>${_rk.short || _rk.sub}</b></span>`;   // 1行に収めるため、ランクの呼び名（地方小杯 など）は一覧のほうに任せる
    if (_h) {
      const _gb = el("button", "rs-nextgoal", _h + `<span class="rng-go">▸</span>`);
      const direct = _ng?.go && (!(_ng.goIf) || _ng.goIf()) && (!_ng.directIf || _ng.directIf());
      _gb.onclick = _path?.go || (direct ? () => _ng.go() : () => { if (typeof renderGoals === "function") renderGoals(); });
      return _gb;
    }
  } catch (e) {}
  return null;
}

function buildResultActions(c) {
  const f = state.player.shingan?.festival;
  // 窓口を出た直後は会場の記録がまだ一つもない。章の既読が戻り道の基準。
  const inFinale = chapterRead("5") && !state.player.flags?.gameCleared;
  const sideTrip = f?.story?.pin === "notes" && f.story.atlas && ["atlas","scrap","tide"].includes(f.story.reportStep);
  const story = resultStoryAction()
    || (inFinale && !sideTrip && typeof renderShinganRace === "function"
    ? { label: "第５話の地図へ", go:renderShinganRace } : null);
  const broke = typeof playerBroke === "function" && playerBroke();
  const hungry = hungryNeedsMeal();
  const streak = c.streakInfo?.streak || 0;
  const visit = inFinale && !sideTrip && typeof poroNextVisit==="function" ? poroNextVisit() : null;
  const waiting = visit?.kind==="race" && poroAppraisalWaiting();
  const race = broke ? { label: "ホームで立て直す", go: renderHome }
    : waiting ? { label: hungry ? "ごはん → 鑑定まで１戦" : "鑑定まであと１戦", go:visit.go }
    : hungry ? { label: "ごはんを食べて、次へ", go: renderMeals }
    : { label: streak >= 2 && !story ? `${gi("flame")} ${streak}連勝中　次のレースへ` : "次のレースへ", go: renderRaceSelect };
  const actions = el("div", "actions rs-actions" + (story ? " has-story-action" : ""));
  const add = (action, cls) => {
    const button = el("button", cls, action.label);
    button.onclick = () => action.go();
    actions.appendChild(button);
  };
  if (story) add(story, "rs-next");
  if (!broke) add({ label: "ホーム", go: renderHome }, "secondary");
  if (!story && (typeof analysisUnlocked !== "function" || analysisUnlocked())) {
    add({ label: "詳しい分析", go: renderAnalysis }, "secondary");
  }
  add(race, story ? "secondary rs-other-race" : "rs-next");
  return actions;
}

function refreshResultActions() {
  const actions = document.querySelector("#app .rs-dock .rs-actions");
  if (state.ui.screen !== "result") return;
  if (actions) actions.replaceWith(buildResultActions(state.current));
  const cue = document.querySelector("#app .rs-nextgoal");
  if (cue) {
    const next = buildResultGoal();
    if (next) cue.replaceWith(next);
    else cue.remove();
  }
}

// =========================================================================
// Spec #37 Tier 1 — the WIN MOMENT. The race result/odds/payout are NEVER
// changed here; this is pure presentation that makes the payout reveal land.
// =========================================================================

// ★CORE_LOOP_UX C-3：予想の根拠（A-2で宣言）の答え合わせ＋通算成績。
//   「自分の予想スタイルが育つ」＝リピートの核。完全に表示専用メタ＝配当や着順に非干渉。
// ★4択は「別々の判断の入口」であること。旧「直感」と「気配」は言い換えでしかなく、
//   どちらを選んでも同じ意味だったので、実際に見る場所が違う4つに置き換えた：
//   好み＝この子が好き／能力データ＝数字／レース展開＝脚質と地形の噛み合い／うまみ＝人気と実力のズレ。
//   キー（kan/data/tell/value）は通算成績の保存キーなので変えない（旧セーブの戦績が消えるため）。
const BET_REASONS = {
  kan:   { ic: gi("heart"), name: "好み",     win: "好きな子が、応えてくれた。この感情は正しい。", lose: "好きな子は届かず。でも、推した気持ちは間違いじゃない。" },
  data:  { ic: gi("chart"), name: "能力データ", win: "数字どおりの勝ち。能力は嘘をつかなかった。", lose: "数字は裏目。能力だけでは決まらない日もある。" },
  tell:  { ic: gi("flag"), name: "レース展開", win: "展開を読み切った。脚質と地形が噛み合った。", lose: "展開が違った。ペースひとつで、勝ち負けは入れ替わる。" },
  value: { ic: gi("gem"), name: "うまみ",   win: "うまみを拾った！　人気の裏をかいた一撃。", lose: "うまみ狙いは不発。妙味と無謀は紙一重。" }
};
// 通算成績を1件記録して返す（state.player.reasonStats[key] = {w,l}）。
function recordReasonResult(key, hit, current) {
  if (!key || !BET_REASONS[key]) return null;
  if (current && ReadingJournal.oracleSelection(current) && current.bet.type !== "wide") return null;
  const st = (state.player.reasonStats = state.player.reasonStats || {});
  const e = (st[key] = st[key] || { w: 0, l: 0 });
  if (hit) e.w++; else e.l++;
  return e;
}
// ★CORE_LOOP_UX C-2：不的中の1行（missReasonLine）と、理由への返事（reasonReplyLine）・道のりの帯
//   （betStoryTraceHtml）は js/bet_story.js へ移した（2026-11-12）。BET_REASONS の win/lose は、
//   道のりが読めないときの控えとして残してある。

// Win tier from the payout odds — the thrill scales with the 穴 you cracked.
function resultTierOf(ps) {
  if (!ps || !ps.hit) return 0;            // miss
  const o = ps.odds || 1;
  if (o >= 15) return 4;                    // 伝説の的中
  if (o >= 7)  return 3;                    // 超的中
  if (o >= 3)  return 2;                    // 大的中
  return 1;                                 // 的中
}

const RESULT_TIER = {
  0: { word: "ハズレ",           cls: "miss", sfx: "miss" },
  1: { word: "的中！",           cls: "t1",   sfx: "win" },
  2: { word: "大的中！",         cls: "t2",   sfx: "bigwin" },
  3: { word: "超的中！！",       cls: "t3",   sfx: "legendary" },
  // ★折れるなら「伝説の／的中！！！」の切れ目だけ（2026-11-13・Codex 3回め：375px で「伝説の的／中！！！」と語の途中で折れた）。
  //   <wbr> と style.css .rs-t4 .rs-stamp の word-break: keep-all の組。word は innerHTML でしか使っていない。
  4: { word: "伝説の<wbr>的中！！！", cls: "t4",   sfx: "legendary" }
};

// §37 Tier 2 — milestone streak bonus, as a multiple of the race's payout (so
// it scales with the bet size / rank). Paid only when the streak hits a key.
const STREAK_BONUS_FACTOR = { 3: 0.3, 5: 0.7, 7: 1.2, 10: 2.0, 15: 4.0, 20: 7.0, 30: 15.0 };

function fmtSigned(n) { return (n < 0 ? "−" : "+") + fmtCoins(Math.abs(n)); }

// Build the streak line shown in the reward hero (and reused on home).
function streakLineHtml(si) {
  if (!si) return "";
  if (si.bonus > 0) return `${gi("flame")} <b>${si.streak}連勝！</b> 連勝ボーナス <b>＋${fmtCoins(si.bonus)}</b>`;
  if (si.streak >= 2) return `${gi("flame")} <b>${si.streak}連勝中</b>　最高 ${si.best}`;
  if (si.broke) return `連勝ストップ… （${si.prev}連勝でした）`;
  return "";
}

// §37 — surface the nearest unlocks so there's always a concrete target
// (bridges the geometric dead zones between life-stage thresholds).
function nextGoals(state) {
  const p = state.player, goals = [];
  const coins = p.coins, total = assetsPeak(state);   // 次の目標の残り＝到達最高（解放条件と同じ物差し）
  // rank up
  const nr = p.rank + 1;
  if (typeof RANK_UNLOCK !== "undefined" && RANK_UNLOCK[nr]) {
    const u = RANK_UNLOCK[nr];
    // ★3本レール表示：主語を明示（「いまのR帯のレースで」）＋一番近いレールを主役に据える。
    //   従来の「あと◯戦 または ◯コイン」は、①どのレースが対象か不明 ②実力レール不在、の2点が不正確だった。
    const racesDone = (p.completedByRank && p.completedByRank[p.rank]) || 0;
    const hitsDone = (p.hitsByRank && p.hitsByRank[p.rank]) || 0;
    const byHits = u.hitsAtLowerRank != null ? Math.max(0, u.hitsAtLowerRank - hitsDone) : Infinity;
    const byRaces = Math.max(0, u.completedAtLowerRank - racesDone);
    const byCoins = Math.max(0, u.coins - coins);
    const rl = (RANKS[nr] && RANKS[nr].label) || "";
    if (byHits === 0 || byRaces === 0 || byCoins === 0) {
      goals.push({ kind: "rank", icon: "🏅", label: `ランク${nr} ${rl}`, sub: "次のレースで解放！", short: "次のレースで上がる！", pct: 100 });
    } else {
      // 進捗%＝3レールのうち最も進んでいるもの（ゴールグラデーション：常に一番近い道を見せる）
      const pcts = [
        u.hitsAtLowerRank != null ? hitsDone / u.hitsAtLowerRank : 0,
        racesDone / u.completedAtLowerRank,
        coins / u.coins
      ];
      const sub = `R${p.rank}戦で 的中あと${byHits}回（完走あと${byRaces}戦／所持${fmtCoins(u.coins)}でも解放）`;
      // short＝結果画面の1行用。3本の道のうち、いちばん近い1本だけを暮らしの言葉で言う（残りは目標の一覧にある）。
      const _near = pcts.indexOf(Math.max(...pcts));
      const short = _near === 0 ? `あと${byHits}回、当てれば上がる`
        : _near === 2 ? `所持コインが ${fmtCoins(u.coins)} に届けば上がる`
        : `あと${byRaces}戦、走れば上がる` + (byHits !== Infinity && byHits <= byRaces ? `（当てれば、あと${byHits}回）` : "");
      goals.push({ kind: "rank", icon: "🏅", label: `ランク${nr} ${rl}`, sub, short, byHits, byRaces, pct: clamp(Math.max(...pcts) * 100, 2, 99) });
    }
  }
  // next life stage (総資産)
  const nextT = (typeof nextAssetThreshold === "function") ? nextAssetThreshold(total) : null;
  if (nextT && nextT > total) {
    goals.push({ kind: "stage", icon: "🏠", label: "暮らしの段階アップ", sub: `総資産 あと ${fmtCoins(nextT - total)}`, pct: clamp(total / nextT * 100, 2, 99) });
  }
  // next story chapter（★解放は chapterAvailable が正本＝前章既読＋実績。予告に固有名は出さない）
  if (typeof STORY_CHAPTERS !== "undefined" && typeof chapterAvailable === "function") {
    const nextCh = STORY_CHAPTERS.find(ch => !chapterRead(ch.id));   // 未読で最も手前の章
    if (nextCh) {
      const avail = chapterAvailable(nextCh.id);
      // 進捗バー：総資産ゲートの章(4/5/ED)だけ total で見せ、実績ゲート(2/3)は解禁前は控えめに。
      const at = (typeof storyUnlockAt === "function") ? storyUnlockAt(nextCh.id) : 0;
      const pct = avail ? 100 : (at > total ? clamp(total / at * 100, 2, 99) : 40);
      const sub = avail ? "いま読める！" : ((typeof chapterUnlockHint === "function" && chapterUnlockHint(nextCh.id)) || "続きはもう少し");
      goals.push({ kind: "story", icon: "📖", label: chapterTeaseTitle(nextCh), sub: sub, pct: pct });
    }
  }
  return goals;
}

// ★確定の掲示板（2026-11-26・docs/RACE_SCREENS_V2_DESIGN.md §4）：本物の競馬場とウマ娘の結果画面の「確定」板。
//   1〜3着＋自分の竜（圏外なら下に1行）を、竜の色の丸札で並べる＝予想画面・レース画面と同じ記号。
//   確定済みの着順・オッズを読むだけ（表示のみ）。
function resultBoardEl(c) {
  const ents = ((c && c.raceResult && c.raceResult.entries) || []).slice().sort((a, b) => a.rank - b.rank);
  if (!ents.length) return null;
  const sels = (c.bet && c.bet.selections) || [];
  const odOf = id => ((c.oddsResult && c.oddsResult.oddsData) || []).find(o => o.dragonId === id) || {};
  const shown = ents.filter(e => e.rank <= 3);
  ents.filter(e => e.rank > 3 && sels.indexOf(e.dragon.id) >= 0).forEach(e => shown.push(e));
  const row = e => {
    const col = dragonColor(e.dragon), ink = (typeof dragonChipInk === "function") ? dragonChipInk(col) : "#fff";
    const od = odOf(e.dragon.id), mine = sels.indexOf(e.dragon.id) >= 0;
    // 複勝を買った時は頭ごとに複勝。ワイドは組で決まるので、一頭の欄には人気だけ。
    const type=c.bet?.type,price=type==="wide"?null:type==="place"?od.placeOdds:od.winOdds;
    const tag=Number.isFinite(price)?(type==="place"?"複勝":"単勝")+price.toFixed(1)+"倍":"";
    return `<div class="rb-row${mine ? " mine" : ""}${e.rank > 3 ? " out" : " rk" + e.rank}">` +
      `<span class="rb-rk">${e.rank}<small>着</small></span>` +
      `<i class="rb-chip" style="--c:${col};--ct:${ink}"></i>` +
      `<b class="rb-nm">${e.dragon.name}</b>` +
      (mine ? `<span class="rb-mine">あなたの竜</span>` : "") +
      `<span class="rb-od">${od.popularityRank != null ? od.popularityRank + "番人気" : ""}${tag ? "<span>" + tag + "</span>" : ""}</span></div>`;
  };
  const b = el("div", "rs-board");
  b.innerHTML = `<div class="rb-head"><span class="rb-kakutei">確定</span><span class="rb-race">${c.race ? raceFullName(c.race) : ""}</span></div>` +
    shown.map(row).join("");
  if (c.timeline && window.ShinganCinema?.show) {
    // 「勝負所」を探さなくても、その竜がどう走ったかを一度で見直せる。決着した映像だけを使う。
    b.querySelector(".rb-head").appendChild(el("small","ff-board-tip","走りを再生"));
    b.querySelectorAll(".rb-row").forEach((old, i) => {
      const e = shown[i], name = typeof raceStudyName === "function" ? raceStudyName(e.dragon) : e.dragon.name;
      const play = el("button", old.className + " ff-rewatch");
      play.type = "button";
      play.setAttribute("aria-label", name + " " + e.rank + "着の走りを追う　" + old.querySelector(".rb-od").textContent);
      play.append(...old.childNodes, el("i", "ff-rewatch-tri", "▶"));
      old.replaceWith(play);
      play.onclick = async () => {
        if (play.disabled || state.current !== c || !play.isConnected) return;
        play.disabled = true;
        try {
          await ShinganCinema.show({ race:c.race, raceResult:c.raceResult, oddsResult:c.oddsResult, timeline:c.timeline },
            { focus:e.dragon.id, notebook:true, title:"もう一度　" + name, next:"結果に戻る" });
        } finally { play.disabled = false; if (play.isConnected) play.focus({ preventScroll:true }); }
      };
    });
  }
  return b;
}

function buildResultHero(ps, tier, c) {
  const info = RESULT_TIER[tier] || RESULT_TIER[0];
  const hit = !!ps.hit;
  const hero = el("div", "rs-hero rs-" + info.cls);
  // 中継の最後で優勝竜を見せた後は、自分の券がどうなったかを絵で返す。
  // ワイドは選んだ順で両方を出す。確定した順位と払戻金だけを読む。
  let stage = "";
  try {
    const entries = c.raceResult.entries;
    const picks = c.bet.selections.map(id => entries.find(e => e.dragon.id === id)).filter(Boolean);
    const wd = picks[0]?.dragon;
    const oid = (typeof currentOutfitId === "function") ? currentOutfitId() : "sukanpin";
    let say = c.rankReaction || (c.recap && c.recap.mimiRecap) || "";
    if (!ReadingJournal.oracleSelection(c) && wd && c.bet.type === "win" && hit && state.player.wins === 1) {
      const name = typeof commentaryName === "function" ? commentaryName(wd.id) : wd.name;
      say = name + "、一着っ！　" + (state.player.completedRaces > 1 ? "やっと、やっと当てました……！" : "わたしが選んだ子ですっ！");
    }
    // ★この一戦で財布が空になったら、ミミの一言はそれに反応する（2026-11-13・data_dialogue.js bustLine）。
    //   1戦につき1回だけ決める（タブを切り替えて描き直しても同じ文）。所持コインと無心の回数を読むだけ。
    try {
      const _rn = state.player.completedRaces || 0;
      if (c._bustSayAt !== _rn) {
        c._bustSayAt = _rn;
        c._bustSay = (!hit && (state.player.coins || 0) <= 0 && window.DLG && typeof DLG.bustLine === "function") ? DLG.bustLine(state.player.brokeCount || 0) : "";
      }
      if (c._bustSay) say = c._bustSay;
    } catch (e) {}
    const av = (typeof RC_DRAGON_ART_V !== "undefined") ? RC_DRAGON_ART_V : 1;
    stage =
      `<div class="rs-stage ${hit ? "hit" : "miss"}" style="--waku:${wd ? dragonColor(wd) : "#8a7fc0"}">` +
        `<img class="rs-mimi" src="${outfitImg(oid, hit ? "happy" : "panic")}" alt="" decoding="async" onerror="this.onerror=null;this.src='${outfitImg(oid, "default")}'">` +
        (say ? `<div class="rs-say">${say}</div>` : "") +
        '<div class="rs-ticket-dragons' + (picks.length > 1 ? ' pair' : '') + '">' +
          picks.map(e => '<img src="images/dragons/' + e.dragon.id + '.png?v=' + av + '" alt="" decoding="async" onerror="this.hidden=true">').join("") +
        '</div></div>' +
        '<div class="rs-my-ticket"><small>' + ps.typeLabel + '</small>' + picks.map(e =>
          '<span><b>' + (typeof commentaryName === "function" ? commentaryName(e.dragon.id) : e.dragon.name) + '</b> ' + e.rank + '着</span>'
        ).join('') + '</div>';
  } catch (e) { stage = ""; }
  const gains = c?.gainLedger;
  const windfalls = gains ? [["図鑑",gains.collectionCoins],["注目レース参加賞",gains.featuredBonus],["連勝",gains.streakBonus]].filter(([,n]) => n > 0) : [];
  const plus = windfalls.length ? '<div class="ff-windfall">' + windfalls.map(([title,n]) => title + " ＋" + fmtCoins(n)).join("　") +
    '　<span>今回の合計 <b>' + fmtSigned(ps.profit + windfalls.reduce((sum,[,n]) => sum+n,0)) + '</b></span></div>' : "";
  const promotion = gains?.rankUp ? '<div class="ff-rank-prize">' + giRankU() + ' ランク' + gains.rankUp + '　' + (RANKS[gains.rankUp]?.label || "次のクラス") + 'が開幕</div>' : "";
  hero.innerHTML =
    stage + promotion +
    `<div class="rs-confetti" aria-hidden="true"></div>` +
    `<div class="rs-stamp">${info.word}</div>` +
    (hit
      ? `<div class="rs-payout"><span class="rs-unit">払戻 </span><span class="rs-count" id="rs-count">0</span><span class="rs-unit">コイン</span></div>`
      : `<div class="rs-payout rs-payout-miss">−${fmtCoins(Math.abs(ps.profit))}<span class="rs-unit"> コイン</span></div>`) +
    `<div class="rs-sub">賭金 ${fmtCoins(ps.wager)}　・　${ps.odds.toFixed(1)}倍　・　` +
      (hit ? `収支 <b>${fmtSigned(ps.profit)}</b>` : "払戻 0") + "</div>" + plus +
    `<div class="rs-streak" id="rs-streak">${streakLineHtml(c && c.streakInfo)}</div>`;

  // （音声操作は全画面共通の🔊FABへ一本化＝rs-mute ボタンは撤去・ユーザー指摘のUX整理）

  if (hit) hero.style.setProperty("--rs-characters", Math.max(5, fmtCoins(ps.payout).length));
  // Celebrate exactly once per race; on later re-renders (tab switches) just
  // show the final number statically.
  if (!c.celebrated) {
    c.celebrated = true;
    // Wait until any Mimi/event popup is dismissed so the confetti + count-up
    // are actually seen (otherwise they'd play hidden under the overlay).
    whenResultVisible(() => celebrateResult(hero, ps, tier, info));
  } else if (hit) {
    const cnt = hero.querySelector("#rs-count");
    if (cnt) cnt.textContent = fmtCoins(ps.payout);
  }
  return hero;
}

// Run cb once the result screen is actually visible — i.e. the modal event
// overlay (Mimi reaction / story / rank-up popups) has been dismissed.
function whenResultVisible(cb) {
  const hidden = () => {
    const ov = document.getElementById("event-overlay");
    return !ov || ov.classList.contains("hidden");
  };
  if (hidden()) { requestAnimationFrame(cb); return; }
  let tries = 0;
  const iv = setInterval(() => {
    if (hidden() || ++tries > 600) { clearInterval(iv); requestAnimationFrame(cb); }
  }, 90);
}

function celebrateResult(hero, ps, tier, info) {
  if (!hero || !document.body.contains(hero)) return;
  const si = state.current && state.current.streakInfo;
  try { if (window.Sfx) Sfx.play(ps.hit ? info.sfx : "miss"); } catch (e) {}
  // 🎉 S5：的中の瞬間に紙吹雪＋触覚。大的中（tier2以上）は閃光つきの「大」バースト。
  //   ★表示専用＝着順・配当・判定には一切干渉しない（音を鳴らすのと同じ層）。
  try {
    if (ps.hit && typeof celebrateFrom === "function") {
      celebrateFrom(hero.querySelector(".rs-stamp") || hero, (tier >= 2) ? "big" : "win");
    }
  } catch (e) {}
  const stamp = hero.querySelector(".rs-stamp");
  if (stamp) stamp.classList.add("rs-stamp-go");
  if (!ps.hit) return;
  const cnt = hero.querySelector("#rs-count");
  if (cnt) countUp(cnt, ps.payout, 900 + tier * 220);
  const conf = hero.querySelector(".rs-confetti");
  let n = [0, 18, 32, 50, 72][tier] || 18;
  if (si && si.streak >= 3) n += Math.min(si.streak, 12) * 4;   // hotter streaks rain more
  if (conf) spawnConfetti(conf, n, tier);
  // streak milestone bonus → a second confetti burst + a reward chime
  if (si && si.bonus > 0) {
    try { if (window.Sfx) setTimeout(() => Sfx.play("unlock"), 520); } catch (e) {}
    if (conf) setTimeout(() => spawnConfetti(conf, 24, Math.max(tier, 3)), 480);
  }
  if (tier >= 3 || (si && si.streak >= 5)) {
    hero.classList.remove("rs-shake"); void hero.offsetWidth; hero.classList.add("rs-shake");
    setTimeout(() => hero.classList.remove("rs-shake"), 700);
  }
}

// Number count-up through fmtCoins (easeOutCubic), with soft ticks.
function countUp(node, to, dur) {
  if (!node) return;
  to = Math.max(0, Math.round(to));
  const start = performance.now();
  let lastTick = 0;
  (function frame(now) {
    if (!document.body.contains(node)) return;
    const p = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    node.textContent = fmtCoins(Math.round(to * eased));
    if (window.Sfx && p < 1 && now - lastTick > 110) { lastTick = now; Sfx.play("tick"); }   // 高額時の連打音を抑制
    if (p < 1) requestAnimationFrame(frame);
    else node.textContent = fmtCoins(to);
  })(start);
}

// Lightweight DOM confetti — no assets, colours from the world palette.
const RS_CONFETTI_COLORS = ["#ffd877", "#e6b24a", "#49c89c", "#2ea884", "#ff6f4d", "#57b1dd", "#f3ecdc"];
function spawnConfetti(container, n, tier) {
  if (!container) return;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const p = document.createElement("i");
    p.className = "rs-confetto";
    const left = Math.random() * 100;
    const dur = 1.0 + tier * 0.28 + Math.random() * 1.0;   // 大当たりほど長く舞う
    const delay = Math.random() * 0.5;
    const size = 5 + Math.random() * (tier >= 3 ? 8 : 5);
    const rot = (Math.random() * 720 - 360) | 0;
    const drift = (Math.random() * 60 - 30) | 0;
    p.style.cssText =
      `left:${left}%;width:${size.toFixed(1)}px;height:${(size * (0.5 + Math.random())).toFixed(1)}px;` +
      `background:${RS_CONFETTI_COLORS[(Math.random() * RS_CONFETTI_COLORS.length) | 0]};` +
      `animation-duration:${dur.toFixed(2)}s;animation-delay:${delay.toFixed(2)}s;` +
      `--rs-rot:${rot}deg;--rs-drift:${drift}px;`;
    frag.appendChild(p);
  }
  container.appendChild(frag);
  setTimeout(() => { if (container) container.innerHTML = ""; }, 2800);
}

// §37 — daily login reward modal (shown once per session on home if a new day).
// ★2026-07-30 ログインボーナス →「📖 きょうの『紀行』売上」（柱A）。式は state.js checkDailyLogin。
//   内訳（印税=人望×充実度／資産の実り）を見せる＝「島でのあらゆる行動が資産になる」が毎朝伝わる。
function showLoginBonus(info,next) {
  if (!info || document.querySelector(".login-ov")) return;
  const p = state.player;
  const intro = typeof kikoFirstIssue === "function" ? kikoFirstIssue(p) : "";
  const ov = el("dialog", "login-ov" + (intro ? " ff-first-pay" : ""));
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", intro ? "ミミのドラゴンレース紀行　初めての売上" : "今日の売上");
  const strip = [1, 2, 3, 4, 5, 6, 7].map(d => {
    const cls = d < info.cycleDay ? "done" : (d === info.cycleDay ? "now" : "");
    return `<div class="lb-day ${cls}">${d === 7 ? "★" : d}</div>`;
  }).join("");
  // 旧セーブ／万一の欠損では内訳を出さず合計だけ（fail-soft）
  const hasParts = (info.royalty != null && info.yield != null);
  // ★資産の行は概念の開示後だけ（2026-08-02・ASSET_ONBOARDING_REDESIGN §3）。
  //   開示前のプレイヤーに「総資産」という未紹介の語を毎朝見せない。式・受取額は不変。
  const _assetsOpen = (typeof assetsConceptOpen === "function") ? assetsConceptOpen() : true;
  // ★📡 インプレッション（2026-08-02・§4-C）：第4話でマクラの講座を受けた後だけ、印税の行が
  //   「読みに来た分」と「配信が届いた分」の2行に割れる。★式は不変＝引き算で分けるので
  //   合計は1コインもずれない（royalty そのものには一切手を触れていない）。
  const _impOpen = (typeof getStoryFlag === "function") && getStoryFlag("impressionKnown");
  const _base = Math.floor((info.followers || 0) * 0.5);
  const _read = Math.min(info.royalty || 0, Math.max(0, _base));
  const _imp = (info.royalty || 0) - _read;
  const royaltyHtml = (_impOpen && _imp > 0)
    ? `<div class="lb-part"><span>${gi("book")} 紀行の印税</span><small>記録を読みに来た読者</small><b>${fmtCoins(_read)}</b></div>` +
      `<div class="lb-part"><span>${gi("megaphone")} インプレッション</span><small>配信が届いた分 — 記録の充実 ${Math.round((info.fill || 0) * 100)}%</small><b>${fmtCoins(_imp)}</b></div>`
    : `<div class="lb-part"><span>${gi("book")} 紀行の印税</span><small>読者 × 記録の充実 ${Math.round((info.fill || 0) * 100)}%</small><b>${fmtCoins(info.royalty)}</b></div>`;
  const base = info.base ?? (info.royalty + info.yield);
  const more = (n, label, memo) => n > 0 ?
    '<div class="lb-part"><span>' + label + '</span><small>' + memo + '</small><b>' + fmtCoins(n) + '</b></div>' : "";
  const partsHtml = hasParts
    ? `<div class="lb-parts">` + royaltyHtml +
        (_assetsOpen
          ? `<div class="lb-part"><span>${gi("landmark")} 資産の実り</span><small>総資産と島づくり投資が働いた分</small><b>${fmtCoins(info.yield)}</b></div>`
          : more(info.yield, "暮らしの分", "島での暮らしから得た収入")) +
        more(base - info.yield - info.royalty, "最低保証", "基本の売上との差額") +
        more(info.bonus - base, "連続ボーナス", info.streak + "日連続で増えた分") +
      `</div>`
    : "";
  ov.innerHTML =
    `<div class="login-card">` +
      (intro ? intro + '<div class="lb-title">島の外にも届いた、初めての売上</div>'
        : `<div class="lb-title">${gi("book")} 今日の売上</div>` +
          `<div class="lb-streak">『ミミのドラゴンレース紀行』好評連載中 — ${info.streak}日連続</div>` +
          `<div class="lb-strip">${strip}</div>`) +
      partsHtml +
      '<div class="lb-amount">＋<b id="lb-count">0</b> コイン</div>' +
      (next?.note ? '<p class="lb-destination">'+next.note+'</p>' : '') +
      '<button class="lb-claim">'+(next?.label || "受け取る")+'</button>' +
      (next || state.ui.screen!=="kiko" ? '<button class="lb-blog">'+gi("book")+' '+(state.ui.screen==="kiko"?"受け取って紀行に戻る":"受け取って紀行を開く")+'</button>' : '')+
      '<button type="button" class="lb-later" aria-label="受け取らずに閉じる">×</button></div>';
  const dismiss=()=>{if(ov.open)ov.close();ov.remove();};
  ov.addEventListener("cancel",e=>{e.preventDefault();dismiss();});
  ov.onclick=e=>{if(e.target===ov)dismiss();};
  ov.querySelector(".lb-later").onclick=dismiss;
  document.body.appendChild(ov);
  ov.showModal();
  requestAnimationFrame(() => {
    try { if (window.Sfx) Sfx.play("unlock"); } catch (e) {}
    const cnt = ov.querySelector("#lb-count");
    if (cnt) { if (typeof countUp === "function") countUp(cnt, info.bonus, 800); else cnt.textContent = fmtCoins(info.bonus); }
  });
  const receive = () => {
    if (!ov.isConnected || state.player !== p || !ov.open || typeof claimDailyLogin !== "function") return false;
    if (p.lastLoginDay===info.today) {dismiss();return false;}
    if (typeof _epochDay==="function" && info.today !== _epochDay()) {
      dismiss();
      showLoginBonus(kikoPayday(),next?.refresh?.()||null);
      return false;
    }
    claimDailyLogin(info);
    return true;
  };
  ov.querySelector(".lb-claim").onclick = ev => {
    if (!receive()) return;
    if (typeof celebrateFrom === "function") celebrateFrom(ev.currentTarget, "reward");
    dismiss();
    if(next?.go)return next.go();
    if (state.ui.screen === "home") renderHome();
    else if (state.ui.screen === "kiko") renderKiko();
    else if (typeof rerenderCurrent==="function") rerenderCurrent();
  };
  const blogBtn=ov.querySelector(".lb-blog");
  if(blogBtn)blogBtn.onclick=()=>{
    if(!receive())return;
    dismiss();
    if(typeof renderKiko==="function")renderKiko();
    else if(state.ui.screen==="home")renderHome();
  };
}

function recapSection(label, lines) {
  const d = el("div", "analysis-section");
  d.appendChild(el("span", "label", label));
  (lines || []).forEach(t => { if (t) d.appendChild(el("div", null, t)); });
  return d;
}

// §29 §9.2 first view: 着順(全8) + 的中/不的中 + 払い戻し + 短い勝負所.
function recapTabResult(body, recap, c) {
  const tbl = el("table", "ranking-table");
  tbl.innerHTML =
    // ★スマホ幅で6列は右が切れて横スクロールになっていた → 4列に。脚質・短評は竜名の下に小さく。
    `<tr><th>着</th><th>竜</th><th>人気</th><th>オッズ</th></tr>` +
    recap.resultSummary.map(e => {
      const cls = e.rank <= 3 ? ` class="top${e.rank}"` : "";
      const star = e.isBetTarget ? " ★" : "";
      const od = (e.odds != null) ? e.odds.toFixed(1) : "—";
      const pop = (e.popularityRank != null) ? `${e.popularityRank}番` : "—";
      const sub = [e.style, e.blurb].filter(Boolean).join("・");
      return `<tr${cls}><td>${e.rank}</td><td>${e.name}${star}${sub ? `<small class="rt-sub">${sub}</small>` : ""}</td><td>${pop}</td><td>${od}</td></tr>`;
    }).join("");
  body.appendChild(tbl);
  body.appendChild(el("div", "recap-note", "★ … あなたの予想竜"));

  // ★ここにあった「払い戻し」の3行とミミの締めの一言は外した（2026-11-13）。どちらも、いちばん上の主役の場面
  //   （ハズレ −100・所持／ミミの吹き出し）と📦今回の獲得が、もう同じことを言っている。同じ結果を3回読ませて、
  //   「次のレースへ」までが画面2枚半ぶんあった。払い戻しの式は「払い戻し」のタブにそのままある。

  // Short 勝負所 — top 2 highlights.
  body.appendChild(recapSection("勝負所", recap.broadcastHighlights.slice(0, 2)));
}

function recapTabPayout(body, recap, c) {
  const ps = recap.payoutSummary;
  if (!ps) { body.appendChild(el("div", null, "賭けの記録がありません。")); return; }
  body.appendChild(recapSection("賭け", [
    `賭式: ${ps.typeLabel}`,
    `選択: ${ps.selections.map(s => s.name).join(" + ")}`,
    `結果: ${ps.resultText}`,
    `${ps.hit ? '的中' : '不的中'}／賭金 ${fmtCoins(ps.wager)}／オッズ ${ps.odds.toFixed(1)}`,
    `払戻: ${fmtCoins(ps.payout)}コイン（収支 ${ps.profit >= 0 ? '+' : ''}${fmtCoins(ps.profit)}）`,
    `所持コイン: ${fmtCoins(state.player.coins)}`
  ]));
  if (recap.betReview && recap.betReview.length) {
    body.appendChild(recapSection("予想レビュー", recap.betReview));
  }
}

function recapTabHighlights(body, recap, c) {
  body.appendChild(recapSection("実況ハイライト", recap.broadcastHighlights));
}

function recapTabAnalysis(body, recap, c) {
  body.appendChild(recapSection("勝因", recap.winnerReason));
  if (recap.loserReason && recap.loserReason.length) {
    body.appendChild(recapSection("敗因・人気竜", recap.loserReason));
  }
  body.appendChild(recapSection("人気と実力のズレ", recap.marketGap));
  body.appendChild(recapSection("ペース", recap.paceAnalysis));
  if (recap.staminaAnalysis && recap.staminaAnalysis.length) {
    body.appendChild(recapSection("スタミナ", recap.staminaAnalysis));
  }
  if (recap.courseWeatherAnalysis && recap.courseWeatherAnalysis.length) {
    body.appendChild(recapSection("コース・天候", recap.courseWeatherAnalysis));
  }
  if (resultStoryAction()) {
    const details = el("button", "secondary", "詳しい分析を開く");
    details.onclick = renderAnalysis;
    body.appendChild(details);
  }
}

function recapTabHints(body, recap, c) {
  body.appendChild(recapSection("次戦へのヒント", recap.nextHints));
}

function recapTabLog(body, recap, c) {
  const log = el("div", "broadcast-log");
  (recap.commentaryLog || []).forEach(phase => {
    const label = (BROADCAST_PHASES.find(p => p.id === phase.phaseId) || {}).label || phase.phaseId;
    log.appendChild(el("div", "log-phase", label));
    (phase.lines || []).forEach(line => log.appendChild(el("div", "log-line", line)));
  });
  body.appendChild(log);
}

// Game-level share — promotes the game itself rather than a single race result.
const GAME_SHARE_URL = "";  // 公開URLが決まったらここに入れる

function buildGameShareText() {
  const lines = [
    `【ミミのドラゴンレース紀行】`,
    `転生したらバニーガールだった私の汎用スキル《ぱほぱほ》だけがレベルアップな件`,
    ``,
    `流れ着いた島の空を、竜が駆けていった。`,
    `八頭の走りを読み、島をめぐり、忘れられない一戦を自分の紀行に。`,
    ``,
    `#ミミのドラゴンレース紀行 #ぱほぱほ`
  ];
  if (GAME_SHARE_URL) lines.push("", GAME_SHARE_URL);
  return lines.join("\n");
}

async function shareGameInfo() {
  const text = buildGameShareText();
  const payload = { title: "ミミのドラゴンレース紀行", text };
  if (GAME_SHARE_URL) payload.url = GAME_SHARE_URL;
  if (navigator.share) {
    try {
      await navigator.share(payload);
      flashShareToast("シェアしました");
      return;
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      flashShareToast("ゲーム紹介文をコピーしました");
      return;
    } catch (e) { /* fall through */ }
  }
  showShareFallback(text, "ゲーム紹介文をコピー");
}

function flashShareToast(msg) {
  let toast = document.getElementById("share-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "share-toast";
    toast.className = "share-toast";
    document.body.appendChild(toast);
  }
  // ★先頭の記号（🪙・🛠 など）はゲーム独自の金貨／線アイコンに（2026-12-06・表示のみ）。本文は文字のまま。
  const lead = (typeof mmGiLeadSplit === "function") ? mmGiLeadSplit(msg) : null;
  if (lead) {
    toast.innerHTML = `<span class="st-ic">${_giUniq(lead.icon)}</span>`;
    const tx = document.createElement("span"); tx.textContent = lead.rest; toast.appendChild(tx);
  } else toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function showShareFallback(text, title) {
  const overlay = document.getElementById("event-overlay");
  document.getElementById("event-speaker").textContent = title || "テキストをコピー";
  document.getElementById("event-text").innerHTML =
    `<div style="font-size:12px;color:#a0a0a0;margin-bottom:8px;">下のテキストを選んでコピーしてください。</div>` +
    `<textarea readonly style="width:100%;height:160px;background:#1a1530;color:#f0e8d0;border:1px solid #604040;border-radius:3px;padding:6px;font-size:13px;">${text.replace(/[<>&]/g, m => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[m]))}</textarea>`;
  overlay.classList.remove("hidden");
}

function renderAnalysis() {
  state.ui.screen = "analysis";
  // E4：1章は“勘レース”。分析予想は第2話を読むと解禁（表示ゲート・数値不変）。
  // ★予告に固有名を出さない：この文面は第2話が未読＝まだ出会っていない時にしか出ないので、章番号だけで案内する。
  if (typeof analysisUnlocked === "function" && !analysisUnlocked()) {
    const app0 = beginScreen();
    app0.appendChild(el("h2", null, "レース後分析"));
    app0.appendChild(el("div", "card",
      `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>まだ「分析」はできません</b>` +
      `<small>いまはカンだけが頼りのミミ。<u>第2話</u>を読むと、オッズの読み方・妙味・次のヒントが手に入ります（モールで普段着を買って、新しい服でレースに出ると、第2話へ）。</small></div></div>` +
      `<div class="mm-row"><span class="mm-ic">${_mimiFaceIc()}</span><div><small>ミミ「ぶ、分析……？　なにそれおいしいの……？　いまはカン！　カンで勝負だよっ！（震え声）」</small></div></div>`));
    const acts = el("div", "actions");
    const bk = el("button", "secondary", "◀ 結果へ戻る"); bk.onclick = () => renderResult();
    acts.appendChild(bk);
    app0.appendChild(acts);
    return;
  }
  const c = state.current;
  const analysis = buildAnalysis(c.race, c.raceResult, c.oddsResult, c.betResult, c.broadcast);
  const app = beginScreen();
  const back = el("button", "topback-btn", "← 答え合わせに戻る");
  back.onclick = () => renderResult();
  app.appendChild(back);
  app.appendChild(el("h2", null, "レース後分析"));
  runEventHooks("afterRaceAnalysis", { race: c.race, analysis });

  // ★見出しごとに印と色の帯（2026-12-06・監査#7「行が詰まった表・説明の連続」）。表示のみ。
  const ANA_SEC = {
    "勝因": ["trophy", "gold"], "ペース総括": ["wind", "blue"], "人気竜の分析": ["users", "violet"],
    "妙味・人気とのズレ": ["gem", "teal"], "中継ハイライト": ["megaphone", "rose"], "今回の賭け評価": ["ticket", "gold"],
    "スタミナ": ["zap", "green"], "天候": ["sun", "blue"], "強さの内訳（エキスパート）": ["chart", "violet"], "次戦へのヒント": ["lightbulb", "gold"]
  };
  const sec = (label, lines) => {
    const m = ANA_SEC[label] || ["info", "gold"];
    const d = el("div", "analysis-section ana-" + m[1]);
    d.appendChild(el("span", "label", `<i class="ana-ic">${gi(m[0])}</i>${label}`));
    lines.forEach(t => d.appendChild(el("div", null, t)));
    return d;
  };
  // ★決着の帯：1〜3着を着順の色（金・銀・銅）で並べ、人気から何着に来たかを1枚で（確定済みの着順・人気を読むだけ）。
  try {
    const _ents = (c.raceResult.entries || []).slice().sort((a, b) => a.rank - b.rank).slice(0, 3);
    const _od = id => ((c.oddsResult && c.oddsResult.oddsData) || []).find(o => o.dragonId === id) || {};
    const _sels = (c.bet && c.bet.selections) || [];
    if (_ents.length) app.appendChild(el("div", "ana-podium",
      `<div class="ap-h">${gi("flag")}決着</div><div class="ap-row">` +
      _ents.map(e => {
        const od = _od(e.dragon.id);
        return `<div class="ap-cell ap-${e.rank}${_sels.indexOf(e.dragon.id) >= 0 ? " mine" : ""}" style="--c:${dragonColor(e.dragon)}">` +
          `<span class="ap-rk">${e.rank}<small>着</small></span><i class="ap-dot"></i><b class="ap-nm">${e.dragon.name}</b>` +
          `<span class="ap-pop">${od.popularityRank != null ? od.popularityRank + "番人気" : ""}</span></div>`;
      }).join("") + `</div>`));
  } catch (e) {}

  const lvl = state.ui.infoLevel;
  // §07 §16 level-based analysis display.
  // simple: winner reason + pace + next hint
  // standard: + favorite failure + value notes + bet eval
  // advanced: + stamina + weather notes
  // expert: + component breakdown
  app.appendChild(sec("勝因", analysis.winnerReasons));
  app.appendChild(sec("ペース総括", [analysis.paceSummary]));
  if (lvl !== "simple") {
    app.appendChild(sec("人気竜の分析", analysis.favoriteFailureReasons));
    app.appendChild(sec("妙味・人気とのズレ", analysis.valueNotes));
    if (analysis.broadcastNotes && analysis.broadcastNotes.length) {
      app.appendChild(sec("中継ハイライト", analysis.broadcastNotes));
    }
    if (analysis.betEval && analysis.betEval.length) app.appendChild(sec("今回の賭け評価", analysis.betEval));
  }
  if (lvl === "advanced" || lvl === "expert") {
    app.appendChild(sec("スタミナ", analysis.staminaNotes));
    app.appendChild(sec("天候", analysis.weatherNotes));
  }
  if (lvl === "expert") {
    const top3 = c.raceResult.entries.slice(0,3);
    const lines = top3.map(e =>
      // ★表示だけ日本語に（旧＝BP=/CP=/Rnd= などエンジンの変数名がそのまま出ていた）。値はレース後に確定したもの
      `<b>${e.rank}着 ${e.dragon.name}</b>　基礎力 ${e.basePower.toFixed(1)}・コース適性 ${e.coursePower.total.toFixed(1)}・天候 ${e.weatherPower.toFixed(1)}・調子 ${e.formPower.toFixed(1)}・展開 ${e.pacePower.toFixed(1)}・位置取り ${e.positionPower.toFixed(1)}・運 ${e.randomPower.toFixed(1)}・スタミナ補正 ${e.staminaAdjustment.toFixed(1)} → <b>総合 ${e.finalPower.toFixed(1)}</b>`
    );
    app.appendChild(sec("強さの内訳（エキスパート）", lines));
  }
  app.appendChild(sec("次戦へのヒント", analysis.nextHints));

  const actions = el("div", "actions");
  const next = el("button", null, "次のレースへ"); next.onclick = renderRaceSelect;
  actions.appendChild(next);
  const home = el("button", "secondary", "ホームへ"); home.onclick = renderHome;
  actions.appendChild(home);
  app.appendChild(actions);
}
