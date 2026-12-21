// 手帖に描いた湖をプレイ。地図に引いた線でも手元の舵でも同じ舟を操作する。
(function(root){
  'use strict';
  const G=root.RondoWake,{clamp,dist,W,H}=G;
  const sound=(key,pitch)=>root.Sfx?.play(key,pitch);
  function el(tag,cls,text){
    const d=document.createElement(tag);d.className=cls||'';
    if(text)d.textContent=text;return d;
  }
  function button(host,cls,text,act){
    const b=el('button',cls,text);b.type='button';b.onclick=act;host.append(b);return b;
  }
  const reduced=()=>root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const names=['石段を泳ぐ魚','橋を越えた風','ポロとわたしの道'];
  const routeSrc='images/story/late/rondo_flight.webp';
  function clue(side){
    const print=el('span','rw-folio');
    print.dataset.side=side;print.setAttribute('role','img');
    print.setAttribute('aria-label',side==='w'?'金の魚が水の中の石段に沿って泳ぐ。':'石の竜の向こう、桟橋の下にアーチ形の入口が見える。');
    return print;
  }
  function margin(i){
    const frame=el('div','rw-print-frame');
    const art=button(frame,'rw-margin','',e=>{
      const zoom=art.getAttribute('aria-pressed')!=='true';
      const r=art.getBoundingClientRect(),at=e.detail?(e.clientX-r.left)/r.width:.5;
      art.setAttribute('aria-pressed',String(zoom));
      frame.scrollLeft=zoom?Math.round(art.clientWidth*at-frame.clientWidth/2):0;
      sound('unfold');
    });
    art.setAttribute('aria-label',G.extras[i].name+'を拡大');
    art.setAttribute('aria-pressed','false');
    art.style.backgroundPosition='center '+i*50+'%';
    return frame;
  }
  // 絵地図からの寄り道。見つけるのは手帖の上、スケッチをもらえるのは現地。
  function search(page,box,s,pick,cancel,returnLabel='航路図に戻る'){
    const original=[...page.children].filter(e=>e!==box&&!e.hidden);
    for(const item of original)item.hidden=true;
    const head=el('div','rw-wanted'),list=el('div','rw-choices'),body=el('div','rw-answer');
    const glass=el('i','rw-glass'),ring=el('i','rw-ring');
    const text=el('p'),tip=el('b');
    const old=[box.onpointerdown,box.onpointermove,box.onpointerup,box.onpointercancel];
    let index=-1,found=false,pen=null,x=W/2,y=H/2;
    body.setAttribute('aria-live','polite');
    head.append(el('small','','ミミの手帖　／　欄外のスケッチ'),list,text);
    box.before(head);box.append(glass,ring);page.append(body);body.append(tip);
    const visit=button(body,'ro-primary','紙舟で見に行く',()=>{if(found){finish();pick(index)}});
    const back=button(body,'ro-sub',returnLabel,()=>{finish();cancel()});
    function finish(){
      [box.onpointerdown,box.onpointermove,box.onpointerup,box.onpointercancel]=old;
      box.onkeydown=null;box.removeAttribute('tabindex');box.removeAttribute('aria-label');
      head.remove();body.remove();glass.remove();ring.remove();
      for(const item of original)item.hidden=false;
      page.scrollTop=0;
    }
    function move(a,b,lock=false){
      if(found||index<0||(s.extras&(1<<index)))return;
      x=clamp(a,0,W);y=clamp(b,0,H);
      // 舟の着岸点と、そこから見上げる石窓の位置を分ける。
      const sight=G.extras[index],hit=sight.look||sight,gap=Math.hypot(hit.x-x,hit.y-y);
      const distX=hit.x-x,distY=hit.y-y;
      const over=gap<=121||Math.hypot(sight.x-x,sight.y-y)<=80;
      if(over&&lock){
        x=hit.x;y=hit.y;found=true;visit.hidden=false;
        sound('rondoLight',1.4);
      }
      ring.style.left=100*x/W+'%';ring.style.top=100*y/H+'%';
      ring.classList.toggle('rw-found',over);
      glass.style.left=x<W/2?'auto':'5px';glass.style.right=x<W/2?'5px':'auto';
      const scale=Math.max(1,box.clientWidth/348);
      glass.style.backgroundSize=W*scale+'px '+H*scale+'px';
      glass.style.backgroundPosition=(glass.clientWidth/2-x*scale)+'px '+(glass.clientHeight/2-y*scale)+'px';
      const direction=Math.abs(distX)>Math.abs(distY)?distX>0?'右':'左':distY>0?'下':'上';
      const msg=found?'ここだ！　'+sight.name:over?'離して印をつける　／　Enter':lock?'もう少し'+direction+'を見てみよう。':'地図をなぞって探そう';
      if(tip.textContent!==msg)tip.textContent=msg;
    }
    function turn(i){
      index=i;pen=null;found=false;visit.hidden=true;
      [...list.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      body.querySelector('.rw-print-frame')?.remove();
      const seen=!!(s.extras&(1<<i));
      glass.hidden=ring.hidden=seen;
      const a=G.extras[i];text.textContent=seen?a.name:a.hint;
      if(seen){body.prepend(margin(i));tip.textContent=a.line}
      else{box.focus({preventScroll:true});move(W/2,H/2)}
    }
    G.extras.forEach((a,i)=>{
      const tag=button(list,'',(s.extras&(1<<i)?'✓ ':'')+['泉','石窓','花'][i],()=>turn(i));
      tag.dataset.sight=i;
    });
    function point(e,lock=false){
      const r=box.getBoundingClientRect();
      move((e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H,lock);
    }
    box.tabIndex=0;box.setAttribute('aria-label','絵地図をなぞるか、矢印で探してEnterで印をつける');
    box.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      box.focus({preventScroll:true});pen=e.pointerId;box.setPointerCapture(pen);point(e);
    };
    box.onpointermove=e=>{if(pen===e.pointerId)point(e)};
    box.onpointerup=e=>{if(pen===e.pointerId){pen=null;point(e,true)}};
    box.onpointercancel=()=>{pen=null};
    box.onkeydown=e=>{
      const v={ArrowLeft:[-70,0],ArrowRight:[70,0],ArrowUp:[0,-70],ArrowDown:[0,70],Enter:[0,0]}[e.key];
      if(!v)return;
      e.preventDefault();e.stopPropagation();
      if(found&&e.key==='Enter')visit.click();else move(x+v[0],y+v[1],e.key==='Enter');
    };
    page.scrollTop=0;
    turn(Math.max(0,G.extras.findIndex((_,i)=>!(s.extras&(1<<i)))));
    return ()=>back.click();
  }
  function chart(host,s,mode){
    const box=el('div','rw-chart');
    const img=el('img');img.src=routeSrc;img.alt='手帖に描いたロンド元宮の全景';img.draggable=false;
    const cv=el('canvas','rw-trace');cv.width=W;cv.height=H;
    box.append(img,cv);host.append(box);
    const ctx=cv.getContext('2d');
    function draw(draft=[],fraction=1,tune=null,preview=null){
      ctx.clearRect(0,0,W,H);
      const path=s.trail.slice(0,Math.max(1,Math.ceil(s.trail.length*fraction)));
      ctx.lineJoin=ctx.lineCap='round';
      const line=(list,color,w)=>{
        ctx.beginPath();for(const [x,y] of list)ctx.lineTo(x,y);
        ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
      };
      function dot(x,y,color,r){
        ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
        ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#092337';ctx.lineWidth=5;ctx.stroke();
      }
      if(mode!=='blank'){
        line(path,'#00344dba',19);
        line(path,'#ffef98',9);
        for(const [i,[x,y,z]] of path.entries())if(z>=22&&i&&path[i-1][2]<22)dot(x,y,'#ffa069',13);
        const p=path.at(-1);
        if(p)dot(p[0],p[1],'#fcf9df',19);
        if(mode!=='sail'&&s.shoal>1){
          // 親子が指でたどる時も、ミミに一度についてきた数だけ泳ぐ。
          for(let i=0;i<s.shoal;i++){
            const n=path.length-3-3*Math.floor(i/2);if(n<0)break;
            const [x,y]=path[n],[a,b]=path[n+1];
            ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(b-y,a-x));ctx.translate(0,i%2?42:-42);
            ctx.fillStyle='#ffc441';ctx.strokeStyle='#613c16';ctx.lineWidth=4;
            ctx.beginPath();ctx.moveTo(26,0);ctx.quadraticCurveTo(6,-24,-16,-5);
            ctx.lineTo(-32,-14);ctx.lineTo(-32,14);ctx.lineTo(-16,5);ctx.quadraticCurveTo(6,24,26,0);
            ctx.fill();ctx.stroke();ctx.restore();
          }
        }
        G.extras.forEach((p,i)=>{if(s.extras&(1<<i))dot(p.x,p.y,'#ffd285',19)});
        if(tune){
          for(let i=0;i<8;i++){
            const [x,y]=s.trail[(i+1)*16],hit=tune.song&(1<<i);
            const elapsed=tune.beat-i-1;
            ctx.strokeStyle=elapsed<0?'#fffce7ad':hit?'#ffe476':'#7fe7ff';
            ctx.lineWidth=elapsed<0?7:13;ctx.beginPath();ctx.arc(x,y,36,0,Math.PI*2);ctx.stroke();
            if(elapsed>=0&&elapsed<1&&!tune.calm){
              ctx.globalAlpha=1-elapsed;ctx.beginPath();ctx.arc(x,y,46+elapsed*84,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
            }
          }
        }
      }
      if(mode==='sail'){
        // 衝突の予告は、×に近い岩の水際だけに反射光を落とす。通れる橋や桟道には描かない。
        if(preview?.stalled){
          const [x,y]=preview.path.at(-1);
          const glint=ctx.createRadialGradient(x,y,0,x,y,164);
          glint.addColorStop(0,'#fff1a3');glint.addColorStop(.54,'#ffbc4799');glint.addColorStop(1,'#ffbc4700');
          ctx.save();
          for(const b of G.features){
            if(b.h<=48)continue;
            const t=clamp(((x-b.x)*b.dx+(y-b.y)*b.dy)/b.n,0,1);
            const cx=b.x+t*b.dx,cy=b.y+t*b.dy;
            if(Math.hypot(x-cx,y-cy)>b.r+58)continue;
            const theta=Math.atan2(y-cy,x-cx);
            ctx.strokeStyle=glint;ctx.shadowColor='#ef7f14';ctx.shadowBlur=8;
            for(const r of [b.r+7,b.r+29]){
              ctx.beginPath();
              ctx.arc(cx,cy,r,theta-1.1,theta+1.1);
              ctx.lineWidth=r===b.r+7?12:5;
              ctx.stroke();
            }
          }
          ctx.restore();
        }
        if(!s.wing)dot(G.wing.x,G.wing.y,'#69e7ff',32);
        for(let i=s.fish;i<G.fish.length;i++){
          const p=G.fish[i];
          dot(p.x,p.y,i===s.fish?'#ffbd46':'#fff2a4',i===s.fish?32:22);
        }
        if(G.both(s))dot(G.dock.x,G.dock.y,'#fff0a8',34);
        function skiff(){
          ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);
          ctx.fillStyle='#f74927';ctx.strokeStyle='#fff4cd';ctx.lineWidth=8;
          ctx.beginPath();ctx.moveTo(46,0);ctx.lineTo(-32,-26);ctx.lineTo(-20,0);ctx.lineTo(-32,26);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
        }
        if(draft.length){
          const points=[[s.x,s.y],...draft];
          line(points,'#072e4d',15);line(points,'white',7);
          dot(...draft.at(-1),'#ffffff',25);
          if(preview){
            ctx.save();
            ctx.setLineDash([13,23]);
            line(preview.path,'#003d50',19);line(preview.path,'#67ffe1',11);
            ctx.restore();
            for(const i of preview.caught){
              const p=G.fish[i];
              dot(p.x,p.y,'#ffba21',30);dot(p.x,p.y,'#fff9bd',13);
            }
            if(preview.stalled){
              const [x,y]=preview.path.at(-1);
              dot(x,y,'#ffe599',38);
              for(const sign of [-1,1])line([[x-15,y-sign*15],[x+15,y+sign*15]],'#952e16',11);
            }
          }
        }
        skiff();
      }
    }
    draw();
    return {box,draw};
  }
  function replay(host,record,echo=null){
    const s=G.restore(record),route=root.RondoHarbor?.course(s),calm=reduced();
    // 記録間隔が疎な手帖でも全員で走れるように、霧港の８つの輪と同じ距離で打ち直す。
    const duration=Math.min(6900,1350+s.trail.length*25);
    if(route)s.trail=Array.from({length:129},(_,i)=>{
      const {x,y,z}=route.at(i/128);return [x,y,z];
    });
    const {box,draw}=chart(host,s);
    if(calm&&!echo)return;
    let last=0,prev=0,elapsed=0,played=0;
    const frame=t=>{
      if(!box.isConnected){echo?.done();return}
      if(document.hidden){prev=0;requestAnimationFrame(frame);return}
      if(prev)elapsed+=Math.min(echo?100:450,t-prev);
      prev=t;
      // 八つ目を鳴らしたフレームで消さず、水面の輪と最後の一拍を残す。
      const beat=elapsed/245;
      const u=Math.min(1,echo?beat/8:elapsed/duration);
      if(echo&&played<Math.floor(u*8))echo.play(played++);
      if(t-last>34||u>=1){
        draw([],calm?1:(route?(1+128*u)/129:u),echo&&route?{song:echo.song,beat,calm}:null);
        last=t;
      }
      if(u<1||(echo&&beat<9))requestAnimationFrame(frame);
      else echo?.done();
    };
    requestAnimationFrame(frame);
  }
  function mount(host,initial,{pause,store,finish,again,leave,leaveLabel='記事に戻る',margins=0,collect,openScraps=false}){
    const s=G.create(initial),slow=reduced(),drawing=!!openScraps;
    s.extras|=margins;
    const game=el('section','rw-play');
    const stage=el('div','rw-stage');stage.tabIndex=0;
    const top=el('div','rw-top'),hud=el('div','rw-bottom');
    const goal=el('b','rw-goal'),meter=el('div','rw-meter'),tally=el('small','rw-tally');
    const hint=el('div','rw-hint');
    hint.setAttribute('aria-live','polite');
    const message=el('div','rw-popup');message.hidden=true;
    const stick=el('div','rw-stick'),nub=el('i');stick.append(nub);stick.hidden=true;
    const map=el('div','rw-page');map.hidden=true;
    const helm=el('div','rw-helm');helm.append(goal,tally);
    top.append(helm);
    const mapBtn=button(top,'rw-map',drawing?'絵を探す':'航路を描く',openChart);
    if(!drawing)mapBtn.setAttribute('aria-label','全景を開いて航路を描く');
    const status=el('div','rw-status');
    const jump=button(hud,'rw-jump','跳ぶ',()=>jumpNow());
    const power=el('div','rw-power');meter.append(power);
    status.append(hint,meter);hud.prepend(status);
    game.append(stage,stick,top,message,hud,map);host.append(game);
    const water=RondoWater.create(stage,s,slow);
    const keys=new Set(),motion={x:0,y:0};
    const guide=button(game,'rw-next','',()=>{
      if(held()||s.finished)return;
      const target=aim();
      if(target===G.wing&&dist(s,target)<116){jumpNow();return}
      seek(target);
    });
    function seek(target){
      clear();engage();via=G.route(s,target.x,target.y);baseline=s.t;
      stage.focus({preventScroll:true});
    }
    let focus='',pointer=null,via=[],tip='',hintEnd=0,raf=0,alive=true,saved=0;
    let justStarted=s.trail.length<2,clock=0,queue=0,dirty=false,baseline=0;
    let wasPaused=false,finishAt=0,cancelSearch=null,side=null;
    const aim=()=>side??G.target(s,focus);

    const held=()=>!map.hidden||!message.hidden||pause()||document.hidden;
    function sync(force=false){
      if(again||!dirty)return;
      if(!force&&s.t-saved<2.5)return;
      dirty=false;saved=s.t;store(G.save(s));
    }
    function say(line,duration=3){tip=line;hintEnd=s.t+duration}
    function clear(){
      keys.clear();pointer=null;motion.x=motion.y=0;stick.hidden=true;
    }
    function engage(){
      justStarted=false;
    }
    function jumpNow(){
      if(held()||s.finished)return;
      engage();
      let [x,y]=direction();
      if(!side&&!s.wing&&dist(s,G.wing)<121){x=G.wing.x-s.x;y=G.wing.y-s.y;via=[]}
      if(G.leap(s,x,y))dirty=true;
      stage.focus({preventScroll:true});
    }
    function letter(title,line,action,side){
      clear();via=[];message.hidden=false;
      const detour=Number.isInteger(side);
      message.replaceChildren(detour?margin(side):clue(side),el('small','',detour?'欄外のスケッチ　／　'+s.extras.toString(2).replaceAll('0','').length+' 枚':side==='w'?'西の浅瀬　／　ミミの手帖':'東の石橋　／　ミミの手帖'),el('h2','',title),el('p','',line));
      const complete=drawing&&s.extras===7;
      const next=button(message,'ro-primary',complete?leaveLabel:drawing?'次の風景を探す':action,()=>{
        sound('unfold');
        if(complete)return leave();
        message.hidden=true;
        if(detour)return openChart();
        side=null;
        if(G.both(s))return openChart();
        seek(aim());
      });
      if(drawing&&!complete)button(message,'ro-sub',leaveLabel,leave);
      message.scrollTop=0;
      next.focus({preventScroll:true});
    }
    function events(){
      for(const e of s.events.splice(0)){
        if(e==='ready'){sound('rondoLight',.74);continue}
        if(e==='rock'){water.spray(s.x,s.y,.42);sound('rondoStep',.72);continue}
        if(e==='bank'){say('岩の向こうに行くなら、行きたい水面をタップ。',3);continue}
        if(e==='bridge'){say('水色の輪へ、手前から跳んでみよう！',3);continue}
        if(e==='land'){water.spray(s.x,s.y,1.1);sound('rondoSplash');continue}
        if(e==='leap'||e==='spring'){
          water.spray(s.x,s.y,.78);sound('rondoWake',e==='spring'?1.22:.93);
          if(e==='spring')say('ポロとひとっ跳び！',1.2);
          continue;
        }
        if(e==='fish'){
          water.spray(s.x,s.y,.55);sound('rondoLight',1+s.fish*.10);
          if(s.fish===1)say('あっ、１匹ついてきた！',1.55);
          if(s.school>=2)say(s.school+'匹と並走中！',1.5);
          else if(s.fish===4)say('岩の左を回って、あと４匹！',1.9);
        }
        if(e==='west'||e==='east'){
          focus='';hintEnd=0;
          sound('standBell');water.spray(s.x,s.y,1.3);
          letter(e==='west'&&s.shoal===8?'８匹とゴール！':e==='west'?'水の中に石段が！':'石の竜が見ている先',e==='west'?
            s.wing?'この石段、桟橋の下まで続いてる！':'ポロ、あの子たち、階段を下りてくよ！':
            G.both(s)?'桟橋の下に穴が……！　あの石段の続きだ！':'橋の上から、桟橋の下が見えた。あの穴、どこに続いてるんだろう？',
            G.both(s)?'桟橋の下の入口を探す':e==='west'?'東の石橋へ':'西の魚を追う',e==='west'?'w':'e');
        }
        if(e.startsWith('secret')){
          const i=Number(e.at(-1)),item=G.extras[i];sound('unfold');
          if(again)collect?.(s.extras,i);
          if(side===item||drawing&&s.extras===7){
            side=null;letter(item.name,item.line,'絵地図に戻る',i);
          }else say(item.name+'　「'+item.line+'」',4);
        }
        if(e==='finish'){
          clear();via=[];finishAt=performance.now()+680;
          water.spray(s.x,s.y,1.6);sound('standBell');
        }
        dirty=true;sync(true);
      }
    }
    function openChart(){
      if(s.finished||!message.hidden||pause())return;
      clear();sync(true);engage();map.hidden=false;map.replaceChildren();map.scrollTop=0;mapBtn.disabled=true;
      function visit(i){
        cancelSearch=null;side=G.extras[i];close();seek(side);
      }
      if(drawing){
        const {box}=chart(map,s,'blank');
        cancelSearch=search(map,box,s,visit,leave,leaveLabel);
        return;
      }
      const atPier=G.both(s);
      const head=el('header','rw-map-head');
      head.append(el('small','','手帖の上のダコン湖'),el('h2','',atPier?'石段の先、桟橋の下へ':'どこを通ろう？'));
      map.append(head);
      const {draw,box}=chart(map,s,'sail');
      let route=via.slice(),pen=null,redrawn=false,editAtRock=false;
      draw(route);
      const info=el('p','',atPier?'赤い舟から金の輪までなぞるか、輪をタップ。':s.fish===0?'赤い舟から金の点をひと筆で結ぶと、何匹ついてくる？':'赤い舟が、指で描いた線をたどります。');
      info.setAttribute('aria-live','polite');
      const instruction=info.textContent;
      function forecast(){
        const prediction=G.traceCourse(s,route);
        draw(route,1,null,prediction);
        const n=prediction.caught.length;
        editAtRock=prediction.stalled;
        info.textContent=prediction.stalled?'×で岩に当たりそう。白い線の途中から引き直せるよ。':
          prediction.finished?'ポロもいっしょに、入口までたどり着けそう！':
          atPier?'水色の点線は舟が進む道。金の輪まで届くかな？':
          n?'金の魚があと'+n+'匹ついてきそう！'+(s.fish+n===G.fish.length?'　これで全員！':'　もう少し先まで描けるかな？'):
          s.fish<G.fish.length?'水色の点線が舟の通り道。濃い金の魚から順に結んでみよう。':'水色の点線が舟の通り道。描き直しても大丈夫。';
      }
      map.append(info);
      const places=el('div','rw-pins');map.append(places);
      for(const [key,label,done] of [['w','西　金の魚',s.fish===G.fish.length],['e','東　石橋の輪',s.wing]]){
        const b=button(places,'',label+(done?'':'へ'),()=>{
          if(done){
            const selected=b.getAttribute('aria-pressed')!=='true';
            for(const btn of places.querySelectorAll('[aria-pressed]'))btn.setAttribute('aria-pressed',String(selected&&btn===b));
            view.hidden=!selected;view.replaceChildren();
            if(selected){view.append(clue(key));sound('unfold');map.scrollTop=Math.max(0,view.offsetTop+view.offsetHeight-map.clientHeight+68)}
          }else{side=null;focus=key;close();seek(aim())}
        });
        if(done){
          b.setAttribute('aria-pressed','false');b.prepend(clue(key));
          b.setAttribute('aria-label',label+'のスケッチを見る');
        }
      }
      const view=el('div','rw-seen');view.hidden=true;map.append(view);
      const tally=s.extras.toString(2).replaceAll('0','').length;
      const extras=button(map,'rw-scraps',(tally===3?'欄外の絵を見る':'寄り道を探す')+'　'+tally+' / 3',()=>{
        cancelSearch=search(map,box,s,visit,()=>{cancelSearch=null;extras.focus({preventScroll:true})});
      });
      const launch=button(map,'ro-primary',route.length?'この航路で進む':'舟に戻る',()=>{
        via=route;baseline=s.t;close();if(redrawn)side=null;if(via.length)engage()
      });
      function close(){map.hidden=true;mapBtn.disabled=false;stage.focus({preventScroll:true})}
      if(atPier){
        // 自分の線でも一筆で届く。輪から始める場合だけ、岩を避ける道を先に描いて見せる。
        const pier=button(box,'rw-pier','',()=>{
          route=G.route(s,G.dock.x,G.dock.y);redrawn=true;
          launch.textContent='この航路で進む';forecast();
        });
        pier.style.left=100*G.dock.x/W+'%';pier.style.top=100*G.dock.y/H+'%';
        pier.setAttribute('aria-label','金の輪までの航路を描く');
        pier.onpointerdown=e=>e.stopPropagation();
        if(route.length)forecast();
      }
      function point(e,restart=false){
        const r=box.getBoundingClientRect();
        const p=[clamp((e.clientX-r.left)*W/r.width,40,W-40),clamp((e.clientY-r.top)*H/r.height,85,H-110)];
        if(restart){
          let start=-1,nearest=19*W/r.width;
          if(editAtRock&&Math.hypot(s.x-p[0],s.y-p[1])>nearest){
            route.forEach(([x,y],i)=>{
              const d=Math.hypot(x-p[0],y-p[1]);
              if(d<nearest){nearest=d;start=i}
            });
          }
          route=route.slice(0,start+1);editAtRock=false;
          draw(route);
        }
        if(!route.length||Math.hypot(p[0]-route.at(-1)[0],p[1]-route.at(-1)[1])>31){
          if(route.length<112)route.push(p);
          draw(route);launch.textContent='この航路で進む';
        }
      }
      box.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        info.textContent=instruction;redrawn=true;pen=e.pointerId;box.setPointerCapture(pen);point(e,true);
      };
      box.onpointermove=e=>{if(e.pointerId===pen)point(e)};
      box.onpointerup=box.onpointercancel=e=>{if(e.pointerId!==pen)return;pen=null;if(route.length)forecast()};
      if(side)button(map,'ro-sub','寄り道をやめる',()=>{via=[];side=null;close()});
      button(map,'ro-sub','線を消す',()=>{redrawn=true;route=[];editAtRock=false;draw();info.textContent=instruction;launch.textContent='舟に戻る'});
      button(map,'ro-sub','舟を参道へ戻す',()=>{
        Object.assign(s,{x:G.start.x,y:G.start.y,lastX:G.start.x,lastY:G.start.y,vx:0,vy:0,vz:0,z:0,angle:2.93,frames:[]});
        Object.assign(s.poro,{x:s.x+40,y:s.y,z:0});dirty=true;side=null;via=[];sync(true);close();
        say('手帖はそのまま。参道に戻ってきた！',3);
      });
      if(again)button(map,'ro-sub',leaveLabel,leave);
      launch.focus({preventScroll:true});
    }
    function direction(){
      let x=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
      let y=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
      if(!x&&!y){x=motion.x;y=motion.y}
      if(!x&&!y&&via.length){
        const before=via.length,vector=G.steer(s,via);
        if(before!==via.length)baseline=s.t;
        return vector;
      }
      const k=Math.max(1,Math.hypot(x,y));return [x/k,y/k];
    }
    function start(e){
      if(e.button!==0||held()||s.finished)return;
      if(pointer){jumpNow();return}
      const b=stage.getBoundingClientRect();
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:s.t,b,drag:false};
      stage.setPointerCapture(e.pointerId);via=[];
      stick.hidden=false;stick.style.left=(e.clientX-b.left)+'px';stick.style.top=(e.clientY-b.top)+'px';
      nub.style.transform='none';engage();
    }
    function move(e){
      if(!pointer||pointer.id!==e.pointerId)return;
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y,r=Math.hypot(dx,dy);
      if(!pointer.drag&&r<6)return;
      pointer.drag=true;
      const scale=1/Math.max(31,r);
      motion.x=dx*scale;motion.y=dy*scale;
      nub.style.transform='translate('+Math.round(motion.x*32)+'px,'+Math.round(motion.y*32)+'px)';
      if(r>78){
        const amount=(r-78)/r;
        pointer.x+=dx*amount;pointer.y+=dy*amount;
        stick.style.left=(pointer.x-pointer.b.left)+'px';stick.style.top=(pointer.y-pointer.b.top)+'px';
      }
    }
    function stop(e){
      if(!pointer||pointer.id!==e.pointerId)return;
      const p=pointer;pointer=null;stick.hidden=true;
      if(!p.drag&&e.type==='pointerup'){
        const c=water.cam;
        if(!drawing)side=null;
        via=G.route(s,c.x+(e.clientX-p.b.left)/c.zoom,c.y+(e.clientY-p.b.top)/c.zoom);
        baseline=s.t;
      }
      motion.x=motion.y=0;
    }
    stage.onpointerdown=start;stage.onpointermove=move;
    stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=stop;
    stage.oncontextmenu=e=>e.preventDefault();
    const key=e=>({a:'ArrowLeft',w:'ArrowUp',s:'ArrowDown',d:'ArrowRight'})[e.key]||e.key;
    const keyDown=e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||pause())return;
      if(!map.hidden){
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(cancelSearch)return cancelSearch();map.hidden=true;mapBtn.disabled=false;stage.focus({preventScroll:true})}
        return;
      }
      if(held()||s.finished)return;
      const k=key(e);
      if(k.startsWith('Arrow')){
        e.preventDefault();keys.add(k);via=[];engage();
      }else if(k===' '&&e.target.tagName!=='BUTTON'){
        e.preventDefault();if(!e.repeat)jumpNow();
      }else if(k==='m')openChart();
    };
    const keyUp=e=>{keys.delete(key(e))};
    const onBlur=()=>{clear();sync(true)};
    root.addEventListener('keydown',keyDown,true);root.addEventListener('keyup',keyUp,true);
    root.addEventListener('blur',onBlur);
    root.addEventListener('pagehide',onBlur);
    document.addEventListener('visibilitychange',onBlur);
    function text(el,value){if(el.textContent!==value)el.textContent=value}
    function update(target){
      const west=target===G.fish[s.fish],done=G.both(s);
      text(goal,side?side.name:done?'桟橋の下に入口がある！':west?'金の魚に追いつこう':'青い輪に跳び込もう');
      text(tally,side?'欄外のスケッチ　'+s.extras.toString(2).replaceAll('0','').length+' / 3':done?'石段と石橋の写しがそろった！':'入口の手がかり　'+(s.fish===8?'✓ 石段':'魚 '+s.fish+'/8')+'　'+(s.wing?'✓ 橋':'橋 0/1'));
      const tipNow=side?via.length?'印をつけた場所へ向かっています。':'水面の星をタップして、続きを進もう。':s.t<hintEnd&&done?tip:done?'桟橋の金の輪まで、紙舟を進めよう。':
        !west&&dist(s,target)<120?'今だ！「跳ぶ」で石橋の写しを取ろう。':
        s.t<hintEnd?tip:
        justStarted?'水面をなぞるか、行きたい場所をタップ。':
        west?'続けて泳ぐと、何匹ついてくるかな？':'石橋に近づいたら「跳ぶ」で輪の中へ。';
      text(hint,tipNow);
      const ready=s.charge>=.43;
      jump.classList.toggle('rw-ready',ready);
      jump.disabled=s.cooldown>0||s.finished;
      text(jump,ready?'大ジャンプ':'跳ぶ');
      power.style.transform='scaleX('+Math.min(1,s.charge/.43)+')';
      guide.hidden=!!pointer||!!keys.size||s.finished||!!via.length&&(west||done||side||dist(s,target)>=116);
      const c=water.cam,px=(target.x-c.x)*c.zoom,py=(target.y-c.y)*c.zoom;
      const close=!west&&!done&&dist(s,target)<116;
      guide.style.left=clamp(px,70,c.w-70)+'px';
      guide.style.top=clamp(py-(west?57:done?52:87),97,c.h-123)+'px';
      guide.classList.toggle('rw-blue',!west&&!done);
      text(guide,side?'水面の星へ':done?'桟橋の入口へ':west?(s.fish===7?'最後の魚へ':s.fish?'次の魚へ':'金の魚へ'):close?'ここで跳ぶ！':'青い輪へ');
    }
    let lastMove=0,lastPaint=0;
    function tick(now){
      if(!alive)return;
      if(!game.isConnected){dispose();return}
      raf=requestAnimationFrame(tick);
      const dt=Math.min(.18,Math.max(0,(now-clock)/1000));clock=now;
      if(held()){if(!wasPaused){clear();sync(true)}wasPaused=true;return}
      if(wasPaused){wasPaused=false;queue=0;lastMove=now}
      queue+=dt;
      while(queue>=G.dt&&!s.finished){
        const [x,y]=direction();
        G.step(s,x,y,drawing||!!side);
        queue-=G.dt;
        if(x||y||s.z||Math.hypot(s.vx,s.vy)>1)dirty=true;
        if(s.events.length){events();if(held())break}
      }
      if(s.finished)queue=0;
      if(via.length&&s.t-baseline>1.5&&Math.hypot(s.vx,s.vy)<14){
        const p=via.at(-1);via=G.route(s,...p);baseline=s.t;if(!via.length)say('岩の先の水面をタップしてみよう。');
      }
      const target=aim();
      update(target);
      if(via.length||keys.size||motion.x||motion.y||s.z||Math.hypot(s.vx,s.vy)>1||s.finished)lastMove=now;
      if(now-lastMove<1000||now-lastPaint>=80){
        water.draw(Math.min(.18,(now-lastPaint)/1000),target,via.length?[[s.x,s.y],...via]:null,drawing?null:again,drawing);
        lastPaint=now;
      }
      if(s.finished&&now>=finishAt){finish(G.save(s));return}
      sync();
    }
    function dispose(){
      if(!alive)return;
      alive=false;cancelAnimationFrame(raf);water.close();
      root.removeEventListener('keydown',keyDown,true);root.removeEventListener('keyup',keyUp,true);
      root.removeEventListener('blur',onBlur);root.removeEventListener('pagehide',onBlur);
      document.removeEventListener('visibilitychange',onBlur);
    }
    stage.focus({preventScroll:true});
    if(openScraps)openChart();
    raf=requestAnimationFrame(tick);
    return {dispose,flush:()=>sync(true)};
  }
  root.RondoLake={clue,margin,mount,replay,chart,names};
})(window);
