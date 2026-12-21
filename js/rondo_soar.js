// 空から紙舟を追いかける。前半は水路を選ぶ短い飛行、後半は手帖の中の競走。
(function(root){
  'use strict';
  const G=root.RondoAir,{clamp}=root.RondoWake;
  const el=(tag,name,text)=>{
    const node=document.createElement(tag);node.className=name||'';node.textContent=text||'';return node;
  };
  const sound=(name,pitch)=>root.Sfx?.play(name,pitch);
  const format=n=>(n*.01).toFixed(2)+'秒';
  let preferSmooth=false,manualQuality=false;
  function mount(host,{short,sign,pause,finish,best,skip}){
    const s=G.create(short,sign);
    if(!short&&best?.line?.length===144)s.ghost=best.line;
    const box=el('section','ra'),view=el('div','ra-scene');
    view.tabIndex=0;view.setAttribute('aria-label','ポロで飛ぶ。上下左右に指を動かすか、矢印キーで操る');
    const hud=el('div','ra-hud'),score=el('b','ra-score'),clock=el('span','ra-clock');
    const pauseBtn=el('button','ra-pause','Ⅱ');
    pauseBtn.setAttribute('aria-label','飛行を一時停止');
    const bar=el('div','ra-progress'),dot=el('i'),boat=el('i');
    bar.append(boat,dot);hud.append(clock,score,pauseBtn,bar);
    const letter=el('div','ra-title');
    letter.append(el('small','',short?'ミミの絵地図　／　ダコン湖':'ミミの紙舟　対　ポロ'),
      el('h2','',short?'元宮の入口はどこ？':'先に門を抜けるのは？'),
      el('p','',short?'どっちの水路から探そう？':s.ghost?'金の点線は、いちばん速く飛べた道。':'金の光で加速して、紙舟を追い抜こう！'));
    const guide=el('div','ra-start'),action=el('button','ro-primary',short?'ポロと飛ぶ':'よーい、どん！');
    guide.append(el('b','',short?'金の光で加速　／　なぞって飛ぶ':'タップで光へ　／　長押しでゆっくり狙う'),action);
    const status=el('div','ra-status'),text=el('b'),speed=el('small');
    status.append(text,speed);status.hidden=hud.hidden=true;
    const shade=el('div','ra-shade');shade.hidden=true;
    const flash=el('div','ra-flash'),target=el('i','ra-aim');
    target.hidden=true;
    const toast=el('div','ra-toast');toast.setAttribute('aria-live','polite');
    box.append(view,flash,target,hud,status,letter,guide,toast,shade);host.append(box);
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let dirty=true,previewTime=0,late=0,manual=manualQuality,adapting=false;
    const sky=root.RondoSky.mount(view,s,calm,()=>{dirty=true}),keys=new Set();
    const launchText=action.textContent;action.disabled=true;action.textContent='水路を描いています…';
    let alive=true,started=false,halt=false,cursor=null,prev=0,queue=0,x=s.x,y=s.y,raf=0;
    let hold=0,stopAt=0,choice=false,wasHeld=false,section=0,hint=0,restored=false;
    // 手前の門では自由に飛べる。先に行き先を決めた場合は、門を過ぎてからその光を狙う。
    // 操縦と同じ目標点を使う。実際にどちらへ着くかは分岐でのポロの位置で決まる。
    const forks=short?s.map.jewels.slice(-2):[],dest=el('div','ra-fork');
    let aimFor=null;
    function pointAt(goal){
      if(aimFor===goal)return;
      aimFor=goal;
      forks.forEach((f,i)=>dest.children[i].setAttribute('aria-pressed',String(f===goal)));
      if(goal){sky.releaseAim();sound('rondoLight',goal.x<0 ? .94 : 1.22)}
    }
    if(short){
      forks.forEach((goal,i)=>{
        const b=el('button','',i?'石橋　↗':'↙　金の魚');
        b.type='button';b.setAttribute('aria-pressed','false');
        b.onclick=()=>{
          if(waiting()||s.west!==null)return;
          pointAt(!started&&aimFor===goal?null:goal);
          if(!started){
            letter.querySelector('p').textContent=!aimFor?'どっちの水路から探そう？':aimFor.x<0?'あの魚……どこへ行くのかな？':'石の竜、何を見てるんだろう？';
            action.textContent=view.dataset.ready?heading():action.textContent;
            return;
          }
          view.focus({preventScroll:true});
          note(goal.x<0?'西へ、魚を追おう！':'東へ、石橋を探そう！',1.1);
        };
        dest.append(b);
      });
      letter.append(dest);
    }
    function heading(){return !aimFor?launchText:aimFor.x<0?'ポロと西の水路へ':'ポロと東の石橋へ'}
    function begin(){
      if(!view.dataset.ready||started||pause())return;
      prev=0;late=0;started=true;letter.hidden=guide.hidden=true;status.hidden=hud.hidden=false;
      if(short)hud.append(dest);
      view.focus({preventScroll:true});sound('rondoWake',1.2);
    }
    action.onclick=begin;
    const waiting=()=>document.hidden||pause()||s.done||halt;
    function reset(){keys.clear();cursor=null;target.hidden=true;box.classList.remove('ra-focus')}
    // 低速時の自動切替と前回の選択を復元する場合も、一時停止中の表示を合わせる。
    let switching=false;
    function refreshQuality(){
      const b=shade.querySelector('.ra-quality');
      if(!b||!alive)return;
      b.disabled=switching||!sky.canSwitch();
      b.textContent=switching?'切り替え中…':!sky.canSwitch()?'軽量表示で飛行中':
        view.dataset.ready==='gl'?'動きが重いときは軽量表示へ':'立体表示に戻す';
    }
    async function changeQuality(light){
      if(switching||!sky.canSwitch())return false;
      switching=true;refreshQuality();
      try{
        const ok=await sky.smooth(light);
        if(ok&&alive)preferSmooth=light;
        return ok;
      }finally{switching=false;refreshQuality()}
    }
    function suspend(){
      if(!started||s.done)return;
      halt=!halt;reset();shade.hidden=!halt;
      if(!halt){view.focus({preventScroll:true});return}
      const back=el('button','ro-primary','飛行を続ける');
      back.onclick=suspend;
      const toWater=el('button','ro-sub',short?'絵地図の水路へ':'飛行を切り上げて紀行へ');
      const west=s.west??(aimFor?aimFor.x<0:s.d<98||s.x<=0);
      if(short)toWater.textContent=(west?'西の水路':'東の石橋')+'から紙舟に乗る';
      toWater.onclick=()=>skip(west);
      shade.replaceChildren(el('h2','','ひと休み'),el('p','','指か矢印キーで上下左右へ。長押しでゆっくり狙って、金の光で離すとそこへ向かいます。'),
        el('p','',short?'金の光と水色の風で加速。石の門は上からでも下からでも。':'滝の上の矢印で風をつかんで、水面をタップすると急降下！'),back,toWater);
      if(sky.canSwitch()){
        const quality=el('button','ra-quality');
        shade.insertBefore(quality,toWater);refreshQuality();
        quality.onclick=async()=>{
          manual=manualQuality=true;
          const on=view.dataset.ready==='gl';
          if(!await changeQuality(on)&&!quality.disabled)quality.textContent='切替をもう一度試す';
          if(halt&&quality.isConnected)quality.focus({preventScroll:true});
        };
      }
      back.focus({preventScroll:true});
    }
    pauseBtn.onclick=suspend;
    view.onpointerdown=e=>{
      if(waiting()||!view.dataset.ready||e.button!==0||!e.isPrimary)return;
      begin();view.setPointerCapture(e.pointerId);
      const rect=view.getBoundingClientRect();
      cursor={id:e.pointerId,x:e.clientX,y:e.clientY,rect,when:performance.now(),steering:false};
      const aim=sky.aim(e.clientX-rect.left,e.clientY-rect.top);
      if(aim){
        cursor.plan=aim;
        if(!aim.kind){pointAt(aim);hold=0}
      }
    };
    view.onpointermove=e=>{
      if(waiting()||cursor?.id!==e.pointerId)return;
      const {rect}=cursor;
      if(cursor.focus){
        cursor.x=e.clientX;cursor.y=e.clientY;
        cursor.plan=sky.aim(cursor.x-rect.left,cursor.y-rect.top,true);
        return;
      }
      if(!cursor.steering&&Math.hypot(e.clientX-cursor.x,e.clientY-cursor.y)<6)return;
      cursor.steering=true;
      if(s.d>=98)pointAt(null);
      cursor.plan=null;sky.releaseAim();
      const dx=e.clientX-cursor.x,dy=cursor.y-e.clientY;
      cursor.x=e.clientX;cursor.y=e.clientY;
      const span=Math.min(rect.width,rect.height);
      x=clamp(x+dx*22/span,-11.6,11.6);
      y=clamp(y+dy*16/span,.79,11.5);
      target.hidden=false;target.style.left=(e.clientX-rect.left)+'px';target.style.top=(e.clientY-rect.top)+'px';
    };
    view.onpointerup=e=>{
      if(e.pointerId!==cursor?.id)return;
      const spot=cursor.plan;
      if(cursor.focus&&spot&&!spot.kind){pointAt(spot);hold=0}
      if(spot?.kind&&(spot.d===undefined||spot.d>s.d)){
        x=spot.x;y=spot.y;
        sound('rondoStep',spot.kind==='dive' ? .86 : 1.39);
      }
      reset();
    };
    view.onlostpointercapture=view.onpointercancel=e=>{
      if(e.pointerId===cursor?.id){sky.releaseAim();reset()}
    };
    const dirs=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
    const toDir=k=>({a:dirs[0],d:dirs[1],w:dirs[2],s:dirs[3]})[k.toLowerCase()]||k;
    function down(e){
      if(pause()||e.altKey||e.metaKey||e.ctrlKey||s.done)return;
      const k=toDir(e.key);
      if(k===' '&&(e.target===view||e.target===action)){
        if(!e.repeat){if(started)suspend();else begin()}
        e.preventDefault();return;
      }
      if(!dirs.includes(k)||halt)return;
      e.preventDefault();begin();sky.releaseAim();keys.add(k);
    }
    function up(e){keys.delete(toDir(e.key))}
    function lost(){reset();if(started&&!halt&&!s.done&&!pause())suspend()}
    root.addEventListener('keydown',down);root.addEventListener('keyup',up);root.addEventListener('blur',lost);
    function note(label,duration){
      toast.textContent=label;toast.hidden=false;hold=s.t+duration;
    }
    function events(){
      for(const e of s.events.splice(0)){
        if(e==='end'){
          stopAt=performance.now()+(calm?110:720);reset();
          sound('standBell');box.classList.add('ra-done');return;
        }
        if(e==='glint'){sound('rondoLight',1+.08*s.streak);note(s.gems>1?'金の光 '+s.gems+'個！':'金の光で加速！',1)}
        if(e==='draft')sound('rondoWake',.92);
        if(e==='lift'){sound('rondoLight',1.75);note('風をつかんだ！　水面をタップ！',1.3)}
        if(e==='dive'){sound('rondoSplash',1.38);note('急降下！',1.22)}
        if(e==='wind'){sound('rondoWake',1.1);note('追い風！',.84)}
        if(e==='brush'){sound('rondoStep',.69);note('かすった！',.68);sky.releaseAim();x=s.x;y=s.y}
      }
    }
    function tick(){
      if(keys.size){
        if(s.d>=98)pointAt(null);
        x=clamp(x+(keys.has(dirs[1])-keys.has(dirs[0]))*G.dt*13.4,-11.6,11.6);
        y=clamp(y+(keys.has(dirs[2])-keys.has(dirs[3]))*G.dt*10.3,.79,11.5);
      }
      if(aimFor&&s.d>=98&&s.west===null){x=aimFor.x;y=aimFor.y}
      G.step(s,x,y);events();
    }
    function update(){
      toast.hidden=hold<s.t;
      if(short&&s.d>82&&!choice){if(!aimFor)note('どっちから探そう？',1.45);choice=true}
      if(short&&s.d>=126&&!dest.hidden)dest.hidden=true;
      if(!short&&s.sections.length>section){
        const t=s.sections[section],previous=best?.sections?.[section]??Math.round((G.SECTORS[section]-9)*5);
        if(!s.done&&s.t>hold)note((best?.sections?.length?'自己ベスト':'紙舟')+'より '+(Math.abs(previous-t)*.01).toFixed(2)+'秒'+(t<=previous?'先':'後'),1.4);
        section++;
      }
      const fall=s.map.falls[hint];
      if(fall&&s.d>fall.d-59){hint++;if(!s.loaded)note('滝の上の矢印を狙おう！',1.55)}
      flash.style.opacity=s.bump?String(s.bump*.7):String(Math.min(.38,s.boost*.31));
      flash.classList.toggle('ra-bump',s.bump>0);
      const left=Math.max(0,Math.ceil(s.map.length-s.d));
      clock.textContent=short?'水路まで '+left+' m':(Math.floor(s.t*10)*.1).toFixed(1)+' 秒';
      score.textContent=(short?(s.west!==null?(s.west?'西の水路':'東の石橋'):choice?'魚　／　石橋':'ポロと飛行中'):s.paper.d>=s.map.length?'　紙舟が到着':(s.d>=s.paper.d?'　先頭':'　あと '+Math.ceil(s.paper.d-s.d)+' m'));
      dot.style.left=(100*s.d/s.map.length)+'%';boat.style.left=Math.min(100,100*s.paper.d/s.map.length)+'%';
      text.textContent=s.done?short?(s.west?'西の水路へ':'東の石橋へ'):(s.stamp.won?'ポロが先！':'紙舟が先！'):
        short&&choice?(s.west!==null?'もうすぐ着水！':aimFor?aimFor.x<0?'金の魚を追って！':'石橋の上へ！':'行きたい方をタップ'):
        s.bump?'立て直そう！':s.dive?'急降下！':s.loaded?'水面へ、急降下！':s.boost?'加速！':s.draft>.51?'紙舟の引き波！':s.y<2.5?'水面すれすれ！':
        short?'金の光で加速！':left<90?'最後の門へ！':'低く飛ぶと速い！';
      if(cursor?.focus)text.textContent=cursor.plan?'離して飛ぶ！':'光か滝の矢印に指を合わせよう';
      speed.textContent=(s.speed*3.6).toFixed(0)+' km/h';
    }
    function frame(now){
      if(!alive)return;
      const gap=prev?now-prev:0;
      let delta=Math.min(.145,gap/1000);prev=now;
      if(!alive||!box.isConnected)return;
      if(view.dataset.ready&&action.disabled){
        if(!restored&&preferSmooth&&sky.canSwitch()){restored=true;changeQuality(true)}
        action.textContent=heading();action.disabled=false;
        if(!started&&!pause())action.focus({preventScroll:true});
      }
      const held=halt||pause()||document.hidden;
      if(held){if(!wasHeld)reset();wasHeld=true;raf=requestAnimationFrame(frame);return}
      if(wasHeld){wasHeld=false;delta=0;dirty=true;late=0}
      // 飛び立つまで操作を待つ。重い端末で水面を描き続けて入力を塞がない。
      if(!started){
        if(dirty||(!calm&&now-previewTime>=125&&late<3)){
          dirty=false;
          const elapsed=previewTime?now-previewTime:0;
          if(elapsed>260&&view.dataset.ready==='gl')late++;
          else late=0;
          previewTime=now;
          sky.draw(Math.min(.15,elapsed/1000));
        }
        raf=requestAnimationFrame(frame);return;
      }
      if(started&&!s.done){
        // 取材先が見えた瞬間だけ、左右を見比べる余裕をつくる。競走の時計には影響させない。
        const scan=short&&s.d>82&&s.d<130&&!aimFor;
        // 長押し中はポロ・紙舟・時計を一緒に遅くする。通常のドラッグは等速。
        if(cursor&&!cursor.steering&&now-cursor.when>260){
          if(!cursor.focus){cursor.focus=true;box.classList.add('ra-focus')}
          cursor.plan=sky.aim(cursor.x-cursor.rect.left,cursor.y-cursor.rect.top,true);
        }
        queue+=delta*(cursor?.focus ? .21 : scan ? .54 : 1);
        while(queue>=G.dt&&!s.done){tick();queue-=G.dt}
        update();
      }
      // 実際に操縦中の連続した遅延だけを測る。立体に戻した人の選択を優先。
      if(!manual&&!adapting&&!switching&&view.dataset.ready==='gl'&&sky.canSwitch()&&!s.done){
        late=delta&&gap>140?late+1:0;
        if(late>=6||late>=3&&gap>480){
          adapting=true;
          changeQuality(true).then(ok=>{
            if(alive&&ok&&!manual)note('軽量表示で飛行中　Ⅱで変更',2);
          });
        }
      }
      sky.draw(s.done?0:delta);
      if(s.done&&now>=stopAt){finish(s);return}
      raf=requestAnimationFrame(frame);
    }
    raf=requestAnimationFrame(frame);
    return {flush(){},dispose(){
      alive=false;cancelAnimationFrame(raf);sky.dispose();
      root.removeEventListener('keydown',down);root.removeEventListener('keyup',up);root.removeEventListener('blur',lost);
    }};
  }
  root.RondoSoar={mount,format};
})(window);
