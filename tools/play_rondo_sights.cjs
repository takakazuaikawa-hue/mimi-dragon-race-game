'use strict';
// 購読者に渡した紀行と、後で描き足した手帖を分ける。ローカル試遊専用。
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=1',process.argv[2]||'http://127.0.0.1:8797');
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
(async()=>{
  const b=await chromium.launch();
  try{
    const p=await b.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const el=s=>p.locator(s),tap=s=>el(s).tap({timeout:30000});
    const reader=()=>p.evaluate(()=>RondoUI.snapshot(state.player));
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await el('.ro-mark').first().waitFor();
    await tap('.ro-exit');
    await p.evaluate(()=>{
      if(!window.chapter5Preview)throw Error('preview only');
      state.player.rondoTrip={v:1,seen:true,published:true,ruins:{attempts:1,clears:1,deepest:5,notes:511},
        wake:{v:1,finished:true,fish:8,shoal:7,wing:true,order:'we',trail:[[697,647,0],[553,687,0],[458,629,0],[317,590,0],[224,536,0],[107,434,0],[128,328,0],[213,262,0],[298,246,0]]}};
      RondoUI.open();
    });
    const first=await reader();assert.ok(first);
    await tap('.ro-outings summary');
    await p.getByText('湖畔の寄り道',{exact:false}).tap();
    await el('.rw-choices').waitFor();
    await p.keyboard.press('Escape');
    await tap('.rw-scraps');
    const map=el('.rw-page .rw-chart');
    await map.focus();
    await p.keyboard.press('Enter');
    assert.equal(await el('.rw-answer .ro-primary').isVisible(),false);
    for(let i=0;i<5;i++)await p.keyboard.press('ArrowLeft');
    for(let i=0;i<4;i++)await p.keyboard.press('ArrowUp');
    await p.keyboard.press('Enter');
    assert.equal(await el('.rw-answer .ro-primary').isVisible(),true);
    const names=['木漏れ日の泉','滝裏の小窓','花のゆりかご'];
    for(let i=0;i<3;i++){
      if(!i)await p.keyboard.press('Enter');
      else{
        await tap('.rw-scraps');
        await tap('.rw-choices [data-sight="'+i+'"]');
        const r=await map.boundingBox();
        const [x,y]=i===1?[1308,214]:[1400,666];
        await p.touchscreen.tap(r.x+r.width*x/1672,r.y+r.height*y/941);
        await tap('.rw-answer .ro-primary');
      }
      await el('.rw-popup h2').waitFor({timeout:30000});
      assert.equal(await el('.rw-popup h2').innerText(),names[i]);
      assert.deepEqual(await reader(),first);
      assert.equal(await p.evaluate(()=>RondoUI.read(state.player).margins),(2<<i)-1);
      await tap('.rw-popup .rw-margin');
      assert(await el('.rw-popup .rw-print-frame').evaluate(e=>e.scrollWidth>e.clientWidth&&e.scrollLeft>0));
      await tap('.rw-popup .ro-primary');await el('.rw-page').waitFor();
    }
    await tap('.rw-scraps');
    for(let i=0;i<3;i++){
      await tap('.rw-choices [data-sight="'+i+'"]');
      assert.equal(await el('.rw-answer .rw-print-frame').count(),1);
      assert.equal(await el('.rw-answer .ro-primary').isVisible(),false);
    }
    await tap('.rw-answer .ro-sub');
    await p.getByText('記事に戻る',{exact:true}).tap();
    await tap('.ro-exit');await p.evaluate(()=>RondoUI.open());
    await tap('.rw-findings summary');
    assert.equal(await el('.rw-findings .rw-margin').count(),3);
    assert.deepEqual(await reader(),first);
    assert.deepEqual(errors,[]);
    console.log('掲載後に３枚を発見。キーボード・タッチ・拡大・手帖の再読、読者側の掲載内容は不変');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
