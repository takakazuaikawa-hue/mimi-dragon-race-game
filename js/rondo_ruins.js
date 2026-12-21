// ロンド元宮・手帖の探索。島から持ち込むのは取材記録だけ。
// run は画面の生存中だけ保持する。帰還・失敗・再起動で途中階を再現しない。
(function(root){
  'use strict';
  const W=9,H=13,N=W*H,at=(x,y)=>y*W+x,X=i=>i%W,Y=i=>Math.floor(i/W);
  const start=at(4,11),doorL=at(1,0),doorR=at(7,0),altar=at(4,0),last=5;
  const range=(a,b)=>Math.abs(X(a)-X(b))+Math.abs(Y(a)-Y(b));
  const neighbors=Array.from({length:N},(_,i)=>[i-W,i-1,i+1,i+W].filter(j=>j>=0&&j<N&&range(i,j)===1));
  const adjacent=i=>neighbors[i]||[];
  const rooms={
    yard:['風の中庭','彫りものの先へ'],fern:['羊歯の古庭','茂みで影をまく'],belfry:['崩れた鐘楼','鐘で石竜を止める'],
    pool:['滝裏の船着き場','舟と風の仕掛け'],stands:['石の観覧席','特等席で取材'],wing:['渡り鳥の塔','上昇気流に乗る'],
    run:['残響の走路','門まで短距離走'],well:['日の差す縦穴','光の中で一休み'],vault:['双翼の間','壁画の扉']
  };
  const finds=[
    ['石段の小さな足あと','大人の足あとから、ちょっとずつはみ出してる。ぴょん、ぴょんって。'],
    ['木の実の殻','応援に夢中で、食べるのを忘れたのかな。……ひとつだけ、割ってないんです。'],
    ['すり減った鐘の縁','ここだけ、手を掛けたみたいにつるつるです。何回、スタートを知らせたんでしょう？'],
    ['水に浮かぶ葉','ポロがくしゃみをしたら、葉っぱが二枚、一斉に走りだしました！'],
    ['小さな特等席','前の人の肩と肩の間。しゃがんだら、きれいに走路が見えました。'],
    ['風切り羽のかたち','石に刻んだ翼の先が、風の吹く方を指してます！'],
    ['二筋のすり跡','カーブで外から抜く方の道も、こんなにすり減ってるんです。'],
    ['二つの影','ひとりで立つと半分。ポロもこっち！　……翼の影、つながりました！'],
    ['折り返す足あと','門の先の足あと、くるっと向きを変えて、またスタートの方へ。']
  ];
  const gifts={
    plume:['渡り羽','ポロが一度に４歩先まで飛べる'],
    breeze:['風車の留め具','歩いて風が戻るまでが２歩短くなる'],
    shell:['貝の胸飾り','部屋ごとに一度、転倒を防ぐ'],
    pack:['果実袋','体力の上限と現在値を２増やす'],
    moss:['苔の靴','崩れた足場を歩いても落ちない'],
    bell:['風鈴','ポロで飛ぶたび石竜と影が２歩止まる'],
    lens:['水晶レンズ','取材すると風が全快、体力も１回復'],
    echo:['返しの翼','ポロで青い風を拾うと、次の飛行は風を使わない'],
    apple:['熟れた木の実','いま体力を３回復する'],
    swift:['疾走の鈴','石竜の通過した跡を踏むと風が１増える'],
    lamp:['夜光石','霧が届くまで毎階８歩ぶんの余裕']
  };
  function random(seed){
    let n=seed>>>0;
    return ()=>{n=(n+0x6d2b79f5)>>>0;let x=n;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return ((x^x>>>14)>>>0)/4294967296};
  }
  function shuffle(a,r){
    for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
    return a;
  }
  const stats=raw=>{
    const clean=(x,cap=999999)=>Number.isInteger(x)&&x>0?Math.min(x,cap):0;
    const paper=scorecard(raw?.paper),gale=scorecard(raw?.gale);
    return {...(paper?{paper}:{}),...(gale?{gale}:{}),attempts:clean(raw?.attempts),clears:clean(raw?.clears),deepest:clean(raw?.deepest,last),
      notes:clean(raw?.notes,511),fastest:clean(raw?.fastest),record:clean(raw?.record,63),best:clean(raw?.best,9),night:clean(raw?.night),nightBest:clean(raw?.nightBest),rides:clean(raw?.rides)};
  };
  const count=n=>n.toString(2).replaceAll('0','').length;
  const open=(s,i)=>i>=0&&i<N&&s.floor[i]!=='#'&&s.floor[i]!=='~'&&s.floor[i]!=='=';
  function path(s,from,to){
    if(!open(s,to))return [];
    const par=new Int16Array(N).fill(-1),q=[from];
    par[from]=from;
    for(let k=0;k<q.length;k++){
      const a=q[k];if(a===to)break;
      for(const n of adjacent(a))if(par[n]<0&&open(s,n)){q.push(n);par[n]=a}
    }
    if(par[to]===-1)return [];
    const result=[];
    for(let i=to;i!==from;i=par[i])result.push(i);
    return result.reverse();
  }
  // 手で構成した高低差と抜け道に、遠征ごとの地形を刻む。地上だけで行ける道も残す。
  function layout(seed,depth,kind){
    const r=random(seed^Math.imul(depth,0x41c64e6d)^Object.keys(rooms).indexOf(kind)*197);
    const mirror=r()>.5;
    const m=x=>mirror?8-x:x;
    const a=(x,y)=>at(m(x),y);
    const final=kind==='vault',doors=final?[altar]:[doorL,doorR];
    const floor=Array.from({length:N},(_,i)=>Y(i)===0||Y(i)===12?'#':'.');
    const height=new Float32Array(N);
    const row=(y,x0,x1,t)=>{for(let x=x0;x<=x1;x++)floor[a(x,y)]=t};
    const fixed=new Set([start,...doors,at(4,10),at(4,9),at(1,1),at(7,1),at(4,1)]);
    const s={depth,kind,doors,floor,height,mirror,markers:{},rails:[],bridges:[],pressed:0,turn:0,clock:0,previous:[],slip:[],frost:0,broken:[],player:start,sky:[],gem:[],left:false};
    const mark=(i,name)=>{s.markers[i]=name;fixed.add(i);floor[i]='.'};
    for(const i of doors)mark(i,'door');
    const core=kind==='yard'?a(4,7):final?a(1,4):a(2+(r()*2|0),4+(r()*4|0));
    mark(core,'sun');s.gem.push(core);
    if(final){mark(a(7,7),'sun');s.gem.push(a(7,7))}
    if(kind==='belfry'||kind==='well'||final){
      const y=final?3:6;
      row(y,0,8,'~');
      for(const x of [3,4,5]){const i=a(x,y);floor[i]='=';s.bridges.push(i);fixed.add(i)}
      s.lever=a(6,y-1);mark(s.lever,'windmill');
      // 屋根の上はポロだけが届く。手前の縁から飛ばして橋を下ろす。
      row(y-1,6,6,'#');
      for(let x=0;x<W;x++)for(let j=1;j<y;j++)height[at(x,j)]=.28;
      if(Y(core)===y||core===s.lever){s.gem[0]=a(2,y+2);delete s.markers[core];mark(s.gem[0],'sun')}
    }else if(kind==='stands'){
      for(let j=1;j<11;j++)for(let x=0;x<3;x++)height[a(x,j)]=.14*(3-x);
      for(const y of [3,6,9])row(y,0,1,'#');
    }else if(kind==='pool'){
      for(let y=3;y<10;y++)for(const x of [0,1,7,8])floor[a(x,y)]='~';
      mark(a(6,6),'basin');
    }else if(kind==='run'){
      row(4,3,6,'#');row(8,1,4,'#');
    }else if(kind==='wing'){
      for(let i=0;i<4;i++)row(i+4,i+1,i+2,'~');
    }
    for(const i of fixed)if(i!==s.lever&&!s.bridges.includes(i))floor[i]='.';
    const trial={...s,floor:floor.slice()};
    for(const i of s.bridges)trial.floor[i]='.';
    const must=[...s.gem,...doors,...(kind==='pool'?[a(6,6)]:[]),...(s.bridges.length?[s.bridges[1],...s.bridges.map(j=>j+W)]:[])];
    const visited=new Int16Array(N),queue=new Int16Array(N);
    let visit=0;
    const viable=()=>{
      queue[0]=start;visited[start]=++visit;
      let len=1;
      for(let n=0;n<len;n++)for(const j of neighbors[queue[n]]){
        if(visited[j]!==visit&&open(trial,j)){visited[j]=visit;queue[len++]=j}
      }
      return must.every(i=>visited[i]===visit);
    };
    const spots=shuffle(Array.from({length:N},(_,i)=>i).filter(i=>Y(i)>=1&&Y(i)<=11&&!fixed.has(i)&&floor[i]==='.'),r);
    let left=kind==='yard'?9:kind==='fern'?19:13;
    for(const i of spots){
      if(!left)break;
      if(kind==='yard'&&Math.abs(X(i)-4)<2&&Y(i)>=5)continue;
      if(s.bridges.some(j=>range(j,i)<2))continue;
      trial.floor[i]=r()<.35?'~':'#';
      if(!viable()){trial.floor[i]='.';continue}
      floor[i]=trial.floor[i];left--;
    }
    if(!viable())throw Error('元宮の設計に通れない区画 '+kind);
    for(let i=0;i<N;i++)if(visited[i]!==visit&&floor[i]==='.')floor[i]='#';
    const pool=shuffle(spots.filter(i=>floor[i]==='.'&&visited[i]===visit&&range(i,start)>2),r);
    const place=(type,fn=()=>true)=>{
      const n=pool.findIndex(fn);if(n<0)return;
      const i=pool.splice(n,1)[0];mark(i,type);return i;
    };
    place('note',i=>X(i)===0||X(i)===8||Y(i)===1)??place('note');
    place('fruit',i=>X(i)<3||X(i)>5);
    if(kind==='fern')place('fruit');
    place('gust');place('gust');
    if(kind==='wing'||kind==='belfry'||final)place('gust',i=>Y(i)>6);
    // 本筋から少し外れた場所に、地形を生かせる足場を残す。
    const site=(name,fn)=>{
      const i=pool.find(j=>fn(j)&&range(j,start)>2);
      if(i===undefined)return;
      pool.splice(pool.indexOf(i),1);s.features[i]=name;
    };
    s.features={};
    if(kind==='fern'){
      for(const y of [9,6,3])site('bush',i=>Math.abs(Y(i)-y)<=1&&X(i)>0&&X(i)<8);
    }else if(kind==='stands'){
      const high=i=>height[i]>0;
      site('seat',i=>high(i)&&Y(i)>=6);
      site('seat',i=>high(i)&&Y(i)<6);
    }else if(kind==='well'){
      site('light',i=>Y(i)===7);
      site('light',i=>Y(i)<5);
    }else if(kind==='wing'){
      const up=x=>Array.from({length:11},(_,j)=>a(x,11-j));
      s.currents=[up(3),up(6)];
    }
    if(depth>1){
      for(let n=0;n<Math.min(3+depth,9);n++){
        const i=pool.pop();if(i!==undefined)floor[i]='!';
      }
    }
    const lanes=shuffle([2,3,4,5,6,7,8,9].filter(y=>!s.bridges.includes(at(4,y))),r);
    if(kind==='yard')lanes.unshift(5);
    const size=kind==='yard'?1:kind==='run'||final?4:depth>2?3:2;
    for(let n=0;n<size;n++){
      const across=n!==1&&n!==3;
      const line=across?lanes.shift():n===1?m(2):m(6);
      s.rails.push({across,line,cycle:kind==='yard'?6:final?4:5,phase:kind==='yard'?1:Math.floor(r()*4),reverse:r()>.5});
    }
    if(kind==='run'){
      // 両端でゴールまでの距離が違うので門ごとに制限歩数を求める。
      s.trails=doors.map(i=>[core,...path(s,core,i)]);
      s.sprint=s.trails.map(line=>Math.max(3,line.length-3));
    }
    s.fog=depth===1?60:kind==='fern'?40:final?44:35;
    const next=depth===1?['belfry','pool']:depth===2?['stands','wing']:depth===3?['run','well']:['vault','vault'];
    s.next=shuffle(next,r);
    if(depth===2&&r()<.5)s.next[0]='fern';
    return s;
  }
  // 霧港で遊ぶ絵地図。紙舟はミミの動きを読まず、出発時に全行程を決める。
  // 橋は紙の上では最初から線になっている。太陽を全部通って近い方の門へ。
  function boatCourse(s,quick){
    const map={...s,floor:s.floor.slice()};
    for(const i of s.bridges)map.floor[i]='.';
    const courses=[];
    for(const order of s.gem.length===1?[s.gem]:[s.gem,s.gem.slice().reverse()]){
      for(const gate of s.doors){
        const route=[start];
        for(const j of [...order,gate])route.push(...path(map,route.at(-1),j));
        courses.push(route);
      }
    }
    const route=courses.sort((a,b)=>a.length-b.length)[0];
    const marks=[0];
    for(let n=1;marks.at(-1)<route.length-1;n++){
      const jump=(quick?n%3!==1:n%3===0)?2:1;
      marks.push(Math.min(marks.at(-1)+jump,route.length-1));
    }
    return {route,marks,goal:marks.length-1};
  }
  function boatAt(s,turn=s.turn){
    const {route,marks,goal}=s.boat;
    const at=marks[Math.max(0,Math.min(turn,goal))];
    return {i:route[at],at,left:goal-turn};
  }
  // 各層で一度、紙舟のそばでポロを飛ばすと、舟の先の折り目に乗れる。
  function fold(s){
    if(!s.boat||!s.turn||s.sailed)return [];
    const {i,at,left}=boatAt(s);
    if(left<=0||range(s.player,i)>1)return [];
    return s.boat.route.slice(at+1,at+6).filter(j=>j!==s.player&&open(s,j)&&(!s.doors.includes(j)||unlocked(s)));
  }
  function ahead(run){
    return run.sectors.reduce((sum,n)=>sum+n.boat-n.mimi,0);
  }
  function scorecard(value){
    if(!Array.isArray(value)||value.length!==last)return null;
    const rows=[];
    for(const item of value){
      if(!item||typeof item.kind!=='string'||!Object.hasOwn(floors,item.kind)||floors[item.kind]!==rows.length+1||
        !Number.isInteger(item.mimi)||item.mimi<1||item.mimi>9999||!Number.isInteger(item.boat)||item.boat<1||item.boat>N*3)return null;
      rows.push({kind:item.kind,mimi:item.mimi,boat:item.boat,fold:item.fold===true});
    }
    return rows;
  }
  // 手帖の空白から次の取材先を決める。遠征中だけ有効。門は自分で選んで歩く。
  const floors={yard:1,belfry:2,pool:2,stands:3,fern:3,wing:3,run:4,well:4,vault:5};
  const sheetIndex=kind=>Object.keys(rooms).indexOf(kind);
  function create(seed,hard=0,seek=null,match=0){
    const run={seed:seed>>>0,seek:Object.hasOwn(rooms,seek)?seek:null,depth:1,hp:6,max:6,wind:2,charge:0,perks:[],used:{},steps:0,notes:0,perfect:0,kind:'yard',
      hard:Math.min(3,Math.max(0,hard|0)),history:[],phase:'play',event:[],choices:[],feather:false,water:0,rides:0,husk:false};
    if(match===1||match===2){run.match=match;run.sectors=[];run.hard=0;run.seek=null}
    enter(run,'yard');return run;
  }
  function enter(run,kind){
    run.kind=kind;run.history.push(kind);run.room=layout(run.seed,run.depth,kind);
    const s=run.room;
    // 第３層は３部屋に対して門が２つ。調べてきた場所が片方の門の先にある日を選ぶ。
    if(floors[run.seek]===run.depth+1&&!s.next.includes(run.seek))s.next[run.seed&1]=run.seek;
    if(run.match)s.boat=boatCourse(s,run.match===2);
    s.guard=run.perks.includes('shell');s.waterWard=false;s.damage=0;
    s.fog+=run.perks.includes('lamp')?8:0;
    if(run.hard){
      // 夜は下から霧が迫る。上へ逃げる、寄り道を捨てる、追い風で飛び越す、のどれも選べる。
      s.night=true;s.rise=run.depth===1?2:1;
      s.fog=(run.depth===1?9:kind==='vault'?10:5)+(run.perks.includes('lamp')?8:0);
      for(const r of s.rails)r.cycle=Math.max(3,r.cycle-1);
    }
    // 見張りの影はミミの今いる所へ走る。次の足取りを見てからプレイヤーが動く。
    // 石竜の走路へおびき寄せると足を止め、風を残す。
    const far=run.depth>=3||run.hard&&run.depth>1;
    if(far){
      const sites=Object.keys(s.markers).filter(i=>s.markers[i]==='note'||s.markers[i]==='fruit').map(Number);
      const steps=sites.filter(i=>path(s,start,i).length).sort((a,b)=>range(a,start)-range(b,start));
      const first=steps[0]??(s.bridges.length?s.bridges[1]+W:s.gem[0]);
      s.hunters=[{pos:first,sleep:1,trail:[],phase:run.seed%3}];
      if(run.depth===last||run.hard){
        const second=steps.find(i=>range(i,first)>4)??s.gem[0];
        if(first!==second)s.hunters.push({pos:second,sleep:2,trail:[],phase:(1+run.seed)%3});
      }
      s.fast=!!run.hard;
    }
    run.phase='play';run.wind=Math.max(run.hard?0:1,run.wind);
  }
  // 残響の足音は金の太陽から両方の門を目指す。実時間でなく、ミミと同じ１手ずつ進む。
  function echoes(s,turn=s.turn){
    if(!s.trails||s.startAt==null||turn<s.startAt)return [];
    const elapsed=turn-s.startAt;
    return s.trails.map((line,j)=>{
      const limit=s.sprint[j],at=t=>Math.floor(Math.max(0,Math.min(limit,t))*(line.length-1)/limit);
      return {line,from:at(elapsed-1),to:at(elapsed),next:at(elapsed+1),left:limit-elapsed};
    });
  }
  function rails(s,offset=0){
    if(s.frost>offset)return [];
    return s.rails.map(c=>{
      const turn=s.clock+Math.max(0,offset-s.frost);
      const eta=(c.cycle-(turn+c.phase)%c.cycle)%c.cycle;
      const cells=Array.from({length:c.across?9:11},(_,k)=>c.across?at(k,c.line):at(c.line,k+1));
      if(c.reverse)cells.reverse();
      return {...c,cells,eta};
    });
  }
  function pursuit(s,rail=crossing(s)){
    return (s.hunters||[]).map(h=>{
      const asleep=h.sleep>0||s.frost>0;
      const line=asleep?[]:path(s,h.pos,s.rattle>0?s.bait:s.player);
      const sprint=(s.clock+h.phase)%(s.fast?2:4)===0;
      const here=h.pos,cells=asleep?[]:[here,...line.slice(0,sprint?2:1)];
      // 石竜に出会った位置で止まる。その先の床は影の通り道にならない。
      const stop=cells.findIndex(i=>rail.has(i));
      if(stop>=0)cells.length=stop+1;
      return {h,here,to:cells.at(-1)??here,asleep,blocked:stop>=0,trace:cells.slice(1),cells};
    });
  }
  const crossing=s=>new Set(rails(s).filter(c=>!c.eta).flatMap(c=>c.cells));
  function danger(s){
    const rail=crossing(s),red=new Set(rail);
    for(const h of pursuit(s,rail))for(const i of h.cells)if(s.features[i]!=='bush')red.add(i);
    return red;
  }
  // 直前の一手で石竜が巻き起こした風。隣の走路に乗れば、壁も水路も越えられる。
  function streams(s){
    return s.currents?[...s.slip,s.currents[Math.floor(s.turn/3)%2]]:s.slip;
  }
  function tailwind(s){
    const result=new Set(fold(s));
    for(const line of streams(s)){
      const from=line.findIndex(i=>range(i,s.player)<=1);
      if(from===-1)continue;
      for(let k=from;k<line.length;k++){
        const i=line[k];
        if(i!==s.player&&open(s,i))result.add(i);
      }
    }
    return result;
  }
  function mist(s,t=s.turn){
    if(!s.night||t<s.fog)return H;
    return Math.max(1,11-Math.floor((t-s.fog)/s.rise));
  }
  const inMist=(s,i,t=s.turn+1)=>s.night?Y(i)>=mist(s,t):t>=s.fog&&(t-s.fog)%4===0;
  // 双翼の間だけは、まだ誰も太陽を拾っていない時にポロの行き先を選べる。
  // 指示や取り消しには手番を使わない。歩く・待つ間に飛び、合流して飛べば中断。
  function assign(run,i){
    const s=run.room;
    if(run.phase!=='play'||s.kind!=='vault'||!s.gem.includes(i))return false;
    if(s.partner?.target!==i&&(range(s.player,i)<=1||s.gem.some(j=>s.markers[j]!=='sun')))return false;
    s.partner=s.partner?.target===i?null:{target:i,start:s.player,steps:0,duration:Math.max(2,Math.ceil(range(s.player,i)/2))};
    return true;
  }
  // 青い羽根を踏んだ直後の一手だけ。石竜や舟の追い風の記録とは別。
  function links(s){
    return s.spring===s.turn?Object.keys(s.markers).filter(i=>s.markers[i]==='gust').map(Number):[];
  }
  function flight(run,i){
    const s=run.room;
    if(!Number.isInteger(i)||i<0||i>=N||run.phase!=='play'||i===s.player)return false;
    if(s.doors.includes(i)&&!unlocked(s))return false;
    if(links(s).includes(i))return true;
    if((s.slip.length||s.currents||s.boat)&&tailwind(s).has(i))return true;
    if(!run.feather&&run.wind<1&&i!==s.lever)return false;
    const max=run.perks.includes('plume')?4:3;
    if(range(i,s.player)>max)return false;
    return open(s,i)||i===s.lever&&!s.pressed;
  }
  const unlocked=s=>s.gem.every(i=>s.markers[i]!=='sun')&&(!s.bridges.length||s.pressed);
  const featured={
    belfry:['bell','swift'],pool:['shell','pack'],stands:['lens','plume'],wing:['plume','breeze','echo'],
    fern:['moss','pack'],run:['swift','echo','breeze'],well:['lamp','shell']
  };
  function gateName(s,id){
    if(s.kind==='vault')return '壁画の間';
    if(s.depth===last-1)return id?'風の門':'実りの門';
    return rooms[s.next[id]][0];
  }
  const pairs=[
    ['moss','swift','ひびを渡ると風が満ちる'],
    ['bell','shell','貝で防ぐと石竜と影が４歩止まる'],
    ['pack','lens','取材で体力をさらに２回復'],
    ['breeze','plume','歩いて風を取り戻すと次の飛行が無料']
  ];
  function pair(run,id){
    const link=pairs.find(a=>a[0]===id||a[1]===id);
    if(!link)return null;
    const other=link[link[0]===id?1:0];
    return run.perks.includes(other)?{id:other,effect:link[2]}:null;
  }
  function preview(run,id){
    const next=run.room.next[id];
    if(!next)return [];
    const plan=featured[next]||(id?['breeze','plume','echo','swift']:['pack','shell','lens','moss']);
    const r=random(run.seed^run.depth*0x2555^id*0xfeda);
    const list=shuffle(Object.keys(gifts).filter(k=>!run.perks.includes(k)&&k!=='apple'),r);
    const selected=plan.find(k=>list.includes(k));
    if(selected)list.unshift(list.splice(list.indexOf(selected),1)[0]);
    if((next==='fern'&&run.hp<run.max)||run.hp<=2)list.splice(1,0,'apple');
    // 門の予告・緊急回復を残し、手持ちと組める一品を同じ抽選順から出す。
    if(!run.match){
      const j=list.findIndex(k=>pair(run,k));
      if(j>=3)list.splice(2,0,list.splice(j,1)[0]);
    }
    return list.slice(0,3);
  }
  function choices(run){
    const id=run.room.doors.indexOf(run.room.player);
    run.choices=preview(run,id);run.next=run.room.next[id];run.phase='choose';
    if(run.depth===last-1){
      if(id){run.wind=3;run.event.push('refill')}
      else{run.hp=Math.min(run.max,run.hp+2);run.event.push('rest')}
    }
  }
  function guardCount(s){return Number(!!s.guard)+Number(!!s.waterWard)}
  function waterPrize(run,n,bonus){
    const s=run.room;
    if(run.phase!=='play'||s.markers[s.player]!=='basin')return false;
    delete s.markers[s.player];
    run.wind=3;run.water=n;
    s.waterWard=true;
    if(bonus){
      if(run.hp===run.max)run.feather=true;
      else run.hp=Math.min(run.max,run.hp+2);
    }
    return true;
  }
  const windSteps=run=>Math.max(1,(run.perks.includes('breeze')?3:5)-run.charge);
  function take(run,id){
    if(run.phase!=='choose'||!run.choices.includes(id))return false;
    if(id==='apple')run.hp=Math.min(run.max,run.hp+3);
    else{
      run.perks.push(id);
      if(id==='pack'){run.hp+=2;run.max+=2}
    }
    run.depth++;run.choices=[];run.event=[];
    enter(run,run.next);return true;
  }
  // ミミの下見。出発の一歩をずらして、同じ道がどの瞬間に石竜と重なるかを比べる。
  // 判定を別に書かず、実際の１手をコピー上で実行。最初に立ち止まる場所より先は未確定。
  function fork(run){
    const s=run.room;
    return {...run,used:{...run.used},perks:run.perks.slice(),history:run.history.slice(),choices:run.choices.slice(),room:{...s,markers:{...s.markers},floor:s.floor.slice(),features:{...s.features},
      hunters:s.hunters?.map(h=>({...h})),partner:s.partner?{...s.partner}:null}};
  }
  // 振り返り用に、一歩で体力の減少を防げた直近の局面を探す。
  // 霧が広がり切ると最後の一歩を変えても間に合わない場合がある。
  const hurt=events=>events.some(e=>e==='mist'||e==='hit'||e==='crack');
  function turningPoint(frames){
    for(let k=frames.length-1;k>=0;k--){
      const {run,events}=frames[k];
      if(!hurt(events))continue;
      const s=run.room;
      for(const fly of [false,true]){
        const cells=fly?Array.from({length:N},(_,j)=>j):[...adjacent(s.player),s.player];
        for(const i of cells){
          if(fly&&!flight(run,i))continue;
          const trial=fork(run);
          if(move(trial,i,fly)&&!hurt(trial.event))return k;
        }
      }
    }
    return Math.max(0,frames.length-1);
  }
  function survey(run,route,delay=0,flights=[],launch=false){
    const s=run.room,copy=fork(run);
    const r=copy.room,steps=[],holds=Math.max(0,Math.min(4,delay|0));
    const result={steps,danger:null,guard:null,stop:null};
    for(let j=-holds;j<route.length;j++){
      const i=j<0?s.player:route[j];
      const fly=j>=0&&flights.includes(j);
      if(!move(copy,i,fly)){result.stop=fly?'grounded':'block';break}
      const events=copy.event,damage=events.find(e=>['crack','hit','mist'].includes(e));
      const step={i,turn:steps.length+1,wait:j<0,fly,events};
      steps.push(step);
      if(events.includes('guard')&&!result.guard)result.guard=step;
      if(damage){
        result.danger={...step,cause:damage==='hit'&&events.includes('chased')?'shadow':damage};
        break;
      }
      if(copy.phase!=='play'||r.markers[i]==='basin'||['seat','light'].includes(r.features[i])||
         events.some(e=>['note','witness','bathe','unlocked','partner','bridge'].includes(e))){
        result.stop='pause';break;
      }
    }
    if(copy.event?.some(e=>e==='sprint'||e==='behind')&&steps.length)result.margin=copy.margin;
    result.wind=copy.wind;
    result.feather=copy.feather;
    if(launch&&!result.stop&&!result.danger){
      // 飛ぶ一歩前の風を使う。下見を始めた瞬間の追い風とは違う。
      const wind=tailwind(r),targets=[];
      for(let i=0;i<N;i++)if(flight(copy,i))targets.push(i);
      result.launch={from:r.player,targets,free:targets.filter(i=>wind.has(i)||links(r).includes(i))};
    }
    return result;
  }
  // 立ち止まる床まで既に引いた線を、飛ぶ一歩に置き換えてみる。
  // 線の外は探さない。道中に拾う羽根、待ち時間、動く舟も踏み切り時点の状態を使う。
  function takeoff(run,steps){
    const at=steps.at(-1);
    if(!at||at.wait)return null;
    const probe=fork(run);
    for(const [k,step] of steps.entries()){
      if(!step.wait&&flight(probe,at.i))return k;
      if(!move(probe,step.i,step.fly))break;
    }
    return null;
  }
  // 目前の石竜だけを利用。予報の習得前でも、走路を見てから二手で追える。
  function chase(run,blocked){
    const s=run.room;
    if(run.phase!=='play'||s.partner||s.frost||s.features[s.player]||s.markers[s.player]==='basin')return [];
    const lanes=rails(s).filter(r=>!r.eta&&r.cells.includes(blocked));
    if(!lanes.length)return [];
    const copy=fork(run);
    if(!move(copy,s.player)||copy.phase!=='play'||copy.room.damage!==s.damage||guardCount(copy.room)!==guardCount(s))return [];
    const options=[];
    for(const r of lanes){
      const line=r.cells.slice(r.cells.indexOf(blocked)+1);
      for(const i of line){
        if(range(i,s.player)<2||!flight(copy,i)||!tailwind(copy.room).has(i))continue;
        const landing=fork(copy);
        if(move(landing,i,true)&&landing.event.includes('ride')&&landing.room.damage===s.damage&&guardCount(landing.room)===guardCount(s))
          options.push({i,across:r.across,reverse:r.reverse});
      }
    }
    return options;
  }
  // セラムを見た手帖から。今は届かず、ここで待てば安全に届く着地点だけを返す。
  function windMap(run){
    const later=new Map(),r=fork(run);
    if(r.room.partner||r.phase!=='play')return later;
    for(let wait=1;wait<=4;wait++){
      const i=r.room.player;
      if(!move(r,i)||r.phase!=='play'||r.room.damage!==run.room.damage||guardCount(r.room)!==guardCount(run.room)||
        r.room.features[i]||r.room.markers[i]==='basin'||r.event.includes('bathe')||r.event.includes('witness'))break;
      for(const to of tailwind(r.room)){
        if(later.has(to)||flight(run,to)||!flight(r,to))continue;
        const test=fork(r);
        if(move(test,to,true)&&test.event.includes('ride')&&test.room.damage===r.room.damage&&guardCount(test.room)===guardCount(r.room))later.set(to,wait);
      }
    }
    return later;
  }
  // 木の実の殻を転がす。投げる一歩も進むので、足元を石竜が走る瞬間には使いにくい。
  function canLure(run,i){
    const s=run.room;
    return run.phase==='play'&&run.husk&&!s.rattle&&s.hunters?.some(h=>!h.sleep)&&!s.frost&&
      Number.isInteger(i)&&i!==s.player&&range(s.player,i)<=6&&open(s,i)&&!s.doors.includes(i);
  }
  function soundPath(run,i){
    if(!canLure(run,i))return null;
    const r=fork(run),s=r.room;
    const lines=s.hunters.map(h=>[h.pos]);
    let risk,blocked=[];
    for(let k=0;k<3;k++){
      if(!move(r,s.player,false,k===0?i:-1))break;
      for(const [j,h] of s.hunters.entries()){
        if(lines[j].at(-1)!==h.pos)lines[j].push(h.pos);
        if(h.sleep===4&&r.event.includes('sidestep'))blocked.push(h.pos);
      }
      if(!k)risk=hurt(r.event)?'hurt':r.event.includes('guard')?'guard':null;
      if(!s.rattle||r.phase!=='play')break;
    }
    return {target:i,lines,risk,blocked};
  }
  function move(run,to,fly=false,cast=-1){
    if(run.phase!=='play'||!Number.isInteger(to)||to<0||to>=N)return false;
    const s=run.room,from=s.player;
    if(fly?!flight(run,to):range(from,to)>1||!open(s,to))return false;
    if(s.doors.includes(to)&&!unlocked(s))return false;
    if(cast!==-1){
      if(fly||to!==from||!canLure(run,cast))return false;
      run.husk=false;s.bait=cast;s.rattle=3;
    }
    const event=run.event=cast===-1?[]:['rattle'],has=k=>run.perks.includes(k),maxWind=3;
    const used=id=>{run.used[id]=(run.used[id]||0)+1;event.push('used:'+id)};
    const before=unlocked(s),rail=crossing(s),pursuers=pursuit(s,rail),red=new Set(rail);
    for(const h of pursuers)for(const n of h.cells)red.add(n);
    const railsFrozen=s.frost>0;
    const movePoro=fly&&to===s.lever;
    if(fly&&s.partner){s.partner=null;event.push('recall')}
    const ride=fly&&!movePoro&&tailwind(s).has(to);
    const jump=fly&&!ride&&links(s).includes(to);
    if(fly){
      if(ride){
        event.push('ride');run.rides++;
        if(s.boat&&fold(s).includes(to)){s.sailed=true;event.push('fold')}
      }
      else if(jump)event.push('spring');
      else if(!movePoro){if(run.feather)run.feather=false;else run.wind--;}
      if(!ride&&!jump&&has('plume')&&range(from,to)>3)used('plume');
      event.push('fly');
    }else if(from!==to){
      if(++run.charge>=(has('breeze')?3:5)){
        run.charge=0;
        if(run.wind<maxWind){run.wind++;event.push('wind');if(has('breeze'))used('breeze')}
      }
    }
    if(movePoro){
      s.pressed=1;for(const j of s.bridges)s.floor[j]='.';
      delete s.markers[to];event.push('bridge');
    }else s.player=to;
    run.steps++;s.turn++;
    const pos=s.player,key=s.markers[pos];
    if(key&&key!=='door'&&key!=='basin'){
      delete s.markers[pos];event.push(key);
      if(key==='note'){
        if(s.kind==='fern')run.husk=true;
        run.notes|=1<<Object.keys(rooms).indexOf(run.kind);
        if(has('lens')){if(run.wind<maxWind||run.hp<run.max)used('lens');run.wind=3;run.hp=Math.min(run.max,run.hp+1)}
      }
      if(key==='fruit'){run.hp=Math.min(run.max,run.hp+2);run.husk=true}
      if(key==='gust'){
        if(!run.match&&s.depth>1)s.spring=s.turn;
        run.wind=Math.min(maxWind,run.wind+1);
        if(fly&&has('echo')&&!run.feather){run.feather=true;used('echo')}
      }
    }
    if(s.partner){
      const q=s.partner;
      if(pos===q.target){s.partner=null;event.push('together')}
      else if(++q.steps>=q.duration){
        delete s.markers[q.target];
        s.partner=null;s.partnerSun=q.target;event.push('partner');
      }
    }
    if(!before&&unlocked(s)){
      event.push('unlocked');
      if(s.sprint)s.startAt=s.turn;
    }
    const feature=s.features[pos],waiting=!fly&&from===pos;
    if(feature==='seat'&&waiting&&rail.size){
      // 駆け出す瞬間を見る。石の席からは、探し回らなくてもスケッチできる。
      const bit=1<<sheetIndex(s.kind),unseen=!(run.notes&bit);
      run.notes|=bit;
      if(has('lens')&&!s.portrait&&unseen&&run.hp<run.max){run.hp++;used('lens')}
      s.portrait=true;run.wind=3;event.push('witness');
      for(const [i,m] of Object.entries(s.markers))if(m==='note')delete s.markers[i];
      for(const i of Object.keys(s.features))delete s.features[i];
    }else if(feature==='light'&&waiting){
      run.hp=Math.min(run.max,run.hp+2);run.feather=true;
      delete s.features[pos];event.push('bathe');
    }else if(feature==='bush'){
      delete s.features[pos];event.push('cover');
    }
    for(const {h,to,here,cells,asleep,blocked} of pursuers){
      h.last=here;h.pos=to;
      if(feature==='bush'||event.includes('witness')){h.sleep=4;continue}
      if(asleep){h.sleep=Math.max(0,h.sleep-1);continue}
      if(blocked){
        h.sleep=4;
        run.wind=Math.min(3,run.wind+1);
        event.push('sidestep');
      }else if(cells.includes(pos)){
        h.sleep=fly?2:3;
        event.push(fly&&!movePoro?'evade':'chased');
      }
    }
    const cracked=s.floor[pos]==='!'&&!has('moss');
    if(s.floor[pos]==='!'){if(has('moss'))used('moss');s.floor[pos]='.'}
    const touched=red.has(pos)&&!(fly&&!movePoro)&&!event.includes('witness')&&!(feature==='bush'&&!rail.has(pos));
    const fog=inMist(s,pos,s.turn);
    if(cracked||touched||fog){
      if(s.waterWard){s.waterWard=false;event.push('guard','waterWard')}
      else if(s.guard){s.guard=false;event.push('guard');used('shell')}
      else{run.hp--;s.damage++;event.push(cracked?'crack':touched?'hit':'mist')}
    }else if(s.previous.includes(pos)&&has('swift')&&pos!==from&&run.wind<maxWind){
      run.wind++;event.push('wind');used('swift');
    }
    s.slip=rails(s).filter(r=>!r.eta).map(r=>r.cells);
    s.previous=Array.from(rail);
    if(s.rattle>0&&!--s.rattle)delete s.bait;
    if(railsFrozen)s.frost--;
    else s.clock++;
    if(fly&&has('bell')&&s.frost<2&&!(movePoro&&s.kind==='belfry')){s.frost=2;used('bell')}
    if(movePoro&&s.kind==='belfry'){s.frost=4;event.push('peal')}
    if(!run.match){
      const link=(a,b,apply)=>{
        if(!has(a)||!has(b))return;
        apply();event.push('pair:'+a);
        // 手帖の使用回数は各道具の固有効果を発動した回数。連携相手を重ねて数えない。
      };
      if(event.includes('used:moss')&&run.wind<maxWind)link('moss','swift',()=>run.wind=maxWind);
      if(event.includes('used:shell'))link('bell','shell',()=>s.frost=Math.max(s.frost,4));
      if(event.includes('used:lens')&&run.hp>0&&run.hp<run.max)link('pack','lens',()=>run.hp=Math.min(run.max,run.hp+2));
      if(event.includes('used:breeze')&&!run.feather)link('breeze','plume',()=>run.feather=true);
    }
    if(run.hp<=0){run.phase='lost';event.push('lost');return true}
    if(s.doors.includes(pos)){
      if(s.sprint){
        const {left}=echoes(s)[s.doors.indexOf(pos)];
        run.margin=left;run.sprint=s.turn-s.startAt;
        if(left>=0){run.feather=true;event.push('sprint')}
        else event.push('behind');
      }
      if(s.boat)run.sectors=[...run.sectors,{kind:s.kind,mimi:s.turn,boat:s.boat.goal,fold:!!s.sailed}];
      if(!s.damage)run.perfect++;
      if(s.depth===last){run.phase='clear';event.push('clear')}
      else{choices(run);event.push('choose')}
    }
    return true;
  }
  // 断片・最高到達点は取材の成果。所持品、位置、階の配置、残り体力を保存対象にしない。
  function returnHome(data,run){
    const a=stats(data);
    if(run.match){
      const key=run.match===2?'gale':'paper';
      if(run.phase==='clear'&&(!a[key]||ahead(run)>=ahead({sectors:a[key]})))a[key]=scorecard(run.sectors);
      return a;
    }
    a.deepest=Math.max(a.deepest,run.depth);a.notes|=run.notes;
    a.best=Math.max(a.best,count(run.notes));a.rides=Math.max(a.rides,run.rides);
    if(run.phase==='clear'){
      a.clears++;a.record=Math.max(a.record,run.perfect);
      if(run.hard){a.night++;a.nightBest=Math.min(a.nightBest||Infinity,run.steps)}
      else a.fastest=Math.min(a.fastest||Infinity,run.steps);
    }
    return stats(a);
  }
  root.RondoRuins={W,H,N,at,X,Y,start,doorL,doorR,altar,last,range,adjacent,rooms,floors,sheetIndex,finds,gifts,stats,count,boatAt,fold,ahead,open,path,layout,create,echoes,rails,pursuit,danger,streams,tailwind,mist,inMist,gateName,preview,pair,links,guardCount,waterPrize,windSteps,assign,flight,unlocked,take,fork,turningPoint,survey,takeoff,chase,windMap,canLure,soundPath,move,returnHome};
})(typeof window==='undefined'?self:window);
