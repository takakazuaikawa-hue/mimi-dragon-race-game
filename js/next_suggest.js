// =========================================================================
// next_suggest.js — 次の一手エンジン（docs/GAME_EXPERIENCE_DESIGN.md §3・表示専用）。
// =========================================================================
// 「区切りの画面」が文脈に合う次の一手を1〜2個だけ提案する＝島の一日ループの結線。
// 台帳：{ at: 画面id, weight, icon, label, sub, cond(ctx), go }。
// at ごとに cond を満たす候補から weight 上位2件だけ表示。押しつけない（従来ボタンは常に有効）。
// ★追加規約：新機能を作ったら「入口1件・出口1件」をこの台帳に登録する（正本 §4 拡張契約）。
// 完全に表示専用＝レースの着順・オッズ・配当・FinalPower には一切影響しない。

var NEXT_SUGGEST = [
  // ── ★金欠（2026-08-02・実機プレイ指摘）：コイン0のときは「無心する」**一択**。──
  //   「次のレースへ」等を並べても賭けられず行き止まりになるだけ。exclusive=true は
  //   nextSuggestRow が他の候補を全部伏せて1つだけ出す（表示専用・レース数値に非干渉）。
  { at: "result", weight: 999, exclusive: true, icon: "🙏", label: "無心する", sub: "手持ちが尽きた。村のみんなを頼ろう",
    cond: function () { return (typeof playerBroke === "function") ? playerBroke() : ((state.player && state.player.coins) || 0) <= 0; },   // コイン0、または空腹で走れずごはん代も無い（hunger.js）
    go: function () { renderHome(); } },
  { at: "meals", weight: 999, exclusive: true, icon: "🙏", label: "無心する", sub: "手持ちが尽きた。村のみんなを頼ろう",
    cond: function () { return (typeof playerBroke === "function") ? playerBroke() : ((state.player && state.player.coins) || 0) <= 0; },   // コイン0、または空腹で走れずごはん代も無い（hunger.js）
    go: function () { renderHome(); } },
  { at: "konron", weight: 999, exclusive: true, icon: "🙏", label: "無心する", sub: "手持ちが尽きた。村のみんなを頼ろう",
    cond: function () { return (typeof playerBroke === "function") ? playerBroke() : ((state.player && state.player.coins) || 0) <= 0; },   // コイン0、または空腹で走れずごはん代も無い（hunger.js）
    go: function () { renderHome(); } },

  // ── レース結果（勝ち）：結果→島時間の結線（M1・最重要の断線だった）──
  { at: "result", weight: 90, icon: "🍽", label: "勝ち飯を食べにいく", sub: "今日の一勝を、うまい飯で締める",
    cond: function (ctx) { return !!(ctx && ctx.hit); }, go: function () { renderMeals(); }, route: "table" },
  { at: "result", weight: 80, icon: "📱", label: "みんなの反応を見る", sub: "配信のファンが騒いでる",
    cond: function (ctx) { return !!(ctx && ctx.hit) && typeof broadcastOn === "function" && broadcastOn(); },
    go: function () { renderSns(); } },
  // ── ✍️ 連載「島ぐらし」（2026-11）：取材に行ける回がある時だけ、結果画面から紀行へ ──
  //   旧「紀行への入口チップ」は weight 60 で一度も表に出ず取り下げた（下のコメント参照）。
  //   今回は**条件がそろった時だけ**（全18回＝1周で最大18度）なので、飯より上に置いても本線を塞がない。
  //   取材が必要な回では現地の執筆欄へ。
  { at: "result", weight: 95, icon: "✍️", label: "連載の取材に出かける", sub: "『島ぐらし』の次の回が、書けそう",
    cond: function () { try { return typeof kikoSerialReady === "function" && kikoSerialReady() && getStoryFlag("kikoStarted"); } catch (e) { return false; } },
    go: function () { renderKiko(); }, route: "serial" },
  // ── レース結果（負け）──
  { at: "result", weight: 90, icon: "🍜", label: "負け飯で立て直す", sub: "負けても腹は減る。明日の一杯へ",
    cond: function (ctx) { return !(ctx && ctx.hit); }, go: function () { renderMeals(); }, route: "table" },
  { at: "result", weight: 70, icon: "🌳", label: "くらしツリーに一節", sub: "勝敗の外に、育つものがある",
    cond: function (ctx) {
      try { return !(ctx && ctx.hit) && getStoryFlag("_chapter_intro_3") && lifeTreeStats().readyCount > 0; } catch (e) { return false; }
    }, go: function () { renderLifeTree(); } },
  // ── レース結果共通（T0）：走った土地を島の地図で確かめる＝レース⇄島めぐりの結線 ──
  //   rg_* 6地域に写真が付いたので、地図を開くと「さっき走った場所」を1枚の景色として見られる。
  //   weight 78＝勝ち時は勝ち飯/SNSが優先、負け時に負け飯の次で自然に出る（既存の勝ち導線は不変）。
  { at: "result", weight: 78, icon: "🗺", label: "今日走った土地を見にいく", sub: "島の地図で、さっき走った場所を確かめる",
    cond: function () { try { return typeof konronMapUnlocked === "function" && konronMapUnlocked(); } catch (e) { return false; } },
    go: function () {
      const id = window.JourneyLinks?.courseSpot(state.current?.race?.region);
      if (!id || !kmGotoSpot(id,{deferGift:true})) renderKonronMap();
    } },
  // ★M3 重複告知の削減：「今日の一枚」は崑崙マップ内のストリップと食事あとの導線で押し出す。
  //   結果画面からも出すと同じミニ発見を3口で告知＝出し過ぎになるので、結果画面からは外した（勝ち飯/SNS/負け飯で十分）。

  // ── 食事のあと（M2）：島の一日ループの続き ──
  { at: "meals", weight: 90, icon: "📸", label: "今日の一枚を見にいく", sub: "腹ごしらえのあとは、島さんぽ",
    cond: function () { try { return typeof _kmPhotoMission === "function" && konronMapUnlocked() && (function () { const id = _kmPhotoMission(); return id && !_kmPmDone(id); })(); } catch (e) { return false; } },
    go: function () {
      const id = window.JourneyLinks?.photoHere();
      if (!id || !kmGotoSpot(id,{picture:true,deferGift:true})) renderKonronMap();
    } },
  { at: "meals", weight: 70, icon: "🐲", label: "次のレースへ", sub: "おなかも満ちた。さあ勝負",
    cond: function () { return typeof hungerCanRace !== "function" || hungerCanRace(); }, go: function () { renderRaceSelect(); } },

  // ── 観光のあと（M2）──
  { at: "konron", weight: 85, icon: "📱", label: "SNSに反応が来てる", sub: "配信のファンレターが未読",
    cond: function () { try { return typeof broadcastOn === "function" && broadcastOn() && typeof snsUnreadLetters === "function" && snsUnreadLetters() > 0; } catch (e) { return false; } },
    go: function () { renderSns(); } },
  { at: "konron", weight: 70, icon: "🐲", label: "次のレースへ", sub: "島を満喫したら、また競竜場へ",
    cond: function () { return typeof hungerCanRace !== "function" || hungerCanRace(); }, go: function () { renderRaceSelect(); } },

  // 見た事実がある時だけ、観光から仮説の手帖へ。
  { at: "konron", weight: 86, icon: "⌁", label: "気になった景色をつなぐ", sub: "手帖の根拠から、行き先を予想する",
    cond: function () { return typeof islandDiscoveryHasClues === "function" && islandDiscoveryHasClues(); },
    go: function () { renderIslandDiscovery(); } },
  { at: "island_discovery", weight: 90, icon: "🏦", label: "暮らしと島の経済へ", sub: "見つけたつながりから、残したい暮らしを考える",
    cond: function () { return true; }, go: function () { renderEconomy(); } },

  // ── SNSのあと（M2）：一日の締め ──
  { at: "sns", weight: 90, icon: "🌙", label: "ホームへ（配信締め）", sub: "今日もおつかれさま。また明日",
    cond: function () { return true; }, go: function () { renderHome(); } },

  // ── 📖 紀行のあと（2026-08-02・記事エンジンを足したので拡張契約を履行）────────
  //   記事エンジンで紀行が「読んで終わる駅」になったのに出口が無かった＝行き止まり。
  //   ★出口は**いま読んだ記事の切り口**で変える（読んだ話の続きにあたる場所へ送る）。
  { at: "kiko", weight: 92, icon: "🍜", label: "その一皿を、もう一度", sub: "食レポの続きは、食べ歩き帳で",
    cond: function () { try { var a = state.player.kikoArts; return !!(a && a[0] && a[0].cut === "meal"); } catch (e) { return false; } },
    go: function () { renderMeals(); } },
  { at: "kiko", weight: 92, icon: "📷", label: "撮った写真を見にいく", sub: "記事に載せた一枚は、フォト日記に",
    cond: function () { try { var a = state.player.kikoArts;
      return !!(a && a[0] && (a[0].cut === "view" || a[0].cut === "walk")) && konronMapUnlocked(); } catch (e) { return false; } },
    go: function () { renderKonronGallery(); } },
  { at: "kiko", weight: 96, icon: "🏝️", label: "取材先へ出かける", sub: "連載の次の回は、その場所で書く",
    cond: function () { try { var n = kikoSerialNext(); return !!(n && n.ready && !n.ep.direct); } catch (e) { return false; } },
    go: function () { try { var n = kikoSerialNext(); if (n && window.JourneyLinks) JourneyLinks.serial(n).go(); else if (!(typeof kmGotoSpot === "function" && kmGotoSpot(n.ep.spot))) renderKonronMap(); } catch (e) {} } },
  { at: "kiko", weight: 70, icon: "🐲", label: "次のレースへ", sub: "書いたら、また走る。それが連載",
    cond: function () { return typeof hungerCanRace !== "function" || hungerCanRace(); },
    go: function () { renderRaceSelect(); } },
  { at: "kiko", weight: 40, icon: "🌙", label: "ホームへ戻る", sub: "今日のぶんは、書けた",
    cond: function () { return true; }, go: function () { renderHome(); } },

  // ★紀行への「入口」チップは**置かない**（2026-08-02・実測して取り下げた）。
  //   結果画面は上位2件しか出さず、勝ち飯/負け飯(90)と今日走った土地(78)が常に埋める。
  //   weight 60 で足したところ一度も表に出ない死にコードだったので削除した。重みを上げれば
  //   出せるが、それは島の一日ループの本線（飯・地図）を押しのけるだけで割に合わない。
  //   紀行の告知はホームの紀行タブのドット1口で足りている（M3＝告知を増やしすぎない）。
];

