# CLAUDE.md — ミミのドラゴンレース紀行 開発ガイド

ブラウザ竜レース予想ゲーム（GitHub Pages配信・純Vanilla JS/CSS/HTML・ビルド無し）。
本番: https://takakazuaikawa-hue.github.io/mimi-dragon-race-game/

## 絶対ルール（最重要・違反禁止）
1. **レースの数値は変更禁止**：着順・オッズ・配当・抽選/賭けの計算（race_engine.js / odds_engine.js / betting_engine.js）。新機能は表示専用・コスメ・メタ進行のみ。
2. **mainへのpush＝即デプロイ**（Pagesがmain直配信・Actions自動・約1分）。壊れたコードをpushしない。
3. **CSS/JSを変更したら index.html の `?v=YYYYMMDDx` を全箇所一括更新**してから同時にコミット（スマホキャッシュ対策。例: `?v=20260612a` → `?v=20260613a` に置換）。
4. classicスクリプト構成：トップレベル `const/function` はファイル間で参照可（windowには載らない）。`<script>` の追加は index.html に列挙。

## 並行作業の鉄則（PC側 plumbing × クラウド側を同時に進める）
開発は2系統並行：**PC側**＝変更ファイルだけ git plumbing で部分push（`js/mall_rpg.js`等は触らない）／**クラウド側(GitHub)**＝モール戦闘等を直接コミット。先祖返り事故を防ぐ：
- **出す前に必ず `origin/main` を取り込む**。マージ/競合解消で**相手の変更を消さない**（PC発＝`js/poro*.js`・`js/ui_render.js`・`js/dialogue*`・ポロ立ち絵／クラウド発＝`js/mall_rpg.js`・`style.css`の戦闘CSS）。乗せる前に `git diff --name-only <自分の前回> origin/main -- <該当file>` で相手の変更有無を確認。
- `index.html` の `?v=` は**「今ライブの版数の次」**へ前方更新（自分の系列で決めない・後退/重複させない）。`git show origin/main:index.html | grep -oE '\?v=20[0-9]{6}[a-z]'` で今を確認。

## ホーム背景の規格
背景を追加/差し替える時は **`docs/HOME_BG_SPEC.md`** に従う（床の接地ライン=上端74%・火山は右1/3・中央±22%は抜く・実写調・昼夜2枚で `images/homebg/<id>_{day,night}.webp`→`HOME_BGS`に1行）。

## 数値・報酬・オンボーディングの憲法
**`docs/GAME_DESIGN_NUMBERS.md` を必ず読む**（1通貨1役割／📦今回の獲得への集約／？ボタン・🆕既読の3点セット／PC=470px固定フレーム）。新しい数値や報酬を足すときはそのチェックリストに従う。

## ファイル構成（要点）
- `index.html` / `style.css`（全画面共通・約3700行）
- `js/ui_render.js` … 全画面のUI描画（最大ファイル）。ホーム=TikTokライブ風（`renderHome`・接頭辞 `hl-`）
- `js/race_canvas.js` … レース描画（canvas）。リグ竜の色替え＝`_rcRigPartImg`（filter非対応端末はピクセル処理に自動フォールバック）
- `js/mall_rpg.js` … ミニゲーム「巨大モール大冒険」（一人称ダンジョン＋戦闘＋ショッピング・完全表示メタ・コイン非干渉。着替え画面から起動）
- `js/dialogue.js`+`js/data_dialogue.js` … 立ち絵会話システム／`js/event_registry.js` … 全セリフ台帳（足す/消すだけで反映）
- `js/data_assets.js` … 衣装19種（OUTFITS）。立ち絵= `images/cast/mimi/mimi_{outfit}_{default|smile|happy|panic}.webp`
- `js/state.js` … セーブ（localStorage）。`js/sfx.js`（合成SE）/`js/bgm.js`（レースBGM・RACE_BGM_TRACKSに手動列挙）
- `live2d/` … 自作Live2D風ツール＋ランタイム（L2_RIG/L2_PLY）。ホームのマスコット/レース竜が使用

