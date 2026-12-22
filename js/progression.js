// =============================================================================
// progression.js — 解放台帳（単一の真実）＋解放お祝い通知エンジン（2026-07）
// =============================================================================
// 正本＝docs/GAME_FLOW_REDESIGN.md §1-2。全て表示/ゲート層＝レースの着順・オッズ・
// 配当・FinalPower には一切触れない（[[race-math-immutable]]）。
//
// 設計（リサーチ準拠 docs/RESEARCH_PROGRESSION_UX.md）：
//  - ロック表現は2種だけ：「条件明示ロック」（入口を見せ解放条件を明記）／「？？？ミステリー枠」
//  - 通知3段階：cut-in（新画面の解放のみ・CTA1個）／toast（既存画面への追加）／badge（受動）
//  - ★cut-in は全画面のモーダルではなく「操作を止めない帯」（2026-11-12・_showUnlockBanner）。
//    台帳の tier 名 "cutin" はそのまま（＝行き先つきの大きい知らせ、の意味）。
//  - ★ホーム到着1回につき帯(cut-in)は1件まで。残りは次のホーム到着へ持ち越し。
//  - 通知済み＝storyフラグ `_unlocked_<id>`（setStoryFlag）で1回だけ。
// =============================================================================

// 解放台帳。cond() は毎回評価（保存値に依存しない＝巻き戻り安全）。
// tier: "cutin"＝全画面お祝い＋「今すぐ見る▸」／"toast"＝軽い帯通知のみ。
// notifyFn があれば cut-in の代わりにそれを呼ぶ（例：モール＝サケの衣装ギフトVN）。
const UNLOCKS = [
  { id: "dex", icon: "📖", label: "図鑑", tier: "cutin", go: "collection",
    cond: function () { return (typeof dexUnlocked === "function") && dexUnlocked(); },
    teaser: "はじめて当てると解放",
    notifyTitle: "📖 図鑑が解放！", short: "賭けた竜たちの記録が見られます。", tab: "dragon",
    notifyBody: "予想が当たった！　賭けた竜たちの記録が「図鑑」で見られるようになりました。竜を知ることが、次の予想の武器になります。" },
  { id: "konron", icon: "🏝️", label: "おでかけ", tier: "cutin", go: "konron_map",
    cond: function () { return typeof konronMapUnlocked === "function" && konronMapUnlocked(); },
    teaser: "一着を当てたあと、サケが案内",
    notifyTitle: "🏝️ おでかけが解放！", short: "島のみんなが崑崙島を案内してくれます。", tab: "island",
    notifyBody: "初勝利のお祝いに、島のみんなが崑崙島をあちこち案内してくれることに。食べ歩き・買い物・絶景・推し活——島じゅうが遊び場です。" },
  { id: "mall", icon: "🛍️", label: "モール", tier: "cutin", go: "mall",
    cond: function () { return (typeof mallUnlocked === "function") && mallUnlocked(); },
    teaser: "服が一着買えるだけ稼ぐと解放",
    notifyTitle: "🛍️ モールが解放！", short: "まずは「ブニクロ普段着」を見に行けます。", tab: "island",
    // ★もう最初の一着を買っているなら、この知らせは出さない（2026-11-13）。知らせは1回のホーム到着に1件なので、
    //   物語の知らせに順番をゆずっているあいだに、目標の札から先に買い終えることがある（通しの確認で発覚：
    //   買ったあとのホームで「まずは普段着を見に行けます」が出た）。
    skipIf: function () { try { return typeof outfitOwned === "function" && outfitOwned(OUTFITS.find(function (o) { return o.id === "buniqro"; })); } catch (e) { return false; } },
    notifyBody: "ようやく、ちゃんとしたお店に手が届きました。まずは「ブニクロ普段着」——自分の稼ぎで買う、はじめての一着を。" },
  { id: "lifetree", icon: "🌱", label: "くらしツリー", tier: "cutin", go: "life_tree",
    cond: function () { return (typeof getStoryFlag === "function") && !!getStoryFlag("_chapter_intro_3"); },
    teaser: "第3話を読むと解放",
    notifyTitle: "🌱 くらしツリーが解放！", short: "稼いだコインで、生活を育てられます。", tab: "kurashi",
    notifyBody: "レースで稼いだコインで生活を育てる「くらしツリー」と生活資産が使えるようになりました。負けた夜にも人生が終わらない、本当の準備を。" },

  // ── ※章の「読める」呼び鈴は progressionCheckOnHome 冒頭の nextUnreadChapter → _showStoryCutin が
  //    **既に担っている**（story_<id>フラグ）。同役のch2ready〜ch5readyを一度足して二重に鳴らした
  //    ため撤去（監査で発覚）。既存の呼び鈴は「あとで」で二度と鳴らない＝その救済は
  //    目標の動的ヒント＋「▶ 物語へ」ボタンが担う。

  // ── ★章を読んだ後の「何が開いたか」（ユーザー指摘：ミズに会っても分析予想の案内が無い）。
  //    出会い済みなので固有名を出してよい。
  { id: "analysis", icon: "📊", label: "分析予想", tier: "cutin", go: "race_select",
    cond: function () { return analysisUnlocked(); },
    teaser: "第2話を読むと解放",
    notifyTitle: "📊 ミズの分析予想が解放！", short: "賭け画面の相談役に、ミズが増えました。",
    notifyBody: "賭け画面の相談役に「分析予想」（ミズ）が増えました。オッズの妙味と脚質の読みが手に入ります。レース後の「分析」「次のヒント」タブも解禁。まずは1レース、ミズの目で見てみて。" },
  { id: "dexdeep", icon: "📖", label: "図鑑の深い記録", tier: "cutin", go: "collection",
    cond: function () { return (typeof getStoryFlag === "function") && !!getStoryFlag("metMakura"); },
    teaser: "第4話を読むと解放",
    notifyTitle: "📖 図鑑が深くなった！", short: "竜たちの深い記録が載りました。", tab: "dragon",
    notifyBody: "マクラの推し竜文化に触れて、図鑑に竜たちの深い記録が載るようになりました。推しを決めるなら、まず図鑑から。" },
  { id: "doomview", icon: "🏦", label: "島の経済・新表示", tier: "toast",
    cond: function () { return (typeof getStoryFlag === "function") && !!getStoryFlag("_chapter_intro_5"); },
    notifyBody: "🏦 「暮らし → 島の経済」に新しい表示が増えました。島の行方は、これからの走りに。" },
  // --- toast（既存画面への追加。モーダルは出さない） ---
  // ★M3 余白の尊重：ロケ名と生息竜はスカウト画面が ？？？ で伏せて「行って確かめる」発見にしている
  //   （ui_scout.js）。toast でロケ名まで先に明かすと発見を先食いするので、「新しい行き先が増えた」だけ告知。
  { id: "scoutloc_cliff", icon: "🔭", label: "スカウト新ロケ", tier: "toast",
    cond: function () { return _scoutLocOpen("cliff"); },
    notifyBody: "🔭 竜スカウトに新しい行き先が増えました。どこへ行けるかは、スカウト画面で。" },
  { id: "scoutloc_volcano", icon: "🔭", label: "スカウト新ロケ", tier: "toast",
    cond: function () { return _scoutLocOpen("volcano"); },
    notifyBody: "🔭 竜スカウトにまた新しい行き先が。次はどんな竜がいるか——確かめに行ってみて。" },
  { id: "scoutloc_sky", icon: "🔭", label: "スカウト新ロケ", tier: "toast",
    cond: function () { return _scoutLocOpen("sky"); },
    notifyBody: "🔭 竜スカウトに、最後の行き先がひらきました。その空に何がいるかは、あなたの目で。" },
  { id: "mealtier", icon: "🍽️", label: "上級グルメ", tier: "toast",
    cond: function () { return (typeof mealEndgameOpen === "function") && mealEndgameOpen(); },
    notifyBody: "🍽️ 食事に「上級グルメ」のティアが解放！　島の食の頂点へ。" }
];

