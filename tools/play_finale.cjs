'use strict';
// Optional Playwright smoke test. Use a local static server, e.g.
// node tools/play_finale.cjs http://127.0.0.1:8797 [miss|pier|stall]
// FINALE_WIDTH / HEIGHT / VN_MS / REDUCED / BROADCAST_ONLY / TOUCH / PHOTO / DRAG / CHEER
// FINALE_AIR (fly the intro) / FINALE_TRIP (lake to opening; use with TOUCH=1) / FINALE_RONDO (fixture only) / FINALE_CARDS / ALL_REPLAYS / SWAP / SAVE_CARD
// FINALE_ENCORE / MARKET_ONLY (night market and resume) / NOTICE / OPENING (with NOTICE) / FOLD / WIRE / LAKE / COMPARE / TEAM / STAR / FOLLOW
// FINALE_BATON (開通と練習後の応援、払戻の比較、隣の席)
// FINALE_HISTORY / FRIENDS / ROBE / INK (with TRIP) / MAIL / PARADE / DIRECT / SAVE_GIFTS
// FINALE_WALK / NORMAL / ARCHIVE / RETAKE / CLUB / ROLLBACK
// FINALE_ISLAND / SHORT / ORDER=201 / LEARN=yomi24 / KEEP / REALTIME / DETOUR / FIELD
// FINALE_FULL_ROLL=1 で、音声選択からの会話とロールを演出時間どおり再生する。
// New browser context, no persistent profile.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=new URL('/index.html?chapter5preview=1&vnfast=100',process.argv[2]);
assert(url.protocol==='http:' && ['127.0.0.1','localhost'].includes(url.hostname));
const option=k=>process.env['FINALE_'+k];
const flag=k=>option(k)==='1';
const vnMs=Number(option('VN_MS'))||100;
url.searchParams.set('vnfast',String(vnMs));
const miss=process.argv[3]==='miss';
const pier=process.argv[3]==='pier';
const width=Number(option('WIDTH'))||(pier?1200:miss?360:390);
const height=Number(option('HEIGHT'))||(miss?675:844);
const pick=pier?'フガク':miss?'ライオウ':'ソウテン';
const short=flag('SHORT'),jump=flag('ISLAND'),slow=flag('REALTIME');
if(jump)url.searchParams.set('island','1');
const tip=miss?'ガンド':'ロッソ';
async function approach(page){
  const photo=flag('DETOUR')||flag('FIELD');
  const moves=await page.evaluate(photo=>{
    const q=[[_stalk,[]]],seen=new Set();
    for(let i=0;i<q.length;i++){
      const [s,walk]=q[i];
      if(s.reached){
        if(!photo||s.glimpse)return walk;
        continue;
      }
      const key=[s.turn,s.mimi.c,s.mimi.r,s.drg.c,s.drg.r,s.drg.dir,s.moveStreak,s.alarm,s.sleeping,s.sweeping,s.glimpse].join();
      if(seen.has(key))continue;
      seen.add(key);
      for(const [dc,dr,key] of [[0,-1,'ArrowUp'],[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,0,'Space'],[0,1,'ArrowDown']]){
        const child=stalkStep(s,dc,dr);
        if(child&&!child.loss&&child.turn<=12&&child.alarm===0)q.push([child,walk.concat({key,c:child.mimi.c,r:child.mimi.r,glimpse:!!child.glimpse})]);
      }
    }
  },photo);
  assert(moves?.length);
  let taken=false;
  for(const [index,step] of moves.entries()){
    if(flag('TOUCH')){
      const cell=step.key==='Space'?'.stalk-wait':'.stalk-cell.go[data-c="'+step.c+'"][data-r="'+step.r+'"]';
      await page.locator(cell).tap({timeout:18000});
    }else await page.keyboard.press(step.key);
    const check=await page.evaluate(()=>[_stalk.turn,_stalk.mimi.c,_stalk.mimi.r]);
    assert.deepEqual(check,[index+1,step.c,step.r],'スカウト一歩の照合 '+JSON.stringify(moves.slice(0,index+1)));
    if(photo&&!taken&&step.glimpse){
      taken=true;
      await page.locator('.sk-observe').click();
      const frame=page.locator('.sk-zoom[open]');
      await frame.locator('img').evaluate(im=>im.decode());
      const left=await page.evaluate(()=>_stalk.turn);
      await page.keyboard.press('ArrowUp');
      assert.equal(await page.evaluate(()=>_stalk.turn),left,'写真を見ている間は移動しない');
      await frame.locator('button').click();
    }
  }
  await page.waitForSelector('.stalk-wrap [data-pos]',{timeout:8000});
  if(photo){
    assert.equal(taken,true);
    await page.locator('.sk-observed .sp-view img').evaluate(im=>im.decode());
  }
  return moves;
}
async function befriend(page,id){
  const talk={goka:'たび',raiou:'そら',souten:'うた',yomi:'たび',phenix:'そら',fugaku:'ひみつ',glaze:'ひみつ'};
  await page.locator('.sj-pin[data-id="'+id+'"]').click();
  await page.locator('.sj-leave').click();
  await page.waitForSelector('.stalk-board');
  const path=await approach(page);
  const fault=flag('SAVE_GIFTS')&&id==='fugaku';
  const original=fault&&await page.evaluate(id=>{
    window._friendSave=saveGame;
    saveGame=()=>false;
    return JSON.stringify(state.player.collection[id]);
  },id);
  await page.locator('.stalk-wrap [data-pos]').filter({hasText:talk[id]}).click();
  if(fault){
    await page.locator('.sk-retry-friend').waitFor();
    assert.equal(await page.evaluate(id=>JSON.stringify(state.player.collection[id]),id),original);
    await page.evaluate(()=>{saveGame=window._friendSave});
    await page.locator('.sk-retry-friend').click();
    assert.equal(await page.evaluate(id=>dragonAffection(id),id),Math.min(100,(JSON.parse(original).affection||0)+12));
    console.log('仲間・好感度・断章の再保存');
  }
  await page.locator('.scw-pop .navpop-go').click();
  await page.waitForSelector('.sj-pin.sj-friend[data-id="'+id+'"]');
  assert(await page.evaluate(id=>shinganScouted(id),id));
  return path;
}
async function main(){
  const browser=await chromium.launch({args:['--mute-audio'],executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const context=await browser.newContext({viewport:{width,height},hasTouch:flag('TOUCH'),isMobile:flag('TOUCH'),
      reducedMotion:flag('REDUCED')?'reduce':'no-preference'});
    if(process.env.FINALE_BROADCAST_ONLY==='1'){
      await context.addInitScript(()=>{
        const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(name,...args){
          return /webgl/i.test(name)?null:original.call(this,name,...args);
        };
      });
    }
    const page=await context.newPage();
    const errors=[];
    const storage=await context.newPage();
    await storage.goto(new URL('/manifest.json',url).href);
    await storage.evaluate(()=>localStorage.setItem('mimi_dragon_race_v0_1','protected'));
    await page.bringToFront();
    const unmodified=async()=>assert.deepEqual(await storage.evaluate(()=>Object.entries(localStorage)),[['mimi_dragon_race_v0_1','protected']]);
    page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('dialogue interlude'))errors.push(m.text().slice(0,300));});
    page.on('pageerror',e=>console.warn(e.message));
    page.on('pageerror',e=>errors.push(e.stack||e.message));
    page.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))errors.push(r.url());});
    page.on('request',r=>{
      const pathName=new URL(r.url()).pathname;
      if (['5.jpg','5.webp','late/turn.webp','late/blink.webp','late/port.webp','late/one_coin.webp','late/coin_blink.webp','late/eve_map.webp','late/ferry_new.webp','late/ferry_laugh.webp','late/first_ferry.webp','late/two_buns.webp','late/buns_blink.webp'].some(path=>pathName.endsWith('/images/story/'+path)))
        errors.push('不採用画像の再読込 '+r.url());
    });
    const checkPort=async()=>{
      const image=page.locator('#app .fn-port img').first();
      await image.waitFor();
      assert.equal(await image.getAttribute('src'),'images/story/late/celestia_soup.webp');
      await image.evaluate(im=>im.decode());
    };
    page.on('requestfailed',r=>{
      if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.failure()?.errorText+' '+r.url());
    });
    page.setDefaultTimeout(Math.max(45000,80*vnMs));
    const tap=async(...labels)=>{
      for(const text of labels){
        const b=page.locator('#app button:enabled:visible').filter({hasText:text}).first();
        // Repeated actions (e.g. two lessons) can have the exact same label.
        const old=await b.elementHandle();
        await b.click();
        await old.waitForElementState('hidden');
        await old.dispose();
      }
    };
    const read=selector=>page.locator(selector).innerText();
    const fit=async()=>{
      const clipped=await page.evaluate(()=>{
        if(document.body.scrollWidth<=innerWidth)return null;
        return [document.body.scrollWidth,innerWidth,...Array.from(document.querySelectorAll('body *'))
          .map(el=>[el.tagName,el.className,Math.round(el.getBoundingClientRect().right)])
          .filter(row=>row[2]>innerWidth+1).sort((a,b)=>b[2]-a[2]).slice(0,10)];
      });
      assert.equal(clipped,null,'画面右端のはみ出し '+JSON.stringify(clipped));
    };
    const resume=async()=>{
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>state.ui.screen==='home'||state.ui.screen==='shingan');
      if(await page.evaluate(()=>state.ui.screen==='home')){
        await page.locator('.hl-goal').first().click();
      }
      await page.waitForSelector('.fn-page');
    };
    // 表示の短い神眼カットは、別プロセスからのポーリングの合間に終わることがある。
    await page.addInitScript(()=>{
      const seen=new MutationObserver(()=>{
        const eye=document.querySelector('#sg-cutin.fn-eye');
        if(eye&&eye.getBoundingClientRect().height>0&&getComputedStyle(eye).visibility==='visible'){
          window.sawEye=true;
          seen.disconnect();
        }
      });
      seen.observe(document,{subtree:true,childList:true});
    });
    const film=async(label,final=false,alternate=false)=>{
      const modal=page.locator('dialog.s5-cinema[open]');
      await modal.locator('.rc-wrap canvas').first().waitFor({state:'attached'});
      assert.match(await modal.locator('.s5-next').innerText(),new RegExp(label));
      const scrub=v=>modal.locator('input[type=range][aria-label="映像を巻き戻す"]').evaluate((bar,value)=>{
        bar.value=value;bar.dispatchEvent(new Event('input'));
      },v);
      if(await modal.locator('.s5-compare').count()){
        const buttons=modal.locator('.s5-compare button'),delta=modal.locator('.s5-compare output');
        assert.equal(await buttons.count(),2);
        await scrub(675);
        const at=await delta.innerText();
        for(const i of [0,1]){
          const b=buttons.nth(i);
          await b.click();
          assert.equal(await b.getAttribute('aria-pressed'),'true');
          assert.equal(await delta.innerText(),at);
          assert.match(await modal.locator('.s5-monitor b').innerText(),new RegExp((await b.innerText()).match(/\d+番手/)[0]));
        }
        await scrub(1000);
        assert.equal(await modal.locator('.rc-fs-winner').count(),0);
        console.log('同じ時刻で練習前と試走を比較',at);
      }
      if(alternate){
        const before=await page.evaluate(()=>state.player.shingan.festival.story.clips);
        await scrub(1000);
        await modal.locator('.s5-monitor[role=button]').click();
        const choices=modal.locator('.s5-angles[open] [aria-pressed]');
        assert.equal(await choices.count(),8);
        const other=modal.locator('.s5-angles [aria-pressed=false]').first();
        const id=await other.getAttribute('data-id');
        await other.click();
        await scrub(1000);
        await modal.locator('.s5-monitor').click();
        assert.equal(await modal.locator('.s5-angles [aria-pressed=true]').getAttribute('data-id'),id);
        await modal.locator('.s5-angles>button').click();
        assert.deepEqual(await page.evaluate(()=>state.player.shingan.festival.story.clips),before);
      }
      if(final&&flag('DIRECT')){
        const prior=await page.evaluate(()=>state.player.shingan.festival.active.receipt);
        const monitor=modal.locator('.s5-monitor');
        await scrub(200);
        await monitor.click();
        const entries=modal.locator('.s5-angles[open] [aria-pressed]');
        assert.equal(await entries.count(),8);
        for(const row of await entries.allInnerTexts()){
          assert.match(row,/番手/);
          assert.doesNotMatch(row,/着|同時/);
        }
        const other=entries.filter({hasText:'ポロ'});
        await other.click();
        await scrub(480);
        if(flag('BATON'))await modal.locator('.ss-wave').click();
        assert.equal(await monitor.getAttribute('data-focus'),'poro');
        await monitor.click();
        await modal.locator('.s5-direct').click();
        const {when,id}=await page.evaluate(()=>{
          const {story:s,active}=state.player.shingan.festival;
          const t=ShinganCinema.festival(shinganRun(active.training)).timeline;
          const l=t.phaseEndTaus[s.watch-1]||0,r=t.phaseEndTaus[s.watch];
          return {when:Math.round(1000*(l+.56*(r-l))),id:s.focus.id};
        });
        await scrub(when);
        assert.equal(await monitor.getAttribute('data-focus'),id);
        assert.match(await monitor.innerText(),/手帖の印/);
        await scrub(0);
        await modal.locator('.s5-repeat').click();
        assert.deepEqual(await page.evaluate(()=>state.player.shingan.festival.active.receipt),prior);
        console.log('中継でポロを追い、手帖に指定した区間で練習した子に復帰');
      }
      if(final){
        if(slow){
          await modal.locator('.rc-fs-winner').waitFor({timeout:240000});
        }else if(pier){
          await modal.locator('#rc-play').click();
          await modal.locator('#rc-play').click();
          await modal.locator('button').filter({hasText:'3×'}).click();
          await modal.locator('.rc-fs-winner').waitFor({timeout:120000});
        }
        await scrub(1000);
        const ranks=await modal.locator('.rc-fs-row b').allTextContents();
        // 判定はプレイヤーが決勝写真を送った時。確定した着順は内部だけで検証。
        assert.deepEqual(ranks,[]);
        assert.match(await modal.locator('.rc-fs-winner').innerText(),/判定中/);
        assert.doesNotMatch(await modal.innerText(),/同着|同時に一着/);
        assert.deepEqual(await page.evaluate(()=>ShinganCinema.festival(shinganRun(
          state.player.shingan.festival.active.training)).timeline.crossings.map(r=>r.place)),[1,1,1,4,5,6,7,8]);
        assert.doesNotMatch(await modal.innerText(),/あなたの竜/);
        await scrub(630);
        await scrub(1000);
        assert.deepEqual(await modal.locator('.rc-fs-row b').allTextContents(),ranks);
      }
      await fit();
      await modal.locator('.s5-next').click();
      await modal.waitFor({state:'detached'});
    };
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    assert.ok(await page.evaluate(()=>window.chapter5Preview));
    await unmodified();
    // 四話を遊び込んだテスト用の保存から、五話の初回導入を開き直す。
    const veteran=flag('HISTORY'),owned=flag('ROBE');
    const known=Number(option('FRIENDS')||1);
    if(veteran){
      assert(!jump&&Number.isInteger(known)&&known>=1&&known<=8);
      await page.waitForFunction(()=>state.ui.screen==='story_read');
      const fixture=await page.evaluate(({known,owned})=>{
        if(!window.chapter5Preview||chapterRead('5'))throw Error('試遊の初回だけ');
        const p=state.player;
        p.completedRaces=97;
        CH_REQ.wins(28).fix(state);
        p.collection??={};
        for(const d of SHINGAN_ROSTER.filter(d=>d.id!=='poro').slice(0,known-1)){
          p.collection[d.id]={...p.collection[d.id],scouted:true,seen:true,unlocked:true};
        }
        const book=kikoSerialData();
        for(const [i,ep] of KIKO_SERIAL.entries()){
          if(ep.id==='s17')break;
          book.done[ep.id]=4+3*i;
          book.last=book.done[ep.id];
        }
        CH_REQ.outfit('jungle').fix(state);
        p.outfit='jungle';
        if(owned){
          p.outfitsWon=Array.from(new Set([...(p.outfitsWon||[]),'dragonrobe']));
          setStoryFlag('dragonRobeGranted',true);
        }
        setStoryFlag('celestiaStrangerSeen',true);
        setStoryFlag('onsenDeadheatHeard',true);
        const spot=KONRON_SPOTS.sena;
        const post={...p.makuraPostMemory,img:spot.photo,text:'海に影が三つも！',source:{version:1,kind:'photo',spotId:spot.id}};
        p.sns??={};p.sns.myPosts=[post];
        p.makuraPostMemory=post;
        if(!saveGame())throw Error('試遊データを保存できません');
        return [chapterInvariants(),chapterRead('5'),_epRobeOwned(),kikoSerialNext()?.ep.id,makuraPostReviewed(p)];
      },{known,owned});
      assert.deepEqual(fixture,[[],false,owned,'s17',true]);
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>state.ui.screen==='story_read');
      assert.deepEqual(await page.evaluate(()=>[castStrangerSeen(),fifthStoryOutfit(state.player),
        SHINGAN_ROSTER.filter(d=>shinganScouted(d.id)).length]),[true,owned?'dragonrobe':'jungle',known]);
    }
    if(!jump){
      if(process.env.FINALE_BROADCAST_ONLY==='1'){
        await page.waitForSelector('.s5-opener .sd-dragon');
        await page.waitForFunction(()=>document.querySelector('.s5-opener .rc-spd[data-view="pick"]')?.disabled);
      }
      await page.locator('.s5-opener .sd-dragon').nth(miss?0:1).click();
      if(flag('DUEL')){
        const buttons=page.locator('.s5-opener .sd-menu button');
        const label=await buttons.first().innerText();
        await buttons.first().click();
        assert.notEqual(await buttons.first().innerText(),label);
        await page.locator('.s5-opener .sd-main').waitFor({timeout:60000});
        await page.locator('.s5-opener .sd-film').click();
        await page.locator('.s5-opener[data-shot=caught] .sd-main').waitFor({timeout:60000});
        assert.match(await read('.s5-opener .sd-ask'),/八頭、撮れた/);
        await buttons.first().click();
        assert.match(await buttons.last().innerText(),/先へ送る/);
      }
      await page.locator('.s5-opener .sd-menu button').last().click();
      await page.locator('.s5-opener').waitFor({state:'detached'});
      await page.waitForFunction(()=>window.sawEye===true);
      const notes=page.locator('.fn-letters button');
      await notes.first().waitFor();
      assert.equal(await notes.nth(2).isDisabled(),true);
      assert.deepEqual(await notes.locator('b').allTextContents(),['','']);
      if(flag('FOLD')){
        const {x,y,width,height}=await notes.nth(1).boundingBox();
        const X=x+width*.5,Y=y+height*.8;
        for(const open of [false,true]){
          await page.mouse.move(X,Y);
          await page.mouse.down();
          await page.mouse.move(X,Y-height*.82,{steps:6});
          if(!open)await page.mouse.move(X,Y-8,{steps:4});
          await page.mouse.up();
          assert.equal(await notes.nth(1).isDisabled(),open);
          assert.equal(await notes.nth(2).isDisabled(),true);
        }
        await notes.nth(0).press('Enter');
      }else{
        for(const i of [1,0])await notes.nth(i).click();
      }
      assert.deepEqual(await notes.locator('b').allTextContents(),['ミルカ','ガンド']);
      await notes.nth(2).click();
      const game=page.locator('.fn-wager');
      const bid=async n=>{
        const slider=game.locator('input');
        await slider.evaluate((b,x)=>{b.value=x;b.dispatchEvent(new Event('input'));},n);
        assert.equal(Number(await slider.inputValue()),n);
        assert.match(await game.locator('output').innerText(),new RegExp(n+'票'));
      };
      await game.locator('.sj-hand img').evaluateAll(pics=>Promise.all(pics.map(im=>im.decode())));
      await bid(1);
      await game.locator('[aria-label="一票増やす"]').click();
      assert.equal(await game.locator('input').inputValue(),'2');
      await bid(miss?35:5);
      await game.locator('.sj-agree').click();
      assert.match(await game.locator('.fn-answer').innerText(),miss?/利益　＋0　／　彼女　＋5,000/:/利益　＋5,000　／　彼女　＋5,000/);
      await game.locator('.fn-answer button').click();
      await bid(9);
      assert.match(await game.locator('output').innerText(),/利益 ？/);
      const probe=game.locator('.sj-probe');
      await probe.click();
      assert.match(await game.locator('output').innerText(),/利益 ＋3,185/);
      assert(await probe.isDisabled());
      await game.locator('[aria-label="一票減らす"]').click();
      assert.match(await game.locator('output').innerText(),/利益 ？/);
      await probe.click();
      assert(await probe.isHidden());
      assert.equal(await game.locator('.sj-profit .tested').count(),3);
      await game.locator('.sj-probes div button').last().click();
      assert.equal(await game.locator('input').inputValue(),'8');
      await game.locator('.sj-agree').click();
      assert.match(await game.locator('.fn-answer').innerText(),/利益　＋3,200/);
      await game.locator('.sj-profit').click({position:{x:1,y:10}});
      assert.equal(await game.locator('input').inputValue(),'1');
      assert.match(await game.locator('.fn-answer').innerText(),/利益　＋3,200/);
      await game.locator('.fn-leave').click();
      await page.locator('.fn-forecast button').filter({hasText:pick}).click();
      await page.waitForFunction(()=>state.ui.screen==='home');
      assert.deepEqual(await page.evaluate(()=>[chapterRead('5'),chapterInvariants(),state.player.flags.shrineForecast,
        !!state.player.outfitsWon?.includes('dragonrobe')]),[true,[],pier?'fugaku':miss?'raiou':'souten',owned]);
      if(flag('DUEL'))assert.equal(await page.evaluate(()=>state.player.flags.makuraLastFilmed),'poro');
      const mapButton=page.locator('.hl-goal--final');
      await mapButton.waitFor();
      assert.equal(await mapButton.locator('.hl-goal-t').innerText(),'５話 島の地図');
      assert.ok(await mapButton.locator('.hl-goal-t').evaluate(t=>t.scrollWidth<=t.clientWidth+1),'地図への入口が省略されている');
      assert.match(await read('.hl-speech'),/島の地図/);
      if(flag('TOUCH'))await mapButton.tap();else await mapButton.click();
    }
    await page.locator('#app .fn-page').waitFor();
    assert.equal(await page.evaluate(()=>typeof renderKonronMap),'function','地図が読み込まれていない');
    if(flag('INTRO_ONLY')){
      assert(!jump);
      const stops=page.locator('.sa-stop');
      await stops.first().waitFor();
      assert.equal(await stops.count(),4);
      const before=await page.evaluate(()=>JSON.stringify(state.player.shingan));
      for(const i of [3,2,1,0]){
        await stops.nth(i).click();
        assert.equal(await stops.nth(i).getAttribute('aria-pressed'),'true');
        assert(await page.locator('.sa-depart').isVisible());
        await fit();
      }
      assert.equal(await page.evaluate(()=>JSON.stringify(state.player.shingan)),before);
      assert.equal(await page.locator('.sa-last').count(),flag('DUEL')?1:0);
      await unmodified();
      assert.deepEqual(errors,[]);
      console.log('PASS 火竜杯から島の地図まで・予告四段階・取材記憶・通常保存の保護');
      return;
    }
    if(await page.locator('.sr-page').count()){
      const stage=()=>page.evaluate(()=>state.player.shingan.festival.story.reportStep);
      const pin=async id=>{
        await page.locator('.sa-pin[data-id="'+id+'"]').click();
        await page.locator('.sa-depart[data-event="'+id+'"]').click();
      };
      const market=async()=>{
        await pin('inn');
        const ask=page.locator('.sa-party');
        await ask.first().waitFor();
        const seats=await ask.evaluateAll(nodes=>nodes.map(row=>[...row.querySelectorAll('img:not(.sa-face)')].map(el=>el.src.split('/').pop().split('.')[0])));
        const lineup=await page.locator('.sa-reel').evaluateAll(nodes=>nodes.map(row=>row.dataset.id));
        assert.equal(seats.length,6);
        const combos=[];
        for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)for(let k=j+1;k<6;k++){
          const ids=[lineup[i],lineup[j],lineup[k]];
          combos.push([ids,seats.filter(a=>a.some(v=>ids.includes(v))).length]);
        }
        const show=async score=>{
          const possible=combos.filter(([,n])=>n===score);
          const [set]=possible.at(pier?-1:0);
          for(const id of set)await page.locator('.sa-reel[data-id="'+id+'"]').click();
          assert.equal(await page.locator('.sa-party[data-here="true"]').count(),score);
          await fit();
        };
        await show(5);
        assert.equal(await page.locator('.sa-exits .sf-primary').isVisible(),false);
        await page.locator('.sa-exits .sf-back').click();
        await show(6);
        await tap('そろって、上映開始');
        const night=page.locator('.sa-projection img');
        await night.evaluateAll(list=>Promise.all(list.map(im=>im.decode())));
        assert.equal(await night.count(),3);
        assert.deepEqual(await night.evaluateAll(list=>list.map(im=>im.src.split('/').at(-1).split('.')[0])),(await story()).screening);
        if(flag('ENCORE')){
          await page.locator('.sa-encore').click();
          await page.locator('.sa-timed .sa-party').last().waitFor();
          const times=await page.locator('.sa-timed .sa-party').evaluateAll(nodes=>nodes.map(d=>[Number(d.dataset.times),...Array.from(d.querySelectorAll('img:not(.sa-face)'),im=>im.src.split('/').pop().split('.')[0])]));
          assert.equal(times.length,6);
          const wins=[];
          for(const a of lineup)for(const b of lineup)for(const c of lineup){
            const ids=[a,b,c];
            if(new Set(ids).size!==3)continue;
            if(times.every(([mask,...pair])=>ids.some((id,j)=>pair.includes(id)&&(mask&(1<<j)))))wins.push(ids);
          }
          assert.equal(wins.length,1);
          const [a,b,c]=wins[0];
          const reel=id=>page.locator('.sa-reel[data-id="'+id+'"]');
          const slots=page.locator('.sa-slot');
          await ask.first().click();
          assert.equal(await page.locator('.sa-reel.sa-wanted').count(),2);
          await slots.nth(2).click();await reel(c).click();
          await page.waitForFunction(id=>state.player.shingan.festival.story.program?.[2]===id,c);
          await resume();await slots.nth(2).waitFor();
          assert.deepEqual((await story()).program,[null,null,c]);
          await page.locator('.sa-back').click();
          await page.locator('.sa-map').waitFor();
          await resume();await pin('inn');
          assert.match(await slots.nth(2).innerText(),new RegExp(await page.evaluate(id=>commentaryName(id),c)));
          await reel(b).click();await reel(a).click();
          assert.ok(await page.locator('.sa-exits .sf-primary').isHidden());
          await slots.first().click();await slots.nth(1).click();
          assert.equal(await page.locator('.sa-party[data-here="true"]').count(),6);
          await tap('そろって、上映開始');
          await page.locator('.sa-machine img').first().evaluate(im=>im.decode());
          await page.locator('.sa-try').click();
          await page.locator('.sa-proof img').first().evaluate(im=>im.decode());
          await fit();
          await page.locator('.sa-proof-pick').last().click();
          await tap('この一枚を手帖に貼って');
          assert.equal((await story()).nightPrint,3);
          assert.ok(await page.evaluate(()=>ShinganAtlas.motor(state.player.shingan.festival.story)));
          console.log('上映時刻、途中の保存と復帰、連写器を受領');
        }else await tap('映写機を借りて島へ');
        await page.locator('.sa-map').waitFor();
        await resume();
        assert.equal(await page.locator('.sa-pin.sa-done[data-id="inn"]').count(),1);
      };
      await page.locator('.sa-map').waitFor();
      if(veteran){
        const lake=await page.evaluate(()=>{
          const n=kikoSerialNext(),ep=kikoSerialWrite('s17');
          if(!ep)throw Error('湖の連載回に入れない '+n.needs);
          kikoSerialMarkRead(ep.id);
          return [ep.id,kikoSerialNext().ep.id,chapterInvariants()];
        });
        assert.deepEqual(lake,['s17','s18',[]]);
        await resume();
      }
      await page.locator('summary').filter({hasText:'スミカの窓口'}).click();
      await page.locator('.fn-countertest button').filter({hasText:'全票'}).click();
      assert.match(await read('.fn-countertest'),/まるごと足り/);
      const story=()=>page.evaluate(()=>state.player.shingan.festival.story);
      async function baton(night){
        const start=night?'.sb-night':'.sb-open';
        const before=await story();
        await page.locator(start).click();
        const rail=page.locator('.sb-rail');
        await rail.locator('.sb-help').click();
        await page.locator('.sb-rules button').click();
        const picks=[];
        for(let i=0;i<3;i++){
          const list=rail.locator('.sb-dragon');
          assert.equal(await list.count(),8);
          assert.equal(await rail.locator('.sb-dragon:disabled').count(),i);
          const choice=rail.locator('.sb-dragon:enabled').last();
          picks.push(await choice.getAttribute('data-id'));
          await choice.click();
          await rail.locator('.sd-main').click();
          await rail.locator('.sb-wave').click();
          await rail.locator('.sb-skip').click();
          if(!i){
            await rail.locator('.sb-repeat').click();
            await rail.locator('.sb-skip').click();
          }
          await rail.locator('.sd-main').click();
        }
        await rail.locator('.sb-route').waitFor();
        await rail.locator('.sd-main').click();
        await page.locator(start).filter({hasText:'頭抜き'}).waitFor();
        const result=await story();
        assert.deepEqual(night?result.nightBaton.picks:result.baton,picks);
        assert.deepEqual(result.lessons,before.lessons);
        assert.deepEqual(result.works,before.works);
        await page.locator(start).click();
        await rail.locator('.sb-exit:not(.sb-help)').click();
        await rail.waitFor({state:'detached'});
        assert.deepEqual(await story(),result);
        console.log(night?'夜の応援':'開通の応援',picks.join(','));
      }
      const trails=flag('WALK'),ordinary=flag('NORMAL');
      let trip,recording,delivered;
      if(flag('MARKET_ONLY')){
        assert(flag('ENCORE')&&jump);
        await market();
        assert.equal((await story()).nightPrint,3);
        assert.deepEqual(errors,[]);
        console.log('PASS 夜市の上映、連写器、再読込、ホームから地図へ復帰');
        return;
      }
      if(flag('TRIP')){
        assert(flag('TOUCH')&&!flag('RONDO'));
        const lake=require('./play_rondo.cjs');
        await pin('rondo');
        await page.locator('.kmr--in').waitFor();
        await page.waitForTimeout(500);await page.locator('.kmr').tap();
        await page.waitForSelector('.ro-mark');
        await lake.lake(page);
        await lake.explore(page);
        await lake.publish(page);
        const score=await lake.harbor(page);
        delivered=await page.evaluate(()=>RondoUI.snapshot(state.player));
        assert(delivered?.wake.shoal===8&&Number.isInteger(delivered.illustration));
        assert.deepEqual(delivered.harbor,score);
        if(flag('PORO_LENS'))assert(delivered.photo[9]===150&&!delivered.airRecord.film);
        console.log('冒頭から元宮と霧港を経由',delivered.illustration,score);
        await resume();
        assert.deepEqual(await page.evaluate(()=>RondoUI.snapshot(state.player)),delivered);
        await unmodified();
      }
      if(trails){
        const visit=async index=>{
          await page.locator('.kt-card').nth(index).click();
          await page.locator('.km-vbtn--visit').click();
          await page.locator('.kmr--in').waitFor();
          await page.waitForTimeout(550); // 入場直後350msの誤タッチ防止を待つ
          await page.locator('.kmr').click();
          const skip=page.locator('.ipg').getByText('あとで',{exact:true}).last();
          // 同じ解放案内は二度は出ない。同行会話の終わりまで待つ。
          await page.locator('.kmr').waitFor({state:'detached'});
          await page.waitForTimeout(600);
          await page.locator('.dlg-overlay:not(.hidden)').first().waitFor({state:'hidden'});
          await skip.waitFor({timeout:3000}).catch(e=>{if(e.name!=='TimeoutError')throw e;});
          for(let k=0;k<6&&await skip.isVisible();k++){
            await skip.click();
            await page.waitForTimeout(850);
          }
          await page.locator('#km-panel .sa-homeward').click();
          await page.locator('.sr-page').waitFor();
          if(await stage()==='atlas')await pin('sea');
          await page.locator('.sa-enclose').waitFor();
          await fit();
        };
        await pin('sea');
        await visit(pier?0:1);
        await page.locator('.sa-enclose').click();
        await page.locator('.sa-enclose[aria-pressed=true]').waitFor();
        trip=(await story()).postcard;
        assert.equal(trip,pier?'market':'sena');
        if(pier){
          await tap('ほかの場所にも');
          await visit(1);
          assert.equal(await page.locator('.sa-album button').count(),2);
          assert.equal(await page.locator('.sa-album [aria-pressed=true]').getAttribute('data-id'),trip);
          await page.locator('.sa-album button').first().click();
          await tap('差し替える');
          trip='sena';
        }
        await resume();
        assert.equal((await story()).postcard,trip);
        assert.match(await page.locator('.s5-seat-view').getAttribute('src'),new RegExp('/'+trip+'[.]webp$'));
        await tap('‹ ５話の地図');
      }
      if(ordinary){
        await pin('notes');
        await page.locator('.sa-homeward').first().click();
        await pin('notes');
        await tap('注目レースへ');
        const choices=page.locator('.bet-pick-card');
        await (pier?choices.last():choices.first()).click();
        await page.getByRole('button').filter({hasText:'この予想で観る'}).first().click();
        await page.locator('.bcf-chip').nth(2).click();
        await page.locator('.bcf-go').click();
        await page.locator('.rc-spd').filter({hasText:'3×'}).click();
        await page.locator('.rc-next').click({timeout:110000});
        await page.locator('.rj-pin').click();
        await page.locator('.sa-homeward').first().click();
        recording=await page.evaluate(()=>{
          const p=state.player,note=p.readingNotes.at(-1);
          return ShinganCinema.filmFor(p,note);
        });
        assert.equal(recording.rows.length,8);
        console.log('通常レースを手帖に保存');
      }
      const money=await page.evaluate(()=>state.player.coins);
      let promises;
      if(!short){
        if(!pier)await market();
        if(ordinary){
          await pin('notes');
          await page.locator('.sa-watch').first().click();
          await film('手帖に戻る');
          await page.locator('.sa-record').first().click();
          await page.locator('.s5-action').waitFor();
          assert.deepEqual((await story()).tape,recording);
        }else await pin('cast');
        await page.locator('.s5-action').waitFor();
        const tape=(await story()).tape;
        assert.equal(tape.rows.length,8);
        await resume();
        assert.equal(await stage(),'rush');
        assert.deepEqual((await story()).tape,tape);
        assert.ok(Number.isFinite(money));
        await page.locator('.s5-action').click();
        const live=page.locator('.s5-direct');
        const action=label=>live.locator('button').filter({hasText:label}).click();
        for(let i=0;i<3;i++){
          await live.locator('.sd-dragon').first().waitFor();
          if(!i){
            await action('別の二頭');
            await action('少し戻す');
            await live.locator('.sd-dragon').first().waitFor({timeout:45000});
          }
          const candidates=await live.locator('.sd-dragon').evaluateAll(nodes=>nodes.map(n=>n.dataset.id));
          assert.equal(candidates.length,2);
          assert(!candidates.includes(tape.rows[0][0]));
          await live.locator('.sd-dragon').nth((i+Number(miss))%2).click();
          if(!slow)await live.evaluate(root=>Array.from(root.querySelectorAll('button')).find(b=>b.textContent==='判定まで送る')?.click());
          await live.locator('.sd-result').waitFor();
          await fit();
          await action(i===2?'撮った三本':'次の追い比べ');
        }
        await page.locator('.s5-films').waitFor();
        assert.equal(await stage(),'cut');
        const shots=(await story()).shots;
        assert.equal(shots.length,3);
        assert.ok(await page.evaluate(()=>{
          const s=state.player.shingan.festival.story,tl=ShinganCinema.ordinary(s.tape).timeline;
          return s.shots.every((shot,i)=>JSON.stringify(shot)===JSON.stringify(ShinganRelay.check(tl,i,shot.pair,shot.pick)));
        }));
        const feature=miss?1:pier?2:0;
        await page.locator('.s5-share').nth(feature).click();
        await page.locator('.sr-page button').filter({hasText:'生中継マイクを借りて島へ'}).waitFor();
        assert.equal((await story()).boardHelper,shots[feature].site);
        promises=Object.fromEntries(shots.map((q,i)=>[q.site,(q.hit?2:0)+(i===feature?1:0)]));
        if(miss){
          const posts=await page.evaluate(()=>state.player.sns?.myPosts);
          await page.locator('.fi-out summary').click();
          await tap('Pyogramを開く');
          const intro=page.locator('.navpop-ov').filter({hasText:'Pyogram の遊び方'}).getByRole('button',{name:'わかった！'});
          await intro.waitFor({timeout:5000});await intro.click();
          await page.locator('.s5-sns button').click();
          await film('映像を閉じる');
          assert.deepEqual(await page.evaluate(()=>state.player.sns?.myPosts),posts);
          await resume();
          assert.equal(await stage(),'posted');
          assert.deepEqual((await story()).shots,shots);
        }
        assert.equal(await page.evaluate(()=>state.player.coins),money);
        await tap('生中継マイクを借りて島へ');
        if(flag('KEEP')){
          await pin('cast');await tap('ほかの二本を見る','別のレースでもう一度','‹ ５話の地図');
          await resume();
          assert.equal(await page.locator('.sa-pin.sa-done[data-id="cast"]').count(),1);
          assert.deepEqual((await story()).shots,shots);
        }
        if(pier)await market();
      }
      if(flag('APPRAISE')){
        await page.evaluate(()=>{
          if(!window.chapter5Preview)throw Error('試遊のみ');
          const p=state.player;
          Object.assign(p.flags,{poroFound:false,dragonScoutUnlocked:false,dragonStableUnlocked:false,
            poroMet:true,_poroBeatAt:p.completedRaces-1});
          if(!saveGame())throw Error('試遊保存');
          renderShinganRace();
        });
        await page.locator('.sa-pin[data-id="stable"]').click();
        assert.match(await read('.sa-post'),/鑑定/);
        await page.locator('.sa-depart').click();
        await page.locator('.sj-pin[data-id="raiou"]').click();
        assert.match(await read('.sj-peek'),/相棒/);
        await page.locator('.sj-peek button').click();
        await page.locator('.sj-appraise').click();
        const popup=page.locator('.navpop-ov').filter({hasText:'ポロが仲間になった'});
        await popup.waitFor();
        assert.match(await popup.innerText(),/神兎大レース/);
        await popup.locator('button').last().click();
        await page.locator('.sj-leave').waitFor();
      }else await pin('stable');
      const all=['fugaku','goka','raiou','glaze','souten','phenix','yomi'];
      const roster=await page.evaluate(ids=>ids.filter(id=>!shinganScouted(id)),all);
      assert.equal(roster.length,8-known);
      if(roster.length){
        await page.locator('.sj-map').waitFor();
        assert.equal(await page.locator('.sj-pin.sj-friend').count(),known);
      }
      assert.equal(await page.evaluate(()=>shinganScouted('poro')),true);
      if(pier)roster.reverse();
      for(const [i,id] of roster.entries()){
        if(i===1){
          await page.locator('.sj-path[data-id="'+id+'"]').click();
          assert.equal(await page.locator('.sj-pin[aria-pressed=true]').getAttribute('data-id'),id);
        }
        await befriend(page,id);
        if(flag('FIELD')){
          const taken=await page.evaluate(id=>{
            const photo=ScoutField.read(state.player,id);
            return [photo?.grade,photo?.steps,ScoutField.photos().length];
          },id);
          assert(taken[0]===3&&taken[1]>0&&taken[1]<=12);
          assert.equal(taken[2],i===6?8:i+1);
          if(i===0){
            await page.locator('.sj-peek .field-link').click();
            await page.locator('.field-share').click();
            assert.equal(await page.locator('.ig-cp-prev').getAttribute('data-field'),id);
            await page.locator('.ig-compose .navpop-go').click();
            await page.locator('.ig-detail .ig-com').waitFor();
            assert.equal(await page.locator('.ig-detail .ig-post-img').getAttribute('data-field'),id);
            await page.locator('.ig-detail .field-return').click();
            await page.locator('.sj-map').waitFor();
            assert.equal(await page.evaluate(()=>ScoutField.invite(state.player)),id);
          }
          if(i===6){
            await page.locator('.sj-peek .field-link').click();
            assert.equal(await page.locator('.field-stamp i').count(),8);
            await page.locator('.field-stamp[data-id="poro"]').click();
            assert.match(await read('.field-frame'),/撮影係/);
            await page.locator('.field-close').click();
            console.log('七頭の写真と相棒、現地の返信を確認');
          }
        }
        if(i===2)await resume();
        assert.equal(await page.locator('.sj-pin.sj-friend').count(),known+i+1);
        if(i===1){
          await tap('‹ ５話の地図');
          await page.locator('.sa-map').waitFor();
          assert.equal(await page.locator('.sa-sky img').count(),known+2);
          await pin('arena');
          await page.locator('.sj-map').waitFor();
        }
        assert.equal(await page.evaluate(()=>_epRobeOwned()),owned);
        assert.equal(await page.evaluate(()=>state.player.coins),money);
        await fit();
      }
      assert.equal(await page.evaluate(()=>shinganAllScouted()),true);
      if(roster.length)await tap('ポロとみんなが待つ');
      const star=option('STAR');
      // 八頭取得済みならスカウト地図を経ず、島から直接竜舎を開く。
      // 保存完了後に差し替わる画面を待ち、人数だけでなく顔ぶれも確認。
      await page.locator('.sj-friends').waitFor();
      assert.equal(await stage(),'welcome');
      const friends=await page.locator('.sj-friends button').evaluateAll(bs=>bs.map(b=>b.dataset.id));
      assert.deepEqual(friends.sort(),[...all,'poro'].sort());
      if(star){
        const pick=page.locator('.sj-friends [data-id="'+star+'"]');
        await pick.click();
        await page.locator('.sj-first-frame').click();
        await page.locator('.sj-focus img').evaluate(im=>im.decode());
        assert.equal(await page.locator('.sj-first-frame').getAttribute('aria-pressed'),'true');
        assert.equal(await page.locator('.sj-close-up').getAttribute('data-id'),star);
        await fit();
      }
      if(flag('PARADE'))await require('./play_stable_parade.cjs').parade(page);
      await page.locator('.kw-enter').click();
      for(const [i,row] of [[8,8,14,12,14],[12,18,10,-6,-14],[-11,-19,-2,17,10]].entries()){
        await page.locator('.kw-board').scrollIntoViewIfNeeded();
        const b=await page.locator('.kw-board').boundingBox();
        for(const [j,x] of row.entries()){
          await page.mouse.move(b.x+b.width*(.5+x/100),b.y+b.height*(1-(j+2)/8),{steps:j?6:1});
          if(!j)await page.mouse.down();
        }
        await page.mouse.up();
        if(i===1){
          await page.locator('.kw-tool').click();
          await page.locator('.kw-pin[data-pin="3"]').click();
        }
        await fit();
        await page.locator('.kw-test').click();
        if(i!==2)await page.locator('.kw-next').click({timeout:11000});
      }
      await page.locator('.kw-announce').waitFor({timeout:11000});
      assert.equal((await story()).works.built.filter(Boolean).length,3);
      if(flag('BATON'))await baton(false);
      if(flag('NOTICE')){
        assert.equal(await page.locator('.kw-star').count(),3);
        await page.locator('.kw-print').click();
        await page.locator('.kn-pal[data-id=souten]').click();
        await page.locator('.kn-image[data-course=ready]').waitFor();
        await page.locator('.kn-share').click();
        await page.locator('.ig-compose .ig-cp-prev[data-course=ready]').waitFor();
        await page.locator('.ig-compose .navpop-go').click();
        await page.locator('.ig-detail img[data-course=ready]').waitFor();
        assert.match(await read('.ig-detail'),/3番に席/);
        assert(!await page.evaluate(()=>JSON.stringify(myPosts()[0]).includes('data:image')));
        await page.locator('.kn-return').click();
        console.log('観戦案内を刷って坂の旗振りが返信');
      }
      await tap('公開練習を知らせる');
      if(star)assert.equal((await story()).star,star);
      assert.equal(await page.locator('.sr-town').count(),3);
      assert.ok(await page.locator('.sr-town').evaluateAll(buttons=>buttons.every(b=>{
        const words=b.querySelector('span').getBoundingClientRect();
        return b.querySelector('img').getBoundingClientRect().right<=words.left+2;
      })),'催しの絵が本文を覆っている');
      if(pier){
        await page.locator('.fi-out summary').click();
        await tap('セレスティアと島をめぐる');
        assert.deepEqual(await page.evaluate(()=>[state.ui.screen,state.player.tourCompanion]),['konron_map','celestia']);
        await resume();
        assert.equal(await stage(),'town');
      }
      await fit();
      await resume();
      assert.equal(await stage(),'town');
      const picks=pier?['goka','souten','phenix']:miss?['souten','glaze','goka']:['goka','fugaku','phenix'];
      if(option('PHOTO')==='solo')picks[2]='poro';
      if(flag('TEAM'))picks[0]=option('LEARN').replace(/[0-4]+$/,'');
      const target=pier?'yomi':miss?'goka':'poro';
      const liveAt=pier?2:miss?0:1;
      if(flag('CLUB')){
        if(picks.includes(target))picks[picks.indexOf(target)]=miss?'yomi':'glaze';
        picks[Number(option('ORDER')[0])]=target;
      }
      await page.locator('.sj-request .sp-wish').evaluateAll(ims=>Promise.all(ims.map(im=>im.decode())));
      assert.equal(await page.locator('.sj-request .sp-wish').count(),3);
      if(flag('THREE')){
        for(const town of ['stall','flag','pier'].filter(k=>k!==(pier?'pier':miss?'flag':'stall'))){
          await page.locator('.sj-request[data-site="'+town+'"]').click();
          await page.locator('.sj-choose [data-id]').filter({has:page.locator('.sj-wish')}).click();
          await page.locator('.sj-record').click();
          const controls=page.locator('.sj-controls');
          await controls.waitFor();
          await controls.locator('input').evaluate(range=>{
            const s=state.player.shingan.festival.story;
            range.value=String(ShinganJournal.lens(s.town,s.boardRound||0,ShinganJournal.guest(s.town)).target().x);
            range.dispatchEvent(new Event('input'));
          });
          await controls.locator('.sj-capture').click();
          await controls.locator('.sj-capture').click();
          await page.locator('.sj-duet').waitFor();
          await page.locator('.sj-return-town').click();
          await page.locator('.sj-request.sj-delivered[data-site="'+town+'"]').waitFor();
        }
        await resume();
        assert.equal(await page.locator('.sj-delivered').count(),2);
      }
      if(flag('FOLLOW')){
        assert.equal(await page.locator('.sj-portrait-request').getAttribute('data-student'),star);
        await page.locator('.sj-portrait-request').click();
        await page.locator('.sj-record').waitFor();
      }else await tap(pier?'桟橋に、子竜':miss?'坂いっぱい':'霧港で、羽音');
      const order=(option('ORDER')||(short?'2':'012')).split('').map(Number);
      assert.equal(order.length,short?1:3);
      for(const [turn,i] of order.entries()){
        const id=picks[i];
        assert.equal(await stage(),'dispatch');
        if(turn===1&&miss){
          await tap('‹ ５話の地図');
          await pin('arena');
          await page.locator('.sj-record').waitFor();
        }
        if(!turn)assert.equal(await page.locator('.sj-choose .sj-cast[aria-pressed=true]').getAttribute('data-id'),flag('FOLLOW')?star:target);
        const section=page.locator('.sa-stage[data-round="'+i+'"]');
        if(await section.getAttribute('aria-pressed')!=='true'){
          await section.click();
          await page.waitForSelector('.sa-stage[data-round="'+i+'"][aria-pressed="true"]');
        }
        if(flag('CLUB')&&!turn)assert.equal(await page.locator('.sj-cast[data-id="'+id+'"] .sj-wish').count(),1);
        await page.locator('.sj-choose [data-id="'+id+'"]').click();
        if(veteran){
          const fold=page.locator('.sj-envelope');
          await fold.locator('summary').click();
          const select=fold.locator('select');
          const choices=await select.locator('option').allTextContents();
          const index=choices.findIndex(x=>x.includes('島ぐらし')&&(x.includes('霧の奥には')||x.includes('湯')||x.includes('お米')));
          const article=index>=0?index:choices.findIndex(x=>x.includes('島ぐらし'));
          assert.ok(article>=0);
          await select.selectOption(String(article));
          assert.ok((await fold.locator('p').innerText()).length);
          await fold.locator('summary').click();
        }
        if(i===liveAt&&!short)await page.locator('.sj-live').click();
        await page.locator('.sj-record').click();
        const controls=page.locator('.sj-controls');
        await controls.waitFor();
        const seek=async v=>controls.locator('input').evaluate((range,v)=>{range.value=v;range.dispatchEvent(new Event('input'));},v);
        await seek(250);
        await controls.locator('.sj-capture').click();
        if(flag('ENCORE')){
          const prints=controls.locator('.sj-proof');
          assert.equal(await prints.count(),3);
          await controls.locator('.sj-proof canvas').nth(2).waitFor({state:'attached'});
          await page.waitForFunction(()=>document.querySelectorAll('.sj-proof canvas').length===3);
          await prints.nth(2).click();
          assert.equal(await controls.locator('input').inputValue(),await prints.nth(2).getAttribute('data-at'));
          assert.equal(await prints.nth(2).getAttribute('aria-pressed'),'true');
          await fit();
        }
        const shutter=option('PHOTO')?await page.evaluate(({i,id})=>{
          const s=state.player.shingan.festival.story,l=ShinganJournal.lens(s.town,i,id);
          return l.target().x;
        },{i,id}):450;
        if(trails&&option('PHOTO')){
          await controls.locator('.sa-guide').click();
          assert.equal(Number(await controls.locator('input').inputValue()),shutter);
        }else await seek(shutter);
        assert.match(await read('.sj-capture'),/撮る/);
        await controls.locator('.sj-capture').click();
        await controls.locator('.sj-capture').click();
        await page.locator('.sj-page').waitFor();
        assert.equal((await story()).clips.at(-1).shutter,shutter);
        const exposed=page.locator('.sj-print .sj-taken');
        assert.equal(await exposed.count(),1);
        assert.ok(await exposed.evaluate(async img=>{
          await img.decode();
          const c=document.createElement('canvas');c.width=c.height=32;
          const ctx=c.getContext('2d');ctx.drawImage(img,0,0,32,32);
          const p=ctx.getImageData(0,0,32,32).data,v=[];
          for(let k=0;k<p.length;k+=4)if(p[k+3]>127)v.push(p[k]+p[k+1]+p[k+2]);
          return v.length>240&&Math.max(...v)-Math.min(...v)>40;
        }),'現像した取材写真が白紙');
        const published=await page.evaluate(()=>ShinganJournal.pages(state.player.shingan.festival.story).at(-1));
        if(option('PHOTO'))assert.equal(published.shot.caught,true);
        if(veteran)assert.ok(published.source.serial);
        if(flag('CLUB')&&!turn){
          assert.match(await read('.sj-duet'),/依頼達成/);
          if(flag('THREE')){
            assert.equal(Object.keys((await story()).delivered).length,3);
            await page.locator('.sj-fans').click();
            await page.locator('.sj-group-photo img').evaluate(im=>im.decode());
            await fit();
            await page.locator('.sj-group-photo button').click();
          }
          if(flag('RETAKE')){
            const old=(await story()).clips;
            await tap('撮り直す');
            await resume();
            await tap('元の写真を残す');
            assert.deepEqual((await story()).clips,old);
            assert.equal(await page.locator('.sj-print img.sj-taken').count(),1);
            await tap('撮り直す');
            await page.locator('.sj-record').click();
            await controls.waitFor();
            await seek(shutter);
            await controls.locator('.sj-capture').click();
            await controls.locator('.sj-capture').click();
            await page.locator('.sj-duet').waitFor();
            assert.notEqual((await story()).clips[0].stamp,old[0].stamp);
          }
        }
        if(i===2&&option('PHOTO')==='solo')assert.equal(published.shot.solo,true);
        if(turn===2){
          const social=await page.evaluate(()=>{
            const host=document.createElement('section');
            ShinganFinale.appendDispatch(host,state.player);
            return Array.from(host.querySelectorAll('.sj-bulletin p'),p=>p.textContent);
          });
          assert.equal(social.length,3);
        }
        if(turn===1){
          await resume();
          assert.equal((await story()).clips.length,2);
          await page.locator('.sj-links button').first().click();
          await film('紀行へ戻る',false,miss);
        }
        await fit();
        await tap(short?'この原稿で':turn===2?'三枚を':'次は');
      }
      assert.equal(await stage(),'desk');
      assert.equal(await page.locator('.sj-letter').count(),1);
      assert.equal(await page.locator('.sj-wire:visible').count(),0);
      if(flag('KEEP')||flag('DRAG')||flag('THREE')){
        await page.locator('summary').filter({hasText:'ミズの窓口'}).click();
        const wire=page.locator('.sj-wire img');
        await wire.evaluate(im=>im.decode());
        assert.match(await wire.getAttribute('alt'),pier||miss?/フガク/:/ゴウカ/);
        if(flag('DRAG')||flag('THREE')){
          await wire.click();
          await film('窓口に戻る');
          assert.equal(await stage(),'desk');
        }
        const desk=page.locator('.sr-desk .sr-trace-tabs button');
        await desk.nth(0).click();
        await desk.nth(1).click();
        assert.match(await read('.sr-slip'),/元返し/);
        await page.locator('.sr-bet-actions button').click();
        assert.match(await read('.sr-advice'),/三着まで/);
        await desk.nth(2).click();
        assert.match(await read('.sr-slip'),/単独三着/);
        await desk.nth(3).click();
        assert.match(await read('.sr-slip'),/外れ/);
        await desk.nth(3).click();
        assert.match(await read('.sr-slip'),/利益あり/);
        if(pier)await desk.nth(0).click();
        await tap(pier?'ワイドなら':'複勝なら');
      }else if(flag('TEAM')){
        await page.locator('.sj-reader-mail [data-student="'+picks[0]+'"]').click();
        await page.locator('.sj-camp').waitFor();
        assert.equal(await page.locator('.sj-town-practice').getAttribute('aria-pressed'),'true');
      }else await tap('八頭の練習手帖');
      assert.equal(await stage(),'studio');
      const recipe=option('LEARN');
      if(flag('CLUB')){
        const invite=page.locator('.sj-group').last();
        await invite.click();
        assert.equal(await invite.getAttribute('aria-pressed'),'true');
        assert.equal(await page.locator('.sj-team [aria-pressed=true]').getAttribute('data-id'),target);
      }
      const student=recipe?recipe.replace(/[0-4]+$/,''):pier?'goka':miss?'yomi':'phenix';
      await page.locator('.sj-choose [data-id="'+student+'"]').click();
      const zones=page.locator('.sj-zone');
      if(flag('TEAM')){
        const offer=page.locator('.sj-town-practice');
        if(await offer.getAttribute('aria-pressed')==='true')await offer.click();
        await offer.click();
        assert.equal(await offer.getAttribute('aria-pressed'),'true');
        await fit();
      }
      assert(await page.locator('.sj-vow-line').evaluate(el=>el.clientHeight<=parseFloat(getComputedStyle(el).lineHeight)+1));
      if(ordinary){
        await page.locator('summary').filter({hasText:'取材メモと練習'}).click();
        await page.locator('.sj-recording').click();
        await film('練習に戻る');
        await page.locator('summary').filter({hasText:'取材メモと練習'}).click();
      }
      if(flag('THREE')){
        await page.locator('.sj-trace').click();
        await film('手帖に戻る');
      }
      if(flag('SAVE_CARD')){
        assert.equal(student,'phenix');
        await page.evaluate(()=>{window.savedFunction=saveGame;window.saveGame=()=>false;});
        await zones.nth(1).click();
        await zones.nth(1).click();
        const error=page.locator('.navpop-ov').filter({hasText:'絵はがきを保存できませんでした'});
        await error.waitFor();
        await error.locator('button').last().click();
        assert.equal(await page.evaluate(()=>{window.saveGame=window.savedFunction;return !!state.player.kikoFlights?.phenix;}),false);
        await page.locator('.sj-slots button').last().click();
        await page.locator('.sj-slots button').first().click();
      }
      await zones.nth(flag('CLUB')?1:4).click();
      await zones.nth(flag('TEAM')?4:flag('CLUB')?1:pier&&student==='phenix'?4:0).click();
      assert.match(await read('.sj-result'),/追いかける|惜しい|力を出せる|競り合|接戦/);
      if(flag('BATON')){
        await page.locator('.sj-take-two').click();
        assert.match(await read('.s5-compare'),/前の案/);
        await film('手帖に戻る');
      }
      await page.locator('.sj-links button').first().click();
      if(flag('THREE')){
        await zones.nth(3).click();
        await zones.nth(3).click();
        await page.locator('.sj-witness').click();
        await film('手帖に戻る');
        assert.equal(await page.locator('.sj-cases .sj-nearest').count(),1);
        await page.locator('.sj-links button').first().click();
        assert(await page.locator('.sj-choose').evaluate(el=>el.getBoundingClientRect().top>=0));
      }
      if(flag('KEEP')){
        await tap('‹ ５話の地図');
        await resume();
        await pin('arena');
        if(flag('CLUB')){
          assert.equal(await page.locator('.sj-group').last().getAttribute('aria-pressed'),'true');
          await page.locator('.sj-group').first().click();
        }
        if(flag('TEAM')){
          assert.equal(await page.locator('.sj-town-practice').getAttribute('aria-pressed'),'true');
          await page.locator('.sj-town-practice').click();
        }
        await page.locator('.sj-history').first().click();
        if(flag('TEAM'))assert.equal(await page.locator('.sj-town-practice').getAttribute('aria-pressed'),'true');
        if(flag('CLUB'))assert.equal(await page.locator('.sj-group').last().getAttribute('aria-pressed'),'true');
        assert.match(await read('.sj-result'),/追いかける|惜しい|力を出せる|競り合|接戦/);
        await page.locator('.sj-links button').first().click();
      }
      const segment=pier?0:miss?2:1;
      if(recipe){
        const seq=Array.from(recipe.slice(student.length),Number);
        const order=flag('SWAP')?seq.slice().reverse():seq;
        for(const part of order)await zones.nth(part).click();
        if(flag('SWAP')){
          assert.equal(await page.locator('.sj-splits span').count(),5);
          assert.match(await read('.sj-result'),/入れ替え/);
          await page.locator('.sj-swap').click();
        }
        if(flag('SAVE_CARD')||flag('SWAP')){
          await page.locator('.sp-earned').click();
          await page.locator('.sp-print img').evaluate(im=>im.decode());
          await page.locator('.sp-book .sp-play').click();
          await film('絵はがきに戻る');
          await page.locator('.sp-close').click();
        }
      }else if(flag('DRAG')){
        const flags=page.locator('.sj-slots button');
        await flags.first().dragTo(zones.nth(segment));
        await flags.last().dragTo(zones.nth(3));
        await zones.nth(3).dragTo(zones.nth(segment));
        assert.equal(await zones.nth(segment).getAttribute('data-flags'),'2');
        await zones.nth(segment).locator('.sj-ribbon').dragTo(zones.nth(3));
        assert.equal(await zones.nth(3).getAttribute('data-flags'),'1');
        await zones.nth(3).locator('.sj-ribbon').dragTo(zones.nth(segment));
        assert.equal(await zones.nth(segment).getAttribute('data-flags'),'2');
      }else{
        await zones.nth(segment).click();
        await zones.nth(segment).click();
      }
      const noLeak=async()=>{
        assert.doesNotMatch(await read('#app'),/三頭同着|三頭とも、一着|三頭、一緒|一着が三頭|同着圏|先頭から三頭/);
        assert.equal(await page.locator('.sj-lineup,.sj-tied,.fn-photo').count(),0);
      };
      await noLeak();
      assert.equal(await page.locator('.sj-success .sj-fast').count(),1);
      assert.equal(await page.locator('.sj-terrace[data-full=true] .sj-up').count(),10);
      if(flag('COMPARE')){
        const before=await story();
        await page.locator('.sj-change').last().click();
        await film('手帖に戻る');
        await page.locator('.sj-checkpoint').last().click();
        await film('手帖に戻る');
        assert.deepEqual(await story(),before);
      }
      await tap('本番で追う区間');
      assert.equal(await stage(),'trialDesk');
      if(flag('BATON'))await baton(true);
      if(recipe)assert.equal((await story()).lessons.join(''),recipe.slice(student.length));
      assert.equal(!!(await story()).club,flag('CLUB'));
      assert.equal(!!(await story()).team,flag('TEAM'));
      if(flag('TEAM')){
        await page.locator('.sj-followup').click();
        await film('中継席へ');
        console.log('写真に写った'+student+'と町の二頭で練習');
      }
      await fit();
      assert.doesNotMatch(await read('#app'),/三頭同着/);
      assert.doesNotMatch(await read('#app'),/引き分けられる/);
      await noLeak();
      const marks=page.locator('.sj-watch-key');
      assert.equal(await marks.count(),5);
      await marks.last().click();
      assert.match(await page.locator('.sj-watch-art .sj-wall').getAttribute('src'),/course_street/);
      if(flag('COMPARE')){
        await page.locator('.sj-watch-film').click();
        await film('中継席へ');
      }
      if(flag('KEEP')){
        await page.locator('.sj-links button').last().click();
        await film('中継席へ',false,true);
      }
      await tap('中継を頼む');
      assert.equal((await story()).watch,4);
      await noLeak();
      const comparison=page.locator('.sj-print-row');
      assert.equal(await comparison.count(),2);
      for(const row of [comparison.first(),comparison.last()]){
        assert.match(await row.innerText(),/直線[\s\S]*区間/);
        assert.equal(await row.locator('img:visible').count(),1);
      }
      if(flag('KEEP')){
        const earlier=await story();
        for(const row of [comparison.first(),comparison.last()]){
          await row.click();await film('手帖へ');
          assert.deepEqual(await story(),earlier);
        }
      }
      await tap('竜舎の前で');
      assert.equal(await stage(),'loom');
      assert.equal(await page.evaluate(()=>_epRobeOwned()),owned);
      if(!owned){
        if(flag('SAVE_GIFTS'))await page.evaluate(()=>{
          window._robeSave=saveGame;
          saveGame=()=>state.player.flags.dragonRobeGranted?false:window._robeSave();
        });
        await page.locator('#app .sf-primary').first().click();
        if(vnMs<=100)await page.locator('.dlg-skip:visible').first().click();
        if(flag('SAVE_GIFTS')){
          const button=page.getByRole('button',{name:'もう一度受け取る'});
          await button.waitFor();
          assert(await page.evaluate(()=>!_epRobeOwned()&&!state.player.flags.dragonRobeGranted));
          await page.evaluate(()=>{saveGame=window._robeSave});
          await button.click();
          console.log('戴冠衣を再保存');
        }
        await page.locator('.ep-robe-popup .navpop-go').click();
        assert.equal(await page.evaluate(()=>state.player.flags.dragonRobeGranted),true);
      }else assert.equal(await page.locator('.ep-robe-popup').count(),0);
      await resume();
      assert.equal(await page.evaluate(()=>state.player.outfitsWon.filter(id=>id==='dragonrobe').length),1);
      await tap('戴冠衣をまとって');
      const pad=page.locator('.sa-paddock');
      assert.equal(await pad.locator('button').count(),8);
      for(const id of ['miruka','raika',miss?'gando':'rosso']){
        await pad.locator('[data-id="'+id+'"]').click();
        assert.equal(await page.locator('.sa-tip').getAttribute('data-id'),id);
      }
      await fit();
      await tap('旗の人に'+tip);
      assert.equal(await page.locator('.sa-snapshot img').count(),2);
      await page.locator('.sa-snapshot img').evaluateAll(list=>Promise.all(list.map(img=>img.decode())));
      await tap(pier?'船から見た曲がり角':'朝市から見た内側');
      if(short)await tap('ミミの本命を中継');
      if(flag('BATON')){
        await page.locator('.sr-try summary').click();
        await page.locator('.sr-test-dragon[data-id="miruka"]').click();
        await page.locator('.sr-test-dragon[data-id="rosso"]').click();
        assert.match(await read('.sr-try-slip'),/票が応援/);
      }
      const projected=await read('.sr-proof');
      await tap(pier?'船の映像を中継':'朝市の映像を中継');
      assert.notEqual(await read('.sr-proof'),projected);
      if(flag('BATON')){
        assert.equal(await page.locator('.sr-try[open] .sr-test-dragon[aria-pressed=true]').count(),2);
        await page.locator('.sr-try summary').click();
      }
      if(miss&&!short)await tap('で八頭を上映');
      await fit();
      // 取材の動作は play_rondo で確認し、ここでは掲載済みの旅の記録から開幕へ。
      if(flag('RONDO')){
        await page.evaluate(()=>{
          const wake=RondoWake.restore({v:1,fish:8,wing:true,order:'ew',finished:true,extras:3,x:991,y:652,
            trail:[[1046,638,0],[1184,416,36],[1045,318,0],[944,608,0],[836,613,49],[698,612,0],[223,530,0],[240,272,0],[985,646,0]]});
          state.player.rondoTrip={v:1,seen:true,wake,cover:1,published:true,airRecord:{time:3410},harbor:{best:5,quick:4,song:181}};
          saveGame();
        });
      }
      if(flag('MAIL'))await page.evaluate(()=>{
        state.player.islandMail={poro:[820,340,0],fugaku:[740,310,0],raiou:[860,370,0],
          goka:[780,490,0],souten:[820,220,0],yomi:[540,400,-135],phenix:[700,130,0],glaze:[820,280,0]};
        saveGame();
      });
      await tap('二人に号外');
      const receipt=()=>page.evaluate(()=>state.player.shingan.festival.active.receipt);
      const locked=await receipt();
      assert.equal(locked.success,true);
      if(flag('CLUB'))assert.ok(await page.evaluate(()=>{
        const b=state.player.shingan.festival;
        const plan=ShinganJournal.finalPlan(b.story);
        return Object.keys(plan.training).every(id=>String(plan.training[id])===String(b.active.training[id]));
      }));
      assert.equal(locked.other.readers[1].rate===0,miss);
      const issue=await page.evaluate(()=>state.player.shingan.festival.active.issue);
      assert.deepEqual(issue.returning,promises);
      assert.equal(issue.reserved,locked.other.readers.reduce((n,d)=>n+d.reserved,0));
      await resume();
      assert.equal(await stage(),'declare');
      assert.deepEqual(await receipt(),locked);
      await noLeak();
      if(flag('RONDO')||delivered){
        await page.locator('.ro-readers img').first().evaluate(im=>im.decode());
        if(delivered){
          assert.deepEqual((await story()).rondo,delivered);
          assert.match(await read('.ro-readers'),/8匹/);
          if(flag('PORO_LENS')){
            await page.locator('.rp-ticket .rc-print').waitFor();
            await page.locator('.rp-ticket').click();
            assert(await page.locator('.rp-reply').isVisible());
            assert.match(await read('.rp-reply'),/ポロ、こっち見てる/);
            await page.locator('.rp-ticket').click();
            assert(!await page.locator('.rp-reply').isVisible());
          }
          assert.equal(await page.locator('.rd-memory .rd-sketch').getAttribute('aria-label'),await page.evaluate(i=>RondoRuins.finds[i][0],delivered.illustration));
        }else{
          assert.match(await read('.ro-readers'),/橋だよ/);
          assert.match(await read('.ro-readers'),/ポロの勝ち/);
          assert.equal((await story()).rondo.wake.trail.length,9);
          assert.equal((await story()).rondo.harbor.song,181);
          const leaf=page.locator('.ro-readers .rp-leaf');
          await leaf.click();assert.match(await read('.rp-voice'),/お昼/);
          assert(await leaf.locator('.rw-margin').evaluate(e=>e.clientHeight>40&&getComputedStyle(e).backgroundImage.includes('rondo_shallows')));
          await leaf.click();assert.match(await read('.rp-voice'),/虹/);
          await leaf.click();assert.equal(await leaf.getAttribute('aria-expanded'),'false');
        }
        await fit();
        await page.locator('.rh-echo').click();
        await page.locator('.rh-echo[data-beat]').waitFor();
        await page.locator('.rh-echo:enabled').waitFor();
        assert.deepEqual(await receipt(),locked);
        await page.locator('.ro-readers .ro-stub').click();
        await tap('手帖を閉じて');
        await resume();
        assert.equal(await page.locator('.ro-readers').count(),0);
        assert.deepEqual(await receipt(),locked);
        await noLeak();
      }
      if(flag('FIELD')&&roster.length)assert.equal((await story()).fieldGuest,roster[0]);
      if(flag('MAIL')){
        assert.equal((await story()).invitations.length,8);
        await page.locator('.am-crowd img').evaluate(im=>im.decode());
        assert.equal(await page.locator('.am-seat').count(),8);
        await page.locator('[data-letter=souten]').click();
        assert.match(await read('.am-voice'),/帆を張る/);
        await fit();
        if(process.env.FINALE_MAIL_SHOT)await page.screenshot({path:process.env.FINALE_MAIL_SHOT,animations:'disabled'});
        await tap('手を振って');
        await resume();
        assert.equal(await page.locator('.am-stand').count(),0);
        assert.deepEqual(await receipt(),locked);
      }else assert.equal(await page.locator('.am-stand').count(),0);
      assert.equal(await page.locator('.sj-sealed').count(),1);
      await page.locator('.sj-picture img').first().evaluate(im=>im.decode());
      const startPic=page.locator('.sj-picture');
      await startPic.locator('.sj-overlay').nth(1).waitFor({state:'attached'});
      assert.deepEqual(await startPic.locator('img').evaluateAll(ims=>ims.map(i=>i.src.split('/').pop())),['celestia_start.webp','celestia_start_closed.webp','celestia_start_closed.webp']);
      if(process.env.FINALE_START_SCREENSHOT)await page.screenshot({path:process.env.FINALE_START_SCREENSHOT,animations:'disabled'});
      await page.evaluate(()=>{
        const bell=ShinganFinish.gate;
        window.startedHere=0;
        ShinganFinish.gate=dlg=>{
          const open=bell(dlg);
          if(dlg.querySelector('.sw-bell strong')?.textContent==='神兎大レース')window.startedHere++;
          return open;
        };
      });
      await tap('八頭の走りを見届ける');
      if(flag('NOTICE'))assert.deepEqual((await story()).readersAtPost,[{i:2,id:'souten',post:2}]);
      if(star){
        const focus=await page.evaluate(id=>commentaryName(id),star);
        assert.ok((await read('.s5-monitor b')).startsWith(focus));
      }
      await film('写真判定へ',true);
      assert.equal(await page.evaluate(()=>window.startedHere),1);
      await page.locator('.fn-photo').waitFor();
      assert.doesNotMatch(await read('.sw-wire header'),/同着/);
      const shot=page.locator('.sw-wire .sw-frame');
      await page.waitForSelector('.sw-ready');
      assert.equal(await page.locator('.sj-lineup img').count(),0);
      const timer=shot.locator('input');
      await timer.press('End');
      await page.waitForFunction(()=>document.querySelector('.sw-wire header').textContent.includes('三頭同着'));
      await timer.press('Home');
      await page.waitForFunction(()=>document.querySelector('.sw-frame output').textContent==='0.400 秒前');
      await page.locator('.sw-paper').click();
      assert.equal(await timer.inputValue(),'400');
      assert.equal(await page.locator('.sj-lineup img').count(),3);
      if(flag('BATON')){
        assert.equal((await story()).sealedTips.length,3);
        assert(await page.locator('.ss-replies button').count()>=1);
        await page.locator('.se-impact summary').click();
        const then=await read('.se-measure strong');
        await page.locator('.se-flip').last().click();
        assert.notEqual(await read('.se-measure strong'),then);
        await page.locator('.se-impact summary').click();
      }
      if(flag('WIRE')){
        const reels=page.locator('.sw-reel button');
        assert(await reels.count()>=2);
        await reels.first().click();
        await page.locator('.s5-compare button').first().click();
        assert.match(await read('.s5-compare'),/本番/);
        await page.locator('.s5-next').click();
        await reels.last().click();
        await page.locator('.s5-cinema .rc-wrap canvas').first().waitFor({state:'attached'});
        assert.equal(await page.locator('.s5-overlook button').count(),9);
        await page.locator('.s5-shoot').click({timeout:60000});
        if(flag('PRINT')){
          await page.locator('.s5-print .s5-take').click();
          assert.equal(await read('.s5-take'),'選択中');
          await page.locator('.sw-kept img').evaluate(im=>im.decode());
        }
        await page.locator('.s5-print[open] button').first().click();
        await page.locator('.s5-next').click();await fit();
        assert.deepEqual(await receipt(),locked);
        const paper=page.locator('.sw-more');
        await paper.locator('summary').click();
        const run=await page.evaluate(()=>{
          const r=shinganRun(state.player.shingan.festival.active.training);
          return {rows:r.rows,clocks:r.splits.map((s,k)=>SHINGAN_ROSTER.map((d,j)=>[d.id,s[j].toFixed(3),r.passLog[k][j]]))};
        });
        for(let k=0;k<5;k++){
          await paper.locator('.sw-tabs button').nth(k).click();
          const times=await paper.locator('.sw-times button').evaluateAll(nodes=>nodes.map(b=>[b.querySelector('img').src.split('/').pop().split('.')[0],b.querySelectorAll('b')[1].textContent]));
          assert.deepEqual(times,run.clocks[k].sort((a,b)=>a[2]-b[2]).map(x=>x.slice(0,2)));
          await fit();
        }
        assert.equal(await paper.locator('.sw-first').count(),3);
        await paper.locator('.sw-times button').last().click();
        await page.locator('.s5-cinema .rc-wrap canvas').first().waitFor({state:'attached'});
        assert.match(await read('.s5-monitor'),/ポロ/);
        await page.locator('.s5-next').click();
        await paper.locator('summary').click();
        assert.deepEqual(await receipt(),locked);
        console.log('写真判定、全40区間の通過順と累計時計、最後尾の視点、精算は不変');
      }
      assert.deepEqual(await page.locator('.sj-lineup img').evaluateAll(a=>a.map(x=>x.src.split('/').pop().split('.')[0])),locked.order.slice(0,3));
      await tap('観客席で、まだ旗');
      await page.locator('.sj-after').waitFor();
      await page.locator('.sf-primary').first().click();
      await page.locator('.s5-cinema .rc-wrap canvas').first().waitFor({state:'attached'});
      if(flag('CHEER')){
        const wave=page.locator('.sj-cheer');
        await wave.scrollIntoViewIfNeeded();
        if(flag('RONDO')){
          await page.waitForSelector('.rc-stage .sj-bank .sj-bell',{state:'attached'});
          assert.equal(await page.locator('.sj-bank .sj-bell').count(),5);
          const box=await wave.boundingBox();
          const y=box.y+box.height/2;
          await page.mouse.move(box.x+25,y);await page.mouse.down();
          await page.mouse.move(box.x+box.width-20,y,{steps:5});
          await page.mouse.up();
          await page.waitForSelector('.sj-bank .sj-answer:nth-child(3)',{state:'attached'});
          if(process.env.FINALE_CHEER_SCREENSHOT)await page.screenshot({path:process.env.FINALE_CHEER_SCREENSHOT});
        }else await wave.click();
        assert.match(await read('.sj-cheer'),/ポロ/);
      }
      await page.locator('.s5-rail input[type=range]').evaluate(range=>{range.value=1000;range.dispatchEvent(new Event('input'));});
      await page.locator('.s5-next').click();
      await page.locator('.sj-reunion img').evaluate(im=>im.decode());
      await tap('丸とバツの続きを');
      assert.equal(!!(await story()).flagWave,flag('CHEER'));
      await page.locator('.sr-eyes img').evaluateAll(ims=>Promise.all(ims.map(im=>im.decode())));
      assert.match(await read('#app'),/引き分けだね/);
      if(process.env.FINALE_SCREENSHOT){
        await page.locator('.sr-eyes .sr-eye').evaluate(async el=>{
          await Promise.all(el.getAnimations().map(a=>a.finished));
        });
        await page.locator('.sr-page').screenshot({path:process.env.FINALE_SCREENSHOT,type:'jpeg',quality:88,animations:'disabled'});
      }
      if(flag('BATON')){
        await page.locator('.se-notes summary').click();
        for(const tab of await page.locator('.se-tab').all())await tab.click();
        assert.match(await read('.se-notes'),/44通り/);
        await page.locator('.se-notes summary').click();
      }
      await tap('隣の窓口');
      const pays=await read('.fn-returns');
      assert.equal(await page.locator('.sa-witnesses figure').count(),2);
      assert.equal((await read('.sa-photofinish')).includes('的中'),!miss);
      assert.match(pays,/元返し/);
      assert.ok(locked.other.readers[0].rate>1);
      await page.locator('.sr-review summary').click();
      assert.equal(await page.locator('.sr-review>div').count(),3);
      assert.equal(await page.locator('.sr-review .sr-current').count(),1);
      const follow=page.locator('details').filter({hasText:'次の紀行で追う子'});
      await follow.locator('summary').click();
      const eighth=locked.other.order.at(-1),forecast=(await story()).topic;
      assert.equal(await follow.locator('.sa-candidate').count(),8);
      await follow.locator('[data-id="'+eighth+'"]').click();
      assert.equal(await follow.locator('[aria-pressed=true]').getAttribute('data-id'),eighth);
      assert.equal((await story()).topic,forecast);
      await fit();
      assert.deepEqual(await receipt(),locked);
      const checkTrip=async host=>{
        const photo=host.locator('.sa-card');
        if(!trails){assert.equal(await photo.count(),0);return;}
        await photo.locator('img').evaluateAll(ims=>Promise.all(ims.map(im=>im.decode())));
        assert.equal(await photo.locator('img').count(),3);
        assert.match(await photo.locator('img').first().getAttribute('src'),new RegExp('/'+trip+'[.]webp$'));
        const then=owned?'dragonrobe':veteran?'jungle':'drajela';
        assert.equal(await photo.locator('img').last().getAttribute('src'),'images/story/late/'+then+'.webp');
        await fit();
      };
      await tap('二人で朝ごはん');
      assert.equal((await story()).nextTopic||forecast,eighth);
      await checkPort();
      await tap('船、間に合いますか');
      await checkPort();
      assert.match(await read('#app'),/賭けはひと休み。しばらくこの町でのんびりするよ/);
      await resume();
      await checkPort();
      assert.match(await read('#app'),/明日はわたしがあんパン/);
      await checkTrip(page.locator('.sr-page'));
      await tap('いつもの席');
      assert.match(await read('#app'),jump?/あの八頭/:new RegExp(pick+'の話'));
      if(flag('BATON')&&!jump){
        await page.locator('.se-neighbor').click();
        await page.locator('.sj-cheer').click();
        await page.locator('.s5-next').click();
        await page.locator('.se-listening').waitFor();
      }
      await tap('坂の上へ');
      const hill=page.locator('.sj-hill-wave');
      if(await hill.count()){
        await hill.click();
        await page.locator('.sj-hill-print').waitFor();
        assert.equal((await story()).hillPhoto,true);
      }
      if(veteran)assert.match(await read('.sj-slip'),/順番がちがう/);
      const covers=page.locator('.sj-cover-pick');
      const printing=flag('PRINT')&&flag('WIRE');
      assert.equal(await covers.count(),order.length+(printing?2:1));
      const keepCover=printing||flag('KEEP')||flag('HISTORY')||flag('ARCHIVE');
      const coverIndex=printing?order.length+1:keepCover?(flag('CHEER')?1:order.length):0;
      if(printing){
        assert.equal(await covers.last().getAttribute('aria-pressed'),'true');
        assert.equal(await covers.last().locator('img').getAttribute('src'),(await story()).raceProof);
      }
      for(const i of [order.length,0,coverIndex]){
        await covers.nth(i).click();
        assert.equal(await covers.nth(i).getAttribute('aria-pressed'),'true');
      }
      const headline=await read('.sj-covers p');
      const photoSource=await covers.nth(coverIndex).locator('img').getAttribute('src');
      if(keepCover)assert.match(photoSource.slice(0,22),/^data:image\//);
      await fit();
      if(flag('ROLLBACK')){
        const setup=await page.evaluate(()=>{
          window.savedFunction=saveGame;
          window.saveGame=()=>false;
          return [state.assets,state.player.assetsPeak,state.player.totalAssets];
        });
        await page.locator('button').filter({hasText:'声に出して読む'}).click();
        const err=page.locator('.navpop-ov').filter({hasText:'帳簿を保存できませんでした'});
        await err.waitFor();
        assert.deepEqual(await page.evaluate(()=>{
          window.saveGame=window.savedFunction;
          return [state.assets,state.player.assetsPeak,state.player.totalAssets];
        }),setup);
        assert.equal(await stage(),'sanctuary');
        await err.locator('button').last().click();
      }
      await tap('声に出して読む');
      const blessed=()=>page.evaluate(()=>isLifeAssetUnlocked(state,LIFE_ASSETS.find(d=>d.id==='holy_blessing'),0));
      assert.equal(await blessed(),true);
      await resume();
      assert.equal(await blessed(),true);
      assert.equal(await stage(),'grace');
      assert.equal((await story()).cover,coverIndex);
      if(printing){assert.equal((await story()).raceProof,undefined);assert.equal((await story()).coverPrint,photoSource);}
      const listen=async selector=>{
        const before=await page.evaluate(()=>[state.player.coins,state.player.shingan.festival,state.assets.rescueBonus,state.assets.livingValue]);
        await page.locator(selector).click();
        const water=page.locator('.sg-memento');
        await water.locator('.sj-wall').evaluate(im=>im.decode());
        await water.locator('.sg-pool').click();
        await water.locator('.sg-pool').press('Enter');
        assert.match(await water.innerText(),/聖龍の加護/);
        assert.match(await water.innerText(),/1,000/);
        await fit();
        await water.locator('.sg-return').click();
        await water.waitFor({state:'detached'});
        assert.deepEqual(await page.evaluate(()=>[state.player.coins,state.player.shingan.festival,state.assets.rescueBonus,state.assets.livingValue]),before);
      };
      if(flag('LAKE'))await listen('.sg-award');
      if(keepCover){
        assert.ok((await story()).coverPrint?.startsWith('data:image/webp;'));
        assert.ok((await story()).coverPrint.length<=18432);
        assert.ok((await read('.sj-subtitle >> nth=0')).includes(headline));
      }
      assert.equal(await page.evaluate(()=>{
        const original=JSON.parse(localStorage.getItem(SAVE_KEY)).assets;
        return original.rescueBonus===state.assets.rescueBonus&&original.livingValue===state.assets.livingValue&&original.rescueBonus>=1000;
      }),true);
      async function spread(){
        if(!flag('TRIP')||!flag('INK'))return;
        await page.locator('.rs-open').click();
        const dlg=page.locator('.rs-print[open]');
        await dlg.locator('canvas').nth(1).waitFor();
        assert.equal(await dlg.locator('canvas').count(),2);
        assert(await dlg.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
        const wait=page.waitForEvent('download');
        await dlg.locator('footer button').first().click();
        const file=await wait;
        assert.match(file.suggestedFilename(),/壁画の続き/);
        const buf=require('node:fs').readFileSync(await file.path());
        assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20)],[2000,1340]);
        await file.delete();
        await dlg.locator('footer button').last().click();
        console.log('見開き保存と閉じる操作 OK');
      }
      await spread();
      await page.getByText('ポロと、新しい一日へ',{exact:true}).click();
      if(flag('FULL_ROLL'))console.log('送り出し',await require('./watch_ending.cjs')(page));
      else{
        await page.locator('.navpop-cancel').click();
        await page.locator('.edr-skip').click();
      }
      await page.locator('.edr-done').click();
      await page.waitForFunction(()=>getStoryFlag('gameCleared')&&state.ui.screen==='home');
      assert.deepEqual(await page.evaluate(()=>chapterInvariants()),[]);
      assert(await page.evaluate(()=>kmTourPartyAvailable().includes('celestia')));
      assert(await page.evaluate(()=>endingSendoff().some(row=>row[0]==='celestia'&&row[1].includes('町で朝ごはん'))));
      assert.match(await page.evaluate(()=>storyEndingNarrative().finStory.join('')),/この町でのんびり/);
      assert.equal(await page.evaluate(()=>endingSendoff().find(row=>row[3]?.folio)?.[3].folio),eighth);
      await page.locator('.navpop-ov').filter({hasText:'ポロのグルメレース'}).getByRole('button',{name:'わかった！'}).click();
      assert.equal(await page.evaluate(()=>state.player.coins),money);
      await page.evaluate(()=>renderKiko());
      const archive=page.locator('.sj-special');
      await archive.waitFor();
      // 試遊の初回は、日替わり印税をいつもの受取ボタンで閉じる。
      if(await page.evaluate(()=>!!checkDailyLogin()))await page.locator(".login-ov .lb-claim").click();
      assert.equal(await archive.locator('.sj-strip button').count(),order.length);
      assert.equal(await archive.locator('.sj-jacket h2').innerText(),headline);
      await archive.locator('.sj-jacket img').evaluate(im=>im.decode());
      if(keepCover){
        await page.evaluate(()=>{for(const k of Object.keys(sessionStorage))if(k.includes(':journal:'))sessionStorage.removeItem(k);});
        await page.reload({waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>state.ui.screen==='home');
        await page.evaluate(()=>renderKiko());
        await archive.waitFor();
        assert.equal(await archive.locator('.sj-jacket img').getAttribute('src'),(await story()).coverPrint);
        await archive.locator('.sj-jacket img').evaluate(im=>im.decode());
      }
      await spread();
      if(flag('NOTICE')){
        assert.equal(await archive.locator('.kw-flight').count(),1);
        assert.deepEqual((await story()).readersAtPost,[{i:2,id:'souten',post:2}]);
        assert.deepEqual((await story()).works.built[0].pins,[8,8,14,12,14]);
        if(flag('OPENING')){
          const frozen=await page.evaluate(()=>JSON.stringify(state.player.shingan.festival));
          await archive.locator('.kw-preview').click();
          await page.locator('.rc-wrap canvas').first().waitFor({state:'attached'});
          await page.locator('.s5-street').click();
          await page.waitForSelector('.s5-street[aria-pressed=true]');
          await page.locator('.s5-next').click();
          await archive.locator('.kw-flight').click();
          await page.locator('.kf-start:enabled').waitFor();
          const marks=await page.evaluate(async()=>{
            const p=state.player,W=ShintoWorks,road=W.approved(p.shingan.festival.story);
            const c=W.course({id:'race_lapan_shinto_grand',shintoProgram:'opening',shintoRoad:road});
            const flight=ShintoFlight.create(c);
            for(let i=0;i<8000&&!flight.done;i++){
              flight.target=flight.goals[flight.next]?.x||0;
              ShintoFlight.step(flight,1/30);
            }
            const save=saveGame;let failed=false;
            try{saveGame=()=>false;await ShinganOfficial.keepOpening(p,road,flight)}
            catch(e){failed=e.message.includes('飛行記録を保存できません')}
            finally{saveGame=save}
            if(!failed||p.kikoOpening)throw Error('飛行の保存失敗を戻せていない');
            await ShinganOfficial.keepOpening(p,road,flight);
            return [W.memories(p).best,W.memories(p).company,ShintoNotice.photos('poro')[0]?.ref.eight];
          });
          assert.deepEqual(marks,[15,7,true]);
          await page.locator('.kf-back').click();
          assert.equal(await page.evaluate(()=>JSON.stringify(state.player.shingan.festival)),frozen);
          await page.evaluate(()=>renderKiko());
          assert.match(await archive.locator('.kw-flight').innerText(),/15.15.*8頭/);
          console.log('号外の門前町と鈴15個・八頭印。開催帳簿の不変と保存失敗時の復旧');
        }
      }
      assert.match(await archive.innerText(),/八着/);
      if(flag('ENCORE')){
        const summary=archive.locator('summary').filter({hasText:'夜市で撮った'});
        await summary.click();
        assert.equal(await archive.locator('.sa-souvenir').getAttribute('data-take'),'3');
        await archive.locator('.sa-souvenir img').evaluate(im=>im.decode());
        await summary.click();
      }
      if(flag('WIRE')){
        const clocks=archive.locator('.sw-more');
        await clocks.locator('summary').click();
        await clocks.locator('.sw-ready').waitFor();
        assert.equal(await clocks.locator('.sw-first').count(),3);
        await clocks.locator('summary').click();
      }
      if(flag('MAIL')){
        await archive.locator('.am-stand summary').click();
        assert.equal(await archive.locator('.am-seat').count(),8);
        await archive.locator('[data-letter=yomi]').click();
        await archive.locator('.am-again').click();
        await page.locator('.am-got').waitFor({timeout:16000});
        await page.locator('.am-close').click();
        await archive.locator('.am-stand summary').click();
      }
      await archive.locator('.sj-letter summary').click();
      await archive.locator('.sj-letter>img').evaluate(im=>im.decode());
      if((await story()).topic){
        const leaf=archive.locator('.sj-letter .sj-flipbook');
        await leaf.waitFor();
        await leaf.click();
        const six=await leaf.evaluate(b=>Array.from({length:6},()=>{
          b.click();return b.querySelector('canvas').toDataURL();
        }).reduce((s,p)=>s.add(p),new Set()).size);
        assert.equal(six,6);
        await archive.locator('.sj-letter summary').click();
        await leaf.waitFor({state:'detached'});
        await archive.locator('.sj-letter summary').click();
      }
      await checkTrip(archive);
      await fit();
      if(flag('THREE')){
        await archive.locator('.sj-keepsakes summary').filter({hasText:'島からの返信'}).click();
        const keeps=archive.locator('.sj-gifts button');
        assert.equal(await keeps.count(),3);
        await keeps.last().click();
        await film('紀行へ戻る');
        await archive.locator('.sj-fans').click();
        await page.locator('.sj-group-photo img').evaluate(im=>im.decode());
        await page.locator('.sj-group-photo button').click();
        await fit();
      }
      if(flag('DIRECT')){
        const before=await page.evaluate(()=>state.player.shingan.festival);
        const openings=await page.evaluate(()=>window.startedHere);
        await archive.locator('.sj-rerun:not(.sw-camera)').click();
        await film('紀行へ戻る');
        assert.equal(await page.evaluate(()=>window.startedHere),openings);
        assert.deepEqual(await page.evaluate(()=>state.player.shingan.festival),before);
      }
      if(flag('ARCHIVE')){
        await archive.locator('.sj-strip button').last().click();
        await film('紀行へ戻る');
      }
      if(flag('CARDS')){
        const before=await page.evaluate(()=>[state.player.coins,state.player.shingan.festival]);
        await archive.locator('.sp-open').click();
        const book=page.locator('.sp-book');
        const ids=await page.evaluate(()=>ShinganAlbum.ids);
        const earned=await page.evaluate(()=>Object.keys(ShinganAlbum.collected(state.player)));
        assert.ok(earned.length>0);
        for(const [i,id] of ids.entries()){
          await book.locator('[data-id="'+id+'"]').click();
          if(!earned.includes(id)){
            const site=['stall','pier','flag'][i%3];
            const row=book.locator('.sp-row');
            await row.first().locator('button').nth([2,1,0][i%3]).click();
            const lessons=await page.evaluate(({site,id})=>{
              for(let k=0;k<25;k++){
                const lessons=[k%5,Math.floor(k/5)];
                if(ShinganAlbum.read(id,{site,club:false,lessons}).result.won)return lessons;
              }
            },{id,site});
            assert.ok(lessons);
            for(const k of lessons){
              if(await book.locator('.sp-print').count())break;
              await row.last().locator('button').nth(k).click();
              await page.waitForTimeout(120);
            }
          }
          await book.locator('.sp-print img').evaluate(im=>im.decode());
          assert.ok(await book.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
          if(flag('ALL_REPLAYS')||i===7){
            await book.locator('.sp-play').click();
            await film('絵はがきに戻る');
            await book.waitFor();
          }
        }
        assert.match(await book.locator('header').innerText(),/全八枚/);
        await book.locator('.sp-close').click();
        await archive.locator('.sp-open').filter({hasText:'全八枚'}).waitFor();
        assert.deepEqual(await page.evaluate(()=>[state.player.coins,state.player.shingan.festival]),before);
        assert.equal(await page.evaluate(()=>Object.keys(ShinganAlbum.collected(JSON.parse(localStorage.getItem(SAVE_KEY)).player)).length),8);
      }
      if(flag('LAKE')){
        await page.evaluate(()=>renderLifeCollection());
        await listen('.sg-owned');
        console.log('加護の受取、生活資産から再訪、加算なし');
      }
      await unmodified();
      assert.deepEqual(errors,[]);
      console.log('PASS',pick,tip,pays);
      return;
    }
    // 旧構成での試遊手順。
    await tap('スミカと払戻箱');
    assert.match(await read('#app'),/6,400/);
    const trial=page.locator('.fn-countertest');
    assert.match(await read('.fn-countertest output'),/35,200/);
    await trial.getByText('全票が一着なら').click();
    assert.match(await read('.fn-countertest output'),/[-−]24,000/);
    await tap('一缶を受け','屋台への石段','朝市を');
    assert.match(await read('.fn-budget'),/9,200/);
    await tap('フガク','桟橋で配る','を載せて');
    assert.equal(await page.locator('.fn-reader .fn-line').count(),1);
    await tap('連絡船の予定','マクラと桟橋','二窓',miss?'ライオウ':'フェニックス','屋台で手渡す','を載せて');
    const tickets=await page.locator('.fn-reader .fn-line').allInnerTexts();
    assert.equal(tickets.length,2);
    assert.match(tickets[0],miss?/外れ/:/的中/);
    assert.match(tickets[1],/的中/);
    assert.match(await read('.fn-wide-return'),/ワイド　[1-9]/);
    if(miss)assert.match(await read('.fn-duel-bill b'),/ワイドが単勝を/);
    await tap('前売りを受け','屋台の取り置き','観戦船の二席','予想会の中継',
      '開催日の札','いつもの屋台','戸を叩く','目を閉じ','腰掛け','マイク','フガク','夜の練習','峡谷に','隣に座る','もう一つの出走表',tip);
    if(miss)await tap('桟橋で配る');
    await tap('新聞を渡す','竜舎へ向かう');
    await page.locator('.ep-robe-popup .navpop-go').click();
    console.log('窓口と前夜を通過');
    await tap('八頭で合同');
    assert.equal(await page.locator('.fn-counterplay .refund').count(),0);
    assert.match(await read('.fn-rival'),/単勝/);
    await tap('ソウテン','末脚','末脚');
    const compare=()=>page.locator('.fn-comparison tr td:last-child').allTextContents();
    assert.equal(new Set(await compare()).size,2);
    assert.equal(await page.locator('.fn-refund').count(),2);
    assert.match(await read('.fn-rival'),/ワイド/);
    assert.equal(await page.locator('.fn-counterplay .refund').count(),2);
    // 力を伸ばしすぎると、新しい一着に買い替えられる。手帖を戻せばワイドに戻る。
    if(!miss){
      await tap('末脚','末脚');
      assert.equal(await page.locator('.fn-counterplay .refund').count(),0);
      assert.match(await read('.fn-rival'),/ソウテン.*単勝/);
      await tap('一手戻す','一手戻す');
      assert.equal(await page.locator('.fn-counterplay .refund').count(),2);
    }
    await tap('しおりを挟む','末脚');
    await resume();
    assert.match(await read('.fn-delta'),/短縮/);
    await tap('入れ替える');
    assert.match(await read('.fn-delta'),/遅れ/);
    await tap('しおりを外す','一手戻す','やり直す','勝負を挑む','ゲートを開く','判定');
    assert.match(await read('#app'),/二頭同着/);
    await page.locator('button.fn-exposure').filter({hasText:'ヨミ'}).click();
    assert.match(await read('.fn-study'),/0.550秒/);
    await tap('練習を続');
    assert.match(await read('.fn-train'),/ヨミ　／/);
    await tap('＋5','末脚','＋1','末脚','末脚');
    assert.equal(new Set(await compare()).size,1);
    assert.equal(await page.locator('.fn-refund').count(),3);
    assert.equal(await page.locator('.fn-counterplay .refund').count(),3);
    assert.equal(await page.locator('.fn-bets').count(),0);
    await fit();
    await tap('勝負を挑む','ゲートを開く','判定');
    await resume();
    assert.match(await read('#app'),/三頭同着/);
    const recording=page.locator('.fn-photo');
    const before=await page.evaluate(()=>JSON.stringify(state.player.shingan.festival));
    assert.equal(await recording.locator('.fn-exposure:visible').count(),3);
    await recording.getByText('最後の一頭まで映す').click();
    assert.equal(await recording.locator('.fn-exposure:visible').count(),8);
    assert.match(await read('.fn-callout'),/フガク/);
    assert.match(await read('.fn-called'),/フガク/);
    await recording.getByText('先頭に寄る').click();
    const seek=recording.locator('input');
    await seek.press('Home');
    assert.equal(await seek.inputValue(),'0');
    await recording.getByText('直線を再生').click();
    await page.waitForFunction(()=>document.querySelector('.fn-photo input').value==='100');
    assert.equal(await page.evaluate(()=>JSON.stringify(state.player.shingan.festival)),before);
    await tap('払戻の窓口へ');
    assert.match(await read('#app'),/引き分けだね/);
    await page.locator('.fn-relief img').evaluate(img=>img.decode());
    await tap('隣の窓口');
    console.log('二頭での再挑戦、三頭での決着を確認');
    const pays=await page.locator('.fn-returns>div').allInnerTexts();
    assert.equal(pays.length,3);
    assert.match(await read('.fn-front-result'),miss?/ガンド.*払戻なし/:/ロッソ.*的中/);
    assert.match(await read('.fn-front-result'),/複勝　[1-9][0-9]*票/);
    assert.match(pays[0],/1.00倍.*元返し/);
    assert.match(pays[1],/ロッソ/);
    assert.match(pays[2],/払戻なし/);
    await tap('最後の一部');
    assert.equal(await page.locator('.fn-news-row').count(),8);
    assert.match(await read('.fn-news-row:first-of-type'),new RegExp(tip));
    assert.match(await read('.fn-issue + p + p'),miss?/払戻なし/:/倍/);
    await fit();
    const topic=miss?'セラム':'ガンド';
    await tap(topic);
    assert.equal(await read('.fn-pencil[aria-pressed=true]'),topic);
    assert.match(await page.locator('#app').textContent(),/未払/);
    await tap('港へ歩く');
    await checkPort();
    await tap('隣の腰掛け');
    await resume();
    assert.match(await read('.fn-quay'),/こんな賭場/);
    assert.match(await read('.fn-quay'),miss?/ガンドを一面/:/ミミちゃんと同じ、ロッソ/);
    await tap('ふたりでスープ');
    assert.match(await read('.fn-quay'),new RegExp(topic));
    assert.match(await read('.fn-quay'),/しばらくこの町でのんびりするよ/);
    await checkPort();
    await page.locator('.fn-port img').evaluate(img=>img.decode());
    await tap('ふたりで窓口','戸を開ける','観戦船の二席','予想会の中継','屋台の取り置き','本日');
    assert.match(await read('#app'),new RegExp(pick+'の話をしかけた'));
    assert.match(await read('#app'),/こっち、ひとり入れるよ/);
    await page.locator('#app .sf-primary').click();
    assert(await page.evaluate(name=>endingSendoff().some(row=>row[0]==='mimi'&&row[1].includes(name+'のところ')),topic));
    if(flag('FULL_ROLL'))console.log('送り出し',await require('./watch_ending.cjs')(page));
    else{
      await page.locator('.navpop-cancel').click();
      await page.locator('.edr-skip').click();
    }
    await page.locator('.edr-done').click();
    await page.waitForFunction(()=>getStoryFlag('gameCleared'));
    // chapter5 opens the article after a clear, while mid-story reloads return home.
    await page.reload({waitUntil:'domcontentloaded'});
    assert.equal(await page.evaluate(()=>!!getStoryFlag('gameCleared')),true);
    await page.evaluate(()=>renderShinganRace());
    await page.waitForSelector('.sf-page');
    assert.match(await read('.sf-page'),/四季/);
    assert.deepEqual(errors,[]);
    console.log('PASS',pick,tip,pays);
  } catch(error){
    const tail=browser.contexts()[0]?.pages()[0];
    if(tail)console.warn('画面末尾',await tail.locator('body').innerText({timeout:4000}).then(t=>t.slice(-410)).catch(()=>''));
    throw error;
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
