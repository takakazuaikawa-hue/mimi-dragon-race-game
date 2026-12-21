// =========================================================================
// ending_engine.js — エンディング演出＆スタッフロールの「演出エンジン」
// =========================================================================
// 役割：data_ending.js（ENDING_CONFIG / ENDING_VN / STAFF_ROLL）を読み取り、
//   ① 顧問たちの送り出しVN（Dialogue.play）→ ② スタッフロールのスクロール、
//   を再生する。中身（文言・順番・背景）はデータ側で完結し、ここは触らない想定。
//
// 表示専用・コスメ演出。着順・オッズ・配当（race/odds/betting）には非干渉。
//
// 公開API（window.Ending）：
//   Ending.play(opts)      … 送り出しVN→ロール（opts.skipVN:true でVN省略）→Promise
//   Ending.playRoll()      … ロールだけ再生→Promise
//   Ending.close()         … 強制終了して閉じる
// =========================================================================
(function (global) {
  "use strict";

  var OVERLAY_ID = "ending-overlay";

  function cfg() { return (typeof ENDING_CONFIG === "object" && ENDING_CONFIG) || {}; }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // 顧問IDから { name, color, symbol } を引く（STORY_CAST 優先）。
  function castInfo(id) {
    try {
      if (typeof STORY_CAST === "object" && STORY_CAST && STORY_CAST[id]) {
        var s = STORY_CAST[id];
        return { name: s.name, color: s.color, symbol: s.symbol, tag: s.tag };
      }
    } catch (e) {}
    return { name: id, color: "#caa24a", symbol: "🐲", tag: "" };
  }

  // ── ブロック → HTML ───────────────────────────────────────────
  // ic＝この画面で決めた記号（絵文字）。線アイコン（js/ui_icons.js）にして役名の前へ（表示のみ・2026-12-06）。
  function edG(e, fb) { return (typeof _skGi === "function") ? _skGi(e, fb) : (e || ""); }
  function rowHTML(role, name, color, ic) {
    var dot = color ? '<span class="edr-dot" style="background:' + color + '"></span>' : "";
    var nm = name ? '<span class="edr-row-nm">' + esc(name) + "</span>" : "";
    var icH = ic ? '<span class="edr-row-ic"' + (color ? ' style="color:' + color + '"' : "") + ">" + edG(ic) + "</span>" : "";
    return '<div class="edr-row">' + dot +
      '<span class="edr-row-role">' + icH + esc(role) + "</span>" + nm + "</div>";
  }
  if (typeof _skGiCss === "function") _skGiCss("gi-ending",
    ".edr-row-ic{display:inline-flex;margin-right:5px;vertical-align:-.12em}.edr-row-ic .gi{width:1em;height:1em;vertical-align:0}" +
    ".edr-voice-by .gi{width:1em;height:1em;vertical-align:-.14em;margin-right:2px}" +
    ".edr-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px}.edr-btn .gi{width:16px;height:16px;vertical-align:0}" +
    ".edr-vol .gi{width:18px;height:18px}" +
    "@media(max-width:360px){.edr-bar .edr-btn{padding-inline:10px;min-height:42px;white-space:nowrap}.edr-bar{gap:6px}}" +
    ".navpop-ic.edr-aud-ic{display:flex;justify-content:center}.navpop-ic.edr-aud-ic .gi{width:44px;height:44px;color:#ffd877}" +
    ".navpop-btns.edr-aud-btns{flex-wrap:wrap}.navpop-btns.edr-aud-btns button{flex:1 1 118px;min-width:0;padding-left:6px;padding-right:6px;display:inline-flex;align-items:center;justify-content:center;gap:4px}" +
    ".edr-aud-btns .gi{width:1.05em;height:1.05em;vertical-align:0}");
  // ボタンに「線アイコン＋文字」を入れる（文字はこの画面の固定の文言）。
  function edBtn(b, ic, label) { b.innerHTML = (ic ? edG(ic) : "") + (label ? "<span>" + esc(label) + "</span>" : ""); }

  function blockHTML(b) {
    switch (b.type) {
      case "gap":
        return '<div class="edr-gap edr-gap-' + (b.size || "md") + '"></div>';
      case "title":
        return '<div class="edr-title">' + esc(b.text) +
          (b.sub ? '<span class="edr-title-sub">' + esc(b.sub) + "</span>" : "") + "</div>";
      case "head":
        return '<div class="edr-head"><span>【 ' + esc(b.text) + " 】</span></div>";
      case "role":
        return rowHTML(b.role, b.name || "", null);
      case "note":
        return '<div class="edr-note">' + esc(b.text) + "</div>";
      case "voice": {
        var c = castInfo(b.who);
        return '<div class="edr-voice" style="border-color:' + c.color + '">' +
          '<span class="edr-voice-tx">' + esc(b.text) + "</span>" +
          '<span class="edr-voice-by" style="color:' + c.color + '">' +
          (c.symbol ? edG(c.symbol, "user") : "") + " " + esc(c.name) + "</span></div>";
      }
      case "cast":
        return castBlockHTML(b.from);
      case "credits":
        return creditsBlockHTML(b.from);
      case "records":
        return recordsHTML();
      case "outfitsOwned":
        return outfitsOwnedHTML();
      case "lifeOwned":
        return lifeOwnedHTML();
      case "fin":
        return '<div class="edr-fin">' + esc(b.text) +
          (b.sub ? '<span class="edr-fin-sub">' + esc(b.sub) + "</span>" : "") + "</div>";
      case "image": {
        var still = '<img src="' + esc(b.src) + '" alt="">';
        var pin = b.kept;
        if (pin && pin.src) {
          var angle = ["wide", "tilt", "tight"].includes(pin.angle) ? pin.angle : "wide";
          var circled = [pin.x,pin.y].every(n => Number.isInteger(n) && n >= 0 && n <= 100);
          var ink = circled ? '<i class="sm-ink" aria-hidden="true" style="left:'+pin.x+'%;top:'+pin.y+'%"></i>' : '';
          still = '<div class="edr-still">' + still + '<span class="edr-inset'+(circled?' sm-marked':'')+'" data-angle="' + angle + '">' +
            '<img src="' + esc(pin.src) + '" alt="' + esc(pin.label) + '">' + ink + '</span></div>';
        }
        return '<div class="edr-image">' + still +
          (b.cap ? '<span class="edr-image-cap">' + esc(b.cap) + "</span>" : "") + "</div>";
      }
      default:
        return "";
    }
  }

  // 顧問5人 or 登場竜を自動展開。
  function castBlockHTML(from) {
    var out = "";
    if (from === "STORY_CAST") {
      try {
        if (typeof poroFound === "function" && poroFound()) out += rowHTML("泣き虫竜ポロ", "ミミの相棒", "#ccb0ff");
        var order = ["sake", "mizu", "sumika", "makura", "celestia"];
        for (var i = 0; i < order.length; i++) {
          var s = (typeof STORY_CAST === "object" && STORY_CAST[order[i]]);
          if (!s) continue;
          out += rowHTML(s.name, s.tag || "", s.color, s.symbol || "");
        }
      } catch (e) {}
    } else if (from === "DRAGONS") {
      try {
        var ds = ((typeof DRAGONS !== "undefined" && DRAGONS) || []).filter(function (d) { return d.id !== "poro"; });
        var dcol = (typeof state !== "undefined" && state.player && state.player.collection) || {};
        var lockedN = 0;
        for (var j = 0; j < ds.length; j++) {
          var d = ds[j];
          if (dcol[d.id] && dcol[d.id].scouted) {   // ★スカウト済みだけ正体を見せる
            var sub = (d.traits && d.traits.length) ? d.traits.join("・") : "";
            var col = (typeof dragonColor === "function") ? dragonColor(d) : (d.color || null);
            out += rowHTML(d.name, sub, col, "🐉");
          } else lockedN++;
        }
        if (lockedN > 0) out += rowHTML("── まだ竜舎にいない竜", "？？？？？？ ×" + lockedN, "#5a5a66");   // 未スカウトはまとめてマスク
      } catch (e2) {}
    }
    return out;
  }

  // ── プレイヤーの実績ブロック（戦績・手に入れたもの。未取得は ？？？？？？）──
  function recordsHTML() {
    try {
      var p = state.player; if (typeof recomputeAssets === "function") recomputeAssets(state);
      var run = p.completedRaces || 0, win = p.wins || 0, rate = run > 0 ? Math.round(win / run * 100) : 0;
      var fc = (typeof fmtCoins === "function") ? fmtCoins : function (n) { return String(n); };
      var dexT = (typeof DRAGONS !== "undefined") ? DRAGONS.filter(function (d) { return d.id !== "poro"; }).length : 0;
      var dexS = (typeof collectionSeenCount === "function") ? collectionSeenCount() : 0;
      var scouted = Object.entries(p.collection || {}).filter(function (entry) { return entry[0] !== "poro" && entry[1]?.scouted; }).length;
      var partner = !!p.flags?.poroFound;
      var ot = (typeof OUTFITS !== "undefined") ? OUTFITS.length : 0;
      var ob = ot && typeof outfitOwned === "function" ? OUTFITS.filter(outfitOwned).length : 0;
      var rows = [
        ["完走", run + "戦 " + win + "勝（勝率 " + rate + "％）"],
        ["総資産", fc(p.totalAssets || 0)],
        ["図鑑", dexS + " ／ " + dexT + " 頭"],
        ["竜舎の仲間", partner ? "ポロと、スカウトした " + scouted + " 頭" : scouted + " 頭をスカウト"],
        ["所持している衣装", ob + " ／ " + ot + " 着"],
        // ★旧称「村レベル」→「暮らし」。数字だけでなく称号を出す（LIVING_RANKS）。
        ["暮らし", (function(){ var lv = p.villageLevel || (p.village && p.village.level) || 1;
          var rk = (typeof LIVING_RANKS !== "undefined") ? LIVING_RANKS[lv-1] : null;
          return rk ? ("Lv." + lv + "　" + rk.title) : String(lv); })()]
      ];
      if (typeof poroFound === "function" && poroFound()) rows.push(["相棒", "ポロと出会えた"]);
      var report = typeof storyEndingNarrative === "function" && storyEndingNarrative();
      if (report && report.kind === "training") rows.push([report.verdict, report.names]);
      var html = "";
      for (var i = 0; i < rows.length; i++) html += rowHTML(rows[i][0], rows[i][1], "#caa24a");
      return html;
    } catch (e) { return ""; }
  }
  // 集めた晴れ着（所持を列挙＋未所持はまとめて ？？？？？？）。
  function outfitsOwnedHTML() {
    try {
      var list = (typeof OUTFITS !== "undefined" && OUTFITS) || [];
      var html = "", lockedN = 0;
      for (var i = 0; i < list.length; i++) {
        var o = list[i];
        if ((typeof outfitOwned === "function") && outfitOwned(o)) html += rowHTML(o.name, "", "#ec7fb9", "👗");
        else lockedN++;
      }
      if (html === "") html += rowHTML("？？？？？？", "まだ集めていない", "#5a5a66", "👗");
      if (lockedN > 0) html += rowHTML("── 未入手の晴れ着", "？？？？？？ ×" + lockedN, "#5a5a66");
      return html;
    } catch (e) { return ""; }
  }
  // 暮らしで手に入れたもの（解放済みを列挙＋未解放はまとめて ？？？？？？）。
  function lifeOwnedHTML() {
    try {
      var u = (state.lifeTree && state.lifeTree.unlocked) || {};
      var got = Object.keys(u).filter(function (k) { return u[k]; });
      var total = (typeof LIFE_MILESTONES !== "undefined") ? LIFE_MILESTONES.length : 0;
      var cap = 14, html = "";
      if (!got.length) {
        html += rowHTML("？？？？？？", "まだ暮らしを育てていない", "#5a5a66", "🌱");
      } else {
        for (var i = 0; i < Math.min(got.length, cap); i++) html += rowHTML(got[i], "", "#6ac06a", "🌱");
        if (got.length > cap) html += rowHTML("ほか " + (got.length - cap) + " 品", "手に入れた", "#6ac06a");
      }
      var locked = Math.max(0, total - got.length);
      if (locked > 0) html += rowHTML("── まだ見ぬ暮らし", "？？？？？？ ×" + locked, "#5a5a66");
      return html;
    } catch (e) { return ""; }
  }

  function creditsBlockHTML(from) {
    if (from !== "REAL") return "";
    var list = (cfg().realCredits) || [];
    var out = "";
    for (var i = 0; i < list.length; i++) out += rowHTML(list[i].role, list[i].name || "", null);
    return out;
  }

  function buildScrollHTML(leaves) {
    var blocks = (typeof STAFF_ROLL !== "undefined" && STAFF_ROLL) || [];
    var html = "";
    var omit = false;
    var memories = leaves.length ? global.JourneyMemories?.chapters?.(state.player) : null;
    for (var i = 0; i < blocks.length; i++) {
      var block = blocks[i];
      if (memories && block.type === "image" && block.chapter && memories[block.chapter]) {
        // 元の五枚をそのまま使い、実際に見たものだけを余白に挟む。
        var memory = memories[block.chapter];
        block = Object.assign({}, block, {cap:memory.cap, kept:memory});
      }
      if (leaves.length && block.type === "cast" && block.from === "DRAGONS") {
        var field = state.player.shingan.festival.active.receipt.order;
        html += '<div class="edr-eight">' + field.map(function(id) {
          if (!DRAGONS.some(d => d.id === id)) return "";
          return '<div><img alt="" src="images/dragons/' + esc(id) + '.png"><span>' + esc(commentaryName(id)) + '</span></div>';
        }).join("") + '</div>';
        continue;
      }
      if (leaves.length && block.type === "head" && block.text === "竜舎に迎えた仲間たち") {
        if (state.player.flags?.poroSharedFruit && state.player.flags?.poroFound) {
          html += '<figure class="edr-berry"><img src="images/story/late/poro_offers.webp" alt="紫の実をくれた仔竜">' +
            '<img src="images/story/late/poro_shares.webp" alt="半分にした実をほおばるポロ">' +
            '<figcaption>名前を呼ぶ、ちょっと前。</figcaption></figure>';
        }
        html += blockHTML({type:"head",text:"島を駆けた八頭"});
        continue;
      }
      if (leaves.length && block.type === "role" && block.role === "全5話＋エンディング") continue;
      if (leaves.length && block.type === "head") {
        if (block.text === "あなたの戦績") {
          html += '<div class="edr-album"></div>';
          omit = true;
        }
        if (block.text === "SOUND") omit = false;
      }
      if (!omit) html += blockHTML(block);
    }
    return html;
  }

  // Only completed, authored encounters appear in the held ending. Opening the
  // keepsakes is optional; no completion flags, rewards or race data are written.
  function discoveryFinaleHTML() {
    if (typeof IslandDiscovery === "undefined" || typeof state === "undefined" || !state.player) return "";
    var entries = IslandDiscovery.exportDiscoveries(state.player.islandDiscovery)
      .filter(function(r){ return r.caseId === "dragon_trace" || r.caseId === "legend_ring"; })
      .map(function(r){ return IslandDiscovery.describeDiscovery(r); }).filter(Boolean);
    if (!entries.length) return "";
    var out = '<details class="edr-discoveries"><summary>一緒に見つけた、島の続き</summary>';
    entries.forEach(function(e){
      var f=e.finding, company=typeof IslandDiscoveryStories!=="undefined"&&f.companionId&&IslandDiscoveryStories.companions[f.companionId];
      out+='<article class="edr-discovery"><img src="'+esc(f.image)+'" alt="'+esc(f.title)+'"><div><h3>'+esc(f.title)+'</h3>';
      if(company)out+='<small>'+esc(company.short)+'と、一緒に見つけた記憶</small>';
      out+='<p>'+esc(f.id==='dragon_trace'?'あの岩棚で、同じ風を待った。走っていない時のあの子にも会えたことを、覚えている。':'小さな渡し環を開くと、網を繕う手を思い出す。伝説の原品はサヨの仕事台で、明日も使われる。')+'</p>';
      if(company)IslandDiscoveryStories.dialogue(f.id,'return',f.companionId).forEach(function(l){out+='<p>'+esc(l.t)+'</p>';});
      if(f.souvenir)out+='<p class="edr-keepsake">旅に残ったもの：'+esc(f.souvenir.name)+'</p>';
      out+='</div></article>';
    });
    return out+'</details>';
  }

  function islandLetters() {
    if (!global.ShinganOfficial || !global.ShinganOfficial.endingLetters || typeof state === "undefined") return [];
    return global.ShinganOfficial.endingLetters(state.player);
  }

  function islandLettersHTML() {
    var letters = islandLetters();
    if (!letters.length) return "";
    return '<details class="edr-discoveries"><summary>スミカに預かった受取帳をひらく</summary>' +
      letters.map(function (letter) {
        return '<article class="edr-discovery"><div><h3>' + esc(letter.season) + '</h3><p>' + esc(letter.text) + '</p></div></article>';
      }).join("") + '</details>';
  }

  // ── ロール再生 ────────────────────────────────────────────────
  var _activeResolve = null;
  var _endAudioOn = true;   // エンディングの音声ON/OFF（confirmAudioで決定・既定=音あり）

  function reduceMotion() {
    try { return global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches; }
    catch (e) { return false; }
  }

  // 一枚絵の先読み（読み込み完了 or 失敗 or タイムアウトで cb）。スクロール開始前に高さを確定させる。
  function preloadImages(scrollEl, cb) {
    var imgs = [].slice.call(scrollEl.querySelectorAll("img"));
    var remaining = imgs.length;
    if (!remaining) { cb(); return; }
    var done = false;
    function finish() { if (!done) { done = true; cb(); } }
    function one() { remaining -= 1; if (remaining <= 0) finish(); }
    imgs.forEach(function (im) {
      if (im.complete && im.naturalWidth) { one(); return; }
      im.addEventListener("load", one, { once: true });
      im.addEventListener("error", one, { once: true });
    });
    setTimeout(finish, 2500);   // 遅延・失敗でも止まらない保険
  }

  function playRoll() {
    close(); // 二重再生ガード
    return new Promise(function (resolve) {
      _activeResolve = resolve;
      var c = cfg();

      var overlay = document.createElement("div");
      overlay.id = OVERLAY_ID;
      overlay.className = "edr-overlay";
      if (c.bg) overlay.style.setProperty("--edr-bg", "url('" + c.bg + "')");

      var view = document.createElement("div");
      view.className = "edr-view";

      var scroll = document.createElement("div");
      scroll.className = "edr-scroll";
      var leaves = [], paused = false, ready = false;
      try { leaves = window.ShinganJournalUI?.endingPages?.(state.player) || []; }
      catch (err) { console.warn("Ending album", err); }
      scroll.innerHTML = buildScrollHTML(leaves);
      scroll.querySelector(".edr-album")?.append(...leaves);

      var secs = Math.max(8, +c.scrollSeconds || 48);
      if (reduceMotion()) {
        // 動きを抑える設定では自動スクロールせず、手動スクロール可能に。
        view.classList.add("edr-static");
      } else {
        scroll.style.animationDuration = secs + "s";
        scroll.style.animationPlayState = "paused";   // 先読み完了まで止める（途中ロードのガタつき防止）
      }

      view.appendChild(scroll);
      overlay.appendChild(view);
      // 一枚絵を先読みしてから流し始める＝スクロール中に画像が遅れて入りレイアウトがずれる「ガタガタ」を防ぐ。
      if (!reduceMotion()) preloadImages(scroll, function () { ready = true; if (!paused && scroll.parentNode) scroll.style.animationPlayState = "running"; });

      // 🔊 音量ボタン生成（操作バー用・グローバルの音量パネルを開く）。
      function makeVolBtn() {
        var b = document.createElement("button");
        b.className = "edr-btn edr-vol"; edBtn(b, "🔊", ""); b.title = "音量"; b.setAttribute("aria-label", "音量");
        b.onclick = function () { if (typeof showVolumePanel === "function") showVolumePanel(); };
        return b;
      }
      // 操作バー：スキップ／（終了後）もう一度・閉じる
      var bar = document.createElement("div");
      bar.className = "edr-bar";
      var skip = document.createElement("button");
      skip.className = "edr-btn edr-skip";
      edBtn(skip, "", "スキップ"); skip.insertAdjacentHTML("beforeend", edG("✕"));
      skip.onclick = function () { finish(); };
      if (!view.classList.contains("edr-static")) {
        var pause = document.createElement("button");
        pause.className = "edr-btn edr-pause";
        pause.textContent = "一時停止";
        pause.onclick = function () {
          paused = !paused;
          pause.textContent = paused ? "再生" : "一時停止";
          if (ready) scroll.style.animationPlayState = paused ? "paused" : "running";
        };
        bar.appendChild(pause);
      }
      bar.appendChild(skip);
      bar.appendChild(makeVolBtn());                 // 🔊 エンディング中も音量調整（表示専用）
      overlay.appendChild(bar);

      // 終了後パネル（最後のカードで停止 → もう一度／閉じる）
      function finish() {
        if (!overlay.parentNode) return;
        // ロール完走後の「ED一枚絵＋締めの物語」フィナーレ（held・流れ去らず読める・一度だけ）。
        if (!overlay.querySelector(".edr-finale")) {
          var cF = cfg();
          var artHTML = cF.finBg ? '<div class="edr-finale-art"><img src="' + cF.finBg + '" alt=""></div>' : "";
          var storyHTML = ((cF.finStory) || []).map(function (s) {
            if (/^[^、。]*竜[^、。]+、[^、。]*竜[^、。]+、[^、。]*竜[^、。]+。$/.test(s)) {
              return '<p class="edr-finishers">' + s.split("、").map(function (name, i) {
                return "<span>" + esc(name) + (i < 2 ? "、" : "") + "</span>";
              }).join("") + "</p>";
            }
            return "<p>" + esc(s) + "</p>";
          }).join("");
          if (leaves.length) {
            storyHTML = '<p>船が岸を離れた。<br>隣で、旗を抱えた子のお腹が、ぐう。</p>' +
              '<p>「はいっ。まず、食べてください！」</p>' +
              '<p>名前を聞く前に、あんパンをひとつ。<br>あの日、サケさんがしてくれたように。</p>' +
              '<details class="edr-keepsake"><summary>あの日の決着と戦績</summary>' +
              storyHTML + recordsHTML() + '</details>';
          }
          var fnl = document.createElement("div");
          fnl.className = "edr-finale";
          fnl.innerHTML = artHTML + '<div class="edr-finale-tx"><div class="edr-finale-ttl">― 次の物語へ ―</div>' + storyHTML + islandLettersHTML() + discoveryFinaleHTML() + "</div>";
          if (leaves.length) {
            var album = document.createElement("details");
            album.className = "edr-keepsake";
            album.innerHTML = "<summary>ミミの紀行を読み返す</summary>";
            var film = global.FirstFlight?.filmButton?.(state.player, "紀行に戻る");
            if (film) album.append(film);
            album.append(...leaves);
            var card=global.BayPostcard?.gallery(state.player);
            if(card)album.append(card);
            fnl.querySelector('.edr-keepsake').before(album);
          }
          overlay.insertBefore(fnl, bar);
        }
        bar.innerHTML = "";
        var again = document.createElement("button");
        again.className = "edr-btn"; edBtn(again, "🔁", "もう一度");
        again.onclick = function () { close(); playRoll(); };
        var done = document.createElement("button");
        done.className = "edr-btn edr-done"; edBtn(done, "🏠", "島へ戻る");
        done.onclick = function () { close(); };
        bar.appendChild(again); bar.appendChild(done); bar.appendChild(makeVolBtn());
        scroll.style.animationPlayState = "paused";
        overlay.classList.add("edr-ended");
      }

      scroll.addEventListener("animationend", function (event) {
        if (event.target === scroll && event.animationName === "edrScroll") finish();
      });

      // スタッフロールBGM（音ありを選んだ時だけ・任意ファイル＝「ある日森の中ドラゴンに出会った」）。
      try {
        if (_endAudioOn && c.bgm && global.RaceBgm && RaceBgm.playFile) RaceBgm.playFile(c.bgm);
      } catch (e) {}

      document.body.appendChild(overlay);
      // フェードイン
      requestAnimationFrame(function () { overlay.classList.add("edr-show"); });
    });
  }

  function close() {
    var ov = document.getElementById(OVERLAY_ID);
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    try { if (global.RaceBgm && RaceBgm.fadeOut) RaceBgm.fadeOut(700); } catch (e) {}   // スタッフロールBGMをなめらかに絞って停止
    if (_activeResolve) { var r = _activeResolve; _activeResolve = null; r(); }
  }

  // エンディング前の確認：「音声を出しますか？」（没入のため・音楽つきを促す）。
  // 音あり=ミュート解除（スタッフロールBGMが流れる）／音なし=ミュート。選ぶと resolve。
  function confirmAudio() {
    return new Promise(function (resolve) {
      var ov = document.createElement("div"); ov.className = "navpop-ov";
      var box = document.createElement("div"); box.className = "navpop";
      box.innerHTML =
        '<div class="navpop-ic edr-aud-ic">' + edG("🔊") + '</div>' +
        '<div class="navpop-t">音声を出しますか？</div>' +
        '<div class="navpop-d">エンディングは音楽つきがおすすめです。<br>スタッフロールに曲が流れます。</div>';
      var btns = document.createElement("div"); btns.className = "navpop-btns edr-aud-btns";
      var yes = document.createElement("button"); yes.className = "navpop-go"; edBtn(yes, "🔊", "音ありで観る");
      var no = document.createElement("button"); no.className = "navpop-cancel"; edBtn(no, "🔇", "音なしで観る");
      function done(on) {
        _endAudioOn = on;
        try {
          if (global.Sfx && Sfx.setMuted) Sfx.setMuted(!on);
          if (global.RaceBgm && RaceBgm.setMuted) RaceBgm.setMuted(!on);
        } catch (e) {}
        if (ov.parentNode) ov.parentNode.removeChild(ov);
        resolve();
      }
      yes.onclick = function () { done(true); };
      no.onclick = function () { done(false); };
      btns.appendChild(yes); btns.appendChild(no);
      box.appendChild(btns); ov.appendChild(box);
      document.body.appendChild(ov);
    });
  }

  // ── 送り出しVN → ロール ───────────────────────────────────────
  function play(opts) {
    opts = opts || {};
    return confirmAudio().then(function () {
      var c = cfg();
      var vnOn = c.playVN && !opts.skipVN &&
        (typeof ENDING_VN !== "undefined") && global.Dialogue && Dialogue.play;
      var isTraining = vnOn && typeof storyEndingNarrative === "function" && storyEndingNarrative().kind === "training";
      var chain = vnOn ? Dialogue.play(endingSendoff(islandLetters().at(-1)), { force: true, finale: !!isTraining }) : Promise.resolve();
      return chain.then(function () { return playRoll(); });
    });
  }

  global.Ending = { play: play, playRoll: playRoll, close: close };
})(typeof window !== "undefined" ? window : this);
