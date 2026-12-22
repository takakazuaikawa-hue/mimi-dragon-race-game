"use strict";
// 読みかけの旅を続けるための表示の検査。競走・天候・支払いには書き込まない。
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const env={console,setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:()=>1};
env.window=env;env.globalThis=env;
const ctx=vm.createContext(env),run=s=>vm.runInContext(s,ctx);
for(const id of ["ui_konron_map","data_area_maps","island_map_labels","island_ways"]){
  vm.runInContext(fs.readFileSync(require.resolve("../js/"+id+".js"),"utf8"),ctx,{filename:id+".js"});
}
const ways=env.IslandWays,L=env.IslandMapLabels,areas=run("KONRON_AREAS"),spots=run("KONRON_SPOTS"),maps=run("KM_AREA_DETAIL");
const groups=L.districts.flatMap(d=>Array.from(d.ids));
const city=areas.find(a=>a.id==="city").spots;
assert.deepEqual(Array.from(groups).sort(),Array.from(city).sort(),"港町に行方不明と重複がない");
function fits(points,width,height,size,wide=false,compact=false){
  const boxes=[];
  for(const b of L.place(width,height,points,size)){
    const r=size/2;
    assert(b.label,width+" 地名を置けない "+b.id);
    boxes.push({id:b.id+"の印",x:b.px-r,y:b.py-r,w:size,h:size},{id:b.id,...b.label});
  }
  for(let i=0;i<boxes.length;i++){
    const a=boxes[i];
    assert(a.x>=0&&a.y>=0&&a.x+a.w<=width&&a.y+a.h<=height,width+" 見切れる "+a.id);
    for(const b of boxes.slice(i+1)){
      assert(a.x>=b.x+b.w||a.x+a.w<=b.x||a.y>=b.y+b.h||a.y+a.h<=b.y,width+" 重なる "+a.id+" "+b.id);
    }
  }
}
let count=0;
for(const a of areas){
  const m=maps[a.id];
  assert(m);
  for(const width of [232,246,252,264,265,284,293,322,350,398,421,1072,1230,1680]){
    const wide=width>600,narrow=width<265;
    for(const p of a.id==="city"&&!wide?L.districts.map((o,i)=>i):[null]){
      const points=[];
      for(const id of a.spots){
        if(!m.pos[id]){
          assert(spots[id]?.region,"走路を地区の建物に加えない");
          continue;
        }
        if(p!==null&&L.district(id)!==p)continue;
        const [left,top]=m.pos[id];
        const name=wide?spots[id].name:L.brief[id]||spots[id].name;
        points.push({id,left,top,w:Math.ceil(name.length*(wide?14:narrow?11:11.5))+(wide?14:narrow?8:10),h:wide?30:narrow?19:21});
      }
      fits(points,width,Math.round(width*.625),wide?36:points.length>4?(narrow?16:20):26);
      count++;
    }
  }
}
const names=["港町","瀑布","レース場","竜舎林","温泉郷","崖線","南岸","ホシウオ村","奥地"];
for(const width of [270,285,315,343,364,382,429,455]){
  const list=areas.map((a,i)=>({id:a.id,left:a.mx,top:a.my,w:12*names[i].length+10,h:23}));
  fits(list,width,Math.round(width*2751/4096),20);
}
// 地点選びを開いただけでは移動しない。選んだときだけ現地まで、止めれば道具の消費なし。
const record=[],locked=new Set(),hidden=new Set();
env.KM_PLAY_GATE={fishing:{spot:"kirimina"},omiyage:{spot:"market"},residents:{self:true}};
env.IslandPlay={list:[{id:"fishing",places:()=>[{id:"kirimina",title:"3"},{id:"hoshiuo",title:"4"},{id:"market",reason:"明日"}]}]};
env.kmTourHere=()=>"uroko";
env.kmMoveTo=(id,opt)=>record.push([id,opt]);
env.kmPlayUnlocked=()=>false;
run("window.mockSpot=1");env.ok=s=>!locked.has(s);env.visible=id=>!hidden.has(id);
run("_kmSpotOpen=s=>ok(s);_kmHiddenQuiet=id=>visible(id)");
assert(ways.listFor("fishing")[0].gift);
assert.equal(record.length,0);
ways.start("fishing");
assert.equal(record[0][0],"kirimina");
assert(record[0][1].requestGift);
env.kmPlayUnlocked=()=>true;
locked.add(spots.kirimina);hidden.add("market");
const active=ways.listFor("fishing");
assert.equal(active.length,1);
assert.equal(active[0].id,"hoshiuo");
assert.equal(record.length,1);
ways.start("fishing");
assert(!record[1][1].requestGift);
assert.equal(record[1][0],"hoshiuo");
console.log("PASS 島全図と"+count+"通りの地図、釣り場の選択と開放条件");
