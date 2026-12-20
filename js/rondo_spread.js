// 回廊で写し、掲載してあの子が手にした絵。読み上げの後に、当日の見開きとして綴じる。
(function(root){
  'use strict';
  const W=1000,H=1340;
  const art=key=>'images/story/late/'+key+'.webp';
  function canvas(w=W,h=H){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function paint(c,im,x,y,w,h,anchor=.5){
    const k=Math.max(w/im.naturalWidth,h/im.naturalHeight);
    const a=w/k,b=h/k;
    c.drawImage(im,(im.naturalWidth-a)/2,(im.naturalHeight-b)*anchor,a,b,x,y,w,h);
  }
  function line(c,x,y,toX,toY,color,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(toX,toY);c.stroke();
  }
  function title(c,value,x,y,size,color='#332638',width=848,anchor='left'){
    c.fillStyle=color;c.textAlign=anchor;
    c.font='700 '+size+'px "Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif';
    c.fillText(value,x,y,width);
  }
  function base(right){
    const leaf=canvas(),c=leaf.getContext('2d');
    c.imageSmoothingQuality='high';
    const gold='#956025',shade=c.createLinearGradient(right?0:W,0,right?W:0,H/5);
    for(const [x,b] of [[0,'#dcc99e'],[.038,'#f5e7c4'],[.155,'#fff5df'],[.64,'#fff9ea'],[1,'#f9ebcc']])shade.addColorStop(x,b);
    c.fillStyle=shade;c.fillRect(0,0,W,H);
    // 紙の繊維は毎回同じ。ゲームの乱数を消費しない。
    let seed=375;
    const noise=()=>((seed=Math.imul(seed,16807)>>>0)&65535)/65536;
    c.fillStyle='#a4692c11';
    for(let i=0;i<16000;i++)c.fillRect(noise()*W,noise()*H,1+noise()*5,1);
    title(c,'ミ ミ の ド ラ ゴ ン レ ー ス 紀 行',70,86,27,gold);
    title(c,right?'神 兎　／　特 別 号':'ロ ン ド 元 宮　／　水 の 回 廊',930,85,23,gold,460,'right');
    for(const y of [109,1227])line(c,70,y,930,y,'#ac8449',2);
    line(c,70,116,930,116,'#ceb17a');
    title(c,right?'神兎の観客席から':'ダコン湖のほとりから',70,1282,25,gold);
    title(c,right?'文 と 取 材　ミ ミ':'ミ ミ の 絵 地 図',930,1282,24,gold,400,'right');
    return leaf;
  }
  // 子どもに届けた航跡を載せる。掲載後に走り直した道は混ぜない。
  async function chart(page){
    const s=root.RondoWake?.restore(page.wake);
    if(!s?.finished||s.trail.length<2||!root.RondoLake)return null;
    const {box}=root.RondoLake.chart(document.createElement('div'),s,'print');
    const im=box.querySelector('img');
    await im.decode();
    return {im,route:box.querySelector('canvas')};
  }
  function make(s,relief,photo,cover,headline,last,name,map){
    const a=base(false),b=base(true),l=a.getContext('2d'),r=b.getContext('2d');
    const blue='#244568',red='#943822';
    title(l,'いちばん最初のレース',70,229,map?55:63,blue,map?552:848);
    title(l,'「だれが勝ったの？」',73,312,41);
    if(map){
      l.save();l.translate(794,243);l.rotate(.043);
      l.shadowColor='#45200954';l.shadowBlur=10;l.shadowOffsetY=5;
      l.fillStyle='#fffefa';l.fillRect(-138,-81,276,162);l.shadowColor='transparent';
      for(const pic of [map.im,map.route])l.drawImage(pic,-130,-73,260,146);
      l.restore();
    }
    l.save();l.globalCompositeOperation='multiply';paint(l,relief,70,361,860,574);l.restore();
    title(l,'速さを競い、共に走る',W/2,1013,44,blue,800,'center');
    title(l,'一着の名前は、見つかりませんでした。',70,1104,35);
    title(l,'竜も人も、まっすぐ前を向いていました。',70,1165,35);
    title(r,'一着の、そのあとで',70,229,map?55:63,red);
    const who='八着　'+name;
    title(r,who,79,307,36,blue);
    title(r,s.flagWave?'わたしも旗を振りました。':'まだ、旗が鳴っていました。',926,307,32,'#4b3a33',530,'right');
    paint(r,photo,70,361,860,574,last==='poro'?.265:.42);
    line(r,70,941,930,941,'#b58349',3);
    if(cover){
      r.save();r.translate(234,1072);r.rotate(-.055);
      r.shadowColor='#45200942';r.shadowBlur=12;r.shadowOffsetY=6;r.fillStyle='white';
      r.fillRect(-148,-99,296,198);r.shadowColor='transparent';
      paint(r,cover,-137,-88,274,176,.43);r.restore();
    }
    const left=cover?429:72;
    title(r,'きょうの表紙',left,1032,29,red);
    title(r,headline,left,1097,34,blue,926-left);
    title(r,last==='poro'?'ポロが、翼を振り返したんです！':'最後の子まで、見届けました。',left,1161,31,'#392e36',926-left);
    a.setAttribute('aria-label','いちばん最初のレース。回廊で写した竜と人。速さを競い、共に走る。');
    b.setAttribute('aria-label',who+'。'+headline+'。'+(s.flagWave?'わたしも旗を振りました。':'まだ、旗が鳴っていました。'));
    for(const el of [a,b])el.setAttribute('role','img');
    return [a,b];
  }
  function offer(host,s,source,headline,last,name){
    if(!s.readAloud||!s.rondoRead||!s.rondo?.wake||!root.RondoInk?.check(s.rondo.ink))return;
    const btn=document.createElement('button');btn.className='rs-open';btn.type='button';
    const stamp=new Image();stamp.src=art('rondo_ink');stamp.alt='';
    btn.append(stamp,'壁画の続きを開く');host.append(btn);
    btn.onclick=async()=>{
      const dlg=document.createElement('dialog'),body=document.createElement('div'),actions=document.createElement('footer');
      const close=document.createElement('button'),take=document.createElement('button');
      dlg.className='rs-print';dlg.setAttribute('aria-label','ミミの紀行　特別号の見開き');
      take.type=close.type='button';close.textContent='閉じる';take.textContent='見開きを画像で保存';take.disabled=true;
      actions.append(take,close);dlg.append(body,actions);document.getElementById('app').append(dlg);
      body.textContent='手帖を開いています…';close.onclick=()=>dlg.close();
      dlg.onclose=()=>{dlg.remove();if(btn.isConnected)btn.focus({preventScroll:true})};
      dlg.showModal();root.Sfx?.play('unfold');
      const image=new Image();image.src=art(last==='poro'?'last_wing':'shinto_stand');
      try{
        const [,,snap,map]=await Promise.all([stamp.decode(),image.decode(),source?.decode().then(()=>source,()=>null),chart(s.rondo).catch(()=>null)]);
        if(!dlg.open)return;
        const pair=make(s,stamp,image,s.cover&&snap&&!snap.classList.contains('sj-dragon')?snap:null,headline,last,name,map);
        body.replaceChildren(...pair);take.disabled=false;
        take.onclick=()=>{
          const out=canvas(W*2,H),c=out.getContext('2d');
          pair.forEach((p,i)=>c.drawImage(p,W*i,0));
          const a=document.createElement('a');a.download='ミミのドラゴンレース紀行_壁画の続き.png';
          a.href=out.toDataURL('image/png');a.click();out.width=1;
        };
      }catch(_){body.textContent='絵を読み込めませんでした。閉じてもう一度お試しください。'}
    };
  }
  root.RondoSpread={offer};
})(window);
