// =========================================================================
// data_ending.js — エンディング演出＆スタッフロールの「中身（台本データ）」
// =========================================================================
// ★ここは“中身”だけ。演出ロジックは ending_engine.js（そちらは原則さわらない）。
//   後から差し替えたい文言・順番・背景・秒数は、ぜんぶこのファイルで完結する。
//
// 表示専用・コスメ／メタ進行。着順・オッズ・配当（race/odds/betting）には
// 一切干渉しない（CLAUDE.md 絶対ルール①を厳守）。
//
// ─ 差し替える場所 ───────────────────────────────────────────────
//   ENDING_CONFIG … 背景・スクロール秒数・送り出しVNのON/OFF・実在クレジット
//   ENDING_VN     … 顧問たちの「送り出し」セリフ。映像の行は通常の Dialogue 台本と同じオブジェクト。
//   STAFF_ROLL    … スタッフロールの中身（ブロックを上から順に並べるだけ）
//
// ─ STAFF_ROLL のブロック型（type）─────────────────────────────────
//   { type:"title",  text, sub }       … 大見出し（ロゴ的に大きく）
//   { type:"head",   text }            … セクション見出し（【CAST】等）
//   { type:"role",   role, name }      … 「役割 …… 名前」の1行（name省略可）
//   { type:"voice",  who, text }       … 担当キャラの一言（区切り演出・who=顧問ID）
//   { type:"cast",   from:"STORY_CAST" } … 顧問5人を自動展開（名前＋肩書）
//   { type:"cast",   from:"DRAGONS" }    … 登場竜を自動展開（名前＋脚質）
//   { type:"credits",from:"REAL" }       … ENDING_CONFIG.realCredits を展開
//   { type:"note",   text }            … 中央寄せの文章（謝辞など）
//   { type:"gap",    size:"sm|md|lg" } … 余白
//   { type:"fin",    text, sub }       … 最後のカード（大きく中央）
// =========================================================================

// 全体設定（背景・テンポ・送り出しVNの有無・実在クレジット）。
const ENDING_CONFIG = {
  bg: "images/story/late/island_new_dawn.webp", // 守った島の朝を、走馬灯からスタッフロールへつなぐ
  finBg: "images/story/ED.webp",     // フィナーレのED一枚絵（夜明けの桟橋）
  scrollSeconds: 130,                // ロールが流れ切るまでの秒数（一枚絵＋個人化セクションが増えた分ゆっくり）
  // ロール完走後に held で出す「ED一枚絵＋締めの物語」のフィナーレ文（STORY_CHAPTERS:ED の締めを凝縮）。
  get finStory() {
    return typeof storyEndingNarrative === "function"
      ? storyEndingNarrative().finStory
      : ["朝の桟橋、霧の向こうへ。——まず食べてから、次の物語へ。"];
  },
  playVN: true,                      // true: 先に顧問たちの送り出しVNを流す
  bgm: "bgm/ある日森の中ドラゴンに出会った.mp3",   // スタッフロールBGM（パス＝RaceBgm.playFileでループ再生・音ありを選んだ時のみ）
  // 実在クレジット（{ type:"credits", from:"REAL" } で展開）。お好みで書き換え。
  realCredits: [
    { role: "企画・原案",                 name: "あいかわ" },
    { role: "脚本・実装・演出（ほか全般）", name: "Claude Code" },
    { role: "画像制作",                   name: "ChatGPT" },
    { role: "音楽",                       name: "Suno" },
    { role: "キャラクターボイス",          name: "Irodori-TTS（MIT License, Aratako）" }
  ]
};

// ───────────────────────────────────────────────────────────────
// 送り出しVN（在りし日の声で・各キャラ一言）。
// 表情を省くと自動推定。narrator はナレーション（立ち絵なし）。
// ───────────────────────────────────────────────────────────────
const ENDING_VN = [
  ["narrator",  "朝の桟橋。潮風の中で、ミミはノートを鞄にしまった。"],
  ["sake",      "行くのか。……まず食え、は最後まで言わせろ。道中で腹が減ったら、ちゃんと休め。"],
  ["mimi",      "はいっ……サケさんに拾われた日のスープ、まだ覚えてます。", "smile"],
  ["mizu",      "あはん、餞別にひとつ。オッズは祈りじゃない――でも、あなたの旅は、たぶん祈っていいわ。"],
  ["mimi",      "ミズさんがそれ言うの、ずるいですっ！", "happy"],
  ["sumika",    "ミミ様。お帰りの際は、窓口にもお立ち寄りくださいませ。ご相談がなくても、結構ですので。"],
  ["makura",    "次に気になる名前ができたら、聞かせてね。カメラは、そのあとで！"],
  ["celestia",  "わたし、賭けはひと休み。しばらくこの町でのんびりするよ。"],
  ["mimi",      "じゃあ、明日の朝も一緒にあんパン、食べましょうっ！", "smile"],
  { s: "narrator", t: "霧の向こうで船の鐘が鳴った。ミミは、朝の灯りの方へ歩き出す。",
    bg: "images/story/late/island_new_dawn.webp", shot: "island-dawn" }
];

