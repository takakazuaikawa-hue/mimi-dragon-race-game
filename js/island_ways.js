// 「おでかけ」の入口。地図、遊ぶ場所、写真、旅の記録は同じ旅先へつながる。
// 今日の残り投数・手土産・人の居場所・天気は各遊びに聞く。開けただけで訪問・撮影・受け取りにはしない。
(function(root){
  "use strict";
  const types={
    shiori:["旅のしおり","案内所でしおりをもらう","market","案内所に寄る"],
    photoquiz:["この景色はどこ？","大翼通りの掲示板","ohzuba","掲示板を見る"],
    fishing:["釣りをする","霧港で竿を借りる","kirimina","釣り竿を借りる"],
    residents:["町の人に会う","いま、話を聞ける人","kirimina","声をかけに行く"],
    omiyage:["おみやげを選ぶ","市場でおみやげ棚をもらう","market","屋台のおじさんに会う"],
    meguri:["特別な景色","いまの空で探す","ushiome_dora","景色を見に行く"],
    diary:["日記を開く","歩いた道を振り返る","hotel","日記を受け取る"]
  };
  const selectors={fishing:".ipfishing-spot",residents:".ipresidents-btn",omiyage:".ipomiyage-btn",meguri:".ipmeguri-chip"};
  const can=id=>!!(id&&KONRON_SPOTS[id]&&_kmHiddenQuiet(id)&&_kmSpotOpen(KONRON_SPOTS[id]));
  const spotImage=id=>can(id)?KONRON_SPOTS[id].photo:"";
  const node=(tag,cl,text)=>{
    const el=document.createElement(tag);
    if(cl)el.className=cl;
    if(tag==="button")el.type="button";
    if(text!=null)el.textContent=text;
    return el;
  };
  function selector(key){return selectors[key]||null}
  function play(id){return IslandPlay.list.find(d=>d.id===id)}
  function listFor(key) {
    const def=play(key);
    if(!def||!types[key])return [];
    const gate=KM_PLAY_GATE[key];
    if(!gate?.self&&!kmPlayUnlocked(key)){
      const here=kmTourHere();
      let start=gate.spot==="*"?(can(here)?here:types[key][2]):gate.spot;
      if(gate.trail)start=Object.keys(KONRON_SPOTS).find(id=>can(id)&&!kmTourTrail().includes(id)&&KONRON_SPOTS[id].photo)||here||types[key][2];
      const s=KONRON_SPOTS[start];
      if(!s)return [];
      const remain=gate.trail&&Math.max(0,gate.trail-kmTourTrail().length);
      const title=remain>1?"今日あと"+remain+"か所　"+s.name+"へ":types[key][1];
      return [{id:start,title,reason:!can(start)?_kmTierRequirement(s.tier):"",gift:true}];
    }
    const picked=def.places?.()||[];
    return picked.filter(p=>can(p.id));
  }
  function openPlace(key,target) {
    if(!target)return;
    const id=target.id;
    if(!can(id)){
      const s=KONRON_SPOTS[id];
      if(s&&_kmHiddenQuiet(id))kmMoveTo(id);
      return;
    }
    const local=target.gift && key==="diary" && kmTourTrail().length+1<KM_PLAY_GATE.diary.trail;
    const act=local?"今日の道に加える":target.gift?types[key][3]:({fishing:"釣り場へ",residents:"話しかける相手を選ぶ",omiyage:"おみやげを見る",meguri:"景色を見つける"})[key];
    kmMoveTo(id,{play:key,playAction:act,requestGift:!!target.gift});
  }
  function choosePlaces(key,places,move) {
    const first=document.activeElement;
    const dialog=node("dialog","jl-sheet iw-sheet");
    const name=types[key][0];
    dialog.setAttribute("aria-label",name);
    const head=node("header"),x=node("button","jl-close","×");
    x.setAttribute("aria-label","閉じる");
    head.append(node("h2",null,name),x);
    const leave=()=>{dialog.close();dialog.remove();if(first?.isConnected)first.focus({preventScroll:true})};
    x.onclick=leave;
    dialog.oncancel=e=>{e.preventDefault();leave()};
    dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)leave()}};
    const body=node("div","jl-content");
    const current=kmTourHere();
    const ordered=places.slice().sort((a,b)=>Number(!!a.reason)-Number(!!b.reason)||Number(b.id===current)-Number(a.id===current));
    for(const p of ordered){
      const b=node("button","iw-place");b.dataset.place=p.id;
      if(spotImage(p.id)){
        const img=node("img");img.src=spotImage(p.id);img.alt="";img.loading="lazy";b.append(img);
      }
      const tx=node("span");
      tx.append(node("b",null,KONRON_SPOTS[p.id].name),node("small",null,p.reason||p.title));
      b.append(tx,node("strong",null,p.reason?"":"›"));
      b.disabled=!!p.reason;
      b.onclick=()=>{leave();move?.();openPlace(key,p)};
      body.append(b);
    }
    dialog.append(head,body);
    document.body.append(dialog);dialog.showModal();x.focus({preventScroll:true});
  }
  function nearby(key,area) {
    if(!area?.spots)return [];
    return listFor(key).filter(q=>area.spots.includes(q.id)&&!q.reason);
  }
  function start(key){
    const spots=listFor(key);
    if(!spots.length) {
      const hub=play(key)?.hub?.();
      if(hub && (kmPlayUnlocked(key)||key==="meguri"))hub.open();
      return;
    }
    if(spots.length===1&&!spots[0].reason)openPlace(key,spots[0]);
    else if(spots.length===1&&spots[0].gift)kmMoveTo(spots[0].id);
    else choosePlaces(key,spots);
  }
  function activities(){
    const group=node("div","iw-games");
    // 一度遊んだものを開くときも、図鑑の中で入口を探し直さなくていい。
    for(const key of ["fishing","photoquiz","residents","omiyage","meguri","shiori","diary"]){
      const d=play(key),h=d?.hub?.();
      if(!h)continue;
      const [title,,defaultId]=types[key];
      const p=listFor(key),open=kmPlayUnlocked(key);
      const avail=p.filter(e=>!e.reason);
      const route=p[0]?.gift;
      const picture=(key==="residents" && spotImage(avail[1]?.id))||spotImage(avail[0]?.id)||spotImage(defaultId)||h.img||"images/konron/island_aerial.webp";
      const tile=node("div","iw-game"+(route?" unlock":""));
      const b=node("button","iw-start");
      b.dataset.game=key;
      const img=node("img");img.alt="";img.src=picture;img.loading="lazy";
      const tx=node("span");
      const sub=route?(p[0].reason||p[0].title):
        key==="meguri"&&!avail.length?"今の空では見つからない　見頃を調べる":
        key==="residents"&&avail.length?avail[0].title+(avail.length>1?" ほか":""):
        key==="fishing"?"今日投げられる水辺　"+avail.length+"か所":
        key==="omiyage"?"今日選べる店　"+avail.length+"か所":avail[0]?.title||h.sub;
      tx.append(node("b",null,title),node("small",null,sub));
      b.append(img,tx,node("strong",null,"›"));
      b.onclick=()=>start(key);
      tile.append(b);
      if(open&&d.places){
        const log=node("button","iw-log");
        log.innerHTML=kmPlayCrest(key,"iph-crest--sm");
        log.append(node("span",null,h.title+"　"+h.sub));
        log.onclick=()=>d.hub().open();
        tile.append(log);
      }
      group.append(tile);
    }
    return group;
  }
  function show(key,scroll=false){
    const app=document.querySelector("#app.kt-page");
    if(!app?.querySelector(".iw-nav"))return;
    if(key==="play"){
      const slot=app.querySelector(".iw-play");
      if(slot)slot.replaceChildren(activities());
    }
    app.dataset.way=key;
    if(key!=="map"||(!_kmSpot&&!_kmArea))app.dataset.depth="island";
    for(const b of app.querySelectorAll(".iw-nav button"))b.setAttribute("aria-pressed",String(b.dataset.way===key));
    for(const n of app.querySelectorAll("[data-section]"))n.hidden=n.dataset.section!==key;
    if(scroll){
      const top=app.querySelector(".iw-nav");
      top.scrollIntoView({block:"start",behavior:"instant"});
      top.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    }
  }
  // 場所や地区から、島ぜんたいの地図へ。
  function whole(){
    _kmSpot=null;_kmArea=null;
    _kmRenderPanel();
    const stage=document.querySelector(".km-stage");
    if(stage)_kmMarkSel(stage);
    show("map",true);
  }
  function to(key){
    if(!konronMapUnlocked())return;
    if(state.ui.screen!=="konron_map")renderKonronMap();
    show(key,true);
  }
  function context(panel,spot,areaId,up){
    const row=panel.parentElement?.querySelector(".iw-actions");
    if(!row)return false;
    // いま見ている深さ（島 → 地区 → 場所）。深さごとに、選ぶものを一種類にする（docs/PLAYER_JOURNEY.md）。
    const page=panel.closest("#app");
    if(page)page.dataset.depth=spot?"spot":areaId?"area":"island";
    if(row.querySelector(".iw-trace")?.getAttribute("aria-expanded")==="true")row.querySelector(".iw-trace").click();
    const handle=row.querySelector(".iw-position"),area=spot?_kmAreaOf(spot):KONRON_AREAS.find(a=>a.id===areaId);
    const back=!!(spot&&area?.spots.length>1);
    handle.replaceChildren();
    if(back){
      const b=node("button","iw-up","← "+area.name+"の地図");
      b.onclick=up;
      handle.append(b);
    }else if(spot)handle.textContent=KONRON_SPOTS[spot]?.name||"現地";
    else if(area){
      const b=node("button","iw-up","← 島の地図");
      b.onclick=whole;
      handle.append(b);
    }else handle.textContent="行きたい地区を選ぶ";
    return back;
  }
  function footprints(stage,actions){
    const trace=node("button","iw-trace"),past=node("div","iw-past");
    past.id="iw-today";past.hidden=true;
    trace.setAttribute("aria-controls",past.id);
    const set=open=>{
      past.hidden=!open;
      stage.classList.toggle("iw-tracing",open);
      trace.setAttribute("aria-pressed",String(open));
      trace.setAttribute("aria-expanded",String(open));
      trace.innerHTML=kmGi("footprints")+(open?" 足あとを閉じる":" 今日の足あと");
    };
    const close=()=>{set(false);past.replaceChildren()};
    function view(){
      const here=kmTourHere(),steps=kmTourTrail().filter(can).slice(-24);
      set(true);
      past.replaceChildren();
      if(!steps.length){
        past.append(node("p","","今日、地図から訪れた場所がここに残ります。"));
      }else{
        // 地図では重なってしまう近い場所も、歩いた順に一つずつたどれる。
        const list=node("ol");
        list.reversed=true;
        list.setAttribute("aria-label","新しい順に、今日訪れた場所");
        steps.reverse().forEach((id,i)=>{
          const spot=KONRON_SPOTS[id],item=node("li"),b=node("button"),current=id===here;
          b.dataset.foot=id;
          b.append(node("span","",steps.length-i));
          if(spot.photo){const im=node("img");im.src=spot.photo;im.alt="";im.loading="lazy";b.append(im)}
          const line=node("span");
          line.append(node("small","",_kmAreaOf(id)?.name||""),node("b","",spot.name));
          b.append(line,node("em","",current?"いまここ":"もう一度 ›"));
          b.onclick=()=>{
            if(!stage.isConnected||!can(id))return;
            close();
            kmMoveTo(id,current?{quiet:true,deferGift:true}:undefined);
          };
          item.append(b);list.append(item);
        });
        past.append(list);
      }
      const bar=document.querySelector(".kmh-bar");
      const height=stage.getBoundingClientRect().height+actions.offsetHeight+past.offsetHeight;
      const pad=bar?.offsetHeight?bar.offsetHeight+12:8;
      const top=stage.getBoundingClientRect().top;
      if(height+pad<innerHeight){
        if(top<pad||top+height>innerHeight){
          stage.scrollIntoView({block:"start",behavior:"instant"});
          scrollPlayAreaBy(-pad);
        }
      }else{
        past.scrollIntoView({block:"center",behavior:"instant"});
      }
    }
    trace.onclick=()=>past.hidden?view():close();
    const esc=e=>{
      if(e.key!=="Escape"||past.hidden)return;
      e.preventDefault();e.stopPropagation();close();trace.focus({preventScroll:true});
    };
    trace.onkeydown=past.onkeydown=esc;
    actions.append(trace);
    actions.after(past);
    set(false);
  }
  function mount(app,stage) {
    if(!stage||!app||app.querySelector(".iw-nav"))return;
    const map=stage.parentElement;
    const nav=node("nav","iw-nav");
    nav.setAttribute("aria-label","崑崙島のおでかけ");
    for(const [key,title,icon] of [["map","地図で選ぶ","map"],["play","遊びで選ぶ","fish"],["photo","写真で選ぶ","camera"],["book","旅の記録","notebook"]]){
      const b=node("button");
      b.dataset.way=key;
      b.innerHTML=kmGi(icon);
      b.append(node("span",null,title));
      b.onclick=()=>key==="map"?whole():show(key,false);
      nav.append(b);
    }
    const sections={};
    for(const key of ["map","play","photo","book"]){
      const block=node("div","iw-pane iw-"+key);
      block.dataset.section=key;
      sections[key]=block;
    }
    const header=app.querySelector(".kt-hero");
    (app.querySelector(".kmh-bar")||header).after(nav,sections.map,sections.play,sections.photo,sections.book);
    const put=(key,sel)=>{for(const e of app.querySelectorAll(":scope > "+sel))sections[key].append(e)};
    const [fHead,photoHead,mapHead,moreHead]=app.querySelectorAll(":scope > .kt-head");
    mapHead?.remove();moreHead?.remove();
    stage.classList.add("kma-places");
    const short={city:"港町",falls:"瀑布",race:"レース場",sanctum:"竜舎林",onsen:"温泉郷",cliff:"崖線",beach:"南岸",fishing:"ホシウオ村",okuchi:"奥地"};
    for(const b of stage.querySelectorAll(".km-areapin")){
      const a=KONRON_AREAS.find(x=>x.id===b.dataset.area);
      if(!a)continue;
      b.classList.add("kma-dot"); b.dataset.x=a.mx;b.dataset.y=a.my;
      b.style.setProperty("--dc",a.color);b.setAttribute("aria-label",a.name);
      b.title=a.name;
      b.innerHTML='<i>'+kmAreaGi(a)+'</i><em>'+short[a.id]+'</em>';
    }
    // 全島の地図には九つの地区。各地区の中の地名は建物を押してから現れる。
    map.querySelector(".km-legend")?.remove();
    const actions=node("div","iw-actions");
    actions.append(node("div","iw-position","行きたい地区を選ぶ"));
    stage.after(actions);
    footprints(stage,actions);
    sections.map.append(map);
    put("map",".sa-trip-dock");
    put("map",".kmp");
    put("map",".id-entry");
    put("map",".km-pm--serial");
    put("map",".kt-now");
    put("photo",".km-pm");
    if(photoHead)sections.photo.append(photoHead);
    put("photo",".kt-tabs");put("photo",".kt-rail");
    if(fHead)sections.photo.append(fHead);
    put("photo",".kt-feature");
    put("book",".km-tnrow");put("book",".kt-more");put("book",".kt-toKiko");
    root.IslandMapLabels?.bind(stage.parentElement);
    show("map");
  }
  function pin(key){
    const target=document.querySelector(".iw-nav [data-way=\""+key+"\"]");
    if(target)target.focus({preventScroll:true});
    show(key,true);
  }
  root.IslandWays={mount,whole,context,show,to,start,listFor,activities,selector,pin,nearby,choosePlaces,openPlace};
})(window);
