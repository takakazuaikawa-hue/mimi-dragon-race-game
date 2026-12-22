'use strict';
// node tools/check_rondo.cjs
// 実際の水路上を動いて保存・復帰し、島のレースを一切呼ばずに遊びが完結するかを調べる。
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const env={window:{}};
for(const file of ['rondo_wake','rondo_air','rondo_camera','rondo_harbor','rondo_ink','rondo']){
  const src=fs.readFileSync(path.join(__dirname,'..','js',file+'.js'),'utf8');
  vm.runInNewContext(src,env,{filename:file});
}
const {Rondo:G,RondoAir:A,RondoWake:W}=env.window;
const fish=W.fish.map(p=>[p.x,p.y]);
const left=[[261,172],[454,173],[545,245],[482,481],[670,597],[985,596,297]];
const right=[[1073,332],[1052,441],[1055,576],[991,652]];
function steer(points,initial){
  const s=W.create(initial);
  for(const [x,y,jump] of points){
    let hit=false;
    for(let i=0;i<600&&!s.finished;i++){
      const dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy);
      if(d<28)break;
      if(jump&&!hit&&d<jump)hit=W.leap(s,dx,dy);
      W.step(s,dx,dy);
      assert(Number.isFinite(s.x+s.y+s.z+s.poro.x+s.poro.y));
    }
  }
  for(let i=0;i<160;i++)W.step(s);
  return W.save(s);
}
{
  const boat=W.create(),snapshot=JSON.stringify(boat),points=fish.slice();
  const preview=W.traceCourse(boat,points);
  assert.equal(JSON.stringify(boat),snapshot);
  assert.equal(points.length,8);
  while(points.length&&boat.fish<8&&boat.t<12)W.step(boat,...W.steer(boat,points));
  assert.equal(preview.caught.length,boat.fish);
  assert.equal(preview.shoal,boat.shoal);
  assert.equal(boat.fish,8);
  assert.equal(preview.stalled,false);
}
// 石橋、魚、寄り道の浅瀬から、入口の輪を選んだとき。紙の上では舟もポロも進まない。
for(const at of [W.wing,W.fish.at(-1),...W.extras]){
  const s=W.create({v:1,x:at.x,y:at.y,fish:8,wing:true});
  const before=JSON.stringify(s),points=W.route(s,W.dock.x,W.dock.y);
  assert(W.traceCourse(s,points).finished,JSON.stringify(at));
  assert(!W.traceCourse(s,[]).finished);
  assert.equal(JSON.stringify(s),before);
}
const w=steer(fish);
assert.equal(w.order,'w');
assert.equal(w.shoal,8);
assert.equal(W.create(w).school,0);
assert.equal(W.create(w).shoal,8);
assert.equal(W.restore({v:1,fish:3,shoal:80}).shoal,3);
assert.equal(W.restore({v:1,fish:8}).shoal,0);
const rested=W.create();
for(const [x,y] of fish){
  const wanted=rested.fish+1;
  for(let i=0;i<600&&rested.fish<wanted;i++)W.step(rested,x-rested.x,y-rested.y);
  for(let i=0;i<260;i++)W.step(rested);
}
assert.equal(rested.order,'w');
assert.equal(rested.shoal,1);
const copy=s=>JSON.parse(JSON.stringify(s));
const leg=steer([...left,[1154,605],[1185,351,241],...right],copy(w));
assert.equal(leg.order,'we');
assert.equal(leg.finished,true);
assert(leg.trail.some(p=>p[2]>22));
assert(leg.extras&1);
// 下書きからのスケッチで魚や橋の上を通っても、入口探しには戻さない。
for(const target of [W.fish[0],W.wing,...W.extras]){
  const s=W.create({v:1,x:target.x,y:target.y});
  if(target===W.wing)s.z=30;
  W.step(s,0,0,true);
  assert.equal(s.fish,0);assert.equal(s.wing,false);
  assert(!s.events.some(e=>['bridge','east','fish','west','finish'].includes(e)));
  if(W.extras.includes(target))assert(s.extras&(1<<W.extras.indexOf(target)));
}
const e=steer([[1172,567],[1184,337,226],[1034,324],[1047,558],[954,586],[687,618,239],...fish,...left,[991,652]],
  {v:1,x:1046,y:638,angle:-.75});