function _scoutLocOpen(id) {
  try { return (typeof poroScoutUnlocked === "function") && poroScoutUnlocked() &&
    (typeof scoutLocationUnlocked === "function") && scoutLocationUnlocked(id); } catch (e) { return false; }
}

// ===== 暮らし×物語 結線（正本 docs/KURASHI_STORY_WEAVE.md）=====
// kurashiChapter()＝現在章（既読済み最大章。ED後=6）。暮らし各画面が「いま何話か」で
// 声やお題を変えるための共通ヘルパ（表示のみ・レース数値不変）。
function kurashiChapter() {
  try {
    if (state.player && state.player.epilogue && state.player.epilogue.edFlag) return 6;
    for (let n = 5; n >= 1; n--) if (getStoryFlag("_chapter_intro_" + n)) return n;
  } catch (e) {}
  return 1;
}
// E4（docs/HUNGER_ECONOMY_DESIGN.md §5・GAME_EXPERIENCE_DESIGN 2章）：分析・予想は第2話
// 「ミズの分析」で解禁。1章は“勘レース”＝分析タブ/詳しい分析/相談を伏せ、負けて覚える手触りに。
// 表示ゲートのみ＝レースの着順/オッズ/配当/FinalPower は不変（賭け画面の人気/オッズは常時表示）。
function analysisUnlocked() {
  try { return typeof getStoryFlag === "function" && !!getStoryFlag("_chapter_intro_2"); } catch (e) { return false; }
}
// 暮らし還流台帳：暮らしの行動（育てる/引っ越す/食べる/習う）に物語側が反応する。
// 形は UNLOCKS の toast と同じ（1到着1件・_unlocked_フラグで一度きり・表示のみ）。
// =============================================================================
// 🏅 暮らしレベルの昇格を祝う（2026-08-01・ユーザー指摘）
// =============================================================================
// ★第1話から上がるのに、今まで完全に無音だった（applyLivingLevelUps は runEventHooks を
//   呼ぶだけで、カットインもトーストも出していなかった）。称号（LIVING_RANKS）は
//   「いまどんな暮らしをしているか」を伝える一番の言葉なので、変わった瞬間に見せる。
// ★UNLOCKS の「1回だけ」の仕組みには乗せられない（昇格は10回起きる）ので、
//   最後に祝ったレベルを flags._livingCelebratedLv に数値で持つ。
// ★Lv.1「ドロミズすすりマン」も祝う（ユーザー案）＝開幕でミミが最初の一言を喋った直後に授ける。
//   称号システムがそこで一気に伝わり、しかも「ミミズが食べ物に見える」から始まる笑いになる。
//   なので初期値が Lv1（＝新規プレイ）のときだけは、記録せずに祝う側へ倒す。
// ★既存セーブ対策＝Lv2以上で初回評価に来たら「いまのレベルまで祝い済み」として記録するだけ。
//   これが無いと、Lv6のセーブがホームに戻るたびに Lv2→3→4… と5回祝われる。
function _livingCelebrate() {
  try {
    if (typeof LIVING_RANKS === "undefined") return null;
    const p = state.player || {};
    // ★FTUE保護（2026-08-03 実機指摘「レース前に出るのはおかしい／暮らしへ飛ばれると
    //   チュートリアルの流れが収まらない」）：初出走までは何も出さず、記録も進めない
    //   （＝初レース後の最初のホーム到着で祝う）。ログボのD4解消と同じ作法。
    if ((p.completedRaces || 0) < 1) return null;
    const lv = Math.max(1, p.villageLevel || (p.village && p.village.level) || 1);
    const f = p.flags || {};
    let seen = (typeof f._livingCelebratedLv === "number") ? f._livingCelebratedLv : null;
    if (seen === null) {
      if (lv > 1) { if (typeof setStoryFlag === "function") setStoryFlag("_livingCelebratedLv", lv); return null; }
      seen = 0;                                     // 新規プレイ＝Lv.1 を祝う
    }
    if (lv <= seen) return null;
    if (typeof setStoryFlag === "function") setStoryFlag("_livingCelebratedLv", lv);
    // ★カットインは Lv.1（開幕の授与）だけ（2026-08-01・ユーザー決裁）。
    //   Lv.2以降の昇格は、既にスミカのVN（event_registry.js village_levelup_*）が
    //   称号入りで語る。両方出すと昇格のたびにVN→カットインの二重になる。
    //   ここで記録だけ進めるのは、次の昇格を正しく判定するため。
    if (lv > 1) return null;
    const rk = LIVING_RANKS[lv - 1];
    return rk ? { lv: lv, rk: rk } : null;
  } catch (e) { return null; }
}
// 外から呼ぶ窓口。他のモーダル/VNが出ている間は譲る（1到着1モーダルの作法に合わせる）。
function maybeCelebrateLiving() {
  try {
    if (document.querySelector(".navpop-ov, .dlg-overlay:not(.hidden), .mm-ov, .info-ov, .mv-ov")) return false;
    const up = _livingCelebrate();
    if (!up) return false;
    _showLivingCutin(up.lv, up.rk);
    return true;
  } catch (e) { return false; }
}
// ★実際に出るのは Lv.1（開幕の授与）だけ。Lv.2以降はスミカのVNが称号入りで語る。
//   上限（くらしツリー）の説明は Lv.1 では出ない（第3話前は上限そのものが無いため）。
//   将来 Lv.2以降でも使うことになったら capLine がそのまま効く。
function _showLivingCutin(lv, rk) {
  let capLine = "";
  try {
    const treeOpen = (typeof getStoryFlag === "function") && getStoryFlag("_chapter_intro_3");
    const cap = (typeof livingLevelCap === "function") ? livingLevelCap(state) : 10;
    if (treeOpen && cap <= lv && lv < LIVING_RANKS.length) {
      capLine = `<div class="mm-row"><span class="mm-ic">${gi("trees")}</span><div><b>次の暮らしには、くらしツリー</b>` +
        `<small>ここから上は、的中を重ねるだけでは上がりません。くらしスキルツリーを ${LIVING_NODES_PER_LV} 個進めるごとに、上の暮らしがひとつ開きます。</small></div></div>`;
    }
  } catch (e) {}
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop infopop");
  // ★大項目「いまの暮らし」は撤去（2026-08-03 実機指摘「冗長」）＝本文の行が
  //   🏅・Lv・称号を既に持っているので、見出しは重ねない。
  box.innerHTML =
    `<div class="infopop-body">` +
      `<div class="mm-row"><span class="mm-ic">${giRank()}</span><div><b>Lv.${lv}　${rk.title}</b><small>${rk.note}</small></div></div>` +
      capLine +
    `</div>`;
  const btns = el("div", "navpop-btns");
  const later = el("button", "navpop-x", "あとで"); later.onclick = function () { ov.remove(); };
  const go = el("button", "navpop-go", "暮らしを見る ▸");
  go.onclick = function () { ov.remove(); if (typeof goto === "function") goto("assets"); };
  btns.appendChild(later); btns.appendChild(go); box.appendChild(btns);
  ov.appendChild(box);
  ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
  try { if (window.Sfx) Sfx.play("legendary"); } catch (e) {}
}

