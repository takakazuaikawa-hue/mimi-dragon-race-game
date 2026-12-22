"use strict";
// Real SNS/map/meal functions, isolated state, no browser or user save access.
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = name => fs.readFileSync(path.join(__dirname, "../js", name), "utf8");
const plain = value => JSON.parse(JSON.stringify(value));
class Node {
  constructor(tag, cls, html) { this.tag = tag; this.tagName = tag.toUpperCase(); this.dataset = {}; this.style = {}; this.className = cls || ""; this.innerHTML = html || ""; this.textContent = ""; this.children = []; }
  get classList(){
    const classes=new Set(this.className.split(" "));
    return { contains:key=>classes.has(key),toggle:(key,on)=>{
      if(on)classes.add(key);else classes.delete(key);
      this.className=[...classes].join(" ");
    }};
  }
  get firstElementChild(){return this.children[0]}
  setAttribute(key,value){this[key]=String(value)}
  append(...nodes){for(const node of nodes)this.appendChild(node)}
  appendChild(node) {
    if(node.parentElement)node.parentElement.children=node.parentElement.children.filter(c=>c!==node);
    this.children.push(node);node.parentElement=this;return node;
  }
  remove() { this.removed = true; }
}
const body = new Node("body");
const ctx = vm.createContext({
  state: { player: { coins: 12345, assetsPeak: 2000000, wins: 10, completedRaces: 70, kikoFans: 456,
    meals: { eaten: {}, solved: {} }, kurashi: { spotsSeen: {}, photoStars: {} }, flags: {}, sns: {} }, ui: {},
    current: { order: ["rubel", "poro"], odds: [1.2, 3.5] } },
  assetsPeak: state => state.player.assetsPeak, saveGame: () => true, _epochDay: () => 20775, goalFollowers: () => 1500,
  gi: key=>key,el: (tag, cls, html) => new Node(tag, cls, html),
  _emo2gi: (e) => String(e || ""),   // 本番は ui_story.js にある。この検査では読み込まないので代わりを置く
  document: { body, createElement: tag => new Node(tag), createTextNode: text => Object.assign(new Node("#text"), { textContent: text }) }
});
ctx.window = ctx;
for (const file of ["meals.js", "ui_konron_map.js", "sns.js", "ui_sns.js"]) vm.runInContext(read(file), ctx, { filename: file });
const data = vm.runInContext("KONRON_SPOTS", ctx);
const ref = (spotId, kind = "photo") => ({ spotId, kind });
const add = (spotId, kind = "photo", text = "この場所が気になる") => ctx.addMyPost(text, data[spotId][kind], ref(spotId, kind));
const replies = post => plain(ctx.myPostReplies(post));
const nativeState = () => { const p = plain(ctx.state.player); delete p.sns; return JSON.stringify({ player: p, current: ctx.state.current }); };
const flatten = node => [node, ...node.children.flatMap(flatten)];
const visibleText = node => flatten(node).map(n => n.textContent + n.innerHTML).join(" ");

const beforePosting = nativeState();
const viewed = add("backbistro", "gourmet", "おいしかった！ 絶対また食べたい");
assert.equal(viewed.source.visited, false);
assert.equal(viewed.source.mealId, null, "caption text was mistaken for actual eating");
assert.equal(replies(viewed).length, 1);
assert.match(replies(viewed)[0].by, /ビストロの近所の人/);
assert.match(replies(viewed)[0].back, /気になった/);
assert.doesNotMatch(replies(viewed)[0].back, /味わったことがある|足を運んでくれた|☆/);
assert.match(ctx.snsPlacePostCaption(ref("backbistro", "gourmet"), data.backbistro.gourmet), /気になる一皿/);
assert.equal(nativeState(), beforePosting, "a post changed native meals, discoveries, wallet, readers, or race data");

