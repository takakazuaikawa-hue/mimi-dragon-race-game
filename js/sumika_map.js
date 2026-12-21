// スミカの地図。撮影そのものは島めぐりのカメラ、行き帰りも通常の島の道を使う。
// ゲームのセーブには写真や文章を複製せず、プレイヤーが窓口で付けた丸と出典だけ残す。
(function (root) {
  "use strict";
  const stops = {
    ryu_mizunomi: ["木陰を歩く", "この木陰、わたくしもよく通ります。……でも、今度はここで立ち止まってみますね。", "flag"],
    tanada: ["棚田の小径", "田んぼの間の、細い道ですね。朝のうちに歩いてみたくなりました。", "stall"],
    market: ["市場の屋台", "ここを通るなら、おなかを空かせて行かないと。……お昼の休憩に、間に合うでしょうか。", "stall"]
  };
  const angle = a => ["wide","tight","tilt"].includes(a);
  const between = (n,lo,hi) => Number.isInteger(n) && n >= lo && n <= hi;
  const place = id => typeof id === "string" && typeof KONRON_SPOTS !== "undefined" &&
    Object.hasOwn(KONRON_SPOTS,id) && KONRON_SPOTS[id];
  function picture(p, id, copy) {
    const s=place(id), k=p?.kurashi, best=k?.photoStars?.[id];
    if (!s?.photo || id==="admin" || !k?.spotsSeen?.[id] || !between(best,1,3)) return;
    const stars=copy ? copy.stars : best;
    const view=copy ? copy.angle : k.photoAngles?.[id] || "wide";
    if (!between(stars,1,best) || !angle(view)) return;
    return {id, angle:view, stars, src:s.photo, name:s.name};
  }
  // 16:9 の出来上がりから、構図で拡大・回転する前の位置を読む。
  // すぐ近くに物が写っているときだけ具体的に返す。写っていない物で気持ちを決めつけない。
  function detail(pic) {
    const size=pic.angle==="tilt"?1.25:pic.angle==="tight"?1.7:1;
    const t=pic.angle==="tilt"?Math.PI/30:0;
    const dx=(pic.x-50)/size,dy=(pic.y-50)/size;
    const x=50+dx*Math.cos(t)-dy*Math.sin(t)*9/16;
    const y=50+dx*Math.sin(t)*16/9+dy*Math.cos(t);
    const near=(a,b,rx,ry)=>((x-a)/rx)**2+((y-b)/ry)**2<=1;
    if(pic.id==="ryu_mizunomi"){
      if(near(17,73,11,15))return "手前のお供えの鉢！　……わたくし、奥の竜ばかり見ておりました。";
      if(near(27,40,12,12))return "あ、水を飲んでいますね。ミミ様、こちらの岸で、ずいぶん静かにしていらしたのでは？";
      if(near(55,67,25,16))return "水に映っているところだけ、もう一枚の森のようですね。";
      if(near(31,12,21,14))return "木の間から、こんなに光が。わたくしがいつも歩くのは、もう少し日の高い頃です。";
    }
    if(pic.id==="tanada"){
      if(near(14,39,11,22))return "小屋があるのですね。道だけ引いて、こんな目印を描き落とすところでした。";
      if(near(84,26,13,16))return "まあ……。小さな丸の中に、もう一つお日さまが。";
      if(near(86,63,19,14))return "田んぼの水まで金色です。朝のうちに通ること、と書き添えましょう。";
    }
    if(pic.id==="market"){
      if(near(49,12,11,12))return "屋台の向こうに山の煙まで。わたくし、いつも食べ物のほうばかり……。";
      if(near(41,35,31,13))return "提灯が、奥までずっと。一本ずつ描いたら、この地図では足りませんね。";
      if(near(77,70,15,19))return "この屋台の前は、わたくしも歩くのが遅くなります。";
    }
    if(pic.id==="racecourse"){
      if(near(48,80,18,16))return "あら、ずいぶん近い。ここからですと、足音がお腹まで響きそうです。";
      if(near(20,51,20,18))return "竜が走っているのに、お客さまのほうに丸ですか。……皆さま、いい顔ですね。";
    }
    if(pic.id==="ryusha"&&near(31,67,15,17))return "ここにも、もう一頭。木陰で休んでいると、つい見逃してしまいますね。";
    if(pic.id==="makemeshi"&&near(39,30,9,14))return "この『麺』の一文字。負けた日は、遠くからでもすぐに見つかります。";
  }
  function album(p) {
    const k=p?.kurashi, list=k?.pencilMap;
    if (!Array.isArray(list) || !k.spotsSeen?.admin) return [];
    const seen=new Set(), rows=[];
    for (const row of list.slice(0,100)) {
      const pic=picture(p,row?.id,row);
      if (!pic || seen.has(pic.id) || !between(row.x,0,100) || !between(row.y,0,100) ||
          row.at!=="admin" || !between(row.race,1,p.completedRaces) || typeof row.inChapter!=="boolean") continue;
      seen.add(pic.id);
      rows.push({...pic,x:row.x,y:row.y,race:row.race,inChapter:row.inChapter,
        reply:detail({...pic,x:row.x,y:row.y}) || stops[pic.id]?.[1] || "ミミ様、そこでしたか。……その場所を気にして通ったことは、一度もありませんでした。"});
    }
    return rows;
  }
  function first(p) { return album(p).find(r=>r.inChapter); }
  function save(p,pic,point) {
    if (state.player!==p || !available() || !at("admin") || !point || !picture(p,pic.id,pic)) return;
    const k=p.kurashi, before=k.pencilMap, list=album(p);
    if (list.some(r=>r.id===pic.id)) return;
    const row={id:pic.id,stars:pic.stars,angle:pic.angle,x:point.x,y:point.y,race:p.completedRaces,
      at:"admin",inChapter:!chapterRead("4")};
    k.pencilMap=[...list.map(({id,angle,stars,x,y,race,inChapter})=>({id,angle,stars,x,y,race,inChapter,at:"admin"})),row];
    const kept=album(p).find(d=>d.id===pic.id);
    try { if (kept && saveGame()) return kept; }
    catch (_) { /* 窓口で再試行できるように、記録を戻す。 */ }
    if (before===undefined) delete k.pencilMap; else k.pencilMap=before;
  }
  const available=()=>chapterRead("3") && konronMapUnlocked() && _kmSpotOpen(place("admin"));
  const at=id=>state.ui.screen==="konron_map" && kmTourHere()===id;
  function node(tag,cls,label) {
    const n=document.createElement(tag);
    if (cls) n.className=cls;
    if (label) n.textContent=label;
    return n;
  }
  function button(host,cls,label,go) {
    const b=node("button",cls,label);
    b.type="button";b.onclick=go;host.append(b);return b;
  }
  function image(src,alt="") {
    const im=node("img");im.src=src;im.alt=alt;im.draggable=false;return im;
  }
  // 窓口で覚えた丸を、決勝線の向こうの一枚にも描ける。座標は写真に対する百分率。
  function pencil(photo,draw,initial,scroll=false){
    let point=initial,pen=null;
    photo.tabIndex=0;photo.setAttribute("role","button");
    photo.setAttribute("aria-label","見せたいところをタップ。矢印キーでも丸を移動できます");
    const mark=(x,y)=>{
      const percent=v=>Math.min(100,Math.max(0,Math.round(v)));
      point={x:percent(x),y:percent(y)};
      draw(point);
    };
    const pointAt=e=>{
      const r=photo.getBoundingClientRect();
      mark((e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height);
    };
    photo.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      // 画面の大きな写真では、指で縦にスクロールしただけの時は印を残さない。
      const tap=scroll&&e.pointerType==='touch'&&!e.target.closest('.sm-ink');
      pen={id:e.pointerId,tap};
      photo.setPointerCapture(pen.id);
      if(!tap)pointAt(e);
    };
    photo.onpointermove=e=>{if(pen?.id===e.pointerId&&!pen.tap)pointAt(e);};
    photo.onpointerup=e=>{
      if(pen?.id!==e.pointerId)return;
      if(pen.tap)pointAt(e);
      pen=null;
    };
    photo.onpointercancel=photo.onlostpointercapture=()=>{pen=null};
    photo.onkeydown=e=>{
      const dir={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]," ":[0,0],Enter:[0,0]}[e.key];
      if(!dir)return;
      e.preventDefault();mark((point?.x??50)+dir[0],(point?.y??50)+dir[1]);
    };
    photo.onclick=e=>{if(!e.detail&&!point)mark(50,50)};
  }
  function annotate(host,pic) {
    if (!between(pic?.x,0,100) || !between(pic?.y,0,100)) return;
    host.classList.add("sm-marked");host.dataset.angle=pic.angle;
    let ink=host.querySelector(".sm-ink");
    if (!ink) { ink=node("i","sm-ink");ink.setAttribute("aria-hidden","true");host.append(ink); }
    ink.style.left=pic.x+"%";ink.style.top=pic.y+"%";
  }
  function snapshot(p) {
    const card=node("span","sm-photo");
    card.dataset.angle=p.angle;
    card.append(image(p.src,p.name));
    annotate(card,p);
    return card;
  }
  function arrive(id,opts,then) {
    const owner=state.player;
    if (!available() || !_kmSpotOpen(place(id)) || !_kmHiddenQuiet(id) ||
        !kmGotoSpot(id,{deferGift:true,quiet:kmTourHere()===id,...opts})) return false;
    kmAfterReveal(()=>{
      if (state.player===owner && at(id) && !document.querySelector(".kmr,dialog[open],.pg-modal,.dlg-overlay:not(.hidden)")) then();
    },45);
    return true;
  }
  function trip(id) {
    if (chapterRead("4")) root.JourneyLinks?.remember("pencil");
    else root.JourneyLinks?.remember("map");
    return arrive(id,{picture:true,pencil:"カメラを構える"},()=>_kmStartShoot(id,{pencil:true}));
  }
  function returnWith(pic) {
    if (!pic || !available()) return;
    const old=album(state.player).find(r=>r.id===pic.id);
    if (at("admin")) { counter(old || pic,!!old); return; }
    arrive("admin",{pencil:old?"スミカと地図を開く":"窓口に写真を広げる"},()=>counter(old || pic,!!old));
  }
  function afterShot(id,stars,detail) {
    const shot=picture(state.player,id,{stars,angle:detail.angle});
    if (shot) returnWith(shot);
  }
  // 行政街なら地図をもう一度広げられる。撮影しただけで押印したことにはならない。
  function atSpot(panel,id,shooter) {
    if (!shooter || !available()) return;
    const p=state.player;
    if (id==="admin") {
      const go=node("button","sm-visit","スミカと地図を広げる　›");
      go.onclick=book;shooter.after(go);return;
    }
    if (chapterRead("4") && state.ui.backTo?.kind!=="pencil") return;
    const pic=picture(p,id);
    if (!pic || album(p).some(d=>d.id===id)) return;
    const b=node("button","sm-visit","この一枚をスミカに見せる　›");
    b.onclick=()=>returnWith(pic);shooter.after(b);
  }
  function counter(pic,already) {
    if (!at("admin") || !available() || document.querySelector(".sm-counter[open]")) return;
    const p=state.player,d=node("dialog","sm-counter");
    const close=()=>d.close();
    d.setAttribute("aria-label","行政街　スミカの窓口");
    d.onclose=()=>d.remove();
    const top=node("header","sm-window");
    const actor=image("images/cast/stand/sumika_smile.webp","スミカ");
    const headline=node("div");
    const words=node("p","","「"+pic.name+"」ですね。ミミ様が見せたいのは、どのあたりですか？");
    words.setAttribute("aria-live","polite");
    headline.append(node("b","","スミカ"),words);top.append(actor,headline);
    const paper=node("div","sm-desk");
    const mount=node("div","sm-print");
    const photo=snapshot(pic);
    mount.append(photo,node("b","",pic.name));
    const acts=node("div","sm-actions");
    paper.append(mount,acts);d.append(top,paper);
    const quit=button(d,"sm-close","×",close);
    quit.setAttribute("aria-label","窓口を出る");
    function done(saved) {
      photo.replaceWith(snapshot(saved));
      actor.src="images/cast/stand/sumika_happy.webp";
      words.textContent=saved.reply;
      acts.replaceChildren();
      acts.append(node("b","sm-stamp",already?"二人の地図　／　"+saved.name:"スミカの地図に、一枚増えた！"));
      if (!chapterRead("4")) {
        const go=node("div","sm-next");acts.append(go);
        appendNextStoryEncounter(go,["4"]);
        go.addEventListener("click",e=>{if(e.target.closest("button"))close()},true);
      }
      button(acts,"sm-another","地図を広げる",()=>{close();book()});
      button(acts,"sm-another","島を歩く",close);
    }
    if (already) done(pic);
    else {
      let point=null;
      const tip=node("small","sm-tip","写真をタップして、見せたいところに丸をつける");
      acts.append(tip);
      const give=button(acts,"sm-give","スミカに見せる",()=>{
        const saved=save(p,pic,point);
        if (!saved) {tip.textContent="記録できませんでした。もう一度どうぞ。";return}
        try {root.Sfx?.play("unfold")} catch(_){}
        _kmRenderPanel();done(saved);
      });
      give.disabled=true;
      button(acts,"sm-another","写真を選び直す",()=>{close();book()});
      pencil(photo,here=>{
        point=here;
        annotate(photo,{...point,angle:pic.angle});
        give.disabled=false;tip.textContent="指で丸を動かせます";
      });
    }
    document.body.append(d);d.showModal();
  }
  function book() {
    if (!chapterRead("4")) return renderChapterThreeJourney(true);
    renderKonronTravelNote();
    const shelf=document.querySelector("details.sm-shelf");
    if (shelf) {shelf.open=true;shelf.scrollIntoView({block:"start"});}
  }
  function mount(host,fold=false) {
    if (!available()) return false;
    const p=state.player,cards=album(p), k=p.kurashi || {};
    const candidates=Object.keys(stops).filter(id=>_kmSpotOpen(place(id))&&_kmHiddenQuiet(id));
    if (!candidates.length) return false;
    const photos=Object.keys(k.photoStars||{}).reverse().flatMap(id=>k.placeShots?.[id]
      ? [picture(p,id,k.placeShots[id]),picture(p,id)] : [picture(p,id)])
      .filter(pic=>pic&&!cards.some(c=>c.id===pic.id));
    photos.sort((a,b)=>Number(b.id===k.latestPhoto)-Number(a.id===k.latestPhoto));
    const wrap=node(fold?"details":"section",fold?"sm-shelf":"sm-page");
    host.append(wrap);
    if (fold) wrap.append(node("summary","","スミカの地図　／　写真 "+cards.length+"枚"));
    const paper=node("div","sm-paper");wrap.append(paper);
    const header=node("div","sm-title");paper.append(header);
    header.append(node("b","","スミカの地図"));
    button(header,"sm-free","島を自由に歩く ›",()=>renderKonronMap());
    const atlas=node("div","sm-atlas");
    const nav=node("nav","sm-places");
    const caption=node("p","sm-caption","この先を撮って、窓口のスミカさんに見せたい。");
    paper.append(atlas,caption,nav);
    const hero=image("images/konron/island_map.webp?v=20260727a","崑崙島");
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 1000 672");svg.setAttribute("aria-hidden","true");
    const road=document.createElementNS(svg.namespaceURI,"path");svg.append(road);
    const drawn=node("span","sm-road");
    drawn.append(hero,svg);atlas.append(drawn);
    const office=kmSpotPos("admin");
    const spot=node("i","sm-dot");
    const here=node("i","sm-start");
    here.style.left=office.x+"%";here.style.top=office.y+"%";
    here.append(node("span","","窓口"));drawn.append(here,spot);
    for (const row of cards) {
      const pos=kmSpotPos(row.id);
      if (!pos) continue;
      const mark=node("span","sm-travelled","✓");
      mark.style.left=pos.x+"%";mark.style.top=pos.y+"%";
      mark.dataset.spot=row.id;drawn.append(mark);
    }
    const lead=node("div","sm-lead");
    const dest=node("span");lead.append(dest);atlas.append(lead);
    const go=button(lead,"sm-go","撮りに行く ›");
    const targets={};
    function position(id) {
      const pos=kmSpotPos(id);if(!pos)return;
      const ax=office.x*10,ay=office.y*6.72,bx=pos.x*10,by=pos.y*6.72;
      road.setAttribute("d","M"+ax+" "+ay+" Q"+(ax+bx)/2+" "+(Math.min(ay,by)-65)+" "+bx+" "+by);
      spot.style.left=pos.x+"%";spot.style.top=pos.y+"%";
      for(const [key,b] of Object.entries(targets)) b.setAttribute("aria-pressed",String(key===id));
      for (const seen of drawn.querySelectorAll(".sm-travelled")) seen.hidden=seen.dataset.spot===id;
      dest.textContent=place(id).name;
      const kept=cards.find(c=>c.id===id);
      const mine=photos.find(row=>row.id===id);
      caption.textContent=kept?"ここに丸をつけたの、覚えてる？":mine?"前に撮った一枚がある！　下の写真から、そのまま見せられます。":cards.length?"もう一枚、あの地図に貼るなら……。":"この先を撮って、窓口のスミカさんに見せたい。";
      go.textContent=kept?"写真を見る ›":mine?"もう一枚撮る ›":"撮りに行く ›";
      go.onclick=kept?()=>returnWith(kept):()=>trip(id);
    }
    nav.setAttribute("aria-label","カメラを持って、どの道へ？");
    for(const id of candidates) {
      const b=button(nav,"","",()=>position(id));
      b.dataset.spot=id;b.append(image(place(id).photo),node("span","",stops[id][0]));
      targets[id]=b;
    }
    if (photos.length || cards.length) {
      const records=node("div","sm-album");
      const history=node("div","sm-snaps");
      records.append(node("b","",photos.length?(kmTourHere()==="admin"?"この写真なら、いまここで見せられる":"前に撮った写真も、持っていける"):"窓口で見せた写真"),history);
      paper.append(records);
      for(const shot of [...photos,...cards]) {
        const sent=Number.isInteger(shot.x);
        const b=button(history,"sm-shot","",()=>returnWith(shot));
        b.append(snapshot(shot),node("span","",(sent?"✓ ":"")+shot.name));
        b.setAttribute("aria-label",shot.name+(sent?"の丸を見返す":"を窓口へ持っていく"));
      }
    }
    const first=candidates.find(id=>!cards.some(c=>c.id===id))||candidates[0];
    position(first);
    return true;
  }
  root.SumikaMap={pencil,mount,afterShot,album,first,annotate,atSpot,book,snapshot};
})(typeof window!=="undefined"?window:globalThis);
