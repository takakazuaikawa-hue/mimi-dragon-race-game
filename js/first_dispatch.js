// 第１回の切り抜き。窓辺で選んだ子、買った子、サケに話した子のほかにも、
// 初戦の中継に映っていた八頭から一枚選べる。投票やレースの再抽選はしない。
(function(root){
  "use strict";
  const tag=(what,cls,text)=>{const n=document.createElement(what);n.className=cls;if(text)n.textContent=text;return n;};
  const button=(cls,text,go)=>{const n=tag("button",cls,text);n.type="button";n.onclick=go;return n;};
  const valid=src=>typeof src==="string" && src.length<=95000 && /^data:image\/(webp|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(src);
  const nickname=r=>r.id==="poro"?(typeof PORO_UNNAMED==="string"?PORO_UNNAMED:"ちび紫竜"):r.name;
  function read(p, candidate=p?.firstFlight?.cut) {
    if (!candidate || !Number.isFinite(candidate.u) || candidate.u<0 || candidate.u>1) return null;
    const runner=root.FirstFlight?.runners(p).find(r=>r.id===candidate.id);
    if (!runner) return null;
    try{
      const t=ShinganCinema.ordinary(p.firstFlight.film).timeline;
      const {id,u}=candidate, who=nickname(runner), finish=t.byId[id].finishTau;
      const order=t.standingsAt(u), rank=order.indexOf(id)+1;
      const old=t.standingsAt(Math.max(0,u-.052)),before=old.indexOf(id)+1;
      const left=Math.max(1,Math.ceil(t.distanceMeters*(1-t.progressAt(id,u))));
      const goal=u>=finish;
      const info=goal?runner.rank+"着":u===0?"発走前":"残り"+left+"m　"+rank+"番手";
      const caption=goal ? (runner.rank===1?"いちばんに飛びこんだ！":"ここまで、ちゃんと見てましたよ。") :
        u<.07?"八頭いるのに、最初から目が合った気がしました。" :
        before>rank ? "いま、"+(before-rank)+"頭抜いたっ！" :
        rank===1 ? "まだ先頭。まだ、まだっ……！" :
        before<rank ? "ここで抜かれても、まだ、追いかけてるっ。" :
        rank===8 ? "こっちにも、声が届きますように！" :
        "わたし、ここで席を立っちゃいました。";
      return {id,who,u,info,caption,still:valid(candidate.still)?candidate.still:null};
    }catch(e){return null;}
  }
  function picture(cut){
    const frame=tag("figure","fd-still");
    const image=new Image();
    image.src=cut.still || "images/dragons/"+cut.id+".png";
    image.alt=cut.who;
    if(cut.still)image.onerror=()=>{image.onerror=null;image.src="images/dragons/"+cut.id+".png";};
    const cap=tag("figcaption","");
    cap.append(tag("small","",cut.info),tag("b","",cut.who),tag("span","",cut.caption));
    frame.append(image,cap);
    return frame;
  }
  function print(frame){
    if(!frame)return "";
    // セーブには一枚だけ。連写、元の解像度での保存、画像の履歴は持たない。
    for(const q of [.91,.77,.62]){
      const src=frame.toDataURL("image/webp",q);
      if(valid(src))return src;
    }
    const alt=frame.toDataURL("image/jpeg",.78);
    return valid(alt)?alt:"";
  }
  function proof(p,clip,{frame,focus,at,dlg,exit,again}){
    if(!frame)return false;
    const small=print(frame);
    if(!small)return false;
    const record={id:focus,u:at,still:small};
    const cut=read(p,record);
    if(!cut)return false;
    const paper=tag("dialog","fd-proof");
    paper.setAttribute("aria-label","中継から切り抜いた一枚");
    let keep=false;
    const accept=button("fd-accept","この一枚を原稿に挟む",()=>{
      if(!dlg.isConnected||!clip.isConnected||state.player!==p||kikoSerialDone("s01"))return paper.close();
      keep=true;p.firstFlight.cut=record;saveGame();
      paper.close();
      exit();
      compose(clip,p);
      clip.querySelector("button")?.focus({preventScroll:true});
      clip.scrollIntoView({block:"center"});
      root.Sfx?.play("tick");
    });
    paper.append(tag("b","fd-cap","初めてのレース　／　紀行 第１回"),picture(cut),
      accept,button("fd-again","中継に戻って選び直す",()=>paper.close()));
    paper.onclose=()=>{
      paper.remove();
      if(!keep)again();
    };
    dlg.appendChild(paper);paper.showModal();accept.focus({preventScroll:true});
    return true;
  }
  function compose(box,p){
    const subject=root.FirstFlight?.forArticle(p);
    if(!subject || !root.FirstFlight.reel(p))return;
    const cut=read(p);
    const record=p.firstFlight;
    const a=button("fd-start",cut?"別の一枚を選ぶ":"中継から一枚選ぶ",async()=>{
      if(a.disabled || !a.isConnected)return;
      a.disabled=true;
      try{
        await ShinganCinema.show(ShinganCinema.ordinary(record.film),{
          notebook:true,focus:cut?.id || subject.id, title:"初戦の中継　／　第１回の原稿に",next:"原稿へ戻る",
          clip:data=>proof(p,box,data)
        });
      }finally{a.disabled=false;if(a.isConnected)a.focus({preventScroll:true});}
    });
    box.className="fd-pick";
    box.replaceChildren();
    if(cut){
      box.append(picture(cut),a,button("fd-remove","外す",()=>{delete record.cut;saveGame();compose(box,p);box.querySelector("button")?.focus({preventScroll:true});}));
    }else{
      const image=new Image(); image.src="images/dragons/"+subject.id+".png";image.alt="";
      const words=tag("span","");
      words.append(tag("small","","第１回の挿絵　／　"+subject.name+"から追う"),tag("b","",a.textContent+"　▶"));
      a.replaceChildren(image,words);box.append(a);
    }
  }
  function article(host,p){
    const cut=read(p), initial=root.FirstFlight?.forArticle(p);
    const d=cut||initial;
    if(!d)return;
    if(cut){
      const show=button("fd-view","",async()=>{
        if(show.disabled||!show.isConnected)return;
        show.disabled=true;
        try{
          await ShinganCinema.show(ShinganCinema.ordinary(p.firstFlight.film),{
            notebook:true,focus:cut.id,from:Math.max(0,cut.u-.055), title:"紀行の一枚　／　"+cut.who,next:"記事に戻る"
          });
        }finally{show.disabled=false;if(show.isConnected)show.focus({preventScroll:true});}
      });
      show.append(picture(cut),tag("span","","▶　この場面の少し前から再生"));
      if (cut.id===initial?.id) {
        host.classList.add("fd-whole");
        host.textContent="▶　初めから追う　"+initial.trace;
      }
      host.before(show);
    }
    const trip=root.JourneyLinks?.followRunner(d.id);
    if(trip && trip.icon==="flag")host.after(button("fd-follow",trip.name+"を見る　›",()=>{
      JourneyLinks.remember("article","s01","race");trip.go();
    }));
  }
  // 初的中は、最初の単勝とも、直近の勝ち星とも限らない。
  // 初戦なら録画を共有。二戦目以後でも新たに残すのは最初の当たり券一枚。
  function keepHit(p,c){
    if(!c?.settled || !c.firstHitEver || !c.betResult?.hit || !c.raceResult?.entries || !c.bet?.selections)return;
    const f=p.firstFlight||(p.firstFlight={});
    if(f.hitSlip)return;
    const picks=c.bet.selections.map(id=>{
      const entry=c.raceResult.entries.find(r=>r.dragon.id===id);
      return entry && {id,rank:entry.rank};
    });
    if(!picks.every(Boolean))return;
    const slip={id:c.race.id,type:c.bet.type,picks,n:p.completedRaces,
      reason:c.betReasonUsed,unnamed:typeof poroFound!=="function"||!poroFound()};
    if(p.completedRaces>1&&root.ShinganCinema?.filmOf)slip.film=ShinganCinema.filmOf(c.race,c.raceResult);
    f.hitSlip=slip;
  }
  function firstHit(p) {
    const f=p?.firstFlight, old=f?.race?.hit?f.race:null;
    const a=f?.hitSlip || old;
    if(!a || !["win","place","wide"].includes(a.type) || !Array.isArray(a.picks) ||
       a.picks.length!==(a.type==="wide"?2:1) || !RACES.some(r=>r.id===a.id))return null;
    const n=f.hitSlip?a.n:1;
    if(!Number.isInteger(n)||n<1||n>p.completedRaces)return null;
    const seen=new Set(),ranks=new Set(),picks=[];
    for(const row of a.picks){
      const d=DRAGONS.find(r=>r.id===row?.id);
      if(!d || seen.has(d.id) || !Number.isInteger(row.rank) || row.rank<1 || row.rank>(a.type==="win"?1:3) || ranks.has(row.rank))return null;
      seen.add(d.id);ranks.add(row.rank);
      const name=d.id==="poro"&&(n===1||a.unnamed)?nickname(d):typeof commentaryName==="function"?commentaryName(d.id):d.name;
      picks.push({id:d.id,name,rank:row.rank});
    }
    const tape=n===1?f.film:a.film;
    const selections=picks.map(d=>({dragonId:d.id,rank:d.rank}));
    const film=root.ShinganCinema?.agrees?.(tape,{raceId:a.id,selections})?tape:null;
    return {n,picks,film,reason:a.reason,type:({win:"単勝",place:"複勝",wide:"ワイド"})[a.type]};
  }
  function second(p,ep){
    const hit=firstHit(p);
    if(!hit)return ep;
    const [one,other]=hit.picks, first=hit.n, paras=ep.paras.slice();
    const known=first===1 && root.FirstFlight?.told(p);
    const q=known && !hit.picks.some(d=>d.id===known.id);
    const result=other ? one.name+"が"+one.rank+"着、"+other.name+"が"+other.rank+"着。両方とも三着までに、ちゃんと入ってます。" :
      one.name+"が"+one.rank+"着。"+(hit.type==="複勝"?"三着までに、と祈ってたあの子です。":"わたしが一着に選んだ子です。");
    paras[0]=first+"戦目の、"+hit.type+"。"+result+"その晩は三回くらい起きあがって、券の半券をたしかめました。";
    const detail=hit.reason==="data"?"出走表に顔をくっつけて、速さや翼の強さを、何度も見比べました。":
      hit.reason==="tell"?"曲がって、ここで追いかけて……って、指で机の上を走らせてみました。":
      hit.reason==="value"?"この子、こんなに走れそうなのに、この配当でいいんですか？　って、窓口で聞きそうになりました。":
      hit.reason==="kan"?"この子が好き。券を買うときの気持ちを一言で書くと、そうなります。":
      "わたしの半券には、"+hit.picks.map(d=>d.name).join("と")+"の名前が残りました。";
    paras[2]=detail+(q?"それなのに、師匠に聞かれてまっさきに出てきたのは、"+nickname(known)+"の話でした。":"走りだしたら、立ちあがってしまって。後ろの人、ごめんなさいっ。");
    paras[4]="払戻窓口で、コインを両手で受け取りました。……あっ、半券も、もらっていいですか？　いつか、これを見返したいんです。";
    const quote=q?"当てた子と、誰かに話したかった子。わたし、どっちも覚えてます。":"はじめて、わたしの予想が当たった日。";
    const cmts=[["oshi",q?"記事を読んで、もう一度あの子を探したよ。":"自分も、初めて当てた券は引き出しにあるよ。"],...ep.cmts.slice(1)];
    return {...ep,paras,quote,cmts,hit};
  }
  function ticket(hit) {
    const slip=tag("section","fd-slip");
    slip.append(tag("small","","初めての当たり券　／　"+hit.n+"戦目　"+hit.type));
    for(const d of hit.picks){
      const row=tag(hit.film?"button":"div","fd-hit");
      const image=new Image();image.src="images/dragons/"+d.id+".png";image.alt="";
      row.append(image,tag("b","",d.name),tag("span","",d.rank+"着"));
      if(hit.film) {
        row.type="button";row.append(tag("small","","▶ 中継"));
        row.onclick=async()=>{
          if(row.disabled||!row.isConnected)return;
          row.disabled=true;
          try{
            await ShinganCinema.show(ShinganCinema.ordinary(hit.film),{
              focus:d.id,notebook:true,title:"初めて当てた日　／　"+d.name,next:"記事に戻る"
            });
          }finally{row.disabled=false;if(row.isConnected)row.focus({preventScroll:true});}
        };
      }
      slip.append(row);
    }
    return slip;
  }
  root.FirstDispatch={read,picture,compose,article,keepHit,firstHit,second,ticket};
})(window);
