// 配信席。応援旗を起こす。ミミの二本目は、初戦の八頭から名前を呼べる。
// 再生するのは同梱の台詞。端末のマイク、配信、録音データの保存は使わない。
(function(root){
  "use strict";
  const photo="images/story/late/fugaku_stand.webp";
  const N=(tag,cls,text)=>{
    const e=document.createElement(tag);e.className=cls;
    if(tag==="button")e.type="button";
    if(text)e.textContent=text;return e;
  };
  const reduce=()=>root.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const sound=id=>root.Sfx?.play(id);
  const clip=(a,min=0,max=1)=>Math.max(min,Math.min(a,max));
  const roster=p=>root.FirstFlight?.runners(p)||[];
  function chosen(p) {
    const id=p?.flags?.makuraCalled;
    return id&&roster(p).find(r=>r.id===id)||null;
  }

  // 上段の旗は大判。旗の人の赤、金の房と青の縁に、風になびくと読める太い名前。
  function weave(front) {
    const c=N("canvas","");c.width=1080;c.height=484;
    const g=c.getContext("2d");
    const grad=g.createLinearGradient(0,0,920,487);
    grad.addColorStop(0,"#67181b");grad.addColorStop(.35,"#c42719");grad.addColorStop(.79,"#a31412");grad.addColorStop(1,"#69130f");
    g.fillStyle=grad;g.fillRect(0,0,1080,484);
    // 縁の縫い目と折り返し。
    const shape=(color,path,width)=>{
      if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke(new Path2D(path));}
      else {g.fillStyle=color;g.fill(new Path2D(path));}
    };
    g.lineJoin="round";g.lineCap="round";
    shape("#e6a84b","M-8 18H1062L992 242L1062 465H-8",40);
    shape("#256b77","M-8 21H1061L989 242L1061 463H-8",14);
    shape("#e6a84b","M47 60H998L943 242L998 425H47Z",6);
    g.setLineDash([5,9]);
    shape("#fff1c2","M45 74H978L927 242L978 411H45Z",3);g.setLineDash([]);
    g.fillStyle="#d98638";g.fillRect(0,0,21,484);g.fillStyle="#f7cc78";g.fillRect(22,0,8,484);
    // 赤い旗を持つ人の三角旗と同じ、風に巻く金の炎。
    shape("#ffd572","M158 319Q67 302 94 210Q98 243 116 239Q91 193 143 150Q128 201 152 215Q156 126 213 107Q172 158 201 195Q229 168 237 147Q262 217 202 245Q222 237 250 231Q239 287 162 284Q157 256 176 227Q124 258 158 319Z");
    shape("#e99f42","M118 316L69 342L134 336L160 357L183 335L240 342L198 311L162 325Z");
    if(front){
      const brush="M289 166 Q368 178 480 157 Q465 285 337 350 M534 224Q622 210 714 211L698 327L641 314 M624 145Q624 283 534 344 M683 136L703 160 M725 129L741 150 M838 146Q816 203 768 235 M832 183L931 176Q904 299 777 352";
      g.translate(3,8);shape("#7c130d",brush,44);g.translate(-3,-8);
      shape("#ffce65",brush,43);
      shape("#fff6d6",brush,36);
    }
    g.fillStyle="#ffe9b122";
    for(let i=0;i<484;i+=3)g.fillRect(0,i,1080,1);
    g.fillStyle="#2807001f";
    for(let i=0;i<1080;i+=4)g.fillRect(i,0,1,484);
    g.globalCompositeOperation="destination-in";
    shape("#fff","M0 0H1080L1010 242L1080 484H0Z");
    return c;
  }
  function fly(canvas){
    const g=canvas.getContext("2d");
    if(!g)return {move(){},stop(){}};
    const front=weave(true),back=weave(false),still=reduce();
    let frame=0,prev=-1,h=760,w=420,pull=0,lift=0,speed=0,drawing=true;
    function resize(){
      const r=canvas.getBoundingClientRect();
      h=w*r.height/Math.max(1,r.width);
      const d=clip((root.devicePixelRatio||1)*r.width/w,1.4,2.4);
      canvas.width=w*d;canvas.height=h*d;g.setTransform(d,0,0,d,0,0);
    }
    // 旗竿の根元は動かさない。重みで倒れた竿を起こすと、たるんだ先から風を受ける。
    function render(t) {
      if(!drawing)return;
      frame=0;
      if(prev<0 || t-prev>=31 || still){
        const step=prev<0?1:clip((t-prev)/33,.3,1.45);
        prev=t;
        speed+=(pull-lift)*.2*step;speed*=Math.pow(.67,step);
        lift=still?pull:clip(lift+speed*step,0,1.035);
        const a=clip(lift),dx=1-a,wave=still?0:t*.004;
        const poleX=47+dx*52+4*Math.sin(wave*.38),poleY=h*(.119+.246*dx),fh=Math.min(153,h*.24);
        const angle=Math.atan2(poleX-49,h-poleY);
        const wood=g.createLinearGradient(-7,0,7,0);
        wood.addColorStop(0,"#451e0c");wood.addColorStop(.2,"#b86630");wood.addColorStop(.45,"#ffd589");wood.addColorStop(.58,"#ac5923");wood.addColorStop(1,"#361502");
        g.clearRect(0,0,w,h);
        g.save();g.translate(poleX,poleY);g.rotate(angle);
        g.fillStyle=wood;g.fillRect(-6,-19,12,h);
        for(const y of [-18,0,fh-8,fh+8]){
          g.fillStyle="#482410";g.fillRect(-8,y+1,16,9);
          g.fillStyle=wood;g.fillRect(-9,y,18,7);
        }
        g.fillStyle=wood;g.beginPath();g.arc(0,-24,11,0,Math.PI*2);g.fill();
        g.restore();

        // 布を奥行きのある短冊に分け、波の勾配で明暗と見かけの幅を変える。
        const count=74,s=front.width/count,base=fh/484;
        let x=poleX,y=poleY;
        const point=u=>{
          const q=wave-12*u;
          const bend=Math.sin(q)*.24+Math.sin(q*1.78)*.085+dx*(1.06+Math.sin(17*u+wave*.22)*.72);
          const tx=Math.cos(bend)*(.91-.22*dx)+.08;
          const ty=(dx*.34+Math.sin(q)*.085)*base;
          const z=Math.sin(bend)+.05*Math.cos(6*u-wave);
          x+=tx*s*base;
          y+=ty*s;
          return {x,y,z,scale:base*(1+.04*Math.sin(q)*u-.11*dx*u)};
        };
        let last={x,y,z:0,scale:base};
        const renderStrip=(f,q,src,i)=>{
          g.save();g.transform((q.x-f.x)/s,(q.y-f.y)/s,-Math.sin(angle)*base+f.z*.009,q.scale,f.x,f.y);
          g.drawImage(src,i*s,0,s,484,0,0,s+1.6,484);
          g.fillStyle=f.z>0?"rgba(65,0,4,"+(.38*f.z)+")":"rgba(255,218,120,"+(-.38*f.z)+")";
          const inset=Math.max(0, (i*s-1010)*242/70);
          if(inset){g.fillRect(0,0,s+1.6,242-inset);g.fillRect(0,242+inset,s+1.6,242-inset);}
          else g.fillRect(0,0,s+1.6,484);
          g.restore();
        };
        for(let i=0;i<count;i++){
          const q=point((i+1)/count);
          renderStrip(last,q,dx>.57?back:front,i);last=q;
        }
        // 旗尾に付いた房。掴む位置の目印にもなる。
        g.save();g.translate(x-2,y);g.rotate(.3*Math.cos(wave*.83));
        g.fillStyle="#8c4313";g.fillRect(-2,0,4,16);
        g.fillStyle="#ffbd47";g.beginPath();g.arc(0,15,4.5,0,Math.PI*2);g.fill();
        for(let i=-4;i<5;i++){
          g.strokeStyle=i%2?"#ffdb7d":"#cb7617";g.lineWidth=1.8;
          g.beginPath();g.moveTo(0,16);g.lineTo(i*1.6,34-i*i*.25);g.stroke();
        }
        g.restore();
        canvas.parentElement?.style.setProperty("--ms-x",x/w*100+"%");
        canvas.parentElement?.style.setProperty("--ms-y",(y+15)/h*100+"%");
      }
      if(!still)frame=requestAnimationFrame(render);
    }
    const observe=new ResizeObserver(()=>{resize();if(!frame)render(performance.now());});
    observe.observe(canvas);resize();render(performance.now());
    return {
      move(v){pull=clip(v);if(!frame)render(performance.now());},
      stop(){drawing=false;observe.disconnect();cancelAnimationFrame(frame);front.width=back.width=canvas.width=1;}
    };
  }

  function showFlag(){
    if(root.Dialogue?.isFast?.())return Promise.resolve();
    return new Promise(resolve=>{
      const dlg=N("dialog","ms-dialog ms-flag");
      const field=N("button","ms-field"),canvas=N("canvas","ms-cloth"),knot=N("span","ms-knot");
      const tag=N("small","ms-location","配信席　／　スタンド上段");
      const answer=N("span","ms-raise","旗を上げる");
      const tip=N("span","ms-tip","上になぞるか、旗にタッチ");
      const bg=N("img","ms-view");bg.alt="走り終えた岩の鎧の竜が、砂の走路から配信席を見上げている";bg.src=photo;
      answer.setAttribute("aria-live","polite");
      field.setAttribute("aria-label","応援旗を上げる");
      dlg.setAttribute("aria-label","風に巻かれた応援旗");
      field.append(bg,canvas,knot,tag,answer,tip);dlg.append(field);
      document.body.append(dlg);dlg.showModal();
      const cloth=fly(canvas);
      let start=null,raised=false,pending=false,finished=false,block=false;
      function close(){
        if(finished)return;
        finished=true;cloth.stop();
        if(dlg.open)dlg.close();
        dlg.remove();resolve();
      }
      function lift(){
        if(raised)return;
        raised=true;pending=true;
        cloth.move(1);sound("flagCloth");
        field.classList.add("is-high");tip.textContent="";
        const ready=()=>{
          if(finished)return;
          field.setAttribute("aria-label","声のした方を向く");
          answer.textContent="下の席から、声が……　›";
          field.classList.add("is-ready");pending=false;
        };
        root.setTimeout(ready,reduce()?150:690);
      }
      function drag(e){
        if(!start||start.id!==e.pointerId||raised)return 0;
        const h=Math.min(208,field.clientHeight*.24);
        const a=start.x-e.clientX,b=start.y-e.clientY;
        return clip(Math.max(b,-a*.86)/h);
      }
      field.onpointerdown=e=>{
        block=false;
        if(!e.isPrimary||e.button!==0||start||raised)return;
        start={x:e.clientX,y:e.clientY,id:e.pointerId};
        field.setPointerCapture(e.pointerId);
      };
      field.onpointermove=e=>{
        if(start?.id===e.pointerId)cloth.move(drag(e));
      };
      field.onlostpointercapture=field.onpointercancel=e=>{
        if(start?.id!==e.pointerId)return;
        start=null;block=true;
        if(!raised)cloth.move(0);
      };
      field.onpointerup=e=>{
        if(start?.id!==e.pointerId)return;
        const up=drag(e),moved=Math.hypot(e.clientX-start.x,e.clientY-start.y)>10;
        block=true;start=null;
        if(up>.32||!moved)lift();
        else {cloth.move(0);tip.textContent="もう少し上へ。旗を押しても上がるよ";}
      };
      field.onclick=e=>{
        if(block&&e.detail){block=false;return;}
        if(!raised)lift();else if(!pending)close();
      };
      dlg.oncancel=e=>{e.preventDefault();if(raised)close();else lift();};
      dlg.onclose=close;
    });
  }

  // １本目の実音声（mimi/data_dialogue_a9021670、7.61秒）を等間隔に区切った山。
  const envelope=[59,75,86,96,100,99,78,99,22,97,78,91,79,10,1,28,33,60,90,78,60,50,46,40,66,37,65,54,39,16,13,5,2,1,1,1,1,1,16,30,66,74,74,53,16,11,6,2,1,1,6,26,72,63,60,56,62,49,61,62,50,48,49,18,6,3,2,1,7,19,77,96,78,97,77,52,62,64,91,77,96,96,84,63,80,53,15];
  function voiceStrip(stage,token,line){
    stage.querySelector(".ms-reel")?.remove();
    if(token!=="firstTake")return;
    const player=N("div","ms-reel");
    const status=N("span","ms-private","二人だけの録音");
    const meter=N("div","ms-meter"),bars=N("div","ms-bars");
    for(const h of envelope){const b=N("i","");b.style.height=h+"%";bars.append(b);}
    const active=bars.cloneNode(true);active.classList.add("ms-played");
    meter.append(bars,active);meter.setAttribute("aria-hidden","true");
    const replay=N("button","ms-listen","↻　聞き直す");
    let t0=performance.now(),running=false;
    function pulse(t){
      if(!player.isConnected)return;
      const silent=root.Voice?.isOff?.();
      const time=silent?null:root.Voice?.position?.(line);
      const val=clip(time??(t-t0)/(silent?3750:7610));
      active.style.clipPath="inset(0 "+(100-100*val)+"% 0 0)";
      replay.hidden=!!silent;
      if(val<1&&t-t0<11600)requestAnimationFrame(pulse);
      else {running=false;player.classList.add("is-done");status.textContent="二人だけで再生";}
    }
    function begin(){
      t0=performance.now();player.classList.remove("is-done");
      if(!running){running=true;requestAnimationFrame(pulse);}
    }
    replay.onclick=ev=>{
      ev.stopPropagation();
      if(!player.isConnected)return;
      if(root.Voice?.isOff?.()){replay.hidden=true;return;}
      root.Voice?.playLine(line);begin();
    };
    player.append(status,meter,replay);
    stage.append(player);begin();
  }

  function memory(d,p){
    if(d.id===p?.firstFlight?.told)return "サケに話した子";
    if(d.met)return "朝、窓から追った子";
    if(d.betOn)return "初めての券に書いた子";
    if(d.rank===1)return "初戦の勝ち竜";
    if(d.mid&&d.mid>d.rank)return "最後に"+(d.mid-d.rank)+"頭を抜いた子";
    if(d.early===1||d.mid===1)return "先頭を走った子";
    return "初めて見たレース";
  }
  function call(d,p){
    const name=d?.name||"フガク";
    let voice="次の登りは、わたしも見てますからねーっ！";
    if(d){
      if(p?.firstFlight?.told===d.id&&!d.betOn)voice="サケさんに、きみの話、したんだよーっ！";
      else if(d.met)voice="あの朝、窓から見えたの、きみだよね！";
      else if(d.betOn)voice="わたし、初めての券に、きみの名前を書いたんだよ！";
      else if(d.mid&&d.mid>d.rank)voice="最後に"+(d.mid-d.rank)+"頭、抜いたところ！　わたし、見てたよーっ！";
      else if(d.rank===1)voice="わたしが初めて見た、一着の子だよーっ！";
      else if(d.early===1||d.mid===1)voice="きみが先頭に出たとき、わたし、立ち上がっちゃった！";
      else voice="今度は最初から、きみのこと、見てるからねーっ！";
    }
    return {s:"mimi",e:"happy",fx:"hop",t:name+"ーっ！　"+voice,place:"録音　２本目"};
  }
  function booth(p,{camera=false,initial}={}){
    const friends=roster(p);
    const target=initial||chosen(p)?.id||p?.firstFlight?.told||p?.firstFlight?.race?.subject;
    let i=Math.max(0,friends.findIndex(d=>d.id===target));
    if(!friends.length||root.Dialogue?.isFast?.())return Promise.resolve(friends[i]||null);
    return new Promise(resolve=>{
      const modal=N("dialog","ms-dialog ms-booth");
      const content=N("div","ms-board");
      const title=N("h2","",camera?"中継で誰を追う？":"どの子の名前を呼ぶ？");
      const sub=N("p","ms-sub",camera?"初めてのレース　／　中継記録":"二人だけの録音　／　２本目");
      const proof=N("div","ms-proof");
      const shot=N("img","ms-runner");shot.draggable=false;shot.alt="";
      const name=N("b","ms-name"),when=N("span","ms-when"),rank=N("span","ms-rank");
      const tray=N("div","ms-tray");
      const go=N("button","ms-record");
      const x=N("button","ms-close","撮影に戻る");
      const marks=friends.map((dragon,j)=>{
        const b=N("button","ms-face");
        b.dataset.id=dragon.id;b.setAttribute("aria-label",dragon.name+"を見る");
        const img=N("img","");img.src="images/dragons/"+dragon.id+".png";img.alt="";img.draggable=false;
        b.append(img);
        b.onclick=()=>select(j);
        tray.append(b);return b;
      });
      function select(j,quiet=false){
        i=(j+friends.length)%friends.length;
        const d=friends[i];
        for(let n=0;n<marks.length;n++)marks[n].setAttribute("aria-pressed",String(n===i));
        name.textContent=d.name;when.textContent=memory(d,p);
        rank.textContent=d.trace;shot.src=marks[i].firstChild.src;
        go.textContent=camera?d.name+"を追う":d.name+"を呼ぶ";
        if(!quiet)sound("tick");
      }
      function reset(value){
        modal.onclose=null;
        if(modal.open)modal.close();
        modal.remove();resolve(value);
      }
      modal.setAttribute("aria-label",title.textContent);
      modal.oncancel=e=>{e.preventDefault();reset(camera?null:friends[i]);};
      modal.onclose=()=>reset(camera?null:friends[i]);
      modal.onkeydown=e=>{
        if(e.key!=="ArrowRight"&&e.key!=="ArrowLeft")return;
        e.preventDefault();select(i+(e.key==="ArrowRight"?1:-1));marks[i].focus({preventScroll:true});
      };
      proof.setAttribute("aria-live","polite");
      proof.append(when,shot,name,rank);
      let x0=null;
      proof.onpointerdown=e=>{if(e.isPrimary){x0=e.clientX;proof.setPointerCapture(e.pointerId);}};
      proof.onpointerup=e=>{if(x0!=null&&Math.abs(x0-e.clientX)>20)select(i+(x0>e.clientX?1:-1));x0=null;};
      proof.onpointercancel=()=>{x0=null;};
      go.onclick=()=>{sound(camera?"tick":"fieldDock");reset(friends[i]);};
      x.onclick=()=>reset(null);
      const label=N("small","ms-guide",camera?"撮影する竜を選ぶ":"初めてのレース　／　中継を見ながら");
      content.append(sub,title,proof,label,tray,go);
      if(camera){modal.classList.add("ms-film");content.append(x);}
      modal.append(content);select(i,true);
      document.body.append(modal);modal.showModal();go.focus({preventScroll:true});
    });
  }
  function attach(options,p,replay) {
    options.folio=voiceStrip;
    options.interlude=async action=>{
      root.Voice?.stop();
      if(action==="fanFlag")return showFlag();
      if(action==="nameFirst"){
        const friend=await booth(p);
        if(!replay&&friend)options.called=friend.id;
        return [call(friend,p)];
      }
    };
  }
  root.MakuraSignal={attach,chosen,booth};
})(window);
