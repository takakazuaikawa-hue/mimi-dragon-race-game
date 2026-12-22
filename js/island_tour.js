// =========================================================================
// island_tour.js — 島めぐりの「旅の手ざわり」（表示専用メタ・レースの数値に一切触れない）
// =========================================================================
// ① 場所を変えたら、まずその場所の絵を画面いっぱいに（大写し）。地名・見頃・道のり・同行者の一言を重ねる。
// ② 同行者のセリフをスポットごとに（data_island_scenes.js の ISLAND_SCENES）。無ければ今までの汎用台本へ落ちる。
// ③ 島の地図の詳細：全スポットに地図上の位置（KM_SPOT_POS）を持たせ、エリアの拡大地図に点で並べる。
//    「いまここ」の印と、今日歩いた道（足あと）を島全図に描く。
// ④ となりの景色へ：近い順に3か所、歩いて何分かを出して、そのまま移動できる。
// ⑤ 今日いっしょに歩く人を、おでかけの画面で選べる（おまかせ＝場所の分類ごとの案内役）。
// ★ui_konron_map.js の後に読み込む（_kmSpot 等はそちらのトップレベル let）。
// =========================================================================

// ── 地図上の位置（images/konron/island_map.webp に対する %・目で地形に合わせた）──
//   市街＝左の城塞の港町／瀑布＝左上の滝／レース場＝円形闘技場／竜舎林・ダコン湖＝中央のカルデラ湖と森／
//   温泉郷＝中央下の湯の段々／崖線＝右の断崖／南岸＝左下の白砂と下の黒い溶岩／漁村＝右下の入江の小屋／奥地＝上の霧の峰。
//   8つのレース走路は、それぞれの地域（滝・火口・湖・峡谷…）の上に置く＝走った土地を島の上で確かめられる。
const KM_SPOT_POS = {
  // 港町・市街
  mistra: [8, 46], kirimina: [17, 46], market: [21, 43], ohzuba: [26, 47], hotel: [12, 44], admin: [12, 36],
  mall: [24.5, 39], arcade: [20, 38], donryu: [22.5, 45.5], kachimeshi: [27, 44.5], makemeshi: [19, 47.5],
  lounge: [14, 40], yosou: [28.5, 48.5], cafe: [10, 42], patisserie: [15.5, 37.5], gelato: [17.5, 41],
  rooftoppool: [13, 42.2], lavasteak: [23, 42], kissaten: [9.5, 39.5], backbistro: [19, 40], oyakata: [25.5, 42.3],
  furununo: [21.5, 40.6], left_wing: [17, 35], ushiome_dora: [4.5, 50], wagashi: [22, 37], ura_bistro: [18.4, 38.4],
  neko_tsuji: [24, 36],
  // ルミナ瀑布
  lumina: [31.5, 30], lodge: [28, 25], ryujin_falls: [32, 21], tanada: [28, 33],
  // 聖龍レース場（＋8地域の走路）
  racecourse: [36, 50], tanryu: [33, 53], oshigoods: [37.5, 47], jogai: [33.5, 48], ennichi: [34.5, 56.5],
  yokukatown: [31.5, 51], amazake_chaya: [38.6, 51.8], backlot: [39.6, 48],
  rg_clock: [29, 42.5], rg_lumina: [34.5, 29], rg_rosso: [39.5, 55], rg_caldera: [44, 32], rg_mist: [55.5, 36],
  rg_vento: [76, 32], rg_notte: [43, 62], rg_lapan: [31, 58],
  // 竜舎林・ダコン湖
  ryusha: [45, 44], ryu_mizunomi: [47.5, 46.5], yakuso_sato: [42.5, 41], dakon: [50.5, 38],
  // ウロコトロ温泉郷
  uroko: [54, 60], jigoku_mushi: [60, 53], ashiyu_dori: [50, 64], hoshizora: [64, 57],
  // キビシス崖線
  kibishis: [83, 50], kazami_yagura: [88, 42], tsubasa_dana: [80, 57], hoshimi: [86, 35], hoshikuzu: [74, 47],
  // 南岸ビーチ
  sena: [34, 79], bangara: [57, 84], mango: [40, 70], shiranami: [22, 64], tsukikage: [50, 86.5], tsubo_roji: [44.5, 72.5],
  // ホシウオ村
  hoshiuo: [81, 69], ryoshimeshi: [85.5, 68], quaybar: [79, 74], suijo_ichi: [84.5, 75.5],
  // 奥地・霧の彼方（遠景のみ）
  dadake: [40, 22], susufuka: [52, 17], rondo: [53.5, 40.5], gwaruga: [88, 25], kyokai: [70, 19]
};
function kmSpotPos(id) {
  const p = KM_SPOT_POS[id]; if (p) return { x: p[0], y: p[1] };
  const a = (typeof _kmAreaOf === "function") ? _kmAreaOf(id) : null;
  return a ? { x: a.mx, y: a.my } : null;
}

// ── エリアに入った時の大写しの文と、同行者の一言（9エリア×7人）──
const ISLAND_AREA_SCENES = {
  city: { lead: "城壁の港町。霧の向こうから船が入り、石畳の路地に屋台の湯気が立つ。",
    with: { sake: "港の匂いを覚えておけ。迷ったら、潮の方へ歩けば帰れる。", mizu: "島じゅうの物と人が、いったんここを通るのよ。……流れが見えるでしょう？",
      sumika: "ミミ様、市街は路地が細かく分かれております。はぐれたら大翼通りへ。", makura: "港町って音がいいんだよね。鐘、呼び込み、カモメ。全部入れたい！",
      celestia: "上から見ると、この町は貝殻みたいな形なんだよ。ぐるっと巻いてるの。", poro: "ポロが鼻をひくひくさせて、屋台の並ぶ路地のほうへ首を伸ばした。",
      solo: "わあ……石の壁に、旗がいっぱい。どの路地から歩こう……！" } },
  falls: { lead: "密林を割って、白い水が落ちてくる。谷じゅうに水音がこだまする、島の水の始まり。",
    with: { sake: "竜は水音で落ち着く。うるさいくらいがちょうどいい。", mizu: "この水が棚田を回って、最後は湾に戻るの。島の家計簿の一行目ね。",
      sumika: "足もとが濡れております。ミミ様、手すりの内側をお歩きください。", makura: "滝の音、マイク割れそう。……いや、割れてもいいかこれは。",
      celestia: "ここ、何回来ても音が違うんだ。水って、同じ顔をしないから。", poro: "ポロが水しぶきに目をつむって、ぶるっと首を振った。",
      solo: "空気が冷たくて、甘い……！　これが滝の匂いなんですね。" } },
  race: { lead: "火山を背にした円形の観戦席。旗が鳴り、歓声が石の壁に丸くたまる、島の熱の中心。",
    with: { sake: "走路の土を見ろ。今日の脚は、ここに全部書いてある。", mizu: "あたくしの職場みたいなものよ。数字が、いちばん速く動く場所。",
      sumika: "観戦席の入口は三つございます。混む前に、北の門からどうぞ。", makura: "ここはあたしのホーム！　歓声の反響、何回聞いても鳥肌立つ。",
      celestia: "賭場の音って、どこの国でも似てるんだ。……ここのは、ちょっと明るいね。", poro: "ポロが歓声に耳をぴんと立てて、ミミの足にぴたりとくっついた。",
      solo: "地面が、どどどって鳴ってる……！　胸までひびきますっ。" } },
  sanctum: { lead: "火山のふもとの深い森と、霧をまとった湖。竜たちが眠り、人が声をひそめる場所。",
    with: { sake: "ここでは声を落とせ。竜は耳がいい。", mizu: "値札のつかない場所って、島にもちゃんと残ってるのね。……いいことだわ。",
      sumika: "この先は竜の領分です。わたくしたちは、道の内側だけを歩きます。", makura: "……ここは配信しない。たぶん、しちゃいけない場所だよね。",
      celestia: "湖の向こう、見えない？　……そっか。見えないなら、そのほうがいいよ。", poro: "ポロが森の奥をじっと見つめて、小さく、くるる、と喉を鳴らした。",
      solo: "しーん、としてる……。木の葉っぱが、ぜんぶこっちを見てるみたい。" } },
  onsen: { lead: "湯けむりの立つ青い湯の段々。火山の熱が、島でいちばんやわらかい時間に変わる。",
    with: { sake: "竜も湯治に来る。脚の熱を抜くには、ここがいちばんだ。", mizu: "火山の熱を、いちばん上手にお金に変えたのがここよ。……入ればわかるわ。",
      sumika: "手ぬぐいと浴衣はご用意しております。ミミ様、ごゆっくり。", makura: "湯けむりフィルター、天然でこれ。何撮っても雰囲気出るじゃん。",
      celestia: "旅の終わりにいつも温泉を探すの。……ここは、途中で来たくなる湯だね。", poro: "ポロが湯けむりの匂いをかいで、しっぽを大きくぶんぶん振った。",
      solo: "あったかい湯気……！　もう、溶けちゃいそうです。" } },
  cliff: { lead: "海へまっすぐ落ちる断崖。下から吹き上がる風に、翼の竜が乗っていく。空がいちばん近い場所。",
    with: { sake: "崖の風は下から来る。帽子は手で押さえておけ。", mizu: "ここは、何も売ってないのよ。……だから人が来るの。あはん。",
      sumika: "柵の外へは出ないでくださいませ。ミミ様の分の書類は、増やしたくありません。", makura: "高っ！　広角でも入りきんない。こういうの、肉眼最強なんだよね。",
      celestia: "高いところ、好きなんだ。……世界が、ちゃんと小さく見えるから。", poro: "ポロが風に向かって翼をひろげ、ちょっとだけ浮いて、すぐ降りた。",
      solo: "風が、下から……！　髪の毛、ぜんぶ空に持っていかれそうですっ。" } },
  beach: { lead: "白い砂と青い浅瀬、その先に黒い溶岩。南の海は、明るさと荒々しさが隣りあう。",
    with: { sake: "砂は脚にいい。竜も人も、ここで歩き方を思い出す。", mizu: "白い浜と黒い浜。同じ島なのに、来る人がまるで違うのよ。",
      sumika: "日差しが強うございます。ミミ様、日除けをお忘れなく。", makura: "海の青、彩度いじってないからね！　これ素だからね！",
      celestia: "裸足で歩くと、島の温度がわかるよ。……ほら、脱いでみたら？", poro: "ポロが波打ちぎわまで走って、波が来た瞬間に全力で逃げてきた。",
      solo: "海が、透けてる……！　足もとの砂まで見えますっ。" } },
  fishing: { lead: "入江に寄りそう茅葺きの小屋と、干された網。観光地の奥にある、島の暮らしの朝。",
    with: { sake: "竜の餌の魚は、ここから来る。礼を言っておけ。", mizu: "島の台所はここ。値段の始まりは、いつも浜なのよ。",
      sumika: "村の方々は朝が早いので、昼過ぎには静かになります。お声はやさしめに。", makura: "生活の音ってエモいよね。網を干す音とか、ずっと聞いてられる。",
      celestia: "賭場のない町って、落ち着くんだ。……わたし、こういうとこで育ちたかったな。", poro: "ポロが干物の列をじっと見上げて、よだれを一滴たらした。",
      solo: "潮の匂いが濃い……。ここの人たちの毎日の場所なんですね。" } },
  okuchi: { lead: "霧の向こうに、峰と古い道が見え隠れする。地図には載るが、踏み込む者のいない島の奥。",
    with: { sake: "ここから先は、見るだけだ。道は霧が決める。", mizu: "あそこには、あたくしの物差しが届かないの。……少し悔しいわね。",
      sumika: "奥地は、自治庁の管轄の外でございます。眺めるだけにいたしましょう。", makura: "霧で何も映んない。……でも、映んないのが正解な気がする。",
      celestia: "奥のほうはね、急がないほうがいいよ。向こうから見せてくれる日がある。", poro: "ポロが霧の奥へ鼻を向けて、毛をふわっと逆立てた。",
      solo: "霧の向こうに、何かある……。でも、今日はここから見るだけ。" } }
};

