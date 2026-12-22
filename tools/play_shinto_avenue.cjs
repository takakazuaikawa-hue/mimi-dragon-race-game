// node tools/play_shinto_avenue.cjs http://127.0.0.1:8797
// 開通した会場を一周。入力は画面タップのみ。距離、ゲーム内時計、得点に書き込まない。
// --gallery は別検査。開通前に撮影用の別個体を計算して各区間の描画を照合。走破の検査には数えない。
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&works=1&street=1',process.argv[2]||'http://127.0.0.1:8797');
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
async function wind(browser){
  for(const sign of [-1,1,0]){
    const p=await browser.newPage();
    await p.evaluate(()=>{window.AudioContext=class extends OfflineAudioContext{constructor(){super(2,48000,48000)}}});
    await p.addScriptTag({path:require.resolve('../js/sfx.js')});
    const levels=await p.evaluate(async sign=>{
      const ctx=Sfx.context();
      Sfx.setMuted(!sign);
      const voice=Sfx.openingWind();
      voice?.follow(.91,sign*.89,0,0,1,1,1,sign*.92,1);
      const out=await ctx.startRendering();
      return [0,1].map(i=>{
        const a=out.getChannelData(i);
        const rms=(s,e)=>Math.sqrt(a.slice(s,e).reduce((v,x)=>v+x*x,0)/(e-s));
        return [rms(1800,8800),rms(38000,48000),a.reduce((v,x)=>Math.max(v,Math.abs(x)),0)];
      });
    },sign);
    await p.close();
    if(sign){
      const [near,far]=sign>0?levels.reverse():levels;
      assert(near[0]>far[0]*2&&near[0]>.001&&near[2]<.45);
      assert(near[1]<near[0]*.0001);
    }else assert(levels.flat().every(v=>v===0));
  }
  console.log('風の左右、無入力時の減衰、消音 OK');
}
(async()=>{
  const browser=await chromium.launch({args:['--mute-audio','--enable-unsafe-swiftshader']});
  try{
    await wind(browser);
    if(process.argv.includes('--audio'))return;
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const faults=[];
    p.on('pageerror',e=>faults.push(e.message));
    p.on('console',m=>{if(m.type()==='error'||/軽量表示に|軽量表示で開き/.test(m.text()))faults.push(m.text().slice(0,240))});
    if(process.argv.includes('--gallery')){
      const tour=new URL('/tools/play_island.html?tour=1',url);
      await p.goto(tour.href);
      const items=await p.locator('nav a').evaluateAll(links=>links.map(a=>[a.href,a.target,a.rel]));
      assert.equal(items.length,6);
      assert.equal(new Set(items.map(([url])=>url)).size,6);
      for(const [href,target,rel] of items){
        const u=new URL(href);
        assert.equal(u.origin,tour.origin);
        assert.equal(u.pathname,'/index.html');
        assert.equal(u.searchParams.get('chapter5preview'),'1');
        assert.equal(u.searchParams.get('new'),'1');
        assert.equal(target,'_blank');assert.equal(rel,'noopener');
      }
      for(const width of [320,900,390]){
        await p.setViewportSize({width,height:844});
        assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&Array.from(document.images).every(im=>im.naturalWidth)));
        if(process.argv.includes('--shots'))await p.screenshot({path:require('node:path').join(process.argv[process.argv.indexOf('--shots')+1],'hub-'+width+'.jpg'),fullPage:true});
      }
      console.log('六つの試遊入口、別タブ、画像、320・900・390幅 OK');
    }
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    const tap=sel=>p.locator(sel).tap();
    const shots=process.argv.includes('--shots')&&process.argv[process.argv.indexOf('--shots')+1];
    const sample=async name=>{
      if(shots)await p.screenshot({path:require('node:path').join(shots,'ride-'+name+'.jpg'),quality:91,type:'jpeg'});
    };
    await p.waitForSelector('.kw-flight');
    await p.evaluate(()=>{
      const stage=ShintoFlight.stage;
      ShintoFlight.stage=(...args)=>{
        window.watchFlight=()=>args[3];
        args[1].onAfterRender=renderer=>{
          const {calls,triangles}=renderer.info.render;
          window.frameLoad=[calls,triangles];
        };
        window.shopFlags=()=>args[1].getObjectsByProperty('name','応援幟 souten').length;
        return stage(...args);
      };
    });
    await tap('.kw-print');
    await tap('.kn-pal[data-id=souten]');
    await p.waitForSelector('.kn-image[data-course=ready]');
    await tap('.kn-share');
    await p.waitForSelector('.ig-compose .ig-cp-prev[data-course=ready]');
    await tap('.ig-compose .navpop-go');
    await p.waitForSelector('.ig-detail img[data-course=ready]');
    await tap('.kn-return');
    const gallery=process.argv.includes('--gallery');
    if(gallery)await p.evaluate(async()=>{
      await rcLoadChaseRuntime();
      const camera=rcChaseCamera;
      rcChaseCamera=(...args)=>window.testWorld=camera(...args);
    });
    await tap('.kw-flight');
    await p.waitForSelector('.kf-start:enabled');
    assert.equal(await p.locator('.kf-scene').getAttribute('data-mode'),'3d');
    assert.deepEqual(await p.evaluate(()=>watchFlight().course.survey.readers),['souten']);
    assert.equal(await p.evaluate(()=>shopFlags()),10);
    const pane=await p.locator('.kf-scene').boundingBox();
    await sample('ready');
    if(gallery){
      await p.waitForFunction(()=>watchFlight().goals.every(g=>!g.who||_rcRigV2Ok(g.who)));
      await p.evaluate(()=>{
        const s=ShintoFlight.create(watchFlight().course),reel=ShintoFlight.film();
        reel.expose(s);
        while(!s.done){
          s.target=s.goals[s.next]?.x||0;
          ShintoFlight.step(s,1/30);
          reel.expose(s);
        }
        window.galleryFrame=(j,angle,w,h)=>{
          const shot=typeof angle==='string'&&angle.startsWith('pair-')?ShintoFlight.tandem(s.course,angle.slice(5),j,2.5):angle==='practice'?reel.cut(s,j):reel.frame(s,s.goals[j].when-.26,angle);
          testWorld.fly(shot,w,h);
          return testWorld.surface.toDataURL('image/jpeg',.96);
        };
      });
      const portraits=[[0,'pair-raiou',390,540],[1,'pair-fugaku',390,540],[2,'pair-yomi',780,360],[3,'pair-souten',390,540]];
      for(const [j,angle,w,h] of process.argv.includes('--pairs')?portraits:[[1,1.02,360,740],[6,1.02,360,740],[11,.5,740,360],[16,1.02,360,740],[16,0,820,430],[17,null,960,480],[16,2,960,480],[16,'practice',390,844]]){
        const frame=await p.evaluate(args=>galleryFrame(...args),[j,angle,w,h]);
        console.log('区間と角度・描画回数・三角形',j,angle,await p.evaluate(()=>frameLoad));
        assert(frame.length>8000);
        if(shots)require('node:fs').writeFileSync(require('node:path').join(shots,'gallery-'+j+'-'+angle+'.jpg'),Buffer.from(frame.split(',')[1],'base64'));
      }
      assert.equal(await p.evaluate(()=>watchFlight().t),0);
      await tap('.kf-back');
      assert.deepEqual(faults,[]);
      console.log(process.argv.includes('--pairs')?'同行撮影４地点、開始前の時計、シェーダー OK':'別個体の描画7枚と練習開始。立体表示、開始前の時計、シェーダー OK');
      return;
    }
    await tap('.kf-start');
    const start=Date.now(),seen=new Set();
    let last=-1;
    while(Date.now()-start<720000){
      const {k,x,score,done}=await p.evaluate(()=>{
        const s=watchFlight();
        return {k:s.next,x:s.goals[s.next]?.x,score:s.score,done:s.done};
      });
      if(done)break;
      if(last!==k&&x!=null){
        last=k;seen.add(k);
        const point=pane.x+pane.width/2+x*Math.min(460,pane.width-60)/32;
        await p.touchscreen.tap(point,pane.y+pane.height*.68);
        console.log(k,score,Math.round((Date.now()-start)/1000));
        if([2,7,11,16,17].includes(k))await sample(k);
      }
      await p.waitForTimeout(55);
    }
    await p.waitForSelector('.kf-done',{timeout:5000});
    const stats=await p.evaluate(()=>{
      const s=watchFlight();
      return [s.score,s.friends.length,s.perfect,s.rescued,s.t];
    });
    console.log('実時間で一周',stats,Math.round((Date.now()-start)/1000));
    assert.equal(seen.size,19);
    assert.equal(stats[0],15);
    assert.equal(stats[1],7);
    await p.waitForSelector('.kf-print');
    assert.match(await p.locator('.kf-time').innerText(),/初記録/);
    await sample('arrived');
    if(shots){
      const [photo]=await Promise.all([p.waitForEvent('download'),tap('.kf-top button:last-child')]);
      await photo.saveAs(require('node:path').join(shots,'ride-photo.png'));
      await photo.delete();
    }
    await tap('.kf-photos');
    await p.waitForSelector('.kf-review');
    await sample('town');
    assert(await p.locator('.kf-lens').isVisible());
    for(const i of [0,1,2,3]){
      await p.locator('.kf-jump button').nth(i).tap();
      assert.equal(await p.locator('.kf-jump button').nth(i).getAttribute('aria-pressed'),'true');
      await sample('zone'+i);
    }
    await tap('.kf-roll');await p.waitForTimeout(880);await tap('.kf-roll');
    await tap('.kf-lens');
    await sample('tail');
    await tap('.kf-lens');
    await p.locator('.kf-jump button').nth(3).tap();
    const oldAt=await p.locator('.kf-review input[type=range]').inputValue();
    const original=()=>p.evaluate(()=>{
      const s=watchFlight();
      return JSON.stringify([s.t,s.score,s.friends,s.goals,s.pace]);
    });
    const oldTrip=await original();
    await tap('.kf-practice');
    await sample('practice');
    await tap('.kf-drill button:first-of-type');
    const target=await p.evaluate(()=>watchFlight().goals[16].x);
    await p.touchscreen.tap(pane.x+pane.width/2+target*Math.min(460,pane.width-60)/32,pane.y+pane.height*.68);
    await p.waitForSelector('.kf-drill:not([hidden])',{timeout:90000});
    await sample('comparison');
    const reply=await p.locator('.kf-drill b').innerText();
    assert.match(reply,/鳴った|が来た/);
    await tap('.kf-back');
    assert.equal(await p.locator('.kf-review input[type=range]').inputValue(),oldAt);
    assert.equal(await original(),oldTrip);
    console.log('門前町を飛び直し、映像の時刻と記録を維持',reply);
    if(shots){
      const [photo]=await Promise.all([p.waitForEvent('download'),tap('.kf-top button:last-child')]);
      assert.match(photo.suggestedFilename(),/秒.png$/);
      await photo.saveAs(require('node:path').join(shots,'ride-city.png'));
      await photo.delete();
    }
    await tap('.kf-back');await p.waitForSelector('.kf-done');
    assert.equal(await p.locator('.kf-scene').getAttribute('data-mode'),'3d');
    await tap('.kf-back');
    await p.waitForSelector('dialog.kf',{state:'detached'});
    assert.deepEqual(faults,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
