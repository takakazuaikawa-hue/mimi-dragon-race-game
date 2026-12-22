'use strict';
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const ctx=vm.createContext({console,Math,Number,Array,Object});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(require.resolve('../js/island_airmail.js'),'utf8'),ctx);
const A=ctx.IslandMail;
const results={};
for(const [id,site] of Object.entries(A.sites)){
  const hit=A.play(id,[...site.goal,0]);
  let attempts=0,win=0,pairs=0,best=Infinity,push=0,witness=null;
  for(let x=300;x<1000;x+=40)for(let y=10;y<670;y+=30){
    for(let k of [0,-65,65,-135,135,-185,185]){
      const code=[x,y,k];
      const s=A.play(id,code);
      if(!k)attempts++;
      if(!s?.win)continue;
      if(!k)win++;
      if(s.pair){
        if(k)push++;else pairs++;
        const cost=Math.abs(site.goal[0]-x)+Math.abs(site.goal[1]-y)+(k?200:0);
        if(cost<best){best=cost;witness=code}
      }
    }
  }
  const row={tap:hit.win?'+':'-',direct:win+'/'+attempts,pairs,push,witness};
  console.log(id,row.tap,row.direct,pairs,push,JSON.stringify(witness));
  results[id]=row;
  if(!witness)continue;
  const p={islandMail:{[id]:witness}};
  assert(A.read(p,id)?.pair);
  const memo=JSON.stringify(p);
  const card=A.postcard(id,witness);
  assert.deepEqual(card.flight,A.play(id,witness));
  assert.equal(card.flight.pair,true);
  assert.deepEqual(card.path[0],site.from);
  assert.deepEqual([...card.path.at(-1)],[card.flight.x,card.flight.y]);
  assert(card.shot&&card.shot.i<=card.flight.i&&Number.isFinite(card.shot.score));
  assert.deepEqual(card,A.postcard(id,witness));
  assert.equal(memo,JSON.stringify(p));
  assert.equal(A.postcard(id,[...witness,1]),null);
  assert.equal(A.collection(p).length,1);
  assert.equal(A.play(id,[witness[0],witness[1],99999]),null);
  for(const bad of [null,[],{},[0,0,0],[500,0,0],[510,245,NaN],[480,350,-.2],[497,337,630],[600,350,1,0]]){
    assert.equal(A.read({islandMail:{[id]:bad}},id),null);
  }
}
assert.equal(A.collection({}).length,0);
assert.equal(A.play('__proto__',[520,310,0]),null);
assert.equal(Object.keys(results).length,8);
for(const [id,row] of Object.entries(results))assert(row.witness,'並走 '+id);
