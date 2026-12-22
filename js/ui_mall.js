// =========================================================================
// ui_mall.js — ショッピングモール「MIMI MALL」＝実在SCサイト(station SQUARE)風のライト・ポータル。
// =========================================================================
// 参考：相模大野ステーションスクエア。白基調＋オレンジ差し色＋細い線画アイコン＋ヒーロー(自動送り)＋
//   3列アイコンメニュー＋画像カード＋オレンジ角丸ピルのサービス案内＋下部オレンジナビ(中央MENU)＋SNS縦タブ。
// ★完全に表示専用メタ（着順/オッズ/配当に非干渉＝[[race-math-immutable]]）。衣装の購入/着替えロジックは流用。
// renderMall を ui_render.js から本ファイルへ移設（CODEMAP §6 の分割）。
// =========================================================================

// 細い線画アイコン（station SQUARE風アウトライン・currentColor）。
// 図像（2026-12-06 監査）：モールの記号を js/ui_icons.js の gi 一式へ。🪙＝島コイン＝ゲーム共通の金貨（giCoin）。
//   キャラの絵文字（🐉🐲🐰😅 など案内の小ネタ）はそのまま。
const _SCM_EMO = { "🕐": "clock", "⏰": "clock", "🛎": "bell", "📣": "megaphone", "🐾": "paw", "🆕": "sparkles", "👤": "user", "📔": "book", "📰": "mail" };
function _scmE(s) {
  if (typeof gi !== "function") return s;
  s = String(s == null ? "" : s).replace(/🪙️?/gu, () => (typeof giCoin === "function" ? giCoin("rgi-icoin") : "🪙"));
  s = s.replace(/(🕐|⏰|🛎|📣|🐾|🆕|👤|📔|📰)️?/gu, (m, k) => gi(_SCM_EMO[k], "rgi") || k);
  return (typeof rpgEmo === "function") ? rpgEmo(s) : s;
}
function _scmGi(n, alt) { return (typeof gi === "function" && gi(n, "rgi")) || alt || ""; }
function _scmIcon(name) {
  var I = {
    search: '<circle cx="10.5" cy="10.5" r="6.4"/><line x1="15.3" y1="15.3" x2="21" y2="21"/>',
    floor: '<path d="M12 3 21 8 12 13 3 8Z"/><path d="M4.2 11.5 12 15.8 19.8 11.5"/><path d="M4.2 15 12 19.3 19.8 15"/>',
    hanger: '<path d="M12 7.1a1.9 1.9 0 1 1 1.5.7c-.9.4-1.5 1-1.5 1.9v.5"/><path d="M12 10.8 4.2 17a1 1 0 0 0 .6 1.8h14.4a1 1 0 0 0 .6-1.8L12 10.8"/>',
    lock: '<rect x="5" y="10.4" width="14" height="9.6" rx="2"/><path d="M8 10.4V7a4 4 0 0 1 8 0v3.4"/>',
    tag: '<path d="M3.6 11V4.6a1 1 0 0 1 1-1h6.4a1.4 1.4 0 0 1 1 .4l8 8a1.5 1.5 0 0 1 0 2.1l-6.3 6.3a1.5 1.5 0 0 1-2.1 0l-8-8a1.4 1.4 0 0 1-.4-1Z"/><circle cx="7.6" cy="7.6" r="1.2"/>',
    flag: '<line x1="5.2" y1="3" x2="5.2" y2="21"/><path d="M5.2 4h12.3l-2.7 4 2.7 4H5.2"/>',
    shop: '<path d="M4 9.4 5.2 4.9A1.3 1.3 0 0 1 6.5 3.9h11a1.3 1.3 0 0 1 1.3 1l1.2 4.5"/><path d="M4 9.4h16v9.7a1.3 1.3 0 0 1-1.3 1.3H5.3A1.3 1.3 0 0 1 4 19.1Z"/><path d="M9.6 20.4v-4.8h4.8v4.8"/>',
    clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7v5.2l3.4 2"/>',
    dine: '<path d="M6.5 3v6.5a2 2 0 0 0 4 0V3M8.5 9.5V21"/><path d="M16.5 3c-1.4 0-2.3 2.2-2.3 4.8 0 2.1.9 3.4 2.3 3.4s2.3-1.3 2.3-3.4C18.8 5.2 17.9 3 16.5 3ZM16.5 11.2V21"/>',
    menu: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>',
    news: '<rect x="3" y="5" width="13.5" height="14" rx="1.4"/><path d="M16.5 8.5H20a1 1 0 0 1 1 1v7.5a2 2 0 0 1-2 2"/><line x1="6" y1="9" x2="13" y2="9"/><line x1="6" y1="12.5" x2="13" y2="12.5"/><line x1="6" y1="16" x2="10" y2="16"/>',
    smile: '<circle cx="12" cy="12" r="8.4"/><path d="M8.5 14.5a4 4 0 0 0 7 0"/><circle cx="9" cy="10" r=".6" fill="currentColor"/><circle cx="15" cy="10" r=".6" fill="currentColor"/>',
    service: '<rect x="3.5" y="4" width="7" height="7" rx="1.2"/><rect x="13.5" y="4" width="7" height="7" rx="1.2"/><rect x="3.5" y="14" width="7" height="6" rx="1.2"/><rect x="13.5" y="14" width="7" height="6" rx="1.2"/>',
    paw: '<circle cx="7" cy="9" r="1.6"/><circle cx="12" cy="7" r="1.7"/><circle cx="17" cy="9" r="1.6"/><path d="M8.5 14.5c1-1.6 2-2.4 3.5-2.4s2.5.8 3.5 2.4c1 1.6.4 3.4-1.4 3.6-1 .1-1.4-.4-2.1-.4s-1.1.5-2.1.4c-1.8-.2-2.4-2-1.4-3.6Z"/>'
  };
  return '<svg class="scm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (I[name] || I.shop) + '</svg>';
}
function _scmScrollTo(sel) {
  const e=document.querySelector(sel);
  if (!e) return false;
  e.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth", block:"start"});
  return true;
}
// 着替えでカードの高さが変わっても、鏡の中にミミの顔を残す。
function _scmAfterWear() {
  renderMall();
  requestAnimationFrame(()=>{
    if(state.ui.screen!=="mall")return;
    const mirror=document.querySelector(".scm-fit-stage");
    if(mirror)mirror.scrollIntoView({block:"start",behavior:"instant"});
  });
}

