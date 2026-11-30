// 画面合わせ（2026-12-01）
// iPhone で Safari から「ホーム画面に追加」して起動すると、iOS 26 系では 100dvh / 100% の高さが
// 実際に見えている範囲より高く解決され、全画面（ホーム・タイトル）の下端が切れることがある。
// → 実際に見えている高さを JS で測って --app-h に入れ、全画面はそれに合わせる（自動）。
//   それでも合わない端末向けに、設定から下を詰める量（--fit-trim）を選べるようにする（手動）。
// 端末ごとの見え方の話なのでセーブデータには入れず、localStorage の別キーに置く（リセットでも消えない）。
(function () {
  var KEY = "mimi_screen_fit";
  var TRIMS = [0, 24, 48, 72];
  var root = document.documentElement;
  var trim = 0;
  // 手動の詰め量は撤去（2026-12-01・下の帯はiOSの表示範囲の問題で、詰めても帯は消えず操作部が上がるだけだった）。
  //   前の版で選んだ値が残っていても使わず、消しておく。
  try { localStorage.removeItem(KEY); } catch (e) {}

  var standalone = !!(window.navigator.standalone ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches));
  if (standalone) root.classList.add("is-standalone");

  // 見えている高さ＝測れる値のうちいちばん小さいもの（どれか一つが狂っていても切れない側に倒す）
  function visibleHeight() {
    var hs = [window.innerHeight, root.clientHeight];
    if (window.visualViewport) hs.push(window.visualViewport.height * (window.visualViewport.scale || 1));
    var h = Infinity;
    hs.forEach(function (v) { if (v > 0 && v < h) h = v; });
    return h === Infinity ? 0 : Math.round(h);
  }

  var last = -1;
  function apply() {
    var h = visibleHeight();
    if (!h) return;
    var v = Math.max(320, h - trim);
    root.style.setProperty("--fit-trim", trim + "px");
    if (v === last) return;
    last = v;
    root.style.setProperty("--app-h", v + "px");
    root.classList.add("has-app-h");
    // ホームの 1 画面フィット（ui_home.js の _fitHl）は resize で組み直す
    if (window._hlResize) { try { window._hlResize(); } catch (e) {} }
  }

  function later() { apply(); setTimeout(apply, 120); setTimeout(apply, 600); }

  apply();
  window.addEventListener("resize", apply);
  window.addEventListener("orientationchange", later);
  window.addEventListener("pageshow", later);
  window.addEventListener("load", later);
  document.addEventListener("DOMContentLoaded", apply);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) later(); });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", apply);

  window.ScreenFit = {
    TRIMS: TRIMS,
    height: function () { return last > 0 ? last : visibleHeight() - trim; },
    trim: function () { return trim; },
    standalone: function () { return standalone; },
    setTrim: function (px) {
      trim = TRIMS.indexOf(px) >= 0 ? px : 0;
      try { localStorage.setItem(KEY, String(trim)); } catch (e) {}
      last = -1;
      apply();
    },
    // 不具合報告用の実測値（設定画面に小さく出す）
    readout: function () {
      var vv = window.visualViewport;
      return "見える高さ " + visibleHeight() + " / 画面 " + (screen.height || 0) +
        " / inner " + window.innerHeight + (vv ? " / vv " + Math.round(vv.height) : "") +
        (standalone ? "・ホーム画面起動" : "・ブラウザ");
    },
    refresh: function () { last = -1; apply(); }
  };
})();
