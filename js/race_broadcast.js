// =============================================================================
// race_broadcast.js — 実況エンジン（レース1本ぶんの放送台本を先に書く）
// =============================================================================
// ★なぜ作り直したか
//   従来（race_beats.js）は「起きた出来事に反応して喋る」だけだった。その結果：
//     ・序盤に「並んでる」を連呼する（序盤に並んでいるのは当たり前で、報せる価値がない）
//     ・中盤に「いま誰が上位か」という展開の説明が一度も無い（いちばん要る情報）
//     ・4番手⇔5番手のような、勝敗に関係ない入れ替わりを延々と読み上げる
//     ・ゴールが「ゴールイン！」だけで、どう決まったのかが分からない
//   実際の中継は、出来事の羅列ではなく「展開を語り、節目で盛り上げる」もの。
//   そこで、レースを最初に全部読み切って（解析）、局面ごとに何を語るべきかを
//   決めてから（構成）、台詞を割り当てる（執筆）という順に作り替えた。
//
// ★絶対規律
//   ここは表示層。着順・オッズ・配当・FinalPower には一切触れない。
//   タイムラインを読むだけで、新しい判定は作らない（[[race-math-immutable]]）。
//
// ★出力
//   { script: [{ tau, side:"call"|"color", line, tag }], analysis: {...} }
//   side  call=実況（ミミ・左） / color=解説（右）
//   tag   何のための一行か（デバッグと検証用）
//
// EXTENSION POINT: 語りたい局面を足すときは analyze() に観測を1つ、
//   compose() に「その局面で何を語るか」を1ブロック足す。文言は
//   data_race_lines.js 側に置く（ここに文章を書かない）。
// =============================================================================

// 局面の区切り（τ）。入場は τ<0 の扱いで別枠。
const BC_EARLY_END = 0.30;   // 序盤＝隊列が決まるまで
const BC_MID_END   = 0.62;   // 中盤＝展開を語る時間
// 終盤は BC_MID_END 〜 最終直線、そこからゴールまでが決着。

// ── 読める速さ（P1の核心）────────────────────────────────────────
// ★従来は「1行30字を1.0秒」で出していた。これは映像字幕の実務基準(約4字/秒)の
//   7.5倍、黙読の上限(約10字/秒)の3倍で、物理的に読めていない。
//   行数を増減するのではなく、1行を短くして表示時間を字数に比例させる。
const BC_READ_CPS   = 14;     // 読める速さ（字/秒）。字幕基準より速いが、短文＋既知語彙なので成立する
const BC_HOLD_MIN   = 0.60;  // 最短表示秒。これを割ると何字であっても読めない
const BC_BEAT       = { calm: 0.5, normal: 0.3, rush: 0.15 };   // ★無言を作らないため詰めた  // 行間の“間”。局面で使い分ける
const BC_LEN_TARGET = { entry: 16, course: 14, shape: 16, gap: 14, lead: 13, final: 9, goal: 20 };

// 表示に要る秒数 → τ。読める時間を必ず確保するための換算。
function bcHoldTau(text, beat, raceSec) {
  const chars = String(text || "").length;
  const sec = Math.max(BC_HOLD_MIN, chars / BC_READ_CPS) + (beat || BC_BEAT.normal);
  return sec / Math.max(1, raceSec || 46);
}

// 入場（パレード）中の行を、いつ送り出すかを決める。
// ★純関数にしてある理由：レース画面と監査の両方がこの1本を使うため。
//   ここが画面側にベタ書きだった間は、間合いを確かめるのに毎回実機を回す
//   必要があり、しかも実機は1回1分かかるので直しが遅かった。
//   返り値は「パレード開始からの秒数」の配列（行と同じ並び）。
// 決め方：読み上げに要る時間ぶんずつ間を取り、最後の1本がゲート開放の
//   0.4秒前までに出るように後ろへ揃える。入り切らないときは詰める
//   （はみ出させると入場の行が発走後に遅れて出てしまう）。
function bcEntrySchedule(lines, entryDur) {
  const arr = lines || [];
  if (!arr.length) return [];
  const holds = arr.map(t => Math.max(1.5, String((t && t.line) || t || "").length / 13 + 0.5));
  const need  = holds.reduce((a, b) => a + b, 0) - holds[holds.length - 1];
  const room  = Math.max(0.6, (entryDur || 0) - 0.4);
  const k     = (need > room - 0.6) ? (room - 0.6) / Math.max(0.001, need) : 1;
  let acc     = (k < 1) ? 0.6 : Math.max(0.6, room - need);
  return holds.map(h => { const a = acc; acc += h * k; return a; });
}

// 着差の5段階目盛り。★実況・着順ボードで同じ語を使うために一元化する。
// 「接戦」「混戦」は情報量ゼロなので語彙から外した。
const BC_MARGIN_TIER = [
  { max: 0.004, key: "nose",   label: "鼻先" },
  { max: 0.010, key: "neck",   label: "首差" },
  { max: 0.022, key: "half",   label: "半身" },
  { max: 0.055, key: "body",   label: "一体" },
  { max: 99,    key: "big",    label: "大差" }
];
function marginTier(dTau) {
  const d = Math.abs(+dTau || 0);
  for (const t of BC_MARGIN_TIER) if (d <= t.max) return t;
  return BC_MARGIN_TIER[BC_MARGIN_TIER.length - 1];
}

const BC_GAP_CALL  = 0.040;  // 実況の最短間隔（下限。実際は字数から算出した値が優先される）
const BC_GAP_COLOR = 0.050;  // 解説は一拍置く

// 区間キー → 「そこで効く能力」。data_courses の weights から機械的に出す。
// ★旧 race_beats.js から移設。あちらの buildRaceBeats は「自分の賭けが的中圏内へ
//   入った/外れた」を最優先級のビートとして持っており、レース中に賭け竜へ言及しない
//   という方針に構造的に反していた。生きていたのはこの1関数だけなので引き取り、
//   旧ファイルごと読み込みから外す（禁句チェックでは拾えない“構造の違反”を根から断つ）。
function beatSectionStats(race, phaseKey) {
  try {
    const sec = getSection(phaseKey, race[phaseKey]);
    if (!sec || !sec.weights) return { label: "", stats: [], terrain: null };
    const JP = { speed: "速さ", stamina: "底力", fire: "闘志", wing: "翼", turn: "旋回", nerve: "気性" };
    const stats = Object.keys(sec.weights)
      .filter(k => sec.weights[k] > 0)
      .sort((a, b) => sec.weights[b] - sec.weights[a])
      .slice(0, 2).map(k => JP[k] || k);
    return { label: sec.label || "", stats, terrain: sec.terrain || null };
  } catch (e) { return { label: "", stats: [], terrain: null }; }
}

