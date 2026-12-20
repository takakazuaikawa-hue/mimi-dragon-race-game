// ダコン湖。表紙を決めた後、ページから起きた風が湖を渡る。
// 原画の水面だけに波紋を描く。触れた場所の水音、元宮で鳴らした鐘の記録は演出専用。
(function(root){
  'use strict';
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
  const TAU=2*Math.PI;
  const stamps=new WeakSet();
  function read(p){stamps.add(p);}
  function mount(field,image,p,s,replay=false){
    const first=replay||stamps.delete(p);
    const canvas=document.createElement('canvas');
    canvas.className='sg-lake';
    canvas.setAttribute('aria-hidden','true');
    canvas.width=1088;canvas.height=680;
    const c=canvas.getContext('2d');
    if(!c||typeof Path2D==='undefined')return;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
    const record=s.rondoRead&&root.RondoHarbor?.stamp(s.rondo?.harbor);
    const tones=root.RondoHarbor?.tones||[1,1.125,1.25,1.5,1.25,1.5,1.875,2];
    const melody=record?.best?record.song:0b10100101;
    const lake=new Path2D('M240 369 Q439 359 626 368 L608 437 580 471 535 488 530 555 501 611 494 560 465 560 471 532 468 490 388 488 384 532 390 567 369 583 329 560 308 510 316 443 254 433 Z');
    c.setTransform(1.6,0,0,1.6,0,-340);
    const ripples=[],drops=[];
    let time=0,elapsed=-1,end=6.8,frame=0,beat=0,begin=0,previous=-Infinity;
    // 低い太陽から見た羽先。対岸の霧と水鏡の距離は別々に縮む。
    const edge=[[383,345],[402,336],[422,326],[438,315],[454,298],[470,292],
      [489,294],[507,296],[526,301],[546,307],[568,314],[591,325]];
    const stones=[[302,404],[553,427],[360,466],[487,404],[554,461],[324,437],[443,469],[382,402]];
    for(let i=0;i<94;i++){
      const x=229+(i*141.291)%403,y=374+(i*51.911)%170;
      drops.push([x,y,(i*21.707)%TAU,2+(i*.379)%7]);
    }
    function glow(x,y,rx,ry,strength,tint){
      if(strength<=.001)return;
      c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha=clamp(strength);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,tint||'#ffe6a4');g.addColorStop(.4,'#ffdb886b');g.addColorStop(1,'#fffcc900');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    function light(x,y,w,r,a){
      c.globalAlpha=clamp(a);c.fillStyle='#fff8c5';
      c.beginPath();c.ellipse(x,y,w,r,0,0,TAU);c.fill();
    }
    function echo(x,y,at,note,manual){
      if(ripples.length>=14)ripples.shift();
      ripples.push({x,y,at});
      if(manual||first)root.Sfx?.play('lakeNote',tones[note]);
    }
    function water(t){
      c.save();c.clip(lake);
      for(const [x,y,phase,w] of drops){
        const v=Math.pow(Math.max(0,Math.sin(2.63*t+phase)),5);
        if(v<.04)continue;
        light(x+Math.sin(t*2+phase)*6,y+1.2*Math.cos(phase+t*4),v*w,.53,v*.55);
      }
      for(const r of ripples){
        const u=t-r.at;
        if(u<0||u>2.2)continue;
        glow(r.x,r.y,18+u*30,5+u*10,.42*Math.exp(-u*3));
        // 水面波は円形。手前ほど水面を見下ろす角度が大きくなる。
        const perspective=.11+clamp((r.y-372)/245)*.29;
        for(let i=0;i<3;i++){
          const age=u-i*.14;
          if(age<0)continue;
          const radius=(7+74*age)*(1-.17*age);
          c.globalAlpha=clamp(1-age/1.92)**2*(1-i*.18);
          c.lineWidth=1.35-i*.21;c.strokeStyle='#ffedaf';
          c.beginPath();
          c.ellipse(r.x,r.y,radius,perspective*radius,0,.07,3.02);
          c.ellipse(r.x,r.y,radius*.98,perspective*radius+.36,0,3.17,6.18);c.stroke();
        }
      }
      c.restore();
    }
    function dawn(t){
      const level=clamp((t-.4)/1.95)*clamp((6.4-t)/2.8);
      glow(377,361,104,104,.32*level);
      for(const side of [1,-1]){
        for(let i=0;i<edge.length;i++){
          const [u,y]=edge[i],x=side===1?u:753-u;
          if(x<265)continue;
          const fade=clamp((t-.48-i*.11)*1.42)*clamp((5.9+i*.06-t)/3.6);
          const shine=Math.exp(-Math.pow(t-1.15-i*.139,2)*4);
          const energy=.27*fade+.31*shine;
          glow(x,y+3,24,13,energy);
          glow(x,738-y,31,7,energy*.9);
          if(i>0){
            const w=side===1?edge[i-1][0]:753-edge[i-1][0];
            c.strokeStyle='#fff3ca';c.lineWidth=1.15;c.globalAlpha=clamp(energy);
            c.beginPath();c.moveTo(w,edge[i-1][1]);c.lineTo(x,y);c.stroke();
          }
          light(x,y,2.3,1.8,shine);
        }
      }
      glow(279,458,75,52,.32*Math.exp(-Math.pow(t-.44,2)*3));
      for(let i=0;i<18;i++){
        const r=(t-.4-i*.056)*.36;
        if(!(r>0&&r<1))continue;
        const x=278+r*219+16*Math.sin(7*r+i),y=459-147*r+Math.cos(i*4.6+r*5)*32;
        const alpha=Math.sin(r*Math.PI)**2;
        glow(x,y,6,6,.37*alpha);
        light(x,y,1.9,1.3,alpha);
      }
    }
    function render(t){
      c.clearRect(0,0,680,850);
      c.globalCompositeOperation='lighter';
      dawn(t);water(t);
      c.globalAlpha=1;
    }
    function tick(now){
      frame=0;
      if(!field.isConnected)return;
      if(!begin)begin=now;
      time=(now-begin)/1000;
      if(!document.hidden&&time-elapsed>=.032){
        if(elapsed<0&&first)root.Sfx?.play('lakeBreeze');
        while(beat<8&&time>=.52+beat*.33){
          const at=.52+beat*.33;
          if((melody&(1<<beat))&&time-at<.32)echo(...stones[beat],at,beat,false);
          beat++;
        }
        elapsed=time;render(time);
      }
      if(time<end)frame=requestAnimationFrame(tick);
      else c.clearRect(0,0,680,850);
    }
    function respond(e){
      const now=performance.now();
      if(now-previous<110||!field.isConnected)return;
      previous=now;
      const rect=field.getBoundingClientRect(),point=e.detail||e.type==='pointermove';
      const x=point?clamp((e.clientX-rect.left)*680/rect.width,259,596):387;
      const y=point?clamp((e.clientY-rect.top)*850/rect.height,385,466):418;
      const note=Math.floor(clamp((x-259)/338)*8);
      const center=clamp(x,y>428?328:263,y>430?559:589);
      if(!begin)begin=now;
      const at=(now-begin)/1000;
      echo(center,y,at,note,true);
      if(reduced)return;
      end=Math.max(end,at+2.24);
      if(!frame)frame=requestAnimationFrame(tick);
    }
    field.append(canvas);
    const target=document.createElement('button');
    target.type='button';target.className='sg-pool';target.setAttribute('aria-label','ダコン湖の水面に触れる');
    target.addEventListener('click',respond);
    target.addEventListener('pointermove',e=>{if(e.buttons===1&&e.isPrimary)respond(e);});
    field.append(target);
    function ready(){
      if(!field.isConnected)return;
      if(reduced){
        if(first)root.Sfx?.play('lakeNote');
        render(2.47);
      }else frame=requestAnimationFrame(tick);
    }
    if(image.complete)requestAnimationFrame(ready);
    else image.addEventListener('load',ready,{once:true});
  }
  function reopen(p,s,anchor){
    const item=LIFE_ASSETS.find(d=>d.id==='holy_blessing');
    if(!item||!s?.readAloud||!p.shingan?.festival?.active?.receipt?.success)return;
    const dlg=document.createElement('dialog');
    dlg.className='sg-memento';dlg.setAttribute('aria-label','聖龍の加護');
    const add=(tag,content)=>{
      const el=document.createElement(tag);
      if(content)el.textContent=content;
      dlg.append(el);return el;
    };
    const field=add('section');
    field.className='sj-sanctuary sj-blessed';
    const im=new Image();im.className='sj-wall';im.alt='湖に翼が映った日のミミとポロ';
    im.src='images/story/late/lake_grace.webp';
    const label=document.createElement('b');label.textContent=item.name;
    field.append(im,label);
    add('small',s.rondoRead&&root.RondoHarbor?.stamp(s.rondo?.harbor)?.best?'水面に触れると、霧港で鳴らした鐘の音。':'水面に触れると、小さな鈴の音。');
    add('p',item.description);
    const sum=add('div');
    for(const [title,value] of [['生活資産の評価額',fmtCoins(item.value)],['救済の基礎額に加算','＋'+fmtCoins(item.rescueBonus)]]){
      const line=document.createElement('div'),b=document.createElement('b');
      b.textContent=value;line.append(title,b);sum.append(line);
    }
    add('small','救済額には上限があります。加護は一度だけ計上されます。');
    const close=add('button','閉じる');
    close.type='button';close.className='sg-return';close.autofocus=true;
    close.onclick=()=>dlg.close();
    dlg.onclose=()=>{dlg.remove();if(anchor.isConnected)anchor.focus({preventScroll:true});};
    document.getElementById('app').append(dlg);dlg.showModal();
    mount(field,im,p,s,true);
  }
  root.ShinganLake={read,mount,reopen};
})(window);
