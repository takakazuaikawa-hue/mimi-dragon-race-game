// =========================================================================
// island_play_shiori.js — 島あそび「旅のしおり」：今日のお題3つ（表示専用メタ・コイン/レースの数値に触れない）
// =========================================================================
// ・毎日（IslandPlay.dayKey）お題を3つ。種類は15。その日に行ける場所だけで達成できるものから選ぶ。
// ・着いた時（arrive）に判定→しおりに判。写真のお題は photoStars を「お題を出した時点の値」と見比べる。
// ・返りは記録（判の日・累計・連続）と称号の文字だけ。
// 保存：IslandPlay.data("shiori") = { day, q:[{k,p,done,at}], base:{spotId:★}, log:{dayKey:判の数}, total, full, best, titles:{id:dayKey} }
// =========================================================================
(function () {
  "use strict";
  if (typeof IslandPlay === "undefined") return;
  const ID = "shiori";

  // ── 小道具 ──────────────────────────────────────────────
  const SP = id => (typeof KONRON_SPOTS !== "undefined" && KONRON_SPOTS[id]) || null;
  const okSpot = id => { try { const s = SP(id); return !!s && s.cat !== "okuchi" && IslandPlay.open(id); } catch (e) { return false; } };
  const allOpen = () => { try { return Object.keys(KONRON_SPOTS).filter(okSpot); } catch (e) { return []; } };
  const areaOf = id => { try { return (typeof _kmAreaOf === "function") ? _kmAreaOf(id) : null; } catch (e) { return null; } };
  const areaById = aid => { try { return KONRON_AREAS.find(a => a.id === aid) || null; } catch (e) { return null; } };
  const visits = id => { try { return (typeof kmTourVisits === "function") ? kmTourVisits(id) : 0; } catch (e) { return 0; } };
  const inSeason = s => { try { return (typeof kmTourInSeason === "function") && kmTourInSeason(s); } catch (e) { return false; } };
  const trailUniq = () => { try { return (typeof kmTourTrail === "function") ? Array.from(new Set(kmTourTrail())) : []; } catch (e) { return []; } };
  const stars = () => { try { return Object.assign({}, ((state.player || {}).kurashi || {}).photoStars || {}); } catch (e) { return {}; } };
  const met = k => { try { return (typeof _kmTourMet === "function") && _kmTourMet(k); } catch (e) { return false; } };
  const NAME = k => (typeof KM_TOUR_NAME !== "undefined" && KM_TOUR_NAME[k]) || "";
  const guideOf = cat => (typeof KM_GUIDE !== "undefined" && KM_GUIDE[cat]) || null;
  const dist = (a, b) => { try { const d = kmTourDist(a, b); return d == null ? 999 : d; } catch (e) { return 999; } };
  const here = () => { try { return IslandPlay.here(); } catch (e) { return null; } };
  const nearFirst = ids => { const h = here(); if (!h) return ids.slice(); return ids.slice().sort((a, b) => dist(h, a) - dist(h, b)); };
  const esc = v => String(v == null ? "" : v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const img = id => { const s = SP(id); if (!s) return ""; if (s.photo || s.gourmet) return s.photo || s.gourmet; const a = areaOf(id); return a ? "images/konron/area_" + a.id + ".webp" : ""; };

  // 海辺・高いところ（地図と写真で確かめた場所）
  const SEA = ["mistra", "kirimina", "hotel", "cafe", "kissaten", "ushiome_dora", "rooftoppool", "lounge", "sena", "bangara", "shiranami", "tsukikage",
    "hoshiuo", "quaybar", "suijo_ichi", "ryoshimeshi", "kibishis", "tsubasa_dana"];
  const HIGH_AREAS = ["cliff", "falls"];
  const HIGH_EXTRA = ["lounge", "rooftoppool"];
  // 天気ごとの「今日はここ」
  const WEATHER = {
    "霧ふかし":       { t: "霧の日は湾へ", hint: "霧の湾と港。船影は霧の日がいちばん", ids: ["mistra", "ushiome_dora", "kirimina", "rg_mist", "dakon"] },
    "晴れときどき霧": { t: "霧の日は湾へ", hint: "晴れ間に霧が流れる日。湾の入口を見に", ids: ["mistra", "ushiome_dora", "kirimina", "rg_mist", "dakon"] },
    "快晴":           { t: "快晴の日は浜へ", hint: "雲ひとつない日は、南の白砂と浅瀬", ids: ["sena", "shiranami", "bangara", "tsubo_roji", "cafe", "gelato"] },
    "海風つよし":     { t: "風の日は崖の上へ", hint: "下から吹き上がる風に、翼の竜が乗る日", ids: ["kibishis", "kazami_yagura", "tsubasa_dana", "hoshimi", "rg_vento"] },
    "夕焼け雲":       { t: "夕焼けの見える場所へ", hint: "西の空がよく見える場所。夕方に着けば最高", ids: ["hotel", "rooftoppool", "kazami_yagura", "quaybar", "bangara", "lounge"] },
    "通り雨のち晴れ": { t: "雨あがりは滝へ", hint: "雨のあとは水が増えて、谷の音が変わる", ids: ["lumina", "ryujin_falls", "tanada", "lodge"] },
    "薄曇り":         { t: "曇りの日は湯と喫茶へ", hint: "光がやわらかい日は、湯けむりか古い喫茶で", ids: ["uroko", "ashiyu_dori", "jigoku_mushi", "hoshizora", "kissaten", "oyakata"] }
  };
  const GENRE = {
    shop: "ショッピングの店をのぞく", race: "レースの土地に立つ", oshi: "推し活の場所へ", stay: "宿と余韻の場所へ",
    civic: "島の施設を訪ねる", view: "絶景を見に行く", port: "港と街を歩く", food: "食べ歩きの店へ"
  };

  // ── お題の種類（15）──────────────────────────────────────
  //   avail(rnd) → p（param）| undefined（今日は出せない）。match(id, s, info, q) → 達成か。cands(q) → 行き先候補。
  const KINDS = {
    area: {
      avail: rnd => { const as = (KONRON_AREAS || []).filter(a => a.id !== "okuchi" && a.spots.some(okSpot)); return as.length ? as[Math.floor(rnd() * as.length)].id : undefined; },
      label: q => { const a = areaById(q.p); return (a ? a.name : "島のどこか") + "を歩く"; },
      hint: () => "そのエリアのどこか1か所に立ち寄る",
      match: (id, s, info, q) => { const a = areaOf(id); return !!a && a.id === q.p; },
      cands: q => { const a = areaById(q.p); return a ? a.spots.filter(okSpot) : []; },
      img: q => "images/konron/area_" + q.p + ".webp"
    },
    season: {
      avail: () => allOpen().some(id => { const t = SP(id).time; return t && t !== "—"; }) ? 1 : undefined,
      label: () => "いまが見頃の場所へ",
      hint: () => "見頃の時間帯に、その場所へ着く（時間で候補が変わる）",
      match: (id, s) => inSeason(s),
      cands: () => allOpen().filter(id => inSeason(SP(id)))
    },
    fresh: {
      avail: () => allOpen().some(id => visits(id) === 0) ? 1 : undefined,
      label: () => "まだ行ったことのない場所へ",
      hint: () => "はじめての場所に、一歩だけでも",
      match: (id, s, info) => !!(info && info.first),
      cands: () => allOpen().filter(id => visits(id) === 0)
    },
    steps: {
      avail: rnd => 3 + Math.floor(rnd() * 3),
      label: q => "今日 " + q.p + "か所めぐる",
      hint: q => "いま " + Math.min(trailUniq().length, q.p) + " / " + q.p + " か所",
      match: (id, s, info, q) => trailUniq().length >= q.p,
      cands: () => { const t = trailUniq(); return allOpen().filter(id => t.indexOf(id) < 0); }
    },
    walkwith: {
      avail: rnd => {
        const ks = (typeof KM_TOUR_PARTY !== "undefined" ? KM_TOUR_PARTY : []).filter(met);
        return ks.length ? ks[Math.floor(rnd() * ks.length)] : undefined;
      },
      label: q => NAME(q.p) + "と歩く",
      hint: q => "「今日いっしょに歩く人」で" + NAME(q.p) + "を選ぶか、おまかせで" + NAME(q.p) + "の得意な場所へ",
      match: (id, s, info, q) => !!info && info.companion === q.p,
      cands: q => { const g = allOpen().filter(id => guideOf(SP(id).cat) === q.p); return g.length ? g : allOpen(); }
    },
    meal: {
      avail: () => (typeof KM_SPOT_MEALS !== "undefined" && allOpen().some(id => KM_SPOT_MEALS[id])) ? 1 : undefined,
      label: () => "「ここで食べる」のある店に寄る",
      hint: () => "その店の名物が食べられる場所へ",
      match: id => typeof KM_SPOT_MEALS !== "undefined" && !!KM_SPOT_MEALS[id],
      cands: () => allOpen().filter(id => typeof KM_SPOT_MEALS !== "undefined" && KM_SPOT_MEALS[id])
    },
    photo: {
      avail: () => (typeof pgOpen === "function" && allOpen().some(id => SP(id).photo)) ? 1 : undefined,
      label: () => "写真で★2以上を撮る",
      hint: () => "スポットで撮って★2以上（まだ★2に届いていない場所がねらい目）",
      match: () => false,   // 写真は photoStars の見比べで判定（下の photoCheck）
      cands: () => {
        const st = stars(), ids = allOpen().filter(id => SP(id).photo);
        const low = ids.filter(id => (st[id] || 0) < 2);
        let pm = null; try { if (typeof _kmPhotoMission === "function") pm = _kmPhotoMission(); } catch (e) {}
        const out = (low.length ? low : ids);
        if (pm && out.indexOf(pm) >= 0) { out.splice(out.indexOf(pm), 1); out.unshift(pm); }
        return out;
      }
    },
    sea: {
      avail: () => SEA.some(okSpot) ? 1 : undefined,
      label: () => "海辺の場所へ",
      hint: () => "潮の匂いのする場所なら、どこでも",
      match: id => SEA.indexOf(id) >= 0 || (() => { const a = areaOf(id); return !!a && (a.id === "beach" || a.id === "fishing"); })(),
      cands: () => allOpen().filter(id => KINDS.sea.match(id))
    },
    high: {
      avail: () => allOpen().some(id => KINDS.high.match(id)) ? 1 : undefined,
      label: () => "高いところへ（崖・滝）",
      hint: () => "崖の上、滝の谷、屋上。見下ろせる場所へ",
      match: id => HIGH_EXTRA.indexOf(id) >= 0 || (() => { const a = areaOf(id); return !!a && HIGH_AREAS.indexOf(a.id) >= 0; })(),
      cands: () => allOpen().filter(id => KINDS.high.match(id))
    },
    onsen: {
      avail: () => allOpen().some(id => SP(id).cat === "onsen") ? 1 : undefined,
      label: () => "温泉で一息",
      hint: () => "湯けむりの立つ場所へ",
      match: (id, s) => !!s && s.cat === "onsen",
      cands: () => allOpen().filter(id => SP(id).cat === "onsen")
    },
    weather: {
      avail: () => { const w = WEATHER[IslandPlay.now().weather]; return (w && w.ids.some(okSpot)) ? IslandPlay.now().weather : undefined; },
      label: q => (WEATHER[q.p] || {}).t || "今日の天気の場所へ",
      hint: q => "今日は「" + q.p + "」。" + ((WEATHER[q.p] || {}).hint || ""),
      match: (id, s, info, q) => ((WEATHER[q.p] || {}).ids || []).indexOf(id) >= 0,
      cands: q => ((WEATHER[q.p] || {}).ids || []).filter(okSpot)
    },
    genre: {
      avail: rnd => { const cs = Object.keys(GENRE).filter(c => allOpen().some(id => SP(id).cat === c)); return cs.length ? cs[Math.floor(rnd() * cs.length)] : undefined; },
      label: q => GENRE[q.p] || "島を歩く",
      hint: q => { const c = (typeof KM_CATS !== "undefined" && KM_CATS[q.p]) || null; return c ? "「" + c.name + "」の場所をひとつ" : ""; },
      match: (id, s, info, q) => !!s && s.cat === q.p,
      cands: q => allOpen().filter(id => SP(id).cat === q.p)
    },
    far: {
      avail: () => allOpen().length >= 6 ? 1 : undefined,
      label: () => "竜車で遠くへ",
      hint: () => "竜車に乗るくらい離れた場所へ、ひと息に移る",
      match: (id, s, info) => { try { if (!info || !info.prev || info.prev === id) return false; const r = kmTourRoute(info.prev, id); return !!r && r.ic === "🐉"; } catch (e) { return false; } },
      cands: () => { const h = here(); const ids = allOpen().filter(id => id !== h); if (!h) return ids; return ids.sort((a, b) => dist(h, b) - dist(h, a)); }
    },
    again: {
      avail: () => allOpen().some(id => visits(id) > 0) ? 1 : undefined,
      label: () => "前に来た場所に、もう一度",
      hint: () => "二度めの景色は、一度めと少しちがう",
      match: (id, s, info) => !!info && !info.first && visits(id) >= 2,
      cands: () => allOpen().filter(id => visits(id) > 0).sort((a, b) => visits(b) - visits(a))
    },
    areas3: {
      avail: () => (KONRON_AREAS || []).filter(a => a.id !== "okuchi" && a.spots.some(okSpot)).length >= 3 ? 1 : undefined,
      label: () => "3つのエリアをまたぐ",
      hint: () => { const n = areasToday().length; return "今日歩いたエリア " + Math.min(n, 3) + " / 3"; },
      match: () => areasToday().length >= 3,
      cands: () => { const done = areasToday(); return allOpen().filter(id => { const a = areaOf(id); return a && done.indexOf(a.id) < 0; }); }
    }
  };
  function areasToday() {
    const out = [];
    trailUniq().forEach(id => { const a = areaOf(id); if (a && a.id !== "okuchi" && out.indexOf(a.id) < 0) out.push(a.id); });
    return out;
  }
  // 「その場所に立つこと」で決まるお題（スポットの札に使う）
  const PLACE_KINDS = ["area", "season", "meal", "sea", "high", "onsen", "weather", "genre", "walkwith"];

  // ── 称号（文字だけ）─────────────────────────────────────
  const TITLES = [
    { id: "s3", t: "寄り道の芽", how: "3日つづけて判", ok: d => d.best >= 3 },
    { id: "s7", t: "島の旅人", how: "7日つづけて判", ok: d => d.best >= 7 },
    { id: "s14", t: "霧の道しるべ", how: "14日つづけて判", ok: d => d.best >= 14 },
    { id: "s30", t: "崑崙の歩き名人", how: "30日つづけて判", ok: d => d.best >= 30 },
    { id: "f1", t: "三つ判の一日", how: "お題を3つとも", ok: d => d.full >= 1 },
    { id: "f10", t: "しおりの名手", how: "3つそろいの日を10日", ok: d => d.full >= 10 },
    { id: "t50", t: "判あつめ", how: "判を累計50", ok: d => d.total >= 50 }
  ];

  // ── 保存と日替わり ──────────────────────────────────────
  function seeded(n) { let a = (n >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function D() {
    const d = IslandPlay.data(ID);
    if (!d.log || typeof d.log !== "object") d.log = {};
    if (!d.titles || typeof d.titles !== "object") d.titles = {};
    d.total = d.total | 0; d.full = d.full | 0; d.best = d.best | 0;
    if (!Array.isArray(d.q)) d.q = [];
    return d;
  }
  function ensure() {
    const d = D(), day = IslandPlay.dayKey();
    if (d.day === day && d.q.length) return d;
    const rnd = seeded(day * 2654435761);
    const keys = Object.keys(KINDS);
    for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = keys[i]; keys[i] = keys[j]; keys[j] = t; }
    const q = [];
    for (let i = 0; i < keys.length && q.length < 3; i++) {
      let p; try { p = KINDS[keys[i]].avail(rnd); } catch (e) { p = undefined; }
      if (p === undefined) continue;
      q.push({ k: keys[i], p: p, done: false, at: null });
    }
    d.day = day; d.q = q; d.base = stars();
    IslandPlay.save();
    return d;
  }
  function streak(d) {
    let n = 0; const t = new Date();
    for (let i = 0; i < 400; i++) {
      const x = new Date(t.getFullYear(), t.getMonth(), t.getDate() - i);
      const k = x.getFullYear() * 10000 + (x.getMonth() + 1) * 100 + x.getDate();
      if (d.log[k] > 0) n++; else if (i === 0) continue; else break;
    }
    return n;
  }

  // ── 判を押す ────────────────────────────────────────────
  function stamp(d, q, spotId, quiet) {
    q.done = true; q.at = spotId || null;
    d.log[d.day] = (d.log[d.day] | 0) + 1;
    d.total++;
    const all = d.q.every(x => x.done);
    if (all) d.full++;
    d.best = Math.max(d.best, streak(d));
    const fresh = [];
    TITLES.forEach(t => { if (!d.titles[t.id] && t.ok(d)) { d.titles[t.id] = d.day; fresh.push(t.t); } });
    // 古い記録は120日分だけ残す（カレンダーは30日・連続は記録の best に残る）
    const ks = Object.keys(d.log).sort(); if (ks.length > 120) ks.slice(0, ks.length - 120).forEach(k => delete d.log[k]);
    IslandPlay.save();
    if (all && d.kikoDay !== d.day) {
      d.kikoDay = d.day; IslandPlay.save();
      try { if (typeof IslandPlay.kiko === "function") { const sp = spotId ? SP(spotId) : null; IslandPlay.kiko("shiori", { tasks: d.q.map(label), spot: sp ? sp.name : "", src: spotId ? img(spotId) : "", streak: streak(d) }); } } catch (e) {}
    }
    // 話の途中や取材で来た時は、全画面の判が目的のボタンや台詞を覆わないよう現地に押す。
    const head = quiet && document.querySelector("#km-panel .km-card-head");
    if (head) {
      const note = document.createElement("button");
      note.className = "jl-local-stamp";
      note.type = "button";
      note.textContent = (all ? "旅のしおり　今日の判がそろった！" : "しおりに押印　" + label(q)) +
        (fresh.length ? "　" + fresh.join("・") : "") + " ›";
      note.onclick = openSheet;
      head.after(note);
    } else pop(label(q), all, fresh, spotId, d.q.indexOf(q));
  }
  function label(q) { try { return KINDS[q.k].label(q); } catch (e) { return "お題"; } }
  function hint(q) { try { return KINDS[q.k].hint(q); } catch (e) { return ""; } }
  function photoCheck(d, spotId, quiet) {
    const q = d.q.find(x => x.k === "photo" && !x.done); if (!q) return;
    const st = stars(), base = d.base || {};
    const hit = Object.keys(st).find(id => (st[id] | 0) >= 2 && (st[id] | 0) > (base[id] | 0));
    if (hit) stamp(d, q, hit === spotId ? spotId : hit, quiet);
  }
  function stepCheck(d, spotId, quiet) {
    d.q.forEach(q => { if (!q.done && (q.k === "steps" || q.k === "areas3")) { try { if (KINDS[q.k].match(spotId, SP(spotId), null, q)) stamp(d, q, spotId, quiet); } catch (e) {} } });
  }

  // ── 朱印の絵（SVG）。にじみは共通のフィルタ（body に一度だけ置く）──────
  const RM = () => { try { return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
  const MIN = `'Yu Mincho','YuMincho','Hiragino Mincho ProN','Hiragino Mincho Pro','HG明朝E','MS PMincho',serif`;
  function inkDefs() {
    if (document.getElementById("ipshiori-defs")) return;
    const sv = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    sv.id = "ipshiori-defs"; sv.setAttribute("width", "0"); sv.setAttribute("height", "0"); sv.setAttribute("aria-hidden", "true");
    sv.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    sv.innerHTML = `<defs><filter id="ipshiori-ink" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" result="n"/>` +
      `<feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="d"/>` +
      `<feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="2" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.7 1.45" result="m"/>` +
      `<feComposite in="d" in2="m" operator="in"/></filter></defs>`;
    document.body.appendChild(sv);
  }
  // 角判（お題ごと）
  function sealSvg(ch, sub, foot) {
    return `<svg class="ipshiori-svg" viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#ipshiori-ink)" fill="#c0392b" stroke="#c0392b">` +
      `<rect x="7" y="7" width="106" height="106" rx="16" fill="none" stroke-width="7"/><rect x="17" y="17" width="86" height="86" rx="9" fill="none" stroke-width="1.8"/>` +
      `<text x="60" y="34" text-anchor="middle" font-size="11" stroke="none" font-family="${MIN}" letter-spacing="2">${esc(sub || "崑崙島")}</text>` +
      `<text x="60" y="82" text-anchor="middle" font-size="50" font-weight="800" stroke="none" font-family="${MIN}">${esc(ch || "旅")}</text>` +
      `<text x="60" y="99" text-anchor="middle" font-size="10" stroke="none" font-family="${MIN}" letter-spacing="1">${esc(foot || "")}</text></g></svg>`;
  }
  // 丸の大判（3つそろいの日）
  function bigSealSvg(foot) {
    return `<svg class="ipshiori-svg" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="ipshiori-arc" d="M 100 100 m -70 0 a 70 70 0 1 1 140 0 a 70 70 0 1 1 -140 0"/></defs>` +
      `<g filter="url(#ipshiori-ink)" fill="#b8241a" stroke="#b8241a"><circle cx="100" cy="100" r="92" fill="none" stroke-width="9"/><circle cx="100" cy="100" r="80" fill="none" stroke-width="2"/>` +
      `<circle cx="100" cy="100" r="54" fill="none" stroke-width="3"/>` +
      `<text font-size="14" stroke="none" font-family="${MIN}" letter-spacing="5"><textPath href="#ipshiori-arc" startOffset="2%">崑崙島 ・ 三つ判の一日 ・ 旅のしおり ・</textPath></text>` +
      `<text x="100" y="124" text-anchor="middle" font-size="66" font-weight="800" stroke="none" font-family="${MIN}">満</text>` +
      `<text x="100" y="146" text-anchor="middle" font-size="11" stroke="none" font-family="${MIN}">${esc(foot || "")}</text></g></svg>`;
  }
  const NUM = ["一", "二", "三"];
  const shortDay = k => { k = k | 0; return (Math.floor(k / 100) % 100) + "・" + (k % 100); };

  // ── 判の儀式（全画面）：判が落ちて紙がへこみ、朱が広がり、紙吹雪。音は鳴らさない ──
  let popQ = [], popBusy = false;
  function confetti(n) {
    const C = ["#c0392b", "#e2b04a", "#fff6e0", "#f19cae", "#d9552f", "#f3d9a0"];
    let h = "";
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * .5, r = 90 + Math.random() * 150;
      const x = Math.round(Math.cos(a) * r), y = Math.round(Math.sin(a) * r * .8 - 60);
      const w = 6 + Math.round(Math.random() * 6), round = i % 3 === 0;
      h += `<i style="--x:${x}px;--y:${y}px;--r:${Math.round(Math.random() * 720 - 360)}deg;--c:${C[i % C.length]};--w:${w}px;--h:${round ? w : Math.round(w * 1.8)}px;--br:${round ? "50% 0 50% 0" : "2px"};--dl:${(Math.random() * .12).toFixed(2)}s"></i>`;
    }
    return h;
  }
  function pop(text, all, titles, spotId, idx) {
    popQ.push({ text, all, titles, spotId, idx });
    if (popBusy) return;   // 前のが出ている間は順番待ち
    popBusy = true;
    const run = () => {
      const it = popQ.shift(); if (!it) { popBusy = false; return; }
      try { ceremony(it, () => setTimeout(run, 120)); } catch (e) { setTimeout(run, 120); }
    };
    try { if (typeof kmAfterTalk === "function") { setTimeout(() => kmAfterTalk(run, 250), 0); return; } if (typeof kmAfterReveal === "function") { setTimeout(() => kmAfterReveal(run, 250), 0); return; } } catch (e) {}
    setTimeout(run, 250);
  }
  function ceremony(it, done) {
    inkDefs();
    document.querySelectorAll(".ipshiori-cer").forEach(x => x.remove());
    const d = D(), s = it.spotId ? SP(it.spotId) : null;
    const ph = it.spotId ? img(it.spotId) : "images/konron/island_aerial.webp";
    const rm = RM();
    const el = document.createElement("div");
    el.className = "ipshiori-cer" + (it.all ? " is-full" : "") + (rm ? " is-rm" : "");
    el.innerHTML = `<div class="ipshiori-cer-bg"></div>
      <div class="ipshiori-cer-stage">
        <div class="ipshiori-cer-paper">
          <div class="ipshiori-cer-ph" style="background-image:url('${esc(ph)}')"></div>
          <div class="ipshiori-cer-tx"><small>旅のしおり ・ 其の${NUM[it.idx] || ""}</small><b class="ipshiori-mincho">${esc(it.text)}</b>${s ? `<em>${esc(s.name)}にて</em>` : ""}</div>
          <div class="ipshiori-cer-ink"></div>
          <div class="ipshiori-cer-seal">${sealSvg(NUM[it.idx] ? "旅" : "判", "崑崙島", shortDay(d.day))}</div>
        </div>
        ${it.all ? `<div class="ipshiori-cer-ink2"></div><div class="ipshiori-cer-big">${bigSealSvg(dayText(d.day))}</div>` : ""}
        <div class="ipshiori-cer-conf">${rm ? "" : confetti(it.all ? 34 : 22)}</div>
        ${it.all ? `<div class="ipshiori-cer-conf is-2">${rm ? "" : confetti(46)}</div>` : ""}
      </div>
      <div class="ipshiori-cer-msg">${it.all ? `<b class="ipshiori-mincho">三つ判の一日</b><span>今日のお題、3つとも判がそろいました</span>` : `<b class="ipshiori-mincho">判をいただきました</b>`}` +
        (it.titles && it.titles.length ? `<span class="t">称号「${esc(it.titles.join("」「"))}」</span>` : "") + `</div>
      <div class="ipshiori-cer-tap">タップで閉じる</div>`;
    document.body.appendChild(el);
    let closed = false;
    const close = () => { if (closed) return; closed = true; el.classList.add("off"); setTimeout(() => { el.remove(); done(); }, rm ? 60 : 360); };
    el.addEventListener("click", () => { if (el.classList.contains("can")) close(); });
    requestAnimationFrame(() => el.classList.add("on"));
    setTimeout(() => el.classList.add("can"), rm ? 0 : 1200);
    setTimeout(close, rm ? 2600 : (it.all ? 5600 : 3800));
  }

  // ── 日付の文字 ──────────────────────────────────────────
  const WD = ["日", "月", "火", "水", "木", "金", "土"];
  function dayText(k) { const y = Math.floor(k / 10000), m = Math.floor(k / 100) % 100, dd = k % 100; const x = new Date(y, m - 1, dd); return m + "月" + dd + "日（" + WD[x.getDay()] + "）"; }

  // ── CSS ─────────────────────────────────────────────────
  const WASHI = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .42  0 0 0 0 .32  0 0 0 0 .18  0 0 0 .11 0'/></filter><rect width='100%25' height='100%25' filter='url(%23f)'/></svg>")`;
  IslandPlay.style(ID, `
.ipshiori { --ink:#2a3a40; --red:#c0392b; --gold:#b98a2e; --paper:#fbf6ea; position: relative; margin: -14px; padding: 14px 14px 30px; min-height: calc(100% + 28px); box-sizing: border-box;
  background: ${WASHI}, repeating-linear-gradient(97deg, rgba(150,120,70,.05) 0 1px, transparent 1px 23px), repeating-linear-gradient(13deg, rgba(150,120,70,.04) 0 1px, transparent 1px 31px), #f3ead6; }
.ipshiori > * { max-width: 520px; margin-left: auto; margin-right: auto; }
.ipshiori-mincho { font-family: ${MIN}; }
.ipshiori-svg { display: block; width: 100%; height: 100%; overflow: visible; }
/* 表紙 */
.ipshiori-cover { position: relative; border-radius: 6px; padding: 8px; background: #fffaf0; box-shadow: 0 1px 0 rgba(255,255,255,.7) inset, 0 10px 24px rgba(90,60,20,.18); }
.ipshiori-cover::before { content: ""; position: absolute; left: 50%; top: -9px; width: 86px; height: 20px; margin-left: -43px; background: rgba(214,170,120,.55); transform: rotate(-2deg); box-shadow: 0 1px 2px rgba(0,0,0,.08); }
.ipshiori-cover-ph { position: relative; height: 176px; border-radius: 3px; overflow: hidden; background: #23343b center/cover no-repeat; animation: ipshiori-ken 14s ease-in-out infinite alternate; }
.ipshiori-cover-ph::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(8,16,20,.7), rgba(8,16,20,0) 55%, rgba(8,16,20,.35)); }
.ipshiori-cover-tx { position: absolute; left: 22px; top: 20px; z-index: 1; color: #fff; text-shadow: 0 1px 6px rgba(0,0,0,.5); }
.ipshiori-cover-tx small { display: block; font-size: 12px; letter-spacing: .12em; opacity: .9; }
.ipshiori-cover-tx h3 { margin: 2px 0 0; font-size: 26px; font-weight: 700; letter-spacing: .12em; }
.ipshiori-slots { display: flex; justify-content: center; gap: 14px; margin-top: -40px; position: relative; z-index: 2; }
.ipshiori-slot { width: 72px; height: 72px; border-radius: 10px; background: #fffaf0; box-shadow: 0 4px 12px rgba(60,40,10,.22); display: grid; place-items: center; padding: 6px; box-sizing: border-box; }
.ipshiori-slot i { width: 100%; height: 100%; border-radius: 8px; border: 2px dashed rgba(150,110,60,.35); display: grid; place-items: center; font: 700 15px ${MIN}; color: rgba(150,110,60,.5); font-style: normal; }
.ipshiori-slot.on { transform: rotate(-6deg); }
.ipshiori-slot.on:nth-child(2) { transform: rotate(4deg); }
.ipshiori-slot.on .ipshiori-svg { animation: ipshiori-thump .5s cubic-bezier(.3,1.6,.5,1) both; }
.ipshiori-cover-cap { text-align: center; margin: 8px 0 2px; font: 13px ${MIN}; color: #6c5a3a; letter-spacing: .06em; }
.ipshiori-cover-cap b { color: var(--red); font-size: 16px; }
/* 見出し */
.ipshiori-h { display: flex; align-items: center; gap: 10px; margin-top: 22px; margin-bottom: 10px; }
.ipshiori-h b { font-size: 17px; letter-spacing: .14em; color: var(--ink); }
.ipshiori-h::after { content: ""; flex: 1; height: 1px; background: linear-gradient(90deg, rgba(120,90,40,.35), transparent); }
.ipshiori-h small { order: 3; font-size: 12px; color: #8a7a5a; }
/* お題の札（写真が主役） */
.ipshiori-q { position: relative; margin-bottom: 16px; padding: 7px 7px 9px; background: #fffaf0; border-radius: 4px; box-shadow: 0 8px 20px rgba(90,60,20,.16); animation: ipshiori-rise .5s ease both; }
.ipshiori-q:nth-of-type(2) { animation-delay: .08s; } .ipshiori-q:nth-of-type(3) { animation-delay: .16s; }
.ipshiori-q-ph { position: relative; aspect-ratio: 16 / 9; border-radius: 2px; overflow: hidden; background: #cfd8d6 center/cover no-repeat; }
.ipshiori-q-ph::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(8,16,20,.25), rgba(8,16,20,0) 30%, rgba(8,16,20,0) 45%, rgba(8,16,20,.8)); }
.ipshiori-q.done .ipshiori-q-ph { filter: sepia(.35) saturate(.85); }
.ipshiori-q-no { position: absolute; top: 9px; left: 10px; z-index: 1; padding: 2px 10px; border-radius: 2px; background: var(--red); color: #fff6e6; font: 700 12px ${MIN}; letter-spacing: .18em; box-shadow: 0 1px 3px rgba(0,0,0,.3); }
.ipshiori-q-cap { position: absolute; left: 12px; right: 96px; bottom: 10px; z-index: 1; color: #fff; text-shadow: 0 1px 5px rgba(0,0,0,.6); }
.ipshiori-q-cap b { display: block; font: 700 18px/1.35 ${MIN}; letter-spacing: .04em; }
.ipshiori-q-cap small { display: block; font-size: 12px; line-height: 1.45; margin-top: 3px; opacity: .92; }
.ipshiori-q-seal { position: absolute; right: 10px; bottom: 10px; z-index: 2; width: 78px; height: 78px; }
.ipshiori-q-seal i { display: grid; place-items: center; width: 100%; height: 100%; box-sizing: border-box; border-radius: 12px; border: 2px dashed rgba(255,255,255,.75); color: rgba(255,255,255,.9); font: 700 14px ${MIN}; font-style: normal; letter-spacing: .1em; background: rgba(0,0,0,.18); }
.ipshiori-q.done .ipshiori-q-seal { transform: rotate(-9deg); background: rgba(255,250,240,.88); border-radius: 12px; padding: 3px; box-sizing: border-box; box-shadow: 0 3px 10px rgba(0,0,0,.35); }
.ipshiori-go { display: flex; gap: 6px; overflow-x: auto; margin-top: 8px; padding-bottom: 2px; scrollbar-width: none; }
.ipshiori-go::-webkit-scrollbar { display: none; }
.ipshiori-go-l { flex: none; writing-mode: vertical-rl; font: 12px ${MIN}; color: #8a7a5a; letter-spacing: .1em; padding: 2px 0; }
.ipshiori-go button { position: relative; flex: none; width: 112px; height: 64px; padding: 0 7px 5px; display: flex; align-items: flex-end; border-radius: 3px; border: 0; overflow: hidden; cursor: pointer;
  background: #31444b center/cover no-repeat; color: #fff; font-size: 12px; font-weight: 700; text-align: left; line-height: 1.25; box-shadow: 0 2px 6px rgba(0,0,0,.2); }
.ipshiori-go button::before { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,.75)); }
.ipshiori-go button span { position: relative; z-index: 1; text-shadow: 0 1px 3px rgba(0,0,0,.6); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.ipshiori-go button:active { transform: scale(.97); }
.ipshiori-none { font-size: 12px; color: #7a7466; padding: 6px 2px; }
.ipshiori-q-at { margin: 8px 4px 0; font: 13px ${MIN}; color: var(--red); letter-spacing: .04em; }
/* 記録 */
.ipshiori-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.ipshiori-stat { padding: 10px 6px 8px; border-radius: 4px; background: #fffaf0; box-shadow: 0 3px 10px rgba(90,60,20,.1); text-align: center; }
.ipshiori-stat b { display: block; font: 700 26px/1.1 ${MIN}; color: var(--red); }
.ipshiori-stat small { font-size: 12px; color: #6c6658; }
.ipshiori-cal { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; padding: 10px; border-radius: 4px; background: #fffaf0; box-shadow: 0 3px 10px rgba(90,60,20,.1); }
.ipshiori-day { position: relative; aspect-ratio: 1; border-radius: 3px; display: flex; align-items: flex-start; justify-content: flex-start; padding: 3px 4px; box-sizing: border-box; font-size: 12px; color: #a59a84; background: rgba(120,90,40,.05); }
.ipshiori-day .ipshiori-mini { position: absolute; inset: 14% 10% 6% 14%; transform: rotate(-8deg); }
.ipshiori-day.today { box-shadow: 0 0 0 2px var(--ink) inset; color: var(--ink); font-weight: 700; }
.ipshiori-day.st3 { background: rgba(233,196,106,.22); }
.ipshiori-legend { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 6px; font-size: 12px; color: #6c6658; align-items: center; }
.ipshiori-legend span { display: inline-flex; align-items: center; gap: 4px; }
.ipshiori-legend .ipshiori-mini { display: inline-block; width: 18px; height: 18px; }
.ipshiori-titles { display: flex; flex-wrap: wrap; gap: 6px; }
.ipshiori-title { padding: 6px 10px; border-radius: 3px; font-size: 12.5px; border: 1px solid rgba(60,40,10,.15); background: #fffaf0; color: #a59e8e; }
.ipshiori-title.got { color: #5a2a18; border-color: #d8b25a; background: linear-gradient(180deg,#fff8e4,#f6e6bd); font-weight: 700; }
.ipshiori-title small { font-size: 12px; font-weight: 400; opacity: .75; margin-left: 4px; }
.ipshiori-foot { margin-top: 18px; font-size: 12px; color: #8a8374; line-height: 1.6; }
/* スポットの札 */
.ipshiori-chip { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 12px 8px 8px; border-radius: 10px; border: 1px solid rgba(192,57,43,.28); background: #fffaf0 ${WASHI}; color: #2a3a40; cursor: pointer; text-align: left; }
.ipshiori-chip b { font-size: 13px; }
.ipshiori-chip small { display: block; font-size: 12px; color: #7a6f5a; margin-top: 1px; }
.ipshiori-chip-seal { flex: none; width: 40px; height: 40px; border-radius: 8px; border: 2px dashed rgba(192,57,43,.45); color: #c0392b; display: grid; place-items: center; font: 700 13px ${MIN}; box-sizing: border-box; }
.ipshiori-chip.done .ipshiori-chip-seal { border: 0; transform: rotate(-10deg); }
/* 未押印＝紙に空押し（同じ印面を色なしで、うすく凹ませる） */
.ipshiori-blind { display: block; width: 100%; height: 100%; padding: 3px; box-sizing: border-box; opacity: .3; filter: grayscale(1) contrast(.7) drop-shadow(0 1px 0 rgba(255,255,255,.9)); }
.ipshiori-q-seal .ipshiori-blind { padding: 6px; opacity: .55; filter: grayscale(1) brightness(2.4) drop-shadow(0 1px 1px rgba(0,0,0,.45)); }
.ipshiori-chip-seal { border-style: dotted; }
/* 判の儀式 */
.ipshiori-cer { position: fixed; inset: 0; z-index: 9500; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; overflow: hidden; cursor: pointer; }
.ipshiori-cer-bg { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 45%, rgba(30,16,8,.74), rgba(6,8,10,.93)); opacity: 0; transition: opacity .3s; }
.ipshiori-cer.on .ipshiori-cer-bg { opacity: 1; }
.ipshiori-cer.off { opacity: 0; transition: opacity .32s; }
.ipshiori-cer-stage { position: relative; width: min(300px, calc(100% - 48px)); }
.ipshiori-cer-paper { position: relative; padding: 9px 9px 16px; border-radius: 3px; background: ${WASHI}, #fbf4e3; box-shadow: 0 22px 50px rgba(0,0,0,.55); transform-origin: 50% 60%;
  opacity: 0; transform: translateY(26px) scale(.94); transition: opacity .35s, transform .45s cubic-bezier(.2,1.2,.4,1); }
.ipshiori-cer.on .ipshiori-cer-paper { opacity: 1; transform: none; }
.ipshiori-cer-ph { height: 168px; border-radius: 2px; background: #31444b center/cover no-repeat; }
.ipshiori-cer-tx { padding: 12px 4px 0; padding-right: 96px; min-height: 64px; }
.ipshiori-cer-tx small { display: block; font-size: 12px; letter-spacing: .14em; color: #a0703a; }
.ipshiori-cer-tx b { display: block; margin-top: 4px; font-size: 18px; line-height: 1.35; color: #2a3a40; }
.ipshiori-cer-tx em { display: block; margin-top: 4px; font-style: normal; font-size: 12px; color: #7a6a50; }
.ipshiori-cer-seal { position: absolute; right: 12px; top: 146px; width: 100px; height: 100px; opacity: 0; transform: translateY(-150px) scale(2.5) rotate(6deg); filter: drop-shadow(0 30px 24px rgba(0,0,0,.45)); }
.ipshiori-cer.on .ipshiori-cer-seal { animation: ipshiori-drop 1s cubic-bezier(.55,0,.75,.2) .15s forwards; }
.ipshiori-cer-ink { position: absolute; right: -4px; top: 130px; width: 132px; height: 132px; border-radius: 50%; background: radial-gradient(circle, rgba(192,57,43,.42), rgba(192,57,43,.18) 45%, rgba(192,57,43,0) 70%);
  mix-blend-mode: multiply; opacity: 0; transform: scale(.3); }
.ipshiori-cer.on .ipshiori-cer-ink { animation: ipshiori-ink 1.4s ease-out .86s forwards; }
.ipshiori-cer.on .ipshiori-cer-paper { animation: ipshiori-dent .42s ease-out .86s; }
.ipshiori-cer.on .ipshiori-cer-stage { animation: ipshiori-shake .32s linear .86s; }
.ipshiori-cer-conf { position: absolute; left: calc(100% - 62px); top: 196px; width: 0; height: 0; pointer-events: none; }
.ipshiori-cer-conf i { position: absolute; left: 0; top: 0; width: var(--w); height: var(--h); margin: calc(var(--h) / -2) 0 0 calc(var(--w) / -2); background: var(--c); border-radius: var(--br); opacity: 0; box-shadow: 0 1px 1px rgba(0,0,0,.15); }
.ipshiori-cer.on .ipshiori-cer-conf i { animation: ipshiori-conf 1.6s cubic-bezier(.15,.7,.4,1) calc(.88s + var(--dl)) forwards; }
.ipshiori-cer-msg { position: relative; text-align: center; color: #fff6e6; opacity: 0; transform: translateY(10px); text-shadow: 0 2px 8px rgba(0,0,0,.6); }
.ipshiori-cer-msg b { display: block; font-size: 22px; letter-spacing: .24em; }
.ipshiori-cer-msg span { display: block; margin-top: 4px; font-size: 13px; opacity: .9; }
.ipshiori-cer-msg span.t { color: #f3cf7a; font-weight: 700; }
.ipshiori-cer.on .ipshiori-cer-msg { animation: ipshiori-msg .5s ease-out 1.15s forwards; }
.ipshiori-cer-tap { position: relative; font-size: 12px; color: rgba(255,246,230,.6); opacity: 0; }
.ipshiori-cer.can .ipshiori-cer-tap { opacity: 1; transition: opacity .4s; }
/* 3つそろいの日：大きな丸判がもう一度 */
.ipshiori-cer-big::before { content: ""; position: absolute; inset: -6px; border-radius: 50%; background: ${WASHI}, #fbf2dc; box-shadow: 0 6px 18px rgba(0,0,0,.35), inset 0 0 0 2px rgba(200,160,80,.5); z-index: -1; }
.ipshiori-cer-big { position: absolute; z-index: 3; isolation: isolate; left: 50%; top: 50%; width: 210px; height: 210px; margin: -125px 0 0 -105px; opacity: 0; transform: translateY(-200px) scale(2.6) rotate(-8deg); filter: drop-shadow(0 30px 30px rgba(0,0,0,.5)); }
.ipshiori-cer-ink2 { position: absolute; left: 50%; top: 50%; width: 290px; height: 290px; margin: -165px 0 0 -145px; border-radius: 50%; background: radial-gradient(circle, rgba(184,36,26,.36), rgba(233,180,80,.18) 50%, rgba(233,180,80,0) 70%); opacity: 0; transform: scale(.3); mix-blend-mode: multiply; }
.ipshiori-cer.is-full.on .ipshiori-cer-big { animation: ipshiori-dropbig 1.1s cubic-bezier(.55,0,.75,.2) 2.05s forwards; }
.ipshiori-cer.is-full.on .ipshiori-cer-ink2 { animation: ipshiori-ink 1.6s ease-out 2.82s forwards; }
.ipshiori-cer.is-full.on .ipshiori-cer-paper { animation: ipshiori-dent .42s ease-out .86s, ipshiori-dent2 .5s ease-out 2.82s; }
.ipshiori-cer.is-full.on .ipshiori-cer-stage { animation: ipshiori-shake .32s linear .86s, ipshiori-shake .45s linear 2.82s; }
.ipshiori-cer-conf.is-2 { left: 50%; top: 40%; }
.ipshiori-cer.is-full.on .ipshiori-cer-conf.is-2 i { animation-delay: calc(2.84s + var(--dl)); animation-duration: 2s; }
.ipshiori-cer.is-full.on .ipshiori-cer-msg { animation-delay: 3.1s; }
.ipshiori-cer.is-full .ipshiori-cer-msg b { font-size: 26px; color: #f6d27e; }
.ipshiori-cer.is-full.on .ipshiori-cer-bg { background: radial-gradient(ellipse at 50% 45%, rgba(110,54,10,.72), rgba(6,8,10,.93)); }
@keyframes ipshiori-drop { 0% { opacity: 0; transform: translateY(-150px) scale(2.5) rotate(6deg); } 35% { opacity: 1; transform: translateY(-120px) scale(2.3) rotate(4deg); }
  70% { opacity: 1; transform: translateY(0) scale(1) rotate(-10deg); filter: drop-shadow(0 0 0 rgba(0,0,0,0)); } 80% { transform: translateY(0) scale(1.07, .93) rotate(-10deg); } 100% { opacity: 1; transform: translateY(0) scale(1) rotate(-10deg); filter: drop-shadow(0 0 0 rgba(0,0,0,0)); } }
@keyframes ipshiori-dropbig { 0% { opacity: 0; transform: translateY(-200px) scale(2.6) rotate(-8deg); } 35% { opacity: 1; transform: translateY(-160px) scale(2.3) rotate(-6deg); }
  70% { opacity: .95; transform: none; filter: drop-shadow(0 0 0 rgba(0,0,0,0)); } 80% { transform: scale(1.06, .94); } 100% { opacity: .95; transform: rotate(4deg); filter: drop-shadow(0 0 0 rgba(0,0,0,0)); } }
@keyframes ipshiori-ink { 0% { opacity: 0; transform: scale(.3); } 30% { opacity: 1; transform: scale(1.1); } 100% { opacity: .55; transform: scale(1.25); } }
@keyframes ipshiori-dent { 0% { transform: none; } 30% { transform: scale(.955) translateY(5px); box-shadow: 0 6px 14px rgba(0,0,0,.55); } 100% { transform: none; } }
@keyframes ipshiori-dent2 { 0% { transform: none; } 30% { transform: scale(.93) translateY(8px); box-shadow: 0 4px 10px rgba(0,0,0,.55); } 100% { transform: none; } }
@keyframes ipshiori-shake { 0%,100% { transform: none; } 20% { transform: translate(-4px, 3px); } 40% { transform: translate(4px, -2px); } 60% { transform: translate(-3px, 1px); } 80% { transform: translate(2px, 0); } }
@keyframes ipshiori-conf { 0% { opacity: 0; transform: translate(0, 0) scale(.3); } 10% { opacity: 1; } 55% { opacity: 1; transform: translate(var(--x), var(--y)) rotate(calc(var(--r) * .6)) scale(1); }
  100% { opacity: 0; transform: translate(calc(var(--x) * 1.15), calc(var(--y) + 230px)) rotate(var(--r)) scale(.9); } }
@keyframes ipshiori-msg { to { opacity: 1; transform: none; } }
@keyframes ipshiori-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes ipshiori-thump { 0% { opacity: 0; transform: scale(1.8); } 60% { opacity: 1; transform: scale(.94); } 100% { transform: none; } }
@keyframes ipshiori-ken { from { background-position: 40% 50%; transform: scale(1); } to { background-position: 60% 50%; transform: scale(1.04); } }
.ipshiori-cer.is-rm .ipshiori-cer-paper, .ipshiori-cer.is-rm .ipshiori-cer-msg { opacity: 1; transform: none; transition: none; }
.ipshiori-cer.is-rm .ipshiori-cer-seal { opacity: 1; transform: rotate(-10deg); filter: none; }
.ipshiori-cer.is-rm .ipshiori-cer-big { opacity: .95; transform: rotate(4deg); filter: none; }
.ipshiori-cer.is-rm .ipshiori-cer-ink, .ipshiori-cer.is-rm .ipshiori-cer-ink2 { opacity: .55; transform: scale(1.2); }
@media (prefers-reduced-motion: reduce) {
  .ipshiori *, .ipshiori-cer * { animation: none !important; transition: none !important; }
  .ipshiori-cover-ph { animation: none; }
}
`);

  // ── シート（今日のお題・カレンダー・記録）──────────────────
  function openSheet() {
    const d = ensure();
    try { photoCheck(d, here()); } catch (e) {}
    inkDefs();
    const sh = IslandPlay.sheet((typeof kmPlayTitle === "function") ? kmPlayTitle(ID, "旅のしおり") : "旅のしおり");
    const draw = () => {
      const now = IslandPlay.now();
      const doneN = d.q.filter(q => q.done).length;
      const heroImg = (() => { const q = d.q.find(x => !x.done) || d.q[0]; const c = q ? candsOf(q) : []; return q && q.at ? img(q.at) : (c.length ? img(c[0]) : "images/konron/island_aerial.webp"); })();
      const full = doneN === d.q.length && d.q.length;
      let h = `<div class="ipshiori">`;
      h += `<div class="ipshiori-cover"><div class="ipshiori-cover-ph" style="background-image:url('${heroImg}')"></div>` +
        `<div class="ipshiori-cover-tx"><small>${esc(dayText(d.day))}・${esc(now.weather || "")}・${esc(now.k || "")}</small><h3 class="ipshiori-mincho">今日のお題</h3></div>` +
        `<div class="ipshiori-slots">` + d.q.map((q, i) => `<div class="ipshiori-slot${q.done ? " on" : ""}">${q.done ? sealSvg("旅", "崑崙島", shortDay(d.day)) : `<i>其の${NUM[i] || i + 1}</i>`}</div>`).join("") + `</div>` +
        `<div class="ipshiori-cover-cap">${full ? `<b>三つ判の一日</b>　しおりがいっぱいです` : `判 <b>${doneN}</b> / ${d.q.length}　着いた場所で、判が押されます`}</div></div>`;
      h += `<div class="ipshiori-h"><b class="ipshiori-mincho">お題</b><small>毎日かわります</small></div>`;
      d.q.forEach((q, i) => {
        const c = q.done ? [] : candsOf(q).slice(0, 4);
        const ph = q.at ? img(q.at) : (KINDS[q.k] && KINDS[q.k].img) ? KINDS[q.k].img(q) : (c[0] ? img(c[0]) : "images/konron/island_aerial.webp");
        h += `<div class="ipshiori-q${q.done ? " done" : ""}">` +
          `<div class="ipshiori-q-ph" style="background-image:url('${ph}')"><span class="ipshiori-q-no">其の${NUM[i] || i + 1}</span>` +
          `<div class="ipshiori-q-cap"><b>${esc(label(q))}</b><small>${q.done ? (q.at && SP(q.at) ? esc(SP(q.at).name) + "で判" : "判を押しました") : esc(hint(q))}</small></div>` +
          `<div class="ipshiori-q-seal">${q.done ? sealSvg("旅", "崑崙島", shortDay(d.day)) : `<i><span class="ipshiori-blind">${sealSvg("旅", "崑崙島", "")}</span></i>`}</div></div>`;
        if (!q.done) {
          h += `<div class="ipshiori-go"><span class="ipshiori-go-l">行き先</span>` +
            (c.length ? c.map(id => `<button data-go="${id}" style="background-image:url('${img(id)}')"><span>${esc(SP(id).name)}</span></button>`).join("")
              : `<div class="ipshiori-none">いまは候補がありません。時間をおいて、また開いてみてください。</div>`) + `</div>`;
        }
        h += `</div>`;
      });
      // 記録
      const st = streak(d);
      h += `<div class="ipshiori-h"><b class="ipshiori-mincho">判の記録</b><small>最長 ${Math.max(d.best, st)}日</small></div>`;
      h += `<div class="ipshiori-stats"><div class="ipshiori-stat"><b>${d.total}</b><small>累計の判</small></div>` +
        `<div class="ipshiori-stat"><b>${d.full}</b><small>3つそろいの日</small></div>` +
        `<div class="ipshiori-stat"><b>${st}</b><small>連続の日数</small></div></div>`;
      // 直近30日（朱印帳のます目）
      h += `<div class="ipshiori-h"><b class="ipshiori-mincho">この30日</b><small>判を押した日に朱印</small></div><div class="ipshiori-cal">`;
      const t = new Date();
      for (let i = 29; i >= 0; i--) {
        const x = new Date(t.getFullYear(), t.getMonth(), t.getDate() - i);
        const k = x.getFullYear() * 10000 + (x.getMonth() + 1) * 100 + x.getDate();
        const n = d.log[k] | 0;
        h += `<div class="ipshiori-day${n >= 3 ? " st3" : ""}${i === 0 ? " today" : ""}" title="${x.getMonth() + 1}/${x.getDate()}">${x.getDate()}` +
          (n ? `<span class="ipshiori-mini">${n >= 3 ? bigSealSvg("") : sealSvg("旅", "", "")}</span>` : "") + `</div>`;
      }
      h += `</div><div class="ipshiori-legend"><span><span class="ipshiori-mini">${sealSvg("旅", "", "")}</span>判あり</span><span><span class="ipshiori-mini">${bigSealSvg("")}</span>3つそろい</span></div>`;
      // 称号
      h += `<div class="ipshiori-h"><b class="ipshiori-mincho">称号</b><small>${TITLES.filter(x => d.titles[x.id]).length} / ${TITLES.length}</small></div><div class="ipshiori-titles">`;
      TITLES.forEach(x => { const got = !!d.titles[x.id]; h += `<span class="ipshiori-title${got ? " got" : ""}">${got ? esc(x.t) : "？？？"}<small>${esc(x.how)}</small></span>`; });
      h += `</div><div class="ipshiori-foot">お題は毎日、日付で入れかわります。その日に行ける場所の中から選ばれます。</div></div>`;
      sh.body.innerHTML = h;
      sh.body.querySelectorAll("[data-go]").forEach(b => { b.onclick = () => { const id = b.getAttribute("data-go"); sh.close(); try { IslandPlay.goto(id); } catch (e) {} }; });
    };
    draw();
  }
  function candsOf(q) {
    try { const ids = (KINDS[q.k].cands(q) || []).filter(okSpot); const h = here(); return (q.k === "far" || q.k === "photo" || q.k === "again") ? ids.filter(id => id !== h) : nearFirst(ids.filter(id => id !== h)); }
    catch (e) { return []; }
  }

  // ── 登録 ────────────────────────────────────────────────
  IslandPlay.register({
    id: ID, order: 10,
    hub: () => {
      const d = ensure();
      try { photoCheck(d, here()); } catch (e) {}
      if (!d.q.length) return null;
      const n = d.q.filter(q => q.done).length, left = d.q.length - n;
      return { ic: "📜", title: "旅のしおり", sub: "今日のお題 " + n + "/" + d.q.length + (left ? "" : "・判そろい"), badge: left ? "あと" + left : null, open: openSheet };
    },
    spot: (spotId, s) => {
      const d = ensure();
      try { photoCheck(d, spotId); } catch (e) {}
      // 当てはまるお題：その場所で判を押したもの → まだのもの（場所で決まるお題・写真）
      let q = d.q.find(x => x.done && x.at === spotId);
      if (!q) q = d.q.find(x => !x.done && PLACE_KINDS.indexOf(x.k) >= 0 && (() => {
        try { const info = { first: false, prev: null, companion: (typeof kmTourCompanion === "function") ? kmTourCompanion(s.cat) : null }; return KINDS[x.k].match(spotId, s, info, x); } catch (e) { return false; }
      })());
      if (!q && s && s.photo) q = d.q.find(x => !x.done && x.k === "photo");
      if (!q) return null;
      const b = document.createElement("button");
      b.className = "ipshiori-chip" + (q.done ? " done" : "");
      inkDefs();
      b.innerHTML = `<span class="ipshiori-chip-seal">${q.done ? sealSvg("旅", "崑崙島", "") : `<span class="ipshiori-blind">${sealSvg("旅", "崑崙島", "")}</span>`}</span><span><b>しおりのお題：${esc(label(q))}</b>` +
        `<small>${q.done ? "ここで判を押しました" : (q.k === "photo" ? "ここで撮って★2以上なら判" : "ここで判がもらえます")}</small></span>`;
      b.onclick = openSheet;
      return b;
    },
    arrive: (spotId, s, info) => {
      const d = ensure();
      d.q.forEach(q => {
        if (q.done || q.k === "photo") return;
        let ok = false; try { ok = !!KINDS[q.k].match(spotId, s, info || {}, q); } catch (e) { ok = false; }
        if (ok) stamp(d, q, spotId, info?.quietStamp);
      });
      try { photoCheck(d, spotId, info?.quietStamp); } catch (e) {}
      try { stepCheck(d, spotId, info?.quietStamp); } catch (e) {}
    }
  });
})();
