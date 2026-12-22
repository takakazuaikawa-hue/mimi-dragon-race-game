'use strict';
// 走りの再現。通常のレースの本物の出力を使い、映像を残す前後で全頭の軌跡を比較する。
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const ctx=vm.createContext({console,state:{current:null},window:{},dragonColor:()=>''});
const src=name=>fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8');
for(const name of ['utils','data_dragons','data_courses','data_weather','data_ranks','data_races','data_dragons_ext',
  'race_engine','broadcast_engine','race_timeline_engine','bet_story','shingan_cinema']){
  vm.runInContext(src(name),ctx,{filename:name});
}
const C=ctx.window.ShinganCinema, races=vm.runInContext('RACES',ctx);
const J=require('../js/reading_journal.js');
const p={completedRaces:0,readingNotes:[]};
let seen=0,played=0,changes=0;
for(const race of races){
  const result=ctx.runRace(race);
  const i=seen%8,id=result.entries[i].dragon.id,bet={type:'win',selections:[id]};
  const current={race,bet,settled:true,betResult:{hit:i===0},raceResult:result,betReasonUsed:'data',oddsResult:{oddsData:[]}};
  current.timeline=ctx.buildRaceTimeline(race,result,current.oddsResult,bet);
  const record=JSON.stringify(result);
  p.completedRaces++;
  if(p.readingNotes.length===6){
    const prior=p.readingNotes.shift();
    C.keepFilms(p);
    assert.equal(C.filmFor(p,prior),null);
  }
  const note=J.capture(p,current);
  assert(note,race.id);
  p.readingNotes=J.pin(p.readingNotes,note).notes;
  assert(!C.filmFor(p,note));
  C.keepFilms(p,note,{...current,settled:false});
  assert(!C.filmFor(p,note));
  C.keepFilms(p,note,current);
  assert.equal(JSON.stringify(result),record);
  const real=JSON.parse(JSON.stringify(p)),tape=C.filmFor(real,note);
  assert(tape,race.id);
  assert.equal(Object.keys(real.readingFilms).length,real.readingNotes.length);
  assert(JSON.stringify(real.readingFilms).length<16000);
  const replay=C.ordinary(tape),a=current.timeline,b=replay.timeline;
  assert.deepEqual(a.crossings,b.crossings);
  for(const rider of result.entries){
    const key=rider.dragon.id;
    assert.deepEqual(ctx.raceSplitRanks(current,key),ctx.raceSplitRanks(replay,key));
    for(let j=0;j<=360;j++){
      assert.equal(a.progressAt(key,j/360),b.progressAt(key,j/360));
      played++;
    }
  }
  if(b.byId.seram){
    const mid=race.mid==='aerial_wind_lane';
    const x=ctx.raceSplitRanks(current,'seram');
    const w={before:mid?x.early:x.mid,after:mid?x.mid:x.final,section:mid?race.mid:race.late};
    const observation=C.observation(replay,w);
    assert(observation,race.id);
    assert.equal(C.observation(replay,{...w,after:0}),null);
    const marks=C.highlights(b,observation.focus,observation.from,observation.to);
    assert(marks.length>0&&marks.length<=3);
    for(const [k,e] of marks.entries()){
      assert(e.u>observation.from&&e.u<=observation.to);
      assert(e.other!=='seram'&&b.byId[e.other]);
      assert.equal(e.after,b.standingsAt(e.u).indexOf('seram')+1);
      assert.equal(e.after,a.standingsAt(e.u).indexOf('seram')+1);
      if(k)assert(marks[k-1].u<e.u);
    }
  }
  assert.equal(C.highlights(b,'missing',0,1).length,0);
  const n=note.selections[0];
  for(const altered of [{...note,raceId:'elsewhere'},{...note,selections:[{...n,rank:i===0?2:1}]}]){
    assert.equal(C.filmFor(real,altered),null);changes++;
  }
  const entry=tape.rows[1];
  for(const v of [null,Infinity,'11',{},1e31]){
    entry[1]=v;
    assert.equal(C.filmFor(real,note),null);changes++;
  }
  seen++;
}
assert(seen>8);
p.readingNotes=[];
C.keepFilms(p);
assert(!p.readingFilms);
console.log('PASS',JSON.stringify({races:seen,played,changes}));
