// 奥の回廊。斜め上からの平行投影で、段差・岸・扉と同じ位置をタップできるようにする。
// 背景と石積みだけを静止面に描く。風、光、水紋、影、足どりは手番の間も動く。
(function(root){
  'use strict';
  const R=root.RondoRuins,{X,Y,W,H,N,at}=R;
  const cell=94,rise=80,top=143,left=114,width=980,height=1260;
  const pi=Math.PI,TAU=pi*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const tone={yard:'#ffe7ad',pool:'#85fffe',well:'#fff6ab',vault:'#e8c3ff',run:'#ffb584',fern:'#ccff7a',wing:'#81e1ff',belfry:'#ffdd8b',stands:'#ffe5c5'};
  const img=name=>{const a=new Image();a.src=name;return a};
  const files='images/story/late/rondo_';
  function prepare(outfit){
    const art={
      hero:img('images/cast/mimi/mimi_'+outfit+'_mini.png'),poro:img('images/dragons/poro.png'),
      walk:img(outfit==='jungle'?'images/scene/konron/mimi_walk.webp':files+'walk_'+outfit+'.webp'),
      wing:img(files+'turn.webp'),
      relics:img(files+'relics.webp'),court:img(files+'court.webp'),
      stone:img(files+'masonry.webp'),floor:img(files+'paving.webp'),water:img(files+'basin.webp'),falls:img(files+'falls.webp')
    };
    // 石１個を描くたびに原画全体の縮小をやり直さない。切り出し時の座標は原画基準。
    const tiles=new Map();
    const ready=Promise.allSettled(Object.values(art).map(async f=>{
      await f.decode();
      if(![art.relics,art.court,art.stone,art.floor,art.wing].includes(f))return;
      const half=document.createElement('canvas');half.width=f.naturalWidth/2;half.height=f.naturalHeight/2;
      const c=half.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(f,0,0,half.width,half.height);
      tiles.set(f,half);
    }));
    return {art,tiles,ready};
  }
  function mount(host,run,outfit,calm,paused=()=>false,resources=prepare(outfit)){
    const paper=document.createElement('canvas'),surface=document.createElement('canvas');
    surface.className='rd-surface';surface.width=paper.width=width;surface.height=paper.height=height;
    paper.className='rd-terrain';paper.setAttribute('aria-hidden','true');host.append(paper,surface);
    const ink=paper.getContext('2d',{alpha:false,willReadFrequently:true}),live=surface.getContext('2d');
    let g=ink,scene,signature='',dead=false,time=0,frame=0,clock=0,last=0,anim=null,aim=[],focus=-1,fly=false;
    let prediction=null,dirty=true;
    const actions=[],lights=[];
    const {art,tiles,ready}=resources;
    const {hero,poro,relics,court,stone,floor,water,falls,walk,wing}=art;
    const direction=(a,b)=>(Math.round(Math.atan2(X(b)-X(a),Y(a)-Y(b))*6/pi)+12)%12;
    let facing=6,returnFlight=null;
    function stamp(f,x,y,a,b,u,v,w,h){
      const tile=tiles.get(f);
      if(tile)g.drawImage(tile,x/2,y/2,a/2,b/2,u,v,w,h);
      else g.drawImage(f,x,y,a,b,u,v,w,h);
    }
    const loaded=a=>a.complete&&a.naturalWidth;
    let stage3=null;
    function localStage(){
      if(dead||!root.RondoRuinsStage||typeof rcLoadChaseRuntime!=='function')return;
      Promise.all([rcLoadChaseRuntime(),floor.decode(),stone.decode()]).then(()=>{
        if(dead||!root.THREE)return;
        stage3=root.RondoRuinsStage.create(root.THREE,{stone,floor});signature='';
      }).catch(e=>{if(!dead)console.warn('元宮の石段を軽量表示に切り替えます',e)});
    }
    stage3=root.RondoRuinsStage?.background?.(()=>{signature=''},localStage);
    if(!stage3)localStage();
    // 動く駒の画像を読むたびに、床全体を描き直さない。
    ready.then(()=>{if(!dead)signature=''});
    const css=(rgb,a)=>'rgba('+rgb+','+a+')';
    function line(points,c,weight=2,fill=false){
      g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
      if(fill){g.closePath();g.fillStyle=c;g.fill()}
      else{g.lineWidth=weight;g.strokeStyle=c;g.stroke()}
    }
    function oval(x,y,w,h,c,stroke=0,rot=0){
      g.beginPath();g.ellipse(x,y,w,h,rot,0,TAU);
      if(stroke){g.lineWidth=stroke;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}
    }
    function halo(x,y,r,c){
      const k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,c);k.addColorStop(1,'transparent');
      g.fillStyle=k;g.fillRect(x-r,y-r,2*r,2*r);
    }
    function text(t,x,y,size,c='#fff7dc'){
      g.font='bold '+size+'px "Yu Mincho",serif';g.textAlign='center';g.textBaseline='middle';
      g.lineWidth=5;g.strokeStyle='#031c27ed';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y);
    }
    function star(x,y,r,c){
      g.beginPath();g.moveTo(x,y-r);
      for(let j=1;j<=4;j++){
        const a=j*pi/2-pi/2;
        g.quadraticCurveTo(x,y,x+Math.cos(a)*r*.79,y+Math.sin(a)*r);
      }
      g.fillStyle=c;g.fill();
    }
    function coordinates(i){
      return [left+X(i)*cell,top+Y(i)*rise-(scene.height[i]||0)*74];
    }
    function pick(clientX,clientY){
      const b=surface.getBoundingClientRect();
      const x=(clientX-b.left)*width/b.width,y=(clientY-b.top)*height/b.height;
      if(y<top+28){
        for(const i of scene.doors)if(Math.abs(coordinates(i)[0]-x)<94)return i;
      }
      let best=-1,d=1e4;
      for(let i=0;i<N;i++){
        const [u,v]=coordinates(i),dx=(u-x)/cell,dy=(v-y+(scene.doors.includes(i)?-21:0))/rise;
        if(Math.abs(dx)>.57||Math.abs(dy)>.72)continue;
        const score=dx*dx+dy*dy;
        if(score<d){best=i;d=score}
      }
      return best;
    }
    function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
    function rock(image,x,y,w,h,i,c){
      if(loaded(image)){
        const sx=310,sy=Math.min(420,Math.max(60,310*h/w));
        stamp(image,(i*131)%890,(i*73)%800,sx,sy,x,y,w,h);
      }else rect(x,y,w,h,'#8f9889');
      if(c)rect(x,y,w,h,c);
    }
    function leaf(x,y,r,a,b){
      g.save();g.translate(x,y);g.rotate(a);
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-r*.5,-r*.68,0,-r);
      g.quadraticCurveTo(r*.42,-r*.4,0,0);
      g.fillStyle=b;g.fill();line([[0,0],[0,-r*.72]],'#cdff9b51',1.1);g.restore();
    }
    function tuft(x,y,n){
      oval(x,y,21,9,'#00292058');
      for(let k=0;k<n;k++){
        const a=Math.sin(k*191+x*13+y)*1.82;
        leaf(x,y,9+12*(.5+.5*Math.sin(y+x*k+7)),a,['#284b22','#467321','#98b739','#449147','#a3c284'][k%5]);
      }
    }
    function pillar(x,y,k){
      oval(x+7,y+7,46,34,'#041b27b0');
      for(let j=0;j<3;j++){
        const r=[41,33,40][j],dy=y-6-j*15;
        g.save();g.beginPath();g.roundRect(x-r,dy-20,r*2,36,8);g.clip();
        rock(stone,x-r,dy-20,r*2,36,k+j,'#051d2a59');g.restore();
        line([[x-r+5,dy+13],[x+r-5,dy+13]],'#aeae7277',2);
      }
      g.save();g.beginPath();g.roundRect(x-40,y-62,80,46,10);g.clip();
      rock(stone,x-40,y-62,80,46,k+4,'#061a223a');g.restore();
      line([[x-36,y-57],[x+35,y-57]],'#f8efaa8a',2);
      if(k%3)tuft(x-17,y-34,8);
    }
    // 同じ遺構の外景とつながるよう、柱の底を石床に合わせ、通路には絵をかぶせない。
    function ruin(n,x,y,w,h,flip=false){
      if(!loaded(court))return;
      g.save();g.translate(x,y);if(flip)g.scale(-1,1);
      stamp(court,n%2*626+3,n<2?4:641,620,n<2?612:576,-w/2,-h,w,h);
      g.restore();
    }
    function garden(s){
      if(!loaded(court))return;
      const lush=s.kind==='fern'||s.kind==='yard',high=s.kind==='wing'||s.kind==='vault';
      const noise=i=>.5+.5*Math.sin(13*i+Math.cos(i*17)*71);
      for(let i=0;i<W;i++){
        if(s.doors.includes(i))continue;
        const x=left+i*cell;
        const hero=high&&(i===0||i===8)||i===4&&s.kind==='yard';
        ruin(hero?3:i%2?2:1,x,178,hero?164:127,hero?136:92+47*noise(i),i>=4);
      }
      for(let i=W;i<12*W;i++){
        if(s.floor[i]!=='#'||i===s.lever)continue;
        const [x,y]=coordinates(i);
        const fern=s.kind==='fern'||(lush&&noise(i)>.72);
        if(s.kind==='stands'&&X(i)>0&&X(i)<8)continue;
        if(s.kind==='belfry'&&i%2)continue;
        oval(x+4,y+9,48,31,'#01182099');
        ruin(fern?2:high&&noise(i)>.47?3:1,x,y+33,110,fern?105:121,noise(i)>.5);
      }
      for(const side of [0,width]){
        for(let i=0;i<13;i++){
          const x=side+(side?-1:1)*(10+noise(i+side)*12);
          const y=top+i*rise+52,k=noise(i+side+1);
          if(i%3===1)continue;
          ruin(k>.79?1:2,x,y,108+k*49,85+k*71,side>0);
        }
      }
      for(const side of [0,width])for(let j=0;j<4;j++){
        const a=side+(side?-1:1)*(25+j*107);
        ruin(j===1?3:2,a,1286+15*j,197,155+noise(j)*42,side>0);
      }
      const ray=g.createLinearGradient(0,0,width,height*.52);
      for(const [stop,c] of [[0,'#01101e59'],[.22,'#02182c24'],[.29,'#fef5ac23'],[.33,'#fff8cf41'],[.39,'#edeeac13'],[.41,'#fff2ca37'],[.46,'#f7dd7a09'],[.66,'#07202d16'],[1,'#02152970']])ray.addColorStop(stop,c);
      g.save();if(s.mirror){g.translate(width,0);g.scale(-1,1)}rect(0,0,width,height,ray);g.restore();
      const vignette=g.createRadialGradient(width*.5,height*.44,254,width*.5,height*.44,812);
      vignette.addColorStop(0,'#02172300');vignette.addColorStop(1,'#000f1a90');
      rect(0,0,width,height,vignette);
    }
    function gate(i){
      const [x,y]=coordinates(i),on=R.unlocked(scene);
      const n=scene.doors.indexOf(i);
      ruin(0,x,y+42,191,177);
      if(on){
        halo(x,y-15,74,'#66ffe9eb');halo(x,y+14,49,'#ffecaeab');
        for(let j=0;j<2;j++)line([[x-15,y-j*16],[x,y-11-j*16],[x+15,y-j*16]],'#fffdcb',6);
      }else{
        oval(x,y-13,22,22,'#071726df');
        oval(x,y-13,22,22,'#ecbd72',3);
        star(x,y-13,19,scene.gem.some(k=>scene.markers[k]==='sun')?'#ffca56':'#88effa');
      }
      const name=R.gateName(scene,n);
      text(name,x,30,32,on?'#fff4a2':'#fff9e9');
    }
    function portal(i,x,y){
      const on=R.unlocked(scene);
      g.save();g.translate(x,y+14);
      for(const sign of [-1,1])rock(stone,sign*57-14,-78,28,85,i+1,'#00142850');
      g.beginPath();g.moveTo(-48,0);g.lineTo(-48,-52);g.arc(0,-52,48,pi,TAU);g.lineTo(48,0);g.closePath();
      g.fillStyle=on?'#053942':'#162832';g.fill();g.lineWidth=12;g.strokeStyle='#a0824a';g.stroke();
      g.lineWidth=3;g.strokeStyle='#ffdf93';g.stroke();
      if(on){
        halo(0,-29,78,'#63ffe3ee');halo(0,-10,47,'#fffeccf7');
        for(let j=0;j<3;j++)line([[-14,-20-j*12],[0,-30-j*12],[14,-20-j*12]],'#fff6cf',4);
      }else{
        for(let j=-2;j<=2;j++)line([[j*16,-76],[j*16,-4]],'#6d633e',6);
        oval(0,-39,25,25,'#142633');oval(0,-39,23,23,'#bda978',3);
        star(0,-39,19,scene.gem.some(k=>scene.markers[k]==='sun')?'#ffcc6a':'#88effa');
      }
      const n=scene.doors.indexOf(i);
      text(R.gateName(scene,n),0,-111,26,on?'#fff5b6':'#e4eeed');
      g.restore();
    }
    function scenery(){
      scene=run.room;const s=scene;
      const bg=['pool','run','vault','belfry'].includes(s.kind)?falls:water;
      lights.length=0;
      g=ink;g.lineJoin=g.lineCap='round';
      rect(0,0,width,height,'#083a43');
      if(loaded(bg))g.drawImage(bg,0,0,width,height);
      rect(0,0,width,height,'#062a3866');
      const baked=stage3?.draw(g,s);
      surface.dataset.stage=baked?'3d':'flat';
      if(baked){
        for(let y=1;y<12;y+=3)for(const x of [24,width-24])lights.push([x,top+y*rise-57]);
        for(let i=0;i<N;i++){
          const [x,y]=coordinates(i);
          if(s.floor[i]==='!'){
            line([[x-33,y-36],[x+4,y-12],[x-13,y+1],[x+9,y+8],[x+6,y+37]],'#351e16',10);
            line([[x-33,y-36],[x+4,y-12],[x-13,y+1],[x+9,y+8],[x+6,y+37]],'#ff8e3e',4);
            line([[x+2,y-11],[x+31,y-18]],'#592720',4);
          }
        }
        garden(s);dusk(s);
        for(const i of s.doors)gate(i);
        doorHints(s);
        g=live;return;
      }
      for(let j=0;j<12;j++){
        const y=top+j*rise;
        for(const x of [13,width-13]){
          rock(stone,x-36,y-59,72,90,j+1,'#001d2459');
          if(j%2===0){pillar(x,y+14,j);lights.push([x,y-29])}
          tuft(x+(x<100?32:-32),y+13,11);
        }
      }
      for(let i=0;i<N;i++){
        const [x,y]=coordinates(i),t=s.floor[i],key=s.markers[i];
        if(t==='~'||t==='='){
          oval(x,y+2,46,32,'#8efff50d');continue;
        }
        if(t==='#'){
          if(Y(i)===0||Y(i)===12)continue;
          rock(stone,x-47,y-40,94,80,i,'#05171e72');
          continue;
        }
        const drop=Y(i)===H-1||['=','~'].includes(s.floor[i+W])||s.height[i]>s.height[i+W];
        if(drop)rock(stone,x-47,y+32,94,28,i+11,'#0914226f');
        const dark=Y(i)<2||[i-W,i-1].some(j=>s.floor[j]==='#');
        const bridge=s.bridges.includes(i);
        rock(floor,x-47,y-40,94,80,11+i,dark?'#05283683':'#13303746');
        const k=g.createLinearGradient(0,y-40,0,y+40);
        k.addColorStop(0,'#04253040');k.addColorStop(1,'#becc8c12');
        rect(x-47,y-40,94,80,k);
        g.strokeStyle='#011e2794';g.lineWidth=2;g.strokeRect(x-47,y-40,94,80);
        line([[x-45,y+37],[x-45,y-38],[x+45,y-38]],'#ffeebb51',1.8);
        if(bridge){
          for(let k=-1;k<=1;k++)rect(x-44,y+k*23-10,88,19,'#71462793');
          for(const side of [-1,1])rect(x+side*37,y-40,5,80,'#f2db94');
        }
        if(t==='!'){
          line([[x-35,y-37],[x+4,y-12],[x-13,y+1],[x+9,y+8],[x+6,y+37]],'#51241a',9);
          line([[x-35,y-37],[x+4,y-12],[x-13,y+1],[x+9,y+8],[x+6,y+37]],'#ff9651',3.7);
          line([[x+2,y-11],[x+31,y-18]],'#592720',4);
        }else if(!key&&i%11===4)tuft(x-36,y+31,6);
      }
      for(let i=0;i<N;i++){
        const [x,y]=coordinates(i);
        if(s.floor[i]==='#'&&Y(i)>0&&Y(i)<12)pillar(x,y+16,i);
      }
      for(let i=0;i<W;i++){
        if(!s.doors.includes(i))pillar(left+i*cell,top+7,i+4);
        rock(stone,left+i*cell-47,height-107,94,110,i+12,'#031e22a9');
        if(i!==4)tuft(left+i*cell,height-82,9);
      }
      garden(s);dusk(s);
      for(const i of s.doors)loaded(court)?gate(i):portal(i,...coordinates(i));
      doorHints(s);
      const glow=g.createLinearGradient(0,0,width,height*.66);
      glow.addColorStop(0,'#ffe7a05b');glow.addColorStop(.45,'#cbe7cc0b');glow.addColorStop(.8,'#00142630');glow.addColorStop(1,'#17084024');
      rect(0,0,width,height,glow);
      g=live;
    }
    const charms={sun:[0,79,'#ffce3ee6'],fruit:[1,64,'#fff59b85'],gust:[2,61,'#46f1ffcc'],note:[3,70,'#ffdf9ad4'],windmill:[4,83,'#4deaffee']};
    function charm(index,size,angle=0){
      const pitch=relics.naturalWidth/3;
      g.save();g.rotate(angle);g.shadowColor='#001523f5';g.shadowBlur=7;g.shadowOffsetY=4;
      stamp(relics,index%3*pitch+2,Math.floor(index/3)*pitch+2,pitch-4,pitch-4,-size*.5,-size*.5,size,size);
      g.restore();
    }
    function nut(x,y,angle){
      g.save();g.translate(x,y);g.rotate(angle);
      oval(0,6,22,15,'#2a180fee');oval(0,3,19,14,'#ab5824');
      oval(0,-2,19,10,'#ffdb8a');oval(0,-2,13,6,'#713613');
      oval(1,1,10,3,'#bf7539');g.restore();
    }
    function token(kind,x,y,t,i){
      g.save();g.translate(x,y);
      const sway=calm?0:Math.sin(t*2+i)*4;
      oval(0,11,27,10,'#00182498');
      g.translate(0,-6+sway);
      if(loaded(relics)&&charms[kind]){
        const [index,size,col]=charms[kind];
        halo(0,0,size,col);
        if(kind==='windmill'){oval(0,0,38,38,'#102f43');oval(0,0,38,38,'#82ffff',3)}
        charm(index,size,kind==='windmill'?t*.65:0);
        if(index===0||index===3)star(20,-20,11+4*Math.sin(t*4),'#fffed3');
      }else if(kind==='sun'){
        halo(0,0,71,'#ffb724db');g.rotate(Math.sin(t*.85)*.135);
        for(let j=0;j<8;j++){
          g.rotate(pi/4);
          line([[-5,-21],[0,-36],[5,-21]],'#fff2a5',2,true);
        }
        oval(0,0,23,23,'#854020');oval(0,0,22,22,'#ffdd6e',5);
        oval(0,0,16,16,'#ff9716');star(0,0,19,'#fffdf2');
      }else if(kind==='gust'||kind==='windmill'){
        const big=kind==='windmill';halo(0,0,big?70:44,'#32faf9cc');
        if(big){oval(0,0,37,37,'#123743');oval(0,0,36,36,'#f1c464',3)}
        g.rotate(t*(calm?0:big?.63:1.7));
        for(let j=0;j<4;j++){
          g.rotate(pi*.5);g.beginPath();g.moveTo(1,2);g.bezierCurveTo(-5,-16,1,big?-37:-26,15,big?-28:-18);
          g.quadraticCurveTo(4,-16,1,2);g.fillStyle='#bcffff';g.fill();g.strokeStyle='#00777f';g.lineWidth=2;g.stroke();
        }
        oval(0,0,6,6,'#fff0a6');
      }else if(kind==='fruit'){
        for(let j=-1;j<=1;j+=2){oval(j*7,1,12,17,'#712822',0,j*.32);oval(j*7,1,10,15,'#fe5b4b',0,j*.32)}
        oval(-9,-4,4,6,'#ffc9a3');leaf(0,-13,24,.92,'#a1ed5a');
      }else if(kind==='note'){
        g.rotate(.21);halo(0,0,51,'#ffecd2c5');rect(-16,-19,34,40,'#693c28');rect(-14,-17,29,35,'#ffefb2');
        for(let j=0;j<3;j++)rect(-10,-10+j*7,19-j*2,3,'#845333');
        star(19,-16,14,'#fff');
      }else if(kind==='basin'){
        oval(0,0,36,23,'#143848');oval(0,0,35,21,'#f3dda3',3);oval(0,0,31,17,'#13b9db');
        root.RondoModels.boat2d(g,{x:0,y:0,angle:0,z:0,bank:0});
      }
      g.restore();
    }
    function shade(i,c,edge){
      const [x,y]=coordinates(i);
      rect(x-44,y-37,88,74,c);
      if(edge){g.lineWidth=3;g.strokeStyle=edge;g.strokeRect(x-43,y-36,86,72)}
    }
    function dragon(x,y,a,fire,shadow=false){
      g.save();g.translate(x,y);g.rotate(a);
      halo(0,0,47,fire?'#ff6227a8':'#7affe586');
      if(loaded(relics)){
        if(shadow){
          halo(0,0,57,'#8c29f9df');charm(7,85,Math.PI/2);
        }else{
          charm(5,76,-Math.PI/2);
          line([[32,-11],[42,0],[32,11]],fire?'#ff6538':'#fff6b7',5);
        }
        g.restore();return;
      }
      const outer=[[-31,-24],[-10,-17],[4,-18],[13,-11],[29,-8],[30,6],[20,13],[6,12],[-5,19],[-30,24],[-18,8],[-31,0],[-18,-7],[-31,-24]];
      line(outer,'#162931',2,true);line(outer,'#f8cb7e',3);
      line([[-30,-23],[0,-10],[7,-3],[24,0],[7,4],[0,9],[-30,22],[-12,1]],fire?'#ba4020':'#337581',2,true);
      for(const k of [-1,1]){
        line([[-9,k*11],[3,k*5],[8,k*8],[-9,k*11]],fire?'#ffdf66':'#9bffff',3,true);
        line([[16,k*8],[22,k*7]],'#ffeead',2);
      }
      g.restore();
    }
    function tracks(t){
      for(const rail of R.rails(scene)){
        const {cells,eta,across,reverse}=rail;
        const a=across?(reverse?pi:0):(reverse?-pi/2:pi/2);
        for(const i of cells){
          if(!R.open(scene,i))continue;
          const [x,y]=coordinates(i);
          if(eta<2){
            shade(i,eta?'#ffa93642':css('244,54,28',calm?.54:.42+.14*Math.cos(t*7)),eta?'#ffcf6fa6':'#ff8a59');
            g.save();g.translate(x,y);g.rotate(a);
            for(const dx of [-22,14])line([[dx-6,-9],[dx+5,0],[dx-6,9]],eta?'#ffe3a9b0':'#fff6c7',5);
            g.restore();
          }else{
            g.save();g.translate(x,y);g.rotate(a);
            line([[-43,0],[43,0]],'#ffe5a15b',3);g.restore();
          }
        }
        const [x,y]=coordinates(cells[0]),xx=x-60*Math.cos(a),yy=y-48*Math.sin(a);
        dragon(xx,yy,a,!eta);
        text(eta?String(eta+1):'!',xx,yy-39,32,eta?'#ffeca0':'#ff9b63');
      }
    }
    function paperBoat(s,now){
      const {route}=s.boat;
      const cur=R.boatAt(s),old=R.boatAt(s,s.turn-1),next=R.boatAt(s,s.turn+1);
      const progress=anim&&!calm?clamp((now-anim.since)/anim.ms,0,1):1;
      const n=old.at+(cur.at-old.at)*progress,i=Math.floor(n);
      const xy=i=>{const [x,y]=coordinates(route[Math.min(i,route.length-1)]);return [x+(X(route[Math.min(i,route.length-1)])>6?-26:26),y+17]};
      const [a,b]=xy(i),[u,v]=xy(i+1),x=a+(u-a)*(n-i),y=b+(v-b)*(n-i);
      const fold=R.fold(s);
      g.save();g.lineCap='round';g.lineJoin='round';
      const path=[[x,y],...route.slice(i+1).map((_,k)=>xy(i+k+1))];
      line(path,'#280e1b9c',8);
      g.setLineDash([9,13]);line(path,'#ffb697',4);g.setLineDash([]);
      if(cur.left>0){
        line([[x,y],...route.slice(i+1,next.at+1).map((_,k)=>xy(i+k+1))],'#ff7157',7);
        const [a,b]=xy(next.at);
        oval(a,b,11,11,'#ffe6ab',4);
      }
      if(fold.length){
        for(const v of fold){
          const [u,b]=coordinates(v);
          if(fly)shade(v,'#fffaba41','#ffef91');
          star(u-21,b+15,fly?21:13,'#fff8ad');
        }
      }
      halo(x,y,58,'#ff532ec4');oval(x,y+6,38,12,'#26103499');
      const drift=calm?0:Math.sin(now*.005);
      g.translate(x,y+drift*3);g.scale(1.15,1.15);
      root.RondoModels.boat2d(g,{red:true,x:0,y:2,z:0,angle:-.16,bank:.25*drift});
      g.restore();
    }
    function footrace(s,now){
      if(!s.trails||s.startAt==null)return;
      const step=anim&&!calm?clamp((now-anim.since)/anim.ms,0,1):1;
      for(const [j,q] of R.echoes(s).entries()){
        if(q.left<0)continue;
        const offset=j?22:-22,col=j?'#a1fcff':'#ffe194';
        const xy=k=>{const [x,y]=coordinates(q.line[k]);return [x+offset,y+18]};
        const place=q.from+(q.to-q.from)*step;
        const ix=Math.floor(place),f=place-ix,[a,b]=xy(ix),[u,v]=xy(Math.min(q.to,ix+1));
        const x=a+(u-a)*f,y=b+(v-b)*f;
        g.save();g.lineCap='round';g.lineJoin='round';
        g.setLineDash([6,11]);
        if(q.left>0)line([[x,y],...q.line.slice(ix+1).map((_,i)=>xy(ix+i+1))],col+'ae',5);
        g.setLineDash([]);
        const [nx,ny]=xy(q.next);
        g.translate(x,y);g.rotate(Math.atan2(ny-y,nx-x)+pi/2);
        halo(0,0,54,col+'ad');
        oval(0,0,21,24,'#0a2334ca');
        for(const side of [-1,1]){
          const h=side*(calm?6:7*Math.cos(place*pi));
          oval(side*9,h-6,7,11,col);oval(side*9,h+9,6,4,col);
        }
        g.restore();
      }
    }
    function dusk(s){
      if(!s.night)return;
      // 月明かりは地形だけに掛ける。道具、予告、ミミの描線には掛けない。
      g.save();g.globalCompositeOperation='multiply';
      const shade=g.createLinearGradient(0,0,width,height);
      shade.addColorStop(0,'#9abcf2');shade.addColorStop(.42,'#4261a8');shade.addColorStop(.64,'#91b8f1');shade.addColorStop(1,'#304d89');
      rect(0,0,width,height,shade);
      g.globalCompositeOperation='screen';
      for(const [x,y] of lights)halo(x,y,154,'#18b5e076');
      const [x,y]=coordinates(s.gem[0]);halo(x,y,125,'#3b8fb235');
      g.restore();
    }
    function doorHints(s){
      if(s.kind==='vault'||!R.unlocked(s))return;
      for(const [j,i] of s.doors.entries()){
        const x=coordinates(i)[0];
        const tip=run.seek===s.next[j]&&s.depth<R.last-1?'取材先':s.depth===R.last-1?(j?'風 全回復':'体力 ＋２'):R.gifts[R.preview(run,j)[0]][0];
        const w=tip.length*15+15;
        g.save();g.beginPath();g.roundRect(x-w,53,w*2,40,13);
        g.fillStyle='#051e29e8';g.fill();
        text(tip,x,75,27,'#ffe295');g.restore();
      }
    }
    function features(s,t){
      for(const [key,kind] of Object.entries(s.features)){
        const [x,y]=coordinates(+key);
        if(kind==='bush'){
          oval(x,y,41,27,'#8dcf622c');
          oval(x,y,41,27,'#abf8a9ac',3);
          ruin(2,x,y+29,86,70,key%2===0);
          if(!loaded(court))tuft(x,y+16,22);
        }else if(kind==='seat'){
          const lit=R.rails(s).some(r=>!r.eta);
          halo(x,y,lit?76:46,lit?'#ffe595':'#fffeda86');
          oval(x,y,36,28,'#523b24b5');oval(x,y,36,28,'#f0cc86',3);
          if(loaded(relics)){
            g.save();g.translate(x,y-5);charm(3,58);g.restore();
          }
          if(lit)star(x+21,y-20,20,'#fff');
          text('席',x-23,y+16,24);
        }else if(kind==='light'){
          const k=g.createLinearGradient(x,y-183,x,y);
          k.addColorStop(0,'#ffe99400');k.addColorStop(1,'#fff4af8a');
          line([[x+66,y-183],[x+113,y-183],[x+38,y],[x-38,y]],k,1,true);
          oval(x,y,39,23,'#fff5ad8a');oval(x,y,40,24,'#fff0bc',4);
          star(x,y,25+6*Math.cos(t*2),'#fff');
        }
      }
      if(s.currents){
        const col=s.currents[Math.floor(s.turn/3)%2],x=coordinates(col[0])[0];
        const up=g.createLinearGradient(x-43,0,x+43,0);
        up.addColorStop(0,'#0efbbc03');up.addColorStop(.5,'#3affa65c');up.addColorStop(1,'#0efbbc03');
        rect(x-43,186,86,866,up);
        for(let k=0;k<8;k++){
          const y=1052-(k*111+t*92)%840;
          for(const d of [-1,1])line([[x,y],[x+13*d,y-10],[x+25*d,y-8]],'#e4fff6cb',4);
        }
      }
      if(s.sprint&&s.startAt!=null){
        s.doors.forEach((i,j)=>{
          const left=s.sprint[j]-(s.turn-s.startAt);
          if(left>0){
            const x=coordinates(i)[0]+(j?105:-105),col=j?'#a1fcff':'#ffe194';
            g.save();g.beginPath();g.roundRect(x-70,109,140,46,15);g.fillStyle='#031b25ed';g.fill();
            text('あと'+left+'歩',x,133,32,col);g.restore();
          }
        });
      }
    }
    function weather(s,t){
      features(s,t);
      if(s.night){
        const y=top+rise*R.mist(s,s.turn+1)-rise/2;
        const [u,v]=coordinates(s.player);
        halo(u,v-10,210,'#e7db8b52');
        if(y<height){
          const fog=g.createLinearGradient(0,y-22,0,y+166);
          fog.addColorStop(0,'#cadcff00');fog.addColorStop(.22,'#ead4ff9b');fog.addColorStop(.62,'#8565bd78');fog.addColorStop(1,'#5240809e');
          rect(0,y-22,width,height-y+22,fog);
          const front=[];
          for(let x=-10;x<width+16;x+=10)front.push([x,y+Math.sin(x/57+t*2)*7+Math.sin(x/20-t)*3]);
          line(front,'#f0ddff',4);
          for(let k=0;k<22;k++)halo(((k*89+t*29)%1140)-80,y+15+20*Math.sin(k*77+t),85,'#d6c7ff55');
        }
      }
      const gust=R.tailwind(s);
      if(!gust.size)return;
      for(const cells of R.streams(s)){
        const across=Y(cells[0])===Y(cells[1]);
        const a=(across?0:pi/2)+(cells[0]>cells[1]?pi:0);
        for(const i of cells){
          if(!gust.has(i)||!R.open(s,i))continue;
          const [x,y]=coordinates(i);
          g.save();g.translate(x,y);g.rotate(a);
          rect(-39,-36,78,72,'#2bffb242');
          for(const side of [-1,1]){
            const v=side*30;
            const dx=(t*52)%38-26;
            line([[-39,v],[39,v]],'#9affd5a0',3);
            line([[dx,v-7],[dx+9,v],[dx,v+7]],'#beffe8',5);
          }
          g.restore();
        }
      }
    }
    function frameNow(now){
      if(dead)return;
      frame=requestAnimationFrame(frameNow);
      if(document.hidden||paused())return;
      // 静止設定では、手番も照準も変わっていない石床を描き直さない。
      // 指で線を引いている間と駒が移動中の一コマ目は即座に反映する。
      if(!dirty&&!anim&&signature&&scene===run.room){
        if(calm&&!actions.length)return;
        if(now-last<(calm?72:24))return;
      }
      dirty=false;last=now;
      time+=Math.min(.076,(now-clock)/1000);clock=now;
      const t=calm?0:time;
      const s=run.room,key=s.depth+'-'+s.pressed+'-'+R.unlocked(s)+'-'+s.floor.join('')+'-'+s.gem.some(i=>s.markers[i]==='sun');
      if(scene!==s||key!==signature){signature=key;scenery()}
      g=live;g.clearRect(0,0,width,height);
      for(const [x,y] of lights){
        halo(x,y,68+7*Math.sin(t*3+y),'#26f2ffc2');star(x,y,14,'#e7ffff');
      }
      for(let i=0;i<N;i++){
        if(!['~','='].includes(s.floor[i]))continue;
        const [x,y]=coordinates(i);
        for(let j=0;j<3;j++){
          const k=(t*.51+i*.61+j*.33)%1;
          oval(x+8*Math.cos(i),y+4,41*k,14*k,css('163,251,255',.53*(1-k)),2);
        }
        if(s.floor[i]==='=')line([[x-35,y+20],[x+35,y+20]],'#f5cf787c',4);
      }
      weather(s,t);
      tracks(t);
      footrace(s,now);
      for(const i of R.links(s)){
        const a=coordinates(s.player),b=coordinates(i);
        const arc=Array.from({length:25},(_,k)=>{
          const u=k/24;return [a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])-96*u*(1-u)];
        });
        g.save();g.setLineDash([10,17]);g.lineDashOffset=calm?0:-t*52;
        line(arc,'#8cffffe6',5);g.restore();
        oval(...b,40,34,'#9affff',4);halo(...b,52,'#4fe6ffa6');
      }
      if(prediction?.casting)for(let i=0;i<N;i++)if(R.canLure(run,i))shade(i,'#e7a54028','#e9cc7969');
      for(const {h,here,to,asleep,trace,blocked} of R.pursuit(s)){
        const [u,v]=coordinates(here);
        let x=u,y=v;
        if(anim&&h.last!=null){
          const [a,b]=coordinates(h.last),f=clamp((now-anim.since)/anim.ms,0,1);
          x=a+(x-a)*f;y=b+(y-b)*f;
        }
        if(!asleep&&!prediction?.trick){
          for(const i of trace)shade(i,'#d81e4786','#ff6644');
          line([[u,v],...trace.map(coordinates)],'#ffb582',7);
          if(blocked){
            const [a,b]=coordinates(to);
            halo(a,b,50,'#ffd365c4');oval(a,b,22,22,'#592924');
            line([[a-9,b-8],[a+9,b+8]],'#ffdf88',6);line([[a-9,b+8],[a+9,b-8]],'#ffdf88',6);
          }else if(trace.length){const [a,b]=coordinates(to);oval(a,b,14,14,'#9c2029');text('!',a,b,23)}
        }
        const [a,b]=coordinates(to);
        const a0=to===here?-.72:Math.atan2(b-v,a-u);
        g.save();g.globalAlpha=asleep?.61:1;
        oval(x-15,y+13,28,11,'#06132690');dragon(x-13,y+8,a0,!asleep,true);
        g.restore();if(asleep)text('z '+Math.max(h.sleep,s.frost||0),x-21,y-18,23,'#b4eefa');
      }
      if(prediction?.trick){
        const {lines,blocked}=prediction.trick;
        for(const path of lines){
          if(path.length<2)continue;
          const points=path.map(coordinates);
          g.save();line(points,'#442814',12);g.setLineDash([14,10]);g.lineDashOffset=calm?0:-t*36;
          line(points,'#ffdf81',6);g.restore();
          for(const [a,b] of points.slice(1))oval(a,b,8,8,'#fff3a4');
        }
        for(const i of blocked){const [u,v]=coordinates(i);oval(u,v,23,23,'#5d3320');text('×',u,v,39,'#ffe988')}
      }
      if(fly){
        const ride=R.tailwind(s);
        for(let i=0;i<N;i++)if(R.flight(run,i))shade(i,ride.has(i)?'#38ffb047':'#35e0ff42',ride.has(i)?'#a0ffd4':'#adffffdf');
      }
      if(prediction?.reach){
        for(const i of prediction.reach){
          shade(i,'#ffe26718','#ffdf72');
          const [x,y]=coordinates(i);
          oval(x+23,y+15,20,20,'#143149');star(x+23,y+15,18,'#fff591');
        }
      }
      if(prediction?.launch){
        const {from,targets,free}=prediction.launch;
        for(const i of targets){
          const ride=free.includes(i);
          shade(i,ride?'#50ffac78':'#25def75a',ride?'#a8ffd7':'#a2f7ff');
        }
        const [a,b]=coordinates(from);
        halo(a,b,84,'#fff694d0');oval(a,b,42,31,'#ffdd6d',4);
      }
      if(aim.length&&!prediction){
        line([s.player,...aim].map(coordinates),'#032740b2',12);
        line([s.player,...aim].map(coordinates),'#fff7ac',6);
        for(const p of aim)oval(...coordinates(p),8,8,'#fff1b3');
      }
      if(focus>=0)shade(focus,'#ffdd860d','#fff2a8');
      for(const [key,kind] of Object.entries(s.markers)){
        if(kind==='door')continue;
        const i=Number(key),[a,b]=coordinates(i),shared=s.hunters?.some(h=>h.pos===i);
        token(kind,a+(shared?21:0),b-(shared?14:0),t,i);
      }
      if((s.rattle&&!actions.some(a=>a.nut))||prediction?.trick){
        const [u,v]=coordinates(prediction?.trick?.target??s.bait);
        const beat=calm?.5:(t*1.8)%1;
        halo(u,v,65,'#ffe387ac');oval(u,v,30+beat*21,19+beat*15,css('255,228,134',1-beat*.8),5);
        nut(u,v,-.28);if(s.rattle)text(String(s.rattle),u+24,v-18,26);
      }
      let [x,y]=coordinates(s.player),z=0,px=x+32,py=y-46;
      let step=1,bearing=facing,airborne=false,remote=false;
      if(anim){
        const f=clamp((now-anim.since)/anim.ms,0,1),e=f*f*(3-2*f);
        const [a,b]=coordinates(anim.from),[c,d]=coordinates(anim.to);
        const skip=anim.to!==s.player;
        if(anim.to!==anim.from&&!calm){
          airborne=anim.fly;
          remote=skip;
          if(skip)bearing=(direction(anim.from,anim.to)+(f>.5?6:0))%12;
          else if(f>.12&&f<.86)step=s.turn%2?0:2;
        }
        if(!skip){x=a+(c-a)*e;y=b+(d-b)*e}
        z=calm||skip?0:Math.sin(pi*f)*(anim.fly?62:11);
        const glide=skip?Math.sin(pi*f):e;
        px=a+(c-a)*glide+32;py=b+(d-b)*glide-51-z;
        if(f>=1)anim=null;
      }
      if(s.kind==='vault'){
        const q=s.partner;
        for(const i of s.gem){
          const [u,v]=coordinates(i);
          if(s.markers[i]!=='sun')continue;
          const assigned=q?.target===i;
          oval(u,v-5,43,38,assigned?'#7fffee':'#ffe176',4);
          if(q)text(assigned?'ポロ':'ミミ',u,v-55,27,assigned?'#acfff7':'#ffec96');
        }
        if(q){
          const [a,b]=coordinates(q.start),[u,v]=coordinates(q.target);
          const f=(q.steps-(anim&&!calm?1-clamp((now-anim.since)/anim.ms,0,1):0))/q.duration;
          const point=k=>[a+(u-a)*k,b+(v-b)*k-37-102*Math.sin(pi*k)];
          [px,py]=point(Math.max(0,f));
          g.save();g.setLineDash([9,13]);g.lineDashOffset=-t*39;
          line(Array.from({length:25},(_,i)=>point(i/24)),'#aafff2e0',5);g.restore();
          halo(px,py,65,'#32efec90');
        }else if(returnFlight){
          // 最後の一歩でポロが太陽を受け取り、ミミの肩まで持ち帰る。
          const {path,since}=returnFlight;
          const [a,b]=coordinates(path.start),[u,v]=coordinates(path.target);
          const elapsed=now-since,k=1-(1-clamp(elapsed/155,0,1))/path.duration;
          const back=clamp((elapsed-215)/455,0,1),ease=back*back*(3-2*back);
          const point=f=>[u+(x+44-u)*f,v-37+(y-v-13)*f-112*Math.sin(pi*f)];
          if(elapsed<155){
            px=a+(u-a)*k;py=b+(v-b)*k-37-102*Math.sin(pi*k);
            bearing=direction(path.start,path.target);
            token('sun',u,v,t,path.target);
          }else{
            [px,py]=point(ease);bearing=direction(path.target,s.player);
            for(let i=1;i<=8;i++){
              const [ox,oy]=point(Math.max(0,ease-i*.026));
              star(ox,oy+15,12-i,'#ffed98');
            }
            halo(px,py+21,66,'#ffce47c7');
            star(px,py+21,22,'#fff3bf');
          }
          remote=true;
          if(back>=1)returnFlight=null;
        }
      }
      if(s.boat)paperBoat(s,now);
      if(!s.turn&&!aim.length&&s.kind==='yard'){
        const [a,b]=coordinates(s.gem[0]);
        oval(a,b-6,44+4*Math.sin(t*3),40,'#ffefb6ce',3);
        for(let j=0;j<3;j++){
          const v=b+81+j*30-9*Math.sin(t*3-j*.6);
          line([[a-14,v+5],[a,v-6],[a+14,v+5]],css('255,251,203',.83-j*.17),6);
        }
      }
      oval(x,y+18,32-z*.14,13-z*.054,'#0014218c');
      if(loaded(walk)){
        // 原画の余白は行ごとに異なる。靴底に基準を置いて段差を上り下りする。
        const row=facing===0||facing===1||facing===11?1:facing>=5&&facing<=7?0:2;
        const jacket=outfit==='drajela',garden=outfit==='jungle';
        const boots=garden?124+row*128:(jacket?[222,451,693]:[211,453,693])[row];
        const stride=garden?96:181;
        const foot=garden?116:jacket?210:205;
        const middle=garden?48+96*step:(jacket?[96,273,448]:[90,271,452])[step];
        const scale=99/foot,sw=stride-6;
        g.save();g.translate(x,y+18-z+Math.sin(t*3)*1.6);
        if(row===2&&facing<6)g.scale(-1,1);
        g.shadowColor='#071c25f8';g.shadowBlur=6;
        g.drawImage(walk,middle-sw/2,boots-foot-3,sw,foot+6,-sw*scale/2,-(foot+3)*scale,sw*scale,(foot+6)*scale);
        g.restore();
      }else if(loaded(hero)){
        g.drawImage(hero,x-42,y-99-z,84,126);
      }else oval(x,y,22,25,'#ffe1c9');
      // 飛行取材と同じ立体の12方向・羽ばたき８コマ。風車だけはポロが往復する。
      const going=s.partner,alone=!!going||remote;
      const size=alone?119:airborne?107:88;
      if(going)bearing=direction(going.start,going.target);
      if(!alone){px+=13;py-=4}
      py+=Math.sin(t*4)*4;
      if(loaded(wing)){
        const flap=Math.floor(t*10)%8;
        stamp(wing,bearing*256,flap*256,256,256,px-size/2,py-size/2,size,size);
      }else if(loaded(poro)){
        g.save();g.translate(px,py);
        if(bearing>6)g.scale(-1,1);
        g.drawImage(poro,-size*.4,-size*.27,size*.8,size*.54);
        g.restore();
      }
      if(prediction){
        if(prediction.chase)for(const {i,across,reverse} of prediction.chase){
          const [x,y]=coordinates(i);
          shade(i,'#0d796f99',i===focus?'#fff197':'#a1ffeb');
          g.save();g.translate(x,y);
          if(s.markers[i]){g.translate(22,22);g.scale(.59,.59)}
          g.rotate((across?0:pi/2)+(reverse?pi:0));
          const glow=calm?0:Math.sin(t*6)*4;
          halo(0,0,42+glow,'#34ffcecc');
          oval(0,0,29,29,'#053b36');
          oval(0,0,29,29,i===focus?'#fff5a9':'#76ffd4',i===focus?5:2);
          for(const a of [-9,5])line([[a-5,-12],[a+6,0],[a-5,12]],'#abffde',6);
          g.restore();
        }
        if(prediction.forecast)for(const [i,wait] of prediction.forecast){
          const [u,v]=coordinates(i),x=u+(s.markers[i]?15:0),y=v+(s.markers[i]?15:0);
          shade(i,'#3596ab48','#bdeeff');
          oval(x,y,24,24,'#113853');
          oval(x,y,24,24,'#bcf5ff',3);
          for(const d of [-1,1])for(let j=0;j<3;j++){
            oval(x+d*(28-j*3),y-11+j*8,14-j*2,5,'#ecfbff',0,-d*.45);
          }
          text(String(wait),x,y+1,31,'#ffffff');
        }
        if(prediction.impact!=null){
          const [u,v]=coordinates(prediction.impact),cut=prediction.cut;
          if(cut){
            for(const i of cut.cells)if(R.open(s,i))shade(i,'#ba311c73','#ff9861');
            const a=cut.across?(cut.reverse?pi:0):(cut.reverse?-pi/2:pi/2);
            dragon(u-64*Math.cos(a),v-52*Math.sin(a),a,true);
          }
          halo(u,v+12,61,'#fb471787');
          oval(u,v+13,40,20,'#430e0ab0',10);oval(u,v+13,40,20,'#ff835a',6);
        }
        if(prediction.example!=null){
          const [u,v]=coordinates(prediction.example);
          oval(u,v,46,34,'#391903',10);oval(u,v,46,34,'#ffd85d',6);
        }
        const risk=prediction.danger;
        let last=s.player;
        for(const {i,wait,fly} of prediction.steps){
          if(fly){
            const [sx,sy]=coordinates(last),[tx,ty]=coordinates(i);
            const rise=Math.min(148,Math.hypot(tx-sx,ty-sy)*.39+26);
            g.save();g.beginPath();g.moveTo(sx,sy);
            const vertical=Math.abs(tx-sx)<Math.abs(ty-sy);
            const bend=vertical?(sx<width*.7?1:-1)*rise*.78:0;
            g.quadraticCurveTo((sx+tx)/2+bend,(sy+ty)/2-rise*(vertical?.35:1),tx,ty);
            g.strokeStyle='#082e49';g.lineWidth=13;g.stroke();
            g.strokeStyle='#70faff';g.lineWidth=7;g.stroke();
            g.setLineDash([12,16]);g.lineDashOffset=calm?0:-t*68;
            g.strokeStyle='#fff';g.lineWidth=5;g.stroke();g.restore();
          }else if(!wait){
            const segment=[coordinates(last),coordinates(i)];
            line(segment,'#032740b2',12);line(segment,'#fff7ac',6);
          }
          last=i;
        }
        if(prediction.rest?.length){
          const ghost=[last,...prediction.rest].map(coordinates);
          g.save();g.setLineDash([9,15]);line(ghost,'#112734d6',10);line(ghost,'#fffae8be',5);g.restore();
          const [x,y]=ghost.at(-1);oval(x,y,32,24,'#fffae8cd',4);
        }
        for(const {turn,i,wait,fly} of prediction.steps){
          if(wait&&risk?.turn!==turn)continue;
          const [a,b]=coordinates(i),warn=risk?.turn===turn,guard=prediction.guard?.turn===turn;
          const cy=b+(s.markers[i]?21:0);
          if(warn){halo(a,cy,76,'#ff5c25ee');oval(a,cy,40+5*Math.sin(t*4),34,'#ffb87c',4)}
          oval(a,cy,22,22,warn?'#a12219':guard?'#1d5b8d':fly?'#12608e':'#054644');
          oval(a,cy,22,22,warn?'#ffce76':'#96fff0',3);
          text(String(turn),a,cy+1,28);
        }
      }
      for(let j=actions.length-1;j>=0;j--){
        const v=actions[j],f=clamp((now-v.when)/v.length,0,1);
        if(f>=1){actions.splice(j,1);continue}
        const [x1,y1]=coordinates(v.i);
        g.globalAlpha=Math.min(1,2*(1-f));
        if(v.nut){
          const [x2,y2]=coordinates(v.end);
          g.globalAlpha=1;
          nut(x1+(x2-x1)*f,y1+(y2-y1)*f-110*Math.sin(pi*f),f*TAU*1.75);
        }else if(v.track&&!calm){
          const [x2,y2]=coordinates(v.end);
          const tx=x1+(x2-x1)*f,ty=y1+(y2-y1)*f,a=Math.atan2(y2-y1,x2-x1);
          const dx=Math.cos(a),dy=Math.sin(a);
          for(let n=-2;n<=2;n++){
            const offset=n*10,back=197-18*Math.abs(n),u=tx-offset*dy,v=ty+offset*dx;
            const streak=g.createLinearGradient(u-back*dx,v-back*dy,u,v);
            streak.addColorStop(0,'#74ffc900');streak.addColorStop(.64,'#8bffe698');streak.addColorStop(1,'#fff0b8');
            line([[u-back*dx,v-back*dy],[u,v]],streak,n?5:15);
          }
          g.save();g.translate(tx,ty);g.scale(1.36,1.36);dragon(0,0,a,true);g.restore();
        }else{
          oval(x1,y1,25+55*f,16+34*f,v.color,4);
          if(v.word)text(v.word,x1,y1-56-f*63,31,v.color);
        }
        g.globalAlpha=1;
      }
      if(!calm)for(let i=0;i<24;i++){
        const x=(i*443+12*Math.cos(i+t))%width,y=(i*391+height-t*7%height)%height;
        const k=Math.max(0,Math.sin(t*1.8+i*21));if(k>.2)star(x,y,k*6,tone[s.kind]);
      }
    }
    // 座標は最初の入力から使える。床の描き込みは手帖が閉じた後の最初のフレームで。
    scene=run.room;frame=requestAnimationFrame(frameNow);
    const move=(from,to,air,tracks,partner=null)=>{
      const when=performance.now(),ms=calm?55:air?420:146;
      if(from!==to)facing=direction(from,to);
      if(!calm&&partner&&run.event.includes('partner'))returnFlight={path:partner,since:when};
      dirty=true;anim={from,to,fly:air,since:when,ms};
      for(const {cells,eta} of tracks)if(!eta&&!calm)actions.push({i:cells[0],end:cells.at(-1),track:true,when,length:310});
      return returnFlight?690:ms;
    };
    return {pick,move,surface,coordinates,
      show(other){
        dirty=true;run=other;scene=run.room;returnFlight=null;if(!scene.turn)facing=6;actions.length=0;anim=null;aim=[];prediction=null;focus=-1;fly=false;
      },
      throwNut(from,to){
        if(!calm)actions.push({i:from,end:to,nut:true,when:performance.now(),length:315});
      },
      halo(i,word,color='#ffe18a'){
        dirty=true;
        const n=actions.findIndex(v=>v.i===i&&!v.track&&!v.nut);
        if(n>=0)actions.splice(n,1);
        actions.push({i,word,color,when:performance.now(),length:calm?400:820});
      },
      aim(path,index,air,forecast=null){dirty=true;aim=path;focus=index;fly=air;prediction=forecast},
      dispose(){dead=true;stage3?.dispose();cancelAnimationFrame(frame);surface.remove();paper.remove();paper.width=surface.width=1}
    };
  }
  root.RondoRuinsView={prepare,mount};
})(window);
