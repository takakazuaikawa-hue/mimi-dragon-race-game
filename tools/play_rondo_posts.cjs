'use strict';
// Local preview only. Play from the first chamber, leave, post, and follow the reader to the water.
const assert=require('node:assert/strict');
const {observe,play}=require('./play_rondo_ruins.cjs');
const {chromium}=require('playwright');
(async()=>{
  const u=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=ruins',process.argv[2]||'http://127.0.0.1:8797');
  assert(u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname));
  const field=process.argv.includes('--wind');
  if(field)u.searchParams.set('vnfast','100');
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const tap=s=>p.locator(s).tap({timeout:8000});
    await p.goto(u.href,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('.rd-entry');await observe(p);
    const n=await p.evaluate(()=>myPosts().length);
    await play(p,{retreat:true});
    await tap('.sa-pin[data-id=rondo]');
    await tap('.sa-depart[data-event=rondo]');
    await tap('.rd-album-open');
    await tap('.rd-grid [data-place=yard]');
    await tap('.rd-share');
    await p.locator('.ig-cp-prev[data-drawing=yard]').waitFor();
    assert.equal(await p.locator('.ig-cp-thumb[data-drawing]').count(),1);
    await p.keyboard.press('Escape');
    await p.waitForSelector('.ig-compose',{state:'detached'});
    assert.equal(await p.evaluate(()=>myPosts().length),n);
    await tap('.rd-share');
    await tap('.ig-cp-thumb:not([data-drawing]) >> nth=0');
    assert.equal(await p.locator('.ig-cp-prev').getAttribute('data-drawing'),null);
    await tap('.ig-cp-thumb[data-drawing=yard]');
    await tap('.ig-compose .navpop-go');
    await p.locator('.ig-detail [data-drawing=yard]').waitFor();
    const entry=await p.evaluate(()=>myPosts()[0]);
    assert.equal(entry.subject.id,'yard');
    assert.equal(entry.replies[0].spotId,'ryu_mizunomi');
    assert.equal(await p.locator('.ro-window').count(),0);
    await tap('.ig-detail .navpop-go');
    await tap('.ig-cell[data-drawing=yard]');
    await tap('.ig-detail .secondary');
    await p.getByText('竜の水のみ場',{exact:true}).first().waitFor({timeout:10000});
    assert.equal(await p.evaluate(()=>state.ui.screen),'konron_map');
    if(field){
      const see=async()=>{
        await p.locator('.kmr--in').waitFor({timeout:6000});
        await p.waitForTimeout(450);await tap('.kmr');
        await p.waitForSelector('.kmr',{state:'detached'});
        await p.waitForTimeout(1100);
        for(let i=0;i<8;i++){
          if(await p.locator('.ipg-x').isVisible())await tap('.ipg-x');
          else if(!await p.locator('.dlg-overlay:not(.hidden)').count()&&i>=2)break;
          await p.waitForTimeout(750);
        }
      };
      await see();
      assert.equal(await p.locator('[data-observe=trace_toes] [data-drawing=yard]').count(),1);
      await tap('[data-observe=trace_toes]');
      assert.match(await p.locator('.id-reader[data-thread=yard]').innerText(),/風見の櫓/);
      await tap('.id-reader[data-thread=yard]');await see();
      assert.equal(await p.locator('[data-observe=trace_quill] [data-drawing=yard]').count(),1);
      await tap('[data-observe=trace_quill]');
      await tap('.id-open-notes');
      await tap('[data-hypothesis=wind_flags]');
      await tap('.id-case[data-case=dragon_trace] .id-primary');await see();
      const scene=p.locator('.id-wind-view');
      await scene.locator('img').evaluate(img=>img.decode());
      await expectFrame(0,'gust');
      async function expectFrame(n,method){
        assert.equal(await p.locator('[data-wind-frame][aria-pressed=true]').getAttribute('data-wind-frame'),String(n));
        assert.equal(await p.locator('.id-wind .id-method:visible').getAttribute('data-method'),method);
        const box=await scene.boundingBox();
        assert(box && box.width>210 && box.y>=0 && box.y+box.height<=740,JSON.stringify(box));
        if(process.env.RONDO_SHOTS)await p.screenshot({path:process.env.RONDO_SHOTS+'/flags-'+n+'.png'});
      }
      await scene.tap();await expectFrame(1,'lull');
      await tap('[data-wind-frame="0"]');await tap('[data-method=gust]');
      assert.equal(await p.locator('[data-rondo=wind]').count(),0);
      assert(await p.locator('[data-method=gust]').isDisabled());
      await tap('[data-wind-frame="1"]');await tap('[data-wind-frame="2"]');
      await expectFrame(2,'distance');
      await tap('[data-method=distance]');
      await tap('[data-letter=yard] summary');
      assert.match(await p.locator('[data-letter=yard] p:visible').innerText(),/風がやむ/);
      await tap('[data-rondo=wind]');await see();
      await tap('.rd-entry .ro-primary');
      await tap('.rd-bar button:last-child');
      assert.match(await p.locator('.rd-field').innerText(),/セラム/);
      await tap('.rd-book .ro-primary');
      for(let i=0;i<5;i++){
        await p.keyboard.press('ArrowUp');
        await p.waitForFunction(()=>!document.querySelector('.rd-predict').disabled);
      }
      const step=await p.evaluate(()=>{
        const r=observed(),[point,wait]=[...RondoRuins.windMap(r)].at(-1)||[];
        return point===undefined?null:{point,wait,xy:tilePosition(point)};
      });
      if(step){
        await tap('.rd-fly');
        assert.match(await p.locator('.rd-say').innerText(),/セラム/);
        await p.touchscreen.tap(...step.xy);
        await tap('.rd-plan .ro-primary');
        await p.waitForFunction(()=>observed().rides===1&&!document.querySelector('.rd-predict').disabled);
        assert.deepEqual(await p.evaluate(()=>[observed().room.player,observed().steps,observed().hp]),[step.point,6+step.wait,6]);
      }
      console.log('水のみ場→風見の櫓→一巡目は外れ→セラム→元宮へ帰還',step);
      await tap('.ro-exit');await tap('.rd-leave .ro-sub');
      await p.waitForSelector('.ro-window',{state:'detached'});
    }
    u.search='?chapter5preview=1&vnfast=100';
    await p.goto(u.href,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof state!=='undefined'&&state.player?.rondoTrip);
    assert.deepEqual(await p.evaluate(()=>myPosts()[0]),entry);
    await p.evaluate(()=>renderSns('feed'));
    assert.equal(await p.locator('.ig-post-img[data-drawing=yard]').count(),1);
    if(field){
      await tap('.ig-comline [data-thread=yard]');
      assert.equal(await p.locator('.id-finding [data-letter=yard]').count(),1);
    }
    if(field&&process.argv.includes('--race')){
      await tap('.rj-watch-routes [data-watch] >> nth=0');
      await p.locator('.rj-watch[open]').waitFor({timeout:8000});
      await p.waitForTimeout(700);
      for(let i=0;i<6&&await p.locator('.dlg-overlay:not(.hidden)').count();i++){
        const skip=p.locator('.dlg-overlay:not(.hidden)').getByText(/スキップ/).first();
        if(await skip.isVisible())await skip.tap({timeout:2500}).catch(()=>{});
        await p.waitForTimeout(550);
      }
      await tap('.rj-watch [data-guess=rise]');
      await tap('.rj-watch [data-guess=rise]');
      assert.equal(await p.evaluate(()=>state.current.fieldWatchDraft),null);
      await tap('.rj-watch [data-guess=hold]');
      await p.locator('.bet-pick-card').filter({hasNotText:'セラム'}).first().tap();
      await p.getByRole('button').filter({hasText:'この予想で観る'}).first().tap();
      await p.locator('.bcf-chip').nth(2).tap();await tap('.bcf-go');
      await p.locator('.rc-spd').filter({hasText:'3×'}).tap({timeout:35000});
      assert.equal(await p.evaluate(()=>state.current.fieldWatch.guess),'hold');
      await p.locator('.rc-next').tap({timeout:120000});
      await p.locator('.rj-replay').waitFor({timeout:18000});
      const snapshot=()=>p.evaluate(()=>[state.player.coins,state.player.completedRaces,state.current.bet,state.current.raceResult.entries.map(e=>[e.dragon.id,e.rank,e.finalPower])]);
      const result=await snapshot();
      assert(!result[2].selections.includes('seram'));
      await tap('.rj-replay');
      await p.waitForSelector('.s5-cinema #rc-play',{timeout:30000});
      await tap('.s5-marks button >> nth=0');
      await p.waitForSelector('.s5-marks button[aria-pressed=true]');
      for(const [width,height] of [[320,568],[568,320],[390,844]]){
        await p.setViewportSize({width,height});
        await p.waitForTimeout(900);
        const sizes=await p.evaluate(()=>{
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          const {x,y,width,height}=rect('.s5-next');
          const next=document.elementFromPoint(x+width/2,y+height/2)?.closest('.s5-next');
          return [!!next,rect('.rc-stage').width,rect('.rc-stage').height,rect('.s5-rail').top-rect('.rc-controls').bottom];
        });
        assert(sizes[0]&&sizes[1]>=280&&sizes[2]>=280&&sizes[3]>=-2,JSON.stringify({width,sizes}));
      }
      await tap('.s5-next');
      assert.deepEqual(await snapshot(),result);
      await tap('.rj-pin');
      const pinned=await p.evaluate(()=>state.player.readingNotes.at(-1));
      assert.equal(pinned.fieldWatch.guess,'hold');
      assert.deepEqual(await snapshot(),result);
      console.log('島→レース→区間の追尾→抜き合いの頭出しと回転→手帖',pinned.fieldWatch);
    }
    if(field&&process.argv.includes('--pair')){
      // The sketch, reply and discovery above are real play. Only jump over the scout campaign.
      await p.evaluate(()=>{
        if(!window.chapter5Preview)throw Error('試遊のみ');
        const p=state.player;
        for(const d of SHINGAN_ROSTER)p.collection[d.id]={...p.collection[d.id],scouted:true,seen:true,unlocked:true};
        const r=ShinganFestival.restore(p),s=r.story||{};
        r.story={...s,step:'island',island:1,report:1,atlas:1,journal:1,...ShinganAtlas.visit(s,'flag').patch,
          pin:'arena',paperStage:'dispatch',reportStep:'dispatch',welcome:true};
        (p.shingan??={}).festival=r;
        if(!saveGame())throw Error('試遊保存');
        renderShinganRace();
      });
      await p.locator('.sj-invite').waitFor({timeout:9000});
      if(await p.locator('.sj-invite').getAttribute('aria-pressed')!=='true')await tap('.sj-invite');
      await tap('.sj-choose [data-id=goka]');
      await tap('[data-other=poro]');
      await tap('.sj-record');
      await p.waitForSelector('.sj-capture',{timeout:30000});
      const move=async v=>p.locator('.sj-handle input').evaluate((b,x)=>{b.value=x;b.dispatchEvent(new Event('input'))},v);
      await move(400);await tap('.sj-capture');await tap('.sj-switch-shot');
      assert.match(await p.locator('.sj-caption b').innerText(),/ポロ/);
      await move(620);
      assert.match(await p.locator('.sj-caption b').innerText(),/ゴウカ/);
      await tap('.sj-capture');await tap('.sj-switch-shot');await tap('.sj-capture');
      await p.waitForSelector('.sj-spread');
      const verify=async()=>{
        assert.equal(await p.locator('.sj-print-play').count(),2);
        assert.match(await p.locator('.sj-print-play').last().innerText(),/水番.*ポロ/s);
        const records=await p.evaluate(()=>{
          const s=state.player.shingan.festival.story,d=ShinganJournal.pages(s)[0];
          const {side,...solo}=s.clips[0];
          return [d.source.rondo,d.side,d.id,d.shutter,d.orders===ShinganJournal.pages({...s,clips:[solo]})[0].orders];
        });
        assert.deepEqual(records,['yard','poro','goka',620,true]);
      };
      await verify();
      await p.reload({waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>typeof state!=='undefined'&&state.player?.shingan?.festival);
      await p.evaluate(()=>renderShinganRace());
      await verify();
      await p.locator('.sj-print-play').last().tap();
      await p.waitForSelector('.s5-cinema #rc-play',{timeout:30000});
      assert.match(await p.locator('.s5-monitor').innerText(),/ポロ/);
      await tap('.s5-next');
      await p.getByRole('button',{name:'撮り直す',exact:true}).tap();
      assert.equal(await p.locator('[data-other=poro]').getAttribute('aria-pressed'),'true');
      await p.getByText('元の写真を残す',{exact:true}).tap();
      await p.waitForSelector('.sj-spread');
      await verify();
      console.log('元宮から届いた絵→読者と二台で撮影→別視点→再読込→撮り直し取消 OK');
    }
    assert.deepEqual(errors,[]);
    console.log('第２層で帰還 → 手帖 → 取消 → 石段の絵を投稿 → 返信から竜の水のみ場 → 再読込後もフィードに掲載');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
