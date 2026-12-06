# 島めぐり・島あそびの流れの試験（2026-12-07）

- 環境：`node .claude/static_server.js`（PORT=8774）＋ Playwright（Chromium・`--mute-audio`・375×812・isMobile）。ページでは `Sfx.setMuted(true); RaceBgm.setMuted(true)`。
- 新しいセーブ：localStorage を消してからタイトル→ホーム。
- ゲームのファイルは変更していない（読むだけ）。作業用スクリプトとスクショは
  `C:\Users\takakazu\AppData\Local\Temp\claude\3217081c46a75af7\e30fdcdf-cb43-42de-a089-73ef74b93883\scratchpad\flowtest\`（以下 `flowtest\`）。
- 会話は早送りを切った状態（`Dialogue.setFast(0)`）で、プレイヤーと同じく画面タップで送って確かめた。大写しは出てから約1.3秒後にタップ。

## 使った下駄
| 下駄 | 理由 |
|---|---|
| `state.player.wins = 1`（1戦目が外れた回だけ） | 1戦目の結果は回によって当たり外れが変わる。別の回では実際に1戦目で勝って島が開くことも確かめた（`flowtest\04_res_0.png`） |
| `setStoryFlag("_chapter_intro_1", true)` / `("_chapter_intro_2", true)` / `flags["_chapter_read_race_2"] = completedRaces` | 第2話を読んだ状態にするため |
| `state.player.coins += 150,000,000`（＋`recomputeAssets`） | 「大勝ち」の再現 |
| `setStoryFlag("_chapter_intro_4", true)` / `flags["_chapter_read_race_4"]` | 第5話が続けて開かないかを見るため |
| `_kmIslandNow` を上書き（時間帯・天気） | 巡り合わせの条件の確認 |
| `_kmDayKey` を翌日に上書き（保存しない） | 顔なじみの「翌日の手振り」トーストの確認 |
| `_kmSpotOpen` で行政街だけ閉じた扱い（保存しない） | 予兆の代わりの場所の確認 |
| 第3話は実際に「いま読む」から読んだ。レースは実際に走った（スキップ→結果を見る）。 | |

---

## 直すべき不具合（重い順）

### 1. 手渡し・予兆の会話が「大写しの下」で始まり、到着の会話より先に流れる。その後の「新しい島あそび／第N話がひらいた」の札が、到着の会話の上にかぶる【重】
- **再現**：新しいセーブで初勝利→おでかけ→ミストラ湾へ（ほかの場所でも同じ。霧待ち市場・霧港・大翼通り・夕凪ホテル通り、予兆の行政街・レース場で毎回起きた）。
- **期待**：大写し → 到着の会話 → 手渡しの場面 → 手渡しの札（コード中のコメントも「大写しと到着の会話のあとに、続けて流れる」）。
- **実際**（`probe_gate.js` の記録）：
  1. 着いてから0.4秒で手渡しの会話が始まる。会話の層（`.dlg-overlay` z-index 200）は大写し（`.kmr` 9200）の下なので、3秒放置しても見えないまま `01 / 3` で止まっている。
  2. 大写しをタップすると、手渡しの会話（3行）が先に出て、その後に到着の会話（「ミストラ湾だ。島の玄関はここしかない…」）が並ぶ。順番が逆。
  3. 手渡しの会話が終わった瞬間に札 `.ipg`（9250）が出る。このとき到着の会話の1行目も同時に始まっていて、札の下に隠れている。札は「さっそく開く／あとで」でしか閉じないので、会話のタップは効かない。
  4. 「さっそく開く」を押すと遊びのシート `.ips`（9100）が開くが、到着の会話はその下で開いたまま。シートを閉じると「ミストラ湾だ…」が出る＝遊び終わってから到着の挨拶が来る（`probe_open.js`、`flowtest\probe_open_gift.png` / `probe_open_sheet.png` / `probe_open_closed.png`）。
  5. 予兆も同じ：行政街で、予兆の会話（4行）が大写しの下で始まる→「第3話がひらいた」の札が、到着の会話「救護病院の白い建物…」の上に出る。**そこで「いま読む」を押すと、第3話の読みもの画面（story_read）の上に、前の場所の到着の会話が残って出てくる**（`flowtest\s6_read3_a.png`：背景は行政街、ミミの到着の一言）。第4話のレース場でも、大写しの下で予兆の会話が始まった。
- **原因**：`js/island_tour.js` の `kmMoveTo()` は、`kmTourPlayArrive()` を **大写し `kmReveal()` を作る前**に呼んでいる。その中の `_kmPlayGateArrive()` と `_kmStoryOmenArrive()` は `kmAfterReveal(fn, 400/300)` を**同期で**呼ぶが、この時点では `_kmRevealP` がまだ null なので、大写しを待たずに約0.3〜0.4秒後に走る。到着の会話（`ui_konron_map.js` の `_kmPlayArrival`）は `setTimeout(…,0)` を挟んでから `kmAfterReveal` を呼ぶので、正しく大写しを待つ。`island_play_meguri.js` の `afterReveal()` は、同じ問題を `setTimeout(0)` で避けている（コメントに「arrive は大写しが開く直前に呼ばれる」とある）。
- **関係する所**：`js/island_tour.js` `_kmPlayGateArrive` / `_kmStoryOmenArrive` / `kmPlayGiftReveal` / `kmStoryOpenReveal` / `kmMoveTo`、`js/ui_konron_map.js` `_kmPlayArrival`（到着の会話との並び）。
- **直し方の方向**：`setTimeout(0)` を挟んでから `kmAfterReveal` を呼ぶ。そのうえで、手渡しと予兆の会話を到着の会話の**後に**並べる（`Dialogue.play` の chain に到着の会話より後で積む。または到着の会話の Promise を待つ）。札（`.ipg`）は会話が全部終わってから出す。

### 2. 巡り合わせの「空の幕」が、初めての場所の到着の会話の途中にかぶる【中】
- **再現**：時間帯・天気が合う、まだ行ったことのない場所へ行く（例：ミストラ・テラスカフェ・朝・快晴 → `cafe_sakasa`）。
- **実際**：大写しを閉じる→到着の会話が始まる→0.65秒後に `.ipmeguri-intro`（9250）が会話の上に4.2秒かぶる→到着の会話の続き→巡り合わせの会話。記録は `K > D[dlg]湾の色… > D[intro]湾の色… > D[dlg]…`（`s5b.js`、`flowtest\s5b_04.png`→`s5b_05.png`）。幕を見ている間も、裏で到着の会話の1行目が開いたまま。
- **期待**：到着の会話が終わってから幕→巡り合わせの会話。
- **関係する所**：`js/island_play_meguri.js` `arrive` → `afterReveal(() => playScene(ev, comp), 650)`・`playIntro`。旅のしおりの判の演出 `.ipshiori-cer`（9500。`island_play_shiori.js` `pop`/`ceremony`）も、到着の会話と同じ +250ms に出るので会話の上に重なる（`flowtest\s2_mistra_dlg_3.png`：判の札の下でミミが話している）。

### 3. 「旅の日記」を3か所歩いた日にもらっても、日記はもらった場所の1か所しか書かない【中】
- **再現**：ミストラ湾→霧待ち市場→霧港→大翼通り→夕凪ホテル通り（5か所目で日記を手渡される）→日記を開く。
- **実際**：今日の足あとは5か所なのに、日記の札は「今日 1か所」。中身も「今日はミストラ・ベイフロント／夕凪ホテル通りだけ。でも、それで十分な一日でした！」（`probe_misc.js`、`flowtest\probe_diary.png`、`flowtest\s3_hub_after.png`）。手渡しの台詞は「今日歩いたところ、ぜんぶ書きたいです！」で、話がかみ合わない。
- **原因**：日記の記録は `arrive`（`island_play_diary.js` `record`）だけで付く。`arrive` は `kmPlayActive("diary")`（＝もらった後）でしか呼ばれないので、もらう前の同じ日の足あとが入らない。
- **直し方の方向**：開いた時に、その日の `kmTourTrail()` から日記を埋める。

### 4. 「いまここ」の帯をタップするたびに、その場所に「着いた」扱いになる【中】
- **再現**：おでかけで「いまここ」の帯（`#kmh-bar`）を3回押す。
- **実際**：ウロコトロ温泉郷の訪問回数が 1→4、`kmTourPlayArrive` が3回呼ばれた（`probe_misc.js`）。大写しの「N回目」の札が増える。旅のしおりのお題「前に来た場所に、もう一度」（`!info.first && visits>=2`）が、動かずに帯を押すだけで満たせてしまう。おみやげの来訪記録や顔なじみの判定も、そのたびに走る。
- **関係する所**：`js/island_tour.js` `kmTourUpdateHereBar` → `kmMoveTo(here, { quiet: true })` → `_kmTourRecord` / `kmTourPlayArrive`。`quiet` のときは記録と arrive を飛ばすか、`here` と同じ場所なら数えないのがよい。

