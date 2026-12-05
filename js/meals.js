// =========================================================================
// meals.js — ホーム「食事」：ミミの食べ歩きコレクション（みみしんぼ）。
// =========================================================================
// 4段の食コレクション。段が上がるほど難しく：
//   1) レース場飯巡り   … 食べて「うまっ！」をコミカルに（eat）
//   2) うさぎの自宅ごはん … 質素でも幸せな家ごはん（eat）
//   3) 島のミミグルマン   … コミカルな味＋環境描写から“主役の食材”を当てる（guess）
//   4) みみしんぼ         … 美味しんぼ風の大芝居から“隠し味”を当てる（guess）
// ★完全に表示専用メタ＝state.player.meals に食べた/解いたを記録するだけ。
//   コイン・着順・オッズ・配当・経済には一切干渉しない（[[race-math-immutable]]）。
// 何度でも読み返せるコレクション（解放後は実食/講評がいつでも読める）。
// =========================================================================

var MEAL_TIERS = [
  { id: "track",   no: 1, name: "レース場飯巡り",     icon: "🍢", sub: "屋台をはしごして食べ歩き",   mode: "eat" },
  { id: "home",    no: 2, name: "うさぎの自宅ごはん", icon: "🍙", sub: "質素でも、わが家の味",       mode: "eat" },
  { id: "gourman", no: 3, name: "島のミミグルマン",   icon: "🍽️", sub: "皿の“主役”を見抜け",          mode: "guess" },
  { id: "shinbo",  no: 4, name: "みみしんぼ",         icon: "🥢", sub: "“隠し味”を、当ててみせろ",    mode: "guess" }
];

