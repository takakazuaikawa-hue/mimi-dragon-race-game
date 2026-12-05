# CODEX_ORDER — 島あそびの絵：顔なじみの立ち絵9枚＋おみやげの品の絵42枚（Codex・2026-12-06）

> 契約：**納品＝画像と対応表1つだけ。ゲームのファイルは読むだけ。commit・push しない。音を出さない。**
> ⚠️ `images/dragons/` には触れない。迷ったらスキップして報告。結線（表示のコード）は Claude 側でやる。

## なぜ要るのか
ユーザー：「文字だけの説明や体験に終始するとプレイヤーは飽きるので、しっかり動きや絵のあるものにしてね。リッチなコンテンツであることを示せるように。」
島あそびの「島の顔なじみ」（`js/island_play_residents.js`）は島民が喋る時に立ち絵が無く、舞台の左が空く。
「おみやげ棚」（`js/island_play_omiyage.js`）は品が絵文字で、棚が寂しい。

## A. 顔なじみの立ち絵 9枚
- 保存：`images/cast/resident/<id>.webp`（縦長・背景透過・高さ 1200px 前後・1枚 350KB 以下）
- 人物は `js/island_play_residents.js` の `RESIDENTS`（id / name / role / kin / 台詞）を読んで、その人柄に合わせる：
  fusa（干物売りのおばあさん・猫の獣人）／touma（山小屋の若い番人・鹿角の山人）／kota（旗振りの少年・犬耳の獣人）／
  yomogi（薬草摘み・耳の長い森人）／genji（番台の竜人）／shion（風見番・鳥人）／chako（貝拾いの子）／isari（網元・熊の獣人）／tsuzuri（丘の語り部・巻き角の老人）
- 画風：既存の立ち絵 `images/cast/stand/*.webp`（サケ・ミズ・スミカ・マクラ・セレスティア）と、ミミ `images/cast/mimi/mimi_*_default.webp` を見て、**同じアニメ調の塗り・線・頭身**にそろえる。
  全身〜膝上、正面やや斜め、自然な立ちポーズ、その人の仕事の小物（干物の籠・旗・薬草の籠・番台の手ぬぐい・吹き流し・貝の袋・網・巻物）。文字を描かない。
- 透過は手元の python（Pillow）で背景を抜いてよい（縁のにじみに注意）。

## B. おみやげの品の絵 42枚
- 保存：`images/konron/omiyage/<品id>.webp`（正方形 384px・背景透過・1枚 60KB 以下）
- 品は `js/island_play_omiyage.js` の台帳（品 id・名前・説明・置いてあるスポット）を読む。説明どおりの物を、**棚に置いた小物の写真風（柔らかい影・少し上から）**で、42枚の画風と光をそろえる。文字を描かない。

## 対応表
`docs/CODEX_ISLAND_PLAY_ART.json` に `{ "residents": {"fusa": "images/cast/resident/fusa.webp", …}, "omiyage": {"<品id>": "images/konron/omiyage/<品id>.webp", …} }`。作れなかった物は入れない。

## 検品
並べた一覧画像を `docs/island_play_art_check/residents.png`・`omiyage.png` に書き出して、画風がそろっているか・透過の縁・文字の混入を目で確かめる。報告は `docs/CODEX_REPORT_ISLAND_PLAY_ART.md`（作った数・スキップ・迷った点）。
