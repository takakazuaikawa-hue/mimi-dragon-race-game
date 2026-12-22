// node tools/play_journey_returns.cjs http://127.0.0.1:8797
// ローカル試遊。第２話の直後を作り、空腹で席を離れる場合と市場で撮る場合を試す。
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const here=new URL("/index.html",process.argv[2]||"http://127.0.0.1:8797");
assert(here.protocol==="http:"&&["127.0.0.1","localhost"].includes(here.hostname));
(async()=>{
  const browser=await chromium.launch({args:["--mute-audio","--enable-unsafe-swiftshader"]});
  try{
    const p=await browser.newPage({viewport:{width:360,height:762},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    const at=s=>p.locator(s).first(),tap=s=>at(s).tap(),visible=s=>at(s).waitFor({state:"visible"});
    const errors=[];
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,180));});
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(22000);
    const fit=async(selector="body")=>{
      const overflow=await p.evaluate(selector=>[...document.querySelectorAll(selector)].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+2).map(n=>n.className),selector);
      assert.deepEqual(overflow,[]);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    };
    const filled=()=>p.evaluate(()=>[state.player.completedRaces,state.player.coins,state.player.hunger]);
    await p.goto(here.href,{waitUntil:"domcontentloaded",timeout:90000});
    await p.getByText("タップして旅をはじめる",{exact:true}).first().tap();
    await tap(".ff-exit");await p.waitForFunction(()=>Dialogue.isOpen());await p.keyboard.press("Escape");await p.waitForFunction(()=>!Dialogue.isOpen());await p.evaluate(()=>renderHome());
    await p.evaluate(()=>{
      const owner=state.player;
      Object.assign(owner,{completedRaces:3,coins:1900,wins:1,rank:2,hunger:0});
      Object.assign(owner.flags,{_chapter_intro_1:true,_chapter_intro_2:true,_chapter_read_race_2:3});
      renderRaceDetail(RACES[0]);
    });
    await visible(".mi-runner");
    const pair=await p.evaluate(()=>MizuPaper.pair(state.current,true));
    assert.equal(pair.length,2);
    await tap(".bd-cs[data-term=mid]");
    const compared=()=>p.locator(".rcp-scene button").evaluateAll(ns=>ns.map(n=>n.dataset.id));
    assert.deepEqual(await compared(),pair);
    await tap(".rcp-keep");
    await tap(".mi-sectors button:nth-child(3)");
    await tap(".mi-runner:nth-child(2)");
    await tap(".mi-to-slip");
    await tap(".bet-tabs button[data-type=wide]");
    await tap(".bet-pick-card:nth-child(1) .bp-pick");
    await tap(".bet-pick-card:nth-child(4) .bp-pick");
    const picks=await p.evaluate(()=>{
      const c=state.current;
      window.heldComparison=[c.race,c.oddsResult,c.trialForms,c.watchSection,c.mizuSheet,c.mizuSheet.tested];
      return c.bet.selections;
    });
    assert.equal(picks.length,2);
    await tap(".hungry-cta");
    await tap(".jl-lunch-pick");
    await tap(".meal-pop .navpop-go");
    await tap(".meal-go-race");
    await visible(".mi-runner[aria-pressed=true]");
    const funds=await filled();assert.equal(funds[0],3);assert(funds[1]<1900&&funds[2]>0);
    const resumed=await p.evaluate(()=>{
      const c=state.current;
      return [[c.race,c.oddsResult,c.trialForms,c.watchSection,c.mizuSheet,c.mizuSheet.tested].every((x,i)=>x===heldComparison[i]),c.bet.selections,MizuPaper.pair(c)];
    });
    assert.deepEqual(resumed,[true,picks,pair.slice().reverse()]);
    await fit(".mi-sheet,.mi-reply");
    console.log("PASS",funds,"same market, forms, pair, sectors and ticket after a meal");
    await tap(".bd-cs[data-term=mid]");await tap(".rcp-reset");
    await tap("#bet-confirm");await tap(".bcf-chip[data-r=data]");await tap(".bcf-go");
    const watch=".rc-camera-choices [data-view=watch]";
    await at(watch).waitFor({state:"visible",timeout:130000});
    assert.equal(await at(watch).innerText(),"丸を追う");
    for(const id of [pair[1],pair[0]]){
      await tap(watch);
      const actual=await p.evaluate(id=>[document.querySelector(".rc-camera-choices [data-view=watch]").innerText,commentaryName(id),state.current.bet.selections],id);
      assert(actual[0].includes(actual[1]));assert.deepEqual(actual[2],picks);
    }
    await p.getByText("結果を見る",{exact:false}).first().tap({timeout:240000});
    await visible(".mi-verdict");
    const settled=await filled();
    assert.equal(settled[0],4);
    assert.deepEqual(await p.evaluate(()=>[state.player.firstComparison.runner,state.player.firstComparison.rival]),pair.slice().reverse());
    console.log("PASS","watch circled pair without changing the purchased ticket");
    await p.evaluate(()=>kmGotoSpot("market",{deferGift:true}));
    await tap(".kmr-tap");
    const visits=()=>p.evaluate(()=>state.player.kurashi.visits.market);
    const count=await visits();
    const openCamera=async()=>{
      await tap(".kmh-other");await tap(".jl-tabs [data-page=pages]");
      await tap(".jl-row:has-text('写真を撮る')");
      await visible(".pg-thumb");
      assert.equal(await visits(),count);
      assert.match(await at(".pg-h").innerText(),/霧待ち市場/);
    };
    await openCamera();
    await tap(".pg-thumb:nth-child(2)");await tap(".pg-shot");
    await p.getByText("写真を残す",{exact:true}).first().tap();
    await visible(".km-open-shot");
    for(const [width,height] of [[320,568],[390,844],[470,880],[1280,800],[360,762]]){
      await p.setViewportSize({width,height});
      await fit(".kmh-bar,.kmh-other,.km-local-menu,.km-roll,.km-open-shot");
    }
    assert.equal(await p.locator(".kmh-other:visible,.topback .jl-open:visible").count(),1);
    assert.doesNotMatch(await at(".km-gourmet").innerText(),/投稿/);
    await tap(".km-open-shot");
    assert.match(await at(".km-viewer-cap").innerText(),/寄り/);
    await tap(".km-vbtn--visit");
    assert.equal(await visits(),count);
    await openCamera();await tap(".pg-x");
    assert.deepEqual(await filled(),settled);
    assert.deepEqual(errors,[]);
    console.log("PASS","same shop, own photograph, no extra arrival, phone still locked, mobile and desktop");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