// ★解放条件つきの服は、手に入れるまで名前と説明を伏せる（2026-09-19 決裁）。
//   買える服は「名前と値段」が見えないと選びようがないので従来どおり見せる。
//   条件つき（総資産／旅ノート／終章）は、何が待っているか分からない方が解放したくなる。
//   ただし**条件文だけは必ず見せる**＝目標にならないと意味がないため。
function _scmGated(o) {
  return !!(o && o.acquire && (o.acquire.assets != null || o.acquire.travel || o.acquire.epilogue));
}
function _scmHide(o)   { try { return _scmGated(o) && !outfitOwned(o); } catch (e) { return false; } }
function _scmName(o)   { return _scmHide(o) ? "？？？" : o.name; }
function _scmFlavor(o) { return _scmHide(o) ? "どんな一着かは、手に入れてからのお楽しみ。" : o.flavor; }
// ★買う前の手がかり（批評2026-12-06）：通常販売の服は、シルエットのままでも「色・素材・ミミの短評」で比べられるように。
//   全身絵の解禁（買ってから見える）は維持。特別衣装（条件つき＝_scmGated）は「？」のまま＝ここは使わない。表示だけ。
//   c＝配色の見本（3色）／f＝生地の一言／m＝ミミの短評（来訪者＝反応と驚きだけ・「〜です/ます」「〜っ！」）
const SCM_SWATCH = {
  buniqro:       { c: ["#f2efe8", "#8a9bb0", "#3b3b40"], f: "綿のTシャツ＋キャンバストート", m: "肩の力が抜けて、楽そうですっ！" },
  dara:          { c: ["#2f3a52", "#efe9df", "#b08d6a"], f: "張りのあるジャケット生地", m: "ちょっと大人っぽく見えるかも…！" },
  jungle:        { c: ["#4f7a3a", "#c9a46a", "#2e2a20"], f: "葉っぱ飾り＋ざっくり麻", m: "馬券がくっついてます…？" },
  tarzan:        { c: ["#d6a24a", "#3a2a1a", "#8a5a2e"], f: "ヒョウ柄のフェイクファー", m: "野性味がすごいですっ！" },
  gymhigh:       { c: ["#1f1f25", "#e8c3c8", "#9aa3ad"], f: "伸びる速乾ジャージー", m: "動いても平気そうですっ！" },
  drago:         { c: ["#111114", "#3a3a40", "#c9b27a"], f: "黒の上質ウール＋金具", m: "黒ずくめ…背筋が伸びます！" },
  maumau:        { c: ["#24395e", "#f3efe4", "#9e2b33"], f: "トラッドなニット＋プリーツ", m: "お嬢様の制服みたいですっ" },
  gymlow:        { c: ["#5b6f9c", "#e9e6e1", "#2a2830"], f: "コットンシャツ＋ジャージ", m: "腰に巻くの、こなれてますね！" },
  gymmiddle:     { c: ["#d8c2a5", "#a68b6c", "#f1ebe2"], f: "ベージュの吸汗ニット", m: "体の線がきれいに出そう…！" },
  leonmall:      { c: ["#f2c6cf", "#fbf3ef", "#b98a7a"], f: "ふわふわのカーディガン", m: "さわったら気持ちよさそうですっ" },
  darugi:        { c: ["#c9c0b6", "#8f8a86", "#eee8e2"], f: "ゆるい裏毛スウェット", m: "このまま寝ちゃいそうです…" },
  mannel:        { c: ["#a33a32", "#2b2b30", "#e6dccb"], f: "あったかフランネルのチェック", m: "ぬくぬくの音がしますっ！" },
  merine:        { c: ["#efe4d2", "#7c6a58", "#2c2a2e"], f: "やわらかい上質ニット", m: "触るのがもったいない…！" },
  draspo:        { c: ["#4b2a66", "#25c0b0", "#f4f0ee"], f: "竜柄のスポーツメッシュ", m: "竜がいます！ 速そうですっ" },
  doraqi:        { c: ["#e2338a", "#ffd23a", "#1d1b20"], f: "ネオンのパーカー＋小物いっぱい", m: "にぎやかで目がまわりますっ" },
  drajela:       { c: ["#e9d9cc", "#b78a7a", "#c9b27a"], f: "ひらりと揺れるシフォン", m: "歩くたびに揺れそうです…！" },
  mermes:        { c: ["#121214", "#d7a043", "#7c3a1d"], f: "艶のある黒サテン＋金", m: "これは…値段が怖いですっ" },
  fashioncenter: { c: ["#f3e3d6", "#c06a6e", "#7b8fb0"], f: "プチプラのコットン", m: "袋が大きい！ お得そうですっ" },
  DU:            { c: ["#f5f3f2", "#4a6587", "#2d2b34"], f: "ロゴT＋デニムショート", m: "今どきっぽいです！" },
  amekaji:       { c: ["#4f6c93", "#c9b79a", "#7a3a2a"], f: "洗いざらしのデニムシャツ", m: "腰に巻くと、それっぽいですね" },
  departgirl:    { c: ["#f4e7d3", "#c9a77a", "#7a3a3a"], f: "クリーム色のセットアップ", m: "受付のお姉さんみたいですっ" },
  denim:         { c: ["#ffffff", "#3c5a85", "#c9b79a"], f: "白T＋ハイウエストデニム", m: "まっすぐで気持ちいいです！" },
  swimsuitCHEAP: { c: ["#3fa7d6", "#ffffff", "#f2c14e"], f: "シンプルなビキニ＋ビーサン", m: "海…入ってみたいですっ！" },
  street:        { c: ["#3b3a3f", "#c9b9a8", "#a33a32"], f: "ビッグカーデ＋チェック", m: "古着ってこういうのなんですね" },
  suit:          { c: ["#22232a", "#ffffff", "#5c6a80"], f: "きっちりしたスーツ生地", m: "社員証、本物っぽいです…！" },
  darapike:      { c: ["#f7d6dc", "#fbf2ef", "#c9a3a8"], f: "もこもこのパイル地", m: "とろけそうですっ…" },
  bangya:        { c: ["#1d1b20", "#e86aa0", "#7a6a80"], f: "合皮＋網タイツ", m: "ライブって、こういう服で…？" },
  swimsuitMID:   { c: ["#ff8a5c", "#3fc1b0", "#ffffff"], f: "シアーの羽織り＋トロピカル柄", m: "南国の色ですっ！" },
  taipei:        { c: ["#a3141e", "#d7a043", "#1d1b20"], f: "深紅のサテン＋タッセル", m: "夜市で目立ちそうですっ" },
  swimsuitHIGH:  { c: ["#1d1b20", "#d7a043", "#f4ede0"], f: "金糸あしらいの水着", m: "キラキラしてます…！" },
  kigurumi:      { c: ["#f4f0ec", "#f2a7b8", "#6b5a50"], f: "ふわふわの着ぐるみ", m: "うさぎになれるんですか！？" },
  jirai:         { c: ["#f2b6c8", "#1d1b20", "#ffffff"], f: "フリル＋リボン", m: "かわいいのに、ちょっと危うい…" }
};
// 見比べの対象になる「未購入・通常販売・見本あり」の服なら見本を返す（それ以外は null）。
function _scmSwatchOf(o) {
  try {
    if (!o || outfitOwned(o) || _scmGated(o) || !o.acquire || o.acquire.price == null) return null;
    return SCM_SWATCH[o.id] || null;
  } catch (e) { return null; }
}
// ★試着室の見比べ（批評2026-12-06「買う前に悩める売り場に」）：未購入の服を選んだら、
//   左＝いま着ている服の立ち絵／右＝選んだ服のシルエットを配色見本で塗ったもの＋生地の一言、下にミミの短評。
//   全身絵は買うまで伏せたまま（塗りは型抜きの帯だけ）。購入・着替えの流れ・値段・解放条件は触らない。表示だけ。
function _scmCompareHtml(sel, wornId, expr) {
  const s = _scmSwatchOf(sel); if (!s) return "";
  const worn = outfitById(wornId);
  const wSrc = outfitImg(wornId, expr), wFb = outfitImg(wornId, "smile");
  const sSrc = outfitImg(sel.id, "smile");
  const ws = worn && SCM_SWATCH[worn.id];
  const chips = c => `<span class="scm-sw-chips">${c.map(x => `<i style="background:${x}"></i>`).join("")}</span>`;
  const paint = `linear-gradient(180deg,#3b3632 0 21%,${s.c[0]} 21% 56%,${s.c[1]} 56% 80%,${s.c[2]} 80% 100%)`;
  return `<div class="scm-cmp">` +
    `<div class="scm-cmp-col now"><span class="scm-cmp-k">いま着ている</span>` +
      `<div class="scm-cmp-img"><img alt="" src="${wSrc}" onerror="this.onerror=null;this.src='${wFb}'"></div>` +
      `<b class="scm-cmp-nm">${worn ? worn.name : ""}</b>` +
      (ws ? `<div class="scm-cmp-sw">${chips(ws.c)}</div>` : `<div class="scm-cmp-sw"><small>着なれた一着</small></div>`) +
    `</div>` +
    `<div class="scm-cmp-vs">${_scmGi("refresh", "⇄")}</div>` +
    `<div class="scm-cmp-col next"><span class="scm-cmp-k">色とシルエット</span>` +
      `<div class="scm-cmp-img sil"><img alt="" src="${sSrc}">` +
        `<span class="scm-cmp-paint" style="background:${paint};-webkit-mask-image:url('${sSrc}');mask-image:url('${sSrc}')"></span>` +
        `<span class="scm-cmp-q" aria-label="購入すると着られます">？</span></div>` +
      `<b class="scm-cmp-nm">${_scmName(sel)}</b>` +
      `<div class="scm-cmp-sw">${chips(s.c)}<small>${s.f}</small></div>` +
    `</div>` +
  `</div>` +
  `<div class="scm-cmp-m"><b>ミミ</b>「${s.m}」</div>`;
}
function _scmSwatchHtml(o) {
  try {
    if (!o || outfitOwned(o) || _scmGated(o) || !o.acquire || o.acquire.price == null) return "";
    const s = SCM_SWATCH[o.id]; if (!s) return "";
    return `<div class="scm-swatch"><span class="scm-sw-chips">${s.c.map(c => `<i style="background:${c}"></i>`).join("")}</span>` +
      `<span class="scm-sw-f">${s.f}</span></div><div class="scm-sw-m">ミミ「${s.m}」</div>`;
  } catch (e) { return ""; }
}
var _mallFilter = "all";        // all / new / locked / owned
var _scmHeroTimer = null;       // ヒーロー自動送りのタイマー

