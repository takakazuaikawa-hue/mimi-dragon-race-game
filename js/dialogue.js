/**
 * dialogue.js — データ駆動の「立ち絵つきセリフ」システム（ビジュアルノベル風）
 * =========================================================================
 * 目的：ミミや顧問たちが各場面で“立ち絵つきで”しゃべる演出を、台本（データ）の
 * 追加・削除だけで網羅的に実装できるようにする。表示専用 —— 着順・オッズ・配当
 * には一切干渉しない（演出のみ）。他プロジェクトへも丸ごと持ち出せる独立モジュール。
 *
 * ┌─ 使い方（最小） ──────────────────────────────────────────────┐
 * │ Dialogue.play([                                                  │
 * │   { s:'sake', e:'default', t:'まず食え、泣くな。' },             │
 * │   { s:'mimi', e:'happy',   t:'……はいっ！' }                     │
 * │ ]);                                                              │
 * │ // → Promise を返す（再生完了/スキップで解決）。await 可。       │
 * └─────────────────────────────────────────────────────────────────┘
 *
 * 台本の1行（line）の形：
 *   { s:話者ID, t:'セリフ', e:表情, side:'left'|'right'（任意・立ち絵の左右上書き） }
 *   省略形タプルも可： ['mimi','セリフ','happy'] / ['mimi','セリフ']
 *   t が空/未定義の行は自動的に無視。
 *
 * ── 話者ID（s）について ───────────────────────────────────────────
 *   ・'mimi'                … 現在の衣装の立ち絵を自動使用（表情=e）
 *   ・STORY_CAST のキー      … sake / mizu / sumika / makura / celestia（自動取込）
 *   ・追加キャラ             … 下の EXTRA_CAST（実況/村人/ナレーション等）
 *   ・別名                   … sake_udada→sake などは ALIAS で吸収
 *   未知IDでも落ちない（名前=ID、絵は絵文字💬にフォールバック）。
 *
 * ── 立ち絵の画像解決 ──────────────────────────────────────────────
 *   ・ミミ      : outfitImg(現在の衣装, 表情)。透過 _cut を優先し、無ければ
 *                 smile→default→絵文字へ自動フォールバック。
 *   ・他キャラ  : 既定で images/cast/<id>.png（顔アイコン）。表情差分を後で
 *                 足すなら、登録時に img:{default:'...',happy:'...'} を渡すだけ。
 *   ・全て 404 なら絵文字シンボルに自動フォールバック（壊れない）。
 *
 * ┌─ 追加・削除（網羅的に） ──────────────────────────────────────┐
 * │ ① キャラを足す/差し替える：                                      │
 * │    Dialogue.registerCast('rival', {                             │
 * │      name:'ライバル', color:'#c060a0', symbol:'😼',             │
 * │      side:'left', img:'images/cast/rival.png' });               │
 * │ ② 名前つき台本を登録（あちこちから呼べる）：                     │
 * │    Dialogue.register('opening', [ ...lines ]);                  │
 * │    Dialogue.play('opening');                                    │
 * │ ③ その場で配列を渡してもよい（登録不要）：Dialogue.play([...]) │
 * │ 削除はオブジェクトから消すだけ（delete Dialogue.scripts.x 等）。 │
 * └─────────────────────────────────────────────────────────────────┘
 *
 * 依存：utils.js(el,$)・data_assets.js(STORY_CAST,outfitImg,currentOutfitId)。
 * これらが未定義でも play 時に安全側へフォールバックする。
 */
