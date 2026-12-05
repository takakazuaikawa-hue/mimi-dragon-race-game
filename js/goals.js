// =========================================================================
// goals.js — ホームの「目標（クエスト）」。ストーリー進行に沿ったクリア要素を
//   ホーム左上に常設し、次に何を目指すかでモチベーションを訴求する。
// =========================================================================
// ★完全に表示専用＝既存 state を読んで達成を判定するだけ。新通貨・報酬・ゲーム進行には一切干渉しない
//   （[[race-math-immutable]]）。達成すると“次の目標”へ自動で進む。判定は毎描画時に評価。
// 段（phase）は物語の章とゆるく対応：序章→市場→暮らし→推し竜→神眼/終章。
// =========================================================================

// 読者数（フォロワー）＝島でやったことの記録だけで増える。ホーム・紀行・SNS・印税（state.js checkDailyLogin）が読む。
//   式：800 ＋ 完走×15 ＋ 単勝×40 ＋ 書いて増えた読者（kikoFans＝日々の記事 +40／殿堂入り +250／連載 150+50×回）。
//   ★2026-11-12 ユーザー決裁で「名声×2」を外した。名声には (ランク−1)×8000 と最高配当が入っていて、
//     0勝のままランク2になった瞬間に 860人→16,875人へ跳び、毎日の印税（読者×0.5〜2.5）も一緒に跳んでいた。
//     紀行の仕様は「やったことが記録される→読者が増える→お金になる」＝走った・当てた・書いた、だけを数える。
//   ★ここに名声や総資産を足し戻さない（足すと、また“何もしていないのに増える”数字になる）。
function goalFollowers() {
  try {
    var p = state.player;
    return 800 + (p.completedRaces || 0) * 15 + (p.wins || 0) * 40 + (p.kikoFans || 0);
  } catch (e) { return 0; }
}
function _gFlag(name) {
  try {
    if (typeof getStoryFlag === "function" && getStoryFlag(name)) return true;
    return !!(state.player && state.player.flags && state.player.flags[name]);
  } catch (e) { return false; }
}
function _gOutfitCount() {
  try {
    var p = state.player;
    var b = (p.outfitsBought || []).length, w = (p.outfitsWon || []).length;
    return b + w + 1;   // +1：初期の無料衣装（ブニクロ）は常に所持
  } catch (e) { return 0; }
}
// ★第2話ゲート（data_assets.js chapterAvailable "2"）と同じものを見るヘルパー。
//   ここを別の指標で代用すると、目標と実際の解放条件がまた食い違う（今回の不具合の原因）。
function _gBuniqro() {
  try {
    return (typeof outfitOwned === "function") && (typeof OUTFITS !== "undefined")
      && !!outfitOwned(OUTFITS.find(function (o) { return o.id === "buniqro"; }));
  } catch (e) { return false; }
}
// 第2話のヒント＝**残っている条件だけ**を出す。全部済んでいれば読みに行く先を指す。
function _gCh2Hint() {
  try {
    var read1 = (typeof chapterRead === "function") ? chapterRead("1") : true;
    var races = (state.player && state.player.completedRaces) || 0;
    var need = [];
    if (!read1) need.push("📖 第1話を読む");
    if (races < 3) need.push("🏁 あと" + (3 - races) + "戦 走る");
    if (!_gBuniqro()) need.push("🛍️ モールで『ブニクロ普段着』を買う");
    return need.length ? ("あと：" + need.join(" ／ ")) : "条件はそろった！ 📖物語で第2話を読もう。";
  } catch (e) { return "第1話・3戦・モールで普段着を買うと第2話へ。"; }
}
// ★第3〜5話のヒントも同じ型で動的化（_gCh2Hint と同じ作法）。
//   ゲート（data_assets.js chapterAvailable "3"/"4"/"5"）が見ている値だけを読む：
//     3 = chapterRead("2") && wins>=1 ／ 4 = chapterRead("3") && chapterFourEntryMet()
//     5 = chapterRead("4") && (到達最高1億 または 島と竜の取材)
//   ★総資産は **到達最高（assetsPeak）** を読む。現在値（totalAssets）で「あと◯」を出すと、
//     負けて資産が減ったときに“遠のいた”と嘘をつく（解放は一度届けば戻らない）。
function _gRead(chId) {
  try { return (typeof chapterRead === "function") ? !!chapterRead(chId) : _gFlag("_chapter_intro_" + chId); }
  catch (e) { return false; }
}
function _gPeak() {
  try { return (typeof assetsPeak === "function") ? assetsPeak(state) : ((state.player && state.player.assetsPeak) || 0); }
  catch (e) { return 0; }
}
function _gAmt(n) { try { return (typeof fmtCoins === "function") ? fmtCoins(n) : String(n); } catch (e) { return String(n); } }
function _gOpenChapter(id) {
  if (typeof chapterAvailable === "function" && chapterAvailable(id) && typeof renderStoryChapter === "function") renderStoryChapter(id);
  else if (typeof renderStory === "function") renderStory();
}
// 残っている条件だけを並べる共通の言い方（そろったら読みに行く先を指す）。
function _gChHint(chId, need, reward) {
  if (need.length) return "あと：" + need.join(" ／ ") + (reward ? "　→ " + reward : "");
  return "条件はそろった！ 📖物語で第" + chId + "話を読もう。";
}
function chapterRaceHint(previous) {
  if (!_gRead(previous) || raceSinceChapter(previous)) return "";
  return "第" + previous + "話のあとにレースをあと1戦完走する（勝敗不問）";
}
// 条件はそろったが、まだ島で予兆に出会っていない＝行き先を言葉で指す（数字で待たせない）
function chapterOmenHint(chId) {
  try {
    if (typeof chapterAvailable !== "function" || !chapterAvailable(chId, true) || chapterAvailable(chId)) return "";
    return (typeof storyOmenHint === "function" && storyOmenHint(chId)) || "島のどこかに、次の話の気配がある。おでかけで探してみよう。";
  } catch (e) { return ""; }
}
function _gCh3Hint() {
  try {
    const omen3 = chapterOmenHint("3"); if (omen3) return omen3;
    var need = [];
    if (!_gRead("2")) need.push("📖 第2話を読む");
    if (((state.player && state.player.wins) || 0) < 1) need.push("🏆 はじめての勝利（単勝で1着）");
    const race = chapterRaceHint("2");
    if (race) need.push(race);
    return _gChHint("3", need, "🌱くらしツリー・生活資産");
  } catch (e) { return "第2話を読み、はじめて単勝を当てると第3話へ。"; }
}
function _gCh4Hint() {
  try {
    const omen4 = chapterOmenHint("4"); if (omen4) return omen4;
    if (!_gRead("3")) return "まず第3話を読む。";
    if (chapterAvailable("4")) return _gChHint("4", [], "");
    const race = chapterRaceHint("3");
    if (chapterFourEntryMet()) return _gChHint("4", race ? [race] : [], "");
    return (race ? race + "。あわせて、" : "") + chapterFourLifeStatus().requirements.map(item => item.label).join("か、") +
      "。到達最高資産100万でも読める（あと" + _gAmt(storyUnlockAt("4") - _gPeak()) + "）。";
  } catch (e) { return chapterUnlockHint("4"); }
}
// ★☄️（セレスティアの記号）は出さない＝未登場ゲート。文面に固有名も入れない（伏字と同じ内容で足りる）。
function _gCh5Hint() {
  try {
    const omen5 = chapterOmenHint("5"); if (omen5) return omen5;
    if (!_gRead("4")) return "まず第4話を読む。";
    if (chapterAvailable("5")) return _gChHint("5", [], "");
    const race = chapterRaceHint("4");
    if (chapterFiveEntryMet()) return _gChHint("5", race ? [race] : [], "");
    const raceNote = race ? race + "。あわせて、" : "";
    if (!makuraPostReviewed()) return raceNote + (_gFlag("phoneBought") ? "自分で選んだ写真と言葉を投稿し、届いた反応を第4話でマクラと読もう。前に出した投稿も使えます。" : "マクラに配信用スマホの相談をしよう。手持ちが足りないときは、マクラが立て替えてくれます。");
    const field = chapterFiveFieldStatus();
    const missing = field.requirements.filter(item => !item.done).map(item =>
      item.id === "findings" ? "現地で確かめた発見 あと" + (item.target - item.count) + "件" : item.label);
    return raceNote + missing.join(" ／ ") + "。到達最高資産1億でも読める（あと" + _gAmt(storyUnlockAt("5") - _gPeak()) + "）。";
  } catch (e) { return chapterUnlockHint("5"); }
}
function _gScouted() {
  try { return Object.values(state.player.collection || {}).filter(function (e) { return e && e.scouted; }).length; }
  catch (e) { return 0; }
}
function _gDexTotal() { try { return (typeof DRAGONS !== "undefined") ? DRAGONS.filter(function (d) { return d.id !== "poro"; }).length : 8; } catch (e) { return 8; } }
function _gLifeStage() { try { return (state.assets && state.assets.unlockedLifeStages) || 0; } catch (e) { return 0; } }
function _gLifeNodes() { try { return Object.keys((state.lifeTree && state.lifeTree.unlocked) || {}).filter(function (k) { return state.lifeTree.unlocked[k]; }).length; } catch (e) { return 0; } }

