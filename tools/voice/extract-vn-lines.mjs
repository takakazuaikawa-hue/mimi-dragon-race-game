// 立ち絵つき会話（Dialogue.play に渡る台本）から、声を付ける台詞を抜き出して台帳にする。
// 使い方: node tools/voice/extract-vn-lines.mjs [出力.json]
// ・本文が文字列そのものの行だけ（コイン額などを差し込む行は声なし＝画面だけ）。
// ・key は「話者/ファイル_文の短い指紋」。文が変われば key も変わる＝作り直しの対象になる。
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "../..");
const FILES = ["data_dialogue.js","first_flight.js","event_registry.js","epilogue_engine.js","shingan_race.js","ui_konron_map.js",
  "meals.js","ui_render.js","data_ending.js","ui_scout.js","ui_kiko.js","data_races.js","poro.js"];
const VOICE = { mimi:"mimi", sake:"sake", sake_udada:"sake", narrator:"narrator", mizu:"mizu", sumika:"sumika",
  makura:"makura", celestia:"celestia", stranger:"celestia" };
const STR = String.raw`"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'`;
const pats = [
  new RegExp(String.raw`\{\s*s:\s*["'](\w+)["'][^{}]*?\bt:\s*(?:${STR})\s*(?=[,}])`, "g"),
  new RegExp(String.raw`\[\s*["'](\w+)["']\s*,\s*(?:${STR})\s*(?=[,\]])`, "g"),
  new RegExp(String.raw`\bL\(\s*["'](\w+)["']\s*,\s*(?:${STR})\s*(?=[,)])`, "g"),
  // event_registry.js：{ type, speaker: "x", expr, text: "…" }
  new RegExp(String.raw`\bspeaker:\s*["'](\w+)["'][^{}]*?\btext:\s*(?:${STR})\s*(?=[,}])`, "g"),
  // meals.js：食べた時のミミの反応
  new RegExp(String.raw`\b(react):\s*(?:${STR})\s*(?=[,}])`, "g"),
];
// data_dialogue.js の着替え反応（衣装ID: "ミミの一言"）
function outfitHits(src) {
  const a = src.indexOf("OUTFIT: {"); if (a < 0) return [];
  const b = src.indexOf("\n    },", a); const body = src.slice(a, b);
  return [...body.matchAll(new RegExp(String.raw`^\s*(\w+):\s*(?:${STR})`, "gm"))]
    .map(m => ({ i: a + m.index, s: "mimi", t: m[2] ?? m[3] ?? "" }));
}
const unesc = s => s.replace(/\\n/g, "").replace(/\\(.)/g, "$1");
export function normText(t) { return String(t).replace(/\{w:\d+\}/g, "").replace(/<[^>]+>/g, "").replace(/[\s「」『』]/g, ""); }
const out = [], seen = new Set();
for (const f of FILES) {
  const p = path.join(ROOT, "js", f); if (!fs.existsSync(p)) continue;
  const src = fs.readFileSync(p, "utf8"); const stem = f.replace(/\.js$/, "");
  const hits = [];
  for (const re of pats) for (const m of src.matchAll(re)) hits.push({ i: m.index, s: m[1] === "react" ? "mimi" : m[1], t: unesc(m[2] ?? m[3] ?? "") });
  if (f === "data_dialogue.js") hits.push(...outfitHits(src).map(h => ({ ...h, t: unesc(h.t) })));
  hits.sort((a, b) => a.i - b.i);
  for (const h of hits) {
    const voice = VOICE[h.s]; if (!voice || !h.t || !/[ぁ-んァ-ヶ一-龠]/.test(h.t)) continue;
    const id = `${voice}|${normText(h.t)}`; if (seen.has(id)) continue; seen.add(id);
    const hash = crypto.createHash("sha1").update(normText(h.t)).digest("hex").slice(0, 8);
    const line = src.slice(0, h.i).split("\n").length;
    // 表情：その行のオブジェクト／配列の中（次の } か ] まで）から拾う
    const near = src.slice(h.i, h.i + 600).replace(/^([^}\]]*[}\]])[\s\S]*$/, "$1");
    const em = near.match(/\b(?:e|expr):\s*["'](\w+)["']/) || near.match(/,\s*["'](default|smile|happy|panic|think|serious|sad)["']\s*\]$/);
    out.push({ id: out.length + 1, voice, speaker: h.s, key: `${stem}_${hash}`, text: h.t.replace(/\{w:\d+\}/g, ""),
      expr: em ? em[1] : "", tts: "", emo: "", src: `js/${f}:${line}` });
  }
}
const dst = process.argv[2] || path.join(ROOT, "tools/voice/vn_lines.json");
fs.writeFileSync(dst, JSON.stringify(out, null, 1));
const by = {}; for (const r of out) { by[r.voice] = (by[r.voice] || 0) + 1; }
const bf = {}; for (const r of out) { const k = r.src.split(":")[0]; bf[k] = (bf[k] || 0) + 1; }
console.log(out.length, "行", JSON.stringify(by)); console.log(JSON.stringify(bf));
