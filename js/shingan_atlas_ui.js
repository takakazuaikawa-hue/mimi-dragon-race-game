// イベントの地図。未達のお願いも、手に入れた道具も同じ場所で確かめる。
(function(root){
  'use strict';
  const A=root.ShinganAtlas;
  const names={rondo:'ロンド元宮',stable:'竜舎',arena:'神兎大レース',cast:'中継席',inn:'夜市',sea:'桟橋',notes:'予想屋'};
  const ping=key=>root.Sfx?.play(key);
  // 夜市では上映順に一頭ずつ寄る。好きな竜を押せばそのカットから見直せる。
  function screenReel(display,choices,cast){
    const stills=Array.from(display.children),canvas=document.createElement('canvas');
    canvas.width=600;canvas.height=272;canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    display.append(canvas);
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame,focus=-1;
    function project(first){
      cancelAnimationFrame(frame);
      let start,last=-100;
      function draw(now){
        if(!display.isConnected)return;
        if(document.hidden){frame=requestAnimationFrame(draw);return;}
        start??=now;
        const sec=(now-start)/1000;
        if(!quiet&&sec<5.4)frame=requestAnimationFrame(draw);
        if(now-last<40&&sec<5.4)return;
        last=now;
        const part=quiet?0:Math.min(2,Math.floor(sec/1.8)),i=(first+part)%3;
        if(i!==focus){
          focus=i;
          choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
        }
        const id=cast[i],im=stills[i],rig=typeof _rcRigV2Ok==='function'&&_rcRigV2Ok(id);
        if(!rig&&!im.naturalWidth)return;
        const phase=quiet?0:Math.min(1,sec/1.8-part)-.5;
        const cx=296+phase*160,cy=135+12*Math.sin(sec*3);
        ctx.clearRect(0,0,600,272);
        ctx.fillStyle='#fff9';
        for(let k=0;k<10;k++)ctx.fillRect(600-(k*197+sec*(260+k*21))%705,14+k*27,36+k*5,2);
        if(rig){
          const unit=RC_DSP_H*(RC_SIZE_MUL[id]||1);
          const scale=Math.min(214/unit,198/rcDragonSpriteHalfW(id,1));
          rcDrawDragonRigV2(ctx,{id,scale,x:cx+rcDragonSpriteHalfW(id,scale),y:cy+unit*scale/2,gait:sec*6,grounded:id==='fugaku'});
        }else{
          const scale=Math.min(404/im.naturalWidth,228/im.naturalHeight),w=im.naturalWidth*scale,h=im.naturalHeight*scale;
          ctx.drawImage(im,cx-w/2,cy-h/2,w,h);
        }
        display.classList.add('sa-playing');
      }
      frame=requestAnimationFrame(draw);
    }
    cast.forEach((id,i)=>{
      if(typeof _rcDragonRigV2==='function')_rcDragonRigV2(id);
      choices[i].onclick=()=>{ping('tick');project(i);};
    });
    if(!quiet)project(0);
  }
  // 旅先の実景と、そこを訪ねた日のミミ。画像の複製は保存しない。
  function album(p){
    if(typeof KONRON_SPOTS==='undefined')return [];
    const k=p?.kurashi||{},prev=Array.isArray(k.finaleOutings)?k.finaleOutings:[];
    const unique=new Map();
    for(const row of [...prev,{id:k.finaleWalkId,outfit:k.finaleWalkOutfit}]){
      if(!row||typeof row.id!=='string'||!Object.hasOwn(KONRON_SPOTS,row.id))continue;
      const spot=KONRON_SPOTS[row.id];
      if(!spot?.photo)continue;
      unique.delete(row.id);
      unique.set(row.id,{id:row.id,name:spot.name,photo:spot.photo,
        outfit:['jungle','drajela','dragonrobe'].includes(row.outfit)?row.outfit:'drajela'});
    }
    return Array.from(unique.values()).reverse();
  }
  function postcard(p,s){
    if(!s.postcard)return null;
    const spot=album(p).find(d=>d.id===s.postcard);
    if(!spot)return null;
    const frame=document.createElement('figure');
    frame.className='sa-card';
    const photo=document.createElement('div');
    for(const src of [spot.photo,'images/cast/stand/celestia_smile.webp','images/story/late/'+spot.outfit+'.webp']){
      const im=document.createElement('img');
      im.src=src;im.alt='';photo.append(im);
    }
    const caption=document.createElement('figcaption');
    caption.textContent=spot.name+'　／　ミミとセレスティア';
    frame.append(photo,caption);
    return frame;
  }
  function draw(ui,h){
    const {app,p,el,art,button,seed,r}=ui;
    const {n,memory:m,step,save,go,note,say,detail,back}=h;
    const s=r.story||{},g=A.gifts(s,m);
    const put=(...els)=>app.append(...els);
    const photo=(path,cls,alt='')=>{
      const im=el('img',cls);
      im.src='images/'+path+'.webp';im.alt=alt;
      return im;
    };
    if(step==='atlas'){
      app.classList.add('sa-island');
      const count=m.scouted.length,crew=count===8,badges=Object.values(g).filter(Boolean).length;
      const resume=A.circuit.includes(s.paperStage)?s.paperStage:'town';
      const opened=root.ShintoWorks?.count(root.ShintoWorks.read(s))||0;
      const stage=!crew?'coast':!s.welcome?'welcome':!s.paperStage&&opened<3?'works':resume;
      const copies=(s.clips||[]).length;
      const retaking=!!s.redo&&s.clips?.some(c=>c.stamp===s.redo);
      const labels={
        coast:'支度中',works:'工事 '+opened+'/3',welcome:'竜舎',town:'催し',dispatch:'取材中',contact:'写真',
        desk:'読者の声',studio:'練習中',trialDesk:'中継の印',issue:'夜明け',loom:'赤い旗',vow:'号外'
      };
      const map=el('section','sa-map'),pane=el('article','sa-post');
      const mainPin=A.node(s,m);
      const active=g.mic&&s.shots?.[s.feature];
      // 島めぐりの原画を全景のまま使う。人の顔は離しても、目印は観光地図と共通。
      const chart=el('div','sa-chart');
      const cover=el('img','sa-terrain');
      cover.alt='崑崙島。西の港町からレース場、竜舎林へ。';
      cover.src='images/konron/island_map.webp?v=20260727a';
      chart.append(cover);map.dataset.lit=String(Math.min(3,badges+Number(crew)));
      const heading=el('header','sa-heading');
      const goal={coast:count?'仲間を探す　'+count+' / 8頭':'ポロに会う',welcome:'八頭の待つ竜舎へ',
        works:'会場づくり　'+opened+' / 3',town:'取材先を選ぶ',dispatch:retaking?'撮り直しの続きへ':'取材中　写真 '+copies+'枚',
        contact:'撮った写真を選ぶ',desk:'読者の声を聞く',studio:'練習手帖を開く',trialDesk:'中継の印をつける',
        issue:'夜明けの手帖へ',loom:'竜舎の前へ',vow:'号外の続きへ'}[stage];
      heading.append(el('small','','聖龍レースの最高峰　神兎大レースへ'));
      const onward=button(heading,'',()=>{
        if(pins[mainPin].getAttribute('aria-pressed')==='true'){
          pane.querySelector('.sa-depart')?.click();return;
        }
        select(mainPin,true);
        const action=pane.querySelector('.sa-depart');
        action?.focus({preventScroll:true});
        action?.scrollIntoView({block:'nearest'});
      },'sa-onward');
      onward.append(el('span','','本編'),el('b','',goal),el('span','','›'));

      map.append(heading,chart);
      const pins={};
      const spots={rondo:'rondo',sea:'kirimina',inn:'market',notes:'yosou',stable:'ryusha',cast:'backlot',arena:'racecourse'};
      const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
      const guides=svg('svg');
      guides.setAttribute('aria-hidden','true');
      chart.append(guides);
      const aids=[
        ['cast',82,42,'makura',g.mic,'生中継'],
        ['sea',11,64,'celestia',g.lens,'合図'],
        ['inn',18,20,'sake',g.projector,'上映会'],
        ['notes',33,81,'mizu',g.pen,'作戦メモ'],
        ['stable',61,21,'poro',crew,count+'/8頭'],
        ['arena',60,72,'mimi',false,labels[stage]]
      ];
      let trip=root.RondoUI?.enabled()?root.RondoUI.read(p):null;
      if(trip)aids.push(['rondo',39,30,'rondo',trip.published,root.RondoUI.badge(trip)]);
      for(const [id,x,y,actor,done,badge] of aids){
        const point=kmSpotPos(spots[id]);
        const group=svg('g'),line=svg('line'),dot=svg('circle');
        group.dataset.id=id;
        if(done){
          // 手伝ってくれた人のいる場所だけに、前夜の灯をともす。
          const light=el('i','sa-town-light');
          light.setAttribute('aria-hidden','true');
          light.style.left=point.x+'%';light.style.top=point.y+'%';
          chart.insertBefore(light,guides);
        }
        line.setAttribute('x1',x+'%');line.setAttribute('y1',y+'%');
        line.setAttribute('x2',point.x+'%');line.setAttribute('y2',point.y+'%');
        dot.setAttribute('cx',point.x+'%');dot.setAttribute('cy',point.y+'%');dot.setAttribute('r',3);
        group.append(line,dot);guides.append(group);
        const b=button(chart,'',()=>select(id,true),'sa-pin');
        b.dataset.id=id;
        b.style.left=x+'%';b.style.top=y+'%';
        const rim=el('span','sa-medal'),face=el('span','sa-round');rim.append(face);
        if(actor==='rondo')face.append(photo('konron/spots/rondo',''));
        else if(actor==='poro')face.append(art('poro'));
        else if(actor==='mimi'){
          const im=el('img');im.alt='';im.src=fifthStorySprite('smile',p);
          face.append(im);
        }else face.append(photo('cast/stand/'+actor,''));
        const name=el('b','',names[id]+(id==='stable'?' '+count+'/8':''));
        b.classList.toggle('sa-done',!!done);
        if(done)rim.append(el('i','','✓'));
        else if(id==='rondo'&&!trip.seen)rim.append(el('i','ro-new','新'));
        if(id===mainPin)b.classList.add('sa-main');
        b.append(rim,name);
        b.setAttribute('aria-label',names[id]+'　'+(done?'達成　':'')+badge);
        pins[id]=b;
      }
      const trail=el('div','sa-sky');trail.setAttribute('aria-hidden','true');
      for(const [i,id] of m.scouted.entries()){
        const dragon=art(id);dragon.style.setProperty('--ix',i);trail.append(dragon);
      }
      map.append(trail);
      const hands=el('div','sa-hands');
      for(const [id,, ,actor,done,badge] of aids.slice(0,4)){
        const b=button(hands,'',()=>select(id,true),'sa-tool');
        b.dataset.done=String(!!done);
        b.dataset.tool=id;
        b.append(el('i','sa-item'),el('b','',badge));
        if(done)b.append(el('span','','✓'));
        b.setAttribute('aria-label',badge+'　'+(done?'入手済み':'手に入れる方法'));
      }
      pane.setAttribute('aria-live','polite');
      put(map,pane,hands);
      root.ShinganStands.atMap(ui,app,s,m.scouted,(id,i)=>{
        if(!crew)return save('coast',{visit:!m.scouted.includes('poro')?'poro':id||root.ShintoWorks.sections[i].workers[0],arrived:false,pin:'stable'});
        if(!s.welcome)return save('welcome',{pin:'stable'});
        return save('works',{works:{...root.ShintoWorks.read(s),selected:i},pin:'arena'});
      });
      function select(id,sound){
        for(const [key,b] of Object.entries(pins))b.setAttribute('aria-pressed',String(key===id));
        for(const g of guides.children)g.classList.toggle('sa-located',g.dataset.id===id);
        for(const b of hands.children)b.setAttribute('aria-pressed',String(b.dataset.tool===id));
        pane.replaceChildren();
        onward.firstChild.textContent=id===mainPin?'本編':'本編の場所';
        onward.setAttribute('aria-label',id===mainPin?'本編　'+goal:'本編　'+goal+'の場所を地図で見る');
        if(sound)ping('tick');
        const hop=(next,patch={})=>save(next,{pin:id,...patch});
        const poster=(kind,title,need,prize,act,fn)=>{
          const info=el('div','sa-words');
          const icon=el('small','',kind);
          if(['cast','sea','inn','notes'].includes(id)){
            const item=el('i','sa-item');
            item.dataset.tool=id;
            info.append(item);
          }
          info.append(icon,el('h2','',title),el('p','',need),el('strong','','✦ '+prize));
          pane.append(info);
          const b=button(pane,act,fn,'sf-primary sa-depart');b.dataset.event=id;
        };
        if(id==='stable'&&!m.scouted.includes('poro')){
          const news=poroAppraisalWaiting();
          poster('本編　／　ドラゴンスカウト','小さな竜を相棒に',
            news?news.left?'鑑定が終わるまで、あと'+news.left+'戦。':'鑑定所から知らせが届いた！':'出会いは単勝２勝のあと。','相棒と七頭を探しに行ける',
            news?.left===0?'知らせを読みに行く':'小さな竜のところへ',()=>hop('coast'));
        }else if(id==='stable')poster('ドラゴンスカウト　／　'+count+'頭の仲間','もう一度、あの坂を満席に',
          crew?'「海も、火山も、空も走るんです。あの子たちが一番かっこいいところ、全部見せたくて！」':count===1?'「七頭に会いにいこう、ポロ。フガクが坂でどんな顔して走るか、あの人にも見てほしいな」':'あと'+(8-count)+'頭。取材写真が届くと、町の人も道づくりに来てくれる。',
          crew?'八頭のために島を会場にしよう':'八頭そろうと島じゅうで会場づくり',crew?'竜舎の扉を開ける':'竜を探しにいく',()=>hop(crew?'welcome':'coast'));
        if(id==='stable')root.IslandMailUI?.entry(pane);
        if(id==='rondo'&&trip){
          const R=root.RondoUI,known=R.accessible(trip),again=R.revisit(trip);
          const direct=known&&(!again||!trip.wake);
          if(direct){
            poster('ロンド元宮　／　最深 '+(trip.ruins?.deepest||0)+' 層','ポロと地下遺跡へ',
              '一度帰れば、今度は違う道が開く。','手帖に新しいスケッチを残せる',
              '第１層から探索する',()=>R.open('expedition'));
          }else{
            poster(R.badge(trip),R.title(trip),
              trip.published?'あの子から、遊んだ感想が届いている。':'聖龍レースが始まった場所へ、取材に行こう。',
              trip.published?'番外の道にも挑戦できる':'自分の絵地図が紀行に載る',
              trip.published?'あの子の返信を読む':trip.seen?'取材の続きへ':'ロンド元宮へ',
              ()=>trip.published||known?R.open():R.travel());
          }
          if(direct&&!trip.wake)button(pane,'湖畔から取材する',()=>R.travel(),'ro-again');
          else if(again)button(pane,'新しい道で遺跡に挑む',()=>R.open('expedition'),'ro-again');
        }
        if(id==='arena'){
          // 名前だけで進行を推測させない。再開ボタンと実際の行き先は同じ段階から決める。
          const [quest,action,prize]={
            coast:['出走には、あと'+(8-count)+'頭の仲間が必要。','竜舎へ　あと'+(8-count)+'頭'],
            welcome:['みんなで神兎を走る。最初はどの子を追おう？','八頭の待つ竜舎へ'],
            works:['八頭のために、海と山と空に道を通そう。','レース場をつくる　'+opened+' / 3'],
            town:['坂、桟橋、朝市。誰のところへ行こう？','八頭で催しを開く','選んだ場所で、竜の走りを撮影できる'],
            dispatch:retaking?['元の写真を残したまま、もう一度。','撮り直しの続きへ','撮る前に戻れば、前の一枚が残る']:
              ['読者が見たがっていた一瞬を、ミミの紀行に。','取材を続ける　／　写真 '+copies+' 枚','写真一枚から読者のところへ行ける'],
            contact:['撮り直しても、今日の一枚を届けてもいい。','撮った写真を開く　／　'+copies+' 枚','読者の声が練習の手がかりに'],
            desk:['練習の手がかりを探そう。','読者の声を聞く','写真に写った竜と練習できる'],
            studio:['夜と明け方。どの子と、どこで走ろう？','練習手帖を開く','練習前と今の走りを見比べられる'],
            trialDesk:['どの区間をマクラに追ってもらう？','映像に印をつける','本番の中継で、あの子の走りを追える'],
            issue:['昨夜と今朝の走り。二つの映像を見比べる。','夜明けの取材手帖へ'],
            loom:['竜舎の前で、みんながミミを待っている。','竜舎の前へ行く'],
            vow:['本命を待つあの席に、最後の一枚を。','号外の続きへ']
          }[stage];
          if(stage==='works')poster('本編　／　聖龍レース','島のみんなで会場づくり',quest,'つくった道が、神兎大レースの本番コースに',action,()=>hop(stage));
          else poster('本編　／　セレスティアとの勝負','神眼が当たっても、負けない？',quest,
            prize||(_epRobeOwned()?'戴冠衣で、島の明日を懸けた決戦へ':'決戦の贈りもの　竜帝の戴冠衣'),
            action,()=>hop(stage));
          if(crew&&opened===3)button(pane,'コースを見る　／　ポロと開通飛行',()=>hop('works'),'ro-again');
        }
        if(id==='cast')poster(g.mic?'達成　／　マクラのカメラ':'依頼　／　マクラ',g.mic?'生中継がつかえる！':'一着のほかに、誰を撮る？',
          active?n(active.pick)+'を追った映像に、返信が来ている。':'二頭の追い比べを予想して、映像を届ける。',
          '生中継で写真の反響が３倍',s.pending?'撮り直しの続きへ':g.mic?'あの映像を見にいく':s.shots?.length===3?'撮った三本から選ぶ':'中継カメラを借りる',()=>hop(s.pending?(s.pending.shots.length===3?'cut':'rush'):g.mic?'posted':s.shots?.length===3?'cut':'rush',{tape:s.tape||root.ShinganRelay.raceTape()}));
        if(id==='inn'&&g.projector&&s.encore)poster('挑戦中　／　夜市の上映会','おかわりの六組','客の来られる回に、好きな竜を映す。','三連写で紀行の写真を選べる','上映の準備を続ける',()=>hop('tavern'));
        else if(id==='inn')poster(g.projector?'達成　／　夜市の映写機':'依頼　／　サケ',g.projector?'六組の席が埋まった！':'冷めないうちに、もう一杯',
          g.projector?(A.motor(s)?'次の取材は、三連写で好きな瞬間を選べるよ。':'次の六組を迎えると、カメラに連写器がつくよ。'):'三頭の映像で、屋台の六組を呼び戻す。',
          '決戦の日、みんなで八頭を上映',s.program?.length?'上映の準備を続ける':g.projector?(A.motor(s)?'夜市でもう一度見る':'おかわり上映へ'):'屋台の映写機を借りる',()=>hop(g.projector&&!s.program?.length?'supper':'tavern',{showSeed:s.showSeed??seed().drawSeed}));
        if(id==='sea')poster(g.lens?'達成　／　二人の散歩':'寄り道　／　セレスティア',g.lens?'二人で歩いた'+m.walk.name:'一緒に、どこに行こう？',
          g.lens?'あの人が、撮りどきを教えてくれる。':'二人で島を歩き、好きな場所を一か所訪れる。',
          '撮影中、一番近い瞬間に戻せる',g.lens?'二人の旅の記録へ':'セレスティアと島をめぐる',async()=>{
            if(g.lens)return hop('tide');
            await hop('atlas');
            if(state.player!==p||state.ui.screen!=='shingan')return;
            kmTourSetChoice('celestia');renderKonronMap();
          });
        if(id==='notes')poster(g.pen?'達成　／　予想屋の経験':'寄り道　／　ミズ',g.pen?'手帖の走りを見比べる':'外れた読みも、取ってある？',
          m.notes.length?'読みの手帖　'+m.notes.length+'戦分。':g.pen?'いつものレースの続きを、試走にも。':'いつものレースを一走。的中は問わない。',
          '試走中に、狙いの区間を見抜く',g.pen?'予想手帖を開く':'いつものレースへ',async()=>{
            if(g.pen)return hop('scrap');
            await hop('atlas');
            if(state.player===p&&state.ui.screen==='shingan')renderRaceSelect();
          });
        if(sound&&pane.getBoundingClientRect().bottom>innerHeight-20)pane.scrollIntoView({block:'nearest'});
      }
      pins.rondo?.addEventListener('rondochange',()=>{
        const b=pins.rondo,rim=b.querySelector('.sa-medal');
        trip=root.RondoUI.read(p);
        b.classList.toggle('sa-done',trip.published);
        b.setAttribute('aria-label',names.rondo+'　'+root.RondoUI.badge(trip));
        if(trip.seen||trip.ruins?.attempts)rim.querySelector('.ro-new')?.remove();
        if(trip.published&&!rim.querySelector('i'))rim.append(el('i','','✓'));
        if(b.getAttribute('aria-pressed')==='true')select('rondo',false);
      });
      select(Object.hasOwn(pins,s.pin)?s.pin:mainPin,false);
      const promise=detail('二人の勝負と、島の決まり');
      promise.append(el('p','','単勝、複勝、ワイドから、セレスティアが選ぶ千コインの一枚。増やせたら彼女の勝ち。増えなければ引き分け。'));
      promise.append(el('p','','勝負に必要なのは八頭と、ミミの取材。中継席、夜市、桟橋、予想屋、元宮の寄り道は自由です。締切は自分で決められます。'));
      h.counterExperiment(detail('スミカの窓口　／　同じ売上でも足りない？'));
      return;
    }
    const editing=s.paperStage==='vow'&&s.topic&&s.byline;
    if(step==='tavern'){
      const timed=!!(s.encore&&s.screening),draw=A.schedule(s.showSeed,timed);
      const program=(s.program||[]).slice(),passes=['①','②','③'];
      const times=i=>passes.filter((_,j)=>draw.times[i]&(1<<j)).join('');
      const keep=()=>({program:program.slice()});
      h.keepDraft(keep);
      let version=0;
      const field=el('section','sa-house'),patrons=el('div','sa-tables');
      const counter=el('div','sa-reels'),count=el('b'),caption=el('p'),slots=el('div','sa-spools');
      const exits=el('div','sa-exits');
      const heading=el('header','sa-row');heading.append(el('b','',timed?'おかわり上映':editing?'夜明けの屋台':'夜市の上映会'),count);
      field.append(photo(editing?'story/late/six_tables':'bg/nightmarket','sa-terrain'),heading,patrons);
      const prompt=el('p','sa-instruction',timed?'丸数字はその人が来られる回。どちらか一頭を、その回に映そう。':'映せるのは三頭。好きな子が一頭でも映れば、席に戻ってくれるよ。');
      put(field,prompt,counter,slots,caption,exits);
      if(timed)field.classList.add('sa-timed');
      caption.className='sa-needs';caption.setAttribute('aria-live','polite');
      const faces=['mob_fan','mob_harbor_guide','mob_vendor','mob_dragonkeeper','mob_mechanic','mob_medic'];
      const seats=['旗の人','船の案内人','売り子','竜の飼育係','整備士','救護係'];
      let attention=-1,cue=-1,hand=null;
      for(const [i,pair] of draw.seats.entries()){
        const cell=button(patrons,'',()=>{attention=attention===i?-1:i;refresh(false);ping('tick');},'sa-party');
        const guest=photo('cast/stand/'+faces[i],'sa-face');
        cell.append(guest,art(pair[0],n(pair[0])),art(pair[1],n(pair[1])));
        if(timed){
          cell.dataset.times=draw.times[i];
          cell.append(el('b','sa-hours',times(i)));
        }
        cell.append(el('span','sa-table-lamp'));
        cell.setAttribute('aria-label',seats[i]+'　'+n(pair[0])+'か'+n(pair[1])+(timed?'　'+times(i):''));
      }
      function change(id,position=-1){
        attention=-1;
        const where=program.indexOf(id);
        const target=position>=0?position:cue;
        const slot=timed?target:Math.min(target,program.length-Number(where>=0));
        if(slot>=0){
          if(where>=0)program[where]=program[slot]||null;
          while(program.length<=slot)program.push(null);
          program[slot]=id;
        }else if(where!==-1){
          if(timed)program[where]=null;else program.splice(where,1);
        }else if(program.includes(null))program[program.indexOf(null)]=id;
        else if(program.length<3)program.push(id);
        else{
          caption.textContent='替えたい回を下で選んでね。';
          slots.classList.remove('sa-stuck');void slots.offsetWidth;slots.classList.add('sa-stuck');
          return;
        }
        cue=-1;refresh(true);
      }
      const slotAt=e=>Array.from(slots.children).findIndex(b=>{
        const box=b.getBoundingClientRect();
        return e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top-6&&e.clientY<=box.bottom+6;
      });
      function reel(b,which){
        b.onpointerdown=e=>{
          if(!e.isPrimary||e.button!==0||!which())return;
          hand={x:e.clientX,y:e.clientY,pointer:e.pointerId,id:which()};
          b.setPointerCapture(e.pointerId);
        };
        b.onpointermove=e=>{
          if(e.pointerId!==hand?.pointer)return;
          if(!hand.ghost&&Math.hypot(e.clientX-hand.x,e.clientY-hand.y)<8)return;
          if(!hand.ghost){
            hand.ghost=art(hand.id);hand.ghost.className='sa-floating';
            app.append(hand.ghost);
          }
          hand.ghost.style.transform='translate('+(e.clientX-36)+'px,'+(e.clientY-54)+'px)';
          const next=slotAt(e);
          Array.from(slots.children).forEach((slot,i)=>slot.classList.toggle('sa-drop',i===next));
        };
        const clear=()=>{
          hand?.ghost?.remove();hand=null;
          for(const slot of slots.children)slot.classList.remove('sa-drop');
        };
        b.onpointerup=e=>{
          if(e.pointerId!==hand?.pointer)return;
          const {ghost,id}=hand;clear();
          if(!ghost)return;
          const skip=event=>{if(event.detail)event.stopImmediatePropagation();};
          b.addEventListener('click',skip,{capture:true,once:true});
          b.addEventListener('pointerdown',()=>b.removeEventListener('click',skip,true),{once:true});
          const next=slotAt(e);
          if(next!==-1)change(id,timed?next:Math.min(next,program.length));
        };
        b.onpointercancel=b.onlostpointercapture=clear;
      }
      for(const id of draw.lineup){
        const b=button(counter,'',()=>change(id),'sa-reel');
        b.dataset.id=id;b.append(art(id),el('span','',n(id)));reel(b,()=>id);
      }
      for(let i=0;i<3;i++){
        const slot=button(slots,'',()=>{
          if(cue===i){cue=-1;}
          else if(cue!==-1&&program[i]){change(program[i],cue);return;}
          else cue=i;
          attention=-1;ping('tick');refresh(false);
        },'sa-slot');
        reel(slot,()=>program[i]);
      }
      const open=button(exits,'六組そろって、上映開始！',()=>{
        if(!A.screening(s.showSeed,program,timed).full)return;
        const patch=timed?{nightDrive:{seed:s.showSeed,reels:program.slice()},encore:false,develop:true}:{develop:false};
        return save('supper',{screening:program.slice(),program:null,...patch});
      },'sf-primary');
      const reset=button(exits,'もう一度並べる',()=>{program.length=0;cue=attention=-1;refresh(true);},'sf-back');
      if(editing)button(exits,'上映順を残して号外に戻る',()=>save('vow',keep()),'sf-back');
      if(timed)button(exits,'一回目の上映会へ',()=>save('supper',{encore:false,develop:false,program:null}),'sf-back');
      function refresh(sound){
        const plan=A.screening(s.showSeed,program,timed);
        if(sound)ping(plan.full?'finish':'ladleTap');
        count.textContent=plan.count+' / 6 組';
        field.style.setProperty('--warmth',plan.count/6);
        for(const [i,guest] of Array.from(patrons.children).entries()){
          guest.dataset.here=String(plan.invited[i]);
          guest.setAttribute('aria-pressed',String(i===attention));
          guest.lastChild.textContent=plan.invited[i]?'✓':'';
          draw.seats[i].forEach((id,j)=>{
            const k=program.indexOf(id);
            guest.children[j+1].classList.toggle('sa-present',k>=0&&(!timed||!!(draw.times[i]&(1<<k))));
          });
        }
        for(const b of counter.children){
          b.setAttribute('aria-pressed',String(program.includes(b.dataset.id)));
          b.classList.toggle('sa-wanted',!!draw.seats[attention]?.includes(b.dataset.id));
        }
        for(const [i,slot] of Array.from(slots.children).entries()){
          const id=program[i];
          slot.textContent=passes[i]+' '+(id?n(id):'上映枠');
          slot.disabled=!timed&&!id;
          slot.setAttribute('aria-pressed',String(cue===i));
          slot.classList.toggle('sa-wanted',timed&&attention>=0&&!!(draw.times[attention]&(1<<i)));
        }
        const missed=plan.invited.indexOf(false);
        const wish=i=>n(draw.seats[i][0])+'か'+n(draw.seats[i][1]);
        caption.textContent=cue>=0?passes[cue]+'に映す子を選ぶ。別の回と入れ替えもできるよ。':
          attention>=0?seats[attention]+'「'+(timed?times(attention)+'なら観られるよ。':'')+wish(attention)+'を頼むよ！」':
          plan.full?'屋台のお鍋から、いい匂いがしてきた！':
          program.filter(Boolean).length===3?(timed?times(missed)+'に':'')+wish(missed)+'を待ってる人がいる。':
          timed?'✦ 六組のお礼　カメラの三連写':'✦ 六組のお礼　決戦の日の上映会';
        open.hidden=!plan.full;reset.hidden=plan.full||!program.some(Boolean);
        if(sound&&ui.saveProgram){
          const turn=++version;
          ui.saveProgram(program.slice()).catch(error=>{
            if(turn===version&&caption.isConnected)caption.textContent='上映順を保存できません。'+error.message;
          });
        }
      }
      refresh(false);return;
    }
    if(step==='supper'){
      if(s.develop&&A.motor(s)){
        const tray=el('figure','sa-machine');
        tray.append(photo('story/late/night_drive','','夜市で整備士がカメラのぜんまいを巻いてくれた。'),el('figcaption','','取材道具　／　三連写'));
        put(tray);
        const line=el('p','sj-subtitle');
        line.append(el('b','','整備士'),document.createTextNode('仕事帰りに間に合ったよ。ほら、押してみな。'));
        put(line);
        const fixture=el('div','sa-proof');
        let chosen=0;
        const shot=tray.firstChild;
        const snaps=button(app,'シャッターを押す',()=>{
          if(snaps.disabled)return;
          snaps.disabled=true;ping('tripleShutter');
          const lines=['えっ。私を撮ったの？','あっ、片目つぶっちゃった！','……あははっ！　これ、私にも一枚ちょうだい。'];
          function choose(i){
            chosen=i+1;
            Array.from(fixture.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
            line.lastChild.textContent=lines[i];
            tray.dataset.take=String(chosen);
            shot.src='images/story/late/'+(i?'night_wink':'night_drive')+'.webp';
            shot.alt=['整備士の得意顔','思わず片目をつぶる整備士','整備士が吹き出した'][i];
          }
          for(let i=0;i<3;i++){
            const b=button(fixture,'',()=>{choose(i);ping('tick');},'sa-proof-pick');
            b.append(photo('story/late/'+(i?'night_wink':'night_drive'),'','試し撮り　'+(i+1)+'枚目'));
          }
          snaps.remove();
          fixture.after(el('p','sa-instruction','三枚のうち、手帖に残すのはどれ？'));
          choose(0);
          next.textContent=editing?'一枚を手帖に貼って号外の上映案へ':'この一枚を手帖に貼って島へ';
          next.classList.replace('sf-back','sf-primary');
        },'sf-primary sa-try');
        put(fixture);
        const carry=()=>({pin:'inn',develop:false,nightPrint:chosen||s.nightPrint||null});
        const next=button(app,editing?'映写機を借りて号外の上映案へ':'連写器と映写機を借りて島へ',()=>
          editing?save('vow',{...carry(),edition:'screen'}):save('atlas',carry()),'sf-back sa-bring');
        if(editing)button(app,'島へ戻る',()=>save('atlas',carry()),'sf-back');
        next.dataset.tool='inn';
        return;
      }
      const b=el('section','sa-night');
      const display=el('div','sa-projection'),cast=s.screening;
      b.append(photo('story/late/six_tables','sa-terrain','赤い帽子の子とおばあさんが、湯気の向こうで一緒に空を見ている。'),display,el('b','','六組、満席！'));put(b);
      for(const id of cast)display.append(art(id,n(id)));
      display.setAttribute('aria-label',cast.map(n).join('、')+'の上映会');
      const reel=el('div','sa-rewind');
      b.append(reel);
      screenReel(display,cast.map(id=>button(reel,'▶ '+n(id),()=>{},'')),cast);
      ping('unfold');
      say('sake','おい、麺がのびるぞ！　……ああ、今のとこ、もういっぺん映してくれ。','smile');
      if(editing)go('映写機を借りて、号外の上映案を見る','vow',{edition:'screen'});
      else go('映写機を借りて島へ','atlas',{pin:'inn'}).dataset.tool='inn';
      button(app,A.motor(s)?'おかわり上映にもう一度':'おかわり上映　／　カメラを三連写に',()=>save('tavern',{showSeed:seed().drawSeed,program:[],encore:true}),'sf-back sa-encore');
      button(app,'別の六組に挑戦する',()=>save('tavern',{showSeed:seed().drawSeed,program:[],encore:false}),'sf-back');return;
    }
    if(step==='tide'){
      const pages=album(p);
      let current=pages.find(d=>d.id===s.postcard)||pages[0];
      const scene=h.terrace('bg/nightmarket',current?.name||m.walk.name,false,current);
      if(pages.length){
        const rail=el('div','sa-album');
        const mark=button(app,'',()=>save('tide',{postcard:current.id===s.postcard?null:current.id},false),'sa-enclose');
        function select(d){
          current=d;
          scene.firstChild.src=d.photo;
          scene.querySelector('.s5-seat-mimi').src='images/story/late/'+d.outfit+'.webp';
          scene.lastChild.textContent=d.name;
          for(const b of rail.children)b.setAttribute('aria-pressed',String(b.dataset.id===d.id));
          mark.textContent=s.postcard===d.id?'✓ 次の紀行に同封　　外す':s.postcard?'この写真に差し替える':'次の紀行に、この写真を添える';
          mark.setAttribute('aria-pressed',String(s.postcard===d.id));
        }
        if(pages.length>1){
          for(const d of pages){
            const b=button(rail,'',()=>select(d),'');
            b.dataset.id=d.id;
            const thumb=el('img');thumb.alt=d.name;thumb.src=d.photo;thumb.loading='lazy';b.append(thumb);
          }
          scene.after(rail);
          rail.scrollLeft=Math.max(0,Array.from(rail.children).find(b=>b.dataset.id===current.id).offsetLeft-40);
        }
        select(current);
      }
      say('celestia','きょうはわたし、カメラの横にいていい？　ここ！って合図する係。','smile');
      note('✦ 合図へ　／　二頭がいちばん近づく瞬間に戻れる。');
      go('二人の地図に戻る','atlas',{pin:'sea'}).dataset.tool='sea';
      button(app,'ほかの場所にも行ってみる',()=>{kmTourSetChoice('celestia');renderKonronMap();},'sf-back');
      return;
    }
    if(step==='scrap'){
      const records=m.notes.slice().reverse();
      const built=root.ShintoWorks.count(root.ShintoWorks.read(s))===3;
      const sent=new Set();
      const top=el('header','sj-head');
      top.append(el('small','','予想屋から、練習相手へ'),el('h2','','あの子、途中は何番手だった？'));put(top);
      if(records.length)for(const row of records){
        const a=el('article','sa-memory');
        const id=row.trace?.dragonId||row.selections[0].dragonId,lead=row.selections.find(d=>d.dragonId===id);
        a.append(art(id),el('small','',row.raceName+'　'+(row.hit?'的中':'外れ')),el('b','',lead.name));
        const line=row.trace?[row.trace.earlyRank+'番手',row.trace.midRank+'番手',lead.rank+'着'].join(' → '):lead.rank+'着';
        a.append(el('span','',line));
        const C=root.ShinganCinema,roll=C.filmFor(p,row);
        if(roll){
          const options=el('div','sa-revisit');
          button(options,'▶ '+n(id)+'を追う',()=>C.show(C.ordinary(roll),{focus:id,notebook:true,
            title:row.raceName,next:'手帖に戻る',endLabel:n(id)+'　'+lead.rank+'着'}),'sr-plain sa-watch');
          button(options,'マクラと撮る',()=>save('rush',s.aired?
            {pin:'cast',pending:{tape:roll,shots:[],readingId:row.id}}:
            {pin:'cast',tape:roll,readingId:row.id,shots:[],feature:null}),'sr-plain sa-record');
          a.append(options);
        }
        if(!sent.has(id)&&root.IslandMail?.sites?.[id]&&m.scouted.includes('poro')&&!r.active){
          sent.add(id);
          const known=m.scouted.includes(id),all=m.scouted.length===8;
          // 通過順を覚えている子は、そのまま現地へ。竜舎のカメラを無断で変えない。
          const way=all&&built&&!['loom','vow','issue'].includes(s.paperStage)&&root.ShinganAtlas.follow(s,id);
          if(!known||way||!built){
            const link=button(a,way?(way.next==='desk'?'手紙を読む':way.replace?n(way.replace)+'を撮り直して'+n(id)+'を追う':n(id)+'をもう一度、取材する'):
              known?n(id)+'の素顔を見る':n(id)+'に会いに行く',()=>{
                if(way)return save(way.next,{...way.patch,chase:id});
                return save('coast',{visit:id,arrived:false,pin:'stable'});
              },'sa-find-runner');
            link.dataset.id=id;
          }
        }
        put(a);
      }
      say('mizu',records.length?'ふふっ。当たり外れの隣に、小さく通過順まで書いてあるわね。':'あの子、どこで仕掛けたかしら。次は結果画面で、その一戦を手帖に残しておいてね。','smile');
      go('作戦メモを持って島へ','atlas',{pin:'notes'}).dataset.tool='notes';
      button(app,'いつものレースへ',()=>renderRaceSelect(),'sf-back');return;
    }
  }
  // いつもの出走表で覚えた得意なコースを見比べる。ここに着順は渡さない。
  const photos={miruka:'inside_mist',rosso:'ferry_curve'};
  const artwork=(id,el)=>{
    const pic=el('img','sa-scoop');pic.alt='';
    pic.src='images/story/late/'+photos[id]+'.webp';
    return pic;
  };
  function front(ui,h,race){
    const {app,p,el,button,art,r}=ui;
    const {n,memory:m,save,back,fieldNotes,keepDraft}=h;
    const s=r.story,topic=s.topic,letters=m.notes.slice().reverse();
    const column=el('article','sa-extra');
    app.append(column);
    if(!topic){
      const title=el('header','sa-copy');
      title.append(el('small','','ミミの紀行　号外　／　'+race.course),el('h2','','「次の千コイン、誰にしよう？」'),
        el('span','','霧の下りから急カーブ。複勝は二着まで。'));
      const row=el('div','sa-paddock');
      const pick=el('section','sa-rider');
      const decision=el('div','sa-decision');
      column.append(title,row,pick,decision);
      pick.setAttribute('aria-live','polite');
      let selected;
      function inspect(id,play=true){
        selected=id;
        if(play)ping('tick');
        for(const b of row.children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
        const dragon=DRAGONS.find(d=>d.id===id);
        const paper=el('div'),view=art(id);
        const phrase=el('span','',fieldNotes[id]);
        paper.append(el('small','',dragon.traits[0]+'　'+dragon.traits[1]),el('b','',dragon.name),phrase);
        pick.replaceChildren(view,paper);
        const note=letters.find(d=>d.selections.some(q=>q.dragonId===id));
        if(note){
          const lead=note.selections.find(d=>d.dragonId===id);
          const old=el('div','sa-precedent');
          const trace=note.trace?.dragonId===id?[note.trace.earlyRank,note.trace.midRank].join(' → ')+' → ':'';
          old.append(el('small','','手帖　'+note.raceName),el('b','',trace+lead.rank+'着'));
          const C=root.ShinganCinema,roll=C.filmFor(p,note);
          if(roll)button(old,'▶ 見る',()=>C.show(C.ordinary(roll),{focus:id,notebook:true,title:note.raceName,next:'号外に戻る',endLabel:n(id)+'　'+lead.rank+'着'}),'sr-plain');
          pick.append(old);
        }
        decision.replaceChildren();
        const accept=button(decision,'旗の人に'+n(id)+'を推す',()=>save('vow',{topic:id,shortlist:id,byline:null}),'sf-primary sa-tip');
        accept.dataset.id=id;
      }
      for(const {id} of race.choices){
        const d=DRAGONS.find(v=>v.id===id),b=button(row,'',()=>inspect(id),'sa-candidate');
        b.dataset.id=id;b.append(art(id),el('b','',n(id)));
        const compare=el('div');
        // 通常戦のコース評判。神眼の予告ともゴールの確率とも異なる。
        for(const [k,t] of [['fog','霧'],['turn','旋回']]){
          const v=d.courseReputation[k];
          const lane=el('small','',t),meter=el('i');
          meter.style.setProperty('--rep',v+'%');
          lane.append(meter);compare.append(lane);
          lane.setAttribute('aria-label',t+'の評判 '+v);
        }
        b.append(compare);
      }
      const recalled=letters.flatMap(x=>x.selections).map(x=>x.dragonId).find(id=>race.choices.some(q=>q.id===id));
      const start=[s.shortlist,recalled,s.shots?.[s.feature]?.pick,race.choices[0].id].find(id=>race.choices.some(q=>q.id===id));
      inspect(start,false);
      keepDraft(()=>({shortlist:selected}));
      back('写真に戻る','issue',{shortlist:selected});
      return;
    }
    const mast=el('header','sa-copy');
    mast.append(el('small','','旗の席へ　／　'+n(topic)+'の複勝'),el('h2','','島から、写真が二枚。'),el('span','','一面を飾るのは、どっち？'));
    column.append(mast);
    for(const [id,place,quote] of [['miruka','朝市から見た内側','霧の中、岩ぎりぎりを抜けたよ。'],['rosso','船から見た曲がり角','今、右の翼をたたんだぞ！']]){
      const card=button(column,'',()=>save('vow',{byline:id}),'sa-snapshot');
      card.dataset.id=id;
      card.append(artwork(id,el),el('b','',n(id)),el('span','',place+'　›'),el('small','',quote));
    }
    back('本命を考え直す','vow',{topic:null});
  }
  function finishLine(ui,n,receipt){
    const {app,r,el}=ui;
    const s=r.story;
    const line=el('div','sa-photofinish');
    const strip=el('div','sa-witnesses');
    for(const [i,id] of receipt.order.slice(0,2).entries()){
      if(!Object.hasOwn(photos,id))return;
      const view=el('figure');
      view.append(artwork(id,el),el('figcaption','',(i+1)+'着　'+n(id)));
      strip.append(view);
    }
    const rank=receipt.order.indexOf(s.topic)+1;
    const mark=el('b','', 'ミミの本命　'+n(s.topic)+'　'+rank+'着　'+(rank<=2?'的中！':''));
    line.append(strip,mark);app.append(line);
  }
  function homeward(host,side,spotId){
    const p=state.player,book=p?.shingan?.festival,s=book?.story;
    if(!p||book?.active?.receipt||p.flags?.gameCleared)return;
    const outing=side==='sea'&&typeof epilogueOn==='function'&&epilogueOn()&&
      typeof chapterRead==='function'&&chapterRead('5')&&(!playerBroke()||book?.active);
    const returning=s?.atlas&&s.pin===side&&['atlas','scrap','tide'].includes(s.reportStep);
    if(!returning&&!(outing&&(host.id==='app'||p.kurashi?.finaleWalk)))return;
    if(side==='sea'&&host.id==='app'&&kmTourChoice()==='celestia'){
      const hero=host.querySelector('.kt-hero');
      if(hero){
        const companion=document.createElement('img');
        companion.className='sa-walk';companion.src='images/cast/stand/celestia_smile.webp';companion.alt='セレスティア';
        hero.insertBefore(companion,hero.querySelector('.kt-hero-grad'));
        hero.querySelector('.kt-kicker').textContent='島の寄り道　／　セレスティアと';
        hero.querySelector('h1').textContent='ミミちゃんの好きな場所、教えて。';
        hero.querySelector('h1').classList.add('sa-invite');
        hero.querySelector('.kt-hero-sub').textContent='行きたい場所の写真から「ここで過ごす」へ。';
      }
    }
    const link=document.createElement('button');
    link.className='sa-homeward';link.type='button';
    const complete=side==='sea'?p.kurashi?.finaleWalk:Number.isSafeInteger(p.epilogue?.firstEvening)&&p.completedRaces>p.epilogue.firstEvening;
    link.textContent=(complete?(side==='sea'?'✓ 二人の合図':'✓ 作戦メモ')+'　':'')+'第５話へ戻る　›';
    link.onclick=()=>{if(state.player===p)renderShinganRace();};
    if(!returning)link.textContent='第５話　'+root.ShinganFinale.label(p)+' ›';
    if(outing&&spotId&&p.kurashi?.finaleWalkId===spotId&&kmTourChoice()==='celestia'){
      const spot=KONRON_SPOTS[spotId];
      const lines=kmTourArrivalScript(spotId,spot);
      if(lines?.some(line=>line.s==='celestia')){
        const b=document.createElement('button');
        b.type='button';b.className='sa-visit-voice';
        const icon=new Image();
        icon.alt='';icon.src='images/cast/stand/celestia_smile.webp';
        const words=document.createElement('span');
        const caption=document.createElement('small');
        caption.textContent='二人の合図　取材で撮りどきを教えてくれる';
        words.append('セレスティアと話す　›',caption);
        b.append(icon,words);
        b.onclick=()=>{if(!Dialogue.isOpen())Dialogue.play(lines,{islandPair:true})};
        host.append(b);
      }
    }
    if(outing&&host.id==='app'){
      const dock=document.createElement('div');
      dock.className='sa-trip-dock';
      const company=document.createElement('details');
      company.className='sa-company';
      const summary=document.createElement('summary');
      const id=kmTourChoice();
      summary.textContent=id==='auto'?'同行者を選ぶ':id==='solo'?'ひとりで歩く':KM_TOUR_NAME[id]+'と';
      company.append(summary);
      dock.append(link,company);host.append(dock);
    }else host.append(link);
  }
  root.ShinganAtlasUI={draw,front,finishLine,homeward,postcard};
})(window);
