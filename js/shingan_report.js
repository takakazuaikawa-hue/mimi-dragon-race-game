// 第五話。ミミが取材した走りを、島の人ともう一度見る。
(function(root) {
  'use strict';
  const M=root.ShinganPairs, F=root.ShinganFestival;
  const chapters={
    ...root.ShinganAtlas?.chapters,...root.ShinganJournal?.chapters,...root.ShinganPressUI?.chapters,seat:'赤い旗の席へ',box:'スミカの窓口へ',quiet:'二人で腰掛けた屋台へ',rush:'マクラのカメラへ',cut:'走りを届ける',posted:'撮った映像の返信',board:'三日間の予想屋',letter:'マクラと取材へ',
    gather:'島から届いた返信',meet:'八頭を迎えに行く',spread:'神兎の約束',town:'町のみんなを誘う',try:'二頭を見比べる',look:'試走を見直す',
    reply:'続きを取材する',mark:'手帖を開く',issue:'夜明けの手帖',vow:'ミミの紀行　号外',
    declare:'二人の席へ',race:'レースを見届ける',photo:'写真判定へ',verdict:'二人の決着へ',
    other:'もう一つの窓口へ',farewell:'セレスティアと朝ごはん',return:'いつもの席へ'
  };
  const places={flag:'konron/spots/kazami_yagura',pier:'konron/spots/shiranami',stall:'konron/spots/kirimina'};
  const people={flag:'mob_fan',pier:'mob_harbor_guide',stall:'mob_vendor'};
  const briefs={
    flag:{who:'旗の人',question:'フガクを坂の下まで追っていたのは、どの子ですか？',
      answer:'ヨミだ。登りじゃ眠そうだったのに、坂を越えたら別の竜みたいだぞ。俺、下りの方も撮っといたよ。',
      first:'フガクに追いつくには、最後に伸びる相手が欲しい。出遅れても直線で取り戻すのは？',
      second:'坂のてっぺんで、ヨミはまだ六番手。そこから三頭も抜いたんだ。あの目が覚めるのが、もう一つ手前ならなあ。',
      extra:'ヨミとフガクが一緒に登りを練習した。今度はヨミの登りか、最後の直線を見てみよう。'},
    pier:{who:'船の乗客',question:'船から、峡谷を出るところが見えた方、いますか？',
      answer:'フェニックスの翼が赤くなる瞬間が見えたよ。フガクと並んだら、どこから追いつくのか見てみたいな。',
      first:'ライオウの出足と正反対。前半は寝ぼけていて、降りから見違える子がいるよ。',
      second:'フェニックス、直線だけで三頭抜いたよ。あの翼を、峡谷を出る前から開けたら？　ゴウカは出遅れが気になるな。',
      extra:'フェニックスは降りを、ゴウカはゲートを見直そう。どちらが気になる？'},
    stall:{who:'朝市の店主',question:'市場の屋根から、海岸を通るところが見えませんか？',
      answer:'ポロがフガクについて行こうと、うんと翼を伸ばしてたよ。あの子、前の子にぴったりつくと粘るんだねえ。',
      first:'フガクのそばで踏ん張りたい子がいる。先にフェニックスの相手を決めたら、残る二頭は誰だろう？',
      second:'屋根の上を通った時、フェニックスは後ろから二番目。あれだけ最後に伸びるのに、ここで離されすぎてるんだねえ。',
      extra:'フェニックスの直線には十分な伸びがある。平らな海岸で、先に離されない練習はどうだい。'}
  };
  const tendencies={goka:'抜かれたあとに伸びる',raiou:'先頭で勢いづく',souten:'後ろから追うほど速い',glaze:'そばの子を落ち着かせる',poro:'先頭のそばで粘る',phenix:'出遅れを直線で取り戻す',fugaku:'登りでぐんぐん前へ出る',yomi:'前半は眠そう。降りで目が覚める'};
  const towns={
    flag:{title:'坂いっぱいに、推し竜の旗を',
      ask:'フガクが登るところから、ヨミが降りるところまで。坂の両側で旗を振ってくれませんか？',
      day:'峠の向こうで旗が動く。麓からは見えなかったヨミが、フガクの背中に迫っていた。',
      pairs:['登りはフガクが先。下りでヨミが前に出る。','麓ではライオウが飛び出すたび、抜かれたゴウカが追いかける。'],
      echo:'峠から麓へ、旗が次々と上がった。坂の向こうにも、見ている人がいる。'},
    pier:{title:'桟橋に、子竜の涼み場を',
      ask:'グレイズの冷たい甲に、子竜がぎゅうぎゅうです。日よけを広げて、みんなで八頭を見送りませんか？',
      day:'グレイズが海に足を入れると、子竜が一斉にまねをした。いちばん大きな水しぶきを上げたのはゴウカだ。',
      pairs:['山からたどるフガクの影を、沖でフェニックスが追い抜く。','すぐ熱くなるゴウカも、グレイズのそばだと出足が揃う。'],
      echo:'桟橋の日よけの下で、小さな翼がいくつも開いた。'},
    stall:{title:'霧港で、羽音を聞く朝市を',
      ask:'漁師さんが霧を待って船を出す朝。目を閉じて、どの子が来たか当ててみませんか？',
      day:'屋台が一斉に呼び声を止めた。「……雷の音！」「そのあと、もう一頭いるよ」。霧の端から、ヨミの翼がのぞく。',
      pairs:['霧が晴れた空。ソウテンが後ろから追い、抜かれたゴウカが追い返す。','音を置き去りにするライオウ。前半は眠そうなヨミが、帰り道で追いつく。'],
      echo:'朝市で羽音を聞いていた子が、今度は姿が見える前に竜の名を呼んだ。'}
  };
  function keepsakes(p,add){
    const gifts=p.islandPlay?.omiyage?.got||{},friends=p.islandPlay?.residents?.p||{};
    for(const [at,id,title,text] of [
      ['flag','ko_bata','推し竜の小旗','この旗が画面に入るように、坂の上と下から撮ってくださいっ。'],
      ['flag','fukinagashi','風見の吹き流しの切れ端','この赤い布と同じ吹き流しが見える所から、峠をお願いします！'],
      ['flag','zaseki_fuda','観戦席の座席札','ここから観た人、坂の向こうで最初に翼が見えたのは誰ですか？'],
      ['pier','kaigara','セナ浜の白い貝殻','この巻き貝を拾った浜と、沖の船。両側から見比べたいんです。'],
      ['pier','sea_glass','鳥居浜のシーグラス','これを拾った浜の鳥居と翼が重なるところ、船からも見えますか？'],
      ['stall','chochin_shi','提灯の和紙の切れ端','港の提灯を目印に、霧の向こうで聞こえた羽音も録ってください。'],
      ['stall','himono','干物の小袋','この干物を干している軒先から、海岸の出口が見えませんか？'],
      ['stall','soda_bin','ミストラソーダの空き瓶','青い瓶の屋台から、屋根の上に竜が現れるところを見たいです！']
    ])if(gifts[id])add(at,title,text,gifts[id].mimi);
    for(const [at,id,title,text] of [
      ['flag','kota','コタの旗の切れ端','コタさん、あの時の旗、手首に結んでいきます。坂の上から振り返してくださいっ！'],
      ['flag','shion','シオンの吹き流し','シオンさん、あの赤い布、今日はどちらに向かってなびきますか？'],
      ['pier','chako','チャコと拾った貝守り','チャコさんと貝を拾った浜から撮ります。船からもお願いできますか？'],
      ['stall','isari','イサリの舟の浮き玉','イサリさんの浮き玉を手に、霧港で待ってます。船が戻る頃の空を撮らせてください。']
    ])if(friends[id]?.n>=6)add(at,title,text);
    const responses={
      gym:'登り切ったところで振り返ってくれたろ？　下から撮ったのと、そこでつないだよ。',
      volunteer:'子どもたち、一頭ずつ分担してたぞ。おかげで全員、見失わずにすんだ。',
      reading:'読んだ話と同じだったかい？　坂の両側が一緒に見えるとこ、見つけたよ。',
      english:'Hello!　隣の席の人も撮ってくれたよ。海の上からだと、翼の裏がよく見えるんだ。',
      yoga:'浜で両手を伸ばしたの、こっちからも見えたよ。その時、真上にいたのがこの子だ。',
      tea:'お茶、ごちそうさま。あの席から、翼が開くところを撮り直してきたよ。',
      cooking:p.activeSkills?.cooking>=2?'だしのいい匂いがしてきた頃さ。おたまを置いて、あたしも両手で撮れたよ。':'卵、きれいに割ってくれたね。手が空いたから、最後の子まで撮れたよ。',
      invest:'帳面を見たら、ここだけ注文が一つもないんだよ。みんな空を見てたんだねえ。'
    };
    for(const [id,at,lv,request] of [
      ['gym','flag',2,'わたしが坂の上まで走りますっ。下からも撮ってもらえますか？'],
      ['volunteer','flag',2,'子どもたちと一緒に予想します。坂の下で誰が追い抜いたか、教えてください。'],
      ['reading','flag',1,'読んだ話と見比べたいです。登りと下り、両方見える人はいますか？'],
      ['english','pier',1,'Hello!　ミミですっ。船から撮った翼の写真、見せてもらえませんか？'],
      ['yoga','pier',2,'今朝は浜でひと伸び。わたしが見上げた時、船からはどの子が見えましたか？'],
      ['tea','pier',2,'船を待つ間、一緒にお茶を。翼が開いた場所を聞かせてください。'],
      ['cooking','stall',1,p.activeSkills?.cooking>=2?'わたしがだしを引きますっ。仕込みの間、海岸を見ていてくれませんか？':'卵を割るのは任せてくださいっ。その間、屋根の上をお願いします！'],
      ['invest','stall',2,'お店の帳面と映像、時刻を合わせてみませんか？　客足が止まった時、何が見えたんでしょう。']
    ]){
      const skill=ACTIVE_SKILLS.find(x=>x.id===id);
      if(skill&&p.activeSkills?.[id]>=lv)add(at,skill.name+'を生かして',request,null,null,responses[id]);
    }
    const dress=fifthStoryOutfit(p);
    if(p.outfit===dress||p.outfitsBought?.includes(dress)||p.outfitsWon?.includes(dress)){
      const name=OUTFITS.find(x=>x.id===dress)?.name;
      if(name)add('flag',name+'で撮った一枚','この格好で、旗を持って立っています。わたしの頭の上を飛ぶところ、お願いできますか？',null,dress);
    }
  }
  // 実際に残した記録から、今夜の取材の出発点を選べる。未経験の出来事を回想しない。
  function contacts(p,memory){
    const routes={flag:[],pier:[],stall:[]};
    const add=(site,title,text,quote,dress,reply)=>routes[site].push({title,text,
      ...(quote?{quote:String(quote).slice(0,96)}:{}),...(dress?{dress}:{}),...(reply?{reply}:{})});
    const log=memory.notes[0],article=memory.sources.find(x=>x.kind==='kiko');
    if(log?.selections?.length){
      const pick=log.selections[0];
      add('flag','手帖　'+log.raceName,pick.name+'は'+pick.rank+'着。'+(log.hit?'当てた時、どこを見ていたか':'外したあと、どこでもう一度見たくなったか')+'を旗の人に聞いてみる。');
    }
    if(memory.walk.name)add('flag','セレスティアと歩いた'+memory.walk.name,'二人で話した景色を思い出しながら、今夜は同じ坂を別々の場所から見る。');
    if(article)add('pier','ミミの紀行　'+article.label,'この記事を添えて、いつも船から読んでいる人に峡谷の出口の話を聞く。');
    const meal=memory.mealConversation?.experience?.name;
    if(meal)add('stall',meal+'を食べた日の話','アヤに話したあの一皿から、朝市の仕込みの時間に見えた竜をたどる。');
    if(memory.walk.food)add('stall','Pyogramの食レポ','食べ物の投稿を添えて、屋根の向こうまで見えた人を募る。');
    if(memory.walk.photo)add('pier','Pyogramに載せた写真','写真を添えて、海の側から見た景色を比べたいと伝える。');
    for(const facility of memory.facilities.filter(d=>d.milestone)){
      const where={infra:'pier',commerce:'stall',race:'flag',dragon:'flag',public:'stall',industry:'pier'}[facility.id];
      if(where)add(where,facility.milestone+'の記録','自分で整えた場所を取材の目印にして、そこを使う人に協力を頼む。');
    }
    keepsakes(p,add);
    return routes;
  }

  // 号外を出す前の試算。公開票と、自分で置いた複勝の二頭だけで計算する。
  // 着順・発券処理・セーブには触れない。
  const proofs=new WeakMap();
  function tryEdition(ui,h,fold,choices,plans,current,apply,keepDraft){
    const {button,art,el,amount}=ui;
    const grid=el('div','sr-try-runners'),note=el('p','sr-try-note'),slip=el('div','sr-try-slip');
    const readers=plans[0].readers;
    const key=readers.map(g=>g.id+':'+g.pick).join('|');
    const last=proofs.get(ui.p);
    const stored=ui.r.story.estimate;
    const restore=stored?.key===key&&Array.isArray(stored.picks);
    const sheet=last?.key===key?last:{key,picks:restore?
      [...new Set(stored.picks.filter(id=>choices.some(q=>q.id===id)))].slice(0,2):[],open:restore&&stored.open===true};
    proofs.set(ui.p,sheet);
    keepDraft(()=>({estimate:{key,picks:sheet.picks.slice(),open:fold.open}}));
    const picks=sheet.picks;
    fold.open=sheet.open;
    fold.classList.add('sr-try');
    fold.append(note,grid,slip);
    slip.setAttribute('aria-live','polite');
    for(const {id} of choices){
      const b=button(grid,'',()=>{
        const i=picks.indexOf(id);
        if(i>=0)picks.splice(i,1);
        else{if(picks.length===2)picks.shift();picks.push(id);}
        root.Sfx?.play(picks.length===2?'unfold':'tick');
        refresh();
        if(picks.length===2&&slip.getBoundingClientRect().bottom>innerHeight-8)fold.scrollIntoView({block:'nearest'});
      },'sr-test-dragon');
      b.dataset.id=id;
      b.append(art(id),el('b','',h.n(id)));
    }
    function refresh(){
      for(const b of grid.children){
        b.setAttribute('aria-pressed',String(picks.includes(b.dataset.id)));
        b.querySelector('b').textContent=h.n(b.dataset.id);
        b.setAttribute('aria-label',h.n(b.dataset.id));
      }
      note.textContent=picks.length<2?(picks.length?'あと一頭。':'上位二頭を選ぼう。')+'　コインは使わないよ。':
        picks.map(h.n).join('と')+'　／　千コイン一枚の払戻';
      slip.replaceChildren();
      if(picks.length!==2)return;
      const head=el('div');
      head.append(el('small','','届け方を選ぶ'),...readers.map(g=>el('small','',({flag:'坂',pier:'船',stall:'朝市'}[g.id]||g.name)+'　'+h.n(g.pick))));
      slip.append(head);
      for(const {id,label,readers,stake} of plans){
        const result=root.ShinganEconomyLab.settlePool(stake,picks);
        if(id===current)for(const b of grid.children){
          const rate=result.odds[b.dataset.id];
          if(rate){
            b.querySelector('b').textContent=rate.toFixed(2)+'倍';
            b.setAttribute('aria-label',h.n(b.dataset.id)+'　'+rate.toFixed(2)+'倍');
          }
        }
        const row=button(slip,'',()=>apply(id),'sr-apply'+(id===current?' sr-this':''));
        row.dataset.method=id;
        row.setAttribute('aria-pressed',String(id===current));
        const title=el('b','',(id===current?'✓ ':'')+label);
        const hits=readers.reduce((v,g)=>v+(result.odds[g.pick]?g.directed:0),0);
        title.append(el('small','',hits+'票的中'));
        row.append(title);
        for(const g of readers){
          const rate=result.odds[g.pick]||0;
          const cell=el('span',rate?'hit':'',rate?amount(rate):'外れ');
          cell.append(el('small','',g.directed+'票が応援'));
          row.append(cell);
        }
      }
    }
    fold.addEventListener('toggle',()=>{
      if(fold.open===sheet.open)return;
      sheet.open=fold.open;
      if(fold.open&&fold.getBoundingClientRect().bottom>innerHeight-8)fold.scrollIntoView({block:'nearest'});
    });
    refresh();
  }

  // 写真帳の「竜舎へ」も、取材地図で同じ行き先を選ぶ時と同じ一ページ分だけ進める。
  function turn(book,to,patch={}){
    const s=book.story||{};
    return {...book,revision:book.revision+1,
      story:{...s,step:'island',island:1,report:1,...root.ShinganAtlas.approach(s,to,patch),reportStep:to}};
  }
  function render(ui,h) {
    const {app,p,r,el,art,button,change,seed,finish,amount,signed}=ui;
    const {soupAtDawn,hero,say,note,n,memory,fieldNotes,detail,islandTime,counterExperiment}=h;
    const A=root.ShinganAtlas,s=r.story||{},step=s.reportStep||'atlas',site=s.site,visit=M.visits[site],brief=briefs[site];
    const locked=!!r.active?.receipt;
    const shooting=s.atlas&&s.paperStage==='dispatch'&&s.aim&&['flag','pier','stall'].includes(site);
    const station={flag:'旗の坂',pier:'桟橋',stall:'朝市'}[site];
    let leave=()=>({});
    const keepDraft=get=>{leave=get;};
    const save=(to,patch={},top=true)=>change(book=>turn(book,to,patch),top);
    const put=(...els)=>app.append(...els);
    const go=(label,to,patch={},style='sf-primary')=>button(app,label,()=>save(to,patch),style);
    const back=(label,to,patch)=>go(label,to,patch,'sf-back');
    const frame=(src,caption,cls='')=>{
      const pic=el('figure','sr-scene '+cls),img=el('img');
      img.src='images/'+src+'.webp';img.alt='';pic.append(img,el('figcaption','',caption));put(pic);return pic;
    };
    const still=(src,alt)=>{
      const pic=frame('story/late/'+src,'','sj-picture');
      pic.lastChild.remove();
      pic.firstChild.alt=alt;
      return pic;
    };
    function expression(pic,key,cls){
      const im=el('img','sj-overlay '+cls);
      im.alt='';im.src='images/story/late/'+key+'.webp';
      // 手前のミミと奥のセレスティアが同じコースに目を向けている状態から始める。
      Promise.all([pic.firstChild.decode(),im.decode()]).then(()=>pic.append(im)).catch(()=>{});
    }
    const speak=(who,words)=>{
      const line=el('p','sj-subtitle');
      line.append(el('b','',who),document.createTextNode(words));put(line);
    };
    const choice=(parent,title,small,action,ids=[])=>{
      const b=button(parent,'',action,'sr-choice'),copy=el('span');
      if(ids.length){const group=el('i');for(const id of ids)group.append(art(id));b.append(group);}
      copy.append(el('b','',title),el('small','',small));b.append(copy,el('span','sr-arrow','›'));return b;
    };
    const panel=(title,body)=>{
      const a=el('section','sr-brief');a.append(el('b','',title),el('p','',body));put(a);return a;
    };
    function terrace(background,caption,serious=false,walk=null){
      const scene=el('figure','s5-seat'),view=el('img','s5-seat-view');
      view.src=walk?.photo||'images/'+background+'.webp';view.alt='';
      const left=el('img','s5-seat-guest'),right=el('img','s5-seat-mimi');
      left.alt='セレスティア';right.alt='ミミ';
      left.src='images/cast/stand/celestia_'+(serious?'serious':walk?'smile':'sad')+'.webp';
      right.src=walk?.outfit?'images/story/late/'+walk.outfit+'.webp':fifthStorySprite('listening',p);
      scene.append(view,left,right,el('figcaption','',caption));put(scene);return scene;
    }
    const draw=()=>s.lessons?root.ShinganJournal.finalPlan(s):M.plan(site,s.mate,s.focus);
    const flags=p.flags||{};
    app.classList.add('sr-page');
    let leaving=false;
    const travel=action=>async()=>{
      if(leaving)return;
      leaving=true;
      try{
        if(s.atlas&&(!locked||step==='sanctuary'||step==='photo'||step==='other'||step==='lastWing')){
          const patch=leave();
          if(Object.keys(patch).length)await ui.putAway(patch);
        }
        if(state.player===p&&state.ui.screen==='shingan')return await action();
      }finally{leaving=false}
    };
    const leaves=()=>button(app,'ホームへ戻る',travel(renderHome),'sf-back');
    const help=el('div','sr-nav');
    if(!locked&&s.atlas&&step!=='atlas')button(help,'‹ ５話の地図',()=>save('atlas',leave()),'sa-back');
    help.append(el('small','',(s.atlas&&step!=='atlas'?'':'第五話　／　')+(step==='tavern'&&s.paperStage==='vow'?'早朝の上映会':chapters[step])));
    if(!locked){
      const out=islandTime(true,travel);
      help.append(out);
    }
    if(!locked&&step!=='race'){
      const trigger=button(help,'遊び方',()=>root.ShinganGuide.open(ui,s,memory,step,chapters[step]||'聖龍レースの準備',trigger),'sr-plain');
      trigger.setAttribute('aria-haspopup','dialog');
      trigger.setAttribute('aria-label','遊び方と行き先');
    }
    if(!locked)put(help);
    else app.classList.add('sj-last');
    scene();
    if(step!=='race'&&step!=='return') leaves();

    function seriesLinks(){
      return Object.fromEntries(Object.entries(contacts(p,memory)).map(([k,items])=>[k,items[0]?.title||'']));
    }
    function supporter(game){
      return root.ShinganIsland.sites.slice().sort((a,b)=>game.fans[b]-game.fans[a])[0];
    }
    function scene(){
      if(Object.hasOwn(A.chapters,step))return root.ShinganAtlasUI.draw(ui,{...h,step,save,go,back,terrace,keepDraft});
      if(Object.hasOwn(root.ShinganJournal?.chapters||{},step))return root.ShinganJournalUI.render(ui,{...h,save,go,back,keepDraft,people,places,briefs,towns,tendencies,contacts,windowDesk,rules,speak});
      if(step==='seat'){
        frame('story/late/empty','ミミは昨日の記録を抱えて、窓口へ戻った。','sr-empty');
        say('celestia','……あの人、今日は船に間に合ったんだね。','sad');
        const guess=flags.shrineForecast;
        if(guess==='raiou')say('mimi','わたしも、ライオウが勝つってわかったのに。……下見に行かなくてすむって、喜んでくれました。');
        else if(guess==='fugaku'||guess==='souten')say('mimi',n(guess)+'を買わなくてすんだって。わたし……あの人が損しなくて、ほっとしたんです。');
        else say('mimi','フガクの話、最後まで聞いてほしかったなあ……。');
        say('sumika','ミミ様、その記録をこちらへ。明日も開けるかどうか、今日の分と比べてみましょう。');
        go('スミカと払戻箱を開く','box');return;
      }
      if(step==='box'){
        const day=F.dusk();
        hero('単勝の窓口　／　営業終了','十一人の帰ったあと','bg/office');
        say('sumika','昨日は四十六人。今日は十一人でした。うち八人がライオウを買って、八人とも当たりました。');
        const bill=el('section','sr-bill');put(bill);
        ui.rows(bill,[['売れた竜券',amount(day.win.sales)],['お客様にお返しした額',amount(day.win.payout)],['開催にかかった費用',amount(day.cost)],['今日の収支',signed(day.operatingProfit)]]);
        if(!s.checked){
          say('mimi','じゃあ、昨日みたいに大勢来てくれたら……！');
          for(const [key,title,desc] of [['full','みんなに一着を知らせる','昨日と同じ売上で、全員が当たったら？'],['before','それぞれの予想で買ってもらう','昨日の売上と買い方なら？']])
            choice(app,title,desc,()=>save('box',{checked:key}));
        }else{
          const full=s.checked==='full',trial=F.counter(full);
          panel('同じ売上で比べる　／　'+signed(trial.operatingProfit),
            '売上 '+amount(trial.win.sales)+'。'+(full?'全額をお返ししたら、開催費がまるごと足りない。':'払戻は'+amount(trial.win.payout)+'。開催費を払ってもお金が残る。'));
          if(full){
            say('mimi','お客さんが戻って、全員に当ててもらっても……次のレースが、開けない？','panic');
            say('sumika','今の売上だけでは、明日の分に届きません。屋台も、皆様が寄らずに帰ってしまうそうで……。');
          }
          else say('sumika','では、同じ人数が皆、セレスティア様の一着を買ったらどうでしょう。');
          if(full)go('旗のあった坂を下りて、屋台へ','quiet');
          else go('同じお客様全員が当たったら','box',{checked:'full'});
          counterExperiment(detail('売上を変えずに、買い方を試す'));
        }
        return;
      }
      if(step==='quiet'){
        terrace('story/late/nightmarket_closed','閉店後の屋台。二人だけの腰掛け。');
        say('mimi','もしわたしが、どの子より強い竜を育てたら……。');
        say('celestia','うん。その子が勝つって、わたしが言うね。');
        say('mimi','……そう、ですよね。');
        const quiet=el('div','sr-empty-sound');
        quiet.append(el('i'),el('span','','いつもなら、ここで明日の予想を聞かれる。'));put(quiet);
        say('celestia','……あのさ。赤い帽子の子、今日も来てた？　ロッソが低く飛ぶとこ、一緒に見ようと思ってたんだけど。','sad');
        say('mimi','あの子のお父さん、払戻の窓口に並んでました。わたしの、すぐ前に。');
        go('マクラから届いた映像を開く','rush',{tape:root.ShinganRelay.raceTape(),shots:[]});
        return;
      }
      if(step==='rush'){
        const relay=root.ShinganRelay,C=root.ShinganCinema,desk=s.pending||s,tape=desk.tape;
        const field=C.ordinary(tape),prior=relay.restore(field.timeline,desk.shots);
        const record=memory.notes.find(d=>d.id===desk.readingId&&d.raceId===tape.id);
        const winner=field.timeline.order[0],myPick=record?.trace?.dragonId||record?.selections[0]?.dragonId;
        const patch=shots=>s.pending?{pending:{...s.pending,tape,shots}}:{tape,shots};
        const show=async()=>{
          if(prior.length===3)return save('cut',patch(prior));
          // 一組を見届けたときだけ記録。判定前に戻っても次の答えは取材手帖に残さない。
          let writing=Promise.resolve(),lastCut=prior;
          const commit=shots=>{
            lastCut=shots;
            if(s.atlas&&!locked&&ui.putAway){
              writing=writing.then(()=>ui.putAway(patch(shots))).catch(()=>{}); // 閉じるときに再保存。失敗時は画面に知らせる
            }
          };
          const shots=await relay.play(tape,myPick,prior,commit);
          await writing;
          if(!app.isConnected||state.ui.screen!=='shingan'||state.player!==p)return;
          if(shots.length===3)return save('cut',patch(shots));
          if(lastCut.length!==prior.length)return save('rush',patch(lastCut));
        };
        const card=el('div','s5-news');
        const bg=el('img','s5-cover');bg.src='images/racebg_v2_time/'+rcVistaKey(field.race)+'_L1.webp';bg.alt='';
        const actor=art(winner,n(winner));actor.className='s5-star';
        card.append(bg,actor,el('small','',(desk.readingId?'ミミの手帖':'マクラの録画')+'　／　'+field.race.cup+' '+field.race.number+'R'),el('h2','',n(winner)+'が、一着。'));
        put(card);
        if(prior.length){
          const strips=el('div','s5-saved');
          for(const [i,d] of prior.entries()){
            const b=button(strips,'',()=>relay.rewatch(tape,prior,i),'s5-keep');
            b.append(art(d.pick,''),el('span','','▶ '+n(d.pick)),el('small','',relay.address[d.site]+'へ'));
          }
          put(strips);
          if(prior.length<3)say('makura','さっきのとこ、ちゃんと撮れてるよ。次は'+relay.who[['flag','stall','pier'][prior.length]]+'に見せる一本！');
        }else if(record){
          say('makura',n(myPick)+'を選んだ日だ！　'+(myPick===winner?'じゃあ、一着の後ろでは？':'途中であの子と競り合ってた子、覚えてる？'));
        }else{
          say('makura','みんな、そこだけ聞いて帰っちゃったレース。ミミちゃん、途中の二頭、見てた？');
        }
        if(s.atlas&&!s.aired)note((prior.length?'':'三つの追い比べから一本、マクラと届けよう。')+(shooting?station+'の'+n(s.aim)+'を生中継できる。':'公開練習の生中継に、マイクを借りられる。'));
        button(app,prior.length===3?'撮った三本を見る':prior.length?(prior.length+1)+'本目を撮る　／　'+relay.markFor(field.timeline,prior.length):'二頭を追いかける',show,'sf-primary s5-action');
        // 予想屋からだけでなく、中継席で「自分が見た一戦」を選べるようにする。
        // 成立したカットがあるときは別の映像で上書きしない。
        if(s.atlas&&!prior.length){
          const rolls=memory.notes.slice().reverse().filter(d=>d.id!==desk.readingId&&C.filmFor(p,d));
          if(rolls.length||desk.readingId){
            const book=el('details','s5-choices');
            book.append(el('summary','','手帖の一戦で撮る　／　録画を選ぶ'));
            const swap=(film,readingId)=>{
              const next={tape:film,readingId,shots:[]};
              return save('rush',s.pending?{pending:next}:{...next,feature:null,boardHelper:null});
            };
            for(const row of rolls){
              const pick=row.trace?.dragonId||row.selections[0].dragonId;
              const lead=row.selections.find(d=>d.dragonId===pick);
              if(!lead)continue;
              const film=C.filmFor(p,row),race=RACES.find(d=>d.id===film.id);
              const label=row.trace?row.trace.midRank+'番手 → '+lead.rank+'着':lead.rank+'着';
              const b=button(book,'',()=>swap(film,row.id),'s5-hand');
              b.dataset.roll=row.id;
              const copy=el('span');
              copy.append(el('small','',race.cup+' '+race.number+'R　'+(row.hit?'的中':'外れ')),el('b','',n(pick)+'　'+label));
              b.append(art(pick,''),copy,el('i','','›'));
            }
            if(desk.readingId)button(book,'マクラの選んだ別の一戦へ',()=>swap(relay.raceTape(),null),'sf-back');
            put(book);
          }
        }
        if(s.pending)back(prior.length?'撮り直しをやめて、前の映像を残す':'前に届けた映像に戻る','posted',{pending:null});
        if(shooting)back(n(s.aim)+'の撮影に戻る','dispatch',{pin:'arena'});
        return;
      }
      if(step==='cut'){
        const relay=root.ShinganRelay,{shots,tape}=s.pending||s,hit=shots.filter(d=>d.hit).length;
        const score=el('div','s5-heading');
        const followed=shots.length===3&&shots.every(d=>d.pick===shots[0].pick);
        const headline=followed?n(shots[0].pick)+'　'+[shots[0].before,...shots.map(d=>d.after)].join(' → ')+'着':'マクラのカメラ';
        score.append(el('small','',headline+'　／　予想 '+hit+'勝 '+(3-hit)+'敗'),el('h2','','誰に見せたい？'));put(score);
        const featured=shots.find(d=>!d.hit)||shots[0];
        say('celestia',hit===3?'……ふふ。わたし、ずっとミミちゃんのほう見てた。三回とも、竜といっしょに前に出るんだもん。':
          'さっきの'+n(featured.pick)+'、惜しかったね。ミミちゃん、もう一回そこ、見せて。','smile');
        const films=el('section','s5-films');put(films);
        for(const [i,d] of shots.entries()){
          const box=el('div','s5-reel'),track=el('div','s5-pair'),copy=el('div','s5-copy');
          const a=art(d.pick,n(d.pick)),b=art(d.rival,n(d.rival));
          track.append(a,b);copy.append(el('small','',relay.who[d.site]+'へ'),
            el('b','',n(d.pick)+' と '+n(d.rival)),el('span','',n(d.first)+'が先　'+(d.hit?'的中':'外れ')));
          box.append(track,copy);
          button(box,'▶ 見直す',()=>relay.rewatch(tape,shots,i),'s5-play');
          button(box,s.atlas?relay.address[d.site]+'に届ける':'この映像を届ける',()=>save('posted',{feature:i,boardHelper:d.site,...(s.atlas?{aired:true,tape,shots,pending:null,readingId:(s.pending||s).readingId||null}:{})}),'s5-share');
          films.append(box);
        }
        note(s.atlas?'公開練習で、届けた相手が撮りどきを知らせてくれる。':'選んだ相手が、次の取材で一緒に撮ってくれる。');
        button(app,'別のレースでもう一度',()=>save('rush',s.atlas&&s.aired?
          {pending:{tape:relay.raceTape(),shots:[]}}:{tape:relay.raceTape(),shots:[],feature:null,boardHelper:null,readingId:null}),'sf-back');
        if(s.pending)back('前の映像を残す','posted',{pending:null});
        return;
      }
      if(step==='posted'){
        const relay=root.ShinganRelay,d=s.shots[s.feature];
        hero('Pyogram　／　'+relay.who[d.site]+'から',relay.pathOf(d),places[d.site]);
        const place=d.site==='pier'&&s.tape?.rows?.findIndex(r=>r[0]===d.first);
        const personal=place>0&&memory.notes.some(x=>x.id===s.readingId&&x.raceId===s.tape.id&&!x.hit&&x.selections.some(v=>v.dragonId===d.pick));
        if(personal){
          const other=d.first===d.rival?d.pick:d.rival;
          const reply=d.hit?'俺も'+n(d.pick)+'！':'俺も'+n(d.pick)+'だと思ったのに！';
          say(people[d.site],reply+'　'+n(d.first)+'が'+(place+1)+'着で、そのとき'+n(other)+'は？　もう一回見せてよ！');
          say('mimi','あの日、手帖に「外れ」って書きました。……この二頭の直線、こんなに面白かったのに。','smile');
        }else{
        say(people[d.site],d.hit?'ほら、やっぱり'+n(d.pick)+'だ！　ミミちゃんと一緒だ。……ねえ、次もやろうよ。':
          'あははっ、ミミちゃんも'+n(d.pick)+'？　一緒だ！　もう一回見ても、そっちを選んじゃうよ。');
        say('mimi','……「一緒だ」って。わたしの予想、聞いてくれたんだ。','smile');
        }
        if(s.atlas){
          const next={flag:'練習の日は坂にいるよ。撮りどきに旗を振るからね！',
            stall:'練習のときは、うちの屋根から合図するよ。今度はミミちゃんが撮っておくれ！',
            pier:'今度はこっちから手を振るよ。練習の日、桟橋でね！'};
          say(people[d.site],next[d.site]);
          if(shooting){
            const ready=!s.clips?.some(c=>c.live&&(!s.redo||c.stamp!==s.redo));
            go(station+'の'+n(s.aim)+'を'+(ready?'生中継で撮る':'撮りに戻る'),'dispatch',{pin:'arena',live:ready}).dataset.tool='cast';
            back('島の地図へ','atlas',{pin:'cast'});
          }else go(s.atlas&&s.paperStage?'マイクを持って会場へ':'生中継マイクを借りて島へ','atlas',{pin:s.paperStage?'arena':'cast'}).dataset.tool='cast';
          button(app,'一緒に見たところを再生',()=>relay.rewatch(s.tape,s.shots,s.feature),'sf-back');
          back('ほかの二本を見る','cut');return;
        }
        say('makura','見て、返信。神兎に出る子なら、自分も撮れるって！');
        button(app,'一緒に見たところを再生',()=>relay.rewatch(s.tape,s.shots,s.feature),'sf-back');
        go('セレスティアに、勝負を申し込む','spread',{journal:1});
        back('別の映像を選ぶ','cut',{feature:null,boardHelper:null});return;
      }
      if(step==='board'){
        const game=s.board;
        const current=root.ShinganIsland.ledger(game);
        // 取材先は決定後も固定。島へ寄り道して新しくできた縁は、戻った日に使える。
        const links=seriesLinks();
        for(const k of Object.keys(links))if(game.links[k])links[k]=game.links[k];
        const book={...game,links};
        root.ShinganIslandUI.render(app,book,(next,receipt,top)=>{
          const keep=current.done&&current.success?supporter(current):s.boardHelper||null;
          return save('board',{board:next,boardReceipt:receipt,boardHelper:keep},top);
        },{
          receipt:s.boardReceipt,seed:()=>seed().drawSeed,
          finish:helper=>save('letter',{boardHelper:helper||s.boardHelper||null})
        });
        return;
      }
      if(step==='letter') {
        hero('マクラと二人で　／　Pyogram','もう一度、どこから観たい？','story/late/book');
        const post=p.makuraPostMemory;
        if(post?.text)detail('マクラと読んだ投稿').append(el('p','',String(post.text).slice(0,120)));

        if(s.board){
          const end=root.ShinganIsland.ledger(s.board);
          const last=end.receipts.at(-1),loc=root.ShinganIsland.place;
          const bought=n(last.bet.id)+'の'+(last.bet.kind==='win'?'単勝':'複勝');
          note('三日目の夕方。セレスティアは'+bought+'を買った。千コインが'+last.bet.paid.toLocaleString('ja-JP')+'コインになった。');
          note('マクラの番組に、同じ質問が次々に届く。「次はどの券がいちばん儲かる？　姉さん、教えて！」');
          say('mimi','……二着も、その先も、セレスティアさんには視えてる。明日、わたしに聞きに来てくれる人、いるのかな……。');
          note('ミミのスマホが鳴った。今日、'+loc[last.at]+'で'+n(last.pick)+'を薦めた人からだ。');
          say(people[last.at],last.hit?'最後のところ、また見せてくれる？　あの子、どこから出てきたの？':
            n(last.second)+'が来るとは思わなかったよ。どこで抜いたのかな。もう一回、見られる？');
        }
        say('makura','ミミちゃん、今度は神兎に出る子たちを、途中から撮ってみない？　あたしひとりじゃ全部は無理だけど……。');
        note('Pyogramで、次の紀行の取材に誘おう。');
        const routes=contacts(p,memory);
        if(s.boardHelper){
          const other=Object.keys(routes).some(k=>k!==s.boardHelper&&routes[k].length);
          note(root.ShinganIsland.place[s.boardHelper]+'から撮影の手伝いが来る。'+(other?'別の場所に記録を添えて頼めば、そちらにもカメラが一台増える。':'同じ場所に頼めるのは一人まで。'));
        }
        const fav=s.callout || s.boardHelper || Object.keys(routes).find(k=>routes[k].length)||'flag';
        for(const key of [fav,...Object.keys(briefs).filter(k=>k!==fav)]){
          const q=briefs[key];
          const items=routes[key],send=source=>save('gather',{site:key,callout:key,town:null,ask:null,mate:null,focus:null,seen:[],witness:null,hint:0,topic:null,source});
          choice(app,M.visits[key].title,q.question+(items.length?'　添付できる記録 '+items.length+'件':''),()=>items.length?save('letter',{ask:key}):send(null));
          if(s.ask===key&&items.length){
            const a=panel('一緒に届けるもの',s.boardHelper===key?'ここにはもう一人来てくれる。添えた記録をきっかけに話を聞こう。':'記録を添えて頼むと、現地の人がもう一頭撮ってくれる。何をきっかけに頼もう？');
            for(const item of items){
              const pick=choice(a,item.title,item.text,()=>send(item));
              if(item.dress){
                const im=el('img','sr-invite');im.src=fifthStorySprite('listening',p);im.alt='';pick.prepend(im);
              }
            }
            button(a,'質問だけを送る',()=>send(null),'sf-back');
          }
        }
        if(s.board)back('三日間の記録と再挑戦','board');
        else if(s.shots?.length===3)back('撮った三本を見直す','cut');
        return;
      }
      if(step==='gather'){
        hero('Pyogram　／　返信が一件',visit.title,places[site]);
        panel('ミミの投稿',brief.question+(s.source?'\n添えた記録　'+s.source.title:''));
        if(s.source)note(s.source.text);
        if(s.source?.quote)panel('拾った日のわたしの手帖',s.source.quote);
        say(people[site],answerFor(site,memory.scouted.includes('poro')));
        say('mimi','お返事、来ました！　……一着の子のこと、一言も聞かれませんでした。','smile');
        say('celestia','その話、聞かせて。わたしもそこから見たいな。');
        go('八頭の走りを取材する','spread');
        back('別の場所から取材し直す','letter');return;
      }
      if(step==='spread'){
        terrace('story/late/shinto_dawn','神兎大レース。発走まで、あと一晩。',true);
        say('mimi','セレスティアさん。今度の神兎で、わたしと勝負してください。一着も、その先も、ぜんぶ視たうえで。');
        say('celestia','……いいよ。単勝、複勝、ワイド。わたしは千コインで、いちばん儲かる一枚を買う。増やせたらわたしの勝ち。増えなかったら、引き分け。どう？');
        say('mimi','はいっ！　……一着を当てられても、負けない方法。島のみんなと、探してきます。');
        const known=p.kurashi?.onsenDeadheatSeen||flags.onsenDeadheatHeard;
        say('mizu',(known?'温泉で話したでしょう？　':'昔、写真でも一着を分けられなかった日があってね。')+'同着なら、賭けたお金がそのまま返るの。勝ちも、負けもなしよ。');
        if(s.journal)go('ポロと、七頭に会いに行く','coast');
        else go('島のみんなに声をかける','town');return;
      }
      if(step==='town'){
        const given=root.ShinganJournal.delivery(s),count=Object.keys(given).length;
        const promised=s.atlas&&root.ShinganRelay?.promiseFor?.(s);
        if(s.atlas){
          const header=el('header','sj-head sj-pitches');
          header.append(el('small','','Pyogram　／　紀行の読者から'),el('h2','','公開練習、どこから撮ろう？'),
            el('p','sj-editions','ミミの紀行に、島の人が見たがっている一枚を。'));
          put(header);
          if(s.star)root.ShinganJournalUI.photoRequest(ui,s,s.star,app,save,n);
        }else{
          hero('Pyogram　／　公開練習のお誘い','一着がわかっても、観たいもの','konron/island_aerial');
          say('mimi','一着を聞いたら、船に乗って帰っちゃう。……でも、あの子が飛ぶところ、見ずに帰るなんて、もったいないです。');
          note('催しをひとつ開こう。集まる竜の組み合わせと、撮れる区間が変わる。');
        }
        const volunteers=s.atlas?Object.values(root.ShinganStands.workers(p)):[];
        for(const [key,town] of Object.entries(towns)){
          const wants={flag:'「ゴウカの一枚、俺の旗に！」',pier:'「ヨミの写真を船に貼りたい！」',stall:'「ポロを店先に飾りたいねえ」'};
          const card=s.atlas?choice(app,town.title,wants[key],()=>{
            if(memory.scouted.length!==8)return save('coast');
            const {next,patch}=A.visit(s,key);
            return save(next,patch);
          }):choice(app,town.title,town.ask,()=>save(memory.scouted.length===SHINGAN_ROSTER.length?(s.journal?'dispatch':'press'):'meet',{cameras:s.journal?2:null,aim:null,lessons:null,student:null,live:false,site:key,town:key,mate:root.ShinganPress.teams[key].mate,focus:null,clips:[],thread:0,nominee:null}));
          const image=s.atlas?root.ShinganAlbum.request(key):el('img','sr-postcard');
          if(!s.atlas){image.src='images/'+places[key]+'.webp';image.alt='';}
          const pairs=el('small','sr-join','取材　'+root.ShinganPress.cameras(key).map(x=>x.segment+(!s.journal&&(s.source&&s.callout===x.crowd||s.boardHelper===x.crowd)?'（二台）':'')).join(' → '));
          const pages=key===s.town?s.clips:s.albums?.[key]?.clips;
          if(s.atlas){
            const joined=!!given[key],id=root.ShinganJournal.guest(key);
            card.classList.add('sj-request');
            if(joined)card.classList.add('sj-delivered');
            card.dataset.site=key;
            if(pages?.length){
              const copies=root.ShinganJournal.pages({town:key,clips:pages,cameras:2,journal:1}).reduce((num,d)=>num+d.orders,0);
              card.querySelector('small').textContent='▶ 写真 '+pages.length+'枚　予約 '+copies+'部　続きから';
            }
            pairs.textContent=(joined?'✓ ':'お礼　')+n(id)+'とグレイズで練習';
            const signal=promised?.site===key&&!pages?.length;
            if(signal){
              card.classList.add('sj-promised');
              card.querySelector('span').append(el('small','sj-promise',promised.pick+'を一緒に見た'+promised.by+'が合図をくれる'));
            }
            const person=volunteers.find(o=>o.where===key);
            if(person&&!pages?.length&&!signal){
              const reply=el('small','ss-arrival',person.by+'と二人で撮影');
              card.querySelector('span').append(reply);
            }
          }
          card.prepend(image);card.querySelector('span').append(pairs);card.classList.add('sr-town');
        }
        if(s.atlas)put(el('p','sj-free',count===3?'✓ ３人から集合写真が届いた！':'一枚から練習へ　／　３人に届けると集合写真　'+count+' / 3'));
        if(s.journal)back('八頭のところへ','welcome');else back('取材先を変える','letter');return;
      }
      if(step==='meet'){
        const town=towns[site],missing=SHINGAN_ROSTER.filter(d=>!memory.scouted.includes(d.id));
        hero('公開練習のお誘い　／　'+memory.scouted.length+'頭が参加',town.title,places[site]);
        if(!missing.length){
          say('mimi','みんな、来てくれた……！　セレスティアさん、どこに座りましょうか？','happy');
          say('celestia','ミミちゃんの隣。……今日は、何を見てるか教えてね。','smile');
          go('八頭の公開練習を見る','press',{mate:root.ShinganPress.teams[site].mate,clips:[],thread:0,nominee:null});return;
        }
        const known=id=>memory.scouted.includes(id);
        const wait=missing.some(d=>d.id!=='poro');
        note(wait?'島の取材便なら旅費はかからない。仲よくなった子から一緒に飛べる。':'あとは、小さな竜のことを確かめよう。');
        if(!known('poro')){
          const news=typeof poroAppraisalWaiting==='function'&&poroAppraisalWaiting();
          const found=news&&news.left===0;
          choice(app,found?'鑑定所の知らせへ':news?'鑑定を待つ間に、もう一戦':'小さな竜に会いにレースへ',poroRaceLead(),found?renderCollection:renderRaceSelect);
        }
        const ready=el('div','sr-roll');put(ready);
        for(const d of SHINGAN_ROSTER){
          const absent=!known(d.id),unknown=absent&&d.id==='poro';
          const tag=el('div',absent?'':'sr-met');
          tag.append(unknown?el('b','','？'):art(d.id),el('small','',unknown?'小さな竜':n(d.id)));
          tag.append(el('span','',absent?'これから':'参加'));
          ready.append(tag);
        }
        const pairs=visit.fixed;
        for(const [i,duo] of pairs.entries()){
          if(duo.every(known))panel(duo.map(n).join(' と '),town.pairs[i]);
        }
        const where=el('div','sr-invite-list');put(where);
        for(const id of [...pairs.flat(),...visit.four]){
          if(known(id)||id==='poro')continue;
          const d=SHINGAN_ROSTER.find(x=>x.id===id),friend=pairs.find(a=>a.includes(id))?.find(x=>x!==id);
          const msg=friend?(known(friend)?n(friend)+'が待っている':n(friend)+'と飛ぶ予定'):'合同練習に誘う一頭';
          choice(where,n(id)+'　／　'+d.locName,msg+'。'+tendencies[id]+'。',()=>stalkReportDepart(id,()=>renderShinganRace()),[id]);
        }
        back('ほかの催しを考える','town');return;
      }
      if(Object.hasOwn(root.ShinganPressUI.chapters,step)){
        return root.ShinganPressUI.render(ui,{...h,windowDesk,rules,save,go,back,choice,panel,briefs,towns,places,tendencies});
      }
      // 公開練習の旧稿からの再開。成功済みの走りと発行済みの号外はそのままにする。
      if(['try','look','reply','mark'].includes(step)){
        hero('ミミの取材手帖','公開練習の続き',places[site]);
        if(step==='mark'&&s.focus&&draw().run.clear){
          note(n(s.focus.id)+'と走った記録が残っている。');
          go('試走の映像を開く','proof');return;
        }
        note('公開練習の中継が始まる。取材先と仲間の記録は、手帖に残っている。');
        go('マクラと取材に行く','press',{mate:root.ShinganPress.teams[site].mate,town:site,focus:null,clips:[],thread:0,nominee:null});return;
      }
      if(step==='issue'){
        const result=draw();
        const dawn=frame('homebg/stable_night','マクラ　「ミミちゃん。……もうすぐ、夜が明けるよ？」','sr-first-light');
        const portrait=el('img','sr-reporter');
        portrait.src=fifthStorySprite('listening',p);
        portrait.alt='朝まで八頭の映像を見直すミミ';
        dawn.insertBefore(portrait,dawn.lastChild);
        const J=root.ShinganJournal,C=root.ShinganCinema,id=s.focus.id;
        const earlier=J.rehearse(s.town,id,[],!!s.club);
        const key=Number.isInteger(s.watch)&&M.segments[s.watch]?s.watch:s.focus.segment;
        const print=el('section','sj-pair-print');put(print);
        for(const [time,t] of [['練習前',earlier],['明け方',result]]){
          const title=n(id)+'　'+M.segments[key].label;
          const b=button(print,'',()=>C.preview(t.run,id,key).play(time+'　'+title,'手帖へ'),'sj-print-row');
          b.append(el('small','','▶ '+time));
          const photos=el('span');photos.append(art(id,n(id)));
          b.append(photos,el('span','',title),el('b','','区間 '+J.splits(t.run,id)[key].toFixed(3)+' 秒'));
        }
        const seen=['飛び出し','海岸','登り坂','谷の下り','最後の直線'][key];
        const times=[earlier,result].map(t=>J.splits(t.run,id)[key].toFixed(3));
        const again=times[0]===times[1]?'何秒かは、もう覚えちゃいました。でも、'+n(id)+'の'+seen+'、もう一回だけ！':
          'あと一回だけ！　'+n(id)+'の'+seen+'、どこから走りが変わったか、やっとわかりそうなんです。';
        speak('ミミ','……えっ、もう？　'+again);
        const valley=root.ShinganBaton?.invitations(s,result.run)?.rows[2];
        const heard=valley?.gain?'谷の'+n(valley.id)+'、'+valley.gain+(valley.gain===1?'頭抜いたとこ、見たぞ！':'頭も抜いたな！'):n(id)+'の'+seen+'、俺も何度も観たよ。';
        speak('マクラ','あっ、旗の人からだ！「'+heard+'　隣のレース、ミミちゃんはどの子を買う？」って！');
        if(s.journal||!_epRobeOwned())go(_epRobeOwned()?'竜舎の前で、旗の人に会う':'竜舎の前で、旗が揺れている','loom');
        else go('もう一つのレースの予想を書く','vow');
        back('試走の手帖に戻る',s.journal?'trialDesk':'proof');return;
      }
      if(step==='vow'){
        const other=F.otherRace(memory),key=s.byline;
        const topic=s.topic;
        if(s.atlas&&(!topic||!key))return root.ShinganAtlasUI.front(ui,{...h,save,back,keepDraft},other);
        if(!topic){
          hero('ミミの紀行　／　号外','千コイン。どの子の複勝を買う？','story/late/rosso_lap');
          note(other.course+'。'+other.condition+'　この組の複勝は上位二頭。');
          say('mob_fan','姉さんの一着で、千コインが千コインのままならさ。隣のレース、あんたなら誰を買う？');
          const memo=s.board?root.ShinganIsland.ledger(s.board).receipts:[];
          const grid=el('div','s5-leads');put(grid);
          for(const {id} of other.choices){
            const known=memo.find(d=>d.second===id||d.oracle===id);
            const featured=s.shots?.find(d=>d.pick===id);
            const seen=known?'　予想会の'+known.day+'日目に'+(known.second===id?'二着':'一着')+'。':
              featured?'　'+root.ShinganRelay.who[featured.site]+'と観た子。':'';
            const card=choice(grid,n(id),fieldNotes[id]+seen,()=>save('vow',{topic:id}),[id]);
            card.dataset.id=id;
          }
          back('写真に戻る','issue');return;
        }
        if(!key){
          const title=el('div','s5-heading');
          title.append(el('small','','ミミの紀行　／　'+other.course),el('h2','','一面に載せたい一瞬は？'));put(title);
          say('mimi',n(topic)+'ですっ。'+fieldNotes[topic]);
          say('makura','ミミちゃんの本命は旗の人に伝えたよ。ほら、みんなが撮ってくれた。どっちを載せる？');
          for(const [id,origin] of [['miruka','朝市から見た内側'],['rosso','船から見た曲がり角']]){
            const card=choice(app,origin+'　'+n(id),fieldNotes[id],()=>save('vow',{byline:id}),[id]);
            card.classList.add('s5-byline');
            const bg=el('img','s5-byline-view');
            bg.alt='';bg.src='images/'+places[id==='miruka'?'stall':'pier']+'.webp';
            card.prepend(bg);
          }
          back('本命を考え直す','vow',{topic:null});return;
        }
        const at=key==='miruka'?'stall':'pier';
        const voices=detail('二人が選んだ理由');
        say(people[at],key==='miruka'?'あの霧の中を抜けたのがミルカかい。あたし、その子の複勝を一枚！':'ロッソはあの速さで小さく曲がれるのか。俺、その子にするよ。');
        say('mob_fan',(key===s.topic?'俺と一緒だ。':'俺は'+n(s.topic)+'にするよ。')+'今日は坂で、最後まで観るからさ。');
        while(voices.nextElementSibling)voices.append(voices.nextElementSibling);
        const canScreen=!s.atlas||!!s.screening;
        const mode=!canScreen&&(!s.edition||s.edition==='screen')?'lead':s.edition||'screen';
        const clips=s.clips||[],P=root.ShinganPress;
        const reports=s.journal?root.ShinganJournal.pages(s):clips.length?P.show(P.rehearsal(s.town,!s.cameras),clips):[];
        const reserved=reports.reduce((a,d)=>a+d.orders,0);
        const returning=s.board?root.ShinganIsland.ledger(s.board).fans:
          s.shots?.length===3?Object.fromEntries(s.shots.map((shot,i)=>[shot.site,(shot.hit?2:0)+(i===s.feature?1:0)])):null;
        const issueFor=method=>({version:2,report:1,reserved,...(returning?{returning}:{}),showing:method==='screen',pages:[
          {at,mode:method==='lead'?'live':'talk',pick:key},
          {at:'flag',mode:method==='flag'?'live':'talk',pick:s.topic}
        ]});
        const issue=issueFor(mode),draft=F.issuePlan(memory,[],issue),shop=draft.commerce;
        const cover=el('div','s5-cover-story'),headline=el('div');
        const featured=mode==='lead'?key:s.topic;
        const view=el('img','s5-paper-bg');view.alt='';
        view.src='images/'+(s.atlas&&mode==='lead'?'story/late/'+(at==='stall'?'inside_mist':'ferry_curve'):
          s.atlas&&mode==='screen'?'story/late/six_tables':places[mode==='lead'?at:mode==='flag'?'flag':s.town])+'.webp';
        headline.append(el('small','','ミミの紀行　／　号外　'+(reserved?'予約 '+reserved+'部':'店頭配布')));
        const joined=mode==='screen'&&key!==s.topic;
        headline.append(el('b','',joined?n(s.topic)+' と '+n(key):mode==='lead'&&key!==s.topic?(at==='stall'?'朝市':'船')+'の推し、'+n(featured):'本命、'+n(featured)+'！'),
          el('span','',joined?'霧の峡谷、二人の注目はこの二頭。':fieldNotes[featured]));
        const wing=el('div','s5-paper-wings');
        if(joined)wing.append(art(key));
        if(!s.atlas||mode!=='lead')wing.append(art(featured));
        else cover.classList.add('sa-printed');
        cover.append(view,headline,wing);put(cover);
        const paper=panel('Pyogram　／　どう届けよう？',key===s.topic?'二人とも'+n(key)+'。どの席に届けよう？':'ミミの本命は'+n(s.topic)+'。'+(at==='stall'?'朝市':'船')+'の推しは'+n(key)+'。');
        paper.classList.add('s5-edition');
        const tabs=el('div','sr-trace-tabs');paper.append(tabs);
        const origin=at==='stall'?'朝市':'船';
        const deliver=id=>{
          if(mode===id)return;
          const estimate=proofs.get(p);
          return save('vow',{edition:id,...(s.atlas&&estimate?{estimate:{...estimate,picks:estimate.picks.slice()}}:{})},false);
        };
        for(const [id,label] of [['screen',(shop.stalls?'屋台':'広場')+'で八頭を上映'],['lead',origin+'の映像を中継'],['flag','ミミの本命を中継']]){
          if(id==='screen'&&!canScreen){
            const borrow=button(tabs,'',()=>save('tavern',{showSeed:s.showSeed??seed().drawSeed,pin:'inn'}),'sr-plain sa-borrow');
            borrow.append(el('span','','六組を呼んで'),el('b','','映写機を借りる'));
            borrow.setAttribute('aria-label','屋台に六組を呼んで、映写機を借りる');
            continue;
          }
          const b=button(tabs,'',()=>deliver(id),'sr-plain');
          const split=label.length-2;
          b.append(el('span','',label.slice(0,split)),el('b','',label.slice(split)));
          b.setAttribute('aria-pressed',String(mode===id));
        }
        const tally=el('div','sr-proof');paper.append(tally);
        const span=g=>g.min.toFixed(2)+(g.min===g.max?'':'〜'+g.max.toFixed(2))+'倍';
        for(const g of draft.readers){
          const line=el('div',''),who=el('span','',g.name+'　'+n(g.pick));
          who.append(el('small','sr-votes','うち予約 '+g.reserved+'票'+(g.familiar?'　取材から '+g.familiar+'票':'')));
          const count=el('b','',g.directed+'票');
          const gauge=el('i','s5-audience');
          gauge.style.width=Math.round(100*g.directed/Math.max(1,draft.readers.reduce((n,q)=>n+q.directed,0)))+'%';
          line.append(art(g.pick),who,count,gauge);
          tally.append(line);
        }
        for(const g of draft.readers.filter((g,i,a)=>i===a.findIndex(x=>x.pick===g.pick))){
          const row=el('p','s5-rate');
          const extra=draft.stake[g.pick]-draft.readers.reduce((v,r)=>v+(r.pick===g.pick?r.directed:0),0);
          const total=el('span','',n(g.pick)+'　全'+draft.stake[g.pick]+'票');
          if(extra)total.append(el('small','sr-votes','ほかの客 '+extra+'票を含む'));
          row.append(total,el('span','','的中時 '+span(g)));
          paper.append(row);
        }
        paper.append(el('p','s5-delivery',mode==='screen'?'八頭を観て、読者がそれぞれ選ぶ。':'票が集まると、当たった一枚の取り分は減る。'));
        const orders=shop.stalls?'屋台の予約　'+shop.units+'食 ／ '+amount(shop.sales)+(shop.units===Math.min(shop.stalls,shop.stock)?'　完売':''):'';
        if(orders)paper.append(el('b','',orders));
        if(s.atlas){
          const lab=detail('複勝　／　二頭を選んで払戻を試す');
          const methods=[['lead',origin],['flag','ミミ'],...(canScreen?[['screen','上映']]:[])];
          tryEdition(ui,h,lab,other.choices,methods.map(([id,label])=>{
            const {readers,stake}=id===mode?draft:F.issuePlan(memory,[],issueFor(id));
            return {id,label,readers,stake};
          }),mode,deliver,keepDraft);
        }
        put(voices);
        const more=detail('読者の顔ぶれと配当の幅');
        more.append(el('p','','同じ竜を買った票はまとめて計算。もう一頭が誰かで払戻は変わる。外れたら戻らない。'));
        for(const g of draft.readers){
          const seen=returning?.[g.id]||0;
          more.append(el('p','',g.name+'　'+(seen?'あの映像を観て、また来てくれた'+seen+'人。':'')+(g.reasons.length?g.reasons.join('、')+'がきっかけ。':'')+'このうち記事と同じ子を選ぶ人、ほかの子を応援する人もいる。'));
        }
        if(shop.stalls)more.append(el('p','','売場は'+shop.stalls+'食分、仕入れは'+shop.stock+'食分。先に頼んだ人の分は取ってある。'));
        button(app,'二人に号外を渡して、神兎の席へ',()=>change(book=>{
          const result=draw();
          if(!result.run.clear)throw Error('試走の手帖を確認してください。');
          const story={...s,estimate:undefined,comparison:undefined,step:'ready',markets:[],tip:key,delivery:at==='pier'?'pier':'local',oraclePick:result.leaders[0],sealedTips:result.leaders.slice()};
          const joined=F.challenge({...book,story},memory,seed(),result.training);
          const entry=F.lockIssue(joined,memory,issue,result.training,'tan');
          const rondo=root.RondoUI?.snapshot(p);
          const fieldGuest=root.ScoutField?.invite(p,story.star);
          if(fieldGuest)story.fieldGuest=fieldGuest;
          const invitations=root.IslandMail?.collection(p);
          if(invitations?.length)story.invitations=invitations;
          return {...entry,story:{...story,...(rondo?{rondo}:{}),step:'island',reportStep:'declare'}};
        }),'sf-primary');
        back('一面の写真を選び直す','vow',{byline:null});
        back('推薦する子を考え直す','vow',{topic:null,byline:null});return;
      }
      const receipt=r.active.receipt, run=shinganRun(r.active.training),leaders=run.rows.filter(d=>d.gap<=SHINGAN_TIE);
      const q=receipt.other;
      if(step==='declare'){
        if(s.rondo&&!s.rondoRead&&root.RondoUI?.readers(app,s.rondo)){
          go(s.invitations?.length?'手帖を閉じて、客席へ':'手帖を閉じて、二人の席へ','declare',{rondoRead:true});return;
        }
        if(!s.mailRead&&root.IslandMailUI?.audience(app,s)){
          speak('ミミ','あの紙飛行機、わたしが飛ばした……！　来てくれたんだっ！');
          go('手を振って、二人の席へ','declare',{mailRead:true});return;
        }
        root.ShinganFinish.morning();
        const pic=still('celestia_start','手すりにあんパンを二つ置き、ミミとセレスティアが並んで夜明けのコースを見つめる。');
        expression(pic,'celestia_start_closed','sj-mimi-blink');
        expression(pic,'celestia_start_closed','sj-cel-blink');
        const note=el('div','sj-slip sj-pencil sj-sealed');
        note.append(el('small','','聖龍レース　／　神兎大レース'),el('b','','ミミの予想　　決勝線で開く'));put(note);
        speak('ミミ','八頭の試走、何度も見直して……一着の予想、書きました。ゴールしたら、一緒に開いてくださいっ。');
        speak('セレスティア',n(s.oraclePick)+'、単勝に千コイン。');
        put(el('div','sj-close','隣の客も同じ券を買った。二つの窓口が閉まる。'));
        speak('セレスティア','……ミミちゃん、あんパン、落ちるよ。');
        speak('ミミ','あっ。ここに置きますね。両手で、思いっきり応援したいので！');
        const chosen=SHINGAN_ROSTER.find(d=>d.id===s.star);
        const watch=go('八頭の走りを見届ける','race',{readersAtPost:root.ShintoNotice?.wishes(s)||[]});
        if(chosen)watch.append(el('small','sj-first-pick','最初のカメラ　／　'+n(chosen.id)));
        return;
      }
      const finalCamera=()=>showFinal(run,s,true,null,'判定写真へ');
      if(step==='race'){
        root.ShinganFinish.prepare();
        const watchFinal=async()=>{
          // 収録するのは各区間で旗を振った瞬間。後から先頭や時計を決めるデータではない。
          const marks=new Map();
          await showFinal(run,s,false,mark=>root.ShinganCinema.keepReply(marks,mark));
          if(app.isConnected&&state.ui.screen==='shingan')return save('photo',marks.size?{standWaves:[...marks.values()]}:{});
        };
        button(app,'神兎大レースを再生',watchFinal,'sf-primary');
        go('写真判定へ','photo',{},'sf-back');
        watchFinal().catch(e=>console.error(e));return;
      }
      if(step==='photo'){
        root.ShinganFinish.mount(ui,run,leaders,n,snap=>{
          const message=el('p','sj-subtitle');
          message.append(el('b','','マクラ'),document.createTextNode('三頭、一着っ！！　……うん、ミミちゃん。ちゃんと最後の子まで映してるよ。'));
          const tools=el('section','sw-after');
          tools.append(message);
          root.ShinganEndnotes.turningPoint(ui,tools,s,run,n);
          let proof,camera;
          const options=el('div','sw-choices');
          tools.append(options);
          const next=button(options,'観客席で、まだ旗が揺れている',()=>save('lastWing',{raceProof:proof,photoOpened:undefined}),'sf-primary');
          keepDraft(()=>({photoOpened:true,...(proof?{raceProof:proof}:{})}));
          const carry=(shot,frame)=>{
            if(frame)root.ShinganJournalUI.keepOriginal(shot,frame);
            proof=shot;
            let label=tools.querySelector('.sw-kept');
            if(!label){
              label=el('div','sw-kept');
              label.append(el('img'),el('span','','この一枚を持って、観客席へ'));
              options.after(label);
            }
            label.firstChild.src=shot;
            if(camera)camera.textContent='撮り直す';
          };
          const shoot=root.ShinganFinish.scorecard(tools,run,s,snap,carry);
          if(shoot)camera=button(options,'表紙を撮る',shoot,'sw-camera');
          if(root.ShinganJournalUI.validProof(s.raceProof))carry(s.raceProof);
          button(tools,'発走からもう一度',finalCamera,'sf-back');
          app.querySelector('.sw-wire').after(tools);
          if(!s.photoOpened){
            next.focus({preventScroll:true});
            // 下の選択肢が遠くても、判定と手帖の丸を読み終える前に写真を押し上げない。
            if(next.getBoundingClientRect().bottom>innerHeight-16&&next.getBoundingClientRect().top<innerHeight)
              next.scrollIntoView({block:'nearest'});
          }
        },s.sealedTips,s.photoOpened===true);return;
      }
      if(step==='verdict'){
        const diptych=el('div','sr-eyes');put(diptych);
        const gaze=frame('story/late/iris04','','sr-gaze');
        gaze.querySelector('figcaption').remove();
        gaze.firstChild.alt='セレスティアの神眼';
        const eyes=frame('story/late/all_night','','sr-eye');
        eyes.querySelector('figcaption').remove();
        eyes.firstChild.alt='徹夜明けのミミの赤い目';
        diptych.append(gaze,eyes);
        diptych.classList.add('sj-dawn-pair');
        diptych.addEventListener('click',()=>{
          for(const effect of diptych.parentElement.getAnimations({subtree:true})){
            if(effect.animationName?.startsWith('sj-dawn-'))effect.finish();
          }
        });
        speak('セレスティア','一着。……同着だから、千コインがそのまま戻ってくる。引き分けだね、ミミちゃん。');
        speak('ミミ','……っ、はいっ！');
        speak('セレスティア','目、真っ赤だよ。ゆうべ、いつ寝たの？');
        speak('ミミ','ゆうべ……？　……あれっ。寝てません！');
        put(el('p','sj-red','神眼に向き合ったのは、必死の徹夜明けの兎の赤い目だった。'));
        go('隣の窓口から、声がした','other');
        root.ShinganEndnotes.windowCopy(ui,detail,s,run,n);return;
      }
      if(step==='other'){
        let follow;
        if(s.atlas)root.ShinganAtlasUI.finishLine(ui,n,q,F.otherRace(memory).course,id=>follow?.(id));
        else hero('同じ千コイン　／　二つの窓口',q.readers[0].id==='stall'?'「あたしの一枚、いくら？」':'「俺の一枚、いくらだい？」','bg/nightmarket');
        const cards=el('section','fn-returns');put(cards);
        const peoplePaid=[{name:s.atlas?'神兎　／　神眼の単勝':'神眼を聞いた客',pick:s.oraclePick,rate:1},...q.readers];
        for(const g of peoplePaid){
          const card=el('div',g.rate>1?'won':''),a=el('div'),b=el('div');
          a.append(el('small','',g.name+(s.atlas&&g!==peoplePaid[0]?'　／　複勝':'')),el('b','',n(g.pick)));
          b.append(el('small','',g.rate===1?'元返し':g.rate?g.rate.toFixed(2)+'倍':'外れ'),el('b','',amount(g.rate)));
          card.append(art(g.pick),a,b);cards.append(card);
        }
        const first=q.readers[0],second=q.readers[1];
        speak(first.name,first.pick==='miruka'?'ほら、内側！　号外の写真とおんなじだ。霧の中から出てきたよ！':'あの角だ！　紀行に書いてあったとおり、右の翼をたたんだぞ！');
        speak(second.name,second.rate>1?'俺も当たった！　なあ、もう一度見せてくれよ。':
          second.rate===1?'俺は元返しだ。みんなもこの子を買ってたのか。':'くっそー！　なあ、'+n(second.pick)+'、どこで離された？　もう一度見せてくれよ。');
        if(r.active.issue?.version===2){
          const {issue}=r.active;
          const hits=q.readers.reduce((t,g)=>t+(g.rate>0?g.directed:0),0);
          const tips=q.readers.reduce((t,g)=>t+g.directed,0);
          const review=detail('ミミの号外に乗った '+tips+'票のうち '+hits+'票が的中');
          review.classList.add('sr-review');
          if(q.commerce.units)review.append(el('p','','屋台で'+q.commerce.units+'食。売上は'+amount(q.commerce.sales)+'。'));
          review.append(el('p','','別のレースで一着は'+n(q.order[0])+'、二着は'+n(q.order[1])+'。同じ記事を別の形で届けていたら？'));
          // 印刷済みの号外と同じ予算・予約・走りを使う。精算済みの控えには触れない。
          for(const d of F.reviewIssue(r.active)){
            const name=d.mode==='screen'?(s.atlas&&!s.screening?'映写機を借りて上映':'八頭を上映'):d.mode==='lead'?(first.id==='stall'?'朝市':'船')+'の映像を中継':'ミミの本命を中継';
            const row=el('div',d.chosen?'sr-current':'');
            row.append(el('b','',(d.chosen?'今回　':'')+name),el('span','',d.hits+' / '+d.tips+'票が的中'));
            row.append(el('small','',d.paid.map((x,i)=>q.readers[i].name+'　'+(x?amount(x):'外れ')).join('　／　')));
            review.append(row);
          }
          review.append(el('p','','予約 '+issue.reserved+'部。払戻は一枚千コインあたりの概算。発行済みの号外は変更されません。'));
        }

        // 号外の本命と、結果を見てから取材したくなった相手を分けておく。
        let nextTopic=q.order.includes(s.nextTopic)?s.nextTopic:s.topic;
        const nextDraft=()=>({nextTopic});
        if(s.atlas&&q.order.includes(nextTopic)){
          keepDraft(nextDraft);
          const questions={
            rubel:'ゲートが開く前、翼の先で何かしてる？',
            gando:'霧で前が見えないとき、何を頼りに飛ぶの？',
            seram:'風のない朝も、あんなに翼を広げるの？',
            miruka:'いつの間に内側に入ったの？',
            rosso:'左に曲がるときも、右の翼を畳む？',
            baran:'尾の火、どこからつくんだろう？',
            momu:'あの隙間、どこで見つけたの？',
            raika:'船の人にも、海を飛ぶところが見えるかな？'
          };
          const fold=detail(''),title=fold.querySelector('summary');
          const row=el('div','sa-paddock'),ask=el('p','sr-question');
          ask.setAttribute('aria-live','polite');
          fold.append(row,ask);
          function circle(id){
            nextTopic=id;
            title.textContent='次の紀行で追う子　／　'+n(id)+'　›';
            for(const b of row.children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
            ask.textContent='ミミ　「'+n(id)+'。'+questions[id]+'」';
          }
          q.order.forEach((id,i)=>{
            const b=button(row,'',()=>{circle(id);root.Sfx?.play('unfold');},'sa-candidate');
            b.dataset.id=id;
            b.append(art(id),el('b','',(i+1)+'着'),el('b','',n(id)));
          });
          follow=id=>{
            circle(id);fold.open=true;
            row.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
            fold.scrollIntoView({block:'center'});
          };
          circle(nextTopic);
        }
        button(app,'映像を見ながら、二人で朝ごはん',()=>save('farewell',
          s.atlas&&q.order.includes(nextTopic)?nextDraft():{}),'sf-primary');return;
      }
      if(step==='farewell'){
        // 旧セーブの wave は朝食の後半。以前の見送り地点からも町の約束へ続く。
        soupAtDawn();
        if(!s.wave){
          const reader=q.readers.find(g=>g.rate>1);
          if(reader){
            speak('セレスティア','あの人、わたしの一着を聞いてから、隣のレースに賭けたんだね。ミミちゃんが書いた'+n(reader.pick)+'に。');
            speak('セレスティア','それで、わたしより儲けて。……ふふっ。いい島だね、ここ。');
          }else{
            speak('セレスティア','みんな、わたしの一着を聞いたあとも、ミミちゃんの紀行を広げてた。……いい島だね、ここ。');
          }
          speak('ミミ','あっ、もう汽笛が！');
          go('「船、間に合いますかっ？」','farewell',{wave:true});
        }else{
          speak('セレスティア','乗らないよ。わたし、賭けはひと休み。しばらくこの町でのんびりするよ。');
          speak('ミミ','じゃあ、明日も一緒に朝ごはん、食べられますねっ！');
          speak('セレスティア','うん。明日はわたしがあんパン買ってくるね。……二つ！');
          if(!root.ShinganAtlasUI?.breakfast?.(ui,save)&&r.active.snapshot.walk.name)
            put(el('p','sj-close','次の頁に、二人で歩いた'+r.active.snapshot.walk.name+'のこと。'));
          go('いつもの席へ','return');
        }
        return;
      }
      if(step==='return'){
        if(s.atHill&&s.journal){
          root.ShinganJournalUI.waveBack(ui,save);
          return;
        }
        still('home_stand','次の朝、紀行を開いた常連客が隣の席をぽんと叩いた。');
        const pick=['raiou','souten','fugaku'].includes(flags.shrineForecast)?flags.shrineForecast:null;
        speak('旗の人',pick?'なあ、あの日の'+n(pick)+'の話。途中だったよな。続きを聞かせてくれないか。':'なあ、あの八頭、坂の上ではどんな顔してた？');
        speak('ミミ','……船、出ちゃいますよ？');
        speak('旗の人','一本くらい、いいよ。');
        speak('ミミ','じゃあ、一緒に坂の上まで行きましょうっ。上からだと、よく見えるんです！');
        if(pick&&r.active?.training)root.ShinganEndnotes.home(ui,s,shinganRun(r.active.training),pick);
        if(s.journal&&_epRobeOwned()){
          const view=new Image();view.src='images/story/late/hill_reply.webp';
          go('八頭を追って、坂の上へ','return',{atHill:true});
        }else go('八頭を追って、坂の上へ','sanctuary');
        return;
      }
    }
    function windowDesk(t,host=app){
      const panel=el('section','sr-brief sr-desk');
      host.append(panel);
      const label=bet=>bet.ids.map(n).join('・')+'の'+bet.kind;
      panel.append(el('b','','セレスティアなら、どの子で増やす？'),
        el('p','sr-tip','１頭で単勝・複勝　／　２頭でワイド'));
      const reveal=node=>{
        if(node.getBoundingClientRect().bottom>innerHeight-12)node.scrollIntoView({block:'nearest'});
      };
      const picks=el('div','sr-trace-tabs'),answer=el('div','sr-slip'),selected=[];
      const act=el('div','sr-bet-actions'),advice=el('p','sr-advice');
      advice.hidden=true;
      answer.setAttribute('aria-live','polite');
      answer.setAttribute('aria-atomic','true');
      const labels={miss:'外れ',refund:'元返し',pay:'利益あり'};
      let tip=0;
      function choose(id){
        const i=selected.indexOf(id);
        if(i!==-1)selected.splice(i,1);
        else{
          if(selected.length===2)selected.shift();
          selected.push(id);
        }
        for(const b of picks.children)set(b,selected.includes(b.dataset.id));
        function set(b,on){b.setAttribute('aria-pressed',String(on));}
        answer.replaceChildren();
        act.replaceChildren();
        advice.hidden=true;
        if(!selected.length)return;
        const duo=selected.length===2;
        const outcomes=(duo?['ワイド']:['単勝','複勝']).map(kind=>{
          const result=M.examine(t.run,kind,selected);
          const line=el('div','sr-'+result);
          line.append(el('small','',kind),el('b','',labels[result]));
          answer.append(line);
          return {kind,ids:selected.slice(),result};
        });
        const lone=selected.find(key=>!t.leaders.includes(key));
        const name=selected.map(n).join('・'),profit=outcomes.find(d=>d.result==='pay');
        const line=profit?(duo&&lone&&t.leaders.length>1?n(lone)+'は単独三着。並んだ一頭と組めば、配当がつくわ。':
            name+'なら、千コインより多く戻ってくるわね。'):
          outcomes.some(d=>d.result==='refund')?name+'は同着。千コインがそのまま戻るわ。':
          duo?'ワイドは二頭とも三着以内よ。':name+'は三着までに入っていないわ。';
        if(s.atlas&&profit){
          const speech=el('div','sj-rival');
          const face=el('img');face.src='images/cast/stand/celestia_smile.webp';face.alt='セレスティア';
          speech.append(face,el('span','',duo?'単独三着の'+n(lone)+'がいるもんね。わたしもそのワイド！':'うん、わたしも'+label(profit)+'。あんパン、二つ買えるね。'));
          answer.append(speech);
        }else answer.append(el('p','',line));
        if(profit){
          button(act,s.journal?label(profit)+'を手帖に残して、練習へ':label(profit)+'なら増やせる',()=>{
            const ticket={kind:profit.kind,ids:profit.ids};
            return save(s.journal?'studio':'find',{ticket,answer:t.reply.id,...(s.atlas?{focus:null,lessons:null,club:null,team:null,byline:null,topic:null,edition:null}:{})});
          },'sf-primary');
          reveal(act);return;
        }
        button(act,'増やせる券は、もうないと思う',()=>{
          // シーン名や頭数で通過させず、写真に対して単・複・ワイド全てを照合。
          const gain=M.winningTicket(t.run);
          if(!gain)return;
          tip++;
          advice.hidden=false;
          advice.textContent=tip===1?'ミズ「神兎は三着までが複勝よ。先頭の二頭以外に、まだ一頭いないかしら？」':
            'セレスティア「ね、'+n(gain.ids[0])+'の'+gain.kind+'も試してみない？」';
          reveal(advice);
        },'sf-back');
        reveal(act);
      }
      for(const d of t.run.rows){
        const b=button(picks,'',()=>choose(d.id),'sr-plain');
        b.dataset.id=d.id;b.setAttribute('aria-pressed','false');
        if(s.atlas){
          const place=t.leaders.includes(d.id)?1:d.pos;
          const rank=el('small','sj-place',place+'着');
          if(place===1)rank.classList.add('sj-gold');
          b.append(rank);
        }
        b.append(art(d.id),el('span','',n(d.id)));
      }
      panel.append(picks,answer,act,advice);
    }
    function rules(){
      const g=detail('ミズと島の決まりを確かめる');
      g.append(el('p','','神兎大レースの単勝は一着、複勝は三着以内、ワイドは二頭とも三着以内。先頭が同着で、当たる竜が同着の子だけなら元返し。単独で三着に入った子には配当が残る。'));
    }
  }
  function showFinal(run,s,archive=false,waveBook=null,backTo){
    const A=root.ShinganAtlas,n=id=>commentaryName(id);
    // 公開練習でカメラを向けた区間を、マクラが同じ場所で追う。
    const memories=[],cameras=[];
    const last=s.shots?.[s.feature];
    if(last)memories[0]=n(last.pick)+'を一緒に観た人も来てるよ！';
    if(s.clips?.length){
      const t=root.ShinganPress.rehearsal(s.town,!s.cameras);
      for(const [i,c] of s.clips.entries()){
        const d=t.rounds[A.round(c,i)];if(!d)continue;
        cameras[d.to]=c.id;
        memories[d.to]=c.side?(root.ShinganJournal.partner(c.source)?c.source.by:briefs[d.crowd].who)+'は今日も'+n(c.side)+'を撮ってる！':
          c.live?'あの中継、覚えてる？　'+n(c.id)+'の声援だ！':
          n(c.id)+'の名前も聞こえる！';
      }
    }
    const cheers={flag:'坂の向こうまで赤い旗が続いてる！',pier:'あの日よけの下、子竜まで見上げてる！',stall:'朝市がしんとした。聞こえる？　羽音！'};
    if(s.club&&s.focus.id==='poro')memories[1]='ポロが粘る！　先頭の雷に食らいついてる！';
    const teammate=s.team&&root.ShinganJournal.invitation(s.town,s.focus.id);
    if(teammate){
      const at=teammate.lessons.at(-1);
      cameras[at]=teammate.id;
      memories[at]=n(teammate.id)+'！　あの写真を見て、一緒に練習してくれた子だ！';
    }
    const guestLine=root.ScoutField?.cheer(s.fieldGuest);
    if(guestLine){
      const open=[1,2,3,0,4].find(i=>!memories[i]&&s.watch!==i);
      if(open!==undefined)memories[open]=guestLine;
    }
    const baton=root.ShinganBaton?.invitations(s,run);
    const relay=baton?.rows.map(row=>row.gain?row.id:null);
    const first=SHINGAN_ROSTER.find(d=>d.id===s.star)?.id||s.focus.id;
    const letters=root.IslandMail?.guests(s)||[];
    const voice=letters.find(d=>d.id===first&&d.id!==s.fieldGuest)||letters.find(d=>d.id!==s.fieldGuest);
    const voices=[];
    if(voice){
      const i=[1,3,2,0].find(i=>s.focus.segment!==i&&!s.lessons?.includes(i)&&i!==2);
      if(i!==undefined)voices[i]=root.ScoutField?.cheer(voice.id);
    }
    return root.ShinganCinema.final(run,first,{student:s.focus.id,fieldGuest:s.fieldGuest,watch:s.watch,cameras,relay,readersAtPost:s.readersAtPost,invites:letters.map(k=>k.id),memories,voices,cheer:cheers[s.town],segment:s.focus.segment,lessons:s.lessons},archive,waveBook,backTo);
  };
  function answerFor(site,knownPoro){
    const answer=briefs[site].answer;
    return knownPoro?answer:answer.replace('ポロが','小さな竜が');
  }
  root.ShinganReport={render,turn,chapters,briefs,towns,contacts,answerFor,showFinal};
})(window);
