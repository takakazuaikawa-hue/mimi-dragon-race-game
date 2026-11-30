// 画面合わせ（手動・2026-12-01）
// iOS 26 以降、同じゲームでも「ホーム画面に追加した時期」で表示範囲が変わる（新しく追加したアイコンだけ
// 表示範囲がステータスバーの分短くなり、上が時計の帯にもぐって下に帯が出る報告：WebKit 301994 / 316008）。
// 端末とアイコンごとに違い、ページからは見分けられないので、プレイヤーが自分で合わせられるようにする。
// ★既定（上0・下0）は何もしない＝クラスも変数も付けない（従来の表示とまったく同じ）。
// 端末ごとの見え方なのでセーブデータではなく localStorage の別キーに置く（リセットでも消えない）。
(function () {
  var KEY = "mimi_screen_adjust";
  var STEP = 4, TOP_MIN = 0, TOP_MAX = 96, BOT_MIN = -96, BOT_MAX = 96;
  var root = document.documentElement;
  var adj = { top: 0, bottom: 0 };
  try {
    var s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s) { adj.top = clamp(+s.top || 0, TOP_MIN, TOP_MAX); adj.bottom = clamp(+s.bottom || 0, BOT_MIN, BOT_MAX); }
  } catch (e) {}

  function clamp(v, a, b) { return Math.max(a, Math.min(b, Math.round(v))); }
  var standalone = !!(window.navigator.standalone ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches));

  function apply() {
    var on = adj.top !== 0 || adj.bottom !== 0;
    root.classList.toggle("scr-adj", on);
    if (on) {
      root.style.setProperty("--adj-top", adj.top + "px");
      root.style.setProperty("--adj-bot", adj.bottom + "px");
      root.style.setProperty("--adj-bot-in", Math.max(0, -adj.bottom) + "px");
    } else {
      ["--adj-top", "--adj-bot", "--adj-bot-in"].forEach(function (k) { root.style.removeProperty(k); });
    }
    // 1画面に収める画面（ホーム・レース）は resize で組み直す
    try { window.dispatchEvent(new Event("resize")); } catch (e) {}
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(adj)); } catch (e) {} }
  function set(top, bottom) {
    adj.top = clamp(top, TOP_MIN, TOP_MAX); adj.bottom = clamp(bottom, BOT_MIN, BOT_MAX);
    if (adj.top === 0 && adj.bottom === 0) { try { localStorage.removeItem(KEY); } catch (e) {} } else save();
    apply();
  }
  // 自動＝ホーム画面起動で表示範囲が画面より短い分を、上の余白にする（下は触らない）。ブラウザでは 0。
  function autoTop() {
    if (!standalone) return 0;
    var portrait = window.innerHeight >= window.innerWidth;
    var sh = portrait ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width);
    var gap = Math.round(sh - window.innerHeight);
    return gap > 0 && gap <= TOP_MAX ? gap : 0;
  }
  function readout() {
    return "画面 " + Math.max(screen.height, screen.width) + " / 表示 " + window.innerHeight +
      (standalone ? "・ホーム画面から起動" : "・ブラウザ");
  }

  if (adj.top || adj.bottom) apply();

  // ── 全画面モード（2026-12-01・Codex の診断より）：新しく置いたアイコンは「ページが画面より高くない間だけ」
  //   表示範囲が短くなる（券選択＝長いページは正常、ホーム＝画面に固定・レース＝1画面に収める、が短い）。
  //   ページを画面より 1px だけ高くして（style.css の html.fit-probe）全画面をもらう。既定 ON。
  //   効くのはホーム画面起動・縦持ちのスマホだけ（CSS の media で限定）＝Safari のタブと PC は変わらない。
  //   合わない端末のために、パネルで OFF にできる（OFF のときだけ "0" を保存）。
  var KEY_FULL = "mimi_screen_fullfix";
  var full = true;
  try { full = localStorage.getItem(KEY_FULL) !== "0"; } catch (e) {}
  function applyFull() {
    root.classList.toggle("fit-probe", full);
    try { requestAnimationFrame(function () { requestAnimationFrame(function () { window.dispatchEvent(new Event("resize")); }); }); } catch (e) {}
  }
  function setFull(on) {
    full = !!on;
    try { if (full) localStorage.removeItem(KEY_FULL); else localStorage.setItem(KEY_FULL, "0"); } catch (e) {}
    applyFull();
  }
  if (full) applyFull();

  // 実測（どちらの状態の端末かを見分ける）：画面・表示・固定の層・100lvh・上の安全域・ページの高さ
  function measure() {
    var b = document.body; if (!b) return "";
    function probe(css) {
      var d = document.createElement("div");
      d.style.cssText = "position:fixed;left:0;width:0;visibility:hidden;pointer-events:none;" + css;
      b.appendChild(d); var r = d.getBoundingClientRect(); var cs = getComputedStyle(d);
      var o = { h: Math.round(r.height), pt: Math.round(parseFloat(cs.paddingTop) || 0) };
      d.remove(); return o;
    }
    var fx = probe("top:0;bottom:0;");
    var lv = probe("top:0;height:100lvh;");
    var sa = probe("top:0;height:0;padding-top:env(safe-area-inset-top,0px);");
    var vv = window.visualViewport;
    return "画面 " + Math.max(screen.height, screen.width) + "・表示 " + window.innerHeight +
      "・client " + root.clientHeight + (vv ? "・vv " + Math.round(vv.height) : "") +
      "・固定 " + fx.h + "・lvh " + lv.h + "・上env " + sa.pt +
      "・ページ " + root.scrollHeight + (standalone ? "・ホーム画面起動" : "・ブラウザ") + (full ? "・全画面ON" : "");
  }

  // ── 調整パネル（タイトル・設定から開く）。画面の真ん中に出す＝上下どちらが切れていても押せる
  function openPanel() {
    var old = document.getElementById("scr-adj-panel");
    if (old) old.remove();
    root.classList.add("scr-adj-editing");
    var pane = document.createElement("div");
    pane.id = "scr-adj-panel";
    pane.className = "scr-adj-panel";
    pane.addEventListener("click", function (e) { e.stopPropagation(); });
    function row(label, hint, get, put) {
      var r = document.createElement("div"); r.className = "scr-adj-row";
      r.innerHTML = '<div class="scr-adj-lb"><b>' + label + '</b><small>' + hint + '</small></div>';
      var minus = document.createElement("button"); minus.textContent = "−";
      var val = document.createElement("span"); val.className = "scr-adj-val";
      var plus = document.createElement("button"); plus.textContent = "＋";
      function show() { val.textContent = get() + "px"; }
      minus.onclick = function () { put(get() - STEP); show(); paint(); };
      plus.onclick = function () { put(get() + STEP); show(); paint(); };
      show(); r.appendChild(minus); r.appendChild(val); r.appendChild(plus);
      r._show = show; return r;
    }
    var rTop = row("上の余白", "＋で画面全体を下へ", function () { return adj.top; }, function (v) { set(v, adj.bottom); });
    var fullRow = document.createElement("div"); fullRow.className = "scr-adj-row";
    fullRow.innerHTML = '<div class="scr-adj-lb"><b>全画面モード</b><small>ホーム画面から起動した時の下の帯を消す（ふつうは ON）</small></div>';
    var bFull = document.createElement("button"); bFull.className = "scr-adj-full";
    function showFull() { bFull.textContent = full ? "ON" : "OFF"; bFull.classList.toggle("on", full); }
    bFull.onclick = function () { setFull(!full); showFull(); setTimeout(paint, 300); };
    showFull(); fullRow.appendChild(bFull);
    var rBot = row("下の端", "＋で下へ伸ばす／−で上へ詰める", function () { return adj.bottom; }, function (v) { set(adj.top, v); });
    var head = document.createElement("div"); head.className = "scr-adj-h"; head.textContent = "📐 画面合わせ";
    var note = document.createElement("div"); note.className = "scr-adj-note";
    note.textContent = "点線が画面の枠です。上下が切れたり余ったりしない位置に合わせてください。";
    var btns = document.createElement("div"); btns.className = "scr-adj-btns";
    var bAuto = document.createElement("button"); bAuto.textContent = "自動";
    var bReset = document.createElement("button"); bReset.textContent = "元に戻す";
    var bClose = document.createElement("button"); bClose.className = "scr-adj-ok"; bClose.textContent = "閉じる";
    var ro = document.createElement("div"); ro.className = "scr-adj-ro";
    function paint() { rTop._show(); rBot._show(); ro.textContent = measure() + "・上 " + adj.top + " / 下 " + adj.bottom; }
    bAuto.onclick = function () { set(autoTop(), 0); paint(); };
    bReset.onclick = function () { set(0, 0); setFull(true); showFull(); setTimeout(paint, 300); };
    bClose.onclick = function () { pane.remove(); root.classList.remove("scr-adj-editing"); };
    btns.appendChild(bAuto); btns.appendChild(bReset); btns.appendChild(bClose);
    [head, fullRow, rTop, rBot, btns, note, ro].forEach(function (n) { pane.appendChild(n); });
    document.body.appendChild(pane);
    paint();
  }

  window.ScreenAdjust = {
    top: function () { return adj.top; },
    bottom: function () { return adj.bottom; },
    open: openPanel,
    full: function () { return full; },
    measure: measure
  };
})();
