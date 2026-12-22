// =============================================================================
// mimi_caster.js — ミミの実況の育ち方（2026-12-22・表示のみ）
// =============================================================================
// ミミは島に流れ着いたばかりで、竜のレースを見たこともない。最初から実況口調では喋らない。
//   段階０（１〜３戦目）　　観客席。驚きと応援だけ。順位は言わない（解説の人が言う）。
//   段階１（４〜１０戦目）　見たままを自分の言葉で言う。名前が言えるようになる。
//   段階２（１１〜２５戦目）実況見習い。それらしく言おうとして、ときどき素に戻る。
//   段階３（２６戦目〜）　　これまでの実況（data_broadcast_lines.js）。
//
// ・ここが扱うのは左の席（ミミ）だけ。解説の人の台詞には触らない。
// ・誰に賭けたかは読まない。応援は「みんな」へ向ける。
// ・順位を言う行は、その瞬間の並びが変わったら引っ込める（bcRaceDesk と同じ考え）。
// 台詞を足す：下の MIMI_CASTER の配列に１行足すだけ。{n}{n1}{n2}{m} が使える。
// =============================================================================
const MIMI_CASTER_STEPS = [3, 10, 25];   // 走り終えたレース数がこの数になると次の段階へ
const MIMI_CASTER_ROLE = ["観客席", "観客席", "実況見習い", "実況"];

function mimiCasterStage(){
  let done = 0;
  try { done = Number(state.player.completedRaces) || 0; } catch (e) {}
  let stage = 0;
  while (stage < MIMI_CASTER_STEPS.length && done >= MIMI_CASTER_STEPS[stage]) stage++;
  return stage;
}

