"use strict";
const A=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path"), vm=require("node:vm");
const E=require("../js/island_discovery.js"), L=require("../js/island_lens.js");
const local=f=>path.join(__dirname,"..",f);
// 日差しと波紋、石や瓶の輪郭を目で見て押した場所。別の段や瓶と同じ扱いにならないこと。
const points={
  neko_nap:[[42,76,"2"],[33,57,"3"],[43,92,"1"]],
  sweet_mango:[[9,79,"soil"],[68,64,"stone"],[50,25,"branch"]],
  fog_bell:[[19,41,"bell"],[70,68,"boat"],[92,37,"sea"]],
  night_guest:[[19,80,"pot"],[42,25,"lamp"],[21,42,"post"]],
  postcard:[[33,50,"angle"],[22,41,"left"],[45,70,"right"]],
  water:[[30,92,"spring"],[12,64,"clear"],[81,46,"trace"]],
  pasture:[[8,57,"paths"],[49,49,"trail"],[60,82,"wet"]],
  history:[[30,43,"compare"],[30,28,"high"],[30,64,"low"]],
  trade:[[7,36,"round"],[24,29,"slim"],[72,37,"brown"],[18,74,"tag"]],
  nest:[[30,32,"wait"],[76,20,"sky"],[41,85,"feather"]]
};
for(const [id,items] of Object.entries(points)){
  for(const [x,y,k] of items)A.equal(L.choice(id,x,y),k,id);
  for(const bad of [NaN,"30",null,-1,100.1,Infinity]) {
    A.equal(L.choice(id,bad,52),"");
    A.equal(L.choice(id,32,bad),"");
  }
}
A.equal(L.choice("toString",14,38),"");
// 実際に見た証拠を持つ人の、選んだ案だけを掲載。連載や既存の所持金には触れない。
const spots="market tanada uroko mistra ryusha kazami_yagura tsubasa_dana ryu_mizunomi furununo shiranami ohzuba rondo tsubo_roji kirimina mall neko_tsuji ashiyu_dori amazake_chaya ennichi racecourse gelato mango kissaten hotel makemeshi".split(" ");
const at=currentSpotId=>({currentSpotId,enabled:true,openSpots:spots});
const all=at("market");
let notes=E.normalize(null);
const frames=new Set();
for(const id of spots)for(const o of E.getView(notes,at(id)).observations){
  const art=o.closeup;
  A.ok(art && fs.existsSync(local(art.image)),o.id);
  frames.add(art.image+" "+art.position);
  notes=E.observe(notes,o.id,at(id));
}
A.equal(notes.evidence.length,23);
A.equal(frames.size,23);
const player={coins:323,islandDiscovery:notes};
let saved=true;
const ctx=vm.createContext({IslandDiscovery:E, state:{player}, saveGame:()=>saved,console});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(local("js/sns.js"),"utf8"),ctx);
const codes = {
  water:["upstream","trace"],nest:["ledge","wait"],pasture:["bank","paths"],
  history:["shore","compare"],trade:["roundtrip","labels"],dragon_trace:["wind_flags","distance"],
  legend_ring:["workshop","repair"],neko_nap:["warm_step","touch"],fog_bell:["guide","listen"],
  sweet_mango:["lava","night"],postcard:["pier","angle"],night_guest:["old_dragon","wait"]
};
const letters=new Set();
for(const c of E.getView(notes,all).cases){
  const [guess,method]=codes[c.id], loc=at(c.hypotheses.find(h=>h.id===guess).spotId);
  const draft=E.propose(notes,c.id,guess,c.evidence.map(e=>e.id),all);
  A.deepEqual(E.inspect(draft,c.id,method,at("hotel")),draft);
  notes=E.inspect(draft,c.id,method,loc);
  if(c.id==="legend_ring")notes=E.acceptKeepsake(E.tryTool(notes,c.id,"thread",loc),c.id,loc);
  const found=E.getView(notes,all).cases.find(v=>v.id===c.id);
  A.ok(found.finding,c.id);
  let old;
  for(const plan of found.plans){
    notes=E.plan(notes,c.id,plan.id,all);
    player.islandDiscovery=notes;
    const card=ctx.snsProposalPages().find(p=>p.ref.id===c.id);
    const {ref,img,cap}=card;
    A.equal(ref.planId,plan.id);
    const before=JSON.stringify(ctx.snsData());
    A.equal(ctx.addMyPost(cap,img+"?",ref),null);
    A.equal(ctx.addMyPost(cap,img,{...ref,planId:"__proto__"}),null);
    saved=false;
    A.equal(ctx.addMyPost(cap,img,ref),null);
    saved=true;
    A.equal(JSON.stringify(ctx.snsData()),before);
    if(old){
      A.equal(ctx.addMyPost(cap,old.img,old.subject),null);
      A.equal(ctx.myPostReplies(old)[0].back,old.replies[0].back);
    }
    old=ctx.addMyPost(cap,img,ref);
    A.ok(old);
    const answer=ctx.myPostReplies(JSON.parse(JSON.stringify(old)))[0];
    A.equal(answer.back,card.reply.back);
    A.equal(ctx.myPostReplies({...old,img:"?"}).length,0);
    letters.add(answer.back);
  }
}
A.equal(letters.size,24);
A.equal(ctx.snsProposalPages().length,12);
A.equal(ctx.snsData().postCount,24);
A.equal(player.coins,323);
console.log("Island fieldwork: 10 interactions, 23 photos, 24 proposals and replies.");
