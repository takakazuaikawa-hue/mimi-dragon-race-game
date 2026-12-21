// 島の応援リレー。開通試走の通過記録だけを読み、客席から三か所で旗を渡す。
// 記録は竜のIDだけ。順位差や報酬は読み直す。公式の訓練値・買い目・抽選に渡さない。
(function(root){
  'use strict';
  const C=root.ShinganCinema;
  const ids=()=>SHINGAN_ROSTER.map(d=>d.id);
  const name=id=>commentaryName(id);
  const sites=['浜','坂','谷'];
  const crowds=['桟橋の船乗り','朝市の店主','旗の人'];
  const replies=['岸壁まで人が走ってきた！','店の奥からも声がする！','坂の裏まで旗が続いた！'];
  const badge=['海','陸','空'];
  function opening(){return shinganRun(Object.fromEntries(SHINGAN_ROSTER.map(d=>[d.id,d.ab0.slice()])))}
  function rank(run,i,id){return run.passLog[i][ids().indexOf(id)]}
  function measure(run,i,id){
    const was=rank(run,i,id),now=rank(run,i+1,id);
    return {id,was,now,gain:Math.max(0,was-now)};
  }
  function best(run){
    let max=0;
    function walk(k,used,score){
      if(k===3){max=Math.max(max,score);return;}
      for(const id of ids())if(!used.includes(id))walk(k+1,[...used,id],score+measure(run,k,id).gain);
    }
    walk(0,[],0);return max;
  }
  function results(picks,run=opening()){
    if(!Array.isArray(picks)||picks.length!==3||new Set(picks).size!==3||!Array.from(picks).every(id=>ids().includes(id)))return null;
    const rows=picks.map((id,i)=>measure(run,i,id));
    return {rows,score:rows.reduce((a,d)=>a+d.gain,0),max:best(run)};
  }
  function clue(run,i,id){
    const j=ids().indexOf(id),rankNow=run.passLog[i],times=run.splits[i];
    const hint={
      goka:rankNow[j]>(run.passLog[i-1]?.[j]||1)?i?'前の区間で抜かれ、火がついた':'出足で先を越され、火がついた':'抜かれると次で燃える',
      raiou:rankNow[j]===1?'先頭で雷をまとう':'先頭を譲ると気落ちする',
      glaze:'そばの子の気性を穏やかにする',
      souten:rankNow[j]>=3?'前に二頭以上。追うのは得意':'二番手以内では力を抜く',
      fugaku:['地力が自慢。登りはもっと得意','登りの強さは島一番','登りと違い、下りは苦手'][i],
      poro:times[j]-Math.min(...times)<=.5?'先頭まで半秒以内。粘れる！':'先頭まで半秒超。離されると弱い',
      yomi:['まだ眠そう。降りを待とう','そろそろお目覚め。得意は降り','降りで一気に目が覚める'][i],
      phenix:'出遅れるけれど最後の直線が強い'
    };
    return hint[id];
  }
  // 手帖には「外れ」でも、途中で何番手まで上がったかを残している。
  // 当時の着順だけで走りを補完しない。実際に印をつけた一頭の通過記録を読む。
  function pageFor(memory,id){
    let best=null;
    for(const race of memory?.notes||[]){
      if(race.trace?.dragonId!==id)continue;
      const row=race.selections?.find(x=>x.dragonId===id);
      if(!row||![race.trace.earlyRank,race.trace.midRank,row.rank].every(x=>Number.isInteger(x)&&x>0))continue;
      const early=race.trace.earlyRank,mid=race.trace.midRank,rank=row.rank;
      const climb=Math.max(0,early-mid,mid-rank);
      const weight=Number(!race.hit)*2+Number(climb>0);
      if(!best||weight>best.weight||weight===best.weight&&race.completedRace>best.race.completedRace)
        best={id,race,early,mid,rank,climb,weight};
    }
    return best;
  }
  function oldPick(memory){
    for(const race of memory?.notes||[]){
      const chosen=race.selections?.find(row=>ids().includes(row.dragonId));
      if(chosen)return {id:chosen.dragonId,title:race.raceName+'で推した'+name(chosen.dragonId)};
    }
    return null;
  }
  // 夜の再戦記録は当時の練習にだけ結びつける。案を替えたら新しい挑戦。
  function routeKey(s){
    return JSON.stringify([s.town,s.focus?.id,!!s.team,!!s.club,s.lessons]);
  }
  function night(s,run){
    return s.nightBaton?.route===routeKey(s)?results(s.nightBaton.picks,run):null;
  }
  function invitations(s,run){
    return night(s,run)||results(s.baton);
  }
  // 八頭の試走で、ミミと町がそれぞれ担当した区間だけ。旗を選ぶ前は時計を見せない。
  function practice(s,id,i){
    const k=i+1;
    if(s.focus?.id===id){
      const a=s.lessons||[],night=a[0]===k,dawn=a[1]===k;
      if(night||dawn)return night&&dawn?'二度練習':night?'夜の練習':'明け方の練習';
    }else if(s.team&&root.ShinganJournal){
      const mate=root.ShinganJournal.invitation(s.town,s.focus?.id);
      if(mate?.id===id&&mate.lessons.includes(k))return '町と練習';
    }
    return '';
  }
  function play(ui,memory,prior,trial=null){
    const {el,art,button}=ui;
    const run=trial||opening(),movie=C.festival(run,true),t=movie.timeline;
    const note=oldPick(memory),forecast=ui.p.flags?.shrineForecast;
    const reference=trial&&opening();
    const earlier=reference&&results(ui.r.story.baton,reference);
    const story=ui.r.story;
    const learned=(id,i)=>trial&&practice(story,id,i);
    const before=trial&&root.ShinganJournal.rehearse(story.town,story.focus.id,[],!!story.club).run;
    const first=earlier?.rows[0].id||note?.id||(ids().includes(forecast)?forecast:'fugaku');
    const picks=[],tickets=new Map(ids().map(id=>[id,pageFor(memory,id)]));
    const ticketLine=r=>r.early+' → '+r.mid+' → '+r.rank+'着';
    let kept=null,lastTry=null;
    movie.race.cup=(trial?'夜明けの練習':'開通試走')+'　応援リレー';
    function mount({dlg,rail,player,recording,exit}){
      dlg.classList.add('s5-live','sb-race');
      rail.className='s5-rail s5-direct sb-rail';
      let i=0,mode='start',focus=first,from,to,meter,label,record,total,banked;
      const reset=key=>{
        dlg.dataset.shot=mode=key;
        rail.replaceChildren();dlg.scrollTop=0;
      };
      const points=()=>picks.reduce((v,id,k)=>v+measure(run,k,id).gain,0);
      recording.waitForClip=true;
      function header(text){
        const bar=el('div','sd-meta');
        banked=picks.slice(0,i).reduce((v,id,k)=>v+measure(run,k,id).gain,0);
        total=el('small','','合計　'+(mode==='run'?banked:points())+' 頭抜き');
        bar.append(el('b','',text),total);
        if(mode==='pick'){
          const help=button(bar,ui.p.flags?.batonHelp?'？':'？ 新',()=>{
            const sheet=el('dialog','sb-rules');
            sheet.setAttribute('aria-label','応援リレーの遊び方');
            sheet.append(el('b','','旗を渡すのは三回'),el('p','','今の並びと、次の地形を見よう。同じ子を選べるのは一度だけ。'),
              el('p','','入口で５番、出口で３番なら２頭抜き。下がっても０点。三回の合計で勝負！'),
              el('p','','◎は予想手帖にいる子。昔の着順を押すと、当時の通過順が見られます。記録を持ち帰ると、抜いた子の応援が本番でも聞こえます。旗は声援だけ。'));
            button(sheet,'リレーに戻る',()=>sheet.close(),'sf-primary');
            sheet.onclose=()=>{sheet.remove();help.focus({preventScroll:true})};
            dlg.append(sheet);sheet.showModal();
            if(!ui.p.flags?.batonHelp){setStoryFlag('batonHelp',true);saveGame();help.textContent='？';}
          },'sb-exit sb-help');
          help.setAttribute('aria-label','応援リレーの遊び方');
        }
        const leave=button(bar,'戻る',()=>exit(),'sb-exit');
        leave.setAttribute('aria-label','リレーを終えて'+(trial?'中継席':'工事図')+'に戻る');
        rail.append(bar);
      }
      function choose(){
        reset('pick');
        header(crowds[i]+'　'+(i+1)+'/3');
        const old=(lastTry||prior||earlier)?.rows[i];
        rail.append(el('strong','sd-ask',sites[i]+'で抜くのは？　'+(old?'前回は'+name(old.id)+'で＋'+old.gain:'同じ子は一度だけ')));
        const sheet=el('div','sb-order'),desc=el('div','sb-tip'),go=el('div','sd-menu');
        sheet.setAttribute('role','group');
        sheet.setAttribute('aria-label',sites[i]+'の入口を通った順');
        if([...tickets.values()].some(Boolean))desc.classList.add('sb-with-ticket');
        rail.append(sheet,desc,go);
        const start=button(go,'',()=>race(focus),'sd-main');
        const order=ids().sort((a,b)=>rank(run,i,a)-rank(run,i,b));
        const buttons=new Map();
        const frame=Math.max(...t.dragons.map(d=>d.times[i]));
        function select(id){
          if(picks.includes(id)||mode!=='pick')return;
          focus=id;
          for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(key===id));
          const rankNow=rank(run,i,id),front=order[rankNow-2];
          const split=run.splits[i];
          const gap=front?(split[ids().indexOf(id)]-split[ids().indexOf(front)]).toFixed(2):'';
          const card=tickets.get(id);
          const lesson=learned(id,i);
          const info=el('span','',clue(run,i,id));
          if(lesson)info.prepend(el('b','sb-trained',lesson));
          desc.replaceChildren(info);
          if(!card&&desc.classList.contains('sb-with-ticket'))desc.append(el('small','','◎ は手帖に残した子'));
          if(card){
            const line=button(desc,'◎ 手帖　'+(card.race.hit?'的中':'外れ')+'　'+ticketLine(card)+' ›',()=>{
              const page=el('dialog','sb-rules sb-book');
              page.setAttribute('aria-label','予想手帖の一戦');
              page.append(el('small','',card.race.raceName+'　／　'+(card.race.hit?'的中':'外れ')),el('b','',name(id)),art(id,''));
              const chart=el('div','sb-memo');
              for(const [k,r] of [card.early,card.mid,card.rank].entries()){
                const cell=el('span');
                cell.append(el('small','',['序盤','中盤','決勝線'][k]),el('strong','',r+(k===2?'着':'番手')));
                chart.append(cell);
              }
              const gain=card.early>card.mid?'中盤までに'+(card.early-card.mid)+'つ上がった。':card.mid>card.rank?'中盤から'+(card.mid-card.rank)+'つ上がった。':'あの日の序盤は'+card.early+'番手。今日は？';
              page.append(chart,el('p','',gain+(card.race.hit?'':'外れた日のことも、書いておいてよかった。')));
              const back=button(page,'今の'+name(id)+'に戻る',()=>page.close(),'sf-primary');
              page.onclose=()=>{page.remove();line.focus({preventScroll:true})};
              dlg.append(page);page.showModal();back.focus();
            },'sb-memo-link');
            line.title=card.race.raceName;
          }
          start.textContent=front?name(id)+'に旗を振る　'+name(front)+'まで '+gap+'秒':'先頭のため抜けません';
          start.disabled=!front;
          recording.until=frame;
          player.followClip(id,front||null);player.playClip(t.byId[id].times[i],true);
        }
        for(const id of order){
          const b=button(sheet,'',()=>{select(id);root.Sfx?.play('tick')},'sb-dragon');
          b.dataset.id=id;b.disabled=picks.includes(id);buttons.set(id,b);
          if(tickets.get(id))b.append(el('i','sb-mark','◎'));
          b.append(art(id,''),el('small','',b.disabled?'済':rank(run,i,id)+'番'),el('b','',name(id)));
          const lesson=learned(id,i);
          if(lesson)b.append(el('i','sb-trained','練習'));
          b.setAttribute('aria-label',name(id)+'、'+rank(run,i,id)+'番手、'+(lesson?lesson+'、':'')+clue(run,i,id)+(tickets.get(id)?'、予想手帖に記録あり':''));
        }
        if(old&&!picks.includes(old.id))focus=old.id;
        select(!picks.includes(focus)&&rank(run,i,focus)>1?focus:order.find(id=>rank(run,i,id)>1&&!picks.includes(id)));
      }
      function race(id){
        if(mode!=='pick'&&mode!=='result')return;
        reset('run');
        record=measure(run,i,id);
        from=t.byId[id].times[i];
        to=t.byId[id].times[i+1];
        header(sites[i]+'の出口まで');
        label=el('strong','sd-ask',name(id));meter=el('progress','sd-progress');meter.max=1;
        const keys=el('div','sd-menu');
        rail.append(label,meter,keys);
        const marker=button(keys,'旗を振る',()=>{},'sb-wave');
        const flags=el('div','sj-bank');
        for(let j=0;j<9;j++){const f=el('i');f.style.setProperty('--k',j);flags.append(f)}
        C.flagGesture(marker,dir=>{
          if(mode!=='run')return;
          flags.style.setProperty('--lean',dir*19+'deg');
          flags.classList.remove('is-cheering');void flags.offsetWidth;flags.classList.add('is-cheering');root.Sfx?.play('flagCloth');
        });
        const stage=dlg.querySelector('.rc-stage');
        stage?.querySelector('.sj-bank')?.remove();stage?.append(flags);
        button(keys,'出口まで送る',finish,'sb-skip');
        recording.until=to;
        player.followClip(id);player.playClip(from);
        root.Sfx?.play('wingRush');
      }
      function finish(){
        if(mode!=='run')return;
        dlg.querySelector('.rc-stage .sj-bank')?.remove();
        reset('result');
        const {id,was,now,gain}=record;
        picks[i]=id;
        if(i===2&&(!kept||results(kept,run).score<=points()))kept=picks.slice();
        player.playClip(to,true);
        root.Sfx?.play(gain?'fieldBell':'unfold');
        header(name(id)+'　'+was+' → '+now+'番手');
        const row=el('div','sd-result'+(gain?' good':''));
        const line=el('div');
        line.append(el('b','',gain?gain+'頭抜き！　'+replies[i]:was===now?now===8?'追いつけず。次は誰を追う？':'同じ番手で通過。':'後ろの子に抜かれた。'));
        const better=ids().filter(d=>!picks.slice(0,i).includes(d)).map(d=>measure(run,i,d)).sort((a,b)=>b.gain-a.gain)[0];
        const slip=tickets.get(id);
        const advice=gain&&slip&&!slip.race.hit?(now===1&&slip.mid===1?'あの日も途中で先頭に！　ここだったんだ。':
          slip.early>slip.mid?'あの日も'+slip.early+'番手から'+slip.mid+'番手に。目のつけどころ、悪くなかった！':
          'あの日は'+slip.rank+'着で外れ。今日は、ここで旗を振れた！'):
          better.gain>gain?name(better.id)+'　'+better.was+' → '+better.now+'番手。'+clue(run,i,better.id):clue(run,i,id);
        const recent=learned(id,i);
        if(recent){
          const practiceRun=measure(before,i,id);
          const {gain:cuts}=root.ShinganJournal.improvement(before,run,id);
          const saved=cuts[i+1];
          const time=Math.abs(saved)<.005?'':Math.abs(saved).toFixed(2)+'秒'+(saved>0?'短縮':'遅い');
          line.append(el('small','',recent+'　'+time+'（練習前 '+practiceRun.was+' → '+practiceRun.now+'番手）'));
        }else line.append(el('small','',advice));
        row.append(art(id,''),line);rail.append(row);
        const keys=el('div','sd-menu');rail.append(keys);
        button(keys,'▶ 再生',()=>race(id),'sb-repeat');
        button(keys,'選び直す',()=>{picks.length=i;focus=id;choose()},'sb-retake');
        button(keys,i===2?'みんなの席へ':sites[i+1]+'に旗を渡す',()=>{
          if(i<2){i++;choose()}else end();
        },'sd-main');
        // 応援を連打した最後の指が、同じ位置に出た「選び直す」に届かないようにする。
        const controls=Array.from(keys.children);
        controls.forEach(b=>{b.disabled=true});
        setTimeout(()=>{if(keys.isConnected)controls.forEach(b=>{b.disabled=false})},520);
      }
      function end(){
        reset('home');
        const report=results(picks,run);
        rail.append(el('strong','sd-ask',report.score===report.max?'島の最高記録！　'+report.score+'頭抜き！':'合計 '+report.score+'頭抜き　／　最高 '+report.max+'頭'));
        const line=el('div','sb-route');
        function retryFrom(j){
          lastTry=report;
          picks.length=j;i=j;focus=report.rows[j].id;
          choose();root.Sfx?.play('tick');
        }
        for(const [j,r] of report.rows.entries()){
          const item=button(line,'',()=>retryFrom(j),'sb-from');
          item.setAttribute('aria-label',(j?'それまでの旗を残して':'')+sites[j]+'からやり直す　'+name(r.id)+'が'+r.gain+'頭抜き');
          item.append(art(r.id,''),el('small','',badge[j]+'　＋'+r.gain));
          if(!earlier)item.append(el('small','sb-was',name(r.id)+'　'+r.was+'→'+r.now));
          if(earlier){
            const past=measure(reference,j,r.id);
            item.append(el('small','sb-was',name(r.id)+'　前は＋'+past.gain));
          }
          item.append(el('b','',sites[j]+'からやり直す'));
        }
        rail.append(line);
        const bestScore=Math.max(prior?.score||0,results(kept,run).score);
        rail.append(el('div','sb-tip',bestScore>report.score?'前の'+bestScore+'頭抜きを残すよ。':report.score?'抜いた子の名前を、本番の応援席で呼ぼう！':'前の区間の旗は残して、途中から試せるよ。'));
        const keys=el('div','sd-menu');rail.append(keys);
        button(keys,bestScore+'頭抜きの記録を持ち帰る',()=>exit(),'sd-main');
      }
      return {begin:choose,tick(u){
        if(mode!=='run')return;
        if(u>=to-.000001){finish();return}
        const pos=t.standingsAt(u).indexOf(record.id)+1;
        label.textContent=name(record.id)+'　'+pos+'番手'+(pos<record.was?'　'+(record.was-pos)+'頭抜き！':'');
        const sum='合計　'+(banked+Math.max(0,record.was-pos))+' 頭抜き';
        if(total.textContent!==sum)total.textContent=sum;
        meter.value=(u-from)/(to-from);
      },result:()=>kept};
    }
    return C.show(movie,{focus:first,journal:true,from:t.phaseEndTaus[0],to:t.phaseEndTaus[3],title:movie.race.cup,mount});
  }
  root.ShinganBaton={results,invitations,night,routeKey,play,pageFor,oldPick,opening,measure,clue,practice};
})(window);