// ── モールへ入るときの読み込み画面 ────────────────────────────────
// ★なぜ要るか
//   モールは試着室の大きな立ち絵＋衣装カード37枚を一度に並べる。描画は
//   一瞬で終わるが画像は後から流れ込むので、入った直後は絵が虫食いのまま
//   になる（着替えビューアから入ると特に目立つ＝ユーザー指摘）。
//   主役の絵だけ先に読み終えてから見せる。カードは lazy のままでよい。
//
// ★止まらない作りにすること。読めない絵があっても必ず先へ進む
//   （上限時間で打ち切り／例外は握って通す）。レース側と同じ約束。
const MALL_LOAD_MIN_MS = 260;    // これ未満だと一瞬光って逆に目障り
const MALL_LOAD_MAX_MS = 2600;   // これを過ぎたら待たずに見せる
function showMallLoading(host, onReady) {
  let done = false;
  const go = () => {
    if (done) return; done = true;
    const w = host.querySelector(".mallload"); if (w) w.remove();
    try { onReady(); } catch (e) { /* 描画で落ちても画面は戻す */ }
  };
  try {
    const box = document.createElement("div");
    box.className = "mallload";
    box.innerHTML =
      '<div class="mallload-in">' +
        '<div class="mallload-ic">' + _scmGi("bag", "🛍️") + '</div>' +
        '<div class="mallload-ttl">ショッピングモール</div>' +
        '<div class="mallload-bar"><i></i></div>' +
        '<div class="mallload-note">試着室を用意しています……</div>' +
      '</div>';
    host.appendChild(box);

    // 先に読むもの＝試着室に出る一枚と、その予備（表情違いで失敗したとき用）
    const sel = (typeof outfitById === "function")
      ? outfitById(state.ui.mallSel || (typeof currentOutfitId === "function" ? currentOutfitId() : null)) : null;
    const srcs = [];
    if (sel && typeof outfitImg === "function") {
      srcs.push(outfitImg(sel.id, (state.ui && state.ui.mallExpr) || "smile"));
      srcs.push(outfitImg(sel.id, "smile"));
    }
    const uniq = srcs.filter((s, i) => s && srcs.indexOf(s) === i);
    if (!uniq.length) { setTimeout(go, MALL_LOAD_MIN_MS); return; }

    let left = uniq.length;
    const one = () => { if (--left <= 0) setTimeout(go, MALL_LOAD_MIN_MS); };
    uniq.forEach(s => {
      const im = new Image();
      im.onload = one; im.onerror = one;     // 読めなくても数を減らす＝止まらない
      im.src = s;
      if (im.complete) one();                // 既に持っている絵は即座に消化
    });
    setTimeout(go, MALL_LOAD_MAX_MS);        // 保険：何があっても開く
  } catch (e) { go(); }
}