const oldReply = JSON.stringify(replies(viewed));
ctx.state.player.meals.eaten.g_pasta = true;
ctx.state.player.kurashi.spotsSeen.backbistro = 1;
const actual = add("backbistro", "gourmet");
assert.equal(actual.source.mealId, "g_pasta");
assert.match(replies(actual)[0].back, /味わったことがある/);
assert.match(ctx.snsPlacePostCaption(ref("backbistro", "gourmet"), data.backbistro.gourmet), /前に味わった/);
assert.equal(JSON.stringify(replies(viewed)), oldReply, "a later meal was backfilled into an earlier post");
const archived = plain(actual);
delete ctx.state.player.meals.eaten.g_pasta;
assert.deepEqual(replies(archived), replies(actual), "reload lost the reply captured at publication");

ctx.state.player.kurashi.spotsSeen.sena = 1;
const visit = add("sena");
assert.match(replies(visit)[0].back, /足を運んでくれた/);
assert.match(replies(visit)[0].back, /白砂とラグーン/);
ctx.state.player.kurashi.photoStars.sena = 3;
const photo = add("sena");
assert.equal(photo.source.photoStars, 3);
ctx.state.player.kurashi.photoAngles={sena:"wide"};
ctx.state.player.kurashi.placeShots={sena:{stars:1,angle:"tilt"}};
const mine=ctx.addMyPost("今日は斜め",data.sena.photo,{spotId:"sena",kind:"photo",stars:3,shot:true});
assert.equal(mine.source.photoStars,1);
assert.equal(mine.source.angle,"tilt");
const best=add("sena");
assert.equal(best.source.photoStars,3);
assert.equal(best.source.angle,"wide");
delete ctx.state.player.kurashi.placeShots.sena;
assert.equal(mine.source.angle,"tilt");
assert.equal(ctx.addMyPost("失効後",data.sena.photo,{spotId:"sena",kind:"photo",shot:true}),null);
assert.match(replies(photo)[0].back, /☆3/);
assert.equal(replies(visit)[0].back.includes("☆3"), false);
assert.equal(add("sena", "gourmet").source.photoStars, 0, "a landscape score was attributed to an unrelated meal photo");

const bare = ctx.addMyPost("ビストロで食べた", data.backbistro.gourmet);
assert.equal(bare.source, undefined, "a library photo acquired provenance from its image or caption");
assert.deepEqual(replies(bare), []);
assert.deepEqual(replies({ id: "old", text: "食べた", img: data.backbistro.gourmet, day: 20774 }), []);
assert.equal(ctx.snsPlacePostSource(ref("backbistro", "photo"), data.sena.photo), null);
assert.equal(ctx.snsPlacePostSource(ref("missing"), data.sena.photo), null);
assert.equal(ctx.snsPlacePostSource(ref("sena", "invented"), data.sena.photo), null);
assert.equal(ctx.snsPlacePostSource(ref("hoshimi"), data.hoshimi.photo), null, "a locked location became a confirmed source");
assert.equal(ctx.snsPlacePostSource(ref("ura_bistro"), data.ura_bistro.photo), null, "a hidden location leaked before its condition");
ctx.state.player.wins = 0;
assert.equal(ctx.snsPlacePostSource(ref("market"), data.market.photo), null);
ctx.state.player.wins = 10;