// ── 同行者 ──────────────────────────────────────────────
const KM_TOUR_PARTY = ["sake", "mizu", "sumika", "makura", "celestia", "poro"];
const KM_TOUR_NAME = { sake: "サケ", mizu: "ミズ", sumika: "スミカ", makura: "マクラ", celestia: "セレスティア", poro: "ポロ", mimi: "ミミ", narrator: "" };
const KM_TOUR_COLOR = { sake: "#c2603a", mizu: "#3f7fd0", sumika: "#6ac06a", makura: "#caa44a", celestia: "#9a6ad0", poro: "#e08a3a", mimi: "#ff8fb6" };
function _kmTourMet(k) {
  try {
    if (k === "poro") return typeof poroFound === "function" && !!poroFound();
    return typeof advisorMet === "function" && advisorMet(k);
  } catch (e) { return false; }
}
function kmTourPartyAvailable() { return KM_TOUR_PARTY.filter(_kmTourMet); }
// 選択：state.player.tourCompanion ＝ "auto"（既定）| "solo" | 人物キー。
//   未設定なら探索手帖で選んだ相手（discoveryCompanion）を引き継ぐ。
function kmTourChoice() {
  const p = state.player || {};
  let c = p.tourCompanion;
  if (!c && p.discoveryCompanion) c = p.discoveryCompanion;
  if (!c) c = "auto";
  if (c !== "auto" && c !== "solo" && !_kmTourMet(c)) c = "auto";
  return c;
}
// その場所で一緒にいる人（null＝ひとり）。おまかせ＝分類の案内役（会えていなければひとり）。
function kmTourCompanion(cat) {
  const c = kmTourChoice();
  if (c === "solo") return null;
  if (c !== "auto") return c;
  const g = (typeof KM_GUIDE !== "undefined" && KM_GUIDE[cat]) || null;
  return (g && _kmTourMet(g)) ? g : null;
}
function kmTourSetChoice(c) {
  state.player.tourCompanion = c;
  // 探索手帖の同行と食い違わないよう、手帖が扱える相手ならそちらにもそろえる
  if (["solo", "sake", "sumika", "mizu", "poro"].indexOf(c) >= 0) state.player.discoveryCompanion = c;
  if (typeof saveGame === "function") saveGame();
}

// ── 現在地・足あと・訪問回数（state.player.kurashi に置く＝既存の観光台帳と同じ箱）──
function _kmTourKz() { const p = state.player; return p.kurashi || (p.kurashi = {}); }
function kmTourHere() { try { return _kmTourKz().here || null; } catch (e) { return null; } }
function kmTourTrail() {
  try {
    const kz = _kmTourKz(), day = (typeof _kmDayKey === "function") ? _kmDayKey() : 0;
    if (!kz.trail || kz.trail.day !== day) return [];
    return kz.trail.ids || [];
  } catch (e) { return []; }
}
function kmTourVisits(id) { try { return ((_kmTourKz().visits) || {})[id] || 0; } catch (e) { return 0; } }
function _kmTourRecord(id) {
  const kz = _kmTourKz(), day = (typeof _kmDayKey === "function") ? _kmDayKey() : 0;
  const prev = kz.here || null;
  kz.here = id;
  if (!kz.trail || kz.trail.day !== day) kz.trail = { day: day, ids: [] };
  const ids = kz.trail.ids;
  if (ids[ids.length - 1] !== id) ids.push(id);
  if (ids.length > 24) ids.splice(0, ids.length - 24);
  const v = kz.visits || (kz.visits = {});
  v[id] = (v[id] || 0) + 1;
  kmTourRememberOuting(id);
  if (typeof saveGame === "function") saveGame();
  return prev;
}

// 道中で合流して、今いる場所で話した場合も二人の思い出に残す。訪問を重ねて数えない。
function kmTourRememberOuting(id) {
  const kz = _kmTourKz();
  const spot=typeof KONRON_SPOTS!=="undefined" && KONRON_SPOTS[id];
  if (kz.here===id && spot && kmTourCompanion(spot.cat)==="celestia" && typeof chapterRead==="function" && chapterRead("5")
      && !state.player.shingan?.festival?.active?.receipt && !state.player.flags?.gameCleared) {
    const trips=Array.isArray(kz.finaleOutings)?kz.finaleOutings:[];
    // 旧セーブに残る最後の一か所も引き継ぐ。場所ごとに直近の一枚だけ。
    if(!trips.length&&kz.finaleWalkId&&kz.finaleWalkId!==id)trips.push({id:kz.finaleWalkId,outfit:kz.finaleWalkOutfit});
    kz.finaleWalk=spot.name;
    kz.finaleWalkId=id;
    if(typeof fifthStoryOutfit==="function")kz.finaleWalkOutfit=fifthStoryOutfit(state.player);
    kz.finaleOutings=trips.filter(row=>row?.id!==id).concat({id,outfit:kz.finaleWalkOutfit}).slice(-Object.keys(KONRON_SPOTS).length);
  }
}

// ── 道のり（地図上の距離から、歩き／竜車のおおよその時間）──
function kmTourDist(a, b) {
  const p = kmSpotPos(a), q = kmSpotPos(b); if (!p || !q) return null;
  return Math.hypot(p.x - q.x, (p.y - q.y) * 0.67);
}
function kmTourRoute(fromId, toId) {
  const d = kmTourDist(fromId, toId); if (d == null) return null;
  const s = KONRON_SPOTS[toId] || {};
  // ic＝文字の記号（しおりのお題の判定が "🐉" を見る＝変えない）／g＝画面に出す gi の名前
  if (s.cat === "okuchi") return { ic: "🌫️", g: "fog", tx: "霧の道の手前まで", min: 0 };
  if (d < 2) return { ic: "👣", g: "pin", tx: "すぐそこ", min: 1 };
  if (d < 9) { const m = Math.max(2, Math.round(d * 1.5)); return { ic: "🚶", g: "footprints", tx: "歩いて" + m + "分", min: m }; }
  const m = Math.round(d * 0.5 + 6);
  return { ic: "🐉", g: "wind", tx: "竜車で" + m + "分", min: m };
}

// ── いまが見頃か（スポットの time に、いまの時間帯のことばが入っているか）──
function kmTourInSeason(s) {
  try {
    const t = (s && s.time) || ""; if (!t || t === "—") return false;
    const h = new Date().getHours();
    const words = h < 5 ? ["深夜", "夜"] : h < 10 ? ["朝", "早朝"] : h < 12 ? ["昼前", "午前", "朝〜昼"] : h < 15 ? ["昼", "午後", "昼すぎ"]
      : h < 18 ? ["夕", "午後", "レース後"] : h < 22 ? ["夜", "宵", "夕〜夜"] : ["夜", "深夜"];
    return words.some(w => t.indexOf(w) >= 0);
  } catch (e) { return false; }
}

// ── 台詞の取り出し ──────────────────────────────────────
function _kmScene(id) { return (typeof ISLAND_SCENES !== "undefined" && ISLAND_SCENES[id]) || null; }
// 大写しに添える一言 {s, t}。初回＝相手の一言（無ければミミ）／再訪＝again を日替わりで。
function kmTourBubble(id, first) {
  const sc = _kmScene(id); if (!sc) return null;
  const s = KONRON_SPOTS[id] || {};
  const g = kmTourCompanion(s.cat);
  const w = sc.with || {};
  if (!first && sc.again && sc.again.length) {
    const n = kmTourVisits(id);
    if (n % 2 === 0 && g && w[g]) return { s: g, t: w[g][0] };
    return { s: "mimi", t: sc.again[n % sc.again.length] };
  }
  if (g && w[g]) return { s: g === "poro" ? "narrator" : g, t: w[g][0] };
  if (w.solo && w.solo[0]) return { s: "mimi", t: w.solo[0] };
  return null;
}
// その場所と相手の会話（ISLAND_SCENES があればスポット固有。無ければ null＝呼び出し側が汎用台本へ）。
function kmTourArrivalScript(id, s) {
  const sc = _kmScene(id); if (!sc) return null;
  const bg = s.photo;
  const g = kmTourCompanion(s.cat);
  const guide = (typeof KM_GUIDE !== "undefined" && KM_GUIDE[s.cat]) || null;
  const toLine = r => {
    const o = { s: r[0], t: r[1] };
    if (r[0] === "mimi") o.e = r[2] || "default";
    return o;
  };
  let lines = [];
  if (g && g === guide && sc.guide && sc.guide.length) {
    lines = sc.guide.map(toLine);
  } else if (g && sc.with && sc.with[g]) {
    const w = sc.with[g];
    lines = [{ s: g === "poro" ? "narrator" : g, t: w[0] }, { s: "mimi", t: w[1], e: "smile" }];
  } else if (sc.with && sc.with.solo) {
    lines = sc.with.solo.map(t => ({ s: "mimi", t: t, e: "smile" }));
  }
  if (!lines.length) return null;
  // look（目に飛びこむ一点）は大写しで出しているので、会話には重ねない
  lines[0].bg = bg;
  return lines;
}

