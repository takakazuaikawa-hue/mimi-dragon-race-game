// 目の前の相手が尋ねたとき、本人にしかわからない答えを返す。
// 走りは確定した中継、控えは同じ家計簿から。投票も精算もやり直さない。
(function (root) {
  "use strict";
  const make=(tag,cls,txt)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(tag==="button")e.type="button";
    if(txt)e.textContent=txt;
    return e;
  };
  const sound=id=>root.Sfx?.play?.(id);

  function dialog(cls,title,setup) {
    return new Promise(resolve=>{
      const box=make("dialog","tt-window "+cls);
      box.setAttribute("aria-label",title);
      let closing=false;
      const finish=answer=>{
        if(closing)return;
        closing=true;
        if(box.open)box.close();
        box.remove();
        resolve(answer);
      };
      box.onclose=()=>finish(null);
      setup(box,finish);
      document.body.append(box);
      box.showModal();
    });
  }

  function pair(c) {
    const bet=c?.bet;
    if(!c?.settled || !c.betResult?.hit || bet?.type!=="wide" ||
       bet.selections?.length!==2 || !c.timeline || !c.raceResult?.entries)return;
    const both=bet.selections.map(id=>{
      const row=c.raceResult.entries.find(e=>e.dragon.id===id);
      if(!row||row.rank<1||row.rank>3)return;
      const split=raceSplitRanks(c,id);
      if(!split)return;
      const name=id==="poro" && typeof poroFound==="function" && !poroFound() ? PORO_UNNAMED :
        typeof commentaryName==="function" ? commentaryName(id) : row.dragon.name;
      return {name,id,mid:split.mid,rank:row.rank};
    });
    if(!both.every(Boolean)||both[0].id===both[1].id)return;
    return both;
  }
  function tell(first,other,both) {
    if(both)return [
      {s:"mimi",e:"panic",t:"二頭ともですっ！　こっちを見たら、あっちが心配になって……！"},
      {s:"sake",e:"smile",t:"ははっ。私は途中から、お前の耳を見てた。右へ左へ、まあ忙しい。"}
    ];
    const say=first.rank===3&&first.mid<3
      ? "です！　もう抜かれないで、三着でいいからって……！"
      : first.mid>3 ? "です！　"+first.mid+"番手にいたのに、最後に届いたんですっ！"
      : first.rank===1 ? "です！　ゴールのあとも、あの子の背中をずっと……。"
      : "です！　ゴールまで、あの子の名前ばっかり呼んでました。";
    const reply=other.mid>other.rank
      ? other.mid+"番手から"+other.rank+"着まで来たぞ。"
      : other.rank===3 ? "三着を守り切った。"
      : other.rank===1 ? "先頭を守って帰ってきたぞ。"
      : "最後まで三着以内に踏みとどまった。";
    return [{s:"mimi",e:"happy",t:first.name+say},
      {s:"sake",e:"smile",t:"私は"+other.name+"だ。"+reply+"　……ほら、こっちも見てみろ。"}];
  }
  function wide(entry,listen) {
    if(entry.id!=="milestone_first_wide_hit")return;
    const c=state.current,owner=state.player;
    const picks=pair(c);
    if(!picks)return;
    const bg=typeof rcVistaKey==="function"?"images/racebg_v2_time/"+rcVistaKey(c.race)+"_L1.webp":entry.lines[0]?.bg;
    const scene=entry.lines.map((l,i)=>i?l:{...l,bg,action:"サケに答える",interlude:"wide"});
    const interlude=async()=>{
      if(root.Dialogue?.isFast?.()||state.player!==owner||state.current!==c)return;
      const choice=await dialog("tt-wide","サケに答える",(box,finish)=>{
        if(bg?.startsWith("images/"))box.style.setProperty("--vista","url('"+bg+"')");
        box.append(make("small","","ゴールの瞬間"),make("h2","","どっちを見てた？"));
        const choose=make("div","tt-choose");
        for(const row of picks){
          const b=make("button","tt-pick");
          const img=make("img");img.src="images/dragons/"+row.id+".png";img.alt="";
          b.dataset.id=row.id;
          b.append(img,make("b","",row.name),make("small","",row.mid+"番手 → "+row.rank+"着"));
          b.onclick=()=>finish(row);
          choose.append(b);
        }
        const together=make("button","tt-both","二頭ともですっ！");
        together.onclick=()=>finish("both");
        box.append(choose,together);
      });
      if(!choice||!listen.isConnected||state.player!==owner||state.current!==c)return;
      sound("tick");
      const both=choice==="both",first=both?picks[0]:choice,other=picks.find(x=>x!==first);
      // 最初に相手が見ていた方へ。最後の区間を見返せるが、もう一度走らせることはない。
      const target=both?first:other;
      const host=listen.parentElement;
      host.querySelector(".tt-watch")?.remove();
      listen.querySelector("span").textContent=both?"二頭とも見てた！":"ミミは"+first.name+"、サケは"+other.name;
      if(root.ShinganCinema?.show){
        const play=make("button","tt-watch");
        play.append(make("b","","▷"),make("span","",both?"二頭の最後の区間を見る":"サケが見ていた"+target.name+"を追う"),make("i","","›"));
        play.onclick=async()=>{
          if(play.disabled||!play.isConnected||c!==state.current||state.player!==owner)return;
          play.disabled=true;
          try{
            await root.ShinganCinema.show({race:c.race,raceResult:c.raceResult,oddsResult:c.oddsResult,timeline:c.timeline},
              {focus:target.id,rival:target===first?other.id:first.id,from:raceSplitTime(c.timeline,2/3),to:1,
                notebook:true,title:"サケと見たゴール",next:"結果に戻る"});
          } finally {play.disabled=false;if(play.isConnected)play.focus({preventScroll:true});}
        };
        listen.after(play);
      }
      return tell(first,other,both);
    };
    return {scene,interlude};
  }

  // 大きな資産と手元の小銭を混同させない。押すと、その場で内訳をめくれる。
  const memo={
    coins:["お財布","ごはんやレースに使える、今の手持ち。"],
    villageValue:["村","島に来たときからお世話になった、あの村の成長。"],
    facilityValue:["施設","島に建てた施設の値打ち。"],
    livingValue:["暮らし","住まいや、暮らしの中で手に入れたもの。"],
    fameValue:["名声","ランク、単勝の勝ち星、配当の記録。上の格で走った経験も。"],
    dragonValue:["竜の図鑑","覚えた竜、推しの印、三着以内の走りを見届けた回数。"],
    islandValue:["島への投資","島のために使った分。設備は今も残っている。"]
  };
  function ledger(revisit=false) {
    if(typeof ASSET_PARTS==="undefined"||typeof mimiDebtLeft!=="function"||mimiDebtLeft()>0||
        typeof assetsConceptOpen!=="function"||!assetsConceptOpen()||!root.FirstFlight?.receipt)return;
    return dialog("tt-ledger","ミミの返済控",(box,finish)=>{
      const total=calculateTotalAssets(state), coins=state.player.coins||0;
      const exact=x=>Number(x).toLocaleString("ja-JP");
      const paper=make("section","");
      root.FirstFlight.receipt(paper,"back");
      const stamp=make("strong","tt-stamp","完済");
      paper.append(stamp);
      const tag=make("small","tt-tab","村の帳簿　／　いまのミミ様");
      const heading=make("h2","","手持ち "+exact(coins)+"　／　資産 "+exact(total));
      const graph=make("div","tt-items");
      const info=make("p","tt-info");info.setAttribute("aria-live","polite");
      const rows=ASSET_PARTS.map(item=>({item,amount:item.get(state)})).filter(r=>r.amount>0||r.item.key==="coins");
      const peek=item=>{
        graph.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.key===item.key)));
        info.textContent=memo[item.key]?.[1]||item.label;
      };
      for(const {item,amount} of rows) {
        const line=make("button","tt-item");
        line.dataset.key=item.key;
        line.style.setProperty("--share",total>0?(amount/total*100)+"%":"0%");
        line.style.setProperty("--ink",item.color);
        line.append(make("span","",memo[item.key]?.[0]||item.label),make("b","",exact(amount)));
        line.setAttribute("aria-pressed","false");
        line.onclick=()=>{peek(item);sound("tick");};
        graph.append(line);
      }
      info.textContent="どれがいちばん大きい？　帳簿の行を押してみよう。";
      const close=make("button","tt-close","自分の控えに、完済の印を押す");
      const settled=make("small","tt-peak","これまでの最高　"+exact(assetsPeak(state)));
      let sealed=false;
      close.onclick=()=>{
        if(sealed)return finish(true);
        sealed=true;box.classList.add("stamped");
        sound("journalPhoto");
        close.textContent="控えをしまう";
        info.textContent="村への三万は完済。サケの立て替えは別の約束。";
        if(typeof getStoryFlag==="function" && getStoryFlag("sakeDebtSettled"))info.textContent="村へ返した三万の控え。";
        paper.scrollIntoView({block:"nearest",behavior:"instant"});
      };
      box.append(tag,paper,heading,graph,info,settled,close);
      if(revisit){sealed=true;box.classList.add("stamped");close.textContent="帳簿をしまう";}
    });
  }
  function accounts(lines,topics) {
    if(!topics?.some(s=>s==="assets_reveal_mizu"||s==="assets_reveal_sake"))return;
    if(!lines.length)return;
    const i=lines.length-1;
    const scene=lines.map((l,j)=>i!==j?l:{...l,action:"自分の返済控を開く",interlude:"receipt"});
    return {scene,interlude:async key=>{
      if(key!=="receipt"||root.Dialogue?.isFast?.())return;
      const read=await ledger();
      if(read) return [{s:"mimi",t:"残り、ゼロ。……このゼロ、ずっととっておきますっ。",e:"smile"}];
    }};
  }
  // 手帖の最初の中継を、券の練習に使う。新しい組の調子・人気や財布は一切動かさない。
  // 古いセーブで中継がなければ、いま目の前にある精算済みの八頭を使う。
  function sheet(){
    const first=root.FirstFlight?.runners?.(state.player);
    if(first?.length===8)return {when:"初めてのレース",rows:first};
    const c=state.current;
    if(!c?.settled||c.raceResult?.entries?.length!==8)return;
    const rows=c.raceResult.entries.map(({dragon:d,rank})=>({
      id:d.id,rank,name:typeof raceStudyName==="function"?raceStudyName(d):d.name,
      early:typeof raceSplitRanks==="function"?raceSplitRanks(c,d.id)?.early:null
    }));
    return {when:"第"+state.player.completedRaces+"戦",rows};
  }
  const names={win:"単勝",place:"複勝",wide:"ワイド"};
  function trial(page,initial="place"){
    return dialog("tt-slip",page.when+"の八頭で試す",(box,done)=>{
      let type=names[initial]?initial:"place",picks=[];
      const shown=new Set(),tips={win:"一着だけ",place:"三着以内",wide:"二頭とも三着以内"};
      const heading=make("small","","練習　／　"+page.when+"　・　コイン不要");
      const tabs=make("div","tt-types");
      const grid=make("div","tt-runners");
      const result=make("div","tt-feedback");
      result.setAttribute("role","status");
      result.setAttribute("aria-live","polite");
      const go=make("button","tt-next");
      const leave=make("button","tt-return","ここまでにする");
      leave.onclick=()=>done(null);
      const onSheet=state.ui.screen==="race_detail";
      const occupied=onSheet && !!state.current?.betSel?.length;
      const broke=!onSheet && typeof playerBroke==="function" && playerBroke();
      const rows=page.rows.slice().sort((a,b)=>a.early&&b.early?a.early-b.early:a.id.localeCompare(b.id));
      function draw(){
        for(const t of tabs.children)t.setAttribute("aria-pressed",String(t.dataset.type===type));
        rows.forEach((r,i)=>{
          const b=grid.children[i],on=picks.includes(r),visible=shown.has(r);
          b.setAttribute("aria-pressed",String(on));
          b.lastChild.textContent=visible?r.rank+"着":"";
          b.classList.toggle("tt-in",visible&&r.rank<=(type==="win"?1:3));
          b.setAttribute("aria-label",r.name+(visible?"　"+r.rank+"着":""));
        });
        const ready=picks.length===(type==="wide"?2:1);
        const hit=ready&&picks.every(r=>r.rank<=(type==="win"?1:3));
        const text=picks.map(d=>d.name+" "+d.rank+"着").join("、");
        const failed=picks.filter(r=>r.rank>(type==="win"?1:3));
        const reason=hit?(type==="win"?"一着！":type==="place"?"三着以内！":"二頭とも三着以内！"):
          type==="win"?"一着だけ":type==="wide"&&failed.length===1?"一頭だけ三着以内":
          type==="wide"?"二頭とも圏外":"三着に届かず";
        const msg=ready?reason+"　"+names[type]+"なら"+(hit?"的中":"はずれ"):
          picks.length?"あと一頭。だれと一緒に？":(type==="wide"?"二頭を選んでみよう":"一頭を選んでみよう");
        result.replaceChildren(make("b","",msg),make("small","",text||"竜に触れると、あの日の着順がわかる"));
        result.classList.toggle("tt-hit",hit);
        go.disabled=!ready;
        go.textContent=names[type]+(onSheet?(type===state.current?.bet?.type?"のまま続ける":"に切り替える"):state.ui.screen==="race_select"?"で組を選ぶ":
          typeof hungryNeedsMeal==="function" && hungryNeedsMeal()?"にする　ごはんへ":"で次のレースを選ぶ");
      }
      for(const key of Object.keys(names)){
        const b=make("button");
        b.dataset.type=key;
        b.append(make("b","",names[key]),make("small","",tips[key]));
        b.onclick=()=>{type=key;picks=picks.slice(0,key==="wide"?2:1);draw();sound("tick");};
        tabs.append(b);
      }
      for(const r of rows){
        const b=make("button"),img=make("img");
        img.alt="";img.src="images/dragons/"+r.id+".png";
        b.dataset.id=r.id;
        b.append(img,make("b","",r.name),make("small"));
        b.onclick=()=>{
          if(picks.includes(r))picks=picks.filter(d=>d!==r);
          else {
            if(picks.length>=(type==="wide"?2:1))picks.shift();
            picks.push(r);
            shown.add(r);
          }
          draw();sound("tick");
        };
        grid.append(b);
      }
      go.onclick=()=>{if(!go.disabled&&!occupied&&!broke)done({type,picks});};
      box.append(heading,tabs,grid,result);
      if(!occupied&&!broke)box.append(go);
      leave.textContent=occupied?"選んでいる券に戻る":onSheet?"券種を変えずに閉じる":"ここまでにする";
      box.append(leave);
      draw();
    });
  }
  function applyTrial(owner,type) {
    if(!names[type] || state.player!==owner)return;
    // 直接訪れた出走表での練習なら、その組を抽選し直さず、券種のタブだけ変える。
    if(state.ui.screen==="race_detail"){
      if(!state.current?.betSel?.length){
        const b=document.querySelector('.bet-tabs button[data-type="'+type+'"]');
        if(b && !b.classList.contains("active"))b.click();
      }
      return;
    }
    if(!["race_talk","result","race_select"].includes(state.ui.screen)||playerBroke())return;
    if(state.ui.poroTrip!=null)delete state.ui.poroTrip;
    state.ui.placeTrial=type==="place";
    state.ui.wideTrial=type==="wide";
    if(state.ui.screen==="race_select") {
      // 繰り延べた話をこの場で聞いたときは、選択画面を再入場させない。
      const host=document.getElementById("app");
      const intent=host.querySelector(".jl-intent")||make("div","jl-intent");
      intent.textContent=trialIntent()||"単勝　一着の一頭を選ぶ";
      if(!intent.isConnected)host.firstElementChild?.after(intent);
      return;
    }
    if(hungryNeedsMeal())renderMeals();else renderRaceSelect();
  }
  function trialIntent(){
    const start=state.ui.wideTrial?"ワイド　二頭とも３着以内":state.ui.placeTrial?"複勝　３着以内の一頭":"";
    if(!start || state.player.flags?.everHit)return start;
    const second=state.ui.backTo?.kind==="serial" && typeof kikoSerialNext==="function" && kikoSerialNext()?.ep?.id==="s02";
    return start+"　・　初的中で"+(second?"第２回へ":"図鑑が開く");
  }
  function care(lines,topics){
    if(!topics?.includes("early_losing_care")||root.Dialogue?.isFast?.())return;
    const i=lines.findIndex(l=>l.rehearse==="ticket"),owner=state.player,page=sheet();
    if(!page || i<0 || !lines[i+2])return;
    let answer;
    const scene=lines.slice();
    scene.splice(i,3,{...scene[i],action:page.when+"で試す",interlude:"ticket"});
    return {scene,interlude:async key=>{
      if(key!=="ticket"||state.player!==owner)return;
      answer=await trial(page);
      if(!answer)return [{s:"sake",t:"今日はここまでだ。腹、減ってないか？"}];
      const {type,picks}=answer;
      const word=type==="wide"?"あの子と、この子。二頭の名前を呼んでたら、息が切れちゃいますっ！":
        type==="win"?"やっぱり、わたし、一着の子を当てたいですっ。":
        picks[0].rank===3?picks[0].name+"、三着！　ここで『そのまま！』って叫べるんですねっ。":
        "三着まで、がんばれって……。それなら、わたし、声が出そうですっ。";
      return [{s:"mimi",e:"smile",t:word}];
    },after:()=>{if(answer)applyTrial(owner,answer.type);}};
  }
  function practice(head){
    const owner=state.player,page=sheet();
    if(!page)return;
    const b=make("button","tt-try","券の練習");
    b.setAttribute("aria-label",page.when+"で券の買い方を試す　コイン不要");
    b.onclick=async()=>{
      if(b.disabled)return;
      b.disabled=true;
      try{
        const answer=await trial(page,state.current?.bet?.type);
        if(answer&&b.isConnected)applyTrial(owner,answer.type);
      }finally{b.disabled=false;}
    };
    head.append(b);
  }
  root.TracksideTalk={wide,ledger,accounts,care,practice,trialIntent};
})(window);
