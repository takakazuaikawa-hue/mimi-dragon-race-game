'use strict';
// 競走の関数は現物を読み、発走前の相談と、映像で応援した記録、判定後の照合を検証。
// プレイヤーの保存、日付、実績を使わない。
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const c=vm.createContext({TL_GRID:360,RACES:[{id:'race_lapan_shinto_grand'}],dragonColor:()=>''});
c.window=c;
for(const file of ['shingan_race','shingan_pairs','shingan_press','shingan_cinema','shingan_journal','shingan_atlas','reading_journal','kiko_serial','assets_engine','shingan_coach','shingan_baton','shingan_endnotes','shinto_works','shingan_stands','rondo_spread']){
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+file+'.js'),'utf8'),c,{filename:file});
}
const roster=c.DRAGONS=vm.runInContext('SHINGAN_ROSTER',c);
const {ShinganPairs:M,ShinganPress:P,ShinganCinema:C,ShinganJournal:J}=c;
const before=JSON.stringify(roster);
const {ShinganStands:S,ShintoWorks:W,ShinganCoach:coach,ShinganEndnotes:E,ShinganBaton:B}=c;
// スミカの窓口と同じ指の丸。見た位置だけで本文が替わり、競走のデータは不要。
const {note}=c.RondoSpread;
const seenMarks=new Set();
for(const [x,y,word] of [
  [40,31,'角'],[20,29,'翼'],[76,27,'旗'],[48,42,'目'],[9,37,'しっぽ'],[28,48,'ひと跳び'],
  [78,56,'待って'],[16,90,'花'],[18,70,'満員'],[66,13,'山'],[50,56,'決勝線']
]){
  const what=note({x,y});
  assert(what.tag.includes(word),word);
  assert.ok(what.sentence.length&&what.ink.length);
  seenMarks.add(what.ink);
}
assert.equal(seenMarks.size,11);
for(const p of [null,{},undefined,{x:1.5,y:2},{x:'1',y:3},{x:1,y:101},{x:-1,y:0}])assert.equal(note(p),null);
const ids=roster.map(d=>d.id);
const kinds={};
for(const [i,pins,brace] of [[0,[8,8,14,12,14],0],[0,[-12,-19,-27,-24,-14],4],[1,[12,18,10,-6,-14],4],[2,[-11,-19,-2,17,10],0]]){
  const plan=W.survey(i,{pins,brace});
  assert(plan.ok&&plan.stands.every(m=>m.ok));
  for(const id of W.sections[i].workers){
    const g=S.guide(id,plan.values);
    assert.equal(g.x,pins[g.j]);assert(g.by&&S.call(id));
  }
}
// 同じ区間内でカメラが次の竜に移っても、自分が通した席からの返事を優先。
{
  const records=new Map();
  const sea={id:'poro',section:1,at:.23,seat:true};
  C.keepReply(records,{id:'goka',section:1,at:.21,seat:false});
  C.keepReply(records,sea);
  C.keepReply(records,{id:'glaze',section:1,at:.25,seat:true});
  C.keepReply(records,{id:'yomi',section:1,at:.26,seat:false});
  C.keepReply(records,{id:'yomi',section:2,at:.5,seat:false});
  assert.equal(records.size,2);
  assert.equal(records.get(1),sea);
  assert.equal(C.answeringFace(sea),'dragonkeeper');
  assert.equal(C.answeringFace(records.get(2)),'fan');
  assert.match(C.answerAt(2,false),/ばあちゃん/);
  for(const id of ids)assert(fs.existsSync(require.resolve('../images/cast/stand/mob_'+C.answeringFace({id,seat:true})+'.webp')));
}
function relay(run){
  const snapshot=JSON.stringify(run);
  let max=-1,picks;
  for(const a of ids)for(const b of ids)for(const d of ids){
    if(a===b||b===d||a===d)continue;
    const group=[a,b,d];
    const score=group.reduce((n,id,i)=>{
      const j=ids.indexOf(id),p=run.passLog;
      return n+Math.max(0,p[i][j]-p[i+1][j]);
    },0);
    if(score>max){max=score;picks=group}
  }
  const r=B.results(picks,run);
  assert.equal(r.score,max);assert.equal(r.max,max);
  for(const p of [[],null,[ids[0],ids[1],'unknown'],[ids[0],ids[0],ids[1]]])assert.equal(B.results(p,run),null);
  for(let i=0;i<3;i++)for(const id of ids)assert(B.clue(run,i,id));
  assert.equal(JSON.stringify(run),snapshot);
  return picks;
}
const day=relay(B.opening()),protagonists=new Set();
let views=0,success=0;
for(const site of ['flag','pier','stall']){
  const advise=coach.bench(site);
  const teams=Object.fromEntries(ids.map(id=>[id,J.invitation(site,id)]).filter(([_,row])=>row));
  const routes=(id,club,team)=>options.filter(q=>q.id===id&&q.club===club&&q.team===team&&q.ok);
  const options=[];
  for(const id of ids)for(const [club,team] of [[false,false],[true,false],[false,true]]){
    if(team&&!teams[id])continue;
    for(let a=0;a<5;a++)for(let b=-1;b<5;b++){
      const lessons=b<0?[a]:[a,b];
      const v=J.rehearse(site,id,lessons,club,team);
      options.push({id,club,team,lessons,ok:!v.reply});
      if(!v.reply){
        success++;
        const s={town:site,focus:{id},club,team,lessons,baton:day};
        for(const who of ids)for(let k=1;k<=3;k++){
          const ours=who===id&&lessons.includes(k);
          const local=team&&who===teams[id].id&&teams[id].lessons.includes(k);
          const tag=B.practice(s,who,k-1);
          assert.equal(!!tag,ours||local);
          if(ours)assert.match(tag,/夜|明け方|二度/);
          if(local)assert.equal(tag,'町と練習');
        }
        const picks=relay(v.run);
        s.nightBaton={route:B.routeKey(s),picks};
        assert(B.night(s,v.run));
        assert.equal(B.night({...s,lessons:[]},v.run),null);
        const impact=E.impact(s,v.run);
        assert.equal(impact.id,id);
        assert(impact.line);
        protagonists.add(id);
        // 振り返りの文章が「別の成功例では起きていないこと」を断言しないようにする。
        const [gate,sea,hill,valley]=v.run.passLog.map(row=>row[ids.indexOf(id)]);
        if(id==='goka')assert.equal(sea,2);
        if(id==='raiou')assert(sea===1&&hill>1&&valley===1);
        if(id==='phenix')assert(valley>3);
        if(id==='souten')assert.equal(valley,2);
        if(id==='fugaku')assert(hill<sea&&valley===hill);
        if(id==='yomi')assert(valley<hill);
        if(id==='poro')assert.equal(v.run.rows.at(-1).id,'poro');
        assert(Number.isFinite(gate));
        assert(impact.today.some(d=>d.id===impact.follow));
        assert.equal(impact.traces.length,2);
        for(const [index,row] of impact.traces.entries()){
          const source=index?v.run:J.rehearse(site,id,[],club,team).run;
          assert.deepEqual(Array.from(row.order),Array.from(source.passLog.slice(0,4),r=>r[ids.indexOf(impact.follow)]));
          assert.equal(row.seconds,J.splits(source,impact.follow)[impact.k]);
        }
        if(id==='poro'||id==='glaze'){
          assert.equal(impact.follow,'goka');
          assert.equal(impact.k,id==='poro'?4:2);
          const [then,now]=impact.traces;
          if(id==='poro'){
            assert(then.order[1]<then.order[2]&&now.order[2]<now.order[3]&&then.order[3]<=then.order[2]);
            assert(then.coast.student>then.coast.other&&now.coast.student<now.coast.other);
          }else{
            const reach=vm.runInContext('SG_CHILL_RANGE',c);
            assert(then.coast.gap>reach&&now.coast.gap<=reach);
          }
          assert(now.seconds<then.seconds);
        }
        assert(impact.today[2].gap<=.10&&impact.past[2].gap>.10);
        assert(!E.impact({...s,lessons:[]},v.run));
        const tickets=E.slips(v.run);
        assert.equal(tickets.length,44);
        assert.equal(tickets.filter(t=>t.result==='refund').length,9);
        assert(!tickets.some(t=>t.result==='pay'));
      }
    }
  }
  for(const {id,club,team,lessons,ok} of options)for(const invited of [false,true]){
    if(club&&!invited)continue;
    for(const members of team?[teams,{[id]:teams[id]}]:[teams,{}]){
      const tip=advise({id,club,team,lessons,teams:members,invited});
      views++;
      if(ok){assert.equal(tip,null);continue}
      assert(tip);
      kinds[tip.kind]=(kinds[tip.kind]||0)+1;
      assert(!tip.club||invited);assert(!tip.team||members[tip.id]);
      const wins=routes(tip.id??id,tip.club??club,tip.team??team);
      assert(wins.length);
      const can=fn=>wins.some(q=>fn(q.lessons));
      switch(tip.kind){
        case 'swap':assert(can(l=>l[0]===lessons[1]&&l[1]===lessons[0]));break;
        case 'rest':assert(can(l=>l.length===1&&l[0]===lessons[0]));break;
        case 'begin':assert(tip.starts.every(x=>can(l=>l[0]===x)));break;
        case 'keep':assert(tip.choices.every(x=>can(l=>l[1-tip.slot]===x&&l[tip.slot]===lessons[tip.slot])));break;
        default:assert(['pair','friend'].includes(tip.kind));
      }
    }
  }
}
assert.deepEqual([...protagonists].sort(),Array.from(ids).sort(),'each of the eight must have a path through the final');
assert.equal(before,JSON.stringify(roster));
console.log('相談',views,kinds,'本番・応援の照合',success);
