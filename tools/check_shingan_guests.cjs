'use strict';
// 任意の取材依頼。公開練習で実際に写った竜と、夜の組み替え、本番に届く記録をつなぐ。
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const c=vm.createContext({TL_GRID:360,RACES:[{id:'race_lapan_shinto_grand'}],dragonColor:()=>''});
c.window=c;
for(const file of ['island_airmail','shingan_race','shingan_pairs','shingan_press','shingan_cinema','shingan_journal','shingan_atlas']){
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+file+'.js'),'utf8'),c,{filename:file});
}
const roster=c.DRAGONS=vm.runInContext('SHINGAN_ROSTER',c);
const {ShinganPairs:M,ShinganPress:P,ShinganJournal:J,ShinganAtlas:A,ShinganCinema:C}=c;
const before=JSON.stringify(roster);
let windows=0,trials=0,answers=0,missedPairs=0;
for(const site of ['flag','pier','stall']){
  const guest=J.guest(site),orig=P.rehearsal(site);
  const base={site,town:site,atlas:1,journal:1,cameras:2,clips:[]};
  assert.equal(guest,{flag:'goka',pier:'yomi',stall:'poro'}[site]);
  assert.equal(J.offer(base),false);
  let town;
  for(const [round,p] of orig.rounds.entries()){
    const candidates=P.field(orig,p.from).filter(x=>x.pos>1);
    assert(candidates.some(d=>d.id===guest),'撮れる区間に依頼の子がいない');
    for(const {id} of candidates){
      const lens=J.lens(site,round,id);
      const target=lens.target();
      const take=shutter=>({...base,clips:[{id,round,live:false,shutter}]});
      const exact=take(target.x);
      const page=J.pages(exact)[0];
      const earned=page.shot.caught&&(id===guest||!target.solo&&page.shot.rival===guest);
      assert.equal(J.offer(exact),earned);
      const delivered=J.delivery(exact);
      assert.equal(!!delivered[site],earned);
      if(earned)assert.deepEqual({...delivered[site]},{id,round,shutter:target.x});
      if(!earned){
        const volunteer={flag:'fugaku',pier:'raiou',stall:'poro'}[p.crowd];
        const credit={volunteer,by:c.IslandMail.sites[volunteer].person,where:p.crowd};
        const pair=(source,x=target.x)=>({...base,clips:[{id,round,live:false,shutter:x,side:guest,source}]});
        const two=pair({...credit,reply:'長い本文は保存しない'});
        assert.equal(J.offer(two),true,'同じ瞬間を撮った現地の人の一枚で渡せる');
        const atHome=J.otherPrints(two);
        assert.equal(atHome.length,1);assert(atHome[0].second);
        const via=A.visit(two,site==='flag'?'pier':'flag').patch;
        const both=J.otherPrints({...two,...via});
        assert.equal(both.length,2);
        assert.equal(both[1].photoKey,atHome[0].photoKey);
        assert.notEqual(both[0].photoKey,both[1].photoKey);
        assert.equal(both[0].origin,site);
        assert.equal(J.otherPrints({...two,...via,albums:{[site]:{clips:[{id:'?'}]}}}).length,0);
        const proof=JSON.parse(JSON.stringify(J.delivery(two)));
        assert.deepEqual(proof[site],{id,round,shutter:target.x,side:guest,source:credit});
        const again={...exact,delivered:proof};
        assert.equal(J.offer(again),true);
        assert.deepEqual(JSON.parse(JSON.stringify(J.delivery(again))),proof);
        for(const wrong of [null,{by:credit.by},{...credit,by:'？'},{...credit,where:'?'},{by:credit.by,rondo:'?'}]){
          assert.equal(J.offer(pair(wrong)),false);
          assert.equal(J.offer({...exact,delivered:{[site]:{...proof[site],source:wrong}}}),false);
        }
        const guestSource={by:'取材仲間',rondo:{flag:'wing',pier:'well',stall:'fern'}[p.crowd]};
        assert.equal(J.offer(pair(guestSource)),true);
        assert.equal(J.offer({...exact,delivered:J.delivery(pair(guestSource))}),true);
        const miss=Array.from({length:1001},(_,i)=>i).find(x=>!lens.moment(x).caught);
        if(miss!==undefined){
          missedPairs++;
          assert.equal(J.offer(pair(credit,miss)),false);
          assert.equal(J.offer({...exact,delivered:{[site]:{...proof[site],shutter:miss}}}),false);
        }else{
          // 区間の全フレームで誰かと競り合うこともある。
          assert.equal(J.offer(pair(credit,0)),true);
          assert.equal(J.offer(pair(credit,1000)),true);
        }
      }
      if(id!==guest)continue;
      assert(earned);
      let missed=0;
      for(let x=0;x<=1000;x++){
        const m=lens.moment(x);
        if(!m.caught){
          missed++;
          if(missed===1){
            const blurry=take(x);
            Object.assign(blurry.clips[0],{shot:{caught:true,exact:true}});
            assert.equal(J.offer(blurry),false);
            assert.equal(J.offer({...blurry,delivered}),true,'読者に渡した写真は撮り直しても消えない');
            assert.equal(J.offer({...blurry,delivered:{[site]:{id,round,shutter:x,shot:{caught:true}}}}),false);
            assert.equal(J.offer({...blurry,delivered:{[site]:{id,round,shutter:1001}}}),false);
            assert.equal(J.offer({...blurry,delivered:{[site]:{id:'?',round,shutter:target.x}}}),false);
            assert.equal(J.offer({...blurry,delivered:{[site]:{id,round:3,shutter:target.x}}}),false);
          }
        }
      }
      assert(missed>0);
      assert.equal(J.offer({...exact,atlas:null}),false);
      town=exact;
      windows++;
    }
  }
  const saved=JSON.stringify(town);
  const first=J.rehearse(site,guest,[],true);
  assert(first.reply,'組み替えだけで正解になってしまう');
  assert(first.pairs.some(d=>d.includes(guest)&&d.includes('glaze')));
  assert.deepEqual([...first.pairs.flat()].sort(),[...roster.map(d=>d.id)].sort());
  const club={...town,club:true,focus:{id:guest},lessons:[1,0],ticket:{ids:[orig.reply.id],kind:'複勝'}};
  const otherSite=site==='flag'?'pier':'flag';
  const out=A.visit(club,otherSite);
  assert(!out.patch.club&&!out.patch.clips.length);
  assert.equal(J.delivery({...club,...out.patch})[site].id,guest);
  const camp={id:guest,lessons:[1,0],club:true,clear:true,spread:0};
  const moved={...club,...A.visit({...club,camp},otherSite).patch};
  const result=A.awayPractice(moved,guest);
  assert.equal(result.town,site);
  assert.deepEqual(result.plan,J.rehearse(site,guest,[1,0],true));
  assert.equal(A.awayPractice(moved,'?'),null);
  assert.equal(A.awayPractice({...moved,albums:{[site]:{camp,clips:[]}}},guest),null);
  const lost={...moved,albums:{[site]:{camp,clips:[{...town.clips[0],shutter:-3}]}}};
  assert.equal(A.awayPractice(lost,guest),null);
  result.lessons[0]=3;
  assert.equal(moved.albums[site].camp.lessons[0],1);
  const back=A.visit({...club,...out.patch},site);
  assert.equal(back.patch.club,true);
  assert.equal(J.offer({...club,...out.patch,...back.patch}),true);
  assert.throws(()=>J.finalPlan({...club,clips:[]}));
  assert.throws(()=>J.finalPlan({...club,town:otherSite}));
  let solved=0;
  for(const {id} of roster)for(let a=0;a<5;a++)for(let b=0;b<5;b++){
    const lessons=[a,b];
    const planned=J.rehearse(site,id,lessons,true);
    const resume=JSON.parse(JSON.stringify({...club,lessons,focus:{id,segment:b}}));
    assert.deepEqual(J.finalPlan(resume),planned);
    const run=c.shinganRun(planned.training);
    assert.deepEqual(run,planned.run);
    assert.equal(!planned.reply,run.clear);
    for(const [x,y] of first.pairs)for(const key of [x,y]){
      const raw=d=>roster.find(r=>r.id===d).ab0;
      for(let i=0;i<5;i++){
        const common=Math.max(raw(x)[i],raw(y)[i]);
        assert.equal(first.training[key][i],common);
        const gain=M.segments[i].gain;
        const extra=key===id?(a===i?Math.floor(gain/2):0)+(b===i?Math.ceil(gain/2):0):0;
        assert.equal(planned.training[key][i],Math.min(100,common+extra));
      }
    }
    if(run.clear){
      solved++;
      const film=C.festival(run);
      assert.equal(film.timeline.crossings.map(x=>x.place).join(),'1,1,1,4,5,6,7,8');
      assert.equal(run.rows.at(-1).id,'poro');
      assert.equal(film.timeline.order.join(),run.rows.map(r=>r.id).join());
      assert.equal(M.winningTicket(run),null);
      if(site==='stall'){
        assert.equal(id,'poro');
        assert.equal(M.raceNotes(run,id).places[1],2);
        assert(run.rows.at(-1).time<first.run.rows.at(-1).time);
      }
    }
    trials++;
  }
  assert.equal(solved,{flag:4,pier:12,stall:2}[site]);
  assert.equal(JSON.stringify(town),saved);
  assert.deepEqual(orig,P.rehearsal(site));
  answers+=solved;
}
assert.equal(JSON.stringify(roster),before);
assert.equal(windows,9);
assert.equal(trials,600);
console.log('PASS',JSON.stringify({windows,trials,answers}));

assert(missedPairs>=9,'三つの町の撮り逃しを含める');
