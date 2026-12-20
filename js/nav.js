// =========================================================================
// nav.js — 画面レジストリ＋集中ナビ＋直接ジャンプ（開発・プレビュー高速化）。
// =========================================================================
// 目的：散らばっていた renderX() 呼び出しを“画面名→描画関数”の1枚マップに集約し、
//   ① goto(name)        … どの画面へも1関数でジャンプ（ナビ/再描画の単一経路）
//   ② rerenderCurrent() … 現在画面を再描画（main.js のローカル版を置換・全画面網羅）
//   ③ ?go=<screen>      … URLで任意画面へ直接起動（プレビュー検証が激速に。?debug=1も）
//   ④ SCREEN_INDEX      … 画面の一覧（番号つき）。設定デバッグの「画面ジャンプ」やコードマップの単一情報源。
// ★描画関数は呼び出し時(typeof guard)に解決＝読み込み順に依存しない。ロジックは一切変えない（routing集約のみ）。
// 関連：docs/CODEMAP.md（全体地図）。新画面を足したら SCREEN_INDEX に1行足すだけ。
// =========================================================================

// 画面の一覧（番号・名前・ラベル・分類）。★ここが画面の単一情報源。
var SCREEN_INDEX = [
  { no: 1,  id: "title",           label: "タイトル",          group: "起動" },
  { no: 2,  id: "home",            label: "ホーム(配信)",       group: "拠点" },
  { no: 3,  id: "race_select",     label: "レース選択",         group: "レース" },
  { no: 4,  id: "race_detail",     label: "レース詳細/賭け",     group: "レース" },
  { no: 5,  id: "race_run",        label: "レース実況",         group: "レース" },
  { no: 6,  id: "result",          label: "結果",              group: "レース" },
  { no: 7,  id: "analysis",        label: "分析",              group: "レース" },
  { no: 8,  id: "assets",          label: "暮らしと資産",       group: "暮らし" },
  { no: 9,  id: "life_tree",       label: "くらしツリー",       group: "暮らし" },
  { no: 10, id: "life_collection", label: "暮らしコレクション",  group: "暮らし" },
  { no: 11, id: "active_skills",   label: "習い事",            group: "暮らし" },
  { no: 12, id: "meals",           label: "食事(みみしんぼ)",    group: "暮らし" },
  { no: 13, id: "mall",            label: "モール(着替え)",      group: "モール" },
  { no: 14, id: "mall_rpg",        label: "お買い物ダンジョン",  group: "モール" },
  { no: 15, id: "village",         label: "村",               group: "拠点" },
  { no: 16, id: "collection",      label: "図鑑",              group: "竜" },
  { no: 17, id: "stable",          label: "龍舎",              group: "竜" },
  { no: 18, id: "scout",           label: "竜スカウト",         group: "竜" },
  { no: 19, id: "poro_gourmet",    label: "ポロのグルメレース",  group: "竜" },
  { no: 20, id: "story",           label: "物語(一覧)",         group: "物語" },
  { no: 21, id: "story_read",      label: "物語(各話)",         group: "物語" },
  { no: 22, id: "consult",         label: "相談(顧問)",         group: "物語" },
  { no: 23, id: "goals",           label: "目標(クエスト)",      group: "拠点" },
  { no: 24, id: "help",            label: "予想入門",          group: "情報" },
  { no: 25, id: "settings",        label: "設定",              group: "情報" },
  { no: 26, id: "sns",             label: "SNS(TL/手紙)",       group: "SNS" },
  { no: 27, id: "economy",         label: "島の経済",           group: "暮らし" },
  { no: 27.5, id: "island_build",  label: "島づくり",           group: "暮らし" },
  { no: 28, id: "collection_score", label: "コレクション(やり込み)", group: "暮らし" },
  { no: 29, id: "konron_map",      label: "おでかけ(島)",          group: "拠点" },
  { no: 29.5, id: "island_discovery", label: "島の探索手帖",        group: "拠点" },
  { no: 30, id: "konron_guide",    label: "紀行 #島さんぽ(旧ガイドブック)", group: "拠点" },
  { no: 31, id: "konron_gallery",  label: "フォトコレクション(図鑑)", group: "拠点" },
  { no: 32, id: "konron_walk",     label: "歩いてまわる",        group: "拠点" },
  { no: 33, id: "kiko",            label: "紀行ブログ",           group: "紀行" },
  { no: 33.5, id: "kiko_read",     label: "紀行・連載の1回",      group: "紀行" },
  { no: 34, id: "media",           label: "メディア(物語/SNS)",   group: "SNS" },
  { no: 35, id: "shingan",         label: "神眼レース(終章)",     group: "終章" }
];

