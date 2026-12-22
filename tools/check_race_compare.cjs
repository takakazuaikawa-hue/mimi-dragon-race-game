"use strict";
// node tools/check_race_compare.cjs
// 見た二頭、窓から追った子、買った子、サケに話す子を別々にした場合。
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const context=vm.createContext({console,state:{ui:{},player:{flags:{}}}});
context.window=context;
const run=source=>vm.runInContext(source,context);
run("let s=182;Math.random=()=>((s=(1664525*s+1013904223)>>>0)/4294967296)");
for(const f of ["utils","data_dragons","data_courses","data_weather","data_ranks","data_races","data_dragons_ext",
  "race_engine","broadcast_engine","race_timeline_engine","bet_story","shingan_cinema","first_flight","first_dispatch","mizu_paper","race_compare","journey_memories"]){
  vm.runInContext(fs.readFileSync(require.resolve("../js/"+f+".js"),"utf8"),context,{filename:f});
}
const {RaceCompare:V,FirstFlight:F,JourneyMemories:J}=context;
const race=run("RACES.find(r=>r.id==='race_grandclock_1')");
const entries=run('getRaceDragonIds(RACES.find(r=>r.id==="race_grandclock_1"))');
const marketIds=Array.from(entries);
const player={coins:1000,completedRaces:0,firstFlight:{id:"rubel"}};
const c={race,bet:{type:"win",selections:["baran"],wager:25},betSel:[]};
const list=()=>Array.from(V.teams(c,marketIds,player));
assert.deepEqual(list(),["rubel","rosso"]);
c.betSel.push("baran");
assert.deepEqual(list(),["baran","rubel"]);
c.watchSection={race,id:"rubel",other:"rosso",index:1};
assert.deepEqual(list(),["rubel","rosso"]);
assert.equal(V.record(c),null);
assert.equal(context.betWatchPhase(c,"rosso"),1);
assert.equal(context.betWatchPhase(c,"baran"),-1);
assert.equal(context.betWatchPhase({...c,_celestiaRevealed:"rubel"},"rubel"),-1);
c.raceResult=context.runRace(race);c.oddsResult={oddsData:[]};
c.timeline=context.buildRaceTimeline(race,c.raceResult,c.oddsResult,c.bet);
c.betResult={hit:c.raceResult.entries[0].dragon.id==="baran"};
assert.equal(V.record(c),null);
c.settled=true;player.completedRaces=1;
const fingerprint=()=>JSON.stringify([c.race,c.bet,c.betSel,c.raceResult,c.oddsResult,c.betResult,player.coins,run('s')]);
const before=fingerprint();
for(let index=0;index<3;index++){
  c.watchSection.index=index;
  const result=V.record(c);
  const tape=context.ShinganCinema.filmOf(race,c.raceResult);
  const saved={raceId:race.id,mark:{index,ids:["rubel","rosso"]}};
  const alike=V.record(V.markedFilm(saved,tape));
  assert.equal(JSON.stringify(alike),JSON.stringify(result));
  assert.equal(V.markedFilm({...saved,raceId:"mismatch"},tape),null);
  assert.equal(V.markedFilm({...saved,mark:{index,ids:["missing"]}},tape),null);
  assert.equal(result.seen.length,2);assert(result.label);
  for(const line of result.seen){
    const p=context.raceSplitRanks(c,line.d.id);
    assert.equal(line.before,[null,p.early,p.mid][index]);
    assert.equal(line.after,[p.early,p.mid,p.final][index]);
  }
}
assert.equal(V.record({...c,race:{...race}}),null);
assert.equal(V.record({...c,watchSection:{race,index:1,id:"dummy"}}),null);
assert.equal(V.record({...c,watchSection:{race,index:1,id:"rubel"}}).seen.length,1);
assert.equal(V.record({...c,watchSection:{race,index:4,id:"rubel"}}),null);
F.record(player,c);
assert.equal(F.runners(player).length,8);
assert.equal(F.told(player),undefined);
for(const row of c.raceResult.entries){
  const id=row.dragon.id, trace=context.raceSplitRanks(c,id), replay=JSON.parse(JSON.stringify(player));
  F.remember(replay,id);
  const told=F.told(replay);
  assert.equal(told.name.length>0,true);
  assert.equal(told.id,id);
  assert.equal(told.early,trace.early);
  assert.equal(told.mid,trace.mid);
  assert.equal(told.rank,trace.final);
  assert.equal(told.met,id==="rubel");
  assert.equal(told.betOn,id==="baran");
  assert.equal(F.run(replay).id,"rubel");
  assert.equal(F.reel(replay).id,"rubel");
  assert(F.answer(told).t.includes(told.name));
  const chapters=J.chapters(replay);
  assert(chapters[1].cap.includes(told.name));
  const paths={flag:[],stall:[],pier:[]};J.attach(replay,paths);
  assert(paths.stall.some(r=>J.illustration(replay,r)?.dragon===id));
}
const D=context.FirstDispatch, M=context.MizuPaper;
const article=structuredClone(player);
context.kikoSerialDone=()=>false;
const lateName=marketIds.includes("poro")?"poro":marketIds[2];
F.remember(article,lateName);
const subject=F.forArticle(article);
assert.equal(subject.spoken,true);
assert.equal(subject.id,lateName);
if(lateName==="poro")assert.equal(subject.name,"ちび紫竜");
article.firstFlight.cut={u:.5,id:lateName,still:"data:image/webp;base64,aGVsbG8="};
const cut=D.read(article);
assert.match(cut.info,/番手/);assert.equal(J.chapters(article)[1].src,cut.still);
for(const edit of [{u:2},{u:"1"},{id:"?"}]){
  assert.equal(D.read(article,{...article.firstFlight.cut,...edit}),null);
}
assert.equal(D.read(article,{...article.firstFlight.cut,still:"https://invalid.test/img"}).still,null);
context.kikoSerialDone=()=>true;
F.remember(article,"baran");
assert.equal(article.firstFlight.firstArticle,lateName);
assert.equal(F.forArticle(article).id,lateName);
const podium=c.raceResult.entries.slice().sort((a,b)=>a.rank-b.rank).map(e=>e.dragon.id);
for(const [type,selections,n] of [["win",[podium[0]],1],["place",[podium[2]],2],["wide",Array.from(podium.slice(1,3)),8]]){
  const story=structuredClone(player);story.completedRaces=n;
  const ctx={...c,bet:{type,selections},betResult:{hit:true},firstHitEver:true,betReasonUsed:"data"};
  D.keepHit(story,{...ctx,firstHitEver:false});assert.equal(story.firstFlight.hitSlip,undefined);
  D.keepHit(story,ctx);
  const hit=D.firstHit(story);
  assert.equal(hit.n,n);assert(hit.film);assert.deepEqual(Array.from(hit.picks,d=>d.id),selections);
  story.firstFlight.hitSlip.picks[0].rank=5;assert.equal(D.firstHit(story),null);
}
const closed={race,betSel:[],mizuSheet:{dragons:[{id:"rubel"},{id:"baran"}],invited:true,raceId:race.id}};
const choices=following=>Array.from(V.teams(closed,marketIds,player,following));
assert.deepEqual(choices(),["rubel","baran"]);assert.deepEqual(Array.from(M.pair(closed)),[]);
closed.mizuSheet.selected="baran";assert.deepEqual(Array.from(M.pair(closed)),["baran","rubel"]);
assert.deepEqual(choices("rosso"),["rosso","baran"]);
closed.watchSection={race,id:"rosso",other:"rubel",index:0};
assert.deepEqual(choices(),["rosso","rubel"]);
assert.equal(M.pair({...closed,_celestiaRevealed:"rubel"}).length,0);
assert.equal(M.pair({...closed,race:{id:"another"}}).length,0);
assert.equal(F.remember(player,"<foo>"),null);
F.remember(player,"rosso");
const bad=structuredClone(player);bad.firstFlight.pass[2][1]=21;
assert.equal(F.told(bad).mid,undefined);
bad.firstFlight.film.rows[0][0]="fake";assert.equal(F.told(bad),undefined);
assert.equal(F.run(bad).id,"rubel");
assert.equal(fingerprint(),before,"no draw or financial effect from watching, revisiting or remembering a runner");
console.log("PASS three sections of the actual race, both views, stale marks, eight answers, the first article and the credits");
