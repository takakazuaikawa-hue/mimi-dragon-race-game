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
    var need = [];
    if (!read1) need.push("📖 第1話を読む");
    if (!_gBuniqro()) need.push("🛍️ モールで『ブニクロ普段着』を買う");
    else if (chapterTwoRacesLeft() > 0) need.push("🏁 新しい服で、レースに出る（あと" + chapterTwoRacesLeft() + "戦・勝敗は自由）");
    return need.length ? need.join(" ／ ") : "条件はそろった！ 📖物語で第2話を読もう。";
  } catch (e) { return "モールで普段着を買って、レースに出ると第2話へ。"; }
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
  if (need.length) return need.join(" ／ ") + (reward ? "　→ " + reward : "");
  return "条件はそろった！ 📖物語で第" + chId + "話を読もう。";
}
function chapterRaceHint(previous) {
  if (!_gRead(previous) || raceSinceChapter(previous)) return "";
  return "レースを見に行く（あと" + chapterGapLeft(previous) + "戦・勝敗は自由）";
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
    if (_gRead("2") && !chapterThreeLifeMet()) {
      if (typeof mealEatenCount === "function" && mealEatenCount() < 1) need.push("🍙 島でごはんを食べる");
      if (!islandWalked()) need.push("🏝️ 島の地図から、行きたい場所を歩く");
    }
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

// ── 記号→線アイコン（2026-12-06・docs/CHEAP_DESIGN_AUDIT_20261206.md）──
//   目標・次の一手・解放の札・暮らし・島の経済で、データに入っている絵文字の記号を、
//   js/ui_icons.js の線アイコンに置き換えて描く（データの記号はそのまま＝文章の中では今までどおり使える）。
//   対応の無い記号は、そのまま文字で返す（壊すより出す）。
var MM_GI_OF = {
  "💪": "zap", "🍳": "meal", "🍵": "leaf", "🎮": "gamepad", "🗼": "tower", "⛶": "expand",
  "📖": "book", "🏁": "flag", "🎯": "target", "🏆": "trophy", "🍙": "meal", "🍽": "meal", "🍚": "meal",
  "🍜": "soup", "🍢": "food", "🛍": "bag", "📊": "chart", "👗": "shirt", "✨": "sparkles", "🏠": "home",
  "🏡": "home", "🏘": "users", "🐲": "dragon", "🐉": "dragon", "🌱": "sprout", "🛏": "bed", "📣": "megaphone",
  "📱": "phone", "💗": "heart", "💖": "heart", "❤": "heart", "🌌": "star", "🌋": "mountain", "☄": "hourglass",
  "🏝": "compass", "🙏": "hand", "🌳": "trees", "🗺": "map", "📸": "camera", "📷": "camera", "🏦": "landmark",
  "🌙": "moon", "✍": "notebook", "🔭": "search", "🔍": "search", "🎫": "ticket", "🏗": "landmark", "🛋": "home",
  "💸": "coin", "💰": "coin", "🚚": "package", "🏯": "crown", "👑": "crown", "💛": "heart", "🎰": "zap",
  "🤝": "users", "🖼": "palette", "🎤": "megaphone", "📦": "package", "🛒": "cart", "🔒": "lock", "🔓": "unlock",
  "💬": "comment", "🎓": "award", "❓": "help", "❔": "help", "💡": "lightbulb", "🎬": "film", "🌅": "sunrise",
  "⚔": "swords", "🎉": "party", "📋": "notebook", "🔥": "flame", "👁": "eye", "🎁": "gift", "⚙": "settings",
  "🚗": "compass", "🍶": "flag", "💧": "droplet", "🌴": "sun", "🏕": "tent", "🏪": "store", "🏙": "landmark",
  "🌆": "sunset", "🌃": "moon", "🏟": "flag", "⛲": "droplet", "🏭": "settings", "✅": "check", "🔁": "refresh",
  "🍴": "meal", "🥢": "meal", "👃": "wind", "🐾": "paw", "🔊": "volume", "🔇": "mute", "🪙": "@coin", "🏅": "@rank",
  // 第2段（2026-12-06）：ui_icons.js に増えた図像の分
  "⚠": "alert", "🛠": "settings", "🌸": "leaf", "🈵": "meal", "🎵": "music", "🎶": "music", "❄": "snow", "🧪": "potion",
  "🚪": "door", "🚶": "walk", "☁": "cloud", "⛅": "cloudsun", "🌤": "cloudsun", "🪶": "feather", "🎟": "ticket",
  "🍖": "food", "🚫": "close", "📝": "notebook", "🔔": "bell", "🆕": "bell", "🏃": "race", "💎": "gem", "⭐": "star", "🌟": "star", "📈": "chart"
};
function mmGi(e, cls) {
  if (!e) return "";
  var k = String(e).replace(/️/g, "");
  var n = MM_GI_OF[k];
  if (!n || typeof gi !== "function") return e;
  if (n === "@coin") return (typeof giCoin === "function") ? giCoin(cls) : e;
  if (n === "@rank") return (typeof giRank === "function") ? giRank(cls) : e;
  return gi(n, cls) || e;
}
// 上の線アイコンの見た目（大きさ・色・紋の丸）。style.css には書かない（同時作業の衝突を避ける）＝ここで一度だけ差し込む。
// 範囲：ホーム（配信）・目標・次の一手・解放の帯・島の経済／島づくり・暮らし・くらしツリー・食事。
(function () {
  try {
    if (typeof document === "undefined" || document.getElementById("gi-home-meta")) return;
    var st = document.createElement("style"); st.id = "gi-home-meta";
    st.textContent = '/* ホーム（配信） */ .hl-money-coin .gi-goldcoin{width:1.3em;height:1.3em} .hl-hunger .gi{width:1.15em;height:1.15em;color:#ffc08a} .hl-hunger.low .gi{color:#ff8a8a} .hl-vol{display:inline-flex;align-items:center;justify-content:center} .hl-vol .gi{width:17px;height:17px;vertical-align:0} .hl-dd button{display:flex;align-items:center;gap:9px} .hl-dd button .gi,.hl-dd-glyph{width:16px;height:16px;flex:none;opacity:.8;text-align:center;line-height:16px;vertical-align:0} .hl-float-v,.hl-float-fol{display:inline-flex;align-items:center;gap:3px} .hl-float-v .gi{width:1.1em;height:1.1em;color:rgba(255,255,255,.85);vertical-align:0} .hl-float-fol .gi{width:1.05em;height:1.05em;color:#ff9ab8;fill:currentColor;vertical-align:0} .hl-goal-t .gi{width:1.15em;height:1.15em;margin-right:1px;color:#ffd877} .hl-goal--broke .hl-goal-t .gi{color:#ffb0a0}.hl-goal--phone .hl-goal-t .gi{color:#9fd0ec}.hl-goal--ep .hl-goal-t .gi{color:#d8b6ff} .hl-storytip-tx b .gi{color:#ffd877} .hl-cminput{display:flex;align-items:center;gap:7px} .hl-cminput .gi{opacity:.75;width:15px;height:15px;vertical-align:0} .hl-giftbtn{display:inline-flex;align-items:center;justify-content:center;color:#ffd38a} .hl-giftbtn .gi{width:20px;height:20px;vertical-align:0} .hl-likebtn .gi{width:19px;height:19px;color:#ff4f7d;fill:currentColor;vertical-align:0;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))} .hl-race .gi{width:1.15em;height:1.15em;margin-right:7px;vertical-align:-.2em} .hl-heart .gi{width:1em;height:1em;vertical-align:0;fill:currentColor;stroke:rgba(0,0,0,.2);stroke-width:1;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))} .hl-heart .gi-sparkles{fill:none;stroke:currentColor;stroke-width:1.9} .hl-prof-title .gi-rankbadge{width:1.15em;height:1.15em;margin-right:2px;vertical-align:-.25em} .hl-prof-streak .gi{color:#ff9a4a} .tik-tab .ic .gi{width:24px;height:24px;vertical-align:0} .mm-ic .gi{width:18px;height:18px;vertical-align:-3px;color:#ffd877} .navpop-t .gi{width:1.05em;height:1.05em;color:#ffd877;vertical-align:-.15em} /* 目標 */ .gi-h2,.goals-h2{display:flex;align-items:center;gap:10px} .gi-h2-seal,.goals-h2-seal{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;flex:none;border-radius:50%;color:#ffd877;background:radial-gradient(circle at 35% 30%,rgba(255,216,119,.28),rgba(255,216,119,.05));border:1px solid rgba(255,216,119,.45)} .gi-h2-seal .gi,.goals-h2-seal .gi{width:19px;height:19px;vertical-align:0} .goal-seal{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;flex:none;border-radius:50%;font-size:15px;color:#c9d1dc;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16)} .goal-ic.goal-seal{width:30px;font-size:15px} .goal-seal .gi{width:16px;height:16px;vertical-align:0} .goal-seal--done{color:#7bdca0;background:rgba(87,200,140,.15);border-color:rgba(123,220,160,.55)} .goal-seal--next{color:#ffd966;background:rgba(255,217,102,.13);border-color:#ffd966;box-shadow:0 0 10px -3px rgba(255,217,102,.6)} .goals-next h3{display:flex;align-items:center;gap:10px} .goals-sec{display:flex;align-items:center} .goals-sec-n{margin-left:auto;display:inline-flex;align-items:center;gap:3px;font-size:11px;font-weight:800;color:#aeb8c4;font-variant-numeric:tabular-nums} .goals-sec-n.all{color:#7bdca0} .goals-sec-n .gi{width:13px;height:13px} .goals-donebox{margin:6px 0 4px;border-radius:12px;border:1px solid rgba(123,220,160,.22);background:rgba(87,200,140,.05)} .goals-donebox>summary{list-style:none;display:flex;align-items:center;gap:10px;padding:7px 12px 7px 10px;cursor:pointer;font-size:12.5px;font-weight:700;color:#bfeacd} .goals-donebox>summary::-webkit-details-marker{display:none} .goals-donebox>summary b{color:#7bdca0;margin:0 2px} .goals-donebox>summary .goal-seal{width:24px;height:24px} .goals-donebox>summary .goal-seal .gi{width:13px;height:13px} .goals-donebox-c{margin-left:auto;display:inline-flex;opacity:.7;transition:transform .2s} .goals-donebox[open] .goals-donebox-c{transform:rotate(90deg)} .goals-list--done{padding:0 8px 8px;margin:0} .goal-st{display:inline-flex;align-items:center;gap:3px} .goal-tx small .gi,.goals-next .as-hint2 .gi{width:1.1em;height:1.1em;vertical-align:-.2em;color:#ffd877} /* 次の一手・解放の帯 */ .nx-chip .nx-ic{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;flex:none;border-radius:50%;color:#ffd98a;background:rgba(255,217,138,.1);border:1px solid rgba(255,217,138,.35)} .nx-chip .nx-ic .gi{width:18px;height:18px;vertical-align:0} .nx-chip .nx-go{display:inline-flex}.nx-chip .nx-go .gi{width:16px;height:16px} .unlock-banner .ub-ic .gi{width:26px;height:26px;color:#ffd877;vertical-align:0} /* 島の経済・島づくり */ .eco-emblem{display:inline-flex;align-items:center;justify-content:center;width:52px;height:52px;flex:none;border-radius:14px;font-size:16px;color:#ffd877;background:linear-gradient(160deg,rgba(255,216,119,.22),rgba(255,216,119,.04));border:1px solid rgba(255,216,119,.4)} .eco-emblem .gi{width:28px;height:28px;vertical-align:0} .eco-hero-next .gi{color:#ffd877} .eco-tile-ic{display:inline-flex;color:#ffd877}.eco-tile-ic .gi{width:20px;height:20px} .eco-memo-who .gi{width:1.2em;height:1.2em} .eco-scene-ic,.eco-scene-di{display:inline-flex;color:#ffd877} .eco-prep-t .gi{width:1.2em;height:1.2em;vertical-align:-.25em} .eco-prep-row .pk .gi{width:13px;height:13px;color:#7bdca0} .eco-prep-row .pic{display:inline-flex;color:#f0c67a}.eco-prep-row .pic .gi{width:15px;height:15px} .ep-hud-ttl .gi{width:1.15em;height:1.15em;vertical-align:-.2em} .ep-hud-note .gi{width:1.05em;height:1.05em;vertical-align:-.18em;margin-right:1px} .isl-entry-ic{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;flex:none;border-radius:11px;font-size:16px;color:#ffd877;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14)} .isl-entry-ic .gi{width:21px;height:21px;vertical-align:0} .isl-entry--zones{flex-wrap:wrap}.isl-entry--zones>.isl-entry-tx{flex:1 1 0;min-width:0} .eco-zones{flex-basis:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-top:9px} .eco-zone{--zc:#888;display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:6px;row-gap:3px;align-items:center;padding:6px 7px;border-radius:9px;border-left:3px solid var(--zc);background:linear-gradient(90deg,color-mix(in srgb,var(--zc) 22%,transparent),rgba(255,255,255,.03))} .eco-zone-ic{grid-row:1/3;display:inline-flex;color:var(--zc)}.eco-zone-ic .gi{width:18px;height:18px} .eco-zone-nm{font-size:11px;font-weight:800;line-height:1.1;color:#eef2f6} .eco-zone-lv{display:flex;gap:2px} .eco-zone-lv i{width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.18)} .eco-zone-lv i.on{background:var(--zc);box-shadow:0 0 4px var(--zc)} .eco-zones.locked .eco-zone{opacity:.5;filter:saturate(.45)} /* 暮らし */ .as-entry-ic,.lr-todo-ic,.lr-move-ic{display:inline-flex;align-items:center;justify-content:center;color:#a8711a} .as-entry-ic .gi{width:22px;height:22px}.lr-todo-ic .gi,.lr-move-ic .gi{width:21px;height:21px} .as-entry-badge .gi,.as-entry-s .gi{width:1.05em;height:1.05em;vertical-align:-.18em} .lrank-h .gi-rankbadge{vertical-align:-.25em} .lrank-gain .gi{color:#b07818;vertical-align:-.2em} .lrank-goals i .gi{width:1em;height:1em;margin-right:2px;color:#b07818} .as-break-rescue .gi{color:#d0607e;vertical-align:-.2em} .lr-room-lbl .gi{vertical-align:-.2em} .shihan-crest i .gi{width:20px;height:20px;vertical-align:0} .askill-ic{color:#ffd877}.askill-ic .gi{width:24px;height:24px} .askill-shihan .gi,.askill-field .gi,.askill-effect .gi,.askill-eqbanner .gi,.askill-go .gi,.askill-equip .gi{width:1.1em;height:1.1em;vertical-align:-.2em} .as-item-ic{display:inline-flex;color:#ffd877}.as-item-ic .gi{width:22px;height:22px} .as-item-tag .gi{width:13px;height:13px;vertical-align:-2px} /* くらしツリー */ .lt-emb{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;flex:none;border-radius:50%;color:var(--bc);background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--bc) 32%,transparent),color-mix(in srgb,var(--bc) 8%,transparent));border:1.5px solid color-mix(in srgb,var(--bc) 70%,transparent)} .lt-emb .gi{width:17px;height:17px;vertical-align:0} .lt-tab .lt-tab-ic.lt-emb{font-size:inherit;line-height:1;margin-bottom:3px} .lt-tab.on .lt-emb{color:#1a1206;background:var(--bc);border-color:var(--bc);box-shadow:0 0 10px -2px var(--bc)} .lt-tab-meter{width:72%;height:3px;margin-top:4px;border-radius:2px;overflow:hidden;background:rgba(255,255,255,.1)} .lt-tab-meter i{display:block;height:100%;background:var(--bc)} .lt-emb--s{width:20px;height:20px;margin:0 3px 0 1px;vertical-align:-5px;border-width:1px}.lt-emb--s .gi{width:12px;height:12px} .lt-emb--l{width:40px;height:40px}.lt-emb--l .gi{width:22px;height:22px} .lt-branch-head{--bc:#e6b24a;display:flex;align-items:center;gap:10px;margin:0 0 10px;padding:8px 10px;border-radius:12px;border-left:3px solid var(--bc);background:linear-gradient(90deg,color-mix(in srgb,var(--bc) 16%,transparent),transparent)} .lt-bh-tx b{display:block;font-size:14px;color:var(--bc)} .lt-bh-tx small{font-size:11px;color:#aab4bf} .lt-node-dot .lt-node-no{font-size:12.5px;font-weight:900;font-variant-numeric:tabular-nums;color:#c9d1dc} .lt-node.unlocked .lt-node-no{color:#140f05} .lt-node.ready .lt-node-no{color:#ffd877} .lt-node.prereq:not(.is-far1):not(.is-far2):not(.is-far3){opacity:1} .lt-node.prereq:not(.is-far1):not(.is-far2):not(.is-far3)>.lt-node-rail,.lt-node.prereq:not(.is-far1):not(.is-far2):not(.is-far3) .lt-node-title,.lt-node.prereq:not(.is-far1):not(.is-far2):not(.is-far3) .lt-node-desc,.lt-node.prereq:not(.is-far1):not(.is-far2):not(.is-far3) .lt-hint,.lt-node.prereq:not(.is-far1):not(.is-far2):not(.is-far3)>.lt-node-right{opacity:.5} .lt-gate{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px;margin:0 0 5px;padding:3px 9px 3px 7px;border-radius:999px;font-size:10.5px;line-height:1.5;color:#e9dcc0;background:rgba(0,0,0,.3);border:1px dashed rgba(255,255,255,.24)} .lt-node.has-gate{opacity:1!important}.lt-node.has-gate>.lt-node-rail,.lt-node.has-gate .lt-node-title,.lt-node.has-gate .lt-node-desc,.lt-node.has-gate .lt-hint,.lt-node.has-gate>.lt-node-right{opacity:.5}.lt-gate>span{display:contents}.lt-gate>.gi{width:12px;height:12px;color:#ffd877;vertical-align:0} .lt-gate b{color:#ffd877} .lt-req{display:inline-flex;align-items:center;gap:3px;padding:0 6px;border-radius:999px;font-weight:700;color:#fff;background:color-mix(in srgb,var(--bc) 28%,transparent)} .lt-req .gi{width:11px;height:11px;color:var(--bc);vertical-align:0} .lt-node-cost.done .gi{width:18px;height:18px} .lt-hint .gi{width:1.05em;height:1.05em;vertical-align:-.18em} .lt-more{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin:2px 0 6px;padding:9px;border-radius:12px;font-size:12px;cursor:pointer;color:#c9d1dc;background:rgba(255,255,255,.04);border:1px dashed color-mix(in srgb,var(--bc) 55%,transparent);position:relative;z-index:1} .lt-more b{color:var(--bc)} .lt-more .gi{width:15px;height:15px} .lt-respec-note .gi{color:#ffd877;vertical-align:-.2em} .sh-ck{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:4px;vertical-align:-3px;color:#7bdca0;border:1.5px solid rgba(255,255,255,.35)} .sh-row.ok .sh-ck{border-color:#7bdca0;background:rgba(123,220,160,.15)} .sh-ck .gi{width:12px;height:12px} .sh-t .gi{color:#ffd877;vertical-align:-.2em} /* 食事 */ .meal-tab-ic .gi{width:22px;height:22px;vertical-align:0} .meal-tab-p .gi{width:12px;height:12px;color:#7bdca0;vertical-align:-1px;margin-right:1px} .meal-sec-ic{display:inline-flex;color:#ffd877}.meal-sec-ic .gi{width:22px;height:22px} .meal-sec-tx small .gi,.meal-eat-hint .gi,.meal-again-t .gi,.meal-buy .gi,.meal-note .gi,.meal-more summary .gi,.meal-found .gi{width:1.1em;height:1.1em;vertical-align:-.2em} .mm-row .mm-ic .meal-sil{font-size:16px;vertical-align:-.45em}.meal-card-ic--q{color:rgba(255,255,255,.4)}.meal-card-ic--q .gi{width:34px;height:34px} .meal-pop-ic--q{color:rgba(255,255,255,.5)}.meal-pop-ic--q .gi{width:52px;height:52px} .meal-card-price .gi-goldcoin{width:1.1em;height:1.1em} ';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
})();
// 目標の記号を線アイコンで（ネタバレ除けを通す＝goalIconSafe と同じ記号を元にする）
function goalIconSvg(g, cls) { return mmGi(goalIconSafe(g), cls); }
// 文の先頭の記号（「🌱 ○○に授かる」など）だけを線アイコンに。後ろの文はそのまま。
function mmGiLead(s, cls) {
  s = String(s || "");
  var m = s.match(/^(\S+?)️?\s+/);
  if (!m) return s;
  var k = m[1].replace(/️/g, "");
  if (!MM_GI_OF[k]) return s;
  return mmGi(k, cls) + " " + s.slice(m[0].length);
}
// 文の先頭の記号を切り分ける（知らせの帯・トースト用）。対応のある記号なら { icon: SVG, rest: 残りの文（文字のまま） }、無ければ null。
//   ★rest は HTML にしないで textContent で入れること（呼ぶ側の約束）。
function mmGiLeadSplit(s, cls) {
  s = String(s == null ? "" : s);
  var m = s.match(/^(\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDC00-\uDFFF]|[☀-➿⬀-⯿])️?\s*/);
  if (!m || !MM_GI_OF[m[1]]) return null;
  var ic = mmGi(m[1], cls);
  if (!ic || ic === m[1]) return null;
  return { icon: ic, rest: s.slice(m[0].length) };
}
// ゲームが書いた案内文（目標のヒントなど）の中の記号を、すべて線アイコンに。★外から来た文字（名前・投稿）には使わない。
function mmGiText(s, cls) {
  return String(s || "").replace(/(\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDC00-\uDFFF]|[☀-➿])️?/g, function (all, e) {
    return MM_GI_OF[e] ? mmGi(e, cls) : all;
  });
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
  { id: "firstWin",   phase: 1, icon: "🏆", title: "単勝で、はじめての一着を当てる",     hint: "単勝で1着を当てる。",                       done: function (s) { return (s.player.wins || 0) >= 1; } },
  { id: "firstMeal",  phase: 1, icon: "🍙", title: "はじめての食事",     hint: "おなかが減ったら、家か屋台で1品食べよう。", goLabel: "▶ ごはんへ", go: function () { if (typeof renderMeals === "function") renderMeals(); },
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
  { id: "readCh2",    phase: 2, icon: "📊", title: "ミズの分析を学ぶ（第2話）", hint: _gCh2Hint, cast: "mizu", maskTitle: "夜市での出会い（第2話）", goLabel: "▶ 物語へ", go: function () { _gOpenChapter("2"); },
    directIf: function () { return (typeof chapterAvailable === "function") && chapterAvailable("2"); },
    done: function () { return _gFlag("_chapter_intro_2"); } },
  { id: "changeFit",  phase: 2, icon: "👗", title: "衣装を着替えてみる",         hint: "モールで服を手に入れて着替える。",         done: function () { return _gOutfitCount() >= 2; } },
  { id: "wideHit",    phase: 2, icon: "✨", title: "ワイド／複勝を当てる",       hint: "単勝の外に“妙味”を見つける。",             done: function () { return _gFlag("firstWideHit"); } },
  { id: "rankUp",     phase: 2, icon: "🏅", title: "ランクを上げる",             hint: "出走と勝利でランク2へ。",                   done: function (s) { return (s.player.rank || 1) >= 2; } },

  // ── 第三話：暮らしを立てる ── 🌱くらしツリー・生活資産／2勝で🐲龍舎・竜スカウト ──
  { id: "readCh3",    phase: 3, icon: "🏠", title: "スミカと総資産（第3話）",   hint: _gCh3Hint, cast: "sumika", maskTitle: "行政窓口の人に会う（第3話）", goLabel: "▶ 物語へ", go: function () { _gOpenChapter("3"); },
    directIf: function () { return (typeof chapterAvailable === "function") && chapterAvailable("3"); },
    done: function () { return _gFlag("_chapter_intro_3"); } },
  // hides:"poro" ＝ 発見前は名前「ポロ」を出さない（命名オチを潰さないため。発見条件の2勝は仕様どおり不変）。
  { id: "buddy",      phase: 3, icon: "🐲", title: "相棒を見つける（2勝）",     hint: "第2話のあと、単勝2勝でポロと出会い、🐲龍舎・竜スカウトが開く。", hides: "poro", maskHint: "第2話のあと、単勝2勝で相棒と出会い、🐲龍舎・竜スカウトが開く。", done: function (s) { return (s.player.wins || 0) >= 2; } },
  { id: "lifeTree",   phase: 3, icon: "🌱", title: "くらしツリーを育てはじめる", hint: "レースで稼いだコインで生活を解放する。",         done: function () { return _gFlag("_chapter_intro_3") && _gLifeNodes() >= 1; } },   // ★ツリーが開く（第3話）より前に、授与された節だけで達成にならないように（2026-11-13）
  { id: "oneRoom",    phase: 3, icon: "🛏️", title: "ワンルームへ引っ越す",       hint: "🌳暮らしで、コインを払って引っ越す。",     done: function () { return (typeof roomLevel === "function") && roomLevel() >= 1; } },   // ★実際に引っ越したかで判定（引っ越しはコイン制）

  // ── 第四話：配信者になる ── 📱スマホ購入でホーム放送化・SNS解禁 ──
  { id: "meetMakura", phase: 4, icon: "📣", title: "マクラに会う（第4話）",     hint: _gCh4Hint, cast: "makura", maskTitle: "配信席を訪ねる（第4話）", goLabel: "▶ 第4話へ", go: function () {
      if (_gRead("3") && !chapterAvailable("4") && typeof renderChapterThreeJourney === "function") renderChapterThreeJourney();
      else _gOpenChapter("4");
    },
    directIf: function () { return (typeof chapterAvailable === "function") && (chapterAvailable("4") || (_gRead("3") && typeof renderChapterThreeJourney === "function")); },
    done: function () { return _gFlag("metMakura"); } },
  { id: "buyPhone",   phase: 4, icon: "📱", title: "スマホを手に入れ、島のことを届ける", hint: "マクラに相談する。3,000コイン、足りなければマクラが負担。島の写真や言葉をSNSへ。", cast: "makura", maskHint: "第4話の出会いから、配信とSNSが開く。", done: function () { return _gFlag("phoneBought"); } },
  { id: "fol10k",     phase: 4, icon: "💗", title: "紀行の読者を1万人にする",   hint: "紀行を書くと読者が増える。連載と日々の記事を重ねる。",               done: function () { return goalFollowers() >= 10000; } },
  { id: "dexHalf",    phase: 4, icon: "📖", title: "図鑑を半分まで埋める",       hint: "出会った竜を記録していく。",               done: function () { var seen = (typeof collectionSeenCount === "function") ? collectionSeenCount() : 0; return seen >= Math.ceil(_gDexTotal() / 2); } },

  // ── 終章：島を守る ── 全開放（スカウト全ロケ・買い物全品・暮らし全枝・上級グルメ） ──
  // セレスティアは伏線段階（celestiaStrangerSeen）でも本名・☄️・「神眼」を出さない（解禁は第5話＝advisorMet）。
  { id: "meetCelestia", phase: 5, icon: "🌌", title: "セレスティアの神眼（第5話）", hint: _gCh5Hint, cast: "celestia", maskTitle: "崖の上の出会い（第5話）", maskHint: _gCh5Hint, goLabel: "▶ 第5話へ", go: function () {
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
  { id: "fol100k",    phase: 5, icon: "💗", title: "紀行の読者を3万人にする",    hint: "島いちばんの予想家へ。",                   done: function () { return goalFollowers() >= 30000; } }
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

// 窓口の表示と実際の行き先を一緒に返す。章が読めるかは常に chapterAvailable で判定する。
// 予兆は背景写真を見てその場所へ移動する。ボタンだけで到着の印を付けない。
function chapterDestination() {
  if (typeof chapterAvailable !== "function") return null;
  const id = ["1", "2", "3", "4", "5"].find(n => !_gRead(n));
  if (!id) return null;
  const p = state.player;
  const route = (type, label, home, go) => ({ id, type, label, home, go });
  if (chapterAvailable(id)) {
    const title = { "1": "レース場の門へ", "2": "夜市で出走表を拾う", "3": "窓口に入る", "4": "配信席をのぞく", "5": "観客席に向かう" };
    return route("story", "第" + id + "話の出会いへ", "第" + id + "話　" + title[id], () => _gOpenChapter(id));
  }
  if (chapterAvailable(id, true) && typeof storyOmenSpot === "function") {
    const spot = storyOmenSpot(id);
    const place = spot && typeof KONRON_SPOTS !== "undefined" && KONRON_SPOTS[spot];
    if (place) return route("place", place.name + "へ行く", "第" + id + "話　" + place.name + "へ", () => {
      if (typeof kmGotoSpot === "function" && kmGotoSpot(spot)) return;
      if (typeof renderKonronMap === "function") renderKonronMap();
    });
  }
  // ★話と話のあいだの一歩（docs/PLAYER_JOURNEY.md）。島での暮らしを、一つずつ自分でやってみる。
  const step = (label, home, say, go) => ({ id, type: "step", label, home, say, go });
  if (id === "2" && p.completedRaces > 0 && p.flags?.kikoIntroSeen && !p.kikoEarned && typeof kikoSerialDone === "function" && !kikoSerialDone("s01"))
    return step("第１回の原稿を開く", "紀行の第１回を書く", "わたしの書いたもの、ほんとに読んでくれる人、いるんでしょうか……。", kikoOpenDraft);
  if (id === "2" && !_gBuniqro() && typeof buniqroPrice === "function" && p.coins >= buniqroPrice() && (typeof mallUnlocked !== "function" || mallUnlocked())) {
    const fit = GOALS.find(g => g.id === "firstOutfit");
    if (fit?.go && (!fit.goIf || fit.goIf())) return route("fit", "モールで普段着を見る", "初めての普段着を選ぶ", fit.go);
  }
  if (id==="2" && typeof kikoNextOutfit==="function" && kikoNextOutfit()) {
    const show=()=>{
      const next=kikoNextOutfit();
      if (next)showLoginBonus(kikoPayday(),next);
      else if(typeof renderKiko==="function")renderKiko();
    };
    return route("income","紀行の売上で普段着へ","売上を見て、普段着へ",show);
  }
  if (id === "4" && !chapterFourEntryMet() && typeof renderChapterThreeJourney === "function")
    return route("detour", "スミカの地図を開く", "スミカの地図", renderChapterThreeJourney);
  if (id === "5" && !chapterFiveEntryMet() && typeof renderChapterFourJourney === "function") {
    const posted = makuraPostReviewed();
    const count = typeof chapterFiveFieldStatus === "function" ? chapterFiveFieldStatus(p).findings : 0;
    const hasPosts = p.flags?.phoneBought && typeof myPosts === "function" && myPosts().some(validMakuraPost);
    const title = !posted ? hasPosts ? "返事を読む" : "マクラの配信席" :
      count < 2 ? "島の発見 " + count + "/2" : "一戦を手帖へ";
    return route("detour", posted ? count < 2 ? "次の取材先を探す" : "レースの記録を残す" : "マクラの配信席へ", title, renderChapterFourJourney);
  }
  if (typeof playerBroke === "function" && playerBroke()) return route("wallet", "村のみんなを頼る", "村のみんなを頼る", () => renderHome());
  if (typeof hungryNeedsMeal === "function" && hungryNeedsMeal()) return route("meal", "ごはんを食べる", "次のレースの前に食事", () => renderMeals());
  if ((id === "2" || id === "3") && typeof konronMapUnlocked === "function" && konronMapUnlocked() && !islandWalked())
    return step("島の地図を開く", "島の地図で、行き先を選ぶ", "写真の中の屋台、あれ、ほんとにこの島にあるんですか！？", () => renderKonronMap());
  if (id === "3" && typeof mealEatenCount === "function" && mealEatenCount() < 1)
    return step("ごはんを選ぶ", "島で、はじめてのごはん", "いい匂いがします。……お腹、鳴ってません。鳴ってませんよ？", () => renderMeals());
  const single = id === "3" && !(p.wins > 0);
  let purpose = "次のレースを選ぶ";
  if (single) purpose = "単勝で一着を当てたい";
  else if (id === "2") {
    if (!p.completedRaces) purpose = "初めての出走表";
    else if (!_gBuniqro()) {
      const price = typeof buniqroPrice === "function" ? buniqroPrice() : 1500;
      purpose = p.coins >= price ? "普段着のお金が貯まった" : "普段着まであと" + _gAmt(price - p.coins) + "コイン";
    } else purpose = "新しい服で、もう一戦";
  } else if (id === "3") {
    const left = typeof chapterGapLeft === "function" ? chapterGapLeft("2") : 0;
    purpose = left >= 4 ? "ミズの予想と見比べる" : left === 3 && !_gFlag("firstWideHit") ? "二頭を選ぶワイドを試す" :
      left === 2 ? "気になる竜を、もう一度追う" : "自分の丸を信じて、一戦";
  }
  else if (id === "4") purpose = chapterGapLeft("3") > 1 ? "暮らしの足しに、もう一戦" : "一戦のあと、スタンドの上段へ";
  else if (id === "5") purpose = chapterGapLeft("4") > 1 ? "島の話を胸に、もう一戦" : "一戦のあと、キビシス崖線へ";
  return route("race", single ? "単勝の出走表へ" : "次の出走表へ", purpose, () => renderRaceSelect());
}

// 結果を閉じる前にできる、本編の次の行動。レースだけが残る場合は従来の出走表へ。
function resultStoryAction() {
  const chapter = nextUnreadChapter();
  if (chapter && ["1", "2", "3", "4", "5"].includes(chapter.id)) {
    return { label: "第" + chapter.id + "話の出会いへ", go: () => renderStoryChapter(chapter.id) };
  }
  const path = chapterDestination();
  if (path?.type === "income" && !state.player.flags?.sakeGiftWaiting)return path;
  if (path?.type === "step" && !state.player.flags?.sakeGiftWaiting) return path;
  if (path?.type === "place") return { ...path, label:"第" + path.id + "話へ　" + path.label };
  const goal = nextGoal();
  if (goal?.id === "firstOutfit") return { label: "モールで普段着を見る", go: goal.go };
  if (_gRead("3") && !_gRead("4") && !chapterFourEntryMet()) {
    return { label: "島で、暮らしを見つけに行く", go: renderChapterThreeJourney };
  }
  if (_gRead("4") && !_gRead("5") && !chapterFiveEntryMet()) {
    return { label: path?.label || "マクラの配信席へ", go: renderChapterFourJourney };
  }
  return null;
}
// ★門番つきの表示関数も公開（ホーム／目標一覧の両方が同じ伏字ルールを使うため）。
if (typeof window !== "undefined") {
  window.GOALS = GOALS; window.nextGoal = nextGoal; window.goalsStats = goalsStats;
  window.goalMasked = goalMasked; window.goalTitleSafe = goalTitleSafe; window.goalHintSafe = goalHintSafe;
  window.goalIconSafe = goalIconSafe;
}