assert.equal(e.order,'ew');
assert.equal(e.finished,true);
// 長い写し絵、逆方向にこすった絵、破損した筆跡。探索や掲載そのものは失わない。
for(const wake of [e,leg]){
  const page={v:1,wake,gallery:true,published:true};
  const full=[154,...Array(94).fill(0),384];
  for(const ink of [[154,384],[384,154],full]){
    const issue=G.restore({...page,ink});
    assert.deepEqual(copy(issue.ink),ink);assert.notEqual(issue.ink,ink);
    assert(!G.restore({...page,ink,gallery:false}).ink);
  }
  for(const ink of [null,'154,384',[154],[154,155],[...full,0],[154,384,-1],[600,154,384],[154.1,384]]){
    const issue=G.restore({...page,ink});
    assert(issue.gallery&&issue.published&&!issue.ink);
  }
}
for(const sign of [1,-1]){
  // 紙舟は石柱を貫通しない。
  for(const short of [true,false]){
    const map=A.course(short,sign);
    for(const p of map.posts){
      for(let i=-25;i<=25;i++){
        const d=p.d+i/10;
        assert(Math.hypot(A.river(d,sign)-p.x,p.d-d)>p.r+.55,'紙舟の接触 '+p.d);
      }
    }
  }
  function fly(fn,short=false){
    const s=A.create(short,sign);
    for(let i=0;i<120*70&&!s.done;i++){
      A.step(s,...fn(s));
      assert(Number.isFinite(s.d+s.x+s.y+s.speed));
    }
    assert(s.done);
    const end=copy(s.stamp);A.step(s,0,0);assert.deepEqual(copy(s.stamp),end);
    if(!short)assert.deepEqual(copy(A.check(end)),end);
    return s;
  }
  const high=fly(()=>[0,9]),low=fly(s=>[A.river(s.d+7,sign),1.12]);
  assert(high.hits>0&&!high.stamp.won);
  assert(low.stamp.won&&low.hits===0&&low.gems>=4);
  assert.equal(fly(()=>[-5.5,2],true).west,true);
  assert.equal(fly(()=>[5.5,7],true).west,false);
  const rise=fly(s=>{
    const f=s.map.falls.find(f=>f.d>s.d-7);
    if(f&&f.d-s.d<38&&!s.loaded)return [f.x,f.h];
    return [A.river(s.d+8,sign),1.1];
  });
  const straight=fly(()=>[0,.79]);
  assert(!straight.stamp.won);
  assert(rise.stamp.won&&rise.dives>=2);
  assert(low.stamp.line.length===144&&low.stamp.sections.length===4);
  const cam=env.window.RondoCamera;
  for(const a of [low,high,straight,rise]){
    const tally=JSON.stringify(a.stamp);
    const exchanges=cam.battles(a.stamp);
    let last=false;
    for(const frame of exchanges){
      const n=a.stamp.film.findIndex(f=>f[0]===frame.at);
      assert(n>0);
      assert.notEqual(frame.ahead,last);
      last=frame.ahead;
      const diff=n*5-9-frame.at*20*A.dt;
      assert(Math.abs(diff)>.39&&frame.ahead===(diff>0));
      const pair=[n*50,...a.stamp.line[n],...a.stamp.film[n],157,sign,1];
      assert.deepEqual(copy(cam.check(pair)),copy(pair));
      assert.deepEqual(copy(G.restore({v:1,wake:e,airRecord:a.stamp,photo:pair}).photo),copy(pair));
      assert(!cam.check(pair.slice(0,-1).concat(2)));
      assert(!cam.check(pair.concat(1)));
      assert(!cam.check(pair.map((v,i)=>i===3?0:v)));
    }
    if(a.stamp.won)assert(exchanges.length>0);
    assert.equal(cam.battles({...a.stamp,film:undefined}).length,0);
    assert.equal(JSON.stringify(a.stamp),tally);
    const photo=cam.cover(a.stamp,sign);
    assert.equal(photo[10],sign);
    if(exchanges.length){
      assert.equal(photo[11],1);
      assert.equal(photo[3],exchanges.at(-1).at);
      assert.equal(photo[0]/10>9+photo[3]*20*A.dt,exchanges.at(-1).ahead);
    }else assert.equal(photo.length,11);
    assert.deepEqual(copy(cam.check(photo)),copy(photo));
    assert.deepEqual(copy(G.restore({v:1,wake:e,airRecord:a.stamp,photo}).photo),copy(photo));
    assert(!G.restore({v:1,wake:e,photo}).photo);
    assert(!cam.check([...photo,0]));
    for(const value of [NaN,Infinity,-99999,'',null]){
      for(let j=0;j<photo.length;j++){const p=copy(photo);p[j]=value;assert(!cam.check(p))}
    }
    const bad=copy(a.stamp);
    bad.film[2][0]=bad.film[1][0];
    assert(!A.check(bad).film);
    assert(cam.check(cam.cover(A.check(bad),sign)),'旧い航跡でも見返せる');
    assert(!cam.cover(A.check({time:3330}),sign));
  }
  console.log('course',sign,'centiseconds: high / straight / follow / dive',high.stamp.time,straight.stamp.time,low.stamp.time,rise.stamp.time);
}
assert(!G.restore({v:1,published:true,wake:{v:1,finished:true,wing:true}}).published);
const ok=G.restore({v:1,wake:e,published:true,cover:2,airRecord:{time:3650,won:true}});
assert(ok.published&&!ok.airRecord.won);
assert.equal(ok.wake.order,'ew');
const bad=W.restore({v:1,x:NaN,y:Infinity,trail:[null,'abc',[NaN,0,0],[100,100,120],[5,6,-7]]});
assert.equal(bad.x,W.start.x);assert.equal(bad.trail.length,1);
const legacy=G.maps.map(m=>G.route(m));
assert.equal(G.restore({v:1,paths:legacy.slice(0,3),extra:legacy[3],published:true}).extra,legacy[3]);
console.log('Rondo: both routes, air controls, path collisions, records and legacy saves OK');

