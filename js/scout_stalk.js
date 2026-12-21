// =========================================================================
// 🐾 しのびあし（竜スカウトの新ミニゲーム・縦切り試作＝草むらのみ）
//   完全ターン制：こちらが1歩うごくと竜も1手。ラグ・反射神経は原理的に無関係。
//
//   ★初見テストの指摘（2026-07-28）を受けた土台直し：
//   ① 竜は**左右にしか向かない**。スプライトが横向きしか無いのに上下を向かせていた＝
//      「視界がランダムに見える」の正体。絵とルールを一致させた。
//   ② 竜の頭上に**次の一手の予告**を常時出す（↩=つぎ振り向く／💤=つぎ居眠り／⚠=つぎ見回し）。
//      さらに「つぎの視界」を薄い縞で盤面に描く＝考えて動ける。
//   ③ 茂み(🌾)の**うしろの影も安全**＝濃緑の陰マスとして描く（安全がちゃんと見える）。
//   ④ ♡は竜の左右2マスだけ（＝顔の横・うしろに回り込む）。正面の♡は薄い。
//      見られたまま♡へ踏み込むと竜は**その場で驚いて跳びのく**（触れたのに無反応、を無くす）。
//   ⑤ 教えは「その瞬間に1行だけ」大きく出す（読まれない説明カード3枚は廃止）。
//
//   射幸性＝「誰が出るか」の抽選と出現演出（白→銀→金→虹）。コイン・レース数値は不変。
//   竜の絵は既存HD-2Dスプライト（_scSpriteInto）を使い回し。表示専用。
// =========================================================================

// 盤面の草やぶ・岩の絵（ロケごと）。旧＝絵文字🌾🪨で、描き込まれた背景の上で浮いていた。
//   images/scout/props/<ロケ>_{bush,rock}.webp。未知のロケは草むらの絵。
const STALK_PROP_LOCS = ["grass", "jungle", "cliff", "volcano", "sea", "sky"];
function _stalkProp(locId, kind) {
  if (locId === "dock") return "images/story/late/field_dock_" + kind + ".webp";
  const L = STALK_PROP_LOCS.indexOf(locId) >= 0 ? locId : "grass";
  return "images/scout/props/" + L + "_" + kind + ".webp";
}
// 取材便では案内人のいる海辺や、飛ぶ竜が降りてくる場所で待つ。
// ふだんの遠征の住処・出現条件は変えない。
function _stalkGround(s) {
  if (s?.report && s.d.id === "souten") return "dock";
  return s?.report && s.locId === "sky" ? "grass" : s?.locId || "grass";
}
function _stalkScene(s) {
  const site = s.report && window.IslandMail?.sites[s.d.id];
  if (!site || !s.lookout) return _scBgTag(s.locId, "stalk-bg");
  return '<img class="stalk-bg sk-ground" src="images/story/late/field_' + site.spot + '.webp" alt="' + site.name + '">';
}
// ── 絵文字→線アイコン（竜スカウト・神眼レース・島づくり・終章で共用／表示のみ・2026-12-06）──
//   データ（ic: "🌾" など）は書き換えず、描く時にここで js/ui_icons.js の gi() へ置き換える。
//   まず下の表、無ければ goals.js の MM_GI_OF、それも無ければ fb（既定の名前）。gi が無い環境では絵文字のまま。
const _SK_GI = {
  "🐾": "paw", "👣": "footprints", "🌾": "leaf", "🌿": "leaf", "🗣": "comment", "💬": "comment", "🍃": "wind",
  "✨": "sparkles", "🤝": "heart", "💤": "moon", "👀": "eye", "👁": "eye", "⚠": "alert", "🚫": "close",
  "☁": "cloud", "🍖": "meal", "🗺": "map", "🌙": "moon", "🏁": "flag", "🎵": "music", "🌳": "trees",
  "🪨": "mountain", "🌋": "mountain", "🌊": "waves", "🔒": "lock", "🐲": "dragon", "🐉": "dragon", "❔": "help",
  "🔮": "gem", "🚪": "door", "🪂": "wind", "⚡": "zap", "🔥": "flame", "❄": "snow", "💧": "droplet",
  "☄": "hourglass", "⌛": "hourglass", "⏳": "hourglass", "↩": "turnl", "🏗": "landmark", "🏪": "store",
  "🏟": "flag", "⛲": "droplet", "🏭": "settings", "🌱": "sprout", "🏝": "compass", "🏆": "trophy",
  "🎯": "target", "🛡": "shield", "⚔": "swords", "📌": "pin", "🌌": "star", "👗": "shirt", "🛍": "bag",
  "🥹": "party", "🏦": "wallet", "💥": "zap", "📖": "book", "⭐": "star", "🍜": "soup", "💗": "heart",
  "🏘": "home", "✦": "sunrise", "🔊": "volume", "🔇": "mute", "🔁": "refresh", "🏠": "home", "✕": "close",
  "🏃": "walk"
};
function _skGi(e, fb, cls) {
  const raw = String(e == null ? "" : e);
  if (typeof gi !== "function") return raw;
  const k = raw.replace(/[️‍]/g, "").trim();
  if (k === "🪙" || k === "💸") return typeof giCoin === "function" ? giCoin(cls) : raw;
  if (k === "🏅") return typeof giRank === "function" ? giRank(cls) : raw;
  let n = _SK_GI[k];
  if (!n && typeof MM_GI_OF !== "undefined" && MM_GI_OF[k] && MM_GI_OF[k].charAt(0) !== "@") n = MM_GI_OF[k];
  return gi(n || fb || "sparkles", cls) || raw;
}
// 受け持ちの画面ごとの見た目（style.css には書かない＝同時作業の衝突を避ける）。id ごとに一度だけ差し込む。
function _skGiCss(id, css) {
  try {
    if (typeof document === "undefined" || !document.head || document.getElementById(id)) return;
    const st = document.createElement("style"); st.id = id; st.textContent = css;
    document.head.appendChild(st);
  } catch (e) {}
}
_skGiCss("gi-stalk",
  ".sc-sec .gi{color:#9fe0b0;margin-right:3px}" +
  ".sc-probe-t b .gi{width:1.05em;height:1.05em;color:#ffd98a;margin-right:2px}" +
  ".stalk-hint .gi{width:14px;height:14px;color:#9fe0b0;vertical-align:0}" +
  ".stalk-hint .lg,.stalk-banner .lg,.stalk-tipmsg .lg{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px}" +
  ".stalk-hint .lg-vis,.stalk-banner .lg-vis{background:rgba(255,214,90,.75);box-shadow:inset 0 0 0 1px rgba(255,214,90,.9)}" +
  ".lg.lg-go{border-radius:50%;background:rgba(140,220,255,.45);box-shadow:inset 0 0 0 2px rgba(170,230,255,.9)}" +
  ".stalk-go .gi{width:18px;height:18px;color:#d8f5c8}.stalk-go small,.stalk-again small{display:inline-flex;align-items:center;gap:2px}" +
  ".sc-cost{display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap}" +
  ".stalk-again{display:flex;align-items:center;justify-content:center;gap:6px}.stalk-again .gi{width:17px;height:17px}" +
  ".stalk-rv-card small .gi,.stalk-tier .gi,.swf-tier .gi{width:1em;height:1em;vertical-align:-.12em;margin-right:1px}" +
  ".stalk-turn{display:inline-flex;align-items:center;gap:4px;font-variant-numeric:tabular-nums}.stalk-turn .gi{width:15px;height:15px;color:#cfe3d6}" +
  ".stalk-turn.low .gi{color:#ff8a8a}" +
  ".stalk-wait{gap:6px}.stalk-wait .gi{width:17px;height:17px;color:#cfe3d6}" +
  ".stalk-badge .gi{width:15px;height:15px;vertical-align:0}.stalk-badge.stalk-zzz .gi,.stalk-badge.stalk-next .gi{color:#b9b4ff}" +
  ".stalk-badge.stalk-eyes .gi{color:#ff8a8a}.stalk-badge.stalk-warn .gi{color:#ffb03a}" +
  ".stalk-status-idle{display:inline-flex;align-items:center;gap:4px}.stalk-status-idle .gi{width:13px;height:13px}" +
  ".stalk-landing{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;padding:0;color:#5a3b17;box-shadow:0 1px 3px rgba(0,0,0,.45)}.stalk-landing .gi{width:13px;height:13px;vertical-align:0}" +
  ".stalk-step-sign .gi{width:13px;height:13px;vertical-align:-2px}" +
  ".stalk-legend .gi{width:12px;height:12px;vertical-align:-2px;padding:1px;border-radius:3px;color:#5a3b17;background:#faebc9}" +
  ".stalk-hp-ic .gi{width:20px;height:20px;color:#ffe9c4;vertical-align:0}.stalk-hp-ic img{width:28px;height:28px;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}" +
  ".stalk-hp-ic.sk-glyph{font-weight:900;font-size:15px;color:#ffe9c4;letter-spacing:2px}" +
  ".stalk-hp-row small b{display:inline}.stalk-hp-row small .gi{width:1.05em;height:1.05em;vertical-align:-.18em}" +
  ".stalk-banner .gi,.stalk-tipmsg .gi{width:1.1em;height:1.1em;vertical-align:-.2em;color:#ffd873}" +
  ".stk-t-ic{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;color:#ffe2a8;" +
    "background:radial-gradient(circle at 35% 30%,rgba(255,214,140,.28),rgba(255,214,140,.06));border:1.5px solid rgba(255,214,140,.55)}" +
  ".stk-t-ic .gi{width:24px;height:24px;vertical-align:0}" +
  ".stk-say .gi{width:1.1em;height:1.1em;vertical-align:-.2em;margin-right:3px;color:#ffd873}" +
  ".stalk-talk.hit .stk-say .gi{color:#ff9ab8}.stalk-talk.flee .stk-say .gi{color:#9fd8c0}" +
  ".stk-cost{display:inline-flex;align-items:center;gap:3px}.stk-cost .gi{width:13px;height:13px}" +
  ".swf-t .gi{width:1em;height:1em;vertical-align:-.14em;color:#ff9ab8;margin-right:4px}" +
  ".navpop-go .gi-goldcoin{width:1.05em;height:1.05em}");
