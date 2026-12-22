// node tools/play_practice_choices.cjs http://127.0.0.1:8797
// 二つの町の写真を撮った直後の試遊専用データ。以後の操作は画面のボタンとタップのみ。
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=new URL('/index.html?chapter5preview=1&new=1&island=1&works=1&street=1',process.argv[2]||'http://127.0.0.1:8797');
assert(url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname));
(async()=>{
 const browser=await chromium.launch({args:['--mute-audio']});
 try{
   const p=await browser.newPage({viewport:{width:360,height:675},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   p.setDefaultTimeout(32000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,190))});
   const at=s=>p.locator(s).first(),tap=s=>at(s).tap(),read=s=>at(s).innerText();
   const trial=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY)).player.shingan.festival.story);
   const closed=()=>p.evaluate(()=>[state.player.coins,state.player.completedRaces,state.player.wins]);
   const fit=async()=>{
     const overflow=await p.evaluate(()=>[...document.querySelectorAll('.sj-slots button,.sj-away,.sb-rail button,.sj-rewind,.sj-camp-exit button')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.outerHTML.slice(0,70)));
     assert.deepEqual(overflow,[]);
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   };
   const surfaces=async()=>{
     for(const [width,height] of [[320,568],[390,844],[470,880],[1280,800],[360,675]]){
       await p.setViewportSize({width,height});
       await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
       await fit();
     }
   };
   await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:100000});
   await at('.kw-announce').waitFor();
   await p.evaluate(()=>{
     if(!window.chapter5Preview)throw Error('試遊画面でのみ実行できます。');
     const f=state.player.shingan.festival,s=f.story,j=ShinganJournal;
     const take=site=>({id:'yomi',live:false,round:0,shutter:j.lens(site,0,'yomi').target().x});
     const clip=take('flag');
     Object.assign(clip,{side:'goka',source:{volunteer:'fugaku',where:'flag',by:IslandMail.sites.fugaku.person}});
     Object.assign(s,{reportStep:'studio',paperStage:'studio',town:'flag',site:'flag',cameras:2,student:'yomi',team:true,
       clips:[clip],mate:'phenix',albums:{pier:{clips:[take('pier')],camp:{id:'yomi',lessons:[2,4],club:true}}}});
     s.delivered=j.delivery(s);
     saveGame();renderShinganRace();
   });
   await at('.sj-away').waitFor();
   const before=await closed();
   const zone=i=>p.locator('.sj-zone').nth(i).tap();
   const flags=()=>p.locator('.sj-zone').evaluateAll(els=>els.map(e=>e.dataset.flags).join(''));
   assert.match(await read('.sj-away'),/桟橋.*登り・直線/);await fit();
   assert.equal(await at('.sj-slots button:last-child').isDisabled(),true);
   await zone(3);await zone(0);assert.equal(await flags(),'10010');
   await zone(2);await surfaces();assert.equal(await flags(),'10010');assert.match(await read('.sj-slots .sj-swap'),/取消/);
   await tap('.sj-slots .sj-swap');assert.equal(await flags(),'10010');
   await zone(2);await tap('.sj-slots button:first-child');assert.equal(await flags(),'10100');
   await tap('.sj-rewind');assert.equal(await flags(),'10010');
   await zone(4);await tap('.sj-slots button:last-child');assert.equal(await flags(),'00011');
   await tap('.sj-away');assert.equal(await flags(),'00101');
   assert.match(await read('.sj-terrace'),/総立ち/);
   assert.match(await at('.sj-take-two').getAttribute('aria-label'),/ヨミ.*桟橋/);
   await tap('.sj-links .sf-primary');await at('.sj-watch').waitFor();
   await p.locator('.sj-watch-key').nth(2).tap();
   await tap('.sb-night');await at('.sb-dragon').waitFor();await surfaces();
   const step=async id=>{
     await tap('.sb-dragon[data-id='+id+']');
     await tap('.sb-rail .sd-main');
     await tap('.sb-wave');
     await tap('.sb-skip');
     const retake=at('.sb-retake');
     assert(await retake.isDisabled(),'振った旗が選び直しに化けない');
     await tap('.sb-rail .sd-result+.sd-menu .sd-main');
   };
   await step('goka');
   assert.match(await read('.sb-dragon[data-id=yomi]'),/練習/);
   await step('yomi');
   await step('souten');await surfaces();
   assert.match(await read('.sb-rail .sd-ask'),/4頭抜き/);
   await p.locator('.sb-from').nth(1).tap();
   assert.equal(await at('.sb-dragon[data-id=goka]').isDisabled(),true);
   assert.equal(await at('.sb-dragon[data-id=yomi]').isDisabled(),false);
   assert.match(await read('.sb-rail .sd-ask'),/前回はヨミ/);
   await step('fugaku');await step('yomi');
   await fit();assert.match(await read('.sb-rail .sd-ask'),/7頭抜き/);
   await p.locator('.sb-from').last().tap();
   assert.equal(await p.locator('.sb-dragon:disabled').count(),2);
   await step('phenix');assert.match(await read('.sb-rail .sd-main'),/7頭抜き/);
   await tap('.sb-rail .sd-main');
   await at('.sb-night:has-text("7頭抜き")').waitFor();
   const now=await trial();
   assert.deepEqual(now.lessons,[2,4]);assert.equal(now.watch,2);
   assert.deepEqual(now.nightBaton.picks,['goka','fugaku','yomi']);
   assert.deepEqual(await closed(),before);
   assert.deepEqual(errors,[]);
   console.log('PASS 旗の移動・取消・一手戻す・桟橋と比較・練習印・リレーの途中からやり直し・最高記録を中継へ');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
