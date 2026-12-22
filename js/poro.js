// =========================================================================
// poro.js — 泣き虫竜ポロ：相棒キャラ／物語アーク／解放フラグ（表示専用メタ）
// =========================================================================
// 仕様書「泣き虫竜ポロ 実装仕様書」に基づく。★最重要の前提：
//   - ポロは既に DRAGONS（data_dragons.js）に「出走する人気竜」として存在する。
//     その出走・オッズ・配当・図鑑・既存の登場イベント(§10)は一切変更しない。
//   - 本モジュールが足すのは “相棒としてのポロ” ＝ 発見/聖龍幼体説/鑑定の物語、
//     龍舎・スカウト・グルメレースの解放フラグ、ダイアログ上の立ち絵キャラ登録。
//     すべて表示専用メタ。着順/オッズ/配当（race/odds/betting）には非干渉。
//
// 公開（グローバル関数・classic script）：
//   poroFound()            … ポロを発見済みか
//   poroScoutUnlocked()    … 竜スカウト解放済みか
//   poroStableUnlocked()   … 龍舎解放済みか
//   poroGourmetUnlocked()  … ポロのグルメレース解放済みか
//   maybePlayPoroArc(chId) … 第4章を開いた初回に発見〜鑑定アークを再生（renderStoryChapterから呼ぶ）
//   PORO_PROFILE           … 仕様のプロフィール（後続フェーズで参照）
// =========================================================================

// 仕様 §9 のプロフィール（表示専用・参照用）。
const PORO_PROFILE = {
  id: "poro",
  displayName: "ポロ",
  title: "泣き虫竜",
  species: "ムラサキマルチビ竜",
  growthStage: "juvenile",
  isSacredDragon: false,
  canRace: false,          // ＝“相棒システム経由では出走させない”の意。既存のレース出走ポロとは別レイヤ。
  canFly: true,             // 作者確認。登場時から飛べる。既存レースの出走とは独立。
  temperament: "timid",
  favoriteFoods: ["紫色の果実", "甘い木の実", "柔らかい根菜", "屋台の菓子", "特製ポロ饅頭"],
  dislikedThings: ["歓声", "雷鳴", "発走ベル", "怒鳴り声", "単独行動"],
  cries: ["ぽろ……", "きゅるる……", "ぴゃあっ！", "ぽろぉぉぉ……！", "……ぽろっ！"],
  mascotRole: true
};

// ── フラグ（state.player.flags に保存。getStoryFlag/setStoryFlag は event_hooks.js） ──
function poroFound() { return typeof getStoryFlag === "function" && getStoryFlag("poroFound"); }
function poroScoutUnlocked() { return typeof getStoryFlag === "function" && getStoryFlag("dragonScoutUnlocked"); }
function poroStableUnlocked() { return typeof getStoryFlag === "function" && getStoryFlag("dragonStableUnlocked"); }
function poroGourmetUnlocked() { return typeof getStoryFlag === "function" && getStoryFlag("poroGourmetRaceUnlocked"); }

// ★名付けの前は「ポロ」の名を出さない（2026-09-26・ユーザー決裁）。
//   ポロは出走竜として1戦目から走っているのに、物語では拾った仔に「まだ名前が無い」→ミミが「ポロ」と名付ける。
//   旧＝1戦目の出走表・結果・実況に「泣き虫竜ポロ」が出て、命名の場面が矛盾していた。
//   名付け（poroFound）までは「ちび紫竜」と表示し、名付けた瞬間から全画面で「泣き虫竜ポロ」になる。
//   ★表示名だけの差し替え＝id・能力・オッズ・着順・配当には一切触れない（name は表示にしか使われない）。
const PORO_UNNAMED = "ちび紫竜";
(function poroNameGate() {
  try {
    const d = (typeof DRAGONS !== "undefined") && DRAGONS.find(x => x.id === "poro");
    if (!d) return;
    const real = d.name;
    Object.defineProperty(d, "name", { configurable: true, enumerable: true,
      get: function () { return poroFound() ? real : PORO_UNNAMED; } });
    // 実況の決まり文句（commentary_data.js）も同じ名前に。「泣き虫」も名付けの場面まで伏せる。
    const pz = (typeof DRAGON_PERSONA !== "undefined") && DRAGON_PERSONA.poro;
    if (pz) {
      const base = Object.assign({}, pz);
      ["rising", "holding", "fading"].forEach(k => Object.defineProperty(pz, k, { configurable: true, enumerable: true,
        get: function () { return poroFound() ? base[k] : String(base[k]).replace(/ポロ/g, PORO_UNNAMED); } }));
      Object.defineProperty(pz, "trait", { configurable: true, enumerable: true,
        get: function () { return poroFound() ? base.trait : "小さいが、走りは崩れない。"; } });
    }
    // 解説の雑談で名指しする1本（BC_CHATTER）は、名付けまで流さない。
    if (typeof BC_CHATTER !== "undefined" && Array.isArray(BC_CHATTER)) {
      BC_CHATTER.forEach(c => {
        if (c && /ポロ/.test(c.line || "")) {
          const line = c.line;
          Object.defineProperty(c, "line", { configurable: true, enumerable: true,
            get: function () { return poroFound() ? line : (c.id === "unme_dragon_06" ? "小さな竜ほど、よく泣くんですって。ウンメちゃんも昔そうでしたぁ。" : line.replace(/ポロ/g, PORO_UNNAMED)); } });
        }
      });
    }
  } catch (e) {}
})();
// ★図鑑(竜を見る)は「序章＝はじめて的中」で開放（progression再設計・docs/PROGRESSION_DESIGN.md）。
// 深い情報は出会い回数で段階的に解放（第4話頃に自然と深まる）。everHit は的中で立つフラグ。
function dexUnlocked() {
  return !!(typeof getStoryFlag === "function" && getStoryFlag("everHit"))
    || !!(state.player && state.player.flags && state.player.flags.everHit);
}

// ── ダイアログ立ち絵キャラとして登録（紫＝仕様の体色。立ち絵 webp が無ければ絵文字へ自動FB） ──
(function registerPoroCast() {
  if (typeof window !== "undefined" && window.Dialogue && Dialogue.registerCast) {
    Dialogue.registerCast("poro", {
      name: "ポロ", color: "#9a6ad0", symbol: "🥹", side: "left",
      // 紫ポロ立ち絵（ユーザー提供・512×768透過）。表情差分：default/cry/surprise。未配置時はsymbolへ。
      img: {
        default: "images/cast/stand/poro.webp?v=2",
        cry: "images/cast/stand/poro_cry.webp?v=2",
        surprise: "images/cast/stand/poro_surprise.webp?v=2",
        happy: "images/cast/stand/poro_happy.webp?v=2",     // Codex納品（CAST_ART_BRIEF §4・欠損はdefaultへFB）
        eat: "images/cast/stand/poro_eat.webp?v=2",
        sleepy: "images/cast/stand/poro_sleepy.webp?v=2"
      }
    });
  }
})();

// ── 第4章 発見〜聖龍幼体説〜鑑定〜受容の物語アーク（立ち絵セリフ） ──
// キャラの声（[[mimi-costume-mall]] §キャラの役割）：ミミ=来訪者(反応/質問)、サケ=現場/竜を見る、
// ミズ=市場/価値、スミカ=生活/手配、マクラ=観客/熱狂、セレスティア=聖龍の意味/世界の天井。
// ★小出し設計（ユーザー指示）：出会いは2勝目という早期タイミングなので、まだ物語で会っていない
//   顧問（ミズ＝第2話／スミカ＝第3話／マクラ＝第4話／セレスティア＝第5話）はこの核心シーンに
//   出演させない。彼女たちの反応は別の短い後日談シーン（poro***FollowupScript）として切り出し、
//   実際にその章を読んだ後に1回だけ再生する＝進行に追いつくまで小出しにする。
//   核心シーン（発見・命名オチ）はナレーター／ミミ／ポロ／村人／サケ（第1話＝最初から知り合い）だけで回す。
// ★段階分け（ユーザー指摘「ポロの登場イベントが何回も出てくる。段階に分けて少しづつ物語が
//   進んだ方がいい」・2026-07-31）：以前は2勝目の一瞬に【23行の発見VN＋溜まっていた顧問の後日談を
//   まとめ再生＋解放ポップ】が連続で降ってきていた（実測4連続）。同じ「ポロが来た」を角度を変えて
//   4回見せる形になっていて、話が進んでいる感じがしない。
//   → ポロの物語は **1回にひとつだけ／レースを挟んで順に** 進む（nextPoroBeat／maybePlayPoroBeat）。
//   切れ目は物語のほうが元から用意していた：サケの「鑑定に出せ。話はそれからだ。」——鑑定に出したのに
//   結果が同じ場面で読み上げられていたのが不自然だったので、ここで段を割る。
//   ①出会い（単勝2勝目）→ 鑑定に出して引く／②鑑定の結果（+1レース）→ 種明かし・命名・解放
//   ／③以降 顧問の後日談を1本ずつ（+2レースずつ）。
const PORO_BEAT_GAP = 2;   // 顧問の後日談の間隔は維持する
const PORO_APPRAISAL_GAP = 1; // 出会いと鑑定は分け、もう一戦を待つだけの反復は足さない