const STALK_COLS = 7, STALK_ROWS = 8;
const STALK_R = 3;                      // 視界の届くマス数
const STALK_TURNS = 24;                 // 👣この手数で竜は飽きて飛び去る
let _stalk = null;

// 見回し（ターン制の「だるまさんがころんだ」）＝周期ごとに全方位を見渡す。⚠で1手前に予告。
// ※気難しいの見回し3手周期は、ソルバ検証で「一度も見られずに成立する手順が存在しない」盤面が
//   出たため4手に緩めた（細長い視界＋聞き耳が既に強い）。詰みの押し付けは理不尽＝射幸でもない。
const STALK_SWEEP = { calm: 5, sunao: 4, kimagure: 6, kimuzukashii: 4 };
const STALK_FIELD = {
  raiou: { start: [2, 1], note: "角に稲妻が集まると、雷雲に沿って横へひと跳びする。着地点の横へ回ろう。",
    signs: ["角の間を通り抜けるちぎれ雲を、目を細めて見送っている。", "雲が割れて青空がのぞくと、角の火花がふっと消えた。"] },
  goka: { start: [4, 2], note: "焼け石を続けて踏む音に、ゴウカの耳が動く。一歩止まると足音が途切れる。",
    signs: ["灰の上に残った旅人の靴跡を、鼻先で辿っている。", "ミミの靴裏の赤い土を嗅ぎ、火口の向こうへ続く峠道を見た。"] },
  glaze: { start: [3, 2], note: "♡の隣で一手待とう。グレイズが身を伏せた次の一歩だけ、顔の前からも近づける。",
    signs: ["小竜を翼の陰に入れ、ミミにもそこへ来るよう、そっと顎を引いた。", "翼の陰でだけ、小さな声を漏らす。誰かが通ると、すっと口を閉じた。"] },
  souten: { start: [4, 1], note: "続けて歩くと、桟橋に映るミミの影を目で追う。そばで一歩休むと、向こうを向く。",
    signs: ["翼の先で、風に鳴る帆綱と同じ拍子を刻んでいる。", "帆綱が鳴りやんでも、翼の先でさっきの拍子をとっている。"] },
  yomi: { start: [2, 2], note: "潜ると、泡の方へ浮き上がる。目を閉じたところで、横へ回ろう。",
    signs: ["流木の古い船印を見つけ、入り江の外に顔を向けた。", "島々を描いた航路図に鼻先をのせ、次の港を順に辿っている。"] },
  phenix: { start: [4, 2], note: "尾羽が燃える間は隠れよう。次に上下へ飛ぶか、岩があればその場で向きを変える。",
    signs: ["翼からこぼれた火の粉が上昇気流に乗るのを、いつまでも見ている。", "雲の切れ間を指すと首を伸ばし、空へ続く気流に片翼を差し出した。"] },
  fugaku: { start: [3, 2], note: "フガクは四手に一度、辺りを見渡す。岩陰でやり過ごし、背へ回ろう。",
    signs: ["岩の割れ目を前脚で覆い、ミミにだけ指一本ぶん開けてみせた。", "足音が遠のいてから割れ目を開く。中の光る石を、ミミにだけ見せてくれた。"] }
};

// ★全ロケ展開（STALK_TALK_DIRECTIVE §4）。旧フロー（_scoutRenderProbe／scout_game.js の読み合い・
//   ダンス）は**呼ばれなくなるだけ**で残す＝1コミットで戻せる。盤面は3種共用・背景だけロケごと。
function stalkAvailable(locId) { return true; }

// ── 盤面。'B'=草やぶ(入れる・隠れる・視線を遮る) 'R'=岩(通れない・視線を遮る)
const STALK_MAPS = [
  ["..R....",
   ".......",
   "..B..B.",
   ".R.....",
   "....B..",
   ".B...R.",
   ".......",
   "...B..."],
  [".......",
   ".B..R..",
   ".......",
   "...B..B",
   ".R.....",
   "....B..",
   "..B...R",
   "......."],
  ["....B..",
   ".R.....",
   "......B",
   ".B..R..",
   ".......",
   "..B....",
   "R....B.",
   "......."],
];

// 取材便の寄り道。青いカメラは草の中。立ち寄れば、初めて話す前に写真からも好みを読める。
// 最短路と撮影を経る道の両方で、三回話せる手数を残せることを実際の移動関数で検査する。
const STALK_LOOKOUT = {
  raiou: [[4,4],[2,6],[1,3]], goka: [[1,5],[6,3],[5,6]],
  glaze: [[1,5],[4,5],[1,3]], souten: [[4,4],[4,5],[2,5]],
  yomi: [[1,5],[6,3],[5,6]], phenix: [[1,5],[2,6],[2,5]],
  fugaku: [[1,5],[4,5],[5,6]]
};

// ── 気性（nerve由来・poroTemperLabelと同じ切り方）→ 左右の振り向きリズムへ
//   おだやか＝3手ごとに振り向く。すなお＝2手ごと（警戒すると逃げ腰）。
//   きまぐれ＝2手見て→1手💤（居眠り＝何も見えない・そのすきに動く）。
//   気難しい＝視界が細長い（遠くまで見る）。2歩つづけて動くと音でこちらの側を向く。
function stalkTemper(d) {
  const n = (d && d.stats && d.stats.nerve) || 50;
  return n >= 78 ? "calm" : n >= 60 ? "sunao" : n >= 45 ? "kimagure" : "kimuzukashii";
}
const STALK_TEMPER_JA = { calm: "おだやか", sunao: "すなお", kimagure: "きまぐれ", kimuzukashii: "気難しい" };

// ── レア度（白→銀→金→虹）＝その土地の竜リスト内の位置。レアほど出にくい。
function stalkTier(locId, dragonId) {
  // ★ロケの竜リストは SCOUT_LOCATIONS に**無い**（archs から scoutDragonHome で決定的に割り当てる）。
  //   旧実装は存在しない loc.dragons を見ていたため ids が常に空＝**全頭が「白」**になり、
  //   銀/金/虹のリーチ段階が一度も出ていなかった。正本は dragonsAtLocation()。
  const ids = (typeof dragonsAtLocation === "function" ? dragonsAtLocation(locId) : []).map(d => d.id);
  const i = ids.indexOf(dragonId);
  if (i < 0 || ids.length < 2) return 0;
  const p = i / (ids.length - 1);
  return p >= 0.99 ? 3 : p >= 0.7 ? 2 : p >= 0.4 ? 1 : 0;
}
const STALK_TIER = [
  { nm: "",   cls: "t0", w: 100 },
  { nm: "銀", cls: "t1", w: 55 },
  { nm: "金", cls: "t2", w: 25 },
  { nm: "虹", cls: "t3", w: 10 },
];

// ── 出発 ─────────────────────────────────────────────────────────────────
// The last issue needs particular runners. After chapter five the island's
// press boat takes the reporter to their known habitat; earning friendship
// still uses the ordinary board and conversation, with no race intervention.
function stalkReportTarget(dragonId) {
  if (typeof chapterRead !== "function" || !chapterRead("5") ||
      typeof SHINGAN_ROSTER === "undefined" || !SHINGAN_ROSTER.some(d => d.id === dragonId && d.id !== "poro")) return null;
  const d = dragonById(dragonId), col = state.player.collection || {};
  if (!d || col[dragonId] && col[dragonId].scouted) return null;
  const locId = scoutDragonHome(d);
  return scoutLocationUnlocked(locId) ? { d, locId } : null;
}
function stalkReportDepart(dragonId, returnTo, direct = false) {
  // 取材帳から来た時のみ、結果や中断の後でその続きへ。通常の遠征は従来どおり。
  const leave = typeof returnTo === "function" ? returnTo : renderScout;
  const target = stalkReportTarget(dragonId);
  if (!target) { leave(); return; }
  const { d, locId } = target, loc = scoutLocation(locId);
  // 取材地図では場所・旅費と接近の手掛かりを既に表示している。
  if (direct) { state.ui.screen = "scout"; _stalkStart(locId, d, stalkTier(locId, dragonId), true, leave); return; }
  state.ui.screen = "scout";
  const app = beginScreen();
  app.appendChild(el("h2", null, "最後の一面 · 竜の取材便"));
  const hero = el("div", "sc-probe-hero");
  hero.innerHTML = _scBgTag(locId, "sc-stage-bg") + '<div class="sc-stage-vig"></div>' +
    '<div class="sc-probe-t"><b>' + loc.name + 'で、' + d.name + 'を探す</b><small>居場所を知る案内人が、現地まで連れていってくれる。</small></div>';
  app.appendChild(hero);
  app.appendChild(el("p", "stalk-hint", "旅費は島の編集部が手配。近づき方と話題は自分で考える。断られたら、現地からやり直せます。走りや着順は頼みません。"));
  const go = el("button", "navpop-go stalk-report-go", "取材便で会いに行く · 手持ちの支払いなし");
  go.onclick = () => {
    const current = stalkReportTarget(dragonId); if (!current) { leave(); return; }
    go.disabled = true;
    _stalkStart(current.locId, current.d, stalkTier(current.locId, dragonId), true, leave);
  };
  app.appendChild(go);
  const back = el("button", "secondary", "取材する竜を選び直す"); back.onclick = () => leave(); app.appendChild(back);
}

