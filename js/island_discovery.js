// Island fieldwork: authored clues, revisable hypotheses, and remembered places.
// Pure metadata only. No construction, money, race, clock, or random outcomes.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.IslandDiscovery = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const copy = x => JSON.parse(JSON.stringify(x));
  const stories = typeof module === "object" && module.exports ? require("./island_discovery_stories.js") : typeof IslandDiscoveryStories !== "undefined" ? IslandDiscoveryStories : {observations:[],cases:[],companions:{}};
  const company = id => id && id !== 'solo' && Object.hasOwn(stories.companions,id) ? id : null;
  const SPOTS = {
    market: "霧待ち市場", tanada: "ルミナの棚田", uroko: "ウロコトロ温泉郷", mistra: "ミストラ湾",
    ryusha: "竜舎林", kazami_yagura: "風見の櫓", tsubasa_dana: "翼竜の岩棚", ryu_mizunomi: "竜の水のみ場",
    furununo: "夜市の古布屋", shiranami: "白波の鳥居浜", ohzuba: "大翼通り", rondo: "ロンド元宮",
    tsubo_roji: "赤土の壺小路", kirimina: "霧港", mall: "崑崙ショッピングモール", hoshiuo:"ホシウオ村",
    neko_tsuji:"猫の辻", ashiyu_dori:"足湯の小路", amazake_chaya:"甘酒だんご茶屋", ennichi:"縁日・屋台広場", racecourse:"中央聖龍レース場",
    gelato:"ファイヤマンゴー・ジェラテリア", mango:"ファイヤマンゴー火山果樹園", kissaten:"湾岸レトロ喫茶 みすと", hotel:"夕凪ホテル通り", makemeshi:"負け飯屋台"
  };
  const OBS = [
    { id: "water_jars", spotId: "market", title: "水甕についた、小さな札", body: "どの屋台の甕にも、青い雫の木札。裏に、手入れの日付がある。『朝、田んぼの上から運んで来るんだよ』" },
    { id: "water_fork", spotId: "tanada", title: "田に入る前に、分かれる水", body: "水路がふた筋。片方は田の中、片方は木の覆いの下へ。あぜ道に続く野の竜の通り道には、柵がない。" },
    { id: "dragon_carry", spotId: "ryusha", title: "食べずに運ぶ、ひと口", body: "魚を一匹くわえて飛んだ。戻って来たとき、口は空っぽ。また一匹くわえて、同じ方へ。なぜここで食べないんだろう？" },
    { id: "wind_return", spotId: "kazami_yagura", title: "上を向く布、岩陰へ消える影", body: "赤い布がふわっと持ち上がる。風に乗った翼竜が、崖の先を通り過ぎて岩陰に消えた。しばらくすると、また同じ影が戻ってくる。" },
    { id: "rest_ledger", spotId: "ryusha", title: "勝った日にも、休む日にも", body: "世話係が開いたのは、走らない日の帳面。『水が近い』『大雨の日は高い所へ逃げられる』。眠っている竜の絵に、丸がついていた。" },
    { id: "cloth_marks", spotId: "furununo", title: "飾りにしては、不揃いな線", body: "藍色の布に金の横糸。その一本に、小さな舟が浮いている。裏返すと『満ちるまで待つ』。店主に頼んで写しを取った。" },
    { id: "gate_seaward", spotId: "shiranami", title: "港を向いていない鳥居", body: "沖を向いた鳥居のそばの岩に、横の刻みが四つ。下の方だけ、波に洗われてつやつやしている。" },
    { id: "vinegar_crates", spotId: "tsubo_roji", title: "売れなかった実の、次の行先", body: "棚に丸い跡だけ残っている。『形の悪い実だって、うまい酢になるよ。ほら、もう出来てる。あとは瓶が来ればなあ』" },
    { id: "return_cargo", spotId: "kirimina", title: "行きの荷と、帰りの荷", body: "赤い蝋で封をした果実酢の隣に、形がばらばらの空瓶。木札の裏に『未受領』。これは、誰が取りに来るんだろう？" }
  ];
  // 一枚の組写真を実際の場所ごとに切り出す。巣と休養地の全景は見つけた後まで出さない。
  const scenes = {
    water_jars:["harbor",0,"青い雫の印"], water_fork:["harbor",1,"木の覆いと田の水路"],
    vinegar_crates:["harbor",2,"瓶を待つ工房"], return_cargo:["harbor",3,"港の未受領の箱"],
    dragon_carry:["cliff",0,"魚を運ぶ翼竜"], wind_return:["cliff",1,"岩陰に消える影"],
    cloth_marks:["cliff",2,"舟の刺繍"], gate_seaward:["cliff",3,"濡れた四つの刻み"],
    rest_ledger:["rest",0,"休む日の帳面"]
  };
  for (const o of OBS) {
    const [file,i,summary]=scenes[o.id];
    o.short=summary;
    o.closeup={image:"images/konron/discovery/clues_"+file+".webp",position:(i%2?"100%":"0%")+" "+(i>1?"100%":"0%"),size:"201% 201%"};
  }
  const method = (id, label) => ({ id, label });
  const hypothesis = (id, label, reason, spotId, methods, correct, feedback) => ({ id, label, reason, spotId, methods, correct: !!correct, feedback });
  const CASES = [
    {
      id: "water", title: "屋台の水は、どこを通る？", question: "川があるだけで、街の飲み水は足りるだろうか。田の水と飲み水を分ける場所を探したい。", evidence: ["water_jars", "water_fork"],
      hypotheses: [
        hypothesis("upstream", "田へ入る前の分かれ道を追う", "甕の札と、覆いのある別水路がつながるのでは。", "tanada", [method("trace", "覆いの水路と、手入れの札をたどる"), method("clear", "雨の後の濁りと、田へ入る流れを比べる")], true),
        hypothesis("hot", "温泉の湯を街へ配っている", "温かい水なら、煮沸の手間が省けるかもしれない。", "uroko", [method("trace", "湯の行先を湯守に聞く"), method("clear", "澄んだ湯の見た目を確かめる")], false, "湯守は足湯へ続く溝を指した。これは入浴後の湯を下へ返す流れで、飲み水の甕の札とは別。温かさや透明さだけでは、飲めるかは確かめられない。"),
        hypothesis("bay", "湾で水を汲んで街へ運ぶ", "街から近く、舟でまとめて運べそうだ。", "mistra", [method("trace", "舟の水桶の仕入れ先を聞く"), method("clear", "干潮の水際を眺める")], false, "舟の人は『水桶は出航前に陸で満たす』と言う。目の前の湾は潮の水だ。運びやすい場所と、水を整える場所は同じとは限らない。")
      ], method: "trace", incomplete: "雨で濁った水を田へ回す小さな堰が見えた。農業用の流れはわかったが、屋台へ運ぶ水の手入れはまだ説明できない。甕と同じ札が、別水路の先にないか追ってみよう。",
      finding: { title: "田の上の、共同配水小屋", kind: "waterworks", spotId: "tanada", image: "images/konron/discovery/waterworks.webp", body: "覆いの水路の先に、沈める槽、ろ過床、手入れを記す札と配水の小屋があった。田へ流す水とは別に、担当の人が水を確かめて街へ送っている。市場の一杯を支えていたのは、滝だけではなく、この毎日の仕事だった。", reply: "水番の人は札を掛け直した。『みんなには、水が来るのが当たり前でいてほしいんだ。明日も、あの屋台へ届けるよ』" },
      plans: [{ id:"care", label:"水番の引き継ぎ帳", detail:"初めての人も水を見分けられるように、雨上がりの色を絵で残しませんか？", investment:"public",
        reader:{by:"棚田の水番",back:"絵なら、字を習い始めたうちの子も読めるなあ。足湯の管を見ている人にも教えたいよ。",lead:"ashiyu_pipe"} }, { id:"route", label:"雨の日の運び道", detail:"甕を下ろせる台が、橋の両端にあったらどうでしょう？", investment:"infra",
        reader:{by:"市場の運び手",back:"台は腰の高さがいい！　霧港で箱を渡す人も、いちいち屈むのが辛いって。",lead:"return_cargo"} }]
    },
    {
      id: "nest", title: "あの魚は、誰のところへ？", question: "餌を運ぶ翼竜は、どこへ帰るのだろう。水場で集まる姿と、巣へ戻る姿を見分けたい。", evidence: ["dragon_carry", "wind_return"],
      hypotheses: [
        hypothesis("ledge", "風を避ける岩棚の奥に巣がある", "餌を持つ往路と、空の口の復路が重なる場所を見たい。", "tsubasa_dana", [method("wait", "縄の手前で、往復する先を待つ"), method("feather", "岩棚に残る羽と、足跡の向きを読む")], true),
        hypothesis("water", "水のみ場が、そのまま巣になっている", "竜が繰り返し集まる場所なら、帰る場所かもしれない。", "ryu_mizunomi", [method("wait", "向こう岸から、飲み終えた後を待つ"), method("feather", "足跡の数を比べる")], false, "竜たちは飲み終えると、別々の方向へ去った。通う場所ではあっても、この観察では巣とは言えない。餌をくわえたまま帰る一頭の行先を追おう。"),
        hypothesis("tower", "風見の櫓の真下に巣がある", "翼がよく見える場所だから、近くに寝床があるのでは。", "kazami_yagura", [method("wait", "櫓から、影が止まるか見届ける"), method("feather", "吹き流しに絡んだ羽を眺める")], false, "櫓の下は強い上昇風の通り道で、影は止まらず高度を上げた。羽が落ちていても、巣の証拠にはならない。岩陰へ消えた先がまだ残っている。")
      ], method: "wait", incomplete: "羽は休憩や通過でも落ちる。縄を越えずに待つと、魚を運ぶ一頭がどこで止まるか見分けられそうだ。",
      finding: { title: "縄の向こう、帰るための岩棚", kind: "nest", spotId: "tsubasa_dana", image: "images/konron/spots/tsubasa_dana.webp", body: "見物道の縄の手前で待つと、餌を持つ一頭が岩陰で止まり、小さな首が二つ伸びた。休憩する表の棚のさらに奥に、巣があった。近寄らずに見つけたからこそ、親竜はいつもの往復を続けている。", reply: "見物道の手入れをする人が、声を落とした。『ここからでも見つけたんだね。なら、あの縄の意味も一緒に覚えていて』" },
      plans: [{ id:"quiet", label:"親竜に道をあける", detail:"あの縄の手前に、魚を運ぶ親竜の絵をつけたいです。", investment:"dragon",
        reader:{by:"竜舎の餌番",back:"いいね。口いっぱいにして飛ぶとこなら、うちの林からもよく見えるよ。足もとの古い柵には気をつけてね。",lead:"old_fence"} }, { id:"watch", label:"親子を遠くから見る席", detail:"岩棚まで登らずに、風見の櫓から親子を見守れませんか？", investment:"public",
        reader:{by:"風見の櫓の番人",back:"飛び立つ前までよく見えるよ。ここに引っかかってた、ちょっと変わった羽も見ていくかい？",lead:"trace_quill"} }]
    },
    {
      id: "pasture", title: "走らない日も、竜の居場所は？", question: "草、水、雨を避ける場所。野の竜の道や人の田を奪わず、休める土地を見つけたい。", evidence: ["water_fork", "rest_ledger"],
      hypotheses: [
        hypothesis("bank", "水場の人側にある、高い草地を調べる", "水から少し離れた高みなら、通り道を残せるかもしれない。", "ryu_mizunomi", [method("paths", "水際・高み・竜の通り道を見比べる"), method("grass", "草丈と踏み跡から、土地の使われ方を読む")], true),
        hypothesis("rice", "棚田のいちばん上を囲えばよい", "水も餌もあり、竜が食べに来る場所だ。", "tanada", [method("paths", "誰が使う一枚か、田の人に聞く"), method("grass", "広さと水の近さを測る")], false, "そこは野の竜のために刈らずに残す一枚だった。柵で囲えば、今まで来られた竜を締め出してしまう。空いて見える土地にも、すでに役割がある。"),
        hypothesis("cliff", "見晴らしのよい岩棚を牧場にする", "人の建物が少ないので、広く使えそうだ。", "tsubasa_dana", [method("paths", "足場と、竜が出入りする道を見る"), method("grass", "見物道から広さを眺める")], false, "岩棚は翼で出入りする竜のための場所で、水や退避路も揃わない。見物道の外を空地として扱うのは違う。地上で休む竜の条件に戻ろう。")
      ], method: "paths", incomplete: "草丈の低い帯に、竜が繰り返し通る跡があった。空き地ではなく使われている土地だとわかったが、大雨の時にどこへ逃げるかはまだ見えない。水際と高い場所の間を見比べたい。",
      finding: { title: "水場を塞がない、牧場の候補地", kind: "pasture_candidate", spotId: "ryu_mizunomi", image: "images/konron/spots/ryu_mizunomi.webp", body: "牧場の候補は、手前の小高い草地。大雨の日も水に浸からず、野の竜が林から水を飲みにくる道も、まっすぐ残せる。", reply: "世話係は図の空白を指した。『ここを空けておけば、野の子も水へ来られる。何を建てるかだけじゃなく、残す道まで考えてくれたんだね』" },
      built: { title: "牧場のために残す、水場への道", kind: "pasture_route", body: "今ある牧場のまわりを歩いた。竜が雨をしのげる草地を描いて、林から水場までの道を白く残した。図にするとよくわかる。野の竜も、ここを使っている。" },
      plans: [{ id:"rest", label:"雨をしのげる草地", detail:"雨宿りする場所は、竜が水を飲みにいく道をあけて選びたいです。", investment:"dragon",
        reader:{by:"竜舎の世話係",back:"水場まで歩いてみると、途中で立ち止まる子がいるんだよね。足跡、見かけなかった？",lead:"trace_toes"} }, { id:"feed", label:"田んぼと牧草の水分け", detail:"田に水を引く時間を聞いてから、牧草に水をやる時刻を決めませんか？", investment:"industry",
        reader:{by:"棚田の水番",back:"今度、朝いちばんの水を流す時においで。市場の甕に下げる札も、ここで書くんだよ。",lead:"water_jars"} }]
    },
    {
      id: "history", title: "古い印は、何を待っていた？", question: "古布の線と、沖を向く鳥居。神秘と決めつける前に、暮らしの中で確かめられる跡を探す。", evidence: ["cloth_marks", "gate_seaward"],
      hypotheses: [
        hypothesis("shore", "浜の印は、潮を待つ暮らしの記録", "布の『満ちるまで』と護岸の高さが対応するのでは。", "shiranami", [method("compare", "潮の濡れ跡の高さと、布の線を比べる"), method("shape", "石の刻みと、布の模様を写し取る")], true),
        hypothesis("street", "新しい街の区画を測った印", "線がいくつもあるので、道の幅を示す図かもしれない。", "ohzuba", [method("compare", "通りの目地と古布の間隔を比べる"), method("shape", "翼形の飾りを探す")], false, "通りの目地は等間隔だが、布の横線はそうではなかった。新しい街の飾りに似ていても、同じ使い道とは言えない。『満ちるまで』の言葉が説明できずに残る。"),
        hypothesis("palace", "古布の印は、元宮の儀礼に関わる", "祭祀布に残る印なら、島の始まりの作法かもしれない。", "rondo", [method("compare", "参道の公開遠景と、写しを比べる"), method("shape", "霧の向こうに似た輪郭を探す")], false, "遠景だけでは、布の線を祭壇の図と結びつけられない。立入りはここまで。古いという理由だけで聖物と決めず、実際に照合できる浜の跡へ戻ろう。")
      ], method: "compare", incomplete: "写しには、同じ幅ではない線が残った。形の対応はあるが、なぜ高さが違うのかはまだ不明だ。石の濡れ跡と『満ちるまで』の言葉を合わせると、用途まで読めるだろうか。",
      finding: { title: "観光の前からあった、潮待ちの目印", kind: "shore_history", spotId: "shiranami", image: "images/konron/spots/furununo.webp", body: "刺繍の舟まで潮が来たら、岸に寄せられる。布を浜の刻みに重ねたら、古布屋で聞いた「満ちるまで」の意味がわかった。", reply: "店主は古布をたたみ直した。『きれいな柄、で終わらなかったね。明日はこの布の隣に、その潮の話も置いておこう』" },
      plans: [{ id:"record", label:"浜で読める潮の暦", detail:"浜の刻みに舟の絵を添えて、潮の待ち方を伝えたいです。", investment:"public",
        reader:{by:"霧港の舟乗り",back:"沖からでも読めると助かる。霧に隠れちまった日は、目を閉じて耳を澄ますんだ。",lead:"bell_harbor"} }, { id:"craft", label:"潮待ちの柄を繕う店", detail:"糸を選びながら、浜でこの布を使った人の話を聞いてみたいです。", investment:"commerce",
        reader:{by:"夜市の古布屋",back:"うちの戸棚には、もうひとつ舟乗りの話があるよ。丸い道具の写し、見たことあるかい？",lead:"ring_rubbing"} }]
    },
    {
      id: "trade", title: "島にあるもの、島に足りないもの", question: "名産を作れても、外へ届けられるとは限らない。港の行きと帰りに、何が積まれているのだろう。", evidence: ["vinegar_crates", "return_cargo"],
      hypotheses: [
        hypothesis("roundtrip", "港で瓶の受け渡しが止まっている", "港にある瓶が、工房で使える瓶とは限らない。未受領の札の行先を追いたい。", "kirimina", [method("labels", "入出荷札と、戻り瓶の分類・受渡し先を照合する"), method("count", "積荷の量と、戻った空箱の数を比べる")], true),
        hypothesis("all_local", "島に入ってくる瓶が足りない", "注文があるのに器が足りないなら、外の窯元から多く仕入れるのが先では。", "tsubo_roji", [method("labels", "注文に必要な瓶と、職人の受取帳を照合する"), method("count", "空瓶待ちの注文数と、入荷予定を比べる")], false, "新しい瓶が必要な注文と、回収瓶を使える注文。戻った瓶の受取欄が空白だ。『この分はもう港にあるよ』。輸入を増やすだけでは届かない。"),
        hypothesis("retail", "売場で空瓶を集めれば足りる", "お客さんが飲んだ後の瓶は、どこへ戻る？", "mall", [method("labels", "売場の入荷票と空瓶の返却先を聞く"), method("count", "陳列棚の広さを比べる")], false, "『うちでも毎朝、空瓶を出してるよ』。店の人が指した返却先は、工房ではなく霧港だった。")
      ], method: "labels", incomplete: "空瓶はあるが、形も返し先も揃っていなかった。箱の数だけでは、今どの工房で使えるかはわからない。新しい瓶、戻り瓶、送り出す品の札と受渡し先を並べてみたい。",
      finding: { title: "港の裏側を巡る、空瓶と果実酢", kind: "trade_route", spotId: "kirimina", image: "images/konron/discovery/cargo_exchange.webp", body: "新しい瓶が要るのは一部だけ。工房が待っていたのは、お店から戻って、ほかの形の瓶と同じ箱に入ったままの空き瓶だった。ここで仕分けたら、次は果実酢を詰めて海を渡る。", reply: "荷役の人は、まだ渡せていない箱に目をやった。『港に着いたら終わりじゃないんだね。あの工房の手に届くまでが、この荷の続きなんだ』" },
      plans: [{ id:"harbor", label:"工房ごとの返却箱", detail:"空き瓶を下ろす時、届け先ごとに箱を分けたらどうでしょう？", investment:"infra",
        reader:{by:"霧港の荷役",back:"箱の横にも印を頼むよ。夕方の鐘が鳴るころは、箱を背丈まで積むからさ。",lead:"bell_harbor"} }, { id:"makers", label:"瓶の口を測る型紙", detail:"どの瓶が使えるか、工房と同じ型紙でお店でも測れませんか？", investment:"industry",
        reader:{by:"果実酢の仕込み係",back:"ああ、それなら瓶を送り返さなくて済むね。ジェラート屋も、実が届く箱に目印をつけてたよ。",lead:"mango_box"} }]
    }
  ];
  OBS.push(...stories.observations);
  CASES.push(...stories.cases);
  const caseOf = id => CASES.find(c => c.id === id);
  const obsOf = id => OBS.find(o => o.id === id);
  const hypOf = (c, id) => c && c.hypotheses.find(h => h.id === id);
  const ctxOf = raw => ({ enabled: !!(raw && raw.enabled === true), openSpots: raw && Array.isArray(raw.openSpots) ? Object.keys(SPOTS).filter(id => raw.openSpots.includes(id)) : [], currentSpotId: raw && Object.hasOwn(SPOTS, raw.currentSpotId) ? raw.currentSpotId : null, dragonLevel: raw && Number.isInteger(raw.dragonLevel) ? Math.max(0, Math.min(8, raw.dragonLevel)) : 0, companionId: company(raw && raw.companionId) && Array.isArray(raw.availableCompanions) && raw.availableCompanions.includes(raw.companionId) ? raw.companionId : null });
  const validEvidence = (ids, c, held) => Array.isArray(ids) && ids.length === 2 && new Set(ids).size === 2 && ids.every(id => c.evidence.includes(id) && held.includes(id));
  function normalize(raw) {
    const r = raw && raw.version === 1 ? raw : {};
    const state = { version: 1, evidence: OBS.filter(o => Array.isArray(r.evidence) && r.evidence.includes(o.id)).map(o => o.id), selected: {}, attempts: {}, toolUse:{}, findings: {}, plans: {}, notice: null };
    for (const c of CASES) {
      const s = r.selected && r.selected[c.id], h = hypOf(c, s && s.hypothesisId);
      if (h && validEvidence(s.evidenceIds, c, state.evidence)) state.selected[c.id] = { hypothesisId: h.id, evidenceIds: s.evidenceIds.slice() };
      const seen = new Set();
      state.attempts[c.id] = (r.attempts && Array.isArray(r.attempts[c.id]) ? r.attempts[c.id] : []).filter(a => {
        const ah = hypOf(c, a && a.hypothesisId), key = a && a.hypothesisId + ":" + a.methodId;
        return ah && ah.methods.some(m => m.id === a.methodId) && !seen.has(key) && seen.add(key);
      }).map(a => ({ hypothesisId: a.hypothesisId, methodId: a.methodId }));
      const proof=state.attempts[c.id].some(a=>hypOf(c,a.hypothesisId).correct&&a.methodId===c.method)&&validEvidence(c.evidence,c,state.evidence);
      if(c.practice&&proof){const u=r.toolUse&&r.toolUse[c.id]||{},ids=c.practice.choices.map(a=>a.id),tried=ids.filter(id=>Array.isArray(u.tried)&&u.tried.includes(id));state.toolUse[c.id]={tried,lastAction:tried.includes(u.lastAction)?u.lastAction:null,...(tried.includes(c.practice.success)?{successfulCompanionId:company(u.successfulCompanionId)}:{})};}
      const f = r.findings && r.findings[c.id], fh = hypOf(c, f && f.hypothesisId);
      if (fh && fh.correct && validEvidence(f.evidenceIds, c, state.evidence) && state.attempts[c.id].some(a => a.hypothesisId === fh.id && a.methodId === c.method) && (!f.toolConfirmed||c.practice&&state.toolUse[c.id]?.tried.includes(c.practice.success))) {
        const kind = c.id === "pasture" && f.kind === "pasture_route" ? "pasture_route" : c.finding.kind;
        state.findings[c.id] = { id: c.id, hypothesisId: fh.id, evidenceIds: f.evidenceIds.slice(), kind, companionId: company(f.companionId) };
        if(f.toolConfirmed)state.findings[c.id].toolConfirmed=true;
        const plan = c.plans.find(p => r.plans && p.id === r.plans[c.id]);
        if (plan) state.plans[c.id] = plan.id;
      }
    }
    // Notices are derived from whitelisted actions, never arbitrary save text.
    if (r.notice && ["observation", "proposal", "inspection", "plan", "practice"].includes(r.notice.type)) {
      if (r.notice.type === "observation" && state.evidence.includes(r.notice.id)) state.notice = { type: "observation", id: r.notice.id };
      const c = caseOf(r.notice.id);
      if(c&&r.notice.type==='practice'&&state.toolUse[c.id])state.notice={type:'practice',id:c.id};
      if (c && ((r.notice.type === "proposal" && state.selected[c.id]) || (r.notice.type === "plan" && state.plans[c.id]))) state.notice = { type: r.notice.type, id: c.id };
      if (c && r.notice.type === "inspection" && state.attempts[c.id].some(a => a.hypothesisId === r.notice.hypothesisId && a.methodId === r.notice.methodId)) {
        const result = inspectionResult(c, hypOf(c, r.notice.hypothesisId), r.notice.methodId);
        if (result.outcome !== "found" || state.findings[c.id]) state.notice = { type: "inspection", id: c.id, hypothesisId: r.notice.hypothesisId, methodId: r.notice.methodId };
      }
    }
    return state;
  }
  function observe(raw, observationId, ctx) {
    const s = normalize(raw), c = ctxOf(ctx), o = obsOf(observationId);
    if (!c.enabled || !o || c.currentSpotId !== o.spotId || !c.openSpots.includes(o.spotId)) return s;
    if (!s.evidence.includes(o.id)) s.evidence.push(o.id);
    s.notice = { type: "observation", id: o.id };
    return s;
  }
  function propose(raw, caseId, hypothesisId, evidenceIds, ctx) {
    const s = normalize(raw), cx = ctxOf(ctx), c = caseOf(caseId), h = hypOf(c, hypothesisId);
    if (!cx.enabled || !h || (h.archived && s.selected[c.id]?.hypothesisId !== h.id && !s.attempts[c.id].some(a => a.hypothesisId === h.id)) || !cx.openSpots.includes(h.spotId) || !validEvidence(evidenceIds, c, s.evidence)) return s;
    s.selected[c.id] = { hypothesisId: h.id, evidenceIds: evidenceIds.slice() };
    s.notice = { type: "proposal", id: c.id };
    return s;
  }
  function study(c,h) { return stories.studies?.[c.id+"."+h.id]; }
  // 調べる前に見せるのは自分の手帖の写真と、できることだけ。答えは試してから返す。
  function inspectionPreview(c,h) {
    const probe=study(c,h);
    if(!probe)return;
    const tools=h.methods.map(m=>({id:m.id,evidenceId:c.evidence[probe[m.id].clue],action:probe[m.id].action}));
    return {question:probe.question,tools};
  }
  function inspectionResult(c, h, methodId) {
    const record=study(c,h)?.[methodId];
    if(!h.correct && record)return {outcome:"refuted",title:record.title,body:record.body};
    if (!h.correct) return { outcome: "refuted", title: c.id === "trade" && h.id === "all_local" ? "一部は説明できた。では、戻った瓶は？" : "この場所では、説明が合わなかった", body: h.feedback };
    if (methodId !== c.method) return { outcome: "inconclusive", title: h.frames ? "印を付けた時、動いたのは……" : "まだ、確かめきれていない", body: h.results?.[methodId] || c.incomplete };
    return { outcome: "found", title: "手掛かりが、ひとつの場所につながった", body: "見つけた場所と、その場所を支える人の話を記録した。" };
  }
  function inspect(raw, caseId, methodId, ctx) {
    const s = normalize(raw), cx = ctxOf(ctx), c = caseOf(caseId), selected = c && s.selected[c.id], h = hypOf(c, selected && selected.hypothesisId);
    if (!cx.enabled || !h || cx.currentSpotId !== h.spotId || !cx.openSpots.includes(h.spotId) || !h.methods.some(m => m.id === methodId)) return s;
    if (c.id === 'dragon_trace' && s.findings[c.id]) return s;
    if (!s.attempts[c.id].some(a => a.hypothesisId === h.id && a.methodId === methodId)) s.attempts[c.id].push({ hypothesisId: h.id, methodId });
    if (inspectionResult(c, h, methodId).outcome === "found" && c.practice && !s.findings[c.id]) {s.toolUse[c.id]=s.toolUse[c.id]||{tried:[],lastAction:null};s.notice={type:'practice',id:c.id};return s;}
    if (inspectionResult(c, h, methodId).outcome === "found" && c.practice && s.findings[c.id]) {s.notice={type:'inspection',id:c.id,hypothesisId:h.id,methodId};return s;}
    if (inspectionResult(c, h, methodId).outcome === "found") s.findings[c.id] = { id: c.id, hypothesisId: h.id, evidenceIds: selected.evidenceIds.slice(), kind: c.id === "pasture" && (cx.dragonLevel >= 4 || s.findings[c.id] && s.findings[c.id].kind === "pasture_route") ? "pasture_route" : c.finding.kind, companionId: s.findings[c.id] ? s.findings[c.id].companionId : cx.companionId };
    s.notice = { type: "inspection", id: c.id, hypothesisId: h.id, methodId };
    return s;
  }
  function tryTool(raw,caseId,actionId,ctx){
    const s=normalize(raw),cx=ctxOf(ctx),c=caseOf(caseId);
    if(!cx.enabled||!c?.practice||!s.toolUse[c.id]||s.findings[c.id]||cx.currentSpotId!==c.finding.spotId||!cx.openSpots.includes(c.finding.spotId)||!c.practice.choices.some(a=>a.id===actionId))return s;
    const u=s.toolUse[c.id];
    if(actionId===c.practice.success&&!u.tried.includes(actionId))u.successfulCompanionId=cx.companionId;
    if(!u.tried.includes(actionId))u.tried.push(actionId);
    u.lastAction=actionId;s.notice={type:'practice',id:c.id};return normalize(s);
  }
  function acceptKeepsake(raw,caseId,ctx){
    const s=normalize(raw),cx=ctxOf(ctx),c=caseOf(caseId);
    if(!cx.enabled||!c?.practice||s.findings[c.id]||!s.toolUse[c.id]?.tried.includes(c.practice.success)||cx.currentSpotId!==c.finding.spotId||!cx.openSpots.includes(c.finding.spotId))return s;
    const a=s.attempts[c.id].find(a=>hypOf(c,a.hypothesisId).correct&&a.methodId===c.method);
    s.findings[c.id]={id:c.id,hypothesisId:a.hypothesisId,evidenceIds:c.evidence.slice(),kind:c.finding.kind,companionId:s.toolUse[c.id].successfulCompanionId,toolConfirmed:true};
    s.notice={type:'inspection',id:c.id,hypothesisId:a.hypothesisId,methodId:a.methodId};return s;
  }
  function plan(raw, caseId, optionId, ctx) {
    const s = normalize(raw), cx = ctxOf(ctx), c = caseOf(caseId), p = c && c.plans.find(p => p.id === optionId);
    if (!cx.enabled || !p || !s.findings[c.id]) return s;
    s.plans[c.id] = p.id; s.notice = { type: "plan", id: c.id }; return s;
  }
  function findingView(c, saved) {
    if (!saved) return null;
    return { id: c.id, ...copy(c.finding), ...copy(hypOf(c, saved.hypothesisId)?.finding || {}), ...(saved.kind === "pasture_route" ? copy(c.built) : {}), ...(c.practice&&!saved.toolConfirmed?{body:'サヨの修理帳と写しで、継ぎ目と工房印が重なった。舟の命綱を結び直した渡し環は、今も網に糸を渡す仕事に使われている。原品は仕事台に残し、旅の記念には練習用の小さな環を受け取った。'}:{}), companionId: company(saved.companionId) };
  }
  function noticeView(s) {
    const n = s.notice; if (!n) return null;
    if (n.type === "observation") { const o = obsOf(n.id); return { title: o.title, body: o.body }; }
    const c = caseOf(n.id);
    if(n.type==='practice'){const u=s.toolUse[c.id];return {title:u.lastAction===c.practice.success?'糸が、向こうの網目に届いた':'道具を借りて、用途を確かめる',body:u.lastAction?c.practice.responses[u.lastAction]:'サヨが練習用の環と糸を差し出した。「写しの傷が、どんな手つきで付いたのか。やってみる？」'};}
    if (n.type === "proposal") { const h = hypOf(c, s.selected[c.id].hypothesisId); return { title: "この見立てを、現地へ持っていく", body: SPOTS[h.spotId] + "で確かめよう。まだ発見したわけではなく、違うとわかっても見立てを直せる。" }; }
    if (n.type === "plan") { const p = c.plans.find(p => p.id === s.plans[c.id]); return { title: "守りたい流れを、企画書に残した", body: p.detail + " 建設や投資はまだ実行していません。" }; }
    const h = hypOf(c, n.hypothesisId), result = inspectionResult(c, h, n.methodId);
    return result.outcome === "found" ? { title: findingView(c, s.findings[c.id]).title, body: findingView(c, s.findings[c.id]).reply } : { title: result.title, body: result.body };
  }
  function getView(raw, ctx) {
    const s = normalize(raw), cx = ctxOf(ctx);
    if (!cx.enabled) return { available: false, observations: [], cases: [], notice: null };
    const cases = CASES.filter(c => c.evidence.some(id => s.evidence.includes(id))).map(c => {
      // Keep the water tutorial's order; later fieldwork must not be solved by
      // always choosing the first button. Rotation is stable, not random.
      const order = CASES.indexOf(c), turn = order === 0 ? 0 : 1 + (order - 1) % 2;
      const rotate = (items, n) => items.slice(n).concat(items.slice(0, n));
      const evidence = c.evidence.filter(id => s.evidence.includes(id)).map(id => copy(obsOf(id))), selected = s.selected[c.id] || null, h = hypOf(c, selected && selected.hypothesisId);
      const visible = c.hypotheses.filter(h => !h.archived || selected?.hypothesisId === h.id || s.attempts[c.id].some(a => a.hypothesisId === h.id));
      const hypotheses = rotate(visible, turn).filter(h => cx.openSpots.includes(h.spotId)).map(h => ({ id: h.id, label: h.label, reason: h.reason, spotId: h.spotId, spotName: SPOTS[h.spotId], available: true }));
      const p = c.plans.find(p => p.id === s.plans[c.id]);
      const closedSources=c.evidence.filter(id=>!s.evidence.includes(id)&&!cx.openSpots.includes(obsOf(id).spotId));
      // 手帖に知っていることが一つだけある場合に、もう一方の観察場所だけを案内する。
      // 予想先・調べ方・正解の場所をここから選ぶことはできない。
      const lead = evidence.length === 1 && !closedSources.length
        ? obsOf(c.evidence.find(id=>!s.evidence.includes(id))) : null;
      const gates=ctx&&ctx.spotUnlockAt||{};
      const threshold=Math.max(0,...closedSources.map(id=>{const n=gates[obsOf(id).spotId];return Number.isFinite(n)&&n>=0?n:0;}));
      const page=evidence.length===1 ? stories.firstPage?.(c.id,evidence[0].id) : null;
      const question=page?.question||c.question;
      return { id: c.id, title: page?.title||c.title, art: c.art || ('images/konron/discovery/title_' + c.id + '.webp'),   // 寄り道ごとの題字絵（2026-12-11・全12件）
        question, evidence, canPropose: evidence.length >= 2 && hypotheses.length > 0, hypotheses, selected: copy(selected),
        lead:lead ? {spotId:lead.spotId,observeId:lead.id} : null,
        continuationGate:closedSources.length?{requiredAssets:threshold||null}:null,
        practice:c.practice&&s.toolUse[c.id]&&!s.findings[c.id]?{prompt:c.practice.prompt,choices:copy(c.practice.choices),lastAction:s.toolUse[c.id].lastAction,joined:s.toolUse[c.id].tried.includes(c.practice.success),response:s.toolUse[c.id].lastAction?c.practice.responses[s.toolUse[c.id].lastAction]:null,spotId:c.finding.spotId}:null,
        inspection: h && cx.openSpots.includes(h.spotId) ? { spotId: h.spotId, prompt: h.prompt || "見立てを支えるものと、合わないものを現地で確かめる。", frames: h.frames ? copy(h.frames) : null, study:inspectionPreview(c,h), methods: copy(rotate(h.methods, order % 2)), available: cx.currentSpotId === h.spotId } : null,
        refutations: s.attempts[c.id].map(a => ({ hypothesisId: a.hypothesisId, methodId: a.methodId, spotId: hypOf(c, a.hypothesisId).spotId, ...inspectionResult(c, hypOf(c, a.hypothesisId), a.methodId) })).filter(r => r.outcome !== "found"),
        finding: findingView(c, s.findings[c.id]), plans: s.findings[c.id] ? copy(c.plans) : [], plan: p ? { ...copy(p), status: "proposal" } : null };
    });
    const hints = [];
    if(cx.currentSpotId==='hoshiuo'&&cx.openSpots.includes('hoshiuo')&&s.evidence.includes('ring_rubbing')&&!s.evidence.includes('ring_mending')) hints.push({title:'網を繕う人のことを、漁師に聞く',body:'「古い環を使う人？　この村の網も頼むよ。うちにはいつも居なくて、霧港の荷揚げ場の仕事台にいるんだ」。魚箱の脇に、繕いに出す網が束ねてあった。'});
    if(cx.currentSpotId==='tsubasa_dana'&&cx.openSpots.includes('tsubasa_dana')&&s.evidence.includes('trace_toes')&&!s.evidence.includes('trace_quill')) hints.push({title:'風見の櫓なら、同じ高さで風が見える',body:'岩棚には竜の影がある。ただ、水のみ場の足跡だけでは、どの竜が何を待つのかはわからない。向こうの風見の櫓では、布の旗が影と同じ高さで揺れている。近寄る前に、あそこから向きと風を見比べてみたい。'});
    return { available: true, observations: OBS.filter(o => o.spotId === cx.currentSpotId && cx.openSpots.includes(o.spotId)).map(o => ({ ...copy(o), collected: s.evidence.includes(o.id) })), hints,cases, notice: noticeView(s) };
  }
  function exportDiscoveries(raw) {
    const s = normalize(raw);
    return CASES.filter(c => s.findings[c.id]).map(c => ({ version: 1, caseId: c.id, kind: s.findings[c.id].kind, evidenceIds: s.findings[c.id].evidenceIds.slice(), hypothesisId: s.findings[c.id].hypothesisId, planId: s.plans[c.id] || null, companionId: company(s.findings[c.id].companionId),...(s.findings[c.id].toolConfirmed?{toolConfirmed:true}:{}) }));
  }
  function normalizeExport(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set(), result = [];
    for (const item of raw.slice(0, 20)) {
      const c = caseOf(item && item.caseId), h = hypOf(c, item && item.hypothesisId);
      if (!item || item.version !== 1 || !c || seen.has(c.id) || !h || !h.correct || !validEvidence(item.evidenceIds, c, c.evidence)) continue;
      if (item.kind !== c.finding.kind && !(c.id === "pasture" && item.kind === "pasture_route")) continue;
      if (item.planId != null && !c.plans.some(p => p.id === item.planId)) continue;
      seen.add(c.id);
      result.push({ version: 1, caseId: c.id, kind: item.kind, evidenceIds: item.evidenceIds.slice(), hypothesisId: h.id, planId: item.planId || null, companionId: company(item.companionId),...(c.practice&&item.toolConfirmed===true?{toolConfirmed:true}:{}) });
    }
    return result;
  }
  function describeDiscovery(raw) {
    const item = normalizeExport([raw])[0];
    if (!item) return null;
    const c = caseOf(item.caseId), p = c.plans.find(p => p.id === item.planId);
    return { finding: findingView(c, item), plan: p ? { ...copy(p), status: "proposal" } : null };
  }
  // 送るのは手帖に丸をつけた案だけ。後で選び直しても、届いた返事と取材先はその時のまま。
  function planLetter(raw,caseId,planId,publishing=false) {
    const c=caseOf(caseId), p=c?.plans.find(x=>x.id===planId);
    if(!p?.reader)return null;
    const s=normalize(raw);
    if(!s.findings[caseId] || (publishing && s.plans[caseId]!==planId))return null;
    const clue=obsOf(p.reader.lead);
    if(!clue)return null;
    const finding=findingView(c,s.findings[caseId]);
    return {
      img:finding.image, cap:p.detail,
      ref:{kind:'proposal',id:c.id,planId:p.id,name:p.label},
      reply:{by:p.reader.by,ic:'✉',back:p.reader.back},
      clue:{id:clue.id,title:clue.title,spotId:clue.spotId,seen:s.evidence.includes(clue.id)}
    };
  }
  return { planLetter, normalize, observe, propose, inspect, tryTool, acceptKeepsake, plan, getView, exportDiscoveries, normalizeExport, describeDiscovery };
});