// ★ネタバレ門番 ─────────────────────────────────────────────
//   目標は「まだ出会っていない相手」の名前まで先に見せてしまう（新規セーブでも全段が読める）ため、
//   物語側（ui_story.js の ■■■■■■）と足並みを揃えて、未登場キャラの固有名・章題だけを伏せる。
//   ・顧問（サケ/ミズ/スミカ/マクラ/セレスティア）＝ data_assets.js の advisorMet() が唯一の述語。
//   ・ポロ＝ poro.js の poroFound() が唯一の門番（命名オチを潰さないため名前も「泣き虫」も出さない）。
//   ・伏せるのは正体だけ。条件（総資産◯◯・第N話を読む・2勝）は残す＝進む先はわかる（予告はOK）。
//   ・fail-closed：関数が未定義／例外なら「まだ出会っていない」側に倒す（ネタバレは不可逆・伏字は無害）。
function _gAdvisorMet(castKey) {
  try { return (typeof advisorMet === "function") ? !!advisorMet(castKey) : false; } catch (e) { return false; }
}
function _gPoroFound() {
  try { return (typeof poroFound === "function") ? !!poroFound() : false; } catch (e) { return false; }
}
// この目標の中身を伏せるか＝依存する相手（cast＝顧問キー／hides:"poro"）にまだ出会っていない。
// ★判定は goalDone ではなく advisorMet/poroFound で行う（達成フラグと“出会い”は別物のため）。
function goalMasked(g) {
  try {
    if (!g) return false;
    if (g.cast && !_gAdvisorMet(g.cast)) return true;
    if (g.hides === "poro" && !_gPoroFound()) return true;
  } catch (e) { return true; }   // 例外時も伏せる側へ
  return false;
}
// 表示用タイトル／ヒント（★UI側は g.title / g.hint を直読みせず必ずこの2つを通すこと）。
function goalTitleSafe(g) {
  if (!g) return "";
  return goalMasked(g) ? (g.maskTitle || g.title || "") : (g.title || "");
}
function goalHintSafe(g) {
  if (!g) return "";
  // hint は関数でもよい＝「いま残っている条件だけ」を出す動的ヒントに使う（第2話など）。
  var h = goalMasked(g) ? (g.maskHint || g.hint) : g.hint;
  if (typeof h === "function") { try { h = h(); } catch (e) { h = ""; } }
  return h || "";
}
// 表示用アイコン。★記号もネタバレになりうる（☄️＝STORY_CAST.celestia.symbol）ので、
//   maskIcon を持つ目標は未登場のあいだ無害な記号へ差し替える（castSymbolSafe と同じ考え方）。
function goalIconSafe(g) {
  if (!g) return "";
  return goalMasked(g) ? (g.maskIcon || g.icon || "") : (g.icon || "");
}

