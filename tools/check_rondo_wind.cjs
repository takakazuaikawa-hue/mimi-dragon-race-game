'use strict';
// node tools/check_rondo_wind.cjs
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const env={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/rondo_wind.js'),'utf8'),env);
const G=env.window.RondoWind;
function stroke(s,x,y){
  const before=JSON.stringify(s);
  const aim=G.forecast(s,x,y);
  assert.equal(before,JSON.stringify(s));
  assert(aim&&G.launch(s,x,y));
  assert.equal(G.launch(s,x,y),false);
  let steps=0;
  while(s.sail&&!s.done){
    G.step(s);assert(++steps<310);
    assert(s.x>=143&&s.x<=797&&s.y>=282&&s.y<=1438);
  }
  assert.deepEqual(aim.boat,s.trail);assert.equal(aim.gate,s.gate);
  assert.equal(aim.bonus,s.bonus);assert.equal(aim.done,s.done);
}
for(const seed of [0,1]){
  const d=seed?1:-1,s=G.start(seed);
  assert.equal(G.launch(s,0,1),false);
  stroke(s,-92*d,-287);
  assert(s.gate&&s.events.includes('hit'));
  stroke(s,-50*d,-403);stroke(s,0,-180);
  assert(s.done&&s.strokes===3);
  const stalled=G.start(seed);
  for(let i=0;i<4;i++)stroke(stalled,0,30);
  assert(!stalled.done&&!G.launch(stalled,0,-390));
}
for(let i=1;i<=150;i++){
  const s=G.start(i);
  for(let j=0;j<4&&!s.done;j++){
    const a=i*.091+j*1.337,r=55+(i*81+j*31)%396;
    stroke(s,Math.sin(a)*r,Math.cos(a)*r);
  }
}
console.log('Rondo basin: deflection, forecast, two mirrored routes and 150 traversals OK');
