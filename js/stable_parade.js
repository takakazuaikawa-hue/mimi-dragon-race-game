// 竜舎の庭「ポロの大行進」。小さな相棒を案内して、八頭が写る一枚を撮る。
// 指を離しても呼んだ子はついてくる。公式のレース、練習や報酬の条件から独立。
(function(root){
  'use strict';
  const W=800,H=1000,Hz=60,spacing=161,lim=192;
  // [id, 止まり位置x,y, 見かけの幅, 竜ごとの鈴の高さ]
  const cast=[
    ['poro',382,831,136,2],['goka',175,502,219,1],['raiou',611,219,239,1.5],
    ['souten',207,199,246,1.25],['yomi',647,526,233,1.125],
    ['phenix',405,353,231,1.875],['fugaku',592,721,248,.75],['glaze',194,704,236,1.667]
  ];
  const ids=cast.map(a=>a[0]);
  const n=cast.length;
  const bound=(x,a,b)=>Math.max(a,Math.min(b,x));
  const {hypot,cos,sin,round,abs}=Math;
  const create=(photos=[])=>{
    const actors=cast.map(([id,x,y,w,tone],i)=>({id,x,y,w,tone,familiar:photos.includes(id),
      dir:x>400?-1:1,roll:0,step:i*9,rate:0,joined:i?-1:0,rank:i?-1:0}));
    return {actors,i:0,moves:[],heads:[0],path:[[actors[0].x,actors[0].y,0]],length:0,strokes:0,finished:false};
  };
  function aim(s,x,y,start=false){
    if(!Number.isFinite(x)||!Number.isFinite(y)||s.finished||s.moves.length>=lim)return false;
    x=bound(x,86,W-86);y=bound(y,96,H-126);
    const p=s.moves.at(-1)||s.actors[0];
    if(hypot(p.x-x,p.y-y)<8)return false;
    // 速く指を滑らせても曲がり角を飛ばさない。直線上の点だけまとめる。
    const a=s.moves.at(-2)||s.actors[0];
    if(!start&&s.moves.length&&hypot(x-a.x,y-a.y)>hypot(x-p.x,y-p.y)&&
        abs((x-a.x)*(p.y-a.y)-(y-a.y)*(p.x-a.x))<3*hypot(x-a.x,y-a.y))s.moves.pop();
    s.moves.push({x,y});
    if(start)s.strokes++;
    return true;
  }
  function trace(s,behind){
    const dist=s.length-behind,ps=s.path;
    for(let i=ps.length-2;i>=0;i--){
      const a=ps[i];
      if(a[2]>dist)continue;
      const b=ps[i+1],u=(dist-a[2])/(b[2]-a[2]||1);
      return {x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u};
    }
    return {x:ps[0][0],y:ps[0][1]};
  }
  function move(a,x,y){
    const dx=x-a.x,dy=y-a.y;
    const speed=hypot(dx,dy);
    if(abs(dx)>.35&&Math.sign(dx)!==a.dir)a.dir=-a.dir;
    a.roll+=(bound(dy*a.dir*.058,-.29,.29)-a.roll)*.18;
    a.rate+=(speed-a.rate)*.23;
    a.step+=speed;
    a.x=x;a.y=y;
  }
  function advance(s){
    if(s.finished)return;
    const leader=s.actors[0];
    s.i++;
    let budget=Math.min(9,2.85+leader.rate*1.09);
    const old=leader.step;
    while(s.moves.length&&budget>0){
      const p=s.moves[0],dx=p.x-leader.x,dy=p.y-leader.y,d=hypot(dx,dy);
      const k=d<=budget?1:budget/d;
      move(leader,leader.x+dx*k,leader.y+dy*k);
      if(d<=budget)s.moves.shift();
      if(d>0){
        s.length+=k*d;
        s.path.push([leader.x,leader.y,s.length]);
      }
      budget-=d;
    }
    if(old===leader.step)move(leader,leader.x,leader.y);
    while(s.path.length>2&&s.path[1][2]<s.length-spacing*8)s.path.shift();
    let picked;
    for(let i=1;i<n;i++){
      const a=s.actors[i];
      if(a.rank<0&&hypot(a.x-leader.x,a.y-leader.y)<(a.familiar?112:91)){
        a.rank=s.heads.length;
        a.joined=s.i;s.heads.push(i);picked=a;
      }
      if(a.rank<0)continue;
      const t=trace(s,a.rank*spacing);
      const x=bound(t.x,113,W-113),y=bound(t.y,a.id==='fugaku'?479:99,852);
      const dx=x-a.x,dy=y-a.y;
      const gain=Math.min(.142,10/(hypot(dx,dy)||1),Math.max(0,(s.i-a.joined-5)/95));
      move(a,a.x+dx*gain,a.y+dy*gain);
    }
    return picked;
  }
  function formation(s,k){
    // 先に呼んだ２頭が両隣。呼んだ順と手帖の記録で写真が変わる。
    const seats=[[400,811],[153,762],[647,762],[244,588],[560,555],[149,363],[654,350],[384,205]];
    const order=s.heads.slice();
    const index=order.indexOf(6);
    if(index>4)[order[4],order[index]]=[order[index],order[4]];
    order.forEach((slot,i)=>{
      const p=s.actors[slot], [x,y]=seats[i];
      if(p.placed)return;
      move(p,p.x+(x-p.x)*k,p.y+(y-p.y)*k);
      if(abs(x-p.x)<3){
        p.dir=x>400?-1:1;
        p.roll*=.82;
      }
    });
  }
  // 集合後の手直し。画面の左・右にある場合も鼻先ではなく体の中心を指の下に置く。
  function place(s,i,x,y,turn=false){
    if(!s.finished||!Number.isInteger(i)||!s.actors[i]||!Number.isFinite(x)||!Number.isFinite(y))return false;
    const a=s.actors[i];
    if(turn)a.dir*=-1;
    else{
      const margin=a.w*.51;
      a.x=bound(x,margin,W-margin);a.y=bound(y,i===6?500:115,845);
    }
    a.placed=true;a.roll=0;
    return true;
  }
  function pose(s){
    return s.actors.map((a,i)=>{
      const t=s.i/Hz,walk=a.id==='fugaku';
      const h=walk?0:sin(t*(i?2.86:4.5)+i*1.031)*10;
      const lift=walk||a.rank<0?0:Math.max(0,1-(s.i-a.joined)/35);
      return [round(a.x),round(a.y+h-46*sin(lift*3.14159)),a.dir,round(a.roll*100),round((t*(i?8:14)+i*2.31)%6.283*100),
        round(a.step*.045%6.283*100)];
    });
  }
  // 一時停止中の一枚だけを手直し。行進の軌跡や、ほかの竜の翼の位相は変えない。
  function adjust(poses,i,x,y,turn=false){
    if(!Number.isInteger(i)||!cast[i]||!poses?.[i]||!Number.isFinite(x)||!Number.isFinite(y))return false;
    const row=poses[i];
    if(turn)row[2]*=-1;
    else{
      const margin=cast[i][3]*.51;
      row[0]=round(bound(x,margin,W-margin));
      row[1]=round(bound(y,i===6?500:115,845));
    }
    return true;
  }
  function count(poses){
    const clear=[];
    // 鼻先と目がほかの竜で隠れていないかを判定。
    for(let i=0;i<n;i++){
      const [x,y,d]=poses[i],fx=x+.26*d*cast[i][3];
      if(fx<24||fx>W-24||y<54||y>H-53)continue;
      if(!poses.some(([u,v],j)=>j!==i&&(v>y||v===y&&j>i)&&hypot((fx-u)/(.44*cast[j][3]),(y-v)/61)<1))clear.push(i);
    }
    return clear;
  }
  function read(raw){
    if(raw?.v!==1||!Array.isArray(raw.poses)||raw.poses.length!==n||!Array.isArray(raw.heads)||
       raw.heads.length!==n||raw.heads[0]!==0||ids.some((_,i)=>!raw.heads.includes(i)))return null;
    const poses=[];
    for(const row of raw.poses){
      if(!Array.isArray(row)||row.length!==6||!Array.from(row).every(Number.isInteger))return null;
      const [x,y,d,r,u,v]=row;
      if(x<68||x>732||y<30||y>900||abs(d)!==1||abs(r)>31||u<0||u>629||v<0||v>629)return null;
      poses.push(row.slice());
    }
    if(count(poses).length!==n)return null;
    return {v:1,heads:raw.heads.slice(),poses};
  }
  root.StableParade={cast,ids,W,H,Hz,create,aim,advance,formation,place,pose,adjust,count,read};
})(window);
