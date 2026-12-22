'use strict';
// node tools/play_stable_parade.cjs http://127.0.0.1:8797
const assert=require('node:assert/strict');
async function parade(page,{full=false}={}){
  const at=s=>page.locator(s).first(),tap=s=>at(s).click({timeout:10000});
  const fit=async()=>{
    const d=await at('.pd-scene').evaluate(e=>[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]);
    assert(d[1]-d[0]<2,'横に切れる '+d);
    assert(d[3]-d[2]<3,'縦に切れる '+d);
  };
  const status=()=>page.evaluate(()=>[state.player.coins,state.player.shingan.festival.revision,
    state.player.sns?.myPosts?.length||0,state.player.sns?.postCount||0]);
  const prior=await status(),star=await at('.sj-close-up').count()?await at('.sj-close-up').getAttribute('data-id'):null;
  await tap('.pd-enter');
  await page.waitForFunction(()=>StableParade.ids.every(id=>_rcRigV2Ok(id)));
  const board=at('.pd-camera canvas');
  const box=()=>board.boundingBox();
  const keyboard=async keys=>{for(const k of keys)await page.keyboard.press(k)};
  if(full){
    for(const [width,height] of [[320,568],[844,390],[1280,760],[390,844]]){
      await page.setViewportSize({width,height});await fit();
    }
    await tap('.pd-pause');await keyboard('137');await page.waitForTimeout(400);
    assert.match(await at('.pd-scene header').textContent(),/1 \/ 8/);
    await tap('.pd-pause');
  }
  const {x,y,width,height}=await box();
  const move=(a,b)=>page.mouse.move(x+width*a/800,y+height*b/1000,{steps:5});
  const cast=await page.evaluate(()=>StableParade.cast);
  await move(382,831);
  await page.mouse.down();
  for(const i of [6,4,2,5,3,1,7])await move(cast[i][1],cast[i][2]);
  await page.mouse.up();
  await at('.pd-align').waitFor();
  assert(Math.abs(y-(await box()).y)<2,'集まった途端に指の位置が変わった');
  await tap('.pd-align');await page.waitForTimeout(1230);
  await move(400,811);await page.mouse.down();await page.mouse.up();
  if(full){
    await move(400,811);await page.mouse.down();await move(403,678);await page.mouse.up();
  }
  await page.waitForTimeout(250);await tap('.pd-snap');
  await at('.pd-keep').waitFor();
  if(full){
    await tap('.pd-retake');
    await at('.pd-tuning').waitFor();
    assert.equal(await at('.pd-strip').locator('.pd-pal:visible').count(),8);
    await tap('.pd-pal[data-id=poro]');
    await keyboard(['ArrowLeft','ArrowRight']);
    assert.match(await at('.pd-scene header').textContent(),/8 \/ 8/);
    assert.equal(await page.evaluate(()=>state.player.paradePhoto),undefined);
    await fit();
    await tap('.pd-snap');
    await at('.pd-keep').waitFor();
  }
  const fail=()=>page.evaluate(()=>{window.savedOrig=saveGame;saveGame=()=>false});
  const repair=()=>page.evaluate(()=>{saveGame=window.savedOrig;delete window.savedOrig});
  if(full){
    await fail();await tap('.pd-keep');
    assert.match(await at('.pd-tip').textContent(),/保存できません/);
    assert.equal(await page.evaluate(()=>state.player.paradePhoto),undefined);
    await repair();
  }
  await tap('.pd-keep');
  const shot=await page.evaluate(()=>state.player.paradePhoto);
  assert.equal(shot.heads[1],6);
  assert.equal(shot.poses[0][2],-1);
  if(full){
    assert(shot.poses[0][1]<720);
    const wait=page.waitForEvent('download');
    await tap('.pd-print');const download=await wait;
    const png=require('node:fs').readFileSync(await download.path());
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1600,2000]);
    await download.delete();
  }
  await tap('.pd-share');await at('.ig-cp-prev[data-parade=ready]').waitFor();
  const send=()=>tap('.pd-compose .navpop-go');
  if(full){
    await tap('.pd-compose .navpop-cancel');await tap('.pd-share');
    await fail();await send();assert.deepEqual(await status(),prior);
    assert.match(await at('.pd-compose .navpop-t').textContent(),/保存できません/);
    await repair();
  }
  await send();
  await at('.ig-detail img[data-parade=ready]').waitFor();
  assert.match(await at('.ig-detail').textContent(),/フガクがポロの後ろ/);
  const after=await status();
  assert.deepEqual(after.slice(0,2),prior.slice(0,2));
  assert.equal(after[3],prior[3]+1);
  const picture=()=>at('.ig-detail img').evaluate(img=>img.src);
  const photo=await picture();
  assert(photo.startsWith('data:image/'));
  assert.equal(await page.evaluate(()=>JSON.stringify(myPosts()[0]).includes('data:image/')),false);
  await tap('.pd-return');await at('.sj-welcome').waitFor();
  if(star)assert.equal(await at('.sj-close-up').getAttribute('data-id'),star);
  await tap('.pd-enter');await at('.pd-print:enabled').waitFor();
  if(full){
    await tap('.pd-reset');assert(await board.evaluate(e=>document.activeElement===e));await keyboard('7132546');
    await tap('.pd-align');await page.waitForTimeout(1150);
    await tap('.pd-snap');await tap('.pd-keep');
    assert.notDeepEqual(await page.evaluate(()=>state.player.paradePhoto),shot);
    await tap('.pd-close');
    await page.evaluate(()=>_igMyPostDetail(myPosts()[0]));
    await at('.ig-detail img[data-parade=ready]').waitFor();
    assert.equal(await picture(),photo);
    await tap('.pd-return');
  }else await tap('.pd-close');
  console.log('OK　八頭の記念撮影、Pyogram返信、カメラ指定の復帰'+(full?'、保存失敗、PNG、再撮影後の投稿':''));
}
module.exports={parade};
if(require.main===module||/play_stable_parade[.]cjs$/.test(process.argv[1]))(async()=>{
  const url=new URL('/index.html?chapter5preview=1&new=1&island=1&vnfast=180',process.argv[2]);
  assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
  const {chromium}=require('playwright');
  const browser=await chromium.launch({args:['--mute-audio'],executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(12000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('.sa-map');
    await page.evaluate(()=>{
      if(!window.chapter5Preview)throw Error('preview only');
      for(const id of StableParade.ids.slice(1))poroColEntry(id).scouted=true;
      renderShinganRace();
    });
    await page.locator('.sa-pin[data-id=stable]').tap();await page.locator('.sa-depart').tap();
    await page.locator('.sj-friendship[data-id=fugaku]').tap();await page.locator('.sj-first-frame').tap();
    const story=()=>page.evaluate(()=>state.player.shingan.festival.story);
    await page.locator('.sj-first-frame:enabled').waitFor();
    assert.equal((await story()).star,'fugaku');
    assert.equal((await story()).welcome,true);
    await page.evaluate(()=>renderShinganRace());
    assert.equal(await page.locator('.sj-close-up').getAttribute('data-id'),'fugaku');
    await parade(page,{full:true});
    await page.locator('.sj-first-frame').tap();
    await page.locator('.sa-back').tap();
    await page.locator('.sa-onward').waitFor();
    assert.match(await page.locator('.sa-onward').innerText(),/会場づくり/);
    assert.equal((await story()).star,null);
    await page.locator('.sa-onward').tap();
    await page.waitForFunction(()=>state.player.shingan.festival.story.reportStep==='works');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
