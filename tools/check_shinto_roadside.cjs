'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const env={TL_GRID:128,dragonColor:()=>'',commentaryName:id=>id,RACES:[{id:'race_lapan_shinto_grand'}]};
env.window=env;
vm.createContext(env);
for(const id of ['shingan_race','shinto_works','shingan_cinema'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+id+'.js','utf8'),env);
const {ShintoWorks:W,ShinganCinema:C}=env;
env.DRAGONS=vm.runInContext('SHINGAN_ROSTER',env);
const training=Object.fromEntries(env.DRAGONS.map(d=>[d.id,d.ab0.slice()]));
const result=env.shinganRun(training),original=JSON.stringify(result);
const rows=[[8,8,14,12,14],[12,18,10,-6,-14],[-11,-19,-2,17,10]].map((pins,i)=>({pins,brace:i===1?4:0}));
const movie=C.festival(result),t=movie.timeline;
assert.equal(C.roadside(movie,{},'poro').length,0);
movie.race.shintoRoad=rows;
let checked=0;
for(const [i,plan] of W.course(movie.race).survey.plans.entries())for(const seat of plan.stands){
 const story={student:'fugaku',watch:0,readersAtPost:[{i,id:seat.id,post:seat.post}]};
 const points=C.roadside(movie,story,'poro');
 assert.equal(points.length,3);story.roadside=points;
 const p=points[i];
 assert(p.reader);assert.equal(p.id,seat.id);
 assert.equal(C.cameraCue(t,p.at,'poro',story).id,seat.id);
 const dest=W.course(movie.race).survey.uAt(i,W.site(seat.post));
 assert(Math.abs(t.progressAt(seat.id,p.at)-dest)*t.distanceMeters<.01);
 assert.equal(C.cameraCue(t,p.at,'poro',{...story,watch:t.phaseIndexAt(p.at)}).part,'手帖の印');
 checked++;
}
assert.equal(checked,8);assert.equal(JSON.stringify(result),original);
console.log('八頭の応援席に本人の通過誤差1cm未満。手帖の印優先、時計と着順不変');

const night=C.comparison(result,result,'poro',4);
const replay=C.comparison(result,result,'poro',4,true);
assert(night.to<replay.to);
assert.equal(replay.to,t.phaseEndTaus[4]);
assert.equal(replay.gap('poro',replay.to).metres,0);
