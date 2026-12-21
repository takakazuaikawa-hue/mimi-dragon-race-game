// ミミの現地写真。画像の複製はセーブに入れず、見つけた地形・最初の向きと足どりを残す。
// 同じしぐさを撮りに戻っても、仲間・断章・好感度・旅費の処理には入らない。
(function(root){
  'use strict';
  const subjects={
    goka:['火口の靴あと','あっ、それ、わたしの靴の跡ですっ。','溶岩海岸の道案内','昨日の足跡の上に、今朝はちょっと大きな足跡があったよ。','bangara','黒い砂のついた靴で、あの子の番を待ってる！'],
    raiou:['雨あがりの角','雲の切れ目、わたしより先に見つけました。','棚田の水番','空が晴れるとき、田んぼにもあの角が映るんだ。','tanada','棚田の水番さんが空を指した！'],
    souten:['風の歌','帆綱の音に合わせて、ぱた、ぱた。','帆を張る船乗り','その拍子、うちの船だ。風のない晩はこっちが口笛で返すよ。','kirimina','桟橋で聞いた口笛がする！'],
    yomi:['次の港','地図を広げたら、行きたいところがいっぱいみたい。','水上市の舟売り','その鼻先、うちの浮き桟橋を指してるね。','suijo_ichi','舟売りさんが航路図を振ってる！'],
    phenix:['空に咲く火','火の粉がひとつ。羽根より先に、空へ。','風見の見張り番','吹き流しが垂れていても、上へ吹く風は見えるんだね。','kazami_yagura','櫓の見張り番が羽根を追ってる！'],
    fugaku:['岩のひみつ','一瞬だけ、前脚の下に虹が見えました。どこかは、内緒です。','崖の散歩仲間','場所は聞かないよ。あんなに大きな前脚で、そっと隠すんだね。','kibishis','崖の散歩仲間が前脚をまねてる！'],
    glaze:['翼の下のふたり','何を話していたかは、わたしにもひみつ。','浜のかき氷屋','うちの店の前にも小さな日陰を作ってやろうかな。','sena','かき氷屋さんの小さな日よけだ！'],
    poro:['八枚目の撮影係','みんなの写真を並べていたら、足もとで、ごろんっ。','竜舎の餌番','七頭を撮る間、ずっとそばにいたんだろ。最後の一枚は、この子だね。','ryusha','竜舎の餌番さん、両手で大きな丸！']
  };
  const wild=Object.keys(subjects).slice(0,7);
  const ready=()=>typeof chapterRead==='function'&&chapterRead('5')&&typeof shinganScouted==='function';
  const record=(p,id)=>p?.collection?.[id]?.fieldTrip;
  function read(p,id){
    if(!wild.includes(id))return null;
    const film=record(p,id);
    if(!Array.isArray(film)||film.length<3||film.length>STALK_TURNS+2||
      !Number.isInteger(film[0])||!STALK_MAPS[film[0]]||![1,3].includes(film[1]))return null;
    const d=dragonById(id);
    if(!d)return null;
    let s=stalkOpening(scoutDragonHome(d),d,0,true,null,film[0],film[1]);
    const trail=[s];
    for(const code of film.slice(2)){
      if(!Number.isInteger(code)||code<0||code>=9*56||s.reached||s.loss)return null;
      const guide=Math.floor(code/56),at=code%56;
      s=stalkStep(s,at%7-s.mimi.c,Math.floor(at/7)-s.mimi.r,guide?ScoutTrail.ids[guide-1]:null);
      if(!s||s.loss)return null;
      trail.push(s);
    }
    if(!s.glimpse)return null;
    const grade=s.reached?(s.alarm?2:3):1;
    return {id,grade,steps:s.turn,guide:s.aided,firstGuide:s.firstGuide,trail};
  }
  function step(s,guide){
    const at=s.mimi.c+7*s.mimi.r;
    s.film=[...s.film,at+(guide?1+ScoutTrail.ids.indexOf(guide):0)*56];
    if(s.glimpse&&!s.loss&&(s.reached||s.photoFailed||s.lookout[0]===s.mimi.c&&s.lookout[1]===s.mimi.r))keep(s);
  }
  function keep(s){
    const p=state.player,id=s.d.id,best=read(p,id);
    const grade=s.reached?(s.alarm?2:3):1;
    if(best&&(best.grade>grade||best.grade===grade&&best.steps<=s.turn)){s.photoFailed=false;return}
    const holder=poroColEntry(id),old=holder.fieldTrip;
    holder.fieldTrip=s.film.slice();
    s.photoFailed=!saveGame();
    if(s.photoFailed){
      if(old===undefined)delete holder.fieldTrip;
      else holder.fieldTrip=old;
    }else s.best=grade;
  }
  function retry(host,s){
    const b=el('button','field-retry','写真が保存できません。もう一度保存');
    b.onclick=()=>{keep(s);if(!s.photoFailed)b.remove()};
    host.prepend(b);
  }
  function revisit(id,back){
    if(!ready()||!wild.includes(id)||!shinganScouted(id))return back();
    const d=dragonById(id),loc=scoutDragonHome(d);
    if(!scoutLocationUnlocked(loc))return back();
    state.ui.screen='scout';
    _stalkStart(loc,d,stalkTier(loc,id),true,back,true);
  }
  function arrive(s){
    const back=s.returnTo,id=s.d.id;
    const dlg=el('dialog','field-book field-finish');
    const close=()=>dlg.close();
    dlg.setAttribute('aria-label','竜と合流');
    const score=s.glimpse?(s.alarm?'撮影成功':'気づかれずに撮れた！'):'あっ、カメラを通り過ぎた！';
    dlg.append(el('b','',score),s.glimpse?ShinganAlbum.lookout(id):sprite(id));
    dlg.append(el('p','',s.glimpse?s.turn+'歩　'+(s.aided?(s.firstGuide?commentaryName(s.firstGuide)+' → ':'')+commentaryName(s.aided)+'と一緒':'ひとりで'):'次は青いカメラに寄ってから、この子の横へ。'));
    if(s.photoFailed)retry(dlg,s);
    let again=false;
    button(dlg,'field-return','写真帳へ',close);
    button(dlg,'field-again','もう一度撮りに行く',()=>{again=true;close()});
    dlg.onclose=()=>{dlg.remove();if(again)revisit(id,back);else back()};
    document.body.append(dlg);dlg.showModal();
    if(s.glimpse)root.Sfx?.play('journalPhoto');
  }
  function sprite(id){
    const im=el('img','field-dragon');im.src='images/dragons/'+id+'.png';im.alt='';return im;
  }
  function button(host,cls,text,fn){
    const b=el('button',cls);b.type='button';b.textContent=text;b.onclick=fn;host.append(b);return b;
  }
  function album(p){
    const pages={};
    for(const id of wild){
      const f=read(p,id);
      if(f)pages[id]=f;
    }
    if(Object.keys(pages).length===7&&shinganAllScouted())pages.poro={id:'poro',grade:3};
    return pages;
  }
  function sheet(id,old=false){
    // 公開済みの写真は撮った日の一枚として当時の絵と組で照合する。
    return 'images/story/late/'+(old?'lookout_':'view_')+(ShinganAlbum.ids.indexOf(id)<4?'sky':'coast')+'.webp';
  }
  function subject(ref,img,publishing){
    if(!ref||ref.kind!=='field'||!Object.hasOwn(subjects,ref.id)||(img!==sheet(ref.id)&&img!==sheet(ref.id,true)))return null;
    if(publishing&&(!ready()||!album(state.player)[ref.id]))return null;
    return {kind:'field',id:ref.id,name:subjects[ref.id][0]};
  }
  function photos(){
    if(!ready())return [];
    return Object.keys(album(state.player)).map(id=>({img:sheet(id),ref:{kind:'field',id},cap:commentaryName(id)+'　'+subjects[id][1]}));
  }
  function reply(id){
    if(!Object.hasOwn(subjects,id))return null;
    const [,,by,back]=subjects[id];
    return {by,back,ic:'📷'};
  }
  function ticket(p,id){
    const list=p.sns?.myPosts;
    if(!Array.isArray(list))return null;
    const r=reply(id);
    if(!r)return null;
    return list.slice(-40).reverse().find(t=>t?.subject?.id===id&&subject(t.subject,t.img,false)&&
      t.replies?.[0]?.by===r.by&&t.replies[0].back===r.back);
  }
  function crop(node,ref){
    if(ref?.kind!=='field'||!Object.hasOwn(subjects,ref.id))return false;
    const i=ShinganAlbum.ids.indexOf(ref.id),x=i%2,y=i>=4?Number(i>=6):Number(i>=2);
    if(node.tagName==='IMG'){
      if(node.parentElement)node.parentElement.style.aspectRatio='3/2';
      Object.assign(node.style,{width:'204%',height:'204%',maxWidth:'none',maxHeight:'none',objectFit:'cover',
        transform:'translate('+(-(x*102+1)/2.04)+'%,'+(-(y*102+1)/2.04)+'%)'});
      node.alt=subjects[ref.id][0];
    }else{
      const full=node.classList.contains('ig-cp-prev');
      if(full)node.style.aspectRatio='3/2';
      node.style.backgroundSize=full?'204% 204%':'306% 204%';
      node.style.backgroundPosition=(full?(x?99:1):(x?87:13))+'% '+(y?99:1)+'%';
    }
    node.dataset.field=ref.id;
    return true;
  }
  function invite(p,star){
    if(!ready())return;
    const photos=album(p);
    const id=[star,...Object.keys(photos)].find(id=>photos[id]&&ticket(p,id));
    return id||null;
  }
  function cheer(id){
    return Object.hasOwn(subjects,id)?subjects[id][5]:null;
  }
  // 写真帳からの取材は、断ったときも成功したときも選んだ竜のページに帰る。
  function bookReturn(p,id,restore){
    const go=()=>{
      if(state.player!==p)return;
      root.ShinganJournalUI?.focusScout?.(p,id);
      if(restore?.())return open(p,id,true,restore);
      renderShinganRace();
      if(state.ui.screen==='shingan')open(p,id,true);
    };
    go.photoBook=true;
    return go;
  }
  function open(p,first,back,restore){
    if(state.player!==p||!ready())return;
    const pages=album(p),owned=Object.keys(pages);
    const dlg=el('dialog','field-book');
    dlg.setAttribute('aria-label','竜の素顔　写真帳');
    const top=el('header',''),title=el('b','','竜の素顔　'+owned.length+' / 8枚');
    top.append(title);button(top,'field-close','閉じる',()=>dlg.close());
    const film=el('div','field-strip'),frame=el('div','field-frame');
    dlg.append(top,film,frame);
    const slots=ShinganAlbum.ids;
    const together=!!(back&&root.ShinganOfficial?.stableReady?.(p));
    let lastSeen=false;
    function show(id){
      if(id==='poro')lastSeen=true;
      const photo=pages[id],known=shinganScouted(id),[subjectName,caption,by]=subjects[id];
      for(const b of film.children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
      frame.replaceChildren();
      const image=el('div','field-plate');
      image.append(photo?ShinganAlbum.lookout(id):sprite(id));
      const who=commentaryName(id);
      const post=photo&&ticket(p,id);
      if(photo){
        image.append(el('b','',who+'　'+subjectName));
        if(photo.trail){
          const line=el('div','field-path');
          const trace=photo.trail;
          const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
          svg.setAttribute('viewBox','0 0 70 80');
          const route=document.createElementNS(svg.namespaceURI,'polyline');
          route.setAttribute('points',trace.map(s=>[s.mimi.c*10+5,s.mimi.r*10+5].join(',')).join(' '));
          svg.append(route);
          line.append(svg,el('span','',(photo.guide?(photo.firstGuide?commentaryName(photo.firstGuide)+' → ':'')+commentaryName(photo.guide)+'と':'ひとりで')+' '+photo.steps+'歩'));
          image.append(line);
        }
      }else image.append(el('b','',id==='poro'?'最後の一枚':'まだ見ぬ'+who+'の素顔'));
      frame.append(image);
      if(post)frame.append(el('p','field-voice',by+'　「'+post.replies[0].back+'」'));
      else if(photo)frame.append(el('p','',caption));
      else if(id==='poro'){
        const left=wild.filter(k=>!pages[k]||!shinganScouted(k));
        frame.append(el('p','',left.length?'七頭の仲間の写真がそろうまで、あと'+left.length+'頭。':'みんなでポロのところへ。'));
      }else frame.append(el('p','',known?'青いカメラで一枚。気づかれずに♡へ着けるかな？':'青いカメラで撮ると、何を話しかけたらいいか分かるかも。'));
      const controls=el('div','field-actions');frame.append(controls);
      if(photo&&typeof _igCompose==='function'&&typeof broadcastOn==='function'&&broadcastOn()){
        button(controls,'field-share',post?'もう一度投稿':'写真を投稿する',()=>{
          _igCompose({field:id,host:dlg,beforePost:()=>p===state.player&&dlg.open,afterPost:()=>dlg.close()});
        });
      }
      if(back&&id==='poro'&&!photo){
        for(const next of wild.filter(k=>!pages[k]||!shinganScouted(k))){
          button(controls,'field-next',commentaryName(next)+'へ',()=>show(next));
          if(controls.childElementCount>=2)break;
        }
      }
      if(back&&id!=='poro'&&!known&&typeof stalkReportTarget==='function'&&stalkReportTarget(id)){
        const site=root.IslandMail?.sites[id];
        const label=photo?who+'に声をかけに行く':(site?site.name+'で':'')+who+'を撮る';
        button(controls,'field-return',label,()=>{
          if(state.player!==p||!stalkReportTarget(id))return;
          dlg.close();
          stalkReportDepart(id,bookReturn(p,id,restore),true);
        });
        frame.append(el('small','','取材便　／　旅費は編集部もち'));
      }
      if(id!=='poro'&&known&&back){
        const label=!photo?'写真を撮りに行く':photo.grade===3?'★ '+photo.steps+'歩を縮める':'気づかれずに撮る';
        button(controls,'field-again',label,()=>{
          dlg.close();revisit(id,bookReturn(p,id,restore));
        });
      }
      if(photo&&known&&id!=='poro'&&photo.grade<3)frame.append(el('small','','一度も見つからずに、撮影してから♡へ。'));
      if(together){
        const call=el('div','field-call');
        if(pages.poro&&!lastSeen)button(call,'field-extra','あれっ、もう一枚？',()=>{
          show('poro');root.Sfx?.play('unfold');
          film.querySelector('[data-id=poro]')?.focus({preventScroll:true});
        });
        const next=button(call,'field-together','八頭で竜舎へ　›',async()=>{
          if(next.disabled)return;
          next.disabled=true;
          try{
            if(await root.ShinganOfficial.visitStable(p,()=>dlg.open&&next.isConnected)){
              dlg.close();renderShinganRace();
            }else if(next.isConnected&&p===state.player){
              dlg.close();renderShinganRace();
            }
          }catch(error){
            next.textContent='保存できませんでした。再試行';
            next.title=error.message;
          }finally{next.disabled=false}
        });
        frame.append(call);
      }
    }
    for(const id of slots){
      const b=button(film,'field-stamp','',()=>{show(id);root.Sfx?.play('tick')});
      b.dataset.id=id;b.setAttribute('aria-label',commentaryName(id)+(pages[id]?'　撮影済み':'　未撮影'));
      b.append(pages[id]?ShinganAlbum.lookout(id):sprite(id));
      if(pages[id]?.grade===3)b.append(el('i','','★'));
    }
    show(slots.includes(first)?first:owned[0]||'fugaku');
    document.body.append(dlg);dlg.showModal();
    dlg.onclose=()=>dlg.remove();
  }
  function link(host,p,id,back){
    if(!ready())return;
    const pages=album(p),owned=Object.keys(pages);
    if(!id&&!owned.length&&!back)return;
    const b=button(host,'field-link','',()=>open(p,id,back));
    const choice=id?(pages[id]?id:null):owned[0];
    if(choice)b.append(ShinganAlbum.lookout(choice));
    else b.append(sprite(id||'poro'));
    b.append(el('span','',id&&!pages[id]&&id!=='poro'?'素顔を撮りに行く　›':'素顔の写真帳　'+owned.length+' / 8　›'));
    if(id&&!pages[id]&&id!=='poro'&&back)b.onclick=()=>revisit(id,bookReturn(p,id));
  }
  root.ScoutField={read,step,revisit,arrive,retry,album,photos,subject,reply,crop,invite,cheer,open,link,bookReturn};
})(window);
