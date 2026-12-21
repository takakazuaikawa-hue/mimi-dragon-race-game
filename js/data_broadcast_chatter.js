// =============================================================================
// data_broadcast_chatter.js — 解説の雑談・うんちくの引き出し
// =============================================================================
// ★なぜ要るか（実測）
//   局面ごとに解説者1人あたり台詞が1本しかなかったため、同じ人が担当すると
//   毎回そっくり同じことを喋っていた。120レース測ったところ、
//   連続する2レースで解説の中身が約50%重なっていた（マクラは述べ239行で
//   実際は38種類しかなかった）。「毎回違う解説が入るように」という要望は
//   ここを埋めることで満たす。
//
// ★ここに入れるもの
//   竜のうんちく／レース場と地域／島と町／島の歴史／グルメ／天気／
//   そして「ただの世間話」。くしゃみ、風邪気味、母がカレーを作っている、
//   意味の分からないダジャレ。情報ではない行も等しく価値がある。
//
// ★守ること
//   ・賭けの当たり外れには触れない（レース中も決着後も）
//   ・レース展開の説明はしない。それは実況と既存の解説行の仕事
//   ・未登場のキャラの名前は出さない（門番を通せない話題は書かない）
//
// ★増やし方（1行足すだけ）
//   { id: 一意の名前, cm: 解説者, topic: 話題, at: 出す場所, line: 台詞 }
//   region を書けばその地域のレースだけ、weather を書けばその天気だけ。
//
//   cm     … sake / mizu / sumika / makura / celestia / unme
//   topic  … dragon（竜）/ course（レース場）/ island（島と町）/
//            history（島の歴史）/ gourmet（食）/ life（世間話・体調・家族）/
//            pun（ダジャレ）/ tips（★当てるための本当の知識＝末尾の節を読んでから足すこと）
//   at     … entry（パレード中）/ mid（中盤の谷）
//   状況条件（任意・tips向け）… pace: ["high","very_high"] / dist: ["long"] /
//            early: "mist_start" / late: "final_grand_turn" ＝race_engine の語彙そのまま。
//            条件つきの行はその状況のレースでしか流れない（浮かない）。
// =============================================================================

// 持ち球を一巡するまで同じ台詞を出さない仕組みなので、この本数は目安。
// （検査が「用意した本数に対してどれだけ出たか」を見るのに使う）
const BC_CHATTER_WINDOW = 40;

// ★このレース（台本1本）で tips を出したか。entry の抽選で毎回リセットされる
//   （台本は entry→mid の順で1回ずつ組む）。永続化しない＝ページを跨いだら気にしない。
let _bcTipsServedThisRace = false;

