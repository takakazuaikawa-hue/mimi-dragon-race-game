// 紀行の原稿。記録するのは見ていた竜・時刻・練習案。順位や払い戻しを書き込まない。
(function(root){
  'use strict';
  const M=root.ShinganPairs,P=root.ShinganPress;
  const chapters={
    coast:'八頭と島の取材へ',works:'神兎の会場づくり',welcome:'八頭のいる竜舎へ',loom:'竜舎の赤い旗',
    dispatch:'紀行の写真を撮る',contact:'写真の届いた場所へ',studio:'夜明けまでの練習',
    trialDesk:'中継の見どころを選ぶ',lastWing:'最後の一頭を見届ける',sanctuary:'聖龍のもとへ',grace:'島からの贈りもの'
  };
  const lessonNames=['飛び出し','潮風の中','坂の登り','谷の降り','最後の伸び'];
  const roster=id=>SHINGAN_ROSTER.find(d=>d.id===id);
  // 祭りで頼まれた一枚。グレイズの相手が替わると、元の相棒二頭も一緒に飛ぶ。
  // ボーナス値は付けない。いつもと同じ方法でお互いの得意な区間を覚える。
  function guest(site){
    return {flag:'goka',pier:'yomi',stall:'poro'}[site];
  }
  // ミミの一枚に収まらなかった子も、現地で一緒に撮った人の一枚なら渡せる。
  // 並んだ瞬間（単独なら通過）をとらえる条件は変えない。撮り直し後も残すのは撮影の根拠だけ。
  function sideCredit(d){
    const s=d.source;
    if(!d.side||!partner(s)||!s.by||!d.sideBefore)return null;
    if(s.rondo)return Object.hasOwn(dispatches,s.rondo)&&dispatches[s.rondo][0]===d.crowd?
      {rondo:s.rondo,by:s.by}:null;
    return s.where===d.crowd?{volunteer:s.volunteer,by:s.by,where:s.where}:null;
  }
  function fulfills(site,d){
    const wish=guest(site);
    return !!(wish&&d.shot.caught&&(d.id===wish||!d.shot.solo&&d.shot.rival===wish||d.side===wish&&sideCredit(d)));
  }
  function proof(site,item,round){
    const shot={id:item.id,round,shutter:item.shutter};
    if(item.id!==guest(site)&&(item.shot.solo||item.shot.rival!==guest(site))){
      shot.side=item.side;
      shot.source=sideCredit(item);
    }
    return shot;
  }
  // 頼まれた写真は読者の手元に一枚だけ残る。撮り直しで約束は消さない。
  // 撮影時刻と被写体から読み直し、別の催しの予約数や練習記録は持ち込まない。
  function keepsake(s,site){
    const d=s.delivered?.[site];
    if(!d||!Number.isInteger(d.round)||!Number.isInteger(d.shutter)||!roster(d.id))return null;
    try{
      const clip={id:d.id,round:d.round,shutter:d.shutter,live:false};
      if(d.side&&d.source)Object.assign(clip,{side:d.side,source:d.source});
      const [page]=pages({town:site,journal:1,cameras:2,clips:[clip]});
      return fulfills(site,page)?page:null;
    }catch(_){return null;}
  }
  function delivery(s,clips=s.clips){
    const given={};
    if(!s.journal||!s.atlas)return given;
    for(const town of ['flag','pier','stall']){
      const roll=town===s.town?clips:s.albums?.[town]?.clips;
      let item=keepsake(s,town);
      if(!item&&roll?.length){
        try{item=pages({town,journal:1,cameras:2,clips:roll}).find(d=>fulfills(town,d));}
        catch(_){continue;}
      }
      if(item)given[town]=proof(town,item,item.round??roll.findIndex(c=>c.id===item.id));
    }
    return given;
  }
  function offer(s,records){
    if(!s.atlas||!s.journal||s.site!==s.town||!s.clips?.length)return false;
    return (records||pages(s)).some(d=>fulfills(s.town,d))||!!keepsake(s,s.town);
  }
  function exchange(site,base){
    const wish=guest(site);
    const mate=id=>base.pairs.find(p=>p.includes(id)).find(k=>k!==id);
    const swap=base.pairs.filter(p=>!p.includes(wish)&&!p.includes('glaze'));
    return {...M.together([...swap,[wish,'glaze'],[mate(wish),mate('glaze')]]),rounds:base.rounds};
  }
  // 取材写真を見た人が、自分の持ち場でもう一頭を見てくれる。
  // 申し出る相手と練習場所は写真ごとに固定。旗の置き方や試走結果を見て選ばない。
  const invitations={
    flag:{
      souten:['yomi',[3,1],'ヨミが目を覚ます前に、海風の中で差をつけられるか？'],
      goka:['yomi',[3,1],'谷でヨミが来たら火がつく。そこから先、何度でも付き合うよ。'],
      fugaku:['raiou',[0,2],'あいつ、登りは得意だ。頂上の向こうで、足が止まるんだよ。'],
      yomi:['souten',[1,0],'ソウテンの影を見せてやろう。山頂までに目を覚ますかな？']
    },
    pier:{
      glaze:['goka',[2],'出遅れると、ゴウカのそばまで冷気が届かないよ。'],
      goka:['glaze',[0],'グレイズと一緒に飛び出せたら、朝から元気そうだ。'],
      phenix:['glaze',[0],'谷を出たら翼が燃える。谷に入る前から風に乗れたらなあ。'],
      raiou:['glaze',[0],'海から谷まで、雷の音が途切れないところを聞きたいんだ。']
    },
    stall:{
      poro:['raiou',[3],'雷の音がするすぐ後ろ、飛び出したときのポロの顔を見たかい？'],
      fugaku:['poro',[1,1],'山頂までは平気さ。下りの足運びを何度か見てやってよ。'],
      raiou:['poro',[1,1],'谷に響いたあの雷、朝市の端まで聞こえたよ。'],
      phenix:['poro',[1,1],'ポロも潮風に向かってるんだ。一緒にどうだい？']
    }
  };
  function invitation(site,id){
    const row=Object.hasOwn(invitations,site)&&Object.hasOwn(invitations[site],id)&&invitations[site][id];
    return row?{id:row[0],lessons:row[1].slice(),hint:row[2]}:null;
  }
  function partner(source){
    return !!(source?.rondo||source?.volunteer&&root.IslandMail?.sites?.[source.volunteer]?.person===source.by&&source.by);
  }
  function photoTeams(s,shots){
    if(!s.atlas||!s.journal||s.town!==s.site)return {};
    const teams={};
    for(const d of shots||pages(s)){
      const ids=[d.id];
      if(d.side&&partner(d.source))ids.push(d.side);
      if(d.shot.close)ids.push(d.shot.rival);
      for(const id of ids){
        const team=invitation(s.town,id);
        if(team&&(!teams[id]||d.id===id))teams[id]={...team,photo:d};
      }
    }
    return teams;
  }
  // 公開練習の一枠を前後半に分ける。同じ場所を続けた場合は従来の一枠そのもの。
  // 半端な分は後半に。繰り返し試しても前の試案には加算しない。
  function rehearse(site,id,lessons,club=false,team=false){
    if(!roster(id)||!Array.isArray(lessons)||lessons.length>2||
        lessons.some(i=>!Number.isInteger(i)||!M.segments[i]))throw Error('取材手帖の練習欄を確認してください。');
    const draft=P.rehearsal(site),base=club?exchange(site,draft):draft;
    const training={...base.training};
    function practice(who,flags){
      const row=training[who]=training[who].slice();
      flags.forEach((k,i)=>{
        const gain=M.segments[k].gain;
        row[k]=Math.min(100,row[k]+(i?Math.ceil(gain/2):Math.floor(gain/2)));
      });
    }
    practice(id,lessons);
    if(team){
      const other=invitation(site,id);
      if(club||!other)throw Error('取材先と練習の組を確認してください。');
      practice(other.id,other.lessons);
    }
    const run=shinganRun(training),leaders=run.rows.filter(r=>r.gap<=SHINGAN_TIE).map(r=>r.id);
    return {...base,training,run,leaders,reply:M.winningTicket(run),...(team?{team:true}:{})};
  }
  // 練習記事で比べる時計は当人の区間タイム。通過順は映像が終わる位置まで。
  function splits(run,id){
    const i=SHINGAN_ROSTER.findIndex(d=>d.id===id);
    return run.splits.map((row,k)=>row[i]-(run.splits[k-1]?.[i]||0));
  }
  function improvement(before,after,id){
    const was=splits(before,id),now=splits(after,id);
    const gain=was.map((t,i)=>t-now[i]);
    return {was,now,gain,best:gain.indexOf(Math.max(...gain))};
  }
  // 区間に入る時点だけを比較する。順位表だけでは見えない、隣の竜への波及も拾う。
  // 判定は本番の関数に任せ、最終着順・払戻・発走後の操作にはつなげない。
  function reactions(before,after,student){
    const ice=SHINGAN_ROSTER.findIndex(d=>d.id==='glaze');
    const start=_sgRanks(SHINGAN_ROSTER.map(()=>0)),out=[];
    for(let k=1;k<SHINGAN_SEGS.length;k++){
      for(const [i,d] of SHINGAN_ROSTER.entries()){
        const read=r=>{
          const snap=r.splits[k-1],rank=r.passLog[k-1],prev=r.passLog[k-2]||start;
          const q=_sgQuirk(d,k,i,snap,rank,prev),value=_sgChill(q,i,ice,snap);
          return {rank:rank[i],prev:prev[i],q,value,cool:q!==value};
        };
        const a=read(before),b=read(after);
        if(a.value===b.value)continue;
        let line;
        if(a.q===b.q)line=b.cool?'グレイズのそばで落ち着いた':'グレイズの冷気を抜けた';
        else if(d.id==='goka')line=b.q>1?'抜かれて、火がついた！':b.q<1?'追い越したら、ひと息':'番手を守って、そのまま';
        else if(d.id==='raiou')line=b.q>1?'先頭に立つと、雷が走った！':'先頭を譲って勢いを失った';
        else if(d.id==='souten')line=b.q>1?'追う側に回って、本気だ！':'前に出たら、ひと休み';
        else if(d.id==='poro')line=b.q>1?'先頭の背中に食らいついた！':'先頭の背中が遠くなった';
        else continue;
        out.push({id:d.id,k,line,other:d.id!==student,change:b.value-a.value});
      }
    }
    return out.sort((a,b)=>Math.abs(b.change)-Math.abs(a.change)||a.k-b.k);
  }
  // 残すのは直近と、いちばん惜しかった走りと、持ち込める写真。
  // 「選んだ子が先頭」と「上位三頭が近い」を取り違えないよう、毎回同じ記録から読み直す。
  function remember(notes,id,lessons,club,plan){
    const key=(plan.team?'town:':club?'duo:':'')+id+lessons.join('');
    const row=plan.run.rows.find(d=>d.id===id);
    const entry={key,id,club,...(plan.team?{team:true}:{}),lessons:lessons.slice(),gap:row.gap,clear:!plan.reply,
      tied:plan.leaders.length,spread:plan.run.spread};
    const index=notes.findIndex(d=>d.key===key);
    if(index>=0)notes.splice(index,1);
    notes.unshift(entry);
    const best=nearest(notes),won=notes.find(d=>d.clear);
    while(notes.length>5){
      let i=notes.length-1;
      while(notes[i]===best||notes[i]===won)i--;
      notes.splice(i,1);
    }
  }
  function nearest(notes){
    return notes.reduce((best,d)=>!d.clear&&(!best||d.spread<best.spread)?d:best,null);
  }
  function notebook(site,stored,invited,teams={}){
    const notes=[];
    if(!Array.isArray(stored))return notes;
    for(const d of stored.slice(0,5).reverse()){
      if(!d||d.club&&!invited||!Array.isArray(d.lessons)||!d.lessons.length)continue;
      try{
        if(d.team&&!Object.hasOwn(teams,d.id))continue;
        const t=rehearse(site,d.id,d.lessons,!!d.club,!!d.team);
        remember(notes,d.id,d.lessons,!!d.club,t);
      }catch(_){ /* 旧稿で読み取れない試走だけを除く。 */ }
    }
    return notes;
  }
  function finalPlan(s){
    if(!s.lessons)return M.plan(s.site,s.mate,s.focus);
    if(s.club&&!offer(s))throw Error('練習に誘った写真が見つかりません。');
    if(s.team&&!photoTeams(s)[s.focus.id])throw Error('町に届けた写真が見つかりません。');
    return rehearse(s.site,s.focus.id,s.lessons,!!s.club,!!s.team);
  }
  // 二頭の鼻先の距離は中継と同じ補間値で読む。写真はシークバーの1/1000刻み。
  const focusPoints=new Map();
  function lens(site,index,id){
    const base=P.rehearsal(site),cam=base.rounds[index];
    if(!cam||!roster(id))throw Error('撮影場所と竜を確認してください。');
    const movie=root.ShinganCinema.festival(base.run,true);
    const t=movie.timeline,who=t.byId[id];
    const from=who.times[cam.from],to=who.times[cam.to];
    const at=x=>from+(to-from)*x/1000;
    const near=x=>{
      const u=at(x),here=t.progressAt(id,u);
      let gap=Infinity,rival=null;
      for(const d of t.dragons){
        if(d.id===id||d.finishTau<u)continue;
        const dx=(t.progressAt(d.id,u)-here)*t.distanceMeters;
        if(Math.abs(dx)<Math.abs(gap)){gap=dx;rival=d.id;}
      }
      return {gap,rival};
    };
    const frame=x=>{
      if(!Number.isInteger(x)||x<0||x>1000)throw Error('撮影時刻を確認してください。');
      const {gap,rival}=near(x);
      const difference=Math.abs(gap);
      return {x,gap,rival,difference,close:difference<=6,sharp:difference<=2};
    };
    // ここで競れる相手がいない場合は、一頭で目印を越える瞬間を狙う。
    // 観客の合図も、撮影後の判定も同じフレームを参照する。
    const which=[site,index,id].join(':');
    let nearest=focusPoints.get(which);
    function target(){
      if(nearest)return nearest;
      let best=frame(0);
      for(let i=1;i<=1000;i++){
        const candidate=frame(i);
        if(candidate.difference<best.difference)best=candidate;
      }
      nearest=Object.freeze({solo:!best.close,x:best.close?best.x:1000});
      focusPoints.set(which,nearest);
      return nearest;
    }
    function moment(x){
      const shot=frame(x),solo=target().solo;
      const caught=solo?x>=960:shot.close;
      const exact=solo?x>=990:shot.sharp;
      return {...shot,solo,caught,exact};
    }
    return {movie,id,from,to,at,frame,cam,target,moment};
  }
  // 連載を「書いた」ことは kikoSerial.done の戦数で確かめる。未取材の回を思い出にはしない。
  const letters={
    s01:['stall','あののれん、覚えてるかい？　今晩の分は包んで竜舎に持っていくよ。'],
    s02:['flag','掲示板に載る前の、走ってるところ。今度は俺たちが見てくるよ。'],
    s03:['stall','船を待ってる人たちと、屋台を並べたよ。次は何時に通るんだい？'],
    c01:['flag','鐘が鳴ったら俺も空を見るようになった。今日は下から、秒を数えとくよ。'],
    s04:['pier','あの霧の話だね。晴れるまでの間、船の中に見せて回るよ。'],
    s05:['flag','今日の袖は大丈夫？　何かあったら、糸も針も持ってるからね。'],
    s06:['flag','あの予想屋がね、今日は竜の名前を八つとも書いて待ってるよ。'],
    c02:['flag','あの話を読んで、俺も来たんだ。券はもう買った。隣、空いてる？'],
    s07:['stall','ふたりで食べられるよう、お弁当は大きめにこしらえといたよ。'],
    s08:['pier','旅の人にも回したよ。乗り場を間違えないように、案内するからね。'],
    s09:['flag','湯上がりに話してるよ。あの日みたいに、写真でも決まらなかったらどうするって。'],
    s10:['stall','棚田の米、今朝炊いたぶんだ。みんなにひとつずつ握っておくよ。'],
    c03:['flag','あのすり鉢の歓声、今度はこっちの坂から聞かせてやろうよ！'],
    s11:['pier','滝の水を汲んだ帰りだ。船を待つ間に、あの子の翼をもう一度見せて。'],
    c04:['stall','あの霧の話、覚えてたよ。聞こえた羽音に合わせて、みんなで数えたんだ。'],
    s12:['stall','ほら、名前、覚えてるよ！　今日はこっちからミミちゃんを呼びに来たんだ。'],
    s13:['pier','水上の朝市に一部ずつ、舟で届けるよ。みんな手を休めて空を見てる。'],
    c05:['pier','谷のこだまが返ってくる前に、沖で聞こえた声も録ったよ。'],
    s14:['flag','あの崖まで来たよ。翼が岩棚を離れるところから、ちゃんと見えてる。'],
    c06:['stall','あの暑さじゃ喉が渇くでしょ。夜通し分の飲み物、冷やしておくよ。'],
    s15:['pier','潮が引くのを待ってたんだ。今日は、あんたと一緒に見てから撮ったよ。'],
    c07:['pier','影を見てごらん。翼が動くところ、海の上ならよくわかるよ。'],
    s16:['flag','あの日の空、みんな覚えてるよ。今夜も同じところで待ってるからね。'],
    c08:['stall','あの金色、また見たいね。みんなで帰れるように、店は開けとくよ。'],
    s17:['pier','ダコン湖の続き、いつか書いてね。今は、こっちの岸から見てるよ。']
  };
  // 元宮の絵と二か所の取材がそろった読者。露店・桟橋・坂の各撮影班から一人だけ招ける。
  const dispatches={
    yard:['flag','わたしは空を撮ります。水番さん、足が地面を離れるところをお願いしますっ。','今日は手すりのこっち側から。足を止めたのは私の方だったよ。'],
    wing:['flag','旗が返るところから、翼が開くまでを一緒に追いませんか？','カメラに旗まで入れたよ。二枚並べたら、どちらへ風が抜けたかわかるね。'],
    run:['flag','行きと帰り、二頭の飛び方を撮り比べたいんです。','巣に帰るときと同じだ。遠くからでも、一頭ずつ見分けられるようになったよ。'],
    pool:['stall','葉っぱを二枚流したみたいに、別々の一頭を追いませんか？','棚田の水を見てきた帰りにね。二頭をいっぺんに見失わずにすんだよ。'],
    fern:['stall','わたしが一頭追います。木の実を割る手、ちょっとだけ貸してくださいっ。','手を止めて撮ったよ。はい、残った木の実は半分こ！'],
    belfry:['stall','針を通す目で、向こうの一頭を追ってもらえますか？','古布を継ぐみたいに、二枚の写真の空がつながったよ。'],
    stands:['pier','わたしは上から。下からは、どの子が見えますか？','孫の背の高さで撮ったの。ミミちゃんの特等席と、どっちがよく見える？'],
    well:['pier','浜と桟橋、一頭ずつ影を追ってみませんか？','浜の線を踏まないように待って、合図で押したよ。潮のこと、今朝はすっかり忘れてた。'],
    vault:['pier','空き瓶の戻ってくる方から、もう一頭をお願いします。','荷を降ろした帰りの船からだよ。こっちにも一頭、ちゃんと写ったろう？']
  };
  function clippings(p,memory){
    const routes={flag:[],pier:[],stall:[]};
    for(const [id,[where,reply]] of Object.entries(letters)){
      const when=p.kikoSerial?.done?.[id];
      const e=Number.isInteger(when)&&when>=0&&when<=(p.completedRaces||0)&&root.kikoSerialById?.(id);
      if(e)routes[where].unshift({serial:id,title:'島ぐらし「'+e.title+'」',quote:e.quote,reply,text:'この回の読者に、今度は一緒に見ようと声をかけた。'});
    }
    const whereByReason={kan:'flag',tell:'pier',value:'stall',data:'flag'};
    for(const note of memory.notes){
      const loc=whereByReason[note.reason]||'flag';
      const d=note.selections.find(x=>x.dragonId===note.trace?.dragonId)||note.selections[0];
      const from=note.trace?note.trace.earlyRank+'番手 → '+note.trace.midRank+'番手 → ':'';
      const memo=d.name+'　'+from+d.rank+'着。';
      const thought=note.fieldWatch?ReadingJournal.fieldWatchLine(note.fieldWatch):
        note.hit?'的中。印をつけたのは、どこがよかったからだろう。':
        '外れ。それでも、わたしがこの子に印をつけたのには、理由がある。';
      routes[loc].unshift({note:note.id,title:'予想手帖「'+note.raceName+'」',quote:memo+thought,
        text:'あの日、'+ReadingJournal.reasonLabel(note.reason)+'で選んだ一頭。この子を覚えている人に声をかけた。',
        reply:note.hit?d.name+'の'+d.rank+'着、手帖で見たよ。今日も、どこを見てたか教えてよ。':
          d.name+'、あの日は'+d.rank+'着だったのか。外れた日のことも、こうして残してくれたんだね。'});
    }
    if(typeof root.snsRondoThreads==='function'&&typeof state!=='undefined'&&state.player===p){
      for(const t of root.snsRondoThreads()){
        if(!t.found||!Object.hasOwn(dispatches,t.id))continue;
        const [where,text,reply]=dispatches[t.id];
        routes[where].push({rondo:t.id,by:t.by,title:'元宮「'+t.title+'」',quote:t.text,text,reply});
      }
    }
    root.JourneyMemories?.attach(p,routes);
    return routes;
  }
  function pages(s){
    const clips=s.clips||[];
    if(!clips.length)return [];
    const base=P.rehearsal(s.town,!s.cameras);
    const order=clips.map((c,i)=>c.round??i);
    if(new Set(order).size!==order.length||order.some(i=>!Number.isInteger(i)||i<0||i>2))throw Error('撮影した区間を確認してください。');
    const items=P.show({...base,rounds:order.map(i=>base.rounds[i])},clips);
    if(!s.journal)return items;
    // 既存の予約枠を使用。一度だけ可能な生中継と現地の読者の助けを含め、合計は最大18部。
    return items.map((r,i)=>{
      const shot=lens(s.town,order[i],r.id).moment(r.shutter);
      // 先を読むことと、写した瞬間の両方に意味を持たせる。
      // 一頭が通過するのを待っていた人には、その一枚が追い抜きと同じ役割を果たす。
      const read=shot.solo?shot.caught:r.gain>0;
      const demand=1+Number(read)+Number(shot.exact||(!read&&shot.caught));
      const contact=Object.hasOwn(r,'signalFrom')?r.signalFrom:s.boardHelper;
      const friends=Number(!!r.source||contact===r.crowd);
      const orders=demand*(r.live?3:1)+friends;
      return {...r,orders,shot,read,demand,friends};
    });
  }
  // 最後に練習した町の号以外も、撮影した順とカメラを区別して読み返せる。
  // 別の号の予約や助っ人は現在の町に合算しない。
  function otherPrints(s,current=pages(s)){
    const extra=[];
    if(!s.atlas||!s.journal||!s.town)return extra;
    for(const site of ['flag','pier','stall']){
      const home=s.town===site;
      const clips=s.albums?.[site]?.clips;
      if(!home&&!clips?.length)continue;
      let records;
      try{records=home?current:pages({town:site,journal:1,cameras:2,clips})}
      catch(_){continue}
      for(const [i,d] of records.entries()){
        const round=d.round??i;
        function add(second){
          const key=[site,round,d.id,second?d.side:'',d.stamp||''].join('/');
          extra.push({...d,round,origin:site,second,photoKey:key});
        }
        if(!home)add(false);
        if(sideCredit(d))add(true);
      }
    }
    return extra;
  }
  root.ShinganJournal={chapters,clippings,partner,otherPrints,lessonNames,splits,improvement,reactions,invitation,photoTeams,guest,fulfills,delivery,offer,rehearse,remember,nearest,notebook,finalPlan,lens,pages};
})(window);
