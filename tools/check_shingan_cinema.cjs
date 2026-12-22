'use strict';
// 本番と全ての試案で通過順・判定を観戦側から照合する。通常の競走もプレイヤーの保存も使わない。
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const load=f=>fs.readFileSync(require.resolve('../js/'+f+'.js'),'utf8');
const ctx=vm.createContext({window:{},RACES:[{id:'race_lapan_shinto_grand'}],TL_GRID:360,
  dragonColor:()=>'',DRAGONS:[]});
for(const name of ['shingan_race','shingan_pairs','shingan_press','shingan_cinema','shingan_relay'])
  vm.runInContext(load(name),ctx,{filename:name});
const roster=vm.runInContext('SHINGAN_ROSTER',ctx);
ctx.DRAGONS=roster;
const {ShinganPress:P,ShinganPairs:M,ShinganCinema:C,ShinganRelay:R}=ctx.window;
const marks=vm.runInContext('SHINGAN_SEGS.map((s,i,a)=>a.slice(0,i+1).reduce((n,x)=>n+x.len,0)/a.reduce((n,x)=>n+x.len,0))',ctx);
let runs=0,stops=0,solutions=0;
for(const [site,team] of Object.entries(P.teams)){
  const all=[null,...roster.flatMap(({id})=>M.segments.map((_,segment)=>({id,segment})))];
  const paths=new Set();
  for(const focus of all){
    const plan=M.plan(site,team.mate,focus);
    const {run}=plan, before=JSON.stringify(run);
    const a=C.festival(run,true).timeline,b=C.festival(run).timeline;
    assert.equal(JSON.stringify(run),before);
    assert(!before.includes('splits'));
    assert.deepEqual(a.crossings,b.crossings);
    assert.equal(a.order.join(),run.rows.map(d=>d.id).join());
    assert.equal(a.crossings.filter(c=>c.place===1).length,plan.leaders.length);
    assert.equal(!M.winningTicket(run),run.clear);
    if(run.clear){
      paths.add(focus.id+'/'+focus.segment);solutions++;
      assert.equal(plan.leaders.length,3);
      assert.equal(a.crossings.map(c=>c.place).join(),'1,1,1,4,5,6,7,8');
    }
    for(const d of a.dragons){
      assert(d.track.every(s=>s.velocity>0&&Number.isFinite(s.velocity)));
      assert.equal(d._cum[0],0);assert.equal(d._cum.at(-1),1);
      assert(d._cum.every((v,i,q)=>i===0||v>q[i-1]));
      d.times.forEach((t,i)=>assert(Math.abs(a.progressAt(d.id,t)-marks[i])<1e-9));
    }
    for(const [i,tau] of a.phaseEndTaus.entries()){
      const ids=a.standingsAt(tau);
      if(i<4)assert.equal(ids.join(),P.field(plan,i).map(d=>d.id).join(),[site,focus?.id,focus?.segment,i].join('/'));
      else assert.equal(ids.join(),a.order.join());
      stops++;
    }
    runs++;
  }
  assert.deepEqual(paths,new Set(team.stories.map(s=>s.id+'/'+s.segment)));
  const a=P.rehearsal(site);
  for(const round of a.rounds)
    assert(P.field(a,round.to).filter(x=>x.pos<x.last).length>=2,'ほかの追い上げも必ず撮れる');
}
// 一着を知っている観客の情報制約。時刻より先を読もうとすれば例外。
for(let i=0;i<3;i++){
  const a=P.rehearsal('stall'),t=C.festival(a.run).timeline;
  const {start}=R.windowAt(t,i);
  const now={...t,standingsAt(u){assert(u<=start);return t.standingsAt(u);},
    progressAt(id,u){assert(u<=start);return t.progressAt(id,u);}};
  const pairs=R.duels(now,i);
  assert(pairs.length>=5);
  for(const [j,p] of pairs.entries()){
    assert(![p.a,p.b].includes(t.crossings[0].id));
    const x=R.check(t,i,j,p.a),y=R.check(t,i,j,p.b);
    assert.notEqual(x.hit,y.hit);assert.equal(x.first,y.first);
    assert.equal(x.pass,y.pass);
  }
}
// 一度席を離れたカメラ。判定と順位は録画に合わせて復元し、欠けた組から撮り直す。
{
  const t=C.festival(P.rehearsal('pier').run).timeline;
  const reel=[0,1,2].map(i=>R.check(t,i,0,R.duels(t,i)[0].a));
  assert.equal(R.markFor(t,2),'ゴール');
  assert.equal(R.markFor(t,0),'残り'+t.distanceRemainingAt(R.windowAt(t,0).end)+'m');
  for(let n=0;n<=3;n++){
    const snapshot=reel.slice(0,n).map(q=>({...q,hit:!q.hit,before:97,after:1,first:'?' }));
    assert.deepEqual(Array.from(R.restore(t,snapshot)),reel.slice(0,n));
  }
  for(const removed of [undefined,null,{...reel[1],pair:-1},{...reel[1],pick:'?'},{...reel[1],front:'?'}]){
    assert.equal(R.restore(t,[reel[0],removed,reel[2]]).length,1);
  }
}
console.log('PASS',runs,'plans,',stops,'checkpoints,',solutions,'training paths, and no lookahead on three camera picks');
