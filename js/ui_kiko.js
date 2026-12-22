// =========================================================================
// ui_kiko.js — 📖『ドラゴンレース紀行』ブログ ＋ 📱メディアハブ（2026-07-30・柱A/IA再編）
// =========================================================================
// 紀行＝サケに勧められてミミが書く、島の見聞録の連載。原稿は編集部へ送り、島の外の人が買って読む。
//   スマホを持つ前（第4話まで）：読者の声は編集部に届いたはがき、あゆみは自分の手帖。
//   スマホを持ったあと：はじめて投稿・フォロワー・@名の返信が出る。境目は broadcastOn() ひとつ。
//   ★投稿、フォロワー、ハッシュタグ、いいねの類を、スマホより前の画面に出さない。
// メディアの三面：📖 紀行＝書く（収入源）／🎬 物語＝撮られる／📱 Pyogram＝流れる（スマホのあと）
// 記事・数字はすべて既存データの流用（MEALS.react/note・DRAGON_LORE・KONRON_*・collectionScoreParts）。
// ★完全に表示専用＝レースの着順・オッズ・配当には一切非干渉（[[race-math-immutable]]）。
// 正本：docs/KIKO_READER_IA_REDESIGN.md §4。
// =========================================================================

function _kikoOnline() { return typeof broadcastOn === "function" && broadcastOn(); }
// 分類の札。#を付けるのは、ネットに出すようになってから。
function _kikoTag(tag) { return (_kikoOnline() ? "#" : "") + tag; }
function _kikoTagLine(tag) { return _kikoOnline() ? "#" + tag + " #崑崙島 #ドラゴンレース" : tag; }
// 手帖やはがきには、携帯の絵文字を残さない。
function _kikoInk(t) { return String(t).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/ +$/gm, "").trim(); }
// 読者の声。スマホの前は、編集部がまとめて送ってくれるはがき。あとは記事への返信。
function _kikoVoices(cs) {
  const net = _kikoOnline();
  return `<div class="kiko-cmt-h">${gi(net ? "comment" : "mail")}${net ? "読者から" : "編集部に届いたはがき"}</div>` + cs.map(c =>
    `<div class="kiko-cmt${net ? "" : " card"}">${_kikoAvatar(c)}<div class="kcm-b">` +
      `<div class="kcm-h"><b>${c.n}</b>${net ? `<span>${c.h}</span>` : ""}</div>` +
      `<div class="kcm-t">${net ? c.t : _kikoInk(c.t)}</div>${net ? `<div class="kcm-f">★ ${c.fav}</div>` : ""}</div></div>`).join("");
}

// ── 紀行の始まり ─────────────────────────────────────────────────────
// 書き始めたか。印（kikoStarted）だけでは足りない：2026-12-22 の一時期、画面を開いただけ・お金を受け取っただけで
//   会話なしに印が付いた。まだ一回も書いていない序盤の人には、始まりの場面を見せ直す。
function kikoBegun(p = state.player) {
  const f = p?.flags || {};
  if (f.kikoIntroSeen || p?.shingan?.festival?.active?.issue) return true;
  if (!f.kikoStarted && !getStoryFlag("kikoStarted")) return false;
  return (p.completedRaces || 0) > 3 || (typeof kikoSerialDone === "function" && kikoSerialDone("s01"));
}

// サケに勧められて書き始める場面（タイトル回収）。1回きり。★消さない・縮めない（ユーザーのお気に入り）。
//   入口は二つ：初戦のあとのホーム（ui_home.js の順番の列）と、紀行のタブ。
function playKikoIntro(done) {
  const finish = () => { if (done) done(); };
  if (kikoBegun() || !window.Dialogue?.play) return finish();
  setStoryFlag("kikoStarted", true);
  setStoryFlag("kikoIntroSeen", true);
  Dialogue.play([
    { s: "sake_udada", t: "……おい、ミミ。あんた、飯の味も竜の顔も、一度見たら忘れないだろう。それ、書き留めてみな。旅の見聞録ってやつだ。島の外の連中が、金を払ってでも読みたがる。", bg: "images/bg/first_meeting_gate.webp" },
    ["mimi", "私が、本を……！　た、確かに食べたものは全部言えます。おとといの塩パスタ、麺は太めでした！", "happy"],
    ["sake_udada", "名付けて『ドラゴンレース紀行』だ！"],
    ["mimi", "なるほど、昨今では珍しい、早めのタイトル回収ですね！", "happy"],
    { s: "narrator", t: "こうしてミミは、レースの合間に筆を執ることになった。島でのあらゆる見聞が『紀行』のネタになり、毎日すこしずつ、売上が届く。" }
  ]).then(finish);
}
// 始まりの場面のあとは、第１回の原稿の前へ。
function kikoOpenDraft() {
  renderKiko();
  requestAnimationFrame(() => document.querySelector(".ks-next")?.scrollIntoView({ block: "center" }));
}

// 初めての売上に、その人が書いた一頭の写真を添える。
function kikoFirstIssue(p) {
  if (!p?.completedRaces || p.kikoEarned || !p.flags?.kikoIntroSeen) return "";
  const run = window.FirstFlight?.forArticle(p);
  const image = run ? '<img alt="" src="images/dragons/' + run.id + '.png">' : "";
  const headline = run ? (run.met ? "朝に追いかけた" : run.spoken ? "サケに話した" : "初めて選んだ") + run.name : "はじめてのレース";
  return '<section class="ff-issue"><header><span>島の見聞録　／　文・ミミ</span><b>ミミのドラゴンレース紀行</b></header>' +
    '<div class="ff-issue-photo">' + image + '<b>' + headline + (run ? '<small>' + run.trace + '</small>' : '') + '</b></div>' +
    '<p><strong>ミミ</strong>「わたしの書いたものを、読んでくれた人がいるんですか……！？」</p></section>';
}

// 第１回は実際に見た走りで書く。初戦の券と窓辺で選んだ竜が違っても、どちらも覚えておく。
function kikoFirstParagraphs(ep, p) {
  const run = window.FirstFlight?.forArticle(p);
  const paras = ep.paras.slice();
  if (typeof getStoryFlag !== "function" || !getStoryFlag("_event_fired_debt_intro")) {
    paras[0] = "はじめまして。ミミです。うさぎです。レースを見ているときに耳が立つので、後ろの席の方、先に謝っておきます。";
  }
  if (typeof chapterRead !== "function" || !chapterRead("1")) {
    paras[1] = "島に着いて最初に覚えたのは、レース場への道でした。迷ったら空を見上げるといいです。竜が、同じ方へ飛んでいくので。";
  }
  if (!run) return paras;
  const d = run.name;
  const chaser = run.met ? "朝、港で見上げた竜が出走表にいました。" : run.spoken ? "いちばん気になったのはどの竜かって聞かれて、わたしが指さしたのは、" : "八頭の中で、最初に名前を覚えたのは、";
  const chase = run.mid > run.rank ? "途中まで" + run.mid + "番手。そこから" + (run.mid - run.rank) + "頭も抜いて、" :
    run.mid < run.rank ? "途中まで" + run.mid + "番手。ゴールしたときは" : "ゴールしたときは";
  paras[2] = chaser + d + "です。" + chase + run.rank + "着でした。" +
    (run.betOn ? "わたし、ゴールしたあとも、まだ名前を叫んでたそうです。……耳まで真っ赤です。" :
      "わたし、ずっと「" + d + "、行けーっ！」って。……券を確かめたら、別の子を買ってました。");
  paras[3] = "帰り道、屋台ののれんに『負け飯』と書いてありました。" + (run.hit
    ? "当たり券を見せたら、一人前。隣のお客さんが外れ券を出したら、麺がもうひと玉。……負けました。"
    : "わたしの外れ券を見たおじさんが、何も聞かずに麺をひと玉、足してくれました。あれっ。涙が出る。");
  paras[4] = "隣の人が「次はどの子？」って。わたし、口いっぱいに麺をほおばったまま、出走表に丸をつけました。今度は、指で。" + d + "のところに。……次も出ますよね？";
  if (run.unnamed) {
    paras[2] = (run.spoken ? "師匠に、どの竜が気になったか聞かれました。" : "") +
      "わたしが指をさしたのは、ちっちゃい紫の子です。" + chase + run.rank + "着でした。" +
      "「行けーっ！」のあと、名前を呼びたくて、出走表を裏まで見ました。『" + d + "』。……それ、見たらわかりますっ。";
    paras[4] = "麺を食べおわっても、隣のお客さんと出走表をのぞきこんでました。どなたか、あの子の名前をご存じですか？";
  }
  return paras;
}

