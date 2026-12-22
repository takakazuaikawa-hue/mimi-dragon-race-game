'use strict';
// 検証専用。ブラウザーから読み込まない。売上・費用は千コイン単位。
// 同じ試行番号の全条件で、天候・候補・個人の選好を共通にする。
const assert=require('node:assert/strict');
const F=require('../js/shingan_festival.js');
const {settlePool}=require('../js/shingan_economy_lab.js');
const ids=F.counter(false).dragons.map(d=>d.id);
const sample=512, C=24;
const days=12;
function random(seed){
  let x=seed>>>0;
  return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296;};
}
const limits=new Map();
function capacity(level,day) {
  const key=level+'-'+day;
  if(!limits.has(key)) {
    const lv=Object.fromEntries('infra public dragon commerce race industry'.split(' ').map(id=>[id,level]));
    const p={island:{lv},flags:{poroFound:true},collection:Object.fromEntries(ids.map(id=>[id,{scouted:true}]))};
    const receipt=F.market(F.capture(p),8,day,'place',day?'phenix':'fugaku').receipt;
    assert.equal(receipt.cost,C);
    limits.set(key,receipt);
  }
  return limits.get(key);
}
// 0 は既知の一着、1～7 は相手候補（毎回ラベルを付け直す）。
// 的中確率を指定した情報源の簡約表現。誤答は正解を除く6頭から等確率。
function signal(actual,p,u,r){return u<p?actual:1+(actual+Math.floor(r*6))%7;}
function tape(i){
  const r=random(0x5eeda123+Math.imul(i+1,0x9e3779b9));
  const fans=Array.from({length:3},()=>Array.from({length:40},()=>({
    appetite:r(),follow:r(),regular:r(),size:r()
  })));
  const events=Array.from({length:days},()=>{
    const second=1+Math.floor(7*r()),news=r(),other=r();
    const storm=r()<.22;
    const draws=fans.map(group=>group.map(()=>Array.from({length:8},r)));
    return {second,news,other,storm,draws};
  });
  return {fans,events};
}
function path(world,settings){
  const {initial=48,handover=4,precision=.45,level=1,leave=true,reach=.35,voice=.36,knowledge=.24,
    press=true,margin=1,shock=1,big=1,closeCost=0,delay=0,repeat=false,decay=.6,oracle=true}=settings;
  let cash=initial,minCash=initial,early=0,late=0,privateBuyers=0,count=0,priorLoss=0,meanPool=0;
  let effective=0,sessions=0,ruinDay=null,hitReaders=0,stakes=0;
  for(let d=0;d<days;d++){
    if(d===handover)cash-=closeCost;
    if(cash<C && ruinDay===null)ruinDay=d;
    minCash=Math.min(minCash,cash);
    // 経営不能後も潜在需要を同じ天候で測る。存続フラグは一度落ちたら復活しない。
    const {second,news,other,storm,draws}=world.events[d];
    const tip=signal(second,precision,news,other);
    const active=oracle && (!leave||d<handover+delay);
    const q=capacity(level,d%2), win=Array(8).fill(0),place=Array(8).fill(0);
    let units=0,budget=0,readers=0,nonOracle=0,loss=0;
    const limit=storm?Math.max(0,1-.65*shock):1;
    for(let g=0;g<3;g++){
      const segment=q.segments[g];
      for(let j=0;j<segment.count;j++){
        const fan=world.fans[g][j],u=draws[g][j];
        if(g===2 && u[0]>=limit) continue;
        const audience=g>0 && press && fan.follow<reach;
        const independent=g>0 && !audience;
        // 観戦だけ、見送り、単複併買が可能。読者が全員購入する保証は置かない。
        const friction=repeat?priorLoss*.2:0;
        const attend=active?(g===0?.63:.70):1-.48*decay**(d-handover-delay+1);
        if(oracle && u[1]>=attend+(audience?.13:0)-friction)continue;
        const weight=fan.size<.04?big:1;
        const winUnits=segment.win/segment.count*weight, placeUnits=segment.place/segment.count*weight;
        budget+=10*weight;
        if(!active || u[2]<.35) win[active?0:Math.floor(8*u[3])]+=winUnits;
        if(g===0)continue;
        if(units<Math.min(q.commerce.stalls,q.commerce.stock) && u[4]<.88)units++;
        const wants=fan.appetite<Math.max(0,Math.min(1,.42+voice*(audience?1:0)+.16*fan.regular-friction));
        if(!wants)continue;
        // 神眼の複勝を買い続ける人もいる。退場後は一着の事前知識も消える。
        let choice;
        if(active && u[5]<.36)choice=0;
        else if(audience){choice=tip;readers+=placeUnits;}
        else choice=signal(second,knowledge,u[6],u[7]);
        place[choice]+=placeUnits;
        if(independent && choice!==0 && d>=handover)privateBuyers++;
        if(choice!==0)nonOracle+=placeUnits;
        if(choice!==0 && choice!==second)loss+=placeUnits;
      }
    }
    const w=settlePool(win,[0]),p=settlePool(place,[0,second]);
    assert(w.sales+p.sales+units<=budget);
    if(active) assert.equal(w.houseNet,0);
    const profit=w.houseNet+p.houseNet+.5*units*margin-C;
    cash+=profit;
    priorLoss=p.sales?loss/p.sales:0;
    if(d<handover){
      early+=profit;meanPool+=p.houseNet;stakes+=readers;
      if(tip===second)hitReaders+=readers*(p.odds[tip]??1);
    }else{
      late+=profit; count+=Number(nonOracle>0);
      const sq=place.slice(1).reduce((n,x)=>n+x*x,0);
      effective+=sq?nonOracle**2/sq:0;sessions++;
    }
  }
  const survives=ruinDay===null && cash>=C;
  return {early:early/handover,late:late/sessions,min:minCash,final:cash,
    pre:Number(ruinDay===null || ruinDay>=handover),survives:Number(survives),
    joint:Number(survives && privateBuyers>0 && count>=6 && effective/sessions>=2),
    diversity:effective/sessions,pool:meanPool/handover,hitReaders,stakes};
}
const scenarios={
  base:{}, story:{handover:2}, storyPoor:{handover:2,level:0}, storyPoorFunded:{handover:2,level:0,initial:72}, storyNoPaper:{handover:2,press:false}, storyCost:{handover:2,closeCost:24}, noPaper:{press:false}, noReachEffect:{voice:0}, noIsland:{level:0},
  stallsOnlyOff:{margin:0},town:{level:4}, paperlessTown:{level:4,press:false}, noStoresTown:{level:4,margin:0}, townCost:{level:4,closeCost:24},stay:{leave:false},stayTown:{leave:false,level:4},
  perfect:{precision:1},cheap:{precision:1/7},oneTip:{reach:1},perfectTip:{precision:1,reach:1}, nothingButTip:{reach:1,voice:1}, crowdsKnow:{knowledge:.8},
  absent:{oracle:false}, cost:{closeCost:24}, lateBoat:{delay:3}, slowReturn:{decay:.95},
  storm:{shock:1.5},whale:{big:8},fatigue:{repeat:true},narrow:{reach:.12},broad:{reach:.7}
};
// 毎回一票、元本の再投資なし。1.1倍の的中、元返し、外れは別の事象。
function comparison(n,paid,refund,odds=1.1){
  const loss=n-paid-refund;
  if(![paid,refund,loss].every(x=>Number.isInteger(x)&&x>=0)||!n)throw Error("invalid trial counts");
  return {paid,refund,loss,net:Math.round(100*(paid*(odds-1)-loss)),gross:(paid*odds+refund)/n};
}
function main(){
  const examples=[[10,9,0],[10,9,1],[10,1,9],[10,0,10]].map(a=>comparison(...a));
  assert.deepEqual(examples.map(x=>x.net),[-10,90,10,0]);
  if(!process.argv.includes('--json'))console.table(examples);
  const runs=Object.fromEntries(Object.keys(scenarios).map(k=>[k,[]]));
  for(let i=0;i<sample;i++){
    const world=tape(i);
    for(const [k,s] of Object.entries(scenarios))runs[k].push(path(world,s));
  }
  const avg=a=>a.reduce((n,x)=>n+x,0)/a.length;
  const round=x=>+x.toFixed(3);
  const out=Object.entries(runs).map(([k,a])=>{
    const mean=f=>avg(a.map(x=>x[f]));
    const ref=k.startsWith("story")?"story":"base";
    const delta=a.map((x,i)=>x.survives-runs[ref][i].survives),md=avg(delta);
    return {case:k,before:round(mean('early')),after:round(mean('late')),survive:a.filter(x=>x.survives).length,
      joint:a.filter(x=>x.joint).length,diversity:round(mean('diversity')),
      readerROI:mean('stakes')?round(mean('hitReaders')/mean('stakes')-1):null,
      ref,diff:round(md),pairedSE:round(Math.sqrt(avg(delta.map(x=>(x-md)**2))/(sample-1)))};
  });
  assert(runs.story.every((r,i)=>r.survives>=runs.storyCost[i].survives));
  assert(runs.base.every((r,i)=>r.early===runs.stay[i].early));
  assert(runs.base.every((r,i)=>r.survives>=runs.cost[i].survives));
  assert(runs.oneTip.every(x=>x.joint===0));
  if(process.argv.includes('--json'))console.log(JSON.stringify(out));else console.table(out);
}
if(require.main===module)main();
module.exports={tape,path,capacity,comparison};
