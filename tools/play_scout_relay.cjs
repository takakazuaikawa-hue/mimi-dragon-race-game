'use strict';
// 試遊セーブの八頭から再訪。最初にカメラに寄って交代し、話しかけるまで画面で歩く。
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const u=new URL('/index.html?chapter5preview=1&island=1&new=1&works=1',process.argv[2]||'http://127.0.0.1:8797');
 assert.equal(u.hostname,'127.0.0.1');
 const browser=await chromium.launch({args:['--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(u.href,{waitUntil:'domcontentloaded',timeout:150000});
  await p.waitForSelector('.kw-board');
  const moves=await p.evaluate(()=>{
    if(!window.chapter5Preview||!shinganAllScouted())throw Error('試遊限定');
    ScoutField.revisit('fugaku',()=>{});
    const q=[[_stalk,[]]],seen=new Set();
    for(const [s,path] of q){
      if(s.reached&&s.firstGuide)return path;
      if(s.reached||s.turn>=10)continue;
      const k=[s.turn,s.mimi.c,s.mimi.r,s.drg.dir,s.moveStreak,s.glimpse,s.firstGuide?'done':s.aided].join();
      if(seen.has(k))continue;seen.add(k);
      function visit(t,id){
        if(!t||t.alarm||t.loss||t.glimpse&&!t.relayReady)return;
        q.push([t,path.concat({id,c:t.mimi.c,r:t.mimi.r,wait:!id&&s.mimi.c===t.mimi.c&&s.mimi.r===t.mimi.r})]);
      }
      if(!s.aided||s.relayReady&&!s.firstGuide){
        for(const id of ScoutTrail.ids)for(const t of ScoutTrail.options(s,id))visit(t,id);
      }
      for(const [x,y] of [[0,-1],[0,0],[-1,0],[1,0],[0,1]])visit(stalkStep(s,x,y),null);
    }
  });
  assert(moves?.length);
  for(const [i,m] of moves.entries()){
    if(m.id)await p.locator('.guide5-pal[data-id='+m.id+']').tap();
    const cell=(m.id?'.guide5-go':'.stalk-cell.go')+'[data-c="'+m.c+'"][data-r="'+m.r+'"]';
    await p.locator(m.wait?'.stalk-wait':cell).tap();
    if(i<moves.length-1)assert.equal(await p.evaluate(()=>_stalk.turn),i+1);
  }
  await p.waitForSelector('.field-finish');
  const copy=await p.evaluate(()=>{
    const a=ScoutField.read(state.player,'fugaku');
    return [a.grade,a.firstGuide,a.guide,a.steps,document.body.scrollWidth<=innerWidth];
  });
  assert.deepEqual(copy,[3,...moves.filter(m=>m.id).map(m=>m.id),moves.length,true]);
  assert(!moves.at(-1).id);
  assert.deepEqual(errors,[]);
  console.log('PASS',copy);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
