'use strict';
// 研究ノートの再現用。本番のルールと同じ関数だけを使用。セーブに触れない。
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const F=require('../js/shingan_festival.js');
const {shinganRun}=require('../js/shingan_race.js');
const {settlePool}=require('../js/shingan_economy_lab.js');
const ctx=vm.createContext({window:{ShinganFestival:F}});
for(const file of ['shingan_race','shingan_finale'])
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+file+'.js'),'utf8'),ctx);
const ui=ctx.window.ShinganFinale;
ctx.window.ShinganEconomyLab={settlePool};
for(const [again,win,profit] of [[false,5,5000],[true,8,3200]]){
  const options=ui.stakesFor(again);
  assert.equal(options.length,35);
  assert.equal(options.at(-1).profit,0);
  assert.equal(options.find(x=>x.count===win).profit,profit);
  for(let n=1;n<=35;n++){
    const taken=n+(again?4:1),pool=settlePool({winner:taken,others:9},['winner']);
    assert.equal(options[n-1].count,n);
    assert.equal(options[n-1].rate,pool.payout/taken);
    assert.equal(options[n-1].profit,Math.round((pool.payout/taken-1)*n*1000));
    assert.equal(options[n-1].profit>=profit,n===win);
  }
}
ctx._sgName=id=>id;
const copyFor=topic=>ui.followUp({shingan:{festival:{story:{topic}}}});
assert.equal(ui.followUp({}),'');
assert.equal(copyFor('constructor'),'');
const columnIds=['rubel','gando','seram','miruka','rosso','baran','momu','raika'];
for(const id of columnIds)assert(copyFor(id).startsWith(id+'のところ'));
assert.equal(new Set(columnIds.map(id=>copyFor(id).split('。').slice(1).join('。'))).size,8);
delete ctx._sgName;
const before=F.counter(false),after=F.counter(true);
assert.deepEqual([before.win.sales,before.win.payout,before.operatingProfit],[296,236.8,35.2]);
assert.deepEqual([after.win.sales,after.win.payout,after.operatingProfit],[296,296,-24]);
for(let votes=1;votes<=296;votes++){
  const q=settlePool({a:votes,b:296-votes},['a']);
  assert.equal(q.houseNet,Math.min(59.2,296-votes));
  assert.equal(q.houseNet>=24,votes<=272);
}
console.log('単勝の集中度 296通り。費用を賄える上限 272票');
const ids=before.dragons.map(d=>d.id);
const player={coins:531,flags:{poroFound:true},collection:Object.fromEntries(ids.filter(id=>id!=='poro').map(id=>[id,{scouted:true}]))};
const saved=JSON.stringify(player),snapshot=F.capture(player);
const markets=[];
for (const day of [0,1]) {
  const place=day?'phenix':'fugaku';
  markets.push({snapshot,desk:day?'mixed':'place',place});
  for (const desk of ['place','mixed']) {
    const [small,large]=['local','pier'].map(reach=>F.market(snapshot,8,day,desk,place,reach));
    assert.deepEqual(small.receipt.order,large.receipt.order);
    assert.equal(small.receipt.order[1],place);
    assert(small.offer>large.offer && small.directed<large.directed);
    assert.equal(small.receipt.operatingProfit,large.receipt.operatingProfit);
    assert.equal(small.receipt.operatingProfit,(day?[43.2,48.4]:[46.4,37.6])[Number(desk==='mixed')]);
    for (const id of ids.filter(x=>x!==small.oracle)) for(const reach of ['local','pier']){
      const m=F.market(snapshot,8,day,desk,id,reach),q=m.receipt;
      assert.deepEqual(q.order,small.receipt.order);
      for (const k of ['win','place','wide']) {
        assert.equal(q.pools[k].sales,q.segments.reduce((a,g)=>a+g[k],0));
        assert.equal(q.pools[k].sales,Object.values(q.stakes[k]).reduce((a,x)=>a+x,0));
      }
      for(const g of q.segments)assert.equal(g.win+g.place+g.wide+g.shopping+g.unspent,g.budget);
    }
    console.log(day,desk,small.receipt.operatingProfit,small.directed,small.offer,large.directed,large.offer);
  }
}
// 発走前に選んだ二人を固定。記事が外れた場合も含め、施設・配布先の全端点で検算。
let bills=0;
for(const level of [0,1,4,8]){
  const s=F.capture({...player,island:{lv:Object.fromEntries(snapshot.facilities.map(x=>[x.id,level]))}});
  const board=F.otherRace(s);
  assert(!board.receipt && !board.order);
  for(const {id} of board.choices) for(const reach of ['local','pier']){
    const q=F.otherRace(s,id,reach).receipt;
    assert.equal(q.vendor,board.vendor);assert.equal(q.visitor,board.visitor);
    assert(q.pool.odds[q.vendor]>1.1 && q.stake[q.vendor]>0);
    assert(!q.pool.odds[q.visitor] && q.stake[q.visitor]>0);
    assert.equal(q.hit,q.order.slice(0,2).includes(id));
    assert.equal(q.main+q.pool.sales+q.commerce.sales+q.segments.reduce((n,g)=>n+g.unspent,0),
      q.segments.reduce((n,g)=>n+g.budget,0));
    assert.equal(Math.round(q.operatingProfit*1000),Math.round((q.pool.sales-q.pool.payout+q.commerce.net-q.cost)*1000));
    assert(q.segments.slice(1).every(g=>g.unspent>=9)); // 一枚だけの客を各組一人割り当て可能
    bills++;
  }
}
console.log('決戦の同日別組・予算と的中者の照合',bills);
const copy=x=>JSON.parse(JSON.stringify(x));
const book={...F.restore(player),story:{step:'ready',markets,tip:'rosso'}};
const start=ui.initial(player),base=copy(ui.group(start));
const active=F.challenge(book,snapshot,{nonce:20,drawSeed:2},start);
const restore=b=>F.restore({...player,shingan:{festival:copy(b)}});
assert.throws(()=>F.challenge(book,F.capture({}),{nonce:1,drawSeed:1},start));
const two=copy(base);two.souten[4]+=2;
const three=copy(two);three.yomi[4]+=7;
for(const [i,t] of [base,two,three].entries()){
  ctx.a=t;
  assert.equal(vm.runInContext('_sgPredict(shinganRun(a)).lead',ctx),i+1);
  for(const kind of ['tan','fuku','wide']){
    const b=restore(F.train(active,t,kind));
    assert.equal(F.outcome(b).success,i===2);
    assert.deepEqual(b.active.receipt.times,shinganRun(t).rows.map(x=>x.time));
    assert.throws(()=>F.train(b,t,kind));
    if(i<2){
      const again=restore(F.retry(b));assert.deepEqual(again.active.training,t);
      assert.equal(again.active.attempts.length,1);
      assert.equal(F.outcome(again),null);
    }else{
      assert.throws(()=>F.retry(b));
      const old=copy(b);old.active.receipt.times[0]-=.01;assert.throws(()=>restore(old));
      const v=F.recoveryView(b);assert.equal(v.cash,95600);
      assert.equal(b.active.receipt.other.pool.houseNet,24.8);
      const fake=copy(b);fake.active.receipt.other.pool.payout++;assert.throws(()=>restore(fake));
      const later=restore(F.settleRecovery(b,b.active.id,b.revision,{desk:'place',contract:'local'},snapshot));
      assert(F.outcome(later).success);assert.equal(F.recoveryView(later).history.length,1);
      const race=later.active.recoveryPeriods[0].receipt.race;assert.equal(race.oracleId,null);assert(race.pools.win.houseNet>0);
    }
  }
}
// 前売りが消える前の三日。常連には利益が出ても、島には開催費が足りない。
const dusk=F.dusk();
assert.deepEqual([dusk.people,dusk.stakes.raiou,dusk.win.sales,dusk.win.payout,dusk.win.odds.raiou,dusk.operatingProfit],[11,64,88,70.4,1.1,-6.4]);
assert.equal(dusk.people*8,Object.values(dusk.stakes).reduce((a,x)=>a+x,0));
let visits=0,ledgers=0;
for(const level of [0,1,4,8]){
  const s=F.capture({...player,island:{lv:Object.fromEntries(snapshot.facilities.map(x=>[x.id,level]))}});
  for(const lamp of ['stall','pier']){
    for(const day of [0,1])for(const desk of ['place','mixed']){
      const {place}=markets[day],other=F.market(s,8,day,desk,place,'local',null,lamp==='pier'?'stall':'pier');
      const m=F.market(s,8,day,desk,place,'local',null,lamp);
      assert.deepEqual(m.receipt.order,other.receipt.order);
      if(!level){
        assert.equal(m.people,day?16:22);
        const expect=lamp==='stall'?[9.2,-2,-1.2,-12]:[9.6,-1.6,-2.4,-11.6];
        assert.equal(m.receipt.operatingProfit,expect[2*day+Number(desk==='mixed')]);
        const idx=lamp==='stall'?1:2;
        assert.equal(m.receipt.segments[idx].count-other.receipt.segments[idx].count,2);
      }
      for(const id of ids.filter(x=>x!==m.oracle))for(const reach of ['local','pier']){
        const item={snapshot:s,desk,place:id,lamp,reach},q=F.marketReceipt(item,day);
        assert.deepEqual(q.order,m.receipt.order);
        const unprinted=F.market(s,8,day,desk,null,reach,null,lamp);
        assert.equal(unprinted.receipt,null);
        assert.equal(unprinted.budget.oracleOdds,null);
        assert.equal(F.market(s,8,day,desk,id,reach,null,lamp).budget.oracleOdds,q.pools.win.odds[m.oracle]);
        const {sales,shopNet}=unprinted.budget;
        assert.equal(sales,Object.values(q.pools).reduce((total,pool)=>total+pool.sales,0));
        assert.equal(shopNet,q.commerce.net);
        assert(q.operatingProfit<=sales/5+shopNet-unprinted.cost+1e-9);
        assert(q.pools.win.odds[m.oracle]>1);
        assert(q.predictions[0].directedStake>0);
        for(const k of ['win','place','wide']){
          assert.equal(q.pools[k].sales,q.segments.reduce((n,g)=>n+g[k],0));
          assert.equal(q.pools[k].sales,Object.values(q.stakes[k]).reduce((n,x)=>n+x,0));
        }
        for(const g of q.segments)assert.equal(g.win+g.place+g.wide+g.shopping+g.unspent,g.budget);
        visits++;
      }
    }
    for(const first of ['place','mixed'])for(const second of ['place','mixed']){
      const days=markets.map((item,i)=>({...item,snapshot:s,lamp,desk:i?second:first}));
      const b=F.challenge({...book,story:{...book.story,markets:days}},s,{nonce:20,drawSeed:2},start);
      const bad=copy(b);bad.active.markets[1].lamp=lamp==='pier'?'stall':'pier';assert.throws(()=>restore(bad));
      const tried=restore(F.retry(F.train(b,two,'tan')));
      const signed=restore(F.train(tried,three,'fuku')),v=F.recoveryView(signed);
      const net=[dusk,...days.map((d,i)=>F.marketReceipt(d,i)),signed.active.receipt.other]
        .reduce((sum,d)=>sum+Math.round(d.operatingProfit*1000),0);
      assert.equal(v.opening.days,4);
      assert.equal(v.cash-v.arrears,net);
      if(!level&&lamp==='stall'&&first==='place'&&second==='mixed')assert.equal(v.arrears,8400);
      const later=restore(F.settleRecovery(signed,signed.active.id,signed.revision,{desk:'place',contract:'local'},s));
      assert.deepEqual(F.recoveryView(later).opening,v.opening);
      ledgers++;
    }
  }
}
console.log('灯りの選択と二日分の収支',visits,'四日分の繰越',ledgers);
const at={goka:79,raiou:66,souten:79,yomi:80,phenix:86,fugaku:72,glaze:70,poro:74};
let triples=0,maxSpread=0,minSpread=1;
for(const [i,a] of ids.entries()) for(const [j,b] of ids.entries()) for(const [k,c] of ids.entries()){
  if(i>=j || j>=k)continue;
  const t=copy(base);
  for(const id of [a,b,c])t[id][4]=at[id];
  for(const id of ids)assert(t[id].every((x,i)=>x>=start[id][i] && x<=100));
  const run=shinganRun(t);
  assert(run.clear && run.rows[3].gap>.10);
  assert.deepEqual(run.rows.slice(0,3).map(x=>x.id).sort(),[a,b,c].sort());
  maxSpread=Math.max(maxSpread,run.spread);minSpread=Math.min(minSpread,run.spread);triples++;
}
assert.equal(triples,56);
console.log('強化のみで同着可能な組',triples,'着差範囲',minSpread,maxSpread);
// 一様な仮想方策による感度分析。人間の成功率ではない。
let trials=0,wins=0,pairs=0;
for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){
  const t=copy(base);t.souten[4]+=i;t.yomi[4]+=j;
  const r=shinganRun(t);trials++;wins+=Number(r.clear);pairs+=Number(r.rows[1].gap<=.10&&!r.clear);
}
console.log('末脚 11×11 通り',trials,'二頭',pairs,'三頭',wins);
assert.deepEqual([trials,pairs,wins],[121,25,4]);
assert.equal(JSON.stringify(player),saved);

// A carried-over maxed roster cannot add another point and only ties two.
// Rebuilding this event's plan must leave the old training record intact.
const capped=Object.fromEntries(ids.map(id=>[id,[100,100,100,100,100]]));
const veteran={shingan:{ab:copy(capped)}};
assert.equal(shinganRun(ui.initial(veteran)).clear,false);
const fresh=copy(ui.newSchedule());
assert.deepEqual(fresh,base);
fresh.souten[4]+=2;fresh.yomi[4]+=7;
assert.equal(shinganRun(fresh).clear,true);
assert.deepEqual(veteran.shingan.ab,capped);
for(const day of [0,1]){
  const s=F.capture({}),which=day?'raiou':'goka';
  const q=F.market(s,8,day,'mixed',which,'pier',null,'stall').receipt;
  assert.equal(q.order.indexOf(which),2);
  assert.deepEqual(q.predictions.map(t=>[t.type,t.hit]),[['place',false],['wide',true]]);
}