const MIMI_CASTER = [
  { // ── 段階０：わー！ すごい！ がんばれー！ ──
    entry: ["わあ……！ 竜が、こんなに近くに……！", "お、大きいです……！ みんな、あんなに大きいんですね！",
            "あっ、いま目が合いました！ ……合いましたよね？", "すごい歓声です……！ 胸が、どきどきします！",
            "ぴかぴかの鱗です……！ きれい……。", "どの子も強そうです……！ みんな、勝ちそうに見えます！"],
    countdown: ["は、始まります……！", "わ、静かになりました……。", "どきどきします……！"],
    start: ["わーっ！ 出ました！ はやいーっ！", "わ、わ、わっ！ 走りました！ はやいっ！", "きゃーっ！ すごい音です！ はやーい！"],
    early: ["わー！ はやい！ はやいです！", "すごい！ 地面が、どどどって鳴ってます！", "みんな、がんばれー！",
            "え、もうあんなところに！？", "は、はやくて、目が追いつきません……！", "すごい、すごい！ 風がここまで来ました！"],
    mid: ["がんばれー！ がんばれーっ！", "あんなに大きいのに、軽々です……！", "息するの、忘れてました……！",
          "どの子ですか！？ どの子が勝つんですか！？", "あんなにはやいのに、ぶつからないんですね！？",
          "すごいです……！ こんなの、初めて見ました！", "うしろの子も、がんばれー！", "目が離せませんっ！"],
    tight: ["わっ、くっついてます！ ぶつかりそうです！", "ほとんど一緒です！ どっち、どっちですか！？"],
    away: ["前の子、ひとりでどんどん行っちゃいます！", "わー！ あんなに離れちゃいました！"],
    last: ["もうすぐですよね！？ がんばれーーっ！", "行けーっ！ 行け行けーっ！", "わー！ わー！ すごい、すごい！", "あとちょっと！ あとちょっとです！"],
    lead: ["わっ！ {n}が、いちばん前に出ました！", "えっ、{n}！？ いつのまに前に！？", "すごい！ {n}が抜きました！"],
    pass: ["おおーっ！ {n}が抜きました！", "いま、{n}が抜きましたよね！？", "わっ、{n}、はやい！"],
    kick: ["わっ！ {n}が急にはやくなりました！", "え、{n}、まだはやくなるんですか！？"],
    photo: ["えっ！？ どっちですか！？ いま、どっちが先でした！？"],
    goal: ["わーーっ！ {n}！ {n}がいちばんです！", "ゴールしました！ {n}！ {n}ですっ！"],
    goalTight: ["きゃーっ！ いま、ほとんど一緒でした！ {n}……ですか！？"],
    after: ["{n}、すごかったです……！ まだ、どきどきしてます……！", "{n}、かっこよかったです……！ 声、かれちゃいました……。"]
  },
  { // ── 段階１：見たままを、自分の言葉で ──
    entry: ["この前よりは、ちゃんと見られそうです……！", "みんなの名前、覚えてきました！", "前より、落ち着いて見られます。……たぶん！",
            "今日はどの子も元気そうです！", "歓声、すごいです！ 今日も満員ですね！", "この、始まる前の時間、好きです……！"],
    countdown: ["始まりますよ……！", "もうすぐです……！ しーっ、ですね。", "来ます、来ますよ……！"],
    start: ["出ました！ みんな一斉に走ってます！", "始まりましたっ！ はやーい！", "わーっ！ 出ました！ がんばれー！"],
    early: ["前にいるのは、{n1}です！", "{n1}が、いちばん前です！ つぎが{n2}！", "はやい！ でも今日は、目で追えてます！", "まだ始まったばかりです！ がんばれー！"],
    mid: ["{n1}、まだ前です！ すごい！", "いま、{n1}が一番で、{n2}が二番です！", "うしろの子たちも、あきらめてません！",
          "{n2}、{n1}を追いかけてます！", "みんな、すごくがんばってます！", "ここからですよね！？ まだ分かりませんよね！？"],
    tight: ["{n1}と{n2}、くっついてます！ どっちもがんばれー！", "{n1}に、{n2}がぴったりです！ わー！"],
    away: ["{n1}、ひとりだけ前です！ はやい！", "{n1}がどんどん離します！ すごい！"],
    last: ["もうすぐゴールです！ がんばれーっ！", "あと少し！ 前は{n1}です！", "{n1}、逃げてー！ {n2}、追いかけてー！", "がんばれ、がんばれーっ！"],
    lead: ["抜きました！ いま、{n}がいちばん前です！", "わっ、変わりました！ 前は{n}です！", "{n}、前に出ましたっ！"],
    pass: ["{n}が、{r}を抜きました！", "{n}、ひとつ前に行きました！", "おおっ、{n}が来てます！"],
    kick: ["{n}、急にはやくなりました！", "あっ、{n}が本気を出しました！"],
    photo: ["えっ、どっちですか！？ 同時に見えました！"],
    goal: ["ゴールです！ いちばんは、{n}！", "{n}！ {n}がいちばんでゴールです！"],
    goalTight: ["わーっ、ぎりぎりです！ {n}が先でした！"],
    after: ["{n}、おめでとうございます！ すごかったです！", "いいレースでした……！ {n}、かっこよかったです！"]
  },
  { // ── 段階２：実況見習い。それらしく言おうとする ──
    entry: ["えー、本日も、竜たちが出てまいりました！ ……こう、ですよね？", "マイク、入ってますか？ 入ってますね！ 見習いのミミです！",
            "手もとの出走表、ちゃんと持ちました！", "竜たちが並んでいきます。みんな、いい顔です！", "落ち着いて、落ち着いて……。はい、大丈夫です！",
            "今日は噛まずに言うのが目標です！"],
    countdown: ["まもなく、スタートですっ！", "さあ、ゲートに……そろいました！", "いよいよです。……深呼吸っ。"],
    start: ["スタートしました！ 各竜、きれいに飛び出し……わー、はやい！", "始まりました！ いま、いっせいにスタートです！", "スタートっ！ さあ、だれが前に出るでしょうか！"],
    early: ["先頭は{n1}！ つづいて、えっと、{n2}です！", "まずは{n1}が前に出ました！", "{n1}、いいスタートです！ 二番手は{n2}！"],
    mid: ["先頭は{n1}、二番手に{n2}です！", "{n1}が引っぱっています！ ……いまの、実況っぽかったです！", "残り{m}メートル！ 前は{n1}です！",
          "{n2}、前を見ています！ ねらってますよ！", "うしろの竜たちも、まだまだ離されていません！", "{n1}、いい走りです！ わたしも負けてられません！"],
    tight: ["{n1}と{n2}、ならんで……ますよね！？ 接戦です！", "先頭{n1}、すぐうしろに{n2}！ 目が離せません！"],
    away: ["{n1}、ひとり旅です！ ……合ってますよね、この言い方！", "{n1}が大きくリード！ 強いです！"],
    last: ["残り{m}メートル！ 先頭は{n1}！", "{n1}、がんばって！ ……じゃなくて、{n1}、先頭です！", "ゴールが見えてきました！ 追うのは{n2}！", "さあ、どうなる！ {n1}か、{n2}か！"],
    lead: ["先頭が替わりました！ {n}です！", "{n}、先頭に立ちました！ すごい！", "ここで{n}！ {r}をとらえました！"],
    pass: ["{n}、{r}をかわしました！", "{n}が上がってきました！", "あっ、{n}！ {n}が一つ前へ！"],
    kick: ["{n}、しかけました！", "ここで{n}が伸びてきます！ わ、はやい！"],
    photo: ["ほとんど同時です！ しゃ、写真判定です！"],
    goal: ["{n}、いま一着でゴールです！", "ゴールイン！ 勝ったのは{n}！"],
    goalTight: ["{n}、わずかに先でした！ すごい勝負です！"],
    after: ["一着は{n}でした！ ……はあ、息つぎ、忘れてました。", "勝ったのは{n}！ 以上、見習いのミミでした！"]
  }
];
// 段階が上がった最初の一戦だけ、自分で言う。
const MIMI_CASTER_STEP_UP = [null,
  "三回見たら、少しだけ分かってきました！ 今日は名前で応援します！",
  "きょ、今日から実況見習いですっ！ マイク、持たせてもらえました！",
  "今日から、見習いの札が取れました！ 実況は、わたしミミがお送りします！"];