const KURASHI_WATCH = [
  { id: "k_tree5", tier: "toast",
    cond: function () { return Object.keys((state.lifeTree && state.lifeTree.unlocked) || {}).length >= 5; },
    notifyBody: "🌱 くらしツリーが5節目。村での暮らしの記録が、少しずつ埋まってきた。日報の文化面が取材したいらしい" },   // ★2026-11-14：第3話でスミカに出会う前に届くので、スミカの名前・台詞を出さない（会話と機構を合わせる）
  { id: "k_tree15", tier: "toast",
    cond: function () { return Object.keys((state.lifeTree && state.lifeTree.unlocked) || {}).length >= 15; },
    // ★2026-11-14：第3話より前に15節目へ届く経路がある（授与だけで数が進む）。出会う前はスミカの名前・台詞を出さない
    get notifyBody() { return (typeof advisorMet === "function" && advisorMet("sumika"))
      ? "🌳 くらしツリーが15節目！　スミカ「ミミ様の生活調査票、空欄がほとんど埋まりました。……少し、嬉しいです」"
      : "🌳 くらしツリーが15節目！　村での暮らしの記録が、ほとんど埋まった"; } },   // ★声表: スミカ=丁寧語・呼称ミミ様（「あんた」は声ブレ）
  { id: "k_tree30", tier: "toast",
    cond: function () { return Object.keys((state.lifeTree && state.lifeTree.unlocked) || {}).length >= 30; },
    notifyBody: "🌳 くらしツリーが30節目！！　枝の先まで灯りがともる。日報いわく「島でいちばん豊かな木」。" },
  // 暮らし向上＝LIFE_TIERS（総資産の生活段位）到達。島の経済の景気ティアと同じ物差し。
  { id: "k_tier2", tier: "toast",
    cond: function () { return typeof LIFE_TIERS !== "undefined" && assetsPeak(state) >= LIFE_TIERS[2].min; },
    notifyBody: "🏠 暮らしが「" + (typeof LIFE_TIERS !== "undefined" ? LIFE_TIERS[2].name : "慎ましい暮らし") + "」に！　聖龍日報・暮らし面「あの新人、屋根のある暮らしへ」。" },
  { id: "k_tier3", tier: "toast",
    cond: function () { return typeof LIFE_TIERS !== "undefined" && LIFE_TIERS[3] && assetsPeak(state) >= LIFE_TIERS[3].min; },
    notifyBody: "🏡 暮らしがまた一段上がりました。日報いわく「崑崙の丘に、竜の見える家」。ご近所さんが増えました。" },
  { id: "k_meals10", tier: "toast",
    cond: function () { return (typeof mealStatsAll === "function") && mealStatsAll().got >= 10; },   // ★BUGFIX: player.meals は {eaten,solved} の2キー固定＝旧式は永遠に偽だった
    notifyBody: "🍽️ 食べ歩き10品目！　グルメ面「みみしんぼ」外伝が載りました。屋台のおやじが照れてます。" },
  { id: "k_meals25", tier: "toast",
    cond: function () { return (typeof mealStatsAll === "function") && mealStatsAll().got >= 25; },   // ★BUGFIX: 同上
    notifyBody: "🍽️ 食べ歩き25品！　グルメ面いわく「この島の味を、彼女はぜんぶ知っている」。" },
  { id: "k_spots8", tier: "toast",
    cond: function () { return Object.keys(((state.player || {}).kurashi || {}).spotsSeen || {}).length >= 8; },
    notifyBody: "📷 島の写真を8か所ぶん見ました。日報の文化面「島を歩く人」欄にミミの名前が載っています。" },
  { id: "k_spots20", tier: "toast",
    cond: function () { return Object.keys(((state.player || {}).kurashi || {}).spotsSeen || {}).length >= 20; },
    notifyBody: "📷 島の写真20か所！　文化面いわく「観光案内より詳しい配信者」。ファンレターも届いています。" },
  { id: "k_skillmax", tier: "toast",
    cond: function () {
      try {
        const as = (state.player && state.player.activeSkills) || {};
        return typeof ACTIVE_SKILLS !== "undefined" && ACTIVE_SKILLS.some(function (s) { return (as[s.id] || 0) >= s.levels.length; });
      } catch (e) { return false; }
    },
    notifyBody: "🎫 習い事をひとつ極めました！　師範が目を細めています。「もう教えることはない……いや、まだあるか」" }
];