// -----------------------------------------------------------------------------
// 1) 解析 — レースを最初に全部読む
// -----------------------------------------------------------------------------
function bcAnalyze(timeline, ctx) {
  const A = { samples: [], leadChanges: [], signatures: [], shape: [] };
  const STEP = 0.02;
  let prevTop = null;

  for (let tau = 0; tau <= 1.0001; tau += STEP) {
    const t = Math.min(1, +tau.toFixed(4));
    const st = timeline.standingsAt(t);
    A.samples.push({ tau: t, order: st });
    if (prevTop && st[0] !== prevTop) {
      A.leadChanges.push({ tau: t, from: prevTop, to: st[0] });
    }
    prevTop = st[0];
  }

  const last = A.samples[A.samples.length - 1].order;
  A.winner = last[0]; A.second = last[1]; A.third = last[2];

  // 先頭に立っていた時間の長さ（＝逃げていた竜を見つける）
  const ledCount = {};
  A.samples.forEach(s => { ledCount[s.order[0]] = (ledCount[s.order[0]] || 0) + 1; });
  A.frontRunner = Object.keys(ledCount).sort((a, b) => ledCount[b] - ledCount[a])[0];
  A.frontRunnerShare = (ledCount[A.frontRunner] || 0) / A.samples.length;

  // 後半にいちばん順位を上げた竜（＝差してきた竜）。上位に来た竜だけを見る。
  const rankAt = (t, id) => {
    const s = A.samples.reduce((best, x) => Math.abs(x.tau - t) < Math.abs(best.tau - t) ? x : best, A.samples[0]);
    return s.order.indexOf(id) + 1;
  };
  let bestGain = 0; A.closer = null;
  [A.winner, A.second, A.third].forEach(id => {
    if (!id) return;
    const gain = rankAt(0.55, id) - rankAt(0.98, id);
    if (gain > bestGain) { bestGain = gain; A.closer = id; }
  });
  A.closerGain = bestGain;

  // 展開スナップショット＝「いま上位が誰か」。中盤で必ず語るための素材。
  [0.34, 0.42, 0.50, 0.58].forEach(t => {
    const s = A.samples.reduce((best, x) => Math.abs(x.tau - t) < Math.abs(best.tau - t) ? x : best, A.samples[0]);
    A.shape.push({ tau: t, first: s.order[0], second: s.order[1], third: s.order[2] });
  });

  // ★終盤の「実況の連続記録」。
  //   畳みかけるとは文字を減らすことではなく、中身のある情報を速く続けて出すこと。
  //   誰が前で、誰が来ていて、差がどれだけか——を一定間隔で読み上げられるよう、
  //   決着までの区間を細かく刻んで素材にする（無言の時間を作らないため）。
  A.drive = [];
  for (let i = 0; i < A.samples.length; i++) {
    const s = A.samples[i];
    if (s.tau < 0.60) continue;
    const p1 = timeline.progressAt(s.order[0], s.tau);
    const p2 = timeline.progressAt(s.order[1], s.tau);
    A.drive.push({
      tau: s.tau, first: s.order[0], second: s.order[1], third: s.order[2],
      gap: Math.max(0, p1 - p2)
    });
  }

  // 本領発揮＝「その竜の脚質が、いちばん活きる場面で活きた」瞬間。
  //   逃げ/先行 … 序盤で先頭に立っている
  //   差し/追込 … 後半で順位を上げている
  // ★新しい判定ではなく、確定済みの順位推移と既存の脚質を読むだけ。
  for (const dr of (timeline.dragons || [])) {
    const style = dr.style;
    if (style === "escape" || style === "front") {
      const early = A.samples.find(s => s.tau >= 0.18);
      if (early && early.order.indexOf(dr.id) <= 1) {
        A.signatures.push({ tau: 0.20, id: dr.id, style, kind: "front" });
      }
    } else if (style === "late" || style === "chase") {
      const g = rankAt(0.50, dr.id) - rankAt(0.90, dr.id);
      if (g >= 2) A.signatures.push({ tau: 0.72, id: dr.id, style, kind: "closing", gain: g });
    }
  }

  // ★自分の賭け竜への言及は、レース中はしない（ユーザー指定）。
  //   限られた行数を賭け竜に使うと、そのぶん隊列や競り合いの話が消え、
  //   レース展開が見えなくなる。実況が伝えるべきは着順の行方であって、
  //   誰に賭けたかではない。（入場での紹介だけは、走る前なので別枠で残す）

  // 先頭と2番手の差の推移＝レース展開そのもの。
  // ★「誰が前か」だけでは平坦なので、その差が開いているのか詰まっているのかを
  //   語れるようにする。これが分かると、逃げ切りそうなのか捕まりそうなのかが伝わる。
  A.gaps = [];
  A.samples.forEach(s => {
    const p1 = timeline.progressAt(s.order[0], s.tau);
    const p2 = timeline.progressAt(s.order[1], s.tau);
    A.gaps.push({ tau: s.tau, gap: Math.max(0, p1 - p2), first: s.order[0], second: s.order[1] });
  });
  // 中盤〜終盤で、差がはっきり動いた瞬間を1つだけ拾う（多用すると数字の実況になる）
  A.gapMove = null;
  for (let i = 0; i < A.gaps.length; i++) {
    const g = A.gaps[i];
    if (g.tau < 0.36 || g.tau > 0.80) continue;
    const prev = A.gaps[Math.max(0, i - 6)];
    if (!prev || prev.first !== g.first) continue;
    const d = g.gap - prev.gap;
    if (Math.abs(d) < 0.010) continue;
    if (!A.gapMove || Math.abs(d) > Math.abs(A.gapMove.d)) {
      A.gapMove = { tau: g.tau, d, widening: d > 0, first: g.first, second: g.second };
    }
  }

  // ★決着点＝1着がゴールした瞬間。台本の基準はここ。
  //   τ=1.0 は「最下位が着くまで」であって勝負の終わりではない。基準を取り違えると、
  //   決め台詞が決着の8秒後に出る台本になる（実測で発覚：1着37.7秒／τ1.0は46秒）。
  A.decideTau = (() => {
    try {
      const w = (timeline.dragons || []).find(d => d.id === A.winner);
      return (w && w.finishTau) || 0.9;
    } catch (e) { return 0.9; }
  })();
  // 決着直前の「山場」＝ここが最も熱く、いちばん行を厚くすべき区間。
  A.climaxFrom = Math.max(BC_MID_END, A.decideTau - 0.20);

  // 決着の形＝どう決まったか。実況の決め手を選ぶために使う。
  const wd = (timeline.byId && timeline.byId[A.winner]) || {};
  const sd = (timeline.byId && timeline.byId[A.second]) || {};
  const diff = (sd.finishTau != null && wd.finishTau != null) ? (sd.finishTau - wd.finishTau) : 0.02;
  A.margin = diff < 0.006 ? "photo" : diff < 0.020 ? "close" : diff < 0.055 ? "clear" : "rout";
  const finalLeadChange = A.leadChanges.filter(c => c.tau > 0.70).length > 0;
  const wonFromBehind = rankAt(0.55, A.winner) >= 3;
  A.pattern = A.frontRunner === A.winner && A.frontRunnerShare > 0.6 ? "wire"
            : wonFromBehind ? "late"
            : finalLeadChange ? "duel" : "steady";
  A.leadChangeCount = A.leadChanges.length;

  // ═══════════════════════════════════════════════════════════════════
  // 決め手の算出 — 「この勝ち方は何がすごいのか」を数値から決める
  // ═══════════════════════════════════════════════════════════════════
  // ★ゴール後に大写しになるのは1着の竜。だから語るべきは「2着との差」ではなく
  //   「どんな勝ち方だったか」。大穴だったのか、大逆転だったのか、死闘だったのか。
  //   それを毎回その場の勘で選ぶのではなく、観測値から機械的に決める。
  //   （ここまで台詞の選択が場当たりで、同じ言い方が続いていた）
  A.drama = (() => {
    const d = {};
    // ①人気（何番人気が勝ったか）とオッズ＝波乱の度合い
    // 一着の実況が読むのは勝った竜の単勝。賭けた券種や払戻とは別。
    // 記録に人気や倍率がない映像では、数字を必要とする行を選ばない。
    const book=ctx.oddsResult?.oddsData;
    const first=Array.isArray(book)&&book.find(o=>o?.dragonId===A.winner);
    d.popRank=Number.isInteger(first?.popularityRank)&&first.popularityRank>0?first.popularityRank:null;
    d.odds=Number.isFinite(first?.winOdds)&&first.winOdds>0?first.winOdds:null;
    // ②どこまで下がっていたか＝逆転の大きさ
    let worst = 1;
    A.samples.forEach(s => {
      if (s.tau < 0.10 || s.tau > 0.95) return;
      const r = s.order.indexOf(A.winner) + 1;
      if (r > worst) worst = r;
    });
    d.worstRank = worst;
    d.comeback = worst - 1;                    // 何番手から巻き返したか
    // ③先頭が何回替わったか＝レースの荒れ具合
    d.leadChanges = A.leadChanges.length;
    // ④着差
    d.marginKey = marginTier(
      (() => {
        const wd = (timeline.byId || {})[A.winner] || {};
        const sd = (timeline.byId || {})[A.second] || {};
        return (sd.finishTau != null && wd.finishTau != null) ? sd.finishTau - wd.finishTau : 0.02;
      })()
    ).key;
    // ⑤ずっと先頭だったか
    d.wire = (A.frontRunner === A.winner && A.frontRunnerShare > 0.75);

    // ── 盛り上がり度（0-100）。表示はしないが、決め手の選択と語気に使う ──
    d.score = Math.min(100, Math.round(
      ((d.popRank ?? 4) - 1) * 9                                  // 人気薄ほど盛り上がる（最大63）
      + Math.min(3, d.comeback) * 8                        // 巻き返しの大きさ（最大24）
      + Math.min(4, d.leadChanges) * 4                     // 先頭交代の多さ（最大16）
      + (d.marginKey === "nose" ? 18 : d.marginKey === "neck" ? 12 : d.marginKey === "half" ? 6 : 0)
    ));

    // ── 決め手の見出し＝いちばん珍しい事実を1つ選ぶ ──
    //   複数当てはまるときは、珍しい順（＝観客がいちばん驚く順）に優先する。
    d.headline =
        (d.popRank >= 6 || d.odds >= 15)            ? "bigUpset"   // 大穴
      : (d.comeback >= 4)                            ? "comeback"   // 大逆転
      : (d.marginKey === "nose")                     ? "photo"      // 鼻先の死闘
      : (d.leadChanges >= 4)                         ? "warOfAttrition" // 荒れた叩き合い
      : (d.popRank >= 4)                             ? "upset"      // 伏兵
      // ★「大差(big)」で判定してはいけない。着差の目盛りでは big は
      //   finishTau差0.055超だが、レース側がそこまで開くことが実際には無く
      //   （300レース測って0本）、この2つの決め台詞は一度も出ていなかった。
      //   実際に出る中でいちばん開く「一体(body)」を圧勝の線として使う。
      : (d.wire && d.marginKey === "body")           ? "perfect"    // 完全逃走
      : (d.popRank === 1 && d.marginKey === "body")  ? "dominant"   // 王者の圧勝
      : (d.marginKey === "neck" || d.marginKey === "half") ? "hardFought" // 競り勝ち
      : "solid";
    return d;
  })();

  return A;
}

