'use strict';
// 第５話の下見を実際に押す。試しただけの写真や待ち時間を取材結果に混ぜない。
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const u=new URL('/index.html?chapter5preview=1&island=1&new=1&works=1',process.argv[2]||'http://127.0.0.1:8797');
 assert.equal(u.hostname,'127.0.0.1');
 const browser=await chromium.launch({args:['--mute-audio']});
 try{
  const errors=[];
  const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  await p.goto(u.href,{waitUntil:'domcontentloaded',timeout:150000});
  await p.waitForSelector('.kw-board',{timeout:60000});
  const tap=el=>p.locator(el).tap();
  const cell=(c,r)=>'.stalk-cell[data-c="'+c+'"][data-r="'+r+'"]';
  const actor=()=>p.evaluate(()=>[_stalk.turn,_stalk.alarm,_stalk.film.length,!!_stalk.glimpse,!!ScoutField.read(state.player,"yomi")]);
  const fit=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.stalk-foot>button,.guide5-draft>button,.guide5-prediction,.stalk-status,.guide5-tip')].filter(n=>{
    if(!n.offsetHeight)return false;
    const b=n.getBoundingClientRect();
    return b.right>innerWidth+1||b.left<0||n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+2;
  }).map(n=>n.className)),[]);
  const hud=()=>p.locator('.guide5-prediction').textContent();
  const fresh=[0,0,2,false,false];
  for(const [width,height] of [[320,568],[390,844],[1280,720]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>{
      if(!window.chapter5Preview||!shinganAllScouted())throw Error('試遊限定');
      delete poroColEntry("yomi").fieldTrip;
      ScoutField.revisit('yomi',()=>renderShinganRace());
      const n=STALK_LOOKOUT.yomi.findIndex(x=>x[0]===6&&x[1]===3);
      _stalk={...stalkOpening(_stalk.locId,_stalk.d,0,true,_stalk.returnTo,n,1),outing:true,film:[n,1]};
      _stalkRender();
    });
    await fit();
    // 発見された直後でも下見に入れ、警戒を消したり残り手数を使ったりしない。
    await p.evaluate(()=>{window._before=_stalk;_stalk={..._stalk,alarm:2,cause:"sight"};_stalkRender()});
    await tap('.guide5-try');
    assert.equal(await p.locator('.guide5-pause').isDisabled(),false);
    await tap(cell(4,7));
    assert.equal(await p.locator('.guide5-back').isDisabled(),false);
    await tap('.guide5-back');
    await tap('.guide5-cancel-draft');
    assert.deepEqual(await actor(),[0,2,2,false,false]);
    await p.evaluate(()=>{_stalk=window._before;delete window._before;_stalkRender()});
    await tap(cell(6,6)); // 岩
    assert.match(await p.locator('.stalk-status').innerText(),/通れない/);
    assert.deepEqual(await actor(),fresh);
    await tap(cell(6,3)); // 離れたカメラは下見、瞬間移動ではない
    await p.waitForSelector('.guide5-draft');
    assert.equal(await p.locator('.guide5-tip-end').isVisible(),false);
    assert.equal(await p.locator('.stalk-goal-heart:visible').count(),0);
    await fit();
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.locator('.guide5-tip-end').innerText(),'1');
    await p.keyboard.press('Backspace');
    assert.equal(await p.locator('.guide5-walk').isDisabled(),true);
    await p.keyboard.press('Escape');
    assert.deepEqual(await actor(),fresh);
    await tap('.guide5-here');
    await tap('.guide5-pause');
    await tap('.guide5-cancel-draft');
    assert.deepEqual(await actor(),fresh);
    async function path(){
      for(const c of [cell(4,7),cell(5,7),cell(5,6),'.guide5-pause',cell(5,5),cell(6,5),cell(6,4),cell(6,3)])await tap(c);
    }
    await tap('.guide5-try');await path();
    assert.match(await hud(),/撮影できる/);
    await fit();
    assert.deepEqual(await actor(),fresh);
    await tap('.guide5-back');
    assert.doesNotMatch(await hud(),/撮影できる/);
    await tap(cell(6,3));
    await tap('.guide5-walk');
    await p.waitForSelector('.sk-observe');
    assert.deepEqual(await actor(),[8,0,10,true,true]);
    const photo=await p.evaluate(()=>ScoutField.read(state.player,"yomi").trail.map(t=>t.mimi.c+7*t.mimi.r));
    assert.equal(photo[3],photo[4]); // 待つ１手
    await fit();
    await tap('.guide5-try');await tap('.guide5-pause');
    await tap('.stalk-quit');
    assert.equal(await p.locator('.guide5-draft').count(),0);
    console.log(width,'待機・手戻り・撮影・地図へ',photo.join(' '));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
