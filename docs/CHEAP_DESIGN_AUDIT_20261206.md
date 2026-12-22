# ミミのドラゴンレース紀行｜全編デザイン監査 2026-12-06

## 直すべき順 上位15

| 順 | 画面・場所 | 何が安っぽく見えるか | どう作るか |
|---:|---|---|---|
| 1 | 全編・共通ヘッダー／ホーム配信操作 | 通貨・空腹・ランク・音量・視聴者・反応が別々の字面と彩度で、同じゲーム内でも操作と状態が見分けにくい | コイン、食事、勲章、音声、目、ギフト、リアクションを共通SVG化。機能アイコンとユーザー投稿内の絵文字は分離 |
| 2 | くらしツリー・6枝／未解放ノード | 200節が同形カードと鍵の長い列になり、ツリーのつながりがテキスト頼み | 枝ごとに紋章と色、前提線、到達マーカー。未解放は連続して鍵を置かず、境界で理由を提示 |
| 3 | ごはん・未試食カード／カテゴリ | 「❔／？？？／価格」の繰り返しで、屋台の絵から無記名の値札一覧へ落差 | 各料理のシルエット・器・湯気を用意。伏せるのは料理名だけとし、既食／未食／解放前の棚を分ける |
| 4 | おでかけ・カテゴリ／スポット札／地図 | 写真・バッジ・ピンの上で同じ絵文字が繰り返され、色とサイズが統一されていない | 観光案内用の10系統のピクトと地図用ピンを共通化し、カード側ではカテゴリ名または色帯だけに抑える |
| 5 | レース詳細・出走表／竜選び／賭け | 距離、脚質、調子、オッズ、展開、助言の記号が一度に出て、投票に必要な順序が分かりにくい | 「賭式→竜→金額」を固定した券面とし、調子・脚質は専用バッジ。補足情報は展開図または折りたたみ |
| 6 | モールの冒険・戦闘／フロアUI | 描画された売場・戦場の手前に ⚔️🔥💚🧝 などが浮き、別ゲームの仮HUDに見える | 技・資源・属性・敵の意図を同じセットの戦闘用図像に。方向キー、地図、ログ、コマンドを一枚の計器盤にまとめる |
| 7 | レース結果・着順表／分析 | 勝ち竜の大きな絵から、行が詰まった表・説明の連続へ落差 | 1〜3着を着順帯で、選択竜を別枠で表示。勝因は3区間の位置変化と「効いた要因」を対にする |
| 8 | 予想入門／各所の「？」 | 未読マークと長文の反復で、初心者が具体例へ辿り着きにくい | 3頭の着順図に単・複・ワイドの的中を重ね、区間・スタミナ・資産は各1枚の小図に |
| 9 | 島づくり／島の経済・6分野と帳簿 | 公共事業が絵文字と同じ支払い行の一覧になり、買うと何が変わるか見えにくい | 島の俯瞰図と6つの区域、建設前後の小景、支出／余命の増減を対比 |
| 10 | Pyogram・フィード／プロフィール／DM | 本文の絵文字と、いいね・送信・保存・ヘルプの操作アイコンが同じ表現 | 操作は輪郭の揃ったSVG。投稿本文の絵文字は残し、送信者には顔写真または家紋 |
| 11 | 物語・エピソード／顧問／こぼれ話 | 出演者の写真や雑誌の見出しを、🐲📊🏠🎤☄️ や 🔒／■■■ が横断 | 人物ごとの番組章印・クレジットを部品化。未公開回はフィルム封印と解禁条件の1行へ |
| 12 | 竜スカウト／龍舎・旅先／お世話 | 生息地の写真と地形絵文字、ポロの絵と 🥹🤍🫳 が重複 | 地形は地図ピン、なでる等は手入れ道具のピクト、絆は足跡や首輪の段位章に |
| 13 | 島あそび・7本の表紙／一覧 | 手帖の表紙は別々なのに、入口や未発見状態で汎用絵文字・「？」が並ぶ | 7本に表紙章と番号。未発見は棚の影、封筒、透かしなど遊びに対応した独自の空状態に |
| 14 | 通知・トースト・ポップアップ | 解放札・説明・短い操作通知で、見出し絵文字・枠・ボタンがばらつく | 情報／成功／解放／警告の4種に整理。上書きしない表示順と、一貫した閉じ方・表示時間を定義 |
| 15 | コレクション・進捗／所持と未所持 | 同じ数字・アイコン列で、集めた結果と次に集める候補を区別しづらい | 図鑑はカード背面、生活資産は棚、達成度は章印と次の目標を出す。既存のカード絵を再利用 |

## 画面別台帳

「高」は主導線・主操作・広い再利用範囲、「中」は個別画面の機能や世界観、「低」は補助表示。記載した絵文字は代表例。投稿本文・キャラの発言は原則そのまま、操作や状態の代理になる箇所を交換対象にする。

