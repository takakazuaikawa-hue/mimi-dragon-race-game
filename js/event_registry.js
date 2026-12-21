/**
 * event_registry.js — all event registrations.
 *
 * Pure data, no system logic. Add new dialogue / story beats here. Groups
 * are organised by spec phase so the file maps 1:1 to §10 §11 (Story Scope
 * by Development Phase).
 *
 * EXTENSION POINT — adding a new event:
 *   registerEvent({
 *     id: "unique_string",
 *     hook: "<one of eventHooks keys>",
 *     condition: { once?, raceId?, region?, weather?, rankAtLeast?, betType?,
 *                  tag?, requiredFlag?, forbiddenFlag?, test?(ctx) },
 *     priority: <number, default 0; higher fires first>,
 *     actions: [
 *       { type: "dialogue" | "tutorial_message" | "panyu_message" |
 *               "system_message" | "coin_rescue" | "rank_unlock_note",
 *         speaker: "mimi" | "sake_udada" | "announcer" | "system" |
 *                  "dragon_villager",
 *         text: "..." | (ctx) => "..." }
 *     ],
 *     effects: { setFlags: { flagName: true } }    // optional
 *   });
 *
 * Sections below correspond to spec phases. Append within the matching block.
 */

// =========================================================================
// ★ キャラクターの役割と声（追加・編集時も厳守）
//   ミミ(mimi)        … 来訪者(転生者)。世界の競竜/市場/生活の“常識を説明する側”では
//                       ない。反応・驚き・質問・学びを担う（「〜です/ます」「〜っ！」）。
//                       コース/分析/生活の断定・講釈はさせない。
//   サケ・ウダダ(sake_udada) … コースの説明＝馬場/地域/距離/脚質/竜の見方＋賭けのルール
//                       （「〜だ」「〜しろ」。息・気配・現場）。
//   ミズ(mizu)        … 分析情報＝オッズ/人気/期待値/価値/市場の歪み（「〜わ」「あはん」）。
//   スミカ(sumika)    … 生活情報＝住居/食事/施設/総資産/村の立て直し（「ミミ様」「〜です/ください」）。
//   マクラ(makura)=観客/実況/熱狂、セレスティア(celestia)=価値/淘汰/世界の天井。
// =========================================================================

// ===== V1 sample events (§14 §25 + §10 §11 "V1") =====

// ★D1/D2解消＋do-then-explain（NARRATIVE_DESIGN P2）：講義をやめ「まず賭けさせる」。
//   賭式の条件は出走表のタブと選んだ一頭の払戻で確かめられる。
registerEvent({
  id: "first_race_intro_mimi",
  hook: "beforeRaceSelect",
  // ★まだ1戦も走っていない時だけ（2026-11-23）。第1話の出会いからは注目レースの出走表へ直行するので、
  //   一覧を初めて開くのが2戦め以降になる人に「レース場、ひろい！」を言わせない。
  condition: { once: true, test: () => ((state.player && state.player.completedRaces) || 0) === 0 },
  priority: 10,
  actions: [
    { type: "tutorial_message", speaker: "mimi", expr: "panic",
      text: "レース場、ひろ……ひろい！　どこ見たらいいの、これ……サケさん、助けて！" },
    { type: "tutorial_message", speaker: "sake_udada",
      text: "講義はしない。まず一回、好きな竜に賭けてこい。……話は、その後だ。" }
  ]
});

// ミズと最初に見比べる二頭は、夜市の会話を受けて出走表に出る。
// 区間と竜の相性は、その出走表で竜のカードを開くと比べられる。
// 賭式は出走表で切り替えて試せる。条件と選択中の頭数は券の横に表示する。
registerEvent({
  id: "mimi_strong_wind_first",
  hook: "afterRaceSelect",
  condition: { once: true, weather: "strong_wind" },
  actions: [
    { type: "dialogue", speaker: "mimi", expr: "panic",
      text: "強風です……耳が横に持っていかれますっ！" },
    { type: "dialogue", speaker: "sake_udada",
      text: "こういう日は翼の強さだけじゃない。風に煽られても、気性で立て直せる竜を見ろ。" }
  ]
});

// ★D3解消：毎レースの hit/miss VN は削除。リアクションは結果画面のミミ講評（recap_engine の
//   buildMimiRecap＝声表準拠の池）が一手に担う。VNの割り込み（二重リアクション）を根絶。

registerEvent({
  id: "first_bankruptcy_rescue",
  hook: "onBankruptcy",
  condition: { once: false },
  // §38 — 自動支給はやめ、ホームの「無心する」ボタンから受け取る方式に変更。
  // （rescue の額・計算は不変。受け取り方を“無心”の演出にしただけ。）
  // ★説明は最初の1回だけ（2026-11-13・Codex 3回め #7）。2回め以降も同じ説明を繰り返していて、村の人が
  //   「もう袋に分けてあるよ」と慣れていく笑いの横で、導線のほうは毎回はじめての案内をしていた。
  //   brokeCount＝これまでに無心した回数（ui_render.js の無心の会話と同じ数）。行き先（ホームの無心）は毎回言う。
  actions: [
    { type: "dialogue", speaker: "sake_udada",
      text: function () {
        const n = (state.player && state.player.brokeCount) || 0;
        if (n <= 0) return "ミミ、コインが尽きたな。…まだ終わりじゃない。ホームで『無心する』んだ。村のみんなが、少しずつ持ち寄って、そっと握らせてくれるさ。";
        if (n === 1) return "……また尽きたか。ホームの『無心する』だ。村の連中、たぶん待ってるぞ。";
        if (n === 2) return "わかってるな。ホームだ。……顔は、上げて行けよ。";
        const pool = ["……ホームへ行け。袋が待ってる。", "数えるのは、やめた。行ってこい、ミミ。", "尽きたな。……知ってた。ホームだ。"];
        return pool[n % pool.length];
      } }
  ]
});

registerEvent({
  id: "rank_up_celebration",
  hook: "onRankUp",
  condition: { once: false },
  actions: [
    // ★声表準拠（ミミ＝短文の畳みかけ→一拍→飯に着地。自分に「おめでとう」と言わせない・システム文の読み上げ禁止）
    // ★実機プレイ指摘（2026-08-02）：ランクは3本レール（実力/皆勤/大勝）なので**全敗でも上がる**のが正常。
    //   その時に「うそ！行けちゃう？」と喜ぶのは実績と噛み合わず違和感。台詞が戦績を見て分岐する。
    //   全敗昇格＝喜びでなく「場数を踏んだ手応え」のテンションで（ユーザー言「慣れてきたな、ミミ」）。
    { type: "dialogue", speaker: "mimi", e: "happy",
      text: function () {
        const w = (state.player && state.player.wins) || 0;
        if (w === 0) return "あっ、上のクラスの出走表！　わたし、もうこんなに通ったんだ……。";
        return "上のクラス、わたしも入れるんですかっ？　……どんな子がいるんだろ！";
      } }
  ]
});

// ★序盤の連敗ケア（2026-08-02・実機プレイ指摘「序盤に負け続けるとプレイヤーが苦しい。
//   ほめたり解説したり励ましたり、複勝やワイドを勧める必要がある」）。
//   既存「連敗の夜」(g5_losing_night) は第4話後＋ミズの門番つき＝序盤には出ない。
//   これは**最初から会っているサケ**が3連敗（未勝利）で一度だけ言う。
//   賭式の推奨は会話のみ＝レース数値・オッズ・配当に非干渉。
registerEvent({
  id: "early_losing_care",
  hook: "afterRaceResult",
  condition: { once: true,
    test: ctx => ((state.player && state.player.missRun) || 0) >= 3
               && ((state.player && state.player.wins) || 0) === 0 },
  priority: 7,
  // ★3連敗めで財布が空になったときは、結果画面では出さず、立て直してから最初のレース選択で出す（2026-11-14・event_hooks.js）。
  //   結果画面では「からっぽ → 無心の案内」だけにして、賭式の話は次に賭ける直前へ（ミミの一言 → 知らせ → 助言 の順）。
  deferWhileBroke: true,
  actions: [
    { type: "dialogue", speaker: "mimi", expr: "panic",
      text: "師匠……。もう、名前に丸をつけるのが怖いです。" },
    { type: "dialogue", speaker: "sake_udada",
      text: "じゃあ、二着でも三着でも、お前が名前を呼びたい竜は？", rehearse: "ticket" },
    { type: "dialogue", speaker: "mimi",
      text: "いますっ！　……あ。複勝なら、その子が三着に残っても、わたしの当たり……？" },
    { type: "dialogue", speaker: "sake_udada",
      text: "そうだ。二頭とも三着までに来ると思うなら、ワイドもある。どっちの走りを見たい？" }
  ]
});

