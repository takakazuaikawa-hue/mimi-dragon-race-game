'use strict';
// 取材便でのみ寄れる撮影場所。寄らない時も手数、視界、警戒、竜の動きは同じ。
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const c=vm.createContext({console,assert,document:{addEventListener(){}},state:{player:{}}});
c.window=c;
for(const f of ['data_dragons','data_dragons_ext','scout_stalk'])
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+f+'.js'),'utf8'),c,{filename:f});
vm.runInContext(`
_stalkRender=()=>{};
const actions=[[0,-1],[-1,0],[1,0],[0,0],[0,1]];
const limit=STALK_TURNS-3*STALK_TALK_COST;
function solve(start){
  const queue=[start],seen=new Set(),routes={};
  for(let i=0;i<queue.length;i++){
    const s=queue[i],k=[s.turn,s.mimi.c,s.mimi.r,s.drg.c,s.drg.r,s.drg.dir,s.moveStreak,s.sleeping,s.sweeping,s.glimpse].join();
    if(seen.has(k))continue;
    seen.add(k);
    for(const [x,y] of actions){
      const t=stalkStep(s,x,y);
      if(!t||t.alarm||t.loss)continue;
      if(t.reached){
        const key=t.glimpse?'withPhoto':'direct';
        if(!routes[key])routes[key]=t.turn;
        if(routes.withPhoto&&routes.direct)return routes;
      }else if(t.turn<limit)queue.push(t);
    }
  }return routes;
}
const results=[];
assert.deepEqual(Object.keys(STALK_FIELD).sort(),Object.keys(STALK_LOOKOUT).sort());
for(const id of Object.keys(STALK_FIELD)){
  const d=DRAGONS.find(x=>x.id===id);
  for(let index=0;index<STALK_MAPS.length;index++)for(const dir of [1,3]){
    const random=Math.random;
    function begin(report){
      state.player._stalkLastMap=null;
      const sequence=[(index+.1)/3,dir===1?.2:.8];
      Math.random=()=>sequence.shift();
      try{_stalkStart('grass',d,0,report);}finally{Math.random=random;}
      return _stalk;
    }
    const ordinary=begin(false),s=begin(true);
    assert.equal(ordinary.lookout,null);
    const [x,y]=s.lookout;
    assert.equal(s.map,STALK_MAPS[index]);
    assert.equal(s.drg.dir,dir);
    assert.equal(_stalkCell(x,y,s),'B');
    assert.equal(_stalkSight(s,x,y)==='vis',false);
    for(const [dx,dy] of actions){
      const t=stalkStep(s,dx,dy),u=stalkStep(ordinary,dx,dy);
      if(t){
        assert.deepEqual(t.film,[index,dir]);assert.equal(t.outing,false);
        assert(!ordinary.film&&!ordinary.outing);
        delete t.film;delete t.outing;
        t.lookout=null;t.report=false;delete t.glimpse;
      }
      assert.deepEqual(t,u);
    }
    const lengths=solve(s);
    assert(lengths.withPhoto&&lengths.withPhoto<=limit,[id,index,dir,'寄り道']);
    assert(lengths.direct&&lengths.direct<=limit,[id,index,dir,'直接']);
    results.push(lengths);
  }
}
assert.equal(results.length,42);
const bounds=key=>[Math.min(...results.map(a=>a[key])),Math.max(...results.map(a=>a[key]))];
console.log('全',results.length,'配置、警戒ゼロ、話題三回分を残す。直接',bounds('direct'),'撮影あり',bounds('withPhoto'));
`,c);