function stalkDepart(locId) {
  const loc = scoutLocation(locId);
  // ★出発画面を開いた時点で、この土地の竜のスプライトを全員ぶん裏で焼き始める。
  //   出現カードの絵が遅れて出る（346ms実測）対策の1段目＝数秒の先行を稼ぐ。焼き済みはキャッシュ。
  try { unscoutedAtLocation(locId).forEach(d => { if (typeof _rcDragonSprite === "function") _rcDragonSprite(d.id); }); } catch (e) {}
  state.ui.screen = "scout";
  const app = beginScreen();
  const head = el("div", "sc-probe-hero");
  head.innerHTML = _scBgTag(locId, "sc-stage-bg") +
    `<div class="sc-stage-vig"></div>` +
    `<div class="sc-probe-t"><b>${_skGi(loc.ic, "pin")} ${loc.name}</b><small>${loc.mood}</small></div>`;
  app.appendChild(head);

  const cost = loc.cost || 0;
  const canPay = (state.player.coins || 0) >= cost;
  app.appendChild(el("div", "sc-sec", _skGi("🐾") + " しのびあし"));
  app.appendChild(el("div", "stalk-hint",
    `<span>${_skGi("👣")} 1歩うごくと、竜も1手</span><span><i class="lg lg-vis"></i> のマスは「見えている」</span>` +
    `<span>${_skGi("🌾")} に入るとかくれられる</span><span>竜のよこの♡に立てたら ${_skGi("🗣")} 話しかけ</span>`));
  const go = el("button", "navpop-go stalk-go" + (canPay ? "" : " is-off"),
    `${_skGi("🌾")} そっと近づいてみる <small>${_skGi("🪙")}${cost.toLocaleString("ja-JP")}</small>`);
  if (canPay) go.onclick = () => {
    state.player.coins -= cost;
    if (typeof updateHeader === "function") updateHeader();
    state.player._scoutTrips = (state.player._scoutTrips || 0) + 1;
    if (typeof saveGame === "function") saveGame();
    _stalkRoll(locId);
  };
  else go.disabled = true;
  app.appendChild(go);
  app.appendChild(el("div", "sc-cost", `${_skGi("🪙")} 旅費 <b>${cost.toLocaleString("ja-JP")}</b>（所持 ${(state.player.coins || 0).toLocaleString("ja-JP")}）` + (canPay ? "" : `<span class="sc-poor-note">コインが足りません</span>`)));
  const actions = el("div", "actions");
  const back = el("button", "secondary", "← 場所をえらび直す"); back.onclick = () => renderScout();
  actions.appendChild(back);
  app.appendChild(actions);
}

// ── 抽選と出現演出（射幸の芯・数値に触れない）────────────────────────────
function _stalkRoll(locId) {
  const pool = unscoutedAtLocation(locId);
  if (!pool.length) { renderScout(); return; }
  const weighted = pool.map(d => ({ d, t: stalkTier(locId, d.id) }));
  let total = 0; weighted.forEach(w => total += STALK_TIER[w.t].w);
  let r = Math.random() * total, pick = weighted[0];
  for (const w of weighted) { r -= STALK_TIER[w.t].w; if (r <= 0) { pick = w; break; } }
  // ★当たりが決まった瞬間にスプライトを裏で焼き始める＝茂みが揺れている約2〜3秒が読み込み時間。
  //   これをしないとカードの絵が遅れて出る（ユーザー指摘）。
  try { if (typeof _rcDragonSprite === "function") _rcDragonSprite(pick.d.id); } catch (e) {}
  _stalkReveal(locId, pick.d, pick.t);
}
function _stalkReveal(locId, d, tier) {
  const ov = el("div", "stalk-reveal");
  ov.innerHTML = `<div class="stalk-rv-bush"><img src="${_stalkProp(locId, "bush")}" alt=""></div><div class="stalk-rv-ring"></div>`;
  document.body.appendChild(ov);
  try { if (window.Sfx) Sfx.play("click"); } catch (e) {}
  let stage = 0;
  const step = () => {
    if (!ov.isConnected) return;
    ov.className = "stalk-reveal s" + Math.min(stage, tier);
    try { if (window.Sfx) Sfx.play(stage > 0 ? "coin" : "click"); } catch (e) {}
    if (stage >= tier) { setTimeout(() => _stalkRevealEnd(ov, locId, d, tier), 640); return; }
    stage++;
    setTimeout(step, 620 + stage * 260);
  };
  setTimeout(step, 480);
}
function _stalkRevealEnd(ov, locId, d, tier, tries) {
  if (!ov.isConnected) return;
  // ★絵がまだ焼けていなければ、茂みを揺らしたままカードを最大1.2秒待つ＝空のカードを見せない。
  let ready = false;
  try { ready = !!(typeof _ecSpriteURL === "function" && _ecSpriteURL(d.id)); } catch (e) {}
  //   焼き上がりはキュー次第で数秒かかる（実測：待ち1.2秒でも382ms遅れ）。茂みが揺れ続けるのは
  //   演出として自然なので、最大4秒まで待って「絵が空のカード」だけは出さない。
  if (!ready && (tries | 0) < 26) { setTimeout(() => _stalkRevealEnd(ov, locId, d, tier, (tries | 0) + 1), 150); return; }
  ov.classList.add("open");
  const card = el("div", "stalk-rv-card " + STALK_TIER[tier].cls);
  card.innerHTML =
    `<img class="stalk-rv-img" alt="">` +
    `<b>${d.name}</b><small>${STALK_TIER[tier].nm ? _skGi("✨") + STALK_TIER[tier].nm + "クラス・" : ""}気性 ${STALK_TEMPER_JA[stalkTemper(d)]}</small>`;
  ov.appendChild(card);
  _scSpriteInto(card.querySelector(".stalk-rv-img"), d.id);
  try { if (window.Sfx) Sfx.play(tier >= 2 ? "legendary" : "coin"); } catch (e) {}
  setTimeout(() => { ov.remove(); _stalkStart(locId, d, tier); }, 1750);
}

// ── 盤面開始 ─────────────────────────────────────────────────────────────
function stalkMapIndex(last, roll) {
  const validLast = Number.isInteger(last) && last >= 0 && last < STALK_MAPS.length;
  const choices = STALK_MAPS.map((_, i) => i).filter(i => !validLast || i !== last);
  const pick = Math.min(choices.length - 1, Math.max(0, Math.floor((Number.isFinite(roll) ? roll : 0) * choices.length)));
  return choices[pick];
}
function stalkOpening(locId, d, tier, report, returnTo, mapIndex, dir) {
  const map = STALK_MAPS[mapIndex];
  const field = STALK_FIELD[d.id];
  const [startC, startR] = field ? field.start : [3, 1];
  return {
    locId, d, tier, map, report: report === true, returnTo,
    lookout: report === true ? STALK_LOOKOUT[d.id]?.[mapIndex] : null,
    temper: stalkTemper(d),
    mimi: { c: 3, r: STALK_ROWS - 1 },
    drg: { c: map[startR][startC] === "." ? startC : 3, r: startR, dir },
    alarm: 0, turn: 0, moveStreak: 0,
    sleeping: false, sweeping: false, over: false,
  };
}
function _stalkStart(locId, d, tier, report, returnTo, outing = false) {
  const mapIndex = stalkMapIndex(state.player._stalkLastMap, Math.random());
  const dir = Math.random() < 0.5 ? 1 : 3;
  _stalk = stalkOpening(locId, d, tier, report, returnTo, mapIndex, dir);
  if (_stalk.lookout) {
    _stalk.outing = outing;
    _stalk.film = [mapIndex, dir];
  }
  state.player._stalkLastMap = mapIndex;
  if (typeof saveGame === "function") saveGame();
  _stalkRender();
}

function _stalkCell(c, r, s = _stalk) {
  if (c < 0 || r < 0 || c >= STALK_COLS || r >= STALK_ROWS) return "R";
  return s.map[r][c];
}
// 視線が通るか（岩・草やぶが間にあれば遮られる）
function _stalkLos(c0, r0, c1, r1, s) {
  const n = Math.max(Math.abs(c1 - c0), Math.abs(r1 - r0)) * 6;
  for (let i = 1; i < n; i++) {
    const c = Math.round(c0 + (c1 - c0) * i / n), r = Math.round(r0 + (r1 - r0) * i / n);
    if ((c === c1 && r === r1) || (c === c0 && r === r0)) continue;
    const t = _stalkCell(c, r, s);
    if (t === "R" || t === "B") return false;
  }
  return true;
}
// 任意の竜状態での視界。戻り値 {vis:[], shade:[]}＝見えるマス／陰（視界内だが遮られて安全）
function _stalkSight(s, c, r) {
  if (s.sleeping || _stalkCell(c, r, s) !== ".") return "";
  const dc = c - s.drg.c, dr = r - s.drg.r;
  if (!dc && !dr) return "";
  const narrow = s.temper === "kimuzukashii";
  if (Math.max(Math.abs(dc), Math.abs(dr)) > (!s.sweeping && narrow ? 5 : STALK_R)) return "";
  if (!s.sweeping) {
    const forward = dc * (s.drg.dir === 1 ? -1 : 1);
    if (forward <= 0 || forward / Math.hypot(dc, dr) < (narrow ? 0.86 : 0.55)) return "";
  }
  return _stalkLos(s.drg.c, s.drg.r, c, r, s) ? "vis" : "shade";
}

