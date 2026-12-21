// 縁日。熱量は鉄板の中だけで使う。通常の乱数・空腹・食事代・レースには触れない。
(function(root){
  "use strict";
  // １〜９は左上から行順。芯の火は端より強い。
  const heat=[.7,1,.7,1,1.5,1,.7,1,.7];
  const fresh=()=>({side:0,age:0});
  const time={bubble:1.8,black:7.2,soft:.93,crisp:3.55,smoke:5.65};
  const names=["空き","生地","泡","半返し","ふっくら","こんがり","焦げ","ソース","鰹節"];
  function start(double=false){
    const slots=heat.map(()=>null);
    slots[4]={side:0,age:2.28};
    slots[0]=fresh();
    return {slots,started:false,soft:0,crisp:0,need:double?4:2,seconds:0,burnt:0,
      moved:0,spare:0,finish:[],order:[],phase:"bake"};
  }
  function look(t){
    if(!t)return 0;
    if(t.age>=time.black)return 6;
    if(t.side)return t.age<time.crisp?4:5;
    return t.tucked?3:t.age<time.bubble?1:2;
  }
  function read(t){
    const picture=look(t);
    if(picture===0)return "empty";
    if(picture===6)return "clear";
    if(!t.side)return t.age>=time.bubble?"flip":"mix";
    if(t.age<time.soft)return "set";
    return picture===4?"soft":"crisp";
  }
  function tick(s,seconds){
    const sounds=new Set();
    if(!s.started||s.phase!=="bake"||!(seconds>0)||!Number.isFinite(seconds))return sounds;
    s.seconds+=seconds;
    s.slots.forEach((t,i)=>{
      if(!t||t.age>=time.black)return;
      const before=read(t),smoke=t.age>=time.smoke;
      t.age+=seconds*heat[i];
      if(t.age>=time.black){s.burnt++;sounds.add("clear")}
      else if(!smoke&&t.age>=time.smoke)sounds.add("smoke");
      else if(read(t)!==before)sounds.add(read(t));
    });
    return sounds;
  }
  const hole=i=>Number.isInteger(i)&&i>=0&&i<heat.length;
  function move(s,from,to){
    if(s.phase!=="bake"||!hole(from)||!hole(to)||from===to||!s.slots[from]||s.slots[to]||read(s.slots[from])==="clear")return false;
    s.slots[to]=s.slots[from];s.slots[from]=null;s.moved++;
    s.started=true;
    return true;
  }
  function press(s,i){
    if(!hole(i)||s.phase!=="bake")return "";
    s.started=true;
    const t=s.slots[i],op=read(t);
    switch(op){
      case "empty":s.slots[i]=fresh();return "pour";
      case "mix":
        if(t.tucked)return "wait";
        t.tucked=true;
        return "mix";
      case "flip":s.slots[i]={side:1,age:0};return "flip";
      case "set":return "wait";
      case "clear":s.slots[i]=null;return "clear";
    }
    // ふっくらが揃ったらもう少し待てばよい。濃い焼き色の余分は店主の舟へ。
    if(s[op]===s.need){
      if(op==="soft")return "toast";
      s.spare++;s.slots[i]=null;return "spare";
    }
    const k=s[op]++ + (op==="crisp"?s.need:0);
    s.order.push(k);
    s.finish[k]=0;
    s.slots[i]=null;
    if(s.soft===s.need&&s.crisp===s.need)s.phase="dress";
    return op;
  }
  function top(s,i,flavor){
    if(s.phase!=="dress"||!Number.isInteger(i)||!(i>=0&&i<2*s.need)||![0,1,2].includes(flavor))return false;
    s.finish[i]=flavor;
    return true;
  }
  function pack(s){
    if(s.phase!=="dress"||s.finish.length!==s.need*2||s.order.length!==s.finish.length||
       s.soft!==s.need||s.crisp!==s.need)return null;
    s.phase="served";
    return {recipe:s.finish.join(""),clean:s.burnt===0};
  }
  const valid=m=>typeof m?.recipe==="string"&&/^(?:[012]{4}|[012]{8})$/.test(m.recipe)&&typeof m.clean==="boolean";
  function taste(m){
    if(!valid(m))return "";
    const a=m.recipe,n=a.length/2;
    if(/^0+$/.test(a))return "焼きたて、素のまま";
    if(/^1+$/.test(a))return "つやつやソース";
    if(/^2+$/.test(a))return "踊る鰹節";
    if(a.slice(0,n)===a[0].repeat(n)&&a.slice(n)===a[n].repeat(n))return "ふたりで半分こ";
    if(a.includes("0")&&a.includes("1")&&a.includes("2"))return "ひと口ごとに、違う味";
    return "縁日のよくばり舟";
  }
  root.StallPan={heat,time,names,start,look,read,tick,move,press,top,pack,valid,taste};
})(typeof window==="undefined"?globalThis:window);