const BC_CHATTER = [
  { id: "sumika_dragon_01", cm: "sumika", topic: "dragon", at: "entry", line: "竜の鱗は月に一度、乾いた布で拭くとよく持ちます。" },
  { id: "sumika_dragon_02", cm: "sumika", topic: "dragon", at: "entry", line: "竜も人と同じで、寝不足の日は瞳の艶が違うのでございます。" },
  { id: "sumika_dragon_03", cm: "sumika", topic: "dragon", at: "entry", line: "竜の爪は伸びすぎると本人が痛がります。手入れが肝心ですね。" },
  { id: "sumika_dragon_04", cm: "sumika", topic: "dragon", at: "mid", line: "翼の付け根は汗をかきやすく、洗うのが大変でございます。" },
  { id: "sumika_dragon_05", cm: "sumika", topic: "dragon", at: "entry", line: "竜の食事量は体重の一割ほど。台所を預かる身には恐ろしい話です。" },
  { id: "sumika_dragon_06", cm: "sumika", topic: "dragon", at: "mid", line: "抜けた鱗は磨いて鍋敷きに。捨てるところがございません。" },
  { id: "sumika_dragon_07", cm: "sumika", topic: "dragon", at: "mid", line: "竜の吐息で乾かした洗濯物は、少し焦げた匂いがいたします。" },
  { id: "sumika_dragon_08", cm: "sumika", topic: "dragon", at: "mid", line: "気性の荒い竜ほど、撫でられると存外おとなしくなるものですね。" },
  { id: "sumika_dragon_09", cm: "sumika", topic: "dragon", at: "entry", line: "竜の寿命は人の三倍ほど。長く付き合う相手でございます。" },
  { id: "sumika_dragon_10", cm: "sumika", topic: "dragon", at: "mid", line: "冬毛の抜けかわる季節は、厩舎の掃除が三倍になります。ご苦労さま。" },
  { id: "sumika_course_01", cm: "sumika", topic: "course", at: "entry", region: "グランドクロック地域", line: "真鍮の柵は指紋が目立ちますから、毎朝磨いておいでのようですね。" },
  { id: "sumika_course_02", cm: "sumika", topic: "course", at: "entry", region: "ルミナ地域", line: "光が強い日は日焼けいたします。日傘をお持ちになると安心です。" },
  { id: "sumika_course_03", cm: "sumika", topic: "course", at: "mid", region: "リングロッソ地域", line: "赤と黒の砂は服につくと落ちません。白い上着はお控えくださいませ。" },
  { id: "sumika_course_04", cm: "sumika", topic: "course", at: "entry", region: "カルデラ地域", line: "灰が降りますから洗濯物は室内に。お帰りは肩を払ってくださいませ。" },
  { id: "sumika_course_05", cm: "sumika", topic: "course", at: "mid", region: "ミストレイク地域", line: "霧の日は喉を痛めます。温かいものを一口いかがでございましょう。" },
  { id: "sumika_course_06", cm: "sumika", topic: "course", at: "mid", region: "ヴェント峡谷地域", line: "風が強うございます。帽子は手にお持ちになるのが賢明ですね。" },
  { id: "sumika_course_07", cm: "sumika", topic: "course", at: "mid", region: "ノッテムーンライト地域", line: "夜露で足元が滑ります。靴の裏をよくご覧になってくださいませ。" },
  { id: "sumika_course_08", cm: "sumika", topic: "course", at: "entry", region: "ラパン祭典地域", line: "金色の紙吹雪は掃除が本当に大変です。係の皆さま、お疲れさま。" },
  { id: "sumika_course_09", cm: "sumika", topic: "course", at: "entry", line: "観客席の板は年に一度、油を塗り直すのだと伺っております。" },
  { id: "sumika_course_10", cm: "sumika", topic: "course", at: "mid", line: "どの会場も水飲み場の位置を覚えておくと、後が楽でございますよ。" },
  { id: "sumika_island_01", cm: "sumika", topic: "island", at: "entry", line: "港町の乾物屋は昼過ぎに値が下がります。家計が助かりますね。" },
  { id: "sumika_island_02", cm: "sumika", topic: "island", at: "mid", line: "島の水は硬うございます。お茶は少し長めに蒸らすのがよろしいかと。" },
  { id: "sumika_island_03", cm: "sumika", topic: "island", at: "mid", line: "坂の多い町ですから、履き慣れた靴でお出かけくださいませ。" },
  { id: "sumika_island_04", cm: "sumika", topic: "island", at: "entry", line: "島の市場は三日に一度立ちます。買い出しはその日に済ませますね。" },
  { id: "sumika_island_05", cm: "sumika", topic: "island", at: "mid", region: "ミストレイク地域", line: "古い井戸のある通りは、夏でもひんやりして過ごしやすいのです。" },
  { id: "sumika_island_06", cm: "sumika", topic: "island", at: "entry", line: "島の郵便は船待ちですから、返事は気長にお待ちいただくものですね。" },
  { id: "sumika_island_07", cm: "sumika", topic: "island", at: "mid", line: "潮風で金具が錆びますので、鍵は月に一度油をひいております。" },
  // ★終章（三頭同着）の伏線を**実況から撤去した**（2026-08-01・ユーザー指摘）。
  //   撤去したのは mizu_history_deadheat_01/02 と makura_history_deadheat_01 の3本。
  //   理由：実況の雑談は「いま目の前で起きていること」に紐づいて流れるのに、同着の規則だけは
  //   何の脈絡もなく落ちてくるので**唐突で意味が分からない**（ユーザー実プレイでの指摘）。
  //   伏線は温泉の湯けむり回（`js/ui_konron_map.js` のミズ回・`onsenDeadheatHeard`）が
  //   会話の流れの中で一度だけ渡す。**そちらが本体で、実況に重ねる必要はなかった。**
  //   ★同種の追加をするときの教訓：実況の雑談は状況に接続していないと浮く。
  //     設定の説明を流し込む場所ではない。
  { id: "sumika_history_01", cm: "sumika", topic: "history", at: "entry", line: "この島の会場は、もともと荷揚げの広場だったと伺っております。" },
  { id: "sumika_history_02", cm: "sumika", topic: "history", at: "entry", line: "昔は竜に荷を運ばせておりました。走らせるのは後の話でございます。" },
  { id: "sumika_history_03", cm: "sumika", topic: "history", at: "mid", line: "百年前の大火の後、屋根はすべて瓦に替えられたそうでございます。" },
  { id: "sumika_history_04", cm: "sumika", topic: "history", at: "mid", line: "古い記録では、島の祭りは収穫を祝うものだったとか。" },
  { id: "sumika_history_05", cm: "sumika", topic: "history", at: "entry", region: "リングロッソ地域", line: "先代の頃は木の柵でしたが、竜が壊すので鉄になったと聞きます。" },
  { id: "sumika_history_06", cm: "sumika", topic: "history", at: "entry", region: "グランドクロック地域", line: "島に時計が来たのは思いのほか新しく、祖母の代のことでございます。" },
  { id: "sumika_history_07", cm: "sumika", topic: "history", at: "mid", line: "昔の厩務員は素手で鱗を磨いたそうで。手が荒れたでしょうに。" },
  { id: "sumika_gourmet_01", cm: "sumika", topic: "gourmet", at: "entry", line: "干し杏は日持ちがいたします。旅の折には二つ三つ、鞄へ入れますね。" },
  { id: "sumika_gourmet_02", cm: "sumika", topic: "gourmet", at: "mid", line: "屋台の汁物は塩が濃うございます。水を一杯添えるとちょうどよいかと。" },
  { id: "sumika_gourmet_03", cm: "sumika", topic: "gourmet", at: "mid", region: "カルデラ地域", line: "島の芋は蒸すより地熱で焼くほうが甘くなります。手間もかかりません。" },
  { id: "sumika_gourmet_04", cm: "sumika", topic: "gourmet", at: "entry", line: "梅の塩漬けは三年物が一番でございます。急がずお待ちくださいませ。" },
  { id: "sumika_gourmet_05", cm: "sumika", topic: "gourmet", at: "mid", line: "焦げた鍋は重曹で煮ると落ちます。捨てるのはまだ早うございますよ。" },
  { id: "sumika_gourmet_06", cm: "sumika", topic: "gourmet", at: "mid", line: "冷めた握り飯は、軽く炙るだけで見違えるものでございます。" },
  { id: "sumika_gourmet_07", cm: "sumika", topic: "gourmet", at: "entry", line: "残った野菜は酢に漬けておきますと、翌週まで持ってくれますね。" },
  // ★うわさ（2026-08-02・食の出会い）
  { id: "sumika_gourmet_08", cm: "sumika", topic: "gourmet", at: "mid", line: "煮込みの屋台は日が傾いてからでございます。昼に伺っても、まだ火が入っておりません。" },
  { id: "sumika_life_01", cm: "sumika", topic: "life", at: "entry", line: "この時期は膝が痛みます。年を重ねるとは、そういうことですね。" },
  { id: "sumika_life_02", cm: "sumika", topic: "life", at: "mid", line: "うちの坊ちゃんが、また靴下に穴を開けてお戻りになりました。" },
  { id: "sumika_life_03", cm: "sumika", topic: "life", at: "mid", line: "繕い物は日の高いうちに。夜は針の穴が見えないのでございます。" },
  { id: "sumika_life_04", cm: "sumika", topic: "life", at: "entry", line: "奥さまが今日はよく眠れたと仰っておりました。何よりでございます。" },
  { id: "sumika_life_05", cm: "sumika", topic: "life", at: "entry", line: "疲れは湯より眠りで取るものです。皆さまも早めにお休みくださいませ。" },
  { id: "sumika_life_06", cm: "sumika", topic: "life", at: "mid", line: "隣の家の物干し竿が、今朝から傾いたままなのが気になっております。" },
  { id: "sumika_life_07", cm: "sumika", topic: "life", at: "mid", line: "お茶を淹れる湯は、沸かしてから少し置くのがよろしいのですよ。" },
  { id: "sumika_life_08", cm: "sumika", topic: "life", at: "entry", line: "買い出しの帰りは荷が重うございます。二度に分けるのが正解ですね。" },
  { id: "sumika_life_09", cm: "sumika", topic: "life", at: "mid", line: "肩が凝りましたら、湯に浸した布を当てるだけでも違います。" },
  { id: "sumika_life_10", cm: "sumika", topic: "life", at: "entry", line: "口うるさいと言われますが、皆さまが息災なら私はそれで結構です。" },
  { id: "sumika_pun_01", cm: "sumika", topic: "pun", at: "mid", line: "竜の尾を掴むと申しますが、洗うと縮みます。……失礼いたしました。" },
  { id: "sumika_pun_02", cm: "sumika", topic: "pun", at: "mid", line: "布団が吹っ飛びました。……いえ、干していただけでございます。" },
  { id: "sumika_pun_03", cm: "sumika", topic: "pun", at: "entry", line: "母が今夜はカレーだと申しておりました。……楽しみでございます。" },
  { id: "sumika_pun_04", cm: "sumika", topic: "pun", at: "mid", line: "……くしゅん。失礼いたしました。埃が立っておりますね。" },
  { id: "makura_dragon_01", cm: "makura", topic: "dragon", at: "entry", line: "竜の鱗って光でめっちゃ色変わるじゃん。何回見てもヤバいって。" },
  { id: "makura_dragon_02", cm: "makura", topic: "dragon", at: "mid", line: "竜のあくび見たことある？口でかすぎて逆に笑うんだって。" },
  { id: "makura_dragon_03", cm: "makura", topic: "dragon", at: "entry", line: "竜って耳いいらしくて、会場の音量ちゃんと分かってるんだって。" },
  { id: "makura_dragon_04", cm: "makura", topic: "dragon", at: "entry", line: "翼のばさっていう音、あれマイクに乗るとマジで気持ちいいんだよ。" },
  { id: "makura_dragon_05", cm: "makura", topic: "dragon", at: "mid", line: "竜の目、近くで見ると宝石じゃん。え、待って、盛ってないって。" },
  { id: "makura_dragon_06", cm: "makura", topic: "dragon", at: "mid", line: "でかい竜ほど寝相ひどいらしいよ。映像で見た。ほんと無理。" },
  { id: "makura_dragon_07", cm: "makura", topic: "dragon", at: "mid", line: "竜の鳴き声って地面に響くんだって。腹に来るやつ。すご。" },
  { id: "makura_dragon_08", cm: "makura", topic: "dragon", at: "entry", line: "竜の背中の熱、冬はストーブ代わりになるらしい。飼いたすぎって。" },
  { id: "makura_dragon_09", cm: "makura", topic: "dragon", at: "mid", line: "竜が首かしげるやつ、あれ絶対こっちのこと分かってるって。" },
  { id: "makura_dragon_10", cm: "makura", topic: "dragon", at: "entry", region: "リングロッソ地域", line: "竜の爪の跡、壁に残ってるとこあるじゃん。あれ映えるんだよな。" },
  { id: "makura_course_01", cm: "makura", topic: "course", at: "entry", region: "グランドクロック地域", line: "この真鍮の柱、光が回ると全部金に見えるんだって。撮り放題じゃん。" },
  { id: "makura_course_02", cm: "makura", topic: "course", at: "entry", region: "ルミナ地域", line: "空色の壁がさ、昼と夕方で別物になるの。夕方来たほうが絶対いい。" },
  { id: "makura_course_03", cm: "makura", topic: "course", at: "mid", region: "リングロッソ地域", line: "ここの歓声、赤い壁に反射して倍になるんだよ。耳やられるって。" },
  { id: "makura_course_04", cm: "makura", topic: "course", at: "mid", region: "カルデラ地域", line: "溶岩の赤が下から照らしてくるの。もう画面が勝手に仕上がるじゃん。" },
  { id: "makura_course_05", cm: "makura", topic: "course", at: "mid", region: "ミストレイク地域", line: "霧でさ、向こうの席が見えないの。逆にエモいって、これは。" },
  { id: "makura_course_06", cm: "makura", topic: "course", at: "mid", region: "ヴェント峡谷地域", line: "風で帽子飛ばされてる人いた。あれ毎回起きてるらしいよ。" },
  { id: "makura_course_07", cm: "makura", topic: "course", at: "entry", region: "ノッテムーンライト地域", line: "月とここの照明、色そろえてるんだって。凝りすぎでしょ。" },
  { id: "makura_course_08", cm: "makura", topic: "course", at: "mid", region: "ラパン祭典地域", line: "金の紙吹雪でさ、視界が全部きらきらになるの。え、なに今の。" },
  { id: "makura_course_09", cm: "makura", topic: "course", at: "mid", line: "会場の音量って場所で全然違うんだよ。上の席のほうが響くって。" },
  { id: "makura_course_10", cm: "makura", topic: "course", at: "entry", line: "どこの会場も、開場直後が一番いい席取れるからマジおすすめ。" },
  { id: "makura_island_01", cm: "makura", topic: "island", at: "entry", line: "港の朝市、六時集合とかいうやつ。無理。でも行くと楽しいんだよな。" },
  { id: "makura_island_02", cm: "makura", topic: "island", at: "entry", line: "坂の上のとこ、島が全部見えるんだよ。撮るならあそこ一択。" },
  { id: "makura_island_03", cm: "makura", topic: "island", at: "mid", line: "島の路地さ、猫みたいな竜の子が寝てんの。あれ見た人いる？" },
  { id: "makura_island_04", cm: "makura", topic: "island", at: "mid", region: "ノッテムーンライト地域", line: "この島、夜になると急に人出るじゃん。あの感じ好きなんだよな。" },
  { id: "makura_island_05", cm: "makura", topic: "island", at: "mid", region: "カルデラ地域", line: "東の浜、砂が黒いの。理由は知らん。でも映えるって。" },
  { id: "makura_island_06", cm: "makura", topic: "island", at: "entry", line: "船着き場の屋台がさ、最近急に増えたらしいよ。ぜんぶ回りたい。" },
  { id: "makura_island_07", cm: "makura", topic: "island", at: "mid", line: "島の坂道、下りは楽しいけど上りで人生を考えるって。" },
  { id: "makura_history_01", cm: "makura", topic: "history", at: "mid", line: "この会場、昔は倉庫だったらしいよ。え、それすごくない？" },
  { id: "makura_history_02", cm: "makura", topic: "history", at: "entry", line: "百年前の火事の話、じいちゃん世代がまだ語るんだって。重いって。" },
  { id: "makura_history_03", cm: "makura", topic: "history", at: "entry", line: "昔は竜に荷物運ばせてたって聞いた。今と全然違うじゃん。" },
  { id: "makura_history_04", cm: "makura", topic: "history", at: "entry", line: "この島の祭り、もともと収穫祝いなんだって。今の熱量おかしいって。" },
  { id: "makura_history_05", cm: "makura", topic: "history", at: "mid", line: "昔の会場って柵が木だったらしい。それ普通に危なくない？" },
  { id: "makura_history_06", cm: "makura", topic: "history", at: "entry", region: "グランドクロック地域", line: "時計塔が建った日は島中が集まったって。想像しただけで鳥肌。" },
  { id: "makura_history_07", cm: "makura", topic: "history", at: "mid", line: "古い壁の落書き、百年前のやつ残ってるんだよ。先輩すぎるって。" },
  { id: "makura_gourmet_01", cm: "makura", topic: "gourmet", at: "entry", line: "屋台の串焼き、三本目からが本番だって。二本でやめるのもったいな。" },
  { id: "makura_gourmet_02", cm: "makura", topic: "gourmet", at: "mid", line: "揚げ芋に塩だけって最強じゃん。凝ったやつより手が止まらん。" },
  { id: "makura_gourmet_03", cm: "makura", topic: "gourmet", at: "mid", region: "ラパン祭典地域", line: "ここの甘味、蜜が濃いんだよ。歯にくるけどやめられないって。" },
  { id: "makura_gourmet_04", cm: "makura", topic: "gourmet", at: "entry", line: "朝の焼きたてパン、匂いだけで並ぶ価値あるって。マジで。" },
  { id: "makura_gourmet_05", cm: "makura", topic: "gourmet", at: "mid", line: "汁物の屋台さ、器が熱すぎて毎回持てないの。学習しないアタシ。" },
  { id: "makura_gourmet_06", cm: "makura", topic: "gourmet", at: "entry", line: "食べ歩きは片手で持てるやつ一択。両手ふさがると詰むって。" },
  { id: "makura_gourmet_07", cm: "makura", topic: "gourmet", at: "mid", region: "ルミナ地域", line: "冷たい果実水、これ夏に飲むと生き返るから。ほんと生き返る。" },
  // ★うわさ（2026-08-02・食の出会い）：場所×刻をそっと置く。告知はしない＝聞いた人だけが得をする。
  { id: "makura_gourmet_08", cm: "makura", topic: "gourmet", at: "mid", line: "場外のラーメンさ、陽が落ちてからしか出ないの。昼に行って、二回フラれてる。" },
  { id: "makura_gourmet_09", cm: "makura", topic: "gourmet", at: "entry", line: "屋台って、行く時間で品ぞろえ替わるんだよ。同じ店なのにさ、ずるくない？" },
  { id: "makura_life_01", cm: "makura", topic: "life", at: "mid", line: "昨日寝てないんだよね。え、待って、これ言うとこじゃないか。" },
  { id: "makura_life_02", cm: "makura", topic: "life", at: "mid", line: "最近ずっと同じ曲聴いてる。飽きるまでいくタイプなんだよ。" },
  { id: "makura_life_03", cm: "makura", topic: "life", at: "entry", line: "喉、朝から死んでるんだけど。声出すの仕事なのに終わってる。" },
  { id: "makura_life_04", cm: "makura", topic: "life", at: "entry", line: "母親から連絡来ててさ、ちゃんと食べてるかって。食べてるって。" },
  { id: "makura_life_05", cm: "makura", topic: "life", at: "entry", line: "アタシさ、来週から早起きするって決めたんだよ。決めただけ。" },
  { id: "makura_life_06", cm: "makura", topic: "life", at: "mid", line: "手袋どっか行った。片方だけあるの、あれ何なんだろうね。" },
  { id: "makura_life_07", cm: "makura", topic: "life", at: "mid", line: "端末の充電、今日もう二回してるんだけど。おかしくない？" },
  { id: "makura_life_08", cm: "makura", topic: "life", at: "mid", line: "背中がバキバキ。若いから平気って言われるけど平気じゃない。" },
  { id: "makura_life_09", cm: "makura", topic: "life", at: "entry", line: "新しい靴、まだ足になじんでなくてさ。かっこいいけど痛い。" },
  { id: "makura_life_10", cm: "makura", topic: "life", at: "entry", line: "夜更かしのつけって次の日じゃなくて三日後に来るらしいよ。" },
  { id: "makura_pun_01", cm: "makura", topic: "pun", at: "mid", line: "竜だけに、リュウーってね。……あ、今の無し。無しでお願い。" },
  { id: "makura_pun_02", cm: "makura", topic: "pun", at: "mid", line: "布団が吹っ飛んだ。……え、なんでアタシ今これ言った？" },
  { id: "makura_pun_03", cm: "makura", topic: "pun", at: "mid", line: "……はくしょん。ごめん、以上です。何も言うことない。" },
  { id: "makura_pun_04", cm: "makura", topic: "pun", at: "entry", line: "カレー食べたい。以上。アタシの話、だいたいこれなんだよね。" },
  { id: "sake_dragon_01", cm: "sake", topic: "dragon", at: "entry", line: "竜の息が浅いとき、私もつい一緒に深呼吸する。……今、しただろう？" },
  { id: "sake_dragon_02", cm: "sake", topic: "dragon", at: "entry", line: "手入れの行き届いた背だ。世話をしてるやつの顔が見たいな。" },
  { id: "sake_dragon_03", cm: "sake", topic: "dragon", at: "entry", line: "首の根に汗が浮いたら、布を一枚あててやる。あれが好きな竜もいる。" },
  { id: "sake_dragon_04", cm: "sake", topic: "dragon", at: "mid", line: "翼を畳む音がする。少し黙って、聞いてみるか。" },
  { id: "sake_dragon_05", cm: "sake", topic: "dragon", at: "mid", line: "爪の音を聞いてみろ。姿が見えなくても、どこを走ってるか分かるぞ。" },
  { id: "sake_dragon_06", cm: "sake", topic: "dragon", at: "entry", line: "血筋の話をするなら親を連れてこい。今日はこの子を見に来たんだ。" },
  { id: "sake_dragon_07", cm: "sake", topic: "dragon", at: "mid", line: "若い竜ほど、先に行く背中に食らいつく。いい根性だ。" },
  { id: "sake_dragon_08", cm: "sake", topic: "dragon", at: "mid", line: "爪の先までよく研いである。坂が楽しみだな。" },
  { id: "sake_dragon_09", cm: "sake", topic: "dragon", at: "mid", line: "腹を空かせた竜は、私の懐を探る。……パンのありかをよく知ってる。" },
  { id: "sake_dragon_10", cm: "sake", topic: "dragon", at: "entry", line: "鱗に触るなら、まず顔を見せてやれ。驚いて跳ねたら大変だ。" },
  { id: "sake_course_01", cm: "sake", topic: "course", at: "entry", region: "グランドクロック地域", line: "日の差す方の柱に触ってみろ。真鍮ってのは、こんなに温まるんだ。" },
  { id: "sake_course_02", cm: "sake", topic: "course", at: "entry", region: "ルミナ地域", line: "ルミナの白い砂だ。下を向いてると、目がくらむ。" },
  { id: "sake_course_03", cm: "sake", topic: "course", at: "mid", region: "リングロッソ地域", line: "ここの壁はよく響く。すぐ後ろにもう一頭いるみたいだな。" },
  { id: "sake_course_04", cm: "sake", topic: "course", at: "entry", region: "カルデラ地域", line: "地面から熱が上がる。今日は水桶をいくつ並べたんだ？" },
  { id: "sake_course_05", cm: "sake", topic: "course", at: "mid", region: "ミストレイク地域", line: "霧の向こうから先に羽音が来る。お、聞こえたか。" },
  { id: "sake_course_06", cm: "sake", topic: "course", at: "mid", region: "ヴェント峡谷地域", line: "谷の風は下からも吹き上げる。翼の裏で受ける竜がいるぞ。" },
  { id: "sake_course_07", cm: "sake", topic: "course", at: "entry", region: "ノッテムーンライト地域", line: "月が出ると、影まで走り出す。ここの夜はいい。" },
  { id: "sake_course_08", cm: "sake", topic: "course", at: "entry", region: "ラパン祭典地域", line: "金の飾りが揺れる音がする。祭りの日みたいだな。" },
  { id: "sake_course_09", cm: "sake", topic: "course", at: "mid", line: "地面の硬さは、足の裏がよく知ってる。あとで少し歩いてみるか。" },
  { id: "sake_course_10", cm: "sake", topic: "course", at: "mid", line: "柵のすぐそばで見てみろ。翼ひとつで髪が逆立つ。" },
  { id: "sake_island_01", cm: "sake", topic: "island", at: "entry", line: "港の橋は見晴らしがいい。ここへ来る竜が、頭のすぐ上を飛ぶぞ。" },
  { id: "sake_island_02", cm: "sake", topic: "island", at: "mid", line: "あの坂を上ると、腹が減る。ちょうどそこに屋台だ。商売がうまい。" },
  { id: "sake_island_03", cm: "sake", topic: "island", at: "mid", line: "井戸の水、よく冷えてるぞ。今のうちに水筒を回してくれ。" },
  { id: "sake_island_04", cm: "sake", topic: "island", at: "entry", line: "日が沈むと、港の明かりを目で追ってしまう。帰り道が見えるからな。" },
  { id: "sake_island_05", cm: "sake", topic: "island", at: "entry", line: "山の鐘が聞こえたら静かにしてみろ。谷からもう一度聞こえる。" },
  { id: "sake_island_06", cm: "sake", topic: "island", at: "entry", line: "島の犬は竜が通っても寝たままだ。私が弁当を持って通ると起きる。" },
  { id: "sake_island_07", cm: "sake", topic: "island", at: "mid", line: "潮風で留め金が錆びる。帰ったら水で流しておけ。" },
  { id: "sake_history_01", cm: "sake", topic: "history", at: "entry", line: "古い道の曲がり方には訳がある。田んぼの形が残ってるんだな。" },
  { id: "sake_history_02", cm: "sake", topic: "history", at: "entry", line: "古い絵の竜と今の竜、どこが似てると思う？　私は目だ。" },
  { id: "sake_history_03", cm: "sake", topic: "history", at: "entry", line: "時計塔が建つ前は、みんな何を目印に飛んだんだろうな。" },
  { id: "sake_history_04", cm: "sake", topic: "history", at: "mid", line: "昔の競走を見たやつに聞くと、決まって両手で翼をまねる。……私もか。" },
  { id: "sake_history_05", cm: "sake", topic: "history", at: "entry", line: "祭りの太鼓が鳴ると、昔の話をしたがる客が増える。あれは面白いぞ。" },
  { id: "sake_history_06", cm: "sake", topic: "history", at: "entry", line: "古い絵図に指を置いてみろ。今も同じ道を竜が飛ぶ。" },
  { id: "sake_history_07", cm: "sake", topic: "history", at: "mid", line: "古い席の板に、小さい靴の跡があるだろう。何度も立って見たんだな。" },
  { id: "sake_gourmet_01", cm: "sake", topic: "gourmet", at: "mid", line: "焼き芋に塩をひとつまみ。半分食べるか？　熱いぞ。" },
  { id: "sake_gourmet_02", cm: "sake", topic: "gourmet", at: "mid", line: "飯が冷めると困るから、早く決まってほしい。……いや、やっぱりもっと見たい。" },
  { id: "sake_gourmet_03", cm: "sake", topic: "gourmet", at: "entry", line: "あの湯気は負け飯の屋台だな。今日は何玉ゆでる気だ？" },
  { id: "sake_gourmet_04", cm: "sake", topic: "gourmet", at: "mid", line: "茶が濃いな。あんパンが欲しくなる。" },
  { id: "sake_gourmet_05", cm: "sake", topic: "gourmet", at: "entry", line: "汁物はいいぞ。冷えた手も一緒に温まる。" },
  { id: "sake_gourmet_06", cm: "sake", topic: "gourmet", at: "entry", line: "握り飯は二つ包んでこい。一つは隣の腹が鳴ったときにやるんだ。" },
  { id: "sake_gourmet_07", cm: "sake", topic: "gourmet", at: "mid", line: "おい、箸が止まってるぞ。……私のもだな。" },
  { id: "sake_life_01", cm: "sake", topic: "life", at: "mid", line: "茶を頼んでおいてくれ。声が枯れたままじゃ、竜の名も呼べない。" },
  { id: "sake_life_02", cm: "sake", topic: "life", at: "mid", line: "竜の世話をしてると、爪を切るのがうまくなるぞ。自分のは後回しだが。" },
  { id: "sake_life_03", cm: "sake", topic: "life", at: "entry", line: "あとは、いい一戦と熱い飯だ。それで今日は上出来だ。" },
  { id: "sake_life_04", cm: "sake", topic: "life", at: "mid", line: "席を立つたび、後ろの客に叱られる。私だって見たいんだ。" },
  { id: "sake_life_05", cm: "sake", topic: "life", at: "mid", line: "私が息を止めても、竜が速くなるわけじゃない。……分かってはいる。" },
  { id: "sake_life_06", cm: "sake", topic: "life", at: "entry", line: "靴紐を結び直せ。竜が来てからじゃ目を離せないぞ。" },
  { id: "sake_life_07", cm: "sake", topic: "life", at: "entry", line: "朝から鍋をいっぱいにしてきた。腹を空かせて帰ってこい。" },
  { id: "sake_life_08", cm: "sake", topic: "life", at: "mid", line: "声は覚えた。毎回、同じ場所で同じ竜の名を呼んでる客だ。" },
  { id: "sake_life_09", cm: "sake", topic: "life", at: "entry", line: "私の分の旗もあるか？　いや、振りたくなっただけだ。" },
  { id: "sake_life_10", cm: "sake", topic: "life", at: "mid", line: "……っくしゅん！　風が変わったな。笑うな、次はお前の番だ。" },
  { id: "sake_pun_01", cm: "sake", topic: "pun", at: "mid", line: "竜の脚が速いと、飯も早く出る？　……それは店主次第だ。" },
  { id: "sake_pun_02", cm: "sake", topic: "pun", at: "mid", line: "いまの音か？　……私の腹だ。歓声にまぎれると思ったんだがな。" },
  { id: "sake_pun_03", cm: "sake", topic: "pun", at: "entry", line: "席はここだ。……サケの席だ。笑ったな？" },
  { id: "sake_pun_04", cm: "sake", topic: "pun", at: "mid", line: "今のは声が裏返っただけだ。竜の鳴きまねじゃない。" },
  { id: "mizu_dragon_01", cm: "mizu", topic: "dragon", at: "entry", line: "竜の体温はね、人より二度ほど高いのよ。触ると分かるわ。" },
  { id: "mizu_dragon_02", cm: "mizu", topic: "dragon", at: "entry", line: "翼の幅は背丈の一倍半が平均。それより広いと目立つのよ。" },
  { id: "mizu_dragon_03", cm: "mizu", topic: "dragon", at: "mid", line: "竜が瞬きする回数、あたくし数えたことがあるの。あはん。" },
  { id: "mizu_dragon_04", cm: "mizu", topic: "dragon", at: "entry", line: "羽ばたきは一分に四十回前後。落ち着いた竜の目安なのよ。" },
  { id: "mizu_dragon_05", cm: "mizu", topic: "dragon", at: "entry", line: "鱗の色は三十七種に分けられるって、市場の帳面にあったわ。" },
  { id: "mizu_dragon_06", cm: "mizu", topic: "dragon", at: "mid", line: "竜も湿度が七割を超えると、途端に不機嫌になるものよ。" },
  { id: "mizu_dragon_07", cm: "mizu", topic: "dragon", at: "mid", line: "餌代はね、一頭でうちの一家四人ぶんを軽く超えるのよ。" },
  { id: "mizu_dragon_08", cm: "mizu", topic: "dragon", at: "entry", line: "尻尾の長さと体重は、きれいに比例するって聞いたわ。" },
  { id: "mizu_dragon_09", cm: "mizu", topic: "dragon", at: "mid", line: "生まれて百日で歯が生え替わるの。人間より気が早いわね。" },
  { id: "mizu_dragon_10", cm: "mizu", topic: "dragon", at: "mid", line: "竜の睫毛って意外と長いのよ。近くで見ると驚くわ。" },
  { id: "mizu_course_01", cm: "mizu", topic: "course", at: "entry", region: "グランドクロック地域", line: "この時計塔、日に十二度鳴るの。数えた客は三人だけよ。" },
  { id: "mizu_course_02", cm: "mizu", topic: "course", at: "entry", region: "ルミナ地域", line: "空色の壁は光をよく返すから、日焼け止めが倍売れるのよ。" },
  { id: "mizu_course_03", cm: "mizu", topic: "course", at: "mid", region: "リングロッソ地域", line: "赤と黒の壁ね。あたくしの口紅と同じ配合よ。あはん。" },
  { id: "mizu_course_04", cm: "mizu", topic: "course", at: "entry", region: "カルデラ地域", line: "ここの気温は町より四度高いの。水売りの列が長いわけね。" },
  { id: "mizu_course_05", cm: "mizu", topic: "course", at: "mid", region: "ミストレイク地域", line: "霧の朝は湿度が九割超え。髪がまとまらなくて困るのよ。" },
  { id: "mizu_course_06", cm: "mizu", topic: "course", at: "entry", region: "ヴェント峡谷地域", line: "谷の風は秒速八まで出るの。帽子は押さえておきなさいね。" },
  { id: "mizu_course_07", cm: "mizu", topic: "course", at: "entry", region: "ノッテムーンライト地域", line: "月夜の照明代、年に相当なものよ。それでも客足は絶えないわ。" },
  { id: "mizu_course_08", cm: "mizu", topic: "course", at: "mid", region: "ラパン祭典地域", line: "祭りの金箔、去年より一割値上がりしたのよ。ひどい話ね。" },
  { id: "mizu_course_09", cm: "mizu", topic: "course", at: "entry", line: "客席の傾きは十二度。設計した人は目が良かったのね。" },
  { id: "mizu_course_10", cm: "mizu", topic: "course", at: "mid", line: "この砂は隣の浜から運ぶの。一袋の値段、聞いたら驚くわよ。" },
  { id: "mizu_island_01", cm: "mizu", topic: "island", at: "entry", line: "港の朝市はね、日の出の四十分前が一番いい品が並ぶのよ。" },
  { id: "mizu_island_02", cm: "mizu", topic: "island", at: "entry", line: "島の人の数、この十年で二割増えたって。家賃も上がったわ。" },
  { id: "mizu_island_03", cm: "mizu", topic: "island", at: "mid", line: "町の靴屋は三軒。どれも坂道用の底を厚くしているのよ。" },
  { id: "mizu_island_04", cm: "mizu", topic: "island", at: "entry", line: "崑崙島の郵便は週に二度。急ぎの用には向かないわね。" },
  { id: "mizu_island_05", cm: "mizu", topic: "island", at: "entry", line: "この島、雨の日が年に六十日ほど。傘は良いのを買うことね。" },
  { id: "mizu_island_06", cm: "mizu", topic: "island", at: "mid", line: "北の宿は湯が熱すぎるの。あたくし、一度で懲りたわ。" },
  { id: "mizu_island_07", cm: "mizu", topic: "island", at: "mid", line: "夜市の灯りは三百と少し。数えた夜があったのよ。あはん。" },
  { id: "mizu_history_01", cm: "mizu", topic: "history", at: "entry", line: "この島に最初の石橋が架かったのは、二百年ほど前だそうよ。" },
  { id: "mizu_history_02", cm: "mizu", topic: "history", at: "entry", line: "昔は塩と布の島だったの。今は見る影もないわね。" },
  { id: "mizu_history_03", cm: "mizu", topic: "history", at: "entry", line: "百年前の帳面には、値段が今の三十分の一で書いてあるわ。" },
  { id: "mizu_history_04", cm: "mizu", topic: "history", at: "entry", line: "祭りが今の形になったのは、案外新しくて六十年前なのよ。" },
  { id: "mizu_history_05", cm: "mizu", topic: "history", at: "mid", line: "時計塔を建てた職人は島の外から来たって話。粋な仕事ね。" },
  { id: "mizu_history_06", cm: "mizu", topic: "history", at: "entry", line: "昔の女は市場に立てなかったのよ。あたくしなら耐えられないわ。" },
  { id: "mizu_history_07", cm: "mizu", topic: "history", at: "mid", line: "火山が最後に鳴ったのは四十年前。年寄りはよく覚えているわ。" },
  { id: "mizu_gourmet_01", cm: "mizu", topic: "gourmet", at: "mid", line: "揚げ菓子の屋台、開いて十分で列が二十人になるのよ。" },
  { id: "mizu_gourmet_02", cm: "mizu", topic: "gourmet", at: "entry", line: "今年の果実は甘いわ。日照りが去年より二割長かったから。" },
  { id: "mizu_gourmet_03", cm: "mizu", topic: "gourmet", at: "mid", line: "貝の汁は塩を足しちゃ駄目。旨みの数字が狂うのよ。" },
  { id: "mizu_gourmet_04", cm: "mizu", topic: "gourmet", at: "mid", line: "流行りは辛い豆の煮込み。三日続けて食べたら胃が痛んだわ。" },
  { id: "mizu_gourmet_05", cm: "mizu", topic: "gourmet", at: "entry", line: "焼き串は一本で十六文。二本で三十文にするのが商売上手ね。" },
  { id: "mizu_gourmet_06", cm: "mizu", topic: "gourmet", at: "mid", line: "あたくしね、甘いものは午前中と決めているの。太らないのよ。" },
  { id: "mizu_gourmet_07", cm: "mizu", topic: "gourmet", at: "entry", line: "夜の麺屋は湯気で店内が三度上がるの。冬はありがたいわね。" },
  { id: "mizu_life_01", cm: "mizu", topic: "life", at: "mid", line: "この靴、今朝おろしたばかりなの。もう踵が痛いわ。" },
  { id: "mizu_life_02", cm: "mizu", topic: "life", at: "mid", line: "髪をひとつ短くしたの。気づいた人は今日で二人目よ。" },
  { id: "mizu_life_03", cm: "mizu", topic: "life", at: "mid", line: "うちの妹がね、また出かける前に鏡の前で三十分よ。" },
  { id: "mizu_life_04", cm: "mizu", topic: "life", at: "entry", line: "あたくし、朝は白湯を二杯。これで十年風邪知らずなのよ。" },
  { id: "mizu_life_05", cm: "mizu", topic: "life", at: "entry", line: "常連さんに孫が生まれたそうよ。祝いの品を選ばなくちゃ。" },
  { id: "mizu_life_06", cm: "mizu", topic: "life", at: "mid", line: "この扇、去年の夏に買ったの。今年もまだ働いてくれるわ。" },
  { id: "mizu_life_07", cm: "mizu", topic: "life", at: "entry", line: "日焼けは大敵よ。一日で三年ぶん老けるって言うでしょう。" },
  { id: "mizu_life_08", cm: "mizu", topic: "life", at: "mid", line: "隣の家の猫が毎朝六時に鳴くの。目覚ましは要らないわね。" },
  { id: "mizu_life_09", cm: "mizu", topic: "life", at: "entry", line: "あたくしね、数を数えていないと落ち着かない質なのよ。" },
  { id: "mizu_life_10", cm: "mizu", topic: "life", at: "mid", line: "指輪を外して洗い物をしたら、どこへ置いたか忘れたわ。" },
  { id: "mizu_pun_01", cm: "mizu", topic: "pun", at: "mid", line: "市場で酢を買ったら、すっと気が晴れたのよ。あはん。" },
  { id: "mizu_pun_02", cm: "mizu", topic: "pun", at: "mid", line: "霧が濃いわね。きりがないってこういうことかしら。" },
  { id: "mizu_pun_03", cm: "mizu", topic: "pun", at: "entry", line: "母が今日は辛い煮込みだと言っていたわ。それだけよ。" },
  { id: "mizu_pun_04", cm: "mizu", topic: "pun", at: "mid", line: "屋台の飴が高くて、あたくし飴然としてしまったわ。" },
  { id: "celestia_dragon_01", cm: "celestia", topic: "dragon", at: "entry", line: "翼を畳むと鱗の色が変わるんだね。……光のせいか。" },
  { id: "celestia_dragon_02", dragon: "rubel", cm: "celestia", topic: "dragon", at: "entry", line: "ルベルの赤、あんなに遠くてもわかるんだね。" },
  { id: "celestia_dragon_03", cm: "celestia", topic: "dragon", at: "mid", line: "眠ってる竜も、夢の中で走るのかな。" },
  { id: "celestia_dragon_04", dragon: "baran", cm: "celestia", topic: "dragon", at: "entry", line: "ねえ、バランの鱗、黒いところほど光ってない？" },
  { id: "celestia_dragon_05", cm: "celestia", topic: "dragon", at: "mid", line: "翼の先にまで癖が出るんだね。" },
  { id: "celestia_dragon_06", dragon: "akane", cm: "celestia", topic: "dragon", at: "entry", line: "アカネ。……ふふ、声に出すと明るい名前だね。" },
  { id: "celestia_dragon_07", dragon: "poro", cm: "celestia", topic: "dragon", at: "entry", line: "ポロの翼、広げたところを手帖に描くのは大変だね。" },
  { id: "celestia_dragon_08", dragon: "murasame", cm: "celestia", topic: "dragon", at: "mid", line: "雨の日に呼んでみたい名前だね。ムラサメ。" },
  { id: "celestia_dragon_09", cm: "celestia", topic: "dragon", at: "mid", line: "自分の竜を呼ぶ時、少し声が高くなるよね。" },
  { id: "celestia_dragon_10", dragon: "rosso", cm: "celestia", topic: "dragon", at: "mid", line: "ロッソの名前を呼ぶ時、ミミちゃんも声が大きくなるね。" },
  { id: "celestia_course_01", cm: "celestia", topic: "course", at: "entry", region: "グランドクロック地域", line: "ねえ、あの時計塔の下で待ち合わせてみない？" },
  { id: "celestia_course_02", cm: "celestia", topic: "course", at: "mid", region: "ルミナ地域", line: "ルミナの空、あなたなら何色の絵の具を使う？" },
  { id: "celestia_course_03", cm: "celestia", topic: "course", at: "entry", region: "リングロッソ地域", line: "リングロッソの赤って、目を閉じても少し残るよね。" },
  { id: "celestia_course_04", cm: "celestia", topic: "course", at: "entry", region: "カルデラ地域", line: "カルデラの縁をぐるっと歩いたら、一日かかるかな。" },
  { id: "celestia_course_05", cm: "celestia", topic: "course", at: "mid", region: "ミストレイク地域", line: "ミストレイク。湖の方から見ると、どんなふうかな。" },
  { id: "celestia_course_06", cm: "celestia", topic: "course", at: "mid", region: "ヴェント峡谷地域", line: "谷を渡る風、ここまで音が届くよ。" },
  { id: "celestia_course_07", cm: "celestia", topic: "course", at: "entry", region: "ノッテムーンライト地域", line: "ノッテムーンライト。……ふふ、歌みたいだね。" },
  { id: "celestia_course_08", cm: "celestia", topic: "course", at: "mid", region: "ラパン祭典地域", line: "ラパンの飾り、あそこにも。……ほんとにお祭りだね。" },
  { id: "celestia_course_09", cm: "celestia", topic: "course", at: "entry", line: "わたし、一度あの子たちの高さから客席を見たいな。" },
  { id: "celestia_course_10", cm: "celestia", topic: "course", at: "mid", line: "走路の端っこって、近くで見るとずいぶん広いね。" },
  { id: "celestia_island_01", cm: "celestia", topic: "island", at: "entry", line: "崑崙島って、船が近づくと山が空を隠すんだね。" },
  { id: "celestia_island_02", cm: "celestia", topic: "island", at: "entry", line: "霧港の提灯って、波が来ると水の中でほどけるんだね。" },
  { id: "celestia_island_03", cm: "celestia", topic: "island", at: "mid", line: "町で水をもらったの。あの冷たさ、気持ちよかったな。" },
  { id: "celestia_island_04", cm: "celestia", topic: "island", at: "entry", line: "ねえ、帰りは屋台のある坂を通ろうよ。遠回り？　知ってる。" },
  { id: "celestia_island_05", cm: "celestia", topic: "island", at: "mid", line: "市場の人、お釣りを渡すのがすごく速いんだよ。" },
  { id: "celestia_island_06", cm: "celestia", topic: "island", at: "entry", line: "海を見に行くなら、あなたはどこに行く？" },
  { id: "celestia_island_07", cm: "celestia", topic: "island", at: "mid", line: "今度は船を見送る側だね。……ちょっと嬉しいな。" },
  { id: "celestia_history_01", cm: "celestia", topic: "history", at: "entry", line: "ねえ、手帖の最初の一頁、今でも時々開く？" },
  { id: "celestia_history_02", cm: "celestia", topic: "history", at: "entry", line: "いちばん最初の応援って、どんな声だったんだろう。" },
  { id: "celestia_history_03", cm: "celestia", topic: "history", at: "entry", line: "一頭の名前を、親子で一緒に呼ぶんだね。" },
  { id: "celestia_history_04", cm: "celestia", topic: "history", at: "mid", line: "この席の傷、何回ここで応援したらつくのかな。" },
  { id: "celestia_history_05", cm: "celestia", topic: "history", at: "entry", line: "橋の上で立ち止まると、下からも足音がするの。" },
  { id: "celestia_history_06", cm: "celestia", topic: "history", at: "mid", line: "お祭りの前の日って、もうお祭りなんだね。" },
  { id: "celestia_history_07", cm: "celestia", topic: "history", at: "mid", line: "石に残るくらい、何度も同じ場所を通ったんだね。" },
  { id: "celestia_gourmet_01", cm: "celestia", topic: "gourmet", at: "entry", line: "浜焼き、わたしは端っこがいいな。塩が残ってるところ。" },
  { id: "celestia_gourmet_02", cm: "celestia", topic: "gourmet", at: "mid", line: "マンゴーが木に生ってるところ、あなたは見たことある？" },
  { id: "celestia_gourmet_03", cm: "celestia", topic: "gourmet", at: "entry", line: "ミミちゃん、お茶。……ふふ、ふたりとも忘れてた。" },
  { id: "celestia_gourmet_04", cm: "celestia", topic: "gourmet", at: "mid", line: "あ、あの包み。お昼の分、残してある？" },
  { id: "celestia_gourmet_05", cm: "celestia", topic: "gourmet", at: "entry", line: "島の蜜、お茶にひとさじだけ入れてみたいな。" },
  { id: "celestia_gourmet_06", cm: "celestia", topic: "gourmet", at: "mid", line: "……ところでさ。さっきから屋台のいい匂いがするんだけど、あれ何？" },
  { id: "celestia_gourmet_07", cm: "celestia", topic: "gourmet", at: "mid", line: "麺を食べる時、耳はどうするの？　……器用だね。" },
  { id: "celestia_life_01", cm: "celestia", topic: "life", at: "mid", line: "わたしの肩、使う？　まだ少し眠そうだよ。" },
  { id: "celestia_life_02", cm: "celestia", topic: "life", at: "entry", line: "夜の港、見に行こうよ。灯りが水に映るところ。" },
  { id: "celestia_life_03", cm: "celestia", topic: "life", at: "mid", line: "最後の頁を先に開いちゃうこと、ある？　……あなたも？" },
  { id: "celestia_life_04", cm: "celestia", topic: "life", at: "entry", line: "歩くの、速いね。……あ、屋台を見つけたんだ。" },
  { id: "celestia_life_05", cm: "celestia", topic: "life", at: "mid", line: "窓を開けるとね、袖がふくらむの。ほら。" },
  { id: "celestia_life_06", cm: "celestia", topic: "life", at: "entry", line: "わたし、もう少しここに座っていたいな。" },
  { id: "celestia_life_07", cm: "celestia", topic: "life", at: "entry", line: "旅先で顔なじみができるの、ちょっとうらやましいな。" },
  { id: "celestia_life_08", cm: "celestia", topic: "life", at: "mid", line: "お湯が沸く音って、いつ聞いてもいいよね。ふふ。" },
  { id: "celestia_life_09", cm: "celestia", topic: "life", at: "mid", line: "この三つ編み？　ほどくと、少し跡がつくんだよ。" },
  { id: "celestia_life_10", cm: "celestia", topic: "life", at: "entry", line: "あの子、こっちに手を振ってる。……わたしに？" },
  { id: "celestia_pun_01", cm: "celestia", topic: "pun", at: "mid", line: "竜に聞かれたよ。……ふふ、褒めててよかったね。" },
  { id: "celestia_pun_02", cm: "celestia", topic: "pun", at: "mid", line: "あの子、いい脚だね。……うん。屋台に走っていった子。" },
  { id: "celestia_pun_03", cm: "celestia", topic: "pun", at: "entry", line: "半分こしよう。……あれ、そっちの方が大きいんじゃない？" },
  { id: "celestia_pun_04", cm: "celestia", topic: "pun", at: "mid", line: "ミミちゃんの耳、実況より半歩早いね。" },
  { id: "unme_dragon_01", cm: "unme", topic: "dragon", at: "mid", line: "竜って寝相が悪いんですって。知らんけど！" },
  { id: "unme_dragon_02", cm: "unme", topic: "dragon", at: "entry", line: "バランは朝が弱いって、ウンメちゃん知ってましたよぉ。" },
  { id: "unme_dragon_03", cm: "unme", topic: "dragon", at: "entry", line: "竜の鱗、爪で弾くといい音がするんですよぉ。たぶん。" },
  { id: "unme_dragon_04", cm: "unme", topic: "dragon", at: "entry", line: "アカネって名前、朝焼けから来てるらしいですって。" },
  { id: "unme_dragon_05", cm: "unme", topic: "dragon", at: "mid", line: "竜は好きな匂いがあると鼻を鳴らすんですよぉ。ほら。" },
  { id: "unme_dragon_06", cm: "unme", topic: "dragon", at: "entry", line: "竜の子は、よく泣くんですって。ウンメちゃんも昔そうでしたぁ。" },
  { id: "unme_dragon_07", cm: "unme", topic: "dragon", at: "mid", line: "竜の翼、畳むとけっこう小さくなるんですよぉ。意外！" },
  { id: "unme_dragon_08", cm: "unme", topic: "dragon", at: "mid", line: "ムラサメの尻尾、九割が筋肉らしいですって。知らんけど！" },
  { id: "unme_dragon_09", cm: "unme", topic: "dragon", at: "mid", line: "竜って人の顔を三年は覚えてるらしいですよぉ。怖い！" },
  { id: "unme_dragon_10", cm: "unme", topic: "dragon", at: "entry", line: "ロッソは熱いところが好きって、前にも言いましたっけ。" },
  { id: "unme_course_01", cm: "unme", topic: "course", at: "mid", region: "グランドクロック地域", line: "この時計塔、たまに二分ずれるんですって。知らんけど！" },
  { id: "unme_course_02", cm: "unme", topic: "course", at: "entry", region: "ルミナ地域", line: "ルミナの空、写した絵はぜんぶ喜ばれるらしいですよぉ。" },
  { id: "unme_course_03", cm: "unme", topic: "course", at: "entry", region: "リングロッソ地域", line: "この赤黒い壁、塗り直すのに三日かかるんですって。" },
  { id: "unme_course_04", cm: "unme", topic: "course", at: "mid", region: "カルデラ地域", line: "ここ、卵を置いとくと勝手にゆで上がるんですよぉ。" },
  { id: "unme_course_05", cm: "unme", topic: "course", at: "mid", region: "ミストレイク地域", line: "霧が濃い日は、係の人も迷子になるらしいですって。" },
  { id: "unme_course_06", cm: "unme", topic: "course", at: "entry", region: "ヴェント峡谷地域", line: "ここの風、帽子を三つ持っていかれましたウンメちゃん。" },
  { id: "unme_course_07", cm: "unme", topic: "course", at: "mid", region: "ノッテムーンライト地域", line: "月夜の走路って、足元が青く見えるんですよぉ。素敵！" },
  { id: "unme_course_08", cm: "unme", topic: "course", at: "entry", region: "ラパン祭典地域", line: "祭りの金紙、あとで拾い集める係がいるんですって。" },
  { id: "unme_course_09", cm: "unme", topic: "course", at: "entry", line: "どの走路も、実は微妙に長さが違うらしいですよぉ。" },
  { id: "unme_course_10", cm: "unme", topic: "course", at: "mid", line: "石畳の掃除、朝の四時からやってるんですって。偉い！" },
  { id: "unme_island_01", cm: "unme", topic: "island", at: "entry", line: "港の食堂、二階の窓際がいちばん風が気持ちいいですよぉ。" },
  { id: "unme_island_02", cm: "unme", topic: "island", at: "mid", line: "この島の坂、上りより下りのほうが疲れるんですって。" },
  { id: "unme_island_03", cm: "unme", topic: "island", at: "mid", line: "町の時計、三つとも別の時間を指してるんですよぉ。" },
  { id: "unme_island_04", cm: "unme", topic: "island", at: "entry", line: "市場の呼び込み、朝はみんな声が高いんですって。ほんと。" },
  { id: "unme_island_05", cm: "unme", topic: "island", at: "mid", line: "島の南のほう、まだ行ったことないんですよぉウンメちゃん。" },
  { id: "unme_island_06", cm: "unme", topic: "island", at: "entry", line: "宿の主人が言うには、今年は風が早いらしいですって。" },
  { id: "unme_island_07", cm: "unme", topic: "island", at: "mid", line: "この島、猫より竜のほうが多いらしいですよぉ。知らんけど！" },
  { id: "unme_history_01", cm: "unme", topic: "history", at: "mid", line: "昔ここ、ぜんぶ湖だったらしいですって。知らんけど！" },
  { id: "unme_history_02", cm: "unme", topic: "history", at: "entry", line: "島の古老が言うには、走路は祈りから始まったとか。" },
  { id: "unme_history_03", cm: "unme", topic: "history", at: "entry", line: "百年前の走路、今より狭かったらしいですよぉ。窮屈！" },
  { id: "unme_history_04", cm: "unme", topic: "history", at: "mid", line: "昔の人も同じこと言ってたって、前にも言いましたっけ。" },
  { id: "unme_history_05", cm: "unme", topic: "history", at: "entry", line: "この島の祭り、三回くらい中止になったんですって。" },
  { id: "unme_history_06", cm: "unme", topic: "history", at: "entry", line: "大昔の噴火のとき、みんな船で逃げたらしいですよぉ。" },
  { id: "unme_history_07", cm: "unme", topic: "history", at: "mid", line: "古い石碑の字、誰も読めないんですって。ウンメちゃんも無理！" },
  { id: "unme_gourmet_01", cm: "unme", topic: "gourmet", at: "entry", line: "港の焼き魚、皮のところがいちばん美味しいんですよぉ。" },
  { id: "unme_gourmet_02", cm: "unme", topic: "gourmet", at: "mid", line: "母が今日はカレーだと言っていました。それだけですぅ。" },
  { id: "unme_gourmet_03", cm: "unme", topic: "gourmet", at: "mid", line: "島の蜜菓子、二個目からが本番なんですって。" },
  { id: "unme_gourmet_04", cm: "unme", topic: "gourmet", at: "mid", line: "屋台の汁物、猫舌のウンメちゃんには早すぎますぅ。" },
  { id: "unme_gourmet_05", cm: "unme", topic: "gourmet", at: "entry", line: "冷たい麺に熱い茶、この組み合わせ発明したのウンメちゃん。" },
  { id: "unme_gourmet_06", cm: "unme", topic: "gourmet", at: "entry", line: "祭りの飴、色が七つあるらしいですよぉ。全部同じ味！" },
  { id: "unme_gourmet_07", cm: "unme", topic: "gourmet", at: "mid", line: "朝ごはん抜いてきたんですけど、今それを後悔してますぅ。" },
  { id: "unme_life_01", cm: "unme", topic: "life", at: "mid", line: "昨日から右のまぶたがぴくぴくするんですよぉ。知らんけど！" },
  { id: "unme_life_02", cm: "unme", topic: "life", at: "entry", line: "この髪型、朝に十分かけてるんですって。ウンメちゃんがです。" },
  { id: "unme_life_03", cm: "unme", topic: "life", at: "mid", line: "履物の紐、今朝ほどけて三回結び直しましたぁ。" },
  { id: "unme_life_04", cm: "unme", topic: "life", at: "entry", line: "実はウンメちゃん、こう見えて肩こりがひどいんですよぉ。" },
  { id: "unme_life_05", cm: "unme", topic: "life", at: "entry", line: "昔の友に手紙を書こうと思って、三年経ちましたぁ。" },
  { id: "unme_life_06", cm: "unme", topic: "life", at: "mid", line: "昨夜よく眠れましてね、夢の内容は覚えてませんけど。" },
  { id: "unme_life_07", cm: "unme", topic: "life", at: "mid", line: "こういう日って前にもありましたよねぇ。ありました？" },
  { id: "unme_life_08", cm: "unme", topic: "life", at: "entry", line: "ウンメちゃん、寒いのが苦手でしてぇ。暑いのも苦手ですぅ。" },
  { id: "unme_life_09", cm: "unme", topic: "life", at: "entry", line: "母から連絡が来ましてね、元気かって、それだけですぅ。" },
  { id: "unme_life_10", cm: "unme", topic: "life", at: "mid", line: "今日の袖の丈、ちょっと短かったかもしれませんねぇ。" },
  { id: "unme_pun_01", cm: "unme", topic: "pun", at: "mid", line: "運が良い、つまりウンメが良い。……今の、聞きました？" },
  { id: "unme_pun_02", cm: "unme", topic: "pun", at: "mid", line: "竜と、たつ。……はい、次いきましょう。知らんけど！" },
  { id: "unme_pun_03", cm: "unme", topic: "pun", at: "mid", line: "はっ、はっ、……くしゅん。はい、以上ですぅ。" },
  { id: "unme_pun_04", cm: "unme", topic: "pun", at: "entry", line: "霧、きり、きりがない。……もうやめますぅ。" },

  // ═══════════════════════════════════════════════════════════════════════
  // ★topic: "tips"＝当てるための「本当の知識」（2026-08-02・実機プレイのユーザー要望
  //   「実況や解説に有用なヒントが無いとレースをスキップされる」）。
  //   冒頭の「レース展開の説明はしない」の**例外枠**としてユーザー指示で新設。
  //   ▼絶対規律：**ここに書いてよいのは race_engine.js で裏取りした事実だけ**。
  //     嘘のヒントは無いより悪い。各行に根拠のエンジン箇所を添える。追加時も同じ作法で。
  //   ▼状況条件（pace/dist/early/late）を持つ行は、その状況のレースでしか流れない
  //     ＝雑談は状況に接続していないと浮く（bcChatterFits）。
  // ═══════════════════════════════════════════════════════════════════════
  // 【時間帯は無関係】runRace は時刻・レース番号を一切読まない（第1〜第5は演出のみ）
  { id: "unme_tips_time", cm: "unme", topic: "tips", at: "entry",
    line: "女神まめちしき〜！　朝のレースも夜のレースも、竜の速さは変わりませーん！　時間で選ばなくてよし！" },
  // 【試走＝本番の状態】trialForms がそのまま runRace に渡る＝試走タブの体調・集中は当日の走りに直結
  { id: "unme_tips_trial", cm: "unme", topic: "tips", at: "entry",
    line: "試走、見ました？　あれ本番の調子そのまんまですからね！　見ないで買う人、女神ちょっと心配でーす！" },
  // 【運の幅】randomPower＝±5〜±9（気性が低いほど大きい）。実力差が大きければ覆らない
  { id: "unme_tips_luck", cm: "unme", topic: "tips", at: "mid",
    line: "運はがんばっても体ひとつぶん！　実力が離れてたら届きませーん。接戦のときだけ、わたしの出番でーす！" },
  // 【ハイペース】paceClassify＝逃げ×25+先行×12で加点 → PACE_STYLE_MOD で差し+10/追込+8・逃げ-8〜-14
  { id: "unme_tips_pace_hi", cm: "unme", topic: "tips", at: "entry", pace: ["high", "very_high"],
    line: "今日は前に行きたい子だらけ！　飛ばし合いの日は、後ろで待ってる子がおいしいんですよね〜。ふふ〜ん。" },
  // 【スローペース】PACE_STYLE_MOD.slow＝逃げ+12/先行+8・追込-8＝前がそのまま残りやすい
  { id: "sake_tips_pace_slow", cm: "sake", topic: "tips", at: "entry", pace: ["slow"],
    line: "逃げたがる竜が少ねえな。こういう日は前がそのまま残る。後ろからの一発は、期待しすぎるな。" },
  // 【長丁場】sectionStaminaCost×DISTANCE.mult＝距離が長いほど消耗が拡大。速さはスタミナを助けない
  { id: "sake_tips_long", cm: "sake", topic: "tips", at: "entry", dist: ["long", "marathon"],
    line: "長丁場だ。速さより息が保つかを見ろ。スタミナと気性、この二つだ。速いだけの竜は最後に止まる。" },
  // 【気性】randomPower のブレ縮小・positionPower の不利半減(nerve≥75)・崩れ時の減点緩和・スタミナ+0.2
  { id: "sake_tips_nerve", cm: "sake", topic: "tips", at: "mid",
    line: "気性の据わった竜はブレねえ。混みでも慌てず、荒れた日も崩れにくい。迷ったら気性を見ろ。" },
  // 【長い直線】relStatMap: long_final_straight→speed（終盤の効率が速さで決まる）
  { id: "sake_tips_straight", cm: "sake", topic: "tips", at: "entry", late: "long_final_straight",
    line: "ゴール前は長い直線だ。終いは結局、素の速さがモノを言う。" },
  // 【ハイペースの相場観】ミズ版（第4話以降の解説者用に同じ事実を別の声で）
  { id: "mizu_tips_pace_hi", cm: "mizu", topic: "tips", at: "mid", pace: ["high", "very_high"],
    // ★「先頭」という語を使わない（雑談の作法＝展開の説明は実況の仕事。tools/audit_broadcast.js が見ている語）。意味は同じ。
    line: "前へ行きたがる竜が多い日はね、前の子ほど値が上がりすぎるの。安く拾うなら、後ろで脚をためてる子よ。" },
  // 【運の幅】ミズ版
  { id: "mizu_tips_luck", cm: "mizu", topic: "tips", at: "mid",
    line: "運の振れは誰にもある。でも実力差が大きければ運は誤差。互角のときだけ、運が主役になるのよ。" },
  // 【大旋回ゴール】relStatMap: final_grand_turn→turn
  { id: "makura_tips_turn", cm: "makura", topic: "tips", at: "entry", late: "final_grand_turn",
    line: "最後に大きな旋回が待つコースです。旋回の得意な子、要チェックですよ。" },
  // 【追い風直線】relStatMap: tailwind_straight→wing
  { id: "makura_tips_wing", cm: "makura", topic: "tips", at: "entry", late: "tailwind_straight",
    line: "ゴール前は追い風の直線。翼の強い子がぐんと伸びる形です。" },
  // 【火山ゴール】relStatMap: volcanic_finish→fire
  { id: "sumika_tips_fire", cm: "sumika", topic: "tips", at: "entry", late: "volcanic_finish",
    line: "火山の際を駆け抜けるゴールでございます。火に強い子が最後まで涼しい顔をいたしますね。" },
  // 【霧の発走】relStatMap: mist_start→nerve
  { id: "sumika_tips_mist", cm: "sumika", topic: "tips", at: "entry", early: "mist_start",
    line: "霧の中の発走でございます。気性の落ち着いた子は、見えなくても慌てません。" },
];

