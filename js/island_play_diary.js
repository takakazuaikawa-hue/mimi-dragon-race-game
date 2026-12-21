// =========================================================================
// island_play_diary.js — 島あそび「ミミの旅の日記」（コイン/レースの数値に一切触れない）
// =========================================================================
//   着くたびに、その日の記録へ「場所・時刻・時間帯・一緒にいた人」を足す（直近30日）。
//   日記帳を開くと、日ごとのページを新しい順に：天気・道のり（写真の列）・ミミの日記の文・島全図の足あと。
//   文は日付から決まる（同じ日なら同じ文）。保存＝IslandPlay.data("diary") = { days: { "20261206": {w, v:[[id,"HH:MM",k,comp,flag],...]} } }
//     flag：1＝その場所は初めて／2＝見頃の時間だった。各日、写真の目印 pin と一言 memo を任意で記録。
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
.ipdiary-pols { position:relative; display: flex; gap: 10px; overflow-x: auto; padding: 14px 4px 10px; scrollbar-width: thin; }
.ipdiary-page button.ipdiary-pol { display:block; color:#34291f; text-align:center; border:1px solid #d2cabb; border-radius:1px; }
.ipdiary-page button.ipdiary-pol[aria-pressed=true] {outline:3px solid #b75a33;outline-offset:-3px}
.ipdiary-page button.ipdiary-pol.chosen i::after {content:"★";position:absolute;right:3px;bottom:2px;color:#ffdf85;text-shadow:0 1px 4px #26170a}
.ipdiary-saved {display:block;min-height:0;white-space:pre-wrap;overflow-wrap:anywhere;color:#884522;font-size:16px;font-family:"Yu Mincho",serif;line-height:1.65}
.ipdiary-saved:not(:empty) {margin:8px 0}
.ipdiary-page .ipdiary-words {display:flex;flex-wrap:wrap;gap:6px;margin:0 auto 12px;align-items:center}
.ipdiary-page .ipdiary-words textarea {border:1px solid #c3ad8b;width:100%;padding:6px 9px;box-sizing:border-box;resize:vertical;background:#fffdf8;border-radius:8px;color:#543216;font-size:16px;min-height:60px}
.ipdiary-page .ipdiary-words small{font-size:12px;color:#6a5843}
.ipdiary-page .ipdiary-words button,.ipdiary-page .ipdiary-pen,.ipdiary-page .ipdiary-where {border:1px solid #9f7957;background:#fff9ed;color:#784b25;box-shadow:none;border-radius:10px;font-size:13px;min-height:42px;line-height:1.4;padding:8px 11px;white-space:normal}
.ipdiary-page .ipdiary-pen[hidden],.ipdiary-page .ipdiary-saved[hidden] {display:none}
.ipdiary-page .ipdiary-pen {color:#774419;text-align:left;display:block;width:100%;margin:8px auto}
.ipdiary-page .ipdiary-where {display:flex;align-items:center;justify-content:space-between;text-align:left;width:100%;margin:6px 0;font-weight:700}
.ipdiary-page .ipdiary-where small {display:block;color:#736451;font-size:12px}
.ipdiary-map .ipdiary-pin {position:absolute;display:block;transform:translate(-50%,-50%);width:24px;height:24px;box-sizing:border-box;box-shadow:0 0 0 2px #522818,0 1px 9px #0009;background:#ecad352b;border:3px solid #ffed85;border-radius:100%;pointer-events:none;z-index:2}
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
    first: ["{t}、最初に向かったのは{first}でした。", "{k}のうちに、まず{first}へ行きました！", "はじめの一歩は{first}から。{t}のことでした。", "{first}から、今日の旅がはじまりました。"],
    one: ["今日は{first}で、ゆっくり過ごしました。", "今日は{first}だけ。でも、それで十分な一日でした！"],
    two: ["{last}にも寄ってみました。", "それから{last}へ。二か所だけでも、足あとはちゃんと残りました！"],
    many: ["ぜんぶで{n}か所も歩きました。足が少しじんじんします！", "{first}から{last}まで、{n}か所をめぐりました。", "地図に足あとが{n}つも増えました！"],
    far: ["いちばん遠くまで行ったのは{far}です。", "{far}まで足をのばしました。", "{far}は、今日の地図のいちばん端っこでした。"],
    new1: ["{new}には、今日はじめて行きました！　知らない景色がまたひとつ増えました。", "はじめての{new}。入口の前で、ちょっとどきどきしました。", "{new}は初めてでした。ここ、ずっと覚えていたいです！"],
    newN: ["はじめて行った場所が{m}つもありました。なかでも{new}が忘れられません！", "{new}など、初めての場所を{m}か所もめぐりました！"],
    comp: ["今日は{who}といっしょに歩きました。", "{who}が道を教えてくれたので、迷わずに済みました！", "{at}では、{who}がとなりにいてくれました。"],
    compPoro: ["ポロが、とことこついてきてくれました！", "{at}では、ポロがずっと鼻をひくひくさせていました。"],
    comp2: ["{who}や{who2}と、かわるがわる歩きました。", "{who}と、それから{who2}とも歩きました。にぎやかな一日でした！"],
    solo: ["今日はひとりで歩きました。自分の足音がよく聞こえました。", "だれにも頼らずに歩けた日でした。ちょっとだけ胸を張っています！"],
  };

  function compose(dayKey, v) {
    const seed = String(dayKey);
    const ids = v.map(e => e[0]);
    const uniq = ids.filter((id, i) => ids.indexOf(id) === i);
    const firstE = v[0], lastE = v[v.length - 1];
    const vars = { first:spotName(firstE[0]), last:spotName(lastE[0]), t:firstE[1], k:firstE[2]||"朝", n:uniq.length };
    const out=[];
    // 天気は欄外に。歩いた時刻と矛盾する光景や、一度通っただけの場所を重ねない。
    if(uniq.length===1)out.push(fill(pick(T.one,seed+"one"),vars));
    else {
      out.push(fill(pick(T.first,seed+"first"),vars));
      const news=uniq.filter(id=>id!==firstE[0] && v.some(e=>e[0]===id&&(e[4]&1)));
      const far=uniq.reduce((far,id)=>dist(firstE[0],id)>dist(firstE[0],far)?id:far,firstE[0]);
      if (news.length) {
        const n=news.length+Number(!!(firstE[4]&1));
        const nid=pick(news,seed+"place");
        out.push(fill(pick(n===1 ? T.new1:T.newN,seed+"new"),{new:spotName(nid),m:n}));
      } else if (dist(firstE[0],far)>12) {
        out.push(fill(pick(T.far,seed+"far"),{far:spotName(far)}));
      } else if(firstE[0]!==lastE[0]) {
        out.push(fill(pick(uniq.length===2 ? T.two:T.many,seed+"route"),vars));
      }
    }
    // 6. 誰と
    const cnt = {};
    v.forEach(e => { if (e[3]) cnt[e[3]] = (cnt[e[3]] || 0) + 1; });
    const comps = Object.keys(cnt).filter(k => who(k)).sort((a, b) => cnt[b] - cnt[a]);
    if (comps.length >= 2) out.push(fill(pick(T.comp2, seed + "c2"), { who: who(comps[0]), who2: who(comps[1]) }));
    else if (comps.length === 1) {
      const atE = v.find(e => e[3] === comps[0]);
      const cv = { who: who(comps[0]), at: spotName(atE[0]) };
      out.push(fill(pick(comps[0] === "poro" ? T.compPoro : T.comp, seed + "c1"), cv));
    } else out.push(pick(T.solo, seed + "solo"));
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
    const parts = [];
    v.forEach((e, i) => {
      const rot = ((hash(e[0] + i) % 9) - 4) * 1.1;
      parts.push(`<button type="button" class="ipdiary-pol" data-index="${i}" style="--rot:${rot.toFixed(1)}deg;--dl:${(BASE + 0.15 + Math.min(i,3) * 0.13).toFixed(2)}s"><i style="background-image:url('${esc(spotImg(e[0]))}')">${(e[4] & 1) ? "<em>初</em>" : ""}</i><b>${esc(spotName(e[0]))}</b><small>${esc(e[1])}</small></button>`);
    });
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
    return `<section class="ipdiary-page${isToday ? " ipdiary-today" : ""}">${head}${routeHtml(v)}<button type="button" class="ipdiary-where"></button>${mapHtml(v)}<span class="ipdiary-saved"></span><button type="button" class="ipdiary-pen"></button>`
      + `<p class="ipdiary-text" style="margin-top:12px">${text}<span class="ipdiary-sign">— ミミ</span></p></section>`;
  }
  function blankHtml(k, isToday) {
    return `<section class="ipdiary-page${isToday ? " ipdiary-today" : ""}"><div class="ipdiary-head">${dateHtml(k, isToday)}</div>`
      + `<div class="ipdiary-blank"><p>まだ白いページ。</p><small>${isToday ? "島のどこかへ出かけると、ここに今日の道のりが書かれます" : "この日は、島を歩きませんでした"}</small></div></section>`;
  }

  function openDiary(startKey) {
    const sh = IslandPlay.sheet((typeof kmPlayTitle === "function") ? kmPlayTitle(ID, "旅の日記") : "旅の日記");
    let keys = [], today = 0, d = null;
    try {
      d = store(); today = IslandPlay.dayKey();
      if (today) prune(d, today);
      keys = [String(today)].concat(Object.keys(d.days).filter(k => String(k) !== String(today)).sort((a, b) => b - a));
    } catch (e) { keys = [String(IslandPlay.dayKey())]; }
    let idx = Math.max(0,keys.indexOf(String(startKey))), busy = false;
    const pageOf = i => {
      const k = keys[i], isToday = String(k) === String(today);
      try { return pageHtml(k, (d && d.days[k]) || {}, isToday); } catch (e) { return blankHtml(k, isToday); }
    };
    const gapNote = i => { if (i <= 0) return ""; const g = dayDiff(keys[i - 1], keys[i]) - 1; return g > 0 ? `<div class="ipdiary-gap">この前に 白いページ ${g}日</div>` : ""; };
    sh.body.innerHTML = `<div class="ipdiary-book"><div class="ipdiary-lead">写真を選ぶと、地図でその場所が光ります</div>
      <div class="ipdiary-nav"><button data-dir="-1">◀ 新しい日</button><span></span><button data-dir="1">前の日 ▶</button></div>
      <div class="ipdiary-stage">${(BASE = RM() ? 0 : 1.2, "")}${pageOf(idx)}${(BASE = 0, "")}${RM() ? "" : `<div class="ipdiary-cover"><i>${G("mountain")}</i><b>ミミの旅の日記</b><small>KONRON ISLAND</small></div>`}</div>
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
    const owner=state.player;
    // 同じ場所への別の時刻の訪問も写真ごとにたどれる。文章は端末の旅の日記にだけ残す。
    const bind = (page,key)=>{
      const day=d?.days?.[key];
      const v=(day?.v||[]).filter(e=>Array.isArray(e)&&spotOk(e[0]));
      if(!page || !v.length)return;
      const cards=Array.from(page.querySelectorAll(".ipdiary-pol"));
      const saved=page.querySelector(".ipdiary-saved"), write=page.querySelector(".ipdiary-pen");
      const here=page.querySelector(".ipdiary-where"),map=page.querySelector(".ipdiary-map");
      const active=v.findIndex(e=>e[0]===day.pin?.id&&e[1]===day.pin?.time);
      let selected=active<0?v.length-1:active;
      const select=i=>{
        const e=v[i]; if(!e || busy || page.querySelector("form"))return;
        selected=i;
        cards.forEach((b,j)=>{
          b.setAttribute("aria-pressed",String(i===j));
          b.classList.toggle("chosen",v[j][0]===day.pin?.id&&v[j][1]===day.pin?.time);
        });
        const pt=pos(e[0]);
        map?.querySelector(".ipdiary-pin")?.remove();
        if(pt && map){
          const pin=document.createElement("i");pin.className="ipdiary-pin";
          pin.style.left=pt.x+"%";pin.style.top=pt.y+"%";map.append(pin);
        }
        const whoAt=who(e[3]);
        here.innerHTML='<span>'+esc(spotName(e[0]))+'<small>'+esc(e[1])+(whoAt?"　"+esc(whoAt)+"と":"")+'</small></span><span>もう一度行く ›</span>';
        const memo=typeof day.memo==="string"?day.memo:"";
        saved.textContent=memo;
        write.textContent=day.pin ? "★ "+spotName(day.pin.id)+"　写真と一言を変える" : "☆ この日の一枚を選んで、一言残す";
      };
      const reveal=()=>{
        const rail=page.querySelector(".ipdiary-pols");
        const item=cards[selected];
        if(!rail || !item)return;
        rail.scrollLeft=item.offsetLeft-(rail.clientWidth-item.offsetWidth)/2;
      };
      cards.forEach((b,i)=>b.onclick=()=>{select(i);reveal();});
      here.onclick=()=>{
        if(busy || state.player!==owner || page.querySelector("form"))return;
        const id=v[selected][0];
        if(!spotOk(id) || !_kmSpotOpen(KONRON_SPOTS[id]))return;
        if(!kmGotoSpot(id))return;
        sh.close();
        const head=document.querySelector("#km-panel .km-card-head");
        if(head){
          const back=document.createElement("button");back.type="button";back.className="jl-side-talk";
          back.textContent="‹ 旅の日記に戻る";
          back.onclick=()=>openDiary(key);
          head.after(back);
        }
      };
      write.onclick=()=>{
        if(busy || page.querySelector("form"))return;
        const e=v[selected],form=document.createElement("form");
        form.className="ipdiary-words";
        form.innerHTML='<b>★ '+esc(spotName(e[0]))+'</b><small>旅の日記にだけ残ります</small><textarea rows="2" maxlength="80" aria-label="旅の日記に一言" placeholder="いちばん覚えていたいことは？"></textarea><button type="submit">このページに残す</button><button type="button">やめる</button>';
        const input=form.querySelector("textarea");
        input.value=day.memo || "";
        const leave=()=>{
          form.remove();write.hidden=false;saved.hidden=false;
          [...cards,here].forEach(b=>b.disabled=false);
          select(selected);paintNav();write.focus({preventScroll:true});
        };
        form.querySelector('button[type="button"]').onclick=leave;
        form.onsubmit=evt=>{
          evt.preventDefault();
          if(state.player!==owner || !sh.el.isConnected)return;
          const before=day.pin,old=day.memo;
          day.memo=input.value.trim().slice(0,80);
          day.pin={id:e[0],time:e[1]};
          if(!saveGame()){
            day.memo=old;day.pin=before;
            form.querySelector("small").textContent="保存できません。空き容量を確認してください。";
            return;
          }
          leave();
        };
        [...cards,here,prevB,nextB].forEach(b=>b.disabled=true);
        write.hidden=true;saved.hidden=true;write.after(form);input.focus({preventScroll:true});
        form.scrollIntoView({block:"nearest"});
      };
      select(selected);requestAnimationFrame(reveal);
    };
    bind(stage.querySelector(".ipdiary-page"),keys[idx]);
    const turn = dir => {
      if (stage.querySelector("form")) return;
      const ni = idx + dir; if (busy || ni < 0 || ni >= keys.length) return;
      const old = stage.querySelector(".ipdiary-page");
      const tmp = document.createElement("div"); tmp.innerHTML = pageOf(ni);
      const nw = tmp.firstElementChild; if (!nw) return;
      idx = ni; paintNav();bind(nw,keys[idx]);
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
    stage.addEventListener("touchstart", ev => { sx = ev.target.closest(".ipdiary-pols,form,button") ? null : ev.touches[0].clientX; }, { passive: true });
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
