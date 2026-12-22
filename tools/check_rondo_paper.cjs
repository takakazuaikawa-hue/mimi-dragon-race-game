'use strict';
// node tools/check_rondo_paper.cjs [地形数]
// 紙舟の線は最初から不変。歩いたことにはせず、予告と実際の所要手数を両方計る。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx={window:{}};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/rondo_ruins.js'),'utf8'),ctx);
const G=ctx.window.RondoRuins;
const trials=Number(process.argv[2]||96),clean=v=>JSON.parse(JSON.stringify(v));
const original=G.stats({attempts:3,clears:1,notes:1,deepest:5,fastest:80,rides:2});
const modes=['危険時だけ飛ぶ','風と飛行を積極的に使う','さらに舟の側の門へ'];
function play(seed,match,style){
  const r=G.create(seed,0,null,match);
  for(let floor=1;floor<=5;floor++){
    const s=r.room,{route,marks,goal}=s.boat;
    const gate=style===2?route.at(-1):s.doors[seed>>floor&1]??s.doors[0];
    assert.equal(route[0],G.start);
    assert(s.doors.includes(route.at(-1)));
    assert(s.gem.every(i=>route.includes(i)));
    assert.equal(G.boatAt(s,goal).i,route.at(-1));
    assert.equal(G.boatAt(s,goal+1).left,-1);
    assert(!G.fold(s).length);
    for(let n=1;n<route.length;n++)assert.equal(G.range(route[n-1],route[n]),1);
    for(let n=1;n<marks.length;n++)assert([1,2].includes(marks[n]-marks[n-1]));
    let races=0;
    for(let j=0;j<130&&r.phase==='play';j++){
      let to=gate,fly=false;
      if(s.bridges.length&&!s.pressed){
        if(G.flight(r,s.lever)){to=s.lever;fly=true}
        else to=s.bridges.find(i=>G.range(s.lever,i)===2)+G.W;
      }else if(!G.unlocked(s))to=s.gem.find(i=>s.markers[i]==='sun');
      if(!fly){
        const path=G.path(s,s.player,to),red=G.danger(s);
        assert(path.length>0);
        const tail=G.tailwind(s);
        const ride=style?path.slice().reverse().find(i=>tail.has(i)&&s.floor[i]!=='!'):null;
        to=path[0];
        if(ride!=null){to=ride;fly=true}
        else if(red.has(to)||s.floor[to]==='!'||style&&r.wind>=2&&s.turn){
          const hop=path.slice(0,4).reverse().find(i=>G.flight(r,i)&&s.floor[i]!=='!');
          if(hop!==undefined){to=hop;fly=true}
          else if(s.floor[to]!=='!'&&!red.has(s.player))to=s.player;
        }
      }
      const catchWind=fly&&G.fold(s).includes(to);
      if(s.sailed)assert.equal(G.fold(s).length,0);
      const pre=r.wind,len=r.sectors.length;
      if(seed<16){
        const old=JSON.stringify(r);
        const check=G.survey(r,[to],0,fly?[0]:[]);
        assert.equal(JSON.stringify(r),old,'下見で使用・ゴール・航路の変化なし');
        assert.equal(check.steps[0].events.includes('fold'),catchWind);
      }
      assert(G.move(r,to,fly));
      assert.equal(r.event.includes('fold'),catchWind);
      if(catchWind){assert(r.wind>=pre);races++}
      assert.equal(r.sectors.length,len+Number(['choose','clear'].includes(r.phase)));
    }
    assert(races<=1);
    if(r.phase==='lost')break;
    assert.equal(r.sectors.length,floor);
    assert.equal(r.sectors.at(-1).mimi,s.turn);
    assert.equal(r.sectors.at(-1).boat,goal);
    assert.equal(G.ahead(r),r.sectors.reduce((n,k)=>n+k.boat,0)-r.steps);
    if(r.phase==='clear')break;
    assert.deepEqual(clean(G.returnHome(original,r)),clean(original));
    assert(G.take(r,r.choices[(seed+floor)%3]));
  }
  const {paper,gale,...other}=G.returnHome(original,r);
  assert.deepEqual(clean(other),clean(original));
  if(r.phase==='clear'){
    const score=match===2?gale:paper;
    assert.deepEqual(clean(score),clean(r.sectors));
    assert(!G.stats({paper:score.slice(0,4)}).paper);
    assert(!G.stats({paper:score.map(a=>({...a,mimi:-1}))}).paper);
    assert(!G.stats({gale:score.slice().reverse()}).gale);
    assert(!G.stats({paper:score.map(a=>({...a,kind:'__proto__'}))}).paper);
    const again=G.returnHome({paper:score,gale:score},{...r,sectors:r.sectors.map(s=>({...s,mimi:s.mimi+1}))});
    assert.deepEqual(clean(again.paper),clean(score));assert.deepEqual(clean(again.gale),clean(score));
  }else assert(!paper&&!gale);
  return r;
}
for(const k of [1,2]){
  for(let style=0;style<=2;style++){
    let wins=0,finished=0,margin=0,fold=0;
    for(let seed=0;seed<trials;seed++){
      const r=play(seed,k,style);
      if(r.phase==='clear'){finished++;wins+=Number(G.ahead(r)>0);margin+=G.ahead(r);fold+=r.sectors.filter(q=>q.fold).length}
    }
    console.log(k===1?'潮風':'大しけ',modes[style],{trials,finished,wins,margin,fold});
  }
}
