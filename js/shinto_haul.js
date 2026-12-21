// 工事班の荷運び。ポロを滑らせて振り子を作り、指を離して荷を渡す。
// 座標は画面の幅100、高さ125。重力と空中の抵抗を固定刻みで積分する。
(function(root){
  'use strict';
  const W=root.ShintoWorks,{clamp}=W;
  const {sin,cos,abs,exp,PI}=Math;
  const places=['浜の浮標','峠の石畳','吊り橋の旗'];
  const cargo=['綱','石材','吹き流し'],receiver=['小舟','トロッコ','荷籠'];
  const reward=['錨','石畳','風よけ'];
  function dock(s,t=s.t){
    const i=s.i,k=s.round,p=t*(1+.21*k)+s.seed+k*1.87;
    if(!i)return {x:35+sin(p*.91)*[7,14,19][k],y:72+sin(p*2.73)*1.45,r:11-k};
    if(i===1){
      const q=sin(p*1.22),x=41+18*q*(1.36-.36*q*q);
      return {x,y:85-(x-40)*.13,r:9.5-k*.9};
    }
    const x=58+23*sin(p*.78);
    return {x,y:87-(x-50)*.16+cos(p*1.56)*1.55,r:10-k};
  }
  function wind(s,t=s.t){
    if(s.i===0)return 0;
    if(s.i===1)return 4*sin(t*.9+s.seed);
    return (12+4*s.round)*sin(1.6*t+s.seed)+5;
  }
  function create(i,seed=0,help=false,delivered=0){
    if(!W.sections[i]||!Number.isInteger(i))throw Error('施工班が見つかりません。');
    // 二つ目で島に戻った人は三つ目から。三つ届けた後の遊び直しは最初から遊べる。
    const round=delivered===1||delivered===2?delivered:0;
    const s={i,seed,t:0,help,round,attempts:0,perfect:0,miss:0,stamp:-10,mode:'hold',started:false};
    load(s);return s;
  }
  function load(s){
    const x=s.i===2?19:79,y=24;
    Object.assign(s,{x,y,tx:x,ty:y,vx:0,vy:0,angle:0,omega:0,length:[17,20,16][s.i],phase:0,mode:'hold',aimed:false});
    s.bag={x,y:y+s.length,vx:0,vy:0};
  }
  function steer(s,x,y){
    if(s.mode!=='hold')return;
    s.tx=clamp(x,11,89);s.ty=clamp(y,16,44);s.started=true;s.aimed=true;
  }
  function release(s){
    if(s.mode!=='hold'||!s.aimed)return false;
    s.mode='fall';s.attempts++;return true;
  }
  function fall(s,b,dt,t){
    b.vx+=(wind(s,t)-b.vx*(s.i===2?.86:.16))*dt;
    b.vy+=(126-b.vy*(s.i===2?.66:.12))*dt;
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    return b.y>=dock(s,t).y;
  }
  function forecast(s){
    const b={...s.bag},path=[];
    let t=s.t,hit=false;
    for(let k=0;k<270&&!hit;k++){
      t+=1/120;hit=fall(s,b,1/120,t);
      if(k%7===0)path.push([b.x,b.y]);
    }
    const target=dock(s,t);
    return {path,target,x:b.x,y:target.y,hit:abs(b.x-target.x)<=target.r,time:t};
  }
  function advance(s,dt){
    const t=s.t+=dt;
    if(s.mode==='hold'||s.mode==='fall'){
      const tx=s.mode==='hold'?s.tx:s.x,ty=s.mode==='hold'?s.ty:s.y;
      const ax=clamp(85*(tx-s.x)-15*s.vx,-310,310),ay=clamp(64*(ty-s.y)-14*s.vy,-210,210);
      const prevX=s.vx,prevY=s.vy;
      s.vx=clamp(s.vx+ax*dt,-57,57);s.vy=clamp(s.vy+ay*dt,-35,35);
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      s.phase+=dt*(9+abs(s.vx)*.074+Math.max(0,-s.vy)*.094);
      if(s.mode==='hold'){
        const dx=(s.vx-prevX)/dt,dy=(s.vy-prevY)/dt;
        const torque=(wind(s)-dx)*cos(s.angle)-(126-dy)*sin(s.angle);
        s.omega+=(torque/s.length-1.82*s.omega)*dt;
        s.angle+=s.omega*dt;
        if(abs(s.angle)>1.37){s.angle=clamp(s.angle,-1.37,1.37);s.omega*=-.12}
        const dxBag=s.length*sin(s.angle),dyBag=s.length*cos(s.angle);
        Object.assign(s.bag,{x:s.x+dxBag,y:s.y+dyBag,vx:s.vx+dyBag*s.omega,vy:s.vy-dxBag*s.omega});
      }else if(fall(s,s.bag,dt,t)){
        const box=dock(s),gap=s.bag.x-box.x;
        s.gap=gap;s.stamp=t;s.bag.y=box.y;
        if(abs(gap)<=box.r){
          s.mode='caught';s.perfect+=Number(abs(gap)<=box.r*.24);
        }else{s.mode='miss';s.miss++}
      }
    }else if(s.mode==='caught'){
      const p=dock(s);s.bag.x=p.x+s.gap*exp(-12*(t-s.stamp));s.bag.y=p.y;
      if(t-s.stamp>.58)s.mode='won';
    }else if(s.mode==='miss'&&t-s.stamp>1.15){
      const {x,y}=s;load(s);s.aimed=true;s.x=s.tx=s.bag.x=x;s.y=s.ty=y;s.bag.y=y+s.length;
    }
  }
  function step(s,seconds){
    if(s.mode==='won')return;
    s.left=(s.left||0)+seconds;
    while(s.left>=1/120&&s.mode!=='won'){advance(s,1/120);s.left-=1/120}
  }
  function next(s){
    if(s.mode!=='won'||s.round===2)return false;
    s.left=0;s.round++;s.miss=0;load(s);return true;
  }
  const crop=[
    [[14,225,510,177],[545,163,469,265]],
    [[34,618,472,354],[540,635,452,283]],
    [[38,1121,442,310],[530,1124,480,312]]
  ];
  function draw(c,s,pics,quiet){
    const [back,sheet,poro]=pics,{i,t,bag}=s,box=dock(s),b=box;
    const stroke=(x,y,X,Y,w,color)=>{
      c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=w;c.stroke();
    };
    const word=(value,x,y,size,tint)=>{
      c.font='bold '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';
      c.strokeStyle='#29150cd6';c.lineWidth=.86;c.strokeText(value,x,y);c.fillStyle=tint;c.fillText(value,x,y);
    };
    const rope=(x,y,X,Y)=>{
      stroke(x,y,X,Y,.66,'#3a2414');stroke(x-.07,y,X-.07,Y,.33,'#f3c888');
    };
    const part=(j,x,y,width,roll=0)=>{
      const r=crop[i][j],h=r[3]*width/r[2];
      c.save();c.translate(x,y);c.rotate(roll);
      c.drawImage(sheet,...r,-width/2,-h/2,width,h);c.restore();
    };
    c.setTransform(c.canvas.width/100,0,0,c.canvas.height/125,0,0);
    c.lineJoin=c.lineCap='round';
    c.drawImage(back,0,0,100,125);
    if(!quiet&&i===0){
      for(let j=0;j<39;j++){
        const y=45+j*1.47%42,x=2+(j*7.23+t*1.25)%54;
        c.globalAlpha=.22*(.5+.5*cos(t*4+j));
        stroke(x,y,x+1+1.7*sin(j),y,.24,'#ffffe7');
      }
      c.globalAlpha=1;
    }
    const show=s.mode==='hold',lead=show&&s.aimed?forecast(s):null,caught=['won','caught'].includes(s.mode);
    if(i===2){
      // 現地の索に沿って滑車を掛ける。支柱の奥へ別の綱を重ねない。
      const y=62.8-.0082*(b.x-59)**2;
      for(const side of [-1,1])rope(b.x+side*9,b.y+4,b.x,y);
      c.beginPath();c.arc(b.x,y,1.35,0,2*PI);c.fillStyle='#512d1b';c.fill();
      c.strokeStyle='#d9b367';c.lineWidth=.44;c.stroke();
      if(!quiet)for(let n=0;n<12;n++){
        const x=(350+n*19+9*sin(1.6*t+s.seed)+5*t)%108-4,y=24+4*n+cos(t*4+n);
        stroke(x,y,x+wind(s)*.26,y-.35,.26,'#ffffff96');
      }
    }else if(i===1){
      for(const height of [99,103]){
        stroke(-3,height+.39,76,height-.13*76,1.39,'#482d18');
        stroke(-3,height,76,height-.13*76-.39,.4,'#e2c8a3');
      }
      for(let x=1;x<75;x+=6)stroke(x,99-.13*x,x+1.5,102.5-.13*x,1.1,'#65482e');
    }else{
      c.beginPath();c.ellipse(b.x,b.y+6.6,15,2.3,0,0,2*PI);c.fillStyle='#113b474c';c.fill();
      for(let j=0;j<3;j++){
        const at=b.x+sin(t*3+j)*2,y=b.y+6.3+j*.7;
        stroke(at-14,y,at+14,y,.24,'#ecffff9c');
      }
    }
    const angle=[.04*sin(t*2.73),-.129,-.08*sin(t*1.56)][i];
    if(caught)part(1,bag.x,b.y-.6,10.4,angle);
    part(0,b.x,b.y+[2.3,5.95,5.9][i],[30,23,24][i],angle);
    if(!caught){
      const gold=lead?.hit;
      const color=gold?'#b3ffbd':'#ffdd71';
      stroke(b.x-b.r,b.y,b.x+b.r,b.y,1.53,'#382313');
      stroke(b.x-b.r,b.y,b.x+b.r,b.y,.77,color);
      if(show){
        word(gold?'いま！':'▼',b.x,b.y-5,4.1,color);
        if(s.aimed){
          for(const [x,y] of lead.path){
            c.beginPath();c.arc(x,y,.55,0,2*PI);
            c.fillStyle=color;c.fill();c.strokeStyle='#29150ca8';c.lineWidth=.17;c.stroke();
          }
          if(s.help||s.miss){
            const left=lead.target.x-b.r,right=lead.target.x+b.r,at=lead.target.y+2.9;
            stroke(left,at,right,at,1.35,'#0c293d');
            c.setLineDash([1.4,1.1]);
            stroke(left,at,right,at,.72,'#fff');
            c.setLineDash([]);
          }
          const x=clamp(lead.x,3,97);
          c.beginPath();c.ellipse(x,lead.y,2.6,1.05,0,0,2*PI);
          c.strokeStyle='#382313';c.lineWidth=1.53;c.stroke();
          c.strokeStyle=color;c.lineWidth=.84;c.stroke();
        }
        rope(s.x,s.y,bag.x,bag.y);
      }
      if(s.mode!=='miss')part(1,bag.x,bag.y-.82,12.8,show?-s.angle*.77:sin(t*6)*.21);
    }
    const pulse=s.t-s.stamp,perfect=abs(s.gap)<=box.r*.24;
    if((caught||s.mode==='miss')&&pulse<1.2){
      const x=clamp(bag.x,16,84),y=bag.y;
      for(let j=0;j<16&&!quiet;j++){
        const a=2.4*j,k=4+(j%4)*4,r=k*pulse;
        c.globalAlpha=clamp(1-pulse*1.21,0,1);
        stroke(x+r*cos(a),y+r*sin(a)+pulse**2*12,x+(r+1)*cos(a),y+(r+1)*sin(a)+pulse**2*12,.54,j%2||!caught?'#fff':'#ffc64c');
      }
      c.globalAlpha=1;
      word(caught?perfect?'ど真ん中！':'届いた！':s.gap<0?'もう少し右へ →':'← もう少し左へ',x,y-7-pulse*5,3.5,caught?'#fff49c':'#fff');
    }
    const at=s.mode==='won'?6:s.vx<-6?9:s.vx>6?3:s.x>b.x?8:4;
    const frame=Math.round(s.phase*4/PI)%8;
    c.save();c.translate(s.x,s.y-1.7);c.rotate(.003*s.vx);
    c.drawImage(poro,at*256,frame*256,256,256,-13,-13,26,26);c.restore();
    if(!s.started&&!s.aimed){
      const w=s.i===2?1:-1;
      for(let j=0;j<3;j++){
        const x=s.x+w*(14+4*j+(quiet?0:1.1*sin(t*3)));
        for(const v of [-1,1]){
          stroke(x,s.y-1,x-w*2,s.y-1+v*1.8,1.9,'#543818');
          stroke(x,s.y-1,x-w*2,s.y-1+v*1.8,1.05,'#ffefb4');
        }
      }
    }
    return !!lead?.hit;
  }
  function open(i,story,prior,onWin,onReturn){
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dlg=document.createElement('dialog');dlg.className='kh';
    dlg.setAttribute('aria-label',places[i]+'の荷運び');
    function add(parent,tag,css,text){
      const a=document.createElement(tag);a.className=css;if(text)a.textContent=text;parent.append(a);return a;
    }
    const board=add(dlg,'div','kh-board'),canvas=add(board,'canvas','kh-world');
    canvas.width=1000;canvas.height=1250;canvas.tabIndex=0;
    canvas.style.visibility='hidden';
    board.style.background='center / cover url(images/story/late/works_'+W.sections[i].id+'.webp)';
    canvas.setAttribute('aria-label','ポロを動かし、'+receiver[i]+'へ'+cargo[i]+'を届ける。矢印キーで動かし、空白で離す。');
    const ctx=canvas.getContext('2d',{alpha:false}),top=add(board,'header','kh-top'),back=add(top,'button','','‹ 工事図');
    add(top,'b','',places[i]);const count=add(top,'strong','');
    const info=add(board,'div','kh-info'),guide=add(info,'b',''),tip=add(info,'small','');
    info.role='status';
    const foot=add(dlg,'div','kh-foot');
    const images=['works_'+W.sections[i].id,'works_loads','rondo_turn'].map(k=>{
      const im=new Image();im.src='images/story/late/'+k+'.webp';return im;
    });
    const s=create(i,Math.random()*2*PI,!!story,prior),startRound=s.round,sound=k=>root.Sfx?.play(k);
    let ready=false,stopped=false,last=0,pointer=null,from,dragged=false,saved=prior,dirty=true,raf=0,paused=false;
    const keys=new Set();
    const close=()=>{stopped=true;dlg.close()};
    back.onclick=close;
    function action(label,fn){
      const b=add(foot,'button','',label);b.type='button';b.onclick=fn;return b;
    }
    function help(){
      count.textContent=(s.round+1)+' / 3';
      guide.textContent=cargo[i]+'を'+receiver[i]+'へ　／　指を離して落とそう';
      tip.textContent=s.miss?'白い破線は、届くころの'+receiver[i]+'の位置。':s.help?story+'の読者が、着く場所を白い破線で合図！':'指でポロを動かして、緑の「いま！」で離そう。';
    }
    let releaseButton;
    function controls(){
      foot.replaceChildren();help();dirty=true;
      if(!ready){guide.textContent='荷造り中…';tip.textContent='';return}
      const gift=s.round<saved?'届いた数の記録　'+saved+' / 3':[reward[i]+'をもう一つ置ける','道幅を測ってもらえる','竜の見せ場も測ってもらえる'][s.round];
      add(foot,'small','',gift);
      // 緑の合図を押した瞬間の振り子で投げる。タップを離すまでに小舟を行き過ぎないように。
      releaseButton=action('荷物を離す',e=>{if(!e.detail)drop()});
      releaseButton.onpointerdown=e=>{if(e.isPrimary&&e.button===0)drop()};
    }
    async function success(){
      const score=s.round+1;
      guide.textContent=[reward[i]+'を二か所に置けます！','道幅を測ってもらえる！','見せ場を探すのも手伝ってくれる！'][s.round];
      tip.textContent=score===1?['こっちの浮標もつなげるぞ！','二つ目の坂も固められるよ！','谷の反対側にも張れるよ！'][i]:
        score===2?'数字を引くと、水色の綱で幅を教えるよ。':'竜を選んで数字を引いて。いい場所に金の綱を張るよ。';
      foot.replaceChildren();
      if(score>saved){
        const ok=await onWin(score);if(stopped)return;
        if(!ok){guide.textContent='まだ保存できていません';action('保存をやり直す',success);return}
        saved=score;
      }
      action('工事図に戻る',close);
      if(score<3){const more=action('次の荷物へ',()=>{next(s);controls();canvas.focus({preventScroll:true});sound('unfold');last=0;raf=requestAnimationFrame(render)});
        more.title=score===1?'２個目で道幅を測れる':'３個目で見せ場を測れる';
      }
      else add(foot,'strong','',(startRound?'今回の':'')+'真ん中　'+s.perfect+' / '+(3-startRound));
    }
    function drop(){
      if(s.mode!=='hold')return;
      if(!s.aimed){tip.textContent='画面の好きな所に触れて、ポロを動かします。';return}
      if(!paused&&release(s)){sound('unfold');keys.clear()}
    }
    function update(e){
      const r=canvas.getBoundingClientRect();
      if(!s.aimed&&s.mode==='hold')help();
      steer(s,100*(e.clientX-r.left)/r.width,125*(e.clientY-r.top)/r.height-9);
    }
    canvas.onpointerdown=e=>{
      if(!ready||paused||pointer!=null||!e.isPrimary||e.button!==0||s.mode!=='hold')return;
      canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;from=e;dragged=false;update(e);
    };
    canvas.onpointermove=e=>{if(e.pointerId===pointer){if(Math.hypot(e.clientX-from.clientX,e.clientY-from.clientY)>6)dragged=true;update(e)}};
    canvas.onpointerup=e=>{if(pointer===e.pointerId){pointer=null;if(dragged||e.timeStamp-from.timeStamp>260)drop()}};
    canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null};
    canvas.oncontextmenu=e=>e.preventDefault();
    dlg.onkeydown=e=>{
      if(!ready||paused)return;
      if(e.key.startsWith('Arrow')){e.preventDefault();keys.add(e.key)}
      if(e.key===' '&&e.target===canvas){e.preventDefault();drop()}
    };
    dlg.onkeyup=e=>keys.delete(e.key);
    function rest(){paused=document.hidden;last=0;pointer=null;keys.clear()}
    function render(now){
      if(stopped||!dlg.open)return;
      const dt=last?Math.min(.085,(now-last)/1000):0;last=now;
      if(!paused&&ready&&(s.mode!=='won'||dirty)){
        const key=k=>Number(keys.has('Arrow'+k));
        if(keys.size)steer(s,s.tx+dt*41*(key('Right')-key('Left')),s.ty+dt*28*(key('Down')-key('Up')));
        const before=s.mode;
        step(s,dt*(quiet?.72:1));
        if(s.mode!==before){
          if(s.mode==='miss')sound(['fieldWater','fieldStone','fieldWait'][i]);
          if(s.mode==='caught')sound('fieldBell');
          if(s.mode==='hold')help();
          if(s.mode==='won')success();
        }
        const green=draw(ctx,s,images,quiet);dirty=false;
        if(releaseButton&&green!==releaseButton.classList.contains('kh-hit')){
          releaseButton.classList.toggle('kh-hit',green);
          releaseButton.textContent=green?'いま！ 離す':'荷物を離す';
        }
      }
      if(s.mode!=='won')raf=requestAnimationFrame(render);
    }
    dlg.onclose=()=>{stopped=true;cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',rest);dlg.remove();onReturn?.(saved)};
    document.addEventListener('visibilitychange',rest);
    document.body.append(dlg);canvas.tabIndex=-1;dlg.showModal();controls();
    Promise.all(images.map(im=>im.decode())).then(()=>{
      if(stopped)return;
      draw(ctx,s,images,quiet);canvas.style.visibility='';
      ready=true;canvas.tabIndex=0;canvas.focus({preventScroll:true});controls();raf=requestAnimationFrame(render);
    }).catch(()=>{guide.textContent='工事現場を読み込めません。';tip.textContent='工事図からもう一度開いてください。'});
  }
  root.ShintoHaul={create,steer,dock,wind,release,step,forecast,next,open};
})(window);
