// node tools/play_island_studies.cjs http://127.0.0.1:8797
// ローカル専用。写真を持っている検証用の手帖で、現地写真・実際の画面・保存の往復を試す。
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const here=new URL("/index.html",process.argv[2]||"http://127.0.0.1:8797");
assert(here.protocol==="http:"&&["127.0.0.1","localhost"].includes(here.hostname));
(async()=>{
  const browser=await chromium.launch({args:["--mute-audio","--enable-unsafe-swiftshader"]});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    p.setDefaultTimeout(15000);
    const at=s=>p.locator(s).first(),tap=s=>at(s).tap();
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,170));});
    await p.goto(here.href,{waitUntil:"domcontentloaded",timeout:90000});
    await p.getByText("タップして旅をはじめる",{exact:true}).first().tap();
    await tap(".ff-exit");await p.waitForFunction(()=>Dialogue.isOpen());await p.keyboard.press("Escape");await p.waitForFunction(()=>!Dialogue.isOpen());await p.evaluate(()=>renderHome());
    const visits=await p.evaluate(()=>{
      const owner=state.player;
      Object.assign(owner,{completedRaces:5,coins:703,wins:1,rank:2,hunger:35,assetsPeak:110000000});
      Object.assign(owner.flags,{_chapter_intro_1:true,_chapter_intro_2:true,_chapter_intro_3:true,_chapter_intro_4:true,_livingCelebratedLv:1});
      for(const m of MEALS.slice(0,17))mealData().eaten[m.id]=1;
      mealData().eaten.t_kakigori=1;
      const ids=Object.keys(KONRON_SPOTS).filter(id=>_kmSpotOpen(KONRON_SPOTS[id])&&_kmHiddenQuiet(id));
      const ctx=spot=>({enabled:true,openSpots:ids,currentSpotId:spot});
      const D=IslandDiscovery;
      let journal=D.normalize({});
      for(const id of ids)for(const o of D.getView(journal,ctx(id)).observations)journal=D.observe(journal,o.id,ctx(id));
      owner.islandDiscovery=journal;
      const cases=D.getView(journal,ctx("market")).cases;
      return cases.flatMap(c=>c.hypotheses.filter(h=>IslandDiscoveryStories.studies[c.id+"."+h.id]).map(h=>[c.id,h.id,h.spotId]));
    });
    assert.equal(visits.length,24);
    const cdp=await p.context().newCDPSession(p);
    async function drag(from,to){
      const pos=async s=>{const b=await at(s).boundingBox();return {x:b.x+b.width*.5,y:b.y+b.height*.5};};
      const a=await pos(from),b=await pos(to);
      const point=(type,r)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:r?[r]:[]});
      await point("touchStart",a);
      for(let i=1;i<=6;i++)await point("touchMove",{x:a.x+(b.x-a.x)*i/6,y:a.y+(b.y-a.y)*i/6});
      await point("touchEnd");
    }
    const answers=new Set();
    for(const [i,visit] of visits.entries()){
      const [id,hyp,spot]=visit;
      if(i%6===0){
        const [width,height]=[[390,844],[320,568],[360,730],[1280,900]][i/6];
        await p.setViewportSize({width,height});
      }
      // 最初は目次の案件から、残りは場所を選んだ直後から調べる。
      await p.evaluate(([i,id,hyp,spot])=>{
        if(!i){renderIslandDiscovery(id);return;}
        const data=state.player.islandDiscovery;
        const ctx={enabled:true,openSpots:Object.keys(KONRON_SPOTS)};
        const evidence=IslandDiscovery.getView(data,ctx).cases.find(c=>c.id===id).evidence;
        state.player.islandDiscovery=IslandDiscovery.propose(data,id,hyp,evidence.map(e=>e.id),ctx);
        kmGotoSpot(spot,{inspectionId:id,deferGift:true,quiet:true});
      },[i,...visit]);
      if(i===0){
        await tap("[data-hypothesis="+hyp+"]");
        await tap("[data-inspect-here="+id+"]");
        await tap(".kmr-tap");
      }
      const area='.id-inspection[data-case="'+id+'"] .fl-pair';
      const cells=area+" .fl-sample";
      await at(area).waitFor({state:"visible"});
      assert.equal(await p.locator(cells).count(),2);
      assert.equal(await at(area+" .fl-check").innerText(),"");
      if(!i){
        await at(".kmr").waitFor({state:"detached"});
        await at(area).evaluate(n=>n.scrollIntoView({block:"center",behavior:"instant"}));
        await p.waitForTimeout(450);
        await drag(cells,area+" .fl-field");
      }else await tap(cells);
      await at(area+" .fl-check:not(:empty)").waitFor();
      answers.add(await at(area+" .fl-check").innerText());
      const slider=at(area+" .fl-compare");
      await slider.focus();await p.keyboard.press("End");assert.equal(await slider.inputValue(),"100");
      await p.keyboard.press("Home");assert.equal(await slider.inputValue(),"0");
      await p.locator(cells).nth(1).tap();
      answers.add(await at(area+" .fl-check").innerText());
      assert.equal(await p.locator(cells+".fl-tried").count(),2);
      assert.deepEqual(await at(area).evaluate(n=>[n.scrollWidth<=n.clientWidth+1,document.documentElement.scrollWidth<=innerWidth+1]),[true,true]);
      await tap(area+" .fl-back");
      await tap('[data-checked="'+hyp+'"] summary');
      assert.equal(await p.locator('[data-checked="'+hyp+'"] p').count(),2);
      if(!i){
        await tap('[data-tested="'+hyp+'"]');
        await at(area+" .fl-checked, "+area+".fl-checked").waitFor();
        assert.equal(await p.locator(cells+".fl-tried").count(),2);
      }
    }
    assert.equal(answers.size,48);
    const account=()=>p.evaluate(()=>{const d=IslandDiscovery.normalize(state.player.islandDiscovery);
      return [state.player.coins,state.player.hunger,state.player.completedRaces,Object.values(d.attempts).flat().length,
        Object.keys(d.findings).length, d.evidence.length];});
    assert.deepEqual(await account(),[703,35,5,48,0,23]);
    await p.reload({waitUntil:"domcontentloaded",timeout:90000});
    await p.getByText("タップして旅をはじめる",{exact:true}).first().tap();
    assert.deepEqual(await account(),[703,35,5,48,0,23]);
    assert.deepEqual(errors,[]);
    console.log("PASS　別の見立て24件、48の試し方、写真を重ねる・再訪・再起動、発見の誤付与なし");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
