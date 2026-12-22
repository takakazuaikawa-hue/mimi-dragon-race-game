// =========================================================================
// ui_meta.js — ホームのメタ収集画面（目標クエスト／食事みみしんぼ）。
// =========================================================================
// ★ui_render.js から“ロジック無改変で抽出”した分割ファイル（CODEMAP §6 の段階分割・第1弾）。
//   renderGoals / renderMeals / showMealDetail と _mealTab を移しただけ＝中身は一切変えていない。
//   参照（state / el / beginScreen / GOALS・GOAL_PHASES・goalDone・nextGoal・goalsStats /
//   MEALS系 mealStatsAll・MEAL_TIERS・mealsByTier・mealUnlocked・mealTierStats・mealEaten・
//   mealSolved・eatMeal・solveMeal / Sfx）はすべてグローバル共有なので、別ファイルでも不変。
//   呼び出し元：ホームの🎯チップ・🍽️食事ナビ（renderHome）／nav.js の screenMap（いずれも call-time 解決）。
// 関連：js/goals.js（GOALS/達成判定）・js/meals.js（MEALS/eat・guess判定）・docs/CODEMAP.md §6
// =========================================================================

// 🎯 目標（クエスト）一覧＝ホーム左上チップのドリルダウン先。段（物語進行）ごとに達成/挑戦中/未達を表示。
// 完全に表示専用＝goals.js の done(state) を読むだけ。js/goals.js
// Fourth chapter's destinations share the real map/scout gates. This screen
// never purchases, scouts, confirms a discovery, or changes chapter progress.
// Turn the page straight to an action the player can take. No new quest flags.
// The same entry points are used by a finding in the notebook and by Aya.
function appendNextStoryEncounter(host, allowed) {
  if (typeof nextUnreadChapter !== "function" || typeof renderStoryChapter !== "function") return false;
  const next = nextUnreadChapter();
  const path = typeof chapterDestination === "function" && chapterDestination();
  const id = next ? String(next.id) : path && path.id;
  if (!(allowed || ["4","5"]).includes(id)) return false;
  if (next || path?.type === "place") {
    const step = el("button","ff-invite ff-invite-" + id);
    const call = id === "4" ? "スタンドの上から、楽しそうな声がする" : next ? "観客席に、見覚えのある人がいる" : "崖の上に、誰かいる";
    step.appendChild(el("small", null, call));
    step.appendChild(el("b", null, (next ? "第" + id + "話の出会いへ" : path.label) + "　›"));
    step.onclick = next ? () => renderStoryChapter(id) : path.go;
    host.appendChild(step);
    return true;
  }
  if (!path || !["race","meal","wallet","detour"].includes(path.type)) return false;
  const race = path.type !== "detour";
  const line = race && chapterGapLeft(String(id - 1)) > 1 ? path.home : race ? (id === "4" ? "次の一戦のあと、スタンドの上段へ" : "次の一戦のあと、レース場の見える崖へ") :
    id === "4" ? "ほかの寄り道を探す" : "次の取材先を探す";
  journeyAction(host, line, path.label, path.go);
  return true;
}

function journeyAction(host, text, label, go) {
  const row = el("button", "jj-row");
  row.appendChild(el("span", null, text));
  row.appendChild(el("strong", null, label + " ›"));
  row.onclick = go;
  host.appendChild(row);
  return row;
}

function journeyRace(host, previous, needPage=false) {
  if (!chapterRaceHint(previous) && !needPage) return;
  const broke = typeof playerBroke === "function" && playerBroke();
  const hungry = typeof hungryNeedsMeal === "function" && hungryNeedsMeal();
  const p = state.player, read = previous === "4" && makuraPostReviewed(p);
  const called = previous === "4" && window.MakuraSignal?.chosen(p);
  const picture = read && p.makuraPostMemory?.subject?.kind==="raceFrame"
    && window.MakuraCamera?.photo(p,p.makuraPostMemory.subject.id);
  const name = picture ? picture.name : called?.name;
  const go = !broke && name && window.JourneyLinks?.followRunner?.(picture?.dragonId || called.id);
  const text = go ? (picture ? "写真の" : "名前を呼んだ") + name + "をもう一度見たい" :
    needPage ? "外れた予想も、結果から手帖に残せる" : previous === "3" ? "応援したい竜を探しに、一戦" : "次はどの子を取材しよう？";
  const button=journeyAction(host, text, broke ? "村を頼る" : hungry ? "先に食事" : "出走表へ", go ? go.go :
    () => window.JourneyLinks?.race ? JourneyLinks.race().go() : broke ? renderHome() : hungry ? renderMeals() : renderRaceSelect());
  if (go) {
    button.classList.add("jj-runner");
    const icon=el("img"); icon.src="images/dragons/"+(picture?.dragonId || called.id)+".png";icon.alt="";button.prepend(icon);
    if (needPage) button.querySelector("span").appendChild(el("small",null,"当たっても外れても、結果で手帖に残せるよ"));
  }
}

function journeyPlace(host, image, title, subtitle, go) {
  const button = el("button", "jj-place");
  const photo = el("img"); photo.src = image; photo.alt = "";
  button.appendChild(photo);
  const words = el("span");
  words.appendChild(el("b", null, title));
  words.appendChild(el("small", null, subtitle));
  button.appendChild(words);
  button.onclick = go;
  host.appendChild(button);
  return button;
}

function journeyClue(host, player, id) {
  const route = {
    water: ["屋台の水は、どこから？", "market", "water_jars", "霧待ち市場で水甕を見る", "tanada", "water_fork", "棚田の分かれ道へ"],
    dragon_trace: ["水際で止まった爪あと", "ryu_mizunomi", "trace_toes", "竜の水のみ場へ", "kazami_yagura", "trace_quill", "風見の櫓から眺める"],
    legend_ring: ["これは飾り？　道具？", "furununo", "ring_rubbing", "夜市の古布屋へ", "kirimina", "ring_mending", "霧港で舟乗りの話を聞く"]
  }[id];
  if (!route || typeof IslandDiscovery === "undefined") return;
  const { evidence } = IslandDiscovery.normalize(player.islandDiscovery);
  const done = IslandDiscovery.exportDiscoveries(player.islandDiscovery).some(f => f.caseId === id);
  const next = !evidence.includes(route[2]) ? 1 : route[4] && !evidence.includes(route[5]) ? 4 : 0;
  const spot = route[next || 1], def = KONRON_SPOTS[spot];
  const open = def && (!window._kmSpotOpen || _kmSpotOpen(def) && _kmHiddenQuiet(spot));
  const resume = done || !next || (!open && next === 4);
  if (!open && !resume) return;
  const count = [route[2],route[5]].filter(key=>key && evidence.includes(key)).length;
  const subtitle = done ? "✓ 発見した場所を読み返す" :
    resume && count < 2 ? "手掛かり 1／2 · 続きの場所が開く条件" :
    resume ? "二つの手掛かりを手帖で見比べる" :
    (count ? "手掛かり " + count + "／2 · " : "") + route[next+2];
  const card = journeyPlace(host, def.photo, route[0], subtitle, () => {
    if (resume) { renderIslandDiscovery(id); return; }
    if (count) window.JourneyLinks?.remember("discovery",id);
    if (!kmGotoSpot(spot, {observeId:route[next+1]})) renderKonronMap();
  });
  if (done) card.classList.add("done");
  // 読んだ人が場所を教えてくれたときだけ、その返事と次の写真をつなぐ。
  const letter=player.makuraPostMemory;
  if (!done && next && letter && typeof myPostReplies==="function" && typeof myPosts==="function") {
    const post=myPosts().find(post=>post.id===letter.id);
    const r=post && myPostReplies(post).find(r=>r.spotId===spot);
    if(r) {
      const label=el("small","jj-from");label.textContent=r.by+"の便り";
      card.querySelector("b").before(label);
      card.classList.add("jj-from-post");host.prepend(card);
    }
  }
}