function renderMall() {
  if (typeof mallUnlocked === "function" && !mallUnlocked()) {
    renderHome();
    // ★ロック案内で章題（＝未登場の顧問名）は出さない。予告は「第N話を読むと開放」までに留める。
    // 解禁条件の文は chapterUnlockHint（data_assets.js・実績ゲートの正本）から引く＝化石テキスト防止。
    const _need = (typeof buniqroPrice === "function") ? buniqroPrice() : 2000;
    const _have = (state.player && state.player.maxCoinsReached) || 0;
    if (typeof rpgGiStyle === "function") rpgGiStyle();
    if (typeof showInfoPopup === "function") showInfoPopup(_scmE("🛍️ ショッピングモール"),
      `<div class="mm-row"><span class="mm-ic">${_scmGi("lock", "🔒")}</span><div><b>まだ開いていません</b><small>服が一着買えるだけ稼ぐと開きます（${fmtCoins(_need)}／これまでの最高 ${fmtCoins(_have)}）。</small></div></div>`);
    return;
  }
  // ★読み込み画面はモールへ「入るとき」だけ。モールの中での再描画
  //   （表情切替・フィルタ・着替え）で毎回挟むと、かえって鬱陶しい。
  const entering = state.ui.screen !== "mall";
  state.ui.screen = "mall";
  if (entering) { showMallLoading(beginScreen(), _renderMallBody); return; }
  _renderMallBody();
}

function _renderMallBody() {
  if (window.Dialogue && Dialogue.dismiss) Dialogue.dismiss();
  if (typeof rpgGiStyle === "function") rpgGiStyle();
  // 初訪問＝サケの開店祝いVN（衣装ギフト）。ホームではVNを出さない鉄則のためここで再生（1回だけ）。
  if (typeof playMallIntroVN === "function" && !(state.player.flags || {}).mallIntroSeen) {
    setTimeout(() => { try { playMallIntroVN(); } catch (e) {} }, 500);
  }
  if (typeof recomputeAssets === "function") recomputeAssets(state);
  const app = beginScreen();                 // 上部にゲーム共通の「← ホーム」
  // ★批評2026-12-06：観光（おでかけ→港町・市街のモール）から来た人が、ホームを経由せず街へ戻れるように。
  //   「← ホーム」の隣に置く。島が開いている時だけ（kmGotoSpot が無い／行けない時は地図そのものへ）。
  try {
    const _tb = app.querySelector(".topback");
    const _canTown = typeof renderKonronMap === "function" && (typeof konronMapUnlocked !== "function" || konronMapUnlocked());
    if (_tb && _canTown && !_tb.querySelector(".jl-return")) {
      const tw = el("button", "topback-btn scm-backtown", _scmGi("map", "🏝 ") + "港町へ");
      tw.onclick = () => { if (!(typeof kmGotoSpot === "function" && kmGotoSpot("mall"))) { if (state.ui.screen !== "konron_map") renderKonronMap(); } };
      _tb.appendChild(tw);
    }
  } catch (e) {}
  const scm = el("div", "scm");              // ライト・ポータル本体

  // ── ① ヘッダー（ロゴ＋線画アイコン） ──
  const head = el("div", "scm-head");
  head.innerHTML = `<div class="scm-logo"><small>せいりゅう ショッピングセンター</small><b>MIMI&nbsp;<span>MALL</span></b></div>`;
  const hic = el("div", "scm-headic");
  const sBtn = el("button", "scm-hbtn"); sBtn.innerHTML = _scmIcon("search"); sBtn.title = "さがす"; sBtn.onclick = () => _scmSearch();
  const cBtn = el("button", "scm-hbtn scm-hcoins"); cBtn.innerHTML = `${_scmIcon("clock")}<b>${_scmE("🪙")}${(typeof fmtCoins === "function") ? fmtCoins(state.player.coins || 0) : (state.player.coins || 0)}</b>`;
  cBtn.title = "おさいふ・モールの遊び方"; cBtn.onclick = () => _scmHelp();
  hic.appendChild(sBtn); hic.appendChild(cBtn);
  head.appendChild(hic);
  scm.appendChild(head);

  // ── はじめての一着（まだ持っていないあいだだけ・いちばん上）──
  //   ★モールに入ると、特集のカルーセル・6つの入口・試着室・ショップ・サービスが並び、最初の一着（第2話のカギ）が
  //     その中に埋もれていた（Codex の通し試験「最初の一着を買いたい段階で、売り場全体の案内を先に見せすぎる」）。
  //     ホームの札から来た人は試着室まで運ばれるが、解放の帯やおでかけから入った人はいちばん上に着く。
  //   ★絵は出さない（未購入の服はシルエットのまま＝ユーザー決裁）。名前・値段・あといくらか・試着室への一押しだけ。
  //   ★買ったら消える。ほかの入口の並びは変えていない。
  try {
    const _first = (typeof outfitById === "function") ? outfitById("buniqro") : null;
    if (_first && !outfitOwned(_first) && _first.acquire && _first.acquire.price != null) {
      const _pr = _first.acquire.price, _co = state.player.coins || 0, _poor = _co < _pr;
      const fc = el("button", "scm-first" + (_poor ? " poor" : ""));
      fc.innerHTML =
        `<span class="scm-first-k">はじめての一着</span>` +
        `<span class="scm-first-nm">${_scmName(_first)}</span>` +
        `<span class="scm-first-p"><b>${fmtCoins(_pr)}</b><small>${_poor ? "あと " + fmtCoins(_pr - _co) : "いま買えます"}</small></span>` +
        `<span class="scm-first-go">試着室へ ▸</span>`;
      fc.onclick = () => { state.ui.mallSel = "buniqro"; renderMall(); setTimeout(() => _scmScrollTo(".scm-fit"), 30); };
      scm.appendChild(fc);
    }
  } catch (e) {}

  // ── ② ヒーロー・カルーセル（自動送り） ──
  scm.appendChild(_scmHero());
  if (typeof appendIslandLifePlace === "function") appendIslandLifePlace(scm, "mall");

  // ── ③ アイコンメニュー（3列・線画） ──
  const cats = [
    { ic: "shop", lb: "ショップ", go: () => _scmScrollTo(".scm-shops") },
    { ic: "hanger", lb: "試着室", go: () => _scmScrollTo(".scm-fit") },
    { ic: "floor", lb: "フロアガイド", go: () => { if (typeof renderMallRpg === "function") renderMallRpg(); } },
    { ic: "tag", lb: "新着", go: () => { _mallFilter = "new"; renderMall(); setTimeout(() => _scmScrollTo(".scm-shops"), 30); } },
    { ic: "lock", lb: "特別な服", go: () => { _mallFilter = "locked"; renderMall(); setTimeout(() => _scmScrollTo(".scm-shops"), 30); } },
    { ic: "service", lb: "サービス", go: () => _scmScrollTo(".scm-service") }
  ];
  const grid = el("div", "scm-cats");
  cats.forEach(c => {
    const b = el("button", "scm-cat");
    b.innerHTML = `<span class="scm-cat-ic">${_scmIcon(c.ic)}</span><span class="scm-cat-lb">${c.lb}</span>`;
    b.onclick = c.go;
    grid.appendChild(b);
  });
  scm.appendChild(grid);

  scm.appendChild(_scmFitting());     // ④ 試着室
  scm.appendChild(_scmShops());       // ⑤ ショップ
  scm.appendChild(_scmService());     // ⑥ サービス・案内（オレンジ角丸ピル＝小ネタ）
  if (broadcastOn()) scm.appendChild(_scmSnsTab());      // SNS 縦タブ（右端）

  app.appendChild(scm);
  _scmBottomNav();                    // ⑦ 下部オレンジナビ＝body直下にfixedで設置（.scmのtransform外でfloatさせる・beginScreenで掃除）
  // ★ホームの目標の札から来たとき（goals.js firstOutfit.go）は、目当ての一着の試着室まで送る。1回きり。
  if (state.ui._mallFocusFit) {
    state.ui._mallFocusFit = false;
    setTimeout(() => { try { if (state.ui.screen === "mall") _scmScrollTo(".scm-fit"); } catch (e) {} }, 80);
  }
}

