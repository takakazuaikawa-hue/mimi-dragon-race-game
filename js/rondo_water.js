// 湖の絵に沿って波・流れ・魚群・羽音の合図を描く。カメラは舟の前を少し広く取る。
(function(root){
  'use strict';
  const G=root.RondoWake,{clamp,dist,W,H}=G,pi=Math.PI,round=pi*2;
  const src='images/story/late/rondo_flight.webp';
  const gold='#ffdc73',blue='#b0fafa';
  function create(stage,s,reduce){
    const view=document.createElement('canvas');view.className='rw-water';
    view.setAttribute('aria-label','ミミの絵地図。指で舟を進め、波に乗って跳べる。');
    stage.append(view);
    const map=new Image();map.src=src;
    const ctx=view.getContext('2d',{alpha:false});
    const models=RondoModels.create(stage);
    const cam={x:0,y:0,zoom:1,width:0,height:0,w:0,h:0};
    let wake=[],drops=[],ripples=[],clock=0,ratio=1;
    function size(){
      const b={width:stage.clientWidth,height:stage.clientHeight};
      ratio=Math.min(2,devicePixelRatio||1);
      cam.w=Math.max(1,b.width);cam.h=Math.max(1,b.height);
      view.width=Math.round(cam.w*ratio);view.height=Math.round(cam.h*ratio);
    }
    const observer=new ResizeObserver(size);observer.observe(stage);size();
    function camera(dt){
      const boost=reduce?0:clamp(Math.hypot(s.vx,s.vy)/260,0,1);
      const zoom=Math.max(cam.w/(720+boost*70),cam.h/(884+boost*54));
      const k=dt?1-Math.exp(-6*dt):1;
      cam.zoom+=(zoom-cam.zoom)*k;
      cam.width=cam.w/cam.zoom;cam.height=cam.h/cam.zoom;
      const x=s.x-cam.width*.5+(reduce?0:s.vx*.44),y=s.y-cam.height*.58+(reduce?0:s.vy*.34);
      cam.x=clamp(cam.x+(x-cam.x)*k,0,Math.max(0,W-cam.width));
      cam.y=clamp(cam.y+(y-cam.y)*k,0,Math.max(0,H-cam.height));
    }
    camera(0);
    function line(list,color,width,close=false){
      ctx.beginPath();
      for(const [x,y] of list)ctx.lineTo(x,y);
      if(close)ctx.closePath();
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    function oval(x,y,w,h,color,stroke=0,rotation=0){
      ctx.beginPath();ctx.ellipse(x,y,w,h,rotation,0,round);
      if(stroke){ctx.strokeStyle=color;ctx.lineWidth=stroke;ctx.stroke()}
      else{ctx.fillStyle=color;ctx.fill()}
    }
    function glow(x,y,r,color){
      const f=ctx.createRadialGradient(x,y,0,x,y,r);
      f.addColorStop(0,color);f.addColorStop(1,'transparent');
      oval(x,y,r,r,f);
    }
    function spark(x,y,r,color){
      ctx.beginPath();ctx.moveTo(x,y-r);
      ctx.quadraticCurveTo(x+1,y-1,x+r*.74,y);
      ctx.quadraticCurveTo(x+1,y+1,x,y+r);
      ctx.quadraticCurveTo(x-1,y+1,x-r*.74,y);
      ctx.quadraticCurveTo(x-1,y-1,x,y-r);
      ctx.fillStyle=color;ctx.fill();
    }
    function flow(){
      for(const [x,y,r,fx,fy] of G.curls){
        if(x+r<cam.x||x-r>cam.x+cam.width||y+r<cam.y||y-r>cam.y+cam.height)continue;
        ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(fy,fx));
        for(let i=0;i<11;i++){
          const u=((reduce?0:clock)*.73+i*.372)%1;
          const a=(u-.5)*r*1.25,b=25*Math.cos(i*1.64);
          ctx.globalAlpha=.52*Math.sin(u*pi);
          ctx.beginPath();ctx.moveTo(a-18,b);ctx.quadraticCurveTo(a,b+5,a+7,b-1);
          ctx.strokeStyle='#cdfffa';ctx.lineWidth=i%2?1.7:.95;ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(let i=0;i<168;i++){
        const x=108+((89*i+11*i*i)%1450),y=224+(i*361%560);
        if(x<cam.x||x>cam.x+cam.width||y<cam.y||y>cam.y+cam.height)continue;
        const a=Math.sin(2.5*clock+i*1.03);
        if(a<.77)continue;
        ctx.globalAlpha=(a-.77)*2.55;
        spark(x,y,2+4*(a-.7),'#fefeca');
      }
      ctx.restore();
    }
    function spray(x,y,strength=1){
      ripples.push({x,y,age:0,power:strength});
      const n=Math.round(strength*(reduce?3:24));
      for(let i=0;i<n;i++){
        const a=i*2.392;
        const v=35+66*(i%7)/7;
        drops.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.6,z:0,vz:81+61*(i%5)/4});
      }
    }
    function waves(dt){
      const now=clock;
      if(!s.z&&Math.hypot(s.vx,s.vy)>24&&(!wake.length||now-wake.at(-1).t>.026)){
        wake.push({x:s.x,y:s.y,t:now,dx:Math.sin(s.angle),dy:-Math.cos(s.angle)});
      }
      wake=wake.filter(w=>now-w.t<.97);
      for(const side of [-1,1])for(const v of wake){
        const t=now-v.t,l=side*(10+31*t);
        ctx.globalAlpha=(1-t)*.79;
        oval(v.x+v.dx*l,v.y+v.dy*l,6-t*3,1.7,s.boost?'#ffeba4':'#ceffff',0,Math.atan2(v.dx,-v.dy));
        if(side===1)oval(v.x,v.y,5+t*8,3+t*4,'#a7e4ff4d');
      }
      ctx.globalAlpha=1;
      for(const d of drops){
        d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.vz-=380*dt;
        if(d.z>=0)oval(d.x,d.y-d.z,2.2,3,'#dcffffc9');
      }
      drops=drops.filter(d=>d.z>0);
      for(const r of ripples){
        r.age+=dt;
        const size=(10+58*r.age)*r.power;
        ctx.globalAlpha=clamp(1-r.age,0,1);
        oval(r.x,r.y,size,size*.57,'#e6fff8b0',2.7-r.age*1.4);
        oval(r.x,r.y,size*.73,size*.39,'#e6fff893',1.1);
      }
      ripples=ripples.filter(r=>r.age<1);
      ctx.globalAlpha=1;
    }
    function carp(x,y,ang,size,light){
      ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(size,size);
      ctx.shadowColor=light?'#ffba22':'#43dfff';ctx.shadowBlur=6;
      ctx.fillStyle=light?'#ffb832':'#b6fffa';
      const a=Math.sin(clock*9+size)*4;
      ctx.beginPath();ctx.moveTo(13,0);ctx.bezierCurveTo(7,-9,-3,-4,-10,a);
      ctx.lineTo(-19,6+a);ctx.lineTo(-17,a);ctx.lineTo(-19,-6+a);ctx.lineTo(-10,a);
      ctx.bezierCurveTo(-3,4,7,9,13,0);ctx.fill();
      ctx.shadowBlur=0;
      oval(1,0,8,2,'#ffffdd');oval(8,-1,1,1,'#003c49');
      ctx.restore();
    }
    function shoal(){
      // 舟を追う群れは実際の航跡に沿って曲がる。ポロの後ろから左右交互に。
      const count=s.shoal===G.fish.length?s.shoal:s.chain>0?s.school:0;
      if(count){
        ctx.save();
        ctx.globalAlpha=count===G.fish.length?1:Math.min(1,s.chain*3);
        for(let i=count-1;i>=0;i--){
          const n=Math.max(0,s.trail.length-3-Math.floor(i/2)*2);
          const [x,y]=s.trail[n],[tx,ty]=s.trail[n+1]||[s.x,s.y];
          const angle=Math.atan2(ty-y,tx-x);
          const u=i*2.28+clock*4,side=(i%2?1:-1)*(29+6*Math.sin(u)),ahead=8*Math.cos(u);
          const px=x-side*Math.sin(angle)+ahead*Math.cos(angle);
          const py=y+side*Math.cos(angle)+ahead*Math.sin(angle);
          carp(px,py,angle+.27*Math.sin(u),1.08,true);
        }
        ctx.restore();
      }
      const f=G.fish[s.fish];if(!f)return;
      // 船首の先に次の曲がりを見せ、ひとつずつ止まらずに漕げるようにする。
      const flow=[f,...G.fish.slice(s.fish+1,s.fish+4)];
      ctx.save();
      for(let i=1;i<flow.length;i++){
        const a=flow[i-1],b=flow[i];
        ctx.globalAlpha=.96-.18*i;
        const u=reduce ? .5:(clock*1.24)%1;
        carp(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,Math.atan2(b.y-a.y,b.x-a.x),.85,true);
        oval(b.x,b.y,20,14,'#ffefb1',2.4);
        spark(b.x,b.y,10,'#ffdf84');
      }
      ctx.restore();
      const next=G.fish[s.fish+1]||{x:410,y:191},turn=Math.atan2(next.y-f.y,next.x-f.x);
      if(s.fish>0){
        const last=G.fish[s.fish-1];
        line([[last.x,last.y],[f.x,f.y]],'#f3ffc666',3);
      }
      const u=clock*1.95;
      glow(f.x,f.y,78,'#fcbe38ee');
      oval(f.x,f.y,42,36,'#fff69a',4);
      for(let i=0;i<5;i++){
        const r=i*1.225+u;
        carp(f.x+33*Math.cos(r),f.y+26*Math.sin(r),r+pi*.5,.62,false);
      }
      carp(f.x+9*Math.cos(u),f.y+10*Math.sin(u),turn,1.87,true);
      spark(f.x,f.y-37+Math.sin(u)*4,10,'#fff8be');
    }
    function seal(x,y,tone,high){
      const y0=y-(high?39:0);
      const pulse=(clock*.72)%1;
      glow(x,y0,63,high?'#19efffc9':'#ffb54fc9');
      oval(x,y,36+pulse*23,13+pulse*10,'rgba(247,255,255,'+(1-pulse)+')',2);
      if(high){
        for(const sign of [-1,1]){
          line([[x+sign*41,y],[x+sign*41,y0+2]],'#b4fffa88',2);
          const g=ctx.createLinearGradient(x,y,x,y0-35);
          g.addColorStop(0,'#9cffff00');g.addColorStop(1,'#9cffff72');
          ctx.fillStyle=g;ctx.fillRect(x+sign*37-6,y0,12,40);
        }
      }
      oval(x,y0,40,high?30:21,tone,3);
      oval(x,y0,36,high?26:17,'#fffede9e',1);
      spark(x,y0,14+4*Math.sin(clock*4),'#ffffe0');
    }
    function draw(dt,focus,guide,ghost,sketchOnly=false){
      clock+=dt;camera(dt);
      const {zoom,w,h,x,y,width,height}=cam;
      ctx.setTransform(ratio,0,0,ratio,0,0);
      if(map.complete&&map.naturalWidth)ctx.drawImage(map,x,y,width,height,0,0,w,h);
      else{ctx.fillStyle='#07565e';ctx.fillRect(0,0,w,h)}
      ctx.save();ctx.scale(zoom,zoom);ctx.translate(-x,-y);
      ctx.lineCap='round';ctx.lineJoin='round';
      flow();
      if(ghost?.length){
        ctx.setLineDash([4,10]);line(ghost,'#fff9cbac',3);ctx.setLineDash([]);
      }
      for(const [i,p] of G.extras.entries()){
        if(s.extras&(1<<i))continue;
        const a=dist(s,p);
        glow(p.x,p.y,32,'#ffe28894');
        spark(p.x,p.y,7+Math.sin(3*clock)*3,'#fffae0');
        if(a<126)oval(p.x,p.y,32,15,'#ffecabda',2);
      }
      if(!sketchOnly){
        shoal();
        if(!s.wing)seal(G.wing.x,G.wing.y,blue,true);
        if(G.both(s))seal(G.dock.x,G.dock.y,gold,false);
      }
      if(guide?.length>1){
        ctx.setLineDash([2,14]);ctx.lineDashOffset=-clock*32;
        line(guide,'#fffaddc9',4.4);ctx.setLineDash([]);
      }
      if(s.z===0&&s.charge>.43){
        glow(s.x,s.y,52,'#fff4abc2');
        const a=s.angle;
        ctx.save();ctx.translate(s.x,s.y);ctx.rotate(a);
        line([[45,-9],[55,0],[45,9]],'#fff9ce',3);
        ctx.restore();
      }
      for(const [i,p] of [s,s.poro].entries()){
        oval(p.x+3,p.y+6,30,11,i?'#00112a5e':'#02131a75',0,p.angle);
      }
      waves(dt);
      models.draw(ctx,s,cam,dt);
      ctx.restore();
      // 目標の方向だけを小さく示す。小窓は自分で見つける。
      const dx=(focus.x-x)*zoom,dy=(focus.y-y)*zoom;
      const ax=(s.x-x)*zoom,ay=(s.y-y)*zoom;
      if(dx<17||dx>w-17||dy<63||dy>h-100){
        const angle=Math.atan2(dy-ay,dx-ax);
        const t=Math.min(1,(dx<ax?20-ax:w-20-ax)/(dx-ax||.01),(dy<ay?69-ay:h-100-ay)/(dy-ay||.01));
        const px=clamp(ax+(dx-ax)*t,19,w-19),py=clamp(ay+(dy-ay)*t,65,h-86);
        ctx.save();ctx.translate(px,py);ctx.rotate(angle);
        oval(0,0,17,17,'#072434ca');oval(0,0,16,16,'#fff5cb9e',1);
        line([[-3,-6],[5,0],[-3,6]],focus===G.wing?blue:gold,3);
        ctx.restore();
      }

    }
    return {cam,draw,spray,get image(){return map},close(){observer.disconnect();models.dispose()}};
  }
  root.RondoWater={create,src};
})(window);
