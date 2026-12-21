// 第五話の石段から朝の桟橋まで。窓口・練習は同じ帳簿の revision で保存する。
(function (root) {
  'use strict';
  const F = root.ShinganFestival;
  const calls={
    stall:{title:'朝市の屋台で聞く',ask:'お店のみなさん、霧の日に内側を飛んでいた子、覚えてますか？',who:'朝市の店主',reply:'ミルカだよ。うちの屋根、あの子の角だけ霧から見えるんだ。朝の仕込みのあと、隣の店の人も連れてくね。',photo:'bg/nightmarket'},
    pier:{title:'船から見た人を探す',ask:'船から峡谷の出口が見えた方、あそこ、直線でしたっけ？',who:'一番船の乗客',reply:'出口ですぐ右に曲がるよ。ロッソ、片方の翼を畳んでた。船の仲間も見たいって。桟橋で待ってるよ。',photo:'bg/beach'},
    flag:{title:'坂の映像を募る',ask:'フガクの赤い旗が映ってる方、坂のあとの映像、少しだけ見せてくださいっ！',who:'赤い旗の人',reply:'坂の上じゃ先頭だった。離されたのは下りだ。俺、カメラ持ってまたあそこに行くよ。今度は最後まで撮る。',photo:'story/late/dusk_hill'}
  };
  function appendDispatch(host,p){
    const book=p.shingan?.festival,call=book?.story?.callout,g=book?.story?.report?root.ShinganReport?.briefs[call]:calls[call];
    if(book?.story?.report && !root.ShinganReport)return;
    const story=book?.story,shot=story?.shots?.[story.feature];
    if(shot&&story.tape&&root.ShinganRelay&&!book.active?.receipt&&!p.flags?.gameCleared&&!p.shingan?.cleared){
      const post=document.createElement('section');post.className='fi-post fi-feed s5-sns';
      const tag=document.createElement('small'),desc=document.createElement('b'),play=document.createElement('button');
      tag.textContent='マクラのカメラ　／　'+root.ShinganRelay.who[shot.site]+'と';
      desc.textContent=commentaryName(shot.pick)+' と '+commentaryName(shot.rival)+'。どっちが前に出ると思う？';
      play.type='button';play.textContent='▶　ミミが届けた場面を見る';
      play.onclick=()=>root.ShinganRelay.rewatch(story.tape,story.shots,story.feature);
      post.append(tag,desc,play);host.append(post);
    }
    // 公開練習に出てからは、実際に撮って届けた写真と返信を載せる。
    if(story?.journal&&root.ShinganJournalUI){
      if(!story.clips?.length)return;
      let pages;
      try{pages=root.ShinganJournal.pages(story);}catch{return;}
      const feed=document.createElement('section');feed.className='fi-post fi-feed s5-sns sj-bulletin';
      const tag=document.createElement('small');
      tag.textContent='ミミの紀行　／　'+root.ShinganReport.towns[story.town].title;
      feed.append(tag);
      for(const [i,d] of pages.entries()){
        const play=document.createElement('button'),reply=document.createElement('p');
        play.type='button';
        play.textContent='▶ '+commentaryName(d.id)+'　'+d.before+' → '+d.after+'番手'+(d.live?'　生中継':'');
        play.onclick=()=>root.ShinganJournalUI.playPage(story.town,d.round??i,d,commentaryName);
        reply.textContent=root.ShinganReport.briefs[d.crowd].who+'「'+root.ShinganJournalUI.readerVoice(d)+'」';
        feed.append(play,reply);
      }
      const done=book.active?.receipt;
      if(done?.success&&['other','farewell','return','sanctuary','grace'].includes(story.reportStep)){
        const result=document.createElement('b');
        result.textContent='号外を読んだ人たち';
        feed.append(result);
        for(const x of done.other.readers){
          const d=document.createElement('p');
          d.textContent=x.name+'　'+commentaryName(x.pick)+'　'+(x.rate?'千コインが'+Math.round(x.rate*1000)+'コインに。':'外れた。次はどの子が来るかな。');
          feed.append(d);
        }
      }
      if(!p.flags?.gameCleared&&!p.shingan.cleared){
        const back=document.createElement('button');
        back.type='button';back.textContent='取材の続きへ';back.onclick=()=>renderShinganRace();feed.append(back);
      }
      host.append(feed);
      return;
    }
    if(book?.story?.reportStep==='board'&&book.story.board&&root.ShinganIsland){
      if(p.flags?.gameCleared||p.shingan?.cleared||book.active?.receipt)return;
      // マクラの番組欄。本人の投稿・フォロワー・既読には触れず、締切後の記録だけを読む。
      const G=root.ShinganIsland;
      let view;
      try{view=G.ledger(book.story.board);}catch{return;}
      const q=view.receipts.at(-1);
      const info=document.createElement('section');info.className='fi-post fi-feed ig-news';
      const line=(tag,text)=>{
        const part=document.createElement(tag);part.textContent=text;info.appendChild(part);return part;
      };
      line('small','マクラの中継席　／　三日間の予想屋');
      if(q){
        line('b',q.day+'日目　'+G.place[q.at]+'でミミが選んだのは'+G.names[q.pick]);
        line('p',G.place[q.to]+(q.mode==='live'?'から生中継！':'の屋台で上映！')+
          '　一着は'+G.names[q.oracle]+'、二着は'+G.names[q.second]+'。'+
          (q.hit?q.refund?'複勝は的中、元返しだよ。':'複勝は'+(q.odds===1?'1倍強':'約'+q.odds.toFixed(2)+'倍')+'だよ。':'ミミちゃん、惜しかった！'));
        line('p',G.place[q.to]+'から返信　「'+(q.mode==='live'?'こっちも、同じ子を応援してたよ！':'みんなで食べながら、別々の子を応援してたよ。')+'」');
      }
      if(!view.done)line('b',view.day+'日目は'+G.place[view.event]+'で'+G.events[view.event][0]+'。'+(view.at?'ミミは'+G.place[view.at]+'で取材中！':''));
      const resume=line('button','三日間の予想屋に戻る');
      resume.onclick=()=>renderShinganRace();
      host.appendChild(info);return;
    }
    if(!Object.hasOwn(calls,call)){
      if(typeof chapterRead!=='function'||!chapterRead('5')||p.flags?.gameCleared||p.shingan?.cleared||
        book?.active?.receipt||!['island','prepNews'].includes(current(p)))return;
      if(root.ShinganReport&&(!book?.story?.step||book.story.report===1)&&book?.story?.reportStep!=='letter')return;
      const ask=document.createElement('button');ask.className='fi-post fi-feed sf-back';
      ask.textContent='マクラと島祭の目撃情報を募る';
      ask.onclick=()=>{if(!book?.story?.report)state.ui._islandAsk=true;renderShinganRace();};
      host.appendChild(ask);return;
    }
    const box=document.createElement('section');box.className='fi-post fi-feed';
    const add=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;box.appendChild(node);};
    add('small','島祭の取材　／　予想家ミミ');add('b',g.ask||g.question);add('p',g.who+'「'+(g.reply||root.ShinganReport.answerFor(call,typeof poroFound==='function'&&poroFound()))+'」');
    if(book.story.source)add('small','添えた記録　'+book.story.source.title);
    const town=book.story.report && root.ShinganReport?.towns[book.story.town];
    if(town){
      add('b',town.title);
      add('p',town.ask);
      if(book.story.reportStep!=='meet')add('small',town.day);
    }
    const result=book.active?.receipt;
    if(result?.success&&book.active.issue?.showing!=null){
      const live=book.active.issue.pages.find(x=>x.mode==='live');
      add('b','ミミの紀行　号外');
      add('p',live?n(live.pick)+'の走りを中継しました。':'八頭の試走を'+(result.other?.commerce?.stalls?'屋台':'広場')+'で上映しました。');
    }
    if(result?.success&&result.other.readers&&(!book.story.report||['other','farewell','return'].includes(book.story.reportStep))){
      for(const x of result.other.readers)add('p',x.name+'　'+n(x.pick)+'　'+(x.rate?'千コインが'+Math.round(x.rate*1000)+'コインに。':'外れた。次はどの子が来るかな。'));
    }else if(!result && typeof renderShinganRace==='function'){
      const back=document.createElement('button');back.textContent='返信を持って第５話の続きへ';back.onclick=()=>renderShinganRace();box.appendChild(back);
    }
    host.appendChild(box);
  }
  const stageNames = {
    before:'旗を返す',till:'窓口へ', sale:'払戻箱を開ける',yesterday:'昨日の箱を確かめる', oracle:'同じ窓口で札を渡す', refund:'予言のあとの払戻', empty:'窓口の収支', oil:'油を届ける',
    market:'朝市の窓口へ', closed:'島の収支を見る', break:'連絡船を待つ', booking:'次の前売りを確かめる', night:'白紙の掲示板へ', silent:'夜市の戸の前へ', bench:'片づけられた腰掛け', knock:'屋台の戸を叩く',
    soup:'腰掛けを出す', lights:'練習を頼む', promise:'神眼に挑む', paper:'別組の一面を作る', tickets:'新聞を手渡す', other:'隣の払戻を見る', ready:'八頭の合同練習へ', declare:'大レースの宣言へ', race:'神眼レースを見届ける',
    photo:'写真判定を見る', verdict:'ふたりの決着へ', farewell:'セレスティアと朝ごはん', dawn:'窓口の戸を開ける', pier:'朝の桟橋へ'
  };
  const names = {sake:'サケ',mizu:'ミズ',sumika:'スミカ',celestia:'セレスティア',makura:'マクラ',mimi:'ミミ',
    mob_fan:'旗の人',mob_vendor:'朝市の店主',mob_harbor_guide:'船から降りた客'};
  const n = id => _sgName(id).replace(/^.*竜(?=[ァ-ヿ])/,'');
  // 決戦の別組。発走前に読んだものと同じメモを翌朝まで残す。
  const fieldNotes={
    rubel:'赤い翼が開くのは、ゲートの音とほとんど同時。先に曲がりたい。',
    gando:'前が空いていると、霧の中でも真っすぐに飛べる。',
    seram:'峡谷の出口で横風を受けると、青い翼が大きく開く。',
    miruka:'霧の中でも首を振らない。前の子が迷う間に、内へ入る。',
    rosso:'右の翼をすっと畳む。小さく曲がっても、速さが落ちない。',
    baran:'尾に火がつくと一気に前へ。曲がり角で外に膨らむのが心配。',
    momu:'いつも最後から。下りで前の子たちが広がると、隙間を縫ってくる。',
    raika:'飛び出したら、直線は風より速い。霧の手前でどこまで離せるか。'
  };
  const nextIssue={
    rubel:'赤い翼、ゲートが開く前から見ててね！',
    gando:'霧の日は、どうやって前を見てるのかな！',
    seram:'あの青い翼、風がない日もあんなに開くの？',
    miruka:'あの子が内側に入るところ、絵に描いてね！',
    rosso:'あの子、左に曲がるときは、どっちの翼を畳むの？',
    baran:'尾に火がつくとこ、今度こそ見たいな！',
    momu:'あの隙間、どこから見つけたんだろうね！',
    raika:'まっすぐな海の上も飛んでほしいな！'
  };
  // 新聞に丸をつけた子を数日追いかけたミミの、次号の一行。保存は既存の取材先だけ。
  function folioTopic(s){
    return Object.hasOwn(nextIssue,s?.nextTopic)?s.nextTopic:s?.topic;
  }
  function followUp(p) {
    const id=folioTopic(p?.shingan?.festival?.story);
    if(!Object.hasOwn(nextIssue,id))return '';
    const findings={
      rubel:'あの赤い翼、音が鳴る前に、先っぽだけぴんと立つんです。',
      gando:'霧の中でね、前の子が翼を打つたびに、耳がそっちを向くんです。',
      seram:'風のない朝は、翼をちょっとしか開かなかったんです。横風の日と絵を並べました！',
      miruka:'内側へ入るところ、六枚描きました。こうやって、ぱらぱらめくると……ほらっ！',
      rosso:'左に曲がるときは、左の翼でした。……一度だけ、両方開いたまま、あの帽子の子のところへ！',
      baran:'尾の火、先っぽからだと思うでしょ？　根元から、一節ずつなんです！',
      momu:'下りに入る前に、一度だけ高く飛ぶんです。そこからだと、前の子の間がちゃんと見えました。',
      raika:'海の上、飛んでくれました！　島を一周した船の人が、向こうの港でも見たって！'
    };
    return n(id)+'のところ、開いてみてください。'+findings[id];
  }
  const initial = p => Object.fromEntries(SHINGAN_ROSTER.map(d=>[d.id,(p.shingan?.ab?.[d.id] || d.ab0).slice()]));
  // 別の練習日程を初日から立てる。持ち込みの p.shingan.ab には触れない。
  const newSchedule=()=>group(initial({}));
  // 合同練習は各竜の苦手を中心に補う育成案。持ち込みの能力は下げない。
  const camp = {goka:[89,62,56,55],raiou:[85,81,94,61],souten:[65,66,60,62],yomi:[52,60,94,71],
    phenix:[83,65,63,77],fugaku:[62,91,72,45],glaze:[60,68,73,90],poro:[88,96,68,56]};
  function group(training) {
    return Object.fromEntries(Object.entries(training).map(([id,row])=>[id,row.map((v,i)=>Math.max(v,camp[id][i]||0))]));
  }
  // 祠での予想はミミの手帖にだけ残す。レースの出走・結果・投票には使わない。
  function forecast() {
    return new Promise(resolve=>{
      const menu=document.createElement('dialog');
      menu.className='fn-forecast';
      menu.setAttribute('aria-label','ミミの下見手帖');
      menu.innerHTML='<small>ミミの手帖　／　きょうの最終組</small><h2>旗の人に、誰を推す？</h2><p>短い上り坂。前へ出るのは、誰が早い？</p>';
      const options=[
        ['fugaku','坂を上り切っても、息は乱れず。'],
        ['raiou','ゲートが開く前、もう翼に雷が。'],
        ['souten','追いかける相手がいると、ぐっと伸びる。']
      ];
      const finish=id=>{menu.close();menu.remove();resolve(id);};
      const old=typeof state!=='undefined'&&state.player?.readingNotes?.length&&root.ShinganFestival?.capture(state.player);
      for (const [id,text] of options) {
        const b=document.createElement('button');
        b.type='button';
        b.innerHTML='<img src="images/dragons/'+id+'.png" alt=""><b>'+n(id)+'</b><span>'+text+'</span>';
        const trace=old&&root.ShinganBaton?.pageFor(old,id);
        if(trace){
          const past=document.createElement('small');past.className='fn-mark';
          past.textContent=trace.race.raceName+'　'+trace.early+' → '+trace.mid+' → '+trace.rank+'着';
          b.append(past);
        }
        b.onclick=()=>finish(id);menu.appendChild(b);
      }
      const pass=document.createElement('button');
      pass.type='button';pass.textContent='まだ決めずに顔を上げる';
      pass.onclick=()=>finish(null);menu.appendChild(pass);
      menu.oncancel=e=>{e.preventDefault();finish(null);};
      document.body.appendChild(menu);
      menu.showModal();
    });
  }
  // 紙の下端を持ち上げる。途中で指を戻せば、まだ答えは確定させない。
  function liftFold(b,reveal) {
    let hand=null;
    const end=()=>{
      hand=null;
      b.classList.remove('fn-held');
      b.style.removeProperty('--tilt');
    };
    b.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||b.disabled)return;
      b.setPointerCapture(e.pointerId);
      hand={pointer:e.pointerId,y:e.clientY,moved:false};
      b.classList.add('fn-held');
    };
    b.onpointermove=e=>{
      if(!hand||hand.pointer!==e.pointerId)return;
      const dy=hand.y-e.clientY;
      if(Math.abs(dy)>7)hand.moved=true;
      const turn=Math.max(0,Math.min(1,dy/b.offsetHeight));
      b.style.setProperty('--tilt',(-180*turn)+'deg');
    };
    b.onpointerup=e=>{
      if(!hand||hand.pointer!==e.pointerId)return;
      const open=hand.moved&&(hand.y-e.clientY)>b.offsetHeight*.39;
      const moved=hand.moved;
      end();
      if(open)reveal();
      // ブラウザーがドラッグ後に発行する click だけを抑える。次のタップやキーは通す。
      if(moved){
        const skip=click=>{if(click.detail)click.stopImmediatePropagation();};
        b.addEventListener('click',skip,{capture:true,once:true});
        b.addEventListener('pointerdown',()=>b.removeEventListener('click',skip,true),{once:true});
      }
    };
    b.onlostpointercapture=b.onpointercancel=end;
    b.onclick=reveal;
  }

  function letters() {
    return new Promise(resolve=>{
      const dlg=document.createElement('dialog');
      dlg.className='fn-letters';
      dlg.setAttribute('aria-label','セレスティアの予言');
      dlg.innerHTML='<header>観客席<h2>発走前に預かった二枚</h2></header>'+
        '<div class="fn-arrivals"></div><div class="fn-papers"></div>'+
        '<p aria-live="polite">なんて書いたんだろう……。</p>';
      let opened=0;
      const hint=dlg.querySelector('p'),next=document.createElement('button');
      const close=()=>{dlg.close();dlg.remove();resolve();};
      for(const [race,id,name] of [['第二','miruka','ミルカ'],['第三','gando','ガンド']]){
        const result=document.createElement('div');
        result.innerHTML='<img src="images/dragons/'+id+'.png" alt=""><span>'+race+'レース<b>一着　'+name+'</b></span>';
        dlg.querySelector('.fn-arrivals').append(result);
        const b=document.createElement('button');
        b.type='button';b.setAttribute('aria-label',race+'レースの予言を開く');
        b.innerHTML='<b></b><span><i>'+race+'レース<small>↑ 開く</small></i><em>'+race+'レース<br>一着</em></span>';
        liftFold(b,()=>{
          if(b.disabled)return;
          b.disabled=true;
          b.querySelector('b').textContent=name;
          b.setAttribute('aria-label',race+'レースの一着も予言も'+name);
          b.dataset.open='yes';result.classList.add('fn-hit');
          root.Sfx?.play('unfold');
          hint.textContent=++opened===1?(id==='gando'?'……まさか。あのガンドを？':'ミルカ！　……じゃあ、ガンドも？'):'……二枚とも、一着の子だ。';
          if(opened===2){next.disabled=false;next.focus({preventScroll:true});}
          else dlg.querySelector('button:enabled').focus({preventScroll:true});
        });
        dlg.querySelector('.fn-papers').append(b);
      }
      next.type='button';next.disabled=true;next.textContent='セレスティアの顔を見る';next.onclick=close;
      dlg.appendChild(next);dlg.oncancel=e=>{e.preventDefault();close();};
      document.body.appendChild(dlg);dlg.showModal();
    });
  }
  // ガンドの締切前の控えを再現。本人の票をいったん抜き、候補を一つずつ戻す。
  // 元手は机上の35票。実際の投票やプレイヤーの所持金には触れない。
  function stakesFor(again=false){
    const held=again?4:1;
    return Array.from({length:35},(_,i)=>{
      const count=i+1;
      const paid=root.ShinganEconomyLab.settlePool({winner:held+count,others:9},['winner']);
      const rate=paid.payout/(held+count);
      return {count,rate,profit:Math.round(count*1000*(rate-1))};
    });
  }
  function wager(){
    return new Promise(resolve=>{
      const dlg=document.createElement('dialog');
      dlg.className='fn-forecast fn-wager';
      dlg.setAttribute('aria-label','セレスティアの買い方を当てる');
      const close=()=>{dlg.close();dlg.remove();resolve();};
      const coins=x=>x.toLocaleString('ja-JP');
      const play=again=>{
        const turns=stakesFor(again),best=turns.reduce((a,b)=>a.profit>b.profit?a:b);
        const first=again?5:35;
        const history=again?stakesFor(false):null;
        dlg.innerHTML='<div class="sj-hand"><div><img src="images/story/late/celestia_wager.webp" alt="手帳の上に一枚の金貨を立て、ミミの答えを待つセレスティア"><img class="sj-wink" src="images/story/late/celestia_wager_closed.webp" alt=""></div>'+
          '<b>'+(again?'灰色は前の利益。２回だけ試していいよ':'「ね、わたしは何票買ったでしょう？」')+'</b></div>'+
          '<h2>ガンドの単勝　何票が一番得？</h2>'+
          '<small>手帳で試算　１票千コイン・所持金は減りません</small>'+
          '<div class="sj-stakes"><div class="sj-pool"><span>先客　ガンド '+(again?4:1)+'票・ほか９票</span><span></span></div><output></output><div class="sj-profit" aria-hidden="true"></div>'+
          '<div class="sj-stake-tools"><button type="button" aria-label="一票減らす">−</button>'+
          '<input type="range" min="1" max="35" step="1" value="'+first+'" aria-label="ガンドを買う票数">'+
          '<button type="button" aria-label="一票増やす">＋</button></div></div>'+
          (again?'<div class="sj-probes"><button type="button" class="sj-probe"></button><div aria-live="polite"></div></div>':'')+
          '<button type="button" class="sj-agree"></button><div class="fn-answer" aria-live="polite"></div>'+
          '<button type="button" class="fn-leave">答えを見る</button>';
        const chart=dlg.querySelector('.sj-profit'),input=dlg.querySelector('input'),status=dlg.querySelector('output');
        const [minus,plus]=dlg.querySelectorAll('.sj-stake-tools button');
        const agree=dlg.querySelector('.sj-agree'),answer=dlg.querySelector('.fn-answer'),leave=dlg.querySelector('.fn-leave');
        const probes=dlg.querySelector('.sj-probes'),sampled=new Set(),tried=new Set();
        const pairStart=n=>Math.min(n,turns.length-1);
        const cells=turns.map(q=>{
          const bar=document.createElement('i');
          if(again){
            bar.classList.add('seen');
            const scale=100/history[first-1].profit;
            bar.style.setProperty('--before',scale*history[q.count-1].profit+'%');
            bar.style.setProperty('--trial',scale*q.profit+'%');
          }
          bar.style.setProperty('--gain',100*q.profit/best.profit+'%');chart.append(bar);return bar;
        });
        chart.classList.toggle('memory',again);
        function scrub(e){
          const r=chart.getBoundingClientRect();
          input.value=1+Math.floor(turns.length*(e.clientX-r.left)/r.width);
          update();
        }
        chart.onpointerdown=e=>{
          if(!e.isPrimary||e.button!==0)return;
          chart.setPointerCapture(e.pointerId);scrub(e);
        };
        chart.onpointermove=e=>{if(chart.hasPointerCapture(e.pointerId))scrub(e)};
        const paid=dlg.querySelector('.sj-pool span:last-child');
        let previous=first,fixed=false,tick=0,original=null;
        function update(){
          const value=Number(input.value),q=turns[value-1];
          // 速く動かしても、通過した金額の試算を全部残す。
          for(let i=Math.min(value,previous)-1;i<Math.max(value,previous);i++)cells[i].classList.add('seen');
          cells[previous-1].classList.remove('here');cells[value-1].classList.add('here');
          if(previous!==value&&performance.now()-tick>65){tick=performance.now();root.Sfx?.play('tick');}
          const moved=previous!==value;
          previous=value;
          minus.disabled=value===1;plus.disabled=value===35;
          if(again&&!fixed){
            const sample=probes.firstChild,from=pairStart(value);
            const known=sampled.has(from);
            sample.hidden=sampled.size>=2;
            sample.disabled=known;
            sample.textContent=from+'票と'+(from+1)+'票を試算'+(known?'済み':'　あと'+(2-sampled.size)+'回');
          }
          if(again&&!fixed&&!tried.has(value)){
            status.innerHTML='<b>'+value+'票</b><span>前回の正解 ５票</span><strong>利益 ？</strong>';
            input.setAttribute('aria-valuetext',value+'票。前回の正解は５票');
            paid.textContent='払戻 ？';
            agree.textContent=value+'票で勝負！';
            return;
          }
          paid.textContent='払戻 '+coins(value*1000+q.profit);
          if(fixed&&original){
            const delta=q.profit-original.profit;
            paid.textContent=delta===0?'払戻 '+coins(value*1000+q.profit):
              '回答比 '+(delta>0?'＋':'−')+coins(Math.abs(delta));
            paid.dataset.change=delta>0?'up':delta<0?'down':'same';
            if(q===best&&moved)root.Sfx?.play('coin');
          }
          const rate=q.rate.toFixed(2);
          status.innerHTML='<b>'+value+'票</b><span>'+(Math.abs(Number(rate)-q.rate)>.000001?'約':'')+rate+'倍</span><strong>利益 ＋'+coins(q.profit)+'</strong>';
          input.setAttribute('aria-valuetext',value+'票。払戻 '+coins(value*1000+q.profit)+'。利益 '+coins(q.profit));
          agree.textContent=value+'票で勝負！';
        }
        function reveal(choice){
          if(fixed)return;
          fixed=true;
          root.Sfx?.play(choice===best?'coin':'unfold');
          for(const row of cells)row.classList.add('seen');
          cells[best.count-1].classList.add('peak');
          chart.classList.remove('memory');
          if(probes)probes.hidden=true;
          original=choice;
          if(choice)cells[choice.count-1].classList.add('placed');
          update();
          agree.hidden=true;
          const line=again&&choice?.count===5?'５票から、もう３票。倍率は下がるけど、手元にはあと２００コイン残るよ。':!choice?'買えば買うほど、わたしの取り分が大きくなるけど、倍率も下がるんだ。':
            choice===best?(again?'あ、読まれちゃった。……わたしの手元、ずっと見てたでしょ？':'当てたっ！　じゃあ、先に買った人がもっといたら？'):
            choice.profit===0?'全部当たって、増えたのはゼロ。……ちょっと悔しいでしょ？':
            choice.count<best.count?'倍率はいいね。もう少し買っても、まだ儲かるよ。':'買いすぎると、自分で倍率を下げちゃうんだ。';
          const diff=choice?'あなたの利益　＋'+coins(choice.profit)+'　／　':'';
          answer.innerHTML='<strong>'+diff+'彼女　＋'+coins(best.profit)+'</strong><p>セレスティアは <b>'+best.count+'票</b>。「'+line+'」</p>';
          if(!again){
            const replay=document.createElement('button');
            replay.type='button';replay.textContent='もう一問　先客が増えたら？';
            replay.onclick=()=>play(true);answer.appendChild(replay);
          }
          leave.textContent='セレスティアに手帳を返す';leave.onclick=close;
          leave.focus({preventScroll:true});
          dlg.scrollTop=dlg.scrollHeight;
        }
        if(probes)probes.firstChild.onclick=()=>{
          const from=pairStart(Number(input.value));
          if(fixed||sampled.size>=2||sampled.has(from))return;
          sampled.add(from);
          for(const i of [from-1,from]){tried.add(i+1);cells[i].classList.add('tested')}
          const a=turns[from-1],b=turns[from];
          const entry=document.createElement('button');
          entry.type='button';
          entry.textContent=a.count+'票 ＋'+coins(a.profit)+'　'+(a.profit<b.profit?'↗':a.profit>b.profit?'↘':'＝')+'　'+b.count+'票 ＋'+coins(b.profit);
          entry.setAttribute('aria-label',entry.textContent+'。'+(a.profit===b.profit?'左':'利益の高い方')+'に合わせる');
          entry.onclick=()=>{input.value=a.profit>=b.profit?a.count:b.count;update()};
          probes.lastChild.append(entry);
          root.Sfx?.play('tick');update();
          input.focus({preventScroll:true});
        };
        minus.onclick=()=>{input.stepDown();update();};
        plus.onclick=()=>{input.stepUp();update();};
        input.oninput=update;
        agree.onclick=()=>reveal(turns[Number(input.value)-1]);
        leave.onclick=()=>reveal(null);update();dlg.scrollTop=0;
        if(dlg.open)input.focus({preventScroll:true});
      };
      play(false);dlg.oncancel=e=>{e.preventDefault();close();};
      document.body.appendChild(dlg);dlg.showModal();
      dlg.querySelector('input').focus({preventScroll:true});
    });
  }
  function atStairs(pick) {
    const text=pick==='raiou'?'ミミちゃんも当てたの？　明日から下見に行かずにすむね。':
      ['souten','fugaku'].includes(pick)?'今日は'+(pick==='souten'?'ソウテン':'フガク')+'、買わずにすんだよ。姉さんのおかげだね。':
      'あっ、俺の旗！　ごめんな、払戻に並んでたら船の時間でさ。';
    return [
      {s:'mob_fan',t:text,name:'旗の人',side:'left',img:'images/cast/stand/mob_fan.webp',bg:'images/bg/office.webp',exit:['mimi','celestia'],action:'赤い旗を返す'},
      {s:'sumika',t:'祠の前は、あんなに賑わっていたのに。……次の開催費が足りません。',lens:'counter',exit:['mob_fan'],action:'昨日の客が全員、一着を買ったら？'},
      {s:'mimi',t:'待ってください。さっきのセレスティアさんみたいに、枚数を変えたら……？',lens:'crowded',e:'panic'},
      {s:'mimi',t:'……全部、払い戻し。あの人、席、取っといてって……。わたし、旗を結んで、ずっと……。',e:'listening'},
      {s:'mimi',t:'セレスティアさん。次の神兎大レースで、わたしと勝負してください。',e:'listening',tableau:'challenge',exit:['sumika']},
      {s:'celestia',t:'……ミミちゃんがどの子を育てても、わたし、一着を当てるよ。',e:'serious'},
      {s:'mimi',t:'はい。でも……当てても増えなかったら、あの人、ほかのレースも見てくれるかも。',e:'listening'},
      {s:'celestia',t:'ふふっ。じゃあ、千コインで一枚。単勝、複勝、ワイド。いちばん儲かる券をわたしが選ぶ。',e:'coin',bg:'images/bg/office.webp'},
      {s:'celestia',t:'増えたら、わたしの勝ち。千コインのままなら、引き分け。どう？',e:'coin'},
      {s:'mimi',t:'受けますっ！　あの人が、セレスティアさんの答えを聞いても、わたしの予想を聞きたくなるように！',e:'smile',action:'ホームに戻る'}
    ].map(line=>({...line,place:'最終便の前　払戻窓口'}));
  }
  function openEye() {
    new Image().src='images/story/late/promise_bench.webp';
    if(typeof playShinganCutin!=='function')return;
    playShinganCutin();
    const overlay=document.getElementById('sg-cutin');
    if(!overlay)return;
    overlay.classList.add('fn-eye');
    const portrait=document.createElement('div');
    portrait.className='fn-divine';
    overlay.prepend(portrait);
    overlay.querySelector('.sg-kicker').textContent='セレスティア・ブラックメテオ';
    overlay.querySelector('.sg-title').textContent='生命淘汰の神眼';
    overlay.querySelector('.sg-sub').textContent='「……うん。最後の子まで、視えるよ」';
    return new Promise(resolve=>{
      const wait=new MutationObserver(()=>{
        if(!overlay.isConnected){wait.disconnect();resolve();}
      });
      wait.observe(overlay.parentNode,{childList:true});
    });
  }
  function activity(p) {
    return JSON.stringify([p.completedRaces,Object.keys(p.meals?.eaten||{}).length,p.islandLife?.seq,
      Object.values(p.collection||{}).filter(x=>x?.scouted).length,p.flags?.poroFound,p.kikoArts?.length,
      p.islandDiscovery,p.island?.lv,p.outfitsBought?.length,p.kurashi?.visits]);
  }
  function current(p) {
    const book=p.shingan?.festival, s=book?.story || {};
    if (book?.active?.receipt?.success && book.active.rules!==3) return s.step==='pier'?'pier':'dawn';
    if (book?.active && book.active.rules!==3) return 'legacy';
    if (s.step==='break' && activity(p)!==s.since) return 'market';
    return s.step || 'island';
  }
  function label(p) {
    const step=current(p);
    const story=p.shingan?.festival?.story;
    if(story?.report)return root.ShinganReport?.chapters[story.reportStep]||'島の約束を開く';
    if(step==='island')return story?.step?'島の約束を開く':'島の地図へ';
    if(p.shingan?.festival?.story?.island&&['audience','prepNews','guests','practice','promiseIsland'].includes(step))
      return ({audience:'予想会の続き',prepNews:'号外の続き',guests:'読者の声',practice:'八頭の竜舎へ',promiseIsland:'セレスティアとの約束'})[step];
    if (step==='pier' && p.shingan?.festival?.story?.visited?.length===3 && !p.shingan.festival.story.reopened) return '掲示板に次の開催日を書く';
    if (step==='market' && p.shingan?.festival?.story?.markets?.length) return '連絡船の日の窓口へ';
    if (step==='ready' && !shinganAllScouted()) return '決戦の八頭に会いに行く';
    if (step==='ready' && p.shingan?.festival?.active) return '竜を育て、神眼に挑む';
    return stageNames[step] || '神眼レースの記録へ';
  }
  const warmArt=new Map();
  function warm(...assets){
    if(typeof Image==='undefined')return;
    for(const src of assets)if(!warmArt.has(src)){
      const image=new Image();image.src=src;warmArt.set(src,image);
      if(warmArt.size>14)warmArt.delete(warmArt.keys().next().value);
    }
  }
  function render(stage,ui) {
    const {app,p,r,view:v,el,button,art,amount,signed,rows,change,snapshot,finish}=ui;
    const s=r.story || {}, step=stage==='counter'&&!s.step?'before':current(p), markets=s.markets || [], day=markets.length, result=v.lastResult;
    if(step==='break')warm('images/bg/beach.webp','images/cast/stand/mob_harbor_guide.webp');
    if(step==='booking')warm('images/story/late/arena_closed.webp','images/story/late/nightmarket_closed.webp','images/cast/stand/makura.webp');
    if(step==='night'||step==='silent')warm('images/story/late/nightmarket_closed.webp','images/cast/stand/celestia_sad.webp');
    if(step==='bench'||step==='knock')warm('images/bg/nightmarket.webp','images/cast/stand/sake_smile.webp','images/cast/stand/celestia.webp');
    if(step==='race')warm('images/cast/stand/makura.webp','images/cast/stand/makura_smile.webp','images/cast/stand/celestia.webp','images/cast/stand/sumika.webp',
      typeof fifthStorySprite==='function'?fifthStorySprite('listening',p):outfitImg(currentOutfitId(),'default'));
    if(step==='photo')warm('images/story/shingan_clear.webp','images/story/late/island_pressure.webp','images/cast/stand/celestia_smile.webp');
    if(step==='farewell'&&s.portBeat===2)warm('images/story/late/island_new_dawn.webp','images/cast/stand/mob_fan.webp',
      typeof fifthStorySprite==='function'?fifthStorySprite('listening',p):outfitImg(currentOutfitId(),'default'));
    const put = (...items)=>app.append(...items);
    const note = (text,cls='fn-note')=>put(el('p',cls,text));
    const open=stage==='island'||s.island===1||!!ui.returning;
    const advance = (to,extra={},top=true)=>change(book=>({...book,revision:book.revision+1,story:{...s,...(open?{island:1,sawIsland:true,justAsked:false}:{}),...extra,step:open&&to==='ready'&&step==='practice'?'practice':to}}),top);
    const go = (text,to,extra)=>button(app,text,()=>{
      if (root.Sfx && ['knock','soup'].includes(to)) Sfx.play(to==='knock'?'shutterKnock':'ladleTap');
      return advance(to,extra);
    },'sf-primary');
    const detail = title=>{const d=el('details','sf-details');d.appendChild(el('summary','',title));put(d);return d;};
    const hero = (eyebrow,title,src='story/late/arena_before_dawn')=>{
      const h=el('header','fn-hero'),img=el('img');img.src='images/'+src+'.webp';img.alt='';
      h.append(img,el('small','',eyebrow),el('h2','',title));put(h);
    };
    const say=(who,text,expr='')=>{
      const b=el('div','fn-voice'),im=el('img'),line=el('div');
      if(who==='mimi') im.src=typeof fifthStorySprite==='function'?fifthStorySprite(expr||'listening',p):outfitImg(currentOutfitId(),expr||'default');
      else im.src='images/cast/stand/'+who+(expr?'_'+expr:'')+'.webp';
      im.alt=''; line.append(el('b','',names[who]),el('span','',text));
      const portrait=el('div','fn-bust fn-'+who);
      portrait.appendChild(im);b.append(portrait,line);put(b);
    };
    const memory=snapshot(p);
    const food=memory.mealConversation?.experience?.name || (typeof MEALS!=='undefined' && MEALS.find(m=>p.meals?.eaten?.[m.id])?.name);
    const meal=food||'サケのスープ';
    const marketReceipt=F.marketReceipt;
    const called=SHINGAN_ROSTER.some(d=>d.id===s.call)?s.call:null;
    const showName=id=>id==='poro' && !memory.scouted.includes('poro')?'小さな竜':n(id);
    app.classList.add('fn-page');
    if(s.report===1&&['vow','declare'].includes(s.reportStep)){
      if(!s.mailRead&&(s.invitations?.length||p.islandMail&&Object.keys(p.islandMail).length))warm('images/story/late/mail_stand.webp');
      warm('images/story/late/celestia_start.webp','images/story/late/celestia_start_closed.webp');
    }
    if(s.report===1 && ['race','photo'].includes(s.reportStep)) warm('images/story/late/iris04.webp','images/story/late/all_night.webp');
    // 取材の途中で一部のファイルが読めなくても、旧章の開始や帳簿の上書きを許さない。
    const reporting=!ui.returning&&(s.report===1||(stage==='island'&&!s.step&&!r.active));
    const expectsReport=s.report===1||root.document?.querySelector?.('script[src*="shingan_report.js"]');
    if(reporting && expectsReport && (!root.ShinganAtlas?.visit || !root.ShinganAtlasUI?.draw || !root.ShinganReport?.render || !root.ShinganJournalUI?.render || !root.ShinganJournal?.rehearse || !F?.reviewIssue || !root.ShinganPairs?.winningTicket || !root.ShinganPress?.show || !root.ShinganPressUI?.render || !root.ShinganIsland?.ledger || !root.ShinganIslandUI?.render || !root.ShinganCinema?.final || !root.ShinganRelay?.play)){
      app.classList.add('sr-page');
      note('第五話の取材手帖を読み込めませんでした。記録はそのままです。通信を確認して、もう一度読み込んでください。');
      button(app,'ページを読み直す',()=>root.location.reload(),'sf-primary');
      button(app,'ホームへ戻る',renderHome,'sf-back');
      return;
    }
    function soupAtDawn(){
      const view=el('figure','fn-port'), scene=el('img');
      scene.src='images/story/late/celestia_soup.webp';
      scene.alt='港の朝食。セレスティアがスープの椀を両手で包み、ミミに微笑む。';
      view.append(scene);app.append(view);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const blink=el('img','fn-port-closed');
        blink.src='images/story/late/celestia_soup_closed.webp';blink.alt='';
        Promise.all([scene.decode(),blink.decode()]).then(()=>view.append(blink)).catch(()=>{});
      }
    }
    if(reporting && root.ShinganReport){
      return root.ShinganReport.render(ui,{soupAtDawn,hero,say,note,n,memory,fieldNotes,detail,watch,photoStrip,islandTime,counterExperiment});
    }
    const nav=el('div','fn-strip');
    const num=stage==='morning'||['dawn','pier'].includes(step)?4:stage!=='counter'?3:
      ['booking','night','silent','bench','knock','soup','lights','promise','paper','tickets'].includes(step)?2:['market','closed','break'].includes(step)?1:0;
    ['窓口','小開催','前夜','決戦','翌朝'].forEach((t,i)=>nav.appendChild(el('span',i===num?'now':i<num?'done':'',t)));
    button(nav,p.flags?.finaleHelp?'？':'？ 新',()=>{
      setStoryFlag('finaleHelp',true);saveGame();
      nav.lastChild.textContent='？';
      showInfoPopup('終章の遊び方','<p>島祭の帳簿とミミの財布は別です。窓口では、売上から払戻と開催費を引き、店の粗利を足します。島祭の複勝は二着以内、ワイドは三着以内の二頭です。</p><p>島の用事やいつものレースに戻っても、ここから再開できます。決戦では神眼の一着が当たっても、どの券でも千コインが増えなければ引き分け。八頭を育てて試走し、どの券に配当が残るか確かめましょう。練習は何度でもやり直せます。</p>');
    },'fn-help');put(nav);
    if(stage==='island'){
      nav.remove();islandTime();
      if(!['island','practice','guests'].includes(step)&&!(step==='audience'&&markets.some(m=>m.day===s.openDay)))button(app,'島の約束に戻る',()=>advance('island'),'fi-return');
      return island();
    }
    if(open)nav.remove();
    if (stage==='roster') {
      if(ui.returning){button(app,'島の約束に戻る',()=>advance('island'),'fi-return');}
      hero('神兎大レース　／　取材便','八つのゲート','story/late/shinto_dawn');
      note('仲よくなった竜　'+memory.scouted.length+' ／ 8頭');
      SHINGAN_ROSTER.forEach(d=>{
        const ok=shinganScouted(d.id),row=el('div','sf-gate'),buddy=d.id==='poro';
        if (ok || !buddy) row.appendChild(art(d.id));
        row.appendChild(el('b','',showName(d.id)));
        if (ok) row.appendChild(el('span','sf-hit','参加'));
        else if (buddy) {
          const ready=typeof poroAppraisalWaiting==='function' && poroAppraisalWaiting()?.left===0;
          button(row,ready?'鑑定所の知らせへ':'レースで出会う',ready?renderCollection:renderRaceSelect);
        } else button(row,d.locName+'へ取材に行く',()=>stalkReportDepart(d.id));
        put(row);
      });
      return;
    }
    if (['declare','race','photo'].includes(step)||stage==='training') {
      for(const d of SHINGAN_ROSTER){
        if(typeof _rcDragonSprite==='function')_rcDragonSprite(d.id);
        if(typeof _rcDragonRigV2==='function')_rcDragonRigV2(d.id);
      }
    }
    if (stage==='training') return training();
    if (step==='dawn'||step==='pier'||stage==='morning') return morning();
    if (stage==='result') return judgement();
    if (step==='oil')return oil();
    if (num===0) return counter();
    if (num===1) return market();
    return eve();

    function social(){
      const g=Object.hasOwn(calls,s.callout)?calls[s.callout]:null,prev=p.makuraPostMemory||{},mine=p.sns?.myPosts||[];
      const box=el('details','fi-post');put(box);
      if(state.ui._islandAsk){box.open=true;delete state.ui._islandAsk;requestAnimationFrame(()=>box.scrollIntoView({block:'center'}));}
      box.append(el('summary','',g?'Pyogram　'+g.who+'から返信':'マクラとPyogramで目撃情報を募る'));
      const original=prev.text?prev:mine.at(-1);
      if(original?.text){
        box.append(el('small','',prev.text?'第４話のあと、マクラと読んだ投稿':'ミミの投稿'),el('p','',String(original.text).slice(0,140)));
        const reply=typeof myPostReplies==='function'&&myPostReplies(mine.find(x=>x.id===original.id)||original)[0];
        if(reply)box.append(el('p','',reply.by+'「'+reply.back+'」'));
        if(prev.reacts)box.append(el('small','','当時の反応 '+prev.reacts.toLocaleString()+'件'));
      }
      if(g){
        box.open=!!s.justAsked;
        box.append(el('b','','ミミ　'+g.ask),el('p','',g.who+'「'+g.reply+'」'),el('small','','この人たちへ号外を届けるなら、誘ってくれた仲間の分も予約に入る。'));
        if(typeof renderSns==='function'&&p.flags?.phoneBought)button(box,'Pyogramで返信を見る',()=>renderSns('feed'),'sf-back');
        return;
      }
      box.append(el('p','','マクラ「あの時の投稿、覚えてる人いるよ。今日は、誰に何を聞こうか？」'),el('small','','島祭の取材投稿は一件。返信した人が仲間を誘ってくれます。あとで投稿しても、しなくても大丈夫。'));
      for(const [id,q] of Object.entries(calls)){
        const b=button(box,'',()=>advance(step,{ask:id},false),'fi-query');
        b.append(el('b','',q.title),el('small','',q.ask));b.setAttribute('aria-pressed',String(id===s.ask));
      }
      if(s.ask){
        box.open=true;
        button(box,'この質問をゲーム内SNSに投稿',()=>advance(step,{callout:s.ask,ask:null,justAsked:true},false),'sf-primary');
      }
    }
    function islandTime(compact=false,travel=action=>action){
      const out=el('details','fi-out');
      if(!compact)put(out);
      out.appendChild(el('summary','',compact?'おでかけ':'途中で出かける　／　レース・島めぐり'));
      out.append(el('p','','何走しても締切は進みません。続きはホームの「５話」から。'));
      const paths=el('div','fi-actions');out.appendChild(paths);
      button(paths,'いつものレースへ',travel(()=>renderRaceSelect()),'sf-back');
      button(paths,'島めぐりへ',travel(()=>renderKonronMap()),'sf-back');
      if(typeof renderSns==='function'&&p.flags?.phoneBought)button(out,'Pyogramを開く',travel(()=>renderSns('feed')),'sf-back');
      if(typeof kmTourPartyAvailable==='function'&&kmTourPartyAvailable().includes('celestia')){
        button(out,'セレスティアと島をめぐる',travel(()=>{
          kmTourSetChoice('celestia');renderKonronMap();
        }),'sf-back');
        out.append(el('small','','地図で同行者を替えられます。'+(memory.walk.name?'前に一緒に歩いた場所　'+memory.walk.name:'行き先はどこでも。')));
      }
      if(compact)button(out,'ホームへ戻る',travel(renderHome),'sf-back');
      return out;
    }
    // Readers choose from a story they actually received. Nothing is staked or printed while editing.
    function issueEditor(revise){
      const m=F.otherRace(memory,null),groups=F.readership(memory,markets);
      const pages=s.issue?.pages || [{at:'stall',pick:s.tip||null,mode:'talk'},{at:'flag',pick:null,mode:'live'}];
      const j=s.page===1?1:0,now=pages[j],other=pages[1-j],complete=pages.every(x=>x.pick);
      const update=(patch={},page=j,top=false)=>{
        const next=pages.map((x,i)=>i===j?{...x,...patch}:x);
        return advance(step,{page,issue:{version:1,pages:next},tip:next[0].pick,delivery:next[0].at==='pier'?'pier':'local'},top);
      };
      hero('島祭の号外　／　別組・複勝','どこで、誰の話をしよう？','story/late/rosso_lap');
      note('取材に行けるのは二か所。違う竜を一頭ずつ推そう。二着以内に入れば的中。どちらかの読者が元手を増やし、島に開催費が残ればいい。');
      social();
      const tabs=el('div','fi-tabs');put(tabs);
      pages.forEach((x,i)=>{
        const b=button(tabs,'',()=>update({},i),'fi-tab');
        b.append(el('small','',(i?'折り込み':'一面')+'　'+groups.find(g=>g.id===x.at).name),el('b','',x.pick?n(x.pick):'竜を選ぶ'));
        b.setAttribute('aria-pressed',String(i===j));
      });
      const crew=el('div','fi-crew');put(crew);
      for(const g of groups){
        const b=button(crew,'',()=>update({at:g.id}),'fi-seat');
        b.disabled=other.at===g.id;
        b.setAttribute('aria-pressed',String(now.at===g.id));
        b.append(el('b','',g.name),el('small','',b.disabled?'もう一方で取材':g.count+'票まで'));
      }
      const people=groups.find(g=>g.id===now.at);
      const voice={stall:'朝の仕込みがあるんだ。あの霧の中、どこを見てればいい？',pier:'船から見えたんだ。下りの先、すぐ曲がるんだな。',flag:'最後の坂なら俺が撮ったよ。今度の組は、霧が晴れたらもう曲がり角だろ？'};
      const letter=el('div','fi-letter');put(letter);
      letter.append(el('b','',people.name+'「'+voice[now.at]+'」'),el('small','',people.reasons.length?'連絡が取れたきっかけ　'+people.reasons.join(' ・ '):'マクラが初めての読者を集めてくれた。'));
      const modes=el('div','fi-actions');put(modes);
      for(const [mode,title,line] of [['talk','映像を一緒に見る','少人数。自分で選ぶ人が多い'],['live','一斉に中継する','多く届く。同じ竜に集中する']]){
        const b=button(modes,'',()=>update({mode}),'fi-mode');
        b.setAttribute('aria-pressed',String(now.mode===mode));
        b.append(el('b','',title),el('small','',line));
      }
      note(m.course+'　／　'+m.condition,'fn-stamp');
      const grid=el('div','sf-dragons');put(grid);
      for(const d of m.choices){
        const b=button(grid,'',()=>update({pick:d.id}),'sf-dragon');
        b.disabled=other.pick===d.id;
        b.setAttribute('aria-pressed',String(now.pick===d.id));
        b.append(art(d.id),el('strong','',n(d.id)),el('small','',b.disabled?'掲載済み':'適性 '+d.fit+'/8'));
      }
      if(now.pick)note(n(now.pick)+'　'+fieldNotes[now.pick]);
      if(!complete){if(now.pick)button(app,j?'一面を書く':'折り込みを書く',()=>update({},1-j,true),'sf-primary');return;}
      const plan=F.issuePlan(memory,markets,s.issue);
      issueBudget(plan);
      if(revise){
        go('この二つの記事を持って竜舎へ','ready',{editing:false});return;
      }
      go('読者の声を聞く','guests');go('号外の案を保存して島へ','island');
    }
    function issueBudget(plan){
      const sheet=el('section','fi-budget');put(sheet);
      sheet.append(el('b','','ミズとスミカの見積もり　／　神兎が全額返還なら'));
      for(const g of plan.readers){
        const b=el('div','fi-row');
        b.append(art(g.pick),el('div','',g.name+'　'+n(g.pick)),el('b','',g.directed+'票'));
        const range=g.min.toFixed(2)+(g.max>g.min?'〜'+g.max.toFixed(2):'')+'倍';
        b.append(el('small','','的中時 '+range+'　ほかの的中竜によって変わる'));
        sheet.append(b);
      }
      if(plan.shared)sheet.append(el('p','fi-minus','マクラ「両方を中継すると、ほかの席からも'+plan.shared+'票、ミミの二頭に集まるよ。二頭とも当たったら、いくら戻る？」'));
      sheet.append(el('small','','ほかの買い目を含め、自分で予想する分 '+plan.free+'票。別組は合計 '+plan.total+'票。'));
      rows(sheet,[['別組の売上',amount(plan.total)],['店の粗利',amount(plan.commerce.net)],['開催費',amount(plan.cost)],['決戦日の収支',signed(plan.floor)+(plan.floor!==plan.ceiling?' 〜 '+signed(plan.ceiling):'')]]);
      if(plan.ceiling<0)sheet.append(el('p','fi-minus','当たっても開催費が足りない。中継にするか、別の席へ届けてみよう。'));
      else if(plan.floor<0)sheet.append(el('p','fi-minus','人気の二頭で決まると赤字。片方の映像を読者と見直すと、自分で選ぶ人が増えます。'));
      else sheet.append(el('p','fi-plus','開催費の見込みあり。読者の取り分も見比べよう。'));
      const d=el('details','fi-why');sheet.appendChild(d);
      d.append(el('summary','','島で重ねたこと・窓口の内訳'));
      for(const g of F.readership(memory,markets))d.append(el('p','',g.name+'　'+g.count+'／'+g.cap+'票　'+(g.reasons.join('、')||'初めての読者')));
      d.append(el('p','','島の客 '+plan.segments[1].count+'人、船の客 '+plan.segments[2].count+'人、常連 '+plan.segments[0].count+'人。船・見学枠・給水・客席で来られる人数が変わる。店は売場と品数の少ない方まで。'));
      d.append(el('p','','神兎 '+amount(plan.main)+'は全額返還を想定。別組の払戻を差し引き、店の粗利を加えて開催費を払う。これまでの未払は別に引き継ぐ。'));
    }
    function issueTickets(){
      const plan=F.issuePlan(memory,markets,s.issue);
      hero('発走前　／　号外の下書き','二人の赤鉛筆','bg/nightmarket');
      for(const g of plan.readers){
        const line={stall:'あたしは',pier:'俺は',flag:'俺も'}[g.id]+n(g.pick)+'を見てみたい。'+fieldNotes[g.pick]+'……ここ、赤で囲んどくよ。';
        say({stall:'mob_vendor',pier:'mob_harbor_guide',flag:'mob_fan'}[g.id],line);
      }
      note('渡すのは、神兎の発走前。竜舎からも紙面を練り直せます。');
      go('この二人に届ける','island');
      button(app,'もう一度、取材へ',()=>advance('prepNews'),'sf-back');
    }
    function island(){
      const plan=s.issue?.pages?.every(x=>x.pick)?F.issuePlan(memory,markets,s.issue):null;
      const scouted=memory.scouted.length,full=SHINGAN_ROSTER.every(d=>memory.scouted.includes(d.id));
      const away=()=>advance('island',{justAsked:false});
      const exercise=()=>advance('practice');
      const canAct=!r.active?.receipt;
      if(step==='island'&&s.plan)note('前回の試走からいつでも続きを試せます。','fi-saved');
      if(step==='prepNews'){issueEditor(false);return;}
      if(step==='guests'){issueTickets();return;}
      if(step==='practice'){
        if(!full){
          return render('roster',{...ui,returning:true});
        }
        Object.assign(v,{training:s.plan||initial(p),notes:memory.notes,attempts:r.active?.attempts||[]});
        button(app,s.plan?'この案を保存して島の約束へ':'島の約束に戻る',away,'sf-back');
        return training();
      }
      if(step==='audience'){
        const day=s.openDay===1?1:0,recorded=markets.find(x=>x.day===day);
        const desk=s.desk||'place',reach=day?'pier':'local';
        const place=recorded?.place||s.place||null,scene=F.market(memory,8,day,desk,null,reach);
        hero(day?'連絡船の甲板':'朝市の屋台',day?'船を一本、遅らせる理由':'三人で予想したい',day?'bg/beach':'bg/nightmarket');
        if(recorded){
          const q=marketReceipt(recorded,day);
          note('一着の予言　'+showName(q.oracleId)+'　／　単勝 '+q.pools.win.odds[q.oracleId].toFixed(2)+'倍','fn-stamp');
          for(const x of q.predictions)note((x.type==='place'?'複勝 ':'ワイド ')+x.ids.map(showName).join('・')+'　'+(x.hit?x.odds.toFixed(2)+'倍':'払戻なし'));
          const win=q.predictions.some(x=>x.hit);
          say(day?'mob_harbor_guide':'mob_vendor',win?'おい、ミミちゃんの新聞で当てたやつがいる。次の号も、こっちに届けてもらえる？':'外れたね。……でも、さっきの下り、もう一回見たいな。どこで離されたんだろ。');
          rows(app,[['観客',q.segments.reduce((a,g)=>a+g.count,0)+'人'],['売店の粗利',amount(q.commerce.net)],['この日の収支',signed(q.operatingProfit)]]);
          go('島の約束に戻る','island');return;
        }
        say(day?'mob_harbor_guide':'mob_vendor',day?'一着の名前なら聞いた。隣で走るのは誰だと思う？　二人で応援するなら、二頭選べるワイドもいいな。':'昨日まで三人で出走表を広げてたんだ。今じゃ一着を聞いたら、おしまいだよ。ミミちゃん、別の楽しみ方、ない？');
        note(scene.course+'　／　'+scene.people+'人が来場。神眼の一着は'+showName(scene.oracle)+'。そのほかに応援したい一頭を薦めよう。','fn-stamp');
        const grid=el('div','sf-dragons');put(grid);
        for(const d of scene.dragons){
          const b=button(grid,'',()=>advance('audience',{place:d.id},false),'sf-dragon');
          b.disabled=d.id===scene.oracle;b.setAttribute('aria-pressed',String(place===d.id));
          if(showName(d.id)!=='小さな竜')b.append(art(d.id));
          b.append(el('strong','',showName(d.id)),el('small','',b.disabled?'神眼':'適性 '+d.fit+'/8'));
        }
        const pair=el('div','fi-actions');put(pair);
        for(const [key,title] of [['place','複勝を載せる'],['mixed','ワイドも載せる']]){
          const b=button(pair,title,()=>advance('audience',{desk:key},false),'fi-mode');
          b.setAttribute('aria-pressed',String(desk===key));b.append(el('small','','開催費 '+amount(F.market(memory,8,day,key,null,reach).cost)));
        }
        if(place){

          note('複勝は二着以内。'+(desk==='mixed'?'ワイドは'+showName(scene.oracle)+'と'+showName(place)+'が両方三着以内。':'')+' 発行は一度だけ。島の帳簿に残ります。');
          button(app,showName(place)+'を推して開催する',()=>advance('audience',{markets:[...markets,{day,desk,place,reach,snapshot:memory}],place:null,desk:null}),'sf-primary');
        }
        button(app,'今日は開催しない',away,'sf-back');return;
      }
      if(step==='promiseIsland'){
        hero('練習場の石段','わたしと、勝負してください');
        say('mimi','セレスティアさん。神兎大レースの一着を、みんなに教えてください。わたしは、もう一つの組の予想も届けます。');
        say('celestia','わたしは神兎に千コイン。単勝でも、複勝でも、ワイドでも。いちばん増える買い方を選ぶよ。');
        say('mimi','その千コインが増えなかったら、わたし、負けてませんよね？');
        say('celestia','うん。引き分けだね。……それで、あの坂に人は戻る？');
        say('mimi','あの人たちが、どこで誰と予想したいか、聞いてきました。今度は、わたしの番ですっ！');
        if(plan)issueBudget(plan);
        button(app,'支度に戻る',away,'sf-back');
        if(!plan||!full||!s.plan)return;
        const launch=()=>change(book=>{
          const story={...s,island:1,markets,step:'ready',bet:'tan'};
          const base={...book,story};
          const joined=book.active?{...base,active:{...book.active,markets}}:F.challenge(base,memory,ui.seed(),s.plan);
          const final=F.lockIssue(joined,memory,s.issue,s.plan,'tan');
          return {...final,story:{...story,step:'declare'}};
        });
        button(app,'号外を発行し、大レースに挑む',launch,'sf-primary');return;
      }
      hero('第５話　／　崑崙島','あの坂で、また会おう。','story/late/dusk_hill');
      const today=F.dusk(),balance=markets.reduce((sum,m)=>sum+marketReceipt(m,m.day).operatingProfit,today.operatingProfit);
      if(!s.sawIsland){
        say('sumika','昨日は四十六人。今日は十一人です。売上は'+amount(today.win.sales)+'、払戻が'+amount(today.win.payout)+'。開催費を払うには、'+amount(-today.operatingProfit)+'足りません。');
        say('celestia','あの人、今日は船に間に合ったんだね。……いつも、あんなに楽しそうに乗り遅れてたのに。','sad');
        say('mimi','セレスティアさんの一着がわかってても、わたしの予想を聞きたい人、いるでしょうか。……わたし、会いに行ってきます。');
      }
      if(root.ShinganEconomyLab){
        const test=detail('スミカと試す　昨日と同じだけ売れたら？');
        counterExperiment(test);
      }
      const lead=el('section','fi-lead');put(lead);
      lead.append(el('b','','神眼が当たる日も、次のレースを開きたい。'),el('span','','神兎で負けず、別組で読者の千コインを増やし、島の開催費をまかなう。どこから始めても、途中で出かけても大丈夫。'));
      const link=(host,src,title,caption,fn)=>{
        const b=button(host,'',fn,'fi-place'),pic=el('img');pic.src='images/'+src+'.webp';pic.alt='';
        b.append(pic,el('b','',title),el('small','',caption));return b;
      };
      const main=el('div','fi-places');put(main);
      link(main,'story/late/rosso_lap','二人に、違う予想を',plan?plan.readers.map(x=>x.name+'に'+n(x.pick)).join(' ／ '):'読者の声から、号外を作る',()=>advance('prepNews',{justAsked:false}));
      link(main,'konron/spots/ryusha','八頭の竜舎',!full?'会った竜 '+scouted+'／8':s.plan?'手帖の続き　試走 '+s.practices+'回':'ポロがゲートの前から動かない',exercise);
      social();
      const reality=el('section','fi-account');put(reality);
      reality.append(el('b','','スミカの帳簿　'+signed(balance)),el('small','','夕方と小開催の累計。小開催は任意、各一回。的中した記事で決戦の予約が増えます。'));
      const menus=el('div','fi-actions');reality.appendChild(menus);
      for(const [i,name] of ['朝市で予想会','連絡船で予想会'].entries()){
        const item=markets.find(x=>x.day===i);
        const b=button(menus,name,()=>advance('audience',{openDay:i,place:null,desk:null}),'fi-mode');
        b.append(el('small','',item?'結果 '+signed(marketReceipt(item,i).operatingProfit):'相談を聞く'));
      }
      if(plan)issueBudget(plan);
      if(s.plan){
        const log=_sgPredict(shinganRun(s.plan));
        note('ミミの一着予想　'+log.tan.map(x=>n(x.id)).join('・'),'fn-stamp');
      }
      if(full&&plan&&s.plan&&canAct)go('セレスティアに勝負を申し込む','promiseIsland');
      else note('決戦に持っていくもの　'+[!plan&&'二人に届ける号外',!full&&'八頭の出走登録',!s.plan&&'試走の記録'].filter(Boolean).join('・'));
      button(app,'いつものホームへ',renderHome,'sf-back');
    }
    function counterExperiment(host){
      const trial=F.counter(false),total=trial.win.sales,base=trial.stakes.raiou;
      const sheet=el('section','fn-countertest');
      const slider=el('input'),summary=el('output'),bars=el('div'),paid=el('i');
      const sub=el('p'),caption=el('b','','スミカの試算　／　売上は昨日と同じ');
      slider.type='range';slider.min=base;slider.max=total;slider.value=base;slider.step=1;
      slider.setAttribute('aria-label','一着の竜に集まる票数を仮に変える');
      bars.appendChild(paid);bars.setAttribute('aria-hidden','true');
      const act=el('div','fn-pair');
      const update=()=>{
        const votes=Number(slider.value);
        const pool=ShinganEconomyLab.settlePool({first:votes,rest:total-votes},['first']);
        const net=pool.houseNet-trial.cost;
        paid.style.width=(100*pool.payout/total)+'%';
        summary.replaceChildren(el('span','','一着の竜に '+votes+'／'+total+'票'),el('strong','',signed(net)));
        slider.setAttribute('aria-valuetext',votes+'票。単勝窓口の収支 '+signed(net));
        sheet.dataset.short=net<0?'yes':'no';
        sub.textContent=votes===total?'全額をお返しすると、開催費の'+amount(trial.cost)+'がまるごと足りません。':net<0?
          '払戻は'+amount(pool.payout)+'。残りの'+amount(pool.houseNet)+'では、開催費に届きません。':
          '払戻は'+amount(pool.payout)+'。残ったお金から開催費を払えます。';
      };
      slider.oninput=update;
      for(const [label,value] of [['昨日の票に戻す',base],['全票が一着なら',total]]){
        button(act,label,()=>{slider.value=value;update();},'sf-back');
      }
      sheet.append(caption,el('small','','売上 '+amount(total)+'　開催費 '+amount(trial.cost)),summary,bars,
        el('small','','青は払戻、金は島の取り分。票が一頭に集まると？'),slider,act,sub);
      update();host.appendChild(sheet);
    }
    function counter() {
      if(step==='before'||step==='till'){
        const pick=p.flags?.shrineForecast;
        const q=F.dusk(),yesterday=F.counter(false);
        if(step==='before'){
          hero('第５話　／　石段の下','手すりに残された旗','story/late/empty');
          for(const line of atStairs(pick)){
            if(line.action)break;
            if(line.s==='narrator')note(line.t);
            else say(line.s,line.t);
          }
          go('旗を手渡す','till');return;
        }
        hero('最終レースのあと　／　単勝窓口','明日もレースを開ける？','bg/office');
        say('mimi','昨日の記録、持ってきました！　……あれっ、今日、賭けた人はこれで全員ですか？');
        say('sumika','はい。祠には行列ができましたが、こちらの窓口には、たった十一人でした。');
        const slip=el('div','fn-paper fn-till');
        slip.append(el('b','','スミカの控え　／　単勝窓口'));
        const people=yesterday.segments.reduce((num,g)=>num+g.count,0);
        for(const [label,value] of [['昨日',people+'人　'+amount(yesterday.win.sales)],['今夜',q.people+'人　'+amount(q.win.sales)]]){
          const row=el('div','fn-line');row.append(el('b','',label),el('span','',value));slip.append(row);
        }
        put(slip);
        say('sumika','売上から当たった方に払い戻して、残ったお金で係の人のお給金や、コースの整備代を払います。');
        go('スミカと払戻箱を開ける','empty');return;
      }
      if(step==='empty'){
        const q=F.dusk();
        hero('単勝窓口　／　一着　ライオウ','十一人のうち八人がライオウに','bg/office');
        say('mimi','あの人、千コインにつき千百コイン戻ってきたって。……島にはいくら残りました？');
        const ticket=el('div','fn-paper fn-till');
        ticket.appendChild(el('b','','最終レースの収支'));
        for(const [label,value] of [['売上',amount(q.win.sales)],['払戻','−'+amount(q.win.payout)],['残ったお金',amount(q.win.houseNet)],['開催費','−'+amount(q.cost)],['差引',signed(q.operatingProfit)]]){
          const row=el('div','fn-line');row.append(el('b','',label),el('span','',value));ticket.append(row);
        }
        put(ticket);
        if(root.ShinganEconomyLab){
          say('mimi','じゃあ、明日、昨日と同じだけ売れたら……？');
          counterExperiment(app);
        }
        say('sumika','今夜の不足分、'+amount(-q.operatingProfit)+'は島の蓄えから出します。明日は開けますが、毎日こうでは……。','serious');
        note('スミカは島の地図を広げた。雨戸の修繕。その下に、街灯の油代。');
        say('sumika','修繕を待っている家があります。雨戸は予定どおり直して、灯油の注文を二缶から一缶に減らします。');
        say('mimi','それじゃあ、屋台の石段と桟橋の道、片方は真っ暗なままですか？');
        say('mimi','明日の朝市と、その次の連絡船の日、わたしに予想を売らせてくださいっ！　あの人が、船を一本逃しても読みたくなるような新聞を作ります。');
        say('sumika','では二日間、窓口もお任せします。今夜使った'+amount(-q.operatingProfit)+'を、島の蓄えに戻せると助かります。');
        go('残った一缶を受け取る','oil');return;
      }
      // 旧版で途中まで売った札は、その段階から引き続き精算できる。
      const here=['oracle','refund'].includes(step), paid=step==='yesterday';
      const sold=step==='sale'||step==='refund',q=here?F.dusk():F.counter(false);
      const count=here?q.people:q.segments.reduce((a,g)=>a+g.count,0);
      hero(here?'石段の下　／　今夜':'石段の下　／　昨日',here?'「一着だけ、聞いてきたよ」':'いつもの夕方、いつもの窓口',here?'story/late/island_pressure':'bg/nightmarket');
      if(!here && step==='sale') say('mob_fan','俺はフガクにする。あいつ、坂に入ると、首をぐっと下げるだろ？　あそこが好きなんだ。');
      if(here && !paid) say('mob_fan','今日はライオウ。坂まで見なくてもいいや。あの姉さんに聞いたからさ。');
      const seats=el('section','fn-seats'),queue=el('div');
      seats.append(el('strong','',count+'人'),el('span','',here?'昨日より35人少ない':'階段まで続いていた列'),queue);
      for(let i=0;i<46;i++) queue.appendChild(el('i',i<count?'occupied':''));
      queue.setAttribute('aria-hidden','true');put(seats);
      if(!sold&&!paid) {
        if(here) say('sumika','お隣のお客様ですか。「もう予想会を開くこともないから」と、席をお返しに……。','serious');
        go('単勝の札を渡す',here?'refund':'sale');return;
      }
      const grid=el('div','fn-votes');
      for (const d of q.dragons) {
        const val=q.stakes[d.id],cell=el('div',d.id==='raiou'?'marked':''),bar=el('i');
        bar.style.height=val/q.win.sales*76+'px';
        cell.append(el('b','',val),bar,el('span','',showName(d.id))); grid.appendChild(cell);
      }
      put(grid);
      rows(app,[['単勝の売上',amount(q.win.sales)]]);
      if (!paid) {
        note('一着　ライオウ','fn-stamp');
        go('払戻箱を開ける',here?'empty':'yesterday');return;
      }
      rows(app,[['払戻',amount(q.win.payout)],['開催費',amount(q.cost)]]);
      note('昨日の収支　'+signed(q.operatingProfit),'fn-stamp');
      say('sumika','油屋さん、明日もいつもの通り。屋台と、桟橋に一缶ずつお願いしますね。');
      go('同じ窓口に立つ','oracle');
    }

    function oil() {
      hero('スミカの地図　／　灯油は一缶','夜明け前に照らす道は？','story/late/island_pressure');
      note('地図には、初めてスミカに相談した日に残した「雨戸の修繕」の文字。ミミはその家を指でたどった。');
      say('sumika','ミミ様。朝の仕込みも、船が着くのも、日が昇る前なんです。');
      note('一缶で照らせるのは、どちらか一方。明かりがあれば、二人が仕事の前に窓口に寄れる。');
      const choice=el('div','fn-ways');put(choice);
      for(const [key,title,src,line] of [
        ['stall','屋台への石段','bg/nightmarket','仕込みの前に寄る二人。荷物を両手に、石段を下りる。'],
        ['pier','桟橋の道','bg/beach','一番船で来る二人。暗い桟橋では、迎えを待つ。']
      ]){
        const b=button(choice,'',()=>advance('oil',{lamp:key},false),'fn-way');
        const img=el('img');img.src='images/'+src+'.webp';img.alt='';
        b.append(img,el('b','',title),el('small','',line));
        b.setAttribute('aria-pressed',String(key===s.lamp));
      }
      if(!s.lamp)return;
      const pier=s.lamp==='pier';
      say('mimi',pier?'……サケさん。あの二人、朝の仕込みに遅れちゃいませんか？':'……マクラさん。船が着いたら、迎えに行ってもらえますか？');
      if(pier)say('sake','下ごしらえは私がやっとく。明るくなってから来いって、伝えてやれ。');
      else say('makura','行くよ。窓口には間に合わないかもだけど、港で二人きりにはさせないよ。');
      go('油を届けて、明日の朝市を手伝う','market');
    }

    function market() {
      const balance=markets.reduce((sum,item,i)=>sum+marketReceipt(item,i).operatingProfit,
        s.lamp?F.dusk().operatingProfit:0);
      const status=balance<-.0005?'あと'+amount(-balance)+'で赤字解消':'島の蓄え　'+signed(Math.max(0,balance));
      const paidTo=article=>article?.hit?article.odds:0;
      const compareReturns=q=>{
        const target=q.pools.win.odds[q.oracleId];
        const best=q.predictions.reduce((a,b)=>paidTo(a)>=paidTo(b)?a:b);
        return {target,rate:paidTo(best),readers:best.directedStake,edge:paidTo(best)>target,
          label:best.type==='wide'?'ワイド':'複勝'};
      };
      if (step==='break') {
        hero('連絡船を待つ間に','次の便まで、ひと休み','bg/beach');
        note('一戦走るか、初めての一皿や竜の取材、島の発見をひとつ。ここで船を迎える支度もできます。');
        button(app,'レースを選ぶ',renderRaceSelect,'sf-back');
        button(app,'島を歩く',renderKonronMap,'sf-back');
        button(app,'竜に会いに行く',renderScout,'sf-back');
        go('マクラと桟橋に旗を立てる','market',{hoisted:true});
        return;
      }
      if(step==='closed') {
        const i=day-1,item=markets[i],q=marketReceipt(item,i),other=marketReceipt(item,i,item.desk==='place'?'mixed':'place');
        const [placeResult,wide]=q.predictions;
        const hit=placeResult.hit,onlyWide=!hit&&wide?.hit;
        const pair=wide?.ids.map(showName).join('と');
        hero(q.meeting.title+'　／　レース結果',showName(q.order[0])+'の後ろに、'+showName(q.order[1]),'racebg/stadium');
        const picks=el('section','fn-paper fn-reader');
        picks.appendChild(el('b','','ミミの新聞　／　読者の払戻'));
        const podium=el('div','fn-topthree');
        q.order.slice(0,3).forEach((id,j)=>{
          const cell=el('div',id===item.place?'fn-circle':'');
          cell.append(el('small','',j+1+'着'),art(id),el('strong','',showName(id)));
          podium.appendChild(cell);
        });
        picks.appendChild(podium);
        const finish=q.order.indexOf(item.place)+1;
        if(finish>3)picks.appendChild(el('p','','ミミの推した'+showName(item.place)+'は'+finish+'着。'));
        for(const item of q.predictions){
          const line=el('div','fn-line');
          line.append(el('b','',item.type==='wide'?'ワイド':'複勝'),el('span','',item.ids.map(showName).join('・')),
            el('strong','',item.hit?'的中 '+item.odds.toFixed(2)+'倍':'外れ'));
          picks.appendChild(line);
        }
        put(picks);
        const {target,rate,readers,edge,label}=compareReturns(q);
        const report=el('section','fn-duel-bill');put(report);
        report.append(el('small','','一票ずつ千コインで比較　／　表示倍率で換算'),
          el('div','','神眼の単勝　'+showName(q.oracleId)+'　'+amount(target)),
          el('div','','ミミの複勝　'+showName(item.place)+'　'+amount(paidTo(placeResult))));
        if(wide)report.appendChild(el('div','fn-wide-return','ミミのワイド　'+amount(paidTo(wide))));
        const response=edge?label+'が単勝を '+amount(rate-target)+' 上回った！':rate===target?label+'は単勝と同じ払戻。':
          rate?label+'は的中。単勝まであと'+amount(target-rate)+'。':'あの子は届かなかった。次の出走表、もう一度見よう。';
        report.appendChild(el('b','',response));
        if(edge)say('celestia',readers>1?'ね、その新聞、もう一部ない？　今、わたしの隣の人、わたしより多くもらってたよ。':'あっ、そっちのほうが多い。ミミちゃん、どこを見てたの？','smile');
        else if(rate)say('celestia','あのガンドのときと同じだね。いい読みでも、みんなで買うと儲けが薄くなるよ。');
        say(i?'mob_harbor_guide':'mob_vendor',onlyWide?
          (i?'おい、見ろよ！　'+pair+'、二頭とも入ってる！　おまえと一緒に買っといてよかったよ。':'三着かあ……あっ、ちょっと待って。ワイドのほう、当たってるよ！　'+pair+'だろ？'):
          hit?(i?'二着、あんたが書いた子だ！　おい、船の上で俺が言ったとおりだろ！':'来たよ、本当に来た！　やだ、店を開ける時間、とっくに過ぎてる！'):
          wide?(i?'一着の子は聞いてきたんだ。もう一頭がなあ……。次もこの二頭で行くかい？':'こっちも外れかあ。次にあの子が走る日、店を早く閉めて見に来ようかな。'):
          '惜しいなあ。あんたの'+showName(item.place)+'、今度はどこで走る？');
        if(i===1){
          const last=showName(q.order.at(-1));
          note('上位三頭が決まったあとも、マクラはカメラを回していた。まだ一頭、直線を走っている。');
          say('mimi',last==='小さな竜'?'ちっちゃい子、もう少しっ！　ここですよ、こっち！':last+'っ！　ここですよ、ゴールはここですっ！','happy');
        }
        note((i?'二日を終えて':'あと一日')+'　／　'+status,'fn-stamp');
        rows(app,['win','place','wide'].filter(k=>q.pools[k].sales).map(k=>[({win:'単勝',place:'複勝',wide:'ワイド'})[k]+'の取り分',amount(q.pools[k].houseNet)])
          .concat([['店の粗利',amount(q.commerce.net)],['開催費',amount(q.cost)],['差引',signed(q.operatingProfit)]]));
        say('mob_fan','よしっ、今日も当たり。'+showName(q.oracleId)+'の単勝、'+q.pools.win.odds[q.oracleId].toFixed(2)+'倍だ。一着はあの人に聞けばいいんだよ。');
        note('記事を読んで買われた票　／　'+q.predictions.map(x=>(x.type==='wide'?'ワイド':'複勝')+' '+x.directedStake+'票').join('、'));
        if (item.lamp) {
          const count=q.segments.reduce((n,g)=>n+g.count,0);
          const old=i ? marketReceipt(markets[0],0).segments.reduce((n,g)=>n+g.count,0) : F.dusk().people;
          const [regular,local,ship]=q.segments;
          const traffic=el('section','fn-arrivals');put(traffic);
          traffic.appendChild(el('b','','窓口に来た人　'+old+'人 → '+count+'人'));
          for(const [group,label,lit] of [[regular,'常連',false],[local,'島の客',item.lamp==='stall'],[ship,'船の客',item.lamp==='pier']]){
            const line=el('div',lit?'lit':'');
            line.append(el('span','',label),el('i'),el('span','',group.count+'人'));
            line.children[1].style.setProperty('--share',100*group.count/Math.max(...q.segments.map(g=>g.count),1)+'%');
            traffic.appendChild(line);
          }
          traffic.appendChild(el('small','',item.lamp==='pier'?'金色は桟橋を通ってきた船の客。':'金色は石段のある島側から来た客。'));
        }
        const d=detail('もう一方の窓口なら？');
        // Legacy edition.
        rows(d,[[item.desk==='mixed'?'一窓なら':'二窓なら',signed(other.operatingProfit)]]);
        if(!wide&&other.predictions[1]?.hit){
          d.appendChild(el('p','','二窓なら、'+other.predictions[1].ids.map(showName).join('と')+'のワイドが的中。案内係の費用も増えます。'));
        }
        for (const f of q.facilityEffects) d.appendChild(el('p','',f.detail));
        if (!i) {
          say('mizu','神眼の一着も、あなたの一面も、広まるほど票が集まる。……そのぶん、当たった時の取り分は薄くなるわ。');
          go('連絡船の予定を見る','break',{since:activity(p)});
        } else {
          const any=markets.some((entry,day)=>compareReturns(marketReceipt(entry,day)).edge);
          say('sumika',balance>=0?'ミミ様、あの晩に借りた分、全部戻せました！':'不足の'+amount(-balance)+'は帳簿に残します。次の前売りを始めましょう。',balance>=0?'smile':'serious');
          say('celestia',any?'ミミちゃんの新聞で、わたしより儲けた人がいたね。……あの旗の人、明日はどっちを買うかな。':'わたしなら、次も単勝を買うよ。あの人、明日もわたしのところに来ると思う。');
          go('明日の前売りを受け付ける','booking');
        }
        return;
      }
      const reach=s.reach||'local', sourceId=memory.sources.some(x=>x.id===s.sourceId)?s.sourceId:null;
      const desk=s.desk || 'place', place=s.place || null, m=F.market(memory,8,day,desk,null,reach,sourceId,s.lamp);
      hero('小開催　'+(day+1)+' / 2　・　'+m.people+'人',day?'船の客が降りてくる':'仕事前の朝市',day?'bg/beach':'bg/nightmarket');
      const mission=el('div','fn-mission');put(mission);
      mission.append(el('b','','島の窓口　／　'+status),el('span','','新聞の読者に、神眼の単勝より多く払い戻せる一頭を探そう。'));
      say(day?'mob_harbor_guide':'mob_vendor',day?(s.hoisted?'旗、船から見えたよ。':'')+'せっかく二人で来たんだ。お互いの好きな竜を一緒に買える？':'もうすぐ店を開けるんだ。あんたの見立てを一頭だけ聞かせてよ。');
      const desks=el('div','fn-pair');
      for(const [id,text] of [['place','一窓　単勝・複勝'],['mixed','二窓　＋ワイド']]) {
        const b=button(desks,text,()=>advance('market',{desk:id},false),'sf-desk');
        b.appendChild(el('small','','開催費 '+amount(F.market(memory,8,day,id).cost)));b.setAttribute('aria-pressed',String(id===desk));
      }
      put(desks);
      // 客の購入予算と費用だけで上限を示す。着順や的中票には依存しない。
      const {sales,shopNet}=m.budget;
      const best=Math.round((sales/5+shopNet-m.cost)*1000)/1000;
      const quote=el('section','fn-budget');put(quote);
      quote.setAttribute('role','status');
      quote.append(el('b','',best<0?'少なくとも '+amount(-best)+'の赤字':'島の収支　最大で '+signed(best)),el('span','',desk==='mixed'?'二人で買えるワイドも扱う':'単勝と複勝を扱う'));
      const sum=el('details');quote.appendChild(sum);
      sum.append(el('summary','','島の収支をどう見積もった？'),el('p','','見込み売上 '+amount(sales)+'。島に残るのは多くてその二割の'+amount(sales/5)+'。店の粗利 '+amount(shopNet)+'を足して、開催費 '+amount(m.cost)+'を引く。票が偏れば、もっと少なくなる。ミミのお財布は使わない。'));
      if(s.lamp){
        if(day===0)note(s.lamp==='stall'?'油を届けた石段から、籠を提げた二人が下りてきた。屋台に籠を預けて、窓口に並ぶ。':'窓の外で、サケが三人分の仕込みをしている。まだ石段は暗い。');
        else note(s.lamp==='pier'?'桟橋の明かりを頼りに、一番船の二人が手をつないで駆けてきた。':'窓口が開いた。マクラはまだ桟橋だ。暗がりで迎えを待つ二人のところにいる。');
      }
      note(m.course+'　／　セレスティアの一着　'+n(m.oracle),'fn-stamp');
      note(desk==='mixed'?'一着に挙がった'+n(m.oracle)+'と一緒に、三着までに来る子は？　その子の複勝と、二頭のワイドを新聞に載せる。':'一着に挙がった'+n(m.oracle)+'を追って、二着に届く一頭は？　その子の複勝を新聞に載せる。');
      const grid=el('div','sf-dragons');
      m.dragons.filter(d=>d.id!==m.oracle).forEach(d=>{
        const b=button(grid,'',()=>advance('market',{place:d.id},false),'sf-dragon');
        b.setAttribute('aria-pressed',String(d.id===place));
        b.append(art(d.id),el('strong','',showName(d.id)),el('small','','適性 '+d.fit+'/8'));
      });
      put(grid);
      if (place) {
        const list=el('div','fn-pair');
        note('どこで読んでもらう？　複勝で買ってくれる票数と、当たったときの倍率。');
        for (const [where,txt] of [['local','屋台で手渡す'],['pier','桟橋で配る']]) {
          const q=F.market(memory,8,day,desk,place,where,sourceId,s.lamp);
          const b=button(list,txt,()=>advance('market',{reach:where},false),'sf-desk');
          b.setAttribute('aria-pressed',String(where===reach));
          b.appendChild(el('small','','複勝 '+q.directed+'票 ／ '+q.offer.toFixed(2)+'倍'));
        }
        put(list);
        if (memory.sources.length) {
          const select=el('select');select.setAttribute('aria-label','島へ告知');
          select.appendChild(new Option('告知や現場の工夫を選ぶ',''));
          for (const x of memory.sources) select.appendChild(new Option(x.label,x.id));
          select.value=sourceId||'';select.onchange=()=>advance('market',{sourceId:select.value||null},false);
          const label=el('label','sf-label','島に知らせる');label.appendChild(select);put(label);
          if(sourceId) note(memory.sources.find(x=>x.id===sourceId).detail);
        }
        const draft=F.market(memory,8,day,desk,place,reach,sourceId,s.lamp);
        const bet=draft.offer;
        const gain=bet-draft.budget.oracleOdds;
        const expected=el('section','fn-duel-bill');put(expected);
        expected.append(el('small','','千コインずつ買ったら　／　当たった場合'),
          el('div','','神眼の単勝　'+draft.budget.oracleOdds.toFixed(2)+'倍　'+amount(draft.budget.oracleOdds)),
          el('div','','ミミの複勝　'+bet.toFixed(2)+'倍　'+amount(bet)),
          el('b','',gain>0?'読者の'+draft.directed+'票に、一票あたり '+amount(gain)+' 多く戻る':gain<0?'当てても神眼が上。配る場所ごとの倍率を比べよう。':'当てても同額。配る場所を変えてみよう。'));
        const proof=el('section','fn-paper fn-reader');
        proof.append(el('b','','発行前　／　'+showName(place)+'の取材メモ'),el('p','',m.dragons.find(d=>d.id===place).note),
          el('div','fn-line','複勝　'+showName(place)+'が二着以内なら '+bet.toFixed(2)+'倍'));
        if(desk==='mixed')proof.appendChild(el('div','fn-line','ワイド　'+n(m.oracle)+'と'+showName(place)+'が両方とも三着以内で的中'));
        put(proof);
        const next=markets.concat({snapshot:memory,desk,place,reach,sourceId,lamp:s.lamp||null});
        go(showName(place)+'を載せて、レースを見届ける','closed',{markets:next,place:null,desk:null,sourceId:null,since:null});
      }
    }

    function eve() {
      if(step==='booking') {
        const seen=s.visited||[],q=markets.map((item,i)=>marketReceipt(item,i));
        const last=seen.at(-1), a=q[0],b=q[1],sale=markets[0].lamp?F.dusk().operatingProfit:0;
        const balance=Math.round((sale+a.operatingProfit+b.operatingProfit)*1000)/1000;
        const nextDay=[
          ['stall','朝市の店主','屋台の取り置き',a.predictions.some(x=>x.hit)?
            'あんたの'+(a.predictions[0].hit?showName(markets[0].place):'ワイド')+'、当たったよ。嬉しくてさ、店で話したんだ。「なんで一着を聞きに行かないの」って笑われちゃった。':
            'あんたが書いた'+showName(markets[0].place)+'の話、もっとしたかったけどね。みんなもう、一着だけ聞いて帰っちゃうんだ。'],
          ['pier','船から降りた客','観戦船の二席',b.predictions.some(x=>x.hit)?
            'あんたの紙で当てた帰りにさ、連れが言ったんだ。次も一着がわかるなら、朝から船に乗って下見すること、ないよなって。':
            '連れと二人、船の上であれこれ言うのが好きだったんだ。……今日は帰りの船で、ひと言も話さなかったな。'],
          ['press','マクラ','予想会の中継','今夜の質問、全部読んだよ。……「お姉さん、明日は何時に来ますか」。それだけだった。']
        ];
        const closed=seen.length===3;
        app.classList.add('fn-dusk');
        hero('次回の前売り　／　'+['開店','日暮れ','最終便','閉店'][seen.length],closed?'前売り券を買いに来た人は、ゼロ。':'約束していた人を呼ぶ',closed?'story/late/arena_closed':'story/late/island_pressure');
        const slips=el('div','fn-slips');put(slips);
        for(const [key,who,what] of nextDay) {
          const past=seen.includes(key);
          const b=button(slips,'',()=>advance('booking',{visited:[...seen,key]}),'fn-slip');
          b.disabled=past;
          b.append(el('span','',what),el('small','',who),el('b','',past?'取消':'呼ぶ'));
        }
        if(last) {
          say(({stall:'mob_vendor',pier:'mob_harbor_guide',press:'makura'})[last],nextDay.find(x=>x[0]===last)[3]);
        } else note('ミミは前売りの予約票を三枚、いつもの順に並べた。');
        if(closed){
          note('前売り　0枚','fn-loss');
          const book=detail('スミカの控え　／　島祭の収支');
          rows(book,[...(markets[0].lamp?[['夕方の窓口',signed(sale)]]:[]),['朝市',signed(a.operatingProfit)],['連絡船の日',signed(b.operatingProfit)],['ここまでの合計',signed(balance)]]);
          say('sumika',balance>=24?'帳簿には、まだ次を開けるだけのお金がございます。……いつ開けると、書きましょう。':
            'ここまでに残せた分だけでは、次の開催費には届きません。……日付は、空けておきますね。','serious');
          go('次の開催日の札を外す','night');
        }
        return;
      }
      if (step==='night') {
        app.classList.add('fn-dusk','fn-empty');
        hero('競技場の正門　／　次回開催','　　月　　日','story/late/arena_closed');
        note('マクラが旗を畳んだ。竿の先を押さえてくれと、手だけで合図した。');
        say('makura','……あたし、明日から、何を実況すればいいんだろ。');
        note(s.lamp==='pier'?'最後の船を見送ると、桟橋の灯りも落ちた。':'油を届けた石段を下りた。最後の灯りが消えた。');
        go('いつもの屋台まで走る','silent');return;
      }
      if(step==='silent'||step==='knock'||step==='bench') {
        app.classList.add('fn-dusk','fn-empty');
        hero('夜市　／　閉店',step==='silent'?'腰掛けが、ない。':step==='knock'?'二度、叩いた。':'「……帰ろっか」','story/late/nightmarket_closed');
        if(step==='silent') {
          note('戸の脇の黒板に、チョークが少し残っている。');
          const chalk=el('div','fn-chalk',meal);put(chalk);
          note('いつもなら、ここで「座って待ってろ」と言われる。');
          go('屋台の戸を叩く','knock');return;
        }
        if(step==='knock') {
          note('…………。','fn-wait');
          note('返事はない。鍋に手をあてた。冷たかった。');
          go('目を閉じて、もう一度開ける','bench');return;
        }
        note('目を開けても、戸は閉まったままだ。隣でセレスティアが、リュックを背負い直した。');
        say('celestia','前の島でさ。最後の晩も、こうやって待ってたんだ。……もう、冷えちゃうよ。','sad');
        note('カチリ。留め金の音で、ミミは初めて気づいた。セレスティアは、このまま港へ行くつもりだ。');
        say('mimi','わたし、ここに来た日、お金もなくて、座るところもなかったんです。');
        say('mimi','サケさんが、腰掛けを出してくれました。……戻ったら、どの竜が気になったか聞かせろ、って。');
        say('mimi','セレスティアさん。今日、どの子が気になりました？　わたし、まだ聞いてません。');
        note('屋台の脇に、木の腰掛けが立てかけてあった。あの日、サケが差し出してくれたのと同じ、脚の短い一脚。');
        go('セレスティアに腰掛けを出す','soup');return;
      }
      if (step==='soup') {
        hero('夜市　／　一つ目の灯り','「座って待ってろ」','bg/nightmarket');
        note('セレスティアがリュックを下ろして座った。そのとき、戸の向こうで、お玉が鍋の縁に当たった。');
        say('sake','……そこに座られちゃ、帰れねえな。鍋、持ってこい。','smile');
        const lastDragon=marketReceipt(markets[1],1).order.at(-1);
        say('celestia','……今日はね、最後にゴールした子。あんなに離れたのに、ゴールまで一度も翼を休めなかった。あの子、なんていうの？');
        const known=showName(lastDragon)!=='小さな竜';
        const film=el('figure','fn-last');
        if(known)film.appendChild(art(lastDragon));
        const caption=el('figcaption');
        caption.append(el('small','','マクラの映像　／　連絡船の組'),el('b','',showName(lastDragon)+'　八着'));
        film.appendChild(caption);put(film);
        say('mimi',known?showName(lastDragon)+'です。最後の直線、見ててくれたんですか？':'わたしも、まだ名前を知らないんです。……明日、一緒に会いに行きませんか？','smile');
        say('celestia',known?'うん。ゴールのあと、もう一度、あの子の名前を呼んでたでしょ。あれ、ミミちゃんの声だったよね。':'うん。次に会ったら、名前で応援したいな。','smile');
        say('mimi','……サケさん。あの子、もう一回、走らせてあげたいです。みんなが見てるところで。');
        note('サケが棚から一枚の出走表を下ろした。「神兎大レース」。島じゅうの竜が集まる祭りの大一番だ。');
        say('sake','だったら朝まで付き合え。島でいちばん速い連中だ。一頭残らず、今日より強くしてやれ。');
        say('makura','あたし、マイク持ってるよ。……ミミちゃん。名前は一番前。息継ぎは、そのあと！','smile');
        go('マクラのマイクを借りる','lights');return;
      }
      if (step==='lights') {
        hero('島内放送　／　マイクはミミの手に','「もう一度、走らせてください」','story/late/island_pressure');
        const own=called||[p.flags?.shrineForecast,marketReceipt(markets[1],1).order.at(-1),markets[0].place].find(id=>memory.scouted.includes(id))||'fugaku';
        if (!s.lit) {
          note('マクラが三本の指を立てた。二本、一本。……最初に、どの子の名前を呼ぼう？');
          const mics=el('div','fn-team fn-mics');put(mics);
          for(const d of SHINGAN_ROSTER){
            if(showName(d.id)==='小さな竜')continue;
            const pick=button(mics,'',()=>advance('lights',{call:d.id},false),'sf-dragon');
            pick.append(art(d.id),el('strong','',n(d.id)));
            pick.setAttribute('aria-pressed',String(own===d.id));
          }
          const reason={
            goka:'隣に並ばれると、もう一度、火を噴くところ。',
            raiou:'ゲートが開く、ほんの少し前。翼の先に、雷が走るところ。',
            souten:'追いかける子を見つけた瞬間、ぐんと伸びるところ。',
            yomi:'峡谷に入ったとたん、眠そうな目がぱちっと開くところ。',
            phenix:'直線で、遠くから金色の翼が迫ってくるところ。',
            fugaku:'坂のいちばん上で、ぐっと首を下げて踏ん張るところ。',
            glaze:'風が変わっても、ひとりだけ、羽ばたく速さが変わらないところ。',
            poro:'泣きながら、それでも、隣の子の背中を追いかけるところ。'
          };
          say('mimi',n(own)+'！　……'+reason[own]+'わたし、もう一度見たいです。','smile');
          say('mimi','明日、神兎大レースを開きたいんです。最後の子が坂を上りきるまで、みんなと見ていたいんです。');
          say('mimi','今夜だけ、竜たちに練習場を貸してください。わたしが一頭ずつ、見て回ります！');
        }
        const finding=memory.discoveries.map(d=>IslandDiscovery.describeDiscovery(d)?.finding?.title).filter(Boolean);
        const paper=memory.sources.find(x=>x.kind==='kiko');
        const replies=[
          [meal,'屋台から届いた夜食の包みの裏に「竜の分は、先に届けたよ」。'],
          [finding[0]||'スミカの地図','「海岸から火山まで、道を空けます」地図の折り目をたどって、練習場に灯りがともる。'],
          [paper?.label || (p.makuraPostMemory?.text||'マクラの応援旗'),'「最後の子まで、撮るよ」峡谷の出口で、マクラが録画を始めた。']
        ];
        const k=s.lit||0;
        if(k)note('「'+n(own)+'！」　放送が終わると、島のあちこちから返事が届き始めた。');
        replies.slice(0,k===0?0:k+1).forEach(([where,text],i)=>{
          const card=el('div','fn-letter');card.append(el('b','',where),el('p','',text));put(card);
        });
        if(k===2){
          note('地図を抱えたスミカが走ってきた。初めて会った日に「継続」の印を押してくれた相談用紙を、ミミの前に広げた。');
          say('sumika','整備の皆様が、明日の売上が入るまで、お支払いを待ってくださるそうです。足りない分は、次の開催に持ち越します。');
          say('mimi','……スミカさん。お願いがあります。明日、もう一組、同じ時間に走れますか？');
          say('sumika','同じ会場で、窓口を一つにすれば。……あの方の一着がわかっても、どちらを買うかは、お客様が決めるのですね。','smile');
        }
        if(k<2) go(k?'峡谷にカメラを頼む':'夜の練習場を借りる','lights',{lit:k+1,call:own});
        else go('セレスティアの隣に座る','promise');
        return;
      }
      if(step==='paper') {
        const m=F.otherRace(memory,null,s.delivery);
        hero('大レースの前夜　／　朝刊の編集','もう一つの出走表','bg/nightmarket');
        say('mob_fan','俺は姉さんが一着だって言った子に賭けるよ。増えるのはちょっとでも、絶対だぞ。');
        say('mob_vendor','あたしは一枚しか買えないからさ。こっちの組の話も聞かせてよ。');
        note(m.course+'　／　'+m.condition);
        note('別組で二着以内に来る一頭を選び、一面に載せよう。あなたの一面を信じて賭ける人も、裏を読んで自分で選ぶ人もいる。','fn-stamp');
        const pick=el('div','sf-dragons');put(pick);
        for(const d of m.choices) {
          const b=button(pick,'',()=>advance('paper',{tip:d.id},false),'sf-dragon');
          b.setAttribute('aria-pressed',String(s.tip===d.id));
          b.append(art(d.id),el('strong','',n(d.id)),el('small','','適性 '+d.fit+'/8'));
        }
        if(!s.tip){note('竜を選ぶと取材メモが読めます。新聞を渡すまで変更できます。');return;}
        note(n(s.tip)+'の取材メモ　／　'+fieldNotes[s.tip]);
        const outlets=el('div','fn-pair');put(outlets);
        for(const [id,title] of [['local','屋台で手渡す'],['pier','桟橋で配る']]) {
          const b=button(outlets,title,()=>advance('paper',{delivery:id},false),'sf-desk');
          b.setAttribute('aria-pressed',String((s.delivery||'local')===id));
          b.appendChild(el('small','','記事を読んで賭ける人の票数　'+F.otherRace(memory,null,id).directed+'票'));
        }
        note('配るほど、一面を信じて買う人が増える。当たったときの一票の取り分は小さくなる。残る七頭の取材メモは裏面に。');
        go(n(s.tip)+'を一面に。新聞を渡す','tickets');return;
      }
      if(step==='tickets') {
        const m=F.otherRace(memory,null,s.delivery);
        hero('その夜　／　前売り再開','二人の赤鉛筆','bg/nightmarket');
        say('mob_vendor','あんたが書いてた、曲がるのがうまい子。霧が晴れたらすぐ曲がり角だろ？　あたしは'+n(m.vendor)+'の複勝、一枚だけ。');
        say('mob_harbor_guide','俺は'+n(m.visitor)+'だな。前の方にいれば、霧の中でも揉まれずに済む。');
        note('二人とも神兎大レースには賭けず、別のレースで自分の選んだ竜を買った。ミミは、二つの赤い丸を手帖に写した。');
        if (typeof fifthStoryOutfit==='function' && fifthStoryOutfit(p)!=='dragonrobe') say('sumika','ミミ様、あの赤い旗を縫った方が竜舎でお待ちですよ。決戦までに、どうしてもお渡ししたいものがあるそうです。');
        go('竜舎へ向かう','ready');return;
      }
      hero('練習場の前　／　ふたりの勝負','「わたしと、勝負してください」');
      say('celestia','今夜の船で出るよ。明日はもう、わたしのところに並ばなくていい。');
      say('mimi','……前の島でも、そうしたんですか？');
      say('celestia','うん。けど、船が出てもみんな桟橋で待ってた。わたしが戻って、一着を教えるのを。','sad');
      say('mimi','だったら明日、最後に一度だけ、わたしと勝負してください。神兎大レースで、みんなに一着を教えてほしいんです。');
      say('celestia','いいよ。じゃ、わたしは神兎に千コイン。視えた一着から、いちばん儲かりそうな券を買う。単勝でも複勝でも、ワイドでもね。');
      say('mimi','その千コインが、一枚も増えなかったら……？');
      say('celestia','それなら、わたしの勝ちじゃない。引き分けだね。……そんなこと、できる？','smile');
      say('mimi','わたしひとりじゃ、できません。でも、島じゅうの人が、今、練習場に来てくれてます。');
      say('mimi','それと、もう一組走るんです。わたし、あの人たちに、そっちの予想を届けたいんです。');
      say('celestia','そっか。一着を聞いても、わたしと違う券を買う人がいるかもしれないんだ。');
      note('セレスティアはリュックを下ろした。船の切符を半分に折って、ミミの手帖に挟んだ。');
      say('celestia','……乗り遅れちゃった。さ、手加減しないよ。明日はわたしも、せっかくなら勝って帰りたいからね。','smile');
      note('決戦の支度　／　まず別組の一面を選ぶ。次に八頭を育て、単勝・複勝・ワイドのどれでも神眼が儲からない決着を探す。','fn-stamp');
      go('もう一つの出走表を開く','paper');
    }

    function training() {
      const t=v.training,run=shinganRun(t),pred=_sgPredict(run);
      const past=s.past||(s.last?[s.last]:[]),future=s.future||[];
      const savePractice=(next,what,move=0)=>change(book=>{
        const newer=open?{...book,revision:book.revision+1}:F.train(book,next);
        const undo=move<0?past.slice(0,-1):[...past.slice(-19),t];
        const redo=move>0?future.slice(0,-1):move<0?[...future,t]:[];
        return {...newer,story:{...s,...(open?{plan:next,island:1}:{}),...what,firstRun:s.firstRun||(!s.practices?next:null),last:null,past:undo,future:redo,practices:(s.practices||0)+1}};
      },!s.practices||_sgPredict(shinganRun(next)).lead!==pred.lead);
      const id=s.focus||run.rows[1].id,dragon=SHINGAN_ROSTER.find(d=>d.id===id);
      const gap=row=>row.gap===0?'先頭':'+'+row.gap.toFixed(3)+'秒';
      const intro=!s.practices && !v.attempts.length;
      const atLimit=Object.values(t).every(row=>row.every(value=>value===100));
      const carried=SHINGAN_ROSTER.some(d=>p.shingan?.ab?.[d.id]?.some((x,i)=>x!==d.ab0[i]));
      const startOver=()=>savePractice(newSchedule(),{unit:1,focus:'poro'});
      if (intro) {
        hero('神兎大レース　／　八頭の竜舎','七頭と、泣き虫の挑戦','konron/spots/ryusha');
        say('makura','八つ目のゲート、空けといてって……ポロ！？　あんたも走るの？','panic');
        note('ポロは耳を立て、ミミの膝を尻尾で三度叩いた。目じりの涙を、自分の前脚でぬぐった。');
        say('mimi','はいっ。何度連れて帰っても、スタートの線まで戻ってくるんです。');
        say('sake','ひとりで走らせてみたか？　次は、隣に一頭置いてやれ。');
        note('夜食は'+meal+'。海岸から峡谷まで、島のみんなが夜通し道を照らしてくれる。');
        say('mimi','……速い子を育てたって、セレスティアさんは、次はその子を買いますよね。');
        if(open&&s.callout==='flag')say('makura','旗のお兄さんから動画が届いたよ。フガクが離されたところ、坂を下り始めたところだ！');
        say('mizu','あはん。あの人の千コインを、千のまま返せたら？　'+(p.kurashi?.onsenDeadheatSeen||p.flags?.onsenDeadheatHeard?'温泉で話したこと、覚えてる？':'この島では当たりが同着なら元返しよ。'));
        note('試走は何度でも。竜を選んで鍛えると、どの券に配当が残るかがわかります。迷ったら一手戻せます。');
        button(app,'八頭で合同練習を始める',()=>savePractice(group(t),{focus:called||'poro'}),'sf-primary');
        button(app,'自分で一頭ずつ育てる',()=>advance(open?'practice':'ready',{practices:1,plan:t,firstRun:t,focus:called||s.focus}),'sf-back');
        return;
      }
      if(atLimit&&!run.clear){
        say('sake','全員、これ以上は鍛えられねえな。どの力をいつ伸ばすか、初日から予定を組み直してみるか。');
        note('今大会の練習案だけを作り直します。持ち込みの記録は残り、一手戻すこともできます。');
        button(app,'初日から合同練習を組み直す',startOver,'sf-primary');
      }
      // 神眼は敗北順・同着まで正確。客に見せる買い目とは別。
      const front=n(run.rows[0].id),nextName=n(run.rows[Math.min(7,pred.lead)].id);
      const board=el('section','fn-rival'+(run.clear?' caught':''));put(board);
      const mask=el('i'),face=el('img');face.alt='';
      face.src='images/cast/stand/celestia'+(run.clear?'_smile':pred.lead===2?'':'_serious')+'.webp';mask.appendChild(face);
      const words=el('div');words.setAttribute('role','status');
      const prev=past.length?shinganRun(past.at(-1)):null;
      const oldLead=prev&&_sgPredict(prev).lead;
      const turned=s.practices>1&&prev&&prev.rows[0].id!==run.rows[0].id;
      const read=run.clear?'……もう一回、手帖、見せてくれる？':
        pred.lead===2?'うん、二頭とも一着だね。……ミミちゃん、わたしはまだ買えるよ。':
        oldLead>1?'惜しい。'+front+'が抜けたね。単勝、また買えるよ。':
        turned?'じゃあ、わたしも'+front+'に替える。いくら速くしても、わたしには一着が視えるよ。':
        'わたしは'+front+'の単勝。ミミちゃんは、誰を見てた？';
      words.append(el('b','','セレスティア　／　試走 '+(s.practices||1)),el('span','',read));
      board.append(mask,words);
      const slipsBar=el('div','fn-counterplay');put(slipsBar);
      const returned=k=>pred.lead>1 && pred.lead>=({tan:1,fuku:2,wide:3})[k];
      for(const b of SG_BETS){
        const out=returned(b.k),cell=el('div',out?'refund':'');
        cell.append(el('b','',_sgBetName(b.k)),el('span','',out?'元返し':'配当あり'));
        slipsBar.appendChild(cell);
      }
      const paper=el('section','fn-paper');
      paper.append(el('b','','ミミの手帖　／　試走で見えた上位の竜'));
      for (const bet of SG_BETS) {
        const line=el('div','fn-line');line.append(el('b','',bet.nm.replace('予想','')));
        pred[bet.k].forEach(d=>line.appendChild(el('span','',n(d.id))));
        if(returned(bet.k)) line.appendChild(el('em','fn-refund','元返し'));
        paper.appendChild(line);
      }
      const row=run.rows.find(x=>x.id===id);
      const delta=prev?prev.rows.find(x=>x.id===id).time-row.time:0;
      const deltaText=Math.abs(delta)<.0005?'':('　'+Math.abs(delta).toFixed(3)+'秒'+(delta>0?'短縮':'遅れ'));
      const film=el('div','fn-film');put(film);
      const runners=run.rows.slice(0,Math.max(3,pred.lead));
      if(!runners.includes(row))runners.push(row);
      const range=Math.max(.8,runners.at(-1).gap);
      film.appendChild(el('small','',run.clear?'ミミ「……みんな、一着って書いていいんですか？」':'目標　どの券でも、彼女の千コインを元返しに。'));
      film.appendChild(el('small','','先頭との差　／　金の帯は同着圏（'+SHINGAN_TIE.toFixed(2)+'秒以内）'));
      for(const x of runners){
        const strip=el('div',x===row?'selected':'');
        const lane=el('div','fn-lane'),mark=el('i');
        mark.appendChild(art(x.id));
        const from=prev?.rows.find(y=>y.id===x.id);
        if(from&&Math.abs(from.gap-x.gap)>.001){
          mark.style.setProperty('--from',Math.min(100,from.gap/range*100)+'%');
          mark.classList.add('changed');
        }
        lane.style.setProperty('--photo',SHINGAN_TIE/range*100+'%');
        mark.style.right=x.gap/range*100+'%';
        lane.appendChild(mark);
        strip.append(el('span','',n(x.id)),lane,el('span','',x.gap<=SHINGAN_TIE&&pred.lead>1?'同着':gap(x)));
        film.appendChild(strip);
      }
      film.appendChild(el('small','',n(id)+'　'+row.time.toFixed(3)+'秒'+deltaText));
      const duel=()=>change(book=>({...F.train(book,t,'tan'),story:{...s,step:'declare',bet:'tan'}}));
      if(run.clear&&!open)button(app,'この一着予想で勝負を挑む',duel,'sf-primary');
      const selectTip=el('div','fn-drill-lead',run.clear?'練習を続けるなら、竜を選び直せます':'追いつかせたい竜を選んで、下の５項目から練習');
      put(selectTip);
      const team=el('div','fn-team');put(team);
      SHINGAN_ROSTER.forEach(d=>{
        const row=run.rows.find(x=>x.id===d.id);
        const b=button(team,'',()=>advance('ready',{focus:d.id},false),'sf-dragon');
        b.setAttribute('aria-pressed',String(d.id===id));
        b.append(art(d.id),el('strong','',n(d.id)),el('small','',row.gap<=SHINGAN_TIE&&pred.lead>1?'一着同着':gap(row)));
      });
      const pane=el('section','fn-train');put(pane);
      const controls=el('div','fn-coach');pane.appendChild(controls);
      pane.append(el('b','',n(id)+'　／　'+dragon.q),el('p','',dragon.qd));
      const idx=SHINGAN_ROSTER.indexOf(dragon);
      pane.appendChild(el('small','','通過順　'+run.passLog.map((a,k)=>(k===4&&pred.tan.some(d=>d.id===id)?1:a[idx])+'位').join(' → ')));
      const unit=s.unit||1;
      controls.appendChild(el('b','',n(id)+'を鍛える　／　タップで試走'));
      const tools=el('div','fn-chips');tools.appendChild(el('span','','練習量'));
      [1,3,5,10].forEach(u=>button(tools,'＋'+u,()=>advance('ready',{unit:u},false),'sf-desk').setAttribute('aria-pressed',String(u===unit)));
      controls.appendChild(tools);
      const assist=!open||s.hint>=3;
      controls.appendChild(el('small','',assist?'予想タイムの変化（秒）　− は短縮':'伸ばす力を選ぶ。試走のあとで、前の走りと比べよう。'));
      const lessons=el('div','fn-lessons');
      SHINGAN_ABL.forEach((a,i)=>{
        const strength=t[id].slice(),value=strength[i];strength[i]=Math.min(100,value+unit);
        const b=button(lessons,'',()=>savePractice({...t,[id]:strength},{}),'sf-desk');
        const futureTime=!assist||value===100?null:shinganRun({...t,[id]:strength}).rows.find(x=>x.id===id).time;
        const gain=futureTime===null?null:Math.round((futureTime-row.time)*1000)/1000;
        b.append(el('small','',a),el('strong','',value),el('span','',gain===null?(value===100?'上限':'鍛える'):(gain>0?'+':'')+gain.toFixed(3)));
        b.disabled=value===100;b.setAttribute('aria-label',n(id)+'の'+a+'を鍛える　'+(gain===null?(value===100?'上限':''):gain.toFixed(3)+'秒'));
      });
      controls.appendChild(lessons);
      const effect=el('div','fn-impact',n(id)+'　'+(deltaText||'試走')+'　／　'+gap(row));
      effect.setAttribute('role','status');
      controls.appendChild(effect);
      const actions=el('div','fn-pair');controls.appendChild(actions);
      button(actions,'一手戻す',()=>savePractice(past.at(-1),{},-1),'sf-back').disabled=!past.length;
      button(actions,'やり直す',()=>savePractice(future.at(-1),{},1),'sf-back').disabled=!future.length;
      if(!run.clear&&!open)button(controls,'この一着予想で勝負を挑む',duel,'sf-primary');
      pane.appendChild(paper);
      // 最初の試走は「一手戻す」の履歴から独立させる。旧セーブに無い場合だけ入舎時と比べる。
      // しおりは履歴の外に一案だけ保存。勝負前の練習計画だけを比較する。
      const mark=s.mark;
      const pinned=Number.isSafeInteger(mark?.number)&&mark.number>0&&SHINGAN_ROSTER.every(({id})=>{
        const a=mark.plan?.[id];
        return Array.isArray(a)&&a.length===t[id].length&&a.every(x=>Number.isFinite(x)&&x>=0&&x<=100);
      });
      const base=shinganRun(pinned?mark.plan:s.firstRun||initial(p)),first=_sgPredict(base);
      const same=pinned&&SHINGAN_ROSTER.every(({id})=>t[id].every((x,i)=>x===mark.plan[id][i]));
      const slips=el('section','fn-comparison');
      const leadNow=pred.tan.some(d=>d.id===id);
      const position=leadNow?(pred.lead>1?'一着同着':'先頭'):gap(row);
      const diff=base.rows.find(x=>x.id===id).time-row.time;
      const comparison=Math.abs(diff)<.0005?'同タイム':Math.abs(diff).toFixed(3)+'秒'+(diff>0?'短縮':'遅れ');
      const resultLine=el('div','fn-delta',n(id)+'　'+position+'　'+(pinned?'しおり':'左の案')+'と比較　'+comparison);
      resultLine.setAttribute('role','status');
      slips.appendChild(resultLine);
      const table=el('table');
      const header=el('tr');
      for(const title of ['手帖',pinned?'第'+mark.number+'回':s.firstRun?'初回':'入舎時','今回'])header.appendChild(el('th','',title));
      table.appendChild(header);
      for(const bet of SG_BETS){
        const tr=el('tr');
        tr.appendChild(el('th','',bet.nm.replace('予想','')));
        for(const entry of [first,pred]){
          const td=el('td');
          const ids=entry[bet.k].map(d=>d.id);
          for(const key of ids){
            const word=el('span',entry===pred&&!first[bet.k].some(d=>d.id===key)?'fn-ink':'',n(key));
            td.appendChild(word);
          }
          tr.appendChild(td);
        }
        table.appendChild(tr);
      }
      slips.appendChild(table);
      pane.appendChild(slips);
      const tabs=el('div','fn-bookmarks');pane.appendChild(tabs);
      const remember=()=>({number:s.practices||1,plan:t});
      if(!pinned)button(tabs,'この試走にしおりを挟む',()=>advance('ready',{mark:remember()},false),'sf-back');
      else {
        if(!same)button(tabs,'第'+mark.number+'回と入れ替える',()=>savePractice(mark.plan,{mark:remember()}),'sf-back');
        button(tabs,'しおりを外す',()=>advance('ready',{mark:null},false),'sf-back');
      }
      const tape=el('details','sf-details');tape.appendChild(el('summary','','マクラの映像で試走を比べる'));
      const line=el('div','fn-splits');
      line.append(el('small','','通過順'),...SHINGAN_SEGS.map(x=>el('small','',x.name)));
      for (const row of run.rows) {
        const index=SHINGAN_ROSTER.findIndex(d=>d.id===row.id);
        line.append(el('b',id===row.id?'sf-hit':'',n(row.id)),...run.passLog.map((r,i)=>el('span','',i===4&&row.gap<=SHINGAN_TIE?'1':r[index])));
      }
      tape.appendChild(line);
      tape.appendChild(el('p','sf-muted','サケの見立て　／　'+n(id)+'の次の練習で、どこまで届くか。'));
      for (const [i,a] of SHINGAN_ABL.entries()){
        const row=t[id].slice();if (row[i]>=100) continue;
        row[i]=Math.min(100,row[i]+unit);
        const trial=shinganRun({...t,[id]:row}),runner=trial.rows.find(x=>x.id===id);
        tape.appendChild(el('p','',a+'　'+runner.time.toFixed(3)+'秒　'+gap(runner)));
      }
      pane.appendChild(tape);
      button(app,s.hint>=3?'ミズの助言を閉じる':s.hint?'ミズにもう少し聞く':'ミズと手帖を見る',()=>advance('ready',{hint:s.hint>=3?0:(s.hint||0)+1},false),'sf-back');
      if (s.hint) {
        const known=p.kurashi?.onsenDeadheatSeen||p.flags?.onsenDeadheatHeard;
        const clues=[
          (known?'温泉で話したでしょう？　':'島の古い決まりよ。')+'写真でも分けられない日は元返し。勝った竜も、負けた竜もいないの。あはん。',
          '二頭で並んだら、単勝と複勝は元返し。ワイドだけ、他に誰の名前があるかしら？',
          '写真判定は先頭から0.10秒まで。直線の練習なら、その手前の通過順は変わらないわ。'
        ];
        say('mizu',clues[Math.min(2,s.hint-1)],'think');
        if (s.hint>=3) {
          const row=run.rows.find(x=>x.id===id),more=t[id].slice();more[4]=Math.min(100,more[4]+unit);
          const next=shinganRun({...t,[id]:more}).rows.find(x=>x.id===id);
          note(t[id][4]===100?n(id)+'の末脚はもう十分。別の子の走りも見てみよう。':n(id)+'の末脚を鍛えると、あと'+(row.time-next.time).toFixed(3)+'秒縮まりそう。');
        }
      }
      const kit=detail('練習の組み直しと、これまでの手帖');
      if(v.notes.length) kit.appendChild(el('p','','あの日の一戦　'+v.notes[0].raceName+'　'+(v.notes[0].selections||[]).map(x=>x.name+' '+x.rank+'着').join('・')));
      for(const a of v.attempts) {
        const past=shinganRun(a.training);
        kit.appendChild(el('p','',_sgBetName(a.kind)+'　'+past.rows.slice(0,3).map(x=>x.name+' '+gap(x)).join(' ／ ')));
      }
      button(kit,'合同練習から別の案を試す',()=>savePractice(group(initial(p)),{unit:1}),'sf-back');
      button(kit,'最初の練習案に戻る',()=>savePractice(initial(p),{unit:1}),'sf-back');
      if(carried&&!atLimit){
        kit.appendChild(el('p','','持ち込みの記録は残したまま、今大会だけ、初日から別の練習日程を組めます。'));
        button(kit,'初日から合同練習を組み直す',startOver,'sf-back');
      }
      const heard=p.kurashi?.onsenDeadheatSeen||p.flags?.onsenDeadheatHeard;
      const guide=detail(heard?'温泉で聞いたミズの話を思い出す':'ミズに島の決まりを聞く');
      guide.appendChild(el('p','',heard?'「勝った竜も、負けた竜も、いない」。ミズが湯をすくい、ぱしゃりと落とした。':'ミズ「当たりが同着なら、配当は一倍。賭けた分だけ返ってくるのよ」'));
      guide.appendChild(el('p','','単勝は一着、複勝は二着、ワイドは三着までを見る。同着でその枠が全部埋まると、その買い方は全員が元返し。賭けた分がそのまま戻る。'));
    }
    function judgement() {
      if(v.rules!==3) {
        hero('保存していた一面','次の開催へ');
        note(result.order.slice(0,3).map(n).join(' → '));
        rows(app,[['開催収支',signed(result.operatingProfit)]]);
        button(app,'この号を残して、島の窓口へ',()=>change(book=>({...book,revision:book.revision+1,
          active:null,history:book.history.concat(book.active),story:{step:'before'}})),'sf-primary');
        return;
      }
      const run=shinganRun(v.training),pred=_sgPredict(run);
      // The oracle sees the entire field, ties included.
      const topic=Object.hasOwn(nextIssue,s.topic)?s.topic:null;
      if(step==='declare') {
        hero('神兎大レース　／　発走前','ミミの予想','story/late/shinto_dawn');
        say('makura','ミミちゃんの'+_sgBetName(result.kind)+'予想！　'+pred[result.kind].map(d=>n(d.id)).join('、')+'！');
        if(pred.lead===1&&result.kind==='wide')note('ワイドはこの三頭から二頭を選ぶ。');
        if(pred.lead>1) say('mimi','何度走ってもらっても、わたしには、この子たちの間に線が引けません。');
        say('celestia',pred.tan.map(d=>n(d.id)).join('、')+(pred.lead>1?'。この子たち、みんな一着だよ。':'。この子が一着だよ。'));
        if(pred.lead===2)say('celestia','わたしはワイド。相手は'+n(run.rows[2].id)+'。この子は三着だよ。','smile');
        else say('celestia','わたしの千コインは、'+n(run.rows[0].id)+'の単勝に。');
        note('セレスティアの手元で、千コインが一枚の券に変わった。');
        note((result.other.readers?result.other.readers.map(g=>g.name+'は'+n(g.pick)).join('。'):'別組の一面　'+n(result.other.tip))+'　複勝。両方の窓口が、同時に閉まった。');
        note('セレスティアがあんパンを二つ、座席の間に置いた。ミミも両手を空けた。');
        go('ゲートを開く','race');return;
      }
      if(step==='race') {
        note('ミミの'+_sgBetName(result.kind)+'　'+pred[result.kind].map(d=>n(d.id)).join('、'),'fn-stamp');
        watch(ui,run,()=>advance('photo'),called||s.focus);return;
      }
      if(step==='photo') {
        const lead=pred.lead;
        let nextFocus=s.focus;
        photoStrip(ui,run,lead,called,result.success?null:id=>{nextFocus=id;});
        if(called){
          const x=run.rows.find(x=>x.id===called);
          note('放送で最初に呼んだ'+n(called)+'　／　'+(x.gap<=SHINGAN_TIE?'一着':x.pos+'着'),'fn-callout');
        }
        if(!result.success&&!result.draw) {
          // A competitive loss returns to the same field notes.
          if(lead===2) {
            say('sumika','二頭とも一着です。単勝と複勝は、賭け金をそのままお返しします。');
            say('mob_fan','おっと、俺は千のままか。……ちょっと待て。姉さん、そのワイド、見せてくれよ。');
            note('ミミが手帖を見返した。ワイドの行にだけ、'+n(run.rows[2].id)+'の名前がある。');
            say('celestia','ほら、二頭とも三着以内。ワイドが残ってたね。もう一度、やる？');
          } else {
            say('mob_fan','ほらな。やっぱり、あの姉さんに聞いときゃいいんだ。');
            say('celestia','ね。あなたの新聞、あの人、開かなかったね。');
          }
          say('mimi',lead===2?'……まだ。まだ、足りない。':'……はい。まだ、終わりません。','panic');
          note('挑戦前の夜に戻ります。残るのはミミの練習の手帖だけです。');
          button(app,'この手帖を残して練習を続ける',()=>change(book=>({...F.retry(book),story:{...s,step:open?'practice':'ready',bet:null,focus:nextFocus}})),'sf-primary');
        } else {
          say('makura','……ちょっと待って。あたし、今、息するの忘れてた。');
          say('mimi','マクラさん、カメラ……！');
          say('makura','止めてないよ。あの日、約束したもんね。最後の子が来るまで、ちゃんと。','smile');
          button(app,'払戻の窓口へ走る',async()=>{
            if(root.Sfx) Sfx.play('unfold');
            if(state.player===p && app.isConnected) await advance('verdict');
          },'sf-primary');
        }
        return;
      }
      if(step==='other'&&result.other.readers){
        const q=result.other,earned=q.readers.find(x=>x.rate>1),namesBy={stall:'mob_vendor',pier:'mob_harbor_guide',flag:'mob_fan'};
        if(!s.turned){
          hero('二つの窓口　／　同じ千コイン','「あたしの一枚、いくら？」','bg/nightmarket');
          const slips=el('section','fn-returns');put(slips);
          slips.append(el('h3','','千コインずつ賭けた三人'),el('small','','窓口の表示倍率で換算'));
          for(const g of [{name:'神眼を聞いた客',pick:run.rows[0].id,rate:1},...q.readers]){
            const card=el('div',g.rate>1?'won':''),a=el('div'),b=el('div');
            a.append(el('small','',g.name),el('b','',n(g.pick)));
            b.append(el('small','',g.rate?g.rate.toFixed(2)+'倍'+(g.rate===1?'　元返し':''):'外れ'),el('b','',amount(g.rate)));
            card.append(art(g.pick),a,b);slips.append(card);
          }
          note('別組の着順　'+q.order.slice(0,3).map(n).join(' → '));
          rows(app,[['別組の売上',amount(q.pool.sales)],['払戻',amount(q.pool.payout)],['店の粗利',amount(q.commerce.net)],['開催費',amount(q.cost)],['差引',signed(q.operatingProfit)]]);
          if(earned){
            say(namesBy[earned.id],'ほら、ここ。'+fieldNotes[earned.pick]+'　この記事を読んで、'+n(earned.pick)+'に決めたんだ。');
            say('celestia','わたしの一着を聞いたあとで、自分で選んだんだね。');
          }
          if(!result.success){
            if(!earned&&q.readers.some(g=>g.rate===1))say('makura','二頭とも来たよ。なのに……見て、ミミ。みんな、あたしたちが中継した二頭に賭けてたんだ。');
            else if(!earned)say('mimi','神眼には負けなかった。でも、わたしの記事を頼りに買った人に、まだ「当たった！」って言ってもらえてない。');
            if(!q.sustainable)say('sumika','あと'+amount(-q.operatingProfit)+'、開催費が足りません。どこに届けたら、もう少しお客様が来てくださるでしょう。');
            note('決戦直前に戻ります。育成、取材、予想会の記録は残り、この試行の売上は加算しません。');
            button(app,'島に戻って相談する',()=>change(book=>({...F.retry(book),story:{...s,step:'island',turned:false}})),'sf-primary');return;
          }
          say('mob_fan','俺は一着を当てた。千コインが、千コイン。……その紙、俺にも一部ある？');
          go('最後の一部を渡す','other',{turned:true});return;
        }
        const dayBook=F.recoveryView(r);
        hero('ミミの号外　／　次の取材','「鉛筆、二本ある？」','story/late/dusk_hill');
        say('mob_fan','ここ、霧がもうちょっと長引いたら、違う子が来てたんじゃないか？');
        say('mimi','ええっ。どの子ですか？　……ちょっと待って、わたしも書きますっ！','happy');
        note('次に見に行きたい一頭を、余白に書いておこう。');
        const sheet=el('div','fn-paper fn-issue');put(sheet);
        for(const id of Object.keys(fieldNotes)){
          const row=el('div','fn-news-row'),g=q.readers.find(x=>x.pick===id);
          row.appendChild(el('b','',g?'掲載':''));
          const b=button(row,n(id),()=>advance('other',{topic:id},false),'fn-pencil');
          b.setAttribute('aria-pressed',String(id===topic));
          row.append(el('span','',fieldNotes[id]));sheet.append(row);
        }
        say('sumika','本日の開催費は払えました。'+(dayBook.arrears?'これまでの未払は'+amount(dayBook.arrears/1000)+'です。次の季節の帳簿へ引き継ぎます。':'次の開催に、'+amount(dayBook.cash/1000)+'残せます。'));
        say('celestia','……まだ話してる。もう船、出ちゃうよ。','smile');
        go('セレスティアと港へ歩く','farewell');return;
      }
      if(step==='other') {
        warm('images/story/late/celestia_soup.webp');
        const q=result.other,who=q.vendor;
        if(!s.turned){
          hero('同じ夜　／　もう一つの窓口','「あたしの一枚、いくら？」','bg/nightmarket');
          const slips=el('section','fn-returns');put(slips);
          slips.append(el('h3','','三人とも、賭けたのは千コイン。'),el('small','','払戻の目安　／　窓口の表示倍率で換算'));
          for(const [person,desk,id,rate] of [
            ['いつもの客','神兎・単勝',run.rows[0].id,1],
            ['朝市の店主','別組・複勝',who,q.pool.odds[who]],
            ['船の客','別組・複勝',q.visitor,q.pool.odds[q.visitor]||0]
          ]){
            const ticket=el('div',rate>1?'won':'');
            const left=el('div'),right=el('div');
            left.append(el('small','',person+'　'+desk),el('b','',n(id)));
            right.append(el('small','',rate===1?'1.00倍　元返し':rate?rate.toFixed(2)+'倍　的中':'払戻なし'),el('b','',amount(rate)));
            ticket.append(art(id),left,right);slips.appendChild(ticket);

          }
          const votes=F.otherRace(memory,null,q.reach).directed;
          const front=el('section','fn-duel-bill fn-front-result');put(front);
          front.append(el('small','','あなたの一面で売れた複勝　'+votes+'票'),
            el('b','',n(q.tip)+(q.hit?'　的中！　千コインが'+amount(q.pool.odds[q.tip])+'に':'　'+(q.order.indexOf(q.tip)+1)+'着。払戻なし')));
          if(q.hit)say('celestia',q.tip===who?'一面、読んだよ。わたしも右の翼、つい見ちゃった。……ほんとに、小さく曲がったね。':'あの人が買ったロッソだけじゃない。あなたが推した'+n(q.tip)+'も、わたしより多く戻ってきたね。','smile');
          else say('mimi','……わたしの'+n(q.tip)+'は届かなかった。でも、あの人、裏まで読んでくれたんだ。');

          if(markets[0]?.lamp){
            const stubs=el('section','fn-stubs');
            const rates=markets.map((item,i)=>{const r=marketReceipt(item,i);return r.pools.win.odds[r.oracleId];});
            stubs.appendChild(el('small','','いつもの客が、神眼を信じて買った四枚を並べた。'));
            [F.dusk().win.odds.raiou,...rates,1].forEach((rate,i)=>{
              const ticket=el('div');
              ticket.append(el('span','',['夕方','朝市','連絡船','今夜'][i]),el('b','',rate.toFixed(2)+'倍'));
              stubs.appendChild(ticket);
            });
            put(stubs);
          }
          say('mob_fan','一着は当たってる。……俺の千、千のままか。');
          say('mob_vendor','次はあたしも外すかもよ？　ほら、あっちの人だって、よく読んで選んだんだ。');
          say('mob_fan','毎回ちょっとずつでも増えると思ってたんだよ。……なあ、どうして'+n(who)+'を買えたんだ？');
          say('mob_vendor',q.tip===who?'ミミの一面を読んでさ。あんたにも渡したろ、その新聞。':'あんたのポケットからのぞいてる新聞。裏の、ロッソのとこ、読んでみな。');
          note('男はセレスティアの前を通り過ぎて、ミミのところへ来た。');
          say('mob_fan','ミミちゃん。……俺の、肝心なとこが破れちゃってさ。もう一部、ある？');
          button(app,'最後の一部を広げて渡す',()=>{
            if(root.Sfx)Sfx.play('unfold');
            return advance('other',{turned:true});
          },'sf-primary');return;
        }
        note('ミミは自分の新聞も開いた。次に取材したい竜の名前に、赤い丸をつけよう。');
        const sheet=el('section','fn-paper fn-issue');put(sheet);
        sheet.append(el('small','','神兎大レースの日　／　ミミの予想新聞'),el('h2','','霧の先の曲がり角'));
        const field=F.otherRace(memory,null,q.reach);
        for(const d of [...field.choices].sort((a,b)=>Number(b.id===q.tip)-Number(a.id===q.tip))){
          const row=el('div','fn-news-row'),id=d.id;
          row.appendChild(el('b','',id===q.tip?'一面':'裏'));
          const pencil=button(row,n(id),()=>advance('other',{topic:id===topic?null:id},false),'fn-pencil');
          pencil.setAttribute('aria-pressed',String(id===topic));
          pencil.setAttribute('aria-label',n(id)+'を次号で取材する');
          row.appendChild(el('span','',fieldNotes[id]));
          sheet.appendChild(row);
        }
        note('別組の着順　'+q.order.slice(0,3).map(n).join(' → '));
        note('ミミの一面　'+n(q.tip)+(q.hit?'　複勝 '+q.pool.odds[q.tip].toFixed(2)+'倍':'　払戻なし'));
        say('mob_fan','ああ……俺ならガンドだ。ほら、ここ。「霧の中でも真っすぐに」って。もうちょい晴れるのが遅けりゃ、どうだい？');
        say('mob_harbor_guide','だろっ！？　俺だって、そう思ったんだよ！');
        note('二人は新聞を裏返し、余白に指でコースを描き始めた。');
        say('mimi','……あの、鉛筆、使いますか？','smile');
        say('mob_fan','二本、貸してくれるか。');
        if(topic){
          note('セレスティアが新聞の端をそっと引いた。赤い丸に、指先が重なった。');
          say('celestia',n(topic)+'。……わたしも、この子のこと、もっと知りたいな。','smile');
        }
        const dayBook=F.recoveryView(r);
        say('sumika','神兎の分は全部お返ししました。もう一組で'+amount(q.pool.houseNet)+'残りました。'+(q.operatingProfit>=0?'今日の開催費は払えます。':'今日の不足分も帳簿に残します。'));
        const ledger=detail('スミカと二つの窓口を締める');
        rows(ledger,[['神兎　売上と返還',amount(q.main)+'ずつ'],['別組　売上',amount(q.pool.sales)],['別組　払戻',amount(q.pool.payout)],['別組で外れた票',(q.pool.sales-q.pool.principal)+'票'],['店の粗利',amount(q.commerce.net)],['開催費',amount(q.cost)],['決戦日の収支',signed(q.operatingProfit)]]);
        if(dayBook.required)rows(ledger,[['次の開催へ繰り越す現金',amount(dayBook.cash/1000)],['次の開催へ持ち越す未払',amount(dayBook.arrears/1000)]]);
        const list=detail('別組の全八頭の払戻');
        rows(list,Object.keys(q.stake).map(id=>[n(id)+'　複勝',q.pool.odds[id]?q.pool.odds[id].toFixed(2)+'倍':'払戻なし']));
        go('セレスティアと港へ歩く','farewell');return;
      }
      if(step==='farewell') {
        soupAtDawn();
        const beat=s.portBeat||0;
        const talk=el('section','fn-quay');put(talk);
        const line=(who,text)=>{const para=el('p');if(who)para.appendChild(el('b','',who));para.appendChild(el('span','',text));talk.appendChild(para);};
        const turn=(label,next)=>button(app,label,()=>{
          if(root.Sfx)Sfx.play(next===1?'ladleTap':'amb_wave');
          return advance('farewell',{portBeat:next});
        },'sf-primary');
        if(beat===0){
          line('','サケが、スープを二つ置いた。港の方で、一度、汽笛が鳴った。');
          line('セレスティア','前の島でね。最後に聞かれたのも「次は、どの子？」だったんだ。');
          line('','セレスティアがふっと笑った。');
          line('セレスティア',s.turned?'ここの人が最後に欲しがったの、鉛筆だよ。……二本も。':'ここの人は、わたしの前を通り過ぎて、ミミちゃんの新聞を裏まで読んでたね。');
          turn('隣の腰掛けに座る',1);
        }else if(beat===1){
          if(result.other.readers){
            const guest=result.other.readers.find(x=>x.rate>1);
            line('セレスティア','わたしの千コインは、千コイン。'+guest.name+'は、'+n(guest.pick)+'で'+guest.rate.toFixed(2)+'倍。');
            line('セレスティア','みんなに一着を教えたのに、次はミミちゃんがどの子を選ぶか、あんなに楽しみにしてる。');
            if(r.active.snapshot.walk?.name)line('セレスティア',r.active.snapshot.walk.name+'、一緒に歩けてよかった。今度は、あそこでお昼にしよっか。');
            line('セレスティア','この賭場、壊れなかったね。……いい島だね、ここ。');
            line('ミミ','はいっ。わたしの、大好きな島です！');
            turn('スープのおかわりを渡す',2);return;
          }
          line('セレスティア','ミミちゃん。わたし、あの勝負、やめようかと思った。');
          line('ミミ','えっ！？　わたし、何か……。');
          line('セレスティア','神兎に賭けるって約束したのにね。締切の鐘が鳴る寸前まで、千コイン、握りしめてた。');
          line('セレスティア',result.other.tip===result.other.vendor?'「やっぱり別組にする。ミミちゃんと同じ、ロッソ」って。ここまで出かかってた。':'「やっぱり別組にする」って。'+n(result.other.tip)+'を一面に選んだ理由、もうちょっと聞きたくて。');
          line('セレスティア','あの人はロッソで'+result.other.pool.odds[result.other.vendor].toFixed(2)+'倍。わたしは一倍。……くやしいなあ。あんなに迷ったの、いつ以来だろ。');
          line('セレスティア','いいなあ、この島。……こんな賭場、初めてだよ。');
          line('ミミ','……あの、スープ。まだ、熱いですよ。');
          line('セレスティア','うん。冷めるまで、隣にいてくれる？');
          turn('ふたりでスープを飲む',2);
        }else{
          line('ミミ','あっ、もう汽笛が！　船は……？');
          line('セレスティア','乗らないよ。わたし、賭けはひと休み。しばらくこの町でのんびりするよ。');
          line('セレスティア',topic?n(topic)+'！　'+nextIssue[topic]:'ロッソの、ゴールしたあとの話も聞かせてね！');
          line('ミミ','じゃあ、明日も朝ごはん、一緒に食べましょうっ！');
          go('ふたりで窓口に戻る','dawn');
        }
        if(beat)button(app,'ひとつ前の会話に戻る',()=>advance('farewell',{portBeat:beat-1}),'sf-back');
        return;
      }
      hero('写真判定　／　島の掟','元返し。','story/late/island_pressure');
      note(pred.tan.map(d=>n(d.id)).join('　'),'fn-stamp');
      say('sumika','神兎大レースは、単勝、複勝、ワイド、いずれも元返しです。お預かりした分を、全額お返しします。');
      note('スミカが箱を傾けた。からん、とも鳴らなかった。ミミは、夜じゅう鉛筆を握っていた手を開いた。');
      say('celestia','ほら、わたしの単勝。当たってたよ。');
      say('mimi','……はい。');
      say('celestia','千コイン、ぴったり。……わたし、勝てなかったよ。約束どおり、引き分けだね。','smile');
      const reaction=el('figure','fn-relief'),img=el('img');
      img.src='images/story/shingan_clear.webp';img.alt='ミミの目に涙が浮かぶ。';
      reaction.append(img,el('figcaption','','「……っ、はぁ。……よかった、みんな、ちゃんと走りきった……！」'));put(reaction);
      note('判定板の下で、誰かが叫んだ。「もう一回！　今度は、峡谷の出口から見せてくれ！」');
      const chase=pred.tan.map(d=>({id:d.id,rank:run.passLog[3][SHINGAN_ROSTER.findIndex(r=>r.id===d.id)]})).sort((a,b)=>b.rank-a.rank)[0];
      say('makura','あたしのカメラ、ちゃんと追ってたよ。ほら！　峡谷を出たとき、'+n(chase.id)+'はまだ'+chase.rank+'番手だ！');
      say('mob_fan','ちょっと、止めてくれ。……こいつ、こんな脚、いつ覚えたんだ？');
      go('隣の窓口で、声がした','other');
    }
    function morning() {
      const order=result.order,late=v.rules===3?'fugaku':order[2];
      if(step!=='pier') {
        hero('朝　／　いつもの窓口','戸が、途中でつかえた。','story/late/island_new_dawn');
        say('sumika','ミミ様。少しだけ、強く押してみてくださいませ。外にお客様が……。');
        go('窓口の戸を開ける','pier');return;
      }
      if (v.rules===3 && s.visited?.length===3 && !s.reopened) {
        hero('朝　／　昨日の掲示板','取り消した三件の予約','story/late/island_new_dawn');
        const filled=s.filled||[],slips=el('div','fn-slips fn-open');put(slips);
        const promises={
          stall:['屋台の取り置き','朝市の店主','mob_vendor','あのね。今度の予想会、うちでやろうよ。あたしの赤い丸、みんなに見せたいんだ。'],
          pier:['観戦船の二席','船から降りた客','mob_harbor_guide','ガンドのやつ、前に出たろ。あそこで連れと意見が割れてさ。……帰りの船で、ずっとその話だよ。'],
          press:['予想会の中継','マクラ','makura','ミミ、一本目の質問！　「峡谷を出たとき、どうしてあの子が来るってわかったの？」……今夜、空いてる？']
        };
        for(const key of s.visited){
          const [what,who]=promises[key],active=filled.includes(key);
          const b=button(slips,'',()=>advance('pier',{filled:[...filled,key]}),'fn-slip');
          b.append(el('span','',what),el('small','',who),el('b','',active?'受付済':'裏返す'));
          b.disabled=active;
        }
        if(filled.length) {
          const [,,person,text]=promises[filled.at(-1)];
          say(person,text);
        } else say('sumika','ミミ様。昨日の予約票を裏返してみてください。今度は、皆様のお名前を書けそうですよ。','smile');
        if(filled.length===3){
          say('mimi','スミカさん、チョーク、貸してくださいっ！','happy');
          go('空白だった開催日に「本日」と書く','pier',{reopened:true});
        }
        return;
      }
      hero('次の開催日　／　本日','「出走表、もう一枚！」','konron/spots/racecourse');
      if(s.reopened)note('列の先で、あの赤い旗が揺れた。手すりを握って背伸びする子の、赤い帽子も見えた。');
      if(s.lamp==='pier')note('朝市の二人が、サケの前にまな板を二枚出した。「今日の仕込みは、三人でやろうよ」');
      if(s.lamp==='stall')note('一番船の二人がマクラに手を振った。「今日は道がわかるよ。迎えに来てくれたからさ」');
      say('mob_fan',v.rules===3?'フガクを一枚。今日は坂のところで見ようと思ってさ。あの、ぐっと首を下げるとこ。':'前の'+n(late)+'、見たかい？　次に出たら俺はあの子だ。');
      const then=p.flags?.shrineForecast;
      if(v.rules===3 && ['raiou','souten','fugaku'].includes(then)){
        say('mob_fan','それとさ。あの旗を返してくれた日、あんた、'+n(then)+'の話をしかけただろ。……続き、聞かせてくれないか。');
        say('mimi','……船、出ちゃいますよ？');
        say('mob_fan','一本くらい、いいよ。');
        say('mimi',({raiou:'ライオウは、ゲートの中でもう翼に雷が走ってたんです。だから、飛び出す瞬間を見ててくださいっ！',souten:'ソウテンは、前に誰かがいるときに伸びるんです。あの日は届かなかったけど、もう一度見てほしくて。',fugaku:'あの日のフガク、最後まで首が上がらなかったんです。あの坂で、いつもよりずっと長く踏ん張ってました！'})[then],'smile');
      }else if(v.rules===3 && p.flags?.shrineFlagReturned){
        say('mob_fan','旗を返してくれた日さ、あんた、フガクが坂の上でどうしたって言おうとしたんだい？');
        say('mimi','……船、出ちゃいますよ？');
        say('mob_fan','一本くらい、いいよ。');
        say('mimi','じゃあ、一緒にあの坂まで来てくださいっ。上からだと、よく見えるんです！','smile');
      }
      say('mob_vendor','あたしは'+n(order.find(x=>x!==late))+'。ねえ、あんたの新聞、今日はどの子？');
      if(v.rules===3) {
        const pick=markets.find(item=>item.place!==late && item.place!==order[0]) || markets[0];
        say('mimi','今日は……'+n(pick?.place||s.call||p.flags?.shrineForecast||'fugaku')+'ですっ！　あの日の続き、見てきましたから。','happy');
        if(!open)say('sumika','油屋さん。いつもの通り、屋台と、桟橋に一缶ずつ。……はい。今夜は両方です。','smile');
      }
      if(v.rules===3){
        note('手すりの向こうから、小さな声がした。');
        say('mimi','ロッソが飛んでくるとこ？　うん、知ってるよ。……こっち、ひとり入れるよ！','smile');
      }
      button(app,v.rules===3?'次の取材へ　／　朝の桟橋へ':'朝の桟橋へ',finish,'sf-primary');
    }
  }

  // マクラの録画。映像の補間用の値は判定にも育成にも書き戻さない。
  function photoStrip({app,el,button},run,lead,called,onPick,study=false,film=false) {
    const box=el('section','fn-photo'),title=el('header'),stage=el('div','fn-negative');
    const headline=lead===1?'一着　'+n(run.rows[0].id):(['','','二頭','三頭'][lead]||lead+'頭')+'同着';
    title.append(el('small','','マクラの判定カメラ'),el('strong','',study?'最後の試走':headline));
    const bar=el('div','fn-scrub'),slider=el('input'),status=el('span','','決勝線');
    slider.type='range';slider.min=0;slider.max=100;slider.value=100;
    slider.setAttribute('aria-label','峡谷の出口から決勝線まで録画を送る');
    bar.append(el('span','','峡谷の出口'),slider,status);
    const actions=el('div','fn-pair');
    box.append(title,stage,bar,actions);app.appendChild(box);
    const roster=SHINGAN_ROSTER;
    const selection=el('p','fn-study','写真の竜を選ぶと、次の練習でその子から始めます。');
    if(onPick){selection.setAttribute('role','status');box.appendChild(selection);}
    const field=run.rows.map((r,i)=>{
      const k=roster.findIndex(d=>d.id===r.id),rank=run.passLog[3][k];
      const entry=el(onPick?'button':'div','fn-exposure'),label=el('div'),pic=el('canvas'),data=el('div');
      label.append(el('b','',n(r.id)),el('small','',rank+'番手から'));
      data.append(el('b','',study?'先頭との差':i<lead?'一着':r.pos+'着'),el('small','',(study?r.gap:r.time).toFixed(3)+'秒'));
      pic.width=360;pic.height=172;pic.setAttribute('aria-hidden','true');
      if(r.id===called)entry.classList.add('fn-called');
      if(onPick){
        entry.type='button';
        entry.setAttribute('aria-pressed','false');
        entry.onclick=()=>{
          for(const d of field)d.entry.setAttribute('aria-pressed',String(d.r.id===r.id));
          onPick(r.id);
          const distance=r.gap-SHINGAN_TIE;
          selection.textContent='次の練習は'+n(r.id)+'。'+(distance<=0?'もう金の帯の中だ。':'金の帯まで、あと'+distance.toFixed(3)+'秒。');
        };
      }
      entry.append(label,pic,data);stage.appendChild(entry);
      // 再読込時も汎用の代替竜を判定写真に出さない。
      const sprite=_rcDragonSprite(r.id);
      if(sprite&&!sprite.ok)sprite.img.addEventListener('load',()=>{if(box.isConnected&&!playing)draw();},{once:true});
      return {r,k,rank,entry,pic,color:DRAGONS.find(d=>d.id===r.id)?.color||'#c39753'};
    });
    const count=Math.max(3,lead);
    let expanded=count===field.length, playing=false, frameId=0,started=null,check=0;
    const rule=el('p','fn-photo-rule','金の帯　／　先頭から'+SHINGAN_TIE.toFixed(2)+'秒以内は一着同着');
    box.insertBefore(rule,bar);
    const stop=()=>{
      cancelAnimationFrame(frameId);frameId=0;playing=false;
      play.textContent=Number(slider.value)>0&&Number(slider.value)<100?'続きから再生':'直線を再生';
    };
    const draw=()=>{
      if(!box.isConnected)return;
      const t=Number(slider.value)/100;
      status.textContent=t===1?'決勝線':t===0?'出口':'直線';
      slider.setAttribute('aria-valuetext',t===1?'決勝線':t===0?'峡谷の出口':'直線の'+slider.value+'パーセント');
      for(const [i,d] of field.entries()){
        d.entry.hidden=!expanded&&i>=count;
        if(d.entry.hidden)continue;
        const ctx=d.pic.getContext('2d');
        ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,180,86);
        const goal=158;
        if(t>.75){
          ctx.globalAlpha=Math.min(1,(t-.75)*4);
          ctx.fillStyle='#f8cf653d';ctx.fillRect(goal-9,0,9,86);
          ctx.fillStyle='#ffe9a8';ctx.fillRect(goal,0,1.3,86);ctx.globalAlpha=1;
        }
        const start=140-9*(d.rank-1),finish=goal-Math.min(65,d.r.gap*90);
        const x=start+(finish-start)*t;
        if(!rcHasDragonSprite(d.r.id)){
          ctx.fillStyle='#ecd6a6';ctx.font='15px serif';ctx.fillText('現像中…',52,47);continue;
        }
        const scale=Math.min(1.45,154/Math.max(1,2*rcDragonSpriteHalfW(d.r.id,1)));
        const h=46*scale*(RC_SIZE_MUL[d.r.id]||1);
        rcDrawDragon(ctx,{id:d.r.id,x,y:42+h*.46,scale,gait:18*t+d.k,color:d.color});
      }
    };
    const tick=ms=>{
      if(!box.isConnected||!playing)return;
      if(started===null)started=ms-Number(slider.value)*32;
      slider.value=Math.min(100,(ms-started)/32);
      draw();
      if(Number(slider.value)>=100)stop();
      else frameId=requestAnimationFrame(tick);
    };
    const play=button(actions,'直線を再生',()=>{
      if(film&&root.ShinganCinema&&run.splits){
        const c=root.ShinganCinema.festival(run,film!=='final');
        const start=c.timeline.phaseEndTaus[3],position=Number(slider.value);
        const from=start+(position===100?0:position/100)*(c.timeline.crossings[0].tau-start);
        return root.ShinganCinema.show(c,{from,focus:called,title:'マクラのカメラ　／　最終直線',next:'写真に戻る',endLabel:'決勝線を通過'});
      }
      if(playing){stop();return;}
      if(Number(slider.value)===100)slider.value=0;
      playing=true;started=null;play.textContent='一時停止';
      if(root.Sfx)Sfx.play('wingRush');
      frameId=requestAnimationFrame(tick);
    },'sf-back');
    slider.oninput=()=>{stop();draw();};
    if(count<field.length){
      const more=button(actions,'最後の一頭まで映す',()=>{
        expanded=!expanded;
        more.textContent=expanded?'先頭に寄る':'最後の一頭まで映す';
        draw();
      },'sf-back');
    }
    // 読み込み直後の静止画でも、代替絵から実際の竜へ更新する。
    const paint=()=>{
      if(!box.isConnected)return;
      if(!playing)draw();
      if(check++<60 && field.some(d=>!_rcRigV2Ok(d.r.id)))setTimeout(paint,100);
    };
    paint();
  }

  // 既存の区間通過順をつなぐ観戦用の映像。決着は保存された試走と同じタイムを使う。
  function watch({app,el,button},run,done,focus,townEcho) {
    const canvas=el('canvas','fn-race'),ctx=canvas.getContext('2d'),cap=el('p','fn-call'),controls=el('div','fn-pair');
    canvas.width=760;canvas.height=864;
    canvas.setAttribute('aria-label','八頭の区間通過順を再現したレース');cap.setAttribute('aria-live','polite');
    app.append(canvas,cap,controls);
    const name=n,roster=SHINGAN_ROSTER,rows=run.rows;
    const slow=matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 判定の瞬間のあとも録画を切らず、最後尾の鼻先が線に届くまで追う。
    const lineTime=15+1.3/.34;
    const tail=rows.at(-1),allIn=lineTime+(tail.gap>SHINGAN_TIE?3.2:0),endTime=allIn+1.6;
    const pixels=gap=>40*gap/(1+gap/3);
    let paused=slow,elapsed=0,prev=0,complete=false;
    let nextFrame=0,lastCue=-1;
    const pause=button(controls,paused?'再生':'一時停止',()=>{
      paused=!paused;pause.textContent=paused?'再生':'一時停止';prev=0;
      if(!paused&&!nextFrame) nextFrame=requestAnimationFrame(frame);
    },'sf-back');
    const end=button(controls,'判定へ進む',()=>{if(!complete){elapsed=endTime;frame();}return done();},'sf-back');
    const replay=button(app,'峡谷の出口からもう一度見る',()=>{
      if(!complete)return;
      complete=false;elapsed=12;paused=false;prev=0;lastCue=11;
      pause.disabled=false;pause.textContent='一時停止';replay.hidden=true;
      end.textContent='判定へ進む';end.className='sf-back';
      nextFrame=requestAnimationFrame(frame);
    },'sf-back');
    replay.classList.add('fn-replay');replay.hidden=true;
    const field=roster.map((d,i)=>{
      const row=rows.find(r=>r.id===d.id);
      const sprite=_rcDragonSprite(d.id);
      if(sprite&&!sprite.ok)sprite.img.addEventListener('load',()=>{if(paused&&!nextFrame&&canvas.isConnected)frame();},{once:true});
      return {id:d.id,lane:i,rank:run.passLog.map(a=>a[i]),row,color:DRAGONS.find(a=>a.id===d.id)?.color||'#c39753'};
    });
    const closer=field.find(d=>d.id===focus&&d.row.gap<=SHINGAN_TIE)||field.slice().sort((a,b)=>(b.rank[3]-b.rank[4])-(a.rank[3]-a.rank[4]))[0];
    const scenes=['ゲート','海岸平地','火山登り','峡谷降り','最終直線'];
    const skies=['konron/area_cliff','konron/spots/caldera_course','racebg_v2_time/morning/shinto_L1','konron/spots/vento_gorge'].map(key=>{const image=new Image();image.src='images/'+key+'.webp';return image;});
    const leader=k=>name(field.find(d=>d.rank[k]===1).id);
    function frame(ms) {
      if(!canvas.isConnected||complete)return;
      nextFrame=0;
      if(ms && prev && !paused && !document.hidden) elapsed+=Math.min(.35,(ms-prev)/1000);
      prev=ms||0;
      const t=elapsed,seg=Math.min(4,Math.floor(t/3)),fraction=Math.min(1,t/3-seg);
      const lerp=(a,b,k)=>a+(b-a)*k;
      const screenTime=t<15?t:Math.min(16.3,15+(t-15)*0.34);
      const line=335+Math.max(0,16.3-screenTime)*84;
      const follow=Math.min(1,Math.max(0,(t-lineTime)/3.2));
      const traveled=pixels(tail.gap)*follow;
      const motion=screenTime+follow*2.5;
      ctx.setTransform(2,0,0,2,0,0);ctx.fillStyle='#13283b';ctx.fillRect(0,0,380,432);
      const back=skies[[2,0,1,3,2][seg]];
      if(back.naturalWidth) {
        const dx=screenTime*40%760;
        ctx.drawImage(back,-dx,0,760,432);ctx.drawImage(back,760-dx,0,760,432);
      }
      ctx.fillStyle='#04172c9c';ctx.fillRect(0,0,380,432);
      ctx.fillStyle='#fff';ctx.font='bold 14px sans-serif';
      ctx.fillText('神兎大レース　／　'+scenes[seg],12,23);
      ctx.fillStyle='#ffffff35';ctx.fillRect(12,30,356,2);
      ctx.fillStyle='#fbcd76';ctx.fillRect(12,30,356*Math.min(1,screenTime/16.3),2);
      if(line<380) {
        ctx.fillStyle='#fff4c5';ctx.fillRect(line,36,2,394);
        ctx.fillText('決勝線',line-20,25);
      }
      for (const d of field) {
        const y=78+49*d.lane;
        // rcDrawDragon は鼻先が座標の基準。体長分を引くと異なる位置に止まってしまう。
        const xAt=k=>k<0?222:312-(d.rank[k]-1)*13;
        const photoGap=d.row.gap<=SHINGAN_TIE?0:pixels(d.row.gap);
        const finishX=335-photoGap;
        const home=t>=lineTime&&traveled+1e-6>=photoGap;
        const x=t<12?lerp(xAt(seg-1),xAt(seg),fraction):
          lerp(xAt(3),finishX,Math.min(1,(screenTime-12)/4.3))+traveled;
        if(d.id===(t>=lineTime?tail.id:focus)){ctx.fillStyle='#fdd17b32';ctx.fillRect(0,y-47,380,48);}
        ctx.fillStyle=d.id===(t>=lineTime?tail.id:focus)?'#7a4c1e':'#051e32a8';ctx.fillRect(0,y-39,89,33);
        ctx.fillStyle='#ffffff27';ctx.fillRect(0,y+1,380,1);
        ctx.fillStyle='#fff';ctx.font='bold 11px sans-serif';ctx.fillText(name(d.id),6,y-25);
        ctx.fillStyle='#e8c172';ctx.fillText(home?'ゴール':t>=lineTime?'直線':seg?d.rank[seg-1]+'位 通過':'第'+(d.lane+1)+'枠',6,y-11);
        if(rcHasDragonSprite(d.id))rcDrawDragon(ctx,{id:d.id,x,y,scale:.86,gait:motion*11+d.lane,color:d.color});
        else {ctx.fillStyle='#eedba5';ctx.fillText(name(d.id),x-60,y-17);}
      }
      if(!paused&&ms&&root.Sfx&&t<19){
        const cue=t>=18.82?18:t>=15?15:seg*3;
        if(cue!==lastCue){
          lastCue=cue;
          if(cue===0) Sfx.play('start');
          else if(cue===18) Sfx.play('finish');
          else if(cue===6||cue===12) Sfx.play('wingRush');
          else if(cue===15) Sfx.play('exhale');
        }
      }
      const text=t>=endTime?'マクラ「……写真、出して！　いまの、もう一度！」':
        t>=allIn?'マクラ「八頭、全員ゴール！　……はぁっ！」':
        t>=lineTime?'マクラ「まだ切らないで！　'+name(tail.id)+'！　あと少しっ！」':
        seg===4&&t>14?'マクラ「'+name(closer.id)+'！　ここで、まだ伸びるの！？」':
        seg===4?'マクラ「最後の直線！　あたし、最後の子まで映すから！」':
        seg===2&&townEcho?townEcho:
        seg===0?'八つのゲートが、一斉に開いた。':leader(seg-1)+'が先頭で'+scenes[seg-1]+'を通過！';
      if(cap.textContent!==text)cap.textContent=text;
      if(t>=endTime) {complete=true;replay.hidden=false;pause.disabled=true;end.textContent='写真判定を見る';end.className='sf-primary';return;}
      if(!paused) nextFrame=requestAnimationFrame(frame);
    }
    nextFrame=requestAnimationFrame(frame);
    if(slow) skies[2].onload=()=>{if(paused&&!nextFrame)frame();};
  }
  // マクラの望遠。第一レースは物語内の中継で、競技結果を生成しない。
  function lens(overlay,key,reduce,advance) {
    const previous=overlay.querySelector('.fn-lens');
    if(previous)previous.remove();
    if(!key)return;
    const stage=overlay.querySelector('.dlg-stage');
    if(key==='offerFlag')return root.ShinganCinema?.loneFlag(stage,reduce,false,advance);
    if(key==='loneFlag'||key==='fullFlag')return root.ShinganCinema?.loneFlag(stage,reduce,key==='fullFlag');
    const scene=document.createElement('div');scene.className='fn-lens';
    scene.dataset.shot=key;
    if(key==='counter'||key==='crowded'){
      const trying=key==='crowded';scene.dataset.shot='counter';
      // 競技場全体の人数ではなく単勝窓口で買った人。同日の別組や屋台を合算しない。
      const before=F.counter(false),after=trying?F.counter(true):F.dusk();
      const seats=before.segments.reduce((v,g)=>v+g.count,0);
      const card=document.createElement('div');card.className='sj-receipt';
      const subtitle=document.createElement('b');subtitle.textContent=trying?'昨日の売上で試算':'単勝窓口の収支';card.append(subtitle);
      for(const [name,people,day] of [['昨日',seats,before],[trying?'全員的中':'今日',trying?seats:after.people,after]]){
        const row=document.createElement('div'),amount=document.createElement('b'),tiles=document.createElement('i');
        const value=Math.round(day.operatingProfit*1000);
        row.textContent=name+'　'+people+'人';
        amount.textContent=(value<0?'−':'＋')+Math.abs(value).toLocaleString('ja-JP');
        row.append(amount);tiles.setAttribute('aria-hidden','true');
        for(let i=0;i<seats;i++)tiles.append(document.createElement(i<people?'em':'span'));
        card.append(row,tiles);
        if(trying&&day===after){
          tiles.className='ss-sold';
          // 先ほど、セレスティアは票数を変えて利益を増やした。同じ発想を窓口側から試す。
          // 昨日と同じ客数で、一人が買う枚数だけを変える。財布・日程・競走にはつながない。
          const fmt=x=>(Math.round(x*1000)).toLocaleString('ja-JP');
          const returned=document.createElement('output'),tabs=document.createElement('section');
          returned.className='ss-sales';tabs.className='ss-copies';
          tabs.setAttribute('aria-label','試算する単勝の売上');
          const show=(mult,sound)=>{
            const pool=mult===1?day.win:root.ShinganEconomyLab.settlePool({raiou:day.win.sales*mult},['raiou']);
            const net=pool.houseNet-day.cost;
            amount.textContent=(net<0?'−':'＋')+fmt(Math.abs(net));
            subtitle.textContent=sound&&mult>1?mult+'倍売っても、開催費が足りない':'試算　／　開催費 '+fmt(day.cost);
            returned.replaceChildren();
            for(const [item,sum] of [['売上',pool.sales],['払戻',pool.payout],['残り',pool.houseNet]]){
              const box=document.createElement('label'),num=document.createElement('strong');
              box.textContent=item;num.textContent=fmt(sum);box.append(num);returned.append(box);
            }
            for(const b of tabs.children)b.setAttribute('aria-pressed',String(+b.value===mult));
            if(sound)root.Sfx?.play('unfold');
            if(!reduce&&sound&&returned.animate){
              for(const [i,line] of [...returned.children].entries())line.animate([
                {opacity:0,transform:'translateY(-7px)'},{opacity:1,transform:'translateY(0)'}
              ],{duration:200,delay:160*i,fill:'backwards'});
            }
          };
          for(const times of [1,2,3]){
            const button=document.createElement('button');button.type='button';button.value=times;
            button.textContent=times===1?'昨日並み':times+'倍売る';
            button.onclick=()=>show(times,true);tabs.append(button);
          }
          card.append(returned,tabs);
          show(1,false);
          if(!reduce)for(const [i,t] of Array.from(tiles.children).entries()){
            t.animate([{background:'#345d5d'},{background:'#ffedb9'},{background:'#ad4838'}],
              {duration:380,delay:15*i,fill:'both'});
          }
        }
      }
      scene.append(card);overlay.insertBefore(scene,overlay.querySelector('.dlg-stage'));return;
    }
    if(key==='live'||key==='queue'){
      scene.classList.add('fn-broadcast');
      const comments=key==='live'?[
        ['朝市の店主','当たった！　あの大穴が！？'],
        ['船の二人','次の船で行く！　席、ある？']
      ]:[
        ['船の二人','一着聞いたら、一本早い船に乗れるぞ'],
        ['赤い旗','ミミちゃん、あの姉さん、もう来てる？']
      ];
      const head=document.createElement('b');head.textContent='● LIVE　 マクラの場外中継';scene.appendChild(head);
      for(const [id,msg] of comments){
        const row=document.createElement('p'),handle=document.createElement('strong');
        handle.textContent=id;row.append(handle,document.createTextNode(msg));scene.appendChild(row);
      }
      overlay.insertBefore(scene,overlay.querySelector('.dlg-stage'));return;
    }

  }

  root.ShinganFinale={appendDispatch,lens,render,label,stakesFor,wager,followUp,initial,group,newSchedule,forecast,folioTopic,letters,liftFold,openEye,atStairs};
})(window);
