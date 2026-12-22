// node tools/play_field_journey.cjs http://127.0.0.1:8797
// 八頭の取材。試遊専用セーブに、実際に撮れた七頭の経路だけを置く。
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const here=new URL("/index.html?chapter5preview=1&island=1&new=1&works=1",process.argv[2]||"http://127.0.0.1:8797");
assert.equal(here.hostname,"127.0.0.1");
const films={
  fugaku:[0,3,92,29,30,23,16],
  yomi:[1,1,53,54,55,54,47,47,40,41,34,27,80],
  raiou:[0,1,45,46,39,32,408,15,8,15,16,17,16,16,17,18,11],
  souten:[1,3,45,46,39,38,37,30,23,23,16,9],
  glaze:[0,3,316,135,23,16],
  goka:[1,3,45,307,416,24,24,24,17],
  phenix:[2,3,373,136,17]
};
(async()=>{
  const browser=await chromium.launch({args:["--mute-audio"]});
  try{
    const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(12000);
    await p.goto(here.href,{waitUntil:"domcontentloaded",timeout:90000});
    await p.waitForSelector(".kw-board",{timeout:60000});
    const tap=s=>p.locator(s).first().tap();
    const track=()=>p.evaluate(()=>[state.player.coins,kmTourHere(),kmTourTrail().join(),kmTourVisits("kirimina"),state.player.completedRaces]);
    const set=async(missing=false)=>{
      await p.evaluate(({missing,films})=>{
        if(!window.chapter5Preview)throw Error("試遊用のみ");
        const p=state.player;
        Object.assign(p.shingan.festival.story,{reportStep:"atlas",welcome:false,pin:"stable"});
        for(const id of Object.keys(films)){
          if(missing&&["glaze","goka","phenix"].includes(id)){poroColEntry(id).scouted=false;continue;}
          Object.assign(poroColEntry(id),{scouted:!(missing&&id==="souten"),fieldTrip:films[id]});
          if(!ScoutField.read(p,id)?.trail.at(-1).reached)throw Error(id);
        }
        (p.kurashi||={}).here="kirimina";
        saveGame();kmGotoSpot("kirimina",{quiet:true});
      },{missing,films});
    };
    await set(true);
    const start=await track();
    await tap(".am-near");
    assert.match(await p.locator(".stalk-quit").innerText(),/霧港/);
    await tap(".stalk-quit");
    assert.deepEqual(await track(),start);
    await tap(".am-near");
    await p.evaluate(()=>{
      const visit=ScoutField.read(state.player,"souten");
      const before=_stalk;
      _stalk={...visit.trail.at(-1),returnTo:before.returnTo,film:poroColEntry("souten").fieldTrip,report:true,outing:false};
      _stalkReachHeart();
    });
    await p.waitForSelector(".stalk-talk");
    assert.match(await p.locator(".stalk-quit").innerText(),/霧港/);
    await tap(".stalk-quit");
    assert.deepEqual(await track(),start);
    assert(!await p.evaluate(()=>shinganScouted("souten")));
    for(const [width,height] of [[320,568],[390,844],[1280,720]]){
      await p.setViewportSize({width,height});
      await set();
      await tap(".am-portrait");
      await tap(".field-again");await tap(".stalk-quit");
      await p.waitForSelector(".field-book[open]");
      assert.equal(await p.locator('.field-stamp[aria-pressed="true"]').getAttribute("data-id"),"souten");
      assert.deepEqual(await track(),start);
      await tap(".field-extra");
      assert.match(await p.locator(".field-frame").innerText(),/八枚目の撮影係/);
      assert.equal(await p.locator(".field-extra").count(),0);
      assert(await p.evaluate(()=>{const b=document.querySelector(".field-book");return b.scrollWidth<=b.clientWidth+2}));
      await tap(".field-close");
      assert.deepEqual(await track(),start);
      assert.equal(await p.evaluate(()=>state.player.shingan.festival.story.reportStep),"atlas");
      await tap(".am-portrait");
      if(width===320){
        await p.evaluate(()=>{window.priorSave=saveGame;saveGame=()=>false;});
        await tap(".field-together");
        await p.waitForFunction(()=>document.querySelector(".field-together")?.textContent.includes("再試行"));
        assert.equal(await p.evaluate(()=>state.player.shingan.festival.story.reportStep),"atlas");
        await p.evaluate(()=>{saveGame=window.priorSave;});
      }
      await tap(".field-together");
      await p.waitForFunction(()=>state.ui.screen==="shingan"&&state.player.shingan.festival.story.reportStep==="welcome");
      assert.deepEqual(await track(),start);
      assert.equal(await p.evaluate(()=>ShinganOfficial.stableReady(state.player)),false);
    }
    assert.deepEqual(errors,[]);
    console.log("PASS 霧港→地図と声かけの両方から霧港、撮り直し→写真帳、ポロの一枚、保存失敗→八頭で集合 320/390/1280");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
