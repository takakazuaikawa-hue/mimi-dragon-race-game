/**
 * first_visits.js — 島の場所を「初めて開いた時」の短い場面（2026-12-22）
 * =========================================================================
 * 暮らし・おでかけ・食事・竜図鑑・モールは、開くと機能だけが並び、そこが何の場所かを誰も言わなかった。
 * 初めて入った時だけ、サケが案内し、ミミが驚く短い会話を出す。
 *   ・1か所につき1回（state.player.flags._visit_<場所>）。途中でスキップしても、もう出さない。
 *   ・サケに会う前（第1話の前）と、初戦の前は出さない。第2話まで読んだ人（前からのセーブ）にも出さない。
 *   ・台詞は、その画面に実際にあるものだけを言う。画面を変えたら、ここの台詞も直す。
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
    if (!(state.player.completedRaces > 0) || !read("1") || read("2")) return false;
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
      const lines = scene.lines();
      flags()["_visit_" + id] = true;
      if (id === "mall") flags().mallIntroSeen = true;
      if (typeof saveGame === "function") saveGame();
      Dialogue.play(lines);
    };
    setTimeout(open, 350);
    return true;
  }
  root.FirstVisits = { arrive, due, _scenes: SCENES };
})(window);
