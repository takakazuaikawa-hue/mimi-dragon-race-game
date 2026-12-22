// node --test tools/check_stall_pan.cjs
"use strict";
const A=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const {test}=require("node:test");
const c=vm.createContext({});
vm.runInContext(fs.readFileSync(path.resolve(__dirname,"../js/stall_pan.js"),"utf8"),c);
const P=c.StallPan;
test("自分が触るまで火は回らず、焦げても同じ穴で焼き直せる",()=>{
  const s=P.start();
  P.tick(s,30);
  A.equal(s.seconds,0);
  A.equal(P.press(s,0),"mix");
  A.equal(P.press(s,0),"wait");
  A.equal(P.look(s.slots[0]),3);
  A.equal(P.press(s,-1),"");
  P.tick(s,3.31);
  A.equal(P.read(s.slots[4]),"clear");
  A.equal(P.read(s.slots[0]),"flip");
  A.equal(s.burnt,1);
  P.tick(s,.1);
  A.equal(s.burnt,1);
  A.equal(P.press(s,4),"clear");
  A.equal(P.press(s,4),"pour");
  A.equal(P.press(s,0),"flip");
  A.equal(P.press(s,0),"wait");
});
test("真ん中を空けて弱火へ移すと、熱量と仕上がりを持ち越す",()=>{
  const s=P.start();
  A.equal(P.press(s,4),"flip");
  P.tick(s,1);
  A.equal(P.move(s,4,0),false);
  A.equal(P.move(s,4,1.2),false);
  A.equal(P.move(s,4,8),true);
  A.equal(s.slots[8].age,1.5);
  A.equal(P.press(s,4),"pour");
  P.tick(s,2);
  A.equal(P.read(s.slots[8]),"soft");
  A.equal(P.read(s.slots[4]),"flip");
  A.equal(P.press(s,4),"flip");
  P.tick(s,2.55);
  A.equal(P.read(s.slots[8]),"crisp");
  A.equal(P.read(s.slots[4]),"crisp");
  A.equal(s.moved,1);
});
test("濃い焼き色は次の舟へ。頼まれた数だけ盛った後でのみ仕上げられる",()=>{
  for(const double of [false,true]){
    const s=P.start(double);
    A.equal(P.top(s,0,1),false);
    A.equal(P.pack(s),null);
    A.equal(P.press(s,4),"flip");
    for(let n=0;n<=s.need;n++){
      P.tick(s,2.56);
      A.equal(P.press(s,4),n===s.need?"spare":"crisp");
      A.equal(P.press(s,4),"pour");
      P.tick(s,1.26);
      A.equal(P.press(s,4),"flip");
    }
    A.equal(P.pack(s),null);
    for(let n=0;n<s.need;n++){
      if(n){P.press(s,4);P.tick(s,1.26);P.press(s,4)}
      P.tick(s,.82);A.equal(P.press(s,4),"soft");
    }
    A.equal(s.phase,"dress");
    A.equal(s.spare,1);
    const before=JSON.stringify(s);
    A.equal(P.press(s,1),"");
    P.tick(s,300);
    A.equal(JSON.stringify(s),before);
    A.equal(P.top(s,0,3),false);
    A.equal(P.top(s,0,1),true);
    for(let n=0;n<s.need;n++)A.equal(P.top(s,n,2),true);
    const r=P.pack(s);
    A.equal(P.taste(r),"ふたりで半分こ");
    A.equal(r.recipe,"2".repeat(s.need)+"0".repeat(s.need));
    A.equal(P.top(s,0,1),false);
    A.equal(P.pack(s),null);
  }
});
test("写真に渡すのは、四つか八つの仕上げと焦げの有無だけ",()=>{
  for(const bad of [null,[],undefined,{recipe:"01",clean:false},{recipe:"0330",clean:true},{recipe:"0101"},{recipe:2020,clean:true},{recipe:"000011112",clean:true}])A.equal(P.valid(bad),false);
  for(let n=0;n<3**8;n++){
    const r={recipe:n.toString(3).padStart(8,"0"),clean:n%2===0};
    A.ok(P.valid(r));A.ok(P.taste(r));
  }
});
