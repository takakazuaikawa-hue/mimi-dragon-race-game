// 第五話の公開練習。ミミは次の区間を予想し、マクラが撮る。
// 予想と中継は録画・読者だけに効く。競走中の入力を走行関数へ渡さない。
(function(root){
  'use strict';
  const M=root.ShinganPairs;
  const routes={
    flag:[[2,'flag'],[3,'pier'],[4,'stall']],
    pier:[[1,'pier'],[3,'flag'],[4,'stall']],
    stall:[[1,'stall'],[2,'flag'],[4,'pier']]
  };
  const stops=['','海岸','坂の上','峡谷の出口','ゴール前'];
  function cameras(site){
    return routes[site].map(([to,crowd])=>({from:to-1,to,place:stops[to],crowd,segment:M.segments[to].label}));
  }
  // 町が主催する合同練習。先発の二組以外にも、それぞれ相棒がいる。
  const teams={
    flag:{mate:'phenix',stories:[
      {id:'yomi',segment:2,from:1,to:2},
      {id:'yomi',segment:4,from:3,to:4}
    ]},
    pier:{mate:'yomi',stories:[
      {id:'goka',segment:0,from:0,to:1},
      {id:'phenix',segment:3,from:3,to:4}
    ]},
    stall:{mate:'glaze',stories:[
      {id:'phenix',segment:1,from:0,to:4}
    ]}
  };
  function rehearsal(site,legacy=false){
    if(!Object.hasOwn(teams,site))throw Error('公開練習の町を確認してください。');
    return {...M.plan(site,teams[site].mate),rounds:cameras(legacy?'flag':site)};
  }
  function field(trial,index){
    return trial.run.rows.map(d=>{
      const places=M.raceNotes(trial.run,d.id).places;
      return {id:d.id,pos:places[index],last:index>0?places[index-1]:null};
    }).sort((a,b)=>a.pos-b.pos||a.id.localeCompare(b.id));
  }
  function show(trial,clips){
    const {rounds}=trial;
    if(!Array.isArray(clips)||clips.length>rounds.length)throw Error('中継の記録を確認してください。');
    let live=false;
    const assisted=new Set();
    const used=new Set();
    return clips.map((c,i)=>{
      const r=rounds[i],before=field(trial,r.from).find(d=>d.id===c.id);
      if(!before||before.pos===1||used.has(c.id)||typeof c.live!=='boolean'||(c.live&&live))
        throw Error('まだ追っていない竜を選んでください。');
      live=live||c.live;used.add(c.id);
      const after=field(trial,r.to).find(d=>d.id===c.id);
      const gain=before.pos-after.pos;
      // 反響の試作。島の既存の客から「次の号外も読みたい」と届く部数。所持金・人数は増やさない。
      const orders=gain>0?Math.min(gain,3)*(c.live?3:1):0;
      let sideBefore=null,sideAfter=null,bonus=0;
      if(c.side){
        const other=field(trial,r.from).find(d=>d.id===c.side);
        if(assisted.has(r.crowd)||!other||other.pos===1||c.side===c.id)throw Error('応援のカメラは別の子を一度だけ追えます。');
        assisted.add(r.crowd);sideBefore=other.pos;sideAfter=field(trial,r.to).find(d=>d.id===c.side).pos;
        bonus=Number(sideAfter<sideBefore);
      }
      return {...r,...c,before:before.pos,after:after.pos,gain,orders:orders+bonus,sideBefore,sideAfter,bonus};
    });
  }
  // 場所と区間から記録を引き直す。写真に写る一頭を着順の書き替えで作らない。
  function witness(site,index){
    const trial=rehearsal(site),piece=teams[site].stories[index];
    if(!Number.isInteger(index)||!piece)throw Error('島から届いた映像を確認してください。');
    const {id,segment,from,to}=piece;
    const pos=M.raceNotes(trial.run,id).places;
    const left=pos[from],right=pos[to];
    const matches=trial.run.rows.filter(r=>{
      const route=M.raceNotes(trial.run,r.id).places;
      return route[from]===left&&route[to]===right;
    });
    if(matches.length!==1)throw Error('映像から竜を見分けられません。');
    return {from,to,left,right,focus:{id,segment}};
  }
  root.ShinganPress={teams,cameras,rehearsal,field,show,witness};
})(window);