// 区切り画面用の提案行を生成（無ければ null＝何も出さない）。
function nextSuggestRow(at, ctx) {
  try {
    let cands = NEXT_SUGGEST
      .filter(function (s) { return s.at === at; })
      .filter(function (s) { try { return !s.cond || s.cond(ctx); } catch (e) { return false; } })
      .sort(function (a, b) { return (b.weight || 0) - (a.weight || 0); });
    // ★exclusive＝この候補が成立したら他を出さない（金欠の「無心する」一択に使う）
    const ex = cands.find(function (s) { return s.exclusive; });
    cands = ex ? [ex] : cands.slice(0, 2);
    if (!cands.length) return null;
    const row = el("div", "nx-row");
    row.appendChild(el("div", "nx-k", "このあとの島時間"));
    cands.forEach(function (s) {
      if (s.route === "serial" && window.JourneyLinks) {
        const n = kikoSerialNext();
        if (n?.ready) {
          const dest = JourneyLinks.serial(n);
          s = { ...s, label:n.ep.direct ? "連載 第" + n.no + "回の原稿へ" : dest.name, sub:n.ep.title,
            go:n.ep.direct ? () => { renderKiko(); document.querySelector(".ks-next")?.scrollIntoView({block:"center"}); } : dest.go };
        }
      }
      if (s.route === "table" && window.JourneyLinks) {
        const dest = JourneyLinks.mealTrip(!!ctx?.hit);
        s = { ...s, label:dest.name, sub:dest.detail, go:dest.go };
      }
      const b = el("button", "nx-chip");
      // ★記号は線アイコン（データの絵文字を ui_icons の一式へ写す・goals.js mmGi）。対応が無ければ記号のまま。
      b.innerHTML = "<span class='nx-ic'>" + ((typeof mmGi === "function") ? ((s.icon === "🐲" && /レース/.test(s.label) && typeof gi === "function") ? gi("race") : mmGi(s.icon)) : s.icon) + "</span>" +
        "<span class='nx-tx'><b>" + s.label + "</b><small>" + (s.sub || "") + "</small></span>" +
        "<span class='nx-go'>" + ((typeof gi === "function") ? gi("next") : "▸") + "</span>";
      b.onclick = function () { try { s.go(); } catch (e) {} };
      row.appendChild(b);
    });
    return row;
  } catch (e) { return null; }
}