// ヒーロー：横スクロール・カルーセル＋ドット＋自動送り（操作後はしばらく停止）。
function _scmHero() {
  const banners = [
    { cls: "b-adv", k: "🏬", t: "巨大モール大冒険", s: "1Fから屋上まで、冒険して衣装をGET", go: () => { if (typeof renderMallRpg === "function") renderMallRpg(); } },
    { cls: "b-new", k: "✨", t: "新作コーデ、入荷中", s: "きょうの気分の一着を見つけよう", go: () => { _mallFilter = "new"; renderMall(); setTimeout(() => _scmScrollTo(".scm-shops"), 30); } },
    { cls: "b-vip", k: "👑", t: "特別な一着", s: "総資産で解放される、名品コーデも", go: () => { _mallFilter = "locked"; renderMall(); setTimeout(() => _scmScrollTo(".scm-shops"), 30); } }
  ];
  const wrap = el("div", "scm-hero");
  const track = el("div", "scm-hero-track");
  banners.forEach(b => {
    const card = el("button", "scm-banner " + b.cls);
    card.innerHTML = `<span class="scm-banner-k">${_scmE(b.k)}</span><span class="scm-banner-tx"><b>${b.t}</b><small>${b.s}</small></span><span class="scm-banner-go">▶</span>`;
    card.onclick = b.go;
    track.appendChild(card);
  });
  wrap.appendChild(track);
  const dots = el("div", "scm-dots");
  banners.forEach((_, i) => { const d = el("span", "scm-dot" + (i === 0 ? " on" : "")); dots.appendChild(d); });
  wrap.appendChild(dots);
  track.addEventListener("scroll", () => {
    const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    [].forEach.call(dots.children, (d, j) => d.classList.toggle("on", j === i));
  });
  // 自動送り（4秒ごと・操作後6秒は休む・要素が消えたら自停止）。
  if (_scmHeroTimer) { clearInterval(_scmHeroTimer); _scmHeroTimer = null; }
  let _lastTouch = 0;
  const _bump = () => { try { _lastTouch = (window.performance && performance.now) ? performance.now() : 0; } catch (e) { _lastTouch = 0; } };
  track.addEventListener("pointerdown", _bump);
  _scmHeroTimer = setInterval(() => {
    if (!document.body.contains(track)) { clearInterval(_scmHeroTimer); _scmHeroTimer = null; return; }
    const now = (window.performance && performance.now) ? performance.now() : (_lastTouch + 99999);
    if (now - _lastTouch < 6000) return;
    const i = (Math.round(track.scrollLeft / Math.max(1, track.clientWidth)) + 1) % banners.length;
    track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" });
  }, 4000);
  return wrap;
}

