(function (root) {
  'use strict';
  const C = root.IslandCare;
  function node(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  const coins = n => Number(n).toLocaleString('ja-JP') + 'コイン';
  // 甕の木札と同じ青い雫。写真の上半分が緩んだ縄、下半分が手入れ済みの状態。
  // 結び方の試しは無料。購入、手持ち、持ち帰った水の記録は下の確定操作だけ。
  function carrier(paid) {
    const scene=node('div','care-carrier'+(paid?' is-repaired':''));
    const work=node('button','care-work');
    work.type='button';
    const menu=paid?'直した留め具を確かめる':'縄を右の留め具に掛けてみる';
    work.setAttribute('aria-label',menu);
    const picture=cls=>{
      const frame=node('span',cls);
      const image=new Image();
      image.alt='';image.draggable=false;image.src='images/konron/discovery/water_carrier.webp';
      frame.append(image);work.append(frame);
    };
    if(!paid)picture("care-before");
    picture("care-after");
    const canvas=node("canvas","care-strand");
    canvas.width=1122;canvas.height=701;
    const loop=node('i','care-loop'), end=node('i','care-loose');
    work.append(canvas,loop,end);
    const response=node('p','care-touch-note',paid?'水番「さあ、持ち上げてみて」':'水番「雨で縄が伸びてね。片方は降ろさないと、危なくってさ」');
    response.setAttribute('aria-live','polite');
    const inspect=node('button','secondary care-inspect',paid?menu:'縄を掛けてみる　·　無料');
    inspect.type='button';
    scene.append(work,response,inspect);
    let holding=null, fitted=false;
    function release() {
      holding=null;
      scene.classList.remove("is-pulling","is-close");
      canvas.getContext('2d')?.clearRect(0,0,1122,701);
    }
    function change() {
      release();
      if(paid){
        scene.classList.remove('is-testing');void work.offsetWidth;scene.classList.add('is-testing');
        root.Sfx?.play('fieldWater');
        response.textContent='かたむかない！　水番「雨の日も、二ついっぺんに運べるよ」';
        return;
      }
      fitted=!fitted;
      scene.classList.toggle('is-fitted',fitted);
      root.Sfx?.play(fitted?'fieldStone':'fieldDock');
      inspect.textContent=fitted?'仮留めを外す':'縄を掛けてみる　·　無料';
      work.setAttribute('aria-label',fitted?inspect.textContent:menu);
      response.textContent=fitted?'水番「そう、そこだ！　この長さで新しい縄に替えよう」':'縄の先を、右上の金具に掛けてみよう。';
    }
    // 掴んだ端と木枠の間に張る麻縄。手に近い側ほど張力で垂れが小さくなる。
    function pull(e){
      const r=work.getBoundingClientRect();
      const x=Math.min(1100,Math.max(280,(e.clientX-r.left)/r.width*1122));
      const y=Math.min(671,Math.max(58,(e.clientY-r.top)/r.height*701));
      const near=Math.hypot((x-892)/148,(y-214)/143)<=1;
      scene.classList.toggle('is-close',near);
      drawHemp(canvas,x,y);
      return near;
    }
    inspect.onclick=change;
    work.onclick=e=>{if(!e.detail||paid||!root.PointerEvent)change();};
    work.onpointerdown=e=>{
      if(paid||holding||e.button!==0||!e.isPrimary)return;
      const r=work.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      const grip=!fitted&&y>.42&&(x>.14&&x<.97);
      holding={id:e.pointerId,x:e.clientX,y:e.clientY,grip};
      work.setPointerCapture(e.pointerId);
      if(grip){
        scene.classList.add("is-pulling");
        root.Sfx?.play("fieldDock");pull(e);
      }
    };
    work.onpointermove=e=>{if(holding?.id===e.pointerId && holding.grip)pull(e);};
    work.onlostpointercapture=work.onpointercancel=e=>{if(holding?.id===e.pointerId)release();};
    work.onpointerup=e=>{
      if(holding?.id!==e.pointerId)return;
      const moved=Math.hypot(e.clientX-holding.x,e.clientY-holding.y)>8;
      if(fitted){if(moved)release();else change();return;}
      const atHook=pull(e);
      if((!moved||holding.grip)&&atHook){
        change();
        return;
      }
      release();
      response.textContent=moved?'あと少し。右上の輪に掛けたところで手を離そう。':'垂れた縄の端を右上の輪へ。輪を指で押しても掛けられる。';
    };
    return scene;
  }
  function drawHemp(canvas,x,y){
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    ctx.clearRect(0,0,1122,701);
    const dy=Math.max(0,(y-140)/565),ax=226,ay=294;
    const cx=(ax+x)*.5-54,cy=Math.min(802,Math.max(ay,y)+38+dy*250);
    ctx.save();
    ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(cx,cy,x,y);
    ctx.shadowColor='#201205a1';ctx.shadowBlur=10;ctx.shadowOffsetY=12;
    ctx.lineWidth=33;ctx.strokeStyle='#4f301f';ctx.stroke();
    ctx.restore();
    const length=Math.hypot(cx-ax,cy-ay)+Math.hypot(cx-x,cy-y);
    const n=Math.max(2,Math.round(length/14));
    const fibre=ctx.createLinearGradient(0,-16,0,16);
    for(const [t,color] of [[0,'#ecbe85'],[.23,'#c99558'],[.52,'#9d6936'],[.84,'#694326'],[1,'#3e2819']])fibre.addColorStop(t,color);
    for(let i=0;i<=n;++i){
      const u=i/n,v=1-u;
      ctx.save();
      ctx.translate(v*v*ax+2*u*v*cx+u*u*x,v*v*ay+2*u*v*cy+u*u*y);
      ctx.rotate(Math.atan2(v*(cy-ay)+u*(y-cy),v*(cx-ax)+u*(x-cx)));
      ctx.beginPath();ctx.ellipse(0,0,9,17,-.53,0,Math.PI*2);ctx.fillStyle=fibre;ctx.fill();
      ctx.beginPath();ctx.moveTo(-8,-12);ctx.bezierCurveTo(-8,-18,4,-9,10,9);ctx.lineWidth=2.2;ctx.strokeStyle='#fae1b790';ctx.stroke();
      ctx.restore();
    }
  }
  function visit(id) {
    if(state.ui.screen==="island_discovery")root.JourneyLinks?.remember("finding","water");
    if(typeof kmGotoSpot==="function")kmGotoSpot(id,{care:true,deferGift:true,quiet:root.kmTourHere?.()===id});
  }
  function go(){visit(C.job.spotId);}
  function focusCard(card){
    if(!card?.isConnected)return;
    card.scrollIntoView({block:card.offsetHeight>innerHeight-105?"start":"center",behavior:"instant"});
  }
  function toNotes(box){
    const back=node("button","secondary care-book","水の道を手帖で開く ›");
    back.onclick=()=>renderIslandDiscovery("water");box.append(back);
  }
  root.appendMarketWater=function(host){
    const p=state.player;
    if(!C?.paid(p))return;
    const box=node("section","care-offer care-market");
    const paint=()=>{
      const cup=C.firstCup(p);
      const title=node("h3","",cup?cup.topic:"水番「最初の一杯、どっちに注ぐ？」");
      box.replaceChildren(node("small","care-kicker","ルミナの棚田から　／　霧待ち市場"),title);
      const tray=node("div","care-tray");
      const image=node("img","");
      image.src=KONRON_SPOTS.market.gourmet;image.alt="霧待ち市場。左に蒸し器、右にかき氷。";
      tray.append(image);box.append(tray);
      if(cup){
        tray.dataset.cup=cup.id;
        const fx=node("div","care-pour");
        fx.setAttribute("aria-hidden","true");
        for(let i=0;i<6;i++)fx.append(node("i"));
        tray.append(fx);
        const answer=node("p","care-thanks",cup.reply);
        answer.setAttribute("role","status");box.append(answer);
        const detail=node("button","care-buy","この屋台の一皿を見る ›");
        detail.onclick=()=>{
          const dish=document.querySelector('#km-panel .km-eat[data-meal="'+cup.meal+'"]');
          const meal=dish&&MEALS.find(m=>m.id===cup.meal);
          if(meal)showMealDetail(meal,{fromSpot:"market",fromWater:true});
          else if(typeof renderMeals==="function")renderMeals("track");
        };
        box.append(detail);toNotes(box);
        return;
      }
      for(const [id,label] of [["steam","蒸し器へ"],["ice","氷屋へ"]]){
        const choose=node("button","care-pick "+id,label);
        choose.onclick=()=>{
          if(!box.isConnected||p!==state.player||state.ui.screen!=="konron_map"||_kmSpot!=="market")return;
          const prev=p.islandCare, next=C.deliver(p,_kmSpot,id);
          if(!next)return;
          p.islandCare=next;
          let saved=false;try{saved=saveGame()!==false;}catch(_){}
          if(!saved){
            p.islandCare=prev;showInfoPopup("最初の一杯","記録が残せませんでした。まだどちらにも渡していません。");return;
          }
          root.Sfx?.play("fieldWater");
          paint();focusCard(box);
        };
        tray.append(choose);
      }
      box.append(node("p","","二つの甕がそろって市場へ着いた。最初に水を渡した屋台を、手帖に描いておこう。"));
    };
    paint();host.append(box);
  };
  root.appendIslandCareOffer = function (host, caseId, atPlace) {
    if (!C || caseId && caseId !== C.job.caseId) return;
    const p = state.player, v = C.offer(p);
    if (!v.known) return;
    const box = node('section', 'card care-offer');
    box._refreshIslandCare = () => {
      const parent = box.parentElement, next = box.nextSibling; if (!parent) return;
      box.remove(); const replacement = root.appendIslandCareOffer(parent, caseId, atPlace);
      if (replacement && next?.parentElement === parent) parent.insertBefore(replacement, next);
    };
    const cup=C.firstCup(p);
    box.append(node("small","care-kicker",v.paid?"留め具と縄　✓ 手入れ済み":"水番からのお願い"), node("h3","",v.title));
    if(atPlace)box.appendChild(carrier(v.paid));
    if(v.paid){
      box.append(node("p","care-thanks",cup?"二つの甕を運んで、最初の一杯を"+cup.name+"に渡した。":"水番「見て。手を離しても傾かない。今度は二つとも持っていこう」"));
      const carry=node("button","care-buy",cup?"市場の"+cup.name+"へ ›":"水番と霧待ち市場へ運ぶ ›");
      carry.onclick=()=>visit("market");box.append(carry);
      if(atPlace&&state.ui.backTo?.kind!=="finding")toNotes(box);
    } else {
      if(!atPlace)box.append(node("p","",v.detail));
      const budget=v.affordable ? (atPlace?"直すと手元に "+coins(v.remaining):"材料代 "+coins(v.cost)+"　／　見るだけなら無料") :
        "材料代 "+coins(v.cost)+"　あと "+coins(v.cost-v.coins);
      box.append(node("p","care-budget",budget));
      if(!atPlace){
        const visit=node("button","secondary","配水小屋で、水番と実物を見る");visit.onclick=go;box.appendChild(visit);
      }else{
        const buy = node('button', 'care-buy', '材料代300コインで一緒に直す'); buy.disabled = !v.affordable;
        buy.onclick = () => {
          if (state.player !== p || !box.isConnected || state.ui.screen!=='konron_map' || _kmSpot!==C.job.spotId) return;
          const result = C.purchase(p);
          if (!result.ok) { showInfoPopup('水番との手入れ', result.error); return; }
          const oldCoins = p.coins, hadCare = Object.hasOwn(p, 'islandCare'), oldCare = p.islandCare;
          p.coins = result.coins; p.islandCare = result.care;
          let saved = false; try { saved = saveGame() !== false; } catch (_) {}
          if (!saved) {
            p.coins = oldCoins; if (hadCare) p.islandCare = oldCare; else delete p.islandCare;
            showInfoPopup('手入れの記録', '記録を保存できませんでした。材料代は引いていません。保存できる状態にして、もう一度お試しください。'); return;
          }
          if (typeof recomputeAssets === 'function') recomputeAssets(state);
          if (typeof updateHeader === 'function') updateHeader();
          root.Sfx?.play("fieldStone");
          if(typeof _kmRenderPanel==="function")_kmRenderPanel({directed:true});
          const fixed=document.querySelector("#km-panel .care-offer");
          fixed?.querySelector(".care-carrier")?.classList.add("is-testing");
          focusCard(fixed);
        };
        box.appendChild(buy);
        if (!v.affordable) box.appendChild(node('p', '', '水番「急がなくていいよ。また棚田へおいで」'));
      }
    }
    if(atPlace&&!v.paid&&state.ui.backTo?.kind!=="finding")toNotes(box);
    if (v.paid && !atPlace) { const visit = node('button', 'secondary', '手入れした配水小屋へ会いに戻る'); visit.onclick = go; box.appendChild(visit); }
    host.appendChild(box);
    return box;
  };
  root.refreshIslandCareOffers = function () {
    document.querySelectorAll('.care-offer').forEach(box => { if (typeof box._refreshIslandCare === 'function') box._refreshIslandCare(); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
