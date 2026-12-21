// 聖龍レースの観戦案内。三工区の施工値、案内する竜、開通飛行の記念印を残す。
(function(root){
  'use strict';
  const W=root.ShintoWorks,art='images/story/late/course_desk.webp';
  const ids=W.sections.flatMap(k=>k.workers),name=id=>commentaryName(id);
  const labels=['水しぶきの先へ','火山を駆け上がる','雲の谷をひと飛び'];
  const notes={
    raiou:'ライオウの一歩目、見逃さないでくださいねっ！',
    poro:'水しぶきの中の小さな紫、見つけられますか？',
    glaze:'グレイズのすぐそば、羽ばたきの音を聞いてみてください。',
    fugaku:'坂の下から、フガクの足音を数えてみませんか？',
    goka:'ゴウカのすぐ横を、誰かが抜けたら……そこからですっ！',
    yomi:'ヨミの目がぱちっと開くところ、一緒に見たいです！',
    souten:'ソウテンの前に二頭いたら、わたしはここで待ちます。',
    phenix:'フェニックスの翼、橋を渡りきってからも見ていてくださいっ！'
  };
  const replies={
    raiou:'船が出るより早く来るよ。先頭に雷が見えたら、汽笛を鳴らそうか。',
    poro:'いつも小さくて見失うんだ。今度はここから待ってみるよ。',
    glaze:'子竜たちを連れていくよ。どの子も兄貴のそばだと静かに見てくれるからね。',
    fugaku:'石を運んだ坂だ。あそこで歩幅が変わらないって？　自分の耳で確かめたいね。',
    goka:'先頭が過ぎたら店に戻るつもりだった。よし、ゴウカが来るまで待つよ。',
    yomi:'行きはあくびばっかりだった子だよね。橋のたもとで待ってる！',
    souten:'あの余裕顔を崩す子が二頭も来るかな。うちの子、双眼鏡を持ち出したよ。',
    phenix:'店じまいが遅くても間に合いそうだね。最後の旗は私に振らせてよ。'
  };
  let conflict=false;
  addEventListener('storage',e=>{
    if(!root.chapter5Preview&&typeof SAVE_KEY!=='undefined'&&(e.key===SAVE_KEY||e.key===null))conflict=true;
  });
  function current(){return typeof state!=='undefined'?state.player?.shingan?.festival?.story:null}
  function read(ref){
    if(ref?.kind!=='course'||!ids.includes(ref.id))return null;
    const works={built:ref.road},plans=W.plan({works});
    if(!plans)return null;
    const i=W.sections.findIndex(d=>d.workers.includes(ref.id));
    const m=plans[i].stands.find(d=>d.id===ref.id);
    return {plans,i,m,road:plans.map(d=>d.values),count:plans.flatMap(d=>d.stands).filter(d=>d.ok).length};
  }
  function same(a,b){return a?.length===3&&b?.length===3&&a.every((r,i)=>W.same(r,b[i]))}
  function photos(id){
    const s=current(),road=W.approved(s);
    if(!road||!shinganAllScouted())return [];
    const who=ids.includes(id)?id:ids.includes(s.star)?s.star:'poro';
    const stamp=W.memories(state.player).company===7;
    const lead=stamp?'ポロが鳴らした鈴に、七頭みんなが応えてくれました！':'島のみんなで、海から空まで道をつなぎました。';
    return [{img:art,ref:{kind:'course',id:who,road,...(stamp?{eight:true}:{})},cap:lead+notes[who]}];
  }
  function subject(ref,img,publishing){
    if(img!==art)return null;
    const data=read(ref);if(!data)return null;
    if(publishing&&(conflict||!same(data.road,photos(ref.id)[0]?.ref.road)))return null;
    const stamp=ref.eight===true&&(!publishing||W.memories(state.player).company===7);
    return {kind:'course',id:ref.id,road:data.road,name:'聖龍レース観戦案内',...(stamp?{eight:true}:{})};
  }
  function reply(ref){
    const data=read(ref);if(!data)return null;
    const {i,m}=data;
    return {by:W.sections[i].team,ic:'🚩',back:m.ok?(m.post+1)+'番に席ができたんだね！　'+replies[m.id]:replies[m.id]};
  }
  function wishes(s){
    if(!s?.works||typeof state==='undefined'||!Array.isArray(state.player?.sns?.myPosts))return [];
    const result=[];
    for(const p of state.player.sns.myPosts.slice().reverse()){
      const ref=p.subject;if(ref?.kind!=='course'||!same(s.works.built,ref.road)||!p.replies?.length)continue;
      const d=read(ref);if(!d||!d.m.ok||result.some(r=>r.i===d.i))continue;
      result.push({i:d.i,id:d.m.id,post:d.m.post});
    }
    return result;
  }
  // 返事のあった案内と、いま全員が走る道が同じときだけ、門前町にかかった実物を案内する。
  // 本番開始時に固定した幟は、あとから届いた投稿では掛け替えない。
  function currentBanner(ref){
    const s=current(),d=read(ref);
    if(!s||!d||!d.m.ok||!same(s.works?.built,d.road)||!root.ShintoWorksUI?.watch)return null;
    if(state.player.flags?.gameCleared||Array.isArray(s.readersAtPost)||state.player.shingan.festival.active?.receipt)return null;
    return wishes(s).find(m=>m.id===ref.id&&m.i===d.i);
  }
  function response(box,ref){
    const trip=currentBanner(ref);
    if(!trip||!root.ShintoStreet?.banner)return;
    const btn=document.createElement('button');
    btn.className='kn-ride';btn.type='button';
    const {canvas,image}=root.ShintoStreet.banner(trip.id);
    const cloth=document.createElement('canvas');
    cloth.width=96;cloth.height=256;
    const copy=()=>cloth.getContext('2d').drawImage(canvas,0,0,96,256);
    copy();image.addEventListener('load',copy,{once:true});
    const label=document.createElement('span'),action=document.createElement('b');
    label.textContent=name(trip.id)+'ののぼりが立った！';
    action.textContent='門前町まで見に行く　▶';
    label.append(action);btn.append(cloth,label);
    btn.onclick=async()=>{
      if(btn.disabled||!btn.isConnected)return;
      if(!currentBanner(ref)){
        btn.disabled=true;action.textContent='門前町の案内が変わりました';return;
      }
      btn.disabled=true;
      try{await root.ShintoWorksUI.watch(trip.id,'返事へ戻る','town')}
      catch(_){action.textContent='門前町の試走をもう一度　▶'}
      finally{btn.disabled=false;if(btn.isConnected)btn.focus({preventScroll:true})}
    };
    box.classList.add('kn-has-reply');
    box.append(btn);
  }
  // 施工図を下段に、案内したい一頭を上段の窓に刷る。成績で手に入れる写真帳とは別の版画。
  const plates={
    raiou:['lagoon',0],glaze:['lagoon',1],fugaku:['ascent',0,.543],goka:['ascent',1,.556],
    yomi:['gorge',0],souten:['gorge',1],poro:['wave',0],phenix:['wave',1]
  };
  const images=new Map(),pending=new WeakMap(),cache=new Map();
  function load(src){
    if(!images.has(src)){const im=new Image();im.src=src;images.set(src,im)}
    return images.get(src);
  }
  async function paint(ref){
    const {plans,i,m,count}=read(ref);
    const paper=load(art),actors=ids.map(id=>load('images/dragons/'+id+'.png'));
    const [file,panel,focus=.5]=plates[ref.id];
    const sheet=load('images/story/late/poster_'+file+'.webp');
    const ready=await Promise.all([sheet.decode().then(()=>true,()=>false),paper.decode(),...actors.map(im=>im.decode())]);
    const canvas=document.createElement('canvas');canvas.width=1120;canvas.height=1400;
    const c=canvas.getContext('2d');c.imageSmoothingQuality='high';
    c.drawImage(paper,0,0,1120,1400);
    const ink='#393226',scarlet='#98351b',trim='#956236';
    const text=(str,x,y,size,color=ink,limit=920)=>{
      c.font='bold '+size+'px "Yu Mincho",serif';c.fillStyle=color;c.textAlign='center';c.fillText(str,x,y,limit);
    };
    const line=(arr,color,width)=>{
      c.lineWidth=width;c.strokeStyle=color;c.lineJoin=c.lineCap='round';
      c.beginPath();for(const p of arr)c.lineTo(...p);c.stroke();
    };
    const coin=(x,y,r,bg,stroke)=>{
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=bg;c.fill();
      c.strokeStyle=stroke;c.lineWidth=3;c.stroke();
    };
    if(ready[0]){
      const x=46,y=42,w=1028,h=548;
      const sh=Math.floor(sheet.naturalHeight/2)-10,sw=Math.min(sheet.naturalWidth,sh*w/h);
      const sx=Math.max(0,Math.min(sheet.naturalWidth-sw,sheet.naturalWidth*focus-sw/2));
      c.save();
      c.shadowColor='#20150b';c.shadowBlur=24;c.shadowOffsetY=8;
      c.fillStyle='#392218';c.fillRect(x-12,y-12,w+24,h+24);c.restore();
      c.fillStyle='#d9a453';c.fillRect(x-5,y-5,w+10,h+10);
      c.drawImage(sheet,sx,Math.floor(panel*sheet.naturalHeight/2)+5,sw,sh,x,y,w,h);
      // 竜名と場所は、縮小した投稿でも拾える大きさで。
      const place=W.sections[i].name+'　'+(m.post+1)+'番'+(m.ok?'席':'付近');
      text(place,560,806,42,trim,670);
    }
    if(ref.eight===true){
      c.save();c.translate(878,889);c.rotate(-.14);
      coin(0,0,62,'#feefcdeb',scarlet);
      coin(0,0,55,'#fff5df00',scarlet);
      text('八頭',0,-3,36,scarlet,84);text('開通記念',0,28,21,scarlet,90);
      c.restore();
    }
    text('聖 龍 レ ー ス　観 戦 案 内',ref.eight?464:560,900,55,scarlet,ref.eight?670:810);
    text('神兎大レース　　'+cDistance()+' m　　応援席 '+count+' / 8',560,970,32);
    line([[149,994],[971,994]],trim,2);
    const tones=['#176b80','#a05025','#475587'];
    const locations=[];
    for(let k=0;k<3;k++){
      const d=plans[k],l=105+303*k,pts=[];
      for(const a of d.marks)pts.push([l+303*a.t,1120-(a.x-50)*1.65]);
      line(pts,'#fdf2d8',19);line(pts,tones[k],11);
      text(W.sections[k].name,l+151,1049,35,tones[k]);
      for(const mark of d.stands){
        const t=W.site(mark.post),[x,y]=pts[Math.round(t*160)];
        const pos=l+303*(W.sections[k].workers.indexOf(mark.id)+.5)/d.stands.length;
        line([[x,y],[pos,1223]],mark.ok?tones[k]:'#aa8c62',2);
        coin(x,y,mark.ok?11:7,mark.ok?'#f9d262':'#fffaed',tones[k]);
        locations.push({mark,pos});
      }
    }
    for(const {mark,pos} of locations){
      const star=m.id===mark.id;
      coin(pos,1231,star?53:46,star?'#f3d38c':'#fff5df',star?scarlet:mark.ok?'#ac7426':'#ab9f84');
      const dragon=actors[ids.indexOf(mark.id)];
      c.drawImage(dragon,pos-48,1194,96,72);
      if(star)text('▼',pos,1176,26,scarlet);
    }
    text(name(m.id)+'　／　'+labels[i],560,1347,48,scarlet);
    return canvas;
  }
  function cDistance(){return SHINGAN_SEGS.reduce((v,d)=>v+d.len,0).toLocaleString('ja-JP')}
  function develop(ref){
    const key=JSON.stringify([ref.road,ref.id,!!ref.eight]);
    if(cache.has(key))return cache.get(key);
    if(cache.size>=4)cache.delete(cache.keys().next().value);
    const task=paint(ref).then(c=>c.toDataURL('image/webp',.96)).catch(()=>{cache.delete(key);return null});
    cache.set(key,task);return task;
  }
  function crop(node,ref){
    pending.delete(node);
    if(node.dataset.course){node.style.aspectRatio='';delete node.dataset.course}
    if(!read(ref))return false;
    node.dataset.course='loading';pending.set(node,ref);
    const img=node.tagName==='IMG';
    if(img){node.parentElement.style.aspectRatio='4/5';node.alt='聖龍レースの観戦案内'}
    else{
      if(node.classList.contains('ig-cp-prev'))node.style.aspectRatio='4/5';
      node.style.backgroundSize='contain';node.style.backgroundPosition='center';
    }
    develop(ref).then(src=>{
      if(pending.get(node)!==ref)return;
      if(!src){node.dataset.course='error';return}
      if(img)node.src=src;else node.style.backgroundImage='url("'+src+'")';
      node.dataset.course='ready';
    });
    return true;
  }
  function open(initial){
    const p=state.player,first=photos(initial)[0];if(!first)return;
    const dialog=document.createElement('dialog');dialog.className='kn';dialog.setAttribute('aria-label','観戦案内を刷る');
    const add=(parent,tag,css,text)=>{
      const a=document.createElement(tag);a.className=css;if(text)a.textContent=text;parent.append(a);return a;
    };
    const paper=add(dialog,'div','kn-paper'),preview=add(paper,'img','kn-image');
    const bar=add(dialog,'div','kn-controls');
    const head=add(bar,'div','kn-head');add(head,'b','','どの子の見せ場を伝える？');
    const back=add(head,'button','kn-close','戻る');back.onclick=()=>dialog.close();
    const list=add(bar,'div','kn-cast'),description=add(bar,'p','kn-caption');
    description.setAttribute('aria-live','polite');
    const live=typeof _igCompose==='function'&&typeof broadcastOn==='function'&&broadcastOn();
    const invite=live&&!p.flags?.gameCleared&&!Array.isArray(current()?.readersAtPost)&&!p.shingan?.festival?.active?.receipt;
    const note=add(bar,'p','kn-invite');note.hidden=true;
    const controls=add(bar,'div','kn-choices');
    const take=add(controls,'button','kn-save','画像を保存');
    const info=read(first.ref);
    let ref;
    function select(id){
      ref={...first.ref,id};
      crop(preview,ref);
      for(const b of list.children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
      const hasSeat=info.plans.some(p=>p.stands.some(m=>m.id===id&&m.ok));
      const section=W.sections.findIndex(d=>d.workers.includes(id));
      const old=wishes(current()).find(m=>m.i===section);
      note.hidden=!hasSeat||!invite;
      if(!note.hidden)note.textContent=old?.id===id?'門前町に'+name(id)+'ののぼりが立った！':
        old?'投稿すると、'+name(old.id)+'ののぼりと交代':'投稿に返事が届くと、門前町にのぼりが立つよ';
      description.textContent=hasSeat?notes[id]:'工事図で'+name(id)+'の応援席をつくろう。';
    }
    for(const [k,id] of ids.entries()){
      const b=add(list,'button','kn-pal');
      b.dataset.id=id;b.setAttribute('aria-label',name(id));
      const im=add(b,'img','');im.src='images/dragons/'+id+'.png';im.alt='';
      if(info.plans.some(p=>p.stands.some(m=>m.id===id&&m.ok)))add(b,'span','','✦');
      b.onclick=()=>{select(id);root.Sfx?.play('fieldBell',1+k*.07)};
    }
    take.onclick=async()=>{
      const poster=ref;
      try{
        const canvas=await paint(poster),link=document.createElement('a');
        link.download='聖龍レース観戦案内_'+name(poster.id)+'.png';link.href=canvas.toDataURL('image/png');link.click();
      }catch(_){description.textContent='画像を準備できませんでした。もう一度押してください。'}
    };
    if(live){
      const share=add(controls,'button','kn-share','Pyogramに投稿');
      share.onclick=()=>_igCompose({course:ref.id,host:dialog,beforePost:()=>p===state.player&&dialog.open&&!conflict&&same(current()?.works?.built,ref.road),afterPost:()=>dialog.close()});
    }
    dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();select(first.ref.id);
  }
  root.ShintoNotice={photos,subject,reply,wishes,open,crop,response};
})(window);