// ★資産の初開示＝イベントB（2026-08-02・ASSET_ONBOARDING_REDESIGN §3-§4）。
//   第3話後半（2勝 or 到達3万）で、ミズが「値がついている」ことを初めて教える。
//   1話から内部で積んでいた資産が、ここで初めて数字として開く＝サプライズ。
//   褒めの原則：数字の出どころを本人の行動で言う。UIの開示は assetsConceptOpen()（同条件）が担う。
function _assetsRevealBrag(voice) {
  const tail = voice === "sake"
    ? "。それも村に返した分だ。"
    : "。どれも資産に数えてくれたのよ。";
  try {
    const col = state.player.collection || {};
    let dex = 0; for (const k in col) if (col[k] && col[k].unlocked) dex++;
    const won = state.player.wins || 0;
    const bits = [];
    if (state.player.rank >= 2) bits.push("ランクを" + state.player.rank + "まで上げた");
    if (dex > 0) bits.push("竜を" + dex + "頭おぼえた");
    if (won > 0) bits.push("単勝を" + won + "回当てた");
    if (!bits.length) bits.push("村での暮らしを積み重ねた");
    return bits.join("。") + tail;
  } catch (e) { return "一戦ずつ予想を重ねた" + tail; }
}
// ★借金の紹介（2026-08-02・ユーザー決裁「最初は借金がかさんでいた主人公」）。
//   初レースの結果後に一度だけ、サケが「村への借り＝3万」を告げる＝序盤の目標が立つ。
//   額は MIMI_DEBT0（第3話の関門と同額）。表示上の物語＝数値・関門は不変。
registerEvent({
  id: "debt_intro",
  hook: "afterRaceResult",
  priority: 8,
  // ★第1話でサケと出会ってから（2026-11-23）。第1話を読まずに走った人には、まだ名乗っていないサケが
  //   「ところでミミ」と名前で呼び、続く初陣祝いは名無しの「門前の女」が渡す、という食い違いになっていた。
  //   出会う前なら、出会ったあとの最初の結果画面で出る（once は発火時に消費）。
  condition: { once: true,
    test: () => (typeof mimiDebtLeft === "function") && mimiDebtLeft() > 0
      && (typeof chapterRead !== "function" || chapterRead("1")) },
  actions: [
    { type: "dialogue", speaker: "sake_udada",
      text: "ミミ、これを落としたぞ。船賃に宿代に装備代。……合わせて、三百万の借用書だ。" },
    { type: "dialogue", speaker: "mimi", expr: "panic",
      text: "さ、三百万！？　待ってください、もう一回、ゼロを数えさせて……！" },
    { type: "dialogue", speaker: "sake_udada",
      text: "二百九十七万は私が立て替えた。お前はまず、村に三万だ。勝ち星も、覚えた竜の数も、返済に入るぞ。" },
    { type: "dialogue", speaker: "mimi",
      text: "三万も、立て替えてくれた分も、ちゃんと返しますっ。……あの、竜の名前なら、もう覚えました！" }
  ]
});

// ★サケへの恩返し（2026-08-02）：自分の資産が借金の総額300万を超えた日、立替分を返しに行く。
//   コインは動かさない（表示・物語専用）＝サケが受け取らない形で決着する中盤のビート。
registerEvent({
  id: "sake_repay",
  hook: "afterRaceResult",
  priority: 7,
  condition: { once: true, requiredFlag: "assetsRevealed",
    test: () => (typeof MIMI_DEBT_TOTAL !== "undefined") && assetsPeak(state) >= MIMI_DEBT_TOTAL },
  actions: [
    { type: "dialogue", speaker: "mimi", expr: "happy",
      text: "師匠！　わたしの資産、300万を超えました。……立て替えの297万、お返しします！" },
    { type: "dialogue", speaker: "sake_udada",
      text: "——帳場はとっくに黒字だ。お前の紀行が島に客を呼んだ。その分でな。" },
    { type: "dialogue", speaker: "sake_udada",
      text: "その金は竜と飯に使え。借りを気にする暇があったら、次を勝て。" },
    { type: "dialogue", speaker: "mimi", expr: "happy",
      text: "っ……はい！　わたし、もっといい記事を書きますっ！" }
  ],
  effects: { setFlags: { sakeDebtSettled: true } }
});

// A（スミカの家計簿）が済んだか＝B（資産の開示）の露払い。
// ★実測で分かったこと：effects を持つイベントは「1フック1VN」の予算を素通りして必ず発火し、
//   セリフは同じ会話に**連結**される。だからフラグを見るだけでは、AとBが同じレースで
//   ひと続きに喋ってしまう（第3話の前半と後半という段が消える）。→ 1レース分あける。
function _assetsIntroDone() {
  try {
    if (!getStoryFlag("assetsIntroSeen")) {
      return !((typeof advisorMet === "function") && advisorMet("sumika"));   // fail-open：Aが起きえない筋ではBを止めない
    }
    var p = state.player;
    if (p.assetsIntroRace == null) { p.assetsIntroRace = p.completedRaces || 0; return false; }   // いま同じレースで立った
    return (p.completedRaces || 0) > p.assetsIntroRace;
  } catch (e) { return true; }
}

// ★イベントA（2026-08-02・ASSET_ONBOARDING_REDESIGN §4-A）：第3話前半＝暮らしの開放と同時に、
//   スミカが「暮らしの値段」という語を初出させる（ヒーローの表示語と一致させるため、ここが唯一の初出）。
//   まだ「資産」の語は出さない＝開示はイベントB（assets_reveal_*）の役目。順番を混ぜない。
registerEvent({
  id: "assets_intro_sumika",
  hook: "afterRaceResult",
  priority: 10,                                   // Bより先に出る（10 > 9/8）
  condition: { once: true, requiredFlag: "_chapter_intro_3",
    test: () => !getStoryFlag("assetsRevealed")
             && (typeof advisorMet === "function") && advisorMet("sumika") },
  actions: [
    { type: "dialogue", speaker: "sumika",
      text: "ミミ様。差し出がましいのですが……ミミ様の暮らし、帳面につけてみました。" },
    { type: "dialogue", speaker: "mimi", expr: "surprised",
      text: "ちょ、帳面！？　わ、わたしの生活、そんなに見られてたんですか……！" },
    { type: "dialogue", speaker: "sumika",
      text: "お部屋、お召し物、湯呑みひとつまで。——ぜんぶ合わせて『暮らしの値段』でございます。" },
    { type: "dialogue", speaker: "mimi",
      text: "わたしの生活に、値段……。……あの、正直に聞きます。しょぼいですか？" },
    { type: "dialogue", speaker: "sumika",
      text: "粗末とは言わせません。ミミ様は、床で寝ておられた頃から、ちゃんとここまで積まれた。" },
    { type: "dialogue", speaker: "sumika",
      text: "帳面は、増えたものを数えるためのものです。……ここから、増やしてまいりましょう。" },
    { type: "dialogue", speaker: "mimi", expr: "happy",
      text: "……はいっ！　まずは湯呑みを、もう一個！" }
  ],
  // ★このフラグが B（assets_reveal_*）の露払いになる。実測でA・Bが同じレースに乗ると、
  //   1フック1VNの予算でBの台詞と「島の経済が開放」の報せだけが飲まれていた（フラグは立つ）。
  effects: { setFlags: { assetsIntroSeen: true } }
});

