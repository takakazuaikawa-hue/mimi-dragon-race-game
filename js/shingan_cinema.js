// 第五話の中継室。通常の中継プレイヤーを観戦専用で開く。
// 通常戦の current、券、所持金には一切触れない。途中で切っても同じ記録を開く。
(function(root){
  'use strict';
  const name=id=>commentaryName(id);
  const dragon=id=>DRAGONS.find(d=>d.id===id);
  // ロッソの一走は通常エンジンの収録。決着・区間の数値を演出の都合で動かさない。
  const firstTape={"id":"race_caldera_4","rows":[["rosso",70.30000000000001,66.05,74.95,70.7,68.60000000000001,64.35739966577465,60,50,-6,58.668047765655714,0],["taiga",72.88,73.14999999999999,72.3,73.8,71.95,58.82378472052795,48,50,-6,58.18940266094627,0],["murasame",71.84,71.80000000000001,74.05,72.7,70.5,66.96288126697321,60,50,-6,57.78972070328329,0],["gando",68.3,69.05,65.75,69.7,66.3,68.55053696771884,48,50,-6,57.69140624301216,0],["yumeji",72.72,69.95,73.35,72.8,71.5,59.65131142586586,58,50,-6,57.12070933034518,0],["rubel",74.12,75.6,67.15,76.1,76.8,52.72453123825331,42,50,-14,52.64191652409848,1],["kazemaru",72.38,73.8,69.4,73.7,74.5,56.870640011540836,42,50,-14,52.38370063016254,1],["poro",66.19999999999999,61.1,68.80000000000001,68,63,64.44267841982723,48,50,-14,49.691199129504525,1]]};
  function capture(race){
    return filmOf(race,runRace(race));
  }
  function filmOf(race,r){
    return {id:race.id,rows:r.entries.map(e=>[
      e.dragon.id,e.basePower,e.coursePower.early,e.coursePower.mid,e.coursePower.late,
      e.weatherPower,e.formPower,e.pacePower,e.positionPower,e.staminaAdjustment,e.finalPower,+e.collapse
    ])};
  }
  // 読みの手帖に綴じた戦だけ。新たに走らせず、確定済みの八頭と区間値を残す。
  // 古いセーブには映像がない。そのときは元からの手記だけを読む。
  function agrees(tape,note){
    if(!tape||!note||tape.id!==note.raceId||!RACES.some(r=>r.id===tape.id)||
        !Array.isArray(tape.rows)||tape.rows.length!==8||!Array.isArray(note.selections)||!note.selections.length)return false;
    const rows=tape.rows;
    if(!rows.every(row=>Array.isArray(row)&&row.length===12&&dragon(row[0])&&
        row.slice(1,11).every(x=>Number.isFinite(x)&&Math.abs(x)<10000)&&(row[11]===0||row[11]===1)))return false;
    return new Set(rows.map(r=>r[0])).size===8&&
      rows.every((r,i)=>i===0||rows[i-1][10]>=r[10])&&
      note.selections.every(d=>rows[d.rank-1]?.[0]===d.dragonId);
  }
  function filmFor(p,note){
    const film=p.readingFilms?.[note.id];
    return agrees(film,note)?film:null;
  }
  function keepFilms(p,note,current){
    const films={};
    for(const n of (p.readingNotes||[]).slice(-6)){
      const old=filmFor(p,n);
      if(old)films[n.id]=old;
    }
    if(note&&current?.settled&&current.raceResult?.entries?.length===8&&note.completedRace===p.completedRaces&&
        current.race?.id===note.raceId&&p.readingNotes.some(n=>n.id===note.id)){
      try{
        const tape=filmOf(current.race,current.raceResult);
        if(agrees(tape,note))films[note.id]=tape;
      }catch(_){ /* 未対応の古い記録でも手帖は保存する。 */ }
    }
    if(Object.keys(films).length)p.readingFilms=films;
    else delete p.readingFilms;
  }
  function ordinary(tape){
    const race=RACES.find(d=>d.id===tape.id);
    if(!race||tape.rows.length!==8||new Set(tape.rows.map(r=>r[0])).size!==8)throw Error('出走表を確認してください。');
    const entries=tape.rows.map(([id,basePower,early,mid,late,weatherPower,formPower,pacePower,positionPower,staminaAdjustment,finalPower,collapse],i)=>({
      dragon:dragon(id),rank:i+1,basePower,coursePower:{early,mid,late},weatherPower,formPower,pacePower,positionPower,staminaAdjustment,finalPower,collapse:!!collapse
    }));
    const raceResult={race,entries},oddsResult={oddsData:[]};
    const timeline=buildRaceTimeline(race,raceResult,oddsResult,null);
    return {race,raceResult,oddsResult,timeline};
  }

  // 神兎の区間通過記録から、各区間の抜き合いを補間。
  // 同着幅内は公式判定どおり同じ決勝線に表示。保存してある時計はそのまま。
  function festival(run,practice=false){
    const race={...RACES.find(x=>x.id==='race_lapan_shinto_grand'),shintoProgram:practice?'practice':'final',cup:practice?'神兎大レース　公開練習':'神兎大レース'};
    // 一度開通した図面を撮影の開始時に確定。取材の途中で設営中の下書きは使わない。
    const road=typeof state!=='undefined'&&root.ShintoWorks?.approved(state?.player?.shingan?.festival?.story);
    if(road){
      race.shintoRoad=road;root.ShintoRoute?.warm();
      if(practice)race.shintoReaders=root.ShintoNotice?.wishes(state.player.shingan.festival.story);
    }
    const total=SHINGAN_SEGS.reduce((a,s)=>a+s.len,0);
    const limit=run.rows.at(-1).time,win=run.rows[0].time,wire=win/limit;
    const marks=SHINGAN_SEGS.map((_,i)=>SHINGAN_SEGS.slice(0,i+1).reduce((a,s)=>a+s.len,0)/total);
    const dragons=run.rows.map(row=>{
      const id=row.id,j=SHINGAN_ROSTER.findIndex(x=>x.id===id),d=dragon(id);
      const times=run.splits.map(a=>a[j]/limit);
      const rank=row.gap<=SHINGAN_TIE?1:row.pos;
      if(rank===1)times[times.length-1]=wire;
      return {id,rank,dragon:d,style:d.style,color:dragonColor(d),finishTau:times.at(-1),times,events:[],stumbleU:0,collapse:false};
    });
    const byId=Object.fromEntries(dragons.map(d=>[d.id,d])),crossings=dragons.map(d=>({id:d.id,tau:d.finishTau,place:d.rank}));
    // 通過順を止め絵にも反映する。先頭が各計測線に届く時刻から全員が線を
    // 越えるまでは同じ縮尺（秒→距離）で表示する。各自の通過時刻は固定。
    // 区間内は前の線からの二点を補間。過去の特殊な日程で区間が重なる時は
    // 中間点を省き、常に本人の時計を優先する。
    const phaseEndTaus=marks.map((_,i)=>Math.min(...dragons.map(d=>d.times[i])));
    const scales=marks.map((m,i)=>Math.min(...dragons.map(d=>
      (m-(marks[i-1]||0))/(d.times[i]-(d.times[i-1]||0)))));
    for(const d of dragons){
      const track=[];
      let time=0,position=0;
      const add=(end,x)=>{
        if(end<=time)return;
        track.push({time,end,position,velocity:(x-position)/(end-time)});
        position=x;time=end;
      };
      marks.forEach((m,i)=>{
        const stamp=phaseEndTaus[i];
        if(stamp>time&&d.times[i]>stamp)add(stamp,m-scales[i]*(d.times[i]-stamp));
        add(d.times[i],m);
      });
      d.track=track;
    }
    function sample(id,t,speed){
      const d=byId[id];
      if(!d)return 0;
      if(!speed&&t>=d.finishTau)return 1;
      const cut=d.track.find(k=>t<=k.end)||d.track.at(-1);
      return speed?cut.velocity:cut.position+cut.velocity*(Math.max(0,t)-cut.time);
    }
    // 追走カメラが姿勢と羽ばたきに使う個体別の進度。通常戦と同じく各自の走破時間で正規化。
    for(const d of dragons){
      d._cum=Float32Array.from({length:TL_GRID+1},(_,i)=>sample(d.id,i/TL_GRID*d.finishTau,false));
    }
    const leaders=dragons.filter(d=>d.rank===1).map(d=>d.id);
    const order=dragons.map(d=>d.id);
    const timeline={
      raceId:race.id,race,distanceMeters:total,grid:TL_GRID,dragons,byId,crossings,order,phaseEndTaus,
      leadPackSize:leaders.length,leadPackIds:leaders,wireGapMeters:(1-sample(order[1],wire))*total,
      photoFinish:leaders.length>1,closeFinish:true,durationSecHint:42/wire,
      progressAt:(id,t)=>sample(id,t,false),speedAt:(id,t)=>sample(id,t,true),
      leaderProgressAt:t=>Math.max(...order.map(id=>sample(id,t))),
      distanceRemainingAt(t){return Math.round(total*(1-this.leaderProgressAt(t)));},
      standingsAt(t){
        if(t>=wire)return order.slice().sort((a,b)=>sample(b,t)-sample(a,t));
        return SHINGAN_ROSTER.map(d=>d.id).sort((a,b)=>sample(b,t)-sample(a,t));
      },
      phaseIndexAt(t){const i=phaseEndTaus.findIndex(v=>t<=v);return i<0?4:i;}
    };
    return {race,timeline,raceResult:{race,entries:dragons},oddsResult:{oddsData:[]},run};
  }
  // 中継の順は取材した区間と手帖の印だけから決める。見ている時点より先の順位は参照しない。
  function cameraCue(t,u,opening,story){
    const i=t.phaseIndexAt(u),a=t.phaseEndTaus[i-1]||0;
    const k=(u-a)/(t.phaseEndTaus[i]-a||1);
    if(i===4&&k>.69)return {id:t.standingsAt(u)[0],part:'決勝線',wide:true};
    if(i===0&&k<.41)return {id:opening,part:'発走'};
    if(story.watch===i)return {id:story.student,part:'手帖の印'};
    const seat=story.roadside?.find(m=>Math.abs(m.at-u)*t.durationSecHint<1.65);
    if(seat)return {id:seat.id,part:seat.zone+'・'+(seat.post+1)+'番'};
    if(story.cameras?.[i])return {id:story.cameras[i],part:'紀行の続き'};
    if(story.lessons?.includes(i))return {id:story.student,part:'練習の成果'};
    return {id:opening,part:'竜舎の一頭'};
  }
  function watchLine(id,i){
    const who=name(id);
    return 'ここっ！　'+[who+'の出足を見て！','海風に乗る'+who+'！','登りに挑む'+who+'！','谷を駆け降りる'+who+'！',who+'、最後のひと伸び！'][i];
  }
  function desk(c,focus,story){
    const t=c.timeline,win=t.crossings[0].tau;
    const winners=t.crossings.filter(x=>x.place===1).map(d=>name(d.id));
    return (u,order)=>{
      if(u>=win)return {call:winners.join('、')+'！',color:winners.length>1?winners.length+'頭、同時に一着です！':'先頭でゴール！',urgent:true};
      const i=t.phaseIndexAt(u),before=t.standingsAt(Math.max(0,u-2/t.durationSecHint));
      const at=focus?order.indexOf(focus):-1,gain=focus?before.indexOf(focus)-at:0;
      const section=c.run?0:Math.min(2,Math.floor(3*t.leaderProgressAt(u)));
      const place=c.run?SHINGAN_SEGS[i].name:['序盤','中盤','終盤'][section];
      const call=at<0?place+'、'+name(order[0])+'が先頭！':gain>0?name(focus)+'、'+gain+'頭抜いて'+(at?at+1+'番手！':'先頭っ！'):name(focus)+'、'+(at?at+1+'番手！':'先頭ですっ！');
      if(story){
        const prev=t.phaseEndTaus[i-1]||0;
        const fraction=(u-prev)/(t.phaseEndTaus[i]-prev);
        const seat=story.roadside?.find(m=>Math.abs(m.at-u)*t.durationSecHint<1.45);
        if(seat&&seat.id===focus&&story.watch!==i){
          const point=seat.zone+'、'+(seat.post+1)+'番の旗！';
          const color=seat.reader?'観戦案内を手に、'+name(focus)+'を呼んでる！':
            root.ShinganStands?.call(focus)||(seat.side==='中央'?'真ん中に通した道へ、'+name(focus)+'！':seat.side+'へ振った道に、'+name(focus)+'が来た！');
          return {call:point,color,urgent:true};
        }
        const reader=!story.roadside?.length&&Array.isArray(story.readersAtPost)&&story.readersAtPost.find(m=>
          m?.i===i-1&&i>=1&&i<=3&&Number.isInteger(m.post)&&m.post>=0&&m.post<5&&
          Math.abs(fraction-root.ShintoWorks.site(m.post))<.099&&root.ShintoWorks.sections[m.i].workers.includes(m.id));
        const part=['出足','海岸の風','坂の入口','谷からの風','最後の伸び'][i];
        let color;
        if(story.watch===i&&(i===0?fraction>=.41:fraction<.45))color=watchLine(story.student,i);
        else if(i===4&&fraction>.68)color='……あっ、見て！　鼻先！';
        else if(reader)color=(reader.post+1)+'番の旗！　案内を見て、'+name(reader.id)+'を待ってた人たちだ！';
        else if(story.relay?.[i-1]&&fraction>.48&&fraction<.72)color=['浜','坂','谷'][i-1]+'のリレー組！　'+name(story.relay[i-1])+'を呼んでる！';
        else if(fraction<.47&&story.memories[i])color=story.memories[i];
        else if(story.segment===i||story.lessons?.includes(i))color=name(story.student||focus)+'、ミミと練習した'+part+'だよ！';
        else if(i===2&&story.cheer)color=story.cheer;
        else if(fraction>=.47&&story.voices?.[i])color=story.voices[i];
        if(color)return {call,color,urgent:gain>0};
      }
      const color=at>0?place+'。前には'+name(order[at-1])+'！':'追うのは'+name(order[1])+'！';
      return {call,color,urgent:gain>0};
    };
  }
  // 本番と録画に声援だけを重ねる。操作は再生位置や通過順に渡さない。
  // 同じ手の動きが、空席の坂では布の音だけ、本番では客席からの返事に変わる。
  function flagGesture(wave,cheer){
    let hand;
    wave.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      hand={id:e.pointerId,x:e.clientX,swing:0};wave.setPointerCapture(e.pointerId);
    };
    wave.onpointermove=e=>{
      if(e.pointerId!==hand?.id)return;
      const dx=e.clientX-hand.x;
      if(Math.abs(dx)<18)return;
      const dir=Math.sign(dx);
      hand.x=e.clientX;
      if(dir===hand.swing)return;
      hand.swing=dir;cheer(dir);
    };
    wave.onpointerup=e=>{
      if(e.pointerId!==hand?.id)return;
      if(!hand.swing)cheer(1);
      hand=null;
    };
    wave.onlostpointercapture=wave.onpointercancel=()=>{hand=null;};
    wave.onclick=e=>{e.stopPropagation();if(!e.detail)cheer(1);};
  }
  function loneFlag(stage,reduce,full=false,offer=null){
    const pole=document.createElement('button');
    pole.type='button';pole.className='fn-lens sj-alone';
    pole.setAttribute('aria-label','もう一度、旗を振る');
    const rod=document.createElement('i');pole.append(rod);stage.append(pole);
    if(offer){
      pole.setAttribute('aria-label','赤い旗を振る');
      pole.classList.add('sj-offer');
      flagGesture(pole,dir=>{
        if(!pole.isConnected)return;
        stage.dataset.swing=String(dir);
        offer();
      });
      return;
    }
    const bank=document.createElement('span');
    if(full){
      bank.className='sj-far';
      bank.setAttribute('aria-hidden','true');
      // crowd.webp の観客の手。遠い列から手すりまで同じ画角で切り抜く。
      const seats=[[22,30,2.8],[16,31,3.2],[20,32,4],[10,32,4],[8,33,5],[14,34,5],
        [6,38,7],[17,40,6],[10,43,8],[27,44,7],[22,46,9],[30,47,8],
        [35,50,10],[42,51,8],[55,53,10],[62,54,11],[75,55,10]];
      for(const [x,y,h] of seats){
        const friend=document.createElement('i');
        friend.style.cssText='left:'+x+'%;bottom:'+(100-y)+'%;height:'+h+'%;';
        bank.append(friend);
      }
      pole.append(bank);
    }
    let last=-Infinity,reply=-Infinity;
    function wave(dir){
      if(performance.now()-last<140)return;
      last=performance.now();
      root.Sfx?.play('flagCloth');
      if(full&&last-reply>1000){
        reply=last;
        root.Sfx?.play('cheer');
        for(const [i,f] of [...bank.children].entries())f.style.setProperty('--k',dir>0?i:bank.children.length-1-i);
        bank.classList.remove('is-cheering');
        void bank.offsetWidth;
        bank.classList.add('is-cheering');
      }
      if(reduce||!rod.animate)return;
      rod.getAnimations().forEach(a=>a.cancel());
      rod.animate([-24,25,-17,12,0].map(angle=>({transform:'rotate('+(dir*angle-10)+'deg)'})),
        {duration:1100,easing:'ease-out'});
    }
    flagGesture(pole,wave);
    wave(Number(stage.dataset.swing)||1);
    delete stage.dataset.swing;
  }
  function answerAt(section,id){
    if(section===2&&(!id||id==='fugaku'))return 'ばあちゃん！　ほら、ミミちゃんの旗だ！';
    return id&&root.ShinganStands?.call(id)||['赤い帽子が、ぴょんと跳ねた！','桟橋の端まで、赤い旗！','旗の人が両手で振ってる！','谷の向こうからも返事が！','店からも、二階の窓からも！'][section];
  }
  // 一区間につき一本。連打で、造った席から届いた返事を上書きしない。
  function keepReply(marks,mark){
    if(!marks.has(mark.section)||(!marks.get(mark.section).seat&&mark.seat))marks.set(mark.section,mark);
  }
  function answeringFace({seat,id,section}){
    return seat?root.ShinganStands?.portrait(id):[null,'harbor_guide','fan',null,'vendor'][section];
  }
  function cheerButton(rail,playerName,remember,harbor,stands){
    const wave=document.createElement('button'),bank=document.createElement('div');
    bank.className='sj-bank';bank.setAttribute('aria-hidden','true');
    const tune=root.RondoHarbor?.stamp(harbor);
    const notes=tune?.best?8:0,count=notes||11;
    for(let i=0;i<count;i++){
      const flag=document.createElement('i');
      flag.style.left=((i+.25)*100/count)+'%';
      if(notes&&(tune.song&(1<<i)))flag.className='sj-bell';
      bank.append(flag);
    }
    wave.type='button';wave.className='sj-cheer';wave.textContent='赤い旗を振る';
    wave.disabled=true;
    let last=-Infinity,beat=0,timer,current;
    if(stands)wave.classList.add('ss-wave');
    function echo(){
      if(!bank.isConnected)return;
      if(beat>=notes){beat=0;return;}
      const i=beat++;
      bank.children[i].classList.add('sj-answer');
      if(tune.song&(1<<i))root.Sfx?.play('rondoLight',root.RondoHarbor.tones[i]);
      else root.Sfx?.play('rondoSplash',.72);
      timer=setTimeout(echo,175);
    }
    function cheer(direction){
      const now=performance.now();
      if(now-last<170)return;
      if(stands){
        if(!current||current.closed||rail.closest('dialog')?.querySelector('.sw-bell:not(.sw-start)'))return;
        const {id,at,section,seat}=current;
        stands({id,at,section,seat});
      }else remember(playerName);
      root.Sfx?.play('flagCloth');
      if(now-last>2400)root.Sfx?.play('cheer');
      last=now;
      wave.textContent=stands&&current.section===2&&(!current.seat||current.id==='fugaku')?current.answer:stands&&current.seat?root.ShinganStands.voice(current.id)+'「'+name(current.id)+'ーっ！」':stands?current.answer:playerName+'ーっ！';
      if(stands){
        // 第一レースで隣にいた人が、今度は向こう側で旗を振り返す。
        const face=answeringFace(current);
        if(face){
          const reply=document.createElement('img');
          reply.className='ss-echo-face';reply.src='images/cast/stand/mob_'+face+'.webp';reply.alt='';
          wave.prepend(reply);
        }
      }
      bank.style.setProperty('--lean',direction*19+'deg');
      if(beat)return;
      bank.classList.remove('is-cheering');
      for(const [i,f] of Array.from(bank.children).entries()){
        f.classList.remove('sj-answer');
        f.style.setProperty('--k',notes?0:direction>0?i:count-i-1);
      }
      void bank.offsetWidth;
      bank.classList.add('is-cheering');
      if(notes)echo();
      clearTimeout(hide);hide=setTimeout(()=>bank.classList.remove('is-cheering'),2450);
    }
    let hide;
    flagGesture(wave,cheer);
    rail.append(wave);
    return {focus(who){playerName=who;wave.textContent='赤い旗を振る';},cheer,
      screen(t,id,u,story){
        if(!stands||!t.byId[id])return;
        const section=t.phaseIndexAt(u),closed=u>=t.crossings[0].tau;
        const change=!current||current.id!==id||current.section!==section||current.closed!==closed;
        if(change){
          const seat=story.seats?.[section-1]?.includes(id)||story.roadside?.some(m=>m.id===id&&m.i+1===section);
          current={id,at:u,section,closed,seat:!!seat,answer:answerAt(section,seat&&id)};
          wave.disabled=closed;
          wave.textContent=closed?'まだ、旗の音がする。':name(id)+'に赤い旗を振る';
          wave.dataset.section=section;
        }else current.at=u;
      },
      mount(host){(host.querySelector('.rc-stage')||rail).append(bank);wave.disabled=false;},
      stop(){clearTimeout(timer);clearTimeout(hide);}};
  }
  // 再生済みの区間から印を拾う。通過順が同じでも、途中で抜いて抜き返された場面を残す。
  // 並びが一度も変わらなかったときは、決勝線の手前で隣の竜に最も近づいた一瞬。
  function highlights(t,id,from,to){
    if(!t?.byId?.[id]||!(from<to))return [];
    const stop=Math.min(to,t.byId[id].finishTau);
    const events=[];
    // 発走前に横一列の並びから変わる瞬間は追い抜きに数えない。
    from=Math.max(.08,from);
    let close=null,a=t.standingsAt(from).indexOf(id);
    if(a<0||stop<=from)return [];
    const seconds=t.durationSecHint||30;
    const samples=Math.min(600,Math.ceil((stop-from)*seconds*12));
    for(let k=1;k<=samples;k++){
      const u=from+(stop-from)*k/samples;
      const order=t.standingsAt(u),b=order.indexOf(id);
      if(b!==a){
        const other=order[b<a?b+1:b-1];
        events.push({u,other,before:a+1,after:b+1});
      }else if(u<stop){
        for(const other of [order[b-1],order[b+1]]){
          if(!other||u>=t.byId[other].finishTau)continue;
          const gap=Math.abs(t.progressAt(id,u)-t.progressAt(other,u));
          if(!close||gap<close.gap)close={u,other,before:a+1,after:b+1,gap};
        }
      }
      a=b;
    }
    if(!events.length)return close?[close]:[];
    const picked=[events.at(-1)];
    for(const e of events){
      if(picked.length>=3)break;
      if(picked.every(p=>Math.abs(e.u-p.u)*seconds>=1))picked.push(e);
    }
    return picked.sort((a,b)=>a.u-b.u);
  }
  function observation(c,watch){
    if(!watch||!c?.timeline?.byId?.seram)return null;
    const t=c.timeline,mid=c.race.mid==='aerial_wind_lane';
    const from=raceSplitTime(t,mid?1/3:2/3),to=mid?raceSplitTime(t,2/3):1;
    if(from>=to||t.standingsAt(from).indexOf('seram')+1!==watch.before||
       t.standingsAt(to).indexOf('seram')+1!==watch.after)return null;
    return {from,to,focus:'seram',title:watch.section,next:'戻る',notebook:true,
      endLabel:'セラム　'+watch.before+' → '+watch.after+(mid?'位':'着')};
  }
  // 同じ図面を試走と判定後の撮影に使う。竜の位置で時刻を検索する。
  function courseViews(movie,id){
    const W=root.ShintoWorks,track=W?.course(movie.race)?.survey;
    if(!track)return [];
    const views=track.plans.flatMap((plan,i)=>plan.stands.map(m=>({
      id:m.id,ok:m.ok,place:W.sections[i].short+' '+(m.post+1)+'番',title:m.name,
      p:track.uAt(i,W.site(m.post)),tip:m.tip
    })));
    views.push({id,place:'門前町',title:'市街地',p:.864,town:true,ok:true});
    return views;
  }
  // 竜と会場だけの原寸画像。保存ボタンを押すまで端末には書き込まない。
  function develop(dlg,frame,keep,exit){
    const print=document.createElement('dialog');
    print.className='s5-print';
    print.setAttribute('aria-label','聖龍レースの記念写真');
    const caption=document.createElement('b');
    caption.textContent='ミミのドラゴンレース紀行　／　聖龍レース';
    const controls=document.createElement('div');
    const back=document.createElement('button'),save=document.createElement('button');
    back.type=save.type='button';back.textContent='撮影に戻る';save.textContent='写真を保存';
    back.onclick=()=>print.close();
    save.onclick=()=>{
      const link=document.createElement('a');
      link.download='ミミのドラゴンレース紀行_聖龍レース.png';
      link.href=frame.toDataURL('image/png');link.click();
    };
    print.onclose=()=>{frame.width=frame.height=1;print.remove();};
    controls.append(back);
    if(keep){
      const choose=document.createElement('button');
      caption.textContent='紀行に持ち帰る本番の写真は一枚だけ';
      choose.type='button';choose.className='s5-take';choose.textContent='表紙候補に';
      choose.onclick=()=>{
        const shot=root.ShinganJournalUI.coverProof(frame);
        if(!shot){caption.textContent='表紙にできませんでした。写真は保存できます。';return;}
        keep(shot,frame);
        caption.textContent='あとで紀行の表紙に選べます。';
        choose.textContent='選択中';choose.disabled=true;
        const leave=document.createElement('button');
        leave.type='button';leave.className='s5-carry';leave.textContent='この一枚を持って判定写真へ';
        leave.onclick=()=>{print.close();exit();};
        print.append(leave);
        root.Sfx?.play('unfold');
      };
      controls.append(choose);
    }
    controls.append(save);print.append(caption,frame,controls);
    dlg.append(print);print.showModal();root.Sfx?.play('journalPhoto');
  }
  // 決着後の記念撮影だけ、動かしたい竜を画面の上で直接回せる。
  // 角度スライダーに同じ入力を渡す。縦のスクロールと再生ボタンは残す。
  function orbitPhoto(host,player){
    const stage=host.querySelector('.rc-stage');
    if(!stage)return;
    let hand=null;
    stage.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||e.target.closest('button,input,a'))return;
      const dial=host.querySelector('[aria-label="観戦角度"]');
      if(!dial||dial.disabled||!host.querySelector('.rc-chase-surface.is-live'))return;
      hand={id:e.pointerId,dial,x:e.clientX,y:e.clientY,angle:dial.valueAsNumber,drag:false};
    });
    function turn(e){
      if(!hand||hand.id!==e.pointerId)return;
      const dx=e.clientX-hand.x;
      if(!hand.drag){
        if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(e.clientY-hand.y))return;
        hand.drag=true;
        if(stage.hasPointerCapture?.(e.pointerId)===false&&e.type==='pointermove')stage.setPointerCapture(e.pointerId);
        player.pauseClip();
      }
      const angle=Math.round(hand.angle-200*dx/stage.clientWidth);
      hand.dial.value=String(((angle+180)%360+360)%360-180);
      hand.dial.dispatchEvent(new Event('input'));
    }
    stage.addEventListener('pointermove',turn);
    for(const kind of ['pointerup','pointercancel','lostpointercapture']){
      stage.addEventListener(kind,e=>{
        // タッチ開始時の暗黙の捕捉が子の canvas から移った場合は続行する。
        if(hand?.id!==e.pointerId||kind==='lostpointercapture'&&e.target!==stage)return;
        if(kind==='pointerup'&&hand.drag)turn(e);
        hand=null;
      });
    }
  }
  function show(c,opt={}){
    const {next='観客席へ',from=0,to=1}=opt;
    let focus=opt.focus;
    return new Promise((resolve,reject)=>{
      const dlg=document.createElement('dialog'),host=document.createElement('div'),rail=document.createElement('div');
      dlg.className='s5-cinema';dlg.setAttribute('aria-label',opt.title||c.race.cup);
      host.id='race-canvas-host';
      rail.className='s5-rail';
      rail.innerHTML='<div class="s5-monitor"><small></small><b aria-live="polite"></b></div><button type="button" class="s5-repeat">↺ もう一度</button><button type="button" class="s5-next"></button><input type="range" min="0" max="1000" value="0" step="1" aria-label="映像を巻き戻す">';
      const [label,status,replay,leave,range]=rail.querySelectorAll('small,b,button,input');
      const t=c.timeline;
      const crowd=(opt.onCheer||opt.waveAt||opt.waveBook)&&cheerButton(rail,name(focus),opt.onCheer||(()=>{}),opt.harbor,opt.waveBook);
      let answered=false;
      label.textContent=opt.title||c.race.cup;leave.textContent=next;
      let player,game,cut,closed=false,prev='',drag=false,resume=false,max=from;
      const exit=err=>{
        if(closed)return;
        closed=true;
        crowd?.stop();
        if(player)stopRacePlayer();
        dlg.close();dlg.remove();
        if(err instanceof Error)reject(err);else resolve(game?game.result():max);
      };
      const last=to<1?to:1;
      const monitor=rail.querySelector('.s5-monitor');
      let angles,marks,manual=null;
      const live=!!opt.story;
      if(c.race.shintoSouvenir)dlg.classList.add('s5-album');
      if(live)dlg.classList.add('s5-onair');
      function direct(u,defer=false){
        const cue=manual?{id:manual,part:'追走'}:cameraCue(t,u,opt.focus,opt.story);
        if(!t.byId[cue.id])return;
        const framing=!cue.wide;
        if(focus!==cue.id||recording.portrait!==framing){
          focus=cue.id;
          recording.portrait=framing;
          relay=desk(c,focus,opt.story);
          player.followClip(focus,null,!manual,defer);
        }
        const next=cue.part+'　▴ カメラ';
        if(label.textContent!==next)label.textContent=next;
        if(monitor.dataset.focus!==focus)monitor.dataset.focus=focus;
      }
      let overlook=null;
      if(opt.views?.length){
        const strip=document.createElement('div');
        strip.className='s5-overlook';strip.setAttribute('aria-label','旗の位置から見る');
        for(const m of opt.views){
          const button=document.createElement('button');
          button.type='button';button.className=m.town?'s5-street':m.ok?'s5-viewpoint':'s5-rework';
          button.title=m.banner?name(m.banner)+'ののぼりの前で止める':m.town?'今追っている竜と市街地を走る':name(m.id)+'　'+m.place+'　'+m.title+(m.ok?'　応援席あり':'　工夫できる所');
          button.setAttribute('aria-label',button.title);
          button.setAttribute('aria-pressed','false');
          if(m.town)button.textContent='町';
          else{
            const img=document.createElement('img');img.alt='';
            img.src='images/dragons/'+m.id+'.png';button.append(img);
          }
          button.onclick=()=>{
            if(!player||closed)return;
            const who=m.banner||(m.town?focus:m.id);
            let l=from,r=last;
            for(let n=0;n<28;n++){
              const mid=(l+r)/2;
              if(t.progressAt(who,mid)<m.p)l=mid;else r=mid;
            }
            // 向きと飛び出しを見せるため、旗の手前から再生する。
            const at=Math.max(from,r-(m.town?1.55:2.15)/t.durationSecHint);
            overlook={...m,at,until:r+1.85/t.durationSecHint};
            for(const b of strip.children)b.setAttribute('aria-pressed',String(b===button));
            focus=who;relay=desk(c,who);prev='';
            player.followClip(who,null,false,true);
            run(at);
            // 判定後の記念撮影だけ、竜が自分の応援席へ届く時計にぴたりと止める。
            if(opt.souvenir)recording.until=r;
            dlg.scrollTop=0;root.Sfx?.play('tick');
          };
          strip.append(button);
        }
        rail.append(strip);label.textContent='下の竜で見せ場へ';
      }
      let compareAt;
      if(opt.pair){
        const strip=document.createElement('div'),delta=document.createElement('output');
        strip.className='s5-compare';
        const first=opt.pair.fromLabel||'練習前',second=opt.pair.final?'本番':opt.pair.fromLabel?'今回':'今夜';
        const buttons=[first,second].map((text,i)=>{
          const b=document.createElement('button');
          b.type='button';b.setAttribute('aria-pressed',String(i===(opt.pair.startEarlier?0:1)));
          b.onclick=()=>{
            if(!player||b.getAttribute('aria-pressed')==='true')return;
            const u=clamp(player.currentTime,from,last),resume=player.playing&&u<last;
            opt.pair.select(i===0);
            buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
            run(u,!resume);
            root.Sfx?.play('tick');
          };
          return b;
        });
        strip.append(buttons[0],buttons[1],delta);
        rail.insertBefore(strip,monitor);
        compareAt=u=>{
          const {was,now,wasGoal,nowGoal,metres,elapsed}=opt.pair.gap(focus,u);
          const copy=[first+'　'+was+(wasGoal?'着':'番手'),second+'　'+now+(nowGoal?'着':'番手')];
          for(let i=0;i<2;i++)if(buttons[i].textContent!==copy[i])buttons[i].textContent=copy[i];
          const diff=metres===0?'同じ位置':second+' '+Math.abs(metres)+'m'+(metres>0?'前':'後ろ');
          const text=elapsed.toFixed(1)+'秒\n'+diff;
          if(delta.textContent!==text)delta.textContent=text;
        };
      }
      function placeMarks(){
        if(opt.exposure){
          if(!marks){
            marks=document.createElement('div');marks.className='s5-marks s5-exposure';
            marks.setAttribute('aria-label','撮った瞬間をはさんで見比べる');rail.append(marks);
          }
          marks.replaceChildren();
          const {at,rival}=opt.exposure;
          const step=1.1/t.durationSecHint;
          for(const [word,u] of [['直前',Math.max(from,at-step)],['撮った瞬間',at],['直後',Math.min(last,at+step)]]){
            if(u===at&&word!=='撮った瞬間')continue;
            const b=document.createElement('button'),part=document.createElement('small'),line=document.createElement('b');
            b.type='button';b.dataset.at=String(u);
            part.textContent=word;
            const other=focus===opt.focus?rival:focus===rival?opt.focus:null;
            if(other){
              const distance=(t.progressAt(focus,u)-t.progressAt(other,u))*t.distanceMeters;
              line.textContent=Math.abs(distance)<.1?'横並び':Math.abs(distance).toFixed(1)+'m'+(distance>0?'前':'後ろ');
              part.textContent=word==='撮った瞬間'?'撮影時':word;
              if(word==='撮った瞬間')b.classList.add('s5-shutter');
              else part.textContent+='・対'+name(other);
              b.setAttribute('aria-label',word+'　'+name(focus)+'は'+name(other)+'と比べて'+line.textContent);
            }else line.textContent=(t.standingsAt(u).indexOf(focus)+1)+'番手';
            b.append(part,line);
            b.onclick=()=>{if(!player||closed)return;run(u,true);dlg.scrollTop=0;root.Sfx?.play('tick');};
            marks.append(b);
          }
          return;
        }
        if(!opt.notebook||c.run)return;
        if(!marks){
          marks=document.createElement('div');marks.className='s5-marks';
          marks.setAttribute('aria-label','走りを見比べる');rail.append(marks);
        }
        marks.replaceChildren();
        for(const e of highlights(t,focus,from,last)){
          const mark=document.createElement('button');
          const place=document.createElement('small'),change=document.createElement('b');
          const same=e.before===e.after;
          place.textContent='残り'+Math.ceil(t.distanceMeters*(1-t.progressAt(focus,e.u)))+'m';
          change.textContent=same?name(e.other)+'との差':e.before+' → '+e.after+'位';
          mark.dataset.side=e.other;
          mark.dataset.at=String(e.u);
          mark.title=name(focus)+'と'+name(e.other);
          mark.append(place,change);
          mark.onclick=()=>{
            if(!player||closed)return;
            run(e.u,true);
            dlg.scrollTop=0;
            root.Sfx?.play('tick');
          };
          marks.append(mark);
        }
      }
      // 最初の映像は選んだ一頭を追う。区間を見届けたら、同じ時刻からほかの子も追える。
      // 撮った主役・生中継・予約・練習・着順はそのまま。
      const resultAt=(id,u)=>t.compareResult?t.compareResult(id,u):u>=t.byId[id].finishTau?t.byId[id].rank:null;
      const position=(id,u,order)=>resultAt(id,u)??(order.indexOf(id)+1);
      const chooseAngle=()=>{
        if(!player||!angles||angles.open)return;
        const here=player.currentTime,playing=player.playing&&here<last;
        if(playing)run(here,true);
        angles.onclose=()=>{if(playing&&!closed)run(here);};
        const now=live&&here<last;
        const before=t.standingsAt(from),after=t.standingsAt(now?here:last);
        angles.replaceChildren();
        const heading=document.createElement('h2');
        heading.textContent=now?'今、誰を追う？':'同じところ、誰を追う？';
        const body=document.createElement('div');
        for(const id of after){
          const entry=document.createElement('button'),portrait=document.createElement('img');
          const copy=document.createElement('span'),who=document.createElement('b'),gain=document.createElement('small');
          const x=position(id,from,before),y=position(id,now?here:last,after);
          portrait.src='images/dragons/'+id+'.png';portrait.alt='';
          who.textContent=name(id);
          entry.type='button';entry.dataset.id=id;
          entry.setAttribute('aria-pressed',String(id===focus));
          gain.textContent=opt.pendingPhoto&&here>=t.crossings[0].tau?(now?'ここから':'発走から'):now?here===0?'発走前':(here>=t.byId[id].finishTau?t.byId[id].rank+'着':after.indexOf(id)+1+'番手'):
            (from?x+'位':'発走')+' → '+y+(resultAt(id,last)?'着':'位');
          if(from&&x>y)gain.className='up';
          copy.append(who,gain);entry.append(portrait,copy);
          entry.onclick=()=>{
            angles.onclose=null;angles.close();
            if(live){
              manual=id;direct(now?here:from);
              run(now?here:from,!!now&&!playing);dlg.scrollTop=0;
              return;
            }
            focus=id;
            crowd?.focus(name(id));
            relay=desk(c,id,id===opt.focus?opt.story:null);
            player.followClip(id);
            placeMarks();
            run(from);dlg.scrollTop=0;
          };
          body.append(entry);
        }
        const cancel=document.createElement('button');cancel.type='button';cancel.textContent='映像に戻る';
        cancel.onclick=()=>angles.close();
        angles.append(heading,body);
        if(live){
          const auto=document.createElement('button');auto.type='button';auto.className='s5-direct';
          auto.textContent=manual?'マクラの中継に戻す':'マクラの中継　✓';
          auto.onclick=()=>{
            manual=null;angles.onclose=null;angles.close();
            direct(now?here:from);run(now?here:from,!!now&&!playing);dlg.scrollTop=0;
          };
          angles.append(auto);
        }
        angles.append(cancel);angles.showModal();
      };
      const tick=(u,ended,playing)=>{
        max=Math.max(max,u);
        if(game){game.tick(u,ended,playing);return;}
        if(opt.souvenir&&u>=recording.until)recording.until=last<1?last:undefined;
        const done=ended||u>=last;
        if(marks)for(const b of marks.children){
          const on=String(!playing&&Math.abs(u-Number(b.dataset.at))<.00001);
          if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on);
        }
        if(!drag)range.value=String(Math.round(1000*clamp((u-from)/(last-from),0,1)));
        if(live&&player&&!done)direct(u);
        if(opt.waveBook&&player)crowd.screen(t,focus,u,opt.story);
        if(opt.waveAt&&player&&recording.focus===opt.focus){
          if(u<opt.waveAt)answered=false;
          else if(!answered){answered=true;crowd.cheer(1);}
        }
        if(overlook&&(u<overlook.at-.0001||u>overlook.until)){
          overlook=null;
          rail.querySelector('.s5-overlook [aria-pressed=true]')?.setAttribute('aria-pressed','false');
        }
        if(cut?.disabled && player && (player.cameraReady||player.cameraUnavailable||u>0))cut.disabled=false;
        if(opt.souvenir&&player&&replay.disabled&&(player.cameraReady||player.cameraUnavailable))replay.disabled=false;
        if(opt.views&&!done)label.textContent=overlook?overlook.place+'　'+(overlook.banner?name(overlook.banner)+'ののぼり':overlook.town?'駆け抜ける':overlook.title):'下の竜で見せ場へ';
        if(c.race.shintoSouvenir){
          dlg.classList.toggle('s5-posing',!playing);
          if(!playing&&player?.cameraReady)label.textContent=(overlook?.town?'門前町　':'')+'左右になぞると回転';
        }
        if(compareAt)compareAt(u);
        const order=t.standingsAt(u);
        const rank=focus?position(focus,u,order):null;
        if((c.run||opt.notebook)&&(done||live)&&!angles){
          angles=document.createElement('dialog');angles.className='s5-angles';
          angles.setAttribute('aria-label','同じ区間を別の視点で見る');dlg.append(angles);
          monitor.setAttribute('role','button');monitor.tabIndex=0;
          monitor.setAttribute('aria-haspopup','dialog');
          monitor.onclick=chooseAngle;
          monitor.onkeydown=e=>{
            if(e.key==='Enter'||e.key===' '){e.preventDefault();chooseAngle();}
          };
        }
        if(angles&&done&&label.textContent!=='▴ 追う子を替える')label.textContent='▴ 追う子を替える';
        const passed=focus&&!!resultAt(focus,u);
        const text=opt.pendingPhoto&&u>=t.crossings[0].tau?'写真判定中':done&&focus!==opt.focus?name(focus)+'　'+rank+(passed?'着':'位'):
          done&&opt.endLabel?opt.endLabel:focus?name(focus)+'　'+(u<=0?'発走前':rank+(passed?'着':'番手')):name(order[0])+'　先頭';
        if(text!==prev){status.textContent=text;prev=text;}
        leave.classList.toggle('lit',done);
        if(opt.pendingPhoto){
          const copy=done?next:'中継を飛ばして\n'+next;
          if(leave.textContent!==copy)leave.textContent=copy;
          leave.classList.toggle('s5-ahead',!done);
        }
        dlg.classList.toggle('s5-held',done&&!playing);
      };
      // 新聞のカメラと最後の声援は選んだ一頭のための映像。別の子が先着しても切らない。
      const portrait=!!(opt.waveAt||opt.onCheer||opt.journal||opt.notebook||opt.pair);
      if(portrait)dlg.classList.add('sj-watching');
      const recording={focus,next,portrait,pairFinish:!!opt.pairFinish,pendingPhoto:!!opt.pendingPhoto,waitForClip:(from>0||!!opt.souvenir||!!opt.atSeat)&&!opt.mount,live:!!opt.live,sections:c.run&&SHINGAN_SEGS.map(s=>s.name),rival:opt.rival,desk:null,close:()=>exit(),tick,until:to<1?to:undefined,reserve:()=>rail.offsetHeight+6};
      if(opt.exposure?.rival){
        const {rival}=opt.exposure;
        recording.journalPair=(who,u)=>{
          if(who!==opt.focus&&who!==rival)return null;
          const dx=t.progressAt(opt.focus,u)-t.progressAt(rival,u);
          return Math.abs(dx)*t.distanceMeters<=18?(who===rival?opt.focus:rival):null;
        };
      }
      let relay=desk(c,focus,opt.story);
      recording.desk=(u,order)=>{
        if(recording.lastCall && recording.focus===t.crossings.at(-1).id)return recording.lastCall(u);
        if(opt.pair?.final&&u>=to-.00001){
          return {call:name(recording.focus)+'、ここまで！',color:'同じ時間の走りを見比べよう。',urgent:true};
        }
        if(opt.pendingPhoto&&u>=t.crossings[0].tau){
          return {call:'……えっ？　どの子が先に？',color:'ミミ、いまの写真、見て！',urgent:true};
        }
        if(opt.neighbor&&recording.focus===opt.focus){
          return {call:opt.neighbor[0],color:opt.neighbor[1],urgent:true};
        }
        if(opt.waveAt&&recording.focus===opt.focus){
          if(u>=opt.waveAt)return {call:name(opt.focus)+'ーっ！',color:opt.answer,urgent:true};
          return {call:name(opt.focus)+'、'+(order.indexOf(opt.focus)+1)+'番手！',color:'もうすぐ、ミミの応援が聞こえるよ。'};
        }
        if(opt.onCheer&&recording.focus===opt.focus){
          const id=opt.focus,shown=name(id),over=u>=t.byId[id].finishTau;
          const remain=Math.ceil(t.distanceMeters*(1-t.progressAt(id,u)));
          return over?{call:shown+'、ゴール！',color:'あっ、こっちを見た！',urgent:true}:
            {call:shown+'！　あと'+remain+'メートル！',color:u<t.crossings[0].tau?'まだ、カメラはそのまま。':'聞こえる？　まだ、声がする！',urgent:true};
        }
        if(opt.notebook&&recording.focus&&u>=t.crossings[0].tau){
          const id=recording.focus;
          return u<t.byId[id].finishTau?{call:name(id)+'、もうひと踏ん張り！',color:'最後の直線！'}:
            {call:name(id)+'、'+t.byId[id].rank+'着！',color:'もう一度見たいところは？'};
        }
        if(opt.journal&&recording.focus&&u>=t.crossings[0].tau){
          const id=recording.focus;
          return u<t.byId[id].finishTau?{call:name(id)+'、最後の直線！',color:'もうすぐ、決勝線だ！'}:
            {call:name(id)+'、ゴール！',color:id==='poro'?'耳を澄まして。まだ、拍手が！':'一瞬、こっちを見た？'};
        }
        if(recording.pairFinish&&recording.rival&&u>=t.byId[recording.focus].finishTau&&u>=t.byId[recording.rival].finishTau){
          const [a,b]=[recording.focus,recording.rival].sort((a,b)=>t.byId[a].rank-t.byId[b].rank);
          return {call:name(a)+'、'+t.byId[a].rank+'着！',color:name(b)+'も'+t.byId[b].rank+'着でゴール！',urgent:true};
        }
        if(recording.rival&&u<Math.min(t.byId[recording.focus].finishTau,t.byId[recording.rival].finishTau)){
          const {focus:a,rival:b}=recording;
          const ahead=order.indexOf(a)<order.indexOf(b);
          const front=ahead?a:b,back=ahead?b:a;
          return {call:name(front)+'、'+(order.indexOf(front)+1)+'番手！',color:name(back)+'、'+(order.indexOf(back)+1)+'番手から追います！'};
        }
        if(opt.mount&&!recording.rival&&recording.focus!==focus){
          focus=recording.focus;
          relay=desk(c,focus);
        }
        const line=relay(u,order);
        if(overlook?.banner&&u>=overlook.at&&u<=overlook.until){
          return {...line,color:'案内を読んだみんなが、'+name(overlook.banner)+'ののぼりを出してくれたよ！'};
        }
        if(overlook&&!overlook.town&&u>=overlook.at&&u<=overlook.until){
          return {...line,color:overlook.ok?name(focus)+'の応援席だ！　'+overlook.place+'の旗が目印！':overlook.tip};
        }
        return line;
      };
      dlg.oncancel=e=>{e.preventDefault();exit();};
      leave.onclick=()=>{
        if(opt.reprint&&opt.exposure&&player&&!closed){
          // 古い手帖の読者カメラ。再生を止めた所でなく、掲載した竜と時刻で焼き直す。
          const {at,rival}=opt.exposure;
          player.followClip(opt.focus,rival,false,true);
          player.playClip(at,true);
          const image=player.journalFrame();
          if(image)opt.reprint(image);
        }
        exit();
      };
      const run=(when,pause=false)=>{
        if(!player)return;
        // 巻き戻し時は先に中継席を合わせる。停止中は次の一コマがなく、
        // 先に描くと直前の相手の実況が残る。
        if(opt.souvenir)recording.until=last<1?last:undefined;
        if(live&&!game)direct(when,true);
        player.playClip(when,pause);
        tick(when,when>=last,!pause);
      };
      if(opt.souvenir){
        replay.textContent='撮る';replay.classList.add('s5-shoot');
        replay.disabled=true;
        replay.onclick=()=>{
          if(!player||closed)return;
          // seek し直すと、実況を選んだ人まで応援追走に切り替わってしまう。
          player.pauseClip();
          // マクラの撮影は手帖の確定済み映像だけ。ここで止めた竜を縦に切り取る。
          const frame=opt.press ? player.journalFrame(640,false) : player.journalFrame(1600,true);
          if(frame && opt.press)opt.press({dlg, frame, exit, at:player.currentTime, focus, t});
          else if(frame)develop(dlg,frame,opt.keep,exit);
          else label.textContent='もう一度撮ってね';
        };
      }else replay.onclick=()=>{run(from);dlg.scrollTop=0;};
      range.onpointerdown=()=>{drag=true;resume=player?.playing;};
      const time=()=>from+range.valueAsNumber*(last-from)/1000;
      range.oninput=()=>run(time(),true);
      range.onchange=range.onpointercancel=()=>{if(drag&&resume&&time()<last)run(time());drag=false;};
      range.onpointerup=()=>{if(drag)range.onchange();};
      // 誌面に挟む一瞬を中継から選ぶ。巻き戻しも追走する竜の切り替えも普段どおり。
      if(opt.clip){
        cut=document.createElement('button');cut.disabled=true;
        cut.className='s5-cut';cut.type='button';cut.textContent='ここを切り抜く';
        rail.classList.add('s5-cutting');leave.before(cut);
        cut.onclick=()=>{
          if(!player||closed)return;
          const was=player.playing;
          player.pauseClip();
          const at=player.currentTime;
          const again=()=>{if(!closed&&was&&at<last)run(at);};
          const frame=player.journalFrame(480,false);
          if(!opt.clip({frame,focus,at,dlg,exit,again})){
            label.textContent='映像が映ったら、もう一度';again();
          }
        };
      }
      if(opt.mount)rail.hidden=true;
      else placeMarks();
      dlg.append(host,rail);document.getElementById('app').append(dlg);dlg.showModal();
      const ctx={...c,bet:null,betResult:null,commentary:[],broadcast:{},recording};
      tick(from,false,false);
      try{
        const open=live&&opt.live&&c.race.shintoProgram==='final'?root.ShinganFinish.gate(dlg):null;
        showRaceLoading(host,ctx,()=>{
          if(closed)return;
          // ロード画面の終了後にも竜の組み立てとカメラの準備がある。
          // 最初の中継映像が描けるまで、鈴の下で待つ。
          if(open)recording.openGate=open;
          try{
            player=startRaceCanvas(host,ctx);
            if(c.race.shintoSouvenir)orbitPhoto(host,player);
            if(opt.neighbor){
              // ふたりで見ている録画では、答えるのは解説席のマクラではなく隣の客。
              for(const role of host.querySelectorAll('.rc-mic-role'))role.textContent='観客席';
              const fan=host.querySelector('#rc-yt-name-r'),face=host.querySelector('#rc-yt-img-r');
              if(fan)fan.textContent='旗の人';
              if(face){face.src='images/cast/stand/mob_fan.webp';face.style.objectPosition='center top';}
            }
            if(!player){open?.();return;}
            crowd?.mount(host);
            if(opt.mount){rail.hidden=false;game=opt.mount({dlg,rail,host,recording,player,t,exit});game.begin();return;}
            if((opt.souvenir||opt.atSeat)&&opt.views?.length){
              const i=opt.views.findIndex(v=>opt.atSeat==='town'?v.town:v.id===focus&&!v.town);
              rail.querySelectorAll('.s5-overlook button')[Math.max(0,i)].click();
            }else if(from>0)run(from);
            else if(opt.paused)run(0,true);
            const play=host.querySelector('#rc-play'),toggle=play.onclick;
            play.onclick=()=>{if(player.currentTime>=last)run(from);else toggle();};
          }catch(error){exit(error);}
        });
      }catch(error){exit(error);}
    });
  }

  // ロッソの決勝線から先も同じ収録を使う。初見の時点で、ポロの名前を知らない人もいる。
  function firstRace(){
    const c=ordinary(firstTape);
    // 素材の収録番号とは別に、物語の第一レースの時刻・景色で再生する。
    c.race={...c.race,number:1};
    return c;
  }
  function openingTail(next='今日の席へ'){
    const c=firstRace(),t=c.timeline,id=t.crossings.at(-1).id;
    return show(c,{from:t.crossings[0].tau,focus:id,notebook:true,title:'あの日の火竜杯　／　マクラのカメラ',
      next,endLabel:name(id)+'、ゴール！'});
  }
  function opening(onTail){
    const c=firstRace(),from=c.timeline.crossings[0].tau*.726;
    const first=c.timeline.standingsAt(from)[0];
    c.race.openingPair=[first,'rosso'];
    let selected=null;
    return show(c,{from,live:true,focus:'rosso',title:'第一レース　／　セレスティアの一着',next:'隣を見る',endLabel:'ロッソ、逆転の一着！',
      mount({dlg,rail,player,t,recording,exit}){
        const create=(tag,cls,text)=>{
          const item=document.createElement(tag);item.className=cls;
          if(text)item.textContent=text;
          return item;
        };
        const button=(where,text,cls,fn)=>{
          const b=create('button',cls,text);b.type='button';b.onclick=fn;where.append(b);return b;
        };
        const wire=t.crossings[0].tau,tail=t.crossings.at(-1);
        let switchView,rankText,watching=false,progress,leave,last='',film,rolling=false;
        recording.lastCall=u=>{
          const behind=name(tail.id);
          return u<tail.tau?{call:behind+'、もう少しっ！',color:'最後まで撮るよ、ミミちゃん！',urgent:true}
            :{call:behind+'、ゴール！',color:'向こうの席、総立ちだよ！',urgent:true};
        };
        const order=t.standingsAt(from);
        recording.trackDuel=true;
        dlg.classList.add('s5-live','s5-opener');
        rail.className='s5-rail s5-direct';
        function aim(){
          watching=false;
          dlg.dataset.shot='pick';
          rail.replaceChildren(create('strong','sd-ask','残り'+t.distanceRemainingAt(from)+'m。どっちを追う？'));
          const row=create('div','sd-vs');rail.append(row);
          for(const id of [first,'rosso']){
            const b=button(row,'','sd-dragon',()=>follow(id));
            const im=create('img','');im.alt='';im.src='images/dragons/'+id+'.png';
            const desc=create('div','');
            desc.append(create('small','',id===first?'先頭':(order.indexOf(id)+1)+'番手'),create('b','',name(id)));
            b.append(im,desc);b.dataset.id=id;
          }
          recording.until=from;
          player.followClip('rosso');player.playClip(from,true);dlg.scrollTop=0;
        }
        function follow(id){
          selected=id;watching=true;last='';rolling=false;
          recording.trackDuel=true;
          dlg.dataset.shot='run';
          rankText=create('strong','sd-ask');
          progress=create('progress','sd-progress');progress.max=1;
          const buttons=create('div','sd-menu');
          const other=()=>selected===first?'rosso':first;
          switchView=button(buttons,name(other())+'を見る','',()=>{
            if(rolling){follow('rosso');return;}
            if(!watching){follow(other());return;}
            selected=other();
            recording.focus=selected;
            player.followClip(selected,null,false,true);
            switchView.textContent=name(other())+'を見る';
            root.Sfx?.play('wingRush');
          });
          film=button(buttons,'最後の子まで撮る','sd-film',()=>{
            rolling=watching=true;last='';
            recording.trackDuel=false;
            recording.portrait=true;
            dlg.dataset.shot='tail';
            film.hidden=true;switchView.textContent='↺ ロッソの逆転';
            leave.textContent='隣を見る';leave.classList.remove('sd-main');
            player.followClip(tail.id,null,false,true);
            player.playClip(wire);
            root.Sfx?.play('wingRush');
            tick(wire,false);
          });
          film.hidden=true;
          leave=button(buttons,'先へ送る','',exit);
          rail.replaceChildren(rankText,progress,buttons);
          recording.until=undefined;
          root.Sfx?.play('wingRush');
          recording.focus=id;player.followClip(id);player.playClip(from);
          tick(from,false);dlg.scrollTop=0;
        }
        function tick(u,ended){
          if(!watching)return;
          if(rolling){
            const there=ended||u>=tail.tau;
            const left=Math.max(1,Math.ceil(t.distanceMeters*(1-t.progressAt(tail.id,u))));
            const text=name(tail.id)+(there?'、ゴール！　八頭、撮れた！':'　あと'+left+'m！');
            if(last!==text)rankText.textContent=last=text;
            progress.value=(u-wire)/(tail.tau-wire);
            if(there){
              watching=false;dlg.dataset.shot='caught';
              leave.classList.add('sd-main');
              film.textContent='↺ '+name(tail.id);film.hidden=false;
              onTail?.(tail.id);
            }
            return;
          }
          const done=ended||u>=wire;
          const positions=t.standingsAt(u),place=positions.indexOf('rosso')+1;
          const gap=Math.round(t.distanceMeters*(t.progressAt(positions[0],u)-t.progressAt('rosso',u)));
          const text=done?'ロッソ、一着！':place===1?'ロッソ、先頭っ！':gap>0?'ロッソ '+place+'番手　先頭まで '+gap+'m':'ロッソ、並んだ！';
          if(text!==last){rankText.textContent=last=text;}
          progress.value=(u-from)/(wire-from);
          if(done&&leave.textContent!=='隣を見る'){
            watching=false;
            dlg.dataset.shot='wire';film.hidden=false;
            switchView.textContent='↺ '+name(selected===first?'rosso':first);
            leave.textContent='隣を見る';leave.classList.add('sd-main');
          }
        }
        return {begin:aim,tick,result:()=>selected};
      }
    });
  }
  function clip(run,entry){
    const c=festival(run,true),t=c.timeline;
    const from=t.phaseEndTaus[entry.from],to=entry.to===4?1:t.phaseEndTaus[entry.to];
    return show(c,{from,to,live:entry.live,focus:entry.id,title:(entry.live?'マクラの中継':'取材映像')+'　／　'+entry.segment,next:'反響を見る',
      endLabel:name(entry.id)+'　'+entry.before+'位 → '+entry.after+'位'});
  }
  // 夜の試走は最後の直線の途中まで。別視点・シーク・絵はがきにも同じ終端を渡す。
  function preview(run,focus,segment=null){
    const movie=festival(run,true),t=movie.timeline,ends=t.phaseEndTaus;
    const cut=ends[3]+(ends[4]-ends[3])*.52;
    const to=segment==null||segment===4?cut:ends[segment];
    const from=segment==null?0:(ends[segment-1]||0);
    const order=t.standingsAt(to);
    return {movie,from,to,place:order.indexOf(focus)+1,
      play:(title,next)=>show(movie,{from,to,focus,title,next})};
  }
  // ２本の試走は最後尾の時計が異なる。発走から同じ秒数で呼び出し、
  // どちらかが直線の観測点に着いた時点で両方の再生を止める。
  function comparison(before,after,focus,k,final=false){
    const a=preview(before,focus,k),b=preview(after,focus,k);
    if(final)b.movie.race.cup='神兎大レース　見比べ';
    const left=a.movie.timeline,right=b.movie.timeline;
    const seconds=after.rows.at(-1).time,scale=seconds/before.rows.at(-1).time;
    const from=Math.min(a.from/scale,b.from);
    // 判定を開いた後だけ、どちらかが決勝線に届くところまで見せる。
    const to=final&&k===4?Math.min(left.phaseEndTaus[k]/scale,right.phaseEndTaus[k]):Math.min(a.to/scale,b.to);
    let earlier=false;
    const frame=()=>earlier?left:right,time=u=>earlier?u*scale:u;
    // 映像を切り替えた時に、本番の公式着順を「もしも」の時計へ写さない。
    const goal=(d,id,u)=>final&&k===4&&u+1e-10>=d.byId[id].finishTau?d.byId[id].rank:null;
    const timeline={...right,
      compareResult:(id,u)=>goal(frame(),id,time(u)),
      compareTies(u){
        const f=frame();
        return f.leadPackSize>1&&goal(f,f.leadPackIds[0],time(u))?f.leadPackIds:null;
      },
      progressAt:(id,u)=>frame().progressAt(id,time(u)),
      speedAt:(id,u)=>frame().speedAt(id,time(u))*(earlier?scale:1),
      leaderProgressAt:u=>frame().leaderProgressAt(time(u)),
      standingsAt:u=>frame().standingsAt(time(u)),
      distanceRemainingAt:u=>frame().distanceRemainingAt(time(u)),
      phaseIndexAt:u=>frame().phaseIndexAt(time(u))
    };
    function gap(id,u){
      const old=goal(left,id,u*scale),current=goal(right,id,u);
      const was=old??(left.standingsAt(u*scale).indexOf(id)+1),now=current??(right.standingsAt(u).indexOf(id)+1);
      const metres=Math.round((right.progressAt(id,u)-left.progressAt(id,u*scale))*right.distanceMeters);
      return {was,now,wasGoal:!!old,nowGoal:!!current,metres,elapsed:u*seconds};
    }
    const pair={from,to,focus,gap,timeline,final,select:old=>{earlier=!!old;}};
    pair.play=(next=final?'判定写真へ':'手帖に戻る')=>show({...b.movie,timeline},{from,to,focus,title:SHINGAN_SEGS[k].name+'　見比べ',next,pair});
    return pair;
  }
  // 各区間で一度、図面に作った応援席へ。先頭の区間時刻ではなく、本人の通過位置を使う。
  function roadside(movie,story,focus){
    const W=root.ShintoWorks,t=movie.timeline,track=W?.course(movie.race)?.survey;
    if(!track)return [];
    const points=[];
    for(const [i,plan] of track.plans.entries()){
      const seats=plan.stands.filter(m=>m.ok&&t.byId[m.id]);
      const guest=Array.isArray(story.readersAtPost)&&story.readersAtPost.find(m=>m?.i===i&&seats.some(q=>q.id===m.id&&q.post===m.post));
      const want=[guest?.id,story.relay?.[i],story.student,focus,story.cameras?.[i+1],story.fieldGuest];
      const seat=want.map(id=>seats.find(m=>m.id===id)).find(Boolean)||seats[0];
      if(!seat)continue;
      const target=track.uAt(i,W.site(seat.post));
      let a=0,b=1;
      for(let j=0;j<24;j++){
        const u=(a+b)/2;
        if(t.progressAt(seat.id,u)<target)a=u;else b=u;
      }
      const x=plan.marks[Math.round(W.site(seat.post)*(plan.marks.length-1))].x;
      points.push({id:seat.id,at:b,i,post:seat.post,zone:W.sections[i].name,
        side:x<47?'左':x>53?'右':'中央',reader:guest?.id===seat.id,title:seat.name});
    }
    return points;
  }
  // 中継、最後の一頭、翌朝の再生で、同じ観客のいる同じ道を使う。
  function onCourse(run,s,invites){
    const movie=festival(run);
    movie.race.shintoInvites=invites||(root.IslandMail?.guests(s)||[]).map(d=>d.id);
    movie.race.shintoReaders=s.readersAtPost;
    return movie;
  }
  function final(run,focus,story,archive=false,waveBook=null,backTo){
    const movie=onCourse(run,story,story.invites||[]);
    const seats=root.ShintoWorks?.course(movie.race)?.survey?.plans.map(plan=>plan.stands.filter(m=>m.ok).map(m=>m.id));
    story={...story,seats,roadside:roadside(movie,story,focus)};
    return show(movie,{focus,story,waveBook,live:!archive,pendingPhoto:!archive,title:'神兎大レース　／　崑崙島',next:archive?(backTo||'紀行へ戻る'):'写真判定へ',endLabel:'決勝線を通過！'});
  }
  function prepareOpening(){
    if(typeof _rcDragonRigV2!=='function')return;
    for(const [id] of firstTape.rows){_rcDragonSprite(id);_rcDragonRigV2(id);}
    if(typeof rcLoadChaseRuntime==='function')rcLoadChaseRuntime().catch(()=>{});
  }
  root.ShinganCinema={answerAt,answeringFace,keepReply,onCourse,courseViews,flagGesture,loneFlag,watchLine,roadside,cameraCue,highlights,observation,prepareOpening,keepFilms,filmFor,agrees,filmOf,capture,ordinary,festival,preview,comparison,show,opening,openingTail,clip,final};
})(window);
