'use strict';
// node tools/play_rondo.cjs http://127.0.0.1:8797
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=1',process.argv[2]||'http://127.0.0.1:8797');
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
if(process.argv.includes('--race')||process.argv.includes('--harbor'))url.searchParams.set('vnfast','100');
const dungeon=require('./play_rondo_ruins.cjs');
const results=[],mark=(page,index,w=0)=>page.locator('.ro-mark[data-pair="'+index+'"][data-water="'+w+'"]');
const lake=async p=>{
  const fly=process.argv.includes('--fly')||process.env.FINALE_AIR==='1';
  if(fly){
    const point=async w=>{
      const r=await mark(p,0,w).boundingBox();
      return [r.x+r.width/2,r.y+r.height/2];
    };
    await mark(p,0).waitFor();
    await p.mouse.move(...await point(0));await p.mouse.down();
    await p.mouse.move(...await point(1),{steps:10});await p.mouse.up();
  }else{
    await mark(p,0).tap();await mark(p,0,1).tap();
  }
  await p.locator('.ra-start button').tap({timeout:20000});
  if(fly){
    await p.waitForFunction(()=>document.querySelector('.ra-clock')&&parseInt(document.querySelector('.ra-clock').innerText.replace(/^水路まで /,''))<=85,null,{timeout:80000});
    await p.keyboard.down('ArrowLeft');
    await p.waitForFunction(()=>document.querySelector('.ra-score')?.textContent.includes('西の水路')||document.querySelector('.rw-play'),null,{timeout:44000});
    await p.keyboard.up('ArrowLeft');
  }else{
    await p.locator('.ra-pause').tap();
    await p.locator('.ra-shade .ro-sub').tap();
  }
  await p.waitForSelector('.rw-next');
  if(fly){
    assert.match(await p.locator('.rw-goal').innerText(),/魚/);
    console.log('鏡を結び、ポロで西の水路へ着水');
  }
};
const hand=process.argv.includes('--draw')||process.env.FINALE_TRIP==='1';
async function stroke(p){
  await p.locator('.rw-map').tap();
  const box=p.locator('.rw-page .rw-chart');
  await box.waitFor();
  await box.evaluate(el=>Promise.all(el.parentElement.getAnimations().map(a=>a.finished)));
  const r=await box.boundingBox();
  for(const [i,[x,y]] of [[697,647],[440,636],[228,540],[116,405],[140,310],[314,235]].entries()){
    await p.mouse.move(r.x+r.width*x/1672,r.y+r.height*y/941,{steps:i?5:1});
    if(!i)await p.mouse.down();
  }
  await p.mouse.up();
  assert.match(await p.locator('.rw-page').innerText(),/あと8匹/);
  await p.locator('.rw-page .ro-primary').tap();
  await p.locator('.rw-popup button').waitFor({timeout:25000});
  assert.match(await p.locator('.rw-popup h2').innerText(),/８匹/);
  // 航跡は入力のたびに書き込まず、手を止めてから保存する。
  await p.waitForFunction(()=>state.player.rondoTrip.wake.shoal===8,null,{timeout:8000});
}
const explore=async(p)=>{let b=p.locator('.rw-next');
  if(hand)await stroke(p);
  else for(let i=0;i<8;i++){await b.tap({timeout:10000});
  await p.waitForFunction(i=>document.querySelector('.rw-tally')?.textContent.includes((i+1)+'/8')||!document.querySelector('.rw-popup')?.hidden,i,{timeout:15000});results.push(i)}await p.locator('.rw-popup button').tap();
  await p.waitForFunction(()=>document.querySelector('.rw-next')?.textContent.includes('ここで'),null,{timeout:30000});
  await b.tap();
  await p.locator('.rw-popup button').tap({timeout:5000});
  await p.locator('.rw-pier').tap();
  await p.locator('.rw-page > .ro-primary').tap();
  await dungeon.observe(p);
  await dungeon.play(p);
  await p.locator('.rg-caption button').tap({timeout:6500});const r=await p.locator('.rg-wall').boundingBox();for(const [x,y] of [[.43,.27],[.73,.58]])await p.touchscreen.tap(r.x+x*r.width,r.y+y*r.height);
  await p.waitForSelector('.rg-lit',{timeout:3000});results.push('lit');
  if(process.argv.includes('--ink')||process.env.FINALE_INK==='1'){
    const press=p.locator('.rg-take');
    await press.tap();
    await p.keyboard.press('ArrowLeft');
    await p.keyboard.press('Escape');
    assert(!await p.evaluate(()=>RondoUI.read(state.player).ink));
    await press.tap();
    const area=p.locator('.ri-panel .ri-sheet'),box=await area.boundingBox();
    await p.mouse.move(box.x+.16*box.width,box.y+.36*box.height);
    await p.mouse.down();
    await p.mouse.move(box.x+.83*box.width,box.y+.72*box.height,{steps:14});
    await p.mouse.up();
    await p.locator('.ri-panel .ri-filled').waitFor();
    const trace=await p.evaluate(()=>RondoUI.read(state.player).ink);
    assert(trace.length>8&&trace.length<=96);
    await p.locator('.ri-panel .ro-primary').tap();
    console.log('水の回廊でやり直して壁画を写す',trace.length);
  }
};
const publish=async p=>{await p.locator('.rg-caption button').tap();
  await p.locator('.ra-start button').tap();
  if(process.argv.includes('--camera')||process.env.FINALE_PORO_LENS==='1'){
    await p.locator('.rp-card .rc-print').waitFor({timeout:145000});
    await p.locator('.rp-card').tap();
    await p.waitForSelector('.rp-view[data-ready]');
    const before=await p.locator('.rp-meter').innerText();
    await p.locator('.rp-time').press('Home');
    assert.notEqual(before,await p.locator('.rp-meter').innerText());
    await p.locator('.rp-buttons button').first().tap();
    const r=await p.locator('.rp-view').boundingBox();
    await p.mouse.move(r.x+r.width*.61,r.y+90);await p.mouse.down();
    await p.mouse.move(r.x+r.width*.19,r.y+90,{steps:7});await p.mouse.up();
    assert.equal(await p.locator('.rp-buttons [aria-pressed=true]').count(),0);
    const file=p.waitForEvent('download',{timeout:14000});
    await p.locator('.rp-bottom .ro-sub').first().tap();
    const photo=await file;
    assert.match(photo.suggestedFilename(),/ポロと紙舟_\d+m.png/);
    assert.equal(await photo.failure(),null);await photo.delete();
    await p.locator('.rp-line button').last().tap();
    await p.locator('.rp-bottom .ro-primary').tap();
    await p.locator('.rp-strip .rc-print').waitFor();
    const raw=await p.evaluate(()=>RondoUI.read(state.player).photo);
    assert.equal(raw.length,11);
    await p.locator('.rp-retake').tap();
    await p.locator('.rp-buttons button').nth(1).tap();
    await p.locator('.rp-bottom .ro-primary').tap();
    await p.locator('.rp-strip .rc-print').waitFor();
    assert.equal(await p.evaluate(()=>RondoUI.read(state.player).photo[9]),150);
    console.log('紙舟の撮影、回転、保存、撮り直し OK',raw);
  }else await p.locator('.ra-result .ro-primary').tap({timeout:145000});
  const edit=p.locator('.rw-article');
  await p.locator('.ro-cover button').nth(hand?0:2).click();
  const body=await edit.locator('.rw-prose').innerText();
  assert.match(body,hand?/魚/:/紙舟/);
  assert(await edit.locator('.rw-prose').evaluate(el=>{
    const r=el.getBoundingClientRect(),box=el.closest('.ro-main').getBoundingClientRect();
    return r.top>=box.top-1&&r.bottom<=box.bottom+1;
  }));
  await p.locator('.rw-proof').tap();
  assert(!await p.locator('.ro-cover').isVisible());
  assert(!await p.evaluate(()=>state.player.rondoTrip.published));
  assert.equal(await edit.locator('.rw-prose').innerText(),body);
  await p.keyboard.press('Escape');
  assert(await p.locator('.ro-cover').isVisible());
  assert.equal(await p.locator('.ro-cover button[aria-pressed=true]').count(),1);
  await p.locator('.ro-footer .ro-primary').first().click();
  await p.waitForSelector('.ro-footer .ro-letter');results.push(await p.evaluate(()=>[state.player.rondoTrip.published,state.player.rondoTrip.gallery,RondoUI.snapshot(state.player)?.wake?.order]));};