function _mimiPick(pool, seed, used){
  if (!pool || !pool.length) return "";
  for (let i = 0; i < pool.length; i++) {
    const s = pool[(seed + i) % pool.length];
    if (!used.has(s)) { used.add(s); return s; }
  }
  return pool[seed % pool.length];
}

// 台本の実況行（入場・発走前・発走）を、いまの段階の言葉に差し替える。解説の行はそのまま。
function mimiCasterScript(script, stage, seed){
  const words = MIMI_CASTER[stage];
  const fresh = (() => { try { return state.player.completedRaces === MIMI_CASTER_STEPS[stage - 1]; } catch (e) { return false; } })();
  const hello = fresh ? MIMI_CASTER_STEP_UP[stage] : null;
  let first = true;
  const used = new Set(), n = seed | 0;
  return script.map(row => {
    if (row.side !== "call") return row;
    let line = null;
    if (row.tag === "entry" && first) { first = false; line = hello; }
    if (!line && words && /^(entry|countdown|start)$/.test(row.tag)) line = _mimiPick(words[row.tag], n, used);
    return line ? { ...row, line, template: line, vars: {}, lead: null, sec: null } : row;
  });
}

// 走っているあいだの、ミミの一言。t（時刻）だけで決まるので、巻き戻しても同じ言葉になる。
function mimiCasterDesk(timeline, script, nameOf, stage, seed){
  const words = MIMI_CASTER[stage];
  const seconds = timeline.durationSecHint, wire = timeline.crossings[0].tau, n = seed | 0;
  const metres = (a, b, t) => (timeline.progressAt(a, t) - timeline.progressAt(b, t)) * timeline.distanceMeters;
  const fill = (tpl, v) => tpl.replace(/\{(\w+)\}/g, (_, k) => v[k]);
  const used = new Set();
  // ① 地の声：四秒ごとに一言。その時の様子（詰まっている・離れている・もうすぐ）で引き出しを替える。
  const beat = 4 / seconds, ambient = [];
  const plain = words.mid.concat(words.early, words.last).filter(s => !/\{/.test(s));   // 並びが変わって言えなくなった時の代わり
  const opening = script.find(r => r.side === "call" && r.tag === "start");
  for (let i = 0; i * beat < wire; i++) {
    const t = i * beat, order = timeline.standingsAt(t), gap = order[1] ? metres(order[0], order[1], t) : 99;
    const done = timeline.leaderProgressAt(t);
    let pool = done > .8 ? words.last : done < .3 ? words.early : words.mid;
    if (done > .12 && done <= .8 && i % 3 === 1) { if (gap < 1.2) pool = words.tight; else if (gap > 9) pool = words.away; }
    const tpl = i === 0 && opening ? opening.line : _mimiPick(pool, n + i, used);
    const v = { n1: nameOf(order[0]), n2: order[1] ? nameOf(order[1]) : "", m: timeline.distanceRemainingAt(t) };
    ambient.push({ line: fill(tpl, v), plain: plain[(n + i) % plain.length], a: order[0], b: order[1],
      first: /\{n1\}/.test(tpl) ? order[0] : null, second: /\{n2\}/.test(tpl) ? order[1] : null });
  }
  // ② 起きたこと：先頭が替わった・抜いた・急に速くなった
  const count = { lead: 0, pass: 0, kick: 0 };
  const say = (kind, id, rival) => fill(words[kind][(n + count[kind]++) % words[kind].length], { n: nameOf(id), r: rival ? nameOf(rival) : "" });
  const spoken = new Map();
  // ③ ゴール
  const [w1, w2] = timeline.crossings, close = w2 && (w2.tau - wire) * seconds < .12;
  const goalPool = close ? words.goalTight : words.goal;
  const goal = fill(goalPool[n % goalPool.length], { n: nameOf(w1.id) }), after = fill(words.after[n % words.after.length], { n: nameOf(w1.id) });
  return {
    prepare(events){ events.forEach(e => spoken.set(e, say(e.analysis ? "kick" : e.priority === 3 ? "lead" : "pass", e.id, e.rival))); },
    event(e){ return spoken.get(e); },
    ambient(t, order){
      const a = ambient[Math.min(ambient.length - 1, Math.max(0, Math.floor(t / beat)))];
      return (a.first && a.first !== order[0]) || (a.second && a.second !== order[1]) ? a.plain : a.line;
    },
    // 段階０・１は、順位を解説の席が短く言う。
    standing(t, order){
      if (stage > 1) return "";
      const a = ambient[Math.min(ambient.length - 1, Math.max(0, Math.floor(t / beat)))];
      return t * seconds > 4 && a.a === order[0] && a.b === order[1] && a.b ? "先頭は" + nameOf(a.a) + "。続いて" + nameOf(a.b) + "。" : "";
    },
    // 抜いた・抜かれたが続くと、一言が一瞬で消えて読めない。出した言葉は必ず HOLD 秒は残す。
    // 早送りや巻き戻しでも同じ時刻は同じ言葉になるよう、始まる前に全部の並びを決めておく。
    settle(raw){
      const HOLD = 1.5, tick = .05 / seconds, rows = [];
      for (let t = 0; t < wire; t += tick) {
        const line = raw(t), now = rows[rows.length - 1];
        if (!now) rows.push({ t, line });
        else if (line !== now.line && (t - now.t) * seconds >= HOLD && (wire - t) * seconds >= HOLD) rows.push({ t, line });
      }
      return t => { let i = rows.length - 1; while (i > 0 && rows[i].t > t) i--; return rows[i].line; };
    },
    goal(t){ return (t - wire) * seconds < 2.6 && t < 1 ? goal : after; },
    photo: words.photo[0]
  };
}
