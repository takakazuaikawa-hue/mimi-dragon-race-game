// tools/build_icons.mjs — js/ui_icons.js を作る（Lucide の線アイコン＝ISC ライセンスから、使う分だけ抜き出す）
//   node tools/build_icons.mjs <lucide-react のフォルダ>
//   アイコンを足す時は NAMES に1行足して作り直す。手で js/ui_icons.js を書き換えない。
import fs from "fs";
const L = process.argv[2] || "C:/Users/takakazu/projects/mimi_gamble_guild/node_modules/lucide-react";
// ゲーム内の名前 : Lucide の名前
const NAMES = {
  coin: "coins", wallet: "wallet", volume: "volume-2", mute: "volume-x", eye: "eye", comment: "message-circle", gift: "gift",
  heart: "heart", meal: "utensils", food: "utensils-crossed", soup: "soup", medal: "medal", award: "award", trophy: "trophy",
  pin: "map-pin", map: "map", compass: "compass", footprints: "footprints", luggage: "luggage", book: "book-open", scroll: "scroll-text",
  notebook: "notebook-pen", sparkles: "sparkles", lock: "lock", unlock: "lock-open", ship: "ship", anchor: "anchor", bag: "shopping-bag",
  flag: "flag", race: "flag-triangle-right", flame: "flame", bath: "bath", mountain: "mountain-snow", trees: "trees", megaphone: "megaphone",
  fog: "cloud-fog", bed: "bed-double", hotel: "hotel", landmark: "landmark", camera: "camera", fish: "fish", store: "store", star: "star",
  clock: "clock", sun: "sun", sunrise: "sunrise", sunset: "sunset", moon: "moon", ruler: "ruler", chart: "chart-column", info: "info",
  help: "circle-question-mark", check: "check", close: "x", next: "chevron-right", back: "chevron-left", users: "users", user: "user", home: "house",
  calendar: "calendar-days", wind: "wind", droplet: "droplets", tent: "tent", phone: "smartphone", send: "send", bookmark: "bookmark",
  bell: "bell", search: "search", settings: "settings", leaf: "leaf", sprout: "sprout", hand: "hand", paw: "paw-print", shell: "shell",
  waves: "waves-horizontal", umbrella: "umbrella", ticket: "ticket", target: "target", zap: "zap", shield: "shield", swords: "swords", package: "package",
  cart: "shopping-cart", tag: "tag", palette: "palette", shirt: "shirt", film: "film", mail: "mail", play: "play", pause: "pause",
  refresh: "refresh-cw", plus: "plus", hourglass: "hourglass", crown: "crown", gem: "gem", lightbulb: "lightbulb", party: "party-popper", cloud: "cloud", cloudsun: "cloud-sun", walk: "person-standing", snow: "snowflake", turnl: "rotate-ccw", turnr: "rotate-cw", door: "door-open", doorshut: "door-closed", potion: "flask-conical", stairs: "arrow-up-from-line", music: "music", alert: "triangle-alert", feather: "feather", gamepad: "gamepad-2", tower: "castle", expand: "maximize"
};
const out = {};
for (const [k, v] of Object.entries(NAMES)) {
  const f = `${L}/dist/esm/icons/${v}.mjs`;
  if (!fs.existsSync(f)) { console.error("missing", v); continue; }
  const src = fs.readFileSync(f, "utf8");
  const m = src.match(/const __iconNode = (\[[\s\S]*?\]);\n/);
  if (!m) { console.error("parse", v); continue; }
  const nodes = new Function("return " + m[1])();
  out[k] = nodes.map(([tag, attrs]) => "<" + tag + " " + Object.entries(attrs).filter(([a]) => a !== "key").map(([a, b]) => `${a}="${b}"`).join(" ") + "/>").join("");
}
// ゲーム独自の線アイコン（Lucide に無いもの）。同じ 24 の格子・同じ線の太さで描く。
out.dragon = '<path d="M7.2 9.4 4.4 3.2l4.9 3.6"/><path d="M16.8 9.4l2.8-6.2-4.9 3.6"/><path d="M6.2 10.4c0-2.4 2.6-3.9 5.8-3.9s5.8 1.5 5.8 3.9v3.3c0 3.4-2.6 6.4-5.8 8.1-3.2-1.7-5.8-4.7-5.8-8.1z"/><path d="M8.4 12.1l2 .9"/><path d="M15.6 12.1l-2 .9"/><path d="M10.7 17.3h.01"/><path d="M13.3 17.3h.01"/><path d="M3 12.5l3.2.8"/><path d="M21 12.5l-3.2.8"/>';
const js = `// =========================================================================
// ui_icons.js — ゲーム全体のアイコン一式（自動生成：tools/build_icons.mjs。手で書き換えない）
// =========================================================================
// 2026-12-06・ユーザー「絵文字を使っている安っぽいところを洗い出して、しっかり製作する」（docs/CHEAP_DESIGN_AUDIT_20261206.md）。
//   線の太さ・大きさ・色を全画面でそろえるため、操作と状態の記号はこの一式から出す（投稿本文やキャラの発言の絵文字はそのまま）。
//   gi("coin") → <svg class="gi gi-coin">…</svg>（色は currentColor＝親の文字色。大きさは .gi の CSS）。
//   giCoin()/giRank() はゲーム独自の印（金貨・勲章）。
// 線アイコンの出典：Lucide（https://lucide.dev）ISC License — Copyright (c) Lucide Contributors / Cole Bemis（Feather）。
// =========================================================================
const GI_PATHS = ${JSON.stringify(out, null, 0).replace(/","/g, '",\n  "')};
function gi(name, cls) {
  const p = GI_PATHS[name]; if (!p) return "";
  return '<svg class="gi gi-' + name + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
}
// ゲーム独自の金貨（竜の鱗を刻んだ金色の硬貨）
let _giSeq = 0;
function giCoin(cls) {
  const id = "gi-cg" + (++_giSeq);
  return '<svg class="gi gi-goldcoin' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="' + id + '" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff4c2"/><stop offset=".45" stop-color="#f2c14e"/><stop offset="1" stop-color="#a8701c"/></radialGradient></defs>' +
    '<circle cx="12" cy="12" r="10.5" fill="url(#' + id + ')" stroke="#7a4e12" stroke-width="1"/><circle cx="12" cy="12" r="7.6" fill="none" stroke="#8a5a16" stroke-width=".9" opacity=".75"/>' +
    '<path d="M8.4 13.6c1.2-3.6 3.4-5.4 7.2-5.6-1 1.1-1.5 2.2-1.6 3.5 1-.3 1.9-.2 2.6.3-1.6.4-2.8 1.3-3.6 2.6-.9 1.4-2.4 2-4.6 1.7z" fill="#8a5a16" opacity=".85"/></svg>';
}
// ゲーム独自のランク章（星をいだく盾）
function giRank(cls) {
  const id = "gi-rg" + (++_giSeq);
  return '<svg class="gi gi-rankbadge' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a0"/><stop offset="1" stop-color="#c98a24"/></linearGradient></defs>' +
    '<path d="M12 1.8 20.2 5v6.2c0 5-3.5 8.9-8.2 11-4.7-2.1-8.2-6-8.2-11V5z" fill="url(#' + id + ')" stroke="#7a4e12" stroke-width="1"/>' +
    '<path d="m12 6.6 1.6 3.3 3.6.5-2.6 2.5.6 3.6L12 14.8l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#fff8de" stroke="#8a5a16" stroke-width=".7"/></svg>';
}
`;
fs.writeFileSync("js/ui_icons.js", js);
console.log("icons:", Object.keys(out).length);
