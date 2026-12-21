// 十八枚目。手帖で絵描きに会った後の、小さな約束。レース、所持金、発見数と独立。
(function(root,factory){
  const api=factory(typeof module==="object"&&module.exports?require("./island_discovery.js"):root.IslandDiscovery);
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.BayPostcard=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(discovery){
  "use strict";
  // 保存するのは青～金の濃さと塗り残し。ストローク数によらず一枚4KB弱。
  const w=72,h=48, blank=".".repeat(w*h);
  function knows(p){
    return !!p?.islandDiscovery?.findings?.postcard &&
      !!discovery?.exportDiscoveries(p.islandDiscovery).some(d=>d.caseId==="postcard");
  }
  function valid(ink){
    return typeof ink==="string"&&ink.length===w*h&&!/[^0-9a-f.]/.test(ink)&&ink!==blank;
  }
  function read(p){
    if(!knows(p))return null;
    const card=p.bayPostcard;
    if(card?.v!==1 || !valid(card.ink) || !["draft","paint","sent"].includes(card.stage))
      return {stage:"meet",ink:blank};
    return {stage:card.stage,ink:card.ink};
  }
  // ギャラリーは読み取り専用。完成前は席を離れたり、気が変わって描き直したりできる。
  function next(p,here,stage,ink){
    const old=read(p);
    if(!old||old.stage==="sent")return null;
    if(stage==="sent"&&here==="kissaten"&&old.stage==="paint")
      return {v:1,stage,ink:old.ink};
    if(here!=="mistra"||!["draft","paint"].includes(stage)||!valid(ink))return null;
    return {v:1,stage,ink};
  }
  function save(p,here,step,ink,persist){
    const updated=next(p,here,step,ink);
    if(!updated)return false;
    const had=Object.hasOwn(p,"bayPostcard"),old=p.bayPostcard;
    p.bayPostcard=updated;
    try{if(persist()===true)return true;}catch(_){}
    if(had)p.bayPostcard=old;else delete p.bayPostcard;
    return false;
  }
  function wash(sheet,x,y,gold){
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    const X=x*w,Y=y*h,R=10;
    for(let j=Math.max(0,Math.floor(Y-R));j<Math.min(h,Y+R);j++){
      for(let i=Math.max(0,Math.floor(X-R));i<Math.min(w,X+R);i++){
        const d=Math.hypot(X-i-.5,Y-j-.5)/R;
        if(d>=1)continue;
        const at=j*w+i;
        const value=sheet[at]==="."?7:parseInt(sheet[at],16);
        const a=1-Math.pow(d,2.5);
        sheet[at]=Math.round(value*(1-a)+(gold?15:0)*a).toString(16);
      }
    }
  }
  function stroke(sheet,from,to,gold){
    const n=from?Math.min(64,Math.ceil(Math.hypot((to.x-from.x)*w,(to.y-from.y)*h)/2)):0;
    for(let i=1;i<n;i++)
      wash(sheet,from.x+(to.x-from.x)*i/n,from.y+(to.y-from.y)*i/n,gold);
    wash(sheet,to.x,to.y,gold);
  }
  function mood(ink){
    let gold=0,blue=0;
    for(const a of ink)if(a!=="."){
      const t=parseInt(a,16);
      if(t>9)gold++;
      if(t<6)blue++;
    }
    return gold>3*blue?"朝日の金":blue>3*gold?"朝霧の青":"朝霧と朝日のあいだ";
  }
  const atlas="images/konron/discovery/pier_eighteen.webp";
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag);el.className=cls||"";
    if(text)el.textContent=text;
    return el;
  };
  const btn=(cls,text,f)=>{
    const b=node("button",cls,text);b.type="button";b.onclick=f;return b;
  };
  const sound=name=>{if(typeof Sfx!=="undefined")Sfx.play?.(name);};
  const placeOpen=id=>typeof KONRON_SPOTS!=="undefined"&&KONRON_SPOTS[id]&&konronMapUnlocked()&&
    _kmSpotOpen(KONRON_SPOTS[id])&&_kmHiddenQuiet(id);
  const placeNow=(p,id)=>state.player===p&&state.ui.screen==="konron_map"&&_kmSpot===id&&placeOpen(id);
  function travel(id,fromPage){
    if(!placeOpen(id))return false;
    if(fromPage)window.JourneyLinks?.remember("finding","postcard","pier");
    return kmGotoSpot(id,{bay:true,deferGift:true,quiet:typeof kmTourHere==="function"&&kmTourHere()===id});
  }
  function scene(cafe,cls="bp-scene"){
    const el=node("div",cls+(cafe?" bp-cafe":" bp-pier"));
    el.setAttribute("role","img");
    el.setAttribute("aria-label",cafe?"いつもの窓と、コーヒーが二杯":"桟橋で筆を取る絵描きのおじいさん");
    return el;
  }
  // 二枚の水彩のうち朝日を透かす割合。下絵の欠けや画像の遅着時も色を失わない。
  function paper(ink,label,editable=false){
    const el=node("div","bp-paper");
    const surface=node("canvas","bp-ink");
    surface.width=756;surface.height=504;
    surface.setAttribute("role","img");
    surface.setAttribute("aria-label",label);
    el.append(surface);
    const ctx=surface.getContext("2d");
    const mask=node("canvas");mask.width=w;mask.height=h;
    const pen=mask.getContext("2d"), pixels=pen.createImageData(w,h);
    const upper=node("canvas");upper.width=surface.width;upper.height=surface.height;
    const top=upper.getContext("2d"), image=new Image();
    const draw=(c,gold)=>{
      const sw=image.naturalWidth/2,sh=image.naturalHeight/2;
      c.drawImage(image,(gold?sw:0)+4,sh+4,sw-8,sh-8,0,0,surface.width,surface.height);
    };
    const coat=()=>{
      pen.putImageData(pixels,0,0);
      top.globalCompositeOperation="copy";
      top.drawImage(mask,0,0,surface.width,surface.height);
    };
    function update(data,guide=false){
      ink=data;editable=guide;
      if(!image.naturalWidth)return;
      for(let i=0;i<w*h;i++)pixels.data[i*4+3]=data[i]==="."?115:parseInt(data[i],16)*17;
      coat();
      top.globalCompositeOperation="source-in";
      draw(top,true);
      ctx.globalCompositeOperation="source-over";
      draw(ctx,false);
      ctx.drawImage(upper,0,0);
      // 下塗り中は手を付けていない所だけ明るく。紙を仕上げると二色の間が水ににじむ。
      if(guide){
        for(let i=0;i<w*h;i++)pixels.data[i*4+3]=data[i]==="."?158:0;
        coat();top.globalCompositeOperation="source-in";
        top.fillStyle="#fff7dc";top.fillRect(0,0,surface.width,surface.height);
        ctx.drawImage(upper,0,0);
      }
    }
    image.onload=()=>{update(ink,editable);el.classList.add("bp-visible");};
    image.onerror=()=>{el.classList.add("bp-error");el.append(node("span","","絵を読み込めません。もう一度開いてください。"));};
    image.src=atlas;
    return {el,surface,update};
  }
  function refresh(here){
    if(state.ui.screen!=="konron_map"||_kmSpot!==here)return;
    _kmRenderPanel({directed:true});
    const call=document.querySelector("#km-panel .bp-offer");
    if(call){
      call.scrollIntoView({block:"center",behavior:"instant"});
      call.querySelector("button")?.focus({preventScroll:true});
    }
  }
  function studio(p,record){
    if(!placeNow(p,"mistra")||record.stage==="sent"||document.querySelector(".bp-dialog[open]"))return;
    const dlg=node("dialog","bp-dialog");
    dlg.setAttribute("aria-label","絵描きと、十八枚目の色を選ぶ");
    const card=paper(record.ink,"桟橋から見る空と海。好きなところを筆でなぞる",true);
    let sheet=record.ink.split(""), held=null, prev=null, gold=true, frame=0, review=false;
    const undo=[];
    function current(){return dlg.open&&placeNow(p,"mistra")&&read(p)?.stage!=="sent";}
    const painted=()=>sheet.some(x=>x!==".");
    const line=node("p","bp-instruction");
    line.setAttribute("role","status");
    const header=node("div","bp-heading");
    const close=()=>{
      if(!dlg.open)return;
      window.removeEventListener("pagehide",storeDraft);
      cancelAnimationFrame(frame);
      dlg.close();dlg.remove();
    };
    const storeDraft=()=>{
      if(!current()||sheet.join("")===record.ink||!painted())return true;
      if(save(p,"mistra","draft",sheet.join(""),saveGame))return true;
      line.textContent="描きかけを保存できません。空き容量をご確認ください。";
      return false;
    };
    const exit=()=>{
      if(!current()){close();return;}
      if(!storeDraft())return;
      close();refresh("mistra");
    };
    header.append(node("b","","十八枚目の絵はがき"),btn("bp-stop","保存して中断",exit));
    const prompt=node("p","bp-request","「この朝の色、きみもひと筆、入れてくれるかい」");
    const palette=node("div","bp-tools"),preview=node("div","bp-tools bp-check");
    const choose=tone=>{
      gold=tone;
      cool.setAttribute("aria-pressed",String(!gold));
      warm.setAttribute("aria-pressed",String(gold));
      line.textContent=(gold?"金":"青")+"の筆で、空や海をなぞってみる";
    };
    const cool=btn("bp-tone bp-cool","朝霧の青",()=>choose(false));
    const warm=btn("bp-tone bp-warm","朝日の金",()=>choose(true));
    const rerender=()=>{
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(dlg.open)card.update(sheet,!review);});
      erase.disabled=!undo.length;
      finish.disabled=!painted();
    };
    const checkpoint=()=>{if(undo.length===20)undo.shift();undo.push(sheet.slice());};
    const erase=btn("bp-undo","一筆戻す",()=>{
      if(!undo.length||held!==null)return;
      sheet=undo.pop();rerender();choose(gold);
    });
    const undoAll=btn("bp-cancel","変更を残さず閉じる",()=>{close();refresh("mistra");});
    function toggle(v){
      review=v;palette.hidden=v;preview.hidden=!v;
      card.el.classList.toggle("bp-writing",!v);
      prompt.textContent=v?"「……そうか。きみには、こんな色に見えたんだね」":"「この朝の色、きみもひと筆、入れてくれるかい」";
      if(v){
        line.textContent=mood(sheet)+"　／　桟橋に、ふたつの椅子。";
        sound("unfold");
      }else choose(gold);
      rerender();
    }
    const finish=btn("bp-next bp-dry","仕上がりを見る",()=>{
      if(!painted()||held!==null)return;
      toggle(true);back.focus({preventScroll:true});
    });
    const full=btn("bp-fill","一面に塗る",()=>{
      if(held!==null||!card.el.classList.contains("bp-visible"))return;
      checkpoint();sheet.fill(gold?"f":"0");rerender();
      line.textContent="もう一色を、好きなところに重ねられます";
    });
    const back=btn("bp-back","もう少し描く",()=>{toggle(false);(gold?warm:cool).focus({preventScroll:true});});
    const keep=btn("bp-next bp-pack","この絵を持って、みすとへ",()=>{
      if(!current()||!review)return;
      if(!save(p,"mistra","paint",sheet.join(""),saveGame)){
        line.textContent="仕上がりを保存できません。空き容量をご確認ください。";return;
      }
      close();sound("unfold");
      if(!travel("kissaten"))refresh("mistra");
    });
    const strokeAt=e=>{
      const r=card.surface.getBoundingClientRect();
      const end={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
      stroke(sheet,prev,end,gold);prev=end;rerender();
    };
    card.surface.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||review||held!==null||!card.el.classList.contains("bp-visible"))return;
      e.preventDefault();held=e.pointerId;prev=null;
      card.surface.setPointerCapture(held);
      checkpoint();strokeAt(e);
      line.textContent="重ねた色は「一筆戻す」でやり直せます";
    };
    card.surface.onpointermove=e=>{if(held===e.pointerId)strokeAt(e);};
    const end=e=>{
      if(e.pointerId!==held)return;
      if(e.type==="pointerup")strokeAt(e);
      held=null;prev=null;
    };
    card.surface.onpointerup=end;card.surface.onpointercancel=end;card.surface.onlostpointercapture=end;
    palette.append(cool,warm,erase,full,finish);
    preview.append(back,keep);
    dlg.append(header,prompt,card.el,line,palette,preview,undoAll);
    dlg.oncancel=e=>{e.preventDefault();exit();};
    document.body.append(dlg);
    dlg.showModal();toggle(false);
    window.addEventListener("pagehide",storeDraft);
  }
  // 同じ絵を飾った後も、プレイヤーの選んだ朝の色が手帖と連載に残る。
  function exhibit(d,compact,caption){
    const panel=node("figure","bp-show"+(compact?" bp-small":""));
    panel.append(paper(d.ink,"二人が並んで座る、水彩のミストラ湾").el);
    panel.append(node("figcaption","",caption||"十八枚目　／　"+mood(d.ink)));
    return panel;
  }
  function gallery(p){
    const d=read(p);
    if(d?.stage!=="sent")return null;
    return exhibit(d,true,"みすとの十八枚目　／　"+mood(d.ink));
  }
  function show(p){
    const d=read(p);
    if(!d||!["paint","sent"].includes(d.stage))return;
    const dlg=node("dialog","bp-dialog bp-album");
    dlg.setAttribute("aria-label","桟橋の端の二人");
    dlg.append(exhibit(d,false));
    if(d.stage==="sent")dlg.append(node("p","bp-request","「お返事、できたよ。来年も、あの席を空けておくからね」"));
    dlg.append(btn("bp-next","閉じる",()=>dlg.close()));
    dlg.onclose=()=>dlg.remove();
    document.body.append(dlg);dlg.showModal();
  }
  function offer(host,spot){
    if(![null,"kissaten","mistra"].includes(spot))return;
    const p=state.player,d=read(p);
    if(!d)return;
    const sent=d.stage==="sent",ready=d.stage==="paint",draft=d.stage==="draft";
    const cafe=spot==="kissaten", pier=spot==="mistra";
    if(spot&&!placeOpen(spot))return;
    const box=node("aside","bp-offer");
    box.dataset.stage=d.stage;
    const copy=node("div","bp-lines");
    const row=node("div","bp-pair");
    const m=sent||ready?paper(d.ink,"ふたりの椅子の絵はがき").el:scene(false,"bp-thumb");
    copy.append(node("b","",sent?"みすと　／　十八枚目":ready?"絵描きからの預かり物":draft?"桟橋に置いた描きかけの一枚":"絵描きとの約束"));
    copy.append(node("p","",sent?"マスターが、二人分のコーヒーを淹れた。":ready?"いつもの郵便受けへ。名前は書かずに。":draft?"「続きは、同じ席でね」":"「今年の分、桟橋まで付き合ってくれるかい」"));
    row.append(m,copy);
    const target=sent?"kissaten":ready?"kissaten":"mistra";
    const reach=placeOpen(target);
    const still=()=>box.isConnected&&state.player===p&&read(p)?.stage===d.stage;
    const main=btn("bp-next bp-start","",()=>{
      if(!still())return;
      if(sent)return show(p);
      if(target!==spot){if(reach)travel(target,!spot);return;}
      if(pier)return studio(p,d);
      if(cafe&&ready&&placeNow(p,spot)){
        if(!save(p,spot,"sent",null,saveGame)){
          copy.querySelector("p").textContent="保存できませんでした。絵はがきはまだ手元にあります。";return;
        }
        sound("unfold");refresh(spot);
        document.querySelector("#km-panel .bp-offer")?.classList.add("bp-new");
      }
    });
    main.textContent=sent?"ふたりの絵はがきを見る":ready?(cafe?"そっと郵便受けに入れる":"みすとへ届ける"):
      (pier?draft?"続きを描く":"絵描きと朝の色を塗る":draft?"ミストラ湾で続きを描く":"椅子を運んで桟橋へ");
    if(!sent&&!reach){main.disabled=true;main.textContent="行けるようになったら、ここから続けられます";}
    if(sent&&cafe){
      const cups=scene(true);
      cups.append(m);
      box.append(cups,node("b","", "「十八枚目だ！　……あれ、今年は二人いる」"));
      box.append(node("p","", "マスターはコーヒーを二杯淹れた。窓ぎわの席に、同じ光が差している。"));
    }else box.append(row);
    box.append(main);
    if(ready){
      const revise=btn("bp-revise",pier?"色を直す":"桟橋に戻って色を直す",()=>{
        if(still()){if(pier)studio(p,d);else travel("mistra",!spot);}
      });
      if(placeOpen("mistra"))box.append(revise);
    }
    if(sent&&!cafe&&placeOpen("kissaten"))box.append(btn("bp-revise","窓ぎわの二人の席へ",()=>{if(still())travel("kissaten",!spot);}));
    if(sent&&typeof kikoSerialNext==="function"){
      const n=kikoSerialNext();
      if(!pier&&n?.ep.id==="s04"&&placeOpen("mistra")){
        const pen=btn("bp-to-issue","連載第"+n.no+"回　ミストラ湾で"+(n.ready?"書く":"下見する")+" ›",()=>{
          if(!still())return;
          if(!spot)window.JourneyLinks?.remember("finding","postcard","pier");
          if(cafe)window.JourneyLinks?.remember("spot","kissaten","postcard");
          kmGotoSpot("mistra",{serial:n.ep.id,preview:!n.ready,deferGift:true,quiet:typeof kmTourHere==="function"&&kmTourHere()==="mistra"});
        });
        box.append(pen);
      }else if(typeof kikoSerialDone==="function"&&kikoSerialDone("s04"))
        box.append(btn("bp-to-issue","ミストラ湾の紀行を読む ›",()=>{
          if(!still())return;
          if(spot)window.JourneyLinks?.remember("spot",spot,"postcard");
          else window.JourneyLinks?.remember("finding","postcard","pier");
          renderKikoEpisode("s04");
        }));
    }
    host.append(box);
  }
  function article(root,p){
    const record=read(p);if(!record)return;
    const end=root.querySelector(".ke-end");if(!end)return;
    const sent=record.stage==="sent";
    const page=node("aside","bp-personal");
    if(sent)page.append(gallery(p));
    const label=sent?"ふたりの席を見に、みすとへ":record.stage==="paint"?"預かった絵はがきを届ける":"桟橋で絵描きと会う";
    const target=sent||record.stage==="paint"?"kissaten":"mistra";
    if(placeOpen(target)){
      const go=btn("bp-revise",label+" ›",()=>{
        if(state.player!==p||!go.isConnected)return;
        window.JourneyLinks?.remember("article","s04","postcard");
        travel(target);
      });
      page.append(go);
    }
    if(page.childElementCount){page.prepend(node("strong","","自分の手帖から"));end.after(page);}
  }
  return {w,h,blank,read,next,save,stroke,mood,offer,article,gallery};
});
