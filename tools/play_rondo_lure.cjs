'use strict';
// 殻の使いどころだけを切り出す。試遊専用の羊歯の古庭で取材、再訪、影を誘う。
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=ruins',process.argv[2]||'http://127.0.0.1:8797');
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
(async()=>{
  const b=await chromium.launch();
  try{
    const p=await b.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const tap=s=>p.locator(s).tap({timeout:8000});
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('.rd-entry');
    await p.evaluate(()=>{
      if(!window.chapter5Preview)throw Error();
      const G=RondoRuins,create=G.create;
      let visit=0;
      G.create=()=>{
        const r=create(234);if(visit++>=2)return window.roomTest=r;
        r.depth=3;r.kind='fern';r.room=G.layout(234,3,r.kind);
        const s=r.room;
        s.floor.fill('.');s.features={};s.damage=0;s.player=G.at(4,9);
        s.markers=visit===1?{[s.player]:'note'}:{};
        s.hunters=[{pos:G.at(4,7),phase:0,sleep:0}];
        s.rails=[{across:true,line:6,phase:0,cycle:5}];
        return window.roomTest=r;
      };
    });
    const status=()=>p.evaluate(()=>[roomTest.depth,roomTest.hp,roomTest.husk,roomTest.steps,
      roomTest.room.hunters?.[0]?.sleep||0,roomTest.room.rattle||0]);
    const back=async()=>{
      await tap('.ro-exit');await tap('.rd-leave .ro-sub');
      await p.waitForSelector('.ro-window',{state:'detached'});
      await p.evaluate(()=>RondoUI.open('ruins'));await p.waitForSelector('.rd-entry');
    };
    await tap('.rd-entry .ro-primary');
    assert.deepEqual(await status(),[3,6,false,0,0,0]);
    await tap('.rd-bar button:nth-child(2)');
    await p.waitForFunction(()=>state.player.rondoTrip.ruins.notes===2);
    await back();await tap('.rd-entry .ro-primary');
    const start=[3,6,true,0,0,0];assert.deepEqual(await status(),start);
    assert(await p.locator('.rd-bar').first().evaluate(bar=>bar.scrollWidth<=bar.clientWidth+1));
    await tap('.rd-lure');
    const r=await p.locator('.rd-surface').boundingBox();
    await p.touchscreen.tap(r.x+(114+94*4)*r.width/980,r.y+(143+80*4)*r.height/1260);
    assert.match(await p.locator('.rd-say').innerText(),/石竜/);
    await p.keyboard.press('Escape');
    assert.deepEqual(await status(),start);
    await p.keyboard.press('l');
    for(let n=0;n<5;n++)await p.keyboard.press('ArrowUp');
    await p.keyboard.press('Enter');
    await p.waitForTimeout(220);
    assert.deepEqual(await status(),[3,6,false,1,4,2]);
    await back();await tap('.rd-entry .ro-primary');
    assert.deepEqual(await status(),[1,6,true,0,0,0]);
    assert.deepEqual(errors,[]);
    console.log('羊歯の取材、再訪、影の予告、取消、殻で足止め、第１層へ帰還 OK');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
