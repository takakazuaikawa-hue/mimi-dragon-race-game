// 自分で選んだ用事 → 寄り道 → 元の場所。進行判定は各機能のものをそのまま使う。
// 立ち寄り先は今のプレイ中だけ。セーブやレースに画面名・関数を持ち込まない。
(function (root) {
  "use strict";
  const p = () => state.player;
  const ui = () => state.ui;
  const t = (tag, cl, text) => {
    const node = el(tag, cl);
    node.textContent = text;
    return node;
  };
  const action = (name, detail, go, icon) => ({ name, detail, go, icon });
  function remember(kind, id, focus) {
    // 例：配信席→食べ歩き→屋台→安い家ごはん。各画面の用事を一件だけ覚える。
    const trim = back => !back ? null : back.kind === kind ? trim(back.prior)
      : {kind:back.kind,id:back.id,focus:back.focus,count:back.count,prior:trim(back.prior)};
    const nested = ["serial","article","course","meal","spot","letter","discovery","post","finding","snack","reunion","reading","partner"].includes(kind);
    ui().backTo = {kind,id,focus,prior:nested ? trim(ui().backTo) : null};
    if (kind==="partner"||kind==="article"||kind==="course"||kind==="shelf"||kind==="reading") ui().backTo.count=p().completedRaces;
  }
  function backAction(screen) {
    for(let back=ui().backTo; back; back=back.prior) {
      const link = target(screen,back);
      if (link) return link;
    }
    return null;
  }
  function target(screen, back) {
    const close = go => () => {
      if (back.prior) ui().backTo = back.prior;
      else delete ui().backTo;
      go();
    };
    if(back.kind==="partner" && back.count===p().completedRaces && ["meals","race_select","race_detail"].includes(screen)
        && chapterRead("5") && !p().flags?.gameCleared && typeof renderShinganRace==="function"){
      return action("第５話の地図","八頭の取材に戻る",close(renderShinganRace),"dragon");
    }
    if(back.kind==="reading" && screen!=="kiko" && p().completedRaces<=back.count+1 && root.readingRoute?.(back.id)){
      const page=root.readingRoute(back.id);
      return action("読みの手帖",page.detail,close(page.go),"notebook");
    }
    if(back.kind==="shelf" && screen!=="kiko" && typeof _kikoCats==="function"){
      const item=_kikoCats().find(c=>c.tag===back.id);
      if(!item)return null;
      if(screen==="result") {
        if(item.locked || back.count+1!==p().completedRaces)return null;
        return action(item.tag,"開いたので見にいく",close(()=>{ui()._kikoBack=item.tag;item.go();}),item.ic);
      }
      if(back.count===p().completedRaces && ["race_select","meals"].includes(screen))
        return action("紀行","写真と図鑑へ",close(()=>{ui()._kikoBack=item.tag;renderKiko();}),item.ic);
      return null;
    }
    if (back.kind==="course" && screen!=="kiko" && back.count===p().completedRaces) {
      return action("コースの記事","紀行へ戻る",close(()=>{
        renderKiko();
        document.querySelector(".ks-courses")?.scrollIntoView({block:"center"});
      }),"notebook");
    }
    if (back.kind === "article" && back.count===p().completedRaces && screen !== "kiko" && screen !== "kiko_read") {
      const no = KIKO_SERIAL.findIndex(e=>e.id === back.id)+1;
      if (no && kikoSerialDone(back.id)) return action("第"+no+"回", "読んでいた記事へ", close(()=>{
        renderKikoEpisode(back.id);
        const target = back.focus==="race" ? ".ff-film" : back.focus==="trail" ? ".ke-detour" : back.focus==="postcard" ? ".bp-personal" : ".ke-next";
        document.querySelector(target)?.scrollIntoView({block:"center"});
      }), "notebook");
    }
    if (back.kind === "serial" && screen !== "kiko" && screen !== "kiko_read") {
      const n = kikoSerialNext();
      if (!n || n.ep.id !== back.id) return null;
      return action("連載 第" + n.no + "回", n.ready ? (n.ep.direct ? "執筆へ" : "取材へ") : "取材メモ", close(() => {
        renderKiko();
        document.querySelector(".ks-next")?.scrollIntoView({block:"center"});
      }), "notebook");
    }
    if(back.kind==="reunion" && screen==="konron_map" && typeof _kmSpot!=="undefined" && _kmSpot===back.focus?.spot && root.DragonPicnic?.eligible(back.id)){
      const book=back.focus.from==="shingan"&&chapterRead("5")&&!p().flags?.gameCleared;
      return action(book?"八頭の取材":"竜舎",book?"島の地図で続きから":"仲間のところへ",close(()=>book?renderShinganRace():renderStable()),"dragon");
    }
    if (back.kind === "snack" && root.DragonPicnic?.eligible(back.id) && screen!=="stable") {
      const d=dragonById(back.id);
      if(d)return action(d.name,mealEaten(back.focus)?"覚えた一皿を差し入れに":"竜舎で会い直す",close(()=>{
        renderStable();showDragonDetail(back.id,{dish:back.focus});
      }),"dragon");
    }
    if (back.kind === "meal" && screen !== "meals") {
      const m = MEALS.find(m => m.id === back.id);
      if (!m) return null;
      return action("食べ歩き", mealEaten(m.id) ? "食べた一皿" : "料理のうわさ", close(() => {
        renderMeals(m.tier);
        const card = document.querySelector('[data-dish="' + m.id + '"]');
        card?.scrollIntoView({block:"center"});
        card?.focus({preventScroll:true});
      }), "meal");
    }
    if (back.kind === "post" && screen !== "sns" && chapterRead("3") && typeof myPosts==="function" && root.broadcastOn?.()) {
      const post = myPosts().find(d=>d.id===back.id && ((d.subject?.kind==="rondo"&&chapterRead("5")) || d.subject?.kind==="proposal"));
      if (post && typeof _igMyPostDetail==="function") return action(post.subject.kind==="proposal"?"町の返事":"元宮の投稿",post.subject.name || "島の人からの返事",
        close(()=>{renderSns("profile",true);_igMyPostDetail(post)}),"megaphone");
    }
    if (back.kind === "letter" && screen !== "chapter_four_journey" && chapterRead("4") && !chapterRead("5") &&
        !makuraPostReviewed() && myPosts().some(post=>post.id === back.id && validMakuraPost(post)))
      return action("マクラと読む", "この投稿に届いた返事", close(() => renderChapterFourJourney(true,back.id)), "megaphone");
    if(back.kind==="finding"&&screen!=="island_discovery"&&chapterRead("3")&&typeof IslandDiscovery!=="undefined"&&
       IslandDiscovery.exportDiscoveries(p().islandDiscovery).some(d=>d.caseId===back.id)){
      return action("発見の記録","この場所を手帖で読み返す",close(()=>{
        renderIslandDiscovery(back.id);
        if(back.focus==="pier")document.querySelector(".id-case .bp-offer")?.scrollIntoView({block:"center"});
        if(back.focus==="seram")document.querySelector(".rj-watch-routes")?.scrollIntoView({block:"center"});
      }),"notebook");
    }
    if (back.kind === "discovery" && screen !== "island_discovery" && chapterRead("3") && typeof IslandDiscovery !== "undefined") {
      if (IslandDiscovery.exportDiscoveries(p().islandDiscovery).some(row=>row.caseId === back.id)) return null;
      return action("調査の手帖", "さっきの手掛かりを見直す", close(() => renderIslandDiscovery(back.id)), "notebook");
    }
    if (back.kind === "desk" && screen !== "chapter_four_journey" && chapterRead("4") && !chapterRead("5"))
      return action("配信席", "マクラと続きを見る", close(() => renderChapterFourJourney(true)), "megaphone");
    if (back.kind === "pencil" && screen !== "konron_travelnote" && chapterRead("4") && root.SumikaMap)
      return action("スミカの地図", "写真を見せに窓口へ", close(root.SumikaMap.book), "compass");
    if (back.kind === "map" && screen !== "chapter_three_journey" && chapterRead("3") && !chapterRead("4"))
      return action("スミカの地図", "寄り道の続きへ", close(() => renderChapterThreeJourney(true)), "compass");
    if (back.kind === "spot" && screen !== "konron_map" && visitable(back.id))
      return action(KONRON_SPOTS[back.id].name, "立ち寄った場所へ", close(() => kmGotoSpot(back.id,back.focus==="postcard"?{quiet:true,bay:true}:{quiet:true,meal:back.focus})), "pin");
    return null;
  }
  function visitable(id) {
    if (!konronMapUnlocked() || !id) return false;
    const place = KONRON_SPOTS[id];
    return !!(place && _kmSpotOpen(place) && _kmHiddenQuiet(id));
  }
  function courseSpot(region) {
    const key = Object.keys(KONRON_SPOTS).find(id => KONRON_SPOTS[id].region === region);
    return visitable(key) ? key : null;
  }
  function photoHere() {
    const id = konronMapUnlocked() && _kmPhotoMission();
    return id && visitable(id) ? id : null;
  }
  function race(name = "レースを選ぶ", detail = "出走表で条件を見比べる", type = "win") {
    if (playerBroke()) return action("村を頼る", "ホームで支度を整える", () => renderHome(), "hand");
    const pick = () => {
      delete ui().runnerQuery;
      ui().placeTrial = type === "place";
      delete ui().wideTrial;
      if (hungryNeedsMeal()) renderMeals();
      else renderRaceSelect();
    };
    if (hungryNeedsMeal()) return action("ごはんを食べる", "食べたら、そのまま出走表へ", pick, "meal");
    return action(name, detail, pick, "flag");
  }
  // 勝ち飯／負け飯、うわさの料理、アヤの誘い。すべて同じ店と同じ値段を参照する。
  function kitchen(m,recipient) {
    if (!m || !m.where || typeof KM_SPOT_MEALS === "undefined") return null;
    const id = Object.keys(KM_SPOT_MEALS).filter(k => KM_SPOT_MEALS[k].includes(m.id) && visitable(k))
      .sort((a,b) => Number(m.where.includes(KONRON_SPOTS[b].name)) - Number(m.where.includes(KONRON_SPOTS[a].name)))[0];
    if (!id) return null;
    return action(KONRON_SPOTS[id].name + "で探す", "", () => {
      if(recipient && root.DragonPicnic?.eligible(recipient)){
        remember("reunion",recipient,{from:ui().screen,spot:id});
        remember("snack",recipient,m.id);
      }
      else remember("meal",m.id);
      if (!kmGotoSpot(id,{meal:m.id,deferGift:true})) renderMeals(m.tier);
    }, "pin");
  }
  // 食べ歩きの棚を全部開かず、少し残したい時と遠出したい時の一皿を見比べられる。
  function mealPicks() {
    const free = hungerFreeMealOk(), stomach = hungerGet();
    if (stomach >= 100) return [];
    const offers = MEALS.filter(m => !m.quiz && (!m.where || mealEaten(m.id)) && mealTierUnlocked(m.tier))
      .map(m => ({m, price:free ? 0 : mealPrice(m), races:hungerRacesAt(stomach + mealHeal(m))}))
      .filter(row => row.price <= p().coins && row.races > 0);
    if (!offers.length) return [];
    const longest = (a,b)=>b.races-a.races || a.price-b.price || mealHeal(b.m)-mealHeal(a.m);
    const last = offers.find(row=>row.m.id===p()._lastMealId);
    const light = offers.slice().sort((a,b)=>a.price-b.price || longest(a,b))[0];
    const full = offers.slice().sort(longest)[0];
    const choices = [];
    const offer = (row,label) => {
      if (!row || choices.some(x=>x.m.id===row.m.id)) return;
      choices.push({...row,label});
    };
    if (free) {
      offer(full,"しっかり食べる");
      offer(last,"前回の一皿");
      offer(offers.find(o=>!mealEaten(o.m.id)),"初めての味");
    } else {
      offer(light,"いちばん安い");
      // 財布を空にする一皿を、長めに走るためのおすすめにはしない。
      const far = offers.filter(o=>o.price < p().coins && o.races > light.races).sort(longest)[0];
      offer(far,"遠出するなら");
      offer(last,"前回の一皿");
    }
    return choices.slice(0,2);
  }
  function mealTrip(win) {
    const id = win ? "kachimeshi" : "makemeshi";
    const choices = visitable(id) && typeof KM_SPOT_MEALS !== "undefined"
      ? KM_SPOT_MEALS[id].map(k => MEALS.find(m => m.id === k)).filter(m => m && !m.quiz && mealTierUnlocked(m.tier))
      : [];
    const m = choices.sort((a,b) => mealPrice(a)-mealPrice(b)).find(m =>
      (hungerFreeMealOk() || mealPrice(m) <= p().coins) && (!mealEaten(m.id) || hungerGet() < 100));
    if (m) return action(KONRON_SPOTS[id].name + "で一息", hungerFreeMealOk() ? "一皿、今日はおごり" :
      mealPrice(m).toLocaleString("ja-JP") + "コインから　屋台をのぞく", () => {
      if (!kmGotoSpot(id,{meal:m.id,deferGift:true})) renderMeals();
    }, "meal");
    return action("家でごはん", hungerFreeMealOk() ? "今日はおごり　好きなものを一品" : "手持ちで食べられる一皿を探す", () => renderMeals("home"), "meal");
  }
  // 書く／取材／準備を本文末と紀行で共有。準備の途中で原稿を書き上げることはない。
  function serial(n) {
    if (!n) return null;
    const e = n.ep;
    if (n.ready) return e.direct
      ? action("第" + n.no + "回を書き上げる", e.title, () => _kikoWriteAndOpen(e.id), "notebook")
      : action(kikoSerialSpot(e).name + "で取材する", "連載 第" + n.no + "回", () => {
          const local = ui().screen === "konron_map" && document.querySelector("#km-panel button.km-serial");
          if (local?.dataset?.serial === e.id) {
            const closed = local.closest("details:not([open])");
            if (closed) closed.open = true;
            local.scrollIntoView({block:"center"});
            local.focus({preventScroll:true});
            return;
          }
          remember("serial",e.id);
          kmGotoSpot(e.spot,{serial:e.id, deferGift:true});
        }, "pin");
    let next;
    // 必要な一戦だけが残る場合は、済んだ用事の場所に送り返さない。
    const need = e.need();
    if (need.length) {
      if (e.id === "s02" && typeof dexUnlocked === "function" && !dexUnlocked()) {
        next=race("複勝の出走表へ","３着以内の一頭を選ぶ","place");
      } else if (e.id === "s05" && mallUnlocked()) {
        const fit = GOALS.find(g => g.id === "firstOutfit");
        next = action("ブニクロの試着室へ", "普段着を選ぶ", fit.go, "cart");
      } else if (["s06","s08","s12","s17"].includes(e.id)) {
        const ch = chapterDestination();
        if (ch) next = action(ch.label, ch.home, ch.go, "book");
      } else if (e.id === "s07" && p().wins >= 2) {
        const visit = typeof poroNextVisit === "function" && poroNextVisit();
        if (visit) next = action(visit.label, visit.lead, visit.go, "dragon");
      } else if (e.id === "s09" && chapterRead("3")) next = action("くらしツリーへ", "", () => renderLifeTree(), "trees");
      else if (e.id === "s10") next = action("食べ歩きを開く", "", () => renderMeals(), "meal");
      else if (e.id === "s13" && konronMapUnlocked()) next = action("島の地図を開く", "", () => renderKonronMap(), "compass");
      else if (e.id === "s14" && konronMapUnlocked()) next = action("島に記事の題材を探しに行く", "食べ歩きや写真を集めてホームへ", () => renderKonronMap(), "compass");
      else if (e.id === "s15" && photoHere()) next = action("今日の撮影場所へ", "", () => kmGotoSpot(photoHere(),{picture:true,deferGift:true}), "camera");
      else if (e.id === "s18" && chapterRead("5")) next = action("第５話の続きへ", "", () => renderShinganRace(), "flag");
      if (!next && e.region && kikoSerialCourseTarget()) {
        const info=courseInfo(e.region);
        if(info&&!playerBroke())next=action(info.locked?info.label:e.region+"の出走表へ", info.hint, () => filterCourse(e.region), "flag");
      }
    }
    if (!next && !e.direct && konronMapUnlocked() && !need.length && !visitable(e.spot))
      next = action("島で行き方を調べる", "", () => renderKonronMap(), "compass");
    if (!next) next = race(e.id === "s03" && !p().wins ? "単勝の出走表へ" : "次のレースを選ぶ");
    const target = next.go;
    return { ...next, go:() => { remember("serial",e.id); target(); } };
  }
  function nextStory() {
    const ch = chapterDestination();
    if (ch) {
      if (ch.type === "place" || ch.type === "story") {
        const why = {
          "1":"門の前で待っている人", "2":"気になる竜に、丸をつけたのは誰？",
          "3":"窓口の奥から声がする", "4":"観客席の上段から、弾んだ声がする",
          "5":typeof castStrangerSeen === "function" && castStrangerSeen() ? "あのお姉さんに、もう一度" : "レース場を見つめる人"
        };
        if (ch.type === "story") {
          why["3"]="差し出された相談用紙を持って";
          why["4"]="いまの声の主に会いに";
        }
        return action(ch.home, why[ch.id], ch.go, ch.type === "place" ? "pin" : "book");
      }
      const headline = ch.type === "race" && ch.id === "2" && _gBuniqro()
        ? "新しい服で、もう一戦"
        : ch.type === "race" && ch.id === "3" && !p().wins ? "一着を当てて、島を歩きたい" : ch.home;
      return action(headline, ch.type === "step" ? ch.label : "第" + ch.id + "話へ　" + ch.label, () => {
        if (ch.type === "race") { delete ui().runnerQuery; delete ui().placeTrial; delete ui().wideTrial; }
        ch.go();
      }, ch.type === "race" ? "flag" : "book");
    }
    if (chapterRead("5") && !getStoryFlag("gameCleared"))
      return action("第５話の続きへ", ShinganFinale.label(p()), () => renderShinganRace(), "flag");
    if (getStoryFlag("gameCleared")) return action("あの日の特別号", "島のみんなと、レースのあと", () => {
      renderKiko(); document.querySelector(".sj-special")?.scrollIntoView({block:"start"});
    },"book");
    return null;
  }
  // 一覧に並べる時の短い名前。ホームの下の札と同じ分け方・同じ言葉にする（docs/PLAYER_JOURNEY.md）。
  const SHORT = {"島の地図を開く":"島の地図","島で遊ぶ":"島あそび","ミミと散歩する":"散歩","ごはんを食べる":"ごはん","服を買う":"モール",
    "スミカの地図":"スミカの地図","調査の手帖":"調査の手帖","竜からレースを探す":"竜から探す","レースを選ぶ":"出走表","次のレースを選ぶ":"出走表",
    "竜の図鑑":"図鑑","龍舎へ":"龍舎","竜をスカウトする":"スカウト","着替える":"着替え","暮らしを整える":"家とお金",
    "紀行を開く":"原稿と記事","写真を撮る":"今日の一枚","今日の撮影場所へ":"今日の一枚","撮った写真を見る":"写真帳",
    "ピヨグラムを開く":"ピヨグラム","マクラに会う":"マクラの席","物語を読み返す":"これまでの話"};
  function index() {
    const groups = [["レース",[]],["おでかけ",[]],["竜",[]],["暮らし",[]],["紀行と物語",[]]].map(([name,rows]) => ({name,rows}));
    const seen = new Set();
    for (const tab of ["dragons","island","pages"]) for (const a of places(tab)) {
      if (seen.has(a.name)) continue;
      seen.add(a.name);
      const at = a.icon === "flag" || a.name === "竜からレースを探す" ? 0 : tab === "island" ? (["着替える","暮らしを整える"].includes(a.name) ? 3 : 1) :
        tab === "dragons" ? 2 : 4;
      groups[at].rows.push(a);
    }
    groups[0].rows.sort((a,b) => (b.icon === "flag") - (a.icon === "flag"));
    return groups.filter(g => g.rows.length);
  }
  function places(tab) {
    const map = konronMapUnlocked(), played = !!p().completedRaces;
    const result = [], add = (...args) => result.push(action(...args));
    const raceLink = (name, desc) => result.push(race(name, desc));
    const finding=()=>{const sheet=map && root.discoveryRoute?.();if(sheet)result.push(sheet);};
    const films=()=>{const book=played && root.readingRoute?.();if(book)result.push(book);};
    if (tab === "dragons") {
      if (played) add("竜からレースを探す", "会った子が出るレースを絞り込む", chooseRunner, "search");
      else raceLink("初めてのレースへ", "気になる竜を見つけよう");
      films();
      if (poroStableUnlocked()) add("龍舎へ", "ポロと、仲間になった竜たち", () => renderStable(), "dragon");
      if (poroScoutUnlocked()) add("竜をスカウトする", "島のどこにいるかを探す", () => renderScout(), "compass");
      if (dexUnlocked()) add("竜の図鑑", "これまでの記録を見る", () => renderCollection(), "book");
      else if (played && !hungryNeedsMeal() && !playerBroke()) result.push(race("複勝を試してみる", "３着以内の一頭を選ぶ　初的中で図鑑へ", "place"));
      if (map && chapterRead("2") && !poroStableUnlocked() && p().wins < 2) raceLink("単勝でもう一度、一着を当てる", "レース場の裏で、新しい出会い");
      else if (chapterRead("2") && p().wins >= 2 && !poroStableUnlocked() && !poroFound() && typeof poroNextVisit === "function") {
        const visit = poroNextVisit();
        if (visit) add(visit.label, visit.lead, visit.go, "dragon");
      }
      if (played && !result.some(r => r.icon === "meal" || r.icon === "hand") && chapterDestination()?.type !== "race") raceLink();
    } else if (tab === "island") {
      if (map) {
        add("島の地図を開く", "行きたい場所を選ぶ", () => renderKonronMap(), "compass");
        finding();
        if(root.IslandWays)add("島で遊ぶ", "釣り、写真クイズ、おみやげ探し", () => IslandWays.to("play"), "fish");
        if (chapterRead("3") && root.SumikaMap && chapterDestination()?.type !== "detour")
          add("スミカの地図", "自分で撮った写真を窓口に持っていく", root.SumikaMap.book, "camera");
        if (typeof renderKonronWalk === "function" && typeof Scene !== "undefined")
          add("ミミと散歩する", "港町で、ミミを自分で動かす", () => renderKonronWalk("city"), "paw");
      } else if (chapterDestination()?.id !== "3" && !playerBroke() && !hungryNeedsMeal())
        raceLink(p().wins ? "もう一戦、見にいく" : "島へ出るには、単勝で初勝利", p().wins ? konronWaitText() : "出走表を開く　・　単勝は１着を当てる券");
      if (chapterDestination()?.type !== "meal") add("ごはんを食べる", hungerFreeMealOk() ? "今なら一品、おごり" : "おなか " + hungerGet() + "／100　食べ歩きと自宅ごはん", () => renderMeals(),"meal");
      if (mallUnlocked()) add("服を買う", !_gBuniqro() ? "ブニクロの試着室へ" : "ショッピングモール", () => {
        if (!_gBuniqro()) GOALS.find(g => g.id === "firstOutfit").go(); else renderMall();
      }, "cart");
      else if (played && !playerBroke() && !hungryNeedsMeal() && !["income","race"].includes(chapterDestination()?.type)) raceLink("モールの開店まであと" + fmtCoins(Math.max(0,buniqroPrice() - p().coins)) + "コイン", "出走表を開く");
      add("着替える", "手持ちの服を見る", () => showMimiViewer(), "sparkles");
      add("暮らしを整える", "うちのこと、島のこと", () => renderAssets(),"trees");
    } else {
      if (played && kikoBegun()) {
        const pay = typeof kikoPayday === "function" && kikoPayday();
        if (pay && chapterDestination()?.type!=="income")
          add("紀行の売上　＋"+fmtCoins(pay.bonus),"きょうの明細を確認する",()=>showLoginBonus(kikoPayday(),kikoNextOutfit()),"book");
        const n = kikoSerialNext();
        const visit = n?.ready && !n.ep.direct;
        if (visit) result.push(serial(n));
        add("紀行を開く", visit ? "連載を読む、取材メモを開く" : n ? "連載 第" + n.no + "回　" + (n.ready ? "原稿を書ける" : "次の取材メモ") : "これまでの記事を読む", () => {
          renderKiko();
          if(n)document.querySelector(".ks-next")?.scrollIntoView({block:"center"});
        }, "notebook");
      } else if (played) add("サケに呼ばれている", "見てきたことを、覚えているうちに", () => renderKiko(), "notebook");
      else raceLink("サケに話を持っていくには", "まず一戦、気になる竜を追ってみよう");
      finding();
      films();
      if (map) {
        const id = photoHere();
        const shutter = ui().screen === "konron_map" && document.querySelector("#km-panel .km-shoot-btn[data-shoot]");
        const here = shutter?.dataset?.shoot;
        if (here && KONRON_SPOTS[here]) {
          const label = here !== id ? "ここで撮る" : typeof _kmPmDone === "function" && _kmPmDone(id) ? "今日の一枚　達成済み" : "今日の一枚";
          add("写真を撮る", label + "　" + KONRON_SPOTS[here].name, () => shutter.isConnected && shutter.click(), "camera");
        }
        if (id && id !== here) {
          const done = typeof _kmPmDone === "function" && _kmPmDone(id);
          if (!done || !here) add(here ? "今日の撮影場所へ" : "写真を撮る", (done ? "今日の一枚　達成済み　" : "今日の一枚　") + KONRON_SPOTS[id].name,
            () => kmGotoSpot(id,{picture:true,deferGift:true}), "camera");
        }
        add("撮った写真を見る", "島のフォト日記へ", () => renderKonronGallery(),"book");
      }
      if (chapterRead("4") && !chapterRead("5")) add("マクラに会う", "配信席で、写真と届いた声を見る", () => renderChapterFourJourney(true), "megaphone");
      if (broadcastOn()) add("ピヨグラムを開く", "投稿する、届いた声を読む", () => renderSns(), "comment");
      add("物語を読み返す", "流れ着いた朝と、これまでの出会い", () => renderStory(), "film");
    }
    return result;
  }

  function sheet(title, first) {
    const box = el("dialog","jl-sheet");
    box.setAttribute("aria-label",title);
    const head = el("header"), x = t("button","jl-close","×");
    x.type = "button"; x.setAttribute("aria-label","閉じる");
    head.append(t("h2",null,title),x);
    const body = el("div","jl-content");
    box.append(head,body);
    const before = document.activeElement;
    const leave = () => {
      if (box.open) box.close();
      box.remove();
      if (before?.isConnected) before.focus({preventScroll:true});
    };
    x.onclick = leave;
    box.oncancel = ev => { ev.preventDefault(); leave(); };
    box.onclick = ev => {
      if (ev.target !== box) return;
      const r=box.getBoundingClientRect();
      if (ev.clientX<r.left || ev.clientX>r.right || ev.clientY<r.top || ev.clientY>r.bottom) leave();
    };
    function row(a, cls) {
      const btn = el("button","jl-row " + (cls || ""));
      btn.type = "button";
      const wrap = el("span");
      wrap.append(t("b",null,a.name));
      if (a.detail) wrap.append(t("small",null,a.detail));
      btn.append(el("i",null,gi(a.icon || "pin")),wrap,t("em",null,"›"));
      btn.onclick = () => { leave(); a.go(); };
      return btn;
    }
    // 組み立てに失敗しても別画面を閉じ込めない。
    first(body, row, leave);
    document.body.append(box);
    box.showModal();
    x.focus({preventScroll:true});
  }
  function open(tab) {
    sheet(tab === "island" ? "おでかけ" : tab === "dragons" ? "竜" : "行き先", (body,row) => {
      const ret = backAction(ui().screen), story = nextStory();
      if (ret) body.append(row(ret,"jl-resume"));
      if (story && !(["配信席","マクラと読む"].includes(ret?.name) && chapterDestination()?.type === "detour" ||
          ret?.name === "スミカの地図" && story.name.includes("スミカの地図"))) body.append(row(story,"jl-story"));
      // まだ開いていない札から来た時は、その札の話だけを、わけと一緒に出す。
      if (tab) { body.append(...places(tab).map(a => row(a))); return; }
      for (const g of index()) {
        const sec = el("section","jl-group"), grid = el("div","jl-tiles");
        sec.append(t("h3",null,g.name),grid);
        for (const a of g.rows) {
          const name = SHORT[a.name];
          const b = row(name ? { ...a, name, detail:"" } : a, name ? "jl-tile" : "jl-wide");
          if (name && a.detail) b.title = a.detail;
          grid.append(b);
        }
        body.append(sec);
      }
    });
  }
  const backLabel = ret => ret.name === "マクラと読む" ? ret.name : ret.name + "へ";
  function hook(host, screen) {
    host.querySelectorAll?.(":scope > .jl-return, :scope > .jl-open").forEach(b=>b.remove());
    const home = screen === "home";
    const b = el("button",home ? "jl-open home" : "jl-open",gi("compass") + "<span>行き先</span>");
    b.type = "button"; b.setAttribute("aria-haspopup","dialog");
    b.onclick = ev => { ev.stopPropagation(); open(); };
    if (!home) {
      const ret = backAction(screen);
      if (ret) {
        const r = t("button","jl-return",backLabel(ret));
        r.type = "button"; r.onclick = ret.go; host.appendChild(r);
      }
    }
    host.appendChild(b);
  }

  function query() {
    const q = ui().runnerQuery;
    return q?.count === p().completedRaces ? q : null;
  }
  // 地図・写真・連載で同じ走路を指す。まだ投票できない会場は、いま昇格に使える組を別の行動として示す。
  function courseInfo(region) {
    if(!region)return null;
    const races=RACES.filter(r=>r.region===region);
    if(!races.length)return null;
    const min=Math.min(...races.map(r=>r.rank)), rank=p().rank;
    const locked=rank<min;
    const next=locked && typeof nextGoals==="function" && nextGoals(state).find(g=>g.kind==="rank");
    const warm=typeof hungryNeedsMeal==="function" && hungryNeedsMeal();
    const path=!next?"":Number.isFinite(next.byHits)?
      "ランク"+rank+"であと"+next.byHits+"回的中か、あと"+next.byRaces+"戦完走でランク"+(rank+1)+"へ。":next.short;
    return {min,locked,rank,
      hint:locked?"ここで賭けられるのはランク"+min+"から。"+path:"",
      label:(warm?"食事して、":"")+(locked?"ランク"+rank+"の出走表へ":"この走路の出走表へ")};
  }
  function filterCourse(region, id) {
    const info=courseInfo(region);
    if(!info)return false;
    if (typeof playerBroke==="function" && playerBroke()) { renderHome(); return true; }
    ui().runnerQuery = { ...(info.locked ? {rank:info.rank, goal:region} : {region}), count:p().completedRaces };
    if(!info.locked && id && byRunner().some(a=>a.d.id===id && a.races.some(r=>r.region===region)))ui().runnerQuery.id=id;
    ui().raceDist = "all";
    if(hungryNeedsMeal())renderMeals();else renderRaceSelect();
    return true;
  }
  function matches(r, q=query()) {
    return !q || ((!q.region || r.region===q.region) && (!q.rank || r.rank===q.rank) &&
      (!q.id || getRaceDragonIds(r).includes(q.id)));
  }
  function byRunner(scope) {
    // 今から入れる組だけ。未知の名前やポロの素性は券売所と同じルールで伏せる。
    const grouped = new Map();
    const known = p().collection || {};
    for (const race of RACES) {
      if (race.rank > p().rank || (scope && !matches(race,{region:scope.region,rank:scope.rank}))) continue;
      for (const id of getRaceDragonIds(race)) {
        if (!known[id]?.seen) continue;
        if (!grouped.has(id)) grouped.set(id,[]);
        grouped.get(id).push(race);
      }
    }
    const last = (p().lastRaceStudy?.runners || []).map(d=>d.id);
    const first = p().firstFlight?.race?.subject;
    const weight = id => last.includes(id) ? last.indexOf(id) : id===first ? 2 : 3;
    return Array.from(grouped,([id,races])=>({ d:DRAGONS.find(d=>d.id===id),races }))
      .filter(a=>a.d).sort((a,b)=>weight(a.d.id)-weight(b.d.id));
  }
  // 空腹で出走表から食事へ行くときだけ保留する。画面遷移用の目印をセーブに書き込まない。
  let held=null;
  function holdSheet() {
    const c=state.current;
    held=state.ui.screen==="race_detail" && c?.race && c.oddsResult && c.trialForms && c.bet ?
      {player:p(),count:p().completedRaces,race:c.race,market:c.oddsResult,forms:c.trialForms,bet:c.bet} : null;
    renderMeals();
  }
  function heldSheet(){
    const c=state.current;
    if(!held || !c || p()!==held.player || p().completedRaces!==held.count || c.race!==held.race ||
      c.oddsResult!==held.market||c.trialForms!==held.forms||c.bet!==held.bet)return null;
    return held.race;
  }
  function resumeSheet(){
    const race=heldSheet();
    if(!race||hungryNeedsMeal()||playerBroke())return false;
    renderRaceDetail(race,{fromMeal:true});
    return true;
  }
  function dropSheet(){held=null;}
  function followRunner(id, scope) {
    const who=byRunner(scope).find(a=>a.d.id===id);
    if(!who)return null;
    const d=who.d;
    if(playerBroke())return race();
    return action(raceStudyName(d)+"が走る組",who.races.length+"レース",()=>{
      ui().runnerQuery = {...scope,id:d.id,count:p().completedRaces};
      ui().raceDist = "all";
      delete ui().placeTrial;
      delete ui().wideTrial;
      if(hungryNeedsMeal())renderMeals();
      else renderRaceSelect();
    },"flag");
  }
  function chooseRunner() {
    const scope=query(),place=scope?.region || (scope?.rank && "ランク"+scope.rank);
    sheet(place?place+"で追える竜":"どの子を追いかける？", (body,row,leave) => {
      const choices = byRunner(scope);
      if (!choices.length && place) {
        body.append(row(action("ほかの組で探す","この中に、まだ顔なじみはいない",()=>{
          leave();delete ui().runnerQuery;renderRaceSelect();chooseRunner();
        },"search")));
      } else if (!choices.length) body.append(row(race("出走表から一頭を探す","出会った竜が、ここに残る")));
      const grid = el("div","jl-runners");
      for (const {d,races} of choices) {
        const button = el("button"), pic = el("img");
        button.type = "button";
        pic.src="images/dragons/"+d.id+".png"; pic.alt=""; pic.loading="lazy";
        button.append(pic,t("b",null,raceStudyName(d)),t("small",null,races.length+"レース"));
        button.onclick = () => {
          leave();
          followRunner(d.id,scope)?.go();
        };
        grid.appendChild(button);
      }
      body.appendChild(grid);
    });
  }
  function filterBar(host) {
    const q = query(), d = q && DRAGONS.find(d=>d.id===q.id);
    if (!p().completedRaces && !q) return;
    const fixed=q?.region || (q?.rank && "ランク"+q.rank+"の組");
    const remove=key=>{
      const next={...q};delete next[key];
      if(key==="region"){delete next.rank;delete next.goal;}
      if(!next.id&&!next.rank&&!next.region)delete ui().runnerQuery;
      else ui().runnerQuery=next;
      renderRaceSelect();
    };
    const b = el("button","jl-find",gi("search"));
    b.append(t("span",null,d ? raceStudyName(d)+"が出る組" : "竜から探す"));
    b.type="button";b.onclick=chooseRunner;
    host.append(b);
    if (d) {
      const clear=t("button","jl-clear","竜を解除");
      clear.type="button";clear.onclick=()=>remove("id");host.append(clear);
    }
    if(fixed){
      const region=t("button","jl-scope");
      region.append(t("b",null,fixed),t("span",null,"絞り込みを解除　×"));
      region.type="button";region.onclick=()=>remove("region");host.append(region);
    }
  }
  root.JourneyLinks = { remember, hook, open, backLabel, nextStory, race, backAction, kitchen, mealPicks, mealTrip, serial, query, filterBar, matches, courseInfo, filterCourse, courseSpot, photoHere, visitable, byRunner, followRunner, holdSheet, heldSheet, resumeSheet, dropSheet };
})(window);
