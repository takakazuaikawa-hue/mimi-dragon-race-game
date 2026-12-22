// =============================================================================
// ui_home.js — ホーム（配信風トップ）画面（CODEMAP §6・分割第4弾）。
// =============================================================================
// ★ui_render.js から無改変で抽出：renderHome ＋ 専用helper（startMimiIdle / startDragonWarp /
//   _dailyMissionText ＋ _mimiGaze / _mimiIdleRAF）。中身は一切変えていない（686行を丸ごと移動）。
//   renderHome が呼ぶものは全てグローバル共有で不変（renderMeals/renderGoals=ui_meta、renderAssets=ui_assets、
//   renderStory=ui_story、renderMall/renderSettings/showMushinOverlay=ui_render、epilogue_engine 等は call-time）。
//   startDragonWarp/startMimiIdle は dragon_live2d.js からも参照されるがグローバルなので不変。
// =============================================================================

// ホームのミミのアイドル演出（研究反映：Inochi2D/Live2D系の手法を参考）。
// 多重サイン呼吸（非整数比で非反復）＋体重移動の揺れ＋位相ずらし＋バネ式視線追従。
// 単一rAFループで全軸を合成。ホームを離れる/要素が消えると自動停止（リーク無し）。表示演出のみ。
let _mimiGaze = { tx: 0, ty: 0, cx: 0, cy: 0, vx: 0, vy: 0 };
let _mimiIdleRAF = null;
function startMimiIdle(frame, img) {
  if (_mimiIdleRAF) { cancelAnimationFrame(_mimiIdleRAF); _mimiIdleRAF = null; }
  const amp = (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) ? 0 : 1;
  const TAU = Math.PI * 2;
  // ★省電力（2026-11-14・docs/STATUS_LEDGER.md「▶ いまの続き」21）：
  //   ①書き換えは約30コマ/秒（揺れは毎秒数px・呼吸は2%＝60コマでも30コマでも見た目は同じ。120Hz の端末では描き直しが1/4）。
  //     視線のバネだけは毎フレーム進める（ついて来る速さを以前と同じにする）。
  //   ②呼吸の縦の伸び縮みは、以前は画像（img）に毎フレーム scaleY を掛けていた。いまはこの外側の枠にまとめて掛ける
  //     （原点 50% 62% の scaleY を、枠の変形に translateY(12%)…translateY(-12%) で合成＝動きは同じ）。
  //     画像そのものは動かない＝画像に付けた落ち影（style.css .hl-mimi img）を毎フレーム描き直さずに済む。
  //   ③動きを減らす設定では、もともと揺れ幅0＝ループを回さない。
  if (img) img.style.transform = "";
  if (!amp) { frame.style.transform = ""; return; }
  let lastW = -1e9;
  function loop(t) {
    if (!document.contains(frame) || state.ui.screen !== "home") { _mimiIdleRAF = null; return; }
    _mimiIdleRAF = requestAnimationFrame(loop);
    const k = 0.08, dmp = 0.82;
    _mimiGaze.vx += (_mimiGaze.tx - _mimiGaze.cx) * k; _mimiGaze.vx *= dmp; _mimiGaze.cx += _mimiGaze.vx;
    _mimiGaze.vy += (_mimiGaze.ty - _mimiGaze.cy) * k; _mimiGaze.vy *= dmp; _mimiGaze.cy += _mimiGaze.vy;
    if (t - lastW < 32) return;   // 約30コマ/秒
    lastW = t;
    const s = t / 1000;
    // 呼吸：周期4.5sと5.3sの非整数比サインを合成 → 機械的な反復に聞こえない有機的な揺らぎ
    const breath = Math.sin(s * TAU / 4.5) * 0.6 + Math.sin(s * TAU / 5.3) * 0.4;   // -1..1
    const sway = Math.sin(s * TAU / 7.0 + 0.6);                                      // 体重移動（横・位相ずらし）
    const rot = Math.sin(s * TAU / 9.0 + 1.2);                                       // 体のゆっくりした傾き
    // 視線：バネ（剛性k・減衰dmp）でカーソルへ寄り、離すと少しオーバーシュートして戻る（バネは上で毎フレーム進めている）
    const tx = (sway * 2.2 + _mimiGaze.cx * 6) * amp;
    const ty = (-breath * 1.1 + _mimiGaze.cy * 4) * amp;
    const rz = (rot * 0.6 + _mimiGaze.cx * 1.6) * amp;
    const sc = 1 + (breath * 0.5 + 0.5) * 0.02 * amp;                                // 呼吸の縦の伸び（画像の 62% の高さが原点）
    frame.style.transform = "translate(" + tx.toFixed(2) + "px," + ty.toFixed(2) + "px) rotate(" + rz.toFixed(2) + "deg)" +
      " translateY(12%) scaleY(" + sc.toFixed(4) + ") translateY(-12%)";
  }
  _mimiIdleRAF = requestAnimationFrame(loop);
}

