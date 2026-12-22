'use strict';
// 場面選定と人物原画は別。新しい場面を描く際に、前の場面や不採用稿の顔を継承させない。
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const exists = f => fs.existsSync(path.join(root, f));
const late = 'images/story/late/';
const master = 'docs/art/celestia-20261214/';
const final = 'docs/art/chapter5-20261215/';
const { assets } = JSON.parse(read(late + 'chapter5-prompts.json'));
const references = ['celestia-iris-04','celestia-04','celestia-profile-04','celestia-expressions-04'].map(x=>master+x+'.png');
const book = read('docs/CELESTIA.md');
for (const ref of references) assert(exists(ref) && book.includes(ref.slice(5)), ref);
const selected = {seat:'1B', terrace:'2B', wager:'3B', start:'4D', soup:'5B'};
for (const [scene,choice] of Object.entries(selected)) {
  const name='celestia_'+scene;
  assert.equal(assets[name].selection, choice);
  assert.equal(assets[name].sources[0],references[0]);
  for (const key of scene==='terrace'?[name]:[name,name+'_closed']) {
    assert(exists(final+key+'.png') && exists(late+key+'.webp'), key);
    if (key!==name) assert.deepEqual(assets[key].sources,[final+name+'.png']);
  }
}
for (const [name,info] of Object.entries(assets)) {
  for (const source of info.sources) {
    assert(exists(source), name+' ← '+source);
    if (/celestia/i.test(source) && !refsForBlink(name,source))
      assert(references.includes(source), name+' ← '+source);
  }
}
function refsForBlink(key,src) {
  return key.endsWith('_closed') && src===final+key.slice(0,-7)+'.png';
}
for (const id of ['turn','blink','port','one_coin','coin_blink','eve_map','first_ferry','ferry_new','ferry_laugh','two_buns','buns_blink']) {
  assert(!assets[id] && !exists(late+id+'.webp'),id);
}
const dialogue = read('js/dialogue.js');
const guide = read(final + 'README.md');
for (const variant of ['drajela','jungle','dragonrobe','closed']) {
  const key = 'challenge_'+variant;
  const refs = assets[key].sources;
  assert.equal(assets[key].selection,'窓口・町と竜の見開き');
  assert(guide.includes('('+key+'.png)') && exists(final+key+'.png') && exists(late+key+'.webp'),key);
  if(variant==='drajela') assert(refs.includes(references[0]) && refs.includes('images/bg/office.webp'));
  else assert.equal(refs[0],final+'challenge_drajela.png');
  if(variant!=='closed') assert(refs.includes('images/cast/mimi/mimi_'+variant+'_default.png'));
}
assert(dialogue.includes('"challenge_" + fifthStoryOutfit()'));
const poses = ['listen','share','empty','memory','whisper','coin'];
for (const pose of poses) {
  assert(dialogue.includes('images/cast/stand/celestia_'+pose+'.webp'), pose);
  if (pose !== 'listen') assert(read('shingan-cinema.css').includes('[data-pose="'+pose+'"]'), pose);
}
for (const key of [...poses.map(p=>'celestia_'+p),'stranger']) {
  assert(guide.includes('('+key+'.png)') && book.includes('art/chapter5-20261215/'+key+'.png'), key);
  assert(exists(final+key+'.png') && exists('images/cast/stand/'+key+'.webp'),key);
}
assert(!/別れ|去る時/.test(read(master+'index.html')));
console.log('OK　セレスティア原画４点、採用６場面（窓口は３衣装）、瞬き５点、会話６点とフードJ、旧稿の混入なし');

// 場面の決定稿と、背景を合わせた配信用の絵は別に保管する。
const island = 'docs/art/island-20261215/';
const shots = JSON.parse(read(island+'manifest.json')).assets;
const gallery = read(island+'index.html');
for(const [key,shot] of Object.entries(shots)){
  assert.equal(shot.source,island+key+'.png');
  assert.equal(shot.game,late+key+'.webp');
  for(const file of [shot.source,shot.game,...shot.references])assert(exists(file), key+' ← '+file);
  assert(gallery.includes('href="'+key+'.png"') && gallery.includes('src="../../../'+shot.game+'"'),key);
}
for(const [scene,choice] of Object.entries(selected)){
  const key='celestia_'+scene;
  assert.equal(shots[key].composition,choice);
  assert.equal(shots[key].references[0],references[0]);
  assert.equal(assets[key].islandVersion,shots[key].source);
  if(scene!=='terrace')assert.deepEqual(shots[key+'_closed'].references,[shots[key].source]);
}
for(const id of ['celestia_seat','celestia_wager','empty','rosso_lap','home_stand']){
  assert(shots[id].references.includes(shots.crowd.source), id);
}
assert(shots.crowd.references.includes('images/konron/spots/caldera_course.webp'));
assert(shots.celestia_start.references.includes(shots.shinto_dawn.source));
for(const id of ['shinto_dawn','shinto_stand','finish_pair']){
  assert(shots[id].references.includes('images/racebg_v2_time/morning/shinto_L1.webp'),id);
}
assert(shots.last_wing.references.includes(shots.shinto_stand.source));
console.log('OK　第５話の島 '+Object.keys(shots).length+' 点、原画・配信ファイル・場面の照合');