// All reply authors are local anonymous residents: no unencountered cast is
// pulled from an account/avatar pool or inferred from narrative progress.
for (const post of [viewed, actual, visit, photo]) {
  assert.doesNotMatch(JSON.stringify(replies(post)), /アヤ|ミズ|セレスティア|マクラ|スミカ|ポロ|stand\//);
  const withoutSource = { ...plain(post) }; delete withoutSource.source;
  assert.deepEqual(replies(withoutSource), []);
  const oldStyle = { ...plain(post) }; delete oldStyle.replies;
  assert.deepEqual(replies(oldStyle), []);
  const withoutReply = { ...plain(post) }; delete withoutReply.replies;
  assert.equal(ctx.myPostReacts(post), ctx.myPostReacts(withoutReply), "a resident reply changed engagement numbers");
}

// Exercise the actual UI functions with a minimal DOM sink. Own posts show
// incoming resident speech; NPC posts keep the existing choice/back dialogue.
const incoming = { id: photo.id, handle: "@mimi_yosou", ic: "🐰", text: photo.text, _mine: true, replies: replies(photo) };
ctx.state.player.sns.replies[photo.id] = 0; // Old IDs can already have a user reply.
ctx._igComments(incoming, null);
let overlay = body.children.at(-1);
assert.match(visibleText(overlay), /近所の人/);
assert.match(visibleText(overlay), /☆3/);
assert.equal(flatten(overlay).some(n => n.className === "ig-cm-pick"), false);
assert.equal(flatten(overlay).some(n => n.className === "ig-com" && visibleText(n.children[0]).includes("近所の人")), true);
ctx._igMyPostDetail(photo);
assert.match(visibleText(body.children.at(-1)), /近所の人/);
const npc = { id: "npc_reply_test", handle: "@island_local", ic: "🌴", text: "こんにちは", replies: [{ choice: "気になるね", back: "また見においで" }] };
ctx._igComments(npc, null);
overlay = body.children.at(-1);
const choice = flatten(overlay).find(n => n.className === "ig-cm-pick");
assert.ok(choice, "NPC reply choices disappeared");
choice.onclick();
assert.equal(ctx.postReplied(npc.id), 0);
assert.match(visibleText(overlay), /また見においで/);
assert.match(visibleText(overlay), /island_local/);

const beforeMorePosts = nativeState();
// 長いタイムラインを探し直さなくても、保存した写真と返事に帰れる。
assert.equal(ctx.snsToggleClip(photo.id),"");
const daily=ctx.timelinePosts().find(po=>po._daily);
assert(daily);
assert.equal(ctx.snsToggleClip(daily.id),"");
const oldDay=ctx._epochDay;
ctx._epochDay=()=>20867;
assert.equal(ctx.snsClipList()[0].po.id,daily.id);
ctx._epochDay=oldDay;
assert.equal(ctx.snsToggleClip(daily.id),"");
const mark=plain(ctx.snsBookmarks());
ctx.saveGame=()=>false;
assert.match(ctx.snsToggleClip(photo.id),/保存できません/);
assert.deepEqual(plain(ctx.snsBookmarks()),mark);
assert.match(ctx.snsToggleClip(daily.id),/保存できません/);
assert.deepEqual(plain(ctx.snsBookmarks()),mark);
ctx.saveGame=()=>true;
for (let i = 0; i < 50; i++) add("sena");
assert.equal(ctx.snsData().myPosts.length, 40);
assert.ok(ctx.snsData().myPosts.every(post => replies(post).length === 1));
assert.equal(nativeState(), beforeMorePosts, "repeated posting farmed native progression");
assert(!ctx.myPosts().some(p=>p.id===photo.id));
const savedPhoto=ctx.snsClipList().find(item=>item.my&&item.post.id===photo.id);
assert(savedPhoto);
assert.deepEqual(replies(savedPhoto.post),replies(photo));
assert.equal(ctx.snsToggleClip(photo.id),"");
assert.equal(ctx.snsClipList().length,0);
assert.equal(nativeState(),beforeMorePosts,"保存と解除で所持金かレースが変わった");
assert.deepEqual(replies(null), []);
// Real outfit and dragon catalogs, map gates, and discovery journal.
for (const file of ['data_assets.js','data_dragons.js','island_discovery_stories.js','island_discovery.js','island_care.js'])
  vm.runInContext(read(file),ctx,{filename:file});
ctx.chapterRead = id => id === '3';
const player = ctx.state.player;
player.collection = {rubel:{seen:true}};
const dragon = {kind:'dragon',id:'rubel'}, dragonImg='images/dragons/rubel.png';
assert.deepEqual(replies(ctx.addMyPost('もう親友だよ',dragonImg,dragon)),[]);
player.collection.rubel.scouted = true;
assert.deepEqual(replies(ctx.addMyPost('他の写真',data.sena.photo,dragon)),[]);
const friend = ctx.addMyPost('自由な本文',dragonImg,dragon);
assert.equal(replies(friend)[0].by,'竜舎の餌番');
assert.equal(replies(friend)[0].spotId,'ryusha');
delete player.collection.rubel;
assert.deepEqual(replies(JSON.parse(JSON.stringify(friend))),replies(friend));
const suit = {kind:'outfit',id:'sukanpin'};
const attire = ctx.addMyPost('今日は何も買っていない',ctx.outfitImg(suit.id),suit);
assert.equal(replies(attire)[0].by,'夜市の繕い屋');
assert.equal(replies(attire)[0].spotId,'furununo');
assert.deepEqual(replies(ctx.addMyPost('着たつもり',ctx.outfitImg('buniqro'),{kind:'outfit',id:'buniqro'})),[]);
const originalRoute = JSON.stringify(replies(attire));
player.islandDiscovery = {version:1,evidence:['cloth_marks']};
const followed = ctx.addMyPost('見つけた',ctx.outfitImg(suit.id),suit);
assert.equal(replies(followed)[0].spotId,'shiranami');
player.islandDiscovery.evidence.push('gate_seaward');
assert.match(replies(ctx.addMyPost('もう一度',ctx.outfitImg(suit.id),suit))[0].back,/写しといまの布/);
assert.equal(JSON.stringify(replies(attire)),originalRoute);
player.meals.eaten.g_pasta=true;
assert.equal(replies(add('backbistro','gourmet'))[0].spotId,'market');
player.meals.eaten.g_pasta='unknown';
assert.equal(add('backbistro','gourmet').source.mealId,null);
player.wins=0;
assert.equal(replies(ctx.addMyPost('施錠中',ctx.outfitImg(suit.id),suit))[0].spotId,undefined);
assert.equal(ctx.snsRouteOpen('furununo'),false);
assert.deepEqual(replies({...friend,img:data.market.photo}),[]);
player.wins = 10;
player.meals.eaten.g_pasta = true;
const archivedMeal = add('backbistro','gourmet');
const originalWaterReply = replies(archivedMeal);
const D = ctx.IslandDiscovery;
const at = place => ({enabled:true,currentSpotId:place,openSpots:['market','tanada','kirimina','tsubo_roji']});
const observe = (clue, spot) => { player.islandDiscovery = D.observe(player.islandDiscovery,clue,at(spot)); };
observe('water_jars','market'); observe('water_fork','tanada');
assert.equal(ctx.snsWaterQuestions()[0].caseId,'water');
player.islandDiscovery = D.propose(player.islandDiscovery,'water','upstream',['water_jars','water_fork'],at('tanada'));
player.islandDiscovery = D.inspect(player.islandDiscovery,'water','trace',at('tanada'));
let questions = ctx.snsWaterQuestions();
assert.deepEqual(plain(questions.map(q=>q.spotId)),['tanada','kirimina']);
assert.match(questions[0].say,/縄が緩んで/);
const repair = ctx.IslandCare.purchase(player);
player.islandCare = repair.care; player.coins = repair.coins;
assert.match(ctx.snsWaterQuestions()[0].say,/一緒に締めた/);
assert.equal(replies(add('backbistro','gourmet'))[0].spotId,undefined);
const atHarbor = nativeState();
const residentCard = new Node('div'); ctx._igPlaceReplyRows(residentCard,replies(archivedMeal));
assert.match(visibleText(residentCard),/霧港で、帰り荷/);
assert.equal(nativeState(),atHarbor,'reading the answer awarded fieldwork or changed finances');
assert.deepEqual(replies(archivedMeal),originalWaterReply,'an old published reply was rewritten');
observe('return_cargo','kirimina');
assert.equal(ctx.snsWaterQuestions()[1].spotId,'tsubo_roji');
observe('vinegar_crates','tsubo_roji');
assert.equal(ctx.snsWaterQuestions()[1].caseId,'trade');
player.islandDiscovery = D.propose(player.islandDiscovery,'trade','roundtrip',['return_cargo','vinegar_crates'],at('kirimina'));
player.islandDiscovery = D.inspect(player.islandDiscovery,'trade','labels',at('kirimina'));
assert.match(ctx.snsWaterQuestions()[1].label,/読み返す/);
// A sketch can travel with a player who returned on the first floor.
vm.runInContext(read('rondo_ruins.js'),ctx);
player.rondoTrip={ruins:{notes:1,deepest:1,attempts:1}};
assert.equal(ctx.snsRondoPages().length,0);
ctx.chapterRead=id=>['3','4','5'].includes(id);
const [yard]=ctx.snsRondoPages();
assert.equal(ctx.snsRondoPages().length,1);
assert.equal(ctx.snsPersonalPostSubject({kind:'rondo',id:'vault'},yard.img,true),null);
assert.equal(ctx.snsPersonalPostSubject(yard.ref,dragonImg,true),null);
player.rondoTrip.ruins.notes=511;
const savedBefore=JSON.stringify(player.sns);
ctx.saveGame=()=>false;
assert.equal(add('sena'),null);
assert.equal(ctx.addMyPost('失敗',yard.img,yard.ref),null);
ctx.ScoutField={
  subject:(ref,img,posting)=>posting&&img==='sky.webp'?ref:null,
  reply:id=>({by:'帆を張る船乗り',back:id})
};
assert.equal(ctx.addMyPost('ソウテンの歌','sky.webp',{kind:'field',id:'souten'}),null);
assert.equal(ctx.addMyPost('写真なし','空欄',{kind:'field',id:'souten'}),null);
delete ctx.ScoutField;
assert.equal(JSON.stringify(player.sns),savedBefore,'保存できないとき、古い投稿や返信を押し出してはいけない');
ctx.saveGame=()=>true;
const sketches=ctx.snsRondoPages();
assert.equal(sketches.length,9);
const original=nativeState();
for(const c of sketches){
  const p=ctx.addMyPost('本文は自由',c.img,c.ref);
  assert.equal(p.subject.id,c.ref.id);
  const r=replies(p);
  assert.equal(r.length,1);
  assert(data[r[0].spotId],c.ref.id+' reply route');
  assert.deepEqual(replies(plain(p)),r);
}
assert.equal(nativeState(),original);
console.log('9 sketches: chapter, discovery, image, replies, destinations, save OK');
const routes={
  dragon_trace:['kazami_yagura','wind_flags','distance'],water:['tanada','upstream','trace'],
  history:['shiranami','shore','compare'],trade:['kirimina','roundtrip','labels'],nest:['tsubasa_dana','ledge','wait']
};
const fieldAt=currentSpotId=>({enabled:true,currentSpotId,openSpots:Object.keys(data)});
const beforeBook=player.islandDiscovery;
const sent=plain(player.sns.myPosts);
assert.equal(ctx.snsRondoThreads().length,9);
for(const post of sent.filter(p=>p.subject?.kind==='rondo')){
  player.islandDiscovery=null;
  const current=()=>ctx.snsRondoThreads([post,plain(post)]);
  assert.equal(current().length,1);
  const start=current()[0];
  assert.equal(start.spotId,post.replies[0].spotId);
  assert.equal(start.text,'');
  player.islandDiscovery=D.observe(null,start.observe,fieldAt(start.spotId));
  const next=current()[0];
  assert(next.text&&next.spotId&&next.observe!==start.observe,start.id);
  assert(!next.found);
  player.islandDiscovery=D.observe(player.islandDiscovery,next.observe,fieldAt(next.spotId));
  assert(current()[0].journal&&!current()[0].found);
  const [place,h,m]=routes[start.caseId];
  const open=fieldAt(place);
  player.islandDiscovery=D.propose(player.islandDiscovery,start.caseId,h,[next.observe,start.observe],open);
  player.islandDiscovery=D.inspect(player.islandDiscovery,start.caseId,m,open);
  const done=current()[0];
  assert(done.found&&done.text!==next.text,start.id+' followup');
  assert.equal(done.spotId,null);
  assert.equal(ctx.snsRondoThreads([{...post,img:dragonImg}]).length,0);
}
assert.deepEqual(plain(player.sns.myPosts),sent);
player.islandDiscovery=beforeBook;
player.wins=0;
assert.equal(ctx.snsRondoThreads().length,0);
assert.equal(ctx.snsWaterQuestions().length,0);
console.log(JSON.stringify({ ok: true, subjectRequiresOwnershipAndExactImage: true, realRoutesAndRevisits:true, sourceCapturedAtPublication: true, noCaptionInference: true, viewVisitPhotoMealDistinct: true,
  noLegacyBackfill: true, unknownCastExcluded: true, residentNotMimi: true, npcReplyChoicesPreserved: true, postLimit: 40, nativeStateAndEngagementUnchanged: true }));