var MEALS = [
  // ── 1. レース場飯巡り（eat） ──
  { id: "t_yakitori", tier: "track", icon: "🍢", name: "勝負めし焼き鳥",
    where: "レース場・場外の屋台", scent: "甘辛いタレの、焦げる匂いがする……。",
    react: "ジュッ……！　甘辛いタレがしみて……うまっ！　これは勝てる、勝てるやつだ……！",
    note: "レース場の鉄板。負けても、これ食べれば次いける気がする。" },
  { id: "t_ramen", tier: "track", icon: "🍜", name: "一発逆転ラーメン",
    where: "レース場・場外の屋台", time: ["宵","夜"], scent: "背脂の匂い。湯切りの、しゃんしゃんという音。",
    react: "ズルルッ……！　背脂がぶわっ。単勝ぜんぶ溶けてても、この一杯さえあれば、心は満タンっ！",
    note: "夜の場外でずるずる。スープまで飲み干すのが流儀。" },
  { id: "t_dote", tier: "track", icon: "🍢", name: "どて煮ホルモン",
    where: "レース場・場外の屋台", time: ["夕暮れ","宵","夜"], scent: "味噌の湯気。ぐつぐつ、煮込みの音……。",
    react: "とろっとろ……あまっ……濃いっ……！　人生の負けも、この甘味噌が、ぜんぶ許してくれる……",
    note: "煮込み20年の屋台。常連のおじさんが一個おまけしてくれた。" },
  { id: "t_dango", tier: "track", icon: "🍡", name: "三連単だんご",
    where: "レース場・場外の屋台", time: ["朝","昼","夕暮れ"], scent: "きなこの、やさしい匂い。",
    react: "もちもち3個刺し。当たれば最高、外れても……まあ、団子はうまいから、ヨシ！",
    note: "縁起かつぎの三色。当たった日は5本食べる。" },
  { id: "t_dog", tier: "track", icon: "🌭", name: "場外ホットドッグ",
    where: "レース場・場外の屋台", time: ["朝","昼","夕暮れ"], scent: "鉄板でソーセージがはぜる音。ケチャップの、甘い匂い。",
    react: "ケチャップびゃーっ。立ち食いって、なんでこんなにうまいの？　これぞレース場の味……！",
    note: "歩きながら頬張る。マスタードは強気の全がけ。" },

  // ── 2. うさぎの自宅ごはん（eat） ──
  { id: "h_onigiri", tier: "home", icon: "🍙", name: "塩むすび（給料日前）",
    react: "……塩だけ。具なし。でも、自分でぎゅっと握ったやつって、なんでこんなにうまいんだろ……？",
    note: "お米と塩と、ちょっとの根性。明日もがんばろ。" },
  { id: "h_tkg", tier: "home", icon: "🥚", name: "夜食の卵かけごはん",
    react: "つるんっ。背徳の夜TKG……！　明日の自分が体重計で泣いても、今このしあわせは、ゆずれない。",
    note: "醤油をたらり。混ぜる音だけで、もう優勝。" },
  { id: "h_toast", tier: "home", icon: "🍞", name: "マーガリン食パン",
    react: "カリッ……じゅわ。ぜいたくは言わない。これが、わたしの朝。今日も生きてて、えらい。",
    note: "耳まで全部いただく。たまに砂糖をふって背伸び。" },
  { id: "h_nabe", tier: "home", icon: "🍲", name: "ひとり鍋（白菜だけ）",
    react: "ふーふー……はふっ。白菜だけでも、鍋は鍋。あったかいって、それだけで、もう勝ちなんだよ。",
    note: "シメは雑炊。土鍋を抱えて、夜が更ける。" },
  { id: "h_curry", tier: "home", icon: "🍛", name: "レトルトカレー（ちょい高い版）",
    react: "とろ〜り。今日はがんばって、ちょっと高いやつ。……うん、福神漬けまである。完全勝利。",
    note: "3分湯せん。皿に盛るだけで、ごちそうの顔になる。" },

  // ── 3. 島のミミグルマン（guess：主役の食材を当てる） ──
  { id: "g_paella", tier: "gourman", icon: "🥘", name: "漁師町のまかないパエリア",
    desc: "潮の香りがぶわっ。米がスープを吸って、噛むたび海が口の中で爆ぜる……具は魚介ぜんぶ乗せ。なのに、このコク、主役はたぶん“ひとつ”——",
    quiz: { q: "この一皿、ほんとの主役は？", choices: ["サフラン", "あさり", "するめ烏賊のワタ", "完熟トマト"], answer: 2,
      hit: "ピンポーン！　<b>するめ烏賊のワタ</b>！　観光客は気づかない、漁師だけが知ってる“裏主役”。コクの正体はコレなのよっ！",
      miss: "ぶー！　惜しいっ。表の顔じゃなくて、スープに溶けて見えなくなった“裏方”を探すの……！" },
    note: "潮風と、漁網のにおいと、ちょっとしょっぱい人情の味。" },
  { id: "g_pasta", tier: "gourman", icon: "🍝", name: "路地裏のシンプル塩パスタ",
    desc: "具はほぼ無い。にんにくとオイルと、塩。なのに、いつまでも食べていられる旨み……この“見えない出汁感”、いったい何が効いてる——？",
    quiz: { q: "旨みの正体は？", choices: ["昆布茶", "アンチョビ", "鶏ガラの素", "白ワイン"], answer: 1,
      hit: "せいかーい！　<b>アンチョビ</b>を1枚、影で溶かしてるの。魚臭さは消えて、旨みだけ残る——これが路地裏の魔法っ！",
      miss: "ぶっぶー。それじゃ和風になっちゃう。地中海の小さな魚を、思い出して……！" },
    note: "看板のない店。常連だけが、扉の場所を知っている。" },
  { id: "g_steak", tier: "gourman", icon: "🍖", name: "火山焼きの溶岩ステーキ",
    desc: "ジュウウッ！　高温の溶岩石で一気に焼き上げ。赤身はしっとり、脂は弾ける。でも“うまさの軸”は、肉そのものじゃない気がする——",
    quiz: { q: "この皿の主役は？", choices: ["希少な赤身", "焦がしバター", "島の岩塩", "黒こしょう"], answer: 2,
      hit: "あたりっ！　<b>島の岩塩</b>。ミネラルの効いた塩が、肉の甘みを底上げするの。塩を制す者がステーキを制す……！",
      miss: "ぶー。脂でも香りでもなく、いちばん“素朴”なやつ。ほら、足元の大地から採れる——" },
    note: "アツアツのまま運ばれる。やけど注意の、ワイルドな一皿。" },
  { id: "g_pudding", tier: "gourman", icon: "🍮", name: "港のかためプリン",
    desc: "スプーンが、はね返る。昔ながらのかたさ。甘さの奥に、ほろ苦さと……ほんのり“大人”の余韻。子ども用じゃない、この影は——",
    quiz: { q: "大人の余韻の正体は？", choices: ["ラム酒", "インスタントコーヒー", "ゆずの皮", "黒糖"], answer: 0,
      hit: "ピンポン！　<b>ラム酒</b>をひとたらし。カラメルのほろ苦と合わさって、港町の夜の味になるの……しぶいっ！",
      miss: "ぶっぶー。苦みじゃなくて、ふわっと香る“お酒”のほう。船乗りが好きなやつ……！" },
    note: "瓶詰めで売ってる。スプーンを立てると、ちゃんと自立する。" },

  // ── 4. みみしんぼ（guess：隠し味を当てる・美味しんぼ風の大芝居） ──
  { id: "s_curry", tier: "shinbo", icon: "🍛", name: "村の名もなきカレー",
    desc: "……これは。ただのカレーじゃない。スパイスの奥に、ふっと“和”がよぎる。湯気の向こうに、台所に立つ誰かの背中が見える。この、まろやかな着地は——いったい、何を落とした……！？",
    quiz: { q: "ミミの舌が捉えた“隠し味”は？", choices: ["インスタントコーヒー", "すりおろし林檎", "味噌", "板チョコ"], answer: 2,
      hit: "……っ！　<b>味噌</b>だッ……！　なんてことだ、カレーの隠し味に味噌を……！　西洋の海に、日本のだしの魂を落とすとは……勝負あったッ！！",
      miss: "ぶっぶー。その舌じゃ、まだ“究極”には遠いわね……。甘みでも苦みでもない、“発酵”の影を探しなさい。" },
    note: "名前はないけど、誰かの「おかえり」の味がした。" },
  { id: "s_pound", tier: "shinbo", icon: "🍰", name: "おばあのパウンドケーキ",
    desc: "ひと口。素朴な甘さ……と思いきや、最後に、舌の奥を“きゅっ”と締める影がある。バターでも砂糖でもない。この、懐かしいのに不思議な後味は——おばあ、あなた、何を入れたの……！？",
    quiz: { q: "後味を締める“隠し味”は？", choices: ["醤油", "シナモン", "レモン汁", "ブランデー"], answer: 0,
      hit: "見ぃつけたっ！　<b>醤油</b>を、ほんのひとさじ……！　甘さに塩気の輪郭を与え、和の記憶を呼び起こす——おばあの台所の、魔法だッ……！",
      miss: "ぶー。香りづけじゃないの。甘さを“引き締める”、台所にいつもあるあの黒いやつ……！" },
    note: "焼くと家じゅうが甘くなる。レシピは、誰も書き残していない。" },
  { id: "s_dashimaki", tier: "shinbo", icon: "🍳", name: "究極のだし巻き卵",
    desc: "箸を入れた瞬間、じゅわっと汁が。出汁の旨み、ほどよい甘み……完璧。だが待て。この“まろやかさ”、みりんだけでは出ない。たまごの甘さの裏に、もうひとつの甘み——これは、まさか……！",
    quiz: { q: "まろやかさの“隠し味”は？", choices: ["砂糖", "はちみつ", "マヨネーズ", "白だし"], answer: 2,
      hit: "なにィ——<b>マヨネーズ</b>だとッ！？　卵に卵を足し、油が生地をふっくら包む……邪道？　いや、これも“究極”への一手……お見事ッ！",
      miss: "ぶっぶー。甘みじゃない。生地を“ふわっ”とさせる、台所の万能調味料……卵の親戚みたいなやつよ。" },
    note: "巻きすの跡が、きれいに3つ。朝の自信作。" },
  { id: "s_chocolate", tier: "shinbo", icon: "🍫", name: "大人のガトーショコラ",
    desc: "濃厚。ずっしり。カカオが舌を支配する……と思った瞬間、ピリッ、と。甘さの最後尾に、小さな“反逆”がいる。これは香辛料——だが、どの……！？　この、後を引く刺激は……！",
    quiz: { q: "甘さに潜む“隠し味”は？", choices: ["一味唐辛子", "黒こしょう", "山椒", "シナモン"], answer: 0,
      hit: "そこかッ——<b>一味唐辛子</b>！　チョコの甘さを、ほんのひと振りの辛さが引き締める……甘いだけの菓子に、大人の影を落とす……してやられたッ！",
      miss: "ぶー。爽やかでも痺れるでもない。じわっと舌に残る、“赤い”辛さ……！" },
    note: "ひとりで食べきると、ちょっと罪悪感。でも、また焼いちゃう。" },

  // ── 追加分 ──
  // 1. レース場飯巡り
  { id: "t_kakigori", tier: "track", icon: "🍧", name: "炎天下のかき氷",
    where: "浜のかき氷屋", time: ["昼","夕暮れ"], scent: "シャッシャッ……氷を削る涼しい音。",
    react: "ガリガリッ、きーん……っ！　頭キーンってなるのに、やめられない。夏のレース場は、これがないと始まらないっ！",
    note: "シロップはブルーハワイ一択。舌が青くなるまで食べる。" },
  { id: "t_nikuman", tier: "track", icon: "🥟", name: "立ち食い肉まん",
    where: "港町・霧待ち市場", time: ["未明","朝","宵","夜"], scent: "せいろの湯気が、白くほかほか上がってる。",
    react: "ほかほかっ。寒い日に両手で包んで……はぐっ。肉汁が五臓六腑にしみわたる……生き返るぅ〜！",
    note: "湯気で指をあたためながら。からしは、ちょっとだけ。" },
  { id: "t_ikayaki", tier: "track", icon: "🦑", name: "屋台のイカ焼き",
    where: "港町・霧待ち市場", scent: "醤油がじゅわっと焼ける、海の匂い。",
    react: "ジュージュー！　甘辛ソースこんがり、歯ごたえコリッコリ。一本で、心まで満腹だ……！",
    note: "焼く匂いに勝てる者はいない。並んででも食べる。" },

  // 2. うさぎの自宅ごはん
  { id: "h_medama", tier: "home", icon: "🍳", name: "半熟目玉焼き定食",
    react: "ぱしゃっ。黄身、とろ〜り……これをごはんに絡めたら、はい、優勝。醤油かソースかは、永遠の論争。",
    note: "白身のカリカリの端っこが、ひそかな好物。" },
  { id: "h_cupmen", tier: "home", icon: "🍜", name: "棚の奥のカップ麺",
    react: "ふぅ……3分。お湯を入れて待つこの時間が、いちばん幸せかもしれない。……のびる前に、急げっ！",
    note: "賞味期限ギリギリ発見。こういう日に限って、うまい。" },
  { id: "h_banana", tier: "home", icon: "🍌", name: "寝坊した朝のバナナ",
    react: "ぺろん。歩きながら食べられて、栄養もある。……完璧か？　きみは、朝の救急隊員だ。",
    note: "黒い斑点が出たくらいが、いちばん甘い。豆知識。" },

  // 3. 島のミミグルマン（食材あて）
  { id: "g_chowder", tier: "gourman", icon: "🍲", name: "霧の島のクラムチャウダー",
    desc: "とろりと白いスープ。あさりの旨みがぎっしり……と思いきや、底のほうに、スモーキーな“何か”が潜んでる。この燻したコク、ただの貝じゃ出ない——",
    quiz: { q: "コクの裏方は？", choices: ["生クリーム", "燻製ベーコン", "じゃがいも", "タイム"], answer: 1,
      hit: "ピンポン！　<b>燻製ベーコン</b>！　細かく刻んで、スープに薫りを移してるの。海の貝に、陸のスモークを重ねる——港町の知恵っ！",
      miss: "ぶー。クリームのコクじゃない。“薫製”の、けむたい旨みのほうよ……！" },
    note: "霧の濃い朝に、湯気ごと、ずずっとすすりたい一杯。" },
  { id: "g_tempura", tier: "gourman", icon: "🍤", name: "港の天ぷら盛り",
    desc: "サクッ……ほろっ。衣が、信じられないくらい軽い。油っぽさゼロ。この“揚げたてのまま固まったような軽さ”、ただの水じゃ出ない——何を混ぜた衣なの？",
    quiz: { q: "サクサクの秘密は？", choices: ["氷水", "炭酸水", "片栗粉", "卵白多め"], answer: 1,
      hit: "せいかーい！　<b>炭酸水</b>！　しゅわしゅわの泡が、揚げる瞬間に衣をふくらませて、軽〜くするの。科学の天ぷらっ……！",
      miss: "ぶっぶー。冷たさじゃなくて、“しゅわしゅわ”のほう。グラスから泡が立つやつ……！" },
    note: "塩で食べるのが粋。レモンは、最後にぎゅっと。" },

  // 4. みみしんぼ（隠し味あて）
  { id: "s_ramen", tier: "shinbo", icon: "🍜", name: "対決！至高の塩ラーメン",
    desc: "澄んだ塩スープ。ひと口で、体の芯がほどける。鶏でも豚でもない、深い海の旨みが、奥のほうから押し寄せる……この“だしの背骨”、いったい——！？",
    quiz: { q: "至高のだしを支える“隠し味”は？", choices: ["昆布", "干し貝柱", "煮干し", "鶏油"], answer: 1,
      hit: "そこかッ——<b>干し貝柱</b>ッ！　ひと晩かけて戻した、ホタテの滋味……！　塩ラーメンの透明な海に、これほどの深みを宿すとは……完敗だッ！！",
      miss: "ぶー。その舌じゃ“究極”は遠いわね。煮干しでも昆布でもない、貝の——ホタテの、乾いた宝石を探しなさい……！" },
    note: "替え玉したいけど、スープを味わいたいから、ぐっと我慢。" },
  { id: "s_cheese", tier: "shinbo", icon: "🧀", name: "禁断のチーズケーキ",
    desc: "濃厚なチーズ……の、最後の一瞬。舌の奥で、ふわっと“和”の発酵がよぎる。洋菓子のはずなのに、なぜか、ほっとする。この、まろやかな塩気とコクは——！？",
    quiz: { q: "和を呼び込む“隠し味”は？", choices: ["塩こんぶ", "白味噌", "酒粕", "きなこ"], answer: 1,
      hit: "……っ、<b>白味噌</b>だッ……！　チーズの発酵に、味噌の発酵を重ねるとは……！　東と西の菌が、舌の上で握手した……禁断にして至高ッ！",
      miss: "ぶっぶー。同じ発酵でも、もっと“まろやか”で“甘い”やつ。京都のお雑煮の、あれよ……！" },
    note: "ひと切れのつもりが、気づけば二切れめ。魔性のケーキ。" },

  // ── 追加分2（品増やし） ──
  // 1. レース場飯巡り（eat）
  { id: "t_takoyaki", tier: "track", icon: "🐙", name: "縁日のたこ焼き",
    where: "浜のかき氷屋・波止場の炭火焼き", scent: "ソースと鰹節。くるくる返す音がする。",
    react: "あふっ、あふっ……熱っ！　外はカリッ、中はとろ〜り。舌やけど確定でも止まらない。8個ぜんぶ、わたしのものだっ！",
    note: "青のりと鰹節がふわり。爪楊枝の取り合いは、レース並みの真剣勝負。" },
  { id: "t_corn", tier: "track", icon: "🌽", name: "炭火の焼きとうもろこし",
    where: "港町・霧待ち市場", time: ["昼","夕暮れ"], scent: "炭火の煙と、甘い焦げ目の匂い。",
    react: "じゅーっ、香ばしっ……！　醤油の焦げる匂いだけで、ごはん3杯いける。粒が歯にはさまっても、知らないっ！",
    note: "炭火で転がしながら。最後の一列まできれいに食べるのが、ひそかな誇り。" },
  { id: "t_amazake", tier: "track", icon: "🍶", name: "冷えた夜の甘酒",
    where: "温泉郷・休憩処", scent: "麹の、ふんわり甘い香り。湯上がりに合いそう……。",
    react: "ほわぁ……五臓六腑にしみる甘さ。寒いレース帰り、これ一杯で、負けも疲れも、ぜんぶ溶けてく……。",
    note: "湯気を吸い込んでから、ひとくち。生姜をきかせると、もう無敵。" },
  { id: "t_wataame", tier: "track", icon: "🍬", name: "夢みたいな綿あめ",
    where: "浜のかき氷屋", scent: "ざらめの焼ける、お祭りの匂い。",
    react: "ふわ〜……口に入れた瞬間、しゅわっと消えた！？　甘い雲を食べてるみたい。えっ、もう無いの？　もう一個っ！",
    note: "ピンクと水色で迷って、結局ミックス。手はベタベタ、心はほくほく。" },

  // 2. うさぎの自宅ごはん（eat）
  { id: "h_natto", tier: "home", icon: "🫘", name: "ねばねば納豆ごはん",
    react: "ねば〜〜っ。糸を引くほどよく混ぜて、あつあつごはんにオン。安い、早い、栄養まんてん。納豆さん、あなたは神か。",
    note: "添付のタレは半分だけ。残りは明日のために、とっておく派。" },
  { id: "h_ochazuke", tier: "home", icon: "🍵", name: "夜更けののり茶漬け",
    react: "さらさら〜っ。お湯をかけるだけなのに、なんでこんなにホッとするんだろ。夜の胃袋に、やさしくしみる……。",
    note: "あられのパリパリが好きで、つい余分にかけちゃう。" },
  { id: "h_yakimeshi", tier: "home", icon: "🍚", name: "残りごはんのチャーハン",
    react: "パラッパラッ！　冷やごはんと卵だけ。なのに強火であおると、なんかプロっぽい。お店の味……ってことにしとこ！",
    note: "味つけは塩こしょうと、ちょっとの醤油。鍋肌でジュッ、が決め手。" },
  { id: "h_sausage", tier: "home", icon: "🌭", name: "朝のタコさんウインナー",
    react: "ぷりっ。フライパンでくるんと開いて、足が反り返ったら完成。お弁当の残り、つまみ食い……これが、いちばんうまい。",
    note: "ケチャップは“ちょん”と少しだけ。8本ぜんぶタコにするのが、朝のこだわり。" },

  // 3. 島のミミグルマン（guess：主役の食材を当てる）
  { id: "g_risotto", tier: "gourman", icon: "🍄", name: "森のきのこリゾット",
    desc: "ひと口で、森の匂いが鼻に抜ける。米はアルデンテ、チーズはとろり。きのこの旨みが幾重にも……でも、この“奥行き”、生のきのこだけじゃ出ない——",
    quiz: { q: "深いコクの“主役”は？", choices: ["乾燥ポルチーニ", "生クリーム", "パルメザン", "白ワイン"], answer: 0,
      hit: "あたりっ！　<b>乾燥ポルチーニ</b>！　戻し汁ごと米に吸わせるの。乾かすことで凝縮した旨み——きのこは、干してこそ本気を出すっ！",
      miss: "ぶー。生の風味じゃなくて、“干して”濃くなったほう。戻し汁にこそ、森が溶けてる……！" },
    note: "山小屋のまかない。雨の日ほど、きのこは香ると、主人は言う。" },
  { id: "g_ajillo", tier: "gourman", icon: "🦐", name: "漁港のアヒージョ",
    desc: "ぐつぐつ、にんにくの香り。プリプリのエビにマッシュルーム……オイルをパンで拭うと止まらない。でも、この磯の余韻、エビだけじゃ説明がつかない——",
    quiz: { q: "旨みを底上げする“裏方”は？", choices: ["マッシュルーム", "干しエビ", "にんにく", "オリーブオイル"], answer: 1,
      hit: "ピンポン！　<b>干しエビ</b>！　オイルに刻んで沈め、旨みを移してるの。生のエビに乾物のエビを重ねる——海の二段重ねっ！",
      miss: "ぶっぶー。主役級に見えるやつじゃなく、オイルに溶けた“乾物”の磯の香りを探すの……！" },
    note: "船着き場のバル。残ったオイルは、翌朝のパスタに化けるらしい。" },
  { id: "g_acqua", tier: "gourman", icon: "🐟", name: "白身魚のアクアパッツァ",
    desc: "あさりと白身魚を、まるごと煮込んだ潮スープ。やさしい塩気のなかに、つんと酸っぱい“点”がいくつか。この小さな刺激が、全体を引き締めてる——",
    quiz: { q: "味を引き締める“主役”は？", choices: ["あさり", "白身魚", "ケッパー", "ローズマリー"], answer: 2,
      hit: "せいかーい！　<b>ケッパー</b>！　あの小さなつぼみの酢漬けが、酸味と塩気で魚介を引き立てるの。名脇役にして、味の指揮者っ！",
      miss: "ぶー。魚でも貝でもなく、ぽつぽつ入った“小さな緑のつぶ”。酸っぱくて、しょっぱい、あれ……！" },
    note: "イタリア帰りの漁師が始めた店。鍋ごとドンッ、と豪快に出てくる。" },
  { id: "g_gyoza", tier: "gourman", icon: "🥟", name: "島豚の水餃子",
    desc: "つるん、もちもち。島豚の餡はジューシー。なのに後味が、すっと爽やか。脂っこさを消すこの“涼しさ”、ただのニラじゃない——",
    quiz: { q: "後味を爽やかにする“主役”は？", choices: ["ニラ", "生姜", "白こしょう", "島みかんの皮"], answer: 3,
      hit: "あたりっ！　<b>島みかんの皮</b>！　すりおろして餡に混ぜると、柑橘の香りが豚の脂を切るの。島の太陽を、ひとつまみっ！",
      miss: "ぶっぶー。薬味の定番じゃなく、島で採れる“柑橘”のほう。皮に香りが詰まってる……！" },
    note: "屋台のおばちゃんが、皮をすりおろしながらウインク。秘密、なんだって。" },

  // 4. みみしんぼ（guess：隠し味を当てる・美味しんぼ風の大芝居）
  { id: "s_nikujaga", tier: "shinbo", icon: "🍲", name: "究極の肉じゃが",
    desc: "ほっくり、じゃがいも。甘辛い煮汁が、しみてしみて……完璧な家庭の味。だが待て。この“まろやかな艶”、砂糖と醤油だけでは生まれない。煮汁の表面で光る、この一筋は——！？",
    quiz: { q: "コクと艶を生む“隠し味”は？", choices: ["バター", "はちみつ", "赤ワイン", "オイスターソース"], answer: 0,
      hit: "なにィ——<b>バター</b>だとッ！？　仕上げにひとかけ、和の煮物に乳のコクを忍ばせるとは……純和風の顔をした、洋の一撃……してやられたッ！",
      miss: "ぶー。その舌じゃ“究極”は遠いわね。甘みでも酸味でもない、煮汁に“艶”と“コク”を与える、黄色いあれよ……！" },
    note: "おかわりして気づいた。母さんの肉じゃがも、たぶん、これだった。" },
  { id: "s_omurice", tier: "shinbo", icon: "🍅", name: "母さんのオムライス",
    desc: "ふわとろ卵に、ケチャップのチキンライス。なつかしい味……のはずが、ライスの旨みが、妙に深い。トマトの酸味の奥に、黒い影。ケチャップだけじゃ、この“コク”は出ない——！？",
    quiz: { q: "チキンライスを支える“隠し味”は？", choices: ["コンソメ", "ウスターソース", "砂糖", "バター"], answer: 1,
      hit: "そこかッ——<b>ウスターソース</b>ッ！　ケチャップの甘酸っぱさに、スパイスと発酵のコクを足す……喫茶店の味の、正体ッ……お見事ッ！",
      miss: "ぶっぶー。粉でも甘みでもない。とろっと黒い、スパイスの効いた“ソース”のほう……！" },
    note: "上手にできた日は、ケチャップで「えがお」を描く。今日は、ちょっと泣き顔。" },
  { id: "s_castella", tier: "shinbo", icon: "🧁", name: "秘伝の長崎カステラ",
    desc: "しっとり、ずっしり。底のザラメが、じゃりっと甘い。素朴なのに、いつまでも口の中が“しっとり”続く。砂糖でも卵でもない、この保湿の魔法は——おばあ、何を……！？",
    quiz: { q: "しっとりを生む“隠し味”は？", choices: ["はちみつ", "水あめ", "みりん", "牛乳"], answer: 2,
      hit: "見ぃつけたッ——<b>みりん</b>ッ！　料理の酒を、菓子に……！　照りとコク、そして“しっとり”を生む発酵の甘み……和菓子屋の、底力だッ！",
      miss: "ぶー。はちみつや水あめじゃない。台所の、あの“和”の甘い酒……照りを出す、あれよ……！" },
    note: "ザラメは底に残すのが正解。最後のひと口に、ご褒美が待ってる。" },
  { id: "s_karaage", tier: "shinbo", icon: "🍗", name: "至高のからあげ",
    desc: "ザクッ……じゅわっ！　衣は鎧、中は洪水。下味は完璧……と思いきや、ひと口の最後に、ふわっと“甘い香り”がよぎる。醤油でもにんにくでもない、この優しさは——！？",
    quiz: { q: "ジューシーさを生む“隠し味”は？", choices: ["ヨーグルト", "炭酸水", "マヨネーズ", "はちみつ"], answer: 3,
      hit: "そこだッ——<b>はちみつ</b>ッ！　下味にひとさじ、肉をやわらげ、揚げ色を黄金にする……辛口の鎧の内に、甘い慈悲を隠すとは……完敗だッ！",
      miss: "ぶっぶー。酸でも炭酸でもない。肉をしっとりさせ、こんがり色づける、“甘い蜜”のほう……！" },
    note: "レモンをかけるか論争は、永遠に終わらない。ミミは、かける派。" }
];

