// 台帳と出来上がった m4a から voice/manifest.json を作る（js/voice.js が引く）。
// 使い方: node tools/voice/make-manifest.mjs [台帳.json ...]   （省略時 tools/voice/vn_lines.json）
// ・voice/<声>/<キー>.m4a がある行だけ載せる＝作り終えた分から順に鳴るようになる。
// ・長さ（秒）は ffprobe で測る（無ければ 0＝BGMを下げる長さは既定の2秒）。
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import crypto from "node:crypto";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "../..");
const norm = t => String(t).replace(/\{w:\d+\}/g, "").replace(/<[^>]+>/g, "").replace(/[\s「」『』]/g, "");
const ledgers = process.argv.slice(2); if (!ledgers.length) ledgers.push(path.join(ROOT, "tools/voice/vn_lines_e.json"));
const h = s => crypto.createHash("sha1").update(s).digest("hex").slice(0, 10);
const old = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "voice/manifest.json"), "utf8")); } catch { return { lines: {} }; } })();
function dur(file, k) {
  const st = fs.statSync(file);
  const o = old.lines[k]; if (o && o.size === st.size) return o.dur;
  try { return +(+execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim()).toFixed(2); }
  catch { return 0; }
}
const lines = {}, byText = {}; let miss = 0;
for (const L of ledgers) for (const r of JSON.parse(fs.readFileSync(L, "utf8"))) {
  const k = `${r.voice}/${r.key}`, f = path.join(ROOT, "voice", r.voice, r.key + ".m4a");
  if (!fs.existsSync(f)) { miss++; continue; }
  // say＝作った時の読ませる文の指紋（sync.mjs が「読み直し」を見分ける。前回の値を引き継ぎ、無ければ今の文）
  const o = old.lines[k], st = fs.statSync(f);
  lines[k] = { dur: dur(f, k), size: st.size, say: (o && o.size === st.size && o.say) || h(r.tts || r.text) };
  byText[`${r.voice}|${norm(r.text)}`] = k;
}
fs.mkdirSync(path.join(ROOT, "voice"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "voice/manifest.json"), JSON.stringify({ credit: "Irodori-TTS (MIT License, Aratako)", lines, byText }));
console.log(`載せた ${Object.keys(lines).length} 本／未作成 ${miss} 本`);
