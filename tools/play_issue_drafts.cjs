// node tools/play_issue_drafts.cjs http://127.0.0.1:8797
// 号外を書き始める時の試遊専用データ。以後の操作は画面のボタンとタップのみ。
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
     const overflow=await p.evaluate(()=>[...document.querySelectorAll('.sa-vs-side,.sa-reel,.sa-slot,.sa-revert,.sr-trace-tabs button,.sr-try-slip button,.sa-tip')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.outerHTML.slice(0,70)));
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
     const s=state.player.shingan.festival.story;
     Object.assign(s,{reportStep:'vow',paperStage:'vow',town:'flag',site:'flag',topic:null,byline:null,
       clips:[],mate:'phenix',shortlist:'rosso',comparison:null,program:[],showSeed:218,screening:null});
     saveGame();renderShinganRace();
   });
   const before=await closed();
   const checkPair=async()=>{
     await at('.sa-vs-side[data-id=miruka]').waitFor();
     assert.equal(await at('.sa-tip').getAttribute('data-id'),'rosso');
     assert.equal(await p.locator('.sa-vs-side').count(),2);
   };
   const home=async()=>{
     await tap('button:visible:has-text("ホームへ戻る")');
     await at('.hl-goal-t').waitFor();
     await tap('.hl-goal-t');
   };
   await tap('.sa-pin-runner');
   await tap('.sa-candidate[data-id=miruka]');
   await tap('.sa-vs-side[data-id=rosso]');
   await checkPair();await surfaces();await home();
   await checkPair();
   assert.deepEqual((await trial()).comparison,['rosso','miruka']);
   await tap('.sa-vs-side[data-id=miruka]');
   await tap('.sa-tip');await at('.sa-snapshot').waitFor();
   await tap('.sa-snapshot[data-id=rosso]');
   await at('.sa-borrow').waitFor();await surfaces();
   await tap('.sa-borrow');
   const seats=await p.locator('.sa-party').evaluateAll(ids=>ids.map(item=>[...item.querySelectorAll('img:not(.sa-face)')].map(im=>im.src.split('/').pop().split('.')[0])));
   assert.equal(seats.length,6);
   const all=[...new Set(seats.flat())];
   let reels;
   for(const a of all)for(const b of all)for(const c of all){
     if(new Set([a,b,c]).size===3&&seats.every(pair=>pair.some(id=>[a,b,c].includes(id))))reels=[a,b,c];
   }
   assert(reels);
   const other=all.find(id=>!reels.includes(id)),reel=id=>'.sa-reel[data-id='+id+']';
   const groups=()=>p.locator('.sa-party[data-here=true]').count();
   for(const id of [reels[0],other,reels[2]])await tap(reel(id));
   const low=await groups();assert(low<6);
   await tap(reel(reels[1]));await at('.sa-incoming').waitFor();
   await surfaces();await tap(reel(reels[1]));
   assert.equal(await p.locator('.sa-incoming').count(),0);
   await tap(reel(reels[1]));await tap('.sa-slot:nth-child(2)');assert.equal(await groups(),6);
   await tap('.sa-revert');assert.equal(await groups(),low);
   await tap('.sa-slot:nth-child(2)');await tap(reel(reels[1]));
   assert.equal(await groups(),6);await surfaces();
   await tap('.sa-exits .sf-primary');await tap('.sa-rewind button:nth-child(2)');
   await tap('button:has-text("号外の上映案を見る")');
   await tap('.sr-try summary');
   await tap('.sr-test-dragon[data-id=miruka]');
   await tap('.sr-test-dragon[data-id=rosso]');
   const screen=await read('.sr-proof');
   await tap('.sr-apply[data-method=flag]');
   await at('.sr-apply[data-method=flag][aria-pressed=true]').waitFor();
   assert.notEqual(await read('.sr-proof'),screen);
   await surfaces();await home();
   await at('.sr-apply[data-method=flag][aria-pressed=true]').waitFor();
   assert.equal(await p.locator('.sr-test-dragon[aria-pressed=true]').count(),2);
   await tap('.sr-apply[data-method=screen]');
   await at('.sr-apply[data-method=screen][aria-pressed=true]').waitFor();
   assert.equal(await read('.sr-proof'),screen);
   assert.deepEqual(await closed(),before);
   assert.deepEqual(errors,[]);
   console.log('PASS　号外の二頭、ホームから再開、上映順の入れ替えと取消、試算から届け方を変えて戻る');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