// 進捗（表示専用メタ）：食べた/解いたを記録。
const MEAL_PHOTOS = {
  t_yakitori: "images/meals/t_yakitori.webp",
  t_ramen: "images/meals/t_ramen.webp",
  t_dote: "images/meals/t_dote.webp",
  t_dango: "images/meals/t_dango.webp",
  t_dog: "images/meals/t_dog.webp",
  t_kakigori: "images/meals/t_kakigori.webp",
  t_nikuman: "images/meals/t_nikuman.webp",
  t_ikayaki: "images/meals/t_ikayaki.webp",
  t_takoyaki: "images/meals/t_takoyaki.webp",
  t_corn: "images/meals/t_corn.webp",
  t_amazake: "images/meals/t_amazake.webp",
  t_wataame: "images/meals/t_wataame.webp",

  h_onigiri: "images/meals/h_onigiri.webp",
  h_tkg: "images/meals/h_tkg.webp",
  h_toast: "images/meals/h_toast.webp",
  h_nabe: "images/meals/h_nabe.webp",
  h_curry: "images/meals/h_curry.webp",
  h_medama: "images/meals/h_medama.webp",
  h_cupmen: "images/meals/h_cupmen.webp",
  h_banana: "images/meals/h_banana.webp",
  h_natto: "images/meals/h_natto.webp",
  h_ochazuke: "images/meals/h_ochazuke.webp",
  h_yakimeshi: "images/meals/h_yakimeshi.webp",
  h_sausage: "images/meals/h_sausage.webp",

  g_paella: "images/meals/g_paella.webp",
  g_pasta: "images/meals/g_pasta.webp",
  g_steak: "images/meals/g_steak.webp",
  g_pudding: "images/meals/g_pudding.webp",
  g_chowder: "images/meals/g_chowder.webp",
  g_tempura: "images/meals/g_tempura.webp",
  g_risotto: "images/meals/g_risotto.webp",
  g_ajillo: "images/meals/g_ajillo.webp",
  g_acqua: "images/meals/g_acqua.webp",
  g_gyoza: "images/meals/g_gyoza.webp",

  s_curry: "images/meals/s_curry.webp",
  s_pound: "images/meals/s_pound.webp",
  s_dashimaki: "images/meals/s_dashimaki.webp",
  s_chocolate: "images/meals/s_chocolate.webp",
  s_ramen: "images/meals/s_ramen.webp",
  s_cheese: "images/meals/s_cheese.webp",
  s_nikujaga: "images/meals/s_nikujaga.webp",
  s_omurice: "images/meals/s_omurice.webp",
  s_castella: "images/meals/s_castella.webp",
  s_karaage: "images/meals/s_karaage.webp"
};
MEALS.forEach(function (m) { if (!m.photo && MEAL_PHOTOS[m.id]) m.photo = MEAL_PHOTOS[m.id]; });

