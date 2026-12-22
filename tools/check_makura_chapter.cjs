const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class Element {
  constructor(tag, css, text) {
    this.tag = tag;
    this.tagName = tag.toUpperCase();
    this.dataset = {};
    this.textContent = text || '';
    this.children = [];
    this.style = {};
    const names = new Set((css || '').split(' ').filter(Boolean));
    this.classList = { add: n => names.add(n), remove: n => names.delete(n), contains: n => names.has(n),
      toggle: (n, on = !names.has(n)) => { on ? names.add(n) : names.delete(n); return on; } };
  }
  get firstElementChild() { return this.children[0]; }
  append(...nodes) { nodes.forEach(n => this.appendChild(typeof n === 'string' ? new Element('#text', null, n) : n)); }
  getAttribute(key) { return this[key] ?? null; }
  querySelector() { return this.appendChild(new Element('span')); }
  setAttribute(key, value) { this[key] = value; }
  appendChild(node) { this.children.push(node); node.parent = this; return node; }
  replaceChildren() { this.children = []; }
  remove() { this.parent.children = this.parent.children.filter(n => n !== this); }
  walk() { return [this, ...this.children.flatMap(n => n.walk())]; }
}
function game() {
  const ctx = vm.createContext({
    console, document: { body: new Element('body'), createElement: tag => new Element(tag), createTextNode: s => new Element('#text', null, s), querySelector: () => null, addEventListener() {} },
    setTimeout() {}, requestAnimationFrame() {},
    localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }
  });
  ctx.window = ctx;
  const run = s => vm.runInContext(s, ctx);
  for (const file of ['data_dragons','data_assets','state','event_hooks','assets_engine','meals','sns','data_dialogue','ui_icons','ui_story','ui_render','ui_sns','ui_meta']) {
    const src = fs.readFileSync(path.resolve(__dirname,'../js',file+'.js'),'utf8');
    vm.runInContext(src,ctx,{ filename:file+'.js' });
  }
  ctx.el = (tag, css, text) => new Element(tag, css, text);
  run(`state.player={coins:10000,flags:{_chapter_intro_4:true,metMakura:true},collection:{},assetsPeak:100000000};
    saveGame=()=>{}; renderHome=()=>{}; renderSns=()=>{}; showInfoPopup=()=>{};`);
  const find = (box, text) => box.walk().find(n => n.textContent.includes(text));
  return { ctx, run, find };
}
test('the double tap stays a single paid purchase throughout the VN, including its old timeout window', async () => {
  const {ctx,run} = game();
  const pending = [];
  ctx.Dialogue = { play: () => new Promise(resolve => pending.push(resolve)) };
  const done = run('buyPhoneAndGoLive()');
  run('buyPhoneAndGoLive()');
  assert.equal(pending.length,1);
  pending[0]();
  await done;
  run('buyPhoneAndGoLive()');
  assert.equal(run('state.player.coins'),7000);
  assert.equal(run('getStoryFlag("phoneBought")'),true);
});
test('interrupted or obsolete quotes cannot charge a different save or a changed wallet', async () => {
  const {ctx,run} = game();
  const pending = [];
  ctx.Dialogue = { play: () => new Promise((resolve,reject) => pending.push({resolve,reject})) };
  const discarded = run('buyPhoneAndGoLive()');
  run('state.player.flags={};state.player.coins=4000');
  const fresh = run('buyPhoneAndGoLive()');
  pending[0].resolve(); await discarded;
  assert.equal(run('state.player.coins'),4000);
  pending[1].reject(new Error('interrupted')); await fresh;
  assert.equal(run('getStoryFlag("phoneBought")'),false);
  const changed = run('buyPhoneAndGoLive()');
  run('state.player.coins=100');
  pending[2].resolve(); await changed;
  assert.equal(run('getStoryFlag("phoneBought")'),false);
  const supported = run('buyPhoneAndGoLive()');
  pending[3].resolve(); await supported;
  assert.equal(run('state.player.coins'),100);
  assert.equal(run('getStoryFlag("phoneBought")'),true);
});
test('an actual photo and its own response are read before the next chapter, and survive the forty-post cutoff', () => {
  const {ctx,run,find} = game();
  run('state.player.flags.phoneBought=true; state.player.collection.rubel={scouted:true}; snsSyncCamera(); _igCompose()');
  const form = ctx.document.body;
  const caption = form.walk().find(n => n.tag === 'textarea');
  const choices = form.walk().filter(n => n.tag === 'button' && n['aria-label']);
  assert(!choices.some(n => n['aria-label'].includes('フガク')));
  const dragon = choices.find(n => n['aria-label'].includes('ルベル'));
  dragon.onclick();
  assert.equal(caption.value,dragon['aria-label']);
  caption.value = '<自分で書いた>坂で立ち止まった子';
  choices[0].onclick(); dragon.onclick();
  assert.equal(caption.value,'<自分で書いた>坂で立ち止まった子');
  find(form,'シェアする').onclick();
  assert.equal(run('myPosts().length'),1);
  assert.equal(run('chapterAvailable("5")'),false);
  const desk = ctx.desk = new Element('main');
  run('appendMakuraPostDesk(desk)');
  const select = desk.walk().find(n => n.tag === 'select');
  select.value = select.children[0].value;
  find(desk,'この投稿に届いた反応を').onclick();
  assert(find(desk,'<自分で書いた>坂で立ち止まった子'));
  assert(find(desk,'この投稿への反応 '+run('myPostReacts(myPosts()[0])')+'件'));
  assert(find(desk,'ルベルの名前'));
  assert(run('chapterAvailable("5")'));
  run('for(let i=0;i<41;i++)addMyPost("別の写真",SNS_CAMERA[1].img)');
  assert(!run('myPosts().some(p=>p.id===state.player.makuraPostMemory.id)'));
  assert(run('chapterAvailable("5")'));
  run('state.player.flags.phoneBought=false');
  assert.equal(run('chapterAvailable("5")'),false);
  run('state.player.flags._chapter_intro_5=true');
  assert(run('chapterAvailable("5")'));
});
test('existing genuine captions work, unknown identifiers, dates, empty text and unrelated feed posts do not', () => {
  const {run} = game();
  run('snsSyncCamera(); const post=addMyPost("以前の島便り",SNS_CAMERA[1].img);');
  assert(run('validMakuraPost(post)'));
  assert(run('validMakuraPost({id:post.id,text:post.text,day:post.day}) && makuraPostSubject({id:post.id,text:post.text,day:post.day}).kind==="text"'));
  for (const patch of ['{id:"other"}','{img:"unknown.png"}','{text:"　 "}','{day:post.day+9,id:"my_"+(post.day+9)+"_1"}','{source:{version:1,spotId:"unknown",kind:"photo"}}']) {
    assert.equal(run('validMakuraPost({...post,...'+patch+'})'),false,patch);
  }
  const fifth = run('DLG.chapterIntro({id:"5"})');
  const race = fifth.findIndex(l=>l.interlude==='rosso');
  assert(race>=0);
  // 背景指定がないと直前の一枚絵が残り、採用した会話絵が隠れる。
  const share=fifth.find(l=>l.e==='share');
  assert(share?.react.some(r=>r.s==='mimi' && r.e==='curious'));
  assert.equal(fifth[race-1].tableau,'crowd');
  assert.equal(fifth[race].e,'whisper');
  assert.equal(fifth[race].bg,'images/story/late/crowd.webp');
  const seats=fifth.findIndex(l=>l.tableau==='empty');
  assert(seats>=0);
  assert.equal(fifth[seats+1].e,'empty');
  assert.equal(fifth[seats+2].tableau,'book');
  assert.equal(fifth[seats+2].e,'listening');
  assert.equal(fifth[seats+3].e,'memory');
  for (const i of [seats+1,seats+3]) assert.equal(fifth[i].bg,'images/story/late/empty.webp');
  const reply=fifth[race+1];
  assert.equal(reply.s,'mimi');
  assert.equal(reply.e,'panic');
  assert.equal(reply.bg,'images/story/late/crowd.webp');
  assert.equal(reply.tableau,undefined);
  assert(reply.react.some(r=>r.s==='celestia' && r.e==='smile'));
  assert(!fifth.some(l=>l.tableau==='turn'));
  assert.equal(fifth[race+2].tableau,'celestia_seat');
  for(const use of ['main','thumbnail','fallback']) {
    const path=run('storyArtPath("5","'+use+'")');
    assert.equal(path,'images/story/late/'+(use==='fallback'?'rosso_lap':'celestia_terrace')+'.webp');
  }
  const order = [race+1, fifth.findIndex(l=>l.interlude==='eye'),
    fifth.findIndex(l=>l.interlude==='letters'), fifth.findIndex(l=>l.interlude==='wager'),
    fifth.findIndex(l=>l.t.includes('六戦')&&l.tableau==='sixth_race'),
    fifth.findIndex(l=>l.tableau==='busy_night'),fifth.findIndex(l=>l.tableau==='queue_flag'),
    fifth.findIndex(l=>l.interlude==='forecast'),
    fifth.findIndex(l=>l.t.includes('この組なら、ライオウ')), fifth.findIndex(l=>l.tableau==='empty'), fifth.findIndex(l=>l.action==='屋台の戸を叩く'),
    fifth.findIndex(l=>l.interlude==='stairs')];
  assert(order.every((i,k)=>i>=0 && (!k||order[k-1]<i)));
  for(const id of ['3','4','5']) {
    const script = run('DLG.chapterIntro({id:"'+id+'"})');
    const lines = script.map(l=>l.t).join('');
    assert(lines.includes(({3:'雨戸',4:'フガク',5:'ロッソ'})[id]));
  }
});