| 画面 | 場所 | 種類 | 絵文字 | 重さ | 改修案 | 証拠 |
|---|---|---|---|---|---|---|
| タイトル | 下部「イラスト／音量／画面合わせ」 | 不ぞろい | — | 低 | 同じ額縁でも開始／補助操作のサイズ差を付け、端で詰まる装飾を内側に収める | [title](cheap_design_audit/title.png) |
| ホーム | 財布／空腹／音量／LIVEの視聴者、コメント、ギフト、いいね | 絵文字 | 🪙 🍖 🔇 👁 💬 🎁 ❤️ | 高 | 経済・食事・配信の機能アイコン化。視聴者コメントとは文字色と背景で区別 | [home](cheap_design_audit/home.png)／[home_pc](cheap_design_audit/home_pc.png) |
| ホーム | 「レースへ進む」と下部タブ | 絵文字・不ぞろい | 🐉 🏝️ 🐲 🌳 📖 📱 | 高 | 下タブの専用描画は維持。レースの竜と下タブのフォールバックに同じ図案を展開 | [home](cheap_design_audit/home.png) |
| 全般 | 共通ヘッダーの竜、残高、ランク、音量FAB | 絵文字 | 🐲 🪙 🏅 🔇 | 高 | ロゴとは別にゲーム独自の通貨とランク章を制作。音量は常設ピクトのON/OFF差分 | [settings](cheap_design_audit/settings.png)／[race_select](cheap_design_audit/race_select.png) |
| レース選び | 注目、地域順／格順／距離、時間帯、未解放 | 絵文字・不ぞろい | 🎁 📍 🏆 📏 🌅 ☀️ 🌇 🌆 🌙 🔒 | 高 | 開催掲示板のタブ、日の帯、出走不可の封印札へ | [race_select](cheap_design_audit/race_select.png) |
| 出走表・竜選び | 賭式、調子印、展開と助言 | 絵文字・文字だけ | 🏅 📏 📊 🏁 💰 | 高 | 調子を凡例つきメーター、区間を起伏図、助言を役割別アイコンに | [race_detail](cheap_design_audit/race_detail.png)／[race_pick](cheap_design_audit/race_pick.png) |
| 賭け | 金額欄と確認券・理由チップ | 絵文字・不ぞろい | 🪙 🔔 📊 🏁 💰 | 高 | 選択理由と金額の階層を分け、券面に金額・見込み・確定を同じ順で載せる | [race_bet](cheap_design_audit/race_bet.png) |
| レース中 | 観戦HUD・ログ／スキップ | 絵文字・不ぞろい | 🏁 | 中 | 開催名の孤立改行を直す。順位帯と操作帯を分離し、観戦操作をアイコンと短ラベルで整理 | [race_run](cheap_design_audit/race_run.png)／[race_run_later](cheap_design_audit/race_run_later.png) |
| 結果 | 答え合わせ、選択竜、着順表 | 絵文字・文字だけ | 🐉 | 高 | 行の格差を作り、選んだ竜に固有の枠。下位の明細は展開式 | [result](cheap_design_audit/result.png) |
| 分析 | 「勝因」以下の文章の塊 | 文字だけ | — | 高 | 着順変化、適性差、ペースをひとつの比較図に | [analysis](cheap_design_audit/analysis.png) |
| 物語 | 出演者記号、未公開回とこぼれ話のNEW | 絵文字・不ぞろい | 🐲 📊 🏠 🎤 ☄️ 🔒 🏡 🌧️ 🍜 | 中 | 印章、フィルム背面、記事種別マーカーで統一 | [story](cheap_design_audit/story.png) |
| 物語各話・顧問 | シーン拡大、長い記事、人物別効果 | 絵文字・文字だけ | 🔍 📖 🎬 🏠 | 中 | 場面ごとに小見出しと一枚絵、人物ごとに番組章印 | [story_read](cheap_design_audit/story_read.png)／[第2話](cheap_design_audit/story_read_2.png)／[第3話](cheap_design_audit/story_read_3.png)／[第4話](cheap_design_audit/story_read_4.png)／[第5話](cheap_design_audit/story_read_5.png)／[consult](cheap_design_audit/consult.png) |
| 紀行 | ブログ索引／連載／旧「島さんぽ」 | 絵文字・文字だけ | 📖 📜 🆕 🔒 🏮 | 中 | 取材中は活字ラベル、歴史記事に年代札や地図断片。カテゴリ見出しと各カードで章印を重複させない | [kiko](cheap_design_audit/kiko.png)／[kiko_read](cheap_design_audit/kiko_read.png)／[konron_guide](cheap_design_audit/konron_guide.png) |
| SNS | フィード・ストーリー・下タブ | 絵文字・不ぞろい | ❓ ✉️ 🐰 📊 🔥 🎤 🤍 💬 ✈️ 🔖 | 高 | 投稿アイコンと操作アイコンを分け、ストーリーは書き手のアバターに | [sns](cheap_design_audit/sns.png) |
| SNS | プロフィール／ファンレター | 絵文字・未デザイン | 👤 💧 🏘️ 🍶 🧒 🌸 | 中 | 差出人の共通アバター枠、未読印、手紙の独立した紙面 | [sns_profile](cheap_design_audit/sns_profile.png)／[sns_dm](cheap_design_audit/sns_dm.png) |
| 物語・配信 | 登録チャンネル行 | 絵文字 | 📱 🎬 🏝️ ✉️ | 中 | チャンネルごとにロゴ、購読状態は小さな活字バッジ | [media](cheap_design_audit/media.png) |
| おでかけ | 観光カテゴリ・おすすめ札・時刻・地図 | 絵文字 | 📍 🍢 🛍️ 🏁 ⛵ ♨️ 🏞️ 📣 🌫️ 🏨 🏛️ 🌌 | 高 | ピクトを地図ピン、フィルタ、札の3用途に展開 | [konron_map](cheap_design_audit/konron_map.png)／[カテゴリ](cheap_design_audit/konron_categories.png) |
| スポット／散歩 | 霧港、現地行動、方向キー／調べる | 絵文字・不ぞろい | 📍 📷 🔍 🚶 🌌 | 中 | 木札のアクションと地図用の方位操作を共通化 | [spot](cheap_design_audit/spot.png)／[spot_lower](cheap_design_audit/spot_lower.png)／[konron_walk](cheap_design_audit/konron_walk.png) |
| 探索手帖 | 同行の「？」、選択肢と次の島時間 | 未デザイン・絵文字 | 🏦 | 中 | ひとりは空の同行枠で表現、選択肢に手帖タブと観察対象の絵 | [island_discovery](cheap_design_audit/island_discovery.png) |
| 島あそび 1 | 旅のしおり・ヘッダー／未押印 | 絵文字・不ぞろい | 📜 | 中 | 実物の判と同じ印面を入口にも使い、未押印は紙に空押し | [play_shiori](cheap_design_audit/play_shiori.png) |
| 島あそび 2 | 写真クイズ・ヒント／地図のピン | 絵文字・不ぞろい | 📍 💡 🏙️ 🏞️ 🏁 🐉 ♨️ 🪨 | 中 | フィルム枠と地図ピン、答え合わせ印をそろえる | [play_photoquiz](cheap_design_audit/play_photoquiz.png) |
| 島あそび 3 | 顔なじみ帳・未対面／エリア | 絵文字・文字だけ | 👋 📍 | 中 | 未対面は顔の代わりに職業のシルエット、場所名の連呼を減らす | [play_residents](cheap_design_audit/play_residents.png) |
| 島あそび 4 | おみやげ棚・未収集の品 | 絵文字・不ぞろい | 🎁 🏙️ 🐟 🏮 🫙 🛍️ 🔥 | 中 | 既存の品物の影を棚の木目から判別できる濃さに。色付き絵文字のエリア札は専用札に替え、同じヒントを各棚に繰り返さない | [play_omiyage](cheap_design_audit/play_omiyage.png) |
| 島あそび 5 | 魚図鑑・水辺の達成札 | 絵文字・文字だけ | 🐟 🎣 | 中 | 既存の魚影と写真を活かし、未捕獲の魚影に体型差を。達成札は長い地名が二行で潰れないよう組む | [魚図鑑](cheap_design_audit/play_fishing.png)／[釣り](cheap_design_audit/play_fishing_cast.png) |
| 島あそび 6 | 巡り合わせ帳・空模様と未発見 | 絵文字・文字だけ | ✨ 🌌 ☁️ 🏙️ | 中 | 時刻・天候は気象章、出会いは写真の裏面とヒントを対に | [play_meguri](cheap_design_audit/play_meguri.png) |
| 島あそび 7 | 旅の日記・表紙と日付移動 | 絵文字・文字だけ | 📔 | 低 | 表紙中央とヘッダーで重複する日記の絵文字を、島の刻印に交換。移動はページの耳に | [play_diary](cheap_design_audit/play_diary.png) |
| ごはん | 食事カテゴリ、未試食、食事後の誘導 | 絵文字・未デザイン | 🍽️ 🍢 🍙 🥢 ❔ 🪙 📸 🐲 | 高 | 料理シルエットを発注し、各店舗のメニューと棚を分ける | [meals](cheap_design_audit/meals.png) |
| モール・着替え | 所持金、価格、試着室／店内回遊 | 絵文字・不ぞろい | 🪙 🏝 🛍️ | 中 | 百貨店の棚札を共通化、通貨アイコンと値札の組版を固定 | [mall](cheap_design_audit/mall.png)／[試着室側](cheap_design_audit/mall_fitting.png) |
| モールの冒険 | 入口、HP／MP、券・報酬、フロア目標 | 絵文字 | 🧝 ❤️ 💧 🪙 🎟️ ✨ 🎯 🎁 | 高 | 独自のステータス章を揃え、探索中も位置と形を維持 | [mall_rpg](cheap_design_audit/mall_rpg.png)／[rpg_explore](cheap_design_audit/rpg_explore.png) |
| モールの冒険 | 戦闘の攻撃／回復／道具／オート | 絵文字・不ぞろい | ⚔️ 🔥 💚 🏃 🛡️ ✊ 🎒 🤖 | 高 | 属性、アクション、補助を同じコマンド札に。探索の初回案内は戦闘へ残さず、戦闘用の案内に切り替える | [rpg_battle](cheap_design_audit/rpg_battle.png) |
| くらしツリー | カテゴリ、前提、コイン購入、取れない節 | 絵文字・未デザイン | 🍚 🏠 👗 🚗 🎉 👑 🔒 🪙 | 高 | 前提線、節番号、枝ごとの色、行ごとに鍵を複製しない | [life_tree](cheap_design_audit/life_tree.png) |
| 暮らし・村・習い事 | 資産内訳／引っ越し／救済／皆伝 | 絵文字・文字だけ | 💸 🚚 💛 🎰 🏘️ 🎫 🍶 💪 | 中 | 明細を帳簿、家移りを家の比較、習得を師範の手帳へ | [assets](cheap_design_audit/assets.png)／[village](cheap_design_audit/village.png)／[active_skills](cheap_design_audit/active_skills.png)／[asset_help](cheap_design_audit/asset_help.png) |
| 島の経済／島づくり | 6分野、島の余命、建設コスト | 絵文字・文字だけ | 🏦 🏗 🏪 🏟 🐲 ⛲ 🏭 🌱 ☄️ 🪙 | 高 | 区域図と建設前後を並べ、余命のコストを別の計器に | [economy](cheap_design_audit/economy.png)／[island_build](cheap_design_audit/island_build.png) |
| 竜スカウト | 旅費、地形、空き・解放、案内 | 絵文字 | 🔍 🏠 🪙 📍 🌾 🌳 🪨 🌋 🌊 ☁️ | 中 | 地形ピンを写真と組み合わせ、旅費は共通コイン | [旅先一覧](cheap_design_audit/scout.png)／[説明](cheap_design_audit/scout_help.png) |
| 竜スカウト | 草むら・しのびあしの盤面と凡例 | 絵文字・文字だけ | 🌾 🐾 👣 🟡 🗣️ | 中 | 見られているマスは枠と模様で示し、視界・隠れ場所・話せる場所を地形の図像に統一 | [草むらへ出発](cheap_design_audit/scout_trip.png) |
| ポロ・龍舎 | 相棒名、絆、なでる、空状態 | 絵文字・文字だけ | 🥹 🤍 🫳 🐲 🔍 | 中 | 絆は足跡、手入れは道具。空の龍舎に次にすべきことを1枚で | [stable](cheap_design_audit/stable.png) |
| ポロ・グルメレース | 記録、時間、ダッシュ、報酬一覧 | 絵文字・不ぞろい | 🏃 🏆 ⏱ 😢 🎁 🔒 | 中 | しっぽ・涙粒のダッシュ印、報酬にポロ表情の背面絵 | [poro_gourmet](cheap_design_audit/poro_gourmet.png)／[走行](cheap_design_audit/poro_play.png) |
| 図鑑／コレクション | 竜、生活資産、達成度、写真ギャラリー | 絵文字・文字だけ | 🐉 🏆 📖 🛒 🖼️ 🍽️ 👗 🎮 | 中 | 未発見をカード背面化、所持と数字の集計は分離。グルメに専用タグ | [collection](cheap_design_audit/collection.png)／[竜カード詳細](cheap_design_audit/collection_detail.png)／[life_collection](cheap_design_audit/life_collection.png)／[collection_score](cheap_design_audit/collection_score.png)／[konron_gallery](cheap_design_audit/konron_gallery.png) |
| 目標 | 達成・挑戦中の縦列 | 絵文字・未デザイン | 🎯 ✅ 🏁 🍙 🛍️ | 中 | クリア印をクエスト札に統一し、現在の行を先頭に固定 | [goals](cheap_design_audit/goals.png) |
| 設定 | サウンド、画面合わせ、ヘルプ、リセット | 絵文字・不ぞろい | ⚙️ 🔇 🎚 📐 🎓 🔄 🔒 | 中 | 選択・切替・破壊的操作を形から区別し、音量とON/OFFを一つの列に | [settings](cheap_design_audit/settings.png)／[volume](cheap_design_audit/volume.png) |
| ヘルプ・「？」 | 開閉リスト、未読、資産・予想・SNSの説明 | 絵文字・文字だけ | 🆕 💰 📊 📱 | 高 | 未読を小さな点に。1カード1例、図・見出し・アクションの順に | [help](cheap_design_audit/help.png)／[項目展開](cheap_design_audit/help_open.png)／[money_help](cheap_design_audit/money_help.png)／[sns_help](cheap_design_audit/sns_help.png) |
| 通知 | 今日の印税／解放／共有トースト | 絵文字・不ぞろい | 📖 🏦 📜 🏅 🌳 | 中 | 報酬・解放・操作の3サイズと表示優先度を定義 | [notification](cheap_design_audit/notification.png)／[toast](cheap_design_audit/toast.png) |
| 終章 | 神眼レース・公示前 | 文字だけ | — | 中 | 決戦予告に小さい掲示板と準備項目の状態を出す | [shingan](cheap_design_audit/shingan.png) |

 
## 絵文字の総ざらい・発注用

