// 配信で自分から聞いたことと、読者から届いた取材の続きをローカルの隔離ページで試す。
// node tools/play_live_questions.cjs http://127.0.0.1:8797
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const u=new URL("/index.html",process.argv[2]||"http://127.0.0.1:8797");
assert(u.protocol==="http:"&&["127.0.0.1","localhost"].includes(u.hostname));
(async()=>{
  const browser=await chromium.launch({args:["--mute-audio"]});
  const errors=[];
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    p.setDefaultTimeout(14000);
    const at=s=>p.locator(s).first(), tap=s=>at(s).tap(), label=s=>at(s).innerText();
    const enter=()=>p.getByText("タップして旅をはじめる",{exact:true}).first().tap();
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",e=>{if(e.type()==="error")errors.push(e.text().slice(0,120));});
    await p.goto(u.href,{waitUntil:"domcontentloaded",timeout:90000});
    await enter();await tap(".ff-exit");await p.waitForFunction(()=>Dialogue.isOpen());await p.keyboard.press("Escape");await p.waitForFunction(()=>!Dialogue.isOpen());await p.evaluate(()=>renderHome());

    const size=async()=>{
      const bad=await p.evaluate(()=>{
        const outside=[...document.querySelectorAll(".hl-listen,.hl-qr,.hl-qr-b,.hl-response-go,.hl-cminput")].filter(b=>{
          const r=b.getBoundingClientRect();
          return r.width>0&&(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||b.scrollWidth>b.clientWidth+2);
        }).map(b=>b.className);
        if(document.querySelector(".hl-qr:not(.hidden)")&&getComputedStyle(document.querySelector(".jl-open")).visibility==="visible")outside.push("行き先");
        return outside;
      });
      assert.deepEqual(bad,[]);
    };
    const money=()=>p.evaluate(()=>[state.player.coins,state.player.completedRaces,hungerGet(),state.player.dailyM?.cmt||0]);
    for(const [width,height] of [[320,568],[390,844],[1280,720]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>{
        const me=state.player;
        Object.assign(me,{coins:596,wins:2,rank:2,completedRaces:8,assetsPeak:12000000});
        Object.assign(me.flags,{_chapter_intro_1:true,_chapter_intro_2:true,_chapter_intro_3:true,_chapter_intro_4:true,_livingCelebratedLv:1,phoneBought:true});
        me.lastRaceStudy={count:8,runners:[{id:"tsumuji",role:"picked",early:8,mid:8,final:5}]};
        me.collection={...me.collection,tsumuji:{seen:1}};
        me.islandDiscovery=IslandDiscovery.normalize({version:1,evidence:["card_pier"]});
        me.discoveryCompanion="solo";
        delete state.ui.backTo;delete state.ui._lastClue;
        renderHome();
        me.dailyM={...me.dailyM,cmt:0};
      });
      await at(".hl-listen").waitFor();
      const before=await money();
      await size();
      await tap(".hl-listen");await size();
      assert.match(await label(".hl-response p"),/喫茶店/);
      assert.deepEqual(await money(),before);
      await tap(".hl-ask-more");await size();await tap(".hl-question:nth-child(2)");
      assert.match(await label(".hl-response"),/マクラ/);
      assert.deepEqual(await money(),[...before.slice(0,3),1]);
      await p.keyboard.press("Escape");
      assert.equal(await at(".hl-qr").isVisible(),false);
      await tap(".hl-cminput");await tap(".hl-question:first-child");
      if(width===320)await p.waitForTimeout(7420);
      await size();
      assert.match(await label(".hl-response p"),/ツムジ.*8番手から5着/);
      await tap(".hl-response-go");await at(".jl-clear").waitFor();
      assert.equal(await p.evaluate(()=>JourneyLinks.query()?.id),"tsumuji");
      assert.deepEqual(await money(),[...before.slice(0,3),1]);
      await p.evaluate(()=>{renderHome();});
      await tap(".hl-cminput");await tap(".hl-cheer");
      assert.match(await label(".hl-speech"),/聞こえてます/);
      await tap(".hl-listen");await tap(".hl-response-go");
      await tap(".kmr-tap");
      await at("[data-observe=card_kissaten].jl-arrived").waitFor();
      assert.equal(await p.evaluate(()=>_kmSpot),"kissaten");
      assert.equal(await p.evaluate(()=>state.ui.backTo?.kind),"discovery");
      assert.deepEqual(await money(),[...before.slice(0,3),1]);
      console.log(width,"ツムジ、次の取材、喫茶店の絵、応援まで確認");
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