// -----------------------------------------------------------------------------
// 2) 構成＋執筆 — 局面ごとに「何を語るか」を決めて台詞を割り当てる
// -----------------------------------------------------------------------------
// A line with an unbound word cannot go on air: particles such as を would
// otherwise survive on their own in the bubble, voice and commentary log.
function bcFormatLine(template,values){
  let complete=true;
  const text=template.replace(/\{(\w+)\}/g,(_,key)=>{
    const value=values?.[key];
    if(value==null || String(value).trim()===""){complete=false;return "";}
    return String(value);
  });
  return complete ? text : null;
}
// mimi＝ミミがまだ実況に慣れていない間の話し手（js/mimi_caster.js）。渡さなければ今までの実況。
function bcRaceDesk(timeline,script,nameOf,mimi){
  const seconds=timeline.durationSecHint,wire=timeline.crossings[0].tau;
  const tracks={call:[],color:[]},events=[];
  const gap=(a,b,t)=>(timeline.progressAt(a,t)-timeline.progressAt(b,t))*timeline.distanceMeters;
  const trend=(a,b,t)=>gap(a,b,t)-gap(a,b,Math.max(0,t-.8/seconds));
  const positions=(order)=>order[1]?"先頭は"+nameOf(order[0])+"、2番手は"+nameOf(order[1])+"です。":nameOf(order[0])+"が先頭です。";
  for(const row of script){
    const {group,key,tag,tau,side,template,vars}=row;
    if(tag==="entry" || tag==="countdown" || tag==="cutin" || tag==="lead" || group==="final" && key==="leadFlip")continue;
    const cue={...row};
    if(tag==="chat")cue.sec=Math.min(2,Math.floor(timeline.leaderProgressAt(tau)*3));
    if(tag==="goal"){cue.tau=Math.max(wire,tau);tracks[side].push(cue);continue;}
    if(tau>=wire)continue;
    const order=timeline.standingsAt(tau),[first,second,third]=order;
    const measured=group==="gap" || template && /\{n[123]\}|\{st1\}|\{m\}/.test(template);
    if(measured && second){
      const distance=gap(first,second,tau),change=trend(first,second,tau);
      const ids=[first,second,third],values={...vars,n1:nameOf(first),n2:nameOf(second),n3:third?nameOf(third):"",st1:typeof STYLE_LABEL!=="undefined"?STYLE_LABEL[timeline.byId[first].style]:""};
      cue.ranks=ids.map((id,i)=>id && (template.includes("{n"+(i+1)+"}") || i===0 && template.includes("{st1}"))?id:null);
      cue.lead=null;
      if(template.includes("{m}") || group==="gap"){
        cue.ranks=[first,second];
        if(side==="call"){
          const mark=timeline.distanceRemainingAt(tau);
          cue.line="残り"+mark+"m地点、"+nameOf(first)+"と"+nameOf(second)+"の差は"+(distance<1?"1m未満":Math.round(distance)+"m")+"！";
        }else{
          cue.direction=key==="widen"?1:-1;
          if(change*cue.direction<=.5)continue;
          cue.line=bcFormatLine(template,values);
          if(!cue.line)continue;
        }
      }else{
        cue.line=bcFormatLine(template,values);
        if(!cue.line)continue;
        if(side==="call" && distance>6 && /すぐ後ろ|射程|ぴたり|並走/.test(template)){cue.ranks=[first,second];cue.line=positions(order);}
        if(key==="third" && third){cue.ranks[1]=second;cue.ranks[2]=third;cue.line="3番手は"+nameOf(third)+"。前には"+nameOf(second)+"がいます。";}
      }
    }else if(group==="final" && key==="closing"){
      const id=timeline.dragons.find(d=>nameOf(d.id)===vars.n)?.id;
      const rank=order.indexOf(id);
      if(rank<1 || trend(order[rank-1],id,tau)>=-.5)continue;
      cue.chasing=[order[rank-1],id];
    }else if(group==="final" && key==="escape" || group==="signature" && key==="front"){
      if(nameOf(first)!==vars.n)continue;
      cue.lead=first;
    }else if(group==="final" && key==="straight"){
      cue.line="決勝線まで、残り"+timeline.distanceRemainingAt(tau)+"m地点を通過！";
    }
    tracks[side].push(cue);
  }
  // Resolve the actual crossing inside the sampled cell. A challenger
  // has to be physically ahead, even where the board breaks a tie by id.
  const grid=timeline.grid||360;
  let before=timeline.standingsAt(0);
  for(let i=1;i<=Math.ceil(wire*grid);i++){
    const t=Math.min(wire,i/grid),order=timeline.standingsAt(t);
    if(t>1.5/seconds)for(let rank=0;rank<Math.min(3,order.length);rank++){
      const id=order[rank],old=before.indexOf(id),rival=before[rank];
      if(old<=rank || order.indexOf(rival)<=rank || gap(id,rival,t)<=0)continue;
      let lo=(i-1)/grid,hi=t;
      for(let j=0;j<18;j++){const mid=(lo+hi)*.5;if(gap(id,rival,mid)>0)hi=mid;else lo=mid;}
      const ranks=[];ranks[rank]=id;
      events.push({tau:hi,end:hi+2.2/seconds,priority:rank===0?3:1,ranks,id,rival,
        line:nameOf(id)+"が"+nameOf(rival)+"をかわして"+(rank===0?"先頭":(rank+1)+"番手")+"！"});
    }
    before=order;
  }
  for(const d of timeline.dragons)for(const e of d.events){
    if(!e.reserveKick)continue;
    const tau=e.u*d.finishTau,rank=timeline.standingsAt(tau).indexOf(d.id);
    if(rank>2 || tau>=wire)continue;
    events.push({tau,end:tau+1.8/seconds,priority:2,id:d.id,line:nameOf(d.id)+"が仕掛けた！",
      analysis:nameOf(d.id)+"、序盤に温存した脚がここで生きました。"});
  }
  events.sort((a,b)=>a.tau-b.tau);
  if(mimi)mimi.prepare(events);
  function latest(rows,t){
    let lo=0,hi=rows.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(rows[mid].tau<=t)lo=mid+1;else hi=mid;}
    return lo-1;
  }
  function valid(c,t,order){
    if(!c || c.tag==="chat" && timeline.leaderProgressAt(t)>=.60 || c.lead && c.lead!==order[0] || c.ranks?.some((id,i)=>id && id!==order[i]))return false;
    if(c.sec!=null && Math.min(2,Math.floor(timeline.leaderProgressAt(t)*3))!==c.sec)return false;
    if(c.direction && trend(order[0],order[1],t)*c.direction<=.5)return false;
    if(c.chasing){const [a,b]=c.chasing,rank=order.indexOf(b);if(rank<1 || order[rank-1]!==a || trend(a,b,t)>=-.5)return false;}
    return true;
  }
  let settled=null;
  function at(t,order=timeline.standingsAt(t)){
    const call=tracks.call[latest(tracks.call,t)],color=tracks.color[latest(tracks.color,t)];
    if(t>=wire && mimi)return {call:mimi.goal(t),color:color?.tag==="goal"?color.line:""};
    if(t>=wire)return {call:call?.tag==="goal"?call.line:nameOf(timeline.crossings[0].id)+"、ゴール！",color:color?.tag==="goal"?color.line:""};
    let action=null,kick=null;
    for(let i=latest(events,t);i>=0 && (t-events[i].tau)*seconds<=4.5;i--){
      const e=events[i];
      if(!kick && e.analysis && order.indexOf(e.id)<3)kick=e;
      if(t<=e.end && valid(e,t,order) && (!e.rival || gap(e.id,e.rival,t)>0) && (!action || e.priority>action.priority))action=e;
    }
    const lastEvent=events[latest(events,t)];
    const current=valid(call,t,order) && (!lastEvent || call.tau>=lastEvent.tau);
    const colorCurrent=valid(color,t,order) && (!lastEvent || color.tau>=lastEvent.tau || color.tag==="course" || color.tag==="chat");
    if(mimi)return {call:settled?settled(t):action?mimi.event(action):mimi.ambient(t,order),
      color:kick?.analysis || (colorCurrent&&color.line) || mimi.standing(t,order),urgent:!!action};
    return {call:action?.line || (current?call.line:positions(order)),color:kick?.analysis || (colorCurrent?color.line:""),urgent:!!action};
  }
  if(mimi)settled=mimi.settle(t=>at(t).call);
  return at;
}