// ① 出会い：拾う → 聖龍の幼体では！？の騒ぎ → サケ「鑑定に出せ」で引く。まだ名前は無い。
function poroDiscoveryScript() {
  const race = typeof state !== "undefined" && state.current;
  const raced = race?.settled && race.raceResult?.entries?.some(row => row.dragon.id === "poro");
  const watched = raced && race.bet?.selections?.includes("poro");
  const filmed = typeof state !== "undefined" && state.player?.flags?.makuraLastFilmed==="poro";
  const called = typeof window !== "undefined" && window.FirstFlight?.told?.(state.player)?.id === "poro";
  return [
    {s:"narrator",bg:"images/bg/stable.webp",place:"レース場の裏手",t:"木箱の陰で、小さな翼が小刻みに震えていた。",action:"しゃがんで、のぞく"},
    {s:"poro",name:PORO_UNNAMED,e:"surprise",t:"……ぽろ……ぴゃっ……！"},
    {s:"mimi",e:"default",t:called ? "……あっ！　サケさんに話した、あの子だ。わたし、きみの名前が知りたかったんです。" : filmed ? "あっ、火竜杯の！　……最後まで、カメラで追いかけてたんですよ。" : watched ? "あっ、さっきわたしが応援してた子！　……どうしたの？" : raced ? "あっ、さっきのレースの子だ。……こんなにちっちゃかったんですね。" : "わわっ、ごめんね。こわくないよ。ほら、おいで。"},
    {s:"narrator",t:"ミミが手を差し出すと、仔竜はそっと手のひらに鼻を押しつけた。",react:[{s:"poro",e:"default"}]},
    {s:"villager",t:"紫の鱗が、光っとる。……まさか、聖龍の仔か！？　おい、測定器が振り切れたぞ！"},
    {s:"mimi",e:"panic",t:"あの……その機械、この子の涙と鼻水で、びしょびしょですけど……。"},
    {s:"sake",t:"ふん、ショートだな。……だが、お前が不安そうにするたびに、耳が動く。"},
    {s:"poro",name:PORO_UNNAMED,e:"cry",t:"……ぽろぉ……。",react:[{s:"mimi",e:"listening"}]},
    {s:"sake",t:"憶測じゃ竜は育たん。鑑定所に診てもらえ。"},
    {s:"mimi",e:"smile",t:"はいっ。……だいじょうぶ。ちゃんと迎えに来ますからね。",action:"仔竜を連れて鑑定所へ"}
  ];
}
// ② 鑑定が済むまで、出走表と同じ呼び名。ここで初めてミミが名前をつける。
// 鑑定で人が帰ったあと、はじめて二人だけで分けた一つの実。
// 会話と同じ進行を使う。手に取らなかった記念写真を巻末に加えない。
function poroFruitScene(owner) {
  const pictures = {offer:"poro_offers",bite:"poro_shares"};
  let frame;
  return (stage,page,line,next) => {
    if(!page) {frame?.remove();frame=null;return;}
    if(!frame){
      frame=el("div","pp-scene");
      stage.append(frame);
    }
    frame.dataset.page=page;
    const direct = (cls,label) => {
      const b=el("button",cls);
      b.type="button";b.setAttribute("aria-label",label);
      b.onclick=e=>{ e.stopPropagation();if(b.isConnected && owner===state.player)next(); };
      return b;
    };
    if(page==="sealed"){
      const paper=direct("pp-envelope","鑑定書の封を開く");
      paper.innerHTML="<b>ミミ 様</b><span>竜の鑑定所</span><i>開</i>";
      frame.append(paper);
      return;
    }
    if(page==="open"){
      const paper=el("section","pp-paper",
        '<small>竜の鑑定所</small><b>鑑定書</b><dl>'+
        '<dt>種名</dt><dd>ムラサキマルチビ竜</dd><dt>成長段階</dt><dd>幼体</dd>'+
        '<dt>聖龍との血縁</dt><dd>なし</dd><dt>特殊能力</dt><dd>なし</dd></dl><em>食べ過ぎの傾向あり</em>');
      frame.replaceChildren(paper);
      window.Sfx?.play("unfold");
      return;
    }
    if(page==="offer"){
      for(const [id,stem] of Object.entries(pictures)){
        const img=new Image();
        img.className="pp-"+id;
        img.alt=id==="offer"?"仔竜が両手で紫の果実を差し出している":"半分にした実をほおばり、翼が上がった";
        img.src="images/story/late/"+stem+".webp";
        img.onerror=()=>frame?.classList.add("pp-unavailable");
        frame.append(img);
      }
    }
    if(page==="share"){
      const berry=direct("pp-berry","紫の実をなぞるか、タップして半分こする");
      // 指をすべらせても、直接押しても同じ。前の行に戻る入力はない。
      berry.onpointerdown=e=>{
        if(!e.isPrimary || e.button!==0)return;
        berry.setPointerCapture(e.pointerId);
        const x=e.clientX,y=e.clientY;
        berry.onpointerup=end=>{
          if(e.pointerId!==end.pointerId||Math.hypot(end.clientX-x,end.clientY-y)<9)return;
          // 画面をなぞるとタッチ端末は click を作らない。離した瞬間に同じ動作へ。
          end.preventDefault();
          const guard=event=>{event.preventDefault();event.stopPropagation();};
          const guardFrame=frame;
          berry.click();
          guardFrame.addEventListener("click",guard,true);
          setTimeout(()=>guardFrame.removeEventListener("click",guard,true),320);
        };
        berry.onpointermove=m=>{
          if(!berry.hasPointerCapture(m.pointerId))return;
          const dx=m.clientX-x,dy=m.clientY-y;
          if(Math.hypot(dx,dy)>6)berry.style.setProperty("--cut",Math.atan2(dy,dx)+"rad");
        };
      };
      frame.append(berry);
    }
    if(page==="bite"){
      frame.querySelector(".pp-berry")?.remove();
      window.Sfx?.play("fruitBite");
      if(owner===state.player && typeof setStoryFlag==="function")setStoryFlag("poroSharedFruit",true);
    }
  };
}
function poroAppraisalScript() {
  const called = typeof window !== "undefined" && window.FirstFlight?.told?.(state.player)?.id === "poro";
  return [
    {s:"narrator",bg:"images/bg/office.webp",place:"鑑定所",t:"封を切る前から、みんながミミの肩越しにのぞきこんでいる。",folio:"sealed",action:"鑑定書を開く"},
    {s:"mimi",t:"いちばん下に、小さな字で……{w:400}「食べ過ぎの傾向あり」？",e:"curious",folio:"open"},
    {s:"villager",t:"なーんだ、ふつうの仔竜か。祭祀布も、よく見りゃ夜市の古布屋のやつだ。"},
    {s:"narrator",t:"みんなの足音が遠ざかる。こつん、と何かが膝に当たった。",exit:["villager"],action:"しゃがんでみる"},
    {s:"poro",name:PORO_UNNAMED,t:"……ぽろ？",e:"default",folio:"offer"},
    {s:"mimi",t:"……これ、わたしに？　{w:320}じゃあ、半分こしましょうか。",e:"smile",folio:"share",action:"果実を半分こする"},
    {s:"poro",name:PORO_UNNAMED,t:"……きゅるるっ。",e:"eat",folio:"bite"},
    {s:"sake",t:"で、名前は決めたのか。",voiceOnly:true,react:[{s:"mimi",e:"smile"},{s:"poro",e:"eat"}]},
    {s:"mimi",t:"ポロ。泣き虫の、ポロです。わたしの……相棒。",e:"smile",react:[{s:"poro",e:"default"}]},
    ...(called ? [{s:"mimi",t:"次にきみが走ったら、今度はちゃんと呼べますね。……ポロ！",e:"happy",action:"もう一度、名前を呼ぶ",react:[{s:"poro",e:"surprise"}]}] : []),
    {s:"mimi",t:"よかった。{w:420}ポロは、ポロのままでいいです。",e:"smile"},
    {s:"poro",t:"……ぽろっ！",e:"happy",react:[{s:"mimi",e:"happy"}]}
  ];
}
// 後日談Ⓐ-1：第2話（ミズと市場）を実際に読んだ後、初めて開いた時に1回だけ再生。ミズ＝市場・期待値の視点。
function poroMizuFollowupScript() {
  return [
    ["narrator", "帳簿から目を上げたその人が、ミミの腕の中をちらりと見た。"],
    ["mizu", "それが噂の“聖龍の幼体”ね。……ふふ。あの一週間、紫の布は三倍に跳ねたのよ、あはん。"],
    ["mimi", "え……ポロ、なんにもしてないのに……。", "default"],
    ["mizu", "そう。価値ではなく、期待だけが値を吊り上げた。——その子の値段はゼロ。だから安心して、抱いていなさい。"],
    ["poro", "……ぽろ？", "default"]
  ];
}
// 後日談Ⓐ-2：第3話（スミカと生活の立て直し）を実際に読んだ後、初めて開いた時に1回だけ再生。スミカ＝生活・住居の視点。
function poroSumikaFollowupScript() {
  return [
    ["narrator", "住まいの点検に来た秘書が、部屋の隅の毛布の山を見つけて足を止めた。"],
    ["sumika", "ミミ様。竜は情緒ではなく設備です。寝床・水場・餌箱——三点、手配いたしました。"],
    ["mimi", "そ、そこまで……！？ ポロ、おうちができたって。", "happy"],
    ["sumika", "生活が整えば、竜は泣き止みます。……ええ。人も、同じです。"],
    ["poro", "……ぽろっ！"]
  ];
}
// 後日談Ⓑ：第4話（マクラと推し竜文化）を実際に読んだ後、初めて開いた時に1回だけ再生。
function poroMakuraFollowupScript() {
  return [
    ["narrator", "ポロの噂は、あっという間に配信者の耳に入っていた。"],
    ["makura", "出たっ！ 噂の紫の仔竜！ この子、バズらせない手はないよ！？"],
    ["mimi", "……この子はポロです。世界は救いません。ただの、食いしん坊で。", "smile"],
    ["makura", "そういうとこも込みで、バズるんだよね。人気って、正体よりキャラだから。"],
    ["poro", "……ぽろ？", "default"]
  ];
}
// 後日談Ⓒ：第5話（セレスティアの神眼）を実際に読んだ後、初めて開いた時に1回だけ再生。
function poroCelestiaFollowupScript() {
  return [
    ["narrator", "終章の気配が近づく頃、あの旅人がふらりとポロを覗き込んだ。"],
    ["celestia", "……ただの仔竜だね。でも、ときどき思うんだ。“ただの”が、いちばん強く続くのかもって。"],
    ["mimi", "……セレスティアさん？", "default"],
    ["celestia", "なんでもないよ。大事にしてあげてね、その子。"],
    ["poro", "……ぽろっ！"]
  ];
}

