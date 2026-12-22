'use strict';
// 保存失敗時の再試行と、別データに切り替わった時の破棄。ローカルの隔離した試遊だけ。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=ruins',process.argv[2]||'http://127.0.0.1:8797');
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:375,height:762},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const tap=s=>p.locator(s).tap(),wait=s=>p.locator(s).waitFor();
    const trip=()=>p.evaluate(()=>JSON.stringify(state.player.rondoTrip));
    async function fail(){
      await p.evaluate(()=>{
        if(!chapter5Preview)throw Error('preview only');
        window.origGame=window.saveGame;window.saveGame=()=>false;
      });
    }
    async function retry(){
      await wait('.ro-notice');
      assert(await p.evaluate(()=>document.querySelector('.ro-main').inert&&document.querySelector('.ro-bar').inert&&document.activeElement.closest('.ro-notice')!==null));
      await p.keyboard.press('Escape');
      await tap('.ro-notice .ro-primary');
      await wait('.ro-notice');
      await p.evaluate(()=>{window.saveGame=window.origGame});
      await tap('.ro-notice .ro-primary');
      await p.locator('.ro-notice').waitFor({state:'hidden'});
    }
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await wait('.rd-entry');
    const before=await trip();
    await fail();await tap('.rd-entry .ro-primary');
    await wait('.ro-notice');assert.equal(await trip(),before);
    await retry();await wait('.rd-surface');
    assert.equal(JSON.parse(await trip()).ruins.attempts,1);
    await tap('.ro-exit');await fail();await tap('.rd-leave .ro-sub');
    await retry();
    await p.locator('.ro-window').waitFor({state:'detached'});
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY)).player.rondoTrip.ruins.attempts),1);
    await p.evaluate(()=>RondoUI.open('ruins'));
    await wait('.rd-entry');
    await p.evaluate(()=>{state.player.rondoTrip.ruins.attempts=9});
    await tap('.rd-entry .ro-primary');
    await wait('.ro-notice');
    assert.equal(await p.locator('.ro-notice .ro-primary').count(),0);
    await tap('.ro-notice .ro-sub');
    assert.equal(JSON.parse(await trip()).ruins.attempts,9);
    assert.deepEqual(errors,[]);
    console.log('開始・帰還での保存失敗、入力遮断、二回目の失敗から復帰、変更済み記録の保護 OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