### 5. トーストが全画面の層の下に出て読めない【中〜軽】
- 顔なじみの「〇〇さんが、こっちに気づいて手を振っている」：着いてから0.9秒で `setTimeout` で出すので、大写し（9200）がまだ開いていて、その下（`.km-toast` z-index 240）に隠れる。翌日に霧港へ行く操作で確認した（`flowtest\s5_res_nextday_1100ms.png`）。関係：`js/island_play_residents.js` `arrive()`。`kmAfterReveal` を通すとよい。
- おみやげの「〇〇を持ち帰った」：選んだ品の画面（`.ipomiyage-pick` 9200）の下に出て見えない（`flowtest\s3p_omi_got1.png`）。品の画面がその役を果たしているので、二重の告知としても要らない。関係：`js/island_play_omiyage.js` の持ち帰る処理（392行付近）。
- `IslandPlay.toast` は `_kmToast` を使い、z-index 240 で固定。シート（9100）や大写しが開いている間の告知は、ほぼ見えない。トースト2枚の重なりは一度も起きなかった（`IslandPlay.toast` の順番待ちは効いている）。

### 6. 初めて釣った魚の紀行の材料（ip_fish）が、次に保存されるまでメモリにしか無い【軽】
- **再現**：初めての魚を釣る→そのままページを閉じる（または読み込み直す）。
- **実際**：魚図鑑（`d.fish`）は保存されているのに、`kikoMat` から `ip_fish` が消えていた。その後、紀行に釣りの回は出なかった。
- **原因**：`js/island_play_fishing.js` `caught()` は `IslandPlay.save()` の**後**に `IslandPlay.kiko("fish", …)` を呼ぶ。おみやげ・巡り合わせ・顔なじみは、材料を積んでから保存している。