// All decisions, including previews, inspect a copy. Each candidate sees the
// dragon after *that* footstep. Entering a heart checks its current gaze first.
function stalkStep(before, dc, dr, guide = null) {
  const c = before.mimi.c + dc, r = before.mimi.r + dr, moving = !!(dc || dr);
  if (guide && !window.ScoutTrail?.legal(before, guide, c, r)) return null;
  if ((!guide && Math.abs(dc) + Math.abs(dr) > 1) || _stalkCell(c, r, before) === "R" ||
      (c === before.drg.c && r === before.drg.r)) return null;
  const s = { ...before, mimi: { c, r }, drg: { ...before.drg }, turn: before.turn + 1,
    moveStreak: moving ? Math.min(2, before.moveStreak + 1) : 0, flash: null, cause: null, reached: false };
  if (guide) {
    if (before.aided) s.firstGuide = before.aided;
    s.aided = guide;
  }
  if (before.lookout && before.lookout[0] === c && before.lookout[1] === r) {
    if (!before.glimpse && s.aided) s.relayReady = true;
    s.glimpse = true;
  }
  const g = s.drg, id = s.d.id, t = s.turn;
  const side = c < g.c ? 1 : 3;
  const distance = Math.abs(c - g.c) + Math.abs(r - g.r);
  const shift = (dx, dy) => {
    const x = g.c + dx, y = g.r + dy;
    if (_stalkCell(x, y, s) !== "." || (x === c && y === r)) return false;
    g.c = x; g.r = y; return true;
  };
  const retreat = () => {
    const dx = Math.sign(g.c - c), dy = Math.sign(g.r - r);
    if (!(dx && shift(dx, 0)) && dy) shift(0, dy);
  };
  if (Math.abs(c - g.c) === 1 && r === g.r) {
    if (_stalkSight(before, c, r) !== "vis") { s.reached = true; return s; }
    s.cause = "front"; g.dir = side; retreat();
  } else if (t < STALK_TURNS) {
    s.sweeping = false; s.sleeping = false;
    if (id === "raiou") {
      if (t % 3 === 0) {
        const dx = g.dir === 1 ? -1 : 1;
        const jumped = shift(dx, 0) || shift(-dx, 0);
        g.dir = 4 - g.dir; s.motion = jumped ? "稲光とともに、雲棚を横へ跳ぶ" : "足場がなく、角だけが光った";
      } else s.motion = t % 3 === 2 ? "角に稲妻が集まり始めた" : "翼を広げ、雲棚の端を見る";
    } else if (id === "goka") {
      if (s.moveStreak >= 2 && c !== g.c) { g.dir = side; s.motion = "焼け石が鳴り、音の方を向く"; }
      else { if (t % 3 === 0) g.dir = 4 - g.dir; s.motion = "耳を伏せて、火口を見ている"; }
    } else if (id === "glaze") {
      if (!moving && distance <= 3) { s.sleeping = true; s.motion = "氷の甲を下げ、傍へ招いた"; }
      else { if (t % 3 === 0) g.dir = 4 - g.dir; s.motion = "近くの足音に耳をすませる"; }
    } else if (id === "souten") {
      if (distance <= 4 && c !== g.c) {
        if (!moving) g.dir = 4 - side;
        else if (before.moveStreak > 0) g.dir = side;
      }
      s.motion = !moving ? "影が止まり、反対の空を見る" : before.moveStreak ? "翼の下を横切る影を追う" : "まだ、遠くの空に見入っている";
    } else if (id === "yomi") {
      if (t % 4 === 2) {
        const moved = shift(0, g.r <= 2 ? 1 : -1);
        s.sleeping = true; s.motion = moved ? "泡の先に、目を閉じて浮かぶ" : "その場で目を閉じて浮かぶ";
      }
      else { if (t % 4 === 3) g.dir = 4 - g.dir; s.motion = t % 4 === 1 ? "頭が水に沈み、泡が走る" : "水面から片目をのぞかせる"; }
    } else if (id === "phenix") {
      if (t % 4 === 0) {
        const moved = shift(0, g.r <= 2 ? 1 : -1);
        g.dir = 4 - g.dir;
        s.motion = !moved ? "その場で翼を返す" : g.r > before.drg.r ? "風を捉え、一段下へ舞い降りる" : "風を捉え、一段上へ舞い上がる";
      }
      else { s.sweeping = t % 4 === 3; s.motion = s.sweeping ? "尾羽が燃え、辺りを見渡す" : "翼をたたんで風を待つ"; }
    } else if (id === "fugaku") {
      s.sweeping = t % 4 === 0; s.motion = s.sweeping ? "岩棚から辺りをぐるりと見渡す" : "岩棚に腹を据え、同じ方を向く";
    } else if (t % (STALK_SWEEP[s.temper] || 5) === 0) s.sweeping = true;
    else if (s.temper === "sunao") { if (t % 2 === 0) g.dir = 4 - g.dir; if (s.alarm > 0) retreat(); }
    else if (s.temper === "kimagure") {
      if (t % 3 === 0) { s.sleeping = true; const p = [[0,1],[-1,0],[0,-1],[1,0]][Math.floor(t / 3) % 4]; shift(p[0], p[1]); }
      else g.dir = t % 6 < 3 ? 1 : 3;
    } else if (s.temper === "kimuzukashii" && s.moveStreak >= 2 && c !== g.c) g.dir = side;
    else if (t % 3 === 0) g.dir = 4 - g.dir;
    if (_stalkSight(s, c, r) === "vis") {
      s.cause = s.sweeping ? "sweep" : (s.moveStreak >= 2 && (id === "goka" || (!STALK_FIELD[id] && s.temper === "kimuzukashii"))) ? "sound" : "sight";
      if (c !== g.c) g.dir = side;
    }
  }
  if (guide === "glaze") {
    s.cause = null; s.alarm--; s.moveStreak = 0;
    s.motion = "翼の陰で、足音が消えた";
  }
  if (guide && s.cause) return null;
  if (s.cause) { s.alarm++; s.flash = "alarm"; }
  if (s.alarm >= 3) s.loss = "alarm";
  else if (t >= STALK_TURNS) s.loss = "time";
  return s;
}

function stalkAct(kind, dc, dr, guide = null) {
  if (!_stalk || _stalk.over || _stalk.talk) return;
  const next = stalkStep(_stalk, kind === "wait" ? 0 : dc, kind === "wait" ? 0 : dr, guide);
  if (!next) return;
  const start = _stalk.mimi;
  if (next.film && window.ScoutField) ScoutField.step(next, guide);
  if (next.glimpse && !_stalk.glimpse) window.Sfx?.play("journalPhoto");
  else if (next.report && !next.cause && !next.reached) {
    const ground = _stalkGround(next);
    const step = guide ? "fieldGuide" : kind === "wait" ? "fieldWait" :
      ground === "sea" ? "fieldWater" : ground === "dock" ? "fieldDock" :
      ground === "grass" ? "fieldGrass" : "fieldStone";
    window.Sfx?.play(step, next.turn % 2 ? 1 : .91);
  }
  _stalk = next;
  if (next.reached) _stalkReachHeart();
  else if (next.loss) _stalkLose();
  else _stalkRender();
  if (guide) window.ScoutTrail.animate(next, start);
  if (next.cause) { try { if (window.Sfx) Sfx.play(next.report ? "fieldAlarm" : "click"); } catch (e) {} }
}

const STALK_CAUSES = {
  front: "顔の前に踏み込み、竜が跳びのいた。ほかの横道へ回るか、顔がそれるまで待とう。",
  sweep: "辺りを見渡した瞬間、隠れ場所の外にいた。次の手に！が出たら、隠れ場所を探そう。",
  sound: "二歩続いた足音で振り向かれた。次は、音が届く前に足を止めよう。",
  sight: "竜が向き直った先に姿が出た。一歩先に！がつく場所は、次の手で見つかる。"
};

// ═════════════════════════════════════════════════════════════════════════
// 🗣️ 話しかけ（♡のあと・ポケモンのゲット風／STALK_TALK_DIRECTIVE §3）
//   ♡に立てても即成立ではない。竜の「好きな話題」を3択から当てて、はじめて仲よくなれる。
//   ★核＝話題は竜ごとに**固定**（決定的ハッシュ）。外した話題はセッションを跨いで
//     グレーのまま残る＝次に会うときは消去法が効く（＝再挑戦が「上達」になる）。
// ═════════════════════════════════════════════════════════════════════════
const STALK_TOPICS = [
  { ic: "☁️", nm: "そら" }, { ic: "🍖", nm: "ごはん" }, { ic: "🗺️", nm: "たび" },
  { ic: "🌙", nm: "ひみつ" }, { ic: "🏁", nm: "レース" }, { ic: "🎵", nm: "うた" },
];
const STALK_TALK_COST = 4;             // 1回の話しかけ＝👣4消費（最悪3回＝12手）