// 画面名 → 描画を呼ぶ thunk。呼び出し時に解決（全描画関数が定義済みの状態で動く）。
// レース系は state.current が無い時はレース選択へフォールバック（直接ジャンプでも壊れない）。
function screenMap() {
  var hasRace = !!(typeof state !== "undefined" && state.current && state.current.race);
  // race_run/result/analysis は raceResult（賭け→走で確定）が無いと .entries 参照で落ちる。
  // 開発ジャンプ等の中途状態でも壊れないよう、結果が無ければレース選択へフォールバック。
  var hasResult = hasRace && !!state.current.raceResult;
  function opt(fn, fb) { return (typeof window[fn] === "function") ? window[fn] : (window[fb] || renderHome); }
  return {
    title:           function () { renderTitle(); },
    home:            function () { renderHome(); },
    race_select:     function () { renderRaceSelect(); },
    race_detail:     function () { hasRace ? renderRaceDetail(state.current.race) : renderRaceSelect(); },
    race_run:        function () { hasResult ? renderRaceRun() : renderRaceSelect(); },
    result:          function () { hasResult ? renderResult() : renderRaceSelect(); },
    race_talk:       function () { renderRaceTalk(); },
    analysis:        function () { hasResult ? renderAnalysis() : renderRaceSelect(); },
    assets:          function () { renderAssets(); },
    economy:         function () { (((typeof assetsConceptOpen !== "function") || assetsConceptOpen()) ? opt("renderEconomy", "renderAssets") : opt("renderAssets", "renderHome"))(); },   // ★資産の開示前は暮らしへ（ASSET_ONBOARDING §3）
    island_build:    function () { opt("renderIslandBuild", "renderEconomy")(); },
    collection_score: function () { opt("renderCollectionScore", "renderAssets")(); },
    konron_map:      function () { opt("renderKonronMap", "renderHome")(); },
    island_discovery: function () { opt("renderIslandDiscovery", "renderKonronMap")(); },
    konron_guide:    function () { opt("renderKonronGuide", "renderKonronMap")(); },
    konron_gallery:  function () { opt("renderKonronGallery", "renderKonronMap")(); },
    konron_walk:     function () { opt("renderKonronWalk", "renderKonronMap")(); },
    life_tree:       function () { opt("renderLifeTree", "renderAssets")(); },
    life_collection: function () { opt("renderLifeCollection", "renderAssets")(); },
    active_skills:   function () { opt("renderActiveSkills", "renderAssets")(); },
    meals:           function () { opt("renderMeals", "renderHome")(); },
    mall:            function () { renderMall(); },
    mall_rpg:        function () { opt("renderMallRpg", "renderMall")(); },
    village:         function () { renderVillage(); },
    collection:      function () { renderCollection(); },
    stable:          function () { opt("renderStable", "renderHome")(); },
    scout:           function () { opt("renderScout", "renderHome")(); },
    poro_gourmet:    function () { opt("renderPoroGourmet", "renderHome")(); },
    story:           function () { renderStory(); },
    story_read:      function () { renderStory(); },   // 各話は章指定が要る＝既定は物語一覧へ
    consult:         function () { renderConsult(); },
    goals:           function () { opt("renderGoals", "renderHome")(); },
    help:            function () { renderHelp(); },
    settings:        function () { renderSettings(); },
    sns:             function () { opt("renderSns", "renderHome")(); },
    timeline:        function () { opt("renderSns", "renderHome")("timeline"); },     // 後方互換（旧?go=）
    fanletters:      function () { opt("renderSns", "renderHome")("fanletters"); },
    kiko:            function () { opt("renderKiko", "renderHome")(); },              // 📖 紀行ブログ（2026-07-30）
    kiko_read:       function () {                                                    // 📄 連載「島ぐらし」の1回（回の指定が無ければ紀行へ）
      var id = (typeof state !== "undefined" && state.ui) ? state.ui._kikoEp : null;
      if (id && typeof window.renderKikoEpisode === "function") window.renderKikoEpisode(id, { keepScroll: true });
      else opt("renderKiko", "renderHome")();
    },
    media:           function () { opt("renderMediaHub", "renderHome")(); },          // 📱 メディアハブ（物語/SNS/手紙）
    shingan:         function () { opt("renderShinganRace", "renderHome")(); }        // ☄️ 神眼レース（終章M3）
  };
}

