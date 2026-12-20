// 紙舟を追うポロの飛行。島のレースではなく、ミミの絵地図の中だけの遊び。
// 立体と軽量描画の両方が同じ地形・風・ゴールを使う。Xは左右、Yは水面からの高さ、Dは進んだ距離。
(function(root){
  'use strict';
  const {clamp}=root.RondoWake,dt=1/120;
  const SECTORS=[180,380,560,720];
  const SKY='images/story/late/rondo_horizon.webp',ROCK='images/story/late/rondo_masonry.webp';
  const story=Object.freeze([
    [0,-1.62],[40,-1],[75,2],[122,5],[167,3.6],[209,-5.7],[258,-6.3],[290,1],[340,1.8],
    [372,2.3],[395,5.1],[460,-3],[497,-6],[537,-3],[604,5.93],[622,6.25],[667,3],[720,0]
  ]);
  function river(d,sign=1){
    for(let i=1;i<story.length;i++){
      const [t,x]=story[i];
      if(d<=t){
        const [p,y]=story[i-1],u=clamp((d-p)/(t-p),0,1);
        return sign*(y+(x-y)*u*u*(3-2*u));
      }
    }
    return 0;
  }
  function course(short,sign=1){
    const posts=[],spans=[],wind=[],jewels=[],falls=[],length=short?172:720;
    function post(x,d,r,h,kind='tower'){
      posts.push({x:x*sign,d,r,h,kind});
    }
    function arch(x,d,l,h,r){
      post(x-l,d,r,h+1,'gate');post(x+l,d,r,h+1,'gate');
      spans.push({x:x*sign,d,l,h,r});
    }
    function gust(d,x,y,life=20){
      wind.push({x:x*sign,y,d,life});
    }
    function bell(d,x,y){
      jewels.push({x:x*sign,y,d});
    }
    // 左右の回廊に高さの違う隙間を作る。視線の先に次の水路が見える。
    for(let i=0;i<Math.floor((length+50)/17);i++){
      const d=8+17*i;
      for(const side of [-1,1]){
        const x=side*(16+3.9*Math.sin(i*55+side));
        post(x,d,1.15+(i*17%7)*.17,2.3+12*(.5+.5*Math.sin(i*12.24+side*1.4)));
        if(i%3)post(x+side*6,d+5,1.2,3+(i*17%13));
      }
    }
    arch(0,37,5.9,9,1.48);
    post(-7,72,1.75,12);
    post(6.7,62,1.4,6);
    arch(3,95,5.3,7.9,1.22);
    if(short){
      gust(48,-1,1.8);gust(81,2,2.7);
      bell(62,-.4,1.6);bell(98,3.1,2.9);
      arch(-5.6,148,5.6,7.7,1.27);post(11.2,148,1.27,11.5,'gate');
      spans.push({x:5.6,d:148,l:5.6,h:10.5,r:1.27});
      bell(147,-5.5,2.4);bell(147,5.5,7.2);
    }else{
      // 三つの滝。水しぶきを抜けて高い気流を拾うか、下の細い水路に潜るか。
      falls.push({d:118,x:-3*sign,h:6.7},{d:377,x:5.45*sign,h:9.4},{d:565,x:3.15*sign,h:8.5});
      gust(43,-1,1.8);bell(56,-1,1.9);bell(86,2.2,2.2);
      post(-1,135,2.1,6.4);post(-8,155,1.25,4);
      gust(106,-3,6.7,33);gust(136,5.9,1.4);
      arch(4.5,168,5.4,6.7,1.4);bell(151,-2,9.4);bell(161,4.6,2.2);
      post(6,207,1.82,13);post(-10.5,198,1.15,9.3);
      gust(203,-5,1.9);bell(218,-6,2.9);
      arch(-6,246,5.4,6.5,1.54);post(6,246,1.6,11);
      gust(246,3,9);bell(260,4,9.5);
      post(-4,297,2.31,5.7);post(7,315,1.7,11);
      bell(320,1.3,4.4);gust(326,1.6,4.8,25);
      arch(0,369,6.45,7.9,1.66);
      gust(366,5.4,9.9,36);bell(397,6,10.3);
      post(0,414,2.22,4);post(-9.4,434,2,8.4);
      bell(433,3.6,1.5);gust(432,2.8,1.7);
      arch(-3,461,5.3,6.6,1.55);post(6,488,1.1,7.2);
      post(-9,514,1.7,12.4);gust(505,-4.2,2.2);bell(510,-4.2,2);
      arch(-4.8,552,5.7,8,1.4);
      post(8,567,2,13.3);gust(555,3.1,8.5,40);bell(598,2.8,8.7);
      post(2,619,1.75,5);
      arch(-5.5,655,5.5,7.8,1.3);post(11,655,1.3,8.8,'gate');
      spans.push({x:5.5*sign,d:655,l:5.5,h:7.8,r:1.3});
      gust(652,5,1.4,27);bell(656,5,1.2);bell(656,-5,4);
      arch(0,length,9.8,14,1.56);
    }
    return {short,sign,length,posts,spans,wind,jewels,falls};
  }
  function create(short=true,sign=1){
    const map=course(short,sign);
    return {map,x:0,y:3.4,d:0,vx:0,vy:0,speed:0,t:0,ticks:0,boost:0,draft:0,bank:0,
      paper:{d:9,x:river(9,sign)},energy:0,dives:0,loaded:false,dive:0,sections:[],line:[],film:[],streak:0,best:0,gems:0,bump:0,hits:0,spray:0,flap:0,
      west:null,done:false,stamp:null,events:[],low:0};
  }
  function step(s,x,y){
    if(s.done)return;
    const {map}=s;
    s.t=++s.ticks*dt;s.bump=Math.max(0,s.bump-dt);
    s.boost=Math.max(0,s.boost-dt);s.dive=Math.max(0,s.dive-dt);
    const paper=s.paper;
    // 紙舟の時計は一定。ポロの操作や進捗を見て追いつかせる処理はない。
    const boatSpeed=map.short?14.5:20;
    paper.d=Math.min(map.length+20,9+s.t*boatSpeed);
    paper.x=river(paper.d,map.sign);
    s.vx+=((clamp(x,-11.6,11.6)-s.x)*50-11*s.vx)*dt;
    s.vy+=((clamp(y,.79,11.5)-s.y)*46-11*s.vy)*dt;
    s.vx=clamp(s.vx,-14,14);s.vy=clamp(s.vy,-13,13);
    s.x=clamp(s.x+s.vx*dt,-11.8,11.8);s.y=clamp(s.y+s.vy*dt,.78,11.8);
    s.bank+=(clamp(s.vx*.05,-.87,.87)-s.bank)*dt*5;
    const low=s.y<2.5,close=paper.d>=s.d-1&&paper.d-s.d<20&&Math.abs(s.x-paper.x)<3.45&&s.y<4.7;
    s.draft=close?Math.min(1,s.draft+dt*1.8):Math.max(0,s.draft-.8*dt);
    if(low)s.low+=dt;
    if(s.draft>.86&&s.energy<=0){s.events.push('draft');s.energy=2}
    s.energy=Math.max(0,s.energy-dt);
    let windy=false;
    for(const w of map.wind){
      const dist=Math.hypot(w.x-s.x,w.y-s.y);
      if(s.d>w.d-4&&s.d<w.d+w.life&&dist<3.3){
        windy=true;
        if(!w.found){
          w.found=true;
          if(w.y>=6){s.loaded=true;s.events.push('lift');s.boost=1.65}
          else{s.events.push('wind');s.boost=1.16}
        }
      }
    }
    if(s.loaded&&s.y<2.47&&s.vy< -4){
      s.loaded=false;s.dive=1.84;s.dives++;s.events.push('dive');
    }
    const urge=17.1+Math.max(0,2.45-s.y)*1.06+s.draft*4.4+(windy?3:0)+(s.boost?5.8:0)+(s.dive?8.9:0)+clamp(-s.vy*.23,-2.4,3);
    s.speed+=((s.bump?10:urge)-s.speed)*dt*3.7;
    s.d+=dt*s.speed;
    // 横からこする場合と梁の上下。滑って抜けられるので衝突してもやり直しにはならない。
    function bump(){
      if(s.bump<=0){s.hits++;s.events.push('brush');s.speed*=.63;s.boost=0;s.dive=0;s.streak=0;s.bump=.64}
    }
    for(const p of map.posts){
      if(Math.abs(p.d-s.d)>p.r+.6||s.y>p.h+.37)continue;
      const reach=Math.sqrt((p.r+.6)**2-(p.d-s.d)**2);
      if(Math.abs(s.x-p.x)<reach){
        if(s.y>p.h-.46){s.y=p.h+.4;s.vy=2}
        else{const side=Math.sign(s.x-p.x)||1;s.x=p.x+reach*side;s.vx=side*1.5}
        bump();
      }
    }
    for(const a of map.spans){
      if(Math.abs(s.d-a.d)>a.r+.5||Math.abs(s.x-a.x)>a.l)continue;
      const roof=a.h-1.6*((s.x-a.x)/a.l)**2;
      if(s.y>roof-.55&&s.y<a.h+2){s.y=s.y<a.h+.55?roof-.62:a.h+2.08;s.vy=0;bump()}
    }
    for(const p of map.jewels)if(!p.found&&!p.missed&&p.d<=s.d){
      // 並んだ二つは一つの分岐。もう片方を取り逃した扱いにはしない。
      const pair=map.jewels.find(q=>p!==q&&p.d===q.d);
      if(pair&&!pair.missed&&Math.hypot(s.x-pair.x,s.y-pair.y)<Math.hypot(s.x-p.x,s.y-p.y)){
        p.missed=true;continue;
      }
      if(pair?.found){p.missed=true;continue}
      if(Math.hypot(s.x-p.x,s.y-p.y)<2.62){
        p.found=true;s.gems++;s.streak++;s.best=Math.max(s.best,s.streak);
        s.boost=Math.max(s.boost,1.3);s.events.push('glint');
      }else p.missed=true;
    }
    s.flap+=dt*(s.boost?11:6.8)+dt*Math.max(0,s.vy)*.36;
    if(map.short&&s.west===null&&s.d>=143)s.west=s.x<=0;
    if(!map.short){
      if(s.d>=SECTORS[s.sections.length])s.sections.push(Math.round(s.t*100));
      if(s.d>=s.line.length*5&&s.line.length<144){
        s.line.push([Math.round(s.x*10),Math.round(s.y*10)]);
        // 五メートルごとの翼と速度。写真のために時刻も残し、加速した区間を引き延ばさない。
        s.film.push([s.ticks,Math.round(s.flap*10),Math.round(s.vx*10),Math.round(s.vy*10),
          Math.round(s.bank*100),s.dive?2:s.boost?1:0]);
      }
    }
    if(s.d>=map.length){
      const record={line:s.line,...(!map.short?{film:s.film}:{}),sections:s.sections,dives:s.dives,time:Math.round(s.t*100),gems:s.gems,hits:s.hits,low:Math.round(s.low*10),best:s.best,won:Math.round(s.t*100)*boatSpeed+900<map.length*100};
      s.stamp=record;s.done=true;s.events.push('end');
    }
  }
  function check(a){
    if(!a||!Number.isInteger(a.time)||a.time<1||a.time>16000)return null;
    const num=(k,max)=>Number.isInteger(a[k])?clamp(a[k],0,max):0;
    const sections=Array.isArray(a.sections)&&a.sections.length===4&&a.sections.every((v,i)=>Number.isInteger(v)&&v>(a.sections[i-1]||0)&&v<=a.time)?a.sections.slice():[];
    const line=Array.isArray(a.line)&&a.line.length===144&&a.line.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&Math.abs(n)<155))?a.line.map(p=>p.slice()):[];
    const film=line.length&&Array.isArray(a.film)&&a.film.length===144&&a.film.every((p,i)=>
      Array.isArray(p)&&p.length===6&&p.every(Number.isInteger)&&p[0]>(a.film[i-1]?.[0]||0)&&p[0]<=a.time*1.2+1&&
      p[1]>=(a.film[i-1]?.[1]||0)&&p[1]<=p[0]*1.4+1&&Math.abs(p[2])<=140&&Math.abs(p[3])<=130&&
      Math.abs(p[4])<=87&&p[5]>=0&&p[5]<=2);
    return {line,...(film?{film:a.film.map(p=>p.slice())}:{}),sections,dives:num('dives',9),time:a.time,gems:num('gems',20),hits:num('hits',99),low:num('low',1600),best:num('best',20),won:a.time*20+900<72000};
  }
  root.RondoAir={SECTORS,SKY,ROCK,dt,river,course,create,step,check};
})(window);