registerEvent({
  id: "assets_reveal_mizu",
  hook: "afterRaceResult",
  priority: 9,
  condition: { once: true, requiredFlag: "_chapter_intro_3",
    test: () => !getStoryFlag("assetsRevealed")
             && _assetsIntroDone()                                   // ★A（スミカ）を先に済ませる
             && (typeof mimiDebtLeft !== "function" || mimiDebtLeft() <= 0)
             && assetsPeak(state) >= 30000
             && (typeof advisorMet === "function") && advisorMet("mizu") },
  actions: [
    { type: "dialogue", speaker: "mizu", text: "ほら、村の帳簿。ミミのところに赤い丸がついてるわ。三万、完済よ。" },
    { type: "dialogue", speaker: "mimi", expr: "surprised", text: "えっ、いつのまに！？　わたし、こんなにたくさん、持ってないです！" },
    { type: "dialogue", speaker: "mizu", text: () => _assetsRevealBrag("mizu") },
    { type: "dialogue", speaker: "mizu", text: "あはん。財布は軽くても、あなたの手帖には値がつくの。『島の経済』で内訳を見てごらん。" }
  ],
  effects: { setFlags: { assetsRevealed: true } }
});
// サケ代役版（ミズ未登場のケース・fail-closed対策）。内容は同じ事実を親方の声で。
registerEvent({
  id: "assets_reveal_sake",
  hook: "afterRaceResult",
  priority: 8,
  condition: { once: true, requiredFlag: "_chapter_intro_3",
    test: () => !getStoryFlag("assetsRevealed")
             && _assetsIntroDone()                                   // ★A（スミカ）を先に済ませる
             && (typeof mimiDebtLeft !== "function" || mimiDebtLeft() <= 0)
             && assetsPeak(state) >= 30000
             && !((typeof advisorMet === "function") && advisorMet("mizu")) },
  actions: [
    { type: "dialogue", speaker: "sake_udada", text: "ミミ。村に借りた三万は完済だ。よくやった。" },
    { type: "dialogue", speaker: "mimi", expr: "surprised", text: "もうですか！？　わたし、そんなに稼ぎましたっけ？" },
    { type: "dialogue", speaker: "sake_udada", text: () => _assetsRevealBrag("sake") },
    { type: "dialogue", speaker: "sake_udada", text: "『島の経済』を見てみろ。お前の手帖にも値がついてるぞ。" }
  ],
  effects: { setFlags: { assetsRevealed: true } }
});

// ★イベントC（2026-08-02・ASSET_ONBOARDING_REDESIGN §4-C）：第4話＝スマホを買って配信を始めた後。
//   毎朝の受取に「📡 インプレッション」という現代の語が加わる。★式は不変＝印税の内訳を
//   「読みに来た分」と「配信が届いた分」に**表示上だけ**分ける（合計は従来と1コインも変わらない）。
registerEvent({
  id: "impression_intro_makura",
  hook: "afterRaceResult",
  priority: 6,
  // ★スマホを買ったその走に重ねない（購入の場面と講座がひと続きの会話になってしまう）。
  //   既存の作法どおり unlockDelayRace で1走あける。
  condition: { once: true, requiredFlag: "phoneBought",
    test: () => {
      var c = (typeof advisorMet === "function") && advisorMet("makura");
      return (typeof unlockDelayRace === "function") ? unlockDelayRace("impression_intro", c, 1) : c;
    } },
  actions: [
    { type: "dialogue", speaker: "makura",
      text: () => {
        const p = state.player;
        const post = typeof makuraPostReviewed === "function" && makuraPostReviewed(p) && makuraPostSubject(p.makuraPostMemory,p);
        return post && !["text","camera"].includes(post.kind) ? "「" + post.name + "」の投稿、見た人がまた紀行を読みに来てるよ。" : "ミミちゃん、配信を見て紀行を読みに来る人もいるんだよ。";
      } },
    { type: "dialogue", speaker: "mimi", expr: "surprised", text: "えっ、配信から、わたしの記事まで？" },
    { type: "dialogue", speaker: "makura", text: "うん。朝の受け取りに出る『インプレッション』、あれが配信で届いた分。読者が待ってるよ、次の一枚。" }
  ],
  effects: { setFlags: { impressionKnown: true } }
});

registerEvent({
  id: "milestone_10k",
  hook: "onMilestone",
  condition: { once: true, test: ctx => ctx && ctx.kind === "coins_10000" },
  actions: [
    { type: "dialogue", speaker: "mimi", expr: "happy",
      text: "1万コイン……！ わたし、ここまで来られたんだ。よーし、もっと上を目指すぞっ！" }
  ]
});
registerEvent({
  id: "milestone_100m",
  hook: "onMilestone",
  condition: { once: true, test: ctx => ctx && ctx.kind === "coins_100000000" },
  actions: [
    { type: "dialogue", speaker: "sake_udada",
      text: "一億コインか。ミミ、桁をもう一度数えてくれ。……いや、やっぱり合ってるな。" }
  ]
});
registerEvent({
  id: "milestone_first_wide_hit",
  hook: "onMilestone",
  condition: { once: true, test: ctx => ctx && ctx.kind === "first_wide_hit" },
  actions: [
    { type: "dialogue", speaker: "sake_udada",
      text: "ワイドで初めて当てたな、ミミ。最後、どっちを見てた？" }
  ]
});

// ===== §10 Phase 2: More reactions / Region first-visit / Bet tutorials =====

// 8 region first-visit comments.
registerEvent({
  id: "first_visit_grand_clock",
  hook: "afterRaceSelect",
  condition: { once: true, region: "グランドクロック地域", test: () => state.player.completedRaces > 0 },
  actions: [{ type: "dialogue", speaker: "sake_udada",
    // ★直前の開幕でサケは「講義はしない。まず一回、好きな竜に賭けてこい」と言っている。次の画面で
    //   「基本を学ぶ場所／予想を組み立てる癖をつけよう」と講義を始めるのは食い違い（口調も「〜しよう」でサケではない）。
    //   場所の名乗りと、同じ一言の念押しだけにした（2026-11-13）。
    text: "時計塔が見えたら、グランドクロックだ。鐘が鳴るぞ。" }]
});
registerEvent({
  id: "first_visit_lumina",
  hook: "afterRaceSelect",
  condition: { once: true, region: "ルミナ地域" },
  actions: [{ type: "dialogue", speaker: "sake_udada",
    text: "ルミナだ。空が広く、風が強い。翼の安定した竜でないと、ここでは流される。" }]
});
registerEvent({
  id: "first_visit_ring_rosso",
  hook: "afterRaceSelect",
  condition: { once: true, region: "リングロッソ地域" },
  actions: [{ type: "dialogue", speaker: "sake_udada",
    text: "リングロッソだ。曲がる前に、どの竜が翼を畳むかな。" }]
});
registerEvent({
  id: "first_visit_caldera",
  hook: "afterRaceSelect",
  condition: { once: true, region: "カルデラ地域" },
  actions: [{ type: "dialogue", speaker: "sake_udada",
    text: "カルデラだ。熱気で火力自慢が人気を集めるが、最後までスタミナが保つかを見極めろ。" }]
});
registerEvent({
  id: "first_visit_mistlake",
  hook: "afterRaceSelect",
  condition: { once: true, region: "ミストレイク地域" },
  actions: [{ type: "dialogue", speaker: "sake_udada",
    text: "ミストレイク。視界が悪い時こそ、気性と回転で走れる竜が活きる。" }]
});
registerEvent({
  id: "first_visit_vento",
  hook: "afterRaceSelect",
  condition: { once: true, region: "ヴェント峡谷地域" },
  actions: [{ type: "dialogue", speaker: "sake_udada",
    text: "ヴェント峡谷だ。崖から風が吹き上がる。翼性能が、そのまま順位に出る。" }]
});
registerEvent({
  id: "first_visit_notte",
  hook: "afterRaceSelect",
  condition: { once: true, region: "ノッテムーンライト地域" },
  actions: [{ type: "dialogue", speaker: "mizu",
    text: "ノッテムーンライト。夜は観客が興奮し、人気が偏るわ、あはん。市場の熱を冷ましてから、値を読みなさい。" }]
});
registerEvent({
  id: "first_visit_lapan",
  hook: "afterRaceSelect",
  condition: { once: true, region: "ラパン祭典地域" },
  actions: [{ type: "dialogue", speaker: "mizu",
    text: "ラパン祭典地域。祭りの熱気がオッズを大きく歪めるわ、あはん。歪みこそ、価値の在り処よ。" }]
});

