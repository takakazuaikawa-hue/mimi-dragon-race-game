// ホームの配信。返事で勝ち竜を決めたり、話しかけただけでどこかへ移動したりしない。
// 行き先は物語・島・出走表それぞれの入口に預ける。
(function(root){
  "use strict";
  const link=(text,name,go)=>({text,name,go});
  function hungry(){
    if(typeof playerBroke==="function"&&playerBroke()){
      return link("どうしましょう。村のみなさんに、もう一度相談してもいいですか？","村のみんなに相談",()=>showMushinOverlay());
    }
    if(typeof hungryNeedsMeal==="function"&&hungryNeedsMeal()){
      return link("……聞こえました？　今の、わたしのお腹です。先にひと口、いいですか？","ごはんを見に行く",()=>renderMeals());
    }
  }
  function favorite(p){
    const route=root.JourneyLinks;
    const first=route.race("出走表を見に行く");
    const ailment=hungry();
    if(ailment&&first.icon==="hand")return ailment;
    const record=p.lastRaceStudy;
    const entries=route.byRunner();
    const latest=record?.count===p.completedRaces && Array.isArray(record.runners) && record.runners.find(r=>
      r && entries.some(e=>e.d.id===r.id)&&[r.mid,r.final].every(i=>Number.isInteger(i)&&i>0&&i<=8));
    const told=root.FirstFlight?.told?.(p);
    const candidate=entries.find(e=>e.d.id===(latest?.id||told?.id));
    if(!candidate)return ailment||link("迷ってますっ。今日も一緒に、気になる子を探しませんか？",first.name,first.go);
    const d=candidate.d,who=raceStudyName(d);
    const chase=route.followRunner(d.id);
    if(!chase)return ailment||link("ううっ。出走表を見てからでも、いいですか？",first.name,first.go);
    const point=latest?latest.mid>latest.final?latest.mid+"番手から"+latest.final+"着まで来たんですよ！":
      latest.mid<latest.final?"途中は"+latest.mid+"番手。どこで抜かれたんでしょう？":
      "中盤もゴールも"+latest.final+"番目。今度はどうでしょう？":"サケさんに、気になるって話した子です。";
    return link("まだですっ。"+who+"が気になってます。"+point,(ailment?"食べてから、":"")+chase.name,chase.go);
  }
  const fifth={
    atlas:"まずは広いところで、島を見渡したいです！",
    tavern:"わたしたちが撮ったあの子、あんなに大きな画面で見られるんですか？",
    supper:"えへへ。どんな顔で撮れてるか、先に見てもいいですか？",
    sanctuary:"紀行の表紙に、とっておきの一枚を選びたいです！",
    grace:"あの湖、もう一度行ってみませんか？",
    coast:"一緒に走ってほしい子がいます。今度はこっちから会いに行きたいです！",
    welcome:"八頭、そろったんですよっ！　みんなの顔、見に行きませんか？",
    works:"あの子たちが思いきり走れる道にしたいです。続きを引いてみてもいいですか？",
    town:"どこで見たら、あの子の得意な走りがいちばんよく見えるでしょう？",
    contact:"撮ってきた写真、どれを載せましょう。もう一度、並べてみたいです。",
    dispatch:"あの走り、遠くの人にも見てほしいですっ。誰に届けましょう？",
    desk:"……届いてますかね。読んでくれた人、探しに行きませんか？",
    studio:"気になる区間があります。ちょっと、走りを見に行きませんか？",
    trialDesk:"同じ走り、ほかの席からはどう見えたんでしょう？",
    loom:"あの赤い旗、また見たいです。ポロと一緒に。",
    vow:"……朝になっちゃいましたね。手帖、もう一度開いてもいいですか？",
    issue:"あっ、ここです！　前に手帖につけた印、見てください！",
    declare:"……行きましょう。あの人が、待ってます。",
    race:"いよいよですね。わたし、最後の一頭まで、ちゃんと見たいです。",
    photo:"あの一瞬、もう一度見られますか？",
    lastWing:"まだです。もう一頭、見たい子がいます。",
    verdict:"……あの瞬間、あの人にはどう見えてたんでしょう。",
    other:"窓口のほう、誰か笑ってます。行ってみませんか？",
    farewell:"朝ごはん、まだですよね？　わたしもですっ。",
    return:"席を立つ前に、顔を見て、お礼を言いたい人がいるんです。"
  };
  function where(p,goal){
    const next=root.JourneyLinks.nextStory();
    if(p.flags?.gameCleared){
      return link("あの朝のあと、みんな、どうしてますかね。特別号、また開いちゃいました。","紀行でみんなに会う",next?.go||(()=>renderKiko()));
    }
    if(typeof chapterRead==="function"&&chapterRead("5")){
      const s=p.shingan?.festival?.story;
      const aim=goal?.stage||s?.reportStep;
      const label=goal?.name?.replace(/^５話\s*/,"")||next?.detail||"島の地図";
      if(!goal&&playerBroke())return hungry();
      if(goal?.appraisal?.left){
        const stop=hungry();
        return stop||link("鑑定の返事、まだかなぁ……。待ってる間、もう一戦どうですか？",goal.appraisal.left+"戦で返事　出走表へ",root.JourneyLinks.race().go);
      }
      const line=goal?.pending?"最後まで、一緒に見届けてくださいますか？":
        goal?.appraisal?"お返事です！　一緒に開けてもいいですか？":
        aim==="return"&&s?.atHill?"見えますか？　あの人が、坂の上で待ってます。":
        aim==="lastWing"&&s?.watched?"わたし、あの子のことを、手帖に残したいです。":
        fifth[aim]||"島を歩いて、わたしがまだ見ていない走りを探したいです。";
      return link(line,label,goal?.go||next?.go||(()=>renderShinganRace()));
    }
    const ch=typeof chapterDestination==="function"&&chapterDestination();
    if(!ch||!next)return null;
    const choose=text=>link(text,next.name,next.go);
    if(ch.type==="place"||ch.type==="story")return choose(({
      "1":"……いい匂いがします。あのお鍋、何が入ってるんでしょう？",
      "2":"出走表の丸、わたしと違うところについてます。ちょっと聞いてみたいです。",
      "3":"窓口で、わたしの暮らしのことも聞いてもいいんでしょうか。",
      "4":"スタンドの上から、誰か呼んでませんか？",
      "5":"あの人も、レースを見に来たんでしょうか？"
    })[ch.id]);
    if(ch.type==="detour"){
      if(ch.id==="4")return choose("スミカさんに、わたしの好きな景色を一つ、見せに行きたいです。");
      if(!makuraPostReviewed()){
        const posted=p.flags?.phoneBought&&myPosts().some(validMakuraPost);
        return choose(posted?"書いたの、読んでくれた人がいます！　マクラさんも呼びませんか？":"マクラさんと撮った一瞬、誰かに見せたいですっ！");
      }
      const n=chapterFiveFieldStatus(p).findings;
      return choose(n>=2?"気になった走り、手帖にもう一度描いてみたいです。":n?"もう一つ、島で見つけたものを届けたいですっ。":"一枚の写真じゃわからなかったんです。島で続きを探しませんか？");
    }
    if(ch.type==="step")return choose(ch.say);
    if(ch.type==="fit")return choose("鏡の前で、ふつうの服を着たら、どんな顔になるでしょう。");
    if(ch.type==="income")return choose("紀行って、もう売れてるんですか？　普段着に届くかな……。");
    const stop=hungry();if(stop)return stop;
    if(ch.id==="2"){
      if(!_gBuniqro())return choose("いつか、自分のお金で服を買いたいです。……まずは次の一戦、ですよね。");
      return choose("新しい服、竜に見えますかね？　今度はどの子を追いましょう？");
    }
    if(ch.id==="3")return choose(p.wins?"ミズさんの丸と、わたしの丸。一緒に見比べませんか？":"一着、今度こそ自分で当てたいですっ。");
    return choose(ch.id==="4"?"もう一戦、見ていきませんか？　スタンドの上のほうも気になります。":"もう一戦だけ。次は、どの子に声をかけましょう？");
  }

  // 読者から届くのは、すでに手をつけた取材の続き。行ける場所の実名だけを使う。
  function invitation(p){
    const route=root.JourneyLinks;
    const card=root.BayPostcard?.read(p);
    if(card&&["draft","paint"].includes(card.stage)){
      const dry=card.stage==="paint", id=dry?"kissaten":"mistra";
      if(route.visitable(id))return {
        who:"みすとの窓ぎわ",question:dry?"あの絵、見せて！":"桟橋の絵、描けた？",
        ...link(dry?"乾きましたっ。額に並べたら、どんなふうに見えるでしょう？":"まだ迷ってます。あの空、青をもう少し足したらどうでしょう？",
          KONRON_SPOTS[id].name+(dry?"に絵を届ける":"で絵の続きを描く"),()=>kmGotoSpot(id,{bay:true,deferGift:true}))
      };
    }
    const report=root.discoveryInvitation?.();
    if(report)return report;
    const shot=route.photoHere();
    if(shot){
      const name=KONRON_SPOTS[shot].name;
      return {who:"島の写真部",question:"今度の一枚は？",
        ...link(name+"、わたしならどこを切り取るかな……。一緒に撮ってみませんか？",
          name+"に撮りに行く",()=>kmGotoSpot(shot,{picture:true,deferGift:true}))};
    }
    if(hungerGet()<100&&!playerBroke()){
      const meal=route.mealTrip(p.streak>0);
      return {who:"屋台の常連",question:"ちゃんと食べてる？",
        ...link("えへへ、お腹すいてきちゃいました。"+(hungerFreeMealOk()?"今日はごちそうしてくれるそうですっ！":"何食べましょう？"),meal.name,meal.go)};
    }
    return null;
  }
  root.HomeQuestions={favorite,where,invitation};
})(window);
