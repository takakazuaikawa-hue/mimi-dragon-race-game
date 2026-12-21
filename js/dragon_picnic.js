// 竜とミミの差し入れ。匂いを試しただけでは、食べた品、絆、所持金は変わらない。
// 料理は食べ歩きと同じものを使い、大好物の記録は竜が実際に食べたときだけ。
(function(root){
  "use strict";
  const aromas={
    t_yakitori:["甘辛だれ","串を返すと、たれが炭にじゅっ。"],
    t_ramen:["背脂","湯切りの、しゃんしゃんという音。"],
    t_dote:["煮込む味噌","ぐつぐつ。鍋の中で味噌が煮えています。"],
    t_dango:["きなこ","ふわっと、きなこのやさしい匂い。"],
    t_dog:["鉄板の音","ぱちっ。鉄板で皮がはじける音！"],
    h_onigiri:["炊きたて","手のひらに、炊きたての湯気。"],
    h_tkg:["生たまご","からん、と卵を割る音。"],
    h_toast:["焼きたて","耳のところが、こんがり。"],
    h_nabe:["白菜の湯気","とろとろの白菜から、甘い湯気。"],
    h_curry:["スパイス","袋を開けたら、鼻がむずむず。"],
    t_kakigori:["冷たい音","しゃっ、しゃっ。氷を削る音。"],
    t_nikuman:["せいろ","ふたの隙間から、真っ白い湯気。"],
    t_ikayaki:["焦げ醤油","海の匂いと、醤油の焼ける匂い。"],
    h_medama:["焼きたまご","黄身のまわりがカリカリです。"],
    h_cupmen:["夜食の湯気","紙のふたが、ぴょこんと跳ねた。"],
    h_banana:["甘い果物","皮をむくと、甘い匂いが広がった。"],
    t_takoyaki:["踊る鰹節","くるっと返して、鰹節がひらひら。"],
    t_corn:["炭火の煙","粒が、ぷちっ。甘い煙が立った。"],
    t_amazake:["麹の甘さ","甘い麹の湯気で、鼻までぽかぽか。"],
    t_wataame:["ざらめ","焦げたざらめが、白い雲に。"],
    h_natto:["ねばねば","お箸を持ち上げたら、糸がびよーん。"],
    h_ochazuke:["のりとお茶","湯気の中で、刻みのりがほどけていく。"],
    h_yakimeshi:["中華鍋","かんっ、かんっ。鍋でごはんが跳ねた！"],
    h_sausage:["朝の油","フライパンの上で、小さな足が開いた。"]
  };
  const moments={
    poro:"ポロ、鼻の先にケチャップが……あっ、自分の舌で届いた！",
    raiou:"一瞬でなくなった。空のお皿に、鰹節が一枚、ひらり。",
    souten:"あっ、パンを飛ばさないように、翼をぎゅっとたたんでる！",
    glaze:"海より青い鼻の先で、黄色い皮がゆらゆら。",
    fugaku:"大きな口を、ほんの少しだけ開けて、糸を一本ずつ。",
    goka:"ぽん、と鼻息でごはんを浮かせて、ぱくっ！",
    yomi:"器を両手で包んで、最後の一滴まで大事そうに。",
    phenix:"鰹節がひらひらするたび、頭の羽もふわふわ。"
  };
  // 同じ竜なら差し入れを中断しても候補も順番も変わらない。レース用の乱数を使わない。
  function samples(id,list,fav){
    const pool=list.filter(m=>!m.quiz&&m.id!==fav.id&&aromas[m.id]);
    if(pool.length<2)return [fav,...pool];
    let k=19;
    for(const l of id)k=(k*17+l.charCodeAt(0))>>>0;
    const a=pool.splice(k%pool.length,1)[0];
    const picks=[a,pool[(k>>>5)%pool.length]];
    picks.splice((k>>>2)%3,0,fav);
    return picks;
  }
  const price=m=>typeof mealPrice==="function"?mealPrice(m):100;
  const coins=n=>n.toLocaleString("ja-JP");
  const name=d=>d.id==="poro"?"ポロ":d.name.split("竜").at(-1)||d.name;
  function eligible(id){
    return id==="poro" ? typeof poroFound==="function"&&poroFound() : !!state.player.collection?.[id]?.scouted;
  }
  function offer(id,meal){return serveDish(id,meal,false)}
  // 買うときは必ず一皿の代金を支払う。手伝いは、目の前で一舟を渡せた時だけ
  // 店が材料を出す。前払い、引換券、翌日への持ち越しはない。
  function serveDish(id,meal,kitchen) {
    const m=MEALS.find(x=>x.id===meal&&!x.quiz), d=dragonById(id);
    if(!d||!m||!eligible(id)||!mealEaten(meal))return {error:"まだ味を知らない料理です。"};
    const e=poroColEntry(id), care=stableCare(id);
    if(care.f)return {error:"今日の分はもう食べました。"};
    const before=e.affection||0, fee=kitchen?0:price(m), wallet=state.player.coins;
    if(!Number.isSafeInteger(wallet)||!Number.isSafeInteger(fee)||fee<0||wallet<fee)return {error:"差し入れには "+coins(fee)+" コイン必要です。"};
    const special=dragonFavFood(d)?.id===meal;
    const oldFav=e.favFound, oldAff=e.affection;
    care.f=true;
    state.player.coins-=fee;
    const after=raiseAffection(id,special?12:6,false);
    if(special)e.favFound=true;
    try{
      if(saveGame())return {before,after,special};
    }catch(err){}
    // 保存できなければ、一日一回の権利と支払いも元に戻す。
    care.f=false;
    state.player.coins=wallet;
    if(oldFav===undefined)delete e.favFound;else e.favFound=oldFav;
    if(oldAff===undefined)delete e.affection;else e.affection=oldAff;
    return {error:kitchen?"差し入れを保存できませんでした。":"保存できなかったので、料理代を戻しました。"};
  }
  function mealTrip(m,opts) {
    const back=state.ui.backTo;
    if(!opts?.fromSpot || back?.kind!=="snack" || back.focus!==m.id ||
       !eligible(back.id) || !dragonById(back.id))return null;
    const d=dragonById(back.id);
    return {id:d.id,go:()=>{
      if(state.ui.backTo===back)state.ui.backTo=back.prior||null;
      const top=document.querySelector("#app .topback");
      if(top)root.JourneyLinks?.hook(top,state.ui.screen);
      if(typeof kmTourUpdateHereBar==="function")kmTourUpdateHereBar();
      showDragonDetail(d.id,{dish:m.id});
    }};
  }
  function serve(box,d,{start,back,leave}) {
    const id=d.id, guest=name(d), fav=dragonFavFood(d);
    if(!fav||!eligible(id)||stableCare(id).f)return back("今日のごはんは、もうおしまい。");
    const remember=!!poroColEntry(id).favFound;
    const basket=MEALS.filter(m=>!m.quiz&&mealEaten(m.id));
    const foods=samples(id,MEALS,fav);
    const button=(parent,cls,label,fn)=>{
      const b=el("button",cls);b.type="button";b.textContent=label;b.onclick=fn;parent.append(b);return b;
    };
    box.classList.add("dd-serving");
    box.replaceChildren();
    const top=el("div","dp-top");
    button(top,"dp-back","‹ "+guest,()=>back(""));
    top.append(el("b","",giCoin()+coins(state.player.coins)));
    const inside=el("div","dp-tray");
    box.append(top,inside);
    const scene=el("div","dp-yard");
    const actor=el("img","dp-pal");actor.src="images/dragons/"+id+".png";actor.alt=d.name;
    const breeze=el("div","dp-breeze","<i></i><i></i><i></i>");
    const glow=el("div","dp-glow","<i>♥</i><i>♥</i><i>♥</i>");
    scene.append(actor,breeze,glow);
    const wind=el("div","dp-scent");
    const tasting=el("div","dp-tasting");
    const menu=el("details","dp-shelf");
    const familiar=remember&&basket.some(m=>m.id===fav.id);
    const dot=el("div","dp-tip");dot.setAttribute("role","status");
    dot.textContent=familiar?"お気に入りの一皿です。":"気になる匂いを、ひとつ選んでみよう。";
    inside.append(scene,dot,wind,tasting);
    const tap=m=>{
      if(!box.isConnected)return;
      const hit=m.id===fav.id, tasted=mealEaten(m.id), pos=foods.findIndex(x=>x.id===m.id);
      for(const b of wind.children)b.setAttribute("aria-pressed",String(b.dataset.meal===m.id));
      scene.style.setProperty("--direction",pos<0?0:pos-1);
      scene.dataset.step=String(pos);
      scene.classList.remove("sniff","yes");
      void actor.offsetWidth;
      scene.classList.add("sniff");
      scene.classList.toggle("yes",hit);
      dot.textContent=hit?guest+"が、お皿の前から離れない！":
        foods.indexOf(fav)<pos?"……鼻先は、もっと左を向いています。":pos<0?"しっぽが、ゆっくり揺れています。":"……鼻先は、もっと右を向いています。";
      menu.open=false;
      tasting.replaceChildren();
      const message=el("div","dp-food");
      if(!tasted){
        const stall=m.where?root.JourneyLinks?.kitchen(m,id):null;
        const path=stall?stall.name:m.where?"屋台が開いたら、もう一度。":"家でひと口、味見する";
        message.textContent=aromas[m.id]?.[1]||m.scent||"初めての香り。";
        tasting.append(message);
        if(!m.where || stall){
          const mine=hungerFreeMealOk()?"おごり":coins(price(m))+"枚";
          const route=button(tasting,"dp-order",path+" ›",()=>{
            if(stall){leave(stall.go);return;}
            showMealDetail(m,{snack:{id,go:()=>serve(box,d,{start:m.id,back,leave})}});
          });
          route.append(el("small","","ミミの味見 "+mine+"　差し入れ "+coins(price(m))+"枚"));
          if(!hungerFreeMealOk()&&state.player.coins>=price(m)&&state.player.coins<price(m)*2&&root.StallKitchen?.available()){
            tasting.append(el("small","dp-alt","味見のあと、差し入れ分は店番でも。"));
          }
        }else tasting.append(el("small","dp-closed",konronMapUnlocked()?"まだ行けない屋台です。":"単勝で一着を当てたら、島の屋台を訪ねられます。"));
      }else{
        message.textContent=m.name;
        tasting.append(message);
        const thanksForMeal=result=>{
          if(!box.isConnected)return;
          if(typeof updateHeader==="function")updateHeader();
          root.Sfx?.play(result.special?"legendary":"coin");
          const thanks=result.special ? moments[id]||guest+"のしっぽが、さっきから止まらない！" :
            guest+"は、ゆっくり味わって小さく鳴いた。";
          back((result.special?"大好物！　":"")+thanks+"　絆 ＋"+(result.after-result.before));
          _bondRankUpToast(d,result.before,result.after,box);
        };
        const enough=state.player.coins>=price(m);
        if(enough)button(tasting,"dp-order",guest+"にあげる　"+coins(price(m))+"枚",()=>{
          const result=offer(id,m.id);
          if(result.error){dot.textContent=result.error;return;}
          thanksForMeal(result);
        });
        else message.append(el("small","dp-alt","買うなら、あと "+coins(price(m)-state.player.coins)+" 枚"));
        if(root.StallKitchen?.available()){
          const owner=state.player;
          const cook=button(tasting,"dp-cook"+(enough?"":" dp-only"),"縁日でたこ焼き屋を手伝う　›",()=>{
            if(!cook.isConnected||state.player!==owner)return;
            root.StallKitchen.open({guest,name:m.name,photo:m.photo,
              accept:()=>cook.isConnected&&state.player===owner?serveDish(id,m.id,true):null,thanks:thanksForMeal});
          });
          cook.append(el("small","","お礼に店が "+guest+"の分を用意　・　無料"));
        }
      }
      top.querySelector("b").innerHTML=giCoin()+coins(state.player.coins);
      inside.scrollTo?.({top:0});
    };
    const draw=()=>{
      wind.replaceChildren();
      for(const m of foods){
        const b=button(wind,"dp-plate","",()=>{tap(m);root.Sfx?.play(m.id===fav.id?"paho":"click");});
        b.dataset.meal=m.id;
        const seen=!m.where||mealEaten(m.id);
        const image=el("span","dp-pic");
        if(seen&&m.photo){
          const img=el("img");img.alt="";img.src=m.photo;image.append(img);
        }else image.innerHTML=mealSilhouetteHTML(m);
        b.append(image,el("span","",aromas[m.id]?.[0]||"香り"));
        b.setAttribute("aria-label",aromas[m.id]?.[0]+"の匂いを試す");
      }
    };
    draw();
    if(basket.length){
      menu.append(el("summary","","覚えた料理から選ぶ　"+basket.length+"品"));
      const list=el("div","dp-list");menu.append(list);inside.append(menu);
      for(const m of basket){
        const b=button(list,"dp-known",m.name,()=>tap(m));
        if(m.photo){const img=el("img");img.src=m.photo;img.loading="lazy";img.alt="";b.prepend(img);}
        b.append(el("small","",coins(price(m))+"枚"));
      }
      menu.ontoggle=()=>{if(menu.open)inside.scrollTop=menu.offsetTop-inside.offsetTop-5;};
    }
    if(start&&basket.some(m=>m.id===start))tap(MEALS.find(m=>m.id===start));
    else if(familiar)tap(fav);
  }
  root.DragonPicnic={serve,eligible,mealTrip,offer,samples,aromas};
})(typeof window!=="undefined"?window:globalThis);
