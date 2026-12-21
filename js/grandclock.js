// グランドクロックの正午。現地で振り向いて自分の紀行の余白に一人を写す。
// 左から赤い竜、旗を持つ人、赤い帽子、日なたの客席。押した位置か左右の送りで選べる。
(function(root) {
  "use strict";
  const scene="images/story/late/grandclock_noon.webp";
  const tower="images/konron/spots/grandclock.webp";
  const points=[
    {id:"wing",x:.22,view:0,name:"木の柵の向こう",line:"竜も、目を閉じてます。耳のいい子には、どんなふうに聞こえるんでしょう。"},
    {id:"fan",x:.395,view:.28,name:"赤い旗の人",line:"券はぎゅっと握ったまま。……あの人、今だけは、応援するのを忘れてます。"},
    {id:"hat",x:.595,view:.63,name:"赤い帽子の子",line:"お団子が、口に届くひとつ手前で止まってます。あっ、たれが……！"},
    {id:"sun",x:.769,view:1,name:"日なたの席",line:"おじいさん、腕を組んでにこにこ。わたしも隣で、もう一回聞きたいな。"}
  ];
  const selected=p=>points.find(d=>d.id===p?.kikoSerial?.noon);
  function mark(p,d){
    if(!points.includes(d)||state.player!==p)return false;
    const book=kikoSerialData(),before=book.noon;
    book.noon=d.id;
    try{if(saveGame()!==false)return true;}catch(_){}
    if(before===undefined)delete book.noon;else book.noon=before;
    return false;
  }
  function button(cls,title){
    const b=el("button",cls);
    b.type="button";b.textContent=title;return b;
  }
  function mount(){
    const p=state.player;
    const box=el("div","gc-bell"),glass=el("div","gc-window");
    const dial=button("gc-turn",""),img=new Image(),crowd=new Image();
    img.src=tower;img.alt="グランドクロックの大時計";
    crowd.alt="赤い竜、竜券を握る人、赤い帽子の子、おじいさんたちがそろって空を仰いでいる。";
    crowd.draggable=false;
    const go=el("span","gc-invite","正午の鐘　／　後ろを向く　↻");
    dial.append(img,go);dial.setAttribute("aria-label","正午の鐘を聞いて後ろを向く");
    const view=button("gc-photo","");view.append(crowd);
    view.setAttribute("aria-label","見渡す。気になる顔を押すか、左右に動かす");
    const rail=el("div","gc-rail"),prev=button("gc-step","‹"),next=button("gc-step","›");
    const title=el("b",""),cap=el("p","gc-note");
    prev.setAttribute("aria-label","左を見る");next.setAttribute("aria-label","右を見る");
    rail.append(prev,title,next);
    const actions=el("div","gc-foot"),keep=button("gc-keep",""),listen=button("gc-ring","もう一度、鐘を聞く");
    actions.append(keep,listen);
    glass.append(view,dial);box.append(glass,rail,cap,actions);
    cap.setAttribute("aria-live","polite");
    let idx=points.indexOf(selected(p)),start,ignore=false;
    function place(i,snap=true) {
      idx=(i+points.length)%points.length;
      const a=points[idx];
      if(snap)view.style.setProperty("--gc-look",(-100*a.view)+"%");
      title.textContent=a.name;cap.textContent=a.line;
      keep.disabled=selected(p)===a;
      keep.textContent=keep.disabled?"✓ 余白に残した":"紀行の余白に残す";
    }
    function ring(){
      root.Sfx?.playVenueSignal?.("グランドクロック地域",3.2);
      box.classList.remove("gc-strike");void box.offsetWidth;box.classList.add("gc-strike");
    }
    function open(recorded){
      crowd.src=scene;
      place(idx<0?1:idx);
      box.classList.add("gc-open");
      dial.disabled=true;dial.setAttribute("aria-hidden","true");
      if(!recorded) {
        ring();view.focus({preventScroll:true});
        requestAnimationFrame(()=>{
          const end=actions.getBoundingClientRect().bottom;
          if(box.isConnected&&end>innerHeight-36)box.scrollIntoView({block:"center",behavior:"smooth"});
        });
      }
    }
    dial.onclick=()=>open(false);
    listen.onclick=ring;
    keep.onclick=()=>{
      if(!box.isConnected)return;
      if(!mark(p,points[idx])){keep.textContent="保存できません　もう一度";return;}
      root.Sfx?.play("journalPhoto");place(idx);
    };
    const goBy=step=>{place(idx+step);root.Sfx?.play("tick");};
    prev.onclick=()=>goBy(-1);next.onclick=()=>goBy(1);
    view.onkeydown=e=>{
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();goBy(e.key==="ArrowLeft"?-1:1);
      }
    };
    view.onclick=e=>{
      if(e.detail&&ignore){ignore=false;return;}
      if(!e.detail){goBy(1);return;}
      const b=view.getBoundingClientRect();
      const u=((e.clientX-b.left)/b.width+points[idx].view)/2;
      place(points.reduce((a,d,i)=>Math.abs(d.x-u)<Math.abs(points[a].x-u)?i:a,0));
      root.Sfx?.play("tick");
    };
    view.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      ignore=false;
      start={id:e.pointerId,x:e.clientX,progress:points[idx].view,w:view.clientWidth};
      view.setPointerCapture(e.pointerId);
    };
    view.onpointermove=e=>{
      if(!start||start.id!==e.pointerId)return;
      const dx=start.x-e.clientX;
      if(Math.abs(dx)<7&&!ignore)return;
      ignore=true;view.classList.add("gc-drag");
      start.progress=Math.min(1,Math.max(0,points[idx].view+dx/start.w));
      view.style.setProperty("--gc-look",(-100*start.progress)+"%");
    };
    view.onlostpointercapture=view.onpointercancel=e=>{
      if(!start||start.id!==e.pointerId)return;
      start=null;view.classList.remove("gc-drag");place(idx);
    };
    view.onpointerup=e=>{
      if(!start||start.id!==e.pointerId)return;
      const dx=start.x-e.clientX;
      view.classList.remove("gc-drag");
      if(ignore) {
        const near=points.reduce((a,d,i)=>Math.abs(d.view-start.progress)<Math.abs(points[a].view-start.progress)?i:a,0);
        place(near===idx&&Math.abs(dx)>24?Math.min(3,Math.max(0,idx+Math.sign(dx))):near);
      }
      start=null;
    };
    if(idx>=0)open(true);
    return box;
  }
  root.GrandClock={mount,selected};
})(window);
