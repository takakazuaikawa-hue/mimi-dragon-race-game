'use strict';
// node tools/play_island_airmail.cjs http://127.0.0.1:8797 [optional-shot-directory]
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const url=new URL('/index.html?chapter5preview=1&new=1&island=1&vnfast=180',process.argv[2]);
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
async function main(){
  const browser=await chromium.launch({args:['--mute-audio'],executablePath:process.env.CHROMIUM_PATH||undefined});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  const at=s=>page.locator(s).first(),tap=s=>at(s).tap();
  const snap=async name=>{
    if(process.argv[3])await page.screenshot({path:path.join(process.argv[3],'mail-'+name+'.png')});
  };
  const fit=async()=>{
    const d=await at('.am-book[open]').evaluate(e=>[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]);
    assert(d[1]-d[0]<2,'横に切れる '+d);
    if(await at('.am-game').count())assert(d[3]-d[2]<3,'縦に切れる '+d);
  };
  async function aim(x,y,drag=false){
    const b=await at('.am-view').boundingBox();
    const X=b.x+x*b.width/1000,Y=b.y+y*b.height/670;
    if(!drag)return page.touchscreen.tap(X,Y);
    await page.mouse.move(b.x+30,b.y+b.height*.76);
    await page.mouse.down();
    await page.mouse.move(X,Y,{steps:6});
    await page.mouse.up();
  }
  const collection=()=>page.evaluate(()=>IslandMail.collection(state.player));
  const open=async id=>{
    await page.evaluate(id=>IslandMailUI.start(id),id);
    await at('.am-game').waitFor();
    await page.waitForFunction(id=>_rcRigV2Ok(id),id);
    await fit();
  };
  const close=async()=>{
    await tap('.am-game .am-close');
    await at('.am-game').waitFor({state:'detached'});
  };
  try{
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await tap('.am-invite');
    await fit();
    await snap('map');
    assert.equal(await page.locator('.am-site').count(),8);
    await tap('.am-site[data-mail=poro]');
    await tap('.kmr-tap');
    await at('.kmr-tap').waitFor({state:'detached'});
    // 招待状からの行き先なら、着いたときにはもう構えている。
    await at('.am-game[open] .am-view').waitFor({state:'visible'});
    await fit();
    assert.deepEqual(await collection(),[]);
    await page.evaluate(()=>{window._testSave=saveGame;saveGame=()=>false});
    await page.keyboard.press('Space');
    await tap('.am-foot button:nth-child(3)');
    await page.waitForTimeout(530);
    assert.equal(await at('.am-foot button:nth-child(3)').innerText(),'再開');
    await tap('.am-foot button:nth-child(3)');
    await page.getByText('もう一度保存',{exact:true}).waitFor();
    assert.deepEqual(await collection(),[]);
    await page.evaluate(()=>{saveGame=window._testSave});
    await tap('.am-foot .am-main');
    await at('.am-got').waitFor();
    assert.equal((await collection()).length,1);
    await tap('.am-foot button:first-child');
    assert.match(await at('.am-live').innerText(),/ポロと半秒/);
    const best=await collection();
    await aim(910,345,true);
    await at('.am-pace').waitFor({state:"visible"});
    await at('.am-got').waitFor();
    assert.match(await at('.am-live').innerText(),/並走 [1-9][0-9]%/);
    assert.match(await at('.am-help').innerText(),/0\.\d\d秒/);
    assert.deepEqual(await collection(),best);
    await fit();
    await close();
    await tap('.am-all');
    assert.equal(await page.locator('.am-seal').count(),1);
    await tap('.am-map .am-close');
    console.log('島めぐり・一時停止・保存失敗から復帰');
    const tries={fugaku:[693,282],goka:[521,478],raiou:[693,282],souten:[693,114],yomi:[564,86],phenix:[564,86],glaze:[822,226]};
    for(const [id,[x,y]] of Object.entries(tries)){
      if(id==='goka')await page.setViewportSize({width:844,height:390});
      if(id==='raiou')await page.setViewportSize({width:320,height:568});
      if(id==='phenix')await page.setViewportSize({width:1220,height:800});
      if(id==='glaze')await page.emulateMedia({reducedMotion:'reduce'});
      await open(id);
      if(id==='fugaku'){
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowDown');
        assert.equal(await page.locator('button.am-gust:disabled').count(),2);
        await page.getByText('軌道を残して、もう一度',{exact:true}).tap();
        assert.equal((await collection()).length,1);
      }
      await snap(id+'-before');
      await aim(x,y,id!=='goka');
      await at('.am-got').waitFor({timeout:22000});
      await page.waitForTimeout(1570);
      await fit();
      await snap(id);
      const found=(await collection()).find(k=>k.id===id);
      assert(found?.pair,id+'と並走');
      console.log(id,found.code);
      await close();
    }
    const final=await collection();
    assert.equal(final.length,8);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.IslandMailUI?.active());
    assert.deepEqual(await collection(),final);
    if(!await at('.am-invite').isVisible())await page.evaluate(()=>renderShinganRace());
    await at('.am-invite').waitFor();
    await tap('.am-invite');
    assert.equal(await page.locator('.am-seal').count(),8);
    assert.match(await at('.am-summary').textContent(),/八人から/);
    for(const [id,width,height] of [['goka',320,568],['glaze',844,390],['souten',390,844]]){
      await page.setViewportSize({width,height});
      await tap('.am-site[data-mail='+id+']');
      const card=at('.am-letter');
      await card.waitFor();
      assert(await card.evaluate(d=>d.scrollWidth<=d.clientWidth+1),'返事がはみ出した '+id);
      const {answer,person}=await page.evaluate(id=>IslandMail.sites[id],id);
      assert((await card.innerText()).includes(answer));
      assert((await card.innerText()).includes(person));
      if(id==='goka'){
        await tap('.am-review');
        await at('.am-got').waitFor({timeout:22000});
        await close();
        assert.deepEqual(await collection(),final);
      }
      await tap('.am-letter .am-close');
    }
    await tap('.am-map .am-close');
    assert.deepEqual(errors,[]);
    console.log('PASS 招待状8通、再読込、タッチとドラッグ、キーボード、横画面、動きを減らす設定');
  }catch(e){
    await snap('fail');
    console.log(errors,await page.locator('body').innerText().then(t=>t.slice(-240)));
    throw e;
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
