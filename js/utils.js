/**
 * utils.js — module-free shared helpers.
 *
 * Pure utility functions used across engines, data, and UI. Keep this file
 * dependency-free so any other module can rely on it without ordering issues.
 *
 * EXTENSION POINT: add new small helpers here rather than duplicating them
 * across engines.
 */

// ===== Numeric helpers =====
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function randRange(min, max) { return min + Math.random() * (max - min); }

// Weighted sum of stats by a {statName: weight} map. Used by course/weather
// engines to score a dragon against a section profile.
function weightedStat(stats, weights) {
  let s = 0;
  for (const k in weights) s += (stats[k] || 0) * weights[k];
  return s;
}

// ===== Display helpers =====
/**
 * 0–100 stat value → S/A/B/C/D/E rank per spec §03 §3.2.
 * EXTENSION POINT: adjust thresholds if a future expansion needs finer ranks.
 */
function statRank(v) {
  if (v >= 90) return "S";
  if (v >= 75) return "A";
  if (v >= 60) return "B";
  if (v >= 45) return "C";
  if (v >= 30) return "D";
  return "E";
}

/**
 * Coin formatter (§08 §15). Comma-formats < 10,000; uses Japanese
 * large-number units (万/億/兆/京) above that.
 */
function fmtCoins(n) {
  if (typeof n !== "number") return String(n);
  const abs = Math.abs(n);
  if (abs < 10000) return n.toLocaleString("ja-JP");
  const sign = n < 0 ? "-" : "";
  const units = [
    { v: 1e16, u: "京" },
    { v: 1e12, u: "兆" },
    { v: 1e8,  u: "億" },
    { v: 1e4,  u: "万" }
  ];
  for (const { v, u } of units) {
    if (abs >= v) {
      const num = abs / v;
      const display = num >= 100
        ? Math.floor(num).toLocaleString("ja-JP")
        : num.toFixed(2).replace(/\.?0+$/, "");
      return `${sign}${display}${u}`;
    }
  }
  return sign + Math.floor(abs).toLocaleString("ja-JP");
}

// ===== DOM helpers (used only after document is ready) =====
function $(id) { return document.getElementById(id); }
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

// ── 画面の上に何か（会話・ポップ・ログボ・カットイン）が出ているか ─────────
// ホーム到着時はログボ・解放のお知らせ・くらしツリーの授与が同時に来ることがあり、
// 3枚重なって出ていた（実機で確認）。後から来た方は whenUiIdle で「前のが閉じるまで」待つ。
// ★ホームの知らせの順番は、いまは ui_home.js の「順番の列」（homeQueuePush）が1か所で決める。列も、この uiBusy で待つ。
//   無心の窓（#mushin-ov）も足した（2026-11-14）：無心の暗転・受け取りの最中に、帯や授与が窓の裏で出て消えないように。
const UI_OVERLAY_SEL = ".navpop-ov, .login-ov, #lt-cutin, .lg-cut, #mushin-ov, .dlg-overlay:not(.hidden), .mm-ov, .info-ov, .mv-ov, .jl-sheet[open]";
function uiBusy() {
  try {
    if (window.Dialogue && Dialogue.isOpen && Dialogue.isOpen()) return true;
    // ★結果を見せ切るための「間」（Dialogue.hold）の最中も取り込み中として扱う＝解放のお知らせ等が割り込まない。
    if (window.Dialogue && Dialogue.isHolding && Dialogue.isHolding()) return true;
    return !!document.querySelector(UI_OVERLAY_SEL);
  } catch (e) { return false; }
}
// 空くまで待ってから fn。★永久に待たない（上限を過ぎたら出す＝報酬を取りこぼさない）。
function whenUiIdle(fn, maxMs) {
  const t0 = Date.now(), lim = maxMs || 30000;
  (function wait() {
    if (!uiBusy() || Date.now() - t0 > lim) { try { fn(); } catch (e) {} return; }
    setTimeout(wait, 350);
  })();
}
