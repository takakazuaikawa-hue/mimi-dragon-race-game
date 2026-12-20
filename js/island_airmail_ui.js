// 島めぐりからでも、取材先からでも遊べる。紙飛行機は何度でも折り直せる。
(function(root){
  'use strict';
  const A=root.IslandMail,V=root.IslandMailView,{Hz}=A;
  const ids=Object.keys(A.sites);
  const active=()=>typeof chapterRead==='function'&&chapterRead('5')&&shinganScouted('poro')&&
    typeof konronMapUnlocked==='function'&&konronMapUnlocked();
  const locked=p=>!!p.shingan?.festival?.active?.receipt||p.flags?.gameCleared;
  const sound=(name,v)=>root.Sfx?.play(name,v);
  let conflict=false;
  addEventListener('storage',e=>{
    if(!root.chapter5Preview&&typeof SAVE_KEY!=='undefined'&&(e.key===SAVE_KEY||e.key===null))conflict=true;
  });
  function save(p,id,s){
    if(p!==state.player||conflict)return false;
    const previous=p.islandMail;
    const code=[...s.aim,s.puff||0],check=A.play(id,code);
    if(!check?.win)return false;
    const old=A.read(p,id);
    if(old?.pair&&!s.pair)return true;
    const kept={};
    for(const entry of A.collection(p))kept[entry.id]=entry.code;
    p.islandMail={...kept,[id]:code};
    if(saveGame())return true;
    if(previous===undefined)delete p.islandMail;
    else p.islandMail=previous;
    return false;
  }
  function mk(tag,cls,text){
    const d=document.createElement(tag);if(cls)d.className=cls;
    if(text)d.textContent=text;
    return d;
  }
  function image(src,cls){
    const im=mk('img',cls);im.alt='';im.src=src;return im;
  }
  function button(host,cls,text,fn){
    const b=mk('button',cls,text);b.type='button';b.onclick=fn;host.append(b);return b;
  }
  function modal(label,cls){
    const d=mk('dialog','am-book '+cls);
    d.setAttribute('aria-label',label);
    const top=mk('header'),name=mk('b','',label);
    top.append(name);
    button(top,'am-close','閉じる',()=>d.close());
    d.append(top);d.onclose=()=>d.remove();return d;
  }
  const launchable=id=>ids.includes(id)&&typeof snsRouteOpen==='function'&&snsRouteOpen(A.sites[id].spot);
  function travel(id,close){
    if(!active()||!launchable(id))return;
    const spot=A.sites[id].spot;
    if(!kmGotoSpot(spot,{mail:id,deferGift:true}))return;
    close?.();
  }
  function route(host,id,close){
    if(!active()||!launchable(id))return;
    const s=A.sites[id];
    const b=button(host,'am-route',s.name+'へ　›',()=>travel(id,close));
    b.dataset.mail=id;return b;
  }
  function board(){
    if(!active()||document.querySelector('.am-book[open]'))return;
    const p=state.player,done=A.collection(p),count=done.length;
    const dlg=modal(locked(p)?'紙飛行機で島めぐり':'神兎大レースの招待状','am-map');
    const intro=mk('section','am-summary');
    intro.append(mk('b','',count+' / 8'),mk('span','',locked(p)?'もう一度、あの風に乗ろう。':'赤い旗まで届けよう。受け取った人が、客席に来てくれる。'));
    const grid=mk('section','am-grid');
    dlg.append(intro,grid);
    for(const id of ids){
      const site=A.sites[id],open=launchable(id),award=done.find(d=>d.id===id);
      const b=button(grid,'am-site','',()=>travel(id,()=>dlg.close()));
      b.disabled=!open;b.dataset.mail=id;
      const caption=mk('span');
      caption.append(mk('small','',open?commentaryName(id):'島めぐりで解放'),mk('b','',site.name));
      b.append(image(site.art||KONRON_SPOTS[site.spot].photo,'am-place'),image('images/dragons/'+id+'.png','am-guest'),caption);
      if(award)b.append(mk('strong','am-seal',award.pair?'★ 並走':'✓ 到着'));
    }
    document.body.append(dlg);dlg.showModal();
  }
  function entry(host){
    if(!active())return;
    const done=A.collection(state.player);
    const b=button(host,'am-invite','',board);
    const sheet=mk('canvas');sheet.width=180;sheet.height=130;sheet.setAttribute('aria-hidden','true');
    V.plane(sheet.getContext('2d'),90,65,-.46,1,1.48);
    const label=mk('span');
    label.append(mk('small','',locked(state.player)?'寄り道　／　空の便り':'寄り道　／　島の人を客席へ'),mk('b','',locked(state.player)?'もう一度飛ばす':'招待状を飛ばす'));
    b.append(sheet,label,mk('strong','',done.length+' / 8　›'));
  }
  function place(host,spot){
    const id=ids.find(k=>A.sites[k].spot===spot);
    if(!id||!active()||!launchable(id))return;
    const p=state.player,site=A.sites[id];
    const wrap=mk('div','am-local');
    const cta=button(wrap,'am-invite','',()=>start(id,render));
    const title=mk('span'),who=mk('small'),line=mk('b'),flag=mk('strong');
    title.append(who,line);
    cta.dataset.mail=id;
    cta.append(image('images/dragons/'+id+'.png','am-local-dragon'),title,flag);
    const render=()=>{
      const hit=A.read(p,id);
      who.textContent=site.person+'　／　'+(hit?.pair?'★ '+commentaryName(id)+'と並走':site.title);
      line.textContent=hit?'もう一度飛ばす':locked(p)?'紙飛行機で遊ぶ':'紙飛行機の招待状';
      flag.textContent=hit?'✓　›':'飛ばす ›';
    };
    render();
    if(!locked(p)&&!host.querySelector('.sa-homeward')){
      button(wrap,'am-home','‹ 第５話の地図',()=>renderShinganRace());
    }
    button(wrap,'am-all','島の配達先　›',board);
    host.append(wrap);
  }
  function start(id,refresh=()=>{},code=null){
    if(!active()||!ids.includes(id)||document.querySelector('.am-game[open]'))return;
    const p=state.player,site=A.sites[id],after=locked(p),replay=!!code;
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dlg=modal(site.name+'　／　'+commentaryName(id),'am-game');
    const screen=mk('div','am-screen'),canvas=mk('canvas','am-view');
    canvas.tabIndex=0;canvas.setAttribute('aria-label','赤い旗へ飛ばす。矢印で狙い、空白キーで放す。飛行中は上下キーで一度あおぐ。');
    const view=V.create(canvas,id);
    const caption=mk('div','am-live'),instructions=mk('div','am-help'),footer=mk('section','am-foot');
    caption.role='status';
    screen.append(canvas);dlg.append(screen,caption,instructions,footer);
    const m={flight:null,aim:site.goal.slice(),previous:null,path:[]};
    let pointer=null,loop=0,last=0,debt=0,time=0,paintAt=-1,speed=1,paused=false;
    const tap=(text,fn,cls='')=>button(footer,cls,text,fn);
    function say(main,sub){
      caption.replaceChildren(mk('b','',main));
      instructions.textContent=sub;
    }
    function reset(){
      paused=false;pointer=null;screen.querySelector(".am-got")?.remove();
      m.previous=m.flight?m.path:null;
      m.flight=null;m.guess=null;m.pitch=null;m.path=[];m.pulse=null;
      say(after?'赤い旗へ、ひと飛び！':'赤い旗へ、招待状を届けよう！',site.hint);
      footer.replaceChildren();
      const arrow=mk('span','am-gesture','画面で狙って、指を離す');
      footer.append(arrow);
      tap('飛ばす',()=>fire(), 'am-main');
      if(m.previous)aim(...m.aim);
      paintAt=-1;
    }
    function aim(x,y){
      if(m.flight)return;
      const s=A.launch(site,x,y);
      m.aim=s.aim;m.pitch=Math.atan2(s.vy,s.vx);
      m.guess=[[s.x,s.y]];
      for(let i=0;i<Hz*1.35&&!s.done;i++){
        A.fly(site,s);
        if(i%5===0)m.guess.push([s.x,s.y]);
      }
      paintAt=-1;
    }
    function fire(){
      if(m.flight||!dlg.open)return;
      screen.querySelector(".am-got")?.remove();m.pulse=null;m.shot=null;m.flight=A.launch(site,...m.aim);m.path=[site.from];m.previous=null;
      debt=0;last=performance.now();sound('unfold');
      footer.replaceChildren();
      say(replay?'あの日の航跡':'飛行中に、一度だけ風を送れる',commentaryName(id)+'と半秒並ぶと、金の紙飛行機に。');
      if(!replay){
        tap('↑ 浮かす',()=>pulse(-1),'am-gust');
        tap('↓ 下げる',()=>pulse(1),'am-gust');
      }
      const wait=tap('一時停止',()=>{paused=!paused;wait.textContent=paused?'再開':'一時停止';last=performance.now()});
      const slow=tap(speed===1?'ゆっくり':'通常速度',()=>{speed=speed===1?.5:1;slow.textContent=speed===1?'ゆっくり':'通常速度'});
    }
    function pulse(dir){
      if(!m.flight||m.flight.done||m.flight.puff||m.pulse||paused||replay)return;
      m.pulse=[m.flight.x,m.flight.y,dir];
      for(const b of footer.querySelectorAll('.am-gust'))b.disabled=true;
      sound('unfold');
    }
    function arrive(s){
      m.arrived=time;
      footer.replaceChildren();
      const retry=()=>{
        if(replay){m.flight=null;fire()}else reset();
      };
      if(!s.win){
        const high=s.nearest[1]<site.goal[1];
        const delta=Math.round((s.near-site.radius)/site.radius*100);
        say(delta<35?'あと、ほんの少し！':high?'旗の上を通った！':'旗より低かった！',
          high?'次は低く狙うか、途中で下へ。':'次は高く狙うか、途中で上へ。');
        sound('tick');
        tap('軌道を残して、もう一度',retry,'am-main');
        return;
      }
      if(!replay&&!save(p,id,s)){
        say('まだ記録できていません',conflict?'ほかの保存を読み直してください。':'保存先を確認し、もう一度保存できます。');
        if(!conflict)tap('もう一度保存',()=>arrive(s),'am-main');
        return;
      }
      if(!replay)refresh();
      sound(s.pair?'bigwin':'coin');
      const guest=commentaryName(id);
      say((s.pair?'★ '+guest+'と並走！　':'')+'届いた！',site.person+'「'+(after&&!replay?'また来てくれたんだね！':site.answer)+'」');
      tap(replay?'再生する':s.pair?'もう一度飛ばす':'★ 並走に挑戦',retry);
      if(!replay){
        const target=!after&&id!=='poro'&&stalkReportTarget(id);
        if(target){
          const join=tap(guest+'に会う',()=>{
            if(state.player!==p||!stalkReportTarget(id))return;
            dlg.close();
            const back=()=>{
              if(state.player!==p)return;
              renderShinganRace();
              if(shinganScouted(id))root.ScoutField?.open(p,id,back);
            };
            stalkReportDepart(id,back,true);
          },'am-main');
          join.dataset.meet=id;
        }
        tap('ほかの島民へ',()=>{dlg.close();board()},target?'':'am-main');
      }
      const dot=mk('div','am-got',s.pair?'★':'✓');
      screen.append(dot);
    }
    function frame(ts){
      if(!dlg.open||!dlg.isConnected||state.player!==p){if(dlg.open)dlg.close();return}
      loop=requestAnimationFrame(frame);
      const dt=Math.min(.1,Math.max(0,(ts-last)/1000));last=ts;
      if(document.hidden||paused)return;
      time+=dt;
      const s=m.flight;
      if(s&&!s.done){
        debt+=dt*Hz*speed;
        while(debt>=1&&!s.done){
          const puff=replay?Math.abs(code[2])===s.i+1?Math.sign(code[2]):0:m.pulse?.[2]||0;
          const paired=!!s.pair;
          if(puff&&replay)m.pulse=[s.x,s.y,puff];
          A.fly(site,s,puff);
          if(puff&&m.pulse)m.pulse[2]=0;
          if(s.i%3===0||s.done)m.path.push([s.x,s.y]);
          // 両方が画面に収まり、紙と竜が重ならない時点の記念写真を一枚だけ残す。
          if(s.i%3===0&&s.x>160&&s.x<760&&s.y>40&&s.y<620){
            const d=A.dragon(site,s.i/Hz);
            const score=Math.abs(d.x-500)+Math.abs(s.x-563)*.35+
              Math.max(0,116-Math.hypot((s.x-d.x)*.56,s.y-d.y))*5+(s.close?0:106);
            if(d.x>125&&d.x<805&&score<(m.shot?.score??Infinity)){
              m.shot={x:s.x,y:s.y,vx:s.vx,vy:s.vy,i:s.i,score};
            }
          }
          if(!paired&&s.pair){sound('journalPhoto');caption.textContent='★ '+commentaryName(id)+'と並んだ！'}
          debt--;
        }
        if(s.done)arrive(s);
      }
      const idle=!s||s.done;
      if(idle&&paintAt>=0&&time-paintAt<(calm?.4:1/25))return;
      if(s?.done&&paintAt>=m.arrived+1.4&&view.bg.complete&&(!view.rig||view.rig.ok))return;
      view.paint(m,calm&&idle?(s?m.arrived+1.5:0):time);
      paintAt=time;
    }
    const at=e=>{
      const b=canvas.getBoundingClientRect();
      aim((e.clientX-b.left)*A.W/b.width,(e.clientY-b.top)*A.H/b.height);
    };
    canvas.onpointerdown=e=>{
      if(m.flight||pointer!==null||e.button!==0)return;
      pointer=e.pointerId;canvas.setPointerCapture(pointer);at(e);
    };
    canvas.onpointermove=e=>{if(pointer===e.pointerId)at(e)};
    canvas.onpointerup=e=>{
      if(pointer!==e.pointerId)return;
      pointer=null;at(e);fire();
    };
    canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null};
    dlg.addEventListener('keydown',e=>{
      if(e.key==='Escape')return;
      if(e.key==='Enter'||e.key===' '){
        if(e.target.tagName==='BUTTON')return;
        e.preventDefault();if(e.repeat)return;
        if(!m.flight)fire();
        else if(m.flight.done)footer.querySelector('button')?.click();
        return;
      }
      const dx=(e.key==='ArrowRight')-(e.key==='ArrowLeft');
      const dy=(e.key==='ArrowDown')-(e.key==='ArrowUp');
      if(!dx&&!dy)return;
      e.preventDefault();
      const move=e.shiftKey?5:24;
      if(!m.flight)aim(m.aim[0]+dx*move,m.aim[1]+dy*move);
      else if(dy&&!e.repeat)pulse(dy);
    });
    dlg.addEventListener('close',()=>cancelAnimationFrame(loop),{once:true});
    document.body.append(dlg);dlg.showModal();
    reset();canvas.focus({preventScroll:true,focusVisible:false});
    if(replay){m.aim=code.slice(0,2);fire()}
    loop=requestAnimationFrame(frame);
  }
  const shouts={
    poro:'ほら、ここ！　袖に歯形をつけた子が走るよ！',
    fugaku:'おーい！　今日は私が振る番だ。そっちからも見えるかい？',
    goka:'聞こえるかい、ゴウカ！　ほら、黒い砂の音だよ！',
    raiou:'水門は閉めてきた。さあ、雷を見せてくれ！',
    souten:'……ピィーーッ！　今、あの子が翼を傾けたろ？',
    yomi:'舟の上からも見えるかーい！　大漁旗を借りてきたよ！',
    phenix:'今日はこの目で、最後のひと伸びを見届けるよ！',
    glaze:'こらこら、ひとりずつ肩車だよ。みんな、見えるかい？'
  };
  function audience(host,s,archive=false){
    const list=A.guests(s);
    if(!list.length)return false;
    const wrap=mk(archive?'details':'section','am-stand');
    if(archive)wrap.append(mk('summary','','あの日、招待状を掲げてくれた人たち　'+list.length+'組'));
    const photo=mk('div','am-crowd'),shot=image('images/story/late/mail_stand.webp','');
    shot.alt='朝の神域。客席に、赤い兎印の紙飛行機が上がった。';
    const line=mk('div','am-voice'),row=mk('div','am-seats');
    const tickets=[];
    function show(selected){
      const {id,code}=selected;
      line.replaceChildren(mk('small','',A.sites[id].person+'　／　'+commentaryName(id)+'の応援席'),mk('b','',shouts[id]));
      if(archive)button(line,'am-again','この便を再生　▷',()=>start(id,()=>{},code));
      tickets.forEach((b,i)=>b.setAttribute('aria-pressed',String(list[i]===selected)));
    }
    for(const item of list){
      const site=A.sites[item.id];
      const b=button(row,'am-seat','',()=>{show(item);sound('unfold')});
      b.dataset.letter=item.id;b.setAttribute('aria-label',site.person);
      b.append(image(site.art||KONRON_SPOTS[site.spot].photo,''));
      if(item.pair)b.append(mk('span','','★'));
      tickets.push(b);
    }
    photo.append(shot,line);wrap.append(photo,row);
    show(list.find(k=>k.id===s.star)||list.find(k=>k.pair)||list[0]);
    host.append(wrap);
    return true;
  }
  root.IslandMailUI={active,travel,board,entry,route,place,start,audience};
})(window);