// 段メタ（物語進行）。
var GOAL_PHASES = [
  { id: 1, label: "序章 ― 生き延びる" },
  { id: 2, label: "第2話 ― オッズと市場" },
  { id: 3, label: "第3話 ― 暮らしを立てる" },
  { id: 4, label: "第4話 ― 配信者になる" },
  { id: 5, label: "終章 ― 島を守る" }
];

// 目標一覧。done(s) は達成判定（state を読むだけ）。★順番＝挑戦順＝解放の道筋（docs/PROGRESSION_DESIGN.md）。
//   各目標の hint に「達成条件（両フラグ）」を明示し、達成で機能が解放される（解放ゲートは目標と同条件）。
var GOALS = [
  { id: "readCh1", phase: 1, icon: "📖", title: "第一話から、島の物語を始める", hint: "レース場の入口で、ミミの最初の出会いを読む。", goLabel: "▶ 第一話へ", go: function () { _gOpenChapter("1"); }, done: function () { return _gRead("1"); } },
  // ── 序章：生き延びる（静かホーム） ──
  { id: "firstRace",  phase: 1, icon: "🏁", title: "はじめてのレースに出走する", hint: "まずは1戦、走ってみよう。",                 done: function (s) { return (s.player.completedRaces || 0) >= 1; } },
  { id: "firstHit",   phase: 1, icon: "🎯", title: "はじめて的中する",           hint: "1点でも当てると 🐲竜の図鑑 が開く。",     done: function () { return _gFlag("everHit"); } },
  { id: "firstWin",   phase: 1, icon: "🏆", title: "はじめての勝利をあげる",     hint: "単勝で1着を当てる。",                       done: function (s) { return (s.player.wins || 0) >= 1; } },
  { id: "firstMeal",  phase: 1, icon: "🍙", title: "屋台のごはんにありつく",     hint: "屋台で1品たべると達成。おなかが減ったら、おでかけ先の屋台へ。", goLabel: "▶ ごはんへ", go: function () { if (typeof renderMeals === "function") renderMeals(); },
    done: function () { return typeof mealEatenCount === "function" && mealEatenCount() >= 1; } },
  // ★序章に「初めて自分の服を買う」の段を新設（ユーザー指摘：第2話の一番の関門なのに階段に段が無く、
  //   何をすれば進むのか分からなかった）。判定は第2話ゲート（data_assets.js chapterAvailable "2"）と同一。
  { id: "firstOutfit", phase: 1, icon: "🛍️", title: "はじめて自分の服を買う",
    hint: "🛍️モールで『ブニクロ普段着』を買う。これが第2話のカギ。",
    goLabel: "▶ モールへ", goIf: function () { return (typeof mallUnlocked !== "function") || mallUnlocked(); },
    // ★モールの入口ではなく、目当ての一着の試着室まで運ぶ（2026-11-12）。モールに入ってから
    //   「新作・特別な服・ショップ・試着室…」の中を探させていた（Codex の通し試験：最初の一着への近道が無い）。
    go: function () {
      try { state.ui.mallSel = "buniqro"; state.ui._mallFocusFit = true; } catch (e) {}
      if (typeof renderMall === "function") renderMall();
    },
    done: function () { return _gBuniqro(); } },

  // ── 第二話：オッズと市場 ── 🛍️モール買い物が開く ──
  // cast: 未登場のあいだ固有名を伏せる（maskTitle/maskHint に切替）。条件＝総資産・第N話はそのまま残す。
  // ★ヒントは**実際のゲートと一致**させる（旧文は「服を買う」を書いておらず、モールを"結果"と誤読させた）。
  //   残っている条件だけを動的に出す＝いま何をすればいいかが一目で分かる。
  { id: "readCh2",    phase: 2, icon: "📊", title: "ミズの分析を学ぶ（第2話）", hint: _gCh2Hint, cast: "mizu", maskTitle: "？？？に会う（第2話）", goLabel: "▶ 物語へ", go: function () { _gOpenChapter("2"); },
    directIf: function () { return (typeof chapterAvailable === "function") && chapterAvailable("2"); },
    done: function () { return _gFlag("_chapter_intro_2"); } },
  { id: "changeFit",  phase: 2, icon: "👗", title: "衣装を着替えてみる",         hint: "モールで服を手に入れて着替える。",         done: function () { return _gOutfitCount() >= 2; } },
  { id: "wideHit",    phase: 2, icon: "✨", title: "ワイド／複勝を当てる",       hint: "単勝の外に“妙味”を見つける。",             done: function () { return _gFlag("firstWideHit"); } },
  { id: "rankUp",     phase: 2, icon: "🏅", title: "ランクを上げる",             hint: "出走と勝利でランク2へ。",                   done: function (s) { return (s.player.rank || 1) >= 2; } },

  // ── 第三話：暮らしを立てる ── 🌱くらしツリー・生活資産／2勝で🐲龍舎・竜スカウト ──
  { id: "readCh3",    phase: 3, icon: "🏠", title: "スミカと総資産（第3話）",   hint: _gCh3Hint, cast: "sumika", maskTitle: "？？？と総資産（第3話）", goLabel: "▶ 物語へ", go: function () { _gOpenChapter("3"); },
    directIf: function () { return (typeof chapterAvailable === "function") && chapterAvailable("3"); },
    done: function () { return _gFlag("_chapter_intro_3"); } },
  // hides:"poro" ＝ 発見前は名前「ポロ」を出さない（命名オチを潰さないため。発見条件の2勝は仕様どおり不変）。
  { id: "buddy",      phase: 3, icon: "🐲", title: "相棒を見つける（2勝）",     hint: "2勝するとポロと出会い、🐲龍舎・竜スカウトが開く。", hides: "poro", maskHint: "2勝すると相棒と出会い、🐲龍舎・竜スカウトが開く。", done: function (s) { return (s.player.wins || 0) >= 2; } },
  { id: "lifeTree",   phase: 3, icon: "🌱", title: "くらしツリーを育てはじめる", hint: "レースで稼いだコインで生活を解放する。",         done: function () { return _gFlag("_chapter_intro_3") && _gLifeNodes() >= 1; } },   // ★ツリーが開く（第3話）より前に、授与された節だけで達成にならないように（2026-11-13）
  { id: "oneRoom",    phase: 3, icon: "🛏️", title: "ワンルームへ引っ越す",       hint: "🌳暮らしで、コインを払って引っ越す。",     done: function () { return (typeof roomLevel === "function") && roomLevel() >= 1; } },   // ★実際に引っ越したかで判定（引っ越しはコイン制）

  // ── 第四話：配信者になる ── 📱スマホ購入でホーム放送化・SNS解禁 ──
  { id: "meetMakura", phase: 4, icon: "📣", title: "マクラに会う（第4話）",     hint: _gCh4Hint, cast: "makura", maskTitle: "？？？に会う（第4話）", goLabel: "▶ 第4話へ", go: function () {
      if (_gRead("3") && !chapterAvailable("4") && typeof renderChapterThreeJourney === "function") renderChapterThreeJourney();
      else _gOpenChapter("4");
    },
    directIf: function () { return (typeof chapterAvailable === "function") && (chapterAvailable("4") || (_gRead("3") && typeof renderChapterThreeJourney === "function")); },
    done: function () { return _gFlag("metMakura"); } },
  { id: "buyPhone",   phase: 4, icon: "📱", title: "スマホを手に入れ、島のことを届ける", hint: "マクラに相談する。3,000コイン、足りなければマクラが負担。島の写真や言葉をSNSへ。", cast: "makura", maskHint: "第4話の出会いから、配信とSNSが開く。", done: function () { return _gFlag("phoneBought"); } },
  { id: "fol10k",     phase: 4, icon: "💗", title: "フォロワーを1万人にする",   hint: "紀行を書くと読者が増える。連載と日々の記事を重ねる。",               done: function () { return goalFollowers() >= 10000; } },
  { id: "dexHalf",    phase: 4, icon: "📖", title: "図鑑を半分まで埋める",       hint: "出会った竜を記録していく。",               done: function () { var seen = (typeof collectionSeenCount === "function") ? collectionSeenCount() : 0; return seen >= Math.ceil(_gDexTotal() / 2); } },

  // ── 終章：島を守る ── 全開放（スカウト全ロケ・買い物全品・暮らし全枝・上級グルメ） ──
  // セレスティアは伏線段階（celestiaStrangerSeen）でも本名・☄️・「神眼」を出さない（解禁は第5話＝advisorMet）。
  { id: "meetCelestia", phase: 5, icon: "🌌", title: "セレスティアの神眼（第5話）", hint: _gCh5Hint, cast: "celestia", maskTitle: "？？？（第5話）", maskHint: _gCh5Hint, goLabel: "▶ 第5話へ", go: function () {
      if (_gRead("4") && !chapterAvailable("5") && typeof renderChapterFourJourney === "function") renderChapterFourJourney();
      else _gOpenChapter("5");
    },
    directIf: function () { return (typeof chapterAvailable === "function") && chapterAvailable("5"); },
    done: function () { return _gRead("5"); } },
  { id: "scout3",     phase: 5, icon: "🌋", title: "新たな地で竜を3頭スカウトする", hint: "終章で、竜に会える新しい行き先がいくつも開く。", done: function () { return _gScouted() >= 3; } },
  // ☄️はセレスティアの記号（data_assets.js の STORY_CAST.celestia.symbol）＝未登場のあいだは出さない（R3）。文面に固有名は無いので伏せるのはアイコンだけ。
  { id: "protect",    phase: 5, icon: "☄️", title: "賭場を壊さず、島を守りきる", hint: "終章をクリアしてエンディングへ。",         cast: "celestia", maskIcon: "🏝️", done: function () { try { return !!(state.player.epilogue && state.player.epilogue.edFlag); } catch (e) { return false; } } },
  // ★id は fol100k のまま（祝いの文や保存データが id で引くため）。中身は「3万人」＝記録ベースの読者数で届く数字（2026-11-12）。
  //   連載を最後まで書いて届く数なので、終章の途中で案内がここで止まらないよう「島を守りきる」の後ろに置く。
  { id: "fol100k",    phase: 5, icon: "💗", title: "フォロワーを3万人にする",    hint: "島いちばんの予想家へ。",                   done: function () { return goalFollowers() >= 30000; } }
];