// 解放判定（台帳経由の単一入口）。未知idは false。
function unlockOpen(id) {
  const u = UNLOCKS.find(function (x) { return x.id === id; });
  try { return !!(u && u.cond()); } catch (e) { return false; }
}

function _unlockNotified(id) { return (typeof getStoryFlag === "function") && !!getStoryFlag("_unlocked_" + id); }
function _markNotified(id) { if (typeof setStoryFlag === "function") setStoryFlag("_unlocked_" + id, true); if (typeof saveGame === "function") saveGame(); }

// ★ホーム到着ごとに呼ぶ（ホームの順番の列＝ui_home.js homeQueueArrive）。cut-in は1件だけ・toast は1件だけ流す。
// 立ち上がり直後のログボ等と喧嘩しないよう、呼び出し側で「初出走前は呼ばない」こと（FTUE保護）。
// part（2026-11-14）：省略＝これまでどおり帯1件と toast 1件を同時に／"cut"＝帯（新しい話・暮らしの昇格・解放）だけ／
//   "toast"＝toast だけ。ホームの順番の列は "cut" → "toast" の順に別々に呼ぶ＝帯と toast を同時に出さない（選ぶ規則は同じ）。
// 戻り値：何か出したら true（列が「出した → 閉じるのを待つ」に使う）。
function progressionCheckOnHome(part) {
  let shown = false;
  try {
    // 既に何かのモーダル/VN/演出が出ていたら譲る（1到着1件ルール）。
    // ★監査で穴：旧ガードは .navpop-ov だけ＝ホーム到着時にVN（dlg-overlay・スマホ購入等）や
    //   情報ポップ（mm-ov/info-ov）が出ているとcut-inが上に重なった。全部に譲る。
    if (document.querySelector(".navpop-ov, .dlg-overlay:not(.hidden), .mm-ov, .info-ov, .mv-ov, .login-ov, #lt-cutin")) return false;   // ログボ・くらしツリーの授与にも譲る
    // ★第３話までは、新しい場所の知らせは一戦にひとつ（docs/PLAYER_JOURNEY.md）。初戦のあとは、贈り物と紀行だけで十分。
    const _fl = (state.player.flags = state.player.flags || {}), _rc = state.player.completedRaces || 0;
    const _told = typeof chapterRead !== "function" || chapterRead("3");   // 暮らしの話を聞いたか
    const _calm = !_told && (_rc < 2 || _fl._newPlaceRace === _rc);
    const doCut = part !== "toast", doToast = part !== "cut";
    let cutinDone = !doCut;   // toast だけのときは、帯の枠は使い終えたものとして扱う（＝帯は出さない・印も付けない）
    // ★物語の新章＝レース直後にモーダルを出さず、ここ（次のホーム到着）で静かに1件だけ案内する（ユーザー指摘）。
    //   優先度は高め（新しい話は大きな出来事）＝他の解放より先に見せる。1到着1モーダルの枠を消費する。
    if (doCut && typeof nextUnreadChapter === "function") {
      const _ch = nextUnreadChapter();
      if (_ch && !_unlockNotified("story_" + _ch.id)) {
        _markNotified("story_" + _ch.id);
        _showStoryCutin(_ch);
        cutinDone = true; shown = true;
      }
    }
    // 🏅 暮らしレベルの昇格（Lv.2以降）＝ホーム到着で1件。1到着1モーダルの枠を使う。
    if (!cutinDone && _told) {
      const _up = _livingCelebrate();
      if (_up) { _showLivingCutin(_up.lv, _up.rk); cutinDone = true; shown = true; }
    }
    for (const u of UNLOCKS.concat(KURASHI_WATCH)) {
      if (_unlockNotified(u.id)) continue;
      let open = false; try { open = !!u.cond(); } catch (e) {}
      if (!open) continue;
      if (u.skipIf && u.skipIf()) { _markNotified(u.id); continue; }   // もう用が済んでいる知らせは、出さずに済みにする
      if (_calm || (!_told && /^k_(tree|tier|skillmax)/.test(u.id))) continue;
      if (u.tier === "cutin" && !cutinDone) {
        _fl._newPlaceRace = _rc;
        _markNotified(u.id);
        if (!(u.notifyFn && u.notifyFn())) _showUnlockCutin(u);
        cutinDone = true; shown = true;   // 1到着1モーダル。残りは次回へ持ち越し
        if (!doToast) break;              // 帯だけのときは、ここまで（toast は列の次の番で）
      } else if (u.tier === "toast" && doToast) {
        _markNotified(u.id);
        _showUnlockToast(u.notifyBody, u.id);
        shown = true;
        break;   // toastも1到着1件（連発は騒がしい）
      }
    }
  } catch (e) { try { console.warn("progressionCheckOnHome", e); } catch (_) {} }
  return shown;
}