// ===== §10 Phase 3: Crybaby dragon (Poro) story + Village reactions =====

// ★ポロの門番＝poroFound()（単勝2勝目の発見アーク）が唯一。話者ゲート（顧問＝advisorMet）では塞げない：
//   下の3イベントは speaker が mimi/sake＝常時OKなのに、本文でポロを名指ししているため。
//   さらに poro は ORIGINAL_8＝全レースの既定出走表に居るので、ゲート無しだと「初レースの出走表」で
//   いきなり「泣き虫竜ポロちゃん」と出て、発見アークの命名オチが潰れる（once も空撃ちで消費）。
//   poro.js は event_registry.js より後に読み込まれるため typeof で確認し、判定不能なら出さない側に倒す。
function poroKnownForEvents() {
  try { return (typeof poroFound === "function") && !!poroFound(); } catch (e) { return false; }
}

registerEvent({
  id: "poro_first_sight",
  hook: "afterEntryList",
  condition: {
    once: true,
    test: ctx => poroKnownForEvents() && ctx && ctx.race && getRaceDragonIds(ctx.race).includes("poro")
  },
  actions: [{ type: "dialogue", speaker: "mimi", expr: "default",
    text: "あ……泣き虫竜ポロちゃん。泣いてるのに……足音は、落ち着いてる気がする。気のせい、かなあ。" }]
});

registerEvent({
  id: "poro_condition_unlock",
  hook: "afterRaceAnalysis",
  condition: {
    once: true,
    test: ctx => poroKnownForEvents() &&
      state.player.collection.poro && state.player.collection.poro.records.racesSeen >= 3
  },
  actions: [
    { type: "dialogue", speaker: "sake_udada",
      text: "ポロを3戦見たな。泣いているように見えるが、気性は安定している。複勝・ワイドで穴を拾うなら、覚えておけ。" },
    { type: "tutorial_message", speaker: "mimi", expr: "default",
      text: "……そっか。見た目じゃなくて、足音と試走を見るんですね。ひとつ、おぼえました。" }
  ]
});

registerEvent({
  id: "poro_first_place",
  hook: "afterRaceResult",
  condition: {
    once: true,
    test: ctx => poroKnownForEvents() && ctx && state.current && state.current.raceResult &&
      state.current.raceResult.entries.slice(0,3).some(e => e.dragon.id === "poro")
  },
  priority: 8,
  actions: [{ type: "dialogue", speaker: "mimi",
    text: "ポロちゃん、3着以内に入った……！ 泣いてても走れる、ちゃんと走れるんだね……ぐすっ。" }]
});

// ★称号入りに書き換え（2026-08-01・ユーザー決裁）。昇格の演出はこのVN1本に一本化する
//   （別にカットインを重ねると、昇格のたびにVN→カットインの二重になる）。
//   ★旧称「村レベル」が残っていたのも修正＝用語は「暮らしレベル」に一本化済み。
//   ★称号（LIVING_RANKS）こそ「いまどんな暮らしをしているか」を伝える言葉なので、
//     数字ではなく称号を言わせる。声表：スミカ＝丁寧語・呼称「ミミ様」。
function _lvTitle(ctx) {
  try {
    const lv = (ctx && ctx.newLevel) ||
      (state.player && ((state.player.village && state.player.village.level) || state.player.villageLevel));
    if (!lv) return null;
    const rk = (typeof LIVING_RANKS !== "undefined") ? LIVING_RANKS[lv - 1] : null;
    return { lv: lv, title: rk ? rk.title : null };
  } catch (e) { return null; }
}
registerEvent({
  id: "village_first_levelup",
  hook: "onVillageUpdate",
  condition: { once: true },
  priority: 5,
  actions: [{ type: "dialogue", speaker: "sumika",
    text: ctx => {
      const t = _lvTitle(ctx);
      return (t && t.title)
        ? `ミミ様、暮らしが一段あがりました。いまのミミ様は「${t.title}」です。……胸を張ってよろしいかと。`
        : "ミミ様、暮らしが一段あがりました。生活の土台が、着実に。";
    } }]
});
registerEvent({
  id: "village_levelup_generic",
  hook: "onVillageUpdate",
  condition: { once: false },
  actions: [{ type: "dialogue", speaker: "sumika",
    text: ctx => {
      const t = _lvTitle(ctx);
      if (t && t.title) return `ミミ様、暮らしレベルが ${t.lv}「${t.title}」に上がりました。賭金の上限と救済の基準も上がります。`;
      if (t) return `ミミ様、暮らしレベルが ${t.lv} に上がりました。賭金の上限と救済の基準も上がります。`;
      return "ミミ様、暮らしが一段、育ちました。賭金の上限と救済の基準も上がります。";
    } }]
});

// ===== §10 Phase 4: Rank intros + Major rival intros =====

registerEvent({
  id: "rank4_first_intro",
  hook: "afterRaceSelect",
  condition: { once: true, rankAtLeast: 4, test: ctx => ctx && ctx.race && ctx.race.rank === 4 },
  priority: 8,
  // ★D4：教訓の変奏をやめ「別の転」に書き分け（4=群衆／5=ミズの妙味／6=祭りの空気）。声表準拠。
  actions: [{ type: "dialogue", speaker: "sake_udada",
    text: "……客の声、聞こえるか。ああいう日は竜より先に、財布のほうが熱くなる。" }]
});
registerEvent({
  id: "rank5_first_intro",
  hook: "afterRaceSelect",
  condition: { once: true, rankAtLeast: 5, test: ctx => ctx && ctx.race && ctx.race.rank === 5 },
  priority: 8,
  actions: [{ type: "dialogue", speaker: "mizu",
    text: "竜王杯ね。桁が増えると、みんな急に“名前”で買い始めるの。……名前は走らないのに。ほら、妙味の匂いがしてきた。" }]
});
registerEvent({
  id: "rank6_first_intro_festival",
  hook: "afterRaceSelect",
  condition: { once: true, rankAtLeast: 6, test: ctx => ctx && ctx.race && ctx.race.rank === 6 },
  priority: 8,
  actions: [{ type: "dialogue", speaker: "sake_udada",
    text: "祝祭級だ。……この太鼓の音はな、竜の脚も客の財布も軽くする。浮つくなよ。浮ついた金がいちばん旨いのは、胴元だ。" }]
});
registerEvent({
  id: "rank7_first_intro_shinto",
  hook: "afterRaceSelect",
  condition: { once: true, raceId: "race_lapan_shinto_grand" },
  priority: 10,
  actions: [
    { type: "dialogue", speaker: "mimi", expr: "happy",
      text: "神兎大レース……竜レース界の、頂点。こんな場所に、わたしが立てるなんて……！" },
    { type: "dialogue", speaker: "sake_udada",
      text: "長距離マラソン、最高峰の竜たち、観衆の熱狂だ。ここまで来たなら、胸を張れ。" }
  ]
});
// ★ミズの行は分離（元は rank7_first_intro_shinto の3行目）。同居のままだと、物語を飛ばして
//   第2話未読のまま神兎大レースへ来た人は「ミミ＋サケだけ出て once 消費」or「イベント全体が持ち越し」に
//   なる。分離すれば、ミミ/サケは頂点の瞬間に喋り、ミズは出会った後の同レースでちゃんと喋る。
registerEvent({
  id: "rank7_first_intro_shinto_mizu",
  hook: "afterRaceSelect",
  condition: { once: true, raceId: "race_lapan_shinto_grand" },
  priority: 9,
  actions: [
    { type: "dialogue", speaker: "mizu",
      text: "妙味は巨額の配当よ、あはん。市場のハイプを冷静に剥がせる者だけが、残るの。" }
  ]
});

