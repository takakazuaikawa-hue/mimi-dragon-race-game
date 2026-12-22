// node tools/play_shinto_stream.cjs http://127.0.0.1:8797
// Simulate a slow backdrop download, leaving the normal 3D renderer and controls running.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&works=1&street=1&ride=1',process.argv[2]||'http://127.0.0.1:8797');
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
(async()=>{
 const browser=await chromium.launch({args:['--mute-audio','--enable-unsafe-swiftshader']});
 let release;
 try{
   const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
   p.setDefaultTimeout(55000);
   const files=new Set(),finished=new Set(),errors=[],gate=new Promise(r=>{release=r});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(/GL_INVALID|WebGL: INVALID|WebGL context lost|size mismatch/i.test(m.text())||m.type()==='error')errors.push(m.text().slice(0,230))});
   const delayed=/\/(?:course_(?:sanctuary|market|machiya|tiles|street|lagoon_view|ascent_view|gorge_view|islet|crag|karst)|shinto_road)\.webp(?:\?|$)/;
   await p.route(delayed,async r=>{
     files.add(r.request().url().split('/').pop());
     await gate;await r.continue();
   });
   p.on('requestfinished',r=>{if(delayed.test(r.url()))finished.add(r.url().split('/').pop())});
   const at=s=>p.locator(s).first();
   await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000});
   await at('.kf-start:enabled').waitFor();
   assert.equal(await at('.kf-scene').getAttribute('data-mode'),'3d');
   await at('.kf-helm input').press('End');
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   assert(files.size>=6);
   const before=await p.screenshot({type:'jpeg'});
   release();
   for(let i=0;i<60&&finished.size<files.size;i++)await p.waitForTimeout(200);
   assert.equal(finished.size,files.size);
   await p.waitForTimeout(400);
   const after=await p.screenshot({type:'jpeg'});
   const idleChanged=!after.equals(before);
   console.log('loaded',files.size,'idle',idleChanged,errors.slice(0,2));
   await at('.kf-helm input').press('Home');
   await at('.kf-pair-open').tap();
   await p.locator('.kf-places button').nth(3).tap();
   await at('.kf-shutter:enabled').waitFor();
   await at('.kf-shutter').tap();
   await at('.kf-paste').tap();
   await at('.kf-book[open]').waitFor();
   await p.keyboard.press('Escape');await p.keyboard.press('Escape');
   await at('.kf-back').tap();
   await at('dialog.kf').waitFor({state:'detached'});
   console.log('async files',files.size,'refresh while idle',idleChanged);
   assert.deepEqual(errors,[]);
   assert(idleChanged,'景色を読み込んだら、操作する前にも更新する');
   console.log('PASS 低速回線・開通飛行・門前町の三連写');
 }finally{release?.();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