function renderChapterThreeJourney(revisit) {
  if (typeof chapterRead !== "function" || !chapterRead("3")) { renderGoals(); return; }
  if (chapterRead("4")) { renderChapterFourJourney(); return; }
  if (revisit !== true && chapterAvailable("4")) { renderStoryChapter("4"); return; }
  state.ui.screen = "chapter_three_journey";
  window.JourneyLinks?.remember("map");
  const app = beginScreen(); app.classList.add("c4-journey", "c3-journey", "jj");
  const p = state.player;
  if (!window.SumikaMap?.mount(app)) journeyAction(app, "スミカの地図", "島を歩く", renderKonronMap);
  const ready = chapterFourEntryMet();
  if (ready) appendNextStoryEncounter(app, ["4"]);
  app.appendChild(el("h3", "jj-heading", ready ? "ほかにも、こんな寄り道" : "写真のほかにも、気になることが……"));
  const routes = el("div","jj-destinations"); app.appendChild(routes);
  const met = ayaMet();
  if (met) journeyPlace(routes, "images/konron/spots/mall_tropical_atrium.png", "服、どっちが似合うかな？", "常連のアヤと着替えて、感想を話す · 無料",
    () => goIslandLifePlace("style"));
  journeyClue(routes, p, "water");
  const free = typeof hungerFreeMealOk === "function" && hungerFreeMealOk();
  const bowl = typeof MEALS !== "undefined" && MEALS.find(m=>m.id==="t_ramen");
  const cost = bowl && typeof mealPrice === "function" ? mealPrice(bowl) : null;
  const tag = free ? "今日はおごり" : cost ? fmtCoins(cost) + "コイン" + (cost > p.coins ? " · 手持ち不足" : "") : "有料";
  journeyPlace(routes, "images/konron/spots/makemeshi_gourmet.webp", met ? "アヤと、湯気の向こうで" : "負け飯屋台で、ひと息",
    (met ? "屋台の一杯に感想を返す · " : "湯気のそばに、いつもの席の人がいる · ") + tag,
    () => met ? goIslandLifePlace("warm") : kmGotoSpot("makemeshi"));
  if (!ready) journeyRace(app,"3");
  journeyAction(app, "手持ち　" + fmtCoins(p.coins || 0), "暮らしと資産", () => renderAssets());
}

// The post itself, the camera roll, and this desk all read the same saved photograph.
function appendMakuraPostDesk(app, picked, onReview) {
  const p = state.player, wasRead = makuraPostReviewed(p);
  const posts = p.flags?.phoneBought ? myPosts().filter(validMakuraPost) : [];
  const asked = picked && posts.find(post => post.id === picked);
  const compose = () => { snsSyncCamera(); _igCompose(); };
  const circled = window.SumikaMap?.first(p);
  const called = window.MakuraSignal?.chosen(p);
  const shot = window.MakuraCamera?.photo(p);
  const reel = window.MakuraCamera?.reel(p);
  const panel = el("section", "jj-post");
  const card = el("div", "jj-letter");
  const add = (host, label, fn, cls = "secondary") => {
    const b = el("button", cls, label); b.onclick = fn; host.appendChild(b); return b;
  };
  function readPost(id) {
    const post = myPosts().find(item => item.id === id && validMakuraPost(item));
    if (!post || state.player !== p || !p.flags?.phoneBought) return;
    const subject = makuraPostSubject(post), reacts = myPostReacts(post), reply = myPostReplies(post)[0];
    const old = p.makuraPostMemory;
    // Include provenance. A meal, a snapshot and an outfit with the same name
    // must not become one another after saving, or when the feed trims old posts.
    p.makuraPostMemory = { id: post.id, day: post.day, img: post.img, text: post.text, reacts,
      ...(post.source ? {source:{...post.source}} : {}), ...(post.subject ? {subject:{...post.subject}} : {}) };
    card.replaceChildren();
    if (typeof saveGame === "function" && saveGame() === false) {
      if (old) p.makuraPostMemory = old; else delete p.makuraPostMemory;
      card.appendChild(el("p",null,"反応を記録できませんでした。空き容量を確認してください。"));
      return;
    }
    const letter = el("div","jj-letter-photo");
    if (post.img) {
      const photo = el("img"); photo.src = post.img; photo.alt = subject.name;
      const frame = el("div","jj-mat"); frame.appendChild(photo); letter.appendChild(frame);
      if (post.subject || post.source) _igSketch(photo, post.subject || post.source);
    }
    const words = el("div"); words.appendChild(el("small",null,"この投稿への反応 " + reacts + "件"));
    const mine = el("p"); mine.textContent = post.text; words.appendChild(mine);
    letter.appendChild(words); card.appendChild(letter);
    const comment = {
      raceFrame: called && post.img==="images/dragons/"+called.id+".png"
        ? "『" + subject.name + "ーっ！』って、あの声。写真を見たら、また聞こえたよ。"
        : subject.name + "の顔、いいなあ。あたしが中継で追ってたの、どこだっけ。",
      dragon: subject.name + "の名前から始めたんだね。旗の前で録った二本目、思い出した。",
      outfit: subject.name + "を選んだんだ。走ってない日も、ミミちゃんのこと気にしてくれる人がいるよ。",
      gourmet: "あーっ、おなか鳴った。今度あたしも連れてってよ。",
      photo: post.source?.pencil ? "あ、この丸。あたしも思わず、顔を寄せちゃった。"
        : subject.name + "か。あたしもそこにカメラを置いてみたいな。",
      camera: "この写真、何度も見たことあるのに。ミミちゃんのひと言で、あたしも立ち止まっちゃった。",
      text: "あたし、声に出して読んじゃったよ。ミミちゃんが息を継ぐところまで聞こえそうで。"
    };
    card.appendChild(el("p","jj-makura","マクラ「" + comment[subject.kind] + "」"));
    if (reply) _igPlaceReplyRows(card, [reply],post);
    if (!chapterRead("5") && chapterAvailable("5")) {
      add(card, "石段の観覧席へ · 第5話", () => renderStoryChapter("5"), "primary");
    } else if (!chapterRead("5") && chapterFiveEntryMet()) {
      appendNextStoryEncounter(card, ["5"]);
    }
    if (card.scrollIntoView) card.scrollIntoView({block:"nearest"});
  }
  app.appendChild(card);
  if (posts.length) {
    const chooser = el("details","jj-choice");
    chooser.open = !asked && !wasRead;
    chooser.appendChild(el("summary",null,asked || wasRead ? "別の投稿をマクラと読む" : "投稿に、島から返事が届いたよ"));
    const choose = el("select");
    choose.setAttribute("aria-label", "マクラに見せる自分の投稿");
    posts.forEach(post => { const o = el("option"); o.value = post.id; o.textContent = post.text; choose.appendChild(o); });
    choose.value = asked ? asked.id : posts[0].id;
    if (posts.length === 1) {
      choose.hidden = true;
      const preview = el("p"); preview.textContent = posts[0].text;
      chooser.appendChild(preview);
    }
    chooser.appendChild(choose);
    add(chooser, "この投稿に届いた反応を、マクラと読む", () => {
      if (onReview) { onReview(choose.value); return; }
      readPost(choose.value);
      if (makuraPostReviewed(p)) chooser.open = false;
    }, "primary");
    panel.appendChild(chooser);
  }
  if (reel && !MakuraCamera.locked(p)) {
    const camera = journeyPlace(panel, shot ? shot.src : "images/dragons/" + reel.id + ".png",
      shot ? "この瞬間の" + shot.name : reel.name + "を撮りたい！",
      shot ? "カメラロールに保存済み · " + (p.sns?.myPosts?.some?.(m=>m.subject?.kind==="raceFrame" && m.subject.id===shot.ref.id) ? "もう一枚撮る" : "撮り直す")
        : (reel.label==="手帖のレース" ? reel.label : "初戦の中継") + "を好きなところで止めて、一枚",
      () => MakuraCamera.open(camera));
    camera.classList.add("jj-camera");
    if (!shot) camera.classList.add("waiting");
    if (window.MakuraSignal && window.FirstFlight?.runners(p).length) {
      const other = add(panel,"ほかの子にもカメラを向ける",async()=>{
        const d = await MakuraSignal.booth(p,{camera:true,initial:shot?.ref? p.makuraFrame.id : reel.id});
        if (d && p===state.player && other.isConnected) MakuraCamera.open(other,d.id);
      },"secondary ms-other");
    }
  }
  if (reel && MakuraCamera.locked(p)) panel.appendChild(el("small","jj-note","中継写真は８枚とも投稿済み。カメラロールで見返せるよ。"));
  if (!p.flags?.phoneBought) {
    const latest = p.kurashi?.latestPhoto;
    if (!shot && !circled && latest && p.kurashi?.photoStars?.[latest] && typeof KONRON_SPOTS !== "undefined" && Object.hasOwn(KONRON_SPOTS,latest)) {
      panel.appendChild(el("p","jj-note",KONRON_SPOTS[latest].name + "で撮った一枚も、スマホで届けられます。"));
    }
    add(panel, (p.coins || 0) >= 3000 ? "スマホを買う　3,000コイン" : "マクラの立替でスマホを受け取る", () => buyPhoneAndGoLive(panel.querySelector(".jj-circle.chosen")!=null), "primary jj-buy");
    const after = (p.coins || 0) >= 3000 ? " → " + fmtCoins(p.coins - 3000) + "コイン" : "コインのまま · 返済不要";
    panel.appendChild(el("small","jj-note","手持ち " + fmtCoins(p.coins || 0) + after + "　›　写真選びへ"));
  } else {
    add(panel, "写真と言葉を選んで投稿する", compose, wasRead || asked ? "secondary" : "primary");
  }
  if (circled && typeof snsPlacePostSource==="function" && snsPlacePostSource({kind:"photo",spotId:circled.id,pencil:true},circled.src)) {
    const alt = el("button","jj-circle");
    alt.append(SumikaMap.snapshot(circled));
    const words=el("span");
    words.append(el("small",null,"スミカと見た "+circled.name),
      el("b",null,p.flags?.phoneBought ? "この丸を見てほしい　›" : "丸印つきの写真を選ぶ"));
    if (!p.flags?.phoneBought) alt.setAttribute("aria-pressed","false");
    alt.append(words);
    alt.onclick=()=>{
      if (!p.flags?.phoneBought) {
        // 価格を見た上で受取／購入のボタンから。写真を見ただけでは買わない。
        const on=alt.classList.toggle("chosen");
        alt.setAttribute("aria-pressed",String(on));
        words.querySelector("b").textContent=on ? "✓ スマホでこの写真を開く" : "丸印つきの写真を選ぶ";
        panel.querySelector(".jj-buy").scrollIntoView({block:"nearest"});
        return;
      }
      snsSyncCamera(); _igCompose({pencil:true});
    };
    if(p.flags?.phoneBought) panel.append(alt); else panel.querySelector(".jj-buy").before(alt);
  }
  if (asked || wasRead) {
    const extra = el("details", "jj-extra");
    extra.appendChild(el("summary",null,"配信席で撮影・投稿・読み返し"));
    extra.appendChild(panel); app.appendChild(extra);
  } else app.appendChild(panel);
  if (asked) readPost(asked.id);
  return !!asked;
}