test('an eaten dish with no map spot can be published and reviewed; other saves, invented locations and free captions earn no proof', () => {
  const {run} = game();
  run("state.player.meals={eaten:{t_yakitori:true}}; state.player.flags.phoneBought=true;");
  run("var dish = MEALS.find(m=>m.id==='t_yakitori'), picture = addMyPost('別の味も試したい',dish.photo,{kind:'meal',id:dish.id});");
  assert.equal(run('picture.source'),undefined);
  assert.equal(run('picture.subject.id'),'t_yakitori');
  assert.equal(run('makuraPostSubject(picture).kind'),'gourmet');
  assert.equal(run('makuraPostSubject({...picture,subject:{kind:"meal",id:"t_ramen"}})'),null);
  assert.equal(run('picture.text'),'別の味も試したい');
  run("state.player.makuraPostMemory={id:picture.id,day:picture.day,img:picture.img,text:picture.text,reacts:2}");
  assert(run('makuraPostReviewed()'));
  assert(!run('makuraPostReviewed({...state.player, meals:{solved:{t_yakitori:true},eaten:{}}})'));
  run('delete state.player.meals.eaten.t_yakitori');
  assert(!run('validMakuraPost(picture)'));
  assert(!run('makuraPostReviewed()'));
});
test('loading a complete old save replaces the prior island, preserves debt and unlocks, and settles only its pending ticket', () => {
  const store = new Map();
  const c = vm.createContext({console, localStorage: {getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
  const run = s => vm.runInContext(s,c);
  for(const file of ['state','assets_engine','event_hooks']) run(fs.readFileSync(path.resolve(__dirname,'../js',file+'.js'),'utf8'));
  run(`const previous=state.player;
    Object.assign(previous,{coins:10000,pendingPayout:9999,shingan:{festival:{version:2}},islandLife:{},islandDiscovery:{},
      makuraPostMemory:{text:"前の人"},sns:{myPosts:[{}]}, flags:{phoneBought:true}});
    state.current={bet:{}}; state.assets.lifeItems.push("旧住居"); state.lifeTree.unlocked.test=true; state.ui.infoLevel="expert";
    localStorage.setItem(SAVE_KEY,JSON.stringify({player:{coins:4200,totalAssets:9000000,pendingPayout:50,
      village:{name:"泣き虫ドラゴン村"},outfitsBought:["jungle"],wins:1,flags:{_chapter_intro_2:true,gameCleared:true}}}));`);
  assert(run('loadGame()'));
  assert.equal(run('previous===state.player'),false);
  for(const key of ['shingan','islandLife','islandDiscovery','makuraPostMemory','sns']) assert.equal(run('state.player.'+key),undefined,key);
  assert.equal(run('state.player.coins'),4250);
  assert.equal(run('state.player.maxCoinsReached'),4250);
  assert.equal(run('state.player.assetsPeak'),9000000);
  assert.equal(run('state.player.village.name'),'竜の村');
  assert(run('state.player.outfitsBought.includes("jungle") && state.player.outfitsBought.includes("buniqro")'));
  assert(run('mimiDebtLeft()===0 && getStoryFlag("gameCleared") && !getStoryFlag("phoneBought")'));
  assert(run('state.current===null && state.assets.lifeItems.length===0 && !state.lifeTree.unlocked.test && state.ui.infoLevel==="standard"'));
  run('saveGame();loadGame()');
  assert.equal(run('state.player.coins'),4250);
  assert.equal(run('state.player.pendingPayout'),0);
});
test('a migrated three-selection success retains its original paper, while a V2 result describes its actual desk', () => {
  const {run}=game();
  run('state.player.shingan={cleared:true,festival:{version:2,legacy:{legacyCleared:false}}};let receipt=null;ShinganOfficial={getOutcome:()=>receipt};');
  assert.equal(run('storyEndingNarrative().kind'),'neutral');
  run('receipt={success:true,provenance:"official-v1"}');
  assert(run('storyEndingNarrative().body.includes("三つの予想")'));
  run('receipt={success:true,provenance:"festival-v2"}');
  assert(run('storyEndingNarrative().body.includes("この窓口") && !storyEndingNarrative().body.includes("三つの予想")'));
  run('receipt={success:false};state.player.shingan.festival.legacy.legacyCleared=true');
  assert.equal(run('storyEndingNarrative().kind'),'legacyTie');
});

test('feed and stories never publish on behalf of the new phone owner, even after milestones; a chosen post appears once', () => {
  const {ctx,run}=game();
  ctx.feed = new Element('main');
  run(`state.player.flags.phoneBought=true; state.player.completedRaces=12;
    const captured=[]; _igPost=po=>{captured.push(po);return el('div');};
    _igFeed(feed); const mine=()=>captured.filter(p=>p.handle==="@mimi_yosou");`);
  assert.equal(run('mine().length'),0);
  assert(!ctx.feed.walk().some(n => (n.innerHTML || '').includes('>mimi<')));
  assert(run('SNS_DAILY.concat(SNS_POSTS).every(p=>!["@mimi_yosou","@poro_naki"].includes(p.handle))'));
  run('state.player.flags.poroFound=true; snsData().readLetters.l_poro=true; snsData().reacts.p_thanks="like"; snsSyncCamera(); const post=addMyPost("この旗の子を応援したい",SNS_CAMERA[0].img); captured.length=0; feed.replaceChildren(); _igFeed(feed);');
  assert.equal(run('mine().length'),1);
  assert(run('mine()[0].id===post.id && mine()[0].text===post.text'));
  assert(!ctx.feed.walk().some(n => /代筆・ミミ|>mimi</.test(n.innerHTML || '')));
  assert(run('postReact("p_thanks")==="like" && letterRead("l_poro")'));
  assert(!run('fanLetters().some(l=>l.id==="l_poro")'));
  run('state.player.flags._dly_day_l_poro--');
  assert(run('fanLetters().some(l=>l.id==="l_poro" && l.from==="鑑定所" && l.body.includes("ムラサキマルチビ竜") && !l.body.includes("グルメレース"))'));
  assert(!run('fanLetters().find(l=>l.id==="l_first").body.includes("毎回")'));
});
test('rival distinguishes an actual published race article from having raced, a shopping column and an impossible record', () => {
  const {run}=game();
  run('state.player.completedRaces=3; const rival=()=>_snsText(SNS_DAILY.find(p=>p.id==="d_rival").text); const art={id:"ka2",cut:"lose",race:2,headline:"坂で追いつけなかった",paras:["次は下りも見よう。"]};');
  for(const list of ['[]','[{...art,cut:"outfit"}]','[{...art,race:4}]','[{...art,paras:[]}]','[{...art,id:"unknown"}]']){
    run('state.player.kikoArts='+list);
    assert(run('!rival().includes("紀行")'));
  }
  run('state.player.kikoArts=[art]');
  assert(run('rival().includes("敗戦記")'));
  run('state.player.kikoArts=[{...art,cut:"bigwin"}]');
  assert(run('rival().includes("当てた一戦")'));
});

test('fifth-episode art follows the saved costume and never grants an outfit', () => {
  const {run} = game();
  for (const [current, bought, won, shown] of [
    ['sukanpin', ['buniqro'], [], 'drajela'],
    ['sukanpin', ['jungle'], [], 'jungle'],
    ['jungle', ['jungle','drajela'], [], 'jungle'],
    ['drajela', ['jungle','drajela'], [], 'drajela'],
    ['jungle', ['jungle','dragonrobe'], [], 'dragonrobe'],
    ['drajela', ['drajela'], ['dragonrobe'], 'dragonrobe']
  ]) {
    run('Object.assign(state.player,'+JSON.stringify({outfit:current,outfitsBought:bought,outfitsWon:won})+')');
    const original=run('JSON.stringify(state.player)');
    assert.equal(run('fifthStoryOutfit()'),shown);
    for(const mood of ['default','smile','happy','panic','listening','kirin','angry','cry','shy']){
      const file=run('fifthStorySprite("'+mood+'")');
      assert(file.includes(shown) && fs.existsSync(path.resolve(__dirname,'..',file)),file);
    }
    assert.equal(run('JSON.stringify(state.player)'),original);
  }
});
test('a prophecy previously used for a ticket changes the reaction, without reusing later history on replay',()=>{
  const {run}=game();
  run('state.player.flags.celestiaStrangerSeen=true;state.player.kikoArts=[{oracleDragonId:"gando"}]');
  const reaction='DLG.chapterIntro({id:"5"}).find((l,i,a)=>a[i-1]?.interlude==="rosso").t';
  assert.match(run(reaction),/教えてもらった/);
  run('state.player.flags._chapter_intro_5=true');
  assert.doesNotMatch(run(reaction),/教えてもらった/);
});
test('the cliff encounter respects the earlier cameo and Makura post; the first broadcast needs a cue',()=>{
  const {run} = game();
  run('state.player.flags.phoneBought=true;state.player.makuraPostMemory={day:0,id:"my_0_1",text:"練習",img:"images/dragons/rubel.png",reacts:4}');
  for(const seen of [false,true]){
    run('state.player.flags.celestiaStrangerSeen='+seen);
    const lines=run('DLG.chapterIntro({id:"5"})');
    assert.match(lines[0].t,/ルベル/);
    assert.equal(lines.find(l=>l.s==='celestia').name,seen?'あのお姉さん':'旅の人');
    assert.equal(lines[lines.findIndex(l=>l.interlude==='rosso')+1].t.includes('あのとき'),seen);
    const cue=lines.findIndex(l=>l.action==='マクラに中継の合図を出す');
    assert(cue>0 && cue<lines.findIndex(l=>l.t.includes('六戦')));
    for(const line of lines.filter(l=>l.tableau)){
      assert(fs.existsSync(path.resolve(__dirname,'../images/story/late/'+line.tableau+'.webp')));
    }
  }
});

test('the stand responds to the private pick, the official winner stays Raiou even on reread', async()=>{
  const {run,ctx}=game();
  const script=run('DLG.chapterIntro({id:"5"})');
  const i=script.findIndex(l=>l.interlude==='cheer');
  assert(i>script.findIndex(l=>l.interlude==='forecast') && i>0);
  assert.match(script[i+1].t,/ミミの声/);
  for(const [id,call] of [[null,'フガク'],['souten','ソウテン'],['fugaku','フガク'],['raiou','ライオウ']]){
    ctx.ShinganFinale={forecast:async()=>id};ctx._sgName=()=>call;
    const opts=run('storyEncounterOptions({id:"5"},true)');
    await opts.interlude('forecast');
    const cheers=await opts.interlude('cheer');
    assert(cheers[0].t.includes(call));
    assert.equal(cheers[0].tableau,'dusk_hill');
    assert.equal(cheers[1].place,'一着　ライオウ');
    assert.equal(cheers[1].action,'隣を振り向く');
    assert.equal(cheers[1].t.includes('当てました'),id==='raiou');
    assert.equal(run('state.player.flags.shrineForecast'),undefined);
  }
});

test('the challenge holds on the open journal through the reply, then returns to the coin', async()=>{
  const {run,ctx}=game();
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../js/shingan_finale.js'),'utf8'),ctx);
  for (const replay of [false,true]) {
    const opts=run('storyEncounterOptions({id:"5"},'+replay+')');
    const lines=await opts.interlude('stairs');
    const at=lines.findIndex(l=>l.tableau==='challenge');
    assert(at>=0);
    assert.equal(lines[at].s,'mimi');
    assert.match(lines[at].t,/勝負してください/);
    assert(lines.slice(at+1,at+3).every(l=>!l.bg && !l.shot && !l.tableau));
    assert.equal(lines[at+3].bg,'images/bg/office.webp');
    assert.equal(lines[at+3].e,'coin');
    assert.equal(lines[at+4].e,'coin');
    assert.equal(lines.at(-1).action,replay?'記事に戻る':'ホームに戻る');
  }
});
