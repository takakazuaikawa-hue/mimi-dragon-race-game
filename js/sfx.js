/**
 * sfx.js — tiny procedural sound engine (spec #37, Tier 1).
 *
 * Most cues are synthesized with Web Audio. The finish crowd layers in a field
 * recording, with a synthesized stand available while it loads. Playback is
 * wrapped in try/catch so audio can never break the game; if WebAudio is
 * missing or blocked, calls are silent no-ops.
 *
 * Browsers require a user gesture before an AudioContext can make sound, so we
 * self-install one-time unlock listeners (pointerdown/keydown/touchstart) that
 * create + resume the context on the player's first interaction. By the time a
 * result screen is reached (after clicking through betting + race), audio is
 * unlocked.
 *
 * Public API:
 *   Sfx.play(name)      — fire a named cue (win / bigwin / legendary / miss /
 *                         coin / tick / click / streak / unlock)
 *   Sfx.setMuted(bool)  — mute/unmute (persisted to localStorage)
 *   Sfx.isMuted()       — current mute state
 *   Sfx.unlock()        — ensure + resume the context (called on user gesture)
 */
var Sfx = (function () {
  var ctx = null;
  var master = null;
  var muted = false;
  var crowd = null;                 // active, time-limited finish celebration
  var MUTE_KEY = "mimi_muted";
  var VOL_KEY = "mimi_sfxvol";
  var SFX_BASE = 0.42;          // チューニング済みの基準音量（=従来の master 値）
  var sfxLevel = 1;             // ユーザー音量 0..1（1.0=従来の音量）
  var pr = 1;                   // ピッチ倍率（play の第2引数。1=従来どおり。連発音の単調さ回避用）

  // restore mute preference
  try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) { muted = false; }
  // restore SFX volume preference
  try { var _sv = parseFloat(localStorage.getItem(VOL_KEY)); if (_sv >= 0 && _sv <= 1) sfxLevel = _sv; } catch (e) {}

  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : SFX_BASE * sfxLevel;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function resume() {
    try { if (ctx && ctx.state === "suspended") ctx.resume(); } catch (e) {}
  }

  // one oscillator "blip" with an attack/decay envelope
  function tone(freq, t0, dur, type, gain, glideTo) {
    if (!ctx) return;
    try {
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq * pr, t0);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo * pr, t0 + dur);
      var peak = (gain == null ? 0.3 : gain);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) {}
  }

  // short filtered-noise burst (sparkle / coin shimmer)
  function noise(t0, dur, gain, freq) {
    if (!ctx) return;
    try {
      var n = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, n, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = ctx.createBufferSource(); src.buffer = buf;
      var bp = ctx.createBiquadFilter(); bp.type = "bandpass";
      bp.frequency.value = (freq || 4000) * pr; bp.Q.value = 0.8;
      var g = ctx.createGain(); g.gain.value = (gain == null ? 0.12 : gain);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t0); src.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  // crowd-roar swell: flat noise → bandpass → a rise/hold/fall gain envelope
  // (the goal "ワーッ"). Layer several at different bands for a fuller crowd.
  function noiseSwell(t0, dur, peak, freq, q) {
    if (!ctx) return;
    try {
      var buf = crowdBuffer();
      var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      var bp = ctx.createBiquadFilter(); bp.type = "bandpass";
      bp.frequency.value = freq || 1500; bp.Q.value = (q == null ? 0.7 : q);
      var g = ctx.createGain();
      var p = (peak == null ? 0.18 : peak);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(p, t0 + dur * 0.30);        // swell up
      g.gain.exponentialRampToValueAtTime(p * 0.82, t0 + dur * 0.6);  // hold
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);          // fade
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t0, Math.random()*buf.duration); src.stop(t0 + dur + 0.03);
    } catch (e) {}
  }

  // One mono bank, decoded once on race entry. Offsets and lengths are seconds.
  // CC0: 2create's "Huge wing flaps" (Freesound 670509), mhtaylor67's
  // "Gate Latch" (126041), and Versilian Studios' VSCO 2 Community Edition.
  const clips = {
    bell: [0, 1.45], wood: [1.55, .64], drum: [2.29, .92],
    horn: [3.31, .83], flute: [4.24, .72], wingA: [5.06, .48],
    wingB: [5.64, .46], wingC: [6.20, .48], start: [6.78, .80], finish: [7.68, 1.55]
  };
  const wingClips = ["wingA", "wingB", "wingC"];
  const activeTakes = new Set();
  let raceBank, loadingBank, wingIndex = 0, lastWingTime = -1, raceAudioWanted = false;

  // Only the finale asks for its venue recording. A new region releases the previous buffer.
  // Samples: VSCO 2 CE (CC0); Grandclock: "mourezebellsHPF1.wav", AGC66 (CC0),
  // https://freesound.org/people/AGC66/sounds/394657/
  let venueAudio = null;
  function prepareVenueAudio(region) {
    if (region !== undefined && region !== venueAudio?.region) {
      venueAudio = venueSignals[region] ? { region, buffer: null, loading: false } : null;
    }
    const slot = venueAudio;
    if (!slot || slot.buffer || slot.loading || muted || !sfxLevel || !ensure()) return;
    slot.loading = true;
    const clip = venueSignals[slot.region][3];
    const revision = ["caldera", "inferno", "shrine"].includes(clip) ? "?v=2" : "";
    fetch("sfx/signals/" + clip + ".mp3" + revision).then(response => {
      if (!response.ok) throw Error("Venue recording unavailable");
      return response.arrayBuffer();
    }).then(bytes => new Promise((resolve, reject) => ctx.decodeAudioData(bytes, resolve, reject)))
      .then(buffer => { if (venueAudio === slot) slot.buffer = buffer; })
      .catch(() => {}).finally(() => { slot.loading = false; });
  }

  function prepareRaceAudio(region) {
    prepareVenueAudio(region);
    raceAudioWanted = true;
    prepareCrowd();
    if (raceBank || loadingBank || muted || !sfxLevel || !ensure()) return;
    loadingBank = fetch("sfx/race-foley.mp3").then(response => {
      if (!response.ok) throw Error("Race audio unavailable");
      return response.arrayBuffer();
    }).then(bytes => new Promise((resolve, reject) => ctx.decodeAudioData(bytes, resolve, reject)))
      .then(buffer => { raceBank = buffer; }).catch(() => {})
      .finally(() => { loadingBank = null; });
  }

  function take(buffer, offset, length, rate, level, cutoff, limit, output, reflection) {
    const now = ctx.currentTime, duration = Math.min(length / rate, limit);
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    filter.Q.value = .65;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level, now + .005);
    gain.gain.setValueAtTime(level, now + Math.max(.006, duration - .07));
    gain.gain.linearRampToValueAtTime(0, now + duration);
    src.connect(filter); filter.connect(gain); gain.connect(output || master);
    let echo, wall;
    if (reflection) {
      echo = ctx.createDelay(.2); echo.delayTime.value = .108;
      wall = ctx.createGain(); wall.gain.value = .19;
      filter.connect(echo); echo.connect(wall); wall.connect(gain);
    }
    const voice = { src, gain };
    activeTakes.add(voice);
    src.onended = () => {
      activeTakes.delete(voice);
      src.disconnect(); filter.disconnect(); gain.disconnect(); echo?.disconnect(); wall?.disconnect();
      if (output) { output.disconnect(); if (activeSignal === output) activeSignal = null; }
    };
    src.start(now, offset);
    src.stop(now + duration);
  }

  function stopRaceTakes() {
    for (const {src, gain} of activeTakes) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, .006);
      src.stop(now + .03);
    }
    lastWingTime = -1;
  }

  function playWing(level, rate, near) {
    if (muted || !sfxLevel || !raceBank || ctx.state !== "running") return false;
    if (level < .9 && ctx.currentTime - lastWingTime < .19) return true;
    lastWingTime = ctx.currentTime;
    const clip = wingClips[wingIndex++ % wingClips.length];
    take(raceBank, ...clips[clip], rate, level, near ? 7600 : 2300, Infinity);
    return true;
  }

  // One local instrument marks the last race on each venue's card.
  // Each partial is [frequency ratio, amplitude, relative decay, attack pitch ratio].
  const signalVoices={
    bell: [[1,.26,1],[2.41,.11,.65],[3.83,.048,.42],[5.19,.024,.27]],
    drum: [[1,.40,1,1.74],[1.57,.22,.74,1.35],[2.34,.12,.55,1.24],[6.18,.06,.15,1.70]],
    wood: [[1,.34,.88],[2.75,.13,.49],[5.1,.07,.23]],
    horn: [[1,.24,1],[2,.14,.95],[3,.09,.82],[4,.04,.63]],
    flute: [[1,.29,1],[2,.065,.70],[3,.034,.54]]
  };
  const venueSignals={
    "グランドクロック地域": ["bell",392,.96, "grandclock"],    // 時計塔の鐘
    "ルミナ地域": ["flute",784,.67, "lumina"],             // 風笛
    "リングロッソ地域": ["horn",220,.63, "ringrosso"],        // 闘技場の短ラッパ
    "カルデラ地域": ["drum",108,.70, "caldera"],            // 火口の皮太鼓
    "ミストレイク地域": ["bell",659,.85, "mistlake"],        // 湖岸の小鐘
    "ヴェント峡谷地域": ["flute",523,.83, "vento"],       // 峡谷の呼子
    "ノッテムーンライト地域": ["bell",880,.91, "notte"],  // 夜の銀鐘
    "ラパン祭典地域": ["wood",415,.59, "lapan"],          // 祭りの木鉦
    "灼熱回廊地域": ["wood",196,.61, "scorch"],            // 低い鳴子
    "煉獄頂地域": ["drum",90,.95, "inferno"],               // 火山壁に返る大太鼓
    "竜王圏地域": ["horn",165,.88, "royal"],              // 王城の角笛
    "白兎神域地域": ["bell",1175,.93, "shrine"]            // 神前の鈴
  };
  let activeSignal=null;
  function stopVenueSignal(){
    if(!activeSignal)return;
    const bus=activeSignal;activeSignal=null;
    bus.gain.setTargetAtTime(0,ctx.currentTime,.007);
  }
  function playVenueSignal(region,secondsToGate){
    const signal=venueSignals[region];
    if(!signal || muted || !sfxLevel || !ensure() || ctx.state!=="running")return;
    stopVenueSignal();
    const [voice,note,release]=signal;
    const recording = venueAudio?.region === region ? venueAudio.buffer : null;
    const duration=Math.min(recording ? recording.duration : release,secondsToGate-.060);
    if(duration<.12)return;
    window.RaceBgm?.duck?.(duration*1000,1-.22*sfxLevel);
    const time=ctx.currentTime+.006,bus=ctx.createGain();
    activeSignal=bus;bus.connect(master);
    if (recording) {
      take(recording, 0, recording.duration, 1, .86, 14000, duration, bus);
      return;
    }
    if (raceBank) {
      const rootHz = { bell: 392, drum: 108, horn: 220, flute: 523, wood: 330 };
      take(raceBank, ...clips[voice], note/rootHz[voice], .81, 11000, duration, bus, region === "煉獄頂地域");
      return;
    }
    const mix=ctx.createGain();mix.connect(bus);
    let echo,wall;
    if(region==="煉獄頂地域"){
      echo=ctx.createDelay(.2);echo.delayTime.value=.108;
      wall=ctx.createGain();wall.gain.value=.17;
      mix.connect(echo);echo.connect(wall);wall.connect(bus);
    }
    const blown=voice==="horn" || voice==="flute";
    const attack=blown?.085:.006;
    const partials=signalVoices[voice];
    let remaining=partials.length;
    for(const [ratio,level,decay,strike=1] of partials){
      const osc=ctx.createOscillator(),volume=ctx.createGain();
      const hz=note*ratio,end=time+duration*decay;
      osc.frequency.setValueAtTime(hz*(blown?.975:strike),time);
      osc.frequency.exponentialRampToValueAtTime(hz,time+Math.min(.085,duration*decay*.38));
      volume.gain.setValueAtTime(.0001,time);
      volume.gain.exponentialRampToValueAtTime(level,time+Math.min(attack,duration*decay*.35));
      if(blown)volume.gain.exponentialRampToValueAtTime(level*.77,time+duration*decay*.61);
      volume.gain.exponentialRampToValueAtTime(.0001,end);
      osc.connect(volume);volume.connect(mix);
      osc.onended=()=>{
        osc.disconnect();volume.disconnect();
        if(--remaining===0){
          mix.disconnect();echo?.disconnect();wall?.disconnect();bus.disconnect();
          if(activeSignal===bus)activeSignal=null;
        }
      };
      osc.start(time);osc.stop(end+.008);
    }
  }

  // simple major arpeggio helper
  function arp(freqs, t0, step, dur, type, gain) {
    for (var i = 0; i < freqs.length; i++) tone(freqs[i], t0 + i * step, dur, type, gain);
  }

  var C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, E6 = 1318.5, G6 = 1568.0;

  // ★勝ちの効果音とBGMがぶつかって団子になるのを避ける（B-3 ダッキング）。
  //   ここで**効果音は一切変えない**。鳴った瞬間を RaceBgm へ知らせ、BGM側が自分の音量だけ下げる。
  var DUCK_SFX = { win: 1, bigwin: 1, legendary: 1 };
  // 石竜の足音は石床を走る方向に合わせ、水面の反響を短く残す。
  // 専用のループは持たず、通常の消音／効果音の音量に従う。
  function rondoPass(across,reverse,distance) {
    if (muted || !sfxLevel || !ensure()) return;
    resume();
    try {
      var t=ctx.currentTime+.008, nearest=Math.max(0,1-Math.abs(distance)/5);
      var source=ctx.createBufferSource(),band=ctx.createBiquadFilter(),level=ctx.createGain();
      source.buffer=crowdBuffer();
      band.type='bandpass';band.Q.value=.89;
      band.frequency.setValueAtTime(440,t);
      band.frequency.exponentialRampToValueAtTime(1180,t+.17);
      band.frequency.exponentialRampToValueAtTime(243,t+.54);
      level.gain.setValueAtTime(.0001,t);
      level.gain.exponentialRampToValueAtTime(.058+.137*nearest,t+.135);
      level.gain.exponentialRampToValueAtTime(.0001,t+.53);
      source.connect(band);band.connect(level);
      var exit=master;
      if(ctx.createStereoPanner){
        exit=ctx.createStereoPanner();exit.connect(master);
        var first=across?(reverse ? .85:-.85):Math.min(.8,Math.max(-.8,distance*.21));
        exit.pan.setValueAtTime(first,t);exit.pan.linearRampToValueAtTime(across?-first:first,t+.31);
      }
      level.connect(exit);source.start(t,.29);source.stop(t+.55);
      for(var i=0;i<4;i++){
        var foot=ctx.createOscillator(),gain=ctx.createGain(),at=t+i*.082;
        foot.frequency.setValueAtTime(190+i*8,at);
        foot.frequency.exponentialRampToValueAtTime(87,at+.096);
        gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.019+.049*nearest,at+.008);
        gain.gain.exponentialRampToValueAtTime(.0001,at+.137);
        foot.connect(gain);gain.connect(exit);foot.start(at);foot.stop(at+.14);
      }
    }catch(e){}
  }
  // 開通飛行だけの風。描画が途切れたら静まるよう、最後の指示に減衰を含める。
  function openingWind(){
    if(muted||!sfxLevel||!ensure())return null;
    var source=ctx.createBufferSource(),bus=ctx.createGain(),pan=ctx.createStereoPanner?.();
    source.buffer=crowdBuffer();source.loop=true;
    bus.gain.value=0;
    if(pan){bus.connect(pan);pan.connect(master)}else bus.connect(master);
    function band(freq,q){
      var filter=ctx.createBiquadFilter(),amp=ctx.createGain();
      filter.type='bandpass';filter.Q.value=q;filter.frequency.value=freq;amp.gain.value=0;
      source.connect(filter);filter.connect(amp);amp.connect(bus);
      return {filter:filter.frequency,amp:amp.gain};
    }
    var air=band(275,.56),foam=band(2450,1.4),wood=band(530,2.3);
    var prev=-1,ended=false;
    source.onended=function(){bus.disconnect();if(pan)pan.disconnect()};
    source.start();
    return {
      follow:function(speed,lean,sea,dive,street,wing,roof,near,boost){
        var t=ctx.currentTime;
        if(ended||t-prev<.028)return;
        prev=t;
        bus.gain.cancelScheduledValues(t);
        bus.gain.setTargetAtTime(1,t,.036);
        bus.gain.setTargetAtTime(0,t+.23,.05);
        air.filter.setTargetAtTime(185+speed*240+dive*140+boost*170,t,.08);
        air.amp.setTargetAtTime(.052+.088*speed+wing*.048+boost*.049,t,.053);
        foam.amp.setTargetAtTime(.039*sea+.013*dive,t,.1);
        wood.amp.setTargetAtTime(street*(.022+roof*(.046+.096*Math.abs(near))),t,.02);
        wood.filter.setTargetAtTime(430+roof*330,t,.024);
        if(pan)pan.pan.setTargetAtTime(.48*lean+.4*street*near,t,.06);
      },
      stop:function(){
        if(ended)return;
        ended=true;
        var t=ctx.currentTime;
        bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(0,t,.012);
        source.stop(t+.08);
      }
    };
  }
  function play(name, rate) {
    if (muted) return;
    if (!ensure()) return;
    resume();
    if (DUCK_SFX[name]) { try { if (window.RaceBgm && RaceBgm.duck) RaceBgm.duck(); } catch (e) {} }
    pr = (rate > 0 ? rate : 1);             // 任意のピッチ倍率（連発音の単調さ回避）。既定1=従来どおり
    var t = ctx.currentTime + 0.01;
    try {
      switch (name) {

        case "exhale": {
          const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
          src.buffer=crowdBuffer();filter.type="bandpass";filter.Q.value=.65;
          filter.frequency.setValueAtTime(1250*pr,t);filter.frequency.exponentialRampToValueAtTime(460*pr,t+.32);
          gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.15,t+.055);
          gain.gain.exponentialRampToValueAtTime(.0001,t+.35);
          src.connect(filter);filter.connect(gain);gain.connect(master);src.start(t,.55);src.stop(t+.36);
          break;
        }
        case "wingRush":
          if (playWing(.92, .89 * pr, true)) break;
          noise(t,.15,.10,940);
          noise(t+.07,.20,.055,2850);
          break;
        case "finish": // Strike on the wire, then an answering brass-like cadence under the crowd.
          if (raceBank) { take(raceBank, ...clips.finish, 1, .96, 13000, Infinity); break; }
          noise(t,.065,.10,3000);
          tone(196,t,.36,"sine",.27);
          tone(392,t,.32,"triangle",.22);
          tone(587.33,t+.045,.37,"triangle",.16);
          tone(739.99,t+.24,.22,"triangle",.12);
          tone(783.99,t+.42,.68,"triangle",.16);
          tone(493.88,t+.42,.62,"triangle",.09);
          tone(392,t+.42,.72,"sine",.13);
          tone(1567.98,t+.44,.48,"sine",.035);
          break;
        case "win": // pleasant rising triad
          arp([C5, E5, G5], t, 0.08, 0.2, "triangle", 0.28);
          noise(t + 0.18, 0.18, 0.06, 5200);
          break;
        case "bigwin": // brighter fanfare + sparkle tail
          arp([C5, E5, G5, C6], t, 0.085, 0.28, "sawtooth", 0.22);
          arp([G5, C6, E6], t + 0.42, 0.07, 0.22, "triangle", 0.22);
          noise(t + 0.4, 0.35, 0.1, 6000);
          break;
        case "legendary": // full fanfare, octave stack, long sparkle
          arp([C5, E5, G5, C6], t, 0.09, 0.34, "sawtooth", 0.22);
          arp([E6, G6, C6 * 2], t + 0.5, 0.08, 0.3, "square", 0.16);
          tone(C5 / 2, t, 0.9, "sine", 0.18);
          for (var i = 0; i < 8; i++) noise(t + 0.45 + i * 0.07, 0.12, 0.08, 5000 + i * 350);
          break;
        case "coin": // single coin "ting"
          tone(988, t, 0.05, "square", 0.22);
          tone(1319, t + 0.04, 0.09, "square", 0.18);
          break;
        case "tick": // count-up tick (very soft)
          tone(1200, t, 0.02, "square", 0.05);
          break;
        case "streak": // streak-up swoop
          tone(440, t, 0.18, "triangle", 0.22, 880);
          tone(660, t + 0.1, 0.16, "triangle", 0.18, 1100);
          break;
        case "unlock": // reward/unlock chime
          arp([G5, C6, E6], t, 0.1, 0.3, "triangle", 0.24);
          noise(t + 0.25, 0.3, 0.08, 6500);
          break;
        case "lakeBreeze":
          noiseSwell(t,1.45,.038,720,.7);
          noiseSwell(t+.06,.22,.05,3520,1.8);noiseSwell(t+.2,.25,.037,2760,1.7);
          tone(146.83,t+.055,2.08,"sine",.043);
          tone(220,t+.07,1.98,"sine",.042);
          break;
        case "lakeNote":
          noiseSwell(t,.22,.031,1730,1.32);
          tone(326,t,.088,"sine",.042,743);
          tone(440,t+.035,1.28,"sine",.094);
          tone(880.4,t+.041,.85,"sine",.029);
          tone(1322,t+.055,.49,"sine",.012);
          break;
        case "rondoWake":
          noiseSwell(t,.32,.075,1520,1.4);noise(t+.06,.16,.045,3500);
          tone(417,t,.23,"sine",.058,988);break;
        case "rondoSplash":
          noise(t,.21,.10,1180);noise(t+.05,.24,.058,4180);
          tone(268,t+.06,.085,"sine",.06,400);tone(393,t+.13,.12,"sine",.043,623);break;
        case "rondoInk":
          noiseSwell(t,.10,.042,2980,1.8);noise(t+.02,.058,.019,5400);
          break;
        case "rondoStep":
          tone(218,t,.07,"sine",.09,146);
          noise(t,.032,.027,1350);
          break;
        case "rondoLight":
          tone(440,t,.47,"sine",.105);
          tone(880,t+.05,.63,"sine",.045);
          break;
        // 取材便。小さな足音で、踏んだ場所と、気づかれたかを伝える。
        case "harborBell": // 霧の中で方向の手がかりになる、低く長い鐘
          noise(t,.065,.032,1024);
          tone(196,t,2.35,"sine",.11);
          tone(393,t+.008,1.63,"sine",.072);
          tone(473,t+.015,1.21,"sine",.033);
          tone(751,t+.004,.99,"sine",.026);
          tone(197.1,t+.128,2.03,"sine",.05);
          break;
        case "potStack":
          [0,.19].forEach(function(dt){
            noise(t+dt,.055,.046,1900);
            tone(403+dt*551,t+dt,.15,"sine",.063);
            tone(1120+dt*318,t+dt,.08,"sine",.029);
          });break;
        case "fieldBell":
          tone(392,t,.43,"sine",.11);tone(785,t+.008,.27,"sine",.04);tone(1182,t+.014,.15,"sine",.02);break;
        case "panPour":
          noiseSwell(t,.245,.055,3590,1.6);noiseSwell(t+.08,.36,.04,5170,1.1);
          tone(400,t+.011,.045,"sine",.026,137);break;
        case "panBubble":
          tone(496,t,.048,"sine",.031,990);tone(697,t+.081,.048,"sine",.025,1110);
          noiseSwell(t+.094,.162,.024,2850,1.4);break;
        case "panHiss":
          noiseSwell(t,.34,.037,2700,.94);noise(t+.16,.109,.021,4530);break;
        case "panTurn":
          noise(t,.048,.048,2180);tone(1579,t,.042,"sine",.019,939);
          noiseSwell(t+.07,.16,.057,3980,1.1);break;
        case "panLift":
          tone(659,t,.075,"sine",.043,560);tone(987.77,t+.041,.12,"sine",.036,1082);break;
        case "panServe":
          for(const [i,hz] of [493.88,659.26,987.77,1318.51].entries())tone(hz,t+i*.099,.35,"sine",.04);
          break;
        case "fieldStone":
          noise(t,.054,.052,1520);noise(t+.038,.072,.043,3210);
          tone(182,t,.052,"sine",.052,103);break;
        case "fieldWater":
          noiseSwell(t,.124,.047,1810,1.2);noise(t+.044,.105,.038,3850);
          tone(317,t+.082,.077,"sine",.024,520);break;
        case "fieldDock":
          tone(182,t,.094,"triangle",.058,99);
          tone(410,t+.012,.066,"sine",.022,348);noise(t,.058,.047,967);break;
        case "fieldGrass":
          noise(t,.098,.048,2260);noiseSwell(t+.032,.13,.037,4410,1.6);break;
        case "fieldWait":
          noiseSwell(t,.18,.031,760,1.8);tone(196,t,.086,"sine",.031,172);break;
        case "fieldGuide":
          noiseSwell(t,.27,.06,1020,1.3);tone(392,t,.11,"sine",.045,493.88);
          tone(587.33,t+.083,.15,"sine",.041);break;
        case "fieldAlarm":
          tone(622,t,.077,"triangle",.066,466);tone(415,t+.08,.14,"triangle",.053,238);
          noise(t,.065,.052,1360);break;
        case "shintoBell":
          for(const [beat,volume] of [[0,.85],[.135,.46],[.38,.94]]){
            const at=t+beat;
            noise(at,.048,.056*volume,3900);
            for(const [f,d,g] of [[392,1.64,.118],[789,1.24,.068],[1193,.78,.03],[1752,.67,.023],[2478,.34,.038]]){
              tone(f,at,d,"sine",g*volume);
            }
          }
          break;
        case "tripleShutter":
          for(let i=0;i<3;i++){
            const at=t+i*.105;
            noise(at,.027,.17,2900);tone(880-i*64,at,.042,"triangle",.063,320);
            noise(at+.047,.023,.13,1750);
          }
          break;
        case "fruitBite":
          noise(t,.043,.075,3300);
          noise(t+.045,.024,.062,1700);
          tone(460,t+.05,.11,"sine",.095,320);
          noise(t+.245,.053,.058,2200);
          tone(535,t+.25,.125,"sine",.082,355);
          break;
        case "journalPhoto":
          noise(t,.034,.26,2900);
          tone(830,t,.035,"triangle",.08,340);
          noise(t+.055,.026,.19,1700);
          break;
        case "click": // soft UI tap
          tone(330, t, 0.03, "sine", 0.12);
          break;
        case "flagCloth":
          noiseSwell(t,.24,.088,980,.45);
          noise(t+.12,.05,.083,1790);
          noiseSwell(t+.26,.32,.064,1140,.46);
          noise(t+.41,.055,.061,1530);
          break;
        case "standBell":
          tone(493.88, t, 1.65, "sine", 0.12);
          tone(993, t, 1.12, "sine", 0.052);
          tone(1248, t, 0.72, "sine", 0.037);
          tone(493.88, t + 0.26, 1.82, "sine", 0.055);
          noise(t, 0.026, 0.07, 2100);
          break;
        case "unfold":
          noise(t, 0.08, 0.11, 2150);
          noise(t + 0.072, 0.15, 0.08, 3700);
          break;
        case "shutterKnock":
          tone(125, t, 0.09, "sine", 0.21, 80);
          noise(t, 0.055, 0.38, 590);
          tone(142, t + 0.22, 0.08, "sine", 0.18, 93);
          noise(t + 0.22, 0.05, 0.32, 720);
          break;
        case "ladleTap":
          noise(t, 0.035, 0.18, 2650);
          tone(842, t, 0.23, "sine", 0.16);
          tone(1640, t, 0.14, "sine", 0.075);
          break;
        case "paho": // ミミの「ぱほぱほ♪」風 — 軽いふた跳ねのかわいい合いの手
          tone(740, t, 0.07, "triangle", 0.20, 980);
          tone(620, t + 0.09, 0.10, "triangle", 0.18, 830);
          noise(t + 0.02, 0.04, 0.035, 5200);
          break;
        case "nav": // soft navigation swoosh (screen change)
          tone(520, t, 0.08, "sine", 0.10, 820);
          break;
        case "miss": // gentle low "とすっ" — never harsh
          tone(220, t, 0.22, "sine", 0.22, 150);
          tone(165, t + 0.05, 0.28, "sine", 0.16, 120);
          break;
        case "start": // レーススタートの号砲「パーンッ」（鋭い破裂音）
          if (raceBank) { take(raceBank, ...clips.start, 1, .98, 14500, Infinity); break; }
          crowdBuffer();
          noise(t, 0.09, 0.45, 1600);                       // 破裂の胴
          noise(t, 0.07, 0.48, 3400);                       // 明るい芯（パッ）
          noise(t, 0.045, 0.36, 6500);                      // エア感の立ち上がり
          tone(1850, t + 0.006, 0.16, "square", 0.18, 900); // 短いリング（…ーンッ）一瞬で落ちる
          tone(2750, t + 0.006, 0.11, "square", 0.10, 1500);// リング上層
          break;
        case "cheer": // ゴールの歓声「ワーッ」（観客のどよめき・スウェル）
          if (finishRecording && finishRecording.duration > 3) {
            take(finishRecording, 1.65, 1.0, pr, .46, 1900, Infinity); break;
          }
          noiseSwell(t,        1.6, 0.16, 650,  0.5);  // 低いどよめき
          noiseSwell(t + 0.05, 1.5, 0.20, 1500, 0.7);  // 主体
          noiseSwell(t + 0.12, 1.3, 0.10, 3000, 0.9);  // 明るい上層
          break;
        case "amb_wave": // 🌊 さざ波／そよ風（やわらかいスウェル・環境音）
          noiseSwell(t,        1.3, 0.05, 480,  0.45);
          noiseSwell(t + 0.18, 1.0, 0.03, 1100, 0.7);
          break;
        case "amb_crowd": // 👥 遠いざわめき（人波のフロア）
          noiseSwell(t,        1.5, 0.045, 700,  0.6);
          noiseSwell(t + 0.12, 1.2, 0.025, 1700, 0.85);
          break;
        case "amb_chime": // 🔔 上品なベル（高級フロア・館内放送ふう）
          tone(1318.5, t,        0.55, "sine", 0.045);
          tone(1760.0, t + 0.14, 0.6,  "sine", 0.035);
          tone(2093.0, t + 0.30, 0.5,  "sine", 0.025);
          break;
        case "alert": // ⚠ 戦闘の予兆スティング「ヒュンッ…ジャッ」（危険の予告・短く緊張感）
          noise(t, 0.05, 0.13, 2600);                       // 立ち上がりの“スッ”
          tone(880, t, 0.16, "sawtooth", 0.15, 300);        // 危険のひゅ〜ん（急降下）
          tone(174.6, t + 0.02, 0.22, "square", 0.11);      // 低い胴鳴り（緊張）
          tone(370, t + 0.13, 0.10, "square", 0.10, 280);   // 締めの“ジャッ”
          break;
      }
    } catch (e) {}
    pr = 1;                                  // 次の呼び出しに持ち越さない（既定へ戻す）
  }

  // The stands hold for 4.4 seconds; the last applause carries for two more.
  var CROWD_HOLD = 4.4, CROWD_TAIL = 2.0;
  var finishRecording = null, crowdLoad = null;
  var crowdNoise = null;
  function crowdBuffer(){
    if (!crowdNoise) {
      crowdNoise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*2),ctx.sampleRate);
      var samples=crowdNoise.getChannelData(0);
      for(var i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    return crowdNoise;
  }
  // Sports-match recording by FoolBoyMedia, "Crowd Cheer", CC0 1.0.
  // https://freesound.org/people/FoolBoyMedia/sounds/397434/
  function prepareCrowd() {
    if (muted || !sfxLevel || finishRecording || crowdLoad || !ensure()) return;
    crowdLoad = fetch("sfx/finish-crowd.mp3").then(function (response) {
      if (!response.ok) throw Error("crowd recording unavailable");
      return response.arrayBuffer();
    }).then(function (bytes) {
      return new Promise(function (resolve, reject) { ctx.decodeAudioData(bytes, resolve, reject); });
    }).then(function (audio) {
      finishRecording = audio;
      // Join a cold start at the current beat. Moving away, muting or seeking
      // back clears crowd, so a late download cannot bring the stand back.
      if (crowd) joinRecording(crowd);
    }).catch(function () { /* The synthesized stand remains available. */ })
      .finally(function () { crowdLoad = null; });
  }

  function joinRecording(stand) {
    var now = ctx.currentTime, offset = now - stand.start;
    if (offset >= finishRecording.duration || now >= stand.end) return;
    var source = ctx.createBufferSource(), level = ctx.createGain();
    source.buffer = finishRecording;
    level.gain.setValueAtTime(stand.bed ? 0 : 1, now);
    if (stand.bed) {
      level.gain.linearRampToValueAtTime(1, now + .12);
      stand.bed.gain.linearRampToValueAtTime(0, now + .12);
    }
    source.connect(level); level.connect(stand.out);
    source.start(now, Math.max(0, offset)); source.stop(stand.end + .03);
    stand.nodes.push(source);
  }

  function synthesizeStand(stand) {
    var now = stand.start, buf = crowdBuffer();
    stand.bed = ctx.createGain(); stand.bed.gain.setValueAtTime(.72, now);
    stand.bed.connect(stand.out);
    var bands = [
      { f: 110,  q: 0.4, g: 0.78 },   // 地鳴り（サブ）
      { f: 260,  q: 0.5, g: 0.68 },   // 低いどよめき
      { f: 600,  q: 0.6, g: 0.60 },   // 主体・下
      { f: 1300, q: 0.8, g: 0.50 },   // 主体・上
      { f: 2600, q: 1.0, g: 0.26 },   // 明るい層
      { f: 3800, q: 1.2, g: 0.14 }    // きらめき（控えめ）
    ];

    bands.forEach(function (b, k) {
      var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      src.playbackRate.value = 0.85 + k * 0.12;               // 層ごとに微妙にずらして厚く
      var bp = ctx.createBiquadFilter(); bp.type = "bandpass";
      bp.frequency.value = b.f; bp.Q.value = b.q;
      var g = ctx.createGain(); g.gain.value = b.g;
      var lfo = ctx.createOscillator(); lfo.type = "sine";
      lfo.frequency.value = 0.45 + k * 0.33;                  // ゆっくりした波（生きた群衆）
      var lfoG = ctx.createGain(); lfoG.gain.value = b.g * 0.4;
      lfo.connect(lfoG); lfoG.connect(g.gain);
      src.connect(bp); bp.connect(g); g.connect(stand.bed);
      src.start(now); lfo.start(now);
      stand.nodes.push(src, lfo);
    });
  }

  function startCrowd(finishType) {
    if (muted || !ensure()) return;
    resume(); stopCrowd(true);
    var now = ctx.currentTime, end = now + CROWD_HOLD + CROWD_TAIL;
    var out = ctx.createGain();
    var stand = { start: now, end: end, out: out, nodes: [], bed: null, pendingVerdict: finishType === "photo" };
    crowd = stand;
    try {
      out.gain.setValueAtTime(.001, now);
      var peak = stand.pendingVerdict ? .52 : finishType === "clear" ? .95 : finishType === "duel" ? .86 : .80;
      out.gain.linearRampToValueAtTime(peak, now + .10);
      out.gain.linearRampToValueAtTime(stand.pendingVerdict ? .56 : .69, now + 1.4);
      out.gain.setValueAtTime(.69, now + CROWD_HOLD);
      out.gain.linearRampToValueAtTime(.0001, end);
      out.connect(master);
      if (finishRecording) joinRecording(stand);
      else { synthesizeStand(stand); prepareCrowd(); }
      stand.nodes.forEach(function (node) { node.stop(end + .03); });
      stand.nodes[0].onended = function () {
        if (crowd === stand) crowd = null;
        out.disconnect();
      };
      if (sfxLevel && window.RaceBgm && RaceBgm.duck) RaceBgm.duck(1250, 1 - .42*sfxLevel);
    } catch (e) { stopCrowd(true); }
  }
  function confirmPhoto() {
    var stand = crowd;
    if (!stand || !stand.pendingVerdict) return;
    stand.pendingVerdict = false;
    var now = ctx.currentTime, hold = stand.start + CROWD_HOLD;
    if (now + .20 >= hold) return;
    var gain = stand.out.gain;
    if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
    else {
      var level = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(level, now);
    }
    gain.linearRampToValueAtTime(.95, now + .16);
    gain.linearRampToValueAtTime(.69, Math.min(now + 1, hold));
    gain.setValueAtTime(.69, hold);
    gain.linearRampToValueAtTime(.0001, stand.end);
  }
  function stopCrowd(immediate) {
    if (!crowd) return;
    var c = crowd; crowd = null;
    try {
      var now = ctx ? ctx.currentTime : 0;
      var rel = immediate ? 0.05 : 0.4;
      if (ctx && c.out) {
        var cur = 0.27;
        try { cur = Math.max(0.0001, c.out.gain.value); } catch (e) {}
        c.out.gain.cancelScheduledValues(now);
        c.out.gain.setValueAtTime(cur, now);
        c.out.gain.exponentialRampToValueAtTime(0.0001, now + rel);
      }
      c.nodes.forEach(function (n) { try { n.stop(now + rel + 0.05); } catch (e) {} });
    } catch (e) {}
  }

  function setMuted(m) {
    muted = !!m;
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) {}
    if (master) master.gain.setTargetAtTime(muted ? 0 : SFX_BASE * sfxLevel, ctx.currentTime, .006);
    if (muted) {window.Voice?.stop();stopRaceTakes();stopVenueSignal();stopCrowd(true);}                                 // ミュートで歓声ループも止める
    if (!muted) { ensure(); resume(); if (raceAudioWanted) prepareRaceAudio(); }
  }

  // ユーザー音量 0..1。master へ即反映＋localStorage 保存（表示専用＝着順/オッズ/配当に非干渉）。
  function setVolume(v) {
    sfxLevel = Math.max(0, Math.min(1, (v == null ? 1 : v)));
    try { localStorage.setItem(VOL_KEY, String(sfxLevel)); } catch (e) {}
    if (raceAudioWanted && sfxLevel && !muted) prepareRaceAudio();
    if (master) { try { master.gain.setTargetAtTime(muted ? 0 : SFX_BASE * sfxLevel, ctx.currentTime, .008); } catch (e) {} }
  }
  function getVolume() { return sfxLevel; }

  // ── iPhone のサイレントスイッチを尊重させる ───────────────────────────
  // ★実機で「本体を消音にしてもBGMだけ鳴る」報告への対処。
  //   iOS Safari の仕様（調査済み・出典 adactio.com/journal/19929 ほか）：
  //     ・Web Audio API   … サイレントスイッチに従う（消音なら鳴らない）
  //     ・HTML <audio> 要素 … サイレントスイッチを無視して鳴る
  //   このゲームは 効果音=Web Audio / BGM=new Audio() なので、BGMだけが鳴り続けていた。
  //   Audio Session API（iOS 16.4+）で種別を "ambient" にすると、ページ全体が
  //   iOS の AVAudioSessionCategoryAmbient 相当＝サイレントスイッチに従い、
  //   他アプリの音楽とも共存する（ゲームのBGMとして望ましい既定）。
  //   ★非対応環境では何も起こらない安全な no-op。
  // ★どちらを上位にするかはプレイヤーが決める（Webに消音スイッチの状態を読むAPIは無いので、
  //   「いま消音中です」と正確に出すことはできない。できるのは主導権を選ばせることだけ）。
  //   既定は OFF＝端末を尊重（マナーモードなのに突然鳴る事故を起こさない）。
  //   ON にすると "playback"＝消音スイッチを無視して鳴らす（本人が明示的に選んだ場合のみ）。
  var OVR_KEY = "mimi_force_sound";
  var forceSound = false;
  try { forceSound = localStorage.getItem(OVR_KEY) === "1"; } catch (e) {}
  function applyAudioSession() {
    try {
      if (navigator.audioSession && "type" in navigator.audioSession) {
        navigator.audioSession.type = forceSound ? "playback" : "ambient";
        return true;
      }
    } catch (e) {}
    return false;
  }
  // 「端末が消音でも鳴らす」の切り替え。即座に反映し、保存する。
  function setForceSound(on) {
    forceSound = !!on;
    try { localStorage.setItem(OVR_KEY, forceSound ? "1" : "0"); } catch (e) {}
    applyAudioSession();
    try { if (typeof RaceBgm !== "undefined" && RaceBgm.reapplySession) RaceBgm.reapplySession(); } catch (e) {}
    return forceSound;
  }
  function isForceSound() { return forceSound; }
  applyAudioSession();
  // 復帰時に既定へ戻る実装があるため、画面が戻るたびに念のため貼り直す。
  try {
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) applyAudioSession();
    });
  } catch (e) {}

  // self-installing unlock on first user gesture
  function unlock() { try { applyAudioSession(); ensure(); resume(); } catch (e) {} }
  try {
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
      window.addEventListener(ev, unlock, { passive: true });
    });
  } catch (e) {}

  // ★2026-07-30 当たり音（sting）＝短いmp3の単発再生。BGMは奪わず、鳴る瞬間だけ下げる（duck）。
  //   合成音(play)と違い実ファイルなので、BGMと同じ曲別ゲイン(TRACK_GAIN)を適用して音量を揃える。
  //   ファイルが無ければ黙って何も起きない（onerror＝no-op）。
  // <audio> の音量。iPhone の Safari は audio.volume への代入を無視して常に最大で鳴らすので、
  //   その端末だけ Web Audio の音量つまみを通す。まだ音の許可が無い間は、つながず素のまま鳴らす（無音にしない）。
  var volumeWorks = null, faders = typeof WeakMap === "function" ? new WeakMap() : null;
  function setElementVolume(a, v) {
    v = Math.max(0, Math.min(1, v));
    try {
      if (volumeWorks === null) { var probe = document.createElement("audio"); probe.volume = 0.5; volumeWorks = probe.volume === 0.5; }
      if (volumeWorks || !faders) { a.volume = v; return; }
      var fader = faders.get(a);
      if (!fader) {
        if (!ensure() || ctx.state !== "running") return;
        fader = ctx.createGain();
        ctx.createMediaElementSource(a).connect(fader);
        fader.connect(ctx.destination);
        faders.set(a, fader);
      }
      fader.gain.value = v;
    } catch (e) {}
  }

  var STING_BASE = 0.55;
  function sting(file) {
    if (muted) return;
    try {
      var gain = 1;
      try { if (typeof TRACK_GAIN !== "undefined" && TRACK_GAIN[file] > 0) gain = TRACK_GAIN[file]; } catch (e) {}
      var a = new Audio("bgm/uibgm/" + file);
      setElementVolume(a, STING_BASE * sfxLevel * gain);
      a.onerror = function () {};
      var p = a.play(); if (p && p.catch) p.catch(function () {});
      try { if (window.RaceBgm && RaceBgm.duck) RaceBgm.duck(); } catch (e) {}
    } catch (e) {}
  }

  return {
    play: play,
    sting: sting,
    playVenueSignal: playVenueSignal,
    rondoPass: rondoPass,
    openingWind: openingWind,
    stopVenueSignal: stopVenueSignal,
    prepareRaceAudio: prepareRaceAudio,
    playWing: playWing,
    stopRaceTakes: stopRaceTakes,
    prepareCrowd: prepareCrowd,
    startCrowd: startCrowd,
    confirmPhoto: confirmPhoto,
    stopCrowd: stopCrowd,
    setMuted: setMuted,
    isMuted: function () { return muted; },
    // 実機診断用：iOSのサイレントスイッチ対応が効いているかを外から確認できるようにする。
    //   supported=false … iOS 16.4 未満など未対応（BGMは消音でも鳴る可能性が残る）
    //   type="ambient"  … 適用済み＝本体の消音に従う
    setForceSound: setForceSound,
    isForceSound: isForceSound,
    audioSessionInfo: function () {
      var t = null, sup = false;
      try { sup = !!(navigator.audioSession && "type" in navigator.audioSession); if (sup) t = navigator.audioSession.type; } catch (e) {}
      return { supported: sup, type: t };
    },
    setVolume: setVolume,
    getVolume: getVolume,
    unlock: unlock,
    setElementVolume: setElementVolume,
    // ★BGM(HTML audio)を Web Audio 経由へ流し込むために共有する。
    //   iOS は HTML audio だけサイレントスイッチを無視するので、Web Audio を通せば
    //   BGMも本体の消音に従うようになる（bgm.js の routeThroughWebAudio が使う）。
    context: function () { try { return ensure(); } catch (e) { return null; } }
  };
})();
if (typeof window !== "undefined") window.Sfx = Sfx;