### 7. 範囲外だが毎回出たコンソールのエラー【軽】
- 404 `images/cast/mimi/mimi_jungle_surprised.webp`（表情 `surprised` の絵が無い。`js/event_registry.js` 328/359/381/410行の `expr: "surprised"`）。
- 404 `images/cast/system.png`（`js/event_hooks.js` 188行 `s: "system"`）。
- どちらもレースの前後のホーム・結果の場面で出た。島あそびの JS からのエラー・警告は0件。

---

## 流れごとの結果

### 1. 島が開く（初勝利）→ おでかけ：OK
- 1戦目で勝つと、結果画面に「今日走った土地を見にいく」が出て、`konronMapUnlocked()` が true になる（`flowtest\04_res_0.png`）。
- 島あそびは7冊とも「封のままの遊び No.N」で、それぞれのうわさが付いて並ぶ（`flowtest\s1_hub.png`）。封の札を押すと、うわさがトーストで出る（`s1_hub_rumor.png`）。

### 2. 最初の到着で「旅のしおり」を手渡される：OK（ただし不具合1）
- ミストラ湾で、案内所のおばさんの場面→「新しい島あそび 旅のしおり」の全画面の演出→札が開く。その到着でお題「海辺の場所へ」の判も1つ付いた（`s2_mistra_gift_1.png`、`s2_hub_after.png`）。
- 順番と重なりは不具合1のとおり。札は大写しがまだ残っている上に浮かんで出た（`s2_mistra_gift_1.png`）。

### 3. 市場・霧港・大翼通り・3か所の日記／1回の到着で1つだけ：OK（日記は不具合3）
| 到着 | 開いた遊び | 足あと |
|---|---|---|
| ミストラ湾 | 旅のしおり | 1 |
| 霧待ち市場 | おみやげ棚 | 2 |
| 霧港 | 釣り竿 | 3（日記の条件もそろったが、釣りだけ） |
| 大翼通り | この景色はどこ？ | 4（日記は次へ） |
| 夕凪ホテル通り | 旅の日記 | 5 |
- 1回の到着で開くのは、どの回も1つだけだった（`s1.js` の記録）。
- おみやげ：市場で「おみやげを選ぶ」→持ち帰り→棚 1/38（`s3p_omi_pick.png` / `s3p_omi_got1.png`）。
- 釣り：霧港で「もやサバ 25.6cm・はじめての一匹」（`s4f_caught.png`）。
- 補足：最初の到着を霧待ち市場にすると、しおり（order 10）が先に開き、おみやげは「もう一度市場に来た時」になる。仕様どおりだが、うわさは市場を指したままなので、市場に戻る理由は札からしか分からない。

