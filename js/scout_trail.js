// 取材便のみ。仲間に先導してもらう一手。見えている着地点の判定も実際の移動も同じ関数を通る。
(function(root){
  'use strict';
  const routes={
    poro:['隠れ場所へ','ポロが見つけた近くの隠れ場所へ',(x,y,brush)=>brush&&(x||y)&&Math.max(x,Math.abs(y))<=3],
    fugaku:['坂をひと登り','上へ２〜３段。左右に１歩ずれてもいい',(x,y)=>x<=1&&(y===-2||y===-3)],
    raiou:['横へひと跳び','横へ２〜６歩、上下にも１歩まで',(x,y)=>Math.abs(y)<=1&&x>=2],
    glaze:['翼の陰で休む','その場か隣で警戒を一つ解く',(x,y)=>x+Math.abs(y)<=1],
    souten:['風に乗る','斜めに１〜３歩',(x,y)=>x===Math.abs(y)&&x>0&&x<=3],
    goka:['足跡を追う','縦横に１歩と２〜４歩、角を曲がる',(x,y)=>Math.min(x,Math.abs(y))===1&&x*Math.abs(y)>=2&&x*Math.abs(y)<=4],
    yomi:['泡の抜け道','隠れ場所から別の隠れ場所へ',(x,y,brush,from)=>brush&&from&&(x||y)],
    phenix:['舞い上がる','静止から縦に４段以上、左右１歩まで',(x,y,brush,from,s)=>!s.moveStreak&&x<=1&&Math.abs(y)>=4]
  };
  const ids=Object.keys(routes);
  const known=(s,id)=>s.report&&!!s.lookout&&id!==s.d.id&&Object.hasOwn(routes,id)&&
    typeof shinganScouted==='function'&&shinganScouted(id);
  const relay=s=>s.relayReady&&s.glimpse&&s.aided&&!s.firstGuide;
  function legal(s,id,c,r){
    if(s.over||s.talk||(s.aided&&(!relay(s)||id===s.aided))||s.loss||s.reached||!known(s,id)||!Number.isInteger(c)||!Number.isInteger(r))return false;
    const cell=_stalkCell(c,r,s);
    if(cell==='R'||(s.drg.c===c&&s.drg.r===r))return false;
    // 交代した仲間は近くまで。最後は自分で顔の向きと足音を読む。
    if(relay(s)&&r===s.drg.r&&Math.abs(c-s.drg.c)===1)return false;
    const x=Math.abs(c-s.mimi.c),y=r-s.mimi.r;
    if(!routes[id][2](x,y,cell==='B',_stalkCell(s.mimi.c,s.mimi.r,s)==='B',s))return false;
    if(id==='glaze'&&(!s.alarm||r===s.drg.r&&Math.abs(c-s.drg.c)===1))return false;
    return true;
  }
  function options(s,id){
    const moves=[];
    for(let r=0;r<STALK_ROWS;r++)for(let c=0;c<STALK_COLS;c++){
      if(!legal(s,id,c,r))continue;
      const next=stalkStep(s,c-s.mimi.c,r-s.mimi.r,id);
      if(next&&!next.loss&&!next.cause)moves.push(next);
    }
    return moves;
  }
  const name=id=>commentaryName(id);
  function sprite(id){
    const im=el('img','');im.alt='';im.src='images/dragons/'+id+'.png';return im;
  }
  function animate(s,start){
    const board=document.querySelector('.sk-field .stalk-board');
    if(!board||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const helper=sprite(s.aided);
    helper.className='guide5-hop';board.append(helper);
    const dx=s.mimi.c-start.c,dy=s.mimi.r-start.r;
    const at=u=>({left:(start.c+.5+dx*u)*100/STALK_COLS+'%',top:(start.r+.55+dy*u)*100/STALK_ROWS+'%'});
    const look=dx<0?'scaleX(-1)':'';
    const animation=helper.animate([
      {...at(0),transform:'translate(-50%,-50%) scale(.55) '+look,opacity:.6},
      {...at(.6),transform:'translate(-50%,-120%) '+look,opacity:1},
      {...at(1),transform:'translate(-50%,-105%) '+look,opacity:1,offset:.8},
      {...at(1),transform:'translate(-50%,-130%) scale(.88) '+look,opacity:0}
    ],{duration:670,easing:'ease-out'});
    animation.onfinish=()=>helper.remove();
    const mimi=board.querySelector('.stalk-mimi');
    mimi.getAnimations().forEach(a=>a.cancel());
    mimi.animate([at(0),at(1)],{duration:330,delay:90,easing:'ease-in-out',fill:'backwards'});
  }
  // 指を戻せば取り消し。勝手に迂回せず、指が通った道だけ、一歩ずつ同じ規則で読む。
  function trace(path,c,r){
    const last=path.at(-1);
    if(!last?.lookout||last.talk||last.over||!Number.isInteger(c)||!Number.isInteger(r)||
      c<0||r<0||c>=STALK_COLS||r>=STALK_ROWS)return false;
    const start=last.mimi;
    if(c===start.c&&r===start.r)return true;
    const back=path.at(-2)?.mimi;
    if(back&&back.c===c&&back.r===r){path.pop();return true;}
    if(last.reached||last.cause||last.loss)return false;
    const dx=c-start.c,dy=r-start.r;
    if(Math.abs(dx)+Math.abs(dy)!==1)return false;
    const to=stalkStep(last,dx,dy);
    if(!to)return false;
    path.push(to);return true;
  }
  // 「道を試す」は指を置き続けられないときにも使える下見。
  // 本番の状態・取材フィルムには触れず、確定した一手ずつを stalkAct へ渡す。
  const drafts=new WeakMap();
  const marks={front:'顔の前だ。反対側の♡へ',sight:'目が合う。手前で待ってみよう',
    sound:'足音に気づく。間にひと休み',sweep:'見回すよ。物かげへ'};
  function drawWalk(board,wrap,s){
    const at=board.querySelector('.stalk-cell[data-c="'+s.mimi.c+'"][data-r="'+s.mimi.r+'"]');
    const note=wrap.querySelector('.stalk-status');
    at.classList.add('guide5-here');
    const bounds=()=>board.getBoundingClientRect();
    let path,box,ink,tag,prior,pointer,x,y,ok;
    let warning=null,restoreTimer,testing=false;
    const dock=_stalkGround(s)==='dock';
    const block=dock?'木箱':'岩';
    const trial=el('button','guide5-try','道を試す');
    trial.type='button';
    trial.onclick=()=>openDraft();
    const foot=wrap.querySelector('.stalk-foot');
    foot.insertBefore(trial,foot.querySelector('.stalk-wait'));
    const pad=el('div','guide5-draft');
    pad.setAttribute('role','group');
    pad.setAttribute('aria-label','道の下見');
    const message=el('small','guide5-prediction');
    message.role='status';
    function action(cls,title,run){
      const b=el('button','guide5-'+cls,title);
      b.type='button';b.onclick=run;pad.append(b);
      return b;
    }
    const close=action('cancel-draft','やめる',()=>{reset();trial.focus({preventScroll:true})});
    const undo=action('back','１手戻す',()=>{if(path.length>1){path.pop();preview()}});
    const pause=action('pause','待つ',()=>advance(0,0));
    const walk=action('walk','進む',()=>{if(!walk.disabled){reset();travel()}});
    pad.append(message);
    function advance(dx,dy){
      const last=path.at(-1);
      if(last.reached||last.cause||last.loss)return;
      const to=stalkStep(last,dx,dy);
      if(!to){
        const c=last.mimi.c+dx,r=last.mimi.r+dy;
        message.textContent=c<0||r<0||c>=STALK_COLS||r>=STALK_ROWS?'この先は行き止まり':
          _stalkCell(c,r,s)==='R'?block+'は通れない。陰なら隠れられる':'横の♡から話そう';
        return;
      }
      path.push(to);root.Sfx?.play('tick');preview();
    }
    function openDraft(target){
      if(testing||s!==_stalk||pointer!=null||!board.isConnected||board.classList.contains('guide5-planning'))return;
      testing=true;
      board.after(pad);
      board.classList.add('guide5-trial');
      drafts.set(s,e=>{
        const key=e.key;
        if(key==='Escape'){close.click();return true}
        if(key===' '&&pad.contains(e.target))return false;
        if(key==='Backspace')undo.click();
        else if(key===' ')pause.click();
        else if(key==='ArrowLeft')advance(-1,0);
        else if(key==='ArrowRight')advance(1,0);
        else if(key==='ArrowUp')advance(0,-1);
        else if(key==='ArrowDown')advance(0,1);
        else return false;
        e.preventDefault();return true;
      });
      begin();
      if(target)note.textContent=target+'まで、ミミの隣から１マスずつ';
      if(document.activeElement===trial)close.focus({preventScroll:true});
      if(pad.getBoundingClientRect().bottom>innerHeight)pad.scrollIntoView({block:'nearest'});
    }
    function updateTrial(next,failed){
      const turns=path.length-1,stop=next.reached||failed;
      undo.disabled=!turns;
      pause.disabled=!!stop;
      walk.disabled=!turns||!!failed;
      walk.textContent=turns?turns+'手進む':'進む';
      const wait=!stop&&stalkStep(next,0,0);
      pause.classList.toggle('guide5-risk',!!(wait?.cause||wait?.loss));
      pause.textContent=wait?.cause?'待つ ！':'待つ';
      const shot=next.glimpse&&!s.glimpse;
      board.classList.toggle('guide5-taken',!!shot);
      message.textContent=failed?(marks[next.cause]||'手数が足りない')+'　›　１手戻す':
        next.reached?(s.outing?(next.glimpse?'写真を持って合流できる':'写真がまだ。カメラに寄ってみよう'):next.glimpse?'写真の話ができる！':'写真を撮らずに話せる'):
        turns?((shot?'撮影できる　／　':'')+'残り'+(STALK_TURNS-next.turn)+'手　· 安全　！ 見つかる'):'進むまで、何度でも引き直せるよ';
      note.textContent='下見　'+(!turns?'ミミの隣から１マスずつ':failed?(next.cause?'ここで見つかる！':'手数切れ'):next.reached?'♡に届いた！':next.motion||'顔の向きを見よう');
      for(const cell of board.querySelectorAll('.stalk-cell')){
        const dx=+cell.dataset.c-next.mimi.c,dy=+cell.dataset.r-next.mimi.r;
        const t=!stop&&Math.abs(dx)+Math.abs(dy)===1&&stalkStep(next,dx,dy);
        if(t)cell.dataset.guide=t.cause||t.loss?'！':t.reached?'♡':'·';
        else delete cell.dataset.guide;
      }
    }
    function clearHint(){
      clearTimeout(restoreTimer);
      if(warning){
        warning.cell?.classList.remove('guide5-rejected');
        if(note.textContent===warning.tip)note.innerHTML=prior;
        warning=null;
      }
    }
    function rejected(){
      clearHint();
      const stop=path.at(-1),at=stop.mimi;
      const cell=board.querySelector('.stalk-cell[data-c="'+at.c+'"][data-r="'+at.r+'"]');
      const tip=stop.loss?'足あとが足りない。仲間の力を借りよう。':stop.cause?
        (path.length===2?'その一歩で見つかる。別の道をなぞろう。':(path.length-1)+'歩目で見つかる。手前で止まってみよう。'):'そこは通れない。縦か横にひとマスずつ。';
      note.textContent=tip;
      if(stop.cause||stop.loss)cell?.classList.add('guide5-rejected');
      warning={cell,tip};
      restoreTimer=setTimeout(clearHint,2500);
    }
    function preview(){
      const next=path.at(-1),m=next.mimi,dragon=next.drg;
      const failed=!ok||next.cause||next.loss;
      ink.setAttribute('points',path.map(t=>[t.mimi.c*10+5,t.mimi.r*10+5].join(',')).join(' '));
      tag.style.left=(m.c+.5)*100/STALK_COLS+'%';tag.style.top=(m.r+.5)*100/STALK_ROWS+'%';
      tag.hidden=path.length===1;
      tag.textContent=failed?'！':next.reached?'♡':String(path.length-1);
      board.classList.toggle('guide5-block',!!failed);
      const shadow=board.querySelector('.guide5-echo');
      shadow.style.left=(dragon.c+.5)*100/STALK_COLS+'%';
      shadow.style.top=(dragon.r+.62)*100/STALK_ROWS+'%';
      shadow.classList.toggle('flip',dragon.dir===1);
      shadow.hidden=dragon.c===s.drg.c&&dragon.r===s.drg.r&&dragon.dir===s.drg.dir;
      board.classList.toggle('guide5-shift',!shadow.hidden);
      for(const cell of board.querySelectorAll('.stalk-cell')){
        const c=Number(cell.dataset.c),r=Number(cell.dataset.r);
        const seen=_stalkSight(next,c,r)==='vis',side=r===dragon.r&&Math.abs(c-dragon.c)===1;
        cell.classList.toggle('guide5-seen',seen);
        cell.classList.toggle('guide5-heart',!seen&&side&&_stalkCell(c,r,next)!=='R'&&!next.reached);
      }
      note.textContent=failed?(next.cause?'見つかる！':next.loss?'足あとが足りない':'通れないよ')+'　指を戻して引き直そう':
        path.length===1?'行きたいマスまでなぞろう':
        (path.length-1)+'歩　'+(next.glimpse&&!s.glimpse?'撮影！　':'')+(next.reached?(s.outing?'合流！':'話せる！'):next.motion||'離すと歩く');
      if(testing)updateTrial(next,failed);
    }
    function begin(){
      // 原因は「直前に見つかった一歩」のもの。残りの警戒と手数は持ち越す。
      clearHint();prior=note.innerHTML;path=[s.cause?{...s,cause:null}:s];box=bounds();ok=true;
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('class','guide5-line');svg.setAttribute('viewBox','0 0 70 80');
      ink=document.createElementNS(svg.namespaceURI,'polyline');svg.append(ink);
      tag=el('span','guide5-tip-end');
      const shadow=board.querySelector('.stalk-drg-img').cloneNode();
      shadow.className='guide5-echo';
      board.classList.add('guide5-sketch');board.append(svg,tag,shadow);preview();
    }
    at.onpointerdown=e=>{
      if(testing||e.button!==0||!e.isPrimary||pointer!=null||board.classList.contains('guide5-planning'))return;
      pointer=e.pointerId;at.setPointerCapture(pointer);
      x=e.clientX;y=e.clientY;
      begin();
    };
    board.addEventListener('click',e=>{
      const cell=e.target.closest('.stalk-cell');
      if(!cell||board.classList.contains('guide5-planning')||s!==_stalk||pointer!=null)return;
      if(!testing&&cell.classList.contains('go'))return;
      e.stopPropagation();
      const c=+cell.dataset.c,r=+cell.dataset.r;
      if(testing){
        const m=path.at(-1).mimi;
        if(Math.abs(c-m.c)+Math.abs(r-m.r)===1)advance(c-m.c,r-m.r);
        else if(!pause.disabled)message.textContent='足あとから、上下左右のどれかに１歩ずつ';
        return;
      }
      if(cell===at&&path&&(!ok||path.length>1))return;
      if(_stalkCell(c,r,s)==='R'||(s.drg.c===c&&s.drg.r===r)){
        clearHint();prior=note.innerHTML;
        const tip=_stalkCell(c,r,s)==='R'?block+'は通れない。陰なら隠れられる':'横の♡まで回り込もう';
        cell.classList.add('guide5-rejected');
        note.textContent=tip;warning={cell,tip};
        restoreTimer=setTimeout(clearHint,2300);
      }else openDraft(cell===at?'':cell.querySelector('.sk-lens')?'カメラ':cell.classList.contains('goal')?'♡':'ここ');
    },true);
    at.oncontextmenu=e=>e.preventDefault();
    function track(e){
      if(pointer!==e.pointerId||!board.isConnected)return;
      const old=path.at(-1),valid=ok;
      // 補間は高速スワイプで飛ばした格子だけ。斜めの角を一手で通り抜けない。
      const n=Math.max(1,Math.ceil(Math.hypot(e.clientX-x,e.clientY-y)*28/box.width));
      for(let i=1;i<=n;i++){
        const c=Math.floor((x+(e.clientX-x)*i/n-box.left)*STALK_COLS/box.width);
        const r=Math.floor((y+(e.clientY-y)*i/n-box.top)*STALK_ROWS/box.height);
        ok=trace(path,c,r);
      }
      x=e.clientX;y=e.clientY;
      if(old!==path.at(-1)||valid!==ok)preview();
    }
    function reset(){
      testing=false;drafts.delete(s);pad.remove();
      board.classList.remove('guide5-trial','guide5-taken');
      for(const cell of board.querySelectorAll('[data-guide]'))delete cell.dataset.guide;
      note.innerHTML=prior;
      board.classList.remove('guide5-sketch','guide5-block','guide5-shift');
      for(const cell of board.querySelectorAll('.guide5-seen,.guide5-heart'))cell.classList.remove('guide5-seen','guide5-heart');
      ink.parentNode.remove();tag.remove();board.querySelector('.guide5-echo').remove();
    }
    function finish(e){
      if(pointer!==e.pointerId)return;
      const commit=e.type==='pointerup';
      if(commit)track(e);
      pointer=null;
      if(!board.isConnected)return;
      reset();
      if(!commit)return;
      if(!ok||path.at(-1).cause||path.at(-1).loss)return rejected();
      if(path.length>1)travel();
    }
    function travel(){
      const plan=path.slice(1);
      const pace=matchMedia('(prefers-reduced-motion: reduce)').matches?68:162;
      function go(expected){
        if(!plan.length||expected!==_stalk||state.ui.screen!=='scout'||!wrap.isConnected||
          document.hidden||document.querySelector('dialog[open],.navpop-ov,.guide5-layer,.guide5-sketch'))return;
        const step=plan.shift().mimi;
        const dx=step.c-expected.mimi.c,dy=step.r-expected.mimi.r;
        stalkAct(dx||dy?'move':'wait',dx,dy);
        const result=_stalk;
        if(result&&!result.over&&result!==expected&&plan.length)setTimeout(()=>go(result),pace);
      }
      go(s);
    }
    at.onpointermove=track;at.onpointerup=at.onpointercancel=at.onlostpointercapture=finish;
  }
  function mount(wrap,s){
    const clothes=typeof fifthStoryOutfit==='function'?fifthStoryOutfit(state.player):'jungle';
    const board=wrap.querySelector('.stalk-board');
    if(clothes==='dragonrobe'||clothes==='drajela')
      board.querySelector('.stalk-mimi').style.backgroundImage='url("images/story/late/rondo_walk_'+clothes+'.webp")';
    if(s.over)return;
    drawWalk(board,wrap,s);
    const friends=ids.filter(id=>known(s,id));
    const change=relay(s)&&friends.some(id=>id!==s.aided);
    if(!friends.length)return;
    const bar=el('div','guide5-strip'),tip=el('span','guide5-tip');
    tip.role='status';
    const row=el('div','guide5-team');
    bar.append(row,tip);board.after(bar);
    if(s.aided&&!change){
      bar.classList.add('guide5-done');
      if(s.firstGuide){row.classList.add('guide5-relay');row.append(sprite(s.firstGuide))}
      row.append(sprite(s.aided));
      tip.textContent=s.firstGuide?name(s.firstGuide)+' → '+name(s.aided)+'！':
        !s.glimpse&&friends.length>1?'青いカメラで別の仲間に交代！':name(s.aided)+'と、'+routes[s.aided][0]+'！';
      return;
    }
    const foot=wrap.querySelector('.stalk-wait');
    const note=wrap.querySelector('.stalk-status'),original=note.innerHTML;
    // 同じ一手の候補をアイコンと盤面で共有。移動後は盤面と一緒に作り直す。
    const plans=new Map();
    let choice=null;
    function select(id){
      choice=id;
      board.querySelector('.guide5-layer')?.remove();
      board.classList.toggle('guide5-planning',!!id);
      for(const b of row.children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
      foot.disabled=!!id;
      if(!id){
        tip.textContent=change?name(s.aided)+'から交代！　最後の一歩はミミで':friends.length>1&&!s.glimpse?'顔を押すと近道　撮影で交代':'仲間の顔を押して近道を探す';note.innerHTML=original;return;
      }
      const moves=plans.get(id);
      tip.textContent=name(id)+'　'+routes[id][0]+(moves.length?'　／　金色へ':'');
      note.replaceChildren(el('span','guide5-rule',routes[id][1]));
      const layer=el('div','guide5-layer');
      board.append(layer);
      const cancel=el('button','guide5-cancel','戻る');
      cancel.onclick=()=>select(null);note.append(cancel);
      layer.onclick=e=>{if(e.target===layer)select(null)};
      if(!moves.length){
        const line=id==='glaze'&&!s.alarm?'まだ見つかっていないよ':id==='yomi'?'隠れてから呼ぼう':id==='phenix'&&s.moveStreak?'一度じっとしてみよう':'今は安全な道がないよ';
        tip.textContent=line;
      }
      for(const t of moves){
        const {c,r}=t.mimi,shot=t.glimpse&&!s.glimpse;
        const b=el('button','guide5-go',t.reached?'♡':shot?_skGi('📷','camera'):'◆');
        b.dataset.c=c;b.dataset.r=r;
        b.style.left=(c+.5)*100/STALK_COLS+'%';b.style.top=(r+.5)*100/STALK_ROWS+'%';
        b.setAttribute('aria-label',name(id)+'と '+(r+1)+'行'+(c+1)+'列へ'+(shot?' 写真':'')+(t.reached?' 話しかける':''));
        b.onclick=()=>{
          if(_stalk!==s||state.ui.screen!=='scout'||choice!==id||!b.isConnected)return;
          stalkAct('move',c-s.mimi.c,r-s.mimi.r,id);
        };
        layer.append(b);
      }
    }
    for(const id of friends){
      if(change&&id===s.aided)continue;
      const b=el('button','guide5-pal');
      b.append(sprite(id));b.dataset.id=id;
      const moves=options(s,id);
      plans.set(id,moves);
      const snap=!s.glimpse&&moves.some(m=>m.glimpse);
      const heart=moves.some(m=>m.reached);
      const hint=snap?'撮影地点に届く':heart?'話しかけられる':'';
      if(hint){
        const tag=el('i','guide5-reach',snap?'◎':'♥');
        tag.setAttribute('aria-hidden','true');b.append(tag);
      }
      b.classList.toggle('guide5-rest',!moves.length);
      b.setAttribute('aria-label',name(id)+'　'+routes[id][0]+(hint?'　'+hint:''));
      b.onclick=()=>{root.Sfx?.play('tick');select(choice===id?null:id)};
      row.append(b);
    }
    select(null);
  }
  function keys(s,e){
    if(!s.report||!s.lookout)return false;
    if(drafts.has(s)){drafts.get(s)(e);return true}
    if(e.key===' '&&e.target.closest?.('.sk-field button'))return true;
    if(s.aided&&!relay(s))return false;
    const layer=document.querySelector('.sk-field .guide5-layer');
    if(e.key==='Escape'&&layer){layer.click();return true}
    if(/^[1-7]$/.test(e.key)){
      const b=document.querySelectorAll('.sk-field .guide5-pal')[+e.key-1];
      if(b){b.click();return true}
    }
    if(layer&&(e.key.startsWith('Arrow')||e.key===' ')){
      e.preventDefault();
      const moves=[...layer.querySelectorAll('button')];
      const current=moves.indexOf(document.activeElement);
      const back=e.key==='ArrowUp'||e.key==='ArrowLeft';
      moves[current<0?0:(current+moves.length+(back?-1:1))%moves.length]?.focus();
      return true;
    }
    return false;
  }
  root.ScoutTrail={ids,known,legal,options,routes,mount,keys,animate,trace};
})(window);