// 試着室：選択中の衣装を大きく＋表情切替＋情報＋CTA。
function _scmFitting() {
  const worn = currentOutfitId();
  if (!state.ui.mallSel || !OUTFITS.some(o => o.id === state.ui.mallSel)) state.ui.mallSel = worn;
  if (!state.ui.mallExpr) state.ui.mallExpr = "smile";
  const sel = outfitById(state.ui.mallSel);
  const owned = outfitOwned(sel);
  const isWorn = sel.id === worn;

  const sec = el("div", "scm-fit");
  sec.appendChild(_scmSecTitle("試着室", "FITTING ROOM"));
  const withAya = state.player.islandLife?.active?.routeId === "style";
  if (withAya) {
    const rack = el("div","jl-rack");
    const prompt = el("b",null,"手持ちの服で、アヤと試着");
    sec.appendChild(prompt);
    for (const o of OUTFITS.filter(o => outfitOwned(o))) {
      const pick = el("button","","");
      pick.type = "button";
      pick.setAttribute("aria-pressed",String(o.id === sel.id));
      pick.innerHTML = '<img alt="" src="' + outfitImg(o.id,"default") + '"><span>' +
        (o.id === worn ? "着用中　" : "") + _scmName(o) + '</span>';
      pick.onclick = () => {
        state.ui.mallSel = o.id;
        renderMall();
        _scmScrollTo(".scm-fit");
      };
      rack.appendChild(pick);
    }
    sec.appendChild(rack);
  }
  const card = el("div", "scm-fit-card");
  const stage = el("div", "scm-fit-stage");
  // 未購入の通常販売品は「いまの服 ⇄ 選んだ服」の見比べ（表情は左のいまの服に効く）。それ以外は従来の大きな一枚。
  const _cmpH = (!owned && !isWorn) ? _scmCompareHtml(sel, worn, state.ui.mallExpr) : "";
  if (_cmpH) {
    const cmp = el("div", "scm-fit-cmpwrap");
    cmp.innerHTML = _cmpH;
    stage.appendChild(cmp);
  } else {
    const img = el("div", "scm-fit-img" + (owned ? "" : " silhouette"));
    const _src = outfitImg(sel.id, state.ui.mallExpr), _fb = outfitImg(sel.id, "smile");
    img.innerHTML =
      `<img alt="${_scmName(sel)}" src="${_src}" onerror="this.onerror=null;this.src='${_fb}'">` +
      (isWorn ? `<span class="scm-badge worn">着用中</span>` : (owned ? `<span class="scm-badge owned">所持</span>` : `<span class="scm-badge lock">${_scmGi("lock", "🔒")}</span>`)) +
      (owned ? "" : `<span class="scm-silq">？</span>`);
    stage.appendChild(img);
  }
  const seg = el("div", "scm-expr");
  // 表情えらび：絵文字の顔ではなく、ミミ本人の顔（いま着ている衣装の立ち絵から切り出し）を並べる。
  const _exN = { default: "ふつう", smile: "にっこり", happy: "わくわく", panic: "あせり" };
  [["default", "🙂"], ["smile", "😊"], ["happy", "🌟"], ["panic", "💦"]].forEach(([k, lb]) => {
    const _fs = (typeof mimiAvatarStyle === "function") ? mimiAvatarStyle(k) : "";
    const b = el("button", "scm-expr-b" + (_fs ? " face" : "") + (state.ui.mallExpr === k ? " on" : ""), _fs ? `<span class="scm-expr-face" style="${_fs.replace(/"/g, "&quot;")}"></span>` : lb);
    b.title = _exN[k]; b.setAttribute("aria-label", "表情：" + _exN[k]);
    b.onclick = () => { state.ui.mallExpr = k; renderMall(); setTimeout(() => _scmScrollTo(".scm-fit"), 20); };
    seg.appendChild(b);
  });
  stage.appendChild(seg);
  card.appendChild(stage);

  const info = el("div", "scm-fit-info");
  let acq;
  if (sel.acquire.free) acq = "いつでも着られる基本衣装";
  else if (sel.acquire.price != null) acq = owned ? "購入済み" : `価格 <b>${fmtCoins(sel.acquire.price)}</b>`;
  else if (sel.acquire.assets != null) acq = owned ? "解放済み" : `総資産 <b>${fmtCoins(sel.acquire.assets)}</b> で解放`;
  else if (sel.acquire.travel) acq = owned ? "旅の証（獲得済み）" : _scmE("📔 旅ノートで<b>全エリア制覇</b>すると手に入る");   // ★T3
  else if (sel.acquire.epilogue) acq = owned ? "決戦の装束（授かった）" : _scmE("⚔️ 終章、島のみんなから<b>贈られる</b>一着");   // 竜帝の戴冠衣＝買えない
  else acq = "";
  info.innerHTML = `<div class="scm-fit-nm">${_scmName(sel)}</div><div class="scm-fit-fl">${_scmFlavor(sel)}</div>${_cmpH ? "" : _scmSwatchHtml(sel)}<div class="scm-fit-acq">${acq}</div>`;
  // ★衣装ミッション＋ご褒美CG：達成していれば開けてから、ミッション列を差し込む（持っている衣装だけ）
  try {
    if (typeof costumeMissionCheck === "function") costumeMissionCheck(sel.id);
    var _cmH = (typeof costumeMissionHtml === "function") ? costumeMissionHtml(sel.id) : "";
    if (_cmH) { var _cmB = el("div", "cm-wrap"); _cmB.innerHTML = _cmH;
      var _cmO = _cmB.querySelector(".cm-open");
      if (_cmO) _cmO.onclick = function () { costumeCgOpen(_cmO.getAttribute("data-cg")); };
      info.appendChild(_cmB); }
  } catch (e) {}
  const cta = el("div", "scm-fit-cta");
  if (isWorn) {
    cta.appendChild(el("div", "scm-worn", "✓ いま着ています"));
    // ★2026-12-11 はじめての一着で第2話が開いたら、ここで渡す（財布が空のホームでは「無心」が先に立ち、章の公開が隠れていた＝Codex 指摘）。
    try {
      if (typeof chapterAvailable === "function" && typeof chapterRead === "function" && chapterAvailable("2") && !chapterRead("2")) {
        cta.appendChild(el("div", "scm-chapter-new", "📖 第2話が公開されました"));
        const rb = el("button", "scm-btn primary", "この服で夜市へ　・　第2話");
        rb.onclick = () => { if (typeof renderStoryChapter === "function") renderStoryChapter("2"); };
        cta.appendChild(rb);
      } else if (sel.id === "buniqro" && typeof chapterDestination === "function" && !chapterRead("2")) {
        const route = chapterDestination();
        if (route?.id === "2") {
          const n = 3 - (state.player.completedRaces || 0);
          cta.appendChild(el("div","scm-chapter-new", n > 0 ? "第２話の夜市まで、あと" + n + "戦" : route.label));
          const rb = el("button","scm-btn primary", route.type === "race" ? "この服でレースへ" : route.label);
          rb.onclick = route.go;
          cta.appendChild(rb);
        }
      }
    } catch (e) {}
    if (withAya && state.player.islandLife.active.experience) {
      const tell = el("button","scm-btn primary", "アヤに感想を話す");
      tell.onclick = () => document.querySelector(".scm .island-life")?.scrollIntoView({block:"center"});
      cta.appendChild(tell);
    }
    const hb = el("button", "scm-btn ghost", _scmE("🏠 ホームで見る")); hb.onclick = () => renderHome();
    cta.appendChild(hb);
  } else if (owned) {
    const wb = el("button", "scm-btn primary", "この服に着替える");
    wb.onclick = () => { wearOutfit(sel.id); if (window.Sfx) Sfx.play("click"); if (window.Dialogue && window.DLG) Dialogue.play(DLG.outfit(sel)); _scmAfterWear(); };
    cta.appendChild(wb);
  } else if (sel.acquire.price != null) {
    const poor = (state.player.coins || 0) < sel.acquire.price;
    const bb = el("button", "scm-btn primary" + (poor ? " poor" : ""), `${_scmGi("cart", "🛒 ")}${fmtCoins(sel.acquire.price)} で購入して着る`);
    bb.onclick = () => {
      const r = buyOutfit(sel.id);
      if (r.ok) {
        wearOutfit(sel.id); if (window.Sfx) Sfx.play("coin");
        // はじめての一着（ブニクロ普段着）だけは、買った瞬間の反応を別に持つ（data_dialogue.js firstOutfit）。
        const _firstBuy = sel.id === "buniqro" && window.DLG && typeof DLG.firstOutfit === "function";
        if (window.Dialogue && window.DLG) Dialogue.play(_firstBuy ? DLG.firstOutfit(state.player.coins || 0, sel.acquire.price) : DLG.outfit(sel));
        // ホームに戻ったときの一言（ui_home.js homeWalletLine）。買った服を着て帰ってくる＝服と財布の両方に触れる。
        try { const _lf = state.player.coins || 0; state.ui._walletEvt = { k: "bought", left: _lf, thin: _lf < sel.acquire.price * 0.3, at: (state.player.completedRaces || 0) }; } catch (e) {}
        _scmAfterWear();
      }
      else if (r.reason === "poor") flashShareToast(`🪙 コインが足りません（あと ${fmtCoins(sel.acquire.price - (state.player.coins || 0))}）`);
    };
    if (poor) {
      const owing = sel.acquire.price - (state.player.coins||0);
      const sale = typeof kikoPayday==="function" && kikoPayday();
      bb.classList.remove("poor");
      if(sale) {
        bb.classList.add("scm-from-copy");
        bb.textContent="紀行の売上 ＋"+fmtCoins(sale.bonus)+" を確認する";
        bb.onclick=()=>showLoginBonus(kikoPayday(),{
          label:"受け取ってこの服に戻る",
          note:"受取後 "+fmtCoins((state.player.coins||0)+sale.bonus)+"　／　服の価格 "+fmtCoins(sel.acquire.price),
          go:()=>{state.ui.mallSel=sel.id;_scmAfterWear();}
        });
      }else{
        const hungry=typeof hungryNeedsMeal==="function" && hungryNeedsMeal();
        const broke=typeof playerBroke==="function" && playerBroke();
        bb.textContent=broke?"ホームで立て直す":hungry?"次に走る前に、ごはんを食べる":"レースを選ぶ";
        bb.onclick=()=>{ if(broke)renderHome();else if(hungry)renderMeals();else renderRaceSelect(); };
      }
      cta.appendChild(el("div","scm-fit-after thin","この服まであと "+fmtCoins(owing)+" コイン"));
    }
    cta.appendChild(bb);
    // ★買う前に、払ったあとのお財布を言う（2026-11-13）。「ほぼ全財産を使う」という選択を、押す前から自分のことにする
    //   （Codex の通し試験：1,600→100 の重さを、こちらが計算して作っていた）。所持コインと値段を読むだけ。
    if (!poor) {
      const _left = (state.player.coins || 0) - sel.acquire.price;
      cta.appendChild(el("div", "scm-fit-after" + (_left < sel.acquire.price * 0.3 ? " thin" : ""),
        `買うと、お財布は <b>${fmtCoins(_left)}</b> コインに`));
    }
  } else if (sel.acquire.assets != null) {
    cta.appendChild(el("div", "scm-lockmsg", `${_scmGi("lock", "🔒 ")}総資産 ${fmtCoins(sel.acquire.assets)} で解放`));
  }
  info.appendChild(cta);
  card.appendChild(info);
  sec.appendChild(card);
  return sec;
}

