// 声を作る前に、読み違えそうな言葉を洗い出す（新しい台本が来た時用）。
// 使い方: node tools/voice/words.mjs          … これから作る台詞（todo_gen.json）だけ
//         node tools/voice/words.mjs --all    … 全部の台詞（vn_lines_e.json）
// 出力: 漢字の言葉（2字以上の連なり・1字でも訓読みが割れやすい字）を、出てくる回数の多い順に、台詞の例つきで並べる。
//       readings.json に入っている言葉は外す。
// 見方: 地名・竜や人の名前・作中の言葉・読みが2通り以上ある字（風＝かぜ／ふう、紀行＝きこう 等）を拾い、
//       怪しいものを readings.json に「字: 読み（ひらがな）」で足してから sync → 声を作る。
//       2026-12 に見つかった読み違い：紀行→きゆき、風→かざ、丼→どんぶ（いずれも辞書で直した）。
import fs from "node:fs"; import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "../..");
const T = p => path.join(ROOT, "tools/voice", p);
const all = process.argv.includes("--all");
const rows = JSON.parse(fs.readFileSync(T(all ? "vn_lines_e.json" : "todo_gen.json"), "utf8"));
if (!rows.length) { console.log("作る台詞なし（--all で全部の台詞を見る）"); process.exit(0); }
const known = Object.keys(JSON.parse(fs.readFileSync(T("readings.json"), "utf8"))).filter(k => !k.startsWith("_"));
// 1字でも読みが割れやすい字（文脈で読みが変わる・音声合成が誤りやすい）
const RISKY1 = new Set("風空方間上下生行日月何今後前中人分明重開角頭色辛".split(""));
const words = new Map();
for (const r of rows) {
  const t = r.text;
  for (const m of t.matchAll(/[一-鿿々〆]+/g)) {
    const w = m[0];
    if (w.length < 2 && !RISKY1.has(w)) continue;
    if (known.some(k => k.includes(w) || w.includes(k))) continue;
    const e = words.get(w) || { n: 0, ex: [] }; e.n++;
    if (e.ex.length < 2) e.ex.push(`${r.id}: ${t.slice(Math.max(0, m.index - 8), m.index + w.length + 8)}`);
    words.set(w, e);
  }
}
const list = [...words].sort((a, b) => b[1].n - a[1].n || b[0].length - a[0].length);
console.log(`${rows.length} 行から ${list.length} 語（辞書にあるものは除く）`);
for (const [w, e] of list) console.log(`${String(e.n).padStart(3)}  ${w}\n       ${e.ex.join("\n       ")}`);
