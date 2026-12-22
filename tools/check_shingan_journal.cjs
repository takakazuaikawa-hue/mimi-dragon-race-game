'use strict';
// 競走の関数は現物を読み、手帖で能力を組み替えた時と本番とを照合する。
// プレイヤーの保存、日付、実績を使わない。
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const c=vm.createContext({TL_GRID:360,RACES:[{id:'race_lapan_shinto_grand'}],dragonColor:()=>''});
c.window=c;
for(const file of ['shingan_race','shingan_pairs','shingan_press','shingan_cinema','shingan_journal','shingan_atlas','reading_journal','kiko_serial','assets_engine']){
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+file+'.js'),'utf8'),c,{filename:file});
}
const roster=c.DRAGONS=vm.runInContext('SHINGAN_ROSTER',c);
const {ShinganPairs:M,ShinganPress:P,ShinganCinema:C,ShinganJournal:J}=c;
const before=JSON.stringify(roster);
let trials=0,wins=0,frames=0,angles=0,solos=0;
const matrix={};
for(const [site,team] of Object.entries(P.teams)){
  const orig=P.rehearsal(site);
  matrix[site]=[];
  assert.equal(orig.leaders.length,2);
  assert.equal(orig.reply.kind,'複勝');
  assert.equal(M.examine(orig.run,orig.reply.kind,[orig.reply.id]),'pay');
  for(const {id} of roster){
    for(let a=0;a<5;a++)for(let b=0;b<5;b++){
      const two=J.rehearse(site,id,[a,b]);
      const one=J.rehearse(site,id,[a]);
      const run=c.shinganRun(two.training);
      assert.deepEqual(two.run,run);
      assert.deepEqual(two,J.finalPlan({site,lessons:[a,b],focus:{id,segment:b}}));
      if(a===b)assert.deepEqual(two.training,M.plan(site,team.mate,{id,segment:a}).training);
      for(const {id:x} of roster)for(let k=0;k<5;k++){
        assert(orig.training[x][k]<=one.training[x][k]);
        assert(one.training[x][k]<=two.training[x][k]);
        assert(two.training[x][k]<=100);
        if(x!==id||k!==a&&k!==b)assert.equal(two.training[x][k],orig.training[x][k]);
      }
      assert.equal(!two.reply,run.clear);
      if(two.reply)assert.equal(M.examine(run,two.reply.kind,two.reply.ids),'pay');
      if(run.clear){
        const movie=C.festival(run);
        assert.equal(two.leaders.length,3);
        assert.equal(movie.timeline.crossings.map(d=>d.place).join(),'1,1,1,4,5,6,7,8');
        assert.equal(movie.timeline.order.join(),run.rows.map(d=>d.id).join());
        const t=movie.timeline;
        for(let watch=0;watch<5;watch++){
          const story={student:id,watch,lessons:[a,b],cameras:['','goka','fugaku','souten','yomi']};
          const l=t.phaseEndTaus[watch-1]||0,r=t.phaseEndTaus[watch];
          assert.equal(C.cameraCue(t,0,'poro',story).id,'poro');
          assert.equal(C.cameraCue(t,l+(r-l)*.52,'poro',story).id,id);
          const last=C.cameraCue(t,t.phaseEndTaus[3]*.1+t.phaseEndTaus[4]*.9,'poro',story);
          assert.equal(last.wide,true);
          for(let i=1;i<5;i++)if(i!==watch){
            const from=t.phaseEndTaus[i-1],to=t.phaseEndTaus[i];
            assert.equal(C.cameraCue(t,(from+to)*.5,'poro',story).id,story.cameras[i]);
          }
        }
        matrix[site].push(id+'/'+a+'+'+b);
        wins++;
      }
      trials++;
    }
  }
  assert(matrix[site].length>1);
  assert.deepEqual(P.rehearsal(site),orig);
  const clips=[];
  for(const [i,cam] of orig.rounds.entries()){
    const options=P.field(orig,cam.from).filter(x=>x.pos>1);
    assert.equal(options.length,7);
    const close=[];
    for(const {id} of options){
      const l=J.lens(site,i,id);
      assert(l.from<l.to&&l.from>=0&&l.to<=1);
      assert.throws(()=>l.frame(-1));
      assert.throws(()=>l.frame(1001));
      const t=l.movie.timeline;
      let best=Infinity,mark=0;
      for(let x=0;x<=1000;x++){
        const shot=l.frame(x);
        if(shot.rival){
          assert.notEqual(shot.rival,id);
          const u=l.at(x);
          assert.equal(shot.difference,Math.abs(t.progressAt(id,u)-t.progressAt(shot.rival,u))*t.distanceMeters);
          assert.equal(shot.close,shot.difference<=6);
          assert.equal(shot.sharp,shot.difference<=2);
        }
        if(shot.difference<best){mark=x;best=shot.difference;}
        frames++;
      }
      const target=l.target();
      assert.equal(target.solo,best>6);
      assert.equal(target.x,best>6?1000:mark);
      assert(l.moment(target.x).caught);
      if(best>6){
        solos++;
        assert(!l.moment(0).caught);
        assert(l.moment(1000).exact);
      }else if(best<=2)assert(l.moment(mark).exact);
      if(best<=6)close.push({id,shutter:mark,live:i===2,source:{title:'写真'}});
      angles++;
    }
    assert(close.length>2);
    const d=close.find(x=>!clips.some(y=>x.id===y.id));
    assert(d);
    clips.push(d);
  }
  const s={journal:1,town:site,clips,cameras:2};
  const pages=J.pages(s);
  assert.equal(pages.length,3);
  assert(pages.every(a=>a.shot.close));
  for(const [i,page] of pages.entries()){
    assert.equal(page.demand,1+Number(page.gain>0)+Number(page.shot.exact||page.gain<=0));
    assert.equal(page.orders,page.demand*(page.live?3:1)+1);
    const base=J.pages({...s,clips:s.clips.map(x=>({...x,source:null}))})[i];
    assert.equal(page.orders,base.orders+1);
  }
  assert(pages.reduce((sum,x)=>sum+x.orders,0)<=18);
  assert.deepEqual(pages,J.pages(JSON.parse(JSON.stringify(s))));
  assert.throws(()=>J.pages({...s,clips:clips.map(x=>({...x,live:true}))}));
  assert.throws(()=>J.rehearse(site,'__proto__',[2,3]));
  assert.throws(()=>J.rehearse(site,'poro',[0,0,2]));
  assert.throws(()=>J.rehearse(site,'poro',[0,10]));
}
// 攻略を見つけた後に別の七通りを試し、接戦と写真がどちらも残るか。
const history=[];
for(const [a,b] of [[1,1],[1,2],[0,0],[1,3],[0,2],[4,4],[3,0],[3,0],[0,4]]){
  const t=J.rehearse('stall','phenix',[a,b],false);
  J.remember(history,'phenix',[a,b],false,t);
}
assert.equal(history.length,5);
assert.equal(new Set(history.map(d=>d.key)).size,5);
assert.equal(history[0].key,'phenix04');
assert(history.some(d=>d.clear&&d.key==='phenix11'));
assert.equal(J.nearest(history).key,'phenix12');
const corrupted=history.map(d=>({...d,clear:!d.clear,gap:-9,spread:4}));
assert.equal(JSON.stringify(J.notebook('stall',corrupted,false)),JSON.stringify(history));
assert.equal(J.notebook('stall',[null,{lessons:[4],id:'bad'},{id:'poro',lessons:[0,1],club:true}],false).length,0);
assert.equal(JSON.stringify(roster),before);
assert.equal(trials,600);
assert.equal(wins,12);
assert.equal(angles,63);
assert(solos>0);
const memories={notes:[]};
const lookup=p=>Object.values(J.clippings(p,memories)).flat();
assert.equal(lookup({}).length,0);
const p={completedRaces:35,kikoSerial:{done:Object.fromEntries(c.KIKO_SERIAL.map(e=>[e.id,22]))}};
const record=JSON.stringify(p);
assert.equal(lookup(p).length,25);
assert(lookup(p).every(d=>d.quote&&d.title&&d.reply&&d.serial!=='s18'));
assert.equal(JSON.stringify(p),record);
assert.equal(lookup({...p,completedRaces:21}).length,0);
const prize={id:'holy_blessing',unlockType:'auto',unlockAssetLevel:5,value:2000000,rescueBonus:1000};
c.LIFE_ASSETS=[prize];
const book={story:{reportStep:'sanctuary'},active:{receipt:{provenance:'island-report-v1',success:true}}};
const st={player:{shingan:{festival:book}},assets:{lifeItems:[]}};
function check(level,has){
  c.recomputeLiving(st,level);
  assert.equal(c.isLifeAssetUnlocked(st,prize,level),has);
  assert.equal(st.assets.livingValue,has?prize.value:0);
  assert.equal(st.assets.rescueBonus,has?prize.rescueBonus:0);
}
check(4,false);check(5,true);
book.story.readAloud=true;book.story.reportStep='grace';
check(4,true);check(4,true);check(5,true);
book.active.receipt.success=false;check(4,false);check(5,true);
console.log('PASS',JSON.stringify({trials,wins,matrix,frames,angles,solos,serial:25,once:true}));

