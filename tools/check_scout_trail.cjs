'use strict';
// 探したい一頭と仲間の相性。ヒント表示用のコピーを何度読んでも、本番の一歩には影響しない。
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const c=vm.createContext({console,assert,document:{addEventListener(){}},state:{player:{}}});
c.window=c;
for(const f of ['data_dragons','data_dragons_ext','scout_stalk','scout_trail'])
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+f+'.js'),'utf8'),c,{filename:f});
vm.runInContext(`
_stalkRender=()=>{};
let invited=new Set();
function shinganScouted(id){return invited.has(id)}
const moves=[[0,-1],[-1,0],[1,0],[0,0],[0,1]];
let relays=0;
const results=[],paths={},available={},all=ScoutTrail.ids;
const key=s=>[s.turn,s.mimi.c,s.mimi.r,s.drg.c,s.drg.r,s.drg.dir,s.moveStreak,s.sleeping,s.sweeping,+!!s.glimpse,!!s.aided].join(',');
function solve(start,pals,relay=false){
  const q=[start],seen=new Set();
  const limit=STALK_TURNS-3*STALK_TALK_COST;
  for(let k=0;k<q.length;k++){
    const s=q[k];
    if(s.reached&&s.glimpse)return s;
    if(s.reached||s.turn>=limit)continue;
    const stamp=key(s)+(relay&&s.aided?':'+(s.firstGuide?'used':s.aided+Number(!!s.relayReady)):'');
    if(seen.has(stamp))continue;
    seen.add(stamp);
    if(!s.aided||relay&&s.relayReady&&!s.firstGuide)for(const id of pals)for(const t of ScoutTrail.options(s,id))
      if(!t.alarm)q.push(t);
    for(const [dx,dy] of moves){
      const t=stalkStep(s,dx,dy);
      if(t&&!t.loss&&!t.alarm)q.push(t);
    }
  }
}
for(const id of Object.keys(STALK_FIELD)){
  const d=DRAGONS.find(x=>x.id===id);
  for(let i=0;i<STALK_MAPS.length;i++)for(const dir of [1,3]){
    const start=STALK_FIELD[id].start,map=STALK_MAPS[i];
    state.player._stalkLastMap=null;
    const original=Math.random,rolls=[(i+.25)/3,dir===1?.25:.75];
    Math.random=()=>rolls.shift();
    try{_stalkStart('grass',d,0,true)}finally{Math.random=original}
    const s=_stalk,pals=all.filter(x=>x!==id);
    const pristine=JSON.stringify(s);
    invited.clear();
    assert(!ScoutTrail.options(s,'poro').length);
    invited=new Set(all);
    assert(!ScoutTrail.options(s,id).length);
    assert(!ScoutTrail.options({...s,report:false},'poro').length);
    for(const pal of pals){
      const witness=pal==='glaze'?{...s,alarm:1}:pal==='yomi'?{...s,mimi:{c:s.lookout[0],r:s.lookout[1]}}:s;
      const choices=ScoutTrail.options(witness,pal);
      for(const t of choices){
        assert(!t.cause&&!t.loss);
        assert.equal(t.turn,witness.turn+1);
        assert.equal(t.alarm,witness.alarm-Number(pal==='glaze'));
        assert.equal(t.aided,pal);
        assert.deepEqual(stalkStep(witness,t.mimi.c-witness.mimi.c,t.mimi.r-witness.mimi.r,pal),t);
        assert.equal(ScoutTrail.options(t,pal).length,0);
        if(!t.relayReady)assert.equal(ScoutTrail.options(t,'poro').length,0);
        else for(const id2 of pals)for(const u of ScoutTrail.options(t,id2)){
          assert(!u.reached);assert.notEqual(id2,pal);assert.equal(u.firstGuide,pal);assert.equal(u.aided,id2);
          assert(!pals.some(id3=>ScoutTrail.options(u,id3).length));
          relays++;
        }
      }
      if(choices.length)available[pal]=(available[pal]||0)+1;
    }
    const solo=solve(s,[]),pair=solve(s,['poro']),best=solve(s,pals);
    assert(solo&&best&&pair);
    assert(solo.turn>=pair.turn&&pair.turn>=best.turn);
    assert.equal(pristine,JSON.stringify(s));
    paths[best.aided]=(paths[best.aided]||0)+1;
    const duo=solve(s,pals,true);
    assert(duo.turn<=best.turn);
    results.push([solo.turn,pair.turn,best.turn,duo.turn]);
  }
}
assert.equal(results.length,42);assert(relays>0);console.log('撮影交代',relays);
for(const id of all)assert(available[id]>0,id);
console.log('撮影交代でさらに短縮',results.filter(r=>r[3]<r[2]).length);
console.log('撮影と到達に必要な手数の合計　単独／ポロ／全員から選択／交代あり', [0,1,2,3].map(i=>results.reduce((n,r)=>n+r[i],0)));
console.log('ポロからさらに短縮',results.filter(r=>r[2]<r[1]).length,'/42','最短例',paths,'先導できる配置',available);
`,c);
