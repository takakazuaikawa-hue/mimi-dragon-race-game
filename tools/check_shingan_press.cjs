'use strict';
// node tools/check_shingan_press.cjs ── 新聞の予想・中継は競技の結果を左右しない
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({window:{}});
for(const name of ['shingan_race','shingan_pairs','shingan_press'])
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8'),ctx,{filename:name});
const {ShinganPress:P,ShinganPairs:M}=ctx.window;
const paths=[];
for(const site of Object.keys(P.teams)){
  const trial=P.rehearsal(site),snapshot=JSON.stringify(trial);
  assert.equal(trial.leaders.length,2);
  const fields=trial.rounds.map(r=>P.field(trial,r.from));
  const ways=[0,0,0,0];
  assert.equal(new Set(trial.rounds.map(s=>s.crowd)).size,3);
  for(const a of fields[0].slice(1))for(const b of fields[1].slice(1))for(const c of fields[2].slice(1)){
    const names=[a.id,b.id,c.id];
    if(new Set(names).size<3)continue;
    for(let live=0;live<3;live++){
      const items=names.map((id,i)=>({id,live:live===i}));
      const clips=P.show(trial,items);
      const hits=clips.filter(d=>d.gain>0).length;
      ways[hits]++;
      assert.equal(clips.length,3);
      assert.equal(P.show(trial,items.slice(0,2)).length,2);
      for(const [i,d] of clips.entries()){
        const pos=M.raceNotes(trial.run,d.id).places;
        assert.equal(d.gain,pos[d.from]-pos[d.to]);
        assert.equal(d.orders>0,d.gain>0);
        assert.ok(d.orders>=0&&d.orders<=9);
      }
      const total=clips.reduce((n,d)=>n+d.orders,0);
      paths.push({site,total,hits,names:names.join('/'),live});
      // それぞれの場所の二台目。取材済みの子が次の主役になることもある。
      for(let k=0;k<3;k++){
        const other=fields[k].find(u=>u.pos!==1&&u.id!==items[k].id);
        const withFriend=items.map((c,j)=>j===k?{...c,side:other.id}:c);
        const result=P.show(trial,withFriend);
        const change=result[k].orders-clips[k].orders;
        assert.equal(change,Number(result[k].sideAfter<result[k].sideBefore));
        assert.equal(result[k].gain,clips[k].gain);
      }
    }
  }
  assert.ok(ways.every(v=>v>0));
  assert.equal(JSON.stringify(trial),snapshot);
  assert.equal(JSON.stringify(P.rehearsal(site)),snapshot);
  assert.throws(()=>P.show(trial,[{id:fields[0][0].id,live:false}]));
  assert.throws(()=>P.show(trial,[{id:'goka',live:true},{id:'goka',live:false}]));
  assert.throws(()=>P.show(trial,[{id:fields[0][1].id,live:true},{id:fields[1][4].id,live:true}]));
  for(const [i,item] of P.teams[site].stories.entries()){
    const object=P.witness(site,i);
    assert.equal(object.focus.id,item.id);
    assert.ok(object.left>object.right);
    const next=M.plan(site,P.teams[site].mate,object.focus);
    assert.ok(next.run.clear&&next.leaders.length===3&&next.leaders.includes(item.id));
    assert.ok(trial.leaders.every(id=>next.leaders.includes(id)));
    for(const [id,row] of Object.entries(trial.training))
      assert.ok(row.every((v,i)=>v<=next.training[id][i]));
  }
  const cases=paths.filter(p=>p.site===site),peak=Math.max(...cases.map(p=>p.total));
  console.log(site,'最多予約',peak,'例',cases.filter(p=>p.total===peak).slice(0,1));
  console.log(site,ways.join(' / '),'中継の的中が０・１・２・３本の件数');
}
console.log('取材の順と生中継',paths.length,'通り');