// ── 段の間合い（レース数） ───────────────────────────────────────────────
// 「1回にひとつだけ／レースを挟んで順に」を保証する。completedRaces を物差しにするので、
// 勝っても負けても進む＝物語が止まらない。
function _poroRaces() { return (state.player && state.player.completedRaces) || 0; }
function _poroBeatMark() {
  const fl = (state.player && state.player.flags) || {};
  return (fl._poroBeatAt == null) ? -999 : fl._poroBeatAt;
}
function _poroMarkBeat() {
  try { state.player.flags._poroBeatAt = _poroRaces(); if (typeof saveGame === "function") saveGame(); } catch (e) {}
}
function _poroGapOk(beat) { return _poroRaces() >= _poroBeatMark() + (beat?.id === "appraisal" ? PORO_APPRAISAL_GAP : PORO_BEAT_GAP); }

// ★次に進むべき段を1つだけ返す（無ければ null）。ここがポロの物語の唯一の進行表。
//   gap:false ＝ 間合い不要／gap:true ＝ 鑑定は一戦、顧問の後日談は二戦を空ける。
// 出会い＝単勝2勝目。ただし、ミズに会って二戦たってから（序盤の出来事を重ねない・docs/PLAYER_JOURNEY.md）。
function poroMeetReady() {
  const p = state.player || {};
  if ((p.wins || 0) < 2) return false;
  if (typeof chapterRead !== "function" || chapterRead("3")) return true;
  if (!chapterRead("2")) return false;
  const at = p.flags?._chapter_read_race_2;
  return typeof at !== "number" || (p.completedRaces || 0) >= at + 2;
}
function nextPoroBeat() {
  if (!_poroSeen("poroMet")) {
    if (!poroMeetReady()) return null;
    return { id: "met", gap: false, script: poroDiscoveryScript, flag: "poroMet" };
  }
  if (!poroFound()) return { id: "appraisal", gap: true, script: poroAppraisalScript, done: completePoroDiscovery };
  const f = pendingPoroFollowups()[0];                                  // 顧問の後日談は章順に1本ずつ
  if (f) return { id: "fu_" + f.cast, gap: true, script: f.script, flag: f.flag };
  return null;
}
// 段を1つだけ再生する。ignoreGap＝章を開いた取りこぼし救済など、間合いを問わず出したい時。
function maybePlayPoroBeat(ignoreGap, onDone) {
  if (!(typeof window !== "undefined" && window.Dialogue && Dialogue.play)) return false;
  const beat = nextPoroBeat();
  if (!beat) return false;
  if (beat.gap && !ignoreGap && !_poroGapOk(beat)) return false;
  const recipient = state.player;
  const raceTalkKey = "poro:" + beat.id;
  if (window._poroArcPlaying) {
    // 図鑑で鑑定を受け取るときは、保留中の同じ会話をこの入口で開く。
    const offered = typeof onDone === "function" && Dialogue.startOfferedRaceTalk?.(raceTalkKey);
    if (!offered) return false;
    offered.then(() => { if (state.player === recipient) onDone(); }, () => {});
    return true;
  }
  window._poroArcPlaying = true;
  const scene = beat.id === "met" || beat.id === "appraisal";
  const finalChapter = typeof chapterRead==="function" && chapterRead("5");
  Dialogue.play(beat.script(), { force:true, raceTalkKey, islandPair:scene, finale:scene && finalChapter,
    ...(beat.id==="appraisal" ? {folio:poroFruitScene(recipient)} : {}),
    ...(scene ? {encounter:{episode:beat.id === "met" ? "小さな翼" : "鑑定の知らせ"}} : {}) }).then(function () {
    window._poroArcPlaying = false;
    if (state.player !== recipient) return;
    if (beat.flag && typeof setStoryFlag === "function") setStoryFlag(beat.flag, true);
    _poroMarkBeat();
    if (typeof beat.done === "function") beat.done();
    // ★出会いの会話が終わったら、「鑑定に出した。結果はあと◯戦ほど」を一言残す（2026-11-13）。
    //   以前は会話が閉じると何も残らず、次に何を待っているのかが画面から消えていた（Codex の通し試験）。
    //   待っているあいだは、図鑑の先頭にも「鑑定中」の一枚が出る（ui_render.js renderCollection → poroAppraisalCardHtml）。
    if (beat.id === "met") {
      try { if (typeof _showUnlockToast === "function") _showUnlockToast(PORO_UNNAMED + "を、鑑定に出した。一戦を終えると、図鑑で知らせを受け取れます。"); } catch (e) {}
    }
    if (typeof saveGame === "function") saveGame();
    if (typeof onDone === "function") onDone();
    else if (scene && state.ui.screen==="result" && typeof refreshResultActions==="function") refreshResultActions();
  }, function () { window._poroArcPlaying = false; });
  return true;
}
// 島で相棒を探す人と、レースの結果から向かう人に同じ行き先を示す。
// 出会うための条件は nextPoroBeat のもの。出走表を絞るだけで竜も券も選ばない。
function poroNextVisit() {
  if (poroFound()) return null;
  const p = state.player, news = poroAppraisalWaiting();
  const lead = poroRaceLead();
  if (news ? !news.left : poroMeetReady()) {
    return {
      kind: "scene", lead, label: news ? "鑑定所の返事を開く" : "レース場の裏手をのぞく",
      go() {
        const screen = state.ui.screen;
        if (!maybePlayPoroBeat(false, () => {
          if (state.player !== p || state.ui.screen !== screen) return;
          if (screen === "shingan") renderShinganRace();
          else if (screen === "result" && typeof refreshResultActions === "function") refreshResultActions();
        })) renderCollection();
      }
    };
  }
  const broke = typeof playerBroke === "function" && playerBroke();
  const hungry = typeof hungryNeedsMeal === "function" && hungryNeedsMeal();
  const racing = !news && typeof RACES !== "undefined" && RACES.some(r => r.rank <= p.rank && getRaceDragonIds(r).includes("poro"));
  return {
    kind: "race", lead,
    label: broke ? "村で支度を整える" : hungry ? "ごはんを食べてレースへ" : news ? "知らせを待つ間の一戦を選ぶ" : racing ? "ちび紫竜が出る組を見る" : "出走表を開く",
    go() {
      if (state.player !== p) return;
      if (broke) { renderHome(); return; }
      delete state.ui.placeTrial;
      delete state.ui.wideTrial;
      delete state.ui.runnerQuery;
      if (state.ui.screen==="shingan" || state.ui.screen==="result" && typeof chapterRead==="function" && chapterRead("5"))
        window.JourneyLinks?.remember("partner","poro");
      state.ui.poroTrip = p.completedRaces;
      state.ui.raceDist = "all";
      if (racing)state.ui.runnerQuery = {id:"poro", count:p.completedRaces};
      if (hungry) renderMeals();
      else renderRaceSelect();
    }
  };
}
// ── 鑑定待ち（出会いは済んだが、結果はまだ）の見せ方 ─────────────────────────
//   left＝結果が届くまでのレース数（0＝次のレースのあとに届く）。表示のためだけの読み取り。
function poroAppraisalWaiting() {
  try {
    if (!_poroSeen("poroMet") || poroFound()) return null;
    return { left: Math.max(0, _poroBeatMark() + PORO_APPRAISAL_GAP - _poroRaces()) };
  } catch (e) { return null; }
}
// 終章に先に着いた場合も、出会いと鑑定を通常の結果画面から進める。
function poroRaceLead() {
  const left = Math.max(0, 2 - (state.player.wins || 0));
  if (left) return "単勝をあと" + left + "回当てると、レース帰りに小さな竜と出会える。";
  if (!_poroSeen("poroMet") && !poroMeetReady()) return "レースを見に通っていると、帰り道で小さな羽音に気づく。";
  const appraisal = poroAppraisalWaiting();
  if (appraisal && appraisal.left > 0) return "あと" + appraisal.left + "戦で鑑定所から返事が届く。どのレースでも、勝っても負けても。";
  return appraisal ? "鑑定の知らせが届いた。竜の図鑑で受け取ろう。" : "単勝２勝。レース場の裏で、小さな羽音がする。";
}
// 図鑑の先頭に出す「鑑定中」の一枚（待っていなければ空文字）。名前の種明かしはしない＝PORO_UNNAMED のまま。
function poroAppraisalCardHtml() {
  const w = poroAppraisalWaiting();
  if (!w) return "";
  const when = w.left > 0 ? `鑑定の結果は、あと<b>${w.left}戦</b>ほどで届く。` : `鑑定所から、<b>知らせが届いている</b>。`;
  return `<div class="card dex-wait"><span class="dex-wait-ph">${poroStandeeHTML(64)}</span>` +
    `<span class="dex-wait-tx"><b>鑑定中 — ${PORO_UNNAMED}</b>` +
    `<small>レース場の裏手で出会った仔。名前は、まだ無い。<br>${when}</small></span></div>`;
}
// ★出会い＝序盤の「2勝目」（ユーザー指定）。ポロは第3・4章の一枚絵に既に登場するため、章開放
//   （総資産100万＝第4章）より前に加入させる。wins＝単勝的中数。結果画面(renderResult)から呼ぶ。
//   ★以後この1本が「ポロの物語を1段だけ進める」窓口＝レース結果ごとに最大1本しか出ない。
function maybePlayPoroArcOnWin() { return maybePlayPoroBeat(false); }
// フォールバック：万一2勝より先に第3/4章へ到達していたら、章を開いた時に出会いを再生（取りこぼし防止）。
function maybePlayPoroArcOnChapter(chId) {
  if (chId !== "3" && chId !== "4") return false;
  if (poroFound()) return false;
  return maybePlayPoroBeat(true);
}
// 後日談の共通再生ヘルパー（_playPoroArcと同じ二重起動ガードを共用＝同時に2つ走らせない）。
function _playPoroFollowup(script, seenFlag) {
  if (!(typeof window !== "undefined" && window.Dialogue && Dialogue.play)) return false;
  if (window._poroArcPlaying) return false;
  window._poroArcPlaying = true;
  Dialogue.play(script, { force: true }).then(function () {
    window._poroArcPlaying = false;
    if (typeof setStoryFlag === "function") setStoryFlag(seenFlag, true);
    _poroMarkBeat();                                   // 章から出した分も間合いに数える＝次の段が続けて来ない
    if (typeof saveGame === "function") saveGame();
  });
  return true;
}
// ★門番の正本＝顧問の“登場”は advisorMet(castKey)（総資産しきい値 AND その章の既読）だけで判定する。
//   Dialogue は STORY_CAST をそのまま使う＝台本に mizu/sumika/… を書いた瞬間に本名・テーマ色・立ち絵が
//   出てしまうため、後日談の門番も _chapter_intro_N の直読みではなく advisorMet に一本化する。
//   （fail-closed：advisorMet が未定義なら false ＝ 出さない。既読フラグは再生完了後にしか立たないので、
//     一時的に閉じても内容が消えることはなく、条件を満たした時に再生される。）
function _poroAdvisorMet(castKey) {
  try { return (typeof advisorMet === "function") && !!advisorMet(castKey); } catch (e) { return false; }
}
function _poroSeen(flag) { return !!(typeof getStoryFlag === "function" && getStoryFlag(flag)); }

