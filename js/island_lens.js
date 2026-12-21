// 島での観察。遊びの結果は必ず IslandDiscovery.inspect に渡して、
// 持っている証拠・今いる場所・選んだ予想を確かめてから手帖を更新する。
(function(root, factory) {
  const api = factory();
  if (typeof module==="object" && module.exports) module.exports=api;
  else root.IslandLens=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";

  const sites={
    neko_nap:{spot:"neko_tsuji",photo:["evening",0],question:"雨上がりの石段に触れてみよう",done:"こっちだけ、手のひらがぽかぽかです。猫さん、そこ、わたしも座っていいですか？"},
    fog_bell:{spot:"kirimina",photo:["evening",3],question:"二度目の鐘で、何が動く？",done:"舟の先が、鐘の方へ……！　屋台の灯が見えない日にも、帰ってこられるんですね。"},
    sweet_mango:{spot:"mango",photo:["mistra",1],question:"日が落ちたら、地面は冷える？",done:"土はすっかり冷たいのに、石だけがあったかい。お日さまが沈んでも、木の根はぬくぬくです。"},
    postcard:{spot:"mistra",photo:["mistra",3],question:"絵はがきを湾の景色に重ねよう",done:"見えました。あの人が、毎年ここから見ていた景色……。"},
    night_guest:{spot:"makemeshi",photo:["guest",2],question:"閉店後の屋台に来るのは誰？",done:"鍋を重ねて、柱にすりすり……。大将、この子、ここが大好きなんですね。"},
    water:{spot:"tanada",photo:["harbor",1],question:"屋台の水は、どこを通る？",done:"あっ、甕と同じ青い雫！　小屋で水を手入れしてから、屋台へ運ぶんですね。"},
    nest:{spot:"tsubasa_dana",photo:["tsubasa_dana"],question:"魚をくわえた翼竜を追おう",done:"……一匹、もう一匹！　魚を待ってたんですね。ここから、そっと見ていましょう。"},
    pasture:{spot:"ryu_mizunomi",photo:["rest",1],question:"休む場所に、目印を置いてみよう",done:"水辺に続く足跡が途切れません。あの草地なら、雨の日も休めそうです。"},
    history:{spot:"shiranami",photo:["cliff",3],question:"舟が着くのは、どの潮？",done:"ここです！　舟の刺繍と、潮が岩に残した線が、同じ段に並びました。"},
    trade:{spot:"kirimina",photo:["harbor",3],question:"酢の工房が待っている瓶は？",done:"あっ、これです！　船で届くのを待たなくても、ここに工房の瓶があるんですっ！"}
  };
  const reveals={
    neko_nap:["evening",0],fog_bell:["evening",3],sweet_mango:["mistra",1],postcard:["mistra",2],night_guest:["guest",3],
    water:["@waterworks"], nest:["rest",2], pasture:["rest",1], history:["cliff",2], trade:["rest",3] };
  function choice(id,x,y) {
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>100||y<0||y>100)return "";
    switch (id) {
      case "neko_nap": return y>87?"1":y>67?"2":y>50?"3":"4";
      case "sweet_mango": return y<44?"branch":x>41 && y>47?"stone":"soil";
      case "fog_bell": return x<43?"bell":x>53&&x<90&&y>42&&y<87?"boat":"sea";
      case "night_guest": return x>63?"road":x<31&&y<67?"post":y>62?"pot":"lamp";
      case "postcard": return Math.abs(x-33)<4?"angle":x<33?"left":"right";
      case "water": return y>78?"spring":x>51?"trace":"clear";
      case "pasture": {
        if(y>=65)return "wet";
        // 竜の踏み跡は奥から飲み場へ。手前へ来るほど太くなる。
        const middle=18+y*.54;
        if(Math.abs(x-middle)<9+y*.11 || x>39)return "trail";
        if(y<17)return "wood";
        return "paths";
      }
      case "history": return Math.abs(y-43)<7?"compare":y<36?"high":"low";
      case "trade": return y>53?"tag":x<19?"round":x>40?"brown":"slim";
      case "nest": {
        if(x>63&&y<37)return "sky";
        if(x>23&&x<62&&y>13&&y<54)return "wait";
        return "feather";
      }
    }
    return "";
  }
  const node=(host,type,cls,text)=>{
    const el=document.createElement(type);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    if(type==="button")el.type="button";
    if(host)host.append(el);
    return el;
  };
  function picture(el,file,cell) {
    const atlas=Number.isInteger(cell);
    const path=atlas?"discovery/clues_"+file:file.startsWith("@")?"discovery/"+file.slice(1):"spots/"+file;
    el.style.backgroundImage="url('images/konron/"+path+".webp')";
    el.style.backgroundSize=atlas?"201% 201%":"cover";
    el.style.backgroundPosition=atlas?(cell%2?"100%":"0%")+" "+(cell>1?"100%":"0%"):"center";
  }
  function mark(host,label,x,y,act,style="") {
    const b=node(host,"button","fl-mark "+style);
    b.setAttribute("aria-label",label); b.title=label;
    place(b,x,y);
    b.onclick=e=>{if(e.detail===0)act(x,y);};
    return b;
  }
  function place(el,x,y) {
    el.style.left=x+"%";el.style.top=y+"%";
  }
  function draw(host,svg){
    const guide=node(host,"div","fl-line");
    guide.innerHTML='<svg aria-hidden="true" viewBox="0 0 300 200" preserveAspectRatio="none">'+svg+'</svg>';
    return guide;
  }
  function gesture(el,show,act,begin) {
    const point=e=>{
      const r=el.getBoundingClientRect();
      const clamp=t=>Math.min(100,Math.max(0,t));
      return [clamp(100*(e.clientX-r.left)/r.width),clamp(100*(e.clientY-r.top)/r.height)];
    };
    let pending=null;
    el.onpointerdown=e=>{
      if(pending!==null || e.button!==0 || !e.isPrimary)return;
      pending=e.pointerId;
      el.setPointerCapture(pending);el.classList.add("holding");
      const pos=point(e);
      begin?.(...pos);show?.(...pos);
    };
    el.onpointermove=e=>{if(e.pointerId===pending)show?.(...point(e));};
    const clear=e=>{
      if(pending!==e.pointerId)return false;
      pending=null;el.classList.remove("holding");
      return true;
    };
    el.onpointercancel=el.onlostpointercapture=clear;
    el.onpointerup=e=>{if(clear(e))act(...point(e));};
  }

  const sound=(name,rate=1)=>{if(typeof Sfx!=="undefined")Sfx.play?.(name,rate);};
  function label(pic,text,x,y,cls="") {
    const tag=node(pic,"span","fl-note "+cls,text);
    place(tag,x,y);
    return tag;
  }
  const daily={
    neko_nap({pic,tools,say,action,test}){
      say("雨の残った段と、乾いた段。猫を起こさず、手のひらで比べてみよう。");
      const touched=new Set(), palm=node(pic,"i","fl-heat");
      const preview=(x,y)=>{
        place(palm,x,y);palm.dataset.heat=action(x,y)==="3"?"warm":"cool";
      };
      const feel=(x,y)=>{
        preview(x,y);
        const k=action(x,y), warm=k==="3";
        if(!touched.has(k)){
          label(pic,warm?"ぽかぽか":"ひんやり",25,[0,92,76,57,39][Number(k)],warm?"warm":"");
          touched.add(k);
        }
        sound(warm?"rondoLight":"fieldWater",warm ? .93:1.2);
        if(touched.size>1&&touched.has("3"))test("touch");
        else say(warm?"三段目、ぬくいです！　雨の残った段にも触れてみよう。":
          "ひんやり……。雨が上がったばかりなのに、乾いた段がありますね。");
      };
      for(const [i,y] of [93,76,57,40].entries())mark(pic,(i+1)+"段目に触れる",46,y,feel,"fl-key");
      gesture(pic,preview,feel);
    },
    fog_bell({pic,tools,say,action,test,active}){
      let peals=0,round=0;
      const mist=node(pic,"div","fl-fog");
      const wave=node(pic,"span","fl-echo");
      const wake=node(pic,"span","fl-wake");
      const listen=node(tools,"button","fl-align fl-full","港の音を聞く");
      say("鐘が鳴ったら、景色の中で変わった所にタッチ。");
      const pulse=()=>{
        wave.classList.remove("ring");
        void wave.offsetWidth;
        wave.classList.add("ring");
        sound("harborBell");
      };
      const start=()=>{
        if(!active()||peals===1)return;
        const id=++round;
        peals=1;
        wake.classList.remove("sail");mist.classList.remove("part");
        listen.disabled=true;
        listen.textContent="一度目　　ゴーン……";
        say("屋台に灯がともった。霧の向こうは……？");
        pulse();
        setTimeout(()=>{
          if(!active()||id!==round)return;
          peals=2;
          listen.disabled=false;listen.textContent="もう一度、港の音を聞く";
          mist.classList.add("part");wake.classList.add("sail");pulse();
          say("二度目　　ゴーン……。あっ、こっちを向いたのは？");
        },1960);
      };
      const observe=(x,y)=>{
        if(!peals)return start();
        if(peals===1){say("まだ一度目。波の音が聞こえます。");return;}
        const k=action(x,y);
        if(k==="boat")test("listen");
        else if(k==="bell")say("音は鐘番小屋から。音を聞いたのは、沖の……。");
        else say("岸から離れた灯がこっちへ向かってきます。");
      };
      mark(pic,"鐘の音を聞く",24,42,observe,"fl-key");
      mark(pic,"沖の灯を見る",71,61,observe,"fl-key");
      listen.onclick=start;
      gesture(pic,null,observe);
    },
    sweet_mango({pic,tools,say,action,test}){
      const shade=node(pic,"div","fl-shade");
      const fruit=node(pic,"i","fl-heat");
      let hour=0;
      const felt=[new Set(),new Set()];
      const chips=[];
      const status=node(tools,"div","fl-sample");
      const change=node(tools,"button","fl-align","夜明け前へ");
      const sync=()=>{
        status.textContent=hour?"夜明け前":"夕暮れ";
        change.textContent=hour?"夕暮れへ戻る":"夜明け前へ";
        shade.classList.toggle("late",!!hour);
        fruit.dataset.heat="";
        for(const chip of chips)chip.hidden=chip.dataset.hour!==String(hour);
      };
      const hint=()=>{
        if(felt[0].size===2&&felt[1].size===2){test("night");return;}
        if(felt[hour].size===2){
          say(hour?"土と石で違うんですね。夕暮れはどうだったんでしょう？":
            "どっちもまだあったかい。夜明けの前にもう一度、同じ場所で比べよう。");return;
        }
        if(felt[hour].size)say(felt[hour].has("soil")?"じゃあ、根元の黒い石のほうは？":"隣の土も、触ってみよう。");
        else say("手前の土と、木の根元の石。両方に触って、夜の間に何が変わるか比べよう。");
      };
      const feel=(x,y)=>{
        const k=action(x,y);
        if(k==="branch"){say("実は甘い匂い！　木の根元と、その隣の土はどうかな？");return;}
        const warm=!hour||k==="stone";
        const text=k==="stone"?(hour?"石は、まだぬくい":"石があつい"):(hour?"土は冷たい":"土もあったかい");
        const px=k==="stone"?71:28,py=k==="stone"?69:76;
        place(fruit,px,py);fruit.dataset.heat=warm?"warm":"cool";
        if(!felt[hour].has(k)){
          felt[hour].add(k);
          const chip=label(pic,text,px,py,warm?"warm":"");chip.dataset.hour=hour;chips.push(chip);
          sound("fieldStone",warm ? .83:1.2);
        }
        hint();
      };
      change.onclick=()=>{hour=1-hour;sync();hint();};
      mark(pic,"柔らかい土に触れる",24,73,feel);
      mark(pic,"黒い石に触れる",70,65,feel);
      gesture(pic,null,feel);sync();hint();
    },
    postcard({pic,tools,say,test}){
      const card=node(pic,"div","fl-paint");picture(card,"mistra",2);
      const sight=node(pic,"i","fl-peak");place(sight,33,18);
      const slide=node(tools,"input","fl-height");
      slide.type="range";slide.min="12";slide.max="60";slide.value="55";slide.step="1";
      slide.setAttribute("aria-label","絵はがきを左右に動かす");
      const see=node(tools,"button","fl-align","重ねて見る");
      let origin=0;
      const paint=x=>{
        slide.value=String(Math.round(x));
        const val=Number(slide.value);
        card.style.transform="translateX("+(val-40)+"%)";
        card.classList.toggle("fitted",choice("postcard",val,20)==="angle");
        slide.setAttribute("aria-valuetext",val<30?"山より左":val>36?"山より右":"山に重なっている");
      };
      const inspect=()=>{
        const k=choice("postcard",Number(slide.value),20);
        if(k==="angle"){paint(33);test("angle");}
        else say(k==="left"?"山の頂が二つ見えます。絵の方を、もう少し右に。":
          "絵の火山の方が、右にずれています。少し左へ動かしてみよう。");
      };
      slide.oninput=()=>paint(Number(slide.value));see.onclick=inspect;
      gesture(pic,x=>paint(x+origin),x=>paint(x+origin),x=>{origin=Number(slide.value)-x;});
      say("絵を左右に動かして、火山の頂を一つに。");
      paint(55);
    },
    night_guest({pic,tools,say,action,test,active}){
      const lamp=node(pic,"i","fl-lamp");
      const night=node(pic,"div","fl-night");
      const steps=node(pic,"div","fl-steps");
      let covered=false,hiding=false;
      say("提灯を暗くして、柱の陰で待ってみよう。");
      const choose=(x,y)=>{
        if(hiding||!active())return;
        const k=action(x,y);
        if(k==="lamp"){
          covered=!covered;
          lamp.hidden=covered;
          night.classList.toggle("dim",covered);
          sound("fieldWait");
          say(covered?"……ことん。左の太い柱の陰で、じっとしていよう。":"明かりが道まで届いています。少し暗くした方がいいかも。");
        }else if(k==="post"&&covered){
          hiding=true;
          night.classList.add("hide");
          say("……足音が近づいてきます。");
          [0,810,1490].forEach((time,i)=>setTimeout(()=>{
            if(!active())return;
            sound("fieldDock",.63+i*.07);
            const print=node(steps,"i","fl-print");place(print,87-i*14,60+i*15);
          },time));
          setTimeout(()=>{
            if(!active())return;
            sound("potStack");
            say("かちゃ、かちゃ……鍋が重なる音？");
          },2160);
          setTimeout(()=>{if(active()){hiding=false;test("wait");}},3170);
        }else if(k==="pot"){
          sound("potStack");test("track","鍋の脇の跡は三本指。ここにいたら、すぐ気づかれちゃいそうです。");
        }else if(!covered)say("通り道から丸見えです。まず提灯を暗くしてみよう。");
        else say("そこはお客さんの通り道。太い柱に隠れられそうです。");
      };
      mark(pic,"提灯の明るさを変える",41,23,choose,"fl-key");
      mark(pic,"左の柱に隠れる",21,42,choose,"fl-key");
      mark(pic,"鍋の横の跡を見る",18,82,choose,"fl-key");
      gesture(pic,null,choose);
    }
  };

  // 二枚とも自分の手帖から。紙焼きを現地の風景に重ねて、どちらの跡が合うか確かめる。
  // タップ・ドラッグ・キーボードのいずれでも同じ調査に着く。やり直すときも同じ写真が使える。
  function fieldTest(section,c,record,read){
    const study=c.inspection.study,here=KONRON_SPOTS[c.inspection.spotId];
    const tools=study.tools.map(t=>({...t,entry:c.evidence.find(e=>e.id===t.evidenceId)}));
    if(!here?.photo||!tools.every(t=>t.entry?.closeup))return false;
    const host=node(section,"div","fl-pair");
    node(host,"h3","",study.question);
    const frame=node(host,"div","fl-field");
    const place=node(frame,"img","fl-place");
    place.src=here.photo;place.alt=here.name;place.draggable=false;
    const before=node(frame,"div","fl-before");
    const seam=node(frame,"i","fl-seam");
    seam.setAttribute("aria-hidden","true");seam.textContent="◂ ▸";
    const label=node(frame,"span","fl-here",here.name);
    const caption=node(frame,"span","fl-there","手帖");
    const slider=node(frame,"input","fl-compare");
    slider.type="range";slider.min="0";slider.max="100";slider.value=0;
    slider.setAttribute("aria-label","手帖の写真を現地の風景に重ねる");
    const hint=node(host,"small","fl-invite","手帖の一枚を、ここに重ねる　↑");
    const tray=node(host,"div","fl-samples");
    const answer=node(host,"div","fl-check");
    answer.setAttribute("role","status");
    const end=node(host,"button","fl-back","手帖で考え直す　›");
    end.onclick=read;
    const reports=new Map(c.refutations.filter(r=>r.hypothesisId===c.selected.hypothesisId)
      .map(r=>[r.methodId,r]));
    const stamp=(paper,entry)=>{
      const a=entry.closeup;
      Object.assign(paper.style,{backgroundImage:"url('"+a.image+"')",backgroundSize:a.size,backgroundPosition:a.position});
    };
    let pointer,ghost,suppress=false;
    function wipe(value){
      const n=Math.max(0,Math.min(100,Math.round(value)));
      slider.value=String(n);
      frame.style.setProperty("--compare",n+"%");
      slider.setAttribute("aria-valuetext","手帖の写真 "+n+"％");
      label.hidden=n>67;
      caption.hidden=n<30;
    }
    function choose(tool,restore=false){
      if(!section.isConnected&&!restore)return;
      if(!reports.has(tool.id)){
        const current=record(tool.id);
        const item=current?.refutations.find(r=>r.hypothesisId===c.selected.hypothesisId && r.methodId===tool.id);
        if(!item){
          hint.textContent="記録できませんでした。手帖を開き直してください。";
          return;
        }
        reports.set(tool.id,item);
      }
      if(!restore&&typeof Sfx!=="undefined"){
        if(c.id==="fog_bell"&&tool.id==="listen")Sfx.play?.("fieldBell",here.id==="racecourse"?2.2:1.35);
        else Sfx.play?.("tick");
      }
      const item=reports.get(tool.id);
      answer.replaceChildren(node(null,"b","",item.title),node(null,"span","",item.body));
      stamp(before,tool.entry);
      before.setAttribute("role","img");
      before.setAttribute("aria-label",tool.entry.title);
      host.classList.add("fl-checked");
      slider.hidden=false;
      caption.textContent="手帖";
      hint.textContent="↔　"+tool.entry.short+"と見比べる";
      wipe(50);
      for(const b of tray.children){
        b.setAttribute("aria-pressed",String(b.dataset.method===tool.id));
        b.classList.toggle("fl-tried",reports.has(b.dataset.method));
      }
      if(!restore){
        const room=window.visualViewport?.height||innerHeight;
        const r=end.getBoundingClientRect();
        if(r.bottom>room-6)end.scrollIntoView({block:"end",behavior:"instant"});
      }
    }
    slider.hidden=true;
    slider.oninput=()=>wipe(+slider.value);
    wipe(0);
    const clear=()=>{
      pointer=null;
      ghost?.remove();ghost=null;
      frame.classList.remove("fl-over");
      tray.classList.remove("fl-moving");
    };
    const inside=(r,e)=>e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    for(const tool of tools){
      const b=node(tray,"button","fl-sample");
      b.dataset.method=tool.id;
      b.setAttribute("aria-pressed","false");
      b.setAttribute("aria-label",tool.entry.short+"　"+tool.action);
      const paper=node(b,"i","");
      stamp(paper,tool.entry);
      node(b,"b","",tool.action);
      b.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0||pointer)return;
        suppress=false;
        pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
        b.setPointerCapture(e.pointerId);
      };
      b.onpointermove=e=>{
        if(pointer?.id!==e.pointerId)return;
        if(!ghost&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<9)return;
        if(!ghost){
          ghost=node(host,"i","fl-in-hand");
          stamp(ghost,tool.entry);
          tray.classList.add("fl-moving");
        }
        const rect=host.getBoundingClientRect();
        ghost.style.left=e.clientX-rect.left+"px";
        ghost.style.top=e.clientY-rect.top+"px";
        frame.classList.toggle("fl-over",inside(frame.getBoundingClientRect(),e));
      };
      b.onpointerup=e=>{
        if(pointer?.id!==e.pointerId)return;
        const drop=ghost&&inside(frame.getBoundingClientRect(),e);
        suppress=!!ghost;
        clear();
        if(drop)choose(tool);
      };
      b.onpointercancel=b.onlostpointercapture=e=>{
        if(e.pointerId===pointer?.id)clear();
      };
      b.onclick=e=>{if(!suppress||e.detail===0)choose(tool);suppress=false;};
    }
    const last=tools.find(t=>t.id===Array.from(reports.keys()).at(-1));
    if(last)choose(last,true);
    return true;
  }
  function mount(section,c,record,read) {
    if(c.inspection?.study&&c.inspection.available)return fieldTest(section,c,record,read);
    if(!Object.hasOwn(sites,c.id))return false;
    const s=sites[c.id];
    if (!s || !c.inspection?.available || c.inspection.spotId!==s.spot) return false;
    const a=node(null,"div","fl-play");
    node(a,"h3","fl-q",s.question);
    const pic=node(a,"div","fl-window");
    picture(pic,...s.photo);pic.setAttribute("role","group");pic.setAttribute("aria-label",s.question);
    const tools=node(a,"div","fl-tools"), line=node(a,"p","fl-line-text");
    line.setAttribute("role","status");
    let found=false;
    const say=(text)=>{line.textContent=text;};
    function test(method,note) {
      if(found || !section.isConnected || !c.inspection.methods.some(m=>m.id===method))return;
      const result=record(method);
      if(!result){say('今の手帖に記録できませんでした。手帖を開き直してみてください。');return;}
      if(!result.finding) {
        line.classList.add("fl-again");say(note);return;
      }
      found=true;
      if(typeof Sfx!=="undefined")Sfx.play?.("tick");
      a.classList.add("fl-finished");
      section.querySelectorAll(".id-rethink").forEach(b=>b.remove());
      section.querySelector("small")?.remove();
      a.querySelector(".fl-q").textContent=result.finding.title;
      tools.replaceChildren();
      // 発見後の絵を先に見せない。指を離すまでは成果にならない。
      if(c.id!=="pasture"&&c.id!=="history"){
        pic.replaceChildren();
        picture(pic,...reveals[c.id]);
      }
      pic.setAttribute("aria-label",result.finding.title);
      pic.inert=true;
      pic.dataset.state="done";
      line.className="fl-line-text";say(s.done);
      const more=node(a,"button","id-primary fl-log","手帖に残った一枚を見る　›");
      more.onclick=read;
      if(section.getBoundingClientRect().bottom>window.innerHeight || section.getBoundingClientRect().top<50) {
        section.scrollIntoView({block:"center",behavior:"instant"});
      }
    }
    const action=(x,y)=>choice(c.id,x,y);
    if(Object.hasOwn(daily,c.id)){
      daily[c.id]({pic,tools,say,action,test,active:()=>!found&&section.isConnected});
    } else if(c.id==="water"){
      say("水の分かれ目から、気になる方へ指でたどろう。");
      const guide=draw(pic,'<path d="M152 177 Q146 149 113 141 T76 100 L78 85"/><path d="M152 177 Q161 147 192 129 T243 91"/>');
      const start=node(pic,"i","fl-drop");place(start,51,87);
      const follow=(x,y)=>{
        guide.dataset.path=action(x,y);place(start,x,y);
      };
      const go=(x,y)=>{
        const k=action(x,y);
        if(k==="spring"){say("田んぼへ続く流れと、屋根のある方。どちらから来た水かな？");return;}
        const right=k==="trace";
        follow(right?81:26,right?46:42);
        if(!right) test("clear","田に入る水でした。……木の覆いは、何を守ってるんでしょう。");
        else test("trace");
      };
      mark(pic,"田んぼへ続く水路をたどる",26,42,go);
      mark(pic,"覆いの下をたどる",81,46,go);
      gesture(pic,follow,go);
    } else if(c.id==="pasture"){
      say("野の竜の道を空けたまま、大雨でも濡れない草地をタップ。");
      const path=draw(pic,'<path d="M85 0 Q52 50 109 66 T165 134" class="fl-track"/><path d="M0 142 Q125 92 184 135 T300 113 L300 200 L0 200Z" class="fl-flood"/>');
      const flag=node(pic,"i","fl-flag");place(flag,67,81);
      const move=(x,y)=>{place(flag,x,y);path.classList.add("fl-reveal");};
      const go=(x,y)=>{
        const k=action(x,y);
        move(x,y);path.dataset.zone=k;
        if(k==="paths")test("paths");
        else test("grass",k==="wet"?"ここまで水が来ます。もう少し高いところは？":k==="wood"?
          "木が混んでいて、翼を伸ばせません。陽の当たる草地を探しましょう。":
          "ここを通って、水を飲みに来るんだ。……足跡の脇なら、どうでしょう？");
      };
      for(const [x,y,label] of [[15,39,"高い草地"],[40,38,"林のそばの道"],[60,78,"水辺"]])mark(pic,label,x,y,go,"fl-key");
      gesture(pic,move,go);
    } else if(c.id==="history"){
      const strip=node(pic,"div","fl-cloth");picture(strip,"cliff",2);
      const water=node(pic,"i","fl-tide");
      const boat=node(water,"i","fl-boat");
      boat.innerHTML='<svg viewBox="0 0 50 38"><path d="M4 28Q24 37 46 28L39 36H10Z M24 3L7 26H24Z M27 3V26H42Q38 10 27 3Z"/></svg>';
      const dial=node(tools,"input","fl-height");
      dial.type="range";dial.min="0";dial.max="100";dial.value="5";
      dial.setAttribute("aria-label","潮の高さ");
      const btn=node(tools,"button","fl-align","舟を寄せる");
      const move=(_,y)=>{
        const level=Math.max(13,Math.min(80,y));
        water.style.top=level+"%";
        dial.value=String(Math.round((80-level)/.67));
        dial.setAttribute("aria-valuetext","海面は上から"+Math.round(level)+"％");
      };
      const slider=()=>move(0,80-Number(dial.value)*.67);
      slider();
      const go=()=>{
        const k=action(0,80-Number(dial.value)*.67);
        if(k==="compare"){move(0,43);test("compare");}
        else test("shape",k==="low"?"舟底がつかえました。布の上から何本目に舟がいますか？":
          "潮が高くて、目印まで隠れました。布の舟と同じ段を探そう。");
      };
      say("布に縫われた舟はどの段？　潮を動かして、岩の刻みと比べよう。");
      dial.oninput=slider;btn.onclick=go;
      gesture(pic,move,move);
    } else if(c.id==="nest"){
      say("縄を越えずに、飛んでいる一頭の行く先を追ってみよう。");
      const trace=draw(pic,'<path d="M248 36 Q214 1 178 20 T125 72" class="fl-air"/>');
      const eye=node(pic,"i","fl-focus");
      place(eye,81,18);
      const watch=(x,y)=>{place(eye,x,y);};
      const go=(x,y)=>{
        const k=action(x,y);watch(x,y);
        if(k==="sky"){
          trace.classList.add("fl-reveal");say("魚をくわえています。あっ、下の岩の陰へ……！");return;
        }
        if(k==="wait"&&trace.classList.contains("fl-reveal"))test("wait");
        else test("feather",k==="wait"?"影が動いた気がします。まず、海の上を飛ぶ一頭から追ってみよう。":
          "羽はいっぱい。でも、ここで寝ている子たちは魚を持っていません。飛んでくる一頭は？");
      };
      mark(pic,"海の上を飛ぶ翼竜",81,18,go,"fl-sky");
      mark(pic,"岩陰",42,36,go,"fl-key");
      mark(pic,"手前に落ちた羽",32,71,go,"fl-key");
      gesture(pic,(x,y)=>{
        watch(x,y);
        if(action(x,y)==="sky")trace.classList.add("fl-reveal");
      },go);
    } else if(c.id==="trade"){
      say("棚の跡は大きな丸。空瓶に触れて、底の形を見比べよう。");
      const imprint=node(tools,"div","fl-imprint");
      imprint.innerHTML='<span>棚の跡</span><i class="fl-circle"></i><span class="fl-size">瓶の底</span>';
      const size=imprint.querySelector(".fl-size");
      let matched=false,tagRead=false;
      const bottle=node(pic,"i","fl-focus fl-bottle");
      place(bottle,26,22);
      const preview=(x,y)=>{
        const k=action(x,y);
        place(bottle,x,y);
        imprint.dataset.bottle=k;
        size.textContent=({round:"丸い瓶",slim:"細い瓶",brown:"角の瓶",tag:"木札"})[k]||"";
      };
      const go=(x,y)=>{
        const k=action(x,y);preview(x,y);
        if(k==="round")matched=true;
        if(k==="tag")tagRead=true;
        if(tagRead&&matched){test("labels");return;}
        if(k==="tag"){say("裏に『未受領』。この箱のどの瓶が、丸い跡に重なりますか？");return;}
        if(k==="round"){say("ぴったり！　どうして届かないんだろう。木箱に下がった札をめくってみよう。");return;}
        test("count",k==="slim"?"丸いけど、底が小さいです。棚に残ったのは、もっと大きな丸。":
          "底が四角いです。数はあるのに、どれでも使えるわけじゃないんだ。");
      };
      for(const [x,y,label] of [[9,34,"手前の透明な瓶"],[27,20,"奥の細口瓶"],[48,32,"茶色の瓶"],[51,76,"箱の木札"]])mark(pic,label,x,y,go);
      gesture(pic,preview,go);
    }
    section.classList.add("fl-site");
    section.append(a);
    return true;
  }
  function decorate(el,id) {
    if(!Object.hasOwn(reveals,id))return;
    const frame=el.querySelector("img");if(!frame)return;
    const img=node(null,"div","fl-proof");
    img.setAttribute("role","img");img.setAttribute("aria-label",sites[id].done);
    if(id==="trade"||id==="water")return;
    picture(img,...reveals[id]);
    frame.replaceWith(img);
  }
  return {mount,choice,decorate};
});
