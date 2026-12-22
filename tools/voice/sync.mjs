// 台本が変わった時の声の差し替えを一本で回す（ミミのドラゴンレース紀行）。
// 使い方: node tools/voice/sync.mjs [--prune]
//  1) 台本から声の付く台詞を抜き直す（extract-vn-lines.mjs）
//  2) 気持ちの表（emo/*.json）と読みの辞書（readings.json）を当てる（apply-emo.mjs）
//  3) 一覧を書き出す
//     tools/voice/todo_emo.json   … 気持ちがまだ無い新しい台詞（EMO_BRIEF.md に沿って emo/*.json に足す）
//     tools/voice/todo_gen.json   … 作る／作り直す台詞（声が無い・読ませる文が前回と違う）
//     使われなくなった声（台本から消えた・文が変わった）… --prune で voice/ から消す
//  4) voice/manifest.json を作り直す（できている声だけが鳴る。文を変えた行は作り直すまで無音＝画面だけ）
// 生成は Irodori-TTS 側で: bash dragon/gen_todo.sh（todo_gen.json を1本ずつ作り、速さを合わせて voice/ に置く）
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { execFileSync } from "node:child_process";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "../..");
const T = p => path.join(ROOT, "tools/voice", p);
const run = f => console.log(execFileSync(process.execPath, [T(f)], { cwd: ROOT }).toString().split("\n")[0]);
run("extract-vn-lines.mjs"); run("apply-emo.mjs");
const rows = JSON.parse(fs.readFileSync(T("vn_lines_e.json"), "utf8"));
const man = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "voice/manifest.json"), "utf8")); } catch { return { lines: {} }; } })();
const h = s => crypto.createHash("sha1").update(s).digest("hex").slice(0, 10);
const noEmo = rows.filter(r => !r.emo), todo = [];
for (const r of rows) {
  if (!r.emo) continue;
  const f = path.join(ROOT, "voice", r.voice, r.key + ".m4a"), say = r.tts || r.text, old = man.lines[r.id];
  if (!fs.existsSync(f)) todo.push({ ...r, why: "新しい" });
  else if (old && old.say && old.say !== h(say) && old.say !== h(say.replace(/​/g, ""))) todo.push({ ...r, why: "読み直し" });
}
fs.writeFileSync(T("todo_emo.json"), JSON.stringify(noEmo, null, 1));
fs.writeFileSync(T("todo_gen.json"), JSON.stringify(todo, null, 1));
const live = new Set(rows.map(r => r.id)), orphan = [];
for (const v of fs.existsSync(path.join(ROOT, "voice")) ? fs.readdirSync(path.join(ROOT, "voice")) : []) {
  const d = path.join(ROOT, "voice", v); if (!fs.statSync(d).isDirectory()) continue;
  for (const f of fs.readdirSync(d)) if (f.endsWith(".m4a") && !live.has(`${v}/${f.slice(0, -4)}`)) orphan.push(path.join(d, f));
}
if (process.argv.includes("--prune")) orphan.forEach(f => fs.unlinkSync(f));
console.log(`気持ちが無い ${noEmo.length}／作る ${todo.filter(t => t.why === "新しい").length}・読み直し ${todo.filter(t => t.why === "読み直し").length}／使われない声 ${orphan.length}${process.argv.includes("--prune") ? "（消した）" : "（--prune で消す）"}`);
run("make-manifest.mjs");
