'use strict';
// node tools/play_rondo_survey.cjs http://127.0.0.1:8797
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {observe}=require('./play_rondo_ruins.cjs');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=ruins',process.argv[2]||'http://127.0.0.1:8797');
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
async function audio(browser,reverse,muted){
  const page=await browser.newPage();
  await page.evaluate(()=>{window.AudioContext=class extends OfflineAudioContext{constructor(){super(2,48000,48000)}}});
  await page.addScriptTag({path:require.resolve('../js/sfx.js')});
  const result=await page.evaluate(async({reverse,muted})=>{
    const ctx=Sfx.context();
    if(muted)Sfx.setMuted(true);
    Sfx.rondoPass(true,reverse,0);
    const out=await ctx.startRendering();
    return [0,1].map(i=>{
      const wave=out.getChannelData(i);
      const rms=(a,b)=>Math.sqrt(wave.slice(a,b).reduce((sum,x)=>sum+x*x,0)/(b-a));
      return [rms(480,4560),rms(10800,14900),rms(28800,48000)];
    });
  },{reverse,muted});
  await page.close();
  if(muted)assert(result.flat().every(v=>v===0));
  else{
    const [first,second]=reverse?result.reverse():result;
    assert(first[0]>second[0]*1.4&&second[1]>first[1]*1.4);
    assert(first[2]===0&&second[2]===0);
  }
}
(async()=>{
  const browser=await chromium.launch();
  try{
    await audio(browser,false,false);await audio(browser,true,false);await audio(browser,false,true);
    console.log('Rondo pass stereo, decay and mute OK');
    const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('.rd-entry');await observe(page);
    await page.locator('.rd-entry .ro-primary').tap();
    const at=y=>page.evaluate(y=>tilePosition(RondoRuins.at(4,y)),y);
    const start=await page.evaluate(()=>JSON.stringify(observed()));
    await page.locator('.ro-help').tap();
    assert.equal(await page.locator('.rd-symbols button').count(),7);
    assert(await page.locator('.ro-main').evaluate(n=>n.inert));
    await page.locator('[data-sign=note]').tap();
    assert.match(await page.locator('.rd-sign-caption').innerText(),/スケッチ/);
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Escape');
    await page.locator('.ro-info').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>JSON.stringify(observed())),start);
    await page.locator('.ro-help').tap();
    await page.locator('.rd-test-path').tap();
    assert.match(await page.locator('.rd-plan button').first().innerText(),/4歩/);
    await page.locator('.rd-plan button').last().tap();
    assert.equal(await page.evaluate(()=>JSON.stringify(observed())),start);
    await page.touchscreen.tap(...await at(7));
    await page.waitForFunction(()=>observed().steps===4&&!document.querySelector('.rd-predict').disabled);
    const snapshot=()=>page.evaluate(()=>JSON.stringify(observed()));
    const first=await snapshot();
    await page.keyboard.press('p');await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowUp');
    const send=page.locator('.rd-plan button').first();
    assert(await send.isDisabled());
    await page.keyboard.press('Space');
    assert(await send.isEnabled());
    await page.keyboard.press('p');
    assert.equal(await snapshot(),first);
    await page.mouse.move(...await at(7));await page.mouse.down();
    await page.mouse.move(...await at(5),{steps:9});await page.mouse.up();
    assert.match(await page.locator('.rd-say').innerText(),/2歩目/);
    assert(await send.isDisabled());
    await page.locator('.rd-plan button').nth(1).tap();
    assert.equal(await snapshot(),first);
    assert(await send.isEnabled());
    await send.tap();
    await page.waitForFunction(()=>observed().steps===7&&!document.querySelector('.rd-predict').disabled);
    assert.deepEqual(await page.evaluate(()=>[observed().hp,observed().room.player]),[6,49]);
    // Jump instead of waiting. A tap on row 5 would hit the runner on turn 6.
    await page.locator('.ro-exit').tap();
    await page.locator('.rd-leave .ro-sub').tap();
    await page.locator('.sa-pin[data-id=rondo]').tap();
    await page.locator('.sa-depart[data-event=rondo]').tap();
    await page.waitForSelector('.rd-entry');
    await page.locator('.rd-entry .ro-primary').tap();
    await page.touchscreen.tap(...await at(7));
    await page.waitForFunction(()=>observed().steps===4&&!document.querySelector('.rd-predict').disabled);
    const original=await snapshot();
    for(const k of ['p','ArrowUp','ArrowUp','f','ArrowUp','Enter'])await page.keyboard.press(k);
    assert(await send.isEnabled());
    assert.match(await page.locator('.rd-say').innerText(),/風 [23]/);
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Space');
    await page.locator('.rd-leap').tap();
    await page.touchscreen.tap(...await at(5));
    assert.match(await page.locator('.rd-say').innerText(),/追い風/);
    assert.equal(await snapshot(),original);
    await send.tap();
    await page.waitForFunction(()=>observed().steps===7&&!document.querySelector('.rd-predict').disabled);
    assert.deepEqual(await page.evaluate(()=>[observed().hp,observed().room.player,observed().wind,observed().rides]),[6,49,3,1]);
    await page.locator('.ro-exit').tap();
    await page.locator('.rd-leave .ro-sub').tap();
    await page.locator('.sa-pin[data-id=rondo]').tap();
    await page.locator('.sa-depart[data-event=rondo]').tap();
    await page.locator('.rd-entry .ro-primary').tap();
    await page.touchscreen.tap(...await at(7));
    await page.waitForFunction(()=>observed().steps===4&&!document.querySelector('.rd-predict').disabled);
    // 中庭の (4,4) は遠征によって水か壁。固定の (3,5) へも二歩目で同じ石竜が通る。
    const stopAt=await page.evaluate(()=>tilePosition(RondoRuins.at(3,5)));
    await page.touchscreen.tap(...stopAt);
    // 行きたい所でいったん止まり、追い風に乗れるときだけ緑の矢印も出る。
    await page.waitForFunction(()=>{
      const msg=document.querySelector('.rd-say');
      return msg?.classList.contains('rd-warn')||msg?.textContent.includes('緑の矢印');
    });
    assert.equal(await page.evaluate(()=>observed().steps),5);
    const saved=await snapshot();
    await page.locator('.rd-predict').tap();
    assert(await send.isDisabled());
    assert.match(await page.locator('.rd-say').innerText(),/1歩目/);
    await page.locator('.rd-plan button').nth(1).tap();
    assert(await send.isEnabled());
    assert.equal(await snapshot(),saved);
    await send.tap();
    await page.waitForFunction(()=>observed().steps===8&&!document.querySelector('.rd-predict').disabled,null,{timeout:5000});
    assert.deepEqual(await page.evaluate(()=>[observed().hp,observed().room.player]),[6,48]);
    assert.deepEqual(errors,[]);
    console.log('Draw, cancel, adjust start, execute, jump and replan a stopped route OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
