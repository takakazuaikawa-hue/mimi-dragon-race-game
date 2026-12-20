// 第五話と保存なしの試遊ページで同じ島を描く。予想の下書きだけは書き替え自由。
(function(root){
  'use strict';
  const G=root.ShinganIsland;
  const money=x=>Math.round(x*1000).toLocaleString('ja-JP');
  const plus=x=>(x>0?'+':'')+money(x);
  const rate=q=>q.refund?'元返し':q.odds===1?'1倍強':q.odds.toFixed(2)+'倍';
  const diff=x=>x>0?'＋'+x:x===0?'±0':'−'+Math.abs(x);
  const spots={flag:'kazami_yagura',pier:'shiranami',stall:'kirimina'};
  const cast={flag:'mob_fan',pier:'mob_harbor_guide',stall:'mob_vendor'};
  const voice={flag:'旗の人',pier:'船の案内役',stall:'朝市の店主'};
  const run={flag:'坂で前へ出た',pier:'海の風に乗った',stall:'屋根をかすめて曲がった'};
  const reason={rubel:'ゲートと同時に開く赤い翼',gando:'霧にもぶれない直進',seram:'横風で大きく開く青い翼',miruka:'霧を縫って内側へ',rosso:'小回りでも落ちない速さ',baran:'尾に火がついた時の追い足',momu:'下りの隙間を抜ける脚',raika:'直線で風を切る速さ'};
  function node(tag,cl,text){
    const x=document.createElement(tag);
    if(cl)x.className=cl;
    if(text!=null)x.textContent=text;
    return x;
  }
  function img(src,cl){
    const x=node('img',cl);x.src='images/'+src;x.alt='';x.draggable=false;return x;
  }
  const dragon=id=>img('dragons/'+id+'.png','ig-dragon');
  const face=who=>{
    const portrait=node('span','ig-face');
    portrait.append(img('cast/stand/'+who+'.webp'));return portrait;
  };
  const set=(b,test)=>b.setAttribute('aria-pressed',String(test));
  // 以前の予想会の保存には上位二頭だけが残る。実測のない区間は描かない。
  function render(parent,game,commit,opt={}){
    const {names:n,events,sites,place:p,total,target,cost}=G,v=G.ledger(game);
    const box=node('section','ig');parent.append(box);
    const put=(...a)=>box.append(...a);
    const jump=(g,receipt=false,top=true)=>commit(g,receipt,top);
    function btn(host,cl,text,click){
      const b=node('button',cl,text);b.type='button';
      b.onclick=async()=>{
        if(b.disabled||box.getAttribute('aria-busy')==='true')return;
        box.setAttribute('aria-busy','true');
        try{await click();}
        catch(e){
          const msg=String(e.message||e);
          if(opt.error)opt.error(msg);
          else {const a=node('p','ig-problem',msg);a.setAttribute('role','alert');b.after(a);}
        }
        finally{box.removeAttribute('aria-busy');}
      };
      host.append(b);return b;
    }
    function more(title,parent=box){
      const d=node('details','ig-more');d.append(node('summary','',title));parent.append(d);return d;
    }
    function band(title,day,fans,cash){
      const row=node('div','ig-band');
      for(const [label,val,ready] of [[title,day+' / 3'],['次の約束',fans+'人',fans>=target],['運営資金',money(cash),cash>=cost]]){
        const c=node('div',ready?'ig-safe':'');c.append(node('small','',label),node('b','',val));row.append(c);
      }
      put(row);
    }
    function goal(){
      put(node('p','ig-goal','三日目を終えて '+target+'人と '+money(cost)+'コインを残そう。'));
    }
    function help(){
      const d=more('遊び方とお金の流れ');
      for(const s of [
        'セレスティアの一着を聞いた人が、竜の走りを観ずに帰ってしまう。ミミとマクラで、一着の先にも見たいものを作ろう。',
        '毎朝、昨日の約束と新しい客を足した人数が地図に出る。ミミが予想会を開くと、そこの人が下見でよく飛んだ二頭を教えてくれる。取材先はその日一か所。',
        '三か所で評判の子は一頭だけ。下見の好調とコースの相性は本番にも効く。どちらも的中の保証はない。島で縁ができていれば、三日間に一度、別の場所にも聞ける。',
        'ミミは、二着に残る一頭の複勝を薦める。三日間の複勝は一・二着が当たり。人気の薄い子ほど当たれば取り分が多い。神眼との勝負はこの後。',
        'マクラの中継は新しい客を呼ぶ。皆が同じ竜を買うと、当ててもあまり増えない。屋台で上映すれば自分で予想する人が多く、食事の利益も入る。手が回らない場所は、七割以上が帰ってしまう。',
        '竜券は一人8,000コイン。留守の場所の単勝は四分の三が予言の竜、残りは推し竜へ。二会場の複勝は原則八割を払い戻し、当たりの元金を下回る時は元金まで返す。食事は別に一人2,000コインまで。',
        '一日の開催費は24,000コイン。中継は追加で27,000、屋台は20,000。運営の差額は三日分まとめて精算する。ミミの所持金は使わない。セレスティアは締切直前に一枚だけ買う。'
      ])d.append(node('p','',s));
    }
    if(opt.receipt||v.done){closing();return;}
    band(v.at?'予想会':'島の予想屋',v.day,total(v.fans),v.cash);
    if(!v.at){map();return;}
    desk();

    function map(){
      goal();
      const lead=node('div','ig-lead');
      lead.append(face('makura'),node('span','',v.day===1?'一着を聞いたら、みんな帰っちゃう。二着の予想も聞いてほしいね。ミミちゃんはどこに行く？':'今日は'+events[v.event][0]+'だよ。ミミちゃん、どこで予想会を開く？'));
      put(lead);
      const area=node('section','ig-map');
      area.append(img('konron/island_aerial.webp','ig-isle'));
      for(const k of sites){
        const b=btn(area,'ig-pin ig-'+k+(k===v.event?' ig-hot':''),'',()=>{
          root.Sfx?.play('unfold');return jump({...game,at:k});
        });
        b.dataset.place=k;b.append(node('b','',p[k]+'　'+v.live[k]+'人'),node('small','','常連'+v.fans[k]+' ＋ 新規'+v.visits[k]));
        if(v.event===k)b.prepend(node('i','','本日の催し'));
      }
      put(area);
      const event=node('div','ig-event');
      event.append(node('strong','',p[v.event]+'　'+events[v.event][0]),node('span','',events[v.event][1]));
      if(v.tomorrow)event.append(node('small','','明日は'+p[v.tomorrow]+'で'+events[v.tomorrow][0]));
      put(event);
      const friends=sites.filter(k=>v.links[k]);
      if(friends.length&&!v.used){
        const help=node('div','ig-pals');
        help.append(node('b','','別の場所にも取材を頼める　／　三日間に一度'),
          node('small','',friends.map(k=>p[k]).join('・')+'に知り合いがいる。'+(friends.length===1?'今日頼むならミミは別の場所へ。':'ミミがいない場所に頼もう。')));
        put(help);
      }
      put(node('p','ig-hint','地図でミミの取材先を決定。マクラにもう一か所を任せる。留守の場所は七割以上が帰ってしまう。'));
      const forecast=node('div','ig-oracle');
      forecast.append(dragon(v.oracle),node('span','','セレスティアの一着　'+n[v.oracle]+'\n'+v.course+'　／　'+v.weather));put(forecast);
      help();
    }
    function desk(){
      const top=node('div','ig-top');
      top.append(dragon(v.oracle),node('div','','神眼の一着　'+n[v.oracle]+'\n'+v.course+'　'+v.weather));
      put(top);
      for(const info of v.seen){
        const clue=node('div','ig-clue');
        const text=node('div');
        text.append(node('small','',p[info.at]+'の下見　／　'+voice[info.at]),node('b','',run[info.at]+'のは、'+info.ids.map(id=>n[id]).join('と')+'。'));
        clue.append(face(cast[info.at]),text);put(clue);
      }
      const other=sites.filter(k=>k!==v.at);
      if(!v.used&&!v.call&&other.some(k=>v.links[k])){
        const helper=more('もう一人に聞く　／　三日間に一度');
        helper.append(node('p','','三か所すべてで評判の子が一頭いる。二人の話が重なる子を探そう。'));
        for(const k of other)if(v.links[k])btn(helper,'ig-ask',p[k]+'にも聞く　'+v.links[k],()=>jump({...game,call:k},false,false));
      }
      put(node('h3','','① 二着を予想して、複勝を薦めよう'));
      const horses=node('div','ig-grid'),hint=node('p','ig-tell','下見と得意なコースが重なる子は？　人気薄ほど高配当。');
      const choices=node('div','ig-actions'),a=node('div','ig-outlook');
      a.setAttribute('aria-live','polite');
      put(horses,hint,node('h3','','② マクラにもう一か所を任せよう'),choices,a);
      let pick=null,action=null;
      const order=v.runners.slice().sort((a,b)=>b.support-a.support);
      for(const [i,d] of order.entries()){
        const b=btn(horses,'ig-horse','',()=>{pick=d.id;update();});
        b.dataset.id=d.id;
        b.append(node('small','',i&&order[i-1].support===d.support?'同人気':(i+1)+'番人気'),dragon(d.id),node('b','',n[d.id]),node('span',d.fit?'ig-fit':'',d.fit?'得意':'普通'));
        set(b,false);
      }
      const plans=[];
      for(const to of other)for(const mode of ['shop','live']){
        const plan={to,mode},b=btn(choices,'ig-act','',()=>{action=plan;update();});
        b.dataset.action=to+'-'+mode;
        const bonus=to===v.event;
        const actionText=mode==='live'?'中継 ＋'+(bonus&&to==='pier'?10:4)+'人':bonus&&to==='stall'?'屋台 利益２倍':'屋台で上映';
        b.append(node('span','',p[to]+' '+v.live[to]+'人'+(bonus&&to==='flag'&&mode==='live'?'・応援旗':'')),node('b','',actionText),node('small',''));
        plans.push({plan,b});set(b,false);
      }
      function update(){
        for(const b of horses.children)set(b,b.dataset.id===pick);
        if(pick)hint.textContent=n[pick]+'　'+reason[pick]+'。';
        for(const {plan,b} of plans){
          set(b,action===plan);
          const info=b.lastChild;
          if(!pick){info.textContent=plan.mode==='live'?'大勢が同じ竜を買う':'食事の利益も入る';continue;}
          const q=G.outlook(v,{...plan,pick});
          info.textContent='的中 '+rate(q)+'・'+q.hit.fans+'人';
        }
        a.replaceChildren();
        if(!action||!pick){
          a.append(node('p','',!pick?'薦める竜を選ぶと、届け方ごとの倍率と次も来る人数がわかる。':'届け方を選ぶと、外した場合も比べられる。'));
          return;
        }
        const plan={...action,pick},q=G.outlook(v,plan);
        const left=other.find(k=>k!==plan.to);
        const line=node('div','ig-pred');
        for(const [label,data] of [['的中なら',q.hit],['外した時の下限',q.miss]]){
          const block=node('div');
          block.append(node('small','',label),node('b',data.fans>=target?'ig-safe':'',data.fans+'人'),node('span',data.cash>=cost?'ig-safe':'',money(data.cash)));
          line.append(block);
        }
        const votes=node('div','ig-votes'),legend=node('div','ig-legend');
        const tickets=total(q.stake),ours=q.stake[pick],first=q.stake[v.oracle];
        votes.setAttribute('aria-hidden','true');
        for(const [label,count] of [[n[pick],ours],[n[v.oracle],first],['ほか',tickets-ours-first]]){
          const bar=node('i');bar.style.flexGrow=String(count);votes.append(bar);
          legend.append(node('span','',label+' '+count+'票'));
        }
        a.append(node('b','',q.refund?'複勝は当たっても元返し':'複勝が当たれば '+rate(q)),votes,legend,
          node('small','ig-caption-next','今日を終えた時の約束と運営資金'),line,
          node('small','',p[left]+'の'+v.live[left]+'人のうち'+Math.floor(v.live[left]*.3)+'人が残る。'+(plan.mode==='shop'?'屋台 '+q.meals+'食で＋'+money(q.food)+'。':q.followers+'人が予想通りに買う。')));
        btn(a,'ig-send',p[v.at]+'で'+n[pick]+'を薦める',()=>{
          root.Sfx?.play('wingRush');return jump(G.send(game,plan),true);
        });
      }
      update();goal();help();
    }
    function closing(){
      const q=v.receipts.at(-1),count=total(v.fans),was=total(q.prior),book=game.turns.at(-1);
      band('営業終了',q.day,count,v.cash);
      box.firstChild.dataset.live=q.day+'日目　／　最終直線';
      const photo=node('div','ig-photo');
      photo.append(img('konron/spots/'+spots[q.at]+'.webp','ig-photo-bg'));
      for(const [label,id] of [['一着',q.oracle],['二着',q.second]]){
        const d=node('div');d.append(dragon(id),node('b','',label+'　'+n[id]));photo.append(d);
      }
      put(photo);
      const title=q.hit?'複勝的中　'+(q.odds>1?'約':'')+rate(q):'予想は'+n[q.pick]+'。届かなかった。';
      const bill=node('section','ig-bill');
      bill.append(node('strong','',title));
      const stats=node('div','ig-stats');
      stats.append(node('span','','次の約束　'+diff(count-was)+'人'),node('span','','収支　'+plus(q.net)));
      bill.append(stats);
      for(const k of sites){
        const row=node('div','ig-table'),tag=k===q.at?'予想会':k===q.to?(q.mode==='live'?'中継':'屋台'):'留守';
        row.append(node('span','',p[k]+'・'+tag),node('i','',q.people[k]+'人 → '+q.fans[k]+'人'));
        bill.append(row);
      }
      put(bill);
      const cheer={flag:'俺の旗、映った？　あの子が二番手に出たとこ、もう一度見せてくれよ！',pier:'船、一本遅らせてよかったよ。海の上からじゃ、あの追い上げは見えないもんな。',stall:'鍋の火、止めといてよかったよ。もうね、二着の子に夢中でさ！'};
      const message=q.hit?(q.odds>=1.4?cheer[q.at]:
        q.refund?'当てたのに、払戻は買った分だけか。みんな当たりの二頭に集中したんだね。':'当たったよ！　でも、これだけみんなが買うと、あまり増えないね。'):
        n[q.second]+'だったか。'+reason[q.second]+'、次は見逃さないぞ。';
      const voicebox=node('div','ig-lead');voicebox.append(face(cast[q.at]),node('span','',message));put(voicebox);
      const ticket=c=>(c.kind==='win'?'単勝':'複勝')+'・'+n[c.id];
      const compare=more('セレスティアの千コイン　→　'+q.bet.paid.toLocaleString('ja-JP')+'コイン');
      compare.firstChild.append(node('small','ig-chosen',ticket(q.bet)+'を購入　／　もし全員が真似したら？'));
      compare.classList.add('ig-hand');
      const answer=node('div','ig-lead');
      const words=q.bet.kind==='win'?'複勝の列、見た？　当たる子にあれだけ集まるなら、わたしは単勝にするよ。':
        q.bet.id===q.oracle?'わたしが言った一着、単勝も複勝も当たるよね。ほら、同じ子でもこんなに違うよ。':q.hit?'ふふっ。ミミちゃんとおそろい。あの子の二着が視えてても、買うのはみんなの票を見てからだよ。':'あの子の二着は視えてたの。ね、ミミちゃん。こっちの子を買った人、少なかったでしょ。';
      answer.append(face('celestia'),node('span','',words));compare.append(answer);
      compare.append(node('p','','締切の直前、彼女は千コインを一枚だけ賭けた。ほかを選んだら？　自分の一票で変わる分まで入れた払戻。'));
      for(const c of q.options){
        const row=node('div','ig-table');
        row.append(node('span','',ticket(c)+(c===q.bet?'　購入':'')),node('b',c===q.bet?'ig-safe':'',c.paid.toLocaleString('ja-JP')+'コイン'));
        compare.append(row);
      }
      const wave=node('div','ig-wave');
      compare.append(wave);
      wave.append(node('b','','彼女の一枚を先に記事にしたら？'),
        node('p','',ticket(q.bet)+'を読者が一斉に買う。セレスティアは、動いた票を見て最後に一枚だけ選び直す。'));
      const range=node('input');
      range.type='range';range.min=0;range.max=100;range.value=0;range.step=1;
      range.setAttribute('aria-label','彼女の買い方を真似する票の割合');
      const rateLabel=node('div'),buttons=node('div','ig-rates'),out=node('div','ig-sim');
      out.setAttribute('aria-live','polite');
      wave.append(rateLabel,range,buttons,out);
      const move=val=>{
        range.value=val;
        const offer=G.follow(q,val);
        for(const b of buttons.children)set(b,Number(b.dataset.pct)===val);
        rateLabel.textContent='記事に従う票　'+offer.portion+' / '+offer.tickets+'票';
        out.replaceChildren();
        for(const [key,value] of [['彼女の一枚',ticket(offer.bet)],['千コインが',offer.bet.paid.toLocaleString('ja-JP')+'コインに'],['島の収支',plus(offer.net)]]){
          const row=node('div','ig-table');row.append(node('span','',key),node('b','',value));out.append(row);
        }
        out.append(node('p','',val===0?'実際の購入。記事に従う割合を変えてみよう。':
          val===100?'どの当たりも元返し。全員に返したら、屋台の利益だけでは開催費に届かない。':
          offer.bet.paid===1000?'彼女の利益が消えた。島の収支はどうなった？':
          ticket(offer.bet)!==ticket(q.bet)?'買い目を替えた！　こちらの当たり券にまだ利益がある。':'同じ券を選んだ。彼女の払戻はどう変わった？'));
      };
      for(const val of [0,25,50,75,100]){
        const b=btn(buttons,'',val+'%',()=>move(val));b.dataset.pct=val;
      }
      range.oninput=()=>move(Number(range.value));move(0);
      wave.append(node('small','','帳簿の写しで比較。竜券の総額も食事の注文も固定。実際の結果は変わらない。'));
      const inspect=more('同じ予想で、届け方を変えていたら？');
      inspect.append(node('p','',p[q.to]+'にマクラが行った場合。竜の走りと、ミミの予想会は同じ。'));
      for(const mode of ['shop','live']){
        const trial={...game,turns:[...game.turns.slice(0,-1),{...book,mode}]};
        const last=G.ledger(trial).receipts.at(-1);
        inspect.append(node('p','', (mode===q.mode?'選択　':'比較　')+(mode==='live'?'中継':'屋台')+'　'+n[q.pick]+'に'+last.stake[q.pick]+'票'+(q.hit?'　'+rate(last):'')+'\n次の約束 '+total(last.fans)+'人　収支 '+plus(last.net)));
      }
      inspect.append(node('p','','単勝 '+money(q.winPool.sales)+' のうち払戻 '+money(q.winPool.payout)+'。複勝 '+money(q.pool.sales)+' のうち払戻 '+money(q.pool.payout)+'。屋台の利益 '+money(q.food)+'。開催と人手に '+money(q.fee)+'コイン。'));
      if(!v.done){
        btn(box,'ig-send',(q.day+1)+'日目の島へ',()=>jump(game));goal();return;
      }
      const done=node('div','ig-finish');
      const held=count>=target,moneyOk=v.cash>=cost;
      done.append(node('b','',v.success?'次の開催が決まった！':held?'人は戻った。開催費が足りない。':moneyOk?'開催費は残った。もう少し客がほしい。':'三日間の営業を終えた。'),
        node('p','',count+' / '+target+'人　　'+money(v.cash)+' / '+money(cost)+'コイン'));
      const highest=sites.slice().sort((a,b)=>v.fans[b]-v.fans[a])[0];
      if(opt.finish)done.append(node('p','',p[highest]+'に'+v.fans[highest]+'人。'+(v.success?'ここの人が、公開練習の撮影も手伝ってくれる。':'残ってくれた人に、次に観たい走りを聞いてみよう。')));
      if(!v.success){
        // 既に見た決着だけを使い、実際に別の結果になった手を一つ挙げる。
        const examples=[];
        for(const [i,turn] of game.turns.entries()){
          for(const to of sites.filter(k=>k!==turn.at))for(const mode of ['live','shop']){
            if(mode===turn.mode&&to===turn.to)continue;
            const turns=game.turns.map((t,j)=>i===j?{...t,to,mode}:t);
            const alt=G.ledger({...game,turns});
            if(alt.success)examples.push((i+1)+'日目、'+p[to]+'で'+(mode==='live'?'中継':'屋台')+'に変えるだけで、'+total(alt.fans)+'人と'+money(alt.cash)+'コインが残った。');
          }
        }
        done.append(node('p','',examples[0]||(!v.used&&sites.some(k=>game.links[k])?'使わなかった取材のお願い。二か所で評判になった子を探してみよう。':'同じ三日間なら、竜の走りと催しは同じ。最初の予想から変えてみよう。')));
      }
      put(done);
      if(opt.finish)btn(box,'ig-send','次の取材へ進む',()=>opt.finish(v.success?highest:null));
      const again=node('div','ig-again');put(again);
      btn(again,'ig-ask','同じ三日間で再挑戦',()=>jump(G.start(game.seed,game.links)));
      btn(again,'ig-ask','新しい日程で遊ぶ',()=>jump(G.start(opt.seed(),game.links)));
      const log=more('三日分の記録　／　開催番号 '+game.seed);
      for(const x of v.receipts)log.append(node('p','',x.day+'日目　'+p[x.at]+'で'+n[x.pick]+(x.hit?' 的中':' 外れ')+'　'+p[x.to]+(x.mode==='live'?'で中継':'の屋台')+'\n'+total(x.fans)+'人　'+money(x.cash)+'コイン'));
    }
  }
  root.ShinganIslandUI={render};
})(globalThis);