// ★見た目だけの追加CSS（2026-12-06・絵文字→線のアイコン）。style.css は別作業と並行のため、ここで一度だけ差し込む。
function _kikoIconCss() {
  if (typeof document === "undefined" || document.getElementById("gi-kiko")) return;
  const st = document.createElement("style"); st.id = "gi-kiko";
  st.textContent =
    ".kiko-chip .kc-ic{display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px;font-size:16px;" +
      "background:linear-gradient(160deg,#fff4f7,#fde3ea);color:#d84e77;box-shadow:inset 0 0 0 1px #f6d3dd}" +
    ".kiko-chip.locked .kc-ic{background:#f4efeb;color:#a99c93;box-shadow:inset 0 0 0 1px #e6dcd4}" +
    ".kiko-chip .kc-n .gi{width:1em;height:1em;vertical-align:-.12em}" +
    ".kcm-av{color:#fff;background:var(--av,#d06a8a);box-shadow:inset 0 0 0 2px rgba(255,255,255,.3),0 1px 2px rgba(60,40,40,.12)}.kcm-av .gi{width:14px;height:14px;vertical-align:0}" +
    ".kiko-post-k .gi,.kiko-cmt-h .gi,.ktw-pin .gi,.ks-next-gain .gi{width:1.1em;height:1.1em;margin-right:3px;vertical-align:-.2em}" +
    ".kiko-score{display:flex;align-items:center;gap:8px}.kiko-score .gi{flex:none;width:18px;height:18px}" +
    ".yt-av{color:#fff}.yt-av .gi{width:22px;height:22px;vertical-align:0}.yt-av.grey{color:#8a8a8a}" +
    ".yt-title .gi{width:1em;height:1em;margin-right:5px;vertical-align:-.14em}" +
    ".ks-need-ic{display:inline-flex;margin-right:5px;opacity:.9}.ks-need-ic .gi{width:1.05em;height:1.05em}" +
    ".mm-ic .gi{vertical-align:-.15em}" +
    // 記事の切り口の札（見出しの頭の絵文字の代わり）＝色の章印＋札の名前
    ".kiko-art-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:22px}" +
    ".kiko-art-hd .kiko-post-k{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".kk-seal{flex:none;display:inline-flex;align-items:center;gap:5px;padding:2px 10px 2px 2px;border-radius:999px;" +
      "background:var(--kt,#eef5f4);color:var(--kc,#2fa89a);font-size:11px;font-weight:900;letter-spacing:.05em;line-height:1;" +
      "box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--kc,#2fa89a) 26%,transparent)}" +
    ".kk-seal i{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;" +
      "background:var(--kc,#2fa89a);color:#fff;font-style:normal;box-shadow:inset 0 0 0 2px rgba(255,255,255,.28)}" +
    ".kk-seal i .gi{width:12px;height:12px;vertical-align:0}" +
    ".kiko-art.fold .kk-seal{transform:scale(.94);transform-origin:right center}" +
    ".kiko-sec .gi{width:1.15em;height:1.15em;margin-right:4px;vertical-align:-.2em}";
  document.head.appendChild(st);
}

// 記事の切り口の札（色の章印＋札の名前）。label は記事の tag＝こちらで決めた固定の語。
function _kikoSeal(h) {
  if (!h) return "";
  return `<span class="kk-seal" style="--kc:${h.c};--kt:${h.t}"><i>${gi(h.ic)}</i><b>${h.label}</b></span>`;
}

// 読者コメントのアバター＝アカウントごとの色の丸＋線のアイコン（2026-12-06・絵文字から置き換え）。
//   知らないアカウントは記号（c.ic）を線のアイコンに引き直し、紀行の桃色で出す。
const _KIKO_AV = {
  "@aya_no_hibi":   { ic: "comment",  c: "#3aa597" },
  "@usamimi_fc":    { ic: "heart",    c: "#e0709a" },
  "@shima_gohan":   { ic: "meal",     c: "#e08a3a" },
  "@oshi_dragon":   { ic: "flame",    c: "#d8544a" },
  "@shima_weather": { ic: "cloudsun", c: "#4a9ad4" },
  "@dragon_news":   { ic: "scroll",   c: "#5d6b86" },
  "@rival_yosou":   { ic: "dragon",   c: "#4f8f5e" }
};
function _kikoAvatar(c) {
  const a = _KIKO_AV[c && c.h];
  const icon = a ? gi(a.ic) : _emo2gi(c && c.ic, "user");
  return `<span class="kcm-av" style="--av:${a ? a.c : "#d06a8a"}">${icon}</span>`;
}

// ── カテゴリ（チップ）＝既存コレクション画面への入口。stat は開けるときだけ数える。──
//   ic＝js/ui_icons.js の gi() の名前（2026-12-06・絵文字から置き換え）。
function _kikoCats() {
  const cats = [];
  // what＝その数が何を数えているか（2026-11-13・Codex 3回め #9：遠出も撮影もしていないのに「島さんぽ 24/33・
  //   フォト日記 49/94」と並び、自分の記録なのか、開いている案内の数なのかが入口で読めなかった）。数え方は変えない。
  const push = (tag, ic, stat, go, locked, lockNote, what) =>
    cats.push({ tag, ic, stat, go, locked: !!locked, lockNote: lockNote || "", what: what || "" });
  // #たべある記（みみしんぼ）
  try { push("たべある記", "soup", `${mealEatenCount()}/${MEALS.length}`, () => renderMeals(), false, "", "食べた皿"); } catch (e) {}
  // #竜ずかん
  try {
    const tot = (typeof _gDexTotal === "function") ? _gDexTotal() : 8;
    const seen = (typeof collectionSeenCount === "function") ? collectionSeenCount() : 0;
    const open = (typeof dexUnlocked !== "function") || dexUnlocked();
    push("竜ずかん", "book", open ? `${seen}/${tot}` : gi("lock"), () => renderCollection(), !open, "はじめて当てると開く", "出会った竜");
  } catch (e) {}
  // #島さんぽ（崑崙ガイドブック）
  try {
    const open = (typeof konronMapUnlocked !== "function") || konronMapUnlocked();
    let g = "", t = 0, o = 0;
    if (open && typeof KONRON_GUIDE !== "undefined" && typeof _kmTotal === "function") {
      KONRON_GUIDE.forEach(c => c.entries.forEach(e => { t++; if (_kmSpotOpen(e)) o++; }));
      g = `${o}/${t}`;
    }
    push("島さんぽ", "map", open ? (g || "→") : gi("lock"), () => renderKonronGuide(), !open, "単勝で一着を当てると開く", "読める案内");
  } catch (e) {}
  // #フォト日記
  try {
    const open = (typeof konronMapUnlocked !== "function") || konronMapUnlocked();
    let g = "";
    if (open && typeof KONRON_SPOTS !== "undefined" && typeof _kmSpotOpen === "function") {
      let t = 0, o = 0;
      Object.keys(KONRON_SPOTS).forEach(id => {
        const s = KONRON_SPOTS[id];
        if (typeof _kmHiddenQuiet === "function" && !_kmHiddenQuiet(id)) return;   // 見つける前の隠しスポットは枚数に入れない
        if (s.photo) { t++; if (_kmSpotOpen(s)) o++; }
        if (s.gourmet) { t++; if (_kmSpotOpen(s)) o++; }
      });
      g = `${o}/${t}`;
    }
    push("フォト日記", "camera", open ? (g || "→") : gi("lock"), () => renderKonronGallery(), !open, "単勝で一着を当てると開く", "見られる写真");
  } catch (e) {}
  // #ひとびと（物語の小イベント＝物語ページ下部）
  try { const s = storyEventsStats(); push("ひとびと", "users", `${s.got}/${s.total}`, () => renderStory(), false, "", "出会った話"); } catch (e) {}
  // #おかいもの（生活資産コレクション）
  try {
    const owned = LIFE_ASSETS.filter(it => isLifeAssetUnlocked(state, it, (state.assets && state.assets.unlockedLifeStages) || 0)).length;
    push("おかいもの", "bag", `${owned}/${LIFE_ASSETS.length}`, () => renderLifeCollection(), false, "", "そろえた物");
  } catch (e) {}
  return cats;
}

// ── ✍️ 今日の更新：集めた記録から1本、ブログ文体の短い記事を自動生成（日替わり・決定的）。──
function _kikoTodaysPost() {
  const day = (typeof _epochDay === "function") ? _epochDay() : 0;
  const posts = [];
  // 食べたもの（MEALS.react＝実食コメントがそのままブログ向きのテンション）
  try {
    MEALS.forEach(m => { if (mealUnlocked(m)) posts.push({
      tag: "たべある記", ic: "soup", c: "#e07a2e", t: "#fdf0e4", title: `${m.name}、たべた！`,
      body: (m.react || "") + (m.note ? `　${m.note}` : "")
    }); });
  } catch (e) {}
  // 竜の断章（スカウトで解禁した伝承＝取材メモとして）
  try {
    const col = state.player.collection || {};
    Object.keys(col).forEach(id => {
      const lv = (col[id] && col[id].loreLv) || 0;
      const lore = (typeof DRAGON_LORE !== "undefined") && DRAGON_LORE[id];
      const d = (typeof DRAGONS !== "undefined") && DRAGONS.find(x => x.id === id);
      if (lv >= 1 && lore && lore[0] && d) posts.push({
        tag: "竜のはなし", ic: "dragon", c: "#4d9a5b", t: "#e9f5eb", title: `${d.name}の取材メモ`, body: lore[0]
      });
    });
  } catch (e) {}
  if (!posts.length) {
    const p = state.player;
    return { tag: "ごあいさつ", ic: "hand", c: "#d0588a", t: "#fcebf2", title: "連載、はじめました！",
      body: `崑崙島でドラゴンレースと暮らしはじめたミミです！ ここまで${p.completedRaces || 0}戦。おいしいもの、はやい竜、ぜんぶ書いていきます。よろしくね！` };
  }
  return posts[((day % posts.length) + posts.length) % posts.length];
}

// ── ✍️ 記事カードの組み立て（kiko_articles.js が書いた記事を紙面にする）──────
//   最新記事は開いた状態、過去記事はタップで開閉。読者コメントは最新＋殿堂だけに付ける
//   （過去記事まで全部に付けると紙面がコメントで埋まって、記事が読めなくなるため）。
function _kikoArtCard(art, opts) {
  opts = opts || {};
  const card = el("div", "kiko-art" + (art.rare ? " rare" : "") + (opts.fold ? " fold" : ""));
  const kicker = opts.kicker || (art.rare ? gi("crown") + "殿堂入りの記事" : gi("notebook") + "最新記事");
  const _kh = (typeof kikoArtHead === "function") ? kikoArtHead(art) : null;
  let html =
    `<div class="kiko-art-hd"><div class="kiko-post-k">${kicker}</div>${_kikoSeal(_kh)}</div>` +
    `<div class="kiko-art-t">${_kh ? _kh.text : art.headline}</div>`;
  const _ph = (typeof kikoArtPhoto === "function") ? kikoArtPhoto(art) : art.photo;
  if (_ph) html += `<div class="kiko-art-ph"><img src="${_ph}" alt="" decoding="async" onerror="this.closest('.kiko-art-ph').remove()"></div>`;
  html += `<div class="kiko-art-b">` + art.paras.map(p => `<p>${p}</p>`).join("") + `</div>`;
  html += `<div class="kiko-post-tags">${_kikoTagLine(art.tag)}` + (art.fans ? `<span class="kiko-art-fans">この記事で 読者 +${art.fans}人</span>` : "") + `</div>`;
  if (opts.comments) {
    const cs = (typeof kikoComments === "function") ? kikoComments(art) : [];
    if (cs.length) {
      html += _kikoVoices(cs);
    }
  }
  card.innerHTML = html;
  if (opts.fold) {
    const t = card.querySelector(".kiko-art-t");
    if (t) t.onclick = () => card.classList.toggle("fold");
  }
  return card;
}

// ── 🐦 あゆみの「◯◯のころ」＝その目標を達成した時期（2026-11-13）──
//   以前は目標が置かれている段（goals.js の phase）をそのまま名乗っていた。「相棒を見つける（2勝）」は
//   第3話の段にあるので、1戦めの直後に達成しても「第3話のころ」と出ていた（通しプレイで発覚）。
//   達成をはじめて見たときに、そのとき読んでいた話を控える（段より先には進めない＝既存のセーブは段か現在の早いほう）。
//   表示のための控えだけ（state.player.kikoAyumi）。目標の判定・報酬には触れない。
function _kikoAyumiWhen(g) {
  let n = g.phase || 1;
  try {
    const p = state.player, rec = (p.kikoAyumi = p.kikoAyumi || {});
    if (rec[g.id] == null) {
      const ch = Math.min(5, Math.max(1, (typeof kurashiChapter === "function") ? kurashiChapter() : 1));
      rec[g.id] = Math.min(g.phase || ch, ch);
      (p.kikoPosted = p.kikoPosted || {})[g.id] = _kikoOnline() ? 1 : 0;   // その場で投稿できたか
      if (typeof saveGame === "function") saveGame();
    }
    n = rec[g.id];
  } catch (e) {}
  const ph = (typeof GOAL_PHASES !== "undefined" && GOAL_PHASES.find(x => x.id === n)) || null;
  return ph ? ph.label.split(" ")[0] : "島のどこか";
}

// ── あゆみの文面。目標id→当時のミミの一言（スマホの前は手帖、あとは投稿として出る）。──
//   声表：短文の畳みかけ・！多め・飯に着地しがち・自分に「おめでとう」と言わない。
//   ★未登場キャラの固有名は書かない（表示側でも goalMasked で二重に防護）。
var _KIKO_TWEETS = {
  firstRace:  "はじめてレース出た！！ 心臓が竜より速く走ってた。おなかすいた。",
  firstHit:   "当たった。当たったよ！？ 記念に屋台で一本追加した🍢",
  firstWin:   "単勝、獲った……！！ 🏆 今日のごはんはおかず二品です",
  firstMeal:  "島のごはん、はじめて食べた。泣いた。おかわりした🍙",
  firstOutfit:"はじめて自分の服買った！！👗 ボロ卒業。姿見の前から動けない",
  readCh2:    "オッズって生き物なんだ……📊 市場、こわい。でもおもしろい",
  changeFit:  "着替えると気分まで替わるの、なんで？👗",
  wideHit:    "単勝とちがう券で当たった！　何着までなら届くか、券種で違うんだね。",
  rankUp:     "上のクラス、行けた🏅 竜の迫力がぜんぜん違う。ごはん食べて出直します",
  readCh3:    "総資産の話を聞いた🏠 暮らしを立てるって、こういうことか……",
  buddy:      "相棒ができました。泣き虫。でも、いちばん強い子🐲",
  lifeTree:   "くらしツリー始めた🌱 生活が積み上がってくの、うれしい",
  oneRoom:    "引っ越した！！🛏️ じぶんの部屋！！ 床で寝ない生活！！",
  meetMakura: "実況の人に会った📣 声だけで景色が見えるのすごい",
  buyPhone:   "スマホ買いました📱 配信、はじめます。手が震えてる",
  fol10k:     "読者が1万人……！？💗 みんな、ほんとにありがとう。今日は勝負めし！",
  dexHalf:    "図鑑、半分埋まった📖 竜はぜんぶ顔がちがう。ぜんぶ好き",
  meetCelestia:"……すごい人に、会った。🌌 世界の天井、見えた気がする",
  scout3:     "新しい土地で3頭も友だちになれた🌋 旅はつづく",
  fol100k:    "3万人。……3万人！？💗💗 島いちばんの予想家、目指します",
  protect:    "この島は、渡さない。ぜったいに。🏝️"
};

// =========================================================================
// 📖 連載「島ぐらし」の紙面（データと進行は kiko_serial.js）
// =========================================================================
function _kikoSecHead(title, sub, extra) {
  const h = el("div", "kk-sec");
  h.innerHTML = `<h2 class="kk-sec-t">${title}</h2>` + (sub ? `<span class="kk-sec-s">${sub}</span>` : "") + (extra || "");
  return h;
}

// 表紙（マストヘッド）。写真の上に題字・著者・読者数を重ねる。
function _kikoMasthead(fol, earned, rd) {
  let cover = "images/konron/island_aerial.webp", coverCap = "崑崙島";
  try {
    for (let i = KIKO_SERIAL.length - 1; i >= 0; i--) {
      if (kikoSerialDone(KIKO_SERIAL[i].id)) { const sp = kikoSerialSpot(KIKO_SERIAL[i]); cover = sp.photo; coverCap = sp.name; break; }
    }
  } catch (e) {}
  const begun = kikoSerialDone("s01") || earned > 0 || !!state.player.kikoArts?.length;
  const _av = (typeof mimiAvatarStyle === "function") ? mimiAvatarStyle() : "";
  const head = el("div", "kk-mast");
  head.innerHTML =
    `<img class="kk-mast-img" src="${cover}" alt="" decoding="async" onerror="this.remove()">` +
    `<div class="kk-mast-shade"></div>` +
    `<div class="kk-mast-in">` +
      `<div class="kk-mast-k">KONRON ISLAND JOURNAL</div>` +
      `<h1 class="kk-mast-t"><span>ミミの</span>ドラゴンレース紀行</h1>` +
      `<div class="kk-mast-by"><span class="kk-av" style="${_av}"></span><span>文・写真　ミミ・パホパホ</span>${begun ? '<span class="kk-live">連載中</span>' : ""}</div>` +
      // 第１回を書く前から「連載中・読者◯人」とは言わない。
      (!begun ? `<div class="kk-mast-st"><span>第１回　これから書くところ</span></div>` : `<div class="kk-mast-st"><span>読者 <b>${fol.toLocaleString("ja-JP")}</b> 人</span><i></i><span>累計売上 <b>${fmtCoins(earned)}</b></span></div>`) +
      (begun && rd ? `<div class="kk-mast-delta">前回から <b>+${rd.diff.toLocaleString("ja-JP")}</b> 人${rd.why ? `（${rd.why}）` : ""}</div>` : "") +
    `</div>` +
    `<span class="kk-mast-cap">表紙：${coverCap}</span>`;
  return head;
}

// 連載のしくみ（？ボタン）。常設の説明は置かず、ここに畳む。
function _kikoSerialHelp() {
  if (typeof showInfoPopup !== "function") return;
  showInfoPopup("連載「島ぐらし」",
    `<div class="mm-row"><span class="mm-ic">${gi("notebook")}</span><div><b>島で暮らす話を、順番に書いていく連載</b><small>全${KIKO_SERIAL.length}回。書いた回は、いつでも読みかえせます。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${gi("map")}</span><div><b>回ごとに「取材先」がある</b><small>条件がそろったら、<u>おでかけ</u>でその場所へ。スポットの画面に「ここで書き上げる」が出ます。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${gi("race")}</span><div><b>コースの回は、そこで走ると書ける</b><small>8つの開催地域それぞれに1回。その地域のレースを走る（回によっては当てる）のが条件です。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${gi("flag")}</span><div><b>1回書いたら、次は1戦走ってから</b><small>書くことは、暮らしのなかでたまっていきます。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${gi("users")}</span><div><b>書くと、読者が増える</b><small>読者が増えるほど、毎日の売上が増えます。レースの勝ち負けには影響しません。</small></div></div>`);
}

// 取材へ出かける（地図のそのスポットを開く）。島へ出られない間は紀行に留まる。
function _kikoGoSpot(spotId) {
  try {
    if (typeof kmGotoSpot === "function" && kmGotoSpot(spotId)) return;
    if (typeof renderKonronMap === "function") renderKonronMap();
  } catch (e) {}
}

// 回を書く → その回を開く（書き上げた直後の演出つき）。
function _kikoWriteAndOpen(id) {
  const ep = (typeof kikoSerialWrite === "function") ? kikoSerialWrite(id) : null;
  if (!ep) return false;
  try { if (window.Sfx) Sfx.play("unlock"); } catch (e) {}
  renderKikoEpisode(ep.id, { fresh: true });
  return true;
}

// 連載の下見も取材当日も、この場で表紙を選べる。選ばない場合は従来どおり。
function kikoMountFrames(node,n) {
  if(!n || n.ep.direct || !KONRON_SPOTS[n.ep.spot]?.photo || typeof pgOpen!=="function")return;
  const {id,spot}=n.ep, place=KONRON_SPOTS[spot];
  const block=el("div","ks-frame");
  node.after(block);
  const label=(frame)=>frame.ja+"　"+"★".repeat(frame.stars);
  const photo=(frame)=>{
    const crop=el("span","ks-frame-img"), img=el("img");
    img.src=place.photo;
    img.alt="";
    img.style.transform=frame.crop;
    crop.append(img);
    return crop;
  };
  function render() {
    const same=(a,b)=>a&&b&&a.key===b.key&&a.stars===b.stars;
    const current=kikoSerialCover(id);
    const last=_kmFraming(spot,"photo",true);
    const best=_kmFraming(spot,"photo");
    block.replaceChildren();
    function change(f) {
      if(!kikoSetSerialCover(id,f)){
        _kmToast("表紙を保存できませんでした。空き容量をご確認ください。");
        return;
      }
      render();
      window.Sfx?.play(f?"unlock":"click");
      block.querySelector("button")?.focus({preventScroll:true});
    }
    if(current){
      const active=el("button","ks-frame-pick is-selected");
      active.append(photo(current),el("span",null,"✓ 第"+n.no+"回の表紙<small>"+label(current)+"　拡大 ›</small>"));
      active.onclick=()=>_kmOpenPhoto(spot,"photo",false,current);
      block.append(active);
    }
    for(const frame of [last,...(same(best,last)?[]:[best])]) {
      if(!frame||same(frame,current))continue;
      const pick=el("button","ks-frame-pick");
      const from=(frame===last?"撮った一枚":"ベスト写真");
      pick.append(photo(frame),el("span",null,from+"を表紙にする<small>"+label(frame)+"</small>"));
      pick.onclick=()=>change(frame);
      block.append(pick);
    }
    const shoot=el("button","ks-frame-shoot",gi("camera")+(last?" 別の構図で撮る":" 第"+n.no+"回の表紙を撮る"));
    shoot.onclick=()=>_kmStartShoot(spot,{serial:id});
    block.append(shoot);
    if(current){
      const remove=el("button","ks-frame-remove","表紙から外す");
      remove.onclick=()=>change(null);
      block.append(remove);
    }
  }
  render();
}

function _kikoSerialSection(app) {
  if (typeof KIKO_SERIAL === "undefined" || typeof kikoSerialNext !== "function") return;
  const total = KIKO_SERIAL.length, done = kikoSerialDoneCount(), nx = kikoSerialNext();
  const d = kikoSerialData();

  const head = _kikoSecHead("連載　島ぐらし", done ? `第${done}回まで ／ 全${total}回` : `全${total}回`,
    `<button class="kk-q" aria-label="連載のしくみ">？</button>`);
  head.querySelector(".kk-q").onclick = _kikoSerialHelp;
  app.appendChild(head);

  // ── 次の取材先 ──
  if (nx) {
    const sp = kikoSerialSpot(nx.ep);
    let spotOpen = !!nx.ep.direct;
    try { if (!spotOpen) spotOpen = konronMapUnlocked() && _kmSpotOpen(KONRON_SPOTS[nx.ep.spot]); } catch (e) { spotOpen = false; }
    const _gainN = (typeof kikoSerialFansFor === "function") ? kikoSerialFansFor(nx.no) : (150 + 50 * nx.no);
    const card = el("div", "ks-next" + (nx.ready ? " ready" : "") + (spotOpen ? "" : " veil"));
    card.innerHTML =
      `<div class="ks-next-ph"><img src="${sp.photo}" alt="" decoding="async" onerror="this.remove()">` +
        `<span class="ks-next-no">第${nx.no}回</span>` +
        (nx.ready ? `<span class="ks-next-flag">${nx.ep.direct ? "書ける" : "取材に行ける"}</span>` : "") + `</div>` +
      `<div class="ks-next-b">` +
        `<div class="ks-next-k">${nx.ep.direct && nx.ready ? "今回の舞台" : nx.ready ? "次の取材先" : "次の取材先（準備中）"}</div>` +
        `<div class="ks-next-pl">${sp.name}${sp.area !== sp.name ? `<small>${sp.area}</small>` : ""}</div>` +
        `<p class="ks-next-memo">${nx.ep.id==="s01" && window.FirstFlight?.forArticle(state.player)?.spoken ? "サケに話した一頭と、帰りに寄った屋台のこと。" : nx.ep.memo}</p>` +
        (nx.needs.length ? `<ul class="ks-need">` + nx.needs.map(t => `<li>${(typeof kikoNeedHtml === "function") ? kikoNeedHtml(t) : t}</li>`).join("") + `</ul>` : "") +
        // ★押す前に、書き上げると何が起きるかを言う（2026-11-13）。以前は「第1回を書く」を押した瞬間に
        //   「書き上げた／編集部へ送りました／読者 +200人」になり、何のための操作かが後から分かる順だった
        //   （Codex の通し試験）。増える人数は既存の決まり（kiko_serial.js kikoSerialFansFor）を読むだけ。
        `<div class="ks-next-gain">${gi("notebook")}書き上げると <b>読者 +${_gainN.toLocaleString("ja-JP")}人</b><small>読者が増えるほど、毎日の売上が上がります。</small></div>` +
        (nx.ready ? `<button class="ks-cta">${nx.ep.direct ? `第${nx.no}回を書き上げる` : "取材へ出かける"}</button>`
                  : (spotOpen && !nx.ep.direct ? `<button class="ks-cta ghost">下見に行く</button>` : "")) +
      `</div>`;
    const cover=kikoSerialCover(nx.ep.id);
    if (cover&&spotOpen) {
      card.querySelector(".ks-next-ph img").style.transform=cover.crop;
      card.querySelector(".ks-next-k").textContent="取材写真を表紙に選択　／　"+cover.ja;
    }
    const cta = card.querySelector(".ks-cta");
    if (cta && nx.ready && nx.ep.id === "s01" && window.FirstDispatch) {
      const insert=el("div","");
      FirstDispatch.compose(insert,state.player);
      if(insert.children.length)cta.before(insert);
    }
    const goal = window.JourneyLinks?.serial(nx);
    if(cta&&!nx.ep.direct)cta.onclick=()=>{
      window.JourneyLinks?.remember("serial",nx.ep.id);
      if(typeof kmGotoSpot!=="function"||!kmGotoSpot(nx.ep.spot,{serial:nx.ep.id,preview:!nx.ready,deferGift:true}))_kikoGoSpot(nx.ep.spot);
    };
    if (goal) {
      const move = el("button","ks-cta" + (nx.ready ? "" : " jl-prepare"));
      move.textContent = nx.ready && !nx.ep.direct ? "この場所へ取材に行く" : goal.name;
      move.onclick = goal.go;
      if (cta && nx.ready) cta.replaceWith(move);
      else if (cta) cta.before(move);
      else card.querySelector(".ks-next-b").appendChild(move);
    } else if (cta&&nx.ready&&nx.ep.direct) cta.onclick=()=>_kikoWriteAndOpen(nx.ep.id);
    app.appendChild(card);
  } else {
    app.appendChild(el("div", "ks-fin", `<b>連載「島ぐらし」完結</b><span>全${total}回、書き上げました。島の毎日は、このあとも「日々の記事」につづきます。</span>`));
  }

  // ── あしあと（島の地図に、書いた回の取材先を順に結ぶ）──
  if (done > 0) {
    const map = el("div", "ks-map");
    let pts = "", dots = "";
    let lastAt = null, nAt = 0;
    KIKO_SERIAL.forEach((ep, i) => {
      if (!kikoSerialDone(ep.id) || !ep.at) return;   // コースの回（at 無し）は下の「走ったコース」に並ぶ
      lastAt = ep.at; nAt++;
      pts += (pts ? " " : "") + ep.at[0] + "," + ep.at[1];
      dots += `<button class="ks-dot${d.fresh === ep.id ? " fresh" : ""}" style="left:${ep.at[0]}%;top:${ep.at[1]}%" data-ep="${ep.id}" aria-label="第${i + 1}回">${i + 1}</button>`;
    });
    if (nx && nx.ep.at) dots += `<button type="button" class="ks-dot next${nx.ready ? " ready" : ""}" style="left:${nx.ep.at[0]}%;top:${nx.ep.at[1]}%" aria-label="第${nx.no}回の取材メモ">${nx.no}</button>`;
    map.innerHTML =
      `<img class="ks-map-img" src="images/konron/island_map.webp?v=20260727a" alt="崑崙島の地図" decoding="async">` +
      `<svg class="ks-map-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">` +
        (nAt > 1 ? `<polyline points="${pts}" />` : "") +
        (nx && nx.ep.at && lastAt ? `<line class="to" x1="${lastAt[0]}" y1="${lastAt[1]}" x2="${nx.ep.at[0]}" y2="${nx.ep.at[1]}" />` : "") +
      `</svg>` + dots +
      `<span class="ks-map-cap">島のあしあと　● 記事${nx?.ep.at?"　◌ 次の取材":""}</span>`;
    const memo=map.querySelector(".ks-dot.next");
    if(memo)memo.onclick=()=>{
      const next=app.querySelector(".ks-next");
      next?.scrollIntoView({block:"center"});
      next?.querySelector(".ks-cta")?.focus({preventScroll:true});
    };
    map.querySelectorAll("button.ks-dot[data-ep]").forEach(b => { b.onclick = () => renderKikoEpisode(b.getAttribute("data-ep")); });
    app.appendChild(map);
  }

  // 八つの会場。見届けたレースと、掲載した記事は別々に数える。
  //   連載の題は『ドラゴンレース紀行』＝島のあしあとと、走ったコースの二本立てで進む。
  try {
    const courses = KIKO_SERIAL.filter(ep => ep.region);
    if (courses.length && (done > 0 || (nx && nx.ep.region))) {
      const strip = el("div", "ks-courses");
      const visited=courses.filter(e=>kikoCourseOf(e.region).n>0).length;
      let h = `<div class="ks-courses-k">走ったコース　${visited} / ${courses.length}地域<b>記事 ${courses.filter(ep => kikoSerialDone(ep.id)).length}本</b></div><div class="ks-courses-row">`;
      courses.forEach(ep => {
        const dn = kikoSerialDone(ep.id), sp = kikoSerialSpot(ep), nm = ep.region.replace(/地域$/, "");
        const isNext = nx && nx.ep.id === ep.id;
        // まだ走れない地域（ランク不足）の名前は伏せる＝先のコースを先に見せない
        let known = dn || isNext; try { known = known || ((state.player.rank || 1) >= _ksRegionRank(ep.region)); } catch (e) {}
        const score = kikoCourseOf(ep.region);
        const tag = known ? "button" : "span";
        const goal = dn ? "記事へ" : isNext ? "取材メモ" : known ? "出走表へ" : "ランク"+_ksRegionRank(ep.region);
        h += `<${tag} class="ks-course${dn ? " done" : ""}${isNext ? " next" : ""}"${known ? ` data-ep="${ep.id}"` : ""}>` +
          `<span class="ks-course-ph">${known ? `<img src="${sp.photo}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : gi("lock")}`+
          (score.n && known ? `<b>${score.n}戦</b>` : "")+`</span>` +
          `<span class="ks-course-n">${known ? nm : "？？？"}</span><small>${goal}</small></${tag}>`;
      });
      strip.innerHTML = h + `</div>`;
      strip.querySelectorAll("button[data-ep]").forEach(b => {
        b.onclick=()=>{
          const ep=courses.find(e=>e.id===b.dataset.ep);
          if(!ep)return;
          if(kikoSerialDone(ep.id))return renderKikoEpisode(ep.id);
          if(nx?.ep.id===ep.id) {
            const card=app.querySelector(".ks-next");
            card?.scrollIntoView({block:"center"});
            card?.querySelector(".ks-cta")?.focus({preventScroll:true});
            return;
          }
          window.JourneyLinks?.remember("course",ep.id);
          if(!window.JourneyLinks?.filterCourse(ep.region))renderRaceSelect();
        };
      });
      app.appendChild(strip);
    }
  } catch (e) {}

  // ── 書いた回（順番に並ぶ表紙の列。いちばん新しい回が右端）──
  if (done > 0) {
    const rail = el("div", "ks-rail");
    KIKO_SERIAL.forEach((ep, i) => {
      if (!kikoSerialDone(ep.id)) return;
      const sp = kikoSerialSpot(ep);
      const c = el("button", "ks-card" + (d.fresh === ep.id ? " fresh" : ""));
      c.innerHTML = `<img src="${sp.photo}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` +
        `<span class="ks-card-no">第${i + 1}回</span>` + (d.fresh === ep.id ? `<span class="ks-card-new">NEW</span>` : "") +
        `<span class="ks-card-t">${ep.title}</span><span class="ks-card-pl">${sp.name}</span>`;
      const cover=kikoSerialCover(ep.id);
      if(cover)c.querySelector("img").style.transform=cover.crop;
      c.onclick = () => renderKikoEpisode(ep.id);
      rail.appendChild(c);
    });
    if (nx) rail.appendChild(el("div", "ks-card more", `<span class="ks-card-more">つづく</span><span class="ks-card-rest">あと ${total - done} 回</span>`));
    app.appendChild(rail);
    // いちばん新しい回が見えるところまで送る（順に読みたい人は左へ戻れる）
    setTimeout(() => { try { rail.scrollLeft = rail.scrollWidth; } catch (e) {} }, 0);
  }
}

// ── 📄 連載の1回を読む（WEBマガジンの記事面）──────────────────────────
function renderKikoEpisode(id, opts) {
  opts = opts || {};
  const source = (typeof kikoSerialById === "function") ? kikoSerialById(id) : null;
  if (!source || !kikoSerialDone(id)) { renderKiko(); return; }
  const ep = id==="s02" && window.FirstDispatch ? FirstDispatch.second(state.player,source) : source;
  state.ui.screen = "kiko_read";
  _kikoIconCss();
  state.ui._kikoEp = id;
  const app = beginScreen();
  app.classList.add("kiko-page", "ke-page");
  if (!opts.keepScroll) window.scrollTo(0, 0);

  const no = kikoSerialNo(id), sp = kikoSerialSpot(ep), d = kikoSerialData();
  const wroteAt = d.done[id] || 0;
  const _av = (typeof mimiAvatarStyle === "function") ? mimiAvatarStyle() : "";
  const art = el("article", "ke");

  let html =
    `<header class="ke-hero"><img class="ke-hero-img" src="${sp.photo}" alt="${sp.name}" decoding="async" onerror="this.remove()">` +
    `<div class="ke-hero-shade"></div><div class="ke-hero-in">` +
      `<div class="ke-no">連載　島ぐらし<b>第${no}回</b></div>` +
      `<h1 class="ke-title">${ep.title}</h1>` +
      `<div class="ke-meta">${sp.area !== sp.name ? `<span>${sp.area}</span>` : ""}<span>${sp.name}</span><span>島に来て${wroteAt}戦め</span></div>` +
    `</div></header>`;
  const _fans = (d.fans && d.fans[id]) || 0;
  if (opts.fresh) html += `<div class="ke-fresh"><b>書き上げた</b><span>第${no}回の原稿を、編集部へ送りました。</span>` +
    (_fans ? `<i class="ke-fresh-fans">読者 +${_fans.toLocaleString("ja-JP")}人</i>` : "") + `</div>`;
  const first = id === "s01" && window.FirstFlight?.forArticle(state.player);
  const lead = first?.unnamed ? "八頭を追いかけて、ひとつだけ、わからなかったこと。" : ep.lead;
  html += `<div class="ke-body">` +
    `<p class="ke-lead">${lead}</p>` +
    `<div class="ke-by"><span class="kk-av" style="${_av}"></span><span>文・写真　ミミ・パホパホ</span></div>`;
  // コースの回＝そのコースでの自分の戦績を、取材ノートとして添える（読むたびに今の数字＝通うほど育つ）
  if (ep.region) {
    try {
      const cr = kikoCourseOf(ep.region);
      html += `<div class="ke-course"><div class="ke-course-k">取材ノート — ${ep.region.replace(/地域$/, "")}でのわたし</div>` +
        `<div class="ke-course-r"><span><b>${cr.n}</b>戦</span><span><b>${cr.hit}</b>的中</span>` +
        (cr.last ? `<span class="w">さいごに見た一着<b>${cr.last}</b></span>` : "") + `</div></div>`;
    } catch (e) {}
  }
  const paragraphs = id === "s01" ? kikoFirstParagraphs(ep, state.player) : ep.paras;
  paragraphs.forEach((t, i) => {
    html += `<p>${t}</p>`;
    if (i === 1 && ep.sub) html += `<figure class="ke-fig"><img src="${ep.sub.src}" alt="" loading="lazy" decoding="async" onerror="this.closest('.ke-fig').remove()"><figcaption>${ep.sub.cap}</figcaption></figure>`;
    if (i === 2 && ep.quote) html += `<blockquote class="ke-quote">${ep.quote}</blockquote>`;
  });
  if (first?.unnamed && typeof poroFound === "function" && poroFound()) {
    html += '<aside class="kk-ps"><img alt="" src="images/dragons/poro.png"><div><b>追記　ポロ。</b><br>やっと、ここに名前が書けました。</div></aside>';
  }
  html += `<div class="ke-end">第${no}回　おわり</div></div>`;
  art.innerHTML = html;
  if(ep.hit)art.querySelector(".ke-quote")?.before(FirstDispatch.ticket(ep.hit));
  if(id==="s04")window.BayPostcard?.article(art,state.player);
  if(id==="c01" && window.GrandClock)art.querySelector(".ke-by")?.after(GrandClock.mount());
  const cover=kikoSerialCover(id);
  if(cover){
    art.querySelector(".ke-hero-img").style.transform=cover.crop;
    const full=el("button","ke-credit",gi("camera")+" 表紙に選んだ一枚　"+cover.ja+" ›");
    full.onclick=()=>_kmOpenPhoto(ep.spot,"photo",false,cover);
    art.querySelector(".ke-hero").append(full);
  }
  if (id === "s01" && window.FirstFlight) {
    const film = FirstFlight.filmButton(state.player, "記事に戻る", first?.id);
    if (film) {
      art.querySelector(".ke-quote")?.before(film);
      window.FirstDispatch?.article(film,state.player);
    }
  }
  app.appendChild(art);
  if (opts.fresh) { try { const f = art.querySelector(".ke-fresh"); if (typeof celebrateFrom === "function") setTimeout(() => celebrateFrom(f, "grant"), 260); else if (typeof celebrate === "function") celebrate("grant"); } catch (e) {} }

  // 次回の取材メモ（いちばん新しい回を読み終えたところにだけ出す＝次の行き先が決まる）
  try {
    const nx = kikoSerialNext();
    if (no === kikoSerialDoneCount() && window.JourneyLinks && typeof chapterDestination === "function") {
      const step = chapterDestination();
      if (step && (step.type === "place" || step.type === "story")) {
        const chapter = JourneyLinks.nextStory();
        const door = el("button", "ke-story", gi(chapter.icon));
        const lines = el("span");
        lines.append(el("b", null, chapter.name), el("small", null, chapter.detail));
        door.append(lines, el("i", null, "›"));
        door.onclick = chapter.go;
        app.append(door);
      }
    }
    if (nx && nx.idx === no) {
      const nsp = kikoSerialSpot(nx.ep);
      const box = el("div", "ke-next" + (nx.ready ? " ready" : ""));
      box.innerHTML = `<div class="ke-next-k">次回の取材メモ</div>` +
        `<p class="ke-next-memo">${nx.ep.memo}</p>` +
        `<div class="ke-next-pl">取材先　<b>${nsp.name}</b>${nsp.area !== nsp.name ? `<small>${nsp.area}</small>` : ""}</div>` +
        (nx.needs.length ? `<ul class="ks-need">` + nx.needs.map(t => `<li>${(typeof kikoNeedHtml === "function") ? kikoNeedHtml(t) : t}</li>`).join("") + `</ul>` : "");
      const goal = window.JourneyLinks?.serial(nx);
      if (goal) {
        const move = el("button","ks-cta jl-from-article");
        move.textContent = nx.ready && !nx.ep.direct ? "この場所へ取材に行く" : goal.name;
        move.onclick = () => { JourneyLinks.remember("article",id); goal.go(); };
        box.appendChild(move);
      }
      app.appendChild(box);
    }
  } catch (e) {}

  // この回で歩いたあたり（寄り道）＝読んだ場所へ、そのまま出かけられる
  try {
    const ids = [ep.spot].concat(ep.detour || []).filter(x => typeof KONRON_SPOTS !== "undefined" && KONRON_SPOTS[x]);
    // ★島へ出られるようになる前は出さない（「？」の札が並ぶだけで、押せるものが何もないため）。
    const mapOpen = (typeof konronMapUnlocked === "function") && konronMapUnlocked();
    if (ids.length && mapOpen) {
      app.appendChild(_kikoSecHead("この回で歩いたあたり", "読んだ場所へ。"));
      const row = el("div", "ke-detour");
      ids.forEach(sid => {
        const s = KONRON_SPOTS[sid];
        let open = false; try { open = mapOpen && _kmSpotOpen(s) && (typeof _kmHiddenQuiet !== "function" || _kmHiddenQuiet(sid)); } catch (e) { open = false; }
        if (!open && typeof _kmHiddenQuiet === "function" && !_kmHiddenQuiet(sid)) return;
        const b = el("button", "ke-spot" + (open ? "" : " lock"));
        b.innerHTML = (open && s.photo ? `<img src="${s.photo}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : `<span class="ke-spot-q">？</span>`) +
          `<span class="ke-spot-n">${open ? s.name : (mapOpen ? s.name : "島のどこか")}</span>` +
          `<span class="ke-spot-s">${open ? "行ってみる" : "開く条件"}</span>`;
        b.onclick = () => {
          if (open) {
            window.JourneyLinks?.remember("article",id,"trail");
            _kikoGoSpot(sid);
            return;
          }
          showInfoPopup(s.name, '<div class="mm-row"><span class="mm-ic">'+gi("lock")+'</span><div><b>訪ねられるのは</b><small>'+_kmTierRequirement(s.tier)+'に届いたら</small></div></div>');
        };
        row.appendChild(b);
      });
      app.appendChild(row);
    }
  } catch (e) {}

  // 読者から
  try {
    const cs = kikoSerialComments(ep);
    if (cs.length) {
      const box = el("div", "ke-cmts");
      box.innerHTML = _kikoVoices(cs);
      app.appendChild(box);
    }
  } catch (e) {}

  // 前の回／次の回
  const nav = el("div", "ke-nav");
  const prev = KIKO_SERIAL[no - 2], next = KIKO_SERIAL[no];
  const mk = (e2, label, cls) => {
    if (!e2 || !kikoSerialDone(e2.id)) return el("span", "ke-nav-b off " + cls, "");
    const b = el("button", "ke-nav-b " + cls, `<small>${label}</small><b>${e2.title}</b>`);
    b.onclick = () => renderKikoEpisode(e2.id);
    return b;
  };
  nav.appendChild(mk(prev, `← 第${no - 1}回`, "prev"));
  nav.appendChild(mk(next, `第${no + 1}回 →`, "next"));
  app.appendChild(nav);

  const actions = el("div", "actions");
  const back = el("button", "secondary", "紀行へ戻る"); back.onclick = () => renderKiko();
  actions.appendChild(back);
  app.appendChild(actions);

  // 書き上げた直後は🆕を残す（紀行へ戻ったとき、どの回が増えたか分かる）。読みかえしたら消える。
  if (!opts.fresh && typeof kikoSerialMarkRead === "function") kikoSerialMarkRead(id);
}

// ── 📖 紀行ブログ本体 ─────────────────────────────────────────────────
// 「今日の売上」はプレイヤーが見たい時だけ。受け取るまで何度でも見られる。
function kikoPayday() {
  const p = state.player;
  if (!(p?.completedRaces>0) || typeof checkDailyLogin !== "function" || !kikoBegun(p)) return null;
  // 売上は、第１回を書いてから。書く前に「売れた」とは言わない（前から受け取っている人は、そのまま）。
  if (p.flags?.kikoIntroSeen && !p.kikoEarned && !kikoSerialDone("s01")) return null;
  return checkDailyLogin();
}
function kikoNextOutfit() {
  if (typeof _gBuniqro !== "function" || _gBuniqro() || typeof buniqroPrice !== "function")return;
  const p=state.player, amount=buniqroPrice();
  if (amount<=p.coins || !p.completedRaces || !p.flags?._chapter_intro_1) return;
  const pay=kikoPayday();
  if (pay && p.coins + pay.bonus>=amount) {
    const goal=GOALS.find(g=>g.id==="firstOutfit");
    if(!goal?.go)return;
    return {label:"受け取って試着室へ",note:"受取後 "+fmtCoins(p.coins+pay.bonus)+"　／　普段着 "+fmtCoins(amount),
      go:()=>{if(!goal.goIf||goal.goIf())goal.go();else renderKiko();}};
  }
}
function kikoPayLink(host){
  const info=kikoPayday();
  if (!info) return;
  const pay=el("button","kk-pay");
  pay.type="button";
  const first=!state.player.kikoEarned;
  const title=first?"初めての売上":"きょうの売上";
  pay.innerHTML='<span>'+gi("book")+' '+title+'</span><b>＋'+fmtCoins(info.bonus)+' <small>コイン</small></b><i>明細 ›</i>';
  pay.onclick=()=>showLoginBonus(kikoPayday(),kikoNextOutfit());
  host.append(pay);
}
// 連載や取材を先に開く人も、読者の声や図鑑だけ見たい人もいる。
function kikoIndex(host,back){
  const head=host.querySelector(".kk-mast");if (!head) return;
  const nav=el("nav","kk-index");
  nav.setAttribute("aria-label","紀行の目次");
  const first=host.querySelector(".ks-next")||host.querySelector(".kk-sec");
  const actions=[
    ["連載",first],
    ["記事",host.querySelector(".kk-daily")],
    ["写真・図鑑",host.querySelector(".kk-categories")],
    ["あゆみ",host.querySelector(".kk-timeline")]
  ].filter(([,n])=>n);
  const jump=(n,focus)=>{
    const band=nav.getBoundingClientRect().height, bar=document.querySelector("#header");
    const top=Math.max(0,bar?.getBoundingClientRect().bottom||0,host.getBoundingClientRect().top);
    const limit=top+band+8;
    scrollPlayAreaBy(n.getBoundingClientRect().top-limit);
    if(focus){ n.tabIndex=-1;n.focus({preventScroll:true}); }
  };
  for(const [label,dest] of actions){
    const b=el("button","",label);
    b.type="button";b.onclick=()=>jump(dest,true);nav.append(b);
  }
  const top=el("button","kk-page-up","↑");top.type="button";top.setAttribute("aria-label","紀行の表紙と売上へ");
  top.onclick=()=>{scrollPlayAreaBy(-Math.max(host.scrollHeight,document.documentElement.scrollHeight));};
  nav.append(top);
  const start=host.querySelector(".kk-pay")||head;start.after(nav);
  if(back && host.querySelector(".kk-categories")){
    const src=[...host.querySelectorAll(".kiko-chip")].find(n=>n.dataset.tab===back);
    const area=back==="score"?host.querySelector(".kiko-score"):host.querySelector(".kk-categories");
    if(area)requestAnimationFrame(()=>{
      if(!host.contains(area))return;
      jump(area,false);
      if(src){src.focus({preventScroll:true});src.classList.add("kk-refocus");}
    });
  }
}

function renderKiko() {
  const p = state.player;
  if ((p.completedRaces || 0) < 1) {
    if (typeof showInfoPopup === "function") showInfoPopup("？？？",
      `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>まだ始まっていません</b><small>まずは1戦、走ってみよう。島の姉御が、なにか勧めてくるらしい。</small></div></div>`);
    return;
  }
  if (!kikoBegun(p) && window.Dialogue?.play) { playKikoIntro(kikoOpenDraft); return; }

  const backTo = state.ui._kikoBack;
  state.ui.screen = "kiko";
  _kikoIconCss();
  if (typeof recomputeAssets === "function") recomputeAssets(state);
  const app = beginScreen();
  app.classList.add("kiko-page");   // ★明るいWEBメディア面（画面スコープ・前例=kt-page/lr-page）
  const fol = (typeof goalFollowers === "function") ? goalFollowers() : 0;
  const earned = p.kikoEarned || 0;
  const cs = (typeof collectionScoreParts === "function") ? collectionScoreParts() : { pct: 0 };

  // ヘッダー＝ブログの顔。表紙は「いちばん最近書いた連載の取材先」の写真
  //   ＝開くたびに、いまミミが島のどこまで歩いたかが一目でわかる（まだ1回も無ければ島の全景）。
  // ★M4 理由つき前回比＝前回ここを開いてから増えた読者を「なぜ増えたか」つきで1行だけ。
  //   グラフも目標カウンタも置かない（計器禁止）。増えていない時は何も出さない。
  const rd = (typeof kikoReaderDelta === "function") ? kikoReaderDelta() : null;
  app.appendChild(_kikoMasthead(fol, earned, rd));
  kikoPayLink(app);
  window.RondoUI?.invitation(app,"kiko");
  if (typeof ShinganJournalUI !== "undefined") ShinganJournalUI.appendIssue(app,p);
  if (typeof appendReadingJournalSection === "function") appendReadingJournalSection(app);

  // 📖 連載「島ぐらし」＝紀行の背骨（kiko_serial.js）。次の取材先 → あしあと → 書いた回。
  try { _kikoSerialSection(app); } catch (e) { try { console.warn("kiko serial:", e); } catch (_) {} }

  // 第１回を書くまでは、原稿だけを置く。記事・分類・あゆみは、書いてから増える。
  if (p.flags?.kikoIntroSeen && !p.kikoEarned && !kikoSerialDone("s01")) {
    const home = el("button", "secondary", "ホームへ戻る"); home.onclick = () => renderHome();
    const foot = el("div", "actions"); foot.appendChild(home); app.appendChild(foot);
    return;
  }

  // ✍️ 記事（実プレイの出来事から書かれたもの）。まだ1本も無ければ、従来の「今日の更新」。
  const arts = (p.kikoArts && p.kikoArts.length) ? p.kikoArts : null;
  const daily=_kikoSecHead("日々の記事", "勝った日、負けた日、食べた日。");
  daily.classList.add("kk-daily");app.appendChild(daily);
  if (arts) {
    app.appendChild(_kikoArtCard(arts[0], { comments: true }));
    if (arts.length > 1) {
      app.appendChild(el("div", "kiko-sec", "すこし前の記事"));
      for (let i = 1; i < arts.length; i++)
        app.appendChild(_kikoArtCard(arts[i], { fold: true, kicker: `${gi("scroll")}${arts[i].race}戦めのころ` }));
    }
  } else {
    const post = _kikoTodaysPost();
    const art = el("div", "kiko-post");
    art.innerHTML =
      `<div class="kiko-art-hd"><div class="kiko-post-k">${gi("notebook")}今日の一本</div>${_kikoSeal({ ic: post.ic || "notebook", c: post.c || "#2fa89a", t: post.t || "#e5f5f2", label: post.tag })}</div>` +
      `<div class="kiko-post-t">${post.title}</div>` +
      `<div class="kiko-post-b">${post.body}</div>` +
      `<div class="kiko-post-tags">${_kikoTagLine(post.tag)}</div>`;
    app.appendChild(art);
  }
  // 💥 殿堂＝大穴を当てた日の記事だけが残る（通算5本の回転から外れる・収集）
  if (p.kikoHof && p.kikoHof.length) {
    { const hs = el("div", "kiko-sec"); hs.innerHTML = gi("crown") + "殿堂入り"; app.appendChild(hs); }
    p.kikoHof.forEach((a, i) => app.appendChild(_kikoArtCard(a, { fold: i > 0, comments: i === 0 })));
  }
  // 開いた＝既読（ホームの紀行タブのドットが消える）
  try { p.kikoUnread = false; if (typeof saveGame === "function") saveGame(); } catch (e) {}

  // カテゴリ（チップ→既存画面へ）
  const category=_kikoSecHead("カテゴリ", "集めた記録を、読みかえす。");
  category.classList.add("kk-categories");app.appendChild(category);
  const chips = el("div", "kiko-chips");
  _kikoCats().forEach(c => {
    const b = el("button", "kiko-chip" + (c.locked ? " locked" : ""),
      ((c.what && !c.locked)
        // 数は2行めの「何を数えているか」の横へ（右端に置くと 320〜375px で題が「#たべ／ある記」と折れていた）
        ? `<span class="kc-ic">${gi(c.ic)}</span><span class="kc-tag">${_kikoTag(c.tag)}<small>${c.what}<b>${c.stat}</b></small></span>`
        : `<span class="kc-ic">${gi(c.ic)}</span><span class="kc-tag">${_kikoTag(c.tag)}</span><span class="kc-n">${c.stat}</span>`));
    b.dataset.tab=c.tag;
    const island = c.tag==="島さんぽ" || c.tag==="フォト日記";
    if(c.locked) {
      const hint=el("small","",island?(state.player.wins?"もうすぐ開く":"単勝を当てる"):"初的中で開く");
      b.querySelector(".kc-tag").append(hint);
    }
    b.onclick = c.locked
      ? () => {
          const move = island ? window.JourneyLinks?.race("単勝の出走表へ","一番先にゴールする竜を選ぶ") :
            window.JourneyLinks?.race("複勝の出走表へ", "３着以内に入る一頭を選ぶ", "place");
          const label = island ? konronWaitText() : "どの賭け方でも、初めての的中で図鑑が開きます";
          const detail = move ? move.detail : c.lockNote;
          showInfoPopup(_kikoTag(c.tag),
            `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>${label}</b><small>${detail}</small></div></div>`,
            null, move && {label:move.name,fn:()=>{
              if(move.icon!=="hand")JourneyLinks.remember("shelf",c.tag);
              move.go();
            }});
        }
      : () => { state.ui._kikoBack = c.tag; c.go(); };   // ★行き先の上部stickyが「← 📖 紀行」になる（beginScreen）
    chips.appendChild(b);
  });
  app.appendChild(chips);

  // 紀行のあゆみ＝島でできるようになったこと。達成済みの目標（goals.js）を新しい順に。
  //   スマホを持つまでは取材の手帖。持ってからの出来事だけが投稿になり、前の頁は手帖のまま残る。
  //   文面は _KIKO_TWEETS、無ければ goalTitleSafe（門番つき＝未登場キャラの名は出ない）。
  const net = _kikoOnline();
  const timeline=_kikoSecHead("紀行のあゆみ", net ? "" : "取材の手帖から。");
  timeline.classList.add("kk-timeline");app.appendChild(timeline);
  const _kav = (typeof mimiAvatarStyle === "function") ? mimiAvatarStyle() : "";
  // ミミは仕組みを読み上げない（CLAUDE.md）。数値と仕組みは欄外の注記へ。
  const feeling = cs.pct < 20 ? "まだ数行しか書けてないけど……島で見たもの、食べたもの、ぜんぶ書いていいんですよね？" : cs.pct < 60 ? "食べたもの、会った人、撮った景色。書くたびに、この紀行が一冊ぶん厚くなっていく気がしますっ！" : "読み返したら、最初の頃のわたし、ずっとお腹すかせてました。……島のこと、こんなに書けるようになったんですね。";
  const fillNote = `${gi("info")} 記事の充実度 <b>${cs.pct}%</b>：島で食べる・出会う・撮る・集めるほど上がり、紀行の毎日の売上に反映されます。`;
  let done = [];
  try { done = GOALS.filter(g => goalDone(g)); done.forEach(g => _kikoAyumiWhen(g)); } catch (e) {}
  const textOf = g => {
    const masked = (typeof goalMasked === "function") && goalMasked(g);
    return (!masked && _KIKO_TWEETS[g.id]) || `${(typeof goalTitleSafe === "function") ? goalTitleSafe(g) : g.title}、達成！`;
  };
  const phoneAt = GOALS.findIndex(g => g.id === "buyPhone");
  const posted = g => {
    if (!net) return false;
    const mark = p.kikoPosted?.[g.id];                       // 印の無い古い記録は、目標の並びで分ける
    return g.id === "buyPhone" || (mark == null ? GOALS.indexOf(g) > phoneAt : !!mark);
  };
  if (net) {
    const tl = el("div", "kiko-tl");
    tl.innerHTML =
      `<div class="ktw-prof"><span class="ktw-av big" style="${_kav}"></span><div><b>ミミ・パホパホ</b><span>@mimi_pahopaho</span></div>` +
      `<div class="ktw-fol"><b>${fol.toLocaleString("ja-JP")}</b><span>フォロワー</span></div></div>` +
      `<div class="ktw pinned"><span class="ktw-av" style="${_kav}"></span><div class="ktw-b">` +
        `<div class="ktw-pin">${gi("pin")}固定した投稿</div>` +
        `<div class="ktw-h"><b>ミミ・パホパホ</b><span>@mimi_pahopaho</span></div>` +
        `<div class="ktw-t">${feeling}</div></div></div>` +
      `<div class="ktw-note">${fillNote}</div>` +
      done.filter(posted).slice(-6).reverse().map((g, i) =>
        `<div class="ktw"><span class="ktw-av" style="${_kav}"></span><div class="ktw-b">` +
        `<div class="ktw-h"><b>ミミ・パホパホ</b><span>@mimi_pahopaho</span><i>・${_kikoAyumiWhen(g)}のころ</i></div>` +
        `<div class="ktw-t">${textOf(g)}</div>` +
        `<div class="ktw-a"><span>返信</span><span>リツイート ${2 + ((i * 7 + (done.length * 3)) % 29)}</span><span class="fav">★ ${5 + ((i * 13 + fol) % 97)}</span></div></div></div>`).join("");
    app.appendChild(tl);
  }
  const pages = done.filter(g => !posted(g)).slice(net ? -4 : -6).reverse();
  const book = el("div", "kiko-memo");
  book.innerHTML =
    `<div class="kme-t">${gi("notebook")}${net ? "スマホを持つ前の手帖" : "ミミの手帖"}</div>` +
    (net ? "" : `<p class="kme-now">${feeling}</p>`) +
    pages.map(g => `<div class="kme-p"><i>${_kikoAyumiWhen(g)}のころ</i><p>${_kikoInk(textOf(g))}</p></div>`).join("") +
    (net ? "" : `<div class="kme-note">${fillNote}</div>`);
  if (!net || pages.length) app.appendChild(book);
  try {
    const cleared = (typeof kurashiChapter === "function") && kurashiChapter() >= 6;
    // ★文言修正（2026-08-02・実機プレイ指摘「得点になるって書いてあるけど意味不明」）。
    //   実体＝クリア後に開く「コレクション採点」画面。何が起きる場所なのかを具体で言う。
    const row = el("button", "kiko-score" + (cleared ? "" : " locked"),
      cleared ? `${gi("trophy")}<span>総集編 — 旅の集めもの、ぜんぶ採点 ›</span>` : `${gi("lock")}<span>総集編 — クリア後に開放（集めた竜・食べた品・撮った写真をふり返って採点）</span>`);
    row.onclick = cleared ? () => { state.ui._kikoBack = "score"; renderCollectionScore(); }
      : () => { if (typeof showInfoPopup === "function") showInfoPopup("総集編とは",
          `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>クリア後に開きます</b><small>物語を最後まで見届けると、それまでに集めた竜・食べた品・撮った写真などを、まとめてふり返って採点できる画面です。</small></div></div>`); };
    app.appendChild(row);
  } catch (e) {}

  // ▸ このあとの島時間（M2の出口チップ）＝紀行は「読んで終わる駅」なので行き止まりにしない
  try { const _nx = (typeof nextSuggestRow === "function") && nextSuggestRow("kiko"); if (_nx) app.appendChild(_nx); } catch (e) {}

  const actions = el("div", "actions");
  const back = el("button", "secondary", "ホームへ戻る"); back.onclick = () => renderHome();
  actions.appendChild(back);
  app.appendChild(actions);
  kikoIndex(app,backTo);
}

// ── 📱 メディアハブ＝YouTubeの登録チャンネル風（ユーザー決裁2026-07-30）──
//   ミミをめぐるメディアを「登録チャンネル一覧」として並べる：丸アイコン＋チャンネル名＋
//   登録者数＋新着バッジ＋「登録済み」ピル。ダークな動画アプリ面（画面スコープ .yt-page）。
function mediaHubName() { return broadcastOn() ? "物語・配信" : "物語"; }
function renderMediaHub() {
  state.ui.screen = "media";
  _kikoIconCss();
  const app = beginScreen();
  app.classList.add("yt-page");
  const head = el("div", "yt-head", '<div class="yt-title">'+gi(broadcastOn()?"phone":"film")+mediaHubName()+'</div>');
  const list = el("div", "yt-list");
  app.append(head,list);
  const row=(icon,cls,title,detail,button,go,badge="")=>{
    const b=el("button","yt-ch");
    const name=el("span","yt-nm"),sub=el("span","yt-mt"),tx=el("span","yt-tx");
    name.textContent=title;sub.textContent=detail;
    if(badge)name.append(" ",el("i","yt-new",badge));
    tx.append(name,sub);
    b.append(el("span","yt-av "+cls,gi(icon)),tx,el("span","yt-btn",button+" ›"));
    b.onclick=go;list.append(b);return b;
  };
  // 旅を進める入口と、公開済みの番組を再生する入口を分ける。条件と行き先は「行き先」と共通。
  const next=window.JourneyLinks?.nextStory();
  if(next)row(next.icon||"compass","gold",next.name,next.detail,"続き",next.go).classList.add("yt-next");
  const live=STORY_CHAPTERS.filter(c=>chapterAvailable(c.id)).length;
  row("film","red","エピソード一覧","ミミ、爆走中。　"+live+"／"+STORY_CHAPTERS.length+" 公開","見る",
    ()=>renderStory(),storyHasUnread()?"新着":"");

  // Pyogramはスマホを持ってから。持つ前は、名前も鍵も出さない。
  if (broadcastOn()) {
    const bar=el("div","yt-social");
    bar.append(el("strong","","Pyogram"));
    list.append(bar);
    const write=el("button","yt-write",gi("camera")+" 新しく投稿");
    write.onclick=()=>_igCompose();
    bar.append(write);
    const mine=myPosts(), letters=snsUnreadLetters();
    const replies=mine.filter(post=>myPostReplies(post).length).length;
    row("user","indigo","自分の投稿　"+mine.length,
      replies?"島からの返事 "+replies+"件":"ミミの写真と届いた返事","開く",()=>renderSns("profile",true));
    if(mine.length){
      const strip=el("div","yt-shots");
      for(const post of mine.slice(0,3)){
        const shot=el("button","yt-shot"),frame=el("span","yt-frame");
        const answer=myPostReplies(post)[0];
        frame.style.backgroundImage="url("+JSON.stringify(post.img)+")";
        _igSketch(frame,post.subject||post.source);
        const who=el("span","yt-from");
        who.textContent=answer?answer.by:post.text;
        if(answer)who.prepend(el("span","",gi("comment")));
        shot.setAttribute("aria-label",(answer?answer.by+"からの返事　":"")+post.text);
        shot.append(frame,who);
        shot.onclick=()=>{renderSns("profile",true);_igMyPostDetail(post)};
        strip.append(shot);
      }
      list.append(strip);
    }
    row("comment","teal","崑崙タイムライン","島のみんなの投稿と投票","見る",()=>renderSns("feed"));
    row("mail","pink","ファンレター便",letters?"未読 "+letters+"通":"届いた手紙","読む",()=>renderSns("dm"),letters?"新着":"");
  }

  const actions = el("div", "actions");
  const back = el("button", "secondary", "ホームへ戻る"); back.onclick = () => renderHome();
  actions.appendChild(back);
  app.appendChild(actions);
}

if (typeof window !== "undefined") {
  window.renderKiko = renderKiko;
  window.renderKikoEpisode = renderKikoEpisode;
  window.renderMediaHub = renderMediaHub;
}