// ── 大写し（全画面）──────────────────────────────────────
//   opt: { img, fallback, kicker, name, sub, line, badges[], route:{from,ic,tx}, bubble:{s,t}, first }
//   絵をタップすればそのまま散策。相手に声をかけた時だけ会話を始める。
let _kmRevealP = null;
function kmReveal(opt) {
  document.querySelectorAll(".kmr").forEach(v => { if(v.dismiss) v.dismiss(); else v.remove(); });
  const previous = document.activeElement;
  const esc = v => String(v == null ? "" : v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ov = document.createElement("div");
  ov.className = "kmr" + (opt.first ? " kmr--first" : "");
  const b = opt.bubble;
  const bName = b ? (KM_TOUR_NAME[b.s] || "") : "";
  ov.innerHTML =
    `<div class="kmr-photo"><img class="kmr-img" src="${esc(opt.img)}" alt="" decoding="async"></div>` +
    `<div class="kmr-shade"></div>` +
    (opt.route ? `<div class="kmr-route"><span class="kmr-route-from">${esc(opt.route.from)}</span><i class="kmr-route-line"></i>` +
      `<span class="kmr-route-mode">${_kmTourGi(opt.route.g) || opt.route.ic} ${esc(opt.route.tx)}</span><i class="kmr-route-line"></i><span class="kmr-route-to">${esc(opt.name)}</span></div>` : "") +
    `<div class="kmr-tx">` +
      `<div class="kmr-kicker">${opt.kicker || ""}</div>` +
      `<h2 class="kmr-name">${esc(opt.name)}</h2>` +
      (opt.badges && opt.badges.length ? `<div class="kmr-badges">${opt.badges.map(x => `<span class="kmr-badge${x.cls ? " " + x.cls : ""}">${x.t}</span>`).join("")}</div>` : "") +
      (opt.line ? `<p class="kmr-line">${esc(opt.line)}</p>` : "") +
      (b && b.t ? `<div class="kmr-bubble" style="--bc:${KM_TOUR_COLOR[b.s] || "#bbb"}">${bName ? `<b>${esc(bName)}</b>` : ""}<span>${esc(b.t)}</span></div>` : "") +
      '<div class="kmr-buttons">' +
      (opt.talk ? '<button type="button" class="kmr-visit">'+ opt.talk.label +'</button>' : '') +
      `<button type="button" class="kmr-tap">${esc(opt.next || (opt.talk ? "ここで過ごす" : "先へ進む"))} ▸</button></div>` +
    `</div>`;
  const img = ov.querySelector(".kmr-img");
  if (opt.focus) img.style.objectPosition = opt.focus;
  img.onerror = () => { if (opt.fallback && img.getAttribute("src") !== opt.fallback) img.src = opt.fallback; else ov.classList.add("kmr--noimg"); };
  document.body.appendChild(ov);
  try { if (typeof Sfx !== "undefined" && Sfx.play) Sfx.play("whoosh"); } catch (e) {}
  const t0 = Date.now();
  const trip = new Promise(resolve => {
    let closing = false;
    const finish = act => {
      ov.remove();
      if (_kmRevealP === trip) _kmRevealP = null;
      previous?.focus?.({preventScroll:true});
      resolve();
      if (act) act();
    };
    ov.dismiss = () => { ov.dismiss=null; ov.onclick=null; closing=true; finish(); };
    ov.onclick = event => {
      // 登場時の連打は背景だけ止める。もう見えている二つの行き先はすぐ受け付ける。
      if (closing || (!event.target.closest(".kmr-buttons button") && Date.now() - t0 < 350)) return;
      closing = true;
      ov.classList.add("kmr--out");
      const act = event.target.closest(".kmr-visit") ? opt.talk?.open : null;
      setTimeout(() => { if (ov.isConnected) finish(act); }, 320);
    };
    ov.querySelector(".kmr-tap").focus({preventScroll:true});
  });
  _kmRevealP = trip;
  requestAnimationFrame(() => ov.classList.add("kmr--in"));
  return trip;
}
// 大写しが閉じ、到着の会話（Dialogue）も終わってから fn。手渡し・予兆・空の幕・判の演出は、これで会話のあとに並ぶ。
function kmAfterTalk(fn, delay) {
  kmAfterReveal(() => {
    let n = 0;
    const tick = () => {
      const talking = !!document.querySelector(".dlg-overlay:not(.hidden)");
      if (talking && n++ < 400) { setTimeout(tick, 300); return; }
      setTimeout(fn, delay == null ? 250 : delay);
    };
    setTimeout(tick, 350);   // 到着の会話が始まる（大写しが閉じて0.25秒後）のを待ってから見張る
  }, 0);
}
// 大写しが開いていれば、閉じてから fn（到着の会話を重ねないため）
function kmAfterReveal(fn, delay) {
  const run = () => setTimeout(fn, delay == null ? 200 : delay);
  if (_kmRevealP) _kmRevealP.then(run); else run();
}

function _kmTourKicker(area, s) {
  const c = (typeof KM_CATS !== "undefined" && KM_CATS[s.cat]) || { ic: "", name: "", color: "#888" };
  return `${_kmTourGi("pin")} 崑崙島 › ${area ? _kmTourAreaGi(area) + " " + area.name : ""}<span class="kmr-kicker-cat" style="--kc:${c.color}">${_kmTourGi(c.ic)}${c.name}</span>`;
}

// ── 移動の入口（地図のチップ・点・となりの景色・今日の一枚・ほかの画面から）──
//   open でない（鍵のかかった）場所は大写しを出さずに、詳細（解放条件）を出すだけ。
// 絶景に立ち寄った人が日暮れの展望台を選んだときだけ。取材の途中で場所を変えない。
function kmCanVisitLookout() {
  return typeof castStrangerSeen === "function" && chapterRead("4") && !chapterRead("5") &&
    !castStrangerSeen() && typeof maybeStrangerVista === "function" && _kmSpotOpen(KONRON_SPOTS.kibishis);
}
function kmVisitLookout() {
  if (!kmCanVisitLookout() || window.Dialogue?.isOpen?.()) return;
  if (state.ui.screen !== "konron_map" || _kmSpot !== "kibishis") {
    if (!kmGotoSpot("kibishis",{evening:true, deferGift:true})) return;
  }
  if (maybeStrangerVista()) document.querySelectorAll(".jl-lookout").forEach(b=>b.remove());
}
function kmMoveTo(id, opt) {
  opt = opt || {};
  window.IslandWays?.show("map");
  const s = KONRON_SPOTS[id]; if (!s) return;
  const area = _kmAreaOf(id);
  _kmArea = area ? area.id : null; _kmSpot = id;
  const open = _kmSpotOpen(s);
  let prev = null, first = false;
  // 「いまここ」の帯から戻るだけ（quiet）は、着いた扱いにしない（訪問回数・お題・足あとを増やさない）
  if (open && !opt.quiet) {
    first = kmTourVisits(id) === 0;
    prev = _kmTourRecord(id);
  }
  const directed = !!(opt.play || opt.bay || opt.deferGift || opt.finding || opt.care || opt.observeId || opt.inspectionId || opt.mail || opt.serial || opt.picture || opt.meal || opt.life);
  _kmRenderPanel({directed});
  const stage = document.querySelector(".km-stage");
  if (stage) { _kmMarkSel(stage); kmTourDrawIsland(stage); }
  kmTourUpdateHereBar();
  if (open && !opt.quiet && !opt.evening) {
    const route = (prev && prev !== id) ? kmTourRoute(prev, id) : null;
    const badges = [];
    const subject = first && Object.keys(window.IslandMail?.sites || {}).find(d =>
      window.IslandMail.sites[d].spot === id && window.ScoutField?.read(state.player, d));
    badges.push(subject ? { t: commentaryName(subject) + "を撮った場所" }
      : first ? { t: "はじめての場所", cls: "new" } : { t: (kmTourVisits(id)) + "回目" });
    if (kmTourInSeason(s)) badges.push({ t: _kmTourGi("sparkles") + " いまが見頃", cls: "season" });
    else if (s.time && s.time !== "—") badges.push({ t: "見頃 " + s.time });
    const sc = _kmScene(id);
    const omen = !directed && typeof storyOmenPending === "function" && storyOmenPending();
    const story = omen && typeof storyOmenSpot === "function" && storyOmenSpot(omen.ch) === id;
    const night = story && id === "kibishis" && omen.ch === "5";
    const talk = !directed && !story && typeof _kmSpotTalk === "function" && _kmSpotTalk(id,s,true);
    if (night) badges.splice(1);
    kmReveal({
      img: night ? "images/story/late/kibishis_lights.webp" : s.photo || s.gourmet || (area ? "images/konron/area_" + area.id + ".webp" : ""),
      fallback: area ? "images/konron/area_" + area.id + ".webp" : "",
      kicker: _kmTourKicker(area, s), name: s.name, badges: badges,
      focus: id === "kazami_yagura" ? "84% center" : id === "kibishis" && !night ? "64% center" : "",
      line: night ? "もうすぐ夜のレースが始まる。崖の下から、かすかに拍手が聞こえた。" :
        (!directed && !first && sc?.again?.length) ? sc.again[(kmTourVisits(id)-2) % sc.again.length] : sc?.look || s.line,
      route: route ? { from: (KONRON_SPOTS[prev] || {}).name || "", ic: route.ic, g: route.g, tx: route.tx } : null,
      talk, first,
      bubble: directed || story || first || talk ? null : kmTourBubble(id, first),
      next: night ? "柵の方へ歩く" : story && omen.ch === "3" ? "窓口のそばへ" :
        story && omen.ch === "4" ? "観客席の階段を上がる" : opt.playAction ? opt.playAction : opt.bay ? (id==="mistra"?"桟橋の端へ":"みすとの窓ぎわへ") : opt.finding ? "前の発見を見返す" :
        opt.care ? (id==="market"?"水を待つ屋台へ":"水番のところへ") : opt.preview ? "取材の下見をする" : opt.life ? "アヤのところへ" : opt.meal ? "この一皿を見る" : opt.serial ? "取材する場所へ" :
        opt.rondo || opt.mailAction || opt.pencil || (opt.picture ? "カメラを構える" : opt.inspectionId ? "予想を確かめる" : opt.observeId ? "手掛かりを見る" : "")
    });
    // 撮影、投げ始める前の構え、料理の詳細まで。撮影・投稿・購入や手掛かりの発見は本人に任せる。
    if ((opt.picture && !opt.pencil) || opt.mail || opt.meal) {
      const owner = state.player, panel = document.getElementById("km-panel");
      const target = panel && (opt.mail ? panel.querySelector(".am-local .am-invite") :
        opt.meal ? Array.from(panel.querySelectorAll("button.km-eat")).find(b=>b.dataset.meal===opt.meal) :
        panel.querySelector(".km-shoot-btn"));
      if (target && (!opt.mail || target.dataset.mail===opt.mail)) kmAfterReveal(() => {
        if (!target.isConnected || state.player!==owner || _kmSpot!==id || state.ui.screen!=="konron_map") return;
        if (document.querySelector(".kmr,dialog[open],.dlg-overlay:not(.hidden),.navpop-ov,.ipg,.pg-modal")) return;
        target.focus({preventScroll:true});
        target.click();
      },0);
    }
    // ★島あそび・予兆は、大写しを作った「あと」に呼ぶ（先に呼ぶと「大写しが閉じるまで待つ」が効かず、会話の順番が逆になる）
    try { kmTourPlayArrive(id, s, { first: first, prev: prev, companion: kmTourCompanion(s.cat), deferGift:directed, play:opt.play, requestGift:opt.requestGift }); } catch (e) {}
    // 竿を借りると選んだ人に同じお願いを二度押させない。糸を垂らす、一品を選ぶ、会話相手を選ぶのは本人。
    if(opt.play && window.IslandWays){
      const panel=document.getElementById("km-panel"),visitor=state.player;
      const selector=opt.requestGift ? '.jl-local-gift[data-game="'+opt.play+'"]' :
        ["fishing","omiyage"].includes(opt.play) && IslandWays.selector(opt.play);
      const btn=selector&&panel?.querySelector(selector);
      if(btn) kmAfterReveal(()=>{
        if(!btn.isConnected||visitor!==state.player||state.ui.screen!=="konron_map"||_kmSpot!==id||
          window.Dialogue?.isOpen?.() || document.querySelector(".kmr,.ips,.ipg,.navpop-ov,dialog[open]"))return;
        btn.click();
      },20);
    }
  }
  const targetPanel=document.getElementById("km-panel"),owner=state.player;
  setTimeout(() => {
    if (_kmSpot !== id || state.player!==owner || state.ui.screen!=="konron_map" || !targetPanel?.isConnected) return;
    const p = document.getElementById("km-panel");
    if(p!==targetPanel)return;
    if (p?.closest("details")) p.closest("details").open = true;
    if(opt.play){
      const selector=window.IslandWays?.selector(opt.play);
      const btn=p.querySelector(".jl-local-gift") || (selector && p.querySelector(selector));
      if(btn){btn.classList.add("jl-arrived");btn.scrollIntoView({block:"center",behavior:"instant"});return;}
    }
    if(opt.bay&&p){
      const promise=p.querySelector(".bp-offer");
      if(promise){
        promise.scrollIntoView({block:"center",behavior:"instant"});
        promise.querySelector("button")?.focus({preventScroll:true});return;
      }
    }
    if(opt.care||opt.finding){
      const dest=opt.care?p.querySelector(id==="market"?".care-market":".care-offer"):
        Array.from(p.querySelectorAll(".id-found-local")).find(el=>el.dataset.finding===opt.finding);
      if(dest){
        if(opt.finding)dest.open=true;
        dest.classList.add("jl-arrived");
        dest.scrollIntoView({block:dest.offsetHeight>window.innerHeight-95?"start":"center",behavior:"instant"});
        return;
      }
    }
    if(p && (opt.serial || opt.picture || opt.meal || opt.life)) {
      const dest = opt.life ? p.querySelector(".km-life-host .island-life") :
        opt.serial ? p.querySelector(".km-serial") : opt.picture ? p.querySelector(".km-shoot-btn") :
        Array.from(p.querySelectorAll(".km-eat[data-meal]")).find(el => el.dataset.meal === opt.meal);
      if (dest) {
        const folded = dest.closest("details");
        if (folded) folded.open = true;
        dest.classList.add("jl-arrived");
        dest.scrollIntoView({block:opt.life?"start":"center",behavior:"instant"});
        return;
      }
    }
    if(opt.mail&&p){
      const play=p.querySelector('.am-local .am-invite');
      if(play?.dataset.mail===opt.mail){play.scrollIntoView({block:'center'});return;}
    }
    if(opt.observeId&&p){
      const clue=Array.from(p.querySelectorAll('[data-observe]')).find(el=>el.dataset.observe===opt.observeId);
      if(clue){clue.classList.add("jl-arrived");clue.scrollIntoView({block:'center',behavior:'instant'});return;}
    }
    const observation = opt.inspectionId && p && Array.from(p.querySelectorAll('.id-inspection,.id-practice')).find(el => el.dataset.case === opt.inspectionId);
    if (observation) { observation.scrollIntoView({block:"center"}); return; }
    if (p) _kmShowMapPanel(p);
  }, 60);
}
// 現地の写真の上にある「地区の地図」「今日の足あと」まで、現在地の帯の下に出す。
function _kmShowMapPanel(panel){
  const actions=panel.parentElement?.querySelector(".iw-actions");
  const bar=document.querySelector(".kmh-bar");
  (actions||panel).scrollIntoView({behavior:"instant",block:"start"});
  scrollPlayAreaBy(-(bar?.offsetHeight?bar.offsetHeight+10:8));
}
function kmMoveToArea(areaId) {
  window.IslandWays?.show("map");
  const a = KONRON_AREAS.find(x => x.id === areaId); if (!a) return;
  if (a.spots.length === 1) { kmMoveTo(a.spots[0]); return; }
  const changed = _kmArea !== areaId || !!_kmSpot;
  _kmArea = areaId; _kmSpot = null;
  _kmRenderPanel();
  const stage = document.querySelector(".km-stage"); if (stage) _kmMarkSel(stage);
  if (changed) {
    const sc = ISLAND_AREA_SCENES[areaId] || {};
    const g = (function () { const c = kmTourChoice(); if (c === "solo") return null; if (c !== "auto") return c; return null; })();
    const w = sc.with || {};
    const pr = (typeof _kmAreaProg === "function") ? _kmAreaProg(a) : { got: 0, total: 0 };
    const openN = a.spots.filter(id => KONRON_SPOTS[id] && _kmSpotOpen(KONRON_SPOTS[id]) && _kmHiddenQuiet(id)).length;
    kmReveal({
      img: "images/konron/area_" + a.id + ".webp", fallback: "images/konron/island_aerial.webp",
      kicker: `${_kmTourGi("pin")} 崑崙島 › ${_kmTourAreaGi(a)} エリア`, name: a.name,
      badges: [{ t: `行ける場所 ${openN}` }].concat(pr.total ? [{ t: `${_kmTourGi("camera")} ${pr.got} / ${pr.total}`, cls: pr.got === pr.total ? "season" : "" }] : []),
      line: sc.lead || "",
      bubble: g && w[g] ? { s: g === "poro" ? "narrator" : g, t: w[g] } : (w.solo ? { s: "mimi", t: w.solo } : null),
      first: false
    });
  }
  setTimeout(() => {
    if (_kmArea !== areaId || _kmSpot) return;
    const p = document.getElementById("km-panel");
    if (p?.closest("details")) p.closest("details").open = true;
    if (p) _kmShowMapPanel(p);
  }, 60);
}

// ── エリアの拡大地図（実際の島の地図をそのエリアへ寄せ、スポットを点で並べる）──
//   枠は 16:10。地図画像は 4096:2751。表示域（画像に対する%）の幅W・高さH は常に H = W×画像比÷枠比 を保つ
//   ＝縦横の縮尺がそろう。位置はすべて % で置く（JSで寸法を測らない）。
function _kmTourView(area) {
  const ids = area.spots.filter(id => KONRON_SPOTS[id] && _kmHiddenQuiet(id) && kmSpotPos(id));
  if (!ids.length) return null;
  let x0 = 100, x1 = 0, y0 = 100, y1 = 0;
  ids.forEach(id => { const p = kmSpotPos(id); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
  const K = (4096 / 2751) / (16 / 10);   // H = W × K
  let W = Math.max(x1 - x0 + 8, 15);
  if ((y1 - y0 + 10) > W * K) W = (y1 - y0 + 10) / K;
  W = Math.min(W, 100, 100 / K);
  const H = W * K;
  const L = Math.max(0, Math.min(100 - W, (x0 + x1) / 2 - W / 2));
  const T = Math.max(0, Math.min(100 - H, (y0 + y1) / 2 - H / 2));
  return { ids, W, H, L, T, K };
}
// ★エリアの詳細地図（images/konron/areamap/<id>.webp・data_area_maps.js の KM_AREA_DETAIL）があればそちらを使う。
//   絵はそのエリアだけを描いた観光地図＝建物の上に点が乗る。無いエリアは島の鳥瞰図を寄せる（下の処理）。
function _kmTourDetailHtml(area, curId) {
  const d = (typeof KM_AREA_DETAIL !== "undefined") && KM_AREA_DETAIL[area.id];
  if (!d || !d.img || !d.pos) return "";
  const ids = area.spots.filter(id => KONRON_SPOTS[id] && _kmHiddenQuiet(id) && d.pos[id]);
  if (!ids.length) return "";
  const here = kmTourHere();
  const seen = (((state.player || {}).kurashi || {}).spotsSeen) || {};
  return window.IslandMapLabels?.html(area,d,ids,here,curId,seen) || "";
}
function kmTourAreaMapHtml(area, curId) {
  try {
    const detail = _kmTourDetailHtml(area, curId); if (detail) return detail;
    const v = _kmTourView(area); if (!v) return "";
    const z = 100 / v.W;
    const here = kmTourHere();
    const seen = (((state.player || {}).kurashi || {}).spotsSeen) || {};
    let dots = "";
    v.ids.forEach(id => {
      const s = KONRON_SPOTS[id], p = kmSpotPos(id), c = KM_CATS[s.cat] || KM_CATS.port;
      const open = _kmSpotOpen(s);
      const lx = (p.x - v.L) / v.W * 100, ly = (p.y - v.T) / v.H * 100;
      const cls = "kma-dot" + (open ? "" : " lock") + (seen[id] ? " seen" : "") + (id === curId ? " cur" : "") + (id === here ? " here" : "") + (lx > 70 ? " lft" : "");
      dots += `<button class="${cls}" data-spot="${id}" style="left:${lx.toFixed(2)}%;top:${ly.toFixed(2)}%;--dc:${c.color}" aria-label="${s.name}">` +
        `<i>${_kmTourGi(open ? c.ic : "lock")}</i>${id === here ? `<span class="kma-here">いまここ</span>` : ""}<em>${s.name}</em></button>`;
    });
    // 画像の高さ＝枠の高さ × z ÷ K（枠の縦%で置ける）
    return `<div class="kma${v.ids.length <= 8 ? " kma--names" : ""}" data-area="${area.id}">` +
      `<img class="kma-map" src="images/konron/island_map.webp?v=20260727a" alt="" decoding="async" ` +
        `style="width:${(z * 100).toFixed(2)}%;left:${(-v.L * z).toFixed(2)}%;top:${(-v.T * z / v.K).toFixed(2)}%">` +
      `<div class="kma-dots">${dots}</div>` +
      `<span class="kma-tag">${_kmTourGi("map")} ${area.name}・詳しい地図</span>` +
      `<span class="kma-compass">▲N</span></div>`;
  } catch (e) { return ""; }
}
function kmTourBindAreaMap(panel) {
  window.IslandMapLabels?.bind(panel);
  panel.querySelectorAll(".kma-dot").forEach(d => {
    d.onclick = (ev) => { ev.stopPropagation(); kmMoveTo(d.getAttribute("data-spot")); };
  });
  // 地図の地面をタップ＝全画面で広げる（詳細地図のあるエリアだけ）
  panel.querySelectorAll(".kma--detail").forEach(box => {
    box.onclick = () => kmTourMapZoom(box.getAttribute("data-area"));
  });
}
// ── 詳細地図を全画面で（縦いっぱいに広げ、横へ指で動かす。地名はすべて出す）──
function kmTourMapZoom(areaId) {
  const area = KONRON_AREAS.find(a => a.id === areaId);
  const d = (typeof KM_AREA_DETAIL !== "undefined") && KM_AREA_DETAIL[areaId];
  if (!area || !d) return;
  document.querySelectorAll(".kmz").forEach(x => x.remove());
  const here = kmTourHere();
  const seen = (((state.player || {}).kurashi || {}).spotsSeen) || {};
  const ids=area.spots.filter(id=>KONRON_SPOTS[id] && d.pos[id] && _kmHiddenQuiet(id));
  const map=window.IslandMapLabels.html(area,d,ids,here,null,seen,true);
  const ov = document.createElement("div");
  ov.className = "kmz";
  ov.setAttribute("role","dialog");
  ov.setAttribute("aria-modal","true");
  ov.setAttribute("aria-label",area.name+"の地図");
  ov.innerHTML = '<div class="kmz-scroll">'+map+'</div>'+
    '<div class="kmz-bar"><b>'+_kmTourAreaGi(area)+" "+area.name+'</b><small>地名を押すと移動</small><button type="button" class="kmz-x">'+_kmTourGi("close")+' 閉じる</button></div>';
  const previous=document.activeElement;
  document.body.appendChild(ov);
  IslandMapLabels.bind(ov);
  const close=()=>{ov.remove();previous?.focus?.({preventScroll:true})};
  ov.querySelector(".kmz-x").onclick = close;
  ov.onkeydown=e=>{if(e.key==="Escape"){e.stopPropagation();close()}};
  ov.querySelectorAll(".kma-dot").forEach(b => { b.onclick = () => { close(); kmMoveTo(b.getAttribute("data-spot")); }; });
  ov.querySelector(".kmz-x").focus({preventScroll:true});
  requestAnimationFrame(() => {
    const sc = ov.querySelector(".kmz-scroll"), p = here && d.pos[here];
    sc.scrollLeft = Math.max(0, sc.scrollWidth * (p?p[0]/100:.5) - sc.clientWidth / 2);
    sc.scrollTop = Math.max(0, sc.scrollHeight * (p?p[1]/100:.5) - sc.clientHeight / 2);
  });
}

// ── となりの景色へ（近い順に3か所・同じエリアを優先せず、地図の距離で）──
function kmTourNearbyHtml(id) {
  try {
    const p = kmSpotPos(id); if (!p) return "";
    const cand = Object.keys(KONRON_SPOTS).filter(k => k !== id && KM_SPOT_POS[k] && _kmHiddenQuiet(k) &&
      _kmSpotOpen(KONRON_SPOTS[k]) && KONRON_SPOTS[k].cat !== "okuchi" && KONRON_SPOTS[k].photo);
    cand.sort((a, b) => kmTourDist(id, a) - kmTourDist(id, b));
    // 近すぎる同じ並びばかりにならないよう、まだ行っていない所を1つは混ぜる
    const seen = (((state.player || {}).kurashi || {}).spotsSeen) || {};
    let pick = cand.slice(0, 3);
    if (pick.every(k => seen[k])) { const nw = cand.find(k => !seen[k]); if (nw) pick = pick.slice(0, 2).concat([nw]); }
    if (!pick.length) return "";
    let h = `<div class="kmn"><div class="kmn-h">${_kmTourGi("footprints")} 次はどこへ</div><div class="kmn-row">`;
    pick.forEach(k => {
      const s = KONRON_SPOTS[k], r = kmTourRoute(id, k) || { ic: "", g: "", tx: "" };
      h += `<button class="kmn-card" data-spot="${k}" style="background-image:url('${s.photo}')">` +
        (seen[k] ? "" : `<span class="kmn-new">未踏</span>`) +
        `<span class="kmn-nm">${s.name}</span><span class="kmn-rt">${_kmTourGi(r.g) || r.ic} ${r.tx}</span></button>`;
    });
    return h + `</div></div>`;
  } catch (e) { return ""; }
}
function kmTourBindNearby(panel) {
  panel.querySelectorAll(".kmn-card").forEach(c => { c.onclick = () => kmMoveTo(c.getAttribute("data-spot")); });
}

// ── 島全図：いまここ＋今日の足あと ───────────────────────────
function kmTourDrawIsland(stage) {
  try {
    stage.querySelectorAll(".km-trail, .km-herepin").forEach(x => x.remove());
    const trail = kmTourTrail().filter(id => kmSpotPos(id));
    if (trail.length >= 2) {
      const pts = trail.map(id => { const p = kmSpotPos(id); return p.x + "," + p.y; }).join(" ");
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "km-trail"); svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("preserveAspectRatio", "none");
      svg.innerHTML = `<polyline points="${pts}" vector-effect="non-scaling-stroke"></polyline>` +
        trail.slice(0, -1).map(id => { const p = kmSpotPos(id); return `<circle cx="${p.x}" cy="${p.y}" r="0.55"></circle>`; }).join("");
      stage.appendChild(svg);
    }
    const here = kmTourHere();
    const p = here && kmSpotPos(here);
    if (p && KONRON_SPOTS[here]) {
      const pin = document.createElement("div");
      pin.className = "km-herepin";
      pin.style.left = p.x + "%"; pin.style.top = p.y + "%";
      pin.innerHTML = `<i></i><span>いまここ</span>`;
      stage.appendChild(pin);
    }
  } catch (e) {}
}

// ── 現在地バー（おでかけの画面の上に貼りつく・タップでその場所の詳細へ）──
function kmTourUpdateHereBar() {
  try {
    const bar = document.getElementById("kmh-bar"); if (!bar) return;
    const here = kmTourHere(), s = here && KONRON_SPOTS[here];
    if (!s) { bar.style.display = "none"; return; }
    const a = _kmAreaOf(here);
    const trail = kmTourTrail();
    bar.style.display = "";
    bar.replaceChildren();
    const local = el("button","kmh-here");
    local.type = "button";
    local.innerHTML = '<span class="kmh-pin">' + _kmTourGi("pin") + '</span>' +
      '<span class="kmh-tx"><small>いまここ' + (a && a.name !== s.name ? "　" + a.name : "") + '</small><b>' + s.name + '</b></span>';
    local.onclick = () => {
      if(typeof _kmReturnToPlace==="function" && _kmReturnToPlace(here))return;
      kmMoveTo(here,{quiet:true});
    };
    bar.append(local);
    const ret = window.JourneyLinks?.backAction("konron_map");
    // 用事の途中で来た人には「戻る」を。島の地図へは、場所の画面のいちばん下からも行ける。
    if(window.IslandWays&&!ret){
      const overview=el("button","iw-overview",_kmTourGi("map")+" 島の地図");
      overview.type="button";overview.onclick=IslandWays.whole;
      bar.append(overview);
    }
    if (ret) {
      const r = el("button","jl-return");
      r.type="button"; r.textContent = JourneyLinks.backLabel(ret); r.onclick = ret.go;
      bar.append(r);
    } else if (trail.length>1) {
      local.append(el("span","kmh-steps","今日 "+new Set(trail).size+"か所"));
    }
    if (window.JourneyLinks) {
      const b=el("button","kmh-other",_kmTourGi("compass")+"<small>行き先</small>");
      b.type="button"; b.setAttribute("aria-label","行き先"); b.setAttribute("aria-haspopup","dialog");
      b.onclick=()=> JourneyLinks.open(); bar.append(b);
    }
  } catch (e) {}
}

function kmTourFace(id) {
  return id==="poro" ? "images/dragons/poro.png" :
    "images/cast/stand/"+(id==="celestia"?"celestia_listen":id)+".webp";
}

// ── 今日いっしょに歩く人（おでかけの画面のチップ）──
function kmTourPartyStrip(withFaces=false, onChoose=null) {
  const wrap = el("div", "kmp");
  const draw = () => {
    const cur = kmTourChoice();
    const avail = kmTourPartyAvailable();
    let h = `<div class="kmp-h">${_kmTourGi("users")} 今日いっしょに歩く人</div><div class="kmp-row">`;
    // 札の左に小さな顔の丸（おまかせ＝方位・ひとり＝足あと・ポロ＝肉球・ほかは名前の頭文字を本人の色で）
    const face = (k, label) => k === "auto" ? _kmTourGi("compass") : k === "solo" ? _kmTourGi("footprints") : k === "poro" ? _kmTourGi("paw") : String(label || "").charAt(0);
    const chip = (k, label, sub) => `<button class="kmp-chip${cur === k ? " on" : ""}" data-c="${k}" style="--pc:${KM_TOUR_COLOR[k] || "#9aa"}"><span class="kmp-face">${face(k, label)}</span><span class="kmp-chip-tx"><b>${label}</b><small>${sub}</small></span></button>`;
    h += chip("auto", "おまかせ", "場所ごとの案内役");
    h += chip("solo", "ひとり", "自分の足音で");
    avail.forEach(k => {
      const sub = { sake: "竜と土地の匂い", mizu: "物と人の流れ", sumika: "暮らしと段取り", makura: "画になる角度", celestia: "高いところから", poro: "いつもの相棒" }[k];
      h += chip(k, KM_TOUR_NAME[k], sub);
    });
    wrap.innerHTML = h + `</div>`;
    if(withFaces){
      const roster=wrap.querySelector('.kmp-row');
      const guest=roster.querySelector('[data-c="celestia"]');
      if(guest && !onChoose)roster.prepend(guest);
      for(const chip of roster.querySelectorAll('[data-c]')){
        const id=chip.dataset.c;
        if(!KM_TOUR_PARTY.includes(id))continue;
        const img=new Image();
        img.alt='';
        img.src=kmTourFace(id);
        chip.querySelector('.kmp-face').replaceChildren(img);
      }
    }
    wrap.querySelectorAll(".kmp-chip").forEach(b => {
      b.setAttribute("aria-pressed",String(cur===b.dataset.c));
      if(withFaces){
        const hint=b.querySelector('small').textContent;
        b.title=hint;
        if(cur===b.dataset.c)wrap.querySelector('.kmp-h').append(el('small','kmp-tip',hint));
      }
      b.onclick = () => {
        kmTourSetChoice(b.getAttribute("data-c"));
        if (onChoose) { onChoose(); return; }
        if (_kmSpot && document.querySelector("#km-panel .km-talk-host") && typeof _kmRefreshParty==="function") {
          _kmRefreshParty(_kmSpot);
          return;
        }
        if(wrap.closest('.sa-company')){
          renderKonronMap();
          document.querySelector('.sa-company summary')?.focus({preventScroll:true});
          return;
        }
        const chosen=b.dataset.c;
        draw();
        if(wrap.classList.contains('kmp-after'))wrap.querySelector('[data-c="'+chosen+'"]')?.focus({preventScroll:true});
        if (typeof _kmToast === "function") {
          const c = b.getAttribute("data-c");
          _kmToast(c === "auto" ? "行く先々の案内役が、ついてきてくれる" : c === "solo" ? "今日は、ひとりで歩く" : KM_TOUR_NAME[c] + "と、島をめぐる");
        }
      };
    });
  };
  draw();
  return wrap;
}

// ── 既存画面への結線（ui_konron_map.js の関数を外側から包む＝本体の流れは変えない）──
(function () {
  if (typeof renderKonronMap !== "function") return;
  const _orig = renderKonronMap;
  renderKonronMap = function () {
    _orig.apply(this, arguments);
    if (state.ui.screen !== "konron_map") return;
    try {
      const app = document.querySelector(".kt-page");
      const stage = document.querySelector(".km-stage");
      // 現在地バー（ヒーローの直後）と同行者のチップ（地図の見出しの前）
      const hero = app && app.querySelector(".kt-hero");
      if (hero) {
        const bar = el("div", "kmh-bar"); bar.id = "kmh-bar";
        hero.insertAdjacentElement("afterend", bar);
        kmTourUpdateHereBar();
      }
      const mapmod = app && app.querySelector(".kt-mapmod");
      if (mapmod) {
        const company=app.querySelector('.sa-company');
        if(company){
          company.append(kmTourPartyStrip(true));
        }else{
          // 開催後も散歩は続く。地図に帰っても、隣にいる人を横スクロールの外へ隠さない。
          const after=typeof chapterRead==='function'&&chapterRead('5')&&kmTourPartyAvailable().includes('celestia');
          const strip=kmTourPartyStrip(after);
          if(after)strip.classList.add('kmp-after');
          // 誘える人がサケだけのうちは、選ぶ欄を出さない（場所ごとの案内役がついてくる）。
          if(kmTourPartyAvailable().length>1)mapmod.insertAdjacentElement("beforebegin",strip);
        }
        if(window.IslandWays&&window.IslandMapLabels)IslandWays.mount(app,stage);
        else {const hub=kmTourPlayHub(); if (hub) mapmod.insertAdjacentElement("beforebegin",hub);}
      }
      if (stage) kmTourDrawIsland(stage);
    } catch (e) {}
  };
})();

// =========================================================================
// 島あそびの受け口（IslandPlay）— 遊びは js/island_play_*.js に1本ずつ。ここは差し込み口だけ。
// =========================================================================
//   IslandPlay.register({
//     id: "fishing", order: 50,
//     hub:    () => ({ ic, title, sub, badge?, open() }) | null,   // おでかけの「🎒 島あそび」の札（null＝出さない）
//     spot:   (spotId, s) => HTMLElement | null,                   // スポット詳細の下に足す部品（行ける場所だけ呼ばれる）
//     arrive: (spotId, s, info) => void                            // 行ける場所に着いた時（info={first, prev, companion}）
//   });
//   保存は IslandPlay.data(id)（state.player.islandPlay[id]）。数値の報酬・新しい通貨は作らない（docs/GAME_DESIGN_NUMBERS.md）。
const IslandPlay = {
  list: [],
  register(def) { if (def && def.id && !this.list.some(d => d.id === def.id)) { this.list.push(def); this.list.sort((a, b) => (a.order || 0) - (b.order || 0)); } },
  data(id) { const p = state.player; const r = p.islandPlay || (p.islandPlay = {}); return r[id] || (r[id] = {}); },
  save() { if (typeof saveGame === "function") saveGame(); },
  // 一言は順番に出す（遊びどうしのお知らせが同時に重ならないように）
  _tq: [], _tbusy: false,
  toast(msg) {
    this._tq.push(msg); if (this._tbusy) return;
    const next = () => { const m = this._tq.shift(); if (m == null) { this._tbusy = false; return; } this._tbusy = true; if (typeof _kmToast === "function") _kmToast(m); setTimeout(next, 2300); };
    next();
  },
  dayKey() { return (typeof _kmDayKey === "function") ? _kmDayKey() : 0; },
  now() { return (typeof _kmIslandNow === "function") ? _kmIslandNow() : { k: "", weather: "" }; },   // {k:時間帯, ic, weather:天気, nigiwai}
  companion(cat) { return kmTourCompanion(cat); },                 // null＝ひとり／"sake" など
  here() { return kmTourHere(); },
  open(spotId) { return _kmSpotOpen(KONRON_SPOTS[spotId]) && _kmHiddenQuiet(spotId); },
  // ✍️ 紀行の材料へ（kiko_articles.js の kikoMatPush）。t は "fish"/"meguri"/"resident"/"omiyage"/"shiori"/"quiz"/"tourday"。
  //   紀行はレースのあとに材料から記事を1本書く＝島で遊んだことが、そのまま読みものになる。
  kiko(t, d) { try { if (typeof kikoMatPush === "function") kikoMatPush("ip_" + t, d || {}); } catch (e) {} },
  goto(spotId) { if (state.ui.screen !== "konron_map") renderKonronMap(); kmMoveTo(spotId); },
  // 部品の CSS は JS から一度だけ差し込む（index.html の ?v= に乗る）
  style(id, css) { if (document.getElementById("ipcss-" + id)) return; const st = document.createElement("style"); st.id = "ipcss-" + id; st.textContent = css; document.head.appendChild(st); },
  // 全画面のシート（遊びの画面）。返り値 {el, body, close}
  sheet(title, opt) {
    opt = opt || {};
    document.querySelectorAll(".ips").forEach(x => x.remove());
    const ov = document.createElement("div"); ov.className = "ips" + (opt.dark ? " ips--dark" : "");
    ov.innerHTML = `<div class="ips-head"><b>${title}</b><button class="ips-x">${_kmTourGi("close")} 閉じる</button></div><div class="ips-body"></div>`;
    document.body.appendChild(ov);
    const close = () => { ov.remove(); if (opt.onClose) try { opt.onClose(); } catch (e) {} };
    ov.querySelector(".ips-x").onclick = close;
    return { el: ov, body: ov.querySelector(".ips-body"), close };
  }
};
// ★島あそびの開き方（2026-12-06・ユーザー「解放条件も、発見と楽しさのあるプレイヤー目線で幸せを感じるものに」）。
//   数を数えて開くのではなく、島のどこかで誰かに出会い、遊び道具を手渡されて始まる。鍵の札には「噂」だけを出す。
//   ・spot ＝その場所に着くと手渡しの場面が流れて開く（spot:"*" はどこでも最初の到着で）
//   ・trail＝その日に何か所か歩いた時に開く（一日の終わりの贈りもの）
//   ・self ＝遊びそのものの最初の出来事（最初の出会い・最初の景色）がそのまま発見になる。到着の仕掛けは最初から動く。
// ★島あそびの表紙章（2026-12-06）：7冊それぞれに番号・図案（gi の名前）・色。札・手渡し・各遊びの見出しで同じ章を使う。
const KM_PLAY_CREST = {
  shiori:    { n: 1, g: "ticket",   c: "#c0563a" },
  photoquiz: { n: 2, g: "camera",   c: "#3a7ab0" },
  residents: { n: 3, g: "users",    c: "#cf8636" },
  omiyage:   { n: 4, g: "gift",     c: "#b0508a" },
  fishing:   { n: 5, g: "fish",     c: "#2f8f9a" },
  meguri:    { n: 6, g: "sparkles", c: "#6a5ab8" },
  diary:     { n: 7, g: "notebook", c: "#8a6a3a" }
};
function _kmTourGi(name, cls) { return (typeof gi === "function" && name) ? gi(name, cls) : ""; }
function _kmTourAreaGi(a) { return a ? (_kmTourGi(a.g) || a.ic || "") : ""; }
// 表紙章（色地の丸に白い線の図案＋番号の小札）
function kmPlayCrest(id, cls) {
  const k = KM_PLAY_CREST[id]; if (!k) return "";
  return `<span class="iph-crest${cls ? " " + cls : ""}" style="--pc:${k.c}">${_kmTourGi(k.g)}<i>${k.n}</i></span>`;
}
// 遊びの画面の見出し（表紙章＋題）。title は呼び出し側の固定の文字（外から来た文字は入れない）
function kmPlayTitle(id, title) { return `<span class="iph-tt">${kmPlayCrest(id, "iph-crest--sm")}${title}</span>`; }
const KM_PLAY_GATE = {
  shiori:    { spot: "*", rumor: "島に着いたら、案内所でもらえるものがあるらしい",
    scene: [["narrator", "道ばたの案内所から、日に焼けたおばさんが手まねきした。"], ["narrator", "「しおりはもう持ってるかい？　ほら、一冊どうぞ。毎日ちがうお題が書いてあるから、判を集めるといい」"],
            ["mimi", "旅のしおり……！ 判を押す欄が、こんなにたくさん！", "happy"]], gift: "旅のしおり" },
  omiyage:   { spot: "market", rumor: "霧待ち市場の屋台で、旅の人に声をかけるおじさんがいるらしい",
    scene: [["narrator", "湯気の向こうから、屋台のおじさんが小さな包みを放ってよこした。"], ["narrator", "「旅の人は、行った先でひとつずつ持って帰んな。棚が埋まるころには、この島の人間だ」"],
            ["mimi", "わっ、とと……！ ひとつずつ……集めたら、わたしの部屋が島になりますね！", "happy"]], gift: "おみやげ棚" },
  fishing:   { spot: "kirimina", rumor: "霧港で、釣り竿を貸してくれる人がいるらしい",
    scene: [["narrator", "提灯の下で網を干していたおじいさんが、古い竿を一本さし出した。"], ["narrator", "「浮きが沈んだら、そこで合わせる。それだけだ。……やってみな」"],
            ["mimi", "釣り、はじめてです……！ 沈んだら、合わせる。沈んだら、合わせる……っ！", "panic"]], gift: "釣り竿" },
  photoquiz: { spot: "ohzuba", rumor: "大翼通りの掲示板に、ふしぎな写真が貼られているらしい",
    scene: [["narrator", "大通りの魔導掲示板に、島の写真が何枚も貼られている。下に札が一枚。"], ["narrator", "『この景色は、どこでしょう？ 毎日五問。当てた人は、島の通。』"],
            ["mimi", "写真の場所あて……！ 歩いたところなら、わかるかも。やってみたいです！", "smile"]], gift: "この景色はどこ？" },
  diary:     { trail: 3, rec: true, rumor: "たくさん歩いた日の帰り道に、いいことがあるらしい",
    scene: [["narrator", "ミミは足を止めた。かばんの底で、竜の箔押しが光った。"], ["narrator", "「今日のこと、書いときな。明日の自分が読みたがるよ」……雑貨屋のおばあさんの声を思い出した。"],
            ["mimi", "あっ、日記帳！　……今日のこと、何から書こうかな。", "happy"]], gift: "旅の日記" },
  residents: { self: true, rumor: "島の人に話しかけてみると、何かが始まるかもしれない" },
  meguri:    { self: true, rumor: "その日、その時間、その空にしか見られない景色があるらしい" }
};
function _kmPlayOpenSet() { const st = IslandPlay.data("_gate"); return st.open || (st.open = {}); }
function _kmPlaySelfDone(id) {
  try {
    if (id === "residents") { const p = IslandPlay.data("residents").p || {}; return Object.keys(p).some(k => p[k] && p[k].n >= 1); }
    if (id === "meguri") { const sn = IslandPlay.data("meguri").seen || {}; return Object.keys(sn).length > 0; }
  } catch (e) {}
  return false;
}
// 遊びの札（hub）が開いているか
function kmPlayUnlocked(id) {
  const g = KM_PLAY_GATE[id]; if (!g) return true;
  if (g.self) return _kmPlaySelfDone(id);
  return !!_kmPlayOpenSet()[id];
}
// 到着の仕掛け（spot / arrive）を動かしてよいか＝self は最初から（最初の出来事そのものが発見になるため）
// rec＝手渡される前から記録だけはしておく（旅の日記：もらった日の足あとが最初から書かれるように）
function kmPlayActive(id) { const g = KM_PLAY_GATE[id]; return !g || g.self || g.rec || kmPlayUnlocked(id); }
function kmPlayGateHint(id) { return (KM_PLAY_GATE[id] || {}).rumor || "島のどこかで、始まるらしい"; }
// 着いた時：手渡しの場面（大写しと到着の会話のあとに、続けて流れる）
function _kmPlayGateArrive(spotId, preferred) {
  try {
    const open = _kmPlayOpenSet(); let changed = false;
    const trailN = kmTourTrail().length;
    IslandPlay.list.forEach(d => {
      const g = KM_PLAY_GATE[d.id]; if (!g || g.self || open[d.id] || (preferred && d.id!==preferred)) return;
      const hit = (g.spot === "*") || (g.spot && g.spot === spotId) || (g.trail && trailN >= g.trail);
      if (!hit || changed) return;   // 1回の到着で開くのは1つだけ（演出を重ねない・次に来た時の楽しみに残す）
      open[d.id] = 1; changed = true;
      const lines = (g.scene || []).map(r => { const o = { s: r[0], t: r[1] }; if (r[0] === "mimi") o.e = r[2] || "smile"; return o; });
      const s = KONRON_SPOTS[spotId]; if (lines.length && s && s.photo) lines[0].bg = s.photo;
      // 到着と同時に案内人、手渡し、押印の演出を重ねない。手渡しは現地で声をかけた時に。
      const head = document.querySelector("#km-panel .km-card-head");
      if (head) {
        const gift = el("button", "jl-local-gift");
        gift.type = "button";gift.dataset.game=d.id;
        const invite = { shiori:"案内所のおばさんに声をかける", omiyage:"屋台のおじさんに会う",
          photoquiz:"掲示板を見に行く", fishing:"竿を貸してもらう", diary:"今日の道のりを書く" };
        gift.innerHTML = kmPlayCrest(d.id,"iph-crest--sm") + '<span><small>島あそびに追加　' + (g.gift || "") +
          '</small><b>' + (invite[d.id] || "声をかける") + ' ›</b></span>';
        (document.querySelector("#km-panel .km-local-menu")||head).after(gift);
        gift.onclick = async () => {
          if (gift.disabled || window.Dialogue?.isOpen?.()) return;
          gift.disabled = true;
          try {
            if (lines.length && window.Dialogue?.play) await Dialogue.play(lines,{islandPair:true});
            if (gift.isConnected) { gift.remove(); kmPlayGiftReveal(d, g); }
          } finally { gift.disabled = false; }
        };
      }
    });
    if (changed) IslandPlay.save();
    return changed;
  } catch (e) { return false; }
}
// 手渡された瞬間の演出（全画面・品の名前が光って、おでかけの札に加わる）
function kmPlayGiftReveal(d, g) {
  try {
    let h = {}; try { h = (d.hub && d.hub()) || {}; } catch (e) {}
    const IMG = { shiori: "tanada", photoquiz: "mistra", omiyage: "oshigoods", fishing: "hoshiuo", diary: "hotel" };
    const img = h.img || (IMG[d.id] ? "images/konron/spots/" + IMG[d.id] + ".webp" : "");
    document.querySelectorAll(".ipg").forEach(x => x.remove());
    const ov = document.createElement("div"); ov.className = "ipg";
    ov.innerHTML = `<div class="ipg-bg" style="background-image:url('${img}')"></div><div class="ipg-rays"></div>` +
      `<div class="ipg-card"><div class="ipg-k">新しい島あそび</div><div class="ipg-ic">${kmPlayCrest(d.id, "iph-crest--xl") || h.ic || ""}</div>` +
      `<div class="ipg-t">${g.gift || h.title || ""}</div><div class="ipg-s">おでかけの「遊びで選ぶ」に加わりました</div>` +
      `<button class="ipg-go">さっそく開く</button><button class="ipg-x">あとで</button></div>`;
    const place=_kmSpot, target=window.IslandWays?.selector(d.id);
    const local=target && ["fishing","omiyage"].includes(d.id) && d.spot?.(place,KONRON_SPOTS[place]);
    const go=ov.querySelector(".ipg-go");
    if(local && local.matches(target)){
      const panel=document.getElementById("km-panel");
      const tray=panel?.querySelector(".ipspot") || el("div","ipspot");
      if(!tray.isConnected)panel?.querySelector(".km-card-head")?.after(tray);
      tray.prepend(local);
      go.textContent=d.id==="fishing"?"霧港で釣ってみる":"おみやげを選ぶ";
    }
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add("on"));
    const close = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 300); };
    ov.querySelector(".ipg-x").onclick = close;
    go.onclick=()=>{
      if(go.disabled)return;
      go.disabled=true;close();
      if(local?.isConnected && local.matches(target) && _kmSpot===place){local.click();return;}
      h.open?.();
    };
  } catch (e) {}
}
function kmTourPlayArrive(id, s, info) {
  let omen = false; try { omen = !info?.deferGift && _kmStoryOmenArrive(id); } catch (e) {}
  // 予兆や目的のある取材で到着したときは、未開封の島あそびは次の通常訪問に渡す。
  const gift = !omen && (!info?.deferGift || info?.requestGift) && _kmPlayGateArrive(id,info?.requestGift && info.play);
  info = { ...info, quietStamp:!!(gift || omen || info?.deferGift) };
  IslandPlay.list.forEach(d => { if (!d.arrive || !kmPlayActive(d.id)) return; try { d.arrive(id, s, info); } catch (e) { console.warn("IslandPlay.arrive", d.id, e); } });
}
function kmTourPlaySpot(panel, id) {
  try {
    const s = KONRON_SPOTS[id]; if (!s || !IslandPlay.open(id)) return;
    const host = document.createElement("div"); host.className = "ipspot";
    IslandPlay.list.forEach(d => { if (!d.spot || !kmPlayActive(d.id)) return; try { const el = d.spot(id, s); if (el) host.appendChild(el); } catch (e) { console.warn("IslandPlay.spot", d.id, e); } });
    if (host.children.length) {
      const near = panel.querySelector(".kmn");
      if (near) near.insertAdjacentElement("beforebegin", host); else panel.appendChild(host);
    }
  } catch (e) {}
}
function kmTourPlayHub() {
  const cards = [];
  IslandPlay.list.forEach(d => { if (!d.hub) return; try { const c = d.hub(); if (c) { c.id = c.id || d.id; c.locked = !kmPlayUnlocked(d.id); cards.push(c); } } catch (e) { console.warn("IslandPlay.hub", d.id, e); } });
  // 開いている遊びを先に、鍵つきは後ろに（開いた順に増えていくのが見える）
  cards.sort((a, b) => (a.locked ? 1 : 0) - (b.locked ? 1 : 0));
  if (!cards.length) return null;
  const wrap = el("div", "iph");
  wrap.innerHTML = `<div class="iph-h"><span class="iph-h-ic">${_kmTourGi("luggage")}</span>島あそび<small>寄り道の数だけ、遊びがある</small><span class="iph-h-n">全${cards.length}冊</span></div><div class="iph-grid"></div>`;
  const grid = wrap.querySelector(".iph-grid");
  // 札は写真つき（文字だけの札にしない）。遊びが img を返さなければ、ここの対応表の写真を使う。
  const IMG = { shiori: "tanada", photoquiz: "mistra", residents: "kirimina", omiyage: "oshigoods", fishing: "hoshiuo", meguri: "ushiome_dora", diary: "hotel" };
  cards.forEach((c, i) => {
    const img = c.img || (IMG[c.id] ? "images/konron/spots/" + IMG[c.id] + ".webp" : "");
    const b = el("button", "iph-card" + (i === 0 && !c.locked ? " iph-card--wide" : "") + (c.locked ? " iph-card--lock" : ""),
      (img ? `<span class="iph-bg" style="background-image:url('${img}')"></span><span class="iph-shade"></span>` : "") +
      (c.locked
        ? `<span class="iph-seal">${_kmTourGi("mail")}<i></i></span><span class="iph-no">No.${(KM_PLAY_CREST[c.id] || {}).n || ""}</span><b>封のままの遊び</b><small>うわさ：${kmPlayGateHint(c.id)}</small>`
        : (kmPlayCrest(c.id) || `<span class="iph-ic">${c.ic || ""}</span>`) + `<b>${c.title}</b><small>${c.sub || ""}</small>` + (c.badge ? `<span class="iph-badge">${c.badge}</span>` : "")));
    b.style.animationDelay = (i * 60) + "ms";
    b.onclick = () => {
      if (c.locked && window.IslandWays) { IslandWays.start(c.id);return; }
      if (c.locked) { IslandPlay.toast(_kmTourGi("mail") + " うわさ：" + kmPlayGateHint(c.id)); return; }
      try { c.open(); } catch (e) { console.warn(e); }
    };
    grid.appendChild(b);
  });
  return wrap;
}