const desk={state:{player:{}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/data_broadcast_chatter.js'),'utf8'),desk);
const printed=G.restore({v:1,seen:true,wake:leg,published:true,cover:0});
assert.equal(desk.bcRondoEntry('celestia',{...printed,published:false}),null);
assert.equal(desk.bcRondoEntry('celestia',{...printed,wake:null}),null);
assert.match(desk.bcRondoEntry('celestia',printed).line,/8匹/);
assert.match(desk.bcRondoEntry('celestia',{...printed,cover:1}).line,/橋/);
assert.match(desk.bcRondoEntry('celestia',{...printed,cover:2}).line,/ポロ/);
for(const key of ['sake','sumika','mizu','makura','unme','celestia']){
  const topic=desk.bcChatterPick(key,'entry',{article:printed});
  assert.equal(topic.id,'rondo_entry_'+key);
  desk.bcChatterMark(topic.id);
  assert.notEqual(desk.bcChatterPick(key,'entry',{article:printed}).id,topic.id);
}
console.log('Rondo: all six broadcasters, three covers, no draft or repeat OK');

const H=env.window.RondoHarbor;
assert.equal(H.course(w),null);
assert.equal(H.course({...leg,trail:[[0,0,0],[0,0,0]]}),null);
assert.equal(H.stamp({best:9}),null);
assert.equal(H.stamp({best:0,quick:8}).quick,0);
assert.equal(H.stamp({best:3,song:255}).song,7);
assert.notDeepEqual(H.course(leg).bends,H.course(e).bends);
for(const record of [leg,e]){
  const before=JSON.stringify(record),path=H.course(record);
  for(const fast of [false,true]){
    const play=(strategy,period)=>{
      const r=H.start(path,fast);
      assert.equal(H.record(null,r),null);
      let down=false;
      for(let i=0;i<6000&&!r.done;i++){
        if(i%period===0)down=strategy(r,i);
        H.advance(r,down);
      }
      assert(r.done&&r.rings.length===8);
      const prize=H.record(null,r);
      assert.equal(prize.best,r.points);
      assert.deepEqual(copy(H.stamp(prize)),copy(prize));
      assert.deepEqual(copy(G.restore({v:1,published:true,wake:record,harbor:prize}).harbor),copy(prize));
      assert(!G.restore({v:1,wake:record,harbor:prize}).harbor);
      assert.equal(JSON.stringify(record),before);
      return r.points;
    };
    const slower=play(()=>false,30),faster=play(()=>true,30);
    const paced=[18,28,41,60].map(ticks=>play(r=>r.child>=r.you,ticks));
    assert(paced[0]>=7&&paced[0]>Math.max(slower,faster));
    console.log('霧港',record.order,fast?'急':'普',slower,faster,paced);
  }
}