// 小出しⒶ-1：ポロ発見済み＆ミズと出会った後、初回だけミズの後日談を再生（renderStoryChapterから呼ぶ）。
function maybePlayPoroMizuFollowup() {
  if (!poroFound()) return false;
  if (!_poroAdvisorMet("mizu")) return false;
  if (_poroSeen("poroMizuSceneSeen")) return false;
  return _playPoroFollowup(poroMizuFollowupScript(), "poroMizuSceneSeen");
}
// 小出しⒶ-2：ポロ発見済み＆スミカと出会った後、初回だけスミカの後日談を再生。
function maybePlayPoroSumikaFollowup() {
  if (!poroFound()) return false;
  if (!_poroAdvisorMet("sumika")) return false;
  if (_poroSeen("poroSumikaSceneSeen")) return false;
  return _playPoroFollowup(poroSumikaFollowupScript(), "poroSumikaSceneSeen");
}
// 小出しⒷ：ポロ発見済み＆マクラと出会った後（第4話）、初回だけマクラの後日談を再生。
function maybePlayPoroMakuraFollowup() {
  if (!poroFound()) return false;
  if (!_poroAdvisorMet("makura")) return false;
  if (_poroSeen("poroMakuraSceneSeen")) return false;
  return _playPoroFollowup(poroMakuraFollowupScript(), "poroMakuraSceneSeen");
}
// 小出しⒸ：ポロ発見済み＆セレスティアと出会った後（第5話＝正体解禁）、初回だけ後日談を再生。
//   ★伏線段階（celestiaStrangerSeen だけ立っている状態）では advisorMet が false ＝ 本名も立ち絵も出さない。
function maybePlayPoroCelestiaFollowup() {
  if (!poroFound()) return false;
  if (!_poroAdvisorMet("celestia")) return false;
  if (_poroSeen("poroCelestiaSceneSeen")) return false;
  return _playPoroFollowup(poroCelestiaFollowupScript(), "poroCelestiaSceneSeen");
}
// ui_story.js から章を開くたびに呼ぶ窓口（2→ミズ、3→スミカ、4→マクラ、5→セレスティア）。
// ★発見アークが同じ呼び出しで走った直後は poroFound() がまだ false（フラグは再生完了後に立つ）ため、
//   後日談はここでは走らず、次にその章を開いた時に再生される＝二重再生しない。
function maybePlayPoroFollowupOnChapter(chId) {
  if (chId === "2") return maybePlayPoroMizuFollowup();
  if (chId === "3") return maybePlayPoroSumikaFollowup();
  if (chId === "4") return maybePlayPoroMakuraFollowup();
  if (chId === "5") return maybePlayPoroCelestiaFollowup();
  return false;
}

