// node tools/play_race_compare.cjs http://127.0.0.1:8797
// 通常の入り口から始める。同じ紙面で比較と試走を行き来し、初陣祝いを一度保留して再読込。
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const url=new URL("index.html",process.argv[2]||"http://127.0.0.1:8797/");
assert(url.protocol==="http:"&&["127.0.0.1","localhost"].includes(url.hostname));
(async()=>{
  const browser=await chromium.launch({args:["--mute-audio"]});
  try{
    const p=await browser.newPage({viewport:{width:360,height:780},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
    const errors=[];
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,140));});
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(26000);
    const first=s=>p.locator(s).first(),tap=s=>first(s).tap();
    const visible=s=>first(s).waitFor({state:"visible"});
    const turn=async()=>{await visible(".dlg-next:visible");await tap(".dlg-box");await p.waitForTimeout(350);};
    const screen=async()=>p.evaluate(()=>[state.ui.screen,document.documentElement.scrollWidth,innerWidth]);
    const funds=async()=>p.evaluate(()=>[state.player.coins,state.player.completedRaces]);
    const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const data=()=>p.evaluate(()=>JSON.stringify([state.player.coins,state.current.oddsResult,state.current.trialForms,state.current.betSel]));
    const title=()=>p.getByText("タップして旅をはじめる",{exact:true}).first().tap();
    await p.goto(url.href,{waitUntil:"domcontentloaded",timeout:90000});await title();
    for(let i=0;i<5;i++)await tap(".ff-next");
    await tap(".ff-rosso");
    await tap(".ff-other");assert.match(await first(".ff-words p").innerText(),/速い/);
    await p.keyboard.press("ArrowRight");assert.match(await first(".ff-words p").innerText(),/曲がれ/);
    await tap(".ff-other");await tap(".ff-next");
    for(let i=0;i<14;i++)await turn();
    // 初戦はサケの案内と一着選びだけ。見比べと相談は二戦目から。
    await visible(".ff-coach");assert(!await first(".bet-tabs").isVisible());assert(!await first(".ff-adv-go").isVisible());
    await p.evaluate(()=>{state.player.completedRaces=1;renderRaceDetail(state.current.race);state.player.completedRaces=0;});
    assert.equal(await p.locator(".ff-coach").count(),0);assert(await first(".bet-tabs").isVisible());
    await visible(".bd-cs");
    const original=await data();
    for(const [width,height] of [[320,568],[360,780],[390,844],[470,760],[1280,800]]){
      await p.setViewportSize({width,height});
      await tap(".bd-cs[data-term=mid]");
      assert.deepEqual(await p.locator(".rcp-player").evaluateAll(els=>els.map(b=>b.dataset.id)),["rubel","rosso"]);
      await fit();
      const size=await first("dialog.rcp").evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight]);
      assert(size[0]<=1 && size[1]<=1,"comparison fit "+width+" "+size);
      await tap(".rcp-views [data-view=weather]");
      await tap(".rcp-views [data-view=distance]");
      await tap(".rcp-player[data-side='0']");await tap(".rcp-tray [data-id=baran]");
      await tap(".rcp-views [data-view=late]");
      await tap(".rcp-close");assert.equal(await data(),original);
      await tap(".bd-cs[data-term=early]");await tap(".rcp-keep");
      assert.equal(await p.locator(".bet-pick-card.rcp-on").count(),2);
      await tap(".bd-cs.rcp-star");await tap(".rcp-reset");
      assert.equal(await p.locator(".bet-pick-card.rcp-on").count(),0);
      assert.equal(await data(),original);
      console.log("fit, change both sides, reset",width);
    }
    await p.setViewportSize({width:360,height:780});
    await tap(".bd-chip[data-term=rank]");await tap(".navpop-go");await tap(".wchip");await tap("#slip-fold");
    await tap(".bd-cs[data-term=mid]");await tap(".rcp-keep");
    await tap(".ff-adv-go");await tap(".adv-tab[data-key=makura]");await tap(".ana-tabs [data-pane=trial]");
    await tap(".trial-table [data-runner=rosso] .rcp-link");
    assert.equal(await data(),original);
    assert.match(await first(".ff-adv-go").innerText(),/試走/);
    await tap(".ff-adv-go");await tap(".ana-tabs [data-pane=form]");
    await tap(".entry-table [data-runner=baran] .rcp-link");
    assert.match(await first(".ff-adv-go").innerText(),/一覧/);
    await tap(".bet-pick-card[data-id=baran] .bp-pick");await tap("#bet-confirm");
    await tap(".bcf-chip[data-r=tell]");await tap(".bcf-go");
    await turn();await p.getByText("結果を見る",{exact:false}).first().tap({timeout:200000});
    await visible(".rcp-reel");
    assert.deepEqual(await p.locator(".rcp-reel button").evaluateAll(e=>e.map(b=>b.dataset.id)),["rubel","rosso"]);
    const money=await funds();
    assert.equal(money[1],1);
    for(const id of ["rubel","rosso"]){
      await tap(".rcp-reel button[data-id="+id+"]");
      await first(".s5-next.lit").tap({timeout:120000});await visible(".rcp-reel");
      assert.deepEqual(await funds(),money);
    }
    await visible(".dlg-wait-pill");
    assert.match(await first(".dlg-wait-pill").innerText(),/サケ/);
    await p.reload({waitUntil:"domcontentloaded",timeout:90000});await title();
    await tap(".dlg-wait-pill");await turn();
    assert.equal(await p.locator(".ff-tell div button").count(),8);
    await tap(".ff-tell [data-id=rosso]");
    await visible(".dlg-next:visible");assert.match(await first(".dlg-text").innerText(),/ロッソ/);
    await turn();
    await turn();
    await visible(".ff-bill.ff-front");
    assert.match(await first(".ff-bill").innerText(),/3,000,000/);await turn();
    await visible(".ff-bill.ff-back");
    assert.match(await first(".ff-bill").innerText(),/2,970,000/);await turn();
    for(let i=0;i<6;i++)await turn();
    await p.waitForFunction(()=>state.ui.screen==="home"&&!Dialogue.isOpen());
    assert.deepEqual(await p.evaluate(()=>[FirstFlight.told(state.player)?.id,FirstFlight.run(state.player)?.id,
      state.player.outfitsWon.filter(id=>id==="jungle").length,state.player.outfit,!!state.player.flags.sakeGiftWaiting]),
      ["rosso","rubel",1,"jungle",false]);
    await fit();
    assert.equal(await p.locator(".login-ov:visible").count(),0);
    await tap(".hl-money");await tap(".ff-read-loan");
    await visible(".ff-ledger");
    assert.match(await first(".ff-ledger").innerText(),/2,970,000/);
    await tap(".ff-ledger-go");await fit();
    await tap(".topback-btn");await tap(".tik-tab:has-text('紀行')");
    await tap(".fd-start");
    await first(".s5-cut:enabled").waitFor({state:"visible",timeout:150000}); // 描画の準備はGPUのない端末で30秒近くかかる
    await tap(".s5-cut");await tap(".fd-accept");
    await visible(".fd-remove");await fit();
    const frame=()=>p.evaluate(()=>{
      const r=FirstDispatch.read(state.player);
      return [r?.id,r?.u,r?.info,r?.still?.length,FirstFlight.forArticle(state.player)?.id];
    });
    const current=await frame();
    assert.equal(current[0],"rosso");
    assert.equal(current[4],"rosso");
    assert(current[3]>300&&current[3]<=95000);
    await tap(".ks-next .ks-cta");
    await visible(".fd-follow");await fit();
    const after=await funds();
    await p.reload({waitUntil:"domcontentloaded",timeout:90000});await title();
    await tap(".tik-tab:has-text('紀行')");await tap(".ks-dot[data-ep=s01]");
    await visible(".fd-follow");await fit();
    assert.deepEqual(await frame(),current);
    assert.deepEqual(await funds(),after);
    assert.deepEqual(errors,[]);
    console.log("PASS",await screen(),"first race, watching two runners, resume the gift, one outfit");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
