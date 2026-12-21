// 壁画の写し。絵は原画をそのまま表示し、上の薄紙だけを指の動きに合わせて払う。
// 残すのは順番に触れた格子。端末のピクセル数やフレーム速度には依存しない。
(function(root){
  'use strict';
  const width=30,height=20,limit=96;
  const zone=q=>{
    const x=q%width,y=Math.floor(q/width);
    return x>=3&&x<=14&&y>=3&&y<=14?1:x>=18&&x<=27&&y>=8&&y<=17?2:0;
  };
  function check(seq){
    if(!Array.isArray(seq)||seq.length<2||seq.length>limit)return null;
    let seen=0;
    for(const n of seq){
      if(!Number.isInteger(n)||n<0||n>=width*height)return null;
      seen|=zone(n);
    }
    return seen===3?seq.slice():null;
  }
  function sheet(){
    const face=document.createElement('div'),art=new Image(),veil=document.createElement('canvas');
    face.className='ri-sheet';
    art.src='images/story/late/rondo_ink.webp';
    art.alt='水の回廊の写し絵。波の上を同じ方へ駆ける竜と人。';art.draggable=false;
    veil.width=720;veil.height=480;
    face.append(art,veil);
    const ctx=veil.getContext('2d');
    function blank(){
      face.classList.remove('ri-filled');
      ctx.globalCompositeOperation='source-over';
      ctx.clearRect(0,0,720,480);ctx.fillStyle='#fff3daed';ctx.fillRect(0,0,720,480);
      ctx.globalCompositeOperation='destination-out';
    }
    // 筆跡の中心だけ濃く、縁は紙肌のように残す。格子ごとに同じかすれ。
    function rub(q){
      const x=(q%width+.5)*24,y=(Math.floor(q/width)+.5)*24;
      const ink=ctx.createRadialGradient(x,y,25,x,y,119);
      ink.addColorStop(0,'#000');ink.addColorStop(.55,'#0009');ink.addColorStop(1,'#0000');
      ctx.fillStyle=ink;ctx.fillRect(x-120,y-120,240,240);
      ctx.fillStyle='#0003';
      for(let k=0;k<42;k++){
        const b=(k*127+q*17)%178-89;
        const l=90-b*b/97;
        ctx.fillRect(x-l*.8+Math.sin(k+q)*18,y+b,l*1.7,(k%3)+1);
      }
    }
    blank();
    return {face,rub,blank,done(){face.classList.add('ri-filled')}};
  }
  function keepsake(host,sequence,reader=false){
    const seq=check(sequence);
    if(!seq)return;
    const btn=document.createElement('button'),label=document.createElement('span'),paper=sheet();
    btn.className='ri-fold';btn.type='button';paper.done();
    label.textContent=reader?'「ぼくにも、写させて！」':'水の回廊　／　指の跡をたどる';
    btn.append(paper.face,label);host.append(btn);
    let play=0;
    const reply=()=>{
      if(!reader)return;
      label.textContent='「見て！　ぼくのにも翼が出た！」';
      btn.setAttribute('aria-label',label.textContent+'　もう一度写す');
    };
    btn.onclick=()=>{
      const token=++play;
      root.Sfx?.play('unfold');
      if(matchMedia('(prefers-reduced-motion:reduce)').matches){
        btn.classList.toggle('ri-zoom');reply();return;
      }
      paper.blank();
      if(reader)label.textContent='「あっ、ここにも線がある！」';
      const start=performance.now(),duration=Math.min(2600,900+seq.length*28);
      let i=0;
      function frame(now){
        if(play!==token||!btn.isConnected)return;
        const end=Math.min(seq.length,1+Math.floor((now-start)/duration*seq.length));
        while(i<end)paper.rub(seq[i++]);
        if(now-start<duration)requestAnimationFrame(frame);
        else{paper.done();reply();}
      }
      requestAnimationFrame(frame);
    };
  }
  function mount(host,{close,save,locked=false}){
    const panel=document.createElement('section'),tip=document.createElement('b'),back=document.createElement('button');
    const paper=sheet(),face=paper.face;
    panel.className='ri-panel';tip.setAttribute('aria-live','polite');
    tip.textContent='紙を指でこすって、竜と人を写そう。';
    face.tabIndex=0;face.setAttribute('role','button');face.setAttribute('aria-label','紙をこする。左右の矢印かEnterキーでも写せます。');
    back.type='button';back.className='ro-sub';back.textContent='壁画に戻る';back.onclick=close;
    panel.append(face,tip,back);host.append(panel);
    let seq=[],last=null,drag=null,seen=0,noise=-1000;
    function mark(x,y){
      if(seen===3)return;
      const n=Math.min(width-1,Math.max(0,Math.floor(x)))+Math.min(height-1,Math.max(0,Math.floor(y)))*width;
      if(n===seq.at(-1))return;
      // 長くなぞっても最初に写した場所を失わない。
      if(seq.length===limit)seq=seq.filter((v,i)=>i%2===0||zone(v)&&seq.findIndex(k=>zone(k)===zone(v))===i);
      seq.push(n);paper.rub(n);
      const now=performance.now();
      if(now-noise>100){root.Sfx?.play('rondoInk',.9+n%5*.06);noise=now;}
      const next=seen|zone(n);
      if(next===seen)return;
      seen=next;root.Sfx?.play('rondoLight',seen===3?1.5:1);
      if(seen===3){
        paper.done();tip.textContent='……ふたりとも、前を向いてるんだ。';
        face.tabIndex=-1;face.removeAttribute('role');
        if(!locked)tip.textContent+='　写し絵を紀行に挟んだ。';
        back.className='ro-primary';save(seq.slice());
      }else tip.textContent=seen===1?'翼の右下にも、足が……。':'走ってる！　左の方もこすってみよう。';
    }
    function trace(x,y){
      const [a,b]=last||[x,y],steps=Math.max(1,Math.ceil(Math.hypot(x-a,y-b)));
      for(let i=1;i<=steps&&seen!==3;i++)mark(a+(x-a)*i/steps,b+(y-b)*i/steps);
      last=[x,y];
    }
    function touch(e){
      const box=face.getBoundingClientRect();
      if(!box.width||!box.height)return;
      const clamp=n=>Math.min(1,Math.max(0,n));
      trace(clamp((e.clientX-box.left)/box.width)*width,clamp((e.clientY-box.top)/box.height)*height);
    }
    face.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||seen===3)return;
      drag=e.pointerId;last=null;face.setPointerCapture(drag);touch(e);
    };
    face.onpointermove=e=>{if(e.pointerId===drag)touch(e)};
    face.onpointerup=face.onpointercancel=face.onlostpointercapture=e=>{
      if(e.pointerId!==drag)return;
      if(e.type==='pointerup')touch(e);
      drag=null;last=null;
    };
    face.onkeydown=e=>{
      if(!['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      if(e.repeat)return;
      const right=e.key==='ArrowRight'||(e.key!=='ArrowLeft'&&seen===1);
      trace(right?23:9,right?13:8);
    };
    face.onclick=e=>{if(!e.detail)trace(seen===1?23:9,seen===1?13:8)};
    face.focus({preventScroll:true});
    return panel;
  }
  root.RondoInk={check,mount,keepsake};
})(typeof window!=='undefined'?window:self);
