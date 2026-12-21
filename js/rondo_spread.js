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
  // 最後の一枚。スミカに見せた写真と同じ百分率で記録。印を残さない自由もある。
  function note(point){
    if(!point||!['x','y'].every(k=>Number.isInteger(point[k])&&point[k]>=0&&point[k]<=100))return null;
    const {x,y}=point;
    const at=(a,b,w,h)=>((x-a)/w)**2+((y-b)/h)**2<=1;
    const words=(tag,sentence,ink)=>({tag,sentence,ink});
    if(at(40,31,6,7))return words('角が、きらっ。','決勝線の先で、ポロの角がきらっと光ったんです。あの子のほうに、くるっと振り向いたとき。','振り向いたポロの角が、きらっと光った。');
    if(at(24,29,14,10)||at(34,24,7,6))return words('翼の先、ちょこん。','翼の先が、ちょこんって。……あの子に、お返事したんでしょう？','ポロの翼の先が、ちょこんと動いた。');
    if(at(76,27,17,8)||at(70,37,6,6))return words('旗で、名前を呼ぶ。','あの小さな旗、ポロにも見えてたんですね。あんなに速く飛んでいたのに。','小さな旗とポロの翼が、同じ向きに揺れた。');
    if(at(44,42,14,13))return words('目が合った！','あの子が手を伸ばしたら、ポロがこっちを向いて……あっ、目が合った！','赤い帽子の子と、ポロの目が合った。');
    if(at(10,36,7,11))return words('しっぽも、ぴん！','お返事したの、翼だけだと思ってました。……見てください、しっぽもぴんって！','翼の先と、しっぽの先。両方でお返事。');
    if(at(25,44,24,12))return words('あと、ひと跳び。','もう決勝線を越えたのに、あと、ひと跳び。あの子の旗のところまで。','決勝線の先でもう一度、翼を広げた。');
    if((x>55&&y>=39)||(y>86&&x>43))return words('待ってたのは、ポロ。','あの子、手すりから落ちそうなくらい身を乗り出して。八着のポロを、ずうっと待ってたんです。','赤い帽子の子が、手すりから身を乗り出す。');
    if(x<36&&y>81)return words('手すりの花まで。','ポロが飛んでくると、手すりの小さな花まで揺れました。……ここまで、風が来るんですね。','ポロが通ると、手すりの花が揺れた。');
    if(y>=60&&x<=55)return words('まだ、満員です。','このとき、わたし、観客席のほうを見たんです。……まだ、こんなに人がいました。','八着の子が来たときも、みんなここにいた。');
    if(y<21)return words('あの山まで、届け。','ポロが帰ってきたときの声、あの山のてっぺんまで届いたかもしれません。','あの山に届きそうな、ポロを呼ぶ声。');
    return words('決勝線の、むこう。','一着を手帖に書いたあと、もう一度、顔を上げました。みんな、ポロを呼んでました。','決勝線を過ぎても、ポロを呼ぶ声がする。');
  }
  function wingPrint(c,im,point){
    // 本編では 1:1.1、天から18%。紙面でも同じ被写体を囲み、下側の観客を切らない。
    const w=im.naturalWidth,h=im.naturalHeight;
    const px=w*point.x/100,py=(h-w*1.1)*.18+w*1.1*point.y/100;
    const view=w*574/860;
    const top=Math.max(0,Math.min(h-view,Math.max(py-view+w*.12,Math.min(py-w*.12,(h-view)*.265))));
    c.save();
    c.beginPath();c.rect(70,361,860,574);c.clip();
    c.drawImage(im,0,top,w,view,70,361,860,574);
    c.translate(70+px*860/w,361+(py-top)*860/w);
    c.shadowColor='#623120';c.shadowBlur=5;c.strokeStyle='#ffe59e';c.lineWidth=5;
    c.beginPath();c.ellipse(0,0,73,63,-.31,0,2*Math.PI);c.stroke();
    c.strokeStyle='#fff';c.lineWidth=2;
    c.beginPath();c.ellipse(2,4,76,63,-.16,0,2*Math.PI);c.stroke();
    c.restore();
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
    const detail=last==='poro'&&note(s.wingMark);
    if(detail)wingPrint(r,photo,s.wingMark);
    else paint(r,photo,70,361,860,574,last==='poro'?.265:.42);
    line(r,70,941,930,941,'#b58349',3);
    if(cover){
      r.save();r.translate(200,1083);r.rotate(-.055);
      r.shadowColor='#45200942';r.shadowBlur=12;r.shadowOffsetY=6;r.fillStyle='white';
      r.fillRect(-100,-132,200,264);r.shadowColor='transparent';
      r.imageSmoothingQuality='high';r.drawImage(cover,-94,-126,188,252);r.restore();
    }
    const left=cover?344:72;
    title(r,'きょうの表紙',left,1032,29,red);
    title(r,headline,left,1097,34,blue,926-left);
    title(r,detail?detail.ink:last==='poro'?'ポロが、翼を振り返したんです！':'最後の子まで、見届けました。',left,1161,31,'#392e36',926-left);
    a.setAttribute('aria-label','いちばん最初のレース。回廊で写した竜と人。速さを競い、共に走る。');
    b.setAttribute('aria-label',who+'。'+headline+'。'+(detail?.ink||'')+(s.flagWave?'わたしも旗を振りました。':'まだ、旗が鳴っていました。'));
    for(const el of [a,b])el.setAttribute('role','img');
    return [a,b];
  }
  // 竜舎の旗の色と、湖で開いた手帖。元の写真を切らずに紙面へ載せる。
  function cover(source,headline,credit){
    const page=canvas(),c=page.getContext('2d');
    c.imageSmoothingQuality='high';
    const gold='#b28549',blue='#112d3d',red='#9d3325',ivory='#fff5d9';
    const grade=c.createLinearGradient(0,0,W,H);
    grade.addColorStop(0,'#eee0b8');grade.addColorStop(.3,'#fff6dc');
    grade.addColorStop(.8,'#fff9e9');grade.addColorStop(1,'#efdfb5');
    c.fillStyle=grade;c.fillRect(0,0,W,H);
    c.fillStyle=blue;c.fillRect(0,0,23,H);
    line(c,33,0,33,H,gold,6);
    c.strokeStyle=gold;c.lineWidth=2;c.strokeRect(53,32,914,1276);
    title(c,'崑 崙 島　　聖 龍 レ ー ス',92,91,28,red,480);
    title(c,'神 兎 大 レ ー ス　特 別 号',929,91,26,red,394,'right');
    line(c,90,112,930,112,gold,2);
    title(c,'ミミのドラゴンレース紀行',510,201,69,blue,854,'center');
    const x=86,y=239,w=848,h=818;
    c.fillStyle=blue;c.fillRect(x,y,w,h);
    const k=Math.min(w/source.naturalWidth,h/source.naturalHeight);
    const a=source.naturalWidth*k,b=source.naturalHeight*k;
    c.drawImage(source,x+(w-a)/2,y+(h-b)/2,a,b);
    c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(x-6,y-6,w+12,h+12);
    for(const i of [-1,1]){
      const center=510+i*394;
      c.fillStyle=ivory;
      for(let j=0;j<3;j++){
        const yy=648+62*(j-1);
        if(center>510-a/2-20&&center<510+a/2+20)continue;
        c.beginPath();c.moveTo(center,yy-12);c.lineTo(center+5,yy);
        c.lineTo(center,yy+12);c.lineTo(center-5,yy);c.closePath();c.fill();
      }
    }
    title(c,headline,510,1160,49,blue,842,'center');
    line(c,90,1210,930,1210,gold,2);
    title(c,credit,88,1272,29,'#5e4233',593);
    title(c,'文　ミミ',921,1272,36,red,207,'right');
    page.setAttribute('role','img');page.setAttribute('aria-label','ミミのドラゴンレース紀行　'+headline+'　'+credit);
    return page;
  }
  // 表紙だけでも見返せる。端末への書き出しは保存を押した時に限る。
  async function present(btn,single,load){
    const dlg=document.createElement('dialog'),body=document.createElement('div'),actions=document.createElement('footer');
    const close=document.createElement('button'),take=document.createElement('button');
    dlg.className='rs-print'+(single?' rs-cover':'');dlg.setAttribute('aria-label','ミミの紀行　特別号の'+(single?'表紙':'見開き'));
    take.type=close.type='button';close.textContent='閉じる';take.textContent=(single?'表紙':'見開き')+'を画像で保存';take.disabled=true;
    actions.append(take,close);dlg.append(body,actions);document.getElementById('app').append(dlg);
    body.textContent='手帖を開いています…';close.onclick=()=>dlg.close();
    dlg.onclose=()=>{dlg.remove();if(btn.isConnected)btn.focus({preventScroll:true})};
    dlg.showModal();root.Sfx?.play('unfold');
    try{
      const pages=await load();
      if(!dlg.open)return;
      body.replaceChildren(...pages);take.disabled=false;
      take.onclick=()=>{
        const out=canvas(W*pages.length,H),c=out.getContext('2d');
        pages.forEach((p,i)=>c.drawImage(p,W*i,0));
        const a=document.createElement('a');a.download='ミミのドラゴンレース紀行_'+(single?'特別号の表紙':'壁画の続き')+'.png';
        a.href=out.toDataURL('image/png');a.click();out.width=1;
      };
    }catch(_){body.textContent='絵を読み込めませんでした。閉じてもう一度お試しください。'}
  }
  function jacket(btn,source,headline,credit){
    return present(btn,true,async()=>{
      await source.decode();
      return [cover(source,headline,credit)];
    });
  }
  function offer(host,s,source,headline,last,name,credit='取材　ミミ'){
    if(!s.readAloud||!s.rondoRead||!s.rondo?.wake||!root.RondoInk?.check(s.rondo.ink))return;
    const btn=document.createElement('button');btn.className='rs-open';btn.type='button';
    const stamp=new Image();stamp.src=art('rondo_ink');stamp.alt='';
    btn.append(stamp,'壁画の続きを開く');host.append(btn);
    btn.onclick=()=>present(btn,false,async()=>{
      const image=new Image();image.src=art(last==='poro'?'last_wing':'shinto_stand');
      const [,,snap,map]=await Promise.all([stamp.decode(),image.decode(),source?.decode().then(()=>source,()=>null),chart(s.rondo).catch(()=>null)]);
      const front=snap&&!snap.classList.contains('sj-dragon')?cover(snap,headline,credit):null;
      return make(s,stamp,image,front,headline,last,name,map);
    });
  }
  root.RondoSpread={offer,jacket,note};
})(window);