function buildBroadcast(timeline, ctx, opts) {
  opts = opts || {};
  const nameOf = opts.nameOf || (id => id);
  const cmt = opts.commentator;
  const ckey = cmt && cmt.key;
  const A = bcAnalyze(timeline, ctx);
  const _chatChosen = [];   // 選んだ雑談。実際に画面に出た分だけ後で記録する
  // ★レア台詞の封印は「レース数」で数える。台本を組むこの1点だけで進める。
  if (typeof bcRareTick === "function") bcRareTick();
  const race = ctx.race || {};
  // ★ctx.bet はここで一切読まない。賭け情報を持ち込まなければ、うっかり
  //   賭け竜を主役にする実装ミスが構造上できなくなる。
  const script = [];
  let lastCall = -1, lastColor = -1;
  let lastCallNeed = 0, lastColorNeed = 0;   // 直前の行が読み終わるまでに要る時間（τ）
  const used = { call: [], color: [] };
  // ★引き出しのどこから取るかは、レースごとに変える。
  //   ここが固定値(3)だったため、変化形を何本足しても毎レース同じ位置の
  //   1本しか選ばれず、入場の台詞は600行出て205種のままだった。
  //   台詞を増やしても数字が動かず、原因を探してここに行き着いた。
  //   レースを1本組むたびに1つ進めるので、同じ人・同じ局面でも
  //   次に担当したときは別の行から始まる。
  let seed = (() => {
    try {
      const p = (typeof state !== "undefined" && state && state.player) ? state.player : null;
      if (!p) return 3;
      p.bcSeed = ((p.bcSeed || 0) + 1) % 9973;   // 素数で回して偏りを避ける
      return p.bcSeed;
    } catch (e) { return 3; }
  })();

  const pick = (pool, side) => {
    if (!pool || !pool.length) return null;
    for (let k = 0; k < pool.length; k++) {
      const c = pool[(seed + k) % pool.length];
      if (!used[side].includes(c)) return c;
    }
    // ★引き出しが枯れたら黙る。既出を返すと同じ台詞が二度出る（実測で8件）。
    //   同じことを繰り返すくらいなら、その行は無い方がよい。
    return null;
  };
  // レースの実尺（秒）。表示時間を字数から決めるのに要る。
  const raceSec = (timeline && timeline.durationSecHint) || 46;
  // Use physical distance for live calls. Finish margin tiers use crossing
  // times and are only meaningful once the dragons have reached the line.
  function runningMargin(gap){
    const metres=gap*timeline.distanceMeters;
    if(metres<.35)return "鼻先";
    if(metres<1)return "首差";
    return Math.round(metres)+"メートル";
  }

  // 局面ごとの“間”。終盤は詰めて畳みかけ、入場と余韻はゆったり。
  const beatOf = (tag) =>
    (tag === "final" || tag === "goal") ? BC_BEAT.rush
    : (tag === "entry" || tag === "countdown" || tag === "course") ? BC_BEAT.calm
    : BC_BEAT.normal;

  // ★候補を貯めてから詰める（budgetPack）。
  //   従来は say() が「必ず後ろへずらす・絶対に落とさない」設計だったため、
  //   終盤が混むと押し出しが連鎖し、決着の台詞が決着の6〜8秒後に出ていた（実測）。
  //   正しくは「時間は有限。入らない行は優先度の低いものから捨てる」。
  const cand = [];
  const PRI = {
    goal: 100,     // 決着＝絶対に落とさない／必ず決着点に置く
    cutin: 95,     // ★割り込み＝上位を争う追い抜き。待たせる価値がない
    final: 88,     // 終盤の攻防
    lead: 76,      // 1位交代
    start: 70,     // 発走＋発走直後（getaway）。押し出しで消えると10秒の無言になる
    getaway: 70,   // 同上（tagを分けたくなった時のため）
    entry: 64,     // 入場
    shape: 58,     // 展開（いま上位が誰か）
    chat: 44,      // 雑談・うんちく。情報ではないので、詰まっている時は譲る
    gap: 52,       // 差の開閉
    signature: 46, // 本領発揮
    course: 34     // コース説明＝いちばん先に削ってよい
  };
  const say = (tau, side, tpl, vars, tag, group, key) => {
    if (!tpl) return false;
    const line = bcFormatLine(tpl,vars);
    if(!line)return false;
    // ★「いま先頭は◯◯」と言い切る行には、その竜のidを持たせる（lead・2026-11-12）。画面側が出す直前に「まだ本当か」を確かめ、古くなった行は出さない（Codexの通し試験：順位表はセラム1位なのに実況は「バラン先頭！」）。読むだけ＝着順・オッズ・配当には触れない。
    const lead = (vars && vars._lead != null && (vars._leadSure || /\{n1\}/.test(tpl))) ? vars._lead : null;
    // ★区間を語る行（「◯◯に入った」「◯◯は△△がものを言う」）には、その区間の番号を持たせる（sec・0=序盤/1=中盤/2=終盤・2026-11-13）。
    //   画面の区間表示は先頭がコースの1/3・2/3に達した瞬間に替わる。台本の詰め込みと滞留で後ろへずれると、
    //   表示は「大旋回」なのに解説が「長直線スタート」を語る（Codexの通し試験で観測）。画面側が出す直前に確かめる。
    const sec = (vars && vars._sec != null) ? vars._sec : null;
    cand.push({ tau, side, line, tag, group, key, vars, tpl, gapTemplate:tpl.includes("{m}")?tpl:null, pri: PRI[tag] != null ? PRI[tag] : 50, lead, sec });
    // ★記録するのは「差し込み前の型」。
    //   pick() は型を照合しているのに、ここで差し込み後の文を記録していたため、
    //   {n} を含む行では一度も一致せず、重複防止が効いていなかった（実測で発覚）。
    used[side].push(tpl);
    return true;
  };
  // 旧経路（未使用・参照が残っていた場合の保険）
  const _sayImmediate = (tau, side, tpl, vars, tag) => {
    if (!tpl) return false;
    const line = bcFormatLine(tpl,vars);
    if(!line)return false;
    // ★表示時間は字数から決める。固定間隔だと、長い行は読めず短い行は間延びする。
    const need = bcHoldTau(line, beatOf(tag), raceSec);
    const lastT = side === "color" ? lastColor : lastCall;
    const lastNeed = side === "color" ? lastColorNeed : lastCallNeed;
    // ★決着の3行は、押し出さずに決着点のそばへ置く。
    //   通常どおり「前の行を読み終わるまで」待たせると、解説の締めが決着の
    //   8秒後に飛ぶ（実測48.4秒／決着40.4秒）。決着は畳みかけて言い切る場面なので、
    //   ここだけは最小間隔で詰める。
    let at = (tag === "goal")
      ? Math.max(tau, lastT + 0.006)
      : Math.max(tau, lastT + lastNeed);
    // ★実況と解説を同時に切り替えない。52px×2段が同時に変わると
    //   一瞬の認知負荷が倍になり、どちらを読めばいいか分からなくなる。
    const otherT = side === "color" ? lastCall : lastColor;
    if (Math.abs(at - otherT) < 0.012) at = otherT + 0.014;
    if (at > 0.995 && tag !== "goal") return false;
    used[side].push(line);   // ★1レース内で同じ文は二度使わない（直近4本だけでは足りなかった）
    script.push({ tau: at, side, line, tag, hold: need });
    if (side === "color") { lastColor = at; lastColorNeed = need; }
    else { lastCall = at; lastCallNeed = need; }
    return true;
  };
  // ★実況と解説は別の引き出しから引く。同じ配列を共有すると、解説が
  //   実況と同じ調子で事実を繰り返すだけになり、掛け合いにならない。
  //   解説側は解説者ごと。無ければ _ （共通）に落ちる。
  const poolOf = (group, key, side) => {
    const g = (typeof BC_LINES !== "undefined") && BC_LINES[group];
    const e = g && g[key];
    if (!e) return null;
    if (side === "color") return (e.color && (e.color[ckey] || e.color._)) || null;
    return e.call || null;
  };
  const call  = (tau, group, key, vars, tag) => {
    seed++; return say(tau, "call", pick(poolOf(group, key, "call"), "call"), vars, tag, group, key);
  };
  const color = (tau, group, key, vars, tag) => {
    seed++; return say(tau, "color", pick(poolOf(group, key, "color"), "color"), vars, tag, group, key);
  };

  // 区間の名前と、そこで効く能力
  const sec = (k) => (typeof beatSectionStats === "function") ? beatSectionStats(race, k) : { label: "", stats: [] };
  const early = sec("early"), mid = sec("mid"), late = sec("late");
  const styleJP = (id) => {
    const dr = timeline.byId && timeline.byId[id];
    return (typeof STYLE_LABEL !== "undefined" && dr) ? (STYLE_LABEL[dr.style] || "") : "";
  };

  // ── 入場（τ 0.00〜0.03）─────────────────────────────────────────
  // ★語るのは「場」「今日の条件」「注目の竜だけ」。8頭ぜんぶは紹介しない。
  //   そしてミミが口火を切り、解説が受ける（解説が黙って始まらないように）。
  const weather = (typeof WEATHERS !== "undefined" && WEATHERS[race.weather]) || null;
  const dist    = (typeof DISTANCE !== "undefined" && DISTANCE[race.distance]) || null;
  // ★解説は一言ごとに相槌を打たない。
  //   実況1行につき解説1行を機械的に返すと、掛け合いではなく往復の作業になり、
  //   解説が実況の影になる。解説が口を開くのは「言うべきことがある時」だけ。
  //   ここでは、ミミが場と条件を続けて言い切ってから、解説が一度だけ受ける。
  // 雑談・うんちくの絞り込みに使う。地域・天気・出走した竜だけを渡す。
  // ★賭けの情報は入れない。持ち込まなければ、うっかり参照する実装ミスができない。
  const situation = {
    region: race.region || "",
    weather: weather ? weather.label : "",
    dragons: (timeline.order || []).slice(),
    article: opts.article,
    // ★攻略ヒント用の状況（2026-08-02・実機プレイ指摘「実況に当てるための有用なヒントを」）。
    //   ヒントは**その状況のレースでだけ**流す＝雑談が状況に接続していないと浮くため。
    //   値はエンジンの入力そのもの（race_engine.js の paceClassify / race.distance / 区間キー）。
    //   ★読むだけ。賭け情報は引き続き持ち込まない。
    pace: (ctx.raceResult && ctx.raceResult.pace && ctx.raceResult.pace.type) || "",
    dist: race.distance || "",
    early: race.early || "",
    late: race.late || ""
  };

  call(0.000, "entry", "venue", { label: race.region || "" }, "entry");
  const conditions={w:weather?.label,d:dist?.label};
  call(0.008, "entry", "condition", conditions, "entry");
  color(0.014, "entry", "condition", conditions, "entry");

  // ★パレード中の雑談枠。ここは展開が動かないので、うんちくや世間話が入る。
  if (typeof bcChatterPick === "function") {
    const che = bcChatterPick(ckey, "entry", situation);
    if (che) { say(0.020, "color", che.line, {}, "entry"); _chatChosen.push(che); }
  }

  // 注目の竜＝人気上位2頭だけ。★誰に賭けたかは一切参照しない。
  //   以前は「1番人気＋自分の賭け竜」を選んでいた。中立的な言葉で描写していても、
  //   賭け竜を主役に選出している時点で構造的な違反になる（禁句チェックでは拾えない）。
  //   実況が伝えるのは着順の行方であって、誰に賭けたかではない。
  const pops = (() => {
    try {
      return (ctx.oddsResult.oddsData || [])
        .slice().sort((a, b) => (a.popularityRank || 99) - (b.popularityRank || 99))
        .slice(0, 2).map(o => o.dragonId).filter(Boolean);
    } catch (e) { return []; }
  })();
  A.notable = pops;

  // ═══════════════════════════════════════════════════════════════════
  // 予言 — 解説者が入場で見立てを言い切り、決着で答え合わせする
  // ═══════════════════════════════════════════════════════════════════
  // ★これが解説の描き分けと笑いの両方を担う中核。
  //   ・見立ての「中身」が人によって違う＝物差しの違いがそのまま個性になる
  //     （性格の形容詞ではなく、何で世界を測るかで分ける）
  //   ・オチはレース結果が毎回無料で供給する。台詞を足さなくても摩耗しない
  //   ★公正であること：予言は入場時点で分かる情報（人気・脚質）だけで選ぶ。
  //     結果を見てから当たる予言を選んだら、ただのやらせになる。
  const prophecy = (() => {
    // セレスティアは観戦に来ている。ほかの解説者と違い、展開を予想して答え合わせをしない。
    if (!cmt || cmt.key==="celestia") return null;
    const fav = pops[0], rival = pops[1];
    if (!fav) return null;
    if(cmt.key === "mizu"){
      const market = ctx.oddsResult?.oddsData || [];
      const first = market.find(o => o.dragonId === fav);
      const second = market.find(o => o.dragonId === rival);
      if(!(first?.winOdds > 0 && second?.winOdds >= first.winOdds &&
        second.winOdds <= first.winOdds * 1.10 &&
        second.components?.formImpression > first.components?.formImpression))return null;
    }
    const styleOf = (id) => { const d = timeline.byId && timeline.byId[id]; return d ? d.style : null; };
    // 解説者ごとに「何を予言するか」が違う＝物差しの違い
    const P = {
      // 気配で見る → この竜は前で受けて立つ、と言う
      sake:     { target: fav,   kind: "leadsAtSomePoint" },
      // 単勝が拮抗し、対抗の気配が上のときだけ印を打つ。
      mizu:     { target: rival, kind: "rivalWins" },
      // 消耗で見る → 前で使う竜は最後に沈む、と言う
      sumika:   { target: null,  kind: "frontFades" },
      // 熱で見る → 今日は荒れる、と言う
      makura:   { target: null,  kind: "chaos" },
      // 運で見る → 勘で1頭を名指しする
      unme:     { target: rival || fav, kind: "namedWins" }
    };
    const p = P[cmt.key];
    if (!p) return null;
    p.targetName = p.target ? nameOf(p.target) : "";
    p.targetStyle = p.target ? styleJP(p.target) : "";
    return p;
  })();
  A.prophecy = prophecy;
  pops.forEach((id, i) => {
    const t = 0.016 + i * 0.008;
    call(t, "entry", i === 0 ? "favorite" : "rival", { n: nameOf(id), st: styleJP(id) }, "entry");
    // ★解説は2頭とも論評しない。1番人気に一度だけ見立てを述べる＝
    //   「この人はこういう物差しで見る」が伝わればそれで足りる。
    if (i === 0) color(t + 0.006, "entry", "favorite", { n: nameOf(id), st: styleJP(id) }, "entry");
  });

  // ★解説者の自己紹介＝「この人は何で世界を測るか」を毎回名乗る。
  //   6人をランダムで出すのに名乗りが無いと、誰が喋っているのか分からない。
  color(0.032, "intro", "self", {}, "entry");
  // ★そして見立てを言い切る。これが決着で答え合わせされる＝第二の賭け。
  if (prophecy) {
    color(0.040, "prophecy", cmt.key, {
      t: prophecy.targetName, st: prophecy.targetStyle
    }, "entry");
  }

  // ── 序盤（〜0.30）＝隊列が決まるまで ────────────────────────────
  // ★「並んでいる」は言わない。序盤に並んでいるのは当たり前で報せる価値がない。
  //   空いた時間で、今日のコースがどういう舞台なのかを解説に語らせる。
  // ★発走に解説は付けない。ゲートが開く瞬間は実況の一言だけで持つ場面で、
  //   ここに相槌を挟むと緊張が薄まる。
  // ★カウントダウン中を埋める。
  //   入場を言い終えてからゲートが開くまでの約3秒が丸ごと無言だった
  //   （実測7.8秒の空白の正体）。ここは緊張が高まる時間なので、
  //   煽りを1本だけ置いて締める。パレード側が入場ぶんと一緒に送り出す。
  call(0.030, "countdown", "hold", {}, "countdown");

  call(0.045, "start", "go", {}, "start");

  // ★発走直後を埋める。
  //   スタートの行はゲート開放（τ=0）で発火するので、次の行までが実測10秒の
  //   無言になっていた（ユーザーが体感で指摘）。台本のτだけを見ていた監査は
  //   これを測り漏らしていた。
  //   ここは「誰が出たか」がいちばん知りたい時間なので、隊列を短い間隔で刻む。
  //   優先度は start と同じにして、穴埋めや押し出しで消えないようにする。
  // ★スタートの一言より後ろに置く。ゲートが開く前に「好スタートは◯◯」と
  //   言ってしまうと順序が壊れる（実測で発生）。
  [0.030, 0.062, 0.094, 0.126, 0.158, 0.190].forEach((t, i) => {
    const d = A.samples.reduce((b, x) => Math.abs(x.tau - t) < Math.abs(b.tau - t) ? x : b, A.samples[0]);
    const g = Math.max(0, timeline.progressAt(d.order[0], d.tau) - timeline.progressAt(d.order[1], d.tau));
    call(t, "getaway", ["out", "lead", "third", "settle", "lead", "third"][i], {
      n1: nameOf(d.order[0]), n2: nameOf(d.order[1]), n3: nameOf(d.order[2]),
      m: runningMargin(g), _lead: d.order[0]
    // ★タグは "getaway"。ゲート開放の一言（"start"）とは別物にしておく。
    //   同じタグにすると、監査で「開放の瞬間」を除外したときに
    //   発走直後の実況まで一緒に消えて、無言を誤検出する（実際にやらかした）。
    }, "getaway");
  });

  // ★序盤の区間の話は τ0.10 で言う（以前は 0.20）。画面の区間表示が「中盤」へ替わるのは先頭が1/3に達した瞬間で、
  //   0.20 だと詰め込みと滞留で後ろへずれ、74%が替わったあとに出ていた（200戦の計測・tools/sim_telop_stale.js）。
  //   0.10 なら 1.98本/戦がそのまま間に合い、食い違い0・4秒超の無言0。
  call(0.10, "course", "intro", { label: early.label, _sec: 0 }, "course");
  color(0.11, "course", "detail",
        { label: early.label, s: (early.stats || []).join("と"), _sec: 0 }, "course");

  // 逃げ竜が主張しているなら、それは隊列の話なので序盤に言う価値がある
  const sigFront = A.signatures.find(s => s.kind === "front");
  if (sigFront) {
    call(0.20, "signature", "front",
         { n: nameOf(sigFront.id), st: styleJP(sigFront.id) }, "signature");
  }

  // ── 中盤（0.30〜0.62）＝展開を語る ───────────────────────────────
  // ★いちばん要るのは「いま上位が誰か」。抜いた抜かれたより、隊列の形。
  call(0.31, "course", "intro", { label: mid.label, _sec: 1 }, "course");

  // ★序盤から中盤へ渡る隙間を埋める（実測でここに3.5秒の無言が残っていた）。
  //   隊列の速報を2本挟む。情報は落とさず、間だけを埋める。
  [0.22, 0.27].forEach((t, idx) => {
    const d = A.samples.reduce((b, x) => Math.abs(x.tau - t) < Math.abs(b.tau - t) ? x : b, A.samples[0]);
    const g = Math.max(0, timeline.progressAt(d.order[0], d.tau) - timeline.progressAt(d.order[1], d.tau));
    call(t, "midway", "lead", {
      n1: nameOf(d.order[0]), n2: nameOf(d.order[1]), n3: nameOf(d.order[2]),
      m: runningMargin(g), _lead: d.order[0]
    }, "shape");
  });

  A.shape.forEach((sh, i) => {
    const vars = { n1: nameOf(sh.first), n2: nameOf(sh.second), n3: nameOf(sh.third),
                   st1: styleJP(sh.first), _lead: sh.first };
    call(sh.tau, "shape", i === 0 ? "first" : "update", vars, "shape");
    // ★隊列は4回示すが、解説が受けるのは最初の1回だけ。
    //   毎回論評させると「実況が言う→解説が言い直す」の往復になり、
    //   同じ情報を二度読まされることになる。
    if (i === 0) color(sh.tau + 0.016, "shape", "first", vars, "shape");
    // ★隊列と隊列のあいだが空くので、そこに差の状況を入れて無言を作らない。
    //   数字ではなく着差の目盛り（鼻先/首差/半身/一体/大差）で言う。
    if (i < A.shape.length - 1) {
      const mid2 = (sh.tau + A.shape[i + 1].tau) / 2;
      const d = A.samples.reduce((best, x) =>
        Math.abs(x.tau - mid2) < Math.abs(best.tau - mid2) ? x : best, A.samples[0]);
      const g = Math.max(0, timeline.progressAt(d.order[0], d.tau) - timeline.progressAt(d.order[1], d.tau));
      call(mid2, "midway", i % 3 === 0 ? "lead" : (i % 3 === 1 ? "third" : "tight"), {
        n1: nameOf(d.order[0]), n2: nameOf(d.order[1]), n3: nameOf(d.order[2]),
        m: runningMargin(g), _lead: d.order[0]
      }, "shape");
    }
  });

  // 差が開いた／詰まった＝展開が動いた瞬間を1本だけ。
  if (A.gapMove) {
    const gv = { n1: nameOf(A.gapMove.first), n2: nameOf(A.gapMove.second), _lead: A.gapMove.first };
    call(A.gapMove.tau, "gap", A.gapMove.widening ? "widen" : "close", gv, "gap");
    // ★ここは解説が入る価値がある場面。差が動いた「理由」は実況が言えないので、
    //   解説にしか出せない情報になる（相槌ではなく仕事）。
    color(A.gapMove.tau + 0.020, "gap", A.gapMove.widening ? "widen" : "close", gv, "gap");
  }
  // 中盤の締めに、解説がレース全体の読みを一度だけ入れる（実況とは独立した拍）
  color(0.55, "shape", "why", {
    n1: nameOf(A.shape[1] ? A.shape[1].first : A.winner)
  }, "shape");

  // ★雑談・うんちくの枠。中盤の谷に1本。
  //   局面の台詞が解説者あたり1本しかなく、同じ人だと毎回同じ内容になっていた
  //   （120レース測って、連続する2レースで中身が約50%重複）。
  //   ここは展開を説明しない枠なので、竜・レース場・島・食・世間話を置ける。
  //   引き出しが空でも null が返るだけで、その場合は今まで通り進む。
  if (typeof bcChatterPick === "function") {
    const ch = bcChatterPick(ckey, "mid", situation);
    // ★置く位置は τ0.50（以前は 0.615＝中盤の終わりぎわ）。0.615 だと詰め込みと滞留で後ろへずれ、出た雑談の全部が
    //   終盤（τ0.62 以降＝いちばん熱い区間）に出ていた（200戦の計測・tools/sim_telop_stale.js。Codex の通し試験でも
    //   「全額を賭けた竜が後方にいる終盤に、解説が竜の匂いの雑談を続ける」）。0.50 なら中盤に 0.34本/戦が出て、終盤は0。
    //   画面側も、終盤に入ってからの雑談は出さない（race_canvas.js _telopStale）。
    // ★さらに τ0.40 へ（2026-11-13・控え）。τ0.50 では先頭がもうコースの2/3の近くにいて、出た雑談は区間が終盤へ替わると
    //   消えるので、読める時間が中央0.7秒（200戦の36本中35本が2秒未満）だった。τ0.40＋「先頭の進み0.60を過ぎたら始めない」で
    //   0.28本/戦・読める時間は中央5.0秒・2秒未満0本（tools/sim_telop_stale.js を画面の規則に合わせて計測）。
    if (ch) { say(0.40, "color", ch.line, {}, "chat"); _chatChosen.push(ch); }
  }

  // 中盤で語る入れ替わりは「1位が替わったとき」だけ。
  A.leadChanges.filter(c => c.tau > BC_EARLY_END && c.tau <= BC_MID_END).slice(0, 2).forEach(c => {
    call(c.tau, "lead", "change",
         { n: nameOf(c.to), n2: nameOf(c.from), _lead: c.to, _leadSure: true }, "lead");
    // 先頭交代は「なぜ替わったか」を解説が言える数少ない場面なので受ける
    color(c.tau + 0.020, "lead", "change",
          { n: nameOf(c.to), n2: nameOf(c.from), _lead: c.to, _leadSure: true }, "lead");
  });

  // ── 終盤（0.62〜決着点）＝いちばん熱い区間。ここを最も厚くする ──────
  // ★従来ここは条件つきの数本しか置いておらず、実測で「9.2秒に2行・最長8.3秒の沈黙」
  //   になっていた。盛り上がる場所が最も静かという逆立ちした配分だったので、
  //   決着点(A.decideTau)から逆算して、必ず埋まる形に組み直す。
  const D = A.decideTau;
  // 位置は決着点からの逆算（レースごとに決着点が違うので固定τでは合わない）
  const back = (sec) => Math.max(BC_MID_END + 0.01, D - sec / raceSec);

  // ★終盤に入ったら解説はほぼ黙る。ここから先は実況が続けて刻む場面で、
  //   一言ごとに相槌が入ると畳みかけの速度が殺される。
  //   解説が口を開くのは、差し竜が来た一度と、決着の締めだけ。
  call(back(11.0), "course", "intro", { label: late.label, _sec: 2 }, "course");

  // 逃げている竜（先頭を長く守っていれば）
  if (A.frontRunnerShare > 0.35) {
    call(back(8.6), "final", "escape",
         { n: nameOf(A.frontRunner), st: styleJP(A.frontRunner) }, "final");
    // ★終盤に解説を重ねない。ここは実況が短く畳みかける場面で、解説を挟むと
    //   押し出しが連鎖し、決着の締めが決着点を8秒も越えてしまう（実測48.4秒／
    //   決着40.4秒）。終盤の解説は差し竜の1本と、決着の締めだけに絞る。
  }
  // 差してきている竜
  if (A.closer && A.closerGain >= 1) {
    call(back(6.8), "final", "closing",
         { n: nameOf(A.closer), st: styleJP(A.closer) }, "final");
    color(back(6.2), "final", "closing",
          { n: nameOf(A.closer), st: styleJP(A.closer) }, "final");
  }
  // ★直線宣言は必ず出す（区切りの合図）
  call(back(5.0), "final", "straight", {}, "final");

  // 直線に入ってからの先頭交代（あれば最後の1回）
  A.leadChanges.filter(c => c.tau > back(5.0) && c.tau < D).slice(-1).forEach(c => {
    call(Math.min(D - 0.02, c.tau), "final", "leadFlip",
         { n: nameOf(c.to), n2: nameOf(c.from), _lead: c.to, _leadSure: true }, "final");
  });
  // ★決着までの連続記録。無言の時間を作らないよう、一定間隔で必ず埋める。
  //   ただの叫びではなく「誰が前・誰が来た・差はいくつ」を毎回載せる。
  //   （畳みかける＝文字を減らすことではない、というユーザー指摘への対応）
  let prevGap = null;
  for (let sec = 18.0; sec >= 1.0; sec -= 1.0) {
    // ★下限で頭打ちにしない。back() は BC_MID_END で clamp するので、
    //   決着まで遠い回は全部そこへ潰れ、同じ位置に積まれて packing で落ちる。
    //   結果 τ0.7 付近に穴が空いていた（実測：無言3.5秒）。
    //   届かない回は素直に飛ばし、入る位置からだけ刻む。
    const t = A.decideTau - sec / raceSec;
    if (t < BC_MID_END) continue;
    const d = A.drive.reduce((best, x) =>
      Math.abs(x.tau - t) < Math.abs(best.tau - t) ? x : best, A.drive[0]);
    if (!d) break;
    const m = runningMargin(d.gap);
    // 差が詰まっているのか、動かないのか、開いているのかで言い方を変える
    let key = "lead";
    if (prevGap != null) {
      if (d.gap < prevGap - 0.004) key = "chase";
      else if (Math.abs(d.gap - prevGap) <= 0.002) key = "locked";
    }
    prevGap = d.gap;
    call(t, "drive", key, {
      n1: nameOf(d.first), n2: nameOf(d.second), n3: nameOf(d.third), m, _lead: d.first
    }, "final");
  }

  // ── 決着＝どう決まったのかを言う ────────────────────────────────
  // ★位置は決着点そのもの。τ=1.0（最下位のゴール）に置くと、実測で8秒以上
  //   遅れて出る台本になっていた。
  // ★大写しになるのは1着の竜。だから最後に叫ぶのは「どんな勝ち方だったか」。
  //   2着との差で締めると、画面の主役と言葉の主役がずれる（ユーザー指摘）。
  //   順番：①決まり方（逃げ切った/差し切った）→②着差（際どい時だけ）→
  //         ③決め台詞＝A.drama から算出した「この勝ちの何がすごいか」
  const dm = A.drama || {};
  const dv = {
    n: nameOf(A.winner), n2: nameOf(A.second), st: styleJP(A.winner),
    p: dm.popRank, o: dm.odds?.toFixed(1), w: dm.worstRank, lc: dm.leadChanges
  };
  say(D, "call", pick(poolOf("decide", A.pattern, "call"), "call"), dv, "goal");
  // 着差は「際どかった時」だけ言う。大差の時に差を語っても盛り上がらない。
  if (dm.marginKey === "nose" || dm.marginKey === "neck") {
    say(D + 0.010, "call", pick(poolOf("margin", A.margin, "call"), "call"), dv, "goal");
  }
  // ★最後の一行＝決め台詞。ここで終わる。
  const climax=poolOf("climax",dm.headline||"solid","call");
  const printable=Array.isArray(climax)?climax.filter(t=>bcFormatLine(t,dv)):climax;
  say(D + 0.014, "call", pick(printable?.length?printable:poolOf("climax","solid","call"),"call"),dv,"goal");
  // ★解説のゴール台詞は「讃える」。自分の見立ての話はしない。
  //   大写しになっているのは勝った竜。その走りを、その人の物差しで讃える。
  //   （物差しが違うから、讃え方も6人で違う＝それが描き分けになる）
  // ★滅多に出ない決着なら、汎用の讃辞ではなくレア台詞に差し替える。
  //   条件が合わない・封印中・台帳が壊れている、のいずれでも null が返るので
  //   その場合は今まで通り汎用の讃辞で締まる（出なくても破綻しない作り）。
  const rare = (typeof bcRarePick === "function") ? bcRarePick(cmt.key, dm) : null;
  if (rare) {
    say(D + 0.006, "color", rare.rec.line, dv, "goal");
    if (typeof bcRareMark === "function") bcRareMark(rare.rec.id, rare.fixed);
  } else {
    say(D + 0.006, "color",
        pick(poolOf("praise", (dm.score >= 70 ? "big" : "normal"), "color"), "color"),
        dv, "goal");
  }

  // 見立てを振り返るときも、竜や客席に焦点を戻す。
  //   判定は確定済みの結果を読むだけ（新しい判定は作らない）。
  if (prophecy) {
    const hit = (() => {
      switch (prophecy.kind) {
        case "leadsAtSomePoint":   // 名指しの竜が一度でも先頭に立ったか
          return A.samples.some(s => s.order[0] === prophecy.target);
        case "rivalWins":
          return A.winner === prophecy.target;
        case "frontFades":         // 序盤の先頭が3着を外したか
          return (() => {
            const early = A.samples.find(s => s.tau >= 0.15);
            const lead = early ? early.order[0] : null;
            return lead ? [A.winner, A.second, A.third].indexOf(lead) < 0 : false;
          })();
        case "chaos":              // 4番人気以下が勝ったか
          return (A.drama && A.drama.popRank >= 4);
        case "namedWins":          // 期待した竜が3着以内に来たか
          // ★「勝つ」の断定ではなく「期待できる」なので、判定も甘くする。
          //   1着かどうかで裁くと、解説がプレイヤーの予想と張り合う形になる。
          return [A.winner, A.second, A.third].indexOf(prophecy.target) >= 0;
        default: return false;
      }
    })();
    A.prophecyHit = hit;
    // 確定した結果については決勝線を越えてから答え合わせする。
    // ミズが自分の印に戻るのは、比較した二頭が実際に写真判定まで競った時だけ。
    const marketPhoto = timeline.photoFinish && pops.includes(A.winner) && pops.includes(A.second);
    if(cmt.key !== "mizu" || marketPhoto){
      const vv = { n: nameOf(A.winner), t: prophecy.targetName, st: prophecy.targetStyle };
      say(D + 0.001, "color", pick(poolOf("verdict", hit ? "hit" : "miss", "color"), "color"), vv, "goal");
    }
  }

  // ── カットイン ──────────────────────────────────────────────────
  // ★通常の流れに割り込んで、その瞬間だけ叫ぶ（ユーザー提案）。
  //   台本は先に組んであるので、大事な瞬間が「順番待ち」で埋もれることがある。
  //   上位を争う追い抜きは待たせる価値がないので、優先度を最上位にして
  //   その時刻に割り込ませる（詰め込みの段で他の行を押しのける）。
  //   ★条件は厳しくする。多用すると割り込みの価値が消える。
  (() => {
    const cuts = [];
    let prevOrder = null;
    A.samples.forEach(s => {
      if (s.tau < 0.25 || s.tau > A.decideTau - 0.02) { prevOrder = s.order; return; }
      if (prevOrder) {
        for (let r = 0; r < 3; r++) {          // 1〜3番手に入る動きだけを見る
          const now = s.order[r], was = prevOrder[r];
          if (now && was && now !== was) {
            const from = prevOrder.indexOf(now) + 1;
            if (from > r + 1) cuts.push({ tau: s.tau, id: now, to: r + 1, from, jump: from - (r + 1) });
            break;
          }
        }
      }
      prevOrder = s.order;
    });
    // いちばん大きい動きを最大2つだけ。近すぎるものは1つに絞る。
    cuts.sort((a, b) => b.jump - a.jump || a.tau - b.tau);
    const chosen = [];
    cuts.forEach(c => {
      if (chosen.length >= 2) return;
      if (chosen.some(x => Math.abs(x.tau - c.tau) < 0.10)) return;
      chosen.push(c);
    });
    A.cutins = chosen;
    chosen.forEach((c, i) => {
      const vars = { n: nameOf(c.id), to: c.to, from: c.from };
      say(c.tau, "call", pick(poolOf("cutin", c.to === 1 ? "toLead" : "toPodium", "call"), "call"), vars, "cutin");
      // ★解説が受けるのは最初の1回だけ。2回とも受けさせると同じ驚き方を
      //   繰り返すことになり、割り込みの価値が薄れる（実測で重複した）。
      if (i === 0) color(c.tau + 0.016, "cutin", c.to === 1 ? "toLead" : "toPodium", vars, "cutin");
    });
  })();

  // ── 詰め込み ────────────────────────────────────────────────────
  // 時間は有限。読める時間を確保しながら、入らない行は優先度の低いものから捨てる。
  // ★決着の3行は先に場所を押さえる（あとから来た行に押し出されないように）。
  const packed = [];
  const dropped = [];
  ["call", "color"].forEach(side => {
    const mine = cand.filter(c => c.side === side).sort((a, b) => a.tau - b.tau);
    const goals = mine.filter(c => c.tag === "goal");
    // ★入場は詰め込みの対象から外す。
    //   入場の8行はパレード中に別の間合いで流れる（pumpEntranceTelop）ので、
    //   台本のτは名目値でしかない。それを他の行と一緒に時間順へ詰めていたため、
    //   入場がτ0〜0.17を占有し、発走以降の行を丸ごと後ろへ押し出していた。
    //   結果、ゲート開放から最初の実況まで実測10秒の無言（ユーザー指摘）。
    const entries = mine.filter(c => c.tag === "entry" || c.tag === "countdown");
    // ★ゲート開放の一言は τ=0 に固定する。
    //   これは時刻ではなく「ゲートが開いた事実」で発火する行なので、
    //   他の行と一緒に詰めると押し出され、発走直後の実況より後に出る
    //   （実測：「好スタートは◯◯」のあとに「ゲートが開きました！」）。
    const starts = mine.filter(c => c.tag === "start");
    const rest  = mine.filter(c => c.tag !== "goal" && c.tag !== "entry" && c.tag !== "countdown" && c.tag !== "start");
    entries.forEach(e => {
      e.at = e.tau; e.hold = bcHoldTau(e.line, BC_BEAT.calm, raceSec);
      packed.push(e);
    });
    starts.forEach(st => {
      st.at = 0; st.hold = bcHoldTau(st.line, BC_BEAT.rush, raceSec);
      packed.push(st);
    });

    // ①決着を先に確定（決着点から順に、読める間隔で並べる）
    let gAt = A.decideTau;
    goals.forEach(g => {
      g.at = gAt;
      // ★決着は畳みかけて言い切る場面。字数ぶんの尺を取ると3行で3秒以上に
      //   なり、決め台詞が決着から離れる（実測3.2秒遅れ）。ここは固定で詰める。
      g.hold = 0.9 / raceSec;
      gAt = g.at + g.hold;
      packed.push(g);
    });
    const goalStart = goals.length ? goals[0].at : 2;

    // ②残りを時間順に詰める。決着枠に食い込む行と、前の行と重なる行は捨てる。
    let cursor = -1;
    rest.forEach(c => {
      const hold = bcHoldTau(c.line, beatOf(c.tag), raceSec);
      let at = Math.max(c.tau, cursor);
      // ★決着枠に食い込むなら、まず「前へ詰められないか」を試す。
      //   従来は即座に捨てていたため、終盤の行が1レースで14件も落ち、
      //   決着直前に3秒以上の無言が空いていた（実測）。
      //   終盤は最も埋めたい区間なので、捨てるのは本当に入らない時だけにする。
      if (at + hold > goalStart - 0.004) {
        const fit = goalStart - 0.004 - hold;
        if (fit >= cursor && fit >= c.tau - hold * 2) at = fit;
        else { dropped.push(c); return; }
      }
      // ★「本来の位置から離れすぎ」で捨ててよいのは、時機を外すと意味を失う
      //   低優先の行だけ（コース説明・差の開閉・本領発揮）。
      //   入場は τ が名目値で、実際はパレード側が間合いを取り直すので対象外。
      //   発走・終盤・1位交代は多少ずれても価値が残るので落とさない。
      // ★位置ズレを理由に落とすのはやめた。読み切れないことより、言うべきことを
      //   言わないことの方が損（ユーザー判断）。決着枠に食い込む場合だけ捨てる。
      c.at = at; c.hold = hold; cursor = at + hold;
      packed.push(c);
    });

    // ③隙間の穴埋め。
    // ★時間順に詰める貪欲法は、一度でも入らない行が出ると、それ以降が
    //   すべて「決着枠に食い込む」判定になって落ちる。結果、決着直前の
    //   いちばん熱い区間（τ0.75〜0.82）が丸ごと空いていた（実測3.4秒の無言）。
    //   詰め終わったあとに空白を探し、捨てた候補から近いものを戻す。
    const mineP = packed.filter(p => p.side === side).sort((a, b) => a.at - b.at);
    const holdOf = (c) => bcHoldTau(c.line, beatOf(c.tag), raceSec);
    for (let k = 1; k < mineP.length; k++) {
      const prev = mineP[k - 1], next = mineP[k];
      const gapSec = (next.at - (prev.at + prev.hold)) * raceSec;
      if (gapSec < 1.6) continue;                 // 詰まっている＝埋める必要なし
      // その空白に入る候補を、捨てた中から探す（優先度が高く、位置が近いもの）
      const room = next.at - (prev.at + prev.hold) - 0.004;
      let best = null;
      dropped.forEach(c => {
        if (c._used) return;
        const h = holdOf(c);
        if (h > room) return;
        // ★穴の場所に「そぐう」行だけを戻す。
        //   ここを見ないと、終盤用の「並んだ！」が序盤の穴に入り込み、
        //   序盤に並走を語ってしまう（実測で17件出た）。
        //   元の位置から離れた行は、その局面の話ではない。
        const slot = prev.at + prev.hold + 0.002;
        if (Math.abs(c.tau - slot) > 0.12) return;
        const score = c.pri - Math.abs(c.tau - slot) * 300;
        if (!best || score > best.score) best = { c, h, score };
      });
      if (!best) continue;
      best.c._used = true;
      best.c.at = prev.at + prev.hold + 0.002;
      best.c.hold = best.h;
      packed.push(best.c);
      mineP.splice(k, 0, best.c);                 // 埋めた行も次の判定に含める
    }
  });
  // 実況と解説が同時に切り替わらないよう、解説側だけ微調整する
  const callTaus = packed.filter(p => p.side === "call").map(p => p.at);
  packed.filter(p => p.side === "color" && p.tag !== "goal").forEach(p => {
    if (callTaus.some(t => Math.abs(t - p.at) < 0.010)) p.at += 0.012;
  });

  packed.forEach(p => {
    // Packing can move a call across an overtake. Read the actual pair and
    // their separation at airtime, using the same timeline as the nameplates.
    if(p.gapTemplate){
      const [first,second,third]=timeline.standingsAt(p.at);
      const gap=timeline.progressAt(first,p.at)-timeline.progressAt(second,p.at);
      const vars={...p.vars,n1:nameOf(first),n2:nameOf(second),n3:nameOf(third),m:runningMargin(gap)};
      let tpl=p.gapTemplate;
      if(gap*timeline.distanceMeters>6 && /ぴたり|並走|並んで|離れない|しかない|危ない|譲らない/.test(tpl)){
        tpl="{n1}が前。追う{n2}とは{m}です。";
      }
      const known=line=>script.some(row=>row.side===p.side&&row.line===line);
      for(const choice of [tpl,"{n2}、先頭まで{m}。","先頭{n1}、差は{m}！","{n1}、{n2}、続くのは{n3}。"]){
        const line=bcFormatLine(choice,vars);
        if(!line||known(line))continue;
        p.line=line;p.tpl=choice;p.vars=vars;p.lead=first;break;
      }
      if(!p.line||known(p.line))return;
    }
    script.push({tau:p.at,side:p.side,line:p.line,tag:p.tag,hold:p.hold,lead:p.lead,sec:p.sec,
      group:p.group,key:p.key,template:p.tpl,vars:p.vars});
  });
  script.sort((a, b) => a.tau - b.tau);
  // 長いコースで両欄が静かになる時だけ、中継のその瞬間の位置を短く伝える。
  // 前の台詞を読み切れて、次の台詞にも食い込まない場所だけ使う。
  const live=script.filter(x=>!["entry","countdown"].includes(x.tag)&&x.tau<=A.decideTau);
  const free={call:0,color:0};
  for(let j=0;j<live.length-1;j++){
    const prev=live[j],next=live[j+1];
    free[prev.side]=prev.tau+prev.hold;
    if((next.tau-prev.tau)*raceSec<=3)continue;
    // 長い隊列の一文は一度に三頭を詰めず、先頭と追走を別の拍に分ける。
    if(prev.side==="call"&&(prev.tag==="shape"||prev.tag==="final")&&prev.hold*raceSec>1.55){
      const split=(prev.tau+next.tau)/2;
      const atStart=timeline.standingsAt(prev.tau),atSplit=timeline.standingsAt(split);
      const vars={n1:nameOf(atStart[0]),n2:nameOf(atSplit[1]),n3:nameOf(atSplit[2])};
      const metres=t=>timeline.distanceRemainingAt(t);
      const phrases=[
        ["前は{n1}。","追う{n2}、{n3}！"],
        ["{n1}が先頭！","続いて{n2}！"],
        ["先頭、{n1}。","三番手には{n3}。"],
        ["残り"+metres(prev.tau)+"メートル！","{n2}が二番手。"],
        ["{n1}が引っ張る！","あと"+metres(split)+"メートル！"],
        ["先頭{n1}、残り"+metres(prev.tau)+"メートル。","追うのは{n2}、そして{n3}！"]
      ];
      const clean=phrases.find(pair=>pair.every(t=>{
        const line=bcFormatLine(t,vars);
        return bcHoldTau(line,BC_BEAT.normal,raceSec)<=split-prev.tau&&!script.some(x=>x!==prev&&x.line===line);
      }));
      if(clean){
        const beat=(template,tau,lead)=>{
          const line=bcFormatLine(template,vars);
          return {template,tau,line,vars,lead,hold:bcHoldTau(line,BC_BEAT.normal,raceSec),group:"shape",key:"update"};
        };
        Object.assign(prev,beat(clean[0],prev.tau,atStart[0]));
        const chase={side:"call",tag:prev.tag,...beat(clean[1],split,atSplit[0])};
        script.push(chase);free.call=split+chase.hold;continue;
      }
    }
    const at=Math.max(free.call,(prev.tau+next.tau)/2);
    if((next.tau-at)*raceSec<1.05)continue;
    const [first,second,third]=timeline.standingsAt(at);
    const vars={n1:nameOf(first),n2:nameOf(second),n3:nameOf(third)};
    for(const template of ["先頭は{n1}！","二番手、{n2}。","{n3}、三番手！","残り"+timeline.distanceRemainingAt(at)+"メートル。"]){
      const line=bcFormatLine(template,vars),hold=bcHoldTau(line,BC_BEAT.normal,raceSec);
      if(at+hold>next.tau||script.some(row=>row.line===line))continue;
      script.push({tau:at,side:"call",tag:"shape",line,template,vars,hold,lead:first});
      free.call=at+hold;break;
    }
  }
  script.sort((a,b)=>a.tau-b.tau);
  A.dropped = dropped.map(d => ({ tag: d.tag, line: d.line }));   // 何を捨てたかは検証で見る

  // ★雑談を「使った」と記録するのは、詰め込みを生き残って画面に出る分だけ。
  //   選んだ時点で記録していたため、詰め込みで捨てられた行まで
  //   使用済み扱いになり、直近除外だけが進んでいた。
  //   結果、330本用意しても実際に出るのは48種だけという状態だった。
  if (typeof bcChatterMark === "function") {
    const shown = {};
    script.forEach(x => shown[x.line] = 1);
    _chatChosen.forEach(c => { if (shown[c.line]) bcChatterMark(c.id); });
  }
  return { script, analysis: A };
}

