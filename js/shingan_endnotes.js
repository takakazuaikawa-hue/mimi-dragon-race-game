// 封を開けた後だけ読めるミミの手帖。以前の試走と本番を同じ券で比べる。
// 見直しは読取専用。保存した試走を復元し、着順や精算額をセーブから信用しない。
(function(root){
  'use strict';
  const J=root.ShinganJournal,M=root.ShinganPairs;
  function slips(run){
    const rows=run.rows,all=[];
    for(const [i,{id}] of rows.entries()){
      const add=(kind,ids)=>all.push({kind,ids,result:M.examine(run,kind,ids)});
      add('単勝',[id]);add('複勝',[id]);
      for(const d of rows.slice(i+1))add('ワイド',[id,d.id]);
    }
    return all;
  }
  // 判定後にだけ開く見開き。町の練習も相棒の分も同一条件にして、担当した一頭の分だけ外して比べる。
  function impact(s,run){
    const id=s?.focus?.id;
    if(!id||!Array.isArray(s.lessons)||!s.lessons.length||!['flag','pier','stall'].includes(s.town))return;
    const attempt=lessons=>J.rehearse(s.town,id,lessons,!!s.club,!!s.team);
    let before,plan;
    try{before=attempt([]);plan=attempt(s.lessons);}catch(_){return}
    if(!before.reply||plan.reply||!plan.run.rows.every((r,i)=>r.id===run.rows[i]?.id&&r.time===run.rows[i].time))return;
    const group=r=>r.rows.slice(0,3).map(d=>({id:d.id,gap:d.time-r.rows[0].time}));
    const past=group(before.run),today=group(run);
    const i=SHINGAN_ROSTER.findIndex(r=>r.id===id);
    const sea=run.passLog[1][i],gate=run.passLog[0][i];
    const lines={
      poro:'海岸でポロが粘ったら、ゴウカが抜かれるのがひとつ先の区間に。火がついたのは最後の直線！',
      glaze:'登りでゴウカのすぐそばにグレイズ。ゴウカが一息つく癖、あの冷気で半分に抑えたんだ。',
      yomi:'海岸ではまだ'+sea+'番手。谷へ飛び込んでからのヨミ、ずっと追いかけててよかった！',
      fugaku:'フガク、登りで稼いだ分を苦手な降りで守った。あの坂、何度も一緒に走ったもんね。',
      phenix:'ゲートを出たときは'+gate+'番手。最後の直線で、あの翼が全部ひっくり返した！',
      goka:'海岸で二番手。あそこからまた抜かれても、ゴウカなら黙ってないって思ってた！',
      raiou:'登りで一度抜かれたライオウが、谷で先頭を取り返した。もう一度、雷が見えた！',
      souten:'二番手に上がると、すぐに気を抜くソウテン。今日はそこまで読んで、一着に書けたよ。'
    };
    // 最後の三頭に届かなかった子も追う。介入は担当の練習だけ。町に頼んだ分は残す。
    const among=today.some(d=>d.id===id);
    const reaction=!among&&J.reactions(before.run,run,id).find(x=>today.some(d=>d.id===x.id));
    const follow=reaction?reaction.id:id;
    const gain=J.improvement(before.run,run,follow);
    const k=reaction?reaction.k:gain.best;
    const at=SHINGAN_ROSTER.findIndex(d=>d.id===follow);
    const traces=[before.run,run].map((r,j)=>({
      order:r.passLog.slice(0,4).map(row=>row[at]),seconds:(j?gain.now:gain.was)[k],
      // ゴウカの時計だけ見ると、隣の子がやったことが見えない。
      coast:follow===id?null:{student:r.passLog[1][i],other:r.passLog[1][at],
        gap:Math.abs(r.splits[1][i]-r.splits[1][at])}
    }));
    return {past,today,id,line:lines[id],label:s.lessons.map(k=>M.segments[k].label).join('・'),
      follow,k,traces,before:before.run};
  }
  function turningPoint(ui,host,s,run,n){
    const m=impact(s,run);
    if(!m)return;
    const {el,art,button}=ui;
    const leaf=el('section','se-impact'),top=el('div'),switches=el('div','se-flips');
    top.append(art(m.id),el('b','',n(m.id)+'と練習した'+m.label));
    const board=el('div','se-board'),meter=el('strong'),explain=el('span');
    const width=Math.max(.2,m.past[2].gap)*1.04;
    board.style.setProperty('--tie',(100*SHINGAN_TIE/width)+'%');
    const rule=el('small','','金色の帯　先頭から'+SHINGAN_TIE.toFixed(2)+'秒以内で同着');
    const lanes=m.today.map(()=>{
      const row=el('div','se-lane'),name=el('span'),track=el('span'),runner=el('i');
      track.append(runner);row.append(name,track);board.append(row);
      return {name,runner};
    });
    const chart=el('div','se-stages');
    const turn=button(chart,'',()=>{
      const film=root.ShinganCinema.comparison(m.before,run,m.follow,m.k,true);
      film.fromLabel='もしも';
      film.select(switches.firstChild.getAttribute('aria-pressed')==='true');
      film.startEarlier=switches.firstChild.getAttribute('aria-pressed')==='true';
      film.play();
    },'se-turn');
    const key=el('span'),clock=el('b');
    turn.append(art(m.follow),key,clock);
    const trace=el('div','se-trace');
    const posts=['ゲート','海岸','登り','降り'].map(t=>{
      const b=el('span'),rank=el('b');b.append(el('small','',t),rank);trace.append(b);return rank;
    });
    const coast=m.traces[0].coast&&el('div','se-coast');
    let left,right,detail;
    if(coast){
      left=el('b');right=el('b');detail=el('span');
      const me=art(m.id),other=art(m.follow);
      me.alt=n(m.id);other.alt=n(m.follow);
      coast.append(me,left,detail,right,other);
      chart.append(coast);
    }
    chart.append(trace);
    const tabs=[];
    function draw(index){
      const {order,seconds,coast:line}=m.traces[index];
      if(coast){
        left.textContent=line.student+'番手';right.textContent=line.other+'番手';
        const ice=m.id==='glaze';
        const near=ice?line.gap<=SG_CHILL_RANGE:line.student<line.other;
        detail.textContent=ice?'海岸　'+line.gap.toFixed(3)+'秒差':'海岸　'+n(near?m.id:m.follow)+'が前';
        detail.append(el('small','',ice?(near?'冷気が届く':'冷気の外')+'（'+SG_CHILL_RANGE+'秒）':
          'ゴウカの加速は'+(order[3]>order[2]?'直線':'降り')));
        coast.classList.toggle('se-close',near);
      }
      key.textContent=n(m.follow)+'　'+M.segments[m.k].label;
      clock.textContent=seconds.toFixed(3)+'秒 ▶';
      posts.forEach((b,i)=>{
        b.textContent=order[i]+'番手';
        b.classList.toggle('se-change',order[i]!==m.traces[1-index].order[i]);
      });
      const sheet=index?m.today:m.past;
      const same=m.today.every(a=>m.past.some(b=>b.id===a.id));
      for(const [i,r] of sheet.entries()){
        const lane=lanes[same?m.today.findIndex(t=>t.id===r.id):i];
        lane.name.textContent=n(r.id);
        lane.runner.replaceChildren(art(r.id));
        lane.runner.style.right=(100*r.gap/width)+'%';
      }
      meter.textContent='先頭と三番手の差　'+sheet[2].gap.toFixed(3)+' 秒';
      explain.textContent=index?m.line:'町のみんなの練習はそのまま。'+n(m.id)+'とわたしの練習だけ、なかったとしたら……。';
      tabs.forEach((t,j)=>t.setAttribute('aria-pressed',String(j===index)));
    }
    for(const [i,word] of ['もし練習しなかったら','本番'].entries()){
      tabs.push(button(switches,word,()=>{root.Sfx?.play('unfold');draw(i);},'se-flip'));
    }
    const fold=el('details'),summary=el('summary','','三頭の差を見比べる');
    const live=el('div','se-measure');live.setAttribute('aria-live','polite');
    live.append(chart,meter,board,rule);
    fold.append(summary,switches,live);
    fold.ontoggle=()=>draw(fold.open?0:1);
    leaf.append(top,explain,fold);host.append(leaf);draw(1);
  }
  function compare(s,run){
    if(!s?.atlas||!s.journal||!s.focus||!Array.isArray(s.lessons)||!['pier','flag','stall'].includes(s.town))return;
    let sheets;
    try{sheets=J.pages(s)}catch(_){return} // 写真を復元できない旧版でも次の窓口へ進める。

    const log=J.notebook(s.town,s.campNotes,J.offer(s,sheets),J.photoTeams(s,sheets));
    const candidates=log.filter(d=>!d.clear&&d.id===s.focus.id&&!!d.club===!!s.club&&!!d.team===!!s.team);
    const recent=candidates.find(d=>d.lessons.some((v,i)=>v===s.lessons[i]))||candidates[0];
    const before=J.rehearse(s.town,s.focus.id,recent?.lessons||[],!!s.club,!!s.team);
    if(!before.reply)return;
    const all=slips(run);
    if(all.some(q=>q.result==='pay'))return;
    // 単独三着がいた試走では、複勝のほかワイドにも利益があった。
    const choices=slips(before.run).filter(t=>t.result==='pay');
    const ticket=choices.find(t=>t.kind==='ワイド'&&t.ids.includes(s.oraclePick))||choices[0];
    if(ticket)return {recent,before:before.run,all,ticket};
  }
  function windowCopy(ui,detail,s,run,n){
    const pair=compare(s,run);
    if(!pair)return;
    const {el,button,art}=ui,{before,ticket,all,recent}=pair;
    const d=detail('あの試走のままだったら？　券を見比べる');
    d.classList.add('se-notes');
    const label=a=>a.map(k=>M.segments[k].label).join('・');
    const meta=el('div','se-meta');
    meta.append(art(s.focus.id,''),el('b','',n(s.focus.id)+'　'+(recent?label(recent.lessons):'練習前')+' → '+label(s.lessons)));
    d.append(meta);
    const cards=el('div','se-tickets'),stake=el('div','se-stake'),tabs=el('div','se-variants');
    cards.setAttribute('aria-live','polite');
    const words={pay:'利益あり',refund:'元返し',miss:'外れ'};
    function read(kind,ids){
      const now=M.examine(run,kind,ids),then=M.examine(before,kind,ids);
      stake.replaceChildren(...ids.map(id=>art(id,'')),el('b','',ids.map(n).join('・')+'　'+kind));
      cards.replaceChildren();
      for(const [title,result] of [[recent?'試走':'練習前',then],['本番',now]]){
        const card=el('div','se-'+result);
        card.append(el('small','',title),el('strong','',words[result]));
        cards.append(card);
      }
      for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.kind===kind));
    }
    for(const k of ['単勝','複勝','ワイド']){
      const good=all.filter(t=>t.kind===k&&t.result==='refund');
      const a=k===ticket.kind?ticket:good.find(t=>M.examine(before,k,t.ids)==='pay'&&t.ids.includes(s.oraclePick))||
        good.find(t=>M.examine(before,k,t.ids)==='pay')||good.find(t=>t.ids.includes(s.oraclePick))||good[0];
      if(a)button(tabs,k,()=>{read(k,a.ids);root.Sfx?.play('unfold');},'se-tab').dataset.kind=k;
    }
    d.append(tabs,stake,cards);
    read(ticket.kind,ticket.ids);
    const same=all.filter(t=>t.result==='refund').length;
    d.append(el('p','','単勝・複勝・ワイド、全'+all.length+'通り。的中した'+same+'通り、全部が元返し。'));
  }
  // あの日、聞いてもらえなかった予想。三頭のうち、自分が見ていた仕草を隣の席で話す。
  const memories={
    raiou:[0,'雷が鳴る前に','「翼の先、光ったでしょ？」','「もう地面を蹴ってたのか！」'],
    fugaku:[2,'峠の足音','「坂に入っても、同じ歩幅なんです」','「いち、に。いち、に。……ほんとだ」'],
    souten:[1,'前の子を追う翼','「あの子、誰かを追いかけるのが大好きで」','「あれ、二番手だと、まだ余裕なのか？」']
  };
  function home(ui,s,run,id){
    if(!Object.hasOwn(memories,id))return;
    const {app,el,button,art}=ui,C=root.ShinganCinema;
    const [k,title,me,fan]=memories[id];
    const mark=root.ShinganBaton?.pageFor(ui.r?.active?.snapshot,id);
    const part=mark&&mark.early>mark.mid?'中盤で'+mark.mid+'番手まで上がった':mark&&mark.mid>mark.rank?'最後に'+(mark.mid-mark.rank)+'つ上げた':null;
    const line=el('span'),hint=el('small','',title+'　／　きのうの中継');
    const b=button(app,'',async()=>{
      const movie=C.onCourse(run,s),times=movie.timeline.byId[id].times;
      const from=Math.max(0,(times[k-1]||0)-.018),to=times[k]+.018;
      let waved=false;
      const at=await C.show(movie,{from,to,focus:id,neighbor:[me,fan],onCheer:()=>{waved=true},
        title:'いつもの席で　／　'+title,endLabel:commentaryName(id)+'の話',next:'二人の席へ'});
      if(!b.isConnected||!waved&&at<to-.001)return;
      hint.textContent=part?'「'+mark.race.raceName+'で'+part+'子だ。……よく見てたなあ」':
        waved?'「ほら、向こうも振り返してるぞ！」':fan;
      b.classList.add('se-listening');
    },'se-neighbor');
    if(mark)hint.textContent=mark.race.raceName+'　'+mark.early+' → '+mark.mid+' → '+mark.rank+'着';
    line.append(el('b','','▶ '+commentaryName(id)+'を一緒に見る'),hint);
    const face=el('img');face.src='images/cast/stand/mob_fan.webp';face.alt='';
    b.append(art(id),line,face);
  }
  root.ShinganEndnotes={slips,impact,turningPoint,compare,windowCopy,home};
})(window);
