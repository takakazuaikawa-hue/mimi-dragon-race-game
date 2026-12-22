// 手帖の順路、表紙の確定、絵の往復をローカルの隔離ページで試す。
// node tools/play_bay_postcard.cjs http://127.0.0.1:8797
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
    const stage=()=>p.evaluate(()=>[state.player.bayPostcard?.stage,state.player.coins,state.player.completedRaces]);
    const ink=()=>p.evaluate(()=>state.player.bayPostcard.ink);
    const sizes=async()=>{
      const outside=await p.evaluate(()=>[...document.querySelectorAll(".bp-dialog[open], .bp-dialog button, .bp-paper, .bp-offer button, .id-follow, .fl-theory, .pg-result-bar>button")].filter(b=>{
        const r=b.getBoundingClientRect();
        return r.width>0&&(r.x<-.5||r.right>innerWidth+.5||b.scrollWidth>b.clientWidth+2);
      }).map(b=>b.className));
      assert.deepEqual(outside,[]);
    };
    for(const [width,height] of [[320,568],[390,844],[1280,720]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>{
        const me=state.player;
        Object.assign(me,{coins:596,wins:2,rank:2,completedRaces:8,assetsPeak:12000000,
          kikoSerial:{done:{s01:1,s02:2,s03:3,c01:4},last:4}});
        delete me.bayPostcard;me.islandDiscovery=IslandDiscovery.normalize({});
        Object.assign(me.flags,{_chapter_intro_1:true,_chapter_intro_2:true,_chapter_intro_3:true,_chapter_intro_4:true,_livingCelebratedLv:1});
        me.discoveryCompanion="solo";delete state.ui.backTo;delete state.ui._lastClue;
        kmGotoSpot("mistra",{quiet:true});
      });
      assert.equal(await at(".bp-offer").count(),0);
      await tap("[data-observe=card_pier]");await tap(".id-local .id-consult summary");
      assert.doesNotMatch(await label(".id-local .id-consult"),/毎年|届く|宛名/);
      await tap(".id-party summary");await tap("[data-companion=sumika]");
      assert.match(await label(".id-consult"),/ミミ様/);
      await tap(".ks-frame-shoot");
      assert.match(await label(".pg-h"),/第5回/);await tap(".pg-thumb[data-i='1']");
      await tap(".pg-shot");await at(".pg-result").waitFor();await sizes();
      await tap('[data-act="cover"]');
      assert.equal(await p.evaluate(()=>kikoSerialCover("s04")?.key),"tight");
      assert.equal(await p.evaluate(()=>!!kikoSerialDone("s04")),false);
      await tap(".id-follow");await tap(".kmr-tap");
      await tap("[data-observe=card_kissaten]");
      await tap(".id-consult summary");
      assert.match(await label(".id-consult"),/桟橋/);
      await tap(".id-open-notes");await sizes();
      assert(await at('[data-hypothesis=shop]').evaluate(b=>b.offsetHeight<136));
      await tap("[data-hypothesis=pier]");await tap("[data-inspect-here]");await tap(".kmr-tap");
      await at(".fl-height").focus();await p.keyboard.press("Home");await tap(".fl-align");
      assert.equal(await p.evaluate(()=>!!state.player.islandDiscovery.findings.postcard),false);
      // 重ねるボタンへ移ったフォーカスをスライダーに戻す。
      await at(".fl-height").focus();await p.keyboard.press("Home");
      for(let n=0;n<21;n++)await p.keyboard.press("ArrowRight");
      await tap(".fl-align");
      await p.getByText("手帖に残った一枚を見る",{exact:false}).first().tap();
      await tap(".id-case .bp-start");
      if(await at(".kmr-tap").isVisible())await tap(".kmr-tap");
      await tap("#km-panel .bp-start");await at(".bp-dialog .bp-visible").waitFor();
      assert(await at(".bp-dry").isDisabled());
      await tap(".bp-fill");await tap(".bp-cool");
      await tap(".bp-dialog .bp-ink");
      await tap(".bp-undo");await tap(".bp-stop");
      assert.deepEqual(await stage(),["draft",596,8]);
      const base=await ink();assert(/^f+$/.test(base));
      if(width===390){
        await p.reload({waitUntil:"domcontentloaded",timeout:90000});
        await enter();assert.deepEqual(await stage(),["draft",596,8]);
        await p.evaluate(()=>kmGotoSpot("mistra",{bay:true,quiet:true}));
      }
      assert.equal(await ink(),base);
      await tap(".bp-start");await at(".bp-dialog .bp-visible").waitFor();
      await tap(".bp-cool");await tap(".bp-dialog .bp-ink");await tap(".bp-dry");
      await sizes();await tap(".bp-back");await tap(".bp-dry");await tap(".bp-pack");await tap(".kmr-tap");
      const after=await ink();assert.notEqual(after,base);
      assert.deepEqual(await stage(),["paint",596,8]);await sizes();
      await tap(".bp-start");await at(".bp-offer[data-stage=sent]").waitFor();
      assert.deepEqual(await stage(),["sent",596,8]);
      assert.match(await label(".id-observe[data-observe=card_kissaten]"),/十八枚/);
      await tap(".bp-to-issue");await tap(".kmr-tap");await tap(".km-serial");
      await at(".bp-personal .bp-visible").waitFor();await sizes();await tap(".bp-personal button");await tap(".kmr-tap");
      await tap(".jl-return:visible");await at(".bp-personal .bp-visible").waitFor();
      assert.deepEqual(await stage(),["sent",596,8]);assert.equal(await ink(),after);
      assert.equal(await p.evaluate(()=>kikoSerialCover("s04").key),"tight");
    }
    assert.deepEqual(errors,[]);
    console.log("PASS 320/390/1280 一枚目の相談、表紙、逆順の調査、色を戻す・再開、投函、連載と喫茶の往復");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