function endingSendoff(lastLetter) {
  const afterRace = typeof storyEndingNarrative === "function" && storyEndingNarrative().kind === "training";
  const report = afterRace && typeof ShinganFinale !== "undefined" && typeof state !== "undefined"
    ? ShinganFinale.followUp?.(state.player) : "";
  // 決戦から数日後。島に残るセレスティアに新しい紀行を手渡し、ミミは日帰りの取材へ。
  const cast = afterRace ? [
    {s:"narrator",t:"数日後の朝。桟橋でサケが包みを押し込むと、ミミの鞄から、刷りたての新聞が二部はみ出した。",bg:"images/story/late/island_new_dawn.webp"},
    ["sake","隣の島まで取材だってな。船が出る前に食え。"],
    ["mimi","あんパン！　……二つも？","smile"],
    ["sake","隣で腹を鳴らすやつがいたら、ひとつやれ。"],
    ["mizu","あはん。帰りの船、何時になるかしら？"],
    ["mimi","お昼の便です。……たぶん。あっちの竜たち、練習のあと、どこに行くのかなあって。","smile"],
    ["mizu","じゃあ、わたしの予想は最終便。"],
    ["sumika","ミミ様。今朝の紀行を一部、いただけますか？　宿のお客様がお待ちです。"],
    ["celestia","ミミちゃん、もう一部はわたしの？　町で朝ごはんを食べながら、ゆっくり読もうっと。","smile"],
    ...(report ? [["mimi",report,"smile", {folio:ShinganFinale.folioTopic(state.player.shingan.festival.story)}]] : []),
    ["makura","ミミ！　次の子、どんなふうに走ったか、帰ったら一番に聞かせてね！"],
    ["mimi","はいっ！　最初に、その子の名前から！","smile"],
    {s:"narrator",t:"船に乗ると、小さな子が席を詰めてくれた。膝の上に、見覚えのある旗が一本。",exit:["makura","mimi"],bg:"images/story/late/island_new_dawn.webp"}
  ] : ENDING_VN;
  if (!lastLetter) return cast;
  return cast.flatMap(line => line[0] === "sumika" ? [
    ...(afterRace ? [line] : []),
    ["sumika", "ミミ様、受取帳の控えをどうぞ。いちばん新しいのは、" + lastLetter.season + "の便りです。"],
    ["narrator", lastLetter.text]
  ] : [line]);
}

// ───────────────────────────────────────────────────────────────
// スタッフロール本体。上から順に流れる。並べ替え・追加・削除はここだけで完結。
// ───────────────────────────────────────────────────────────────
const STAFF_ROLL = [
  { type: "gap",   size: "lg" },
  { type: "title", text: "ミミのドラゴンレース紀行", sub: "― STAFF ROLL ―" },
  { type: "gap",   size: "lg" },

  { type: "head",  text: "CAST" },
  { type: "role",  role: "ミミ", name: "異世界からの来訪者" },
  { type: "cast",  from: "STORY_CAST" },
  { type: "gap",   size: "md" },

  { type: "head",  text: "竜舎に迎えた仲間たち" },
  { type: "cast",  from: "DRAGONS" },
  { type: "gap",   size: "md" },

  { type: "head",  text: "STORY ─ あの島の日々" },
  { type: "role",  role: "全5話＋エンディング" },
  { type: "note",  text: "── ここまでの旅を、もう一度。" },
  { type: "gap",   size: "sm" },
  { type: "image", chapter: 1, src: "images/story/1.webp", cap: "第一話　霧の島に拾われて。「まず食え」と竜王女は言った。" },
  { type: "image", chapter: 2, src: "images/story/2.webp", cap: "第二話　ミズさんの手帖には、丸の隣に空欄があった。あの子の走りを、見に行こう。" },
  { type: "image", chapter: 3, src: "images/story/3.webp", cap: "第三話　スミカさんがくれた地図に、帰り道ができた。" },
  { type: "image", chapter: 4, src: "images/story/4.webp", cap: "第四話　「フガク！　あの登り、よく踏ん張ったなあ！」　旗の持ち主の声を、覚えている。" },
  { type: "image", src: storyArtPath("5"), cap: "第五話　一着が視える人が、わたしと一緒に、声を枯らして応援していた。" },
  { type: "gap",   size: "md" },

  // ── あなたの軌跡（プレイヤーの実績で個人化・未取得は ？？？？？？）──
  { type: "head",  text: "あなたの戦績" },
  { type: "records" },
  { type: "gap",   size: "md" },

  { type: "head",  text: "集めた晴れ着" },
  { type: "outfitsOwned" },
  { type: "gap",   size: "md" },

  { type: "head",  text: "暮らしで手に入れたもの" },
  { type: "lifeOwned" },
  { type: "gap",   size: "lg" },

  { type: "head",  text: "RACE ENGINE" },
  { type: "role",  role: "FinalPower 7成分／スタミナシステム" },

  { type: "head",  text: "ODDS & MARKET" },
  { type: "role",  role: "5000回 市場シミュレーション" },

  { type: "head",  text: "LIFE & ASSETS" },
  { type: "role",  role: "暮らしツリー／総資産メタ進行" },

  { type: "head",  text: "ART & LIVE2D" },
  { type: "role",  role: "ミミ立ち絵 全19衣装／自作Live2D風リグ" },

  { type: "head",  text: "SOUND" },
  { type: "role",  role: "合成SE／レースBGM" },

  { type: "gap",   size: "md" },
  { type: "head",  text: "SPECIAL THANKS" },
  { type: "note",  text: "この島の物語を見届けてくれた、あなたへ。" },
  { type: "voice", who: "makura", text: "次の話も、聞かせてね。——じゃ、またね！" },

  { type: "gap",   size: "md" },
  { type: "head",  text: "CREDITS" },
  { type: "credits", from: "REAL" },

  { type: "gap",   size: "lg" },
  { type: "fin",   text: "次の物語へ", sub: "またね。― ミミ" },
  { type: "gap",   size: "lg" }
];