registerEvent({
  id: "rival_intro_phenix",
  hook: "afterEntryList",
  condition: { once: true, test: ctx => ctx && ctx.race && getRaceDragonIds(ctx.race).includes("phenix") },
  priority: 7,
  actions: [
    { type: "dialogue", speaker: "mimi", expr: "happy",
      text: "鳳凰竜フェニックス……！ 黄金の翼の、伝説の竜さん。わぁ、観客が大歓声ですっ！" }
  ]
});
// ★ミズの行は分離（元は rival_intro_phenix の2行目）。フェニックス初出走はランク4＝総資産は足りるが、
//   _chapter_intro_2 は「物語を実際に読んだ」フラグなので、物語を飛ばした人はミズ未登場のまま到達しうる。
//   同居のままだとミミの行だけ出て once を消費し、ミズの講釈が二度と出なくなる。
registerEvent({
  id: "rival_intro_phenix_mizu",
  hook: "afterEntryList",
  condition: { once: true, test: ctx => ctx && ctx.race && getRaceDragonIds(ctx.race).includes("phenix") },
  priority: 6,   // ミミの行(7)の直後。同点の raika/stella/glaze より先に登録＝並び順は維持。
  actions: [
    { type: "dialogue", speaker: "mizu",
      text: "ただし市場は本命視しすぎるわ、あはん。これだけ買われて、まだ値ごろ……？ 期待値を疑いなさい。" }
  ]
});
registerEvent({
  id: "rival_intro_raika",
  hook: "afterEntryList",
  condition: { once: true, test: ctx => ctx && ctx.race && getRaceDragonIds(ctx.race).includes("raika") },
  priority: 6,
  actions: [{ type: "dialogue", speaker: "sake_udada",
    text: "雷角竜ライカ。電光石火の逃げ脚だが、気性が荒い。ハイペースを作るが、自分も終盤で苦しくなる。" }]
});
registerEvent({
  id: "rival_intro_stella",
  hook: "afterEntryList",
  condition: { once: true, test: ctx => ctx && ctx.race && getRaceDragonIds(ctx.race).includes("stella") },
  priority: 6,
  actions: [{ type: "dialogue", speaker: "sake_udada",
    text: "星光竜ステラ。差し脚で、翼も気性も安定しとる。夜や霧でも崩れん、隠れた本格派だ。" }]
});
registerEvent({
  id: "rival_intro_glaze",
  hook: "afterEntryList",
  condition: { once: true, test: ctx => ctx && ctx.race && getRaceDragonIds(ctx.race).includes("glaze") },
  priority: 6,
  actions: [{ type: "dialogue", speaker: "sake_udada",
    text: "氷甲竜グレイズ。地味だが耐久・気性・スタミナが揃ってる。長距離・霧・耐久戦で値段以上を見せるタイプだ。" }]
});

// ===== ★G5（NARRATIVE_DESIGN）: 100万→1億グラインド帯の中間イベント =====
// 空白帯に「転」のある掛け合いを置く（4章既読から・once・表示専用＝レース数値不変）。
// 連敗カウンタ p.missRun は checkEconomyMilestones（state.js）が更新する表示メタ。

// 連敗の夜（転＝ミズは負けた夜の数字を「市場が返す借用書」と読む）
registerEvent({
  id: "g5_losing_night",
  hook: "afterRaceResult",
  condition: { once: true, requiredFlag: "_chapter_intro_4",
    test: ctx => ((state.player && state.player.missRun) || 0) >= 4 },
  priority: 6,
  actions: [
    { type: "dialogue", speaker: "mizu", text: "4連敗。……ふふ、いい顔になってきたじゃない。" },
    { type: "dialogue", speaker: "mimi", expr: "panic", text: "笑いごとじゃないですよぅ……お財布が、軽い……。" },
    { type: "dialogue", speaker: "mizu", text: "覚えておきなさい。相場はね、痛かった夜の数字だけ、ちゃんと返してくるの。" },
    { type: "dialogue", speaker: "mimi", expr: "default", text: "……返して、くれますかね。" },
    { type: "dialogue", speaker: "mizu", text: "返させるのよ。——荒れた日は、値札が嘘をつく。……拾いに行くわよ、ミミ。" }
  ]
});
// 中間点500万（サケ＝金が増えたときこそ飯の心配をする親方肌）
registerEvent({
  id: "g5_mid_5m",
  hook: "afterRaceResult",
  condition: { once: true, requiredFlag: "_chapter_intro_4",
    test: () => assetsPeak(state) >= 5000000 },
  priority: 6,
  actions: [
    { type: "dialogue", speaker: "sake_udada", text: "総資産500万。……ハッ、あの行き倒れがな。" },
    { type: "dialogue", speaker: "mimi", expr: "happy", text: "えへへ、それ、褒めてます？" },
    { type: "dialogue", speaker: "sake_udada", text: "褒めてない。……飯は食ってるか。金が増えると、飯を忘れる奴が出る。" },
    { type: "dialogue", speaker: "mimi", expr: "smile", text: "食べてます！　むしろ、食べる量は増えました！" },
    { type: "dialogue", speaker: "sake_udada", text: "なら、いい。" }
  ]
});
// 行政の横槍＝中間点5000万（転＝スミカ章の事件。聴取の通達が「島に数えられた」証になる）
registerEvent({
  id: "g5_admin_audit",
  hook: "afterRaceResult",
  condition: { once: true, requiredFlag: "_chapter_intro_4",
    test: () => assetsPeak(state) >= 50000000 },
  priority: 6,
  actions: [
    { type: "dialogue", speaker: "sumika", text: "ミミ様。行政より通達です。……『個人資産の急拡大について、聴取を行う』と。" },
    { type: "dialogue", speaker: "mimi", expr: "panic", text: "ちょ、聴取!?　わたし、脱税してませんよ!?　領収書、ぜんぶ枕の下です！" },
    { type: "dialogue", speaker: "sumika", text: "保管場所から是正しましょう。……ですがご安心を。書類はわたくしが巻きます。" },
    { type: "dialogue", speaker: "sumika", text: "それに、これは好機です。行政が目をつけた——島の経済で、無視できない大きさになったということですから。" },
    { type: "dialogue", speaker: "mimi", expr: "smile", text: "……そっか。わたし、島に数えられてるんだ。" },
    { type: "dialogue", speaker: "sumika", text: "はい。……次は、数える側に回りましょう、ミミ様。" }
  ]
});

// ===== ★G8（NARRATIVE_DESIGN）: クリア後＝好敵手の再来（ファンレター l_rival の伏線回収）=====
// 終章クリア（edFlag）後の日常レースに、手紙の主が静かに現れる。顔なし（narrator経由）＝
// 新キャスト追加なしで cast/gate 契約を守る。表示専用＝予想対決は雰囲気のみ・数値不変。
registerEvent({
  id: "g8_rival_return",
  hook: "afterRaceSelect",
  condition: { once: true,
    test: () => !!(state.player && state.player.epilogue && state.player.epilogue.edFlag) },
  priority: 7,
  actions: [
    { type: "dialogue", speaker: "narrator", text: "レース場の出口。予想板の前に、旅装の男がひとり。……ミミの顔を見て、ふっと笑った。" },
    { type: "dialogue", speaker: "narrator", text: "「手紙は、読んだか。——次のレース、俺は自分の目で選ぶ。お前もそうしろ」　それだけ言って、男は窓口へ歩いていく。" },
    { type: "dialogue", speaker: "mimi", expr: "panic", text: "え……あの人、まさか、手紙の……！" },
    { type: "dialogue", speaker: "mimi", expr: "default", text: "……受けて立ちます。わたしは、わたしの目で選ぶだけ！" },
    { type: "dialogue", speaker: "narrator", text: "好敵手との静かな再戦が、日常のレースに混ざっていく。——島の賭場は、今日も平常運転。" }
  ]
});

// ===== EXTENSION POINT — §10 Phase 5+: Full story arcs go here =====
// Append additional dialogue/story beats for future phases below.

