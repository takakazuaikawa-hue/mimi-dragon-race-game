/**
 * data_dialogue.js — “立ち絵つきセリフ”の台本（イベント駆動でない場面ぶん）
 * =========================================================================
 * レース結果・ランクアップ・節目・地域/ライバル紹介などの反応は **event_registry.js**
 * が持っており、dialogue.js 経由で自動的に立ち絵化される（ここには書かない）。
 * このファイルは“イベントに無い場面”の台本だけ：
 *   ① 着替え反応   ③ ストーリー各話の導入   ④ ログイン挨拶   ⑤ レース直前の煽り
 *
 * ★ 台詞はすべて「たたき台」。ここを自由に編集・追加・削除してください（表示専用）。
 *   行の形： L('話者ID','セリフ','表情')  ／ 表情は default/smile/happy/panic（ミミ）
 *   話者ID： mimi / sake / mizu / sumika / makura / celestia / announcer / narrator
 * レースの着順・オッズ・配当には一切触れません。
 */
(function (global) {
  "use strict";
  function L(s, t, e) { return { s: s, t: t, e: e }; }
  function pick(a, i) { return a[((i % a.length) + a.length) % a.length]; }
  var money = (typeof fmtCoins === "function") ? fmtCoins : function (n) { return n; };

  var DLG = {

    // ⑤ レース直前の煽りを出すか（毎レース1〜2行・スキップ可）。うるさければ false。
    PRE_RACE_HYPE: true,

    /* ① 着替え反応 ----------------------------------------------------
       衣装ID→ミミの一言。新衣装を足したらここに1行追加するだけ。 */
    OUTFIT: {
      buniqro:    "やっぱりこの普段着が一番おちつくな〜。",
      newspaper:  "予想新聞ドレス、装着！ さあ本命を見抜きますよ。",
      dara:       "ちょっとおでかけ気分♪ ……どう、似合ってる？",
      jungle:     "ジャングルバニー参上！ 今日は探検モードだよ〜。",
      tarzan:     "うおー！ 野生のミミ、覚醒ですっ！",
      gymhigh:    "トレーニングギアで気合い入れ直し！ ふんすっ。",
      drago:      "黒で統一……ちょっと大人っぽいでしょ？ えへへ。",
      dragonrobe: "竜帝の戴冠衣……わ、わたしが着ていいのかな。どきどき。",
      maumau:     "ゆるカジで、今日はのんびりいこ〜。",
      gymlow:     "シャツを腰に巻いて、動きやすさ重視！",
      gymmiddle:  "ベージュのジムスタイル、きまったっ！",
      leonmall:   "もこもこニット、ふわっふわ〜。モールいこ！",
      // ★G11追補（NARRATIVE_DESIGN）：未対応だった24着。声表＝飯・お金・耳の語彙で。
      sukanpin:        "……うん、原点。ここから始まったんだよね。……よし、稼ごう。",
      secret_sukanpin: "夜の素寒貧……。あの頃は、星だけがごちそうだったなあ。",
      darugi:          "ゆるだぼ〜。今日はもう何もしない宣言……は、レースの後で。",
      mannel:          "USANNEL！　耳穴あきニットは、うさぎ界の革命だよ。",
      merine:          "フ、フランスの……。汚さないように、今日は汁物禁止です。",
      draspo:          "ドラスポで駆け足！　パドックまで競走ねっ！",
      doraqi:          "ドラキー・ホーテ体制、整いました。安くて強い、わたし好み！",
      drajela:         "メゾン・ドラジェラ……。振り向くたび、いい匂いがする気がする。",
      mermes:          "メ、メルメス……！　転んだら一生後悔するやつだ、これ。",
      fashioncenter:   "ファッションセンター万歳。コスパは正義だよ、うん。",
      DU:              "プチプラでこの完成度！　浮いたお金は、串焼きへ。",
      amekaji:         "アメカジ！　大きめシルエットは、食べても目立たない。……天才？",
      departgirl:      "デパートガール風。「いらっしゃいませ〜」……あ、癖で言っちゃった。",
      denim:           "デニムは相棒。しゃがんでも破れない、いい仕事します。",
      swimsuitCHEAP:   "お手頃水着！　海はタダ。最高のコスパレジャーです。",
      swimsuitMID:     "リゾート仕様〜。波の音を聞きながら、勝ち飯……じゅる。",
      swimsuitHIGH:    "V、VIP水着……。濡らしていいのかなこれ、逆に。",
      street:          "古着は一点もの。この色落ちに、前の持ち主のドラマを感じる〜。",
      suit:            "就活スーツ！　御社が第一志望です。……御社って、どこ？",
      darapike:        "もこもこ〜。着たまま寝たら、朝までワープできる装備。",
      bangya:          "今日は推しの竜に、ぜんぶ捧げる日……！　ヘドバン用の耳、よし。",
      taipei:          "チャイナドレス！　スリットは飾りじゃなくて、走るためです。",
      kigurumi:        "きぐるみ〜！　これで並べば、行列だって遊びの時間だよ。",
      jirai:           "じ、地雷系……？　かわいいは、かわいいの意志でできてるの。"
    },
    outfit: function (o) {
      var line = (o && DLG.OUTFIT[o.id]) || (((o && o.name) || "新しい服") + "に着替えた！ どうかな？");
      return [L("mimi", line, "happy")];
    },
    // ★はじめて自分で買った服（ブニクロ普段着）を買った瞬間だけの反応（2026-11-13）。
    //   上の OUTFIT.buniqro「やっぱりこの普段着が一番おちつくな〜。」は、この服が最初から持っている服だった頃の台詞で、
    //   着替え直すときには合うが、全財産をはたいて買った直後には合わなかった（Codex の通し試験：
    //   「所持金 1,600→100。『ほぼ全財産を使った』重さが、小さな数字の変化でしか伝わらない」）。
    //   left＝買ったあとの所持コイン、price＝払った額。財布がほぼ空（払った額の3割未満）なら、青ざめる一拍を入れる。
    //   ミミは反応するだけ（仕組みは説明しない）。数は確定済みの所持金を読むだけ。
    firstOutfit: function (left, price) {
      var c = (typeof fmtCoins === "function") ? fmtCoins(Math.max(0, left || 0)) : String(left || 0);
      var lines = [L("mimi", "か、買っちゃいました……！　はじめて、自分のコインで買った服ですっ！", "happy")];
      if ((left || 0) < (price || 0) * 0.3) {
        lines.push({ s: "mimi", t: "……お財布、のこり" + c + "コイン。{w:380}ほ、ほぼ、ぜんぶ使いました……！", e: "panic", fx: "shake" });
        lines.push(L("mimi", "で、でも、後悔はしてませんっ。……たぶん！", "smile"));
      } else {
        lines.push(L("mimi", "自分で買うと、着心地までちがう気がします〜。", "smile"));
      }
      return lines;
    },

    /* ③ ストーリー各話の導入（章を開いた時・1回だけ）------------------
       章ID→行の配列。行は [話者,セリフ,表情] の短縮形 か {s,t,e,fx,se,w} オブジェクト
       （fx=立ち絵アニメ shake/hop/nod/flash・{w:ms}=文中タメ・dialogue.js §normalize）。
       ★声表準拠（docs/NARRATIVE_DESIGN §2）＝決め台詞の単独行でなく、転のある掛け合いに。 */
    CHAPTER: {
      // ★ミミは無一文で行き倒れ同然に流れ着いた。わけは語らせない（サケも聞かない）。
      //   「まず食え」、サケが出す腰掛け、最後の「戻ったら、どの竜が気になったか聞かせろ。」は後の章が引用する＝変えない。
      "1": [
        { s: "narrator", t: "竜の影を追って、港から坂の上まで。日が傾くころ、大きな門の前で、ミミはとうとう倒れた。", bg: "images/bg/first_meeting_gate.webp", shot: "first-meeting-gate" },
        { s: "narrator", t: "……鼻の先に、湯気。", bg: "images/story/1.webp" },
        { s: "sake", name: "鍋のそばの女", t: "そこの耳の長いの。まず食え。……話は、その後だ。", e: "smile", bg: "images/bg/first_meeting_gate.webp", shot: "first-bowl" },
        { s: "mimi", t: "で、でも、わたし……お金、一枚もなくて。", e: "panic", bg: "images/bg/first_meeting_gate.webp", shot: "first-bowl" },
        { s: "sake", name: "鍋のそばの女", t: "見ればわかる。ほら、腰掛けだ。座って、熱いうちに食え。", e: "smile", bg: "images/bg/first_meeting_gate.webp", shot: "first-bowl" },
        { s: "mimi", t: "……あったかい。おいしい、です……。わたし、ミミっていいます。その、どうしてこんな……ええと。", e: "panic", bg: "images/bg/first_meeting_gate.webp", shot: "first-bowl" },
        { s: "sake", t: "サケだ。わけは聞かん。食えるなら、大丈夫だ。", e: "smile", bg: "images/bg/first_meeting_gate.webp" },
        { s: "narrator", t: "どっと、門の向こうで歓声が上がった。二つの翼が、頭の上を駆け抜けていく。", bg: "images/bg/first_meeting_gate.webp", shot: "opening-race-pass" },
        { s: "mimi", t: "あっ、朝の竜たちだ！　わたし、あの子たちを追いかけて、ここまで来たんです……！", e: "happy", bg: "images/bg/first_meeting_gate.webp", shot: "opening-race-pass" },
        { s: "sake", t: "二頭とも、このあと走る。八頭で競って、一着を当てたやつには、賭けた分が何倍にもなって返る。", e: "default", bg: "images/bg/first_meeting_gate.webp", shot: "opening-race-pass" },
        { s: "mimi", t: "……からっぽのわたしでも、賭けられますか？", e: "panic", bg: "images/bg/first_meeting_gate.webp" },
        { s: "sake", t: "あとで鍋を洗え。手間賃を先に払ってやる。千コインだ。……全部は賭けるなよ。最初は百でいい。", e: "smile", bg: "images/bg/first_meeting_gate.webp" },
        { s: "mimi", t: "はいっ！　お鍋、顔が映るくらい、ぴかぴかにしますっ！", e: "happy", bg: "images/bg/first_meeting_gate.webp" },
        { s: "sake", t: "よし、見てこい。当たっても、外れてもいい。……戻ったら、どの竜が気になったか聞かせろ。", e: "smile", bg: "images/bg/first_meeting_gate.webp", shot: "opening-mimi-walk" }
      ],
      "2": [
        { s: "narrator", t: "夜市の屋台で、手帳から出走表がひらり。ミミが押さえた拍子に、手帳がぱらぱらと開いた。", bg: "images/bg/nightmarket.webp" },
        { s: "mizu", name: "鉛筆を持った女", t: "助かったわ。もう少しで、明日の原稿が海の藻屑よ。", e: "panic" },
        { s: "mimi", t: "一番人気はこっちの子ですよ。……あれ、丸がついてるのは、名前じゃなくて、倍率？", e: "default" },
        { s: "mizu", name: "鉛筆を持った女", t: "あはん。あの子がこの値段なら、ちょっと気になるでしょう？", e: "smile" },
        { s: "mimi", t: "えっ、でも、こんなに登りの長いコースで……。あっ。丸の隣、空いてますよ。", e: "default" },
        { s: "mizu", t: "そこに書くの。登り切ったあと、まだ脚が残ってるか。……いいところ見てるわね。私はミズ・アオラ。", e: "smile" },
        { s: "mimi", t: "ミミです。その鉛筆、ちょっと貸してください。……裏に書いてもいいですか？", e: "smile" },
        { s: "mizu", t: "ええ。次の二頭、あなたならどっちが先に来ると思う？　私と違ったら、消さずに見せてね。", e: "smile" }
      ],
      "3": [
        { s: "narrator", t: "行政街の窓口。ミミは相談用紙の隅で、次に賭ける金額を何度も書き直していた。", bg: "images/bg/office.webp" },
        { s: "sumika", name: "窓口の係員", t: "ミミ様。ひとつ、こちらの地図もご覧になりませんか。", e: "default" },
        { s: "mimi", t: "これ、わたしの村だ。……『雨戸の修繕』？　このくらいなら、次の一戦に使おうと思ってた分で……。", e: "default" },
        { s: "sumika", name: "窓口の係員", t: "雨戸でしたら、次のレースを外した晩にも、ちゃんと閉まりますよ。", e: "smile" },
        { s: "mimi", t: "……そっか。しょんぼり帰っても、布団は乾いてるんだ。", e: "default" },
        { s: "sumika", t: "スミカ・ラグナと申します。今日は地図だけお持ちになっても結構ですよ。", e: "smile" },
        { s: "mimi", t: "よかったあ……椅子に座ったら契約かと思いました！", e: "panic" },
        { s: "sumika", t: "その方式ですと、わたくしが毎日いちばん多く契約することになります。", e: "smile" },
        { s: "narrator", t: "相談用紙に、ぽんと「継続」の印。スミカは地図の写しを広げ、余白に一本、細い道を描き足した。" },
        { s: "mimi", t: "ここ、近道ですか？", e: "default" },
        { s: "sumika", t: "少し遠回りです。でも、昼も日陰が続きますので。……わたくしは、この道が好きなのです。", e: "smile" }
      ],
      get "4"() {
        return [
          { s:"narrator", t:"ばさっ。配信席のカメラに、応援旗の裏ばかりが映っている。", bg:"images/story/late/fugaku_stand.webp", action:"旗の端をつかむ", interlude:"fanFlag" },
          { s:"mob_fan", name:typeof window!=="undefined"&&typeof state!=="undefined"&&window.GrandClock?.selected(state.player)?.id==="fan"?"大時計で見た、旗の人":"旗の人", img:"images/cast/stand/mob_fan.webp", side:"left", t:"フガクーっ！　最後の坂、よく踏ん張ったなあ！", fx:"hop" },
          { s:"mimi", t:"……フガク。今のひと言で、わたしもあの坂を見たくなりました。", e:"smile" },
          { s:"makura", t:"ばっちり。あたしはマクラ。今の一言、もう一回聞きたいな。", exit:["mob_fan"], e:"happy" },
          { s:"mimi", t:"ミミです。……もう撮ってます？", e:"panic" },
          { s:"makura", t:"まだ。声だけ録ってみない？　配信じゃなくて、ここで一緒に聞く練習。", e:"default" },
          { s:"mimi", t:"顔は映さないで、出す前には聞かせてください。それなら、やってみたいです。", e:"smile" },
          { s:"makura", t:"了解。聞いて嫌なら消そう。カメラは旗へ、マイクだけこっち。", e:"smile", action:"●　録音を始める" },
          { s:"mimi", t:"この子が勝つかは、まだわかりません。でも、次に走るとき、最後まで見ていたいです。", e:"default", folio:"firstTake", place:"録音　１本目" },
          { s:"makura", t:"……はい、止めた。どうして最後まで？", e:"default" },
          { s:"mimi", t:"先頭じゃなくなったら、名前まで見えなくなるのは、いやなので。", e:"default" },
          { s:"makura", t:"そっか。あたし、先頭を追って旗までひっくり返してたな。", e:"default" },
          { s:"mimi", t:"もう一度いいですか。今度は名前から言いたいです。勝つって約束は、できないけど。", e:"smile" },
          { s:"makura", t:"よし、二本目！　名前は一番前、息継ぎはそのあと！……急がなくていい、合図はミミちゃんから。", e:"happy", action:"呼びたい子がいます！", interlude:"nameFirst" },
          { s:"makura", t:"耳、びりびりした……！　録音はここまで。次は、その子の走り、あたしのカメラで撮ってみる？", e:"smile", bg:"images/bg/studio.webp" }
      ]; },
      get "5"() {
        var seen = typeof castStrangerSeen === "function" && castStrangerSeen();
        const memory = [], player = typeof state !== "undefined" && state.player;
        const post = player && typeof makuraPostReviewed === "function" && makuraPostReviewed(player)
          ? makuraPostSubject(player.makuraPostMemory, player) : null;
        const subject = post && !["text","camera"].includes(post.kind) ? "「" + post.name + "」の投稿" : "ミミちゃんの投稿";
        // 手帖か記事に残った購入だけを回想する。遭遇しただけなら、走りを言い当てるところは初めて見る。
        const heard = !player?.flags?._chapter_intro_5 && !!(
          player?.readingNotes?.some(n=>n?.oracleDragonId && n.selections?.some(d=>d.dragonId===n.oracleDragonId && d.rank===1)) ||
          player?.kikoArts?.some(a=>a?.oracleDragonId) || player?.kikoMat?.some(m=>m?.d?.oracleTicket?.oracleDragonId));
        const invited = post?.kind === "dragon" ? subject+"、また返信きたよ。『今度は最後の子まで映して！』だって。"
          : post ? subject+"、また返信きたよ！　ね、次はあの坂から、最後の子まで撮ってみない？"
          : "フガクの旗、坂の下からでも見えたよ！　……惜しかったなあ。最後の子まで映したかった。";
        // The chapter has no dated snapshot. On a replay, today's diary may describe a later outing.
        if (player?.islandLife && !player.flags?._chapter_intro_5 && typeof IslandLifeLoop !== "undefined" && typeof MEALS !== "undefined") {
          const outings = IslandLifeLoop.normalize(player.islandLife);
            const replies = [outings.firstLocalMeal, outings.firstLocalStory, ...outings.history, ...Object.values(outings.conversations)]
            .filter(e => e?.experience?.kind === "meal" && e.completedRace <= (player.completedRaces || 0)
              && player.meals?.eaten?.[e.experience.id] === true)
            .sort((a, b) => Number(b.id.slice(7)) - Number(a.id.slice(7)));
          const reply = replies[0], dish = reply && MEALS.find(m => m.id === reply.experience.id);
          if (dish) {
            const lines = {
              again: ["また、これがいい", "次にあそこへ行ったら、もう一度あれを頼みたい。明日も火を入れてくれるつもりで、そう言ったんだ。"],
              different: ["わたしには、別の方が合いそう", "あのときは、次は何にしようって選べたんです。……お店が閉まったら、献立の前で迷うこともできないんだ。"],
              unsure: ["まだ、決めないでおく", "もう少し考えて、また覗きに行けばいいって思ってました。次に行ったとき、お店がなくなってるかもしれないなんて。"]
            }[reply.opinion];
            memory.push({ s: "narrator", t: "ミミは自分の手帖を開いた。食べた「" + dish.name + "」の欄に、アヤに返したひと言がある。「" + lines[0] + "」。" },
              { s: "mimi", t: lines[1], e: "default" });
          }
        }
        return [
          {s:"makura",t:invited,e:"smile",place:"マクラの配信小屋",bg:"images/bg/studio.webp",action:"カメラを持って、坂の席へ"},
          {s:"celestia",name:seen?"あのお姉さん":"旅の人",t:"ここ、座れるよ！　リュック、どけるね。……あんパン、半分こしよ。",e:"share",react:[{s:"mimi",e:"curious"}],bg:"images/story/late/crowd.webp",place:"第一レース　満員の坂",exit:["makura"]},
          {s:"mimi",t:seen?"あっ、あのときのお姉さん！　今度こそ、お名前を聞いてもいいですか？":"こっちのほうが大きいですよっ？　わたし、予想屋のミミです。お姉さんは？",e:"curious"},
          {s:"celestia",t:"セレスティア・ブラックメテオ。ね、あの緑の翼の子、なんていうの？",e:"smile"},
          {s:"mimi",t:"ロッソですっ。ああっ、もう最後のカーブなのに、まだ六番手！",e:"panic",tableau:"crowd"},
          {s:"celestia",t:"パン、持ってて。両手で応援したいから。{w:300}……その子、一着になるよ。",e:"whisper",bg:"images/story/late/crowd.webp",action:"ここから！？",interlude:"rosso"},

          {s:"mimi",t:heard?"まただ！　前に一着を教えてもらった、あのときも……！":seen?"あのとき言ってた『一着くらいなら視える』って……今のが！？":"ロッソぉっ！{w:300}……えっ、ええっ！？　なんでわかったんですかっ！？",e:"panic",exit:["makura"],bg:"images/story/late/crowd.webp",react:[{s:"celestia",e:"smile"}],place:"決勝線の先"},
          {s:"celestia",t:"ミミちゃん、パンがぺちゃんこ。ふふっ。……あれ？　ロッソ、もう一周するの？",e:"smile",tableau:"celestia_seat"},
          {s:"mob_fan",name:"旗の人",side:"left",img:"images/cast/stand/mob_fan.webp",t:"ミミちゃん、ほら、俺の旗！　振ってみな。向こうの席、見てろよ。",bg:"images/story/late/crowd.webp",exit:["mimi","celestia"],lens:"offerFlag",action:"赤い旗を振る"},
          {s:"mimi",t:"わっ、向こうも！　あっ、ロッソが子どもたちの席の前だけ、うんと低く！",e:"smile",exit:["mob_fan"],lens:"fullFlag",action:"ロッソに手を振る"},
          {s:"celestia",t:"ほんとだ！　赤い帽子の子、目が合ってる！",e:"smile",tableau:"rosso_lap"},
          {s:"mimi",t:"あの……次の一着も、わかるんですか？",e:"default",bg:"images/story/late/crowd.webp"},
          {s:"celestia",t:"うん。誰が先に力尽きて、誰が最後まで残るか。{w:250}これ、一度も外したことないんだ。",interlude:"eye"},
          {s:"mimi",t:"一度も！？　次と、その次も？　……あのっ、先に紙に書いてください！",e:"panic",action:"二枚預かって、ゴールを待つ",interlude:"letters"},

          {s:"mimi",t:"あの大穴のガンドまでっ！　わたしだったら、ぜんぶ賭けちゃいますよ！？",e:"panic",action:"彼女の買い方は？",interlude:"wager"},
          {s:"celestia",t:"どの子が勝つかは視えるよ。でも、どこにいくら賭けるかは、わたしの腕だもん。",e:"smile"},
          {s:"mimi",t:"……明日も、隣に座っていいですか？　パンはわたしが買ってきます！",e:"happy"},

          {s:"makura",t:"ブラックメテオ！？　ミミちゃん、世界最強のギャンブラーとパン食べてたの！？",e:"panic",bg:"images/story/late/crowd.webp",place:"翌日　坂の下の配信席",exit:["celestia","mimi"]},
          {s:"celestia",t:"ね、わたしも中継に入れて。わたしが一着を言ったあと、みんなはミミちゃんに何を聞くかな。",e:"smile",exit:["makura"]},
          {s:"mimi",t:"じゃあ、最後の子まで映してくださいっ。マクラさん、お願いします！",e:"smile",action:"マクラに中継の合図を出す"},
          {s:"makura",t:"六戦、六勝ぉっ！　今の子、八番人気だよ！？　あたし、鳥肌が……！",tableau:"sixth_race",lens:"live",e:"panic",exit:["celestia","mimi"],place:"第六レース　決着"},
          {s:"celestia",t:"あっ、赤い帽子の子だ！　……ミミちゃん、わたしたちも椅子、半分こしよっか。",tableau:"busy_night",exit:["makura"],place:"その晩　満席の夜市"},
          {s:"mimi",t:"一着を聞く人の列、石段の下まで……。あっ！　フガクの旗の人だ！",tableau:"queue_flag",place:"一週間後　祠の石段"},
          {s:"mimi",t:"昨日の練習、見てきましたよっ。今日のわたしの本命は……。",e:"smile",action:"あの人に予想を伝える",interlude:"forecast"},
          {s:"mob_fan",name:"旗の人",img:"images/cast/stand/mob_fan.webp",side:"left",t:"ごめん、俺の番だ。姉さん、一着は？"},
          {s:"celestia",t:"この組なら、ライオウ。……あ、ねえ。今日こそ一緒に坂で……。",exit:["mimi","mob_fan"],e:"sad"},
          {s:"narrator",t:"「ミミちゃん、いつもの席、取っといて！」　赤い旗を渡して、彼は駆けていった。",se:"standBell",action:"旗を預かって、いつもの坂へ",interlude:"cheer"},

          {s:"narrator",t:"返ってきたのは、ミミの声だけだった。",tableau:"empty",bg:"images/story/late/empty.webp",place:"観客席"},
          {s:"celestia",t:"赤い帽子の子、来てないね。みんな、払戻の窓口だ。船にすぐ乗れるように。",e:"empty",bg:"images/story/late/empty.webp",react:[{s:"mimi",e:"listening"}]},
          {s:"mimi",t:"あの、ロッソの隣に描いてあるの、どこの屋台ですか？",e:"listening",tableau:"book",bg:"images/story/late/book.webp",se:"unfold"},
          {s:"celestia",t:"前の島。そこでも一着を教えてたら、賭ける人が減ってね。レース、開けなくなっちゃった。",e:"memory",bg:"images/story/late/empty.webp"},
          {s:"celestia",t:"いつものお店も閉まっちゃった。……お別れ、言えなかったな。",e:"memory"},
          {s:"mimi",t:"……もしこの島でも、サケさんのお店が閉まったら……。",e:"default",action:"屋台の戸を叩く"},
          {s:"narrator",t:"ミミが思い浮かべた帰り道。何度叩いても、返事がない。",se:"shutterKnock",bg:"images/story/late/nightmarket_closed.webp",exit:["mimi","celestia"],place:"ミミの想像　閉まった夜市"},
          {s:"sake_udada",t:"おーい、二人とも！　座って待ってろ。",se:"ladleTap",bg:"images/bg/nightmarket.webp",place:"今夜の屋台"},
          ...memory,
          {s:"celestia",t:"あそこも、熱いスープでね。冷めるまで、お店の人が隣にいてくれたよ。{w:550}……この賭場、壊れないといいな。",e:"empty",exit:["sake_udada"]},
          {s:"mimi",t:"……このお店で、明日も一緒に食べたいです。",e:"listening",action:"赤い旗を返しに、窓口へ",interlude:"stairs"}
        ];
      },
      "ED": [
        { s: "mimi", t: "ふー……。走って、賭けて、食べて。……ぜんぶ、やりきった！", e: "happy", fx: "hop", bg: "images/bg/home_room.webp" },
        { s: "mimi", t: "ここまで来られたのは——みんなの、おかげです。", e: "smile" }
      ]
    },
    chapterIntro: function (ch, cast) {
      var pre = ch && DLG.CHAPTER[ch.id];
      if (pre) return pre.map(function (x) { return Array.isArray(x) ? L(x[0], x[1], x[2]) : x; });
      var who = (cast && cast.key) || "narrator";
      return [L(who, "第" + (ch ? ch.id : "?") + "話「" + (ch ? ch.title : "") + "」"), L("mimi", "……いよいよ、この話だね。", "default")];
    },

    /* ④ ログイン挨拶（その日/セッション初回・節目ボーナスが無い時）------ */
    login: function (p) {
      var h = (new Date()).getHours();
      var hello = (h < 5) ? "こんな時間まで……無理は禁物だよ？"
        : (h < 11) ? "おはようございます！"
        : (h < 17) ? "こんにちは！"
        : (h < 22) ? "こんばんは！"
        : "夜ふかしさん、ようこそ。";
      var body = ["競竜場へようこそ、ミミです！", "いい賭け、見つけられるかな……っ！", "さあ、運命の竜に会いにいこ！"];   // 「今日も」は初回起動で不自然だったので外した
      return [L("mimi", hello + " " + pick(body, h), "smile")];
    },

    /* ⑤' 最後のコインを全部賭けたとき（2026-11-13）。ランク1は賭金の上限が100なので、「のこり100を全部賭ける」は
       大勝負（賭金500以上）に入らず、いちばん貧乏な勝負どころでミミが何も言わなかった。
       w＝賭けた額（＝それまでの全財産）。n＝これまでに無心した回数（回数で言い方が変わる）。ミミは反応するだけ。 */
    preRaceAllIn: function (bet, n) {
      var w = (bet && bet.wager) || 0;
      var c = (typeof fmtCoins === "function") ? fmtCoins(w) : String(w);
      var sets = [
        [{ s: "mimi", t: "こ、これが、最後の" + c + "コインです……っ。", e: "panic" }, L("mimi", "お願い……当たって……！", "default")],
        [{ s: "mimi", t: "お財布、これで、からっぽです……！", e: "panic" }, L("mimi", "竜さん、たのみますっ……！", "default")],
        [{ s: "mimi", t: "ぜ、全財産です。……ぜんぶ、です。", e: "panic" }, L("mimi", "い、いきますっ！", "happy")]
      ];
      return sets[(n || 0) % sets.length];
    },

    /* ⑤" この一戦で財布が空になったときの、結果画面のミミの一言（2026-11-13）。n＝これまでに無心した回数。
       いつもの外れの感想（recap_engine.js buildMimiRecap）は財布を見ていないので、すっからかんになった一戦でも
       「今日のは読めないって。」のような、ふつうの外れと同じ一言だった。ミミは反応するだけ。 */
    bustLine: function (n) {
      if (!n) return "……あれ。お財布、からっぽです。……からっぽ、ですね……？";
      if (n === 1) return "ま、また、からっぽに……。が、学習しないうさぎで、すみません……っ。";
      var more = [
        "ぜ、ぜんぶ竜に預けました。……返ってきませんでした。",
        "お財布をふっても、音がしません……。ちゃりん、とも……。",
        "お財布さん……また、しばらく会えませんね……。"
      ];
      return more[(n - 2) % more.length];
    },

    /* ⑤ レース直前の煽り（出走の瞬間・短く）-------------------------- */
    preRace: function (race, bet) {
      var w = (bet && bet.wager) || 0;
      const p = typeof state !== "undefined" && state.player;
      if (p && !p.completedRaces && bet?.selections?.length) {
        const id = p.firstFlight?.id;
        if (id && bet.selections.includes(id)) {
          if (id === "rosso") return [L("mimi", "ロッソ！　あの曲がり方、もう一度見せてくださいっ！", "happy")];
          if (id === "rubel") return [L("mimi", "ルベル！　朝に見上げたときより、ずっと近い……！", "happy")];
        }
        if (id) return [L("mimi", "あっ、朝の子もいる……！　目が二つじゃ足りないですっ！", "panic")];
        return [L("mimi", "行けーっ！　……わっ、もう声が出ちゃいました！", "happy")];
      }
      // 大勝負は3通り（走った数で回す）。以前は1通りだけで、大きく張る人は毎回同じ二言を送っていた。
      if (w >= 500) {
        var big = [
          [L("mimi", "大勝負……！ 心臓が口から出そう。", "panic"), L("mimi", "でも、いくっ！", "happy")],
          [L("mimi", "こ、こんなに賭けちゃいました……！", "panic"), L("mimi", "も、もう千切っちゃったので、いきますっ！", "happy")],
          [L("mimi", "手が、ふるえてます……っ。", "panic"), L("mimi", "お願い、走って……！", "default")]
        ];
        var n = 0; try { n = (state.player.completedRaces || 0); } catch (e) {}
        return big[n % big.length];
      }
      var sets = [
        [L("mimi", "いっけぇ〜っ！", "happy")],
        [L("announcer", "さあ、出走の刻ですっ！"), L("mimi", "お願い、前に出て……！", "happy")],
        [L("mimi", "どきどき……当たれ、当たれっ！", "default")],
        [L("mimi", "さあ、どんな走りを見せてくれますかっ？", "happy")]
      ];
      return pick(sets, w + ((race && race.rank) || 0));
    }
  };

  global.DLG = DLG;

  // 顧問のフル立ち絵をVNセリフに登録。★表情オブジェクト形式（NARRATIVE_DESIGN §4）＝
  // stand/<k>_<expr>.webp を置くだけで自動で表情差分が効く（欠損は default→絵文字へ多段フォールバック）。
  // 生成すべき表情の一覧と指示は docs/CAST_ART_BRIEF.md。
  if (global.Dialogue && global.Dialogue.registerCast) {
    ["sake", "mizu", "sumika", "makura", "celestia"].forEach(function (k) {
      var base = "images/cast/stand/" + k;
      global.Dialogue.registerCast(k, { img: {
        default: base + ".webp",
        smile: base + "_smile.webp",
        happy: base + "_happy.webp",
        panic: base + "_panic.webp",
        think: base + "_think.webp",       // ミズ思案 ほか（CAST_ART_BRIEF §1・欠損はdefaultへFB）
        serious: base + "_serious.webp",   // スミカ眼光・セレスティア神性
        sad: base + "_sad.webp"            // セレスティア憂い
      } });
    });
  }
})(window);