// 竜IDから決定的に「出る3話題」と「正解の位置」を決める。52頭ぶん手作業の台帳は作らない。
//   i1 は i0 から 1〜3 ずれる／i2 は i1 から 1〜2 ずれる＝合計 2〜5 ずれるので i0 とも必ず異なる。
// ⚠ シフトは必ず **>>>（符号なし）**。h は 32bit いっぱいまで育つので `>>` だと Int32 の
//   負数になり、`% 3` が負を返して picks が重複し answer が −1/−2 になる
//   （機械検証で miruka/phenix/stella が実際に壊れていた）。
function stalkTalkSet(id) {
  let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const i0 = h % 6;
  const i1 = (i0 + 1 + ((h >>> 4) % 3)) % 6;
  const i2 = (i1 + 1 + ((h >>> 8) % 2)) % 6;
  return { picks: [i0, i1, i2], answer: (h >>> 2) % 3 };
}
// A preference is stable, but no one knows it before meeting the dragon.
// Offer observable behaviour before asking, then a clearer response after a
// failed approach. The existing topics, answers, misses and turn cost stay put.
const STALK_TOPIC_SIGNS = [
  ["雲の影を目で追い、風が来るたび翼の先を少し広げる。", "遠くへ続く道より、頭上で形を変える雲へ何度も顔を上げる。"],
  ["荷袋に鼻先を向け、小さく鼻を鳴らした。", "弁当包みの匂いに鼻をひくひくさせ、口の端を舐める。"],
  ["地面に道のような線を描き、その先へ首を向ける。", "道筋の先を交互に見て、まだ見えない向こう側へ一歩踏み出す。"],
  ["辺りを一周見回してから、こちらだけに鼻先を寄せる。", "人の声が近づくと口を閉じ、静かになると、こちらだけへ小さく喉を鳴らす。"],
  ["遠くの歓声に耳を動かし、前脚で地面を軽く蹴る。", "競走旗が上がると、走り出すように前脚を構え、目を輝かせる。"],
  ["遠くの音に耳を傾け、喉を短く鳴らした。", "屋台の歌が聞こえると、同じ拍子で尾を揺らし、喉を鳴らして合わせる。"]
];
function stalkTalkObservation(id, clarified) {
  const set = stalkTalkSet(id), topic = set.picks[set.answer];
  const signs = STALK_FIELD[id] ? STALK_FIELD[id].signs : STALK_TOPIC_SIGNS[topic];
  return signs[clarified ? 1 : 0];
}
// 外した話題の位置（0〜2）。図鑑エントリに永続＝次の遠征でもグレーのまま。
function stalkTalkMiss(id) {
  try { const e = poroColEntry(id); return (e && e.talkMiss) || []; } catch (err) { return []; }
}

// ♡到達＝盤を凍らせて♡を出し、ひと呼吸おいて話しかけへ。
function _stalkReachHeart() {
  const s = _stalk; s.over = true; s.reached = true;
  _stalkRender();
  const host = document.querySelector(".stalk-board");
  if (host) host.appendChild(el("div", "stalk-heart", "♡"));
  try { if (window.Sfx) Sfx.play("coin"); } catch (e) {}
  setTimeout(() => { if (_stalk !== s || state.ui.screen !== "scout" || !document.querySelector(".stalk-wrap")) return;
    if (s.outing) { _stalk = null; ScoutField.arrive(s); }
    else _stalkTalkStart(); }, 820);
}

function _stalkTalkStart() {
  const s = _stalk; if (!s) return;
  s.over = false;                                   // 話しかけ中は決着していない
  if (s.report && typeof fifthStorySprite === "function") {
    const site=window.IslandMail?.sites[s.d.id];
    if (site) for(const src of [site.art||KONRON_SPOTS[site.spot].photo,fifthStorySprite("happy"),"images/dragons/"+s.d.id+".png"])new Image().src=src;
  }
  s.talk = { set: stalkTalkSet(s.d.id), miss: stalkTalkMiss(s.d.id), busy: false, say: null, fx: null };
  _stalkTalkRender();
  // 教える層①：初回だけ大バナー（＋？一覧にも恒久で載せる＝1回きりのヒント頼みにしない）
  const p = state.player;
  if (!p._stalkTalkIntro) {
    p._stalkTalkIntro = 1; if (typeof saveGame === "function") saveGame();
    const wrap = document.querySelector(".stalk-wrap");
    if (wrap && s.report) wrap.querySelector(".stk-say").textContent = STALK_TURNS-s.turn>STALK_TALK_COST?'何を話そう？　はずれても、もう一度。':'何を話そう？　あと一度だけ。';
    else if (wrap) _stalkBanner(wrap, _skGi("🗣") + " はなしかけよう<br><small>はずれても " + _skGi("👣") + " がのこれば もう一度</small>", true);
  }
}

// 取材便では、ミミがどんな言葉をかけるかを選ぶ。好きな話題と手数の決め方は通常便と共通。
const STALK_WORDS = [
  "空、見上げてみませんか？", "一緒にごはん、食べます？", "旅の話、聞いてくれますか？",
  "ここだけの秘密、教えっこです。", "レース、好きですか？", "わたしと一曲、どうですか？"
];
const STALK_REPLIES = {
  raiou: ["角が、また雲のほうを向いた。", "すっと隣に伏せて、同じ空を見上げた。"],
  goka: ["もう一度、ミミの靴をくんくん。", "二つの靴あとに、大きな足あとが並んだ。"],
  glaze: ["翼の下で、誰かがくすっと笑った。", "翼が広がった。ミミの足もとまで、涼しい日陰。"],
  souten: ["帆綱が鳴ると、翼もぱた、ぱた。", "歌い終わったら、今度はソウテンが続きを歌った！"],
  yomi: ["尾の先が、地図の端をとん、と叩く。", "次の港に、濡れた鼻の跡がついた。"],
  phenix: ["火の粉の行方が気になるみたい。", "上へ、上へ。翼の風がミミの耳をくすぐる。"],
  fugaku: ["前脚の隙間が、また少し開いた。", "ミミの手のひらに、小さな虹を映してくれた。"]
};
function _stalkBackButton(wrap,s){
  const top=wrap.querySelector(".stalk-top"),quit=el("button","stalk-quit");
  const place=s.returnTo?.place;
  quit.type="button";
  quit.textContent=s.returnTo?.photoBook?"‹ 写真帳へ":place?(place.length<=4?"‹ "+place+"へ":"‹ 島へ"):s.report?"‹ 地図へ":"← あきらめる";
  if(place){
    quit.setAttribute("aria-label",place+"に戻る");
    quit.title=place+"に戻る";
  }
  quit.onclick=()=>{
    if(_stalk!==s||s.talk?.busy||s.over)return;
    _stalk=null;
    (s.returnTo||renderScout)();
  };
  top.prepend(quit);
}
function _stalkTalkRender() {
  const s = _stalk; if (!s || !s.talk) return;
  const wrap = document.querySelector(".stalk-wrap"); if (!wrap) return;
  const t = s.talk, left = Math.max(0, STALK_TURNS - s.turn);
  const talk = s.report && STALK_REPLIES[s.d.id];
  const say = t.say || (talk ? (t.miss.length ? "今度は、なんて言おう？" : "なんて話しかけよう？") : `${_skGi("🗣")}なにを 話しかける？`);
  const showBtns = !s.over && !t.busy;
  let btns = "";
  if (showBtns) {
    btns = t.set.picks.map((ti, pos) => {
      const top = STALK_TOPICS[ti], off = t.miss.indexOf(pos) >= 0;
      if (talk) return `<button class="stk-topic stk-words${off ? " off" : ""}" data-pos="${pos}"${off ? " disabled" : ""}>` +
        `<span class="stk-t-ic">${_skGi(top.ic)}</span><b>${STALK_WORDS[ti]}</b></button>`;
      return `<button class="stk-topic${off ? " off" : ""}" data-pos="${pos}"${off ? " disabled" : ""}>` +
        `<span class="stk-t-ic">${_skGi(top.ic)}</span><b>${top.nm}</b>` +
        (off ? `<i class="stk-t-x">ハズレ</i>` : "") + `</button>`;
    }).join("");
  }
  wrap.innerHTML =
    `<div class="stalk-top">` +
      `<span class="stalk-name">${s.d.name}${STALK_TIER[s.tier].nm ? `<i class="stalk-tier ${STALK_TIER[s.tier].cls}">${_skGi("✨")}${STALK_TIER[s.tier].nm}</i>` : ""}</span>` +
      `<button class="stalk-help info-q" title="記号のいみ">？</button>` +
    `</div>` +
    `<div class="stalk-talk${talk ? " sk-voice" : ""}${t.fx ? " " + t.fx : ""}">` +
      _stalkScene(s) +
      `<div class="stk-stage">` +
        `<div class="stk-ring ${STALK_TIER[s.tier].cls}"></div>` +
        `<img class="stk-drg" alt="">` +
      `</div>` +
      `<p class="stk-observation">${stalkTalkObservation(s.d.id, t.miss.length > 0)}</p>` +
      `<div class="stk-say" role="status">${say}</div>` +
      `<div class="stk-topics">${btns}</div>` +
    `</div>` +
    `<div class="stalk-foot"><span class="stalk-turn${left <= 5 ? " low" : ""}">${_skGi("👣")} ${left}</span>` +
      `<span class="stk-cost">${_skGi("🗣")} 話しかけるたび ${_skGi("👣")} −${STALK_TALK_COST}</span></div>`;
  if(s.report&&showBtns)_stalkBackButton(wrap,s);
  _scSpriteInto(wrap.querySelector(".stk-drg"), s.d.id);
  if (s.glimpse && (showBtns || talk) && window.ShinganAlbum?.lookout) {
    const scene = wrap.querySelector(".stalk-talk");
    scene.classList.add("sk-observed");
    scene.querySelector(".stk-stage").append(ShinganAlbum.lookout(s.d.id));
    scene.querySelector(".stk-observation").textContent = stalkTalkObservation(s.d.id, true);
  }
  const q = wrap.querySelector(".stalk-help"); if (q) q.onclick = () => stalkShowHelp();
  wrap.querySelectorAll(".stk-topic:not(.off)").forEach(b => {
    b.onclick = () => _stalkTalkPick(parseInt(b.getAttribute("data-pos"), 10));
  });
}

