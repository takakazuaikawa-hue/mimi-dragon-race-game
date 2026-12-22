'use strict';
// 横持ちの元宮。水鏡から紙舟、帰路の飛行で実際のタップにポロが応じるか。
// テスト用プロフィールのみ。時刻や飛行位置は書き換えない。
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=1',process.argv[2]||'http://127.0.0.1:8797');
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const el=s=>p.locator(s),tap=s=>el(s).tap();
    const visible=async s=>assert(await el(s).evaluate(e=>{
      const r=e.getBoundingClientRect();
      return r.width>=32&&r.height>=32&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),s);
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await el('.ro-guide').waitFor();
    for(const [width,height] of [[568,320],[844,390],[390,844],[1280,800],[568,320]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      for(const target of ['.ro-guide','.ro-mark[data-water="1"]','.ro-mark[data-water="0"]'])await visible(target);
    }
    await tap('.ro-mark[data-water="0"]');await tap('.ro-mark[data-water="1"]');
    await el('.ra-start button:enabled').waitFor();await visible('.ra-start button');
    await visible('.ra-title .ra-fork button:first-child');
    const east='.ra-title .ra-fork button:last-child';
    await visible(east);await tap(east);
    assert.equal(await el(east).getAttribute('aria-pressed'),'true');
    assert.match(await el('.ra-start button').innerText(),/東の石橋/);
    await tap('.ra-start button');await tap('.ra-pause');
    assert.match(await el('.ra-shade .ro-sub').innerText(),/東の石橋/);
    await visible('.ra-shade .ro-sub');await tap('.ra-shade .ro-sub');
    await el('.rw-map').waitFor();
    assert.match(await el('.rw-goal').innerText(),/青い輪/);
    await tap('.rw-map');
    await tap('.rw-scraps');await tap('[data-sight="2"]');
    const box=await el('.rw-page .rw-chart').boundingBox();
    await p.touchscreen.tap(box.x+box.width*1400/1672,box.y+box.height*666/941);
    await visible('.rw-answer .ro-primary');await tap('.rw-answer .ro-primary');
    await el('.rw-popup .ro-primary').waitFor();
    await tap('.rw-popup .rw-margin');
    await visible('.rw-popup .ro-primary');await tap('.rw-popup .ro-primary');
    await tap('.ro-exit');
    await p.evaluate(()=>{
      if(!chapter5Preview)throw Error('preview only');
      const make=RondoAir.create;
      RondoAir.create=(...args)=>{
        const s=make(...args);window.observeAir=()=>s;return s;
      };
      RondoUI.open(true);
    });
    await el('.ra-start button:enabled').waitFor();await tap('.ra-start button');await tap('.ra-pause');
    const ticks=()=>p.evaluate(()=>observeAir().ticks);
    const before=await ticks();
    const switchable=await el('.ra-quality').isVisible();
    if(switchable){
      await el('.ra-quality:enabled').waitFor();
      const original=await el('.ra-scene').getAttribute('data-ready');
      for(const name of original==='flat'?['gl','flat']:['flat','gl','flat']){
        await visible('.ra-quality');await tap('.ra-quality');
        await el('.ra-scene[data-ready="'+name+'"]').waitFor();
        await el('.ra-quality:enabled').waitFor();
        assert.match(await el('.ra-quality').innerText(),name==='flat'?/立体表示/:/軽量表示/);
        assert.equal(await ticks(),before);
      }
    }
    await tap('.ra-shade .ro-primary');
    await p.touchscreen.tap(278,167);
    await p.waitForFunction(()=>observeAir().d>60);
    assert.equal(await p.evaluate(()=>observeAir().gems),1);
    // 門を抜けたあと、滝の上の上昇風と水面を順にタップ。
    await p.waitForFunction(()=>observeAir().d>=98);
    const point=await p.evaluate(()=>{
      const s=observeAir(),r=document.querySelector('.ra-scene').getBoundingClientRect();
      const {x,h,d}=s.map.falls[0],v=h+.5-s.y-3.37,z=d-s.d+7.1;
      const k=r.height*(.84-.06*Math.min(1,s.boost+s.dive))/(z*Math.cos(.154)-v*Math.sin(.154));
      return [r.x+r.width/2+(x-s.x*.93+s.vx*.042)*k,r.y+r.height/2-(v*Math.cos(.154)+z*Math.sin(.154))*k];
    });
    await p.touchscreen.tap(...point);
    await p.waitForFunction(()=>observeAir().loaded||observeAir().d>147);
    assert(await p.evaluate(()=>observeAir().loaded));
    await p.touchscreen.tap(425,214);
    await p.waitForFunction(()=>observeAir().dives||observeAir().d>178);
    assert.equal(await p.evaluate(()=>observeAir().dives),1);
    await tap('.ra-pause');await tap('.ra-shade .ro-sub');
    await el('.ro-window').waitFor({state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('横持ち・回転・水鏡・寄り道・飛行の停止と光・滝・急降下 OK', {switchable});
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
