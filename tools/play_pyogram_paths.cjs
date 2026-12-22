// node tools/play_pyogram_paths.cjs http://127.0.0.1:8797 [--ride]
// 旗のある市街地まで行ける５話の試遊口。通常セーブには触れず、画面から印刷・返信・保存を試す。
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=new URL(process.argv[2]||'http://127.0.0.1:8797');
assert(root.protocol==='http:'&&['127.0.0.1','localhost'].includes(root.hostname));
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&works=1&street=1',root);
(async()=>{
  const browser=await chromium.launch({args:['--mute-audio','--enable-unsafe-swiftshader']});
  const faults=[];
  try{
    const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
    p.setDefaultTimeout(45000);
    p.on('pageerror',error=>faults.push(error.message));
    p.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))faults.push(m.text().slice(0,152))});
    const first=sel=>p.locator(sel).first();
    const tap=sel=>first(sel).tap();
    const shown=sel=>first(sel).waitFor({state:'visible'});
    const fit=async sel=>assert(await first(sel).evaluate(b=>{
      const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&b.contains(document.elementFromPoint(x,y));
    }),sel+' は表示直後にも押せる');
    const body=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.body.scrollWidth<=innerWidth));
    const title='.tik-tab:has-text("物語")',timeline='.yt-ch:has-text("崑崙タイムライン")',own='.ig-nav-b:has-text("自分の投稿")';
    const poster='.ig-detail img[data-course=ready]';
    const dismiss='.ig-detail .navpop-btns button:last-child';
    const same=()=>p.evaluate(()=>JSON.stringify([state.player.coins,state.player.completedRaces,ShintoWorks.read(state.player.shingan.festival.story).built,state.player.shingan.festival.active]));
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await shown('.kw-flight');
    const start=await same();
    await tap('.kw-print');await tap('.kn-pal[data-id=souten]');
    await shown('.kn-image[data-course=ready]');
    await tap('.kn-share');await shown('.ig-compose .ig-cp-prev[data-course=ready]');
    await tap('.ig-compose .navpop-go');await shown(poster);
    const ink=await first(poster).getAttribute('src');
    assert(ink.startsWith('data:image/'));
    await p.waitForTimeout(440);await tap('.ig-clip-detail');await shown('.ig-clip-detail[aria-pressed=true]');
    await tap('.kn-return');await shown('.kw-flight');
    await tap('.sf-back:visible:has-text("ホームへ戻る")');await shown(title);
    for(const [width,height] of [[320,568],[390,844],[1280,720]]){
      await p.setViewportSize({width,height});
      await tap(title);await shown('.yt-frame[data-course=ready]');await body();
      await tap('.yt-write');await shown('.ig-compose');await tap('.ig-compose .navpop-cancel');
      await tap(timeline);await shown(own);await p.waitForTimeout(430);await fit(own);await body();
      await p.locator('.ig-post').last().scrollIntoViewIfNeeded();await fit(own);
      await tap(own);await shown('.ig-saved-tab');await p.waitForTimeout(410);await fit('.ig-saved-tab');
      await tap('.ig-saved-tab');await tap('.ig-cell');
      await shown(poster);await p.waitForTimeout(400);await body();await fit('.kn-ride');
      assert.equal(await first(poster).getAttribute('src'),ink);
      await tap('.ig-enlarge');await shown('.ig-enlarge[aria-expanded=true]');
      await tap('.ig-enlarge');await shown('.ig-enlarge[aria-expanded=false]');
      await tap(dismiss);await tap('.topback-btn:has-text("物語・配信")');
      await tap('.yt-shot');await shown(poster);await shown('.ig-clip-detail[aria-pressed=true]');
      if(width===390&&process.argv.includes('--ride')){
        await tap('.kn-ride');await shown('.s5-street[aria-pressed=true]');await shown('.s5-shoot:enabled');
        await p.waitForTimeout(3800);await tap('.s5-shoot');await shown('.s5-print canvas');
        const angle=parseInt(await first('.rc-bearing-value').innerText(),10);
        assert(angle>=-180&&angle<=180);
        await tap('.s5-print button');await tap('.s5-next');await shown(poster);await fit('.kn-ride');
      }
      await tap(dismiss);await tap('.ig-nav-b:has-text("メッセージ")');
      await shown('.ig-dm-row');await tap('.ig-dm-row');await tap('.ig-dm-pop .navpop-go');
      await tap('.topback-btn:has-text("物語・配信")');await tap('.yt-page .topback-btn');
      await shown(title);assert.equal(await same(),start);assert.deepEqual(faults,[]);
      console.log(width,'観戦案内、長いフィードから自分の投稿、保存、拡大、手紙、ホーム OK');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