**ソース上の候補は 461 種、2,677 箇所。** これは表示候補の出現数であり、実行時の延べ表示回数ではない。例えば、魚図鑑のタイルが同じ記号を36回描いても、ソースに1回だけ書かれていれば1件。逆に同じ記号のデータ定義と別画面での直書きは別件。上位は機能・使い道、下位は発注先を絞れるよう主な使用面とコード位置を付けた。

集計対象は `js/*.js` と `index.html`。JSを字句解析して文字列／テンプレートの表示候補だけを照合し、HTMLはコメントを取り除き、インラインJSは別解析。コメント、明示的な診断ログ、デバッグ章台帳、終章の独立試作UI、テスト、正規表現、画像内文字は対象外。Unicode RGIの連結絵文字は1件。絵文字プロパティを持つ単独の絵記号も、数字や一般的な矢印等を除いて拾った、絵文字表示の異体字セレクタだけの違いは同一扱い。文字記号（▶、✓、★、？等）は画面別指摘に含めても、この集計には含めない。データの参照先を全分岐にわたって追跡していないため、開発用文字列が混在する共通モジュールや、旧表示・画像欠落時フォールバックの候補が残り得る。発注前に上位の代表箇所を起点として用途を確定し、機能UI・出演者／品物の絵・自由な会話表現を分ける。

| 絵文字 | 箇所数 | 用途または主な使用面 | コード位置の手がかり |
|---|---:|---|---|

