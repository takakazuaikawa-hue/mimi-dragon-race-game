// 風の舟遊び。照準と本番で同じ時間刻みを用いる。失敗時に遠征の体力を奪わない。
(function(root){
  'use strict';
  const dt=1/120,W=940,H=1670,clip=(x,m,M)=>Math.max(m,Math.min(x,M));
  function start(seed){
    const mirror=seed%2===0,side=x=>mirror?W-x:x;
    return {x:470,y:1330,vx:0,vy:0,angle:-Math.PI/2,t:0,strokes:0,gate:false,done:false,
      vane:[side(263),650],obstacle:[side(315),915,104],lily:[side(689),728],bonus:false,
      p:{x:520,y:1330},sail:null,events:[],trail:[]};
  }
  function launch(s,dx,dy){
    if(s.done||s.sail||s.strokes===4)return false;
    const h=Math.hypot(dx,dy);
    if(h<22)return false;
    const u=dx/h,v=dy/h,power=clip(h/354,.12,1);
    s.vx=1260*power*u;s.vy=1260*power*v;
    s.sail={x:s.x,y:s.y,dx:u*power*1075,dy:v*power*1075,t:0};
    s.strokes++;s.events.push('start');s.trail=[];return true;
  }
  function step(s){
    const p=s.p,a=s.sail;
    s.t+=dt;
    if(!a||s.done)return;
    a.t+=dt;
    const t=clip(a.t/.83,0,1),f=1-(1-t)**2;
    const back=clip((a.t-.83)/.58,0,1);
    p.x=clip(a.x+f*a.dx,130,810)*(1-back)+(s.x+46)*back;
    p.y=clip(a.y+f*a.dy,179,1446)*(1-back)+(s.y-18)*back;
    if(!s.gate&&t<1&&Math.hypot(s.vane[0]-p.x,s.vane[1]-p.y)<93){
      s.gate=true;s.events.push('vane');
    }
    const k=1-dt*1.31;
    s.vx*=k;s.vy*=k;
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    const [x,y,r]=s.obstacle,dx=s.x-x,dy=s.y-y,d=Math.hypot(dx,dy)||.01;
    if(d<r+29){
      const nx=dx/d,ny=dy/d;
      const v=nx*s.vx+ny*s.vy;
      s.x=x+nx*(r+29);s.y=y+ny*(r+29);
      if(v<0){s.vx-=1.83*v*nx;s.vy-=1.83*v*ny;s.events.push('hit')}
    }
    const wall=(key,v,min,max)=>{
      if(s[key]<min||s[key]>max){
        s[key]=clip(s[key],min,max);s[v]*=-.74;s.events.push('hit');
      }
    };
    wall('x','vx',143,797);wall('y','vy',282,1438);
    if(!s.bonus&&Math.hypot(s.x-s.lily[0],s.y-s.lily[1])<83){s.bonus=true;s.events.push('lily')}
    if(s.gate&&Math.abs(s.x-470)<166&&s.y<326){
      s.done=true;s.events.push('finish');
    }
    const speed=Math.hypot(s.vx,s.vy);
    s.angle=Math.atan2(s.vy,s.vx);
    if(!s.trail.length||Math.hypot(s.x-s.trail.at(-1)[0],s.y-s.trail.at(-1)[1])>24)s.trail.push([s.x,s.y]);
    if(a.t>2.5||a.t>1.42&&speed<78){
      s.sail=null;s.vx=0;s.vy=0;s.events.push('rest');
    }
  }
  function forecast(s,dx,dy){
    const c={...s,p:{...s.p},events:[],trail:[]},flight=[];
    if(!launch(c,dx,dy))return null;
    for(let j=0;j<310&&c.sail&&!c.done;j++){
      step(c);if(j%4===0&&c.sail?.t<.83)flight.push([c.p.x,c.p.y]);
    }
    return {boat:c.trail,flight,gate:c.gate,done:c.done,bonus:c.bonus};
  }
  function mount(host,seed,paused,finish,missing=2){
    const s=start(seed);
    const el=(tag,cls,text='')=>{
      const d=document.createElement(tag);d.className=cls;d.textContent=text;return d;
    };
    const board=el('div','rd-pool'),canvas=el('canvas','rd-pool-view'),hint=el('p',''),header=el('b','');
    const footer=el('div','rd-pool-foot'),again=el('button','ro-sub','やり直す'),leave=el('button','ro-sub','部屋に戻る');
    footer.append(again,leave);board.append(header,canvas,hint,footer);host.replaceChildren(board);
    canvas.width=W;canvas.height=H;canvas.tabIndex=0;
    const ctx=canvas.getContext('2d');
    const image=url=>{const im=new Image();im.src=url;return im};
    const water=image('images/story/late/rondo_falls.webp'),rock=image('images/story/late/rondo_masonry.webp'),poro=image('images/dragons/poro.png');
    const relics=image('images/story/late/rondo_relics.webp'),arch=image('images/story/late/rondo_court.webp');
    const sound=(type,p)=>root.Sfx?.play(type,p);
    let aiming=null,route=null,alive=true,raf=0,prev=0,queue=0,kAngle=-Math.PI/2,power=306;
    const done=()=>{if(!alive)return;dispose();finish(s.done,s.done&&s.bonus,s.strokes)};
    const drawLine=(path,col,w)=>{
      ctx.beginPath();for(const [x,y] of path)ctx.lineTo(x,y);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke();
    };
    function circle(x,y,r,c,border,w=4){
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
      if(border){ctx.lineWidth=w;ctx.strokeStyle=border;ctx.stroke()}
    }
    function label(text,x,y,c){
      ctx.fillStyle=c;ctx.strokeStyle='#041b29';ctx.lineWidth=10;ctx.font='bold 37px Meiryo,sans-serif';ctx.textAlign='center';
      ctx.strokeText(text,x,y);ctx.fillText(text,x,y);
    }
    function update(){
      board.dataset.status=s.done?'done':s.sail?'sail':s.strokes===4?'spent':'ready';
      header.textContent=s.done?'紙舟が門を抜けた！':'ポロと紙舟　／　あと '+(4-s.strokes)+' 回';
      hint.textContent=s.done?(s.bonus?missing?'花も取れた！　体力 ＋'+Math.min(2,missing)+'、風と守りも！':'花も取れた！　風と守り、次の飛行も無料！':'成功！　風が満ちて、盾がひとつ。'):
        s.strokes===4&&!s.sail?'もう一度。水色の線はポロ、白い線は舟。':
        route?route.done?'そのまま離すと、門の中へ！':route.gate&&!s.gate?'ポロの翼が風車に届く！':'水色はポロ、白は紙舟。指を離して発進。':
        s.gate?missing?'紙舟を上の門へ。花に寄れば体力も回復。':'上の門へ。花に寄れば次の飛行が無料！':'水面を指でなぞり、ポロを青い風車へ。';
      leave.textContent=s.done?'部屋に戻って受け取る':'部屋に戻る';
      leave.className=s.done?'ro-primary':'ro-sub';again.hidden=s.done;
    }
    function ornament(n,size){
      const q=relics.naturalWidth/3;
      ctx.save();ctx.shadowColor='#02161c';ctx.shadowBlur=12;ctx.shadowOffsetY=4;
      ctx.drawImage(relics,q*(n%3)+3,q*Math.floor(n/3)+3,q-6,q-6,-size/2,-size/2,size,size);ctx.restore();
    }
    function display(){
      ctx.lineCap=ctx.lineJoin='round';
      if(water.naturalWidth)ctx.drawImage(water,0,0,W,H);
      else{ctx.fillStyle='#024152';ctx.fillRect(0,0,W,H)}
      ctx.save();ctx.translate(470,248);
      if(arch.naturalWidth)ctx.drawImage(arch,0,0,624,617,-266,-269,532,366);
      if(!s.gate){
        for(let x=-120;x<=120;x+=40)drawLine([[x,-103],[x,26]],'#95744b',12);
        drawLine([[-172,-15],[172,-15]],'#ffc764',7);
        label('風車で開く',0,-156,'#ffe397');
      }else{
        circle(0,-14,126,'#ffbd423e','#ffe39b',7);label('ゴール',0,-156,'#fff2ad');
      }
      ctx.restore();
      const [x,y,r]=s.obstacle;
      circle(x,y+17,r+6,'#001d2ca8','#91f7ec',3);
      ctx.save();circle(x,y,r,'#29453b','#ceb771',7);
      if(relics.naturalWidth){ctx.translate(x,y-17);ornament(6,246)}
      else if(rock.naturalWidth){ctx.clip();ctx.drawImage(rock,x-r,y-r,2*r,2*r)}
      ctx.restore();
      if(!s.bonus){
        const [a,b]=s.lily;
        for(let j=0;j<8;j++)circle(a+Math.sin(j*Math.PI/4)*34,b+Math.cos(j*Math.PI/4)*34,20,'#ffb4c5','#ffefac',3);
        circle(a,b,21,'#ffbd56','#fffab4');
      }
      const [u,v]=s.vane;
      ctx.save();ctx.translate(u,v);
      circle(0,0,77,s.gate?'#043826':'#023451',s.gate?'#a9ff8c':'#94ffff',6);
      ctx.rotate(s.t*(s.gate?4:.75));
      if(relics.naturalWidth)ornament(4,148);
      else for(let i=0;i<4;i++){
        ctx.rotate(Math.PI/2);ctx.fillStyle=s.gate?'#fff2a7':'#7cffff';ctx.beginPath();ctx.moveTo(0,0);
        ctx.quadraticCurveTo(-18,-56,21,-63);ctx.lineTo(32,-27);ctx.closePath();ctx.fill();
      }
      ctx.restore();
      if(!s.gate)label('風車',u,v-97,'#a5ffff');
      if(route){
        ctx.setLineDash([12,23]);
        drawLine(route.flight,'#46fbff',12);drawLine(route.boat,'#fff5cb',9);ctx.setLineDash([]);
        if(route.gate)circle(u,v,93,'#affe9663','#bef87b');
        if(route.bonus&&!s.bonus)circle(...s.lily,78,'#fff1d447','#ffe994');
      }else if(s.sail)drawLine(s.trail.slice(-14),'#bcfffcbb',8);
      circle(s.x,s.y+6,44,'#03263384');
      ctx.save();ctx.translate(s.x,s.y);ctx.scale(1.75,1.75);
      root.RondoModels.boat2d(ctx,{x:0,y:0,z:0,angle:s.angle,bank:0});
      ctx.restore();
      if(poro.naturalWidth){
        ctx.save();ctx.translate(s.p.x,s.p.y-65+7*Math.sin(s.t*4));ctx.scale(s.vx<0?-1:1,1);
        ctx.drawImage(poro,-82,-61,164,122);ctx.restore();
      }
      if(aiming){
        const end=[aiming.x+aiming.dx,aiming.y+aiming.dy];
        drawLine([[aiming.x,aiming.y],end],'#d7f5ff9c',8);circle(...end,31,'#f0ffdf69','#fafdea',3);
      }
    }
    const ready=()=>alive&&!paused()&&!s.sail&&!s.done&&s.strokes<4;
    function point(e){
      const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height];
    }
    canvas.onpointerdown=e=>{
      if(!ready()||!e.isPrimary||e.button!==0)return;
      canvas.focus({preventScroll:true});const [x,y]=point(e);
      aiming={x,y,dx:0,dy:0,id:e.pointerId};canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(e.pointerId!==aiming?.id||!ready())return;
      const [x,y]=point(e);
      aiming.dx=x-aiming.x;aiming.dy=y-aiming.y;
      route=forecast(s,aiming.dx,aiming.dy);update();
    };
    canvas.onpointerup=e=>{
      if(e.pointerId!==aiming?.id)return;
      const [x,y]=point(e);
      if(ready())launch(s,x-aiming.x,y-aiming.y);
      aiming=route=null;update();
    };
    canvas.onpointercancel=canvas.onlostpointercapture=()=>{aiming=route=null;update()};
    function key(k){
      if(!ready())return false;
      if(k==='ArrowLeft')kAngle-=Math.PI/36;
      else if(k==='ArrowRight')kAngle+=Math.PI/36;
      else if(k==='ArrowUp')power=clip(power+30,50,354);
      else if(k==='ArrowDown')power=clip(power-30,50,354);
      else if(k!=='Enter'&&k!==' ')return false;
      const dx=Math.cos(kAngle)*power,dy=Math.sin(kAngle)*power;
      if(k==='Enter'||k===' '){launch(s,dx,dy);route=null}
      else route=forecast(s,dx,dy);
      update();return true;
    }
    again.onclick=()=>{kAngle=-Math.PI/2;power=306;Object.assign(s,start(seed));route=aiming=null;update();canvas.focus({preventScroll:true})};
    leave.onclick=done;
    function frame(now){
      if(!alive||!canvas.isConnected){dispose();return}
      raf=requestAnimationFrame(frame);
      const delta=prev?Math.min(.1,(now-prev)/1000):0;prev=now;
      if(paused()||document.hidden)return;
      queue+=delta;
      while(queue>=dt){step(s);queue-=dt}
      if(s.events.length){
        for(const event of s.events.splice(0))sound(({start:'rondoWake',hit:'rondoStep',lily:'rondoLight',vane:'standBell',finish:'unlock',rest:'rondoSplash'})[event]);
        update();
      }
      display();
    }
    function dispose(){alive=false;cancelAnimationFrame(raf)}
    update();canvas.focus({preventScroll:true});raf=requestAnimationFrame(frame);
    return {key,dispose};
  }
  root.RondoWind={start,launch,step,forecast,mount};
})(window);