// ── 直近に出したものを覚えておく台帳 ────────────────────────
// state.player.bcChat = { q: [id, id, ...] }（新しいものが後ろ）
// ★壊れていても落とさない。読めなければ「何も出していない」に倒す。
//   繰り返しが増えることはあっても、レースが止まらない方が良い。
function bcChatterLedger() {
  try {
    const p = (typeof state !== "undefined" && state && state.player) ? state.player : null;
    if (!p) return { n: 0, used: {}, save: null };
    let L = p.bcChat;
    if (!L || typeof L !== "object" || typeof L.n !== "number" ||
        !L.used || typeof L.used !== "object") {
      L = { n: 0, used: {} };
      p.bcChat = L;
    }
    return { n: L.n, used: L.used, save: L };
  } catch (e) { return { n: 0, used: {}, save: null }; }
}

// 掲載後、次に担当する解説者が一度だけ絵地図の話をする。台本の雑談枠を使う。
function bcRondoEntry(who,page){
  if(!page?.published||!page.wake?.finished||![0,1,2].includes(page.cover))return null;
  const used=bcChatterLedger().used;
  const id="rondo_entry_"+who;
  if(used[id]!=null)return null;
  const reply={
    celestia:[
      page.wake.shoal>1?"ミミちゃん、絵地図の魚、"+page.wake.shoal+"匹。指で追えたよ。":"あの子、絵地図の金の魚のところ、上手に曲がるね。",
      "ミミちゃん、ほら。あの子の指が、絵地図の橋を跳んだよ。",
      "絵地図を開いてる子がいるよ。……今日はどっちがポロかな。"
    ][page.cover],
    sake:"ミミ。お前の絵地図、子供が指で走った道だけ擦り切れてるぞ。",
    makura:"ミミちゃんの絵地図、うちでもやった！　紙舟の方も速いじゃん！",
    sumika:"ミミ様の絵地図、折り目を伸ばして、大切に持っていらっしゃいましたよ。",
    mizu:"あの絵地図でひと勝負、ですって。ふふ、あたくしを誘うなんて。",
    unme:"絵地図の上で指の競走でーす！　女神、もう一回やりたいです！"
  }[who];
  return reply?{id,cm:who,topic:"life",at:"entry",line:reply}:null;
}