// ★取りこぼし防止の変遷（重要）：後日談は「章を開いた時」に出るが、第2話（総資産3千）・第3話（3万）は
//   出会い（単勝2勝目）より先に読まれるのが普通。そのままだと「章をもう一度開き直した時」にしか流れず、
//   多くのプレイヤーが見ないまま終わる——という問題に対し、以前は【発見の瞬間に溜まった分を全部まとめて
//   再生する】追いつき再生を入れていた。それが「ポロの登場イベントが何回も出てくる」の原因だったので撤去。
//   ★取りこぼし防止の役目は nextPoroBeat が引き継いでいる（レース結果ごとに、溜まった後日談を1本ずつ
//   順に出す）＝見逃さないまま、一度に降ってこない。門番は従来どおり advisorMet（未登場の顧問は出ない）。
const PORO_FOLLOWUPS = [
  { cast: "mizu",     flag: "poroMizuSceneSeen",     script: poroMizuFollowupScript },
  { cast: "sumika",   flag: "poroSumikaSceneSeen",   script: poroSumikaFollowupScript },
  { cast: "makura",   flag: "poroMakuraSceneSeen",   script: poroMakuraFollowupScript },
  { cast: "celestia", flag: "poroCelestiaSceneSeen", script: poroCelestiaFollowupScript }
];
// まだ見ていない＝「出会い済みの顧問 × 未再生」の後日談（章順）。
function pendingPoroFollowups() {
  if (!poroFound()) return [];
  return PORO_FOLLOWUPS.filter(f => _poroAdvisorMet(f.cast) && !_poroSeen(f.flag));
}
// 発見完了＝フラグ確定（poroFound＋鑑定＋スカウト/龍舎を同時解放）。仕様 §8・§12。
function completePoroDiscovery() {
  if (typeof setStoryFlag !== "function") return;
  setStoryFlag("poroFound", true);
  // ★撤去（2026-07-31・フラグ監査）：poroAppraisalStarted / poroAppraisalCompleted /
  //   poroConfirmedNotSacredDragon の3つは、ここで poroFound と**同じ瞬間に**立てていたのに
  //   どこからも読まれていなかった（＝poroFound が真なら必ず真＝情報量ゼロ）。
  //   鑑定の途中経過を分けて見たくなったら、そのとき読み手と一緒に足すこと。
  setStoryFlag("dragonScoutUnlocked", true);
  setStoryFlag("dragonStableUnlocked", true);
  // 解放通知はこの1枚だけ（溜まった後日談は次のレース以降に1本ずつ届く＝ここで重ねない）。
  showPoroUnlockNotice();
}

// 新機能解放通知（仕様 §12「UI上で新機能解放通知が表示される」）。
function showPoroUnlockNotice() {
  if (typeof showInfoPopup !== "function") return;
  const finale = typeof chapterRead === "function" && chapterRead("5") && !state.player?.flags?.gameCleared && typeof renderShinganRace === "function";
  const go = finale ? {label:"ポロと島へ", fn:renderShinganRace}
    : typeof renderStable === "function" ? {label:"ポロの龍舎へ", fn:renderStable} : null;
  showInfoPopup("ポロが仲間になった！",
    '<figure class="sj-partner"><img src="images/cast/stand/poro_happy.webp?v=2" alt="泣き虫竜ポロ">' +
    '<figcaption>龍舎とドラゴンスカウト</figcaption></figure>' +
    '<div class="mm-note">' + (finale ? '「ポロ、地図を広げますよ。どの子に会いにいきましょうか？」'
      : '今日は何を食べるかな？　ミミが食べたことのあるごはんを、龍舎で差し入れできます。') +
    '</div>', null, go);
}

// =========================================================================
// 表示専用メタの土台：親密度・出会った竜・竜の表示用ラベル
// （着順/オッズ/配当には一切触れない。state.player.collection を流用）
// =========================================================================
function poroColEntry(id) {
  if (typeof ensureCollectionEntry === "function") return ensureCollectionEntry(id);
  // フォールバック（ensureCollectionEntry未定義時）
  state.player.collection = state.player.collection || {};
  if (!state.player.collection[id]) state.player.collection[id] = { dragonId: id, seen: true, records: {} };
  return state.player.collection[id];
}
function dragonAffection(id) { const e = poroColEntry(id); return e.affection || 0; }
function raiseAffection(id, amt, persist = true) {
  const e = poroColEntry(id);
  e.affection = Math.max(0, Math.min(100, (e.affection || 0) + amt));
  if (persist && typeof saveGame === "function") saveGame();
  return e.affection;
}
function dragonById(id) { return (typeof DRAGONS !== "undefined") ? DRAGONS.find(d => d.id === id) : null; }

// ── お世話ゲーム（龍舎）＝表示メタのデイリーループ ─────────────────────
// なでる=1日3回まで有効(+3)・ごはん=1日1回(+6/大好物+12)。絆(affection)はランク4段階で可視化し、
// 絆の順は竜舎の仲間と旧演出の並び。聖龍レースの八頭や着順には関わらない。
// 大好物＝竜ごとに決定的に1品（食べ歩きMEALSから）。当てると図鑑に記録＝52頭ぶんの発見パズル。
// コイン消費は食事と同じ表示メタ消費。レースの着順/オッズ/配当には一切非干渉。
function _stDay() { return Math.floor(Date.now() / 86400000); }
function stableCare(id) {
  const e = poroColEntry(id);
  if (!e.care || e.care.d !== _stDay()) e.care = { d: _stDay(), p: 0, f: false };
  return e.care;
}
const BOND_RANKS = [[90, "かぞく", "💞"], [60, "しんゆう", "💗"], [30, "なかよし", "💕"], [0, "かおみしり", "🤍"]];
function bondRank(af) { return BOND_RANKS.find(r => (af || 0) >= r[0]); }
// ★絆の段位章（2026-12-06・絵文字のハート→足跡の数で段位を見せる）。r＝bondRank の戻り。見た目だけ。
function bondBadgeHTML(r) {
  if (!r) return "";
  const lv = Math.max(1, BOND_RANKS.length - BOND_RANKS.indexOf(r));
  let paws = "";
  for (let i = 0; i < BOND_RANKS.length; i++) paws += `<i class="bond-paw${i < lv ? " on" : ""}">${(typeof gi === "function") ? gi("paw") : ""}</i>`;
  return `<span class="bond-badge lv${lv}"><span class="bond-paws">${paws}</span>${r[1]}</span>`;
}
try { if (typeof document !== "undefined") setTimeout(() => _poroIconCss(), 0); } catch (e) {}
function _poroIconCss() {
  if (typeof document === "undefined" || document.getElementById("gi-poro")) return;
  const st = document.createElement("style"); st.id = "gi-poro";
  st.textContent =
    ".bond-badge{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}" +
    ".bond-paws{display:inline-flex;gap:1px}.bond-paw{display:inline-flex;opacity:.28}.bond-paw.on{opacity:1;color:#f2b8d0}" +
    ".bond-paw .gi{width:.95em;height:.95em;vertical-align:0}" +
    ".bond-badge.lv4 .bond-paw.on{color:#ffd27a}" +
    ".stable-pet .gi,.dd-care .gi,.stable-scout-cta .gi,.stable-sec .gi,.stable-hero .gi,.dd-hint .gi,.dd-memo .gi,.dd-lore-t .gi,.dd-lore .gi,.dd-feed .gi,.dd-row .gi,.navpop-t .gi.dd-t{width:1.1em;height:1.1em;margin-right:4px;vertical-align:-.2em}" +
    ".stable-card-sub .gi{width:1em;height:1em;vertical-align:-.15em}" +
    ".stable-empty.st-empty-card{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:18px 14px;border-radius:14px;" +
      "border:1px dashed rgba(255,230,168,.35);background:radial-gradient(circle at 50% 0%,rgba(255,230,168,.10),transparent 70%)}" +
    ".st-empty-ic{display:flex;align-items:center;justify-content:center;width:52px;height:52px;border-radius:50%;color:#ffe6a8;" +
      "background:rgba(255,230,168,.10);box-shadow:inset 0 0 0 1.5px rgba(255,230,168,.35)}.st-empty-ic .gi{width:26px;height:26px}" +
    ".st-empty-t{font-weight:800;color:#f3ead6}.st-empty-s{font-size:12px;opacity:.8}" +
    ".mm-ic .gi{vertical-align:-.15em}";
  document.head.appendChild(st);
}
// 大好物：竜IDから決定的に1品（クイズ品を除いた実食メニューから）。データ追加でも既存竜の好物が
// なるべくズレないよう、ID文字列のハッシュで固定。
function dragonFavFood(d) {
  if (!d || typeof MEALS === "undefined") return null;
  const pool = MEALS.filter(m => !m.quiz);
  if (!pool.length) return null;
  let h = 0; const s = String(d.id);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}
