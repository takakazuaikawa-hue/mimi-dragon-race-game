/**
 * first_lessons.js — はじめの五戦、出走表に新しい物が増える時の会話（2026-12-24）
 * =========================================================================
 * 出走表は一戦にひとつずつ物が増える（1＝選ぶ、2＝倍率、3＝複勝、4＝今日の道、5＝ワイドと相談）。
 * 増えた物にミミが気づき、サケが答える。会話のあとは、出走表の札（first_flight.js の stepUp）に要点だけが残る。
 *   ・一戦につき1回（flags._lesson_<戦>）。札の「もう一度聞く」で聞き直せる。
 *   ・はじめの三戦の結果は、決まった一か所を二人のやりとりで見せる（resultTalk）。
 *   ・台詞の数字は、その出走表に出ている物だけ。表示専用＝レースの数値には触れない。
 */
(function (root) {
  "use strict";
  const flags = () => state.player.flags || (state.player.flags = {});

  // 初陣祝いで「師匠って呼んでもいいですか？」と聞いたあとは、師匠と呼ぶ（ui_render.js sakeOutfitGiftScript）。
  const sake = () => flags().sakeGiftSeen && !flags().sakeGiftWaiting && flags()._event_fired_debt_intro ? "師匠" : "サケさん";

  const LESSONS = {
    1: () => [
      { s: "mimi", t: "わあっ、八頭もいますっ……！　あの、どの子を選べばいいんですか？", e: "panic" },
      { s: "sake", t: "好きに選べ。顔でも、名前でも、翼の色でもいい。" },
      { s: "mimi", t: "そ、そんなので、いいんですか！？", e: "panic" },
      { s: "sake", t: "そいつが一着で帰ってきたら、当たりだ。……決めたら、目を離すなよ。", e: "smile" }
    ],
    2: c => {
      const row = [...c.oddsResult.oddsData].sort((a, b) => a.winOdds - b.winOdds);
      const low = row[0].winOdds, high = row[row.length - 1].winOdds, back = n => fmtCoins(Math.floor(100 * n));
      return [
        { s: "mimi", t: sake() + "。この前、選んだあとに出た数字が、今日はみんなについてますっ。" },
        { s: "sake", t: "倍率だ。" + low.toFixed(1) + "倍の竜に百コイン賭けて、一着なら" + back(low) + "コインになって戻る。" },
        { s: "mimi", t: "じゃあ、この" + high.toFixed(1) + "倍の子は……" + back(high) + "コイン！？　どうしてみんな、この子にしないんですか？", e: "panic" },
        { s: "sake", t: "来ないと思ってるからだ。みんなが選ぶ竜ほど、数字は小さくなる。" },
        { s: "mimi", t: "みんなの「来ない」が、外れることも……？" },
        { s: "sake", t: "あるさ。だから面白い。人気の竜でも、誰も選ばない竜でも、お前が選べ。", e: "smile" }
      ];
    },
    3: () => [
      state.player.wins
        ? { s: "mimi", t: "一着だけを待つの、どきどきしすぎて、息をするのを忘れちゃいます……っ。", e: "panic" }
        : { s: "mimi", t: "一着って、遠いんですね……。八頭もいるんですもん。", e: "panic" },
      { s: "sake", t: "今までの券は「単勝」。一着だけが当たりだ。……もう一枚、「複勝」ってのがある。" },
      { s: "mimi", t: "ふくしょう？" },
      { s: "sake", t: "三着までに入れば当たりだ。" },
      { s: "mimi", t: "三着でも！？　じゃあ、ずっとそっちがいいですっ！", e: "happy" },
      { s: "sake", t: "そのぶん、戻りは小さいぞ。一着に賭けるか、三着まで待つか。上の札で、その都度決めろ。", e: "smile" }
    ],
    4: c => [
      { s: "mimi", t: "今日は上に、何か並んでます。「" + getSection("early", c.race.early).label + "」……？" },
      { s: "sake", t: "今日走る道だ。出だし、途中、最後。道が変われば、向いてる竜も変わる。" },
      { s: "mimi", t: "あっ。" + sake() + "が「どこで決まった」って教えてくれたの、この道のどこか、だったんですね！", e: "happy" },
      { s: "sake", t: "そうだ。竜のことは「▾ 見る」で開く。どの道に気をつけるか、書いてあるぞ。" },
      { s: "mimi", t: "八頭ぶん、ぜんぶ読まなきゃだめですか……？", e: "panic" },
      { s: "sake", t: "気になる子だけでいい。", e: "smile" }
    ],
    5: () => [
      { s: "mimi", t: "あの……二頭とも好きで、どっちか選べない時は、どうしたらいいですか？" },
      { s: "sake", t: "「ワイド」だ。二頭選んで、二頭とも三着までに入れば当たり。どっちが先でもいい。" },
      { s: "mimi", t: "二頭いっしょに、応援していいんですかっ！？", e: "happy" },
      { s: "sake", t: "片方でも四着なら、外れだぞ。" },
      { s: "mimi", t: "うぅ……。じゃあ、もっとよく知ってから決めたいです。", e: "panic" },
      { s: "sake", t: "なら、上の「相談」を押せ。竜のことも、財布のことも、そこで見られる。", e: "smile" }
    ]
  };

  function tell(no, c) {
    if (!LESSONS[no] || !root.Dialogue?.play || Dialogue.isOpen?.()) return;
    return Dialogue.play(LESSONS[no](c));
  }
  // 出走表を開いた時。ほかの会話や知らせが出ていたら、閉じるまで待つ。
  function arrive(no, c) {
    const key = "_lesson_" + no, player = state.player;
    if (!LESSONS[no] || flags()[key] || !root.Dialogue?.play) return;
    const race = c.race;
    const open = () => {
      if (state.player !== player || state.ui.screen !== "race_detail" || state.current?.race !== race || flags()[key]) return;
      if (typeof uiBusy === "function" && uiBusy() || document.querySelector("dialog[open]")) { setTimeout(open, 300); return; }
      flags()[key] = true;
      if (typeof saveGame === "function") saveGame();
      tell(no, state.current);
    };
    setTimeout(open, 350);
  }

  // 結果の「どこで決まった？」。初戦は、このあとサケに話しに行くので、ミミのひとり言にする。
  function resultTalk(turn, name) {
    const { hit, at, where, move, rank } = turn;
    if (state.player.completedRaces === 1) return [
      ["mimi", hit ? where + "で、" + move + "……！　見ましたっ、わたし、見てましたっ！" : where + "で、" + move + "……。" + name + "、がんばってたのに。"],
      ["mimi", "サケさんに、話しに行かなきゃ！"]
    ];
    const praise = rank === 1 ? "よく見つけたな。" : "よく残った。";
    const next = ["出だしで後ろになると、追いつくまでが長い。", "途中で下がると、取り返す道が短い。", "次は、最後まで脚の残る子を探してみろ。"][at];
    return [
      ["mimi", hit ? name + "、来てくれましたっ！　どこで決まったんですか？" : name + "……。" + sake() + "、どこで決まったんですか？"],
      ["sake", where + "だ。" + move + "。" + (hit ? praise : next)]
    ];
  }
  root.FirstLessons = { arrive, tell, resultTalk, _lessons: LESSONS };
})(window);