| ✨ | 85 | 解放・演出／巡り合わせ／技の効果 | `mall_rpg.js`、`island_play_meguri.js:414` |
| 🔒 | 72 | 解放前・前提未達・未知のスポット | `ui_render.js`、`ui_kiko.js` |
| 🪙 | 64 | 所持金／価格／冒険G（島コインと区別） | `mall_rpg.js`、`ui_assets.js` |
| 📖 | 59 | 物語・紀行・図鑑・読了導線 | `ui_render.js`、`goals.js:49` |
| 🐲 | 57 | ゲーム紋章・竜カテゴリ・図鑑 | `ui_home.js`、`kiko_articles.js:520` |
| 🏝 | 44 | 島・おでかけ・行き先 | `mall_rpg.js`、`scene_konron.js` |
| 🎁 | 41 | 報酬・配信ギフト・土産 | `mall_rpg.js`、`island_play_omiyage.js:342` |
| 🐉 | 38 | 龍舎・選択竜・竜の行動 | `ui_render.js`、`sns.js` |
| 🍽 | 37 | 食事・グルメカード | `ui_konron_map.js`、`poro.js:566` |
| 🏅 | 37 | ランク・暮らしLv・的中 | `ui_render.js`、`ui_assets.js` |
| 🛍 | 37 | モール・買い物・衣装導線 | `mall_rpg.js`、`mall_express.js:19` |
| 🔥 | 35 | 火属性・熱狂・売り物や記事の演出 | `kiko_articles.js:656`、`sns.js` |
| 🐰 | 33 | ミミのアバター・話者 | `kiko_articles.js:470`、`ui_sns.js` |
| 💬 | 33 | コメント・会話・話題 | `kiko_articles.js:659`、`dialogue.js:102` |
| 📷 | 32 | 撮影・写真・アルバム | `scene_konron.js`、`ui_konron_map.js` |
| 👗 | 30 | 装い・衣装・着替え | `mall_rpg.js`、`epilogue_engine.js:142` |
| 🏁 | 29 | 開催・出走・観戦 | `mall_rpg.js:110`、`scene_konron.js` |
| 🏆 | 27 | 勝利・格順・自己ベスト・総収集 | `kiko_articles.js:233`、`ui_kiko.js` |
| 🏠 | 27 | 家・ホームへ戻る・龍舎 | `data_assets.js:359`、`ui_story.js` |
| 👑 | 27 | 格・称号・高級報酬 | `mall_rpg.js:122`、`data_assets.js:812` |
| 🌸 | 24 | 手紙や記事の話者・季節 | `kiko_articles.js:653`、`kiko_serial.js` |
| 🎯 | 24 | 目標・着目点・フロア課題 | `mall_rpg.js:87`、`kiko_serial.js:85` |
| 📱 | 24 | スマホ・配信・SNS | `ui_render.js`、`ui_home.js:770` |
| ☄ | 23 | 危機・島の余命・セレスティア | `epilogue_engine.js:138`、`island.js` |
| 🍢 | 23 | 屋台・食べ歩き | `scene_konron.js`、`mall_rpg.js:239` |
| 🍙 | 22 | 料理・空腹対応・屋台 | `kiko_articles.js:671`、`kiko_serial.js` |
| 🔍 | 22 | 調べる・拡大・スカウト | `poro.js:254`、`scene_konron.js` |
| 🎟 | 21 | 入場券・チケット | `mall_rpg.js:134`、`ui_mall_rpg.js` |
| 📸 | 20 | 撮影・投稿・達成 | `sns.js:95`、`ui_konron_map.js` |
| ❓ | 19 | ヘルプ・未知／未対面 | `scene_konron.js:82`、`ui_assets.js` |
| 🌱 | 19 | 成長・未到達からの進行 | `lifetree_grants.js:215`、`progression.js` |
| 🍶 | 19 | サケの印・酒や土産 | `scene_konron.js:310`、`data_assets.js:729` |
| 🎫 | 18 | 習い事・券 | `ui_render.js`、`hunger.js:130` |
| 🏦 | 18 | 島の経済・帳簿 | `ui_render.js`、`ui_assets.js` |
| 💰 | 18 | お金の説明・収益・精算 | `ui_render.js`、`mall_rpg.js:103` |
| 🗺 | 18 | 暮らし（資産・スキル）／島あそび（札・景品）／紀行（記事・連載） | `kiko_articles.js:432`、`island_tour.js:387` |
| 🌟 | 17 | タワー・評価・報酬 | `mall_rpg.js:89`、`photo_game.js` |
| 🌳 | 17 | 暮らしツリー・密林 | `progression.js:163`、`ui_assets.js` |
| 🍜 | 17 | 料理名・食の話題 | `meals.js:27`、`data_story_events.js:29` |
| 📜 | 17 | しおり・歴史・書付 | `island_play_shiori.js:502`、`ui_scout.js` |
| ⚔ | 16 | 物理攻撃・決戦 | `mall_rpg.js:108`、`epilogue_engine.js:143` |
| 💧 | 16 | MP・水属性・ミズの印 | `mall_express.js:127`、`sns.js` |
| 📍 | 16 | 地図・場所・地域順 | `island_play_residents.js:775`、`island_tour.js:279` |
| ♨ | 15 | 温泉・カテゴリ | `scene_konron.js:134`、`ui_konron_map.js` |
| 🌌 | 15 | 未明・夜景 | `sns.js:151`、`data_assets.js:572` |
| 🐟 | 15 | 魚図鑑・食・土産 | `island_play_fishing.js:523`、`kiko_articles.js:350` |
| 💗 | 15 | 好感・フォロワー・応援 | `ui_render.js`、`ui_kiko.js:183` |
| 📣 | 15 | 推し活・告知・効果 | `ui_konron_map.js`、`photo_game.js:289` |
| 🛗 | 15 | エレベーター・エクスプレス | `mall_rpg.js:251`、`mall_express.js:124` |
| 🔕 | 14 | モールRPGの静けさ・お香 | `mall_rpg.js:130` |
| 🛒 | 14 | 購入可能・買い物スキル | `mall_rpg.js:102`、`data_assets.js:702` |
| 🙏 | 13 | 祈願・リアクション | `ui_render.js:715`、`next_suggest.js:14` |
| ☁ | 12 | 天候・空中 | `mall_rpg.js:259`、`data_scout.js:27` |
| ✅ | 12 | 達成・完了 | `ui_meta.js:267`、`ui_konron_map.js:309` |
| 🐚 | 12 | 土産・住民の記念品 | `mall_rpg.js:1397`、`scene_konron.js` |
| 🐾 | 12 | 足跡・スカウト | `scout_stalk.js:161`、`ui_scout.js` |
| 👀 | 12 | 見かけた竜・観察 | `scout_stalk.js:641`、`scout_game.js:192` |
| 👋 | 12 | 島の顔なじみ・挨拶 | `island_play_residents.js:696`、`kiko_articles.js` |
| 👣 | 12 | 旅の足跡・訪問済み | `scout_stalk.js:163`、`island_tour.js:170` |
| 📊 | 12 | 分析・能力・SNSのお題 | `ui_render.js:2702`、`ui_sns.js` |
| 🔊 | 12 | 音声・再生 | `ui_render.js:539`、`ending_engine.js:289` |
| ⚠ | 11 | 共通UI・レース・ヘルプ／モール（売場・冒険）／竜スカウト | `ui_render.js:667`、`scout_stalk.js:642` |
| 🌋 | 11 | 火山地帯・観光カテゴリ | `data_assets.js:863`、`shingan_race.js` |
| 🌾 | 11 | 草むら・草地 | `scout_stalk.js:164`、`scene_konron.js:385` |
| 🏃 | 11 | ミニゲーム・逃げる | `poro_gourmet.js:124`、`mall_rpg.js:1109` |
| 🏬 | 11 | モール・百貨店 | `mall_rpg.js:328`、`scene_konron.js:57` |
| 💎 | 11 | 高級売場・装飾 | `mall_rpg.js:327`、`ui_home.js:1068` |
| 💡 | 11 | モール（売場・冒険）／島あそび（札・景品）／暮らし（資産・スキル） | `mall_rpg.js:428`、`island_play_photoquiz.js:330` |
| 📦 | 11 | モール（売場・冒険） | `mall_rpg.js:124`、`mall_express.js:352` |
| ❔ | 10 | 島の案内・スポット／モール（売場・冒険） | `ui_meta.js:367`、`island_tour.js:734` |
| ❤ | 10 | モール（売場・冒険）／配信・SNS（投稿含む） | `mall_express.js:126`、`ui_sns.js:181` |
| 🌙 | 10 | 配信・SNS（投稿含む）／紀行（記事・連載） | `next_suggest.js:75`、`sns.js:97` |
| 🌤 | 10 | 紀行（記事・連載）／島あそび（札・景品） | `kiko_articles.js:677`、`island_play_diary.js:15` |
| 🌿 | 10 | モール（売場・冒険）／竜スカウト | `mall_rpg.js:51`、`costume_missions.js:65` |
| 🎉 | 10 | モール（売場・冒険）／物語・会話・進行／暮らし（資産・スキル） | `mall_rpg.js:1275`、`data_story_events.js:35` |
| 🏘 | 10 | 暮らし（資産・スキル）／配信・SNS（投稿含む）／物語・会話・進行 | `ui_assets.js:21`、`sns.js:133` |
| 💥 | 10 | モール（売場・冒険）／紀行（記事・連載） | `mall_rpg.js:351`、`kiko_articles.js:106` |
| ☕ | 9 | モール（売場・冒険）／暮らし（資産・スキル） | `mall_express.js:21`、`mall_rpg.js:567` |
| ✍ | 9 | 紀行（記事・連載） | `ui_kiko.js:118`、`field_lessons.js:105` |
| 🌫 | 9 | 島の案内・スポット／島あそび（札・景品） | `ui_konron_map.js:21`、`island_play_diary.js:15` |
| 🍃 | 9 | 島の案内・スポット／竜スカウト | `scene_konron.js:1107`、`ui_scout.js:24` |
| 🍖 | 9 | 共通UI・レース・ヘルプ／ホーム・目標・進行／竜スカウト | `ui_render.js:1267`、`ui_home.js:617` |
| 🎣 | 9 | 島あそび（札・景品）／島の案内・スポット | `island_play_fishing.js:405`、`scene_konron.js:242` |
| 🏖 | 9 | 暮らし（資産・スキル）／島の案内・スポット／配信・SNS（投稿含む） | `data_assets.js:784`、`scene_konron.js:193` |
| 📰 | 9 | 紀行（記事・連載） | `kiko_articles.js:652`、`costume_missions.js:76` |
| 🔵 | 9 | モール（売場・冒険）／竜スカウト | `mall_rpg.js:1095`、`mall_express.js:216` |
| 🥹 | 9 | ポロ・竜図鑑／竜スカウト | `poro.js:88`、`data_scout.js:114` |
| ☀ | 8 | 島の案内・スポット／島あそび（札・景品） | `scene_konron.js:527`、`island_play_diary.js:15` |
| 🌇 | 8 | 島あそび（札・景品） | `island_play_diary.js:15`、`island_play_fishing.js:23` |
| 🌊 | 8 | レース・予想／暮らし（資産・スキル）／竜スカウト | `shingan_race.js:19`、`data_assets.js:870` |
| 🍚 | 8 | 暮らし（資産・スキル） | `ui_meta.js:352`、`data_assets.js:705` |
| 🍧 | 8 | モール（売場・冒険）／島の案内・スポット／食事・空腹 | `mall_rpg.js:1397`、`scene_konron.js:239` |
| 🎤 | 8 | 配信・SNS（投稿含む）／暮らし（資産・スキル） | `sns.js:131`、`ui_assets.js:361` |
| 💸 | 8 | 食事・空腹／モール（売場・冒険） | `hunger.js:131`、`mall_rpg.js:104` |
| 📔 | 8 | 島あそび（札・景品）／島の案内・スポット／モール（売場・冒険） | `island_play_diary.js:313`、`ui_konron_map.js:332` |
| 🖼 | 8 | 暮らし（資産・スキル）／島あそび（札・景品）／ポロ・竜図鑑 | `data_assets.js:790`、`ui_konron_map.js:365` |
| 🗣 | 8 | 竜スカウト | `scout_stalk.js:164`、`data_scout.js:85` |
| 🧪 | 8 | モール（売場・冒険） | `mall_rpg.js:1091`、`mall_express.js:215` |
| 🪨 | 8 | 島の案内・スポット／竜スカウト／島あそび（札・景品） | `scene_konron.js:1107`、`data_scout.js:21` |
| 🛖 | 8 | 島の案内・スポット | `scene_konron.js:370` |
| 🌅 | 7 | モール（売場・冒険）／物語・会話・進行／ホーム・目標・進行 | `mall_rpg.js:330`、`data_story_events.js:26` |
| 🎬 | 7 | 暮らし（資産・スキル）／物語・会話・進行／ホーム・目標・進行 | `data_assets.js:818`、`ui_story.js:363` |
| 🎰 | 7 | モール（売場・冒険）／共通UI・レース・ヘルプ | `mall_rpg.js:1686`、`ui_render.js:1074` |
| 🏗 | 7 | 共通UI・各種案内 | `island.js:14`、`ui_economy.js:118` |
| 🏙 | 7 | 島の案内・スポット／暮らし（資産・スキル） | `scene_konron.js:133`、`data_assets.js:850` |
| 💖 | 7 | モール（売場・冒険）／ホーム・目標・進行 | `mall_rpg.js:65`、`ui_home.js:942` |
| 🚪 | 7 | モール（売場・冒険） | `mall_express.js:111`、`mall_rpg.js:2215` |
| ⭐ | 6 | モール（売場・冒険）／島あそび（札・景品） | `mall_rpg.js:1463`、`epilogue_engine.js:368` |
| 🎀 | 6 | モール（売場・冒険）／島あそび（札・景品） | `mall_rpg.js:53`、`island_play_omiyage.js:64` |
| 🏛 | 6 | 島の案内・スポット／暮らし（資産・スキル） | `scene_konron.js:80`、`data_assets.js:855` |
| 🏞 | 6 | 島の案内・スポット／レース・予想 | `ui_konron_map.js:19`、`photo_game.js:26` |
| 💛 | 6 | 共通UI・レース・ヘルプ／暮らし（資産・スキル）／ホーム・目標・進行 | `ui_render.js:645`、`ui_assets.js:162` |
| 💤 | 6 | 竜スカウト／モール（売場・冒険）／ポロ・竜図鑑 | `scout_stalk.js:640`、`mall_express.js:336` |
| 💫 | 6 | モール（売場・冒険）／レース・予想 | `mall_rpg.js:228`、`race_canvas.js:5570` |
| 📈 | 6 | モール（売場・冒険）／暮らし（資産・スキル）／紀行（記事・連載） | `mall_rpg.js:539`、`data_assets.js:211` |
| 🔇 | 6 | 共通UI・レース・ヘルプ／物語・会話・進行／ホーム・目標・進行 | `ui_render.js:540`、`ending_engine.js:361` |
| 🔭 | 6 | ホーム・目標・進行 | `progression.js:68` |
| 🔮 | 6 | レース・予想／モール（売場・冒険）／配信・SNS（投稿含む） | `shingan_race.js:394`、`mall_rpg.js:1464` |
| 🫳 | 6 | ポロ・竜図鑑 | `poro.js:520` |
| 🛏 | 6 | 暮らし（資産・スキル）／ホーム・目標・進行／モール（売場・冒険） | `data_assets.js:693`、`goals.js:228` |
| ⚡ | 5 | モール（売場・冒険）／レース・予想／共通UI・レース・ヘルプ | `mall_rpg.js:210`、`shingan_race.js:35` |
| 🍄 | 5 | 竜スカウト／島あそび（札・景品） | `data_scout.js:143`、`island_play_omiyage.js:28` |
| 🍳 | 5 | 暮らし（資産・スキル）／食事・空腹 | `data_assets.js:208`、`meals.js:100` |
| 🍴 | 5 | 暮らし（資産・スキル） | `ui_meta.js:412`、`data_assets.js:765` |
| 🍵 | 5 | 島の案内・スポット／暮らし（資産・スキル）／モール（売場・冒険） | `scene_konron.js:190`、`data_assets.js:214` |
| 🎡 | 5 | モール（売場・冒険） | `mall_rpg.js:261`、`mall_view_3d.js:367` |
| 🏟 | 5 | 島の案内・スポット／暮らし（資産・スキル）／紀行（記事・連載） | `scene_konron.js:126`、`data_assets.js:846` |
| 🏮 | 5 | 島あそび（札・景品）／島の案内・スポット | `costume_missions.js:87`、`island_play_omiyage.js:20` |
| 👁 | 5 | 竜スカウト／共通UI・レース・ヘルプ | `ui_render.js:450`、`data_scout.js:110` |
| 👛 | 5 | モール（売場・冒険） | `mall_rpg.js:55` |
| 👜 | 5 | モール（売場・冒険）／暮らし（資産・スキル） | `mall_rpg.js:244`、`data_assets.js:771` |
| 📏 | 5 | 共通UI・レース・ヘルプ | `ui_render.js:2343` |
| 🔓 | 5 | 共通UI・レース・ヘルプ／ホーム・目標・進行／暮らし（資産・スキル） | `ui_render.js:640`、`progression.js:311` |
| 🤍 | 5 | 配信・SNS（投稿含む）／ポロ・竜図鑑／ホーム・目標・進行 | `ui_sns.js:180`、`poro.js:432` |
| 🤝 | 5 | 竜スカウト／暮らし（資産・スキル）／共通UI・レース・ヘルプ | `scout_stalk.js:529`、`ui_assets.js:673` |
| 🚶 | 5 | 島の案内・スポット | `scene_konron.js:626`、`island_tour.js:171` |
| ✉ | 4 | 配信・SNS（投稿含む）／紀行（記事・連載） | `ui_sns.js:48`、`ui_kiko.js:657` |
| 🌀 | 4 | 竜スカウト／モール（売場・冒険）／レース・予想 | `data_scout.js:107`、`mall_rpg.js:210` |
| 🌦 | 4 | 島あそび（札・景品） | `island_play_diary.js:15`、`island_play_fishing.js:23` |
| 🌴 | 4 | モール（売場・冒険）／島の案内・スポット／ホーム・目標・進行 | `mall_rpg.js:1641`、`scene_konron.js:1112` |
| 🍡 | 4 | 竜スカウト／食事・空腹／ポロ・竜図鑑 | `data_scout_topics.js:17`、`meals.js:35` |
| 🍩 | 4 | モール（売場・冒険）／ポロ・竜図鑑／ホーム・目標・進行 | `mall_rpg.js:1419`、`poro_gourmet.js:85` |
| 🍱 | 4 | 暮らし（資産・スキル）／モール（売場・冒険） | `data_assets.js:691`、`mall_rpg.js:325` |
| 🍲 | 4 | 食事・空腹／暮らし（資産・スキル） | `meals.js:54`、`data_assets.js:725` |
| 🎒 | 4 | 島の案内・スポット／モール（売場・冒険） | `island_tour.js:692`、`mall_rpg.js:2793` |
| 🎓 | 4 | 暮らし（資産・スキル） | `data_assets.js:852`、`ui_assets.js:396` |
| 🏡 | 4 | 暮らし（資産・スキル）／物語・会話・進行／ホーム・目標・進行 | `data_assets.js:775`、`data_story_events.js:84` |
| 🏨 | 4 | 島の案内・スポット | `scene_konron.js:67`、`ui_konron_map.js:22` |
| 🏯 | 4 | 暮らし（資産・スキル）／モール（売場・冒険） | `data_assets.js:840`、`mall_rpg.js:1661` |
| 🏷 | 4 | 島あそび（札・景品）／モール（売場・冒険） | `ui_sns.js:475`、`island_play_photoquiz.js:544` |
| 💃 | 4 | モール（売場・冒険）／竜スカウト | `mall_rpg.js:245`、`data_scout.js:109` |
| 💍 | 4 | モール（売場・冒険）／暮らし（資産・スキル） | `mall_rpg.js:1436`、`data_assets.js:776` |
| 💦 | 4 | レース・予想／島の案内・スポット／モール（売場・冒険） | `race_canvas.js:4347`、`scene_konron.js:1118` |
| 💨 | 4 | 竜スカウト／レース・予想 | `data_scout.js:108`、`race_canvas.js:356` |
| 💪 | 4 | 暮らし（資産・スキル）／モール（売場・冒険） | `data_assets.js:205`、`mall_express.js:23` |
| 📓 | 4 | 竜スカウト／ポロ・竜図鑑 | `ui_scout.js:339`、`poro.js:646` |
| 🔁 | 4 | 物語・会話・進行／ポロ・竜図鑑 | `ending_engine.js:319`、`poro_gourmet.js:503` |
| 🕊 | 4 | モール（売場・冒険）／竜スカウト | `mall_rpg.js:1640`、`ui_render.js:1804` |
| 🗼 | 4 | 暮らし（資産・スキル）／共通UI・レース・ヘルプ | `data_assets.js:191`、`ui_collection_score.js:74` |
| 🧳 | 4 | 暮らし（資産・スキル）／島の案内・スポット | `data_assets.js:726`、`island_tour.js:527` |
| 🧺 | 4 | 暮らし（資産・スキル）／モール（売場・冒険）／島の案内・スポット | `data_assets.js:696`、`mall_rpg.js:1442` |
| 🩺 | 4 | 共通UI・レース・ヘルプ／暮らし（資産・スキル） | `ui_render.js:1380`、`data_assets.js:783` |
| 🪶 | 4 | 島の案内・スポット／竜スカウト／島あそび（札・景品） | `scene_konron.js:1104`、`data_scout.js:164` |
| 😊 | 4 | モール（売場・冒険）／ポロ・竜図鑑／共通UI・レース・ヘルプ | `ui_mall.js:310`、`poro_gourmet.js:30` |
| 😌 | 4 | モール（売場・冒険）／竜スカウト | `mall_rpg.js:323`、`data_scout.js:75` |
| 🚗 | 4 | 暮らし（資産・スキル） | `data_assets.js:738`、`lifetree_engine.js:21` |
| 🛋 | 4 | 暮らし（資産・スキル） | `data_assets.js:722`、`costume_missions.js:98` |
| 🆕 | 4 | 共通UI・レース・ヘルプ／島あそび（札・景品）／モール（売場・冒険） | `ui_render.js:1664`、`island_play_omiyage.js:415` |
| ⌚ | 3 | 暮らし（資産・スキル）／モール（売場・冒険） | `data_assets.js:742`、`mall_rpg.js:1432` |
| ⏸ | 3 | レース・予想／モール・冒険 | `race_canvas.js:2106`、`mall_rpg.js:1966` |
| ⚙ | 3 | 物語・会話・進行／ホーム・目標・進行／共通UI・レース・ヘルプ | `dialogue.js:63`、`ui_home.js:651` |
| ⛵ | 3 | 暮らし（資産・スキル）／島の案内・スポット | `data_assets.js:797`、`ui_konron_map.js:14` |
| ✊ | 3 | モール（売場・冒険） | `mall_rpg.js:1236` |
| 🌬 | 3 | 島あそび（札・景品） | `island_play_diary.js:15`、`island_play_fishing.js:23` |
| 🍰 | 3 | 暮らし（資産・スキル）／モール（売場・冒険）／食事・空腹 | `data_assets.js:719`、`mall_rpg.js:1441` |
| 🍷 | 3 | 暮らし（資産・スキル） | `data_assets.js:748` |
| 🍹 | 3 | モール（売場・冒険） | `mall_rpg.js:1411` |
| 🎏 | 3 | 島あそび（札・景品）／モール（売場・冒険） | `island_play_omiyage.js:51`、`island_play_residents.js:596` |
| 🎴 | 3 | 共通UI・レース・ヘルプ／島あそび（札・景品） | `ui_render.js:2667`、`island_play_omiyage.js:36` |
| 🎵 | 3 | 竜スカウト／共通UI・レース・ヘルプ | `data_scout.js:84`、`scout_stalk.js:380` |
| 👒 | 3 | モール（売場・冒険） | `mall_rpg.js:1400` |
| 👤 | 3 | 配信・SNS（投稿含む）／モール（売場・冒険） | `ui_sns.js:69`、`ui_mall.js:511` |
| 👾 | 3 | モール（売場・冒険）／ポロ・竜図鑑 | `mall_rpg.js:860`、`dex_view.js:61` |
| 💚 | 3 | モール（売場・冒険）／ホーム・目標・進行 | `mall_rpg.js:210`、`ui_home.js:1039` |
| 📉 | 3 | 紀行（記事・連載） | `kiko_articles.js:201` |
| 📋 | 3 | 島の案内・スポット／ホーム・目標・進行／共通UI・レース・ヘルプ | `scene_konron.js:444`、`ui_home.js:1192` |
| 📌 | 3 | 紀行（記事・連載）／配信・SNS（投稿含む） | `epilogue_engine.js:144`、`ui_kiko.js:573` |
| 📡 | 3 | 暮らし（資産・スキル）／共通UI・レース・ヘルプ | `data_assets.js:860`、`event_registry.js:418` |
| 🔔 | 3 | ポロ・竜図鑑／島の案内・スポット／共通UI・レース・ヘルプ | `poro_gourmet.js:88`、`scene_konron.js:1105` |
| 🗓 | 3 | モール（売場・冒険） | `mall_rpg.js:445` |
| 🤖 | 3 | モール（売場・冒険） | `mall_rpg.js:250` |
| 🥕 | 3 | ホーム・目標・進行 | `ui_home.js:942` |
| 🧝 | 3 | モール（売場・冒険） | `mall_rpg.js:1647`、`ui_mall_rpg.js:36` |
| 🧥 | 3 | 暮らし（資産・スキル） | `data_assets.js:688` |
| 🧦 | 3 | 暮らし（資産・スキル）／島の案内・スポット | `data_assets.js:675`、`scene_konron.js:1101` |
| 🧰 | 3 | モール（売場・冒険） | `mall_rpg.js:1730`、`ui_mall_rpg.js:142` |
| 🧵 | 3 | 島あそび（札・景品）／島の案内・スポット／配信・SNS（投稿含む） | `island_play_omiyage.js:63`、`scene_konron.js:1114` |
| 🪑 | 3 | 暮らし（資産・スキル） | `data_assets.js:686` |
| 🪴 | 3 | モール（売場・冒険）／暮らし（資産・スキル） | `mall_rpg.js:1397`、`data_assets.js:728` |
| 🫧 | 3 | 竜スカウト／島あそび（札・景品） | `data_scout.js:158`、`island_play_omiyage.js:67` |
| 🚚 | 3 | 暮らし（資産・スキル） | `ui_assets.js:117` |
| 🚧 | 3 | モール（売場・冒険） | `mall_rpg.js:463`、`mall_view_3d.js:371` |
| 🚩 | 3 | 島あそび（札・景品） | `island_play_residents.js:125`、`island_play_omiyage.js:34` |
| 🚫 | 3 | 竜スカウト／共通UI・レース・ヘルプ | `scout_stalk.js:698`、`ui_render.js:312` |
| 🛡 | 3 | モール（売場・冒険） | `mall_rpg.js:1226`、`epilogue_engine.js:142` |
| ⌛ | 2 | 竜スカウト | `scout_stalk.js:625` |
| ⏱ | 2 | ポロ・図鑑 | `poro_gourmet.js:143` |
| ⛰ | 2 | レース・予想 | `race_canvas.js:352`、`ui_render.js:1803` |
| ⛴ | 2 | 島の案内・スポット | `scene_konron.js:69` |
| ✈ | 2 | 暮らし（資産・スキル）／配信・SNS（投稿含む） | `data_assets.js:774`、`ui_sns.js:181` |
| ❄ | 2 | モール（売場・冒険）／レース・予想 | `mall_rpg.js:210`、`shingan_race.js:55` |
| ⬆ | 2 | モール（売場・冒険） | `mall_rpg.js:107` |
| 🌃 | 2 | イベント・コンテンツ側の表示候補 | `ui_economy.js:18` |
| 🌆 | 2 | 共通UI・レース・ヘルプ | `ui_economy.js:17`、`ui_render.js:2221` |
| 🌉 | 2 | 暮らし（資産・スキル）／レース・予想 | `data_assets.js:854`、`race_canvas.js:359` |
| 🌭 | 2 | 食事・空腹 | `meals.js:39` |
| 🌰 | 2 | 島あそび（札・景品）／ポロ・竜図鑑 | `island_play_omiyage.js:39`、`poro_gourmet.js:82` |
| 🌼 | 2 | 島あそび（札・景品）／島の案内・スポット | `island_play_omiyage.js:50`、`scene_konron.js:1102` |
| 🌽 | 2 | 食事・空腹／配信・SNS（投稿含む） | `meals.js:173`、`sns.js:130` |
| 🍇 | 2 | 暮らし（資産・スキル）／ポロ・竜図鑑 | `data_assets.js:827`、`poro_gourmet.js:81` |
| 🍗 | 2 | 暮らし（資産・スキル）／食事・空腹 | `data_assets.js:701`、`meals.js:245` |
| 🍛 | 2 | 食事・空腹 | `meals.js:57` |
| 🍞 | 2 | 暮らし（資産・スキル）／食事・空腹 | `data_assets.js:672`、`meals.js:51` |
| 🍣 | 2 | 暮らし（資産・スキル） | `data_assets.js:737` |
| 🍤 | 2 | モール（売場・冒険）／食事・空腹 | `mall_rpg.js:1417`、`meals.js:146` |
| 🍫 | 2 | モール（売場・冒険）／食事・空腹 | `mall_rpg.js:1435`、`meals.js:106` |
| 🍬 | 2 | 竜スカウト／食事・空腹 | `data_scout.js:99`、`meals.js:181` |
| 🍸 | 2 | 暮らし（資産・スキル）／島の案内・スポット | `data_assets.js:759`、`scene_konron.js:448` |
| 🍾 | 2 | 暮らし（資産・スキル）／島あそび（札・景品） | `data_assets.js:770`、`island_play_omiyage.js:66` |
| 🎋 | 2 | 島あそび（札・景品）／島の案内・スポット | `island_play_omiyage.js:46`、`scene_konron.js:1109` |
| 🎩 | 2 | 暮らし（資産・スキル）／島の案内・スポット | `data_assets.js:813`、`scene_konron.js:1122` |
| 🎪 | 2 | モール（売場・冒険） | `mall_rpg.js:329` |
| 🎮 | 2 | 暮らし（資産・スキル） | `data_assets.js:718`、`ui_collection_score.js:64` |
| 🎶 | 2 | モール（売場・冒険）／島の案内・スポット | `mall_rpg.js:1452`、`scene_konron.js:1145` |
| 🎻 | 2 | 暮らし（資産・スキル） | `data_assets.js:798` |
| 🏎 | 2 | 暮らし（資産・スキル） | `data_assets.js:804` |
| 🏪 | 2 | イベント・コンテンツ側の表示候補 | `island.js:20`、`ui_economy.js:15` |
| 🏺 | 2 | 配信・SNS（投稿含む） | `sns.js:545` |
| 🐬 | 2 | モール（売場・冒険） | `mall_rpg.js:326` |
| 👏 | 2 | 竜スカウト／配信・SNS（投稿含む） | `data_scout.js:87`、`sns.js:47` |
| 👔 | 2 | 暮らし（資産・スキル） | `data_assets.js:764` |
| 👟 | 2 | 暮らし（資産・スキル） | `data_assets.js:724` |
| 💄 | 2 | 暮らし（資産・スキル）／モール（売場・冒険） | `data_assets.js:749`、`mall_rpg.js:1439` |
| 💕 | 2 | モール（売場・冒険）／ポロ・竜図鑑 | `mall_rpg.js:2456`、`poro.js:432` |
| 💺 | 2 | 暮らし（資産・スキル）／モール（売場・冒険） | `data_assets.js:747`、`mall_express.js:49` |
| 📄 | 2 | 島の案内・スポット／紀行（記事・連載） | `scene_konron.js:1120`、`ui_kiko.js:526` |
| 📐 | 2 | 共通UI・レース・ヘルプ | `screen_adjust.js:78`、`ui_render.js:1159` |
| 📚 | 2 | 暮らし（資産・スキル） | `data_assets.js:220` |
| 📝 | 2 | 共通UI・レース・ヘルプ | `ui_render.js:1926` |
| 🔖 | 2 | 配信・SNS（投稿含む） | `ui_sns.js:181` |
| 🔼 | 2 | モール（売場・冒険） | `mall_rpg.js:1868` |
| 🕯 | 2 | モール（売場・冒険） | `mall_rpg.js:1458`、`scene_konron.js:1108` |
| 🤫 | 2 | 竜スカウト | `data_scout.js:89` |
| 🤲 | 2 | 暮らし（資産・スキル）／竜スカウト | `data_assets.js:223`、`data_scout.js:76` |
| 🥂 | 2 | 暮らし（資産・スキル）／モール（売場・冒険） | `data_assets.js:842`、`mall_rpg.js:1457` |
| 🥖 | 2 | 島の案内・スポット | `costume_missions.js:32`、`scene_konron.js:1149` |
| 🥚 | 2 | 暮らし（資産・スキル）／食事・空腹 | `data_assets.js:687`、`meals.js:48` |
| 🥟 | 2 | 食事・空腹 | `meals.js:119` |
| 🥢 | 2 | 食事・空腹 | `meals.js:18`、`ui_meta.js:302` |
| 🦁 | 2 | モール（売場・冒険） | `mall_rpg.js:258` |
| 🦐 | 2 | モール（売場・冒険）／食事・空腹 | `mall_rpg.js:1428`、`meals.js:207` |
| 🧊 | 2 | 暮らし（資産・スキル）／竜スカウト | `data_assets.js:716`、`data_scout.js:93` |
| 🧍 | 2 | 竜スカウト／島の案内・スポット | `data_scout.js:80`、`scene_konron.js:1420` |
| 🧒 | 2 | モール（売場・冒険）／配信・SNS（投稿含む） | `mall_rpg.js:242`、`sns.js:282` |
| 🧖 | 2 | 暮らし（資産・スキル） | `data_assets.js:708` |
| 🧘 | 2 | 暮らし（資産・スキル）／モール（売場・冒険） | `data_assets.js:217`、`mall_rpg.js:52` |
| 🧣 | 2 | 島あそび（札・景品）／モール（売場・冒険） | `island_play_omiyage.js:47`、`mall_rpg.js:1433` |
| 🧭 | 2 | 竜スカウト／モール（売場・冒険） | `data_scout_topics.js:16`、`mall_rpg.js:1426` |
| 🧴 | 2 | 暮らし（資産・スキル）／モール（売場・冒険） | `data_assets.js:692`、`mall_rpg.js:1434` |
| 🧸 | 2 | モール（売場・冒険） | `mall_rpg.js:1443` |
| 🧹 | 2 | 暮らし（資産・スキル） | `data_assets.js:720` |
| 🪞 | 2 | 竜スカウト／共通UI・レース・ヘルプ | `data_scout.js:102`、`ui_render.js:1491` |
| 🪧 | 2 | 島あそび（札・景品）／島の案内・スポット | `island_play_residents.js:596`、`scene_konron.js:1121` |
| 🪵 | 2 | 島あそび（札・景品）／島の案内・スポット | `island_play_omiyage.js:37`、`scene_konron.js:1102` |
| 🪸 | 2 | 竜スカウト／島の案内・スポット | `data_scout.js:159`、`scene_konron.js:1110` |
| 🫀 | 2 | 共通UI・レース・ヘルプ | `ui_render.js:2463` |
| 😵 | 2 | モール（売場・冒険）／ポロ・竜図鑑 | `mall_rpg.js:229`、`poro_gourmet.js:448` |
| 🙂 | 2 | モール（売場・冒険）／共通UI・レース・ヘルプ | `ui_mall.js:310`、`ui_render.js:1483` |
| 🚀 | 2 | 暮らし（資産・スキル） | `data_assets.js:841` |
| 🚁 | 2 | 暮らし（資産・スキル） | `data_assets.js:793` |
| 🚄 | 2 | 暮らし（資産・スキル） | `data_assets.js:745` |
| 🚙 | 2 | 暮らし（資産・スキル） | `data_assets.js:762` |
| 🛁 | 2 | 暮らし（資産・スキル） | `data_assets.js:681` |
| 🛠 | 2 | 共通UI・各種案内 | `ui_render.js:1132` |
| 🛰 | 2 | 暮らし（資産・スキル） | `data_assets.js:851` |
| 🟡 | 2 | 竜スカウト | `scout_stalk.js:163` |
| 🈵 | 2 | 食事・空腹 | `hunger.js:196`、`ui_meta.js:483` |
| ↩ | 1 | 竜スカウト | `data_scout.js:92` |
| ⏭ | 1 | 共通UI・各種案内 | `ui_render.js:4093` |
| ⏰ | 1 | モール（売場・冒険） | `ui_mall.js:427` |
| ⏳ | 1 | 竜スカウト | `data_scout.js:94` |
| ☑ | 1 | 暮らし・資産 | `ui_assets.js:548` |
| ☔ | 1 | 暮らし（資産・スキル） | `data_assets.js:699` |
| ⚓ | 1 | 島の案内・スポット | `scene_konron.js:1115` |
| ⛅ | 1 | モール（売場・冒険） | `mall_rpg.js:1639` |
| ⛩ | 1 | 島の案内・スポット | `scene_konron.js:254` |
| ⛱ | 1 | モール（売場・冒険） | `mall_rpg.js:1403` |
| ⛲ | 1 | イベント・コンテンツ側の表示候補 | `island.js:39` |
| ⛷ | 1 | 暮らし（資産・スキル） | `data_assets.js:772` |
| ✋ | 1 | 竜スカウト | `data_scout.js:77` |
| ✔ | 1 | 配信・SNS | `ui_sns.js:447` |
| 🃏 | 1 | 共通UI・レース・ヘルプ | `ui_render.js:2021` |
| 🌈 | 1 | 島の案内・スポット | `scene_konron.js:1146` |
| 🌏 | 1 | 暮らし（資産・スキル） | `data_assets.js:882` |
| 🌐 | 1 | 暮らし（資産・スキル） | `data_assets.js:874` |
| 🌧 | 1 | 物語・会話・進行 | `data_story_events.js:47` |
| 🌶 | 1 | ポロ・竜図鑑 | `poro_gourmet.js:87` |
| 🍀 | 1 | モール（売場・冒険） | `mall_rpg.js:54` |
| 🍅 | 1 | 食事・空腹 | `meals.js:233` |
| 🍉 | 1 | モール（売場・冒険） | `mall_rpg.js:1404` |
| 🍋 | 1 | 島の案内・スポット | `scene_konron.js:1103` |
| 🍌 | 1 | 食事・空腹 | `meals.js:135` |
| 🍎 | 1 | 竜スカウト | `data_scout.js:96` |
| 🍝 | 1 | 食事・空腹 | `meals.js:68` |
| 🍠 | 1 | ポロ・竜図鑑 | `poro_gourmet.js:83` |
| 🍦 | 1 | 暮らし（資産・スキル） | `data_assets.js:710` |
| 🍮 | 1 | 食事・空腹 | `meals.js:80` |
| 🎆 | 1 | 暮らし（資産・スキル） | `data_assets.js:876` |
| 🎈 | 1 | ポロ・竜図鑑 | `poro_gourmet.js:88` |
| 🎐 | 1 | 島あそび（札・景品） | `island_play_omiyage.js:35` |
| 🎖 | 1 | 島あそび | `island_play_omiyage.js:411` |
| 🎙 | 1 | 物語・会話 | `ui_story.js:165` |
| 🎚 | 1 | 共通UI・各種案内 | `ui_render.js:1150` |
| 🎞 | 1 | 撮影・採点 | `photo_game.js:28` |
| 🎢 | 1 | 暮らし（資産・スキル） | `data_assets.js:838` |
| 🎧 | 1 | 暮らし（資産・スキル） | `data_assets.js:703` |
| 🎨 | 1 | 暮らし（資産・スキル） | `data_assets.js:825` |
| 🎲 | 1 | モール（売場・冒険） | `mall_rpg.js:3018` |
| 🎸 | 1 | 暮らし（資産・スキル） | `data_assets.js:766` |
| 🏄 | 1 | モール（売場・冒険） | `mall_rpg.js:323` |
| 🏇 | 1 | 暮らし（資産・スキル） | `data_assets.js:820` |
| 🏊 | 1 | モール（売場・冒険） | `mall_rpg.js:324` |
| 🏌 | 1 | 暮らし（資産・スキル） | `data_assets.js:791` |
| 🏔 | 1 | 暮らし（資産・スキル） | `data_assets.js:816` |
| 🏕 | 1 | イベント・コンテンツ側の表示候補 | `ui_economy.js:13` |
| 🏢 | 1 | 暮らし（資産・スキル） | `data_assets.js:779` |
| 🏥 | 1 | 暮らし（資産・スキル） | `data_assets.js:853` |
| 🏭 | 1 | イベント・コンテンツ側の表示候補 | `island.js:45` |
| 🏰 | 1 | 暮らし（資産・スキル） | `data_assets.js:823` |
| 🐈 | 1 | 島の案内・スポット | `scene_konron.js:1136` |
| 🐎 | 1 | 暮らし（資産・スキル） | `data_assets.js:808` |
| 🐙 | 1 | 食事・空腹 | `meals.js:169` |
| 🐠 | 1 | モール（売場・冒険） | `mall_rpg.js:1425` |
| 🐣 | 1 | 紀行（記事・連載） | `ui_kiko.js:595` |
| 🐱 | 1 | 暮らし（資産・スキル） | `data_assets.js:746` |
| 🐴 | 1 | 暮らし（資産・スキル） | `data_assets.js:836` |
| 🐶 | 1 | 暮らし（資産・スキル） | `data_assets.js:761` |
| 👁‍🗨 | 1 | レース・予想 | `shingan_race.js:346` |
| 👃 | 1 | イベント・コンテンツ側の表示候補 | `ui_meta.js:383` |
| 👙 | 1 | モール（売場・冒険） | `mall_rpg.js:1408` |
| 👝 | 1 | 島あそび（札・景品） | `island_play_omiyage.js:42` |
| 👶 | 1 | モール（売場・冒険） | `mall_rpg.js:240` |
| 👹 | 1 | モール（売場・冒険） | `mall_rpg.js:836` |
| 💁‍♀ | 1 | モール（売場・冒険） | `mall_rpg.js:1816` |
| 💆 | 1 | 暮らし（資産・スキル） | `data_assets.js:767` |
| 💈 | 1 | 暮らし（資産・スキル） | `data_assets.js:727` |
| 💐 | 1 | モール（売場・冒険） | `mall_rpg.js:1447` |
| 💔 | 1 | モール（売場・冒険） | `mall_express.js:272` |
| 💙 | 1 | ホーム・目標・進行 | `ui_home.js:1039` |
| 💞 | 1 | ポロ・竜図鑑 | `poro.js:432` |
| 💠 | 1 | 島あそび（札・景品） | `island_play_omiyage.js:59` |
| 💭 | 1 | 島の案内・スポット | `scene_konron.js:827` |
| 💳 | 1 | 暮らし（資産・スキル） | `data_assets.js:794` |
| 📅 | 1 | モール（売場・冒険） | `mall_rpg.js:3101` |
| 📯 | 1 | 島の案内・スポット | `scene_konron.js:1153` |
| 📺 | 1 | 暮らし（資産・スキル） | `data_assets.js:721` |
| 📻 | 1 | 暮らし（資産・スキル） | `data_assets.js:685` |
| 📽 | 1 | 暮らし（資産・スキル） | `data_assets.js:757` |
| 🔄 | 1 | 共通UI・レース・ヘルプ | `ui_render.js:1209` |
| 🔌 | 1 | 暮らし（資産・スキル） | `data_assets.js:680` |
| 🔎 | 1 | 竜スカウト | `ui_scout.js:182` |
| 🔙 | 1 | 竜スカウト | `data_scout.js:74` |
| 🔢 | 1 | 島あそび（札・景品） | `island_play_omiyage.js:33` |
| 🔩 | 1 | 島の案内・スポット | `scene_konron.js:1120` |
| 🔹 | 1 | 島あそび（札・景品） | `island_play_omiyage.js:58` |
| 🕐 | 1 | モール（売場・冒険） | `ui_mall.js:427` |
| 🕰 | 1 | 島・スポット | `scene_konron.js:1121` |
| 🕶 | 1 | モール（売場・冒険） | `mall_rpg.js:1407` |
| 🕹 | 1 | 暮らし（資産・スキル） | `data_assets.js:744` |
| 🗻 | 1 | 竜スカウト | `data_scout.js:165` |
| 🗽 | 1 | 暮らし（資産・スキル） | `data_assets.js:877` |
| 🗿 | 1 | 暮らし（資産・スキル） | `data_assets.js:859` |
| 🤤 | 1 | 竜スカウト | `data_scout.js:58` |
| 🤳 | 1 | モール（売場・冒険） | `mall_rpg.js:238` |
| 🤿 | 1 | 竜スカウト | `data_scout.js:160` |
| 🥘 | 1 | 食事・空腹 | `meals.js:62` |
| 🥥 | 1 | モール（売場・冒険） | `mall_rpg.js:1416` |
| 🥦 | 1 | 暮らし（資産・スキル） | `data_assets.js:714` |
| 🥫 | 1 | 暮らし（資産・スキル） | `data_assets.js:674` |
| 🥭 | 1 | 島あそび（札・景品） | `island_play_omiyage.js:61` |
| 🥰 | 1 | 竜スカウト | `data_scout.js:46` |
| 🥱 | 1 | 竜スカウト | `data_scout.js:55` |
| 🥺 | 1 | 竜スカウト | `data_scout.js:40` |
| 🥾 | 1 | 竜スカウト | `data_scout.js:153` |
| 🦀 | 1 | 島の案内・スポット | `scene_konron.js:1112` |
| 🦑 | 1 | 食事・空腹 | `meals.js:123` |
| 🦓 | 1 | 暮らし（資産・スキル） | `data_assets.js:830` |
| 🦩 | 1 | モール（売場・冒険） | `mall_rpg.js:1410` |
| 🦴 | 1 | 竜スカウト | `data_scout.js:106` |
| 🧀 | 1 | 食事・空腹 | `meals.js:160` |
| 🧁 | 1 | 食事・空腹 | `meals.js:239` |
| 🧂 | 1 | 島あそび（札・景品） | `island_play_omiyage.js:60` |
| 🧎 | 1 | 竜スカウト | `data_scout.js:72` |
| 🧑‍✈ | 1 | 暮らし（資産・スキル） | `data_assets.js:819` |
| 🧑‍🌾 | 1 | 物語・会話・進行 | `dialogue.js:62` |
| 🧑‍🍳 | 1 | 暮らし（資産・スキル） | `data_assets.js:773` |
| 🧑‍🎨 | 1 | 暮らし（資産・スキル） | `data_assets.js:796` |
| 🧗 | 1 | 竜スカウト | `data_scout.js:148` |
| 🧡 | 1 | ホーム・目標・進行 | `ui_home.js:1039` |
| 🧢 | 1 | 島の案内・スポット | `scene_konron.js:1106` |
| 🧤 | 1 | 暮らし（資産・スキル） | `data_assets.js:684` |
| 🧧 | 1 | モール（売場・冒険） | `mall_express.js:20` |
| 🧩 | 1 | 共通UI・レース・ヘルプ | `ui_render.js:1289` |
| 🧮 | 1 | 共通UI・レース・ヘルプ | `ui_render.js:4500` |
| 🧱 | 1 | モール（売場・冒険） | `mall_rpg.js:719` |
| 🧻 | 1 | 暮らし（資産・スキル） | `data_assets.js:673` |
| 🧼 | 1 | 暮らし（資産・スキル） | `data_assets.js:682` |
| 🧾 | 1 | 紀行（記事・連載） | `kiko_articles.js:496` |
| 🩲 | 1 | 暮らし（資産・スキル） | `data_assets.js:677` |
| 🩴 | 1 | モール（売場・冒険） | `mall_rpg.js:1401` |
| 🪁 | 1 | 島の案内・スポット | `scene_konron.js:1111` |
| 🪂 | 1 | レース・予想 | `shingan_race.js:21` |
| 🪒 | 1 | 暮らし（資産・スキル） | `data_assets.js:704` |
| 🪕 | 1 | モール（売場・冒険） | `mall_rpg.js:1449` |
| 🪝 | 1 | 島の案内・スポット | `scene_konron.js:1113` |
| 🪢 | 1 | 島あそび（札・景品） | `island_play_omiyage.js:52` |
| 🪣 | 1 | 島の案内・スポット | `scene_konron.js:1114` |
| 🪥 | 1 | 暮らし（資産・スキル） | `data_assets.js:676` |
| 🪱 | 1 | 暮らし（資産・スキル） | `data_assets.js:670` |
| 🫂 | 1 | 竜スカウト | `data_scout.js:78` |
| 🫖 | 1 | モール（売場・冒険） | `mall_rpg.js:1440` |
| 🫘 | 1 | 食事・空腹 | `meals.js:187` |
| 🫙 | 1 | 島あそび（札・景品） | `island_play_omiyage.js:21` |
| 🫥 | 1 | 竜スカウト | `data_scout.js:37` |
| 😂 | 1 | 配信・SNS（投稿含む） | `sns.js:45` |
| 😅 | 1 | モール（売場・冒険） | `ui_mall.js:500` |
| 😆 | 1 | 竜スカウト | `data_scout.js:49` |
| 😋 | 1 | ポロ・竜図鑑 | `poro_gourmet.js:31` |
| 😗 | 1 | 竜スカウト | `data_scout.js:86` |
| 😢 | 1 | ポロ・竜図鑑 | `poro_gourmet.js:151` |
| 😤 | 1 | 竜スカウト | `data_scout.js:52` |
| 😮 | 1 | 配信・SNS（投稿含む） | `sns.js:46` |
| 😴 | 1 | 竜スカウト | `data_scout.js:61` |
| 😸 | 1 | 竜スカウト | `data_scout.js:88` |
| 😾 | 1 | 竜スカウト | `data_scout.js:34` |
| 🙇 | 1 | 竜スカウト | `data_scout.js:73` |
| 🙈 | 1 | 竜スカウト | `data_scout.js:81` |
| 🚕 | 1 | 暮らし（資産・スキル） | `data_assets.js:768` |
| 🚰 | 1 | 暮らし（資産・スキル） | `data_assets.js:671` |
| 🚲 | 1 | 暮らし（資産・スキル） | `data_assets.js:717` |
| 🛌 | 1 | 竜スカウト | `data_scout.js:79` |
| 🛎 | 1 | モール・冒険 | `ui_mall.js:428` |
| 🛕 | 1 | 暮らし（資産・スキル） | `data_assets.js:862` |
| 🛟 | 1 | モール（売場・冒険） | `mall_rpg.js:1409` |
| 🛥 | 1 | 暮らし（資産・スキル） | `data_assets.js:802` |
| 🛩 | 1 | 暮らし（資産・スキル） | `data_assets.js:835` |
| 🛫 | 1 | 暮らし（資産・スキル） | `data_assets.js:810` |
| 🛳 | 1 | 暮らし（資産・スキル） | `data_assets.js:858` |
| 🛶 | 1 | 島の案内・スポット | `scene_konron.js:323` |
| 🛸 | 1 | 暮らし（資産・スキル） | `data_assets.js:884` |
| 🟢 | 1 | モール（売場・冒険） | `mall_rpg.js:249` |