// ソフトボディ・ワープ（研究反映：Live2Dの bend ＝帯分割＋累進オフセットの考え方）。
// 透過PNGをcanvasに縦帯で分割し、端（羽/尾）ほど大きく上下に波打たせる＋ゆるい呼吸スケール。
// ドラゴン(ref.pngは透過)に適用。単一rAF・ホーム離脱で自動停止・prefers-reduced-motion配慮。表示のみ。
function startDragonWarp(canvas, img, screen) {
  if (canvas._warpRAF) cancelAnimationFrame(canvas._warpRAF);   // per-canvas RAF＝複数の竜(ホーム/レース)が互いに干渉しない
  const SCR = screen || "home";   // どの画面で動かすか（home / race_run など）。画面離脱で自動停止
  const reduce = (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const TAU = Math.PI * 2, STRIPS = 30, ctx = canvas.getContext("2d");
  // ref.png のドラゴンは顔が右側。顔は剛体（無歪み）のまま、ワープは顔から遠いほど（尾・羽の先）
  // u² で増やす（顔=root）。全体は僅かな回転＋上下＋呼吸の“剛体”モーションで生命感を出す＝顔は歪まない。
  const FACE_AT = 1;   // 0=左 / 1=右（このドラゴンは右が顔）
  function draw(t) {
    if (!document.contains(canvas) || state.ui.screen !== SCR) { canvas._warpRAF = null; return; }
    const W = canvas.width, H = canvas.height, iw = img.naturalWidth || W, ih = img.naturalHeight || H, s = t / 1000;
    ctx.clearRect(0, 0, W, H);
    const breath = reduce ? 0 : (Math.sin(s * TAU / 4.0) * 0.5 + Math.sin(s * TAU / 5.1) * 0.5);
    // 剛体モーション（顔を歪めない）：下中心を軸にごく僅か回転＋上下＋呼吸スケール
    const rot = reduce ? 0 : Math.sin(s * TAU / 6.5) * 0.9 * Math.PI / 180;   // ±0.9°
    const bob = reduce ? 0 : Math.sin(s * TAU / 4.3) * 1.4;                    // ±1.4px
    const sc = 1 + (reduce ? 0 : (breath * 0.5 + 0.5) * 0.012);
    ctx.save();
    ctx.translate(W / 2, H * 0.96); ctx.rotate(rot); ctx.scale(sc, sc); ctx.translate(-W / 2, -H * 0.96 + bob);
    // 局所ベンド：顔(root)は amp 0、顔から遠いほど u² で増加 → 尾・羽の先だけ柔らかく揺れる
    const isw = iw / STRIPS, dsw = W / STRIPS;
    for (let i = 0; i < STRIPS; i++) {
      const u = i / (STRIPS - 1), fromFace = Math.abs(u - FACE_AT);            // 0=顔 .. 1=反対端
      const amp = reduce ? 0 : 4.2 * fromFace * fromFace;
      const dy = amp * Math.sin(s * 0.8 * TAU / 3 + u * 1.3 * TAU);
      ctx.drawImage(img, i * isw, 0, isw, ih, i * dsw, dy, dsw + 0.7, H);
    }
    ctx.restore();
    canvas._warpRAF = requestAnimationFrame(draw);
  }
  canvas._warpRAF = requestAnimationFrame(draw);
}

// ③ デイリーミッション（ライブ告知風・表示のみ＝報酬なし・レース数値に非干渉）。
// 日付が変わったらその時点の戦績を基準にリセット。コメント送信は _youSay が记録。
function _dailyMissionText() {
  const p = state.player;
  let today = ""; try { today = new Date().toISOString().slice(0, 10); } catch (e) {}
  if (!p.dailyM || p.dailyM.date !== today) {
    p.dailyM = { date: today, races0: p.completedRaces || 0, wins0: p.wins || 0, cmt: 0 };
    if (typeof saveGame === "function") saveGame();
  }
  const m = p.dailyM;
  const r = Math.min(1, (p.completedRaces || 0) - m.races0);
  const w = Math.min(1, (p.wins || 0) - m.wins0);
  const mk = (v, label) => (v ? "✓" : "") + label + ` ${v}/1`;
  // 💬コメントは配信モード限定＝静かモードでは項目を出さない（永久0/1の“詰み日課”に見えるのを防ぐ）。
  const live = (typeof broadcastOn === "function") && broadcastOn();
  const items = [mk(r, "出走"), mk(w, "単勝")];
  let done = r + w, need = 2;
  if (live) { const c = Math.min(1, m.cmt || 0); items.push(mk(c, "💬コメント")); done += c; need = 3; }
  return `きょうのミッション　${items.join("・")}` + (done >= need ? "　🎉コンプ！" : "");
}

// ★財布で起きた出来事への、ミミの一言（2026-11-13）。
//   ホームのミミは、挨拶と気まぐれな小ネタしか言わなかった。全財産で服を買っても、すっからかんになっても、
//   分けてもらって帰ってきても、ホームのミミは「今日はどの竜にしようかな〜？」のまま＝財布の出来事が、
//   残高の数字と案内の札だけで終わっていた（Codex の通し試験 2026-11-13：「貧乏のコメディになりそうな出来事を、
//   まだ残高と案内文で処理している」）。ホームに帰ってきた最初の一言だけ、いま起きたことに反応させる。
//   ・1つの出来事につき1回だけ（無心・買い物は ui._walletEvt、レースは走った数で見分ける）。
//     ★この関数は読むだけ。「言った」印は、実際に吹き出しに出せたときに homeWalletLineDone() が付ける。
//       ホームに着いた直後に会話（サケの「コインが尽きたな」など）が開いて描き直しが挟まっても、言いそびれない。
//   ・言うことが無いときは null＝これまでどおり黙っている（気まぐれな小ネタは別の間合いで出る）。
//   ・所持コイン・回数・直前の結果を読むだけ。ミミは反応するだけ（仕組みは説明しない）。
function homeWalletLine() {
  try {
    const p = state.player, ui = state.ui || (state.ui = {});
    const coins = p.coins || 0, races = p.completedRaces || 0;
    const fmt = n => (typeof fmtCoins === "function") ? fmtCoins(n) : String(n);
    const pick = a => a[Math.floor(Math.random() * a.length)];
    // 服を買った印は、その一戦のうちだけ有効（買ったあとホームを通らずに走った人に、次の結果の上から「新しい服」と言わない）。
    const _raw = ui._walletEvt;
    const ev = (_raw && _raw.k === "bought" && _raw.at != null && _raw.at !== races) ? null : _raw;
    const seenRace = ui._walletSaidRace === races;
    if (ev && ev.k === "mushin") {
      if (ev.n <= 1) return { t: "分けてもらった" + fmt(ev.amt) + "コイン……。だ、大事に、使いますっ。", mood: "smile" };
      if (ev.n === 2) return { t: "また、分けてもらっちゃいました……。こんどこそ、増やしますっ。", mood: "panic" };
      return { t: pick(["村のみなさんの顔を、まともに見られません……っ。", "無心の回数って、どこかに書かれてるんでしょうか……。", "袋、あったかかったです……。ぐすっ。"]), mood: "panic" };
    }
    if (ev && ev.k === "bought") {
      return ev.thin
        ? { t: "えへへ、新しい服……！　お財布は、のこり" + fmt(ev.left) + "コインですけど……っ。", mood: "happy" }
        : { t: "えへへ、新しい服です……！　似合ってますか？", mood: "happy" };
    }
    if (seenRace || races < 1) return null;                    // この一戦については、もう言った（別の画面から戻ってきただけ）
    const br = (state.current && state.current.betResult) || null;
    if (!br) return null;                                      // 読み込み直後など、直前の結果が無い
    // （結果画面のミミが「からっぽです」と言ったあとなので、ここは次の一歩のほうを言う）
    if (coins <= 0) return { t: "……村のみなさんに、あ、頭を、下げてきます……っ。", mood: "panic" };
    // 最後のコインを全部賭けて、当てて帰ってきた（印は ui_render.js が賭けたときに置く）
    if (br.hit && ui._allInRace === races) return { t: "い、生きてます……！　お財布、まだ生きてますっ……！", mood: "happy" };
    if (typeof hungerStuck === "function" && hungerStuck()) return { t: "おなかも、お財布も、からっぽです……っ。", mood: "panic" };
    const peak = p.maxCoinsReached || coins;
    if (!br.hit && coins < 300 && peak >= coins * 3)
      return { t: "お財布、のこり" + fmt(coins) + "コイン……。こ、ここからです。ここから……！", mood: "panic" };
    const run = p.missRun || 0;
    if (!br.hit && run >= 2) return { t: run + "連敗……。お、お財布は、まだ生きてます……っ。", mood: "panic" };
    const w = br.wager || (state.current.bet && state.current.bet.wager) || 0, pay = br.payout || 0;
    if (br.hit && w > 0 && pay >= w * 5) return { t: "あ、当たりました……！　お財布が、あったかいです〜っ！", mood: "happy" };
    return null;
  } catch (e) { return null; }
}

function homeWalletLineDone() {
  try { const ui = state.ui || (state.ui = {}); ui._walletEvt = null; ui._walletSaidRace = (state.player.completedRaces || 0); } catch (e) {}
}

// =========================================================================
// ★ホームに着いたときの「順番の列」（2026-11-14）
// =========================================================================
// ホームに着くと、出来事が別々の場所から別々の時刻に出ていた：くらしの授与（0.26秒）・紀行の導入の会話と売上の受け取り
// （0.42秒）・挨拶（0.5秒）・解放の帯／新しい話（0.7秒）・財布の出来事へのミミの一言（1.1秒）。そのため
//   ・大当たり・服の購入・破産の直後でも授与が先に出て、ミミの一言はそのあと（Codex の通し試験 3回め #1）。
//   ・帯は「ほかの窓が出ていたら譲る」ので、授与のある到着では出ず、次の到着まで回っていた（同 2回め）。
//   ・2枚めの授与が、ホームを離れたあとの食事の画面に出る（同 3回め）。授与と紀行の導入の会話が同時に開く。帯と toast が同時に出る。
// ここ1か所で順番を決める：①ミミの一言（財布の出来事／挨拶）→ ②知らせ（くらしの授与 → 解放・新しい話 → toast → 紀行の導入と売上）
//   → ③説明（助言）。
//   ・一度に1つ。前のものが閉じてから（ミミの一言は、読み終わる長さが過ぎてから）次を出す。
//   ・会話や窓が開いているあいだ（uiBusy）は待つ。ホームを離れたら止まり、次にホームへ来たときに続きから出す。
//   ・何を出すか・出す条件は、これまでどおり各自の関数が決める（この列が決めるのは「いつ出すか」だけ）。
//     済みの印は出せたときに付く（帯・新しい話・一言は元からそう。くらしの授与は「まだ見せていない」を保存する＝lifetree_grants.js）。
//   ・タイマーは window._hlTimers に登録する（ホームの描き直し・離脱で止まる）。描き直したホームが、また動かす。
// 結果画面の側は、会話の列（Dialogue の hold と直列再生）がすでに「結果を見せ切ってから会話」を担っている。
//   破産のときの賭式の助言は、立て直してから最初のレース選択へ回す（event_hooks.js deferWhileBroke）。
// shown＝この到着で出した「知らせ」（ミミの一言より後ろの番）の数（最後が閉じたら主役のボタンを一度光らせる＝_hqCue）。
// grants＝この到着で出したくらしの授与の枚数（2枚めからは短く＝lifetree_grants.js lifeGrantShowOne の quick）。
//   どちらも、別の画面からホームへ来たときに0へ戻す（ホームの上での描き直し＝売上の受け取りなどは同じ到着のまま）。
const HOME_Q = { items: [], cur: null, seq: 0, timer: 0, startAt: 0, shown: 0, grants: 0, player: null };
const HOME_Q_ORDER = { kiko: 5, say: 10, grant: 20, unlock: 30, toast: 35, login: 41, advice: 50 };   // kiko＝紀行の始まり（1回きり・何よりも先）
const HOME_Q_GAP = 420;      // 1つ閉じてから次を出すまでの息
const HOME_Q_FIRST = 600;    // ホームに着いて（描いて）から最初の1つまで

// ★列はセーブごと（2026-11-14）：設定でデータを消して作り直したら、前のセーブで並んでいた知らせは捨てる。
//   列はページが開いているあいだ残るので、残したままだと、作り直した新しいセーブの初出走前のホームに、
//   前のセーブの授与のカットインと「新しいエピソード公開」の帯が出ていた（確認の途中で見つけた）。
//   別の保存を読み込んだときにも、前のプレイヤーの通知はここで破棄する。
function _hqSameSave() {
  try {
    if (HOME_Q.player === state.player) return;
    HOME_Q.player = state.player;
    HOME_Q.items = []; HOME_Q.cur = null; HOME_Q.startAt = 0; HOME_Q.shown = 0; HOME_Q.grants = 0;
  } catch (e) {}
}
// 列に1つ足す。it = { key, order, start()→出したら true, finished(経過ms)→閉じたら true, valid()?, gap?, maxMs? }
//   同じ key が並んでいる（出ている）あいだは足さない＝描き直しのたびに積まない。
function homeQueuePush(it) {
  try {
    _hqSameSave();
    if (!it || !it.key || typeof it.start !== "function") return false;
    if ((HOME_Q.cur && HOME_Q.cur.key === it.key) || HOME_Q.items.some(function (x) { return x.key === it.key; })) return false;
    it.seq = ++HOME_Q.seq;
    if (it.order == null) it.order = HOME_Q_ORDER.advice;
    HOME_Q.items.push(it);
    return true;
  } catch (e) { return false; }
}
// 何か並んでいる／出ている（気まぐれな小ネタは、そのあいだ黙る）
function homeQueueBusy() { return !!HOME_Q.cur || HOME_Q.items.length > 0; }
// ミミの一言を出している最中（ギフトのお礼などで吹き出しを上書きしない）
function homeQueueSpeaking() { return !!(HOME_Q.cur && HOME_Q.cur.order === HOME_Q_ORDER.say); }
function _hqKick(ms) {
  try { if (HOME_Q.timer) clearTimeout(HOME_Q.timer); } catch (e) {}
  HOME_Q.timer = setTimeout(_hqTick, Math.max(0, ms || 0));
  try { if (window._hlTimers) window._hlTimers.push(HOME_Q.timer); } catch (e) {}
}
function _hqTick() {
  HOME_Q.timer = 0;
  try {
    if (!state.ui || state.ui.screen !== "home") return;          // ホームを離れたら止まる（列はそのまま＝次の到着で続きから）
    const now = Date.now();
    const cur = HOME_Q.cur;
    // 押さなくても消える帯が、窓（無心・会話・音量など）に覆われた＝いったん畳み、窓が閉じたあとで出し直す。
    //   覆われたまま時間切れで消えない。窓のあいだに来たミミの一言（無心のあとなど）は、帯より先に出る（並びの順番どおり）。
    if (cur && cur.fold && typeof uiBusy === "function" && uiBusy()) {
      let o = null;
      try { o = cur.fold(); } catch (e) { o = null; }
      if (o) {
        HOME_Q.cur = null;
        homeQueuePush(_hqBannerAgain(o));
        HOME_Q.startAt = now + HOME_Q_GAP;
        _hqKick(350);
        return;
      }
    }
    if (cur) {
      let fin = true;
      try { fin = !cur.finished || !!cur.finished(now - cur.t0); } catch (e) { fin = true; }
      // ★永久には待たない（maxMs）。ただし開いたままの窓は uiBusy が見ているので、次のものが上に重なることはない。
      if (!fin && now - cur.t0 < (cur.maxMs || 30000)) { _hqKick(250); return; }
      HOME_Q.cur = null;
      HOME_Q.startAt = now + (cur.gap != null ? cur.gap : HOME_Q_GAP);
    }
    if (!HOME_Q.items.length) { _hqCue(now); return; }             // 列が空いた＝この到着の知らせは出し切った
    if (now < HOME_Q.startAt) { _hqKick(HOME_Q.startAt - now); return; }
    if (typeof uiBusy === "function" && uiBusy()) { _hqKick(350); return; }   // 会話・窓・結果の「間」が明けるまで待つ
    HOME_Q.items.sort(function (a, b) { return (a.order - b.order) || (a.seq - b.seq); });
    const it = HOME_Q.items.shift();
    let ok = true, shown = false;
    try { ok = !it.valid || !!it.valid(); } catch (e) { ok = false; }
    if (ok) { try { shown = it.start() !== false; } catch (e) { shown = false; } }
    if (shown) {
      it.t0 = Date.now(); HOME_Q.cur = it;
      if (it.order > HOME_Q_ORDER.say) HOME_Q.shown++;              // ミミの一言は数えない（知らせではない）
      _hqKick(250);
    }
    else _hqKick(0);                                               // 言うこと・出すものが無かった＝次へ（印は付いていない）
  } catch (e) { HOME_Q.cur = null; }
}
// ★列の最後の知らせが閉じたら、ホームの主役のボタン（.hl-race）を一度だけ軽く光らせる（2026-11-14・Codex 4回め §4-4・§6-10）。
//   直列にした知らせのあと「まだ次の窓が来るのか」と待たせない、一区切りの合図。新しい窓・件数の表示は増やさない
//   （CSS のアニメ1回＝style.css .hl-race--cue）。知らせが1つも出なかった到着（挨拶・財布の一言だけを含む）では光らせない。
//   閉じてから一息（gap）おき、会話・窓（uiBusy）が開いていれば閉じるまで待つ。光らせたら数を0に戻す＝1到着1回。
function _hqCue(now) {
  if (!HOME_Q.shown) return;
  if (now < HOME_Q.startAt) { _hqKick(HOME_Q.startAt - now); return; }
  if (typeof uiBusy === "function" && uiBusy()) { _hqKick(350); return; }
  HOME_Q.shown = 0;
  try {
    const b = document.querySelector(".hl .hl-race");
    if (!b) return;
    b.classList.remove("hl-race--cue"); void b.offsetWidth; b.classList.add("hl-race--cue");
    const off = function (e) {
      if (e.animationName !== "hlRaceCue") return;
      b.classList.remove("hl-race--cue"); b.removeEventListener("animationend", off);
    };
    b.addEventListener("animationend", off);
  } catch (e) {}
}
// ミミの吹き出しの1つ（財布の出来事への一言・挨拶）。文は出す瞬間に決める（並んでいたあいだに起きたことで言う）。
//   読み終わる長さ（文の長さから2.6〜4.6秒）が過ぎたら、次が控えていれば吹き出しを引っ込めて次へ。控えていなければ、いつもの長さで消える。
function _hqSayItem(key, getLine) {
  return {
    key: key, order: HOME_Q_ORDER.say, gap: 380, maxMs: 9000,
    start: function () {
      const hs = window._hlSay;
      if (!hs || !hs.speech || !document.contains(hs.speech)) return false;
      const w = getLine();
      if (!w || !w.t) return false;
      this._sp = hs.speech;
      this._dur = Math.max(2600, Math.min(4600, 1400 + String(w.t).length * 70));
      hs.say(w.t, 5600);
      if (w.mood) {
        try { hs.flip(w.mood); } catch (e) {}
        try { window._hlTimers.push(setTimeout(function () { if (state.ui.screen === "home") { try { hs.flip("default"); } catch (e) {} } }, 3200)); } catch (e) {}
      }
      return true;
    },
    finished: function (el) {
      const sp = this._sp;
      if (!sp || !document.contains(sp) || sp.classList.contains("hidden") || sp.classList.contains("out")) return true;   // 押して消した／描き直された
      if (el < this._dur) return false;
      if (HOME_Q.items.length) { try { window._hlSay.hide(); } catch (e) {} }
      return true;
    }
  };
}
// 畳んだ帯を出し直す1つ（中身は畳む前と同じ・音なし・新しく8秒）
function _hqBannerAgain(o) {
  return { key: "unlockAgain", order: HOME_Q_ORDER.unlock, maxMs: 30000,
    fold: function () { return (typeof unlockBannerFold === "function") ? unlockBannerFold() : null; },
    start: function () { return (typeof unlockBannerShow === "function") && unlockBannerShow(o); },
    finished: function (el) { return el > 200 && !document.querySelector(".unlock-banner"); } };
}
// ホームに着くたび（renderHome の最後）。①ミミの一言 ②くらしの授与 ③解放の帯・新しい話・toast を並べて、列を動かす。
//   紀行の明細は「売上」を押したときだけ開く。
function homeQueueArrive(o) {
  o = o || {};
  _hqSameSave();
  // 別の画面から来た＝新しい到着（授与の枚数と、光らせる合図のための知らせの数を数え直す）。
  //   ホームの上での描き直し（売上の受け取り・無心のあとなど）は同じ到着のまま＝最後の知らせのあとで一度だけ光る。
  if (o.visit) { HOME_Q.shown = 0; HOME_Q.grants = 0; }
  // ★前のホームで出ていた1つ（cur）が、離れているあいだに終わっていれば外す（2026-11-14・レビュー指摘）。
  //   残したままだと同じ key の新しい項目が「もう並んでいる」扱いで弾かれ、この到着では帯・挨拶が出ず次の到着まで遅れていた。
  try {
    const cur = HOME_Q.cur;
    if (cur) {
      let fin = true;
      try { fin = !cur.finished || !!cur.finished(Date.now() - (cur.t0 || 0)); } catch (e) { fin = true; }
      if (fin) { HOME_Q.cur = null; HOME_Q.startAt = 0; }
    }
  } catch (e) {}
  try {
    const p = state.player || {};
    if (o.greet) {
      homeQueuePush(_hqSayItem("greet", function () {
        return (window.DLG && DLG.login) ? { t: (DLG.login(state.player)[0] || {}).t || "ようこそ！" } : null;
      }));
    } else if (typeof homeWalletLine === "function" && homeWalletLine()) {
      homeQueuePush(_hqSayItem("wallet", function () {
        const w = homeWalletLine();
        if (w) homeWalletLineDone();        // 「言った」印は、実際に吹き出しに出すときに付ける（言いそびれない）
        return w;
      }));
    }
    // ★くらしの授与の大きな演出は、第３話で暮らしの話を聞いてから。それまでに授かった分は、いちばん新しい一つだけ見せる。
    //   （何のことか分からない言葉が、初戦の直後から画面を横切っていた。授かったものはそのまま残る）
    const told = typeof chapterRead !== "function" || chapterRead("3");
    if (told && p.flags && !p.flags._lifeGrantsTold) {
      p.flags._lifeGrantsTold = true;
      if (Array.isArray(p.lifeGrantUnseen)) p.lifeGrantUnseen = p.lifeGrantUnseen.slice(-1);
    }
    const ids = told && typeof lifeGrantUnseenIds === "function" ? lifeGrantUnseenIds() : [];
    const quiet = p.flags?.sakeGiftWaiting && p.completedRaces===1;
    if (!quiet) ids.slice(0,1).forEach(function (id) {
      homeQueuePush({ key: "grant:" + id, order: HOME_Q_ORDER.grant, gap: 300, maxMs: 12000,
        // ★同じ到着の2枚めからは、溜め（閃光・集中線・紙吹雪）を省いて短く出す（2026-11-14・Codex 4回め §4-4・§6-6）。順番は同じ。
        start: function () {
          if (typeof lifeGrantShowOne !== "function") return false;
          const ok = lifeGrantShowOne(id, { quick: HOME_Q.grants > 0 });
          if (ok) HOME_Q.grants++;
          return ok;
        },
        finished: function (el) { return el > 150 && !document.getElementById("lt-cutin"); } });
    });
    // 解放・新しい話は、初出走前は出さない（最初の5分は核ループに集中させる＝これまでどおり）。1到着につき帯1件・toast 1件。
    if (!quiet && (p.completedRaces || 0) >= 1 && typeof progressionCheckOnHome === "function") {
      homeQueuePush({ key: "unlock", order: HOME_Q_ORDER.unlock, maxMs: 30000,
        fold: function () { return (typeof unlockBannerFold === "function") ? unlockBannerFold() : null; },
        start: function () { return progressionCheckOnHome("cut") === true; },
        finished: function (el) { return el > 200 && !document.querySelector(".unlock-banner, .navpop-ov"); } });
      homeQueuePush({ key: "toast", order: HOME_Q_ORDER.toast, maxMs: 9000,
        start: function () { return progressionCheckOnHome("toast") === true; },
        finished: function (el) { return el > 200 && !document.querySelector(".unlock-toast"); } });
    }
    // 初戦のあとの最初のホームで、サケに勧められて紀行を書き始める。続けて第１回の原稿を開く。
    //   初陣祝いの話がまだ残っている時は、そちらが先（聞き終わると ui_render.js がもう一度この列を呼ぶ）。
    const startDiary = () => (p.completedRaces || 0) >= 1 && !p.flags?.sakeGiftWaiting &&
      typeof advisorMet === "function" && advisorMet("sake") && typeof kikoBegun === "function" && !kikoBegun(p);
    if (startDiary()) homeQueuePush({ key: "kikoIntro", order: HOME_Q_ORDER.kiko, maxMs: 300000,
      valid: startDiary,
      start: function () {
        const it = this; it._done = false;
        playKikoIntro(function () { it._done = true; if (state.player === p && state.ui.screen === "home") kikoOpenDraft(); });
        return true;
      },
      finished: function () { return !!this._done; } });
  } catch (e) {}
  _hqKick(o.delay != null ? o.delay : HOME_Q_FIRST);
}

function renderHome(arrival) {
  const _visit = !state.ui || state.ui.screen !== "home";   // 別の画面から来た（ホームの上での描き直しではない）＝列の数え直し
  state.ui.screen = "home";
  document.body.classList.remove("title-mode");
  const app = beginScreen();
  document.body.classList.add("home-mode");   // グローバル#headerを隠す（資産/ランクはホーム独自ヘッダー＋フロートへ集約）
  // ★ミミを「枠の中」でなく「UIの後ろ」に：立ち絵ステージのクリップを開き(#app.hl-clip .hl-stage=overflow visible)、
  //   代わりに枠(#app)側でクリップする。ドック(z5)が脚に重なって隠すので足元が硬く切れず、ミミがUIの背後に立つ。
  //   ★home限定（beginScreenでhl-clipを外す＝他画面はoverflow:autoのままスクロール可能）。_fitHlで枠にぴたり収まる前提。
  app.classList.add("hl-clip");
  const p = state.player;
  if (typeof recomputeAssets === "function") recomputeAssets(state);
  // ✍️ 紀行の記事：ホーム到着＝一日の息継ぎ。溜まった素材から1本だけ書かれる。
  //   ★モーダルは出さない（progressionのカットインと競合させない）＝紀行タブのドットだけで知らせる。
  if (typeof kikoMaybeWrite === "function") kikoMaybeWrite();
  // 🌱 くらしツリーの授与：条件を満たしたノードを授ける（同じ息継ぎで）。授けるのはここで即時、
  //   カットインで見せるのはホームの順番の列（homeQueueArrive）＝ミミの一言のあと・1枚ずつ・ホームの上でだけ。
  if (typeof lifeGrantScan === "function") { try { lifeGrantScan(); } catch (e) {} }
  // 数秒遅れて明細が手元を覆わないよう、未受取の日は紀行に「売上」のしるしを付ける。
  const due = p.completedRaces > 0 && typeof kikoPayday === "function" && kikoPayday();
  let _hs = window._mimiHomeSess;
  if (!_hs || _hs.player !== p) _hs = window._mimiHomeSess = {player:p,greeted:false};
  const _doGreet = !_hs.greeted && !due;
  _hs.greeted = true;
  const rankLabel = (RANKS[p.rank] && RANKS[p.rank].label) || "";
  const winRate = p.completedRaces > 0 ? Math.round((p.wins / p.completedRaces) * 100) : 0;
  const total = assetsPeak(state);   // 次の解放までの進捗＝到達最高（解放条件と同じ物差し）
  const nextT = (typeof nextAssetThreshold === "function") ? nextAssetThreshold(total) : null;
  const fillPct = nextT ? Math.max(5, Math.min(100, total / nextT * 100)) : 100;

  // ===== TikTokライブ風ホーム =====================================
  // コンセプト：ミミの“配信”を見ている画面。背景ぶち抜き（全画面）＋大立ち絵＋
  // ライブ演出（LIVEバッジ/視聴者数/流れるコメント/ハート）。すべて表示専用 ——
  // レース数値・進行・経済には一切干渉しない。ホーム離脱でタイマー/演出は自動停止。
  // ★2026-07：旧「📌ピン」（nextGoals()＝ランク進捗/暮らし段階の別系統）は撤去。
  //   🎯目標チップ（goals.js の GOALS＝rankUp/oneRoom 等を含む一本化された優先度付きシステム）と
  //   完全に内容が重複しており、「次にやること」を2つの別チップで同時に主張する“進捗表示の重複”
  //   （リサーチ済＝hierarchy collapse）になっていたため。nextGoals()自体は結果画面(recap)の
  //   「次の目標」表示で今も使うので関数は残す＝ホームでの呼び出しだけ削除。
  let eqTitle = "";
  try {
    const _eq = p.equippedTitle;
    if (_eq && typeof ACTIVE_SKILLS !== "undefined") {
      const _sk = ACTIVE_SKILLS.find(s => s.id === _eq);
      if (_sk && p.activeSkills && (p.activeSkills[_sk.id] || 0) >= _sk.levels.length) eqTitle = _sk.title;
    }
    if (_eq && !eqTitle && typeof extraTitles === "function") { const _x = extraTitles().find(t => t.id === _eq); if (_x) eqTitle = _x.title; }
  } catch (e) {}

  // ── ホーム背景：複数ロケーションの日替わりローテーション＋昼夜切替＋接地キャリブレーション ──
  // 追加方法：images/homebg/<id>_day.webp / <id>_night.webp を置き、HOME_BGS に1行追加するだけ。
  // floor = 画像内の「床の接地ライン」位置（上端からの比率）。ミミの足元がこのラインに合うよう
  // 背景の縦位置を自動調整する（±4%の遊びの範囲・cover縦余白を利用。仕様は docs/HOME_BG_SPEC.md）。
  // focusX＝画像内の「見せたい横位置」（左端0〜右端1・実測）。縦持ちの狭い横幅では cover の
  //   既定(中央50%)だと構図の主役（右1/3の火山）が画面外へ丸ごと消えることが多い＝背景が画面サイズと
  //   合っていない問題の本体。object-position で「その横位置を優先して見せる」よう静的に補正する。
  const HOME_BGS = [
    // floorDay/floorNight＝床の接地ライン（上端からの比率・実測）。無ければ floor。
    // 屋外ロケ（日替わりローテーション）。images/homebg/<id>_{day,night}.webp。
    { id: "balcony", day: "images/homebg/balcony_day.webp", night: "images/homebg/balcony_night.webp", floorDay: 0.74, floorNight: 0.74, focusX: 0.77 },
    { id: "beach",   day: "images/homebg/beach_day.webp",   night: "images/homebg/beach_night.webp",   floorDay: 0.64, floorNight: 0.64, focusX: 0.80 },
    { id: "market",  day: "images/homebg/market_day.webp",  night: "images/homebg/market_night.webp",  floorDay: 0.62, floorNight: 0.60, focusX: 0.71 },
    { id: "onsen",   day: "images/homebg/onsen_day.webp",   night: "images/homebg/onsen_night.webp",   floorDay: 0.73, floorNight: 0.72, focusX: 0.79 },
    { id: "stable",  day: "images/homebg/stable_day.webp",  night: "images/homebg/stable_night.webp",  floorDay: 0.60, floorNight: 0.60, focusX: 0.78 },
    { id: "mall",    day: "images/homebg/mall_day.webp",    night: "images/homebg/mall_night.webp",    floorDay: 0.64, floorNight: 0.63, focusX: 0.71 },
    // 自宅＝引っ越した段（0..10）の部屋。絵は roomImg（偶数段=myroom_t*・奇数段=myroom_m*）。
    { id: "myroom", myroom: true },
  ];
  const MYROOM_FLOORS = [0.63, 0.75, 0.63, 0.745, 0.63, 0.74, 0.66, 0.68, 0.72, 0.67, 0.64];   // 段0..10（偶数=t0..t5・奇数=m0..m4・すべて実測）
  const MYROOM_FOCUS_X = 0.80;   // 自宅は窓越しの火山がさらに右寄り（実測t0/t3の平均目安）
  const FOCUS_X_DEFAULT = 0.76;  // 未実測フォールバック画像用
  // ★縦構図の背景（全景が縦に収まる）。横16:9は縦持ちで左右が大きく落ち全景が見えない＝背景が生かせない問題への対応。
  //   当面デモとして常時表示。photoreal縦版を images/homebg/island_portrait_{day,night}.webp で差し替え可
  //   （docs/HOME_BG_SPEC.md「縦構図」節の仕様/プロンプト）。PORTRAIT_DEMO=false で従来の横ロケ・ローテに戻る。
  const PORTRAIT_DEMO = false;
  const ISLAND_PORTRAIT = { id: "island", portrait: true,
    day: "images/homebg/island_portrait_day.svg", night: "images/homebg/island_portrait_night.svg",
    floorDay: 0.80, floorNight: 0.80 };
  const bg = el("div", "hl-bg");
  bg.innerHTML = `<img class="hl-bg-img" alt="" decoding="async"><div class="hl-bg-scrim"></div>`;
  (function () {
    let hour = 20, dayIdx = 0;
    try { const now = new Date(); hour = now.getHours(); dayIdx = Math.floor(now.getTime() / 86400000); } catch (e) {}
    const night = !(hour >= 6 && hour < 18);
    // 配分：偶数日＝自宅(myroom・ホームベース＝引っ越し進行を見せる)／奇数日＝屋外ロケを順番に。
    const myroomEntry = HOME_BGS.find(b => b.myroom);
    const outdoor = HOME_BGS.filter(b => !b.myroom);
    const set = PORTRAIT_DEMO ? ISLAND_PORTRAIT
      : (dayIdx % 2 === 0 && myroomEntry) ? myroomEntry : outdoor[(dayIdx >> 1) % outdoor.length];
    let floorUsed, focusUsed, chain;
    if (set.myroom) {
      // 自宅：現在の総資産レベルの部屋→無ければ下の段→最後はバルコニー/旧背景へ
      const lvl = (typeof roomLevel === "function") ? roomLevel() : 0;
      const tiers = k => { const a = []; for (let t = lvl; t >= 0; t--) a.push((typeof roomImg === "function") ? roomImg(t, k) : `images/homebg/myroom_t${t >> 1}_${k}.webp`); return a; };
      floorUsed = MYROOM_FLOORS[lvl] || 0.74;
      focusUsed = MYROOM_FOCUS_X;
      chain = night
        ? [...tiers("night"), "images/homebg/balcony_night.webp", "images/home_bg.webp", "images/racebg/fire.webp"]
        : [...tiers("day"), "images/homebg/balcony_day.webp", "images/home_bg_day.webp", "images/home_bg.webp", "images/racebg/fire.webp"];
    } else {
      floorUsed = (night ? set.floorNight : set.floorDay) || set.floor || 0.74;
      focusUsed = set.focusX || FOCUS_X_DEFAULT;
      chain = night
        ? [set.night, "images/home_bg.webp", "images/racebg/fire.webp"]
        : [set.day, set.night, "images/home_bg_day.webp", "images/home_bg.webp", "images/racebg/fire.webp"];
    }
    const im = bg.querySelector(".hl-bg-img");
    if (set.portrait) im.classList.add("portrait");   // 縦構図＝素直なcover（接地はSVG側のfloorで設計）
    else im.style.objectPosition = (focusUsed * 100).toFixed(0) + "% 50%";   // 横位置の再フレーミング（画面幅が狭くても主役を切らない）
    let i = 0;
    im.onerror = () => { i++; if (i < chain.length) im.src = chain[i]; };
    // 接地キャリブレーション：画像の床ラインをミミの足元へ（縦のcover余白=±6%内でだけ動かす）
    // ★座標系は「枠(#app)基準」。旧実装は window.innerWidth/Height 基準だったため、PCの固定縦枠
    //   （ウィンドウは横長・枠は453px）では常に「横長クロップ」扱いで早期returnし、接地合わせが
    //   一度も走らず部屋ティアによって足元が浮いた／めり込んだ（ユーザー報告「キャラが浮いてる」）。
    function calibrate() {
      if (set.portrait) { im.style.top = ""; return; }   // 縦構図はcover任せ＝接地はSVGのfloor(約78%)で設計
      try {
        // ★座標系＝背景画像の入れ物(.hl-bg)そのもの。im の top はこの箱基準なので、
        //   window基準(旧)や#app基準(暫定)のような座標系ズレが原理的に起きない（PC枠/スマホ共通）。
        const box = im.parentElement.getBoundingClientRect();
        const boxH = box.height * 1.12, boxW = box.width * 1.12;   // .hl-bg-img = 箱の112%
        if (!im.naturalWidth || !box.height) return;
        if ((boxW / boxH) >= (im.naturalWidth / im.naturalHeight)) { im.style.top = ""; return; }   // 横長クロップ時は既定のまま
        const mimiEl = document.querySelector(".hl-mimi");
        if (!mimiEl) return;
        const feet = mimiEl.getBoundingClientRect().bottom - box.top;   // 箱内Y座標
        let top = feet - floorUsed * boxH;                     // 床ライン(floorUsed)が足元に来るtop(px)
        top = Math.max(-0.12 * box.height, Math.min(0, top));  // 画像が箱から剥がれない範囲にクランプ
        im.style.top = top + "px";
      } catch (e) {}
    }
    im.onload = () => { requestAnimationFrame(calibrate); setTimeout(calibrate, 450); };
    if (window._hlBgCal) window.removeEventListener("resize", window._hlBgCal);
    window._hlBgCal = calibrate;
    window.addEventListener("resize", calibrate);
    im.src = chain[0];
  })();
  app.appendChild(bg);

  const wrap = el("div", "hl");
  // 1画面フィット：dvh/vhは環境差が大きい（WebViewで実視界より小さく解決される例あり）ので実測で確定。
  // ★基準は「実際の枠(#app)の内寸」＝PCの固定9:16フレームでは innerHeight(全ビューポート)より小さい。
  //   旧実装は window.innerHeight-30 で組んでいたため PC枠(#app=836)より高い880になり、はみ出して
  //   スクロールバーが出ていた（ユーザー指摘）。#app の client 高さ−上下padding に合わせる（枠にぴたり収まる）。
  // ★スマホ実測バグの根治（2026-07-18）：#app はスマホでは高さ指定が無く「中身の高さ」になる。
  //   それを基準に .hl の高さを決めると自己参照になり、初回描画のたまたまの値（実測555px）で
  //   固定→UIが上に圧縮・下半分が床だけ・ミミが浮く（ユーザー報告）。
  //   → PC枠(min-width:540 の 9:16 端末化)のときだけ #app 内寸を使い、スマホは実ビューポート基準。
  function _fitHl() {
    var frame = document.getElementById("app");
    var framed = !!(window.matchMedia && window.matchMedia("(min-width: 540px)").matches);
    var h;
    if (framed && frame && frame.clientHeight) {
      var fcs = getComputedStyle(frame);
      h = frame.clientHeight - (parseFloat(fcs.paddingTop) || 0) - (parseFloat(fcs.paddingBottom) || 0);
    } else {
      h = (window.visualViewport ? window.visualViewport.height : window.innerHeight);
      // 画面合わせ（js/screen_adjust.js）：下の端を伸ばした／詰めた分。上の余白は枠の位置(fr.top)に入る。既定 0
      if (window.ScreenAdjust) h += ScreenAdjust.bottom();
      if (frame) {
        var fr = frame.getBoundingClientRect();
        h -= Math.max(0, fr.top);   // ヘッダー等で枠が下がっている分
        var fcs2 = getComputedStyle(frame);
        h -= (parseFloat(fcs2.paddingTop) || 0) + (parseFloat(fcs2.paddingBottom) || 0);
      } else {
        h -= 30;
      }
    }
    wrap.style.minHeight = Math.max(420, h) + "px";
  }
  _fitHl();
  if (window._hlResize) window.removeEventListener("resize", window._hlResize);
  window._hlResize = _fitHl;
  window.addEventListener("resize", _fitHl);

  // ── ヘッダー（バー型・ブランド入り）：🐲ブランド｜プロフィール(称号切替)｜資産情報｜相棒ボタン｜⋯
  const top = el("div", "hl-top");
  top.appendChild(el("div", "hl-brand", `<span class="hl-brand-crest">${gi("race")}</span><b><i>ミミ</i>のドラゴンレース紀行</b>`));
  const prof = el("button", "hl-prof");
  // ヘッダー端正化：詰め込みで名前が「予想家ミ」に切れていたのを解消。
  //  ①名前は単独行で必ず全表示 ②ランクはアバター角のバッジへ（テキスト行から外す）
  //  ③2行目は称号のみ（タップ＝称号切替と一致＝一貫性）。杯名/連勝は暮らしで見る。
  prof.innerHTML =
    `<span class="hl-prof-av" style="${mimiAvatarStyle()}"><i class="hl-prof-lv" title="プレイヤーランク">${p.rank}</i></span>` +
    `<span class="hl-prof-tx"><b>予想家ミミ</b>` +
    `<small><i class="hl-prof-title${eqTitle ? "" : " none"}">${eqTitle ? giRank() + eqTitle : "称号なし"}<span class="hl-prof-caret">▾</span></i>${p.streak >= 2 ? ` <span class="hl-prof-streak">${gi("flame")}${p.streak}</span>` : ""}</small></span>`;
  prof.title = "取得済みの称号を切り替える／ランク" + p.rank + (rankLabel ? "・" + rankLabel : "");
  prof.onclick = () => showTitleSwitcher();
  top.appendChild(prof);

  // 資産情報をヘッダーへ（コイン＋総資産バー・タップで暮らし）
  const money = el("button", "hl-money");
  money.innerHTML =
    `<span class="hl-money-coin">${giCoin()}<b>${fmtCoins(p.coins)}</b></span>` +
    `<span class="hl-money-as"><span class="t">総資産 <b>${fmtCoins(total)}</b></span>` +
      `<span class="bar"><span style="width:${fillPct}%"></span></span></span>`;
  const beforeLedger = typeof assetsConceptOpen === "function" && !assetsConceptOpen();
  if (beforeLedger) {
    const as = money.querySelector(".hl-money-as");
    if (p.flags?._event_fired_debt_intro && typeof mimiDebtLeft==="function") {
      const debt = mimiDebtLeft();
      as.innerHTML = `<span class="t">村にあと <b>${fmtCoins(debt)}</b></span><span class="bar"><span style="width:${100*(1-debt/MIMI_DEBT0)}%"></span></span>`;
    } else as.remove();
  }
  money.title = beforeLedger ? "暮らしへ" : "暮らし（総資産）へ";
  money.onclick = () => renderAssets();
  top.appendChild(money);

  // E1（docs/HUNGER_ECONOMY_DESIGN.md）：🍖おなかピル。出走で減り・ごはんで回復。
  // 25以下で赤＝「食べないと走れない」の予告。タップで🍽ごはんへ。
  if (typeof hungerGet === "function") {
    const _hg = hungerGet();
    const hpill = el("button", "hl-hunger" + (_hg <= 25 ? " low" : ""), `${gi("meal")}<b>${_hg}</b>`);
    hpill.title = "おなか（出走で減る・ごはんで回復）";
    hpill.onclick = () => renderMeals();
    top.appendChild(hpill);
  }

  // （相棒ドラゴンのヘッダーボタンは不要のため撤去：ユーザー指定。竜canvasのループも起動しなくなる）

  // 🔊 音量＝ホームはBGMが鳴るので、深いメニューに潜らず“すぐ”調整できるよう上部に常設（1タップでパネル）。
  if (typeof showVolumePanel === "function") {
    const _muted = (window.Sfx && Sfx.isMuted && Sfx.isMuted());
    const volBtn = el("button", "hl-sys hl-vol", _muted ? gi("mute") : gi("volume"));
    volBtn.title = "音量を調整"; volBtn.style.marginLeft = "auto";
    volBtn.onclick = () => showVolumePanel();
    top.appendChild(volBtn);
  }

  const sysWrap = el("div", "hl-syswrap");
  const sysBtn = el("button", "hl-sys", "⋯");
  const sysDd = el("div", "hl-dd hidden");
  const ddMoney = el("button", null, gi("coin") + "お金のしくみ");
  ddMoney.onclick = () => { sysDd.classList.add("hidden"); showMoneyMap(); };
  sysDd.appendChild(ddMoney);
  const ddTitle = el("button", null, gi("home") + "タイトルへ"); ddTitle.onclick = () => renderTitle();
  // ⛶ 全画面（Android Chrome等＝ステータスバーごと隠せる。iOS Safariは非対応のため非表示）
  if (document.documentElement.requestFullscreen) {
    // 図像＝四隅の鉤（ui_icons.js に未収録のため、同じ線の作りでここに置く）
    const _giExpand = '<svg class="gi gi-expand" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
    const ddFs = el("button", null, _giExpand + "全画面 切り替え");
    ddFs.onclick = () => {
      try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {}
      sysDd.classList.add("hidden");
    };
    sysDd.appendChild(ddFs);
  }
  // H1: 設定/シェアをヘッダー⋯へ常設（配信モードのタブバー統合の受け皿・静かモードでも便利）
  const ddSet = el("button", null, gi("settings") + "設定");
  ddSet.onclick = () => { sysDd.classList.add("hidden"); renderSettings(); };
  const ddShare = el("button", null, gi("send") + "友達にシェア");
  ddShare.onclick = () => { sysDd.classList.add("hidden"); shareGameInfo(); };
  sysDd.appendChild(ddSet); sysDd.appendChild(ddShare);
  // ★データのリセットは設定画面だけに置く（⋯メニューからの誤タップで全消去しない）
  sysDd.appendChild(ddTitle);
  sysBtn.onclick = (e) => {
    e.stopPropagation();
    const opening = sysDd.classList.contains("hidden");
    sysDd.classList.toggle("hidden");
    if (opening) {   // 開いたら、メニューの外をタップしたときに閉じる
      const off = (ev) => { if (!sysDd.contains(ev.target)) sysDd.classList.add("hidden"); document.removeEventListener("click", off, true); };
      setTimeout(() => document.addEventListener("click", off, true), 0);
    }
  };
  sysWrap.appendChild(sysBtn); sysWrap.appendChild(sysDd);
  top.appendChild(sysWrap);
  wrap.appendChild(top);

  // ── ステージ：ミミの大立ち絵（中央やや右・タップ＝モール）＋竜マスコット＋コメント＋ハート
  const stage = el("div", "hl-stage");
  const oid = arrival?.fromFifth ? fifthStoryOutfit() : (typeof currentOutfitId === "function") ? currentOutfitId() : "buniqro";
  // 外側=配置（left/translateX）・内側=アイドル演出のtransform先 — 競合させない
  const mimi = el("div", "hl-mimi");
  const mimiIn = el("div", "hl-mimi-in");
  // 基本はデフォルト表情。flipラッパー＝カード回転演出用（アイドルtransformとは分離）
  const _defSrc = arrival?.fromFifth ? fifthStorySprite("listening") : (typeof outfitImg === "function") ? outfitImg(oid, "default") : "";
  const _smileSrc = (typeof outfitImg === "function") ? outfitImg(oid, "smile") : "";
  mimiIn.innerHTML =
    "<div class='hl-mimi-flip'><img alt='ミミ' src='" + _defSrc + "' onerror=\"this.onerror=null;this.src='" + _smileSrc + "'\"></div>";
  mimi.appendChild(mimiIn);
  // 本体タップ＝ミミの反応（声＋表情＋ハート／配信者をタップ＝リアクションの作法）。
  // 以前は本体タップ＝きせかえビューアだったが「毎回ビューアが開いて煩わしい」ため反応に変更。
  // きせかえ（鑑賞＆無料着替え）は下の専用👗ボタンから（モールはナビ🛍️とビューア内「モールで買う」）。
  mimi.title = "タップでミミが反応";
  mimi.onclick = (e) => { e.stopPropagation(); try { _mimiTalk(); } catch (err) {} };
  stage.appendChild(mimi);
  stage.appendChild(el("div", "hl-topscrim"));   // ★上端スクリム（目標/LIVEをクリーンな面に載せる・下端と対称）
  // 👗 きせかえ＝明示ボタン。ラベルに“今の衣装名”を出して「表示（今の衣装）＋操作（着替え）」の二役に。
  const _curOutfit = (typeof outfitById === "function") ? outfitById(oid) : null;
  const _outfitNm = (_curOutfit && _curOutfit.name) ? _curOutfit.name : "きせかえ";
  const dressBtn = el("button", "hl-dress");
  // ★デザイン刷新：立ち絵中央に浮いていた「衣装名つきラベル」→ 右下の小さな👗アイコンへ（入力行の面に統合）。
  dressBtn.innerHTML = `<span class="hl-dress-ic"><img src="images/nav/outfit.svg?v=20260715j" alt=""></span>`;
  dressBtn.title = `きせかえ（いまの衣装：${_outfitNm}）`;
  dressBtn.onclick = (e) => { e.stopPropagation(); if (typeof showMimiViewer === "function") showMimiViewer(); };
  stage.appendChild(dressBtn);
  window.JourneyLinks?.hook(stage, "home");

  // ★配信モード判定：スマホ購入(第4話マクラ後)で配信ホーム化。静かモードでは LIVE/視聴者/フォロワー/
  //   コメント入力/ハート/ギフト/SNS を出さず、立ち絵・独り言・背景・目標・村人の声だけ残す。docs/PROGRESSION_DESIGN.md
  const broadcast = (typeof broadcastOn === "function") ? broadcastOn() : true;
  const _metMakura = (typeof getStoryFlag === "function") && getStoryFlag("metMakura");

  // ★top overlay ＝ 目標チップ(左・可変幅)＋LIVE帯(右・自然幅・優先) を1本の flex 行に収める。
  //   これで帯にフォロワーを戻しても、数値がいくら大きくても帯は必ず全部見え、目標側が幅を譲って
  //   省略表示になる＝枠外はみ出しが原理的に起きない（ユーザー指摘＝フォロワーは帯に必要）。goalBtn は下で append。
  const topRow = el("div", "hl-toprow");
  stage.appendChild(topRow);
  let viewersEl = null;
  if (broadcast) {
    const floatBox = el("div", "hl-float");
    const _folV = (typeof goalFollowers === "function") ? goalFollowers() : 800;   // ★式は goals.js の1か所だけ（ここに写しを持たない）
    const _fmtF = v => v >= 10000 ? (v / 10000).toFixed(1) + "万" : v.toLocaleString("ja-JP");
    // ★TikTok Live 右上クラスタ：赤LIVEバッジ＋ガラスの視聴者ピル（重なった視聴者アバター＋👁人数＋💗フォロワー）。
    //   横一列・コンパクト＝TikTokの「配信を見ている観客」感（縦積みのスタッツ盤面から戻す・ユーザー指摘）。
    floatBox.innerHTML =
      `<span class="hl-live"><i class="hl-live-dot"></i>LIVE</span>` +
      `<span class="hl-vpill">` +
        `<span class="hl-avs"><i></i><i></i><i></i></span>` +
        `<span class="hl-float-v">${gi("eye")}<b></b></span>` +
        `<span class="hl-float-fol">${gi("heart")}<b>${_fmtF(_folV)}</b></span>` +
      `</span>`;
    viewersEl = floatBox.querySelector(".hl-float-v b");
    topRow.appendChild(floatBox);
  }

  // 🎯 目標（クエスト）チップ：ステージ左上に常設＝「いま次にやること」を1つだけ表示。
  //   ★優先順位：⚔️最終決戦 ＞ 🙏無心(0コイン) ＞ ☄️絶滅メーター(綱引き中) ＞ 🎯通常の目標。
  //   無心/最終決戦も「必ず次にやること」なのでここに統合（ユーザー指摘）＝別CTAは出さない＝ミミの上もスッキリ・立ち位置不変。
  //   チップはステージ左上の絶対配置＝出入りしてもレイアウト（ミミ/ドック）を一切動かさない。表示専用。
  let primaryChapterOneEntry = false;
  let homeIntention = null;
  {
    const _epOn = (typeof epilogueOn === "function") && epilogueOn();

    const _pendingEnding = !!(p.epilogue && p.epilogue.edFlag && (p.shingan?.festival?.version === 2 || p.shingan?.official?.issue))
      && !(typeof getStoryFlag === "function" && getStoryFlag("gameCleared"))
      && typeof ShinganOfficial !== "undefined" && !!(ShinganOfficial.getOutcome(p) || {}).success;
    const _chapterPath = !_epOn && typeof chapterDestination === "function" ? chapterDestination() : null;
    const _broke = (typeof playerBroke === "function") ? playerBroke() : (p.coins <= 0);   // コイン0、または空腹で走れずごはん代も無い（hunger.js 詰み回避②）
    let _title = null, _cls = "hl-goal", _onclick = null;
    // ★単一行に簡素化（ユーザー指摘＝もっとシンプルに入りきるように）：アイコン＋やること＋常設の▸だけ。
    //   長いときは末尾を…省略し▸は常に残る（flex行で幅を譲る側＝LIVE帯を必ず優先表示）。
    if (arrival?.fromCredits && getStoryFlag("gameCleared")) {
      _title = "特別号とおまけ";
      _cls += " hl-goal--act hl-goal--go hl-after-story";
      _onclick = () => {
        renderKiko();
        document.querySelector(".sj-special")?.scrollIntoView({ block: "start" });
      };
    } else if (_pendingEnding || (_epOn && typeof chapterRead === "function" && chapterRead("5") && (!_broke || p.shingan?.festival?.active))) {
      _cls += " hl-goal--act hl-goal--final";
      _title = "✦ " + (typeof ShinganFinale !== "undefined" ? ShinganFinale.label(p) : "神眼レースへ");
      _onclick = () => renderShinganRace();
    } else if (_broke) {
      _cls += " hl-goal--act hl-goal--broke";
      _title = "🙏 無心する";
      _onclick = () => { if (typeof showMushinOverlay === "function") showMushinOverlay(); };
    } else if (_chapterPath && Number(_chapterPath.id) >= 4) {
      _cls += " hl-goal--act hl-goal--go";
      _title = _chapterPath.home;
      _onclick = _chapterPath.go;
    } else if (!_epOn && typeof chapterRead === "function" && chapterRead("3") && !chapterRead("4")
        && !(typeof chapterAvailable === "function" && chapterAvailable("4")) && typeof renderChapterThreeJourney === "function") {
      _cls += " hl-goal--act hl-goal--go";
      _title = "🌴 今日の暮らしを、選びに";
      _onclick = () => renderChapterThreeJourney();
    } else if (!_epOn && typeof chapterRead === "function" && chapterRead("4") && !chapterRead("5")
        && !(typeof chapterAvailable === "function" && chapterAvailable("5")) && typeof renderChapterFourJourney === "function") {
      _cls += " hl-goal--act hl-goal--go";
      _title = makuraPostReviewed(p) ? "🗺 島の続きを、見つけに" : "📱 マクラと、島からの便りを届ける";
      _onclick = () => renderChapterFourJourney();
    } else if (_metMakura && !broadcast && !_epOn && !(typeof nextUnreadChapter === "function" && nextUnreadChapter())) {
      _cls += " hl-goal--act hl-goal--phone";
      _title = "📱 マクラと配信の準備をする";
      _onclick = () => { if (typeof buyPhoneAndGoLive === "function") buyPhoneAndGoLive(); };
    } else if (_epOn) {
      const _zone = (typeof epilogueZone === "function") ? epilogueZone() : "mid";
      _cls += " hl-goal--ep hl-goal--ep-" + _zone;
      _title = "島の窓口へ";
      _onclick = () => { if (typeof renderEconomy === "function") renderEconomy(); else if (typeof renderGoals === "function") renderGoals(); };
    } else if (typeof nextGoal === "function") {
      const _ng = nextGoal();
      // ★門番：目標タイトルは未登場キャラの名前・章題を含む（例「スミカと総資産（第3話）」）ので、
      //   g.title を直読みせず goalTitleSafe() でマスク版を得る（未登場なら「？？？」）。typeofは読込順の保険。
      const path = _chapterPath;
      const _gt = path ? path.home : _ng ? ((typeof goalTitleSafe === "function") ? goalTitleSafe(_ng) : _ng.title) : "";
      _title = _ng ? `${(typeof goalIconSafe === "function") ? goalIconSafe(_ng) : _ng.icon} ${_gt}` : "✨ すべて達成しました！";   // アイコンもネタバレ除けを通す（目標画面と同じ）
      _onclick = () => { if (typeof renderGoals === "function") renderGoals(); };
      // ★行き先がいま開いている目標は、札を押したらそのまま行き先へ運ぶ（2026-11-12）。
      //   以前は必ず目標の一覧を挟み、そこで「▶ モールへ」を押し、モールの中で服を探す、の3手だった。
      //   直行するのは「行き先があり（go）、入れる状態で（goIf）、行けば用が足りる（directIf）」ときだけ。
      //   物語の目標は、その話が読めるようになるまでは一覧（残っている条件が書いてある）を開く。
      //   行き先の無い目標（レースで達成するもの）は、これまでどおり一覧を開く。
      try {
        if (path && path.type !== "wallet") {
          primaryChapterOneEntry = path.id === "1";
          _cls += " hl-goal--act hl-goal--go";
          _onclick = path.go;
        } else if (_ng && typeof _ng.go === "function" && (!_ng.goIf || _ng.goIf()) && (!_ng.directIf || _ng.directIf())) {
          primaryChapterOneEntry = _ng.id === "readCh1";
          _cls += " hl-goal--act hl-goal--go";
          _onclick = () => { try { _ng.go(); } catch (e) { if (typeof renderGoals === "function") renderGoals(); } };
        }
      } catch (e) {}
    }
    if (_title) {
      const goalBtn = el("button", _cls);
      if (_cls.includes("hl-goal--final")) {
        const chapter = p.shingan?.festival?.story;
        const step = chapter?.reportStep;
        let intentStage = step;
        const short = { atlas:"島の地図", coast:"八龍探し", welcome:"竜舎", works:"会場づくり", town:"催し", dispatch:"取材", contact:"写真", desk:"読者の声",
          studio:"試走", trialDesk:"中継席", issue:"夜明け", loom:"赤い旗", vow:"号外", declare:"決戦", race:"本番", photo:"決勝線",
          lastWing:chapter?.watched?"手帖の続き":"最後の一頭", verdict:"決着", other:"払戻", farewell:"朝ごはん", return:chapter?.atHill?"坂の上":"観客席", sanctuary:"表紙選び", grace:"加護",
          tavern:chapter?.encore?"再上映":"上映会", supper:chapter?.develop?"三連写":"映写機", tide:"二人の散歩", scrap:"手帖", rush:"配信", cut:"中継", posted:"返信" };
        const reply = !arrival?.fromFifth && (!step || step==="atlas" || step==="coast") &&
          typeof poroAppraisalWaiting==="function" && poroAppraisalWaiting();
        // おでかけの全図と区別し、地図へ戻るたびに本編の今いる工程を出す。
        let prep="";
        if(!arrival?.fromFifth&&!reply&&!_pendingEnding&&step==="atlas"&&window.ShinganAtlas?.program&&
            window.ShinganAtlasUI?.resume&&typeof SHINGAN_ROSTER!=="undefined"&&typeof shinganScouted==="function"&&shinganScouted("poro")){
          const scouted=SHINGAN_ROSTER.filter(d=>shinganScouted(d.id)).map(d=>d.id);
          const opened=window.ShintoWorks?.count(window.ShintoWorks.read(chapter))||0;
          const {stage,count}=ShinganAtlas.program(chapter,{scouted},opened);
          intentStage = stage;
          prep=stage==="coast"?"仲間"+count+"/8":stage==="works"?"会場"+opened+"/3":short[stage]||"開催準備";
          _onclick=()=>ShinganAtlasUI.resume(p);
        }
        const label = _pendingEnding ? "結末へ" : reply ? (reply.left?"あと"+reply.left+"戦":"鑑定の返事") : prep || short[step] || (step ? "終章へ" : "島の地図");
        homeIntention = { name:label, stage:intentStage, go:_onclick, pending:_pendingEnding, appraisal:reply };
        const pic = el("img", "hl-fifth-icon"); pic.alt = "";
        pic.src = reply || /^仲間|^竜舎$/.test(prep) ? "images/dragons/poro.png" : step === "works" || /^会場/.test(prep) ? "images/story/late/course_desk.webp" : label === "島の地図" ? "images/konron/island_map.webp?v=20260727a" : "images/story/late/crowd.webp";
        goalBtn.setAttribute("aria-label", label + "　" + _title);
        goalBtn.title = _title;
        goalBtn.append(pic, el("span", "hl-goal-t", "５話 "+label), el("span", "hl-goal-caret", "›"));
        if (arrival?.fromFifth) goalBtn.classList.add("hl-fifth-first");
      } else if(/^第[1-5]話　/.test(_title)) {
        const [no,...to]=_title.split("　");
        const text=el("span","hl-goal-t hl-two");
        const which=el("small","");
        which.textContent=no;
        const where=to.join("　");
        text.append(which,document.createTextNode(_chapterPath?.type==="place"?where.replace(/へ$/,""):where));
        goalBtn.setAttribute("aria-label",_title);
        goalBtn.append(text,el("span","hl-goal-caret","▸"));
      } else goalBtn.innerHTML = `<span class="hl-goal-t">${(typeof mmGiLead === "function") ? mmGiLead(_title) : _title}</span><span class="hl-goal-caret">▸</span>`;
      if (_onclick) goalBtn.onclick = _onclick;
      topRow.appendChild(goalBtn);
      // C4解消：☄️メーターチップの“ホーム初出”時に一度だけ自動説明（従来は島の経済画面でしか出なかった）。
      //   ★ホームの順番の列の「説明」に並べる（2026-11-14）＝ミミの一言・知らせのあと、1つずつ。以前は 0.5秒後に出して、解放の知らせを次の到着へ譲らせていた。
      if (_cls.indexOf("hl-goal--ep") >= 0 && typeof maybeShowMeterHelpFirstTime === "function" &&
          !(typeof getStoryFlag === "function" && getStoryFlag("epMeterHelpSeen"))) {
        homeQueuePush({ key: "meterHelp", order: HOME_Q_ORDER.advice,
          start: function () { maybeShowMeterHelpFirstTime(); return !!document.querySelector(".navpop-ov"); },
          finished: function (el) { return el > 200 && !document.querySelector(".navpop-ov"); } });
      }
    }
  }

  // 📖 第1話が未読で読めるあいだは、目標の札のすぐ下に小さな入口を残す（2026-11-14・Codex 4回め §4-2・§6-3）。
  //   一度きりの帯（新しいエピソード公開）が消えたあと、本編を探す入口が「メディア」のタブだけになり、
  //   目標の「はじめて的中する」だけの反復へ閉じていた。押すと第1話へ。目標の判定・章の解放条件は変えない（読むだけ）。
  //   初出走前から入口を置き、レースへ進む選択肢も残す。章題は帯と同じ門番（chapterTeaseTitle）を通す。
  //   ミミの顔にかからないよう、左上の短い2行だけ（幅は style.css .hl-storytip の max-width で抑える）。
  try {
    const _ch1 = (typeof STORY_CHAPTERS !== "undefined") ? STORY_CHAPTERS.find(c => c.id === "1") : null;
    if (!primaryChapterOneEntry && _ch1 && typeof chapterRead === "function" && !chapterRead("1")
        && typeof chapterAvailable === "function" && chapterAvailable("1")
        && typeof renderStoryChapter === "function") {
      const _t1 = ((typeof chapterTeaseTitle === "function") ? chapterTeaseTitle(_ch1) : "").replace(/^第1話[\s　]*/, "");
      const tip = el("button", "hl-storytip",
        `<span class="hl-storytip-tx"><b>${gi("book")} はじめの出会い</b>${_t1 ? `<small>${_t1}</small>` : ""}</span><span class="hl-storytip-caret">▸</span>`);
      tip.title = "物語の第1話を読む";
      tip.onclick = (e) => { e.stopPropagation(); renderStoryChapter("1"); };
      stage.appendChild(tip);
    }
  } catch (e) {}

  // 背景の火の粉（CSSのみで常時ゆらめく・reduced-motionでは非表示）＝画面が止まって見えない
  const emb = el("div", "hl-embers");
  emb.innerHTML = "<span></span><span></span><span></span><span></span><span></span><span></span><span></span>";
  stage.appendChild(emb);

  // 左下カラム：流れるコメントのみ。★デザイン刷新：📋ミッション帯はヒーローから撤去（🎯目標チップと
  //   内容重複＋立ち絵上の低コントラスト帯が雑然の主因だった。ミッションはSNS/目標画面で確認）。
  const left = el("div", "hl-left");
  const cms = el("div", "hl-comments");
  left.appendChild(cms);
  stage.appendChild(left);

  // ミミの吹き出し（配信トーク）。挨拶＋タップ反応＋ときどき小ネタ。VN立ち絵は出さない。
  const speech = el("div", "hl-speech hidden");
  stage.appendChild(speech);
  let _speechT = 0;
  // 吹き出しが邪魔な時はタップで即消し（フェードアウト）。ミミ本体のタップ（鑑賞）とは独立。
  speech.addEventListener("click", (e) => {
    e.stopPropagation();
    clearTimeout(_speechT);
    speech.classList.add("out");
    setTimeout(() => speech.classList.add("hidden"), 420);
  });
  function mimiSay(text, ms) {
    if (!text) return;
    // （ホームのSEは撤去：mimiSayは自動バンター/ギフト/反応で頻発し「うるさい」ため鳴らさない）
    clearTimeout(_speechT);
    speech.textContent = text;
    speech.classList.remove("hidden", "out");
    void speech.offsetWidth;
    _speechT = setTimeout(() => { speech.classList.add("out"); }, ms || 4200);
  }
  // 吹き出しを引っ込める（押したときと同じ消え方）。引っ込めるあいだに次の一言が出たら、そちらは消さない。
  function _hideSpeech() {
    clearTimeout(_speechT);
    speech.classList.add("out");
    const t = setTimeout(() => { if (state.ui.screen === "home" && speech.classList.contains("out")) speech.classList.add("hidden"); }, 420);
    try { if (window._hlTimers) window._hlTimers.push(t); } catch (e) {}
  }
  // ★挨拶と、財布で起きた出来事への一言（上の homeWalletLine）は、ホームの順番の列の先頭に並ぶ（2026-11-14・homeQueueArrive）。
  //   言う文は出す瞬間に決め、「言った」印もそのときに付ける。挨拶をする到着では財布の一言は言わない（出来事の印は片づける）。
  //   列は、この吹き出し・表情の切り替えを下の window._hlSay から使う（描き直したら、新しいホームのものに替わる）。
  try { if (_doGreet) homeWalletLineDone(); } catch (e) {}
  // ★配信前（静かモード）は「コメント」「差し入れ」「見てくれてる」など配信前提の台詞を出さない（視聴者はまだいない）
  const _BANTER = broadcast
    ? ["今日はどの竜を推す〜？", "コメントありがとっ！", "いっしょに当てようね！", "耳、さわっていいよ？ うそうそ。", "オッズ、よーく見てね。", "ぱほぱほ〜♪", "推し竜、見つかった？", "差し入れ、うれしいな♪"]
    : ["今日はどの竜にしようかな〜？", "いっしょに当てようね！", "耳、さわっていいよ？ うそうそ。", "ぱほぱほ〜♪", "推し竜、見つかった？", "竜って、みんな顔がちがうんだね……！", "レース場の歓声、ここまで聞こえる……！"];
  const _banter = () => mimiSay(_BANTER[Math.floor(Math.random() * _BANTER.length)]);
  // ミミ本体タップ＝状況に合わせて一言（来訪者ミミの口調・表情リアクション付き）。表示専用＝レース数値不変。
  const _MIMI_SAY = broadcast
    ? ["わっ、見てくれてるの…？ えへへ。", "今日もいっしょにドキドキしよ？", "コメント、ぜんぶ読んでるよ！", "ぱほぱほ〜♪", "耳、さわっちゃだめ……ちょっとだけならいいかも？", "この世界、まだ慣れないけど…がんばるっ！", "次はどの子に賭けようかな…", "応援、すっごく力になるんだ！", "わたし、予想家ミミです。よろしくねっ", "ふぁ…ちょっとねむい、かも？"]
    : ["ひゃっ、なになに？", "今日もいっしょにドキドキしよ？", "ぱほぱほ〜♪", "耳、さわっちゃだめ……ちょっとだけならいいかも？", "この世界、まだ慣れないけど…がんばるっ！", "次はどの子に賭けようかな…", "わたし、予想家ミミです。よろしくねっ", "ふぁ…ちょっとねむい、かも？"];
  function _mimiTalk() {
    if (state.ui.screen !== "home") return;
    let line, mood = "smile";
    if (p.streak >= 3) { line = `${p.streak}連勝だって…！ すごくない？`; mood = "happy"; }
    else if (p.coins <= 0) { line = "うぅ、コインがピンチかも…！"; mood = "panic"; }
    else if (p.coins >= 100000000) { line = "コイン、こんなに……！ どうしよ〜！"; mood = "happy"; }
    else if (Math.random() < 0.55) { line = _MIMI_SAY[Math.floor(Math.random() * _MIMI_SAY.length)]; mood = /[！]/.test(line) ? "happy" : "smile"; }
    else { line = _BANTER[Math.floor(Math.random() * _BANTER.length)]; }
    mimiSay(line);
    try { _flipTo(mood); setTimeout(() => { if (state.ui.screen === "home") _flipTo("default"); }, 2300); } catch (e) {}
    try { if (!_reduce) { const r = stage.getBoundingClientRect(); if (r.width) { _heart(r.width * 0.5, r.height * 0.42); _heart(r.width * 0.5 + 22, r.height * 0.47); } } } catch (e) {}
  }

  wrap.appendChild(stage);

  // アイドル演出（多重サイン呼吸＋体重移動＋バネ式視線追従）。pointerはgaze目標だけ更新。
  const _mimiImg = mimiIn.querySelector("img");
  stage.addEventListener("pointermove", function (e) {
    const r = mimi.getBoundingClientRect(); if (!r.width) return;
    _mimiGaze.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
    _mimiGaze.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
  });
  stage.addEventListener("pointerleave", function () { _mimiGaze.tx = 0; _mimiGaze.ty = 0; });
  startMimiIdle(mimiIn, _mimiImg);

  // ── ライブ演出（表示専用）：視聴者数・コメント・ハート。離脱でタイマー停止。
  if (window._hlTimers) window._hlTimers.forEach(clearInterval);
  window._hlTimers = [];
  // ★省電力（2026-11-14）：下の演出のタイマーは、ホームを離れたら全部止める（state.ui.screen のガード）。以前は配信モードの
  //   視聴者数の係だけが止めていて、静かモードではほかの画面にいるあいだも空回りしていた。ページが裏に回っているあいだ
  //   （document.hidden）は演出を進めない。止めたタイマーは、次にホームを描くとき（renderHome）にまた動き出す。
  const _hlOff = () => {
    if (state.ui.screen !== "home") { try { window._hlTimers.forEach(clearInterval); } catch (e) {} return true; }
    return !!document.hidden;
  };
  // ホームの順番の列が使う吹き出しと表情（homeQueueArrive は renderHome の最後で呼ぶ）
  window._hlSay = { say: mimiSay, hide: _hideSpeech, flip: function (ex) { _flipTo(ex); }, speech: speech };
  const _reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const _fame = (state.assets && state.assets.fameValue) || 0;
  let _viewers = 380 + p.rank * 260 + ((p.villageLevel || 1) * 180) + Math.min(4000, p.completedRaces * 6) + Math.floor(_fame / 50);
  const _fmtV = v => v >= 10000 ? (v / 10000).toFixed(1) + "万" : v.toLocaleString("ja-JP");
  if (broadcast && viewersEl) {   // ★視聴者数は配信モードのみ（viewersEl は帯内の <b> 要素そのもの）
    const _vB = viewersEl;
    _vB.textContent = _fmtV(_viewers);
    window._hlTimers.push(setInterval(() => {
      if (_hlOff()) return;
      _viewers = Math.max(120, Math.round(_viewers * (1 + (Math.random() - 0.48) * 0.05)));
      _vB.textContent = _fmtV(_viewers);
    }, 2600));
  }

  const _CMN = ["竜見の村人", "観客アヤ", "常連のジジ", "旅の予想屋", "バニー推し", "島っ子", "屋台のおやじ", "夜勤あけ", "遠征組", "はじめて見た",
    "竜舎の常連", "村の子ども", "予想ノート勢", "観光客さん", "ベテラン勢", "屋台の常連", "通りすがり", "町外れの占い師"];
  const _CMC = ["#57b1dd", "#6ac06a", "#e0a0c0", "#caa44a", "#9a6ad0", "#ff9a5c"];
  const _CMT = ["ミミちゃん今日も推す！", "初見です！よろしく！", "🐲🐲🐲", "ぱほぱほ〜！", "今日こそ波乱こい", "本命党です", "穴党ですが何か", "耳ぴょこぴょこかわいい", "その衣装どこで買ったの？", "レースまだかな", "🔥🔥🔥", "💖💖", "ポロちゃん推し", "オッズ見てから来た", "村から応援してます", "🥕どうぞ", "昨日の波乱すごかった", "おやつ持ってきた", "今日の本命教えて", "かわいいの域を超えてる",
    "今日も配信おつかれ！", "ミミちゃんの予想たより", "次のレースわくわく", "本命か穴か悩む〜", "耳ぴょこんかわいすぎ", "今日の調子どう？", "いっしょにドキドキしたい", "竜たちかっこいい！", "また来ちゃった！", "投げ銭しちゃう🪙", "実況たのしみ", "推し竜に全ツッパ", "コメント読んでくれる？", "ぱほぱほ言って〜", "癒やされる〜", "がんばれミミちゃん！", "今日のラッキー竜は？", "村の誇りだよ"];
  // ★門番：ポロは poroFound()（単勝2勝目）で出会うまで名前を出さない＝「ポロちゃん推し」が
  //   発見前に流れると命名のオチが潰れる。fail-closed＝門番が無ければポロ入りの台詞は出さない。
  const _CMT_OK = (typeof poroFound === "function" && poroFound()) ? _CMT : _CMT.filter(t => t.indexOf("ポロ") < 0);
  const recentCm = [];
  function _addCm(name, color, text, cls) {
    const d = el("div", "hl-cm" + (cls ? " " + cls : ""));
    const author = el("b", "", name);
    author.style.color=color;
    d.append(author,document.createTextNode(text));
    if(!cls){recentCm.push(text);if(recentCm.length>7)recentCm.shift();}
    cms.appendChild(d);
    while (cms.children.length > 8) cms.removeChild(cms.firstChild);   // ★最新8件（縦の表示領域+60%分・ユーザー指示③）
  }
  // 状況連動コメント：今のプレイ状況（連勝/コイン/ランク/勝率/時間帯/衣装…）に合う台詞を集める（表示専用）
  function _ctxCm() {
    const out = [];
    const wr = p.completedRaces > 0 ? Math.round(p.wins / p.completedRaces * 100) : 0;
    let hour = 12; try { hour = new Date().getHours(); } catch (e) {}
    if (p.streak >= 5) out.push("連勝とまらないっ！", "もう伝説の域では？", "この流れ乗るしかない");
    else if (p.streak >= 3) out.push(`${p.streak}連勝とかすごっ`, "波に乗ってるね〜", "ミミちゃん絶好調！");
    else if (p.streak >= 2) out.push("お、連勝きてる？", "いい流れ〜");
    if (p.coins <= 0) out.push("ミミちゃんドンマイ！", "次があるさ……！", "村のみんなで支える🥕", "ここからの巻き返し見たい");
    else if (p.coins < 300) out.push("コインピンチ…がんばれ！", "ここは慎重にいこ？");
    if (p.coins >= 100000000) out.push("億超えてて草", "金銭感覚バグってる笑", "ミミ様とお呼びしたい");
    else if (p.coins >= 10000000) out.push("コイン持ちすぎでは…！", "羽振りよすぎる〜");
    if (p.rank >= 6) out.push("さすが上級者の風格", "格が違うわ…", "予想家の鑑");
    else if (p.rank <= 1) out.push("これからこれから！", "応援してるよ〜！");
    if (p.completedRaces >= 10 && wr >= 50) out.push(`的中率${wr}%えぐい`, "予想の鬼や…");
    if (p.completedRaces >= 50) out.push("歴戦のミミちゃん", "ベテランの貫禄だ");
    if ((p.biggestPayout || 0) >= 100000) out.push("あの大穴当てた人だ！", "伝説の配当みたわ");
    if (hour >= 5 && hour < 11) out.push("おはよ〜ミミちゃん", "朝から配信えらい！");
    else if (hour >= 22 || hour < 4) out.push("夜更かし配信？", "夜のミミもいいね", "ねむくないの〜？");
    try { const o = outfitById(oid); if (o && o.name) out.push(`その「${o.name}」似合ってる！`, "今日の衣装かわいい〜"); } catch (e) {}
    // ★2026-12-11 Pyogramの投稿を視聴者が拾う（最新の投稿・伸びた投稿・本数）。表示専用。
    try {
      const mp = ((p.sns || {}).myPosts || []);
      if (mp.length) {
        out.push("こないだの投稿みたよ〜", "Pyogramから来ました！");
        const last = mp[mp.length - 1];
        if (last && last.text) out.push(`「${String(last.text).slice(0, 12)}」の写真すき`);
        if (typeof myPostBuzzing === "function" && mp.some(myPostBuzzing)) out.push("バズってた人だ！", "切り抜きから来ました", "あの投稿で知った〜");
        if (mp.length >= 10) out.push("投稿ぜんぶ見返した", "アーカイブ勢です");
      }
      if (typeof advisorMet === "function" && advisorMet("makura")) out.push("マクラの配信から来た！", "実況の人の言ってた子だ");
    } catch (e) {}
    // ★R2（2026-08-01）：レースだけ繰り返す層に「島に何かある」と気づかせる。
    //   ★数を出さない（「30か所未訪問」は宣告になる）。**具体的な場所や料理の名前**で誘う。
    //     視聴者が勝手に喋っているだけ＝押し付けない（誘導であって指示ではない）。
    //     未消化がある時だけ候補に混ぜ、無ければ黙る。消化を強制する表現は使わない。
    try {
      const bl = (typeof actionBacklog === "function") ? actionBacklog() : {};
      if (bl.spots > 0 && typeof KONRON_SPOTS !== "undefined" && typeof _kmSpotOpen === "function") {
        const seenS = ((p || {}).kurashi || {}).spotsSeen || {};
        const yet = Object.keys(KONRON_SPOTS).filter(id => _kmSpotOpen(KONRON_SPOTS[id]) && !seenS[id] && (typeof _kmHiddenQuiet !== "function" || _kmHiddenQuiet(id)));   // 隠しスポットの名前を、見つける前にコメントが口走らない
        if (yet.length) {
          const s = KONRON_SPOTS[yet[Math.floor(Math.random() * yet.length)]];
          if (s && s.name) out.push(`${s.name}、行った？`, `${s.name}の写真みたい〜`);
        }
        out.push("島の景色も配信してほしい", "観光回もみたいな〜");
      }
      if (bl.meals > 0 && typeof MEALS !== "undefined" && typeof mealUnlocked === "function") {
        const eaten = ((typeof mealData === "function") ? mealData() : {}).eaten || {};
        const yetM = MEALS.filter(m => mealUnlocked(m) && !eaten[m.id]);
        if (yetM.length) {
          const m = yetM[Math.floor(Math.random() * yetM.length)];
          if (m && m.name) out.push(`${m.name}おいしいよ！`, `${m.name}まだ食べてないでしょ〜`);
        }
      }
      if (bl.dragons > 0) out.push("あの竜、気になるなあ", "龍舎に空きあるでしょ〜");
    } catch (e) {}
    return out;
  }
  // 旗を返して部屋へ戻った直後は、今見ていた配信の続きから。
  const afterStand = arrival?.fromCredits ? [
    ["マクラ","#f3bce4"," おかえり、ミミ！"],
    ["ミズ","#a1d7ea"," ふふっ。帰りの便、当たったかしら？"],
    ["セレスティア","#dbbcff"," 明日はどこ歩こうか、ミミちゃん。"]
  ] : arrival?.fromFifth && p.flags?.shrineFlagReturned ? [
    ["船の二人","#a1d7ea"," 最終の船、間に合ったよ"],
    ["朝市の店主","#edcb85"," 明日の朝市、何人分仕込めばいい？"],
    ["マクラ","#f3bce4",p.flags?.makuraLastFilmed==="poro"?" 八着の子まで、ばっちり撮れてた！":" ミミ、坂の映像、残しとくね"]
  ] : [];
  function _randCm() {
    if (afterStand.length) { _addCm(...afterStand.shift()); return; }
    // 出会い済みの顧問がたまに登場（雰囲気のみ・表示専用）
    try {
      // ★門番：総資産だけで判定していたため、第5話未読でも総資産1億を超えた瞬間にセレスティアが
      //   本名・専用色・固有セリフでコメント欄に流れ、正体がバレていた（他画面は「あのお姉さん」でマスク中）。
      //   登場の唯一の述語＝advisorMet()。表示名/記号/色も castNameSafe/castSymbolSafe/castColorSafe を必ず通す。
      const met = (typeof advisorMet === "function")
        ? Object.keys(STORY_CAST).filter(k => advisorMet(k)) : [];   // fail-closed：門番が無ければ誰も出さない
      if (met.length && Math.random() < 0.16) {
        const k = met[Math.floor(Math.random() * met.length)];
        let t = ((typeof storyVoiceLine === "function") && storyVoiceLine(k, "race")) || (STORY_CAST[k] || {}).gives || "";
        if (t.length > 34) t = t.slice(0, 33) + "…";
        if (t&&!recentCm.includes(t)) {
          _addCm(((typeof _castGi === "function") ? _castGi(castSymbolSafe(k)) : castSymbolSafe(k)) + castNameSafe(k).split("・")[0], castColorSafe(k), t);
          return;
        }
      }
    } catch (e) {}
    // 状況連動を優先（約35%）→ 残りは汎用プールから
    try {
      const ctx = _ctxCm().filter(t=>!recentCm.includes(t));
      if (ctx.length && Math.random() < 0.35) {
        _addCm(_CMN[Math.floor(Math.random() * _CMN.length)], _CMC[Math.floor(Math.random() * _CMC.length)], ctx[Math.floor(Math.random() * ctx.length)]);
        return;
      }
    } catch (e) {}
    const pool = _CMT_OK.filter(t=>!recentCm.includes(t));
    _addCm(_CMN[Math.floor(Math.random() * _CMN.length)], _CMC[Math.floor(Math.random() * _CMC.length)], pool[Math.floor(Math.random() * pool.length)]);
  }
  // ★流れる視聴者コメントは配信モードのみ（スマホ購入＝SNS解放より前は出さない）。
  //   静かモードはミミの独り言(_banter)と背景・目標だけ＝“配信”はまだ始まっていない、という状態を守る。
  if (broadcast) {
    _randCm(); window._hlTimers.push(setTimeout(()=>{ if(!_hlOff())_randCm(); }, 900));
    window._hlTimers.push(setInterval(() => {
      if (_hlOff()) return;
      if (Math.random() < 0.7) _randCm();
    }, 3300));
  }

  function _heart(x, y, ch) {
    if (!broadcast) return;   // ★ハート(いいね)は配信モードのみ＝全発生をここで一括ゲート（独り言/タップ反応は別途維持）
    const h = document.createElement("span");
    h.className = "hl-heart";
    if (ch && ch !== "⭐") h.textContent = ch;   // ギフトの品（🥕など）は品物の絵としてそのまま
    else {   // いいね・入場の噴出＝線アイコンを塗りつぶして色を付ける（絵文字の色ばらつきをやめる）
      h.innerHTML = gi(ch === "⭐" ? "star" : (Math.random() < 0.14 ? "sparkles" : "heart"));
      h.style.color = ch === "⭐" ? "#ffd34d" : ["#ff5c8a", "#ff7aa8", "#ffd34d", "#ff9a4a", "#7fe0a8", "#7cc0ff", "#ffffff"][Math.floor(Math.random() * 7)];
    }
    h.style.left = x + "px"; h.style.top = y + "px";
    h.style.setProperty("--dx", (Math.random() * 48 - 24).toFixed(0) + "px");
    h.style.setProperty("--rz", (Math.random() * 40 - 20).toFixed(0) + "deg");
    h.style.fontSize = (15 + Math.random() * 14).toFixed(0) + "px";
    stage.appendChild(h);
    h.addEventListener("animationend", () => h.remove());
  }
  stage.addEventListener("pointerdown", (e) => {
    // ステージ余白タップ＝ハートのみ（ミミ本体タップは _mimiTalk が一言を担当・二重発火しない）
    if (_reduce) return;
    const r = stage.getBoundingClientRect();
    const n = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) _heart(e.clientX - r.left + (Math.random() * 18 - 9), e.clientY - r.top);
  });
  window._hlTimers.push(setInterval(() => {
    if (_hlOff()) return;
    if (!speech.classList.contains("hidden") && !speech.classList.contains("out")) return;  // まだ喋っている間は重ねない
    if (homeQueueBusy()) return;                                                             // 到着の一言・知らせが先（ホームの順番の列）
    if (Math.random() < 0.5) _banter();
  }, 13000));
  if (!_reduce) window._hlTimers.push(setInterval(() => {
    if (_hlOff() || !broadcast) return;   // ハートは配信モードだけ（_heart も同じ門番）＝静かモードでは位置も測らない
    const r = stage.getBoundingClientRect();
    if (r.width) _heart(r.width * (0.84 + Math.random() * 0.1), r.height * (0.55 + Math.random() * 0.3));
  }, 3800));

  // 入場通知（TikTokの "joined" 風・表示専用）：ときどき誰かが遊びに来る。
  // まれにVIPが金の入場バナー＋⭐バーストで来る＝配信の「おっ」という瞬間（表示のみ）。
  const _VIPS = ["👑 推し竜団長", "🐉 竜好きの長老", "💎 島いちの太客"];
  // ★門番：マクラの「お忍び入場」は出会った後だけ（未登場の顧問の固有名を配信に出さない）。
  //   実運用では配信＝スマホ購入＝第4話後だが、フラグの前後関係に依存せず advisorMet() で明示的に塞ぐ。
  if (typeof advisorMet === "function" && advisorMet("makura")) {
    _VIPS.push(castSymbolSafe("makura") + " " + castNameSafe("makura").split("・")[0] + "（お忍び）");
  }
  function _joinCm(vip) {
    if (vip) {
      const vnm = _VIPS[Math.floor(Math.random() * _VIPS.length)];
      _addCm((typeof mmGiLead === "function") ? mmGiLead(vnm) : vnm, "#ffd34d", " が入場しました！", "join vipjoin");   // 頭の記号は線の図像に
      if (!_reduce) {
        const r = stage.getBoundingClientRect();
        if (r.width) for (let i = 0; i < 5; i++) ((d) => setTimeout(() => {
          if (state.ui.screen === "home") _heart(r.width * (0.2 + Math.random() * 0.6), r.height * (0.38 + Math.random() * 0.38), "⭐");
        }, d))(i * 110);
      }
      return;
    }
    const nm = _CMN[Math.floor(Math.random() * _CMN.length)];
    _addCm(gi("star") + nm, "#b9a0ff", " が遊びにきた！", "join");
  }
  if (broadcast) window._hlTimers.push(setInterval(() => {   // ★入場通知は配信モードのみ
    if (_hlOff()) return;
    if (Math.random() < 0.4) _joinCm(Math.random() < 0.12);
  }, 9500));

  // ギフト演出（投げ銭ごっこ・完全に表示専用＝コインは1枚も動かない）：
  // コメント＋絵文字が舞い上がる。レアギフト(💎)は大きく舞ってミミが必ずお礼。
  const _GIFTS = [
    { e: "🥕", n: "ニンジン", w: 5 }, { e: "🍖", n: "ドラゴンミート", w: 3 },
    { e: "🌸", n: "花束", w: 3 }, { e: "🍩", n: "ドーナツ", w: 2 }, { e: "💎", n: "竜の宝石", w: 1 }];
  const _GIFT_THX = ["わ〜！ありがとうっ！", "だいじにするねっ！", "ぱほぱほ〜！感謝です！", "えへへ、うれしい〜！"];
  function _giftCm() {
    const pool = []; _GIFTS.forEach(g => { for (let i = 0; i < g.w; i++) pool.push(g); });
    const g = pool[Math.floor(Math.random() * pool.length)];
    const nm = _CMN[Math.floor(Math.random() * _CMN.length)];
    const rare = g.e === "💎";
    _addCm(gi("gift") + nm, "#ffcf6e", ` が ${g.n}${g.e} を投げた！`, "gift");   // 品物の絵（g.e）は品物としてそのまま
    if (!_reduce) {
      const r = stage.getBoundingClientRect();
      const n = rare ? 12 : 5 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        ((d) => setTimeout(() => {
          if (state.ui.screen !== "home" || !r.width) return;
          _heart(r.width * (0.25 + Math.random() * 0.5), r.height * (0.4 + Math.random() * 0.35), g.e);
        }, d))(i * 90);
      }
    }
    if (rare && !_reduce) {   // ② レアギフトは全画面フラッシュ＋広がるリング
      const fx = document.createElement("div");
      fx.className = "hl-flashfx";
      stage.appendChild(fx);
      fx.addEventListener("animationend", () => fx.remove());
    }
    if ((rare || Math.random() < 0.35) && !homeQueueSpeaking()) {   // 到着の一言を読んでいる最中は、お礼で上書きしない
      mimiSay(_GIFT_THX[Math.floor(Math.random() * _GIFT_THX.length)]);
      try { _flipTo("happy"); setTimeout(() => { if (state.ui.screen === "home") _flipTo("default"); }, 2300); } catch (e) {}
    }
  }
  if (broadcast) window._hlTimers.push(setInterval(() => {   // ★ギフト演出は配信モードのみ
    if (_hlOff()) return;
    if (Math.random() < 0.55) _giftCm();
  }, 21000));
  window._hlFx = { join: _joinCm, gift: _giftCm };   // 動作確認用フック（表示専用）

  // ミミの表情カードフリップ：基本は default、時々クルッと回転して別表情→また回転して戻る。
  // 回転は .hl-mimi-flip（アイドル演出のtransformとは別レイヤ）で行い、直角(90°)の瞬間に画像を差し替える。
  // 「急に切り替わる」対策：対象表情を事前プリロードし、ロード済みのものだけ回す＝無回転ポップを防止。
  const _flipEl = mimiIn.querySelector(".hl-mimi-flip");
  const _flipImg = _flipEl ? _flipEl.querySelector("img") : null;
  const _ALT_EX = ["smile", "happy", "panic"];
  const _exReady = { default: true };
  _ALT_EX.forEach(ex => { const im = new Image(); im.onload = () => { _exReady[ex] = true; }; im.src = outfitImg(oid, ex); });
  const FLIP_MS = 230;            // CSS .hl-mimi-flip の transition と一致（真横で差し替え）
  let _exprNow = "default";
  let _flipping = false;          // 回転中の再入ガード（タイマー競合で二重トグルしない）
  function _flipTo(ex) {
    if (!_flipEl || !_flipImg || _flipping || ex === _exprNow) return;
    if (!_exReady[ex]) return;    // 未ロードなら今回は見送り（次の機会に・ポップ回避）
    _flipping = true;
    const src = ex === "default" ? _defSrc : outfitImg(oid, ex);
    if (_reduce) { _flipImg.src = src; _exprNow = ex; _flipping = false; return; }
    _flipEl.classList.add("flipping");                         // 0→90°（エッジオンへ）
    setTimeout(() => {
      if (!document.contains(_flipEl)) { _flipping = false; return; }
      _flipImg.src = src; _exprNow = ex;                       // 真横の瞬間に差し替え（プリロード済み＝即時）
      _flipEl.classList.remove("flipping");                    // 90→0°（新しい面が回って出てくる）
      setTimeout(() => { _flipping = false; }, FLIP_MS);
    }, FLIP_MS);
  }
  window._hlTimers.push(setInterval(() => {
    if (_hlOff() || _flipping || ((arrival?.fromFifth || arrival?.fromCredits) && !speech.classList.contains("hidden"))) return;
    if (_exprNow === "default") {
      if (Math.random() < 0.6) _flipTo(_ALT_EX[Math.floor(Math.random() * _ALT_EX.length)]);
    } else {
      _flipTo("default");   // 数秒見せたらデフォルトへ戻る
    }
  }, 5200));

  // ── 下段（固定ドック）：レースへ進む → ナビ のみ。
  //   ・コメント/いいねバー＝常設なので flex の独立層(.hl-actionbar)（stageとdockの間・足元の接地は保つ）。
  //   ・🙏無心 / ⚔️最終決戦＝「いま次にやること」なので🎯目標チップに統合済み（上の goalBtn）＝
  //     ここでは作らない＝ミミの上に被るCTAなし・立ち位置不変（ユーザー指摘）。
  const dock = el("div", "hl-dock");
  const raceTalkSlot = el("div", "race-talk-slot");
  raceTalkSlot.id = "race-talk-slot";
  dock.appendChild(raceTalkSlot);
  const actionFloat = el("div", "hl-actionbar");

  // 💬コメント入力＋❤️いいねバー（TikTok風の参加UI）＝★配信モードのみ（あなたが視聴者として参加）。静かモードでは非表示。
  if (broadcast) {
  const cmwrap = el("div", "hl-cmbar-wrap");
  const qr = el("div", "hl-qr hidden");
  const cmbar = el("div", "hl-cmbar");
  const inputLabel = gi("comment")+"ミミに聞く・コメント";
  const cmInput = el("button", "hl-cminput",inputLabel);
  cmInput.setAttribute("aria-expanded","false");
  qr.id="hl-comments-pop";
  cmInput.setAttribute("aria-controls",qr.id);
  const invitation=window.HomeQuestions?.invitation(p);
  const chats = [
    ["本命きめた？",()=>window.HomeQuestions?.favorite(p)],
    ["次どこ行く？",()=>window.HomeQuestions?.where(p,homeIntention)]
  ];
  const cheers = [
    ["がんばれー！","はいっ！　聞こえてますよ〜！"],
    ["ミミちゃんかわいい","……えへへ。耳まで赤くなってませんか？"],
    ["🐲🐲🐲","わっ、竜がいっぱいですっ！"],
    ["ぱほぱほ〜！","せーのっ、ぱほぱほ〜！"]
  ];
  function menu(open) {
    qr.classList.toggle("hidden",!open);
    cmInput.setAttribute("aria-expanded",String(open));
    cmInput.innerHTML=open?"閉じる　×":inputLabel;
  }
  function closeAnswer(focus=true) {
    menu(false);
    qr.replaceChildren();
    if(focus)cmInput.focus({preventScroll:true});
  }
  cmwrap.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!qr.classList.contains("hidden")){
      e.stopPropagation();closeAnswer();
    }
  });
  function response(r,from) {
    if(!r||!r.text||typeof r.go!=="function")return;
    const reply=el("div","hl-response");
    reply.setAttribute("role","status");
    const who=el("small",""), body=el("p",""), next=el("button","hl-response-go");
    who.textContent=from;
    body.textContent=r.text;
    next.textContent=r.name+"　›";
    next.onclick=()=>{
      if(state.ui.screen!=="home"||!next.isConnected)return;
      closeAnswer(false);
      r.go();
    };
    const again=el("button","hl-ask-more","別の話");
    again.onclick=questions;
    const choices=el("div","hl-response-actions");
    choices.append(again,next);
    reply.append(who,body,choices);
    qr.replaceChildren(reply);
    menu(true);
    again.focus({preventScroll:true});
  }
  function myComment(t,answer,reaction) {
    _addCm(gi("sparkles") + "あなた", "#ffd34d", " " + t, "you");
    try {   // ③ ミッション「コメント1回」を達成記録し、ピン表示を即時更新
      if (state.player.dailyM && !state.player.dailyM.cmt) {
        state.player.dailyM.cmt = 1;
        if (typeof saveGame === "function") saveGame();
        const mp = document.querySelector(".hl-missions");
        if (mp) mp.innerHTML = gi("notebook") + " " + ((typeof mmGiText === "function") ? mmGiText(_dailyMissionText()) : _dailyMissionText());
      }
    } catch (e) {}
    const reply=answer?.();
    if(reply)response(reply,"あなた　"+t);
    else {
      closeAnswer();
      mimiSay(reaction||"えへへ。まだ、考え中ですっ。");
    }
    _flipTo(reply?"smile":"happy");
    window._hlTimers.push(setTimeout(()=>{
      if (state.ui.screen==="home"&&cmwrap.isConnected) _flipTo("default");
    },2300));
  }
  function requestButton(cls) {
    const b=el("button",cls);
    b.textContent=invitation.question+"　›";
    b.title=invitation.who+"　"+invitation.question;
    b.onclick=()=>response(invitation,invitation.who+"　"+invitation.question);
    return b;
  }
  // 固定位置に一通だけ置く。流れるコメントの途中で別の行を押してしまわないようにする。
  if(invitation&&!arrival?.fromFifth&&!arrival?.fromCredits) {
    const b=requestButton("hl-listen");
    const tag=el("small","");tag.textContent=invitation.who;
    b.prepend(tag);left.append(b);
  }
  function questions(){
    const choices=el("div","hl-questions");
    chats.forEach(([t,answer])=>{
      const b=el("button","hl-qr-b hl-question",t);
      b.onclick=()=>myComment(t,answer);choices.append(b);
    });
    if(invitation)choices.append(requestButton("hl-qr-b hl-request"));
    cheers.forEach(([t,a])=>{
      const b=el("button","hl-qr-b hl-cheer",t);
      b.onclick=()=>myComment(t,null,a);choices.append(b);
    });
    qr.replaceChildren(choices);
    menu(true);
    choices.firstElementChild.focus({preventScroll:true});
  }
  cmInput.onclick=()=>qr.classList.contains("hidden")?questions():closeAnswer();
  cmbar.appendChild(cmInput);
  // 🎁ギフト：視聴者が投げるギフト演出を自分でも起こせる（TikTokの入力行＝[コメント][🎁][❤️]。
  // 投げ銭ごっこ＝表示専用・コインは1枚も動かない）
  const giftBtn = el("button", "hl-giftbtn", gi("gift"));
  giftBtn.title = "ギフトを投げる（ごっこ・無料）";
  giftBtn.onclick = () => { try { _giftCm(); } catch (e) {} };
  cmbar.appendChild(giftBtn);
  // ❤️いいね：タップでカウント＋ハート噴出。自動でもじわじわ増える（ライブ感・表示専用）
  let _likes = 1200 + Math.floor(_viewers * 6) + p.completedRaces * 15;
  const _fmtL = v => v >= 10000 ? (v / 10000).toFixed(1) + "万" : v.toLocaleString("ja-JP");
  const likeBtn = el("button", "hl-likebtn", `${gi("heart")}<b>${_fmtL(_likes)}</b>`);
  const _setLike = () => { const b = likeBtn.querySelector("b"); if (b) b.textContent = _fmtL(_likes); };
  likeBtn.onclick = () => {
    _likes += 1; _setLike();
    likeBtn.classList.remove("bump"); void likeBtn.offsetWidth; likeBtn.classList.add("bump");   // 数字がポンと跳ねる
    if (!_reduce) { const r = stage.getBoundingClientRect(); if (r.width) for (let i = 0; i < 2; i++) _heart(r.width * (0.78 + Math.random() * 0.16), r.height * (0.55 + Math.random() * 0.3)); }
    if (Math.random() < 0.07) mimiSay("いいね、ありがとっ！");
  };
  window._hlTimers.push(setInterval(() => {
    if (_hlOff()) return;
    if (Math.random() < 0.7) { _likes += 1 + Math.floor(Math.random() * 3); _setLike(); }
  }, 2600));
  cmbar.appendChild(likeBtn);
  cmwrap.appendChild(qr); cmwrap.appendChild(cmbar);
  actionFloat.appendChild(cmwrap);   // コメント/いいねバー（レースへ進むの直上に浮く）
  }   // ← end if(broadcast)：コメント入力/いいねバー

  // ※「次の一戦」台座はドック内（レースCTAの直上）に置く＝CTAと横幅が厳密に一致する（下部 raceBtn の直前で生成）。

  // 🙏無心(0コイン) / ⚔️最終決戦 は「いま次にやること」＝🎯目標チップ（上の goalBtn）に統合済み＝ここでは作らない。
  // コメント/いいねバーだけが常設フロート層＝出入りが無いのでミミの立ち位置も固定ドックも不動（ユーザー指摘）。
  if (actionFloat.children.length) wrap.appendChild(actionFloat);

  // H3磨き3：タブ/CTA押下→130msのフェードで次画面へ（遷移の連続性＝ガタつかせない）。
  // reduced-motion時と静かモードは即遷移のまま。表示のみ。
  const _tikGo = (fn) => {
    const appEl = document.getElementById("app");
    const reduce = (typeof matchMedia === "function") && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!appEl || !broadcast || reduce) { fn(); return; }
    appEl.classList.add("scr-fade");
    setTimeout(() => {
      try { fn(); } finally { requestAnimationFrame(() => appEl.classList.remove("scr-fade")); }
    }, 130);
  };
  // 🐉「次の一戦」台座＝★静かモードのみ・ドック内でCTAの直上に。CTAと同じ dock に入るので横幅が厳密に一致。
  //   ★表示専用＝featuredRaceToday() を読むだけ（レース生成・着順・オッズ・配当には触れない）。
  //   1行・レース名だけ（時刻/距離/天気の詰め込みと途中改行を廃止＝「何の一戦か」だけを静かに示す台座）。
  if (!broadcast) {
    try {
      // 注目の達成ボーナスを受け取ったあとは、別のレースを薦める（ui_render.js nextRaceSuggestion）。
      const _nr = (typeof nextRaceSuggestion === "function") ? nextRaceSuggestion().race
        : ((typeof featuredRaceToday === "function") ? featuredRaceToday() : null);
      const _nm = (_nr && typeof raceFullName === "function") ? raceFullName(_nr) : "";
      if (_nm) {
        const _grade = (typeof gradeBadgeHTML === "function") ? gradeBadgeHTML(_nr.rank) : "";
        const nextBtn = el("button", "hl-nextrace");
        nextBtn.innerHTML =
          `<span class="hl-nextrace-tag">次の一戦</span>` +
          (_grade ? `<span class="hl-nextrace-grade">${_grade}</span>` : "") +
          `<span class="hl-nextrace-nm">${_nm}</span>` +
          `<span class="hl-nextrace-go">›</span>`;
        nextBtn.title = "レース選択へ";
        nextBtn.onclick = () => _tikGo(() => renderRaceSelect());   // CTA(.hl-race)と同じ遷移
        dock.appendChild(nextBtn);
      }
    } catch (e) {}   // 読めなければ静かに省略＝台座を出さないだけ（壊すより出さない）
  }

  // ★おなかが空っぽで走れないときは、このボタンがごはんへ送る（2026-11-13・ui_render.js hungryNeedsMeal）。
  //   以前は「レースへ進む」のまま、券を千切るところまで行ってから止めていた。すっからかんのときは上の札（無心する）が主役。
  const _eatFirst = (typeof hungryNeedsMeal === "function") && hungryNeedsMeal();
  // ★すっからかんのときは、このボタンが無心になる（2026-11-13）。左上の札（🙏 無心する）だけが入口で、いちばん大きい金のボタンは
  //   「レースへ進む」のまま＝押すとレース選択の「コインが尽きています」に当たって、またホームへ戻ることになっていた。
  const _brokeBtn = (typeof playerBroke === "function") && playerBroke() && typeof showMushinOverlay === "function";
  const raceBtn = el("button", "hl-race" + (_brokeBtn ? " hl-race--broke" : _eatFirst ? " hl-race--eat" : ""),
    _brokeBtn ? gi("hand") + "村のみんなに、無心する" : _eatFirst ? gi("meal") + "ごはんを食べて、レースへ" : gi("race") + "レースへ進む");
  raceBtn.onclick = _brokeBtn ? (() => showMushinOverlay())
    : (() => _tikGo(() => { if (_eatFirst && typeof renderMeals === "function") renderMeals(); else renderRaceSelect(); }));
  dock.appendChild(raceBtn);

  // ★ナビ＝常時10枠固定（docs/GAME_FLOW_REDESIGN.md §1・D1/D3/A4解消）。
  //   出入りで枠数が変わらない＝配信化してもレイアウトがガタつかない。ロック表現は2種だけ：
  //   ・条件明示ロック＝実アイコン＋🔒ラベル＋タップで解放条件（観光/モール/図鑑）
  //   ・？？？ミステリー枠＝サプライズ性が価値のもの（龍舎=ポロ・SNS=配信変身）
  // ★固定5タブ＝両モード共通（docs/HOME_COMMERCIAL_REDESIGN・バグ修正：静かモードが旧10ボタンの
  //   まま古かったのを解消）。配信=.tik（ライブ演出＋5番目SNS）／静か=クリーンなバー＋5番目図鑑。
  //   統合＝食べ歩き/買い物/龍舎→🏝島ハブ・物語/経済/ツリー/習い事/相談→🌳暮らしハブ・
  //   設定/シェア→ヘッダー⋯。タブは即遷移（配信のみフェード）。解放の見せ場（🔒＋条件ポップ）は維持。
  if (broadcast) wrap.classList.add("tik");
  const bar = el("div", "tik-bar");
  // ★箱方式：専用アイコン images/nav/<key>.svg があれば絵文字を差し替える（無ければwebp→絵文字＝安全）。
  //   差し替え時は NAV_ICON_V を bump してキャッシュ撃破。5枚：island/kurashi/meal/sns/stable（dexは早期用）。
  const NAV_ICON_V = "20260926a";   // アイコンSVGを差し替えたら上げる（紀行=ノートとペンに変更）
  const tikTab = (icon, label, go, opts) => {
    opts = opts || {};
    const b = el("button", "tik-tab" + (opts.center ? " center" : "") + (opts.locked ? " locked" : ""));
    b.innerHTML = `<span class="ic">${icon}</span><span class="lb">${label}</span>` + (opts.dot ? `<i class="dot"></i>` : "");
    if (opts.img) {   // SVG優先。無ければ旧webp、それも無ければ絵文字のまま
      const ic = b.querySelector(".ic");
      const im = new Image();
      im.onload = () => { if (ic) { ic.textContent = ""; im.className = "tik-ic-img"; im.alt = ""; ic.appendChild(im); b.classList.add("has-img"); } };
      im.onerror = () => {
        im.onerror = null;
        im.src = `images/nav/${opts.img}.webp?v=${NAV_ICON_V}`;
      };
      im.src = `images/nav/${opts.img}.svg?v=${NAV_ICON_V}`;
    }
    b.onclick = opts.locked ? go : () => _tikGo(go);   // 遷移はフェード（配信のみ）・ロックのポップは即時
    return b;
  };
  // ★フッター＝“行き先”タブだけ（レースは上のゴールドCTA「レースへ進む」が唯一の導線）。
  // ★2026-07-30 IA全面再編（ユーザー決裁・案A・正本=docs/KIKO_READER_IA_REDESIGN.md §4）：
  //   島／竜／暮らし／紀行／メディア の5タブ・両モード共通＝配信化でも枠が変わらない。
  //   ・🍽ごはんタブは廃止 → ヘッダーの🍖おなかピル1タップ＋島ハブ内（高頻度ループは維持）
  //   ・物語は🌳暮らしから📱メディアへ（書く=紀行／撮られる=物語／流れる=SNSの三面）
  // 🏝おでかけ（初勝利で解放・中に観光/歩く/モール/村/屋台）
  // ★タブ名を「島」→「おでかけ」へ（ユーザー決裁・2026-07-31）。他4タブ（竜/暮らし/紀行/メディア）は
  //   対象名だが、このタブの実体は観光・散歩・モール・屋台・村＝**出かける行為**。しかも「島」は
  //   紀行の #島さんぽ・暮らしの🏦島の経済・島づくり と語がぶつかっていた。「おでかけ」なら重複しない。
  // ★R2（2026-08-01）：レースだけ繰り返す層に「島に何かある」と気づかせる。
  //   実測＝25レース時点で行ける島スポット30/62がすべて未訪問・食べ歩き0/44。
  //   ★ここでタブに未読ドットを点けるのは**誤り**（ユーザー指摘・実装して取り下げた）。
  //     バッジは「未処理が30件ある」という宣告で、任意のはずの島めぐりを
  //     消化タスクに変えてしまう（消さないと気持ち悪い＝強制）。探索には最も向かない。
  //   ★誘導の原則：**数を見せない／消させない／ひとつだけ魅力で誘う**。
  //     採用したのは (1) 視聴者コメントで匂わせる（_ctxCm・招待であって指示ではない）
  //     (2) 既存の🎯目標チップ（常に1件だけ・言葉で誘う）。
  //     actionBacklog() は「まだ余地があるか」の判定だけに使い、件数はUIに出さない。
  // ★解放したばかりの場所の点（progression.js unlockTabNew）。上の「件数の宣告」とは別物：
  //   新しく開いた場所が1つある、を帯が消えたあとも伝えるだけ。数は出さず、そのタブを開けば消える。
  const _tabNew = k => (typeof unlockTabNew === "function") && unlockTabNew(k);
  const _tabSeen = k => { try { if (typeof unlockTabSeen === "function") unlockTabSeen(k); } catch (e) {} };
  if (typeof konronMapUnlocked === "function" && konronMapUnlocked()) {
    bar.appendChild(tikTab(gi("compass"), "おでかけ", () => { _tabSeen("island"); renderKonronMap(); }, { img: "island", dot: _tabNew("island") }));
  } else {
    bar.appendChild(tikTab(gi("compass"), "おでかけ", () => window.JourneyLinks ? JourneyLinks.open("island") : showInfoPopup(gi("compass") + " おでかけ",
      `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>まだ開いていません</b><small>${konronWaitText()}</small></div></div>`), { locked: true, img: "island" }));
  }
  // 🐲竜＝龍舎（スカウト/図鑑/ポロ/グルメ）。龍舎が開く前(ポロ発見前)は図鑑単体、その前は🔒。
  if (typeof poroStableUnlocked === "function" && poroStableUnlocked()) {
    bar.appendChild(tikTab(gi("dragon"), "竜", () => { _tabSeen("dragon"); renderStable(); }, { img: "stable", dot: _tabNew("dragon") }));
  } else if (typeof dexUnlocked === "function" && dexUnlocked()) {
    bar.appendChild(tikTab(gi("dragon"), "竜", () => { _tabSeen("dragon"); renderCollection(); }, { img: "dex", dot: _tabNew("dragon") }));
  } else {
    bar.appendChild(tikTab(gi("dragon"), "竜", () => window.JourneyLinks ? JourneyLinks.open("dragons") : showInfoPopup(gi("dragon") + " 竜",
      `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>まだ開いていません</b><small>レースで<u>はじめて当てる</u>と、賭けた竜たちの記録が見られるようになります（のちに「龍舎」に集約）。</small></div></div>`), { locked: true, img: "dex" }));
  }
  // 🌳暮らし＝「する」専用（ツリー/習い事/経済/島づくり/相談）。
  bar.appendChild(tikTab(gi("trees"), "暮らし", () => { _tabSeen("kurashi"); renderAssets(); }, { img: "kurashi", dot: _tabNew("kurashi") }));
  // 📖紀行＝ミミのブログ（全記録のハブ）。売上が受け取れる日はドット。
  const _kikoDue = (() => {
    try { if (typeof kikoHasUnread === "function" && kikoHasUnread()) return true; } catch (e) {}   // 未読の新記事
    try { return !!kikoPayday(); } catch (e) { return false; }
  })();
  if ((p.completedRaces || 0) >= 1 && !kikoBegun(p)) {
    // まだ書き始めていない＝名前も売上も出さない。押すと、サケに勧められる場面から始まる。
    bar.appendChild(tikTab(gi("notebook"), "？？？", () => renderKiko(), { dot: true, img: "kiko" }));
  } else if ((p.completedRaces || 0) >= 1) {
    const diary=tikTab(gi("notebook"), "紀行", () => renderKiko(), { dot: _kikoDue && !due, img: "kiko" });
    if (due) {
      diary.setAttribute("aria-label","紀行　売上 "+fmtCoins(due.bonus)+"コインを確認");
      diary.appendChild(el("span","kk-paid-mark","売上"));
    }
    bar.appendChild(diary);
  } else {
    bar.appendChild(tikTab(gi("notebook"), "？？？", () => showInfoPopup(gi("notebook") + " ？？？",
      `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>まだ始まっていません</b><small>まずは1戦、走ってみよう。島の姉御が、なにか勧めてくるらしい。</small></div></div>`), { locked: true, img: "kiko" }));
  }
  // 📱メディア＝物語（ドキュメンタリー）＋SNS＋手紙。未読はドット。
  const _storyNew = (typeof storyHasUnread === "function") && storyHasUnread();
  const _unreadL = (broadcast && typeof snsUnreadLetters === "function") ? snsUnreadLetters() : 0;
  // ★表示名を「メディア」→「物語・配信」へ（2026-11-14・Codex 4回め §4-2・§6-2）。「メディア」から本編（サケとの出会い）が
  //   ここにあるとは想像しにくかった。中身＝本編の物語（密着ドキュメンタリー）と、スマホを買ってからの配信・SNS。ラベルだけ。
  bar.appendChild(tikTab(gi(broadcast ? "phone" : "film"), mediaHubName(), () => renderMediaHub(), { dot: _storyNew || _unreadL > 0, img: broadcast ? "sns" : "film" }));
  dock.appendChild(bar);
  wrap.appendChild(dock);

  app.appendChild(wrap);
  if (typeof restoreSakeGiftOffer === "function") restoreSakeGiftOffer();
  if (window.Dialogue?.refreshRaceTalk) Dialogue.refreshRaceTalk();

  // 🧭 ホームの順番の列（上の homeQueueArrive）：ミミの一言 → くらしの授与 → 解放の帯・新しい話（progression.js・
  //   ホーム到着1回につき帯1件・toast 1件まで。初出走前は出さない＝FTUE保護）→ 紀行の導入と売上 → 説明、を1つずつ。
  //   最後の知らせが閉じたら、主役のボタンを一度だけ光らせる（_hqCue）。
  // 初回だけは島への入口を指す。通知は次回へ。いつものレースと島めぐりはそのまま。
  if (arrival?.fromCredits) {
    speech.classList.add("hl-counter-guide");
    mimiSay("ただいまですっ！　みんなのところにも、紀行、届きましたか？", 7200);
  } else if (arrival?.fromFifth) {
    speech.classList.add("hl-counter-guide");
    mimiSay(stage.querySelector(".hl-fifth-first")
      ? p.flags?.makuraLastFilmed==="poro" && !p.flags?.poroFound && !p.flags?.poroMet
        ? "あの八着の子、どこでしょう？　島の地図で竜舎を探しますっ！"
        : "あの坂をもう一度、満員にしたいです。島の地図、開きましょうっ！"
      : "まずは村のみんなに相談しましょう。", 6400);
  } else if (!arrival?.finaleResume) homeQueueArrive({ greet: _doGreet, visit: _visit });
}