function goalDone(g) { try { return !!g.done(state); } catch (e) { return false; } }
function goalsStats() {
  var done = 0;
  for (var i = 0; i < GOALS.length; i++) if (goalDone(GOALS[i])) done++;
  return { done: done, total: GOALS.length };
}
// 次に挑む目標（先頭の未達成）。全達成なら null。
function nextGoal() {
  // 読める本編を、任意の的中・収集・SNSノルマより先に案内する。
  var storyGoals = { "1": "readCh1", "2": "readCh2", "3": "readCh3", "4": "meetMakura", "5": "meetCelestia" };
  var byId = function (id) { return GOALS.find(function (g) { return g.id === id; }); };
  if (typeof chapterAvailable === "function") {
    for (var chapter of ["1", "2", "3", "4", "5"]) {
      if (!_gRead(chapter) && chapterAvailable(chapter)) return byId(storyGoals[chapter]);
    }
  }
  // ★最初の服が「いま買える」あいだは、それを先に出す（2026-11-13）。
  //   目標は 的中→単勝で勝利→屋台のごはん→服 の順に並んでいるので、5戦めごろに服の値段へ届いても、
  //   札はまだ「はじめて的中する」などを指していた。財布は賭けと食事で減っていくので、買える時期は短い。
  //   逃すと結局は「破産→無心」経由になる（服の値段を 1,500 にした意味が薄れる）。
  //   ★出し分けだけ。目標の達成条件・順番・報酬には触れない。買えなくなったら元の順に戻る。
  try {
    var fo = null;
    for (var k = 0; k < GOALS.length; k++) if (GOALS[k].id === "firstOutfit") { fo = GOALS[k]; break; }
    if (!_gRead("2") && fo && !goalDone(fo) && (typeof mallUnlocked !== "function" || mallUnlocked())
        && typeof buniqroPrice === "function" && ((state.player && state.player.coins) || 0) >= buniqroPrice()) return fo;
  } catch (e) {}
  if (!_gFlag("gameCleared")) {
    if (((state.player && state.player.completedRaces) || 0) < 1) return byId("firstRace");
    for (var nextChapter of ["2", "3", "4", "5"]) {
      if (_gRead(nextChapter)) continue;
      if (nextChapter === "3" && ((state.player && state.player.wins) || 0) < 1) return byId("firstWin");
      return byId(storyGoals[nextChapter]);
    }
    return byId("protect");
  }
  for (var i = 0; i < GOALS.length; i++) if (!goalDone(GOALS[i])) return GOALS[i];
  return null;
}

