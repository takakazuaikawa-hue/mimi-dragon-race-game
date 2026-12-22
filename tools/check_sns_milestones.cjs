'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const p={flags:{},sns:{},coins:1000};
let met=true,now=0;
const context=vm.createContext({
  state:{player:p,ui:{screen:'sns'}}, _epochDay:()=>20808,saveGame:()=>true,
  advisorMet:k=>met&&k==='makura',Dialogue:{play(){now++;return Promise.resolve()}},
  console
});
context.window=context;
for(const f of ['event_hooks','event_registry','sns']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js',f+'.js'),'utf8'),context,{filename:f+'.js'});
}
const post=i=>context.addMyPost('島の写真'+i,'images/konron/spots/kirimina.webp');
const all=[];
for(let i=1;i<=45;i++){
  const record=post(i);all.push(record);
  assert.equal(!!context.journeyPostWords(record),[5,15].includes(i));
}
assert.equal(now,0,'返事を読む前に会話は始まらない');
assert.equal(context.journeyPostWords(all[4]),null,'古い写真が消えたら別の写真に移さない');
const restored=JSON.parse(JSON.stringify(p.sns)),memo=JSON.stringify(p);
assert.equal(context.journeyPostWords(restored.myPosts[9]).lines.length,3);
assert.equal(JSON.stringify(p),memo,'聞き返すだけでイベントやプレイヤー情報は変わらない');
met=false;
assert.equal(context.journeyPostWords(restored.myPosts[9]),null);
p.sns={};p.flags={};
for(let i=1;i<=5;i++)post(i);
met=true;
assert.equal(context.journeyPostWords(p.sns.myPosts[4]),null,'会う前の写真に台詞を足さない');
console.log('投稿の5枚目・15枚目と再読、40件の境界、マクラと会う前、割り込みなし OK');
