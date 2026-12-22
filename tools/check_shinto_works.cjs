// node tools/check_shinto_works.cjs   図面・測量・単独の開通飛行。DOMとセーブは使わない。
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const env={window:{},console};
vm.createContext(env);
for(const id of ['shingan_race','shinto_works','shinto_flight','shinto_haul']){
  const file=path.join(__dirname,'../js/'+id+'.js');
  vm.runInContext(fs.readFileSync(file,'utf8'),env,{filename:id});
}
const {ShintoWorks:W,ShintoFlight:F}=env.window;
{
  const blank=F.photoBook();
  assert(!blank.shots.length&&!blank.cover);
  const photo={id:'glaze',zone:3,t:1.527,flat:true};
  const book=F.photoBook({cover:'fake',shots:[{...photo,id:'poro'},{...photo,t:NaN},{...photo,zone:4},
    {...photo,t:5.1},{...photo,photo:'discard',star:true},{...photo,zone:1},null]});
  assert.deepEqual(JSON.parse(JSON.stringify(book)),{cover:'glaze',shots:[photo]});
  const shots=Array.from(F.partners,(id,j)=>({...photo,id,t:4.3,zone:j%4}));
  assert.deepEqual(JSON.parse(JSON.stringify(F.photoBook({cover:'yomi',shots}))),{cover:'yomi',shots});
}
const base=vm.runInContext('Object.fromEntries(SHINGAN_ROSTER.map(d=>[d.id,d.ab0.slice()]))',env);
const before=env.shinganRun(base);
let seed=516;
function random(n){seed=(1664525*seed+1013904223)>>>0;return Math.floor(n*seed/4294967296)}
const first=[[8,8,14,12,14],[12,18,10,-6,-14],[-11,-19,-2,17,10]].map((pins,i)=>({pins,brace:i===1?4:0}));
{
  // 控えは区間ごと。下書きや開通案に混ぜず、二つ目の道具を未入手ならその紙を戻さない。
  const work={copies:[first[0],{...first[1],extra:1},{...first[2],pins:[2,3]}]};
  const kept=W.read({works:work});
  assert(W.same(first[0],kept.copies[0]));
  assert.equal(kept.copies[1],null);
  assert.equal(kept.copies[2],null);
  assert.equal(W.count(kept),0);
  assert(W.same(kept.drafts[0],W.fresh()));
  assert.equal(W.approved({works:kept}),null);
  kept.copies[0].pins[0]=9;
  assert.equal(first[0].pins[0],8);
  assert(W.same(W.read({works:{...work,supply:[0,1,0]}}).copies[1],work.copies[1]));
}
const input=shintoRoad=>({id:'race_lapan_shinto_grand',shintoProgram:'final',shintoRoad});
assert(!W.course({id:'race_lapan_shinto_grand',shintoRoad:first}));
assert(!W.course({...input(first),id:'race_other'}));
assert(!W.course(input([W.fresh(),first[1],first[2]])));
assert(!W.course(input([null,[],{}])));
const audience=W.course({...input(first),shintoReaders:[
  {i:2,id:'souten',post:2},{i:2,id:'souten',post:2},{i:1,id:'goka',post:1},
  {i:0,id:'unknown',post:0},null,{i:0,id:'poro',post:2}
]});
assert.deepEqual(Array.from(audience.survey.readers),['poro','souten']);
assert.equal(W.count(W.read({works:{built:first,drafts:[],selected:-1}})),3);
assert.equal(W.read({works:{best:410}}).best,15);
assert.equal(W.read({works:{best:-8}}).best,0);
for(const pins of [null,{},[],new Array(5),[0,0,0,NaN,0],[0,0,0,0,37],[0,0,0,.2,0]]){
  assert.equal(W.valid({pins,brace:1}),false);
}
assert(!W.valid({pins:first[0].pins,brace:-1}));
const valid=[],all=[];
for(let i=0;i<3;i++){
  const row=first[i],plan=W.survey(i,row);
  assert(plan.ok&&plan.stands.every(m=>m.ok));
  assert(!W.survey(i,W.fresh()).ok);
  const choices=[row],sets=new Set();
  for(let k=0;k<1800;k++){
    const alternative={pins:row.pins.map(x=>x+random(17)-8),brace:random(6)};
    const p=W.survey(i,alternative);if(!p.ok)continue;
    choices.push(alternative);sets.add(p.stands.map(m=>+m.ok).join(''));
  }
  valid.push(choices);all.push(sets);
  assert(choices.length>50);
  for(let j=0;j<plan.stands.length;j++){
    assert([...sets].some(s=>s[j]==='1'));
    assert([...sets].some(s=>s[j]==='0'));
  }
}
for(let i=0;i<3;i++){
  const works={built:first.map((r,j)=>i===j?r:null)},solo=W.inspection(works,i);
  assert(!W.approved({works})&&!W.course(input(works.built)));
  assert(!W.inspection(works,(i+1)%3));
  const before=JSON.stringify(works);
  const here=F.create(solo),full=F.create(W.course(input(first)));
  assert.deepEqual(here.goals,full.goals.filter(g=>g.i===i));
  for(let n=0;n<500&&!here.landed;n++){
    here.target=here.goals[here.next]?.x||0;
    F.step(here,.08);
  }
  assert(here.landed&&!here.done&&here.score===5&&here.friends.length===(i===2?3:2));
  assert.equal(JSON.stringify(works),before);
  assert(here.d/solo.survey.length<solo.survey.sectionsAt[i].b);
}
function fly(course,frame,skip=0){
  const s=F.create(course),reel=F.film();reel.expose(s);let notes=0;
  assert.equal(s.goals.length,19);
  assert.equal(new Set(s.goals.map(g=>g.who).filter(Boolean)).size,7);
  for(const g of s.goals)if(g.who){
    const m=course.survey.plans[g.i].stands.find(v=>v.id===g.who);
    assert.equal(g.reach,m.ok?g.r:1.8);
  }
  while(!s.done){
    const g=s.goals[s.next];
    if(g)s.target=s.next<skip?(g.x>0?-13:13):g.x;
    F.step(s,frame,()=>notes++);reel.expose(s);
    assert(Math.abs(s.x)<=16&&Number.isFinite(s.bank)&&s.t<70);
  }
  assert.equal(notes,19);
  const wire=JSON.stringify(s);
  for(const t of [s.t+1,-1,...s.goals.flatMap(g=>[g.when-.12,g.when+.12])]){
    const shot=reel.frame(s,t,.91);
    const prior=s.goals.filter(g=>g.when<=t);
    assert.equal(shot.next,prior.length);
    assert.deepEqual(shot.friends,prior.filter(g=>g.called).map(g=>g.called));
    assert(shot.d<=s.end+1e-7&&Number.isFinite(shot.phase));
    assert.equal(shot.angle,.91);
  }
  for(let k=0;k<s.goals.length;k++){
    const one=reel.cut(s,k);
    assert.equal(one.next,k);
    assert(one.d<one.goals[k].d);
    assert.deepEqual(one.friends,s.goals.slice(0,k).filter(g=>g.called).map(g=>g.called));
    one.target=one.goals[k].x;
    let rung=0;
    while(!one.landed&&one.t<s.t+6)F.step(one,frame,()=>rung++);
    assert.equal(rung,1);
    assert(one.landed&&!one.done&&!one.pace);
    assert.equal(one.goals[k].hit,true);
  }
  assert.equal(JSON.stringify(s),wire);
  assert.equal(F.groupShot(s).length,s.friends.length);
  for(const a of F.groupShot(s))assert.equal(a.ground,a.y===0);
  assert.equal(s.score,Math.min(15,19-skip));assert.equal(s.rescued,Math.min(skip,4));
  assert.equal(s.best,19-skip);
  if(skip<=4){
    assert.equal(s.bits,32767);
    assert.deepEqual(W.recordTime(s.pace),s.pace);
    assert.equal(W.recordTime(s.pace.slice(1)),null);
    const slower=s.pace.map(v=>v+1);
    assert.deepEqual(W.faster(s.pace,slower),s.pace);
    const road=course.survey.plans.map(p=>p.values);
    const p={shingan:{festival:{story:{works:{built:road,best:15,pace:slower}}}},kikoOpening:{best:15,pace:s.pace,road}};
    assert.deepEqual(W.memories(p).pace,s.pace);
    p.kikoOpening.road=[];
    assert.deepEqual(W.memories(p).pace,slower);
  }else assert.equal(s.pace,undefined);
  const crowd=F.company(s);
  assert.equal(new Set(s.friends).size,s.friends.length);
  assert.equal(crowd.length,s.friends.length);
  if(!skip)assert.equal(crowd.length,7);
  for(const d of crowd){
    assert.equal(d.ground,d.id==='fugaku');
    assert.equal(d.y===0,d.ground);
    assert(Number.isFinite(d.d)&&Math.abs(d.x)<=18);
  }
}
let max=0;
for(let n=0;n<120;n++){
  const plans=valid.map(set=>set[n===0?0:random(set.length)]);
  const c=W.course(input(plans));
  const {metres,length}=c.survey;
  assert.equal(length,metres*.52);
  let a=c.point(0),sum=0;
  for(let i=1;i<=metres;i++){
    const b=c.point(.52*i);
    assert(b.x>a.x);sum+=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    a=b;
  }
  max=Math.max(max,Math.abs(sum-length));assert(max<1e-6);
  for(let i=0;i<3;i++)for(let k=0;k<5;k++){
    const t=W.site(k),pt=c.point(c.survey.uAt(i,t)*length),v=c.survey.plans[i].curve(t);
    assert(Math.abs(pt.z-v/100*c.survey.sectionsAt[i].span*c.survey.lateral)<1e-6);
  }
  // 曲線が違っても、離陸前の見かけと手もとの金の範囲が左右逆にならない。
  for(const x of [-16,0,16]){
    const s=F.create(c),g=s.goals[0],eye=c.point(s.d-20,x*.81),look=c.point(s.d+17,x*.75);
    s.x=x;F.firstView(s,eye,look,20);
    const bearing=at=>Math.atan2(at.z-eye.z,at.x-eye.x);
    const player=bearing(c.point(s.d,x));
    assert(Math.abs(bearing(c.point(g.d,x))-player)<1e-6);
    assert.equal(Math.sign(bearing(c.point(g.d,g.x))-player),Math.sign(g.x-x));
  }
  // 全員が追い抜く前と後を持ち、どの設計でも七つ星を撮れること。
  for(const id of F.partners)for(let zone=0;zone<4;zone++){
    let before=false,after=false,star=false;
    for(let k=0;k<=50;k++){
      const shot=F.tandem(c,id,zone,k/10);
      const [mate]=F.company(shot);
      assert.equal(mate.id,id);
      assert.equal(mate.ground,id==='fugaku');
      assert.equal(c.survey.section(shot.d/length),zone===3?-1:zone);
      assert.equal(c.survey.section(mate.d/length),zone===3?-1:zone);
      assert(shot.d>0&&shot.d<length&&mate.d>0&&mate.d<length);
      before||=mate.gap<0;after||=mate.gap>0;star||=Math.abs(mate.gap)<.52;
    }
    assert(before&&after&&star,id+' / '+zone);
  }
  fly(c,[1/60,1/30,.079][n%3],n%6);
}
assert.deepEqual(env.shinganRun(base),before);
console.log('OK　図面候補',valid.map(a=>a.length),'見せ場の組合せ',all.map(set=>set.size),'全120コースの測量、鈴の回収、公式時計不変。弧長最大誤差',max);

