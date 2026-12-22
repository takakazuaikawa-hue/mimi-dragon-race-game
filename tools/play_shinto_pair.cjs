'use strict';
// node tools/play_shinto_pair.cjs http://127.0.0.1:8797 [screenshot-directory]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&works=1&street=1&ride=1',process.argv[2]||'http://127.0.0.1:8797');
assert(['localhost','127.0.0.1'].includes(url.hostname));
(async()=>{
 const browser=await chromium.launch({args:['--mute-audio','--enable-unsafe-swiftshader']});
 try{
 const special=process.argv.includes('--special');
 for(const mode of special?['3d']:['flat','3d']){
 const p=await browser.newPage({viewport:{width:360,height:760},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(60000);
 if(mode==='flat')await p.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(k,...args){return /webgl/i.test(k)?null:get.call(this,k,...args)};
 });
 const at=s=>p.locator(s),tap=s=>at(s).tap();
 const shot=async id=>{if(process.argv[3])await p.screenshot({path:process.argv[3]+'/pair-'+mode+'-'+id+'.jpg',quality:90})};
 const record=()=>p.evaluate(()=>JSON.stringify([state.player.shingan.festival,state.player.coins,state.player.completedRaces]));
 await p.goto(url.href,{waitUntil:'domcontentloaded'});
 await at('.kf-pair-open:enabled').waitFor();
 const before=await record();
 await shot('start');
 await tap('.kf-pair-open');
 await p.waitForFunction(()=>ShintoFlight.partners.every(id=>_rcRigV2Ok(id))&&_rcRigV2Ok('poro'));
 assert.equal(await at('.kf-lineup button').count(),7);
 const fit=async()=>assert(await at('.kf-booth').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=innerHeight+1));
 const pick=async i=>at('.kf-places button').nth(i).tap();
 const halfway=async()=>{await at('.kf-seek').press('Home');for(let i=0;i<5;i++)await at('.kf-seek').press('PageUp')};
 // コマ送りで画面の「今！」を探す。ゲームの時刻や判定は書き換えない。
 const findStar=async id=>{
   const rail=at('.kf-seek');
   if(special){
     // それぞれの追い越しを狙う。タッチ後に画面の星を確認。
     const box=await rail.boundingBox();
     const mark={souten:.545,glaze:.5,goka:.411,yomi:.634,phenix:.71}[id];
     await p.touchscreen.tap(box.x+8+mark*(box.width-16),box.y+box.height/2);
     if((await at('.kf-cue').textContent()).includes('今！'))return;
   }
   await rail.press('Home');
   for(let i=0;i<11;i++){
     if((await at('.kf-cue').textContent()).includes('今！'))return;
     if(i<10)await rail.press('PageUp');
   }
   const box=await rail.boundingBox();
   for(let j=0;j<=60;j++){
     await p.touchscreen.tap(box.x+8+(box.width-16)*j/60,box.y+box.height/2);
     if((await at('.kf-cue').textContent()).includes('今！'))return;
   }
   throw Error('星が撮れない');
 };
 await halfway();
 await fit();await shot('coast');
 await tap('.kf-shutter');
 assert.equal(await at('.kf-burst button').count(),3);
 assert.match(await at('.kf-cue').innerText(),/ぴったり/);
 await at('.kf-burst button').first().tap();
 await at('.kf-burst button').nth(1).tap();
 await shot('best');
 const [photo]=await Promise.all([p.waitForEvent('download'),tap('.kf-top button:last-child')]);
 assert.match(photo.suggestedFilename(),/ライオウ_海/);
 const image=fs.readFileSync(await photo.path());
 assert.equal(Math.max(image.readUInt32BE(16),image.readUInt32BE(20)),1800);
 await photo.delete();
 const paste=async()=>{await tap('.kf-paste');await at('.kf-book[open]').waitFor()};
 const close=async()=>{await tap('.kf-booktools button:first-child');await at('.kf-book').waitFor({state:'hidden'})};
 await paste();
 await tap('.kf-next');
 assert.equal(await at('.kf-lineup [aria-pressed=true]').getAttribute('data-id'),'glaze');
 assert.equal(await at('.kf-places [aria-pressed=true]').innerText(),'火山');
 assert.equal(await at('.kf-lineup .kf-gold').count(),1);
 await tap('.kf-lineup [data-id=fugaku]');
 await pick(1);await halfway();await shot('hill');
 await tap('.kf-shutter');await paste();await shot('duo');
 await tap('.kf-covers [data-id=raiou]');
 assert.equal(await at('.kf-covers [aria-pressed=true]').getAttribute('data-id'),'raiou');
 await close();await tap('.kf-shutter');
 await p.setViewportSize({width:844,height:390});
 await tap('.kf-lineup [data-id=yomi]');await pick(2);await fit();await shot('gorge');
 await p.setViewportSize({width:320,height:568});
 await tap('.kf-lineup [data-id=souten]');await pick(3);await fit();await shot('town');
 await tap('.kf-fine');await p.waitForTimeout(700);await tap('.kf-shutter');
 await fit();await paste();await close();
 if(mode==='flat'||special){
   for(const [j,id] of ['souten','glaze','goka','yomi','phenix'].entries()){
     await tap('.kf-shutter');await tap('.kf-lineup [data-id='+id+']');
     await pick([3,0,1,2,3][j]);await findStar(id);await tap('.kf-shutter');
     assert.match(await at('.kf-cue').innerText(),/ぴったり/,id);
     await paste();
     if(j!==4)await close();
   }
   assert.equal(await at('.kf-covers button').count(),7);
   assert.match(await at('.kf-book small').innerText(),/七つ星特別号、完成/);
 }else await paste();
 await tap('.kf-covers [data-id=raiou]');await shot('book');
 const [book]=await Promise.all([p.waitForEvent('download'),tap('.kf-booktools button:last-child')]);
 assert.match(book.suggestedFilename(),/ポロと駆けた道_ライオウ/);
 if(mode==='flat'||special)assert.match(book.suggestedFilename(),/七つ星特別号/);
 const doc=fs.readFileSync(await book.path());
 assert.equal(doc.readUInt32BE(16),1500);
 assert.equal(doc.readUInt32BE(20),mode==='flat'||special?2014:1789);
 if(process.argv[3])fs.writeFileSync(process.argv[3]+'/print-'+mode+'.png',doc);
 await book.delete();await p.keyboard.press('Escape');
 await at('.kf-book').waitFor({state:'hidden'});
 await p.keyboard.press('Escape');
 await at('.kf-start:enabled').waitFor();
 assert.equal(await at('.kf-scene').getAttribute('data-mode'),mode);
 assert.equal(await record(),before);
 assert.deepEqual(errors,[]);
 await tap('.kf-start');await tap('.kf-back');
 await at('dialog.kf').waitFor({state:'detached'});
 const fly=p.getByRole('button',{name:/ポロと飛ぶ/}).first();
 if(!await fly.isVisible())throw Error((await p.locator('body').innerText()).slice(-450));
 await fly.tap();
 await tap('.kf-pair-open:enabled');await paste();
 assert.equal(await at('.kf-covers button').count(),mode==='flat'||special?7:3);
 assert.equal(await at('.kf-covers [aria-pressed=true]').getAttribute('data-id'),'raiou');
 assert.equal(await record(),before);
 assert.deepEqual(errors,[]);
 // 同じタブで再描画し、画像や誉め印を保存せずに、星と掲載順を取り戻す。
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY)).player.kikoTandem);
 assert.equal(saved?.cover,'raiou');
 assert.equal(saved.shots.length,mode==='flat'||special?7:3);
 assert(JSON.stringify(saved).length<660);
 assert(!saved.shots.some(x=>'photo'in x||'star'in x));
 await p.reload({waitUntil:'domcontentloaded'});
 await at('.hl-goal-t').filter({hasText:'５話'}).tap();
 await tap('.kw-flight');
 await at('.kf-browse:visible:enabled').waitFor();
 await tap('.kf-browse');
 await at('.kf-book[open]').waitFor();
 assert.deepEqual(await at('.kf-covers button').evaluateAll(xs=>xs.map(x=>x.dataset.id)),saved.shots.map(x=>x.id));
 assert.equal(await at('.kf-covers [aria-pressed=true]').getAttribute('data-id'),'raiou');
 if(mode==='flat'||special)assert.match(await at('.kf-book small').innerText(),/七つ星特別号、完成/);
 assert.equal(await record(),before);
 assert.deepEqual(errors,[]);
 await p.close();
 console.log('PASS',mode,'７頭・４地点・三連写・保存・復帰・再読み込み');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