// 条件（region / weather / dragon / pace / dist / early / late）がこのレースに合うか
function bcChatterFits(rec, sit) {
  if (!rec) return false;
  if (rec.region && (!sit || String(sit.region || "").indexOf(rec.region) < 0)) return false;
  if (rec.weather && (!sit || String(sit.weather || "").indexOf(rec.weather) < 0)) return false;
  if (rec.dragon && (!sit || !(sit.dragons || []).some(d => d === rec.dragon))) return false;
  // ★攻略ヒント用の状況絞り（2026-08-02）。配列＝いずれか一致。語彙は race_engine.js のまま
  //   （pace: slow/standard/high/very_high・dist: short/mid/long/marathon・early/late: 区間キー）。
  //   ヒントは「その状況のレースでだけ」流す＝雑談は状況に接続していないと浮くため。
  const _in = (want, has) => Array.isArray(want) ? want.indexOf(has) >= 0 : want === has;
  if (rec.pace  && (!sit || !_in(rec.pace,  sit.pace)))  return false;
  if (rec.dist  && (!sit || !_in(rec.dist,  sit.dist)))  return false;
  if (rec.early && (!sit || !_in(rec.early, sit.early))) return false;
  if (rec.late  && (!sit || !_in(rec.late,  sit.late)))  return false;
  return true;
}