async function harbor(p){
    await p.locator('.rh-go').tap();
    await p.locator('.kmr--in').waitFor();
    await p.waitForTimeout(430);
    await p.locator('.kmr').tap();
    await p.locator('.kmr').waitFor({state:'detached'});
    // 「霧港へ」で赤い帽子の子がもう待っている。旅行先をもう一度選ぶ必要はない。
    await p.locator('.rh-hold').waitFor({timeout:14000});
    if(process.argv.includes('--ink')){
      await p.locator('.ro-exit').tap();
      await p.locator('.ro-window').waitFor({state:'detached'});
      await p.locator('.rd-port').tap({timeout:14000});
      await p.locator('.rd-paper [data-match="1"]').tap();
      await p.keyboard.press('ArrowUp');
      await p.waitForFunction(()=>document.querySelector('.rd-fly')?.textContent==='舟の風で飛ぶ');
      await p.keyboard.press('Escape');
      await p.locator('.rd-leave .ro-sub').tap();
      await p.waitForSelector('.ro-window',{state:'detached'});
      await p.locator('.rh-invite').tap({timeout:14000});
    }
    const start=p.locator('.rh-hold');
    await start.tap();
    // ヘルプ中の静止だけだと、初めから出航していないケースまで通ってしまう。
    await p.waitForFunction(()=>document.querySelector('.rh-tip')?.textContent!=='輪を通るとき、白い舟を金の帯の中に！',null,{timeout:6000});
    await p.locator('.ro-help').tap();
    await p.locator('.ro-info').waitFor({state:'visible'});
    await p.waitForTimeout(400);
    const mark=p.locator('.rh-marker');
    const at=()=>mark.evaluate(m=>parseFloat(m.style.left));
    const paused=await at();
    await p.waitForTimeout(220);
    assert.equal(await at(),paused);
    await p.locator('.ro-info button').tap();
    await p.locator('.ro-info').waitFor({state:'hidden'});
    await start.focus();
    assert(await start.evaluate(b=>b===document.activeElement),'舟に戻る');
    let down=false;
    for(let j=0;j<250&&await p.locator('.rh-done').isHidden();j++){
      const hold=j===0||await at()<=50;
      if(down!==hold)await p.keyboard[hold?'down':'up']('Space');
      down=hold;
      await p.waitForTimeout(165);
    }
    if(down)await p.keyboard.up('Space');
    await p.waitForSelector('.rh-done');
    const score=await p.evaluate(()=>state.player.rondoTrip.harbor);
    assert(score.best>=5);
    assert.equal(await p.locator('.rh-yes').count(),score.best);
    // 365ms の一音を外からポーリングすると、負荷次第で最後の点灯を取りこぼす。
    // 再生前に DOM の点灯順を記録し、八音と自然停止を検査。途中停止は次の一周で試す。
    const listen=p.locator('.rh-listen');
    await listen.evaluate(button=>{
      const sequence=[];
      const observer=new MutationObserver(()=>{
        const lit=button.querySelector('.rh-hear');
        if(lit)sequence.push([...lit.parentNode.children].indexOf(lit));
        else if(sequence.length){observer.disconnect();button.dataset.played=sequence.join(',');}
      });
      observer.observe(button,{attributes:true,attributeFilter:['class'],subtree:true});
    });
    await listen.tap();
    await p.waitForSelector('.rh-listen[data-played]',{timeout:18000});
    assert.equal(await listen.getAttribute('data-played'),'0,1,2,3,4,5,6,7');
    assert.equal(await p.locator('.rh-hear').count(),0);
    await listen.tap();
    await p.locator('.rh-hear').waitFor();
    await listen.tap();
    assert.equal(await p.locator('.rh-hear').count(),0);
    assert.doesNotMatch(await p.locator('.rh-fast').innerText(),/最高 0/);
    await p.locator('.rh-fast').tap();
    assert.match(await p.locator('.rh-tempo [aria-pressed="true"]').innerText(),/速く/);
    await p.locator('.rh-hold').tap();await p.locator('.ro-exit').tap();
    await p.locator('.ro-window').waitFor({state:'detached'});
    assert.equal(await p.evaluate(()=>kmTourHere()),'kirimina');
    await p.locator('.rh-invite').tap();await p.keyboard.press('Escape');
    await p.locator('.ro-window').waitFor({state:'detached'});
    return score;
}
module.exports={lake,explore,publish,harbor};
if(require.main===module||process.argv[1]?.endsWith("play_rondo.cjs"))(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  if(!process.env.RONDO_GL)await p.addInitScript(()=>{
    // Worker経由で立体描画が有効になる端末も含め、軽量画面だけの経路を検査。
    window.OffscreenCanvas=undefined;
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)};
  });
  await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000});
  await mark(p,0).waitFor();
  const visible=await p.locator('.ro-guide').evaluate(b=>b.getBoundingClientRect().bottom<=visualViewport.height);
  assert.ok(visible,'湖の手がかりが画面に収まる');
  await lake(p);
  await explore(p);
  await publish(p);
  const postcard=p.locator('.ro-footer .ro-postcard');
  await postcard.locator('img').evaluate(img=>img.decode());
  assert(await postcard.evaluate(card=>card.getBoundingClientRect().bottom<=visualViewport.height));
  assert.match(await postcard.innerText(),hand?/指が8本/:/あしたはぼくが紙舟/);
  await p.locator('.ro-footer > .ro-primary').tap();
  assert(await p.locator('.rw-article').evaluate(book=>document.activeElement===book&&book.getBoundingClientRect().top<visualViewport.height/3));
  const snippet=await p.evaluate(()=>{
    const box=document.createElement('div');
    const article=RondoUI.snapshot(state.player);
    RondoUI.readers(box,article);
    return [article.illustration,box.querySelector('.rd-memory .rd-sketch')?.getAttribute('aria-label'),
      document.querySelector('.rd-pick .rd-sketch')?.getAttribute('aria-label'),box.textContent,article.wake.shoal];
  });
  if(process.argv.includes('--camera')){
    assert.match(snippet[3],/ポロ、こっち見てる/);
    assert.equal(await p.locator('.rp-retake').count(),0);
    const record=await p.evaluate(()=>RondoUI.snapshot(state.player));
    assert(!record.airRecord.film&&record.photo[9]===150);
  }
  assert(Number.isInteger(snippet[0])&&snippet[1]&&snippet[1]===snippet[2]);
  if(hand){assert.equal(snippet[4],8);assert.match(snippet[3],/8匹/)}
  assert.deepEqual(results.at(-1),[true,true,'we']);assert.deepEqual(errors,[]);
  console.log('Rondo: lake, gold, bridge, mural, flight and delivery OK');
  if(process.argv.includes('--paper')){
    const scores=()=>p.evaluate(()=>state.player.rondoTrip.ruins);
    const first=await scores();
    await p.locator('.rd-boat-link').tap();
    await dungeon.play(p,{paper:1});
    const {paper,...after}=await scores();
    assert.deepEqual(after,first);
    assert.equal(paper.length,5);
    const news=p.locator('.rd-result .rd-child-news');
    assert.equal(await news.count(),1);
    const issue=await p.evaluate(()=>{
      const root=document.createElement('aside'),s=RondoUI.snapshot(state.player);
      RondoUI.readers(root,s);
      return [s.issue,root.querySelector('.rp-reader-issue article')?.textContent];
    });
    assert.deepEqual(issue,[paper,await news.textContent()]);
    await news.locator('img').evaluate(el=>el.decode());
    if(process.env.RONDO_PAPER_SHOT)await p.screenshot({path:process.env.RONDO_PAPER_SHOT});
    const won=paper.reduce((n,x)=>n+x.boat-x.mimi,0)>0;
    await p.locator('.rd-reflect').tap();await p.keyboard.press('Escape');
    await p.getByRole('button',{name:'舟を選び直す'}).tap();
    await p.locator('.rd-read summary').first().tap();
    await p.locator('.rd-read .rd-score').first().waitFor();
    await p.locator('[data-match="'+(won?2:1)+'"]').tap();
    assert(await p.evaluate(()=>observed().depth===1&&!observed().steps));
    await p.keyboard.press('Escape');
    const check=p.locator('.rd-leave .ro-sub');
    await check.waitFor({timeout:4000}).catch(async e=>{
      console.error(await p.evaluate(()=>[document.activeElement?.className,document.querySelector('.ro-window')?.open,document.querySelector('.rd-sheet')?.className,document.querySelector('.rd-sheet')?.hidden,document.querySelector('.rd-leave .ro-sub')?.getBoundingClientRect().toJSON()]));throw e;
    });
    await check.tap();
    await p.waitForSelector('.ro-window',{state:'detached'});
    const record=await scores();
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.chapter5Preview&&!!state.player.rondoTrip?.ruins);
    assert.deepEqual(await scores(),record);assert.deepEqual(record.paper,paper);
    assert.deepEqual(errors,[]);
    console.log('紀行から紙舟に挑戦、５区間の記事、別の一歩、再挑戦、帰還、読込 OK');
  }else if(process.argv.includes('--harbor')){
    const score=await harbor(p);
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.chapter5Preview&&['home','shingan'].includes(state.ui.screen));
    const loaded=await p.evaluate(()=>{
      const host=document.createElement('div'),page=RondoUI.snapshot(state.player);
      RondoUI.readers(host,page);
      return [page.harbor,!!host.querySelector('.rh-echo')];
    });
    if(process.argv.includes('--camera'))assert.equal(await p.evaluate(()=>RondoUI.snapshot(state.player).photo[9]),150);
    if(process.argv.includes('--ink'))assert(await p.evaluate(()=>{
      const box=document.createElement('div'),page=RondoUI.snapshot(state.player);
      RondoUI.readers(box,page);return page.ink?.length>8&&!!box.querySelector('.ri-fold');
    }));
    assert.deepEqual(loaded,[score,true]);assert.deepEqual(errors,[]);
    console.log('霧港の読者、舟遊び、途中帰還、保存と開幕への反映',score);
  }else if(process.argv.includes('--race')){
    const delivered=()=>p.evaluate(()=>RondoUI.snapshot(state.player));
    const first=await delivered();
    await p.getByRole('button',{name:'第５話の地図へ'}).tap();
    await p.locator('.sa-pin[data-id=notes]').tap();
    await p.locator('.sa-depart[data-event=notes]').tap();
    await p.getByRole('button').filter({hasText:'注目レースへ'}).first().tap();
    await p.locator('.bet-pick-card').first().tap();
    await p.getByRole('button').filter({hasText:'この予想で観る'}).first().tap();
    await p.locator('.bcf-chip').nth(2).tap();
    await p.locator('.bcf-go').tap();
    await p.locator('.rc-spd').filter({hasText:'3×'}).tap();
    const heard=await p.evaluate(()=>{const c=state.current,who=c.raceCommentator?.key;
      return [who,c.broadcastScript?.script.some(row=>row.tag==='entry'&&row.side==='color'&&/絵地図/.test(row.line)),state.player.bcChat?.used['rondo_entry_'+who]];
    });
    assert(heard[0]&&heard[1]&&heard[2],JSON.stringify(heard));
    console.log('入場の話題',heard[0]);
    await p.locator('.rc-next').tap({timeout:145000});
    await p.locator('.rj-pin').tap();
    const rows=()=>p.evaluate(()=>{const a=state.player;return ShinganCinema.filmFor(a,a.readingNotes.at(-1))?.rows.length});
    assert.equal(await rows(),8);
    await p.locator('.sa-homeward').first().tap();
    assert.deepEqual(await delivered(),first);
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.chapter5Preview&&['home','shingan'].includes(state.ui.screen));
    assert.deepEqual(await delivered(),first);
    assert.equal(await rows(),8);
    assert.deepEqual(errors,[]);
    console.log('通常レースの８頭と元宮の紀行を再読込後にも確認');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
