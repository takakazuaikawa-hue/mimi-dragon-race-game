// ミミの紀行。島の地図 → 読者と撮った一瞬 → 島のみんなと組み直す練習。
(function(root){
  'use strict';
  const J=root.ShinganJournal,C=root.ShinganCinema,P=root.ShinganPress,M=root.ShinganPairs;
  const byId=id=>SHINGAN_ROSTER.find(d=>d.id===id);
  // 写真・招待状・中断した追跡から帰るときは、その子を開く。取材の進行や友情には触らない。
  const scoutPage=new WeakMap();
  function focusScout(p,id){
    if(p&&byId(id))scoutPage.set(p,id);
  }
  const spotNames={flag:'旗の坂',pier:'桟橋',stall:'朝市'};
  const glimpses={
    fugaku:['フガクの背を追って登ったら、坂の向こうにも赤い旗。','追いつけないはずです。坂でも、平らなところとおんなじ顔！'],
    goka:['先に走り出したミミのすぐ横で、ぼっと火の粉が弾けた。','わっ、速いっ！　もう一回、わたしが先に走ってみますね。'],
    raiou:['空でぱちぱちと雷が鳴る。ミミの前へ出た途端、大きな一発。','先頭に立つと、もっと速くなるんですねっ。'],
    souten:['ミミを追い越すと、ソウテンはあくびをひとつ。','追いかけっこの方が好きですか？　じゃあ、今度はわたしが逃げますっ！'],
    yomi:['行きの坂では、あんなに眠そうだった。帰りの坂では影も踏めなかった。','……あれっ？　ヨミさん、もう下にいるんですかっ？'],
    phenix:['一緒に跳び出したはずの翼が、ずっと後ろで燃え上がった。','あっ……あっ！　最後のひと飛び、もう一度見せてくださいっ！'],
    glaze:['グレイズのそばで、はしゃいでいた子竜たちの羽音がゆっくり揃う。','暑くて怒ってる子も、しょんぼりしてる子も。ここだと落ち着くんですね。'],
    poro:['ミミがひと足先に駆けだすと、泣きながら、その袖に食らいついた。','ポロっ、袖はだめですっ！　……ふふ。すぐ前にいると、どこまでもついてくるんです。']
  };
  // 原寸はこのタブだけ。選んだ原稿には、小さな刷り見本も残す。
  function filmKey(i){return (root.chapter5Preview?'mimi:preview:':'mimi:')+'journal:'+i;}
  const prints=new Map();
  function keepFrame(i,key,photo){
    if(!photo)return;
    try{
      const img=photo.toDataURL('image/webp',.90);
      const frame={key,img,exposed:true};
      prints.set(i,{...frame,proof:coverProof(photo)});
      sessionStorage.setItem(filmKey(i),JSON.stringify(frame));
    }catch(_){ /* 画像を保存できない場合も撮影記録が残る。 */ }
  }
  // 端末の保存枠には小さな刷り見本が一枚。タブが開いていれば、原寸で表紙に刷る。
  function keepOriginal(proof,frame){
    if(validProof(proof))keepFrame('race',proof,frame);
  }
  function printOf(i,key){
    if(!key)return null;
    try{
      const frame=prints.get(i)||JSON.parse(sessionStorage.getItem(filmKey(i)));
      if(frame?.exposed&&frame.key===key&&/^data:image\/(webp|png);base64,/.test(frame.img))return frame.img;
    }catch(_){}
    const old=typeof state!=='undefined'&&state.player?.journalPrints?.[i];
    return old?.key===key&&validProof(old.img)?old.img:null;
  }
  // 掲載確定時の原稿だけを残す。町３か所×３区間。二台目の分も同じ時刻のときだけ。
  // 発走や精算に使う開催帳簿には写真を混ぜない。古いタブの同じ位置の写真は転用しない。
  function printCache(p,s){
    if(!s?.journal||!s.atlas||root.chapter5Preview)return;
    const kept={};
    for(const site of Object.keys(spotNames)){
      const clips=site===s.town?s.clips:s.albums?.[site]?.clips;
      if(!Array.isArray(clips))continue;
      clips.slice(0,3).forEach((c,j)=>{
        const round=c?.round??j;
        if(![0,1,2].includes(round)||typeof c?.stamp!=='string'||!/^[0-9a-z]{1,7}$/.test(c.stamp))return;
        for(const end of c.side&&J.partner(c.source)?['','-side']:['']){
          const slot=site+round+end,frame=prints.get(slot),old=p.journalPrints?.[slot];
          const img=frame?.key===c.stamp?frame.proof:old?.key===c.stamp?old.img:null;
          if(validProof(img))kept[slot]={key:c.stamp,img};
        }
      });
    }
    if(Object.keys(kept).length)return kept;
  }
  function photoRequest(ui,s,id,box,save,n,stay=false){
    const offer=root.ShinganAtlas.follow(s,id);
    if(!offer)return;
    const {site,mate,next,patch,replace}=offer;
    const {el,art,button}=ui;
    const b=button(box,'',()=>save(next,{...patch,chase:id}),'sj-followup sj-portrait-request');
    b.dataset.student=id;
    const words=el('span'),at=spotNames[site];
    const lead=next==='desk'?at+'から手紙が届いてるよ':stay?n(id)+'と続ける　／　'+at+'で撮影':at+'で'+n(id)+'を追う';
    const note=replace?n(replace)+'の写真を撮り直す':(stay&&site!==s.town?spotNames[s.town]+'号は保存。':'')+'町の人が'+n(mate.id)+'を鍛えてくれる';
    if(!stay&&s.star===id&&next!=='desk')words.append(el('small','sj-picked','竜舎で選んだ一頭'));
    words.append(el('b','',lead),el('small','',note));
    b.append(art(id),art(mate.id),words,el('i','','›'));
  }
  function cameraStamp(el,person){
    const stamp=el('i','id-stamp');
    if(person.rondo){
      stamp.style.backgroundImage='url("'+SNS_RONDO_ART+'")';
      _igSketch(stamp,{kind:'rondo',id:person.rondo});
    }else{
      const place=root.IslandMail.sites[person.volunteer].spot;
      stamp.style.background='center / cover url("'+KONRON_SPOTS[place].photo+'")';
    }
    return stamp;
  }
  function render(ui,h){
    const {app,p,r,button,art,el,finish,seed}=ui;
    const {save,go,back,say,note,n,memory,places,people,briefs,towns,tendencies,detail,contacts,hero}=h;
    const s=r.story,step=s.reportStep,known=id=>memory.scouted.includes(id),site=s.town;
    const A=root.ShinganAtlas,gifts=s.atlas?A.gifts(s,memory):null;
    const put=(...kids)=>app.append(...kids),image=(path,cls)=>{const img=el('img',cls);img.src='images/'+path+'.webp';img.alt='';return img;};
    const head=(line,title)=>{
      const b=el('header','sj-head');b.append(el('small','',line),el('h2','',title));put(b);
    };
    const ping=key=>root.Sfx?.play(key);
    if(step==='coast'){
      const focus=scoutPage.get(p)||s.visit,guest=byId(focus);
      const ready=SHINGAN_ROSTER.filter(d=>known(d.id));
      const complete=ready.length===8;
      const canScout=typeof poroScoutUnlocked==='function'&&poroScoutUnlocked();
      const first=complete?'八頭、そろいましたっ！':!canScout?'まず、相棒のところへ':'地図の竜に会いに行こう';
      head('ドラゴンスカウト　／　仲間 '+ready.length+' 頭・全８頭',first);
      if(complete)go('ポロとみんなが待つ竜舎へ','welcome');
      const chart=el('div','sj-map');
      const island=el('img','sj-map-bg');
      island.src='images/konron/island_map_small.webp';island.alt='';
      chart.append(island);put(chart);
      const sites=root.IslandMail?.sites||{};
      const svg=k=>document.createElementNS('http://www.w3.org/2000/svg',k);
      const guides=svg('svg');guides.setAttribute('aria-hidden','true');chart.append(guides);
      const pins={goka:[53,81],souten:[13,48],raiou:[28,18],phenix:[78,18],
        fugaku:[85,49],glaze:[22,81],yomi:[84,81],poro:[47,48]};
      const album=root.ScoutField?.album(p)||{};
      const peek=el('section','sj-peek');put(peek);
      function backToBook(id){
        if(state.player!==p)return;
        renderShinganRace();
        root.ScoutField.open(p,id,backToBook);
      }
      function select(id,announce){
        focusScout(p,id);
        h.keepDraft(()=>({visit:id}));
        const d=byId(id),here=known(id),absent=id==='poro'&&!here;
        const possible=here||absent||!!stalkReportTarget(id);
        for(const b of chart.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.id===id));
        for(const g of guides.children)g.classList.toggle('sj-here',g.dataset.pin===id);
        peek.replaceChildren();
        const ctr=el('div','sj-caption');
        ctr.append(el('b','',absent?'小さな竜':n(id)),el('small','',here?'仲間　／　'+tendencies[id]:absent?(poroAppraisalWaiting()?'鑑定所':'レース場の裏手'):(root.IslandMail?.sites[id]?.name||d.locName)+'へ'));
        peek.append(ctr);
        if(!absent&&sites[id]&&canScout){
          const spot=sites[id],scene=el('div','sj-field-strip');
          const scenery=el('img','');
          scenery.alt=spot.name;
          scenery.src=id==='poro'?KONRON_SPOTS[spot.spot].photo:'images/story/late/field_'+spot.spot+'.webp';
          scene.append(scenery,art(id));
          if(here){
            scene.append(el('b','',spot.name));
            if(typeof showDragonDetail==='function'&&root.DragonPicnic?.eligible(id)){
              const book=button(scene,'',()=>showDragonDetail(id,{onClose:refresh}),'sj-meet');
              const chip=el('span','');book.append(chip);
              function refresh(){
                const care=p.collection?.[id]?.care;
                const fed=care?.d===_stDay()&&care.f;
                chip.textContent=fed?'図鑑　›':'図鑑・ごはん　›';
                book.setAttribute('aria-label',n(id)+'の図鑑を開く'+(fed?'':'、なでる・ごはん'));
              }
              refresh();
            }
          }
          if(album[id])scene.append(el('i','',album[id].grade===3?'★ 撮影済み':'✓ 撮影済み'));
          peek.prepend(scene);
        }
        if(here){
          const last=s.visited===id&&s.arrived;
          peek.append(el('p','',last?glimpses[id][0]:glimpses[id][1]),root.ShinganStands.visitor(ui,id,true,!!album[id]));
          root.ScoutField?.link(peek,p,id,backToBook);
          root.IslandMailUI?.offer?.(peek,id);
          if(!complete){
            // 先導の技を比べて、次に会いたい相手を自分で選べる。
            const paths=el('div','sj-paths');
            const moves=root.ScoutTrail?.routes;
            for(const d of SHINGAN_ROSTER){
              if(known(d.id)||!(d.id==='poro'||stalkReportTarget(d.id)))continue;
              const b=button(paths,'',()=>select(d.id,true),'sj-path');
              b.dataset.id=d.id;
              b.append(art(d.id),el('b','',d.id==='poro'?'小さな竜':n(d.id)),
                el('small','',moves?.[d.id]?.[0]||d.locName));
            }
            if(paths.children.length)peek.append(el('strong','field-bonus',n(id)+'が道案内できるよ。次は誰に会う？'),paths);
          }
        }else if(absent){
          const visit = poroNextVisit();
          if (visit) {
            peek.append(el("p","",visit.lead));
            button(peek,visit.label,visit.go,"sf-primary"+(visit.kind==="scene"?" sj-appraise":""));
          } else {
            button(peek,"ポロのところへ",()=>renderCollection(),"sf-primary");
          }
        }else if(!possible){
          peek.append(el('p','',canScout?d.locName+'はまだ探索できない。':'相棒がいれば、'+n(id)+'のところまで案内してくれる。'));
          if (!canScout) {
            const visit = poroNextVisit();
            if (visit) {
              peek.append(el("small","field-bonus",visit.lead));
              button(peek,visit.label,visit.go,"sf-primary");
            }
          }
        }else{
          const observation=STALK_FIELD[id]?.note||tendencies[id];
          peek.append(root.ShinganStands.visitor(ui,id,false,!!album[id]),el('p','',observation));
          const route=root.ScoutTrail?.routes[id];
          if(route)peek.append(el('small','field-bonus','仲間の技「'+route[0]+'」　'+route[1]));
          button(peek,n(id)+'に会いに行く',()=>stalkReportDepart(id,async()=>{
            if(state.player!==p)return;
            // 友情そのものはスカウトの成立処理だけが保存する。
            if(!shinganScouted(id))return renderShinganRace();
            state.ui.screen='shingan';
            await save('coast',{visit:id,visited:id,arrived:true});
          },true),'sf-primary sj-leave');
        }
        if(possible&&!absent&&!here)root.IslandMailUI?.offer?.(peek,id);
        if(announce){
          ping('click');
          const rect=peek.getBoundingClientRect();
          if(rect.top<12||rect.bottom>innerHeight-12)peek.scrollIntoView({block:'nearest'});
        }
      }
      for(const id of ['goka','souten','raiou','phenix','fugaku','glaze','yomi','poro']){
        const d=byId(id),missing=id==='poro'&&!known(id);
        const b=button(chart,'',()=>select(id,true),'sj-pin sj-'+id+(known(id)?' sj-friend':''));
        b.dataset.id=id;
        const [x,y]=pins[id];
        b.style.setProperty('--x',x+'%');b.style.setProperty('--y',y+'%');
        const pos=sites[id]&&typeof kmSpotPos==='function'&&kmSpotPos(sites[id].spot);
        if(pos&&!missing){
          const g=svg('g'),line=svg('line'),dot=svg('circle');
          g.dataset.pin=id;
          line.setAttribute('x1',x+'%');line.setAttribute('y1',y+'%');
          line.setAttribute('x2',pos.x+'%');line.setAttribute('y2',pos.y+'%');
          dot.setAttribute('cx',pos.x+'%');dot.setAttribute('cy',pos.y+'%');dot.setAttribute('r','3');
          g.append(line,dot);guides.append(g);
        }
        b.append(missing?el('strong','','？'):art(id),el('span','',missing?'小さな竜':n(id)));
        if(known(id))b.append(el('i','','✓'));
        b.setAttribute('aria-label',(missing?'小さな竜':n(id))+'　'+(known(id)?'仲間':missing?'相棒を探す':sites[id]?.name||d.locName));
      }
      select(guest?focus:!canScout?'poro':['fugaku','glaze','raiou','goka','souten','phenix','yomi','poro'].find(id=>!known(id))||'poro',false);
      if(!complete&&canScout)note('取材の旅費は編集部もち。');
      return;
    }
    if(step==='works'){
      if(!shinganAllScouted()){go('取材の地図を開く','coast');return;}
      return root.ShintoWorksUI.open(ui,h);
    }
    if(step==='welcome'){
      if(!shinganAllScouted()){go('取材の地図を開く','coast');return;}
      const album=root.ShinganAlbum,ids=album.ids;
      const main=el('div','sj-welcome'),line=el('div','sj-friends'),photo=el('div','sj-focus'),voice=el('p');
      const taken=root.ScoutField?.album(p)||{};
      let star=ids.includes(s.star)?s.star:null;
      function portrait(id){
        if(taken[id])return album.lookout(id);
        const frame=el('div','sp-view pd-garden'),im=el('img','');
        im.src='images/dragons/'+id+'.png';im.alt=n(id)+'　竜舎の庭';
        frame.append(im);return frame;
      }
      let show=star||'poro',greeting=!s.welcome&&!star;
      const draft=()=>({star,welcome:true,pin:'arena'});
      // ここで八頭に会っている。地図へ戻って会場を選んだ人を、もう一度竜舎へ戻さない。
      h.keepDraft(draft);
      const mark=button(main,'',async()=>{
        if(mark.disabled)return;
        const old=star;
        star=star===show?null:show;
        mark.disabled=true;
        display(show);
        try{
          // カメラの印は、別のページへ行く前に端末を閉じても残る。工事や開催はまだ始めない。
          if(s.atlas)await ui.putAway(draft());
          ping('unfold');
        }catch(e){
          star=old;
          if(mark.isConnected)display(show);
          throw e;
        }finally{mark.disabled=false;}
      },'sj-first-frame');
      const desc=el('div','sj-byline'),who=el('b'),skill=el('small');
      desc.append(who,skill);
      main.prepend(photo,desc,line,voice);
      function display(id){
        show=id;
        photo.replaceChildren(portrait(id));
        const field=taken[id];
        if(field){
          const label=field.guide?n(field.guide)+'と取材':field.steps?'取材写真　'+field.steps+'歩目':'八枚目の撮影係';
          photo.append(el('small','pd-guide',label));
        }
        who.textContent=n(id);skill.textContent=tendencies[id];
        const old=root.ShinganBaton?.pageFor(memory,id);
        if(old){
          const ticket=el('small','sj-earlier-ticket',(old.race.hit?'当てた日':'外した日')+'　'+old.early+'番手 → '+old.mid+'番手 → '+old.rank+'着');
          ticket.title=old.race.raceName;
          photo.append(ticket);
        }
        if(greeting){
          voice.textContent='マクラ「七頭とも最高クラス！？　で、八頭目は……ポ、ポロぉっ！？」';
          photo.classList.add('sj-eight');
          greeting=false;
        }else{
          photo.classList.remove('sj-eight');
          voice.textContent=id==='poro'&&field?'みんな、こっち向いて……ポロっ！　おなかじゃなくて、お顔っ！':glimpses[id][1];
        }
        for(const b of line.children){
          b.setAttribute('aria-pressed',String(b.dataset.id===id));
          b.classList.toggle('sj-close-up',b.dataset.id===star);
        }
        mark.setAttribute('aria-pressed',String(star===id));
        mark.textContent=star===id?'✓ 決戦のカメラは'+n(id)+'から　解除':'決戦で、最初に'+n(id)+'を追う';
      }
      for(const id of ids){
        const b=button(line,'',()=>{display(id);ping('tick');},'sj-friendship');
        b.dataset.id=id;
        b.append(portrait(id),el('span','',n(id)));
      }
      put(main);display(show);
      root.StableParadeUI?.offer(app,p);
      if(s.atlas&&s.paperStage&&s.paperStage!=='town')button(app,'公開練習の続きへ',()=>save(s.paperStage,draft()),'sf-primary');
      if(s.atlas){
        const made=root.ShintoWorks.count(root.ShintoWorks.read(s));
        const desk=el('section','kw-desk'),plan=root.ShintoWorks.read(s);
        const lines=plan.built;
        const enter=button(desk,'',()=>save('works',draft()),'kw-enter');
        enter.append(el('small','','聖龍レース　／　'+(made===3?'全線開通':'島のみんなと会場づくり')),
          el('b','',made===3?'完成したコースを見る':made?'レース場づくりの続きへ　'+made+' / 3':'八頭のためにレース場をつくる'));
        const row=el('span','kw-phases');
        for(const [j,d] of root.ShintoWorks.sections.entries()){
          const pane=button(row,(lines[j]?'✓ ':'')+d.name,()=>save('works',{
            ...draft(),works:{...plan,selected:j}
          }),'kw-phase');
          pane.setAttribute('aria-label',d.name+(lines[j]?'　開通した道を見る':'　この区間をつくる'));
          pane.style.backgroundImage='linear-gradient(0deg,#081522ed,transparent),url(images/story/late/course_'+d.id+'_view.webp)';
        }
        desk.append(row,el('small','',made===3?'あの日引いた線を、ポロと飛んでみよう。':'ここで引いた道を、八頭が本番で駆けます。'));
        main.after(desk);
      }
      if(!s.atlas||s.paperStage||root.ShintoWorks.approved(s))button(app,'島のみんなに公開練習を知らせる',()=>save('town',draft()),'sf-primary');
      button(app,'八頭の取材地図に戻る',()=>save('coast',{...draft(),pin:'stable'}),'sf-back');return;
    }
    if(step==='loom'){
      const owned=_epRobeOwned();
      const b=el('div','sj-robe');
      b.append(image(owned?'homebg/stable_night':'story/late/last_stitch','sj-wall'));
      if(owned)b.append(image('story/late/dragonrobe','sj-gift'));
      b.append(el('b','',owned?'竜帝の戴冠衣':'竜舎の前で、赤い旗が揺れていた。'));put(b);
      if(!owned){
        say('mob_fan','あ、来た！　ばあちゃん、ミミちゃんだよ！');
        button(app,'旗の持ち主のところへ',()=>{
          if(_epRobeOwned())return renderShinganRace();
          if(!maybeGrantDragonRobe(()=>renderShinganRace()))throw Error('仲間と竜舎でもう一度会いましょう。');
        },'sf-primary');
      }else{
        say('mob_fan','坂の上から俺の旗が見えたら、手、振ってくれよな。');
        say('mimi','はいっ！　坂のてっぺんで、くるっと回ります。おばあちゃんにも見えるかなあ。','happy');
        go('戴冠衣をまとって、号外を書く','vow',{topic:null,byline:null});
      }
      return;
    }
    if(step==='dispatch'){
      const trial=P.rehearsal(site);
      // 撮り直すときも掲載を決めるまで元の一枚を残す。他の写真は撮影順も含めて残す。
      const redo=s.clips?.find(c=>c.stamp&&c.stamp===s.redo);
      const clips=(s.clips||[]).filter(c=>c!==redo),i=clips.length;
      const free=s.atlas?A.free({clips}):[i];
      const round=free.includes(s.boardRound)?s.boardRound:free[0];
      if(round==null||!trial.rounds[round]){go('取材した写真を開く','contact');return;}
      const cam=trial.rounds[round],where=cam.crowd;
      const promise=s.atlas&&root.ShinganRelay?.promiseFor?.(s);
      if(s.atlas){
        const route=el('div','sa-stops');put(route);
        for(const [j,section] of trial.rounds.entries()){
          const c=clips.find((x,k)=>A.round(x,k)===j);
          const b=button(route,'',()=>{
            if(c)return playPage(site,j,c,n);
            if(j!==round&&!redo)return save('dispatch',{boardRound:j,aim:null,live:false});
          },'sa-stage');
          b.disabled=!!(redo&&!c&&j!==round);
          b.dataset.round=String(j);
          b.setAttribute('aria-pressed',String(j===round));
          b.append(el('small','',spotNames[section.crowd]),el('b','',c?'▶ '+n(c.id):section.segment));
          if(!c&&promise?.site===section.crowd){
            b.classList.add('sj-signal-here');b.title=promise.by+'が合図をくれる';
          }
        }
      }
      const local=s.atlas?Object.values(root.ShinganStands.workers(p)).filter(d=>d.where===where):[];
      const records=[...J.clippings(p,memory)[where],...contacts(p,memory)[where],...local].filter(d=>s.atlas||!J.partner(d)),visitors=J.pages({...s,clips});
      const viewers=visitors.reduce((n,c)=>n+c.orders,0);
      const angle=P.field(trial,cam.from).filter(d=>d.pos>1&&!clips.some(c=>c.id===d.id));
      const wish=J.guest(site),done=J.offer({...s,clips},visitors);
      const picked=angle.find(d=>d.id===s.aim)||(s.atlas&&!done&&angle.find(d=>d.id===wish))||
        angle.find(d=>d.id===[null,'goka','fugaku','yomi','phenix'][cam.to])||angle[0];
      // 同じ子を追った本当の記録を優先。別の子の券を勝手に選ばない。
      const firstRecord=id=>records.find(x=>x.note&&memory.notes.some(a=>a.id===x.note&&a.selections.some(d=>d.dragonId===id)))||
        records.find(x=>x.journey)||records.find(x=>!x.note&&!x.title.startsWith('手帖　'))||null;
      const letter=s.attachment==='-'?null:records.find(x=>x.title===s.attachment)||firstRecord(picked.id);
      let refreshLetter=null,chosen=!!s.attachment;
      let who=picked.id,live=!!s.live,attached=letter,lens;
      let other=s.otherLens||redo?.side||null;
      const second=el('div','sj-pair-camera');
      const pairs=s.atlas?records.filter(J.partner):[];
      const pool=P.field(trial,cam.from).filter(d=>d.pos>1);
      function pairChoice(){
        second.replaceChildren();
        if(!pairs.length)return;
        const person=J.partner(attached)?attached:local[0]||pairs[0];
        const invite=button(second,'',()=>{
          chosen=true;
          refreshLetter(attached===person?(records.find(d=>!J.partner(d))||null):person);
          ping('tick');
        },'sj-invite');
        const stamp=cameraStamp(el,person);
        invite.append(stamp,el('span','',person.by+(attached===person?'のカメラ　✓':'と二人で撮る ›')));
        invite.setAttribute('aria-pressed',String(attached===person));
        if(attached!==person)return;
        const partners=pool.filter(d=>d.id!==who);
        if(!partners.some(d=>d.id===other))other=partners[0].id;
        const ask=el('small','',s.atlas&&!done&&other===wish?'依頼の'+n(other)+'は'+person.by+'に任せて、ミミは'+n(who)+'を撮ろう。':person.by+'は、'+n(other)+'を追います。');
        ask.role='status';
        const line=el('div','sj-pair-row');
        for(const p of partners){
          const b=button(line,'',()=>{other=p.id;pairChoice();ping('tick');},'');
          b.dataset.other=p.id;
          const asked=!done&&p.id===wish;
          b.append(art(p.id),el('small','',n(p.id)));
          if(asked)b.append(el('i','','依頼'));
          b.setAttribute('aria-pressed',String(other===p.id));
        }
        second.append(ask,line);
      }
      const broadcast=clips.some(c=>c.live);
      if(broadcast||gifts&&!gifts.mic)live=false;
      const pane=el('div','sj-lead');
      pane.append(image(places[where],'sj-wall'));
      const spot=art(who);spot.className='sj-star';
      const info=el('div'),label=el('b'),caption=el('span');
      info.append(el('small','',spotNames[site]+'号 '+(i+1)+'枚目　／　'+spotNames[where]+'から'+cam.place+'へ'),label,caption);
      pane.append(spot,info);put(pane);
      const prompt=el('p','sj-prompt');prompt.role='status';put(prompt);
      const group=el('div','sj-choose');put(group);
      let shutter;
      function cameraLabel(){
        if(shutter)shutter.textContent=(live?'● 生中継　':'')+n(who)+'にカメラを向ける';
      }
      function track(id){
        who=id;
        lens=J.lens(site,round,id);
        const asking=s.atlas&&!done&&id===wish;
        prompt.textContent=(asking?'依頼　':'')+(lens.target().solo?
          n(id)+'が'+cam.place+'を通ったらタップ！':
          n(id)+'ともう一頭の鼻先が並んだらタップ！');
        if(!chosen&&refreshLetter)refreshLetter(firstRecord(id));
        else if(refreshLetter)pairChoice();
        cameraLabel();
        spot.src=art(id).src;
        spot.alt=n(id);
        label.textContent=n(id)+'　'+angle.find(d=>d.id===id).pos+'番手から';
        const help=s.atlas&&J.invitation(site,id);
        caption.textContent=asking?{flag:'坂の旗に、ゴウカの一枚を',pier:'船のみんなに、ヨミの写真を',stall:'朝市の店先に、ポロの写真を'}[site]:
          help?'町の人が'+n(help.id)+'の練習相手に':tendencies[id];
        for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
      }
      for(const d of angle){
        const b=button(group,'',()=>{track(d.id);ping('click');},'sj-cast');
        b.dataset.id=d.id;
        b.append(art(d.id),el('span','',n(d.id)));
        if(s.atlas&&!done&&d.id===wish){
          b.append(el('small','sj-wish','読者の依頼'));
          b.setAttribute('aria-label',n(wish)+'　読者の依頼');
        }
      }
      const lettering=()=>({aim:who,live,boardRound:round,attachment:attached?.title||(chosen?'-':null),otherLens:J.partner(attached)?other:null});
      h.keepDraft(lettering);
      track(who);
      const options=el('section','sj-options');
      if(gifts&&!gifts.mic&&!broadcast){
        const mic=button(options,'',()=>{
          const next=s.shots?.length===3?'cut':'rush';
          return save(next,{pin:'cast',...lettering(),tape:s.tape||root.ShinganRelay.raceTape()});
        },'sf-back sa-media');
        mic.append(el('b','','マクラと生中継の準備'),el('small','','映像を届けてマイクを借りる　›'));
      }else if(!broadcast){
        const onAir=button(options,'',()=>{live=!live;status();},'sj-live');
        const status=()=>{
          onAir.setAttribute('aria-pressed',String(live));
          onAir.textContent=(live?'● 生中継する':'○ 生中継する')+'　予約３倍・一度';
          cameraLabel();
        };status();
      }else options.append(el('small','','生中継済み　・　'+spotNames[site]+'号の予約 '+viewers+'部'));
      const together=el('small');options.append(together);
      const caller=s.boardHelper===where&&root.ShinganRelay?.who?.[where];
      if(promise?.site===where){
        const link=button(options,'',async()=>{
          if(link.disabled)return;
          link.disabled=true;
          try{await promise.play()}finally{link.disabled=false}
        },'sj-film-friend');
        const face=el('img');face.src='images/cast/stand/'+people[where]+'.webp';face.alt='';
        const words=el('span');
        const call={flag:'シャッターは、俺が旗を振ったときだよ！',pier:'撮りどきに、甲板から手を振るよ！',stall:'撮りどきは屋根の上から教えるよ！'};
        words.append(el('b','',call[where]),el('small','',promise.by+'と見た '+promise.pick+' × '+promise.rival+'　▶'));
        link.append(face,words);
      }
      const notice=d=>{
        const people=[promise?.site===where?'赤い印':caller||(d?'読者':''),gifts?.lens?'セレスティア':''].filter(Boolean);
        together.textContent=promise?.site===where?(gifts?.lens?'赤い印とセレスティアの合図':'赤い印が撮りどき'):people.length?people.join('と')+'の合図つき':'';
      };
      if(records.length){
        const pick=el('select');pick.setAttribute('aria-label','一緒に届ける記録');
        const solo=el('option','','この一枚だけで届ける');solo.value='-1';
        for(const [index,c] of records.entries()){
          const o=el('option','','＋ '+c.title);o.value=String(index);pick.append(o);
        }
        pick.append(solo);
        const fold=el('details','sj-envelope'),front=el('summary'),words=el('p','sj-snippet');
        const stamp=el('span','sj-inset');
        refreshLetter=d=>{
          attached=d||null;pick.value=String(records.indexOf(d));
          notice(d);
          words.textContent=J.partner(d)?d.text:(d?.quote||d?.text||'');
          front.textContent=d?'一緒に届ける　'+d.title:'一緒に届ける記録を選ぶ';
          const m=root.JourneyMemories?.illustration(p,d);
          if(m?.src){
            const image=el('img');
            image.src=m.src;image.alt='';stamp.replaceChildren(image);
            stamp.dataset.angle=m.dragon?'dragon':m.angle||'wide';
            stamp.classList.remove('sm-marked');
            root.SumikaMap?.annotate(stamp,m);
            front.prepend(stamp);
          }
          pairChoice();
        };
        pick.onchange=()=>{chosen=true;refreshLetter(records[Number(pick.value)]);};
        refreshLetter(letter);fold.append(front,pick,words);
        if(pairs.length)options.append(second);
        options.append(fold);
      }
      notice(letter);
      if(A?.motor(s))options.append(el('small','sj-drive','夜市の連写器　／　三枚から選べる'));
      shutter=button(app,'カメラを構える',async()=>{
        const side=J.partner(attached)?other:null;
        const result=await shoot(lens,n,el,button,live,!!attached||s.boardHelper===where,gifts?.lens,side,attached?.by,!!A?.motor(s),s.atlas&&!done&&(who===wish||side===wish),caller);
        if(!result||!app.isConnected||state.ui.screen!=='shingan')return;
        const stamp=seed().nonce.toString(36);
        keepFrame(s.atlas?site+round:i,stamp,result.photo);
        if(side)keepFrame(site+round+'-side',stamp,result.pair);
        const roll=[...clips,{id:who,shutter:result.x,stamp,live,source:attached,...(side?{side}:{}),...(s.atlas?{round,signalFrom:s.boardHelper===where?where:null}:{})}];
        const delivered=s.atlas?J.delivery(redo?{...s,delivered:J.delivery(s)}:s,roll):null;
        return save('contact',{aim:null,attachment:null,otherLens:null,boardRound:null,live:false,redo:null,
          ...(s.atlas?{club:null,team:null,lessons:null,ticket:null,focus:null,camp:null,delivered}:{}),clips:roll,callout:where,source:attached});
      },'sf-primary sj-record');
      cameraLabel();
      put(options);
      if(redo)back('元の写真を残す','contact',{redo:null,aim:null,live:false,attachment:null,otherLens:null,boardRound:null});
      else if(i)back('前の写真に戻る','contact');
      else button(app,'ほかの催しを見る',()=>save('town',lettering()),'sf-back');
      return;
    }
    if(step==='contact'){
      const shots=J.pages(s),d=shots.at(-1),i=shots.length;
      const id=d.id,at=d.crowd,who=briefs[at].who,shot=d.shot;
      const shotTitle=shot.solo?(shot.caught?'待ってたよ、'+n(id)+'！':'ひとりで渡る空。'):shot.sharp?'二頭の鼻先が、ぴたり。':shot.close?'並んだ翼':'レンズを独り占め';
      const paper=el('article','sj-page');
      const line=el('header');
      line.append(el('b','','ミミの紀行　'+spotNames[site]+'号'),el('small','',spotNames[at]+'　／　'+i+'枚目'));paper.append(line);
      const view=el('div','sj-print');
      view.append(image(places[at],'sj-wall'));
      const frame=printOf(s.atlas?site+(d.round??i-1):i-1,d.stamp);
      const paired=J.partner(d.source)&&d.side;
      if(paired){
        const round=d.round??i-1,sidePrint=printOf(site+round+'-side',d.stamp);
        const lens=J.lens(site,round,d.id),order=lens.movie.timeline.standingsAt(lens.at(d.shutter));
        view.replaceChildren();view.className='sj-spread';
        for(const [key,by,src,fn] of [[id,'ミミ',frame,playPage],[d.side,d.source.by,sidePrint,otherPage]]){
          const b=button(view,'',()=>fn(site,round,d,n),'sj-print-play');
          const img=src?el('img','sj-exposure'):art(key);
          if(src)img.src=src;
          img.alt=n(key)+'の取材写真';
          b.append(el('small','','撮影　'+by),img,el('span','','▶ '+n(key)+' '+(order.indexOf(key)+1)+'番手'));
        }
      }else if(frame){
        view.classList.add('sj-exact');
        const margin=el('div','sj-column');
        margin.append(el('b','',n(id)),el('span','',d.segment+'の空'),el('small','',d.before===d.after?(shot.close&&shot.rival?n(shot.rival)+'と並走':d.after+'番手をキープ'):d.before+'番手から'+d.after+'番手へ'));
        view.append(margin);
        const pic=el('img','sj-taken');pic.src=frame;pic.alt=n(id)+'の取材写真';view.append(pic);
      }else if(shot.close&&shot.rival){
        const rival=art(shot.rival,n(shot.rival));rival.className='sj-second';view.append(rival);
      }
      if(!frame&&!paired){const subject=art(id,n(id));subject.className='sj-first';view.append(subject);}
      if(!frame&&!paired)view.append(el('b','',n(id)+'　'+d.before+'番手 → '+d.after+'番手'));
      paper.append(view,el('h2','',shotTitle));
      const quote=shot.close&&shot.rival?n(shot.rival)+'の隣に、'+n(id)+'。':n(id)+'を追って、'+d.place+'まで。';
      const report=shot.solo?(id==='poro'?'ポロ、前の子がもう見えないのに。一度も、こっちを振り向きませんでした。':n(id)+'が、ひとりで風を切る音。みんなにも聞かせたいです。'):
        quote+(d.gain>0?'ここだけで'+d.gain+'頭抜きですっ！':d.gain<0?'追い抜かれても、ちっとも翼をたたみません。':shot.close?'順位表だけじゃ、こんなに近いってわかりませんよね！':'あの羽ばたき、ずっと同じ速さなんです。');
      paper.append(el('p','',report));
      const detailLine=[d.read?(shot.solo?'通過を見届けた':'追い抜きを読んだ'):d.side?'二方向から撮影':'一頭を追った'];
      if(shot.exact||(!d.read&&shot.caught))detailLine.push(shot.exact?'決定的瞬間':'接戦');
      if(d.live)detailLine.push('生中継 ×３');
      if(d.friends)detailLine.push('読者の応援 ＋１');
      paper.append(el('small','sj-credit',detailLine.join('　')));
      const total=shots.reduce((a,c)=>a+c.orders,0);
      paper.append(el('strong','',spotNames[site]+'号の予約 ＋'+d.orders+'部　／　計 '+total+'部'));put(paper);
      const helper=s.atlas&&J.invitation(site,id);
      const delivered=s.atlas&&J.fulfills(site,d);
      if(helper&&!delivered&&s.chase!==id){
        const pair=el('div','sj-switch sj-helper');
        pair.append(art(id),art(helper.id),el('b','',n(id)+'の写真で、'+n(helper.id)+'も特訓に参加できるよ'));
        put(pair);
      }
      if(delivered){
        const thanks={
          flag:'「ミミちゃん、こっち！　ゴウカの旗、坂の上まで続いてるぞ！」',
          pier:'「ヨミの写真を貼ったら、船の中が空っぽ。みんな、甲板だよ！」',
          stall:'「ポロの写真、低いところに貼り替えたよ。ほら、もう背伸びしなくていい」'
        };
        const arrival=el('figure','sj-landed');
        arrival.dataset.site=site;
        const frame=el('div'),photo=image('story/late/letters_land','');
        photo.alt={flag:'ゴウカの赤い旗を掲げる人たち',pier:'甲板に集まって手を振る連絡船の乗客',stall:'ポロの写真を子どもたちに見せる朝市の店主'}[site];
        frame.append(photo);
        arrival.append(frame,el('figcaption','',thanks[site]));put(arrival);
        const gift=el('div','sj-duet');
        const partnered=paired&&d.side===J.guest(site)&&d.id!==J.guest(site)&&d.shot.rival!==J.guest(site);
        const success=el('b','',(partnered?d.source.by+'の一枚で':'')+'依頼達成！　'+n(J.guest(site))+'とグレイズで練習できる');
        gift.append(art(J.guest(site)),art('glaze'),success);
        if(helper)gift.append(el('small','','ほかに、町に'+n(helper.id)+'の練習を頼む手もあるよ。'));
        put(gift);
      }
      if(J.partner(d.source)&&d.side){
        h.speak(d.source.by,readerVoice(d));
        const slip=app.querySelector('.sj-subtitle:last-child');
        if(slip){
          const stamp=cameraStamp(el,d.source);
          slip.prepend(stamp);
        }
      }else if(!delivered)say(people[at],readerVoice(d));
      const returning=s.chase===id&&helper;
      if(returning)go(n(id)+'の写真を届けて、町と練習','desk');
      if(i<3){
        const next=s.atlas?A.free(s)[0]:i;
        const onward=s.atlas&&(returning||delivered);
        if(delivered&&!returning)go('この原稿で読者に会う　／　練習へ','desk');
        (onward?back:go)('次は'+spotNames[P.rehearsal(site).rounds[next].crowd]+'へ'+(s.atlas?'　／　'+spotNames[site]+'号に一枚追加':''),'dispatch');
        if(s.atlas&&!onward)back('この原稿で読者に会う　／　練習へ','desk');
      }else if(!returning)go('三枚をつないで、読者に会う　／　練習へ','desk');
      const links=el('div','sj-links');put(links);
      button(links,'この瞬間を再生',()=>playPage(site,d.round??i-1,d,n),'sf-back');
      const retry=(c,index)=>save('dispatch',{...(s.atlas&&c.stamp?{redo:c.stamp}:{clips:s.clips.slice(0,-1)}),
        aim:c.id,live:c.live,attachment:c.source?.title||null,otherLens:c.side||null,boardRound:c.round??index});
      button(links,'撮り直す',()=>retry(d,i-1),'sf-back');
      if(s.atlas&&!J.offer(s,shots)){
        const j=shots.findIndex(x=>x.id===J.guest(site));
        if(j>=0&&j<i-1)button(app,n(J.guest(site))+'の依頼をもう一度',()=>retry(shots[j],j),'sf-back');
      }
      if(s.atlas){
        const got=J.delivery(s);
        const count=Object.keys(got).length;
        if(count===3)groupPhoto(app);
        else if(!got[site]&&d.id===J.guest(site))put(el('small','sj-near-miss',shot.solo?'通過まであと少し。つまみを右端まで動かしてみよう。':
          !Number.isFinite(shot.difference)?'少し巻き戻すと、もう一頭いるよ。':
          'あと'+Math.max(1,Math.ceil(shot.difference-6))+'m近づく瞬間があるよ。'));
        const other=button(app,'ほかの催しへ　／　読者の依頼 '+count+' / 3',()=>save('town'),'sf-back sj-return-town');
        if(count<3)links.before(other);
      }
      if(d.source){
        const book=detail('一緒に届けた記録　'+d.source.title);
        book.append(el('p','',d.source.text));
        if(delivered&&d.source.reply&&!J.partner(d.source))book.append(el('p','',who+'「'+d.source.reply+'」'));
        const m=root.JourneyMemories?.illustration(p,d.source);
        if(m?.src){
          const im=el('img','sj-origin-photo');
          im.src=m.src;im.alt=m.title;
          if(Number.isInteger(m.x)&&root.SumikaMap)book.append(root.SumikaMap.snapshot(m));
          else book.append(im);
        }
        if(d.source.quote)book.append(el('p','',d.source.quote));
      }
      return;
    }
    if(step==='studio'){studio(ui,h);return;}
    if(step==='trialDesk'){
      // 印は中継の合図。練習の入力と分け、走行や判定には渡さない。
      const id=s.focus.id,plan=J.finalPlan(s),before=J.rehearse(site,id,[],!!s.club);
      const gains=J.improvement(before.run,plan.run,id);
      let mark=Number.isInteger(s.watch)&&M.segments[s.watch]?s.watch:gains.best;
      h.keepDraft(()=>({watch:mark}));
      head('マクラの中継席　／　'+n(id),'本番、どこで名前を呼んでほしい？');
      const deck=el('section','sj-watch');
      const card=el('div','sj-watch-art');
      const grounds=['shinto_dawn','course_lagoon_view','course_ascent_view','course_gorge_view','course_street'];
      const wall=image('story/late/'+grounds[mark],'sj-wall');
      const portrait=art(id,n(id)),promise=el('b');
      card.append(wall,portrait,promise);
      const motion=watchFlight(card,portrait,id);
      const play=button(card,'▶ 見比べる',()=>C.comparison(before.run,plan.run,id,mark).play('中継席へ'),'sj-watch-film');
      const track=el('div','sj-watch-track');
      const clock=el('div','sj-clock'),summary=el('strong');
      const cue=el('p','sj-advice');
      const links=el('div','sj-links');
      deck.append(card,track,clock,summary);put(deck,cue,links);
      const segments=M.segments.map(({label},i)=>{
        const b=button(track,'',()=>{mark=i;update();ping('click')},'sj-watch-key');
        const gain=gains.gain[i];
        b.append(el('b','',label),el('small','',i===gains.best?'一番伸びた':s.lessons.includes(i)?'練習した':gain>.005?'短縮':''));
        return b;
      });
      for(const [name,r] of [['練習前',before],['今夜',plan]]){
        button(links,'▶ '+name,()=>C.preview(r.run,id,mark).play(n(id)+'　'+name+'・'+M.segments[mark].label,'中継席へ'),'sf-back');
      }
      const more=button(app,'',()=>save('issue',{watch:mark,topic:null}),'sf-primary');
      if(s.team){
        const mate=J.invitation(site,id);
        const k=J.improvement(before.run,plan.run,mate.id).best;
        const replay=button(app,'',()=>C.comparison(before.run,plan.run,mate.id,k).play('中継席へ'),'sj-followup');
        replay.append(art(mate.id),el('b','',spotNames[site]+'で練習した'+n(mate.id)+'の'+M.segments[k].label+'も見る'),el('i','','▶'));
      }
      function update(){
        segments.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mark)));
        const label=M.segments[mark].label;
        promise.textContent=n(id)+'　／　'+J.lessonNames[mark];
        wall.src='images/story/late/'+grounds[mark]+'.webp';
        play.setAttribute('aria-label',label+'で'+n(id)+'の練習前と今夜を見比べる');
        motion(mark);
        cue.textContent='マクラ「'+C.watchLine(id,mark)+'」';
        const gap=gains.gain[mark];
        summary.textContent='区間タイム　'+(Math.abs(gap)<.005?'変わらず':Math.abs(gap).toFixed(2)+'秒'+(gap>0?'短縮':'遅い'));
        clock.replaceChildren();
        for(const [name,seconds] of [['練習前',gains.was[mark]],['今夜',gains.now[mark]]]){
          const row=el('div'),bar=el('i');
          bar.style.width=100*seconds/Math.max(gains.was[mark],gains.now[mark])+'%';
          row.append(bar,el('span','',name),el('b','',seconds.toFixed(3)+' 秒'));clock.append(row);
        }
        more.textContent=label+'に印をつけて、中継を頼む';
      }
      update();
      if(s.atlas){
        const B=root.ShinganBaton,prior=B.night(s,plan.run),day=B.results(s.baton);
        const challenge=button(app,'',async()=>{
          const ids=await B.play(ui,memory,prior,plan.run);
          if(!ids||!deck.isConnected)return;
          const result=B.results(ids,plan.run);
          if(!result||result.score<(prior?.score||0))return;
          return save('trialDesk',{watch:mark,nightBaton:{route:B.routeKey(s),picks:ids}},false);
        },'sb-open sb-night');
        challenge.append(el('b','',prior?'夜明けの応援リレー　'+prior.score+'頭抜き ／ 最高 '+prior.max:day?'あの応援リレー、今の八頭なら？':'予想屋ミミの応援リレー'),
          el('small','',prior?(day?'開通 '+day.score+' → 今 '+prior.score+'　':'')+prior.rows.map(r=>n(r.id)).join(' → '):day?'開通試走は'+day.score+'頭抜き。練習を終えた子たちで再挑戦！':'海、坂、谷。誰が前に出るかを当てよう'));
      }
      back('練習手帖に戻る','studio');return;
    }
    if(step==='lastWing'){
      const run=shinganRun(r.active.training),last=run.rows.at(-1),champion=run.rows[0];
      const t=C.onCourse(run,s),from=Math.max(t.timeline.phaseEndTaus[3],t.timeline.byId[champion.id].finishTau-.035);
      const line=el('div','sj-after');
      let mark=null;
      if(!s.watched){
        line.classList.add('sj-remember');
        line.append(image('story/late/rosso_lap','sj-wall'),el('b','','あの日、ロッソを見送った席'));
      }else if(last.id==='poro'){
        line.classList.add('sj-reunion');
        const answer=image('story/late/last_wing','sj-wall');
        answer.alt='赤い帽子の子が振る小旗に、ポロが翼を振り返す。';
        line.append(answer);
      }else line.append(image('story/late/shinto_stand','sj-wall'),art(last.id,n(last.id)),el('b','','八着　'+n(last.id)));
      put(line);
      if(!s.watched){
        h.speak('ミミ',s.rondoRead&&s.rondo?'「いちばん最初のレース、だれが勝ったの？」って聞いた、あの赤い帽子の子……。今、立ち上がった！':'待ってください、マクラさん。……あの赤い帽子の子、誰に旗を振ってるんでしょう？');
      }else{
        const pick=p.flags?.shrineForecast,leaf=el('div','sj-slip sj-pencil');
        // 同じ竜を追った日の券面に、着順の欄からこぼれたことを書き添える。
        const old=root.ShinganBaton?.pageFor(r.active?.snapshot||memory,last.id);
        if(old){
          const row=el('small','sj-past-stub',n(last.id)+'　'+old.early+' → '+old.mid+' → '+old.rank+'着　'+(old.race.hit?'○':'×'));
          row.prepend(el('span','',old.race.raceName));
          leaf.append(row);
        }else if(['raiou','souten','fugaku'].includes(pick)){
          leaf.append(el('small','','あの日の坂　　単勝　'+n(pick)+(pick==='raiou'?'　○':'　×')));
        }
        const entry=el('b','sj-wing-note','八着　'+n(last.id)+'　');
        const initial=last.id==='poro'?'翼の先で、お返事。':'最後まで、旗の音。';
        const note=el('span','',initial);note.setAttribute('aria-live','polite');
        entry.append(note);
        leaf.append(entry);put(leaf);
        if(last.id==='poro'){
          h.speak('ミミ',(s.flagWave?'わっ、こっちにも！':'あっ、振り返した！')+'　ロッソと同じ、翼の先だけ、ちょこんって！');
          if(root.SumikaMap?.pencil&&root.RondoSpread?.note){
            const tip=el('span','sj-keep-tip','残したいところに ○');
            line.append(tip);
            const clear=button(leaf,'消す',()=>{draw(null);line.focus({preventScroll:true});},'sj-rub');
            clear.setAttribute('aria-label','写真の丸を消す');
            function draw(point){
              const record=root.RondoSpread.note(point);
              mark=record?point:null;
              tip.hidden=!!mark;clear.hidden=!mark;
              leaf.classList.toggle('sj-blank',!mark);
              if(!mark)line.querySelector('.sm-ink')?.remove();
              else{
                root.SumikaMap.annotate(line,{...point,angle:'wide'});
              }
              note.textContent=record?.tag||initial;
            }
            draw(s.wingMark);
            root.SumikaMap.pencil(line,draw,mark,true);
            line.setAttribute('aria-label','ポロと赤い帽子の子。残したいところに丸をつける。矢印キーで移動');
            h.keepDraft(()=>({wingMark:mark}));
          }
        }
        const firstFilm=p.flags?.makuraLastFilmed==='poro';
        h.speak('ミミ',firstFilm?(last.id==='poro'
          ?'あの日も、ポロは八着でした。……今日の八着、手帖に書ききれませんっ。'
          :'ロッソが勝った日も、最後まで撮ってよかった。あのときの八着、ポロだったんですよ。')
          :'一着を書いたら、いつも手帖を閉じてました。……いくつ見逃しちゃったんだろう。');
        button(app,'丸とバツの続きを、手帖に書く',()=>save('verdict',{wingMark:mark}),'sf-primary');
      }
      button(app,s.watched?'もう一度、最後の子まで':'旗の先を追いかける',async()=>{
        let flagWave=!!s.flagWave;
        const at=await C.show(t,{from,focus:last.id,harbor:s.rondoRead&&s.rondo?.wake?s.rondo.harbor:null,onCheer:()=>{flagWave=true;},title:n(last.id)+'が来るまで',next:'観客席に戻る',endLabel:n(last.id)+'、ゴール！'});
        if(app.isConnected&&((at>=.999&&!s.watched)||flagWave!==!!s.flagWave))return save('lastWing',{watched:!!s.watched||at>=.999,flagWave,wingMark:mark});
      },s.watched?'sf-back':'sf-primary');
      if(s.watched&&p.flags?.makuraLastFilmed==='poro'&&C.openingTail){
        button(app,'二人で撮った火竜杯の八着を見る',()=>C.openingTail(),'sf-back');
      }
      if(!s.watched)back('観客席で最後まで見送る','lastWing',{watched:true});return;
    }
    if(step==='sanctuary'||step==='grace'){
      const has=step==='grace';
      const field=el('section','sj-sanctuary'+(has?' sj-blessed':''));
      const vista=image(has?'story/late/lake_grace':'story/late/sleeve','sj-wall');
      vista.alt=has?'手帖を開くミミとポロ。朝日の湖面に聖龍の翼が映った。':'ミミのローブの裾をくわえて、先へ誘うポロ';
      field.append(vista);
      if(has)root.ShinganLake?.mount(field,vista,p,s);
      if(has){
        const award=button(field,'聖龍の加護　›',()=>root.ShinganLake.reopen(p,s,award),'sg-award');
        award.setAttribute('aria-label','聖龍の加護の効果を見る');
      }else field.append(el('b','','坂の向こう、ダコン湖。'));
      put(field);
      const last=shinganRun(r.active.training).rows.at(-1);
      const pages=J.pages(s);
      if(!has){
        if(s.hillPhoto)h.speak('おばあさん','見えたとも！　ほら、ちゃんと写ってるよ。……おや、ポロ。どこへ連れてくんだい？');
        const knownLake=Number.isInteger(p.kikoSerial?.done?.s17);
        if(knownLake){
          const slip=el('blockquote','sj-slip','「'+kikoSerialById('s17').quote+'」');
          slip.append(el('small','','ミミの紀行　『霧の奥には、まだ行かない』'));put(slip);
        }
        h.speak('ミミ',knownLake?'あの日は、袖をくわえて動かなかったのに……。今日は、ポロが先なんですね。':
          s.rondoRead?'あっ、あの絵を写したお宮の前……。ここで、ですか？':'ポロ、裾が伸びちゃいますっ！　……あ、ここで止まるんですか？');
        h.speak('ミミ','じゃあ、ポロ。いちばんに、聞いてくださいね。');
        const gallery=el('section','sj-covers'),bar=el('div'),caption=el('p');
        gallery.append(el('b','','ミミの紀行　／　表紙を選ぶ'),bar,caption);put(gallery);
        const covers=[null,...pages],race=racePage(s.raceProof);
        if(race)covers.push(race);
        let cover=0;
        const buttons=[],defaults=covers.length,extra=J.otherPrints(s,pages);
        const actions=el('section','sj-proof');gallery.append(actions);
        const proof=button(actions,'',async()=>{
          const i=cover,d=covers[i],pic=buttons[i].firstChild;
          if(pic.classList.contains('sj-dragon')&&d?.stamp){
            const site=d.origin||s.town,round=d.round??(i-1);
            await playPage(site,round,d,n,!!d.second,frame=>{
              if(!pic.isConnected)return;
              keepFrame(site+round+(d.second?'-side':''),d.stamp,frame);
              const src=printOf(site+round+(d.second?'-side':''),d.stamp);
              if(!src)return;
              pic.src=src;pic.classList.remove('sj-dragon');
            });
            if(i!==cover||!pic.isConnected)return;
            choose(i);
            if(pic.classList.contains('sj-dragon'))return;
          }
          return root.RondoSpread.jacket(proof,d?.racePhoto?coverPhoto(s,d,-1,last.id,n):pic,coverTitle(d,last.id,n),credit(d));
        },'sj-check-print');
        function choose(i){
          cover=i;
          buttons.forEach((k,j)=>{
            k.setAttribute('aria-pressed',String(i===j));
            if(k.classList.contains('sj-hill-print'))k.querySelector('b').textContent=i===j?'表紙に選択中':'表紙にする';
          });
          caption.textContent=coverTitle(covers[i],last.id,n);
          const old=buttons[i].firstChild.classList.contains('sj-dragon')&&covers[i]?.stamp;
          proof.textContent=old?'録画から写真を焼き直す　›':'表紙を大きく見る　›';
        }
        caption.role='status';
        for(const [i,d] of covers.entries()){
          const b=button(bar,'',()=>{choose(i);ping('unfold');proof.scrollIntoView({block:'nearest'});},'sj-cover-pick');
          const place=d?.place==='峡谷の出口'?'峡谷':d?.place==='ゴール前'?'直線':d?.place||'決勝線';
          const thumb=coverPhoto(s,d,i-1,last.id,n);
          if(d?.racePhoto)thumb.src=d.racePhoto;
          b.append(thumb,el('small','',place));
          b.setAttribute('aria-label',coverTitle(d,last.id,n));
        }
        buttons.push(...bar.children);
        if(s.hillPhoto){
          const d=hillPrint(),i=covers.push(d)-1;
          const b=button(gallery,'',()=>{choose(i);ping('unfold');gallery.querySelector('.sj-negatives')?.removeAttribute('open');proof.scrollIntoView({block:'nearest'})},'sj-hill-print');
          b.append(coverPhoto(s,d,i-1,last.id,n),el('span','','おばあさんの一枚'),el('b','','表紙にする'));
          b.setAttribute('aria-label','おばあさんの撮ったミミを表紙にする');
          buttons.push(b);
          caption.before(b);
        }
        if(extra.length){
          const drawer=el('details','sj-negatives'),tray=el('section','sj-outtakes');
          drawer.append(el('summary','','別の号と、読者のカメラ　'+extra.length+'枚'),tray);
          caption.before(drawer);
          for(const d of extra){
            const i=covers.push(d)-1;
            const b=button(tray,'',()=>{choose(i);ping('unfold');proof.scrollIntoView({block:'nearest'})},'sj-outtake');
            const name=n(d.second?d.side:d.id),by=d.second?d.source.by:spotNames[d.origin]+'号';
            b.append(coverPhoto(s,d,i-1,last.id,n),el('small','',by),el('b','',name));
            b.setAttribute('aria-label',(d.second?'':by+'　')+coverTitle(d,last.id,n));
            buttons.push(b);
          }
        }
        // 撮影を終えてからは候補も順番も固定。表紙の確定は朗読時だけ。
        const saved=Number.isInteger(s.coverDraft)&&!!buttons[s.coverDraft];
        if(saved&&buttons[s.coverDraft].matches('.sj-outtake'))gallery.querySelector('.sj-negatives').open=true;
        choose(saved?s.coverDraft:race?defaults-1:0);
        h.keepDraft(()=>({coverDraft:cover}));
        button(app,'ミミの紀行を、声に出して読む',async()=>{
          const choice=cover;
          const raceCover=!!covers[choice]?.racePhoto;
          const ink=raceCover?s.raceProof:choice?await thumbnail(buttons[choice].firstChild):null;
          if(choice===cover&&app.isConnected){
            root.ShinganLake?.read(p);
            return save('grace',{readAloud:true,cover:choice,coverDraft:undefined,coverPrint:ink,raceProof:!raceCover&&validProof(s.raceProof)?s.raceProof:undefined,raceCover,coverSource:covers[choice]?.photoKey});
          }
        },'sf-primary');
      }else{
        const d=selectedPage(s,pages);
        const opening=d?.hill?'おばあちゃんが縫ってくれた旗が、わたしの背中で、ぱっと開きました。':d?coverTitle(d,last.id,n)+'。':'';
        const detail=last.id==='poro'&&root.RondoSpread?.note(s.wingMark);
        const answer=last.id==='poro'?(s.flagWave?'わたしが旗を振ったら、翼の先で、ちょこんって。……こんなに大きな声で、ポロって呼んだの、初めてです。':'あの子が旗を振ったら、ポロも翼の先で、ちょこんって。二人にしかわからない合図みたいでした。'):
          (s.flagWave?'最後の子の名前を呼びながら、わたし、両手で旗を振ってました。':'旗の音がやんだのは、この子の姿が見えなくなってからでした。');
        h.speak('ミミ','「'+opening+'八着、'+n(last.id)+'。'+(detail?.sentence||answer)+'」');
        put(el('p','sj-close','湖に翼が広がり、風が手帖を白い頁までめくった。'));
        h.speak('ミミ','……はい。続きも、わたしが書きますっ！');
        const source=coverPhoto(s,d,s.cover-1,last.id,n),title=coverTitle(d,last.id,n);
        const read=button(app,'特別号の表紙を開く',()=>root.RondoSpread.jacket(read,source,title,credit(d)),'sj-check-print');
        root.RondoSpread?.offer(app,s,source,title,last.id,n(last.id),credit(d));
        button(app,'ポロと、新しい一日へ',finish,'sf-primary');
      }
      return;
    }
  }
  function groupPhoto(host){
    const b=document.createElement('button'),img=document.createElement('img');
    b.type='button';b.className='sj-fans';
    img.src='images/story/late/fans_together.webp';img.alt='三人の読者とポロ';
    b.append(img,document.createTextNode('集合写真が届いた！'));
    b.onclick=()=>{
      const dlg=document.createElement('dialog'),close=document.createElement('button');
      dlg.className='sj-group-photo';
      dlg.setAttribute('aria-label','紀行の読者とポロの集合写真');
      close.type='button';close.textContent='写真をしまう';
      close.onclick=()=>dlg.close();dlg.onclose=()=>dlg.remove();
      dlg.append(img.cloneNode(),document.createTextNode('「ミミちゃんも一緒に、もう一枚！」'),close);
      document.getElementById('app').append(dlg);dlg.showModal();root.Sfx?.play('journalPhoto');
    };
    host.append(b);
  }
  // 持ち帰れる本番写真は一枚。既存の表紙と同じバイト上限で保存する。
  function coverProof(frame){
    if(!frame?.width||!frame.height)return null;
    try{
      const c=document.createElement('canvas'),g=c.getContext('2d');
      for(const side of [224,180,144]){
        const ratio=Math.min(1,side/Math.max(frame.width,frame.height));
        c.width=Math.max(1,Math.round(frame.width*ratio));
        c.height=Math.max(1,Math.round(frame.height*ratio));
        g.imageSmoothingQuality='high';g.drawImage(frame,0,0,c.width,c.height);
        const url=c.toDataURL('image/webp',.81);
        if(validProof(url))return url;
      }
    }catch(_){}
    return null;
  }
  const validProof=url=>typeof url==='string'&&url.length<=18432&&
      /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(url);
  function racePage(proof){
    return validProof(proof)?{racePhoto:proof,place:'本番'}:null;
  }
  // 旗が着られるようになった日。撮る側だったミミが初めてこちらを振り返る。
  const hillPicture='images/story/late/hill_reply.webp';
  const hillPrint=()=>({hill:true,photoKey:'hill',place:'坂のてっぺん'});
  function waveBack(ui,save){
    const {app,button,el}=ui;
    const thread=el('section','sj-hill');
    const picture=el('img');picture.src=hillPicture;
    picture.alt='坂のてっぺんで、赤い旗に手を振り返すミミ。朝の光に透けた戴冠衣が風に広がった。';
    const call=el('p','','「ミミちゃーん！　こっちだよ！」');
    const say=el('b','','おばあちゃんに手を振る');
    say.role='status';
    let busy=false;
    const wave=button(thread,'',answer,'sj-hill-wave');
    wave.append(picture,call,say);
    const respond=wave.onclick;
    C.flagGesture(wave,()=>respond());
    app.append(thread);
    async function answer(){
      if(busy||!wave.isConnected)return;
      busy=true;
      try{
        wave.classList.add('sj-hill-answer');
        root.Sfx?.play('flagCloth');
        say.textContent='「おばあちゃん、見えますかーっ！」';
        await new Promise(resolve=>setTimeout(resolve,1150));
        if(!wave.isConnected)return;
        root.Sfx?.play('journalPhoto');
        wave.classList.add('sj-hill-snap');
        await new Promise(resolve=>setTimeout(resolve,320));
        if(wave.isConnected)await save('sanctuary',{atHill:undefined,hillPhoto:true});
      }finally{
        if(wave.isConnected){
          wave.classList.remove('sj-hill-answer','sj-hill-snap');
          say.textContent='おばあちゃんに手を振る';
        }
        busy=false;
      }
    }
  }
  function selectedPage(s,pages){
    if(s.hillPhoto&&s.coverSource==='hill')return hillPrint();
    if(s.raceCover)return racePage(s.coverPrint);
    if(s.coverSource)return J.otherPrints(s,pages).find(d=>d.photoKey===s.coverSource);
    return pages[s.cover-1];
  }
  function coverTitle(d,last,n){
    if(d?.hill)return '坂でいちばん大きな、わたしの旗';
    if(d?.racePhoto)return 'わたしたちの道を、八頭が駆けた';
    if(!d)return last==='poro'?'八着のポロから、旗の子へ':'最後まで、旗の音';
    if(d.second)return d.source.by+'が撮った、'+d.place+'の'+n(d.side);
    const place=d.place+'の'+n(d.id);
    if(d.shot.caught&&!d.shot.solo&&d.shot.rival)return place+'、'+n(d.shot.rival)+'と並んだ一瞬';
    return place+(d.gain>0?'、'+d.gain+'頭を抜いて':'を待っていた人たち');
  }
  function credit(d){
    if(!d)return '決勝線の向こうで';
    if(d.hill)return '撮影　旗を縫ってくれたおばあさん';
    if(d.second)return '撮影　'+d.source.by;
    return d.racePhoto?'聖龍レース　／　本番':'公開練習　／　'+d.place;
  }
  function coverPhoto(s,d,i,last,n){
    const im=document.createElement('img');
    if(d?.hill){im.src=hillPicture;im.alt='おばあさんが撮った、坂の上のミミ';return im;}
    if(d?.racePhoto){im.src=printOf('race',d.racePhoto)||d.racePhoto;im.alt='自分で撮った聖龍レースの一枚';return im;}
    im.alt=n(d?.second?d.side:d?.id||last);
    if(!d){
      im.src='images/story/late/'+(last==='poro'?'last_wing':'shinto_stand')+'.webp';
      return im;
    }
    const stored=i===s.cover-1&&validProof(s.coverPrint)?s.coverPrint:null;
    const slot=s.atlas?(d.origin||s.town)+(d.round??i)+(d.second?'-side':''):i;
    const shot=printOf(slot,d.stamp)||stored;
    if(!shot)im.className='sj-dragon';
    im.src=shot||'images/dragons/'+(d.second?d.side:d.id)+'.png';
    return im;
  }
  // 特別号の表紙には、保存した原稿と別に最終選択の一枚を固定する。
  async function thumbnail(im){
    if(!im.src.startsWith('data:'))return null;
    try{
      await im.decode();
      const c=document.createElement('canvas');c.width=144;c.height=Math.round(c.width*im.naturalHeight/im.naturalWidth);
      const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,c.width,c.height);
      const url=c.toDataURL('image/webp',.75);
      return url.length<=18432&&url.startsWith('data:image/webp;')?url:null;
    }catch(_){return null;}
  }
  function readerVoice(d){
    if(d.source?.volunteer&&d.side){
      const a=commentaryName(d.id),b=commentaryName(d.side);
      if(d.source.volunteer==='raiou')return 'こっちで'+b+'を撮ったとき、そっちでは'+a+'がこんなに大きく写ってたんだ！';
      if(d.source.volunteer==='poro')return '店先から'+b+'が見えたよ。隣にミミちゃんの写真、貼っていい？';
    }
    if(d.source?.note&&d.source.reply?.includes('あんなに話が弾んだ'))return 'あの手帖、外れた日の走りまで書いてあるんだね。今度は最後まで見ていくよ。';
    if(d.source?.reply)return d.source.reply;
    if(d.shot.solo&&d.id==='poro'&&d.shot.caught)return 'あの子の分も旗を作ってきたんだ。今度はこの辺りで振ったらいいんだね。';
    return {
      flag:'もう帰るって言ったやつまで、旗持って戻ってきたぞ。さっきのとこ、もう一度頼む！',
      pier:'船の上で回し読みしてるよ。降りてきたら、うちの日よけの下で一緒に観よう。',
      stall:'客が戻ってきてね。お鍋をもうひとつ、火にかけたとこさ！'
    }[d.crowd];
  }
  // 中継の場所を選ぶ扉絵。レースと同じ翼を使い、比較は試走映像で行う。
  function watchFlight(card,portrait,id){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||typeof _rcDragonRigV2!=='function')return ()=>{};
    const rig=_rcDragonRigV2(id);
    if(!rig)return ()=>{};
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx)return ()=>{};
    canvas.setAttribute('aria-hidden','true');card.append(canvas);
    let job;
    return mark=>{
      cancelAnimationFrame(job);
      let start=0,last=-100;
      const direction=[-.05,0,-.18,.13,0][mark];
      function draw(now){
        if(!card.isConnected||rig.bad)return;
        if(!start)start=now;
        const sec=(now-start)/1000;
        if(sec<3.6)job=requestAnimationFrame(draw);
        if(now-last<40||document.hidden||!_rcRigV2Ok(id))return;
        last=now;
        const w=canvas.clientWidth*2,h=canvas.clientHeight*2;
        if(!w||!h)return;
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
        ctx.clearRect(0,0,w,h);
        const unit=RC_DSP_H*(RC_SIZE_MUL[id]||1);
        const scale=Math.min(h*.70/unit,w*.32/rcDragonSpriteHalfW(id,1));
        const dx=w*.10*Math.sin(sec*1.3-.9);
        portrait.style.visibility='hidden';
        rcDrawDragonRigV2(ctx,{id,scale,x:w*.5+dx+rcDragonSpriteHalfW(id,scale),
          y:h*.50+Math.sin(sec*3)*h*.038+unit*scale*.5+dx*direction,
          spin:direction,gait:sec*(mark===4?8:5),grounded:id==='fugaku'});
      }
      job=requestAnimationFrame(draw);
    };
  }
  function playPage(site,i,d,n,other=false,reprint=null){
    const lens=J.lens(site,i,d.id),focus=other?d.side:d.id;
    const from=lens.at(Math.max(0,d.shutter-150)),to=lens.at(Math.min(1000,d.shutter+160));
    const title=other?d.source.by+'の一枚':n(d.id)+'の一瞬';
    const shot=lens.frame(d.shutter);
    const exposure={at:lens.at(d.shutter),rival:!other&&shot.close?shot.rival:null};
    return C.show(lens.movie,{journal:true,from,to,focus,title,exposure,reprint,next:reprint?'この写真で表紙へ':'紀行へ戻る'});
  }
  function otherPage(site,index,d,n){
    return playPage(site,index,d,n,true);
  }
  function shoot(lens,n,el,button,live,guide,companion,side,by,motor,request,caller){
    const {movie,id,from,to}=lens;
    const target=lens.target(),solo=target.solo;
    return C.show(movie,{from,to,focus:id,live,journal:true,title:'ミミの紀行　撮影中',mount({dlg,rail,host,player,recording,exit}){
      // 表示と同じ二頭を追う。順位が前の竜とは限らない。合図に戻すときも同じ。
      if(!solo)recording.journalPair=(who,u)=>{
        if(who!==id)return null;
        const shot=lens.frame(Math.max(0,Math.min(1000,Math.round(1000*(u-from)/(to-from)))));
        return shot.difference<=18?shot.rival:null;
      };
      let x=0,accepted=null,frozen=false;
      dlg.classList.add('s5-live','sj-camera');
      rail.className='s5-rail sj-controls';rail.replaceChildren();
      const banner=el('div','sj-caption'),reading=el('b'),call=el('small');
      banner.append(reading,call);
      const slider=el('input');slider.type='range';slider.min=0;slider.max=1000;slider.value=0;
      slider.setAttribute('aria-label','映像を指で巻き戻す');
      const tip=el('div','sj-meter'),fill=el('i');tip.append(fill);
      const tools=el('div','sj-tools');
      button(tools,'選び直す',()=>exit(),'sj-cancel');
      if(companion)button(tools,'合図へ',()=>{slider.value=String(target.x);seek();root.Sfx?.play('tick');},'sj-again sa-guide');
      else button(tools,'最初から',restart,'sj-again');
      // 連写は巻き戻せる取材映像から、押した時刻を含む三コマだけ。確定して残すのは一枚。
      const proofs=el('div','sj-proofs');proofs.hidden=true;
      function aim(at){
        const m=lens.moment(at);
        player.followClip(alternate?side:id,alternate||!m.close?null:m.rival,false,true);
        player.playClip(lens.at(at),true);
      }
      let refreshProofs=null;
      function series(){
        proofs.hidden=false;proofs.replaceChildren();
        const step=Math.max(1,Math.min(100,Math.round(340/((to-from)*movie.timeline.durationSecHint))));
        const times=x<step?[x,x+step,x+step*2]:x>1000-step?[x-2*step,x-step,x]:[x-step,x,x+step];
        for(const time of times){
          const choice=button(proofs,'',()=>{
            x=time;slider.value=String(x);alternate=false;
            aim(x);root.Sfx?.play('tick');refresh();
          },'sj-proof');
          const mark=lens.moment(time);
          choice.dataset.at=String(time);
          const target=mark.solo?Math.round(time/10)+'%':Math.ceil(mark.difference)+'m';
          const copy=mark.exact?'ぴたり':mark.caught?'接近':Number.isFinite(mark.difference)||mark.solo?target:'遠い';
          choice.append(el('span','',copy));
          choice.setAttribute('aria-label',(times.indexOf(time)+1)+'枚目　'+copy);
        }
        // 一枚目の手応えを先に返す。撮り直しや掲載で閉じた後に前の連写で時刻を戻さない。
        function expose(b){
          const at=Number(b.dataset.at),m=lens.moment(at);
          const frame=player.journalProof(id,m.close?m.rival:null,lens.at(at));
          if(frame){frame.setAttribute('aria-hidden','true');b.querySelector('canvas')?.remove();b.prepend(frame);}
        }
        const selected=proofs.children[times.indexOf(x)];
        expose(selected);
        // シャッターの後で追尾映像が用意できたときも同じ時刻から焼き直す。
        refreshProofs=player.cameraReady?null:()=>{
          if(!selected.isConnected||!frozen)return;
          for(const b of proofs.children)expose(b);
          aim(x);
        };
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
          if(!selected.isConnected||!frozen)return;
          for(const b of proofs.children)if(b!==selected)expose(b);
          aim(x);
        }));
      }
      const snap=button(tools,'撮る',()=>{
        if(frozen){
          const moment=lens.moment(x);
          if(alternate){player.followClip(id,moment.close?moment.rival:null);player.playClip(lens.at(x),true);}
          accepted={...moment,photo:player.journalFrame?.()};
          if(side){
            player.followClip(side);
            player.playClip(lens.at(x),true);
            accepted.pair=player.journalFrame?.();
          }
          exit();return;
        }
        frozen=true;
        if(swap)swap.hidden=false;
        root.Sfx?.play(motor?'tripleShutter':'journalPhoto');
        if(motor)series();else aim(x);
        const flash=el('i','sj-flash');if(!matchMedia('(prefers-reduced-motion: reduce)').matches){dlg.append(flash);flash.onanimationend=()=>flash.remove();}
        refresh();
      },'sj-capture');
      const help=el('small','sj-remind','二頭が並んだら撮ろう。下のつまみで何度でも戻せる。');
      const again=tools.querySelector('.sj-again');
      function restart(){
        const justBefore=guide&&(frozen||x===1000);
        if(swap)swap.hidden=true;
        frozen=alternate=false;refreshProofs=null;
        const seconds=(to-from)*movie.timeline.durationSecHint;
        x=justBefore&&seconds>0?Math.max(0,Math.round(target.x-1650/seconds)):0;
        slider.value=String(x);player.followClip(id);player.playClip(lens.at(x));refresh();
      }
      const handle=el('div','sj-handle');handle.append(slider);
      if(guide){
        // 現地の撮影班から届いた目印。掲載する瞬間は自分で決める。
        const flag=el('i','sj-flag');flag.style.left=target.x/10+'%';handle.append(flag);
      }
      rail.append(banner,tip,handle,proofs,tools,help);
      let alternate=false;
      const swap=side&&button(rail,'',()=>{
        alternate=!alternate;
        aim(x);refresh();root.Sfx?.play('tick');
      },'sj-switch-shot');
      function seek(){
        if(swap)swap.hidden=true;
        refreshProofs=null;frozen=alternate=false;
        x=slider.valueAsNumber;aim(x);refresh();
      }
      slider.oninput=seek;
      // 竜を見たまま押して止められる。映像上の二度目のタップは再生だけ。掲載は下のボタンから。
      let hand=null,signalled=false;
      host.addEventListener('pointerdown',e=>{
        if(hand||e.button!==0||!e.isPrimary||e.target.closest('button,input,select,summary,a,[role="button"],.rc-board,.rc-controls'))return;
        hand={id:e.pointerId,at:e.clientX,y:e.clientY,frame:x,moved:false,held:frozen};
        host.setPointerCapture(e.pointerId);
      });
      host.addEventListener('pointermove',e=>{
        if(!hand||hand.id!==e.pointerId)return;
        const dx=e.clientX-hand.at;
        if(!hand.moved&&Math.abs(dx)<6)return;
        hand.moved=true;
        slider.value=String(Math.round(hand.frame+dx*1000/Math.max(1,host.clientWidth)));
        seek();
      });
      host.addEventListener('pointerup',e=>{
        if(!hand||hand.id!==e.pointerId)return;
        const tap=hand;hand=null;
        if(tap.moved||Math.abs(e.clientY-tap.y)>12||!dlg.open)return;
        if(!tap.held){if(!frozen)snap.click();return}
        if(!frozen)return;
        if(swap)swap.hidden=true;
        refreshProofs=null;frozen=alternate=false;
        x=Math.max(0,x-275);slider.value=String(x);
        player.followClip(id,null,false,true);player.playClip(lens.at(x));refresh();
      });
      for(const kind of ['pointercancel','lostpointercapture'])host.addEventListener(kind,e=>{if(e.pointerId===hand?.id)hand=null});
      dlg.addEventListener('keydown',e=>{
        if((e.code==='Space'||e.key==='Enter')&&!e.repeat&&!e.target.closest('button,input,select,summary,a,[role="button"]')){
          e.preventDefault();if(!frozen)snap.click();
        }
      });
      function refresh(){
        const a=lens.moment(x);
        reading.textContent=n(id)+(solo?'　'+lens.cam.place:a.rival?' × '+n(a.rival):'');
        call.textContent=a.exact?'ぴったり！':a.caught?(frozen?'接戦！':'今だっ！'):solo?'もう少し':a.rival?'差 '+Math.ceil(a.difference)+'m':'一頭のアップ';
        rail.dataset.ready=a.exact?'best':a.caught?'good':'';
        fill.style.width=(solo?x/10:Number.isFinite(a.difference)?100/(1+a.difference/10):0)+'%';
        if(swap){
          swap.hidden=!frozen;
          swap.textContent=alternate?'ミミのカメラに戻る':'同じ瞬間を'+by+'のカメラで見る';
          if(alternate){
            reading.textContent=by+'　／　'+n(side);
            call.textContent=(movie.timeline.standingsAt(lens.at(x)).indexOf(side)+1)+'番手';
          }
        }
        if(motor){
          proofs.hidden=!frozen;
          for(const b of proofs.children)b.setAttribute('aria-pressed',String(Number(b.dataset.at)===x));
        }
        const missed=request&&frozen&&!a.caught;
        rail.classList.toggle('sj-missed',!!missed);
        snap.textContent=frozen?(missed?'依頼外で掲載':side?'二枚を掲載':'掲載する'):motor?'三枚撮る':'撮る';
        if(!companion)again.textContent=guide&&(frozen||x===1000)?'合図の手前へ':'最初から';
        const cue=companion&&a.exact;
        if(!frozen&&!signalled&&cue)root.Sfx?.play('fieldBell');
        signalled=cue;
        const retake=companion?'「合図へ」で撮り直せるよ。':guide?(x>target.x?'赤い印まで巻き戻そう。':'赤い印まで進めよう。'):
          solo?'つまみを右端へ。':'画面をなぞって、二頭が並ぶところへ。';
        const comment=frozen?(a.caught?(request?'依頼にぴったり！　':'')+'画面を押すと少し前から再生。':
          (request?'依頼まで'+(solo||!Number.isFinite(a.difference)?'あと少し':'あと'+Math.ceil(a.difference-6)+'m')+'。':'')+retake):
          cue?'セレスティア「ここっ！」　画面を押して撮影':
          x===1000?solo?'通過！　画面を押して撮影':retake:
          a.caught?'今！　画面を押して撮影　／　左右になぞって調整':
          solo?'通過の瞬間にタップ。左右になぞって調整。':
          '画面を押して撮影　／　左右になぞって巻き戻し';
        const wave=caller&&a.caught&&!frozen;
        rail.classList.toggle('sj-caller-wave',!!wave);
        help.textContent=wave?caller+'「今だよ！」　タップで撮影':
          caller&&!frozen&&!a.caught&&x<target.x?'赤い印は'+caller+'の合図。左右になぞって調整。':comment;
      }
      function tick(u){
        if(frozen){
          if(refreshProofs&&player.cameraReady){const update=refreshProofs;refreshProofs=null;update();}
          return;
        }
        x=Math.min(1000,Math.max(0,Math.round(1000*(u-from)/(to-from))));
        slider.value=String(x);refresh();
      }
      return {begin(){player.followClip(id);player.playClip(from);tick(from);},tick,result:()=>accepted};
    }});
  }

  // 取材した走りを練習前後で重ねて読む。手帖の上で戻って考え直せる。
  function studio(ui,h){
    const {app,r,button,art,el}=ui;
    const {save,n,tendencies,detail,say,back}=h;
    const s=r.story,site=s.town,base=P.rehearsal(site),pages=J.pages(s);
    const voices={
      flag:['降りてきたヨミに旗を振ったんだ。もうあんなに先にいるなんて！','ヨミなら登りか、最後の直線。どっちも、繰り返し走りたそうだったよ。'],
      pier:['ゴウカは飛び出すのに苦労してた。フェニックスは谷を出て、やっと翼を開いたよ。','ゴウカ、出足をもう一度試そうよ。フェニックスは降りを二本、どうかな？'],
      stall:['フェニックス、海岸でずいぶん離されたねえ。あんなに最後のひと伸びがあるのに。','フェニックスが海岸で粘れたら。向かい風の日に二回、付き合うよ。']
    };
    const invited=J.offer(s,pages),wish=J.guest(site);
    let club=invited&&!!(s.camp?.club??s.club);
    const extra={
      flag:['ゴウカと氷の子か。抜かれたときの火の粉、いつもより小さかったな。','ゴウカの火、最後まで燃やせるかい？　直線を二本走れるよ。'],
      pier:['ゴウカとライオウ。並んで飛ぶたび、船の子たちが立ち上がるんだ。','ゴウカなら、最初と最後を一本ずつ。海岸で速さを落とさずに済むかも。'],
      stall:['先頭に雷の音。そのすぐ後ろ、ポロの羽音がどこまで続くかねえ。','ポロが食らいつけるのは、最初の二つ。飛び出しと潮風の中だよ。']
    };
    const heading=el('header','sj-training');
    const scene=el('img','sj-wall');scene.src='images/'+h.places[site]+'.webp';scene.alt='';
    const portrait=art('poro'),tag=el('small'),title=el('h2'),quirk=el('span');
    portrait.className='sj-runner';heading.append(scene,portrait,tag,title,quirk);
    const hasPen=s.atlas&&root.ShinganAtlas.gifts(s,h.memory).pen;
    const candidate=el('div','sj-choose sj-team'),board=el('div','sj-notes'),advice=el('p','sj-advice');
    const slots=el('div','sj-slots'),routes=el('div','sj-routes'),message=el('p','sj-result');
    const actions=el('div','sj-links'),map=el('div','sj-course'),plot=el('div','sj-plot');
    const cases=el('div','sj-cases'),legend=el('div','sj-legend');
    const clue=el('section','sj-quote');
    const labels=['飛び出し','平地','上り坂','谷へ','末脚'];
    let selected=s.camp?.id||s.student||s.focus?.id||base.run.rows[2].id;
    let lessons=(s.camp?.lessons||s.lessons||[]).slice(),plan;
    let handler=null,expanded=false;
    const all=[];
    const teams=J.photoTeams(s,pages);
    let team=!!(teams[selected]&&!club&&(s.camp?.team??s.team));
    const history=J.notebook(site,s.campNotes,invited,teams);
    const coach=root.ShinganCoach,advise=coach.bench(site),letter=el('aside','ss-coach'),road=el('div','ss-continue');
    let replacing=-1,proposed=-1,previousDraft=null,rewind=null;
    const away=new Map(),past=el('div','sj-remember'),races=el('div','sj-return-film');
    advice.role='status';
    function lastPlace(){
      if(!s.atlas)return null;
      if(!away.has(selected))away.set(selected,root.ShinganAtlas.awayPractice(s,selected));
      return away.get(selected);
    }
    const follow={
      visit(tip){
        selected=tip.id;club=tip.club;team=tip.team;expanded=false;
        lessons=[];refresh();root.Sfx?.play('unfold');
        candidate.scrollIntoView({block:'center'});
      },
      edit(slot){
        if(proposed>=0)refresh();
        replacing=slot;slots.dataset.edit=String(slot);
        advice.textContent=(slot?'明け方':'夜')+'の旗をどこに移す？　もう一本は残るよ。';
        map.classList.add('sj-ready');all[lessons[slot]].focus({preventScroll:true});
        map.scrollIntoView({block:'center'});root.Sfx?.play('click');
      }
    };
    const rest=()=>s.atlas?{campNotes:history.slice(),camp:{id:selected,lessons:lessons.slice(),club,team}}:{};
    h.keepDraft(rest);
    const album=root.ShinganAlbum,owner=ui.p;
    let prints=album?.collected(owner)||{},pending=new Set(),lastSeal='';
    const goal=button(heading,'',()=>{
      album.open(owner,selected,id=>{
        const b=Array.from(candidate.children).find(d=>d.dataset.id===id);
        if(b)b.click();
      });
    },'sp-goal');
    goal.hidden=!album||!s.atlas;
    function reveal(){
      if(goal.hidden)return;
      const record=prints[selected],earned=!!record;
      const count=Object.keys(prints).length;
      goal.setAttribute('aria-label','八龍の絵はがき '+count+'枚　'+album.title(selected));
      goal.classList.toggle('sp-earned',earned);
      goal.replaceChildren();
      if(record){
        goal.append(album.picture(selected));
        goal.classList.toggle('sp-earned-now',lastSeal===selected);lastSeal='';
      }
      const badge=el('small','',earned?'✓ '+count+'/8':count+'/8');
      const caption=el('span','',earned?record.result.title:n(selected)+'の獲得条件を見る');
      goal.append(badge,caption);
      for(const b of candidate.children)b.classList.toggle('sp-sealed',!!prints[b.dataset.id]);
    }
    async function collect(id,trial){
      if(goal.hidden||prints[id]||pending.has(id))return;
      pending.add(id);
      try{
        await root.ShinganOfficial.keepFlight(owner,{id,trial});
        if(!goal.isConnected)return;
        prints=album.collected(owner);lastSeal=id;reveal();
        root.Sfx?.play('unfold');
      }catch(e){
        if(goal.isConnected&&state.player===owner)showInfoPopup('八龍の絵はがき',String(e.message).replace(/[&<>]/g,''));
      }finally{pending.delete(id);}
    }
    const baseline=button(heading,'▶',()=>{
      const before=club?J.rehearse(site,selected,[],true):base;
      return C.preview(before.run,selected).play(n(selected)+'　練習前','手帖に戻る');
    },'sj-trace');
    const mapTitle=el('div','sj-map-title');
    mapTitle.append(el('b','','通過順・直線途中まで'),el('span','','点線  練習前　━  試走'));
    const photo=el('img');photo.src='images/cast/stand/'+h.people[site]+'.webp';photo.alt='';
    const quote=el('p','',voices[site][0]);
    clue.append(photo,quote);
    const reveals=button(clue,'続きを聞く',()=>{expanded=true;refresh();},'sf-back');
    const film=button(clue,'',()=>{
      if(lessons.length&&!plan.reply){
        const before=club?J.rehearse(site,selected,[],true):base;
        return C.comparison(before.run,plan.run,selected,J.improvement(before.run,plan.run,selected).best).play();
      }
      const id=subject();
      const before=club?J.rehearse(site,id,[],true):base;
      const {movie,to}=C.preview(before.run,id);
      // 観客のいた場所から。組み替えた二頭の走りは公開練習と区別する。
      const from=site==='flag'&&!club?movie.timeline.byId[id].times[1]:0;
      return C.show(movie,{focus:id,from,to,title:n(id)+(club?'　合同練習':'　公開練習'),next:'手帖に戻る'});
    },'sf-back sj-witness');
    const subject=()=>team?selected:club?{flag:'goka',pier:'goka',stall:'poro'}[site]:
      {flag:'yomi',pier:'goka',stall:'phenix'}[site];
    const readout=el('div','sj-splits'),reaction=el('div','sj-reaction');
    const mini=el('section','sj-camp');
    mini.append(el('div','sj-vow-line','競り合いで、観客席を総立ちにしよう！'));
    map.append(mapTitle,plot,routes);board.append(readout,reaction);
    mini.append(heading);
    const lineup=el('div','sj-switch');
    if(invited){
      const host=base.pairs.find(pair=>pair.includes('glaze')).find(id=>id!=='glaze');
      for(const [other,text,newTeam] of [[host,'いつもの組',false],[wish,'読者のお誘い',true]]){
        const b=button(lineup,'',()=>{
          if(newTeam===club&&!team)return;
          team=false;club=newTeam;
          if(!lessons.length)selected=club?wish:base.run.rows[2].id;
          expanded=false;refresh(lessons.length>0);root.Sfx?.play('click');
        },'sj-group');
        b.append(art('glaze',n('glaze')),art(other,n(other)),el('span','',text));
        b.setAttribute('aria-label',text+'　グレイズと'+n(other));
      }
      mini.append(lineup);
    }
    const invite=button(mini,'',()=>{
      if(!teams[selected])return;
      team=!team;club=false;
      expanded=false;refresh(lessons.length>0);root.Sfx?.play('unfold');
    },'sj-town-practice');
    mini.insertBefore(candidate,invite);
    const stand=el('div','sj-terrace'),crest=el('div','sj-terrace-flags'),call=el('b');
    const pennants=Array.from({length:10},(_,i)=>{
      const flag=el('i');flag.style.setProperty('--i',i);crest.append(flag);return flag;
    });
    crest.setAttribute('aria-hidden','true');
    stand.setAttribute('role','status');stand.append(call,crest);
    // 試走の接戦ぶりに客席が応える。走り・順位・買い目には返さない。
    // 同じ一頭を追う間は、旗を一本替えた直前の映像へ戻れる。
    // 本番の着順は映さない。前の案は採用した練習や保存データには加えない。
    let lastRun,shownBefore;
    const replayLast=el('button','sj-take-two');
    replayLast.type='button';stand.append(replayLast);
    const flagCount=t=>!t.reply?10:Math.max(1,Math.min(9,Math.round(10/(1+t.run.spread))));
    function audience(){
      const full=lessons.length>0&&!plan.reply;
      const count=flagCount(plan);
      const key=[selected,club,team,...lessons].join(':');
      if(lastRun?.key!==key){
        shownBefore=lastRun?.id===selected&&lessons.length?lastRun:null;
        lastRun={id:selected,key,run:plan.run,count,worked:!!lessons.length};
      }
      const prev=shownBefore;
      replayLast.hidden=!prev?.worked;
      replayLast.onclick=null;
      let response='';
      if(prev){
        const faster=prev.run.rows.find(d=>d.id===selected).time-plan.run.rows.find(d=>d.id===selected).time;
        if(count<prev.count)response=faster>.005?'さっきより速い！　でも、競り合いが減ったよ。':'前の方が接戦だったよ。';
        if(count>prev.count)response='いいぞ！　前より競り合うようになった！';
        if(prev.worked){
          const change=J.reactions(prev.run,plan.run,selected).find(row=>row.id===selected);
          const best=J.improvement(prev.run,plan.run,selected);
          const segment=change?.k??best.gain.reduce((k,v,j,a)=>Math.abs(v)>Math.abs(a[k])?j:k,0);
          const watch=selected;
          replayLast.textContent='▶ '+(prev.away?spotNames[prev.away]+'と比較':'前の案と比較');
          replayLast.setAttribute('aria-label',n(watch)+'の'+M.segments[segment].label+'を'+(prev.away?spotNames[prev.away]+'の走り':'前の試走')+'と比較');
          replayLast.onclick=()=>{
            const pair=C.comparison(prev.run,plan.run,watch,segment);
            pair.fromLabel=prev.away?spotNames[prev.away]:'前の案';pair.play();
          };
        }
      }
      stand.dataset.full=String(full);
      call.textContent=full?'総立ち！':(prev?'旗 '+prev.count+' → ':lessons.length?'試走　':'練習前　')+count+'/10\n'+(prev&&count<prev.count?'前の方が接戦':count>=8?'あと少し！':prev&&count===prev.count?'声は同じ':count>=5?'沸いてきた！':'まだ、まばら');
      pennants.forEach((f,i)=>f.classList.toggle('sj-up',i<count));
      stand.setAttribute('aria-label',call.textContent+'　応援の旗 '+count+' / 10');
      return response;
    }
    const undo=button(mini,'↶ 戻す',()=>{
      if(!rewind)return;
      ({id:selected,team,club,lessons}=rewind);
      lessons=lessons.slice();refresh();root.Sfx?.play('tick');
    },'sj-rewind');
    undo.setAttribute('aria-label','直前の練習案に戻す');
    const hints=el('div','sj-camp-hint');
    hints.append(advice,undo);
    mini.append(hints,map,slots,stand,past,board,message,letter,road,actions,clue,races,cases);
    app.append(mini);
    legend.append(el('span','','夜と明け方に同じ区間を走ってもいい。明け方は海岸と登りが少し伸びやすいよ。グラフは直線の途中まで。'));
    const details=detail('取材メモと練習のきまり');
    const memo=el('section','sj-previous');
    details.append(memo,legend);
    details.append(el('small','',(invited?'グレイズの相手が替わると、元の相棒どうしも一緒に飛ぶ。':'')+'区間に小さく描いた竜は、そこで得意な飛び方を教えてくれた相棒。'));
    if(hasPen)details.append(el('small','','✦ は手帖に残した竜と、練習で抜かれた区間。'));
    for(const [i,d] of pages.entries()){
      const b=button(details,spotNames[d.crowd]+'　'+n(d.id)+'　'+d.before+' → '+d.after+'番手',()=>playPage(site,d.round??i,d,n),'sf-back');
      b.prepend(art(d.id));b.classList.add('sj-memo');
      if(d.source?.quote)details.append(el('small','',d.source.quote));
    }
    const ways=el('nav','sj-camp-exit');
    button(ways,'読者とミズの窓口へ',()=>save('desk',rest()),'sf-back');
    button(ways,'ほかの催しを取材',()=>save('town',rest()),'sf-back');
    app.append(ways);
    for(const d of base.run.rows){
      const b=button(candidate,'',()=>{
        if(d.id===selected)return;
        selected=d.id;team=false;lessons=[];expanded=false;refresh();
        root.Sfx?.play('click');
      },'sj-cast');
      b.dataset.id=d.id;b.append(art(d.id),el('span','',n(d.id)));
      if(hasPen&&h.memory.notes.some(row=>row.selections.some(x=>x.dragonId===d.id)))b.classList.add('sa-mark');
      if(teams[d.id])b.append(el('i','sj-letter-icon'));
      b.setAttribute('aria-label',n(d.id)+'と練習する'+(teams[d.id]?'　読者から手紙':''));
    }
    function put(i,slot=replacing>=0?replacing:lessons.length){
      if(i<0||i>4)return;
      if(slot===2){
        // 三つ目の区間を押した時点では、試走も写真も変更しない。
        // どちらを動かすかは旗を並べたまま選べる。
        proposed=i;replacing=-1;delete slots.dataset.edit;
        map.classList.remove('sj-ready');
        all.forEach((z,k)=>z.classList.toggle('sj-suggested',k===i));
        advice.textContent=M.segments[i].label+'に移すのはどっちの旗？';
        slots.dataset.ask=String(i);
        for(const [k,b] of [slots.firstChild,slots.lastChild].entries()){
          const from=M.segments[lessons[k]].label,to=M.segments[i].label;
          b.replaceChildren(el('b','',k?'明け方':'夜'),el('small','',from+' → '+to));
          b.title=(k?'明け方':'夜')+'の旗だけを'+from+'から'+to+'へ';
        }
        swap.textContent='取消';swap.disabled=false;
        swap.setAttribute('aria-label','旗の移動をやめる');
        slots.scrollIntoView({block:'nearest'});
        root.Sfx?.play('tick');return;
      }
      map.classList.remove('sj-ready');
      lessons[Math.min(slot,lessons.length)]=i;
      root.Sfx?.play('click');
      refresh(true);
    }
    // タップ、旗の移動、キーボードで共通の練習案を作る。
    function draggable(target,from){
      let moved=false;
      const clear=()=>{
        map.classList.remove('sj-dragging');
        for(const z of all)z.classList.remove('sj-hover');
        handler=null;
      };
      target.addEventListener('pointerdown',ev=>{
        moved=false;
        if(ev.button!==0||!ev.isPrimary||handler)return;
        handler={start:ev.clientX,y:ev.clientY,slot:from(),id:ev.pointerId,owner:target};
        target.setPointerCapture(ev.pointerId);
      });
      function aim(ev){
        if(!handler||handler.owner!==target||handler.id!==ev.pointerId)return;
        if(!moved&&Math.hypot(handler.start-ev.clientX,handler.y-ev.clientY)<6)return;
        moved=true;map.classList.add('sj-dragging');
        const rect=map.getBoundingClientRect();
        const i=Math.floor((ev.clientX-rect.left)*5/rect.width);
        handler.to=ev.clientY>=rect.top-12&&ev.clientY<=rect.bottom+18?i:-1;
        all.forEach((z,k)=>z.classList.toggle('sj-hover',handler.to===k));
      }
      target.addEventListener('pointermove',aim);
      target.addEventListener('pointerup',ev=>{
        if(!handler||handler.owner!==target||handler.id!==ev.pointerId)return;
        aim(ev);
        const {to,slot}=handler;clear();
        if(moved&&Number.isInteger(to))put(to,slot);
      });
      const cancel=ev=>{if(handler?.owner===target&&handler.id===ev.pointerId)clear();};
      target.addEventListener('pointercancel',cancel);
      target.addEventListener('lostpointercapture',cancel);
      target.addEventListener('click',ev=>{
        if(moved&&ev.detail){ev.preventDefault();ev.stopImmediatePropagation();moved=false;}
      },true);
    }
    for(const [i,m] of M.segments.entries()){
      const b=button(routes,'',()=>put(i),'sj-zone');
      b.append(el('i','sj-ribbon'),el('span','',m.label),el('small','',i===2?'山頂へ':labels[i]));
      all.push(b);
      draggable(b,()=>replacing>=0?replacing:lessons.includes(i)?lessons.lastIndexOf(i):lessons.length);
    }
    for(const i of [0,1]){
      const b=button(slots,'',()=>{
        if(proposed>=0)return put(proposed,i);
        if(lessons[i]!==undefined){lessons.splice(i,1);refresh(true);}
        else{
          hints.classList.remove('sj-again');stand.after(past);
          map.classList.add('sj-ready');all[0].focus({preventScroll:true});
          slots.dataset.edit=String(lessons.length);
          advice.textContent=lessons.length?'明け方の旗はどこにする？':'まず夜の一本。練習したい区間をタップ。';
        }
      },'sj-gap');
      draggable(b,()=>Math.min(i,lessons.length));
    }
    const swap=button(slots,'⇄',()=>{
      if(proposed>=0){refresh();root.Sfx?.play('tick');return;}
      if(lessons.length===2){lessons.reverse();root.Sfx?.play('tick');refresh(true);}
    },'sj-swap');
    swap.setAttribute('aria-label','夜と明け方を入れ替える');
    slots.insertBefore(swap,slots.children[1]);
    mini.addEventListener('keydown',ev=>{
      if(ev.key==='Escape'&&(proposed>=0||map.classList.contains('sj-ready'))){
        ev.preventDefault();ev.stopPropagation();refresh();
      }
    });
    plot.onclick=ev=>{
      const rect=plot.getBoundingClientRect();
      put(Math.max(0,Math.min(4,Math.floor((ev.clientX-rect.left)*5/rect.width))));
    };
    const standing=(run,id)=>{const a=M.raceNotes(run,id).places;a[4]=C.preview(run,id,4).place;return a};

    function previous(id,places){
      memo.replaceChildren();races.replaceChildren();races.hidden=true;
      const notes=h.memory.notes.slice().reverse();
      if(!notes.length)return;
      // 予想した本人がいればその一戦。別の組なら、中盤からの伸び方を見比べる。
      const direction=Math.sign(places[2]-places[4]);
      const same=notes.find(rec=>rec.selections.some(x=>x.dragonId===id));
      const note=same||notes.find(rec=>rec.trace&&Math.sign(rec.trace.midRank-
        rec.selections.find(x=>x.dragonId===rec.trace.dragonId).rank)===direction)||notes[0];
      const focus=same?id:note.trace?.dragonId||note.selections[0].dragonId;
      const lead=note.selections.find(x=>x.dragonId===focus);
      const trace=note.trace?.dragonId===focus?note.trace:null;
      const line=(trace?trace.earlyRank+' → '+trace.midRank+' → ':'')+lead.rank+'着';
      const tape=C.filmFor(owner,note),name=commentaryName(focus);
      memo.append(el('small','','予想手帖　'+note.raceName+'　'+(note.hit?'的中':'外れ')));
      if(tape){
        const recording=button(memo,'▶ '+name+'　'+line,()=>C.show(C.ordinary(tape),{focus,notebook:true,
          title:note.raceName,next:'練習に戻る',endLabel:name+'　'+lead.rank+'着'}),'sf-back sj-recording');
        if(same){
          // 予想手帖で本人に印をつけた実戦だけ、外れた日もその場で見直せる。
          recording.textContent='▶ '+note.raceName+'の'+name+'　'+line;
          races.append(recording);races.hidden=false;
        }
      }else memo.append(el('b','',name+'　'+line));
      memo.append(el('small','','今回の'+n(id)+'　直線途中まで '+[places[0],places[2],places[4]].join(' → ')+'番手'));
    }
    function graph(old,now){
      const svg=(tag,attrs,text)=>{
        const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
        for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
        if(text)node.textContent=text;
        return node;
      };
      const area=svg('svg',{viewBox:'0 0 350 76',preserveAspectRatio:'none',role:'img',
        'aria-label':M.segments.map((m,i)=>m.label+' '+old[i]+'番手から'+now[i]+'番手').join('、')});
      const X=i=>35+i*70,Y=k=>9+(k-1)*8;
      const points=a=>a.map((k,i)=>X(i)+','+Y(k)).join(' ');
      for(const i of [0,1,2,3,4]){
        if(lessons.includes(i))area.append(svg('rect',{x:70*i,y:0,width:70,height:76,fill:'#dda743',opacity:.15}));
        area.append(svg('path',{d:'M'+X(i)+' 0v76',stroke:'#c7e5f740'}));
      }
      area.append(svg('polyline',{points:points(old),fill:'none',stroke:'#98cbdb','stroke-width':2.5,'stroke-dasharray':'4 4'}));
      area.append(svg('polyline',{points:points(now),fill:'none',stroke:'#ffcf6b','stroke-width':3.2,'stroke-linejoin':'round'}));
      now.forEach((k,i)=>{
        const x=X(i),y=Y(k);
        area.append(svg('circle',{cx:x,cy:y,r:9,fill:'#fff0be'}));
        area.append(svg('text',{x,y:y+4,fill:'#3b2536','text-anchor':'middle','font-size':12,'font-weight':900},String(k)));
      });
      plot.replaceChildren(area);
    }
    function refresh(edited=false){
      replacing=proposed=-1;delete slots.dataset.edit;delete slots.dataset.ask;
      map.classList.remove('sj-ready');all.forEach(z=>z.classList.remove('sj-suggested'));
      swap.textContent='⇄';swap.setAttribute('aria-label','夜と明け方を入れ替える');
      const nextDraft={key:[selected,team,club,...lessons].join(':'),id:selected,team,club,lessons:lessons.slice()};
      if(previousDraft&&previousDraft.key!==nextDraft.key)rewind=previousDraft;
      previousDraft=nextDraft;
      undo.hidden=!rewind;
      if(rewind){
        undo.title=n(rewind.id)+'　'+(rewind.lessons.map(i=>M.segments[i].label).join('・')||'練習前');
        undo.setAttribute('aria-label','直前の練習案に戻す　'+undo.title);
      }
      letter.replaceChildren();letter.hidden=true;road.replaceChildren();road.hidden=true;
      const partner=teams[selected];
      invite.hidden=!partner;
      if(partner){
        const replay=partner.photo,round=replay.round??pages.indexOf(replay);
        const frame=printOf(site+round+(replay.side===selected?'-side':''),replay.stamp);
        const pic=el('img');
        pic.src=frame||'images/'+h.places[site]+'.webp';pic.alt='';
        const copy=el('span'),route=partner.lessons.map(k=>M.segments[k].label).join('・');
        copy.append(el('b','','ミミと'+n(selected)+'　／　町と'+n(partner.id)),
          el('small','',n(partner.id)+'は'+route));
        invite.replaceChildren(pic,art(partner.id),copy,el('strong','',team?'協力中 ✓':'頼む'));
        invite.setAttribute('aria-pressed',String(team));
      }
      plan=J.rehearse(site,selected,lessons,club,team);
      const response=audience();
      const compare=club?J.rehearse(site,selected,[],true):base;
      const old=standing(compare.run,selected),now=standing(plan.run,selected);
      const trial=lessons.length===2,prior=compare.run.rows.find(d=>d.id===selected),after=plan.run.rows.find(d=>d.id===selected);
      if(invited){
        lineup.firstChild.setAttribute('aria-pressed',String(!club&&!team));
        lineup.lastChild.setAttribute('aria-pressed',String(club));
      }
      quote.textContent=team?partner.hint:(club?extra:voices)[site][Number(expanded)];
      film.textContent='▶ '+n(subject())+'を追ってみる';
      const saved=prior.time-after.time;
      const q=plan.reply,split=J.improvement(compare.run,plan.run,selected);
      for(const b of candidate.children)b.setAttribute('aria-pressed',String(b.dataset.id===selected));
      portrait.src=art(selected).src;portrait.alt=n(selected);
      const buddy=plan.pairs.find(pair=>pair.includes(selected)).find(id=>id!==selected);
      const mate=byId(buddy),self=byId(selected);
      previous(selected,now);
      baseline.setAttribute('aria-label',n(selected)+'の練習前の走りを観る');
      tag.textContent=team?spotNames[site]+'と一緒に練習':n(buddy)+'と走る';
      title.textContent=n(selected);
      quirk.textContent=tendencies[selected];
      advice.textContent=!lessons.length?'練習する区間をタップ。同じ場所に二本でもＯＫ。':
        n(selected)+'　'+(Math.abs(saved)<.005?'練習前と同じタイム':saved>0?'練習前より '+saved.toFixed(2)+'秒短縮':'練習前より '+(-saved).toFixed(2)+'秒遅い');
      past.replaceChildren();
      const awayRecord=lastPlace();
      past.hidden=!awayRecord||awayRecord.lessons.join('')===lessons.join('');
      const firstVisit=!past.hidden&&!lessons.length;
      hints.classList.toggle('sj-again',firstVisit);
      if(firstVisit)hints.prepend(past);else stand.after(past);
      if(!past.hidden){
        const {town,plan:prior,lessons:awayFlags}=awayRecord;
        const at=spotNames[town],route=awayFlags.map(i=>M.segments[i].label).join('・');
        const same=button(past,'',()=>{
          // 客席にも映像にも、別の町で自分が試した案との差を出す。
          lastRun={away:town,id:selected,run:prior.run,count:flagCount(prior),worked:true};
          lessons=awayFlags.slice();refresh(true);root.Sfx?.play('unfold');
        },'sj-away');
        same.append(art(selected),el('span','',at+'の「'+route+'」をここで試す'),el('b','','⚑ '+flagCount(prior)+'/10'));
        same.setAttribute('aria-label',n(selected)+'と'+at+'で試した「'+route+'」を'+spotNames[site]+'でも試す　応援の旗'+flagCount(prior)+'本');
      }
      graph(old,now);
      all.forEach((z,i)=>{
        const count=lessons.filter(k=>k===i).length;
        if(hasPen){
          // 手帖を持つと、この子が公開練習で実際に抜かれた区間を見抜ける。
          z.classList.toggle('sa-mark',i>0&&old[i]>old[i-1]);
        }
        z.dataset.flags=String(count);z.setAttribute('aria-pressed',String(!!count));
        const taught=mate.ab0[i]>self.ab0[i];
        const small=z.querySelector('small');
        if(taught){
          const mentor=art(buddy,n(buddy)+'直伝');
          mentor.draggable=false;
          small.replaceChildren(mentor,['出足','平地','上り','谷へ','末脚'][i]);
        }else small.textContent=i===2?'山頂へ':labels[i];
        z.setAttribute('aria-label',M.segments[i].label+'、'+(taught?n(buddy)+'に教わった':'')+labels[i]+'に旗を置く。現在'+count+'本');
      });
      Array.from(slots.children).filter(d=>d!==swap).forEach((b,i)=>{
        const empty=lessons[i]===undefined;
        b.textContent=(i?'明け方 ':'夜 ')+(empty?(i&&!lessons.length?'二本目':'旗を置く'):M.segments[lessons[i]].label+' ×');
        b.disabled=!!(i&&!lessons.length);
        b.className=empty?'sj-gap':'sj-picked';
        b.title=empty?'区間を押すか、ここから運ぶ':'旗を押して外すか、ほかの区間に移す';
      });
      readout.replaceChildren();
      board.hidden=!lessons.length;
      const compareFilm=(id,k)=>C.comparison(compare.run,plan.run,id,k).play();
      readout.setAttribute('aria-label','練習前との差（秒）。押すと区間ごとに走りを見比べられます');
      split.gain.forEach((v,i)=>{
        const key=button(readout,'',()=>compareFilm(selected,i),'sj-checkpoint');
        const part=el('span',lessons.length&&split.best===i?'sj-fast':v<-.005?'sj-slower':v>.005?'sj-faster':'');
        const time=Math.abs(v)<.005?'—':(v>0?'−':'＋')+Math.abs(v).toFixed(2);
        part.append(el('small','',M.segments[i].label),el('b','',time));
        part.title=M.segments[i].label+'　練習前 '+split.was[i].toFixed(2)+'秒 ／ 今 '+split.now[i].toFixed(2)+'秒';
        key.setAttribute('aria-label',part.title+'　映像を見比べる');
        key.append(part);
      });
      reaction.replaceChildren();
      if(lessons.length){
        const list=J.reactions(compare.run,plan.run,selected);
        // まず本人の変化。別の子まで反応したら、その子も自分で追える。
        const self=list.find(d=>!d.other),neighbor=list.find(d=>d.other);
        for(const d of [self,neighbor]){
          if(!d)continue;
          const b=button(reaction,'',()=>compareFilm(d.id,d.k),'sj-change');
          b.append(art(d.id),el('span','',M.segments[d.k].label+'　'+n(d.id)+'、'+d.line),el('i','','▶'));
        }
        if(!self&&!neighbor){
          const k=split.best,gain=split.gain[k];
          const b=button(reaction,'',()=>compareFilm(selected,k),'sj-change');
          const note=gain>.005?M.segments[k].label+'で '+gain.toFixed(2)+'秒短縮':'別の区間を試そう';
          b.append(art(selected),el('span','',n(selected)+'　'+note),el('i','','▶'));
        }
      }
      actions.replaceChildren();
      if(!goal.hidden){
        reveal();
        if(edited&&lessons.length&&album.evaluate(selected,compare.run,plan.run).won){
          collect(selected,{site,lessons:lessons.slice(),club,team});
        }
      }
      swap.disabled=!trial||lessons[0]===lessons[1];
      const found=lessons.length>0&&!q;
      if(found){
        const segment=M.segments[split.best].label;
        const gain=split.gain[split.best];
        const helped=team?n(partner.id)+'と見てたよ！　':'';
        quote.textContent=helped+n(selected)+'の'+segment+'、'+(gain>.005?'練習前より'+gain.toFixed(2)+'秒も速い！':'今の走りをもう一度見たいよ！');
        film.textContent='▶ '+n(selected)+'の'+segment+'を見比べる';
      }
      swap.classList.remove('sj-question');
      board.classList.toggle('sj-success',found);
      // 一旗で歓声が出ても次のタップ位置を動かさない。続ける／この案で行く、どちらも選べる。
      if(found){
        stand.after(actions);
        if(edited)root.Sfx?.play('cheer');
      }else road.after(actions);
      // 夜の一本ですでに届いたなら、もう一本を消化させない。
      if(trial||found){
        if(edited)J.remember(history,selected,lessons,club,plan);
        if(q&&s.atlas){
          const context={id:selected,club,team,teams,lessons,invited,history,n,notes:h.memory.notes};
          const tip=advise(context);
          coach.suggest(ui,letter,context,tip,follow);
          // 別の子に引き継がず、いま追っている子と走れる道。撮り直す時はその一枚を明示する。
          if(tip?.kind==='friend'&&!partner){
            photoRequest(ui,{...s,...rest()},selected,road,save,n,true);
            road.hidden=!road.childElementCount;
          }
        }
        const reverse=q&&!swap.disabled&&!J.rehearse(site,selected,lessons.slice().reverse(),club,team).reply;
        if(!q){
          message.textContent='「もう一度見たい！」　'+spotNames[site]+'から歓声が上がった。';
          button(actions,'本番で追う区間を選ぶ',()=>save('trialDesk',{club,team,focus:{id:selected,segment:lessons.at(-1)},lessons:lessons.slice(),student:selected,campNotes:history.slice(),camp:null,watch:null}),'sf-primary');
        }else{
          message.textContent=reverse?'惜しい！　夜と明け方を入れ替えたら？':
            response?response:
            !letter.hidden?'まだ力を出せるよ。'+spotNames[site]+'から声がした。':
            plan.run.spread<.22?'惜しい！　競り合う相手を見てみよう。':
            partner&&!team?'まだ力を出せるかも。町に'+n(partner.id)+'を頼む？':
            q.kind==='単勝'?'追いかける子の走りにも注目。'+spotNames[site]+'の声を聞こう。':
            'まだ力を出せる子がいそう。'+spotNames[site]+'の声を聞こう。';
          swap.classList.toggle('sj-question',!!reverse);
          button(actions,'旗を置き直す',()=>{
            lessons=[];refresh();
            if(heading.getBoundingClientRect().top<0)mini.scrollIntoView({block:'start'});
          },'sf-back');
        }
        button(actions,'練習前と見比べる',()=>compareFilm(selected,split.best),'sf-back');
      }else{
        message.textContent=lessons.length?response||'次は得意を伸ばす？　苦手を補う？':
          '接戦になるほど、客席に赤い旗が増えるよ。';
      }
      cases.replaceChildren();
      if(history.length){
        const best=J.nearest(history);
        const won=history.find(e=>e.clear&&e.id===selected&&!!e.club===club&&!!e.team===team);
        if(!found&&won&&trial){
          const part=won.lessons.map(i=>M.segments[i].label).join('・');
          button(road,'総立ちになった「'+part+'」に戻す',()=>{
            lessons=won.lessons.slice();refresh();root.Sfx?.play('unfold');
            stand.scrollIntoView({block:'center'});
          },'sf-primary ss-undo');
          road.hidden=false;
        }
        cases.append(el('small','','今夜の試走　／　タップでもう一度'));
        for(const entry of history){
          const b=button(cases,'',()=>{
            selected=entry.id;lessons=entry.lessons.slice();club=!!entry.club;team=!!entry.team;expanded=false;refresh();
            if(candidate.getBoundingClientRect().top<0)candidate.scrollIntoView({block:'start'});
          },'sj-history');
          if(entry.clear)b.classList.add('sj-won');
          else if(best===entry&&history.length>1&&!history.some(d=>d.clear))b.classList.add('sj-nearest');
          b.append(art(entry.id,n(entry.id)),el('span','',(entry.team?'町と　':entry.club?'合同　':'')+entry.lessons.map(i=>M.segments[i].label).join('・')),el('b','',entry.clear?'総立ち！':best===entry&&entry.spread<.22?'あと一歩':'見直す'));
          b.setAttribute('aria-label',n(entry.id)+'の試走を開く　'+b.textContent);
        }
      }
      if(road.hidden&&trial&&!found&&!team&&!partner&&s.atlas)photoRequest(ui,{...s,...rest()},selected,cases,save,n,true);
      film.hidden=!history.length;
      reveals.hidden=found||team||expanded||film.hidden;
      // 明け方の旗を置いたら、変化と次の一手が同時に見える位置へ。
      if(edited&&trial&&actions.getBoundingClientRect().bottom>innerHeight-8)actions.scrollIntoView({block:'nearest'});
    }
    refresh();
  }
  // 号外は通常の連載・日々の記事を押し出さない別冊。クリアするまで結末を伏せる。
  function appendIssue(host,p){
    const book=p?.shingan?.festival,s=book?.story;
    if(!s?.journal||!s.clips?.length)return;
    const finished=!!p.flags?.gameCleared;
    let pages,result=null;
    try{
      pages=J.pages(s);
      if(finished)result=root.ShinganFestival.outcome(root.ShinganFestival.restore(p));
    }catch(_){return;}
    if(finished&&(!result?.success||result.provenance!=='island-report-v1'))return;
    const title=id=>commentaryName(id);
    const box=document.createElement('article');box.className='sj-special';
    function add(parent,tag,css,text){
      const d=document.createElement(tag);d.className=css;if(text)d.textContent=text;parent.append(d);return d;
    }
    add(box,'small','',finished?'ミミの紀行　／　神兎大レース特別号':'ミミの紀行　／　公開練習の取材中');
    const last=result?.order?.at(-1);
    if(finished&&s.readAloud){
      const d=selectedPage(s,pages);
      const jacket=add(box,'div','sj-jacket');
      jacket.append(coverPhoto(s,d,s.cover-1,last,title));
      add(jacket,'h2','',coverTitle(d,last,title));
      const peek=add(box,'button','sj-check-print','特別号の表紙を開く');peek.type='button';
      peek.onclick=()=>root.RondoSpread.jacket(peek,jacket.firstChild,coverTitle(d,last,title),credit(d));
      root.RondoSpread?.offer(box,s,jacket.firstChild,coverTitle(d,last,title),last,title(last),credit(d));
    }else add(box,'h2','',finished?'一着のあとに、聞こえた音':'坂の向こうも、見てみたい。');
    if(finished){
      const after=add(box,'div','sj-afterword');
      function choice(id,img,text,note,open){
        const b=add(after,'button','sj-tomorrow');b.type='button';b.dataset.who=id;b.onclick=open;
        const icon=add(b,'img');icon.src=img;icon.alt='';
        const lines=add(b,'span');add(lines,'b','',text);add(lines,'small','',note);add(b,'i','','›');
      }
      if(s.hillPhoto&&s.coverSource!=='hill'){
        const print=add(box,'figure','sj-hill-kept');
        print.append(coverPhoto(s,hillPrint(),-1,last,title));
        add(print,'figcaption','','坂でいちばん大きな、わたしの旗　／　撮影　おばあさん');
      }
      if(typeof kmTourPartyAvailable==='function'&&kmTourPartyAvailable().includes('celestia')){
        choice('celestia','images/cast/stand/celestia_smile.webp','セレスティアと島めぐり','「今日はどこを歩こうか？」',()=>{
          kmTourSetChoice('celestia');renderKonronMap();
        });
      }
      if(typeof poroGourmetUnlocked==='function'&&poroGourmetUnlocked()&&typeof renderPoroGourmet==='function'){
        choice('poro','images/dragons/poro.png','ポロのグルメレース','クリアのおまけ　／　食べ物を集めて走ろう',renderPoroGourmet);
      }
      if(!after.childElementCount)after.remove();
      const first=root.FirstFlight?.filmButton?.(p,'特別号に戻る');
      if(first)box.append(first);
      const g=result.other.readers.find(x=>x.rate>1);
      const entry=last==='poro'&&root.RondoSpread?.note(s.wingMark);
      add(box,'p','',entry?'八着、ポロ。'+entry.sentence:title(last)+'が着いたとき、'+(s.flagWave?'わたしも、旗を振っていました。':'隣で、まだ旗が鳴っていました。')+'　次のページに初めて、八着の子の名前から書きました。');
      if(g)add(box,'p','',g.name+'が読んでくれたのは、もうひとつのレース。'+title(g.pick)+'の複勝で、千コインが'+Math.round(g.rate*1000).toLocaleString('ja-JP')+'コインに。');
    }
    const strip=add(box,'div','sj-strip');
    const letter=add(box,'p','sj-reader');
    for(const [i,d] of pages.entries()){
      const who=title(d.id);
      const play=add(strip,'button','');play.type='button';
      const im=coverPhoto(s,d,i,last,title);im.alt='';play.append(im);
      add(play,'small','',spotNames[d.crowd]);add(play,'b','','▶ '+who);
      play.onclick=async()=>{
        letter.textContent=(J.partner(d.source)?d.source.by+'　':'')+readerVoice(d);
        if(J.partner(d.source)&&d.side){
          const again=add(letter,'button','sj-second-film','▶ '+title(d.side)+'を追った映像も見る');
          again.type='button';again.onclick=()=>otherPage(s.town,d.round??i,d,title);
        }
        try{await playPage(s.town,d.round??i,d,title);}
        catch(_){letter.textContent='映像を再生できませんでした。もう一度開いてください。';}
      };
    }
    const extra=J.otherPrints(s,pages);
    if(extra.length){
      const drawer=add(box,'details','sj-negatives');
      add(drawer,'summary','','別の号と、読者のカメラ　'+extra.length+'枚');
      const tray=add(drawer,'section','sj-outtakes');
      for(const d of extra){
        const b=add(tray,'button','sj-outtake');b.type='button';
        b.append(coverPhoto(s,d,d.photoKey===s.coverSource?s.cover-1:-1,last,title));
        add(b,'small','',d.second?d.source.by:spotNames[d.origin]+'号');
        add(b,'b','','▶ '+title(d.second?d.side:d.id));
        b.onclick=()=>playPage(d.origin,d.round,d,title,d.second);
      }
    }
    letter.textContent='写真を押すと、撮った瞬間の前後をもう一度観られます。';
    if(root.ShintoWorks?.approved(s)){
      const gate=add(box,'section','kw-archive');
      const again=add(gate,'button','kw-flight',''),test=add(gate,'button','kw-preview','八頭で試走');
      const road=root.ShintoWorks.approved(s);
      const summary=()=>{
        const w=root.ShintoWorks.memories(p);
        again.textContent=w.best?'ポロと飛ぶ　鈴 '+w.best+'/15　'+(w.company+1)+'頭':'ポロと飛ぶ　自分たちのレース場';
      };
      summary();
      again.type='button';again.onclick=()=>root.ShintoFlight.open(root.ShintoWorks.memories(p),async result=>{
        const ok=await root.ShinganOfficial.keepOpening(p,road,result);
        if(again.isConnected)summary();
        return ok;
      });
      test.type='button';test.onclick=()=>root.ShintoWorksUI.watch(s.star||'poro','紀行に戻る');
      const print=add(gate,'button','kw-print','観戦案内を刷る');
      print.type='button';print.onclick=()=>root.ShintoNotice.open(s.star);
    }
    const gifts=Object.entries(J.delivery(s));
    if(gifts.length){
      const readers=add(box,'details','sj-keepsakes');
      add(readers,'summary','','島からの返信　'+gifts.length+' / 3');
      const buttons=add(readers,'div','sj-gifts');
      for(const [site,d] of gifts){
        const b=add(buttons,'button','');b.type='button';
        b.append(root.ShinganAlbum.request(site));
        add(b,'small','','▶ '+spotNames[site]);
        b.onclick=()=>playPage(site,d.round,d,title,!!d.side);
      }
      if(gifts.length===3)groupPhoto(readers);
    }
    if(finished){
      if(book.active?.training&&s.focus?.id&&root.ShinganReport?.showFinal){
        const watch=add(box,'button','sj-rerun','▶　神兎大レース　八頭の中継を観る');
        watch.type='button';
        watch.onclick=()=>root.ShinganReport.showFinal(shinganRun(book.active.training),s,true);
        if(root.ShintoWorks?.approved(s)){
          const camera=add(box,'button','sj-rerun sw-camera','自分で通した道　／　八頭と門前町を撮影');
          camera.type='button';
          camera.onclick=()=>root.ShinganFinish.courseCamera(shinganRun(book.active.training),s,s.star||s.focus.id,'紀行へ戻る');
        }
        if(!s.raceCover&&validProof(s.raceProof)){
          const take=add(box,'details','sj-keepsakes');
          add(take,'summary','','自分で撮った本番の一枚');
          const shot=add(take,'img','sj-print-kept');
          shot.src=s.raceProof;shot.alt='聖龍レースの記念写真';
        }
        root.ShinganFinish?.scorecard(box,shinganRun(book.active.training),s);
      }
      if([1,2,3].includes(s.nightPrint)&&root.ShinganAtlas?.motor(s)){
        const pages=add(box,'details','sj-keepsakes');
        add(pages,'summary','','夜市で撮った、最初の一枚');
        const take=add(pages,'figure','sa-souvenir');
        take.dataset.take=String(s.nightPrint);
        const shot=add(take,'img');
        shot.alt='常連の整備士';shot.loading='lazy';
        shot.src='images/story/late/'+(s.nightPrint===1?'night_drive':'night_wink')+'.webp';
        add(take,'figcaption','','カメラを直してくれた人。今度は、わたしと一緒に！');
      }
      root.IslandMailUI?.audience(box,s,true);
      root.StableParadeUI?.offer(box,p);
      const link=add(box,'details','sj-letter');
      add(link,'summary','','次の号へ　／　セレスティアさんに手渡した一部');
      add(link,'p','',root.ShinganFinale.followUp(p));
      link.ontoggle=()=>{
        if(link.open)flipbook(link,root.ShinganFinale.folioTopic(s));
        else link.querySelector('.sj-flipbook')?.remove();
      };
      const photo=root.ShinganAtlasUI?.postcard?.(p,s);
      if(photo)link.append(photo);
      if(s.atlas){
        root.ShinganAlbum?.strip(box,p);
        root.ScoutField?.link(box,p);
      }
      if(s.readAloud){
        const lake=add(link,'img','');
        lake.src='images/story/late/lake_grace.webp';lake.alt='ダコン湖で授かった聖龍の加護';
      }
    }else{
      const back=add(box,'button','sj-pitch','第５話の続きへ');back.type='button';back.onclick=()=>renderShinganRace();
    }
    host.append(box);
  }
  // 次号は取材した子の動きを六枚に。手帖を送っても演出が会話を送らない。
  function flipbook(host,id){
    const titles={miruka:'内に入る一瞬',rosso:'帽子を見つけた！',baran:'根元から、ひと節ずつ',momu:'下りの、その前に',raika:'船よりも速く',gando:'霧の向こうの羽音',rubel:'音がする前に',seram:'凪から横風へ'};
    if(!Object.hasOwn(titles,id)||typeof _rcDragonRigV2!=='function')return;
    const rig=_rcDragonRigV2(id);
    if(!rig)return;
    const leaf=document.createElement('button'),paper=document.createElement('canvas');
    paper.width=660;paper.height=304;
    const ctx=paper.getContext('2d');if(!ctx)return;
    leaf.className='sj-flipbook';leaf.type='button';leaf.hidden=true;
    leaf.setAttribute('aria-label',commentaryName(id)+'　'+titles[id]+'。一枚ずつめくる');
    leaf.append(paper);host.append(leaf);
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index=0,timer,ready=false;
    function paint(i){
      index=i;
      const u=i/5,bend=u*u*(3-2*u),wave=Math.sin(u*Math.PI);
      const sea=id==='raika',turn=id==='miruka',hill=id==='momu',fog=id==='gando';
      const x=turn?98+115*u:sea?84+164*u:116+72*u;
      const y=turn?90-26*bend:hill?80-15*wave+9*u:sea?65-5*wave:79-5*wave;
      ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,330,152);
      ctx.lineCap='round';ctx.lineWidth=1.3;ctx.strokeStyle='#696448';
      function line(a,b,c,d,e,f){
        ctx.beginPath();ctx.moveTo(a,b);ctx.quadraticCurveTo(c,d,e,f);ctx.stroke();
      }
      ctx.save();
      ctx.beginPath();ctx.rect(0,22,330,106);ctx.clip();
      ctx.strokeStyle=sea?'#578d9c':'#aa926788';
      if(sea||fog){
        for(let j=0;j<33;j++){
          const a=((j*73-i*11+450)%390)-48,b=(sea?98:33)+(j*31%(sea?30:88));
          line(a,b,a+12,b-3,a+18+j%25,b);
        }
        if(sea){
          ctx.fillStyle='#4c6872';ctx.beginPath();ctx.moveTo(147,105);ctx.lineTo(183,105);
          ctx.lineTo(175,111);ctx.lineTo(153,111);ctx.fill();
          ctx.beginPath();ctx.moveTo(163,79);ctx.lineTo(163,103);ctx.lineTo(179,103);ctx.fill();
        }
      }else{
        for(let j=0;j<4;j++){
          const h=hill?91:112;
          line(-1,h+6*j,180,h+(turn?0:-13)+6*j,336,(turn?32:hill?139:102)+8*j);
        }
      }
      if(turn||hill){
        ctx.strokeStyle='#b95036';ctx.lineWidth=1.8;ctx.setLineDash([3,5]);
        if(turn)line(11,97,157,97,276,30);
        else line(14,88,139,14,231,115);
        ctx.setLineDash([]);
      }
      if(id==='rosso'){
        ctx.fillStyle='#c99046';ctx.beginPath();ctx.ellipse(277,87,15,4,0,0,Math.PI*2);ctx.fill();
        ctx.fillRect(269,78,16,10);ctx.fillStyle='#a53824';ctx.fillRect(268,82,18,3);
        ctx.strokeStyle='#71402a';line(271,95,278,101,284,94);
        line(272,103,258,101,253,91+6*Math.cos(i*3));
      }
      if(fog||id==='seram'){
        ctx.strokeStyle='#548695';ctx.lineWidth=1.5;
        for(let j=0;j<3;j++){
          const q=14+j*8+(fog?i*4:0);
          if(fog){ctx.beginPath();ctx.arc(332,77,q+25,2.65,3.65);ctx.stroke();}
          else if(i>1)line(305,30+j*9,290,42+j*9,279-10*i,40+j*10);
        }
      }
      const unit=RC_DSP_H*(RC_SIZE_MUL[id]||1);
      const scale=Math.min(82/unit,69/rcDragonSpriteHalfW(id,1)),half=rcDragonSpriteHalfW(id,scale);
      const tilt=turn?-.26*wave:hill?.29*(u-.45):id==='rosso'?-.18*wave:0;
      ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
      const extension=id==='rubel'?[-.5,-.54,-.48,.62,1,-.87][i]:
        id==='seram'?[-.76,-.6,-.72,-.2,.6,1][i]:Math.sin(u*2*Math.PI);
      const beat={phase:u*Math.PI*2,power:1,heave:0,chest:0,amplitude:1,extension,recovery:Math.max(0,-extension)};
      rcDrawDragonRigV2(ctx,{id,scale,x:half,y:unit*scale/2,gait:i*.79,beat});
      ctx.restore();
      if(id==='baran'){
        // 炎のある尾をなぞる、観察用の朱筆。絵の尾から離れた炎を増やさない。
        ctx.strokeStyle='#b63f20';ctx.lineWidth=2;
        ctx.beginPath();
        for(let j=0;j<=i+1;j++)ctx.lineTo(x-half*(.33+j*.099),y+22-.67*j*j);
        ctx.stroke();
        const j=i+1,a=x-half*(.33+j*.099),b=y+22-.67*j*j;
        ctx.fillStyle='#ffb343';ctx.beginPath();ctx.arc(a,b,3,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle='#583c2f';ctx.font='bold 13px serif';ctx.fillText(commentaryName(id)+'　'+titles[id],12,17);
      ctx.fillStyle='#a44732';ctx.font='bold 12px serif';ctx.fillText((i+1)+' / 6',284,17);
      for(let k=0;k<6;k++){
        ctx.fillStyle=k===i?'#ae472e':'#caba9b';ctx.fillRect(13+k*32,137,27,4);
      }
      ctx.fillStyle='#6b4c35';ctx.fillText('めくる　▷',246,143);
    }
    function turnPage(){
      if(!leaf.isConnected||rig.bad)return;
      if(!_rcRigV2Ok(id)){timer=setTimeout(turnPage,100);return;}
      if(!ready){leaf.hidden=false;ready=true;paint(0);}
      else paint((index+1)%6);
      if(!reduce)timer=setTimeout(turnPage,index===5?1100:230);
    }
    leaf.onclick=e=>{e.stopPropagation();if(dragged&&e.detail)return;clearTimeout(timer);paint((index+1)%6);};
    let start=null,dragged=false;
    leaf.onpointerdown=e=>{dragged=false;start=e.clientX;};
    leaf.onpointermove=e=>{
      if(start===null||Math.abs(e.clientX-start)<12)return;
      dragged=true;clearTimeout(timer);paint((index+(e.clientX<start?1:5))%6);start=e.clientX;
    };
    leaf.onpointercancel=leaf.onpointerup=()=>{start=null;};
    timer=setTimeout(turnPage,0);
  }
  // Keep the actual prints and reader replies together, even after the roll stops.
  function endingPages(p){
    const book=p?.shingan?.festival,s=book?.story;
    if(!s?.journal||!s.clips?.length||!book.active?.receipt?.success)return [];
    const result=root.ShinganFestival.outcome(root.ShinganFestival.restore(p));
    if(!result?.success||result.provenance!=='island-report-v1')return [];
    const pages=J.pages(s),last=result.order.at(-1),n=id=>commentaryName(id);
    const cards=[];
    function card(label,img,title,body){
      const leaf=document.createElement('article');
      leaf.className='edr-leaf';
      for(const [tag,text] of [['small',label],['b',title],['p',body]]){
        if(!text)continue;
        const line=document.createElement(tag);
        line.textContent=text;leaf.append(line);
        if(tag==='small')leaf.append(img);
      }
      cards.push(leaf);
    }
    const old=[...new Set([last,...pages.map(d=>d.id),...result.order])]
      .map(id=>root.ShinganBaton?.pageFor(book.active.snapshot,id))
      .filter(Boolean).sort((a,b)=>b.weight-a.weight)[0];
    if(old){
      const im=document.createElement('img');
      im.src='images/dragons/'+old.id+'.png';im.className='sj-dragon';im.alt=n(old.id);
      card(old.race.raceName+'　／　'+(old.race.hit?'○':'×'),im,
        n(old.id)+'　'+old.early+' → '+old.mid+' → '+old.rank+'着',
        '丸とバツの隣に、あの日の走りが残ってる。');
    }
    const cover=selectedPage(s,pages);
    const seen=new Set();
    for(const d of [cover,...pages]){
      if(!d||seen.has(d.crowd))continue;
      seen.add(d.crowd);
      const place=d.source?.by||spotNames[d.crowd];
      const reply=d.hill||d.racePhoto?'':readerVoice(d);
      const print=coverPhoto(s,d,d===cover?s.cover-1:pages.indexOf(d),last,n);
      let illustration=print;
      if(!d.second&&print.className==='sj-dragon'&&d.shot?.caught&&!d.shot.solo&&d.shot.rival){
        const other=document.createElement('img');
        other.src='images/dragons/'+d.shot.rival+'.png';other.alt=n(d.shot.rival);
        illustration=document.createElement('div');
        illustration.className='edr-pair';
        illustration.append(other,print);
      }
      card(d===cover?'特別号の表紙':'ミミの紀行　／　'+d.place,
        illustration,coverTitle(d,last,n),
        reply?(place||'')+'「'+reply+'」':'');
    }
    const keepsake=root.ShinganAtlasUI?.postcard?.(p,s);
    if(keepsake){
      const item=keepsake.querySelector('.sa-gift img');
      card('次の紀行に同封した一枚',keepsake,item?.alt||'','');
    }
    if(!cover?.racePhoto&&validProof(s.raceProof)){
      card('わたしが撮った聖龍レース',coverPhoto(s,racePage(s.raceProof),-1,last,n),'わたしたちの道を、八頭が駆けた','');
    }
    const wave=Array.isArray(s.standWaves)&&s.standWaves.find(m=>m&&result.order.includes(m.id)&&
      Number.isInteger(m.section)&&m.section>=0&&m.section<5&&C.answeringFace(m));
    if(s.hillPhoto&&!cover?.hill){
      card('旗を縫ってくれた人の一枚',coverPhoto(s,hillPrint(),-1,last,n),'坂でいちばん大きな、わたしの旗','おばあさん「見えたとも！」');
    }
    if(wave){
      const im=document.createElement('img');
      im.src='images/cast/stand/mob_'+C.answeringFace(wave)+'.webp';
      im.alt='旗に応えてくれた人';im.className='sj-guest';
      card('聖龍レース　／　'+['ゲート','海岸','登り','降り','直線'][wave.section],im,
        n(wave.id)+'に旗を振ったら',C.answerAt(wave.section,wave.seat&&wave.id));
    }
    card(s.cover===0?'特別号の表紙　／　決勝線の向こうで':'決勝線の向こうで',coverPhoto(s,null,-1,last,n),'八着　'+n(last),
      last==='poro'?(root.RondoSpread?.note(s.wingMark)?.ink||'旗を振る子に、ポロが翼の先で返事をした。'):'最後の一頭が通り過ぎるまで、旗の音がしていた。');
    return cards;
  }

  root.ShinganJournalUI={focusScout,waveBack,endingPages,coverProof,validProof,keepOriginal,printCache,flipbook,render,photoRequest,appendIssue,readerVoice,playPage};
})(window);