// =============================================================================
// 🏝 島側の行動の見返り＝「節目」（2026-08-01・R3／正本 docs/REWARD_LOOP_DESIGN.md）
// =============================================================================
// ★原則（ユーザー決裁）：「プレイヤーが何かをやるたびに、その見返りとしてイベントが見られる」。
// ★個別の反応は既にある（食べれば react、服は DLG.OUTFIT、スポットは到着VN、撮影は☆評価、
//   ノードは showLifeCutin、スカウトは竜ごとの一言）。ここで足すのは**節目**だけ。
//   個別を置き換えない＝上に重なる。
// ★門番（[[cast-appearance-gate]]）：未登場の顧問は喋らせない。fail-closed で
//   advisorMet が無い/偽なら、そのイベントは発火しない。
// ★表示専用＝レースの着順・オッズ・配当には非干渉。
const _met = k => { try { return typeof advisorMet === "function" && advisorMet(k); } catch (e) { return false; } };

// ── 🍜 食べる ────────────────────────────────────────────────────────
registerEvent({
  id: "milestone_meal_first", hook: "onMeal", condition: { once: true }, priority: 10,
  actions: [
    { type: "dialogue", speaker: "mimi", text: ctx => `${(ctx && ctx.meal && ctx.meal.name) || "屋台のごはん"}……っ、おいしい。ちゃんとした、ごはんだ……。` },
    { type: "dialogue", speaker: "sake_udada", text: "そうだ。まず食え。……島は、腹が減っていると狭く見える。" }
  ]
});
registerEvent({
  id: "milestone_meal_5", hook: "onMeal",
  condition: { once: true, test: ctx => ctx && ctx.totalEaten >= 5 },
  actions: [{ type: "dialogue", speaker: "mimi", text: "5品目。……この島、食べ物の名前を覚えるだけで一日終わっちゃう。" }]
});
registerEvent({
  id: "milestone_meal_10", hook: "onMeal",
  condition: { once: true, test: ctx => ctx && ctx.totalEaten >= 10 && _met("sumika") },
  actions: [{ type: "dialogue", speaker: "sumika", text: "ミミ様。食べ歩きも、もう十品ですか。……食費ではなく、これは取材費として計上いたします。" }]
});
registerEvent({
  id: "milestone_meal_25", hook: "onMeal",
  condition: { once: true, test: ctx => ctx && ctx.totalEaten >= 25 && _met("makura") },
  actions: [{ type: "dialogue", speaker: "makura", text: "25品！？ もうグルメ配信じゃん。竜よりごはんで有名になっちゃうよ！" }]
});

// ── 🏝 出かける ──────────────────────────────────────────────────────
registerEvent({
  id: "milestone_spot_first", hook: "onSpotVisit", condition: { once: true }, priority: 10,
  actions: [{ type: "dialogue", speaker: "mimi", text: "レース場の外にも、島ってこんなに広かったんだ……。" }]
});
registerEvent({
  id: "milestone_spot_5", hook: "onSpotVisit",
  condition: { once: true, test: ctx => ctx && ctx.totalSeen >= 5 },
  actions: [{ type: "dialogue", speaker: "mimi", text: "5か所目。……歩いた道が、ちょっとずつ地図になってきた。" }]
});
registerEvent({
  id: "milestone_spot_15", hook: "onSpotVisit",
  condition: { once: true, test: ctx => ctx && ctx.totalSeen >= 15 && _met("mizu") },
  actions: [{ type: "dialogue", speaker: "mizu", text: "あなた、最近いろんな通りで見かけるわね。……あはん。足で見た情報は、オッズより正直よ。" }]
});
registerEvent({
  id: "milestone_spot_30", hook: "onSpotVisit",
  condition: { once: true, test: ctx => ctx && ctx.totalSeen >= 30 },
  actions: [{ type: "dialogue", speaker: "narrator", text: "30か所。——この島で、ミミの知らない道のほうが少なくなってきた。" }]
});

// ── 📸 撮る ──────────────────────────────────────────────────────────
registerEvent({
  id: "milestone_photo_first", hook: "onPhoto", condition: { once: true }, priority: 10,
  actions: [{ type: "dialogue", speaker: "mimi", text: ctx=>ctx.stars>1 ? "やった、撮れた！　この一枚、紀行に載せたいですっ。" : "ちょっとぶれたけど……目の前にあった光、ちゃんと写ってます！" }]
});
registerEvent({
  id: "milestone_photo_star3", hook: "onPhoto",
  condition: { once: true, test: ctx => ctx && ctx.stars >= 3 },
  actions: [{ type: "dialogue", speaker: "mimi", text: "見て、ぴったり！　シャッターを押すとき、息、止めてました……！" }]
});

// ── 👗 服 ────────────────────────────────────────────────────────────
registerEvent({
  id: "milestone_outfit_5", hook: "onOutfit",
  condition: { once: true, test: ctx => ctx && ctx.totalOwned >= 5 },
  actions: [{ type: "dialogue", speaker: "mimi", text: "5着目。……着るものを選べるって、こんなに気分がちがうんだ。" }]
});
registerEvent({
  id: "milestone_outfit_10", hook: "onOutfit",
  condition: { once: true, test: ctx => ctx && ctx.totalOwned >= 10 && _met("makura") },
  actions: [{ type: "dialogue", speaker: "makura", text: "衣装10着！ 毎回ちがう画が撮れるって、それだけで強いよ？" }]
});

// ── 🌳 くらしツリー ──────────────────────────────────────────────────
registerEvent({
  id: "milestone_node_first", hook: "onLifeNode", condition: { once: true }, priority: 10,
  actions: [{ type: "dialogue", speaker: "mimi", text: "……これ、生活が一個ぶん、ちゃんとした。" }]
});

// =========================================================================
// R4：横断の見返り＝**島でやったことに、レース場の側が反応する**
// =========================================================================
// 正本: docs/REWARD_LOOP_DESIGN.md
//
// ★ここが本命（R1〜R3で足りなかった層）：
//   個別の反応（食べた瞬間の react 等）＝R1で既にある。節目の反応＝R3で足した。
//   だが**島とレース場が別世界のまま**だった。島を歩いても顧問は何も知らない顔をしていた。
//   顧問が「昨日、灯籠通りに居たでしょう」と**名指しで**触れた瞬間、世界がひとつに繋がる。
//
// ★実装の要点（ここを守ること）：
//   ①**具体名で言う**。「観光してるね」では誰の話でもない。実際に行った場所・食べた品の名前を出す。
//     text は関数を取れる（event_hooks.js:177）ので、発火時に state から実名を引く。
//   ②**名前が引けないときは発火しない**（test で name の存在まで確かめる）。
//     「、行った？」のような穴あき台詞を絶対に出さない。
//   ③**once: true**＝繰り返さない。afterRaceSelect は毎レース通るフックなので、
//     once を外すと顧問が毎回同じ雑談をする＝レースのテンポを壊す。
//   ④**門番（_met）を必ず通す**。未登場の顧問に喋らせない（fail-closed・[[cast-appearance-gate]]）。
//   ⑤表示専用＝レースの着順・オッズ・配当・FinalPower には一切触れない。
// =========================================================================

// ── 島の実績を「実名で」引くヘルパ（引けなければ null＝発火しない）──────
// ★キーの挿入順＝訪問順／実食順なので、末尾＝**いちばん最近**。
//   「昨日〜に居たでしょう」が本当に最近の出来事になる。
function _r4LastSpotName() {
  try {
    if (typeof KONRON_SPOTS === "undefined") return null;
    const ids = Object.keys(((state.player || {}).kurashi || {}).spotsSeen || {}).filter(id => KONRON_SPOTS[id]);
    if (!ids.length) return null;
    const s = KONRON_SPOTS[ids[ids.length - 1]];
    return (s && s.name) || null;
  } catch (e) { return null; }
}
function _r4SpotCount() {
  try { return Object.keys(((state.player || {}).kurashi || {}).spotsSeen || {}).length; } catch (e) { return 0; }
}
function _r4LastMealName() {
  try {
    if (typeof MEALS === "undefined" || typeof mealData !== "function") return null;
    const ids = Object.keys(mealData().eaten || {});
    if (!ids.length) return null;
    const m = MEALS.find(x => x.id === ids[ids.length - 1]);
    return (m && m.name) || null;
  } catch (e) { return null; }
}
function _r4MealCount() { return typeof mealEatenCount === "function" ? mealEatenCount() : 0; }
function _r4Masterpieces() { try { return ((state.player || {}).kurashi || {}).masterpieces || 0; } catch (e) { return 0; } }
function _r4Scouted() { try { return scoutedRoster().length; } catch (e) { return 0; } }
function _r4Outfits() { try { return OUTFITS.filter(x => outfitOwned(x)).length; } catch (e) { return 0; } }