function renderChapterFourJourney(revisit, picked) {
  if (typeof chapterRead !== "function" || !chapterRead("4")) { renderGoals(); return; }
  if (!revisit && chapterRead("5")) { renderEconomy(); return; }
  if (!revisit && typeof chapterAvailable === "function" && chapterAvailable("5")) { renderStoryChapter("5"); return; }
  state.ui.screen = "chapter_four_journey";
  if (!chapterRead("5")) window.JourneyLinks?.remember("desk");
  const app = beginScreen();
  app.classList.add("c4-journey","jj");
  const p = state.player;
  const button = (host, label, action, cls) => { const b = el("button", cls || "secondary", label); b.onclick = action; host.appendChild(b); return b; };
  const hero = el("div", "jj-hero jj-studio");
  hero.appendChild(el("small", null, "第４話　マクラの配信席"));
  hero.appendChild(el("b", null, picked ? "どんな人が見てくれた？" : makuraPostReviewed() ? "次は、どこへ取材に行く？" : "どの一瞬を届けよう？"));
  app.appendChild(hero);
  const reading = appendMakuraPostDesk(app,picked, id => renderChapterFourJourney(true, id));
  if (chapterRead("5")) { button(app, "第4話の記事へ", () => renderStoryChapter("4")); return; }
  const status = chapterFiveFieldStatus(p);
  const needsReport = !status.hasNote && !status.scouted && assetsPeak(state) < storyUnlockAt("5");
  if (chapterFiveEntryMet()) {
    if (!reading) appendNextStoryEncounter(app, ["5"]);
  } else if (needsReport) {
    const page=window.pendingReadingPage?.();
    if(page) journeyAction(app,page.raceName+"の結果が残っている","手帖に残す",() =>
      resumeReadingPage("配信席へ戻る",()=>renderChapterFourJourney(true)));
    if(!page || chapterRaceHint("4"))journeyRace(app,"4",!page);
  } else journeyRace(app,"4");
  const goalsMet = status.findings >= 2 || assetsPeak(state) >= storyUnlockAt("5");
  app.appendChild(el("h3", "jj-heading", goalsMet ? "✓ 島の取材　ほかの手掛かりを追う" : "島の発見　" + status.findings + "／2　次の取材先を選ぶ"));
  const places = el("div","jj-destinations");
  journeyClue(places,p,"dragon_trace");
  journeyClue(places,p,"legend_ring");
  if (!goalsMet) journeyClue(places,p,"water");
  app.appendChild(places);
  if (typeof kmCanVisitLookout === "function" && kmCanVisitLookout() && !chapterAvailable("5",true)) {
    journeyAction(app, "日暮れのキビシス崖線へ、寄り道", "夜の競竜場を望む", kmVisitLookout);
  }
  journeyAction(app, "ほかの景色を探す", "島の地図へ", () => renderKonronMap());
  if (window.islandDiscoveryHasClues?.()) journeyAction(app,"集めた手掛かりがある", "手帖へ", () => renderIslandDiscovery());
  const scouts = el("details", "c4-route jj-extra");
  scouts.appendChild(el("summary", null, needsReport ? "一戦の読みの代わりに、竜をスカウト" : "竜と仲よくなれる住処を探す"));
  const roster = typeof DRAGONS !== "undefined" ? DRAGONS : [];
  const homes = new Map(); let later = 0, totalScouted = 0;
  roster.filter(d => d.id !== "poro").forEach(r => {
    if (p.collection && p.collection[r.id] && p.collection[r.id].scouted) { totalScouted++; return; }
    const d = typeof dragonById === "function" ? dragonById(r.id) : null;
    if (!d || typeof scoutDragonHome !== "function") return;
    const home = scoutDragonHome(d);
    if (typeof scoutLocationUnlocked === "function" && scoutLocationUnlocked(home)) homes.set(home, (homes.get(home) || 0) + 1);
    else later++;
  });
  scouts.appendChild(el("small", null, "仲よくなった竜 " + totalScouted + "頭。どの住処の相手でも、実際の出会いが取材の記録になります。"));
  homes.forEach((count, id) => {
    const loc = typeof SCOUT_LOCATIONS !== "undefined" ? SCOUT_LOCATIONS.find(l => l.id === id) : null;
    if (!loc) return;
    const population = typeof dragonsAtLocation === "function" ? dragonsAtLocation(id).length : count;
    button(scouts, loc.name + " · 未加入 " + count + "／生息 " + population + "頭 · 旅費 " + fmtCoins(loc.cost) + (loc.cost > (p.coins || 0) ? "（手持ち不足）" : ""), () => { state.ui.scoutFrom = id; renderScout(); }, "c4-scout-link");
  });
  if (!homes.size) scouts.appendChild(el("p", null, totalScouted > 0 && !later
    ? "この名簿の竜とは、すでに仲よくなっている。手帖を読み直したり、まだ見ぬ島の暮らしへ。"
    : "いま案内できる住処は、まだありません。現地の発見を確かめ、一戦の読みを手帖に残す道でも先へ進めます。"));
  if (later) scouts.appendChild(el("small", "c4-later", "空の住処は第五話から。今は残りの竜を探し回らなくて大丈夫。"));
  scouts.appendChild(el("p", null, "旅費は手持ちから。遠征を選ばない日は、一戦の読みを手帖に残す道もあります。"));
  app.appendChild(scouts);
  const money = el("details", "c4-route jj-extra");
  money.appendChild(el("summary", null, "手持ち " + fmtCoins(p.coins || 0) + "　食事や旅費にいくら使える？"));
  const amounts = el("div", "c4-amounts");
  [["いま使えるコイン", p.coins || 0], ["いまの総資産", p.totalAssets || 0], ["到達した最高資産", typeof assetsPeak === "function" ? assetsPeak(state) : p.assetsPeak || 0]].forEach(a => { const cell = el("div"); cell.appendChild(el("small", null, a[0])); cell.appendChild(el("b", null, fmtCoins(a[1]))); amounts.appendChild(cell); });
  money.appendChild(amounts);
  money.appendChild(el("p", null, "旅費と食事は手持ちから。暮らしの購入は、次の一戦に残す分を見て選ぼう。島の施設への投資は第五話で開く。"));
  button(money, "買える暮らしを選ぶ", () => renderLifeTree());
  button(money, "出走表を見て、次の読みを考える", () => renderRaceSelect());
  app.appendChild(money);
  button(app, "目標の一覧を見る", () => renderGoals());
}