### 4. 顔なじみ・巡り合わせ：OK（不具合2・5）
- 霧港の「干物売りのおばあさんがいる 話しかけてみる」→第1話（7行）→トースト「フサさんと知り合った」→「島の顔なじみ」の札が開く（`s4_res_btn.png`、`s4_hub_after_res.png`）。手渡しの演出は無く、トーストだけで開く（self の設計どおり。札が開いたことは、おでかけへ戻るまで分からない）。
- 巡り合わせ：昼・快晴の霧港では起きない。宵・霧ふかしでは「霧ににじむ灯りの川」の幕→会話→「巡り合わせ帳に記しました」→札が開く（`s4_meg_end.png`）。朝・快晴のテラスカフェでも「逆さ火山の湾」が起きた。

### 5. 第2話→1戦→物語の気配→予兆→第3話／大勝ち：OK（不具合1）
- 第2話を読んだ後に1戦すると、第3話は「予兆待ち」になり、おでかけに「物語の気配　右翼通り・行政街で、何かが待っている」の帯が出る（`s6_map_omen.png`）。
- 帯を押す→行政街→予兆の会話（4行）→「第3話がひらいた」→「いま読む」で読める（`s6_omen_open.png`、`s6_read3_end.png`）。`_chapter_read_race_3` も付いた。
- 行政街を閉じた扱いにすると、代わりの負け飯屋台を指す（帯「負け飯屋台で、何かが待っている」、`probe_alt_band.png`）。
- 大勝ち（最高資産 1億5000万）でも、第3話を読んだ直後は 4・5話とも閉じている。1戦すると4話だけが「予兆待ち」（帯「中央聖龍レース場で…」、`s6b_band4.png`）→レース場で予兆→4話が開く。5話は4話既読＋1戦後も閉じたまま（`chapterFiveEntryMet` が false＝マクラの投稿の反応が要る）。続けて開くことは無かった。

### 6. 島あそびの材料→紀行の記事：OK（不具合6）
- 材料：ip_omiyage / ip_resident / ip_meguri / ip_fish（下記の理由で消えた）/ ip_shiori（三つそろい）/ ip_tourday（日記の5か所）。
- レース1戦→ホームに戻ると（紀行の導入の会話の後）、材料から記事が書かれた。ホームに戻るたびに1本ずつ：
  「今日のお題、三つぜんぶ！」「今日のおみやげ：ミストラソーダの空き瓶」「「干し網の前で」——フサさんの話」「たまたま、霧港にいてよかった日」。ip_tourday は次の回に残っていた。
- 補足：記事の切り口は `KIKO_CUTS` の順で選ばれ、ip_* は win・lose・meal・view より後ろ。勝った日は勝った記事が先になり、島あそびの記事はその次になる。
- 初完走の直後のホームでは、`kikoMaybeWrite` が紀行の導入より前に呼ばれるので、そこではまだ書かれない。書かれるのは次にホームへ戻った時。

### 7. 大写し→到着の会話→手渡し→予兆が重なる時：NG
- 不具合1・2・5のとおり。会話が止まって先へ進めなくなることは無かった（タップを続ければ全部終わる）。ただ、順番が逆になり、札や幕が会話の上にかぶり、前の場所の会話が物語の画面に残る。
- 予兆が流れた到着では、手渡しは次の機会に回る（`kmTourPlayArrive` の `if (!omen)`）。これは期待どおり。
- 会話の「スキップ」を押すと、1.5秒以内に始まる次の会話（手渡し→到着の会話）もまとめて飛ぶ。手渡しの札は出るので、開いたこと自体は分かる。

### 8. コンソール：島あそびは0件／範囲外の404が2種（不具合7）
- 毎回出た警告（AudioContext の自動再生・three.js の非推奨・Canvas の willReadFrequently・WebGL の GPU stall）は環境由来なので数えていない。

---

## 主なスクショ（`flowtest\`）
- 1：`04_res_0.png`、`s1_hub.png`、`s1_hub_rumor.png`
- 2：`s2_mistra_gift_1.png`、`s2_mistra_dlg_3.png`、`probe_3s.png`（大写しの下で会話が待っている状態）、`probe_tap2.png`
- 3：`s3_market_gift_1.png`、`s3_hub_after.png`、`s3p_omi_got1.png`、`s3p_fish_1.png`、`s4f_caught.png`、`probe_diary.png`
- 4：`s4_res_btn.png`、`s4_hub_after_res.png`、`s4_meg_end.png`、`s5b_04.png`〜`s5b_06.png`
- 5：`s6_map_omen.png`、`s6_omen_open.png`、`s6_read3_a.png`（第3話の画面に到着の会話が残っている）、`s6_read3_end.png`、`s6b_band4.png`、`s6b_open4.png`、`probe_alt_band.png`
- 6：`s6_kiko.png`
- 7：`probe_open_gift.png`、`probe_open_sheet.png`、`probe_open_closed.png`、`s5_res_nextday_1100ms.png`
