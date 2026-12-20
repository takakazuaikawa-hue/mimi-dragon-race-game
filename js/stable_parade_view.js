// 竜舎の運動場。8頭とも通常レースで使用する分割原画。印刷時はマークを外し、同じ姿勢で高精細に描く。
(function(root){
  'use strict';
  const P=root.StableParade,{cast,W,H}=P;
  const {sin,cos,PI,min,max}=Math;
  const image=src=>{const im=new Image();im.src=src;return im};
  const art='images/story/late/stable_garden.webp';
  function make(){
    const bg=image(art);
    const all=cast.map(([id])=>({frames:[],rig:typeof _rcDragonRigV2==='function'?_rcDragonRigV2(id):null,
      im:image('images/dragons/'+id+'.png'),color:dragonById(id)?.color||'#9ad8ed'}));
    const ready=()=>bg.naturalWidth&&all.every(d=>d.rig?.ok||(!d.rig||d.rig.bad)&&d.im.naturalWidth);
    const decoded=()=>bg.naturalWidth&&all.every(d=>d.rig?.ok||d.im.naturalWidth);
    function rigFrame(ctx,a,id,w,phase,stride){
      const rig=a.rig;
      if(rig?.ok){
        const b=rig.rig._bbox, h=w*b.h/b.w,land=id==='fugaku';
        const wave=phase+.34*(1-sin(phase)),amp=land?0:id==='poro'?.97:.78;
        rcDrawDragonRigV2(ctx,{id,x:w*.5-4,y:h*.5-2,grounded:land,color:a.color,
          beat:{phase,extension:sin(wave),amplitude:amp,recovery:(1+cos(wave))*.5,heave:amp*sin(wave-2.67),
            power:1,mobile:true,stride,chest:.5+.5*cos(phase)},
          scale:h/(RC_DSP_H*(RC_SIZE_MUL[id]||1))});
      }else if(a.im.naturalWidth){
        const h=w*a.im.naturalHeight/a.im.naturalWidth;
        ctx.drawImage(a.im,-w*.5,-h*.5,w,h);
      }
    }
    // 指を動かしている間は竜ごとに一周分だけ再利用。静止画は分割原画から描き直す。
    function dragon(ctx,poses,i,animate){
      const [x,y,d,r,u,v]=poses[i],a=all[i],[id,,,w]=cast[i];
      ctx.save();ctx.translate(x,y);ctx.scale(d,1);ctx.rotate(r/100);
      if(animate&&a.rig?.ok){
        const land=id==='fugaku',steps=20;
        const j=Math.round((land?v:u)*steps/(200*PI))%steps;
        let frame=a.frames[j];
        if(!frame){
          const b=a.rig.rig._bbox,angle=j*PI*2/steps;
          frame=document.createElement('canvas');
          frame.width=Math.ceil(w*1.32);frame.height=Math.ceil(w*b.h/b.w*1.48);
          const c=frame.getContext('2d');
          c.translate(frame.width*.5,frame.height*.5);
          rigFrame(c,a,id,w,land?0:angle,land?angle:0);
          a.frames[j]=frame;
        }
        ctx.drawImage(frame,-frame.width*.5,-frame.height*.5);
      }else rigFrame(ctx,a,id,w,u/100,v/100);
      ctx.restore();
    }
    function paint(canvas,poses,s=null){
      const ctx=canvas.getContext('2d',{alpha:false});
      const scale=canvas.width/W;
      ctx.setTransform(scale,0,0,scale,0,0);
      if(bg.naturalWidth)ctx.drawImage(bg,0,0,W,H);
      else{ctx.fillStyle='#193a46';ctx.fillRect(0,0,W,H)}
      const t=s?s.i/60:0,order=cast.map((_,i)=>i).sort((a,b)=>poses[a][1]-poses[b][1]);
      const ink=ctx.createLinearGradient(0,60,0,H);
      ink.addColorStop(0,'#0f304300');ink.addColorStop(.38,'#15223830');
      ink.addColorStop(.87,'#170f2d21');ink.addColorStop(1,'#180c28a6');
      ctx.fillStyle=ink;ctx.fillRect(0,0,W,H);
      for(const i of order){
        const [x,y]=poses[i],w=cast[i][3],land=i===6;
        const ty=land?y+w*.23:max(435+y*.2,y+99);
        const opacity=(land?.56:.36)*min(1,310/(ty-y));
        const shade=ctx.createRadialGradient(0,0,0,0,0,1);
        shade.addColorStop(0,'rgba(26,13,18,'+opacity+')');shade.addColorStop(1,'rgba(38,15,6,0)');
        ctx.save();ctx.translate(x,ty);ctx.scale(w*.51,w*.113);
        ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
      }
      const live=s&&!s.finished;
      if(live){
        const [p]=s.actors;
        ctx.save();
        if(s.moves.length){
          ctx.beginPath();ctx.moveTo(p.x,p.y);
          for(const v of s.moves)ctx.lineTo(v.x,v.y);
          ctx.lineWidth=7;ctx.setLineDash([4,17]);ctx.lineCap='round';ctx.strokeStyle='#ffe9a5';
          ctx.shadowColor='#172429';ctx.shadowBlur=5;ctx.stroke();
        }
        ctx.restore();
        // 最後尾までの経路だけを金の光が流れる。
        const path=s.path;
        for(let i=path.length-1;i>0;i--){
          const [x,y,d]=path[i];
          if(s.length-d>max(112,161*(s.heads.length-1)))break;
          if(i%3)continue;
          ctx.beginPath();ctx.arc(x,y,3+sin(d*.025-t*4),0,PI*2);ctx.fillStyle='#ffeb9ab0';ctx.fill();
        }
      }
      for(const i of order){
        const [x,y]=poses[i];
        if(live){
          const a=s.actors[i],dt=(s.i-a.joined)/60;
          ctx.save();ctx.translate(x,y);
          if(a.rank<0||i===0){
            ctx.save();
            ctx.beginPath();ctx.ellipse(0,9,cast[i][3]*.52,cast[i][3]*.34,0,0,PI*2);
            ctx.fillStyle=i?'#183f4b21':'#ffdd8e38';ctx.fill();
            ctx.strokeStyle='#1e211a8c';ctx.lineWidth=i?4:7;ctx.stroke();
            ctx.lineWidth=i?2.5:4.5;ctx.strokeStyle=i?'#fef9dcba':'#ffe488';
            if(i)ctx.setLineDash([5,10]);ctx.lineDashOffset=-t*20;
            ctx.stroke();ctx.restore();
          }
          if(i&&a.rank>=0&&dt<.74){
            const life=dt/.74;
            ctx.globalAlpha=1-life;
            for(let j=0;j<14;j++){
              ctx.save();ctx.rotate(j*PI/7);ctx.translate(65+92*life,0);
              ctx.rotate(j+t*4);ctx.fillStyle=j%2?'#ffce50':'#fff8d5';ctx.fillRect(-6,-6,12,12);ctx.restore();
            }
          }
          ctx.restore();
        }
        dragon(ctx,poses,i,!!s);
      }
      if(live){
        const [x,y]=poses[0];
        ctx.save();ctx.translate(x,y-69+4*sin(t*6));ctx.beginPath();
        ctx.moveTo(-16,-17);ctx.lineTo(0,1);ctx.lineTo(16,-17);
        ctx.closePath();ctx.fillStyle='#ffe465';ctx.strokeStyle='#5b2c18';ctx.lineWidth=3;ctx.fill();ctx.stroke();
        ctx.restore();
      }
    }
    return {paint,ready,decoded};
  }
  function print(view,shot){
    const out=document.createElement('canvas');
    out.width=1600;out.height=2000;view.paint(out,shot.poses);
    const c=out.getContext('2d');
    c.textAlign='center';c.fillStyle='#fff7dd';c.shadowColor='#1a140f';c.shadowBlur=6;c.shadowOffsetY=2;
    c.font='bold 38px "Yu Mincho",serif';
    c.fillText('ミミのドラゴンレース紀行　　竜舎の庭で',400,941);
    c.font='18px sans-serif';
    c.fillText(shot.heads.map(i=>commentaryName(cast[i][0])).join('　・　'),400,979,734);
    out.toBlob(blob=>{
      if(!blob)return;
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);
      a.download='ミミのドラゴンレース紀行_八頭の記念写真.png';
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    },'image/png');
  }
  root.StableParadeView={make,print,art};
})(window);
