// 一冊の紀行。序盤の記録を、号外の取材、坂の席、旅の最後で読み直す。
// どの画面も記録を読むだけ。未体験の話や、作り物の写真で空きを埋めない。
(function(root) {
  "use strict";
  const name = d => typeof commentaryName === "function" ? commentaryName(d.id) : d.name;
  const runner = id => typeof DRAGONS !== "undefined" && DRAGONS.find(d => d.id === id);

  function pair(p) {
    const a = p?.firstComparison;
    const ok = n => Number.isInteger(n) && n > 0 && n <= 8;
    const phase = a && ["early","mid","late"].indexOf(a.phase);
    if (!a || phase < 0 || !ok(a.rank) || !ok(a.otherRank) || a.rank === a.otherRank ||
        !p.completedRaces || typeof RACES === "undefined" || !RACES.some(r => r.id === a.raceId)) return;
    const left = runner(a.runner), right = runner(a.rival);
    if (!left || !right || left === right) return;
    return { id:left.id, rival:right.id, name:name(left), other:name(right), beat:a.rank < a.otherRank,
      first:a.rank < a.otherRank ? name(left) : name(right), phase:["序盤","中盤","終盤"][phase],
      rank:a.rank, otherRank:a.otherRank };
  }
  function post(p) {
    if (!p || typeof makuraPostReviewed !== "function" || !makuraPostReviewed(p)) return;
    const m = p.makuraPostMemory, subject = makuraPostSubject(m,p);
    if (!subject) return;
    const shot = subject.kind === "raceFrame" && root.MakuraCamera?.photo(p,m.subject?.id);
    return {id:m.id, name:subject.name, kind:subject.kind, src:shot?.src || m.img || null,
      text:m.text.trim().slice(0,96), angle:m.source?.angle};
  }
  // どの寄り道でも、実際に行った場所から届く返信を一つ。作品内の発見の正本は IslandDiscovery。
  const map = {
    water: ["stall","水を汲むたび、あの小屋を見上げるんだ。今日はずっと上を見ていたよ。"],
    nest: ["flag","餌をくわえて帰る子も、こうやって坂の上で待ってみようかな。"],
    pasture: ["flag","走ったあとは、どの子が真っ先に水を飲みに行くんだろうな。"],
    history: ["pier","潮待ちのあいだ、あの古い印のところで回し読みしたよ。"],
    trade: ["pier","空瓶を積んだら出るところだよ。紀行もひと束、向こうへ持っていこうか？"],
    dragon_trace: ["flag","風を待つときのセラムの顔、覚えてるよ。今度は走ったあとの顔も見たいな。"],
    legend_ring: ["pier","網を繕う手が、ちょっとだけ止まったよ。次の一枚も船に頼むね。"],
    neko_nap: ["stall","あの三段目、今日は猫と並んで読んでる子がいたよ。"],
    fog_bell: ["pier","二度目の鐘が鳴るころには、船の端まで回ってきたよ。"],
    sweet_mango: ["stall","東斜面の実を切ってるんだよ。一息ついたら、食べにおいで。"],
    postcard: ["pier","桟橋の端からもよく見えたよ。絵はがきにしたら、誰に送ろうかな。"],
    night_guest: ["stall","あの年寄り竜にも、今夜こっそり見せてやろうかな。"]
  };
  function walks(p) {
    if (!p?.islandDiscovery || typeof IslandDiscovery === "undefined") return [];
    return IslandDiscovery.exportDiscoveries(p.islandDiscovery).flatMap(entry => {
      const f = IslandDiscovery.describeDiscovery(entry)?.finding;
      if (!f || !Object.hasOwn(map,entry.caseId)) return [];
      const [where, reply] = map[entry.caseId];
      const cup=entry.caseId==="water"&&root.IslandCare?.firstCup?.(p);
      if(cup)return [{id:"water",where,reply:cup.call,title:f.title,src:"images/konron/spots/market_gourmet.webp",
        text:"水番と直した運び架。最初の一杯は、霧待ち市場の"+cup.name+"へ運んだ。"}];
      return [{id:entry.caseId, where, reply, title:f.title, src:f.image, text:f.body.split("。")[0] + "。"}];
    });
  }
  // 写真の複製は保存しない。出典を照合できたときだけ、その場で縮小表示する。
  function keepsakes(p) {
    const list = [], r = root.FirstFlight?.run(p), a = pair(p), m = post(p);
    if (r) list.push({
      where:"stall", ref:"start", src:"images/dragons/"+r.id+".png", dragon:r.id,
      title:"初戦の"+r.name, quote:r.trace+"。"+(r.met?"あの朝、窓から追いかけた子です。":"初めての券で選んだ子です。"),
      text:"初戦の通過順を添えて、店の人に声をかけた。",
      reply:r.name+"の"+r.rank+"着まで、よく覚えてるんだね。うちの子も、この写真の子をずっと追ってたよ。"
    });
    const t = root.FirstFlight?.told?.(p);
    if (t && t.id !== r?.id) list.push({
      where:"stall", ref:"sake", src:"images/dragons/"+t.id+".png", dragon:t.id,
      title:"サケに話した"+t.name, quote:t.trace+"。初戦のあと、わたしが真っ先に名前を呼んだ子です。",
      text:"八頭の中で、どの子がいちばん気になりましたか？　サケさんに聞かれたのと同じことを、今度はわたしから。",
      reply:"わたし？　あの子！　声、聞こえたかねえ。うちの店、あの子が走る日は鍋を早く火にかけるんだよ。"
    });
    if (a) list.push({
      where:"flag", ref:"pair", src:"images/dragons/"+a.id+".png", dragon:a.id,
      title:"ミズと見た二頭", quote:"○ "+a.name+"　"+a.rank+"着　／　"+a.other+"　"+a.otherRank+"着",
      text:"ミズさんと、"+a.phase+"に目をつけて見比べた二頭。坂の上では誰と誰を追いますか？",
      reply:a.name+"と"+a.other+"、あのときは"+a.first+"が先か。俺も二頭、目で追ってみたよ。"
    });
    if (m) list.push({
      where:"pier", ref:"post:"+m.id, src:m.src, angle:m.angle,
      title:"マクラと読んだ投稿", quote:m.text, text:"船で読んでくれた人に、今度はレース場から届けますっ。",
      reply:(m.kind==="text"?"あの投稿":m.name+"の投稿")+"、覚えてるよ。今度は船のみんなで読んだよ！"
    });
    const photo = root.SumikaMap?.first(p);
    if (photo) list.push({
      where:photo.id === "ryu_mizunomi" ? "flag" : "stall", ref:"photo:"+photo.id, src:photo.src,
      angle:photo.angle, x:photo.x, y:photo.y, title:"スミカに見せた一枚「"+photo.name+"」",
      text:"地図に挟んだ写真。ここを見てほしくて、わたしが丸をつけました。",
      quote:"スミカ「"+photo.reply+"」",
      reply:"写真の丸の中、みんなでのぞき込んだよ。今度はこっちからも、見てほしいところがあるんだ。"
    });
    for (const f of walks(p)) list.push({
      where:f.where, ref:"walk:"+f.id, src:f.src, title:"島の地図「"+f.title+"」", quote:f.text,
      text:"スミカさんの地図に書き込んだ場所。あそこからなら、どう見えましたか？", reply:f.reply
    });
    return list;
  }
  function attach(p,routes) {
    const memories = keepsakes(p);
    for (const {where,ref,title,text,quote,reply} of memories.reverse()) {
      routes[where].unshift({journey:ref,title,text,quote,reply});
    }
  }
  function illustration(p,record) {
    if (!record?.journey) return;
    return keepsakes(p).find(m=>m.ref===record.journey && m.title===record.title);
  }
  function chapters(p) {
    const r = root.FirstFlight?.run(p), a = pair(p), m = post(p), f = walks(p)[0];
    const captions = {};
    if (r) captions[1] = {cap:"第一話　「まず食え」。"+(r.met?"窓から追った":"初めての券で選んだ")+r.name+"は、あの日、"+r.rank+"着だった。"};
    const choice = root.FirstFlight?.told?.(p);
    if (choice && r) captions[1] = {cap:"第一話　「どの竜が、いちばん気になった？」　"+(
      choice.id !== r.id ? (r.met?"窓から追った":"券で選んだ")+r.name+"。指さしたのは、"+choice.name+"だった。" :
      "わたしが指さしたのは、"+choice.rank+"着の"+choice.name+"。"
    )};
    const firstClip = root.FirstDispatch?.read(p);
    if (captions[1] && firstClip?.still) {
      // 自分で選んだ中継の一枚だけを、サケと話した日の写真に添える。
      Object.assign(captions[1], {src:firstClip.still,label:firstClip.who+"　"+firstClip.info});
    }
    if (a) captions[2] = {cap:"第二話　ミズさんと見た"+a.name+"と"+a.other+"。"+(a.beat?"予想どおり、"+a.name+"が先！":"先に来たのは"+a.other+"。外した丸も残した。")};
    const photo = root.SumikaMap?.first(p);
    if (photo) captions[3] = {cap:"第三話　"+photo.name+"。わたしの丸を、スミカさんがのぞき込んだ。", src:photo.src, label:photo.name, angle:photo.angle, x:photo.x, y:photo.y};
    else if (f) captions[3] = {cap:"第三話　スミカさんの地図の余白に、「"+f.title+"」。", src:f.src, label:f.title};
    if (m?.src) captions[4] = {cap:"第四話　マクラさんと返事を待った一枚。あの人の「フガク！」が、まだ耳に残ってる。", src:m.src, label:m.name, angle:m.angle};
    return captions;
  }
  root.JourneyMemories = {pair, post, walks, attach, illustration, chapters};
})(window);
