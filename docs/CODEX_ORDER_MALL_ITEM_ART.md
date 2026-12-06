# CODEX_ORDER — モールの冒険の売り場の品 49品の絵（Codex・2026-12-06）

> 契約：**納品＝画像と対応表と報告だけ。ゲームのファイルは読むだけ。commit・push しない。音を出さない。**

## なぜ要るのか
ユーザー：「全編から絵文字を使っている安っぽいところも洗い出して、しっかり製作する」。
モールの冒険（`js/mall_rpg.js` の `RPG_SHOPS` と `RPG_SHOP_TOWER`）の売り場の品が、絵文字（👒🩴🐚…）のまま並んでいる。

## 作るもの
- 保存：`images/rpg/items/<品id>.webp`（正方形 384px・背景透過・1枚 60KB 以下）
- 品は `RPG_SHOPS`・`RPG_SHOP_TOWER` の全部（id・n＝名前・cat＝分類）。49品。
- 画風：**おみやげ棚の絵 `images/konron/omiyage/*.webp` とそろえる**（棚に置いた小物の写真風・柔らかい影・少し上から・文字を描かない）。
  名前どおりの物を描く（例：b_hat＝むぎわら帽子、l_bag＝高級バッグ「リューカ」＝架空の高級ブランドのハンドバッグ、ロゴや実在ブランドの意匠は描かない、d_towel＝タオルのギフト箱）。

## 対応表と検品
- `docs/CODEX_MALL_ITEM_ART.json` に `{ "<品id>": "images/rpg/items/<品id>.webp", … }`。作れなかった品は入れない。1枚できるごとに書き足す。
- 一覧画像 `docs/mall_item_art_check/items.png` で画風・透過の縁・文字の混入を目で確かめる。報告は `docs/CODEX_REPORT_MALL_ITEM_ART.md`（作った数・スキップ）。
