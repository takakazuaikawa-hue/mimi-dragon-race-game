// 第五話の「遊び方」。その場にある操作を探す。遊びの答えや決定を代行しない。
// 報酬・成績・解禁のデータはここに複製しない。寄り道は画面と同じボタンから入る。
(function(root){
  'use strict';
  let marked,dispose;
  function clear(){
    if(marked)marked.classList.remove('srg-found');
    marked=null;
    dispose?.abort();dispose=null;
  }
  function pointTo(item){
    if(!item?.isConnected)return;
    clear();
    for(let ancestor=item;ancestor;ancestor=ancestor.parentElement){
      if(ancestor.tagName==='DETAILS')ancestor.open=true;
    }
    const focus=item.matches('button:not(:disabled),input,a,[tabindex],summary')?item:
      item.querySelector('button:not(:disabled),input,a,[tabindex],summary');
    if(focus&&!item.contains(document.activeElement))focus.focus({preventScroll:true});
    else if(!focus){if(!item.hasAttribute('tabindex'))item.tabIndex=-1;item.focus({preventScroll:true});}
    item.scrollIntoView({block:'center',inline:'nearest'});
    marked=item;marked.classList.add('srg-found');
    dispose=new AbortController();
    for(const type of ['pointerdown','keydown'])document.addEventListener(type,clear,{capture:true,signal:dispose.signal});
  }
  function open(ui,s,m,step,title,source){
    const {app,el}=ui;
    if(!app.isConnected||document.querySelector('dialog.srg-menu[open]'))return;
    clear();
    const dlg=el('dialog','srg-menu'),head=el('header'),list=el('div','srg-list');
    const cross=el('button','srg-close','×');
    cross.type='button';cross.setAttribute('aria-label','閉じる');
    const who=el('div');
    who.append(el('small','',title),el('h2','','何をしたい？'));
    head.append(who,cross);dlg.append(head,list);
    dlg.setAttribute('aria-label',title+'　遊び方と行き先');
    dlg.onclose=()=>dlg.remove();
    cross.onclick=()=>dlg.close();
    dlg.onclick=e=>{
      if(e.target!==dlg)return;
      const r=dlg.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();
    };
    const find=selector=>typeof selector==='string'?app.querySelector(selector):selector;
    const family=selector=>find(selector)?.parentElement;
    const words=target=>find(target)?.textContent.trim().replace(/\s+/g,' ');
    const primary=[...app.querySelectorAll('button.sf-primary')].find(x=>x.offsetWidth&&!x.disabled);
    const back=re=>[...app.querySelectorAll('button.sf-back')].find(x=>!x.closest('.fi-out')&&re.test(words(x)));
    let group=list;
    const row=(selector,label,note,action)=>{
      const target=find(selector);
      if(!target||target.disabled||target.hidden)return;
      if(!target.getClientRects().length&&!target.closest('details:not([open])'))return;
      const b=el('button','srg-row'),copy=el('span');
      b.type='button';
      b.dataset.act=action?'visit':'show';
      copy.append(el('b','',label||words(target)));
      if(note)copy.append(el('small','',note));
      const end=el('span','srg-end',action?'開く ›':'ここへ ›');
      b.append(copy,end);
      b.onclick=()=>{
        dlg.close();
        if(!target.isConnected)return;
        if(action)action(target);
        else pointTo(target);
      };
      group.append(b);return b;
    };
    // 「開く」は移動かプレビューだけ。発行、提出、撮影、取材相手の決定は本人が行う。
    const enter=(selector,label,note)=>row(selector,label,note,b=>b.click());
    const pin=(id,label)=>{
      const link=find('.sa-pin[data-id="'+id+'"]');
      const choice=row(link,label,'',b=>{
        b.click();
        const gate=find('.sa-depart');
        const again=find('.sa-post .ro-again');
        pointTo(id==='rondo'&&again?.textContent.includes('遺跡')?again:gate);
      });
      if(!choice)return;
      const portrait=link.querySelector('.sa-round')?.cloneNode(true);
      if(portrait){portrait.setAttribute('aria-hidden','true');choice.prepend(portrait);}
      choice.classList.add('srg-place');
      choice.dataset.id=id;
    };
    const primaryRow=(note,label)=>row(primary,label||words(primary),note);
    const crew=m.scouted.length;
    if(step==='atlas'){
      const missing=!m.scouted.includes('poro');
      const child=missing&&poroNextVisit();
      enter('.sa-onward',words('.sa-onward b'),child?child.lead:'本編の続きへ');
      enter('.sa-last','あの日の八着を見たい','二人で撮った火竜杯の最後を再生');
      row('.sa-program','大レースまでの道のりを見たい','仲間、会場、取材、神兎。見たいところを押すと、この先の支度がわかる');
      if(crew)row('.sa-sky','誘った竜にもう一度会いたい','地図の下、飛んでいる仲間に触れて取材先を選ぶ');
      const locations=el('div','srg-places');list.append(locations);group=locations;
      if(crew===8&&!find('.sa-pin.sa-main[data-id="stable"]'))pin('stable','八頭の竜舎');
      if(!find('.sa-pin.sa-main[data-id="arena"]'))pin('arena','開催の条件');
      pin('rondo','遺跡を探検');
      pin('cast','マクラと中継');
      pin('inn','夜市で上映');
      pin('sea',m.walk.name?'二人の散歩':'一緒に散歩');
      pin('notes','ミズの手帖');
      group=list;
      row(family('.ss-town'),'海・陸・空の席を見たい');
      row('.sf-details','勝負の約束を確かめたい');
    }else if(step==='coast'){
      if(crew===8)primaryRow('八頭の写真、コースづくり、決戦の中継へ');
      else if(!m.scouted.includes('poro')){
        row('.sj-pin[data-id="poro"]','小さな竜を探したい','地図の真ん中。まずこの子を相棒に',b=>{b.click();pointTo(find('.sj-peek .sf-primary')||find('.sj-peek'));});
      }else{
        row('.sj-map','まだ会っていない子を探す','チェックのない竜を押すと、会える場所と得意な技が出る');
        row('.sj-leave',null,'草で姿を隠し、振り向いたらひと休み。青いカメラは撮影のチャンス');
        row('.sj-path','次の探索に技を借りたい','仲間が覚えた技を比べて次の一頭へ');
      }
      enter('.field-link','撮ったしぐさを見たい','写真帳から、もう一度会いにいける');
      row('.am-offer','島の人を客席へ呼びたい','紙飛行機に招待状を乗せよう');
    }else if(step==='welcome'){
      row('.kw-enter','レース場をつくりたい','海岸から火山を越えて峡谷へ');
      row('.sj-friends','本番でこの子を追いたい','好きな竜を押して、最初に映す子を決められる');
      enter('.pd-enter','ポロと八頭の記念写真を撮りたい','竜舎の庭で、空からみんなを呼びに行く');
    }else if(step==='works'){
      if(find('.kw-flight')){
        primaryRow('次は島の人を招く公開練習へ');
        enter('.kw-flight','自分で通した道を飛びたい','ポロと海から峡谷まで。鈴を鳴らして記録に挑戦');
        enter('.kw-print','走る竜を島の人に知らせたい','観戦案内を刷って、島の人の返信を読む');
        enter('.sb-open','八頭の走りを読んでみたい','海・陸・空で一頭ずつ。何頭追い抜ける？');
        row('.kw-again','もう少し道を変えたい','海・陸・空から直したい区間を選んで引き直す');
      }else{
        row('.kw-map','道幅が足りない','番号を横へ動かす。赤いところを避けて下から上へ線を描いてもいい');
        row('.kw-tool','道具で通れる場所を増やしたい','道具を選んでから、使いたい番号を押す');
        row(family('.kw-subject'),'この子の見せ場をつくりたい','竜の顔を押すと、どんな道が得意かわかる');
        row('.kw-haul','工事を手伝ってほしい','ポロと運んで道具を増やす。島の人の案は緑の＋から');
        enter('.kw-probe','つくっている道を飛びたい','開通前でもポロと試せる');
        primaryRow('下見で見えた走りと客席を確かめて、開通を決める');
      }
    }else if(step==='town'){
      row('.sr-choice','どの町を取材しよう？','町を選んで写真を一枚。別の町にも取材に行ける');
      row('.sj-followup','読者のお願いに応えたい','依頼の一頭から撮影に入る');
      row(back(/場|道/),'会場に戻りたい');
    }else if(step==='dispatch'){
      row(family('.sj-cast'),'追う子を変えたい','撮影場所を替えると、出番のある竜も替わる');
      primaryRow('追いつく瞬間に撮影。二頭の鼻先が目印');
      if(find('.sj-pair-row'))row('.sj-pair-row','もう一人に誰を撮ってもらう？','撮りたい子を押す。二人とも同じ瞬間にシャッターを切れる');
      else row('.sj-invite','別の竜も一緒に撮りたい','現地の人のカメラを借りる');
      enter('.sa-media','生中継したい','マクラの手伝いをすると、同じ取材先に戻れる');
      row('.sj-live','生中継を切り替えたい','この町で一度、写真の反響が３倍に');
      row('.sj-envelope','自分の記事も届けたい','以前の投稿や実際に追った竜の記録から選ぶ');
      row(back(/ほかの催し/),'別の町へ行きたい','今の町の写真は残る');
    }else if(step==='contact'||step==='desk'){
      row('.sj-print-play,.sj-watch-film','もう一度、走りを見たい','撮ったときの動きや読者の一枚を見返す');
      primaryRow(step==='desk'?'撮れた走りをヒントに夜と明け方の練習へ':'いまの一枚を読者に届けて練習へ');
      row(back(/撮り直/),'撮り直したい','次の一枚を残すまで前の写真は残る');
      row('.sj-return-town,.sj-followup','ほかの依頼を探したい','一緒に走る竜を増やそう');
      row('.sj-wire','写真の届け先を変えたい');
    }else if(step==='studio'){
      row('.sj-routes','赤い旗をもっと増やしたい','競り合いが増えると席が立つ。区間を二度押して集中練習もできる');
      row(family('.sj-cast'),'別の竜と走りたい','練習する子を選ぶと、得意な区間と苦手な区間を比べられる');
      row('.sj-history','前に試した組み合わせに戻したい','二本の旗と、その時に立った席を見比べる');
      enter('.sj-recording','練習前の映像を見たい','ミズの手帖と、撮った瞬間を見直す');
      row(back(/ほかの催し/),'別の町でも取材したい','練習の途中でも、置いた旗は町に残る');
    }else if(step==='trialDesk'||step==='issue'){
      row('.sj-watch-film,.sj-print-row','練習でどう変わった？','同じ区間で練習前と今を見比べる');
      row(family('.sj-watch-key'),'マクラに見せ場を伝えたい','区間を押すと映像が切り替わる。好きな走りに印をつけよう');
      enter('.sb-open','練習後の八頭でもう一度','海・陸・空の応援リレーで何頭追い抜ける？');
      row(back(/手帖/),'手帖へ戻りたい','ここで試した記録は残る');
      primaryRow(step==='issue'?'島の人が竜舎で待っている':'本番でここにカメラを向けてもらえる');
    }else if(step==='vow'){
      row(family('.sa-candidate'),'霧のコーナーに強い子を探したい','一頭を押さえ、隣で候補を見比べる。ミミの手持ちは使わない');
      row('.sa-pin-runner','二頭を並べて比べたい','今の子を残して、もう一頭を選ぶ');
      row('.sr-try','神眼の一枚と払戻を比べたい','同じ千コインで、どの組がどれだけ増える？');
      row('.sr-trace-tabs','号外の届け方でどう変わる？','上映と中継を切り替えると、票と配当の幅が動く');
      enter('.sa-borrow','八頭を上映したい','サケの屋台にお客を呼んで、映写機を借りる');
      primaryRow(!s.topic?'旗の人に勧める一頭。あとで見直せる':!s.byline?'ここで選んだ人も号外の読者になる':'席に着く前なら、届け方も本命も選び直せる');
    }else if(step==='tavern'){
      row(family('.sa-party'),'どの回にお客さんが来る？',s.encore?'顔を押すと来られる回と、見たい竜が光る':'顔を押すと見たい二頭が光る。どちらか映れば一組来店');
      row(family('.sa-reel'),'三本で六組を呼びたい','映像を選ぶと、来てくれるお客さんが光る');
      row(family('.sa-slot:enabled'),'上映の順番を変えたい','上映枠を二つ押して入れ替える');
      row(back(/号外/),'並べた三本を残して戻りたい');
    }else if(step==='tide'){
      row('.sa-album','あの場所の写真を選ぶ','左右にめくって、二人で行った場所をもう一度');
      row('.sa-enclose','紀行に一枚添えたい','気が変わったら、ここで差し替えられる');
      enter(back(/ほかの場所/),'ほかの場所へ散歩に出る','セレスティアと島めぐりへ');
      enter(primary);
    }else if(step==='scrap'){
      enter('.sa-watch','走りを見返したい','実際に予想したレースを手帖から再生');
      row('.sa-find-runner','手帖の竜に会いたい','記録したときの竜を、次の取材へ');
      row('.sa-record','マクラと映像を撮りたい','自分が予想したコースで二頭を追いかける');
      enter(back(/いつものレースへ/),'予想を残したい','いつものレースで自分の読みを手帖へ');
    }else if(step==='supper'){
      row('.secondary','お客さんと映像を見たい','竜を選んで、走りをもう一度');
      row(back(/おかわり/),'三連写で決定的な一枚を撮りたい','もう一度、来られる回に合わせて六組を呼べば連写器が手に入る');
      primaryRow();
    }else if(step==='rush'||step==='cut'||step==='posted'){
      row('.s5-choices > summary','自分の予想した一戦で撮りたい','手帖に残る竜から録画を選ぶ');
      row('.s5-keep','途中で戻った映像は？','撮り終えた一本を見直せる。撮影中は「中継席へ」で戻れる');
      row('.s5-play','逆転したのはどこ？','映像の「見直す」で同じ一戦を見られる');
      row('.s5-share','マイクを借りたい','三本のうち一本を選んで相手に届ける');
      primaryRow(step==='rush'?'二頭のうち、先に来るのはどっち？　注目したい映像を三本撮る':'届いた返事を取材に持っていける');
      row(back(/撮影に戻/),'撮影の続きに戻りたい');
    }
    if(!list.childElementCount&&primary)primaryRow();
    if(!list.childElementCount)row(back(/戻|見る/));
    const ways=el('footer');group=ways;
    if(s.atlas&&step!=='atlas')enter('.sa-back','５話の地図に戻る','本編と、島の人からの依頼');
    row('.fi-out summary','いつもの島へ出かける','レース、島めぐり、Pyogram。何走しても間に合う',b=>{
      b.parentElement.open=true;pointTo(b.parentElement);
    });
    if(ways.childElementCount)dlg.append(ways);
    document.body.append(dlg);
    dlg.showModal();
    dlg.oncancel=()=>source?.focus({preventScroll:true});
  }
  root.ShinganGuide={open};
})(window);
