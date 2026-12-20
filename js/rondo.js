// ロンド元宮。上の石段と、水面に映る道。保存するのは指でたどった方向だけ。
// 当時の道を再生するため、公開後にこの４面を差し替えない。
(function(root){
  'use strict';
  const plates=[
    ['霧の参道', '##..*#/S.*###/######', '######/S...*#/##*..#'],
    ['欠けた石段', '..#..*/S...#./##*...', '...*#./S.#.../.*..#*'],
    ['湖のほとり', '*..#.*/.#.*../S..#..', '.*#..*/.#.*#./S..*#.'],
    ['遠回りの達人', '*...#*/.#S.../.*##.*', '.*#..*/.#S.#./*..#.*']
  ];
  const width=6, size=18, dirs=[-width,1,width,-1], count=3;
  const maps=plates.map(([title,...rows],index)=>{
    const paths=rows.map(row=>row.replaceAll('/',''));
    const stars=paths.flatMap((r,b)=>Array.from(r,(c,i)=>c==='*'?b*size+i:-1).filter(a=>a>=0));
    const start=[...paths.map(r=>r.indexOf('S')),0];
    const edges=paths.map(r=>Array.from(r,(_,a)=>dirs.map(d=>{
      const p=a+d;
      return Math.abs(a%width-p%width)>1||!r[p]||r[p]==='#'?a:p;
    })));
    const masks=paths.map((r,b)=>Array.from(r,(_,a)=>{
      const i=stars.indexOf(a+b*size);
      return i<0?0:1<<i;
    }));
    return {index,title,paths,stars,start,edges,masks,all:(1<<stars.length)-1};
  });
  function move(m,s,d){
    if(s[2]===m.all||!Number.isInteger(d)||d<0||d>3)return s;
    const a=m.edges[0][s[0]][d],b=m.edges[1][s[1]][d];
    if(a===s[0]&&b===s[1])return s;
    return [a,b,s[2]|m.masks[0][a]|m.masks[1][b]];
  }
  // 途中で現状を見失ったら、今の地点から一歩だけ提案する。最短経路はクリア条件にしない。
  function route(m,s=m.start){
    if(s[2]===m.all)return '';
    const key=q=>(q[2]*size+q[0])*size+q[1],seen=new Uint8Array((m.all+1)*size*size);
    const queue=[s],paths=[''];
    seen[key(s)]=1;
    for(let i=0;i<queue.length;i++)for(let d=0;d<4;d++){
      const q=move(m,queue[i],d),k=key(q);
      if(seen[k])continue;
      if(q[2]===m.all)return paths[i]+d;
      seen[k]=1;queue.push(q);paths.push(paths[i]+d);
    }
    return null;
  }
  // 複数回同じ場所を通ったことも記事の一部。二つの足跡を同じ手順で復元する。
  function trace(m,moves){
    if(!m||typeof moves!=='string'||!/^[0-3]*$/.test(moves))return null;
    const history=[m.start],steps=[0,0];
    for(const d of moves){
      const before=history.at(-1),q=move(m,before,Number(d));
      if(before===q)return null;
      for(let b=0;b<2;b++)if(before[b]!==q[b])steps[b]++;
      history.push(q);
    }
    return {history,steps,complete:history.at(-1)[2]===m.all};
  }
  const progress=a=>a.paths.filter(Boolean).length;
  function restore(data){
    const a={v:1,seen:false,paths:[null,null,null],active:null,draft:'',published:false,cover:2,extra:''};
    if(data?.v!==1)return a;
    if(root.RondoRuins&&data.ruins)a.ruins=root.RondoRuins.stats(data.ruins);
    for(let i=0;i<count;i++){
      const moves=data.paths?.[i];
      if(trace(maps[i],moves)?.complete)a.paths[i]=moves;
    }
    const done=progress(a);
    if(done===count){
      a.published=data.published===true;
      if([0,1,2].includes(data.cover))a.cover=data.cover;
      if(a.published&&trace(maps[count],data.extra)?.complete)a.extra=data.extra;
      if(a.published&&trace(maps[count],data.draft)&&!trace(maps[count],data.draft).complete)a.draft=data.draft;
    }else{
      const active=Object.hasOwn(data,'active')?data.active:done;
      if([0,1,2].includes(active)&&!a.paths[active]&&trace(maps[active],data.draft)){
        a.active=active;a.draft=data.draft;
      }
    }
    a.seen=!!(done||a.active!==null||data.seen===true);
    if(data.wake?.v===1&&root.RondoWake){
      a.seen=true;
      a.wake=root.RondoWake.restore(data.wake);
      a.airIntro=data.airIntro===true&&!a.wake.finished&&!a.wake.order&&!a.wake.trail.length;
      a.airRecord=root.RondoAir?.check(data.airRecord)||null;
      const photo=a.airRecord&&root.RondoCamera?.check(data.photo);
      if(photo)a.photo=photo;
      a.airSkip=data.airSkip===true;
      a.gallery=a.wake.finished&&data.gallery===true;
      const ink=a.gallery&&root.RondoInk?.check(data.ink);
      if(ink)a.ink=ink;
      a.airBest=root.RondoAir?.check(data.airBest)||a.airRecord;
      a.published=a.wake.finished&&data.published===true;
      if(a.published&&Number.isInteger(data.margins)&&data.margins>0&&data.margins<=7)a.margins=data.margins;
      const harbor=a.published&&root.RondoHarbor?.stamp(data.harbor);
      if(harbor)a.harbor=harbor;
      if(a.ruins&&Number.isInteger(data.illustration)&&data.illustration>=0&&data.illustration<9&&
          (a.ruins.notes&(1<<data.illustration)))a.illustration=data.illustration;
      a.cover=[0,1,2].includes(data.cover)?data.cover:0;
    }
    return a;
  }
  root.Rondo={maps,count,move,route,trace,restore,progress};
})(window);
