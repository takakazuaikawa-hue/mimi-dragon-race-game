// 設営の下見図。水面と風は見た目だけ動き、開通する帯は本番と同じ曲線。
(function(root){
  'use strict';
  const W=root.ShintoWorks,{sin,cos,PI}=Math;
  // 絵の上の応援席と、押せる位置には同じ座標を使う。
  function seat(report,m){
    const t=W.site(m.post),q=50+report.curve(t);
    return {x:q+(q>50?-16:16),y:100-t*100};
  }
  function view(canvas,section){
    const def=W.sections[section],c=canvas.getContext('2d',{alpha:false});
    const art=new Image();art.src='images/story/late/course_'+def.id+'.webp';
    canvas.width=canvas.height=1000;
    const actors=def.workers.map(id=>{
      const sprite=new Image();sprite.src='images/dragons/'+id+'.png';
      const rig=typeof _rcDragonRigV2==='function'?_rcDragonRigV2(id):null;
      return {id,rig,sprite};
    });
    function paintPath(points,stroke,width,dash=[],offset=0){
      if(points.length<2)return;
      c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
      c.lineWidth=width;c.strokeStyle=stroke;c.setLineDash(dash);c.lineDashOffset=offset;
      c.stroke();c.setLineDash([]);
    }
    function disc(x,y,r,fill,stroke,w=.4){
      c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=fill;c.fill();
      if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
    }
    function mark(x,y,label,color,size=3.8){
      c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='900 '+size+'px sans-serif';
      c.fillText(label,x,y+.2);
    }
    function hazard(p,gravel){
      const [x,t,r]=p,y=100-t;
      c.save();
      const edge=gravel?'#ffe887':'#ffd8ac';
      c.setLineDash([1.8,1.6]);disc(x,y,r,gravel?'#6226007d':'#44150026',edge,.42);c.setLineDash([]);
      if(gravel){
        c.clip();
        for(let i=-3;i<4;i++)paintPath([[x-r,y+r+4*i],[x+r,y-r+4*i]],'#ffbd5394',1);
        disc(x,y,3.5,'#2c1b12d9',edge);mark(x,y,'!',edge,5);
      }
      c.restore();
    }
    function current(now,report){
      if(section===1)return;
      for(let j=0;j<5;j++){
        const y=100-W.site(j)*100,force=report.drift[j],side=Math.sign(force);
        if(Math.abs(force)<3)continue;
        c.save();c.globalAlpha=.62;
        for(let n=0;n<4;n++){
          const x=50+side*((n*26+now*15+j*6)%104-52),top=y+sin(now*2+n)*1.12;
          paintPath([[x-side*7,top],[x,top],[x-side*2,top-1.3]],'#e1ffff',.48);
          paintPath([[x,top],[x-side*2,top+1.4]],'#fff',.48);
        }
        c.restore();
      }
    }
    function ribbon(report,progress,now,finished){
      const bands=report.marks.map(m=>[m.x,100-m.t*100]);
      const pts=report.marks;
      const edge=side=>pts.map(m=>[m.x+side*m.radius,100-m.t*100]);
      const bank=edge(-1),far=edge(1);
      c.beginPath();
      for(const [x,y] of bank.concat(far.slice().reverse()))c.lineTo(x,y);
      c.closePath();c.fillStyle=finished?['#01eee653','#a0835b9e','#6acaf967'][section]:'#0a534768';c.fill();
      for(const shore of [bank,far]){
        paintPath(shore,'#05252c99',.86);
        paintPath(shore,'#fff4c6',.34);
        paintPath(shore,'#e4ffff',.78,[.5,3],now*3.4);
      }
      if(section===1)for(const post of W.posts(report)){
        const t=W.site(post-1);
        const paved=pts.filter(m=>Math.abs(m.t-t)<.155).map(m=>[m.x,100-m.t*100]);
        paintPath(paved,'#413c3c',9.8);paintPath(paved,'#d6b882',9.3,[2.15,.23]);
        paintPath(paved,'#fff4ce',8.8,[.19,2.2]);
      }
      for(let i=1;i<pts.length;i++)if(pts[i].issue){
        paintPath([bands[i-1],bands[i]],'#e9452b64',pts[i].radius*2);
      }
      paintPath(bands,'#083637dc',1.45);paintPath(bands,finished?'#ffe190':'#aaffef',.63,[1.9,1.45],now*3.4);
      const done=bands.slice(0,1+Math.floor(progress*160));
      if(done.length>1){
        paintPath(done,'#653b14',1.75);paintPath(done,'#ffda7c',1.15);paintPath(done,'#fff9be',.52);
      }
      if(progress===0&&!finished){
        for(const p of report.problems){
          disc(p.x,100-p.t*100,2.65,'#9f2717','#fff');mark(p.x,100-p.t*100,'!','#fff',4.2);
        }
      }
    }
    function sail(actor,x,y,t,k,side=1){
      const {id,rig,sprite}=actor,ground=id==='fugaku',h=id==='poro'?6.3:8.6;
      const phase=t*(ground?10:9)+k,heave=ground?0:sin(phase-2.67);
      c.save();c.translate(x,y);c.scale(.1*side,.1);
      c.beginPath();c.ellipse(0,29,h*7,h*1.85,0,0,PI*2);c.fillStyle='#0a152e6c';c.fill();
      c.translate(0,heave*6);
      if(rig?.ok){
        const b=rig.rig._bbox;
        rcDrawDragonRigV2(c,{id,x:b.w*h*5/b.h-3,y:h*5-1,grounded:ground,color:dragonById(id).color,
          beat:{phase,extension:sin(phase),amplitude:ground?0:.88,recovery:(1+cos(phase))*.5,heave,power:1,mobile:true,stride:t*14,chest:.5+.5*sin(t*4)},
          scale:h*10/(RC_DSP_H*(RC_SIZE_MUL[id]||1))});
      }else if(sprite.naturalWidth)c.drawImage(sprite,-h*10,-h*7.5,h*20,h*15);
      c.restore();
    }
    function draw(report,now,opts){
      const {active,progress,testing,built,tool}=opts;
      c.setTransform(10,0,0,10,0,0);c.lineCap='round';c.lineJoin='round';
      if(art.naturalWidth)c.drawImage(art,0,0,100,100);
      else {c.fillStyle='#233b46';c.fillRect(0,0,100,100)}
      current(now,report);
      if(!built&&!testing){
        for(const b of def.rocks)hazard(b,false);
        if(section===1)for(const b of W.bed)hazard(b,true);
      }
      if(opts.ghost&&!testing&&!built){
        const path=opts.ghost.marks.map(m=>[m.x,100-m.t*100]);
        paintPath(path,'#162638dd',1.95,[2,1.5]);
        paintPath(path,'#ffd791',1.05,[2,1.5]);
      }
      ribbon(report,progress,now,built);
      const watch=report.stands[opts.lens];
      if(watch&&!testing){
        const [a,b]=watch.zone;
        const track=report.marks.filter(m=>m.t>=a&&m.t<=b);
        for(const side of [-1,1]){
          const strip=track.map(m=>[m.x+side*m.radius,100-m.t*100]);
          paintPath(strip,'#431922',1.55);
          paintPath(strip,watch.ok?'#ffdf6c':'#fff9bc',.86);
        }
        if(watch.id==='poro'||watch.id==='souten'){
          paintPath([[track[0].x,100-a*100],[track.at(-1).x,100-b*100]],'#fff99c',.74,[1,1],now*3);
        }
        // 対象区間の芯を通す。横へ一律にずらすと、迂回した小島の上を走ってしまう。
        if(!opts.dragging){
          const phase=(now*.38+.45)%1,at=a+(b-a)*phase;
          const x=50+report.curve(at),y=100-at*100;
          const toward=report.curve(Math.min(1,at+.045))-report.curve(Math.max(0,at-.045));
          const direction=Math.abs(toward)>.4?Math.sign(toward):x>50?-1:1;
          c.save();
          c.globalAlpha=W.between(phase,0,.14)*(1-W.between(phase,.87,1));
          const head=track.filter(q=>q.t<=at&&q.t>=at-.075).map(q=>[q.x,100-q.t*100]);
          paintPath(head,'#22413999',2.1);paintPath(head,watch.ok?'#fff3aa':'#f1fcff',1.18);
          sail(actors[opts.lens],x,y,now,opts.lens,direction);
          c.restore();
        }
      }
      if(opts.scale?.length){
        // 杭や指先に短い金色の区間が隠れないよう、目盛りは一段上に置く。
        const y=100-W.site(active)*100-6.4;
        paintPath([[13,y],[87,y]],'#0b1424df',3.4);
        for(const bar of opts.scale){
          const line=[[49.5+bar.from,y],[50.5+bar.to,y]];
          paintPath(line,bar.glow?'#ffcb38':'#46f4fa',2.16);
          paintPath(line,'#fff9ce',.31);
        }
        const pin=report.values.pins[active],x=50+pin;
        const bar=opts.scale.find(a=>a.from<=pin&&pin<=a.to);
        disc(x,y,1.32,bar?.glow?'#ffdb47':bar?'#afffff':'#ff7565','#152034',.53);
      }
      for(let j=0;j<5;j++){
        const v=W.site(j),x=50+report.values.pins[j],y=100-v*100;
        const q=50+report.curve(v),held=W.posts(report).includes(j+1);
        if(testing||built){
          for(const side of [-1,1]){
            const dx=q+side*6.2;
            disc(dx,y,1.05,'#fffbca','#4a301b',.4);
            paintPath([[dx,y],[dx,y-4]],'#5a371f',.51);
            c.beginPath();c.moveTo(dx,y-4);c.lineTo(dx+side*3.5,y-3.1+sin(now*6+j)*.37);c.lineTo(dx,y-2);c.fillStyle=held?'#ffda3c':'#cf3429';c.fill();
          }
          continue;
        }
        paintPath([[x,y],[q,y]],'#402619',1);paintPath([[x,y],[q,y]],'#ffdd86',.55);
        disc(q,y,1.53,'#eaffff','#124242');
        if(opts.proposal?.j===j&&!tool){
          const left=opts.proposal.x+50;
          if(Math.abs(left-x)>4){
            paintPath([[x,y],[left,y]],'#032c32',1.4,[1,1]);
            paintPath([[x,y],[left,y]],'#8affdb',.7,[1,1]);
          }
          disc(left,y,3.25+.3*sin(now*5),'#085f57b8','#bcffe0',.53);
          mark(left,y,'＋','#e0ffdc',4);
        }
        const lit=tool||j===active;
        if(lit)disc(x,y,5.1+.23*sin(now*6),'#ffdc6744','#fff5b9',.53);
        disc(x,y+.7,3.9,'#180f1199');
        disc(x,y,3.86,held?'#96251e':lit?'#88551d':'#082d3b','#ffdc84',.53);
        disc(x,y,3.18,'#0000','#fff5bb89',.17);
        mark(x,y,String(j+1),held?'#fff7bf':'#fff');
        if(held){
          disc(x+3.1,y-3,1.81,'#ffce56','#422c12',.24);
          mark(x+3.1,y-3,'✦','#532313',2.8);
        }
      }
      for(const y of [4.1,95.9]){
        paintPath([[42,y],[58,y]],'#4b1912',1.5);
        paintPath([[42,y],[58,y]],'#fff5d1',1.04,[1.6,1.6]);
        for(const x of [42,58])disc(x,y,.93,'#ffc763','#662919');
      }
      if(built||testing)for(const [i,m] of report.stands.entries()){
        if(!m.ok||testing&&progress<W.site(m.post))continue;
        const {x,y}=seat(report,m);
        const im=actors[i].sprite;
        disc(x,y,6.25,'#322119','#ffe87c',.65);disc(x,y,5.48,'#133f4b','#deb64b',.22);
        if(im.naturalWidth){
          c.save();c.clip();
          const h=12*im.naturalHeight/im.naturalWidth;
          c.drawImage(im,x-6,y-h*.5,12,h);c.restore();
        }
      }
      if(testing){
        const fade=W.between(progress,0,.16)*(1-W.between(progress,.84,1));
        actors.forEach((a,i)=>{
          const shift=i-(actors.length-1)*.5;
          const seen=report.stands[i].ok,instant=progress*6.28;
          const surge={raiou:.076,poro:.013,glaze:-.053,fugaku:0,goka:-.105*sin(instant),
            yomi:.087,souten:-.097*cos(instant*.6),phenix:-.026+.1*W.between(progress,.72,.95)};
          const at=W.clamp(progress+fade*surge[a.id],.025,.965),x=50+report.curve(at)+shift*7.4;
          if(seen&&at>=report.stands[i].zone[0]&&at<=report.stands[i].zone[1]){
            const glow=c.createRadialGradient(x,100-at*100,0,x,100-at*100,9);
            glow.addColorStop(0,'#fff9abec');glow.addColorStop(1,'#ffda6500');disc(x,100-at*100,9,glow);
          }
          sail(a,x,100-100*at,now,i);
        });
      }
    }
    return {draw,art,actors};
  }
  root.ShintoSurvey={view,seat};
})(window);
