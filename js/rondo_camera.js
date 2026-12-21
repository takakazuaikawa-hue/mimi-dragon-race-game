// 追いかけていたときには見えなかったポロの顔を、飛んだ道の上で見つける。
(function(root){
  'use strict';
  const G=root.RondoAir;
  const wrap=a=>(Math.round(a)%360+360)%360;
  // 距離、位置、時計、羽ばたき、水平・垂直の速さ、傾き、飛び方、向き、岸。
  function check(p){
    // 以前の写真は11項目。並走する二人の構図には末尾に 1 が付く。
    const lo=[0,-155,-155,0,0,-140,-130,-87,0,0,-1];
    const hi=[7150,155,155,19201,27000,140,130,87,2,359,1];
    if(!Array.isArray(p)||(p.length!==11&&!(p.length===12&&p[11]===1))||!p[10])return null;
    for(let i=0;i<11;i++)if(!Number.isInteger(p[i])||p[i]<lo[i]||p[i]>hi[i])return null;
    if(p[11]&&Math.abs(p[0]/10-paperAt(p[3]))>8)return null;
    return p.slice();
  }
  function reel(rec){
    if(rec?.line?.length!==144)return null;
    return rec.line.map(([x,y],i)=>{
      const clock=Math.round(rec.time*1.2*i/144);
      return [i*50,x,y,...(rec.film?.[i]||[clock,Math.round(clock*G.dt*68),0,0,0,0])];
    });
  }
  function pose(rows,at,angle,sign){
    let i=1;
    while(i<143&&rows[i][3]<at)i++;
    const l=rows[i-1],r=rows[i],u=Math.max(0,Math.min(1,(at-l[3])/Math.max(1,r[3]-l[3])));
    return [...l.map((n,j)=>j===8?(u<.5?n:r[j]):Math.round(n+(r[j]-n)*u)),wrap(angle),sign];
  }
  function feature(rows,sign){
    // 実際に水面や紙舟へ最も近づいたところを選ぶ。山場は走りごとに違う。
    const best=score=>rows.slice(5).reduce((a,b)=>score(b)<score(a)?b:a);
    const close=best(p=>Math.abs(p[0]/10-3-p[3]/6)+p[2]/9+Math.abs(p[1]/10-G.river(9+p[3]/6,sign))*.24);
    const high=best(p=>-p[2]+Math.cos(p[4]/10)*.4);
    const low=best(p=>p[2]+Math.cos(p[4]/10)*5-Math.abs(p[5])/8-(p[8]===2?30:0));
    return [close,high,low];
  }
  // 本番の５ｍ間隔の撮影時刻で、前後が入れ替わったところを探す。
  // 旧版の等速補間で逆転を作らない。１フレーム分より小さな前後差は並走扱い。
  const paperAt=t=>Math.min(740,9+t*G.dt*20);
  function battles(rec){
    const film=G.check(rec)?.film;
    if(!film)return [];
    const turns=[];
    let ahead=false;
    for(const [i,[at]] of film.entries()){
      const gap=i*5-paperAt(at);
      if(Math.abs(gap)<=.4||ahead===(gap>0))continue;
      ahead=gap>0;
      turns.push({at,ahead});
    }
    return turns;
  }
  // 一覧の一枚と、開いた直後の一枚を同じ瞬間、同じレンズにする。
  function together(rows,sign,turn){
    const snap=pose(rows,turn.at,0,sign);
    const distance=paperAt(turn.at),gap=distance-snap[0]/10,across=G.river(distance,sign)-snap[1]/10;
    snap[9]=wrap(180+Math.atan2(gap*Math.sign(across||1),Math.abs(across))*180/Math.PI);
    snap.push(1);return snap;
  }
  function project(s,p){
    const [d,x,y,t,f,vx,vy,b,k,angle]=p;
    Object.assign(s,{d:d/10,x:x/10,y:y/10,t:t*G.dt,flap:f/10,vx:vx/10,vy:vy/10,
      bank:b/100,dive:k===2,boost:k===1,yaw:angle*Math.PI/180,pair:p[11]===1});
    s.paper.d=paperAt(t);s.paper.x=G.river(s.paper.d,s.map.sign);
  }
  function caption(p){
    if(p[11]===1)return p[0]/10>paperAt(p[3])?'「ポロ！　ここで前に出たんですね！」':'「今度は、わたしの紙舟が前に出ましたっ！」';
    if(p[8]===2)return '「翼をたたんで、海鳥みたいにまっすぐ！」';
    if(p[2]<25)return '「もう少しで、足が水に届きそう！」';
    if(p[2]>=75)return '「あんな高くから、わたしの舟を探してたんだ」';
    if(Math.abs(p[9]-180)<65)return '「ポロ。きみ、こんな顔で走ってたんだ」';
    return '「こんなに大きく、翼をひろげてたんだね」';
  }
  function lens(view,p,staticOnly=false){
    const s=G.create(false,p[10]);s.map.photo=true;project(s,p);
    let raf=0,dead=false,picture=null;
    function invalidate(){
      if(!dead&&!raf)raf=requestAnimationFrame(draw);
    }
    const sky=root.RondoSky.mount(view,s,true,invalidate);
    function draw(time,printing=false){
      raf=0;
      if(dead||!view.dataset.ready)return;
      sky.draw(0);
      const source=view.querySelector(view.dataset.ready==='gl'?'.ra-world':'.ra-fx');
      if(!source||source.hidden)return;
      if(!staticOnly&&!printing)return;
      if(!picture)picture=document.createElement('canvas');
      picture.width=source.width;picture.height=source.height;
      picture.getContext('2d').drawImage(source,0,0);
      if(staticOnly){dispose();picture.className='rc-print';view.append(picture);view.classList.remove('rp-develop')}
    }
    function dispose(){if(dead)return;dead=true;cancelAnimationFrame(raf);sky.dispose()}
    return {dispose,flush(){},move(next){project(s,next);invalidate()},print(){
      cancelAnimationFrame(raf);draw(0,true);
      if(!picture)return;
      const a=document.createElement('a');a.href=picture.toDataURL('image/png');
      a.download='ポロと紙舟_'+Math.round(s.d)+'m.png';a.click();
    }};
  }
  function mount(host,{rec,sign,initial,save,back}){
    const rows=reel(rec),cuts=feature(rows,sign),passes=battles(rec);
    const el=(tag,cls,text='')=>{
      const item=document.createElement(tag);item.className=cls;item.textContent=text;return item;
    };
    const button=(parent,name,act,cls='')=>{
      const b=el('button',cls,name);b.type='button';b.onclick=act;parent.append(b);return b;
    };
    const box=el('section','rp-camera'),view=el('div','rp-view'),bar=el('div','rp-buttons');
    const slider=el('input','rp-time'),readout=el('output','rp-meter'),phrase=el('p','rp-phrase');
    const line=el('div','rp-line'),foot=el('div','rp-bottom');
    slider.type='range';slider.min=rows[0][3];slider.max=rows[143][3];slider.step=1;
    slider.setAttribute('aria-label','飛んだ時間を巻き戻す');
    const boatD=9+cuts[0][3]/6,side=cuts[0][1]/10-G.river(boatD,sign);
    const gap=boatD-cuts[0][0]/10;
    const offset=Math.min(45,23+74/Math.max(3,Math.hypot(side,gap)));
    const angles=[wrap(180/Math.PI*Math.atan2(side,gap)+offset),150,240];
    let at=initial?.[3]??cuts[1][3],angle=initial?.[9]??angles[1];
    let current=initial||pose(rows,at,angle,sign);
    view.setAttribute('role','img');view.setAttribute('aria-label','ポロを左右にドラッグして回り込む');
    view.append(el('span','rp-hint','↔　なぞって回り込む'));
    box.append(view,phrase,bar,line,foot);host.append(box);
    const cam=lens(view,current);
    function turn(by){angle=wrap(angle+by);update()}
    button(line,'↶',()=>turn(-30)).setAttribute('aria-label','左から見る');
    const track=el('div','rp-track');
    track.append(slider);
    line.append(track);
    for(const turn of passes){
      const tick=el('i','rp-tick');
      tick.setAttribute('aria-hidden','true');
      tick.style.left=(100*(turn.at-slider.min)/(slider.max-slider.min))+'%';
      tick.classList.toggle('rp-take',turn.ahead);
      track.append(tick);
    }
    button(line,'↷',()=>turn(30)).setAttribute('aria-label','右から見る');
    view.append(readout);
    for(const [i,text] of ['紙舟を追う',cuts[1][2]>55?'いちばん高く':'羽ばたき',cuts[2][2]<31?'水面へ':'旋回'].entries()){
      button(bar,text,()=>{pair=false;at=cuts[i][3];angle=angles[i];update();root.Sfx?.play('unfold')});
    }
    const lead=el('span','rp-lead');
    if(rec.film?.length===144)view.append(lead);
    // 12番目は二人を一緒に撮るときだけ。これまでに掲載した写真の画角を変えない。
    let jump,pair=initial?.[11]===1;
    if(passes.length){
      // 初回は最後の入れ替わりに合わせる。その後は時刻順にたどれる。
      jump=button(bar,passes.length===1?'追い越し':'抜き合い ↻',()=>{
        let i=passes.findIndex(q=>q.at===at);
        i=i<0?passes.length-1:(i+1)%passes.length;
        const turn=passes[i];
        at=turn.at;
        angle=together(rows,sign,turn)[9];
        pair=true;
        update();root.Sfx?.play('unfold');
      },'rp-exchange');
    }
    function update(keep=false){
      if(!keep){
        current=pose(rows,at,angle,sign);
        if(pair&&Math.abs(current[0]/10-paperAt(current[3]))<=8)current.push(1);
      }
      slider.value=at;
      readout.textContent=(current[3]*G.dt).toFixed(2)+' 秒　'+Math.round(current[0]/10)+' m';
      const gap=current[0]/10-paperAt(current[3]);
      const active=passes.findIndex(q=>q.at===at);
      const scene=passes[active];
      lead.textContent=scene?(scene.ahead?'ポロが前へ！':'紙舟が前へ！'):Math.abs(gap)<1?'ほぼ横並び':
        (gap>0?'ポロが':'紙舟が')+Math.round(Math.abs(gap))+' m 先';
      lead.classList.toggle('rp-ahead',gap>0);
      slider.setAttribute('aria-valuetext',readout.textContent+(lead.isConnected?'　'+lead.textContent:''));
      phrase.textContent=caption(current);
      if(jump)jump.setAttribute('aria-label',passes.length===1?'追い越したところへ':
        '抜き合いを順に見る'+(scene?'　'+(active+1)+' / '+passes.length+'　'+lead.textContent:''));
      [...bar.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(b===jump?!!scene:!scene&&at===cuts[i][3]&&angle===angles[i])));
      cam.move(current);
    }
    slider.oninput=()=>{at=Number(slider.value);pair=false;update()};
    let drag=null;
    view.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      view.setPointerCapture(e.pointerId);drag={x:e.clientX,a:angle,id:e.pointerId};
    };
    view.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      angle=wrap(drag.a+270*(drag.x-e.clientX)/view.clientWidth);update();
    };
    view.onlostpointercapture=()=>{drag=null};
    if(save)button(foot,'この一瞬を紀行に添える',()=>save(current),'ro-primary');
    const print=button(foot,'画像を保存',()=>cam.print(),'ro-sub');
    if(!view.dataset.ready){
      print.disabled=true;
      const ready=new MutationObserver(()=>{
        if(view.dataset.ready){print.disabled=false;ready.disconnect()}
      });
      ready.observe(view,{attributes:true,attributeFilter:['data-ready']});
    }
    button(foot,'戻る',back,'ro-sub');
    update(true);
    return {dispose:cam.dispose,flush:cam.flush,requestLeave:back};
  }
  function still(view,p){return lens(view,p,true)}
  function cover(rec,sign){
    const rows=reel(rec);if(!rows)return null;
    const last=battles(rec).at(-1);
    if(last){
      const shot=together(rows,sign,last);
      if(check(shot))return shot;
    }
    return pose(rows,feature(rows,sign)[1][3],150,sign);
  }
  root.RondoCamera={mount,still,cover,check,caption,battles};
})(window);
