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
    const mailAction=A.read(state.player,id)||locked(state.player)?'紙飛行機を構える':'招待状を構える';
    if(!kmGotoSpot(spot,{mail:id,mailAction,deferGift:true}))return;
    root.ShinganJournalUI?.focusScout?.(state.player,id);
    close?.();
  }
  function route(host,id,close){
    if(!active()||!launchable(id))return;
    const s=A.sites[id];
    const hit=A.read(state.player,id);
    const text=locked(state.player)||hit?.pair?'で紙飛行機を飛ばす':hit?'で竜と並走に挑戦':'に招待状を届ける';
    const b=button(host,'am-route',s.name+text+'　›',()=>travel(id,close));
    b.dataset.mail=id;return b;
  }
  function offer(host,id){
    if(!active()||locked(state.player)||!launchable(id)||A.read(state.player,id))return;
    const b=button(host,'am-offer','',()=>travel(id));
    b.dataset.mail=id;
    const sheet=mk('canvas');sheet.width=104;sheet.height=82;sheet.setAttribute('aria-hidden','true');
    V.plane(sheet.getContext('2d'),51,41,-.42,1,.91);
    b.append(sheet,mk('span','',A.sites[id].person+'を招待する'),mk('span','','›'));
  }
  function meetButton(host,p,id,close,cls='am-main'){
    if(locked(p)||id==='poro'||!stalkReportTarget(id))return;
    const join=button(host,cls,commentaryName(id)+'に会う',()=>{
      if(state.player!==p||!stalkReportTarget(id))return;
      // 島の現地でスカウトを始めた時は、取材の地図と島の地図を取り違えない。
      // 招待状の一覧からは別の竜も選べるので、相手の所在地でなく実際の出発点を覚える。
      const from=state.ui.screen==='konron_map'&&typeof _kmSpot==='string'&&
        typeof kmTourHere==='function'&&kmTourHere()===_kmSpot?_kmSpot:null;
      const local=from&&KONRON_SPOTS[from],mail=local&&ids.find(key=>A.sites[key].spot===from);
      const restore=local?()=>state.player===p&&kmGotoSpot(from,{quiet:true,deferGift:true,mail}):null;
      close?.();
      const leave=()=>{
        if(state.player!==p)return;
        root.ShinganJournalUI?.focusScout?.(p,id);
        if(shinganScouted(id)&&root.ScoutField?.bookReturn)return root.ScoutField.bookReturn(p,id,restore)();
        if(restore?.())return;
        renderShinganRace();
      };
      if(local)leave.place=local.name;
      stalkReportDepart(id,leave,true);
    });
    join.dataset.meet=id;
    return join;
  }
  function mapButton(host,p,id,close){
    if(locked(p)||p.shingan?.festival?.story?.reportStep!=='coast')return;
    return button(host,'am-main','取材地図へ',()=>{
      if(state.player!==p)return;
      close();
      root.ShinganJournalUI?.focusScout?.(p,id);
      renderShinganRace();
    });
  }
  function reply(p,award,boardDlg){
    const {id,code,pair}=award,site=A.sites[id];
    const m=A.postcard(id,code);
    if(state.player!==p||!m)return;
    const story=p.shingan?.festival?.story;
    const invited=!locked(p)||A.guests(story).some(item=>item.id===id);
    const dlg=modal(site.person+(invited?'からの返事':'との一枚'),'am-letter');
    const card=mk('article','am-postcard'),still=mk('canvas');
    still.setAttribute('role','img');
    still.setAttribute('aria-label',site.name+'で飛ばした紙飛行機と'+commentaryName(id));
    const photo=mk('div','am-print');
    photo.append(still,mk('span','',pair?'★ '+commentaryName(id)+'と並走':site.title));
    card.append(photo,mk('p','',invited?site.answer:site.hint),mk('small','',site.name+'　／　'+site.person));
    const foot=mk('section','am-foot');
    const close=()=>{dlg.close();boardDlg.close()};
    button(foot,'am-review','飛行を再生',()=>start(id,()=>{},code));
    if(launchable(id))button(foot,'am-retry',pair?'また飛ばす':'★ 並走に挑戦',()=>travel(id,close));
    if(!meetButton(foot,p,id,close))mapButton(foot,p,id,close);
    dlg.append(card,foot);
    document.body.append(dlg);dlg.showModal();sound('unfold');
    const view=V.create(still,id),startAt=performance.now();
    // 竜の翼と背景の読み込みを待つ間だけ描画し直す。開き直してもゲーム内の時刻は進めない。
    let playing=0,stage=0;
    const show=()=>{
      if(!dlg.open)return;
      const complete=view.bg.complete&&(view.rig?.ok||!view.rig&&view.portrait.complete);
      const ready=complete?3:view.bg.complete&&view.portrait.complete?2:1;
      if(ready!==stage){view.paint(m,1.6);stage=ready}
      if(!complete&&performance.now()-startAt<3500)playing=requestAnimationFrame(show);
    };
    dlg.addEventListener('close',()=>cancelAnimationFrame(playing),{once:true});
    show();
  }
  function board(){
    if(!active()||document.querySelector('.am-book[open]'))return;
    const p=state.player,done=A.collection(p),count=done.length;
    const dlg=modal(locked(p)?'紙飛行機で島めぐり':'神兎大レースの招待状','am-map');
    const intro=mk('section','am-summary');
    const all=count===ids.length;
    const message=locked(p)?'飛んだ日の写真を見たり、また飛ばしに行けます。':
      all?'八人から返事が届いた！　写真を開いてみよう。':
      count?'赤い旗まで飛ばすと客席に来てくれる。届いた所には返事が！':'赤い旗まで届けよう。受け取った人が、客席に来てくれる。';
    if(all)intro.classList.add('am-complete');
    intro.append(mk('b','',count+' / 8'),mk('span','',message));
    const grid=mk('section','am-grid');
    dlg.append(intro,grid);
    for(const id of ids){
      const site=A.sites[id],open=launchable(id),award=done.find(d=>d.id===id);
      const b=button(grid,'am-site','',()=>award?reply(p,award,dlg):travel(id,()=>dlg.close()));
      b.disabled=!open&&!award;b.dataset.mail=id;
      const caption=mk('span');
      caption.append(mk('small','',open?site.person:'島めぐりで解放'),mk('b','',site.name));
      b.append(mk('i','am-name',commentaryName(id)));
      b.append(image(site.art||KONRON_SPOTS[site.spot].photo,'am-place'),image('images/dragons/'+id+'.png','am-guest'),caption);
      if(award){
        b.append(mk('strong','am-seal',award.pair?'★ 並走':'✓ 到着'));
        b.setAttribute('aria-label',site.person+'の'+(locked(p)?'写真':'返事')+'を開く　'+commentaryName(id)+(award.pair?'と並走':''));
      }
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
    const cta=button(wrap,'am-invite','',null);
    const title=mk('span'),who=mk('small'),line=mk('b'),flag=mk('strong');
    title.append(who,line);
    cta.dataset.mail=id;
    cta.append(image('images/dragons/'+id+'.png','am-local-dragon'),title,flag);
    const render=()=>{
      const hit=A.read(p,id);
      who.textContent=site.person+'　／　'+(hit?.pair?'★ '+commentaryName(id)+'と並走':site.title);
      line.textContent=hit&&!hit.pair?'紙飛行機で並走に挑戦':hit?'もう一度飛ばす':locked(p)?'紙飛行機で遊ぶ':'紙飛行機の招待状';
      cta.dataset.sent=hit?"yes":"no";
      flag.textContent=hit?'✓　›':'飛ばす ›';
    };
    render();
    if(!locked(p)&&!host.querySelector('.sa-homeward')){
      button(wrap,'am-home','‹ 第５話の地図',()=>renderShinganRace());
    }
    const invites=button(wrap,'am-all','',board);
    const near=meetButton(wrap,p,id,null,'am-near');
    if(!near&&shinganScouted(id)&&root.ScoutField){
      const shot=root.ScoutField.album(p)[id];
      const place=()=>state.player===p&&kmGotoSpot(spot,{quiet:true,deferGift:true,mail:id});
      const peek=button(wrap,'am-portrait',shot||id==='poro'?'写真帳':'写真を撮る',()=>{
        if(state.player!==p)return;
        if(!shot&&id!=='poro')return root.ScoutField.revisit(id,root.ScoutField.bookReturn(p,id,place));
        root.ScoutField.open(p,id,true,place);
      });
      peek.setAttribute('aria-label',commentaryName(id)+(shot||id==='poro'?'の写真帳を開く':'を撮りに行く'));
    }
    const fill=()=>{
      const count=A.collection(p).length;
      invites.textContent=(count===ids.length?(locked(p)?'写真':'みんなの返事'):'島の配達先')+'　'+count+'/8 ›';
      if(near)near.hidden=!!shinganScouted(id);
    };
    fill();
    cta.onclick=()=>start(id,()=>{render();fill()});
    host.append(wrap);
  }
  function start(id,refresh=()=>{},code=null){
    if(!active()||!ids.includes(id)||document.querySelector('.am-game[open]'))return;
    const p=state.player,site=A.sites[id],after=locked(p),replay=!!code;
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dlg=modal(site.name+'　／　'+commentaryName(id),'am-game');
    const screen=mk('div','am-screen'),canvas=mk('canvas','am-view');
    canvas.tabIndex=0;canvas.setAttribute('aria-label',replay?'招待状が'+site.person+'に届いた日の再生':'赤い旗へ飛ばす。矢印で狙い、空白キーで放す。飛行中は上下キーで一度あおぐ。');
    const view=V.create(canvas,id);
    const caption=mk('div','am-live'),instructions=mk('div','am-help'),footer=mk('section','am-foot');
    caption.role='status';
    const meter=mk('div','am-pace'),guest=commentaryName(id);
    meter.hidden=true;meter.setAttribute("aria-hidden","true");
    screen.append(canvas,meter);dlg.append(screen,caption,instructions,footer);
    // 一通目の目的は配達。返事を読んでから、同じ風で竜を追いかけられる。
    let chase=!replay&&!!A.read(p,id);
    const progress=s=>Math.min(100,Math.floor(100*s.longest/A.pairTicks));
    function track(s){
      if(replay||!s.longest&&!chase)return;
      const mark=progress(s);
      if(meter.hidden||meter.dataset.step!==String(mark)){
        meter.hidden=false;meter.dataset.step=mark;
        meter.classList.toggle('gold',!!s.pair);
        meter.textContent=s.pair?'★ 並走！':'並走 '+mark+'%';
      }
    }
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
      meter.hidden=true;
      say(chase?guest+'と半秒並んで、赤い旗へ！':after?'赤い旗へ、ひと飛び！':site.person+'へ。赤い旗を狙おう！',site.hint);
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
      if(replay)say('あの日の航跡',site.person+'に届けた、'+commentaryName(id)+'の招待状。');
      else say('飛行中に、一度だけ風を送れる',commentaryName(id)+'と半秒並ぶと、金の紙飛行機に。');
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
        const [miss,how]=A.miss(site,s);
        say(miss,s.pair?'並べたよ！　'+how:how);
        sound('tick');
        tap('軌道を残して、もう一度',retry,'am-main');
        return;
      }
      meter.hidden=true;
      if(!replay&&!save(p,id,s)){
        say('まだ記録できていません',conflict?'ほかの保存を読み直してください。':'保存先を確認し、もう一度保存できます。');
        if(!conflict)tap('もう一度保存',()=>arrive(s),'am-main');
        return;
      }
      if(!replay)refresh();
      sound(s.pair?'bigwin':'coin');
      const sent=!replay&&!after?A.collection(p).length:0;
      const status=sent===ids.length?'八人に届いた！':sent?'届いた！　'+sent+' / 8':'届いた！';
      const answer=site.person+'「'+(after&&!replay?'また来てくれたんだね！':site.answer)+'」';
      const hint=s.longest?'いちばん長く並んだのは '+(s.longest/Hz).toFixed(2)+'秒。'+(s.puff?'次はあおぐ瞬間を変えてみよう。':'上下の風で高さを合わせよう。'):'まだ少し遠いね。'+guest+'のすぐそばを飛ぶと、金の輪が伸びるよ。';
      if(chase&&!s.pair)say('旗に届いた！　並走 '+progress(s)+'%',hint);
      else say((s.pair?'★ '+guest+'と並走！　':'')+status,answer);
      if(!replay)chase=true;
      tap(replay?'再生する':s.pair?'もう一度飛ばす':'★ 並走に挑戦',retry);
      if(!replay){
        const close=()=>dlg.close();
        const onward=meetButton(footer,p,id,close)||mapButton(footer,p,id,close);
        tap(sent===ids.length?'返事を見る':'ほかの島民へ',()=>{close();board()},onward?'':'am-main');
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
          A.photograph(site,m);
          if(!paired&&s.pair){sound('journalPhoto');say('★ '+guest+'と並んだ！',replay?'あの日の航跡':'あとは赤い旗へ！')}
          debt--;
        }
        track(s);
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
    line.setAttribute('aria-live','polite');
    function show(selected){
      const {id,code}=selected;
      line.replaceChildren(mk('small','',A.sites[id].person+'　／　'+commentaryName(id)+'の応援席'),mk('b','',shouts[id]));
      if(active()){
        const again=button(line,'am-again',archive?'この便を再生　▷':selected.pair?'★ 並んで飛んだ日　▷':'招待状が届いた日　▷',()=>start(id,()=>{},code));
        again.setAttribute('aria-label',A.sites[id].person+'への招待状を再生');
      }
      tickets.forEach((b,i)=>b.setAttribute('aria-pressed',String(list[i]===selected)));
    }
    for(const item of list){
      const site=A.sites[item.id];
      const b=button(row,'am-seat','',()=>{show(item);sound('unfold')});
      b.dataset.letter=item.id;b.setAttribute('aria-label',site.person+'　'+commentaryName(item.id)+'の応援席'+(item.pair?'　並走':''));
      b.append(image(site.art||KONRON_SPOTS[site.spot].photo,'am-place'),image('images/dragons/'+item.id+'.png','am-cheered'));
      if(item.pair)b.append(mk('span','','★'));
      tickets.push(b);
    }
    photo.append(shot,line);wrap.append(photo,row);
    show(list.find(k=>k.id===s.star)||list.find(k=>k.pair)||list[0]);
    host.append(wrap);
    return true;
  }
  root.IslandMailUI={active,travel,offer,board,entry,route,place,start,audience};
})(window);