// =============================================================================
// showRaceLoading — 出走前のロード画面
// =============================================================================
// ★何のためにあるか
//   ①放送台本の組み立て（レースを最初から最後まで読み切る計算）
//   ②背景画像の先読み
//   従来はどちらも走り出してから間に合わせていたため、序盤に絵が差し替わったり、
//   実況の頭が詰まったりしていた。ここで済ませてから走り出す。
//
//   ★体感を人質に取らない：計算が速く終わっても最低限は見せる（一瞬の点滅を防ぐ）が、
//     遅くても上限で打ち切って必ず走り出す（待たせ続けない）。
const RC_LOAD_MIN_MS = 700;    // これ以下だと点滅して見えるので最低限見せる
const RC_LOAD_MAX_MS = 6000;   // 何かが詰まっても、ここで必ず走り出す
const RC_LOAD_IMG_MS = 3500;   // 背景の先読みを待つ上限（返事が来ない実装でも止まらない）
const RC_LOAD_DRAGON_MS = 3000;// 出走竜のスプライトを待つ上限（揃わないと別の竜が一瞬映る）

function showRaceLoading(host, c, onReady) {
  // ★ここで落ちるとロード画面のまま止まって復帰できないので、必ず先へ進める。
  if (!c) { try { onReady(); } catch (e) {} return; }
  const started = Date.now();
  let done = false;
  const go = () => {
    if (done) return; done = true;
    clearTimeout(deadline);
    if(!host.isConnected || (!c.recording && state.current!==c))return;
    const wrap = host.querySelector(".rcload");
    if (wrap) wrap.remove();
    onReady();
  };

  const box = document.createElement("div");
  box.className = "rcload";
  const art = c.race?.openingPair?null:rcLoadArtFor(c.race);
  // 第５話では取材映像と同じ地域・時間帯。応援する竜だけを使い、結果は参照しない。
  const fieldGuide = rcFieldGuide(c);
  box.innerHTML =
    '<div class="rcload-in">' +
      '<div class="rcload-cup">' + (c.race && c.race.cup ? c.race.cup : "レース") + '</div>' +
      '<div class="rcload-ttl">出走準備中</div>' +
      '<div class="rcload-bar"><i></i></div>' +
      '<div class="rcload-note">実況席、準備しています……</div>' +
      // ★下部に一枚絵。素材はすでにあるので、待ち時間を絵で持たせる。
      (art && !fieldGuide
        ? '<div class="rcload-art"><img src="' + art +
          '" alt="" onerror="rcLoadArtRetry(this)"></div>'
        : "") +
    '</div>';
  if(fieldGuide)box.firstElementChild.append(fieldGuide);
  host.appendChild(box);
  const note = box.querySelector(".rcload-note");
  if(c.recording&&!c.recording.live)box.querySelector(".rcload-ttl").textContent="取材映像";
  const setNote = (t) => { if (note) note.textContent = t; };

  // ── ①放送台本を組み立てる ────────────────────────────────
  // 解説者もここで決めて台本に反映する（走り出してから抽選すると台本と食い違う）。
  const build = () => {
    try {
      if(c.recording?.desk){
        c.raceCommentator=typeof availableCommentators==="function"&&availableCommentators().find(d=>d.key==="makura");
        return;
      }
      const cmt = (typeof pickCommentator === "function")
        ? pickCommentator(state.player && state.player.lastCommentator) : null;
      if (cmt && !c.recording) { try { state.player.lastCommentator = cmt.key; } catch (e) {} }
      c.raceCommentator = cmt;
      setNote("展開を読み込んでいます……");
      c.broadcastScript = buildBroadcast(c.timeline,
        { race: c.race, bet: c.bet, oddsResult: c.oddsResult,
          raceResult: c.raceResult, trialForms: c.trialForms },
        { commentator: cmt,
          article: !c.recording && state.player?.rondoTrip?.published && typeof RondoUI!=="undefined"
            ? RondoUI.read(state.player) : null,
          nameOf: (id) => (typeof commentaryName === "function" ? commentaryName(id) : id) });
    } catch (e) { c.broadcastScript = null; }
  };

  // ── ②背景画像の先読み ──────────────────────────────────
  // 出走する竜のスプライトを先に読む。
  // ★これが無いと、レース開始の一瞬だけ「別の竜」が出る（ユーザー指摘）。
  //   竜の絵は images/dragons/<id>.png を非同期で読み、間に合わない間は
  //   手続き描画の竜で代用する作りになっている。つまり読み込みが終わる前に
  //   走り出すと、最初の数フレームだけ違う姿の竜が描かれてしまう。
  //   ロード画面はまさにこれを解消するための場所なので、ここで待つ。
  const preloadDragons = (cb) => {
    try {
      const ids = ((c.timeline && c.timeline.dragons) || []).map(d => d.id).filter(Boolean);
      if (!ids.length || typeof _rcDragonSprite !== "function") { cb(); return; }
      setNote("出走竜を呼んでいます……");
      const rigs=ids.map(id=>typeof _rcDragonRigV2==="function" && window.RC_USE_V2RIG!==false ? _rcDragonRigV2(id) : null);
      const t0 = Date.now();
      const tick = () => {
        if(done || !host.isConnected)return;
        const elapsed=Date.now()-t0;
        // A ready rig already contains the complete dragon. Only a missing or
        // slow rig needs the flat portrait and its expensive full-size alpha scan.
        let ready=true;
        ids.forEach((id,i)=>{
          const rig=rigs[i];
          if(rig?.ok)return;
          if(!rig || rig.bad || elapsed>1000){
            const sprite=_rcDragonSprite(id);
            if(sprite?.ok || sprite?.bad)return;
          }
          ready=false;
        });
        if (ready || Date.now() - t0 > RC_LOAD_DRAGON_MS) { cb(); return; }
        setTimeout(tick, 40);
      };
      tick();
    } catch (e) { cb(); }
  };

  const preload = (cb) => {
    const time=rcRaceTime(c.race),dir=RC_TIME_DIR[time] || "night";
    let settled=false;
    const timer=setTimeout(ready,RC_LOAD_IMG_MS);
    function ready(){
      if(settled)return;
      settled=true;clearTimeout(timer);cb();
    }
    // 本編カメラの優先順と合わせる。視差素材が揃わない場合だけ一枚絵を待つ。
    let art;
    function prepared(){
      if(settled||done)return;
      if(art?.ok)return ready();
      try{
        const sky=time==="morning"||time==="day"?rcBgForSlug("day",null,ready):rcBgFor(c.race,ready);
        if(sky)ready();
      }catch{ready()}
    }
    try{
      art=rcParaFor(c.race,prepared,dir);
      if(!art || art.ok || art.fail)prepared();
    }catch{prepared()}
  };
  // Use the loading interval for the real entrants and their course together.
  // The loading illustration is already requested by the img above.
  if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)rcLoadChaseRuntime().catch(()=>{});
  const deadline=setTimeout(go,RC_LOAD_MAX_MS);
  setTimeout(()=>{
    if(done || !host.isConnected)return;
    build();
    let pending=2;
    const ready=()=>{
      if(--pending || done || !host.isConnected)return;
      setNote("まもなく発走です");
      setTimeout(go,Math.max(0,RC_LOAD_MIN_MS-(Date.now()-started)));
    };
    preload(ready);preloadDragons(ready);
  },0);
}

