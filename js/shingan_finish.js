// 審判席からの一枚。中継の決勝線と同じ時刻を再生する。走者は保存済みの一着全員。
// 巻き戻し、手帖の開閉、写真の保存は表示だけ。投票・精算・セーブとは接続しない。
(function(root){
  'use strict';
  const art='images/story/late/shinto_finish.webp';
  const bell='images/story/late/shinto_bell.webp';
  function prepare(){new Image().src=art;}
  function morning(){new Image().src=bell;}
  // 生中継の読込時間だけ大鈴の下からコースを見る。再放送・取材には出さない。
  function gate(dlg){
    const curtain=document.createElement('div');
    curtain.className='sw-bell';
    curtain.innerHTML='<img alt="白兎の鈴の下、朝日を浴びる満員の観客席"><div><small>崑崙島　 白兎神域</small><strong>神兎大レース</strong><span>聖龍レース <b>開催</b></span></div><i>発走準備中</i>';
    const pic=curtain.querySelector('img');
    pic.onerror=()=>curtain.remove();pic.src=bell;
    const status=curtain.querySelector('i');
    const skip=document.createElement('button');
    skip.type='button';skip.hidden=true;skip.textContent='横からの中継で始める';
    skip.onclick=()=>dlg.querySelector('.rc-camera-loading button')?.click();
    status.append(skip);
    // 発走の連打で、まだ描けていないコースを露出させない。
    // 読込自体が停止した場合も、元の中継操作へ戻れるようにする。
    const release=setTimeout(()=>curtain.remove(),20000);
    dlg.append(curtain);
    root.Sfx?.play('shintoBell');
    const open=()=>{
      clearTimeout(release);
      if(!curtain.isConnected)return;
      if(matchMedia('(prefers-reduced-motion:reduce)').matches)return curtain.remove();
      curtain.classList.add('sw-start');
      setTimeout(()=>curtain.remove(),560);
    };
    open.progress=(ready,total,slow)=>{
      if(!curtain.isConnected)return;
      const text=ready===total?'追走カメラを準備中…':ready?'出走準備　'+ready+' / '+total+'頭':'会場を準備中…';
      if(status.firstChild.nodeValue!==text)status.firstChild.nodeValue=text;
      if(slow&&skip.hidden)skip.hidden=false;
    };
    return open;
  }
  const width=1254,wire=978;
  // 素材ごとの透明な余白と、羽ばたきで変わる描画の原点を測る。
  // 検出に使うのは決勝写真でのポーズだけ。光彩や砂煙を含めない。
  function setAnchor(actor,scale,pose){
    const version=_rcRigV2Ok(actor.id);
    if(version===actor.rig)return;
    const layer=document.createElement('canvas');layer.width=184;layer.height=368;
    const temp=layer.getContext('2d',{willReadFrequently:true});
    rcDrawDragon(temp,{id:actor.id,x:116,y:315,scale,gait:pose,color:actor.color});
    const data=temp.getImageData(0,0,184,368).data;
    let nose=0,noseY=315;
    for(let j=3;j<data.length;j+=4)if(data[j]>=160&&(j>>2)%184>nose){
      nose=(j>>2)%184;noseY=Math.floor((j>>2)/184);
    }
    actor.noseY=noseY-315;
    actor.offset=nose?116-nose:-4;
    actor.rig=version;
  }
  function spray(c,x,y,r,i,ms){
    c.save();c.translate(x-r*1.3,y-10);
    const glow=c.createRadialGradient(-12,-16,1,-12,-16,r);
    glow.addColorStop(0,'#ffc48570');glow.addColorStop(1,'#ffcd9900');
    c.save();c.scale(1.7,.22);c.fillStyle=glow;c.fillRect(-r-12,-r-16,2*r,2*r);c.restore();
    for(let j=0;j<54;j++){
      const t=((j*.6180339+i*.205-ms*.002)%1+1)%1;
      const dx=t*435,dy=t*(1-t)*(Math.sin(j*432.3)*140-103);
      c.globalAlpha=(1-t)*.82;
      c.fillStyle=j%4?'#ffe5b7':'#eda995';
      c.beginPath();c.ellipse(-dx,dy,4+t*11,1.7-(j%2)*.7,dy*.00095,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  function portrait(host,run,winners,onWire){
    const view=document.createElement('figure');
    view.className='sw-frame';
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=width;
    canvas.role='img';
    const names=winners.map(d=>commentaryName(d.id)).join('、');
    canvas.setAttribute('aria-label',onWire?'決勝線の写真判定':names+'の写真判定');
    const field=new Image();field.alt='';field.src=art;
    const range=document.createElement('input');
    range.type='range';range.min='0';range.max='400';range.value=onWire?'245':'400';
    range.setAttribute('aria-label','決勝線までの0.4秒を前後に送る');
    const label=document.createElement('output');
    const caption=document.createElement('figcaption');
    caption.append(label,range);
    view.append(canvas,caption);host.append(view);
    const c=canvas.getContext('2d');
    const t=root.ShinganCinema.festival(run).timeline;
    const duration=run.rows.at(-1).time,at=t.crossings[0].tau;
    // 決勝カメラと同じ奥から手前のレーン順。判定・予想の並びとは切り離す。
    const strip=winners.slice();
    if(typeof tlHash==='function')strip.sort((a,b)=>tlHash(a.id)-tlHash(b.id));
    const marks=document.createElement('div');
    marks.className='sw-register';marks.hidden=true;
    marks.style.left=100*wire/width+'%';
    marks.setAttribute('aria-hidden','true');
    if(onWire){
      strip.forEach((d,i)=>{
        const mark=document.createElement('b');

        mark.style.animationDelay=(.18+i*.18)+'s';
        mark.textContent=commentaryName(d.id);
        marks.append(mark);
      });
      view.append(marks);
    }
    const actors=strip.map((d,i)=>{
      const id=d.id;
      _rcDragonRigV2(id);
      const pic=_rcDragonSprite(id);
      const color=DRAGONS.find(r=>r.id===id)?.color||'#b97654';
      return {id,pic,color,i,rig:null};
    });
    let last=-1,ready=false;
    function draw(){
      if(!view.isConnected)return;
      const ms=400-Number(range.value),u=at-ms/(1000*duration);
      label.textContent=ms?(ms/1000).toFixed(3)+' 秒前':'決勝線';
      range.setAttribute('aria-valuetext',label.textContent);
      if(!field.naturalWidth||!actors.every(a=>rcHasDragonSprite(a.id)))return;
      view.hidden=false;
      c.drawImage(field,0,0);
      const count=winners.length;
      for(const actor of actors){
        const {id,i,color}=actor;
        const step=583/count,depth=i/(count-1||1);
        const x=wire-(1-t.progressAt(id,u))*t.distanceMeters*49;
        const y=490+(i+1)*step;
        const scale=Math.min((step+60)/((RC_SIZE_MUL[id]||1)*46),315/rcDragonSpriteHalfW(id,1))*(.93+depth*.07);
        const half=rcDragonSpriteHalfW(id,scale);
        c.save();
        c.translate(x-half-25,y+15);c.scale(half*1.14,33);
        const g=c.createRadialGradient(0,0,.03,0,0,1);
        g.addColorStop(0,'#160d21bd');g.addColorStop(1,'#160b1500');
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
        const pose=(i+.12)*2.21;
        setAnchor(actor,scale,pose);
        if(!ms&&marks.children[i])marks.children[i].style.top=100*(y+(actor.noseY||0))/width+'%';
        spray(c,x,y,half,i,ms);
        rcDrawDragon(c,{id,x:x+actor.offset,y,scale,gait:pose-ms*.012,color,liveRunner:true});
      }
      if(ms<80){
        c.save();c.globalCompositeOperation='lighter';c.globalAlpha=(80-ms)/80;
        const line=c.createLinearGradient(wire-32,0,wire+32,0);
        line.addColorStop(0,'#ffae4300');line.addColorStop(.5,'#ffe7b568');line.addColorStop(1,'#ffc15300');
        c.fillStyle=line;c.fillRect(wire-32,535,64,555);c.restore();
      }
      if(!ready){
        view.classList.add('sw-ready');
        ready=true;
      }
      marks.hidden=!!ms;
      if(!ms&&onWire){
        canvas.setAttribute('aria-label',names+'の写真判定');
        onWire();onWire=null;
      }
      if(last>0&&!ms)root.Sfx?.play('journalPhoto');
      last=ms;
    }
    let request;
    function refresh(){
      if(!request)request=requestAnimationFrame(()=>{request=0;draw();});
    }
    range.oninput=refresh;
    let hand;
    canvas.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      hand={id:e.pointerId,x:e.clientX,at:Number(range.value)};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(e.pointerId!==hand?.id)return;
      range.value=String(Math.round(hand.at+(e.clientX-hand.x)*800/canvas.clientWidth));refresh();
    };
    canvas.onlostpointercapture=canvas.onpointercancel=()=>{hand=null;};
    // 画像が順不同で届いた場合も、一頭も欠けていない写真だけを表示する。
    for(const im of [field,...actors.map(a=>a.pic?.img)]){
      if(im&&!im.complete)im.addEventListener('load',refresh,{once:true});
    }
    field.onerror=()=>{view.hidden=true;};
    let checks=0;
    function settle(){
      if(!view.isConnected)return;
      draw();
      if(checks++<55&&(!ready||actors.some(a=>!_rcRigV2Ok(a.id))))setTimeout(settle,120);
      else if(!ready)view.hidden=true;
    }
    settle();
    return {canvas,view,range,draw,get ready(){return ready;}};
  }
  // 島の誰と練習したかを確定記録の区間時計と重ねる。途中は通過順、最後だけは公式着順。
  function courseCamera(run,s,focus,next,keep){
    const C=root.ShinganCinema,movie=C.onCourse(run,s);
    movie.race.shintoSouvenir=true;
    const views=C.courseViews(movie,focus);
    return C.show(movie,{focus,journal:true,title:'聖龍レース　記念撮影',next,views,keep,souvenir:!!views.length});
  }
  function scorecard(host,run,s,snap,keep){
    const n=id=>commentaryName(id),J=root.ShinganJournal;
    function add(parent,tag,cls,text){
      const part=document.createElement(tag);
      part.className=cls||'';
      if(text)part.textContent=text;
      parent.append(part);
      return part;
    }
    // 旗を振った人だけに残る、客席の声入りの短い録画。古い誌面や不正な時刻は飛ばす。
    if(Array.isArray(s.standWaves)&&s.standWaves.length){
      const C=root.ShinganCinema,movie=C.onCourse(run,s),t=movie.timeline;
      const end=t.crossings[0].tau,strip=document.createElement('section');
      strip.className='ss-film';
      add(strip,'b','','旗を振った瞬間　／　客席からの返事');
      const panels=add(strip,'div','ss-replies');
      const seen=new Set();
      for(const mark of s.standWaves.slice(0,5).sort((a,b)=>a?.at-b?.at)){
        const {at,id,section}=mark||{};
        if(!Number.isFinite(at)||at<0||at>=end||!Object.hasOwn(t.byId,id)||section!==t.phaseIndexAt(at)||seen.has(section))continue;
        seen.add(section);
        const b=add(panels,'button','');b.type='button';b.dataset.id=id;
        const icon=add(b,'img');icon.src='images/dragons/'+id+'.png';icon.alt='';
        const face=C.answeringFace(mark);
        if(face){
          const guest=add(b,'img','ss-reply-person');
          guest.src='images/cast/stand/mob_'+face+'.webp';guest.alt='';
        }
        const title=['ゲート','海岸','登り','降り','直線'][section];
        add(b,'small','','▶ '+title);
        const speaker=mark.seat?root.ShinganStands.voice(id):['赤い帽子','桟橋の客','旗の人','谷の客','町の人'][section];
        b.title=speaker+'　／　'+n(id);
        b.setAttribute('aria-label',title+'で'+n(id)+'に旗を振った瞬間を見る。'+speaker+'からの返事');
        b.onclick=()=>C.show(movie,{focus:id,from:Math.max(.00001,at-1.85/t.durationSecHint),
          to:Math.min(1,at+3.2/t.durationSecHint),waveAt:Math.max(.00002,at),answer:C.answerAt(section,mark.seat&&id),
          title:speaker+'　／　'+title,next:snap?'判定写真へ':'紀行へ戻る'});
      }
      if(seen.size)host.append(strip);
    }
    let shoot;
    // 写真の封を解いた後だけ。プレイヤーの印と実測の時計から、その人の映像を切り出す。
    if(snap&&s.focus?.id&&Array.isArray(s.lessons)&&['pier','flag','stall'].includes(s.town)){
      const id=s.focus.id,C=root.ShinganCinema;
      const before=J.rehearse(s.town,id,[],!!s.club).run;
      const change=J.improvement(before,run,id);
      const personal=root.ShinganEndnotes?.impact(s,run)?.before||before;
      const reactions=J.reactions(personal,run,id);
      const pivot=reactions.find(q=>q.other&&run.rows.slice(0,3).some(d=>d.id===q.id))||reactions.find(q=>q.other);
      const reel=add(host,'section','sw-reel');
      const k=Number.isInteger(s.watch)&&s.watch>=0&&s.watch<=4?s.watch:change.best;
      const movie=C.onCourse(run,s);
      function clip(who,title,line,play){
        const b=add(reel,'button','');b.type='button';b.dataset.id=who;
        const img=add(b,'img');img.alt='';img.src='images/dragons/'+who+'.png';
        const part=add(b,'span');add(part,'b','',title);add(part,'small','',line);add(b,'i','','▶');
        b.onclick=play;
      }
      const gain=change.gain[k];
      const j=SHINGAN_ROSTER.findIndex(d=>d.id===id);
      const total=before.splits[k][j]-run.splits[k][j];
      const delta=Math.abs(gain)>=.005?'区間 '+Math.abs(gain).toFixed(2)+'秒'+(gain>0?'短縮':'遅い'):
        Math.abs(total)<.005?'区間は同タイム':'ここまで '+Math.abs(total).toFixed(2)+'秒'+(total>0?'短縮':'遅い');
      clip(id,'手帖に印をつけた'+SHINGAN_SEGS[k].name,n(id)+'　'+delta+'　練習前と見比べる',()=>C.comparison(before,run,id,k,true).play());
      if(pivot){
        const q=pivot;
        clip(q.id,SHINGAN_SEGS[q.k].name+'の'+n(q.id),q.line,()=>{const film=C.comparison(personal,run,q.id,q.k,true);film.fromLabel='もしも';return film.play();});
      }
      const spots=C.roadside(movie,{student:id,readersAtPost:s.readersAtPost},s.star);
      const fromSeat=spots.find(q=>q.reader)||spots.find(q=>q.id===s.star)||spots.find(q=>q.id===id)||spots[0];
      if(fromSeat){
        const m=fromSeat;
        shoot=()=>courseCamera(run,s,m.id,'判定写真へ',keep);
        clip(m.id,'自分で通した道　'+m.zone+'・'+(m.post+1)+'番',
          n(m.id)+'から八頭を撮影　／　門前町にも寄れるよ',shoot);
      }
    }
    const more=add(host,'details','sw-more');
    add(more,'summary','','八頭の時計と同着の決まり');
    more.ontoggle=()=>{
      if(!more.open||more.childElementCount>1)return;
      if(!snap)snap=portrait(more,run,run.rows.filter(d=>d.gap<=SHINGAN_TIE));
      const card=add(more,'section','sw-log');
      add(card,'p','','先頭から'+SHINGAN_TIE.toFixed(2)+'秒以内は一着同着。島の決まりで、当たりは元返し。');
      const tabs=add(card,'div','sw-tabs'),list=add(card,'div','sw-times');
      const student=s.focus?.id;
      const partner=s.team&&J.invitation(s.town,student);
      const place={pier:'桟橋',flag:'旗の坂',stall:'朝市'}[s.town];
      const movie=root.ShinganCinema.onCourse(run,s);
      const t=movie.timeline;
      const selected=Array.isArray(s.lessons)&&student&&place;
      const norms=selected?J.rehearse(s.town,student,[],!!s.club).run:null;
      const notes=norms?J.reactions(norms,run,student):[];
      function show(k){
        const final=k===4;
        Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
        list.replaceChildren();
        const text=add(list,'p','sw-read');
        const cue=notes.find(item=>item.k===k);
        text.textContent=cue?n(cue.id)+'、'+cue.line:'名前を押すと、'+SHINGAN_SEGS[k].name+'からその子を追えます。';
        const parts=run.rows.map(r=>{
          const j=SHINGAN_ROSTER.findIndex(d=>d.id===r.id);
          const at=final?r.gap<=SHINGAN_TIE?1:r.pos:run.passLog[k][j];
          const prior=k?run.passLog[k-1][j]:0;
          const time=run.splits[k][j],split=time-(run.splits[k-1]?.[j]||0);
          return {id:r.id,at,prior,time,split};
        }).sort((a,b)=>a.at-b.at);
        for(const d of parts){
          const row=add(list,'button',d.at===1?'sw-first':'');
          row.type='button';
          const icon=add(row,'img');
          icon.alt='';icon.src='images/dragons/'+d.id+'.png';
          const name=add(row,'span');
          add(name,'b','',n(d.id));
          const who=selected&&d.id===student?'ミミ':d.id===partner?.id?place:null;
          if(norms&&who){
            const gain=J.improvement(norms,run,d.id).gain[k];
            add(name,'small','',who+'と練習');
            if(gain>.005)add(name,'small','',gain.toFixed(2)+'秒短縮');
          }
          add(row,'span','',(d.prior?d.prior+' → ':'')+d.at+(final?'着':'番'));
          const watch=add(row,'span');
          add(watch,'b','',d.time.toFixed(3));
          add(watch,'small','','区間 '+d.split.toFixed(2));
          add(row,'i','','▶');
          row.onclick=()=>root.ShinganCinema.show(movie,{from:k?t.byId[d.id].times[k-1]:0,focus:d.id,journal:true,title:n(d.id)+'　／　'+SHINGAN_SEGS[k].name,next:'時計に戻る'});
        }
      }
      for(const [i,seg] of root.ShinganPairs.segments.entries()){
        const b=add(tabs,'button','',seg.label);b.type='button';b.onclick=()=>show(i);
      }
      show(4);
      const download=add(more,'button','sw-save','決勝写真を保存');
      download.type='button';
      download.onclick=()=>{
        if(!snap.ready){download.textContent='現像中…　もう一度押してください';return;}
        download.textContent='決勝写真を保存';
        const old=snap.range.value;
        snap.range.value='400';snap.draw();
        const a=document.createElement('a');
        a.href=snap.canvas.toDataURL('image/png');
        a.download='ミミのドラゴンレース紀行_神兎大レース.png';
        snap.range.value=old;snap.draw();a.click();
      };
    };
    return shoot;
  }
  function mount(ui,run,leaders,n,after,sealedTips,opened=false){
    const {el,app,art}=ui;
    const box=el('section','fn-photo sw-wire');
    const title=el('header');
    const verdict=el('strong','','写真を右へ →');
    verdict.setAttribute('aria-live','polite');
    if(opened)box.classList.add('sw-reopened');
    const reveal=()=>{box.classList.add('sw-decided');verdict.textContent=leaders.length===3?'三頭同着':leaders.length+'頭同着'};
    title.append(el('small','','マクラの判定カメラ'),verdict);
    box.append(title);app.append(box);
    const snap=portrait(box,run,leaders,reveal);
    const sheet=el('div','sw-sheet'),page=el('button','sw-paper');
    page.type='button';page.setAttribute('aria-label','ミミの予想を開く');
    const lineup=el('span','sj-lineup');
    lineup.append(el('small','','ミミの手帖　／　一着'));
    const flap=el('span','sw-flap'),face=el('span','','ミミの予想'),back=el('span');
    face.append(el('i','','↑ 開く'));
    flap.append(face,back);page.append(lineup,flap);
    sheet.append(page);box.append(sheet);
    function unfold(){
      if(page.disabled||!page.isConnected)return;
      page.disabled=true;
      snap.range.disabled=false;box.classList.remove('sw-sending');
      snap.range.value='400';snap.draw();reveal();
      // 号外を渡した時に封じた手帖を開く。記録のない旧版は従来どおり復元。
      const picks=Array.isArray(sealedTips)&&sealedTips.length===leaders.length&&leaders.every(d=>sealedTips.includes(d.id))?
        sealedTips.map(id=>({id})):leaders;
      for(const d of picks){
        const slot=el('span');slot.append(art(d.id),el('b','',n(d.id)));lineup.append(slot);
      }
      page.setAttribute('aria-label','ミミの一着予想　'+picks.map(d=>n(d.id)).join('、'));
      if(!opened)root.Sfx?.play('unfold');
      after(snap);
    }
    if(opened){unfold();return}
    // 手帖から先に開いても、判定の三つの印を見てから、下の予想に目が移る。
    // 自分で一度決勝線まで送った人は、その手つきのまま開ける。
    root.ShinganFinale.liftFold(page,()=>{
      if(page.disabled||box.classList.contains('sw-sending'))return;
      if(box.classList.contains('sw-decided')||!snap.ready||matchMedia('(prefers-reduced-motion:reduce)').matches)return unfold();
      const from=Number(snap.range.value),start=performance.now();
      snap.range.disabled=true;
      box.classList.add('sw-sending');
      verdict.textContent='判定中…';
      const send=t=>{
        if(!box.isConnected)return;
        const progress=Math.min(1,(t-start)/460);
        snap.range.value=Math.round(from+(400-from)*progress);
        snap.draw();
        if(progress<1)requestAnimationFrame(send);
        else setTimeout(unfold,1040);
      };
      requestAnimationFrame(send);
    });
  }
  root.ShinganFinish={courseCamera,mount,prepare,scorecard,morning,gate};
})(window);
