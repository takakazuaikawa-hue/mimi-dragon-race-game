// The island is explored through the existing, gated map. No race or wallet writes.
(function () {
  "use strict";
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const stories = window.IslandDiscoveryStories;
  function availableParty() { return ['solo','sake','sumika','mizu','poro'].filter(id=>id==='solo'||id==='poro'?(id==='solo'||typeof poroFound==='function'&&poroFound()):typeof advisorMet==='function'&&advisorMet(id)); }
  function companion() { const id=state.player.discoveryCompanion;return availableParty().includes(id)?id:'solo'; }
  window.islandDiscoveryCompanion=()=>state.player.discoveryCompanion&&availableParty().includes(state.player.discoveryCompanion)?state.player.discoveryCompanion:null;
  function context() {
    return { enabled: typeof IslandDiscovery !== "undefined" && typeof chapterRead === "function" && chapterRead("3") && konronMapUnlocked(),
      openSpots: Object.keys(KONRON_SPOTS).filter(id => _kmSpotOpen(KONRON_SPOTS[id]) && _kmHiddenQuiet(id)),
      spotUnlockAt:Object.fromEntries(Object.entries(KONRON_SPOTS).map(([id,s])=>[id,KM_TIER_AT[s.tier]||0])),
      currentSpotId: state.ui.screen === "konron_map" ? _kmSpot : null,
      dragonLevel: ((state.player.island || {}).lv || {}).dragon || 0, companionId:companion(),availableCompanions:availableParty() };
  }
  function view() { return IslandDiscovery.getView(state.player.islandDiscovery, context()); }
  window.islandDiscoveryHasClues = () => context().enabled && view().cases.some(c => !c.finding && (!c.continuationGate||preparation(c)));
  window.discoveryRoute=()=>{
    if(!context().enabled)return;
    const pages=view().cases,found=pages.filter(c=>c.finding).length,seeking=pages.length-found;
    const counts=[seeking?"調査中 "+seeking+"件":"",found?"発見 "+found+"件":""].filter(Boolean);
    const detail=counts.length?counts.join("　")+(seeking?"　手掛かりをつなぐ":"　町の返事を読む"):"島で気になるものを探す";
    return {name:"調査の手帖",detail,icon:"search",go:()=>renderIslandDiscovery()};
  };
  // 読者が見た一つ目の手掛かりから話を始める。田の水路から開く二つの取材も分けておく。
  const letters={
    water_jars:["青い札、どこから？","水甕の札ですよね！　お店の人が、田んぼの上から来るって。"],
    water_fork:["水、どこに届くの？","木の下に隠れちゃいました。あの先のお店で聞いてみます？"],
    dragon_carry:["お魚、誰の分？","また一匹くわえましたっ。崖の上からなら、行き先が見えるかも！"],
    wind_return:["あの翼竜、また来た？","はいっ。今度は飛び立つところから見たいです。"],
    rest_ledger:["お休みの日はどこ？","お水が近くて、雨が降ったらすぐ高いところへ……。田んぼの奥はどうでしょう？"],
    cloth_marks:["あの布の舟、何？","『満ちるまで待つ』って書いてあって……。浜に同じ印、ありませんかね。"],
    gate_seaward:["岩の四本線、何の跡？","下のほうだけつるつるでした。古い布にも、この印があったりして。"],
    vinegar_crates:["果実酢、もう買える？","中身はできてるんですけど、瓶が……。船、着きましたかね？"],
    return_cargo:["空き瓶、誰の？","まだ誰も取りに来ないんです。お酢を作ってるところで聞いてみましょうか。"],
    trace_toes:["あの爪あと、誰の？","爪先、ぜんぶ風上を向いてたんです。あの櫓から見てみませんか？"],
    trace_quill:["あの影、降りた？","途中で見失っちゃって。水際に、足跡が残ってたりしませんかね。"],
    ring_rubbing:["輪の絵、続きある？","波のところ、絵に写してきました。港でこの絵、見せてみますっ。"],
    ring_mending:["あの指輪、見つけた？","網を直す人が、はめてました！　古い絵に同じ輪があるか、調べてみませんか？"],
    neko_sleep:["今日も三段目？","そうなんです。雨の日まで、同じ段に。坂の上から見てみましょうか？"],
    ashiyu_pipe:["お湯の行き先、どこ？","石の下にもぐっちゃいました。坂の下まで追いかけてみたいですっ。"],
    bell_ennichi:["鐘、海でも聞こえる？","屋台でははっきり聞こえましたよ。港まで競走、しませんかっ？"],
    bell_harbor:["霧の日の鐘、何回？","沖の明かりに見とれてて……。町でも数えてみますねっ。"],
    mango_box:["東三って、なに？","箱に付いてた印ですっ。果樹園のどこかにも、同じ印があるかも。"],
    mango_stones:["黒い石、東だけ？","はいっ。あの木の実、どのお店に届くんでしょう。箱を見せてもらいませんか？"],
    card_kissaten:["火山の絵、どこから？","十七枚とも、山の形が同じなんです。桟橋の端からなら、どうでしょう？"],
    card_pier:["椅子の跡、誰の？","朝早く、絵を描きに来る人がいるんですって。湾の喫茶店で聞いてみませんか？"],
    nabe_empty:["今朝も空っぽ？","はいっ。舐めたみたいに、ぴっかぴかで。竜舎の裏にも行ってみたいです。"],
    old_fence:["夜のお散歩、どこへ？","屋台の大将なら、夜遅くまで起きてますよね。会いに行きませんか？"]
  };
  window.discoveryInvitation=()=>{
    const here=context();
    if(!here.enabled)return;
    const pages=view().cases.filter(c=>!c.finding&&c.evidence.length===1&&
      c.lead&&here.openSpots.includes(c.lead.spotId)&&letters[c.evidence[0].id]);
    if(!pages.length)return;
    const c=pages[(state.player.completedRaces||0)%pages.length];
    const {spotId,observeId}=c.lead, name=KONRON_SPOTS[spotId].name;
    const [question,text]=observeId==="rest_ledger"?["あぜ道、竜も通る？","柵がなくて、足跡が続いてたんです。お世話してる方に聞きたいな。"]:letters[c.evidence[0].id];
    return {who:"紀行の読者",question,text,
      name:name+"で続きを調べる",go:()=>{
        if(!context().openSpots.includes(spotId)){renderIslandDiscovery(c.id);return;}
        window.JourneyLinks?.remember("discovery",c.id);
        kmGotoSpot(spotId,{observeId,deferGift:true});
      }};
  };
  function commit(next) {
    const before=state.player.islandDiscovery;
    if (JSON.stringify(next) === JSON.stringify(before)) return true;
    state.player.islandDiscovery=next;
    if (saveGame()===false) {
      if(before)state.player.islandDiscovery=before;else delete state.player.islandDiscovery;
      if(typeof _kmToast==="function")_kmToast("手帖を保存できません。空き容量を確認してください。");
      return false;
    }
    refreshEntries();
    return true;
  }
  function help() {
    showInfoPopup("調査の手帖","<p>「見に行く」で気になる写真を選ぶと、その場所の手掛かりを探せます。</p><p>見つけたものは「調査中」へ。二つそろったら予想を立てて現地で試せます。外れても手掛かりは残ります。</p><p>「発見」から町の人に提案してみませんか？　スマホがあれば、ピヨグラムで返事を読めます。</p>");
  }
  const noteButton = (label, cls, action) => { const b = document.createElement("button"); b.className = cls; b.textContent = label; b.onclick = action; return b; };
  // 同行の顔の枠（ひとり＝空の枠に足あと・顧問＝立ち絵の顔・ポロ＝肉球）。記号は gi() の線アイコン
  const _G = n => (typeof gi === 'function' && n) ? gi(n) : '';
  function partyAv(id){ if(id==='solo')return `<span class="id-party-av is-empty">${_G('footprints')}</span>`; if(['sake','mizu','sumika'].includes(id))return `<span class="id-party-av"><img src="images/cast/stand/${id}.webp" alt=""></span>`; return `<span class="id-party-av">${_G(id==='poro'?'paw':'user')}</span>`; }
  function party(host,local,selectedPage){
    if(!stories)return;
    const tour=typeof kmTourChoice==='function'?kmTourChoice():null;
    // 散歩相手は場所の写真のそばで選ぶ。ここで頼むのは、手掛かりについての相談だけ。
    const walk=typeof kmTourChoice==="function";
    const who=companion();
    const d=document.createElement('details');
    d.className='id-party';
    const lead=who==="solo"?"手掛かりを相談する":stories.companions[who].short+"と調べる";
    d.innerHTML=`<summary>${partyAv(who)}${esc(lead)}<small>${who==="solo"?"相手を選ぶ":"相手を変える"}</small></summary>`;
    const hint=document.createElement("p");
    hint.className="id-party-note";
    hint.textContent="調べものの間だけ。散歩の相手はそのままです。";
    d.append(hint);
    for(const id of availableParty()) {
      const c=stories.companions[id];
      const b=noteButton("", "id-party-choice"+(who===id?" selected":""),()=>{
        if(walk&&!state.player.tourCompanion)state.player.tourCompanion=tour;
        const talk=state.ui._discoveryTalk;
        state.player.discoveryCompanion=id;
        state.ui._discoveryTalk=local&&talk&&talk.stage==="clue"&&talk.spotId===_kmSpot ? {...talk,companionId:id} : null;
        saveGame();
        if(local)_kmRenderPanel();else renderIslandDiscovery(selectedPage);
        const voice=document.querySelector(local?".id-local .id-consult":".id-case .id-consult");
        if(voice){
          voice.open=true;
          voice.scrollIntoView({block:"center"});
          voice.querySelector("summary").focus({preventScroll:true});
        }
      });
      b.dataset.companion=id;
      b.innerHTML=`${partyAv(id)}<b>${esc(id==="solo"?"自分で調べる":c.name)}</b><span>${esc(id==="solo"?"まずは、ミミの目で。":c.intro)}</span>`;
      d.append(b);
    }
    host.append(d);
  }
  function talkHTML(caseId,stage,withId,observationId,known){
    if(!stories)return '';
    const id=withId||companion(),lines=stories.dialogue(caseId,stage,id,observationId,known);if(!lines.length)return '';
    return '<div class="id-talk" aria-label="一緒にめぐる会話">'+lines.map(l=>{const name=l.s==='mimi'?'ミミ':l.s==='narrator'?'':stories.companions[l.s]?.short||'';const src=l.s==='mimi'?outfitImg(currentOutfitId(),'default'):['sake','mizu','sumika'].includes(l.s)?'images/cast/stand/'+l.s+'.webp':null;return `<div class="id-talk-line">${src?`<span class="id-talk-avatar"><img src="${esc(src)}" alt="${esc(name)}"></span>`:''}<p>${name?`<b>${esc(name)}</b>`:''}<span>${esc(l.t)}</span></p></div>`;}).join('')+'</div>';
  }
  function consultation(c,id){
    if(!stories||!c?.evidence.some(e=>e.id===id))return null;
    const who=companion();
    const d=document.createElement("details");
    d.className="id-consult";
    const call=who==="solo"?"ミミのメモを読む":who==="poro"?"ポロはどこを見てる？":stories.companions[who].short+"に見せる";
    d.innerHTML="<summary>"+esc(call)+"</summary>"+talkHTML(c.id,'clue',who,id,c.evidence.map(e=>e.id));
    return d;
  }
  function setTalk(caseId,stage,spotId,observationId){state.ui._discoveryTalk={caseId,stage,spotId,companionId:companion(),observationId};}
  // 観察したコマをそのまま予想にする。手帖での選択肢の並びとは独立。
  function watchWind(section,c){
    const frames=c.inspection.frames, methods=['gust','lull','distance'];
    const notice=state.player.islandDiscovery?.notice;
    const last=notice?.type==='inspection' && notice.id===c.id ? methods.indexOf(notice.methodId) : -1;
    const choices=Array.from(section.querySelectorAll('.id-method'));
    section.classList.add('id-wind');
    section.innerHTML='<small>風見の櫓　／　セラムの観察</small><h3>翼が開くのは、どの瞬間？</h3>';
    const picture=noteButton('', 'id-wind-view',()=>show((index+1)%frames.length));
    picture.setAttribute('aria-label','次のコマを見る');
    picture.innerHTML='<img src="images/story/late/seram_flags.webp" alt=""><span>次のコマ ›</span>';
    picture.querySelector('img').onerror=()=>{picture.hidden=true;};
    const strip=document.createElement('div'),caption=document.createElement('p');
    strip.className='id-wind-frames';strip.setAttribute('role','group');
    strip.setAttribute('aria-label','風を見比べる');
    caption.setAttribute('aria-live','polite');
    let index=last<0?0:last;
    function show(i){
      index=i;
      picture.style.setProperty('--shot',String(i));
      const hint=section.querySelector('.id-refutation');
      if(hint)hint.hidden=i!==last;
      caption.textContent=frames[i][1];
      Array.from(strip.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      section.querySelectorAll('.id-method').forEach(b=>{
        b.hidden=b.dataset.method!==methods[i];
        if(!b.hidden){
          b.textContent=i===last?'この時は、まだ飛ばない':frames[i][0]+'　ここで飛ぶ！';
          b.disabled=i===last;
        }
      });
    }
    frames.forEach(([heading],i)=>{
      const frame=noteButton(heading+' '+['→','↓','←'][i],'id-tool-choice',()=>show(i));
      frame.dataset.windFrame=String(i); strip.appendChild(frame);
    });
    section.append(picture,strip,caption);
    if(last>=0){
      const hint=document.createElement('p');hint.className='id-refutation';hint.setAttribute('role','status');
      hint.textContent=last===0?'西風が強くても、爪は木をつかんだまま。':'凪で浮いたのは、片方の前足だけ。';
      section.append(hint);
    }
    section.append(...choices);
    show(index);
  }
  function appendPractice(host,c){
    const p=c.practice,joined=p.lastAction==='thread',box=document.createElement('section');box.className='id-practice';box.dataset.case=c.id;
    box.innerHTML='<small>サヨの仕事台・練習用の環と糸</small><h3>'+esc(p.prompt)+'</h3><p>左の糸を、環のどこへ渡す？ ドラッグか下のボタンで試せます。</p>'+`<div class="id-workbench ${joined?'joined':p.lastAction==='hang'?'slipped':''}"><svg viewBox="0 0 320 180" aria-label="${joined?'環を通った糸が、左右の網目をつないだ':'離れた網目と、中央の環'}" role="img"><path class="id-net" d="M10 26L64 150M10 80L44 158M10 135L80 26M28 26L84 155M2 54L82 54M2 98L84 98M2 142L82 142M244 26L306 158M280 26L320 116M244 153L310 26M242 54L320 54M242 98L320 98M242 142L320 142"/><circle cx="160" cy="90" r="43" class="id-ring"/><path class="id-loose-thread" d="M38 98Q70 57 98 98M224 98Q245 140 279 98"/><path class="id-joined-thread" d="M38 98Q87 68 126 90Q160 112 194 90Q232 64 279 98"/><path class="id-slipped-thread" d="M50 98Q90 22 158 37Q206 37 202 120Q210 152 236 158"/></svg><button class="id-tool-hole" data-tool-target="thread" aria-label="環の内側へ糸を通す">内側</button><button class="id-tool-rim" data-tool-target="hang" aria-label="環の外側へ糸を巻く">外側</button><button class="id-thread" aria-label="試す糸・ドラッグで環へ運べます">糸</button></div>`;
    const act=id=>{if(!commit(IslandDiscovery.tryTool(state.player.islandDiscovery,c.id,id,context())))return;setTalk(c.id,id==='thread'?'practice_join':'practice_slip',p.spotId);_kmRenderPanel();document.querySelector('.id-practice')?.scrollIntoView({block:'start'});};
    box.querySelectorAll('[data-tool-target]').forEach(b=>b.onclick=()=>act(b.dataset.toolTarget));
    const drag=box.querySelector('.id-thread');let origin=null;
    drag.onpointerdown=e=>{origin={x:e.clientX,y:e.clientY};drag.setPointerCapture(e.pointerId);e.preventDefault();};
    drag.onpointermove=e=>{if(origin)drag.style.transform=`translate(${e.clientX-origin.x}px,${e.clientY-origin.y}px)`;};
    drag.onpointercancel=()=>{origin=null;drag.style.transform='';};
    drag.onpointerup=e=>{if(!origin)return;origin=null;drag.style.transform='';const r=box.querySelector('.id-workbench').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;const x=(e.clientX-r.left)/r.width*320,y=(e.clientY-r.top)/r.height*180;act(Math.hypot(x-160,y-90)<31?'thread':'hang');};
    if (!joined) {
      for (const choice of p.choices) {
        const b=noteButton(choice.label,'id-tool-choice',()=>act(choice.id));
        b.dataset.toolAction=choice.id;box.appendChild(b);
      }
    } else {
      box.querySelector("h3").textContent = "糸が向こうの網目に届いた！";
      box.querySelector("p").remove();
    }
    if(p.response){const r=document.createElement('p');r.className='id-tool-response';r.setAttribute('role','status');r.textContent=p.response;box.appendChild(r);}
    const t=state.ui._discoveryTalk;if(t&&t.caseId===c.id&&t.stage.startsWith('practice_'))box.insertAdjacentHTML('beforeend',talkHTML(c.id,t.stage,t.companionId));
    if(joined){const b=noteButton('つながった網目を、サヨに見てもらう ›','id-primary',()=>{if(!commit(IslandDiscovery.acceptKeepsake(state.player.islandDiscovery,c.id,context())))return;setTalk(c.id,'found',p.spotId);renderIslandDiscovery(c.id);});b.dataset.acceptKeepsake=c.id;box.querySelector('.id-workbench').after(b);}
    host.appendChild(box);
  }
  const returnLines={water:'水番がこちらに気づき、街へ運ぶ甕を指した。「今日は、あの札の見方もわかるね。いつもの一杯が待ってるよ」',nest:'見物道の人が、縄の手前を空けてくれた。「前と同じ所から。帰ってくる先、もう知っているものね」',pasture:'世話係が、あなたの図に残した通り道を指した。「水を飲みに来る野の子の道。ここは、このまま空けておこう」',history:'浜の刻みを、今度は潮を待つ人の目で見られる。古布屋でもらった写しを広げると、前に見つけた線が重なった。',trade:'荷役の人が、空瓶の棚を指して声をかけた。「今日は、戻る荷の分も場所を空けてある。前に見てくれた、あの往復さ」'};
  Object.assign(returnLines,{dragon_trace:'前にセラムを見つけた岩棚。今日も縄のこちらで待つ。前のスケッチを開いても、今の風と向きは、今の目で確かめる。',legend_ring:'サヨは手帖の小さな環を見て笑った。「前に渡した子ね。まだぴかぴか。今日は見に来てくれたの？」。仕事台の原品には、また新しい糸が通っていた。'});
  function refreshEntries() {
    const buttons = document.querySelectorAll(".id-entry");
    if (!buttons.length) return;
    const v = view();
    for (const b of buttons) describeEntry(b,v);
  }
  function describeEntry(b,v) {
    const n = v.cases.filter(c => c.finding).length;
    const underway=v.cases.length-n;
    const hint=underway ? "調べかけ "+underway+"件　発見 "+n+"件" : n ? "発見 "+n+"件　町の人に聞いてみる" : "市場の水甕、竜の足跡、港の荷ほどき";
    b.innerHTML='<span class="id-entry-icon">'+_G("compass")+'</span><span><small>島めぐり</small><b>調査の手帖を開く</b><em>'+esc(hint)+'</em></span><i>›</i>';
  }
  window.appendIslandDiscoveryEntry = function (host) {
    if (!context().enabled) return;
    const b = noteButton("", "id-entry", () => renderIslandDiscovery());
    describeEntry(b,view());
    host.appendChild(b);
  };
  window.appendIslandDiscoveryPlace = function (host, spotId) {
    if (!context().enabled) return;
    const v = view(), observations = v.observations.filter(o => o.spotId === spotId);
    const checking = v.cases.filter(c => c.inspection?.spotId === spotId && !c.finding && !c.practice &&
      (c.inspection.study || !refuted(c,c.selected?.hypothesisId)));
    const practicing=v.cases.filter(c=>c.practice&&c.practice.spotId===spotId);
    const found = v.cases.filter(c => c.finding && c.finding.spotId === spotId);
    if (!observations.length && !checking.length && !found.length&&!practicing.length&&!v.hints?.length) return;
    const box = document.createElement("section"); box.className = "id-local";
    box.innerHTML = '<header><small>ここで調べられること</small><button class="id-help" aria-label="探索の遊び方">？</button></header>';
    box.querySelector('.id-help').onclick = help;
    party(box,true);
    for(const hint of v.hints||[]){const d=document.createElement('details');d.className='id-field-hint';d.innerHTML=`<summary>${esc(hint.title)}</summary><p>${esc(hint.body)}</p>`;box.appendChild(d);}
    const threads=typeof snsRondoThreads==='function'?snsRondoThreads():[];
    for (const o of observations) {
      const b = noteButton("", "id-observe" + (o.collected ? " collected" : ""), () => {
        if(typeof Sfx!=="undefined"){
          if(o.id==="bell_ennichi"||o.id==="bell_harbor")Sfx.play("harborBell");
          if(o.id==="nabe_empty")Sfx.play("potStack");
          if(o.id==="ashiyu_pipe")Sfx.play("fieldWater");
        }
        if(!commit(IslandDiscovery.observe(state.player.islandDiscovery, o.id, context())))return;
        const active = view().cases.filter(x => x.evidence.some(e => e.id === o.id));
        const intent = state.ui.backTo?.kind === 'discovery' ? state.ui.backTo.id : null;
        const focus = active.find(x=>x.id===intent && !x.finding) || active.find(x => !x.finding && x.canPropose) || active.find(x => !x.finding) || active[0];
        if(focus)setTalk(focus.id,'clue',spotId,o.id);
        state.ui._lastClue = focus && { spotId, id: o.id, caseId: focus.id };
        _kmRenderPanel();
        const fresh = Array.from(document.querySelectorAll('.id-local [data-observe]')).find(x => x.dataset.observe === o.id);
        if (fresh) {
          fresh.scrollIntoView({block:"center"});
          if(o.id==="trace_quill" && !o.collected){
            fresh.classList.add("id-feather-turn");
            window.Sfx?.play("unfold");
          }
          if(document.activeElement===document.body)fresh.focus({preventScroll:true});
        }
      });
      b.dataset.observe = o.id;
      b.innerHTML = `<span>${o.collected ? "✓ 手帖に残した" : "気になる"}</span><b>${esc(o.title)}</b>${o.collected ? `<p>${esc(o.body)}</p>` : '<i>よく見てみる ›</i>'}`;
      if(o.closeup){const image=document.createElement('span');image.className='id-clue-closeup';image.setAttribute('role','img');image.setAttribute('aria-label',o.title);image.style.backgroundImage='url("'+o.closeup.image+'")';image.style.backgroundPosition=o.closeup.position;image.style.backgroundSize=o.closeup.size;b.prepend(image);}
      if(o.collected && ["card_pier","card_kissaten"].includes(o.id) && window.BayPostcard?.read(state.player)?.stage==="sent"){
        const place=o.id==="card_pier";
        b.querySelector("span:not(.id-clue-closeup)").textContent="✓ 絵を届けたあと";
        b.querySelector("b").textContent=place?"並んで座った桟橋の端":"壁に並ぶ、十八枚の火山";
        b.querySelector("p").textContent=place?"椅子を置いた板に、絵の具が小さく一滴。":"十七枚の絵はがきの隣に、もう一枚。火山も桟橋も同じ位置。違うのは、端に並んだ二人。";
      }
      if(o.id==="trace_quill") {
        const wing=b.querySelector(".id-clue-closeup");
        b.classList.add("id-feather");
        if(!o.collected){
          wing.style.backgroundPosition="50% 0%";
          wing.setAttribute("aria-label","夕日を透かす白い羽");
          b.querySelector("b").textContent="白い羽が、柵にひっかかってる";
          b.querySelector("i").textContent="そっと裏返す　↶";
        } else {
          wing.setAttribute("aria-label","裏返すと、翼のような青い色");
          const flip=document.createElement("i");
          b.append(flip);
          const turn=front=>{
            b.classList.remove("id-feather-turn");
            b.setAttribute("aria-pressed",String(!front));
            wing.style.backgroundPosition=front?"50% 0%":"50% 100%";
            wing.setAttribute("aria-label",front?"白い羽の表":"青く光る裏側");
            flip.textContent=front?"裏をもう一度　↶":"表も見てみる　↶";
          };
          turn(false);
          b.onclick=()=>{turn(b.getAttribute("aria-pressed")==="true");window.Sfx?.play("unfold");};
        }
      }
      const thread=threads.find(t=>!t.found&&(o.collected?(t.first===o.id||t.second===o.id):t.observe===o.id));
      if(thread&&!o.collected){
        b.querySelector("b").before(sketchStamp(thread));
        b.querySelector('span:not(.id-clue-closeup)').textContent=thread.by+'からの便り';
      }
      box.appendChild(b);
      if(thread&&o.collected&&thread.text&&(thread.journal||thread.spotId))box.appendChild(readerNote(thread));
    }
    const t=state.ui._discoveryTalk;if(t&&t.spotId===spotId&&t.stage!=='clue'&&!t.stage.startsWith('practice_'))box.insertAdjacentHTML('beforeend',talkHTML(t.caseId,t.stage,t.companionId,t.observationId));
    for (const c of checking) {
      const section = document.createElement('div'); section.className = 'id-inspection'; section.dataset.case = c.id;
      const theory = c.hypotheses.find(h=>h.id===c.selected?.hypothesisId);
      const owner=state.player;
      const verify=method=>{
        if(!section.isConnected || state.player!==owner || state.ui.screen!=="konron_map" || _kmSpot!==spotId) return;
        const before=owner.islandDiscovery;
        if (before?.selected?.[c.id]?.hypothesisId!==c.selected?.hypothesisId) return;
        const next=IslandDiscovery.inspect(before,c.id,method,context());
        if(JSON.stringify(before)!==JSON.stringify(next)) {
          owner.islandDiscovery=next;
          if(!saveGame()){
            owner.islandDiscovery=before;
            if(typeof _kmToast==="function")_kmToast("手帖を保存できません。空き容量を確認して、もう一度。");
            return;
          }
        }
        refreshEntries();
        const current=view().cases.find(x=>x.id===c.id);
        if(current?.finding)setTalk(c.id,"found",spotId);
        return current;
      };
      const small=document.createElement("small");
      small.textContent=theory?.label||"現地で予想を確かめる";section.append(small);
      if(window.IslandLens?.mount(section,c,verify,()=>renderIslandDiscovery(c.id))){
        if(!section.querySelector(".fl-pair.fl-checked")){
          const change=noteButton("手帖で予想を変える","id-rethink",()=>renderIslandDiscovery(c.id));
          section.appendChild(change);
        }
        box.appendChild(section);continue;
      }
      const title = c.inspection.prompt?.startsWith('見立てを支える') ? 'どこを調べる？' : c.inspection.prompt;
      section.innerHTML = `<small>手帖の予想　${esc(theory?.label)}</small><h3>${esc(title)}</h3>`;
      for (const m of c.inspection.methods) section.appendChild(noteButton(m.label, "id-method", () => {
        if(c.id==="fog_bell"&&m.id==="listen"&&typeof Sfx!=="undefined")Sfx.play("fieldBell",spotId==="racecourse"?2.2:1.35);
        if(!commit(IslandDiscovery.inspect(state.player.islandDiscovery, c.id, m.id, context())))return;
        if(view().cases.find(x=>x.id===c.id)?.practice){state.ui._discoveryTalk=null;_kmRenderPanel();document.querySelector('.id-practice')?.scrollIntoView({block:'start'});return;}
        const found = view().cases.find(x=>x.id===c.id)?.finding;
        if (c.inspection.frames && !found) {
          setTalk(c.id,'wind_retry',spotId); _kmRenderPanel();
          document.querySelector('.id-inspection[data-case="dragon_trace"]')?.scrollIntoView({block:'center'});
          return;
        }
        setTalk(c.id,c.inspection.frames?'wind_found':found?'found':'retry',spotId);
        renderIslandDiscovery(c.id);
      }));
      section.querySelectorAll('.id-method').forEach((b,i)=>b.dataset.method=c.inspection.methods[i].id);
      if(c.inspection.frames)watchWind(section,c);
      section.appendChild(noteButton("手帖で予想を変える", "id-rethink", () => renderIslandDiscovery(c.id)));
      box.appendChild(section);
    }
    for(const c of practicing)appendPractice(box,c);
    window.BayPostcard?.offer(box,spotId);
    for (const c of found) {
      if(c.id!=="postcard"||!box.querySelector(".bp-offer")){
        const echo=document.createElement("p");
        echo.className="id-local-echo";
        echo.textContent=c.finding.revisit||returnLines[c.id]||c.finding.reply;
        box.appendChild(echo);
        if(!c.finding.revisit)box.insertAdjacentHTML("beforeend",talkHTML(c.id,"return"));
      }
      const d=document.createElement("details");
      d.className="id-found-local";d.dataset.finding=c.id;
      d.innerHTML='<summary><b>'+esc(c.finding.title)+'</b><small>見つけた場所の記録を開く</small></summary>'+findingHTML(c.finding);
      d.ontoggle=()=>{d.querySelector("summary small").textContent=d.open?"記録を閉じる":"見つけた場所の記録を開く";};
      box.appendChild(d);
    }
    if(spotId==='tanada'&&typeof appendIslandCareOffer==='function') appendIslandCareOffer(box,'water',true);
    if(spotId==='market'&&typeof appendMarketWater==='function')appendMarketWater(box);
    const last = state.ui._lastClue;
    const picked = last?.spotId === spotId && observations.some(o=>o.collected && last.id===o.id) && v.cases.find(x=>x.id===last.caseId);
    const related=v.cases.filter(x=>x.evidence.some(e=>e.spotId===spotId));
    const focus=picked||related.find(x=>!x.finding)||related[0];
    const other=checking.length||practicing.length;
    const label=other?"ほかの手掛かりを読む":focus?.finding?"この発見を手帖で読む ›":
      focus?.canPropose?"二つの手掛かりから予想する ›":focus?"手帖で続きを探す ›":"調査の手帖を開く ›";
    const notes=noteButton(label,"id-open-notes",()=>renderIslandDiscovery(other?null:focus?.id));
    const near = picked && Array.from(box.querySelectorAll('[data-observe]')).find(x=>x.dataset.observe===last.id);
    if (near && !checking.length && !practicing.length) {
      const dest=follow(focus)||prepButton(focus);
      if (dest) near.after(dest,notes); else near.after(notes);
      if (focus?.canPropose && !focus.finding) notes.classList.add("id-ready");
    } else box.appendChild(notes);
    if(near&&focus&&!focus.finding){
      const ask=consultation(focus,last.id);
      if(ask)near.after(ask);
    }
    for (const panel of box.querySelectorAll(".id-found-local"))window.IslandLens?.decorate(panel,panel.dataset.finding);
    host.appendChild(box);
  };
  // もう一つの観察へ。見つけた事実は置いたまま、結論は手帖と現地で本人が選ぶ。
  const lookFor = {
    water_jars:"町で飲む水は、どの店から？", water_fork:"田んぼの上を歩いてみる",
    dragon_carry:"魚を受け取ったら、どっちへ？", wind_return:"飛んだ先を、上から見たい", rest_ledger:"休む日のことを世話係に聞く",
    cloth_marks:"浜の印に似た柄、古布にもあるかな", gate_seaward:"浜にある印と比べてみる", vinegar_crates:"工房に足りないものは？", return_cargo:"船が帰ってきたら？",
    trace_toes:"降りたとき、どっちを向いてる？", trace_quill:"爪先の向いた風上へ", ring_rubbing:"波の彫りが残る古い写しを探す", ring_mending:"舟乗りの話なら、港で聞けそう",
    neko_sleep:"猫はどの段で眠る？", ashiyu_pipe:"石段の上には何がある？", bell_ennichi:"町では何回鳴るの？", bell_harbor:"海からも聞こえる？",
    mango_box:"お店の箱に、印があったかも", mango_stones:"『東三』って、どんな畑？", card_kissaten:"近くの喫茶店で、絵のことを聞く", card_pier:"同じ火山が見えるかな",
    nabe_empty:"大将に夜の話を聞く", old_fence:"竜舎の裏へ足を延ばす"
  };
  // 冒険の行き止まりを、いま足りない条件から判断する。隠れた場所の名前や絵は、発見まで出さない。
  function preparation(c){
    if(!c?.continuationGate||c.finding)return;
    if(c.id==="sweet_mango"&&!_kmHiddenQuiet("mango")){
      const m=MEALS.find(x=>x.id==="t_kakigori");
      if(!m||!mealTierUnlocked(m.tier))return;
      const fee=hungerFreeMealOk()?"今日はおごり":mealPrice(m).toLocaleString("ja-JP")+"コイン";
      return {title:"店主のかき氷を見てみる",hint:"味わうと、実を育てた場所がわかる。"+fee,
        go:()=>showMealDetail(m,{fromCase:c.id,fromSpot:state.ui.screen==="konron_map"?_kmSpot:null})};
    }
    if(c.id==="neko_nap"&&!_kmHiddenQuiet("neko_tsuji")){
      const n=Object.keys(mealData().eaten).length;
      return {title:"食べ歩きの続きへ　"+n+" / 10品",hint:"「十品も食べ歩いた人なら、匂いにつられて猫のほうから来るよ。家の料理だっていいさ」",
        go:()=>{window.JourneyLinks?.remember("discovery",c.id,"taste");renderMeals();}};
    }
  }
  function prepButton(c){
    const step=preparation(c);
    if(!step)return null;
    const b=noteButton("","id-follow id-prepare",step.go);
    b.dataset.prepare=c.id;
    b.innerHTML="<span><b>"+esc(step.title)+" ›</b><small>"+esc(step.hint)+"</small></span>";
    return b;
  }
  // 十品目の目的を持って来た時だけ。うわさの皿を求めて店まで歩いた時も続きから。
  window.discoveryMenu=function(){
    for(let back=state.ui.backTo;back;back=back.prior){
      if(back.kind==="discovery"&&back.id==="neko_nap"&&back.focus==="taste"){
        if(!context().enabled||!view().cases.some(c=>c.id===back.id&&!c.finding))return;
        return {id:back.id,count:Object.keys(mealData().eaten||{}).length,total:10};
      }
      if(back.kind!=="meal" && back.kind!=="spot")return;
    }
  };
  window.discoveryAfterMeal=function(caseId){
    if(!caseId||!context().enabled)return;
    const c=view().cases.find(c=>c.id===caseId&&!c.finding);
    const lead=c?.lead;
    if(!lead)return;
    return {label:caseId==="neko_nap"?"匂いにつられて来た猫を追う":"店主に教わった果樹園へ",
      visit:()=>{
        // 暮らしの寄り道はここで終わり。手帖へ戻った後も別の用事の上に食事が残らないようにする。
        if(caseId==="neko_nap"){
          const back=state.ui.backTo;
          let origin=back;
          while(origin&&["meal","spot"].includes(origin.kind))origin=origin.prior;
          if(origin?.kind==="discovery"&&origin.id===caseId)state.ui.backTo=origin;
        }
        window.JourneyLinks?.remember("discovery",c.id);go(lead.spotId,null,lead.observeId);
      }};
  };
  function follow(c) {
    const lead=c?.lead, place=lead && KONRON_SPOTS[lead.spotId];
    if (!place || c.finding || !context().openSpots.includes(lead.spotId)) return null;
    const b=noteButton("", "id-follow", () => {
      if (!context().openSpots.includes(lead.spotId)) { renderIslandDiscovery(c.id); return; }
      window.JourneyLinks?.remember("discovery",c.id);
      kmGotoSpot(lead.spotId,{observeId:lead.observeId,deferGift:true});
    });
    b.dataset.lead=lead.observeId;
    const image=place.photo ? '<img alt="" src="'+esc(place.photo)+'">' : '';
    b.innerHTML=image+'<span><b>'+esc(place.name)+'</b><small>'+esc(lookFor[lead.observeId]||'続きを確かめに行く')+'</small></span><i>›</i>';
    return b;
  }
  function sketchStamp(thread){
    const stamp=document.createElement('i');
    stamp.className='id-stamp';
    stamp.style.backgroundImage='url("'+SNS_RONDO_ART+'")';
    stamp.setAttribute('role','img');
    stamp.setAttribute('aria-label',thread.title);
    _igSketch(stamp,{kind:'rondo',id:thread.id});
    return stamp;
  }
  function readerNote(t){
    const link=noteButton('', 'id-reader',()=>{
      if(t.journal)renderIslandDiscovery(t.caseId,t.id);
      else if(snsRouteOpen(t.spotId))kmGotoSpot(t.spotId,{observeId:t.observe});
    });
    link.dataset.thread=t.id;
    const label=t.journal?'手帖で見比べる':KONRON_SPOTS[t.spotId].name+'へ';
    link.appendChild(sketchStamp(t));
    const body=document.createElement('span');
    body.innerHTML='<b>'+esc(t.by)+'</b>'+esc(t.text);
    link.append(body);
    const action=document.createElement('strong');
    action.textContent=label+' ›';
    link.append(action);
    return link;
  }
  function addPostcards(finding,threads,openId){
    if(!threads.length)return;
    const strip=document.createElement('aside');
    strip.className='id-mail';
    for(const t of threads){
      const letter=document.createElement('details');
      letter.dataset.letter=t.id;
      if(t.id===openId)letter.open=true;
      const tab=document.createElement('summary');
      tab.append(sketchStamp(t));
      const by=document.createElement('span');
      by.textContent=t.by+'からの返事';
      tab.append(by);
      const text=document.createElement('p');
      text.textContent=t.text;
      letter.append(tab,text);
      letter.ontoggle=()=>{if(letter.open)window.Sfx?.play('tick');};
      strip.append(letter);
    }
    finding.querySelector('img').after(strip);
  }
  function go(spotId,inspectionId,observeId) {
    if (context().openSpots.includes(spotId)) {
      const here = typeof kmTourHere === "function" && kmTourHere() === spotId;
      if(inspectionId)window.JourneyLinks?.remember("discovery",inspectionId);
      return kmGotoSpot(spotId,{inspectionId,observeId,quiet:!!inspectionId && here,deferGift:!!(inspectionId||observeId)});
    }
    const spot=KONRON_SPOTS[spotId];
    const when=spot&&!_kmSpotOpen(spot)?_kmTierRequirement(spot.tier)+'で、この行き先を訪ねられます。':'今ある場所を巡り、行き先が広がってから進めます。';
    if(typeof showInfoPopup==='function')showInfoPopup('この寄り道は、もう少し先へ','<p>'+when+'見つけた手掛かりは、手帖に残ります。</p>');
    return false;
  }
  function findingHTML(f, count, moment = "") {
    const name = f.companionId && stories.companions[f.companionId]?.short;
    const headline = !count ? "発見の記録" :
      (chapterRead("4") && !chapterRead("5") && count <= 2 ? "島の発見　" + count + "／2" : "島の発見　" + count + "件");
    const result = f.souvenir?.body || f.body;
    return `<div class="id-finding"><img src="${esc(f.image)}" alt="${esc(f.title)}" decoding="async">
      <div><small>${headline}${name ? "　" + esc(name) + "と一緒に" : ""}</small>
        <h3>${esc(f.title)}</h3><p>${esc(result)}</p>
        <details class="id-memory"><summary>${f.souvenir ? esc(f.souvenir.name) + "を見返す" : "ここで聞いた話を読む"}</summary>
          ${f.souvenir ? "<p>" + esc(f.body) + "</p>" : ""}
          <blockquote>${esc(f.reply)}</blockquote>${moment}
        </details>
      </div></div>`;
  }
  function refuted(c,id) {
    return c.refutations.find(r => r.hypothesisId === id && r.outcome === "refuted");
  }
  function evidenceRow(e, compact) {
    const line = document.createElement(compact ? "details" : "div");
    line.className = "id-evidence-row";
    const tag = compact ? "summary" : "b";
    const place = KONRON_SPOTS[e.spotId]?.name;
    if(compact && e.closeup && e.short) {
      line.classList.add("fl-clue");
      line.innerHTML='<summary><i role="img"></i><em>'+esc(place)+'</em><b>'+esc(e.short)+'</b></summary><small>'+esc(e.body)+'</small>';
      const frame=line.querySelector("i");
      frame.setAttribute("aria-label",e.title);
      Object.assign(frame.style,{backgroundImage:'url("'+e.closeup.image+'")',backgroundPosition:e.closeup.position,backgroundSize:e.closeup.size});
      return line;
    }
    line.innerHTML = `<${tag}>${place ? "<em>" + esc(place) + "</em>" : ""}${esc(e.title)}</${tag}><small>${esc(e.body)}</small>`;
    return line;
  }
  function proposals(card, c) {
    const h = document.createElement("div");
    h.className = "id-hypotheses";
    const selected = c.selected?.hypothesisId;
    const ruledOut = refuted(c, selected);
    const retry = c.refutations.some(r=>r.hypothesisId===selected && r.outcome==="inconclusive");
    const heading = document.createElement("h4");
    heading.textContent = ruledOut ? "ほかに思い当たるのは？" : "この二つから、どう思う？";
    h.appendChild(heading);
    const checked = [];
    for (const p of c.hypotheses) {
      const outcome = refuted(c, p.id);
      if (outcome) {
        // 確かめ終えた予想を、もう一度試すようには促さない。現地で得た根拠は消さない。
        const log = document.createElement("details");
        log.className = "id-tested";
        log.dataset.checked = p.id;
        log.innerHTML = `<summary>${esc(p.label)}　<span>確かめ済み</span></summary>`;
        const entries=c.refutations.filter(r=>r.hypothesisId===p.id&&r.outcome==="refuted");
        for(const r of entries)log.insertAdjacentHTML("beforeend",`<p><b>${esc(r.title)}</b>${esc(r.body)}</p>`);
        if(p.available&&stories?.studies?.[c.id+"."+p.id]){
          const again=noteButton(entries.length===1?"もう一枚でも試す ›":"現地でもう一度見比べる ›","id-check-again",()=>{
            if(!commit(IslandDiscovery.propose(state.player.islandDiscovery,c.id,p.id,c.evidence.map(e=>e.id),context())))return;
            go(p.spotId,c.id);
          });
          again.dataset.tested=p.id;
          log.append(again);
        }
        checked.push(log);
        continue;
      }
      const active = selected === p.id;
      const b = noteButton("", "id-hypothesis" + (active ? " selected" : ""), () => {
        if(!commit(IslandDiscovery.propose(state.player.islandDiscovery, c.id, p.id, c.evidence.map(e=>e.id), context())))return;
        renderIslandDiscovery(c.id);
      });
      b.dataset.hypothesis = p.id;
      b.disabled = !p.available;
      b.setAttribute("aria-pressed", String(active));
      const short=c.evidence.every(e=>e.short);
      if (short) b.classList.add("fl-theory");
      b.innerHTML = short ? '<b>'+esc(p.label)+'</b><em>'+esc(KONRON_SPOTS[p.spotId]?.name||p.spotName)+' ›</em>'+(active?'<span>'+esc(p.reason)+'</span>':'') :
        `<b>${esc(p.label)}</b><span>${esc(p.reason)}</span>`;
      h.appendChild(b);
      if (active && c.inspection && !c.practice) {
        const spot = c.inspection.spotId, name = KONRON_SPOTS[spot]?.name || p.spotName;
        const action = noteButton(name + (retry ? "で別の調べ方を試す ›" : "で確かめる ›"), "id-primary", () => go(spot, c.id));
        action.dataset.inspectHere = c.id;
        h.appendChild(action);
      }
    }
    h.append(...checked);
    card.appendChild(h);
  }
  function buildLink(plan) {
    if(typeof advisorMet!=="function"||!advisorMet("celestia")||typeof renderIslandBuild!=="function")return;
    const cat=ISLAND_CATS.find(x=>x.id===plan.investment);
    if(!cat)return;
    const b=noteButton("島づくりで「"+cat.name+"」を見る ›","id-secondary id-build",()=>{
      renderIslandBuild();
      const target=Array.from(document.querySelectorAll("[data-island-cat]")).find(x=>x.dataset.islandCat===cat.id);
      target?.scrollIntoView({block:"center"});
    });
    b.dataset.category=cat.id;
    return b;
  }
  function planBook(c,opened){
    const plans=document.createElement('details');
    plans.className='id-plans';
    const ready=typeof broadcastOn==='function'&&broadcastOn()&&typeof _igCompose==='function';
    const title=c.plan ? '✓ '+c.plan.label : 'ここでやってみたいことは？';
    plans.innerHTML='<summary>'+esc(title)+'</summary><p>'+
      (ready?'気になる案を一つ。ピヨグラムで町の人に聞けます。':'気になる案を一つ。スマホを手に入れたら、町の人に聞けます。')+'</p>';
    plans.open=opened;
    for(const p of c.plans) {
      const chosen=c.plan?.id===p.id;
      const b=noteButton('','id-plan'+(chosen?' selected':''),()=>{
        if(chosen)return;
        if(!commit(IslandDiscovery.plan(state.player.islandDiscovery,c.id,p.id,context())))return;
        renderIslandDiscovery(c.id,'plan');
      });
      b.dataset.plan=p.id;
      b.setAttribute('aria-pressed',String(chosen));
      b.innerHTML='<b>'+(chosen?'✓ ':'')+esc(p.label)+'</b><span>'+esc(p.detail)+'</span>';
      plans.append(b);
    }
    if(!c.plan)return plans;
    if(ready){
      const last=myPosts().find(p=>p.subject?.kind==='proposal'&&p.subject.id===c.id&&p.subject.planId===c.plan.id&&myPostReplies(p).length);
      const b=noteButton(last?last.replies[0].by+'からの返事を読む ›':'この案をピヨグラムで聞く ›','id-primary id-ask',()=>{
        if(last)_igMyPostDetail(last);else _igCompose({proposal:c.id});
      });
      plans.append(b);
    }
    const link=buildLink(c.plan);
    if(link)plans.append(link);
    return plans;
  }
  // 調べ終えたページは目次にしまう。まだ見ていない証拠や巣の絵はここには出さない。
  const starts=[
    ["water","market","water_jars","屋台の水はどこから？"],
    ["dragon_trace","ryu_mizunomi","trace_toes","水際で止まった足跡"],
    ["legend_ring","furununo","ring_rubbing","舟乗りに伝わる環"],
    ["trade","kirimina","return_cargo","空き瓶を待つ人"],
    ["nest","ryusha","dragon_carry","魚を運ぶ竜の行き先"],
    ["history","shiranami","gate_seaward","鳥居の向いている先"],
    ["pasture","ryusha","rest_ledger","走らない日の帳面"],
    ["neko_nap","neko_tsuji","neko_sleep","猫の特等席"],
    ["fog_bell","ennichi","bell_ennichi","二度鳴る夕方の鐘"],
    ["sweet_mango","gelato","mango_box","あの一杯の甘さ"],
    ["postcard","kissaten","card_kissaten","宛名のない絵はがき"],
    ["night_guest","makemeshi","nabe_empty","空っぽの鍋"]
  ];
  function indexPage(app,v,initial){
    const spots=context().openSpots;
    const fresh=starts.map(s=>s[0]==="neko_nap"&&!spots.includes(s[1])?
      ["neko_nap","ashiyu_dori","ashiyu_pipe","足湯のお湯の行き先"]:s)
      .filter(([id,spot])=>!v.cases.some(c=>c.id===id)&&spots.includes(spot));
    const opened=v.cases.filter(c=>!c.finding),kept=v.cases.filter(c=>c.finding);
    const latest=state.ui._lastClue?.caseId;
    opened.sort((a,b)=>Number(b.id===latest)-Number(a.id===latest)||Number(b.canPropose)-Number(a.canPropose));
    const tabs=document.createElement("div"),body=document.createElement("section");
    tabs.className="id-tabs";tabs.setAttribute("role","group");tabs.setAttribute("aria-label","手帖の目次");
    body.className="id-index";
    app.append(tabs,body);
    const groups=[["open","調査中",opened],["new","見に行く",fresh],["kept","発見",kept]];
    function display(key){
      for(const t of tabs.children)t.setAttribute("aria-pressed",String(t.dataset.index===key));
      body.replaceChildren();body.dataset.list=key;
      if(key==="new"){
        for(const [id,spot,clue,title] of fresh){
          const b=noteButton("","id-outing",()=>go(spot,null,clue)),s=KONRON_SPOTS[spot];
          b.dataset.invite=id;
          b.innerHTML='<img src="'+esc(s.photo)+'" loading="lazy" alt=""><span>'+esc(s.name)+'</span><b>'+esc(title)+' ›</b>';
          body.append(b);
        }
        return;
      }
      for(const c of key==="open"?opened:kept){
        const b=noteButton("","id-bookmark",()=>renderIslandDiscovery(c.id));
        b.dataset.page=c.id;
        const thumb=document.createElement("i");
        const clue=c.evidence[0]?.closeup;
        if(!c.finding&&clue)Object.assign(thumb.style,{backgroundImage:'url("'+clue.image+'")',backgroundPosition:clue.position,backgroundSize:clue.size});
        else if(c.finding)thumb.style.backgroundImage='url("'+c.finding.image+'")';
        b.append(thumb);
        const picked=c.hypotheses.find(x=>x.id===c.selected?.hypothesisId);
        const next=c.finding ? c.plan?.label||KONRON_SPOTS[c.finding.spotId].name :
          c.practice ? "霧港でサヨに会う" : c.continuationGate ? preparation(c)?.title||"次の行き先が開くまで" :
          picked && c.inspection && !refuted(c,picked.id) ? KONRON_SPOTS[picked.spotId].name+"で確かめる" :
          c.canPropose ? (c.refutations.length ? "見立てを変える" : "二つの手掛かりで予想") :
          c.lead ? "次は"+KONRON_SPOTS[c.lead.spotId].name : "手掛かりを見直す";
        const words=document.createElement("span");
        words.innerHTML="<b>"+esc(c.finding?.title||c.title)+"</b><small>"+esc(next)+"</small>";
        b.append(words);body.append(b);
      }
    }
    for(const [key,title,list] of groups){
      const t=noteButton(title+" "+list.length,"",()=>display(key));
      t.disabled=!list.length;t.dataset.index=key;tabs.append(t);
    }
    display(initial==="kept" && kept.length?"kept":opened.length?"open":fresh.length?"new":"kept");
    if(kept.length&&typeof appendNextStoryEncounter==="function")appendNextStoryEncounter(app);
  }
  window.renderIslandDiscovery = function (focusId,letterId) {
    if (!context().enabled) { renderKonronMap(); return; }
    state.ui.screen = "island_discovery";
    const v = view(), app = beginScreen(); app.classList.add("id-page");
    const head = document.createElement('header'); head.className='id-head';
    head.innerHTML='<img class="id-head-art" src="images/konron/discovery/title_hub.webp" alt="" decoding="async" onerror="this.remove()"><small>島めぐり</small><h2>調査の手帖</h2><button class="id-help" aria-label="探索の遊び方">？</button>';head.querySelector('button').onclick=help;app.appendChild(head);
    party(app,false,focusId);
    const notice=state.player.islandDiscovery?.notice;
    const focusedFinding=v.cases.find(c=>c.id===focusId)?.finding;
    const foundCount=v.cases.filter(c=>c.finding).length;
    const noticeHTML=v.notice && notice?.type==="inspection" && !focusedFinding && notice.id===focusId
      ? `<div class="id-notice" role="status"><b>${esc(v.notice.title)}</b><p>${esc(v.notice.body)}</p></div>` : "";
    const visible=v.cases.filter(c=>c.id===focusId),threads=typeof snsRondoThreads==='function'?snsRondoThreads():[];
    if(!visible.length)indexPage(app,v,letterId);
    let encounterShown = false;
    for (const c of visible) {
      const card=document.createElement('section');card.className='id-case';card.dataset.case=c.id;
      const moment=state.ui._discoveryTalk;
      const talk=moment?.caseId===c.id && moment.stage!=='clue' ? talkHTML(c.id,moment.stage,moment.companionId,moment.observationId) : "";
      if (c.finding) {
        card.classList.add("id-complete");
        card.innerHTML=findingHTML(c.finding,foundCount,talk);
        if(c.id==="postcard")window.BayPostcard?.offer(card,null);
        if (!encounterShown && (!focusId || focusId === c.id) && typeof appendNextStoryEncounter === 'function') encounterShown = appendNextStoryEncounter(card);
        if (focusId===c.id && !encounterShown && chapterRead("4") && !chapterRead("5")) {
          const text = foundCount<2 ? "配信席で次の取材先を選ぶ" : "配信席で取材の続きを見る";
          card.appendChild(noteButton(text+" ›","id-primary",()=>renderChapterFourJourney(true)));
        }
        addPostcards(card.querySelector('.id-finding'),threads.filter(t=>t.caseId===c.id&&t.found),c.id===focusId?letterId:null);
        if(c.art){
          const ill=document.createElement("img");
          ill.className="id-page-picture";ill.src=c.art;ill.loading="lazy";ill.alt="";
          card.querySelector(".id-memory")?.append(ill);
        }
        window.IslandLens?.decorate(card.querySelector(".id-finding"),c.id);
        if(c.id==='dragon_trace'&&window.RondoUI?.enabled()&&RondoUI.accessible(RondoUI.read(state.player))){
          const fly=noteButton('ロンド元宮へ　／　ポロと風待ちを試す ›','id-primary',()=>RondoUI.travel('expedition'));
          fly.dataset.rondo='wind';card.appendChild(fly);
        }
        if(c.id==='dragon_trace'&&chapterRead('4')&&window.appendSeramWatchRoutes)appendSeramWatchRoutes(card);
        if(typeof appendIslandCareOffer==='function') appendIslandCareOffer(card,c.id,false);
        if(c.finding.dragonId&&typeof poroScoutUnlocked==='function'&&poroScoutUnlocked()&&typeof scoutDragonHome==='function'){
          const d=dragonById(c.finding.dragonId),locId=d&&scoutDragonHome(d),loc=typeof SCOUT_LOCATIONS!=='undefined'&&SCOUT_LOCATIONS.find(x=>x.id===locId);
          if(loc&&scoutLocationUnlocked(locId)){const b=noteButton(loc.name+'で、竜とのスカウトへ ›','id-secondary',()=>{state.ui.scoutFrom=locId;renderScout();});b.dataset.discoveryScout=locId;card.appendChild(b);}
        }
        if (c.plans && c.plans.length) {
          card.append(planBook(c,c.id===focusId&&(letterId==='plan'||notice?.type==='plan'&&notice.id===c.id)));
        }
        card.appendChild(noteButton('見つけた場所へ、もう一度 ›','id-secondary',()=>{
          const id=c.finding.spotId;
          if(!context().openSpots.includes(id))return go(id);
          window.JourneyLinks?.remember('finding',c.id);
          kmGotoSpot(id,{finding:c.id,deferGift:true,quiet:window.kmTourHere?.()===id});
        }));
      } else {
        const compare = c.canPropose || !!c.practice;
        if (compare) card.classList.add("id-compare");
        card.innerHTML='<div class="id-case-title"><small>手掛かり　'+c.evidence.length+' ／ 2</small><h3>'+esc(c.title)+'</h3>'+(compare?'':'<p>'+esc(c.question)+'</p>')+'</div>';
        if(!compare&&c.evidence[0]?.closeup){
          const img=document.createElement('div'),clue=c.evidence[0].closeup;
          img.className="fl-proof";img.setAttribute('role','img');img.setAttribute('aria-label',c.evidence[0].title);
          Object.assign(img.style,{backgroundImage:'url("'+clue.image+'")',backgroundPosition:clue.position,backgroundSize:clue.size});
          card.prepend(img);
        }
        if(focusId===c.id && noticeHTML)card.insertAdjacentHTML('beforeend',noticeHTML);
        if(c.practice) {
          const text = c.practice.joined ? "霧港へ　サヨに網を見せる" : "霧港で環を試す";
          card.appendChild(noteButton(text+" ›","id-primary",()=>go(c.practice.spotId,c.id)));
        }
        const evidence=document.createElement("div");
        evidence.className="id-evidence";
        c.evidence.forEach(e=>evidence.appendChild(evidenceRow(e,compare)));
        card.appendChild(evidence);
        const lastHere=moment?.caseId===c.id&&moment.stage==="clue"&&moment.observationId;
        const ask=consultation(c,lastHere||c.evidence[c.evidence.length-1]?.id);
        if(ask)card.append(ask);
        if (c.canPropose && !c.practice) proposals(card,c);
        if(talk){
          const who=moment.companionId==="solo"?"ミミのひとこと": (stories.companions[moment.companionId]?.short||'ミミ')+'と現地で話したこと';
          card.insertAdjacentHTML('beforeend','<details class="id-talk-revisit"><summary>'+esc(who)+'</summary>'+talk+'</details>');
        }
        if(c.evidence.length<2){
          const p=document.createElement('p');p.className='id-tip';
          const gate=c.continuationGate;
          const tier=gate?KM_TIER_AT.indexOf(gate.requiredAssets):-1;
          const when=tier>0?_kmTierRequirement(tier)+'で':'島めぐりの行き先が広がると';
          p.textContent=gate?'続きの場所は、'+when+'探せます。見つけた手掛かりは、この手帖に残ります。':'もう一つ、根拠がほしい。見たものが示している場所を、島の地図で探してみよう。';
          const lead=threads.find(t=>t.caseId===c.id&&t.spotId&&t.text);
          const dest = follow(c)||prepButton(c);
          if(lead&&snsRouteOpen(lead.spotId))card.appendChild(readerNote(lead));
          else if (dest) card.appendChild(dest);
          else {card.appendChild(p);card.appendChild(noteButton(gate?'今ある行き先を、島の地図で巡る ›':'島の地図で、続きを探す ›','id-secondary',()=>renderKonronMap()));}
        }
      }
      const list=()=>renderIslandDiscovery();
      const bookmark=noteButton("‹　手帖の目次","id-to-index",()=>{
        renderIslandDiscovery(null,c.finding?"kept":"open");
        const here=document.querySelector('.id-index [data-page="'+c.id+'"]');
        if(here){here.scrollIntoView({block:"center"});here.focus({preventScroll:true});}
      });
      card.prepend(bookmark);
      app.appendChild(card);
      app.append(noteButton("手帖から次の一枚を選ぶ ›","id-secondary id-more-cases",list));
    }
    const foot=document.createElement('div');foot.className='id-footer';foot.appendChild(noteButton('島の地図に戻る','id-secondary',()=>renderKonronMap()));app.appendChild(foot);
    if (typeof nextSuggestRow === 'function') { const row=nextSuggestRow('island_discovery');if(row)app.appendChild(row); }
    if(focusId) {
      const target=Array.from(app.querySelectorAll('.id-case')).find(x=>x.dataset.case===focusId);
      if(target){
        const action=target.querySelector("[data-inspect-here]");
        const plan=target.querySelector(".id-plans[open]");
        const letter=target.querySelector('details[data-letter][open]');
        const focus=letter || plan || (notice?.type === "proposal" && notice.id===focusId && action) || target;
        focus.scrollIntoView({block:focus===target?"start":"center",behavior:"instant"});
      }
    }
  };
  window.appendIslandDiscoveryEconomy=function(host){
    if(!context().enabled)return;
    const plans=view().cases.filter(c=>c.finding&&c.plan);if(!plans.length)return;
    const box=document.createElement('section');box.className='id-economic';box.innerHTML='<small>現地で確かめたことから</small><h3>島に残したい、暮らしのつながり</h3>';
    for(const c of plans){
      const p=document.createElement('div');
      p.innerHTML='<b>'+esc(c.plan.label)+'</b><p>'+esc(c.plan.detail)+'</p>';
      p.append(noteButton('調査の手帖を開く ›','id-secondary',()=>renderIslandDiscovery(c.id,'plan')));
      const link=buildLink(c.plan);
      if(link)p.append(link);
      box.append(p);
    }
    const unlocked=typeof advisorMet==='function'&&advisorMet('celestia');
    if(!unlocked){const p=document.createElement('p');p.textContent='終章の島づくりが開いたら、選んだ企画を関連する投資分野のそばで読み返せます。今は再訪して、その仕事が続く風景を見にいこう。';box.appendChild(p);}
    box.appendChild(noteButton(unlocked?'企画を持って、島づくりへ ›':'企画書を読み返す ›','id-primary',()=>unlocked?renderIslandBuild():renderIslandDiscovery()));host.appendChild(box);
  };
  window.appendIslandDiscoveryInvestment=function(host,catId){
    if(!context().enabled)return;
    const plans=view().cases.filter(c=>c.plan&&c.plan.investment===catId);if(!plans.length)return;
    const box=document.createElement('div');box.className='id-invest-context';
    box.innerHTML='<small>この分野にまつわる調査の手帖</small>';
    for(const c of plans)box.append(noteButton(c.plan.label+' ›','id-secondary id-build-back',()=>renderIslandDiscovery(c.id,'plan')));
    const hint=document.createElement('small');hint.textContent='投資は分野全体の整備に使われます。手帖の案は町への提案です。';
    box.append(hint);host.appendChild(box);
  };
})();