{
  const site='stall',prev=J.rehearse(site,'poro',[],true).run;
  const changed=J.rehearse(site,'poro',[0,1],true).run;
  const waves=J.reactions(prev,changed,'poro');
  assert(waves.some(w=>w.id==='poro'&&w.k===1&&w.change>0));
  assert(waves.some(w=>w.id==='goka'&&w.k===4&&w.change>0));
  assert.equal(J.reactions(prev,prev,'poro').length,0);
  for(const club of [false,true])for(const place of Object.keys(P.teams)){
    const base=J.rehearse(place,'poro',[],club).run;
    for(const {id} of roster){
      const plan=J.rehearse(place,id,[0,1],club);
      for(let k=0;k<5;k++){
        const clip=C.comparison(base,plan.run,id,k),{from,to,timeline:t}=clip;
        assert(from<to);
        for(const u of [from,(from+to)/2,to]){
          const {elapsed,was,now,metres}=clip.gap(id,u);
          for(const old of [true,false]){
            clip.select(old);
            const run=old?base:plan.run;
            const view=C.preview(run,id,k),x=elapsed/run.rows.at(-1).time;
            assert(x<=view.to+1e-10);
            assert(x<view.movie.timeline.crossings[0].tau);
            assert.equal(t.standingsAt(u).indexOf(id)+1,old?was:now);
            assert(Math.abs(t.progressAt(id,u)-view.movie.timeline.progressAt(id,x))<1e-8);
          }
          assert(Number.isFinite(metres));
        }
      }
    }
  }
  console.log('試走の同時刻比較 240区間、ポロの伸びとゴウカの反応 OK');
}