// =========================================================================
// 📖 物語の予兆（data_assets.js の chapterOmenOk と対）— 次の話は、島のある場所で出会う気配から始まる
// =========================================================================
//   条件（chapterAvailable(ch, true)）がそろうと、その場所へ行ったときに短い予兆が流れ、次の話が開く。
//   ★まだ出会っていない人の名前は出さない（気配と声だけ）。
const STORY_OMEN = {
  "3": { spot: "admin", alt: "makemeshi", hint: "右翼通り・行政街の窓口のほうから、誰かに呼ばれている気がする。おでかけで行ってみよう。",
    lines: [["narrator", "開いた窓から女の人の声がした。\n「当てたお金は、何にお使いですか？」"],
            ["mimi", "次のレースですっ！　……あっ。わたしに聞いたんじゃなかった……！", "panic"],
            ["narrator", "窓の奥で、くすっと笑う声。白い相談用紙が一枚、ミミの前に差し出された。"]] },
  "4": { spot: "racecourse", hint: "中央聖龍レース場の観戦席の上のほうで、何か始まりそうな気配がする。おでかけで行ってみよう。",
    lines: [["narrator", "観戦席の上段で、誰かが小さな機械を走路に向けて、ひとりでしゃべっている。"],
            ["narrator", "歓声が上がるたびに、その人も一緒に跳ねる。機械の画面には、知らない人たちの言葉が次々と流れていく。"],
            ["mimi", "あの人、誰に話しかけてるんだろう……？ ……なんだか、すっごく楽しそう。", "smile"]] },
  "5": { spot: "kibishis", hint: "キビシス崖線のいちばん高いところに、誰かが立っていたという話を聞いた。おでかけで行ってみよう。",
    lines: [["narrator", "崖の上は、風が下から吹き上げてくる。"],
            ["narrator", "柵のいちばん端に、誰かが立っていた。空ではなく、ずっと下——レース場のほうを見下ろしている。"],
            ["mimi", "あの……っ！", "panic"],
            ["narrator", "風が強く吹いて、目をつむった。開けたときには、もう誰もいなかった。"]] }
};
// 予兆の場所（行けない場所なら代わりの場所へ＝条件がそろったのに行き先が鍵で詰む、を起こさない）
function storyOmenSpot(ch) {
  const o = STORY_OMEN[ch]; if (!o) return null;
  const ok = id => id && KONRON_SPOTS[id] && _kmSpotOpen(KONRON_SPOTS[id]);
  return ok(o.spot) ? o.spot : (ok(o.alt) ? o.alt : "racecourse");
}
function storyOmenHint(ch) {
  const o = STORY_OMEN[ch]; if (!o) return "";
  const sp = storyOmenSpot(ch);
  return sp === o.spot ? o.hint : ((KONRON_SPOTS[sp] || {}).name + "のあたりで、誰かに呼ばれている気がする。おでかけで行ってみよう。");
}
// いま島で待っている予兆（無ければ null）
function storyOmenPending() {
  try {
    for (const ch of ["3", "4", "5"]) {
      if (typeof chapterRead === "function" && chapterRead(ch)) continue;
      if (typeof chapterAvailable !== "function") return null;
      if (chapterAvailable(ch, true) && !chapterAvailable(ch)) return { ch: ch, def: STORY_OMEN[ch] };
      return null;   // 手前の章が先
    }
  } catch (e) {}
  return null;
}
function _kmStoryOmenArrive(spotId) {
  try {
    const p = storyOmenPending(); if (!p || !p.def || storyOmenSpot(p.ch) !== spotId) return false;
    if (typeof setStoryFlag === "function") setStoryFlag("_omen_" + p.ch, true);
    IslandPlay.save();
    kmUpdateStoryDoor();
    const s = KONRON_SPOTS[spotId] || {};
    const cliff = p.ch === "5" && spotId === "kibishis";
    const bg = cliff ? "images/story/late/kibishis_lights.webp" : s.photo;
    const lines = p.def.lines.map(r => { const o = { s:r[0], t:r[1] }; if (r[0] === "mimi") o.e = r[2] || "smile"; return o; });
    if (lines.length && bg) lines[0].bg = bg;
    kmAfterTalk(() => {
      if (p.ch === "5" && typeof castStrangerSeen === "function" && castStrangerSeen()) {
        lines.splice(0, lines.length,
          { s:"narrator", bg, t:cliff ? "夜のレース場がよく見える。柵に手をかけたとき、あのお姉さんの声を思い出した。" : "走路を見渡すと、あのお姉さんの声を思い出した。" },
          { s:"mimi", e:"default", t:"一着が、視える……。もう一度会ったら、わたし、聞いてみたいことがあります。" });
      }
      const done = () => kmStoryOpenReveal(p.ch, spotId);
      if (window.Dialogue && Dialogue.play) Dialogue.play(lines).then(done, done); else done();
    }, 300);
    return true;
  } catch (e) { return false; }
}
// 次の話がひらいた瞬間（全画面・その場で読める）
function kmStoryOpenReveal(ch, spotId) {
  try {
    document.querySelectorAll(".ipg").forEach(x => x.remove());
    const ov = document.createElement("div"); ov.className = "ipg ipg--story";
    const loc = KONRON_SPOTS[spotId] || {};
    const cover = ch === "5" && spotId === "kibishis" ? "images/story/late/kibishis_lights.webp" : loc.photo;
    const [title, verb] = kmStoryTitle(ch);
    ov.innerHTML = `<div class="ipg-bg" style="background-image:url('${cover || 'images/konron/island_aerial.webp'}')"></div>` +
      `<div class="ipg-card"><div class="ipg-k">第${ch}話　／　${loc.name || "崑崙島"}</div>` +
      `<div class="ipg-t">${title}</div><button class="ipg-go">${verb}　›</button>` +
      `<button class="ipg-x">いまは島を歩く　・　あとで「行き先」から</button></div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add("on"));
    const close = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 300); };
    ov.querySelector(".ipg-x").onclick = close;
    ov.querySelector(".ipg-go").onclick = () => { close(); try { if (typeof renderStoryChapter === "function") renderStoryChapter(ch); else if (typeof renderStory === "function") renderStory(); } catch (e) {} };
  } catch (e) {}
}
function kmStoryTitle(ch) {
  if (ch === "3") return ["窓の奥の声","窓口に座ってみる"];
  if (ch === "4") return ["誰と話してるの？","配信席をのぞく"];
  return [typeof castStrangerSeen === "function" && castStrangerSeen() ? "あのお姉さんに、もう一度" : "柵の向こうにいた人","観客席へ向かう"];
}
// 行き先と会話は別。現地で「あとで」にしたら、もう一度移動せずに続きから。
function kmUpdateStoryDoor() {
  try {
    if (state.ui.screen !== "konron_map") return;
    const here = document.getElementById("kmh-bar") || document.querySelector(".kt-hero");
    if (!here) return;
    document.querySelector(".kmo-bar")?.remove();
    const pending = storyOmenPending();
    const next = typeof chapterDestination === "function" && chapterDestination();
    const ch = pending?.ch || (next?.type === "story" && next.id);
    if (!["3","4","5"].includes(ch)) return;
    const sid = storyOmenSpot(ch), s = KONRON_SPOTS[sid];
    if (!s) return;
    const prompt = { "3":"窓口から聞こえる声", "4":"誰と話してるの？", "5":"柵の向こうに立つ人" };
    const caption = pending ? prompt[ch] : kmStoryTitle(ch)[1];
    const image = ch === "5" && sid === "kibishis" ? "images/story/late/kibishis_lights.webp" : s.photo;
    const bar = el("button", "kmo-bar",
      `<span class="kmo-bg" style="background-image:url('${image}')"></span><span class="kmo-ic">${_kmTourGi("book")}</span>` +
      `<span class="kmo-tx"><small>第${ch}話　${s.name}</small><b>${caption}</b></span><span class="kmo-go">${pending?"行ってみる":"続きへ"} ▸</span>`);
    bar.onclick = pending ? () => kmMoveTo(sid) : next.go;
    here.insertAdjacentElement("afterend", bar);
  } catch (e) {}
}
// おでかけの画面に「物語の気配」の帯（押すとその場所へ）
(function () {
  const _prev = renderKonronMap;
  renderKonronMap = function () {
    _prev.apply(this, arguments);
    if (state.ui.screen !== "konron_map") return;
    kmUpdateStoryDoor();
  };
})();
