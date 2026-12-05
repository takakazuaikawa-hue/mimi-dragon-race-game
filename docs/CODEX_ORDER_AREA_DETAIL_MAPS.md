# CODEX_ORDER — 崑崙島 エリアの「詳細地図」9枚（生成と位置の記録：Codex／2026-12-05）

> 契約：**納品＝画像9枚＋位置データ1ファイルのみ。ほかのゲームのファイルは読むだけ（変更禁止）。commit・push しない。**
> ⚠️ `images/dragons/` には触れない。迷ったらスキップして報告に書く。音は出さない。
> 結線（表示のコード）はこちらで済ませてある（`js/island_tour.js` が `KM_AREA_DETAIL` を見つけたら、その地図を使う）。

## なぜ要るのか

おでかけ（`js/ui_konron_map.js`）でエリアを選ぶと、今は**島全体の鳥瞰図（`images/konron/island_map.webp`）を寄せて拡大**し、
その上にスポットを点で置いている。ところが市街は27か所もあるのに、拡大すると絵がぼやけ、点の位置に描かれた建物が無い。
ユーザーの言葉：「地図の詳細もそうだけど**詳細の地図も必要**」。
＝**エリアごとに、そのエリアだけを描いた詳しい観光地図**が要る。どの店がどの通りのどこにあるか、
滝からどう道が分かれるか、が絵で読めて、「いまここ」を置いたときに場所がはっきりわかるもの。

## 作るもの（9枚）

保存先：`images/konron/areamap/<エリアid>.webp`（横 1600px × 縦 1000px＝16:10、品質 82 前後、1枚 500KB 以下を目安）

| id | エリア名 | 入れるスポット（`KONRON_AREAS` の spots と同じ） |
|---|---|---|
| city | 港町・市街 | 27か所（下の注意を読む） |
| falls | ルミナ瀑布 | lumina, lodge, ryujin_falls, tanada |
| race | 聖龍レース場 | racecourse, tanryu, oshigoods, jogai, ennichi, yokukatown, amazake_chaya, backlot（rg_* の8走路は島じゅうに散っているので、この地図には描かない＝位置データにも入れない） |
| sanctum | 竜舎林・ダコン湖 | ryusha, ryu_mizunomi, yakuso_sato, dakon |
| onsen | ウロコトロ温泉郷 | uroko, jigoku_mushi, ashiyu_dori, hoshizora |
| cliff | キビシス崖線 | kibishis, kazami_yagura, tsubasa_dana, hoshimi, hoshikuzu |
| beach | 南岸ビーチ | sena, bangara, mango, shiranami, tsukikage, tsubo_roji |
| fishing | ホシウオ村 | hoshiuo, ryoshimeshi, quaybar, suijo_ichi |
| okuchi | 奥地・霧の彼方 | dadake, susufuka, rondo, gwaruga, kyokai（霧で半分隠れた遠景の地図。道は霧で途切れる） |

各スポットの中身（名前・何が撮れるか・ひとこと）は `js/ui_konron_map.js` の `KONRON_SPOTS`、
見どころ・名物は `js/konron_content.js` を読む。**絵の中の建物・地形は、そのスポットの説明に合わせて描く**
（例：霧港＝提灯と漁船と干物の並ぶ桟橋、モール＝熱帯の大屋根、溶岩焼きステーキ＝竜のかまど、ルミナの棚田＝滝の下の斜面の段々の田）。

## 画風（必ずそろえる）

- 島の鳥瞰図 `images/konron/island_map.webp` と、各エリアの絵 `images/konron/area_<id>.webp` をまず見る。
  **同じ島の、同じ地形を、もっと寄って描いた**観光ジオラマ地図にする（斜め上からの俯瞰・実写寄りの3Dジオラマ調・夕方の柔らかい光）。
- 方位：島の鳥瞰図と同じ向き（上＝北＝火山の側）。市街なら「西＝海・東＝火山とレース場の方向」になる。
- **文字・ラベル・ピン・矢印を絵に描かない**（地名や現在地はゲームが上に重ねる）。
- 道（石畳の通り・山道・木道）は**はっきり見える太さ**で描き、スポット同士がどの道でつながるかが読めるように。
- 人物はシルエット程度。竜は小さく遠景に（特定の竜を描かない）。
- 世界観：霧の火山島。アレドラウ山は**尖った峰**で山頂に火口湖は無い（湖はカルデラの底のダコン湖）。竜と亜人のリゾート。
- 市街：城壁の港町。湾（ミストラ湾）・漁港（霧港）・大通り（大翼通り＝港からレース場へ）・右翼通り（行政街）・左翼（大学研究街）・
  路地の屋台街・屋上ラウンジやプールのある湾岸ホテル群・高台の喫茶など。**27か所が重ならずに置ける広さで描く**
  （隠し：ura_bistro＝路地裏ビストロの奥の扉、neko_tsuji＝夕陽の路地の辻。目立たせず、ふつうの路地として描けばよい）。
  ushiome_dora は湾の入口の霧（地図の西の端の海）。

## 位置データ（必須）

`js/data_area_maps.js` を1つ作る。**できあがった絵を自分で見て**、各スポットの建物・地形の中心を % で記録する。

```js
// data_area_maps.js — エリアの詳細地図（images/konron/areamap/）と、絵の上のスポット位置（%）。表示専用。
const KM_AREA_DETAIL = {
  city: { img: "images/konron/areamap/city.webp", pos: { mistra: [12, 60], kirimina: [30, 66], /* …27か所すべて */ } },
  falls: { img: "images/konron/areamap/falls.webp", pos: { lumina: [50, 40], /* … */ } },
  // …9エリア
};
```

- `[x, y]` は絵の左上を 0,0、右下を 100,100 とした %。小数1桁まで。
- 点どうしは **最低 6%（x と y の距離）離す**（スマホで指で押せるように）。端から 5% 以内には置かない。
- 表に挙げたスポットは**すべて**入れる。描けなかったエリアは項目ごと入れない（コード側は島の鳥瞰図の拡大に落ちる）。
- node で `new Function(ファイルの中身 + "; return KM_AREA_DETAIL;")()` が通ること、全スポットがそろっていることを確かめる。

## 検品（自分でやる）

1. 9枚を並べて、画風と光がそろっているか。島の鳥瞰図・`area_<id>.webp` と同じ土地に見えるか。
2. 絵の上に位置データの点を重ねた確認用の画像を `docs/areamap_check/<id>.png` に書き出し、点が建物・地形の上に乗っているか目で確かめる。
3. 文字が描き込まれていないか。

## 報告（`docs/CODEX_REPORT_AREA_DETAIL_MAPS.md`）

作った枚数／スキップしたエリアと理由／画風で迷った点／確認用画像の場所。台詞や長い説明は要らない。
