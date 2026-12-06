// =========================================================================
// epilogue_engine.js — 終章（第5話セレスティア〜エンディング）の心臓
// =========================================================================
// 設計：docs/epilogue_extinction_design.md ／ 思想の背骨：docs/PARIMUTUEL_ORACLE_VS_HOUSE.md
// ★すべて表示メタ。着順・オッズ・配当（race/odds/betting）には一切非干渉（[[race-math-immutable]]）。
//
// Phase①（本ファイル初版）＝伏線：0円落ち込み（無心）が3回を超えると、星空ドレスの
//   「知らないお姉さん」（＝正体セレスティア・ブラックメテオ）が名乗らず現れる。
//   救済額（calculateRescueCoins）や計算には一切触れない。演出（立ち絵セリフ）を重ねるだけ。
// 後続フェーズ＝絶滅メーター綱引き（doom/push/net）・最終バトルレース・EDゲート差し替えは
//   ここに追記していく（定数表＋関数を集約する想定）。
// =========================================================================

// 正体判明前の仮の姿としてダイアログcast登録。
// ★専用絵(stranger.webp)が無ければ celestia をシルエット加工（.sil＝暗転フィルタ）で表示＝
//   「絵文字で出る」404バグの解消。同一人物のシルエットなので伏線としても正しい（正体は判別不能）。
(function registerStrangerCast() {
  if (typeof window !== "undefined" && window.Dialogue && Dialogue.registerCast) {
    Dialogue.registerCast("stranger", {
      name: "知らないお姉さん", color: "#7a6aa0", symbol: "🌌", side: "left",
      img: ["images/cast/stand/stranger.webp", { src: "images/cast/stand/celestia.webp", sil: true }]
    });
  }
})();

// 初対面（4回目の破産）。名乗らず、淘汰の気配だけを匂わせる伏線。声＝穏やかで掴みどころがない。
const STRANGER_FIRST = [
  ["narrator", "村のみんなの手のぬくもりが、まだ指に残っている。……ふと顔を上げると、星空みたいなドレスの女(ひと)が、いつの間にか隣に立っていた。"],
  ["stranger", "あれ。……また、ぜんぶなくしちゃったの？"],
  ["mimi", "うぅ……はい。お恥ずかしながら、すっからかんです……。ど、どちらさま、ですか？", "panic"],
  ["stranger", "ただの通りすがりだよ。……でも、不思議な子だね。ふつう、ここまで負けが込んだ子は、とっくにこの島から“消えて”るはずなのに。"],
  ["mimi", "消えて……？", "default"],
  ["stranger", "なのに、あなたはまた立つんだ。勝てる見込みなんて、もうだいぶ薄いでしょ？──なんで？"],
  ["mimi", "……明日のご飯代が、要るので。あと、このレース場の灯りが消えたら、きっと寂しいから。", "default"],
  ["stranger", "ふふ。……薄い見込みで立つ子、嫌いじゃないよ。──ねえ、困ったら、わたしに聞いてみて。1着くらいなら、視(み)えちゃうんだ。ぜんぶなくしちゃう前に、ね。"],
  ["mimi", "み、視える……？ あの、お名前を……", "default"],
  ["stranger", "いつか、ね。"]
];
// 再会（5回目以降）。短く。
const STRANGER_AGAIN = [
  ["stranger", "また会ったね。……まだ、消えないんだ。"],
  ["mimi", "うぅ、またゼロからです……でも、やめませんっ！", "default"],
  ["stranger", "ふふ。その薄い見込み、わたしは好きだよ。"]
];
// ★G7（NARRATIVE_DESIGN）：破産しない上手いプレイヤーにも伏線を届ける代替トリガー。
//   第4話既読 かつ 絶景（view）スポット初訪問の到着VN直後に、名乗らないまま現れる。
//   同じ celestiaStrangerSeen を立てる＝以後の再会・神眼コンサルト解放は無心ルートと合流。
const STRANGER_VISTA = [
  ["narrator", "展望の先で、風がふいに止む。……いつの間にか、星空みたいなドレスの女(ひと)が、隣で同じ景色を見ていた。"],
  ["stranger", "いい眺めだね。……ここから見ると、レース場の灯りって、星みたいでしょ？"],
  ["mimi", "わ……！　い、いつの間に……。ど、どちらさま、ですか？", "panic"],
  ["stranger", "ただの通りすがりだよ。……ねえ。あの灯り、いつまで続くと思う？"],
  ["mimi", "え……？　ずっと、続いてほしいです。ごはんも、レースも、ぜんぶ。", "default"],
  ["stranger", "ふふ。そう答える子の顔、見に来たんだ。——困ったら、わたしに聞いてみて。1着くらいなら、視(み)えちゃうんだ。"],
  ["mimi", "み、視える……？　あの、お名前を……", "default"],
  ["stranger", "いつか、ね。"]
];
function maybeStrangerVista() {
  if (typeof getStoryFlag !== "function" || typeof setStoryFlag !== "function") return false;
  if (getStoryFlag("celestiaStrangerSeen")) return false;              // 既出＝無心ルートで会っている
  if (!getStoryFlag("_chapter_intro_4")) return false;                 // 第4話既読から（終盤の伏線）
  if (!(typeof window !== "undefined" && window.Dialogue && Dialogue.play)) return false;
  let script = STRANGER_VISTA.slice();
  if (getStoryFlag("_chapter_intro_5")) script = script.map(ln => ln[0] === "stranger" ? ["celestia", ln[1], ln[2]] : ln);
  setStoryFlag("celestiaStrangerSeen", true);
  Dialogue.play(script, { force: true });
  return true;
}

