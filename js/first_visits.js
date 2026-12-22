/**
 * first_visits.js — 島の場所を「初めて開いた時」の短い場面（2026-12-22）
 * =========================================================================
 * 暮らし・おでかけ・食事・竜図鑑・モールは、開くと機能だけが並び、そこが何の場所かを誰も言わなかった。
 * 初めて入った時だけ、サケが案内し、ミミが驚く短い会話を出す。
 *   ・1か所につき1回（state.player.flags._visit_<場所>）。途中でスキップしても、もう出さない。
 *   ・サケに会う前（第1話の前）と、初戦の前は出さない。第2話まで読んだ人（前からのセーブ）にも出さない。
 *   ・台詞は、その画面に実際にあるものだけを言う。画面を変えたら、ここの台詞も直す。
 * アヤとの出会い（aya）は、第3話のあと負け飯屋台で。会うまで、名前も頼みごとも出さない（data_assets.js ayaMet）。
 * 紀行の始まりは ui_kiko.js の playKikoIntro。表示専用＝レースの数値・報酬には触れない。
 */
(function (root) {
  "use strict";

  const flags = () => state.player.flags || (state.player.flags = {});
  const read = n => typeof chapterRead === "function" && chapterRead(n);
  const spot = id => (typeof KONRON_SPOTS !== "undefined" && KONRON_SPOTS[id]?.photo) || "images/konron/island_aerial.webp";
  const owns = id => {
    try { return outfitOwned(outfitById(id)); } catch (e) { return false; }
  };

  const SCENES = {
    assets: {
      screen: "assets",
      lines() {
        const hour = new Date().getHours();
        const room = typeof roomLevel === "function" ? roomLevel() : 0;
        const bg = roomImg(room, hour >= 6 && hour < 18 ? "day" : "night");
        const move = typeof canMoveRoom === "function" && canMoveRoom() ? roomName(room + 1) : "";
        const told = flags()._event_fired_debt_intro;
        return [
          { s: "sake", t: "ここがお前の部屋だ。" + (room ? "" : "狭いが、雨は入らん。"), bg },
          { s: "mimi", t: "屋根が、ありますっ……！　わたし、ここで寝ていいんですか？", e: "happy" },
          { s: "sake", t: "寝ろ。" + (move ? "コインが貯まったら、次は「" + move + "」に引っ越せ。" : "") + "当てるたびに、島での暮らしも少しずつ上がっていく。" },
          { s: "mimi", t: "あの……すっからかんになったら、追い出されますか？", e: "panic" },
          { s: "sake", t: "そのときは「無心」しろ。村の連中が、もう一戦分は出してくれる。", e: "smile" },
          ...(told ? [
            { s: "sake", t: "借りた分の残りも、この部屋に貼っておくぞ。" },
            { s: "mimi", t: "毎朝、目が合うやつですっ……！", e: "panic" }
          ] : [{ s: "mimi", t: "じゃあ、まずは……お布団、敷いてもいいですか？", e: "happy" }])
        ];
      }
    },
    map: {
      screen: "konron_map",
      ready: () => typeof _kmSpot === "undefined" || !_kmSpot,
      late: () => !islandWalked(),   // 勝つのが遅くて、第2話のあとで地図が開いた人にも出す
      lines: () => [
        { s: "sake", t: "一着を当てたな。ほら、島の地図だ。", bg: "images/konron/island_aerial.webp", e: "smile" },
        { s: "mimi", t: "こ、こんなに広いんですか！？　わたし、まだ門の前しか知りませんっ。", e: "panic" },
        { s: "sake", t: "写真で行きたい所を選べ。着いたら、見て、食って、撮ってこい。" },
        { s: "mimi", t: "食って、のところ、もう一回お願いしますっ！", e: "happy" },
        { s: "sake", t: "屋台の味は、その場所まで行かんと出会えん。……竜の飛ぶ土地も、歩けば見えてくるぞ。" },
        { s: "mimi", t: "どこから行きましょう。写真、ぜんぶおいしそうです……！" }
      ]
    },
    meals: {
      screen: "meals",
      lines: () => [
        { s: "sake", t: "腹の札は見てるか。レースに出るたび減って、空っぽだと次は走れんぞ。", bg: spot("makemeshi") },
        { s: "mimi", t: "竜じゃなくて、わたしのお腹がですか！？", e: "panic" },
        { s: "sake", t: "お前のだ。食えば戻る。家の飯なら、ここですぐ食える。" },
        { s: "mimi", t: "この「？？？」のお皿は……？" },
        { s: "sake", t: "まだ会ってない味だ。島を歩いて見つけろ。食った皿は、ここに絵で残る。", e: "smile" },
        { s: "mimi", t: "食べたのに、残るんですかっ！　ぜんぶ、埋めたいです！", e: "happy" }
      ]
    },
    dex: {
      screen: "collection",
      lines: () => [
        { s: "sake", t: "当てたな。じゃあ、これも見ておけ。竜の図鑑だ。", bg: "images/bg/paddock.webp", e: "smile" },
        { s: "mimi", t: "あっ、知ってる子がいます！　さっき、目の前を飛んでいった子ですっ。", e: "happy" },
        { s: "sake", t: "レースを見るたび、出てた竜がここに載る。影のままのやつは、まだ会ってない竜だ。" },
        { s: "mimi", t: "影……いっぱい、ありますね。" },
        { s: "sake", t: "それだけ楽しみが残ってる。次に賭ける竜で迷ったら、ここを開け。" }
      ]
    },
    aya: {
      screen: "konron_map",
      due: () => read("3") && !ayaMet(),
      ready: () => _kmSpot === "makemeshi",
      lines: () => [
        { s: "narrator", t: "負け飯屋台。湯気の向こうで、隣の席の人が、七味の瓶をすっと寄せてくれた。", bg: spot("makemeshi") },
        { s: "aya", name: "となりの人", voiceOnly: true, t: "ここ、初めて？　半分はそのまま食べて、残りに七味。二杯食べた気になるよ。" },
        { s: "mimi", t: "一杯で、二杯……！？　天才ですかっ！", e: "happy" },
        { s: "aya", voiceOnly: true, t: "ただの常連。アヤっていうの。……その耳、もしかして『ドラゴンレース紀行』の人？" },
        { s: "mimi", t: "よ、読んでくれてるんですか！？　読者さん……本物だ……！", e: "panic" },
        { s: "aya", voiceOnly: true, t: "島の外の本だから、取り寄せてる。食べる話が、いちばん好き。" },
        { s: "aya", voiceOnly: true, t: "一杯食べたら、どうだったか聞かせて。わたしの好きと、あなたの好きは、違うかもしれないし。" },
        { s: "mimi", t: "はいっ。……おいしすぎたら、しばらく声が出ませんけど！", e: "happy" }
      ],
      after() {
        flags().metAya = true;
        const host = document.querySelector(".km-life-host");
        if (host && !host.querySelector(".island-life")) appendIslandLifePlace(host, "makemeshi");
      }
    },
    mall: {
      screen: "mall",
      lines: () => [
        { s: "sake", t: "銭が貯まったな。──約束通りだ。ここが、島のモールだ。", bg: spot("mall") },
        { s: "mimi", t: "わぁ……っ。ちゃんとした、お店……！", e: "happy" },
        { s: "sake", t: "服の店が並んでる。気になる服があったら、試着室へ持っていけ。買った服は、いつでもただで着替えられる。" },
        { s: "mimi", t: "あの、奥にも通路が……。あっちは、何があるんですか？" },
        { s: "sake", t: "「フロアガイド」から、一階から屋上まで歩いて回れる。服が見つかることもあるぞ。" },
        { s: "mimi", t: "お店の中で、冒険ができるんですかっ！？", e: "panic" },
        ...(owns("buniqro") ? [] : [
          { s: "sake", t: "その前に、まずは一着、自分の銭で買ってみろ。それが一番でかい。" },
          { s: "mimi", t: "わあっ、あの白いの……耳を出しても大丈夫ですか？", e: "happy" }
        ]),
        { s: "sake", t: (owns("buniqro") ? "" : "ブニクロか。") + "……帰りの飯代は残しとけよ。", e: "smile" }
      ]
    }
  };

  function due(id) {
    const f = flags();
    if (f["_visit_" + id] || (id === "mall" && f.mallIntroSeen)) return false;
    if (SCENES[id]?.due) return SCENES[id].due();
    if (!(state.player.completedRaces > 0) || !read("1") || read("3") || read("2") && !SCENES[id]?.late?.()) return false;
    // 結果画面に残っている初陣祝いを聞くまでは、次の場面を重ねない。
    return !f.sakeGiftWaiting;
  }
  function arrive(id) {
    const scene = SCENES[id];
    if (!scene || !root.Dialogue?.play || !due(id)) return false;
    const player = state.player;
    let tries = 0;
    const open = () => {
      if (state.player !== player || state.ui.screen !== scene.screen || !due(id)) return;
      // ほかの窓や会話が出ていたら、閉じるまで待つ。
      if ((typeof uiBusy === "function" && uiBusy()) || Dialogue.isOpen?.() || (scene.ready && !scene.ready())) {
        if (++tries < 40) setTimeout(open, 300);
        return;
      }
      Dialogue.registerCast?.("aya", { name: "アヤ", color: "#e08a6a", symbol: "🍜", side: "left" });
      const lines = scene.lines();
      if (!scene.after) flags()["_visit_" + id] = true;
      if (id === "mall") flags().mallIntroSeen = true;
      if (typeof saveGame === "function") saveGame();
      const told = Dialogue.play(lines);
      if (scene.after) Promise.resolve(told).then(() => {
        if (state.player !== player) return;
        flags()["_visit_" + id] = true;
        scene.after();
        if (typeof saveGame === "function") saveGame();
      });
    };
    setTimeout(open, 350);
    return true;
  }
  root.FirstVisits = { arrive, due, _scenes: SCENES };
})(window);
