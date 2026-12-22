// node tools/play_shinto_works.cjs http://127.0.0.1:8797
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
async function main(){
  const base=new URL(process.argv[2]||'http://127.0.0.1:8797');
  assert(['localhost','127.0.0.1'].includes(base.hostname));
  const browser=await chromium.launch({args:['--mute-audio'],executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:760},reducedMotion:'reduce'});
    const faults=[];
    page.on('pageerror',e=>faults.push(e.message));
    page.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,250))});
    const url=new URL('/index.html?chapter5preview=1&island=1&new=1&works=1',base);
    await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:180000});
    const at=sel=>page.locator(sel).first(),tap=sel=>at(sel).tap();
    const story=()=>page.evaluate(()=>state.player.shingan.festival.story);
    const fit=async()=>assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await at('.kw-board').waitFor();
    assert(await page.evaluate(()=>window.chapter5Preview&&shinganAllScouted()));
    await page.evaluate(()=>{
      Sfx.setMuted(true);
      if(Sfx.openingWind()!==null)throw Error('消音中の飛行音');
      Sfx.setMuted(false);Sfx.setVolume(1);
      window.windTrace={open:0,stop:0,sea:0,street:0,dive:0};
      const make=Sfx.openingWind;
      Sfx.openingWind=()=>{
        const wind=make(),x=window.windTrace;
        if(!wind)throw Error('風の音源がない');
        x.open++;
        return {
          follow(...a){
            if(!a.every(Number.isFinite))throw Error('風速か位置が不正');
            x.sea=Math.max(x.sea,a[2]);x.dive=Math.max(x.dive,a[3]);x.street=Math.max(x.street,a[4]);
            wind.follow(...a);
          },
          stop(){x.stop++;wind.stop()}
        };
      };
    });
    const baseline=await page.evaluate(()=>[state.player.coins,state.player.completedRaces,shinganRun(Object.fromEntries(SHINGAN_ROSTER.map(d=>[d.id,d.ab0.slice()]))).rows.map(d=>d.time)]);
    for(const [width,height] of [[320,568],[844,390],[1280,754],[360,760]]){
      await page.setViewportSize({width,height});await fit();
    }
    await tap('.kw-count');
    assert.equal(await page.locator('.kw-seat').count(),8);
    assert.equal(await page.locator('.kw-seat[data-ready=true]').count(),0);
    await tap('.kw-seat[data-id=fugaku]');await fit();
    assert.match(await at('.kw-signal').textContent(),/フガク/);
    await tap('.kw-tab[data-i="0"]');
    await tap('.kw-test');await at('.kw-test:enabled').waitFor();
    assert.equal(await at('.kw-next').count(),0);
    await at('.kw-pin').press('ArrowLeft');
    await tap('.kw-undo');
    await page.waitForFunction(()=>state.player.shingan.festival.story.works.drafts[0].pins[0]===0);
    await tap('.kw-subject');
    assert.match(await at('.kw-signal').textContent(),/ライオウ/);
    const session=await page.context().newCDPSession(page);
    const drag=async pins=>{
      await at('.kw-board').scrollIntoViewIfNeeded();
      const b=await at('.kw-board').boundingBox();
      for(const [i,n] of pins.entries()){
        const x=b.x+b.width*(.5+n/100),y=b.y+b.height*(1-(i+2)/8);
        await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]});
      }
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    };
    const roads=[[8,8,14,12,14],[12,18,10,-6,-14],[-11,-19,-2,17,10]];
    for(const [i,pins] of roads.entries()){
      if(process.argv.includes('--haul')){
        await tap('.kw-haul');
        const canvas=at('.kh-world');
        await page.waitForFunction(()=>document.activeElement?.matches('.kh-world')&&!document.querySelector('.kh-info').textContent.includes('荷造り'));
        await fit();
        const b=await canvas.boundingBox();
        await page.evaluate(()=>{
          const ctx=document.querySelector('.kh-world').getContext('2d'),draw=ctx.fillText;
          ctx.fillText=function(...args){
            draw.apply(this,args);
            if(args[0]==='いま！'&&!this.canvas.dataset.drop){
              this.canvas.dataset.drop='1';
              this.canvas.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true}));
            }
          };
        });
        for(let j=1;j<=3;j++){
          await canvas.evaluate(c=>delete c.dataset.drop);
          await page.touchscreen.tap(b.x+b.width*[.35,.41,.58][i],b.y+b.height*.41);
          await page.getByText('工事図に戻る',{exact:true}).waitFor({timeout:23000}).catch(async e=>{
            console.error(i,j,faults,await canvas.getAttribute('data-drop'),await at('.kh').innerText());throw e;
          });
          assert.equal((await story()).works.supply[i],j);
          if(j<3)await page.getByText('次の荷物へ',{exact:true}).click();
        }
        await page.getByText('工事図に戻る',{exact:true}).click();
        if(i===0){
          for(const [turn,j] of [0,3,3,0].entries()){ await tap('.kw-tool');await tap('.kw-pin[data-pin="'+j+'"]');
            if(turn===1)assert.match(await at('.kw-tool').textContent(),/1・4/);
          }
        }
        console.log('荷運び３個',i);
      }
      await drag(pins);
      if(!i){
        await tap('.kw-swap');
        await drag([-9,-17,-19,-11,-4]);
        assert.match(await at('.kw-tracing').textContent(),/破線/);
        await page.waitForFunction(()=>state.player.shingan.festival.story.works.drafts[0].pins[0]===-9);
        assert.deepEqual((await story()).works.copies[0].pins,pins);
        await page.evaluate(()=>renderShinganRace());
        assert.match(await at('.kw-tracing').textContent(),/破線/);
        if(process.env.WORKS_SCREEN){
          await at('.kw-signal').scrollIntoViewIfNeeded();
          await page.screenshot({path:process.env.WORKS_SCREEN+'-plans.jpg',quality:94});
        }
        await tap('.kw-swap');
        await page.waitForFunction(()=>state.player.shingan.festival.story.works.drafts[0].pins[0]===8);
        assert.deepEqual((await story()).works.drafts[0].pins,pins);
        assert.equal((await story()).works.built[0],null);
        await tap('.kw-undo');
        await page.waitForFunction(()=>state.player.shingan.festival.story.works.drafts[0].pins[0]===-9);
        await tap('.kw-swap');
        await page.waitForFunction(()=>state.player.shingan.festival.story.works.drafts[0].pins[0]===8);
        await fit();
      }
      if(i===1){
        await tap('.kw-tool');await tap('.kw-pin[data-pin="3"]');
        assert.match(await at('.kw-tool').textContent(),/4番/);
      }
      if(i===0){
        await page.waitForFunction(()=>state.player.shingan.festival.story.works.drafts[0].pins[0]===8);
        await page.evaluate(()=>{window.oldSave=saveGame;saveGame=()=>false});
        await tap('.kw-test');await at('.kw-alert').waitFor();
        assert(!(await story()).works.built[0]);
        await page.evaluate(()=>{saveGame=window.oldSave});
      }
      await tap('.kw-test');await at('.kw-open').waitFor();
      const saved=(await story()).works;
      assert.deepEqual(saved.built[i].pins,pins);
      assert.equal(await page.locator('.kw-subject.kw-star').count(),[3,2,3][i]);
      assert.equal(await page.locator('.kw-box:visible').count(),[3,2,3][i]);
      const box=page.locator('.kw-box:visible').last();
      await box.tap();
      const id=await box.getAttribute('data-id');
      assert.equal(await box.getAttribute('aria-pressed'),'true');
      assert((await at('.ss-site').innerText()).includes(await page.evaluate(id=>ShinganStands.voice(id),id)));
      await box.tap();
      await fit();
      if(process.argv.includes('--haul')){
        const frozen=JSON.stringify((await story()).works);
        await tap('.kw-inspect-flight');
        await tap('.kf-light');
        await at('.kf-checkpoints button').waitFor({timeout:46000});
        assert.match(await at('.kf-top b').innerText(),/\/5/);
        assert.equal(await page.locator('.kf-checkpoints button').count(),5);
        await tap('.kf-checkpoints button:last-child');
        assert.match(await at('.kf-menu h2').innerText(),/5番/);
        await tap('.kf-start');await tap('.kf-back');
        await at('dialog.kf').waitFor({state:'detached'});
        assert.equal(JSON.stringify((await story()).works),frozen);
        console.log('五つの鈴を下見、再挑戦、図面維持',i);
      }
      if(i!==2)await tap('.kw-next');
    }
    await session.detach();
    console.log('三工区・応援席八つ・保存失敗後の再下見 OK');
    await tap('.kw-count');
    assert.equal(await page.locator('.kw-seat[data-ready=true]').count(),8);
    await fit();
    await tap('.kw-seat[data-id=goka]');
    assert.match(await at('.kw-signal').textContent(),/ゴウカ/);
    assert.equal((await story()).works.selected,1);
    await tap('.kw-again');await at('.kw-pin').press('ArrowLeft');
    await tap('.kw-reset');await at('.kw-open').waitFor();
    for(const direction of ['ArrowLeft','ArrowRight']){
      await tap('.kw-again');await at('.kw-pin').press(direction);
      await tap('.kw-test');await at('.kw-compare').waitFor();
      assert(!await at('.kw-workers').isVisible());
      assert.match(await at('.kw-top').textContent(),/下見完了/);
      await tap('.kw-adopt');await at('.kw-open').waitFor();
      assert.equal((await story()).works.built[1].pins[0],direction==='ArrowLeft'?9:12);
    }
    console.log('新しい道を開通し、元の席を取り戻す');
    if(process.argv.includes('--plans')){assert.deepEqual(faults,[]);return}
    await tap('.sa-back');await at('.sa-map').waitFor();
    await tap('.sa-pin[data-id=inn]');
    assert.equal(await at('.sa-depart').getAttribute('data-event'),'inn');
    await tap('.sa-where');
    assert.equal(await at('.sa-depart').getAttribute('data-event'),'arena');
    assert.equal(await page.locator('.sa-main').count(),1);
    await fit();
    if(process.env.WORKS_SCREEN)await page.screenshot({path:process.env.WORKS_SCREEN+'-atlas.jpg'});
    console.log('夜市の選択から本編の場所へ。地図のまま復帰');
    await page.getByText('コースを見る　／　ポロと開通飛行',{exact:true}).tap();
    await at('.kw-flight').waitFor();
    assert.equal((await story()).works.built.filter(Boolean).length,3);
    assert.deepEqual(await page.locator('.kw-complete > *').evaluateAll(xs=>xs.slice(0,4).map(x=>Array.from(x.classList).find(c=>c.startsWith('kw-')))),['kw-flight','kw-preview','kw-print','kw-announce']);
    // 一周すべて、実際の操作面に入力。ゲーム内時刻と判定には書き込まない。
    await page.evaluate(()=>{
      const orig=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return /webgl/i.test(kind)?null:orig.call(this,kind,...args);
      };
    });
    await tap('.kw-preview');
    await at('.rc-wrap canvas').waitFor({state:'attached'});
    const views=page.locator('.s5-overlook button');
    assert.equal(await views.count(),9);
    await views.nth(1).tap();
    await at('.s5-overlook button[aria-pressed=true]').waitFor({timeout:8000});
    await tap('.s5-street');
    assert.match(await at('.s5-monitor').textContent(),/門前町/);
    assert.equal(await at('.s5-street').getAttribute('aria-pressed'),'true');
    const range=at('.s5-rail input[type=range]');
    assert(await range.evaluate(el=>el.valueAsNumber>600));
    await range.press('Home');
    assert.equal(await at('.s5-street').getAttribute('aria-pressed'),'false');
    await tap('.s5-next');
    await at('.s5-cinema').waitFor({state:'detached'});
    await tap('.kw-flight');await at('.kf-start:enabled').waitFor();
    assert.equal(await at('.kf-scene').getAttribute('data-mode'),'flat');
    // 離陸しなくても自分たちの１番の輪を狙える。鈴の数はまだ変わらない。
    const helm=at('.kf-helm input');
    await helm.press('Home');assert.equal(await helm.inputValue(),'-16');
    await helm.press('End');assert.match(await at('.kf-helm span').innerText(),/左へ/);
    await page.touchscreen.tap(95,168);
    assert(Number(await helm.inputValue())<0);
    await helm.press('Home');
    for(let j=0;j<32&&!await at('.kf-helm.kf-on').count();j++)await page.keyboard.press('d');
    assert(await at('.kf-helm.kf-on').isVisible());
    assert.match(await at('.kf-top b').innerText(),/0\s*\/\s*15/);
    await tap('.kf-start');await tap('.kf-top button:last-child');
    assert.equal(await helm.count(),0);
    assert.match(await at('.kf-start').textContent(),/続き/);
    await page.emulateMedia({reducedMotion:'no-preference'});
    let next='',steps=0;
    const course=await page.evaluate(()=>{
      const c=ShintoWorks.course({id:'race_lapan_shinto_grand',shintoProgram:'opening',shintoRoad:state.player.shingan.festival.story.works.built});
      return ShintoFlight.layout(c).map(g=>g.x);
    });
    await page.evaluate(()=>{
      const original=CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText=function(str,...rest){
        if(this.canvas.classList.contains('kf-glass')&&/^[海陸空町] [1-5]番/.test(str))window.currentNumber=str.split('　')[0];
        return original.call(this,str,...rest);
      };
    });
    const pane=await at('.kf-scene').boundingBox(),deadline=Date.now()+150000;
    // 再開前に読み取りを取り付ける。起動中の端末負荷で一番目を失わない。
    await tap('.kf-start');
    const seen=[];
    while(Date.now()<deadline){
      const [title,playing]=await page.evaluate(()=>[window.currentNumber,document.querySelector('.kf-menu').hidden]);
      if(!playing)break;
      if(title&&title!==next&&steps<19){
        next=title;seen.push(title);
        const gate='海陸空町'.indexOf(title[0])*5+Number(title[2])-1;
        assert.equal(gate,steps,seen.join(' → '));
        const x=pane.x+pane.width/2+course[steps++]*Math.min(460,pane.width-60)/32;
        await page.touchscreen.tap(x,pane.y+pane.height*.67);
      }
      await page.waitForTimeout(70);
    }
    await at('.kf-menu:not([hidden])').waitFor();
    console.log('開通飛行',steps,await at('.kf-menu').innerText());
    assert.equal(steps,19);
    await page.waitForFunction(()=>state.player.shingan.festival.story.works.best===15,null,{timeout:5000});
    const {works}=await story();
    assert.equal(works.company,7);
    assert.equal(works.pace.length,20);
    assert.match(await at('.kf-time').textContent(),/初記録/);
    await at('.kf-print').waitFor({timeout:5000});
    const [file]=await Promise.all([page.waitForEvent('download'),tap('.kf-top button:last-child')]);
    assert.match(file.suggestedFilename(),/8頭.png$/);
    const png=require('node:fs').readFileSync(await file.path());
    assert.equal(png.readUInt32BE(16),1800);assert.equal(png.readUInt32BE(20),1200);
    await file.delete();
    const frozen=JSON.stringify(await story());
    await tap('.kf-photos');
    assert(!await at('.kf-lens').isVisible());
    await at('.kf-rail').press('Home');
    await at('.kf-rail').press('ArrowRight');
    await tap('.kf-roll');await page.waitForTimeout(630);await tap('.kf-roll');
    assert(await at('.kf-rail').evaluate(e=>e.valueAsNumber>.01));
    await page.setViewportSize({width:844,height:390});
    await tap('.kf-jump button');await fit();
    const [shot]=await Promise.all([page.waitForEvent('download'),tap('.kf-top button:last-child')]);
    const frame=require('node:fs').readFileSync(await shot.path());
    assert.equal(frame.readUInt32BE(16),1800);assert(frame.readUInt32BE(20)<900);
    await shot.delete();
    const beforeTime=await at('.kf-rail').inputValue();
    await tap('.kf-practice');
    await at('.kf-drill:not([hidden])').waitFor();await fit();
    await tap('.kf-drill button');
    await at('.kf-drill:not([hidden])').waitFor();
    assert.match(await at('.kf-drill button').innerText(),/もう一度/);
    await tap('.kf-drill button');
    await tap('.kf-back');
    await at('.kf-review').waitFor();
    assert.equal(await at('.kf-rail').inputValue(),beforeTime);
    await at('.kf-rail').press('Escape');await at('.kf-done').waitFor();
    assert.equal(JSON.stringify(await story()),frozen);
    await page.setViewportSize({width:360,height:760});
    await tap('.kf-print');await at('.kn-paper img[data-course="ready"]').waitFor();
    assert(await page.evaluate(()=>ShintoNotice.photos('poro')[0].ref.eight));
    await tap('.kn-close');await tap('.kw-flight');
    await at('.kf-start:enabled').waitFor();
    assert.match(await at('.kf-time').textContent(),/自己ベスト/);
    await tap('.kf-start');await tap('.kf-back');await at('dialog.kf').waitFor({state:'detached'});
    // 下書きの試し飛び、比較、採用の取消と書込失敗は元の記録を壊さない。
    const old=(await story()).works;
    await tap('.kw-again');
    await at('.kw-pin').press('ArrowLeft');
    await tap('.kw-probe');await at('.kf-start:enabled').waitFor();
    assert.match(await at('.kf-top b').innerText(),/0\/5/);
    const draft=JSON.stringify(await story());
    await tap('.kf-start');
    await at('.kf-menu:not([hidden])').waitFor({timeout:65000});
    assert.match(await at('.kf-start').innerText(),/もう一度/);
    assert.equal(JSON.stringify(await story()),draft);
    await tap('.kf-back');
    await tap('.kw-test');await at('.kw-compare').waitFor();
    await fit();
    if(process.env.WORKS_SCREEN)await page.screenshot({path:process.env.WORKS_SCREEN+'-compare.jpg'});
    assert.match(await at('.kw-compare').textContent(),/フガク席がなくなる/);
    assert.match(await at('.kw-compare').textContent(),/15\/15・8頭/);
    const unchanged=async()=>{
      const saved=(await story()).works;
      for(const key of ['built','company','best','pace'])assert.deepEqual(saved[key],old[key]);
    };
    await unchanged();await tap('.kw-cancel');await unchanged();
    assert(await at('.kw-workers').isVisible());
    await tap('.kw-test');await at('.kw-compare').waitFor();
    await page.evaluate(()=>{window.oldSave=saveGame;saveGame=()=>false});
    await tap('.kw-adopt');await at('.kw-alert').waitFor();
    await unchanged();await page.evaluate(()=>{saveGame=window.oldSave});
    await tap('.kw-reset');await at('.kw-open').waitFor();await unchanged();
    console.log('下書きの飛行・応援席減少の確認・取消・保存失敗から復旧');
    await tap('.kw-announce');await at('.sr-town').waitFor();
    assert.deepEqual(await page.evaluate(()=>[state.player.coins,state.player.completedRaces,shinganRun(Object.fromEntries(SHINGAN_ROSTER.map(d=>[d.id,d.ab0.slice()]))).rows.map(d=>d.time)]),baseline);
    assert.equal((await story()).works.best,15);
    const sound=await page.evaluate(()=>windTrace);
    assert.equal(sound.open,sound.stop);
    assert.equal(sound.open,process.argv.includes('--haul')?12:6);
    assert(sound.street>.99&&sound.dive>.99&&sound.sea>.99);
    console.log('風と軒',sound);
    assert.deepEqual(faults,[]);
    console.log('PASS 開通飛行・再挑戦・公開練習、所持金と公式時計不変');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
