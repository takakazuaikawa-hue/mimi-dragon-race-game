'use strict';
// Local test with touch and keyboard. The same live chamber survives rotations.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {observe}=require('./play_rondo_ruins.cjs');
(async()=>{
  const url=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=ruins',process.argv[2]||'http://127.0.0.1:8797');
  assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:1280,height:800},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))errors.push(r.url())});
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('.rd-entry');
    if(process.argv.includes('--note'))await p.evaluate(()=>{
      const make=RondoRuins.create;
      RondoRuins.create=(_, ...args)=>make(13,...args);
    });
    await observe(p);
    await p.locator('.rd-entry .ro-primary').tap();
    await p.waitForSelector('.rd-surface');
    const snapshot=()=>p.evaluate(()=>JSON.stringify(observed()));
    const first=await snapshot();
    for(const [width,height] of [[568,320],[667,375],[740,590],[800,1060],[1024,768],[320,568],[390,844],[1280,800]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const check=await p.evaluate(()=>{
        const a=document.querySelector('.rd-terrain').getBoundingClientRect();
        const b=document.querySelector('.rd-surface').getBoundingClientRect();
        const bar=document.querySelector('.rd-bar').getBoundingClientRect();
        const sides=document.querySelector('.rd-outlook').getBoundingClientRect();
        const misses=[];
        for(let i=0;i<RondoRuins.N;i++){
          if(!RondoRuins.open(observed().room,i))continue;
          const n=document.elementFromPoint(...tilePosition(i));
          if(!n?.classList.contains('rd-surface'))misses.push(i);
        }
        return {same:a.x===b.x&&a.y===b.y&&a.width===b.width&&a.height===b.height,
          w:b.width,h:b.height,buttonsFit:bar.bottom<=innerHeight+1&&bar.right<=innerWidth+1,side:sides.width,misses};
      });
      assert(check.same&&check.buttonsFit&&check.w>196&&check.h>250,JSON.stringify([width,height,check]));
      assert.deepEqual(check.misses,[],JSON.stringify([width,height,check.misses]));
      if(width===1280)assert(check.side>320&&check.w>=560);
      assert.equal(await snapshot(),first);
    }
    await p.touchscreen.tap(...await p.evaluate(()=>tilePosition(observed().room.gem[0])));
    await p.locator('.rd-route:enabled').first().waitFor();
    const snapshot4=await snapshot();
    const open=p.locator('.rd-route').first();
    await open.tap();
    const run=p.locator('.rd-plan button').first();
    assert(await run.isDisabled());
    await p.locator('.rd-plan button').nth(1).tap();
    assert(await run.isEnabled());
    const label=await run.innerText();
    await p.locator('.rd-route').last().tap();
    assert(await run.isDisabled());
    await p.keyboard.press('1');
    assert.equal(await run.innerText(),label);
    assert(await run.isEnabled());
    await p.setViewportSize({width:390,height:844});
    await p.locator('.rd-route').last().tap();
    assert(await run.isDisabled());
    await open.tap();
    assert.equal(await run.innerText(),label);
    await p.keyboard.press('p');
    await p.setViewportSize({width:320,height:568});
    await p.locator('.rd-bar button').last().tap();
    await p.locator('.rd-itinerary').first().tap();
    assert(await run.isDisabled());
    await p.locator('.rd-plan button').nth(1).tap();
    assert.equal(await run.innerText(),label);
    await p.setViewportSize({width:1280,height:800});
    assert.equal(await snapshot(),snapshot4);
    const writing=label.includes('取材');
    if(process.argv.includes('--note'))assert(writing,label);
    await run.tap();
    if(writing){
      const resume=p.locator('.rd-predict:enabled').filter({hasText:'続き'});
      await resume.tap({timeout:12000});
      assert(await run.isEnabled());
      const at=await p.evaluate(()=>observed().room.turn);
      await run.tap();
      await p.waitForFunction(at=>observed().room.turn>at,at);
      console.log('取材のあとの道を再開',at);
    }
    await p.waitForSelector('.rd-choice');
    assert(await p.locator('.rd-stage').evaluate(n=>n.inert));
    assert.equal(await p.locator('.rd-choice-item').count(),3);
    await p.locator('.rd-choice-item').first().tap();
    await p.waitForFunction(()=>observed().depth===2);
    assert(!await p.locator('.rd-stage').evaluate(n=>n.inert));
    assert.equal(await p.locator('.rd-road .rd-visited').count(),1);
    await p.keyboard.press('Escape');
    await p.locator('.rd-leave .ro-sub').tap();
    await p.waitForSelector('.ro-window',{state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('Eight sizes, floor alignment, all reachable tile centers, door preview, gift and return OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
