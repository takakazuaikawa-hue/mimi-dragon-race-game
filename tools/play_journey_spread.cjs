// node tools/play_journey_spread.cjs http://127.0.0.1:8797
// ローカル専用。第４話の直後を用意する。初戦は通常の八頭・走破記録を使い、他の画像に置き換わらないことを追う。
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
    const seed=await p.evaluate(()=>{
      const owner=state.player;
      Object.assign(owner,{completedRaces:1,coins:713,wins:1,rank:2,hunger:66,firstFlight:{id:"rosso"}});
      const race=RACES.find(r=>["rosso","rubel","poro"].every(id=>getRaceDragonIds(r).includes(id)) && r.rank<=2);
      const raceResult=runRace(race),oddsResult={oddsData:[]};
      const timeline=buildRaceTimeline(race,raceResult,oddsResult,null);
      const bet={type:"win",selections:["rosso"],wager:30};
      const betResult={hit:raceResult.entries[0].dragon.id==="rosso"};
      const c={settled:true,race,raceResult,timeline,bet,betResult,oddsResult,betReasonUsed:"data"};
      FirstFlight.record(owner,c);
      FirstFlight.remember(owner,"poro");
      owner.completedRaces=5;
      owner.collection||={};
      for (const row of raceResult.entries)owner.collection[row.dragon.id]={...owner.collection[row.dragon.id],seen:true,unlocked:true};
      Object.assign(owner.flags,{_chapter_intro_1:true,_chapter_intro_2:true,_chapter_intro_3:true,_chapter_intro_4:true,_livingCelebratedLv:1,_chapter_read_race_4:5,makuraCalled:"rubel",phoneBought:true});
      owner.kurashi={...owner.kurashi,spotsSeen:{admin:true,market:true},photoStars:{market:3},photoAngles:{market:"wide"},
        pencilMap:[{id:"market",angle:"tight",stars:2,x:33,y:62,race:4,at:"admin",inChapter:true}]};
      // 容量エラーや同じ瞬間の別の角度を、実際のブラウザで識別できる小さい検査画像で試す。
      const photo=color=>{
        const canvas=document.createElement("canvas");canvas.width=172;canvas.height=254;
        const g=canvas.getContext("2d");g.fillStyle=color;g.fillRect(0,0,172,254);g.fillStyle="white";g.fillRect(45,45,52,82);
        return {version:1,raceId:race.id,id:"rubel",tick:525,place:3,src:canvas.toDataURL("image/webp")};
      };
      window.spreadTest={one:photo("#8d0012"),two:photo("#038482"),c};
      if(!MakuraCamera.keep(owner,spreadTest.one))throw Error("first shot");
      const m={race,id:"rubel",other:"poro",index:1};
      const marked=ReadingJournal.capture(owner,{...c,watchSection:m},DRAGONS);
      owner.readingNotes=[marked];
      ShinganCinema.keepFilms(owner,marked,c);saveGame();
      renderChapterFourJourney(true);
      return [owner.firstFlight.told,!!MakuraCamera.reel(owner),!!SumikaMap.first(owner),!!ShinganCinema.filmFor(owner,marked)];
    });
    assert.deepEqual(seed,["poro",true,true,true]);
    const initial=await filled();
    const sizes=async(action)=>{
      for(const [width,height] of [[320,568],[360,780],[1280,800],[390,844]]){
        await p.setViewportSize({width,height});
        await p.waitForTimeout(280);
        await action(width);
      }
    };
    const header=async()=>{
      assert.equal(await p.locator("#vol-fab").count(),1);
      assert(await p.evaluate(()=>{
        const b=document.getElementById("vol-fab"),r=b.getBoundingClientRect();
        return r.width>=36 && r.height>=36 && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }));
      await fit("#header h1,#header .header-info,.jj-circle,.jj-runner,.jj-place,.bd-head-top,.bd-title");
    };
    await visible(".jj-circle");
    await sizes(header);
    await tap(".jj-circle");
    await visible(".ig-cp-prev.sm-marked .sm-ink");
    assert.match(await at(".ig-cp-rolllabel").innerText(),/スミカ/);
    assert.equal(await at(".ig-cp-prev").getAttribute("data-angle"),"tight");
    await sizes(async()=>{
      await fit(".ig-compose,.ig-cp-rolllabel");
      assert(await p.evaluate(()=>{let b=document.querySelector(".ig-cp-prev").getBoundingClientRect();return Math.abs(b.width/b.height-16/9)<.02;}));
    });
    await tap(".ig-cp-thumb");
    assert.equal(await p.locator(".ig-cp-prev .sm-ink").count(),0);
    await tap(".ig-cp-thumb[data-pencil]");
    await tap(".ig-compose .navpop-go");await visible(".ig-detail .sm-marked .sm-ink");
    assert.deepEqual(await p.evaluate(()=>{let s=myPosts()[0].source;return [s.photoStars,s.angle,s.x,s.y]}),[2,"tight",33,62]);
    await tap(".ig-detail .navpop-go");
    await visible(".jj-letter .sm-ink");
    assert(await p.evaluate(()=>makuraPostReviewed()));
    await tap(".jj-extra summary");await tap(".jj-post button:has-text('写真と言葉')");
    await visible(".ig-cp-prev[data-album=race]");
    await tap(".ig-compose .navpop-go");await visible(".ig-detail img[data-album=race]");
    await tap(".ig-detail button:has-text('マクラと一緒')");
    await visible(".jj-letter img[data-album=race]");
    const archive=await p.evaluate(()=>{
      const user=state.player;
      const id=user.makuraPostMemory.subject.id;
      const oldSave=saveGame;let failed;
      try{saveGame=()=>false;failed=MakuraCamera.keep(user,spreadTest.two);}finally{saveGame=oldSave;}
      const unaltered=!failed && !user.makuraAlbum && user.makuraFrame.src===spreadTest.one.src;
      const kept=MakuraCamera.keep(user,spreadTest.two);
      const newer=MakuraCamera.photo(user);
      const old=MakuraCamera.photo(user,id);
      return [unaltered,kept,newer.ref.id!==id,newer.src===spreadTest.two.src,old?.src===spreadTest.one.src,
        makuraPostReviewed(),MakuraSignal.chosen(user).id,user.firstFlight.told,!!MakuraCamera.subject(user,user.makuraPostMemory.subject,user.makuraPostMemory.img)];
    });
    assert.deepEqual(archive,[true,true,true,true,true,true,"rubel","poro",true]);
    await tap(".jj-runner");await visible(".jl-clear");
    assert.match(await at(".jl-find").innerText(),/ルベル/);
    await tap(".rs-card:not(.locked)");
    await visible(".jl-runner-card");
    assert.equal(await at(".jl-wanted").getAttribute("data-id"),"rubel");
    assert.deepEqual(await p.evaluate(()=>state.current.betSel.filter(Boolean)),[]);
    await sizes(header);
    await tap("[data-type=wide]");await tap(".bet-pick-card[data-id=rubel] .bp-pick");
    await tap(".bet-pick-card:not([data-id=rubel]) .bp-pick");
    await tap("#bet-confirm");
    await sizes(async()=>await fit(".tix-main,.tix-sel,.tix-rows,.tix-type"));
    await tap("#bet-confirm-actions .secondary");
    assert.deepEqual(await filled(),initial);
    await p.reload({waitUntil:"domcontentloaded"});
    await p.getByText("タップして旅をはじめる",{exact:true}).first().tap();
    await p.evaluate(()=>{state.ui._openReadingJournal=true;renderKiko()});
    await visible(".rj-note .rcp-reel button[data-id=poro]");
    assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll(".rj-note .rcp-reel button")].map(b=>b.dataset.id)),["rubel","poro"]);
    assert.deepEqual(await p.evaluate(()=>{
      const u=state.player, frame=MakuraCamera.photo(u,u.makuraPostMemory.subject.id);
      return [makuraPostReviewed(),MakuraCamera.album(u).length,frame.src!==u.makuraFrame.src];
    }),[true,2,true]);
    assert.deepEqual(await filled(),initial);
    assert.deepEqual(errors,[]);
    console.log("PASS circled original, two race photos, voices, named runner, wide ticket, saved film, volume control and four viewport sizes",initial);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
