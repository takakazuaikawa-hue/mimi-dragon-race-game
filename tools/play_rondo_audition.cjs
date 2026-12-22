'use strict';
// 第１層の太陽から二歩。実際の入力で試走を巻き戻し、危険の手前から飛んで本番と比べる。
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {observe}=require('./play_rondo_ruins.cjs');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=ruins',process.argv[2]||'http://127.0.0.1:8797');
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const el=s=>p.locator(s),tap=s=>el(s).tap(),errors=[];
    const tile=async i=>p.touchscreen.tap(...await p.evaluate(j=>tilePosition(j),i));
    const state=()=>p.evaluate(()=>JSON.stringify(observed()));
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await el('.rd-entry').waitFor();
    await observe(p);
    await tap('.rd-entry .ro-primary');
    await el('.rd-surface').waitFor();
    const start=await state();
    await tap('.rd-predict');await tile(67);
    const go=el('.rd-plan .ro-primary');
    assert.match(await go.innerText(),/4歩/);
    await tap('.rd-leap');assert.match(await el('.rd-say').innerText(),/点線/);
    await tap('.rd-leap');assert.match(await go.innerText(),/4歩/);
    await tap('.rd-leap');await tile(67);assert.match(await go.innerText(),/2歩/);
    assert.match(await el('.rd-say').innerText(),/2歩の近道/);
    await tap('.rd-plan button:last-child');
    assert.equal(await state(),start);
    await tile(67);
    await p.waitForFunction(()=>observed().steps===4&&!document.querySelector('.rd-predict').disabled);
    const base=await state();
    await tap('.rd-outlook .rd-route:first-of-type');
    await tap('.rd-roll');
    await p.waitForFunction(()=>document.querySelector('.rd-say').innerText.includes('石竜とぶつかった'));
    assert.match(await el('.rd-hp').innerText(),/6 → 5/);
    assert.equal(await state(),base);
    await el('.rd-seek').focus();
    await p.keyboard.press('Home');
    assert.match(await el('.rd-hp').innerText(),/6 \/ 6/);
    await p.keyboard.press('ArrowRight');
    assert.match(await el('.rd-counter').innerText(),/^1 /);
    for(const [width,height] of [[568,320],[320,640],[844,390],[390,844]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      for(const s of ['.rd-roll','.rd-seek','.rd-leap','.rd-plan button:last-child']){
        assert(await el(s).evaluate(b=>{
          const r=b.getBoundingClientRect();
          return r.width>=30&&r.left>=0&&r.right<=innerWidth+1&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }),width+' '+s);
      }
    }
    await p.keyboard.press('End');
    await tap('.rd-plan button:nth-child(2)');
    assert(!await el('.rd-plan .ro-primary').isDisabled());
    await el('.rd-seek').focus();
    await p.keyboard.press('End');
    assert.equal(await state(),base);
    await tap('.rd-plan button:nth-child(2)');
    for(let j=0;j<3;j++)await tap('.rd-plan button:nth-child(2)');
    await el('.rd-seek').focus();
    await p.keyboard.press('End');
    assert.match(await el('.rd-say').innerText(),/石竜とぶつかった/);
    await tap('.rd-leap');
    // 40 は任意配置の岩や水になることがある。同じ二歩の飛行を、直線が塞がれた中庭でも確かめる。
    const landing=await p.evaluate(()=>{
      const q=RondoRuins.survey(observed(),[58],0,[],true);
      return [40,39,41,31,48,50,57,59].find(i=>q.launch.targets.includes(i));
    });
    assert(Number.isInteger(landing));
    await tile(landing);
    await el('.rd-seek').focus();
    await p.keyboard.press('End');
    assert.match(await el('.rd-say').innerText(),/飛ぶ/);
    assert.equal(await state(),base);
    await tap('.rd-plan .ro-primary');
    await p.waitForFunction(()=>observed().steps===6&&!document.querySelector('.rd-predict').disabled);
    assert.deepEqual(await p.evaluate(()=>[observed().room.player,observed().hp]),[landing,6]);
    await p.keyboard.press('2');
    await tap('.rd-roll');
    await p.keyboard.press('Escape');
    await el('.rd-leave').waitFor();
    await tap('.rd-leave .ro-primary');
    await p.waitForTimeout(700);
    assert.equal(await p.evaluate(()=>observed().steps),6);
    assert.deepEqual(errors,[]);
    console.log('試走と巻き戻し・待ち時間・衝突直前の飛行・実走・試走中の帰還確認 OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