// 1本選ぶ。出せるものが無ければ null（そのレースは雑談なしで通る）。
// ★直近に出したものを除く。全部除かれてしまったら、いちばん古いものから戻す
//   （枯れても黙らない。プールが小さいうちも破綻しない作り）。
// ★「まだ一度も出していないもの」を最優先し、次に「最後に出したのが
//   いちばん古いもの」を選ぶ。これで持ち球を一巡してから繰り返しに入る。
//
//   以前は直近N本を除いた上で配列の先頭から取っていた。除外の窓から
//   外れた行がまた先頭に戻ってくるため、配列の頭にある竜の話ばかりが
//   回り続け、その先の地域・島・食・世間話に一度も到達しなかった
//   （330本用意して実際に出たのは48種、しかも全部が竜の話だった）。
function bcChatterPick(cmKey, at, sit) {
  try {
    if (!cmKey || !BC_CHATTER.length) return null;
    const L = bcChatterLedger();
    // ★tipsの出し方（2026-08-02・ユーザー決裁「ヒントは一回聞ければ十分。頻度を上げると
    //   耳障り。実況解説の面白さが第一」）。3つの規則：
    //   ①1レースに tips は最大1本（entry で出したら mid では出さない＝講義にしない）
    //   ②未使用の tips は他より先に出す＝各ヒントは早いうちに一度だけ届く
    //   ③一度聞いた tips はほぼ再登場しない（+100000 で実質最後尾。雑談の面白さを主役に戻す）
    if (at === "entry") _bcTipsServedThisRace = false;   // entry は台本1本につき1回＝レースの区切り
    if(at==="entry"&&sit?.article){
      const note=bcRondoEntry(cmKey,sit.article);
      if(note)return note;
    }
    const pool = BC_CHATTER.filter(r =>
      r.cm === cmKey && r.at === at && bcChatterFits(r, sit) &&
      !(_bcTipsServedThisRace && r.topic === "tips"));
    if (!pool.length) return null;
    const at_ = r => {
      if (L.used[r.id] == null) return r.topic === "tips" ? -2 : -1;   // ②未使用tips最優先
      return r.topic === "tips" ? L.used[r.id] + 100000 : L.used[r.id]; // ③既読tipsは実質最後尾
    };
    let best = pool[0];
    for (let i = 1; i < pool.length; i++) if (at_(pool[i]) < at_(best)) best = pool[i];
    if (best && best.topic === "tips") _bcTipsServedThisRace = true;   // ①このレースはもう出さない
    return best;
  } catch (e) { return null; }
}

function bcChatterMark(id) {
  if (!id) return;
  try {
    const L = bcChatterLedger();
    if (!L.save) return;
    L.save.n = (L.save.n || 0) + 1;
    L.save.used[id] = L.save.n;
  } catch (e) { /* 記録に失敗しても進行は止めない */ }
}