// 版２。ミミの本命は全八頭。読者と重ねても別の一頭でも、自由票と予算を保存する。
const F=require('../js/shingan_festival.js'),lab=require('../js/shingan_economy_lab.js');
let editions=0,low=Infinity,max=0,overlap=0,misses=0;
let reviews=0,trade=0;
assert.throws(()=>F.reviewIssue({issue:{version:2}}));
for(const lv of [0,4,8]){
  const island={lv:Object.fromEntries(['commerce','industry','public','dragon','race','infra'].map(k=>[k,lv]))};
  const memory=F.capture({island});
  const before=JSON.stringify(memory);
  const other=F.otherRace(memory,'rosso');
  for(const [at,pick] of [['stall','miruka'],['pier','rosso']]){
    for(const {id} of other.choices)for(const method of ['screen','lead','flag']){
      let recent=null;
      for(const returning of [null,{flag:7,stall:6,pier:9},{flag:90,stall:90,pier:90}])for(let reserved=0;reserved<=18;reserved++){
        const issue={version:2,report:1,reserved,...(returning?{returning}:{}),showing:method==='screen',pages:[
          {at,pick,mode:method==='lead'?'live':'talk'},
          {at:'flag',pick:id,mode:method==='flag'?'live':'talk'}
        ]};
        const plan=F.issuePlan(memory,[],issue);
        const number=Object.values(plan.stake).reduce((a,b)=>a+b,0);
        assert.equal(number,plan.total);
        assert.equal(plan.readers.reduce((v,r)=>v+r.reserved,0),reserved);
        if(returning)for(const g of plan.readers){
          assert.ok(g.familiar<=returning[g.id]);
          assert.ok(g.directed-g.reserved<=g.count);
        }
        if(recent)assert.equal(recent.total,number);
        recent=plan;
        for(const s of plan.segments){
          assert.equal(s.budget,s.shopping+s.win+s.place+s.wide+s.unspent);
          assert.ok(s.unspent>=0);
        }
        const pool=lab.settlePool(plan.stake,other.receipt.order.slice(0,2));
        assert.ok(pool.odds[pick]>1,'別組の読者に利益が出ない ' + JSON.stringify([lv,at,pick,id,method,reserved,pool.odds]));
        for(const r of plan.readers)if(pool.odds[r.pick])assert.ok(r.min<=pool.odds[r.pick]&&pool.odds[r.pick]<=r.max);
        if(reserved===5){
          const readers=plan.readers.map(g=>({...g,rate:pool.odds[g.pick]||0}));
          const record={issue,snapshot:memory,tip:pick,reach:at==='pier'?'pier':'local',markets:[],receipt:{other:{readers}}};
          const saved=JSON.stringify(record);
          const choices=F.reviewIssue(record);
          const shown=choices.filter(x=>x.chosen);
          assert.equal(shown.length,1);
          assert.equal(shown[0].mode,method);
          assert.deepEqual(shown[0].paid,readers.map(x=>x.rate));
          assert.equal(shown[0].hits,readers.reduce((s,d)=>s+(d.rate?d.directed:0),0));
          for(const row of choices)assert.ok(row.hits>=0&&row.hits<=row.tips&&row.paid[0]>1);
          if(choices.some(x=>x.hits>shown[0].hits&&x.paid[0]<shown[0].paid[0]))trade++;
          assert.equal(JSON.stringify(record),saved);
          reviews++;
        }
        if(id===pick)overlap++;
        if(!pool.odds[id])misses++;
        low=Math.min(low,pool.odds[pick]);max=Math.max(max,pool.odds[pick]);
        editions++;
      }
    }
  }
  assert.equal(JSON.stringify(memory),before);
}
assert.ok(overlap&&misses&&trade);
console.log('発行後の三案検算',reviews,'別案で的中票増と一人の取分減が両立',trade);
console.log('予約と二人の選択',editions,'同じ一頭',overlap,'外れ',misses,'映像から選んだ客',low,max);