function renderGoals() {
  state.ui.screen = "goals";
  const app = beginScreen();
  // ★記号は線アイコン（2026-12-06・docs/CHEAP_DESIGN_AUDIT_20261206.md）。札の左は丸い印：達成＝緑の判、挑戦中＝金の的、ほか＝目標の記号。
  const _gi = (n) => (typeof gi === "function") ? gi(n) : "";
  const _gIc = (g) => (typeof goalIconSvg === "function") ? goalIconSvg(g) : ((typeof goalIconSafe === "function") ? goalIconSafe(g) : (g.maskIcon || g.icon));
  const _gTx = (t) => (typeof mmGiText === "function") ? mmGiText(t) : t;
  app.appendChild(el("h2", "goals-h2", `<span class="goals-h2-seal">${_gi("target")}</span>目標（クエスト）`));
  const gs = (typeof goalsStats === "function") ? goalsStats() : { done: 0, total: 0 };
  app.appendChild(el("div", "as-hint2", `本編の次の一歩と、島で試せる寄り道。全項目の達成はエンディングの条件ではありません。`));
  const bar = el("div", "goals-bar");
  bar.innerHTML = `<i style="width:${gs.total ? Math.round(gs.done / gs.total * 100) : 0}%"></i><b>${gs.done}/${gs.total} 達成</b>`;
  app.appendChild(bar);
  const ng = (typeof nextGoal === "function") ? nextGoal() : null;
  if (ng) {
    const step = el("div", "card goals-next");
    step.appendChild(el("span", "goals-next-rib", "NEXT"));
    step.appendChild(el("small", null, (typeof getStoryFlag === "function" && getStoryFlag("gameCleared")) ? "次の寄り道" : "本編の次の一歩"));
    const h3 = el("h3", null, `<span class="goal-seal goal-seal--next">${_gIc(ng)}</span>`);
    h3.appendChild(document.createTextNode(typeof goalTitleSafe === "function" ? goalTitleSafe(ng) : ng.title));
    step.appendChild(h3);
    step.appendChild(el("p", "as-hint2", _gTx(typeof goalHintSafe === "function" ? goalHintSafe(ng) : "")));
    const path = typeof chapterDestination === "function" && chapterDestination();
    if (path) {
      const go = el("button", "primary", path.label); go.onclick = path.go; step.appendChild(go);
    } else if (ng.go && (!ng.goIf || ng.goIf())) {
      const go = el("button", "primary", ng.goLabel || "行ってみる"); go.onclick = () => ng.go(); step.appendChild(go);
    }
    app.appendChild(step);
  }
  (typeof GOAL_PHASES !== "undefined" ? GOAL_PHASES : []).forEach(ph => {
    const items = GOALS.filter(g => g.phase === ph.id);
    if (!items.length) return;
    const doneN = items.filter(g => (typeof goalDone === "function") ? goalDone(g) : false).length;
    const sec = el("div", "as-sec goals-sec", ph.label);
    sec.appendChild(el("span", "goals-sec-n" + (doneN === items.length ? " all" : ""), (doneN === items.length ? _gi("check") : "") + doneN + "/" + items.length));
    app.appendChild(sec);
    const list = el("div", "goals-list");
    // ★達成ずみの札は、章ごとに一つの「達成の束」へ畳む（緑の判の縦列で、いまの札が下へ押し流されないように）。開けば中身は今までどおり。
    const doneBox = el("details", "goals-donebox");
    const doneList = el("div", "goals-list goals-list--done");
    items.forEach(g => {
      const done = (typeof goalDone === "function") ? goalDone(g) : false;
      const isNext = ng && g.id === ng.id;
      // ★いま挑戦中の札は上の「次の一歩」と同じ中身なので、一覧では出さない（同じ札が二枚並んで見えた）
      if (isNext && !done) return;
      // ★まだ出会っていないキャラの固有名・章題は伏せる（goals.js の門番／未定義なら伏字側に倒す＝fail-closed）。
      const title = (typeof goalTitleSafe === "function") ? goalTitleSafe(g) : (g.maskTitle || g.title);
      const hint  = (typeof goalHintSafe === "function") ? goalHintSafe(g) : (g.maskHint || g.hint);
      // アイコンも門番を通す（☄️＝セレスティアの記号なので未登場のあいだは無害な記号へ）。
      const icon  = _gIc(g);
      const row = el("div", "goal-row" + (done ? " done" : "") + (isNext ? " next" : ""));
      row.innerHTML =
        `<span class="goal-ic goal-seal${done ? " goal-seal--done" : (isNext ? " goal-seal--next" : "")}">${done ? _gi("check") : (isNext ? _gi("target") : icon)}</span>` +
        `<span class="goal-tx"><b>${title}</b><small>${done ? "達成ずみ" : _gTx(hint)}</small></span>` +
        `<span class="goal-st">${done ? "クリア" : (isNext ? "挑戦中" : "")}</span>`;
      // ★未達の目標には「その場所へ行く」ボタンを付ける（ユーザー指摘：モールの入口が分かりにくい／
      //   モールは島タブの奥にしか無く、序盤の関門なのに辿り着けなかった）。目標＝行き先、にする。
      const episode = { readCh1:"1", readCh2:"2", readCh3:"3", meetMakura:"4", meetCelestia:"5" }[g.id];
      if (!done && (!episode || chapterAvailable(episode)) && g.go && (!g.goIf || g.goIf())) {
        const jump = el("button", "goal-go", g.goLabel || "▶ 行く");
        jump.onclick = (e) => { e.stopPropagation(); try { g.go(); } catch (err) {} };
        row.appendChild(jump);
      }
      (done ? doneList : list).appendChild(row);
    });
    if (doneN) {
      doneBox.innerHTML = `<summary><span class="goal-seal goal-seal--done">${_gi("check")}</span>達成ずみ <b>${doneN}</b> 件<span class="goals-donebox-c">${_gi("next")}</span></summary>`;
      doneBox.appendChild(doneList);
      app.appendChild(doneBox);
    }
    if (list.children.length) app.appendChild(list);
  });
}