// 破産(無心)が3回を“超えた”ら登場。runMushin→finishMushin の「立て直す」後に呼ぶ。
// 戻り値 true ＝ VNを再生した（呼び出し側は renderHome を二重にしない）。
function maybeStrangerCameo() {
  if (((state.player && state.player.brokeCount) || 0) <= 3) return false;
  if (!(typeof window !== "undefined" && window.Dialogue && Dialogue.play)) return false;
  const first = !(typeof getStoryFlag === "function" && getStoryFlag("celestiaStrangerSeen"));
  // 第5話を読んで正体判明済みなら、本人（セレスティア）として出す。
  const revealed = typeof getStoryFlag === "function" && getStoryFlag("_chapter_intro_5");
  let script = (first ? STRANGER_FIRST : STRANGER_AGAIN).slice();
  if (revealed) script = script.map(ln => ln[0] === "stranger" ? ["celestia", ln[1], ln[2]] : ln);
  if (first && typeof setStoryFlag === "function") setStoryFlag("celestiaStrangerSeen", true);
  Dialogue.play(script, { force: true }).then(function () { if (typeof renderHome === "function") renderHome(); });
  return true;
}

// =========================================================================
// 終章＝絶滅メーターの綱引き（第5話セレスティアの神眼で起動）
// =========================================================================
// 仕様（docs/epilogue_extinction_design.md §4-6）：第5話再生で起動。レース確定ごとに
//   絶滅メーターが上昇（doom）。暮らし・島づくり・装い・評判が備えを支える。
//   友情は築いた時期を問わず取材資料へ。実際の救済は本番の予想と会計で確かめる。
//   メーターを0まで押し切ると「最終バトルレース」解放→完走でED。失敗してもソフト（仕切り直し）。
// ★メーターは“演出専用の別ゲージ”。実レースのオッズ・配当・着順には一切触れない（[[race-math-immutable]]）。
//   表示は「答えの竜の単勝が 1.1倍 → 1.0倍 へ近づく」体（実オッズではない）。
// メーターは 0(=安全/単勝1.1倍) 〜 RANGE(=絶滅/単勝1.0倍)。★起動は“真ん中”(RANGE/2＝1.05倍)から。
// 淘汰(doom)が 1.0 側へ、4活動(push)が 1.1 側へ動かす綱引き。0で最終決戦、RANGEでソフト失敗。
const EP_CONST = {
  RANGE: 160,            // メーター幅（0=安全1.1倍 / RANGE=絶滅1.0倍＝ソフト失敗ライン）
  DOOM_PER_RACE: 3,      // レース確定ごとに絶滅(1.0)側へ
  PUSH: { assetLevel: 16, hit: 6, win: 11 }   // 友好は取材へ、経済救済は実開催へ。衣装は有限節目。
};
function epData() {
  const p = state.player;
  if (!p.epilogue) p.epilogue = { active: false, meter: 0, finalReady: false, edFlag: false, cycle: 0 };
  return p.epilogue;
}
function epSave() { if (typeof saveGame === "function") saveGame(); }
function epilogueOn() { const e = epData(); return e.active && !e.edFlag; }                 // 終章中（HUD表示など）
function epiloguePushable() { const e = epData(); return e.active && !e.edFlag && !e.finalReady; } // 押し戻し受付中
// ダイヤル：meter 0＝1.1倍(安全)、RANGE＝1.0倍(絶滅)。実オッズではない演出値。
function epilogueDial() { const e = epData(); const r = Math.max(0, Math.min(1, e.meter / EP_CONST.RANGE)); return (1.1 - 0.1 * r); }
function epilogueProgress() { const e = epData(); return Math.max(0, Math.min(100, Math.round((1 - e.meter / EP_CONST.RANGE) * 100))); } // 0..100（1.1倍＝安全への近さ）

// ===== 文字盤の演出ヘルパー（表示専用）=====
// ゾーン：safe(1.1寄り)/mid/doom(1.0寄り)。数値・枠・針の色分けに使う。
function epilogueZone() {
  const prog = epilogueProgress();
  if (prog >= 66) return "safe";
  if (prog <= 33) return "doom";
  return "mid";
}
// 反応方向：前回HUD表示時から、メーターが淘汰(1.0)側へ増えたら "doom"、安全(1.1)側へ減ったら "push"、不変は ""。
// ★HUD描画ごとに1回だけ呼ぶ（呼ぶたび基準を更新＝変化は次の描画で一度だけ演出）。保存しない＝リロードで初期化（演出のみ）。
let _epLastDialMeter = null;
function epilogueDialReaction() {
  const cur = epData().meter;
  let r = "";
  if (_epLastDialMeter !== null) { if (cur > _epLastDialMeter) r = "doom"; else if (cur < _epLastDialMeter) r = "push"; }
  _epLastDialMeter = cur;
  return r;
}

// =========================================================================
// 絶滅メーターの説明（HUDの「？」からいつでも／初表示時に一度だけ自動で開く）
// =========================================================================
// ★最後の段落で必ず「演出専用＝実レースの着順・オッズ・配当には一切影響しない」と明言する（[[race-math-immutable]]）。
// 終章の記号＝線アイコン（scout_stalk.js の _skGi を共用／表示のみ・2026-12-06）。台詞の中の絵文字はそのまま。
const _epG = (e, fb, cls) => (typeof _skGi === "function" ? _skGi(e, fb, cls) : e);
if (typeof _skGiCss === "function") _skGiCss("gi-finale",
  ".mm-row small .gi,.mm-row small .gi-rankbadge{width:1.05em;height:1.05em;vertical-align:-.18em;margin-right:1px}" +
  ".fin-ic .fin-emb{display:inline-flex;align-items:center;justify-content:center;width:58px;height:58px;border-radius:50%;color:#ffe2a0;" +
    "background:radial-gradient(circle at 35% 30%,rgba(255,214,140,.32),rgba(40,22,8,.35) 70%);border:1.5px solid rgba(255,214,140,.7);" +
    "box-shadow:0 0 22px -4px rgba(255,190,100,.75),inset 0 0 12px rgba(255,214,140,.2)}" +
  ".fin-ic .fin-emb .gi{width:30px;height:30px;vertical-align:0;filter:none}.fin-ic .fin-emb .gi-rankbadge{width:34px;height:34px}" +
  ".fin-show .fin-ic{font-size:inherit;line-height:1}" +
  ".fin-card.finale .fin-emb{width:66px;height:66px;color:#fff1c4;border-color:#ffe49a}.fin-card.finale .fin-emb .gi{width:34px;height:34px}");
