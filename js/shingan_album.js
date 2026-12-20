// 八龍の絵はがき。速さと通過順から、ミミが一頭ずつ見つけた走りを採る。
// 記録には練習の仕方だけを残す。印刷と再生は同じ試走を読み、決戦の帳簿には触れない。
(function(root){
  'use strict';
  const J=root.ShinganJournal,M=root.ShinganPairs;
  const scenes={
    goka:['負けずぎらいの火','降りで追い抜く','谷の風で消えそうだった尾の火が、抜かれた瞬間、ぼんっ！　わたしの耳まで熱くなりました。',3,a=>a[3]<a[2],true],
    raiou:['一拍おくれて、雷鳴','山頂までずっと先頭','シャッターを切って、息を吸って。そこではじめて、雷が鳴ったんです。',1,a=>a[0]===1&&a[1]===1&&a[2]===1],
    souten:['空の色まで変えた翼','出足３番手以下から１着','うまく撮れなかったと思ったんです。隣の人の写真も、隣の隣の人のも、ぜんぶこの青でした。',4,a=>a[0]>=3&&a[4]===1,true],
    yomi:['霧の向こうで、おはよう','山頂から３つ以上前へ','行きは寝ていたんじゃ、なんて書かなくてよかった。霧の向こうで、もうこっちを見ていました。',3,a=>a[2]-a[4]>=3,true],
    phenix:['ひとひらの金色','直線で４つ以上前へ','写真の下のほう。ここですっ！　拾ったら灰色だった羽根、飛んでるときは、こんな色なんです。',4,a=>a[3]-a[4]>=4,true],
    fugaku:['赤い旗の待つ峠','山頂で先頭','同じ坂を登ってみました。フガクの足跡のところだけ、土がぎゅっと固まっていて、歩きやすかったです。',2,a=>a[2]===1,true],
    glaze:['真夏の涼み場','海岸で３番手以内','波しぶきが、つぶつぶの氷になって降ってきました。子竜が集まるわけです。わたしもそこ、いいですか？',1,a=>a[1]<=3],
    poro:['涙と、波しぶき','海岸で２番手以内','追いつきたくて、泣きながら飛んだんだね。……もうちょっと、こっち来て。蝶ネクタイ、直そうね。',1,a=>a[1]<=2]
  };
  const ids=Object.keys(scenes);
  function evaluate(id,before,run){
    const [title,task,caption,at,pred,timed]=scenes[id];
    const places=M.raceNotes(run,id).places;
    const time=t=>t.rows.find(d=>d.id===id).time;
    const gain=Math.round((time(before)-time(run))*100);
    const met=pred(places);
    return {title,task,caption,at,places,gain,met,timed:!!timed,won:met&&(!timed||gain>=150)};
  }
  function read(id,trial){
    if(!Object.hasOwn(scenes,id)||!trial||!['stall','pier','flag'].includes(trial.site)||
       !Array.isArray(trial.lessons)||![1,2].includes(trial.lessons.length)||
       !Array.from(trial.lessons).every(x=>Number.isInteger(x)&&x>=0&&x<5)||
       typeof trial.club!=='boolean')return null;
    const {site,club}=trial,lessons=trial.lessons.slice();
    if(trial.team!=null&&typeof trial.team!=='boolean')return null;
    if(trial.team&&(club||!J.invitation(site,id)))return null;
    const prev=J.rehearse(site,id,[],club),plan=J.rehearse(site,id,lessons,club,!!trial.team);
    const result=evaluate(id,prev.run,plan.run);
    return {id,trial:{site,club,lessons,...(trial.team?{team:true}:{})},result,plan};
  }
  function collected(p){
    const album={};
    for(const id of ids){
      const pick=read(id,p?.kikoFlights?.[id]);
      if(pick?.result.won)album[id]=pick;
    }
    return album;
  }
  const element=(tag,cls='',text='')=>{
    const d=document.createElement(tag);d.className=cls;
    if(text)d.textContent=text;return d;
  };
  function button(host,cls,text,fn){
    const b=element('button',cls,text);b.type='button';b.onclick=fn;host.append(b);return b;
  }
  // 上段は左からゴウカ・ライオウ、下段はソウテン・ヨミ。二枚目はフェニックス・フガク・グレイズ・ポロ。
  const subjects={
    goka:'火山灰の上の靴跡を嗅ぐゴウカ',raiou:'雲の切れ目を見つめるライオウ',
    souten:'帆綱のそばで歌うソウテン',yomi:'航路図を鼻先でたどるヨミ',
    phenix:'空を舞い上がる火の粉を目で追うフェニックス',fugaku:'前脚で宝石を隠そうとするフガク',
    glaze:'翼の下で小竜とささやき合うグレイズ',poro:'赤い旗のそばで転がるポロ'
  };
  const lookout=id=>picture(id,true);
  function picture(id,snapshot=false){
    const index=ids.indexOf(id);
    const card=element('div','sp-view');
    const sheet=element('img');
    sheet.src='images/story/late/'+(snapshot?'lookout_':'album_')+(index<4?'sky':'coast')+'.webp';
    sheet.alt=snapshot?subjects[id]:commentaryName(id)+'　'+scenes[id][0];
    sheet.style.left=index%2?'-103%':'-1%';
    sheet.style.top=index%4>=2?'-103%':'-1%';
    card.append(sheet);return card;
  }
  function title(id){
    return scenes[id][1]+(scenes[id][5]?' ＋ 1.50秒短縮':'');
  }
  function strip(parent,p){
    const album=collected(p);
    const count=Object.keys(album).length;
    const cover=element('div','sp-covers');
    for(const id of ids){
      const tile=album[id]?picture(id):element('i');
      if(!album[id]){
        const icon=element('img');icon.src='images/dragons/'+id+'.png';icon.alt='';tile.append(icon);
      }
      cover.append(tile);
    }
    const b=button(parent,'sp-open','',()=>open(p,Object.keys(album)[0]||'poro',null,()=>{const anchor=document.createElement('div');strip(anchor,p);b.replaceWith(anchor.firstChild);}));
    b.append(element('b','',count===8?'八龍の絵はがき　全八枚！':'八龍の絵はがき　'+count+' / 8　›'),cover);
    return b;
  }
  async function show(pick,finished=true){
    const C=root.ShinganCinema;
    if(!finished)return C.preview(pick.plan.run,pick.id,pick.result.at).play(commentaryName(pick.id)+'　'+pick.result.title,'絵はがきに戻る');
    const t=C.festival(pick.plan.run,true);
    const id=pick.id,start=t.timeline.byId[id].times[pick.result.at-1]||0;
    return C.show(t,{focus:id,from:Math.max(0,start-.055),title:commentaryName(id)+'　'+pick.result.title,next:'絵はがきに戻る'});
  }
  // 発行後にも収集できる。ここでの練習は、本番を再抽選したり、過去の原稿を書き換えたりしない。
  function open(p,initial,onPick,onClose){
    const dlg=element('dialog','sp-book');
    dlg.setAttribute('aria-label','八龍の絵はがき');
    let chosen=initial,attempt=[],site=p.shingan?.festival?.story?.town||'flag',fresh=null,album=collected(p);
    const head=element('header'),tally=element('b');
    head.append(tally);
    button(head,'sp-close','閉じる',()=>dlg.close());
    const deck=element('nav'),detail=element('article');
    dlg.append(head,deck,detail);
    dlg.onclose=()=>{dlg.remove();onClose?.();};
    for(const id of ids){
      const b=button(deck,'','',()=>{
        chosen=id;attempt=[];fresh=null;draw();
      });
      b.dataset.id=id;
    }
    function draw(){
      const count=Object.keys(album).length;
      tally.textContent=count===8?'八龍の絵はがき　全八枚！':'八龍の絵はがき　'+count+' / 8';
      for(const b of deck.children){
        const id=b.dataset.id;
        b.setAttribute('aria-pressed',String(id===chosen));
        b.replaceChildren();
        if(album[id])b.append(picture(id));
        else {
          const icon=element('img');icon.src='images/dragons/'+id+'.png';icon.alt='';b.append(icon);
        }
        b.append(element('small','',commentaryName(id)));
      }
      detail.replaceChildren();
      const pick=album[chosen],name=commentaryName(chosen);
      if(pick){
        const {result,trial}=pick;
        const frame=element('figure','sp-print');
        if(fresh===chosen)frame.classList.add('sp-new');
        const caption=element('figcaption','',result.title);
        frame.append(picture(chosen),caption);
        detail.append(frame,element('p','sp-mimi',result.caption));
        const where={flag:'坂',pier:'桟橋',stall:'朝市'}[trial.site];
        detail.append(element('small','sp-meta',where+(trial.team?'・町と一緒':trial.club?'・合同':'')+'　'+trial.lessons.map(i=>M.segments[i].label).join(' → ')+'　／　'+(p.flags?.gameCleared?result.places.join(' → '):'谷まで '+result.places.slice(0,4).join(' → '))));
        button(detail,'sp-play','▶ '+name+'の試走を観る',()=>show(pick,!!p.flags?.gameCleared));
      }else{
        detail.append(element('h3','',name+'　'+scenes[chosen][0]),element('p','sp-task',title(chosen)));
        if(onPick){
          button(detail,'sp-play',name+'と練習する',()=>{dlg.close();onPick(chosen);});
        }else if(p.flags?.gameCleared){
          const places=element('div','sp-row'),flags=element('div','sp-row');
          for(const [key,label] of [['flag','旗の坂'],['pier','桟橋'],['stall','朝市']]){
            const b=button(places,'',label,()=>{site=key;attempt=[];draw();});
            b.setAttribute('aria-pressed',String(site===key));
          }
          detail.append(places,element('small','sp-meta','取材を振り返る　／　好きな区間に旗を二本まで'),flags);
          for(const [i,d] of M.segments.entries()){
            const b=button(flags,'',d.label,async()=>{
              if(attempt.length===2)attempt=[];
              attempt.push(i);
              const id=chosen,pick=read(id,{site,club:false,lessons:attempt});
              draw();
              if(!pick.result.won)return;
              try{
                await root.ShinganOfficial.keepFlight(p,pick);
                album=collected(p);
                if(chosen===id&&dlg.open){fresh=id;draw();root.Sfx?.play('unfold');}
              }catch(e){
                if(dlg.open)detail.append(element('p','',e.message));
              }
            });
            b.setAttribute('aria-pressed',String(attempt.includes(i)));
            b.append(element('small','',attempt.filter(k=>k===i).length===2?'⚑⚑':attempt.includes(i)?'⚑':''));
          }
          if(attempt.length){
            const pick=read(chosen,{site,club:false,lessons:attempt});
            const {places:ranks,gain}=pick.result;
            detail.append(element('p','sp-score',ranks.join(' → ')+'　'+(gain>=0?'−':'＋')+(Math.abs(gain)/100).toFixed(2)+'秒'));
            button(detail,'sp-play','▶ 試走を観る',()=>show(pick));
            button(detail,'sp-clear','旗を戻す',()=>{attempt=[];draw();});
          }
        }else detail.append(element('p','sp-meta','公開練習のあと、試走でこの走りを見つけよう。'));
      }
    }
    draw();document.getElementById('app').append(dlg);dlg.showModal();
  }
  function request(site){
    const im=element('img','sp-wish');
    im.src='images/story/late/three_wishes.webp';im.alt='';
    im.style.objectPosition=({flag:'left',pier:'center',stall:'right'})[site];
    return im;
  }
  root.ShinganAlbum={ids,evaluate,title,read,collected,open,picture,strip,lookout,request};
})(window);
