// tools/voice/emo/*.json（{"<声>/<キー>": ["場面と気持ち","読ませる文"]}）を台帳に書き込み、生成用の台帳を作る。
// 使い方: node tools/voice/apply-emo.mjs [出力.json]   （既定 tools/voice/vn_lines_e.json）
import fs from "node:fs"; import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "../..");
const rows = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/voice/vn_lines.json"), "utf8"));
const map = {}; const dir = path.join(ROOT, "tools/voice/emo");
for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".json"))) Object.assign(map, JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
// 読み違いの辞書（tools/voice/readings.json）を読ませる文に当てる
const READ = (() => { try { return Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, "tools/voice/readings.json"), "utf8"))).filter(([k]) => !k.startsWith("_")); } catch { return []; } })();
const applyRead = t => READ.reduce((a, [k, v]) => a.split(k).join(v), t);
const strip = s => s.replace(/\p{Extended_Pictographic}|‍|️|​/gu, "").replace(/[\s　♪]/g, "");
const missing = [], drift = [];
for (const r of rows) {
  r.id = `${r.voice}/${r.key}`;
  const m = map[r.id]; if (!m) { missing.push(r.id); continue; }
  r.emo = m[0]; r.tts = m[1] || "";
  { const base = r.tts || r.text, fixed = applyRead(base); if (fixed !== base) r.tts = fixed; }
  if (r.tts && strip(r.tts) !== strip(r.text)) drift.push(`${r.id}\n   画面:${r.text}\n   読む:${r.tts}`);
}
const out = process.argv[2] || path.join(ROOT, "tools/voice/vn_lines_e.json");
fs.writeFileSync(out, JSON.stringify(rows, null, 1));
console.log(`${rows.length} 行／気持ち無し ${missing.length}／読み下しで画面と違う ${drift.length}`);
if (missing.length) console.log(missing.join("\n"));
console.log(drift.join("\n"));