function showEpilogueMeterHelp() {
  if (typeof showInfoPopup !== "function") return;
  showInfoPopup(_epG("☄") + " 絶滅メーターって？",
    `<div class="mm-flow">▼ 1.0倍（淘汰）　…　1.05倍（いま）　…　1.1倍（安全）▲</div>` +
    `<div class="mm-row"><span class="mm-ic">${_epG("🎯")}</span><div><b>これは「綱引き」です</b><small>終章のあいだ、淘汰（絶滅）の圧と、あなたの積み上げが綱を引き合います。基準は<u>真ん中＝単勝1.05倍</u>。これまで手に入れた装いの節目も、最初に押し戻す力になります。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${_epG("☄")}</span><div><b>淘汰（1.0倍へ）</b><small>レースを走るたび、淘汰の圧が少しずつ <u>1.0倍（絶滅）側</u> へ進みます。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${_epG("🛡")}</span><div><b>開催に臨む備え</b><small>${_epG("🏠")}暮らしの向上・${_epG("👗")}装い・${_epG("🏅")}的中が備えを支えます。竜との友情は、いつ築いたものも八頭の取材へ。契約だけで島の経済が救われたとはしません。装いは所持3着ごとに3、最大12で、終章以前の服も同じように数えます。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${_epG("⚔")}</span><div><b>八頭の取材を、本番の開催へ</b><small>第5話を読み、ポロを含む八頭の取材がそろえば公示へ進めます。以前に得たメーター完了・到達最高資産10億の資格も残ります。どの入口でも、予言の外の読みと当日の収支を成立させるまで島の救済は確定しません。1.0倍側に振り切れても<u>仕切り直し（ゲームオーバーなし）</u>です。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${_epG("📌")}</span><div><b>これは演出メーターです</b><small>このゲージは物語の演出専用。<u>実際のレースの着順・オッズ・配当には一切影響しません</u>。安心して綱を引いてください。</small></div></div>`);
}
// 初めてメーターが表示された時に一度だけ自動で開く（"表示時にしっかり説明"）。既読＝storyFlag "epMeterHelpSeen"。
// VN（.dlg-overlay）や別ポップアップ（.navpop-ov）が出ている間は被せず、次回の表示時に回す。
function maybeShowMeterHelpFirstTime() {
  if (typeof getStoryFlag === "function" && getStoryFlag("epMeterHelpSeen")) return;
  if (typeof showInfoPopup !== "function" || typeof document === "undefined") return;
  if (document.querySelector(".navpop-ov")) return;                       // 別ポップアップが開いている
  if (document.querySelector(".dlg-overlay:not(.hidden)")) return;        // VN再生中
  if (typeof setStoryFlag === "function") setStoryFlag("epMeterHelpSeen", true);
  showEpilogueMeterHelp();
}

