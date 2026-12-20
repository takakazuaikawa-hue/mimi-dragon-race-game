// 風景は島めぐりの訪問先そのもの。竜は本編の翼・尾・脚のリグで動く。
// 招待状は発走前の遊び。ここではレース用のシミュレーションを呼ばない。
(function(root){
  'use strict';
  const A=root.IslandMail,{W,H,Hz}=A;
  const {PI,sin,cos,abs,min,max}=Math,tau=PI*2;
  function load(src){const im=new Image();im.src=src;return im}
  function path(c,p,fill,stroke,width=2){
    c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function disc(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function line(c,x,y,u,v,color,size=2){
    c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function cloth(c,x,y,t,col='#d22931',scale=1){
    c.save();c.translate(x,y);c.scale(scale,scale);
    const mast=37;
    line(c,mast,104,mast,-44,'#3f241b',7);line(c,mast-1,101,mast-1,-45,'#fbd78c',3);
    disc(c,mast,-46,7,'#69301b');disc(c,mast-2,-48,5,'#ffe4a6');
    const fold=u=>sin(9*u-6*t)*u*8;
    const dot=(u,v)=>[mast-u*99,v+fold(u)-10*u];
    for(let j=0;j<34;j++){
      const u=j/34,v=(j+1)/34;
      const k=sin(u*9-t*6)*.26;
      const l=h=>max(0,u-.72)*(h+1)*55;
      const block=[dot(u-l(0)/99,-36),dot(v-l(0)/99,-36),dot(v-l(0)/99,32),dot(u-l(0)/99,32)];
      path(c,block,col,col,1.8);
      path(c,block,k>=0?'rgba(255,221,143,'+k+')':'rgba(60,10,15,'+(-k)+')');
      for(const h of [-33,29]){
        const a=dot(u,h),b=dot(v,h);line(c,...a,...b,'#ffe099',3);
      }
    }
    const [px,py]=dot(.38,-2);
    path(c,[[px-16,py],[px,py-14],[px+16,py],[px,py+14]],'#fff8d8');
    disc(c,px,py,6,col);c.restore();
  }
  function plane(c,x,y,angle,t,sz=1,mark=false){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(sz,sz);
    const lift=3*sin(t*9);
    const nose=[52,0],crease=[-17,3];
    c.shadowColor='#331c26b0';c.shadowBlur=8;c.shadowOffsetY=5;
    path(c,[nose,[-49,-25+lift],crease],mark?'#ffe783':'#f6efdf','#5f472e',2);
    c.shadowColor='transparent';
    path(c,[nose,crease,[-16,24]],'#8e8173','#46383b',2);
    path(c,[nose,[-38,17-lift],crease],mark?'#fff0a7':'#fffef4','#69543d',2);
    path(c,[[15,4],[-26,5],[-31,12]],'#bb3431');
    line(c,-32,-16+lift,10,-6,'#956b47',2);
    line(c,-27,-10+lift,0,-5,'#ac956f',1.5);
    c.restore();
  }
  function trace(c,pts,color,width,gap){
    if(!pts?.length)return;
    c.save();c.beginPath();c.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
    c.setLineDash(gap||[]);c.lineCap='round';c.strokeStyle='#12243b77';c.lineWidth=width+2;c.stroke();
    c.strokeStyle=color;c.lineWidth=width;c.stroke();c.restore();
  }
  function streak(c,w,t,j){
    const [x,y,rx,ry,dx,dy]=w;
    const vel=Math.hypot(dx,dy);
    const u=((t*(.18+vel*.0009)+j*.618)%1)*2-1,v=sin(j*21.5)*.72;
    const angle=Math.atan2(dy,dx);
    const a=Math.max(0,1-u*u-v*v);
    if(!a)return;
    c.save();c.globalAlpha=a*.9;
    const cx=x+rx*(cos(angle)*u-sin(angle)*v),cy=y+ry*(sin(angle)*u+cos(angle)*v);
    c.translate(cx,cy);c.rotate(angle+.13*sin(j+2*t));
    const color=dy<0?'#ffeda9':'#a8f5ff';
    line(c,-20,0,4,0,'#3c474c7a',6);line(c,-20,0,4,0,color,3);
    path(c,[[12,0],[-3,-7],[-3,7]],color);
    c.restore();
  }
  function create(canvas,id){
    const site=A.sites[id],d=dragonById(id),sky=KONRON_SPOTS[site.spot].photo;
    const bg=load(site.art||sky),portrait=load('images/dragons/'+id+'.png');
    if(site.art)bg.onerror=()=>{bg.onerror=null;bg.src=sky};
    const rig=typeof _rcDragonRigV2==='function'?_rcDragonRigV2(id):null;
    const ctx=canvas.getContext('2d',{alpha:false});
    canvas.width=1264;canvas.height=847;
    const unit=canvas.width/W;
    function friend(c,x,y,t,angle,scale=1,stride=t){
      const ground=id==='fugaku';
      const beat=t*(ground?9.5:id==='poro'?13.8:8.8);
      const wave=beat+.31*(1-sin(beat)),amp=ground?0:.77+.18*sin(t*3.6);
      const h=site.size*scale;
      c.save();c.translate(x,y);c.rotate(angle);
      if(ground){
        c.fillStyle='rgba(16,15,19,.35)';c.beginPath();c.ellipse(0,h*.45,h*.87,h*.11,0,0,tau);c.fill();
      }
      if(rig?.ok){
        const b=rig.rig._bbox;
        const w=b.w*h/b.h;
        rcDrawDragonRigV2(c,{id,x:w*.5-4,y:h*.5-2,grounded:ground,color:d.color,
          beat:{phase:beat,extension:sin(wave),amplitude:amp,recovery:(1+cos(wave))*.5,heave:amp*sin(wave-2.67),
            power:1,mobile:true,stride:stride*14,chest:.5+.5*sin(t*4)},
          scale:h/(RC_DSP_H*(RC_SIZE_MUL[id]||1))});
      }else if(portrait.naturalWidth)c.drawImage(portrait,-h,-h*.75,h*2,h*1.5);
      c.restore();
    }
    function paint(model,now){
      const c=ctx,s=model.flight;
      c.setTransform(unit,0,0,unit,0,0);c.lineJoin='round';c.lineCap='round';
      if(bg.naturalWidth){
        const z=max(W/bg.naturalWidth,H/bg.naturalHeight);
        const bw=z*bg.naturalWidth,bh=z*bg.naturalHeight;
        c.drawImage(bg,(W-bw)*.5,(H-bh)*.5,bw,bh);
      }else{c.fillStyle='#244357';c.fillRect(0,0,W,H)}
      const shade=c.createLinearGradient(0,H*.76,0,H);
      shade.addColorStop(0,'#0a2f4300');shade.addColorStop(1,'#09263975');c.fillStyle=shade;c.fillRect(0,0,W,H);
      const [gx,gy]=site.goal;
      for(const wind of site.wind)for(let i=0;i<27;i++)streak(c,wind,now,i);
      trace(c,model.previous,'#ffe8a8bd',5,[3,15]);
      const t=s?s.i/Hz:0;
      const shot=s?.win&&model.shot&&now-model.arrived>.9;
      const at=shot?model.shot.i/Hz:t;
      const dr=A.dragon(site,s?at:site.span*.51);
      if(s){
        if(s.close||s.pair){
          const glow=c.createRadialGradient(dr.x,dr.y,0,dr.x,dr.y,140);
          glow.addColorStop(0,'#ffdd7788');glow.addColorStop(1,'#ffe99800');disc(c,dr.x,dr.y,140,glow);
        }
        friend(c,dr.x,dr.y,at,dr.angle,1,dr.stride);
      }else{
        const idle=id==='fugaku'?0:sin(now*2)*12;
        friend(c,dr.x,dr.y+idle,now,dr.angle,.97,site.ground?0:now);
      }
      disc(c,gx,gy,site.radius,'#fff7be24');
      c.strokeStyle='#fffade';c.lineWidth=3;c.setLineDash([7,9]);c.beginPath();c.arc(gx,gy,site.radius,0,tau);c.stroke();c.setLineDash([]);
      cloth(c,gx,gy,now);
      if(s){
        trace(c,model.path,s.pair?'#ffdc71':'#fffdf3',4);
        if(shot){
          const a=model.shot;
          disc(c,s.x,s.y,18,'#ffdb68');
          plane(c,a.x,a.y,Math.atan2(a.vy,a.vx),at,1,s.pair);
          return;
        }
        if(s.puff&&s.i-abs(s.puff)<37){
          const p=model.pulse,k=(s.i-abs(s.puff))/37;
          if(p){c.save();c.globalAlpha=1-k;c.strokeStyle='#fbfbd6';c.lineWidth=5;c.beginPath();c.arc(p[0],p[1],20+80*k,0,tau);c.stroke();c.restore()}
        }
        plane(c,s.x,s.y,Math.atan2(s.vy,s.vx),now,.9,s.pair);
        if(s.close&&!s.done&&!s.pair){
          const begin=-PI*.5;
          c.save();c.translate(s.x,s.y);
          c.beginPath();c.arc(0,0,54,0,tau);
          c.strokeStyle='#142137aa';c.lineWidth=10;c.stroke();
          c.beginPath();c.arc(0,0,54,begin,begin+tau*s.streak/A.pairTicks);
          c.strokeStyle='#ffe481';c.lineWidth=7;c.stroke();c.restore();
        }
        if(s.win&&now-model.arrived<1.3)for(let j=0;j<20;j++){
          const p=((now-model.arrived)*.78+j*.061)%1;
          const x=gx+sin(j*3.47)*180*p,y=gy-260*p+290*p*p+sin(j*2.12)*90*p;
          c.save();c.globalAlpha=1-p;c.translate(x,y);c.rotate(j+7*now);
          c.fillStyle=['#ffcc65','#fdeaca','#ff7468'][j%3];c.fillRect(-4,-9,8,18);c.restore();
        }
      }else{
        const [x,y]=site.from;
        if(model.guess){
          trace(c,model.guess,'#fdfce4',6,[3,15]);
          const [a,b]=model.aim;
          line(c,a-24,b,a+24,b,'#fff6dd',3);line(c,a,b-24,a,b+24,'#fff6dd',3);
        }
        plane(c,x,y,model.pitch??-.54,now,1+.035*sin(3*now));
      }
    }
    return {paint,bg,portrait,rig};
  }
  root.IslandMailView={create,cloth,plane};
})(window);