// ショップ：衣装を画像カードで一覧（フィルタチップつき）。
function _scmShops() {
  const sec = el("div", "scm-shops");
  sec.appendChild(_scmSecTitle(_mallFilter === "new" ? "新着" : _mallFilter === "locked" ? "特別な服" : _mallFilter === "owned" ? "持っている服" : "ショップ", "SHOP"));
  const chips = el("div", "scm-filter");
  [["all", "すべて"], ["new", "新着"], ["owned", "所持"], ["locked", "特別"]].forEach(([k, lb]) => {
    const c = el("button", "scm-chip" + (_mallFilter === k ? " on" : ""), lb);
    c.onclick = () => { _mallFilter = k; renderMall(); setTimeout(() => _scmScrollTo(".scm-shops"), 20); };
    chips.appendChild(c);
  });
  sec.appendChild(chips);

  const worn = currentOutfitId();
  let list = OUTFITS.slice();
  // 「新着」＝まだ持っていない・コインで買える服を、新しく入った順（OUTFITSの後ろほど新しい）に。
  //   旧＝全件を逆順に並べるだけで、持っている服も混ざり「新着」になっていなかった。
  if (_mallFilter === "new") list = list.filter(o => !outfitOwned(o) && !_scmGated(o) && o.acquire && o.acquire.price != null).reverse();
  else if (_mallFilter === "owned") list = list.filter(o => outfitOwned(o));
  // 「特別」＝買えない服（総資産で解放／旅の証／終章の装束）。★travel は登録時に入れ忘れていた。
  else if (_mallFilter === "locked") list = list.filter(o => o.acquire && (o.acquire.assets != null || o.acquire.travel || o.acquire.epilogue));

  const grid = el("div", "scm-grid");
  list.forEach(o => {
    const oOwned = outfitOwned(o);
    const oWorn = o.id === worn;
    const card = el("button", "scm-card" + (oWorn ? " worn" : "") + (oOwned ? "" : " locked") + (o.id === state.ui.mallSel ? " sel" : ""));
    let chip = "";
    if (oWorn) chip = `<span class="scm-cardchip worn">着用中</span>`;
    else if (oOwned) chip = `<span class="scm-cardchip owned">所持</span>`;
    else if (o.acquire.price != null) chip = `<span class="scm-cardchip price">${_scmE("🪙")}${fmtCoins(o.acquire.price)}</span>`;
    else if (o.acquire.assets != null) chip = `<span class="scm-cardchip lock">${_scmGi("lock", "🔒")}</span>`;
    else if (o.acquire.travel) chip = `<span class="scm-cardchip lock">${_scmGi("book", "📔")}</span>`;   // ★T3 旅の証
    else if (o.acquire.epilogue) chip = `<span class="scm-cardchip lock">${_scmGi("swords", "⚔️")}</span>`;  // 竜帝の戴冠衣＝終章のイベント
    card.innerHTML =
      `<div class="scm-card-img${oOwned ? "" : " silhouette"}"><img alt="${_scmName(o)}" src="${outfitImg(o.id, "default")}" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">${chip}</div>` +
      `<div class="scm-card-nm">${_scmName(o)}</div>`;
    card.onclick = () => { state.ui.mallSel = o.id; if (window.Sfx) Sfx.play("click"); renderMall(); setTimeout(() => _scmScrollTo(".scm-fit"), 30); };
    grid.appendChild(card);
  });
  if (!list.length) grid.appendChild(el("div", "scm-empty", _mallFilter === "new" ? "お店の服は、ぜんぶ持っています！" : "該当する服がありません。"));
  sec.appendChild(grid);
  return sec;
}