// 第5話再生で起動（renderStoryChapter("5") から）。★真ん中(RANGE/2＝1.05倍)スタート。
function epilogueStart() {
  const e = epData(); if (e.active) { epSyncOutfits(); return; }
  e.active = true; e.meter = Math.round(EP_CONST.RANGE / 2); e.outfitCredit = 0;
  epSyncOutfits(); epSave();
}
// Three acquired outfits earn 3 points, capped at 12. Buying before chapter 5
// counts equally. Use the actual catalog, deduplicate gifts/purchases, and
// exclude the free starting outfit. This function never initializes player data.
function epOutfitContribution(player) {
  if (typeof OUTFITS === "undefined") return 0;
  const p = player || {}, bought = new Set(Array.isArray(p.outfitsBought) ? p.outfitsBought : []), won = new Set(Array.isArray(p.outfitsWon) ? p.outfitsWon : []);
  const peak = Math.max(Number(p.assetsPeak) || 0, Number(p.totalAssets) || 0);
  const owned = new Set(OUTFITS.filter(o => o.acquire && !o.acquire.free &&
    (bought.has(o.id) || won.has(o.id) || (o.acquire.assets != null && peak >= o.acquire.assets))).map(o => o.id));
  return Math.min(12, Math.floor(owned.size / 3) * 3);
}
function epSyncOutfits() {
  if (!epiloguePushable()) return 0;
  const e = epData(), credit = epOutfitContribution(state.player);
  // Existing saves cannot tell which clothes already earned the old 6-point
  // event credit. Establish their baseline once; never undo progress or pay twice.
  if (!Number.isFinite(e.outfitCredit)) { e.outfitCredit = credit; epSave(); return 0; }
  const delta = Math.max(0, credit - e.outfitCredit);
  e.outfitCredit = Math.max(e.outfitCredit, credit);
  const applied = delta ? epPushAmount(delta) : 0;
  if (applied > 0 && typeof _showUnlockToast === "function") _showUnlockToast("👗 装いの節目が、島の灯りを支えた（" + credit + "/12）");
  return applied;
}
// レース確定ごとに絶滅(1.0)側へ（settleRace から。終章中のみ内部ガード）。
function doomTick() {
  if (!epiloguePushable()) return;
  const e = epData();
  e.meter = Math.min(EP_CONST.RANGE, e.meter + EP_CONST.DOOM_PER_RACE);
  if (e.meter >= EP_CONST.RANGE) onDoomReached();
  epSave();
}
// 4活動の成果が安全(1.1)側へ押し戻す（各フックから epPush("reason")）。
function epPush(reason) {
  // Saved preparation and achievements remain intact. New friendships supply
  // knowledge, not free economic-rescue points; even legacy callers are inert.
  if (reason === "scoutNew") return;
  if (reason === "mallBuy") { epSyncOutfits(); return; }
  if (!epiloguePushable()) return;
  const e = epData();
  e.meter -= (EP_CONST.PUSH[reason] || 0);
  // ★装束は最終決戦“解放より前”に渡す＝先に判定してから finalReady を見る（順序を入れ替えないこと）。
  if (e.meter > 0) maybeGrantDragonRobe();
  if (e.meter <= 0) { e.meter = 0; e.finalReady = true; onFinalReady(); }
  epSave();
}
// 5章 島づくり（island.js）：事業完成で任意量メーターを押し戻す。押し戻し受付中のみ有効。
function epPushAmount(n) {
  if (!epiloguePushable()) return 0;
  const e = epData();
  const before = e.meter;
  e.meter = Math.max(0, e.meter - (n || 0));
  if (e.meter > 0) maybeGrantDragonRobe();                 // ★装束は最終決戦の解放より前（epPushと同じ順序）
  if (e.meter <= 0) { e.meter = 0; e.finalReady = true; onFinalReady(); }
  epSave();
  return before - e.meter;   // 実際に退いた量
}
// ソフト失敗（絶滅に振り切れた）：詰まらせない。真ん中やや上へ戻して仕切り直し。
function onDoomReached() {
  const e = epData(); e.cycle += 1; e.meter = Math.round(EP_CONST.RANGE * 0.65);
  if (typeof showInfoPopup === "function") showInfoPopup(_epG("☄") + " 淘汰は終わらない",
    `<div class="mm-row"><span class="mm-ic">${_epG("🌌")}</span><div><b>「……まだ、終わらないわ」</b><small>淘汰の圧はぶり返した。それでも、灯りはまだ消えていない。押し戻し続けよう。</small></div></div>`);
}
// =========================================================================
// ⚔️ 竜帝の戴冠衣＝最終決戦の装束（ユーザー指定・2026-07-31）
// =========================================================================
// 「龍帝の衣装は最終イベント用の衣装だから、5章から最終決戦の前のどこかでイベントで手に入るように」。
// 以前は 8万コインでいつでも買える普段着だった（data_assets.js の acquire を epilogue へ変更済）。
// タイミング＝**綱引きを押し戻して安全ゾーンに入った瞬間**。第5話開始（真ん中＝mid）より後で、
// メーター0（＝最終決戦解放）より前に必ず挟まる＝「決戦の前に島から装束を託される」一幕になる。
// ★表示専用＝衣装は立ち絵が変わるだけ。着順・オッズ・配当には非干渉（[[race-math-immutable]]）。
const EP_ROBE_ID = "dragonrobe";
function _epRobeScript() {
  const s = [
    ["narrator", "その日、龍舎の戸を叩いたのは、村のみんなだった。両手に、大きな包み。"],
    ["villager", "ミミちゃん。……その、みんなで、少しずつ出し合ってな。"],
    ["villager", "祭りの旗を縫うばあさん、鱗細工の親父、宝玉磨きの職人——島じゅうから、一枚ずつ持ち寄ったんだ。"],
    ["mimi", "……これ、って……。", "default"],
    ["narrator", "包みをほどくと、聖龍の翼をかたどった一着——竜帝の戴冠衣。"]
  ];
  // ★門番（[[cast-appearance-gate]]）：スミカは出会っていれば一言添える。未登場なら村人だけで回す。
  try {
    if (typeof advisorMet === "function" && advisorMet("sumika"))
      s.push(["sumika", "採寸は済ませてあります。……ミミ様。これは贈り物ではありません。島からの、委任状です。"]);
  } catch (e) {}
  s.push(["villager", "あの星空みたいなドレスのお人に、この島は強いんだって、見せてやってくれ。"]);
  s.push(["mimi", "……はい。ぜったいに、見せてきます。", "happy"]);
  return s;
}
function _epRobeOwned() {
  try {
    const won = (state.player && state.player.outfitsWon) || [];
    return won.indexOf(EP_ROBE_ID) >= 0;
  } catch (e) { return false; }
}
// 安全ゾーンまたは八頭の公示ルートで授与。途中の「授与予定」だけの保存も再開する。
// 呼び元＝epPush / epPushAmount（押し戻した瞬間）と renderHome（見送られた分の拾い直し）。
function maybeGrantDragonRobe(onDone) {
  try {
    if (!epilogueOn()) return false;                                     // 終章中だけ
    if (typeof getStoryFlag !== "function" || _epRobeOwned()) return false;
    const offered = getStoryFlag("dragonRobeGranted");
    const readyRoster = typeof chapterRead === "function" && chapterRead("5") &&
      typeof shinganAllScouted === "function" && shinganAllScouted();
    if (!offered && epilogueZone() !== "safe" && !readyRoster) return false;
    if (typeof document === "undefined") return false;
    if (document.querySelector(".navpop-ov")) return false;              // 別ポップアップが開いている
    if (document.querySelector(".dlg-overlay:not(.hidden)")) return false; // VN再生中
    if (!(typeof window !== "undefined" && window.Dialogue && Dialogue.play)) return false;
    const recipient = state.player;
    setStoryFlag("dragonRobeGranted", true);
    Dialogue.play(_epRobeScript(), { force: true }).then(function () {
      if (state.player !== recipient) return;
      if (!_epRobeOwned()) {
        state.player.outfitsWon = state.player.outfitsWon || [];
        state.player.outfitsWon.push(EP_ROBE_ID);
      }
      epSave();
      if (typeof showInfoPopup === "function") showInfoPopup(_epG("⚔") + " 竜帝の戴冠衣を授かった",
        `<div class="ep-robe-reveal"><img src="images/cast/mimi/mimi_dragonrobe_default.webp" alt="島のみんなから託された竜帝の戴冠衣" onerror="this.remove()"><span>島から、あなたへ。</span></div>` +
        `<div class="mm-row"><span class="mm-ic">${_epG("👗")}</span><div><b>竜帝の戴冠衣</b>` +
          `<small>聖龍の翼と宝玉をまとう、最上位の正装。島じゅうの職人が一枚ずつ持ち寄って仕立てた、決戦の装束。</small></div></div>` +
        `<div class="mm-row"><span class="mm-ic">${_epG("🛍")}</span><div><b>着替えはモールから</b><small>「特別」の棚に並びます。最後の一戦は、この一着で。</small></div></div>` +
        `<div class="mm-note">※ 衣装は立ち絵が変わるだけです。レースの着順・オッズ・配当は変わりません（表示専用）。</div>`,
        typeof onDone === "function" ? () => { if (state.player === recipient) onDone(); } : undefined);
      const reveal = document.querySelector(".ep-robe-reveal");
      if (reveal && reveal.closest(".navpop")) reveal.closest(".navpop").classList.add("ep-robe-popup");
      if (typeof onDone !== "function" && typeof renderHome === "function") renderHome();
    });
    return true;
  } catch (e) { return false; }
}