let rcGuideSky=null;
function rcWarmFieldGuide(race){
  try{
    if(!race || (!race.openingPair&&(typeof chapterRead!=="function" || !chapterRead("5"))))return;
    const src="images/racebg_v2_time/"+rcVistaKey(race)+"_L1.webp";
    if(rcGuideSky?.getAttribute("src")===src)return;
    rcGuideSky=new Image();
    rcGuideSky.src=src;
  }catch{rcGuideSky=null}
}
function rcFieldGuide(c) {
  try{
    if(!c.race || (!c.race.openingPair&&(typeof chapterRead!=="function" || !chapterRead("5"))))return null;
    const card=document.createElement("figure");
    card.className="rc-field-guide";
    rcWarmFieldGuide(c.race);
    const view=rcGuideSky;
    if(!view)return null;
    rcGuideSky=null;
    view.alt="";
    view.onerror=()=>view.remove();
    card.append(view);
    const picks=c.race.openingPair||(c.recording?.focus?[c.recording.focus]:(c.bet?.selections||[]).slice(0,2));
    const names=[];
    for(const id of picks){
      const dragon=dragonById(id);
      if(!dragon)continue;
      const art=new Image();
      art.alt="";art.className="rc-subject";
      art.onerror=()=>art.remove();
      art.src="images/dragons/"+dragon.id+".png?v="+(id==="poro"?4:RC_DRAGON_ART_V);
      card.append(art);names.push(dragon.name);
    }
    const cap=document.createElement("figcaption");
    cap.textContent=c.race.region;
    if(names.length){
      const title=document.createElement("b");
      title.textContent=names.join("　");
      cap.append(title);
    }
    card.append(cap);return card;
  }catch{return null}
}