// サービス・案内：オレンジ角丸ピル（押せる小ネタ）。
function _scmService() {
  const sec = el("div", "scm-service");
  sec.appendChild(_scmServiceTitle());
  const items = [
    { ic: "clock", t: "営業時間・定休日のご案内", go: () => _scmInfo("🕐 営業時間", `<div class="mm-row"><span class="mm-ic">⏰</span><div><b>10:00〜25:00（ミミが起きてる間）</b><small>定休日：なし。配信のない夜もこっそり開いてます。</small></div></div>`) },
    { ic: "service", t: "各種サービスのご案内", go: () => _scmInfo("🛎 サービス", `<div class="mm-row"><span class="mm-ic">👗</span><div><b>無料の試着・お着替え</b><small>所持している服はいつでも切替OK。何度でも無料。</small></div></div><div class="mm-row"><span class="mm-ic">🎁</span><div><b>ラッピング</b><small>……は、ありません。ぜんぶ自分で着ます！</small></div></div>`) },
    // ★門番：ポロは発見（単勝2勝目）まで名前も「泣き虫」も出さない＝出会う前に命名オチを潰さない。fail-closed。
    { ic: "smile", t: "お子さま連れのお客さま", go: () => _scmInfo("😊 お子さま連れ",
        ((typeof poroFound === "function" && poroFound())
          ? `<div class="mm-row"><span class="mm-ic">🐉</span><div><b>泣き虫竜ポロも大歓迎</b><small>はぐれたら、たぶん試着室で泣いてます。</small></div></div>`
          : `<div class="mm-row"><span class="mm-ic">🐉</span><div><b>仔竜連れ、大歓迎です</b><small>はぐれたら、たぶん試着室で泣いてます。</small></div></div>`)) },
    { ic: "search", t: "館内のおとしもの", go: () => _scmInfo("🔍 おとしもの", `<div class="mm-row"><span class="mm-ic">🎫</span><div><b>外れ馬券、たくさん届いてます</b><small>心当たりのある方は……まあ、そっとしておきましょう。</small></div></div>`) },
    { ic: "paw", t: "ペット同伴のお客さま", go: () => _scmInfo("🐾 ペット同伴", `<div class="mm-row"><span class="mm-ic">🐲</span><div><b>竜の同伴、歓迎です</b><small>大きい子は屋上の「大冒険」フロアへどうぞ。</small></div></div>`) },
    { ic: "news", t: "スタッフ募集", go: () => _scmInfo("📣 スタッフ募集", `<div class="mm-row"><span class="mm-ic">🐰</span><div><b>ただいま募集はしておりません</b><small>店員はミミ一人。今日も元気に営業中！</small></div></div>`) }
  ];
  const list = el("div", "scm-pills");
  items.forEach(it => {
    const b = el("button", "scm-pill");
    b.innerHTML = `<span class="scm-pill-ic">${_scmIcon(it.ic)}</span><span class="scm-pill-t">${it.t}</span><span class="scm-pill-go">⌄</span>`;
    b.onclick = it.go;
    list.appendChild(b);
  });
  sec.appendChild(list);
  return sec;
}
function _scmServiceTitle() {
  const t = el("div", "scm-bigtitle");
  t.innerHTML = `<b><span>S</span>ERVICE</b><small>施設案内</small>`;
  return t;
}

// 下部オレンジナビ（中央にMENU・参考サイト準拠）。
function _scmBottomNav() {
  const nav = el("div", "scm-bnav");
  const mk = (ic, lb, go, mid) => {
    const b = el("button", "scm-bnav-b" + (mid ? " mid" : ""));
    b.innerHTML = mid ? `<span class="scm-bnav-mid">${_scmIcon("menu")}</span><span class="scm-bnav-lb">MENU</span>`
      : `<span class="scm-bnav-ic">${_scmIcon(ic)}</span><span class="scm-bnav-lb">${lb}</span>`;
    b.onclick = go;
    return b;
  };
  nav.appendChild(mk("shop", "ショップ", () => _scmScrollTo(".scm-shops")));
  nav.appendChild(mk("floor", "フロアガイド", () => { if (typeof renderMallRpg === "function") renderMallRpg(); }));
  nav.appendChild(mk(null, "MENU", () => _scmScrollTo(".scm-head") || window.scrollTo({ top: 0, behavior: "smooth" }), true));
  nav.appendChild(mk("flag", "イベント", () => _scmScrollTo(".scm-hero")));
  nav.appendChild(mk("news", "ニュース", () => _scmNews()));
  var old = document.getElementById("scm-bnav-host"); if (old) old.remove();
  nav.id = "scm-bnav-host";
  document.body.appendChild(nav);   // body直下＝.scmのtransformの影響を受けず viewport基準でfloat
}
function _scmSnsTab() {
  const t = el("button", "scm-snstab", "S<br>N<br>S");
  t.title = "SNSを見る";
  t.onclick = () => { if (typeof renderSns === "function") renderSns(); };
  return t;
}

function _scmSecTitle(jp, en) { const t = el("div", "scm-sectitle"); t.innerHTML = `<b>${jp}</b><small>${en}</small>`; return t; }

// さがす（衣装名でしぼり込み）。
// ブラウザ標準の prompt はスマホで浮くので、ゲーム内の確認ポップに入力欄を載せる。
function _scmSearch() {
  let inp = null;
  showNavConfirm(_scmGi("search", "🔍"), "衣装名で検索",
    `<input class="scm-search-in" type="search" enterkeyhint="search" placeholder="一部でOK（例：デニム）">`,
    () => _scmSearchRun(inp ? inp.value : ""), "さがす");
  inp = document.querySelector(".navpop .scm-search-in");
  if (inp) {
    inp.focus();
    inp.onkeydown = (e) => { if (e.key === "Enter") { const go = document.querySelector(".navpop .navpop-go"); if (go) go.click(); } };
  }
}
function _scmSearchRun(q) {
  const key = String(q).trim();
  if (!key) { _mallFilter = "all"; renderMall(); return; }
  const hit = OUTFITS.find(o => o.name.indexOf(key) >= 0);
  if (hit) { state.ui.mallSel = hit.id; _mallFilter = "all"; renderMall(); setTimeout(() => _scmScrollTo(".scm-fit"), 30); }
  else _scmInfo("🔍 検索", `<div class="mm-row"><span class="mm-ic">😅</span><div><b>「${key.replace(/[&<>"']/g, "")}」は見つかりませんでした</b><small>別のキーワードでどうぞ。</small></div></div>`);
}
function _scmNews() {
  const newest = OUTFITS.slice(-4).reverse();
  const rows = newest.map(o => `<div class="mm-row"><span class="mm-ic">🆕</span><div><b>${_scmName(o)}</b><small>${_scmFlavor(o)}</small></div></div>`).join("");
  _scmInfo("📰 ショップニュース", rows + `<div class="mm-row"><span class="mm-ic">🛍️</span><div><b>新作、続々入荷中！</b><small>「新着」フィルタからどうぞ。</small></div></div>`);
}
function _scmInfo(title, html) { if (typeof rpgGiStyle === "function") rpgGiStyle(); if (typeof showInfoPopup === "function") showInfoPopup(_scmE(title), _scmE(html)); }
function _scmHelp() {
  _scmInfo("🛍️ MIMI MALL の遊び方",
    `<div class="mm-row"><span class="mm-ic">🪙</span><div><b>おさいふ ${fmtCoins(state.player.coins || 0)}</b><small>服はコインで購入。着替えは何度でも無料。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">👤</span><div><b>未購入はシルエット</b><small>買うと姿が見られる。集める楽しみ！</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">🏬</span><div><b>フロアガイド＝巨大モール大冒険</b><small>1Fから屋上まで冒険して衣装GET。お土産は所持コインで買えます。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">🏁</span><div><b>レースには影響しません</b><small>見た目だけのお楽しみ（着順・配当は不変）。</small></div></div>`);
}