{
  // 掲載した写真からだけもう一頭に挑める。八頭のどの子にも自分の練習が必要な案があること。
  let count=0,combos=0,complete=0;
  const students=new Set();
  for(const site of Object.keys(P.teams)){
    const event=P.rehearsal(site);
    for(const {id} of roster){
      const partner=J.invitation(site,id);
      if(!partner)continue;
      count++;
      const round=event.rounds.findIndex(cam=>P.field(event,cam.from).some(d=>d.id===id&&d.pos>1));
      assert(round>=0);
      const shot={id,live:false,round,shutter:J.lens(site,round,id).target().x};
      const s={site,town:site,journal:1,cameras:2,atlas:1,clips:[shot],team:true,focus:{id},lessons:[0]};
      const offers=J.photoTeams(s);
      assert.equal(offers[id].id,partner.id);
      const guide=c.ShinganAtlas.follow(s,id);
      assert.equal(guide.next,'desk');
      assert.equal(guide.site,site);
      assert.throws(()=>J.finalPlan({...s,clips:[]}));
      assert.throws(()=>J.finalPlan({...s,club:true}));
      assert(!J.rehearse(site,id,[],false,true).run.clear);
      let wins=0;
      for(let a=0;a<5;a++)for(let b=-1;b<5;b++){
        const lessons=b<0?[a]:[a,b];
        const main=J.rehearse(site,id,lessons),mate=J.rehearse(site,partner.id,partner.lessons);
        const both=J.finalPlan({...s,lessons});
        const training={...main.training,[partner.id]:mate.training[partner.id]};
        assert.deepEqual({...both.training},training);
        assert.deepEqual(both.run,c.shinganRun(training));
        assert.equal(!both.reply,both.run.clear);
        const notes=[];
        J.remember(notes,id,lessons,false,both);
        assert.deepEqual(J.notebook(site,notes,false,offers).at(0),notes[0]);
        assert(!J.notebook(site,notes,false).length);
        if(both.run.clear){
          assert.equal(both.leaders.length,3);
          assert(both.run.rows[3].gap>.1);
          wins++;complete++;students.add(id);
        }
        combos++;
      }
      assert(wins>0,site+' '+id);
    }
  }
  assert.equal(students.size,8);
  for(const id of students){
    const s={journal:1,atlas:1,cameras:2,star:id};
    const lead=c.ShinganAtlas.follow(s,id);
    assert.equal(lead.next,'dispatch');
    assert.equal(lead.patch.aim,id);
    const t=P.rehearsal(lead.site);
    assert(P.field(t,t.rounds[lead.patch.boardRound].from).some(d=>d.id===id&&d.pos>1));
  }
  const closed={site:'flag',town:'flag',journal:1,atlas:1,cameras:2,
    clips:['goka','yomi','poro'].map((id,round)=>({id,round,stamp:'pre'+round,shutter:0,live:false}))};
  const raw=JSON.stringify(closed);
  const next=c.ShinganAtlas.follow(closed,'souten');
  assert.equal(next.replace,'goka');
  assert.equal(next.patch.redo,'pre0');
  assert.equal(JSON.stringify(closed),raw);
  console.log('練習への返信',count,'組、',combos,'案、',complete,'通り。全員を選んで本番へ進める');
}

