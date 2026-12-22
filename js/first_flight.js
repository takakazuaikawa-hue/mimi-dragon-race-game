// 行き倒れ同然で流れ着いた朝、ミミが港で見上げた竜。券とは独立した最初の観戦記録。
// ★流れ着いたわけは語らない（ユーザー設定）。無一文・空腹・ぼろぼろの服だけを見せる。
// 見た子と実際に選んだ子は別々に扱う。出走・賭式・手帖の枠に影響させない。
(function (root) {
  "use strict";
  const bay = "images/story/late/island_new_dawn.webp";
  // said＝第１話で、追った竜によって変わる台詞。声の台帳が文をそのまま拾うので、組み立てずに書く。
  const birds = [
    { id: "rubel", wing: "赤い翼", word: "あっ、速い！　まっすぐ、屋根の上を抜けてく……！", point: "最初の直線",
      said: [
        { s: "narrator", t: "赤い翼の竜を追って、港から坂の上まで。日が傾くころ、大きな門の前で、ミミはとうとう倒れた。" },
        { s: "mimi", t: "あっ、朝の赤い翼！　わたし、あの子を追いかけて、ここまで来たんです……！" },
        { s: "sake", t: "ルベルだ。このあと走る。八頭で競って、一着を当てたやつには、賭けた分が何倍にもなって返る。" }
      ] },
    { id: "rosso", wing: "緑の翼", word: "ぶつかるっ！　……えっ、あの速さで曲がれるの！？", point: "大旋回",
      said: [
        { s: "narrator", t: "緑の翼の竜を追って、港から坂の上まで。日が傾くころ、大きな門の前で、ミミはとうとう倒れた。" },
        { s: "mimi", t: "あっ、朝の緑の翼！　わたし、あの子を追いかけて、ここまで来たんです……！" },
        { s: "sake", t: "ロッソだ。このあと走る。八頭で競って、一着を当てたやつには、賭けた分が何倍にもなって返る。" }
      ] }
  ];
  const dragon = id => typeof DRAGONS !== "undefined" && DRAGONS.find(d => d.id === id);
  const chosen = p => birds.find(b => p?.firstFlight?.id === b.id);
  const firstTime = () => !state.ui.hasSavedJourney && !state.player.firstFlight &&
    !state.player.completedRaces && !state.player.flags?._chapter_intro_1;
  const shortName = d => typeof commentaryName === "function" ? commentaryName(d.id) : d.name.replace(/^.*竜(?=.)/, "");

  // おなじ竜をリグと立ち絵で先読み。回線が遅くても操作は待たせない。
  function load(bird) {
    const art = new Image();
    art.src = "images/dragons/" + bird.id + ".png?v=" + (typeof RC_DRAGON_ART_V === "undefined" ? 1 : RC_DRAGON_ART_V);
    return { ...bird, art, rig: typeof _rcDragonRigV2 === "function" ? _rcDragonRigV2(bird.id) : null };
  }

  function show(replay = false) {
    const host = document.getElementById("app");
    if (!host || host.querySelector(".ff-scene")) return;
    const p = state.player;
    const layer = el("dialog", "ff-scene");
    layer.setAttribute("aria-label", "プロローグ　流れ着いた朝");
    layer.dataset.step = "dark";
    layer.innerHTML =
      '<div class="ff-harbor" aria-hidden="true"></div>' +
      '<div class="ff-lines" hidden></div>' +
      '<div class="ff-shade" aria-hidden="true"><img alt="" src="images/dragons/rubel.png"></div>' +
      '<div class="ff-lids" aria-hidden="true"></div>' +
      '<div class="ff-stamp"><span>PROLOGUE</span>崑崙島　流れ着いた朝</div>' +
      '<button class="ff-exit">' + (replay ? "閉じる" : "スキップ") + '</button>' +
      '<div class="ff-words" aria-live="polite"><p></p>' +
      '<button class="ff-next"></button>' +
      '<button class="ff-other" hidden><img alt=""><span></span></button></div>';
    host.append(layer);
    const view = layer.querySelector(".ff-lines");
    const text = layer.querySelector(".ff-words p"), next = layer.querySelector(".ff-next");
    const exit = layer.querySelector(".ff-exit"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const compare = layer.querySelector('.ff-other');
    let active, started = 0, branch = 0, frameId, wind, leaving = false;
    const flights = birds.map(load);
    const scene = new Image();
    scene.src = bay;
    const stop = () => {
      cancelAnimationFrame(frameId);
      wind?.stop();
      wind = null;
    };
    const finish = follow => {
      if (leaving) return;
      leaving = true;
      stop();
      if (layer.open && typeof layer.close === "function") layer.close();
      layer.remove();
      if (replay || state.player !== p) return;
      p.firstFlight = { id: follow && active ? active.id : null };
      if (typeof saveGame === "function") saveGame();
      // 飛ばした人も、サケとの出会いへ。初戦の前に行き先の多いホームへ放り出さない。
      renderStoryChapter("1");
    };
    function paint(now) {
      if (!layer.isConnected || leaving) { stop(); return; }
      const t = still ? 1.5 : (now - started) / 1000;
      const pass = !active ? 0 : still ? 1 : Math.min(1, (now - branch) / 730);
      let waiting = false;
      flights.forEach((b, i) => {
        if (b !== active && pass === 1) return;
        const cv = b.cv, ctx = cv.getContext("2d");
        if (!ctx) return;
        const focus = active === b ? pass : 0, u = t * (i ? 1.29 : .98);
        const arrival = 1 - Math.pow(Math.max(0, 1 - Math.max(0, t - i * .21) / 1.08), 3);
        const x = (i ? 158 + 31 * Math.sin(u) : 222 + 32 * Math.sin(u)) - 340 * (1 - arrival);
        const y = 94 + (i ? 14 * Math.sin(u * 1.69) : 4 * Math.sin(2 * u)) + 2.7 * Math.sin(u * 3.1);
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.save();
        ctx.scale(2, 2);
        // 赤は直線を鋭く抜け、緑は手すりをかすめて切り返す。
        const arc = Math.sin(Math.PI * focus);
        ctx.translate(x * (1 - focus) + 198 * focus + (i ? 14 : 32) * arc, y + (i ? 18 : -7) * arc);
        ctx.rotate(i ? .14 * Math.cos(u * 1.69) - .11 - .24 * arc : -.035);
        const width = (i ? 213 : 233) + focus * (i ? 78 : 57);
        if (b.rig?.ok && typeof rcDrawDragonRigV2 === "function" && root.RC_USE_V2RIG !== false) {
          const box = b.rig.rig._bbox, height = width * box.h / box.w;
          rcDrawDragonRigV2(ctx, { id: b.id, x: width * .5 - 4, y: height * .5 - 2,
            scale: height / RC_DSP_H, color: dragon(b.id).color, gait: t * (i ? 2.9 : 2.42) + i * 2.4 });
          b.button.classList.add("ff-loaded");
        } else if (b.art.complete && b.art.naturalWidth) {
          const h = width * b.art.naturalHeight / b.art.naturalWidth;
          ctx.drawImage(b.art, -width / 2, -h / 2, width, h);
          b.button.classList.add("ff-loaded");
        } else waiting = waiting || !b.art.complete;
        ctx.restore();
      });
      if (!still && !document.hidden) {
        if (t < 2.6 || (active && pass < 1)) wind?.follow(.61, Math.sin(t * 2), .55, .1, 0, Math.abs(Math.sin(t * 3)), 0, 0, 0);
      }
      if (!still || waiting) frameId = requestAnimationFrame(paint);
    }
    function choose(b) {
      if (leaving || active === b) return;
      branch = performance.now();
      active = b;
      layer.dataset.step = "watch";
      for (const other of flights) {
        other.button.disabled = true;
        other.button.classList.toggle("ff-near", other === b);
        other.button.classList.toggle("ff-away", other !== b);
      }
      // 最初のタップではまだ決まらない。両方見て「この子を追って」を押した時だけ覚える。
      const second = flights.find(f => f !== b);
      compare.hidden = false;
      compare.querySelector("img").src = second.art.src;
      compare.querySelector("span").textContent = second.wing + "も見てみる";
      compare.onclick = () => choose(second);
      text.textContent = b.word;
      next.innerHTML = (replay ? "物語へ戻る" : "この子を追って、レース場へ") + '<span aria-hidden="true"> ›</span>';
      next.hidden = false;
      next.focus({ preventScroll: true });
      next.onclick = () => finish(true);
      root.Sfx?.playWing?.(.78, b.id === "rubel" ? .82 : .94, true);
      if (still) { cancelAnimationFrame(frameId); paint(branch); }
    }
    function peek() {
      if (leaving || layer.dataset.step !== "wake") return;
      layer.dataset.step = "fly";
      layer.onclick = null;
      text.innerHTML = 'うそ。竜が、空を駆けてる……！<small>目で追いたい竜に触れる</small>';
      next.hidden = true;
      view.hidden = false;
      flights.forEach(b => {
        const button = el("button", "ff-dragon ff-" + b.id);
        button.setAttribute("aria-label", b.wing + "の竜を追う");
        button.innerHTML = '<canvas width="800" height="388" aria-hidden="true"></canvas><span>' + b.wing + '</span>';
        b.button = button;
        b.cv = button.querySelector("canvas");
        button.onclick = () => choose(b);
        view.appendChild(button);
      });
      started = performance.now();
      if (!still) wind = root.Sfx?.openingWind?.();
      flights[0].button.focus({ preventScroll: true });
      paint(started);
    }
    let origin;
    view.onpointerdown = e => {
      if (active && e.isPrimary && e.button === 0) origin = [e.pointerId,e.clientX,e.clientY];
    };
    view.onpointercancel = () => { origin = null; };
    view.onpointerup = e => {
      if (!origin || e.pointerId !== origin[0]) return;
      const dx = e.clientX-origin[1], dy = e.clientY-origin[2];
      origin = null;
      if (Math.abs(dx) > Math.max(32,Math.abs(dy)*1.4)) compare.click();
    };
    // 目が覚めるまで。わけは言わず、いまのミミに分かることだけを一つずつ。
    const waking = [
      { step: "dark", t: "ざざん……。　ざざん……。", go: "……" },
      { step: "dark", t: "……おなか、すいた。", go: "目をあける" },
      { step: "wake", t: "知らない海。知らない島。<br>……流れ着いた、みたいです。", go: "起き上がる" },
      { step: "wake", t: "服は、ぼろぼろ。<br>お財布からは、砂がさらさら。", go: "とほうにくれる" },
      { step: "wake", shade: true, t: "……えっ？<br>いま、頭の上を、大きな影が。", go: "空を見上げる" }
    ];
    let beat = -1;
    const wake = () => {
      if (leaving) return;
      const b = waking[++beat];
      if (!b) { peek(); return; }
      layer.dataset.step = b.step;
      layer.dataset.beat = beat;
      layer.classList.toggle("ff-shaded", !!b.shade);
      text.innerHTML = b.t;
      next.innerHTML = b.go + '<span aria-hidden="true"> ›</span>';
      if (b.shade) root.Sfx?.playWing?.(.78, .82, true);
      if (!still) { text.classList.remove("ff-say"); void text.offsetWidth; text.classList.add("ff-say"); }
    };
    wake();
    // 画面のどこを押しても進む（スキップは別）。竜を選ぶ場面からは竜だけが当たり。
    layer.onclick = e => { if (!e.target.closest(".ff-exit")) wake(); };
    exit.onclick = () => finish(false);
    layer.oncancel = e => { e.preventDefault(); finish(false); };
    layer.onkeydown = e => {
      if (e.repeat) { e.preventDefault(); return; }
      if (view.hidden) return;
      if (active && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault(); compare.click(); return;
      }
      if (active) return;
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        flights[e.key === "ArrowUp" ? 0 : 1].button.focus({ preventScroll: true });
      }
    };
    if (typeof layer.showModal === "function") layer.showModal(); else layer.setAttribute("open", "");
    next.focus({ preventScroll: true });
    root.Sfx?.prepareRaceAudio?.();
  }

  // この時点の保存は初戦に一度だけ。次のレースの state.current を読み直さない。
  function record(p, c) {
    if (p.completedRaces !== 1 || !c?.settled || !c.betResult || !c.raceResult) return;
    const f = p.firstFlight || (p.firstFlight = { id: null });
    const rows = c.raceResult.entries;
    const observed = chosen(p);
    const picks = c.bet.selections.map(id => rows.find(row => row.dragon.id === id)).filter(Boolean);
    const focus = observed && rows.find(row => row.dragon.id === observed.id);
    const subject = focus || picks[0];
    if (!subject || f.race) return;
    const id = subject.dragon.id;
    const split = typeof raceSplitRanks === "function" && c.timeline ? raceSplitRanks(c, id) : null;
    f.race = { id: c.race.id, subject: id, rank: subject.rank, early: split?.early, mid: split?.mid,
      hit: !!c.betResult.hit, type: c.bet.type, picks: picks.map(x => ({ id: x.dragon.id, rank: x.rank })) };
    const cinema = root.ShinganCinema;
    if (cinema?.filmOf && rows.length === 8) {
      const tape = cinema.filmOf(c.race, c.raceResult);
      if (verified(tape, f.race)) { f.film = tape; keepPlaces(f,c); }
    }
  }
  // 朝に追った子、買った子、サケに話したくなった子は同じでなくていい。
  // 初戦の中継の通過順を二つずつ。再抽選せず、後のレースの state.current も読まない。
  function keepPlaces(f,c) {
    if (!f.film || !c.timeline || typeof raceSplitRanks !== "function") return;
    const pass = f.film.rows.map(([id]) => {
      const r = raceSplitRanks(c,id);
      return r ? [r.early,r.mid] : null;
    });
    if (pass.every(row => row)) f.pass = pass;
  }
  function runners(p) {
    const f = p?.firstFlight;
    if (!run(p) || !verified(f.film,f.race)) return [];
    const pass = f.pass;
    const readable = Array.isArray(pass) && pass.length === 8 &&
      pass.every(pair => Array.isArray(pair) && pair.length === 2 && pair.every(n => Number.isInteger(n) && n >= 1 && n <= 8)) &&
      [0,1].every(i => new Set(pass.map(pair => pair[i])).size === 8);
    return f.film.rows.map(([id],i) => {
      const d = dragon(id);
      const [early,mid] = readable ? pass[i] : [];
      const name = id === "poro" && typeof poroFound === "function" && !poroFound() ? (typeof PORO_UNNAMED === "string" ? PORO_UNNAMED : "ちび紫竜") : shortName(d);
      const betOn = Array.isArray(f.race.picks) && f.race.picks.some(pick => pick?.id === id && pick.rank === i+1);
      const trace = readable ? early + "番手 → " + mid + "番手 → " : "";
      return {id,name,full:d.name,rank:i+1,early,mid,met:chosen(p)?.id === id,hit:f.race.hit,betOn,trace:trace+(i+1)+"着"};
    });
  }
  function told(p) {
    const id = p?.firstFlight?.told;
    return id && runners(p).find(r=>r.id===id);
  }
  function remember(p,id) {
    const r = runners(p).find(r=>r.id===id);
    if (!r) return null;
    p.firstFlight.told = id;
    if (typeof kikoSerialDone === "function" ? !kikoSerialDone("s01") : typeof getStoryFlag === "function" && !getStoryFlag("kikoStarted")) {
      p.firstFlight.firstArticle = id;
    }
    return r;
  }
  // 初戦の日の紙面。朝に追った竜、買った竜、屋台で話した竜は同じとは限らない。
  // 「ちび紫竜」は鑑定が終わった後も、あの日の出走表どおりに残す。
  function forArticle(p) {
    const id = p?.firstFlight?.firstArticle;
    const a = id && runners(p).find(r=>r.id===id);
    const spoken = !!a;
    const r = a || run(p);
    if (!r) return null;
    const unnamed = r.id === "poro";
    const name = unnamed ? typeof PORO_UNNAMED === "string" ? PORO_UNNAMED : "ちび紫竜" : r.name;
    return {...r,spoken,unnamed,name};
  }
  function answer(r) {
    if (!r) return {
      s:"mimi", e:"panic", t:"ひとりに決められませんっ。あの、次も、八頭いっぺんに走るんですよね……？"
    };
    const who = (r.met ? "朝の" : "") + r.name;
    let text;
    if (r.id === "poro" && typeof poroFound === "function" && !poroFound())
      text = "あの、ちっちゃい紫の子です。名前を呼んであげたくて……。でも、ここにも「"+r.name+"」としか……。";
    else if (r.early === 1 && r.mid === 1 && r.rank === 1)
      text = who+"です！　ずーっと先頭で。追いつかれないか、こっちが息を止めてましたっ。";
    else if (r.early === 1 && r.rank > 1)
      text = who+"です。"+(r.mid===1?"終盤に入るまで":"最初は")+"、先頭で……。目をつむると、今もあの子がいちばん前にいるんです。";
    else if (r.mid < r.early && r.rank === 1)
      text = who+"です！　"+r.early+"番手から、"+r.mid+"番手に上がったところで、わたし、もう立ってましたっ！";
    else if (r.mid > r.rank)
      text = who+"です！　最後に"+(r.mid-r.rank)+"頭も抜いて、"+r.rank+"着！　わたし、足に力が入っちゃって……！";
    else if (r.rank === 8)
      text = who+"です。みんな、一着の子のほうを向いちゃったから。わたしが名前を呼ばなきゃって。";
    else if (!r.betOn)
      text = who+"です。ずっと名前を呼んでたのに、券を見たら、別の子を買ってたんです……。";
    else if (r.hit)
      text = who+"ですっ！　わたしの券、当たりました！　あっ、握りしめて、こんなにしわしわに……。";
    else
      text = who+"です。"+r.rank+"着でした。……あとちょっと、わたしの声で押せないかなあって。";
    return {s:"mimi", t:text, e:r.rank===1||r.mid>r.rank?"happy":"default"};
  }
  function point(p) {
    const choices=runners(p);
    if (!choices.length) return Promise.resolve(null);
    if (root.Dialogue?.isFast?.()) return Promise.resolve(choices.find(r=>r.id===p.firstFlight.race.subject));
    return new Promise(resolve=>{
      const page=document.createElement("dialog");
      page.className="ff-tell";
      page.setAttribute("aria-label","サケに話す竜");
      const cap=document.createElement("h2");cap.textContent="わたしが、いちばん気になったのは……";
      const grid=document.createElement("div");
      const none=document.createElement("button");none.type="button";none.textContent="ひとりに決められませんっ！";
      page.append(cap,grid,none);
      let done=false;
      const pick=id=>{
        if(done)return;
        done=true;
        const r=state.player===p && id ? remember(p,id) : null;
        if(r){try { root.Sfx?.play?.("tick"); if(typeof saveGame==="function")saveGame(); } catch(_) {}}
        if(page.open)page.close();
        page.remove();resolve(r);
      };
      for(const r of choices){
        const b=document.createElement("button");b.type="button";b.dataset.id=r.id;
        const im=new Image();im.alt="";im.src="images/dragons/"+r.id+".png";
        const name=document.createElement("b");name.textContent=r.name;
        const pos=document.createElement("span");pos.textContent=r.rank+"着";
        b.setAttribute("aria-label",r.name+"の走りを話す　"+r.trace);
        b.append(im,name,pos);
        b.onclick=()=>pick(r.id);grid.append(b);
      }
      none.onclick=()=>pick();
      page.oncancel=e=>{e.preventDefault();pick();};
      page.onclose=()=>pick();
      document.body.append(page);page.showModal();
      const first = [...grid.children].find(b=>b.dataset.id===p.firstFlight.race.subject);
      first?.focus({preventScroll:true});
    });
  }

  // 食堂の借用書。一戦を終えた後の残りは暮らしと同じ値。贈り物の会話では金銭を動かさない。
  function balance() {
    if(typeof mimiDebtLeft !== "function" || typeof MIMI_DEBT0 !== "number") return;
    const left=mimiDebtLeft();
    return {left,owed:MIMI_DEBT0,paid:Math.max(0,MIMI_DEBT0-left),total:MIMI_DEBT_TOTAL,covered:MIMI_DEBT_COVERED};
  }
  function receipt(paper,side) {
    const bill=balance();
    if(!bill)return;
    const amount=n=>Number(n).toLocaleString("ja-JP");
    const row=(k,v)=>{
      const line=document.createElement("div"),a=document.createElement("span"),b=document.createElement("b");
      a.textContent=k;b.textContent=v;
      line.append(a,b);paper.append(line);
    };
    paper.replaceChildren();
    paper.className="ff-bill ff-"+side;
    const header=document.createElement("small");
    header.textContent=side==="front"?"借 用 書　／　ミミ 様":"返 済 控　／　ミミ 様";
    paper.append(header);
    if(side==="front"){
      row("船賃・宿代・装備代",amount(bill.total));
      const fold=document.createElement("i");fold.textContent="裏にも続く";paper.append(fold);
    }else{
      row("サケの立て替え",amount(bill.covered));
      row("村に返す分",amount(bill.owed));
      row("返した分","−"+amount(bill.paid));
      row("村に返す残り",amount(bill.left));
    }
  }
  function slip(host,key){
    host.querySelector(".ff-bill")?.remove();
    if(key!=="front" && key!=="back")return;
    const paper=document.createElement("section");
    receipt(paper,key);
    if(paper.firstChild)host.append(paper);
  }
  function storyLoan() {
    const firstNote = {s:"sake",t:"……おい、ミミ。出走表の下に、もう一枚くっついてるぞ。",action:"紙をはがす"};
    return [firstNote,
      {s:"mimi",e:"panic",t:"わたしの借用書……さ、三百万！？　待ってください、もう一回、ゼロを……！",folio:"front",action:"裏を返す"},
      {s:"sake",t:"二百九十七万は私が立て替えた。お前はまず、村に三万だ。勝ち星も、覚えた竜の数も返済に入るぞ。",folio:"back"},
      {s:"mimi",t:"もう、こんなに引いてある……。サケさん。村にも、サケさんにも、ちゃんと返しますっ。",e:"default"}
    ];
  }
  // 暮らしの同じ控え。資産の内訳はスミカの場面まで開かない。
  function ledger(host) {
    if (!host || !balance()) return;
    const page=document.createElement("dialog");
    page.className="ff-ledger";page.setAttribute("aria-label","村への借り");
    const close=document.createElement("button");
    close.type="button";close.className="ff-ledger-close";close.textContent="×";
    close.setAttribute("aria-label","暮らしに戻る");
    close.onclick=()=>page.close();
    const paper=document.createElement("section");receipt(paper,"back");
    const note=document.createElement("p");
    const {left}=balance();
    const waits=typeof mimiDebtAwaitsWin==="function"&&mimiDebtAwaitsWin();
    const win=typeof mimiDebtWon==="function"&&mimiDebtWon();
    note.textContent=waits?"サケ「あとひとつだ。単勝で、一着を当ててこい。」":
      left>0?"サケ「新しい竜を覚えるのも、勝ち星を挙げるのも返済だ。"+(win?"":"最後のひと口は単勝で一勝だぞ。")+"」":
      "サケ「村への三万は、これでおしまいだ。」";
    const go=document.createElement("button");
    go.type="button";go.className="ff-ledger-go";
    const label=waits?"単勝を狙うレースを選ぶ":"次のレースを選ぶ";
    const trip=left>0 && root.JourneyLinks?.race(label);
    go.textContent=left>0?(trip?.name||label):"暮らしに戻る";
    go.onclick=()=>{
      if(!host.isConnected)return page.close();
      page.close();
      if(left>0)trip ? trip.go() : renderRaceSelect();
    };
    const foot=document.createElement("small");
    foot.textContent="お財布のコインは、食事や買い物に使えます。";
    page.append(close,paper,note,foot,go);page.onclose=()=>page.remove();
    document.body.append(page);page.showModal();
  }

  function verified(tape, race) {
    return !!(race && root.ShinganCinema?.agrees?.(tape, {
      raceId: race.id, selections: [{ dragonId: race.subject, rank: race.rank }]
    }));
  }
  function reel(p) {
    const r = run(p), f = p?.firstFlight;
    return r && verified(f.film, f.race) ? { ...r, film:f.film } : null;
  }
  function filmButton(p, next, focus) {
    const r = focus ? runners(p).find(d=>d.id===focus) : run(p), f = p?.firstFlight;
    if (!r || !verified(f.film, f.race)) return null;
    const btn = el("button", "ff-film");
    btn.innerHTML = '<img src="images/dragons/' + r.id + '.png" alt="">' +
      '<span><b>初戦の' + r.name + 'を追いかける</b><small>' + r.trace + '</small></span><i aria-hidden="true">▶</i>';
    btn.onclick = async () => {
      if (btn.disabled || !btn.isConnected) return;
      const cinema = root.ShinganCinema;
      btn.disabled = true;
      try {
        await cinema.show(cinema.ordinary(f.film), {
          notebook:true, focus:r.id, title:"はじめてのレース　" + r.full, next
        });
      } finally {
        btn.disabled = false;
        if (btn.isConnected) btn.focus({ preventScroll:true });
      }
    };
    return btn;
  }
  function run(p) {
    // 読み込んだセーブをそのまま紙面の文面やパスに渡さない。
    const a = p?.firstFlight?.race, d = a && dragon(a.subject);
    if (!d || !Number.isInteger(a.rank) || a.rank < 1 || a.rank > 8 || typeof a.hit !== "boolean") return null;
    const valid = n => Number.isInteger(n) && n > 0 && n <= 8;
    const trace = valid(a.early) && valid(a.mid) ? a.early + "番手 → " + a.mid + "番手 → " : "";
    const name = shortName(d);
    const met = chosen(p)?.id === d.id;
    return { id: d.id, name, full: d.name, met, rank: a.rank, hit: a.hit, early: a.early, mid: a.mid,
      trace: trace + a.rank + "着", betOn: Array.isArray(a.picks) && a.picks.some(x => x?.id === d.id) };
  }
  function meeting(p, lines) {
    const b = chosen(p);
    if (!b) return lines;
    return lines.map(line => {
      const said = line.shot === "first-meeting-gate" || (line.shot === "opening-race-pass" && line.s !== "narrator");
      const mine = said && b.said.find(x => x.s === line.s);
      return mine ? { ...line, t: mine.t } : line;
    });
  }
  function mark(p, id) {
    // 朝に見た二頭とも目印を出す。どちらを買うかは、二つの飛び方とコースから自分で決める。
    const b = !p.completedRaces && chosen(p) && birds.find(x => x.id === id);
    return b ? '<span class="ff-mark">朝の' + b.wing + '・' + b.point + 'に注目</span>' : "";
  }
  // 初戦の出走表で、サケが横から一言ずつ。選ぶのは「一着の一頭」だけにする。
  function coach(p, sorted) {
    if (p.completedRaces || typeof chapterRead !== "function" || !chapterRead("1")) return null;
    const box = el("section", "ff-coach");
    box.setAttribute("aria-live", "polite");
    box.innerHTML = '<i aria-hidden="true"></i><div><b>サケ</b><p></p></div>';
    const say = box.querySelector("p"), both = birds.every(b => sorted.some(o => o.dragonId === b.id));
    box.update = id => {
      const o = sorted.find(x => x.dragonId === id);
      box.classList.toggle("ff-decided", !!o);
      say.innerHTML = o
        ? shortName(dragon(id)) + "だな。当てれば<strong>" + o.winOdds.toFixed(1) + "倍</strong>だ。" +
          (o.popularityRank === 1 ? "みんなが来ると思ってる。だから、返りは小さい。" : "本命ほど人気はない。そのぶん、返りが大きい。") +
          "<br>決めたら、下の金色のボタンを押せ。"
        : "一着だと思う竜を、<strong>一頭</strong>選べ。<br>" +
          (both ? "赤いルベルは直線、緑のロッソは旋回が得意だ。" : "") +
          "<br>右の数字は、当てた時の倍率。小さいほど人気だ。";
    };
    box.update();
    return box;
  }
  // 二戦め・三戦めは、新しい券をひとつずつサケが教える。
  function stepUp(no) {
    const words = { 2: (state.player.wins ? "いい目をしてる。もう一つ、賭け方を教えておく。" : "一着は難しい、って顔だな。") + "<strong>複勝</strong>なら、三着までに入れば当たりだ。<br>そのぶん、倍率は小さい。上の札で選べる。",
      3: "<strong>ワイド</strong>も試せるぞ。二頭選んで、二頭とも三着以内なら当たりだ。<br>迷ったら「相談」で、竜のことを調べてから決めろ。" }[no];
    if (!words) return null;
    const box = el("section", "ff-coach");
    box.innerHTML = '<i aria-hidden="true"></i><div><b>サケ</b><p>' + words + '</p></div>';
    return box;
  }
  function replayButton(p) {
    const r = run(p);
    const btn = el("button", "ff-replay");
    btn.innerHTML = '<img alt="" src="' + bay + '"><span><small>PROLOGUE</small>流れ着いた朝' +
      (r ? '<em>' + (r.met ? "朝に追った" : "初めて選んだ") + r.name + '　' + r.rank + '着</em>' : '') + '</span><i>再生 ›</i>';
    btn.onclick = () => show(true);
    return btn;
  }
  root.FirstFlight = { show, firstTime, record, run, reel, storyLoan, slip, ledger, receipt, runners, remember, point, told, forArticle, answer, meeting, mark, coach, stepUp, replayButton, filmButton };
})(window);
