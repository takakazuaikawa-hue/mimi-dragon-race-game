'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const c=vm.createContext({TL_GRID:360,RACES:[{id:'race_lapan_shinto_grand'}],dragonColor:()=>''});
c.window=c;
for(const file of ['shingan_race','shingan_pairs','shingan_press','shingan_cinema','shingan_journal','shingan_atlas']){
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+file+'.js'),'utf8'),c,{filename:file});
}
c.DRAGONS=vm.runInContext('SHINGAN_ROSTER',c);
const {ShinganPress:P,ShinganJournal:J,ShinganAtlas:A}=c;
const sets=new Set();
let tries=0;
for(const seed of [...Array(1000).keys(),0xffffffff]){
  const {seats,lineup:reels}=A.schedule(seed);
  assert.deepEqual(A.schedule(seed).seats,seats);
  assert.equal(new Set(reels).size,6);
  const wins=[];
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
    assert(!A.screening(seed,[reels[i],reels[j]]).full);
    for(let k=j+1;k<6;k++){
      const choice=[reels[i],reels[j],reels[k]];
      const invited=seats.map(pair=>pair.some(id=>choice.includes(id)));
      const test=A.screening(seed,choice);
      assert.deepEqual(test.invited,invited);
      assert.equal(test.count,invited.filter(Boolean).length);
      assert.equal(test.full,test.count===6);
      if(test.full){wins.push(choice);sets.add(choice.sort().join());}
      tries++;
    }
  }
  const times=A.schedule(seed,true).times;
  const encore=[];
  for(const a of reels)for(const b of reels)for(const d of reels){
    if(a===b||a===d||b===d)continue;
    const order=[a,b,d];
    const here=seats.map((pair,i)=>order.some((id,j)=>pair.includes(id)&&!!(times[i]&(1<<j))));
    assert.deepEqual(Array.from(A.screening(seed,order,true).invited),Array.from(here));
    if(here.every(Boolean))encore.push(order);
  }
  assert.equal(encore.length,1);
  assert.equal(A.screening(seed,[null,null,encore[0][2]],true).count,2);
  const nightDrive={seed,reels:encore[0]};
  assert(A.motor({nightDrive,screening:wins[0]}));
  assert(!A.motor({nightDrive}));
  assert(!A.motor({nightDrive:{seed,reels:encore[0].slice().reverse()},screening:wins[0]}));
  assert.equal(wins.length,2);
  assert.equal(new Set(wins.flat()).size,6);
}
assert.equal(sets.size,20);
for(const bad of [-1,NaN,0x100000000,null,0.5])assert.throws(()=>A.schedule(bad));
for(const bad of [null,['poro'],['yomi','yomi'],['__proto__'],['yomi','glaze','raiou','phenix']])assert.throws(()=>A.screening(22,bad));
const empty={notes:[],walk:{},scouted:[]};
assert.equal(A.node({},empty),'stable');
const crew={...empty,scouted:c.DRAGONS};
for(const [book,team,roads,stage,at] of [
  [{},empty,0,'coast',0],
  [{},crew,0,'welcome',0],
  [{welcome:true},crew,2,'works',1],
  [{welcome:true},crew,3,'town',2],
  [{welcome:true,paperStage:'town'},crew,1,'town',2],
  [{welcome:true,paperStage:'vow'},crew,3,'vow',3],
  [{welcome:true,paperStage:'vow'},empty,3,'coast',0]
]){
  const before=JSON.stringify([book,team]);
  const plan=A.program(book,team,roads);
  assert.equal(plan.stage,stage);assert.equal(plan.at,at);
  assert.equal(plan.crew,team===crew);assert.equal(plan.count,team.scouted.length);
  assert.equal(JSON.stringify([book,team]),before);
}
assert.equal(A.node({welcome:true},{...empty,scouted:c.DRAGONS}),'arena');
assert(!Object.values(A.gifts({},empty)).some(Boolean));
assert(Object.values(A.gifts({screening:['raiou','fugaku','yomi'],aired:true,shots:[1,2,3]},
  {notes:[{}],walk:{name:'桟橋'}})).every(Boolean));
assert(A.gifts({},{notes:[],walk:{race:1}}).pen);
assert(!A.approach({reportStep:'seat'},'coast',{}).atlas);
assert.equal(A.approach({},'tavern',{}).atlas,1);
assert.equal(A.approach({atlas:1},'vow',{}).paperStage,'vow');
assert(!A.approach({atlas:1},'supper',{}).paperStage);
let orders=0;
const combos=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
let state={atlas:1,journal:1,screening:['raiou','fugaku','yomi'],aired:true,shots:[1,2,3]};
const drafts={};
for(const site of Object.keys(P.teams)){
  const {next,patch}=A.visit(state,site);
  assert.equal(next,'dispatch');
  state={...state,...patch};
  assert.equal(state.clips.length,0);
  assert(!state.camp&&!state.focus);
  const t=P.rehearsal(site),base=[];
  for(const [round,section] of t.rounds.entries()){
    const {id}=P.field(t,section.from).find(d=>d.pos>1&&!base.some(x=>x.id===d.id));
    base.push({round,id,live:round===2,shutter:J.lens(site,round,id).target().x});
  }
  const byRound=J.pages({...state,clips:base});
  // あとから中継席で映像を替えても、撮影に居合わせた客とその号の部数は動かない。
  const first=t.rounds[0].crowd,later=t.rounds[1].crowd;
  for(const contact of [first,null]){
    const before={...state,boardHelper:contact,clips:base};
    const counts=s=>J.pages(s).map(q=>q.orders).join();
    const posted={...before,...A.approach(before,'posted',{boardHelper:later})};
    assert.equal(counts(before),counts(posted));
    const spot=site==='pier'?'flag':'pier';
    const away={...posted,...A.visit(posted,spot).patch};
    const back={...away,...A.visit(away,site).patch};
    assert.equal(counts(before),counts(back));
    const fresh={...back,clips:back.clips.map((q,j)=>j===1?{...q,signalFrom:later}:q)};
    assert.equal(J.pages(fresh)[1].orders,J.pages(before)[1].orders+1);
    assert.equal(counts({...fresh,boardHelper:first}),counts(fresh));
  }
  for(const order of combos){
    for(let length=1;length<=3;length++){
      const clips=order.slice(0,length).map(i=>base[i]);
      const current={...state,clips};
      assert.equal(A.free(current).join(),order.slice(length).sort().join());
      const pages=J.pages(current);
      for(const [i,entry] of pages.entries())assert.deepEqual(entry,byRound[order[i]]);
      orders++;
    }
  }
  for(const round of [3,-1,0.5,1])assert.throws(()=>J.pages({...state,clips:[base[1],{...base[0],round}]}));
  Object.assign(state,{clips:base,ticket:{ids:[t.reply.id],kind:'複勝'},camp:{id:t.reply.id,lessons:[2]},campNotes:[]});
  drafts[site]=JSON.stringify({clips:state.clips,camp:state.camp});
}
for(const site of ['pier','flag','stall','pier','pier']){
  const {next,patch}=A.visit(state,site);
  state=JSON.parse(JSON.stringify({...state,...patch}));
  assert.equal(next,'studio');
  assert.equal(JSON.stringify({clips:state.clips,camp:state.camp}),drafts[site]);
  assert(!state.albums[site]);
  assert.equal(Object.keys(state.albums).length,2);
  assert(A.gifts(state,empty).mic&&A.gifts(state,empty).projector);
}
assert.throws(()=>A.visit(state,'__proto__'));
console.log('PASS',JSON.stringify({tries,timedPrograms:120*1001,possiblePrograms:sets.size,orders}));