// お世話中は目の前の子を隠さない。次の段位と、いま仲良くなった実感を同じ場所に。
function _bondRankUpToast(d,before,after,host){
  if(!host)return;
  const ra=bondRank(after);
  if(ra===bondRank(before))return;
  window.Sfx?.play("legendary");
  const next=BOND_RANKS[BOND_RANKS.indexOf(ra)-1];
  const badge=host.querySelector(".st-rank");
  if(badge){
    badge.innerHTML=bondBadgeHTML(ra);
    badge.classList.add("dd-new-bond");
  }
  const note=host.querySelector(".dd-react,.stable-poro-ev");
  if(note){
    const line=el("strong","dd-rank-gain");
    line.textContent="「"+ra[1]+"」になった！"+(next?"　あと"+(next[0]-after)+"で「"+next[1]+"」":"");
    note.prepend(line);
    if(note.classList.contains("dd-react"))note.closest(".infopop-body").scrollTop=0;
  }
}
function dragonPet(id){
  const care=stableCare(id),entry=poroColEntry(id),old=entry.affection,before=old||0;
  if(care.p>=3)return {full:true,before,after:before};
  care.p++;
  const after=raiseAffection(id,3,false);
  try{if(saveGame())return {after,before}}catch{}
  care.p--;
  if(old==null)delete entry.affection;else entry.affection=old;
  return {error:true,before,after:before};
}
function dragonPetVoice(d,result){
  if(result.error)return "保存できなかったので、もう一度なでてあげてください。";
  if(result.full)return d.id==="poro"?"ポロはもう満足そう。今日はたくさん甘えられた。":d.name+"は安心しきって、目を閉じている。";
  const day=stableCare(d.id).p;
  const lines={
    yomi:["鼻先をつん、と手のひらに押しあてた。","指を離したら、もう片方のほっぺも。","手の上で、すうっと寝息を立てている。"],
    fugaku:["腕いっぱいで、やっと前脚ひとつ。","なでやすいように、身体をかがめてくれた。","大きなひたいに、手が届いた！"],
    glaze:["手のひらがひんやり。","翼の下に、もう一人ぶんの日陰。","両耳も、そっと日陰に入れてくれた。"],
    raiou:["毛先が、ぱちっ。","指が触れる直前に、小さな稲妻。","今度は、くっついたまま離れない。"],
    goka:["手のひらのあとを、鼻先で追ってくる。","右、左。もうちょっと速くしてみよう。","あっ、先回りされた！"],
    souten:["くすぐったそうに、ひらり。","また指の届く高さに降りてきた。","すれ違いざま、ほっぺをすり寄せた。"],
    phenix:["手のひらに、じんわり温もりが移る。","なでたあとを追って、羽根の先が少し光る。","手を引いたあとも、しばらく、ぽかぽか。"]
  };
  const voice=d.id==="poro"?pickPoroPet(result.after):lines[d.id]?.[day-1]||d.name+"は気持ちよさそうに目を細めた。";
  return voice+(result.after>result.before?"　絆 ＋"+(result.after-result.before):"");
}
function touchDragon(head,pet){
  let stroke=null;
  head.classList.add("dd-pettable");
  head.draggable=false;
  head.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    stroke={id:e.pointerId,start:e.clientY,x:e.clientX,length:0};
    head.setPointerCapture(e.pointerId);
  };
  head.onpointermove=e=>{
    if(!stroke||stroke.id!==e.pointerId)return;
    if(Math.abs(e.clientY-stroke.start)>39){stroke=null;head.classList.remove("dd-soft");return}
    stroke.length+=Math.abs(e.clientX-stroke.x);stroke.x=e.clientX;
    if(stroke.length>12)head.classList.add("dd-soft");
  };
  head.onpointerup=e=>{
    const ok=stroke&&e.pointerId===stroke.id&&stroke.length>=26;
    stroke=null;head.classList.remove("dd-soft");
    if(ok&&pet.isConnected)pet.click();
  };
  head.onpointercancel=head.onlostpointercapture=()=>{stroke=null;head.classList.remove("dd-soft")};
}

const PORO_STYLE_LABEL = { escape: "逃げ", front: "先行", late: "差し", chase: "追込" };
function poroStyleLabel(d) { return (d && PORO_STYLE_LABEL[d.style]) || "オールラウンド"; }
// 得意距離/天候/気性/体調＝既存statから導出した“表示用”の見立て（レース計算には使わない）。
function poroDistLabel(d) { if (!d || !d.stats) return "—"; const s = d.stats; return s.stamina - s.speed >= 12 ? "長距離" : s.speed - s.stamina >= 12 ? "短距離" : "中距離"; }
function poroWeatherLabel(d) {
  const r = (d && d.courseReputation) || {};
  const arr = [["晴/火山", r.fire || 0], ["風", r.wind || 0], ["霧", r.fog || 0]];
  arr.sort((a, b) => b[1] - a[1]);
  return arr[0][1] >= 60 ? arr[0][0] : "オールラウンド";
}
function poroTemperLabel(d) {
  const n = (d && d.stats && d.stats.nerve) || 50;
  return n >= 78 ? "おだやか" : n >= 60 ? "すなお" : n >= 45 ? "きまぐれ" : "気難しい";
}
function poroMoodLabel(d) { const m = (d && d.visualMood) || 50; return m >= 70 ? "絶好調" : m >= 50 ? "ふつう" : "ねむそう"; }

// 出会った竜＝図鑑でseen、またはスカウト済(scouted)。ポロは常に先頭。
function poroMetDragonIds() {
  const col = (state.player && state.player.collection) || {};
  const ids = Object.keys(col).filter(id => col[id] && (col[id].seen || col[id].scouted));
  if (ids.indexOf("poro") < 0 && poroFound()) ids.unshift("poro");
  // ポロを先頭へ
  return ["poro"].concat(ids.filter(id => id !== "poro"));
}

// ポロの反応（仕様 §4.1 案内役・§6 注意：的中情報にはしない＝ランダムな気分）。
const PORO_REACTIONS = [
  "ポロが、その子の足元のにおいをふんふん嗅いでいる。",
  "ポロが、ちょっと隠れた。……人見知り、かな？",
  "ポロが、しっぽをふって近寄っていった。",
  "ポロが、きゅるると小さく鳴いた。",
  "ポロが、リボンを見せびらかすように胸を張った。",
  "ポロが、ふいに涙ぐんだ。……理由は、ポロにしか分からない。"
];
function poroReaction() { const a = PORO_REACTIONS; return a[Math.floor((dragonAffection("poro") + (state.player.completedRaces || 0)) % a.length)]; }

