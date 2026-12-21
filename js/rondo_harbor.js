// 霧港の読者が、自分の指で走れるコースにした紀行。紙の上だけの舟遊び。
(function(root){
  'use strict';
  const {clamp,restore,W,H}=root.RondoWake;
  const dt=1/120,tones=[1,1.125,1.25,1.5,1.25,1.5,1.875,2];
  // 曲がり角でゆっくり、橋を跳ぶところで一気に。保存点の密度には依存しない。
  function course(wake){
    const w=restore(wake);
    if(!w.finished)return null;
    const line=[];let length=0;
    for(const [x,y,z] of w.trail){
      const p=line.at(-1);
      const d=p?Math.hypot(x-p.x,y-p.y):0;
      if(p&&d<1)continue;
      length+=d;line.push({x,y,z,d:length});
    }
    if(length<240)return null;
    function at(f){
      const d=clamp(f,0,1)*length;
      let a=0,b=line.length-1;
      while(b-a>1){const m=(a+b)>>1;if(line[m].d>d)b=m;else a=m}
      const p=line[a],q=line[b],t=(d-p.d)/(q.d-p.d);
      return {x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t,z:p.z+(q.z-p.z)*t};
    }
    const bends=Array.from({length:32},(_,i)=>{
      const a=at(i/32),b=at((i+1)/32),c=at((i+2)/32);
      const straight=Math.hypot(a.x-c.x,a.y-c.y)*16/length;
      return b.z>18?1.44:clamp(.41+straight*.78,.52,1.16);
    });
    return {at,line,length,bends};
  }
  function start(path,fast=false){
    return {path,fast,t:0,child:0,you:0,speed:0,pace:.8,rings:[],points:0,done:false};
  }
  // １区間を１とし、輪は各区間の最後。ふたりの距離が金色の帯に入ると鳴る。
  function advance(r,down){
    if(r.done)return;
    const d=dt*(r.fast?.72:.48);
    const j=Math.min(31,Math.floor(r.child*4));
    const step=[.82,1.18,.72,1.27,.88,.66,1.31,.94][Math.floor(j/4)];
    const pace=step*r.path.bends[j];
    r.t+=dt;r.pace+=(pace-r.pace)*dt*5;
    r.speed+=((down?1.94:.15)-r.speed)*dt*6.5;
    r.child+=d*r.pace;r.you+=d*r.speed;
    // 舟が離れ過ぎないよう、長い紐でつながっている。
    r.you=clamp(r.you,Math.max(0,r.child-.84),r.child+.84);
    if(r.child>=r.rings.length+1){
      const gap=r.you-r.child;
      const hit=Math.abs(gap)<=band(r);
      r.rings.push({gap,hit});if(hit)r.points++;
      if(r.rings.length===8)r.done=true;
      return hit?'chime':'ripple';
    }
  }
  const band=r=>r.fast?.16:.24;
  function stamp(raw){
    if(!raw||!Number.isInteger(raw.best)||raw.best<0||raw.best>8)return null;
    const valid=Number.isInteger(raw.song)&&raw.song>=0&&raw.song<256&&raw.song.toString(2).split('1').length-1===raw.best;
    return {best:raw.best,quick:Number.isInteger(raw.quick)&&raw.quick>=0&&raw.quick<=raw.best?raw.quick:0,
      song:valid?raw.song:(1<<raw.best)-1};
  }
  function record(raw,r){
    const old=stamp(raw)||{best:0,quick:0};
    if(!r.done)return stamp(raw);
    const song=r.rings.reduce((v,q,j)=>q.hit?v|(1<<j):v,0);
    return {best:Math.max(old.best,r.points),quick:Math.max(old.quick,r.fast?r.points:0),song:r.points>=old.best?song:old.song};
  }
  function mount(host,path,score,{pause,save,back}){
    const el=(tag,cls,text)=>{
      const n=document.createElement(tag);n.className=cls;
      if(text)n.textContent=text;return n;
    };
    const page=el('section','rh-port'),art=el('div','rh-scene');
    const label=el('b','rh-call'),music=el('div','rh-bells');
    const lake=el('div','rh-paper'),canvas=el('canvas','rh-print');
    const piano=el('div','rh-game'),gauge=el('div','rh-gauge');
    const caption=el('b','rh-tip'),held=el('button','rh-hold','押すと進む　離すとゆっくり');
    const mark=el('i','rh-marker'),gold=el('i','rh-gold'),target=el('i','rh-target'),time=el('i','rh-time');
    const result=el('div','rh-done');
    const sail=t=>el('span','rh-sail',t);
    canvas.width=1008;canvas.height=Math.round(canvas.width*H/W);
    const g=canvas.getContext('2d'),s=canvas.width/W;
    g.scale(s,s);
    held.type='button';held.setAttribute('aria-label','押しているあいだ白い舟が進む');
    label.textContent='「ミミちゃん！　ぼくと一緒に輪をくぐろう！」';
    mark.append(sail('ミミ'));target.append(sail('ぼく'));
    gauge.append(gold,target,mark,time);art.append(label);
    for(let k=0;k<8;k++)music.append(el('i',''));
    music.setAttribute('role','img');
    // 一度越えたテンポは、途中で港を離れても、次に来たときから選べる。
    const tempo=el('div','rh-tempo');
    tempo.setAttribute('role','group');tempo.setAttribute('aria-label','舟の速さ');
    for(const fast of [false,true]){
      const b=el('button','');b.type='button';
      b.onclick=()=>{if(!started&&!pause()){begin(fast);held.focus({preventScroll:true})}};
      tempo.append(b);
    }
    lake.append(canvas);
    piano.append(music,tempo,gauge,caption,held);
    result.hidden=true;
    page.append(art,lake,piano,result);host.append(page);
    let r,down=false,started=false,stopped=false,raf=0,last=0,pid=null,rest=0,callUntil=0;
    const sound=(key,rate=1)=>root.Sfx?.play(key,rate);
    const cache=document.createElement('canvas');
    cache.width=canvas.width;cache.height=canvas.height;
    const ink=cache.getContext('2d');ink.scale(s,s);
    ink.lineCap=ink.lineJoin='round';
    ink.beginPath();for(const p of path.line)ink.lineTo(p.x,p.y);
    ink.lineWidth=23;ink.strokeStyle='#002430c9';ink.stroke();
    ink.lineWidth=9;ink.strokeStyle='#ffeea3';ink.stroke();
    const ring=(x,y,radius,color,width)=>{
      g.beginPath();g.arc(x,y,radius,0,Math.PI*2);
      g.lineWidth=width;g.strokeStyle=color;g.stroke();
    };
    function boat(f,red){
      const {x,y,z}=path.at(f/8);
      g.save();g.translate(x,y+(red?-22:19)-z*.34);
      g.shadowColor='#102727';g.shadowBlur=4;
      g.beginPath();g.moveTo(-48,-7);g.lineTo(48,-7);g.lineTo(21,18);g.lineTo(-23,18);g.closePath();
      g.fillStyle=red?'#fa5230':'#aaf5ff';g.fill();g.strokeStyle='#173239';g.lineWidth=4;g.stroke();
      g.beginPath();g.moveTo(-29,-8);g.lineTo(3,-40);g.lineTo(22,-8);g.fillStyle=red?'#ffb476':'#fffbef';g.fill();
      g.restore();
    }
    let echo=-1,songTimer=0;
    function paint(){
      g.clearRect(0,0,W,H);
      g.drawImage(cache,0,0,W,H);
      for(let j=0;j<8;j++){
        const a=path.at((j+1)/8),past=r.rings[j],active=echo===j||j===r.rings.length;
        const size=active?50:22;
        if(past?.hit)ring(a.x,a.y,size,'#fff2ae',22);
        ring(a.x,a.y,size+2,'#442304',13);
        ring(a.x,a.y,size,past?past.hit?'#ffcd44':'#94aaa9':active?'#ffffd7':'#ffc94f',8);
        if(active)ring(a.x,a.y,54+(echo===j?0:Math.max(0,j+1-r.child))*38,'#ffef9d',5);
      }
      if(echo>=0){
        const beat=echo+1;
        boat(beat,true);boat(beat+r.rings[echo].gap,false);return;
      }
      boat(r.child,true);boat(r.you,false);
      const gap=r.you-r.child,inBand=Math.abs(gap)<=band(r);
      mark.style.left=(50+gap*45)+'%';
      time.style.transform='scaleX('+clamp(r.child-r.rings.length,0,1)+')';
      gauge.classList.toggle('rh-in',inBand);
      const next=music.children[r.rings.length];
      if(next){
        next.className='rh-next';
        next.style.setProperty('--beat',Math.round((r.child%1)*360)+'deg');
      }
      const tip=!started?'輪を通るとき、白い舟を金の帯の中に！':stopped?'押して再開':r.t<callUntil?null:
        inBand?'いいよ、その調子！':gap>0?'速いよ！　指を離して':'もうちょっと！　押して進もう';
      if(tip&&caption.textContent!==tip)caption.textContent=tip;
    }
    function chime(event){
      const j=r.rings.length-1;
      const hit=event==='chime';
      const note=music.children[j];note.className=hit?'rh-yes':'rh-no';
      if(hit)sound('rondoLight',tones[j]);else sound('rondoSplash',.72);
      caption.textContent=hit?'鳴った！　'+r.points+'つめ':r.rings[j].gap<0?'もう少しで届いた！':'あっ、先に行っちゃった！';
      callUntil=r.t+.52;
      music.setAttribute('aria-label','八つの輪のうち、鳴ったのは'+r.points+'つ');
    }
    function begin(fast){
      r=start(path,fast);
      started=false;stopped=false;last=0;rest=0;callUntil=0;
      gold.style.width=band(r)*90+'%';
      music.setAttribute('aria-label','鳴らす輪は八つ');
      for(const n of music.children)n.className='';
      label.textContent=fast?'「今度は速いよ！　ついてきてね」':'「ミミちゃん！　ぼくと一緒に輪をくぐろう！」';
      tempo.hidden=!(score?.best>=5);
      music.hidden=!tempo.hidden;
      if(!tempo.hidden)for(const [i,b] of [...tempo.children].entries()){
        b.textContent=i?(score.quick?'速く　'+score.quick+' / 8':'速く'):'ふつう　'+score.best+' / 8';
        b.setAttribute('aria-pressed',String(Boolean(i)===fast));
      }
      piano.hidden=false;result.hidden=true;
      paint();
    }
    function finish(){
      release();
      const best=record(score,r);
      score=best;save(best);
      label.textContent=r.points===8?'「おばあちゃん！　最後まで歌になったよ！」':
        best.best<5&&r.points?'「五つ鳴らせたら、今度はうんと速く走ろうよ！」':
        r.points?'「ここを曲がる時の音、聞こえた？」':'「次は、もうちょっと近くを走ろうよ！」';
      piano.hidden=true;result.hidden=false;
      const listen=el('button','rh-listen');listen.type='button';
      const play=el('span','','▶ 聴く');
      listen.append(music,play);listen.setAttribute('aria-label','ふたりの八つの音を聴く');
      function silence(){
        clearTimeout(songTimer);echo=-1;
        for(const m of music.children)m.classList.remove('rh-hear');
        play.textContent='▶ 聴く';listen.setAttribute('aria-label','ふたりの八つの音を聴く');paint();
      }
      function beat(){
        if(pause()||document.hidden||!page.isConnected||++echo>=8)return silence();
        for(const [j,m] of [...music.children].entries())m.classList.toggle('rh-hear',echo===j);
        paint();
        if(r.rings[echo].hit)sound('rondoLight',tones[echo]);else sound('rondoSplash',.72);
        songTimer=setTimeout(beat,echo===3?550:365);
      }
      listen.onclick=()=>{
        if(echo>=0)return silence();
        play.textContent='■ 停止';listen.setAttribute('aria-label','演奏を止める');beat();
      };
      result.replaceChildren(listen,el('b','',(r.fast?'速く　／　':'')+'ふたりで鳴らした輪　'+r.points+' / 8'));
      function action(txt,fn,cls){
        const b=el('button',cls,txt);b.type='button';b.onclick=fn;result.append(b);return b;
      }
      const retry=fast=>{silence();piano.prepend(music);begin(fast);held.focus({preventScroll:true})};
      // 下に置く「もう一度」は、いま鳴らした曲と同じ速さ。別の速さの記録を混ぜない。
      const recordText=n=>n?'　最高 '+n+'個':'';
      const same=r.fast?'速く':'ふつう';
      const again=action('もう一度（'+same+'）'+recordText(r.fast?best.quick:best.best),()=>retry(r.fast),'ro-primary'+(r.fast?' rh-fast':''));
      if(best.best>=5){
        const other=r.fast?'ふつうに戻す'+recordText(best.best):'もっと速く！'+recordText(best.quick);
        action(other,()=>retry(!r.fast),r.fast?'rh-normal':'rh-fast');
      }
      const until=performance.now()+450;
      const walk=action('港の散歩に戻る',()=>{if(performance.now()>=until)back()},'ro-sub');
      // 押し続けていた場所を「戻る」にしない。
      result.insertBefore(walk,again);result.append(again);again.focus({preventScroll:true});
    }
    function tick(t){
      if(!started||r.done)return;
      if(pause()||document.hidden){freeze();return}
      rest+=last?Math.min(.1,(t-last)/1000):0;last=t;
      while(rest>=dt&&!r.done){
        const e=advance(r,down);
        if(e)chime(e);
        rest-=dt;
      }
      paint();
      if(r.done){finish();return}
      raf=requestAnimationFrame(tick);
    }
    function press(){
      if(pause()||r.done||down)return;
      down=true;held.classList.add('rh-down');
      if(!started||stopped){
        if(!started){sound('rondoWake');tempo.hidden=true;music.hidden=false}
        started=true;stopped=false;last=0;raf=requestAnimationFrame(tick);
      }
    }
    function release(){down=false;pid=null;held.classList.remove('rh-down')}
    function freeze(){
      if(!started||r.done)return;
      release();cancelAnimationFrame(raf);stopped=true;callUntil=0;paint();
    }
    held.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      e.preventDefault();held.focus({preventScroll:true});held.setPointerCapture(e.pointerId);pid=e.pointerId;press();
    };
    held.onpointerup=held.onpointercancel=held.onlostpointercapture=e=>{if(e.pointerId===pid)release()};
    held.oncontextmenu=e=>e.preventDefault();
    held.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)press()}};
    held.onkeyup=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();release()}};
    held.onblur=release;
    root.addEventListener('blur',freeze);
    document.addEventListener('visibilitychange',freeze);
    begin(false);held.focus({preventScroll:true});
    return {flush(){},dispose(){
      clearTimeout(songTimer);cancelAnimationFrame(raf);release();
      root.removeEventListener('blur',freeze);
      document.removeEventListener('visibilitychange',freeze);
    }};
  }
  root.RondoHarbor={course,tones,mount,start,advance,dt,band,stamp,record};
})(window);
