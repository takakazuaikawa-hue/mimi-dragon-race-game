// 「どっちが先？」予言を聞いたあと、マクラと撮る三つの追い比べ。
// 一走を収録してから観戦する。予想・カメラ・投稿の入力は走行計算に戻さない。
(function(root){
  'use strict';
  const C=root.ShinganCinema;
  const who={flag:'坂の旗の人',stall:'朝市の店主',pier:'連絡船の乗客'};
  const style={escape:'逃げ',front:'先行',mid:'中団',late:'差し',chase:'追い込み'};
  const titles=['最初のカーブ','勝負どころ','ゴール'];
  const places=['flag','stall','pier'];
  const nm=id=>commentaryName(id);
  const speak=(s)=>root.Sfx?.play(s);
  function raceTape(){
    // 実在の通常コースから一度だけ。成績を見て別の競走に引き直さない。
    const races=RACES.filter(r=>r.rank<=4&&r.distance!=='marathon'&&r.mid==='grand_turn');
    return C.capture(races[crypto.getRandomValues(new Uint32Array(1))[0]%races.length]);
  }
  function windowAt(t,i){
    const [p,q,r]=t.phaseEndTaus;
    const marks=[p,q,r,1];
    return {start:marks[i],end:marks[i+1],site:places[i]};
  }
  // 判定時刻以降は参照せず、いま競り合う隣同士を全て列挙する。
  function duels(t,i){
    const {start}=windowAt(t,i),ids=t.standingsAt(start),winner=t.crossings[0].id;
    const pairs=[];
    for(let k=1;k<ids.length;k++){
      const a=ids[k-1],b=ids[k];
      if(a===winner||b===winner)continue;
      const delta=u=>(t.progressAt(a,u)-t.progressAt(b,u))*t.distanceMeters;
      const past=delta(Math.max(0,start-2/t.durationSecHint)),gap=delta(start);
      pairs.push({a,b,gap,k,change:gap-past});
    }
    // 同じ組ばかり追わなくてもよいように候補を切り替えられる。
    return pairs.sort((a,b)=>a.gap-b.gap);
  }
  function check(t,i,pair,pick){
    const duel=duels(t,i)[pair];
    if(!duel||![duel.a,duel.b].includes(pick))throw Error('追いかける二頭を確認してください。');
    const {start,end,site}=windowAt(t,i),ids=t.standingsAt(end),{a,b}=duel;
    const first=ids.indexOf(a)<ids.indexOf(b)?a:b;
    const prev=t.standingsAt(start);
    return {site,pair,pick,first,rival:pick===a?b:a,before:prev.indexOf(pick)+1,
      after:ids.indexOf(pick)+1,hit:first===pick,pass:first===b,front:a,back:b};
  }
  const node=(tag,cls,text)=>{
    const d=document.createElement(tag);d.className=cls;
    if(text!==undefined)d.textContent=text;return d;
  };
  function mount({dlg,host,rail,player,t,recording,exit},memory){
    recording.pairFinish=true;
    const shots=[],winner=t.crossings[0].id;
    let phase='lead',i=0,pair=0,now=null,link,report,readout,last='',duo;
    // 過去の手帖から来たら、接戦のときはその竜を先に。遠くてもボタンから直接追える。
    const remembered=d=>!!memory&&(memory===d.a||memory===d.b);
    function favorite(){
      const k=duels(t,i).findIndex(d=>remembered(d)&&d.gap<=12);
      return Math.max(0,k);
    }
    pair=favorite();
    const btn=(parent,text,fn,cls='')=>{
      const b=node('button',cls,text);b.type='button';b.onclick=fn;parent.append(b);return b;
    };
    dlg.classList.add('s5-live');
    rail.className='s5-rail s5-direct';
    const clear=(kind)=>{
      phase=kind;dlg.dataset.shot=kind;rail.replaceChildren();dlg.scrollTop=0;
    };
    const bar=(msg)=>{
      const hdr=node('div','sd-meta');
      hdr.append(node('small','',(memory?'あの日の一着　':'予言の一着　')+nm(winner)),node('b','',msg));
      const dots=node('span','sd-dots');
      for(let j=0;j<3;j++)dots.append(node('i',shots[j]?shots[j].hit?'won':'miss':j===i?'current':'',String(j+1)));
      hdr.append(dots);rail.append(hdr);
    };
    function mark(){
      now=windowAt(t,i);duo=duels(t,i)[pair];last='';
      clear('lead');bar('マクラのカメラ');
      rail.append(node('strong','sd-ask',duo.gap>4?nm(duo.b)+'、ここから追いつく？':i?'次は、'+who[now.site]+'と！':'あっ、あの二頭、並びそう！'));
      btn(rail,'二頭に寄る',pause,'sd-main');
      recording.until=now.start;
      player.followClip(duo.b,duo.a);
      player.playClip(Math.max(0,now.start-3/t.durationSecHint));
    }
    function pause(){
      const options=duels(t,i);duo=options[pair];
      clear('pick');bar(who[now.site]);
      rail.append(node('strong','sd-ask',titles[i]+'で、前にいるのは？'));
      const row=node('div','sd-vs');
      rail.append(row);
      for(const [id,pos] of [[duo.a,duo.k],[duo.b,duo.k+1]]){
        const b=btn(row,'',()=>choose(id),'sd-dragon');
        const img=node('img','');img.src='images/dragons/'+id+'.png';img.alt='';
        const tag=node('div','');tag.append(node('small','',pos+'番手　'+(style[t.byId[id].style]||'自在')),node('b','',nm(id)));
        b.append(img,tag);b.dataset.id=id;
      }
      const trend=duo.change<-.25?'差を詰める'+nm(duo.b):duo.change>.25?'引き離す'+nm(duo.a):'ほぼ同じ速さ';
      rail.append(node('span','sd-gap',trend+'　／　いま '+duo.gap.toFixed(1)+' m 差'));
      const tabs=node('div','sd-menu');rail.append(tabs);
      btn(tabs,'↺ 少し戻す',mark);
      btn(tabs,'別の二頭　'+(pair+1)+' / '+options.length,()=>{pair=(pair+1)%options.length;speak('tick');pause();});
      const mine=options.findIndex(remembered);
      if(mine>=0&&!remembered(duo))btn(tabs,nm(memory)+'の組',()=>{pair=mine;speak('tick');pause();},'sd-memory');
      recording.until=now.start;
      player.followClip(duo.b,duo.a);player.playClip(now.start,true);
    }
    function choose(id){
      if(phase!=='pick')return;
      clear('run');speak('unfold');
      report=check(t,i,pair,id);
      bar(titles[i]+'まで');
      readout=node('strong','sd-ask');rail.append(readout);
      link=node('progress','sd-progress');link.max=1;rail.append(link);
      const tabs=node('div','sd-menu');rail.append(tabs);
      btn(tabs,'↺ 最初から',()=>player.playClip(now.start));
      btn(tabs,'判定まで送る',finish);
      last='';recording.until=i===2?undefined:now.end;
      player.followClip(id,report.rival);player.playClip(now.start);
    }
    function running(u){
      const diff=(t.progressAt(report.pick,u)-t.progressAt(report.rival,u))*t.distanceMeters;
      const lead=diff>=0?report.pick:report.rival;
      const text=nm(lead)+'が前！　'+Math.abs(diff).toFixed(1)+' m';
      if(last!==text){readout.textContent=text;last=text;}
      readout.classList.toggle('good',lead===report.pick);
      link.value=(u-now.start)/(now.end-now.start);
    }
    function finish(){
      if(phase!=='run')return;
      clear('result');shots[i]=report;
      const d=report;
      bar(who[now.site]);speak(d.hit?'finish':'unfold');
      const row=node('div','sd-result'+(d.hit?' good':''));
      const img=node('img','');img.src='images/dragons/'+d.first+'.png';img.alt='';
      const text=node('div','');text.append(node('b','',nm(d.first)+(d.pass?'、差し切った！':'、譲らなかった！')),
        node('span','',d.hit?['よしっ！　旗、もう一本！','わっ、お釣り渡すの忘れてた！','みんな、甲板に出てきたよ！'][i]:nm(d.pick)+'を追ったら、'+(d.pass?'後ろから抜かれた……！':'届かなかった……！')));
      row.append(img,text);rail.append(row);
      const tabs=node('div','sd-menu');rail.append(tabs);
      btn(tabs,'↺ 見直す',()=>{phase='pick';choose(d.pick);});
      btn(tabs,i===2?'撮った三本を見る':'次の追い比べへ',()=>{if(i===2){exit();return;}i++;pair=favorite();pauseNext();},'sd-main');
      recording.until=now.end;
      player.playClip(now.end,true);
    }
    function pauseNext(){
      now=windowAt(t,i);pause();
    }
    // 中継の実況も、その時に先にいる子を読む。予言の情報は竜本人に渡らない。
    return {begin:mark,result:()=>shots.slice(),tick(u,ended,playing){
      if(phase==='lead'&&u>=now.start)pause();
      else if(phase==='run'){
        running(u);
        if(ended||u>=now.end)finish();
      }
    }};
  }
  function play(tape,memory=null){
    const c=C.ordinary(tape);
    return C.show(c,{title:'マクラのカメラ',mount:args=>mount(args,memory)});
  }
  function rewatch(tape,shots,i){
    const c=C.ordinary(tape),d=shots[i],{start,end}=windowAt(c.timeline,i);
    return C.show(c,{focus:d.pick,rival:d.rival,pairFinish:true,from:start,to:end,title:who[d.site]+'の前で',next:'映像を閉じる',endLabel:nm(d.first)+'が前！'});
  }
  root.ShinganRelay={play,raceTape,check,duels,windowAt,who,rewatch};
})(window);
