// 島の三班で開くコース。決定済みの区間を失わず、何度でも別案を試せる。
(function(root){
  'use strict';
  const W=root.ShintoWorks;
  const ping=k=>root.Sfx?.play(k);
  const messages=[
    ['浮標を横に引いて、小島を回ろう','潮は右へ。錨を置くと、その浮標は動かない。','水飛沫の向こうまでポロが離れない！'],
    ['石が崩れる黄色の坂。片方を石畳にしよう','石畳を押して、補強する杭を選ぼう。','フガクの横を、ゴウカが駆け上がった！'],
    ['二本の岩柱。風に押される旗を動かそう','風の上流へ旗を引くか、風よけを立てよう。','三頭が翼を広げたまま、峡谷を抜けた！']
  ];
  const tools=['錨を下ろす','石畳を敷く','風をよける'];
  // 数は同じでも、引いた線によって見える子が入れ替わる。
  const lostSeat={
    raiou:'浜を蹴る一歩目が見えない。',poro:'前の子が曲がり角で見えなくなった。',
    glaze:'翼を並べるには狭くなった。',fugaku:'登りの途中で歩幅が詰まる。',
    goka:'坂で抜き返す幅がなくなった。',yomi:'風でまっすぐ降りられない。',
    souten:'前の二頭が岩の陰に入る。',phenix:'橋の手前で翼を広げられない。'
  };
  const tones=['fieldWater','fieldStone','fieldGuide'];
  const fail={turn:'急カーブ！　隣の目印も寄せてみて。',fold:'翼をたためないよ。両隣も少しずつ動かそう。',scree:'足もとが崩れた！　石畳を敷くか、黄色を回ろう。'};
  function reason(i,p){
    if(fail[p.issue])return fail[p.issue];
    if(p.x<13||p.x>87)return '道が端に寄りすぎ。少し内側へ。';
    return ['潮で小島に寄りすぎた！　少し大回りを。','岩が近いよ。道の端まで通れるように。','翼が岩に触れそう！　風上から回り込もう。'][i];
  }
  // 下見で止まった位置に近い目印を示す。道の正解は指定しない。
  const nearby=t=>W.clamp(Math.round(t*8)-2,0,4);
  function hintFor(d,hit){
    const j=nearby(hit.t)+1;
    if(hit.issue==='scree')return j+'番のそば。石畳を選んで、固めたい番号をタップ。';
    if(hit.issue==='rock'){
      if(hit.x<13||hit.x>87)return j+'番の'+d.unit+'のあたり。端から少し離そう。';
      return j+'番の'+d.unit+'を横へ。道のふちが岩に当たってる。';
    }
    return j+'番の'+d.unit+'のあたり。前後の道となめらかにつなげよう。';
  }
  function open(ui,h){
    const {app,p,r,el,button,art,saveWorks}=ui,{save,n}=h;
    const s=r.story,works=W.read(s);
    const file=root.ShinganJournal.clippings(p,h.memory);
    const shots=root.ScoutField?.album(p)||{},needsHelp=new Set();
    const helpAt=['pier','stall','flag'].map(where=>file[where].find(t=>t.serial||t.rondo)?.title||'');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const page=el('section','kw-site'),tabs=el('div','kw-tabs'),content=el('div','kw-site-body');
    const label=el('div','kw-label'),head=el('b','','聖龍レースの道をつくる'),total=el('span');
    label.append(head,total);page.append(label,tabs,content);app.append(page);
    const status=el('p','kw-alert');status.hidden=true;status.role='alert';label.after(status);
    const copies=new Map();
    works.copies?.forEach((row,i)=>{
      if(row)copies.set(i,{row,plan:W.survey(i,row)});
    });
    const store=()=>W.read({works:{...works,copies:W.sections.map((_,i)=>copies.get(i)?.row)}});
    h.keepDraft(()=>({works:store(),pin:'arena'}));
    // Androidの一部では、キャンバスをなぞった次のタップだけ互換clickが届かない。
    // 同じボタンの上で始まり終わった短いタップに限り、互換イベントを置き換える。
    let contact=null;
    page.addEventListener('touchstart',e=>{
      const b=e.target.closest('button:enabled'),t=e.touches[0];
      contact=b&&e.touches.length===1?{b,x:t.clientX,y:t.clientY,at:e.timeStamp}:null;
    },{passive:true});
    page.addEventListener('touchmove',e=>{
      const t=e.touches[0];
      if(contact&&Math.hypot(t.clientX-contact.x,t.clientY-contact.y)>10)contact=null;
    },{passive:true});
    page.addEventListener('touchcancel',()=>{contact=null});
    page.addEventListener('touchend',e=>{
      const tap=contact,t=e.changedTouches[0];contact=null;
      if(!tap||!e.cancelable||e.defaultPrevented||e.touches.length||e.timeStamp-tap.at>550||!tap.b.isConnected)return;
      if(!tap.b.contains(document.elementFromPoint(t.clientX,t.clientY)))return;
      e.preventDefault();tap.b.click();
    },{passive:false});
    let version=0,checking=false,holding=false;
    function commit(){
      const no=++version;
      return saveWorks(store()).then(()=>{
        if(no===version)status.hidden=true;
        return true;
      }).catch(err=>{
        if(no===version){status.hidden=false;status.textContent='保存できません。'+err.message;}
        return false;
      });
    }
    for(const [i,d] of W.sections.entries()){
      const b=button(tabs,'',()=>{
        if(checking||holding||i===works.selected)return;
        works.selected=i;ping('unfold');render();return commit();
      },'kw-tab');
      b.dataset.i=String(i);b.style.backgroundImage='url(images/story/late/course_'+d.id+'.webp)';
    }
    const seats=el('section','kw-seats');
    seats.hidden=true;label.after(seats);
    let seated=0;
    function update(){
      const full=W.count(works);
      head.textContent=full===3?'全線開通　海から門前町へ':'聖龍レースの道　'+full+' / 3';
      total.replaceChildren();seats.replaceChildren();seats.hidden=true;
      {
        // 作る前から、追いかけたい竜の区間へ。座席数に加えるのは本番で使う開通済みの道だけ。
        const plans=W.sections.map((d,i)=>works.built[i]?W.survey(i,works.built[i]):
          {stands:W.survey(i,works.drafts[i]).stands.map(m=>({...m,ok:false}))});
        seated=plans.flatMap(d=>d.stands).filter(m=>m.ok).length;
        const list=button(total,(full===3?'応援席 ':'完成した席 ')+seated+'/8',()=>{
          if(holding||checking)return;
          seats.hidden=!seats.hidden;list.setAttribute('aria-expanded',String(!seats.hidden));ping('unfold');
        },'kw-count');
        list.disabled=checking;
        list.setAttribute('aria-expanded','false');
        seats.append(el('b','',full===3?'誰の走りが見たい？　✦ 完成した席':'誰の走りが見たい？　下見して開通すると席ができる'));
        for(const [i,plan] of plans.entries())for(const [k,m] of plan.stands.entries()){
          const spot=button(seats,'',()=>{
            if(holding||checking)return;
            works.selected=i;render(false,k);ping('tick');
            content.querySelectorAll('.kw-subject')[k].focus({preventScroll:true});
            return commit();
          },'kw-seat');
          spot.dataset.id=m.id;spot.dataset.ready=String(m.ok);
          if(m.id===s.star)spot.dataset.camera='カメラ';
          spot.append(art(m.id,''),el('b','',n(m.id)),el('small','',(m.ok?'✦ ':'')+W.sections[i].short+' '+(m.post+1)+'番'));
        }
      }
      for(const [i,b] of Array.from(tabs.children).entries()){
        const def=W.sections[i];
        b.setAttribute('aria-pressed',String(i===works.selected));
        b.textContent=(works.built[i]?'✓ ':'')+def.short+'　'+def.name;
        if(def.workers.includes(s.star)){
          const sign=el('span','kw-camera');
          if(typeof gi==='function')sign.innerHTML=gi('camera');
          sign.append(document.createTextNode(n(s.star)));
          sign.title='決戦で最初に追う竜';
          b.append(sign);
        }
        b.disabled=checking;
      }
    }
    function render(celebrate=false,subject=-1){
      if(page.isConnected&&tabs.getBoundingClientRect().top<46)page.scrollIntoView({block:'start'});
      content.replaceChildren();checking=false;update();
      const i=works.selected,d=W.sections[i],texts=messages[i],saved=works.built[i];
      const row=works.drafts[i];
      const board=el('div','kw-board'),canvas=el('canvas','kw-map');
      canvas.setAttribute('aria-label',d.name+'の工事図。下から上へ進む。数字を左右に移動。');
      const field=root.ShintoSurvey.view(canvas,i),pins=el('div','kw-pins');
      const label=el('div','kw-top'),course=el('b'),other=el('span');
      label.append(course,other);
      const gate=el('span','kw-from',SHINGAN_SEGS[i].name+'から　'+SHINGAN_SEGS[i+1].len+' m');
      const nav=el('div','kw-actions'),answer=el('div','kw-signal'),roster=el('div','kw-crew');
      const hint=el('b'),more=el('small');answer.append(hint,more);answer.role='status';
      const crew=el('div','kw-workers'),comment=el('p','',d.want);
      roster.append(crew,comment);
      const measures=el('p','kw-measures');roster.append(measures);
      let lens=subject;
      const team=el('b','','見せ場'),portraits=[],windows=[];crew.append(team);
      board.append(canvas,pins,label,gate);
      for(const id of d.workers){
        const j=portraits.length;
        const subject=button(crew,'',()=>{
          if(checking||holding)return;
          trade=null;lens=lens===j?-1:j;
          active=works.supply[i]>=2&&lens>=0?live.stands[lens].post:-1;
          display();if(built)actions();ping(lens<0?'tick':'unfold');
        },'kw-subject');
        subject.append(art(id,''),el('small','',n(id)));portraits.push(subject);
        const box=button(board,'',()=>subject.click(),'kw-box');
        box.dataset.id=id;
        box.setAttribute('aria-label',n(id)+'の応援席　'+root.ShinganStands.voice(id));
        windows.push(box);
      }
      const lower=el('div','kw-lower');
      if(celebrate){
        const sign=el('div','kw-ribbon');
        sign.append(el('small','',d.team+'　×　'+d.workers.map(n).join('・')),
          el('b','',W.count(works)===3?'聖龍レース　全線開通！':d.name+'　開通！'));
        board.append(sign);setTimeout(()=>sign.remove(),reduced?1350:2150);
      }
      content.append(board,crew,answer,nav);
      let proposal=null;
      const volunteers=root.ShinganStands.helpers(ui,content,i,shots,g=>{
        if(!g||holding||checking||built)return;
        const old=W.copy(row);
        active=g.j;tool=false;
        row.pins[g.j]=g.x;edit(old);
        pins.children[g.j].focus({preventScroll:true});
        if(board.getBoundingClientRect().top<48)board.scrollIntoView({block:'center'});
      });
      content.append(lower,roster);
      roster.prepend(el('b','','ミミの手帖　／　'+d.team+'と'));
      let live=W.survey(i,row),built=W.same(row,saved),tool=false,active=-1;
      if(subject>=0&&works.supply[i]>=2)active=live.stands[subject].post;
      let pointer=null,start,anchor,trace,changed=!W.same(row,W.copy(saved)),manual=false,before,offset,trade=null;
      let progress=0,attempt=null,last=-1,dirty=true,wasChanged=false;
      const oldPlan=saved&&W.survey(i,saved);
      function preview(){
        if(holding||checking||built||!live.ok)return;
        const plan=store();
        // 試すのは下書きのコピーだけ。地図から戻っても開通図と記録は変えない。
        plan.built[i]=W.copy(row);
        root.ShintoFlight.open(plan,trip=>{
          if(!board.isConnected)return;
          const lost=trip.goals.find(g=>g.who&&!g.called);
          lens=lost?d.workers.indexOf(lost.who):-1;
          display();
          if(!lost)help(trip.friends.map(n).join('と')+'に届いた！','鈴 '+trip.score+' / 5　'+(saved?'今の道と比べよう。':'この道で開通するか、もう少し直そう。'));
        },i);
      }
      let scale=[],signature='';
      function measure(){
        if(works.supply[i]<2||active===-1||tool||built||checking||holding&&!manual){
          signature='';scale=[];return;
        }
        const star=works.supply[i]>=3?lens:-1;
        const key=[active,star,row.brace,row.extra,...row.pins.map((v,k)=>k===active?0:v)].join('/');
        if(key===signature)return;
        signature=key;scale=W.gauge(i,row,active,star);
      }
      const history=[];
      const now=()=>performance.now();
      function help(text,detail){
        hint.textContent=text;more.textContent=detail||'';more.hidden=!detail;
      }
      function display(){
        const hit=live.problems[0];
        const working=checking&&attempt!=null;
        board.classList.toggle('kw-open',built);
        board.classList.toggle('kw-aiding',tool);
        board.classList.toggle('kw-inspect',working);
        board.classList.toggle('kw-free',live.ok);
        course.textContent=working?'下見中':'↑ '+SHINGAN_SEGS[i+2].name+'へ';
        gate.hidden=working;
        const seen=live.stands.filter(m=>m.ok).length;
        team.textContent='見せ場';
        if(!working&&!built)team.textContent+='\n'+seen+'/'+portraits.length;
        other.textContent=working?'':built||live.ok?(built?'応援席 ':'予定の席 ')+seen+' / '+portraits.length:i===1?'黄　崩れる道':i===0?'潮　→':'横風　→　←';
        for(const [j,b] of Array.from(pins.children).entries()){
          b.style.left=50+row.pins[j]+'%';
          b.classList.toggle('kw-risk',!!hit&&j===nearby(hit.t)&&!tool&&!holding&&active!==j);
          b.setAttribute('aria-valuenow',row.pins[j]);
          b.setAttribute('aria-valuetext',(row.pins[j]===0?'中央':(row.pins[j]<0?'左':'右')+Math.abs(row.pins[j]))+(W.posts(row).includes(j+1)?' '+d.aid:''));
          b.tabIndex=built||checking?-1:0;
        }
        for(const [k,b] of portraits.entries()){
          const stand=live.stands[k],box=windows[k];
          box.hidden=!built||!stand.ok||checking;
          if(!box.hidden){
            const {x,y}=root.ShintoSurvey.seat(live,stand);
            box.style.left=x+'%';box.style.top=y+'%';
            box.setAttribute('aria-pressed',String(lens===k));
          }
          b.setAttribute('aria-pressed',String(lens===k));
          b.classList.toggle('kw-star',stand.ok);
          b.classList.toggle('kw-added',trade?.added===stand.id);
          b.classList.toggle('kw-lost',trade?.lost===stand.id);
          b.setAttribute('aria-label',n(stand.id)+'の見せ場　'+stand.name+(stand.ok?'　席を作れる':'　工夫の余地あり'));
          b.disabled=checking;
        }
        nav.hidden=built;
        const alt=copies.get(i),same=alt&&W.same(row,alt.row);
        swap.disabled=holding||checking;
        swap.textContent=!alt?'案を控える':same?'控えを外す':'案を交換';
        swap.title=same?'今の道を残し、重ねる紙だけ外す':alt?'破線の案と入れ替える':'別の用事の後も見比べられるように残す';
        compare.hidden=!alt||built||checking;
        if(alt){
          const names=q=>q.ok?q.stands.filter(m=>m.ok).map(m=>n(m.id)).join('・')||'通行可':'工事中';
          compare.textContent=same?'別の道を描くと、今の道が破線で残ります。':'破線　'+names(alt.plan)+'　／　今　'+names(live);
        }
        back.disabled=checking||!history.length;reset.disabled=aid.disabled=checking;
        aid.setAttribute('aria-pressed',String(tool));
        aid.textContent=tool?'やめる':row.brace?d.aid+'　'+W.posts(row).join('・')+'番':tools[i]+(works.supply[i]?' ×2':'');
        measure();
        const point=live.stands[lens];
        if(tool)help(d.aid+'を置く数字を押そう',works.supply[i]?'二か所まで補強。もう一度押すと外せる。':d.action+'。同じ数字でもう一度外す。');
        else if(trade&&!holding&&!working&&!built)help('✦ '+n(trade.added)+'の席ができた！',n(trade.lost)+'　'+lostSeat[trade.lost]);
        else if(signature&&scale.length===0)help('ここだけでは幅がとれません','隣の数字を動かすか、'+d.aid+'を置いてみて。');
        else if(signature){
          const bar=scale.find(q=>q.from<=row.pins[active]&&row.pins[active]<=q.to);
          const found=point&&works.supply[i]===3&&bar?.glow;
          const goal=point&&works.supply[i]===3?(scale.some(v=>v.glow)?'金色なら'+n(point.id)+'の応援席に。':'この一本だけでは届かない。隣の数字も動かそう。'):'水色は、この付近を通れる範囲。';
          const local=bar?'ここは通れそう！':(active+1)+'番を水色の幅へ';
          const step=point&&!found&&!holding?n(point.id)+'　'+point.name+'　／　':'';
          help(found?'✦ '+n(point.id)+'の見せ場　'+point.name:step+local,
            found?(live.ok?seen===portraits.length?'全員の応援席がそろう道ですっ！':point.story:reason(i,hit)):
              point&&!holding&&(!scale.some(b=>b.glow)||works.supply[i]<3)?point.tip:goal);
        }
        else if(point&&!working)help(n(point.id)+'　'+point.name+(point.ok?'　✦ 応援席':'')+
          (!live.ok?'　／　'+(nearby(hit.t)+1)+'番の近くが危険':''),
          point.ok?(live.ok?point.story:reason(i,hit)):point.tip);
        else if(built)help(texts[2],seen===portraits.length?
          (seated===8?'八頭みんなの応援席ができた！':d.name+'の応援席がそろった！'):
          seen+' 頭の応援席が完成。竜に触れて見せ場を探そう。');
        else if(!working)help(live.ok?'通れそうですっ！　みんなで下見しよう':changed?reason(i,hit):texts[0],
          live.ok?(seen===portraits.length?'全員の見せ場ができた！　この道なら応援席もそろうよ。':
            '応援席 '+seen+' / '+portraits.length+'　'+n(live.stands.find(a=>!a.ok).id)+'に触れて、見せ場を探そう。'):changed?hintFor(d,hit):'赤い道を避けてから下見。竜に触れると、見せ場がわかります。');
        // 選んだ水路と反対側の助っ人印がドラッグ中だけ残ることを防ぐ。
        proposal=holding?null:volunteers(lens,needsHelp.has(i),live,built||checking);
        const probe=lower.querySelector('.kw-probe');
        if(probe){
          probe.hidden=!live.ok;probe.disabled=checking||holding;
          const test=lower.querySelector('.kw-test');
          test.textContent=live.ok?(saved?'今の道と比べる':'下見して開通'):'みんなで下見';
          test.setAttribute('aria-label',live.ok?test.textContent+'　応援席 '+seen+' / '+portraits.length:'みんなで下見に出る');
          lower.classList.toggle('kw-ahead',live.ok);
        }
        dirty=true;
      }
      const record=(old,alt)=>{if(history.length===24)history.shift();history.push({old,alt})};
      function edit(old,alt){
        if(W.same(row,old))return;
        record(old,alt);changed=true;live=W.survey(i,row);
        const prior=W.survey(i,old);
        const added=live.stands.find((v,k)=>v.ok&&!prior.stands[k].ok);
        const lost=live.stands.find((v,k)=>!v.ok&&prior.stands[k].ok);
        trade=added&&lost&&live.ok&&prior.ok?{added:added.id,lost:lost.id}:null;
        display();
        const complete=live.ok&&live.stands.every(v=>v.ok);
        ping(complete&&!prior.stands.every(v=>v.ok)?'fieldBell':tones[i]);commit();
      }
      function place(j){
        if(holding||checking)return;
        const old=W.copy(row),list=W.posts(row);
        const next=list.includes(j+1)?list.filter(v=>v!==j+1):list.concat(j+1).slice(works.supply[i]?-2:-1);
        row.brace=next[0]||0;row.extra=next[1]||0;tool=false;active=j;edit(old);
      }
      const aid=button(nav,tools[i],()=>{if(!checking&&!holding){tool=!tool;display();ping('tick')}},'kw-tool');
      const back=button(nav,'一手戻す',()=>{
        if(!history.length||checking||holding)return;
        const previous=history.pop();
        if(previous.alt)copies.set(i,previous.alt);
        Object.assign(row,previous.old);active=-1;tool=false;trade=null;
        changed=!!history.length;live=W.survey(i,row);display();ping('tick');return commit();
      },'kw-undo');
      const reset=button(nav,saved?'開通案へ':'まっすぐ',()=>{
        if(holding||checking)return;
        const old=W.copy(row);Object.assign(row,W.copy(saved));tool=false;
        if(saved){render();return commit()}
        edit(old);display();
      },'kw-reset');
      const compare=el('small','kw-tracing');nav.before(compare);
      const swap=button(nav,'案を写す',()=>{
        if(holding||checking||built)return;
        const alt=copies.get(i),old=W.copy(row);
        if(alt&&W.same(alt.row,row)){
          copies.delete(i);display();ping('tick');return commit();
        }
        copies.set(i,{row:old,plan:live});
        if(alt){
          active=-1;tool=false;Object.assign(row,W.copy(alt.row));edit(old,alt);
        }else{display();ping('unfold');return commit()}
      },'kw-swap');
      for(let j=0;j<5;j++){
        const b=el('span','kw-pin');
        b.style.top=(100-W.site(j)*100)+'%';b.dataset.pin=j;
        b.role='slider';b.setAttribute('aria-label',(j+1)+'番の'+d.unit);
        b.setAttribute('aria-valuemin',-36);b.setAttribute('aria-valuemax',36);
        b.onkeydown=e=>{
          if(checking||built||holding)return;
          if(e.key==='Enter'||e.key===' '){e.preventDefault();place(j);return;}
          if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
          e.preventDefault();const old=W.copy(row);
          row.pins[j]=e.key==='Home'?-36:e.key==='End'?36:W.clamp(row.pins[j]+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?1:3),-36,36);
          active=j;edit(old);
        };
        pins.append(b);
      }
      function point(e){
        const box=canvas.getBoundingClientRect(),x=(e.clientX-box.left)*100/box.width-50,y=1-(e.clientY-box.top)/box.height;
        return {x,y,j:W.clamp(Math.round(8*y-2),0,4)};
      }
      board.onpointerdown=e=>{
        if(checking||built||pointer!=null||e.button!==0||!e.isPrimary)return;
        const v=point(e);trade=null;
        if(tool){place(v.j);return}
        board.setPointerCapture(e.pointerId);pointer=e.pointerId;holding=true;
        anchor=start=v;trace=[v];before=W.copy(row);wasChanged=changed;active=v.j;
        manual=e.target.dataset.pin!=null&&Math.abs(v.x-row.pins[v.j])<7;
        offset=manual?v.x-row.pins[v.j]:0;
        if(!manual)move(e);else display();
      };
      function move(e){
        if(pointer!==e.pointerId||checking||built)return;
        const v=point(e);
        if(manual&&Math.abs(v.y-anchor.y)>.09){manual=false;offset=0}
        const snap=x=>W.clamp(Math.round(x),-36,36);
        if(manual)row.pins[active]=snap(v.x-offset);
        else{
          // 一筆で描いた線が各目印の高さを横切った地点を採る。途中のイベント数に依存しない。
          const dy=v.y-start.y;
          if(dy)for(let k=0;k<5;k++){
            const q=(W.site(k)-start.y)/dy;
            if(q>=0&&q<=1)trace[k+1]={x:start.x+(v.x-start.x)*q,y:W.site(k)};
          }
          if(!trace[v.j+1]||Math.abs(v.y-W.site(v.j))<.008||Math.abs(dy)<.001&&Math.abs(start.x-v.x)>.1)trace[v.j+1]=v;
          for(let k=0;k<5;k++)if(trace[k+1])row.pins[k]=snap(trace[k+1].x);
          start=v;active=v.j;
        }
        live=W.survey(i,row);changed=true;display();
      }
      function end(e){
        if(e.pointerId!==pointer)return;
        if(e.type==='pointerup')move(e);else Object.assign(row,before);
        if(W.same(row,before))changed=wasChanged;
        pointer=null;holding=false;
        if(e.type!=='pointerup'||!manual||works.supply[i]<2)active=-1;
        live=W.survey(i,row);edit(before);display();
      }
      board.onpointermove=move;
      board.onlostpointercapture=board.onpointerup=board.onpointercancel=end;
      board.oncontextmenu=e=>e.preventDefault();
      function redrawLabel(){return lens>=0&&!live.stands[lens].ok?n(live.stands[lens].id)+'のために引き直す':'この区間を引き直す'}
      function actions(){
        lower.replaceChildren();lower.classList.toggle('kw-complete',built&&W.count(works)===3);
        measures.hidden=built||works.supply[i]<2;
        measures.textContent=works.supply[i]===3?'竜を選んで数字を横に引くと、見せ場を残せる所が金色になります。':'数字を横に引くと、そこを通れる範囲が水色になります。';
        lower.classList.toggle('kw-prep',!built);
        if(!built){
          button(lower,'みんなで下見に出る',()=>{
            if(checking||pointer!=null)return;
            trade=null;lens=-1;tool=false;checking=true;attempt=now();progress=0;update();display();ping('fieldGuide');
            help(d.workers.map(n).join('　'),'道を確かめています');
            lower.firstChild.disabled=lower.lastChild.disabled=true;
          },'sf-primary kw-test');
          button(lower,'ポロとこの道を飛ぶ　鈴５個',preview,'kw-probe');
          const job=button(lower,'',()=>{
            if(holding||checking)return;
            root.ShintoHaul.open(i,helpAt[i],works.supply[i],async score=>{
              if(!board.isConnected)return false;
              const prior=works.supply[i];works.supply[i]=score;
              if(!await commit()){works.supply[i]=prior;return false}
              display();actions();return true;
            },level=>{
              if(!board.isConnected||state.player!==p)return;
              if(level>0){
                tool=false;active=-1;trade=null;
                if(level===3&&lens<0)lens=live.stands.findIndex(a=>!a.ok);
                const missing=live.stands[lens];
                if(level===3&&missing)active=missing.post;
                display();
                const next=level===1?d.aid+'を選んで、固めたい数字を押そう。':
                  level===2?'数字を引くと、通れる幅が水色になるよ。':
                  !missing?'竜を選び、数字を引くと、見せ場を残せる場所が金色になるよ。':
                  scale.some(v=>v.glow)?n(missing.id)+'の席は'+(missing.post+1)+'番の金色の線。':
                  n(missing.id)+'の席は、一本動かすだけでは届かない。隣も少しずつ。';
                help(level===1?d.aid+'が二か所に！':level===2?'道幅を測れるようになった！':'見せ場も測れるようになった！',next);
              }
              if(board.getBoundingClientRect().top<42)board.scrollIntoView({block:'center'});
            });
          },'kw-haul');
          job.style.setProperty('--works-art','url(images/story/late/works_'+d.id+'.webp)');
          job.append(el('b','',works.supply[i]===3?'もう一度運ぶ':works.supply[i]?'ポロと運ぶ　'+works.supply[i]+' / 3':'ポロと'+['綱','石材','旗'][i]+'を運ぶ'),
            el('small','',[d.aid+'をもう一つ','次は道幅を測れる','次は見せ場も測れる','測量班も参加　✓'][works.supply[i]]));
          display();return;
        }
        root.ShinganStands.scene(ui,lower,i,live,lens,W.count(works)===3?id=>testCourse(id,true):null);
        const next=works.built.findIndex(v=>!v);
        if(next>=0)button(lower,'次の工事へ　'+W.sections[next].name,()=>{
          works.selected=next;render();return commit();
        },'sf-primary kw-next');
        else{
          const B=root.ShinganBaton,prior=B.results(s.baton),old=B.oldPick(h.memory);
          const relay=button(lower,'',async()=>{
            if(!await commit()||!page.isConnected)return;
            const ids=await B.play(ui,h.memory,prior);
            if(!ids||!page.isConnected)return;
            const report=B.results(ids);
            if(!report||report.score<(prior?.score||0))return;
            return save('works',{works:store(),baton:ids},false);
          },'sb-open');
          relay.append(el('b','',prior?'応援リレー　'+prior.score+'頭抜き ／ 最高 '+prior.max:'予想屋ミミの応援リレー'),
            el('small','',prior?prior.rows.map(r=>n(r.id)).join(' → '):old?old.title+'から挑戦':'開通試走で、次に抜く子を追おう'));
          const resume=root.ShinganAtlas.circuit.includes(s.paperStage)?s.paperStage:'town';
          const announce=button(lower,resume==='town'?'島のみんなに公開練習を知らせる':'取材の続きへ',()=>save(resume,{works:store(),welcome:true,pin:'arena'}),'sf-primary kw-announce');
          const fly=button(lower,'',()=>root.ShintoFlight.open(store(),async score=>{
            const pace=W.faster(works.pace,score.pace);
            if(score.score>works.best||score.friends.length>works.company||pace?.[19]!==works.pace?.[19]){
              const before={best:works.best,company:works.company,pace:works.pace};
              if(pace)works.pace=pace;
              works.best=Math.max(score.score,works.best);
              works.company=Math.max(score.friends.length,works.company);
              const ok=await commit();
              if(!ok)Object.assign(works,before);
              title();return ok;
            }
            return true;
          }),'kw-flight');
          const title=()=>{
            const line=works.pace?'自己ベスト '+(works.pace[19]/10).toFixed(1)+'秒':
              works.best?'鈴 '+works.best+'/15　'+(works.company+1)+'頭':'十五の鈴を鳴らして町へ';
            fly.replaceChildren(el('b','','ポロと飛ぶ'),el('small','',line));
          };
          title();
          const preview=button(lower,'八頭の試走を見る',()=>testCourse(s.star||'poro'),'kw-preview');
          const print=button(lower,'観戦案内を刷る',()=>root.ShintoNotice.open(s.star),'kw-print');
          // 開通したら自分の道を飛ぶ／観る。席の顔を押した時だけその席の声を先に見せる。
          lower.prepend(fly,preview,print,announce);
          if(lens>=0){
            const seat=lower.querySelector('.ss-site');if(seat)lower.prepend(seat);
          }

        }
        const inspect=button(lower,d.name+'だけ練習　鈴 5個',()=>root.ShintoFlight.open(store(),trip=>{
          const missed=trip.goals.find(g=>g.who&&!g.called);
          lens=missed?d.workers.indexOf(missed.who):-1;
          display();
          const change=lower.querySelector('.kw-again');
          if(change){
            change.textContent=redrawLabel();
            if(missed)lower.querySelector('.ss-site')?.after(change);
          }
          inspect.textContent=d.name+'　鈴 '+trip.score+'/5　'+(1+trip.friends.length)+'頭';
          if(!missed)help(trip.friends.map(n).join('と')+'に届いた！',trip.score===5?'五つとも鳴ったよ。':'次は全部鳴らせるかな？');
        },i),'kw-inspect-flight');
        if(s.clips?.length||Object.values(s.albums||{}).some(a=>a?.clips?.length))lower.append(el('small','kw-note','撮影済みのコースです。いつでもポロと飛べます。'));
        else{
          const again=button(lower,redrawLabel(),()=>{
            built=false;progress=0;display();actions();
            if(board.getBoundingClientRect().top<48)board.scrollIntoView({block:'center'});
          },'kw-again');
          if(lens>=0&&!live.stands[lens].ok)lower.querySelector('.ss-site')?.after(again);
        }
      }
      async function finish(){
        attempt=null;
        if(!live.ok){
          needsHelp.add(i);checking=false;progress=0;changed=true;update();display();actions();
          ping('fieldAlarm');help(reason(i,live.problems[0]),hintFor(d,live.problems[0]));return;
        }
        if(saved&&!W.same(saved,row)){
          // 最後のアニメーションフレームで止めず、比較中は案の全線を見せる。
          field.draw(live,0,{active:-1,tool:false,progress:1,testing:false,built:true,lens:-1,scale:[]});
          board.classList.add('kw-inspect');
          nav.hidden=true;crew.hidden=true;
          course.textContent=d.name+'　新しい案';
          other.textContent='下見完了';
          help('八頭とも通れた！','今の道は、変更を決めるまで残ります。');
          lower.replaceChildren();lower.classList.remove('kw-prep');
          const box=el('section','kw-compare');
          box.append(el('b','',d.name+'の応援席'));
          for(const [k,m] of live.stands.entries()){
            const old=oldPlan.stands[k].ok;
            const person=el('span',m.ok===old?'':m.ok?'kw-gain':'kw-loss');
            person.append(art(m.id,n(m.id)),el('b','',n(m.id)),el('small','',
              old?(m.ok?'席を残す':'席がなくなる'):(m.ok?'席ができる':'席なし')));
            box.append(person);
          }
          if(works.best||works.company||works.pace)box.append(el('p','kw-loss',
            '変更すると、今の道の飛行記録（鈴 '+works.best+'/15・'+(1+works.company)+'頭'+
            (works.pace?'・'+(works.pace[19]/10).toFixed(1)+'秒':'')+'）は消えます。'));
          lower.append(box);
          const editAgain=button(lower,'変更せず、図面に戻る',()=>{
            if(!checking)return;
            checking=false;progress=0;crew.hidden=false;update();actions();draw(now());
            lower.querySelector('.kw-test').focus({preventScroll:true});
          },'kw-cancel');
          const adopt=button(lower,'この案に変更する',()=>{
            if(!checking||adopt.disabled)return;
            editAgain.disabled=adopt.disabled=true;return build();
          },'sf-primary kw-adopt');
          editAgain.focus({preventScroll:true});
          adopt.scrollIntoView({block:'nearest'});
          return;
        }
        await build();
      }
      async function build(){
        const previous={best:works.best,company:works.company,pace:works.pace};
        if(!W.same(saved,row)){works.best=works.company=0;delete works.pace}
        works.built[i]=W.copy(row);
        if(await commit()){
          if(!board.isConnected)return;
          ping('fieldBell');render(true);
          if(W.count(works)===3)ping('rondoLight');
        }else{
          works.built[i]=saved;Object.assign(works,previous);crew.hidden=false;checking=false;progress=0;update();display();actions();requestAnimationFrame(draw);
        }
      }
      function draw(time){
        if(!board.isConnected)return;
        const running=attempt!=null;
        if(running){
          const hit=live.problems[0]?.t??1;
          progress=reduced?hit:W.clamp((time-attempt)/2650,0,hit);
          if(progress>=hit&&time-attempt>=(reduced?380:2650*hit+420)){finish();if(!live.ok)requestAnimationFrame(draw);return}
        }
        if((dirty||running||(!reduced&&time-last>48))&&(running||!document.querySelector('dialog[open]'))){
          field.draw(live,reduced?0:time/1000,{active,tool,progress,testing:running,built,lens,scale,proposal,dragging:holding||tool,ghost:copies.get(i)?.plan});
          last=time;dirty=false;
        }
        requestAnimationFrame(draw);
      }
      field.art.onload=()=>{dirty=true};display();actions();draw(now());
    }
    async function testCourse(id,atSeat=false){
      if(!await commit()||!page.isConnected)return;
      return watch(id,'工事図に戻る',atSeat);
    }
    render();
  }
  function watch(id,next,atSeat=false){
    const base=Object.fromEntries(SHINGAN_ROSTER.map(d=>[d.id,d.ab0.slice()]));
    const run=shinganRun(base),C=root.ShinganCinema;
    const movie=C.festival(run,true),t=movie.timeline.phaseEndTaus;
    movie.race.cup='神兎大レース　開通試走';
    // 下見の旗と同じ位置へ、選んだ竜自身が来る時刻から探す。先頭の時計では合わせない。
    const to=t[3]+(t[4]-t[3])*.93;
    const views=C.courseViews(movie,id);
    if(atSeat==='town'){
      const rows=root.ShintoStreet.stalls(W.course(movie.race)?.survey||{}).filter(m=>m.id===id);
      if(!rows.length)throw Error('門前町に案内が届いていません。');
      const town=views.find(m=>m.town);
      // 同じ日にほかの区間を紹介していても、その竜の幟がある列を映す。
      town.p=rows[0].u;town.banner=id;
      movie.race.shintoBanner={id,u:town.p};
      movie.race.cup='門前町　開通試走';
      movie.race.shintoSouvenir=true;
      return C.show(movie,{focus:id,title:'門前町の開通試走',next,to,notebook:true,views,atSeat,souvenir:true});
    }
    return C.show(movie,{focus:id,title:'聖龍レース　開通試走',next,to,notebook:true,views,atSeat});
  }
  root.ShintoWorksUI={open,watch};
})(window);
