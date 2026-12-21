// 公開練習を取材する。見た結果を写真として残し、後で別の子からも見直す。
(function(root){
  'use strict';
  const P=root.ShinganPress, M=root.ShinganPairs;
  const chapters={press:'マクラと公開練習へ',pick:'走りを予想する',clip:'取材映像を見る',desk:'取材の返事を読む',find:'映像の子を探す',coach:'サケに映像を届ける',proof:'夜明けの手帖'};
  const lesson={
    flag:[
      ['旗の人','海岸ではしんがり。登りで二頭も抜いていたよ。あの子、眠ってなんかなかった。','登りで目が覚めてたんだな。フガクと一緒に、坂の入口から駆け上がる練習だ。'],
      ['船の乗客','峡谷を出て、まだ五番手だった子。直線だけで三番手まで上がってきたよ。','目が覚めりゃあ、あの脚だ。旗の人に、坂の下から最後まで並んで見てもらおう。']
    ],
    pier:[
      ['朝市の店主','飛び出した時は六番手だったよ。海岸が終わる頃には、もう二番手だったのさ。','あの子は出たあとで本気になる。グレイズに付き合ってもらって、出足からあの勢いを出してみよう。'],
      ['船の乗客','峡谷を出たときは七番手だった。そこから、一息に四番手まで駆け上がった子だよ。','あの翼を、谷を出る前から開けたらな。船から見てもらおう。峡谷の降りをもう一度だ。']
    ],
    stall:[
      ['朝市の店主','ゲートでいちばん遅れた子。ゴールまで撮ってくれてたんだね。いつの間にか四番手さ。','海岸で離されたってのに、あの追い上げか。漁師の連中に帆を出してもらおう。平地の風を読む稽古だ。']
    ]
  };
  const tips={
    1:'まずは海岸。ゲートで出遅れた子にも、ここなら追い上げる距離がある。',
    2:'火山の坂だ。先に飛ばしてきた子は、ここで首が上がる。登りに強い子はどこだろう。',
    3:'風は谷の向こうから。坂が苦手な子にも、ここは追い風だ。',
    4:'前の子ばかり見てたらもったいない。直線で急に羽音が大きくなる子がいる。'
  };
  const people={flag:'mob_fan',pier:'mob_harbor_guide',stall:'mob_vendor'};

  const sound=id=>root.Sfx?.play(id);
  function render(ui,h){
    const {app,button,el,art,r}=ui;
    const {n,hero,say,note,detail,save,go,back,choice,panel,windowDesk,rules,briefs,towns,places,tendencies}=h;
    const s=r.story,site=s.town,step=s.reportStep;
    const clips=s.clips||[],t=P.rehearsal(site,clips.length>0&&!s.cameras),reports=s.journal?root.ShinganJournal.pages(s):P.show(t,clips);
    const broadcast=reports.find(d=>d.live),total=reports.reduce((a,d)=>a+d.orders,0);
    const attachment=s.source&&s.callout;
    if(step==='press'){
      const first=t.rounds[0];
      hero('公開練習　／　'+towns[site].title,'「一着はいいよ。途中を見せて」',places[site]);
      note(towns[site].day);
      say('mimi','最初は'+first.segment+'です。ここからぐっと前に出る子を、わたしが当ててみせますっ。','happy');
      say('makura','島じゅうに生中継できるのは一回。ここだって思ったら、合図して！','smile');
      const stops=el('div','s5-stops');
      for(const point of t.rounds){
        const cell=el('div');
        cell.append(el('b','',point.segment),el('small','',briefs[point.crowd].who));
        if([attachment,s.boardHelper].includes(point.crowd))cell.append(el('strong','','カメラ × 2'));
        stops.append(cell);
      }
      app.append(stops);
      go(M.segments[first.from].label+'の通過順を見る','pick',{cameras:2});
      say('celestia','わたしも隣、いい？　ミミちゃんの予想を聞きたいな。','smile');
      const box=detail('今日の四組と、号外の予約');
      box.append(el('p','','追うのは毎回違う子。順位が一つ上がるたびに予約が一部、三区間で各三部まで。生中継の場面は三倍。外しても映像が残る。'));
      const duos=el('div','sp-pairs');box.append(duos);
      for(const pair of t.pairs){
        const duo=el('div');
        duo.append(...pair.map(id=>art(id)),el('small','',pair.map(n).join('と')));duos.append(duo);
      }
      box.append(el('small','','一緒に練習して、お互いの得意な飛び方を覚えた四組。'));
      for(const at of new Set([attachment,s.boardHelper].filter(Boolean))){
        const origin=at===attachment?s.source.title+'を添えて頼んだ':'一緒に映像を観た';
        box.append(el('p','',origin+briefs[at].who+'が、'+t.rounds.find(r=>r.crowd===at).segment+'でもう一頭撮ってくれる。'));
      }
      back('ほかの催しを考える','town');return;
    }
    if(step==='pick'){
      const i=reports.length,round=t.rounds[i],at=round.crowd;
      const field=P.field(t,round.from),used=new Set(clips.map(c=>c.id));
      const shots=el('div','sp-stages');
      for(const [j,part] of t.rounds.entries()){
        const cell=el('span',j===i?'now':'',part.segment);
        if(j<i)cell.append(el('small','',n(clips[j].id)+(clips[j].live?'・中継':'')));
        shots.append(cell);
      }
      app.append(shots);
      const ask=el('div','sp-ask');
      ask.append(el('small','',M.segments[round.from].label+'を通過　／　号外 '+total+'部の予約'),el('b','',round.segment+'で順位を上げる子は？'));
      app.append(ask);
      const grid=el('div','sp-grid'),info=el('section','sp-info');
      app.append(grid,info);
      // 線を越える前までの情報だけで読む。順位を丸暗記しなくても、
      // 今の並びで癖が出るか、なぜこの場所で伸びそうかを比べられる。
      function observe(d){
        const roster=SHINGAN_ROSTER,k=roster.findIndex(c=>c.id===d.id),who=roster[k];
        const seconds=t.run.splits[round.from],behind=seconds[k]-Math.min(...seconds);
        const glaze=seconds[roster.findIndex(r=>r.id==='glaze')];
        const close=Math.abs(seconds[k]-glaze)<=SG_CHILL_RANGE;
        const head=d.pos===1,turn=round.to;
        const lost=d.pos>(d.last||1);
        const h={
          goka:lost?'抜かれたばかり。怒ると速い':'さっき抜いた分、少し気が緩むかも',
          raiou:head?'先頭で調子が上がる':'捕まると気落ちする',
          souten:d.pos>2?'前に'+(d.pos-1)+'頭。追うのが大好き':'先頭が近いと気が緩みがち',
          poro:behind<=.5?'先頭のすぐそばで粘る':'先頭と離れると不安そう',
          yomi:turn>=3?'下りから目が覚めてくる':'前半はまだ眠たそう',
          fugaku:turn===2?'島一番の登り脚':turn===3?'下りで失速しがち':'周りの動きに動じない',
          phenix:turn===4?'出遅れても末脚は鋭い':'直線までに離されたくない',
          glaze:'そばの子の気持ちを落ち着ける'
        };
        const calm=close&&['goka','raiou','souten','poro'].includes(d.id);
        const feeling=d.id==='goka'&&d.last===d.pos?'抜かれると燃える。今は落ち着いている':h[d.id];
        return {line:(feeling||tendencies[d.id])+'。'+(calm?'そばにグレイズ。少し穏やかだ。':''),
          trait:who.mult[turn]>=1.05?round.segment+'は得意':who.mult[turn]<=.96?round.segment+'は苦手':tendencies[d.id]};
      }
      const cards=new Map();
      const choose=d=>{
        for(const [key,b] of cards)b.setAttribute('aria-pressed',String(key===d.id));
        info.replaceChildren();
        const name=n(d.id),start=d.pos,now=el('b','',name+'　'+start+'番手');
        const reading=observe(d),peek=el('div','s5-reading'),text=el('div');
        text.append(now,el('p','',reading.line));peek.append(art(d.id),text);info.append(peek);
        sound('tick');
        let side=null;
        if(extra){
          const ask=el('div','sp-helper s5-assist');
          ask.append(el('b','',briefs[at].who+'にもう一頭頼める'),el('small','','その子も順位が上がれば一部追加。主役には数えない。'));
          const options=el('div','sp-side');ask.append(options);info.append(ask);
          for(const friend of field){
            if(friend.pos===1||friend.id===d.id)continue;
            const pick=button(options,n(friend.id),()=>{
              side=side===friend.id?null:friend.id;
              for(const node of options.children)node.setAttribute('aria-pressed',String(node.dataset.id===side));
            },'sr-plain');
            pick.dataset.id=friend.id;pick.setAttribute('aria-pressed','false');
          }
        }

        const submit=live=>{
          sound(live?'wingRush':'unfold');
          return save('clip',{clips:clips.concat({id:d.id,live,...(side?{side}:{})})});
        };
        if(!broadcast)button(info,name+'を生中継する　×３',()=>submit(true),'sf-primary sp-live');
        button(info,(broadcast?'':i===2?'中継せず、':'中継を残して、')+name+'を追う',()=>submit(false),broadcast?'sf-primary':'sf-back');
        info.scrollIntoView({block:'nearest'});
      };
      for(const d of field){
        const taken=used.has(d.id);
        const b=button(grid,'',()=>choose(d),'sp-runner');
        cards.set(d.id,b);b.dataset.id=d.id;b.setAttribute('aria-pressed','false');
        const pos=el('span','sp-rank',d.pos+'位'),txt=el('div');
        b.disabled=taken||d.pos===1;
        const summary=observe(d).trait;
        const subtitle=summary.includes(round.segment+'は')?summary:!d.last?SHINGAN_ROSTER.find(a=>a.id===d.id).q:d.last===d.pos?'前と同じ':d.last+'位から'+(d.pos<d.last?'上昇':'後退');
        txt.append(el('b','',n(d.id)),el('small','',taken?'取材済み':d.pos===1?'現在先頭':subtitle));
        b.append(pos,art(d.id),txt);
      }
      info.setAttribute('aria-live','polite');
      info.append(el('p','',tips[round.to]));
      const extra=attachment===at||s.boardHelper===at;
      if(extra)detail(briefs[at].who+'のカメラ').append(el('p','',attachment===at?(s.source.reply||s.source.title+'を目印に、同じ場所から別の子を撮ってくれる。'):'一緒に応援した人が、ここでもう一頭撮ってくれる。'));
      if(i===0)back('取材の約束を確認する','press');
      else album();
      return;
    }
    if(step==='clip'){
      const i=reports.length-1,entry=reports[i],at=entry.crowd;
      const title=el('div','sp-ask');
      title.append(el('small','',(entry.live?'島じゅうに生中継':'マクラのカメラ')+'　／　'+entry.place),el('b','','「'+n(entry.id)+'、ここで前へ！」'));
      app.append(title);
      const replay=(clip=entry)=>root.ShinganCinema.clip(t.run,clip);
      const frame=el('div','s5-frame');
      const place=el('img','s5-field'),star=art(entry.id,n(entry.id));
      place.src='images/'+places[at]+'.webp';place.alt='';
      frame.append(place,star);app.append(frame);
      button(frame,'▶ '+n(entry.id)+'をもう一度',()=>replay({...entry,live:false}),'s5-camera');
      const earned=entry.gain>0;
      const alternatives=P.field(t,entry.to).filter(d=>d.pos<d.last&&d.id!==entry.id).sort((a,b)=>(b.last-b.pos)-(a.last-a.pos));
      const surprise=alternatives[0],extra=surprise?n(surprise.id):'';
      const label=n(entry.id)+'　'+entry.before+'位 → '+entry.after+'位';
      const out=el('div','sp-update');
      out.append(el('b','',label),el('span','',earned?'号外 ＋'+(entry.orders-entry.bonus)+'部':'順位は上がらず'));
      app.append(out);
      const missed=[
        'あっ、'+extra+'のほうだ！　海岸に入って、ぐっと伸びたよ。',
        'ほら、'+extra+'！　坂で'+(surprise?.last-surprise?.pos)+'つも上がったぞ！',
        'ちょっと巻き戻せる？　下りで追い上げた'+extra+'が映ってるよ。',
        'あっ、'+extra+'が来てた！　最後、あの子だけ羽音が変わったよ。'
      ][entry.to-1];
      const thanks={flag:'おっ、来たっ！　……旗、しまわなくてよかった。次も教えてくれよ。',
        pier:'船の向こうから来たよ！　隣で寝てた子まで起きて見てる。',
        stall:'今の見たかい！　ごめん、手を叩いちゃった。お釣り、いくらだっけ？'};
      say(people[at],earned?thanks[at]:surprise?missed:'並びはそのままだね。次の区間も見たいな。');
      if(entry.side){
        const sub=n(entry.side)+'　'+entry.sideBefore+'位 → '+entry.sideAfter+'位';
        note(briefs[at].who+'の映像　／　'+sub+(entry.bonus?'。こちらからも予約が一部届いた。':'。'));
      }
      const second=entry.side||(!earned&&surprise?.id);
      if(second){
        const other=P.field(t,entry.to).find(d=>d.id===second);
        const cut={...entry,id:second,before:other.last,after:other.pos,live:false};
        button(app,'▶ 同じところで'+n(second)+'を追う',()=>replay(cut),'sf-back s5-noteplay');
      }
      if(entry.live)say('celestia',earned?'あ、今ね、ずっと向こうの席でも同じ名前を呼んでたよ。':'……ふふ。ミミちゃんが外したら、今度はあの人が予想を始めた。','smile');
      if(i<2)go('次は'+t.rounds[i+1].segment+'へ','pick');
      else go('一着の写真を受け取る','desk');
      album();
      replay().catch(e=>console.error(e));return;
    }
    if(step==='desk'){
      if(s.atlas){
        // 読者のいた場所から、まだ見せ場を作れる一頭へ。配当の確認は好きなときだけ。
        const voice={
          flag:['旗の人','ヨミ、坂に来てから目が覚めたみたいだった。もうちょっと早く起きてくれりゃあなあ。','yomi'],
          pier:['船の乗客','ゴウカ、飛び出すのは遅かったのに、船のそばまで来たら、もう追いついてた！','goka'],
          stall:['朝市の店主','あんなに離されたフェニックスが、直線で一気に！　海岸で粘れてたらねえ。','phenix']
        }[site];
        const [who,words,student]=voice;
        const J=root.ShinganJournal,offers=J.photoTeams(s,reports);
        const delivered=J.offer(s,reports),print=reports.find(d=>J.fulfills(site,d));
        const invited=s.chase&&Object.hasOwn(offers,s.chase)&&offers[s.chase];
        const focus=invited?.photo||print||reports.find(d=>offers[d.id]);
        const subject=invited?s.chase:delivered?J.guest(site):focus?.id||student;
        const invitation={
          flag:'ゴウカの旗、二本いるな。隣で走るグレイズにも一本。あの二頭で練習しないか？',
          pier:'ヨミの隣をグレイズが飛んだら、船からでも涼しいかな？　二頭で飛ぶとこ、見たいな。',
          stall:'店先で子どもたちがさ、ポロとグレイズなら、どっちが先に海まで行くかなって。'
        };
        const call=el('section','sj-letter');
        const bg=el('img');bg.src='images/'+places[site]+'.webp';bg.alt='';
        call.append(bg,art(subject,n(subject)),el('small','',who+'から、ミミへ'),
          el('p','',invited?invited.hint:delivered?invitation[site]:focus?offers[subject].hint:words));
        if(focus){
          const side=focus.side===subject&&J.partner(focus.source);
          const target=side?focus.side:focus.id;
          const play=button(call,'▶ '+n(target)+'の一枚',()=>root.ShinganJournalUI.playPage(site,focus.round??reports.indexOf(focus),focus,n,side),'sj-watch-film');
          play.setAttribute('aria-label','届けた写真の前後を再生　'+n(target));
        }
        app.append(call);
        const fresh={focus:null,lessons:null,watch:null,club:null,team:null,chase:null};
        if(invited){
          const id=s.chase;
          const help=button(app,n(id)+'と練習　／　'+who+'に'+n(invited.id)+'を頼む',
            ()=>save('studio',{...fresh,student:id,camp:null,team:true}),'sf-primary ss-reunite');
          help.dataset.student=id;
        }
        button(app,'八頭の練習手帖を開く',()=>save('studio',{...fresh,student:s.camp?.id||subject}),invited?'sf-back':'sf-primary');
        if(delivered||Object.keys(offers).length){
          const inbox=el('section','sj-reader-mail');
          if(delivered){
            const b=button(inbox,'',()=>save('studio',{...fresh,student:J.guest(site),camp:null,club:true}),'sj-followup sj-replied');
            const copy=el('span');
            copy.append(el('b','',n(J.guest(site))+'とグレイズ'),el('small','','読者のお誘いで練習の組を替える'));
            b.append(art(J.guest(site)),art('glaze'),copy,el('i','','›'));
          }
          if(Object.keys(offers).some(id=>id!==s.chase))inbox.append(el('small','','写真への返信　／　もう一頭は町に任せる'));
          for(const [id,mate] of Object.entries(offers)){
            if(invited&&id===s.chase)continue;
            const b=button(inbox,'',()=>save('studio',{...fresh,student:id,camp:null,team:true}),'sj-followup');
            b.dataset.student=id;
            const copy=el('span');
            copy.append(el('b','','ミミと'+n(id)),el('small','',who+'と'+n(mate.id)));
            b.append(art(id),art(mate.id),copy,el('i','','›'));
          }
          app.append(inbox);
        }
        const desk=detail('ミズの窓口　／　公開練習の写真と配当');
        const familiar=ui.p.kurashi?.onsenDeadheatSeen||ui.p.flags?.onsenDeadheatHeard;
        const strip=button(desk,'',()=>{
          const C=root.ShinganCinema,movie=C.festival(t.run,true);
          return C.show(movie,{focus:t.reply.id,from:movie.timeline.crossings[0].tau-.084,
            title:'公開練習　決勝線',next:'窓口に戻る'});
        },'sj-wire');
        const shot=el('img');
        shot.src='images/story/late/finish_pair.webp';
        shot.alt=t.leaders.map(n).join('と')+'が並んで一着';
        if(t.leaders.includes('goka'))strip.classList.add('sj-fire');
        strip.append(shot,el('b','','一着同着'),el('span','','▶ 決勝線を観る'));
        desk.append(el('p','',familiar?'ミズ「温泉で話したわね。同着の単勝は元返しよ」':'ミズ「同着の単勝は元返し。千コインが千コインのままよ」'));
        windowDesk(t,desk);rules();
        back('取材を続ける','contact');return;
      }
      const [a,b]=t.leaders,third=t.reply.id;
      const row=el('div','sp-podium');app.append(row);
      for(const id of [a,b,third]){
        const card=el('div',id===third?'third':'');
        card.append(el('span','',id===third?'三着':'一着'),art(id),el('b','',n(id)));row.append(card);
      }
      const familiar=ui.p.kurashi?.onsenDeadheatSeen||ui.p.flags?.onsenDeadheatHeard;
      say('mizu',(familiar?'温泉で話したでしょう？　':'この島ではね、')+'同着なら元返し。単勝の千コインは千コインのままよ。');
      windowDesk(t);rules();album();
      if(s.atlas)back('取材を続ける','contact');return;
    }
    if(step==='find'){
      const third=t.reply.id,idx=s.thread||0;
      const bet=s.ticket?s.ticket.ids.map(n).join('と')+'の'+s.ticket.kind:n(third)+'の複勝';
      say('celestia',(s.answer===third?'うん、わたしも。':'わたしなら、')+bet+'。ここで増やして、帰りにあんパンを二つ買えるね。','smile');
      say('mimi','あっ、三着は、ひとりだ……。');
      say('sake','まだ本気を出し切ってないやつがいる。お前の取材を見て、島の連中が教えてくれたぞ。');
      const stories=lesson[site],evidence=P.witness(site,idx);
      const tabs=el('div','sr-trace-tabs');
      if(stories.length>1){
        app.append(tabs);
        stories.forEach(([who],i)=>{
          const b=button(tabs,who+'の証言',()=>i===idx?undefined:save('find',{thread:i,nominee:null},false),'sr-plain');
          b.setAttribute('aria-pressed',String(i===idx));
        });
      }
      const [who,clue]=stories[idx];
      panel(who+'から届いた声',clue);
      const {from,to}=evidence;
      const cut=el('div','sp-clues');app.append(cut);
      for(const point of [from,to]){
        const film=el('div','sp-film');
        film.append(el('b','',M.segments[point].label+'の通過順'));
        const strip=el('div','sp-strip');film.append(strip);
        for(const d of P.field(t,point)){
          const camera=reports.some(c=>c.id===d.id&&(c.from===point||c.to===point));
          const f=el('div',d.id===s.nominee?'marked':camera?'filed':'');
          f.append(art(d.id),el('span','',d.pos+'位'));
          f.firstChild.alt=n(d.id);f.title=n(d.id);strip.append(f);
        }
        cut.append(film);
      }
      note('話に出てきたのはどの子？　写真と見比べて、サケに知らせよう。');
      const choices=el('div','sr-tabs');app.append(choices);
      for(const d of P.field(t,from)){
        const same=s.nominee===d.id;
        const b=button(choices,'',async()=>{
          if(same)return;
          await save('find',{nominee:d.id},false);
          if(state.ui.screen==='shingan')document.querySelector('.sp-feedback')?.scrollIntoView({block:'nearest'});
        },'sr-tab');
        b.setAttribute('aria-pressed',String(same));b.dataset.id=d.id;b.append(art(d.id),el('small','',n(d.id)));
      }
      if(s.nominee){
        const feedback=el('div','sp-feedback');app.append(feedback);
        const pass=M.raceNotes(t.run,s.nominee).places;
        const where=n(s.nominee)+'　'+M.segments[from].label+pass[from]+'位 → '+M.segments[to].label+pass[to]+'位';
        if(s.nominee===evidence.focus.id){
          say('mimi',where+'。この子だ……！','happy');
          go(n(s.nominee)+'の映像をサケに届ける','coach',{focus:{id:evidence.focus.id}});
        }else{
          note(where+'。'+(pass[from]!==evidence.left?'最初の写真をもう一度見よう。':'その先を走った子が違う。'));
        }
        while(feedback.nextElementSibling)feedback.append(feedback.nextElementSibling);
      }
      album();rules();return;
    }
    if(step==='coach'){
      // サケに渡す一案だけを本番に持ち込む。比較中の数字は手帖の上で毎回白紙から計算する。
      const id=s.focus.id,child=n(id),i=s.thread||0;
      const footage=reports.find(c=>c.id===id||c.side===id);
      const old=M.raceNotes(t.run,id);
      const partner=t.pairs.find(pair=>pair.includes(id)).find(k=>k!==id);
      const banner=el('div','s5-lab');
      const view=el('div','s5-neighbors');
      view.append(art(partner,n(partner)),art(id,child));
      const title=el('div');
      title.append(el('small','','夜の取材手帖　／　相棒は'+n(partner)),el('h2','',child+'と夜の特訓'));
      banner.append(view,title);app.append(banner);
      say('sake',id==='yomi'?'眠そうに見えて、得意なところじゃ目が覚めてる。どこでもう一度、フガクと走らせてやる？':
        id==='goka'?'海岸じゃあんなに飛べるんだ。あの勢い、もっと早く出せないか？':
        site==='stall'?'直線の脚はもう十分だ。長い平地で風に乗れりゃ、追いつけるかもしれないな。':
        '翼が開くのは、谷を出たあとだ。風を受ける瞬間を、もう少し早めてやれないか？');
      if(footage){
        const film={...footage,id,before:old.places[footage.from],after:old.places[footage.to],live:false};
        button(app,'▶　'+(footage.side===id?briefs[footage.crowd].who+'の映像':'ミミが追った場面')+'　'+film.before+'位 → '+film.after+'位',()=>root.ShinganCinema.clip(t.run,film),'sf-back s5-noteplay');
      }
      const sheet=el('section','s5-book');
      sheet.append(el('b','','あと一か所、一緒に練習するなら？'),el('small','','公開練習の通過順　／　選ぶと手帖で走りを比べられる'));
      const track=el('div','s5-tactics'),out=el('div','s5-output'),history=el('div','s5-trials');
      out.setAttribute('aria-live','polite');
      sheet.append(track,out,history);app.append(sheet);
      const trials=new Map();
      function tryRun(segment){
        const focus={id,segment},plan=M.plan(site,s.mate,focus),part=M.segments[segment];
        const line=M.raceNotes(plan.run,id),prior=t.training[id][segment];
        const winning=M.winningTicket(plan.run);
        const rehearsal=root.ShinganCinema.preview(plan.run,id);
        line.places[4]=rehearsal.place;
        for(const [k,b] of Array.from(track.children).entries()){
          b.setAttribute('aria-pressed',String(k===segment));
          const pos=line.places[k];
          b.lastChild.textContent=pos+'位';
          b.lastChild.className=pos<old.places[k]?'up':pos>old.places[k]?'down':'';
        }
        const result=el('div','s5-timing');
        const gained=plan.training[id][segment]-prior;
        result.append(el('b','',child+'　'+part.skill+' ＋'+gained),el('small','','直線は途中までの通過順'));
        const line1=winning?'「ほかの区間でも、試してみたいです！」':'「今の走り、みんなにも見てもらいたいですっ！」';
        out.replaceChildren(result,el('p','',line1));
        if(!winning)button(out,'サケに'+part.label+'の練習を頼んで、最後の試走へ',()=>save('proof',{focus}),'sf-primary');
        button(out,'▶　'+child+'の走りを映像で比べる',()=>root.ShinganCinema.preview(plan.run,id,segment).play(
          'ミミの見立て　／　'+part.label+'の練習','手帖に戻る'),'sf-back s5-noteplay');
        if(!trials.has(segment)){
          const back=button(history,part.label+'　'+(winning?'再生':'中継候補'),()=>tryRun(segment),'sr-plain');
          trials.set(segment,back);
        }
        for(const [k,b] of trials)b.setAttribute('aria-pressed',String(k===segment));
        history.hidden=trials.size<2;
        sound(winning?'tick':'unfold');
        out.scrollIntoView({block:'nearest'});
      }
      for(const [k,seg] of M.segments.entries()){
        const b=button(track,'',()=>tryRun(k),'s5-tab');
        b.dataset.segment=k;
        b.setAttribute('aria-pressed','false');
        b.append(el('b','',seg.label),el('small','',old.places[k]+'位'),el('span','','—'));
      }
      out.append(el('p','','ミミ「一番速い子を、ひとりにしないで走れるかな……」'));
      detail('サケと走りをもう一度考える').append(el('p','',lesson[site][i][2]));
      if(lesson[site].length>1)back('もう一人の声も聞く','find',{thread:1-i,nominee:null,focus:null});
      else back('写真と証言を見直す','find');
      return;
    }
    if(step==='proof'){
      const last=M.plan(site,s.mate,s.focus);
      say('makura','ミミちゃん、本番ではどこから追う？');
      const {id,segment}=s.focus;
      button(app,'▶ '+n(id)+'　'+M.segments[segment].label,()=>root.ShinganCinema.preview(last.run,id,segment).play(n(id)+'の試走','手帖に戻る'),'sf-back');
      if(!M.winningTicket(last.run))go('この区間の中継を頼む','issue',{watch:segment,topic:null});
      back('練習場所をもう一度考える','coach');
      rules();
      album();return;
    }

    function album(){
      const log=detail('取材した走りを見返す　／　号外 '+total+'部');
      for(const d of reports){
        const item=el('div','sp-update');
        item.append(el('b','',d.segment+'　'+n(d.id)),el('span','',d.before+'位 → '+d.after+'位'+(d.live?'　中継':'')));
        button(item,'再生',()=>root.ShinganCinema.clip(t.run,{...d,live:false}),'sr-plain');
        log.append(item);
      }
    }
  }

  root.ShinganPressUI={render,chapters};
})(window);
