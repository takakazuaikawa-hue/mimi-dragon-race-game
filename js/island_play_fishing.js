// =========================================================================
// island_play_fishing.js — 島あそび「釣り糸をたらす — 崑崙島の魚図鑑」
//   表示専用・記録だけ（コイン/レースの数値に一切触れない。新しい通貨・点数も作らない）。
// =========================================================================
//   水辺のスポットで「🎣 釣り糸をたらす」→ 全画面の水面で、浮きが沈む瞬間にタップ → 引き合い（10秒以内）→ 魚のカード。
//   1日1場所5投まで。釣った魚は図鑑へ（最大の大きさ・初めて釣れた場所/時間帯/天気）。
//   保存＝IslandPlay.data("fishing") = {
//     fish:  { <魚id>: { n:回数, max:最大cm, first:{sp, k, w, day} } },
//     casts: { day:YYYYMMDD, n:{ <spotId>: 投げた数 } },
//     hubSeen: 1
//   }
// =========================================================================
(function () {
  "use strict";
  if (typeof IslandPlay === "undefined") return;

  const ID = "fishing";
  const CASTS_PER_DAY = 5;
  const NO_FISH = { dakon: "神秘の湖。ここでは釣り糸をたらさないでおこう。" };
  const SPOTS = ["kirimina", "hoshiuo", "quaybar", "suijo_ichi", "sena", "shiranami", "bangara", "lumina", "ryujin_falls"];
  const SPOT_LABEL = { lumina: "滝つぼ" };   // 図鑑での呼び名の補い
  const RARE_TX = { 1: "よく釣れる", 2: "ときどき", 3: "まぼろし" };
  // 記号は gi() の線アイコン（天気は ui_konron_map.js の kmWxGi にそろえる）。魚そのものは絵を優先。
  const G = n => (typeof gi === "function" && n) ? gi(n) : "";
  const WX = w => (typeof kmWxGi === "function" && kmWxGi(w)) || W_IC[w] || "";
  const W_IC = { "快晴": "☀️", "晴れときどき霧": "🌤️", "霧ふかし": "🌫️", "通り雨のち晴れ": "🌦️", "薄曇り": "☁️", "夕焼け雲": "🌇", "海風つよし": "🌬️" };

  // ── 魚（全36種）──────────────────────────────────────────
  //   sp=場所 r=珍しさ(1-3) sz=[最小,最大]cm t=時間帯(null=いつでも) w=天気(null=いつでも)
  //   look: c=体の色 c2=腹/模様 sh=slim|round|flat|eel|ray pat=none|dots|stripe|glow|fin
  const FISH = [
    // 霧港
    { id: "chochin_aji", nm: "ちょうちんアジ", sp: "kirimina", r: 1, sz: [18, 32], d: "港の提灯の灯りに寄ってくる小アジ。腹がほんのり橙色に灯って見える。", look: { c: "#9fb2bd", c2: "#f0a35a", sh: "slim", pat: "none" } },
    { id: "moya_saba", nm: "もやサバ", sp: "kirimina", r: 1, sz: [25, 45], d: "霧の日ほどよく群れるサバ。背の波模様が、港を流れる霧の筋にそっくり。", look: { c: "#3d6b86", c2: "#d9e4ea", sh: "slim", pat: "stripe" } },
    { id: "ikari_dara", nm: "錨ダラ", sp: "kirimina", r: 2, sz: [40, 80], t: ["宵", "夜"], d: "停泊する船の錨の影に棲むタラ。灯りがともる頃、底からゆっくり上がってくる。", look: { c: "#7a6a52", c2: "#e8dcc4", sh: "round", pat: "dots" } },
    { id: "kiri_hikari", nm: "霧ヒカリ", sp: "kirimina", r: 3, sz: [8, 15], t: ["朝"], w: ["霧ふかし"], d: "霧ふかしの朝だけ、港の水面に浮かぶ小さな魚。体が透けていて、霧の中で青白く光る。", look: { c: "#bfe8f2", c2: "#ffffff", sh: "slim", pat: "glow" } },
    // ホシウオ村
    { id: "hoshiuo", nm: "ホシウオ", sp: "hoshiuo", r: 1, sz: [12, 24], d: "村の名前のもとになった小魚。紺の背に、星のような白い斑が散っている。", look: { c: "#26405e", c2: "#ffffff", sh: "slim", pat: "dots" } },
    { id: "ryue_iwashi", nm: "竜餌イワシ", sp: "hoshiuo", r: 1, sz: [10, 18], d: "竜のごはんとして朝いちばんに選ばれるイワシ。脂がよく、竜が目を細めて食べる。", look: { c: "#8fa6b4", c2: "#eef3f6", sh: "slim", pat: "none" } },
    { id: "ami_haze", nm: "網つくろいハゼ", sp: "hoshiuo", r: 2, sz: [8, 16], t: ["朝", "昼"], d: "桟橋の杭のすき間で網目をつつくハゼ。漁師が網を繕う時間に、ひょっこり顔を出す。", look: { c: "#b89c70", c2: "#6b553a", sh: "round", pat: "dots" } },
    { id: "ake_hoshidai", nm: "明けの星鯛", sp: "hoshiuo", r: 3, sz: [30, 55], t: ["未明", "朝"], w: ["快晴"], d: "晴れた夜明け、入江にまだ星が残る時間にだけかかるタイ。赤い鱗に金の点が散る。", look: { c: "#d0473f", c2: "#ffd36a", sh: "round", pat: "dots" } },
    // 船着き場のバル
    { id: "taru_garei", nm: "樽ガレイ", sp: "quaybar", r: 1, sz: [20, 38], d: "樽テーブルの下あたりの浅瀬にいるカレイ。平たくて、砂と同じ色をしている。", look: { c: "#a8906a", c2: "#5e4c33", sh: "flat", pat: "dots" } },
    { id: "yunagi_bora", nm: "夕凪ボラ", sp: "quaybar", r: 1, sz: [30, 60], d: "夕陽の頃によく跳ねるボラ。水音が、常連たちの乾杯の合図になっている。", look: { c: "#6f8592", c2: "#dfe6ea", sh: "slim", pat: "stripe" } },
    { id: "gyakko_mebaru", nm: "逆光メバル", sp: "quaybar", r: 2, sz: [15, 28], t: ["夕暮れ"], d: "逆光の桟橋の影に潜むメバル。大きな目で、沈んでいく夕陽をじっと見ている。", look: { c: "#5a4a40", c2: "#e0b080", sh: "round", pat: "stripe" } },
    { id: "kintaru_maguro", nm: "金樽マグロ", sp: "quaybar", r: 3, sz: [80, 140], t: ["夕暮れ", "宵"], w: ["夕焼け雲"], d: "夕焼け雲の日、湾の外から迷いこむ若いマグロ。背が樽のたがのような金色に光る。", look: { c: "#1f3550", c2: "#e8c25a", sh: "slim", pat: "fin" } },
    // エサナの水上市
    { id: "irofu_bera", nm: "色布ベラ", sp: "suijo_ichi", r: 1, sz: [10, 20], d: "舟の色布の日除けの影を渡り歩くベラ。日によって、体の色が少しずつちがう。", look: { c: "#3fa48a", c2: "#f4c542", sh: "slim", pat: "stripe" } },
    { id: "hakari_fugu", nm: "はかりフグ", sp: "suijo_ichi", r: 1, sz: [12, 22], d: "舟べりの量り売りの下で、こぼれた餌を待つフグ。ふくらむと秤の皿のように丸い。", look: { c: "#c9b27a", c2: "#f7f0dc", sh: "round", pat: "dots" } },
    { id: "aosuiro_haya", nm: "青水路ハヤ", sp: "suijo_ichi", r: 2, sz: [14, 26], t: ["朝"], d: "朝凪の青い水路を、群れで矢のように抜けていく。風が出る頃には、もういない。", look: { c: "#3d86b8", c2: "#d6ecf7", sh: "slim", pat: "none" } },
    { id: "taki_unagi", nm: "岩壁滝ウナギ", sp: "suijo_ichi", r: 3, sz: [50, 90], w: ["通り雨のち晴れ"], d: "入江の奥の細い滝から降りてくるウナギ。通り雨のあとだけ、市の水路に姿を見せる。", look: { c: "#3b4a3a", c2: "#c9d6a0", sh: "eel", pat: "glow" } },
    // セナ浜
    { id: "lagoon_kisu", nm: "ラグーンキス", sp: "sena", r: 1, sz: [15, 28], d: "白砂のラグーンに棲むキス。砂と同じ白さで、波打ち際の足もとをすり抜ける。", look: { c: "#e6dcc6", c2: "#ffffff", sh: "slim", pat: "none" } },
    { id: "soda_blue", nm: "ソーダブルー", sp: "sena", r: 1, sz: [10, 18], d: "ミストラソーダのような淡い水色の小魚。体に、はじける泡のような白い点がある。", look: { c: "#7fd0e6", c2: "#ffffff", sh: "round", pat: "dots" } },
    { id: "mango_dai", nm: "マンゴーダイ", sp: "sena", r: 2, sz: [20, 40], t: ["昼", "夕暮れ"], d: "熟れたマンゴー色のタイ。日が高いうちだけ、ラグーンの浅瀬に寄ってくる。", look: { c: "#f29a2e", c2: "#ffe08a", sh: "round", pat: "none" } },
    { id: "maboroshi_ei", nm: "白砂の幻エイ", sp: "sena", r: 3, sz: [60, 120], t: ["昼"], w: ["快晴"], d: "快晴の昼、白砂に影だけが映るエイ。体はほとんど透明で、見えるのは影ばかり。", look: { c: "#cfe7ee", c2: "#ffffff", sh: "ray", pat: "glow" } },
    // 白波の鳥居浜
    { id: "torii_ginpo", nm: "鳥居ギンポ", sp: "shiranami", r: 1, sz: [10, 20], d: "黒い岩の潮だまりに棲むギンポ。朱い背びれを立てた姿が、小さな鳥居のよう。", look: { c: "#6b5a4a", c2: "#d8402f", sh: "eel", pat: "fin" } },
    { id: "shiodamari_kasago", nm: "潮だまりカサゴ", sp: "shiranami", r: 1, sz: [12, 24], d: "潮だまりの岩陰でじっとしているカサゴ。ごつごつの顔なのに、意外とおとなしい。", look: { c: "#b5523a", c2: "#f0c09a", sh: "round", pat: "dots" } },
    { id: "shiranami_sayori", nm: "白波サヨリ", sp: "shiranami", r: 2, sz: [25, 40], w: ["海風つよし"], d: "風の強い日、白波の下を細い体ですべっていくサヨリ。下あごの先だけが朱い。", look: { c: "#9ec4d4", c2: "#e04a3a", sh: "eel", pat: "none" } },
    { id: "torii_nushi", nm: "鳥居の主", sp: "shiranami", r: 3, sz: [45, 75], t: ["朝"], w: ["晴れときどき霧"], d: "霧が晴れていく朝、沖を向いた鳥居の向こうで一度だけ跳ねる大魚。朱と白の縞をまとう。", look: { c: "#e0503a", c2: "#fff4e8", sh: "round", pat: "stripe" } },
    // バンガラ溶岩海岸
    { id: "yogan_hata", nm: "溶岩ハタ", sp: "bangara", r: 1, sz: [30, 60], d: "黒い溶岩の割れ目に棲むハタ。体のまだら模様が、冷えて固まった溶岩そっくり。", look: { c: "#3a3330", c2: "#8a6a55", sh: "round", pat: "dots" } },
    { id: "shiranami_ishidai", nm: "荒波イシダイ", sp: "bangara", r: 1, sz: [25, 45], d: "荒波にもまれて育つ縞模様のイシダイ。歯が強く、仕掛けをがりがりかじる。", look: { c: "#d8d4c8", c2: "#2a2a2a", sh: "round", pat: "stripe" } },
    { id: "aniki_kanpachi", nm: "アニキ岩礁カンパチ", sp: "bangara", r: 2, sz: [50, 90], t: ["夕暮れ"], d: "沖のアニキ岩礁から回ってくるカンパチ。夕方、潮が変わる頃に強く引く。", look: { c: "#8a7a5a", c2: "#f0d080", sh: "slim", pat: "stripe" } },
    { id: "hibashiri", nm: "火ばしりウオ", sp: "bangara", r: 3, sz: [35, 60], t: ["宵", "夜"], w: ["海風つよし"], d: "風の強い夜、溶岩の際で赤く光りながら走る魚。鱗に火山の熱が残っていると言われる。", look: { c: "#c8342a", c2: "#ffb04a", sh: "slim", pat: "glow" } },
    // ルミナ瀑布（滝つぼ）
    { id: "shibuki_yamame", nm: "飛沫ヤマメ", sp: "lumina", r: 1, sz: [15, 28], d: "滝の飛沫のなかで育つヤマメ。体の横に、霧のような楕円の模様が並ぶ。", look: { c: "#7a8f6a", c2: "#c9d0e8", sh: "slim", pat: "dots" } },
    { id: "mitsurin_dojo", nm: "密林ドジョウ", sp: "lumina", r: 1, sz: [8, 16], d: "滝つぼの石の下に潜むドジョウ。ひげが長く、驚くとすぐ泥にもぐる。", look: { c: "#8a7350", c2: "#d8c8a0", sh: "eel", pat: "dots" } },
    { id: "niji_masu", nm: "虹しぶきマス", sp: "lumina", r: 2, sz: [25, 45], t: ["朝", "昼"], w: ["快晴", "通り雨のち晴れ"], d: "日が差して滝に虹がかかる時、そのしぶきの下に集まるマス。体の横に虹の帯。", look: { c: "#7f9a8a", c2: "#e87aa0", sh: "slim", pat: "stripe" } },
    { id: "takitsubo_nushi", nm: "滝つぼのヌシ", sp: "lumina", r: 3, sz: [60, 110], t: ["朝", "昼"], w: ["霧ふかし", "晴れときどき霧"], d: "滝つぼの底の暗がりに棲む大きなイワナ。見た人は多いけれど、釣った人は少ない。", look: { c: "#4a5a4a", c2: "#f0e0b0", sh: "slim", pat: "dots" } },
    // 竜頭の滝
    { id: "ryuguchi_amago", nm: "竜口アマゴ", sp: "ryujin_falls", r: 1, sz: [15, 25], d: "竜の口から落ちる水を浴びて育つアマゴ。朱い点が、竜の鱗のように並ぶ。", look: { c: "#8a9a8a", c2: "#e05a3a", sh: "slim", pat: "dots" } },
    { id: "aoishi_kajika", nm: "青石カジカ", sp: "ryujin_falls", r: 1, sz: [10, 18], d: "濡れて青く光る石と同じ色のカジカ。じっとしていると、石と見分けがつかない。", look: { c: "#4a7a8a", c2: "#9ac8d0", sh: "round", pat: "dots" } },
    { id: "ryuhige", nm: "竜のひげウオ", sp: "ryujin_falls", r: 2, sz: [30, 50], t: ["朝"], d: "長い二本のひげを持つ魚。大岩の竜の顔がこの魚に似たのか、魚が岩に似たのか。", look: { c: "#5a6a7a", c2: "#c8d8e0", sh: "eel", pat: "fin" } },
    { id: "ryu_namida", nm: "竜の涙", sp: "ryujin_falls", r: 3, sz: [10, 18], t: ["未明", "朝"], w: ["霧ふかし", "薄曇り"], d: "谷の霧が濃い明け方、竜の口の下にだけ現れる小さな魚。金色の体に、ひと粒のしずく模様。", look: { c: "#e8c050", c2: "#bfe8ff", sh: "round", pat: "glow" } }
  ];
  const FISH_BY = {}; FISH.forEach(f => { FISH_BY[f.id] = f; });

  // ── 保存 ────────────────────────────────────────────────
  function store() {
    const d = IslandPlay.data(ID);
    if (!d.fish || typeof d.fish !== "object") d.fish = {};
    const day = IslandPlay.dayKey();
    if (!d.casts || d.casts.day !== day) d.casts = { day: day, n: {} };
    if (!d.casts.n || typeof d.casts.n !== "object") d.casts.n = {};
    return d;
  }
  function castsLeft(sp) { try { return Math.max(0, CASTS_PER_DAY - (store().casts.n[sp] || 0)); } catch (e) { return 0; } }
  function caughtCount() { try { const d = store(); return FISH.filter(f => d.fish[f.id]).length; } catch (e) { return 0; } }
  function spotFish(sp) { return FISH.filter(f => f.sp === sp); }
  function spotCaught(sp) { const d = store(); return spotFish(sp).filter(f => d.fish[f.id]).length; }

  // ── 小道具 ──────────────────────────────────────────────
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
  function spot(sp) { try { return KONRON_SPOTS[sp] || null; } catch (e) { return null; } }
  function spotName(sp) { const s = spot(sp); return s ? s.name : ""; }
  function spotShort(sp) { const n = spotName(sp); const p = n.split("／"); return SPOT_LABEL[sp] ? (p[0] + "の" + SPOT_LABEL[sp]) : p[p.length - 1]; }
  function spotImg(sp) { const s = spot(sp) || {}; return s.photo || s.gourmet || ""; }
  function spotOpen(sp) { try { return IslandPlay.open(sp); } catch (e) { return false; } }
  function nowInfo() { try { const n = IslandPlay.now() || {}; return { k: n.k || "", w: n.weather || "" }; } catch (e) { return { k: "", w: "" }; } }
  function matches(f, n) { return (!f.t || f.t.indexOf(n.k) >= 0) && (!f.w || f.w.indexOf(n.w) >= 0); }
  function stars(r) { return "★★★".slice(0, r) + "☆☆☆".slice(0, 3 - r); }
  function cm(v) { return (Math.round(v * 10) / 10).toFixed(1) + "cm"; }
  function condText(f) {
    const t = f.t ? f.t.join("・") : "", w = f.w ? f.w.join("か") : "";
    if (t && w) return w + "の" + t;
    if (t) return t + "の頃";
    if (w) return w + "の日";
    return "いつでも";
  }
  function hintText(f) { return spotShort(f.sp) + "で、" + condText(f); }
  function nameOf(k) { return (typeof KM_TOUR_NAME !== "undefined" && KM_TOUR_NAME[k]) || ""; }
  function colorOf(k) { return (typeof KM_TOUR_COLOR !== "undefined" && KM_TOUR_COLOR[k]) || "#8a9aa0"; }
  function metOk(k) {
    try {
      if (!k) return false;
      if (k === "poro") return typeof poroFound === "function" && !!poroFound();
      return typeof advisorMet === "function" && !!advisorMet(k);
    } catch (e) { return false; }
  }
  function companionAt(sp) {
    try { const s = spot(sp); const c = IslandPlay.companion(s ? s.cat : ""); return metOk(c) ? c : null; } catch (e) { return null; }
  }

  // ── 魚の絵（SVG）。shadow=影だけ ─────────────────────────
  let svgSeq = 0;
  function fishSvg(f, shadow, cls) {
    const cid = "ipfishing-c" + (++svgSeq);
    const L = f.look || {}, sh = L.sh || "slim";
    const body = shadow ? "#22313a" : (L.c || "#8aa"), acc = shadow ? "#22313a" : (L.c2 || "#fff");
    const dims = { slim: [44, 12], round: [34, 19], flat: [36, 21], eel: [50, 6.5], ray: [30, 24] }[sh] || [44, 12];
    const cx = 56, cy = 30, rx = dims[0], ry = dims[1];
    let g = "";
    if (sh === "ray") {
      g += `<path d="M${cx - rx} ${cy} Q${cx - 8} ${cy - ry * 1.5} ${cx + 6} ${cy - 2} Q${cx + rx - 4} ${cy} ${cx + 6} ${cy + 2} Q${cx - 8} ${cy + ry * 1.5} ${cx - rx} ${cy}Z" fill="${body}"/>`;
      g += `<path d="M${cx + 8} ${cy} L${cx + rx + 30} ${cy - 1.5} L${cx + rx + 30} ${cy + 1.5}Z" fill="${body}"/>`;
      if (!shadow) g += `<circle cx="${cx - rx + 16}" cy="${cy - 4}" r="1.8" fill="#123"/><circle cx="${cx - rx + 16}" cy="${cy + 4}" r="1.8" fill="#123"/>`;
    } else {
      const tx = cx + rx - 3, th = Math.max(7, ry * 0.95);
      g += `<path d="M${tx} ${cy} L${tx + 16} ${cy - th - 3} Q${tx + 11} ${cy} ${tx + 16} ${cy + th + 3}Z" fill="${body}"/>`;
      if (sh !== "eel") g += `<path d="M${cx - rx * 0.35} ${cy - ry * 0.92} Q${cx + rx * 0.1} ${cy - ry * 1.65} ${cx + rx * 0.55} ${cy - ry * 0.75}Z" fill="${L.pat === "fin" && !shadow ? acc : body}"/>`;
      else g += `<path d="M${cx - rx * 0.6} ${cy - ry * 0.8} Q${cx} ${cy - ry * 2.6} ${cx + rx * 0.8} ${cy - ry * 0.7}Z" fill="${L.pat === "fin" && !shadow ? acc : body}" opacity="${shadow ? 1 : .9}"/>`;
      const bodyD = `M${cx - rx} ${cy} Q${cx - rx * 0.2} ${cy - ry * 1.38} ${cx + rx} ${cy} Q${cx - rx * 0.2} ${cy + ry * 1.38} ${cx - rx} ${cy}Z`;
      g += `<path d="${bodyD}" fill="${body}"/>`;
      if (!shadow) {
        g += `<clipPath id="${cid}"><path d="${bodyD}"/></clipPath><g clip-path="url(#${cid})">`;
        g += `<path d="M${cx - rx + 3} ${cy + 1} Q${cx - rx * 0.1} ${cy + ry * 1.2} ${cx + rx - 3} ${cy + 1} Q${cx} ${cy + ry * 0.35} ${cx - rx + 3} ${cy + 1}Z" fill="#fff" opacity=".28"/>`;
        if (L.pat === "dots" || L.pat === "glow") {
          for (let i = 0; i < 6; i++) { const x = cx - rx * 0.45 + i * rx * 0.24, y = cy - ry * 0.35 + ((i * 37) % 5 - 2) * ry * 0.12; g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.max(1.2, ry * 0.13).toFixed(1)}" fill="${acc}" opacity=".85"/>`; }
        }
        if (L.pat === "stripe") {
          for (let i = 0; i < 4; i++) { const x = cx - rx * 0.4 + i * rx * 0.32; g += `<path d="M${x.toFixed(1)} ${(cy - ry * 0.95).toFixed(1)} Q${(x + 3).toFixed(1)} ${cy} ${x.toFixed(1)} ${(cy + ry * 0.9).toFixed(1)}" stroke="${acc}" stroke-width="${Math.max(1.6, ry * 0.18).toFixed(1)}" fill="none" opacity=".75"/>`; }
        }
        g += `</g>`;
        if (L.pat === "fin") g += `<path d="M${cx - rx * 0.2} ${cy + ry * 0.85} L${cx} ${cy + ry * 1.5} L${cx + rx * 0.2} ${cy + ry * 0.8}Z" fill="${acc}"/>`;
        if (f.id === "ryuhige" || f.id === "mitsurin_dojo") g += `<path d="M${cx - rx + 2} ${cy + 1} q-6 6 -10 14 M${cx - rx + 3} ${cy + 2} q-2 8 -2 16" stroke="${body}" stroke-width="1.2" fill="none"/>`;
        g += `<circle cx="${cx - rx + 8}" cy="${cy - ry * 0.25}" r="${Math.max(1.8, ry * 0.2).toFixed(1)}" fill="#fff"/><circle cx="${cx - rx + 8.3}" cy="${cy - ry * 0.25}" r="${Math.max(1, ry * 0.11).toFixed(1)}" fill="#122"/>`;
      }
    }
    const glow = (!shadow && L.pat === "glow") ? " ipfishing-glow" : "";
    return `<svg class="ipfishing-fish${glow}${cls ? " " + cls : ""}" viewBox="0 0 132 60" aria-hidden="true" style="--fg:${L.c2 || "#fff"}">${g}</svg>`;
  }

  // ── 称号（文字だけ）──────────────────────────────────────
  function title(n) {
    if (n >= FISH.length) return "崑崙島の魚博士";
    if (n >= 26) return "潮と霧を読む人";
    if (n >= 18) return "崑崙の釣り人";
    if (n >= 10) return "入江の常連";
    if (n >= 4) return "浮き見習い";
    if (n >= 1) return "はじめての一匹";
    return "まだ竿を握ったばかり";
  }

  // ── セリフ ──────────────────────────────────────────────
  const MIMI_LINE = {
    1: ["釣れましたっ！　{n}……かわいい顔してます。", "やりました！　{n}、手のひらでぴちぴちしてます！"],
    2: ["わあっ、{n}です！　まだ手がびりびりしてます！", "{n}……！　引きがすごかったです！"],
    3: ["え、えっ……！　{n}……！　ほんとうに、いたんですね……！", "{n}……！　夢じゃないですよね……！？"]
  };
  const COMP_LINE = {
    sake: [["{n}か。悪くない。次はもっと深く落とせ。", "竿の立て方、さっきより良くなってたぞ。"], ["……{n}だと。俺も滅多に見ない。大事に覚えておけ。"]],
    mizu: [["あはん、{n}ね。あたくしの見立てでも、今日の当たりだわ。", "針の外し方、あたくしが教えてあげてもいいわよ。"], ["あはん……{n}なんて、あたくしも本物は初めて見たわ。"]],
    sumika: [["ミミ様、お見事です。{n}は島の食卓でも喜ばれる魚です。", "わたくし、網を持ってまいりましょうか、ミミ様。"], ["ミミ様……！　{n}を間近で拝見するのは、わたくしも初めてでございます。"]],
    makura: [["{n}！　ちょっと待って、そのまま持ってて。一枚撮る！", "いい顔！　魚もミミも、あたし的には満点！"], ["うそ、{n}!?　あたし、手が震えてピント合わないんだけど！"]],
    celestia: [["{n}だね。いい顔してる。釣りって、待ってる時間も楽しいよね。", "ふふ、今の合わせ方、ちょっと上手だったんじゃない？"], ["{n}……すごいね。今日はミミちゃんの日なんじゃない？"]]
  };
  const PORO_LINE = [
    "ポロが{n}に飛びつきそうになって、ミミがあわてて抱きとめた。",
    "ポロが{n}のしっぽを前足でちょんとつついて、びっくりして後ずさった。",
    "ポロがはねる{n}を目で追って、首を右へ左へ振っている。"
  ];
  const PORO_RARE = "ポロが{n}の光に目をまんまるにして、しっぽをぶんぶん振っている。";
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function fill(t, f) { return t.replace(/\{n\}/g, f.nm); }

  // ── 抽選（表示専用。コイン・レースとは無関係の Math.random）────
  function rollFish(sp) {
    const n = nowInfo();
    const pool = spotFish(sp).filter(f => matches(f, n));
    const base = { 1: 60, 2: 26, 3: 12 };
    let sum = 0; const w = pool.map(f => { const v = base[f.r] * ((f.t || f.w) ? 1.6 : 1); sum += v; return v; });
    let x = Math.random() * sum;
    for (let i = 0; i < pool.length; i++) { x -= w[i]; if (x <= 0) return pool[i]; }
    return pool[pool.length - 1] || spotFish(sp)[0];
  }
  function rollSize(f) { return f.sz[0] + (f.sz[1] - f.sz[0]) * Math.pow(Math.random(), 1.6); }
  function hasLimitedNow(sp) {
    try { const n = nowInfo(), d = store(); return spotFish(sp).some(f => (f.t || f.w) && matches(f, n) && !d.fish[f.id]); } catch (e) { return false; }
  }

  // ── CSS ─────────────────────────────────────────────────
  const MIN = `"Yu Mincho","YuMincho","Hiragino Mincho ProN","Hiragino Mincho Pro","HG明朝E","MS PMincho",serif`;
  IslandPlay.style(ID, `
.ipfishing-spot { position: relative; display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 12px 10px 10px; border-radius: 14px; border: 1px solid rgba(20,50,60,.14);
  background: linear-gradient(100deg, #0e1a20 0%, #163038 60%, #1d4148 100%); color: #fff; text-align: left; cursor: pointer; overflow: hidden; box-shadow: 0 4px 14px rgba(0,0,0,.12); }
.ipfishing-spot-ph { flex: none; width: 58px; height: 58px; border-radius: 10px; background-size: cover; background-position: center; box-shadow: inset 0 0 0 1px rgba(255,255,255,.18); position: relative; overflow: hidden; }
.ipfishing-spot-ph::after { content: ""; position: absolute; left: 50%; top: 58%; width: 26px; height: 8px; margin: -4px 0 0 -13px; border-radius: 50%; border: 1.5px solid rgba(255,255,255,.75); animation: ipfishing-rip 2.4s ease-out infinite; }
.ipfishing-spot-tx { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.ipfishing-spot-tx b { font-family: ${MIN}; font-size: 15px; letter-spacing: .04em; }
.ipfishing-spot-tx small { font-size: 12px; opacity: .78; line-height: 1.45; }
.ipfishing-spot-tx em { font-style: normal; font-size: 12px; color: #9fe2ee; }
.ipfishing-spot--rest { opacity: .72; }
.ipfishing-spot-note { font-size: 12px; color: #4a5a60; padding: 8px 12px; border-radius: 12px; background: rgba(14,26,32,.05); border: 1px dashed rgba(14,26,32,.18); line-height: 1.5; }

.ips-body.ipfishing-body { padding: 0; overflow: hidden; display: flex; flex-direction: column; }
.ipfishing-game { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; user-select: none; -webkit-user-select: none; touch-action: manipulation; }
.ipfishing-stage { position: relative; flex: 1; min-height: 260px; overflow: hidden; cursor: pointer; background: #0e1a20; }
.ipfishing-bg { position: absolute; inset: -14px; background-size: cover; background-position: center; filter: saturate(1.1) contrast(1.04); transform: scale(1.03); animation: ipfishingDrift 22s ease-in-out infinite alternate; }
@keyframes ipfishingDrift { from { transform: scale(1.03) translate(0,0); } to { transform: scale(1.08) translate(-1.2%,.8%); } }
.ipfishing-frame { position:absolute;inset:0;overflow:hidden;container-type:size;background:#154b5a }
.ipfishing-frame .ipfishing-pool{inset:auto;top:50%;left:50%;width:100%;height:100%;width:max(100%,66.67cqh);height:max(100%,150cqw);translate:-50% -50%;background-size:200% 200%;background-repeat:no-repeat}
.ipfishing-bg.ipfishing-village{top:-57%;bottom:-1%;background-position:51% bottom}
.ipfishing-hook.on{background:linear-gradient(#fff19a,#dba252);color:#16332f}
.ipfishing-stage::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 34%; z-index: 1; pointer-events: none; background: linear-gradient(180deg, rgba(5,15,22,.85), rgba(6,16,22,.6) 30%, rgba(8,16,20,0)); }
.ipfishing-tint { position: absolute; inset: 0; pointer-events: none; }
.ipfishing-tint--朝 { background: linear-gradient(180deg, rgba(255,226,190,.12), rgba(14,26,32,0) 50%); }
.ipfishing-tint--昼 { background: none; }
.ipfishing-tint--夕暮れ { background: linear-gradient(180deg, rgba(255,140,70,.16), rgba(120,40,40,.04) 60%); }
.ipfishing-tint--宵 { background: linear-gradient(180deg, rgba(70,50,120,.16), rgba(14,26,32,.06)); }
.ipfishing-tint--夜, .ipfishing-tint--未明 { background: linear-gradient(180deg, rgba(10,20,60,.24), rgba(5,10,20,.14)); }
.ipfishing-fog { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(220,230,235,.16), rgba(220,230,235,.03) 60%, rgba(220,230,235,.1)); animation: ipfishing-fog 9s ease-in-out infinite alternate; }
.ipfishing-water { position: absolute; left: 0; right: 0; bottom: 0; height: 56%; pointer-events: none;
  background: radial-gradient(ellipse 22px 1.6px at 50% 50%, rgba(240,250,255,.32), rgba(230,245,250,0)), radial-gradient(ellipse 34px 2px at 50% 50%, rgba(240,250,255,.2), rgba(230,245,250,0)), linear-gradient(180deg, rgba(14,40,52,0), rgba(8,22,30,.3));
  background-size: 92px 23px, 141px 37px, 100% 100%; background-position: 0 6px, 40px 0, 0 0; animation: ipfishing-sheen 9s linear infinite; }
.ipfishing-line { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2; overflow: visible; }
.ipfishing-float { z-index: 2; }
.ipfishing-shade { position: absolute; left: 0; width: var(--w, 90px); pointer-events: none; opacity: 0; animation: ipfishing-swim var(--dur, 8s) linear forwards; }
.ipfishing-shade .ipfishing-fish { width: 100%; height: auto; display: block; filter: blur(1.2px); transform: scaleX(var(--fx, 1)); }
.ipfishing-shade.is-near { animation: none; opacity: 0; transition: left var(--dur, 4s) ease-out, opacity 1.2s; }
.ipfishing-shade.is-near.on { opacity: .34; }
.ipfishing-shade.is-near.off { opacity: 0; transition: opacity .25s; }
@keyframes ipfishing-swim { 0% { transform: translateX(var(--x0)); opacity: 0; } 12%, 85% { opacity: .3; } 100% { transform: translateX(var(--x1)); opacity: 0; } }
.ipfishing-drop { position: absolute; width: 7px; height: 9px; margin: -4px 0 0 -3px; border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%; background: rgba(235,250,255,.95); box-shadow: 0 0 6px rgba(255,255,255,.7); pointer-events: none; z-index: 3; animation: ipfishing-drop var(--t, .8s) cubic-bezier(.2,.6,.4,1) forwards; }
@keyframes ipfishing-drop { 0% { transform: translate(0,0) scale(.6); opacity: 1; } 45% { transform: translate(calc(var(--dx) * .7), var(--dy)) scale(1); opacity: 1; } 100% { transform: translate(var(--dx), 26px) scale(.5); opacity: 0; } }
.ipfishing-burst { position: absolute; width: 120px; height: 30px; margin: -15px 0 0 -60px; border-radius: 50%; border: 3px solid rgba(240,252,255,.95); pointer-events: none; z-index: 2; animation: ipfishing-burst .7s ease-out forwards; }
@keyframes ipfishing-burst { from { transform: scale(.2); opacity: 1; } to { transform: scale(1.8); opacity: 0; border-width: 1px; } }
.ipfishing-jump { position: absolute; width: 150px; margin: -34px 0 0 -75px; pointer-events: none; z-index: 4; animation: ipfishing-jump 1.15s cubic-bezier(.25,.7,.35,1) forwards; }
.ipfishing-jump .ipfishing-fish { width: 100%; height: auto; display: block; filter: drop-shadow(0 6px 10px rgba(0,0,0,.45)); }
.ipfishing-jump .ipfishing-glow { filter: drop-shadow(0 0 12px var(--fg)) drop-shadow(0 6px 10px rgba(0,0,0,.45)); }
@keyframes ipfishing-jump { 0% { transform: translateY(10px) scale(.45) rotate(-40deg); opacity: 0; } 10% { opacity: 1; } 45% { transform: translateY(var(--jy)) scale(1.1) rotate(200deg); } 70% { transform: translateY(calc(var(--jy) * 1.06)) scale(1.3) rotate(360deg); } 100% { transform: translateY(calc(var(--jy) * 1.02)) scale(1.35) rotate(360deg); opacity: 1; } }
.ipfishing-spark { position: absolute; width: 14px; height: 14px; margin: -7px 0 0 -7px; pointer-events: none; z-index: 5; animation: ipfishing-spark .9s ease-out forwards; }
.ipfishing-spark::before, .ipfishing-spark::after { content: ""; position: absolute; left: 50%; top: 0; width: 2px; height: 100%; margin-left: -1px; border-radius: 1px; background: #fff6c8; box-shadow: 0 0 6px #ffe27a; }
.ipfishing-spark::after { transform: rotate(90deg); }
@keyframes ipfishing-spark { 0% { transform: translate(0,0) scale(.2) rotate(0); opacity: 1; } 70% { opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)) scale(1) rotate(90deg); opacity: 0; } }
.ipfishing-float { position: absolute; left: 50%; top: 62%; width: 0; height: 0; }
.ipfishing-rip { position: absolute; left: -34px; top: -7px; width: 68px; height: 16px; border-radius: 50%; border: 1.5px solid rgba(220,245,250,.55); opacity: 0; animation: ipfishing-rip 2.7s ease-out infinite; }
.ipfishing-rip:nth-child(2) { animation-delay: .9s; } .ipfishing-rip:nth-child(3) { animation-delay: 1.8s; }
.ipfishing-bob { position: absolute; left: -7px; top: -34px; width: 14px; height: 40px; scale: 1.3; animation: ipfishing-bob 2.2s ease-in-out infinite; transform-origin: 50% 100%; }
.ipfishing-bob i { position: absolute; left: 6px; top: 0; width: 2px; height: 12px; background: #f4efe2; border-radius: 1px; }
.ipfishing-bob b { position: absolute; left: 0; top: 10px; width: 14px; height: 24px; border-radius: 50% 50% 46% 46% / 40% 40% 60% 60%;
  background: linear-gradient(180deg, #e8402e 0 48%, #f7f3ea 48% 100%); box-shadow: 0 0 10px rgba(255,120,90,.35); }
.ipfishing-bob u { position: absolute; left: -3px; top: 30px; width: 20px; height: 10px; background: linear-gradient(180deg, rgba(14,40,52,.0), rgba(14,40,52,.85)); border-radius: 0 0 50% 50%; }
.ipfishing-float.is-cast .ipfishing-bob { animation: ipfishing-cast .55s cubic-bezier(.3,.7,.4,1) both; }
.ipfishing-float.is-nibble .ipfishing-bob { animation: ipfishing-nibble .32s ease-in-out 1; }
.ipfishing-float.is-sink .ipfishing-bob { animation: ipfishing-sink .22s ease-in forwards; }
.ipfishing-float.is-sink .ipfishing-rip { animation-duration: .8s; border-color: rgba(255,255,255,.9); }
.ipfishing-float.is-fight .ipfishing-bob { animation: ipfishing-fight .18s linear infinite; }
.ipfishing-float.is-fight .ipfishing-rip { animation-duration: .7s; }
.ipfishing-float.is-gone .ipfishing-bob { opacity: 0; transition: opacity .4s; }
.ipfishing-msg { position: absolute;z-index:2;font-weight:700;color:white; left: 16px; right: 16px; top: 18px; text-align: center; font-family: ${MIN}; font-size: 17px; letter-spacing: .08em; text-shadow: 0 2px 10px rgba(0,0,0,.6); pointer-events: none; line-height: 1.5; }
.ipfishing-msg small { display: block; font-family: inherit; font-size: 13px; font-weight:600;text-shadow:0 1px 3px #06141d,0 1px 9px #071113; letter-spacing: .04em; margin-top: 2px; }
.ipfishing-bang { position: absolute; left: 50%; top: 40%; transform: translate(-50%, -50%) scale(.4); font-family: ${MIN}; font-size: 54px; font-weight: 800; color: #ffe27a; text-shadow: 0 0 18px rgba(255,200,80,.8); opacity: 0; pointer-events: none; }
.ipfishing-bang.on { animation: ipfishing-bang .5s ease-out forwards; }
.ipfishing-panel { flex: none; padding: 12px 16px calc(14px + env(safe-area-inset-bottom, 0px)); background: #0e1a20; border-top: 1px solid rgba(255,255,255,.08); display: flex; flex-direction: column; gap: 10px; }
.ipfishing-info { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; opacity: .82; }
.ipfishing-btn { display: block; width: 100%; padding: 13px 14px; border-radius: 14px; border: 0; background: linear-gradient(180deg, #2f8fa0, #1d6474); color: #fff; font-size: 15px; font-weight: 700; letter-spacing: .06em; cursor: pointer; box-shadow: 0 4px 0 #123c46; }
.ipfishing-btn:active { transform: translateY(2px); box-shadow: 0 2px 0 #123c46; }
.ipfishing-btn--ghost { background: transparent; border: 1px solid rgba(255,255,255,.28); box-shadow: none; font-weight: 500; }
.ipfishing-btn[disabled] { opacity: .45; cursor: default; }
.ipfishing-row { display: flex; gap: 8px; } .ipfishing-row > * { flex: 1; }
.ipfishing-gauge { position: relative; height: 22px; border-radius: 11px; background: rgba(255,255,255,.08); overflow: hidden; box-shadow: inset 0 0 0 1px rgba(255,255,255,.12); }
.ipfishing-zone { position: absolute; top: 0; bottom: 0; background: rgba(110,220,150,.32); box-shadow: inset 0 0 0 1px rgba(140,240,170,.55); }
.ipfishing-zone.in { background: rgba(110,220,150,.55); }
.ipfishing-mark { position: absolute; top: -2px; bottom: -2px; width: 6px; margin-left: -3px; border-radius: 3px; background: #fff; box-shadow: 0 0 8px rgba(255,255,255,.8); }
.ipfishing-gauge-lb { display: flex; justify-content: space-between; font-size: 12px; opacity: .7; margin-top: -6px; }
.ipfishing-prog { height: 8px; border-radius: 4px; background: rgba(255,255,255,.1); overflow: hidden; }
.ipfishing-prog i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #e6b24a, #ffe27a); }
.ipfishing-time { height: 3px; border-radius: 2px; background: rgba(255,255,255,.1); overflow: hidden; }
.ipfishing-time i { display: block; height: 100%; width: 100%; background: rgba(255,255,255,.55); }
.ipfishing-hold { padding: 16px; font-size: 16px; touch-action: none; }
.ipfishing-hold.on { background: linear-gradient(180deg, #e6b24a, #b9822a); box-shadow: 0 2px 0 #6b4a14; transform: translateY(2px); }

.ipfishing-res { position: absolute; inset: 0; z-index: 3; overflow: auto; background: rgba(8,16,20,.84); padding: 18px 16px 24px; animation: ipfishing-fade .35s ease-out; }
.ipfishing-card { max-width: 420px; margin: 0 auto; background: #f7f3ea; color: #2a3a40; border-radius: 18px; overflow: hidden; box-shadow: 0 18px 40px rgba(0,0,0,.45); }
.ipfishing-card-pic { position: relative; height: 170px; padding-top: 26px; background-size: cover; background-position: center; display: flex; align-items: center; justify-content: center; }
.ipfishing-card-pic::before { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(14,26,32,.25), rgba(14,26,32,.55)); }
.ipfishing-card-pic .ipfishing-fish { position: relative; width: 66%; max-height: 116px; filter: drop-shadow(0 8px 10px rgba(0,0,0,.4)); animation: ipfishing-flop 1.6s ease-in-out infinite; }
.ipfishing-card-pic .ipfishing-glow { filter: drop-shadow(0 0 10px var(--fg)) drop-shadow(0 8px 10px rgba(0,0,0,.4)); }
.ipfishing-stamp { position: absolute; top: 10px; left: 10px; z-index: 1; padding: 4px 10px; border-radius: 99px; background: #e6b24a; color: #2a1c05; font-size: 12px; font-weight: 800; letter-spacing: .06em; animation: ipfishing-stamp .5s cubic-bezier(.2,1.6,.4,1) both .25s; }
.ipfishing-stamp + .ipfishing-stamp { top: 10px; left: auto; right: 10px; background: #f7f3ea; }
.ipfishing-card-in { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 8px; }
.ipfishing-card-rare { font-size: 12px; color: #b07a1a; letter-spacing: .08em; }
.ipfishing-card-nm { font-family: ${MIN}; font-size: 24px; font-weight: 700; letter-spacing: .06em; line-height: 1.2; }
.ipfishing-card-sz { font-family: ${MIN}; font-size: 30px; font-weight: 700; color: #1d6474; line-height: 1; }
.ipfishing-card-sz small { font-size: 12px; color: #6a7a80; font-family: inherit; font-weight: 400; margin-left: 6px; }
.ipfishing-card-d { font-size: 13px; line-height: 1.7; color: #3a4a50; }
.ipfishing-card-meta { font-size: 12px; color: #6a7a80; border-top: 1px solid rgba(0,0,0,.08); padding-top: 8px; }
.ipfishing-say { display: flex; gap: 8px; align-items: flex-start; font-size: 13px; line-height: 1.6; }
.ipfishing-say b { flex: none; min-width: 3.5em; font-size: 12px; padding: 2px 8px; border-radius: 99px; color: #fff; text-align: center; margin-top: 1px; }
.ipfishing-say span { flex: 1; }
.ipfishing-say--nar span { color: #5a6a70; font-style: italic; }
.ipfishing-card .ipfishing-btn--ghost { color: #2a3a40; border-color: rgba(0,0,0,.2); }
.ipfishing-miss { max-width: 420px; margin: 40px auto 0; text-align: center; display: flex; flex-direction: column; gap: 12px; }
.ipfishing-miss h3 { margin: 0; font-family: ${MIN}; font-size: 22px; letter-spacing: .08em; }
.ipfishing-miss p { margin: 0; font-size: 13px; line-height: 1.7; opacity: .85; }

.ipfishing-zk { max-width: 440px; margin: 0 auto; padding-bottom: 28px; display: flex; flex-direction: column; gap: 18px; }
.ipfishing-zk-hero { text-align: center; padding: 6px 0 2px; }
.ipfishing-zk-hero small { display: block; font-size: 12px; color: #8a7a5a; letter-spacing: .14em; }
.ipfishing-zk-hero h2 { margin: 4px 0 6px; font-family: ${MIN}; font-size: 24px; letter-spacing: .1em; color: #22343a; }
.ipfishing-zk-hero p { margin: 0; font-size: 13px; color: #4a5a60; }
.ipfishing-zk-hero p b { font-family: ${MIN}; font-size: 20px; color: #1d6474; }
.ipfishing-zk-bar { height: 6px; border-radius: 3px; background: rgba(0,0,0,.08); overflow: hidden; margin: 8px 24px 0; }
.ipfishing-zk-bar i { display: block; height: 100%; background: linear-gradient(90deg, #2f8fa0, #e6b24a); }
.ipfishing-zk-h { font-family: ${MIN}; font-size: 15px; color: #22343a; letter-spacing: .08em; margin: 0 0 8px; display: flex; align-items: baseline; gap: 8px; }
.ipfishing-zk-h small { font-family: system-ui, sans-serif; font-size: 12px; color: #8a8a80; letter-spacing: 0; }
.ipfishing-plates { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.ipfishing-plate { position: relative; aspect-ratio: 1 / 1; border-radius: 10px; overflow: hidden; border: 0; padding: 0; background: #22343a center / cover; color: #fff; cursor: pointer; text-align: left; }
.ipfishing-plate::before { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(14,26,32,.1), rgba(14,26,32,.78)); }
.ipfishing-plate span { position: absolute; left: 7px; right: 6px; bottom: 6px; display: flex; flex-direction: column; gap: 1px; }
.ipfishing-plate b { font-size: 12px; line-height: 1.25; }
.ipfishing-plate small { font-size: 12px; opacity: .85; }
.ipfishing-plate em { position: absolute; top: 6px; right: 6px; font-style: normal; font-size: 12px; font-weight: 800; padding: 2px 7px; border-radius: 99px; background: #e6b24a; color: #2a1c05; transform: rotate(6deg); }
.ipfishing-plate.lock { filter: grayscale(.8); opacity: .7; }
.ipfishing-sec { scroll-margin-top: 8px; }
.ipfishing-sec-ban { position: relative; height: 64px; border-radius: 12px; overflow: hidden; background: #22343a center / cover; margin-bottom: 8px; }
.ipfishing-sec-ban::before { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(14,26,32,.82), rgba(14,26,32,.15)); }
.ipfishing-sec-ban span { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #fff; display: flex; flex-direction: column; gap: 2px; }
.ipfishing-sec-ban b { font-family: ${MIN}; font-size: 16px; letter-spacing: .06em; }
.ipfishing-sec-ban small { font-size: 12px; opacity: .85; }
.ipfishing-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.ipfishing-ent { background: #fffdf7; border: 1px solid rgba(0,0,0,.07); border-radius: 12px; padding: 8px 10px 10px; display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.ipfishing-ent .ipfishing-fish { width: 100%; height: 54px; }
.ipfishing-ent .ipfishing-glow { filter: drop-shadow(0 0 5px var(--fg)); }
.ipfishing-ent b { font-family: ${MIN}; font-size: 14px; color: #22343a; }
.ipfishing-ent .r { font-size: 12px; color: #b07a1a; }
.ipfishing-ent .m { font-size: 12px; color: #1d6474; font-weight: 700; }
.ipfishing-ent p { margin: 0; font-size: 12px; line-height: 1.55; color: #4a5a60; }
.ipfishing-ent .f { font-size: 12px; color: #8a8a80; line-height: 1.45; }
.ipfishing-ent--no { background: rgba(14,26,32,.04); border-style: dashed; }
.ipfishing-ent--no b { color: #8a9498; letter-spacing: .2em; }
.ipfishing-ent--no p { color: #5a6a70; }
.ipfishing-ent--wide { grid-column: 1 / -1; }

@keyframes ipfishing-rip { 0% { transform: scale(.35); opacity: .9; } 100% { transform: scale(1.6); opacity: 0; } }
@keyframes ipfishing-bob { 0%,100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(3px) rotate(2deg); } }
@keyframes ipfishing-cast { 0% { transform: translateY(-160px) scale(.6); opacity: 0; } 70% { transform: translateY(6px) scale(1); opacity: 1; } 100% { transform: translateY(0); } }
@keyframes ipfishing-nibble { 0%,100% { transform: translateY(0); } 40% { transform: translateY(6px) rotate(-6deg); } 70% { transform: translateY(1px) rotate(4deg); } }
@keyframes ipfishing-sink { to { transform: translateY(22px); opacity: .25; } }
@keyframes ipfishing-fight { 0% { transform: translate(-3px, 16px) rotate(-10deg); } 50% { transform: translate(3px, 20px) rotate(10deg); } 100% { transform: translate(-3px, 16px) rotate(-10deg); } }
@keyframes ipfishing-bang { 0% { opacity: 0; transform: translate(-50%, -50%) scale(.4); } 40% { opacity: 1; transform: translate(-50%, -50%) scale(1.15); } 100% { opacity: 1; transform: translate(-50%, -50%) scale(1); } }
@keyframes ipfishing-sheen { to { background-position: 92px 6px, -101px 0, 0 0; } }
@keyframes ipfishing-fog { from { opacity: .55; transform: translateX(-3%); } to { opacity: 1; transform: translateX(3%); } }
@keyframes ipfishing-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes ipfishing-flop { 0%,100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg) translateY(-3px); } }
@keyframes ipfishing-stamp { from { transform: scale(2.2) rotate(-12deg); opacity: 0; } to { transform: scale(1) rotate(-4deg); opacity: 1; } }
.ipfishing-card { animation: ipfishing-rise .45s cubic-bezier(.2,1.2,.4,1) both; }
.ipfishing-card.slam { animation: ipfishing-rise .45s cubic-bezier(.2,1.2,.4,1) both, ipfishing-shake .32s ease-out 1.05s both; }
.ipfishing-card-pic .ipfishing-fish.land { animation: ipfishing-land .7s cubic-bezier(.2,1.3,.4,1) both, ipfishing-flop 1.6s ease-in-out .7s infinite; }
.ipfishing-tw { position: absolute; width: 12px; height: 12px; z-index: 1; pointer-events: none; animation: ipfishing-tw 1.8s ease-in-out infinite; }
.ipfishing-tw::before, .ipfishing-tw::after { content: ""; position: absolute; left: 50%; top: 0; width: 2px; height: 100%; margin-left: -1px; border-radius: 1px; background: #fffbe0; box-shadow: 0 0 6px #ffe27a; }
.ipfishing-tw::after { transform: rotate(90deg); }
@keyframes ipfishing-tw { 0%,100% { transform: scale(.2) rotate(0); opacity: 0; } 50% { transform: scale(1) rotate(45deg); opacity: 1; } }
.ipfishing-seal { position: absolute; right: 12px; bottom: -24px; z-index: 2; width: 90px; height: 90px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; white-space: nowrap;
  font-family: ${MIN}; font-size: 14px; font-weight: 800; line-height: 1.25; letter-spacing: 0; color: #c8342a; background: rgba(247,243,234,.94);
  border: 3px double #c8342a; box-shadow: 0 0 0 2px rgba(247,243,234,.94), 0 6px 14px rgba(0,0,0,.3); transform: rotate(-12deg); animation: ipfishing-seal .38s cubic-bezier(.3,1.5,.5,1) 1s both; }
.ipfishing-seal small { display: block; font-size: 12px; font-weight: 700; letter-spacing: .1em; }
.ipfishing-seal--rec { color: #1d6474; border-color: #1d6474; }
.ipfishing-card-pic { overflow: visible; }
@keyframes ipfishing-rise { from { transform: translateY(40px) scale(.92); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes ipfishing-shake { 0% { transform: translate(0,0); } 30% { transform: translate(-3px,2px); } 60% { transform: translate(3px,-1px); } 100% { transform: none; } }
@keyframes ipfishing-land { from { transform: translateY(-120px) scale(1.6) rotate(-200deg); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes ipfishing-seal { from { transform: scale(3) rotate(-30deg); opacity: 0; } 70% { transform: scale(.9) rotate(-10deg); opacity: 1; } to { transform: scale(1) rotate(-12deg); opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .ipfishing-bg, .ipfishing-bob, .ipfishing-rip, .ipfishing-water, .ipfishing-fog, .ipfishing-card-pic .ipfishing-fish, .ipfishing-card, .ipfishing-card.slam, .ipfishing-seal, .ipfishing-stamp, .ipfishing-tw, .ipfishing-spot-ph::after, .ipfishing-res, .ipfishing-bang.on { animation: none !important; }
  .ipfishing-tw, .ipfishing-shade, .ipfishing-drop, .ipfishing-burst, .ipfishing-spark, .ipfishing-jump { display: none !important; }
  .ipfishing-bang.on { opacity: 1; transform: translate(-50%, -50%); }
}
`);

  // ── 釣りの画面 ──────────────────────────────────────────
  const FIGHT = { 1: { zone: [.27, .76], gain: .36, pull: .55, win: 720 }, 2: { zone: [.32, .72], gain: .26, pull: .75, win: 620 }, 3: { zone: [.37, .68], gain: .19, pull: .95, win: 540 } };
  let refreshSpotCard = null;

  const RM = () => { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
  const FX = 50, FY = 62;   // 浮きの位置（舞台の %）

  // 旅先の写真は夕食のテーブルや船を近くに写している。釣りでは同じ場所の水辺へ視点を移す。
  const POOLS={kirimina:0,quaybar:1,suijo_ichi:2,bangara:3,sena:4,shiranami:5,lumina:6,ryujin_falls:7};
  function waterView(sp){
    const i=POOLS[sp];
    if(!Number.isInteger(i))return '<div class="ipfishing-bg ipfishing-village" style="background-image:url(\''+esc(spotImg(sp))+'\')"></div>';
    const sheet=i<4?"pools_harbor":"pools_wild";
    return '<div class="ipfishing-frame"><div class="ipfishing-bg ipfishing-pool" style="background-image:url(images/konron/fishing/'+sheet+'.webp);background-position:'+(i%2?100:0)+'% '+(i%4>=2?100:0)+'%"></div></div>';
  }
  function openFishing(sp) {
    const s = spot(sp); if (!s) return;
    const sh = IslandPlay.sheet((typeof kmPlayTitle === "function") ? kmPlayTitle(ID, esc(s.name)) : esc(s.name), { dark: true, onClose: () => { alive = false; try { if (refreshSpotCard) refreshSpotCard(); } catch (e) {} } });
    let alive = true;
    const n0 = nowInfo();
    const foggy = n0.w === "霧ふかし" || n0.w === "晴れときどき霧";
    const reduce = RM();
    sh.body.classList.add("ipfishing-body");
    sh.body.innerHTML = `
      <div class="ipfishing-game">
        <div class="ipfishing-stage">
          ${waterView(sp)}
          <div class="ipfishing-tint ipfishing-tint--${esc(n0.k)}"></div>
          ${foggy ? '<div class="ipfishing-fog"></div>' : ""}
          <div class="ipfishing-water"></div>
          <div class="ipfishing-fx"></div>
          <svg class="ipfishing-line" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path class="ipfishing-ln" d="" stroke="rgba(255,255,255,.75)" stroke-width="1.1" fill="none" vector-effect="non-scaling-stroke"/>
            <path class="ipfishing-rod" d="" stroke="#2a1e12" stroke-width="7" stroke-linecap="round" fill="none" vector-effect="non-scaling-stroke"/>
            <path class="ipfishing-rod2" d="" stroke="#c9a46a" stroke-width="2" stroke-linecap="round" fill="none" vector-effect="non-scaling-stroke" opacity=".85"/>
          </svg>
          <div class="ipfishing-float" style="display:none"><span class="ipfishing-rip"></span><span class="ipfishing-rip"></span><span class="ipfishing-rip"></span><div class="ipfishing-bob"><i></i><b></b><u></u></div></div>
          <div class="ipfishing-bang">！</div>
          <div class="ipfishing-msg"></div>
        </div>
        <div class="ipfishing-panel"></div>
      </div>`;
    const game = sh.body.querySelector(".ipfishing-game");
    const stage = game.querySelector(".ipfishing-stage");
    const fxl = game.querySelector(".ipfishing-fx");
    const flo = game.querySelector(".ipfishing-float");
    const lnP = game.querySelector(".ipfishing-ln"), rodP = game.querySelector(".ipfishing-rod"), rod2P = game.querySelector(".ipfishing-rod2");
    const bang = game.querySelector(".ipfishing-bang");
    const msg = game.querySelector(".ipfishing-msg");
    const panel = game.querySelector(".ipfishing-panel");

    let phase = "ready", fish = null, timers = [], holding = false, castAt = 0, near = null;
    const later = (fn, ms) => { const t = setTimeout(() => { if (alive && game.isConnected) try { fn(); } catch (e) { console.warn(e); } }, ms); timers.push(t); };
    const clearT = () => { timers.forEach(clearTimeout); timers = []; };
    const setMsg = (a, b) => { msg.innerHTML = esc(a) + (b ? `<small>${esc(b)}</small>` : ""); };
    const info = () => `<div class="ipfishing-info"><span>${esc(spotShort(sp))}・${esc(n0.k)}・${WX(n0.w)}${esc(n0.w)}</span><span>今日あと ${castsLeft(sp)} 投</span></div>`;
    const floatState = c => { flo.className = "ipfishing-float" + (c ? " " + c : ""); };

    // ── 竿と糸（毎フレーム描く。しなり＝bend、張り＝tension、震え＝jitter）──
    const rig = { bend: 0, bendT: 0, line: false, tension: 0, jitter: 0, sag: .5 };
    function drawRig() {
      rig.bend += (rig.bendT - rig.bend) * (reduce ? 1 : .18);
      const b = rig.bend, bx = 106, by = 114;
      const tx = 80 + 9 * b, ty = 28 + 30 * b;
      const cx = 97 - 4 * b, cy = 68 - 10 * b;
      rodP.setAttribute("d", `M${bx} ${by} Q${cx} ${cy} ${tx.toFixed(2)} ${ty.toFixed(2)}`);
      rod2P.setAttribute("d", `M${bx - 1} ${by} Q${cx - 1} ${cy} ${(tx - .3).toFixed(2)} ${(ty + .3).toFixed(2)}`);
      if (!rig.line) { lnP.setAttribute("d", ""); return; }
      let fx = FX, fy = FY + (phase === "fight" ? 4 : 0);
      const j = reduce ? 0 : rig.jitter;
      const mx = (tx + fx) / 2 + (Math.random() - .5) * j * 3, my = (ty + fy) / 2 + rig.sag * 14 * (1 - rig.tension) + (Math.random() - .5) * j * 3;
      lnP.setAttribute("d", `M${tx.toFixed(2)} ${ty.toFixed(2)} Q${mx.toFixed(2)} ${my.toFixed(2)} ${fx} ${fy}`);
      const r = Math.round(255), g = Math.round(255 - 140 * Math.max(0, rig.tension - .6) * 2.5);
      lnP.setAttribute("stroke", `rgba(${r},${Math.max(110, g)},${Math.max(90, g)},.8)`);
    }
    const rigLoop = () => { if (!alive || !game.isConnected) return; try { drawRig(); } catch (e) {} requestAnimationFrame(rigLoop); };
    requestAnimationFrame(rigLoop);

    // ── 水しぶき・きらきら ──
    function splash(x, y, n, big) {
      if (reduce) return;
      const W = stage.clientWidth || 360;
      for (let i = 0; i < n; i++) {
        const d = document.createElement("i"); d.className = "ipfishing-drop";
        const ang = Math.PI * (.15 + .7 * Math.random());
        const sp_ = (big ? 70 : 34) * (.5 + Math.random());
        d.style.cssText = `left:${x}%;top:${y}%;--dx:${(Math.cos(ang) * sp_ * (Math.random() < .5 ? -1 : 1)).toFixed(0)}px;--dy:${(-Math.sin(ang) * sp_ * (big ? 1.5 : 1)).toFixed(0)}px;--t:${(.6 + Math.random() * .5).toFixed(2)}s`;
        fxl.appendChild(d); setTimeout(() => d.remove(), 1300);
      }
      const r = document.createElement("i"); r.className = "ipfishing-burst"; r.style.left = x + "%"; r.style.top = y + "%";
      if (!big) r.style.transform = "scale(.6)";
      fxl.appendChild(r); setTimeout(() => r.remove(), 800);
      void W;
    }
    function sparks(x, y, n, host) {
      if (reduce) return;
      for (let i = 0; i < n; i++) {
        const k = document.createElement("i"); k.className = "ipfishing-spark";
        const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 70;
        k.style.cssText = `left:${x}%;top:${y}%;--dx:${(Math.cos(a) * r).toFixed(0)}px;--dy:${(Math.sin(a) * r).toFixed(0)}px;animation-delay:${(Math.random() * .2).toFixed(2)}s`;
        (host || fxl).appendChild(k); setTimeout(() => k.remove(), 1300);
      }
    }
    // ── 待ち時間に横切る小さな魚影 ──
    const pool = spotFish(sp);
    function shade() {
      if (reduce || !pool.length) return;
      const f = pool[Math.floor(Math.random() * pool.length)];
      const W = stage.clientWidth || 360, w = 50 + Math.random() * 60, ltr = Math.random() < .5;
      const d = document.createElement("div"); d.className = "ipfishing-shade";
      d.innerHTML = fishSvg(f, true);
      d.style.cssText = `top:${(70 + Math.random() * 22).toFixed(1)}%;--w:${w.toFixed(0)}px;--fx:${ltr ? -1 : 1};--x0:${ltr ? -w - 10 : W + 10}px;--x1:${ltr ? W + 10 : -w - 10}px;--dur:${(6 + Math.random() * 5).toFixed(1)}s`;
      fxl.appendChild(d); d.addEventListener("animationend", () => d.remove());
    }
    function shadeLoop() { if (phase === "ready" || phase === "wait") shade(); later(shadeLoop, 2600 + Math.random() * 3200); }
    later(shadeLoop, 500);
    // 狙っている魚の影が、浮きへ寄ってくる
    function nearShade(f, ms) {
      if (reduce) return;
      const d = document.createElement("div"); d.className = "ipfishing-shade is-near";
      const fromL = Math.random() < .5, w = f.r >= 2 ? 120 : 90;
      d.innerHTML = fishSvg(f, true);
      d.style.cssText = `top:${FY + 4}%;--w:${w}px;--fx:${fromL ? -1 : 1};left:${fromL ? "4%" : "70%"};margin-left:${-w / 2}px;--dur:${(ms / 1000).toFixed(1)}s`;
      fxl.appendChild(d); near = d;
      requestAnimationFrame(() => requestAnimationFrame(() => { d.classList.add("on"); d.style.left = (FX + (fromL ? -14 : 14)) + "%"; }));
    }
    const dropNear = () => { if (near) { const n = near; n.classList.add("off"); setTimeout(() => n.remove(), 400); near = null; } };

    function ready() {
      clearT(); later(shadeLoop, 300); phase = "ready"; fish = null; dropNear();
      fxl.querySelectorAll(".ipfishing-jump").forEach(x => x.remove());
      flo.style.display = "none"; rig.line = false; rig.bendT = 0; rig.tension = 0; rig.jitter = 0; bang.classList.remove("on");
      const left = castsLeft(sp);
      if (left <= 0) {
        setMsg("今日はもう魚が警戒している", "水面が静かすぎる。また明日、来てみよう。");
        panel.innerHTML = info() + `<div class="ipfishing-row"><button class="ipfishing-btn ipfishing-btn--ghost" data-a="zk">${G("book")} 魚図鑑</button><button class="ipfishing-btn" data-a="close">閉じる</button></div>`;
      } else {
        setMsg("水面を眺めて、ひと息……", "浮きが沈んだら、水面か「合わせる」をタップ。");
        panel.innerHTML = info() + `<button class="ipfishing-btn" data-a="cast">${G("waves")} 糸をたらす</button>`;
      }
    }

    function cast() {
      if (castsLeft(sp) <= 0) { ready(); return; }
      const d = store(); d.casts.n[sp] = (d.casts.n[sp] || 0) + 1; IslandPlay.save();
      fish = rollFish(sp);
      phase = "wait"; castAt = Date.now();
      rig.bendT = .35; later(() => { rig.bendT = .05; }, 260);
      flo.style.display = ""; floatState("is-cast");
      later(() => { rig.line = true; rig.sag = .9; rig.tension = 0; }, 120);
      later(() => { splash(FX, FY, 6, false); rig.sag = .5; }, 430);
      setMsg("浮きを見つめて……", "まだ。沈むまで、待つ。");
      panel.innerHTML = info() + '<button class="ipfishing-btn ipfishing-hook" type="button">合わせる</button>';
      const hook=panel.querySelector(".ipfishing-hook");
      hook.focus({preventScroll:true});
      hook.onpointerdown=ev=>{ev.preventDefault();hookFish()};
      hook.onclick=ev=>{if(!ev.detail)hookFish()};
      later(() => floatState(""), 600);
      const wait = 2400 + Math.random() * 3800;
      later(() => nearShade(fish, Math.max(1200, wait - 900)), 700);
      const nib = Math.floor(Math.random() * 3);
      for (let i = 0; i < nib; i++) {
        const at = 900 + Math.random() * Math.max(200, wait - 1700);
        later(() => { if (phase !== "wait") return; floatState("is-nibble"); rig.bendT = .14; rig.jitter = .4; setMsg("……つついてる？", "まだ。本当に沈むまで。"); later(() => { if (phase === "wait") { floatState(""); rig.bendT = .05; rig.jitter = 0; } }, 340); }, at);
      }
      later(() => {
        if (phase !== "wait") return;
        phase = "bite"; floatState("is-sink"); bang.classList.add("on"); hook.classList.add("on"); setMsg("いまだっ！");
        rig.bendT = .45; rig.tension = .6; rig.jitter = 1; dropNear();
        splash(FX, FY, 10, false);
        later(() => { if (phase === "bite") miss("late"); }, FIGHT[fish.r].win);
      }, wait);
    }

    function miss(why) {
      clearT(); later(shadeLoop, 1200); phase = "miss"; holding = false; floatState("is-gone"); bang.classList.remove("on"); dropNear();
      rig.bendT = 0; rig.jitter = 0; rig.tension = 0;
      if (why === "break") { rig.bendT = -.08; later(() => { rig.bendT = 0; }, 200); rig.line = false; splash(FX, FY, 8, false); }
      else later(() => { rig.line = false; }, 300);
      const T = {
        early: ["早すぎた……！", "浮きが沈む前に引いてしまった。水面の影が、すっと散っていく。"],
        late: ["遅かった……", "浮きが戻ってきた。餌だけ、きれいに取られている。"],
        break: ["糸が切れた！", "引きが強すぎた。張りつめすぎないように、緩めることも大事。"],
        slack: ["外れちゃった……", "糸がたるんだすきに、針が外れた。巻くのを止めすぎたみたい。"],
        time: ["粘られた……", "魚は深みへ戻っていった。緑の帯に長くいるほど、早く寄ってくる。"]
      }[why] || ["逃げられた", ""];
      const big = fish && fish.r >= 2 && why !== "early" ? `<p style="color:#ffe27a">……今の影、ずいぶん${fish.r === 3 ? "不思議な光り方" : "大きかった"}。</p>` : "";
      showOverlay(`<div class="ipfishing-miss"><h3>${esc(T[0])}</h3><p>${esc(T[1])}</p>${big}${actions()}</div>`);
    }

    function actions(dark) {
      const left = castsLeft(sp);
      return `<div class="ipfishing-row" style="margin-top:6px">${left > 0 ? `<button class="ipfishing-btn" data-a="again">もう一投（あと${left}）</button>` : `<button class="ipfishing-btn" disabled>今日はもう魚が警戒している</button>`}</div>
        <div class="ipfishing-row"><button class="ipfishing-btn ipfishing-btn--ghost" data-a="zk"${dark ? ' style="color:#2a3a40;border-color:rgba(0,0,0,.2)"' : ""}>${G("book")} 魚図鑑</button><button class="ipfishing-btn ipfishing-btn--ghost" data-a="close"${dark ? ' style="color:#2a3a40;border-color:rgba(0,0,0,.2)"' : ""}>やめる</button></div>`;
    }
    function showOverlay(html) {
      const old = game.querySelector(".ipfishing-res"); if (old) old.remove();
      const ov = document.createElement("div"); ov.className = "ipfishing-res"; ov.innerHTML = html;
      ov.addEventListener("click", ev => { ev.stopPropagation(); const b = ev.target.closest("[data-a]"); if (b) act(b.getAttribute("data-a")); });
      ov.addEventListener("pointerdown", ev => ev.stopPropagation());
      game.appendChild(ov);
      panel.innerHTML = info();
      return ov;
    }

    function fight() {
      clearT(); phase = "fight"; bang.classList.remove("on"); floatState("is-fight");
      const P = FIGHT[fish.r];
      splash(FX, FY, 12, true);
      setMsg("かかった！", "押しているあいだ巻く。白い印を緑の帯の中に。");
      panel.innerHTML = `
        <div class="ipfishing-gauge"><div class="ipfishing-zone" style="left:${P.zone[0] * 100}%;width:${(P.zone[1] - P.zone[0]) * 100}%"></div><div class="ipfishing-mark"></div></div>
        <div class="ipfishing-gauge-lb"><span>ゆるい</span><span>糸の張り</span><span>切れる</span></div>
        <div class="ipfishing-prog"><i></i></div>
        <div class="ipfishing-time"><i></i></div>
        <button class="ipfishing-btn ipfishing-hold">押して巻く</button>`;
      const mark = panel.querySelector(".ipfishing-mark"), zone = panel.querySelector(".ipfishing-zone");
      const prog = panel.querySelector(".ipfishing-prog i"), tbar = panel.querySelector(".ipfishing-time i"), hold = panel.querySelector(".ipfishing-hold");
      const down = ev => { if (ev) ev.preventDefault(); holding = true; hold.classList.add("on"); };
      const up = () => { holding = false; hold.classList.remove("on"); };
      hold.focus({preventScroll:true});
      hold.onkeydown=e=>{if(e.key===" "||e.key==="Enter")down(e)};
      hold.onkeyup=e=>{if(e.key===" "||e.key==="Enter")up()};
      hold.onblur=up;
      hold.addEventListener("pointerdown", ev => { ev.stopPropagation(); down(ev); });
      window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
      let t = .5, pr = .12, pull = 0, pullT = .5, slack = 0, el = 0, last = performance.now(), splT = 0;
      const cleanup = () => { window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); holding = false; };
      const step = now => {
        if (!alive || !game.isConnected || phase !== "fight") { cleanup(); return; }
        const dt = Math.min(.05, (now - last) / 1000); last = now; el += dt;
        pullT -= dt; if (pullT <= 0) { pull = (Math.random() * 1.4 - .4) * P.pull; pullT = .35 + Math.random() * .7; }
        t += ((holding ? .85 : -.9) + pull) * dt;
        if (t >= 1) { cleanup(); miss("break"); return; }
        if (t <= 0) { t = 0; slack += dt; if (slack > 1.5) { cleanup(); miss("slack"); return; } } else slack = Math.max(0, slack - dt * .5);
        const inZ = t >= P.zone[0] && t <= P.zone[1];
        pr = inZ ? pr + P.gain * dt : Math.max(0, pr - .1 * dt);
        mark.style.left = (t * 100).toFixed(1) + "%"; zone.classList.toggle("in", inZ);
        prog.style.width = Math.min(100, pr * 100).toFixed(1) + "%"; tbar.style.width = Math.max(0, 100 - el * 10).toFixed(1) + "%";
        // 竿のしなりと糸の震えを、張りと引きに合わせる
        rig.bendT = .2 + t * .75 + Math.max(0, pull) * .15; rig.tension = t; rig.jitter = .3 + t * 1.4 + Math.abs(pull) * .5; rig.sag = .5;
        splT -= dt; if (splT <= 0) { splash(FX + (Math.random() - .5) * 6, FY + 2, 3 + Math.round(t * 4), false); splT = .45 + Math.random() * .5; }
        if (pr >= 1) { cleanup(); caught(); return; }
        if (el >= 10) { cleanup(); miss("time"); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    function caught() {
      clearT(); phase = "done"; floatState("is-gone");
      rig.bendT = .9; rig.tension = 1; rig.jitter = 0;
      const f = fish, size = rollSize(f), n = nowInfo(), d = store();
      const rec = d.fish[f.id];
      const first = !rec, record = !!rec && size > (rec.max || 0);
      if (!rec) d.fish[f.id] = { n: 1, max: Math.round(size * 10) / 10, first: { sp: sp, k: n.k, w: n.w, day: IslandPlay.dayKey() } };
      else { rec.n = (rec.n || 0) + 1; if (record) rec.max = Math.round(size * 10) / 10; }
      const comp = companionAt(sp);
      if (first) {
        try { if (typeof IslandPlay.kiko === "function") IslandPlay.kiko("fish", { fish: f.nm, spot: spotName(sp), size: cm(size), rare: f.r - 1, with: comp || null, src: spotImg(sp) }); } catch (e) {}
      }
      IslandPlay.save();   // 紀行の材料を積んでから保存（先に保存すると、閉じた時に材料が消えることがあった）
      // 跳ねる → 回る → カードへ
      const card = () => { if (alive && game.isConnected) { fxl.querySelectorAll(".ipfishing-jump").forEach(x => x.remove()); showCard(f, size, n, d, first, record, comp); } };
      if (reduce) { card(); return; }
      splash(FX, FY, 16, true);
      const j = document.createElement("div"); j.className = "ipfishing-jump";
      j.innerHTML = fishSvg(f, false);
      j.style.cssText = `left:${FX}%;top:${FY}%;--jy:${-Math.round((stage.clientHeight || 400) * .36)}px`;
      fxl.appendChild(j);
      later(() => { rig.line = false; rig.bendT = 0; sparks(FX, FY - 37, 12); }, 650);
      later(card, 1250);
    }

    function showCard(f, size, n, d, first, record, comp) {
      const before = caughtCount() - (first ? 1 : 0);
      const newTitle = first && title(before) !== title(before + 1) ? title(before + 1) : "";
      let says = `<div class="ipfishing-say"><b style="background:${colorOf("mimi")}">ミミ</b><span>${esc(fill(pick(MIMI_LINE[f.r]), f))}${record ? "　前より大きいですっ！" : ""}</span></div>`;
      if (comp === "poro") says += `<div class="ipfishing-say ipfishing-say--nar"><b style="background:${colorOf("poro")}">ポロ</b><span>${esc(fill(f.r === 3 ? PORO_RARE : pick(PORO_LINE), f))}</span></div>`;
      else if (comp && COMP_LINE[comp]) says += `<div class="ipfishing-say"><b style="background:${colorOf(comp)}">${esc(nameOf(comp))}</b><span>${esc(fill(f.r === 3 ? pick(COMP_LINE[comp][1]) : pick(COMP_LINE[comp][0]), f))}</span></div>`;
      const seal = first ? `<span class="ipfishing-seal"><span>図鑑に</span><span>載った！</span><small>No.${FISH.indexOf(f) + 1}</small></span>` : (record ? `<span class="ipfishing-seal ipfishing-seal--rec"><span>最大</span><span>記録！</span></span>` : "");
      const stampB = newTitle ? `<span class="ipfishing-stamp">称号「${esc(newTitle)}」</span>` : "";
      const tw = [[12, 22], [80, 16], [70, 64], [22, 70], [50, 12], [88, 46]].map((p, i) => `<i class="ipfishing-tw" style="left:${p[0]}%;top:${p[1]}%;animation-delay:${(i * .3).toFixed(1)}s"></i>`).join("");
      const ov = showOverlay(`
        <div class="ipfishing-card${seal ? " slam" : ""}">
          <div class="ipfishing-card-pic" style="background-image:url('${esc(spotImg(sp))}')">${tw}${fishSvg(f, false, "land")}${stampB}${seal}</div>
          <div class="ipfishing-card-in" style="padding-top:${seal ? 26 : 14}px">
            <div class="ipfishing-card-rare">${stars(f.r)}　${RARE_TX[f.r]}</div>
            <div class="ipfishing-card-nm">${esc(f.nm)}</div>
            <div class="ipfishing-card-sz">${cm(size)}<small>${first ? "はじめての一匹" : "これまでの最大 " + cm(d.fish[f.id].max) + "・" + d.fish[f.id].n + "匹目"}</small></div>
            <div class="ipfishing-card-d">${esc(f.d)}</div>
            ${says}
            <div class="ipfishing-card-meta">${esc(spotShort(sp))}・${esc(n.k)}・${esc(n.w)}　｜　図鑑 ${caughtCount()} / ${FISH.length} 種</div>
            ${actions(true)}
          </div>
        </div>`);
      if (f.r >= 2 && !reduce) { const pic = ov.querySelector(".ipfishing-card-pic"); if (pic) later(() => sparks(50, 50, f.r === 3 ? 16 : 8, pic), 500); }
    }

    function act(a) {
      if (a === "cast") cast();
      else if (a === "again") { const o = game.querySelector(".ipfishing-res"); if (o) o.remove(); ready(); if (castsLeft(sp) > 0) cast(); }
      else if (a === "zk") { alive = false; clearT(); openZukan(); }
      else if (a === "close") sh.close();
    }
    panel.addEventListener("click", ev => { const b = ev.target.closest("[data-a]"); if (b) act(b.getAttribute("data-a")); });
    function hookFish() {
      if(phase==="wait" && Date.now()-castAt>700)miss("early");
      else if(phase==="bite")fight();
    }
    stage.addEventListener("pointerdown", ev => {
      if(phase==="wait" || phase==="bite"){ev.preventDefault();hookFish();}
      else if (phase === "fight") { ev.preventDefault(); holding = true; const h = panel.querySelector(".ipfishing-hold"); if (h) h.classList.add("on"); }
    });
    ready();
  }

  // ── 図鑑 ────────────────────────────────────────────────
  function openZukan() {
    const d = store();
    d.hubSeen = 1; IslandPlay.save();
    const sh = IslandPlay.sheet((typeof kmPlayTitle === "function") ? kmPlayTitle(ID, "崑崙島の魚図鑑") : "崑崙島の魚図鑑", { onClose: () => { try { if (refreshSpotCard) refreshSpotCard(); } catch (e) {} } });
    const got = caughtCount(), tt = title(got);
    let h = `<div class="ipfishing-zk">
      <div class="ipfishing-zk-hero"><small>KONRON ISLAND FISH BOOK</small><h2>${esc(tt)}</h2>
        <p>釣った魚 <b>${got}</b> / ${FISH.length} 種</p><div class="ipfishing-zk-bar"><i style="width:${(got / FISH.length * 100).toFixed(1)}%"></i></div></div>
      <div><div class="ipfishing-zk-h">水辺の達成札<small>タップでその水辺へ</small></div><div class="ipfishing-plates">`;
    SPOTS.forEach(sp => {
      if (!spot(sp)) return;
      const all = spotFish(sp).length, c = spotCaught(sp), op = spotOpen(sp);
      h += `<button class="ipfishing-plate${op ? "" : " lock"}" data-jump="${sp}" style="background-image:url('${esc(spotImg(sp))}')">${c >= all ? "<em>制覇</em>" : ""}<span><b>${esc(spotShort(sp))}</b><small>${op ? c + " / " + all + " 種" : "まだ行けない"}</small></span></button>`;
    });
    h += `</div></div>`;
    SPOTS.forEach(sp => {
      if (!spot(sp)) return;
      const fs = spotFish(sp), c = spotCaught(sp), op = spotOpen(sp);
      h += `<section class="ipfishing-sec" id="ipfishing-sec-${sp}">
        <div class="ipfishing-sec-ban" style="background-image:url('${esc(spotImg(sp))}')"><span><b>${esc(spotShort(sp))}</b><small>${c} / ${fs.length} 種${op ? "　今日あと " + castsLeft(sp) + " 投" : "　まだ行けない水辺"}</small></span></div>
        ${op && window.IslandWays ? '<button type="button" class="ipfishing-btn ipfishing-visit" data-water="'+sp+'"'+(castsLeft(sp)?"":" disabled")+'>'+(castsLeft(sp)?esc(spotShort(sp))+"で釣る　›":"今日は５投済み　また明日")+"</button>" : ""}
        <div class="ipfishing-grid">`;
      fs.forEach(f => {
        const r = d.fish[f.id];
        if (r) {
          const fi = r.first || {};
          h += `<div class="ipfishing-ent">${fishSvg(f, false)}<b>${esc(f.nm)}</b><span class="r">${stars(f.r)} ${RARE_TX[f.r]}</span><span class="m">最大 ${cm(r.max || 0)}・${r.n || 1}匹</span><p>${esc(f.d)}</p><span class="f">はじめて：${esc(spotShort(fi.sp || f.sp))}・${esc(fi.k || "")}・${esc(fi.w || "")}</span></div>`;
        } else {
          h += `<div class="ipfishing-ent ipfishing-ent--no">${fishSvg(f, true)}<b>？？？</b><span class="r">${stars(f.r)} ${RARE_TX[f.r]}</span><p>${esc(hintText(f))}</p></div>`;
        }
      });
      h += `</div></section>`;
    });
    h += `<div class="ipfishing-spot-note" style="text-align:center">島の奥の湖では、釣り糸をたらさない。<br>記録は図鑑と称号だけ。コインやレースには関わりません。</div></div>`;
    sh.body.innerHTML = h;
    sh.body.addEventListener("click", ev => {
      const to=ev.target.closest("[data-water]");
      if(to && !to.disabled && spotOpen(to.dataset.water) && castsLeft(to.dataset.water)>0){
        sh.close();IslandWays.openPlace(ID,{id:to.dataset.water});return;
      }
      const b = ev.target.closest("[data-jump]"); if (!b) return;
      const sec = sh.body.querySelector("#ipfishing-sec-" + b.getAttribute("data-jump"));
      if (sec) try { sec.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { sec.scrollIntoView(); }
    });
  }

  // ── スポットの部品 ───────────────────────────────────────
  function spotCard(sp, s) {
    const b = document.createElement("button");
    b.className = "ipfishing-spot";
    const paint = () => {
      const left = castsLeft(sp), all = spotFish(sp).length, c = spotCaught(sp);
      b.classList.toggle("ipfishing-spot--rest", left <= 0);
      const lim = left > 0 && hasLimitedNow(sp) ? `<em>水面に、いまだけの気配がある……</em>` : "";
      b.innerHTML = `<span class="ipfishing-spot-ph" style="background-image:url('${esc(s.photo || s.gourmet || "")}')"></span>
        <span class="ipfishing-spot-tx"><b>${G("fish")} 釣り糸をたらす</b><small>この水辺の魚 ${c} / ${all} 種・${left > 0 ? "今日あと " + left + " 投" : "今日はもう魚が警戒している"}</small>${lim}</span>`;
    };
    paint();
    b.onclick = () => {
      if (castsLeft(sp) <= 0) { IslandPlay.toast("今日はもう魚が警戒している……"); return; }
      refreshSpotCard = () => { if (b.isConnected) paint(); };
      openFishing(sp);
    };
    return b;
  }

  IslandPlay.register({
    id: ID, order: 50,
    places: () => SPOTS.filter(spotOpen).map(id=>{
      const left=castsLeft(id);
      return {id,title:"今日あと"+left+"投　"+spotCaught(id)+" / "+spotFish(id).length+"種",reason:left?"":"今日は５投済み　また明日"};
    }),
    hub: () => {
      const d = store();
      return { ic: "🐟", title: "魚図鑑", sub: caughtCount() + " / " + FISH.length + " 種", badge: d.hubSeen ? null : "NEW", open: openZukan };
    },
    spot: (spotId, s) => {
      if (NO_FISH[spotId]) {
        const n = document.createElement("div"); n.className = "ipfishing-spot-note"; n.innerHTML = G("fish") + " " + esc(NO_FISH[spotId]); return n;
      }
      if (SPOTS.indexOf(spotId) < 0 || !s) return null;
      return spotCard(spotId, s);
    }
  });
})();
