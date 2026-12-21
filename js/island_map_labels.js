// 詳細地図。元絵の建物を基準にし、読める広さの側へ地名を出す。場所名もタップできる。
(function(root){
  "use strict";
  // 小さな地図に港町の27か所を一度に重ねない。「広げる」では隠し場所の条件だけを引き継いで全地区を眺められる。
  const districts=[
    ["港と街","mistra kirimina ohzuba admin left_wing hotel yosou"],
    ["眺め","rooftoppool ushiome_dora neko_tsuji"],
    ["買い物","mall arcade donryu furununo market"],
    ["食事","kachimeshi makemeshi lavasteak backbistro ura_bistro lounge"],
    ["お茶","cafe patisserie gelato kissaten oyakata wagashi"]
  ].map(([name,ids])=>({name,ids:ids.split(" ")}));
  const district=id=>Math.max(0,districts.findIndex(d=>d.ids.includes(id)));
  const brief={
    hotel:"ホテル通り",admin:"行政街",left_wing:"大学研究街",rooftoppool:"プール",
    mall:"モール",arcade:"アーケード",donryu:"ドン竜",furununo:"古布屋",
    lavasteak:"竜窯",backbistro:"ビストロ",ura_bistro:"隠し席",
    cafe:"テラスカフェ",patisserie:"洋菓子店",gelato:"ジェラート",kissaten:"喫茶みすと",oyakata:"渋茶処",wagashi:"和菓子屋",lounge:"ラウンジ",
    racecourse:"中央レース場",tanryu:"単竜ひろば",oshigoods:"グッズ",jogai:"場外横丁",ennichi:"縁日",yokukatown:"翼下",amazake_chaya:"だんご茶屋",backlot:"資材置き場",
    ryusha:"竜舎林",yakuso_sato:"森の里",uroko:"温泉郷",jigoku_mushi:"蒸し場",hoshizora:"星あかりの露天",lodge:"山小屋",
    sena:"セナ浜",bangara:"溶岩海岸",mango:"火山果樹園",shiranami:"鳥居浜",hoshiuo:"ホシウオ村",ryoshimeshi:"漁師食堂",suijo_ichi:"水上市"
  };
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const hit=(a,b,gap=2)=>a.x < b.x+b.w+gap && a.x+a.w+gap > b.x && a.y < b.y+b.h+gap && a.y+a.h+gap > b.y;
  function place(width,height,entries,size) {
    const r=size/2, pad=r+3;
    const dots=entries.map(e=>({...e,px:clamp(Math.round(width*e.left/100),pad,width-pad),py:clamp(Math.round(height*e.top/100),pad,height-pad)}));
    // 近い二軒だけ、指先が同時に重ならない分ずつ離す。
    for(let st=0;st<16;st++){
      let moved=false;
      for (let i=0;i<dots.length;i++)for(let j=i+1;j<dots.length;j++){
        const a=dots[i],b=dots[j], dx=b.px-a.px,dy=b.py-a.py;
        if(Math.max(Math.abs(dx),Math.abs(dy))>=size+4) continue;
        let key=Math.abs(dx)>=Math.abs(dy)?"px":"py", lim=(key==="px"?width:height)-pad;
        let lo=a[key]>b[key]?b:a,hi=lo===a?b:a;
        lo[key]=clamp(Math.floor((hi[key]+lo[key]-size-4)/2),pad,lim-size-4);
        hi[key]=lo[key]+size+4;
        moved=true;
      }
      if(!moved)break;
    }
    const pins=dots.map(d=>({x:d.px-r,y:d.py-r,w:size,h:size}));
    // 横・上下の中央を優先。混む場所では地名の寄せ方を変え、隣の地名を置けるかどうかも試す。
    const choices=dots.map((d,i)=>{
      const opts=[], w=d.w, h=d.h;
      const option=(x,y,score)=>{
        const a={x:clamp(Math.round(x),3,width-w-3),y:clamp(Math.round(y),3,height-h-3),w,h};
        if(pins.some(p=>hit(a,p,1))||opts.some(o=>o.x===a.x&&o.y===a.y))return;
        a.score=score+Math.abs(a.x-x)*.3+Math.abs(a.y-y)*.3;
        opts.push(a);
      };
      for(const g of [1,6,14,24,36])for(const s of [0,-.25,.25,-.5,.5]){
        const ac=d.px-w/2+s*w, mid=d.py-h/2+s*h;
        const cost=g*3+Math.abs(s)*10;
        option(ac,d.py+r+g,cost);
        option(ac,d.py-r-h-g,cost+1);
        option(d.px+r+g,mid,cost+2);
        option(d.px-r-w-g,mid,cost+2);
      }
      return {i,opts:opts.sort((a,b)=>a.score-b.score)};
    });
    const layout=[];
    let budget=460;
    function fit(todo){
      if(!todo.length)return true;
      if(--budget<0)return false;
      const rest=todo.slice().sort((a,b)=>a.opts.length-b.opts.length);
      const cur=rest.shift();
      if(!cur.opts.length)return false;
      for(const label of cur.opts){
        const allowed=rest.map(q=>({i:q.i,opts:q.opts.filter(b=>!hit(label,b,3))}));
        if(!allowed.every(q=>q.opts.length))continue;
        layout[cur.i]=label;
        if(fit(allowed))return true;
        if(budget<0)break;
      }
      layout[cur.i]=null;
      return false;
    }
    if(!fit(choices)){
      const occupied=[];
      // 未知の文字サイズや極端な画面では隠れる名前だけを下の一覧に任せ、印はすべて残す。
      for(const q of choices.sort((a,b)=>a.opts.length-b.opts.length)){
        const label=q.opts.find(c=>!occupied.some(l=>hit(l,c,1)));
        layout[q.i]=label||null;
        if(label)occupied.push(label);
      }
    }
    return dots.map((d,i)=>({...d,label:layout[i]}));
  }
  function html(area,d,ids,here,cur,seen,wide=false) {
    const city=area.id==="city"&&!wide;
    const active=city?districts.map((a,i)=>i).filter(i=>ids.some(id=>district(id)===i)):[];
    const pick=district(cur||here);
    const initial=active.includes(pick)?pick:active[0];
    const tabs=city?'<div class="kma-parts" aria-label="港町で探す">'+active.map(i=>
      '<button type="button" data-part="'+i+'" aria-pressed="'+(initial===i)+'">'+districts[i].name+'</button>').join("")+'</div>':"";
    const dots=ids.map(id=>{
      const s=KONRON_SPOTS[id],p=d.pos[id],c=KM_CATS[s.cat]||KM_CATS.port,open=_kmSpotOpen(s);
      const badge=id===here?"いまここ　":!open?"もう少しで行ける場所　":"";
      const cls="kma-dot"+(open?"":" lock")+(seen[id]?" seen":"")+(id===cur?" cur":"")+(id===here?" here":"");
      const name=wide?s.name:brief[id]||s.name;
      return '<button type="button" class="'+cls+'" aria-label="'+badge+s.name+'" title="'+s.name+'" data-spot="'+id+'" data-x="'+p[0]+'" data-y="'+p[1]+'" style="--dc:'+c.color+'">'+
        '<i>'+_kmTourGi(open?c.ic:"lock")+'</i><em>'+name+'</em></button>';
    }).join("");
    const map='<div class="'+(wide?"kmz-map":"kma kma--detail")+' kma-places" data-area="'+area.id+'">'+
      '<img class="kma-full" src="'+d.img+'" alt="'+area.name+'の地図" decoding="async"><div class="kma-dots">'+dots+'</div></div>';
    if(wide)return map;
    return '<div class="kma-guide">'+tabs+map+
      '<div class="kma-tools"><span>'+_kmTourGi("map")+" "+area.name+'</span><button type="button" class="kma-expand">'+
      _kmTourGi("search")+' 広げる</button></div></div>';
  }
  function arrange(box) {
    const width=box.clientWidth,height=box.clientHeight;
    if(!width||!height)return;
    const buttons=Array.from(box.querySelectorAll(".kma-dot:not([hidden])"));
    if(!buttons.length)return;
    const entries=buttons.map(b=>{
      const m=b.querySelector("em");
      return {left:+b.dataset.x,top:+b.dataset.y,w:m.offsetWidth,h:m.offsetHeight};
    });
    box.classList.toggle("busy",buttons.length>4 && !box.classList.contains("kmz-map"));
    box.classList.toggle("narrow",width<265);
    const size=buttons[0].offsetWidth;
    place(width,height,entries,size).forEach((d,i)=>{
      const b=buttons[i];
      b.style.left=d.px+"px";b.style.top=d.py+"px";
      const l=d.label;
      b.classList.toggle("unnamed",!l);
      if(!l)return;
      b.style.setProperty("--lx",l.x-d.px+size/2+"px");
      b.style.setProperty("--ly",l.y-d.py+size/2+"px");
      const dx=clamp(d.px,l.x+5,l.x+l.w-5)-d.px,dy=clamp(d.py,l.y+4,l.y+l.h-4)-d.py;
      b.style.setProperty("--line",Math.hypot(dx,dy)+"px");
      b.style.setProperty("--angle",Math.atan2(dy,dx)+"rad");
    });
    box.classList.add("arranged");
  }
  function bind(host){
    const box=host.querySelector(".kma-places");
    if(!box)return;
    const tabs=Array.from(host.querySelectorAll(".kma-parts button"));
    function select(i){
      for(const t of tabs)t.setAttribute("aria-pressed",String(+t.dataset.part===i));
      for(const spot of host.querySelectorAll(".kma-dot,.km-chip"))spot.hidden=district(spot.dataset.spot)!==i;
      arrange(box);
    }
    tabs.forEach(t=>t.onclick=()=>select(+t.dataset.part));
    if(tabs.length)select(+tabs.find(t=>t.getAttribute("aria-pressed")==="true").dataset.part);
    else arrange(box);
    const expand=host.querySelector(".kma-expand");
    if(expand)expand.onclick=()=>kmTourMapZoom(box.dataset.area);
    if(typeof ResizeObserver!=="undefined"){
      const observer=new ResizeObserver(()=>{
        if(!box.isConnected)observer.disconnect();
        else arrange(box);
      });
      observer.observe(box);
    }
    document.fonts?.ready.then(()=>{if(box.isConnected)arrange(box)});
  }
  root.IslandMapLabels={place,district,districts,brief,html,bind};
})(window);