// ロード画面の一枚絵。ミミのイラストから毎回ランダムで1枚出す。
// EXTENSION POINT: 絵を足したらファイル名をこの配列に1行足すだけ。
var RC_LOAD_DIR = "images/cast/mimi/";
var RC_LOAD_ARTS = [
  "loading1.webp", "loading2.webp", "loading3.webp", "loading4.webp",
  "loading5.webp", "loading6.webp", "loading7.webp", "loading8.webp",
  "loading9.webp", "loading10.webp", "loading11.webp", "loading12.webp",
  "loading13.webp", "loading14.webp", "loading15.webp", "loading16.webp",
  "loading17.webp", "loading18.webp", "loading19.webp", "loading20.webp",
  "loading21.webp", "loading22.webp", "loading23.webp", "loading24.webp",
  "loading25.webp", "loading26.webp", "loading27.webp", "loading28.webp",
  "loading29.webp", "loading30.webp", "loading31.webp", "loading32.webp",
  "loading33.webp", "loading34.webp", "loading35.webp", "loading36.webp",
  "loading37.webp", "loading38.webp", "loading39.webp", "loading40.webp",
  "loading41.webp", "loading42.webp", "loading43.webp", "loading44.webp",
  "loading45.webp", "loading46.webp", "mimi_secret_sukanpin_back.webp"
];
var _rcLoadLast = -1;
function rcLoadArtFor(race) {
  try {
    if (!RC_LOAD_ARTS.length) return null;
    var i = Math.floor(Math.random() * RC_LOAD_ARTS.length);
    if (i === _rcLoadLast && RC_LOAD_ARTS.length > 1) i = (i + 1) % RC_LOAD_ARTS.length;   // 直前と同じ絵を避ける
    _rcLoadLast = i;
    return RC_LOAD_DIR + RC_LOAD_ARTS[i];
  } catch (e) { return null; }
}

// 画像が読めなかったとき、別の絵に差し替える。
// ★ユーザーが「良くない画像はフォルダから削除する」運用のため、
//   配列に残ったまま消えたファイルを引くことが起きる。そのとき枠ごと消すと
//   「ロード画面に絵が無い」状態になるので、別の絵を引き直す。
//   数回試して全部だめなら、そのときだけ枠を畳む（崩れない）。
function rcLoadArtRetry(img) {
  try {
    const tried = (+img.dataset.tried || 0) + 1;
    img.dataset.tried = tried;
    if (tried > 4) { const f = img.closest(".rcload-art"); if (f) f.remove(); return; }
    const next = rcLoadArtFor(null);
    if (next && next !== img.getAttribute("src")) { img.src = next; return; }
    const f2 = img.closest(".rcload-art"); if (f2) f2.remove();
  } catch (e) {
    try { const f = img.closest(".rcload-art"); if (f) f.remove(); } catch (e2) {}
  }
}
