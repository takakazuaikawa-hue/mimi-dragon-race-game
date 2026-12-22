"use strict";
const A=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const player={coins:3547,wins:2,completedRaces:12,kikoSerial:{done:{s01:1,s02:12},last:12}};
let saved=true;
const best={key:"tight",stars:3,ja:"寄り"}, wide={key:"wide",stars:1,ja:"引き"};
let latest=best;
const ctx=vm.createContext({
  state:{player}, PG_ANGLES:[{key:"wide",ja:"引き"},{key:"tight",ja:"寄り"}],
  _kmPhotoStar:spot=>spot==="market"?3:0,
  _kmFraming:(spot,kind,recent)=>spot==="market" && kind==="photo" ? recent?latest:best :null,
  konronMapUnlocked:()=>true,_kmSpotOpen:()=>true,saveGame:()=>saved
});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(__dirname,"../js/kiko_serial.js"),"utf8"),ctx);
A.equal(ctx.kikoSerialNext().ep.id,"s03");
A.equal(ctx.kikoSerialReady(),false);
A.equal(ctx.kikoSerialCover("s03"),null);
A.equal(ctx.kikoSetSerialCover("s02",best),false);
A.equal(ctx.kikoSetSerialCover("s04",best),false);
A.equal(ctx.kikoSetSerialCover("s03",wide),false);
A.equal(ctx.kikoSetSerialCover("s03",best),true);
A.equal(ctx.kikoSerialReady(),false);
A.equal(ctx.kikoSerialWrite("s03"),null);
latest=wide;
A.equal(ctx.kikoSerialCover("s03").key,best.key);
saved=false;
A.equal(ctx.kikoSetSerialCover("s03",wide),false);
A.equal(ctx.kikoSerialCover("s03").key,best.key);
saved=true;
A.equal(ctx.kikoSetSerialCover("s03",null),true);
A.equal(ctx.kikoSerialCover("s03"),null);
A.equal(ctx.kikoSetSerialCover("s03",{key:"wide",stars:3}),false);
A.equal(ctx.kikoSetSerialCover("s03",wide),true);
player.completedRaces++;
A.equal(ctx.kikoSerialReadyAt("market").no,3);
A.equal(ctx.kikoSerialWrite("s03").id,"s03");
A.equal(ctx.kikoSetSerialCover("s03",best),false);
latest=best;
player.kikoSerial=JSON.parse(JSON.stringify(player.kikoSerial));
A.equal(ctx.kikoSerialCover("s03").key,wide.key);
A.equal(ctx.kikoSerialCover("s03").stars,1);
const photo=player.kikoSerial.covers.s03;
for(const bad of [{spot:"rondo"},{angle:"something"},{stars:4},{stars:1.5},{stars:"1"}]){
  player.kikoSerial.covers.s03={...photo,...bad};
  A.equal(ctx.kikoSerialCover("s03"),null);
}
A.equal(player.coins,3547);
console.log("Serial covers: preview, select, retake, cancel, publish and reload.");