// ─────────────────────────────────────────────────────────────────────────
// 解放の知らせ＝操作を止めない帯（2026-11-12）
// ─────────────────────────────────────────────────────────────────────────
// ★以前は中央の全画面モーダル（.navpop-ov）だった。ホームに着いて0.7秒後に画面を覆うので、
//   「服を買いに行こう」と目標の札やタブへ指を伸ばしたところを塞いでいた
//   （Codex の通し試験 docs/PLAYTEST_REPORT_20261112.md「今の目的の前で閉じる仕事」）。
// ★いまは、ドックのすぐ上に出る小さな帯。画面のほかの場所はそのまま押せる。
//   帯を押す＝行き先へ／×＝閉じる／何もしなければ約8秒で消える。
//   消えたあとも分かるように、行き先のタブに未読の点を1つ残す（そのタブを開くと消える）。
// ★置き場所＝ドック（コメント欄があればその上）のすぐ上。ミミの顔・目標の札・吹き出し・
//   レースへ進むボタン・タブのどれにも重ならない。
// ★タイマーは window._hlTimers に入れない：ホームが描き直されると _hlTimers は全部止められ、
//   帯が消えずに残ってしまうため。代わりに自分で「ホーム以外なら即消す」を見張り、消えたら自分で止まる。
const UNLOCK_BANNER_MS = 8000;
// ★いま出ている帯の中身（2026-11-14）。ホームの順番の列（ui_home.js）は、帯が窓（無心・会話・音量など）に覆われたら
//   帯をいったん畳み、窓が閉じたあとで同じ中身を出し直す＝覆われたまま時間切れで消えない／そのあいだに来たミミの一言が先に出る。
let _ubOpts = null;
function _showUnlockBanner(o) {
  try { document.querySelectorAll(".unlock-banner").forEach(function (x) { x.remove(); }); } catch (e) {}
  _ubOpts = o;
  const t = el("div", "unlock-banner");
  t.setAttribute("role", "status");
  t.innerHTML =
    `<span class="ub-ic">${(typeof mmGi === "function") ? mmGi(o.icon || "🔓") : (o.icon || "🔓")}</span>` +   // 記号は線アイコンへ（goals.js mmGi・対応が無ければそのまま）
    `<span class="ub-tx"><b>${o.title || ""}</b><small>${o.body || ""}</small></span>` +
    `<span class="ub-go">${o.cta || "見る ▸"}</span>` +
    `<button type="button" class="ub-x" aria-label="閉じる">×</button>`;
  let iv = 0, gone = false;
  const close = function () {
    if (gone) return; gone = true;
    clearInterval(iv);
    if (_ubOpts === o) _ubOpts = null;
    t.classList.add("out");
    setTimeout(function () { t.remove(); }, 380);
  };
  t.querySelector(".ub-x").onclick = function (e) { e.stopPropagation(); close(); };
  t.onclick = function () {
    if (gone) return; gone = true; clearInterval(iv); t.remove();
    if (_ubOpts === o) _ubOpts = null;
    try { if (o.go) o.go(); } catch (e) {}
  };
  // ドックのすぐ上へ。測れなければ CSS の既定（下から200px）。
  //   ★出したあとも見張りのたびに測り直す：ホームは画像の読み込みでドックの高さが少し動く
  //   （実測：出した瞬間の位置のままだと、ドックに4pxかぶった）。
  const place = function () {
    try {
      const anchor = document.querySelector(".hl-actionbar") || document.querySelector(".hl-dock");
      if (!anchor) return;
      const top = anchor.getBoundingClientRect().top, base = document.body.getBoundingClientRect().bottom;
      if (top > 0 && base - top > 40) { const v = Math.round(base - top + 8) + "px"; if (t.style.bottom !== v) t.style.bottom = v; }
    } catch (e) {}
  };
  place();
  document.body.appendChild(t);
  const t0 = Date.now();
  iv = setInterval(function () {
    let home = false; try { home = state.ui.screen === "home"; } catch (e) {}
    if (!home) { if (!gone) { gone = true; clearInterval(iv); t.remove(); if (_ubOpts === o) _ubOpts = null; } return; }   // 別の画面へ出たら連れて行かない
    if (!document.body.contains(t)) { clearInterval(iv); return; }
    if (Date.now() - t0 > UNLOCK_BANNER_MS) close(); else place();
  }, 300);
  return t;
}
// いま出ている帯を畳んで、その中身を返す（出ていなければ null）。音は鳴らさない。
function unlockBannerFold() {
  try {
    const b = document.querySelector(".unlock-banner:not(.out)");
    const o = _ubOpts;
    if (!b || !o) return null;
    _ubOpts = null;
    b.remove();                 // 帯の見張りは「自分が外された」を見て止まる
    return o;
  } catch (e) { return null; }
}
// 畳んだ帯を出し直す（新しく8秒・音なし）。出せたら true。
function unlockBannerShow(o) { try { return !!(o && _showUnlockBanner(o)); } catch (e) { return false; } }