// メーターを0に押し切った＝最終決戦解放。
function onFinalReady() {
  if (typeof showInfoPopup !== "function") return;
  const missing = SHINGAN_ROSTER.filter(dragon => !shinganScouted(dragon.id));
  let next = "八頭の取材もそろった。ホームから最後の予想紙をつくろう。";
  if (missing.length) {
    const lead = missing.some(dragon => dragon.id === "poro")
      ? "まずはレースの結果で、相棒との出会いを追おう。"
      : "島の経済から編集部の取材便に乗り、竜に会いに行こう。";
    next = "最後の予想紙まで、会っておきたい竜はあと" + missing.length + "頭。" + lead;
  }
  showInfoPopup(_epG("☄") + " 開催への備え",
    `<div class="mm-row"><span class="mm-ic">${_epG("☄")}</span><div><b>本番で、明日をつなぐ</b><small>積み上げた備えを、開催へ持ち込もう。島の経済を支えられるかは、未知の予想と当日の帳簿で確かめる。${next}</small></div></div>`);
}
// 最終バトルレース完走＝終章クリア→ED解放。
function epilogueClear() {
  const e = epData(); if (e.edFlag) return; e.edFlag = true; epSave();
}

// =========================================================================
// ★クリア印の確定（2026-08-01・章デザイン監査 F4）— docs/CHAPTER_STATE_DESIGN.md
// =========================================================================
// 実バグ：正規クリア（神眼レース完走→Ending.play）では poroGourmetRaceUnlocked が
//   どこでも立たず、ED後の特別號から「ポロのグルメレース」へ飛ぶと
//   「まだ開いていません」でホームへ戻されていた（js/poro_gourmet.js の門番）。
//   立てていたのは設定「おまけ」のED再生を完走した時（ui_render.js）の1箇所だけ。
// ★edFlag と gameCleared は重複ではない。指している瞬間が違う：
//     edFlag      … 最終決戦を完走した（＝ED再生の直前）
//     gameCleared … エンディングを最後まで観た
//   解放は後者（ユーザー決裁 2026-08-01）。renderPoroGourmet のロック文言
//   「本編をクリア（エンディングを観る）すると解放されます」と、設定側の実装に揃える。
// 両経路（神眼→ED／設定のおまけ→ED）がこの1関数を呼ぶ＝実装をひとつにする。
function markGameCleared() {
  try {
    if (typeof setStoryFlag !== "function" || typeof getStoryFlag !== "function") return false;
    if (getStoryFlag("gameCleared")) return false;                 // 二度目は何もしない
    setStoryFlag("gameCleared", true);
    // ポロを見つけていればグルメレースも解放（仕様§7・表示専用ミニゲーム）。
    if (typeof poroFound === "function" && poroFound()) {
      setStoryFlag("poroGourmetRaceUnlocked", true);
      if (typeof showInfoPopup === "function") showInfoPopup(_epG("🏃") + " ポロのグルメレース 解放！",
        `<div class="mm-row"><span class="mm-ic">${_epG("🥹")}</span><div><b>クリアおめでとう！</b><small>おまけに「ポロのグルメレース」が遊べるようになりました。設定のおまけ欄から、いつでもどうぞ。</small></div></div>`);
    }
    if (typeof saveGame === "function") saveGame();
    return true;
  } catch (e) { return false; }
}

