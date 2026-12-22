'use strict';
// Playwright tests use a fresh context. Read the generated board, then play through real screen coordinates.
// No changing the player, the save, movement or loot.
const assert=require('node:assert/strict');
async function observe(page){
  await page.evaluate(()=>{
    const make=RondoRuins.create,show=RondoRuinsView.mount;
    RondoRuins.create=(...args)=>{const r=make(...args);window.observed=()=>r;return r};
    RondoRuinsView.mount=(...args)=>{const v=show(...args);window.tilePosition=i=>{
      const [x,y]=v.coordinates(i),r=v.surface.getBoundingClientRect();
      return [r.x+x*r.width/v.surface.width,r.y+y*r.height/v.surface.height];
    };return v};
  });
}
async function basin(page,shots){
  const d=await page.evaluate(()=>observed().seed%2?1:-1);
  await page.locator('.rd-basin .ro-primary').tap();
  const c=page.locator('.rd-pool-view'),r=await c.boundingBox();
  const x=r.x+r.width*.55,y=r.y+r.height*.79;
  for(const [dx,dy] of [[-92*d,-287],[-50*d,-403],[0,-180]]){
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x+dx*r.width/940,y+dy*r.height/1670,{steps:5});
    if(dx===-92*d&&shots)await page.screenshot({path:shots+'-aim.png'});
    await page.mouse.up();
    await page.waitForFunction(()=>!document.querySelector('.rd-pool-view')||document.querySelector('.rd-pool').dataset.status!=='sail',null,{timeout:16000});
  }
  await page.locator('.ro-exit').tap();
  await page.locator('.rd-leave .ro-primary').tap();
  await page.locator('.rd-pool-foot .ro-primary').tap({timeout:5000});
  assert(await page.evaluate(()=>observed().room.waterWard&&RondoRuins.guardCount(observed().room)===(observed().perks.includes('shell')?2:1)&&observed().wind===3&&observed().water===3));
  console.log('Wind and paper boat OK');
}
async function play(page,{retreat=false,side=0,shots='',risk=false,wind=false,paper=0}={}){
  if(wind){
    await page.locator('.rd-album-open').tap();
    assert.equal(await page.locator('.rd-grid button').count(),9);
    await page.locator('.rd-grid [data-place=yard]').tap();
    assert.equal(await page.locator('.rd-page .rd-sketch').count(),1);
    await page.locator('.rd-grid [data-place=fern]').tap();
    await page.locator('.rd-page button').tap();
    assert(await page.evaluate(()=>observed().depth===1&&observed().seek==='fern'&&!observed().notes));
  }else if(paper)await page.locator('[data-match="'+paper+'"]').tap();
  else await page.locator('.rd-entry .ro-primary').tap({timeout:15000});
  if(retreat){
    await page.locator('.rd-bar button').last().tap();
    await page.waitForSelector('.rd-book .rd-line');
    assert.equal(await page.locator('.rd-book .rd-line').count(),2);
    await page.locator('.rd-book .ro-primary').tap();
    assert(await page.locator('.rd-surface').isVisible());
    assert.equal(await page.evaluate(()=>observed().steps),0);
  }
  const click=async i=>page.touchscreen.tap(...await page.evaluate(i=>tilePosition(i),i));
  let lastDepth=0,tries=0;
  let lastStep=-1,repeat=0;
  while(++tries<250){
    await page.waitForFunction(()=>document.querySelector('.rd-sheet:not([hidden]),.rd-bar button:enabled.rd-fly'),null,{timeout:8000});
    const act=await page.evaluate(({side,risk,wind})=>{
      const r=observed(),s=r.room,g=RondoRuins,d=r.depth;
      if(document.querySelector('.rd-basin'))return {type:'basin'};
      if(r.phase!=='play')return {type:r.phase,choices:r.choices};
      let to=s.boat?s.boat.route.at(-1):s.doors[side]??s.doors[0],fly=false;
      if(wind&&d===1)to=s.doors[s.next.indexOf('pool')];
      if(wind&&d===2)to=s.doors[s.next.indexOf('fern')];
      if(wind&&s.kind==='vault'&&s.partnerSun==null&&!s.turn&&!s.partner)return {type:'split',to:s.gem[0]};
      if(s.partner)return {type:'play',step:r.steps,d,kind:r.kind,hp:r.hp,to:g.path(s,s.player,s.gem[1])[0]??s.player};
      const basin=wind&&Object.keys(s.markers).find(i=>s.markers[i]==='basin');
      const sketch=Object.keys(s.markers).find(i=>s.markers[i]==='note');
      if(basin)to=Number(basin);
      else if(!s.boat&&(d===1||wind&&d===3)&&sketch!=null)to=Number(sketch);
      else if(s.bridges.length&&!s.pressed){
        if(g.flight(r,s.lever)){to=s.lever;fly=true}
        else to=s.bridges.find(i=>g.range(s.lever,i)===2)+g.W;
      }else if(!g.unlocked(s))to=s.gem.find(i=>s.markers[i]==='sun');
      if(!fly){
        const p=g.path(s,s.player,to),red=g.danger(s);
        to=p[0];
        const tail=g.tailwind(s);
        const ride=s.boat&&p.slice().reverse().find(i=>tail.has(i)&&s.floor[i]!=='!');
        if(ride!=null){to=ride;fly=true}
        else if(!risk&&(red.has(to)||s.floor[to]==='!'||s.boat&&r.wind>=2&&s.turn>0)){
          const hop=p.slice(0,4).reverse().find(i=>g.flight(r,i)&&s.floor[i]!=='!');
          if(hop!==undefined){to=hop;fly=true}
          else if(s.floor[to]!=='!'&&!red.has(s.player))to=s.player;
        }
      }
      return {to,fly,lever:s.lever,step:r.steps,type:'play',d,kind:r.kind,hp:r.hp};
    },{side,risk,wind});
    if(act.type==='split'){
      await page.keyboard.press('1');
      assert(await page.evaluate(()=>RondoRuins.X(observed().room.partner.target)===1));
      await page.keyboard.press('2');
      assert(await page.evaluate(()=>RondoRuins.X(observed().room.partner.target)===7));
      await page.keyboard.press('2');
      assert(await page.evaluate(()=>!observed().room.partner&&!observed().room.turn));
      await click(act.to);assert(await page.evaluate(()=>!!observed().room.partner));continue;
    }
    if(act.type==='basin'){
      if(wind)await basin(page,shots);
      else await page.locator('.rd-basin .ro-sub').tap();
      continue;
    }
    if(act.type==='choose'){
      const gift=['shell','moss','breeze','pack','plume','apple'].find(x=>act.choices.includes(x))||act.choices[0];
      await page.locator('.rd-choice-item[data-id="'+gift+'"]').tap();
      continue;
    }
    if(act.type!=='play'){
      await page.waitForSelector('.rd-result');
      if(shots)await page.screenshot({path:shots+'-'+act.type+'.png'});
      console.log(act.type,await page.evaluate(()=>state.player.rondoTrip.ruins));
      if(!risk)assert.equal(act.type,'clear');
      if(act.type==='clear'&&!paper)await page.locator('.rd-result .ro-primary').tap();
      return act.type;
    }
    if(lastStep===act.step)repeat++;else repeat=0;
    assert(repeat<4,'stuck '+JSON.stringify(act)+' '+await page.locator('.rd-say').innerText());
    lastStep=act.step;
    if(lastDepth!==act.d){
      console.log(act.kind,act.hp,act.step);
      lastDepth=act.d;
      if(shots){await page.waitForTimeout(530);await page.screenshot({path:shots+'-'+act.kind+'.png'})}
    }
    if(retreat&&act.d>=2){
      await page.locator('.ro-exit').tap();
      await page.locator('.rd-leave .ro-sub').tap();
      await page.waitForSelector('.ro-window',{state:'detached'});
      const stat=await page.evaluate(()=>state.player.rondoTrip.ruins);
      assert(stat.deepest>=2&&!stat.room&&!stat.perks);
      return 'retreat';
    }
    if(act.fly&&act.to!==act.lever)await page.locator('.rd-fly').tap();
    assert(Number.isInteger(act.to));
    await click(act.to);
  }
  throw Error('move budget reached');
}
module.exports={play,observe};
if(require.main===module||process.argv[1]?.endsWith('play_rondo_ruins.cjs'))(async()=>{
  const {chromium}=require('playwright');
  const u=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=ruins',process.argv[2]||'http://127.0.0.1:8797');
  assert(u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname));
  const b=await chromium.launch();
  try{
    const page=await b.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(u.href,{waitUntil:'domcontentloaded'});await page.waitForSelector('.rd-entry');
    await observe(page);
    const rooms=new Set();
    page.on('worker',w=>{
      if(!w.url().includes('rondo_ruins_stage.js'))return;
      rooms.add(w);w.on('close',()=>rooms.delete(w));
    });
    await play(page,{retreat:true});
    const prev=await page.evaluate(()=>observed().seed);
    assert.equal(rooms.size,0,'帰還後に石床の描画が残らない');
    await page.locator('.sa-pin[data-id=rondo]').tap();
    await page.locator('.sa-depart[data-event=rondo]').tap();
    await play(page,{side:1,shots:process.argv[3]||'',wind:true});
    assert.notEqual(await page.evaluate(()=>observed().seed),prev);
    assert(await page.evaluate(()=>{const r=state.player.rondoTrip.ruins;return (r.notes&3)===3&&!('seek' in r)}));
    await page.waitForSelector('.rg-wall');
    assert.equal(rooms.size,0,'壁画への遷移時に描画を終了');
    await page.locator('.rg-caption button').tap();
    await page.waitForSelector('.rg-dragon.rg-stays');
    const wall=await page.locator('.rg-wall').boundingBox();
    await page.touchscreen.tap(wall.x+wall.width*.72,wall.y+wall.height*.36);
    await page.waitForSelector('.rg-lit');
    await page.locator('.ro-exit').tap();
    await page.locator('.sa-pin[data-id=rondo]').tap();
    await page.locator('.sa-depart[data-event=rondo]').tap();
    await page.locator('.rd-entry button').filter({hasText:'夜の元宮'}).tap();
    const before=await page.evaluate(()=>({seed:observed().seed,notes:state.player.rondoTrip.ruins.notes}));
    await page.waitForSelector('.rd-surface[data-stage="3d"]');
    assert.equal(rooms.size,1);
    assert(await page.evaluate(()=>{
      const a=document.querySelector('.rd-terrain').getBoundingClientRect();
      const b=document.querySelector('.rd-surface').getBoundingClientRect();
      return a.x===b.x&&a.y===b.y&&a.width===b.width&&a.height===b.height;
    }),'石段と駒の重なり');
    const target=await page.evaluate(()=>tilePosition(observed().room.gem[0]));
    await page.mouse.move(...target);await page.mouse.down();
    await page.waitForFunction(()=>document.querySelector('.rd-say')?.textContent.includes('門が開く'));
    await page.mouse.up();
    assert.equal(await page.evaluate(()=>observed().steps),0,'long press does not move');
    const hold=page.locator('.rd-bar button').nth(1);
    for(let j=0;j<20&&await page.evaluate(()=>observed().phase==='play');j++){
      await hold.tap();
      if(j===10&&process.argv[3])await page.screenshot({path:process.argv[3]+'-night.png'});
    }
    await page.waitForSelector('.rd-result');
    assert.equal(await page.evaluate(()=>observed().phase),'lost');
    assert.equal(await page.evaluate(()=>state.player.rondoTrip.ruins.clears),1);
    const frozen=await page.evaluate(()=>JSON.stringify([observed(),state.player.rondoTrip]));
    await page.locator('.rd-reflect').tap();
    await page.locator('.rd-original').tap();
    assert.match(await page.locator('.rd-say').innerText(),/霧/);
    await page.locator('.rd-review .rd-fly').tap();
    await page.touchscreen.tap(...await page.evaluate(()=>tilePosition(RondoRuins.at(4,8))));
    assert.match(await page.locator('.rd-say').innerText(),/体力 1/);
    const firstStep=await page.locator('.rd-title').innerText();
    await page.locator('.rd-review').getByRole('button',{name:'待つ',exact:true}).tap();
    assert.notEqual(await page.locator('.rd-title').innerText(),firstStep);
    await page.locator('.rd-rewind').tap();
    assert.equal(await page.locator('.rd-title').innerText(),firstStep);
    assert.equal(await page.evaluate(()=>JSON.stringify([observed(),state.player.rondoTrip])),frozen);
    assert(await page.locator('.rd-review').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    console.log('手帖で二手先まで進み、一手だけ戻す。遠征と保存は不変');
    await page.locator('.rd-track button').first().tap();
    assert.match(await page.locator('.rd-title').innerText(),/13歩目/);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>JSON.stringify([observed(),state.player.rondoTrip])),frozen);
    assert.equal(await page.locator('.rd-review').count(),0);
    await page.locator('.rd-result .ro-primary').tap();
    await page.waitForSelector('.rd-surface');
    const start=await page.evaluate(()=>{
      const r=observed();
      return [r.seed,r.depth,r.room.player===RondoRuins.start,r.hp===r.max,r.room.turn,r.perks.length,r.hard,state.player.rondoTrip.ruins.notes];
    });
    assert.notEqual(start[0],before.seed);
    assert.deepEqual(start.slice(1),[1,true,true,0,0,2,before.notes]);
    await page.keyboard.press('ArrowUp');
    await page.waitForFunction(()=>observed().steps===1);
    await page.keyboard.press('Escape');
    await page.locator('.rd-leave .ro-sub').tap();
    await page.waitForSelector('.ro-window',{state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('Rondo ruins: withdrawal, new terrain, choices, mural, fog, defeat, retry and keyboard return OK');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
