// 神兎大レースの取材と育成計画。入力は八頭の基礎能力。通常戦、所持金、既存の育成記録には書き込まない。
(function (root) {
  'use strict';

  // 同じ場所に集まった二組を取材する。残る四頭の組み方はプレイヤーが決める。
  const visits = {
    flag: {
      title:'坂の上の赤い旗', who:'旗の持ち主',
      question:'フガクの背中を、坂の下まで追えたのは？',
      fixed:[['fugaku','yomi'],['goka','raiou']],
      four:['souten','glaze','poro','phenix']
    },
    pier: {
      title:'船から見えた翼', who:'船の乗客',
      question:'峡谷の出口で、どの子がもう翼を開いていた？',
      fixed:[['phenix','fugaku'],['goka','glaze']],
      four:['raiou','yomi','poro','souten']
    },
    stall: {
      title:'朝市の屋根越しに', who:'朝市の店主',
      question:'海岸を抜けるまでに、どの子が前へ出た？',
      fixed:[['goka','souten'],['raiou','yomi']],
      four:['phenix','fugaku','glaze','poro']
    }
  };
  const segments = [
    {label:'ゲート',skill:'出足',gain:25},
    {label:'海岸',skill:'地力',gain:15},
    {label:'登り',skill:'登り',gain:15},
    {label:'降り',skill:'降り',gain:10},
    {label:'直線',skill:'末脚',gain:20}
  ];

  function partners(site, mate) {
    const visit=Object.hasOwn(visits,site) && visits[site];
    if (!visit || !visit.four.slice(1).includes(mate)) throw Error('取材する二頭を確認してください。');
    const [focus,...others]=visit.four;
    return [...visit.fixed.map(pair=>pair.slice()),[focus,mate],others.filter(id=>id!==mate)];
  }

  // 取材メモ上の練習案。何度組み直しても、前の試案の値を持ち越さない。
  function plan(site, mate, focus=null) {
    return together(partners(site,mate),focus);
  }
  function together(pairs,focus=null) {
    const training={};
    for (const [a,b] of pairs) {
      const left=SHINGAN_ROSTER.find(d=>d.id===a).ab0;
      const right=SHINGAN_ROSTER.find(d=>d.id===b).ab0;
      const shared=left.map((v,i)=>Math.max(v,right[i]));
      training[a]=shared;
      training[b]=shared.slice();
    }
    if (focus) {
      const {id,segment}=focus;
      if (!Object.hasOwn(training,id) || !Number.isInteger(segment) || !segments[segment])
        throw Error('練習する竜と場所を確認してください。');
      const row=training[id];
      row[segment]=Math.min(100,row[segment]+segments[segment].gain);
    }
    const run=shinganRun(training);
    const leaders=run.rows.filter(d=>d.gap<=SHINGAN_TIE).map(d=>d.id);
    // 神眼には全員の順序が視えている。ここでは彼女が利益を狙える具体的な一手を示す。
    const reply=leaders.length===1 ? {kind:'単勝',id:leaders[0]} :
      leaders.length===2 ? {kind:'複勝',id:run.rows[2].id} : null;
    return {pairs,training,run,leaders,reply};
  }

  // 神兎の特例。表示上の着順と有効な買い目は走行結果から読む。
  // 単独三着を含むワイドは的中。同着組だけで完結する的中は元返し。
  function examine(run,kind,ids) {
    const count=kind==='ワイド'?2:1;
    if(!['単勝','複勝','ワイド'].includes(kind)||!Array.isArray(ids)||
       ids.length!==count||new Set(ids).size!==count) throw Error('券種と竜の組を確認してください。');
    const rows=ids.map(id=>run.rows.find(r=>r.id===id));
    if(rows.some(r=>!r)) throw Error('出走する竜を確認してください。');
    const tied=run.rows[1].gap<=SHINGAN_TIE;
    const places=rows.map(r=>r.gap<=SHINGAN_TIE?1:r.pos);
    if(places.some(i=>i>(kind==='単勝'?1:3)))return 'miss';
    return tied&&places.every(i=>i===1)?'refund':'pay';
  }

  // 画面のボタンと同じ判定。先に本命の一枚、次に複勝、その後ワイドを試す。
  function winningTicket(run){
    const ids=run.rows.map(r=>r.id);
    const all=[];
    for(const kind of ['単勝','複勝'])for(const id of ids)all.push({kind,ids:[id]});
    ids.forEach((a,i)=>ids.slice(i+1).forEach(b=>all.push({kind:'ワイド',ids:[a,b]})));
    return all.find(t=>examine(run,t.kind,t.ids)==='pay')||null;
  }

  function raceNotes(run,id) {
    const index=SHINGAN_ROSTER.findIndex(d=>d.id===id);
    const row=run.rows.find(d=>d.id===id);
    if (index<0 || !row) throw Error('出走する竜を確認してください。');
    // 走行関数の通過順は同着の中でも内部順位を持つ。写真判定後にその順位を見せない。
    const places=run.passLog.map(seq=>seq[index]);
    if(row.gap<=SHINGAN_TIE) places[places.length-1]=1;
    return {id,places,gap:row.gap};
  }

  root.ShinganPairs={visits,segments,partners,plan,together,raceNotes,examine,winningTicket};
})(window);