const H=env.window.ShintoHaul;
for(let i=0;i<3;i++){
  const row={...W.fresh(),brace:1,extra:4};
  const s=W.survey(i,row);
  assert(s.drift[0]===0&&s.drift[3]===0);
  assert(!W.valid({...row,extra:1}));
  assert(!W.valid({...row,brace:0}));
  assert.equal(W.read({works:{drafts:[row,row,row],supply:[0,0,0]}}).supply[i],1);
  for(const [lens,seat] of W.survey(i,first[i]).stands.entries()){
    const j=seat.post,bars=W.gauge(i,first[i],j,lens);
    assert(bars.some(b=>b.glow&&b.from<=first[i].pins[j]&&first[i].pins[j]<=b.to));
    for(const b of bars){
      const alt=W.copy(first[i]);alt.pins[j]=b.to;
      const trial=W.survey(i,alt);
      assert(trial.marks.every(m=>Math.abs(m.t-W.site(j))>.123||!m.issue));
      assert.equal(b.glow,trial.stands[lens].ok);
    }
  }
  for(const delivered of [0,1,2,3,-1,99,NaN]){
    const run=H.create(i,.25,true,delivered);
    assert.equal(run.round,[1,2].includes(delivered)?delivered:0);
    assert.equal(run.perfect,0);
    assert.equal(run.mode,'hold');
  }
  for(let k=0;k<24;k++){
    const run=H.create(i,k*.3,k%2===0);
    assert(!H.release(run));
    H.steer(run,i===2?11:89,31);
    H.step(run,.5);assert(H.release(run));H.step(run,2.5);
    assert.equal(run.mode,'hold');assert.equal(run.miss,1);assert.equal(run.aimed,true);
    for(let round=0;round<3;round++){
      assert.equal(run.round,round);
      H.steer(run,[35,41,58][i],42);
      const clone=JSON.parse(JSON.stringify(run));
      for(let j=0;j<15;j++)H.step(clone,1/20);
      for(let j=0;j<45;j++)H.step(run,1/60);
      assert(Math.abs(run.bag.x-clone.bag.x)<1e-6);
      for(let j=0;j<900&&!H.forecast(run).hit;j++)H.step(run,1/60);
      const lead=H.forecast(run);
      assert(lead.hit);assert(H.release(run));assert(!H.release(run));
      H.step(run,2);assert.equal(run.mode,'won');
      assert(Math.abs(run.gap-(lead.x-lead.target.x))<1e-8);
      assert.equal(H.next(run),round<2);
    }
  }
}
console.log('OK　三工区の二重補強、荷物216個の予測と着地点、落下失敗からの復帰');
