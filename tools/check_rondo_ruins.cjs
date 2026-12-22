'use strict';
// node tools/check_rondo_ruins.cjs [seed count]
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const env={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/rondo_ruins.js'),'utf8'),env);
const G=env.window.RondoRuins;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/rondo_ruins_ui.js'),'utf8'),env);
{
  const compare=env.window.RondoRuinsUI.compareTurn;
  const room={turn:5,gem:[7],markers:{7:'sun'},bridges:[]};
  const original={depth:5,hp:5,wind:3,room};
  const copy=JSON.stringify(original);
  assert.equal(compare(original,{...original,hp:6,wind:2}),'本番との差　体力＋1　風−1');
  assert.equal(compare(original,{...original,hp:6,room:{...room,turn:6}}),'');
  assert.equal(compare(original,{...original,hp:6,depth:4}),'');
  assert.equal(compare(original,{...original,room:{...room,markers:{}}}),'今度は門が開いた');
  assert.equal(JSON.stringify(original),copy);
}
const trials=Number(process.argv[2]||160);
const hist={},giftUse={},routes=new Set(),visited=new Set();
const copy=x=>JSON.parse(JSON.stringify(x));
function navigate(run,smart,side){
  const s=run.room;
  const destination=()=>{
    if(s.bridges.length&&!s.pressed){
      if(G.flight(run,s.lever))return s.lever;
      return s.bridges.find(i=>G.range(s.lever,i)===2)+G.W;
    }
    if(!G.unlocked(s))return s.gem.find(i=>s.markers[i]==='sun');
    return s.doors[side]??s.doors[0];
  };
  for(let k=0;run.phase==='play'&&k<120;k++){
    const goal=destination(),red=G.danger(s);
    if(goal===s.lever){
      if(!G.move(run,goal,true))throw Error('lever');continue;
    }
    const path=G.path(s,s.player,goal);
    assert(path.length,'route '+[run.seed,s.kind,s.player,goal,s.pressed]);
    const danger=i=>red.has(i)||s.floor[i]==='!';
    let to=path[0],fly=false;
    const tail=G.tailwind(s);
    const sail=smart===2?path.slice().reverse().find(i=>tail.has(i)&&s.floor[i]!=='!'&&!G.inMist(s,i)):null;
    if(sail!=null){to=sail;fly=true}
    else if(smart&&(danger(to)||smart===2&&(G.inMist(s,to)||run.wind>=2))){
      const jump=path.slice(0,4).reverse().find(i=>G.flight(run,i)&&s.floor[i]!=='!');
      if(jump!==undefined){to=jump;fly=true}
      else if(danger(to)&&s.floor[to]!=='!'&&!red.has(s.player)&&!(smart===2&&G.inMist(s,s.player)))to=s.player;
    }
    const balance=run.wind;
    assert(G.move(run,to,fly),'move '+[run.seed,s.kind,s.player,to]);
    if(sail!=null){assert(run.event.includes('ride'));assert(run.wind>=balance)}
    assert(run.hp>=0&&run.hp<=run.max&&run.wind>=0&&run.wind<=3);
  }
  assert.notEqual(run.phase,'play','loop '+[run.seed,s.kind]);
}
function tryRun(seed,smart,hard=0){
  const run=G.create(seed,hard);
  assert.equal(run.room.player,G.start);assert.equal(run.depth,1);
  assert.equal(run.perks.length,0);
  for(;;){
    const s=run.room;
    visited.add(s.kind);
    const original=copy(s);
    assert.deepEqual(copy(G.layout(seed,run.depth,s.kind)).floor,original.floor);
    const side=(seed>>(run.depth-1))&1;
    navigate(run,smart,side);
    if(run.phase!=='choose')break;
    assert.equal(new Set(run.choices).size,3);
    assert.equal(G.take(run,'fake'),false);
    const gift=run.choices[(seed+run.depth)%3];
    giftUse[gift]=(giftUse[gift]||0)+1;
    assert(G.take(run,gift));
  }
  const record=G.returnHome({attempts:1},run);
  assert(!('room' in record)&&!('perks' in record)&&!('seed' in record));
  assert.equal(record.clears,run.phase==='clear'?1:0);
  assert.equal(record.deepest,run.depth);
  const tag=(smart===2?'ride':smart?'read':'rush')+hard;
  if(!hist[tag])hist[tag]={clear:0,lost:0,steps:0,hp:0,rides:0};
  hist[tag][run.phase]++;hist[tag].steps+=run.steps;hist[tag].hp+=run.hp;
  hist[tag].rides+=run.rides;
  routes.add(run.history.join('/'));
}
for(let seed=0;seed<trials;seed++){
  for(const kind of Object.keys(G.rooms)){
    const s=G.layout(seed,kind==='vault'?5:2,kind);
    if(s.bridges.length){
      const approach=s.bridges.find(i=>G.range(s.lever,i)===2)+G.W;
      assert(G.path(s,G.start,approach).length>0,'windmill '+[seed,kind,approach]);
      for(const i of s.bridges)s.floor[i]='.';
    }
    for(const n of Object.keys(s.markers).map(Number)){
      if(n!==s.lever)assert(G.path(s,G.start,n).length>0,[seed,kind,n]);
    }
  }
  tryRun(seed,false);tryRun(seed,true);tryRun(seed,true,2);tryRun(seed,2,2);
}
const timed=G.create(617);
assert(!G.flight(timed,undefined));
assert(!G.flight(timed,NaN));
timed.perks.push('bell');
assert(G.move(timed,G.start-G.W,true));
const clock=timed.room.clock,after=G.rails(timed.room,2).map(q=>q.eta);
assert.equal(timed.room.frost,2);
for(let i=0;i<2;i++){
  assert.equal(G.rails(timed.room).length,0);
  assert(G.move(timed,timed.room.player));
}
assert.equal(timed.room.clock,clock);
assert.deepEqual(after,G.rails(timed.room).map(q=>q.eta));
const old=G.stats({depth:99,seed:123,notes:-8,room:{},attempts:Infinity});
assert.equal(old.notes,0);assert.equal(old.attempts,0);
console.log({trials,hist,giftUse,rooms:visited.size,routes:routes.size});

function fixture(seed,depth,kind){
  const r=G.create(seed);
  r.kind=kind;r.depth=depth;r.room=G.layout(seed,depth,kind);
  r.room.damage=0;r.room.hunters=[];
  return r;
}
for(let i=1;i<=32;i++){
  const seat=fixture(i,3,'stands'),s=seat.room;
  const seats=Object.keys(s.features).map(Number);
  assert(seats.length&&seats.every(j=>s.height[j]>0&&G.open(s,j)));
  s.player=seats[0];const hp=seat.hp;
  for(let t=0;t<6&&!s.portrait;t++)assert(G.move(seat,s.player));
  assert(s.portrait&&seat.hp===hp&&seat.wind===3&&seat.notes===16);
  assert(!Object.values(s.markers).includes('note'));
  const b=fixture(i,2,'belfry'),a=b.room;
  a.player=a.bridges.find(j=>G.range(j,a.lever)===2)+G.W;
  b.wind=0;assert(G.move(b,a.lever,true));
  assert.equal(a.frost,4);assert(a.bridges.every(j=>G.open(a,j)));
  const w=fixture(i,4,'well');
  w.room.player=Number(Object.keys(w.room.features).at(-1));w.hp=2;
  w.room.rails=[];assert(G.move(w,w.room.player));
  assert(w.hp===4&&w.feather);assert(G.move(w,w.room.player));assert.equal(w.hp,4);
  const f=fixture(i,3,'fern'),bush=Number(Object.keys(f.room.features)[0]);
  f.room.rails=[];f.room.player=bush;f.room.hunters=[{pos:bush,sleep:0,phase:0}];
  assert(!G.danger(f.room).has(bush));assert(G.move(f,bush));
  assert(f.hp===6&&f.room.hunters[0].sleep===4&&!f.room.features[bush]);
  const bird=fixture(i,3,'wing');bird.wind=0;
  const free=Array.from(G.tailwind(bird.room)).find(j=>G.range(j,G.start)>3);
  const earned=Number(bird.room.markers[free]==='gust');
  assert(Number.isInteger(free)&&G.move(bird,free,true));assert(bird.rides===1&&bird.wind===earned);
  const dash=fixture(i,4,'run'),q=dash.room,exit=q.doors[i%2];
  q.player=exit+G.W;q.startAt=0;delete q.markers[q.gem[0]];
  assert(G.move(dash,exit));assert(dash.feather&&dash.sprint===1);
  assert(i%2?dash.wind===3:dash.hp===dash.max);
  assert.equal(dash.choices[0],G.preview(dash,i%2)[0]);
  const night=G.create(i,2),r=night.room;
  const before=night.hp;r.turn=r.fog-1;
  assert(G.inMist(r,r.player));assert(G.move(night,r.player));assert(night.hp<before);
  const home=G.returnHome({},night),again=G.create(i+1);
  assert(!home.room&&!home.wind&&again.room.turn===0&&again.hp===again.max&&!again.notes);
}
console.log('Room actions, gate prizes, new expeditions and night mist OK');

for(let seed=0;seed<32;seed++){
  for(const side of [0,1]){
    const run=fixture(seed,5,'vault'),s=run.room,goal=s.gem[side];
    assert(!G.assign(run,s.lever));
    assert(G.assign(run,goal));
    assert.equal(s.turn,0);
    assert(G.assign(run,goal)&&!s.partner);
    assert(G.assign(run,goal));
    assert(G.move(run,G.start-G.W,true));
    assert(!s.partner&&s.markers[goal]==='sun'&&run.event.includes('recall'));
    assert(G.assign(run,goal));
    const length=s.partner.duration;
    for(let n=0;n<length;n++)assert(G.move(run,s.player));
    assert.equal(s.partnerSun,goal);
    assert(!s.markers[goal]&&!s.partner&&run.event.includes('partner'));
    assert(!G.unlocked(s));
    assert(!G.assign(run,s.gem[1-side]));
    assert.equal(run.wind,1);
    assert(!('partner' in G.returnHome({},run)));
  }
}
console.log('Twin wings: either sun, recall, reunion and no carried room state OK');

// 事前に調べても本物の探索は変わらない。実際に走った歩数・危険・消費を照合する。
for(let seed=0;seed<64;seed++){
  const trip=G.create(seed),s=trip.room;
  const sun=G.path(s,s.player,s.gem[0]);
  assert.equal(sun.length,4);
  const start=JSON.stringify(trip);
  const walk=G.survey(trip,sun);
  assert.equal(walk.stop,'pause');
  const at=G.takeoff(trip,walk.steps);
  assert.equal(at,1);
  const short=G.survey(trip,[sun[0],sun[3]],0,[at]);
  assert.equal(short.steps.length,2);
  assert.equal(short.stop,'pause');
  assert.equal(short.danger,null);
  assert.equal(G.takeoff(trip,G.survey(trip,sun,1).steps),2);
  assert.equal(G.takeoff(trip,[]),null);
  assert.equal(JSON.stringify(trip),start);
  for(const i of sun)assert(G.move(trip,i));
  const across=[G.at(4,6),G.at(4,5)];
  const before=JSON.stringify(trip);
  assert.equal(G.survey(trip,across).danger.turn,2);
  assert.equal(G.survey(trip,across,1).danger,null);
  assert.equal(JSON.stringify(trip),before);
  for(const timing of [0,1,2,3,4]){
    const preview=G.survey(trip,across,timing),r=copy(trip);
    for(const step of preview.steps){
      assert(G.move(r,step.i));
      assert.deepEqual(copy(r.event),copy(step.events));
    }
    assert.equal(r.hp,timing?6:5);
  }
  const another=fixture(seed,5,'vault');
  assert(G.assign(another,another.room.gem[1]));
  const v=another.room;
  v.hunters=[{pos:v.gem[1],sleep:0,phase:1}];
  const initial=JSON.stringify(another);
  G.survey(another,G.path(v,v.player,v.gem[0]),4);
  assert.equal(JSON.stringify(another),initial);
}
console.log('Survey: 64 layouts, timing, partner and no committed moves OK');

for(const [place,depth] of Object.entries(G.floors)){
  let visits=0;
  for(let seed=0;seed<16;seed++){
    const r=G.create(seed,0,place);
    while(r.depth<depth){
      const s=r.room;
      const side=r.depth+1===depth?s.next.indexOf(place):seed%2;
      assert(side>=0);
      if(r.depth+1!==depth)assert.deepEqual(s.next,G.layout(seed,r.depth,s.kind).next);
      navigate(r,1,side);
      if(r.phase!=='choose')break;
      assert(G.take(r,r.choices[0]));
    }
    if(r.depth===depth){
      assert.equal(r.kind,place);
      assert(Object.values(r.room.markers).includes('note'));
      assert(!('seek' in G.returnHome({},r)));
      visits++;
    }
  }
  assert(visits>=12,place);
}
assert.equal(G.create(10,0,'unknown').seek,null);
console.log('Sketchbook: routes from the first floor to all nine subjects OK');

for(let seed=0;seed<64;seed++)for(const side of [0,1]){
  const race=fixture(seed,4,'run'),s=race.room;
  assert.equal(G.echoes(s).length,0);
  s.rails=[];s.startAt=0;delete s.markers[s.gem[0]];
  const finish=s.sprint[side];
  for(let t=0;t<=finish;t++){
    const q=G.echoes(s,t)[side];
    assert.equal(q.left,finish-t);
    assert.equal(q.line[q.to]===s.doors[side],t===finish);
    assert(G.open(s,q.line[q.to]));
    assert.equal(G.echoes(s,t+1)[side].from,q.to);
  }
  s.turn=finish-1+seed%2;
  s.player=s.doors[side]+G.W;
  const before=JSON.stringify(race);
  const preview=G.survey(race,[s.doors[side]]);
  assert.equal(preview.margin,0-seed%2);
  assert.equal(JSON.stringify(race),before);
  assert(G.move(race,s.doors[side]));
  assert.equal(race.margin,0-seed%2);
  assert.equal(race.feather,seed%2===0);
}
console.log('Racing footsteps: 128 paths, arrival, after the limit, reward OK');

for(let seed=0;seed<96;seed++){
  const r=G.create(seed),s=r.room;
  for(const i of G.path(s,s.player,s.gem[0]))assert(G.move(r,i));
  const a=G.at(4,6),b=G.at(4,5),before=JSON.stringify(r);
  const draw=G.survey(r,[a,b],0,[1]);
  assert(!draw.danger&&draw.steps[1].fly);
  assert.equal(draw.wind,s.markers[b]==='gust'?3:2); // 着地時に風を拾う場合がある
  const view=G.survey(r,[a],1,[],true);
  assert(view.launch.free.includes(b));
  const free=G.survey(r,[a,b],1,[1]);
  assert(free.steps[2].events.includes('ride'));
  assert.equal(free.wind,3);
  assert.equal(JSON.stringify(r),before);
  for(const st of free.steps){
    assert(G.move(r,st.i,st.fly));
    assert.deepEqual(copy(r.event),copy(st.events));
  }
  assert.equal(r.wind,free.wind);
  assert.equal(r.rides,1);
  const w=fixture(seed,3,'wing');w.wind=0;
  for(let wait=0;wait<5;wait++){
    const look=G.survey(w,[],wait,[],true);
    const q=copy(w);
    for(let i=0;i<wait;i++)assert(G.move(q,q.room.player));
    if(look.launch){
      for(let i=0;i<G.N;i++)assert.equal(look.launch.targets.includes(i),G.flight(q,i));
    }
  }
  const tower=fixture(seed,2,'belfry'),hall=tower.room;
  hall.player=hall.bridges.find(j=>G.range(j,hall.lever)===2)+G.W;
  assert(G.open(hall,hall.player));
  const bell=G.survey(tower,[hall.lever],0,[0]);
  assert(bell.steps[0].events.includes('peal'));
  const actual=copy(tower);
  assert(G.move(actual,hall.lever,true));
  assert.deepEqual(copy(bell.steps[0].events),copy(actual.event));
  if(actual.hp===tower.hp)assert.equal(bell.stop,'pause');
  else assert.equal(bell.danger.turn,1); // ミミは飛ばず、走路に残る
  assert.equal(hall.pressed,0);
  assert.equal(G.survey(tower,[G.at(0,0)],0,[0]).stop,'grounded');
}
console.log('Flight plans: 96 layouts, danger, wind across turns, bell and preview parity OK');

let sails=0;
for(let seed=0;seed<128;seed++){
  const r=G.create(seed);
  for(let i=0;i<5;i++)assert(G.move(r,r.room.player-G.W));
  const snapshot=JSON.stringify(r);
  for(const [to,wait] of G.windMap(r)){
    assert.equal(wait,1);
    assert(!G.flight(r,to));
    const preview=G.survey(r,[to],wait,[0]);
    assert(!preview.danger&&!preview.guard&&preview.steps.at(-1).events.includes('ride'));
    const q=G.fork(r);
    for(const step of preview.steps)assert(G.move(q,step.i,step.fly));
    assert.equal(q.rides,1);
    assert.equal(q.room.player,to);
    assert.equal(q.hp,r.hp);
    assert.equal(q.wind,r.wind);
    sails++;
  }
  assert.equal(JSON.stringify(r),snapshot);
  const night=G.fork(r);night.room.night=true;night.room.rise=1;night.room.fog=1;
  assert.equal(G.windMap(night).size,0);
  const fork=G.fork(r);fork.room.player=G.at(4,5);
  fork.room.guard=true;
  assert.equal(G.windMap(fork).size,0);
}
assert(sails>100);
console.log('Seram: no damage, no lost guard, forecast matches actual flight',sails);

// 滝裏の舟と貝は別の守り。下見では本番の消費回数を変えない。
{
  const full=fixture(13,2,'pool');
  full.room.player=Number(Object.keys(full.room.markers).find(i=>full.room.markers[i]==='basin'));
  full.hp=full.max;full.feather=false;
  assert(G.waterPrize(full,4,true));assert(full.feather);
  assert.equal(full.hp,full.max);
  const r=fixture(13,2,'pool'),s=r.room;
  s.player=Number(Object.keys(s.markers).find(i=>s.markers[i]==='basin'));
  s.guard=true;r.perks=['shell'];r.hp=2;r.wind=0;
  assert(G.waterPrize(r,3,true));assert(!G.waterPrize(r,3,true));
  assert.equal(G.guardCount(s),2);assert.equal(r.wind,3);assert.equal(r.hp,4);
  s.night=true;s.fog=1;s.rise=1;s.rails=[];s.player=G.start;
  const report=G.survey(r,[],3);
  assert.equal(report.guard.turn,1);
  assert(report.guard.events.includes('waterWard'));
  assert(report.steps[1].events.includes('used:shell'));
  assert.equal(report.danger.turn,3);assert.equal(G.guardCount(s),2);
  assert.deepEqual(copy(r.used),{});
  for(const step of report.steps){
    assert(G.move(r,s.player));assert.deepEqual(copy(r.event),copy(step.events));
  }
  assert.equal(s.damage,1);assert.equal(r.hp,3);assert.equal(r.used.shell,1);
  assert.equal(G.guardCount(s),0);
  const saved=G.returnHome({},r);
  for(const k of ['waterWard','guard','perks','used'])assert(!(k in saved));
}
{
  const r=fixture(13,1,'yard'),s=r.room;
  r.perks=['breeze','moss','plume','bell'];r.charge=4;r.wind=0;
  assert.equal(G.windSteps(r),1);
  s.floor[s.player-G.W]='!';
  assert(G.move(r,s.player-G.W));assert.equal(r.wind,1);assert.equal(r.hp,6);
  const goal=s.player-4*G.W;
  assert(G.move(r,goal,true));
  assert.deepEqual(copy(r.used),{breeze:1,moss:1,plume:1,bell:1});
  assert.equal(s.frost,2);
  const early=fixture(11,2,'belfry');
  early.perks=['bell'];early.room.player=early.room.lever+2*G.W;
  assert(G.move(early,early.room.lever,true));
  assert.equal(early.room.frost,4);
  assert(G.move(early,early.room.player+G.W,true));
  assert.equal(early.room.frost,3);
}
console.log('Relics: two guards, no spending in preview, saved stats, wind recovery, flight and clock OK');

// 走路の向こうにいる影を引きつけて、こちら側で待つ。追跡の予告、下見、実移動は一致すること。
for(const across of [true,false])for(const shift of [0,1,2]){
  const r=fixture(1,3,'wing'),s=r.room;
  const cell=n=>across?G.at(4,4+n):G.at(4+n,4);
  s.floor.fill('.');s.features={};s.markers={};s.player=cell(2);s.clock=0;r.wind=0;
  s.hunters=[{pos:cell(0),sleep:0,phase:0}];
  s.rails=[{line:4+shift,across,cycle:5,phase:0,reverse:false}];
  const h=G.pursuit(s)[0];
  assert(h.blocked&&h.to===cell(shift));
  assert.equal(G.danger(s).has(s.player),shift===2);
  const future=G.survey(r,[],1);
  assert.equal(!!future.danger,shift===2);
  assert(G.move(r,s.player));
  assert.equal(s.hunters[0].pos,cell(shift));
  assert.equal(s.hunters[0].sleep,4);
  assert.equal(r.wind,1);assert(r.event.includes('sidestep'));
  assert.equal(r.hp,shift===2?5:6);
  assert.deepEqual(copy(future.steps[0].events),copy(r.event));
}
console.log('影の疾走と石竜の交差、予告・下見・実移動 6経路 OK');

// 木の実を取っておく理由。殻を投げると走路の向こうへ誘えるか、下見と同じ三歩を進める。
for(let seed=0;seed<96;seed++){
  const r=fixture(seed,3,'fern'),s=r.room;
  const here=G.at(4,9),target=G.at(4,4);
  s.floor.fill('.');s.features={};s.markers={[here]:'fruit'};s.player=here;
  s.hunters=[];s.rails=[];s.clock=0;
  assert(!G.canLure(r,target));
  assert(G.move(r,here));assert(r.husk&&r.hp===r.max);
  s.clock=0;
  s.hunters=[{pos:G.at(4,7),phase:seed%4,sleep:0},{pos:G.at(6,7),phase:seed%3,sleep:1}];
  s.rails=[{line:6,across:true,cycle:5,phase:seed%2?0:4}];
  const initial=JSON.stringify(r),hint=G.soundPath(r,target);
  assert(hint&&hint.lines.length===2&&!hint.risk);
  assert(!G.move(r,here,false,G.at(4,1)));
  assert(!G.move(r,here,true,target));
  assert(!G.move(r,here-1,false,target));
  assert(!G.soundPath(r,here));
  assert.equal(JSON.stringify(r),initial);
  const paths=s.hunters.map(h=>[h.pos]);
  for(let j=0;j<3;j++){
    assert(G.move(r,here,false,j?-1:target));
    assert(!G.move(r,here,false,target));
    assert.equal(s.rattle,2-j);assert(!r.husk);
    s.hunters.forEach((h,i)=>{if(paths[i].at(-1)!==h.pos)paths[i].push(h.pos)});
  }
  assert.deepEqual(copy(hint.lines),copy(paths));
  assert.equal(s.bait,undefined);
  if(seed%2)assert(hint.blocked.length);
  assert(!('husk' in G.returnHome({},r)));
}
console.log('木の実の殻と影二頭　96通り、未確定の取消、３歩の照合、持ち帰りなし OK');

// 初見の庭で、見えている石竜の通り道を選び、待機と飛行を実行する。
{
 let offers=0,rides=0;
 for(let seed=0;seed<trials;seed++){
  const r=G.create(seed),s=r.room;
  for(const i of G.path(s,s.player,s.gem[0]))assert(G.move(r,i));
  for(const i of G.path(s,s.player,s.doors[0])){
   if(!G.survey(r,[i]).danger){assert(G.move(r,i));continue}
   const before=JSON.stringify(r),options=G.chase(r,i);
   assert.equal(JSON.stringify(r),before);
   if(options.length)offers++;
   for(const {i:to} of options){
    const t=G.fork(r);
    assert(G.move(t,s.player)&&G.move(t,to,true));
    assert(t.event.includes('ride'));assert.equal(t.room.player,to);
    assert.equal(t.wind,r.wind);assert.equal(t.hp,r.hp);assert.equal(t.steps,r.steps+2);
    rides++;
   }
   const fog=G.fork(r);fog.room.fog=fog.room.turn+1;
   assert.equal(G.chase(fog,i).length,0);
   const shield=G.fork(fog);shield.room.guard=true;
   assert.equal(G.chase(shield,i).length,0);
   break;
  }
 }
 assert.equal(offers,trials);
 console.log('庭の石竜',offers,'通り、着地',rides,'件。霧と守り消費の除外 OK');
}

{
 const pairCases=[
  ['moss','swift', (r,s,to)=>{s.floor[to]='!';r.wind=0},r=>r.wind===3],
  ['bell','shell',(r,s,to)=>{s.floor[to]='!';s.guard=true},r=>!r.room.guard&&r.room.frost===4],
  ['pack','lens',(r,s,to)=>{s.markers[to]='note';r.hp=1},r=>r.hp===4],
  ['breeze','plume',r=>{r.charge=2;r.wind=0},r=>r.feather&&r.wind===1]
 ];
 for(const [a,b,setup,ok] of pairCases){
   const r=fixture(19,3,'fern'),s=r.room,to=G.start-G.W;
   r.perks=[a,b];s.rails=[];s.floor[to]='.';delete s.markers[to];
   setup(r,s,to);assert.equal(G.pair(r,a).id,b);
   const original=JSON.stringify(r),preview=G.survey(r,[to]);
   assert.equal(JSON.stringify(r),original);assert(G.move(r,to));
   assert(ok(r),a);assert(r.event.includes('pair:'+a));
   assert.deepEqual(copy(r.event),copy(preview.steps[0].events));
 }
 let total=0,far=0;
 for(let seed=0;seed<160;seed++){
   const r=fixture(seed,3,'wing'),s=r.room;
   const targets=Object.keys(s.markers).filter(i=>s.markers[i]==='gust').map(Number);
   const first=targets.shift(),near=G.adjacent(first).find(i=>G.open(s,i));
   s.player=near;s.rails=[];r.wind=0;
   assert(G.move(r,first));
   assert.deepEqual(copy(G.links(s)),targets);
   const expire=G.fork(r);assert(G.move(expire,first));assert(!G.links(expire.room).length);
   for(const to of targets){
     const t=G.fork(r),forecast=G.survey(t,[to],0,[0]);
     assert(G.move(t,to,true));assert.equal(t.room.player,to);
     assert(t.event.includes('spring')||t.event.includes('ride'));
     assert.deepEqual(copy(forecast.steps[0].events),copy(t.event));
     assert(!G.links(t.room).includes(first));assert.equal(t.wind,2);
     total++;if(G.range(first,to)>4)far++;
   }
 }
 assert(far>0);console.log('連携４組／羽根の着地点',total,'通常の４歩を越えた近道',far);
}
