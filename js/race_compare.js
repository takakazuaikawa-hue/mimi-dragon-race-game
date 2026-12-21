// 出走表の三つの区間から、実際に見たい二頭へ。入力はカードで読める能力と同じ。
// 観戦の印は、手帖に残した一戦だけ映像と一緒に保つ。竜券の選択・試走・抽選・払戻・手帖の的中には渡さない。
(function(root){
  'use strict';
  const phases=['early','mid','late'];
  const labels=['序盤','中盤','終盤'];
  const termKeys=weights=>Object.keys(weights||{}).filter(k=>weights[k]>0)
    .sort((a,b)=>weights[b]-weights[a]).slice(0,2);
  const node=(tag,cls,text)=>{
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text!=null)n.textContent=text;
    return n;
  };
  function button(host,cls,label,run){
    const b=node('button',cls,label);b.type='button';b.onclick=run;host.append(b);return b;
  }
  function face(d){
    const im=node('img');
    im.alt='';
    im.src='images/dragons/'+d.id+'.png?v='+(typeof RC_DRAGON_ART_V!=='undefined'?RC_DRAGON_ART_V:1);
    return im;
  }
  const short=d=>d.id==='poro'&&!poroFound()?raceStudyName(d):commentaryName(d.id);
  const tap=()=>root.Sfx?.play?.('tick');
  function current(c){
    const m=c?.watchSection;
    return c?.race&&m?.id&&m.race===c.race&&[0,1,2].includes(m.index)?m:null;
  }
  function teams(c,ids,p,following){
    const marked=current(c),met=!p?.completedRaces?p?.firstFlight?.id:null;
    // 観戦の印と、自分で捜した竜・券の竜を優先。予想の推奨はしない。
    const morning=met==='rubel'?'rosso':met==='rosso'?'rubel':null;
    const notebook=root.MizuPaper?.pair?.(c,true)||[];
    return [...new Set([marked?.id,marked?.other,following,...(c.betSel||[]),met,morning,...notebook,...ids])]
      .filter(id=>ids.includes(id)).slice(0,2);
  }
  function sync(c,head,grid){
    const v=current(c);
    head.parentNode?.querySelector?.(".rj-watch")?.dispatchEvent(new Event("watch-change"));
    for(const [i,b] of [...head.querySelectorAll('.bd-cs')].entries()){
      const on=v?.index===i;
      b.classList.toggle('rcp-star',on);
      b.setAttribute('aria-label',b.textContent.trim()+'　'+(on?'観戦の印を見直す':'二頭を見比べる'));
    }
    for(const card of grid.querySelectorAll('.bet-pick-card')){
      const id=card.dataset.id,here=v&&(id===v.id||id===v.other);
      card.classList.toggle('rcp-on',!!here);
      for(const btn of card.querySelectorAll('.ff-route-stats button')){
        btn.setAttribute('aria-pressed',String(!!here&&v.index===Number(btn.dataset.index)));
      }
      const where=card.querySelector('.ff-watch-title');
      if(where)where.textContent=here?'結果で'+(v.other?'二頭の':'この子の')+labels[v.index]+'を見返せます':'見返したい区間に印をつける';
    }
  }
  function open(c,which,ids,onChange){
    const race=c?.race,at=phases.indexOf(which);
    if(!race||(!['weather','distance'].includes(which)&&at<0))return false;
    if(document.querySelector('dialog.rcp[open]'))return true;
    const roster=ids.map(id=>DRAGONS.find(d=>d.id===id)).filter(Boolean);
    const following=document.querySelector(".bet-pick-card.jl-wanted")?.dataset.id;
    const choices=teams(c,roster.map(d=>d.id),state.player,following).map(id=>roster.find(d=>d.id===id));
    const terrain=phases.map(phase=>getSection(phase,race[phase]));
    if(choices.length!==2||terrain.some(t=>!t?.weights))return false;
    let index=at>=0?at:current(c)?.index??(which==='distance'?2:0);
    let side=1,mode=which;
    const dlg=node('dialog','rcp');
    dlg.setAttribute('aria-label','二頭を見比べる');
    const top=node('header'),views=node('div','rcp-views'),scene=node('div','rcp-scene');
    const title=node('h2'),note=node('p','rcp-tip'),rows=node('div','rcp-grades');
    const tray=node('div','rcp-tray'),request=node('p','rcp-hint');
    const footer=node('footer');
    dlg.append(top,views,scene,rows,note,request,tray,footer);
    top.append(title);
    const close=button(top,'rcp-close','×',()=>dlg.close());
    close.setAttribute('aria-label','変更せず出走表に戻る');
    dlg.onclose=()=>dlg.remove();
    dlg.onclick=e=>{
      if(e.target!==dlg)return;
      const r=dlg.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();
    };
    if(typeof rcVistaKey==='function')scene.style.backgroundImage=
      'linear-gradient(#0b1c27a1,#07172255 45%,#08131eef),url("images/racebg_v2_time/'+rcVistaKey(race)+'_L1.webp")';
    const tabs=phases.concat(['weather','distance']).map((key,i)=>{
      const b=button(views,'',labels[i]||['天候','距離'][i-3],()=>{
        if(i<3)index=i;
        mode=key;paint();tap();
      });
      b.dataset.view=key;return b;
    });
    const players=choices.map((d,i)=>{
      const b=button(scene,'rcp-player','',()=>{side=i;paint();tap();});
      b.dataset.side=String(i);
      return b;
    });
    const reserve=roster.map(d=>{
      const b=button(tray,'','',()=>{
        const placed=choices.indexOf(d);
        if(placed>=0)side=placed;
        else choices[side]=d;
        paint();tap();
      });
      b.dataset.id=d.id;
      b.append(face(d),node('span','',short(d)));
      return b;
    });
    request.setAttribute('aria-live','polite');
    const keep=button(footer,'rcp-keep','',()=>{
      if(!valid())return dlg.close();
      if(!phases.includes(mode)){mode=phases[index];paint();return;}
      c.watchSection={race,id:choices[0].id,other:choices[1].id,index};
      onChange();tap();dlg.close();
    });
    const reset=button(footer,'rcp-reset','印を消す',()=>{
      if(valid()){delete c.watchSection;onChange();}dlg.close();
    });
    reset.hidden=!current(c);
    const valid=()=>state.current===c&&c.race===race&&state.ui.screen==='race_detail';
    function paint(){
      const data=terrain[index];
      const section=phases.includes(mode);
      let keys;
      if(section){
        title.textContent=labels[index]+'　'+data.label;
        keys=termKeys(data.weights);
        note.textContent=data.terrain?(TERM_STAT_JP[data.terrain.stat]||data.terrain.stat)+'が足りないと、ここで消耗する。':
          (TERM_STAT_JP[keys[0]]||keys[0])+'が効く区間。能力は S がいちばん上。';
      }else if(mode==='weather'){
        const w=WEATHERS[race.weather];keys=termKeys(w.weights);
        title.textContent='天候　'+w.label;
        note.textContent=w.label+'の日に力を出しやすいのは、この能力が高い子。';
      }else{
        const d=DISTANCE[race.distance];
        title.textContent='距離　'+d.label;
        keys=d.mult<1?['speed','stamina']:['stamina','speed'];
        note.textContent=d.mult>1?'長く走るぶん、スタミナの減りは約'+Math.round(d.mult*100)+'％。後半の底力に注目。':
          d.mult<1?'短いぶん、スタミナ切れの心配は少なめ。出だしと速さに注目。':'速さと、最後まで走りきる底力を見比べよう。';
      }
      for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.view===mode));
      choices.forEach((d,i)=>{
        const b=players[i];
        if(b.dataset.id!==d.id){
          b.dataset.id=d.id;
          b.replaceChildren(face(d),node('b','',short(d)),node('small','',STYLE_LABEL[d.style]));
        }
        b.setAttribute('aria-label',(i?'右':'左')+'の'+raceStudyName(d)+'を入れ替える');
        b.setAttribute('aria-pressed',String(side===i));
      });
      rows.replaceChildren();
      for(const key of keys){
        const line=node('div');
        const grade=choices.map(d=>node('b','',statRank(d.stats[key])));
        line.append(grade[0],node('span','',TERM_STAT_JP[key]||key),grade[1]);rows.append(line);
      }
      request.textContent=(side?'右':'左')+'の'+short(choices[side])+'を入れ替える';
      for(const [i,b] of reserve.entries()){
        const pos=choices.indexOf(roster[i]);
        b.setAttribute('aria-pressed',String(pos>=0));
        b.setAttribute('aria-label',pos>=0?short(roster[i])+'を入れ替え対象にする':short(roster[i])+'と入れ替える');
      }
      keep.textContent=section?'結果で二頭の'+labels[index]+'を見返す':'区間を選んで見比べる';
    }
    paint();document.body.append(dlg);dlg.showModal();return true;
  }
  // 中継の通過順を使い、隣の子が入れ替わったところをもう一度見られるようにする。
  function record(c){
    const v=current(c);
    if(!v||!c.settled||!c.timeline||!c.raceResult?.entries)return null;
    const ids=[...new Set([v.id,v.other].filter(Boolean))];
    const seen=ids.map(id=>{
      const d=c.raceResult.entries.find(r=>r.dragon.id===id)?.dragon;
      if(!d)return null;
      const trace=raceSplitRanks(c,id);
      if(!trace)return null;
      const places=[trace.early,trace.mid,trace.final];
      return {d,before:v.index?places[v.index-1]:null,after:places[v.index]};
    });
    if(seen.some(s=>!s))return null;
    const phase=phases[v.index];
    return {index:v.index,seen,label:getSection(phase,c.race[phase])?.label||labels[v.index]};
  }
  function appendResult(host,c,back){
    const view=record(c);
    if(!view||!root.ShinganCinema?.show)return;
    const {seen,label,index}=view;
    if(!back&&seen.length===1&&c.betReasonUsed&&typeof betStoryOf==='function'&&betStoryOf(c)?.id===seen[0].d.id)return;
    const card=node('section','rcp-reel');
    card.append(node('b','','観戦の印　／　'+label));
    const pair=node('div');card.append(pair);
    seen.forEach(({d,before,after},i)=>{
      const piece=button(pair,'','',async()=>{
        if(!piece.isConnected||piece.disabled||(!back&&state.current!==c))return;
        piece.disabled=true;
        const from=index===0?0:raceSplitTime(c.timeline,index/3);
        const to=index===2?1:raceSplitTime(c.timeline,(index+1)/3);
        try{
          await root.ShinganCinema.show({race:c.race,raceResult:c.raceResult,oddsResult:c.oddsResult,timeline:c.timeline},
            {focus:d.id,rival:seen[1-i]?.d.id,notebook:true,from,to,title:short(d)+'　'+label,next:back||'結果に戻る'});
        }finally{piece.disabled=false;if(piece.isConnected)piece.focus({preventScroll:true});}
      });
      const caption=node('span');
      const trace=(before?before+'番手 → ':'')+after+(index===2?'着':'番手');
      caption.append(node('b','','▶ '+short(d)),node('small','',trace));
      piece.dataset.id=d.id;piece.append(face(d),caption);
      piece.setAttribute('aria-label',short(d)+'の'+label+'を再生　'+trace);
    });
    host.append(card);
  }
  // 保存済みの中継の八頭と印を照合し、同じ区間と通過順から再生する。
  function markedFilm(n,tape){
    if(!n?.mark || n.raceId!==tape?.id || !root.ShinganCinema ||
       !n.mark.ids.every(id=>tape.rows.some(row=>row[0]===id)))return null;
    const [id,other]=n.mark.ids;
    const c=root.ShinganCinema.ordinary(tape);
    c.settled=true;
    c.watchSection={race:c.race,id,other,index:n.mark.index};
    return c;
  }
  // 詳しい表の行とカードを一往復する。印も賭け金も、まだ変えない。
  function connect(host, head, slip){
    const ask=head.querySelector(".ff-adv-go");
    if(!ask)return;
    const initial=ask.innerHTML, consult=ask.onclick;
    const gap=()=>{
      const start=Math.max(0,head.getBoundingClientRect().bottom);
      const end=Math.min(innerHeight,slip.getBoundingClientRect().top);
      return start+(end-start)/2;
    };
    function point(item){
      if(!item.isConnected)return;
      const r=item.getBoundingClientRect();
      scrollPlayAreaBy(r.top+Math.min(r.height/2,62)-gap());
      item.focus({preventScroll:true});
      item.animate?.([{boxShadow:"inset 0 0 0 2px #a3e8fe",offset:0},{boxShadow:"inset 0 0 0 2px #a3e8fe",offset:.64},{boxShadow:"inset 0 0 0 2px transparent"}],{duration:2100});
    }
    function reset(){
      ask.innerHTML=initial;ask.onclick=consult;
      ask.removeAttribute("aria-label");ask.classList.remove("rcp-return");
    }
    host.addEventListener("click",e=>{
      if(e.target.closest(".adv-tab, .ana-tabs button, .ff-adv-back"))reset();
    },true);
    function link(e){
      if(e.type==="keydown"&&e.key!=="Enter"&&e.key!==" ")return;
      const src=e.target.closest("[data-runner]");
      if(!src||!host.contains(src))return;
      const id=src.dataset.runner;
      const to=[...document.querySelectorAll(".bet-pick-card")].find(el=>el.dataset.id===id);
      if(!to||!ask.isConnected)return;
      e.preventDefault();
      const name=src.dataset.origin;
      ask.textContent="‹ "+name;ask.classList.add("rcp-return");ask.setAttribute("aria-label",name+"の同じ竜へ戻る");
      ask.onclick=()=>{
        reset();
        if(src.isConnected&&src.getClientRects().length)point(src);
        else consult.call(ask);
      };
      point(to);tap();
    }
    host.addEventListener("click",link);
    host.addEventListener("keydown",link);
  }
  function rows(box,sorted){
    function link(row,rank,name){
      const id=sorted[rank-1]?.dragonId,d=DRAGONS.find(d=>d.id===id);
      if(!d)return;
      row.dataset.runner=id;row.dataset.origin=name;
      if(row.tagName==="TR"){
        const title=row.querySelector("b");
        if(!title)return;
        const go=node("button","rcp-link",title.textContent);
        go.type='button';go.setAttribute('aria-label',d.name+'のカードを見る');
        title.replaceChildren(go);
      }else{
        row.tabIndex=0;row.setAttribute("role","button");
        row.setAttribute("aria-label",row.textContent+"　"+d.name+"のカードを見る");
      }
    }
    for(const [table,name] of [["entry","一覧"],["trial","試走"]])
      box.querySelectorAll("."+table+"-table tbody tr").forEach((row,i)=>link(row,i+1,name));
    for(const row of box.querySelectorAll(".mz-pop-row,.mz-pick"))link(row,Number(row.dataset.place),"分析");
  }
  root.RaceCompare={open,sync,record,appendResult,markedFilm,teams,connect,rows};
})(window);