// 最終決戦（Stage2＝積み上げ紹介の演出レース）：前口上 → 走馬灯ショー（積み上げ紹介）→ 最後のレース＋締め
//   → 終章クリア(edFlag) → 既存エンディング。すべて表示専用＝着順/オッズ/配当は不変（普通のレースを
//   演出で祝祭化するだけ・docs/epilogue_extinction_design.md §6）。読むデータは総資産/ランク/完走/図鑑/
//   スカウト/衣装/ポロ/村＝既存のものを参照するだけ（変更しない）。
function finalShowcaseBeats() {
  const p = state.player || {};
  if (typeof recomputeAssets === "function") { try { recomputeAssets(state); } catch (e) {} }
  const fc = (typeof fmtCoins === "function") ? fmtCoins : function (n) { return String(n); };
  const beats = [];
  beats.push({ ic: "🏦", k: "築いた暮らし", v: fc(p.totalAssets || 0), c: "ゼロから、ここまで立て直してきた。" });
  beats.push({ ic: "🏅", k: "駆け抜けた軌跡", v: "ランク" + (p.rank || 1) + "・" + (p.completedRaces || 0) + "走", c: (p.wins || 0) + "勝。負けても、また立った。" });
  // ★P10ハルウララ原則＝固有名詞で振り返る（既存台帳を読むだけ・数値不変）。
  if ((p.biggestPayout || 0) > 0) beats.push({ ic: "💥", k: "忘れない一撃", v: fc(p.biggestPayout) + " コイン", c: "あの日の払戻。手が、震えた。" });
  const dex = (typeof collectionSeenCount === "function") ? collectionSeenCount() : 0;
  if (dex > 0) beats.push({ ic: "📖", k: "出会った竜たち", v: dex + "頭を図鑑に", c: "どの子にも、ちゃんと物語があった。" });
  const roster = (typeof scoutedRoster === "function") ? scoutedRoster() : [];
  if (roster.length) {
    const shown = roster.slice(0, 3);
    beats.push({ ic: "🐲", k: "心を通わせた竜", v: roster.length + "頭が龍舎に",
      c: shown.map(d => d.name).join("・") + "。島で出会い、仲よくなった。", dragons: shown.map(d => d.id), cutout: true });
  }
  const favorites = typeof DRAGONS === "undefined" ? [] : DRAGONS.filter(d =>
    (p.collection?.[d.id]?.favorite ?? p.village?.favoriteDragonIds?.includes(d.id)) === true);
  if (favorites.length) {
    const shown = favorites.slice(0, 3);
    beats.push({ ic: "⭐", k: "図鑑のお気に入り", v: shown.map(d => d.name).join("・"),
      c: "図鑑を開くと、あの日つけた星印が残っている。", dragons: shown.map(d => d.id), cutout: true });
  }
  const eaten = typeof MEALS === "undefined" ? [] : MEALS.filter(m => p.meals?.eaten?.[m.id]);
  if (eaten.length) beats.push({ ic: "🍜", k: "食事の記録", v: eaten.length + " 品", c: "島で食べた料理が、アルバムに残っている。",
    art: eaten.filter(m => m.photo).slice(0, 3).map(m => m.photo) });
  if (p.islandLife && typeof IslandLifeLoop !== "undefined") {
    const life = IslandLifeLoop.normalize(p.islandLife);
    // Include a first reply even after the short diary has rolled over.
    // A later opinion about the same experience takes precedence.
    const replies = [life.firstLocalStory, life.favorite, ...Object.values(life.conversations), ...life.history]
      .filter(e => e?.experience).sort((a, b) => Number(b.id.slice(7)) - Number(a.id.slice(7)));
    const recent = replies[0];
    const shown = new Set();
    for (const entry of [recent, life.firstLocalStory, life.favorite]) {
      if (!entry?.experience) continue;
      const { id, kind } = entry.experience;
      const key = kind + "/" + id;
      if (shown.has(key)) continue;
      shown.add(key);
      const reply = replies.find(e => e.experience.kind === kind && e.experience.id === id);
      const verdict = { again: kind === "meal" ? "また食べたい" : "また選びたい", different: "今日はしっくりこなかった", unsure: "まだ決められない" }[reply.opinion];
      beats.push({ ic: "💬", k: "アヤに返したひと言", v: reply.experience.name,
        c: "「" + verdict + "」。あのとき、" + (reply.channel === "in_person" ? "会ってそう伝えた。" : "そう返信した。"), art: reply.experience.image });
    }
  }
  const fol = (typeof goalFollowers === "function") ? goalFollowers() : 0;
  if (fol > 0) beats.push({ ic: "💗", k: "見てくれた人", v: fol.toLocaleString() + " 人", c: "無一文のうさぎを、ここまで連れてきてくれた。" });
  const worn = typeof OUTFITS !== "undefined" && typeof currentOutfitId === "function" && OUTFITS.find(o => o.id === currentOutfitId());
  if (worn) beats.push({ ic: "👗", k: "今日の装い", v: worn.name, c: "島の夜明けを、この姿で迎えた。",
    art: typeof outfitImg === "function" ? outfitImg(worn.id, "default") : null, cutout: true });
  if (typeof poroFound === "function" && poroFound()) beats.push({ ic: "🐉", gi: "droplet", k: "相棒と歩いた島", v: "ポロ", c: "島で出会った、わたしの相棒。", art: "images/cast/stand/poro.webp", cutout: true });
  const vlv = p.villageLevel || (p.village && p.village.level) || 1;
  // ★旧称「村レベル」→称号で見せる（LIVING_RANKS）。数字より「どんな暮らしか」が伝わる。
  const _vrk = (typeof LIVING_RANKS !== "undefined") ? LIVING_RANKS[vlv-1] : null;
  beats.push({ ic: "🏘️", k: "灯りを守った島", v: (_vrk ? _vrk.title : ("暮らしLv " + vlv)), c: "この賭場の灯りは、消えなかった。" });
  // 既読・所持の実画像だけを振り返る。ミッション報酬CGは先出ししない。
  const chapterArt = { "築いた暮らし": "3", "駆け抜けた軌跡": "1", "忘れない一撃": "2", "出会った竜たち": "1", "見てくれた人": "4" };
  beats.forEach(function (b) {
    const ch = chapterArt[b.k];
    if (ch && typeof getStoryFlag === "function" && getStoryFlag("_chapter_intro_" + ch)) b.art = "images/story/" + ch + ".webp";
  });
  return beats;
}
// 走馬灯ショー（全画面・自動送り＋タップで先へ）。完了で resolve（→ 締めのVN）。表示専用。
// タイマーはモジュール変数＝外から凍結/掃除できる（神眼カットイン _sgCutinTimer と同流儀）。
let _finShowTimer = null;
function playFinalShowcase() {
  return new Promise(function (resolve) {
    if (!(typeof el === "function" && typeof document !== "undefined")) { resolve(); return; }
    var ex = document.getElementById("fin-show"); if (ex) ex.remove();
    if (_finShowTimer) { clearTimeout(_finShowTimer); _finShowTimer = null; }
    var beats = finalShowcaseBeats();
    beats.push({ ic: "✦", k: "そして、この先へ", v: "灯りは、続いていく", c: "何度でも立ち上がった。その日々が、この島の朝になった。", finale: true });
    var ov = el("div", "fin-show"); ov.id = "fin-show";
    ov.innerHTML = '<img class="fin-island" src="images/story/late/island_new_dawn.webp" alt="夜を越えた島の朝" onerror="this.remove()"><div class="fin-memory"></div><div class="fin-rays"></div><div class="fin-card"></div>' +
      '<div class="fin-dots">' + beats.map(function () { return "<i></i>"; }).join("") + '</div>' +
      '<div class="fin-skip">タップで進む ▶</div>';
    document.body.appendChild(ov);
    var card = ov.querySelector(".fin-card");
    var memory = ov.querySelector(".fin-memory");
    var dots = ov.querySelector(".fin-dots").children;
    var i = -1;
    var closed = false;
    function show(b) {
      memory.replaceChildren();
      memory.className = "fin-memory" + (b.cutout ? " fin-memory--cutout" : "");
      // 冷キャッシュ時は構築時にnull。表示時に再取得し、未完了なら既知の実画像へ落とす。
      if (b.dragons) b.art = b.dragons.map(function (id) { return _ecSpriteURL(id) || "images/dragons/" + id + ".png"; });
      (Array.isArray(b.art) ? b.art : b.art ? [b.art] : []).forEach(function (src) {
        const img = document.createElement("img"); img.src = src; img.alt = "";
        img.onerror = function () { img.remove(); };
        memory.appendChild(img);
      });
      card.className = "fin-card" + (b.finale ? " finale" : "");
      card.replaceChildren();
      for (const field of ["ic", "k", "v", "c"]) {
        const line = document.createElement("div");
        line.className = "fin-" + field;
        // 記号だけは線アイコンの紋に（ic はこのファイルで決めた固定の記号＝外の文字は混ざらない）。値と文は文字のまま。
        if (field === "ic" && typeof gi === "function") line.innerHTML = '<span class="fin-emb">' + (b.gi ? gi(b.gi) : _epG(b.ic)) + '</span>';
        else line.textContent = b[field];
        card.appendChild(line);
      }
      void card.offsetWidth; card.classList.add("in");
      for (var d = 0; d < dots.length; d++) dots[d].className = (d <= i) ? "on" : "";
    }
    function done() {
      if (closed) return; closed = true; ov.onclick = null;
      if (_finShowTimer) { clearTimeout(_finShowTimer); _finShowTimer = null; }
      ov.classList.add("out");
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); resolve(); }, 440);
    }
    function next() {
      if (closed) return;
      i++;
      if (i >= beats.length) { done(); return; }
      show(beats[i]);
      if (_finShowTimer) clearTimeout(_finShowTimer);
      // 読み込み猶予は最大1.4秒。読み込めなくても文章で先へ進める。
      const shown = i, dwell = beats[i].finale ? 4200 : 3600, started = Date.now();
      _finShowTimer = setTimeout(next, dwell + 1400);
      Promise.all(Array.from(memory.querySelectorAll("img")).map(function (img) {
        return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
      })).then(function () {
        if (closed || i !== shown) return;
        if (_finShowTimer) clearTimeout(_finShowTimer);
        _finShowTimer = setTimeout(next, Math.min(dwell, Math.max(0, dwell + 1400 - (Date.now() - started))));
      });
    }
    ov.onclick = function () { next(); };
    try { if (window.Sfx) Sfx.play("legendary"); } catch (e) {}
    next();
  });
}
// 八竜見参カットイン（NARRATIVE_DESIGN §6-4）。スカウト済みロスターの実スプライト
// (images/dragons/<id>.png) を名前つきで整列させる全画面演出。0頭なら即resolve＝fail-closed、
// 1〜7頭でも「盟友見参」で破綻しない可変長。表示専用＝走るレースには一切触れない。
// スプライトの透過版dataURLを取得。生PNGはグレー無地背景つき＝race_canvasのキー抜きキャッシュ
// （_rcDragonSprite: flood-fillで背景透過＋被写体bbox）をそのまま再利用する（二重実装しない）。
// 未ロード中は null（呼び出し側がポーリング）。race_canvas不在でも安全に null。
function _ecSpriteURL(id) {
  try {
    if (typeof _rcDragonSprite !== "function") return null;
    const e = _rcDragonSprite(id);
    if (!e || !e.ok || e.bad) return null;
    const src = e.cv || e.img;
    const b = e.box || { x: 0, y: 0, w: src.width, h: src.height };
    const c = document.createElement("canvas"); c.width = b.w; c.height = b.h;
    c.getContext("2d").drawImage(src, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
    return c.toDataURL();
  } catch (err) { return null; }
}
function playEightDragonsCutin() {
  return new Promise(function (resolve) {
    const roster = (typeof scoutedRoster === "function") ? scoutedRoster().slice(0, 8) : [];
    if (!roster.length || !(typeof el === "function" && typeof document !== "undefined")) { resolve(); return; }
    var ex = document.getElementById("eight-cutin"); if (ex) ex.remove();
    const full = roster.length >= 8;
    var ov = el("div", "eight-cutin"); ov.id = "eight-cutin";
    ov.innerHTML = '<div class="ec-flash"></div>' +
      '<div class="ec-title">' + (full ? "八竜見参" : "盟友見参") + '</div>' +
      '<div class="ec-sub">' + (full ? "ミミが心を通わせた八頭、ゲート前にそろい踏み" : "ミミが心を通わせた竜たちが、ゲート前に並ぶ") + '</div>' +
      '<div class="ec-row">' + roster.map(function (d, i) {
        var c = (typeof dragonColor === "function") ? dragonColor(d) : "#888";
        return '<figure class="ec-d" style="--i:' + i + ';--c:' + c + '">' +
          '<img alt="" style="visibility:hidden">' +
          '<figcaption>' + d.name + '</figcaption></figure>';
      }).join("") + '</div>' +
      '<div class="fin-skip">タップで進む ▶</div>';
    document.body.appendChild(ov);
    // キー抜き済みスプライトを流し込む（ロード待ちはポーリング・間に合わない竜は名前プレートのみ）。
    roster.forEach(function (d) { try { if (typeof _rcDragonSprite === "function") _rcDragonSprite(d.id); } catch (e2) {} });
    var figs = ov.querySelectorAll(".ec-d img");
    var tries = 0;
    var poll = setInterval(function () {
      tries++;
      var pending = 0;
      for (var i = 0; i < figs.length; i++) {
        if (figs[i].dataset.done) continue;
        var u = _ecSpriteURL(roster[i].id);
        if (u) { figs[i].src = u; figs[i].style.visibility = "visible"; figs[i].dataset.done = "1"; }
        else pending++;
      }
      if (!pending || tries > 25) { clearInterval(poll); poll = null; }
    }, 120);
    try { if (window.Sfx) Sfx.play("legendary"); } catch (e2) {}
    var t = setTimeout(done, 1200 + roster.length * 240 + 2400);
    function done() {
      if (t) { clearTimeout(t); t = null; }
      if (poll) { clearInterval(poll); poll = null; }
      ov.classList.add("out");
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); resolve(); }, 440);
    }
    ov.onclick = done;
  });
}
function startFinalBattle() {
  const e = epData();
  if (e.edFlag) { if (window.Ending && Ending.play) Ending.play(); return; }
  // ① 専用BGM：絶滅のファンファーレ。現在のミュート設定を尊重（音オンなら鳴る）。
  //   エンディング側 confirmAudio→playFile(森のくまさん) が stop() するので、ED開始で自動的に切替わる。
  if (window.RaceBgm && RaceBgm.playFile) { try { RaceBgm.playFile("bgm/絶滅のファンファーレ.mp3"); } catch (e2) {} }
  const who = "celestia";   // 第5話到達済み＝正体判明
  const preamble = [
    ["narrator", "夜明け前の聖龍レース場。最後のレースを前に、歓声がふくらんでいく。"],
    [who, "ねえ、ミミ。……ここまで歩いてきた道を、少しだけ振り返ってみない？", "default"],
    ["mimi", "はいっ。……わたしたちが積み上げてきた、ぜんぶを。", "happy"]
  ];
  // ② 最終レース＝立ち絵連発 → 締め。予想は覆らない／それでも全員が沸く。
  // ★脱カーテンコール（NARRATIVE_DESIGN §6-7・D13/D14解消）：顧問はテーマの要約を読まず、
  //   各人が“プレイヤーの実績”をひとつずつ拾う。数字は既存台帳を読むだけ（数値不変）。
  const p2 = state.player || {};
  const fc2 = (typeof fmtCoins === "function") ? fmtCoins : function (n) { return String(n); };
  const roster = (typeof scoutedRoster === "function") ? scoutedRoster() : [];
  const fol = (typeof goalFollowers === "function") ? goalFollowers() : 0;
  const vlv2 = p2.villageLevel || (p2.village && p2.village.level) || 1;
  const broke = p2.brokeCount || 0;
  const closing = [
    ["narrator", "高らかにファンファーレ。最終レース――島じゅうの視線が、ゲートに集まる。"],
    ["makura", "同時視聴" + fol.toLocaleString() + "人！　島の全員が見てるぞ、実況はこのマクラ！　……ミミ、今日はあんたの配信だ。胸張ってけ！"],
    roster.length
      ? ["sake", "ゲート脇を見ろ。お前が口説き落とした" + (roster.length >= 8 ? "八頭" : roster.length + "頭") + "が、そろって首を伸ばしてやがる。……いい面構えになった。竜も、お前もだ。"]
      : ["sake", "ゲートの竜たちを見ろ。今日は全頭、いい面構えだ。……お前が育てた賭場だからな。"],
    (p2.biggestPayout || 0) > 0
      ? ["mizu", "あなたの最高払戻、" + fc2(p2.biggestPayout) + "コイン。……あの日の伝票、額に入れて飾りたいくらいよ、あはん。"]
      : ["mizu", "堅くても細くても、あなたは張り続けた。……市場はね、続けた人を覚えているのよ、あはん。"],
    ["sumika", "ミミ様は、もう「" + ((typeof livingRankOf === "function" && livingRankOf(vlv2)) ? livingRankOf(vlv2).title : "村の顔") + "」です。ミミ様が食べて、住んで、賭けたお金が——ぜんぶ、この灯りになっています。"],
    [who, (broke > 0
      ? "あなたが空っぽから立ち上がった回数、" + broke + "回。ぜんぶ視てたよ。……1着を当てるより、ずっと奇跡だよ。"
      : "あなたは一度も、この島を嫌いにならなかった。……ぜんぶ、視てたよ。"), "default"],
    [who, "……視えてるよ。1着は、動かない。わたしの神眼の、とおりに。", "default"],
    ["narrator", "ゲートが開く。先頭は、セレスティアの読みどおりの一頭。だが――"],
    ["mizu", "見て。単勝はたった1点に潰れても……複勝が、ワイドが、割れて咲いてる。願いの乗った値よ。"],
    ["makura", "2着に伏兵ッ！　3着はなんと万年最下位ァ！　当たり札も、外れ札も、総立ちだァ――！"],
    ["mimi", "……みんな、笑ってる。勝っても、負けても。", "happy"],
    [who, "驚いたな。淘汰を前にして、ここまで“穴”を残す島って、そうないよ。", "default"],
    ["mimi", "わたし、強い竜を当てたわけじゃないです。……ただ、みんなが、いろんな子を好きでいただけ。", "default"],
    [who, "そうだね。価値って、1着の上にだけあるわけじゃないんだよ。──いい賭場。この賭場、壊れなかったね。"],
    ["mimi", "はいっ。……また、見に来てください。", "happy"]
  ];
  const toEnding = function () {
    epilogueClear();
    // ※「終章クリア」告知はエンディング側（confirmAudio→送り出し→ロール）が担うので二重モーダルにしない。
    if (window.Ending && Ending.play) Ending.play();
  };
  const afterShow = function () {
    const playClosing = function () {
      if (window.Dialogue && Dialogue.play) Dialogue.play(closing, { force: true }).then(toEnding);
      else toEnding();
    };
    // 走馬灯のあと、締めVNの前に——集めた竜たちが実スプライトで見参（0頭ならスキップ）。
    if (typeof playEightDragonsCutin === "function") playEightDragonsCutin().then(playClosing);
    else playClosing();
  };
  const runShow = function () {
    if (typeof playFinalShowcase === "function") playFinalShowcase().then(afterShow);
    else afterShow();
  };
  if (window.Dialogue && Dialogue.play) Dialogue.play(preamble, { force: true }).then(runShow);
  else runShow();
}