// ── 🏝 出かけたことに、顧問が触れる ────────────────────────────────
registerEvent({
  id: "x_mizu_saw_you_out", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("mizu") && _r4SpotCount() >= 3 && !!_r4LastSpotName() },
  actions: [
    { type: "dialogue", speaker: "mizu",
      text: () => `昨日、${_r4LastSpotName()}に居たでしょう。……見てましたよ、あはん。` },
    { type: "dialogue", speaker: "mizu",
      text: "いいことです。竜は島で育つの。島を知らない人の予想は、数字だけになる。" }
  ]
});

registerEvent({
  id: "x_sumika_island_walker", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("sumika") && _r4SpotCount() >= 15 },
  actions: [
    { type: "dialogue", speaker: "sumika",
      text: () => `島を${_r4SpotCount()}か所。……あなた、もう観光客じゃないわね。` },
    { type: "dialogue", speaker: "sumika",
      text: "住んでる人の顔になってきた。悪くないわ、その顔で買いなさい。" }
  ]
});

// ── 🍜 食べたことに、顧問が触れる ──────────────────────────────────
registerEvent({
  id: "x_sake_you_ate", hook: "afterRaceSelect",
  condition: { once: true, test: () => _r4MealCount() >= 5 && !!_r4LastMealName() },
  actions: [
    { type: "dialogue", speaker: "sake_udada",
      text: () => `${_r4LastMealName()}か。……ふん、悪くない選び方をする。` },
    { type: "dialogue", speaker: "sake_udada",
      text: "腹が減った奴の予想は荒れる。食え。それも予想のうちだ。" }
  ]
});

registerEvent({
  id: "x_makura_food_content", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("makura") && _r4MealCount() >= 15 },
  actions: [
    { type: "dialogue", speaker: "makura",
      text: () => `島のごはん、${_r4MealCount()}品も食べてるの？ ……それ、もうコンテンツだよ。` },
    { type: "dialogue", speaker: "makura",
      text: "予想が当たらない日でも、ごはんの画は伸びる。覚えといて、それって強さだから。" }
  ]
});

// ── 📸 撮ったことに、顧問が触れる ──────────────────────────────────
registerEvent({
  id: "x_makura_saw_photo", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("makura") && _r4Masterpieces() >= 1 && !!_r4LastSpotName() },
  actions: [
    { type: "dialogue", speaker: "makura",
      text: () => {
        const kz = state.player.kurashi || {};
        const id = Object.keys(kz.photoStars || {}).find(k => kz.photoStars[k] === 3);
        const spot = id && typeof KONRON_SPOTS !== "undefined" && Object.hasOwn(KONRON_SPOTS,id) && KONRON_SPOTS[id];
        return "ねえ、" + (spot ? spot.name + "の一枚。" : "あの写真。") + "ミミちゃんが撮ったの？";
      } },
    { type: "dialogue", speaker: "makura",
      text: "あの写真を見て、あたし、次の休みに行く場所が決まったよ。" }
  ]
});

// ── 🌴 竜を迎えたことに、顧問が触れる ──────────────────────────────
registerEvent({
  id: "x_mizu_stable_grows", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("mizu") && _r4Scouted() >= 2 },
  actions: [
    { type: "dialogue", speaker: "mizu",
      text: () => `龍舎、${_r4Scouted()}頭になったそうね。……あなた、集める側になってきたわ。` },
    { type: "dialogue", speaker: "mizu",
      text: "近くで見た竜の走りは、数字より正確よ。あはん、それはもう分かってるでしょ？" }
  ]
});

// ── 👗 着替えたことに、顧問が触れる ────────────────────────────────
registerEvent({
  id: "x_sumika_dressed_up", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("sumika") && _r4Outfits() >= 3 },
  actions: [
    { type: "dialogue", speaker: "sumika",
      text: "ミミ様、そのお召し物、よくお似合いです。" },
    { type: "dialogue", speaker: "sumika",
      text: "どうぞ、着て歩く時間もたっぷりお取りくださいね。" }
  ]
});

// ── 🌳 暮らしが整ったことに、顧問が触れる ──────────────────────────
registerEvent({
  id: "x_sake_life_settled", hook: "afterRaceSelect",
  condition: { once: true, test: () => {
    try { return Object.keys((state.lifeTree || {}).unlocked || {}).length >= 8; } catch (e) { return false; }
  } },
  actions: [
    { type: "dialogue", speaker: "sake_udada",
      text: "……顔つきが変わったな。寝床が定まった奴の顔だ。" },
    { type: "dialogue", speaker: "sake_udada",
      text: "焦った金は、焦った買い方をする。落ち着いた奴の金は、落ち着いて増える。" }
  ]
});

// =========================================================================
// STEP3（2026-08-01）：いちばん長い区間に、いちばん中身が無い問題への手当て
// =========================================================================
// 正本: docs/PACING_EXECUTION_DIRECTIVE.md STEP3／方針 docs/PACING_DESIGN_RESEARCH.md v2 D6
//
// ★実測で分かっていたこと：顧問の台詞は サケ28／ミズ12／スミカ6／マクラ4／**セレスティア0**。
//   要求は第4話→第5話で×100、第5話→EDで×10と伸びるのに、**中身は逆に減っていく**。
//   終章の主役セレスティアがレース場で一度も喋らないのは、いちばん長い旅がいちばん静かという状態。
// ★ここで足すのは台詞だけ。進行にもレース数値にも触れない（純粋な密度の手当て）。
// ★門番は必ず通す（fail-closed）。表情は _cut→expr→smile→default の自動フォールバックがあるので
//   実在キー（default/smile/serious/sad）を使う。
// =========================================================================

// ── 🌌 セレスティア：終章の主役に、日常のレースを語らせる ──────────────
// ★答えは絶対に言わせない（神眼は最終決戦の切り札。ここで先に見せない）。
//   「視える人が、視えないことを面白がる」という距離感で書く。
registerEvent({
  id: "x_celes_first_ordinary", hook: "afterRaceSelect",
  condition: { once: true, requiredFlag: "_chapter_intro_5", test: () => _met("celestia") },
  actions: [
    { type: "dialogue", speaker: "celestia", expr: "smile",
      text: "あっ、その席、わたしも狙ってたのに。……半分、空いてる？" },
    { type: "dialogue", speaker: "celestia", expr: "serious",
      text: "あ、こっちに座るね。ミミちゃん、次のレース、どの子を見るの？" }
  ]
});
registerEvent({
  id: "x_celes_why_watch", hook: "afterRaceSelect",
  condition: { once: true, requiredFlag: "_chapter_intro_5", test: () => _met("celestia") },
  actions: [
    { type: "dialogue", speaker: "celestia",
      text: "負ける子だって、最後のひと伸びは見たいよ。せっかく、こんなにいい席なんだもの。" }
  ]
});
registerEvent({
  id: "x_celes_on_crowd", hook: "afterRaceSelect",
  condition: { once: true, requiredFlag: "_chapter_intro_5", test: () => _met("celestia") },
  actions: [
    { type: "dialogue", speaker: "celestia", expr: "smile",
      text: "今の、後ろの席のおじさんだ。さっきからずっと、同じ子の名前を呼んでるよ。" }
  ]
});
registerEvent({
  id: "x_celes_on_mimi", hook: "afterRaceSelect",
  condition: { once: true, requiredFlag: "_chapter_intro_5", test: () => _met("celestia") },
  actions: [
    { type: "dialogue", speaker: "celestia", expr: "serious",
      text: "ミミちゃん、今、声だけで十人ぶんはあったよ。" },
    { type: "dialogue", speaker: "mimi",
      text: "……えっと、それ、褒められてます……？" },
    { type: "dialogue", speaker: "celestia", expr: "smile", text: "うん。次は、わたしのぶんもお願い。" }
  ]
});
registerEvent({
  id: "x_celes_late_warning", hook: "afterRaceSelect",
  condition: { once: true, requiredFlag: "_chapter_intro_5",
    test: () => _met("celestia") && (((state.player || {}).completedRaces || 0) >= 60) },
  actions: [
    { type: "dialogue", speaker: "celestia", expr: "serious",
      text: "ねえ、ミミちゃん。この次のレース、何を買うの？" },
    { type: "dialogue", speaker: "celestia",
      text: "ううん、名前はあとでいいよ。先に、どこを見て決めたか聞かせて。" }
  ]
});

