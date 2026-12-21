// 竜舎での寄り道。撮影を見送っても中継カメラを選び、通常どおり島に戻れる。
(function(root){
  'use strict';
  const P=root.StableParade,V=root.StableParadeView;
  const available=()=>typeof chapterRead==='function'&&chapterRead('5')&&shinganAllScouted();
  const name=i=>commentaryName(P.ids[i]);
  const stored=p=>P.read(p?.paradePhoto);
  let conflict=false;
  addEventListener('storage',event=>{
    if(!root.chapter5Preview&&typeof SAVE_KEY!=='undefined'&&(event.key===SAVE_KEY||event.key===null))conflict=true;
  });
  function save(p,shot){
    const clean=P.read(shot);
    if(conflict||state.player!==p||!clean)return false;
    const old=p.paradePhoto;
    p.paradePhoto=clean;
    if(saveGame())return true;
    if(old===undefined)delete p.paradePhoto;else p.paradePhoto=old;
    return false;
  }
  function button(parent,cls,text,on){
    const b=el('button',cls,text);b.type='button';b.onclick=on;parent.append(b);
    return b;
  }
  // 投稿は撮影時の並びと身振りを固定。手帖の写真を撮り直しても投稿の中の八頭は動かない。
  function photos(){
    const shot=available()&&stored(state.player);
    if(!shot)return [];
    return [{img:V.art,ref:{kind:'parade',id:'garden',shot},
      cap:'ポロのあとに、'+name(shot.heads[1])+'、'+name(shot.heads[2])+'……気づいたら八頭で大行進ですっ！'}];
  }
  function subject(ref,img,publishing){
    if(ref?.kind!=='parade'||ref.id!=='garden'||img!==V.art)return null;
    const shot=P.read(ref.shot);
    if(!shot||publishing&&(conflict||!available()||JSON.stringify(shot)!==JSON.stringify(stored(state.player))))return null;
    return {kind:'parade',id:'garden',name:'八頭の記念写真',shot};
  }
  function reply(ref){
    const shot=P.read(ref.shot);
    if(!shot)return null;
    const first=name(shot.heads[1]),last=name(shot.heads.at(-1));
    return {by:'竜舎の餌番',ic:'📷',back:first+'がポロの後ろについたとき、餌の時間かと思ったよ。'+last+'まで一緒になってさ。みんなで何周した？'};
  }
  const prints=new Map(),waiting=new WeakMap();
  let studio;
  function develop(shot){
    const key=JSON.stringify(shot);
    if(prints.has(key))return prints.get(key);
    const view=studio||(studio=V.make());
    const work=new Promise(resolve=>{
      let tries=0;
      function draw(){
        if(!view.ready()&&++tries<120)return setTimeout(draw,50);
        if(!view.decoded()){prints.delete(key);resolve(null);return}
        const paper=document.createElement('canvas');
        paper.width=720;paper.height=900;
        try{
          view.paint(paper,shot.poses);
          resolve(paper.toDataURL('image/webp',.95));
        }catch(_){prints.delete(key);resolve(null)}
        finally{paper.width=1}
      }
      queueMicrotask(draw);
    });
    if(prints.size>=4)prints.delete(prints.keys().next().value);
    prints.set(key,work);
    return work;
  }
  function crop(node,ref){
    waiting.delete(node);
    if(node.dataset.parade){
      node.style.aspectRatio='';delete node.dataset.parade;
    }
    const shot=ref?.kind==='parade'&&ref.id==='garden'&&P.read(ref.shot);
    if(!shot)return false;
    const img=node.tagName==='IMG';
    node.dataset.parade='loading';waiting.set(node,shot);
    if(img){
      node.parentElement.style.aspectRatio='4/5';node.alt='竜舎の庭で撮った八頭の記念写真';
    }else{
      if(node.classList.contains('ig-cp-prev'))node.style.aspectRatio='4/5';
      node.style.backgroundSize='contain';node.style.backgroundPosition='center';
    }
    develop(shot).then(src=>{
      if(waiting.get(node)!==shot)return;
      if(!src){node.dataset.parade='error';return}
      if(img)node.src=src;else node.style.backgroundImage='url("'+src+'")';
      node.dataset.parade='ready';
    });
    return true;
  }
  function open(p=state.player,refresh=()=>{}){
    if(!available()||p!==state.player||document.querySelector('.pd-scene'))return;
    const dlg=el('dialog','pd-scene'),head=el('header',''),board=el('div','pd-camera'),canvas=el('canvas','');
    const tip=el('div','pd-tip'),controls=el('div','pd-controls'),score=el('b','');
    const strip=el('div','pd-strip'),footer=el('div','pd-ctrl');
    const photos=Object.keys(root.ScoutField?.album(p)||{});
    dlg.setAttribute('aria-label','竜舎の庭で、八頭の記念写真');
    head.append(score);button(head,'pd-close','閉じる',()=>dlg.close());
    canvas.width=P.W;canvas.height=P.H;
    canvas.tabIndex=0;canvas.setAttribute('aria-label','行きたい場所をなぞるか、下の竜を選んでポロを案内する');
    const spot=el('i','pd-focus');spot.setAttribute('aria-hidden','true');spot.hidden=true;
    board.append(canvas,spot);controls.append(strip,tip,footer);tip.role='status';
    dlg.append(head,board,controls);
    const view=V.make(),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
    const say=text=>{if(tip.textContent!==text)tip.textContent=text};
    let s,shot=stored(p),saved=!!shot,frame=0,last=0,spent=0,painted=-1,dirty=true;
    let pointer=null,drag=null,shown=false,stamp=0,held=false,previous=null,grid=false;
    let still=null,selected=-1;
    const busy=()=>!!shot||held;
    const tiles=[];
    function route(i){
      if(still&&!shot){selected=i;focus();canvas.focus({preventScroll:true});return}
      if(busy()||s.finished)return;
      const a=s.actors[i];
      P.aim(s,a.x,a.y,true);
      dirty=true;
    }
    for(let i=0;i<8;i++){
      const b=button(strip,'pd-pal','',()=>route(i));
      b.dataset.id=P.ids[i];b.setAttribute('aria-label',name(i)+'を呼ぶ');
      const im=el('img','');im.alt='';im.src='images/dragons/'+P.ids[i]+'.png';
      b.append(im,el('i','','✓'));tiles.push(b);
    }
    function mark(){
      for(let i=0;i<tiles.length;i++){
        const b=tiles[i],done=s.heads.includes(i);
        b.hidden=!i;b.classList.remove('pd-blocked');
        b.setAttribute('aria-label',name(i)+(done?'　合流':'を呼ぶ'));
        b.setAttribute('aria-pressed',String(done));b.disabled=done;
      }
      score.textContent='ポロの大行進　'+s.heads.length+' / 8';
    }
    function release(){
      still=null;selected=-1;pointer=null;drag=null;held=false;dirty=true;
      spot.hidden=true;strip.inert=false;strip.classList.remove('pd-tuning');
      canvas.setAttribute('aria-label','行きたい場所をなぞるか、下の竜を選んでポロを案内する');
    }
    function focus(quiet=false){
      if(!still)return;
      const ok=P.count(still);
      const missing=P.ids.findIndex((_,i)=>!ok.includes(i));
      for(let i=0;i<tiles.length;i++){
        const b=tiles[i],blocked=!ok.includes(i);
        b.hidden=false;b.disabled=false;b.classList.toggle('pd-blocked',blocked);
        b.setAttribute('aria-label',name(i)+(blocked?'　顔が隠れている':'')+'を動かす');
        b.setAttribute('aria-pressed',String(selected===i));
      }
      score.textContent='顔が見える子　'+ok.length+' / 8';
      spot.hidden=selected<0;
      if(selected>=0){
        const [x,y]=still[selected];
        spot.style.left=x/P.W*100+'%';spot.style.top=y/P.H*100+'%';
        spot.style.width=P.cast[selected][3]/P.W*109+'%';
        spot.classList.toggle('pd-missing',!ok.includes(selected));
      }
      if(quiet)return;
      if(missing>=0&&selected===missing)say(name(missing)+'の顔が隠れたよ。空いた所をタップして動かそう。');
      else if(selected>=0)say(name(selected)+(selected===6?'は地面を歩くよ。下のほうへ。':'を動かす場所をタップ。本人を押すとくるり。'));
      else say('動かしたい子を選んで、空いた所にタップ。');
    }
    function hold(frame,who=-1){
      still=frame.map(row=>row.slice());previous=still;selected=who;
      pointer=null;drag=null;held=true;dirty=true;
      strip.hidden=false;strip.inert=false;strip.classList.add('pd-tuning');
      canvas.setAttribute('aria-label','竜を動かす。数字の０〜７で選び、矢印で移動、Ｒで向きを変える。スペースで撮影');
      focus();actions();canvas.focus({preventScroll:true});
    }
    function finishMove(){
      const ok=P.count(still);
      selected=P.ids.findIndex((_,j)=>!ok.includes(j));
      focus();
      if(selected<0)say('みんなの顔が見えますっ！　今のうちに一枚。');
    }
    function again(){
      release();s=P.create(photos);shot=null;shown=false;saved=false;pointer=null;dirty=true;previous=null;
      stamp=0;grid=false;held=false;strip.hidden=false;strip.inert=false;
      say('庭をなぞるとポロが飛ぶよ。七頭のそばを通ろう！');
      mark();actions();canvas.focus({preventScroll:true});
    }
    function pose(){
      if(shot||s.heads.length!==8)return;
      release();mark();s.finished=true;s.moves=[];grid=true;stamp=0;held=false;pointer=null;
      for(const a of s.actors)a.placed=false;
      say('好きな場所に動かせます。タップでくるり。');
      root.Sfx?.play('standBell');dirty=true;
      actions();
    }
    function snap(){
      // シャッターが切られた時、実際に表示していた一枚を使う。
      if(shot||s.heads.length!==8||!previous)return;
      const next=P.read({v:1,heads:s.heads,poses:previous});
      if(!next){
        const ok=P.count(previous);
        const missing=P.ids.findIndex((id,i)=>!ok.includes(i));
        hold(previous,missing);
        root.Sfx?.play('tick');return;
      }
      release();shot=next;pointer=null;saved=false;shown=false;dirty=true;
      root.Sfx?.play('journalPhoto');
      if(!reduce)board.animate([{filter:'brightness(2.1)'},{filter:'brightness(1)'}],{duration:300});
      actions();
    }
    function commit(){
      if(saved||!shot)return;
      if(!save(p,shot)){
        say(conflict?'別の画面のセーブを読み直してください。':'まだ保存できません。空き容量を確認して、もう一度。');
        return;
      }
      saved=true;refresh();root.Sfx?.play('unfold');actions();
    }
    function actions(){
      footer.replaceChildren();
      if(shot){
        score.textContent=saved?'竜舎の庭で　／　記念写真':'八頭、いっしょに写った！';
        strip.hidden=true;
        say(saved?'ポロが最初に呼んだのは、'+name(shot.heads[1])+'。':stored(p)?'手帖に残すと、前の写真と入れ替わります。':'手帖に残すと、竜舎でいつでも見返せます。');
        if(!saved)button(footer,'pd-main pd-keep','手帖に残す',commit);
        button(footer,'pd-print','画像を保存',()=>V.print(view,shot)).disabled=!view.decoded();
        if(saved&&typeof _igCompose==='function'&&typeof broadcastOn==='function'&&broadcastOn()){
          button(footer,'pd-share','投稿する',()=>_igCompose({parade:true,host:dlg,beforePost:()=>{
            return state.player===p&&dlg.open&&!conflict;
          },afterPost:()=>dlg.close()}));
        }
        if(saved)button(footer,'pd-reset','また集める',again);
        else button(footer,'pd-retake','撮り直す',()=>{const old=shot;shot=null;hold(old.poses)});
        return;
      }
      if(s.heads.length===8){
        button(footer,'pd-main pd-snap','写真を撮る',snap).disabled=!view.decoded();
        if(!s.finished||still)button(footer,'pd-align','集合！',pose);
        else button(footer,'pd-run','また走る',()=>{
          s.finished=false;grid=false;s.moves=[];held=false;dirty=true;
          say('庭を大きく回ると、行進が撮れるよ。');actions();
        });
      }else button(footer,'pd-reset','はじめから',again);
      button(footer,'pd-pause',held?(still?'動きに戻る':'続ける'):s.heads.length===8?'止めて調整':'一時停止',()=>{
        if(still){
          release();mark();
          say(s.finished?'好きな場所に動かせます。タップでくるり。':'行進の続き！　止めてから一頭ずつ動かせるよ。');
        }else if(!held&&s.heads.length===8&&previous){
          const ok=P.count(previous);
          return hold(previous,P.ids.findIndex((_,j)=>!ok.includes(j)));
        }else{held=!held;strip.inert=held}
        last=performance.now();pointer=null;actions();canvas.focus({preventScroll:true});
      });
    }
    function arrived(a){
      mark();root.Sfx?.play('fieldBell',a.tone);
      const left=8-s.heads.length;
      if(left){
        say(left===1?'あとは'+name(P.ids.findIndex((_,i)=>!s.heads.includes(i)))+'！':
          name(P.ids.indexOf(a.id))+(a.familiar?'、撮影の時のこと覚えてる？':'がついてきた！'));
      }else{
        say('八頭の行進！　好きな瞬間にシャッターを。');
        actions();
      }
    }
    function loop(now){
      if(!dlg.open||!dlg.isConnected||p!==state.player){if(dlg.open)dlg.close();return}
      frame=requestAnimationFrame(loop);
      const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
      if(document.hidden)return;
      if(!shown&&view.decoded()){
        const key=footer.querySelector('.pd-print,.pd-snap');if(key)key.disabled=false;
        shown=!!view.ready();dirty=true;
      }
      if(!dirty&&shown&&(busy()||reduce&&(grid&&stamp>62||!grid&&!s.moves.length&&stamp>78)))return;
      if(!busy()){
        spent+=dt*P.Hz;
        while(spent>=1){
          if(grid){P.formation(s,.12);s.i++}
          else{
            const a=P.advance(s);
            if(a)arrived(a);
          }
          stamp=s.moves.length?0:stamp+1;
          spent--;
        }
      }
      if(!dirty&&now-painted<(busy()?125:1000/(s.moves.length||stamp<58?40:23)))return;
      previous=shot?.poses||still||P.pose(s);
      view.paint(canvas,previous,shot||still?null:s);
      dirty=false;painted=now;
    }
    function arrange(e,start){
      const b=canvas.getBoundingClientRect();
      const x=(e.clientX-b.left)*P.W/b.width,y=(e.clientY-b.top)*P.H/b.height;
      if(start){
        drag=null;
        let best=1;
        previous?.forEach(([u,v],i)=>{
          const d=Math.hypot((x-u)/(P.cast[i][3]*.58),(y-v)/85);
          if(d>best)return;
          best=d;drag={i,x,y,dx:u-x,dy:(still?v:s.actors[i].y)-y};
        });
        if(still){
          if(drag)selected=drag.i;
          else if(selected>=0)drag={i:selected,x,y,dx:0,dy:0,target:true};
          focus(true);
        }
      }else if(drag&&Math.hypot(x-drag.x,y-drag.y)>9)drag.moved=true;
      if(drag?.moved){
        if(still){
          P.adjust(still,drag.i,x+drag.dx,y+drag.dy);dirty=true;focus(true);return;
        }
        P.place(s,drag.i,x+drag.dx,y+drag.dy);dirty=true;
        say(name(drag.i)+(drag.i===6?'は地面を歩くよ。':'、こっちですっ！'));
      }
    }
    function trace(e,start){
      if(still||s.finished)return arrange(e,start);
      const b=canvas.getBoundingClientRect();
      if(P.aim(s,(e.clientX-b.left)*P.W/b.width,(e.clientY-b.top)*P.H/b.height,start)){
        dirty=true;stamp=0;
      }
    }
    canvas.onpointerdown=e=>{
      if((busy()&&!still)||pointer!==null||e.button!==0)return;
      pointer=e.pointerId;canvas.setPointerCapture(pointer);trace(e,true);
    };
    canvas.onpointermove=e=>{if(pointer===e.pointerId)trace(e,false)};
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      if(pointer!==e.pointerId)return;
      if(still&&drag){
        if(!drag.moved&&e.type==='pointerup')P.adjust(still,drag.i,drag.x,drag.y,!drag.target);
        dirty=true;finishMove();
      }else if(s.finished&&drag&&!drag.moved&&e.type==='pointerup'){
        P.place(s,drag.i,0,0,true);dirty=true;root.Sfx?.play('fieldBell',P.cast[drag.i][4]);
      }
      pointer=null;drag=null;
    };
    dlg.addEventListener('keydown',e=>{
      if(shot)return;
      if(still&&selected>=0){
        const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
        const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
        const turn=e.key==='r'||e.key==='R';
        if(dx||dy||turn){
          e.preventDefault();const [x,y]=still[selected],step=e.shiftKey?4:24;
          P.adjust(still,selected,x+dx*step,y+dy*step,turn);dirty=true;focus();return;
        }
      }
      if(e.repeat)return;
      if(/^[1-7]$/.test(e.key)||still&&e.key==='0'){route(+e.key);return}
      if(e.key===' '&&e.target===canvas){
        e.preventDefault();if(s.heads.length===8)snap();else footer.querySelector('.pd-pause')?.click();
      }
    });
    document.body.append(dlg);dlg.showModal();
    if(shot)actions();else again();
    frame=requestAnimationFrame(loop);
    dlg.onclose=()=>{cancelAnimationFrame(frame);canvas.width=1;dlg.remove()};
  }
  function offer(host,p){
    if(!available())return;
    const enter=button(host,'pd-enter','',()=>open(p,refresh));
    const refresh=()=>{
      enter.replaceChildren();
      const im=el('img','');im.src='images/dragons/poro.png';im.alt='';
      const label=el('span','');
      label.append(el('small','','竜舎の庭　／　ポロの大行進'),el('b','',stored(p)?'手帖の記念写真を見る':'八頭で記念写真を撮ろう'));
      enter.append(im,label,el('strong','','›'));
    };
    refresh();
  }
  root.StableParadeUI={open,offer,stored,available,photos,subject,reply,crop};
})(window);
