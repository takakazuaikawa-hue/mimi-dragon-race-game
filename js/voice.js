/**
 * voice.js — 立ち絵つき会話の声（Irodori-TTS で作った m4a を鳴らす係）
 * =========================================================================
 * ・台帳 tools/voice/vn_lines.json → 生成 → voice/<声>/<キー>.m4a → voice/manifest.json。
 * ・会話の1行が出た瞬間に dialogue.js が Voice.playLine(line) を呼ぶ。
 *   manifest に「話者＋文」が見つかった時だけ鳴らす（文を直した行・差し込みのある行は無音＝画面だけ）。
 * ・声は常に1本。次の行・スキップ・会話の終わりで止める。声の間はBGMを3割下げる。
 * ・大きさは音量パネルの「会話の声」（localStorage "mimi_voicevol"・0〜1・既定0.5）。
 * ・消音（Sfx の消音）に従う。声だけ切る設定は localStorage "mimi_voice_off"="1"。
 * 表示専用。レースの数値には一切触れない。
 */
(function (global) {
  "use strict";
  var BASE = "voice/";
  var ALIAS = { stranger: "celestia", sake_udada: "sake" };
  var OFF_KEY = "mimi_voice_off", LEVEL_KEY = "mimi_voicevol";
  // 収録は約-15LUFS。以前の 0.95 では、会話中のBGM（約-27LUFS）より10dB以上大きかった。
  //   既定（つまみ50%）で BGM より少し前に出る大きさにする。100%でも以前より小さい。
  var VOL = 0.7, level = 0.5;
  try { var saved = parseFloat(localStorage.getItem(LEVEL_KEY)); if (saved >= 0 && saved <= 1) level = saved; } catch (e) {}
  var man = null, loading = null, cur = null, curKey = null, cache = new Map(), generation = 0;

  function norm(t) {
    return String(t == null ? "" : t).replace(/\{w:\d+\}/g, "").replace(/<[^>]+>/g, "").replace(/[\s「」『』]/g, "");
  }
  function load() {
    if (man) return Promise.resolve(man);
    if (loading) return loading;
    loading = (global.fetch ? fetch(BASE + "manifest.json", { cache: "no-cache" }) : Promise.reject())
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { man = (j && j.byText) ? j : null; return man; })
      .catch(function () { man = null; return null; }).finally(function () { loading = null; });
    return loading;
  }
  function preferenceOff() {
    try { if (localStorage.getItem(OFF_KEY) === "1") return true; } catch (e) {}
    return false;
  }
  function isOff() {
    if (preferenceOff()) return true;
    try { if (global.Sfx && Sfx.isMuted && Sfx.isMuted()) return true; } catch (e) {}
    return false;
  }
  function keyOf(s, t) {
    if (!man || !s || !t) return null;
    var v = ALIAS[s] || s;
    return man.byText[v + "|" + norm(t)] || null;
  }
  function audioFor(k) {
    var a = cache.get(k);
    if (a) cache.delete(k);
    else { a = new Audio(); a.preload = "auto"; a.src = BASE + k + ".m4a"; }
    cache.set(k, a);
    for (const [key, old] of cache) {
      if (cache.size <= 3) break;
      if (old === cur) continue;
      cache.delete(key); old.removeAttribute("src"); old.load();
    }
    return a;
  }
  function duck(sec) {
    try { if (global.RaceBgm && RaceBgm.duck) RaceBgm.duck(Math.round((sec || 2) * 1000), 0.7); } catch (e) {}
  }

  // 止めた時は、下げていたBGMをすぐ戻す（途中で送った・会話を閉じた時に、声の長さぶん下がったままにしない）
  function stop() {
    generation++;
    var was = !!(cur && !cur.paused && !cur.ended);
    if (cur) { try { cur.pause(); cur.currentTime = 0; } catch (e) {} }
    cur = null; curKey = null;
    if (was) { try { if (global.RaceBgm && RaceBgm.duck) RaceBgm.duck(1, 1); } catch (e) {} }
  }
  // 開発の確認用：Voice.silentTest=true の間は、消音のままでも「どの声を選んで再生したか」だけ動かす（音は出さない）
  function playLine(line) {
    stop();
    var silent = !!global.Voice && global.Voice.silentTest === true;
    if (!line || (!silent && isOff())) return false;
    var ticket = generation;
    if (!man) {
      load().then(function (ready) {
        if (ready && ticket === generation && !isOff()) playLine(line);
      });
      return false;
    }
    var k = keyOf(line.s, line.t);
    if (!k) return false;
    var a = audioFor(k);
    try { a.currentTime = 0; } catch (e) {}
    a.muted = silent;
    if (global.Sfx && Sfx.setElementVolume) Sfx.setElementVolume(a, VOL * level); else a.volume = VOL * level;
    cur = a; curKey = k;
    function started() {
      if (generation !== ticket || cur !== a || silent) return;
      if (isOff()) { stop(); return; }
      var info = man.lines && man.lines[k];
      duck(info && info.dur);
    }
    var p = a.play();
    if (p && p.then) p.then(started, function () {
      if (generation === ticket) { cur = null; curKey = null; }
    });
    else started();
    return true;
  }
  // 会話の始まりに、その台本の声を先読みする（遅れて鳴るより鳴らない方がまし＝読み込みは任せる）
  function prepare(lines, index) {
    if (!man || isOff() || !lines) return;
    var first = index || 0;
    for (var i = first; i < lines.length && i < first + 2; i++) {
      var l = lines[i], k = l && keyOf(l.s, l.t);
      if (k) audioFor(k);
    }
  }

  global.Voice = {
    load: load, playLine: playLine, prepare: prepare, stop: stop,
    // 現在の台詞の再生位置だけを返す。読み込み中・消音・未収録の場合は字幕側で進める。
    position: function (line) {
      if (!line || !cur || !curKey || curKey !== keyOf(line.s, line.t) || cur.readyState < 2) return null;
      return cur.ended ? 1 : cur.duration > 0 ? cur.currentTime / cur.duration : null;
    },
    isPlaying: function () { return !!(cur && !cur.paused && !cur.ended); },
    setOff: function (off) { try { localStorage.setItem(OFF_KEY, off ? "1" : "0"); } catch (e) {} if (off) stop(); },
    getVolume: function () { return level; },
    setVolume: function (v) {
      level = Math.max(0, Math.min(1, +v || 0));
      try { localStorage.setItem(LEVEL_KEY, String(level)); } catch (e) {}
      if (cur) { if (global.Sfx && Sfx.setElementVolume) Sfx.setElementVolume(cur, VOL * level); else cur.volume = VOL * level; }
    },
    isOff: isOff, preferenceOff: preferenceOff,
    _debug: function () { return { loaded: !!man, count: man ? Object.keys(man.lines || {}).length : 0, curKey: curKey }; }
  };
  load();
})(typeof window !== "undefined" ? window : this);
