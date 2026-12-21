// =========================================================================
// island_play_meguri.js — 島あそび「巡り合わせ帳」（表示専用メタ・レースの数値/コインに一切触れない）
// =========================================================================
// その日・その時間・その天気にしか見られない景色。スポット × 時間帯（IslandPlay.now().k）× 天気（weather）。
//   ・着いた時に条件が合えば、大写しが閉じてから短い場面（地の文＋ミミ＋一緒にいる人）。初めては帳に記録。
//   ・2回目以降は短い一言だけ（同じ日に同じ景色は一度きり）。
//   ・スポット詳細には「✨ 今日はなにかありそう…」の札だけ（何が起きるかは書かない）。
//   ・返りは記録（日付・誰と）だけ。新しい通貨・点数は作らない（docs/GAME_DESIGN_NUMBERS.md）。
// 天気は日替わり（_kmIslandNow の7種）・時間帯は実時計（朝/昼/夕暮れ/宵/夜/未明）。
// =========================================================================
(function () {
  "use strict";
  if (typeof IslandPlay === "undefined") return;

  const ID = "meguri";

  // ── 出来事の台帳 ──────────────────────────────────────
  //   k: 時間帯の配列（null＝いつでも）／w: 天気の配列（null＝どの天気でも）／mood: 一緒にいる人の汎用の一言の色
  //   n: 地の文（2〜3行）／m: [ミミの反応, 表情]／c: 同行者ごとの一言（無い人は汎用へ）／a: 2回目以降の一言
  const EV = [
    { id: "dora_kage", spot: "ushiome_dora", k: ["朝"], w: ["霧ふかし"], mood: "fushigi",
      title: "霧の主の影、湾口を渡る", hint: "霧の深い朝、湾の入口で",
      n: ["湾口の霧が、いつもより重く、低く垂れこめている。", "その白が、ふいに盛りあがって、山ほどもある大きな顔のかたちになった。顔は湾口を、音もなく横切っていく。", "舟の上の人たちは櫂を止め、影が通りすぎるまで誰も口をひらかない。"],
      m: ["い、いまの……霧が、顔になってましたよね……？", "panic"],
      c: { celestia: "ドーラが湾を渡るのを見た日はね、舟がひとつも迷わないんだって。……いい日だよ。", sake: "頭を下げとけ。島の古株だ。", sumika: "わたくしも、影を見たのは二度目でございます。ミミ様は運がよろしゅうございます。" },
      a: "霧の奥の影……今日も、湾を見回ってるのかな。" },
    { id: "mistra_mon", spot: "mistra", k: ["朝"], w: ["晴れときどき霧"], mood: "hanayaka",
      title: "霧の門がひらく朝", hint: "ときどき霧の朝、島の玄関口の湾で",
      n: ["湾をおおっていた霧が、まんなかから左右へ割れはじめた。", "割れ目の奥から、帆を下ろした船が一艘、また一艘と、列になって港へ入ってくる。", "朝日がその列を照らし、港の鐘がいっせいに鳴りだした。"],
      m: ["霧が、門みたいにひらきました……！", "happy"],
      c: { sake: "霧の門がひらく朝は、港じゅうが走る。邪魔にならんとこにいろ。", mizu: "この一刻で、今日の市場の値段が決まるのよ。あはん、忙しくなるわ。", celestia: "鐘の音って、遠くで聞くほうがきれいなんだよね。ここ、ちょうどいい距離。" },
      a: "今朝も霧の門がひらきました。港の鐘、好きです。" },
    { id: "kirimina_akari", spot: "kirimina", k: ["宵"], w: ["霧ふかし"], mood: "shizuka",
      title: "霧ににじむ灯りの川", hint: "霧の深い宵、提灯の港で",
      n: ["港に霧が降りて、提灯の輪郭がほどけていく。", "ひとつひとつの灯りがにじんで溶けあい、岸に沿って、橙色の川が流れているように見える。", "屋台の呼び声だけが、霧の向こうから、くぐもって届く。"],
      m: ["灯りが、ぜんぶつながって……川みたいです……", "smile"],
      c: { sake: "霧の夜は、灯りを頼りに歩け。海に落ちるなよ。", makura: "これ、カメラだと全部ボケるんだけど、そのボケがいいんだよ……。", mizu: "霧の夜は屋台が早じまいしないの。帰れない人が多いから。……商売よね。" },
      a: "霧の港の、灯りの川。今夜も、ぼんやり光ってます。" },
    { id: "market_sakasa", spot: "market", k: ["宵", "夜"], w: ["通り雨のち晴れ"], mood: "hanayaka",
      title: "水たまりの、逆さの夜市", hint: "通り雨のあとの夜、湯気の立つ市場で",
      n: ["通り雨が上がったばかりの市場。石畳にはまだ水が残っている。", "屋台の灯りと湯気が足もとの水たまりに映って、市場がもう一つ、逆さに開いているみたいだ。", "雨宿りしていた人たちが一度に出てきて、どの屋台にも列ができた。"],
      m: ["足もとにも市場があります！　逆さの市場っ！", "happy"],
      c: { mizu: "雨上がりはみんな体が冷えてるの。温かいものから売れていくわ。……見てなさい。", sumika: "ミミ様、足もとが滑ります。逆さの市場に見とれて、転ばれませんように。", makura: "水たまり越しに撮るの、ちょっとしたプロの技ね。あたしに任せて。" },
      a: "雨上がりの市場、今夜も足もとに灯りが映ってます。" },
    { id: "ohzuba_hata", spot: "ohzuba", k: ["昼"], w: ["海風つよし"], mood: "hanayaka",
      title: "百の旗が鳴る通り", hint: "海風のつよい昼、レース場へ続く大通りで",
      n: ["港から吹きこんだ強い海風が、大通りをまっすぐ駆けぬけた。", "軒ごとに下がった推し竜の旗が、端から順にいっせいにはためき、太鼓のような音を立てる。", "道ゆく人が足を止め、自分の推しの旗を探して見上げた。"],
      m: ["旗の音が、波みたいに通りを走っていきました！", "happy"],
      c: { makura: "旗がいっせいに鳴る日は、推しが調子いいってジンクスあるんだよ。根拠ゼロだけど！", sake: "風が強い日の走路は荒れる。旗はそれを先に教えてる。", mizu: "旗の売れ行きは、こういう日に伸びるのよ。風は最高の宣伝係ね。" },
      a: "今日も旗がいっせいに鳴りました。どの旗も、元気です。" },
    { id: "hotel_midori", spot: "hotel", k: ["夕暮れ"], w: ["快晴"], mood: "fushigi",
      title: "沈む日の、緑のひと粒", hint: "雲ひとつない夕方、湾を望むホテル通りで",
      n: ["雲ひとつない空。夕日が、湾の水平線へまっすぐ沈んでいく。", "最後のひとかけらが海に隠れる、その一瞬、光が緑色に変わった。", "デッキにいた人たちから、小さなどよめきが上がった。"],
      m: ["いま、緑でした！　お日さま、緑になりましたよね！？", "panic"],
      c: { celestia: "見えた？　あれ見られた人は、しばらく勘がよくなるって言うんだよ。……信じてないけどね。", sumika: "ホテルの方々も、これを見るためにデッキへ出てこられるのです。", mizu: "あの一瞬のために一泊する人がいるのよ。値段のわりに、いちばん短い景色ね。" },
      a: "今日も、最後の一瞬に緑が光りました。" },
    { id: "lounge_kohaku", spot: "lounge", k: ["宵"], w: ["薄曇り"], mood: "shizuka",
      title: "琥珀色の空", hint: "薄曇りの宵、湾を見下ろす屋上で",
      n: ["薄い雲が、空に低くふたをしている。", "その雲の底に港町の灯りが映りこんで、空いちめんが琥珀色に光りはじめた。", "グラスの中の氷まで、同じ色に染まって見える。"],
      m: ["空が、飲みものの色になってます……", "smile"],
      c: { mizu: "晴れた夜より、こういう夜のほうがお酒が進むのよ。……あたくしは見てるだけ。", celestia: "星が見えない夜も、悪くないでしょ。街が空に映るんだから。", makura: "このフィルター、名前つけたい。『琥珀ナイト』とかどう？" },
      a: "雲が街の灯りを映して、今夜も琥珀色の空です。" },
    { id: "kissaten_amaoto", spot: "kissaten", k: ["昼"], w: ["通り雨のち晴れ"], mood: "shizuka",
      title: "雨粒の窓とクリームソーダ", hint: "通り雨の昼、海の見える古い喫茶で",
      n: ["窓ガラスに、ぱらぱらと雨粒が当たりはじめた。店の中が、しんと静かになる。", "やがて雨脚が細くなり、窓の雨粒のひとつひとつに、晴れはじめた海が小さく映りこむ。", "マスターが黙って、クリームソーダの氷をひとつ足してくれた。"],
      m: ["雨粒の中に、海が……ひとつずつ入ってます。", "smile"],
      c: { mizu: "雨の日だけ、ここは満席になるの。みんな雨宿りの言い訳を探してるのよ。", sumika: "通り雨は、すぐに止みます。ミミ様、ゆっくり召し上がってください。", makura: "窓の雨粒にピント合わせて、奥の海をボカす。……はい、勝ち。" },
      a: "通り雨の窓、今日も雨粒に海が映ってました。" },
    { id: "cafe_sakasa", spot: "cafe", k: ["朝"], w: ["快晴"], mood: "shizuka",
      title: "逆さ火山の湾", hint: "よく晴れた朝、湾辺のテラスで",
      n: ["風がやみ、ターコイズの湾が、鏡みたいに凪いだ。", "水面に尖ったアレドラウ山がそのまま逆さに映り、峰の先がテラスの足もとまで届いている。", "カップを置く音さえ、湾に響いてしまいそうだ。"],
      m: ["山が、足もとまで来てます……！　さわれそう……", "happy"],
      c: { celestia: "風のない朝だけなんだ、これ。来ようと思って来られるものじゃないよ。", mizu: "この景色を背に一杯、なんて看板を出せば倍は取れるわね。……出さないところが粋なのよ。", sumika: "朝のテラスは静かでございますね。わたくしも、ひと息つかせていただきます。" },
      a: "今朝も湾が凪いで、逆さの山が映ってました。" },
    { id: "tenmondai", spot: "left_wing", k: ["夜"], w: ["快晴"], mood: "fushigi",
      title: "天文台の屋根がひらく夜", hint: "よく晴れた夜、大学のある街で",
      n: ["椰子並木の向こう、丘の上の丸い屋根が、ゆっくりと二つに割れはじめた。", "隙間から長い筒がのぞき、星のほうへ、音もなく首をもたげる。", "研究街の窓の灯りが、ひとつ、またひとつ消えていく。星を見るために。"],
      m: ["屋根がひらきました……！　星を、のぞきにいくんですね……", "happy"],
      c: { celestia: "よく晴れた夜だけ、ああやって街ごと灯りを落とすんだって。星に遠慮してるみたいで、好きなんだ。", sumika: "研究街では、晴れた夜は灯りを控える決まりがございます。", mizu: "星の動きからも数字を読む人たちなのよ。……少しだけ、親近感があるわ。" },
      a: "今夜も、丘の上の屋根がひらいてました。" },
    { id: "donryu_tanakae", spot: "donryu", k: ["未明"], w: null, mood: "hanayaka",
      title: "夜明け前の棚替え", hint: "夜明け前、眠らない安売りの店で",
      n: ["島がいちばん静かな刻。それでもこの店だけは、灯りが消えない。", "通路のまんなかで、竜人の店員たちが棚の品をぜんぶ下ろし、ものすごい手際で並べ替えている。", "夜が明けるころには、昨日とまるで違う店になっているらしい。"],
      m: ["あっという間に……棚が、別の店になってます……！", "panic"],
      c: { mizu: "毎朝並びを変えるのよ。迷った客は、余計なものまで買うから。……よくできてるわ。", makura: "この時間のドン竜、ガチで別世界。客ほぼいないのに音楽だけ元気なの。", sake: "……こんな時間に起きてるな。寝ろ。" },
      a: "夜明け前の棚替え、今日も手が速すぎて見えません。" },
    { id: "bistro_moji", spot: "backbistro", k: ["夜"], w: ["通り雨のち晴れ"], mood: "fushigi",
      title: "濡れた石畳の魔法文字", hint: "通り雨のあとの夜、看板のない路地で",
      n: ["通り雨のあと、路地の石畳がしっとりと黒く濡れている。", "灯りひとつの扉の横、小さな魔法文字が、水たまりに映ってゆらりと浮かびあがった。", "読めない文字なのに、なぜか『どうぞ』と言っている気がした。"],
      m: ["文字が……水の中から、こっちを見てます……", "smile"],
      c: { mizu: "雨の夜だけ扉が見つかる、って常連は言うのよ。……本当かどうかは、あたくしも知らないわ。", celestia: "読めないのに意味がわかる文字って、あるよね。……いい店の証拠。", sake: "腹が減ってるなら入れ。塩パスタだ。" },
      a: "雨上がりの路地、今夜も魔法文字が水に映ってました。" },
    { id: "wagashi_usugumori", spot: "wagashi", k: ["昼"], w: ["薄曇り"], mood: "hanayaka",
      title: "上生菓子『薄曇り』", hint: "薄曇りの昼、和菓子のガラスケースの前で",
      n: ["ガラスケースのいちばん端に、今朝はなかった小さな札が立っている。", "灰色と白のぼかしに、ほんのり光を透かした上生菓子。名前は『薄曇り』。", "店の人いわく、空がこの色の日にしか作らないのだという。"],
      m: ["空の色のお菓子……食べるの、もったいないです……", "smile"],
      c: { mizu: "その日の空でしか作らない、なんて。売り方としては満点ね。", sumika: "わたくし、これを見たのは初めてでございます。ミミ様、二ついただきましょうか。", makura: "空と並べて撮ったら完全一致！　これは映える！" },
      a: "薄曇りの日、今日もケースの端に『薄曇り』が並んでました。" },
    { id: "patisserie_akane", spot: "patisserie", k: ["昼"], w: ["夕焼け雲"], mood: "hanayaka",
      title: "夕焼け雲の日のタルト", hint: "夕焼け雲の日の昼、宝石みたいなケーキの店で",
      n: ["まだ昼なのに、ガラスケースの中央だけ、夕方の色をしている。", "茜色のジュレを重ねた小さなタルト。札には『夕焼け雲の日だけ』とある。", "職人が窓の外の空を確かめるように一度見上げてから、最後の一枚を並べた。"],
      m: ["夕方を……先に食べちゃうみたいです……！", "happy"],
      c: { mizu: "空を見て品書きを変えるのね。……あたくし、明日の空に賭けたくなるわ。", makura: "これ、夕方に空と並べて撮るのが正解！　取っとこ！", sumika: "夕焼け雲の日は、昼のうちに売り切れると伺っております。運がよろしゅうございます。" },
      a: "夕焼け雲の日、今日も茜のタルトが並んでました。" },
    { id: "furununo_akane", spot: "furununo", k: ["夜"], w: ["夕焼け雲"], mood: "fushigi",
      title: "夜市にだけ出る茜の布", hint: "夕焼け雲の日の夜、古布の並ぶ夜市の奥で",
      n: ["夜市のいちばん奥、狐の店主が、ふだんは仕舞ってある箱をひとつ開けた。", "中から出てきたのは、夕焼けをそのまま染めこんだような茜色の祭祀布。", "灯りの下で、布はゆっくりと、夕方の雲の色を思い出すみたいに光った。"],
      m: ["布の中に……夕方が、しまってあります……", "smile"],
      c: { mizu: "空が茜の日にしか出さない布よ。値札は……つけてないのね。ずるい店主。", makura: "この光り方、撮ったら絶対ブレる。……ブレてもいいから撮りたい。", celestia: "空の色を布に移すって、すごいことするよね。この島の人たち。" },
      a: "夕焼け雲の日の夜市、今夜も茜の布が出ていました。" },

    // ルミナ瀑布
    { id: "lumina_maruniji", spot: "lumina", k: ["昼"], w: ["快晴"], mood: "hanayaka",
      title: "しぶきの、まるい虹", hint: "よく晴れた昼、谷の大きな滝で",
      n: ["真上から射す日の光が、滝のしぶきを白く照らした。", "飛沫の中に、ぐるりと円い虹が浮かぶ。端の切れていない、まんまるの虹だ。", "しぶきを浴びながら、谷じゅうの人が、その輪の中をのぞきこんでいる。"],
      m: ["虹が、まるいです……！　ちゃんと一周してますっ！", "happy"],
      c: { celestia: "まるい虹って、見てる人を真ん中にして出るんだよ。いまのは、ここに立ってる人だけの虹。", sake: "濡れるぞ。……まあ、今日は濡れていい。", makura: "この輪っかの中に入って撮ると、フレームいらずなの！" },
      a: "今日も、しぶきの中にまるい虹が出てました。" },
    { id: "ryujin_iki", spot: "ryujin_falls", k: null, w: ["霧ふかし"], mood: "fushigi",
      title: "竜頭の滝の、白い息", hint: "霧の深い日、竜の顔をした岩のところで",
      n: ["谷じゅうに霧がこもり、竜の横顔の大岩が、白の中にぼうっと浮かんでいる。", "口から落ちる滝が霧を巻きこみ、ゆっくり、ゆっくり、大きな白い息を吐きだした。", "息は谷を這って、こちらの足もとまで届き、ひやりと消えていった。"],
      m: ["い、いま……息、しましたよね……？", "panic"],
      c: { celestia: "霧の日は、あの岩が起きてるように見えるの。……ほんとに起きてたりしてね。", sake: "山がそういう形にしたのか、誰かが彫ったのか。どっちでもいい。拝んでおけ。", sumika: "霧の日は足もとの石が青く濡れております。ミミ様、手すりにおつかまりください。" },
      a: "霧の日の竜頭の滝。今日も、白い息を吐いてました。" },
    { id: "lodge_unkai", spot: "lodge", k: ["朝"], w: ["晴れときどき霧"], mood: "shizuka",
      title: "雲の上の山小屋", hint: "ときどき霧の朝、谷を見下ろす山小屋で",
      n: ["山小屋の戸を開けると、谷が消えていた。", "滝も、密林も、白い霧の海の下。小屋のテラスだけが、雲の上に浮かぶ島のように朝日を浴びている。", "霧の海の向こうに、尖った峰の先だけが、黒く突きでていた。"],
      m: ["雲の……上にいます……！　わたしたち、浮いてますっ！", "happy"],
      c: { mizu: "こういう朝は、きのこのリゾットがよく出るの。冷えた体に、あの香りは反則よ。", celestia: "雲の上で朝ごはん。……贅沢ってこういうことだと思うな。", sumika: "霧が晴れるまで、下りの道はお待ちください。ここで温まってまいりましょう。" },
      a: "今朝も谷が霧の海。山小屋だけ、雲の上でした。" },
    { id: "tanada_niji", spot: "tanada", k: ["朝", "昼"], w: ["通り雨のち晴れ"], mood: "hanayaka",
      title: "田に降りた虹", hint: "通り雨が上がった日の朝か昼、段々の田で",
      n: ["さっきまでの通り雨が、山の向こうへ抜けていった。", "雲の切れ間から光が射し、段々の田の水面いっぱいに、虹がそのまま映りこむ。", "上の田から下の田へ、虹の色が一枚ずつ、階段のように降りていく。"],
      m: ["虹が、田んぼを階段みたいに降りてきます……！", "happy"],
      c: { celestia: "空の虹と田の虹、どっちが本物だと思う？……どっちもか。", sumika: "田の神様の祠に、雨上がりのお礼をしていく方が多いのです。ミミ様もご一緒に。", sake: "雨のあとの田は、土の匂いが立つ。竜も鼻を上げる。" },
      a: "雨上がりの田に、また虹が降りてました。" },

    // 聖龍レース場
    { id: "racecourse_kiri", spot: "racecourse", k: ["夕暮れ"], w: ["晴れときどき霧"], mood: "fushigi",
      title: "霧に残る歓声", hint: "ときどき霧の日の夕方、火山を背にした観戦席で",
      n: ["最後の竜が走路を出ると、山のほうから霧が降りてきて、観戦席をすっぽり包んだ。", "人の姿は白に溶けて見えないのに、どこかで誰かが手を叩き、笑い、名前を呼ぶ声だけが聞こえる。", "観戦席の石段に、昼の歓声がまだ残っているみたいだ。"],
      m: ["見えないのに……声だけ、ずっとあります……", "smile"],
      c: { makura: "これ、毎回ちょっと泣きそうになるんだよね。今日の歓声が、霧の中でアンコールしてる感じ。", sake: "観戦席は音をためる。霧が出ると、それが逃げん。", celestia: "勝った人も負けた人も、霧の中だと同じ顔に見えるよ。……いいでしょ。" },
      a: "霧の観戦席、今日も歓声だけが残ってました。" },
    { id: "mist_mahiru", spot: "rg_mist", k: ["昼"], w: ["霧ふかし"], mood: "fushigi",
      title: "真昼の三十歩", hint: "霧の深い日の昼、湖のほとりの走路で",
      n: ["真昼だというのに、湖畔の走路は濃い霧の底に沈んでいる。", "三十歩先も見えない白の中を、縄を引く整備の人の掛け声と、重い足音だけが、ゆっくり通りすぎていった。", "一瞬だけ霧が薄れ、大きな竜の輪郭が湖を背にして浮かび、また消えた。"],
      m: ["いま、竜の形だけ……見えました……", "panic"],
      c: { sake: "ここを走る竜は、目じゃなく耳で走る。足音をよく聞いておけ。", makura: "映らないのに撮りたくなる、謎の走路……。", celestia: "見えないのに、近くにいるってわかる。そういう感じ、嫌いじゃないな。" },
      a: "真昼の霧の走路、今日も足音だけ通りすぎました。" },
    { id: "vento_boushi", spot: "rg_vento", k: null, w: ["海風つよし"], mood: "hanayaka",
      title: "谷をゆく帽子", hint: "海風のつよい日、風の通る峡谷の走路で",
      n: ["峡谷に、ごうっと強い風が流れこんだ。", "観客席から飛ばされた麦わら帽子が、谷の上へ、下へ、右の壁から左の壁へと、何度も行ったり来たりする。", "最後に風がふっと止み、帽子は持ち主の頭の上に、すとんと戻ってきた。"],
      m: ["帰ってきました！　帽子、ちゃんと持ち主のところに！", "happy"],
      c: { makura: "ヴェントで帽子が戻ってくるとか、ほぼ奇跡！　今日アタリ！", sake: "上と下から風が来る谷だ。帽子でもわかる。竜はもっと苦労する。", celestia: "飛ばされたものが戻ってくるのって、ちょっと泣けるよね。" },
      a: "峡谷で、今日も帽子が谷を往復してました。" },
    { id: "notte_tsuki", spot: "rg_notte", k: ["夜"], w: ["薄曇り"], mood: "fushigi",
      title: "雲間の白線", hint: "薄曇りの夜、灯りを落とした走路で",
      n: ["薄い雲に月が隠れ、走路はほとんど闇に沈んでいる。", "そのとき雲が一筋だけ割れ、月の光が細い帯になって走路に落ちた。", "白線がそこだけ青く浮かびあがり、雲が閉じると、また静かに消えていった。"],
      m: ["月が……走路に線を引いていきました……", "smile"],
      c: { makura: "ノッテの白線、晴れの日より曇りの日のほうが映えるの。知ってる人だけ知ってる。", celestia: "明るくしすぎない決まり、わかる気がする。こういうのが見られなくなるもんね。", sake: "竜は月の光で走る。人の灯りは、邪魔なだけだ。" },
      a: "雲のすきまの月が、今夜も白線をなぞってました。" },
    { id: "rosso_akane", spot: "rg_rosso", k: ["夕暮れ"], w: ["夕焼け雲"], mood: "hanayaka",
      title: "すり鉢が茜に燃える", hint: "夕焼け雲の夕方、すり鉢の闘技走路で",
      n: ["夕焼け雲の光が、すり鉢の底まで差しこんだ。", "赤と黒の石壁がさらに赤く燃え、観客席の人の顔も、柵に残る爪跡も、ひとつの色に溶ける。", "誰かが手を叩いた音が丸く返ってきて、すり鉢じゅうが、それにつられて拍手で満ちた。"],
      m: ["拍手が、ぐるぐる回ってます……！　胸までひびきますっ！", "happy"],
      c: { makura: "ロッソ×夕焼け雲は、ファンの間で『茜の日』って呼ばれてるの。見られたらラッキー！", sake: "この色の日は、竜も気が立つ。柵から離れるな。", celestia: "音が返ってくる場所って、自分の声が誰かの声みたいに聞こえて面白いよね。" },
      a: "夕焼けのすり鉢、今日も拍手が丸く回ってました。" },
    { id: "ennichi_akane", spot: "ennichi", k: ["宵"], w: ["夕焼け雲"], mood: "hanayaka",
      title: "茜の雲へのぼる提灯", hint: "夕焼け雲の日の宵、浴衣の行き交う広場で",
      n: ["日が沈んでも、高い雲にはまだ茜色が残っている。", "広場の祭り提灯が、ひとつ、ふたつと宙へ浮かび、その茜の雲のほうへのぼっていく。", "浴衣の子どもたちが手を伸ばし、届かない灯りに歓声を上げた。"],
      m: ["提灯が、雲までのぼっていきます……！", "happy"],
      c: { makura: "雲が赤い日だけ、提灯を高く上げるんだって。空と色を合わせるの。センスよすぎ。", mizu: "提灯が高い夜は、屋台の売り上げも高いのよ。あはん、わかりやすい町ね。", sumika: "ミミ様、浴衣のお貸し出しもございます。次は、ぜひ。" },
      a: "今夜も提灯が、茜の雲へのぼっていきました。" },
    { id: "chaya_kemuri", spot: "amazake_chaya", k: ["朝"], w: ["薄曇り"], mood: "shizuka",
      title: "まっすぐの煙", hint: "薄曇りの朝、番傘の茶屋で",
      n: ["風ひとつない、薄曇りの朝。", "だんごを焼く炭火の煙が、一本の糸のように、まっすぐ空へ立ちのぼっていく。", "軒の絵馬も鳴らず、甘酒の湯気だけがゆらゆら揺れている。"],
      m: ["煙が、ぴんとまっすぐ……息、止めちゃいます……", "smile"],
      c: { makura: "煙がまっすぐの日はいいことあるって、この店のおばあちゃんが言ってた。", sake: "風がない。今日の走路は素直だ。", sumika: "静かな朝でございますね。甘酒を二ついただいてまいります。" },
      a: "今朝も、茶屋の煙がまっすぐ立ってました。" },

    // 竜舎林・ダコン湖
    { id: "mizunomi_mure", spot: "ryu_mizunomi", k: ["朝"], w: ["海風つよし"], mood: "fushigi",
      title: "風を避けてくる竜たち", hint: "海風のつよい朝、森の湧き水で",
      n: ["外は強い海風が吹き荒れているのに、森の奥の湧き水だけは、しんと静まりかえっている。", "風を避けてきたのか、野の竜が何頭も、首をそろえて淵に下ろしている。", "いちばん小さな一頭が、水面に映った自分に驚いて、ぴょんと跳ねた。"],
      m: ["ちっちゃい子……！　自分にびっくりしてます……", "happy"],
      c: { celestia: "向こう岸で待つのが決まりだよ。……でも、目は合わせてもいいんだって。", sake: "風の日は、森が竜の宿になる。声を落とせ。", sumika: "供えの鉢の水を、新しくしてまいりましょう。ミミ様、そっと。" },
      a: "風の朝、今日も野の竜たちが水を飲みに来てました。" },
    { id: "yakuso_kago", spot: "yakuso_sato", k: ["夕暮れ"], w: ["薄曇り"], mood: "hanayaka",
      title: "薬草の籠の、小さな竜", hint: "薄曇りの夕方、薬草を干す森の里で",
      n: ["雲が厚くなってきて、里の人たちが干していた薬草を、急いで籠に取りこみはじめた。", "最後の笊を下ろそうとしたとき、薬草の山がもぞりと動く。", "中から、板の端で眠っていたはずの小さな竜が、葉っぱを頭にのせて顔を出した。"],
      m: ["竜さん、薬草のお布団で寝てました……！", "happy"],
      c: { mizu: "あの葉っぱ、竜の脚に効くのよ。……あの子、いちばん上等な籠で寝てたわね。", sumika: "竜の子は、香りのよいところで眠るのが好きなのだそうです。", celestia: "怒られないんだね。……この里、やさしいな。" },
      a: "薄曇りの夕方、今日も薬草の籠から小さな竜が出てきました。" },
    { id: "dakon_hoshi", spot: "dakon", k: ["未明"], w: null, mood: "fushigi",
      title: "湖に落ちる星", hint: "夜明け前、霧の湖の外縁で",
      n: ["夜明け前の湖は、まだ霧をまとう前の、黒い鏡だった。", "雲のすきまの星までが湖面に落ちて、上と下、どちらが空なのかわからなくなる。", "湖の向こうへは近づけない。ただ、外縁から、その鏡を眺めるだけ。"],
      m: ["星の中に、立ってるみたいです……", "smile"],
      c: { celestia: "見えるところまで、でいいんだよ。この湖は、それくらいがちょうどいいの。", sake: "ここから先は踏み込むな。見るだけだ。", sumika: "まもなく霧が上がってまいります。今だけの景色でございますね。" },
      a: "夜明け前の湖、今日も星を映してました。" },

    // ウロコトロ温泉郷
    { id: "ashiyu_toro", spot: "ashiyu_dori", k: ["宵"], w: null, mood: "shizuka",
      title: "湯の灯籠流し", hint: "宵のころ、湯の流れる小路で",
      n: ["日が落ちると、小路の上手から、小さな灯籠がひとつ、湯にのって流れてきた。", "ひとつ、またひとつ。縁台で足を浸す人たちの、すねのあいだを灯りがすりぬけていく。", "湯の流れの先、湖の灯りのほうへ、灯籠の列はゆっくり遠ざかっていった。"],
      m: ["足のあいだを、灯りが通っていきました……あったかい……", "smile"],
      c: { sumika: "その日いちばん嬉しかったことを、灯籠にひとつ乗せて流すのだそうです。ミミ様は何を？", mizu: "灯籠は隣の宿の売り物よ。……でも、これは高くないわね。", celestia: "知らない人と同じ灯りを見送るの、なんかいいよね。" },
      a: "今夜も灯籠が流れてきました。……ひとつ、目で追いかけちゃいます。" },
    { id: "mushi_asayake", spot: "jigoku_mushi", k: ["朝"], w: ["夕焼け雲"], mood: "hanayaka",
      title: "茜色の湯気", hint: "夕焼け雲の日の朝、せいろの湯気が立つところで",
      n: ["夕焼け雲の日は、朝の雲も同じ色に焼ける。", "噴気孔からのぼる白い蒸気が、朝焼けを受けて、茜色の柱になって空へ伸びていく。", "せいろの蓋を開けた瞬間、湯気の色ごと、卵と芋の匂いがふわっと広がった。"],
      m: ["湯気が、ピンク色です……！　おいしそうな色っ！", "happy"],
      c: { mizu: "朝焼けの日は、蒸し卵がよく売れるのよ。色で縁起を担ぐ人が多いの。", sumika: "熱うございます。ミミ様、蒸気の向きにお気をつけて。", makura: "茜色の湯気って何！？　朝からこれは強すぎ！" },
      a: "朝焼けの日の蒸し場、今朝も湯気が茜色でした。" },
    { id: "uroko_kumo", spot: "uroko", k: ["夜"], w: ["霧ふかし"], mood: "shizuka",
      title: "雲に浮かぶ温泉郷", hint: "霧の深い夜、湖畔の温泉郷で",
      n: ["湖から上がった霧が、湯けむりとまざりあって、温泉街をすっぽり包んだ。", "宿の灯りも、湯船の灯りも、白の中でぼんやりにじみ、街ぜんぶが雲の中に浮かんでいるように見える。", "どこかで、ちゃぷん、と湯の音がした。"],
      m: ["雲の中のお風呂……夢みたいです……", "smile"],
      c: { sumika: "霧の夜は、お湯がいつもより柔らかく感じられます。ミミ様、ごゆっくり。", mizu: "湯けむりと霧の境目が、あたくしにも見えないわ。どこまでがお湯なのかしら。", celestia: "こういう夜は、急いで帰らなくていいって思えるね。" },
      a: "霧の夜の温泉郷、今夜も雲の中に浮かんでました。" },
    { id: "hoshizora_amanogawa", spot: "hoshizora", k: ["夜"], w: ["快晴"], mood: "shizuka",
      title: "湯にかかる星の川", hint: "よく晴れた夜、崖のふちの外湯で",
      n: ["雲ひとつない夜。行灯を落とした湯船に、空がそのまま降りてきた。", "湯面を横切って、白い星の川が流れている。手ですくえば、星がこぼれそうだ。", "東の夜の海との境目で、空の星と湯の星が、ひとつにつながった。"],
      m: ["お湯に、星の川が流れてます……すくっちゃだめですか……？", "smile"],
      c: { celestia: "灯りを落としてるのは、これのためなんだって。贅沢な暗さだよね。", sumika: "湯面を揺らさぬよう、そっとお入りくださいませ。", makura: "これはカメラじゃ無理。目に焼きつけるしかないやつ。" },
      a: "晴れた夜の外湯、今夜も湯に星の川が流れてました。" },

    // キビシス崖線
    { id: "kibishis_wa", spot: "kibishis", k: ["昼"], w: ["晴れときどき霧"], mood: "fushigi",
      title: "霧に映る光の輪", hint: "ときどき霧の日の昼、海へ落ちる崖で",
      n: ["崖の下に、海から上がった霧が白い床のように広がっている。", "背中から日が射したとき、その霧の上に、自分の影がくっきり映った。", "影のまわりを、虹色の光の輪がぐるりと囲んでいる。手をふると、影も輪の中で手をふった。"],
      m: ["霧の中に、わたしがいます……！　光の輪っかの中に！", "panic"],
      c: { celestia: "昔の人は、これを見て神様が来たって思ったんだって。……自分の影なのにね。", sake: "崖の際に寄りすぎるな。影に見とれて足を滑らせたやつがいる。", makura: "自分の影に後光！　これはアイコンにするしかない！" },
      a: "崖の霧に、今日もわたしの影と光の輪が映りました。" },
    { id: "yagura_akane", spot: "kazami_yagura", k: ["夕暮れ"], w: ["夕焼け雲"], mood: "hanayaka",
      title: "茜の吹き流し", hint: "夕焼け雲の夕方、崖の上の赤い櫓で",
      n: ["西の峰に夕日がかかり、空いっぱいの雲が茜に焼けた。", "真上へなびく吹き流しが、雲と同じ色に染まって、空へ立ちのぼる炎のように見える。", "櫓の赤と、布の赤と、雲の赤。崖の上が、ひとつの色になった。"],
      m: ["吹き流しが……燃えてるみたいですっ！", "happy"],
      c: { celestia: "この色、写真だと絶対こうならないんだ。だから、覚えて帰るしかないの。", makura: "うわー、色いじらなくてこれ!?　島ずるい！", sake: "夕焼け雲の翌朝は、東風が強い。……今夜は早く寝ろ。" },
      a: "吹き流し、今日も茜色。何回見ても、息が止まります。" },
    { id: "tsubasa_tobitatsu", spot: "tsubasa_dana", k: ["朝", "昼", "夕暮れ"], w: ["海風つよし"], mood: "hanayaka",
      title: "翼の竜、いっせいに発つ", hint: "海風のつよい日の明るいうち、崖の中腹の岩棚で",
      n: ["崖の下から、ひときわ強い海風がどっと吹き上げた。", "岩棚で羽を休めていた翼の竜たちが、合図もなく、いっせいに翼をひらく。", "次の瞬間、岩棚は空っぽになり、空いっぱいに影が散った。"],
      m: ["わあっ……！　いまの風、みんな待ってたんですね！", "happy"],
      c: { sake: "風の読める竜は、いい風を一度も逃さん。見習え。", makura: "連写！連写！……あー全部ブレてる。でも最高！", celestia: "待ってた風が来たら、迷わず乗る。……ああいうの、かっこいいよね。" },
      a: "今日も、風が来た瞬間にみんな飛んでいきました！" },
    { id: "hoshimi_seirei", spot: "hoshimi", k: ["未明"], w: null, mood: "fushigi",
      title: "精霊光の降りる刻", hint: "夜明け前、星を見る崖の上で",
      n: ["夜明け前の展望台。空気が、いちばん冷たく澄む刻。", "崖の下から、精霊の光がひとつ、またひとつと浮かびあがり、デッキの手すりのすぐそばまで降りてきた。", "空の高いところで、何かがそっとこちらを覗いているような気がした。"],
      m: ["光の子たち、こんなに近くまで……", "smile"],
      c: { celestia: "この時間に来る人、ほとんどいないんだ。だから、近くまで来てくれるのかもね。", sake: "……騒ぐな。こいつらは、静かな者のところにしか来ん。", sumika: "冷えてまいりました。ミミ様、肩掛けをどうぞ。" },
      a: "夜明け前の展望台、今日も光の子たちが降りてきました。" },

    // 南岸ビーチ
    { id: "sena_toumei", spot: "sena", k: ["昼"], w: ["快晴"], mood: "hanayaka",
      title: "透ける海と竜の子", hint: "よく晴れた昼、白砂の浜で",
      n: ["真上からの日差しで、ラグーンの水が、底の砂の模様まで透けて見える。", "その浅瀬を、小さな影がいくつも、すいすいと横切っていく。", "竜の子たちだ。水面から顔を出しては、また透明な水の中へもぐっていった。"],
      m: ["竜の子たち、泳いでます！　海が透けて、ぜんぶ見えますっ！", "happy"],
      c: { makura: "この透明度、加工疑われるやつ！　でも素だから！", celestia: "足、つけてみなよ。竜の子、寄ってくるかもよ。", sumika: "日差しが強うございます。ミミ様、日除けを。……竜の子らには、無用のようですが。" },
      a: "晴れた浜で、今日も竜の子が透ける海を泳いでました。" },
    { id: "shiranami_sakasa", spot: "shiranami", k: ["朝"], w: ["薄曇り"], mood: "shizuka",
      title: "潮だまりの逆さ鳥居", hint: "薄曇りの朝、白い砂に鳥居の立つ浜で",
      n: ["やわらかな薄曇りの光が、浜を影のない白で満たしている。", "引いた潮が残した黒い岩の潮だまりに、朱の鳥居が、逆さにくっきり映りこんだ。", "波の音だけが遠くで続き、鳥居は二つになって、沖を向いて立っている。"],
      m: ["鳥居が、二つ……下のほうへも、くぐれそうです……", "smile"],
      c: { sumika: "この鳥居は、沖から帰る舟の目印でございます。島の方々は、ここで一礼してゆかれます。", celestia: "影がない朝だから、映りこみがはっきりするんだ。曇りの日の得だね。", sake: "鳥居の向こうは海だ。くぐるのは舟だけでいい。" },
      a: "薄曇りの朝、今日も潮だまりに逆さの鳥居が映ってました。" },
    { id: "bangara_shiobuki", spot: "bangara", k: ["夕暮れ"], w: ["海風つよし"], mood: "hanayaka",
      title: "金色の潮吹き", hint: "海風のつよい夕方、黒い溶岩の海岸で",
      n: ["強い海風に押された大波が、黒い溶岩の岩棚に、どんとぶつかった。", "岩の割れ目から、しぶきが空高く噴きあがり、沈みかけの夕日を浴びて金色に光る。", "一拍おいて、遊歩道まで、ざあっと細かい雨が降ってきた。"],
      m: ["金色の噴水……っ、わ、つめたいっ！", "happy"],
      c: { sake: "岩の割れ目が潮を吹く。風の強い日だけだ。", celestia: "濡れるのも込みで、この景色なんだよ。……ほら、もう一発来る。", makura: "金色のしぶき、スローで撮ったらすごい映像になるよこれ！" },
      a: "風の夕方、今日も溶岩の岩から金色のしぶきが上がりました。" },
    { id: "tsukikage_hashira", spot: "tsukikage", k: ["夜"], w: ["晴れときどき霧"], mood: "fushigi",
      title: "形を持った月の柱", hint: "ときどき霧の夜、溶岩の洞で",
      n: ["洞の中に、外から薄い霧が流れこんでいる。", "天井の穴から落ちる月の光が、霧に当たって、はっきりと形のある白い柱になった。", "柱の足もとで、青い石がひとつずつ灯るように光りだす。"],
      m: ["月の光に……さわれそうです……", "smile"],
      c: { celestia: "ふだんは光が見えるだけなの。霧の夜だけ、柱が立つんだよ。", sake: "潮が満ちる前に出るぞ。見とれすぎるな。", makura: "これ、撮っても誰も信じないやつだ。……いいよ、あたしたちだけの秘密で。" },
      a: "霧の夜の洞、今夜も月の柱が立ってました。" },
    { id: "mango_akane", spot: "mango", k: ["夕暮れ"], w: ["夕焼け雲"], mood: "hanayaka",
      title: "どれが実か、わからない", hint: "夕焼け雲の夕方、火山土の果樹園で",
      n: ["夕焼け雲の赤が、果樹園いちめんに降りそそいだ。", "葉も、幹も、収穫籠も、そこにいる人の顔まで赤く染まって、どれがファイヤマンゴーの実なのか、わからなくなる。", "収穫の人たちが笑いながら、手探りで実をもいでいた。"],
      m: ["ぜんぶ赤くて……どれがマンゴーさんですか……っ！", "happy"],
      c: { mizu: "この時間にもいだ実は、少し高く売れるのよ。『夕焼けもぎ』って札をつけてね。あはん。", makura: "全部赤っ！　逆に統一感すごい！", sumika: "収穫のお手伝いをされますか？　ミミ様、籠はこちらに。" },
      a: "夕焼けの果樹園、今日もどれが実か見分けがつきません。" },
    { id: "tsubo_oto", spot: "tsubo_roji", k: null, w: ["通り雨のち晴れ"], mood: "fushigi",
      title: "壺が歌う通り", hint: "通り雨のあと、赤土の通りで",
      n: ["通り雨が、赤土の壁をいっそう濃い色に染めて去っていった。", "軒から落ちるしずくが、口の開いた大壺に、ぽん、ぽぉん、と落ちる。", "壺の大きさごとに音の高さが違い、通りじゅうが、ひとつの楽器になったみたいだ。"],
      m: ["壺が、歌ってます……！　ぽん、ぽぉんって！", "happy"],
      c: { mizu: "壺の音で中の減り具合がわかるのよ。店の人は、この音を聞いて仕込みを決めるの。", celestia: "雨上がりにだけ鳴る通り。……ちょっとずるいくらい、いいね。", sumika: "赤土は濡れると滑りやすうございます。ミミ様、石畳の上を。" },
      a: "雨上がり、今日も壺の通りが歌ってました。" },

    // ホシウオ村
    { id: "hoshiuo_kane", spot: "hoshiuo", k: ["朝"], w: ["霧ふかし"], mood: "shizuka",
      title: "霧の中の鐘の声", hint: "霧の深い朝、入江の漁村で",
      n: ["入江は深い霧の中。舟の姿は、ひとつも見えない。", "霧の向こうから、からん、と小さな鐘の音。少しして、別の方角から、からん、と応える音。", "鐘を鳴らしあいながら、漁の舟がひとつずつ、霧の中から帰ってきた。"],
      m: ["鐘で、おしゃべりしながら帰ってきました……！", "smile"],
      c: { sake: "霧の日は、鐘がたがいの居場所だ。島の舟は、こうして帰ってくる。", mizu: "霧の日の競りは静かなの。みんな鐘の音を聞いてるから。", sumika: "舟がぜんぶ戻ると、浜の方々がほっと息をつかれます。わたくしたちも、ご一緒に。" },
      a: "霧の朝の入江、今日も鐘の音で舟が帰ってきました。" },
    { id: "suijo_iro", spot: "suijo_ichi", k: ["朝"], w: ["快晴"], mood: "hanayaka",
      title: "水路に落ちる色の影", hint: "よく晴れた朝、入江の舟の市で",
      n: ["朝凪の入江に、色とりどりの日除けを張った舟がぎっしり並んでいる。", "朝日が布を透かし、青い水路の底に、赤や黄色や緑の影がゆらゆらと落ちた。", "舟から舟へ、量り売りの声が、色の上を跳ねていく。"],
      m: ["水の中まで、市場の色でいっぱいです……！", "happy"],
      c: { mizu: "晴れの朝は売れ行きが早いの。風が出る前に、さっさと見て回るわよ。", sake: "朝凪のうちだけだ。風が出たら、みんな帰る。", makura: "真上から撮ったら、水路がパレットみたい！" },
      a: "晴れた朝の水上市、今日も水路に色の影が揺れてました。" },
    { id: "quay_isaribi", spot: "quaybar", k: ["宵"], w: ["快晴"], mood: "shizuka",
      title: "沖に灯る、漁火の町", hint: "よく晴れた宵、船着き場のバルで",
      n: ["日が落ちきると、沖に小さな灯りが、ひとつ、またひとつと灯りはじめた。", "夜の漁に出た舟の漁火だ。水平線に沿って点々と並び、海の上にもう一つ町があるみたいに見える。", "バルの常連たちは、樽の上のグラスを持ちあげ、沖の灯りに向けて小さく掲げた。"],
      m: ["海の上に、町が……！　みんな、乾杯してます……", "smile"],
      c: { mizu: "あの灯りのひとつひとつが、明日の朝の値段になるの。……乾杯したくもなるわ。", sake: "沖の連中への挨拶だ。お前も掲げておけ。", celestia: "知らない人にグラスを向けるの、悪くない習慣だよね。" },
      a: "晴れた宵、今夜も沖に漁火の町が灯ってました。" },
    { id: "ryoshi_uta", spot: "ryoshimeshi", k: ["昼"], w: ["海風つよし"], mood: "hanayaka",
      title: "舟を出さない日の歌", hint: "海風のつよい昼、漁師町の食堂で",
      n: ["海風が強すぎて、今日は舟が出せない。", "かわりに食堂の前で、獣人の漁師たちが網を繕いながら大鍋を囲み、低い声で歌いはじめた。", "繕う手の速さが、歌の拍子にぴったりそろっている。"],
      m: ["歌いながらだと……手が、勝手に動くんですね……！", "happy"],
      c: { sake: "時化の日の歌だ。網の結び目を数える歌でもある。", mizu: "舟が出ない日のほうが、まかないは豪華なのよ。暇だから。……あはん。", sumika: "ミミ様、手拍子なら、お邪魔にはならないかと。" },
      a: "風の日の漁師町、今日も網を繕う歌が聞こえました。" }
  ];

  // 同行者の汎用の一言（出来事に専用の一言が無い人へ）。mood ＝ shizuka（静かな景色）/ hanayaka（にぎやか）/ fushigi（めったにない・不思議）
  const GEN = {
    sake: { shizuka: "……声を出すな。こういうのは、黙って見るもんだ。", hanayaka: "島の機嫌がいい日だ。覚えておけ。", fushigi: "長く島にいるが、こいつは滅多に見ん。運がいいな。" },
    mizu: { shizuka: "値段のつかないものって、こういう顔をしてるのよね。", hanayaka: "あはん、いい日に当たったわね。こういう日は、人の財布もゆるむのよ。", fushigi: "……あたくしの帳簿には載らない景色ね。悔しいけど、いいわ。" },
    sumika: { shizuka: "ミミ様、ここで少し足を止めましょう。急ぐ用はございません。", hanayaka: "ミミ様、良い日にお連れできました。わたくしも嬉しゅうございます。", fushigi: "わたくしも、これを見たのは数えるほどでございます。" },
    makura: { shizuka: "……これは撮らないで、目で覚えとく。そういうやつ。", hanayaka: "待って待って、これ今日いちばんの画じゃん！", fushigi: "え、ちょっと鳥肌。なにこれ、ほんとにあるんだ……。" },
    celestia: { shizuka: "こういうの見るとさ、急いでたのがばかみたいに思えるね。", hanayaka: "当たりの日だね。……こういう当たりは、何回あってもいいよ。", fushigi: "狙って見られるものじゃないんだよね。だから、今日のは本物。" },
    poro: { shizuka: "ポロがミミの足もとにすわりこんで、同じほうをじっと見ている。", hanayaka: "ポロがしっぽをぶんぶん振って、ミミのまわりをくるくる回った。", fushigi: "ポロが耳をぴんと立てて、くるる、と小さく喉を鳴らした。" }
  };
  const NAME = { sake: "サケ", mizu: "ミズ", sumika: "スミカ", makura: "マクラ", celestia: "セレスティア", poro: "ポロ" };
  // 記号は gi() の線アイコン（天気・時間帯は ui_konron_map.js の kmWxGi / kmSlotGi にそろえる）
  const G = n => (typeof gi === "function" && n) ? gi(n) : "";
  const WX = w => (typeof kmWxGi === "function" && kmWxGi(w)) || WX_IC[w] || "";
  const SL = (k, ic) => (typeof kmSlotGi === "function" && kmSlotGi(k)) || ic || "";
  const areaG = a => (typeof kmAreaGi === "function") ? kmAreaGi(a) : (a ? (a.ic || "") : "");
  const WX_IC = { "快晴": "☀️", "晴れときどき霧": "🌤️", "霧ふかし": "🌫️", "通り雨のち晴れ": "🌦️", "薄曇り": "☁️", "夕焼け雲": "🌇", "海風つよし": "🌬️" };

  // ── 小道具 ──────────────────────────────────────────
  const D = () => { const d = IslandPlay.data(ID); if (!d.seen || typeof d.seen !== "object") d.seen = {}; return d; };
  const spotOf = ev => (typeof KONRON_SPOTS !== "undefined" && KONRON_SPOTS[ev.spot]) || null;
  const imgOf = ev => { const s = spotOf(ev); return (s && (s.photo || s.gourmet)) || ""; };
  const isOpen = id => { try { return !!IslandPlay.open(id); } catch (e) { return false; } };
  const now = () => { try { return IslandPlay.now() || { k: "", weather: "" }; } catch (e) { return { k: "", weather: "" }; } };
  const match = (ev, n) => (!ev.k || ev.k.indexOf(n.k) >= 0) && (!ev.w || ev.w.indexOf(n.weather) >= 0);
  const met = c => {
    try {
      if (!c) return false;
      if (c === "poro") return typeof poroFound === "function" && !!poroFound();
      return typeof advisorMet === "function" && !!advisorMet(c);
    } catch (e) { return false; }
  };
  const fmtDay = k => { const s = String(k || ""); return s.length === 8 ? s.slice(0, 4) + "." + s.slice(4, 6) + "." + s.slice(6) : ""; };
  const withTx = c => (c && NAME[c]) ? NAME[c] + "と" : "ひとりで";
  const seenCount = () => { const d = D(); return EV.filter(ev => d.seen[ev.id]).length; };
  // いまの空で起きうる、まだ見ていない出来事（行ける場所だけ）
  const todayChances = () => { const n = now(), d = D(); return EV.filter(ev => !d.seen[ev.id] && match(ev, n) && isOpen(ev.spot)); };
  function areaOf(spotId) {
    try {
      if (typeof _kmAreaOf === "function") return _kmAreaOf(spotId);
      return (KONRON_AREAS || []).find(a => a.spots.indexOf(spotId) >= 0) || null;
    } catch (e) { return null; }
  }
  function afterReveal(fn, delay) {
    // arrive は大写しが開く直前に呼ばれる → 一拍おいてから「閉じたら」を待つ
    setTimeout(() => {
      try { if (typeof kmAfterTalk === "function") kmAfterTalk(fn, delay); else if (typeof kmAfterReveal === "function") kmAfterReveal(fn, delay); else setTimeout(fn, delay); } catch (e) {}
    }, 0);
  }

  // ── 空の演出（天気・時間帯を写真の上に重ねる）──────────────────
  const RM = () => { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
  const LANTERN_EV = { kirimina_akari: 1, ashiyu_toro: 1, ennichi_akane: 1, quay_isaribi: 1, market_sakasa: 1 };
  const RAINBOW_EV = { lumina_maruniji: 1, tanada_niji: 1, kibishis_wa: 1 };
  const STAR_EV = { dakon_hoshi: 1, hoshizora_amanogawa: 1, hoshimi_seirei: 1, tenmondai: 1 };
  // 演出の部品を選ぶ（k=時間帯, w=天気, id=出来事）
  function fxKinds(k, w, id) {
    const f = [];
    const dark = k === "宵" || k === "夜" || k === "未明";
    f.push("tint-" + ({ "朝": "asa", "昼": "hiru", "夕暮れ": "yugure", "宵": "yoi", "夜": "yoru", "未明": "mimei" }[k] || "hiru"));
    if (w === "霧ふかし") f.push("fog", "fog2");
    else if (w === "晴れときどき霧") f.push("fog");
    if (w === "通り雨のち晴れ") f.push("rain", dark ? "puddle" : "rainbow");
    if (w === "夕焼け雲") f.push("akane");
    if (w === "海風つよし") f.push("wind");
    if (w === "快晴") f.push(dark ? "stars" : "sun");
    if (w === "薄曇り") f.push("cloud");
    if (LANTERN_EV[id] || (k === "宵" && w !== "海風つよし")) f.push("lantern");
    if (RAINBOW_EV[id] && f.indexOf("rainbow") < 0) f.push("rainbow");
    if ((STAR_EV[id] || (dark && w === "快晴")) && f.indexOf("stars") < 0) f.push("stars");
    return f;
  }
  function fxHtml(k, w, id) {
    const kinds = fxKinds(k, w, id), has = x => kinds.indexOf(x) >= 0;
    let h = kinds.filter(x => x.indexOf("tint-") === 0).map(x => `<i class="ipmeguri-fx-${x}"></i>`).join("");
    if (has("akane")) h += `<i class="ipmeguri-fx-akane"></i>`;
    if (has("sun")) h += `<i class="ipmeguri-fx-sun"></i>`;
    if (has("cloud")) h += `<i class="ipmeguri-fx-cloud"></i>`;
    if (has("fog")) h += `<i class="ipmeguri-fx-fog"></i>`;
    if (has("fog2")) h += `<i class="ipmeguri-fx-fog ipmeguri-fx-fog--b"></i>`;
    if (has("rain")) h += `<i class="ipmeguri-fx-rain"></i><i class="ipmeguri-fx-rain ipmeguri-fx-rain--b"></i>`;
    if (has("rainbow")) h += `<svg class="ipmeguri-fx-rainbow" viewBox="0 0 200 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${["#ff6a6a", "#ffb15a", "#ffe86a", "#7be08a", "#6ac8ff", "#9a86ff"].map((c, i) => `<path d="M${14 + i * 5} 100 A${86 - i * 5} ${86 - i * 5} 0 0 1 ${186 - i * 5} 100" stroke="${c}" stroke-width="5" fill="none"/>`).join("")}</svg>`;
    if (has("puddle")) h += `<i class="ipmeguri-fx-puddle"></i>`;
    if (has("wind")) {
      for (let i = 0; i < 10; i++) h += `<i class="ipmeguri-fx-wind" style="top:${8 + i * 9 + (i * 7) % 5}%;animation-delay:${(i * .29).toFixed(2)}s;--l:${110 + (i * 53) % 140}px"></i>`;
      for (let i = 0; i < 6; i++) h += `<i class="ipmeguri-fx-leaf" style="top:${30 + (i * 13) % 55}%;animation-delay:${(i * .4).toFixed(2)}s;background:${["#e8d48a", "#ff8fb6", "#9fd98a"][i % 3]}"></i>`;
    }
    if (has("stars")) for (let i = 0; i < 22; i++) h += `<i class="ipmeguri-fx-star" style="left:${(i * 37 + 11) % 97}%;top:${(i * 23 + 5) % 52}%;animation-delay:${((i * .29) % 2.4).toFixed(2)}s"></i>`;
    if (has("lantern")) for (let i = 0; i < 14; i++) h += `<i class="ipmeguri-fx-lamp" style="left:${(i * 41 + 7) % 94}%;--s:${(4 + (i * 3) % 6)}px;animation-delay:${((i * .47) % 4).toFixed(2)}s;animation-duration:${(5 + (i * 7) % 4).toFixed(1)}s"></i>`;
    if (has("sun") || has("rainbow")) for (let i = 0; i < 8; i++) h += `<i class="ipmeguri-fx-glint" style="left:${(i * 29 + 9) % 92}%;top:${55 + (i * 17) % 38}%;animation-delay:${(i * .35).toFixed(2)}s"></i>`;
    return `<div class="ipmeguri-fx${RM() ? " is-still" : ""}" aria-hidden="true">${h}</div>`;
  }
  // 出来事の前の「空の幕」。写真に天気と時間帯の演出をかけ、数秒後に文へ。タップで飛ばせる。
  function playIntro(ev, n) {
    return new Promise(res => {
      try {
        const s = spotOf(ev) || {}, a = areaOf(ev.spot), img = imgOf(ev), reduce = RM();
        const ov = document.createElement("div");
        ov.className = "ipmeguri-intro";
        ov.innerHTML = `<div class="ipmeguri-intro-ph" style="background-image:url('${img}')"></div>${fxHtml(n.k, n.weather, ev.id)}
          <div class="ipmeguri-intro-cap"><small>${a ? areaG(a) + " " + a.name : ""}</small><b>${s.name || ""}</b><span>${SL(n.k, n.ic)} ${n.k || ""}　${WX(n.weather)} ${n.weather || ""}</span></div>
          <div class="ipmeguri-intro-title">${G("sparkles")} ${ev.title}</div>
          <div class="ipmeguri-intro-skip">タップで進む</div>`;
        document.body.appendChild(ov);
        let done = false;
        const fin = () => { if (done) return; done = true; ov.classList.add("out"); setTimeout(() => { ov.remove(); res(); }, reduce ? 0 : 450); };
        ov.addEventListener("click", fin);
        setTimeout(fin, reduce ? 1600 : 4200);
      } catch (e) { res(); }
    });
  }

  // ── 場面 ──────────────────────────────────────────────
  function playScene(ev, comp) {
    try {
      const bg = imgOf(ev);
      const lines = ev.n.map((t, i) => (i === 0 && bg) ? { s: "narrator", t: t, bg: bg } : { s: "narrator", t: t });
      lines.push({ s: "mimi", t: ev.m[0], e: ev.m[1] || "smile" });
      if (comp && met(comp)) {
        const t = (comp !== "poro" && ev.c && ev.c[comp]) || (GEN[comp] && GEN[comp][ev.mood || "shizuka"]);
        if (t) lines.push({ s: comp === "poro" ? "narrator" : comp, t: t });
      }
      const done = () => IslandPlay.toast(G("book") + " 巡り合わせ帳に記しました ——「" + ev.title + "」");
      playIntro(ev, now()).then(() => {
        try {
          if (typeof Dialogue !== "undefined" && Dialogue && Dialogue.play) {
            const p = Dialogue.play(lines);
            if (p && p.then) p.then(done, () => {}); else done();
          } else {
            IslandPlay.toast(G("sparkles") + " " + ev.title);
            setTimeout(done, 1600);
          }
        } catch (e) {}
      });
    } catch (e) {}
  }

  // ── 部品の CSS ─────────────────────────────────────────
  IslandPlay.style(ID, `
.ipmeguri-chip { display: flex; align-items: center; gap: 10px; width: 100%; padding: 11px 14px; border-radius: 14px; cursor: pointer; text-align: left;
  border: 1px solid rgba(230,190,110,.55); background: linear-gradient(120deg, #13252c 0%, #1d3640 60%, #2a3a33 100%); color: #f3e3bd;
  box-shadow: 0 2px 10px rgba(0,0,0,.18); font: inherit; position: relative; overflow: hidden; }
.ipmeguri-chip::after { content: ""; position: absolute; inset: 0; background: linear-gradient(100deg, transparent 30%, rgba(255,235,180,.16) 50%, transparent 70%);
  transform: translateX(-100%); animation: ipmeguri-shine 3.6s ease-in-out infinite; pointer-events: none; }
@keyframes ipmeguri-shine { 0%, 55% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
.ipmeguri-chip .ipmeguri-ci { font-size: 20px; line-height: 1; }
.ipmeguri-chip b { display: block; font-family: "Hiragino Mincho ProN", "Yu Mincho", serif; font-size: 14px; letter-spacing: .04em; }
.ipmeguri-chip small { display: block; font-size: 12px; opacity: .72; margin-top: 2px; }
.ipmeguri-chip--seen { border-color: rgba(255,255,255,.18); background: linear-gradient(120deg, #1a2a30, #22343a); color: #dfe8ea; }
.ipmeguri-chip--seen::after { display: none; }

.ipmeguri { max-width: 520px; margin: 0 auto; padding-bottom: 28px; }
.ipmeguri-sky { position: relative; border-radius: 16px; padding: 16px 16px 14px; color: #fff; overflow: hidden;
  background: linear-gradient(160deg, #18323c 0%, #2f5560 55%, #b98a52 140%); }
.ipmeguri-sky small { font-size: 12px; letter-spacing: .14em; opacity: .75; }
.ipmeguri-sky h3 { margin: 4px 0 6px; font-family: "Hiragino Mincho ProN", "Yu Mincho", serif; font-size: 22px; font-weight: 600; letter-spacing: .04em; }
.ipmeguri-sky p { margin: 0; font-size: 13px; line-height: 1.6; opacity: .9; }
.ipmeguri-prog { margin: 14px 2px 4px; display: flex; align-items: baseline; justify-content: space-between; color: #4a4036; }
.ipmeguri-prog b { font-family: "Hiragino Mincho ProN", "Yu Mincho", serif; font-size: 15px; }
.ipmeguri-prog span { font-size: 13px; }
.ipmeguri-bar { height: 6px; border-radius: 99px; background: rgba(90,70,40,.14); overflow: hidden; margin: 0 2px 6px; }
.ipmeguri-bar i { display: block; height: 100%; background: linear-gradient(90deg, #c9973f, #e8c477); border-radius: 99px; }
.ipmeguri-area { margin: 18px 2px 8px; display: flex; align-items: baseline; gap: 8px; border-bottom: 1px solid rgba(80,60,30,.15); padding-bottom: 5px; }
.ipmeguri-area b { font-family: "Hiragino Mincho ProN", "Yu Mincho", serif; font-size: 16px; color: #2a3a40; }
.ipmeguri-area span { font-size: 12px; color: #8a7a62; margin-left: auto; }
.ipmeguri-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
.ipmeguri-card { position: relative; aspect-ratio: 4 / 3.3; border-radius: 13px; overflow: hidden; border: 0; padding: 0; cursor: pointer; background: #22343a; color: #fff; text-align: left; font: inherit; }
.ipmeguri-card .ipmeguri-ph { position: absolute; inset: 0; background-size: cover; background-position: center; }
.ipmeguri-card::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(8,16,20,.86) 100%); }
.ipmeguri-card .ipmeguri-tx { position: absolute; left: 0; right: 0; bottom: 0; z-index: 1; padding: 8px 10px 9px; }
.ipmeguri-card .ipmeguri-tt { display: block; font-family: "Hiragino Mincho ProN", "Yu Mincho", serif; font-size: 13.5px; line-height: 1.35; font-weight: 600; text-shadow: 0 1px 3px rgba(0,0,0,.6); }
.ipmeguri-card .ipmeguri-dt { display: block; font-size: 12px; opacity: .8; margin-top: 3px; }
.ipmeguri-card--q { cursor: default; }
.ipmeguri-card--q .ipmeguri-ph { filter: blur(7px) saturate(.5) brightness(.55); transform: scale(1.15); }
.ipmeguri-card--lock { background: linear-gradient(150deg, #2b3a3f, #1a2529); }
.ipmeguri-card--lock .ipmeguri-ph { filter: blur(9px) grayscale(.85) brightness(.45); }
.ipmeguri-lk { position: absolute; top: 8px; right: 9px; z-index: 1; font-size: 14px; opacity: .8; }
.ipmeguri-card--q .ipmeguri-tt { font-family: inherit; letter-spacing: .3em; font-size: 15px; opacity: .9; }
.ipmeguri-card--q .ipmeguri-dt { font-size: 12px; line-height: 1.45; opacity: .88; }
.ipmeguri-now { position: absolute; top: 7px; left: 7px; z-index: 1; font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 99px; background: #e8c477; color: #2a1c05; }
.ipmeguri-foot { margin: 18px 4px 0; font-size: 12px; line-height: 1.7; color: #7a6c58; text-align: center; }

.ipmeguri-detail .ipmeguri-hero { position: relative; border-radius: 16px; overflow: hidden; aspect-ratio: 4 / 3; background: #22343a center / cover no-repeat; }
.ipmeguri-detail .ipmeguri-hero::after { content: ""; position: absolute; inset: 0; z-index: 1; background: linear-gradient(180deg, transparent 45%, rgba(8,16,20,.85)); }
.ipmeguri-detail .ipmeguri-hero .ipmeguri-cap { position: absolute; left: 14px; right: 14px; bottom: 12px; z-index: 2; color: #fff; }
.ipmeguri-detail .ipmeguri-hero small { font-size: 12px; letter-spacing: .12em; opacity: .8; }
.ipmeguri-detail .ipmeguri-hero h3 { margin: 3px 0 0; font-family: "Hiragino Mincho ProN", "Yu Mincho", serif; font-size: 21px; font-weight: 600; }
.ipmeguri-detail .ipmeguri-prose { margin: 14px 4px 10px; font-family: "Hiragino Mincho ProN", "Yu Mincho", serif; font-size: 14.5px; line-height: 1.95; color: #33302a; }
.ipmeguri-detail .ipmeguri-prose p { margin: 0 0 6px; }
.ipmeguri-detail .ipmeguri-voice { margin: 0 4px 12px; padding: 10px 12px; border-left: 3px solid #ff8fb6; background: rgba(255,143,182,.08); border-radius: 0 10px 10px 0; font-size: 13.5px; color: #4a3a40; }
.ipmeguri-detail .ipmeguri-meta { margin: 0 4px 14px; font-size: 12.5px; color: #7a6c58; }
.ipmeguri-back { display: block; margin: 0 auto; padding: 9px 22px; border-radius: 99px; border: 1px solid rgba(60,50,30,.25); background: transparent; color: #4a4036; font: inherit; font-size: 13px; cursor: pointer; }
/* ── 空の演出 ── */
.ipmeguri-fx { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 1; }
.ipmeguri-fx i, .ipmeguri-fx svg { position: absolute; display: block; pointer-events: none; }
.ipmeguri-fx-tint-asa { inset: 0; background: linear-gradient(110deg, rgba(255,214,150,.38), rgba(255,240,210,.06) 55%, transparent); mix-blend-mode: soft-light; animation: ipmeguri-fadein 2.4s ease-out both; }
.ipmeguri-fx-tint-hiru { inset: 0; background: linear-gradient(180deg, rgba(255,255,255,.12), transparent 50%); }
.ipmeguri-fx-tint-yugure { inset: 0; background: linear-gradient(180deg, rgba(255,140,60,.42), rgba(255,90,90,.12) 60%, rgba(80,30,60,.25)); mix-blend-mode: soft-light; animation: ipmeguri-fadein 2.8s ease-out both; }
.ipmeguri-fx-tint-yoi { inset: 0; background: linear-gradient(180deg, rgba(60,40,120,.45), rgba(200,90,60,.12) 70%, rgba(14,20,40,.35)); animation: ipmeguri-fadein 2.8s ease-out both; }
.ipmeguri-fx-tint-yoru, .ipmeguri-fx-tint-mimei { inset: 0; background: linear-gradient(180deg, rgba(8,16,48,.55), rgba(10,20,40,.3)); animation: ipmeguri-fadein 2.8s ease-out both; }
.ipmeguri-fx-tint-mimei { background: linear-gradient(180deg, rgba(10,18,52,.55), rgba(70,60,120,.25) 75%, rgba(255,170,120,.18)); }
.ipmeguri-fx-akane { inset: -10% 0 0; background: radial-gradient(ellipse 120% 70% at 70% 0%, rgba(255,110,70,.6), rgba(255,160,90,.25) 45%, transparent 75%); mix-blend-mode: screen; animation: ipmeguri-akane 3.2s ease-out both; }
.ipmeguri-fx-sun { right: -18%; top: -22%; width: 70%; aspect-ratio: 1; border-radius: 50%; background: radial-gradient(circle, rgba(255,250,220,.75), rgba(255,240,180,.25) 35%, transparent 65%); mix-blend-mode: screen; animation: ipmeguri-sun 4s ease-in-out infinite alternate; }
.ipmeguri-fx-cloud { inset: 0; background: radial-gradient(ellipse 60% 40% at 30% 30%, rgba(30,40,50,.28), transparent 70%), linear-gradient(180deg, rgba(200,205,210,.22), rgba(200,205,210,.05)); animation: ipmeguri-cloud 12s linear infinite alternate; }
.ipmeguri-fx-fog { left: -60%; right: -60%; top: 20%; height: 70%; background: radial-gradient(ellipse 30% 40% at 20% 50%, rgba(235,240,242,.75), transparent 70%), radial-gradient(ellipse 28% 34% at 55% 40%, rgba(235,240,242,.6), transparent 70%), radial-gradient(ellipse 32% 38% at 85% 60%, rgba(235,240,242,.7), transparent 70%); filter: blur(6px); animation: ipmeguri-fog 14s linear infinite alternate; }
.ipmeguri-fx-fog--b { top: 45%; opacity: .8; animation-duration: 19s; animation-direction: alternate-reverse; }
.ipmeguri-fx-rain { inset: -20% 0 0; background-image: repeating-linear-gradient(105deg, transparent 0 14px, rgba(220,235,245,.5) 14px 15px, transparent 15px 31px); background-size: 120px 160px; animation: ipmeguri-rain .5s linear infinite, ipmeguri-stoprain 4.2s ease-in forwards; }
.ipmeguri-fx-rain--b { background-size: 80px 110px; opacity: .6; animation: ipmeguri-rain .35s linear infinite, ipmeguri-stoprain 3.6s ease-in forwards; }
.ipmeguri-fx-rainbow { left: 4%; right: 4%; bottom: 18%; width: 92%; opacity: 0; filter: blur(2px); mix-blend-mode: screen; animation: ipmeguri-rainbow 3s ease-out 1.2s forwards; }
.ipmeguri-fx-puddle { left: 0; right: 0; bottom: 0; height: 30%; background: linear-gradient(180deg, transparent, rgba(255,200,120,.18)); animation: ipmeguri-fadein 3s ease-out 1.6s both; }
.ipmeguri-fx-wind { left: 0; width: var(--l, 120px); height: 3px; border-radius: 3px; background: linear-gradient(90deg, transparent, rgba(255,255,255,.95), transparent); filter: drop-shadow(0 0 2px rgba(0,30,50,.5)); animation: ipmeguri-wind 1.3s ease-in infinite; }
.ipmeguri-fx-leaf { left: 0; width: 9px; height: 5px; border-radius: 50% 0; background: #e8d48a; box-shadow: 0 0 2px rgba(0,0,0,.3); animation: ipmeguri-leaf 2.2s linear infinite; }
@keyframes ipmeguri-leaf { 0% { transform: translate(-20px, 0) rotate(0); opacity: 0; } 10% { opacity: 1; } 100% { transform: translate(460px, -60px) rotate(720deg); opacity: 0; } }
.ipmeguri-fx-star { width: 3px; height: 3px; border-radius: 50%; background: #fff; box-shadow: 0 0 6px #cfe6ff; animation: ipmeguri-twinkle 2.4s ease-in-out infinite; }
.ipmeguri-fx-lamp { bottom: -6%; width: var(--s, 6px); height: var(--s, 6px); border-radius: 50%; background: #ffd27a; box-shadow: 0 0 10px 3px rgba(255,180,80,.75); animation: ipmeguri-lamp 6s ease-in infinite; }
.ipmeguri-fx-glint { width: 10px; height: 10px; animation: ipmeguri-glint 2.4s ease-in-out infinite; }
.ipmeguri-fx-glint::before, .ipmeguri-fx-glint::after { content: ""; position: absolute; left: 50%; top: 0; width: 2px; height: 100%; margin-left: -1px; background: #fffbe8; border-radius: 1px; box-shadow: 0 0 5px #fff; }
.ipmeguri-fx-glint::after { transform: rotate(90deg); }
@keyframes ipmeguri-fadein { from { opacity: 0; } to { opacity: 1; } }
@keyframes ipmeguri-akane { from { opacity: 0; transform: translateY(-14%); } to { opacity: 1; transform: none; } }
@keyframes ipmeguri-sun { from { opacity: .7; transform: scale(.95); } to { opacity: 1; transform: scale(1.05); } }
@keyframes ipmeguri-cloud { from { transform: translateX(-6%); } to { transform: translateX(6%); } }
@keyframes ipmeguri-fog { from { transform: translateX(-12%); } to { transform: translateX(12%); } }
@keyframes ipmeguri-rain { from { background-position: 0 0; } to { background-position: -30px 160px; } }
@keyframes ipmeguri-stoprain { 0%, 45% { opacity: 1; } 100% { opacity: .12; } }
@keyframes ipmeguri-rainbow { from { opacity: 0; transform: translateY(8%); } to { opacity: .78; transform: none; } }
@keyframes ipmeguri-wind { 0% { transform: translateX(-130%); opacity: 0; } 20% { opacity: 1; } 100% { transform: translateX(480px); opacity: 0; } }
@keyframes ipmeguri-twinkle { 0%, 100% { opacity: .2; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.2); } }
@keyframes ipmeguri-lamp { 0% { transform: translate(0,0); opacity: 0; } 15% { opacity: 1; } 100% { transform: translate(18px, -90vh); opacity: 0; } }
@keyframes ipmeguri-glint { 0%, 100% { opacity: 0; transform: scale(.2) rotate(0); } 50% { opacity: 1; transform: scale(1) rotate(45deg); } }
.ipmeguri-fx.is-still i, .ipmeguri-fx.is-still svg { animation: none !important; }
.ipmeguri-fx.is-still .ipmeguri-fx-rainbow { opacity: .7; }
.ipmeguri-fx.is-still .ipmeguri-fx-rain, .ipmeguri-fx.is-still .ipmeguri-fx-leaf, .ipmeguri-fx.is-still .ipmeguri-fx-wind, .ipmeguri-fx.is-still .ipmeguri-fx-lamp { display: none; }

/* ── 出来事の前の幕 ── */
.ipmeguri-intro { position: fixed; inset: 0; z-index: 9250; overflow: hidden; background: #0e1a20; color: #fff; cursor: pointer; animation: ipmeguri-fadein .6s ease-out both; }
.ipmeguri-intro.out { opacity: 0; transition: opacity .45s; }
.ipmeguri-intro-ph { position: absolute; inset: -4%; background-size: cover; background-position: center; animation: ipmeguri-kb 7s ease-out both; }
@keyframes ipmeguri-kb { from { transform: scale(1.14) translate(1.5%, 1%); } to { transform: scale(1.02) translate(0, 0); } }
.ipmeguri-intro::after { content: ""; position: absolute; inset: 0; z-index: 1; pointer-events: none; background: linear-gradient(180deg, rgba(8,14,18,.55), transparent 28%, transparent 62%, rgba(8,14,18,.75)); }
.ipmeguri-intro-cap { position: absolute; left: 18px; right: 18px; top: calc(22px + env(safe-area-inset-top, 0px)); z-index: 2; display: flex; flex-direction: column; gap: 3px; text-shadow: 0 2px 10px rgba(0,0,0,.6); animation: ipmeguri-cap .9s ease-out .3s both; }
.ipmeguri-intro-cap small { font-size: 12px; letter-spacing: .16em; opacity: .85; }
.ipmeguri-intro-cap b { font-family: "Hiragino Mincho ProN", "Yu Mincho", serif; font-size: 20px; font-weight: 600; letter-spacing: .06em; }
.ipmeguri-intro-cap span { font-size: 13px; opacity: .92; }
.ipmeguri-intro-title { position: absolute; left: 18px; right: 18px; bottom: 64px; z-index: 2; text-align: center; font-family: "Hiragino Mincho ProN", "Yu Mincho", serif; font-size: 22px; font-weight: 600; letter-spacing: .1em; line-height: 1.5; color: #fff3d6; text-shadow: 0 0 18px rgba(255,200,120,.6), 0 2px 8px rgba(0,0,0,.7); animation: ipmeguri-ttl 1.4s ease-out 2.1s both; }
.ipmeguri-intro-skip { position: absolute; right: 16px; bottom: calc(18px + env(safe-area-inset-bottom, 0px)); z-index: 2; font-size: 12px; opacity: .7; letter-spacing: .08em; }
@keyframes ipmeguri-cap { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
@keyframes ipmeguri-ttl { from { opacity: 0; letter-spacing: .4em; filter: blur(4px); } to { opacity: 1; letter-spacing: .1em; filter: none; } }

/* ── 帳の写真カード ── */
.ipmeguri-sky { min-height: 132px; background: #18323c url('images/konron/island_aerial.webp') center / cover; }
.ipmeguri-sky::before { content: ""; position: absolute; inset: 0; z-index: 1; background: linear-gradient(180deg, rgba(8,16,20,.15), rgba(8,16,20,.72)); }
.ipmeguri-sky > :not(.ipmeguri-fx) { position: relative; z-index: 2; }
.ipmeguri-sky .ipmeguri-fx { z-index: 0; }
.ipmeguri-card { aspect-ratio: 4 / 4.2; box-shadow: 0 4px 12px rgba(40,30,10,.16); transform-style: preserve-3d; }
.ipmeguri-card .ipmeguri-ph { transition: transform .6s ease; }
.ipmeguri-card:hover .ipmeguri-ph { transform: scale(1.06); }
.ipmeguri-wx { position: absolute; top: 7px; right: 7px; z-index: 1; font-size: 12px; padding: 2px 7px; border-radius: 99px; background: rgba(8,16,20,.55); color: #fff; backdrop-filter: blur(2px); }
.ipmeguri-card.is-fresh { animation: ipmeguri-flip .9s cubic-bezier(.3,1.2,.5,1) both; }
.ipmeguri-card.is-fresh::before { content: ""; position: absolute; inset: 0; z-index: 2; pointer-events: none; border-radius: inherit; box-shadow: inset 0 0 0 2px rgba(255,220,140,.95), 0 0 18px rgba(255,200,100,.8); animation: ipmeguri-glow 1.8s ease-in-out .9s 3 both; }
.ipmeguri-card.is-fresh .ipmeguri-shine { position: absolute; inset: 0; z-index: 2; pointer-events: none; background: linear-gradient(110deg, transparent 30%, rgba(255,240,200,.6) 48%, transparent 66%); transform: translateX(-120%); animation: ipmeguri-shinep 1.2s ease-in-out 1s both; }
.ipmeguri-newtag { position: absolute; top: 7px; left: 7px; z-index: 3; font-size: 12px; font-weight: 800; padding: 2px 8px; border-radius: 99px; background: #ff8fb6; color: #3a0a1c; }
@keyframes ipmeguri-flip { 0% { transform: perspective(700px) rotateY(180deg) scale(.9); filter: brightness(.3); } 55% { filter: brightness(1.3); } 100% { transform: perspective(700px) rotateY(0) scale(1); filter: none; } }
@keyframes ipmeguri-glow { 0%, 100% { opacity: .2; } 50% { opacity: 1; } }
@keyframes ipmeguri-shinep { to { transform: translateX(120%); } }
.ipmeguri-detail .ipmeguri-hero .ipmeguri-fx { z-index: 0; }
.ipmeguri-detail .ipmeguri-hero div.ipmeguri-cap { z-index: 2; }
@media (prefers-reduced-motion: reduce) {
  .ipmeguri-intro, .ipmeguri-intro-ph, .ipmeguri-intro-cap, .ipmeguri-intro-title, .ipmeguri-card.is-fresh, .ipmeguri-card.is-fresh::before, .ipmeguri-card.is-fresh .ipmeguri-shine, .ipmeguri-chip::after { animation: none !important; }
  .ipmeguri-fx i, .ipmeguri-fx svg { animation: none !important; }
  .ipmeguri-fx-rainbow { opacity: .7; }
  .ipmeguri-fx-rain, .ipmeguri-fx-wind, .ipmeguri-fx-leaf, .ipmeguri-fx-lamp { display: none; }
  .ipmeguri-card.is-fresh .ipmeguri-shine { display: none; }
}
`);

  // ── 帳（シート）──────────────────────────────────────────
  function openBook() {
    const sh = IslandPlay.sheet((typeof kmPlayTitle === "function") ? kmPlayTitle(ID, "巡り合わせ帳") : "巡り合わせ帳");
    drawList(sh);
  }
  function drawList(sh) {
    try {
      const d = D(), n = now(), got = seenCount(), total = EV.length;
      const chances = todayChances().length;
      const skyLine = chances > 0
        ? "この空の下で、まだ見ぬ景色が、島のどこかで待っているかもしれない。"
        : (got >= total ? "島の空の顔を、すべて見届けた。それでも、空は毎日ちがう。" : "時間と天気が変われば、島はまた別の顔を見せる。");
      let h = `<div class="ipmeguri">` +
        `<div class="ipmeguri-sky">${fxHtml(n.k, n.weather, "")}<small>いまの崑崙島</small><h3>${SL(n.k, n.ic)} ${n.k || "—"}　${WX(n.weather)} ${n.weather || ""}</h3><p>${skyLine}</p></div>` +
        `<div class="ipmeguri-prog"><b>巡り合わせ ${got} / ${total}</b><span>${chances > 0 ? G("sparkles") + " いまの空で会えそう：" + chances : "天気は日ごとに変わる"}</span></div>` +
        `<div class="ipmeguri-bar"><i style="width:${Math.round(got / total * 100)}%"></i></div>`;
      if (!d.viewed || typeof d.viewed !== "object") d.viewed = {};
      const viewed = Object.assign({}, d.viewed); let freshN = 0;
      const areas = (typeof KONRON_AREAS !== "undefined" ? KONRON_AREAS : []);
      const groups = [];
      areas.forEach(a => { const list = EV.filter(ev => a.spots.indexOf(ev.spot) >= 0); if (list.length) groups.push({ a: a, list: list }); });
      const rest = EV.filter(ev => !groups.some(g => g.list.indexOf(ev) >= 0));
      if (rest.length) groups.push({ a: { ic: "✦", name: "島のどこか" }, list: rest });
      groups.forEach(g => {
        const gg = g.list.filter(ev => d.seen[ev.id]).length;
        h += `<div class="ipmeguri-area"><b>${areaG(g.a)} ${g.a.name}</b><span>${gg} / ${g.list.length}</span></div><div class="ipmeguri-grid">`;
        g.list.forEach(ev => {
          const rec = d.seen[ev.id], img = imgOf(ev), open = isOpen(ev.spot);
          if (rec) {
            const fresh = !viewed[ev.id];
            h += `<button class="ipmeguri-card${fresh ? " is-fresh" : ""}" data-ev="${ev.id}"${fresh ? ` style="animation-delay:${(freshN++ * .18).toFixed(2)}s"` : ""}><span class="ipmeguri-ph" style="background-image:url('${img}')"></span>` +
              (fresh ? `<span class="ipmeguri-shine"></span><span class="ipmeguri-newtag">NEW</span>` : "") + `<span class="ipmeguri-wx">${WX(rec.w) + " " + (rec.k || "")}</span>` +
              `<span class="ipmeguri-tx"><span class="ipmeguri-tt">${ev.title}</span><span class="ipmeguri-dt">${fmtDay(rec.d)}・${withTx(rec.c)}</span></span></button>`;
          } else if (open) {
            const nowTag = match(ev, n) ? `<span class="ipmeguri-now">${G("sparkles")} いまの空</span>` : "";
            const visit=nowTag && window.IslandWays;
            const tag=visit?"button":"div";
            h += `<${tag} class="ipmeguri-card ipmeguri-card--q"${visit?' type="button" data-view="'+ev.spot+'"':""}><span class="ipmeguri-ph" style="background-image:url('${img}')"></span>${nowTag}` +
              `<span class="ipmeguri-tx"><span class="ipmeguri-tt">${visit?"今、見に行く　›":"？？？"}</span><span class="ipmeguri-dt">${ev.hint}</span></span></${tag}>`;
          } else {
            h += `<div class="ipmeguri-card ipmeguri-card--q ipmeguri-card--lock">${g.a.id ? `<span class="ipmeguri-ph" style="background-image:url('images/konron/area_${g.a.id}.webp')"></span>` : ""}<span class="ipmeguri-lk">${G("lock")}</span>` +
              `<span class="ipmeguri-tx"><span class="ipmeguri-tt">？？？</span><span class="ipmeguri-dt">${ev.hint}</span></span></div>`;
          }
        });
        h += `</div>`;
      });
      h += `<p class="ipmeguri-foot">景色は、その場所に着いた時にだけ起こる。<br>時間帯は時計のとおりに、天気は一日ごとに移り変わる。</p></div>`;
      sh.body.innerHTML = h;
      sh.body.scrollTop = 0;
      // 見せたら既読（次にひらいた時はめくれない）
      let ch = false; EV.forEach(ev => { if (d.seen[ev.id] && !d.viewed[ev.id]) { d.viewed[ev.id] = 1; ch = true; } });
      if (ch) IslandPlay.save();
      const fr = sh.body.querySelector(".ipmeguri-card.is-fresh");
      if (fr) setTimeout(() => { try { if (fr.isConnected && fr.scrollIntoView) fr.scrollIntoView({ block: "center", behavior: RM() ? "auto" : "smooth" }); } catch (e) {} }, 300);
      sh.body.querySelectorAll(".ipmeguri-card[data-view]").forEach(b=>{
        b.onclick=()=>{
          const id=b.dataset.view;
          if(!todayChances().some(ev=>ev.spot===id)){drawList(sh);return;}
          sh.close();IslandWays.openPlace(ID,{id});
        };
      });
      sh.body.querySelectorAll(".ipmeguri-card[data-ev]").forEach(b => {
        b.onclick = () => { const ev = EV.find(x => x.id === b.getAttribute("data-ev")); if (ev) drawDetail(sh, ev); };
      });
    } catch (e) { try { sh.body.innerHTML = `<p style="padding:20px;font-size:13px">帳をひらけませんでした。</p>`; } catch (e2) {} }
  }
  function drawDetail(sh, ev) {
    try {
      const rec = D().seen[ev.id] || {}, s = spotOf(ev) || {}, a = areaOf(ev.spot);
      const cond = [(ev.k || []).join("・"), (ev.w || []).join("・")].filter(Boolean).join("　");
      sh.body.innerHTML = `<div class="ipmeguri ipmeguri-detail">` +
        `<div class="ipmeguri-hero" style="background-image:url('${imgOf(ev)}')">${fxHtml(rec.k || (ev.k || [])[0] || "", rec.w || (ev.w || [])[0] || "", ev.id)}<div class="ipmeguri-cap"><small>${a ? areaG(a) + " " + a.name + " › " : ""}${s.name || ""}</small><h3>${ev.title}</h3></div></div>` +
        `<div class="ipmeguri-prose">${ev.n.map(t => `<p>${t}</p>`).join("")}</div>` +
        `<div class="ipmeguri-voice">ミミ「${ev.m[0]}」</div>` +
        `<div class="ipmeguri-meta">${G("calendar")} ${fmtDay(rec.d)}・${withTx(rec.c)}${rec.k || rec.w ? "　（" + [rec.k, rec.w].filter(Boolean).join("・") + "）" : ""}${cond ? "<br>巡り合わせ：" + cond : ""}</div>` +
        `<button class="ipmeguri-back">← 帳にもどる</button></div>`;
      sh.body.scrollTop = 0;
      sh.body.querySelector(".ipmeguri-back").onclick = () => drawList(sh);
    } catch (e) { drawList(sh); }
  }

  // ── 登録 ──────────────────────────────────────────────
  IslandPlay.register({
    id: ID, order: 60,
    places: () => todayChances().map(ev=>({id:ev.spot,title:now().k+"　"+now().weather})),
    hub: () => {
      const got = seenCount();
      const chance = todayChances().length > 0;
      return { ic: "✨", title: "巡り合わせ帳", sub: got + " / " + EV.length, badge: chance ? "今日✨" : null, open: openBook };
    },
    spot: (spotId) => {
      const n = now(), d = D();
      const here = EV.filter(ev => ev.spot === spotId && match(ev, n));
      if (!here.length) return null;
      const unseen = here.some(ev => !d.seen[ev.id]);
      const b = document.createElement("button");
      b.className = "ipmeguri-chip" + (unseen ? "" : " ipmeguri-chip--seen");
      b.innerHTML = unseen
        ? `<span class="ipmeguri-ci">${G("sparkles")}</span><span><b>今日はなにかありそう…</b><small>${n.k}・${n.weather}の空気が、いつもとちがう</small></span>`
        : `<span class="ipmeguri-ci">${G("book")}</span><span><b>帳にある景色に、また会える日</b><small>巡り合わせ帳をひらく</small></span>`;
      b.onclick=()=>{
        const event=here.find(ev=>!D().seen[ev.id] && match(ev,now()));
        if(!event){openBook();return}
        const s=spotOf(event);
        const companion=typeof kmTourCompanion==="function" && s?kmTourCompanion(s.cat):null;
        IslandPlay.list.find(it=>it.id===ID)?.arrive(spotId,s,{companion,play:ID});
        b.classList.add("ipmeguri-chip--seen");
        b.querySelector("b").textContent="巡り合わせ帳をひらく";
        b.querySelector("small").textContent=event.title;
      };
      return b;
    },
    arrive: (spotId, s, info) => {
      if(info?.deferGift && info.play!==ID)return;
      const n = now(), d = D();
      const here = EV.filter(ev => ev.spot === spotId && match(ev, n));
      if (!here.length) return;
      const ev = here.find(x => !d.seen[x.id]) || here[0];
      const comp = (info && info.companion && met(info.companion)) ? info.companion : null;
      const day = IslandPlay.dayKey();
      if (!d.seen[ev.id]) {
        d.seen[ev.id] = { d: day, c: comp || "", k: n.k, w: n.weather };
        try { if (typeof IslandPlay.kiko === "function") IslandPlay.kiko("meguri", { title: ev.title, spot: (spotOf(ev) || {}).name || "", line: ev.n[1] || ev.n[0], with: comp || null, src: imgOf(ev) }); } catch (e) {}
        if (!d.today || d.today.day !== day) d.today = { day: day, ids: [] };
        d.today.ids.push(ev.id);
        IslandPlay.save();
        afterReveal(() => playScene(ev, comp), 650);
        return;
      }
      // 2回目以降：同じ日は一度だけ、短い一言
      if (!d.today || d.today.day !== day) d.today = { day: day, ids: [] };
      if (d.today.ids.indexOf(ev.id) >= 0) return;
      d.today.ids.push(ev.id);
      IslandPlay.save();
      afterReveal(() => IslandPlay.toast(G("sparkles") + " " + ev.a), 500);
    }
  });
})();