// 🍽️ 食事＝ミミの食べ歩きコレクション（みみしんぼ）。段ごとに食べる/当てるで集めていく。js/meals.js
// 完全に表示専用＝食べた/解いたを state.player.meals に記録するだけ。
// UX：4段を縦に積まず“上の段タブ”で切替＝選んだ段だけ表示してスクロールを抑える（compact＋drill-down）。
let _mealTab = null;
// 段タブ・段見出しの紋（線アイコン）：レース場の屋台／自宅／島のグルマン／みみしんぼ（2026-12-06）
const _MEAL_TIER_GI = { track: "food", home: "home", gourman: "star", shinbo: "crown" };
function renderMeals(requestedTier) {
  const want = typeof requestedTier === "string" && typeof MEAL_TIERS !== "undefined" && MEAL_TIERS.some(t => t.id === requestedTier);
  if (want) _mealTab = requestedTier;
  const _arrived = state.ui.screen !== "meals" && !want;   // ほかの画面から来た（段タブの切替や、食べたあとの描き直しではない）
  state.ui.screen = "meals";
  const app = beginScreen();
  window.FirstVisits?.arrive("meals");
  app.classList.add("ml-page");   // 食事＝夜の屋台通り（提灯の灯り・2026-12-08）
  app.appendChild(el("h2", "gi-h2", `<span class="gi-h2-seal">${gi("meal")}</span>食事 ― みみの食べ歩き <img class="news-men news-men--h2" src="images/kurashi/men_gurume.webp" alt="グルメ面" onerror="this.remove()">`));
  const _mealHero = el("div", "meal-hero");   // 中身は段が確定してから入れる（下）
  app.appendChild(_mealHero);
  const all = (typeof mealStatsAll === "function") ? mealStatsAll() : { got: 0, total: 0 };
  const ob = el("div", "goals-bar");
  ob.innerHTML = `<i style="width:${all.total ? Math.round(all.got / all.total * 100) : 0}%"></i><b>${all.got} / ${all.total} 品</b>`;
  const hunt=window.discoveryMenu?.();
  const way=window.discoveryAfterMeal?.(hunt?.id);
  if(way){
    const next=el("button","navpop-go meal-next-discovery",way.label+" ›");
    next.onclick=way.visit;
    app.appendChild(next);
  }else if(hunt){
    ob.innerHTML='<i style="width:'+Math.min(100,100*hunt.count/hunt.total)+'%"></i><b>猫の石段を探す　'+hunt.count+' / '+hunt.total+' 品</b>';
    app.append(ob,el("div","meal-hunt-text","初めて食べる一皿を、あと"+(hunt.total-hunt.count)+"品。"));
  }else app.appendChild(ob);

  const tiers = (typeof MEAL_TIERS !== "undefined") ? MEAL_TIERS : [];
  const _tUnlocked = id => (typeof mealTierUnlocked !== "function") || mealTierUnlocked(id);
  const _mealLockHint = mealTierRequirement;
  const _lockMsg = (id) => { if (typeof showInfoPopup === "function") showInfoPopup(gi("crown") + " 上級グルメ",
    `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>まだ開いていません</b><small>この段位は<u>${_mealLockHint(id)}</u>で開放されます。まずは食べ歩きから。</small></div></div>`); };
  if (!_mealTab || !tiers.some(t => t.id === _mealTab) || !_tUnlocked(_mealTab)) {
    const firstInc = tiers.find(t => _tUnlocked(t.id) && (function () { const s = mealTierStats(t.id); return s.got < s.total; })());
    _mealTab = (firstInc || tiers.find(t => _tUnlocked(t.id)) || tiers[0] || {}).id;
  }
  // ★空腹で来たら、「ここですぐ食べられる皿」がある段を開く（2026-11-13）。
  //   屋台の段は全品が「島で出会うまで一覧からは食べられない」品（出会いの設計・下の where）。
  //   新しいプレイヤーが空腹で来ると、食べられない「？？？」だけが並ぶ段が開いていた（通しプレイで発覚）。
  //   すぐ食べられる＝もう出会った皿（食べ直し）か、where の無い皿（自宅ごはん）。当てる段（quiz）は含めない。
  //   段タブを自分で切り替えたあとは動かさない（来たときだけ）。値段・回復量・出会いの決まりは読むだけ。
  const _eatHere = m => !m.quiz && (mealEaten(m.id) || !m.where);
  const _hungryNow = (typeof hungerGet === "function") ? hungerGet() : 100;
  const _hungry = _hungryNow < 100;
  const _freeToday = typeof hungerFreeMealOk === "function" && hungerFreeMealOk();
  const _affordable = m => _freeToday || typeof mealPrice !== "function" || mealPrice(m) <= (state.player.coins || 0);
  if (_arrived && _hungry) {
    const _eatTier = tiers.find(t => _tUnlocked(t.id) && mealsByTier(t.id).some(m => _eatHere(m) && _affordable(m))) || tiers.find(t => t.id === "home");
    if (_eatTier) _mealTab = _eatTier.id;
  }
  // ★段ごとの一枚絵（2026-08-04・ユーザー依頼「今は屋台めししかないから生成しましょう／
  //   衣装はそれぞれのクラスに応じたそれっぽいミミに」→「既存の意匠から選んで欲しかった」）。
  //   ★衣装は勝手に作らず、OUTFITS（data_assets.js）に実在するものから選ぶ。
  //     その衣装の立ち絵そのものを参照に渡して描いてあるので、モールで着られる服と一致する。
  //     段が上がるほど格も上がる並びにした。
  //       track   屋台をはしご     … sukanpin   素寒貧ミミ（既存の絵を流用）
  //       home    わが家の味       … darugi     ゆるだぼルーム着
  //       gourman 皿の主役を見抜く … dara       きれいめコーデ
  //       shinbo  隠し味を当てる   … departgirl デパートガール
  //     ※ drago（DRADAを着た女）でも試したが、生成側でNSFW判定に弾かれた。
  //       露出の多い衣装はこの経路を通らないので、選ぶときは注意。
  //   欠けても画面は壊さない（onerror で枠ごと消える）。
  const MEAL_HERO = { track: "hero_track", home: "hero_home", gourman: "hero_gourman", shinbo: "hero_shinbo" };
  const _heroFile = MEAL_HERO[_mealTab] || MEAL_HERO.track;
  // ?v は絵の版。差し替えたら進める（index.html の ?v= は画像には効かない）。
  _mealHero.innerHTML = `<img src="images/meals/${_heroFile}.webp?v=2" alt="" decoding="async" onerror="this.closest('.meal-hero').remove()">` +
    // ★提灯の揺らぐ灯りと、立ちのぼる湯気（CSS の層・表示のみ）
    `<span class="meal-hero-glow" aria-hidden="true"></span><span class="meal-steam" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
  // 段タブ（アイコン＋進捗・完成は✓・未開放は🔒終章）
  const tabs = el("div", "meal-tabs");
  tiers.forEach(t => {
    const locked = !_tUnlocked(t.id);
    const st = mealTierStats(t.id);
    const done = !locked && st.total > 0 && st.got === st.total;
    const tab = el("button", "meal-tab" + (t.id === _mealTab ? " on" : "") + (done ? " done" : "") + (locked ? " locked" : ""));
    tab.innerHTML = locked
      ? `<span class="meal-tab-ic">${gi("lock")}</span><span class="meal-tab-p">${t.id === "shinbo" ? "終章" : "100万"}</span>`
      : `<span class="meal-tab-ic">${gi(_MEAL_TIER_GI[t.id] || "meal")}</span><span class="meal-tab-n">${({ track: "屋台めし", home: "家ごはん", gourman: "グルマン", shinbo: "しんぼ" })[t.id] || ""}</span><span class="meal-tab-p">${done ? gi("check") : ""}${st.got}/${st.total}</span>`;
    tab.onclick = locked ? (() => _lockMsg(t.id)) : () => { _mealTab = t.id; renderMeals(); };
    tabs.appendChild(tab);
  });
  app.appendChild(tabs);
  // 空腹のあいだだけ、どの皿がいま食べられるかを一言（金の枠＝下の can-eat）。
  if (_hungry && tiers.some(t => _tUnlocked(t.id) && mealsByTier(t.id).some(_eatHere))) {
    app.appendChild(el("div", "as-hint2 meal-eat-hint", `${gi("meal")} おなか <b>${_hungryNow}</b>／100　<span class="meal-eat-key">金の枠</span>の皿は、ここですぐ食べられます。`));
  }
  // 負けた日のおごり（1品無料）が残っていれば、皿を選ぶ前に知らせる（hunger.js hungerFreeMealOk を読むだけ）。
  try {
    if (_hungry && typeof hungerFreeMealOk === "function" && hungerFreeMealOk())
      app.appendChild(el("div", "as-hint2 meal-eat-hint", `${gi("gift")} きょうは1品、<b>店のおごり</b>です（負けた日だけ）。`));
  } catch (e) {}

  // 一枚のカード（段のグリッドと、下の「前回の一皿」の両方で使う）
  const _mealCard = m => {
      const un = mealUnlocked(m);
      const everyday = !m.where && !m.quiz;
      const card = el("button", "meal-card" + (un ? " got" : "") + ((_hungry && _eatHere(m) && _affordable(m)) ? " can-eat" : ""));
      card.dataset.dish = m.id;
      const thumb = ((un || everyday) && m.photo)
        ? `<span class="meal-card-thumb"><img src="${m.photo}" alt="" decoding="async"></span>`
        : `<span class="meal-card-ic${un ? "" : " meal-card-ic--q"}">${un ? m.icon : ((typeof mealSilhouetteHTML === "function") ? mealSilhouetteHTML(m) : gi("help"))}</span>`   // 未食＝器の影（meals.js・伏せるのは料理名だけ）;
      // ★値段の横に、おなかの回復量も出す（2026-11-13）。初見の皿は名前を伏せるので、走れる状態へ戻したいときに
      //   「どれが効くか」を開かないと分からなかった（Codex の通し試験）。既存の回復量（hunger.js mealHeal）を読むだけ。
      const _cardPrice = (!m.quiz && typeof mealPrice === "function")
        ? `<span class="meal-card-price">${_freeToday ? gi("gift")+" おごり" : giCoin()+mealPrice(m).toLocaleString("ja-JP")}` +
          ((typeof mealHeal === "function" && (un || !m.where)) ? `<i class="meal-card-heal">${gi("meal")}+${mealHeal(m)}` +
            // 走れない（＝食べに来た）ときだけ、この皿であと何戦走れるかを添える。数字の意味が「走れる回数」で読める。
            ((_hungry && typeof hungerRacesAt === "function") ? `<em>あと${hungerRacesAt(_hungryNow + mealHeal(m))}戦</em>` : "") + `</i>` : "") + `</span>` : "";
      const mood = !un && m.where ? (m.scent || m.where) : "";
      card.innerHTML = `${thumb}<span class="meal-card-nm">${un || everyday ? m.name : "？？？"}${mood ? `<small class="meal-card-mood">${mood}</small>` : ""}${_cardPrice}</span>`;
      if(hunt&&!way&&mealEaten(m.id))card.appendChild(el("span","meal-stamp","✓ 食べた"));
      // ★B改・出会いの設計（2026-08-02・ユーザー決裁「選ぶ段階がつまらない。探し出す喜び・
      //   出会う喜びを」）：where を持つ未食の品は、**ここ（一覧）からは食べられない**。
      //   タップすると出会いのヒント（場所×時間の噂）だけが出る＝島へ探しに行く動機になる。
      //   出会った後はいつでもここから食べ直せる（おなか回復のテンポは不変）。
      //   where の無い品（自宅ごはん等）は従来どおり＝食えない品が生まれない fail-safe。
      if (!un && m.where && !m.quiz) {
        card.onclick = () => {
          const target = window.JourneyLinks?.kitchen(m);
          const locked = !konronMapUnlocked();
          const needsFood = typeof hungerCanRace === "function" && !hungerCanRace();
          const action = target ? { label:target.name, fn:target.go } :
            needsFood ? { label:"家ごはんを見る", fn:() => renderMeals("home") } :
            locked ? { label:playerBroke() ? "村を頼る" : "単勝の出走表へ", fn:() => JourneyLinks.race().go() } :
            { label:"港町から散歩する", fn:() => renderKonronWalk("city") };
          const hint = locked ? "単勝で一着を当てると、島の店を訪ねられます。" :
            target ? "ここから店に行くと、値段を見て選べます。" :
            "散歩で探すなら、" + m.where + (m.time ? "（" + m.time.join("・") + "）" : "") + "。";
          showInfoPopup(gi("wind") + " うわさ",
            `<div class="mm-row"><span class="mm-ic">${mealSilhouetteHTML(m)}</span><div><b>${m.scent || "まだ知らない一皿"}</b><small>${hint}</small></div></div>`,null,action);
        };
      } else {
        card.onclick = () => showMealDetail(m);
      }
      return card;
  };
  if (_hungry && window.JourneyLinks && _mealTab === "home") {
    const picks = JourneyLinks.mealPicks();
    if (picks.length) {
      const now = el("section","meal-again jl-lunch");
      now.setAttribute("aria-label","今ここで食べられる一皿");
      for (const {m,label,races,price} of picks) {
        const pick = el("button","jl-lunch-pick");
        pick.dataset.dish = m.id;
        const title = el("small",null,label + "　" + (_freeToday ? "おごり" : giCoin() + fmtCoins(price)));
        const photo = el("img"); photo.src=m.photo; photo.alt="";
        const name = el("b",null,m.name);
        const after = el("span",null,"食べたら " + races + "戦分");
        pick.append(photo,title,name,after);
        pick.onclick = () => showMealDetail(m);
        now.appendChild(pick);
      }
      _mealHero.after(now);
    } else if (playerBroke()) {
      const village = el("button","jl-rescue","ごはん代が足りない　村を頼る ›");
      village.onclick=()=>renderHome();
      _mealHero.after(village);
    }
  }
  // 選択中の段だけ：見出し＋グリッド（未開放なら開放案内）
  const t = tiers.find(x => x.id === _mealTab) || tiers[0];
  if (t && !_tUnlocked(t.id)) {
    app.appendChild(el("div", "as-hint2", gi("lock") + " 上級グルメ「" + t.name + "」は" + _mealLockHint(t.id) + "で開放されます。"));
  } else if (t) {
    const sec = el("div", "meal-sec");
    // 価格は品ごとに異なる（各カードに表示）ので、見出しはモードのみ。当てる段位は無料。
    const _secTag = t.mode === "guess" ? gi("search") + " 食材・隠し味を当てる" : gi("meal") + " 食べて集める";
    sec.innerHTML = `<span class="meal-sec-ic">${gi(_MEAL_TIER_GI[t.id] || "meal")}</span><span class="meal-sec-tx"><b>${t.no}. ${t.name}</b>` +
      `<small>${t.sub}　・　${_secTag}</small></span>`;
    app.appendChild(sec);
    const grid = el("div", "meal-grid");
    mealsByTier(t.id).forEach(m => grid.appendChild(_mealCard(m)));
    app.appendChild(grid);
    if(t.id==="track")window.StallKitchen?.card(app);
  }
  // ★M2/M3 結線の穴埋め：食事のあとの「次の一手」（今日の一枚／次のレース）＝島の一日ループ。
  //   台帳(next_suggest.js の at:"meals")は定義済みだったが renderMeals から呼ばれておらず死んでいた。
  if (typeof nextSuggestRow === "function") { const _nx = nextSuggestRow("meals"); if (_nx) app.appendChild(_nx); }
}
// 一品の詳細＝実食（eat）or 食材/隠し味あて（guess）。解放後は何度でも読める。
function showMealDetail(m, options) {
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop meal-pop");
  // 閉じる時、食事画面なら再描画＝食べた/解いたカードが即「取得済み」に反映される。
  const fromDish = document.activeElement?.closest("[data-dish]");
  const hunt=(!options?.fromWater && !options?.fromCase && (state.ui.screen==="meals"||options?.fromSpot))
    ? window.discoveryMenu?.() : null;
  const sourceCase=options?.fromCase||hunt?.id;
  const snack=options?.snack||window.DragonPicnic?.mealTrip(m,options);
  const _closeMeal = () => {
    ov.remove();
    if(options?.snack){if(_ateNow)snack.go();return;}
    if(options?.fromCase && _ateNow && state.ui.screen==="island_discovery"){
      renderIslandDiscovery(options.fromCase);return;
    }
    if (state.ui.screen === "meals" && typeof renderMeals === "function") {
      const cameFromAgain = fromDish?.closest(".meal-again");
      if (_ateNow || m.quiz) {
        renderMeals();
        const item = document.querySelector((cameFromAgain ? ".meal-again" : ".meal-sec") + ' [data-dish="' + m.id + '"]') ||
          document.querySelector('[data-dish="' + m.id + '"]');
        item?.focus({preventScroll:true});
      }
    } else if (options?.fromSpot && state.ui.screen === "konron_map" && _kmSpot === options.fromSpot) {
      if (_ateNow || m.quiz) {
        _kmRenderPanel({directed:true});
        const same = (options.fromCase&&document.querySelector("#km-panel .id-local .id-follow")) ||
          (options.fromWater&&document.querySelector("#km-panel .care-market .care-buy")) ||
          document.querySelector('#km-panel .km-eat[data-meal="' + m.id + '"]');
        same?.scrollIntoView({block:"center"});
        same?.focus({preventScroll:true});
      }
    } else if (typeof window.refreshIslandLifePanels === "function") window.refreshIslandLifePanels();
    if (typeof window.refreshIslandCareOffers === "function") window.refreshIslandCareOffers();
  };
  // ★B改・出会いの演出（2026-08-02）：where を持つ品は、食べるまで名前も写真も伏せる。
  //   屋台で「？？？＋気配」→ 食べた瞬間に名前と全力の講評が開く＝発見が遊びの山になる。
  //   この関数内で食べた直後の1回だけ「出会った！」バナーを立てる。
  let _justFound = false;
  let _ateNow = false;   // この窓の中で食べた（下の「このまま、レースへ」を出す合図）
  let _lastPaid = 0;     // いま食べた一皿に払った額（おごりなら0）。食べたあとの窓は「払った結果」を出す
  const _wasEaten = !m.quiz && mealEaten(m.id);   // この窓を開く前から食べたことがある（＝感想はもう読んだ皿）
  // 食べた瞬間はその皿の写真が主役。節目のひとことは写真の下で好きなときに聞ける。
  const mealVoices = [];
  // 「家ごはん」で腹ごしらえした人にも、食べたところから用事に戻る道を残す。
  function mealRaceButton(){
    const broke=typeof playerBroke==="function" && playerBroke();
    const held=!broke && window.JourneyLinks?.heldSheet();
    const go=el("button","navpop-go meal-go-race",broke?"村を頼る":gi("race")+(held?" 選んだ出走表に戻る ›":" このまま、レースへ ▶"));
    go.onclick=()=>{
      ov.remove();
      if(broke)renderHome();
      else if(!window.JourneyLinks?.resumeSheet())renderRaceSelect();
    };
    box.append(go);
  }
  function mealWayBack(){
    if(!_ateNow || options?.fromWater || options?.snack || options?.fromCase)return;
    const ret=window.JourneyLinks?.backAction(state.ui.screen);
    if(!ret)return;
    const back=el("button","navpop-cancel meal-way-back");
    back.textContent="↩　"+JourneyLinks.backLabel(ret);
    back.onclick=()=>{ov.remove();ret.go();};
    box.append(back);
  }
  const tasting = () => {
    if(_ateNow&&snack){
      const want=el("button","navpop-go meal-next-discovery",dragonById(snack.id).name+"の分を見る ›");
      want.onclick=()=>{
        _closeMeal();
        if(!options?.snack)snack.go();
      };
      box.append(want);
      return true;
    }
    if(!_ateNow||!sourceCase)return false;
    const trail=window.discoveryAfterMeal?.(sourceCase);
    if(!trail&&!hunt)return false;
    const count=Object.keys(mealData().eaten||{}).length;
    const visit=el("button","navpop-go meal-next-discovery",trail ? trail.label+" ›" :
      "次の一皿を選ぶ　"+count+" / "+hunt.total+"品 ›");
    visit.onclick=()=>{
      if(trail){ov.remove();trail.visit();return;}
      if(state.ui.screen==="meals"){_closeMeal();return;}
      ov.remove();
      const back=window.JourneyLinks?.backAction(state.ui.screen);
      if(state.ui.backTo?.kind==="meal"&&back)back.go();
      else renderMeals(m.tier);
    };
    box.append(visit);
    return true;
  };
  const _mystery = () => !mealEaten(m.id) && !!m.where && !m.quiz;
  // 水番と市場に届けた一杯。味と名前は食べてから、見た屋台は覚えている。
  const cup = options?.fromWater && window.IslandCare?.firstCup(state.player);
  const head = () => (_mystery()
    ? cup && cup.meal === m.id
      ? `<div class="meal-water-stand ${cup.id}"><img src="${KONRON_SPOTS.market.gourmet}" alt=""></div><div class="navpop-t">${cup.name}</div>`
      : `<div class="meal-pop-ic meal-pop-ic--q">${(typeof mealSilhouetteHTML === "function") ? mealSilhouetteHTML(m) : gi("help")}</div><div class="navpop-t">？？？</div>`
    : (m.photo
      ? `<img class="meal-pop-photo" src="${m.photo}" alt="" decoding="async"><div class="meal-pop-ic meal-pop-ic--over">${m.icon}</div><div class="navpop-t">${m.name}</div>`
      : `<div class="meal-pop-ic">${m.icon}</div><div class="navpop-t">${m.name}</div>`));
  // 観光の写真ビューアーと同じ「タップで拡大／縮小」。box.innerHTML更新のたびに呼び直す（要素が作り直されるため）。
  const _wirePhotoZoom = () => {
    const ph = box.querySelector(".meal-pop-photo");
    if (ph) ph.onclick = () => ph.classList.toggle("meal-pop-photo--zoom");
  };
  const render = () => {
    if (!m.quiz) {
      // ── 食べる（何度でも＝腹ごしらえ）。初回は発見、既食は再注文で回復。満腹時はムダ食い防止。 ──
      const eaten = mealEaten(m.id);
      const _price = (typeof mealPrice === "function") ? mealPrice(m) : 0;
      const _heal  = (typeof mealHeal === "function") ? mealHeal(m) : 0;
      const _coins = (state.player && state.player.coins) || 0;
      const _free  = (typeof hungerFreeMealOk === "function") && hungerFreeMealOk();
      const _hunger = (typeof hungerGet === "function") ? hungerGet() : 100;
      const _full  = eaten && _hunger >= 100;                       // 既食＆満腹＝再注文不可
      const _short = !_free && !_full && _coins < _price;
      const afterMeal = Math.min(100, _hunger + _heal);
      const belly = _hunger >= 100 ? "満腹" : _hunger + " → " + afterMeal;
      const runs = !_full && typeof hungerRacesAt === "function" && [hungerRacesAt(_hunger),hungerRacesAt(afterMeal)];
      const _priceTxt = _free ? gi("gift") + " おごり（無料）" : giCoin() + " " + _price.toLocaleString("ja-JP") + "コイン";
      const _bal = giCoin() + _coins.toLocaleString("ja-JP");
      const _balTxt = _full ? gi("meal") + " おなかいっぱい（おなか " + _hunger + "／100）"
        : _free ? "所持 " + _bal
        : _short ? "所持 " + _bal + "（足りない）"
        : "所持 " + _bal + " → 残り " + giCoin() + (_coins - _price).toLocaleString("ja-JP");
      let _html = head();
      if(snack&&!eaten){
        const pay=_price*(_free?1:2);
        const route=!_short && pay>_coins&&window.StallKitchen?.available()?"店を手伝えば、差し入れ代はお店もち。":"味を覚えたら、差し入れを選べます。";
        _html+='<div class="meal-note">差し入れも買うと計 '+pay.toLocaleString("ja-JP")+'枚。'+route+'</div>';
      }
      // ★前に食べたことのある皿は、感想と豆知識を畳む（2026-11-13・Codex 3回め：同じ皿を食べ直すたびに、読んだ講評を
      //   通ってからボタンへ下りていた）。写真・名前・値段と、食べる／レースへのボタンが先に見える。開けばいつでも読める。
      //   はじめて食べたその窓では、これまでどおり全部見せる（発見の山）。
      _html += eaten
        ? (_wasEaten
          ? `<details class="meal-more"><summary>${gi("book")} 前に食べたときの感想</summary><div class="meal-react">${m.react}</div><div class="meal-note">${gi("book")} ${m.note}</div></details>`
          : (_justFound ? `<div class="meal-found">${gi("party")} あたらしい一皿と、出会った！</div>` : "") +
            `<div class="meal-react">${m.react}</div><div class="meal-note">${gi("book")} ${m.note}</div>`)
        : (m.where && m.scent
          ? `<div class="meal-scent">${m.scent}</div>` : "") + (snack ? "" : `<div class="meal-prompt">ひとくち、いってみる？</div>`);
      // ★食べたあとの窓は「払った結果」を出す（2026-11-13・Codex 3回め）。以前は食べたあとも「次の一皿」の予告
      //   （「🍽 70コイン／所持 900 → 残り 830」）のままで、おごりで食べたのに払ったように、払ったのにさらに引かれるように読めた。
      //   いま払った額・いまのおなか・いまの所持と、あと何戦。もう一品の値段は「もう一品」のボタンに書く。数字は読むだけ。
      if (_ateNow) {
        // 短く（375px で「支払い 40コ／イン」「おなか 30／／100」と折れたため）。いくら残ったかは下の「所持」で読める。
        const _paidTxt = _lastPaid > 0 ? gi("check") + " −" + _lastPaid.toLocaleString("ja-JP") + "コイン" : gi("check") + " おごり";
        _html += `<div class="meal-buy"><div class="meal-buy-row"><span class="meal-buy-cost">${_paidTxt}</span><span class="meal-buy-heal">${gi("meal")} おなか ${_hunger}</span></div>` +
          ((typeof hungerRacesAt === "function") ? `<div class="meal-buy-races">いまのおなかで、あと <b>${hungerRacesAt(_hunger)}戦</b> 走れる</div>` : "") +
          `<small>所持 ${_bal}</small></div>`;
      } else
      _html += `<div class="meal-buy${(_short || _full) ? " short" : ""}"><div class="meal-buy-row"><span class="meal-buy-cost">${_priceTxt}</span><span class="meal-buy-heal">${gi("meal")} おなか ${belly}</span></div>` +
        // この皿を食べると、あと何戦走れるか（hunger.js hungerRacesAt）。値段と回復量の行とは分けて1行で。
        (runs ? `<div class="meal-buy-races">${runs[0] === runs[1] ? `今も食後も、あと <b>${runs[0]}戦</b>` : `走れるのは <b>${runs[0]}戦 → ${runs[1]}戦</b>`}</div>` : "") +
        `<small>${_balTxt}</small></div>`;
      box.innerHTML = _html;
      _wirePhotoZoom();
      if (_ateNow) appendJourneyVoices(box, mealVoices, ov);
      const btns = el("div", "navpop-btns");
      // 食べたあとの「もう一度」は、値段をボタンに書く（上の箱は払った結果を出しているので、ここで次の一皿の額が分かる）
      const _eatLabel = !eaten ? gi("meal") + (snack?" ミミが味見する":" いただきます！")
        : (_ateNow && !_full) ? gi("meal") + " もう一品　" + (_free ? "おごり" : giCoin() + _price.toLocaleString("ja-JP"))
        : gi("meal") + " もう一度食べる";
      const eat = el("button", "navpop-go" + (_full ? " is-off" : ""), _eatLabel);
      if (_full) eat.disabled = true;
      else if (_short) {
        const broke = playerBroke();
        eat.textContent = broke ? "村を頼る" : "家ごはんを見る";
        eat.onclick = () => {
          ov.remove();
          if (broke) renderHome();
          else {
            if (state.ui.screen === "konron_map" && typeof _kmSpot === "string") window.JourneyLinks?.remember("spot",_kmSpot,m.id);
            renderMeals("home");
          }
        };
      } else eat.onclick = () => {
        _justFound = !mealEaten(m.id) && !!m.where;
        const _h0 = (typeof hungerGet === "function") ? hungerGet() : 0;
        const _c0 = (state.player && state.player.coins) || 0;
        const _outcome = eatMeal(m.id, mealVoices);
        const _ok = _outcome === true || (_outcome !== false && ((typeof hungerGet === "function") ? hungerGet() > _h0 : true));
        _justFound = _justFound && _ok;
        if (_ok) {
          _lastPaid = Math.max(0, _c0 - ((state.player && state.player.coins) || 0));
          // 食事の一覧の先頭に出す「前回の一皿」（renderMeals）。表示のための印だけ。
          try { state.player._lastMealId = m.id; if (typeof saveGame === "function") saveGame(); } catch (e) {}
        }
        _ateNow = _ateNow || _ok;
        if (window.Sfx) Sfx.play(_justFound ? "unlock" : "coin");
        render();
      };
      const later = el("button", "navpop-cancel", options?.fromWater?"水番と市場へ戻る":eaten ? "閉じる" : "また今度"); later.onclick = () => _closeMeal();
      // ★食べて走れるようになったら、ここからそのままレースへ（2026-11-13）。以前は、食べたあと窓を閉じ、
      //   12枚のカードのいちばん下まで送って「次のレースへ」を探すか、ホームへ戻ってから進むかだった。
      //   空腹のたびに食事へ送るようにしたぶん（ui_render.js hungryNeedsMeal）、帰り道も1手にする。
      //   主役がレースになるので、「もう一度食べる」は脇へ（押せるのはそのまま）。hunger.js を読むだけ。
      const trail=tasting();
      if(options?.snack&&_short){eat.textContent="手持ちが足りません";eat.disabled=true;}
      if(trail)eat.className="navpop-cancel"+(_full?" is-off":"");
      const _canGo = !trail && !options?.fromWater && _ateNow && (typeof hungerCanRace !== "function" || hungerCanRace()) && typeof renderRaceSelect === "function";
      if (_canGo) {
        mealWayBack();
        mealRaceButton();
        eat.className = "navpop-cancel" + (_full ? " is-off" : "");
      }
      if (options?.fromWater && _ateNow) {later.className="navpop-go";eat.className="navpop-cancel";}
      if (!(_ateNow&&(_full||trail&&snack)) && !(_short && ((_canGo && playerBroke()) || (!playerBroke() && state.ui.screen === "meals" && _mealTab === "home")))) btns.appendChild(eat);
      btns.appendChild(later); box.appendChild(btns);
    } else {
      // ── 当てる（食材／隠し味） ──
      if (mealSolved(m.id)) {
        box.innerHTML = head() + `<div class="meal-desc">${m.desc}</div><div class="meal-react meal-hit">${m.quiz.hit}</div><div class="meal-note">${gi("book")} ${m.note}</div>`;
        _wirePhotoZoom();
        const eaten = mealEaten(m.id), full = eaten && typeof hungerGet === "function" && hungerGet() >= 100;
        const price = typeof mealPrice === "function" ? mealPrice(m) : 0, heal = typeof mealHeal === "function" ? mealHeal(m) : 0;
        const free = typeof hungerFreeMealOk === "function" && hungerFreeMealOk();
        const info = el("div", "meal-buy");
        info.innerHTML = _ateNow ? `<b>${gi("check")} ${_lastPaid ? "−" + _lastPaid.toLocaleString("ja-JP") + "コイン" : "店のおごり"} · 一皿を味わった</b><p>おなか ${typeof hungerGet === "function" ? hungerGet() : ""}／100。${_justFound ? "初めての味を、食べ歩きの記録へ。" : ""}</p>` : `<b>${eaten ? "また味わう" : "味がわかったら、一皿を注文する"}</b><p>${free ? "店のおごり" : price.toLocaleString("ja-JP") + "コイン"} · おなか +${heal}</p>`;
        box.appendChild(info);
        if (_ateNow) appendJourneyVoices(box, mealVoices, ov);
        const btns = el("div", "navpop-btns"), order = el("button", "navpop-go", full ? "おなかいっぱい" : (eaten ? "もう一度味わう" : "この一皿を味わう") + (free ? "・おごり" : "・" + price.toLocaleString("ja-JP") + "枚"));
        order.disabled = full;
        order.onclick = () => {
          const was = mealEaten(m.id), coins = state.player.coins || 0;
          if (eatMeal(m.id, mealVoices) !== true) return;
          _ateNow = true; _justFound = !was; _lastPaid = Math.max(0, coins - (state.player.coins || 0)); state.player._lastMealId = m.id;
          if (typeof saveGame === "function") saveGame(); if (window.Sfx) Sfx.play(was ? "coin" : "unlock"); render();
        };
        const close = el("button", "navpop-cancel", _ateNow ? "ごちそうさま" : "今は味の記録だけ残す"); close.onclick = _closeMeal;
        const route=tasting();
        if(route)order.className="navpop-cancel";
        else {
          mealWayBack();
          if(_ateNow && window.JourneyLinks?.heldSheet() && !hungryNeedsMeal())mealRaceButton();
        }
        if(!full || !_ateNow)btns.appendChild(order);
        btns.appendChild(close); box.appendChild(btns);
      } else {
        box.innerHTML = head() + `<div class="meal-desc">${m.desc}</div><div class="meal-q">${m.quiz.q}</div>`;
        _wirePhotoZoom();
        const ch = el("div", "meal-choices");
        m.quiz.choices.forEach((c, i) => {
          const cb = el("button", "meal-choice", c);
          cb.onclick = () => {
            if (i === m.quiz.answer) { solveMeal(m.id); if (window.Sfx) Sfx.play("bigwin"); render(); }
            else {
              cb.classList.add("wrong"); cb.disabled = true;
              let fb = box.querySelector(".meal-miss");
              if (!fb) { fb = el("div", "meal-miss", m.quiz.miss); box.appendChild(fb); }
              if (window.Sfx) Sfx.play("miss");
            }
          };
          ch.appendChild(cb);
        });
        box.appendChild(ch);
        const later = el("button", "meal-x", "✕ また今度"); later.onclick = () => _closeMeal(); box.appendChild(later);
      }
    }
    if (_ateNow && !snack && !sourceCase && !options?.fromWater && typeof appendIslandLifeMealExit === "function") appendIslandLifeMealExit(box, () => ov.remove());
  };
  render();
  ov.appendChild(box);
  ov.onclick = (e) => { if (e.target === ov) _closeMeal(); };
  document.body.appendChild(ov);
}
