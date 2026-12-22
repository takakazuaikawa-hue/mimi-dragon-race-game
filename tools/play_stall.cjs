// node tools/play_stall.cjs http://127.0.0.1:8797
// ローカルの空データのみ。図鑑から味見に行き、もう一皿には足りなくなる場合。
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const here=new URL("/index.html",process.argv[2]||"http://127.0.0.1:8797");
assert(here.protocol==="http:"&&["127.0.0.1","localhost"].includes(here.hostname));
(async()=>{
  const browser=await chromium.launch({args:["--mute-audio","--enable-unsafe-swiftshader"]});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    const at=s=>p.locator(s).first(),tap=s=>at(s).tap(),visible=s=>at(s).waitFor({state:"visible"});
    const errors=[];
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,180));});
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(18000);
    const fit=async(selector="body")=>{
      const overflow=await p.evaluate(selector=>[...document.querySelectorAll(selector)].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+2).map(n=>n.className),selector);
      assert.deepEqual(overflow,[]);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    };
    const filled=()=>p.evaluate(()=>[state.player.completedRaces,state.player.coins,state.player.hunger]);
    await p.goto(here.href,{waitUntil:"domcontentloaded",timeout:90000});
    await p.getByText("タップして旅をはじめる",{exact:true}).first().tap();
    await tap(".ff-exit");await p.waitForFunction(()=>Dialogue.isOpen());await p.keyboard.press("Escape");await p.waitForFunction(()=>!Dialogue.isOpen());await p.evaluate(()=>renderHome());
    await p.evaluate(()=>{
      const p=state.player;
      Object.assign(p,{completedRaces:8,coins:773,assetsPeak:73173,wins:2,rank:2,hunger:0});
      Object.assign(p.flags,{_chapter_intro_1:true,_chapter_intro_2:true,_chapter_intro_3:true,_chapter_intro_4:true,phoneBought:true,poroFound:true,dragonStableUnlocked:true,dragonScoutUnlocked:true});
      p.kurashi={...p.kurashi,spotsSeen:{admin:true,kachimeshi:true,ennichi:true}};
      p.collection||={};
      p.collection.yomi={scouted:true,seen:true,affection:15,dragonId:'yomi',records:{}};
      renderStable();showDragonDetail('yomi');
      if(!StallKitchen.available()||mealPrice(MEALS.find(m=>m.id==='t_dote'))!==600)throw Error("chapter fixture "+JSON.stringify([StallKitchen.available(),mealPrice(MEALS.find(m=>m.id==="t_dote")),p.coins,p.wins,typeof konronMapUnlocked]));
    });
    const cd=await p.context().newCDPSession(p);
    const swipe=async(a,b)=>{
      const mid=async s=>{const t=await at(s).boundingBox();return [t.x+t.width/2,t.y+t.height/2]};
      const [x,y]=await mid(a), [u,v]=await mid(b);
      for(let i=0;i<=10;i++){
        await cd.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:x+(u-x)*i/10,y:y+(v-y)*i/10,id:0}]});
      }
      await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    };
    const data=()=>p.evaluate(()=>{const h=state.player.collection.yomi;return [state.player.coins,h.affection,!!h.care?.f,!!h.favFound,state.player.stallPhoto?.recipe||""]});
    await tap('.dd-care:has-text("ごはん")');
    await tap('.dp-plate[data-meal="t_dote"]');
    await tap('.dp-order');
    const show=p.getByText('この一皿を見る',{exact:false}).first();
    await show.waitFor({state:"visible"});await show.tap();
    await visible('.meal-note:has-text("1,200")');
    await p.getByText("ミミが味見する").first().tap();
    await tap('.meal-next-discovery');
    await visible('.dp-cook');
    assert.deepEqual(await data(),[173,15,false,false,""]);
    assert.match(await at('.dp-tasting').innerText(),/427/);
    const before=await filled();
    const hole=i=>'.yp-hole[data-index="'+i+'"]';
    const when=(i,v)=>hole(i)+'[data-op="'+v+'"]';
    const first=()=>tap(when(4,'flip'));
    for(const [width,height] of [[320,568],[360,780],[390,844],[470,800],[1280,720]]){
      await p.setViewportSize({width,height});
      await tap('.dp-cook');
      await visible('.yp-order');await fit('.yp-shop,.yp-order,.yp-grid,.yp-prize,.yp-top,.yp-hint');
      const [h,max]=await p.locator(".yp-shop").evaluate(d=>[d.scrollHeight,d.clientHeight]);
      assert(h<max+2,width+" high "+[h,max]);
      await tap('.yp-help');await p.keyboard.press('Escape');
      await first();
      await swipe(hole(4),hole(2));
      await visible(when(4,'empty'));
      await tap('.yp-help');
      const phase=await at(hole(2)).getAttribute('data-op');
      assert(["set","soft"].includes(phase),phase);
      if(width===320)await p.waitForTimeout(3500);
      assert.equal(await at(hole(2)).getAttribute('data-op'),phase);
      await tap('.yp-resume');await tap('.yp-quit');
      assert.deepEqual(await data(),[173,15,false,false,""]);
    }
    // 初心者用の弱火。泡を待って一度になぞり、火力の違うところで別々の焼き色を取る。
    const bake=async()=>{
      await first();
      await swipe(hole(6),hole(8));
      await tap(when(4,'soft'));
      await visible(when(6,'flip'));await visible(when(8,'flip'));
      await swipe(hole(6),hole(8));
      await tap(when(7,'soft'));await tap(when(6,'crisp'));await tap(when(8,'crisp'));
      await visible('.yp-finish');
      const piece=i=>'.yp-piece[data-index="'+i+'"]';
      await swipe(piece(0),piece(1));
      await tap('.yp-choose:has-text("鰹節マヨ")');
      await visible('.yp-choose[aria-pressed="true"]:has-text("鰹節マヨ")');
      await swipe(piece(2),piece(3));
      assert.equal(await at('.yp-voice').innerText(),'ふたりで半分こ');
      await fit('.yp-finish,.yp-work,.yp-flavors,.yp-shop');
    };
    await p.setViewportSize({width:320,height:568});
    await tap('.dp-cook');await bake();
    await p.evaluate(()=>{window._realSave=saveGame;saveGame=()=>false;});
    await tap('.yp-deliver');
    await visible('.yp-retry');
    assert.deepEqual(await data(),[173,15,false,false,""]);
    await p.evaluate(()=>{saveGame=window._realSave;});
    await tap('.yp-retry');
    await visible('.yp-sent');
    assert.deepEqual(await data(),[173,27,true,true,"1122"]);
    assert.deepEqual(await filled(),before);
    await tap('.yp-deliver');
    await visible('.dragon-care .dd-react');
    assert(await at('.dd-care:has-text("食事済み")').isDisabled());
    const hand=at('.dd-pettable');
    const rect=await hand.boundingBox();
    await p.mouse.move(rect.x+8,rect.y+28);await p.mouse.down();
    await p.mouse.move(rect.x+rect.width-9,rect.y+29,{steps:6});await p.mouse.up();
    await visible('.dd-rank-gain');
    assert.deepEqual(await data(),[173,30,true,true,"1122"]);
    assert.equal(await p.evaluate(()=>document.querySelector('.dd-picture').getBoundingClientRect().top>=document.querySelector('.dragon-care').getBoundingClientRect().top),true);
    await tap('.dragon-care .secondary');
    await p.evaluate(()=>renderMeals('track'));
    await tap('.yp-share');await visible('.ig-compose .yp-boat');
    await tap('.ig-compose .navpop-go');await visible('.ig-detail .yp-boat');
    await fit('.ig-detail,.ig-detail .navpop-btns');
    assert.equal(await at('.ig-detail [data-yatai]').getAttribute('data-yatai'),'1122');
    const result=await p.evaluate(()=>{
      const q=state.player.sns.myPosts.at(-1);
      if(addMyPost("偽の仕上げ",q.img,{...q.subject,shot:{...q.subject.shot,recipe:"2222"}}))throw Error("古い仕上げ");
      return [q.subject.kind,q.subject.shot.recipe,q.replies[0].by];
    });
    assert.deepEqual(result,['stall','1122','たこ焼き屋のお姉さん']);
    await tap('.ig-detail .yp-return');
    await visible('.km-local-key:has-text("店番")');
    await tap('.km-local-key:has-text("店番")');await visible('.yp-grid');
    assert.deepEqual(await data(),[173,30,true,true,"1122"]);
    await tap('.yp-quit');
    assert.deepEqual(errors,[]);
    console.log("PASS 縁日",result,"味見600→不足427→店番と差し入れ、保存失敗・再試行・写真から再訪");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