// =========================================================================
// 龍舎（仕様 §4.2）— 表示専用の管理拠点。ポロ常駐＋出会った竜の閲覧・親密度・お気に入り。
// =========================================================================
function renderStable() {
  if (!poroStableUnlocked()) {   // Ⓒ 無反応→🔒案内でフィードバック。
    if (typeof renderHome === "function") renderHome();
    if (typeof showInfoPopup === "function") showInfoPopup("龍舎（りゅうしゃ）",
      `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>まだ開いていません</b><small>レースを勝ち進み、相棒と出会うと、竜たちのお世話ができるようになります。</small></div></div>`);
    return;
  }
  state.ui.screen = "stable";
  _poroIconCss();
  const app = beginScreen();
  // 龍舎の絵（Codex納品 bg/stable.webp）をヘッダーバナーに。404なら静かに消える。
  const hero = el("div", "stable-hero");
  hero.innerHTML = `<img src="images/bg/stable.webp" alt="" decoding="async" onerror="this.closest('.stable-hero').remove()"><span>${gi("home")}龍舎</span>`;
  app.appendChild(hero);
  app.appendChild(el("div", "as-hint2", "なでて、ごはんをあげて、絆を深める。"));

  // ── ポロ常駐カード（マスコット＋親密度＋なでる[1日3回]＋小イベント） ──
  const af = dragonAffection("poro");
  const pr = bondRank(af);
  const care0 = stableCare("poro");
  const poroCard = el("div", "card stable-poro");
  poroCard.innerHTML =
    `<div class="stable-poro-fig">${poroStandeeHTML(96)}</div>` +
    `<div class="stable-poro-info">` +
      `<div class="stable-poro-nm"><span class="nw">泣き虫竜ポロ</span><span class="stable-tag">相棒</span><span class="st-rank">${bondBadgeHTML(pr)}</span></div>` +
      `<div class="stable-poro-sub">ムラサキマルチビ竜・幼体／気性：臆病でやさしい</div>` +
      `<div class="stable-aff"><span>絆</span><div class="stable-aff-bar"><i style="width:${af}%"></i></div><b>${af}</b></div>` +
      `<div class="stable-poro-ev" id="stable-poro-ev">${poroStableEvent()}</div>` +
    `</div>`;
  const pet = el("button", "stable-pet", gi("hand") + (care0.p < 3 ? `なでる（今日あと${3 - care0.p}回）` : "なでる"));
  pet.onclick = () => {
    const care = stableCare("poro");
    const d=dragonById("poro")||{id:"poro",name:"ポロ"};
    const result=dragonPet("poro"),v=result.after;
    if(!result.error)window.Sfx?.play("paho");
    poroCard.querySelector(".stable-aff-bar i").style.width = v + "%";
    poroCard.querySelector(".stable-aff b").textContent = v;
    pet.innerHTML = gi("hand") + (care.p < 3 ? "なでる（今日あと"+(3-care.p)+"回）" : "なでる");
    const ev = document.getElementById("stable-poro-ev");
    if(ev)ev.textContent=dragonPetVoice(d,result);
    _bondRankUpToast(d,result.before,result.after,poroCard);
  };
  touchDragon(poroCard.querySelector(".stable-poro-fig"),pet);
  const meal=el("button","stable-pet poro-meal",gi("meal")+(care0.f?" ポロの様子":" ポロにごはん"));
  meal.onclick=()=>showDragonDetail("poro",{picnic:!care0.f});
  poroCard.querySelector(".stable-poro-info").append(pet,meal);
  app.appendChild(poroCard);

  // ── スカウト／図鑑への導線（トップナビから龍舎に集約） ──
  const subnav = el("div", "stable-subnav");
  if (poroScoutUnlocked()) {
    const scoutRow = el("button", "stable-scout-cta", gi("search") + "竜スカウトへ行く");
    scoutRow.onclick = () => renderScout();
    subnav.appendChild(scoutRow);
  }
  if (typeof renderCollection === "function" && dexUnlocked()) {   // 図鑑は第4話マクラに会ってから
    const dexRow = el("button", "stable-scout-cta stable-dex-cta", gi("book") + "竜図鑑");
    dexRow.onclick = () => renderCollection();
    subnav.appendChild(dexRow);
  }
  app.appendChild(subnav);

  // ── 迎えた竜（スカウト済＝お世話できる）と、見かけた竜（図鑑のみ）を分けて表示 ──
  const met = poroMetDragonIds().filter(id => id !== "poro");
  const scoutedIds = met.filter(id => (poroColEntry(id) || {}).scouted);
  const seenIds = met.filter(id => !(poroColEntry(id) || {}).scouted);
  const mkCard = (id, canCare) => {
    const d = dragonById(id); if (!d) return null;
    const e = poroColEntry(id);
    const af2 = e.affection || 0;
    const r = bondRank(af2);
    const careToday = canCare ? stableCare(id) : null;
    const todo = canCare && (careToday.p < 3 || !careToday.f);
    const card = el("button", "stable-card" + (e.favorite ? " fav" : "") + (canCare ? "" : " ghostly"),
      // 竜の顔（スプライトから頭を切り出すアイコン）。関数が無い環境では色の点に戻す。
      `<span class="stable-card-top">${typeof dragonIcon === "function" ? dragonIcon(d) : `<span class="stable-card-dot" style="background:${d.color || "#caa24a"}"></span>`}` +
      `<span class="stable-card-nm">${d.name}${todo ? ' <i class="st-todo">●</i>' : ""}</span></span>` +
      (canCare
        ? `<span class="stable-card-sub">${bondBadgeHTML(r)}${e.favFound ? "・" + gi("meal") : ""}</span>`
        : `<span class="stable-card-sub">${poroStyleLabel(d)}・${poroTemperLabel(d)}</span>`) +
      `<span class="stable-card-aff"><i style="width:${af2}%"></i></span>`);
    card.onclick = () => showDragonDetail(id);
    return card;
  };
  app.appendChild(el("div", "stable-sec", `${gi("home")}迎えた竜（お世話できる）<span>${scoutedIds.length}</span>`));
  if (!scoutedIds.length) {
    // ★空の龍舎＝次にすべきことを1枚で（2026-12-06）。文言の意味は同じ。行き先のボタンは上の「竜スカウトへ行く」（重ねない）。
    const empty = el("div", "stable-empty st-empty-card",
      `<span class="st-empty-ic">${gi("paw")}</span><span class="st-empty-t">まだ龍舎に竜はいません。</span>` +
      `<span class="st-empty-s">竜スカウトで心を通わせると、ここに迎えられます。</span>`);
    app.appendChild(empty);
  } else {
    const grid = el("div", "stable-grid");
    scoutedIds.forEach(id => { const c = mkCard(id, true); if (c) grid.appendChild(c); });
    app.appendChild(grid);
  }
  if (seenIds.length) {
    app.appendChild(el("div", "stable-sec", `${gi("eye")}見かけた竜（図鑑のみ）<span>${seenIds.length}</span>`));
    app.appendChild(el("div", "as-hint2", "スカウトで迎えると、お世話ができる。"));
    const grid2 = el("div", "stable-grid");
    seenIds.forEach(id => { const c = mkCard(id, false); if (c) grid2.appendChild(c); });
    app.appendChild(grid2);
  }

  const actions = el("div", "actions");
  const back = el("button", null, "ホームへ戻る"); back.onclick = () => renderHome();
  actions.appendChild(back);
  app.appendChild(actions);
}

// ポロ立ち絵（webpがあれば画像、無ければ絵文字）。size=px。
function poroStandeeHTML(size) {
  return `<img class="poro-img" src="images/cast/stand/poro.webp?v=2" alt="ポロ" ` +
    `style="height:${size}px" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">` +
    `<span class="poro-emoji" style="display:none;font-size:${Math.round(size * 0.7)}px;color:#c9a8e8">${(typeof gi === "function") ? gi("paw") : ""}</span>`;
}
const PORO_STABLE_EVENTS = [
  "ポロが飼料箱に頭を突っ込んで、抜けなくなっている。",
  "ポロが入口で、ミミの帰りをじっと待っていたみたい。",
  "ポロが新入りの竜に、こわごわリボンを見せている。",
  "大きな竜のくしゃみに驚いて、ポロがぴょんと浮いた。",
  "ポロが果物の数を、こっそり誤魔化そうとしている。"
];
function poroStableEvent() { const a = PORO_STABLE_EVENTS; return a[Math.floor(((state.player.completedRaces || 0) + dragonAffection("poro")) % a.length)]; }
function pickPoroPet(v) {
  if (v >= 90) return "ポロが、ぐりぐり頭をすりつけてくる。だいすき、って顔。";
  if (v >= 50) return "ポロが、きゅるんと目を細めて甘えてきた。";
  return "ポロが、おそるおそる近づいて、ほっぺをくっつけた。";
}