## ホーム（TikTokライブ風）の約束
- **ミミの顔（立ち絵の中央上部）をUIで隠さない**。吹き出しは左・顔より下。
- ホームでVN立ち絵（Dialogue.play）を出さない（大立ち絵と二重になる）。
- ホームの演出タイマーは必ず `window._hlTimers` に登録し `state.ui.screen!=="home"` ガードを付ける。
- `body.home-mode` / `body.title-mode` は position:fixed（スクロール禁止の全画面）。safe-area余白は入れない（全画面没入を優先・ユーザー確認済み）。

## セレスティアの人物設定

セレスティアを扱う時は、先に[セレスティア・ブラックメテオ 人物設定原典](docs/CELESTIA.md)を通読する。人物、神眼、台詞、終章の決着、演技、原画は同書を唯一の正本とする。引き継ぎ書の旧案や実装途中の台詞と食い違う場合も同書を優先する。

## ミミの始まりと初戦までの流れ
- **ミミは貧乏で、行き倒れ同然に島へ流れ着いた。理由は語らない**（作り足さない）。
- 開始→流れ着いた港→門前でサケの一杯→初戦、は一本道。初戦の出走表は一着選びだけに絞り、ほかの券種・相談・見比べは二戦目から。詳細は[第一話からの出会い](docs/CHARACTER_MEETINGS.md)。

- **最初の十数戦で何をすると何が起きるか、場所を選ぶ画面に何をどの順で並べるかは、[プレイヤーの道のり](docs/PLAYER_JOURNEY.md)が正本**。知らせは一戦にひとつ、話と話の間は４戦、出会う前の人の名前と頼みごとを出さない。**場所と機能は「課題を乗り越えて開く」**（同書 1〜9節の計画。資産額や戦数だけの鍵を新しく作らない。公開中の作りは10節）。**本編は「第○章 第○話」の二段**＝章は出会いから始まる大きな到達点、話はその中の一場面。五つの章と終章。**作品の軸は全章で一本**（自分の目で竜を見て、選び、書き、島で暮らす）。章をジャンルで分けない。どの章にも始まり・山場・結末を置く。新しい遊びを足す前に、同書7節で今ある遊びの置き場所を見る。序盤の出来事や選択肢を足す前に、先にこの表を直す。
- **初めて開く機能は人物の場面から始める**（紀行＝`playKikoIntro`、暮らし・食事・図鑑・おでかけ・モール＝`js/first_visits.js`）。導入の会話を整理のために消さない。
- **紀行は、島の外の人が買って読む見聞録**。原稿は編集部へ送る。スマホを持つ前（`broadcastOn()` が偽）は、読者の声＝はがき、あゆみ＝手帖。投稿・フォロワー・`@`名・`#`・Pyogram は第4話でスマホを持ってから。

## キャラクターの声（セリフを書く時）
- **ミミ＝異世界からの来訪者**：世界の仕組みを説明する側にしない（反応・驚き・質問のみ。「〜です/ます」「〜っ！」）
- コース/レースの解説＝サケ・ウダダ（「〜だ/〜しろ」）／オッズ・期待値の分析＝ミズ（「〜わ」「あはん」）／生活・施設＝スミカ（「ミミ様」）
- **ミミの実況は少しずつ上達する**（`js/mimi_caster.js`）。はじめの３戦は観客席で驚きと応援だけ、10戦目までは見たまま、25戦目までは見習い、その先が従来の実況。確認は `node tools/check_mimi_caster.js`。
- セレスティアの声は[人物設定原典 第８章](docs/CELESTIA.md)に従う。

## 検証
- **push前に `node tools/check.mjs`**（依存ゼロ）＝全JSの構文／`index.html`の`?v=`版数の割れ／競合マーカー残存／scriptタグ整合を一括チェック。exit 1で問題あり。
- ローカル: `powershell -File serve.ps1`（port 8766）→ http://localhost:8766/
- コンソールエラー0を維持。スマホ実機はPages本番で確認（反映は版数更新が前提）。
- クラウド環境（Claude Code on Web）はプレビュー実行不可でもよい：構文と整合性を保ち、小さく確実な変更を。
