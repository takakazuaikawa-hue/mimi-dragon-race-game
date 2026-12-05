// =========================================================================
// island_play_diary.js — 島あそび「ミミの旅の日記」（表示専用・記録だけ。コイン/レースの数値に一切触れない）
// =========================================================================
//   着くたびに、その日の記録へ「場所・時刻・時間帯・一緒にいた人」を足す（直近30日）。
//   日記帳を開くと、日ごとのページを新しい順に：天気・道のり（写真の列）・ミミの日記の文・島全図の足あと。
//   文は日付から決まる（同じ日なら同じ文）。保存＝IslandPlay.data("diary") = { days: { "20261206": {w, v:[[id,"HH:MM",k,comp,flag],...]} } }
//     flag：1＝その場所は初めて／2＝見頃の時間だった
// =========================================================================
(function () {
  "use strict";
  if (typeof IslandPlay === "undefined") return;

  const ID = "diary";
  const KEEP_DAYS = 30, MAX_PER_DAY = 30;
  // 記号は gi() の線アイコン（天気は ui_konron_map.js の kmWxGi にそろえる）
  const G = (n, c) => (typeof gi === "function" && n) ? gi(n, c) : "";
  const WEATHER_IC = { "快晴": "☀️", "晴れときどき霧": "🌤️", "霧ふかし": "🌫️", "通り雨のち晴れ": "🌦️", "薄曇り": "☁️", "夕焼け雲": "🌇", "海風つよし": "🌬️" };
  const WEEK = ["日", "月", "火", "水", "木", "金", "土"];

  IslandPlay.style(ID, `
.ipdiary-book { max-width: 440px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; padding-bottom: 24px; }
.ipdiary-lead { font-family: "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif; font-size: 13px; color: #6a5a40; text-align: center; letter-spacing: .08em; }
.ipdiary-page { position: relative; border-radius: 4px 12px 12px 4px; padding: 16px 16px 16px 30px; color: #3a3226;
  background-color: #fbf6e9;
  background-image: linear-gradient(90deg, transparent 20px, rgba(200,90,80,.35) 20px, rgba(200,90,80,.35) 21.5px, transparent 21.5px),
                    repeating-linear-gradient(180deg, transparent 0, transparent 27px, rgba(90,120,150,.18) 27px, rgba(90,120,150,.18) 28px);
  box-shadow: 0 1px 0 rgba(0,0,0,.04), 0 6px 18px rgba(80,60,30,.13), inset 6px 0 10px -6px rgba(80,60,30,.25); }
.ipdiary-page::before { content: ""; position: absolute; left: 6px; top: 14px; bottom: 14px; width: 6px;
  background: radial-gradient(circle, rgba(80,60,30,.28) 2.2px, transparent 2.6px) 0 0 / 6px 22px repeat-y; }
.ipdiary-today { outline: 2px solid rgba(200,150,60,.45); outline-offset: 3px; }
.ipdiary-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; border-bottom: 1px solid rgba(90,70,40,.25); padding-bottom: 6px; margin-bottom: 10px; }
.ipdiary-date { font-family: "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif; font-size: 20px; font-weight: 700; letter-spacing: .04em; }
.ipdiary-date small { font-size: 13px; font-weight: 400; margin-left: 4px; opacity: .7; }
.ipdiary-tag { font-size: 12px; padding: 1px 8px; border-radius: 99px; background: #e9b850; color: #2a1c05; margin-left: 6px; vertical-align: middle; font-family: sans-serif; font-weight: 700; }
.ipdiary-wx { font-size: 13px; color: #5a4a30; white-space: nowrap; }
.ipdiary-route { display: flex; align-items: flex-start; gap: 4px; overflow-x: auto; padding: 7px 6px 8px 0; scrollbar-width: thin; }
.ipdiary-stop { flex: none; width: 66px; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.ipdiary-stop i { display: block; width: 58px; height: 58px; border-radius: 8px; background: #d9cfba center / cover no-repeat; box-shadow: 0 1px 3px rgba(0,0,0,.25); border: 2px solid #fff; position: relative; }
.ipdiary-stop i em { position: absolute; top: -6px; right: -6px; font-style: normal; font-size: 12px; line-height: 1; padding: 2px 4px; border-radius: 6px; background: #c8503c; color: #fff; font-weight: 700; }
.ipdiary-stop b { font-size: 12px; font-weight: 600; max-width: 66px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ipdiary-stop small { font-size: 12px; opacity: .65; font-variant-numeric: tabular-nums; }
.ipdiary-arrow { flex: none; align-self: center; margin-top: -26px; font-size: 13px; color: #a08a60; }
.ipdiary-more { flex: none; align-self: center; margin-top: -26px; font-size: 12px; color: #7a6a50; white-space: nowrap; }
.ipdiary-text { font-family: "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif; font-size: 15px; line-height: 28px; margin: 4px 0 12px; color: #2f2a22; }
.ipdiary-sign { display: block; text-align: right; font-size: 13px; color: #8a6a50; }
.ipdiary-map { position: relative; width: 100%; aspect-ratio: 4096 / 2751; border-radius: 8px; overflow: hidden; background: #c9d4cf center / cover no-repeat; box-shadow: inset 0 0 0 1px rgba(60,50,30,.2); filter: sepia(.25) saturate(.9); }
.ipdiary-map svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.ipdiary-dot { position: absolute; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; background: #fff; border: 2px solid #c8503c; box-sizing: border-box; }
.ipdiary-dot--s { width: 12px; height: 12px; margin: -6px 0 0 -6px; background: #c8503c; border-color: #fff; }
.ipdiary-dot--e { width: 12px; height: 12px; margin: -6px 0 0 -6px; background: #e9b850; border-color: #fff; }
.ipdiary-maplbl { margin-top: 4px; font-size: 12px; color: #7a6a50; display: flex; gap: 12px; flex-wrap: wrap; }
.ipdiary-maplbl span::before { content: ""; display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 4px; vertical-align: -1px; }
.ipdiary-maplbl .s::before { background: #c8503c; } .ipdiary-maplbl .e::before { background: #e9b850; }
.ipdiary-blank { text-align: center; padding: 26px 12px 22px 0; }
.ipdiary-blank p { font-family: "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif; font-size: 15px; line-height: 28px; color: #8a7a5c; margin: 0; }
.ipdiary-blank small { display: block; font-size: 12px; color: #a0907a; margin-top: 6px; }
.ipdiary-gap { text-align: center; font-size: 12px; color: #a0907a; letter-spacing: .1em; }
.ipdiary-gap::before, .ipdiary-gap::after { content: "・・・"; margin: 0 8px; opacity: .6; }
/* 本（1日1ページ・めくる） */
.ipdiary-nav { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ipdiary-nav button { min-height: 40px; padding: 6px 14px; border-radius: 99px; border: 1px solid rgba(90,70,40,.35); background: #fffaf0; color: #5a4a30; font-size: 13px; font-weight: 700; cursor: pointer; }
.ipdiary-nav button[disabled] { opacity: .3; cursor: default; }
.ipdiary-nav span { font: 13px "Hiragino Mincho ProN","Yu Mincho",serif; color: #6a5a40; letter-spacing: .08em; }
.ipdiary-stage { position: relative; perspective: 1600px; min-height: 300px; }
.ipdiary-stage > .ipdiary-page { transform-origin: 0 50%; backface-visibility: hidden; }
.ipdiary-page.is-old { position: absolute; left: 0; top: 0; width: 100%; box-sizing: border-box; z-index: 1; }
.ipdiary-page.flip-out { z-index: 3; animation: ipdiary-out .7s cubic-bezier(.45,.05,.55,.95) forwards; }
.ipdiary-page.flip-in { z-index: 3; animation: ipdiary-in .7s cubic-bezier(.45,.05,.55,.95) both; }
.ipdiary-page.flip-out::after, .ipdiary-page.flip-in::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; background: linear-gradient(90deg, rgba(60,40,10,0), rgba(60,40,10,.35)); animation: ipdiary-shade .7s ease both; }
.ipdiary-cover { position: absolute; inset: 0; z-index: 5; border-radius: 4px 12px 12px 4px; transform-origin: 0 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
  background: radial-gradient(ellipse at 30% 20%, rgba(255,255,255,.12), transparent 60%), repeating-linear-gradient(45deg, rgba(0,0,0,.05) 0 2px, transparent 2px 5px), #6b3a2a; color: #f3d9a0;
  box-shadow: inset 0 0 0 6px #5a2e20, inset 0 0 0 8px rgba(243,217,160,.5), 0 10px 26px rgba(0,0,0,.35); animation: ipdiary-cover 1.1s cubic-bezier(.5,0,.4,1) .45s forwards; }
.ipdiary-cover b { font: 700 24px "Hiragino Mincho ProN","Yu Mincho",serif; letter-spacing: .2em; }
.ipdiary-cover small { font-size: 12px; letter-spacing: .3em; opacity: .8; }
.ipdiary-cover i { width: 64px; height: 64px; border-radius: 50%; border: 2px solid rgba(243,217,160,.7); display: grid; place-items: center; font-style: normal; font-size: 30px; color: #f3d9a0; box-shadow: inset 0 0 0 4px rgba(90,46,32,.6), inset 0 0 0 5px rgba(243,217,160,.35); }
/* ポラロイド */
.ipdiary-pols { display: flex; gap: 10px; overflow-x: auto; padding: 14px 4px 10px; scrollbar-width: thin; }
.ipdiary-pol { position: relative; flex: none; width: 92px; padding: 5px 5px 4px; background: #fff; box-shadow: 0 3px 8px rgba(0,0,0,.22); transform: rotate(var(--rot)); animation: ipdiary-paste .55s cubic-bezier(.3,1.3,.5,1) both; animation-delay: var(--dl); }
.ipdiary-pol::before { content: ""; position: absolute; left: 50%; top: -8px; width: 40px; height: 14px; margin-left: -20px; background: rgba(230,200,140,.6); transform: rotate(calc(var(--rot) * -1.5)); box-shadow: 0 1px 1px rgba(0,0,0,.08); }
.ipdiary-pol i { display: block; width: 100%; aspect-ratio: 1; background: #d9cfba center/cover no-repeat; position: relative; }
.ipdiary-pol i em { position: absolute; top: 3px; left: 3px; font-style: normal; font-size: 12px; line-height: 1; padding: 2px 4px; border-radius: 4px; background: #c8503c; color: #fff; font-weight: 700; }
.ipdiary-pol b { display: block; margin-top: 4px; font: 600 12px "Hiragino Mincho ProN","Yu Mincho",serif; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ipdiary-pol small { display: block; font-size: 12px; color: #8a7a5c; font-variant-numeric: tabular-nums; }
/* 足あとの線 */
.ipdiary-draw { animation: ipdiary-draw var(--dur) linear .35s both; }
.ipdiary-dot { opacity: 0; animation: ipdiary-dot .35s cubic-bezier(.3,1.6,.5,1) forwards; animation-delay: var(--dl, 0s); }
.ipdiary-dot b { position: absolute; left: 50%; top: -17px; transform: translateX(-50%); font-size: 12px; line-height: 1; color: #fff; background: rgba(60,40,20,.75); padding: 1px 4px; border-radius: 4px; font-weight: 700; white-space: nowrap; }
@keyframes ipdiary-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes ipdiary-dot { 0% { opacity: 0; transform: scale(.2); } 100% { opacity: 1; transform: none; } }
@keyframes ipdiary-paste { 0% { opacity: 0; transform: translateY(-18px) scale(1.35) rotate(calc(var(--rot) + 10deg)); } 100% { opacity: 1; transform: rotate(var(--rot)); } }
@keyframes ipdiary-out { from { transform: rotateY(0); } to { transform: rotateY(-115deg); opacity: .4; } }
@keyframes ipdiary-in { from { transform: rotateY(-115deg); opacity: .4; } to { transform: rotateY(0); opacity: 1; } }
@keyframes ipdiary-shade { 0% { opacity: 0; } 50% { opacity: 1; } 100% { opacity: 0; } }
@keyframes ipdiary-cover { to { transform: rotateY(-120deg); opacity: 0; visibility: hidden; } }
@media (prefers-reduced-motion: reduce) {
  .ipdiary-book * { animation: none !important; }
  .ipdiary-cover { display: none; }
  .ipdiary-dot { opacity: 1; }
}
`);

  // ── 保存 ──
  function store() {
    const d = IslandPlay.data(ID);
    if (!d.days || typeof d.days !== "object") d.days = {};
    return d;
  }
  function keyToDate(k) { k = +k; return new Date(Math.floor(k / 10000), Math.floor(k / 100) % 100 - 1, k % 100); }
  function dayDiff(a, b) { return Math.round((keyToDate(a) - keyToDate(b)) / 86400000); }
  function prune(d, today) {
    const keys = Object.keys(d.days);
    keys.forEach(k => { const df = dayDiff(today, k); if (!(df >= 0 && df < KEEP_DAYS)) delete d.days[k]; });
    const rest = Object.keys(d.days).sort((a, b) => b - a);
    rest.slice(KEEP_DAYS).forEach(k => delete d.days[k]);
  }
  function inSeason(s) { try { return typeof kmTourInSeason === "function" && kmTourInSeason(s); } catch (e) { return false; } }
  function hhmm() { const t = new Date(); return ("0" + t.getHours()).slice(-2) + ":" + ("0" + t.getMinutes()).slice(-2); }

  function record(spotId, s, info) {
    const d = store(), today = IslandPlay.dayKey(); if (!today) return;
    prune(d, today);
    const now = IslandPlay.now() || {};
    const day = d.days[today] || (d.days[today] = { w: now.weather || "", v: [] });
    if (!Array.isArray(day.v)) day.v = [];
    const last = day.v[day.v.length - 1];
    if (last && last[0] === spotId) return;   // 同じ場所に居続けただけ
    const comp = (info && info.companion) || null;
    const flag = ((info && info.first) ? 1 : 0) | (inSeason(s) ? 2 : 0);
    day.v.push([spotId, hhmm(), now.k || "", comp, flag]);
    if (day.v.length > MAX_PER_DAY) day.v.splice(0, day.v.length - MAX_PER_DAY);
    IslandPlay.save();
    // 紀行の材料：その日の場所が5か所に達した時（1日1回）
    try {
      if (!day.kiko && typeof IslandPlay.kiko === "function") {
        const ids = []; day.v.forEach(e => { if (spotOk(e[0]) && ids.indexOf(e[0]) < 0) ids.push(e[0]); });
        if (ids.length >= 5) {
          const cnt = {}; day.v.forEach(e => { if (e[3]) cnt[e[3]] = (cnt[e[3]] || 0) + 1; });
          const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || null;
          day.kiko = 1; IslandPlay.save();
          IslandPlay.kiko("tourday", { places: ids.map(spotName), first: spotName(ids[0]), last: spotName(ids[ids.length - 1]), with: top, src: spotImg(ids[0]) });
        }
      }
    } catch (e) {}
  }

  // ── 表示の道具 ──
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
  function spotOk(id) { try { return !!(KONRON_SPOTS[id]) && (typeof _kmHiddenQuiet !== "function" || _kmHiddenQuiet(id)); } catch (e) { return false; } }
  function spotName(id) { const s = KONRON_SPOTS[id]; return s ? s.name : ""; }
  function spotImg(id) { const s = KONRON_SPOTS[id] || {}; return s.photo || s.gourmet || ""; }
  function pos(id) { try { if (typeof kmSpotPos === "function") return kmSpotPos(id); } catch (e) {} const p = (typeof KM_SPOT_POS !== "undefined") && KM_SPOT_POS[id]; return p ? { x: p[0], y: p[1] } : null; }
  function dist(a, b) { const p = pos(a), q = pos(b); return (p && q) ? Math.hypot(p.x - q.x, (p.y - q.y) * 0.67) : 0; }
  function who(k) {
    const n = (typeof KM_TOUR_NAME !== "undefined" && KM_TOUR_NAME[k]) || "";
    if (!n) return "";
    return k === "poro" ? n : n + "さん";
  }
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pick(arr, seed) { return arr[hash(seed) % arr.length]; }
  function fill(t, v) { return t.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : "")); }
  function todayCount() {
    try { const day = store().days[IslandPlay.dayKey()]; if (!day || !day.v) return 0;
      const u = {}; day.v.forEach(e => { if (spotOk(e[0])) u[e[0]] = 1; }); return Object.keys(u).length; } catch (e) { return 0; }
  }

  // ── ミミの日記の文（文の型。{…}は差し込み）──
  const T = {
    wx: {
      "快晴": ["今日の崑崙島は、雲ひとつない快晴でした！", "空がまっ青で、山の峰までくっきり見えた日でした！"],
      "晴れときどき霧": ["晴れたり霧が流れてきたり、空がいそがしい一日でした。", "ときどき霧が通りすぎて、そのたびに景色が消えたり出てきたりしました！"],
      "霧ふかし": ["朝から霧がふかくて、島がまるごと白い布にくるまれているみたいでした。", "霧がこくて、少し先も見えない日でした。でも、それがなんだかわくわくしました！"],
      "通り雨のち晴れ": ["通り雨がざっと降って、そのあとすっきり晴れました！", "雨あがりの石畳が、きらきら光っていました。"],
      "薄曇り": ["空はうすく曇っていて、光がやわらかい日でした。", "雲がうすくかかって、まぶしくない、歩きやすい日でした。"],
      "夕焼け雲": ["空に夕焼け色の雲がたなびいていました。", "雲が茜色にそまって、島じゅうが少し赤く見えました！"],
      "海風つよし": ["海からの風が強くて、髪がずっとぱたぱたしていました！", "風がびゅうびゅう吹いて、帽子を押さえながら歩きました。"]
    },
    wxAny: ["今日の天気は「{w}」でした。", "空は{w}。この島の空は、毎日ちがう顔をしています！"],
    first: ["{t}、最初に向かったのは{first}でした。", "{k}のうちに、まず{first}へ行きました！", "はじめの一歩は{first}から。{t}のことでした。", "{first}から、今日の旅がはじまりました。"],
    one: ["今日は{first}で、ゆっくり過ごしました。", "今日は{first}だけ。でも、それで十分な一日でした！"],
    two: ["{first}のあとは、{last}にも寄りました。", "それから{last}へ。二か所だけでも、足あとはちゃんと残りました！"],
    many: ["ぜんぶで{n}か所も歩きました。足が少しじんじんします！", "{first}から{last}まで、{n}か所をめぐりました。", "地図に足あとが{n}つも増えました！"],
    far: ["いちばん遠くまで行ったのは{far}です。ふり返ったら、{first}がずっと小さく見えました！", "{far}まで足をのばしました。こんなに遠くまで来られるなんて……！", "{far}は、今日の地図のいちばん端っこでした。"],
    farOkuchi: ["{far}を、遠くから眺めました。霧の向こうには、何があるんでしょう……？", "いちばん遠くに見えたのは{far}でした。近づいてはいけない気がして、そっと見ているだけにしました。"],
    new1: ["{new}には、今日はじめて行きました！　知らない景色がまたひとつ増えました。", "はじめての{new}。入口の前で、ちょっとどきどきしました。", "{new}は初めてでした。ここ、ずっと覚えていたいです！"],
    newN: ["はじめて行った場所が{m}つもありました。なかでも{new}が忘れられません！", "{new}など、初めての場所を{m}か所もめぐりました！"],
    comp: ["今日は{who}といっしょに歩きました。", "{who}が道を教えてくれたので、迷わずに済みました！", "{at}では、{who}がとなりにいてくれました。"],
    compPoro: ["ポロが、とことこついてきてくれました！", "{at}では、ポロがずっと鼻をひくひくさせていました。"],
    comp2: ["{who}や{who2}と、かわるがわる歩きました。", "{who}と、それから{who2}とも歩きました。にぎやかな一日でした！"],
    solo: ["今日はひとりで歩きました。自分の足音がよく聞こえました。", "だれにも頼らずに歩けた日でした。ちょっとだけ胸を張っています！"],
    season: ["{season}は、ちょうど見頃の時間でした！", "{season}に着いたら、いちばんきれいな時間でした。運がよかったです！", "{season}は、{sk}の光がぴったりでした。"],
    endNight: ["{last}を出るころには、もう灯りがともっていました。", "おやすみなさい、崑崙島。また明日！"],
    end: ["明日はどこへ行けるでしょう？　楽しみです！", "今日見たもの、ぜんぶ覚えておきたいです。", "また明日も、この島を歩きたいです！"]
  };

  function compose(dayKey, v) {
    const seed = String(dayKey);
    const ids = v.map(e => e[0]);
    const uniq = ids.filter((id, i) => ids.indexOf(id) === i);
    const firstE = v[0], lastE = v[v.length - 1];
    const vars = { w: "", first: spotName(firstE[0]), last: spotName(lastE[0]), t: firstE[1], k: firstE[2] || "朝", n: uniq.length };
    const out = [];
    // 1. 天気
    const day = store().days[dayKey] || {};
    vars.w = day.w || "";
    if (vars.w) {
      const sp = T.wx[vars.w];
      out.push(fill(sp && (hash(seed + "wxs") % 4) ? pick(sp, seed + "wx") : pick(T.wxAny, seed + "wxa"), vars));
    }
    // 2. 最初の場所
    out.push(fill(pick(T.first, seed + "first"), vars));
    // 3. 道のり
    const route = uniq.length === 1 ? fill(pick(T.one, seed + "one"), vars)
      : uniq.length === 2 ? fill(pick(T.two, seed + "two"), vars)
      : fill(pick(T.many, seed + "many"), vars);
    out.push(route);
    // 4. いちばん遠く
    let far = null, fd = 0;
    uniq.forEach(id => { const dd = dist(firstE[0], id); if (dd > fd) { fd = dd; far = id; } });
    if (far && ((uniq.length >= 3 && fd >= 9) || fd >= 20)) {
      const ok = (KONRON_SPOTS[far] || {}).cat === "okuchi";
      out.push(fill(pick(ok ? T.farOkuchi : T.far, seed + "far"), Object.assign({}, vars, { far: spotName(far) })));
    } else far = null;
    // 5. 初めての場所
    const news = uniq.filter(id => v.some(e => e[0] === id && (e[4] & 1)));
    if (news.length) {
      const nid = news.find(id => id !== far) || news[0];
      out.push(fill(pick(news.length === 1 ? T.new1 : T.newN, seed + "new"), Object.assign({}, vars, { new: spotName(nid), m: news.length })));
    }
    // 6. 誰と
    const cnt = {}; let solo = 0;
    v.forEach(e => { if (e[3]) cnt[e[3]] = (cnt[e[3]] || 0) + 1; else solo++; });
    const comps = Object.keys(cnt).filter(k => who(k)).sort((a, b) => cnt[b] - cnt[a]);
    if (comps.length >= 2) out.push(fill(pick(T.comp2, seed + "c2"), { who: who(comps[0]), who2: who(comps[1]) }));
    else if (comps.length === 1) {
      const atE = v.find(e => e[3] === comps[0]);
      const cv = { who: who(comps[0]), at: spotName(atE[0]) };
      out.push(fill(pick(comps[0] === "poro" ? T.compPoro : T.comp, seed + "c1"), cv));
    } else out.push(pick(T.solo, seed + "solo"));
    // 7. 見頃
    const se = v.find(e => (e[4] & 2) && e[0] !== far);
    if (se) out.push(fill(pick(T.season, seed + "season"), { season: spotName(se[0]), sk: se[2] || "昼" }));
    // 8. 締め
    const nightish = ["宵", "夜", "未明"].indexOf(lastE[2]) >= 0;
    out.push(fill(pick(nightish && (hash(seed + "en") % 2) ? T.endNight : T.end, seed + "end"), vars));
    // 4〜7文に整える（多ければ道のり→見頃の順で省く）
    while (out.length > 7) {
      const i = out.indexOf(route);
      if (i >= 0 && uniq.length > 1) out.splice(i, 1); else out.splice(out.length - 2, 1);
    }
    return out;
  }

  // ── ページ ──
  function dateHtml(k, isToday) {
    const dt = keyToDate(k);
    return `<div class="ipdiary-date">${dt.getMonth() + 1}月${dt.getDate()}日<small>（${WEEK[dt.getDay()]}）</small>${isToday ? `<span class="ipdiary-tag">今日</span>` : ""}</div>`;
  }
  const RM = () => { try { return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
  let uid = 0, BASE = 0;   // BASE＝表紙が開くのを待つ秒数（最初のページだけ）
  function routeHtml(v) {
    const max = 12, parts = [];
    v.slice(0, max).forEach((e, i) => {
      const rot = ((hash(e[0] + i) % 9) - 4) * 1.1;
      parts.push(`<div class="ipdiary-pol" style="--rot:${rot.toFixed(1)}deg;--dl:${(BASE + 0.15 + i * 0.13).toFixed(2)}s"><i style="background-image:url('${esc(spotImg(e[0]))}')">${(e[4] & 1) ? "<em>初</em>" : ""}</i><b>${esc(spotName(e[0]))}</b><small>${esc(e[1])}</small></div>`);
    });
    if (v.length > max) parts.push(`<span class="ipdiary-more" style="margin-top:0">…ほか${v.length - max}か所</span>`);
    return `<div class="ipdiary-pols">${parts.join("")}</div>`;
  }
  function mapHtml(v) {
    const pts = v.map(e => pos(e[0])).filter(Boolean);
    if (!pts.length) return "";
    const W = 40.96, H = 27.51, rm = RM();
    const P = pts.map(p => [p.x * W, p.y * H]);
    const line = P.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
    // 線を引く時間と、各点が現れる時刻（線の長さの割合に合わせる）
    const seg = [0]; for (let i = 1; i < P.length; i++) seg.push(seg[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const total = seg[seg.length - 1] || 1, dur = Math.min(4.2, 1 + (P.length - 1) * 0.45);
    const dots = pts.map((p, i) => {
      const c = i === 0 ? " ipdiary-dot--s" : (i === pts.length - 1 ? " ipdiary-dot--e" : "");
      const dl = rm ? 0 : (BASE + 0.35 + dur * seg[i] / total);
      return `<span class="ipdiary-dot${c}" style="left:${p.x}%;top:${p.y}%;--dl:${dl.toFixed(2)}s">${i === 0 ? "<b>はじまり</b>" : ""}</span>`;
    });
    if (dots.length > 1) dots.push(dots.shift());
    const id = "ipdiary-m" + (++uid);
    const path = "M" + P.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L");
    let svg = "";
    if (pts.length > 1) {
      svg = `<svg viewBox="0 0 4096 2751" preserveAspectRatio="none" aria-hidden="true">` +
        (rm ? "" : `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="4096" height="2751"><polyline class="ipdiary-draw" style="--dur:${dur.toFixed(2)}s;animation-delay:${(BASE + 0.35).toFixed(2)}s" points="${line}" fill="none" stroke="#fff" stroke-width="90" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></mask></defs>`) +
        `<polyline points="${line}" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="66" stroke-linejoin="round" stroke-linecap="round"${rm ? "" : ` mask="url(#${id})"`}/>` +
        `<polyline points="${line}" fill="none" stroke="#c8503c" stroke-width="38" stroke-dasharray="70 50" stroke-linejoin="round" stroke-linecap="round"${rm ? "" : ` mask="url(#${id})"`}/>` +
        (rm ? "" : `<g opacity="0"><set attributeName="opacity" to="1" begin="${(BASE + 0.35).toFixed(2)}s" fill="freeze"/><circle r="62" fill="#e9b850" stroke="#fff" stroke-width="16"/><g transform="translate(-33,-33) scale(2.75)" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${(typeof GI_PATHS !== "undefined" && GI_PATHS.footprints) || ""}</g>` +
          `<animateMotion dur="${dur.toFixed(2)}s" begin="${(BASE + 0.35).toFixed(2)}s" fill="freeze" path="${path}"/><set attributeName="opacity" to="0" begin="${(BASE + 0.35 + dur + 0.2).toFixed(2)}s" fill="freeze"/></g>`) +
        `</svg>`;
    }
    return `<div class="ipdiary-map" style="background-image:url('images/konron/island_map.webp')">${svg}${dots.join("")}</div>` +
      `<div class="ipdiary-maplbl"><span class="s">はじまり</span>${pts.length > 1 ? `<span class="e">さいご</span>` : ""}</div>`;
  }
  function pageHtml(k, day, isToday) {
    const v = (day.v || []).filter(e => Array.isArray(e) && spotOk(e[0]));
    if (!v.length) return blankHtml(k, isToday);
    const w = day.w || "";
    const head = `<div class="ipdiary-head">${dateHtml(k, isToday)}${w ? `<span class="ipdiary-wx">${(typeof kmWxGi === "function" && kmWxGi(w)) || WEATHER_IC[w] || ""} ${esc(w)}</span>` : ""}</div>`;
    let text = "";
    try { text = compose(k, v).map(esc).join(""); } catch (e) { text = ""; }
    return `<section class="ipdiary-page${isToday ? " ipdiary-today" : ""}">${head}${routeHtml(v)}${mapHtml(v)}`
      + `<p class="ipdiary-text" style="margin-top:12px">${text}<span class="ipdiary-sign">— ミミ</span></p></section>`;
  }
  function blankHtml(k, isToday) {
    return `<section class="ipdiary-page${isToday ? " ipdiary-today" : ""}"><div class="ipdiary-head">${dateHtml(k, isToday)}</div>`
      + `<div class="ipdiary-blank"><p>まだ白いページ。</p><small>${isToday ? "島のどこかへ出かけると、ここに今日の道のりが書かれます" : "この日は、島を歩きませんでした"}</small></div></section>`;
  }

  function openDiary() {
    const sh = IslandPlay.sheet((typeof kmPlayTitle === "function") ? kmPlayTitle(ID, "旅の日記") : "旅の日記");
    let keys = [], today = 0, d = null;
    try {
      d = store(); today = IslandPlay.dayKey();
      if (today) prune(d, today);
      keys = [String(today)].concat(Object.keys(d.days).filter(k => String(k) !== String(today)).sort((a, b) => b - a));
    } catch (e) { keys = [String(IslandPlay.dayKey())]; }
    let idx = 0, busy = false;
    const pageOf = i => {
      const k = keys[i], isToday = String(k) === String(today);
      try { return pageHtml(k, (d && d.days[k]) || {}, isToday); } catch (e) { return blankHtml(k, isToday); }
    };
    const gapNote = i => { if (i <= 0) return ""; const g = dayDiff(keys[i - 1], keys[i]) - 1; return g > 0 ? `<div class="ipdiary-gap">この前に 白いページ ${g}日</div>` : ""; };
    sh.body.innerHTML = `<div class="ipdiary-book"><div class="ipdiary-lead">歩いた島が、一日一ページになります</div>
      <div class="ipdiary-nav"><button data-dir="-1">◀ 新しい日</button><span></span><button data-dir="1">前の日 ▶</button></div>
      <div class="ipdiary-stage">${(BASE = RM() ? 0 : 1.2, "")}${pageOf(0)}${(BASE = 0, "")}${RM() ? "" : `<div class="ipdiary-cover"><i>${G("mountain")}</i><b>ミミの旅の日記</b><small>KONRON ISLAND</small></div>`}</div>
      <div class="ipdiary-gapbox"></div></div>`;
    const stage = sh.body.querySelector(".ipdiary-stage"), lab = sh.body.querySelector(".ipdiary-nav span");
    const prevB = sh.body.querySelector('[data-dir="-1"]'), nextB = sh.body.querySelector('[data-dir="1"]');
    const gapBox = sh.body.querySelector(".ipdiary-gapbox");
    const paintNav = () => {
      lab.textContent = (idx + 1) + " / " + keys.length + " ページ";
      prevB.disabled = idx <= 0; nextB.disabled = idx >= keys.length - 1;
      gapBox.innerHTML = gapNote(idx + 1);
      if (keys.length <= 1) gapBox.innerHTML = `<div class="ipdiary-gap">直近30日ぶんを残します</div>`;
    };
    const turn = dir => {
      const ni = idx + dir; if (busy || ni < 0 || ni >= keys.length) return;
      const old = stage.querySelector(".ipdiary-page");
      const tmp = document.createElement("div"); tmp.innerHTML = pageOf(ni);
      const nw = tmp.firstElementChild; if (!nw) return;
      idx = ni; paintNav();
      if (RM() || !old) { if (old) old.remove(); stage.appendChild(nw); return; }
      busy = true;
      old.classList.add("is-old");
      stage.insertBefore(nw, old);
      if (dir > 0) old.classList.add("flip-out"); else nw.classList.add("flip-in");
      setTimeout(() => { old.remove(); nw.classList.remove("flip-in"); busy = false; }, 720);
      try { sh.body.scrollTop = 0; } catch (e) {}
    };
    prevB.onclick = () => turn(-1);
    nextB.onclick = () => turn(1);
    let sx = null;
    stage.addEventListener("touchstart", ev => { sx = ev.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", ev => { if (sx == null) return; const dx = ev.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) turn(dx < 0 ? 1 : -1); }, { passive: true });
    const cv = stage.querySelector(".ipdiary-cover"); if (cv) setTimeout(() => cv.remove(), 1700);
    paintNav();
  }

  IslandPlay.register({
    id: ID, order: 70,
    hub: () => ({ ic: "📔", title: "旅の日記", sub: "今日 " + todayCount() + "か所", badge: null, open: openDiary }),
    spot: null,
    arrive: (spotId, s, info) => { try { record(spotId, s, info); } catch (e) {} }
  });
})();