// 個体詳細＝お世話ポップアップ（なでる/差し入れ/大好物あて・すべて表示メタ）。
// スカウト済み（＋ポロ）だけがお世話対象。未スカウトは閲覧のみ＋スカウトへの導線。
function showDragonDetail(id,options={}) {
  const d = dragonById(id); if (!d || typeof el !== "function") return;
  const e = poroColEntry(id);
  const canCare = id === "poro" || !!e.scouted;
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop infopop dragon-care");
  ov.appendChild(box);
  const close = () => {
    if(!ov.isConnected)return;
    ov.remove();
    if (state.ui && state.ui.screen === "stable" && typeof renderStable === "function") renderStable();
    options.onClose?.();
  };
  ov.onclick = (ev) => { if (ev.target === ov) close(); };
  const fav = dragonFavFood(d);
  const route = typeof ScoutTrail !== "undefined" && ScoutTrail.routes[id];
  const guide = route && canCare && typeof chapterRead === "function" && chapterRead("5");
  const picnic=start=>DragonPicnic.serve(box,d,{start,back:render,leave:go=>{
    ov.remove();
    if(options.afterScout)options.afterScout(go);
    else go();
  }});
  const render = (reaction) => {
    box.classList.remove("dd-serving");
    const af = e.affection || 0;
    const r = bondRank(af);
    const rec = e.records || {};
    const care = canCare ? stableCare(id) : null;
    box.innerHTML =
      `<div class="navpop-t">${d.name} <span class="st-rank">${bondBadgeHTML(r)}</span></div>` +
      `<div class="infopop-body">` +
        `<div class="dd-picture"><img alt="" src="images/dragons/${d.id}.png"><span>${d.portraitTone || ""}<small>${poroStyleLabel(d)}・${poroTemperLabel(d)}<br>体調　${poroMoodLabel(d)}</small></span></div>` +
        (guide ? `<div class="dd-guide">取材で一緒に　<b>${route[0]}</b><small>${route[1]}</small></div>` : "") +
        `<div class="dd-row"><span>絆</span><b>${af}</b><div class="stable-aff-bar dd-aff"><i style="width:${af}%"></i></div></div>` +
        `<div class="dd-row"><span>大好物</span><b>${e.favFound && fav ? `${_emo2gi(fav.icon, "meal")} ${fav.name}` : "？？？"}</b></div>` +
        (!canCare || e.favFound ? "" : `<div class="dd-hint">どんな匂いに振り向くかな？</div>`) +
        // 📓 交渉メモ（QUALITY_PASS P0-1）＝スカウトで効いた技のカテゴリ。次に会う時の攻略情報。
        ((function () {
          const memo = (typeof scoutMemoGet === "function") ? scoutMemoGet(id) : [];
          if (!memo.length) return "";
          const cc = (typeof SCOUT_CAT_COLOR !== "undefined") ? SCOUT_CAT_COLOR : {};
          return `<div class="dd-memo">${gi("notebook")}効いた技：` +
            memo.map(c => `<b style="color:${cc[c] || "#caa24a"}">${c}</b>`).join("・") + `</div>`;
        })()) +
        // 📜 伝承コレクション（スカウト体験で解禁した断章の永久保管棚）
        ((typeof dragonLoreTexts === "function" && dragonLoreTexts(id)) ? (function () {
          const L = dragonLoreTexts(id), lv = (typeof dragonLoreLv === "function") ? dragonLoreLv(id) : 0;
          return `<details class="dd-story"><summary class="dd-lore-t">${gi("scroll")}伝承を読む　<b>${lv}</b>/3</summary>` + L.map(function (t, i) {
            return (i < lv)
              ? `<div class="dd-lore"><b>${DRAGON_LORE_TITLES[i]}</b><p>${t}</p></div>`
              : `<div class="dd-lore locked"><b>${DRAGON_LORE_TITLES[i]}</b><p>${gi("lock")}${DRAGON_LORE_HINTS[i]}</p></div>`;
          }).join("") + "</details>";
        })() : "") +
        (rec.racesSeen ? `<div class="dd-rec">観戦${rec.racesSeen}・3着内${rec.top3Seen || 0}・あなたの的中${rec.playerHitCount || 0}</div>` : "") +
        (reaction ? `<div class="dd-react" role="status">${reaction}</div>` : "") +
      `</div>`;
    const btns = el("div", "navpop-btns dd-btns");
    if (canCare) {
      // 🫳 なでる（1日3回まで有効）
      const petB = el("button", "navpop-go dd-care", gi("hand") + (care.p < 3 ? `なでる あと${3 - care.p}` : "なでる"));
      petB.onclick = () => {
        const result=dragonPet(id);
        if(!result.error)window.Sfx?.play("paho");
        render(dragonPetVoice(d,result));
        _bondRankUpToast(d,result.before,result.after,box);
      };
      const head=box.querySelector(".dd-picture img");
      touchDragon(head,petB);
      head.alt=d.name+"を左右になでる";
      btns.appendChild(petB);
      // 🍽 ごはんをあげる（1日1回・覚えた食べ歩きメニューから・コイン消費＝表示メタ）
      const feedB = el("button", "navpop-go dd-care", gi("meal") + (care.f ? "食事済み" : "ごはんをあげる"));
      feedB.disabled=care.f;
      feedB.onclick = () => picnic();
      btns.appendChild(feedB);
    } else {
      const note = el("div", "dd-hint", gi("search") + "スカウトで心を通わせて迎えると、なでる・ごはんの差し入れができるようになります。");
      box.querySelector(".infopop-body").appendChild(note);
      if (typeof poroScoutUnlocked === "function" && poroScoutUnlocked() && typeof renderScout === "function") {
        const goScout = el("button", "navpop-go dd-care", gi("search") + "スカウトへ行く");
        goScout.onclick = () => { ov.remove(); renderScout(); };
        btns.appendChild(goScout);
      }
    }
    const ok = el("button", "navpop-go secondary", "とじる"); ok.onclick = close;
    btns.appendChild(ok);
    box.appendChild(btns);
    if(reaction){
      const portrait=box.querySelector(".dd-picture");
      portrait.after(box.querySelector(".dd-react"));
      box.querySelector(".infopop-body").scrollTop=0;
    }
  };
  render("");
  document.body.appendChild(ov);
  if(canCare&&(options.picnic||options.dish&&mealEaten(options.dish)))picnic(options.dish);
}

// =========================================================================
// 竜スカウトは「発見＆交渉」ゲームへ刷新（js/data_scout.js・scout_engine.js・ui_scout.js）。
// renderScout は ui_scout.js（poro.js の後に読み込み）で後勝ち上書き。旧・コイン即時抽選版
// （SCOUT_SPOTS / poroScoutCandidates / showScoutResult）はここから撤去した。
// 成立の払い出し（collection.scouted/seen＋raiseAffection＋epPush）は新UI側で同一。
// =========================================================================

// =========================================================================
// 開発用：図鑑を全開放して竜の絵を一覧する（?go=collection&dev=1 から呼ぶ）
// =========================================================================
// 竜のスプライトや識別色を見直すとき、実際に遊んで全種そろえるのは現実的でないため。
// ★触るのは図鑑の「見た」フラグだけ＝表示専用メタ。スカウト成立(scouted)・絆・
//   レースの着順/オッズ/配当には一切触れない（[[race-math-immutable]]）。
function devSeeAllDragons() {
  try {
    const p = state.player;
    if (typeof setStoryFlag === "function") setStoryFlag("everHit", true);   // 図鑑の解放条件
    p.flags = p.flags || {}; p.flags.everHit = true;
    p.collection = p.collection || {};
    (typeof DRAGONS !== "undefined" ? DRAGONS : []).forEach(d => {
      const e = p.collection[d.id] || {};
      e.seen = true;                                     // ★seen だけ。scouted は立てない
      e.records = e.records || { racesSeen: 0 };
      p.collection[d.id] = e;
    });
    if (typeof saveGame === "function") saveGame();
    return { seen: Object.keys(p.collection).length, total: (typeof DRAGONS !== "undefined" ? DRAGONS.length : 0) };
  } catch (e) { return { error: String(e) }; }
}
if (typeof window !== "undefined") window.devSeeAllDragons = devSeeAllDragons;
