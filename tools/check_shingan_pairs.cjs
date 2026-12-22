'use strict';
// node tools/check_shingan_pairs.cjs — セーブとブラウザを使わず、実際の神兎走行関数で検算する。
const assert=require('node:assert/strict');
const vm=require('node:vm'), fs=require('node:fs');
const ctx=vm.createContext({window:{}});
for(const file of ['shingan_race','shingan_pairs'])
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+file+'.js'),'utf8'),ctx,{filename:file});
const model=ctx.window.ShinganPairs;
const roster=vm.runInContext('SHINGAN_ROSTER',ctx);
const original=JSON.stringify(roster);
const ids=Array.from(roster,d=>d.id);
const serialize=run=>JSON.stringify(run.rows.map(r=>[r.id,r.time]));
const threshold=vm.runInContext('SHINGAN_TIE',ctx);
let offers=0;
function verifyWindow(trial) {
  const {run,leaders,reply}=trial;
  const top=new Set(run.rows.slice(0,3).map(r=>r.id));
  let gain=false;
  for(const [i,id] of ids.entries()){
    for(const [kind,picks] of [['単勝',[id]],['複勝',[id]],...ids.slice(i+1).map(second=>['ワイド',[id,second]])]){
      const outcome=model.examine(run,kind,picks);
      const hit=kind==='単勝'?leaders.includes(id):picks.every(p=>top.has(p));
      const expected=!hit?'miss':leaders.length>1&&picks.every(p=>leaders.includes(p))?'refund':'pay';
      assert.equal(outcome,expected);
      if(outcome==='pay')gain=true;
      offers++;
    }
  }
  assert.equal(gain,!run.clear,'利益を狙える券と引き分けが矛盾した');
  const offer=model.winningTicket(run);
  assert.equal(!!offer,gain);
  if(offer)assert.equal(model.examine(run,offer.kind,offer.ids),'pay');
  if(reply)assert.equal(model.examine(run,reply.kind,[reply.id]),'pay');
}
let tested=0;
for(const [site,visit] of Object.entries(model.visits)) {
  let draws=0;
  let pairs=0;
  const paths=[];
  const forms=new Set();
  for(const mate of visit.four.slice(1)) {
    const scheduled=model.plan(site,mate);
    const {training,leaders,reply,run}=scheduled;
    verifyWindow(scheduled);
    assert.deepEqual(Object.keys(training).sort(),ids.slice().sort());
    assert.equal(scheduled.pairs.flat().length,8);
    forms.add(scheduled.pairs.map(p=>p.slice().sort().join('-')).sort().join('/'));
    assert.ok(leaders.length<=2,'個別取材を始める前に答えが出た');
    assert.equal(reply.id,run.rows[leaders.length===1?0:2].id);
    assert.equal(reply.kind,leaders.length===1?'単勝':'複勝');
    if(leaders.length===2) pairs++;
    for(const d of roster)
      assert.ok(d.ab0.every((n,i)=>training[d.id][i]>=n));
    const memo=serialize(run);
    let options=0;
    for(const id of ids) for(let segment=0;segment<5;segment++) {
      const trial=model.plan(site,mate,{id,segment});
      tested++;
      verifyWindow(trial);
      for(const dragon of ids) {
        const after=trial.training[dragon];
        assert.ok(after.every((n,i)=>Number.isInteger(n)&&n<=100&&n>=training[dragon][i]));
        if(dragon!==id) assert.deepEqual(after,training[dragon]);
      }
      assert.equal(serialize(trial.run),serialize(ctx.shinganRun(trial.training)));
      assert.equal(trial.run.clear,trial.reply===null);
      if(!trial.run.clear) continue;
      assert.equal(leaders.length,2);
      assert.equal(trial.leaders.length,3);
      for(const name of trial.leaders) {
        assert.ok(model.raceNotes(trial.run,name).places.at(-1)===1);
        assert.ok(trial.run.rows.find(row=>row.id===name).gap<=threshold);
      }
      assert.ok(trial.leaders.includes(id));
      assert.ok(leaders.every(n=>trial.leaders.includes(n)));
      paths.push(id+' / '+model.segments[segment].label);
      draws++; options++;
    }
    assert.equal(serialize(model.plan(site,mate).run),memo);
    assert.ok(leaders.length!==2||options>0,'二頭が並んだのに次の一手がない');
  }
  assert.equal(forms.size,3);
  assert.ok(pairs>0 && pairs<3);
  assert.ok(draws>0);
  console.log(visit.title,paths);
}
assert.equal(tested,360);
assert.equal(offers,369*44);
const sample=model.plan('flag','phenix').run;
assert.throws(()=>model.examine(sample,'単勝',['fugaku','yomi']));
assert.throws(()=>model.examine(sample,'複勝',['other']));
assert.throws(()=>model.examine(sample,'ワイド',['fugaku','fugaku']));
assert.throws(()=>model.examine(sample,'三連単',['fugaku']));
console.log('神兎の窓口',offers,'通り');
assert.equal(JSON.stringify(roster),original);
assert.throws(()=>model.plan('__proto__','goka'));
assert.throws(()=>model.plan('flag','souten'));
assert.throws(()=>model.plan('pier','yomi',{id:'goka',segment:-1}));
assert.throws(()=>model.plan('pier','yomi',{id:'__proto__',segment:1}));
console.log('OK',tested);

