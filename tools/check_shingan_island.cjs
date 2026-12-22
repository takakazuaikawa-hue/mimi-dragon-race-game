'use strict';
// node tools/check_shingan_island.cjs [日程数]
// 実機と同じ三日間を、画面上で得られる情報だけでプレイする。
// 下の勝率は仮定した客の反応に対する比較。人間の勝率や面白さの推定には使わない。
const assert=require('node:assert/strict');
const G=require('../js/shingan_island_game.js'),L=require('../js/shingan_economy_lab.js');
const {sites,total}=G,links={flag:'小旗',pier:'読者',stall:'朝食'};
const schedules=Number(process.argv[2]||300);
const selections={first:0,second:0,win:0},effects={moves:0,repeat:0,multi:0,shift:0};
const copy=x=>JSON.parse(JSON.stringify(x));
const cash=x=>Math.round(x*100)/100;
const maxBy=(items,key)=>items.reduce((a,b)=>key(a)>=key(b)?a:b);
function play(game,job){
  const m=G.ledger(game);
  const remaining=sites.slice().sort((a,b)=>m.live[b]-m.live[a]);
  let mode=job==='中継'?'live':'shop',at=remaining[0];
  if(job==='定位置')at='flag';
  if(job==='使い分け'||job==='取材あり'||job==='人気のみ'){
    mode=m.event==='pier'||(m.event==='flag'&&m.cash>=23)?'live':'shop';
  }
  if((at==='stall'&&m.event==='stall'&&mode==='shop')||(at==='pier'&&m.event==='pier'&&mode==='live'))at=remaining[1];
  const targets=remaining.filter(k=>k!==at);
  const to=job==='定位置'?'stall':targets[0];
  const call=job==='取材あり'&&m.day===2?to:null;
  const stage={...game,at,call},v=G.ledger(stage);
  const score=d=>job==='人気のみ'||job==='定位置'?d.support:
    v.seen.filter(s=>s.ids.includes(d.id)).length*10+Number(d.fit)*4-d.support*.1;
  const pick=maxBy(v.runners,score).id;
  return G.send(stage,{mode,to,pick});
}
function compare(){
  const jobs=['定位置','人気のみ','屋台','中継','使い分け','取材あり'];
  const summary={},wins=jobs.map(()=>new Set());
  for(const [j,job] of jobs.entries()){
    let profit=0,fans=0,correct=0,active=0,rich=0;
    for(let seed=0;seed<schedules;seed++){
      let game=G.start(seed,links);
      for(let i=0;i<3;i++)game=play(game,job);
      const t=G.ledger(game);
      assert.ok(t.done);
      const guests=total(t.fans);
      assert.equal(t.success,t.cash>=G.cost&&guests>=G.target);
      if(t.success)wins[j].add(seed);
      profit+=t.cash;fans+=guests;correct+=t.receipts.filter(x=>x.hit).length;
      active+=Number(guests>=G.target);rich+=Number(t.cash>=G.cost);
      if(job==='取材あり')assert.ok(t.used);
    }
    summary[job]={成功:wins[j].size,客数達成:active,資金達成:rich,平均資金:cash(profit/schedules),平均人数:cash(fans/schedules),的中:cash(correct/(3*schedules))};
  }
  console.log('日程数',schedules);console.table(summary);
  if(schedules>=100){
    const only=(a,b)=>[...a].filter(x=>!b.has(x)).length;
    console.log('屋台のみで成功',only(wins[2],wins[3]),'中継のみで成功',only(wins[3],wins[2]));
    assert.ok(only(wins[2],wins[3])&&only(wins[3],wins[2]));
    assert.ok(wins[4].size>wins[0].size&&wins[4].size>wins[1].size);
    assert.ok(summary.取材あり.的中>summary.使い分け.的中);
    assert.ok(wins.every(s=>s.size<schedules));
  }
}
function audit(q,view,plan,outlook){
  assert.equal(q.oracle,view.oracle);
  assert.equal(q.audience*8,q.win+q.tickets);
  assert.equal(q.pool.sales+q.winPool.sales,q.audience*8+1);
  assert.equal(q.meals<=q.audience,true);
  assert.ok(q.food<=q.meals*2);
  assert.ok(q.fee>=G.cost);
  assert.equal(q.cash,cash(view.cash+q.net));
  assert.equal(q.net,cash(q.pool.houseNet+q.winPool.houseNet+q.food-q.fee));
  assert.equal(total(q.stake),q.tickets);
  for(const pool of [q.winPool,q.pool]){
    assert.equal(cash(pool.sales-pool.payout),pool.houseNet);
    assert.equal(cash(total(pool.payouts)),pool.payout);
    assert.ok(pool.houseNet>=0);
  }
  for(const c of q.options){
    const win=c.kind==='win';
    const before=win?{[q.oracle]:q.win*3/4,others:q.win/4}:q.stake;
    const count=before[c.id]+1;
    const pay=L.settlePool({...before,[c.id]:count},win?[q.oracle]:[q.oracle,q.second]);
    assert.equal(c.paid,Math.round(pay.payouts[c.id]*1000/count));
    assert.ok(q.bet.paid>=c.paid);
    if(c.kind===q.bet.kind&&c.id===q.bet.id)assert.deepEqual(pay,win?q.winPool:q.pool);
  }
  selections[q.bet.kind==='win'?'win':q.bet.id===q.oracle?'first':'second']++;
  const expected=q.hit?outlook.hit:outlook.miss;
  assert.ok(q.cash>=expected.cash);
  assert.equal(total(q.fans),expected.fans);
  if(q.hit){
    assert.equal(q.odds,outlook.odds);
    assert.equal(q.refund,outlook.refund);
    assert.equal(q.refund,q.pool.payouts[q.pick]===q.stake[q.pick]+Number(q.bet.id===q.pick));
    assert.equal(q.cash,expected.cash);
  }else assert.equal(q.odds,0);
  assert.equal(q.hit,plan.pick===q.second);
  assert.ok(sites.every(k=>Number.isInteger(q.fans[k])&&q.fans[k]>=0));
  const start=copy(q);
  for(const pct of [0,20,50,75,100]){
    const shadow=G.follow(q,pct);
    assert.equal(shadow.tickets+1,q.audience*8+1);
    assert.equal(shadow.tickets+1,shadow.pool.sales+shadow.winPool.sales);
    assert.equal(Math.abs(shadow.portion-pct*shadow.tickets/100)<=.5001,true);
    if(!pct){
      assert.deepEqual(shadow.bet,q.bet);
      assert.equal(shadow.net,q.net);
    }
    if(pct===100){
      assert.equal(shadow.bet.paid,1000);
      assert.ok(shadow.net<0);
    }
  }
  assert.deepEqual(q,start);
  effects.moves++;
}
for(const seed of [...Array(12).keys(),42,4294967295]){
  let game=G.start(seed,links);
  const visited=[];
  for(let day=1;day<=3;day++){
    const snapshot=copy(game),morning=G.ledger(game);
    assert.equal(morning.day,day);
    assert.equal(morning.seen.length,0);
    assert.ok(!('second' in morning||'sights' in morning||'hot' in morning));
    assert.equal(new Set([...morning.runners.map(d=>d.id),morning.oracle]).size,5);
    visited.push(morning.event);
    const possible=new Set(),bets=new Set(),aftermath=new Set();
    for(const at of sites){
      const seen={...game,at};
      const v=G.ledger(seen);
      assert.equal(v.seen.length,1);
      assert.ok(!('second' in v||'sights' in v));
      for(const to of sites.filter(k=>k!==at)){
        if(!v.used){
          const other=G.ledger({...seen,call:to});
          assert.equal(other.seen.length,2);
          const shared=other.seen[1].ids.filter(id=>other.seen[0].ids.includes(id));
          assert.equal(shared.length,1);
          effects.multi++;
        }else assert.throws(()=>G.ledger({...seen,call:to}));
        for(const {id:pick} of v.runners)for(const mode of ['live','shop']){
          const plan={pick,to,mode},out=G.outlook(v,plan);
          const settled=G.ledger(G.send(seen,plan));
          const q=settled.receipts.at(-1);
          audit(q,v,plan,out);
          possible.add(q.second);
          bets.add(q.bet.kind+q.bet.id);
          aftermath.add(q.cash+'/'+total(q.fans));
          if(!v.used){
            const helper=G.ledger(G.send({...seen,call:to},plan)).receipts.at(-1);
            assert.deepEqual(helper,q,'取材のお願いだけで走りや収支が変化した');
          }
        }
      }
    }
    assert.equal(possible.size,1,'取材先・中継・掲載で走りが変化した');
    assert.ok(aftermath.size>1);
    if(bets.size>1)effects.shift++;
    assert.deepEqual(snapshot,game);
    game=play(game,'取材あり');
    const next=G.ledger(copy(game));
    assert.deepEqual(next,G.ledger(game));
    assert.equal(next.receipts.at(-1).second,[...possible][0]);
    effects.repeat++;
  }
  assert.equal(new Set(visited).size,3);
  assert.throws(()=>G.send(game,{to:'flag',mode:'live',pick:'miruka'}));
}
assert.ok(selections.first&&selections.second&&effects.shift);
const empty=G.start(0);
assert.throws(()=>G.ledger({...empty,call:'flag',at:'pier'}));
assert.throws(()=>G.ledger({...empty,at:'bad'}));
assert.throws(()=>G.send({...empty,at:'flag'},{to:'flag',mode:'shop',pick:'miruka'}));
assert.throws(()=>G.start(-1));
assert.throws(()=>G.ledger({...empty,turns:[null]}));
// 試遊版の一例。本命、取材先、二人目、派遣先が同じで、届け方だけ異なる。
function sample(methods){
  let game=G.start(448,links);
  for(const [day,pick] of ['rubel','raika','gando'].entries()){
    game=G.send({...game,at:'flag',call:day===1?'stall':null},{pick,to:'stall',mode:methods[day]});
  }
  return G.ledger(game);
}
const mixed=sample(['shop','live','live']),shops=sample(['shop','shop','shop']);
const races=g=>g.receipts.map(q=>[q.oracle,q.second,q.pick,q.hit]);
assert.deepEqual(races(mixed),races(shops));
assert.deepEqual(mixed.receipts.map(x=>x.hit),[true,true,false]);
assert.deepEqual([mixed.success,total(mixed.fans),mixed.cash],[true,20,39.8]);
assert.deepEqual([shops.success,total(shops.fans),shops.cash],[false,19,61.2]);
assert.ok(shops.receipts[1].odds>mixed.receipts[1].odds);
console.log('盤面の全行動と検算',effects,'セレスティアの購入',selections);
compare();

