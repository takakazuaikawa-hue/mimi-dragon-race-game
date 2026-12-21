// ミミの絵地図の水路。単位は見開きの原画上の座標。実際のダコン湖には立ち入らない。
// 決戦・所持金・日数とは独立。モデルは時刻を読まず、物理は1/120秒刻みで進める。
(function(root){
  'use strict';
  const W=1672,H=941,dt=1/120;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const span=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const point=(x,y)=>({x,y});
  const start=point(697,647),dock=point(991,652);
  const stream=[[553,687],[458,629],[317,590],[224,536],[107,434],[128,328],[213,262],[298,246]];
  const fish=stream.map(([x,y])=>point(x,y));
  const wing=point(1184,416);
  const extras=[
    {x:449,y:177,look:point(460,119),name:'木漏れ日の泉',hint:'北西の滝のそば。二本の柱の下をのぞいてみて',line:'上には葉っぱ。水の中には、木漏れ日の星空！'},
    {x:1308,y:214,look:point(1292,156),name:'滝裏の小窓',hint:'東の滝のそば。弓の形の石窓が三つ',line:'あっ、真ん中の窓に、虹がかかってます！'},
    {x:1400,y:666,look:point(1364,714),name:'花のゆりかご',hint:'東の石橋の南。白い花が浮かぶ浅瀬',line:'雨つぶの中に、あの大きな竜がふたりとも！'}
  ];
  // 低い桟道は波に乗って越えられる。門と祭壇は絵の中でも通さない。
  const features=[
    [836,726,836,365,36,20],[706,803,969,803,23,16],
    [645,463,935,463,22,28],[707,423,706,353,21,37],[624,264,624,345,25,42],
    [1011,508,1013,532,21,30],[734,700,736,721,16,42],[943,696,943,717,16,42],
    [839,39,837,245,174,160],[609,222,1060,222,73,155],[725,287,928,295,69,150],
    [659,860,1003,852,57,100],[742,840,944,941,78,100],
    [207,413,328,406,88,87],[342,409,440,430,16,18],
    [310,336,436,290,14,16],[436,290,299,225,18,18],
    [243,385,186,352,32,72],[408,684,443,670,22,12],
    [1317,490,1372,422,69,80],[1374,422,1450,371,63,80],[1280,298,1310,295,37,68],
    [1114,414,1310,442,21,20],[1161,401,1161,436,14,23],[1193,653,1231,684,32,20],
    [1275,143,1318,149,49,86],[460,114,475,125,40,63],
    [21,46,74,218,95,160],[118,66,181,140,58,138],[0,308,47,282,62,143],
    [28,575,140,670,67,150],[54,720,334,922,109,160],
    [1534,5,1672,225,93,150],[1672,214,1638,574,82,130],
    [1604,581,1463,885,77,149],[1458,898,1159,935,77,135]
  ].map(([x,y,x2,y2,r,h])=>({x,y,dx:x2-x,dy:y2-y,r:h>=100?r*.88:h>48?r*.73:r*.65,h,n:(x2-x)**2+(y2-y)**2}));
  const curls=[
    // 水の流れ。その向きのまま乗るか、渦の外を回るか。
    [495,684,147,-88,-46],[324,585,109,-96,-53],[145,490,94,-39,-94],
    [464,339,115,50,56],[536,528,145,85,48],[710,583,127,126,-4],
    [1055,609,122,101,19],[1188,511,94,18,102],[1111,330,95,33,-79],
    [1192,202,118,84,14],[1527,392,97,-3,100],[1293,646,126,-92,10],[1040,741,101,-70,24]
  ];
  function flow(x,y){
    let a=0,b=0;
    for(const [cx,cy,r,vx,vy] of curls){
      const k=1-((x-cx)**2+(y-cy)**2)/(r*r);
      if(k>0){a+=vx*k*k;b+=vy*k*k}
    }
    return [a,b];
  }
  // 狭い岩場では指の示した水面まで通れる航路を探す。細い橋は舟が下をくぐる。
  // 目的の青い輪だけは、橋の上へ跳ぶと手帖に写る。
  const banks=features.filter(b=>b.h>48);
  function open(x,y,pad){
    for(const b of banks){
      const t=clamp(((x-b.x)*b.dx+(y-b.y)*b.dy)/b.n,0,1);
      if((x-b.x-t*b.dx)**2+(y-b.y-t*b.dy)**2<(b.r+pad)**2)return false;
    }
    return true;
  }
  let grid;
  function route(s,x,y){
    x=clamp(x,52,W-62);y=clamp(y,87,832);
    const clear=(a,b,c,d)=>{
      const n=Math.ceil(Math.hypot(c-a,d-b)/10)||1;
      for(let i=1;i<=n;i++)if(!open(a+(c-a)*i/n,b+(d-b)*i/n,8))return false;
      return true;
    };
    if(clear(s.x,s.y,x,y))return [[x,y]];
    const cols=65,rows=32,size=cols*rows;
    const X=i=>55+(i%cols)*24,Y=i=>88+Math.floor(i/cols)*24;
    if(!grid)grid=Array.from({length:size},(_,i)=>open(X(i),Y(i),18));
    const parent=new Int16Array(size).fill(-1),q=[];
    let first=-1,best=Infinity;
    for(let i=0;i<size;i++)if(grid[i]){
      const d=(s.x-X(i))**2+(s.y-Y(i))**2;
      if(d<best){best=d;first=i}
    }
    parent[first]=first;q.push(first);
    let end=first;best=Infinity;
    for(let k=0;k<q.length;k++){
      const i=q[k],d=(x-X(i))**2+(y-Y(i))**2;
      if(d<best){best=d;end=i;if(d<144)break}
      for(const j of [i+1,i-1,i+cols,i-cols,i+cols+1,i+cols-1,i-cols+1,i-cols-1]){
        if(!grid[j]||parent[j]!==-1||Math.abs(X(i)-X(j))>24)continue;
        parent[j]=i;q.push(j);
      }
    }
    const path=[];
    for(let j=end;j!==first;j=parent[j])path.unshift([X(j),Y(j)]);
    if(clear(X(end),Y(end),x,y))path.push([x,y]);
    const out=[];let a=s.x,b=s.y;
    for(let i=0;i<path.length;i++){
      let j=path.length-1;
      while(j>i&&!clear(a,b,...path[j]))j--;
      [a,b]=path[j];out.push(path[j]);i=j;
    }
    return out;
  }
  function contacts(s){
    let struck=false,barrier=false;
    for(let pass=0;pass<2;pass++)for(const b of features){
      if(s.z>b.h||b.h<=48)continue;
      const t=clamp(((s.x-b.x)*b.dx+(s.y-b.y)*b.dy)/b.n,0,1);
      const dx=s.x-b.x-t*b.dx,dy=s.y-b.y-t*b.dy;
      const d=Math.hypot(dx,dy);
      if(d>=b.r+7)continue;
      const nx=d>1e-6?dx/d:b.dy?1:0,ny=d>1e-6?dy/d:b.dy?0:1;
      s.x+=nx*(b.r+7-d);s.y+=ny*(b.r+7-d);
      const v=s.vx*nx+s.vy*ny;
      if(v<0){
        const tangent=nx*s.vy-ny*s.vx;
        const slip=Math.sign(tangent||1)*Math.max(0,-v*.7-Math.abs(tangent));
        s.vx-=nx*v*1.04+ny*slip;s.vy+=nx*slip-ny*v*1.04;
        if(s.z<=0)barrier=true;
        if(v< -54)struck=true;
      }
    }
    s.x=clamp(s.x,50,W-60);s.y=clamp(s.y,85,834);
    return {struck,barrier};
  }
  const rootData=()=>({v:1,x:start.x,y:start.y,angle:2.93,fish:0,shoal:0,wing:false,order:'',extras:0,trail:[],springs:0,leaps:0,finished:false});
  function restore(a){
    const b=rootData();
    if(a?.v!==1)return b;
    if(Number.isFinite(a.x)&&Number.isFinite(a.y)&&a.x>=50&&a.x<W-50&&a.y>=80&&a.y<840){
      b.x=a.x;b.y=a.y;b.angle=Number.isFinite(a.angle)?a.angle:2.93;
    }
    const num=(x,max)=>Number.isInteger(x)?clamp(x,0,max):0;
    b.extras=num(a.extras,7);b.fish=num(a.fish,fish.length);b.wing=a.wing===true;
    b.springs=num(a.springs,9999);b.leaps=num(a.leaps,9999);
    b.shoal=Math.min(b.fish,num(a.shoal,fish.length));
    const west=b.fish===fish.length;
    b.order=west&&b.wing?(a.order==='ew'?'ew':'we'):west?'w':b.wing?'e':'';
    b.finished=b.order.length===2&&a.finished===true;
    if(Array.isArray(a.trail)){
      b.trail=a.trail.slice(0,450).filter(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=W&&p[1]>=0&&p[1]<=H&&p[2]>=0&&p[2]<=128).map(p=>p.map(Math.round));
    }
    return b;
  }
  function create(record){
    const a=restore(record);
    const s={...a,vx:0,vy:0,z:0,vz:0,t:0,charge:0,chain:0,school:0,boost:0,stuck:0,bank:0,near:0,
      cooldown:0,since:0,wet:0,fishNear:false,behind:false,frames:[],events:[],lastX:a.x,lastY:a.y};
    contacts(s);
    s.poro={x:s.x-40*Math.cos(s.angle),y:s.y-40*Math.sin(s.angle),z:0,angle:s.angle};
    if(!s.trail.length)s.trail.push([Math.round(s.x),Math.round(s.y),0]);
    return s;
  }
  function save(s){
    const b=restore(s);
    // 途中の保存は着水した位置から。橋にめり込んだ状態で再開させない。
    b.x=s.lastX;b.y=s.lastY;
    return b;
  }
  const both=s=>s.order.length===2;
  function target(s,choice){
    if(both(s))return dock;
    if(s.wing)return fish[s.fish];
    if(s.fish===fish.length)return wing;
    if(choice==='e')return wing;
    if(choice==='w')return fish[s.fish];
    return s.x>882?wing:fish[s.fish];
  }
  function record(s,force=false){
    const [x,y,z]=s.trail.at(-1);
    if(!force&&Math.hypot(x-s.x,y-s.y,z-s.z)<23)return;
    if(s.trail.length>=450)s.trail=s.trail.filter((p,i)=>!(i%2)||i>400);
    s.trail.push([Math.round(s.x),Math.round(s.y),Math.round(s.z)]);
  }
  function leap(s,ux,uy){
    if(s.finished||s.z>0||s.cooldown>0)return false;
    const speed=Math.hypot(s.vx,s.vy);
    const strong=s.charge>=.43;
    const angle=Math.hypot(ux,uy)>.25?Math.atan2(uy,ux):speed>36?Math.atan2(s.vy,s.vx):s.angle;
    const kick=strong?Math.max(325,speed):Math.max(218,speed);
    s.vx=Math.cos(angle)*kick;s.vy=Math.sin(angle)*kick;
    s.vz=strong?335:272;s.z=.01;s.charge=0;s.boost=strong?1.12:.45;s.cooldown=.79;
    s.leaps++;if(strong)s.springs++;
    s.events.push(strong?'spring':'leap');return true;
  }
  // 絵地図の下見と紙舟で同じ操舵を使う。急な折り返しでは船首が向くまで減速。
  function steer(s,via){
    while(via.length){
      const dx=via[0][0]-s.x,dy=via[0][1]-s.y;
      const distance=Math.hypot(dx,dy);
      if(distance<(via.length===1?23:36)){via.shift();continue}
      const turn=Math.abs(span(s.angle,Math.atan2(dy,dx)));
      const scale=(turn>1.2?.24:turn>.65?.58:1)/distance;
      return [dx*scale,dy*scale];
    }
    return [0,0];
  }
  // 指を離した時にだけ、今いる場所から慣性を含めて試走。手動のジャンプや岩場の自動迂回は予告しない。
  function traceCourse(state,points){
    const copy={...state,poro:{...state.poro},events:[],frames:state.frames.slice(),trail:state.trail.slice()};
    const route=points.slice(),path=[[copy.x,copy.y]],caught=[];
    let stalled=false,coast=0;
    for(let i=0;i<12/dt;i++){
      const [x,y]=steer(copy,route);
      if(!route.length&&(coast+=dt)>.42)break;
      const before=copy.fish;
      step(copy,x,y);
      if(i%12===0)path.push([copy.x,copy.y]);
      if(copy.fish!==before)caught.push(before);
      if(copy.events.includes('bank')){stalled=true;break}
      if(copy.finished||copy.events.includes('west')||copy.events.includes('east'))break;
      copy.events.length=0;
    }
    path.push([copy.x,copy.y]);
    return {path,caught,stalled,shoal:copy.shoal,finished:copy.finished};
  }
  function step(s,ax=0,ay=0,detour=false){
    if(s.finished)return;
    s.t+=dt;s.since+=dt;
    const strength=Math.min(1,Math.hypot(ax,ay)),drive=strength>.03,air=s.z>0;
    s.cooldown=Math.max(0,s.cooldown-dt);s.boost=Math.max(0,s.boost-dt);
    const [fx,fy]=flow(s.x,s.y);
    const speed=Math.hypot(s.vx,s.vy);
    const input=drive?Math.atan2(ay,ax):s.angle;
    const heading=drive?input:speed>24?Math.atan2(s.vy,s.vx):s.angle;
    const turn=span(s.angle,heading);
    s.angle+=clamp(turn,-.1,.1)*(air?.53:1);
    s.bank+=(clamp(turn*1.45,-1,1)-s.bank)*.092;
    if(!air){
      const k=drive?8.7:11;
      const v=strength*(191+79*s.boost+26*s.charge);
      const water=drive?.46:0;
      s.vx+=(Math.cos(s.angle)*v+fx*water-s.vx)*k*dt;
      s.vy+=(Math.sin(s.angle)*v+fy*water-s.vy)*k*dt;
      if(speed>95&&drive&&dist(s.poro,s)<93){
        const prev=s.charge;
        s.charge=Math.min(1,s.charge+dt*(s.chain>0?2.4:1.2));
        if(prev<.43&&s.charge>=.43)s.events.push('ready');
      }else if(!drive)s.charge=Math.max(0,s.charge-dt*.43);
    }else{
      if(drive){
        const v=Math.max(200,speed);
        s.vx+=(Math.cos(input)*v-s.vx)*dt*1.93;
        s.vy+=(Math.sin(input)*v-s.vy)*dt*1.93;
      }
      s.vz-=1010*dt;s.z+=s.vz*dt;
      if(s.z<=0){s.z=s.vz=0;s.events.push('land');s.wet=.56}
    }
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    const hit=contacts(s);
    s.stuck=hit.barrier?s.stuck+dt:Math.max(0,s.stuck-2*dt);
    if(s.stuck>.27){s.events.push('bank');s.stuck=-1.55}
    if(hit.struck&&s.wet<=0){s.wet=.5;s.events.push('rock')}
    s.wet=Math.max(0,s.wet-dt);
    if(s.z===0){s.lastX=s.x;s.lastY=s.y}
    // ポロは舟の引き波を追う。曲がり角や離水も、少し遅れて同じ線を通る。
    if(speed>22||air){
      s.frames.push({x:s.x,y:s.y,z:s.z,angle:s.angle});
      if(s.frames.length>27)s.frames.shift();
    }
    const p=s.poro,lead=s.frames[0];
    if(lead){
      p.x+=(lead.x-p.x)*.19;p.y+=(lead.y-p.y)*.19;
      p.angle+=span(p.angle,lead.angle)*.16;
      p.z+=((speed>16||air?lead.z:0)-p.z)*.27;
    }
    if(speed<22&&!air){
      p.x+=(s.x-39*Math.cos(s.angle)-p.x)*dt*2.8;
      p.y+=(s.y-39*Math.sin(s.angle)-p.y)*dt*2.8;
    }
    record(s);
    s.chain=Math.max(0,s.chain-dt);
    if(!detour&&s.fish<fish.length&&dist(s,fish[s.fish])<72){
      s.school=s.chain>0?s.school+1:1;
      s.shoal=Math.max(s.shoal,s.school);
      s.fish++;s.chain=2;s.since=0;
      if(s.fish===fish.length){s.order+='w';s.events.push('west')}else s.events.push('fish');
    }
    const near=dist(s,wing);
    if(!detour&&!s.wing&&near<106&&!s.fishNear){s.fishNear=true;s.events.push('bridge')}
    if(near>158)s.fishNear=false;
    if(!detour&&!s.wing&&near<92&&s.z>=18){
      s.wing=true;s.order+='e';s.since=0;s.events.push('east');
    }
    extras.forEach((pt,i)=>{
      if((s.extras&(1<<i))===0&&dist(s,pt)<54){
        s.extras|=1<<i;s.events.push('secret'+i);
      }
    });
    if(!detour&&both(s)&&dist(s,dock)<78&&s.z===0&&dist(s.poro,dock)<88){
      s.finished=true;record(s,true);s.events.push('finish');
    }
  }
  root.RondoWake={W,H,dt,start,dock,fish,wing,extras,features,curls,clamp,span,dist,flow,restore,create,save,leap,step,both,target,route,steer,traceCourse};
})(window);
