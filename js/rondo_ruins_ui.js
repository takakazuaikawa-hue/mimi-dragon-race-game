(function(root){
  'use strict';
  const G=root.RondoRuins;
  const sound=(k,p=1)=>root.Sfx?.play(k,p);
  const el=(tag,cls,text)=>{
    const n=document.createElement(tag);n.className=cls;
    if(text)n.textContent=text;return n;
  };
  function button(host,label,fn,cls=''){
    const b=el('button',cls,label);b.type='button';b.onclick=fn;host.append(b);return b;
  }
  function sketch(i){
    const item=el('span','rd-sketch');
    item.setAttribute('role','img');item.setAttribute('aria-label',G.finds[i][0]);
    item.style.backgroundPosition=(i%3*50)+'% '+(Math.floor(i/3)*50)+'%';return item;
  }
  // 先に実際に行った一歩と比較する。巻き戻せるのは手帖内の写しだけ。
  function compareTurn(actual,r){
    if(!actual||!r||actual.depth!==r.depth||actual.room.turn!==r.room.turn)return '';
    const delta=(label,n)=>label+(n>0?'＋':'−')+Math.abs(n);
    const diff=[];
    if(r.hp!==actual.hp)diff.push(delta('体力',r.hp-actual.hp));
    if(r.wind!==actual.wind)diff.push(delta('風',r.wind-actual.wind));
    if(!diff.length&&!!r.feather!==!!actual.feather)diff.push(r.feather?'次の飛行が無料':'無料の飛行を使った');
    if(!diff.length&&G.unlocked(r.room)!==G.unlocked(actual.room))return G.unlocked(r.room)?'今度は門が開いた':'この時点では門は閉じたまま';
    return diff.length?'本番との差　'+diff.join('　'):'';
  }
  function icon(id){
    const i={shell:0,pack:1,moss:2,lens:3,echo:4,swift:5,lamp:6,bell:7,plume:2,breeze:4,apple:1}[id];
    const v=el('span','rd-prize');
    if(['plume','breeze','apple'].includes(id))v.classList.add('rd-common');
    v.style.backgroundPosition=i%3*50+'% '+Math.floor(i/3)*50+'%';
    v.setAttribute('aria-hidden','true');return v;
  }
  const signs={
    sun:[0,'太陽','拾うと門が開く。最奥では片方をポロに任せられます。'],
    note:[3,'巻物','ここでスケッチ。途中で帰っても絵は残ります。'],
    fruit:[1,'木の実','体力が２回復。殻を１つ持ち歩いて、音で影を誘えます。'],
    gust:[2,'羽根','風が１回復。２層からは次の一歩で別の羽根へ飛べる。舟との競走は除く。'],
    windmill:[4,'風車','岸に近づいて風車をタップ。ポロが橋を下ろします。'],
    stone:[5,'石竜','「！」の次の一歩で赤い列を走ります。通り過ぎたら緑の追い風で遠くへ！'],
    shade:[7,'影','赤い足あとに注意。石竜の走る列に誘うと影が止まります。']
  };
  function mark(kind){
    const i=signs[kind][0],n=el('span','rd-prize rd-common');
    n.style.backgroundPosition=i%3*50+'% '+Math.floor(i/3)*50+'%';
    n.setAttribute('aria-hidden','true');return n;
  }
  function landscape(kind){
    const i=Object.keys(G.rooms).indexOf(kind),v=el('div','rd-land');
    v.dataset.room=kind;
    v.style.setProperty('--gx',i%3*50+'%');v.style.setProperty('--gy',Math.floor(i/3)*50+'%');
    v.setAttribute('aria-hidden','true');return v;
  }
  function headline(host,sectors){
    const places=sectors.map(({kind})=>G.rooms[kind][0]);
    const gap=G.ahead({sectors}),last=gap-(sectors[4].boat-sectors[4].mimi);
    const rides=sectors.filter(s=>s.fold).length;
    const sprint=sectors.map(s=>s.boat-s.mimi);
    const best=places[sprint.indexOf(Math.max(...sprint))];
    const card=el('article','rd-child-news');
    const art=el('img','rd-reporter');
    art.src='images/story/late/rondo_young_reporter.webp';
    art.alt='夕暮れの霧港で、赤い帽子の子が紙舟を横に置いて記事を描いている。';
    card.append(art,el('small','','きりみな通信　　絵と文　赤い帽子の子'),
      el('b','',gap===0?'ふたりの歩数、もう一回数えた！':last<0&&gap>0?'さいごの部屋で、ミミちゃんがぬいた！':
        last>0&&gap<0?'さいごに、ぼくの舟がぬいた！':Math.abs(gap)===1?'たった一歩の大レース！':gap>0?'ミミちゃんとポロの勝ち！':'赤い舟の勝ち！'),
      el('span','',rides>=3?'ぼくの舟の風に、'+rides+'回も乗ったよ。次はおばあちゃんにも教えよう。':
        Math.max(...sprint)>0?best+'は、ぼくの負け。あそこ、どうやって飛んだの？':'門に着いて、ふりむくと、まだミミちゃんとポロが走ってた。'));
    host.append(card);
  }
  function chaseTime(margin){
    return margin<0?'足あとが'+(-margin)+'歩先':margin>0?'足あとより'+margin+'歩早い':'ぎりぎり届く！';
  }
  function mount(host,options){
    const {pause,outfit,stats,persist,leave,success,calm}=options;
    const resources=root.RondoRuinsView.prepare(outfit);
    const world=el('section','rd-world'),head=el('div','rd-head'),stage=el('div','rd-stage');
    const horizon=el('div','rd-horizon');
    const foot=el('div','rd-foot'),bar=el('div','rd-bar'),msg=el('div','rd-say'),sheet=el('section','rd-sheet');
    const title=el('b','rd-title'),hp=el('span','rd-hp'),wind=el('span','rd-wind'),hint=el('span','rd-hint');
    head.append(title,hp,hint,wind);msg.setAttribute('aria-live','polite');
    const liveScore=el('div','rd-live-score');
    liveScore.hidden=true;head.append(liveScore);
    const flyBtn=button(bar,'ポロで飛ぶ',toggle,'rd-fly');
    const holdBtn=button(bar,'１歩待つ',()=>{if(!idle())return;stop();act(run.room.player,false)});
    const planBtn=button(bar,'下見',()=>{if(idle())plan()},'rd-predict');
    const bookBtn=button(bar,'手帖',()=>book());
    const lureBtn=button(bar,'誘う',startLure,'rd-lure');
    lureBtn.prepend(mark('fruit'));lureBtn.hidden=true;
    lureBtn.setAttribute('aria-label','木の実の殻で影を誘う');
    bar.insertBefore(lureBtn,bookBtn);
    const casting=el('div','rd-casting');
    casting.hidden=true;
    const throwBtn=button(casting,'殻を投げる',throwHusk,'rd-confirm');
    button(casting,'やめる',cancelPlan);
    let aiming=false,cast=-1;
    const strip=el('div','rd-plan');
    strip.hidden=true;
    const depart=button(strip,'走る',follow,'ro-primary');
    const delayBtn=button(strip,'出発をずらす',delay);
    const leap=button(strip,'飛ぶ',pickLaunch,'rd-leap');
    button(strip,'戻る',cancelPlan);
    let sketching=null,takeoffs=[],alternates=[],afterSketch=null;
    const flash=el('div','rd-effects');
    flash.hidden=true;
    foot.append(msg,bar,strip,casting);
    const outlook=el('aside','rd-outlook');
    world.append(horizon,head,stage,outlook,foot,sheet);host.append(world);
    let run=null,view=null,route=[],focus=-1,air=false,busy=false,dead=false,timer=0,mode='',returnTo=null,ending=false;
    let chase=[],landing=-1;
    let warning=-1,warningGoal=-1,interrupted=null,shownRoom=null,pool=null,exitQueued=false,press=null;const history=G.stats(stats);
    const film=[];let replay=null,forecast=null,buffer=null;
    const direction={ArrowLeft:-1,a:-1,ArrowRight:1,d:1,ArrowUp:-G.W,w:-G.W,ArrowDown:G.W,s:G.W};
    const learned=()=>options.seram||!!(history.notes&(1<<G.sheetIndex('wing')));
    const wings=()=>options.seram?'セラムの風待ち':'渡り鳥の塔のスケッチ';
    const showAir=()=>view.aim([],focus,true,forecast?.size?{steps:[],forecast}:null);
    const idle=()=>!dead&&!pause()&&!busy&&sheet.hidden&&run?.phase==='play';
    const depth=()=>run?'第'+run.depth+'層　'+G.rooms[run.kind][0]:'ロンド元宮';
    const missing=()=>run.room.gem.filter(i=>run.room.markers[i]==='sun').length;
    function say(t,bad=false){msg.classList.toggle('rd-warn',bad);msg.textContent=t}
    const shields=s=>G.guardCount(s)?' '+'◇'.repeat(G.guardCount(s)):'';
    const effects={plume:'４歩飛行',bell:'石竜と影を止めた',breeze:'風 ＋１',echo:'次の飛行が無料',swift:'風 ＋１',moss:'ひびを渡った',shell:'転倒を防いだ',lens:'取材で回復'};
    let effectTimer;
    function signal(events){
      const keys=events.filter(t=>t.startsWith('used:')).map(t=>t.slice(5));
      if(!keys.length)return;
      clearTimeout(effectTimer);
      flash.replaceChildren();
      const combo=events.find(k=>k.startsWith('pair:'))?.slice(5);
      if(combo){
        const chip=el('span','rd-effect'),mate=G.pair(run,combo);
        chip.append(icon(combo),icon(mate.id),el('span','',mate.effect));flash.append(chip);
      }else for(const id of keys){
        const chip=el('span','rd-effect');
        chip.append(icon(id),el('span','',keys.length>1?effects[id]:G.gifts[id][0]+'　'+effects[id]));
        flash.append(chip);
      }
      flash.hidden=false;
      effectTimer=setTimeout(()=>{flash.hidden=true},1500);
    }
    function stop(){chase=[];landing=-1;afterSketch=null;dropTrial();buffer=null;aiming=false;cast=-1;casting.hidden=true;interrupted=null;forecast=null;takeoffs=[];sketching=null;alternates=[];strip.hidden=true;bar.hidden=false;route=[];focus=-1;air=false;warning=-1;view?.aim([],focus,false);flyBtn.setAttribute('aria-pressed','false')}
    function cover(on){
      sheet.hidden=!on;
      stage.inert=outlook.inert=foot.inert=on;
    }
    function mask(name,top,caption){
      buffer=null;flash.hidden=true;release();mode=name;sheet.className='rd-sheet rd-'+name;cover(true);
      const card=el('div','rd-panel');
      card.append(el('small','rd-overline',top),el('h2','',caption));
      sheet.replaceChildren(card);return card;
    }
    function hide(){
      mode='';cover(false);sheet.className='rd-sheet';sheet.replaceChildren();world.classList.remove('rd-cover');
      view?.surface.focus({preventScroll:true});
    }
    function records(card,summary=false){
      if(!history.attempts)return;
      const text='最深 '+history.deepest+' 層　／　取材 '+G.count(history.notes)+' 件'+(history.clears?'　／　踏破 '+history.clears+' 回':'');
      card.append(el('div','rd-stats',text));
      if(!summary&&(history.fastest||history.nightBest))card.append(el('div','rd-stats',[
        history.fastest?'昼 '+history.fastest+'歩':'',history.nightBest?'夜 '+history.nightBest+'歩':'',history.rides?'追い風 '+history.rides+'回':''
      ].filter(Boolean).join('　／　')));
    }
    function album(){
      const bits=history.notes,total=G.count(bits),kinds=Object.keys(G.rooms);
      const card=mask('album','ミミの手帖　／　'+total+' 枚のスケッチ',total===9?'あの日の観客席':'次はどこを描こう？');
      const grid=el('div','rd-grid'),page=el('div','rd-page');
      page.setAttribute('aria-live','polite');
      card.append(grid,page);
      const clues=[
        '走路へ急いだのは、大人だけでしょうか？',
        'あの茂み、何か落ちていませんか？',
        '鐘のどこを持って鳴らしたんでしょう？',
        'ポロ、あれっ。舟もないのに、水面で何かが競走してます！',
        '小さな子でも、ここからなら見えるかも。石の席でスタートを待ってみよう。',
        '鳥たちは、どうやって風の向きを知るんでしょう？',
        'カーブで追い抜くなら、どこを走る？',
        'ポロ、あの光の下に並んでみましょう！',
        'ゴールの先、どこまで足あとが続いているんでしょう？'
      ];
      function turn(kind){
        const i=G.sheetIndex(kind),found=bits&(1<<i);
        const [title,line]=G.finds[i];
        for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.place===kind));
        page.replaceChildren();
        page.append(found?sketch(i):landscape(kind),el('small','','第'+G.floors[kind]+'層　'+G.rooms[kind][0]));
        if(found)page.append(el('b','',title));
        page.append(el('p','',found?line:clues[i]));
        if(kind==='fern')page.append(el('small','',found?'出発のたびに、影を誘える木の実の殻を１つ持てます。':'取材すると、次から木の実の殻を持って出発できます。'));
        if(found&&options.share)button(page,'この絵をSNSに載せる',()=>options.share(kind),'rd-share');
        if(!found)button(page,'ここを探す　／　第１層から出発',()=>begin(0,kind),'ro-primary');
      }
      const order=kinds.slice().sort((a,b)=>G.floors[a]-G.floors[b]);
      for(const k of order){
        const i=G.sheetIndex(k),found=bits&(1<<i);
        const b=button(grid,'',()=>{sound('unfold');turn(k)});
        b.dataset.place=k;
        b.setAttribute('aria-label',G.rooms[k][0]+'　'+(found?G.finds[i][0]:'未取材'));
        b.append(found?sketch(i):landscape(k),el('small','',G.rooms[k][0]));
      }
      if(total===9){
        page.append(el('b','','もう一度、スタートへ'),el('p','','「誰が一着？」って聞かれたのに、描いたのは客席や、鐘を鳴らした人のことばかり。……わたし、あの日のレースが見たくてたまりません。'));
      }else turn(order.find(k=>!(bits&(1<<G.sheetIndex(k)))));
      button(card,'入口に戻る',intro,'ro-sub');
    }
    const delta=n=>n>0?'ミミが'+n+'歩先':n<0?'赤い舟が'+(-n)+'歩先':'横並び';
    const total=sectors=>G.ahead({sectors});
    const bestMatch=match=>history[match===2?'gale':'paper'];
    const waveName=match=>match===2?'大しけ':'潮風';
    function scoreLine(host,sectors,final=false){
      const table=el('div','rd-score');
      table.append(el('small','','絵地図'),el('small','','ミミ'),el('small','','赤い舟'),el('small','','通算'));
      let diff=0,a=0,b=0;
      for(const {kind,mimi,boat,fold} of sectors){
        diff+=boat-mimi;a+=mimi;b+=boat;
        table.append(el('span','',G.rooms[kind][0]),el('b',mimi<boat?'rd-first':'',mimi+'歩'),
          el('b',boat<mimi?'rd-first':'',boat+'歩'),el('span','',diff>0?'＋'+diff:String(diff)));
      }
      if(final)table.append(el('strong','','合計'),el('strong','',a+'歩'),el('strong','',b+'歩'),el('strong','',diff>0?'＋'+diff:String(diff)));
      host.append(table);
    }
    function paperIntro(){
      run=null;world.classList.remove('rd-night');world.classList.add('rd-cover');
      view?.dispose();view=null;stage.replaceChildren();
      const card=mask('paper','霧港　／　ミミの絵地図','赤い舟と５層レース');
      const pic=el('div','rd-friend');
      const boat=el('canvas','rd-start-boat'),dragon=el('img','rd-start-poro');
      dragon.src='images/dragons/poro.png';dragon.alt='赤い舟に並び、舟の風で飛び出すポロ';
      boat.width=192;boat.height=136;
      const ctx=boat.getContext('2d');ctx.scale(2,2);
      root.RondoModels.boat2d(ctx,{red:true,x:48,y:47,angle:-.06,z:0,bank:0});
      pic.append(boat,dragon);card.prepend(pic);
      card.append(el('p','','「ぼくは舟。ミミちゃんはポロとね！」'),el('b','','５層の合計歩数が少ない方の勝ち。'));
      const fast=history.paper&&total(history.paper)>0;
      for(const m of fast?[2,1]:[1]){
        const record=bestMatch(m);
        const b=button(card,waveName(m)+'で勝負'+(record?'　／　記録 '+delta(total(record)):m===2?'　／　速い舟':'　／　１層から'),()=>begin(0,null,m),m===(fast?2:1)?'ro-primary':'ro-sub');
        b.dataset.match=m;
      }
      if(!fast)card.append(el('small','rd-rule','勝つと、もっと速い舟と遊べます。'));
      for(const [m,r] of [[2,history.gale],[1,history.paper]])if(r){
        const fold=el('details','rd-read');
        fold.append(el('summary','',waveName(m)+'　／　あの子が書いた記事を開く'));
        headline(fold,r);scoreLine(fold,r,true);card.append(fold);
      }
      button(card,'紀行に戻る',options.journal,'ro-sub');
      card.querySelector('button').focus({preventScroll:true});
    }
    function paperResult(win){
      const gap=G.ahead(run);
      const card=mask('result','霧港　／　'+waveName(run.match)+'　絵地図レース',win?delta(gap)+'でゴール！':'ミミとポロは、ひと休み');
      if(win){
        headline(card,run.sectors);
        scoreLine(card,run.sectors,true);
        if(gap>0&&run.match===1)button(card,'大しけ　／　もっと速い舟と勝負',()=>begin(0,null,2),'ro-primary');
      }else card.append(el('p','','「こんどは、ぼくの舟のそばで飛んでみて！」'));
      button(card,'新しい絵地図でもう一度',()=>begin(0,null,run.match),win&&gap>0?'ro-sub':'ro-primary');
      if(film.length)button(card,'最後の部屋で別の一歩を試す',review,'rd-reflect');
      button(card,'舟を選び直す',paperIntro,'ro-sub');
      button(card,'島に戻る',leave,'ro-sub');
    }
    function intro(){
      run=null;world.classList.remove('rd-night');view?.dispose();view=null;stage.replaceChildren();
      world.classList.add('rd-cover');
      const card=mask('entry','ロンド元宮　／　ミミの手帖',history.clears?'今日は、どんな道？':'壁画はどこに？');
      card.append(el('p','',history.clears?G.count(history.notes)===G.finds.length?'ポロ、次は何歩であの壁まで行けると思います？':'ポロ、風の音が違います。まだ見てない場所、探してみませんか？':'「いちばん最初のレース、だれが勝ったの？」\n赤い帽子の子に、奥の壁画を写して帰ろう。'));
      card.prepend(landscape('yard'));
      records(card);
      button(card,history.attempts?'新しい道で、入口から':'ポロと５層の奥へ',()=>begin(0),'ro-primary');
      if(history.clears)button(card,'夜の元宮　／　迫る霧から逃げる',()=>begin(2));
      if(history.attempts)button(card,'取材先を探す　／　スケッチ '+G.count(history.notes)+' / 9',album,'rd-album-open');
      button(card,'島に戻る',leave,'ro-sub');
      card.append(el('small','rd-rule','いつでも帰れます。次は新しい地形で１層から。'));
      card.querySelector('button').focus({preventScroll:true});
    }
    function begin(hard,seek=null,match=0){
      const seed=crypto.getRandomValues(new Uint32Array(1))[0];
      run=G.create(seed,hard,seek,match);
      run.husk=!!(history.notes&(1<<G.sheetIndex('fern')));
      world.classList.toggle('rd-night',!!run.hard);
      if(!match){history.attempts++;history.deepest=Math.max(history.deepest,1)}
      ending=false;exitQueued=false;film.length=0;
      const open=()=>{
        if(dead)return;
        view?.dispose();stage.replaceChildren();
        view=root.RondoRuinsView.mount(stage,run,outfit,calm,()=>!sheet.hidden||pause(),resources);
        stage.append(flash);
        const cv=view.surface;cv.tabIndex=0;
        cv.setAttribute('aria-label','元宮の石の床。行き先をタップ、または矢印キーで移動。');
        cv.oncontextmenu=e=>e.preventDefault();
        cv.onpointerdown=e=>{
          if(e.button!==0||!e.isPrimary||press||pause())return;
          if(replay){cv.focus({preventScroll:true});replay.point(view.pick(e.clientX,e.clientY));return}
          if(busy){
            buffer=null;takeoffs=[];route=[];focus=-1;view.aim([],focus,false);return;
          }
          if(!idle())return;
          cv.focus({preventScroll:true});cv.setPointerCapture(e.pointerId);
          const cell=view.pick(e.clientX,e.clientY);
          if(chase.some(q=>q.i===cell)){
            press={id:e.pointerId,cell,surf:true,clock:0};inspectLanding(cell);return;
          }
          if(aiming){press={id:e.pointerId,cell,peek:true,initial:cell,clock:0};previewLure(cell);return}
          press={id:e.pointerId,cell,peek:false,initial:cell,clock:sketching?0:setTimeout(peek,290)};
          if(sketching&&cell>=0)drawTo(cell);
        };
        cv.onpointermove=e=>{
          if(press?.id!==e.pointerId)return;
          const next=view.pick(e.clientX,e.clientY);
          if(next===press.cell)return;
          press.cell=next;
          if(press.surf){inspectLanding(next);return}
          if(aiming){previewLure(next);return}
          if(!air&&press.initial===run.room.player&&next>=0&&next!==press.initial){
            clearTimeout(press.clock);
            if(!sketching)plan(false);
          }
          if(sketching){if(next>=0)drawTo(next)}
          else peek();
        };
        cv.onpointerup=e=>{
          if(e.pointerId!==press?.id)return;
          if(press.surf){
            const i=view.pick(e.clientX,e.clientY);release();
            if(chase.some(q=>q.i===i))walk(i);
            else if(chase.length)say(chaseHint);
            return;
          }
          const {peek:held,initial}=press;release();
          if(!sketching&&!held&&idle()&&initial>=0)walk(initial);
        };
        cv.onpointercancel=cv.onlostpointercapture=e=>{if(e.pointerId===press?.id)release()};
        hide();stop();refresh();sound('unfold');
        if(canDepart())return say('左右の門を選ぶと、太陽を拾って進むよ。もう一度タップで止まれるよ。');
        say(match?'金の太陽をタップ。舟と並ぶと、風に乗れます。':hard?'紫の霧が下から迫ります。石竜の走った跡を飛んで先回り！':'上の金の太陽まで、歩きたい床をタップ。');
      };
      if(match)open();else persist({...history},open);
    }
    function release(){
      if(!press)return;
      clearTimeout(press.clock);press=null;
      if(!sketching&&!aiming&&view){if(air)showAir();else if(chase.length)showChase();else view.aim(route,focus,false)}
    }
    function startLure(){
      if(!idle()||lureBtn.hidden||lureBtn.disabled)return;
      stop();aiming=true;casting.hidden=false;bar.hidden=true;throwBtn.disabled=true;
      view.surface.focus({preventScroll:true});refresh();previewLure(-1);
    }
    function previewLure(i){
      if(!aiming)return;
      focus=i;
      const trick=G.soundPath(run,i);
      cast=trick?i:-1;
      throwBtn.disabled=!trick;
      view.aim([],focus,false,{steps:[],casting:true,trick});
      throwBtn.textContent=trick?.risk==='hurt'?'体力を１使って投げる':trick?.risk==='guard'?'守りを使って投げる':'殻を投げる　１歩';
      if(!trick)return say('殻を投げる床を選ぼう。影は３歩、音を追います。');
      if(trick.risk)return say(trick.risk==='hurt'?'投げる間にぶつかる！　足元に注意。':'投げる間に守りを１回使います。',true);
      say(trick.blocked.length?'×で石竜とぶつかる！　影が４歩止まる。':'点線は影の行き先。別の床も試せます。');
    }
    function throwHusk(){
      if(!aiming||!idle()||!G.canLure(run,cast))return;
      const i=cast;stop();act(run.room.player,false,i);
    }
    function why(events){
      if(events.includes('mist'))return '霧にのまれた';
      if(events.includes('crack'))return '床が抜けた';
      if(events.includes('hit'))return events.includes('chased')?'影に追いつかれた':'石竜とぶつかった';
      if(events.includes('guard'))return events.includes('waterWard')?'水盤が守った':'貝が守った';
      if(events.includes('fold'))return '舟の風に乗れた';
      if(events.includes('ride'))return '追い風に乗れた';
      if(events.includes('bridge'))return '橋が下りた';
      if(events.includes('note'))return '取材できた';
      if(events.includes('evade'))return '影を飛び越えた';
      if(events.includes('sidestep'))return '影が石竜に足止めされた';
      if(events.includes('witness'))return '特等席で取材！';
      if(events.includes('unlocked'))return '門が開いた';
      if(events.includes('partner'))return 'ポロが太陽を運んだ';
      if(events.includes('sprint'))return '足あとと競走成功！';
      return '';
    }
    // 石竜も走る下見。実際の一歩を複製にだけ適用。手帖・取得済みの道具・本番の時計には触れない。
    const audition=el('div','rd-audition'),slider=el('input','rd-seek');
    const roll=button(audition,'▶ 試走',toggleRun,'rd-roll');
    slider.type='range';slider.min='0';slider.step='1';slider.setAttribute('aria-label','試走を一歩ずつ見る');
    const frameText=el('output','rd-counter');
    audition.append(slider,frameText);head.append(audition);audition.hidden=true;
    let trial=null;
    function pauseTrial(){
      if(!trial)return;
      clearTimeout(trial.clock);trial.clock=0;
      roll.textContent='▶ 試走';
    }
    function dropTrial(){
      if(!trial)return;
      pauseTrial();
      const played=trial.index;
      trial=null;audition.hidden=true;head.classList.remove('rd-preview');
      if(played){
        view.show(run);refresh();
      }
    }
    function setTrial(shown){
      if(!shown.steps.length||sketching.launch)return;
      trial={steps:shown.steps,sims:[run],index:0,clock:0,stop:shown.stop};
      audition.hidden=false;head.classList.add('rd-preview');
      slider.max=String(shown.steps.length);slider.value='0';
      meter(0);
    }
    function meter(n){
      const value=n+' / '+trial.steps.length;
      frameText.textContent=value;
      slider.setAttribute('aria-valuetext',n?'試走 '+n+'歩目':'出発前');
    }
    function sample(n,animate=false){
      if(!trial||!sketching||!idle())return;
      if(!n){drawPlan();return}
      const {steps,sims}=trial;
      while(sims.length<=n){
        const st=steps[sims.length-1],next=G.fork(sims.at(-1));
        if(!G.move(next,st.i,st.fly))return pauseTrial();
        sims.push(next);
      }
      const r=sims[n],prev=sims[n-1],st=steps[n-1];
      trial.index=n;meter(n);slider.value=String(n);
      view.show(r);
      if(animate){
        view.move(prev.room.player,st.i,st.fly,G.rails(prev.room),prev.room.partner);
        if(st.fly)sound('rondoWake',1.1);
        else if(!st.wait)sound('rondoStep',.96+.045*(n%4));
      }
      const hit=r.room.damage>prev.room.damage,what=why(st.events);
      if(hit){
        const cut=st.events.includes('hit')&&!st.events.includes('chased')?
          G.rails(prev.room).find(t=>!t.eta&&t.cells.includes(r.room.player)):null;
        view.aim([],r.room.player,false,{steps:[],impact:r.room.player,cut});
      }
      trial.fork=hit?n-1:n;
      leap.setAttribute('aria-label',hit?'危険の直前から飛ぶ':'試走のここから飛ぶ');
      leap.classList.toggle('rd-splice',trial.fork<steps.length);
      const action=st.wait?'待つ':st.fly?'飛ぶ':'歩く';
      const pass=G.rails(prev.room).some(t=>!t.eta);
      const report=what||(pass?'石竜が通過！':st.events.includes('gust')?'風が戻った':st.events.includes('sun')?'太陽を拾った':'');
      if(hit||report)view.halo(r.room.player,hit?'転倒':action,hit?'#ff9060':'#a5fff0');
      hp.textContent='♥ '+(r.hp===run.hp?r.hp+' / '+r.max:run.hp+' → '+r.hp)+shields(r.room);
      hp.classList.toggle('rd-low',r.hp<3);
      wind.textContent=r.feather?'風　無料':'風　'+r.wind+' / 3';
      if(r.match)clockLine(r);
      const lead=hit?'飛ぶなら一歩手前から':n===steps.length&&trial.stop!=='pause'?'ここまで安全':'';
      const line=st.events.some(e=>e==='sprint'||e==='behind')?chaseTime(r.margin):report||lead;
      say('試走 '+n+'歩目　'+action+(line?'　／　'+line:''),hit);
    }
    function toggleRun(){
      if(!trial||!idle())return;
      if(trial.clock)return pauseTrial();
      if(trial.index===trial.steps.length)drawPlan();
      if(!trial)return;
      roll.textContent='Ⅱ 停止';
      const here=trial;
      function step(){
        if(trial!==here)return;
        if(!idle()||document.hidden||here.index===here.steps.length)return pauseTrial();
        sample(here.index+1,true);
        if(here.index===here.steps.length)return pauseTrial();
        const last=here.steps[here.index-1];
        here.clock=setTimeout(step,last.events.includes('partner')?720:last.fly?540:390);
      }
      step();
    }
    slider.onpointerdown=pauseTrial;
    slider.oninput=()=>{pauseTrial();sample(Number(slider.value))};
    function plan(resume=true){
      const path=resume&&interrupted?interrupted.slice():[];
      const flights=resume&&afterSketch?.path===interrupted?afterSketch.flights:[];
      stop();sketching={path,wait:0,flights,launch:false};strip.hidden=false;bar.hidden=true;
      view.surface.focus({preventScroll:true});
      refresh();drawPlan();sound('unfold');
    }
    // 手を進めるまでは、左右の門の待ち時間と飛行地点を別々に試せる。
    function canDepart(){
      return history.attempts>1&&!run.match&&!run.hard&&run.depth===1&&!G.unlocked(run.room)&&!air&&!sketching;
    }
    function viaSun(i){
      if(!idle()||aiming||!canDepart())return;
      const s=run.room,sun=s.gem[0],gate=s.doors[i];
      const a=G.path(s,s.player,sun),b=G.path(s,sun,gate);
      if(!a.length||!b.length)return;
      stop();route=a.concat(b);focus=gate;
      view.surface.focus({preventScroll:true});advance();
    }
    function testGate(i){
      if(canDepart())return viaSun(i);
      const s=run.room;
      if(!idle()||aiming||s.depth===G.last||!G.unlocked(s))return;
      if(sketching?.gate===i)return;
      const path=G.path(s,s.player,s.doors[i]);
      if(!path.length)return say('橋を渡れるところまで飛んでみよう。');
      if(!sketching)plan(false);
      if(sketching.gate!=null)alternates[sketching.gate]=sketching;
      sketching=alternates[i]||{gate:i,path,wait:0,flights:[],launch:false};
      focus=-1;
      view.surface.focus({preventScroll:true});
      drawPlan();sound('rondoStep',i?1.15:.95);
    }
    function annotate(shown){
      const s=run.room;
      if(s.depth===G.last||!G.unlocked(s))return;
      if(sketching){
        const n=s.doors.indexOf(sketching.path.at(-1));
        if(n>=0&&sketching.gate!==n){
          if(sketching.gate!=null)alternates[sketching.gate]=null;
          sketching.gate=n;
        }
        if(shown&&sketching.gate!=null){
          const {danger,steps}=shown;
          const complete=steps.at(-1)?.i===s.doors[sketching.gate];
          sketching.result=danger?danger.turn+'歩目に危険':complete?steps.length+'歩で到着':steps.length?'途中まで '+steps.length+'歩':'';
        }
      }
      for(const [i,b] of [...outlook.querySelectorAll('button')].entries()){
        const here=sketching?.gate===i;
        const draft=here?sketching:alternates[i];
        const label=b.querySelector('small');
        label.textContent=draft?.result||label.dataset.tip;
        b.setAttribute('aria-pressed',String(here));
        b.setAttribute('aria-label',b.textContent+'　道を下見');
      }
    }
    function cancelPlan(){stop();refresh();normal();view.surface.focus({preventScroll:true})}
    function delay(){
      if(!sketching)return;
      sketching.wait=(sketching.wait+1)%5;
      drawPlan();sound('rondoStep',.8+sketching.wait*.13);
    }
    function tracePlan(){
      const {path,wait,flights,launch}=sketching;
      return G.survey(run,path,wait,flights,launch);
    }
    function trim(n){
      sketching.path.length=n;
      sketching.flights=sketching.flights.filter(j=>j<n);
    }
    function pickLaunch(){
      if(!sketching)return;
      if(sketching.launch){
        // 着地点を選ぶまでは、元の線も待ち時間も消さない。
        sketching=sketching.before;
      }else{
        pauseTrial();
        const before=sketching,shown=tracePlan();
        const splice=trial?.index&&trial.fork<trial.steps.length;
        if(!splice&&shown.danger?.wait)return say('飛ぶ前にぶつかりそう。待つ歩数を変えてみよう。',true);
        let fork=splice?trial.fork:shown.steps.length-(shown.danger?1:0);
        let aim=null;
        if(!splice&&shown.stop==='pause'){
          const n=G.takeoff(run,shown.steps);
          if(n==null)return say('線の途中をタップ。風のあるところから飛んでみよう。');
          fork=n;aim=shown.steps.at(-1).i;
        }
        const count=Math.max(0,fork-before.wait);
        sketching={...before,before,aim,path:before.path.slice(0,count),flights:before.flights.filter(j=>j<count),
          wait:Math.min(before.wait,fork),launch:true};
      }
      focus=-1;drawPlan();sound('rondoWake',.85);
      view.surface.focus({preventScroll:true});
    }
    function drawTo(i){
      if(sketching.launch){
        const take=tracePlan().launch;
        if(!take?.targets.includes(i))return say('青い床が着地点。緑の床なら追い風に乗れるよ。');
        const b=sketching.before;
        const original=G.survey(run,b.path,b.wait,b.flights).steps;
        sketching.comparison=original.at(-1)?.i===i?{end:i,turns:original.length}:null;
        delete sketching.before;delete sketching.aim;
        sketching.flights.push(sketching.path.length);
        sketching.path.push(i);
        sketching.launch=false;focus=-1;
        sound('rondoLight',1.22);
        return drawPlan();
      }
      const {path}=sketching,s=run.room,here=path.at(-1)??s.player;
      if(s.depth<G.last&&G.unlocked(s)&&s.doors.includes(i)&&sketching.gate!=null&&
          i!==s.doors[sketching.gate]&&here===s.doors[sketching.gate])return testGate(s.doors.indexOf(i));
      if(here===i||s.doors.includes(here)&&i!==s.player&&!path.includes(i)){if(trial?.index)drawPlan();return}
      if(i===s.player)trim(0);
      else if(path.includes(i))trim(path.lastIndexOf(i)+1);
      else{
        const more=G.path(s,here,i);
        if(!more.length)return;
        for(const j of more){
          if(j===s.player)trim(0);
          else if(path.includes(j))trim(path.lastIndexOf(j)+1);
          else path.push(j);
        }
      }
      drawPlan();
    }
    function drawPlan(){
      dropTrial();
      const {path,wait}=sketching;
      const shown=tracePlan(),{steps,danger,guard,launch}=shown;
      annotate(shown);setTrial(shown);
      const line=steps.filter(x=>!x.wait).map(x=>x.i);
      // 危険で止まるときも、ポロが太陽を取ったり取材で足を止めたりするときも、残りの道は点線で残す。
      const stopHere=steps.at(-1)?.events.find(e=>e==='note'||e==='partner');
      if((danger||stopHere)&&line.length<path.length)shown.rest=path.slice(line.length);
      if(launch&&sketching.aim!=null&&launch.targets.includes(sketching.aim))shown.rest=[sketching.aim];
      if(sketching.danger&&!danger&&line.length)sound('rondoLight',1.25);
      sketching.danger=danger;
      view.aim(line,sketching.launch&&focus>=0?focus:line.at(-1)??run.room.player,false,shown);
      leap.removeAttribute('aria-label');leap.classList.remove('rd-splice');
      leap.setAttribute('aria-pressed',String(sketching.launch));
      leap.textContent=sketching.launch?'元の道':'飛ぶ';
      depart.disabled=!line.length||!!danger||sketching.launch||shown.stop==='grounded';
      depart.textContent=danger?danger.turn+'歩目 ×':line.length===1&&steps.at(-1).fly?(wait?'待って飛ぶ':'飛ぶ！'):line.length?steps.length+'歩で走る':'走る';
      if(steps.at(-1)?.events.includes('note')&&!danger&&line.length<path.length)depart.textContent=steps.length+'歩で取材';
      delayBtn.textContent=wait?'待つ　'+wait+' 歩 ↻':'待つ　0 歩 ↻';
      delayBtn.setAttribute('aria-label',delayBtn.textContent+'。タップで待ち時間を１歩ずらす');
      if(launch){
        if(!launch.targets.length)return say('風が足りない。「元の道」で踏み切る場所を変えよう。',true);
        if(shown.rest)return say('点線の先まで飛べる！　降りたい床をタップ。');
        if(run.room.partner&&shown.steps.every(st=>!st.events.includes('partner')))return say('一緒に飛ぶとポロが戻ります。青い床を選んで着地。');
        return say(launch.free.length?'緑なら追い風！　青い床にも飛べます。':'線の先から、青い床へひとっ飛び。着地点を選ぼう。');
      }
      if(shown.stop==='grounded')return say('同じ風に乗れない！　待つ歩数を変えるか、飛ぶ場所を決め直そう。',true);
      if(!path.length&&!danger)return say('道をなぞって、飛びたいところで「飛ぶ」。');
      if(danger){
        const what={hit:'石竜とぶつかる',shadow:'影が追いつく',crack:'足場が崩れる',mist:'霧に包まれる'}[danger.cause];
        const tip=danger.cause==='crack'?(run.room.partner?'ポロが戻るまで、ひびをよけよう。':'手前から飛び越そう。'):danger.cause==='mist'?'霧より先に進もう。':danger.wait?'待つ歩数を変えよう。':'１歩待つ？　それとも飛ぶ？';
        return say(danger.turn+'歩目で'+what+'。'+tip,true);
      }
      if(!line.length)return say(shown.stop==='block'?'まだ門が閉まっています。':'待つ間に取材が始まります。');
      if(guard)return say(guard.turn+'歩目で'+(guard.events.includes('waterWard')?'水盤':'貝')+'の守りを使います。');
      if(Number.isFinite(shown.margin)){
        const delta=shown.margin;
        const hint=delta<0?'線の途中から飛んでみる？':'次の飛行が無料になる。';
        return say(chaseTime(delta)+'　／　'+hint);
      }
      if(stopHere&&shown.rest)return say(stopHere==='partner'?'ここでポロが太陽を取る！　点線はその先。':'取材でひと休み。続きは点線の道。');
      const caught=steps.find(st=>st.events.includes('sidestep'));
      if(caught)return say(caught.turn+'歩目、影が石竜にぶつかる！　／　風 '+shown.wind+' / 3');
      if(steps.some(st=>st.fly)){
        const compare=sketching.comparison;
        if(compare&&steps.at(-1).i===compare.end&&steps.length<compare.turns){
          return say((compare.turns-steps.length)+'歩の近道！　着地の風 '+shown.wind+' / 3'+(shown.feather?' ＋ 無料１回':''));
        }
        const free=steps.filter(st=>st.events.includes('ride')).length;
        return say((free?'追い風に乗る！　':'')+(line.length<path.length?'寄り道まで':'着いたとき')+'　／　風 '+shown.wind+' / 3'+(shown.feather?' ＋ 無料１回':''));
      }
      say(line.length<path.length?'最初の立ち寄り先まで走れます。':'この道なら、ぶつからずに走れそう！');
    }
    function follow(){
      if(!sketching||depart.disabled||!idle())return;
      const shown=tracePlan();
      if(shown.danger||!shown.steps.length)return;
      // 取材で足を止めても、なぞった道の続きと予定した飛行を消さない。
      const n=shown.steps.filter(v=>!v.wait).length;
      const rest=shown.steps.at(-1)?.events.some(e=>e==='note'||e==='partner')&&sketching.path.length>n?
        {path:sketching.path.slice(n),flights:sketching.flights.filter(j=>j>=n).map(j=>j-n)}:null;
      stop();afterSketch=rest;takeoffs=shown.steps.map(v=>v.fly);route=shown.steps.map(v=>v.i);focus=route.at(-1);
      view.surface.focus({preventScroll:true});advance();
    }
    const featureHints={bush:'茂みに入ると、影が４歩見失う。',seat:'特等席で「！」が出たら、１歩待って取材しよう。',light:'光の中で１歩待つと、体力＋２と次の飛行が無料。'};
    const discoveries={belfry:'鐘につながった青い風車にポロを飛ばそう。',pool:'紙舟の印を見つけたら、舟遊びもできます。',fern:featureHints.bush,
      stands:featureHints.seat,well:featureHints.light,wing:'緑の上昇気流で上へ！　３歩で風が移る。',run:'太陽を拾うと競走開始。光の足あとに負けずに門へ！',vault:'太陽をひとつタップしてポロに任せよう。ミミはもう片方へ！'};
    function peek(){
      if(!press||!idle())return;
      press.peek=true;
      const i=press.cell,s=run.room;
      if(i<0)return;
      const path=air?[]:G.path(s,s.player,i),n=s.doors.indexOf(i);
      const legend={sun:'金の太陽で門が開く',fruit:'木の実　体力が２回復',gust:'青い羽根　風が１回復',note:'スケッチにして紀行に載せられる',windmill:'ポロを飛ばすと橋が下りる',basin:'水盤の舟遊び　風と守りがもらえる'};
      if(air&&forecast?.has(i)){focus=i;showAir();return say('あと'+forecast.get(i)+'歩待てば、追い風でここまで飛べる。')}
      view.aim(path,i,air);
      if(n>=0){
        const label=G.gateName(s,n);
        const extra=s.depth===G.last?'':s.depth===G.last-1?(n?'　風を全回復':'　体力を２回復'):'　'+G.gifts[G.preview(run,n)[0]][0];
        return say(label+extra+(G.unlocked(s)?'':'　／　閉門中'));
      }
      const risk=G.inMist(s,i)?'霧の中':s.floor[i]==='!'&&!run.perks.includes('moss')?'ひび割れ':G.danger(s).has(i)&&!air?'次に竜が通る':'';
      const range=G.tailwind(s).has(i)?'追い風で届く':air&&G.flight(run,i)?'飛べる':path.length?path.length+'歩':i===s.player?'ここで待つ':'';
      const label=featureHints[s.features[i]]||legend[s.markers[i]]||(s.floor[i]==='='?'風車で下りる橋':G.open(s,i)?'':s.floor[i]==='~'?'水面':'遺跡の石積み');
      say([label,range,risk].filter(Boolean).join('　／　'),!!risk);
    }
    function guide(done){
      pauseTrial();
      const box=el('div','rd-signs'),grid=el('div','rd-symbols');
      const caption=el('div','rd-sign-caption'),s=run?.room;
      const live=run?.phase==='play'&&sheet.hidden&&!busy&&!replay&&!sketching;
      const items=Object.entries(signs);
      caption.setAttribute('aria-live','polite');
      box.append(grid,caption);
      function select(kind){
        for(const b of grid.children)b.setAttribute('aria-pressed',String(kind===b.dataset.sign));
        caption.replaceChildren(el('span','',signs[kind][2]));
        if(!live)return;
        const candidates=Object.keys(s.markers).map(Number).filter(i=>s.markers[i]===kind);
        const paths=candidates.map(i=>G.path(s,s.player,i)).filter(path=>path.length).sort((a,b)=>a.length-b.length);
        if(!paths.length)return;
        button(caption,'ここまでの道を下見　›',()=>{
          done();if(!idle())return;
          plan(false);sketching.path=paths[0];drawPlan();
        },'rd-test-path');
      }
      for(const [k,[,name]] of items){
        const b=button(grid,'',()=>select(k));
        b.dataset.sign=k;b.append(mark(k),el('span','',name));
      }
      select(live?(missing()?'sun':s.bridges.length&&!s.pressed?'windmill':Object.values(s.markers).includes('note')?'note':'stone'):'sun');
      const keys=el('details','rd-keys');keys.append(el('summary','','キー操作'),el('span','','矢印で移動、空白で待機。緑の矢印はRで選びEnterで追い風に乗る。Pで下見、Rで試走、Fで飛行、矢印とEnterで着地。Lで影を誘い、矢印とEnterで殻を投げる。門が開いたら1と2で左右の道を下見。最奥の太陽は1で左、2で右をポロに。'));
      box.append(keys);return box;
    }
    function preserve(){
      if(!run||ending||run.match)return;
      if((run.notes&~history.notes)===0&&history.deepest>=run.depth&&history.rides>=run.rides&&history.best>=G.count(run.notes))return;
      // 取材結果と自己記録だけ。途中の階、手持ちの道具、残り体力は書き込まない。
      history.notes|=run.notes;history.deepest=Math.max(history.deepest,run.depth);
      history.best=Math.max(history.best,G.count(run.notes));history.rides=Math.max(history.rides,run.rides);
      persist({...history},()=>{});
    }
    // 同じ層の景色は左右で１枚。門の前で初めて読み込んで絵や道具が途中までしか出ないのを防ぐ。
    const warm=new Set();
    function nextPictures(s){
      if(root.navigator?.connection?.saveData||typeof Image==='undefined'||!s.next||s.depth===G.last)return;
      const next=new Set(s.next.map(k=>({belfry:'bellboat',pool:'bellboat',fern:'garden',stands:'garden',
          wing:'flightpath',run:'flightpath',well:'twingate',vault:'twingate'}[k])));
      for(const file of ['gifts','relics',...next]){
        if(!file||warm.has(file))continue;
        const picture=new Image();
        warm.add(file);picture.decoding='async';picture.fetchPriority='low';
        picture.src='images/story/late/rondo_'+file+'.webp';
        picture.decode?.().catch(()=>warm.delete(file));
      }
    }
    function branches(s){
      nextPictures(s);
      outlook.replaceChildren();outlook.classList.toggle('rd-last',s.depth===G.last);
      const road=el('div','rd-road');
      for(let d=1;d<=G.last;d++){
        const k=run.history[d-1];
        const dot=el('span',d===run.depth?'rd-here':k?'rd-visited':'');
        if(k)dot.append(run.notes&(1<<G.sheetIndex(k))?sketch(G.sheetIndex(k)):landscape(k));
        else dot.textContent=String(d);
        dot.title=k?G.rooms[k][0]:'第'+d+'層';
        road.append(dot);
      }
      outlook.append(road);
      if(s.depth===G.last){
        outlook.append(el('b','','双翼の間'),el('span','',s.partnerSun!=null?'ひとつはポロが運んだ太陽。':G.unlocked(s)?'ふたつの太陽がそろった。':'金の太陽を二つ、あの門に。'));
      }else{
        outlook.append(el('b','','この先の道'));
        for(const [i,k] of s.next.entries()){
          const b=button(outlook,'',()=>testGate(i),'rd-route');
          const tip=s.depth===G.last-1?(i?'風を全回復':'体力を２回復'):G.rooms[k][1];
          b.append(landscape(k),el('b','',(i?'右':'左')+'　'+G.gateName(s,i)),el('small','',tip),icon(G.preview(run,i)[0]));
          b.querySelector('small').dataset.tip=tip;
          b.title=G.gifts[G.preview(run,i)[0]].join('　');
        }
      }
    }
    function clockLine(r){
      const s=r.room;
      const score=r.sectors.slice(0,r.depth-1);
      liveScore.textContent='ミミ '+s.turn+'歩　舟の目標 '+s.boat.goal+'歩　／　'+(score.length?'通算 '+delta(total(score)):'５層の合計で勝負');
    }
    function refresh(){
      const s=run.room;
      if(horizon.dataset.room!==s.kind){
        horizon.dataset.room=s.kind;horizon.replaceChildren(landscape(s.kind));
      }
      const key=[s.kind,run.notes,s.partnerSun,G.unlocked(s)].join(':');
      if(outlook.dataset.key!==key||shownRoom!==s){
        outlook.dataset.key=key;shownRoom=s;branches(s);
      }
      outlook.classList.toggle('rd-unbarred',G.unlocked(s)&&s.depth<G.last);
      for(const b of outlook.querySelectorAll('button')){
        b.disabled=busy||aiming||!!replay||(!G.unlocked(s)&&!canDepart());
        b.setAttribute('aria-label',b.textContent+(canDepart()?'　太陽を経由して進む':G.unlocked(s)?'　道を下見':'　閉門中'));
      }
      annotate();
      title.textContent=(run.hard?'夜　':'')+depth();
      hp.textContent='♥ '+run.hp+' / '+run.max+shields(s);
      hp.classList.toggle('rd-low',run.hp<3);
      const n=missing();
      hint.textContent=G.unlocked(s)?run.depth===G.last?'奥の壁画の門へ':'上の門から次の部屋へ':
        s.bridges.length&&!s.pressed&&G.Y(s.player)>G.Y(s.lever)&&G.Y(s.player)-G.Y(s.lever)<5?'風車をタップして橋を下ろす':
        n?'金の太陽を拾う　残り '+n:'風車にポロを飛ばす';
      if(n&&hint.textContent.startsWith('金の太陽'))hint.prepend(mark('sun'));
      if(s.sprint&&s.startAt!=null)hint.textContent=G.echoes(s).some(q=>q.left>0)?'足あとに追いつこう　／　飛行も使える':'競走はおしまい。好きな門へ';
      if(s.partner)hint.textContent='ポロはあと'+(s.partner.duration-s.partner.steps)+'歩　／　'+(n===2?'反対の太陽へ':s.bridges.length&&!s.pressed?'橋の手前へ':'ミミは門へ');
      else if(s.kind==='vault'&&n===2)hint.textContent='ポロに任せる太陽を選べる';
      else if(s.partnerSun!=null&&n===1)hint.textContent='ポロが１つ回収！　もう片方へ';
      wind.textContent=(run.feather?'風　無料':'風　'+run.wind+' / 3')+(s.frost?'　停止 '+s.frost:'');
      flyBtn.setAttribute('aria-pressed',String(air));
      liveScore.hidden=!s.boat;
      if(s.boat){
        clockLine(run);
      }
      const ready=G.tailwind(s).size>0||G.links(s).length>0;
      flyBtn.textContent=air?'飛行をやめる':G.links(s).length?'羽根を渡る':G.fold(s).length?'舟の風で飛ぶ':ready?'追い風で飛ぶ':'ポロで飛ぶ';
      flyBtn.classList.toggle('rd-ride',ready);
      planBtn.textContent=afterSketch&&afterSketch.path===interrupted?'続き':'下見';
      planBtn.classList.toggle('rd-try',!!interrupted||s.depth===1&&!s.night&&s.turn===4&&G.unlocked(s));
      bookBtn.textContent='手帖'+(run.notes?' '+G.count(run.notes):'');
      holdBtn.disabled=busy;flyBtn.disabled=busy;planBtn.disabled=busy;
      lureBtn.hidden=!run.husk||!s.hunters?.length||!!s.rattle||air;
      lureBtn.disabled=busy||!!s.frost||!s.hunters?.some(h=>!h.sleep);
    }
    function normal(){
      const s=run.room,left=s.fog-s.turn;
      if(s.night&&G.inMist(s,s.player))return say('紫の霧が足元に！　上へ抜けよう。',true);
      if(s.features[s.player]==='seat')return say(G.rails(s).some(r=>r.eta===0)?'いま！　１歩待って駆け出す姿を取材しよう。':'「！」が点いたら、ここで１歩待って取材。');
      if(s.features[s.player]==='light')return say(featureHints.light);
      if(!s.turn&&run.seek===s.kind)return say('ここです！　'+(s.kind==='stands'?'特等席で「！」を待つか、巻物を探そう。':'巻物のところまで、描きに行きましょう。'));
      if(!s.turn&&discoveries[s.kind])return say(discoveries[s.kind]);
      if(learned()&&s.depth===1&&s.turn===5&&!s.night&&G.windMap(run).size)return say(wings()+'を思い出した。「ポロで飛ぶ」を見て！');
      if(G.pursuit(s).some(h=>h.blocked)&&!G.danger(s).has(s.player))return say('×で影が止まる！　赤い道の手前で待てば、風をもらえる。');
      if(s.rattle&&s.hunters.some(h=>!h.sleep)&&!s.frost)return say('影が殻を追ってます。あと'+s.rattle+'歩のうちに進もう！');
      if(G.links(s).length)return say('今なら、ほかの青い羽根まで風を使わずに飛べる！');
      if(G.fold(s).length)return say('いま、舟のそば！　星まで飛べるよ。');
      if(s.currents&&G.tailwind(s).size)return say('気流に乗れる！　緑の道をポロで飛ぼう。');
      if(G.tailwind(s).size)return say('石竜の追い風！　緑の道なら風を使わず、遠くへ飛べる！');
      if(!s.night&&left<=6)return say(left>0?'霧が迫るまで '+left+' 歩。上の門へ急ごう！':'霧が濃い！　４歩ごとに体力が減ります。',true);
      if(G.pursuit(s).some(h=>h.cells.includes(s.player)))return say('追いつかれる！　赤い足あとから離れるか、ポロで飛ぼう。',true);
      if(G.rails(s).some(r=>r.eta===0))return say(G.danger(s).has(s.player)?'石竜が来る！　赤い道から離れよう。':'赤い道に石竜が走る！　待つか、飛んで越えよう。',true);
      if(s.frost)return say('石竜と影が止まっている間に進もう。あと'+s.frost+'歩！');
      if(s.hunters?.length&&s.turn<=2)return say('影が追ってくる！　石竜の走る道に誘い込むと、足が止まります。');
      if(s.bridges.length&&!s.pressed&&G.flight(run,s.lever))return say('ポロなら届く！　青い風車をタップ。');
      if(G.unlocked(s))return say(s.depth===G.last?'扉が開いた！　あの先に、ふたりの壁画が……！':'行きたい門をタップ。手帖で行き先を比べられます。');
      if(s.kind==='pool'&&s.markers[s.player]==='basin')return say('足元の水盤をもう一度タップ。');
      if(!s.turn)return say('金の太陽で門が開く。巻物は取材の寄り道。');
      if(s.bridges.length&&!s.pressed)return say('青い風車が見える岸からポロを飛ばそう。');
      if(G.adjacent(s.player).some(i=>s.floor[i]==='!'))return say(run.perks.includes('moss')?'苔の靴なら、ひびの上も歩けます。':'ひびの向こうへ飛べば、足場は崩れません。');
      if(!run.wind&&!run.feather)return say('あと'+G.windSteps(run)+'歩、歩くと風が戻ります。');
      say(s.depth===1?'金の太陽まで、あと'+G.path(s,s.player,s.gem[0]).length+'歩。':G.rooms[s.kind][1]);
    }
    function toggle(){
      if(!idle())return;
      const s=run.room;
      if(air){stop();refresh();normal();return}
      stop();
      forecast=learned()?G.windMap(run):null;
      if(!run.wind&&!run.feather&&!G.flight(run,s.lever)&&!G.tailwind(s).size&&!G.links(s).length&&!forecast?.size){
        say('あと'+G.windSteps(run)+'歩で風が戻ります。');return;
      }
      view.surface.focus({preventScroll:true});
      air=true;focus=-1;showAir();refresh();
      if(G.links(s).length)return say('光る羽根を選んで、ひとっ飛び！');
      if(G.fold(s).length)return say('金の星が舟の風。１層に１回、風を使わず飛べる！');
      if(forecast?.size)return say(wings()+'　／　羽根の数字だけ待てば、そこまで飛べる。');
      if(s.partner)return say('一緒に飛ぶとポロが戻ります。別々に進むなら飛行をやめよう。');
      if(G.tailwind(s).size)return say('緑の矢印なら、追い風でひとっ飛び！');
      if(s.bridges.length&&!s.pressed)return say('青い床に着地。風車へは風を使わずに飛べる。');
      say((run.feather?'次の１回は風を使わない！　':'')+'青い床をタップ。'+(run.perks.includes('plume')?'渡り羽で４歩先まで。':'３歩先まで飛べる。'));
    }
    // 風車が遠いときは、届く足場を見せる。危険な床にも印が重なるので枠だけを使う。
    function showReach(){
      const s=run.room,reach=[],radius=run.perks.includes('plume')?4:3;
      for(let j=0;j<G.N;j++){
        if(G.range(j,s.lever)>radius||!G.open(s,j)||s.doors.includes(j))continue;
        if(air?G.flight(run,j):G.path(s,s.player,j).length)reach.push(j);
      }
      if(!reach.length)return say(air?'飛行をやめて、風車をタップしてみよう。':'風車の方へ、もう少し近づこう。');
      view.aim([],s.lever,air,{steps:[],reach});
      say(air?'星の床に着地すれば風車に届く！':'星の床からなら、ポロが風車に届く！');
    }
    function sendPoro(i){
      if(!G.assign(run,i))return false;
      stop();refresh();sound('rondoWake');view.halo(i,run.room.partner?'ポロ':'合流','#95fff4');
      say(run.room.partner?'「ミミ」の太陽へ歩こう。ポロの方を押すと合流。':'ポロが戻った！　一緒に飛べます。');
      return true;
    }
    const chaseHint='石竜のあとを飛ぼう！　緑の矢印をなぞって離す';
    function inspectLanding(i){
      if(!chase.some(q=>q.i===i))return say('ここで離すと取り消し');
      landing=i;showChase();
      const s=run.room;
      const item={gust:'青い羽根',fruit:'木の実',sun:'金の太陽',note:'巻物',basin:'水盤',door:'門'}[s.markers[i]];
      const info=[item||'追い風'].concat('風の消費なし');
      if(G.unlocked(s)&&!s.doors.includes(i)){
        const steps=s.doors.map(d=>G.path(s,i,d).length);
        if(steps.length===2&&steps.every(Boolean))info.push('左門 '+steps[0]+'歩　右門 '+steps[1]+'歩');
      }
      say(info.join('　／　'));
    }
    function showChase(){
      view.aim([],landing,false,{steps:[],chase});
    }
    function walk(i){
      if(!idle()||i<0||i>=G.N)return;
      const s=run.room;
      if(s.doors.includes(i)&&!G.unlocked(s)){
        const key=s.doors.indexOf(i);
        if(canDepart())return viaSun(key);
        say(G.gateName(s,key)+'　／　'+(missing()?'先に金の太陽を拾おう。':'風車にポロを飛ばそう。'));return;
      }
      if(chase.some(q=>q.i===i)){
        stop();route=[i];takeoffs=[true];focus=i;
        act(s.player,false);
        say('石竜が抜けた！　ポロ、今ですっ！');
        return;
      }
      // ポロに片方を任せたら、画面の「ミミ」は自分の目的地。ポロ側を再タップすると取り消せる。
      if(!air&&s.kind==='vault'&&(!s.partner||s.partner.target===i)&&sendPoro(i))return;
      if(!air&&!chase.length&&G.links(s).includes(i)&&!s.partner){
        const flight=G.survey(run,[i],0,[0]);
        if(!flight.danger&&!flight.guard){stop();act(i,true);return}
        return say('着地先に危険！　それでも渡るなら「羽根を渡る」から。',true);
      }
      if(air&&forecast?.has(i)){
        const wait=forecast.get(i);
        plan();sketching.wait=wait;sketching.path=[i];sketching.flights=[0];
        drawPlan();say(wait+'歩待って、追い風で飛ぶ。　／　風を使わない');
        return;
      }
      if(air||i===s.lever&&!s.pressed){
        if(!G.flight(run,i))return i===s.lever&&!s.pressed?showReach():say('着地できる青い床を選ぼう。');
        stop();act(i,true);return;
      }
      if(s.player===i){
        if(s.markers[i]==='basin')return basin();
        stop();act(i,false);return;
      }
      if(!G.open(s,i)){
        say(s.floor[i]==='='?'橋が落ちてる！　向こうの風車までポロを飛ばそう。':'その先の床へは、ポロと飛んでいけるかも。');return;
      }
      afterSketch=null;chase=[];landing=-1;takeoffs=[];route=G.path(s,s.player,i);
      if(!route.length){
        if(G.flight(run,i))return say('「ポロで飛ぶ」で向こうへ渡れそう！');
        return say(s.bridges.length&&!s.pressed?'青い風車まで、ポロを先に飛ばそう。':'反対側から回り込もう。');
      }
      focus=i;view.aim(route,focus,false);advance();
    }
    function advance(){
      if(!idle()||!route.length)return;
      const i=route[0];
      const flying=!!takeoffs.shift();
      const {danger,stop:blocked}=G.survey(run,[i],0,flying?[0]:[]);
      if(blocked==='block'||blocked==='grounded'){stop();normal();return}
      // 同じ一歩を踏む場合も別の行き先へのタップは、危険を承知した再タップではない。
      const dest=route.at(-1);
      if(danger&&(warning!==i||warningGoal!==dest)){
        warning=i;warningGoal=dest;
        // 次の一歩を止めたとき、タップした行き先までの線は下見に残す。
        interrupted=flying||takeoffs.some(Boolean)?null:route.slice();
        route=[];view.aim([i],i,false);refresh();
        const what={mist:'霧が迫る！',crack:'足場にひびが！',shadow:'影が来る！',hit:'石竜が来る！'}[danger.cause];
        chase=!flying&&!takeoffs.some(Boolean)&&danger.cause==='hit'?G.chase(run,i):[];
        if(chase.length){
          landing=chase.at(-1).i;showChase();
          say(chaseHint);
        }else say(what+'　転ぶよ。下見か、同じ所をもう一度で進む。',true);
        sound('rondoStep',.55);return;
      }
      warning=-1;interrupted=null;route.shift();act(i,flying);
    }
    function act(i,fly,bait=-1){
      const s=run.room,from=s.player,rails=G.rails(s),before=run.hp;
      const still=G.fork(run);
      if(!G.move(run,i,fly,bait))return;
      film.push({run:still,to:i,fly,bait,events:run.event});
      if(film.length>64)film.shift();
      busy=true;air=false;
      let ms=view.move(from,i,fly,rails,still.room.partner);
      const events=run.event,damaged=s.damage>still.room.damage;
      // 紙に引いた線と、遠くの床を直接タップしたときの道を同じように扱う。
      if(!damaged&&run.phase==='play'&&events.some(e=>e==='note'||e==='partner')&&route.length){
        afterSketch={path:route.slice(),flights:takeoffs.flatMap((v,j)=>v?[j]:[])};
      }
      signal(events);
      const crossing=rails.filter(r=>!r.eta).map(r=>({...r,gap:r.line-(r.across?G.Y(s.player):G.X(s.player))}))
        .sort((a,b)=>Math.abs(a.gap)-Math.abs(b.gap))[0];
      if(crossing){
        root.Sfx?.rondoPass?.(crossing.across,crossing.reverse,crossing.gap);
        if(!calm&&Math.abs(crossing.gap)<2)ms=Math.max(ms,340);
      }
      if(bait!==-1){view.throwNut(from,bait);sound('rondoStep',1.8);if(!calm)ms=Math.max(ms,360)}
      if(events.includes('ride')&&!damaged)view.halo(i,events.includes('fold')?'舟の風！':'追い風！','#a1ffce');
      if(events.includes('fly'))sound('rondoWake');
      else if(from!==i)sound('rondoStep',1+(run.steps%2)*.12);
      if(events.includes('sprint')){sound('standBell');view.halo(i,'ゴール！');say('間に合いました、ポロ！')}
      else if(events.includes('behind')){say('足あとの方が速かった……！　このまま先に進めます。')}
      else if(damaged){
        sound('rondoSplash',.73);view.halo(s.player,before>run.hp?'−１':'転倒','#ffad88');route=[];
        say(events.includes('crack')?'足場が崩れた！':events.includes('chased')?'影に捕まった！　影が眠っているうちに逃げよう。':events.includes('hit')?'石竜の通り道でした！　次は通る瞬間に飛んでみよう。':'霧が濃くなってきた！',true);
      }else if(events.includes('witness')){
        sound('rondoLight');view.halo(i,'取材！');say('ここが特等席！　石竜の走りを写して風が満ちた。');
        instantSketch(G.sheetIndex(s.kind));
      }else if(events.includes('bathe')){
        sound('rondoLight');view.halo(i,'ひと休み');say('あったかい……。ポロ、次は風がなくても飛べそう？');
      }else if(events.includes('cover')){view.halo(i,'隠れた！');say('影が通り過ぎた！　４歩のあいだ追ってきません。')}
      else if(events.includes('peal')){sound('standBell');view.halo(i,'鐘の音');say('鐘が鳴った！　橋が下りて、石竜が４歩止まった。')}
      else if(events.includes('guard')){view.halo(i,'ガード');say(events.includes('waterWard')?'水盤の守りで転ばずに済んだ！':'貝の胸飾りが守ってくれた！')}
      else if(events.includes('unlocked')){sound('standBell');view.halo(i,'開門');say(s.sprint?'よーい、どん！　左は体力、右は風。足あとに追いつけば次の飛行が無料！':s.depth===1&&!s.night&&s.turn===4?'あと２歩で石竜が来る！　門までの道を下見できるよ。':s.depth===G.last?'壁画の門が開いた！':'扉が開いた！　上の門を選ぼう。')}
      else if(events.includes('bridge')){sound('unfold');view.halo(i,'橋が下りた');say('届きました！　橋を渡りましょう。')}
      else if(events.includes('sun')){sound('rondoLight');view.halo(i,'太陽');say(missing()?'太陽をひとつ見つけた！':'太陽を見つけた！　あとは風車だ。')}
      else if(events.includes('note')){
        sound('unfold');view.halo(i,'写した！');route=[];
        const n=Object.keys(G.rooms).indexOf(s.kind);
        say(run.match?'地図の巻物を見つけた！　紙の上での取材です。':s.kind==='fern'?'殻の音で影を誘えます。次の遠征にも１つ持っていこう！':s.kind==='wing'?options.seram?'この翼の先……セラムが風を待ってたときと同じ！':'翼の向きを写した！　飛ぶとき、羽根の数字を探そう。':'「'+G.finds[n][0]+'」を手帖に写した！');
        if(afterSketch){
          interrupted=afterSketch.path;
          say('手帖に写した！　「続き」で残りの道を下見しよう。');
        }
        instantSketch(n);
      }else if(events.includes('fruit')){sound('rondoLight',1.18);view.halo(i,before===run.hp?'満タン':'＋'+(run.hp-before));say(still.husk?'木の実、おいしいですっ！':'殻はとっておこう。音で影を誘えそう！')}
      else if(events.includes('sidestep')){view.halo(i,run.wind>still.wind?'風 ＋'+(run.wind-still.wind):'足止め！','#93fbff');sound('rondoWake');say('石竜が走り抜けた！　影が４歩止まります。')}
      else if(events.includes('evade')){sound('rondoWake');say('影を飛び越えた！　今のうちに！')}
      else if(events.includes('gust')||events.includes('wind')){sound('rondoLight',1.5);view.halo(i,'風 '+run.wind,'#acffff');say('風が戻った！　ポロで飛べます。')}
      else normal();
      if(!damaged&&!events.includes('note')&&!events.includes('witness')&&G.links(s).length&&!route.length){
        view.halo(i,events.includes('spring')?'もう一枚！':'羽根渡り','#9cfbff');
        say(s.partner?'羽根を渡るとポロが戻ります。':'光る羽根へ飛べる！　次の一歩だけ、風は使わないよ。');
      }
      if(events.includes('partner')){
        sound('rondoLight',1.32);view.halo(s.partnerSun,'ポロ！','#adfff4');route=[];
        if(!damaged&&afterSketch){
          interrupted=afterSketch.path;
          say('ポロが取った！　「続き」でわたしの道を確かめよう。');
        }else if(!damaged)say(G.unlocked(s)?'ポロの光とつながった！　ふたりで門へ！':missing()?'ポロが取った！　あとはミミの太陽です。':'ふたつとも届いた！　あとは橋を下ろそう。');
      }else if(events.includes('recall')&&!damaged&&!events.includes('unlocked'))say(events.includes('bridge')?'ポロが戻って橋を下ろした！':'ポロと合流！');
      else if(s.partner&&events.includes('sun')&&!damaged)say('わたしのは取れたよ、ポロ！');
      if(s.markers[i]==='basin'||s.features[s.player]==='seat'||s.features[s.player]==='light'||(events.includes('unlocked')&&!(route.length&&!s.sprint&&!s.boat)))route=[];
      if(!run.match&&!damaged&&!events.includes('guard')&&s.depth===1&&!run.rides&&!history.rides&&G.tailwind(s).size&&s.turn===6&&!route.length){
        say('石竜の後ろに風が！　緑の道をポロで飛べます。');
      }
      if(events.includes('fold'))sound('rondoLight',1.5);
      if(run.match&&!damaged&&!G.unlocked(s)&&s.turn===1&&s.depth===1&&G.fold(s).length){
        route=[];say('並んだ！　「舟の風で飛ぶ」で金の太陽までひとっ飛び！');
      }
      if(!route.length)focus=-1;
      view.aim(route,focus,false,afterSketch&&interrupted===afterSketch.path?{steps:[],rest:interrupted}:null);refresh();
      if(run.phase==='play'&&(events.includes('note')||events.includes('witness')))preserve();
      timer=setTimeout(()=>{
        if(dead)return;
        busy=false;refresh();
        if(exitQueued){
          exitQueued=false;
          if(run.phase==='play'||run.phase==='choose'){
            if(run.phase==='choose')choose();
            requestLeave();return;
          }
        }
        if(run.phase==='choose')return choose();
        if(run.phase==='lost'||run.phase==='clear')return end();
        if(s.markers[s.player]==='basin'&&from!==i)return basin();
        if(!idle()){stop();return}
        const key=buffer;buffer=null;
        if(route.length)advance();
        else if(key&&!damaged&&!events.some(t=>['guard','note','partner','unlocked','witness','bridge'].includes(t))
          &&!['light','seat'].includes(s.features[s.player])&&!document.hidden)keyboard(key);
      },ms+(run.phase==='play'?0:280));
    }
    function choose(){
      stop();
      const card=mask('choice',depth()+'　踏破','次は'+G.rooms[run.next][0]);
      card.prepend(landscape(run.next));
      if(run.event.includes('sprint')||run.event.includes('behind')){
        const lead=run.margin<0?'足あとが'+(-run.margin)+'歩先でした':run.margin>0?run.margin+'歩差で勝ち！':'ぎりぎり間に合った！';
        card.append(el('div','rd-stats',run.sprint+'歩でゴール　'+lead+(run.margin>=0?'　次の飛行が無料':'')));
      }
      if(run.match){
        const q=run.sectors.at(-1);
        card.append(el('div','rd-stats','ミミ '+q.mimi+'歩　赤い舟 '+q.boat+'歩　／　通算 '+delta(G.ahead(run))));
      }
      const benefit=run.event.includes('refill')?'風が満ちた！':run.event.includes('rest')?'木の実でひと休み':G.rooms[run.next][1];
      card.append(el('p','rd-tip',benefit+'　／　道具をひとつ選ぶ'));
      for(const id of run.choices){
        const b=button(card,'',()=>{
          if(!G.take(run,id))return;
          film.length=0;
          sound('unfold');stop();hide();refresh();normal();preserve();
        },'rd-choice-item');
        const combo=!run.match&&G.pair(run,id);
        const effect=id==='apple'?'体力 '+run.hp+' → '+Math.min(run.max,run.hp+3):G.gifts[id][1];
        b.dataset.id=id;b.append(icon(id),el('b','',G.gifts[id][0]),el('small','',effect));
        if(combo)b.append(el('small','rd-combo','＋ '+G.gifts[combo.id][0]+'　'+combo.effect));
      }
      card.querySelector('button').focus({preventScroll:true});
    }
    function noteList(card,bits){
      for(const [i,[title,line]] of G.finds.entries())if(bits&(1<<i)){
        const d=el('details','rd-cut'),summary=el('summary','',title);
        summary.prepend(sketch(i));d.append(summary,el('p','',line));card.append(d);
      }
    }
    function instantSketch(i){
      const page=button(msg,'',()=>{
        if(!idle())return;
        const [title,line]=G.finds[i];
        const card=mask('book','ミミの手帖　／　'+depth(),title);
        card.append(sketch(i),el('p','',line));
        button(card,'探索に戻る',()=>{hide();page.focus({preventScroll:true})},'ro-primary').focus({preventScroll:true});
        sound('unfold');
      },'rd-open-note');
      page.setAttribute('aria-label',G.finds[i][0]+'を開く');
      page.append(sketch(i));msg.prepend(page);
    }
    function bookClue(s){
      if(s.kind==='vault'){
        if(s.partner)return missing()===2?'反対の太陽へ歩こう。飛ぶとポロが戻ります。':'飛ばずに、ポロが取るのを待とう。';
        if(missing()===2)return discoveries.vault;
        if(missing())return s.partnerSun!=null?'ポロがひとつ取った。今度はミミの番！':'あとひとつ。ポロと飛んでいこう。';
        if(!G.unlocked(s))return '太陽はそろった！　青い風車で橋を下ろそう。';
        return '';
      }
      if(s.kind==='run'&&s.startAt!=null)return G.echoes(s).some(q=>q.left>0)?'門までに足あとに追いつくと、次の飛行が無料。':'競走は終わった。どちらの門でも通れます。';
      if(s.kind==='belfry'&&s.pressed)return s.frost?'鐘が鳴った。あと'+s.frost+'歩は石竜も影も動かない。':'橋を渡れるようになった。';
      if(s.kind==='stands'&&s.portrait)return '';
      if(s.kind==='well'&&s.bridges.length&&!s.pressed&&!missing())return '橋の向こうの青い風車。届く足場を、風車に触れて探せます。';
      return discoveries[s.kind];
    }
    function book(){
      if(!idle())return;
      stop();
      const card=mask('book','ミミの手帖',depth());
      if(run.match){
        if(run.sectors.length)scoreLine(card,run.sectors);
        card.append(el('p','','舟が通る門は点線の先。ミミはどの門でもいい。舟の隣か同じ場所で飛ぶと、１層に一度、光る折り目の先まで風を使わずに届きます。'));
      }
      if(run.seek){
        const found=run.notes&(1<<G.sheetIndex(run.seek));
        card.append(el('div','rd-stats',(found?'取材できた！':run.depth>=G.floors[run.seek]&&run.kind!==run.seek?'通り過ぎた取材先':'探している場所')+'　'+G.rooms[run.seek][0]));
      }
      {
        const s=run.room;
        const fog=s.night&&s.turn>=s.fog?'紫の霧で毎歩 −１':'霧まで '+Math.max(0,s.fog-s.turn)+' 歩';
        card.append(el('p','',fog+'　／　風の回復まで '+G.windSteps(run)+' 歩'));
        const clue=bookClue(s);
        if(clue)card.append(el('p','',clue));
        if(learned()){
          const guide=el('div','rd-field');
          const img=options.seram?el('img',''):sketch(G.sheetIndex('wing'));
          if(options.seram){img.src='images/konron/discovery/seram_windwait.webp';img.alt='風を待つ青翼竜セラム'}
          const lines=el('span','');
          lines.append(el('b','',wings()),el('small','','左下の飛行ボタンで羽根の数字を探そう。その歩数だけ待つと、追い風で遠い床にも届きます。'));
          guide.append(img,lines);card.append(guide);
        }else if(history.attempts>1||run.depth>=2){
          card.append(el('p','rd-learn','遠くまで飛ぶには、どこで風を待つ？　渡り鳥の塔で翼を写すか、島の水のみ場で足あとを調べてみよう。'));
        }
        if(run.husk)card.append(el('p','rd-learn','木の実の殻を持っています。影が動き出したら「誘う」で投げる場所を試せます。'));
        if(run.rides||s.slip.length)card.append(el('p','','追い風に乗った回数　'+run.rides));
        if(s.depth<G.last)for(const [i,key] of s.next.entries()){
          const name=G.gateName(s,i);
          const line=G.unlocked(s)?button(card,'',()=>{hide();testGate(i)},'rd-line rd-itinerary'):el('div','rd-line');
          const tip=s.depth===G.last-1?(i?'風を全回復':'体力を２回復'):G.rooms[key][1];
          const id=G.preview(run,i)[0],prize=icon(id);
          prize.title=G.gifts[id].join('　');
          line.append(landscape(key),el('span','',(i?'右':'左')+'　'+name),el('small','',(key===run.seek&&s.depth!==G.last-1?'取材先　':'')+tip+'・'+G.gifts[id][0]),prize);
          if(G.unlocked(s)){
            line.setAttribute('aria-label',name+'　'+G.gifts[id].join('　')+'　ここまで下見');
            line.append(el('small','rd-road-tip',G.gifts[id][1]),el('strong','rd-to','下見 ›'));
          }
          card.append(line);
        }
        for(const id of run.perks){
          const perk=el('p','rd-perk',G.gifts[id].join('　')+(run.used[id]?'　／　'+run.used[id]+'回':''));
          const combo=!run.match&&G.pair(run,id);
          if(combo&&run.perks.indexOf(id)>run.perks.indexOf(combo.id))perk.append(el('small','rd-combo',' ＋ '+G.gifts[combo.id][0]+'　'+combo.effect));
          perk.prepend(icon(id));card.append(perk);
        }
      }
      noteList(card,history.notes|run.notes);
      button(card,'閉じる',()=>{hide();refresh();normal()},'ro-primary');
      card.querySelector('button').focus({preventScroll:true});
    }
    // 手帖の見直し。一手ごとにその瞬間の写しを作る。実際の遠征には書き戻さない。
    function review(){
      if(!film.length||replay)return;
      const box=el('section','rd-review'),track=el('div','rd-track'),tools=el('div','rd-bar');
      const range=el('input','rd-scrub');range.type='range';range.min=0;range.max=film.length-1;
      range.setAttribute('aria-label','振り返る一歩を選ぶ');
      let pos=G.turningPoint(film),flying=false,cursor=-1;
      const home=button(track,'‹',()=>seek(pos-1));home.setAttribute('aria-label','前の一歩');
      track.append(range);
      const next=button(track,'›',()=>seek(pos+1));next.setAttribute('aria-label','次の一歩');
      const original=button(tools,'本番を再生',()=>test(film[pos].to,film[pos].fly,true),'rd-original');
      const flight=button(tools,'飛ぶ',toggleFly,'rd-fly');
      // 手帖内の分岐だけを進める。蓄えるのは同じ部屋の直近64手まで。
      const branch=[];
      const source=()=>branch.at(-1)||film[pos].run;
      const wait=button(tools,'待つ',()=>test(source().room.player,false));
      const undo=button(tools,'戻す',rewind,'rd-rewind');
      undo.setAttribute('aria-label','手帖で試した一歩を戻す');
      function rewind(){
        if(!branch.length)return seek(pos);
        branch.pop();
        if(!branch.length)return seek(pos);
        const r=source();cursor=-1;flying=false;
        flight.textContent='飛ぶ';flight.setAttribute('aria-pressed','false');
        flight.disabled=wait.disabled=false;
        view.show(r);view.aim([],-1,false);update(r);
        hint.textContent='手帖の中で一歩戻した';
        say('ここから別の床を試せます。');
      }
      button(tools,'結果へ',finish,'rd-return');
      box.append(track,tools);foot.append(box);
      cover(false);bar.hidden=true;world.classList.add('rd-reviewing');
      function update(r){
        if(r.match)clockLine(r);
        title.textContent=branch.length?'もしも　'+r.room.turn+'歩目':'手帖　／　'+(film[pos].run.room.turn+1)+'歩目';
        undo.hidden=!branch.length;
        hp.textContent='♥ '+r.hp+' / '+r.max+shields(r.room);
        hp.classList.toggle('rd-low',r.hp<3);
        wind.textContent=r.feather?'風　無料':'風　'+r.wind+' / 3';
      }
      function seek(j){
        branch.length=0;flight.disabled=wait.disabled=false;
        pos=Math.max(0,Math.min(j,film.length-1));range.value=pos;
        home.disabled=pos===0;next.disabled=pos===film.length-1;
        const {run:r,to,fly,events}=film[pos];
        range.setAttribute('aria-valuetext',(r.room.turn+1)+'歩目');
        flying=false;cursor=-1;flight.setAttribute('aria-pressed','false');flight.textContent='飛ぶ';
        update(r);view.show(r);
        view.aim([],to,false,{steps:[],example:to});
        const action=events.includes('rattle')?'殻を投げた':fly?'飛んだ':r.room.player===to?'待った':'歩いた';
        hint.textContent=action+'　'+(why(events)||'');
        say('金の輪は元の一歩。別の床を試すとどうなる？');
      }
      function toggleFly(){
        if(source().phase!=='play')seek(pos);
        const r=source();
        if(flying){
          flying=false;cursor=-1;view.aim([],-1,false);
          flight.setAttribute('aria-pressed','false');flight.textContent='飛ぶ';
          say('隣の床を選んで歩きます。');return;
        }
        flying=true;cursor=-1;update(r);view.show(r);
        flight.setAttribute('aria-pressed','true');flight.textContent='歩く';
        view.aim([],-1,true);
        hint.textContent='手帖の中で試す';
        say(!r.wind&&!r.feather&&!G.tailwind(r.room).size&&!G.links(r.room).length&&!G.flight(r,r.room.lever)?'風がない。前の一歩を見てみよう。':'青い床を選んでポロで飛ぶ。');
      }
      function test(to,fly,actual=false){
        if(pause())return;
        if(actual||source().phase!=='play')seek(pos);
        const f=film[pos],prior=source(),r=G.fork(prior),from=r.room.player;
        if(!G.move(r,to,fly,actual?f.bait:-1)){
          say(fly?'青い床が着地点です。':'隣の床で一歩。遠くへ行くなら「飛ぶ」。',true);return;
        }
        branch.push(r);
        if(branch.length>64)branch.shift();
        wait.disabled=r.phase!=='play';flying=false;
        flight.textContent='飛ぶ';flight.setAttribute('aria-pressed','false');
        const bad=r.room.damage>prior.room.damage;
        view.show(r);view.move(from,to,fly,G.rails(prior.room),prior.room.partner);
        if(actual&&f.bait>=0)view.throwNut(from,f.bait);
        view.halo(r.room.player,bad?'−１':r.event.includes('guard')?'守り':'無事！',bad?'#ff9271':'#b7ffe8');
        update(r);sound(bad?'rondoSplash':fly?'rondoWake':'rondoStep');
        const recorded=film.find(q=>q.run.room.turn===r.room.turn)?.run||run;
        hint.textContent=actual?'本番の一歩':compareTurn(recorded,r)||'手帖の中で試しています';
        if(r.phase!=='play')flight.textContent='飛び直す';
        const desc=why(r.event)||(r.event.includes('recall')?'飛んでポロと合流':r.event.includes('sun')?'太陽を取った':to===from?'待てた':fly?'飛べた':'進めた');
        if(r.phase==='play'&&r.event.includes('recall')&&!bad){
          say(r.event.includes('sun')?'こちらの太陽は取れた！　ポロが戻ったので、もう一つは向こうに。':'ポロと合流。任せた太陽はまだ向こうだ。');
          cursor=-1;return;
        }
        say(r.phase==='lost'?desc+'。「戻す」で一歩前へ。':
          r.phase!=='play'?'門に到着！　この道なら抜けられた。':
          desc+'！　体力 '+r.hp+'、風 '+r.wind+'。次の床も試そう。',bad);
        cursor=-1;
      }
      function finish(){
        box.remove();world.classList.remove('rd-reviewing');
        replay=null;bar.hidden=false;cover(true);view.show(run);
        refresh();sheet.querySelector('.rd-reflect')?.focus({preventScroll:true});
      }
      function key(k){
        if(k==='f'||k==='F'){toggleFly();return true}
        if(k===' '){wait.click();return true}
        if(k==='Enter'){if(cursor>=0)test(cursor,flying);else original.click();return true}
        if(k==='Backspace'){rewind();return true}
        const delta={ArrowUp:-G.W,ArrowDown:G.W,ArrowLeft:-1,ArrowRight:1}[k];
        if(!delta)return false;
        const r=source(),from=cursor>=0?cursor:r.room.player;
        if(G.adjacent(from).includes(from+delta)){
          if(flying){cursor=from+delta;view.show(r);view.aim([],cursor,true)}
          else test(from+delta,false);
        }
        return true;
      }
      range.oninput=()=>seek(Number(range.value));
      replay={key,finish,point:i=>{if(i>=0)test(i,flying)}};
      view.surface.focus({preventScroll:true});seek(pos);
    }
    function end(){
      if(ending)return;
      ending=true;stop();const win=run.phase==='clear';
      const record=G.returnHome(history,run);
      Object.assign(history,record);
      persist(record,()=>{
        if(dead)return;
        sound(win?'standBell':'unfold');
        if(run.match)return paperResult(win);
        const card=mask('result',depth()+'　／　'+run.steps+'歩',win?'壁画の部屋へ！':'ポロと入口に戻った');
        card.prepend(landscape(run.kind));
        card.append(el('p','',win?(run.room.partnerSun!=null?'ポロ、そっちの太陽、ちゃんと取ってきてくれたんですね！':'ふたりで、最後の扉まで来られました……！'):
          run.event.includes('mist')?'奥に霧がたまりました。今度は門に近い方から探してみましょう。':
          run.event.includes('chased')?'影が追いついてきた！　石竜の走路に誘い込んでみましょう。':
          run.event.includes('crack')?'石の割れ目で足をとられました。次は向こう側に飛んでみよう。':'石竜に追いつかれました。赤い道は、一歩待つと渡れます。'));
        if(run.rides)card.append(el('div','rd-stats','追い風で飛んだ回数　'+run.rides+' 回'));
        records(card,true);
        if(win)button(card,'壁画を確かめる',()=>success(run),'ro-primary');
        button(card,'新しい道でもう一度',()=>begin(run.hard,run.notes&(1<<G.sheetIndex(run.seek))?null:run.seek),win?'ro-sub':'ro-primary');
        if(film.length)button(card,'手帖で別の一歩を試す',review,'rd-reflect');
        noteList(card,run.notes);
        button(card,'島に戻る',leave,'ro-sub');
      });
    }
    function basin(){
      if(!idle())return;stop();
      const card=mask('basin','滝裏の船着き場','水に浮かぶ小舟');
      card.append(el('p','','ポロが風車を回して、紙舟が門をくぐれば、風と守りがもらえます。'));
      button(card,'４回の風で挑む',()=>{
        mode='wind';sheet.className='rd-sheet rd-breeze';
        pool=root.RondoWind.mount(sheet,run.seed,()=>pause()||mode!=='wind',(win,bonus,n)=>{
          pool=null;hide();
          if(win&&G.waterPrize(run,n,bonus)){
            sound('rondoWake');view.halo(run.room.player,'風 満タン');refresh();
            say(bonus&&run.feather?'花の風で、次の飛行が無料！':run.room.guard?'貝と水盤で２回守れる！　風も満タン！':'風が満ちた！　この部屋で一度、転倒を防げます。');
          }else normal();
        },run.max-run.hp);
      },'ro-primary');
      button(card,'今は先へ進む',()=>hide(),'ro-sub');
    }
    function requestLeave(){
      if(dead||pause())return;
      if(replay)return replay.finish();
      if(aiming)return cancelPlan();
      if(mode==='album')return intro();
      if(mode==='paper')return options.journal();
      if(!run||ending)return leave();
      if(mode==='book'){hide();refresh();normal();return}
      if(busy){route=[];exitQueued=true;return}
      if(mode==='leave')return returnTo?.();
      const was=mode,board=was==='wind'?sheet.firstElementChild:null;
      if(board){board.hidden=true;world.append(board)}
      stop();returnTo=()=>{
        if(was==='choice')choose();
        else if(board){mode='wind';sheet.className='rd-sheet rd-breeze';board.hidden=false;sheet.replaceChildren(board);board.querySelector('canvas').focus({preventScroll:true})}
        else{hide();refresh();normal()}
      };
      if(run.match){
        const card=mask('leave','赤い舟とのレース','絵地図を閉じますか？');
        card.append(el('p','','次の勝負は、新しい地図の１層からです。'));
        button(card,'勝負を続ける',returnTo,'ro-primary').focus({preventScroll:true});
        button(card,'島に戻る',leave,'ro-sub');return;
      }
      const card=mask('leave','この遠征を終える','島に戻りますか？');
      card.append(el('p','','スケッチと到達記録は残ります。次は１層から。道具と地形は新しくなります。'));
      button(card,'探索を続ける',returnTo,'ro-primary').focus({preventScroll:true});
      button(card,'記録を持って島に戻る',()=>persist(G.returnHome(history,run),leave),'ro-sub');
    }
    function keyboard(k,repeating=false){
      if(pool&&mode==='wind')return pool.key(k);
      if(dead||pause()||!sheet.hidden)return false;
      if(trial&&k.toLowerCase()==='r'){if(!repeating)toggleRun();return true}
      if(trial&&document.activeElement===slider&&['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'].includes(k))return false;
      if(replay)return document.activeElement?.matches('.rd-scrub')?false:replay.key(k);
      // 次の一歩だけを先行入力。押しっぱなしで危険の確認を通過しない。
      if(!idle()){
        if(busy&&direction[k]&&!repeating&&!exitQueued&&!route.length)buffer=k;
        return k!=='Tab'&&k!=='Escape';
      }
      if(repeating&&(warning>=0||(!direction[k]&&k!=='Backspace')))return true;
      const s=run.room;
      if(aiming){
        if(k==='Enter'||k===' '){throwHusk();return true}
        if(k==='l'||k==='L'||k==='Backspace'){cancelPlan();return true}
        const delta={ArrowUp:-G.W,ArrowDown:G.W,ArrowLeft:-1,ArrowRight:1}[k];
        const from=focus>=0?focus:s.player;
        if(delta&&G.adjacent(from).includes(from+delta))previewLure(from+delta);
        return !!delta;
      }
      if(s.depth<G.last&&(G.unlocked(s)||canDepart())&&(k==='1'||k==='2')){testGate(+k-1);return true}
      if(!sketching&&(k==='l'||k==='L')){startLure();return true}
      if(k==='p'||k==='P'){if(sketching)cancelPlan();else plan();return true}
      if(sketching){
        if(k==='f'||k==='F'){pickLaunch();return true}
        if(k==='Enter'){
          if(sketching.launch){if(focus>=0)drawTo(focus)}
          else follow();
          return true;
        }
        if(k===' '||k==='.'){delay();return true}
        if(k==='Backspace'){if(sketching.launch){pickLaunch();return true}focus=-1;trim(Math.max(0,sketching.path.length-1));drawPlan();return true}
        const dir={ArrowLeft:-1,a:-1,ArrowRight:1,d:1,ArrowUp:-G.W,w:-G.W,ArrowDown:G.W,s:G.W}[k];
        if(!dir)return false;
        const from=sketching.path.at(-1)??s.player;
        if(sketching.launch){
          const q=focus>=0?focus:from;
          if(G.adjacent(q).includes(q+dir)){focus=q+dir;drawPlan()}
        }else if(G.adjacent(from).includes(from+dir))drawTo(from+dir);
        return true;
      }
      if(s.kind==='vault'&&!air&&(k==='1'||k==='2')){
        const i=s.gem.find(n=>G.X(n)===(k==='1'?1:7));
        if(!sendPoro(i))say('近くの太陽は自分で拾えます。');
        return true;
      }
      if(chase.length&&(k==='r'||k==='R'||k==='Enter')){
        if(k==='Enter')walk(landing);
        else inspectLanding(chase[(chase.findIndex(q=>q.i===landing)+1)%chase.length].i);
        return true;
      }
      if(k==='Enter'&&!air&&s.markers[s.player]==='basin'){basin();return true}
      if(k===' '||k==='.')return stop(),act(s.player,false),true;
      if(k==='f'||k==='F')return toggle(),true;
      if(k==='Enter'&&focus>=0)return walk(focus),true;
      const dir={ArrowLeft:-1,a:-1,ArrowRight:1,d:1,ArrowUp:-G.W,w:-G.W,ArrowDown:G.W,s:G.W}[k];
      if(!dir)return false;
      const p=air&&focus>=0?focus:s.player,n=p+dir;
      if(!G.adjacent(p).includes(n))return true;
      if(air){
        focus=n;showAir();
        if(forecast?.has(n))say('あと'+forecast.get(n)+'歩で追い風。Enterで下見。');
        else if(G.tailwind(s).has(n))say('追い風に乗れる！　Enterで飛ぶ。');
      }
      else walk(n);
      return true;
    }
    if(options.paper)paperIntro();else intro();
    return {keyboard,requestLeave,guide,flush(){},dispose(){
      dead=true;pauseTrial();release();clearTimeout(timer);clearTimeout(effectTimer);pool?.dispose();view?.dispose();world.remove();
    }};
  }
  root.RondoRuinsUI={mount,sketch,headline,compareTurn};
})(window);
