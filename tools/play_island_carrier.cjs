// node tools/play_island_carrier.cjs http://127.0.0.1:8797
// ローカル試遊。棚田の運び架を手入れし、代金の確定と市場までの往復を試す。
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

    await p.goto(here.href,{waitUntil:"domcontentloaded",timeout:90000});
    await p.getByText("タップして旅をはじめる",{exact:true}).first().tap();
    await tap(".ff-exit");await p.waitForFunction(()=>Dialogue.isOpen());await p.keyboard.press("Escape");await p.waitForFunction(()=>!Dialogue.isOpen());await p.evaluate(()=>renderHome());
    const D=require("../js/island_discovery.js");
    const c=currentSpotId=>({enabled:true,currentSpotId,openSpots:["market","tanada"],dragonLevel:0});
    const jars=D.observe(null,"water_jars",c("market")),fork=D.observe(jars,"water_fork",c("tanada"));
    const proposed=D.propose(fork,"water","upstream",["water_jars","water_fork"],c("tanada"));
    const finding=D.inspect(proposed,"water","trace",c("tanada"));
    await p.evaluate(finding=>{
      Object.assign(state.player,{completedRaces:4,coins:299,wins:1,rank:2,hunger:85,islandDiscovery:finding});
      Object.assign(state.player.flags,{_chapter_intro_1:true,_chapter_intro_2:true,_chapter_intro_3:true});
      kmGotoSpot("tanada",{care:true,deferGift:true});
    },finding);
    await tap(".kmr-tap");
    const balance=()=>p.evaluate(()=>[state.player.coins,IslandCare.paid(state.player),IslandCare.firstCup(state.player)?.id||null]);
    const viewport=async(width,height)=>{
      await p.setViewportSize({width,height});
      await at(".care-work").evaluate(n=>n.scrollIntoView({block:"center",behavior:"instant"}));
      await p.waitForFunction(()=>document.querySelector(".care-work img")?.naturalWidth===1122);
      await fit("body,.care-offer,.care-inspect");
    };
    await visible(".care-work");
    await viewport(320,568);
    assert(await at(".care-buy").isDisabled());
    await tap(".care-inspect");await visible(".is-fitted");
    await tap(".care-work");
    assert.deepEqual(await balance(),[299,false,null]);
    await p.evaluate(()=>{state.player.coins=920;_kmRenderPanel({directed:true})});
    const cdp=await p.context().newCDPSession(p);
    const drag=async(x,y,cancel=false)=>{
      const r=await at(".care-work").boundingBox();
      const touch=(type,u=0,v=0)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:/End|Cancel/.test(type)?[]:[{x:r.x+r.width*u,y:r.y+r.height*v,id:0}]});
      await touch("touchStart",.81,.84);
      for(let n=1;n<=10;n++)await touch("touchMove",.81+(x-.81)*n/10,.84+(y-.84)*n/10);
      await p.waitForSelector(".care-carrier.is-pulling",{timeout:3500});
      await touch(cancel?"touchCancel":"touchEnd");
      await p.waitForSelector(".is-pulling",{state:"detached",timeout:3500});
    };
    const fitted=()=>at(".care-carrier").evaluate(n=>n.classList.contains("is-fitted"));
    for(const [w,h] of [[320,568],[390,844],[1280,800]]){
      await viewport(w,h);
      await drag(.79,.30,true);assert.equal(await fitted(),false);
      await drag(.4,.68);assert.equal(await fitted(),false);
      await drag(.79,.30);assert.equal(await fitted(),true);
      await at(".care-work").press("Enter");assert.equal(await fitted(),false);
      const r=await at(".care-work").boundingBox();
      await p.touchscreen.tap(r.x+.8*r.width,r.y+.31*r.height);assert.equal(await fitted(),true);
      await tap(".care-inspect");
      assert.deepEqual(await balance(),[920,false,null]);
    }
    console.log("PASS", "299 coins, cancel and miss, drag and tap, keyboard, no extra cost");
    const fail=async selector=>{
      await p.evaluate(()=>{window.restoreCareSave=saveGame;saveGame=()=>false;});
      await tap(selector);await tap(".infopop .navpop-go");
      await p.evaluate(()=>{saveGame=window.restoreCareSave;delete window.restoreCareSave;});
    };
    await viewport(360,756);
    await fail(".care-buy");assert.deepEqual(await balance(),[920,false,null]);
    await tap(".care-buy");await tap(".is-repaired .care-inspect");
    assert.deepEqual(await balance(),[620,true,null]);
    const hereAgain=async()=>{
      await p.reload({waitUntil:"domcontentloaded",timeout:90000});
      await p.getByText("タップして旅をはじめる",{exact:true}).first().tap();
      await p.getByText("おでかけ",{exact:true}).first().tap();
      await tap(".kmh-here");
    };
    await hereAgain();
    await visible(".is-repaired");await tap(".care-buy");await tap(".kmr-tap");
    await fail(".care-pick.steam");assert.deepEqual(await balance(),[620,true,null]);
    await tap(".care-pick.ice");await tap(".care-market .care-buy");
    await visible(".meal-water-stand.ice");
    assert.match(await at(".meal-buy").innerText(),/85 → 100/);
    await tap(".navpop-cancel");
    assert.deepEqual(await balance(),[620,true,"ice"]);
    await hereAgain();
    await tap(".care-market .care-buy");await visible(".meal-water-stand.ice");
    assert.equal(await p.locator(".care-pick").count(),0);
    assert.deepEqual(await balance(),[620,true,"ice"]);
    await fit("body,.care-market,.meal-buy");
    assert.deepEqual(errors,[]);
    console.log("PASS", "rollback on save failure, market, one first cup, memory after reload");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