// 未読の点（ホームのタブ）。帯を出したときに付け、そのタブを開いたら消す。
//   ★数は出さない・たまらない＝「新しく開いた場所が1つある」だけを伝える（消化を迫る件数バッジではない）。
function unlockTabNew(tab) { try { return !!(tab && typeof getStoryFlag === "function" && getStoryFlag("_newtab_" + tab)); } catch (e) { return false; } }
function unlockTabSeen(tab) { try { if (unlockTabNew(tab)) setStoryFlag("_newtab_" + tab, false); } catch (e) {} }

// 解放（図鑑・おでかけ・モール…）の知らせ。名前は以前のまま（呼び元を変えない）だが、中身は帯。
function _showUnlockCutin(u) {
  try { if (u.tab && typeof setStoryFlag === "function") setStoryFlag("_newtab_" + u.tab, true); } catch (e) {}
  _showUnlockBanner({
    icon: u.icon,
    title: String(u.notifyTitle || "").replace(u.icon, "").trim(),   // 左のアイコンと見出しの絵文字が二重にならないように
    body: u.short || u.notifyBody,
    cta: "見る ▸",
    go: function () { unlockTabSeen(u.tab); if (typeof goto === "function") goto(u.go); }
  });
  try { if (window.Sfx) Sfx.play("legendary"); } catch (e) {}
}