// 射幸の「間」＝ボタンを消す → 3回ゆれる（600ms間隔） → 900msの静寂 → 結果。
function _stalkTalkPick(pos) {
  const s = _stalk; if (!s || !s.talk || s.talk.busy || s.over) return;
  s.talk.busy = true;
  s.talk.say = s.report ? "「" + STALK_WORDS[s.talk.set.picks[pos]] + "」" : "……";
  s.turn += STALK_TALK_COST;
  _stalkTalkRender();
  let n = 0;
  const shake = () => {
    if (_stalk !== s || !s.talk || state.ui.screen !== "scout" || !document.querySelector(".stalk-wrap")) return;
    const st = document.querySelector(".stk-stage");
    if (st) { st.classList.remove("shake"); void st.offsetWidth; st.classList.add("shake"); }
    try { if (window.Sfx) Sfx.play("click"); } catch (e) {}
    n++;
    if (n < 3) setTimeout(shake, s.report?345:600);
    else setTimeout(() => { if (_stalk === s) _stalkTalkResult(pos); }, s.report?480:900);   // ★何も動かないタメ
  };
  setTimeout(shake, 80);
}

function _stalkTalkResult(pos) {
  const s = _stalk; if (!s || !s.talk || state.ui.screen !== "scout" || !document.querySelector(".stalk-wrap")) return;
  if (pos === s.talk.set.answer) { s.talk.busy = false; _stalkWin(); return; }
  // 外れ＝首を振るだけ（！は増えない＝警戒には入れない）。その話題は永久にグレーへ。
  try {
    const e = poroColEntry(s.d.id);
    e.talkMiss = e.talkMiss || [];
    if (e.talkMiss.indexOf(pos) < 0) e.talkMiss.push(pos);
    if (typeof saveGame === "function") saveGame();
  } catch (err) {}
  s.talk.miss = stalkTalkMiss(s.d.id);
  s.talk.say = s.report && STALK_REPLIES[s.d.id] ? STALK_REPLIES[s.d.id][0] : "……ちがうみたい";
  s.talk.fx = "miss";
  _stalkTalkRender();
  try { if (window.Sfx) Sfx.play("click"); } catch (e) {}
  setTimeout(() => {
    if (_stalk !== s || !s.talk) return;
    s.talk.fx = null;
    if (STALK_TURNS - s.turn >= 1) { s.talk.busy = false; s.talk.say = null; _stalkTalkRender(); }
    else _stalkLose();                                   // 👣が尽きた＝飛び去る
  }, 1350);
}