## 実機の範囲と再現条件

- ローカル版 20261206a を `http://localhost:8793/` で実行。Windows の Playwright Chromium を1ブラウザずつ使用。375×812を主とし、ホームを1366×900でも確認。Browserスキルは提供されていなかったため、依頼指定のPlaywrightを使用。起動フラグ `--mute-audio` とページ側の `Sfx.setMuted(true); RaceBgm.setMuted(true)` を併用した。
- タイトルの初期状態と、監査用コンテキストの進行・資産フラグで開く状態を切り替えた。監査用セーブの数値や通知はプレイ例であり、通常進行の再現結果ではない。画面ジャンプ先が一覧／ホームに戻った時は対象を開き直した。画面に無関係な初回チュートリアルは閉じてから撮影した。
- レースは新人競竜杯の実際の出走表、竜選択 0/1→1/1、投票券、観戦、結果、詳細分析を確認。島あそびは7本それぞれの本体画面を表示した。全レース・全スポットの個体差、ランダム報酬すべて、終章の公示後・本番・エンディング、別OSの見え方までは未確認。したがって、網羅の単位は依頼の画面系統と代表状態であり、全コンテンツ分岐の実機検証ではない。

### 実機で見分けたもの

- ホーム下タブには専用描画がある。DOMに残る絵文字を見て「全タブが見えている絵文字」とは判定しない。先に替えるのは、同じエリアで実際に表示されるレースボタン、財布、音量、配信リアクションと、専用描画が使えない場合のフォールバック。
- くらしツリーには枝色・選択枠・縦線がすでにある。問題はそれがないことではなく、枝の奥が同じ鍵と暗い前提文を並べる形になること。既存の色と線を活かし、解放の境界と次の一手を見分けられるようにする。
- 375pxでタイトル下部の左右のボタンが端に張りつき、「画面合わせ」の末尾が切れて見える。料理一覧では絵の直下の「0 / 44 品」がバーと同系色で読みづらい。レース実況では「新人競竜杯」の「杯」が次行に落ち、結果では右下の音量ボタンがコメントの行と重なる。アイコン差し替えと同時に、固定領域の幅、セーフエリア、文字コントラストを確認する。
- 投票券の紙面自体と竜図鑑のカードには既存の表現がある。投票券は紙面外の「💗 好み／📊 能力データ／🏁 レース展開／💰 うまみ」、図鑑は上部フィルタ・進捗と未発見状態を主な改修対象にする。

