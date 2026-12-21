// 鉄板の向こう側。店頭と「ごはんをあげる」から同じ一舟を焼ける。
(function(root){
  "use strict";
  const P=root.StallPan,photo="images/konron/spots/ennichi_counter.webp";
  const cue=(key,rate=1)=>root.Sfx?.play(key,rate);
  const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
  function text(tag,cls,str){
    const n=el(tag,cls);n.textContent=str;return n;
  }
  function add(host,cls,label,go){
    const b=text("button","yp-"+cls,label);b.type="button";b.onclick=go;host.append(b);return b;
  }
  // 一筆塗った直後は、押して離しても合成 click が届かないことがある。
  // 盛り付け中の選択と受け渡しだけ、ボタン上で離したタッチも受ける。
  function finishButton(host,cls,label,go){
    const b=add(host,cls,label,go);
    let finger;
    b.onpointerdown=e=>{finger=e.isPrimary&&e.pointerType!=="mouse"?e.pointerId:null};
    b.onpointercancel=()=>{finger=null};
    b.onpointerup=e=>{
      if(e.pointerId!==finger)return;
      finger=null;
      if(b.contains(document.elementFromPoint(e.clientX,e.clientY)))go();
    };
    // タッチ後の click が届いても、選択済みの味は鳴らさず、一舟は二度渡せない。
    return b;
  }
  function ball(pic){
    const b=el("i","yp-ball");b.ariaHidden="true";b.dataset.pic=pic;return b;
  }
  function label(b,value){if(b.getAttribute("aria-label")!==value)b.setAttribute("aria-label",value)}
  function topPicture(index,n,mode){
    return mode===2?8:mode===1?7:index<n?4:5;
  }
  function boat(m){
    if(!P.valid(m))return null;
    const tray=el("span","yp-boat");tray.dataset.count=m.recipe.length;
    for(const [i,c] of [...m.recipe].entries())tray.append(ball(topPicture(i,m.recipe.length/2,+c)));
    return tray;
  }
  function available(){
    return typeof konronMapUnlocked==="function"&&konronMapUnlocked()&&!!P;
  }
  function photos(){
    const t=state.player?.stallPhoto;
    if(!P.valid(t))return [];
    const shot={recipe:t.recipe,clean:t.clean};
    return [{img:photo,ref:{kind:"stall",id:"ennichi",shot},cap:"今夜は屋台の内側ですっ。わたしの一舟、「"+P.taste(shot)+"」！"}];
  }
  function subject(ref,img,publishing){
    if(img!==photo||ref?.kind!=="stall"||ref.id!=="ennichi"||!P.valid(ref.shot))return null;
    const saved=state.player?.stallPhoto,t=ref.shot;
    if(publishing&&(!P.valid(saved)||t.recipe!==saved.recipe||t.clean!==saved.clean))return null;
    return {kind:"stall",id:"ennichi",name:P.taste(t),shot:{recipe:t.recipe,clean:t.clean}};
  }
  function reply(ref){
    const t=ref?.shot;
    if(!P.valid(t))return null;
    const line=t.recipe.includes("2")?"ほら、鰹節がまだ踊ってる。ふたつに分けてからも、どっちを取るかで大騒ぎ。":
      t.recipe.includes("1")?"ソースが袖に垂れそうでね。二人とも同じ顔して一口で食べちゃった。":"焼きたて、何もかけずに半分こ。あの子たち、帰りにもまた寄ってくれたよ。";
    return {by:"たこ焼き屋のお姉さん",ic:"🍢",back:line};
  }
  // カメラロールは味の並びを保存。前の投稿もその時の四つ／八つのまま。
  function decorate(node,ref){
    const host=node.tagName==="IMG"?node.parentElement:node;
    if(!host)return;
    if(host.dataset.yatai){
      delete host.dataset.yatai;
      host.querySelector(".yp-boat")?.remove();
    }
    if(ref?.kind!=="stall"||!P.valid(ref.shot))return;
    host.dataset.yatai=ref.shot.recipe;
    if(node.tagName==="IMG")node.alt=P.taste(ref.shot);
    host.append(boat(ref.shot));
  }
  function share(host,afterPost){
    const owner=state.player;
    _igCompose({stall:true,host,beforePost:()=>owner===state.player&&host.isConnected&&!!photos().length,
      afterPost:()=>{
        if(state.ui.screen==="konron_map"&&typeof _kmSpot!=="undefined"&&_kmSpot==="ennichi")root.JourneyLinks?.remember("spot","ennichi");
        else if(state.ui.screen==="meals")root.JourneyLinks?.remember("meal","t_takoyaki");
        afterPost?.();
      }});
  }
  const canShare=()=>typeof _igCompose==="function"&&typeof broadcastOn==="function"&&broadcastOn();
  function card(host){
    if(!host||!available())return;
    const b=add(host,"visit","",()=>open());
    b.append(text("strong","","たこ焼きを焼いてみる"),text("small","","屋台を手伝う　›"));
    if(canShare()&&photos().length){
      const shareLink=add(host,"share","焼いた一舟を投稿する　›",()=>share(document.body));
      shareLink.prepend(boat(state.player.stallPhoto));
    }
  }
  // 指は同じ穴を一筆で一度だけ通る。流す・返す・盛るを混ぜない。
  function stroke(grid,cls,onStart,apply,shift){
    let active=null;
    const at=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest(cls);
    const index=b=>b&&grid.contains(b)?+b.dataset.index:-1;
    function reset(){
      if(!active)return;
      active.b.classList.remove("yp-held");active=null;
      grid.querySelector(".yp-target")?.classList.remove("yp-target");
    }
    function trace(e){
      if(!active||e.pointerId!==active.id)return;
      const b=at(e),i=index(b);
      if(i<0)return;
      grid.querySelector(".yp-target")?.classList.remove("yp-target");
      if(i!==active.from&&shift?.(active.from,i,true))b.classList.add("yp-target");
      if(!active.path.includes(i))active.path.push(i);
    }
    grid.onpointerdown=e=>{
      if(active||!e.isPrimary||e.button!==0)return;
      const b=e.target.closest(cls),i=index(b);
      if(i<0)return;
      grid.setPointerCapture(e.pointerId);
      active={id:e.pointerId,b,from:i,path:[i],mode:onStart(i)};
      b.classList.add("yp-held");
    };
    grid.onpointermove=trace;
    grid.onpointerup=e=>{
      if(!active||e.pointerId!==active.id)return;
      trace(e);
      const end=index(at(e)),{from,path,mode}=active;
      reset();
      if(end<0)return;
      if(from!==end&&shift?.(from,end,false))return;
      apply(path,mode);
    };
    grid.onpointercancel=grid.onlostpointercapture=reset;
    grid.oncontextmenu=e=>e.preventDefault();
    grid.onclick=e=>{
      // キー操作と読み上げ端末。タッチ後の合成クリックでは二度目を実行しない。
      if(e.detail!==0)return;
      const i=index(e.target.closest(cls));
      if(i>=0)apply([i],onStart(i));
    };
    return reset;
  }
  function open(gift){
    if(!available()||document.querySelector("dialog.yp-shop"))return;
    const owner=state.player,focus=document.activeElement;
    const dlg=el("dialog","yp-shop");
    dlg.setAttribute("aria-label","縁日のたこ焼き屋");
    const frame=el("div","yp-frame"),windowView=el("div","yp-window"),header=el("div","yp-top");
    const vista=new Image();vista.alt="";vista.src=photo;
    windowView.append(vista,header);
    const work=el("div","yp-work"),wall=el("div","yp-wall"),hint=el("div","yp-hint"),voice=el("div","yp-voice");
    voice.role="status";
    const title=text("span","yp-title","縁日のたこ焼き");
    const prize=el("div","yp-prize");
    frame.append(windowView,work);
    dlg.append(frame);
    let game,slow=reduced(),pause=false,ending=false,finished=null,offer=gift,raf=0,last=0,cancel=()=>{};
    let grid,keys,scoops,brush=1,notBefore=0,heatMsg="";
    const leave=()=>{
      if(ending)return;
      ending=true;
      cancelAnimationFrame(raf);cancel();
      document.removeEventListener("visibilitychange",hidden);
      if(dlg.open)dlg.close();
      dlg.remove();
      if(state.player!==owner)return;
      if(focus?.isConnected)focus.focus({preventScroll:true});
      finished?.();
    };
    const quit=add(header,"quit","‹ 戻る",leave);
    header.append(title);
    const speed=add(header,"slow","",()=>{slow=!slow;pace();cue("tick")});
    const help=add(header,"help","？",()=>toggle(true));
    function pace(){
      speed.textContent=slow?"弱火":"中火";
      speed.setAttribute("aria-label",slow?"弱火でゆっくり焼いている。中火に戻す":"中火で焼いている。弱火でゆっくり焼く");
      speed.setAttribute("aria-pressed",String(slow));
    }
    pace();
    label(help,"焼き方を見る・一時停止");
    function toggle(opened){
      if(ending||game.phase==="served"||pause===opened)return;
      pause=opened;cancel();last=0;
      if(!pause){
        wall.remove();help.focus({preventScroll:true});return;
      }
      const list=el("div","yp-list");
      wall.replaceChildren(list);dlg.append(wall);
      list.append(text("b","","ひと休み　／　火を止めています"));
      for(const [i,t] of [[0,"空いた穴に生地を流す。真ん中は強火。"],[2,"泡が立ったら返し時。押してくるっ。"],[4,"丸く焼けたら押して舟へ。少し待つと……"],[5,"こんがり！　端の空き穴へ移すと長持ち。"]]){
        const row=el("span","yp-example");row.append(ball(i),text("span","",t));list.append(row);
      }
      list.append(text("p","","一度になぞって、まとめて焼けるよ。焦げても押せばその穴を使い直せる。"));
      const resume=add(list,"resume","屋台に戻る",()=>toggle(false));
      resume.focus({preventScroll:true});
    }
    function hidden(){if(document.hidden&&game.started&&game.phase==="bake")toggle(true)}
    document.addEventListener("visibilitychange",hidden);
    dlg.oncancel=e=>{e.preventDefault();if(pause)toggle(false);else leave()};
    dlg.onclose=leave;
    dlg.onkeydown=e=>{
      e.stopPropagation();
      if(pause&&e.key==="Tab"){e.preventDefault();return}
      if(!pause&&e.key==="?"&&game.phase==="bake"){e.preventDefault();toggle(true);return}
      const i=keys?.indexOf(e.target);
      const d={ArrowUp:-3,ArrowDown:3,ArrowLeft:-1,ArrowRight:1}[e.key];
      if(i>=0&&d&&game.phase==="bake"){e.preventDefault();keys[(i+d+9)%9].focus()}
    };
    function say(t,ms=1800){
      notBefore=performance.now()+ms;voice.textContent=t;heatMsg=t;
    }
    function setOrder(){
      const tray=el("div","yp-order");
      scoops=[];
      for(const [i,style] of ["ふっくら","こんがり"].entries()){
        const part=el("div","yp-ticket");part.append(text("strong","",style));
        for(let n=0;n<game.need;n++){
          const circle=ball(i+4);circle.classList.add("yp-empty");scoops.push(circle);part.append(circle);
        }
        tray.append(part);
      }
      return tray;
    }
    function promise(){
      prize.replaceChildren();
      if(offer){
        const meal=new Image();meal.src=offer.photo;meal.alt="";
        const txt=el("span","");
        txt.append(text("small","","店のお礼　・　材料代は店もち"),text("b","",offer.guest+"に"+offer.name));
        prize.append(meal,txt);
      }else{
        prize.append(text("b","","好きな味に仕上げて、記念の一枚を。"));
      }
      return prize;
    }
    function fly(i,k){
      const to=scoops[k];to.classList.remove("yp-empty");
      if(reduced())return;
      const a=keys[i].getBoundingClientRect(),b=to.getBoundingClientRect();
      const x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2;
      to.animate([{transform:"translate("+x+"px,"+y+"px) scale(1.8)"},{transform:"translate("+x*.7+"px,"+(y*.42-57)+"px) scale(1.4)"},{transform:"none"}],{duration:354,easing:"ease-out"});
    }
    function effect(b,cls){
      if(reduced())return;
      const perf=cls==="flip"?["rotateX(-98deg) scale(.56)","translateY(-22%) rotateX(-14deg) scale(1.06)","none"]:
        cls==="pour"?["scale(.32)","scale(1.09)","none"]:["scale(.72)","none"];
      b.querySelector(".yp-ball").animate(perf.map(transform=>({transform})),{duration:cls==="flip"?270:161,easing:"ease-out"});
    }
    function relocate(from,to,peek){
      if(pause||!P.heat[to]||game.phase!=="bake"||!game.slots[from]||game.slots[to]||P.read(game.slots[from])==="clear")return false;
      if(peek)return true;
      if(!P.move(game,from,to))return false;
      const a=keys[from].getBoundingClientRect(),b=keys[to].getBoundingClientRect();
      paint();
      if(!reduced())keys[to].firstChild.animate([{transform:"translate("+(a.x-b.x)+"px,"+(a.y-b.y)+"px)"},{transform:"none"}],{duration:220,easing:"ease-out"});
      cue("panTurn");
      say(P.heat[from]===P.heat[to]?"ころん。こっちも同じ火加減。":P.heat[from]<P.heat[to]?"じゅっ。こっちの方が早く焼ける！":"端っこなら、ゆっくり焼けるね。");
      return true;
    }
    function group(i){
      const what=P.read(game.slots[i]);
      return what==="soft"||what==="crisp"?"take":what;
    }
    function apply(path,mode){
      if(game.phase!=="bake"||pause||ending)return;
      grid.querySelector(".yp-first")?.classList.remove("yp-first");
      const used=[];
      for(const i of path){
        if(path.length>1&&mode!==group(i))continue;
        const op=P.press(game,i);
        if(!op)break;
        used.push(op);
        if(op==="soft"||op==="crisp")fly(i,game.order.at(-1));
        else effect(keys[i],op);
      }
      paint();
      if(!used.length)return;
      const what=used.at(-1);
      cue(({pour:"panPour",soft:"panLift",crisp:"panLift",flip:"panTurn",clear:"fieldStone",mix:"panTurn",spare:"panLift"})[what]||"tick",1+Math.min(used.length-1,5)*.05);
      const note={pour:"じゅわっ。ふちに泡が出るまで待とう。",mix:"まだとろとろ。寄せて、もう少し。",flip:"くるっ！　もう片面にも火を通そう。",wait:"もう、ひと息。",toast:"ふっくらは揃った！　もう少し焼こう。",clear:"次は端っこの弱火でやってみよう。",spare:"こっちは店の分。次は明るい色で舟へ。"};
      if(note[what])say(note[what],1170);
      else if(game.phase==="bake")say(used.length>1?"一気に"+used.length+"つ、舟にのった！":"あと"+(game.need*2-game.order.length)+"つ！",1250);
      if(game.phase==="dress"){
        say("焼けたっ！　仕上げはどうしましょう？");
        setTimeout(()=>{if(!ending&&game.phase==="dress"){if(pause)toggle(false);dress()}},400);
      }
    }
    function paint(){
      let risk=false,flip=false,puffy=false,brown=false,scorched=false,hot=false;
      for(const [i,b] of keys.entries()){
        const t=game.slots[i],pic=P.look(t),op=P.read(t),smoke=t&&t.age>=P.time.smoke&&pic!==6;
        const role=op==="flip"?"返す":op==="clear"?"焦げ":op==="soft"&&game.soft<game.need?"ふっくら":op==="crisp"?"こんがり":"";
        const sig=pic+"-"+role+"-"+!!smoke;
        if(b.dataset.state!==sig){
          b.dataset.state=sig;
          b.firstChild.dataset.pic=pic;b.dataset.op=op;
          b.classList.toggle("yp-smoke",!!smoke);
          b.lastChild.textContent=role;
          label(b,(i+1)+"番　"+(role||P.names[pic])+(smoke?"　焦げそう":""));
        }
        risk||=smoke;flip||=op==="flip";scorched||=op==="clear";puffy||=op==="soft";brown||=op==="crisp";hot||=!!t;
      }
      if(!game.started||performance.now()<notBefore)return;
      const msg=risk?"湯気が黒い。焦げるよ！":brown&&game.crisp<game.need?"今がこんがり、舟へ！":
        puffy&&game.soft<game.need?"ふっくらは今！　待つとこんがり。":flip?"泡の出たところを返してみよう。":
        scorched?"焦げた玉を押せば、また焼けるよ。":brown?"濃い色は店へ。次はきつね色で！":
        puffy?"もうちょっと待つと、こんがり。":hot?"ぷつぷつ言うまで、ひと息。":"空いた穴をなぞって、生地を流そう。";
      if(heatMsg!==msg){voice.textContent=heatMsg=msg}
    }
    function clock(now){
      if(!dlg.isConnected||state.player!==owner){leave();return}
      if(ending||game.phase!=="bake")return;
      if(!pause&&!document.hidden&&game.started){
        const span=last?Math.min(.24,(now-last)/1000):0;
        const sounds=P.tick(game,span*(slow ? .48 : 1));
        if(sounds.has("smoke")||sounds.has("clear"))cue("panHiss",.78);
        else if(sounds.has("flip"))cue("panBubble");
        else if(sounds.has("soft")||sounds.has("crisp"))cue("panHiss",sounds.has("crisp")?1.26:1);
        if(sounds.size||now>notBefore&&now-lastPaint>210){paint();lastPaint=now}
        last=now;
      }else last=0;
      raf=requestAnimationFrame(clock);
    }
    let lastPaint=0;
    function start(double){
      cancel();cancelAnimationFrame(raf);last=0;
      game=P.start(double);ending=false;
      frame.dataset.phase="bake";speed.hidden=help.hidden=false;
      grid=el("div","yp-grid");
      keys=P.heat.map((temp,i)=>{
        const b=add(grid,"hole","",null);
        b.append(ball(0),text("small","",""));
        b.dataset.index=i;b.dataset.hot=temp;
        return b;
      });
      cancel=stroke(grid,".yp-hole",group,apply,relocate);
      hint.replaceChildren(voice);work.replaceChildren(setOrder(),grid,hint,promise());
      paint();
      say(double?"「今度は八つ。友だちの分も！」":"「ふっくらとこんがり、二つずつお願い！」");
      keys[4].firstChild.classList.add("yp-first");
      raf=requestAnimationFrame(clock);
    }
    function dress(){
      cancel();cancelAnimationFrame(raf);
      frame.dataset.phase="dress";speed.hidden=help.hidden=true;
      const tray=el("div","yp-finish"),flavors=el("div","yp-flavors");
      const tools=["そのまま","ソース","鰹節マヨ"];
      const choose=i=>{
        brush=i;
        [...flavors.children].forEach((b,n)=>b.setAttribute("aria-pressed",String(n===i)));
      };
      for(const [i,n] of tools.entries()){
        const select=()=>{if(brush!==i){choose(i);cue("tick")}};
        finishButton(flavors,"choose",n,select).prepend(ball([5,7,8][i]));
      }
      const count=game.need;
      tray.dataset.count=count*2;
      keys=game.finish.map((type,i)=>{
        const b=add(tray,"piece","",null);
        b.dataset.index=i;
        b.append(ball(topPicture(i,count,type)));
        label(b,(i+1)+"個目　"+(i<count?"ふっくら":"こんがり"));
        return b;
      });
      cancel=stroke(tray,".yp-piece",()=>brush,(path,mode)=>{
        for(const i of path)if(P.top(game,i,mode)){
          keys[i].firstChild.dataset.pic=topPicture(i,count,mode);
          label(keys[i],(i+1)+"個目　"+tools[mode]);effect(keys[i],"finish");
        }
        voice.textContent=P.taste({recipe:game.finish.join(""),clean:!game.burnt});
        cue("panPour",1.3);
      });
      choose(brush);
      const bar=el("div","yp-buttons");
      finishButton(bar,"deliver","ふたりに渡す　›",()=>{const photo=P.pack(game);if(photo)deliver(photo)});
      voice.textContent="ひとつずつでも、なぞっても。好きな味に。";
      work.replaceChildren(tray,flavors,hint,bar,promise());
    }
    function save(photo){
      if(state.player!==owner)return {error:"旅の記録が変わりました。"};
      const previous=owner.stallPhoto;
      owner.stallPhoto=photo;
      let result;
      try{result=offer?offer.accept():saveGame()?{}:null}catch{}
      if(result&&!result.error)return result;
      if(previous===undefined)delete owner.stallPhoto;
      else owner.stallPhoto=previous;
      return result||{error:"写真を保存できませんでした。"};
    }
    function deliver(photo){
      cancel();
      if(ending||finished||state.player!==owner)return;
      const receipt=save(photo);
      if(receipt.error){
        const back=el("div","yp-buttons");
        add(back,"retry","もう一度",()=>deliver(photo));
        work.replaceChildren(boat(photo),text("p","yp-tip",receipt.error),back);
        return;
      }
      frame.dataset.phase="served";
      const card=el("div","yp-print"),scene=new Image();
      scene.alt="縁日のふたり";scene.src=root.StallKitchen.photo;
      card.append(scene,boat(photo),text("strong","","「"+P.taste(photo)+"」"));
      const reaction=game.burnt?"「あっ、こっちはカリッて音がした！」":"「ねえ、向こうの列にも教えてきていい？」";
      const reply=text("p","yp-reply",reaction);
      const buttons=el("div","yp-buttons");
      work.replaceChildren(card,reply);
      if(offer){
        const who=offer;
        finished=()=>who.thanks(receipt);
        work.append(text("strong","yp-sent",who.guest+"に"+who.name+"が届いた！　絆 ＋"+(receipt.after-receipt.before)));
        add(buttons,"deliver",who.guest+"のところへ　›",leave);
      }else{
        add(buttons,"again",game.need===2?"今度は八つ焼く":"もう一舟焼く",()=>start(true));
        add(buttons,"deliver","店先に戻る",leave);
        if(canShare())add(work,"share","ピヨグラムに載せる　›",()=>share(dlg,leave));
      }
      work.append(buttons);
      cue("panServe");
    }
    start(false);document.body.append(dlg);dlg.showModal();
  }
  root.StallKitchen={open,card,boat,available,photo,photos,subject,reply,decorate};
})(window);