(function (global) {
  "use strict";

  /* =====================================================================
     1) キャラ登録レジストリ（データ駆動）
     STORY_CAST（顧問5人）は自動で取り込む。ここはミミ＋“顧問以外”の話者。
     EXTENSION POINT: 新キャラはここに足すか、実行時 Dialogue.registerCast()。
     ===================================================================== */
  var EXTRA_CAST = {
    mimi:      { name: "ミミ",        color: "#e6b24a", symbol: "🐰", side: "right", mimi: true },
    // ★立ち絵は納品済み（images/cast/stand/）なのに指定が無く、存在しない既定パスを読んで絵文字が出ていた（2026-09-24）
    announcer: { name: "実況",        color: "#57b1dd", symbol: "📣", side: "left", img: "images/cast/stand/announcer.webp" },
    villager:  { name: "村の竜使い",  color: "#6ac06a", symbol: "🧑‍🌾", side: "left", img: "images/cast/stand/villager.webp" },
    system:    { name: "システム",    color: "#a9a394", symbol: "⚙️", side: "left" },
    narrator:  { name: "",            color: "#a9a394", symbol: "📖", side: "left", narrator: true }
  };

  // 別名 → 正規ID（既存データ表記ゆれの吸収）。
  var ALIAS = {
    sake_udada: "sake",
    dragon_villager: "villager",
    "": "narrator", null: "narrator", undefined: "narrator"
  };

  // 実行時に追加されたキャラ（registerCast）。
  var RUNTIME_CAST = {};

  function resolveId(id) {
    if (id == null) return "narrator";
    id = String(id);
    return ALIAS[id] || id;
  }

  // STORY_CAST + EXTRA_CAST + RUNTIME を毎回マージ（数件なので軽い／常に最新）。
  function buildCast() {
    var c = {};
    try {
      if (typeof STORY_CAST === "object" && STORY_CAST) {
        for (var k in STORY_CAST) {
          var s = STORY_CAST[k];
          c[k] = { name: s.name, color: s.color, symbol: s.symbol, tag: s.tag, side: "left" };
        }
      }
    } catch (e) {}
    for (var e1 in EXTRA_CAST) c[e1] = assign(assign({}, c[e1]), EXTRA_CAST[e1]);
    for (var e2 in RUNTIME_CAST) c[e2] = assign(assign({}, c[e2]), RUNTIME_CAST[e2]);
    return c;
  }

  function castOf(id) {
    id = resolveId(id);
    var c = buildCast()[id];
    return c || { name: id, color: "#caa24a", symbol: "💬", side: "left" };
  }

  // 立ち絵候補（先頭から順に試し、全滅で絵文字）。
  function imgChain(id, expr) {
    id = resolveId(id);
    var c = castOf(id);
    if (c.mimi) {
      var oid = (typeof currentOutfitId === "function") ? currentOutfitId() : "buniqro";
      // イベント台帳の surprised に対応する衣装差分は panic。存在しない画像を経由しない。
      var ex = expr === "surprised" ? "panic" : (expr || "smile");
      if (ex === "listening" || ex === "curious") ex = "default";
      var oi = (typeof outfitImg === "function") ? outfitImg : function (o, x) { return "images/cast/mimi/mimi_" + o + "_" + x + ".webp"; };
      // ★切り抜き（_cut）の絵は、下の衣装の smile にしか無い（images/cast/mimi/）。以前は全衣装・全表情で毎回
      //   先に _cut を読みにいき、無い組で 404 を出してから落ちていた（Codex 3回め：14種類・55件）。在る組だけ試す。
      //   切り抜きを足したら、ここに1つ足す。
      var CUT = { dragonrobe: { smile: 1 }, jungle: { smile: 1 }, newspaper: { smile: 1 }, tarzan: { smile: 1 } };
      var hasCut = function (o, x) { return !!(CUT[o] && CUT[o][x]); };
      var list = [];
      if (hasCut(oid, ex)) list.push(oi(oid, ex + "_cut"));
      list.push(oi(oid, ex));
      if (hasCut(oid, "smile")) list.push(oi(oid, "smile_cut"));
      list.push(oi(oid, "smile"), oi(oid, "default"));
      return uniq(list);
    }
    if (c.img) {
      if (typeof c.img === "function") { var r = c.img(expr); return r ? [r] : []; }
      if (Array.isArray(c.img)) return c.img.slice();   // ★多段フォールバック（各要素は文字列 or {src,sil}）
      if (typeof c.img === "object") {
        // ★表情差分＋defaultフォールバック（欠損表情は404チェーンでdefaultへ落ちる）
        var p = [];
        if (expr && c.img[expr]) p.push(c.img[expr]);
        if (c.img.default) p.push(c.img.default);
        return p;
      }
      return [c.img];
    }
    if (id === "system") return []; // 通知の話者には立ち絵がなく、既存の紋を使う。
    return ["images/cast/" + id + ".png"];
  }

  /* ---- 表情の自動選択（②表情差分） ----------------------------------
     優先順位： 行の e（明示） > opts.mood（場面の気分） > 文面からの推定（ミミ） > 'smile'。
     文面推定は“気分で自動的に表情が変わる”ための簡易ヒューリスティック。
     誤爆時は行に e を明示する／play(台本,{auto:false}) で推定オフ。
     EXTENSION POINT: 表情を増やすなら EXPRS と inferExpr のルールを更新。 */
  var EXPRS = ["default", "smile", "happy", "panic"];
  function inferExpr(t) {
    if (!t) return "smile";
    // ★新4表情（Codex納品・CAST_ART_BRIEF §5）。panic/happyより先に判定＝専用の感情を優先。
    if (/悔し|むー|ぷんすか|ずるい|ひどい|もう[!！ー]|怒/.test(t)) return "angry";
    if (/ぐすっ|うぅ|泣け|なみだ|涙|えぐ|しくしく/.test(t)) return "cry";
    if (/えへへ|照れ|はずかし|恥ずかし|てへ|ぽっ/.test(t)) return "shy";
    if (/見てなさい|勝負|受けて立|いざ|覚悟|本気モード|決めて/.test(t)) return "kirin";
    if (/[!！][?？]|[?？][!！]|[?？]{2}|えっ|ええ[ぇっ]|うわ|ひ[っぃ]|やば|まずい|こわ|怖|ピンチ|どうしよ|だめ|ダメ|無理|きゃ/.test(t)) return "panic";
    if (/[!！]|やった|うれし|嬉し|わ[ーぁ]|よっし|最高|だいすき|大好き|ありがと|わくわく|たのし|楽し/.test(t)) return "happy";
    if (/……|‥|ごめん|すみません|ううん|そっか|なるほど|ふぅ|はぁ/.test(t)) return "default";
    return "smile";
  }
  function chooseExpr(line, c) {
    if (line.e) return line.e;                                   // ① 明示が最優先
    if (opts && opts.mood) return opts.mood;                     // ② 場面の気分（既定表情）
    if (c && c.mimi && !(opts && opts.auto === false)) return inferExpr(line.t); // ③ ミミは文面推定
    return undefined;                                            // ④ 他キャラ等は未指定（imgChainで'smile'扱い）
  }

  /* =====================================================================
     2) 台本レジストリ（名前つき台本）＋サンプル
     EXTENSION POINT: 各場面の台本をここに足す（または Dialogue.register）。
     ===================================================================== */
  var SCRIPTS = {
    // サンプル：左右の立ち絵・表情差し替え・ナレーションの実演。
    demo: [
      { s: "narrator", t: "――霧と火山の島。借金まみれのバニーが、ひとり倒れていた。" },
      { s: "sake",  e: "default", t: "うぐぐ……まず食え、泣くな。お前さんはまだ終わっとらん。" },
      { s: "mimi",  e: "panic",   t: "サ、サケさん……！ わたし、借金まみれのバニーガールですよ？" },
      { s: "mimi",  e: "happy",   t: "……でも。もう一度だけ、夢を見てもいいですか。" },
      { s: "mizu",  e: "default", t: "オッズは勝率ではないわ、あはん。人気と価値を、分けて見ることね。" },
      { s: "mimi",  e: "smile",   t: "はいっ！ ミミ、もう一度ここから走ります！" }
    ]
  };

  /* =====================================================================
     3) オーバーレイ（遅延生成・自己完結）
     ===================================================================== */
  var dom = null; // { overlay, stage, slots:{left,right}, name, text, next, skip }

  function mk(tag, cls, html) {
    if (typeof el === "function") return el(tag, cls, html);
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function ensureDom() {
    if (dom) return dom;
    var overlay = mk("div", "dlg-overlay hidden");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-live", "polite");

    var bg = mk("div", "dlg-bg");        // ★背景レイヤ（scrimの下・行の bg:"nightmarket" 等でクロスフェード）
    var scrim = mk("div", "dlg-scrim");
    var stage = mk("div", "dlg-stage");

    function slot(side) {
      var wrap = mk("div", "dlg-standee " + side);
      wrap.appendChild(mk("img", null));
      wrap.appendChild(mk("span", "dlg-standee-sym"));
      stage.appendChild(wrap);
      return { wrap: wrap, img: wrap.querySelector("img"), sym: wrap.querySelector(".dlg-standee-sym"), id: null, expr: null, has: false };
    }
    var slots = { left: slot("left"), right: slot("right") };

    var box = mk("div", "dlg-box");
    box.tabIndex = -1;
    var name = mk("span", "dlg-name");
    var text = mk("div", "dlg-text");
    var next = mk("button", "dlg-next", "▼");
    next.type = "button";
    box.appendChild(name);
    box.appendChild(text);
    box.appendChild(next);

    var skip = mk("button", "dlg-skip", "スキップ ✕");
    var encounter = mk("div", "dlg-encounter-head");
    var episode = mk("small", "dlg-encounter-episode");
    var place = mk("strong", "dlg-encounter-place");
    var progress = mk("span", "dlg-encounter-progress");
    encounter.appendChild(episode); encounter.appendChild(place); encounter.appendChild(progress);
    var logButton = mk("button", "dlg-log-button", "会話を振り返る");
    logButton.setAttribute("aria-expanded", "false");
    var log = mk("section", "dlg-log hidden");
    log.setAttribute("aria-label", "ここまでの会話");
    var logTitle = mk("h2", null, "ここまでの会話");
    var logBody = mk("div", "dlg-log-body");
    var logClose = mk("button", "dlg-log-close", "場面に戻る");
    log.appendChild(logTitle); log.appendChild(logBody); log.appendChild(logClose);

    overlay.appendChild(bg);
    overlay.appendChild(scrim);
    overlay.appendChild(stage);
    overlay.appendChild(box);
    overlay.appendChild(skip);
    overlay.appendChild(encounter); overlay.appendChild(logButton); overlay.appendChild(log);
    document.body.appendChild(overlay);

    // 操作：本文/立ち絵タップ＝送る。スキップ＝最後まで。
    function onTapAdvance(ev) { ev.preventDefault(); ev.stopPropagation(); advance(); }
    scrim.addEventListener("click", onTapAdvance);
    stage.addEventListener("click", onTapAdvance);
    box.addEventListener("click", onTapAdvance);
    skip.addEventListener("click", function (ev) { ev.stopPropagation(); skipAll(); });
    logButton.addEventListener("click", function (ev) { ev.stopPropagation(); openLog(); });
    logClose.addEventListener("click", function (ev) { ev.stopPropagation(); closeLog(); });

    dom = { overlay: overlay, bg: bg, stage: stage, slots: slots, box: box, name: name, text: text, next: next, skip: skip,
      encounter: encounter, episode: episode, place: place, progress: progress,
      logButton: logButton, log: log, logBody: logBody, logClose: logClose };
    return dom;
  }

  // ★背景のクロスフェード（bg:"stable" → images/bg/stable.webp。パス指定もそのまま通す）。404は静かに無視。
  var stopBackgroundVideo = null;

  function stopBgVideo() {
    if (stopBackgroundVideo) stopBackgroundVideo();
    stopBackgroundVideo = null;
    dom.overlay.classList.remove("dlg-film-shot");
    dom.bg.style.removeProperty("--dlg-shot-still");
  }

  function backgroundUrl(id) {
    return /[/.]/.test(id) ? id : "images/bg/" + id + ".webp";
  }

  function setBg(id, shot) {
    if (!dom) return;
    var fallback = id && backgroundUrl(id);
    var url = shot ? "images/story/video/" + shot + ".webp" : fallback;
    if (dom.bg.dataset.cur === url) return;
    stopBgVideo();
    dom.bg.dataset.cur = url;
    var im = new Image();
    im.alt = "";
    im.onload = function () {
      if (dom.bg.dataset.cur !== url) return; // 閉じた場面や次の場面へ遅れて届いた画像を載せない。
      dom.bg.appendChild(im);
      // rAFは非アクティブタブで凍結する＝classが付かず透明のままになるため、強制リフローで即時に確実に発火。
      void im.offsetWidth;
      im.classList.add("on");
      var stills = dom.bg.querySelectorAll("img");
      if (stills.length > 2) stills[0].remove();
    };
    if (shot) {
      dom.bg.replaceChildren();
      dom.overlay.classList.add("dlg-film-shot");
      dom.bg.style.setProperty("--dlg-shot-still", 'url("' + url + '")');
      if (fallback) im.onerror = function () { im.onerror = null; im.src = fallback; };
      if (global.MiniClip) stopBackgroundVideo = MiniClip.playScene(dom.bg, "images/story/video/" + shot + ".mp4");
    }
    im.src = url;
  }
  // 独立した一枚絵。表情・衣装の更新は裏で続け、背景が切り替わるまで保持する。
  function tableauUrl(key) {
    // 窓口での挑戦は会話の立ち絵と同じ衣装を参照。所持状態には触れない。
    var id = key === "challenge" ? "challenge_" + fifthStoryOutfit() : key;
    return "images/story/late/" + id + ".webp";
  }

  function setTableau(key) {
    var old = dom.overlay.querySelector(".dlg-plate");
    if (old) old.remove();
    dom.overlay.classList.remove("dlg-has-art");
    if (!key) return;
    var frame = document.createElement("div");
    frame.className = "dlg-plate";
    frame.dataset.scene = key;
    var canvas = document.createElement("div");
    var still = new Image();
    still.alt = key === "challenge" ? "払戻窓口で町と竜を描いた手帖を開き、セレスティアの目を見てかすかに笑うミミ" :
      key === "book" ? "開いた手帳。左に小さな屋台、右に子どもたちの頭上を飛ぶロッソ" :
      key === "dusk_hill" ? "雷をまとって先行するライオウ。フガクとソウテンが最後の坂を追い上げる" :
      key === "sixth_race" ? "中継席で立ち上がり、大逆転を叫ぶマクラ" :
      key === "busy_night" ? "店も通りも満員の夜市。ひとつの椅子に座った赤い帽子の子とおばあさんが、両手を翼のように広げて笑う" :
      key === "queue_flag" ? "祠の石段に並ぶ客。赤い旗をたたんで列に加わった常連客の背後に、空いた観客席が見える" :
      key === "celestia_seat" ? "拍手を止めて、ミミが握りしめたあんパンに気づき、笑うセレスティア" :
      key === "rosso_lap" ? "ロッソが手すりのすぐそばを飛び、赤い帽子の子と目が合う" :
      key === "robe_at_stable" ? "夜の竜舎で、赤い旗の青年とおばあさんがミミに戴冠衣を差し出す" :
      key === "last_stitch" ? "赤い糸を通した針で、戴冠衣に最後の一針を縫う手" :
      key === "empty" ? "無人の観客席。手すりに赤い旗だけが残っている" : "旗を振る観客で埋まった競技場";
    still.onload = function () {
      if (frame.isConnected) { frame.classList.add("loaded"); dom.overlay.classList.add("dlg-has-art"); }
    };
    canvas.appendChild(still);
    if (key === "celestia_seat" && !REDUCE) {
      var blink = new Image();
      blink.alt = ""; blink.className = "dlg-seat-closed";
      blink.src = "images/story/late/celestia_seat_closed.webp";
      blink.onerror = function () { blink.remove(); };
      canvas.appendChild(blink);
    }
    if (key === "challenge" && !REDUCE) {
      // 同じ閉眼原画から目元だけを重ね、二人の瞬きのタイミングを分ける。
      ["celestia", "mimi"].forEach(function (actor) {
        var lids = new Image();
        lids.alt = ""; lids.className = "dlg-challenge-" + actor;
        lids.src = tableauUrl("challenge_closed");
        lids.onerror = function () { lids.remove(); };
        canvas.appendChild(lids);
      });
    }
    if (key === "robe_at_stable" && !REDUCE) {
      var eyes = new Image();
      eyes.alt = ""; eyes.className = "dlg-flag-closed";
      eyes.src = tableauUrl("robe_at_stable_closed");
      eyes.onerror = function () { eyes.remove(); };
      canvas.appendChild(eyes);
    }
    if (key === "empty" && !REDUCE) {
      var memory = new Image();
      memory.alt = ""; memory.className = "sj-gone";
      memory.src = "images/story/late/crowd.webp";
      memory.onerror = function () { memory.remove(); };
      canvas.appendChild(memory);
    }
    frame.appendChild(canvas);
    dom.overlay.insertBefore(frame, dom.stage);
    still.src = tableauUrl(key);
  }
  function clearBg() {
    if (!dom) return;
    stopBgVideo();
    dom.bg.replaceChildren();
    delete dom.bg.dataset.cur;
  }

  // ★感情アニメ→効果音の自動対応（fx1語で音まで付く）。行の se: 明示が最優先。
  var FX_SE = { shake: "miss", hop: "paho", nod: "tick", flash: "alert" };

  /* =====================================================================
     4) 再生エンジン（直列化・タイプライタ・送り/スキップ）
     ===================================================================== */
  var queue = null, idx = 0, resolveFn = null, opts = {};
  var typing = false, typeTimer = 0, full = "", shown = 0;
  var typeCells = [];            // ★C案：いま打っている行の1文字ぶんの span たち
  var lastSpeakerName = null;    // ★話者が替わったときだけ名前プレートを入れ直す（毎行だと騒がしい）
  // 句読点の息継ぎ（読む速さは変えず、リズムだけ台詞に寄せる）。既存の {w:ms} 指定とは加算。
  var DLG_PAUSE = { "、": 90, "，": 90, "。": 190, "！": 190, "？": 190, "…": 70, "—": 70 };
  var chain = Promise.resolve(); // 多重 play() を直列化
  var holdUntil = 0;             // Dialogue.hold() で挟んだ「間」が明ける時刻（ms）

  var REDUCE = false;
  try { REDUCE = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  function normalize(script) {
    if (typeof script === "string") script = SCRIPTS[script];
    if (!Array.isArray(script)) return [];
    var out = [];
    for (var i = 0; i < script.length; i++) {
      var l = script[i];
      if (l == null) continue;
      if (Array.isArray(l)) l = { s: l[0], t: l[1], e: l[2], folio:l[3]?.folio };
      var t = (l.t != null) ? l.t : l.text;
      if (t == null || t === "") continue;
      // ★演出フィールドは任意（fx=感情アニメ/se=効果音/bg=背景/w=行末の間ms）。既存台本は無指定＝従来どおり。
      // ★img＝その行だけ立ち絵を差し替える（場面限定の衣装。例：温泉回の湯上がり姿）。
      //   通常の解決チェーンの先頭に挿すだけなので、404なら従来の絵へ自動で落ちる。
      out.push({ s: (l.s != null ? l.s : l.speaker), t: String(t), e: (l.e || l.expr), side: l.side,
        fx: l.fx, se: l.se, bg: l.bg, tableau: l.tableau, shot: l.shot, w: l.w, img: l.img, lens:l.lens,
        name: l.name, place: l.place, folio:l.folio, action: l.action, voiceOnly:l.voiceOnly === true, interlude: l.interlude, exit: Array.isArray(l.exit) ? l.exit.slice() : [],
        react: Array.isArray(l.react) ? l.react.map(function (r) { return { s: r.s, e: r.e }; }) : [] });
    }
    return out;
  }

  // ★検証用の「早送り」スイッチ。
  //   ONの間もセリフは通常どおり描画する。変わるのは、クリックを待たずに
  //   自分で次へ進むことだけ。
  //   ★消してしまう作りにはしない：それだとVN自体の検証ができなくなる。
  //     （一度その実装をして、VNの中身を確認する手段を失った）
  //   ?vnfast=1 でも有効。倍率で速さを変えられる（既定=1行あたり0.25秒）。
  var fastMs = 0;
  try {
    var m = location.search.match(/vnfast=(\d*)/);
    if (m) fastMs = m[1] ? parseInt(m[1], 10) : 250;
  } catch (e) {}

  // ★スキップ＝「いま出ている会話」だけでなく、押した時点で順番待ちしていた会話もまとめて飛ばす。
  //   （以前は1本ずつしか閉じず、初回チュートリアルなどで押しても次の会話が即始まり「スキップが効かない」に見えた）
  //   飛ばした会話も Promise は解決する＝呼び出し側の後処理（フラグ付け等）は通常どおり走る。表示だけ出さない。
  var ticketSeq = 0, skipUpTo = 0, skipGraceUntil = 0;
  var collectingRaceTalk = null, raceTalk = [], raceTalkButton = null;
  // 第５話の専用立ち絵。表情名から未納品のパスを組み立てない。
  var fifthPoses = {
    listen: "images/cast/stand/celestia_listen.webp",
    coin: "images/cast/stand/celestia_coin.webp",
    empty: "images/cast/stand/celestia_empty.webp",
    memory: "images/cast/stand/celestia_memory.webp",
    share: "images/cast/stand/celestia_share.webp",
    whisper: "images/cast/stand/celestia_whisper.webp"
  };

  function play(script, options) {
    var lines = normalize(script);
    if (collectingRaceTalk && lines.length) {
      const pending = new Promise(function (resolve, reject) {
        collectingRaceTalk.push({
          key: options && options.raceTalkKey,
          topics: options?.topics || [],
          start: function () {
            play(lines, options).then(resolve, reject);
            return pending;
          },
          discard: resolve
        });
      });
      return pending;
    }
    if (fastMs > 0) options = assign(assign({}, options || {}), { instant: true, autoAdvance: true, autoMs: fastMs });
    var ticket = ++ticketSeq;
    chain = chain.then(function () {
      if (!lines.length) return Promise.resolve();
      if (ticket <= skipUpTo) return Promise.resolve();
      // スキップ直後（1.5秒以内）に始まる会話も飛ばす＝結果画面の「借金の話→衣装の贈り物」のように
      //   前の会話が閉じてから次が始まる連続場面で、何度も押させない（実機で確認）。
      if (Date.now() < skipGraceUntil && !options?.encounter) return Promise.resolve();
      return run(lines, options || {});
    });
    return chain;
  }

  // 結果を何戦か続けたときも、入口に出ていた話だけを開く。
  function nextRaceTalk(jobs) {
    return jobs.find(j => j.key === "poro:met") || jobs.find(j => j.key === "poro:appraisal") || jobs[0];
  }
  const raceTalkLabels = {
    debt_intro:"サケと村への借りの話", early_losing_care:"サケと次の買い方を考える",
    sake_repay:"サケに立て替えた分を返す", assets_intro_sumika:"スミカと帳簿を開く",
    assets_reveal_mizu:"ミズと資産の話", assets_reveal_sake:"サケと返した分を確かめる",
    impression_intro_makura:"マクラと投稿の反響を見る", poro_first_place:"ポロの走りをねぎらう",
    g5_losing_night:"ミズと負けた夜の話", g5_mid_5m:"島の稼ぎの話を聞く",
    g5_admin_audit:"行政窓口の知らせを読む", x_twist_longshot:"ミズと大穴を振り返る",
    x_twist_big_loss:"スミカと残金を確かめる"
  };
  function refreshRaceTalk() {
    if (typeof state === "undefined") return;
    raceTalk = raceTalk.filter(function (offer) {
      if (offer.player === state.player) return true;
      offer.jobs.forEach(function (job) { job.discard(); });
      return false;
    });
    const onResult = state.ui.screen === "result";
    const onHome = state.ui.screen === "home";
    const host = document.getElementById("race-talk-slot");
    const ready = raceTalk.some(function (offer) { return onHome || offer.at <= Date.now(); });
    if (!(onResult || onHome) || !host || !ready) {
      if (raceTalkButton) raceTalkButton.remove();
      return;
    }
    if (!raceTalkButton) {
      raceTalkButton = document.createElement("button");
      raceTalkButton.type = "button";
      raceTalkButton.className = "dlg-wait-pill";
      raceTalkButton.innerHTML = (typeof gi === "function" ? gi("comment") + " " : "") + "レース後の話を聞く ▸";
      raceTalkButton.onclick = function () {
        if (state.ui.screen !== "result" && state.ui.screen !== "home") return;
        const now = Date.now(), queued = [], owner = state.player;
        const ready = offer => offer.player === owner && (state.ui.screen === "home" || offer.at <= now);
        // The little dragon and the appraisal are promises on the button. Neither
        // should make the player sit through unrelated, previously offered scenes.
        const offered = raceTalk.filter(ready).flatMap(o => o.jobs);
        const selected = nextRaceTalk(offered);
        if (!selected) return;
        const together = selected.topics.includes("debt_intro") && offered.some(j => j.key === "firstGift");
        raceTalk = raceTalk.filter(function (offer) {
          if (!ready(offer)) return true;
          offer.jobs = offer.jobs.filter(job => {
            if (job !== selected && !(together && job.key === "firstGift")) return true;
            queued.push(job);
            return false;
          });
          return offer.jobs.length > 0;
        });
        refreshRaceTalk();
        const fromHome = queued.length && state.ui.screen === "home";
        if (fromHome) renderRaceTalk();
        const jobs = queued.map(job => job.start());
        if (fromHome) Promise.allSettled(jobs).then(() => {
          if (state.player === owner && state.ui.screen === "race_talk" && typeof renderHome === "function") renderHome();
        });
      };
    }
    const offered = raceTalk.filter(o => onHome || o.at <= Date.now()).flatMap(o => o.jobs);
    const which = nextRaceTalk(offered);
    const gift = which?.key === "firstGift" || (which?.topics.includes("debt_intro") && offered.some(j => j.key === "firstGift"));
    const label = which?.key === "poro:met" ? "裏手から、小さな羽音がする"
      : which?.key === "poro:appraisal" ? "仔竜の鑑定書を開く"
      : gift ? "サケに走りを話す・初陣祝い" : raceTalkLabels[which?.topics[0]] || "レース後の話を聞く";
    raceTalkButton.innerHTML = (typeof gi === "function" ? gi(gift ? "gift" : "comment") + " " : "") + label + " ▸";
    if (raceTalkButton.parentElement !== host) host.appendChild(raceTalkButton);
  }

  function startOfferedRaceTalk(key) {
    if (!key) return null;
    for (const offer of raceTalk) {
      if (offer.player !== state.player) continue;
      const index = offer.jobs.findIndex(job => job.key === key);
      if (index < 0) continue;
      const [job] = offer.jobs.splice(index, 1);
      raceTalk = raceTalk.filter(item => item.jobs.length);
      refreshRaceTalk();
      return job.start();
    }
    return null;
  }

  function run(lines, options) {
    return new Promise(function (resolve) {
      // レース放送中(race_run)はVNの立ち絵を被せない＝レースは画面内テロップで実況する。
      // 直前(出走時)に保留されたセリフがレース開始後に出てしまうのを防ぐ。{force:true}で例外可。
      if (typeof state !== "undefined" && state && state.ui && state.ui.screen === "race_run" && !(options && options.force)) { resolve(); return; }
      queue = lines; idx = 0; opts = options; resolveFn = resolve;
      if(opts.fifth)global.ShinganCinema?.prepareOpening?.();
      if (opts.preloadBackgrounds) {
        new Set(lines.filter(function (line) { return line.bg && !line.shot; }).map(function (line) { return line.bg; }))
          .forEach(function (id) { var image = new Image(); image.src = backgroundUrl(id); });
      }
      var d = ensureDom();
      d.overlay.classList.toggle("encounter-mode", !!opts.encounter);
      d.overlay.classList.toggle("dlg-fifth", !!opts.fifth);
      d.overlay.classList.toggle("dlg-island-pair", !!opts.islandPair);
      d.overlay.classList.toggle("dlg-finale", !!opts.finale);
      d.overlay.classList.toggle("dlg-robe", !!opts.robe);
      if (opts.fifth) {
        new Image().src = "images/story/late/iris04.webp";
        new Image().src = fifthPoses.listen;
      }
      d.log.classList.add("hidden"); d.logButton.setAttribute("aria-expanded", "false");
      d.logBody.textContent = "";
      d.episode.textContent = opts.encounter ? opts.encounter.episode || "出会いの場面" : "";
      // 立ち絵スロット初期化
      ["left", "right"].forEach(function (s) {
        var sl = d.slots[s]; sl.id = null; sl.expr = null; sl.imgOv = null; sl.has = false;
        sl.wrap.classList.remove("active", "dim", "has", "in");
      });
      d.overlay.classList.remove("hidden");
      // ★会話が開いている印（2026-11-12）。ホームでは背景の大きいミミを引っ込める合図に使う（style.css `body.home-mode.dlg-open`）＝会話用の立ち絵と二重にしない。
      try { document.body.classList.add("dlg-open"); } catch (e) {}
      document.addEventListener("keydown", onKey, true);
      step();
      d.box.focus({ preventScroll: true });
    });
  }

  function step() {
    var d = dom, line = queue[idx];
    if (!line) { finish(); return; }
    d.stage.querySelector(".sj-flipbook")?.remove();
    if(opts.finale && line.folio && !opts.folio)global.ShinganJournalUI?.flipbook(d.stage,line.folio);
    if(typeof opts.folio === "function")opts.folio(d.stage,line.folio,line,function () {
      // 紙や小道具を直接触ったとき。まだ出ていない文字は先に出す。
      if(!queue || queue[idx]!==line || !d.log.classList.contains("hidden"))return;
      if(typing)advance();
      if(queue && queue[idx]===line)advance();
    });
    var c = castOf(line.s);
    d.progress.textContent = String(idx + 1).padStart(2, "0") + " / " + queue.length;
    if (!opts.fifth || !idx || line.place) d.place.textContent = opts.encounter ? line.place || opts.encounter.place || "" : "";
    d.next.classList.toggle("is-action", !!line.action);
    d.next.textContent = line.action || "▼";
    d.next.setAttribute("aria-label", line.action || "会話を進める");
    d.next.tabIndex = line.action ? 0 : -1;
    if (document.activeElement === d.next) d.box.focus({ preventScroll: true });
    // 明示した人物だけ退場。三人目との会話で前の相手を残さない。
    line.exit.forEach(function (id) {
      ["left", "right"].forEach(function (side) {
        var sl = d.slots[side];
        if (sl.id !== resolveId(id)) return;
        sl.token = (sl.token || 0) + 1;
        sl.img.onload = sl.img.onerror = null;
        sl.img.removeAttribute("src"); sl.img.style.visibility = "hidden";
        sl.id = null; sl.expr = null; sl.has = false;
        sl.wrap.classList.remove("has", "in", "active", "dim", "sil", "dlg-half");
        delete sl.wrap.dataset.pose;
      });
    });

    if (line.bg || line.shot || line.tableau) {
      if (opts.fifth || opts.finale) setTableau(line.tableau);
      if (line.bg || line.shot) setBg(line.bg, line.shot);
    }
    if (opts.fifth && queue[idx+1]) {
      var next = queue[idx+1];
      if (next.tableau === "challenge") new Image().src = tableauUrl(next.tableau);
      if (next.s === "celestia" && Object.hasOwn(fifthPoses, next.e)) new Image().src = fifthPoses[next.e];
    }
    if(opts.fifth && line.interlude==="rosso"){
      new Image().src="images/story/late/celestia_seat.webp";
      if(!REDUCE)new Image().src="images/story/late/celestia_seat_closed.webp";
      new Image().src="images/story/late/rosso_lap.webp";
    }
    if(opts.fifth && line.interlude==="wager"){
      for (const id of ["sixth_race","busy_night","queue_flag","dusk_hill"]) new Image().src="images/story/late/"+id+".webp";
    }
    if(opts.fifth && line.interlude==="eye"){
      new Image().src="images/story/late/celestia_wager.webp";
      if(!REDUCE)new Image().src="images/story/late/celestia_wager_closed.webp";
    }
    if(opts.fifth && global.ShinganFinale?.lens) global.ShinganFinale.lens(d.overlay,line.lens,REDUCE,function(){
      if (queue && queue[idx] === line && d.log.classList.contains("hidden")) advance();
    });
    // 相手の言葉を受けた表情。衣装は現在の装いを使い、話者フォーカスは移さない。
    line.react.forEach(function (reaction) {
      if (resolveId(reaction.s) === resolveId(line.s)) return;
      var listener = castOf(reaction.s);
      if (listener.narrator) return;
      var listenerSide = listener.side === "right" ? "right" : "left";
      setSlot(listenerSide, reaction.s, reaction.e || "default", listener);
      dim(listenerSide);
    });

    // 立ち絵：話者の側に表示。ナレーションは両方暗転＋名前なし。
    var side = line.side || (c.side === "right" ? "right" : "left");
    if (c.narrator) {
      dim("left"); dim("right");
      d.name.style.display = "none";
      d.name.textContent = "";
    } else {
      if (line.voiceOnly) { dim("left"); dim("right"); }
      else { setSlot(side, line.s, chooseExpr(line, c), c, line.img); activate(side); }
      var displayName = line.name != null ? String(line.name) : c.name;
      d.name.style.display = displayName ? "" : "none";
      d.name.textContent = displayName || "";
      d.name.style.setProperty("--cg", c.color || "#caa24a");
      // ★C案：話者が替わったときだけプレートを入れ直す（毎行だと騒がしいので替わり目だけ）
      if (!REDUCE && displayName && displayName !== lastSpeakerName) {
        d.name.classList.remove("in"); void d.name.offsetWidth; d.name.classList.add("in");
      }
      lastSpeakerName = displayName || null;
      // ★感情アニメ（fx: shake/hop/nod/flash）＝話者の立ち絵imgに一発アニメ。reduced-motionでは無効。
      //   fx無指定の行でも前回のfxクラスを必ず除去（残留すると呼吸アニメが止まるため）。
      var fim = d.slots[side].img;
      fim.classList.remove("fx-shake", "fx-hop", "fx-nod", "fx-flash");
      if (line.fx && !REDUCE) { void fim.offsetWidth; fim.classList.add("fx-" + line.fx); }
    }
    d.box.style.setProperty("--cg", c.color || "#caa24a") ;

    // ★効果音：se: 明示 > fx の自動対応（FX_SE）。Sfx未ロードでも安全。
    var se = line.se || (line.fx && FX_SE[line.fx]);
    if (se && global.Sfx && Sfx.play) { try { Sfx.play(se); } catch (e) {} }
    // ★声（voice.js）：manifest にある「話者＋文」だけ鳴る。前の声はここで止まる。
    if (global.Voice) {
      if (opts.silent) Voice.stop();
      else { Voice.prepare(queue, idx); Voice.playLine(line); }
    }

    startType(line.t, line);
  }

  function setSlot(side, id, expr, c, imgOv) {
    var sl = dom.slots[side];
    id = resolveId(id);
    // ★imgOv も同一判定に含める（衣装だけ変わった行で絵が据え置かれないように）
    var sameOccupant = (sl.id === id && sl.expr === (expr || null) && sl.imgOv === (imgOv || null));
    sl.wrap.dataset.cast = id;
    sl.id = id; sl.expr = expr || null; sl.imgOv = imgOv || null; sl.has = true;
    sl.wrap.classList.add("has");
    sl.wrap.style.setProperty("--cg", c.color || "#caa24a");
    if (sameOccupant) return; // 同一話者連続なら絵を差し替えない（再フェード回避）
    var chain = imgChain(id, expr);
    // 第５話の観客席では会話用の寄り。全身で見せる島歩きと共用しない。
    if (opts.fifth && id === "celestia" && !imgOv && expr !== "sad" && expr !== "serious") {
      chain.unshift({ src: fifthPoses.listen, pose: "listen" });
      if (expr !== "listen" && Object.hasOwn(fifthPoses, expr)) chain.unshift({ src: fifthPoses[expr], pose: expr });
    }
    if ((opts.fifth || opts.finale) && c.mimi && typeof fifthStorySprite === "function") {
      var mood = expr === "surprised" ? "panic" : (expr || "default");
      if (mood === "default") mood = "listening";
      else if (mood === "curious") mood = "default";  // 差し出されたパンに気づく。手帖は出さない。
      chain = [fifthStorySprite(mood), fifthStorySprite("default")];
      // 近景を高密度の画面で拡大する時だけ、同じ構図の２倍原画を使う。
      if ((opts.fifth || opts.finale) && global.devicePixelRatio >= 1.5 &&
          /^images\/cast\/mimi\/mimi_(drajela|jungle|dragonrobe)_(smile|default|happy|panic)\.webp$/.test(chain[0])) {
        chain.unshift(chain[0].replace(/\.webp$/, ".png"));
      }
    }
    if (imgOv) chain = [imgOv].concat(chain);   // 先頭に挿す＝未納品なら従来の絵へ自動で落ちる
    loadInto(sl, chain, c.symbol);
    if (!REDUCE) { sl.wrap.classList.remove("in"); void sl.wrap.offsetWidth; sl.wrap.classList.add("in"); }
  }

  // ★立ち絵は <img> を使い回して src だけ差し替える作り。ブラウザは新しい絵を読み終える
  //   まで**前の絵を描き続ける**ので、そのあいだ前のキャラが残って見える
  //   （実機報告：温泉を見たあとモールへ移ると、しばらくミズの温泉すがたのままだった）。
  //   読み込み中は隠し、読めてから出す。前の絵を出しっぱなしにするより、一瞬なにも
  //   居ないほうが正しい（別人が喋っているように見えるのを防ぐ）。
  // 絵の無い話者の代わりの記号＝章印（線の図像の丸い印・ui_story.js の _emo2gi / .st-seal）。無ければ絵文字のまま。
  function paintSym(symEl, sym) {
    if (typeof _emo2gi === "function") symEl.innerHTML = '<span class="st-seal">' + _emo2gi(sym || "💬", "user") + '</span>';
    else symEl.textContent = sym || "💬";
  }
  function loadInto(sl, list, sym) {
    var i = 0, img = sl.img, symEl = sl.sym;
    var token = (sl.token = (sl.token || 0) + 1);   // 途中で次の差し替えが始まったら古い方は捨てる
    function tryNext() {
      if (token !== sl.token) return;
      if (i >= list.length) {
        img.style.display = "none"; img.style.visibility = ""; paintSym(symEl, sym); symEl.style.display = "";
        sl.wrap.classList.remove("sil", "dlg-half"); delete sl.wrap.dataset.pose;
        return;
      }
      // ★エントリは 文字列 or {src, sil:true}。sil＝シルエット表示（例: 伏線お姉さん＝celestia を暗く落として正体を隠す）
      var entry = list[i], src = (typeof entry === "object" && entry) ? entry.src : entry, sil = !!(entry && entry.sil);
      img.style.display = ""; symEl.style.display = "none";
      img.style.visibility = "hidden";              // ★ここで前の絵を消す（読めてから出す）
      img.onerror = function () { if (token !== sl.token) return; i++; tryNext(); };
      img.onload = function () {
        if (token !== sl.token) return;
        img.style.visibility = "";
        sl.wrap.classList.toggle("sil", sil);
        sl.wrap.classList.toggle("dlg-half", !!entry.pose);
        sl.wrap.dataset.pose = entry.pose || "";
      };
      img.src = src;
    }
    tryNext();
  }

  // ★会話を閉じるときに立ち絵を空にする。背景は clearBg で持ち越しを止めているのに
  //   立ち絵だけ後始末が無く、次の会話が開いた最初の一瞬に前のキャラが出ていた。
  function clearStandees() {
    if (!dom) return;
    ["left", "right"].forEach(function (side) {
      var sl = dom.slots[side];
      sl.token = (sl.token || 0) + 1;               // 読み込み中のものを無効化
      sl.img.onload = sl.img.onerror = null;
      sl.img.removeAttribute("src");
      sl.img.style.visibility = "hidden";
      sl.id = null; sl.expr = null; sl.imgOv = null; sl.has = false;
      sl.wrap.classList.remove("has", "in", "active", "dim", "sil", "dlg-half");
      delete sl.wrap.dataset.pose;
    });
  }

  function activate(side) {
    var other = side === "left" ? "right" : "left";
    var a = dom.slots[side], b = dom.slots[other];
    a.wrap.classList.add("active"); a.wrap.classList.remove("dim");
    if (b.has) { b.wrap.classList.add("dim"); b.wrap.classList.remove("active"); }
  }
  function dim(side) {
    var sl = dom.slots[side];
    if (sl.has) { sl.wrap.classList.add("dim"); sl.wrap.classList.remove("active"); }
  }

  // タイプライタ表示
  var autoTimer = 0;
  function startType(t, line) {
    var d = dom;
    // ★インラインの間：{w:600} をテキスト中に書くと、その位置で600msの溜め（表示テキストからは除去）。
    var waits = {}, buf = "", srcT = String(t), reW = /\{w:(\d+)\}/g, lastW = 0, mW;
    while ((mW = reW.exec(srcT))) {
      buf += srcT.slice(lastW, mW.index);
      waits[buf.length] = (waits[buf.length] || 0) + (parseInt(mW[1], 10) || 0);
      lastW = mW.index + mW[0].length;
    }
    buf += srcT.slice(lastW);
    full = buf; shown = 0; typing = true;
    clearTimeout(autoTimer);
    d.next.style.visibility = "hidden";
    var lineWait = (line && line.w) || 0;   // 行末の間（次行送り前ではなく▼表示までの溜め）
    if (REDUCE || opts.instant) { d.text.textContent = full; typing = false; d.next.style.visibility = "visible"; maybeAuto(); return; }
    clearTimeout(typeTimer);
    var speed = opts.speed || 22;

    // ★C案（2026-08-02・デモで決裁）：1文字ずつ「にじんで浮かび上がる」。
    //   旧実装は textContent = full.slice(0,n) で、1文字1文字が「パッ」と差し替わるため
    //   機械の印字に見えていた（＝D4「文章送りがダサい」の正体）。span にして
    //   透明+5px下+ぼけ → 不透明+定位置+くっきり、を190msで解く。
    //   ★数字と英字の連なりは1つの span にまとめる（1文字ずつ inline-block にすると
    //     「297万」が行末で 29／7万 に割れるため。日本語はどこで折れてよい）。
    var units = [];
    for (var ui = 0; ui < full.length;) {
      var mU = /^[0-9A-Za-z][0-9A-Za-z.,%\-]*/.exec(full.slice(ui));
      if (mU && mU[0].length > 1) { units.push({ s: mU[0], at: ui }); ui += mU[0].length; }
      else { units.push({ s: full[ui], at: ui }); ui++; }
    }
    // ★禁則：1文字ずつ inline-block だと改行規則が効かず「。」「、」「！」が行頭に落ちる（実機で確認）。
    //   行頭に来てはいけない文字は前の unit に、行末に残ってはいけない開き括弧は次の unit にくっつける。
    //   unit は連続した範囲のまま（at と s.length の整合＝タイプ位置・溜めの計算はそのまま使える）。
    var NO_HEAD = "、。，．,.！？!?」』）)］】〉》ー…‥〜～っゃゅょぁぃぅぇぉッャュョァィゥェォ♪";
    var NO_TAIL = "「『（(［【〈《";
    for (var mi = units.length - 1; mi > 0; mi--) {
      var cur = units[mi], prev = units[mi - 1];
      if (cur.s.charAt(0) !== "\n" && NO_HEAD.indexOf(cur.s.charAt(0)) >= 0 && prev.s.slice(-1) !== "\n") {
        prev.s += cur.s; units.splice(mi, 1);
      } else if (NO_TAIL.indexOf(prev.s.slice(-1)) >= 0 && prev.s.length === 1 && cur.s.charAt(0) !== "\n") {
        prev.s += cur.s; units.splice(mi, 1);
      }
    }
    d.text.className = "dlg-text";           // 前行の「一気に表示」を解除
    d.text.textContent = "";
    var cells = units.map(function (u) {
      var sp = document.createElement("span");
      sp.className = "dch"; sp.textContent = u.s;
      d.text.appendChild(sp);
      return sp;
    });
    typeCells = cells;

    var k = 0;                               // いま出す unit の番号
    (function tick() {
      if (!typing) return;
      var u = units[k], sp = cells[k];
      if (sp) sp.classList.add("in");
      shown = u.at + u.s.length;             // 打った文字数（外の判定と互換）
      k++;
      if (Math.floor(shown / 3) !== Math.floor((shown - u.s.length) / 3)
          && global.Sfx && Sfx.play && !opts.silent && !global.Voice?.isPlaying()) { try { Sfx.play("tick"); } catch (e) {} }   // タイプ音（3文字ごと・小さく）
      if (k >= units.length) {
        typing = false;
        setTimeout(function () { if (!typing) { d.next.style.visibility = "visible"; maybeAuto(); } }, lineWait + 190);
        return;
      }
      // {w:ms} の溜め＋句読点の息継ぎ（読む速さは変えず、リズムだけ台詞に寄せる）
      var extra = 0;
      for (var w = u.at; w < u.at + u.s.length; w++) extra += (waits[w + 1] || 0);
      extra += (DLG_PAUSE[u.s[u.s.length - 1]] || 0);
      typeTimer = setTimeout(tick, speed * u.s.length + extra);
    })();
  }

  // ★オート送り（opts.autoAdvance=true）：読み切りサイズに応じて自動で次へ。手動タップでキャンセルされない設計
  //   （advance が呼ばれたら次行の startType が autoTimer をクリアする）。
  function maybeAuto() {
    if (!opts.autoAdvance) return;
    clearTimeout(autoTimer);
    // ★検証用の早送りでは autoMs で待ち時間を上書きできる（既定は読み切りサイズに応じた自然な間）。
    var wait = (opts.autoMs != null) ? opts.autoMs : (900 + full.length * 42);
    autoTimer = setTimeout(function nextWhenReady() {
      if (!queue || typing || !dom.log.classList.contains("hidden")) return;
      if (opts.autoMs == null && global.Voice?.isPlaying()) autoTimer = setTimeout(nextWhenReady, 150);
      else advance();
    }, wait);
  }

  function openLog() {
    if (!dom || !queue || !opts.encounter) return;
    clearTimeout(autoTimer);
    dom.logBody.textContent = "";
    // 表示中の行は全文を先取りしない。既に送った台詞だけを記録する。
    queue.slice(0, idx).forEach(function (line) {
      var p = mk("p", "dlg-log-line"), c = castOf(line.s);
      if (!c.narrator) {
        var who = mk("strong"); who.textContent = line.name != null ? String(line.name) : c.name || "";
        p.appendChild(who);
      }
      var text = mk("span"); text.textContent = line.t.replace(/\{w:\d+\}/g, "");
      p.appendChild(text); dom.logBody.appendChild(p);
    });
    if (!idx) { var empty = mk("p"); empty.textContent = "送った会話を、ここから読み返せます。"; dom.logBody.appendChild(empty); }
    dom.log.classList.remove("hidden"); dom.logButton.setAttribute("aria-expanded", "true");
    dom.logClose.focus(); dom.logBody.scrollTop = dom.logBody.scrollHeight;
  }

  function closeLog() {
    if (!dom) return;
    dom.log.classList.add("hidden"); dom.logButton.setAttribute("aria-expanded", "false");
    dom.box.focus({ preventScroll: true });
    if (!typing) maybeAuto();
  }

  // 会話の途中で手帖を開くなど、場面を保ったまま操作を待つ。
  var interlude = null;
  function advance() {
    if (interlude || !queue) return;
    if (dom && !dom.log.classList.contains("hidden")) return;
    if (typing) { // タイプ中なら一気に表示
      typing = false; clearTimeout(typeTimer);
      // ★C案：残りの文字にも .in を付ける。ただし「いま出せ」というタップなので
      //   .instant で遷移を切る（じわっと出ると、飛ばしたい気持ちに逆らう）。
      if (typeCells.length) {
        dom.text.classList.add("instant");
        for (var i = 0; i < typeCells.length; i++) typeCells[i].classList.add("in");
      } else {
        dom.text.textContent = full;
      }
      dom.next.style.visibility = "visible"; maybeAuto();
      return;
    }
    clearTimeout(autoTimer);
    var action = queue[idx].interlude;
    if (action && typeof opts.interlude === "function") {
      var owner = queue;
      interlude = owner;
      Promise.resolve().then(function () { return opts.interlude(action); })
        .catch(function (err) { console.warn("dialogue interlude", err); })
        .then(function (extra) {
          if (queue !== owner) return;
          interlude = null;
          if (Array.isArray(extra)) queue.splice(idx + 1, 0, ...normalize(extra));
          idx++; step();
        });
      return;
    }
    idx++;
    if (idx >= queue.length) finish();
    else step();
  }

  function skipAll() {
    typing = false; clearTimeout(typeTimer);
    skipUpTo = ticketSeq;   // 押した時点で予約済みの会話も飛ばす
    skipGraceUntil = Date.now() + 1500;   // 直後に続けて始まる会話も
    finish();
  }

  function finish() {
    interlude = null;
    typing = false; clearTimeout(typeTimer); clearTimeout(autoTimer);
    if (global.Voice && Voice.stop) { try { Voice.stop(); } catch (e) {} }
    clearBg();   // ★背景は台本ごと＝次の無関係な会話に前の場面を持ち越さない
    dom?.stage.querySelector(".sj-flipbook")?.remove();
    dom?.stage.querySelector(".ms-reel")?.remove();
    dom?.stage.querySelector(".pp-scene")?.remove();
    dom?.overlay.querySelector(".fn-lens")?.remove();
    dom?.overlay.querySelector(".ff-bill")?.remove();
    clearStandees();   // ★立ち絵も同じ理由で空にする（前のキャラを次の会話へ持ち越さない）
    if (dom) { dom.overlay.classList.add("hidden"); dom.overlay.classList.remove("encounter-mode", "dlg-fifth"); setTableau(); dom.log.classList.add("hidden"); }
    try { document.body.classList.remove("dlg-open"); } catch (e) {}
    document.removeEventListener("keydown", onKey, true);
    var r = resolveFn; resolveFn = null; queue = null;
    if (r) r();
  }

  function onKey(ev) {
    if (interlude || !dom || dom.overlay.classList.contains("hidden")) return;
    if (!dom.log.classList.contains("hidden")) {
      if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); closeLog(); }
      return;
    }
    if (ev.target && ev.target.tagName === "BUTTON" && (ev.key === "Enter" || ev.key === " ")) return;
    if (ev.key === "Enter" || ev.key === " " || ev.key === "ArrowRight") { ev.preventDefault(); ev.stopPropagation(); advance(); }
    else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); skipAll(); }
  }

  /* ===== small helpers ===== */
  function assign(a, b) { if (b) for (var k in b) if (b[k] !== undefined) a[k] = b[k]; return a; }
  function uniq(arr) { var s = {}, o = []; for (var i = 0; i < arr.length; i++) { if (arr[i] && !s[arr[i]]) { s[arr[i]] = 1; o.push(arr[i]); } } return o; }

  /* =====================================================================
     5) 公開API
     ===================================================================== */
  var Dialogue = {
    play: play,                       // play(台本 or 台本ID, {instant,speed,mood,auto}) → Promise
    register: function (id, script) { SCRIPTS[id] = script; return this; },
    registerCast: function (id, def) { id = resolveId(id); RUNTIME_CAST[id] = assign(RUNTIME_CAST[id] || {}, def); return this; },
    alias: function (from, to) { ALIAS[from] = to; return this; },
    castOf: castOf,
    scripts: SCRIPTS,
    EXPRS: EXPRS,                     // 利用可能な表情リスト
    inferExpr: inferExpr,             // 文面→表情の推定（②表情差分）
    isOpen: function () { return !!(dom && !dom.overlay.classList.contains("hidden")); },
    dismiss: function () { try { finish(); } catch (e) {} },   // 開いているセリフを閉じる（レース開始時など）
    // ★順番待ちの列に「間」を1つ挟む（2026-11-12）。このあと play された会話は、ms 経ってから始まる。
    //   使いどころ＝結果画面：的中の数字が出そろう前に、借金の説明・衣装の贈呈・昇格の会話が
    //   かぶさって、当たった喜びを味わう前に案内を読む仕事になっていた（Codex の通し試験）。
    //   会話を出す側（フック・贈呈・ポロ…）を1つずつ遅らせるのではなく、列の入口で一度だけ待たせる
    //   ＝どの会話にも効く。早送り（検証）中は待たない。すでに列に並んでいる会話の後ろに入る。
    hold: function (ms) {
      ms = +ms || 0;
      if (ms <= 0 || fastMs > 0) return;
      holdUntil = Math.max(holdUntil, Date.now() + ms);
      chain = chain.then(function () { return new Promise(function (res) { setTimeout(res, ms); }); });
    },
    // この精算で生じた話だけを、結果・ホームの専用ボタンから再生する。
    // 物語など別の導線の会話は通常どおり再生できる。
    offerRaceTalk: function (delay, prepare) {
      if (fastMs > 0) { prepare(); return; }
      const jobs = [];
      const player = state.player;
      collectingRaceTalk = jobs;
      try { prepare(); } finally {
        collectingRaceTalk = null;
        if (jobs.length) {
          raceTalk.push({ player, jobs, at: Date.now() + delay });
          holdUntil = Math.max(holdUntil, Date.now() + delay);
          setTimeout(refreshRaceTalk, delay);
        }
      }
    },
    refreshRaceTalk: refreshRaceTalk,
    startOfferedRaceTalk: startOfferedRaceTalk,
    // 「間」の最中か。utils.js の uiBusy が見る＝解放のお知らせなども、この間は割り込まない。
    isHolding: function () { return Date.now() < holdUntil; },
    // 検証用：セリフは通常どおり描画したまま、クリックを待たず自動で先へ進める。
    //   ★「出さない」ではなく「早送り」にする。消す作りにするとVN自体を
    //     検証できなくなるため（一度その実装をして中身を確認する手段を失った）。
    //   setFast(true)=1行250ms / setFast(120)=120ms / setFast(false)=通常。?vnfast=1 でも可。
    setFast: function (v) { fastMs = (v === true) ? 250 : (v ? (+v || 250) : 0); },
    isFast: function () { return fastMs > 0; },
    demo: function () { return play("demo"); }
  };
  global.Dialogue = Dialogue;

})(window);
