# 会話の声（Irodori-TTS）— 台本が変わった時の差し替え手順

台本はこれからも変わる前提。**文を変えた行は自動で無音（画面だけ）になる**ので、壊れることはない。直したい時に下を回す。

## いつもの流れ
1. ゲーム側：`node tools/voice/sync.mjs`
   - 台本から台詞を抜き直し、気持ちの表（`emo/*.json`）と読みの辞書（`readings.json`）を当てる
   - `todo_emo.json`＝気持ちがまだ無い新しい台詞 → `EMO_BRIEF.md` に沿って `emo/*.json` に1行ずつ足し、もう一度 sync
   - `todo_gen.json`＝作る台詞（声が無い・読ませる文が前回と違う）
   - 使われなくなった声は `--prune` で消す
2. 生成側（`C:\Users\takakazu\tools\Irodori-TTS`）：`bash dragon/gen_todo.sh`
   - 1本ずつ作る（約4GB・1本5〜10分。空き2GB未満なら待つ。2つ同時に動かさない）
   - 会話の速さに合わせて `voice/<声>/<キー>.m4a` に置き、`voice/manifest.json` を作り直す
3. 消音のまま確かめる（`Voice.silentTest=true` と `Voice._debug().curKey`）→ コミット

## 読み違いを見つけたら
- 字の読みの問題（例「丼」→どんぶ）：`readings.json` に「字: 読み」を足す → sync で該当行が「読み直し」に入る
- その行だけの問題（例「おい、ミミ」→ミミミ）：`emo/*.json` のその行の読ませる文（2つ目）を直す → sync
- 画面の文は変えない（声は画面の文で引くので、読ませる文だけ直す）

## 声の固定（変えると全員作り直し）
生成側 `dragon/voices.json`（説明・手本 wav・seed）。ミミA／サケB／ミズB／スミカA／マクラA／ナレーターB／セレスティアG（2026-11-29 決定）。