// 新しい号外の上映会。手元のセーブは使わず、既存の発行処理で発走前の見積りと控えを照合する。
const festival=require('../js/shingan_festival.js');
const lab=require('../js/shingan_economy_lab.js');
const report={window:{ShinganPairs:model,ShinganFestival:festival},
  ACTIVE_SKILLS:['gym','volunteer','reading','english','yoga','tea','cooking','invest'].map(id=>({id,name:id})),
  fifthStoryOutfit:p=>p.outfit||'drajela',OUTFITS:[{id:'drajela',name:'ドラジェラ'}]};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/shingan_report.js'),'utf8'),report);
const R=report.window.ShinganReport;
const read=p=>R.contacts(p,festival.capture(p));
assert.equal(Object.values(read({})).flat().length,0);
assert.ok(!R.answerFor('stall',false).includes('ポロ'));
assert.ok(R.answerFor('stall',true).includes('ポロ'));
const past={islandPlay:{omiyage:{got:{himono:{mimi:'港の朝'},sea_glass:{}}},residents:{p:{kota:{n:5}}}},
  activeSkills:{cooking:1,gym:1},outfitsBought:['drajela']};
const untouched=JSON.stringify(past),seen=read(past);
assert.equal(untouched,JSON.stringify(past));
assert.ok(seen.stall.some(d=>d.quote==='港の朝'));
assert.ok(seen.pier.some(d=>d.title.includes('シーグラス')));
assert.ok(seen.stall.some(d=>d.text.includes('卵')));
assert.equal(seen.flag.length,1);
assert.equal(seen.flag[0].dress,'drajela');
past.islandPlay.residents.p.kota.n=6;
past.activeSkills=Object.fromEntries(report.ACTIVE_SKILLS.map(x=>[x.id,2]));
const full=Object.values(read(past)).flat();
assert.ok(full.some(d=>d.title.includes('コタ')));
assert.ok(full.some(d=>d.text.includes('だしを引き')));
assert.ok(report.ACTIVE_SKILLS.every(d=>full.some(x=>x.title.startsWith(d.name))));
assert.deepEqual(Object.keys(R.towns),Object.keys(model.visits));

let counter=0,more=0,limited=0;
for(const [commerce,industry] of [[0,0],[1,0],[4,0],[4,4],[8,8]]){
  for(const callout of Object.keys(R.towns)){
    const mem=festival.capture({island:{lv:{commerce,industry}},shingan:{festival:{story:{callout}}}});
    const copy=JSON.stringify(mem);
    for(const [at,pick] of [['pier','rosso'],['stall','miruka']]){
      for(const topic of ['miruka','rosso','raika','gando','baran','momu','seram','rubel']){
        if(topic===pick)continue;
        const pages=[{pick,at,mode:'talk'},{pick:topic,at:'flag',mode:'talk'}];
        const legacy=festival.issuePlan(mem,[],{version:1,report:1,pages});
        for(const medium of ['screen','lead','flag']){
          const issue={version:1,report:1,showing:medium==='screen',pages:pages.map((g,i)=>({...g,mode:medium===['lead','flag'][i]?'live':'talk'}))};
          const plan=festival.issuePlan(mem,[],issue);
          const shop=plan.commerce;
          for(const g of plan.segments) {
            assert.equal(g.budget,g.win+g.place+g.wide+g.shopping+g.unspent);
            assert.ok(g.unspent>=0&&g.shopping<=g.count);
          }
          assert.equal(shop.units,plan.segments.reduce((n,g)=>n+g.shopping,0));
          assert.ok(shop.units<=shop.stock&&shop.units<=shop.stalls);
          assert.equal(shop.sales-shop.cost,shop.net);
          assert.equal(Object.values(plan.stake).reduce((a,b)=>a+b,0),plan.total);
          if(medium==='screen'){
            assert.deepEqual(plan.stake,legacy.stake);
            if(shop.units>legacy.commerce.units)more++;else limited++;
          }else assert.deepEqual(shop,legacy.commerce);
          const pool=lab.settlePool(plan.stake,['miruka','rosso']);
          assert.ok(pool.odds[pick]>1);
          counter++;
        }
        assert.deepEqual(festival.issuePlan(mem,[],{version:1,report:1,pages}),legacy);
      }
    }
    assert.equal(copy,JSON.stringify(mem));
  }
}
assert.ok(more&&limited);
console.log('号外と屋台',counter,'上映で追加注文',more,'売場または在庫上限',limited);