// ★出会いの設計・グルマン段（2026-08-02）：この段は quiz（主役の食材あて）なので、屋台と同じ
//   where／？？？カードの経路は使えない（mystery分岐は !m.quiz が前提）。かわりに**観光スポット**と
//   結ぶ＝そのお店で写真を撮った流れで「ついでに一皿」と誘われる（その場の文脈でだけ出る）。
//   値は KONRON_SPOTS のキー。品名・note がもともと店を指していたものを、そのまま結線しただけ。
const MEAL_SPOTS = {
  g_paella:  "ryoshimeshi",   // 漁師町のまかない食堂 ←→ 漁師町のまかないパエリア
  g_pasta:   "backbistro",    // 看板のない路地裏ビストロ ←→ 路地裏のシンプル塩パスタ
  g_steak:   "lavasteak",     // 溶岩焼きステーキ・竜窯 ←→ 火山焼きの溶岩ステーキ
  g_pudding: "kissaten",      // 湾岸レトロ喫茶 みすと ←→ 港のかためプリン
  g_ajillo:  "quaybar"        // 船着き場のバル ←→ 漁港のアヒージョ
};
MEALS.forEach(function (m) { if (MEAL_SPOTS[m.id]) m.spot = MEAL_SPOTS[m.id]; });
// スポットid → その店の一皿（撮影後の誘いで使う逆引き）
function mealAtSpot(spotId) {
  for (var i = 0; i < MEALS.length; i++) if (MEALS[i].spot === spotId) return MEALS[i];
  return null;
}