// 結果を閉じる前にできる、本編の次の行動。レースだけが残る場合は従来の出走表へ。
function resultStoryAction() {
  const chapter = nextUnreadChapter();
  if (chapter && ["1", "2", "3", "4", "5"].includes(chapter.id)) {
    return { label: "第" + chapter.id + "話の出会いへ", go: () => renderStoryChapter(chapter.id) };
  }
  const goal = nextGoal();
  if (goal?.id === "firstOutfit") return { label: "モールで普段着を試す", go: goal.go };
  if (_gRead("3") && !_gRead("4") && !chapterFourEntryMet()) {
    return { label: "島で、暮らしを見つけに行く", go: renderChapterThreeJourney };
  }
  if (_gRead("4") && !_gRead("5") && !chapterFiveEntryMet()) {
    return { label: makuraPostReviewed() ? "島で、次の手掛かりを探す" : "マクラと、島の便りを届ける", go: renderChapterFourJourney };
  }
  return null;
}
// ★門番つきの表示関数も公開（ホーム／目標一覧の両方が同じ伏字ルールを使うため）。
if (typeof window !== "undefined") {
  window.GOALS = GOALS; window.nextGoal = nextGoal; window.goalsStats = goalsStats;
  window.goalMasked = goalMasked; window.goalTitleSafe = goalTitleSafe; window.goalHintSafe = goalHintSafe;
  window.goalIconSafe = goalIconSafe;
}