{
  // 決勝線を含む比較。手前までは番手、ゴール後だけ着順。逆に再生しても
  // 「もしも」の側に本番の一着を持ち込まない。練習の映像は決勝線の手前で切る。
  const seen=new Set();
  for(const row of [
    ['flag','goka',[4,4],true,false],['flag','goka',[4,4],false,true],
    ['flag','fugaku',[3,2],false,true],['flag','souten',[0,1],false,true],
    ['pier','phenix',[0,2],false,false],['stall','poro',[0],false,true],['stall','phenix',[1,1],false,false]
  ]){
    const [place,id,,club,team]=row;
    const a=J.rehearse(place,id,[],club,team).run,b=J.rehearse(...row).run;
    assert(b.clear);
    seen.add(b.rows.slice(0,3).map(r=>r.id).sort().join('/'));
    const trial=C.comparison(a,b,id,4);
    assert(!trial.timeline.compareTies(trial.to));
    for(const [l,r] of [[a,b],[b,a],[b,b]]){
      const clip=C.comparison(l,r,id,4,true);
      for(const old of [true,false]){
        clip.select(old);
        const f=old?l:r,t=C.festival(f).timeline;
        for(const u of [clip.from,clip.to-.001,clip.to]){
          const x=u*r.rows.at(-1).time/f.rows.at(-1).time;
          const expected=t.crossings.filter(d=>d.tau<=x+1e-10&&d.place===1).map(d=>d.id);
          assert.deepEqual(clip.timeline.compareTies(u),expected.length>1?expected:null);
          for(const d of roster){
            const crossed=x+1e-10>=t.byId[d.id].finishTau;
            const rank=crossed?t.byId[d.id].rank:null;
            const gap=clip.gap(d.id,u);
            assert.equal(old?gap.wasGoal:gap.nowGoal,crossed);
            assert.equal(clip.timeline.compareResult(d.id,u),rank);
            if(crossed)assert.equal(old?gap.was:gap.now,rank);
          }
        }
      }
    }
  }
  assert.equal(seen.size,7);
  console.log('決勝後の七組・両方のカメラで番手から公式着順へ。試走中は非表示');
}
