'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const world=vm.createContext({TL_GRID:360,RACES:[{id:'race_lapan_shinto_grand'}],dragonColor:()=>''});
world.window=world;
for(const f of ['shingan_race','shingan_pairs','shingan_press','shingan_journal','shingan_album']){
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+f+'.js'),'utf8'),world,{filename:f});
}
world.DRAGONS=vm.runInContext('SHINGAN_ROSTER',world);
const A=world.ShinganAlbum,J=world.ShinganJournal,M=world.ShinganPairs;
const initial=JSON.stringify(world.DRAGONS),album={},ones=[];
let total=0,stars=0,min=30,max=0;
for(const site of ['flag','pier','stall'])for(const club of [false,true]){
  for(const {id} of world.DRAGONS){
    let count=0;
    const base=J.rehearse(site,id,[],club);
    for(let x=0;x<30;x++){
      const lessons=x<25?[Math.floor(x/5),x%5]:[x-25];
      const trial={site,club,lessons};
      const {result,plan}=A.read(id,trial);
      total++;
      const time=run=>run.rows.find(d=>d.id===id).time;
      assert.equal(result.gain,Math.round(100*(time(base.run)-time(plan.run))));
      assert.deepEqual(result.places,M.raceNotes(world.shinganRun(plan.training),id).places);
      if(result.won){count++;stars++;album[id]=trial;}
      if(lessons.length===1&&plan.run.clear){
        ones.push([site,id,lessons[0]]);
        assert.deepEqual(plan.run,J.finalPlan({site,focus:{id},lessons}).run);
        assert.equal(M.winningTicket(plan.run),null);
      }
    }
    assert(count>0&&count<30,'どの町のどの組でも、狙って初めて撮れる '+id+' '+site);
    min=Math.min(min,count);max=Math.max(max,count);
  }
}
assert.equal(total,1440);
assert.deepEqual(ones,[['pier','goka',1],['pier','goka',4],['pier','raiou',3]]);
assert.equal(Object.keys(A.collected({kikoFlights:album})).length,8);
assert.equal(Object.keys(A.collected({})).length,0);
for(const id of ['goka','constructor','__proto__',null])for(const lessons of [[],new Array(2),[NaN],[0,5],['1'],[1,1,1],[-1],{},null]){
  assert.equal(A.read(id,{site:'pier',club:false,lessons}),null);
}
assert.equal(A.read('poro',{site:'stall',club:'false',lessons:[0,1]}),null);
assert.equal(A.read('poro',{site:'valueOf',club:false,lessons:[0,1]}),null);
assert.equal(JSON.stringify(world.DRAGONS),initial);
console.log('絵はがき',total,'通り、達成',stars,'件、各竜',min+'〜'+max+'/30、夜の一回で届く案',ones);
