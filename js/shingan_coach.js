// 公開練習を見てくれた町の人と、試した案の差を読む。
// 案を確定したり、本番の着順・頭数を表示したりしない。
(function(root){
  'use strict';
  const J=root.ShinganJournal,M=root.ShinganPairs;
  function bench(site){
    const cache=new Map();
    // 片方だけの試走で区切ってよい場合も含める。
    function routes(id,club,team){
      const key=[id,club,team].join(':');
      if(cache.has(key))return cache.get(key);
      const good=[];
      for(let a=0;a<5;a++)for(let b=-1;b<5;b++){
        const pair=b<0?[a]:[a,b];
        if(!J.rehearse(site,id,pair,club,team).reply)good.push(pair);
      }
      cache.set(key,good);
      return good;
    }
    return function advice({id,club,team,teams,invited,lessons,notes}){
      const rows=routes(id,club,team);
      if(!rows.length){
        // 先に、同じ子と試せる別の組。写真が足りない組には案内しない。
        const modes=[[false,!!teams[id]],[!!invited,false],[false,false]];
        for(const [c,t] of modes)if(routes(id,c,t).length)return {id,club:c,team:t,kind:'pair'};
        // 自分で取材した相手→普段の組。選択済みの竜の記録は残る。
        const src=Object.keys(teams).find(who=>routes(who,false,true).length);
        if(src)return {kind:'friend',id:src,team:true,club:false};
        const known=notes?.flatMap(n=>n.selections.map(x=>x.dragonId))||[];
        const partner=[...known.filter(k=>SHINGAN_ROSTER.some(d=>d.id===k)),...SHINGAN_ROSTER.map(d=>d.id)]
          .find(who=>routes(who,false,false).length);
        return partner?{kind:'friend',id:partner,club:false,team:false}:null;
      }
      if(rows.some(row=>row.length===lessons.length&&row.every((k,i)=>lessons[i]===k)))return null;
      if(lessons.length===2&&rows.some(row=>row[0]===lessons[1]&&row[1]===lessons[0]))return {kind:'swap'};
      // まず残せる一本。全体の組合せも終点の時計も渡さない。
      for(let i=0;i<lessons.length;i++){
        const choices=rows.filter(row=>row[i]===lessons[i]);
        if(choices.length){
          if(i===0&&choices.some(row=>row.length===1))return {kind:'rest'};
          return {kind:'keep',slot:i,choices:choices.map(row=>row[1-i])};
        }
      }
      const starts=[...new Set(rows.map(row=>row[0]))];
      return {kind:'begin',starts};
    };
  }
  const notes=[
    '飛び出す前、翼を開くところから見たい。',
    '長い海岸。向かい風の中でもうひと伸びできそうだ。',
    '坂の途中から、もう一つ上の足場を狙えそうだ。',
    '頂上を過ぎてから翼を広げるまで、まだ少し迷ってる。',
    '最後の直線、もっと伸びそうだ。あの羽音、聞いたかい？'
  ];
  // 同じ案を繰り返しても得点にはならない。次の実験を一つ提案する。
  function suggest(ui,box,ctx,tip,actions){
    const {el,art,button}=ui,{id,lessons,teams,history,n}=ctx;
    box.replaceChildren();
    box.hidden=!tip;
    if(!tip)return;
    const text=el('div'),head=el('b'),line=el('span');
    text.append(head,line);box.append(art(tip.id||id,''),text);
    if(tip.kind==='friend'||tip.kind==='pair'){
      const other=tip.kind==='friend';
      const pair=tip.team?n(teams[tip.id].id)+'は町に任せよう。':tip.club?'グレイズのそばなら落ち着くよ。':'いつもの仲間が待ってるよ。';
      head.textContent=other?'客席から、'+n(tip.id)+'にお呼びがかかった':n(id)+'、別の相手と走りたそうだ';
      line.textContent=pair;
      button(box,other?'交代する':'組を替える',()=>actions.visit(tip),'ss-switch');
      return;
    }
    if(tip.kind==='swap'){
      head.textContent='夜と明け方、役割を入れ替えてみる？';
      line.textContent='同じ区間でも、夜と明け方で伸び方が違うよ。';
      return;
    }
    if(tip.kind==='rest'){
      head.textContent='夜の一本だけのとき、客席が沸いたよ。';
      line.textContent='明け方の旗を外して、あの走りを見てみよう。';
      return;
    }
    const keep=tip.kind==='keep',slot=keep?1-tip.slot:0;
    const tried=history.filter(d=>d.id===id&&!!d.club===ctx.club&&!!d.team===ctx.team);
    const detail=tip.choices||tip.starts;
    head.textContent=keep?(tip.slot?'明け方':'夜')+'の'+M.segments[lessons[tip.slot]].label+'はそのまま！':n(id)+'、夜の一本から試そう。';
    // 最初の助言は直前に試した区間に返す。二度目は、まだ試していない景色へ。
    const again=detail.includes(lessons[tip.slot]);
    const first=again?'同じ区間を二度走ったら、あの子に届くかな？':
      slot===1&&lessons[0]===lessons[1]?'明け方は別の区間を走ってみないか？':
      'もう一本、'+M.segments[lessons[slot]].label+'の代わりに'+(detail[0]<2?'前半':'後半')+'を走らせてみたいな。';
    line.textContent=keep&&tried.length<2?first:notes[detail[0]];
    if(keep&&lessons.length===2)button(box,(slot?'明け方':'夜')+'だけ替える',()=>actions.edit(slot),'ss-switch');
  }
  root.ShinganCoach={bench,suggest};
})(window);