// 一度終えた日程で走りを知った人が、会場と届け方を工夫する余地を検査する。
// 同じ日程だけを再生する。初回の予想や実際のプレイヤーの成功率には使わない。
function challengeAgain(limit){
  const roadblocks=[];
  let already=0,one=0,more=0,nop=0;
  for(let seed=0;seed<limit;seed++){
    let game=G.start(seed);
    for(let i=0;i<3;i++)game=play(game,'使い分け');
    const baseline=G.ledger(game);
    if(baseline.success){already++;continue;}
    const forecast=baseline.receipts.map(r=>r.second);
    const turns=game.turns.map((t,i)=>({...t,pick:forecast[i]}));
    const known=G.ledger({...game,turns});
    if(known.success){one++;continue;}
    // 全問的中だけでは届かない。まず一日だけ、次に二日、三日とも変えてみる。
    const choices=turns.map((t,i)=>{
      const rest=[];
      for(const at of sites)for(const to of sites)if(at!==to)for(const mode of ['shop','live']){
        if(t.at!==at||t.to!==to||t.mode!==mode)rest.push({at,to,mode,pick:forecast[i],call:null});
      }
      return [t,...rest];
    });
    const alt=[null,null,null];
    function test(day,changes){
      if(day===3)return changes===0&&G.ledger({...game,turns:alt}).success;
      for(const [idx,turn] of choices[day].entries()){
        const left=changes-Number(idx>0);
        if(left<0)break;
        if(left>2-day)continue;
        alt[day]=turn;
        if(test(day+1,left))return true;
      }
      return false;
    }
    if(test(0,1))more++;
    else if(test(0,2)||test(0,3))nop++;
    else roadblocks.push(seed);
  }
  console.log('二着を知った再挑戦',{日程:limit,初回達成:already,予想だけで改善:one,一日変更:more,複数日変更:nop,全問的中でも届かない:roadblocks.slice(0,16),計:roadblocks.length});
}
if(process.argv.includes('--retry'))challengeAgain(schedules);
