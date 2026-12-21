// 参道から見た二つの道をミミが描く。地図を変えても、競走や払戻には触れない。
(function(root){
  'use strict';
  const G=root.Rondo, read=p=>G.restore(p.rondoTrip);
  const photo='images/konron/spots/rondo.webp';
  const mirror='images/story/late/rondo_mirror.webp';
  let approach;
  function warmLake(){
    if(approach)return;
    approach=new Image();approach.fetchPriority='high';approach.src=mirror;
    approach.decode?.().catch(()=>{approach=null});
  }
  const question='いちばん最初のレース、だれが勝ったの？';
  const names=['参道','石段','湖畔'];
  const phrases=[
    '「おばあちゃんの足の上に、ぼくの足、乗せていい？」',
    '「木の実はあとで。ほら、もう走るよ！」',
    '「鐘が鳴ったら、せーの、だよ！」',
    '「あの葉っぱ、ぼくの方が速かったよね？」',
    '「おばあちゃん、ここからなら、ちっちゃくても見える！」',
    '「ほら、あの旗。絵の羽とおんなじ向き！」',
    '「そこで外から来るよ。こっち見てて！」',
    '「手、ひろげて。ほら、ふたりで一頭！」',
    '「もう一周！　ほら、絵の子も戻ってるよ」'
  ];
  const ink=[
    '<path d="M-8 -12c-5 1-5 11-1 15h6c-2-6 4-16-5-15m-1 17h6v2q-3 5-6 0zM7 -8c-8 0-2 10-4 14h6c4-5 3-14-2-14M3 8h6v2q-3 5-6 0z"/>',
    '<path d="M-12 1q0-6-2-10 6 3 7 8l-4 4M-3 -4Q0-14 3-15L3-4 0 0ZM7-1q1-5 7-8-2 4-2 10l-1 2M-9 9Q0-7 9 9Q10 14 0 11Q-10 14-9 9"/>'
  ];
  const star='<path d="M0 -14Q2 -2 11 0Q2 2 0 14Q-2 2 -11 0Q-2 -2 0 -14Z"/>';
  const xy=(b,i)=>[40+i%6*56,b?341-Math.floor(i/6)*56:33+Math.floor(i/6)*56];
  const at=(b,i)=>'translate('+xy(b,i).join(' ')+')';
  const sound=(key,pitch)=>root.Sfx?.play(key,pitch);
  const calm=()=>root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(tag,cls,text){
    const d=document.createElement(tag);
    if(cls)d.className=cls;
    if(text!=null)d.textContent=text;
    return d;
  }
  function button(host,text,act,cls){
    const b=el('button',cls,text);b.type='button';b.onclick=act;host.append(b);return b;
  }
  function image(src,cls,alt=''){
    const im=el('img',cls);im.src=src;im.alt=alt;im.draggable=false;return im;
  }
  function redHat(){
    const avatar=el('span','ro-avatar');
    avatar.append(image('images/story/late/busy_night.webp','','ロッソに手を振った子'));return avatar;
  }
  function vector(box,cls,label){
    const d=document.createElementNS('http://www.w3.org/2000/svg','svg');
    d.setAttribute('viewBox',box);d.setAttribute('class',cls);
    d.setAttribute('role','img');d.setAttribute('aria-label',label);return d;
  }
  function enabled(){
    return typeof chapterRead==='function'&&chapterRead('5')&&typeof konronMapUnlocked==='function'&&konronMapUnlocked();
  }
  function waterTitle(w){
    if(w.wing&&w.fish===8)return '紙舟で桟橋の下へ';
    if(w.fish===8)return '東の石橋の輪へ';
    if(w.wing||w.fish)return '西の金の魚　'+w.fish+' / 8 匹';
    return '紙舟で水路を探す';
  }
  const title=a=>a.wake?.finished&&!a.published&&!a.gallery&&!a.airRecord&&!a.airSkip?(a.ruins?.clears?'奥の壁画を確かめる':'ポロと元宮の奥へ'):a.airIntro?'ポロで水路を探そう':a.wake?.finished&&!a.published&&!a.airSkip&&!a.airRecord?'紙舟と、もうひと勝負':a.wake?a.published?'ポロと走る、紙舟の絵地図':a.wake.finished?'ミミの絵地図を届ける':waterTitle(a.wake):a.published?'指で走る、ふたりのレース':G.progress(a)===G.count?'ミミの紀行を仕上げる':a.seen?'水鏡の足あと　続きから':question;
  const badge=a=>a.wake?.finished&&!a.gallery&&!a.published&&!a.airRecord&&!a.airSkip?(a.ruins?.attempts?'元宮の探索　／　最深 '+a.ruins.deepest+' 層':'発見　／　元宮への入口'):a.published?'ミミの紀行　／　掲載済み':!a.seen?'新着　／　赤い帽子の子から':a.wake?a.wake.finished?'下書き　／　絵地図を仕上げる':'ミミの手帖　／　発見 '+a.wake.order.length+' / 2':G.progress(a)===G.count?'下書き　／　絵地図を選ぶ':'取材中　／　ロンド元宮　'+G.progress(a)+' / 3';
  const preRace=p=>!p.shingan?.festival?.active?.receipt&&!p.flags?.gameCleared;
  const accessible=a=>!!(a.wake?.finished||a.ruins?.attempts);
  const revisit=a=>accessible(a)&&!!(a.gallery||a.airRecord||a.airSkip||a.published||a.ruins?.clears);
  function refresh(){
    const a=read(state.player);
    for(const b of document.querySelectorAll('.ro-invite')){
      if(b.classList.contains('rh-invite')){
        const race=b.nextElementSibling;
        if(race?.matches('.rd-port'))race.textContent=a.ruins?.paper?'きりみな通信を読む・再戦する　›':'赤い舟と元宮の絵地図で競走　›';
        if(a.harbor)b.querySelector('b').textContent='またふたりで舟遊び　最高 '+a.harbor.best+' / 8';
        continue;
      }
      b.querySelector('b').textContent=title(a);
      b.querySelector('small').textContent=badge(a);
      if(b.nextElementSibling?.matches('.ro-again'))b.nextElementSibling.hidden=!revisit(a);
    }
  }
  function invitation(host,spot){
    if(!enabled())return;
    const p=state.player,a=read(p);
    if(spot==='kirimina'){
      if(!a.published||!root.RondoHarbor?.course(a.wake))return;
      const b=button(host,'',()=>{if(state.player===p)open('harbor')},'ro-invite rh-invite');
      const copy=el('span');
      copy.append(el('small','','赤い帽子の子　／　ミミの絵地図'),el('b','',a.harbor?'またふたりで舟遊び　最高 '+a.harbor.best+' / 8':'「ミミちゃん、ぼくと走って！」'));
      b.append(image('images/story/late/rondo_letter.webp'),copy,el('i','','›'));
      if(a.ruins?.clears)button(host,a.ruins.paper?'きりみな通信を読む・再戦する　›':'赤い舟と元宮の絵地図で競走　›',()=>{if(state.player===p)open('paper')},'ro-again rd-port');
      return;
    }
    if(spot==='dadake'&&!(p.islandPlay?.residents?.p?.tsuzuri?.n>=3))return;
    if(spot==='kiko'&&!a.seen)return;
    const b=button(host,'',()=>{
      if(p!==state.player)return;
      if(spot==='rondo'||spot==='kiko'||read(p).published)open();else travel();
    },'ro-invite');
    const copy=el('span');
    copy.append(el('small','',badge(a)),el('b','',title(a)));
    b.append(image(photo),copy,el('i','','›'));
    if(spot==='rondo'||spot==='kiko'){
      const next=button(host,'ポロと遺跡に再挑戦　›',()=>{if(state.player===p)open('expedition')},'ro-again');
      next.hidden=!revisit(a);
      if(spot==='rondo')sketchShelf(host,p);
    }
  }
  // 実際に島を歩く。同行、到着時の案内、足跡も通常どおり。
  function sketchPost(p,id){
    return p.sns?.myPosts?.slice().reverse().find(entry=>entry?.subject?.kind==='rondo'&&entry.subject.id===id&&
      entry.replies?.length&&root.snsPersonalPostSubject?.(entry.subject,entry.img));
  }
  // 遠征中は描くだけ。島へ戻ったときは、描いた絵そのものから読者に聞ける。
  function sketchShelf(host,p=state.player,fromPaper=null){
    if(!root.broadcastOn?.()||!root._igCompose||!root.RondoRuinsUI)return;
    const pages=root.snsRondoPages?.();
    if(!pages?.length)return;
    const shelf=el('section','ro-sketch-shelf');
    const title=el('div','ro-shelf-title','島の人に絵を見せる');
    const strip=el('div','ro-shelf-pages');
    let posted=0;
    for(const {ref} of pages){
      const id=ref.id,i=root.RondoRuins.sheetIndex(id);
      const post=sketchPost(p,id),name=root.RondoRuins.finds[i][0];
      const b=button(strip,'',()=>{
        if(state.player!==p||!root.snsRondoPages().some(q=>q.ref.id===id))return;
        const saved=sketchPost(p,id);
        if(saved){
          if(!fromPaper||fromPaper.leave())root._igMyPostDetail(saved);
        }else root._igCompose({drawing:id,...fromPaper?.editor});
      },'ro-shelf-page');
      b.dataset.place=id;b.title=name;
      b.append(root.RondoRuinsUI.sketch(i));
      b.setAttribute('aria-label',name+'　'+(post?'届いた返信を読む':'投稿を作る'));
      if(post){posted++;b.append(el('i','','返信'))}
    }
    if(posted===pages.length)title.textContent='絵に届いた返事を読む';
    else if(posted)title.textContent='島の人に見せる・返事を読む';
    shelf.append(title,strip);host.append(shelf);
  }
  function travel(mode){
    if(!enabled())return;
    const p=state.player;
    const a=read(p);
    if(!a.seen)warmLake();
    const rondo=mode==='expedition'?'元宮の入口へ':a.seen?title(a):'水面をのぞく';
    visit(p,'rondo',rondo,mode==='expedition'?'expedition':false);
  }
  // 「霧港へ」も、元宮と同じく到着したら選んだ相手の前まで。
  function visit(p,spot,rondo,mode){
    const here=state.ui.screen==='konron_map'&&kmTourHere()===spot&&document.querySelector('#km-panel .rh-invite');
    if(spot==='kirimina'&&here)return open(mode);
    if(!kmGotoSpot(spot,{deferGift:true,rondo}))return;
    const anchor=document.querySelector('#km-panel .ro-invite');
    kmAfterTalk(()=>{
      if(!anchor?.isConnected||p!==state.player||state.ui.screen!=='konron_map'||kmTourHere()!==spot)return;
      if(document.querySelector('.dlg-overlay:not(.hidden),dialog[open],.kmr,.ipg'))return;
      open(mode);
    },80);
  }
  function snapshot(p){
    const a=read(p);
    if(!a.published||!preRace(p))return null;
    const {film,...record}=a.airRecord||{};
    const issue=a.ruins?.clears&&(a.ruins.gale||a.ruins.paper);
    return a.wake?{cover:a.cover,wake:a.wake,...(issue?{issue}:{}),...(a.ink?{ink:a.ink}:{}),airRecord:a.airRecord?record:null,...(a.photo?{photo:a.photo.slice()}:{}),...(a.harbor?{harbor:{...a.harbor}}:{}),...(Number.isInteger(a.illustration)?{illustration:a.illustration}:{})}:{cover:a.cover,moves:a.paths[a.cover]};
  }
  function drawRoute(host,m,moves){
    const {steps,history}=G.trace(m,moves);
    const view=vector('0 0 360 180','ro-trace','ミミの絵地図。人が'+steps[0]+'歩、竜が'+steps[1]+'歩。');
    const points=b=>history.map(s=>xy(0,s[b]));
    const tracks=[0,1].map(b=>{
      const shift=b?5:-5,pts=points(b);
      return '<g class="ro-ink'+b+'" transform="translate('+shift+' '+shift+')">'+
        '<polyline points="'+pts.map(v=>v.join(',')).join(' ')+'"/>'+
        '<g class="ro-dot" transform="translate('+pts[0].join(' ')+')"><circle r="11"/><g fill="#fbf3d6" transform="scale(.65)">'+ink[b]+'</g></g></g>';
    });
    view.innerHTML=tracks.join('')+'<g transform="'+at(0,m.start[0])+'" fill="#ab552b" stroke="#ffedc4" stroke-width="1.5">'+star+'</g>';
    host.append(view);
    if(calm()||!view.animate)return;
    for(const b of [0,1]){
      const dot=view.querySelectorAll('.ro-dot')[b];
      const frames=points(b).map(([x,y])=>({transform:'translate('+x+'px,'+y+'px)'}));
      dot.animate(frames,{delay:150,duration:Math.min(8000,Math.max(1800,moves.length*278)),fill:'forwards'});
    }
  }
  // 発行した時点の地図。後から遊んだ人の記録を遡って使わない。
  function readers(host,page){
    if(!page||![0,1,2].includes(page.cover))return;
    const wake=page.wake&&root.RondoWake.restore(page.wake);
    if(wake?!wake.finished:!G.trace(G.maps[page.cover],page.moves)?.complete)return;
    const box=el('section','ro-readers');
    const seats=el('div','rp-stands');box.append(seats);
    seats.append(image('images/story/late/rondo_readers.webp','','神兎の木のベンチで赤い帽子の子とおばあさんが、ミミの絵地図を指で走る。'));
    const note=el('div','ro-response');
    const school=wake&&page.cover===0&&wake.shoal>1;
    note.append(el('small','','神兎大レース　／　発走を待つ席で'));
    note.append(el('b','',school?'「おばあちゃん、指を離さないで。'+wake.shoal+'匹、ちゃんと来てるよ！」':wake?['「おばあちゃん、金の魚はこっち！」','「橋だよ。せーの、ぴょんっ！」','「ポロが来たっ。もっと速く！」'][page.cover]:['「おばあちゃん、そこで曲がるんだよ！」','「あっ、石段がない！　今のうちっ！」','「ここがはじまり。せーのっ！」'][page.cover]));
    const show=echo=>{path.replaceChildren();if(wake)RondoLake.replay(path,wake,echo);else drawRoute(path,G.maps[page.cover],page.moves)};
    const fold=el('div','rp-fold');note.append(fold);
    const path=button(fold,'',()=>show(),'ro-stub');
    path.setAttribute('aria-label','二人が走った絵地図を再生');
    show();
    const run=wake&&root.RondoAir.check(page.airRecord);
    if(wake&&Number.isInteger(page.illustration)&&phrases[page.illustration]){
      const line=el('div','rd-memory');
      line.append(root.RondoRuinsUI.sketch(page.illustration),el('b','',phrases[page.illustration]));fold.append(line);
    }else note.append(el('span','',run?(run.won?'「ぼくもポロの勝ち！　次、おばあちゃんと交代！」':'「ミミとおんなじ！　今度はぼくがポロ！」'):'「あっ、負けた！　……もう一回！」'));
    const photo=run&&root.RondoCamera?.check(page.photo);
    if(photo){
      const ticket=button(seats,'',()=>{
        const close=ticket.getAttribute('aria-expanded')==='true';
        ticket.setAttribute('aria-expanded',String(!close));
        ticket.setAttribute('aria-label',close?'子どもが持ってきたポロの写真を開く':'写真を閉じる');
        seats.classList.toggle('rp-open',!close);sound('unfold');
      },'rp-ticket');
      ticket.setAttribute('aria-label','子どもが持ってきたポロの写真を開く');
      ticket.setAttribute('aria-expanded','false');
      const print=el('span','rp-still');
      ticket.append(print,el('b','rp-reply',Math.abs(photo[9]-180)<65?'「おばあちゃん、ポロ、こっち見てる！」':
        photo[2]<25?'「ポロの足、水につきそう！」':'「ぼくもポロのまね！　両手をひろげて！」'));
      requestAnimationFrame(()=>{
        if(!print.isConnected)return;
        // 印画紙の原寸で一度だけ描き、拡大後にも同じ一枚を見せる。
        print.classList.add('rp-develop');
        root.RondoCamera.still(print,photo);
      });
    }
    if(wake?.extras){
      // 届けた時点の欄外だけ。発走後に描き足した手帖はこの席には届かない。
      const bits=[0,1,2].filter(i=>wake.extras&(1<<i));
      const voices=['「おばあちゃん、星が出てる！　まだお昼なのに！」','「あの窓のとこ。虹がかかってるよ！」','「雨つぶの中に、竜が二頭もいるよ！」'];
      let index=-1;
      const leaf=button(seats,'',()=>{
        index=index+1<bits.length?index+1:-1;
        turn();sound('unfold');
      },'rp-leaf');
      const art=el('span','rw-margin'),line=el('b','rp-voice');
      leaf.append(art,line);
      function turn(){
        const i=bits[Math.max(0,index)];
        art.style.backgroundPosition='center '+i*50+'%';
        line.textContent=voices[i];
        leaf.setAttribute('aria-expanded',String(index>=0));
        leaf.setAttribute('aria-label',index<0?'欄外の絵を広げる':line.textContent+(index+1<bits.length?'　次の絵へ':'　絵を閉じる'));
        leaf.dataset.corner=index<0?'＋':index+1<bits.length?'›':'×';
        seats.classList.toggle('rp-reading',index>=0);
      }
      turn();
    }
    if(wake&&page.ink){
      const peek=el('details','rd-read rp-reader-issue');
      peek.append(el('summary','','「あっ、ポロとおんなじ翼！」'));
      root.RondoInk.keepsake(peek,page.ink,true);
      if(peek.querySelector('button')){
        note.append(peek);
        peek.addEventListener('toggle',()=>{
          if(peek.open&&peek.isConnected&&peek.getBoundingClientRect().bottom>innerHeight-8)
            peek.scrollIntoView({block:'nearest'});
        });
      }
    }
    const issue=wake&&page.issue&&root.RondoRuins.stats({paper:page.issue}).paper;
    if(issue){
      const fold=el('details','rd-read rp-reader-issue');
      fold.append(el('summary','','「ミミちゃん、きょうはぼくも書くよ！」'));
      root.RondoRuinsUI.headline(fold,issue);
      note.append(fold);
    }
    const harbor=wake&&root.RondoHarbor?.stamp(page.harbor);
    if(harbor){
      const bells=el('button','rh-echo',harbor.best===8?'「ミミちゃん！　あの歌、覚えてる？」':harbor.best?'「あっ、港で一緒に鳴らした音だよ！」':'「あのときみたいに、ぼくが赤い舟ね！」');
      const songTitle=bells.textContent;
      bells.type='button';bells.onclick=()=>{
        if(bells.disabled)return;
        bells.disabled=true;path.disabled=true;
        bells.textContent=songTitle;
        if(path.getBoundingClientRect().top<48)path.scrollIntoView({block:'center'});
        show({song:harbor.song,play(i){
          bells.dataset.beat=i+1;
          if(harbor.song&(1<<i))sound('rondoLight',root.RondoHarbor.tones[i]);
          else sound('rondoSplash',.72);
        },done(){
          path.disabled=false;bells.disabled=false;delete bells.dataset.beat;
          bells.textContent=harbor.best===8?'「おばあちゃん、最後まで歌えたよ！」':harbor.best?'「ほらね、ここで鳴ったでしょ！」':'「ぼくも！　もう一回、せーのっ！」';
          bells.setAttribute('aria-label',bells.textContent+'　霧港の舟の音をもう一度聴く');
        }});
      };
      note.append(bells);
    }
    box.append(note);host.append(box);return true;
  }
  let changedElsewhere=false;
  root.addEventListener('storage',e=>{
    if(!root.chapter5Preview&&typeof SAVE_KEY!=='undefined'&&(e.key===SAVE_KEY||e.key===null))changedElsewhere=true;
  });
  function open(quick=false){
    const flightOnly=quick===true&&!!root.chapter5Preview;
    const directPreview=quick==='ruins'&&!!root.chapter5Preview;
    if(!enabled()||document.querySelector('.ro-window'))return;
    const p=state.player,a=read(p);
    const dialog=el('dialog','ro-window'),frame=el('div','ro-frame'),nav=el('nav','ro-bar');
    const expedition=quick==='expedition'&&accessible(a);
    const ruinsOnly=directPreview||expedition&&!a.wake?.finished;
    dialog.setAttribute('aria-label','ロンド元宮　水鏡の足あと');
    const close=button(nav,'‹ 戻る',()=>goBack(),'ro-exit');
    function goBack(){
      if(!info.hidden)return closeGuide();
      const proof=main.querySelector('.rw-proof[aria-pressed="true"]');
      if(proof)return proof.click();
      if(voyage?.requestLeave)voyage.requestLeave();else exit();
    }
    const heading=el('b','','ロンド元宮');nav.append(heading);
    function galleryHelp(){
      const copy=info.querySelectorAll('p');
      if(main.querySelector('.ri-panel')){
        info.firstChild.textContent='壁画の写し絵';
        copy[0].textContent='紙にうっすら透けた線を指でこすってみよう。';
        copy[1].textContent='大きな翼と、その傍らを走る人を探してね。';
        copy[2].textContent=ruinsOnly?'見つけたふたりを何度でも写せます。':a.published?'何度でも写せます。発行済みの記事はそのままです。':'両方が浮かぶと、紀行に写し絵が残ります。';
      }else{
        info.firstChild.textContent='水の回廊';
        copy[0].textContent='光の当たる場所を指で動かして、石の壁に彫られた姿を手帖に写します。';
        copy[1].textContent='水面をなぞると、光は反対向きに動きます。';
        copy[2].textContent='壁画の中の人と竜を見つけましょう。';
      }
    }
    function closeGuide(){
      info.hidden=true;main.inert=false;
      help.setAttribute('aria-expanded','false');help.focus({preventScroll:true});
    }
    const help=button(nav,'？',()=>{
      if(!info.hidden)return closeGuide();
      info.querySelector('.rd-signs')?.remove();
      if(frame.dataset.mode==='gallery')galleryHelp();
      if(frame.dataset.mode==='ruins'&&voyage?.guide)info.firstChild.after(voyage.guide(closeGuide));
      info.hidden=false;main.inert=true;info.scrollTop=0;
      help.setAttribute('aria-expanded','true');
      (info.querySelector('[aria-pressed=true]')||info.lastChild).focus({preventScroll:true});
    },'ro-help');
    help.setAttribute('aria-label','水鏡の遊び方');
    const info=el('div','ro-info');info.hidden=true;
    info.append(el('b','','水鏡の足あと'),el('p','','金の足あとが人、青い爪あとが竜。道を指でなぞると両方が進みます。竜は水に映るので、上下だけ逆。'),el('p','','道が切れたら、もう片方だけが進みます。二つの道の光を全部集めましょう。矢印キーでも遊べます。'),el('p','','何度でも戻れます。お金も日数もかかりません。'));
    button(info,'わかった',closeGuide,'ro-primary');
    const main=el('div','ro-main'),notice=el('div','ro-notice');
    notice.setAttribute('role','alert');notice.hidden=true;
    const mute=button(nav,'',()=>{root.Sfx.setMuted(!root.Sfx.isMuted());updateMute()},'ro-mute');
    function updateMute(){mute.textContent=root.Sfx?.isMuted()?'消音中':'音あり'}
    updateMute();mute.hidden=!root.Sfx;
    frame.append(nav,main,info,notice);dialog.append(frame);
    document.body.append(dialog);dialog.showModal();
    let voyage=null,onKey=null,dirty=false,job=0,retry=null,finished=false,raw=JSON.stringify(p.rondoTrip);
    let resumeFocus=null;
    function resumeSave(){
      if(notice.hidden)return;
      notice.hidden=true;nav.inert=info.inert=false;main.inert=!info.hidden;
      if(resumeFocus?.isConnected)resumeFocus.focus({preventScroll:true});
      if(!dialog.contains(document.activeElement))close.focus({preventScroll:true});
      resumeFocus=null;
    }
    function persist(){
      clearTimeout(job);
      if(!dirty)return true;
      const old=p.rondoTrip;
      const conflict=changedElsewhere||p!==state.player||JSON.stringify(old)!==raw;
      if(!conflict){
        try{
          p.rondoTrip=JSON.parse(JSON.stringify(a));
          if(saveGame()!==false){
            raw=JSON.stringify(p.rondoTrip);dirty=false;resumeSave();return true;
          }
        }catch{}
        if(old===undefined)delete p.rondoTrip;else p.rondoTrip=old;
      }
      if(notice.hidden)resumeFocus=document.activeElement;
      main.inert=info.inert=nav.inert=true;
      notice.replaceChildren(el('p','',conflict?'別の保存に切り替わりました。読み込み直してください。':'保存できませんでした。空き容量を確認して、もう一度お試しください。'));
      if(!conflict)button(notice,'もう一度保存',()=>{if(persist()){const done=retry;retry=null;done?.()}},'ro-primary');
      button(notice,'保存せず閉じる',()=>exit(true),'ro-sub');notice.hidden=false;
      notice.querySelector('button').focus({preventScroll:true});
      return false;
    }
    function checkpoint(then){
      dirty=true;retry=then;
      if(persist()){retry=null;then?.()}
    }
    function hold(){
      dirty=true;clearTimeout(job);if(notice.hidden)job=setTimeout(persist,350);
    }
    function exit(discard=false){
      if(finished)return;
      if(!discard)voyage?.flush();
      if(!discard&&dirty&&!persist()){retry=()=>exit();return}
      voyage?.dispose();voyage=null;
      finished=true;clearTimeout(job);
      root.removeEventListener('pagehide',pageSave);
      document.removeEventListener('visibilitychange',blurSave);
      dialog.close();dialog.remove();
      if(p===state.player){
        refresh();
        document.querySelector('.sa-pin[data-id="rondo"]')?.dispatchEvent(new Event('rondochange'));
      }
    }
    function pageSave(){voyage?.flush();if(dirty&&notice.hidden)persist()}
    function blurSave(){if(document.hidden)pageSave()}
    root.addEventListener('pagehide',pageSave);
    document.addEventListener('visibilitychange',blurSave);
    const cancelDialog=e=>{e.preventDefault();
      const cancel=dialog.querySelector(".ig-compose .navpop-cancel");
      if(cancel)return cancel.click();
      if(!notice.hidden)return;
      if(!info.hidden)closeGuide();else goBack()};
    dialog.oncancel=cancelDialog;
    dialog.onkeydown=e=>{
      // 連続して見直し→再挑戦→帰還しても、ブラウザの暗黙の閉じ方に任せない。
      if(e.key==='Escape'&&!dialog.querySelector('dialog[open]')){
        e.preventDefault();e.stopPropagation();if(!e.repeat)cancelDialog(e);return;
      }
      if(e.target.closest(".ig-compose")||e.ctrlKey||e.altKey||e.metaKey||!info.hidden||!notice.hidden)return;
      if((e.key===' '||e.key==='Enter')&&e.target.closest?.('button,summary'))return;
      if(onKey?.(e.key,e.repeat)){e.preventDefault();e.stopPropagation()}
    };
    function show(mode,label){
      voyage?.dispose();voyage=null;
      main.replaceChildren();main.scrollTop=0;
      frame.classList.remove('ro-fold');frame.dataset.mode=mode;heading.textContent=label;
      onKey=null;info.hidden=true;main.inert=false;info.querySelector('.rd-signs')?.remove();
      help.setAttribute('aria-expanded','false');help.setAttribute('aria-label',label+'の遊び方');
      close.focus({preventScroll:true});
      const copy=info.querySelectorAll('p');
      close.textContent=mode==='ruins'?'‹ 帰還':'‹ 戻る';
      if(mode==='camera'){
        info.firstChild.textContent='ポロと紙舟';
        copy[0].textContent='写真を左右になぞると、ポロの顔が見えます。';
        copy[1].textContent='下のつまみで、いま飛んだ道を巻き戻せます。';
        copy[2].textContent=a.published||flightOnly?'好きな一枚を端末に保存できます。':'好きな一枚を絵地図と一緒に届けられます。';
      }else if(mode==='harbor'){
        info.firstChild.textContent='霧港の舟遊び';
        copy[0].textContent='赤い舟はあの子、白い舟はミミ。あなたが紀行に載せた道を走ります。';
        copy[1].textContent='押すと速く、離すとゆっくり。金色の線が右端に届く瞬間に、白い舟が真ん中の帯にいれば音が鳴ります。';
        copy[2].textContent='ボタンを押すとスタート。スペースキーでも遊べます。';
      }else if(mode==='ruins'){
        info.firstChild.textContent='元宮の探索';
        copy[0].textContent='床をタップで移動。途中でタップすると止まります。長押しで足元を確認。';
        copy[1].textContent='下見で道をなぞって試走。時間を戻すと、その場から飛べます。試走中は体力も風も減りません。';
        copy[2].textContent='帰還すると記録と絵が残り、次は第１層から。';
      }else if(mode==='gallery'){
        galleryHelp();
      }else if(mode==='air'){
        info.firstChild.textContent='ポロで飛ぶ';
        copy[0].textContent='上下左右にドラッグ。金の光をタップすると、ポロがそこへ向かいます。矢印キー、WASDでも飛べます。';
        copy[1].textContent=a.airIntro?'金の魚か石橋を選ぶと、その方へ飛びます。分かれ道で操縦すれば、途中でも行き先を変えられます。':'水面すれすれと紙舟の後ろで加速します。滝の上の矢印をタップして風をつかんだら、水面を押して急降下！';
        copy[2].textContent='飛行中は右上のⅡでひと休み。途中で戻るとその飛行のスタートからです。';
      }else if(mode==='wake'){
        info.firstChild.textContent='紙舟とポロ';
        copy[0].textContent='引っぱった向きに紙舟が進みます。行きたい水面をタップしても、全景に航路を描いても遊べます。';
        copy[1].textContent='西で金の魚を８匹追い、東で石橋の青い輪に跳び込もう。ふたつの絵に、入口の手がかりがあります。';
        copy[2].textContent=a.wake?.finished?'寄り道のスケッチは手帖に残ります。次の舟遊びはスタートから。':'矢印かWASDで操舵、スペースで跳躍、Mで全景。入口が見つかるまでは、戻っても続きから。';
      }else if(mode==='board'){
        info.firstChild.textContent='水鏡の足あと';
        copy[0].textContent='金の足あとが人、青い爪あとが竜。両方の光を集めよう。湖の中は上下が逆。';
        copy[1].textContent='道が切れると、もう片方だけが進めます。矢印キーでも遊べます。';
        copy[2].textContent='何度でもやり直せます。';
      }else{
        info.firstChild.textContent='ロンド元宮の取材';
        copy[0].textContent='湖に映った石柱と参道の石柱をつないで、ミミの絵地図を開きます。';
        copy[1].textContent='絵地図の中ではポロと一緒に水路を走れます。自分でたどった道を紀行に載せられます。';
        copy[2].textContent='いつでも戻れます。お金も日数もかかりません。';
      }
    }
    function backToTrip(host){
      if(preRace(p))button(host,'第５話の地図へ',()=>{exit();if(finished&&state.player===p)renderShinganRace()},'ro-sub');
      button(host,'旅に戻る',()=>exit(),'ro-sub');
    }

    const inkPost={
      leave(){exit();return finished},
      editor:{host:dialog,beforePost:()=>state.player===p&&persist(),afterPost:()=>exit()}
    };
    function ruins(match=false){
      const paper=match===true&&!!(a.ruins?.clears&&a.published);
      show('ruins',paper?'霧港　絵地図レース':'ロンド元宮');
      if(paper){
        info.firstChild.textContent='赤い舟と絵地図レース';
        const lines=info.querySelectorAll('p');
        lines[0].textContent='絵地図を開いて、あの子と勝負。５層の合計歩数が少ない方の勝ち。出口はどちらの門でもいい。';
        lines[1].textContent='赤い舟は点線に沿って太陽から門へ。１層に一度、舟の隣や同じ場所から星まで風を減らさず飛べます。';
        lines[2].textContent='紙の上なので探索の記録は変わりません。あの子が一番いい勝負を記事にしてくれます。';
      }
      voyage=root.RondoRuinsUI.mount(main,{
        paper,journal:()=>journal(),
        seram:root.IslandDiscovery?.exportDiscoveries(p.islandDiscovery).some(d=>d.caseId==='dragon_trace'),
        share:root.broadcastOn?.()&&root._igCompose?drawing=>{
          if(!root.snsRondoPages?.().some(c=>c.ref.id===drawing))return;
          root._igCompose({drawing,...inkPost.editor});
        }:null,
        outfit:fifthStoryOutfit(p),stats:a.ruins,calm:calm(),leave:()=>exit(),
        pause:()=>!info.hidden||!notice.hidden||!dialog.open,
        persist:(record,done)=>{a.ruins=record;checkpoint(()=>{refresh();done()})},
        success:run=>gallery(a.published||ruinsOnly||!!a.airSkip||!!a.airRecord,run.room.partnerSun!=null)
      });
      onKey=(k,repeating)=>voyage?.keyboard?.(k,repeating);
    }
    function gallery(revisit=false,shared=false){
      show('gallery','水の回廊');
      const room=el('section','rg-room'),wall=el('div','rg-wall'),veil=el('div','rg-veil');
      wall.append(image('images/story/late/rondo_relief.webp','','水が差し込む石の回廊'),veil);
      const caption=el('div','rg-caption'),msg=el('p','','ポロ、あの水の中……何か映ってます！');
      const tip=el('b','','奥へ続く石段を降りる');
      const start=button(caption,'水の回廊に入る',enter,'ro-primary');
      caption.prepend(msg,tip);room.append(wall,caption);main.append(room);
      const lamps=[el('i','rg-ray rg-dragon'),el('i','rg-ray rg-runner')];
      const waves=el('div','rg-water');
      waves.setAttribute('aria-hidden','true');
      for(let i=0;i<36;i++){
        const part=el('i');
        part.style.left=(18+(i*37)%65)+'%';part.style.top=(48+(i*17.71)%27)+'%';
        part.style.setProperty('--speed',(1.5+(i*1.35)%2.7)+'s');
        part.style.setProperty('--start',-(i*.67)+'s');waves.append(part);
      }
      wall.append(...lamps,waves);
      let inside=false,found=0,x=.5,y=.43,drag=null,press=null;
      function copyWall(){
        if(press||found!==3)return;
        const trigger=room.querySelector('.rg-take');
        wall.inert=caption.inert=trigger.inert=true;
        function done(){
          press.remove();press=null;
          wall.inert=caption.inert=trigger.inert=false;
          if(a.ink)trigger.textContent='写し絵をもう一度';
          voyage=null;trigger.focus({preventScroll:true});
        }
        press=root.RondoInk.mount(room,{close:done,locked:a.published||ruinsOnly,save:strokes=>{
          if(a.published||ruinsOnly)return;
          a.ink=strokes;checkpoint();
        }});
        voyage={requestLeave:done,flush(){},dispose(){press?.remove()}};
        sound('unfold');
      }
      function enter(){
        if(inside)return;
        start.remove();inside=true;room.classList.add('rg-in');
        msg.textContent=shared?'ポロが取った太陽、翼のところで光ってる……！':'さっきの太陽が、水に映ってる……。';
        tip.textContent=shared?'もう一つの光を指で動かそう':'指で光を動かして、壁画を照らそう';
        if(shared){found=1;lamps[0].classList.add('rg-stays')}
        sound('unfold');scan(x,y);
      }
      function scan(u,v){
        if(!inside||found===3)return;
        x=Math.max(.04,Math.min(.96,u));y=Math.max(.04,Math.min(.8,v));
        const h=y>.47?.94-y:y;
        wall.style.setProperty('--x',100*x+'%');wall.style.setProperty('--y',100*h+'%');
        const old=found;
        if(Math.hypot((x-.43)*.55,h-.278)<.109)found|=1;
        if(Math.hypot((x-.72)*.55,h-.36)<.093)found|=2;
        if(old===found)return;
        lamps.forEach((lamp,i)=>{if(found&(1<<i))lamp.classList.add('rg-stays')});
        sound('rondoLight',1+.12*found);
        if(found!==3){
          msg.textContent=found===1?'走ってる竜だ！　そのすぐ右にも……。':'走ってる人だ！　左に見えるのは、翼？';
          tip.textContent='もう片方も光で照らそう';return;
        }
        room.classList.add('rg-lit');sound('standBell');
        tip.replaceChildren(el('small','','聖龍レースの起こり'),document.createTextNode('「速さを競い、共に走る」'));
        const first=shared?'ポロ、ほら。ここでは隣にいるよ。':'どっちが勝ったか、彫ってないんだ。';
        const last=ruinsOnly||revisit?'……ふたりとも、楽しそう！':'ねえ、ポロ。帰りは競走しよっか！';
        msg.replaceChildren(document.createTextNode(first),el('br'),document.createTextNode(last));
        caption.prepend(tip);
        button(caption,ruinsOnly?'入口に戻る':revisit?'紀行に戻る':'ポロで紙舟を追いかける',()=>ruinsOnly?ruins():revisit?journal():fly(),'ro-primary');
        if(!revisit){a.gallery=true;checkpoint()}
        button(room,a.ink?'写し絵をもう一度':a.published||ruinsOnly?'紙を当ててみる':'手帖に写す',copyWall,'rg-take');
      }
      function point(e){
        const r=wall.getBoundingClientRect();
        scan((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
      }
      wall.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0||found===3)return;
        if(!inside)enter();
        drag=e.pointerId;wall.setPointerCapture(drag);point(e);
      };
      wall.onpointermove=e=>{if(e.pointerId===drag)point(e)};
      wall.onpointercancel=wall.onpointerup=()=>{drag=null};
      onKey=k=>{
        if(found===3||!k.startsWith('Arrow'))return false;
        if(!inside)enter();
        scan(x+.048*((k==='ArrowRight')-(k==='ArrowLeft')),y+.035*((k==='ArrowDown')-(k==='ArrowUp')));return true;
      };
    }
    function fly(short=false){
      show('air',short?'空から見つけた道':'手帖の中のレース');
      function land(west){
        a.airIntro=false;
        if(!west)Object.assign(a.wake,{x:1046,y:638,angle:-.75});
        checkpoint(()=>sail());
      }
      voyage=root.RondoSoar.mount(main,{
        short,best:a.airBest,sign:!short&&a.wake?.order==='ew'?-1:1,
        pause:()=>!info.hidden||!notice.hidden||!dialog.open,
        skip:west=>{
          if(flightOnly)return exit();
          if(short)return land(west!==false);
          if(a.published||a.airRecord)return journal();
          a.airSkip=true;checkpoint(()=>journal());
        },
        finish:s=>{
          if(short)return land(s.west);
          const current=s.stamp,previous=a.airBest?.time,improved=!a.airBest||current.time<a.airBest.time;
          if(improved){const {film,...best}=current;a.airBest=best}
          if(flightOnly)return flightResult(current,improved,previous);
          // 写真を選んだ回の飛行はそのまま残す。自己ベストは別に更新する。
          if(!a.published&&!a.photo&&(!a.airRecord||current.time<a.airRecord.time))a.airRecord=current;
          checkpoint(()=>flightResult(current,improved,previous));
        }
      });
    }
    function camera(rec,back,initial=null){
      show('camera','ポロと紙舟');
      voyage=root.RondoCamera.mount(main,{
        rec,sign:a.wake?.order==='ew'?-1:1,initial,back,
        save:flightOnly||a.published?null:photo=>{
          a.airRecord=rec;a.photo=photo;
          checkpoint(()=>{sound('unfold');journal(null,true)});
        }
      });
    }
    function flightResult(rec,improved,previous=null){
      show('result','手帖の中のレース');
      const sheet=el('section','ra-result'),head=el('header'),foot=el('footer');
      head.append(el('small','','ダコン湖　／　七百二十メートル'),
        el('h2','',rec.won?'ポロが先に着いた！':'紙舟が先に着いた！'));
      const time=root.RondoSoar.format;
      foot.append(el('strong','',time(rec.time)),el('div','ra-record',(improved?previous?'自己ベストを '+time(previous-rec.time)+'短縮！':'初タイム':'ベスト '+time(a.airBest.time))+'　／　紙舟 35.55秒'),
        el('div','ra-record','光 '+rec.gems+'　／　急降下 '+rec.dives+'　／　接触 '+rec.hits),
        el('p','',rec.won?'「ポロ、もう一回！　次はわたしが勝ちますから！」':
          !rec.dives?'滝の上の矢印に触れて、風をつかんだら水面へ！':rec.low<60?'水面すれすれを飛んで、もうひと勝負？':rec.hits>2?'石柱のてっぺんを越えて、風に乗ってみよう。':'金の光をつないだら、追い越せるかも。'));
      if(!flightOnly)button(foot,a.published?'紀行に戻る':'あの子に届ける絵地図を描く',()=>journal(),'ro-primary');
      button(foot,'もう一度、紙舟と勝負',()=>fly(),flightOnly?'ro-primary':'ro-sub');
      if(flightOnly)button(foot,'元宮の取材を初めから',()=>{exit();open()},'ro-sub');
      const shot=root.RondoCamera.cover(rec,a.wake?.order==='ew'?-1:1);
      const card=button(sheet,'',()=>camera(rec,()=>flightResult(rec,improved,previous),shot),'rp-card');
      const image=el('span','rp-still');
      const passes=root.RondoCamera.battles(rec);
      card.append(image,el('b','',passes.length>1?'抜き合いを見返す　›':passes.length?'追い越した一瞬へ　›':'ポロの顔を見にいく　›'));
      sheet.prepend(head);sheet.append(foot);main.append(sheet);
      voyage=root.RondoCamera.still(image,shot);
    }
    function sail(again=false,openScraps=false){
      show('wake','ミミの絵地図');
      const draft=again&&!a.published;
      let newSketch;
      const returnToPage=()=>journal(null,false,newSketch);
      if(openScraps){
        close.textContent=draft?'‹ 下書き':'‹ 紀行';
        const copy=info.querySelectorAll('p');
        info.firstChild.textContent='湖畔のスケッチ';
        copy[0].textContent='泉、石窓、花から、描きたい景色を選びます。';
        copy[1].textContent='虫めがねで絵地図をなぞって、気になるところで指を離してみよう。';
        copy[2].textContent=draft?'紙舟で着いた場所の絵が、下書きの欄外に加わります。':'紙舟で見つけた絵は、掲載済みの紀行のあとに手帖の追記として残ります。';
      }
      voyage=root.RondoLake.mount(main,again?null:a.wake,{
        pause:()=>!info.hidden||!notice.hidden||!dialog.open,
        store:record=>{a.wake=record;hold()},
        margins:again?(a.wake.extras|a.margins):0,openScraps,
        collect:(bits,id)=>{
          if(!again)return;
          if(openScraps)newSketch=id;
          if(draft)a.wake.extras=bits;else a.margins=bits;
          checkpoint();
        },
        leaveLabel:draft?'下書きに戻る':'記事に戻る',
        finish:record=>{
          if(again)return journal(openScraps?null:record);
          a.wake=record;a.cover=record.order==='ew'?1:0;
          checkpoint(()=>a.airRecord||a.airSkip?journal():a.ruins?.clears?gallery():ruins());
        },
        again:again?a.wake.trail:null,leave:returnToPage
      });
      if(openScraps)voyage.requestLeave=returnToPage;
    }
    function journal(comparison=null,focusPhoto=false,newSketch){
      show('article',a.published?'ミミの紀行':'ミミの下書き');
      const book=el('article','ro-sheet rw-article');
      const banner=el('header','ro-banner');
      banner.append(el('small','','ロンド元宮　／　文と絵　ミミ'),el('h2','','いちばん最初のレース'));
      book.append(banner,el('p','','一着の名前は、見つかりませんでした。ロンド元宮に残っていたのは、竜と人の約束です。'),
        el('blockquote','','「速さを競い、共に走る」'),el('small','','聖龍レースの起こり　／　爆走の契り'));
      if(a.ink)root.RondoInk.keepsake(book,a.ink);
      const voice=el('p','rw-prose'),bar=el('div','ro-cover');
      function reveal(top,bottom){
        const box=main.getBoundingClientRect(),from=top.getBoundingClientRect(),to=bottom.getBoundingClientRect();
        if(to.bottom>box.bottom-14)main.scrollTop+=Math.min(from.top-box.top-8,to.bottom-box.bottom+14);
      }
      const paper=el('div','rw-print');
      const print=button(paper,'',()=>preview(true),'ro-stamp');
      print.setAttribute('aria-label','ポロと走った道をもう一度たどる');
      const details=el('span','ro-counts');paper.append(details);
      const copy=[
        '魚たちが水の中の階段を下りていく。わたしが追いかけて、ポロも追いかけて。もうすっかり、レースでした。',
        '橋を跳び越すとき、ほんの一瞬だけ、石の竜と同じ眺めになりました。桟橋の下の小さな入口、きみにも見える？',
        'いちばん速いのは、どっち？　紙舟のわたしと、空を飛ぶポロ。きみも、指で走ってみてください。'
      ];
      const rec=comparison||a.wake;
      function preview(effect){
        [...bar.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(a.cover===i)));
        banner.dataset.subject=['w','e','duo'][a.cover];
        voice.textContent=a.cover===0&&rec.shoal>1?
          '金の魚を追いかけて、曲がって、曲がって。ふり返ったら、今度は'+rec.shoal+'匹がわたしを追いかけていました。':copy[a.cover];
        print.replaceChildren();root.RondoLake.replay(print,rec);
        details.textContent=(comparison?'もう一度走った道':root.RondoLake.names[a.cover])+'　／　▶ 航跡を再生';
        if(effect)sound('unfold');
      }
      book.append(voice,paper);
      if(a.photo){
        const strip=el('figure','rp-strip'),pic=el('span','rp-still');
        const target=a.published?strip:button(strip,'',()=>camera(a.airRecord,()=>journal(null,true),a.photo),'rp-retake');
        target.append(pic);
        if(!a.published)target.append(el('b','','撮り直す'));
        strip.append(el('figcaption','',root.RondoCamera.caption(a.photo)));
        book.append(strip);
        requestAnimationFrame(()=>{
          if(!strip.isConnected)return;
          voyage=root.RondoCamera.still(pic,a.photo);
          if(focusPhoto)main.scrollTop+=strip.getBoundingClientRect().top-main.getBoundingClientRect().top-30;
        });
      }else if(a.airRecord)book.append(el('p','ra-caption',a.airRecord.won?'追い抜いていくポロの翼、こんなに大きかったんですね。':'勝ったのは、わたしの紙舟。……ポロったら、もう次のスタートで待ってるんです。'));
      if(!a.published){
        if(!a.ink&&a.gallery)button(book,'水の回廊で壁画を写す',()=>gallery(true),'rp-add');
        if(!a.photo&&a.airRecord?.line?.length)button(book,'ポロの写真を添える',()=>camera(a.airRecord,()=>journal()),'rp-add');
        for(const [i,l] of ['魚を追う','橋を跳ぶ','ふたりの道'].entries()){
          button(bar,l,()=>{a.cover=i;hold();preview(true);reveal(bar,voice)});
        }
        voice.setAttribute('aria-live','polite');
        book.append(el('b','ro-lead','あの子に、どの話を届けよう？'),bar,voice);
      }
      if(a.ruins?.notes&&(!a.published||Number.isInteger(a.illustration))){
        const clips=el('div','rd-clippings'),printNote=el('div','rd-pick');
        const strip=el('div','rd-strip');
        const showNote=()=>{
          printNote.replaceChildren();
          if(Number.isInteger(a.illustration)){
            const id=a.illustration,caption=el('span','');
            const [name,story]=root.RondoRuins.finds[id];
            caption.append(el('b','',name),el('span','',story));
            printNote.append(root.RondoRuinsUI.sketch(id),caption);
          }
          for(const b of strip.children)b.setAttribute('aria-pressed',String(Number(b.dataset.sketch)===a.illustration));
        };
        if(!a.published){
          const ids=root.RondoRuins.finds.map((_,i)=>i).filter(i=>a.ruins.notes&(1<<i));
          if(a.illustration===undefined)a.illustration=ids.at(-1);
          clips.append(el('b','ro-lead',ids.length>1?'どの一枚を添えよう？':'ポロと持ち帰った一枚'));
          if(ids.length>1){
            for(const id of ids){
              const b=button(strip,'',()=>{a.illustration=id;hold();sound('unfold');showNote();reveal(strip,printNote)});
              b.dataset.sketch=id;b.setAttribute('aria-label',root.RondoRuins.finds[id][0]);
              b.append(root.RondoRuinsUI.sketch(id));
            }
            clips.append(strip);
          }
        }
        clips.append(printNote);showNote();book.append(clips);
      }
      const scraps=root.RondoWake.extras.filter((p,i)=>(rec.extras|a.margins)&(1<<i));
      if(scraps.length){
        const side=el('details','rw-findings');
        side.append(el('summary','',(a.margins&~a.wake.extras?'ミミの手帖の追記も見る':'欄外のスケッチ')+'　'+scraps.length+' / 3'));
        for(const x of scraps){
          const i=root.RondoWake.extras.indexOf(x),after=a.published&&!(a.wake.extras&(1<<i));
          const label=el('b','',(after?'掲載後　／　':'')+x.name);
          side.append(label,root.RondoLake.margin(i),el('p','',x.line));
          if(i===newSketch){
            side.open=true;
            label.tabIndex=-1;
            requestAnimationFrame(()=>{
              if(!label.isConnected||!side.open)return;
              label.focus({preventScroll:true});
              main.scrollTop+=label.getBoundingClientRect().top-main.getBoundingClientRect().top-26;
            });
          }
        }
        book.append(side);
      }
      const foot=el('div','ro-footer');main.append(book,foot);preview(false);
      if(!a.published){
        button(foot,'絵地図を紀行に載せる',()=>{
          a.published=true;
          checkpoint(()=>{sound('standBell');refresh();journal()});
        },'ro-primary');
        let reading=false,scroll=0;
        const proof=button(foot,'見出しから通して読む',()=>{
          reading=!reading;
          if(reading)scroll=main.scrollTop;
          proof.setAttribute('aria-pressed',String(reading));
          proof.textContent=reading?'編集に戻る':'見出しから通して読む';
          close.textContent=reading?'‹ 編集':'‹ 戻る';
          heading.textContent=reading?'掲載前に読む':'ミミの下書き';
          for(const b of book.querySelectorAll('.ro-lead,.ro-cover,.rp-add,.rd-strip,.rp-retake b'))b.hidden=reading;
          const retake=book.querySelector('.rp-retake');
          if(retake)retake.inert=reading;
          if(reading){
            paper.before(voice);
            book.tabIndex=-1;book.focus({preventScroll:true});main.scrollTop=0;
          }else{
            bar.after(voice);main.scrollTop=scroll;proof.focus({preventScroll:true});
          }
          sound('unfold');
        },'ro-sub rw-proof');
        proof.setAttribute('aria-pressed','false');
        button(foot,'下書きで残す',()=>exit(),'ro-sub');
        if(scraps.length<3)button(foot,'湖畔で絵を描き足す　'+scraps.length+' / 3',()=>sail(true,true),'ro-sub');
      }else{
        if(comparison){
          button(foot,'届けた紀行に戻る',()=>journal(),'ro-primary');
          button(foot,'もう一度、自分の航跡を追う',()=>sail(true),'ro-sub');
          backToTrip(foot);
          return;
        }
        main.prepend(foot);
        const response=el('aside','ro-letter ro-postcard');
        response.append(image('images/story/late/rondo_letter.webp','','港で紀行を開くおばあちゃんと、紙舟を掲げる赤い帽子の子'),
          el('small','','霧港　／　赤い帽子の子から'),
          el('b','',[a.wake.shoal>1?'ぼくが魚の役だよ。指が'+a.wake.shoal+'本もいるんだ！':'おばあちゃんが魚のところで曲がるの、うまいんだ！','指が橋をとびこえて、おばあちゃんの手に着地したよ！','きょうはぼくがポロ。あしたはぼくが紙舟！'][a.cover]));
        foot.append(response);
        button(foot,'届けた紀行を読む',()=>{
          book.tabIndex=-1;book.focus({preventScroll:true});main.scrollTop+=book.getBoundingClientRect().top-main.getBoundingClientRect().top;
          sound('unfold');
        },'ro-primary');
        button(book,'霧港の子からの返事に戻る　↑',()=>{
          main.scrollTop=0;response.tabIndex=-1;response.focus({preventScroll:true});sound('unfold');
        },'ro-reply-link');
        if(root.RondoHarbor?.course(a.wake)){
          button(foot,a.harbor?'霧港へ　／　ふたりで鳴らした輪 '+a.harbor.best+'個':'霧港へ　／　ふたりの舟で輪を鳴らす',()=>{
            exit();if(finished&&state.player===p)visit(p,'kirimina','赤い帽子の子と舟遊び','harbor');
          },'rh-go');
        }
        if(a.ruins?.clears)button(foot,a.ruins.paper?'あの子の記事を読む・絵地図で再戦':'赤い舟と勝負　／　元宮の絵地図で競走',()=>ruins(true),'rd-boat-link');
        backToTrip(foot);
        sketchShelf(foot,p,inkPost);
        const more=el('details','ro-more ro-outings');
        more.append(el('summary','','元宮を再探検する・ポロと競走する'));
        foot.append(more);
        button(more,'元宮を新しい道で探検する',()=>ruins(),'ro-sub');
        button(more,'ポロで飛ぶ　／　'+(a.airBest?'自己ベスト '+root.RondoSoar.format(a.airBest.time):'紙舟と競走'),()=>fly(),'ro-primary');
        button(more,'湖畔の寄り道　／　スケッチ '+scraps.length+' / 3',()=>sail(true,true),'ro-sub');
        button(more,'自分の航跡を追って、もう一周',()=>sail(true),'ro-primary');
        button(more,'水の回廊の壁画を見に行く',()=>gallery(true),'ro-sub');
        button(more,'おまけ　／　水鏡の石段',()=>play(1,true),'ro-sub');
      }
    }
    function lake(){
      show('lake','ロンド元宮');
      const total=G.progress(a);
      // 座標は縦原画そのもの。石柱と二頭の竜の頭が水面を挟んで映る。
      const pairs=[
        {label:'参道の石柱',land:[361,354],water:[356,854]},
        {label:'左の竜',land:[556,320],water:[556,823]},
        {label:'右の竜',land:[719,318],water:[718,821]}
      ];
      const field=el('div','ro-view'),scene=el('div','ro-scene');
      const vista=image(mirror,'','湖畔の石柱と、向かい合う二頭の竜。湖にそのまま映っている。');
      vista.fetchPriority='high';vista.decoding='sync';
      if(!vista.complete){
        field.style.background='linear-gradient(#0c253029,#0619288c),url('+photo+') center/cover';
        vista.onload=()=>{field.style.background=''};
      }
      approach=null;
      const paint=vector('0 0 941 1672','ro-finding','水面と参道を見比べる');
      field.append(scene);scene.append(vista,paint);main.append(field);
      const ribbon=el('div','ro-status');
      if(!total){
        ribbon.classList.add('ro-letter');
        ribbon.append(redHat(),el('small','','赤い帽子の子から'),el('b','',question));
      }else{
        ribbon.append(el('small','','ミミの手帖　／　'+total+'枚の写し'));
        const mini=el('div','ro-souvenirs');
        for(const [i,pair] of pairs.entries()){
          const tag=el('span',a.paths[i]?'ro-done':'',a.paths[i]?'✓ '+pair.label:'？');mini.append(tag);
        }
        ribbon.append(mini);
      }
      const sky=el('div','ro-sky');
      sky.append(el('small','','ダコン湖畔　／　霧の参道'),el('h2','','水鏡の足あと'));
      const line=el('div','ro-aside'),message=el('p');
      message.setAttribute('aria-live','polite');
      const told=p.islandPlay?.residents?.p?.tsuzuri?.n>=3;
      const lakeSeen=Number.isInteger(p.kikoSerial?.done?.s17);
      const first=lakeSeen?'ポロ、ここから見てみようか。あの石柱、お水の中にも……！':told?'ツヅリさんの話に出てきた場所だ……あっ、水の中にも石柱が！':'あっ、石柱が水の中にも！';
      const clue=total===0?'水に映った石柱までなぞる':total===1?'石の竜と、その影をつなぐ':'もう片方の竜の影はどこ？';
      message.textContent=total===0?first:total===1?'あっ、竜さんの顔も映ってます！':'こっちの竜さんは、どんな道を走るんだろう？';
      const bottom=el('div','ro-scan');
      const hint=button(bottom,'手がかり',guide,'ro-guide');
      const cue=el('b','',clue);bottom.prepend(cue);
      line.append(el('small','','ミミ'),message,bottom);
      main.append(ribbon,sky,line);
      let start=null,down=null,busy=false,assist=0;
      const dots=[];
      function mark(c,water,i){
        const b=button(scene,'',e=>{if(e.detail===0)pick(item)},'ro-mark');
        const item={b,c,water,i};dots.push(item);
        b.setAttribute('aria-label',pairs[i].label+(water?'の水鏡':'の実景'));
        b.dataset.pair=i;b.dataset.water=Number(water);
        b.style.left=c[0]/941*100+'%';b.style.top=c[1]/1672*100+'%';
        const icon=vector('-24 -24 48 48','ro-beacon','光');
        icon.innerHTML='<circle r="17" fill="none" stroke="currentColor" stroke-width="1.3"/><g fill="currentColor">'+star+'</g>';
        b.append(icon);
      }
      pairs.forEach(({land,water},i)=>{
        if(a.paths[i]||(!total&&i!==0))return;
        mark(land,false,i);mark(water,true,i);
      });
      function light(){
        paint.replaceChildren();
        if(!total&&!busy){
          const source=start||dots[0],other=dots.find(d=>d!==source);
          const [x,y]=source.c,[tx,ty]=other.c;
          // 指を置く前は水際まで。触れたらもう一端まで光が渡る。
          const ratio=start?1:.53;
          paint.innerHTML='<path class="ro-reflect" d="M'+x+' '+y+' L'+(x+(tx-x)*ratio)+' '+(y+(ty-y)*ratio)+'" stroke="'+(source.water?'#bbffff':'#ffea99')+'" stroke-linecap="round" stroke-width="5" pathLength="1" stroke-dasharray="1 1"/>';
        }
        for(const d of dots){
          const on=d===start;
          d.b.classList.toggle('ro-lit',on);
          d.b.classList.toggle('ro-clue',!on&&(!total&&(start||!d.water)||assist>0&&d.i===(start?.i??dots[0].i)));
          d.b.setAttribute('aria-pressed',String(on));
        }
      }
      function nextLight(){
        return !start?'金色の光と水色の光を順にタップ':start.water?'水の上、金色の光をタップ':'水の中、水色の光をタップ';
      }
      function guide(){
        if(busy)return;
        assist++;light();sound('rondoLight',1.25);
        cue.textContent=nextLight();
        if(assist>=2){
          hint.textContent='一緒に探す';
          hint.onclick=()=>{
            const first=start||dots[0];
            join(first,dots.find(d=>first.i===d.i&&first!==d));
          };
        }
      }
      function connect(a,b){
        let path=paint.firstElementChild;
        if(!path||path.classList.contains('ro-reflect')){
          paint.innerHTML='<path fill="none" stroke="#fff3bc" stroke-width="5" stroke-linecap="round"/>';
          path=paint.firstElementChild;
        }
        path.setAttribute('d','M'+a.join(' ')+' L'+b.join(' '));
      }
      function join(d,target){
        if(busy)return;
        busy=true;connect(d.c,target.c);sound('standBell');
        d.b.classList.add('ro-lit');target.b.classList.add('ro-lit');
        field.classList.add('ro-found');
        message.textContent=['石の間に、道が続いてます！','石段、ここだけ欠けてる？','竜さんの足もとまで、線を引いたら……。'][d.i];
        cue.textContent=G.maps[d.i].title+'を手帖に写した';hint.hidden=true;
        if(!a.seen){
          a.seen=true;a.wake=root.RondoWake.restore(null);a.airIntro=true;
          message.textContent='あの子の質問、ここなら答えが見つかるかも！';
          cue.textContent='石柱の向こうへ、ポロと飛ぼう';
          root.RondoSky?.warm?.();
          checkpoint(()=>setTimeout(()=>{if(dialog.open&&field.isConnected)fly(true)},calm()?0:1250));
          return;
        }
        a.seen=true;a.active=d.i;a.draft='';
        checkpoint(()=>setTimeout(()=>{if(dialog.open&&field.isConnected)play(d.i)},calm()?0:780));
      }
      function pick(d){
        if(busy)return;
        if(!d){
          if(start)cue.textContent='もう片方は、どこに映ってる？';
          else if(total)cue.textContent='水に映る竜の顔を探そう';
          sound('rondoStep');return;
        }
        if(start&&start.i===d.i&&start!==d){join(start,d);return}
        if(start&&start.i!==d.i){
          message.textContent='あれ……こっちは反対向きの竜さんです。';
          cue.textContent='同じ竜の顔をつなごう';sound('rondoStep',.6);return;
        }
        start=start===d&&!assist?null:d;
        cue.textContent=assist?nextLight():start?pairs[d.i].label+(d.water?'を水の上で探そう':'の影を探そう'):clue;
        light();sound('rondoLight',d.water ? .88 : 1);
      }
      function closest(e){
        const box=scene.getBoundingClientRect();
        const pt=[(e.clientX-box.left)*941/box.width,(e.clientY-box.top)*1672/box.height];
        let found=null,best=total?91:135;
        for(const item of dots){
          const dist=Math.hypot(pt[0]-item.c[0],pt[1]-item.c[1]);
          if(dist<best){best=dist;found=item}
        }
        return {item:found,pt};
      }
      function ripple(pt){
        const ring=el('i','ro-ripple');
        ring.style.left=pt[0]/941*100+'%';ring.style.top=pt[1]/1672*100+'%';
        scene.append(ring);setTimeout(()=>ring.remove(),850);
      }
      let target=null;
      function focusMark(d){
        if(target===d)return;
        target?.b.classList.remove('ro-target');target=d;
        if(!target)return;
        target.b.classList.add('ro-target');ripple(target.c);sound('rondoLight',1.4);
      }
      field.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0||busy)return;
        field.setPointerCapture(e.pointerId);
        down=closest(e);ripple(down.pt);
      };
      field.onpointermove=e=>{
        if(!down||busy||!e.isPrimary)return;
        const from=down.item||start;
        if(!from)return;
        const {item,pt}=closest(e);
        focusMark(item&&item.i===from.i&&item!==from?item:null);
        connect(from.c,target?.c||pt);
      };
      field.onpointerup=e=>{
        if(!down||busy||!e.isPrimary)return;
        const to=closest(e),from=down.item;down=null;focusMark(null);light();
        if(from&&to.item&&from!==to.item){
          start=from;light();pick(to.item);
        }else pick(to.item||from);
      };
      field.onpointercancel=()=>{down=null;focusMark(null);if(!busy)light()};
      light();
    }
    function play(index,replay=false){
      const m=G.maps[index],extra=index===G.count;
      show('board',extra?'番外　／　おばあさんの挑戦':replay?'ミミの絵地図':'元宮　'+(G.progress(a)+1)+' / 3');
      let moves=replay?'':a.draft;
      let history=G.trace(m,moves).history;
      let origin=null;
      const current=()=>history.at(-1);
      const head=el('header','ro-stats'),score=el('b');
      head.append(el('h2','',m.title),score);
      const board=vector('0 0 360 374','ro-board','上は人の足あと。下は水面の竜の爪あと。');
      const tips=el('div','ro-tips');tips.setAttribute('aria-live','polite');
      const tray=el('div','ro-tray'),keys=el('div','ro-keys'),bar=el('div','ro-tools');
      const after=el('div','ro-next');
      const arrows=['↑','→','↓','←'];
      const control=arrows.map((arrow,d)=>{
        const b=button(keys,arrow,()=>go(d));
        b.setAttribute('aria-label',['上','右','下','左'][d]+'へ');return b;
      });
      const undo=button(bar,'一歩戻る',()=>back(false)),reset=button(bar,'やり直す',()=>back(true));
      button(bar,'ヒント',()=>{
        const path=G.route(m,current());
        if(!path)return;
        const d=Number(path[0]),q=G.move(m,current(),d);
        clearHint();control[d].classList.add('ro-on');
        tips.textContent=arrows[d]+'　'+(q[0]===current()[0]?'人を止めて、竜だけ進めよう。':q[1]===current()[1]?'竜を止めて、人だけ進めよう。':'ふたりで、こっちへ一歩。');
      });
      const spread=el('div','ro-spread');spread.append(board);
      tray.append(keys,bar);main.append(head,spread,tips,tray,after);
      // 手帖の見開き。欠けた道の下に厚みを出し、湖側は少し透ける。
      const rock=[
        'M-22 -10L-14 -20 -6 -19 8 -21 20 -12 21 7 15 18 -8 19 -20 13Z',
        'M-21 -9L-11 -20 13 -18 21 -8 19 7 13 18 -11 19 -20 11Z',
        'M-22 -12L-8 -20 9 -19 20 -13 22 9 12 18 -13 16 -20 6Z'
      ];
      const palette=[['#a48657','#5b4834','#352e26'],['#43828c','#22576a','#0b3443']];
      const defs='<defs>'+palette.map(([hi,mid,lo],i)=>
        '<linearGradient id="ro-rock-'+i+'" x2=".34" y2="1"><stop stop-color="'+hi+'"/><stop offset=".42" stop-color="'+mid+'"/><stop offset="1" stop-color="'+lo+'"/></linearGradient>').join('')+
        '<radialGradient id="ro-spark"><stop stop-color="#fff"/><stop offset=".28" stop-color="#fff" stop-opacity=".53"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>';
      const halves=[0,1].map(b=>{
        let stones='',lights='',d='';
        for(const [i,c] of Array.from(m.paths[b]).entries()){
          if(c==='#')continue;
          for(const k of [1,2]){
            const neighbour=m.edges[b][i][k];
            if(neighbour!==i)d+='M'+xy(b,i).join(' ')+'L'+xy(b,neighbour).join(' ');
          }
          const slab=rock[(i+b*7)%3];
          const chip=(i%3===0?'M-16 -15l10 5 -2 5 4 2M-8 -10l6 -4':'M11 17l-1 -6 -6 -4M10 11l4 -4');
          stones+='<g transform="'+at(b,i)+'"><g class="ro-slab" style="--delay:'+((i%6)*42+Math.floor(i/6)*24)+'ms">'+
            '<g transform="rotate('+((i*7)%11-5)+')">'+
            '<path d="'+slab+'" transform="translate(0 5)" fill="#041f24" stroke="#091e21" stroke-width="2"/>'+
            '<path d="'+slab+'" fill="url(#ro-rock-'+b+')" stroke="currentColor" stroke-opacity=".58" stroke-width="1.15"/>'+
            '<path d="'+slab+'" transform="translate(0 -2) scale(.87 .8)" fill="none" stroke="white" stroke-opacity=".17"/>'+
            '<path d="'+chip+'" fill="none" stroke="#151a1e" opacity=".48" stroke-width="1.1"/>'+
            '<path d="M-14 -14l6 -3 9 1" fill="none" stroke="#ffffff82" stroke-width="1.6" stroke-linecap="round"/>'+
            '<circle fill="currentColor" opacity=".84" r="2.2"/></g></g></g>';
        }
        m.stars.forEach((a,i)=>{
          if(Number(a>=18)!==b)return;
          lights+='<g class="ro-gem" data-light="'+i+'" transform="'+at(b,a%18)+'">'+
            '<circle class="ro-flash" fill="none" stroke="currentColor" stroke-width="2" r="18"/>'+
            '<g class="ro-light" fill="currentColor"><circle r="25" fill="url(#ro-spark)" opacity=".5"/>'+star+'<g transform="scale(.68)" fill="#fff">'+star+'</g></g></g>';
        });
        const piece='<g class="ro-piece"><circle class="ro-ring" r="19" fill="none" stroke="currentColor"/>'+
          '<circle r="18" fill="currentColor" stroke="#eafffa"/><circle r="16" stroke="#22393477" fill="none"/><g class="ro-print" fill="#102634">'+ink[b]+'</g></g>';
        return '<g class="ro-half ro-side'+b+'"><path d="'+d+'" fill="none" stroke="#041f24" stroke-width="10"/>'+
          '<path d="'+d+'" fill="none" stroke="currentColor" stroke-opacity=".58" stroke-dasharray="2 4" stroke-width="8"/>'+
          stones+'<polyline class="ro-trail" points=""/>'+lights+piece+'</g>';
      });
      board.innerHTML=defs+'<rect y="187" width="360" height="187" rx="14" fill="#0e54694a"/>'+
        '<g class="ro-river" fill="none" stroke-linecap="round" stroke="#c8f4ee"><path d="M16 187H344" opacity=".65"/>'+
        '<path d="M52 182H101 M77 192H115 M219 182H275 M256 192H303" opacity=".56"/><path d="M158 187l22 -5 22 5 -22 5Z"/></g>'+halves.join('');
      const gems=board.querySelectorAll('.ro-gem'),tokens=board.querySelectorAll('.ro-piece');
      const trails=board.querySelectorAll('.ro-trail');
      const initial=['右へなぞって、ふたりで光を集めよう。','道が切れたら、片方だけ進めるよ。','人の行き止まりは、竜の近道かも。',a.extra?'これまでの最短　'+a.extra.length+'歩':'何歩で光を全部拾えるかな？'];
      function clearHint(){for(const b of control)b.classList.remove('ro-on')}
      function refreshBoard(message){
        clearHint();
        const s=current();
        let left=0;
        gems.forEach((gem,i)=>{
          const got=!!(s[2]&(1<<i));if(!got)left++;
          if(got&&!gem.classList.contains('ro-got')&&board.dataset.ready&&!calm()){
            gem.querySelector('.ro-flash').animate([{transform:'scale(.25)',opacity:1},{transform:'scale(1.8)',opacity:0}],{duration:460,easing:'ease-out'});
          }
          gem.classList.toggle('ro-got',got);
        });
        for(const b of [0,1]){
          const [x,y]=xy(b,s[b]);
          tokens[b].style.transform='translate('+x+'px,'+y+'px)';
          trails[b].setAttribute('points',history.slice(-64).map(r=>xy(b,r[b]).join(',')).join(' '));
        }
        if(!board.dataset.ready){board.getBoundingClientRect();board.dataset.ready='1'}
        undo.disabled=reset.disabled=!moves;
        score.textContent=(left?'✦ あと'+left+'つ':'✦ 全部集めた！')+'　'+moves.length+'歩';
        tips.textContent=message||initial[index];
        after.hidden=!!left;tray.hidden=!left;
        if(!left)complete();
      }
      function go(d){
        const before=current();
        if(before[2]===m.all||!notice.hidden)return;
        const q=G.move(m,before,d);
        if(q===before){
          if(!calm())for(const [b,t] of Array.from(tokens).entries()){
            const dx=[0,6,0,-6][d],dy=[-6,0,6,0][d]*(b?-1:1);
            t.querySelector('.ro-print').animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],180);
          }
          clearHint();tips.textContent='どちらも行き止まり。ほかの向きへ。';
          sound('click',.7);return;
        }
        history.push(q);moves+=d;
        if(!replay){a.draft=moves;hold()}
        const both=before[0]!==q[0]&&before[1]!==q[1];
        if(before[2]!==q[2])sound('rondoLight',1+.11*(q[2].toString(2).split('1').length-2));
        else sound('rondoStep',both?1.1:.88);
        refreshBoard(index===0&&moves==='1'?'もう一歩、右の光へ。':
          index===0&&moves==='11'?'↑ で人は上へ。竜はどっちへ進むかな？':
          before[0]===q[0]?'人が止まって、竜が先へ。':before[1]===q[1]?'竜が止まって、人が先へ。':'ふたりの道の光を全部集めよう。');
      }
      function back(all){
        if(!moves||current()[2]===m.all)return;
        history.length=all?1:history.length-1;moves=moves.slice(0,history.length-1);
        if(!replay){a.draft=moves;hold()}
        sound('unfold');refreshBoard();
      }
      function complete(){
        origin=null;after.replaceChildren();
        const final=G.progress(a)===G.count-1&&!replay&&!extra;
        const text=extra?(moves.length===G.route(m).length?'最短の道を見つけた！':'最短まで、あと'+(moves.length-G.route(m).length)+'歩。'):
          final?'水面の写しを、上に重ねてみよう。':['あっ、水に映っていたのは、竜さんの足あと！','ここは人のほうが先に進めるんですね！','ふたりの足あとが、残りました。'][index];
        tips.textContent=text;
        const next=()=>{
          if(more.disabled)return;
          if(replay||extra)return a.wake?journal():article();
          a.paths[index]=moves;a.active=null;a.draft='';if(final)a.cover=index;
          checkpoint(()=>{
            sound('unfold');
            if(!final)return lake();
            // 紙を折る前の上下も同じ一枚を使い、プレイヤーが通った全ての道を重ねる。
            more.disabled=true;onKey=null;
            board.onpointerdown=board.onpointermove=board.onpointerup=board.onpointercancel=null;
            for(const b of [0,1])trails[b].setAttribute('points',history.map(r=>xy(b,r[b]).join(',')).join(' '));
            const shared=xy(0,m.start[0]);
            const pin=vector('0 0 360 374','ro-shared','人と竜の出発点');
            pin.innerHTML='<g transform="translate('+shared.join(' ')+')"><circle r="17" fill="#fff6c4"/><g fill="#9e5325">'+star+'</g></g>';
            board.append(pin);
            frame.classList.add('ro-fold');
            const note=el('div','ro-vow');
            note.append(el('small','','ロンド元宮　／　爆走の契り'),el('strong','','速さを競い、共に走る'));
            spread.append(note);
            tips.textContent='あっ。出発したところは、いっしょだ……！';
            after.replaceChildren();
            button(after,'あの子に返事を書く',()=>article(),'ro-primary');
            setTimeout(()=>{if(note.isConnected)sound('standBell')},calm()?0:830);
          });
        };
        const more=button(after,final?'写しを折り返す ↑':replay||extra?'紀行へ戻る':'湖面をもう一度見る',next,'ro-primary');
        button(after,'もう一度',()=>{
          if(replay)play(index,true);
          else{a.draft='';checkpoint(()=>play(index))}
        },'ro-sub');
        if(extra){
          if(!a.extra||moves.length<a.extra.length)a.extra=moves;
          a.draft='';checkpoint();
        }
        else if(!replay)checkpoint();
        sound('unfold');
        onKey=key=>{if(key==='ArrowUp'&&final&&notice.hidden){more.click();return true}};
        if(final){
          let start=null;
          board.onpointerdown=e=>{if(e.isPrimary&&notice.hidden){board.setPointerCapture(e.pointerId);start=e.clientY}};
          board.onpointermove=e=>{if(e.isPrimary&&start!==null&&start-e.clientY>42){start=null;more.click()}};
          board.onpointerup=board.onpointercancel=()=>{start=null};
        }
      }
      onKey=key=>{
        const k=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(key);
        if(k>=0){go(k);return true}
        if(key==='Backspace'){back(false);return true}
      };
      board.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0||!notice.hidden||current()[2]===m.all)return;
        board.setPointerCapture(e.pointerId);
        const r=board.getBoundingClientRect();
        origin={x:e.clientX,y:e.clientY,b:Number(e.clientY>r.top+r.height/2),step:r.width*56/360,moved:false};
      };
      board.onpointermove=e=>{
        if(!origin||!e.isPrimary)return;
        for(let n=0;n<6&&origin;n++){
          const dx=e.clientX-origin.x,dy=e.clientY-origin.y;
          if(Math.max(Math.abs(dx),Math.abs(dy))<origin.step*.65)break;
          origin.moved=true;
          if(Math.abs(dx)>Math.abs(dy)){origin.x+=Math.sign(dx)*origin.step;go(dx>0?1:3)}
          else{origin.y+=Math.sign(dy)*origin.step;go((dy<0)!==!!origin.b?0:2)}
        }
      };
      board.onpointerup=e=>{
        if(!origin||!e.isPrimary)return;
        const {b,moved}=origin;origin=null;if(moved)return;
        const r=board.getBoundingClientRect(),[x,y]=xy(b,current()[b]);
        const dx=(e.clientX-r.left)*360/r.width-x,dy=(e.clientY-r.top)*374/r.height-y;
        if(Math.hypot(dx,dy)<17)return;
        go(Math.abs(dx)>Math.abs(dy)?dx>0?1:3:(dy<0)!==!!b?0:2);
      };
      board.onpointercancel=()=>{origin=null};
      refreshBoard(moves?'続きから。残った光を探してみよう。':'');
    }
    function article(){
      show('article',a.published?'ミミの紀行　／　ロンド元宮':'紀行の下書き');
      const sheet=el('article','ro-sheet'),bar=el('div','ro-cover'),paper=el('div','ro-paper');
      const banner=el('header','ro-banner');
      banner.append(el('small','','ロンド元宮　／　文と絵　ミミ'),el('h2','','いちばん最初のレース'));
      const text=el('p','','一着の名前は、どこにも載っていませんでした。代わりに、竜と人の約束が残っていました。');
      const oath=el('blockquote','','「速さを競い、共に走る」');
      const credit=el('small','','聖龍レースの起こり　「爆走の契り」より');
      const line=el('p','','わたしも竜さんと走ってみたくて、湖のほとりでこの道を描きました。ふたりで、指を一本ずつ。');
      const caption=el('span','ro-counts'),lead=el('b','ro-lead',a.published?'あの子に届けた絵地図':'あの子に、どの道を届けよう？');
      const map=button(paper,'',()=>pick(a.cover),'ro-stamp');
      map.setAttribute('aria-label','たどった道をもう一度見る');
      paper.append(caption);
      function pick(i,initial=false){
        if(!a.published&&i!==a.cover){a.cover=i;hold()}
        [...bar.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
        const m=G.maps[i],path=a.paths[i],t=G.trace(m,path);
        map.replaceChildren();drawRoute(map,m,path);
        caption.textContent=names[i]+'　人 '+t.steps[0]+'歩　／　竜 '+t.steps[1]+'歩　　▶ 再生';
        if(!initial)sound('unfold');
      }
      if(!a.published)for(const [i,label] of names.entries())button(bar,label,()=>pick(i));
      sheet.append(banner,text,oath,credit,line,lead);
      if(!a.published)sheet.append(bar);
      sheet.append(paper);main.append(sheet);pick(a.cover,true);
      const footer=el('div','ro-footer');main.append(footer);
      if(!a.published){
        button(footer,'紀行に載せて、あの子に届ける',()=>{
          a.published=true;
          checkpoint(()=>{sound('standBell');refresh();article();main.scrollTop=main.scrollHeight});
        },'ro-primary');
        button(footer,'下書きで残す',()=>exit(),'ro-sub');
      }else{
        const comment=el('aside','ro-letter');
        comment.append(redHat(),el('small','','赤い帽子の子から　／　返信'),
          el('b','',['おばあちゃんが曲がるとこ、まちがえた！','ここの石段、ぼくの指なら飛びこせるよ！','最初のところに、ふたりで指を置いたよ！'][a.cover]));
        footer.append(comment);
        button(footer,a.draft?'番外の続きへ':a.extra?'番外　／　記録 '+a.extra.length+'歩に挑戦':'番外　／　おばあさんが描いた道へ',()=>play(G.count),'ro-primary');
        const more=el('details','ro-more');
        more.append(el('summary','','取材した道をもう一度遊ぶ'));
        for(const [i,label] of names.entries())button(more,label,()=>play(i,true),'ro-sub');
        footer.append(more);backToTrip(footer);
      }
    }
    const port=quick==='harbor'&&a.published&&root.RondoHarbor?.course(a.wake);
    if(port){
      show('harbor','霧港の舟遊び');
      close.textContent='‹ 霧港';
      voyage=root.RondoHarbor.mount(main,port,a.harbor,{
        pause:()=>!info.hidden||!notice.hidden||!dialog.open,
        save:best=>{a.harbor=best;checkpoint(refresh)},
        back:()=>exit()
      });
    }else if(quick==='paper'&&a.ruins?.clears&&a.published)ruins(true);
    else if(ruinsOnly||expedition)ruins();
    else if(flightOnly)fly();
    else if(a.wake){
      if(a.airIntro)fly(true);
      else if(!a.wake.finished)sail();
      else if(a.published||a.airRecord||a.airSkip)journal();
      else if(a.gallery)fly();else if(a.ruins?.clears)gallery();else ruins();
    }else if(G.progress(a)===G.count)article();
    else if(a.active!==null)play(a.active);
    else lake();
  }
  root.RondoUI={enabled,read,title,badge,accessible,revisit,invitation,travel,open,snapshot,readers,sketchShelf};
})(window);