// ── 🎤 マクラ：第4話の長旅を持たせる（4本→計9本）────────────────────
registerEvent({
  id: "x_makura_pace", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("makura") },
  actions: [{ type: "dialogue", speaker: "makura",
    text: "毎日おなじ熱量で叫んでたら、あたし三日で喉つぶれる。……抜くとこ抜くのも、技術なんだよ。" }]
});
registerEvent({
  id: "x_makura_picture", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("makura") },
  actions: [{ type: "dialogue", speaker: "makura",
    text: "勝った竜より、負けて泣いてるお客さんのほうが画になる日がある。……意地悪で言ってないよ。それも競技の顔だから。" }]
});
registerEvent({
  id: "x_makura_name", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("makura") && (((state.player || {}).completedRaces || 0) >= 40) },
  actions: [
    { type: "dialogue", speaker: "makura",
      text: "ミミちゃんの名前、実況席で噛まなくなったよ。最初は「よ、予想家ミミさん」だったのにね。" },
    { type: "dialogue", speaker: "mimi", text: "覚えててくださったんですね……！" },
    { type: "dialogue", speaker: "makura", text: "仕事だもん。……まあ、それだけでもないけど。" }
  ]
});
registerEvent({
  id: "x_makura_long_road", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("makura") && (((state.player || {}).completedRaces || 0) >= 70) },
  actions: [{ type: "dialogue", speaker: "makura",
    text: "ここからが長いよ。伸びが止まったみたいに感じる時期が、必ず来る。……そこでやめちゃう人を、何人も見てきた。" }]
});
registerEvent({
  id: "x_makura_stream", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("makura") && (typeof getStoryFlag === "function") && getStoryFlag("phoneBought") },
  actions: [{ type: "dialogue", speaker: "makura",
    text: "配信、始めたんだね。……見られる側は、外した日のぶんも全部残る。それでもやるなら、あたしは全力で応援する。" }]
});

// ── 🔄 各章の「転」＝予想を裏切る一撃に台詞を当てる ────────────────────
// ★新しい判定は作らない。afterRaceResult に既に渡っている ctx（hit / popularityRank / bigLoss）だけを見る。
registerEvent({
  id: "x_twist_longshot", hook: "afterRaceResult",
  condition: { once: true, test: ctx => ctx?.popularityRank > 1 &&
    ctx.popularityRank === state.current?.oddsResult?.oddsData?.length },
  actions: [{ type: "dialogue", speaker: "mizu",
    text: ctx => `単勝${ctx.popularityRank}番人気で、一着。……ミミ、そのオッズ表、私にくれる？　次にこの子が走る日の分と並べてみたいの。` }]
});
// 本命を外したときは答え合わせの着順から、その一戦の気になった竜を追える。
registerEvent({
  id: "x_twist_big_loss", hook: "afterRaceResult",
  condition: { once: true, test: ctx => ctx && ctx.bigLoss && _met("sumika") },
  actions: [
    { type: "dialogue", speaker: "sumika",
      text: "大きく賭けて、大きく外した。……顔を上げなさい、みっともない。" },
    { type: "dialogue", speaker: "sumika",
      text: "ここで覚えることは一つだけ。減らない場所にお金を置いておくこと。それが暮らしよ。" }
  ]
});

// ── 📱 ぴょこったー：投稿したことに、マクラと島が反応する（★2026-12-11）────────────
//   表示専用。フォロワー・印税・レースの数値には触れない（投稿の本数と、反応の印だけを見る）。
const _snsMyPosts = () => { try { const s = (state.player || {}).sns; return (s && s.myPosts) || []; } catch (e) { return []; } };
// 初投稿は投稿写真に最初の返信を添える。別の台詞窓をその背後に出さない。
registerEvent({
  id: "sns_post_5", hook: "onSnsPost",
  condition: { once: true, test: ctx => ctx && ctx.totalPosts === 5 && _met("makura") },
  actions: [
    { type: "dialogue", speaker: "mimi", text: "五枚目、載せました。……並べて見ると、わたし、こんなところで足を止めてたんですね。" },
    { type: "dialogue", speaker: "makura", text: "それがミミちゃんのチャンネルの色。迷ったら、自分がいちばん長く見てたものを撮ればいいよ。" }
  ]
});
registerEvent({
  id: "sns_post_15", hook: "onSnsPost",
  condition: { once: true, test: ctx => ctx && ctx.totalPosts === 15 && _met("makura") },
  actions: [
    { type: "dialogue", speaker: "makura", text: "投稿十五本。アーカイブって呼べる量になってきた。昔の投稿にも、まだハートが増えてるの知ってる？" },
    { type: "dialogue", speaker: "mimi", expr: "surprised", text: "えっ、最初の投稿にも……！？　あの日のこと、誰かがいま見てくれてるんですね。" },
    { type: "dialogue", speaker: "makura", text: "そう。残るってのは、こわいだけじゃないんだよ。" }
  ]
});
// 投稿が伸びた（バズの印が付いた）後の最初のレース選択で、マクラが声をかける。
registerEvent({
  id: "x_makura_buzz", hook: "afterRaceSelect",
  condition: { once: true, test: () => _met("makura") && typeof myPostBuzzing === "function" && _snsMyPosts().some(myPostBuzzing) },
  actions: [
    { type: "dialogue", speaker: "makura", text: "ミミちゃん、投稿伸びてる！　同じ一枚が、知らない人のとこまで回ってる。いわゆる、バズ。" },
    { type: "dialogue", speaker: "mimi", expr: "panic", text: "ばず……！？　な、なにか悪いことしましたか、わたし！？" },
    { type: "dialogue", speaker: "makura", text: "してないしてない。……ただ、明日も同じ温度で投稿してね。伸びた次の日にやめちゃう人、多いから。" }
  ]
});

// ★2026-12-11 節目の会話の背景（id → images/bg/<名>.webp）。足す/消すだけで反映。
//   操作の説明（チュートリアル）とレース直後のひとことには付けない＝画面のボタンを隠さないため。
var EVENT_BG = {
  debt_intro: "images/bg/first_meeting_gate.webp", assets_intro_sumika: "office", assets_reveal_mizu: "office", assets_reveal_sake: "office", g5_admin_audit: "office",
  sake_repay: "stable", poro_first_sight: "stable", poro_condition_unlock: "stable", poro_first_place: "stable",
  x_mizu_stable_grows: "stable", x_sake_life_settled: "stable", x_sake_you_ate: "stable",
  impression_intro_makura: "studio", x_makura_food_content: "studio", x_makura_saw_photo: "studio", x_makura_pace: "studio",
  x_makura_picture: "studio", x_makura_name: "studio", x_makura_long_road: "studio", x_makura_stream: "studio",
  first_bankruptcy_rescue: "nightmarket", g5_losing_night: "nightmarket", early_losing_care: "nightmarket",
  rank_up_celebration: "paddock", rank4_first_intro: "paddock", rank5_first_intro: "paddock", rank6_first_intro_festival: "paddock",
  rival_intro_phenix: "paddock", rival_intro_phenix_mizu: "paddock", rival_intro_raika: "paddock", rival_intro_stella: "paddock", rival_intro_glaze: "paddock",
  x_celes_first_ordinary: "paddock", x_celes_why_watch: "paddock", x_celes_on_crowd: "paddock", x_celes_on_mimi: "paddock", x_celes_late_warning: "paddock",
  rank7_first_intro_shinto: "shrine", rank7_first_intro_shinto_mizu: "shrine",
  x_sumika_dressed_up: "home_room", milestone_outfit_5: "home_room", milestone_outfit_10: "home_room",
  x_makura_buzz: "studio", sns_post_5: "studio", sns_post_15: "studio"
};