// どの画面へもジャンプ（単一経路）。成功で true。
function goto(name) {
  var m = screenMap();
  if (m[name]) { try { m[name](); return true; } catch (e) { try { console.warn("goto failed:", name, e); } catch (_) {} } }
  return false;
}
// 現在画面を再描画（イベント反映用。main.js のローカル版を置換）。
function rerenderCurrent() { return goto((typeof state !== "undefined" && state.ui && state.ui.screen) || "home"); }

// 開発者モード（隠し扉）＝ヘッダーの「デバッグ」と設定のデバッグ欄を出すかどうか。端末ごとに localStorage へ保存。
// 普段のプレイヤーには出さない（コイン付与などが触れてしまうため）。?debug=1 で開く／設定の見出しを7回タップで切替。
function devModeOn() { try { return localStorage.getItem("mimi_dev") === "1"; } catch (e) { return false; } }
function setDevMode(on) {
  try { if (on) localStorage.setItem("mimi_dev", "1"); else localStorage.removeItem("mimi_dev"); } catch (e) {}
  try { document.body.classList.toggle("dev-on", !!on); } catch (e) {}
}
// URLで起動時に直接ジャンプ：?go=<screen>（&debug=1 でデバッグON）。開発・プレビュー高速化用。
// 例: index.html?go=meals / ?go=settings&debug=1
function applyStartupRoute() {
  try {
    var p = new URLSearchParams(location.search);
    if (p.get("debug") === "1" && state.ui) { state.ui.debug = true; setDevMode(true); }
    try { document.body.classList.toggle("dev-on", devModeOn()); } catch (e) {}
    var go = window.chapter5Preview ? "chapter5" : p.get("go");
    // ★&dev=1 … その画面の解放条件を開発用に満たしてから飛ぶ。終章のように「実機で
    //   到達するのが現実的でない画面」を直接確認するため。触るのは解放メタのみ。
    //   例: ?go=shingan&dev=1（第5話既読＋到達資産10億＋8頭スカウトを付与）
    if (window.chapter5Preview || (go && p.get("dev") === "1" && devModeOn())) {   // 開発者モードの端末だけ（?debug=1 併用で開く）。本番セーブを書き換えるので一般には効かせない
      try {
        // 第5話を未読から試す。開発用でも出会いと終章開始は本編の処理に任せる。
        if (go === "chapter5" && typeof chapterApply === "function") {
          // 試遊中は見出しとデバッグ欄が重ならないようにする。
          document.body.classList.remove("dev-on");
          if (chapterRead("5")) {
            if (getStoryFlag("gameCleared")) {
              // 試遊の再読込で、見終えた第五話の本文をもう一度開かない。
              if (window.chapter5Preview) renderHome();
              else renderStoryChapter("5");
            } else renderHome({ finaleResume: true });
            return true;
          }
          const prep = chapterApply("5", {read:false});
          if (prep.applied.includes("makuraPost")) {
            const previewPlayer = state.player;
            if (!previewPlayer.outfit || previewPlayer.outfit === DEFAULT_OUTFIT) {
              const outfit = fifthStoryOutfit(previewPlayer);
              if (!outfitOwned(outfitById(outfit))) CH_REQ.outfit(outfit).fix(state);
              previewPlayer.outfit = outfit;
            }
            previewPlayer.makuraPostMemory.img = "images/dragons/fugaku.png";
            previewPlayer.makuraPostMemory.text = "今度は、坂の上からフガクを撮りたい。";
          }
          CH_REQ.poroFound().fix(state);
          if (window.chapter5Preview) {
            // 本編の序盤ですでに見たはずの初回案内。通常の既読には触れない。
            setStoryFlag('_livingCelebratedLv',1);
            setStoryFlag('_anaTutorSeen',true);
            for (const id of ['first_race_intro_mizu','first_visit_grand_clock','poro_first_sight',
              'milestone_spot_first','milestone_10k','assets_intro_sumika','sake_repay','g5_mid_5m','g5_admin_audit']) {
              setStoryFlag('_event_fired_'+id,true);
            }
            for (const id of ['assetsIntroSeen','assetsRevealed','sakeDebtSettled']) setStoryFlag(id,true);
          }
          // 試遊開始地点までに獲得済みの生活演出だけを既読にする。
          // 地図からなら５話到達も過去。本編冒頭からなら５話到達の分は普通に受け取る。
          const settlePreviewLife = () => {
            if (!window.chapter5Preview || typeof lifeGrantScan !== "function") return;
            lifeGrantScan();
            state.player.lifeGrantUnseen = [];
          };
          // 既読の試遊者向け。通常のセーブと分離された試遊タブの初回だけ地図から開く。
          if (window.chapter5Preview && p.get("island") === "1") {
            setStoryFlag("_chapter_intro_5", true);
            setStoryFlag("_chapter_read_race_5", state.player.completedRaces || 0);
            epilogueStart();
            // ローカル試遊の初回のみ。三工区は白紙、仲間との取材を終えた地点から。
            if(p.get("works")==="1"){
              for(const d of SHINGAN_ROSTER)if(d.id!=="poro")poroColEntry(d.id).scouted=true;
              const festival=ShinganFestival.restore(state.player);
              (state.player.shingan||={}).festival=festival;
              festival.story={step:"island",island:1,atlas:1,report:1,journal:1,reportStep:"works",welcome:true,star:"poro",pin:"arena"};
              // 試走チェック用。通常進行では下見を終えた図面だけを使う。
              if(p.get("street")==="1")festival.story.works={built:[
                {pins:[8,8,14,12,14],brace:0},{pins:[12,18,10,-6,-14],brace:4},{pins:[-11,-19,-2,17,10],brace:0}
              ],selected:2};
            }
            settlePreviewLife();
            saveGame();
            renderShinganRace();
            if(p.get("street")==="1"&&p.get("works")==="1"&&p.get("ride")==="1"){
              requestAnimationFrame(()=>document.querySelector(".kw-complete .kw-flight")?.click());
            }else if(["1","flight","ruins"].includes(p.get("rondo"))){
              requestAnimationFrame(()=>window.RondoUI?.open(p.get("rondo")==="ruins"?"ruins":p.get("rondo")==="flight"));
            }
            return true;
          }
          // 第四話までの相棒だけを連れて出発する。七頭は取材の旅で出会う。
          settlePreviewLife();
          saveGame();
          renderStoryChapter("5");
          return true;
        }
        if (go === "shingan" && typeof shinganDevUnlock === "function") {
          shinganDevUnlock({ replay: p.get("replay") !== "0" });
          if (p.get("preset") && typeof shinganDevPreset === "function") shinganDevPreset(p.get("preset"));
        }
        // 図鑑＝全竜を「見た」状態にして絵を一覧できるようにする（竜の絵の見直し用）。
        if (go === "collection" && typeof devSeeAllDragons === "function") devSeeAllDragons();
      } catch (e) { try { console.warn("dev prep failed:", go, e); } catch (_) {} }
    }
    if (go && screenMap()[go]) return goto(go);
  } catch (e) {}
  return false;
}

if (typeof window !== "undefined") {
  window.goto = goto; window.rerenderCurrent = rerenderCurrent;
  window.screenMap = screenMap; window.SCREEN_INDEX = SCREEN_INDEX; window.applyStartupRoute = applyStartupRoute;
}