function mealData() {
  var p = state.player;
  if (!p.meals) p.meals = {};
  if (!p.meals.eaten) p.meals.eaten = {};
  if (!p.meals.solved) p.meals.solved = {};
  return p.meals;
}
function mealsByTier(tierId) { return MEALS.filter(function (m) { return m.tier === tierId; }); }
function mealEaten(id) { return !!mealData().eaten[id]; }
function mealSolved(id) { return !!mealData().solved[id]; }
// 開放済み＝eatは食べた、guessは正解した。
function mealUnlocked(m) { return m.quiz ? mealSolved(m.id) : mealEaten(m.id); }
function eatMeal(id) {
  var d = mealData();
  if (!d.eaten[id]) {
    d.eaten[id] = true;
    if (typeof FieldStats !== "undefined") FieldStats.bump("tourEats");   /* ★K1 料理教室の実地（食べ歩き） */
    // ✍️ 紀行の素材：初食だけ「食レポ回」のネタになる（再食では積まない）
    try {
      if (typeof kikoMatPush === "function") {
        var m = null;
        for (var i = 0; i < MEALS.length; i++) if (MEALS[i].id === id) { m = MEALS[i]; break; }
        if (m) kikoMatPush("newMeal", { name: m.name, ic: m.icon, where: m.where || "", react: m.react || "", note: m.note || "" });
      }
    } catch (e) {}
    if (typeof saveGame === "function") saveGame();
  }
}
function solveMeal(id) { var d = mealData(); if (!d.solved[id]) { d.solved[id] = true; if (typeof saveGame === "function") saveGame(); } }
function mealTierStats(tierId) {
  var list = mealsByTier(tierId), got = 0;
  for (var i = 0; i < list.length; i++) if (mealUnlocked(list[i])) got++;
  return { got: got, total: list.length };
}
function mealStatsAll() {
  var got = 0;
  for (var i = 0; i < MEALS.length; i++) if (mealUnlocked(MEALS[i])) got++;
  return { got: got, total: MEALS.length };
}
function mealEatenCount(player = state.player) {
  const eaten = player?.meals?.eaten || {};
  return MEALS.filter(m => eaten[m.id]).length;
}
// ★ティアの開放：基本（🍢🍙＝食べ歩き/自宅・eat）は早期から。
//   グルマンは第4話既読か最高資産100万。しんぼは終章（第5話既読）。
//   旧仕様は両方1億＝くらしツリー等より遥かに遅く「解放度が合わない」体感ズレの原因だった（NARRATIVE_DESIGN §7-B）。
function mealEndgameOpen() {
  try { return (typeof chapterRead === "function") ? chapterRead("5")
    : (typeof getStoryFlag === "function" && !!getStoryFlag("_chapter_intro_5")); } catch (e) { return false; }
}
function mealTierUnlocked(tierId) {
  if (tierId === "shinbo") return mealEndgameOpen();                                   // みみしんぼ＝終章
  if (tierId === "gourman") { try { return (typeof chapterRead === "function" && chapterRead("4")) || assetsPeak(state) >= 1000000; } catch (e) { return false; } }
  return true;   // 基本ティアは常時
}
function mealTierRequirement(tierId) {
  return tierId === "shinbo" ? "第5話の読了" : "第4話の読了、または最高資産100万";
}
// =========================================================================
// ★まだ出会っていない一皿の「空の器」（2026-12-06・安っぽさ監査の上位3）。
//   旧＝未食カードが「❔／？？？」の繰り返しで、屋台の絵から無記名の値札一覧に落ちていた。
//   伏せるのは料理名だけ。器（どんぶり・串・皿・甘味・湯のみ）の影と湯気で「何かがある」を見せる。
//   器の形は料理の絵文字（m.icon）から決める＝どの皿かは名前を見るまで分からない程度の粗さ。
//   使い方：未食の皿のアイコン欄で `mealSilhouetteHTML(m)` を "❔" の代わりに出す（ui_meta.js renderMeals／showMealDetail、
//   scene_konron.js の屋台一覧）。表示専用・数値には触れない。
// =========================================================================
var _MEAL_VESSEL = {
  bowl:   ["🍜", "🍲", "🍛", "🍚", "🥘", "🍝", "🫘"],
  skewer: ["🍢", "🍡", "🌭", "🍗", "🍖", "🦑", "🐙", "🍤"],
  sweet:  ["🧁", "🍰", "🍮", "🍬", "🍫", "🍧", "🍌"],
  cup:    ["🍶", "🍵"]
};
function mealVesselOf(m) {
  var ic = String((m && m.icon) || "").replace(/️/g, "");
  for (var k in _MEAL_VESSEL) if (_MEAL_VESSEL[k].indexOf(ic) >= 0) return k;
  return "plate";
}
function mealSilhouetteHTML(m, cls) {
  _mealSilCss();
  var v = mealVesselOf(m);
  var hot = (v === "bowl" || v === "cup" || v === "skewer");
  var body = {
    bowl:   '<path d="M10 25h44c0 10-9.5 17-22 17S10 35 10 25z"/><ellipse cx="32" cy="25" rx="22" ry="3.2" class="ms-rim"/><path d="M24 42.5h16l-2 3.5H26z"/>',
    skewer: '<path d="M14 40h36c0 2.6-8 4.5-18 4.5S14 42.6 14 40z"/><path d="M17 37 47 13" class="ms-stick"/><circle cx="25" cy="30.6" r="4.6"/><circle cx="32.2" cy="24.8" r="4.6"/><circle cx="39.4" cy="19" r="4.6"/>',
    sweet:  '<path d="M12 40h40c0 2.8-9 4.8-20 4.8S12 42.8 12 40z"/><path d="M20 39c0-9 5.4-15 12-15s12 6 12 15z"/><circle cx="32" cy="21.5" r="2.6"/>',
    cup:    '<path d="M20 22h24l-2.4 18.5c-.3 2.2-2.2 3.8-4.4 3.8H26.8c-2.2 0-4.1-1.6-4.4-3.8z"/><ellipse cx="32" cy="22" rx="12" ry="2.4" class="ms-rim"/>',
    plate:  '<ellipse cx="32" cy="39" rx="23" ry="5.4"/><path d="M19 37c1.4-7.4 6.6-12 13-12s11.6 4.6 13 12z"/>'
  }[v];
  var steam = hot
    ? '<g class="ms-steam"><path d="M25 17c-2.6-3 2.6-5 0-8.5"/><path d="M32 15c-2.6-3 2.6-5 0-8.5"/><path d="M39 17c-2.6-3 2.6-5 0-8.5"/></g>'
    : '<g class="ms-glint"><path d="M45 12v5M42.5 14.5h5"/></g>';
  return '<span class="meal-sil meal-sil--' + v + (cls ? " " + cls : "") + '" role="img" aria-label="まだ出会っていない一皿">' +
    '<svg viewBox="0 0 64 48" aria-hidden="true">' + steam + '<g class="ms-body">' + body + '</g></svg></span>';
}
function _mealSilCss() {
  if (typeof document === "undefined" || document.getElementById("gi-meals")) return;
  var st = document.createElement("style"); st.id = "gi-meals";
  st.textContent =
    ".meal-sil{display:inline-flex;align-items:center;justify-content:center;width:2.6em;height:2em;color:rgba(255,226,170,.55)}" +
    ".meal-card-ic .meal-sil{font-size:30px}.meal-pop-ic .meal-sil{font-size:44px}.mm-ic .meal-sil{font-size:12px;vertical-align:-.3em}" +
    ".meal-sil svg{width:100%;height:100%;overflow:visible}" +
    ".meal-sil .ms-body{fill:currentColor;opacity:.42}" +
    ".meal-sil .ms-rim{fill:currentColor;opacity:.9}" +
    ".meal-sil .ms-stick{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}" +
    ".meal-sil .ms-steam path,.meal-sil .ms-glint path{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;opacity:.55}" +
    ".meal-sil .ms-steam path{animation:msSteam 2.8s ease-in-out infinite}" +
    ".meal-sil .ms-steam path:nth-child(2){animation-delay:.9s}.meal-sil .ms-steam path:nth-child(3){animation-delay:1.8s}" +
    "@keyframes msSteam{0%{opacity:0;transform:translateY(3px)}35%{opacity:.6}100%{opacity:0;transform:translateY(-4px)}}" +
    "@media (prefers-reduced-motion:reduce){.meal-sil .ms-steam path{animation:none;opacity:.45}}";
  document.head.appendChild(st);
}

if (typeof window !== "undefined") { window.MEALS = MEALS; window.MEAL_TIERS = MEAL_TIERS; window.mealSilhouetteHTML = mealSilhouetteHTML; }