// 物語の新章の知らせ＝同じ帯。章題は伏せる（未読＝顧問未登場・R7）＝固有名を出さない。
//   未読の点はメディアのタブが既に持っている（storyHasUnread）ので、ここでは足さない。
function _showStoryCutin(ch) {
  const _title = (typeof chapterTeaseTitle === "function") ? chapterTeaseTitle(ch) : ("第" + ch.id + "話");
  _showUnlockBanner({
    icon: "🎬",
    title: ch.id === "ED" ? "番組の最終回が届きました" : "新しいエピソード公開",
    body: `『ミミ、爆走中。』${ch.id === "ED" ? "決戦を振り返る" : _title}`,
    cta: "読む ▸",
    go: function () { if (typeof renderStory === "function") renderStory(); }
  });
  // 🎺 新章の当たり音（実ファイル・2026-07-30）。無ければ従来の合成音に落ちる。
  try { if (window.Sfx && Sfx.sting) Sfx.sting("sting-chapter.mp3"); else if (window.Sfx) Sfx.play("unlock"); } catch (e) {}
}

// ホームの中で、知らせた用事に直接移れる。先に別の画面へ出たら一緒に片付ける。
function _unlockVisit(id) {
  if (!id) return;
  if (id.startsWith("scoutloc_")) {
    const place = id.slice("scoutloc_".length);
    if (_scoutLocOpen(place)) return ["竜スカウトに新しい旅先", "場所を見る", () => {
      state.ui.newScoutPlace = place; renderScout();
    }];
  }
  if (id === "doomview") return ["聖龍日報に島の続きを掲載", "経済面へ", () => renderEconomy()];
  if (id === "mealtier") return ["隠し味を当てる料理が登場", "食べ歩きへ", () => renderMeals("shinbo")];
  if (id.startsWith("k_tree")) return ["くらしツリーが" + id.slice(6) + "節目に", "枝を見る", () => renderLifeTree()];
  if (id.startsWith("k_spots")) return ["訪ねた場所が" + id.slice(7) + "か所に", "旅ノートへ", () => renderKonronTravelNote()];
  if (id.startsWith("k_meals")) return ["食べ歩きで" + id.slice(7) + "品を発見", "料理を見る", () => renderMeals()];
  if (id.startsWith("k_tier")) return ["村での暮らしが一段上がった", "暮らしへ", () => renderAssets()];
  if (id === "k_skillmax") return ["習い事をひとつ極めた！", "習い事へ", () => renderActiveSkills()];
}
function _showUnlockToast(text, id) {
  const t = el("div", "unlock-toast");
  const stage = document.querySelector("#app .hl-stage");
  const visit = stage && _unlockVisit(id);
  if (visit) {
    t.classList.add("ut-action");
    const go = el("button", "ut-open");
    const name = el("span"), next = el("b");
    name.textContent = visit[0];next.textContent = visit[1] + " ›";
    go.append(name,next);
    go.onclick = () => {
      if (!t.isConnected || state.ui.screen !== "home") return;
      t.remove();visit[2]();
    };
    const x = el("button", "ut-close", "×");
    x.setAttribute("aria-label","お知らせを閉じる");x.onclick = () => t.remove();
    t.append(go,x); stage.appendChild(t);
    const expire = () => {
      if (!t.isConnected) return;
      if (t.contains(document.activeElement)) { t.onfocusout = () => setTimeout(expire,200); return; }
      t.classList.add("out");setTimeout(() => t.remove(),400);
    };
    setTimeout(expire,5800);
    try { if (window.Sfx) Sfx.play("paho"); } catch (e) {}
    return;
  }
  // ★先頭の絵文字（「🌱 くらしツリーが…」）は線アイコンの紋に（2026-12-06・表示のみ）。本文は文字のまま入れる（外の文字を HTML にしない）。
  const lead = (typeof mmGiLeadSplit === "function") ? mmGiLeadSplit(text) : null;
  if (lead) {
    t.classList.add("ut-has-ic");
    const ic = el("span", "ut-ic", lead.icon);
    const tx = document.createElement("span"); tx.className = "ut-tx"; tx.textContent = lead.rest;
    t.appendChild(ic); t.appendChild(tx);
  } else t.textContent = String(text == null ? "" : text);
  t.onclick = function () { t.remove(); };
  document.body.appendChild(t);
  setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 400); }, 4200);
  try { if (window.Sfx) Sfx.play("paho"); } catch (e) {}
}
