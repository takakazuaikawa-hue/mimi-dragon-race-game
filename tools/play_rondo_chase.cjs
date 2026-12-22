'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {observe}=require('./play_rondo_ruins.cjs');
(async()=>{
 const url=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=ruins',process.argv[2]||'http://127.0.0.1:8797');
 assert.equal(url.hostname,'127.0.0.1');
 const b=await chromium.launch();
 try{
  for(const keys of [false,true]){
   const p=await b.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:keys?'no-preference':'reduce'});
   p.setDefaultTimeout(12000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForSelector('.rd-entry');
   await observe(p);await p.locator('.rd-entry .ro-primary').tap();
   await p.waitForSelector('.rd-surface');
   const tap=async i=>p.touchscreen.tap(...await p.evaluate(n=>tilePosition(n),i));
   if(keys){
    await p.locator('.ro-exit').tap();
    await p.locator('.rd-leave .ro-sub').tap();
    await p.locator('.sa-pin[data-id=rondo]').tap();
    await p.locator('.sa-depart[data-event=rondo]').tap();
    await p.locator('.rd-entry .ro-primary').tap();
    await p.waitForSelector('.rd-surface');
   }
   const [gem,door]=await p.evaluate(()=>[observed().room.gem[0],observed().room.doors[0]]);
   if(keys)await p.locator('.rd-route').first().tap();
   else{
   await tap(gem);
   await p.waitForFunction(()=>RondoRuins.unlocked(observed().room)&&!document.querySelector('.rd-fly').disabled);
   await tap(door);
   }
   await p.waitForFunction(()=>document.querySelector('.rd-say').textContent.includes('緑の矢印'));
   const before=await p.evaluate(()=>{
    const r=observed(),s=r.room,a=RondoRuins.chase(r,RondoRuins.path(s,s.player,s.doors[0])[0]);
    return {t:r.steps,hp:r.hp,wind:r.wind,tiles:a.map(q=>q.i)};
   });
   assert.equal(before.t,5);assert(before.tiles.length>1);
   if(process.argv[3]&&!keys){await p.waitForTimeout(350);await p.screenshot({path:process.argv[3]})}
   if(keys){await p.keyboard.press('r');await p.keyboard.press('Enter')}
   else{
    const points=await p.evaluate(ids=>ids.map(tilePosition),before.tiles);
    await p.mouse.move(...points[0]);await p.mouse.down();
    await p.mouse.move(5,8);await p.mouse.up();
    assert.equal(await p.evaluate(()=>observed().steps),before.t);
    await p.mouse.move(...points[0]);await p.mouse.down();
    await p.mouse.move(...points.at(-1),{steps:8});
    assert.match(await p.locator('.rd-say').innerText(),/左門.*右門/);
    await p.mouse.up();
   }
   await p.waitForFunction(()=>observed().rides===1&&!document.querySelector('.rd-fly').disabled);
   const after=await p.evaluate(()=>{const r=observed();return [r.steps,r.hp,r.wind,r.room.player]});
   assert.deepEqual(after,[before.t+2,before.hp,before.wind,keys?before.tiles[0]:before.tiles.at(-1)]);
   assert.deepEqual(errors,[]);console.log('PASS',keys?'key':'drag',before,after);await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
