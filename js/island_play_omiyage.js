// =========================================================================
// island_play_omiyage.js — 島あそび「旅のおみやげ棚」（表示専用メタ・レースの数値に一切触れない）
// =========================================================================
// 島の店や名所に「おみやげ」が置いてある。その場所に来た日に、置いてある品から1つ選んで持ち帰れる
//   （1スポット1日1つ・同じ品は1回だけ・コインは使わない＝通貨を増やさない／減らさない）。
//   一緒にいる人がいれば、選んだ品にその人が一言。持ち帰った品は「おみやげ棚」にエリアごとの段で並ぶ。
// 保存：IslandPlay.data("omiyage") = { got:{itemId:{d,k,wx,w,line,mimi}}, picked:{spotId:dayKey},
//         came:{spotId:dayKey}, fresh:{itemId:1}, opened:1 }
// ★隠しスポット（_kmHiddenQuiet が false）の品は、見つけるまで名前も数も出さない（総数にも数えない）。
// =========================================================================
(function () {
  "use strict";
  if (typeof IslandPlay === "undefined") return;
  const ID = "omiyage";

  // ── おみやげ台帳（spot＝置いてある場所・ic・name・note＝その土地の具体物に結びつけたひとこと）──
  const OMI_ITEMS = [
    // 港町・市街
    { id: "himono",      spot: "kirimina",   ic: "🐟", name: "干物の小袋",           note: "波止場の軒に吊られていたホシウオの干物を、ひと握りぶん紙袋に。袋の口から、ほんのり潮のにおいがする。" },
    { id: "chochin_shi", spot: "kirimina",   ic: "🏮", name: "提灯の和紙の切れ端",   note: "張り替えで外された港の提灯の和紙。灯りに透かすと、ろうそくの煤で描かれた波の模様が浮かぶ。" },
    { id: "soda_bin",    spot: "market",     ic: "🫙", name: "ミストラソーダの空き瓶", note: "屋台で飲み干した青い瓶。湯気の向こうで栓を抜いた音まで、いっしょに閉じこめてある。" },
    { id: "mall_bag",    spot: "mall",       ic: "🛍️", name: "椰子柄の土産袋",       note: "熱帯の吹き抜けで配っていた、椰子の葉が刷られた紙袋。中が空でも、持つだけで旅人の顔になる。" },
    { id: "matchbox",    spot: "kissaten",   ic: "🔥", name: "喫茶みすとのマッチ箱", note: "レジ横のかごにあった小さなマッチ箱。海の見える窓とクリームソーダの絵が、少し色あせて刷ってある。" },
    { id: "neko_ishi",   spot: "neko_tsuji", ic: "🪨", name: "石畳の丸い小石",       note: "猫たちが日なたぼっこしていた塀の下で拾った、すべすべの小石。夕陽の熱が、まだ少し残っている。" },
    // ルミナ瀑布
    { id: "taki_mizu",   spot: "lumina",     ic: "💧", name: "滝の水の小瓶",         note: "飛沫の届くところで汲んだルミナ瀑布の水。振ると、谷の水音を思い出す。" },
    { id: "shida",       spot: "lumina",     ic: "🌿", name: "シダの葉の押し葉",     note: "滝の飛沫でいつも濡れていた、密林のシダを一枚。乾かしても、緑がまだ濃い。" },
    { id: "hoshi_kinoko",spot: "lodge",      ic: "🍄", name: "干しきのこの束",       note: "山小屋の軒で干していたきのこを、麻ひもでひと束。雨の日に戻すと、谷の香りがする。" },
    { id: "ryuto_taku",  spot: "ryujin_falls",ic: "📜", name: "竜の横顔の拓本",      note: "竜の顔に見える大岩の、目のあたりを紙に写したもの。墨がにじんで、まばたきしたように見える。" },
    { id: "inawara",     spot: "tanada",     ic: "🌾", name: "稲わらの小さなお守り", note: "田の神の小さな祠のそばで、棚田の稲わらを編んだもの。上の田から下の田へ、水が回るようにと結んである。" },
    // 聖龍レース場
    { id: "zaseki_fuda", spot: "racecourse", ic: "🎫", name: "観戦席の座席札",       note: "火山を背にした観戦席の、外れかけていた木の番号札。裏に、誰かが小さく推し竜の名前を彫っている。" },
    { id: "bango_fuda",  spot: "tanryu",     ic: "🔢", name: "はじめての番号札",     note: "初心者掲示板の横で配っていた、紙の番号札。はじめて一着を選んだ日の手ざわりがする。" },
    { id: "ko_bata",     spot: "oshigoods",  ic: "🚩", name: "推し竜の小旗",         note: "売り場の入口で振られていた、手のひらほどの小旗。風を受けると、ぱたぱたと応援の音がする。" },
    { id: "kazari_chochin",spot: "ennichi",  ic: "🎐", name: "縁日の吊り飾り",       note: "宙に浮かぶ祭り提灯の下に揺れていた、小さな紙の吊り飾り。火山の風で、ずっとくるくる回っていた。" },
    { id: "ko_ema",      spot: "amazake_chaya",ic: "🎴", name: "必勝の小絵馬",        note: "番傘の下、三色だんごの炭火の横に掛かっていた小さな絵馬。裏はまだ白い。何を書くかは、あとで決める。" },
    { id: "kokkpa",      spot: "yokukatown", ic: "🪵", name: "櫓の木っ端",           note: "建設中の櫓から落ちた、削りたての木の切れ端。新しい街のにおいがする。" },
    // 竜舎林・ダコン湖
    { id: "konomi",      spot: "ryusha",     ic: "🌰", name: "竜舎林の木の実",       note: "竜たちの棲む森の、苔の上に落ちていた硬い木の実。転がすと、からからと中で種が鳴る。" },
    { id: "uroko_ichimai",spot: "ryu_mizunomi",ic: "🐉", name: "流れ着いた小さな鱗", note: "向こう岸の竜が首を下げたあと、湧き水に乗ってこちら岸へ流れてきた一枚。光にかざすと、淵と同じ色をしている。" },
    { id: "yakuso_taba", spot: "yakuso_sato",ic: "🌱", name: "干した薬草のひと束",   note: "朝いちばんに笊で干していた薬草を、ひと束だけ分けてもらった。竜の脚に貼る葉と同じもの。" },
    { id: "nioi_bukuro",spot: "yakuso_sato", ic: "👝", name: "薬草の匂い袋",         note: "板の間の端で縫われていた、小さな布の袋。枕元に置くと、森の里の眠気がうつる。" },
    // ウロコトロ温泉郷
    { id: "yunohana",    spot: "uroko",      ic: "♨️", name: "湯の花の包み",         note: "湖畔の露天のふちに咲いた白い湯の花を、和紙でひと包み。開けると、ゆで卵みたいな湯のにおいがする。" },
    { id: "ehagaki",     spot: "uroko",      ic: "🖼️", name: "温泉街の灯りの絵はがき", note: "湯けむりの向こうに温泉街の灯りが並ぶ絵。宛名を書く欄が、まだ空いている。" },
    { id: "takenokawa",  spot: "jigoku_mushi",ic: "🎋", name: "蒸し場の竹皮",         note: "噴気孔のせいろで蒸した卵を包んでいた竹の皮。乾いても、ほんのり湯気のにおいが残っている。" },
    { id: "tenugui",     spot: "ashiyu_dori",ic: "🧣", name: "足湯の手ぬぐい",       note: "縁台のそばで売っていた、湯の流れる石畳が染められた手ぬぐい。足を拭いたあと、となりの人と笑った。" },
    { id: "yufuda",      spot: "hoshizora",  ic: "⭐", name: "星の焼き印の湯札",     note: "灯りを落とした崖の外湯で、入るときに渡される木の札。星の形の焼き印が押してある。" },
    // キビシス崖線
    { id: "kazami_kusa", spot: "kibishis",   ic: "🌼", name: "風見草の押し花",       note: "風の展望台のふちで、海風に負けずに咲いていた小さな黄色い花。押しても、まだ風のほうを向いている。" },
    { id: "fukinagashi", spot: "kazami_yagura",ic: "🎏", name: "風見の吹き流しの切れ端", note: "赤い櫓のてっぺんで、東風にちぎられた吹き流しの端。赤い布が、いまも上へなびこうとする。" },
    { id: "nawa",        spot: "tsubasa_dana",ic: "🪢", name: "見物道の古い縄",       note: "岩棚の見物の小道で張り替えた、古い縄の切れ端。翼の竜の風で、白くけば立っている。" },
    { id: "seizu",       spot: "hoshimi",    ic: "🗺️", name: "星見の星図の写し",     note: "崖上のデッキに置いてあった星図を、一枚写させてもらった。ところどころに、精霊光の描き込みがある。" },
    { id: "hikari_suna", spot: "hoshikuzu",  ic: "✨", name: "光る砂の小瓶",         note: "丘の上でひとすくいした、ほのかに光る砂。暗いところで振ると、足跡みたいな光の筋がのこる。" },
    // 南岸ビーチ
    { id: "kaigara",     spot: "sena",       ic: "🐚", name: "セナ浜の白い貝殻",     note: "ラグーンの波打ちぎわで拾った、白砂と同じ色の巻き貝。耳に当てると、ちゃんと海の音がする。" },
    { id: "karuishi",    spot: "bangara",    ic: "🌋", name: "溶岩の軽石",           note: "黒い溶岩の遊歩道で拾った、穴だらけの軽い石。水に浮かべると、ぷかりと浮く。" },
    { id: "sea_glass",   spot: "shiranami",  ic: "🔹", name: "鳥居浜のシーグラス",   note: "朱の鳥居の下の潮だまりで見つけた、波にもまれて丸くなった青いガラス。浅瀬と同じ色。" },
    { id: "aoi_ishi",    spot: "tsukikage",  ic: "💠", name: "月影の洞の青い石",     note: "引き潮の水鏡のそばに落ちていた、ほんのり青く光る小石。月の柱の下で見つけた。" },
    { id: "ganen_tsubo", spot: "tsubo_roji", ic: "🧂", name: "島の岩塩の小壺",       note: "背丈ほどの大壺で寝かせた岩塩を、手のひらの素焼きの壺に分けてもらった。赤土のにおいがする。" },
    { id: "hoshi_mango", spot: "mango",      ic: "🥭", name: "ファイヤマンゴーの干し果実", note: "火山土の果樹園で干していた真っ赤な果実。噛むと、燃えるように甘い。" },
    // ホシウオ村
    { id: "itomaki",     spot: "hoshiuo",    ic: "🧵", name: "網の繕い糸の糸巻き",   note: "入江の小屋で漁師が網を繕っていた糸を、ひと巻き。潮で少し固くなっている。" },
    { id: "irofu",       spot: "suijo_ichi", ic: "🎀", name: "日除けの色布の端切れ", note: "水上市の舟の日除けから切り落とした、鮮やかな色布の端。入江の青い水路によく映える。" },
    { id: "kaiso",       spot: "suijo_ichi", ic: "🌊", name: "量り売りの干し海藻",   note: "舟べりの秤で量ってもらった、ひと包みの干し海藻。風が出る前に、急いで包んでくれた。" },
    { id: "cork",        spot: "quaybar",    ic: "🍾", name: "樽テーブルのコルク栓", note: "夕暮れの船着き場で開けた瓶の栓。常連が「持ってきな」と、逆光のなかで放ってくれた。" },
    { id: "ukidama",     spot: "ryoshimeshi",ic: "🫧", name: "漁網の浮き玉",         note: "大鍋の食堂の壁に吊るしてあった、小さなガラスの浮き玉。漁師が「古いやつだ」と外してくれた。" }
  ];
  const OMI_AREA_SHORT = { city: "港町", falls: "瀑布", race: "レース場", sanctum: "竜舎林", onsen: "温泉郷", cliff: "崖線", beach: "南岸", fishing: "ホシウオ村" };

  // 同行者の一言（{n}＝品の名前）。ポロは話さない＝地の文。
  const OMI_WITH = {
    sake: ["{n}か。いい物を選んだな。なくすなよ", "土産を選ぶ目は、竜を選ぶ目と同じだ。迷わなかったなら、それでいい", "持って帰れ。この島に来た証になる"],
    mizu: ["あはん、{n}ね。値札のない物ほど、あとで効いてくるのよ", "{n}を選ぶなんて、目が肥えてきたじゃない。あたくしも嬉しいわ", "旅の値打ちは、持ち帰った物で決まるの。悪くない選択だわ"],
    sumika: ["ミミ様、{n}でございますね。お帰りまで、わたくしが大切にお預かりいたします", "よいお品をお選びになりました。棚に、思い出がひとつ増えますね", "{n}……ミミ様らしい、やさしいお見立てでございます"],
    makura: ["{n}じゃん！　それ絶対映えるって。あとで棚に並べたとこ撮らせて", "あたしもそれ気になってた！　先越されたー", "いいじゃんいいじゃん、旅のおみやげって感じ！"],
    celestia: ["{n}にしたんだ。いいね、それ選ぶ人ってけっこう通だよ", "わかる、それ持って帰りたくなるよね。棚に並べたら見せてよ", "旅の終わりに眺めるとさ、その日のこと全部思い出せるんだよね"],
    poro: ["ポロが{n}に鼻先を寄せて、くんくんとにおいをかいでいる", "ポロがしっぽを大きく振った。{n}が気に入ったみたいだ", "ポロは{n}をのぞきこんで、満足そうに喉を鳴らした"]
  };
  const OMI_MIMI = ["大事に持って帰りますっ！", "わあ……ずっと見ていたくなります", "かばんの、いちばんいいところに入れておきます！", "これを見たら、今日のこと思い出せますね", "えへへ、旅の宝物がひとつ増えました"];

  // ── 道具 ──
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const D = () => { const d = IslandPlay.data(ID); if (!d.got || typeof d.got !== "object") d.got = {}; if (!d.picked || typeof d.picked !== "object") d.picked = {}; if (!d.came || typeof d.came !== "object") d.came = {}; if (!d.fresh || typeof d.fresh !== "object") d.fresh = {}; return d; };
  const spotOf = (id) => (typeof KONRON_SPOTS !== "undefined" && KONRON_SPOTS[id]) || null;
  // 記号は gi() の線アイコン（品そのものは絵を優先）
  const G = n => (typeof gi === "function" && n) ? gi(n) : "";
  const areaG = a => (typeof kmAreaGi === "function") ? kmAreaGi(a) : (a ? (a.ic || "") : "");
  const areaOf = (spotId) => { try { return KONRON_AREAS.find(a => a.spots.indexOf(spotId) >= 0) || null; } catch (e) { return null; } };
  const hiddenOk = (spotId) => { try { return typeof _kmHiddenQuiet !== "function" || _kmHiddenQuiet(spotId); } catch (e) { return false; } };
  // 見せてよい品（台帳にあるスポット・隠しは見つけたものだけ）
  const visibleItems = () => OMI_ITEMS.filter(it => spotOf(it.spot) && hiddenOk(it.spot));
  const itemsAt = (spotId) => OMI_ITEMS.filter(it => it.spot === spotId);
  const NAME = (k) => (typeof KM_TOUR_NAME !== "undefined" && KM_TOUR_NAME[k]) || k;
  const COLOR = (k) => (typeof KM_TOUR_COLOR !== "undefined" && KM_TOUR_COLOR[k]) || "#8a6a4a";
  const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
  const dayText = (dk) => { if (!dk) return "—"; const y = Math.floor(dk / 10000), m = Math.floor(dk / 100) % 100, dd = dk % 100; return y + "年" + m + "月" + dd + "日"; };
  const photoOf = (s, area) => (s && (s.photo || s.gourmet)) || (area ? "images/konron/area_" + area.id + ".webp" : "");
  const metNow = (k) => { try { if (k === "poro") return typeof poroFound === "function" && !!poroFound(); return typeof advisorMet === "function" && advisorMet(k); } catch (e) { return false; } };
  // 品の絵（images/konron/omiyage/<id>.webp）。読めなければ絵文字に戻す（失敗は覚えておき、次から絵文字で出す）
  const RM = () => { try { return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
  const MISS = new Set();
  const itemImg = (id) => "images/konron/omiyage/" + id + ".webp";
  // 絵がまだ1枚も無い間に 404 を量産しないよう、最初に1枚だけ確かめる（ART: null=未確認 / true=ある / false=無い）
  let ART = null, probing = false;
  const emoHtml = (it) => `<span class="ipomiyage-ob is-emo" data-it="${it.id}"><b class="ipomiyage-emo">${it.ic}</b></span>`;
  const obHtml = (it) => (ART !== true || MISS.has(it.id)) ? emoHtml(it)
    : `<span class="ipomiyage-ob"><img class="ipomiyage-img" src="${itemImg(it.id)}" alt="" data-it="${it.id}" decoding="async"><b class="ipomiyage-emo">${it.ic}</b></span>`;
  function wireOne(im) {
    const fail = () => { MISS.add(im.getAttribute("data-it")); const p = im.parentNode; if (p) p.classList.add("is-emo"); im.remove(); };
    if (im.complete && !im.naturalWidth && im.getAttribute("src")) { fail(); return; }
    im.addEventListener("error", fail, { once: true });
  }
  function upgrade() {
    document.querySelectorAll(".ipomiyage-ob.is-emo[data-it]").forEach(sp => {
      const id = sp.getAttribute("data-it"); if (MISS.has(id)) return;
      const im = document.createElement("img"); im.className = "ipomiyage-img"; im.alt = ""; im.setAttribute("data-it", id); im.decoding = "async";
      im.addEventListener("load", () => sp.classList.remove("is-emo"), { once: true });
      im.addEventListener("error", () => { MISS.add(id); im.remove(); }, { once: true });
      im.src = itemImg(id); sp.insertBefore(im, sp.firstChild);
    });
  }
  function probe() {
    if (ART !== null || probing) return; probing = true;
    try {
      const first = OMI_ITEMS[0], im = new Image();
      im.onload = () => { ART = true; probing = false; upgrade(); };
      im.onerror = () => { ART = false; probing = false; MISS.add(first.id); };
      im.src = itemImg(first.id);
    } catch (e) { ART = false; }
  }
  function wireImgs(root) {
    try { probe(); root.querySelectorAll("img.ipomiyage-img").forEach(wireOne); } catch (e) {}
  }
  const canPickHere = (spotId) => {
    try {
      const d = D(), today = IslandPlay.dayKey();
      return IslandPlay.here() === spotId || d.came[spotId] === today;
    } catch (e) { return false; }
  };

  IslandPlay.style(ID, `
.ipomiyage-btn { display:flex; align-items:center; gap:10px; width:100%; padding:10px 12px; border-radius:14px; cursor:pointer; text-align:left; font:inherit; color:#3a2a1c;
  border:1px solid rgba(120,80,40,.28); background:linear-gradient(180deg,#fbf3e2,#f1e2c4); box-shadow:0 2px 0 rgba(120,80,40,.18), inset 0 1px 0 rgba(255,255,255,.7); }
.ipomiyage-btn:active { transform:translateY(1px); box-shadow:0 1px 0 rgba(120,80,40,.18); }
.ipomiyage-btn-ic { flex:none; width:38px; height:38px; border-radius:10px; display:grid; place-items:center; font-size:21px;
  background:repeating-linear-gradient(90deg,#8a5a32 0 3px,#93623a 3px 7px); box-shadow:inset 0 -3px 0 rgba(0,0,0,.25), 0 1px 2px rgba(0,0,0,.2); }
.ipomiyage-btn-tx { flex:1; min-width:0; display:flex; flex-direction:column; gap:1px; }
.ipomiyage-btn-tx b { font-size:14px; font-weight:800; }
.ipomiyage-btn-tx small { font-size:12px; opacity:.72; line-height:1.4; }
.ipomiyage-btn-go { flex:none; font-size:18px; opacity:.5; }
.ipomiyage-btn.is-done { background:linear-gradient(180deg,#f3efe6,#e8e1d2); color:#6a5a48; }
.ipomiyage-btn.is-done .ipomiyage-btn-ic { filter:saturate(.4); }

/* 選ぶシート（下からの小さなシート） */
.ipomiyage-pick { position:fixed; inset:0; z-index:9200; display:flex; flex-direction:column; justify-content:flex-end; background:rgba(14,26,32,.55); animation:ipomiyage-fade .18s ease-out; }
@keyframes ipomiyage-fade { from { opacity:0; } to { opacity:1; } }
@keyframes ipomiyage-up { from { transform:translateY(24px); opacity:.4; } to { transform:none; opacity:1; } }
.ipomiyage-panel { position:relative; max-height:88%; overflow:auto; background:#f7f3ea; color:#2a3a40; border-radius:20px 20px 0 0; box-shadow:0 -10px 30px rgba(0,0,0,.3); animation:ipomiyage-up .22s ease-out; }
.ipomiyage-hero { position:relative; height:118px; background:#2a3a40 center/cover no-repeat; border-radius:20px 20px 0 0; }
.ipomiyage-hero::after { content:""; position:absolute; inset:0; border-radius:inherit; background:linear-gradient(180deg,rgba(14,26,32,.05) 30%,rgba(14,26,32,.78)); }
.ipomiyage-hero-tx { position:absolute; left:16px; right:60px; bottom:10px; z-index:1; color:#fff; }
.ipomiyage-hero-tx small { display:block; font-size:12px; letter-spacing:.12em; opacity:.85; }
.ipomiyage-hero-tx b { display:block; font-family:"Yu Mincho","YuMincho","Hiragino Mincho ProN","Hiragino Mincho Pro","MS PMincho",serif; font-size:20px; font-weight:700; text-shadow:0 1px 6px rgba(0,0,0,.5); }
.ipomiyage-x { position:absolute; top:10px; right:10px; z-index:2; width:34px; height:34px; border-radius:99px; border:0; background:rgba(14,26,32,.55); color:#fff; font-size:15px; cursor:pointer; }
.ipomiyage-lead { margin:12px 16px 4px; font-size:13px; line-height:1.6; color:#5a4a3a; }
.ipomiyage-list { display:flex; flex-direction:column; gap:8px; padding:6px 14px 4px; }
.ipomiyage-cand { display:flex; align-items:center; gap:12px; padding:10px 12px; border-radius:14px; border:1.5px solid rgba(120,80,40,.18); background:#fffdf7; text-align:left; font:inherit; color:inherit; cursor:pointer; transition:border-color .15s, box-shadow .15s; }
.ipomiyage-cand.is-sel { border-color:#b0702e; box-shadow:0 0 0 3px rgba(176,112,46,.18); background:#fff8ea; }
.ipomiyage-cand[disabled] { cursor:default; opacity:.55; }
.ipomiyage-cand-ob { flex:none; width:54px; height:54px; border-radius:12px; display:grid; place-items:center; font-size:30px; position:relative;
  background:radial-gradient(ellipse at 50% 120%,rgba(90,50,20,.25),transparent 60%), linear-gradient(180deg,#f5e8cf,#e7d3ae); box-shadow:inset 0 0 0 1px rgba(120,80,40,.15); }
.ipomiyage-cand-tx { flex:1; min-width:0; }
.ipomiyage-cand-tx b { display:block; font-size:14px; }
.ipomiyage-cand-tx small { display:block; font-size:12px; line-height:1.5; color:#6a5a48; margin-top:2px; }
.ipomiyage-cand-tag { flex:none; font-size:12px; padding:2px 8px; border-radius:99px; background:#e6dccb; color:#6a5a48; }
.ipomiyage-foot { position:sticky; bottom:0; padding:10px 14px 14px; background:linear-gradient(180deg,rgba(247,243,234,0),#f7f3ea 30%); display:flex; gap:8px; }
.ipomiyage-ok { flex:1; padding:12px; border-radius:14px; border:0; font:inherit; font-size:15px; font-weight:800; color:#fff; cursor:pointer;
  background:linear-gradient(180deg,#c07a34,#9a5a22); box-shadow:0 3px 0 #6e3e14; }
.ipomiyage-ok[disabled] { background:#c9bfae; box-shadow:0 3px 0 #a99f8e; cursor:default; }
.ipomiyage-sub { padding:12px 14px; border-radius:14px; border:1px solid rgba(120,80,40,.3); background:transparent; font:inherit; font-size:14px; color:#5a4a3a; cursor:pointer; }

/* 持ち帰った瞬間 */
.ipomiyage-got { padding:18px 16px 6px; text-align:center; }
.ipomiyage-got-k { font-size:12px; letter-spacing:.2em; color:#9a6a3a; }
.ipomiyage-got-ob { width:96px; height:96px; margin:10px auto 6px; border-radius:50%; display:grid; place-items:center; font-size:52px;
  background:radial-gradient(circle at 50% 40%,#fff8e6,#f0dcb4 70%); box-shadow:0 0 0 6px rgba(240,220,180,.35), 0 8px 18px rgba(120,80,40,.25); animation:ipomiyage-pop .45s cubic-bezier(.2,1.6,.4,1); }
@keyframes ipomiyage-pop { from { transform:scale(.4); opacity:0; } to { transform:none; opacity:1; } }
.ipomiyage-got-n { font-family:"Yu Mincho","YuMincho","Hiragino Mincho ProN","Hiragino Mincho Pro","MS PMincho",serif; font-size:20px; font-weight:700; color:#2a3a40; }
.ipomiyage-got-note { margin:8px 4px 0; font-size:13px; line-height:1.7; color:#5a4a3a; text-align:left; }
.ipomiyage-say { display:flex; gap:10px; align-items:flex-start; margin:10px 14px 0; text-align:left; }
.ipomiyage-say-who { flex:none; min-width:52px; padding:3px 8px; border-radius:99px; font-size:12px; font-weight:800; color:#fff; text-align:center; }
.ipomiyage-say-tx { flex:1; position:relative; padding:9px 12px; border-radius:4px 14px 14px 14px; background:#fff; box-shadow:0 1px 3px rgba(0,0,0,.08); font-size:13px; line-height:1.6; }
.ipomiyage-say.is-narr .ipomiyage-say-tx { background:transparent; box-shadow:none; padding:4px 2px; color:#6a5a48; font-style:italic; }

/* おみやげ棚 */
.ipomiyage-shelfwrap { margin:-14px; padding:16px 14px 26px; min-height:100%; background:radial-gradient(ellipse at 50% 0%,#fffaf0,#f7f3ea 60%); }
.ipomiyage-mast { display:flex; align-items:flex-end; gap:10px; margin-bottom:10px; }
.ipomiyage-mast-tx { flex:1; min-width:0; }
.ipomiyage-mast-tx small { display:block; font-size:12px; letter-spacing:.24em; color:#9a6a3a; }
.ipomiyage-mast-tx h2 { margin:2px 0 0; font-family:"Yu Mincho","YuMincho","Hiragino Mincho ProN","Hiragino Mincho Pro","MS PMincho",serif; font-size:24px; font-weight:700; color:#2a3a40; letter-spacing:.04em; }
.ipomiyage-mast-n { flex:none; text-align:right; font-size:12px; color:#6a5a48; }
.ipomiyage-mast-n b { font-family:"Yu Mincho","YuMincho","Hiragino Mincho ProN",serif; font-size:26px; color:#7a4a1e; }
.ipomiyage-help-b { flex:none; width:30px; height:30px; border-radius:50%; border:1px solid rgba(120,80,40,.35); background:#fffaf0; color:#7a4a1e; font-weight:800; cursor:pointer; }
.ipomiyage-help { display:none; margin:0 0 12px; padding:10px 12px; border-radius:12px; background:#efe5d2; font-size:12.5px; line-height:1.7; color:#5a4a3a; }
.ipomiyage-help.is-open { display:block; }
.ipomiyage-bar { height:6px; border-radius:99px; background:#e6dccb; overflow:hidden; margin-bottom:14px; }
.ipomiyage-bar i { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,#c9893e,#e6b24a); }
.ipomiyage-cab { position:relative; padding:10px 10px 14px; border-radius:14px;
  background:linear-gradient(90deg,rgba(0,0,0,.18),transparent 6%,transparent 94%,rgba(0,0,0,.18)), repeating-linear-gradient(90deg,#6b4325 0 5px,#714829 5px 9px,#66401f 9px 12px);
  box-shadow:0 10px 24px rgba(70,40,15,.35), inset 0 0 0 3px #4e2f15, inset 0 2px 0 6px rgba(255,220,170,.08); }
.ipomiyage-cab::before { content:""; position:absolute; left:14px; right:14px; top:-7px; height:12px; border-radius:6px; background:linear-gradient(180deg,#9a6a3e,#6b4325); box-shadow:0 2px 3px rgba(0,0,0,.3); }
.ipomiyage-tier { position:relative; margin-top:10px; }
.ipomiyage-tier:first-child { margin-top:4px; }
.ipomiyage-plate { display:flex; align-items:center; gap:8px; margin:0 2px 2px; }
.ipomiyage-plate-ph { flex:none; width:28px; height:28px; border-radius:50%; background:#333 center/cover; box-shadow:0 0 0 2px #c9a46a, 0 1px 3px rgba(0,0,0,.5); }
.ipomiyage-plate-n { flex:1; min-width:0; display:inline-block; padding:3px 10px; border-radius:4px; font-size:12.5px; font-weight:800; color:#3a2410; letter-spacing:.06em;
  background:linear-gradient(180deg,#e9cf94,#c9a35e); box-shadow:inset 0 1px 0 rgba(255,255,255,.5), 0 1px 2px rgba(0,0,0,.4); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.ipomiyage-plate-c { flex:none; font-size:12px; color:#f1dfbf; opacity:.85; }
.ipomiyage-done { display:inline-flex; align-items:center; gap:4px; margin:2px 0 4px 36px; padding:2px 10px 2px 8px; border-radius:3px; font-size:12px; font-weight:700; color:#fff6e0;
  background:linear-gradient(180deg,#b5452f,#8e2f1e); box-shadow:0 1px 2px rgba(0,0,0,.4); position:relative; }
.ipomiyage-done::after { content:""; position:absolute; right:-8px; top:0; border:10px solid transparent; border-left:8px solid #9e3825; border-right:0; }
.ipomiyage-row { display:grid; grid-template-columns:repeat(3,1fr); grid-auto-rows:116px; column-gap:4px;
  background:linear-gradient(180deg,transparent 0 62px,#b88550 62px 64px,#9a6a3c 64px 74px,#6e4626 74px 76px,rgba(0,0,0,.45) 76px,rgba(0,0,0,0) 86px,transparent 86px);
  background-size:100% 116px; border-radius:6px; padding:0 2px;
  box-shadow:inset 0 10px 14px -8px rgba(0,0,0,.55); background-color:rgba(40,22,8,.32); }
.ipomiyage-it { position:relative; display:flex; flex-direction:column; align-items:center; padding:0; border:0; background:transparent; font:inherit; color:inherit; cursor:pointer; min-width:0; }
.ipomiyage-it-ob { position:relative; height:62px; width:100%; display:flex; align-items:flex-end; justify-content:center; font-size:36px; line-height:1; padding-bottom:3px; }
.ipomiyage-it-ob span { display:inline-block; filter:drop-shadow(0 3px 2px rgba(0,0,0,.45)); transition:transform .15s; }
.ipomiyage-it:active .ipomiyage-it-ob span { transform:translateY(-3px); }
.ipomiyage-it-ob::after { content:""; position:absolute; bottom:0; left:50%; width:40px; height:6px; margin-left:-20px; border-radius:50%; background:rgba(0,0,0,.35); filter:blur(2px); }
.ipomiyage-it.is-none .ipomiyage-it-ob span { filter:brightness(0) opacity(.6) drop-shadow(0 1px 0 rgba(255,236,200,.75)); }
.ipomiyage-it.is-none .ipomiyage-it-ob::after { opacity:.4; }
.ipomiyage-tag { margin-top:16px; max-width:96%; padding:3px 6px 4px; border-radius:2px; background:#fbf4e4; color:#3a2a1c; font-size:12px; line-height:1.3; text-align:center;
  box-shadow:0 1px 2px rgba(0,0,0,.45); position:relative; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.ipomiyage-it.is-none .ipomiyage-tag { background:#d9cdb6; color:#6a5a48; }
.ipomiyage-new { position:absolute; top:4px; right:6px; z-index:1; padding:1px 6px; border-radius:99px; background:#e2604a; color:#fff; font-size:9.5px; letter-spacing:.04em; font-weight:800; box-shadow:0 1px 2px rgba(0,0,0,.4); }
.ipomiyage-empty { margin:10px 0 0; padding:12px; border-radius:12px; background:#efe5d2; font-size:13px; line-height:1.7; color:#5a4a3a; text-align:center; }

/* 品の絵（画像 or 絵文字） */
.ipomiyage-ob { position:relative; display:grid; place-items:center; width:100%; height:100%; line-height:1; }
.ipomiyage-ob img { display:block; max-width:100%; max-height:100%; object-fit:contain; }
.ipomiyage-emo { display:none; font-weight:400; }
.ipomiyage-ob.is-emo .ipomiyage-emo { display:block; }
.ipomiyage-ob.is-emo img { display:none; }
.ipomiyage-cand-ob .ipomiyage-ob { width:46px; height:46px; }
.ipomiyage-card-ob > span { display:block; width:58px; height:58px; }
.ipomiyage-it-ob > span { height:56px; width:64px; transform-origin:50% 100%; }
.ipomiyage-it-ob .ipomiyage-ob { align-items:end; }
.ipomiyage-it-ob .ipomiyage-emo { margin-bottom:-5px; }
.ipomiyage-it-ob .ipomiyage-ob img { object-position:50% 100%; }
.ipomiyage-it:not(.is-none) .ipomiyage-it-ob > span { animation:ipomiyage-sway 3.6s ease-in-out infinite alternate; animation-delay:calc(var(--i, 0) * -.7s); }
.ipomiyage-glint { position:absolute; left:50%; bottom:3px; width:56px; height:56px; margin-left:-28px; overflow:hidden; pointer-events:none; border-radius:10px; }
.ipomiyage-glint::before { content:""; position:absolute; top:-20%; left:-80%; width:40%; height:140%; background:linear-gradient(90deg,transparent,rgba(255,250,220,.75),transparent); transform:skewX(-20deg); mix-blend-mode:screen;
  animation:ipomiyage-glint 5.5s ease-in-out infinite; animation-delay:calc(var(--i, 0) * .9s); }
.ipomiyage-it.is-land .ipomiyage-it-ob > span { animation:ipomiyage-land 1.3s ease-in both; }
.ipomiyage-it.is-land::before { content:""; position:absolute; left:50%; top:28px; width:70px; height:70px; margin:-35px 0 0 -35px; border-radius:50%; background:radial-gradient(circle,rgba(255,230,150,.9),rgba(255,210,110,0) 70%); animation:ipomiyage-halo 1.6s ease-out .55s both; pointer-events:none; }
@keyframes ipomiyage-sway { from { transform:rotate(-2.5deg); } to { transform:rotate(2.5deg); } }
@keyframes ipomiyage-glint { 0%, 70% { left:-80%; } 90%, 100% { left:140%; } }
@keyframes ipomiyage-land { 0% { opacity:0; transform:translateY(-190px) scale(2.2) rotate(-14deg); } 15% { opacity:1; transform:translateY(-150px) scale(2) rotate(-10deg); } 48% { transform:translateY(3px) scale(1.12,.86) rotate(2deg); animation-timing-function:ease-out; } 66% { transform:translateY(-14px) scale(.96,1.05) rotate(-2deg); animation-timing-function:ease-in; } 82% { transform:translateY(0) scale(1.04,.96); } 100% { transform:none; } }
@keyframes ipomiyage-halo { 0% { opacity:0; transform:scale(.3); } 30% { opacity:1; } 100% { opacity:0; transform:scale(1.8); } }
/* 包みが開いて、品が飛び出す */
.ipomiyage-unwrap { position:relative; width:180px; height:150px; margin:6px auto 0; }
.ipomiyage-rays { position:absolute; left:50%; top:50%; width:260px; height:260px; margin:-130px 0 0 -130px; border-radius:50%; opacity:0; pointer-events:none;
  background:repeating-conic-gradient(rgba(255,214,120,.55) 0 9deg, rgba(255,214,120,0) 9deg 24deg); -webkit-mask:radial-gradient(circle,#000 20%,transparent 68%); mask:radial-gradient(circle,#000 20%,transparent 68%);
  animation:ipomiyage-raysin .6s ease-out 1.05s forwards, ipomiyage-spin 14s linear infinite; }
.ipomiyage-gift { position:absolute; left:50%; bottom:10px; width:96px; height:76px; margin-left:-48px; animation:ipomiyage-giftin .5s cubic-bezier(.3,1.5,.5,1) both, ipomiyage-wobble .5s ease-in-out .5s 1, ipomiyage-giftout .4s ease-in 1.05s forwards; }
.ipomiyage-gift-box { position:absolute; left:4px; right:4px; bottom:0; height:56px; border-radius:4px; background:linear-gradient(90deg,transparent 42%,#c8473a 42% 58%,transparent 58%), linear-gradient(180deg,#f3e3c0,#e2c896); box-shadow:inset 0 -6px 0 rgba(120,80,40,.15), 0 6px 12px rgba(0,0,0,.25); }
.ipomiyage-gift-lid { position:absolute; left:0; right:0; top:4px; height:20px; border-radius:4px; background:linear-gradient(90deg,transparent 42%,#d9523f 42% 58%,transparent 58%), linear-gradient(180deg,#fbeccc,#e9d1a2); box-shadow:0 3px 4px rgba(0,0,0,.2);
  animation:ipomiyage-lid .55s cubic-bezier(.3,.6,.4,1) .95s forwards; }
.ipomiyage-gift-lid::before, .ipomiyage-gift-lid::after { content:""; position:absolute; top:-14px; width:24px; height:18px; border:5px solid #d9523f; border-radius:50% 50% 10% 50%; }
.ipomiyage-gift-lid::before { left:calc(50% - 26px); transform:rotate(-20deg); }
.ipomiyage-gift-lid::after { right:calc(50% - 26px); transform:scaleX(-1) rotate(-20deg); }
.ipomiyage-unwrap .ipomiyage-got-ob { position:absolute; left:50%; top:50%; margin:-48px 0 0 -48px; opacity:0; animation:ipomiyage-burst .8s cubic-bezier(.2,1.4,.4,1) 1.05s forwards; }
.ipomiyage-got-ob .ipomiyage-ob { width:70px; height:70px; }
.ipomiyage-spk { position:absolute; left:50%; top:50%; font-size:14px; color:#f0b43c; opacity:0; animation:ipomiyage-spk 1s ease-out calc(1.1s + var(--d)) forwards; pointer-events:none; }
.ipomiyage-fadein { opacity:0; animation:ipomiyage-fd .5s ease 1.5s forwards; }
@keyframes ipomiyage-giftin { from { transform:translateY(-60px) scale(.6); opacity:0; } to { transform:none; opacity:1; } }
@keyframes ipomiyage-wobble { 0%,100% { transform:none; } 25% { transform:rotate(-7deg) scale(1.03); } 50% { transform:rotate(6deg) scale(.98); } 75% { transform:rotate(-4deg); } }
@keyframes ipomiyage-lid { to { transform:translate(70px,-80px) rotate(50deg); opacity:0; } }
@keyframes ipomiyage-giftout { to { transform:translateY(20px) scale(.8); opacity:0; } }
@keyframes ipomiyage-burst { 0% { opacity:0; transform:translateY(40px) scale(.2) rotate(-20deg); } 60% { opacity:1; transform:translateY(-14px) scale(1.12) rotate(4deg); } 100% { opacity:1; transform:none; } }
@keyframes ipomiyage-raysin { to { opacity:1; } }
@keyframes ipomiyage-spin { to { transform:rotate(360deg); } }
@keyframes ipomiyage-spk { 0% { opacity:0; transform:translate(-50%,-50%) scale(.4); } 30% { opacity:1; } 100% { opacity:0; transform:translate(calc(-50% + var(--x)), calc(-50% + var(--y))) scale(1.2) rotate(160deg); } }
@keyframes ipomiyage-fd { to { opacity:1; } }
@media (prefers-reduced-motion: reduce) {
  .ipomiyage-pick *, .ipomiyage-shelfwrap * { animation:none !important; }
  .ipomiyage-gift, .ipomiyage-spk, .ipomiyage-glint { display:none; }
  .ipomiyage-unwrap .ipomiyage-got-ob, .ipomiyage-fadein, .ipomiyage-rays { opacity:1; }
}

/* 品の札（詳細） */
.ipomiyage-card { position:relative; max-height:90%; overflow:auto; margin:auto 14px; border-radius:18px; background:#f7f3ea; color:#2a3a40; box-shadow:0 14px 40px rgba(0,0,0,.45); animation:ipomiyage-up .2s ease-out; }
.ipomiyage-pick.is-center { justify-content:center; padding:16px 0; }
.ipomiyage-card .ipomiyage-hero { border-radius:18px 18px 0 0; height:140px; }
.ipomiyage-card-ob { position:relative; z-index:2; width:78px; height:78px; margin:-40px auto 0; border-radius:50%; display:grid; place-items:center; font-size:42px;
  background:radial-gradient(circle at 50% 40%,#fff8e6,#f0dcb4 70%); box-shadow:0 0 0 4px #f7f3ea, 0 6px 14px rgba(0,0,0,.25); }
.ipomiyage-card.is-none .ipomiyage-card-ob span { filter:brightness(0) opacity(.4); }
.ipomiyage-card.is-none .ipomiyage-hero { filter:grayscale(1) blur(2px) brightness(.7); }
.ipomiyage-card-n { margin:8px 16px 0; text-align:center; font-family:"Yu Mincho","YuMincho","Hiragino Mincho ProN","Hiragino Mincho Pro","MS PMincho",serif; font-size:21px; font-weight:700; }
.ipomiyage-card-note { margin:10px 18px 0; font-size:13px; line-height:1.8; color:#4a3a2c; }
.ipomiyage-log { margin:12px 16px 0; border-top:1px dashed rgba(120,80,40,.35); }
.ipomiyage-log div { display:flex; gap:10px; padding:7px 2px; border-bottom:1px dashed rgba(120,80,40,.2); font-size:13px; }
.ipomiyage-log dt, .ipomiyage-log .k { flex:none; width:48px; color:#9a6a3a; font-weight:700; letter-spacing:.1em; }
.ipomiyage-card .ipomiyage-say { margin:12px 16px 0; }
.ipomiyage-card-foot { padding:14px 16px 16px; display:flex; gap:8px; }
`);

  // ── 小さなシート（下から／中央の札）──
  function overlay(center) {
    document.querySelectorAll(".ipomiyage-pick").forEach(x => x.remove());
    const ov = document.createElement("div");
    ov.className = "ipomiyage-pick" + (center ? " is-center" : "");
    document.body.appendChild(ov);
    const close = () => { try { ov.remove(); } catch (e) {} };
    ov.addEventListener("click", (ev) => { if (ev.target === ov) close(); });
    return { ov, close };
  }
  function sayHtml(w, line) {
    if (!line) return "";
    if (w === "poro") return `<div class="ipomiyage-say is-narr"><span class="ipomiyage-say-who" style="background:${COLOR("poro")}">${esc(NAME("poro"))}</span><div class="ipomiyage-say-tx">${esc(line)}</div></div>`;
    return `<div class="ipomiyage-say"><span class="ipomiyage-say-who" style="background:${COLOR(w)}">${esc(NAME(w))}</span><div class="ipomiyage-say-tx">${esc(line)}</div></div>`;
  }

  // ── スポットで選ぶ ──
  function openPick(spotId, onDone) {
    const s = spotOf(spotId); if (!s) return;
    const area = areaOf(spotId), d = D(), today = IslandPlay.dayKey();
    const items = itemsAt(spotId);
    const { ov, close } = overlay(false);
    const panel = document.createElement("div"); panel.className = "ipomiyage-panel"; ov.appendChild(panel);
    let sel = null;
    const pickedToday = d.picked[spotId] === today;
    function drawList() {
      const rest = items.filter(it => !d.got[it.id]);
      panel.innerHTML = `
        <div class="ipomiyage-hero" style="background-image:url('${esc(photoOf(s, area))}')"><div class="ipomiyage-hero-tx"><small>${esc(area ? area.name : "")}</small><b>${esc(s.name)}のおみやげ</b></div><button class="ipomiyage-x" aria-label="閉じる">✕</button></div>
        <div class="ipomiyage-lead">${pickedToday ? "今日はもう、ここでひとつ選びました。明日また来ると、残りの品から選べます。" : (rest.length ? "今日ここから、ひとつだけ持ち帰れます。" : "ここのおみやげは、ぜんぶ棚に並びました。")}</div>
        <div class="ipomiyage-list">${items.map(it => {
          const own = !!d.got[it.id];
          const dis = own || pickedToday;
          return `<button class="ipomiyage-cand${sel === it.id ? " is-sel" : ""}" data-it="${it.id}"${dis ? " disabled" : ""}><span class="ipomiyage-cand-ob">${obHtml(it)}</span><span class="ipomiyage-cand-tx"><b>${esc(it.name)}</b><small>${esc(it.note)}</small></span>${own ? `<span class="ipomiyage-cand-tag">棚にある</span>` : ""}</button>`;
        }).join("")}</div>
        <div class="ipomiyage-foot">${(!pickedToday && rest.length) ? `<button class="ipomiyage-ok"${sel ? "" : " disabled"}>${sel ? "これを持ち帰る" : "品をひとつ選んでください"}</button>` : `<button class="ipomiyage-ok" data-shelf="1">${G("gift")} おみやげ棚を見る</button>`}</div>`;
      wireImgs(panel);
      panel.querySelector(".ipomiyage-x").onclick = close;
      panel.querySelectorAll(".ipomiyage-cand").forEach(b => { b.onclick = () => { if (b.disabled) return; sel = b.getAttribute("data-it"); drawList(); }; });
      const ok = panel.querySelector(".ipomiyage-ok");
      if (ok) ok.onclick = () => {
        if (ok.getAttribute("data-shelf")) { close(); openShelf(); return; }
        if (!sel) return;
        take(sel);
      };
    }
    function take(itemId) {
      const it = OMI_ITEMS.find(x => x.id === itemId); if (!it || d.got[itemId] || d.picked[spotId] === today) return;
      const now = IslandPlay.now() || {};
      let w = null; try { w = IslandPlay.companion(s.cat); } catch (e) { w = null; }
      if (w && (!OMI_WITH[w] || !metNow(w))) w = null;
      const hs = hash(itemId + ":" + today);
      const line = w ? OMI_WITH[w][hs % OMI_WITH[w].length].replace(/\{n\}/g, it.name) : "";
      const mimi = OMI_MIMI[(hs >> 3) % OMI_MIMI.length];
      d.got[itemId] = { d: today, k: now.k || "", wx: now.weather || "", w: w, line: line, mimi: mimi };
      d.picked[spotId] = today;
      d.fresh[itemId] = 1;
      IslandPlay.save();
      if (typeof onDone === "function") try { onDone(); } catch (e) {}
      const vis = visibleItems(), own = vis.filter(x => d.got[x.id]).length;
      const ar = areaOf(spotId), arItems = ar ? vis.filter(x => areaOf(x.spot) === ar) : [];
      const complete = ar && arItems.length && arItems.every(x => d.got[x.id]);
      panel.innerHTML = `
        <div class="ipomiyage-hero" style="background-image:url('${esc(photoOf(s, area))}')"><div class="ipomiyage-hero-tx"><small>${esc(area ? area.name : "")}</small><b>${esc(s.name)}</b></div><button class="ipomiyage-x" aria-label="閉じる">✕</button></div>
        <div class="ipomiyage-got">
          <div class="ipomiyage-got-k">おみやげを持ち帰りました</div>
          <div class="ipomiyage-unwrap"><div class="ipomiyage-rays"></div>
            <div class="ipomiyage-gift"><div class="ipomiyage-gift-box"></div><div class="ipomiyage-gift-lid"></div></div>
            <div class="ipomiyage-got-ob">${obHtml(it)}</div>
            ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i / 8 * Math.PI * 2; return `<i class="ipomiyage-spk" style="--x:${Math.round(Math.cos(a) * 80)}px;--y:${Math.round(Math.sin(a) * 60)}px;--d:${(i % 3) * .06}s">✦</i>`; }).join("")}
          </div>
          <div class="ipomiyage-fadein"><div class="ipomiyage-got-n">${esc(it.name)}</div>
          <div class="ipomiyage-got-note">${esc(it.note)}</div></div>
        </div>
        <div class="ipomiyage-fadein">${sayHtml(w, line)}
        ${sayHtml("mimi", mimi)}</div>
        <div class="ipomiyage-lead" style="text-align:center">棚に並んだ品　${own} / ${vis.length}${complete ? `<br><b style="color:#8e2f1e">${esc(OMI_AREA_SHORT[ar.id] || ar.name)}の段、そろった</b>` : ""}</div>
        <div class="ipomiyage-foot"><button class="ipomiyage-sub">閉じる</button><button class="ipomiyage-ok" data-shelf="1">${G("gift")} 棚に並べて見る</button></div>`;
      panel.querySelector(".ipomiyage-x").onclick = close;
      wireImgs(panel);
      panel.querySelector(".ipomiyage-sub").onclick = close;
      panel.querySelector(".ipomiyage-ok").onclick = () => { close(); openShelf(itemId); };
      IslandPlay.toast(G("gift") + " " + it.name + "を持ち帰った");
      if (!d.kiko || typeof d.kiko !== "object") d.kiko = {};
      if (!d.kiko[itemId]) {
        d.kiko[itemId] = 1; IslandPlay.save();
        try { if (typeof IslandPlay.kiko === "function") IslandPlay.kiko("omiyage", { item: it.name, note: it.note, spot: s.name, with: w || null, src: (ART === true && !MISS.has(itemId)) ? itemImg(itemId) : photoOf(s, area) }); } catch (e) {}
      }
    }
    drawList();
  }

  // ── おみやげ棚 ──
  function openShelf(landId) {
    const d = D();
    d.opened = 1; IslandPlay.save();
    const sh = IslandPlay.sheet((typeof kmPlayTitle === "function") ? kmPlayTitle(ID, "おみやげ棚") : "おみやげ棚");
    const draw = () => {
      const vis = visibleItems(), own = vis.filter(x => d.got[x.id]).length;
      const areas = (typeof KONRON_AREAS !== "undefined" ? KONRON_AREAS : []).map(a => ({ a, items: vis.filter(it => a.spots.indexOf(it.spot) >= 0) })).filter(x => x.items.length);
      const tiers = areas.map(({ a, items }) => {
        const n = items.filter(it => d.got[it.id]).length, full = n === items.length;
        return `<div class="ipomiyage-tier">
          <div class="ipomiyage-plate"><span class="ipomiyage-plate-ph" style="background-image:url('images/konron/area_${esc(a.id)}.webp')"></span><span class="ipomiyage-plate-n">${areaG(a)} ${esc(a.name)}</span><span class="ipomiyage-plate-c">${n} / ${items.length}</span></div>
          ${full ? `<div class="ipomiyage-done">${G("award")} ${esc(OMI_AREA_SHORT[a.id] || a.name)}の段、そろった</div>` : ""}
          <div class="ipomiyage-row">${items.map((it, j) => {
            const g = d.got[it.id];
            return g
              ? `<button class="ipomiyage-it" data-it="${it.id}" style="--i:${j}">${d.fresh[it.id] ? `<span class="ipomiyage-new">NEW</span>` : ""}<span class="ipomiyage-it-ob"><span>${obHtml(it)}</span><i class="ipomiyage-glint"></i></span><span class="ipomiyage-tag">${esc(it.name)}</span></button>`
              : `<button class="ipomiyage-it is-none" data-it="${it.id}"><span class="ipomiyage-it-ob"><span>${obHtml(it)}</span></span><span class="ipomiyage-tag">未収集</span></button>`;
          }).join("")}</div>
        </div>`;
      }).join("");
      sh.body.innerHTML = `<div class="ipomiyage-shelfwrap">
        <div class="ipomiyage-mast">
          <div class="ipomiyage-mast-tx"><small>SOUVENIR SHELF</small><h2>旅のおみやげ棚</h2></div>
          <div class="ipomiyage-mast-n"><b>${own}</b> / ${vis.length} 品</div>
          <button class="ipomiyage-help-b" aria-label="遊び方">？</button>
        </div>
        <div class="ipomiyage-help">島の店や名所に、その土地のおみやげが置いてあります。その場所に来た日に、置いてある品からひとつ選んで持ち帰れます（1か所につき1日ひとつ・同じ品は1回だけ）。お金はかかりません。<br>影になっている品は、まだ持っていない品です。押すと、どのエリアにあるかがわかります。</div>
        <div class="ipomiyage-bar"><i style="width:${vis.length ? Math.round(own / vis.length * 100) : 0}%"></i></div>
        <div class="ipomiyage-cab">${tiers}</div>
        ${own ? "" : `<div class="ipomiyage-empty">まだ棚は空っぽです。島の店や名所で「${G("gift")} おみやげを選ぶ」を押すと、ここに並びます。</div>`}
      </div>`;
      wireImgs(sh.body);
      if (landId) {
        const lb = sh.body.querySelector(`.ipomiyage-it[data-it="${landId}"]`);
        if (lb) {
          try { lb.scrollIntoView({ block: "center" }); } catch (e) {}
          if (!RM()) { lb.classList.add("is-land"); setTimeout(() => lb.classList.remove("is-land"), 2300); }
        }
      }
      const hb = sh.body.querySelector(".ipomiyage-help-b"), hp = sh.body.querySelector(".ipomiyage-help");
      if (hb && hp) hb.onclick = () => hp.classList.toggle("is-open");
      sh.body.querySelectorAll(".ipomiyage-it").forEach(b => {
        b.onclick = () => {
          const id = b.getAttribute("data-it");
          if (d.fresh[id]) { delete d.fresh[id]; IslandPlay.save(); const nb = b.querySelector(".ipomiyage-new"); if (nb) nb.remove(); }
          openCard(id);
        };
      });
    };
    draw();
  }

  function openCard(itemId) {
    const it = OMI_ITEMS.find(x => x.id === itemId); if (!it) return;
    const d = D(), g = d.got[itemId], s = spotOf(it.spot), area = areaOf(it.spot);
    const { ov, close } = overlay(true);
    const card = document.createElement("div"); card.className = "ipomiyage-card" + (g ? "" : " is-none"); ov.appendChild(card);
    if (g) {
      const when = dayText(g.d) + (g.k ? "・" + g.k : "") + (g.wx ? "（" + g.wx + "）" : "");
      const who = g.w ? NAME(g.w) + "といっしょに" : "ひとりで";
      card.innerHTML = `
        <div class="ipomiyage-hero" style="background-image:url('${esc(photoOf(s, area))}')"><button class="ipomiyage-x" aria-label="閉じる">✕</button></div>
        <div class="ipomiyage-card-ob"><span>${obHtml(it)}</span></div>
        <div class="ipomiyage-card-n">${esc(it.name)}</div>
        <div class="ipomiyage-card-note">${esc(it.note)}</div>
        <div class="ipomiyage-log">
          <div><span class="k">どこで</span><span>${esc(s ? s.name : "")}${area ? `<small style="opacity:.6">（${esc(area.name)}）</small>` : ""}</span></div>
          <div><span class="k">いつ</span><span>${esc(when)}</span></div>
          <div><span class="k">誰と</span><span>${esc(who)}</span></div>
        </div>
        ${sayHtml(g.w, g.line)}
        <div class="ipomiyage-card-foot"><button class="ipomiyage-sub" style="flex:1">棚にもどす</button>${(s && IslandPlay.open(it.spot)) ? `<button class="ipomiyage-ok" data-go="1">${G("pin")} ${esc(s.name)}へ</button>` : ""}</div>`;
    } else {
      card.innerHTML = `
        <div class="ipomiyage-hero" style="background-image:url('${area ? "images/konron/area_" + esc(area.id) + ".webp" : ""}')"><button class="ipomiyage-x" aria-label="閉じる">✕</button></div>
        <div class="ipomiyage-card-ob"><span>${obHtml(it)}</span></div>
        <div class="ipomiyage-card-n">まだ持っていない品</div>
        <div class="ipomiyage-card-note" style="text-align:center">${esc(area ? area.name : "島")}のどこかに置いてあります。<br>その場所に来た日に、ひとつ選んで持ち帰れます。</div>
        <div class="ipomiyage-card-foot"><button class="ipomiyage-sub" style="flex:1">棚にもどす</button></div>`;
      const shops=window.IslandWays?.nearby(ID,area)||[];
      if(shops.length){
        const b=document.createElement("button");
        b.type="button";b.className="ipomiyage-ok";b.textContent="この辺りで探す";
        b.onclick=()=>IslandWays.choosePlaces(ID,shops,()=>{
          close();document.querySelectorAll(".ips").forEach(x=>x.remove());
        });
        card.querySelector(".ipomiyage-card-foot").append(b);
      }
    }
    wireImgs(card);
    card.querySelector(".ipomiyage-x").onclick = close;
    card.querySelector(".ipomiyage-sub").onclick = close;
    const go = card.querySelector("[data-go]");
    if (go) go.onclick = () => { close(); document.querySelectorAll(".ips").forEach(x => x.remove()); try { IslandPlay.goto(it.spot); } catch (e) {} };
  }

  // ── スポットの部品 ──
  function spotButton(spotId) {
    const items = itemsAt(spotId); if (!items.length) return null;
    const b = document.createElement("button"); b.className = "ipomiyage-btn";
    const paint = () => {
      const d = D(), today = IslandPlay.dayKey();
      const rest = items.filter(it => !d.got[it.id]).length;
      let ic = G("gift"), t, sub, done = false;
      if (!rest) { t = "ここのおみやげは、ぜんぶ棚に"; sub = "押すと、おみやげ棚を見られます"; done = true; }
      else if (d.picked[spotId] === today) { t = "今日はもう選びました"; sub = "明日また来ると、残り" + rest + "品から選べます"; done = true; }
      else { t = "おみやげを選ぶ（残り" + rest + "品）"; sub = "ここから、ひとつ持ち帰れます"; }
      b.classList.toggle("is-done", done);
      b.innerHTML = `<span class="ipomiyage-btn-ic">${ic}</span><span class="ipomiyage-btn-tx"><b>${esc(t)}</b><small>${esc(sub)}</small></span><span class="ipomiyage-btn-go">›</span>`;
      b.onclick = () => {
        try {
          const d2 = D();
          if (!items.some(it => !d2.got[it.id])) { openShelf(); return; }
          if (!canPickHere(spotId)) { IslandPlay.toast(G("gift") + " ここに来た日に選べます"); return; }
          openPick(spotId, paint);
        } catch (e) {}
      };
    };
    paint();
    return b;
  }

  IslandPlay.register({
    id: ID, order: 40,
    // その人と選んだ品だけ。読み返す時に新着印や拾った日の記録を変えない。
    shared(p, who) {
      const got = p?.islandPlay?.omiyage?.got;
      return OMI_ITEMS.filter(it => got?.[it.id]?.w === who).map(it => ({
        id: it.id, spot: it.spot, name: it.name, src: itemImg(it.id), line: got[it.id].line
      }));
    },
    places: () => {
      const d=D(),today=IslandPlay.dayKey();
      return [...new Set(OMI_ITEMS.map(it=>it.spot))].map(id=>{
        const left=itemsAt(id).filter(it=>!d.got[it.id]).length;
        return {id,title:"残り"+left+"品からひとつ",reason:!left?"棚にそろった":d.picked[id]===today?"今日は選びました　また明日":""};
      });
    },
    hub: () => {
      const d = D(), vis = visibleItems(), own = vis.filter(x => d.got[x.id]).length;
      const fresh = Object.keys(d.fresh).length;
      return { ic: "🎁", title: "おみやげ棚", sub: own + " / " + vis.length + " 品", badge: (!d.opened || fresh) ? "NEW" : null, open: openShelf };
    },
    spot: (spotId, s) => { try { return spotButton(spotId); } catch (e) { return null; } },
    arrive: (spotId, s, info) => {
      try {
        if (!itemsAt(spotId).length) return;
        const d = D(); d.came[spotId] = IslandPlay.dayKey();
        IslandPlay.save();
      } catch (e) {}
    }
  });
})();
