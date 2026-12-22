'use strict';
// node tools/check_stable_parade.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/stable_parade.js'),'utf8'),sandbox);
const P=sandbox.window.StableParade;
let shots=0;
function arrange(order,rest){
  if(rest.length){
    for(const i of rest)arrange([...order,i],rest.filter(x=>x!==i));
    return;
  }
  const s=P.create();
  s.heads=order;s.finished=true;
  P.formation(s,1);
  for(const time of [0,32,67,106,255,6741]){
    s.i=time;
    const shot={v:1,heads:s.heads,poses:P.pose(s)};
    assert(P.read(shot),'顔が写らない '+order+' '+time);
    assert(shot.poses[6][1]>=500,'フガクが宙に浮く');
    shots++;
  }
}
arrange([0],[1,2,3,4,5,6,7]);
let valid;
for(const familiar of [[],P.ids]){
  for(const route of [[6,4,2,5,3,1,7],[5,1,3,7,6,2,4],[1,7,6,5,3,2,4]]){
    const s=P.create(familiar);
    for(const id of route)assert(P.aim(s,s.actors[id].x,s.actors[id].y,true));
    const joined=[];
    for(let i=0;i<650;i++){
      const a=P.advance(s);
      if(a)joined.push(a.id);
      assert(s.actors[6].y>=479);
    }
    assert.equal(s.moves.length,0);
    assert.deepEqual(joined,[...s.heads.slice(1)].map(i=>P.ids[i]));
    assert.equal(s.heads.length,8);
    assert(!P.place(s,0,300,600));
    s.finished=true;
    for(let i=0;i<90;i++)P.formation(s,.12);
    valid={v:1,heads:s.heads,poses:P.pose(s)};
    const copy=P.read(valid);
    assert(copy);
    assert.notEqual(copy.poses[2],valid.poses[2]);
    assert(P.place(s,6,0,0));assert.equal(s.actors[6].y,500);
    assert(!P.place(s,7,0,NaN));
    assert(P.place(s,1,400,645));
    assert(P.place(s,2,400,645));
    assert(!P.read({...valid,poses:P.pose(s)}));
  }
}
const q=P.create();
for(let i=0;i<1000;i++)P.aim(q,i%2?0:800,i%2?800:0,true);
assert(q.moves.length<=192);
for(let i=0;i<360;i++)P.advance(q);
assert(q.path.length<200);
for(const bad of [null,{},[],{...valid,heads:[0,0,0,0,0,0,0,0]},{...valid,poses:[]},{...valid,v:2}])assert.equal(P.read(bad),null);
for(const [field,x] of [[0,NaN],[1,-1],[2,0],[3,60],[4,640],[5,1.5]]){
  const shot=P.read(valid);
  shot.poses[4][field]=x;
  assert.equal(P.read(shot),null);
}
console.log('OK 竜舎の庭　5040通り・'+shots+'枚の集合写真、行進・誘導・地上走行・保存値');

{
  const scene=P.create();
  scene.heads=[0,6,4,2,5,3,1,7];
  P.formation(scene,1);
  const original=P.pose(scene);
  const edit=original.map(row=>row.slice()),heads=scene.heads.slice();
  const live=JSON.stringify(scene);
  assert(P.adjust(edit,5,edit[3][0],edit[3][1]+4));
  assert(!P.read({v:1,heads,poses:edit}));
  assert(P.adjust(edit,5,original[5][0],original[5][1]));
  const frame=P.read({v:1,heads,poses:edit});
  assert(frame);
  assert.deepEqual(frame.poses,original);
  assert(P.adjust(edit,5,0,0,true));
  assert.equal(edit[5][2],-frame.poses[5][2]);
  assert.deepEqual(frame.poses,original);
  assert(P.adjust(edit,6,900,10));
  assert.equal(edit[6][1],500);
  assert(!P.adjust(edit,2,NaN,0));
  assert(!P.adjust(edit,8,10,10));
  assert.equal(JSON.stringify(scene),live);
}