// ── 決着 ────────────────────────────────────────────────────────────────
// 第五話の取材便。いつものカードにめくれる直前、出会った場所で二人を撮る。
function _stalkPortrait(fx,id) {
  const site=window.IslandMail?.sites[id];
  if(!site||typeof fifthStorySprite!=="function")return;
  const frame=el("div","sk-snapshot");
  const location=site.art||KONRON_SPOTS[site.spot].photo;
  frame.style.backgroundImage='linear-gradient(transparent 60%,#1710288c),url("'+location+'")';
  for(const [name,file] of [["mimi",fifthStorySprite("happy")],["friend","images/dragons/"+id+".png"]]){
    const pic=new Image();
    pic.alt="";pic.className="sk-snap-"+name;pic.src=file;
    frame.append(pic);
  }
  fx.classList.add("sk-met");
  fx.prepend(frame);
}
function _stalkWin() {
  const s = _stalk; if (!s || s.over) return; s.over = true;
  _scoutMeetD = s.d; _scoutMeetLoc = s.locId; _scoutSess = null;
  // The friendship is earned now, before the celebration. Reloading or
  // leaving during that animation must not erase a successful encounter.
  const receipt = _scoutCommitFriendship(s.d, s.report);
  if (!receipt) {
    const host = document.querySelector(".stalk-wrap"), owner = state.player;
    if (!host) return;
    if (s.talk) {
      s.talk.say = "まだ保存できません。ここで待っています。";
      _stalkTalkRender();
    }
    const retry = el("button", "field-retry sk-retry-friend", "仲間になった記録をもう一度保存");
    retry.onclick = () => {
      if (!retry.isConnected || state.player !== owner || _stalk !== s || state.ui.screen !== "scout") return;
      retry.remove();
      s.over = false;
      _stalkWin();
    };
    host.prepend(retry);
    retry.focus({preventScroll:true});
    return;
  }
  const reply = s.report && STALK_REPLIES[s.d.id]?.[1];
  if (s.talk) { s.talk.fx = "hit"; s.talk.say = reply || _skGi("🤝") + "心が つうじた！"; _stalkTalkRender(); }
  else {
    _stalkRender();
    const host = document.querySelector(".stalk-board");
    if (host) host.appendChild(el("div", "stalk-heart", "♡"));
  }
  // ★成立の当たり演出（ユーザー要望＝♡のあとにも射幸感を）。レア度の色で全画面が弾ける：
  //   閃光→色付きリング2連→♡の舞い→「なかよし成立！」。そのあと既存の成立ポップへ渡す。
  const tier = s.tier, d = s.d;
  setTimeout(() => {
    if (_stalk !== s || state.ui.screen !== "scout") return;
    const fx = el("div", "stalk-winfx " + STALK_TIER[tier].cls);
    fx.innerHTML =
      `<div class="swf-flash"></div><div class="swf-ring"></div><div class="swf-ring r2"></div>` +
      [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<i class="swf-h h${i}">♡</i>`).join("") +
      `<div class="swf-t">${_skGi("🤝")}なかよし成立！${STALK_TIER[tier].nm ? `<b class="swf-tier">${_skGi("✨")}${STALK_TIER[tier].nm}クラス</b>` : ""}</div>`;
    document.body.appendChild(fx);
    try { if (window.Sfx) Sfx.play(tier >= 2 ? "legendary" : "coin"); } catch (e) {}
    // ✨ミミのカットイン（js/paho_cutin.js）。既にある成立演出の**中に**入れる＝拍を増やさない。
    //   最後のコマが「目を開いてこちらを見る」なので、仲よくなれた瞬間の顔として収まる。
    //   完全に表示専用＝成立判定・レア度・報酬には一切さわらない。
    //   ★文字は入れない（ユーザー指定）。すぐ横で「🤝 なかよし成立！」が出ているので重なる。
    if (s.report) _stalkPortrait(fx, d.id);
    else if (typeof pahoCutin === "function") pahoCutin({ ms: 1400 });
    setTimeout(() => {
      fx.remove();
      if (_stalk !== s || state.ui.screen !== "scout") return;
      _stalk = null; _scoutWin(receipt, s.returnTo, s.report ? s : null);
    }, 1550);
  }, reply ? 1780 : 700);
}
function _stalkLose() {
  const s = _stalk; if (!s || s.over) return; s.over = true; s.flash = "flee";
  // 話しかけ中に👣が尽きた場合は、盤へ戻さずその場で飛び去らせる（画面がガタつかない）。
  if (s.talk) { s.talk.fx = "flee"; s.talk.say = _skGi("🍃") + "飛び去っていく……"; _stalkTalkRender(); }
  else _stalkRender();
  const locId = s.locId, cost = (scoutLocation(locId) || {}).cost || 0;
  const failed = s.alarm >= 3 ? "三度見つかってしまった！" : s.talk ? "話題が合う前に、竜が飛び去った" : "近づく前に、竜が飛び去った";
  const lesson = s.alarm >= 3 ? STALK_CAUSES[s.cause] : s.talk ? stalkTalkObservation(s.d.id, true) :
    "足跡を数えると24手。次は、待ったときの足印と明るい♡を見て、足場を一つ先に取ろう。";
  const notes = '<p>' + lesson + '</p>' + (STALK_FIELD[s.d.id] ? '<p><b>' + s.d.name + 'の観察</b><br>' + STALK_FIELD[s.d.id].note + '</p>' : '');
  setTimeout(() => {
    if (_stalk !== s || state.ui.screen !== "scout") return;
    _stalk = null;
    if (s.report) {
      const leave = s.returnTo || renderScout;
      showInfoPopup(failed, notes,
        () => leave(), { label: "ここで再挑戦", fn: () => {
          if (s.outing) return ScoutField.revisit(s.d.id,leave);
          const current = stalkReportTarget(s.d.id);
          if (current) _stalkStart(current.locId, current.d, stalkTier(current.locId, current.d.id), true, leave);
          else leave();
        } });
      return;
    }
    const canPay = (state.player.coins || 0) >= cost;
    showInfoPopup(failed, notes,
      () => renderScout());
    setTimeout(() => {
      const pop = document.querySelector(".mm-pop, .info-pop, .navpop");
      if (!pop || !canPay) return;
      const again = el("button", "navpop-go stalk-again", `${_skGi("🌾")} もういちど探す <small>${_skGi("🪙")}${cost.toLocaleString("ja-JP")}</small>`);
      again.onclick = () => {
        document.querySelectorAll(".mm-ov,.info-ov,.navpop-ov").forEach(o => o.remove());
        state.player.coins -= cost;
        if (typeof updateHeader === "function") updateHeader();
        state.player._scoutTrips = (state.player._scoutTrips || 0) + 1;
        if (typeof saveGame === "function") saveGame();
        _stalkRoll(locId);
      };
      pop.appendChild(again);
    }, 60);
  }, 950);
}

// ── 描画 ────────────────────────────────────────────────────────────────
function _stalkRender() {
  const s = _stalk; if (!s) return;
  state.ui.screen = "scout";
  let app = document.querySelector("#app");
  let wrap = app.querySelector(".stalk-wrap");
  if (!wrap) {
    app = beginScreen();
    wrap = el("div", "stalk-wrap");
    app.appendChild(wrap);
  }
  wrap.classList.toggle("sk-field", s.report);
  const home = app.querySelector(".topback");
  if (s.report && home && wrap.nextSibling !== home) app.append(home);
  // 盤を描き直すたびに竜を非表示に戻すと、連打中ほど向きが分からない。
  const last = s.turn > 0 && wrap.dataset.dragon === s.d.id ? wrap.querySelector(".stalk-drg-img") : null;
  const poses = last ? [last.parentNode,wrap.querySelector(".stalk-mimi")].map(d => {
    const style=getComputedStyle(d);
    return {left:style.left,top:style.top};
  }) : null;
  wrap.dataset.dragon = s.d.id;
  const plan = s.over ? null : stalkStep(s, 0, 0);
  const cw = 100 / STALK_COLS, chh = 100 / STALK_ROWS;
  let cells = "";
  for (let r = 0; r < STALK_ROWS; r++) for (let c = 0; c < STALK_COLS; c++) {
    const t = _stalkCell(c, r);
    const sight = _stalkSight(s, c, r);
    const vis = sight === "vis", shade = sight === "shade";
    // つぎ見られるマス（赤紫の縞）。⚠（つぎ見回し）のときも描く＝⚠の意味が縞の広がりで自明になる。
    const nvis = !vis && plan && _stalkSight(plan, c, r) === "vis";
    const canGo = !s.over && Math.abs(c - s.mimi.c) + Math.abs(r - s.mimi.r) === 1 && t !== "R" && !(c === s.drg.c && r === s.drg.r);
    // ♡＝竜の左右2マスだけ（顔の横に回り込む）。いま見えている側は薄い＝正面はダメ、が見える。
    const goal = t !== "R" && Math.abs(c - s.drg.c) === 1 && r === s.drg.r;
    const step = canGo && stalkStep(s, c - s.mimi.c, r - s.mimi.r);
    const sign = step && (step.reached ? "♡" : step.cause ? "！" : step.loss ? _skGi("⌛") : "·");
    const lookout = s.lookout && !s.glimpse && s.lookout[0] === c && s.lookout[1] === r;
    const landing = plan && (plan.drg.c !== s.drg.c || plan.drg.r !== s.drg.r) && c === plan.drg.c && r === plan.drg.r;
    cells += `<div class="stalk-cell${vis ? " vis" : ""}${shade ? " shade" : ""}${nvis ? " nvis" : ""}${canGo ? " go" : ""}${t === "B" ? " bushcell" : ""}${goal ? (vis ? " goal-off" : " goal") : ""}" data-c="${c}" data-r="${r}"` +
      ` style="left:${c * cw}%;top:${r * chh}%;width:${cw}%;height:${chh}%">` +
      (t === "B" ? `<img class="stalk-prop stalk-bush" src="${_stalkProp(_stalkGround(s), "bush")}" alt="">` : t === "R" ? `<img class="stalk-prop stalk-rock" src="${_stalkProp(_stalkGround(s), "rock")}" alt="">` : "") +
      (goal ? `<span class="stalk-goal-heart">${s.report && vis ? "×" : "♡"}</span>` : "") +
      (lookout ? '<span class="sk-lens">' + _skGi("📷", "camera") + '</span>' : "") +
      (landing ? '<span class="stalk-landing">' + _skGi("🐾") + '</span>' : "") +
      (sign ? '<span class="stalk-step-sign' + (step.cause ? ' danger' : '') + '">' + sign + '</span>' : "") +
      `</div>`;
  }
  const hidden = _stalkCell(s.mimi.c, s.mimi.r) === "B";
  const willFlip = plan && !plan.sweeping && !plan.sleeping && plan.drg.dir !== s.drg.dir;
  // ★状態ラベルは竜に張り付けず、盤の上の**専用の行**に出す。竜が盤の端にいると
  //   盤の overflow:hidden で切れて読めなかった（ユーザー指摘）。行の高さは固定＝ガタつかない。
  let status = "";
  if (s.sleeping) status += `<span class="stalk-badge stalk-zzz">${_skGi("💤")}<small>いねむり中</small></span>`;
  if (s.sweeping) status += `<span class="stalk-badge stalk-eyes">${_skGi("👀")}<small>見回し中！</small></span>`;
  if (!s.over && plan && plan.sweeping) status += `<span class="stalk-badge stalk-warn">${_skGi("⚠")}<small>つぎ 見回し</small></span>`;
  if (!s.over && plan && plan.sleeping) status += `<span class="stalk-badge stalk-next">${_skGi("💤")}<small>つぎ いねむり</small></span>`;
  if (!s.over && willFlip) status += `<span class="stalk-badge stalk-next">${_skGi(plan.drg.dir === 1 ? "↩" : "", "turnr")}<small>つぎ ふりむく</small></span>`;
  if (s.motion) status = '<span class="stalk-status-idle">' + s.motion + '</span>' + (plan && plan.sweeping ? '<span class="stalk-badge stalk-warn">次は見回し</span>' : willFlip ? '<span class="stalk-badge stalk-next">待つと反転</span>' : '');
  if (s.report && plan && !plan.loss && !plan.cause && !s.over) {
    // 赤い×で待った場合に、次の一歩で話せることを、隣まで来た子にだけ伝える。
    const beside = [-1,1].some(dx => Math.abs(s.drg.c + dx - s.mimi.c) + Math.abs(s.drg.r - s.mimi.r) === 1 &&
      _stalkSight(s, s.drg.c + dx, s.drg.r) === "vis" &&
      stalkStep(plan, s.drg.c + dx - s.mimi.c, s.drg.r - s.mimi.r)?.reached);
    if (beside) status = '<span class="stalk-status-idle">今は目が合うよ。じっとすると × → ♡</span>';
  }
  if (!status) status = `<span class="stalk-status-idle">${_skGi("🐾")} しずか……</span>`;
  wrap.innerHTML =
    `<div class="stalk-top">` +
      `<span class="stalk-name">${s.d.name}${STALK_TIER[s.tier].nm ? `<i class="stalk-tier ${STALK_TIER[s.tier].cls}">${_skGi("✨")}${STALK_TIER[s.tier].nm}</i>` : ""}</span>` +
      `<button class="stalk-help info-q" title="記号のいみ">？</button>` +
      `<span class="stalk-pips">${[0, 1, 2].map(i => `<i class="${i < s.alarm ? "on" : ""}">！</i>`).join("")}</span>` +
    `</div>` +
    // ★状態ラベルは盤の中に置かない＝専用の行（高さ固定）。竜が盤の端にいると
    //   盤の overflow:hidden でラベルが切れて読めなかった（ユーザー指摘）。
    `<div class="stalk-status">${status}</div>` +
    `<div class="stalk-board${s.flash === "alarm" ? " alarm" : ""}${s.flash === "flee" ? " flee" : ""}">` +
      _stalkScene(s) +
      `<div class="stalk-grid">${cells}</div>` +
      `<div class="stalk-drg${s.sweeping ? " sweeping" : ""}" style="left:${(s.drg.c + 0.5) * cw}%;top:${(s.drg.r + 0.62) * chh}%">` +
        // ★HD-2Dスプライトの素材は**右向きが標準**（草むら6頭を並べて実測）。左を向くときだけ反転。
        `<img class="stalk-drg-img${s.drg.dir === 1 ? " flip" : ""}" alt="">` +
        (s.flash === "alarm" ? `<span class="stalk-ex">！</span>` : "") +
      `</div>` +
      `<div class="stalk-mimi${hidden ? " hid" : ""}" style="left:${(s.mimi.c + 0.5) * cw}%;top:${(s.mimi.r + 0.72) * chh}%">` +
        (hidden ? `<img class="stalk-hidegrass" src="${_stalkProp(_stalkGround(s), "bush")}" alt="">` : "") +
      `</div>` +
    `</div>` +
    `<div class="stalk-foot"><span class="stalk-turn${STALK_TURNS - s.turn <= 5 ? " low" : ""}">${_skGi("👣")} ${STALK_TURNS - s.turn}</span>` +
      `<button class="stalk-wait">${_skGi("🐾")} じっとする${plan && plan.cause ? " · ！見つかる" : ""}</button></div>` +
    `<div class="stalk-legend"><span>一歩先の印　· 安全　！ 見つかる　♡ 話せる</span><span><i class="lg lg-nvis"></i>待つ場合の視界　${_skGi("🐾")} 竜の着地点</span></div>` +
    (s.cause || STALK_FIELD[s.d.id] ? '<p class="stalk-field-note">' + (s.cause ? STALK_CAUSES[s.cause] : STALK_FIELD[s.d.id].note) + '</p>' : '');
  if (s.lookout && window.ShinganAlbum?.lookout) {
    const slot = el("div", "sk-topic");
    if (s.glimpse) {
      const view = el("button", "sk-observe");
      view.type = "button";
      view.append(ShinganAlbum.lookout(s.d.id), document.createTextNode("写真を見る"));
      view.onclick = () => {
        const dlg = el("dialog", "sk-zoom");
        const close = el("button", "", "戻る");
        close.type = "button";close.onclick = () => dlg.close();
        dlg.append(ShinganAlbum.lookout(s.d.id),el("p","",stalkTalkObservation(s.d.id, true)),close);
        dlg.onclose = () => dlg.remove();
        wrap.append(dlg);dlg.showModal();
      };
      slot.append(view);
    } else {
      const point = el("button", "sk-mark-shot", _skGi("📷", "camera") + " 場所を見る");
      point.type = "button";
      point.onclick = () => {
        const square = wrap.querySelector(".sk-lens")?.closest(".stalk-cell");
        if (square) {
          square.classList.remove("sk-show");
          void square.offsetWidth;
          square.classList.add("sk-show");
        }
        _stalkBanner(wrap, "青いカメラのマスへ。着いたら自動で撮影", true);
      };
      slot.append(point);
    }
    wrap.querySelector(".stalk-foot").insertBefore(slot,wrap.querySelector(".stalk-wait"));
    const lens = el("span", "sk-shot-hint");
    lens.innerHTML = _skGi("📷", "camera") + (s.glimpse ? " 撮影済み　♡で話す" : s.outing ? " 撮影して♡へ" : " 青で写真　♡で話す");
    const line=wrap.querySelector(".stalk-legend span");
    line.textContent="ミミからなぞる　· 安全　！ 見つかる";
    wrap.querySelector(".stalk-legend").prepend(lens);
  }
  const face = wrap.querySelector(".stalk-drg-img");
  if (last?.classList.contains("on")) {
    last.classList.toggle("flip",s.drg.dir === 1);
    face.replaceWith(last);
  } else _scSpriteInto(face,s.d.id);
  if (poses && !s.over && !window.matchMedia("(prefers-reduced-motion:reduce)").matches) {
    const actors = [wrap.querySelector(".stalk-drg"),wrap.querySelector(".stalk-mimi")];
    actors.forEach((actor,i) => {
      const origin = poses[i];
      if (Math.abs(actor.offsetLeft-parseFloat(origin.left))+Math.abs(actor.offsetTop-parseFloat(origin.top)) > 1)
        actor.animate?.([origin, {left:actor.style.left,top:actor.style.top}], {duration:138,easing:"ease-out"});
    });
  }
  wrap.querySelector(".stalk-help").onclick = () => stalkShowHelp();
  _stalkBackButton(wrap,s);
  wrap.querySelector(".stalk-wait").onclick = () => stalkAct("wait");
  wrap.querySelectorAll(".stalk-cell.go").forEach(cell => {
    cell.onclick = () => stalkAct("move",
      parseInt(cell.getAttribute("data-c")) - s.mimi.c,
      parseInt(cell.getAttribute("data-r")) - s.mimi.r);
  });
  _stalkCoachMaybe(wrap);
  if (s.report && s.lookout) window.ScoutTrail?.mount(wrap, s);
  if (s.outing && s.turn === 0) wrap.querySelector('.stalk-status').textContent = "青いカメラで撮って、♡で合流しよう";
  if (s.film && s.photoFailed) window.ScoutField?.retry(wrap,s);
}

// ── 記号の一覧（？ボタン＝いつでも読める恒久の説明。1回きりのヒント頼みをやめる）──
function stalkShowHelp() {
  if (typeof showInfoPopup !== "function") return;
  const row = (ic, nm, tx, cls) => `<div class="stalk-hp-row"><span class="stalk-hp-ic${cls ? " " + cls : ""}">${ic}</span><div><b>${nm}</b><small>${tx}</small></div></div>`;
  // 草やぶ・岩は盤と同じ絵（いま居るロケの絵）で見せる＝記号と盤の見た目が一致する。
  const loc = _stalkGround(_stalk);
  const g = n => _skGi(n);
  showInfoPopup(g("🐾") + " しのびあしの記号",
    (_stalk?.lookout ? row(_skGi("🐾"), "道を試す", "ミミを押して、隣のマスを順に選ぼう。「進む」までは何度でもやり直せる。なぞって離すと、安全な道はそのまま歩く。") : "") +
    (_stalk?.lookout ? row(_skGi("🐾"), "仲間の先導", "顔を選ぶと、ひとっ飛びで行ける場所が光る。近道を使ってから青いカメラで撮ると、別の仲間に一度だけ交代できる。") : "") +
    (_stalk?.lookout ? row(_skGi("📷","camera"), "青いカメラ", "カメラのマスに入ると自動で一枚。" + (_stalk.outing ? "今回は撮ってから♡で合流しよう。" : "好きな話題を写真から探せる。撮らずに♡へ向かってもいい。")) : "") +
    row("· ！ ♡", "隣のマスへ移った結果", "·なら見つからない。！なら警戒が一つ増える。♡なら今すぐ話せる。" + g("⌛") + "は手数切れ。", "sk-glyph") +
    row('<i class="lg lg-vis"></i>', "黄色いマス", "竜から<b>いま見えている</b>。♡は今の視線で判定する") +
    row('<i class="lg lg-nvis"></i>', "縞と足印", "<b>じっとした場合</b>に新しく見える場所と竜の着地点。動く場合は隣のマスの印を見よう") +
    row('<i class="lg lg-shade"></i>', "こい緑のマス", "物かげの<b>緑は安全</b>。視界の中でも見えていない") +
    row(`<img src="${_stalkProp(loc, "bush")}" alt="">`, loc === "dock" ? "網籠" : "草やぶ", "入るとかくれられる（いる間は絶対みつからない）") +
    row(`<img src="${_stalkProp(loc, "rock")}" alt="">`, loc === "dock" ? "木箱" : "岩", "通れない。視線もさえぎる") +
    row("♡", "ゴール", "竜のよこ2マス。<b>見られていない側</b>から立てば「話しかけ」へ", "sk-glyph") +
    row(g("🗣"), "話しかけ", "♡のあと、話題を3つから選ぶ。<b>好きな話題は竜ごとに決まっている</b>。1回 " + g("👣") + "4") +
    row(g("🚫"), "グレーの話題", "この竜には<b>ハズレだった話題</b>。次に会っても消えたまま＝消去法で当てられる") +
    row(g("👀"), "見回し中", "この手は<b>全方位</b>が見えている。かげと" + g("🌾") + "だけが安全") +
    row(g("⚠"), "つぎ見回し", "次の手で" + g("👀") + "が来る予告。縞がその範囲") +
    row(g("💤"), "いねむり", "何も見えていない。近づくチャンス") +
    row(g("↩"), "つぎ ふりむく", "次の手で反対を向く予告") +
    row("！", "警戒", "みつかった回数。<b>3つで逃げられる</b>", "sk-glyph") +
    row(g("👣"), "のこり手数", "0になると竜は飽きて飛び去る"));
  // ★記号14項目は 390×700 に収まらない（実測 1216px）。中央寄せの .navpop-ov は
  //   はみ出しても**スクロールできない**＝上下が読めなくなるので、この一覧だけ内部スクロールへ。
  try {
    const ovs = document.querySelectorAll(".navpop-ov");
    const box = ovs.length ? ovs[ovs.length - 1].querySelector(".navpop") : null;
    if (box) box.classList.add("stalk-hp-pop");
  } catch (e) {}
}

// ── 教える層＝「その瞬間に1行だけ」大きく（読まれない説明カードは廃止）────
function _stalkBanner(wrap, msg, sticky) {
  const old = wrap.querySelector(".stalk-banner"); if (old) old.remove();
  if (_stalk?.report && wrap.querySelector(".stalk-status")) {
    const row = wrap.querySelector(".stalk-status");
    row.innerHTML = '<span class="sk-first">' + msg + '</span>';
    return;
  }
  const b = el("div", "stalk-banner", msg);
  (wrap.querySelector(".stalk-board") || wrap).appendChild(b);
  if (!sticky) setTimeout(() => b.remove(), 2600);
}
function _stalkCoachMaybe(wrap) {
  const s = _stalk, p = state.player;
  if (!s || s.over) return;
  if (!p._stalkCoach) {
    if (s.turn === 0 && s.report) { _stalkBanner(wrap, '竜の横の♡へ。青いカメラで好きな話題も分かるよ', true); return; }
    if (s.turn === 0) { _stalkBanner(wrap, '<i class="lg lg-go"></i> をタップで いどう', true); return; }
    if (s.report && s.turn === 1) { _stalkBanner(wrap, "竜の横へ。明るい♡で話せるよ。"); return; }
    if (s.turn === 1) { _stalkBanner(wrap, '<i class="lg lg-vis"></i> は 竜から<b>見えている</b>'); return; }
    if (s.turn === 2) {
      if (!s.report) _stalkBanner(wrap, "♡ （竜のよこ）に 立てたら <b>話しかけ</b>");
      p._stalkCoach = 1; if (typeof saveGame === "function") saveGame();
      return;
    }
    return;
  }
  _stalkEventTips(wrap);
}
function _stalkTip(wrap, msg) {
  const t = el("div", "stalk-tipmsg", msg);
  (wrap.querySelector(".stalk-board") || wrap).appendChild(t);
  setTimeout(() => t.remove(), 2600);
}
function _stalkEventTips(wrap) {
  const s = _stalk, p = state.player;
  if (!s) return;
  if (s.flash === "alarm" && !p._stalkTipAlarm) {
    p._stalkTipAlarm = 1; if (typeof saveGame === "function") saveGame();
    _stalkTip(wrap, "みつかった！　<b>！が3つ</b>で 逃げられちゃう");
  } else if (!s.sweeping && stalkStep(s, 0, 0).sweeping && (p._stalkTipSweep2 | 0) < 2) {
    // ★⚠の一言は2回まで出す（1回きりだと見逃したら終わり。実際テストが初回を消費して
    //   ユーザーに一度も出ていなかった）。恒久の説明は凡例の「⚠ つぎ見回し」が担う。
    p._stalkTipSweep2 = (p._stalkTipSweep2 | 0) + 1; if (typeof saveGame === "function") saveGame();
    _stalkTip(wrap, _skGi("⚠") + " ＝ つぎの手で <b>ぐるっと見回す</b>。" + _skGi("🌾") + "へかくれるか、はなれて！");
  }
}

// キー操作（任意）：矢印＝移動・スペース＝じっと
document.addEventListener("keydown", function (e) {
  if (!_stalk || _stalk.over || _stalk.talk) return;   // 話しかけ中は盤の操作を受けない
  if (state.ui.screen !== "scout" || !document.querySelector("#app .stalk-board") ||
      document.querySelector("dialog[open], .navpop-ov")) return;
  const k = e.key;
  if (window.ScoutTrail?.keys(_stalk,e)) return;
  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(k)) e.preventDefault();
  if (k === "ArrowUp") stalkAct("move", 0, -1);
  else if (k === "ArrowDown") stalkAct("move", 0, 1);
  else if (k === "ArrowLeft") stalkAct("move", -1, 0);
  else if (k === "ArrowRight") stalkAct("move", 1, 0);
  else if (k === " ") { e.preventDefault(); stalkAct("wait"); }
});
