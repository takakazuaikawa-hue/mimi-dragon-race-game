"use strict";
// 出走表の絞り込み、食べ歩きの支払い前後、寄り道の途中復帰。通常の公開条件を使用。
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const noop=()=>{}, store={};
const ctx=vm.createContext({console,setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,
 localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=String(v),removeItem:k=>delete store[k]},
 document:{querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({style:{},classList:{add:noop,remove:noop}})}});
ctx.window=ctx;ctx.globalThis=ctx;
const run=code=>vm.runInContext(code,ctx);
for(const f of ["utils","data_dragons","data_ranks","data_races","data_dragons_ext","data_assets","state",
 "assets_engine","event_hooks","lifetree_engine","goals","progression","shingan_race","epilogue_engine",
 "poro","data_chapters","meals","hunger","ui_konron_map","journey_links"])
 vm.runInContext(fs.readFileSync(require.resolve("../js/"+f+".js"),"utf8"),ctx,{filename:f+".js"});
run("resetGame();");
const J=ctx.JourneyLinks, p=run("state.player"),ui=run("state.ui");
const dish=id=>run("MEALS.find(m=>m.id==="+JSON.stringify(id)+")");
assert(!J.kitchen(dish("t_corn")));
p.wins=1;p.completedRaces=8;p.coins=152;p.hunger=0;p.rank=2;p.meals={eaten:{},solved:{}};
run("hungerFreeMealOk=()=>false");
const before=run("JSON.stringify(state)");
const m=dish("t_corn");
const cut=J.kitchen(m);
assert(cut&&/霧待ち市場/.test(cut.name));
assert(!J.kitchen(dish("h_yakimeshi")));
const lunch=J.mealPicks();
assert(lunch.length===2);
assert.equal(lunch[0].m.id,"h_banana");
assert(lunch[1].price<=152&&lunch[1].races>lunch[0].races);
assert(lunch.every(r=>!r.m.where&&!r.m.quiz));
assert.equal(run("JSON.stringify(state)"),before);
run("kmGotoSpot=(id,opt)=>(this.travel={id,opt},true);renderMeals=t=>this.shelf=t;renderChapterFourJourney=()=>this.desk=true;renderRaceSelect=()=>this.table=true;chapterRead=c=>Number(c)<=4");
J.remember("desk");cut.go();
assert.equal(ctx.travel.id,"market");assert.equal(ctx.travel.opt.meal,m.id);
assert.equal(J.backAction("konron_map").name,"食べ歩き");
J.remember("spot","market",m.id);
J.backAction("meals").go();
assert(ctx.travel.opt.quiet&&ctx.travel.opt.meal===m.id);
J.backAction("konron_map").go();
assert.equal(ctx.shelf,m.tier);
J.backAction("meals").go();
assert(ctx.desk&&!ui.backTo);
for(let i=0;i<100;i++){
 J.remember("meal","t_corn");J.remember("spot","market","t_corn");
}
assert(!ui.backTo.prior.prior,"戻り道は同じ往復を積み上げない");
run("hungerFreeMealOk=()=>true");
p.coins=0;
assert(J.mealPicks().length>0&&J.mealPicks().every(r=>r.price===0));
p.hunger=100;
assert.equal(J.mealPicks().length,0);
p.hunger=0;
run("hungerFreeMealOk=()=>false");
assert.equal(J.mealPicks().length,0);
p.collection={rosso:{seen:1},rubel:{seen:0}};
const candidates=J.byRunner();
assert(candidates.length===1&&candidates[0].d.id==="rosso");
for (const r of candidates[0].races) assert(r.rank<=p.rank&&J.matches(r,{id:"rosso"}));
ui.runnerQuery={id:"rosso",count:p.completedRaces};
assert(J.query());p.completedRaces++;assert(!J.query());
console.log("PASS 取材の途中で店と家を往復、値段と残高、既知の竜の出走組");

run("hungryNeedsMeal=()=>!hungerCanRace()&&!playerBroke()");
p.coins=1500;p.rank=2;p.hunger=85;
ui.raceDist="short";
const lit="ルミナ地域", night="ノッテムーンライト地域";
assert.equal(J.courseInfo(lit).locked,false);assert.equal(J.courseInfo(night).min,5);
assert(!J.courseInfo("まだない走路"));
const unchanged=JSON.stringify(p);
// 同じ島の用事を一戦で。地域から先に入っても、あとから竜を指定できる。
const target=candidates[0].races[0], rivalTown="未指定の別コース";
assert(J.matches(target,{region:target.region,id:"rosso"}));
assert(!J.matches(target,{region:rivalTown,id:"rosso"}));
assert(!J.matches(target,{region:target.region,id:"unknown"}));
assert(!J.matches(target,{rank:target.rank+1,id:"rosso"}));
const near=J.byRunner({region:target.region});
assert(near.length===1 && near[0].races.every(r=>r.region===target.region));
assert(!J.byRunner({region:rivalTown}).length);
assert(J.filterCourse(target.region,"rosso"));
assert.equal(J.query().id,"rosso");
assert.equal(J.query().region,target.region);
run('_kmUsePortal("rg_lumina")');
assert.equal(J.query().region,lit);assert.equal(ui.raceDist,"all");
assert.equal(ui.backTo.id,"rg_lumina");
assert.equal(run("RACES.filter(r=>JourneyLinks.matches(r)).length"),5);
assert(run('RACES.filter(r=>JourneyLinks.matches(r)).every(r=>r.region==="ルミナ地域")'));
run('_kmUsePortal("rg_notte")');
assert.equal(J.query().rank,2);assert.equal(J.query().goal,night);
assert(run('RACES.filter(r=>JourneyLinks.matches(r)).every(r=>r.rank===2)'));
assert.equal(JSON.stringify(p),unchanged);
ctx.table=false;ctx.shelf="before";p.hunger=0;
assert(J.filterCourse(lit));assert(!ctx.table&&ctx.shelf!=="before");
assert.equal(J.query().region,lit);
console.log("PASS 走路から該当表へ、未昇格と空腹時は手前の目的へ");
