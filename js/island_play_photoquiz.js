// =========================================================================
// island_play_photoquiz.js — 島あそび「この景色はどこ？」（写真の場所あて）
// =========================================================================
// 行ける場所の写真を1枚大きく出し、①島の全体図で「どのエリア？」→ ②エリアの詳細地図で「どの場所？」。
// 1日5問（その日はじめて開いた時に日付の種で決めて保存＝同じ日は何度開いても同じ問題）。
// 返りは記録（連続正解・最高記録・当てた場所）と称号の文字だけ。コイン・レースの数値には触れない。音は鳴らさない。
// 保存：IslandPlay.data("photoquiz") = { day, qs:[spotId], ans:[{r:0|1|2, h:0|1}], streak, best, found:{id:1},
//        perfect, titles:[文字], finDay, plays }
// =========================================================================
(function () {
  "use strict";
  if (typeof IslandPlay === "undefined") return;

  const ID = "photoquiz";
  const PER_DAY = 5;
  const MAP_IMG = "images/konron/island_map.webp?v=20260727a";
  const TITLES = [
    { n: 1,  t: "島の地図読み" },
    { n: 3,  t: "霧の道しるべ" },
    { n: 10, t: "崑崙島の生き字引" }
  ];
  const FOUND_TITLE = { n: 20, t: "景色の目利き" };

  // ── CSS（§ → ipphotoquiz-）────────────────────────────────────────────
  const MINCHO = `"Yu Mincho","YuMincho","Hiragino Mincho ProN","Hiragino Mincho Pro","HG明朝E","MS PMincho",serif`;
  IslandPlay.style(ID, `
.§wrap { max-width: 520px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; padding-bottom: 24px; }
.§top { display: flex; align-items: center; gap: 10px; font-size: 12px; color: #6a5a40; }
.§no { font-family: ${MINCHO}; font-size: 15px; font-weight: 700; color: #2a3a40; letter-spacing: .04em; }
.§dots { display: flex; gap: 5px; flex: 1; }
.§dots i { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 12px; font-weight: 700;
  background: #fff; border: 1.5px solid #d8cdb6; color: #b0a184; }
.§dots i.cur { border-color: #2a3a40; color: #2a3a40; box-shadow: 0 0 0 3px rgba(42,58,64,.12); }
.§dots i.r2 { background: #3f9a6a; border-color: #3f9a6a; color: #fff; }
.§dots i.r1 { background: #e3b04a; border-color: #e3b04a; color: #fff; }
.§dots i.r0 { background: #c9614e; border-color: #c9614e; color: #fff; }
.§streak { font-size: 12px; padding: 3px 9px; border-radius: 99px; background: #efe6d2; color: #6a5a40; white-space: nowrap; }
.§photo { position: relative; margin: 0 -14px; overflow: hidden; background: #1a2428; aspect-ratio: 16 / 10; box-shadow: 0 6px 18px rgba(0,0,0,.18); transition: box-shadow .3s; }
.§photo img { display: block; width: 100%; height: 100%; object-fit: cover; animation: §zoomin 6s ease-out both; }
.§photo.ok { box-shadow: 0 0 0 4px #3f9a6a inset, 0 6px 18px rgba(0,0,0,.18); }
.§photo.ng { box-shadow: 0 0 0 4px #c9614e inset, 0 6px 18px rgba(0,0,0,.18); }
.§cap { position: absolute; left: 0; right: 0; bottom: 0; padding: 26px 14px 10px; background: linear-gradient(transparent, rgba(8,14,16,.72));
  color: #fff; font-family: ${MINCHO}; font-size: 18px; font-weight: 700; letter-spacing: .08em; text-shadow: 0 1px 4px rgba(0,0,0,.5); }
.§cap small { display: block; font-family: inherit; font-size: 12px; font-weight: 400; opacity: .85; letter-spacing: .02em; margin-bottom: 2px; }
.§seen { position: absolute; top: 10px; left: 10px; font-size: 12px; padding: 3px 9px; border-radius: 99px; background: rgba(247,243,234,.92); color: #6a5a40; }
.§stamp { position: absolute; top: 50%; left: 50%; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%; display: grid; place-items: center;
  font-family: ${MINCHO}; font-size: 64px; font-weight: 700; color: #fff; pointer-events: none; opacity: 0; }
.§stamp.ok { background: rgba(63,154,106,.86); animation: §stamp .55s cubic-bezier(.2,1.6,.4,1) both; }
.§stamp.half { background: rgba(227,176,74,.9); animation: §stamp .55s cubic-bezier(.2,1.6,.4,1) both; }
.§stamp.ng { background: rgba(201,97,78,.86); animation: §stamp .55s cubic-bezier(.2,1.6,.4,1) both; }
.§mimi { display: flex; gap: 8px; align-items: flex-start; font-size: 13px; line-height: 1.6; }
.§mimi b { flex: none; font-size: 12px; padding: 2px 8px; border-radius: 99px; background: #e98fb0; color: #fff; margin-top: 1px; }
.§mimi span { background: #fff; border: 1px solid #eadfca; border-radius: 4px 14px 14px 14px; padding: 6px 11px; color: #2a3a40; }
.§hintrow { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.§hintbtn { min-height: 36px; padding: 6px 14px; border-radius: 99px; border: 1px dashed #b9a57c; background: transparent; color: #6a5a40; font-size: 13px; cursor: pointer; }
.§hintbtn[disabled] { display: none; }
.§chip { font-size: 12.5px; padding: 5px 11px; border-radius: 99px; background: #fff; border: 1px solid #eadfca; color: #2a3a40; animation: §fade .3s ease both; }
.§chip em { font-style: normal; color: #9a8a6a; margin-right: 5px; }
.§step { background: #fff; border: 1px solid #eadfca; border-radius: 16px; padding: 12px; animation: §fade .35s ease both; }
.§steph { display: flex; align-items: center; gap: 8px; font-family: ${MINCHO}; font-size: 16px; font-weight: 700; color: #2a3a40; margin-bottom: 10px; }
.§steph small { font-family: system-ui, sans-serif; font-size: 12px; font-weight: 400; color: #9a8a6a; margin-left: auto; }
.§stepn { width: 24px; height: 24px; border-radius: 50%; background: #2a3a40; color: #f7f3ea; display: grid; place-items: center; font-family: system-ui, sans-serif; font-size: 13px; }
.§scroll { overflow-x: auto; border-radius: 12px; -webkit-overflow-scrolling: touch; }
.§map { position: relative; border-radius: 12px; overflow: hidden; background: #c9d6d2; user-select: none; -webkit-user-select: none; touch-action: manipulation; }
.§map > img { display: block; width: 100%; height: auto; pointer-events: none; }
.§map.shake { animation: §shake .35s ease; }
.§pin { position: absolute; width: 0; height: 0; }
.§pin button { position: absolute; left: -24px; top: -24px; width: 48px; height: 48px; min-width: 0; min-height: 0; margin: 0; padding: 0; border: 0 !important; border-radius: 50%; background: none !important; box-shadow: none !important; -webkit-appearance: none; appearance: none; cursor: pointer; z-index: 1; }
.§pin button i { position: absolute; left: 6px; top: 6px; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 17px;
  background: rgba(255,255,255,.95); border: 3px solid var(--c, #2a3a40); box-shadow: 0 3px 8px rgba(0,0,0,.35); transition: transform .15s; }
.§pin button:active i { transform: scale(.92); }
.§pin label { position: absolute; top: 21px; left: 50%; transform: translateX(-50%); white-space: nowrap; font-size: 12px; font-weight: 700; color: #fff;
  background: rgba(14,26,32,.78); padding: 1px 7px; border-radius: 99px; pointer-events: none; z-index: 3; }
.§pin.ok button i { background: #3f9a6a; border-color: #fff; animation: §pop .45s cubic-bezier(.2,1.6,.4,1) both; }
.§pin.ng button i { background: #c9614e; border-color: #fff; animation: §shake .4s ease; }
.§pin.glow button i, .§dot.glow i { animation: §glow 1s ease-in-out infinite; border-color: #ffd36a; }
.§pin.dim { opacity: .45; }
.§dot { position: absolute; width: 0; height: 0; z-index: 2; pointer-events: none; }
.§dot i { position: absolute; left: -12px; top: -12px; width: 24px; height: 24px; border-radius: 50%; background: rgba(255,255,255,.95); border: 3px solid #2a3a40;
  box-shadow: 0 2px 6px rgba(0,0,0,.4); font-style: normal; }
.§dot.sel i { border-color: #e98fb0; transform: scale(1.15); }
.§dot.ok i { background: #3f9a6a; border-color: #fff; animation: §pop .45s cubic-bezier(.2,1.6,.4,1) both; }
.§dot.ng i { background: #c9614e; border-color: #fff; animation: §shake .4s ease; }
.§dot.glow i { background: #ffd36a; left: -15px; top: -15px; width: 30px; height: 30px; }
.§dot label { position: absolute; top: 18px; left: 50%; transform: translateX(-50%); white-space: nowrap; font-size: 12px; font-weight: 700; color: #fff;
  background: rgba(14,26,32,.82); padding: 1px 8px; border-radius: 99px; }
.§zoom { aspect-ratio: 16 / 10; background-size: 380%; background-repeat: no-repeat; border-radius: 12px; }
.§choices { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
.§choices button { min-height: 48px; padding: 8px 10px; border-radius: 12px; border: 1.5px solid #d8cdb6; background: #fbf8f1; color: #2a3a40; font-size: 13px; font-weight: 700; cursor: pointer; line-height: 1.35; }
.§choices button.ok { background: #3f9a6a; border-color: #3f9a6a; color: #fff; animation: §pop .4s ease both; }
.§choices button.ng { background: #c9614e; border-color: #c9614e; color: #fff; animation: §shake .4s ease; }
.§choices button.glow { border-color: #e3b04a; box-shadow: 0 0 0 3px rgba(227,176,74,.45); }
.§tip { font-size: 12px; color: #9a8a6a; margin-top: 8px; text-align: center; }
.§reveal { border-radius: 16px; padding: 14px; background: #fff; border: 1px solid #eadfca; border-top: 5px solid #3f9a6a; animation: §rise .4s ease both; }
.§reveal.r1 { border-top-color: #e3b04a; }
.§reveal.r0 { border-top-color: #c9614e; }
.§verdict { font-size: 13px; font-weight: 700; color: #3f9a6a; margin-bottom: 10px; }
.§reveal.r1 .§verdict { color: #b07f1c; }
.§reveal.r0 .§verdict { color: #c9614e; }
.§revk { font-size: 12px; color: #9a8a6a; margin-top: 12px; }
.§revk .gi { color: #7a6a4a; }
.§pin button i { color: var(--c, #2a3a40); }
.§cg { display: inline-grid; place-items: center; width: 17px; height: 17px; margin-right: 3px; border-radius: 50%; background: var(--c); color: #fff; vertical-align: -4px; }
.§cg .gi { width: 11px; height: 11px; vertical-align: 0; color: #fff; }
.§revn { font-family: ${MINCHO}; font-size: 21px; font-weight: 700; color: #2a3a40; margin: 2px 0 6px; letter-spacing: .03em; line-height: 1.35; }
.§revl { font-family: ${MINCHO}; font-size: 13.5px; line-height: 1.8; color: #3d4a4f; margin: 0; }
.§btns { display: flex; gap: 8px; margin-top: 14px; }
.§btns button { flex: 1; min-height: 46px; border-radius: 99px; font-size: 14px; font-weight: 700; cursor: pointer; }
.§go { border: 1.5px solid #2a3a40; background: transparent; color: #2a3a40; }
.§next { border: 0; background: #2a3a40; color: #f7f3ea; }
.§sum h2 { font-family: ${MINCHO}; font-size: 22px; margin: 4px 0 0; color: #2a3a40; letter-spacing: .05em; }
.§sum .§lead { font-size: 12.5px; color: #9a8a6a; margin: 2px 0 0; }
.§score { display: flex; align-items: baseline; gap: 6px; font-family: ${MINCHO}; margin-top: 6px; color: #2a3a40; }
.§score b { font-size: 44px; line-height: 1; }
.§score span { font-size: 16px; }
.§ribbon { margin-top: 10px; padding: 10px 14px; border-radius: 12px; background: linear-gradient(135deg, #2a3a40, #3f5a52); color: #f7e7c0; font-family: ${MINCHO}; font-size: 15px;
  letter-spacing: .05em; animation: §rise .5s ease both; }
.§ribbon small { display: block; font-size: 12px; opacity: .8; font-family: system-ui, sans-serif; letter-spacing: 0; }
.§thumbs { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 12px; }
.§thumb { position: relative; border-radius: 12px; overflow: hidden; background: #1a2428; border: 0; padding: 0; cursor: pointer; text-align: left; aspect-ratio: 4 / 3; }
.§thumb:first-child { grid-column: 1 / -1; aspect-ratio: 16 / 9; }
.§thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.§thumb span { position: absolute; left: 0; right: 0; bottom: 0; padding: 18px 8px 6px; background: linear-gradient(transparent, rgba(8,14,16,.8)); color: #fff; font-size: 12px; font-weight: 700; line-height: 1.35; }
.§thumb em { position: absolute; top: 6px; left: 6px; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 14px; font-weight: 700; color: #fff; }
.§thumb em.r2 { background: #3f9a6a; } .§thumb em.r1 { background: #e3b04a; } .§thumb em.r0 { background: #c9614e; }
.§stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 14px; }
.§stats div { background: #fff; border: 1px solid #eadfca; border-radius: 12px; padding: 8px 6px; text-align: center; font-size: 12px; color: #9a8a6a; }
.§stats b { display: block; font-family: ${MINCHO}; font-size: 20px; color: #2a3a40; }
.§titles { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.§titles span { font-size: 12px; padding: 4px 10px; border-radius: 99px; background: #efe6d2; color: #6a5a40; }
.§foot { font-size: 12px; color: #9a8a6a; text-align: center; margin-top: 16px; }
@keyframes §zoomin { from { transform: scale(1.08); } to { transform: scale(1); } }
@keyframes §stamp { 0% { opacity: 0; transform: scale(2.2); } 60% { opacity: 1; transform: scale(.92); } 100% { opacity: 1; transform: scale(1); } }
@keyframes §pop { 0% { transform: scale(1); } 45% { transform: scale(1.35); } 100% { transform: scale(1.1); } }
@keyframes §shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(3px); } }
@keyframes §glow { 0%,100% { box-shadow: 0 0 0 0 rgba(255,211,106,.95), 0 3px 8px rgba(0,0,0,.35); } 50% { box-shadow: 0 0 0 12px rgba(255,211,106,0), 0 3px 8px rgba(0,0,0,.35); } }
@keyframes §fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes §rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
/* シャッター（虹彩が開く）・ファインダー */
.§iris { position: absolute; inset: 0; z-index: 3; overflow: hidden; pointer-events: none; }
.§iris i { position: absolute; left: 50%; top: 50%; width: 0; aspect-ratio: 1; border-radius: 50%; transform: translate(-50%, -50%);
  box-shadow: 0 0 0 3px rgba(60,70,74,.9), 0 0 0 9px rgba(20,24,26,.96), 0 0 0 900px #0b0f11; animation: §iris .75s cubic-bezier(.6,0,.25,1) .2s forwards; }
.§iris::before { content: ""; position: absolute; inset: 0; background: repeating-conic-gradient(from 10deg at 50% 50%, rgba(255,255,255,.05) 0 2deg, transparent 2deg 60deg); animation: §blade .75s ease .2s forwards; }
.§flash { position: absolute; inset: 0; z-index: 4; background: #fff; opacity: 0; pointer-events: none; animation: §flash .5s ease-out .9s; }
.§vf { position: absolute; inset: 10px; z-index: 2; pointer-events: none; opacity: 0; animation: §fade .4s ease 1.05s forwards;
  background: linear-gradient(#fff,#fff) 0 0/18px 2px, linear-gradient(#fff,#fff) 0 0/2px 18px, linear-gradient(#fff,#fff) 100% 0/18px 2px, linear-gradient(#fff,#fff) 100% 0/2px 18px,
    linear-gradient(#fff,#fff) 0 100%/18px 2px, linear-gradient(#fff,#fff) 0 100%/2px 18px, linear-gradient(#fff,#fff) 100% 100%/18px 2px, linear-gradient(#fff,#fff) 100% 100%/2px 18px; background-repeat: no-repeat; filter: drop-shadow(0 1px 2px rgba(0,0,0,.5)); }
.§shot { position: absolute; top: 10px; right: 12px; z-index: 2; font: 700 12px ui-monospace, Menlo, monospace; color: #fff; letter-spacing: .1em; text-shadow: 0 1px 3px rgba(0,0,0,.7); opacity: 0; animation: §fade .4s ease 1.05s forwards; }
.§shot::before { content: ""; display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #ff5a4a; margin-right: 5px; vertical-align: 0; animation: §blink 1.2s steps(2) infinite; }
/* 連続正解の炎 */
.§fire { position: relative; display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px 3px 8px; border-radius: 99px; background: #efe6d2; color: #6a5a40; font-size: 12px; white-space: nowrap; }
.§fire b { font: 700 16px ${MINCHO}; color: #2a3a40; }
.§flame { position: relative; width: 14px; height: 14px; margin: 2px 2px 0; border-radius: 50% 0 50% 50%; transform: rotate(-45deg); background: radial-gradient(circle at 60% 40%, #fff2b0, #ffb340 45%, #e2502c 80%); box-shadow: 0 0 8px rgba(255,140,40,.7); animation: §flick .5s ease-in-out infinite alternate; }
.§fire.cold .§flame { background: radial-gradient(circle at 60% 40%, #d8cfbf, #a99e88); box-shadow: none; animation: none; }
.§fire.hot { background: linear-gradient(90deg, #3a1a10, #6a2a14); color: #ffd9a0; box-shadow: 0 0 0 2px rgba(255,160,60,.35), 0 0 14px rgba(255,120,40,.45); }
.§fire.hot b { color: #ffe7b0; }
.§fire.hot .§flame { width: 18px; height: 18px; }
.§fire.bump { animation: §bump .6s cubic-bezier(.2,1.6,.4,1); }
.§spark { position: absolute; left: 14px; top: 50%; font-size: 12px; color: #ffcf4a; pointer-events: none; text-shadow: 0 0 6px rgba(255,190,60,.9); animation: §spark .9s ease-out forwards; }
/* 刺さるピンと寄る地図 */
.§zw { position: relative; overflow: hidden; border-radius: 12px; }
.§zw > .§map, .§scroll > .§map { transition: transform .9s cubic-bezier(.5,0,.2,1); }
.§zw.zoom > .§map { transform: scale(2.3); }
.§scroll.zoom { overflow: hidden; }
.§scroll.zoom > .§map { transform: scale(1.7); }
.§needle { position: absolute; left: -14px; top: -44px; width: 28px; height: 44px; z-index: 4; pointer-events: none; transform-origin: 50% 100%; animation: §stick .55s cubic-bezier(.5,0,.6,1.4) both; filter: drop-shadow(2px 4px 2px rgba(0,0,0,.4)); }
.§ripple { position: absolute; left: -22px; top: -22px; width: 44px; height: 44px; border-radius: 50%; border: 3px solid #fff; z-index: 3; pointer-events: none; opacity: 0; animation: §ripple .9s ease-out .4s; }
/* 結果のスライドショー */
.§show { position: relative; aspect-ratio: 4 / 3.3; margin: 4px 6px 6px; perspective: 1000px; cursor: pointer; }
.§slide { position: absolute; inset: 0; padding: 9px 9px 0; background: #fff; border-radius: 3px; box-shadow: 0 10px 24px rgba(0,0,0,.25); transform: rotate(var(--rot, 0deg)); transform-origin: 0% 100%; transition: transform .75s cubic-bezier(.5,0,.3,1), opacity .75s; }
.§slide img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; background: #1a2428; }
.§slide p { margin: 0; padding: 8px 4px; display: flex; align-items: center; gap: 8px; font: 700 15px ${MINCHO}; color: #2a3a40; }
.§slide p small { margin-left: auto; font: 12px system-ui, sans-serif; color: #9a8a6a; }
.§slide em { position: absolute; top: 18px; right: 18px; width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; font: 700 36px ${MINCHO}; font-style: normal; color: #fff; transform: rotate(-12deg); box-shadow: 0 3px 10px rgba(0,0,0,.35); }
.§slide em.r2 { background: rgba(63,154,106,.92); } .§slide em.r1 { background: rgba(227,176,74,.95); } .§slide em.r0 { background: rgba(201,97,78,.92); }
.§slide.out { transform: translate(-30%, -8%) rotateY(-75deg) rotateZ(-8deg); opacity: 0; pointer-events: none; }
.§slide.end { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 14px; background: linear-gradient(160deg, #2a3a40, #1a2a30); color: #f7e7c0; }
.§slide.end .§mosaic { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; width: 100%; }
.§slide.end .§mosaic img { aspect-ratio: 3 / 4; border-radius: 3px; opacity: 0; }
.§slide.end.on .§mosaic img { animation: §rise .5s ease both; }
.§slide.end:not(.on) b, .§slide.end:not(.on) span { opacity: 0; }
.§slide.end.on b { animation: §bump .6s ease .45s both; }
.§slide.end b { font: 700 52px/1 ${MINCHO}; color: #ffe7b0; margin-top: 10px; }
.§slide.end span { font-size: 13px; opacity: .85; }
.§replay { align-self: center; min-height: 36px; padding: 6px 16px; border-radius: 99px; border: 1px solid #b9a57c; background: transparent; color: #6a5a40; font-size: 13px; cursor: pointer; }
@keyframes §iris { to { width: 130%; box-shadow: 0 0 0 3px rgba(60,70,74,0), 0 0 0 9px rgba(20,24,26,0), 0 0 0 900px rgba(11,15,17,0); } }
@keyframes §blade { to { transform: rotate(80deg) scale(1.6); opacity: 0; } }
@keyframes §flash { 0% { opacity: .85; } 100% { opacity: 0; } }
@keyframes §blink { 50% { opacity: 0; } }
@keyframes §flick { from { transform: rotate(-45deg) scale(1); } to { transform: rotate(-40deg) scale(1.12, .95); } }
@keyframes §bump { 0% { transform: scale(1); } 40% { transform: scale(1.35); } 100% { transform: scale(1); } }
@keyframes §spark { 0% { opacity: 1; transform: translate(0, -50%) scale(.6); } 100% { opacity: 0; transform: translate(var(--sx), var(--sy)) scale(1.3) rotate(140deg); } }
@keyframes §stick { 0% { opacity: 0; transform: translateY(-70px) rotate(-25deg) scale(1.5); } 70% { opacity: 1; transform: translateY(3px) rotate(4deg) scale(1, .9); } 100% { opacity: 1; transform: none; } }
@keyframes §ripple { 0% { opacity: .9; transform: scale(.4); } 100% { opacity: 0; transform: scale(2.4); } }
@media (prefers-reduced-motion: reduce) {
  .§slide.end .§mosaic img, .§slide.end b, .§slide.end span { opacity: 1 !important; }
  .§wrap *, .§sum *, .§fire, .§fire * { animation: none !important; transition: none !important; }
  .§iris, .§flash { display: none; }
  .§vf, .§shot, .§needle { opacity: 1; }
}
`.replace(/§/g, "ipphotoquiz-"));

  const C = "ipphotoquiz-";
  const RM = () => { try { return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
  const NEEDLE = `<svg class="${C}needle" viewBox="0 0 28 44" aria-hidden="true"><line x1="14" y1="18" x2="14" y2="43" stroke="#8a9296" stroke-width="2.4" stroke-linecap="round"/>` +
    `<circle cx="14" cy="11" r="10" fill="#e2453a" stroke="#fff" stroke-width="2"/><circle cx="10.5" cy="7.5" r="3" fill="rgba(255,255,255,.7)"/></svg><span class="${C}ripple"></span>`;
  function fireHtml(n) { return `<span class="${C}fire${n <= 0 ? " cold" : n >= 3 ? " hot" : ""}"><span class="${C}flame"></span>連続<b>${n}</b></span>`; }
  function bumpFire(n) {
    const f = sh && sh.body.querySelector(`.${C}fire`); if (!f) return;
    f.outerHTML = fireHtml(n);
    const g = sh.body.querySelector(`.${C}fire`); if (!g || n <= 0 || RM()) return;
    void g.offsetWidth; g.classList.add("bump");
    for (let i = 0; i < (n >= 3 ? 8 : 5); i++) {
      const a = (i / 8) * Math.PI * 2, sp = document.createElement("span");
      sp.className = `${C}spark`; sp.textContent = "✦";
      sp.style.setProperty("--sx", Math.round(Math.cos(a) * 30) + "px"); sp.style.setProperty("--sy", Math.round(Math.sin(a) * 22 - 12) + "px");
      g.appendChild(sp); setTimeout(() => sp.remove(), 950);
    }
  }
  // 正解の点にピンを刺し、その場所へ地図を寄せる
  function stickPin(host, wrap, xPct, yPct) {
    try {
      host.insertAdjacentHTML("beforeend", NEEDLE);
      if (!wrap || RM()) return;
      const m = wrap.querySelector(`.${C}map`); if (!m) return;
      m.style.transformOrigin = xPct + "% " + yPct + "%";
      setTimeout(() => wrap.classList.add("zoom"), 380);
    } catch (e) {}
  }

  // ── 小道具 ─────────────────────────────────────────────────────────────
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function D() {
    const d = IslandPlay.data(ID);
    if (!Array.isArray(d.qs)) d.qs = [];
    if (!Array.isArray(d.ans)) d.ans = [];
    if (!d.found || typeof d.found !== "object") d.found = {};
    if (!Array.isArray(d.titles)) d.titles = [];
    d.streak = d.streak | 0; d.best = d.best | 0; d.perfect = d.perfect | 0; d.plays = d.plays | 0;
    return d;
  }
  function areaOf(id) { try { return KONRON_AREAS.find(a => a.spots.indexOf(id) >= 0) || null; } catch (e) { return null; } }
  function seenMap() { try { return ((state.player || {}).kurashi || {}).spotsSeen || {}; } catch (e) { return {}; } }
  function okSpot(id) {
    const s = KONRON_SPOTS[id];
    if (!s || !s.photo || s.cat === "okuchi") return false;
    const a = areaOf(id); if (!a || a.id === "okuchi") return false;
    try { return !!IslandPlay.open(id); } catch (e) { return false; }
  }
  function pool() { try { return Object.keys(KONRON_SPOTS).filter(okSpot); } catch (e) { return []; } }
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function detailOf(areaId) { try { return (typeof KM_AREA_DETAIL !== "undefined" && KM_AREA_DETAIL[areaId]) || null; } catch (e) { return null; } }
  function catName(s) { const c = (typeof KM_CATS !== "undefined" && KM_CATS[s.cat]) || null; return c ? c.name : "—"; }
  // 記号は gi() の線アイコン（KM_CATS.ic・KONRON_AREAS.g は gi の名前）
  const G = n => (typeof gi === "function" && n) ? gi(n) : "";
  const areaG = a => (typeof kmAreaGi === "function") ? kmAreaGi(a) : (a ? a.ic : "");
  const catG = s => { const c = (typeof KM_CATS !== "undefined" && s && KM_CATS[s.cat]) || null; return c ? `<span class="${C}cg" style="--c:${c.color}">${G(c.ic)}</span>` : ""; };

  // その日の5問：はじめて開いた時に日付の種で決めて保存する（行ったことのある場所は重め・同じエリアは2問まで）
  function ensureDay() {
    const d = D(), day = IslandPlay.dayKey();
    const valid = d.day === day && d.qs.length && d.qs.every(id => KONRON_SPOTS[id] && KONRON_SPOTS[id].photo);
    if (valid) return d;
    const p = pool(), seen = seenMap(), r = rng(day * 2654435761 + 97), picks = [], perArea = {};
    const n = Math.min(PER_DAY, p.length);
    const rest = p.slice();
    while (picks.length < n && rest.length) {
      const w = rest.map(id => { const a = areaOf(id); return (seen[id] ? 3 : 1) * ((perArea[a && a.id] || 0) >= 2 ? 0.08 : 1); });
      let sum = w.reduce((x, y) => x + y, 0), t = r() * sum, k = 0;
      for (; k < rest.length - 1; k++) { t -= w[k]; if (t <= 0) break; }
      const id = rest.splice(k, 1)[0], a = areaOf(id);
      perArea[a && a.id] = (perArea[a && a.id] || 0) + 1;
      picks.push(id);
    }
    d.day = day; d.qs = picks; d.ans = [];
    IslandPlay.save();
    return d;
  }
  function todayState() {
    const d = D(), day = IslandPlay.dayKey();
    if (d.day !== day || !d.qs.length) return { started: false, done: false, ok: 0, n: PER_DAY, at: 0 };
    const ok = d.ans.filter(a => a && a.r === 2).length;
    return { started: d.ans.length > 0, done: d.ans.length >= d.qs.length, ok: ok, n: d.qs.length, at: d.ans.length };
  }

  const MIMI_ASK = ["この景色……どこかで見た気がしますっ！", "うーん、どこでしょう？ 見覚えがあるような……", "きれいです……！ ここ、どこなんでしょう？", "この空気、覚えがある気がしますっ！", "わあ……ここ、行ってみたいです！ どこですか？"];
  const MIMI_SEEN = ["あっ、ここ、わたし行ったことありますっ！ たぶん……！", "見たことあります！ ええと、どこでしたっけ……？"];
  const MIMI_OK = ["当たりですっ！ 覚えてました！", "やりましたっ！", "えへへ、合ってましたっ！"];
  const MIMI_HALF = ["エリアは合ってたのに……！ 惜しいですっ！", "あれ、そっちの点だったんですか……！"];
  const MIMI_NG = ["えっ、そっちだったんですか……！", "うう、全然ちがう方を押してましたっ……"];
  function pickLine(arr, salt) { return arr[Math.abs((IslandPlay.dayKey() + salt * 7) | 0) % arr.length]; }

  // ── 画面 ───────────────────────────────────────────────────────────────
  let sh = null;
  function alive() { return sh && sh.el && sh.el.isConnected; }
  function later(fn, ms) { setTimeout(() => { if (alive()) try { fn(); } catch (e) { console.warn("photoquiz", e); } }, ms); }

  function openSheet() {
    sh = IslandPlay.sheet((typeof kmPlayTitle === "function") ? kmPlayTitle(ID, "この景色はどこ？") : "この景色はどこ？");
    try { ensureDay(); render(); } catch (e) { console.warn("photoquiz", e); sh.body.innerHTML = `<p class="${C}foot">いまは開けませんでした。</p>`; }
  }
  function render() {
    const d = D();
    if (!d.qs.length) { sh.body.innerHTML = `<div class="${C}wrap"><p class="${C}foot">写真のある、行ける場所がまだありません。島を歩いてみてください。</p></div>`; return; }
    if (d.ans.length >= d.qs.length) renderSummary(false); else renderQ(d.ans.length);
    try { sh.body.scrollTop = 0; } catch (e) {}
  }

  function dotsHtml(d, cur) {
    return d.qs.map((_, i) => {
      const a = d.ans[i];
      const cls = a ? "r" + a.r : (i === cur ? "cur" : "");
      const tx = a ? (a.r === 2 ? "◯" : a.r === 1 ? "△" : "×") : (i + 1);
      return `<i class="${cls}">${tx}</i>`;
    }).join("");
  }

  function renderQ(i) {
    const d = D(), id = d.qs[i], s = KONRON_SPOTS[id], area = areaOf(id);
    if (!s || !area) { d.ans[i] = { r: 0, h: 0 }; IslandPlay.save(); render(); return; }
    const seen = !!seenMap()[id];
    const q = { i: i, id: id, s: s, area: area, hint: false, done: false };
    sh.body.innerHTML = `
      <div class="${C}wrap">
        <div class="${C}top"><span class="${C}no">第${i + 1}問</span><span class="${C}dots">${dotsHtml(d, i)}</span>${fireHtml(d.streak)}</div>
        <figure class="${C}photo" style="margin-top:0;margin-bottom:0">
          <img src="${esc(s.photo)}" alt="この景色はどこ？" decoding="async">
          ${seen ? `<span class="${C}seen">${G("footprints")} 行ったことのある場所</span>` : ""}
          <div class="${C}vf"></div><span class="${C}shot">SHOT ${i + 1}/${d.qs.length}</span>
          <div class="${C}stamp"></div>
          ${RM() ? "" : `<div class="${C}iris"><i></i></div><div class="${C}flash"></div>`}
          <figcaption class="${C}cap"><small>崑崙島のどこかで撮った一枚</small>この景色は、どこ？</figcaption>
        </figure>
        <div class="${C}mimi"><b>ミミ</b><span>${esc(seen ? pickLine(MIMI_SEEN, i) : pickLine(MIMI_ASK, i))}</span></div>
        <div class="${C}hintrow"><button class="${C}hintbtn">${G("lightbulb")} ヒントを見る</button></div>
        <div class="${C}stage"></div>
      </div>`;
    const img = sh.body.querySelector(`.${C}photo img`);
    img.onerror = () => { if (s.gourmet && img.src.indexOf(s.gourmet) < 0) img.src = s.gourmet; };
    const hb = sh.body.querySelector(`.${C}hintbtn`);
    hb.onclick = () => {
      q.hint = true; hb.disabled = true;
      const row = sh.body.querySelector(`.${C}hintrow`);
      const t = (s.time && s.time !== "—") ? s.time : "いつでも";
      row.insertAdjacentHTML("beforeend", `<span class="${C}chip"><em>見頃</em>${esc(t)}</span><span class="${C}chip"><em>分類</em>${esc(catName(s))}</span>`);
    };
    stepArea(q);
  }

  function stage() { return sh.body.querySelector(`.${C}stage`); }
  function setMimi(t) { const m = sh.body.querySelector(`.${C}mimi span`); if (m) m.textContent = t; }
  function stamp(kind) {
    const st = sh.body.querySelector(`.${C}stamp`), ph = sh.body.querySelector(`.${C}photo`);
    if (st) { st.className = `${C}stamp ${kind}`; st.textContent = kind === "ok" ? "◯" : kind === "half" ? "△" : "×"; }
    if (ph) ph.classList.add(kind === "ok" ? "ok" : "ng");
  }

  // ① どのエリア？（島の全体図・エリアのピン）
  // 全体図は島のまわりの海を少し切り落として大きく見せる（ピンの位置は切り抜きに合わせて換算）
  const CROP = { x0: 6, x1: 94, y0: 20, y1: 96 };
  const SHORT = { city: "港町", falls: "ルミナ瀑布", race: "レース場", sanctum: "竜舎林", onsen: "温泉郷", cliff: "崖線", beach: "南岸ビーチ", fishing: "ホシウオ村" };
  function islandMapHtml(areas) {
    const W = CROP.x1 - CROP.x0, H = CROP.y1 - CROP.y0;
    const ar = (W * 4096 / (H * 2751)).toFixed(3);
    const px = v => ((v - CROP.x0) / W * 100).toFixed(2), py = v => ((v - CROP.y0) / H * 100).toFixed(2);
    return `<div class="${C}map ${C}island" style="aspect-ratio:${ar}"><img src="${MAP_IMG}" alt="崑崙島の全体図" width="4096" height="2751" decoding="async" ` +
      `style="position:absolute;max-width:none;width:${(10000 / W).toFixed(2)}%;left:${(-CROP.x0 / W * 100).toFixed(2)}%;top:${(-CROP.y0 / H * 100).toFixed(2)}%">` +
      areas.map(a => `<div class="${C}pin" data-a="${a.id}" style="left:${px(a.mx)}%;top:${py(a.my)}%;--c:${a.color}"><button aria-label="${esc(a.name)}"><i>${areaG(a)}</i></button><label>${esc(SHORT[a.id] || a.name)}</label></div>`).join("") +
      `</div>`;
  }
  function stepArea(q) {
    const areas = KONRON_AREAS.filter(a => a.id !== "okuchi");
    stage().innerHTML = `<div class="${C}step"><div class="${C}steph"><span class="${C}stepn">1</span>どのエリア？<small>島の地図のピンを押す</small></div><div class="${C}zw">${islandMapHtml(areas)}</div></div>`;
    stage().querySelectorAll(`.${C}pin`).forEach(p => {
      p.querySelector("button").onclick = () => {
        if (q.done) return; q.done = true;
        const aid = p.getAttribute("data-a");
        if (aid === q.area.id) {
          p.classList.add("ok");
          stage().querySelectorAll(`.${C}pin`).forEach(x => { if (x !== p) x.classList.add("dim"); });
          setMimi("このあたりですっ！ じゃあ、どの場所でしょう……？");
          stickPin(p, stage().querySelector(`.${C}zw`), parseFloat(p.style.left), parseFloat(p.style.top));
          later(() => { q.done = false; stepSpot(q); }, RM() ? 650 : 1450);
        } else {
          p.classList.add("ng");
          const ok = stage().querySelector(`.${C}pin[data-a="${q.area.id}"]`); if (ok) ok.classList.add("glow");
          stage().querySelectorAll(`.${C}pin`).forEach(x => { if (x !== p && x !== ok) x.classList.add("dim"); });
          stamp("ng"); setMimi(pickLine(MIMI_NG, q.i));
          answer(q, 0);
          later(() => reveal(q, 0), 1500);
        }
      };
    });
  }

  // ② どの場所？（エリアの詳細地図の点。点の無い場所・地図の無いエリアは名前の選択肢）
  function candidates(q) {
    return q.area.spots.filter(id => {
      const s = KONRON_SPOTS[id]; if (!s) return false;
      try { return IslandPlay.open(id); } catch (e) { return false; }
    });
  }
  function stepSpot(q) {
    const det = detailOf(q.area.id), cands = candidates(q);
    const onMap = det && det.pos && det.pos[q.id];
    const head = `<div class="${C}steph"><span class="${C}stepn">2</span>どの場所？<small>${esc(q.area.name)}</small></div>`;
    if (cands.length <= 1) { stage().innerHTML = `<div class="${C}step">${head}<p class="${C}tip">このエリアで行ける場所は、ここだけ！</p></div>`; later(() => finish(q, 2), 500); return; }
    if (onMap) {
      const dots = cands.filter(id => det.pos[id]);
      const dense = dots.length > 9;
      stage().innerHTML = `<div class="${C}step">${head}
        <div class="${C}scroll"><div class="${C}map ${C}detail" style="${dense ? "width:170%" : ""}"><img src="${esc(det.img)}" alt="${esc(q.area.name)}の地図" width="1600" height="1000" decoding="async">` +
        dots.map(id => `<div class="${C}dot" data-s="${id}" style="left:${det.pos[id][0]}%;top:${det.pos[id][1]}%"><i></i></div>`).join("") +
        `</div></div><p class="${C}tip">${dense ? "地図は横に動かせます。" : ""}写真の場所だと思う点を押してください</p></div>`;
      const sc = stage().querySelector(`.${C}scroll`);
      if (dense && sc) later(() => { sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2; }, 0);
      const map = stage().querySelector(`.${C}detail`);
      map.addEventListener("click", ev => {
        if (q.done) return;
        const rc = map.getBoundingClientRect();
        let best = null, bd = 1e9;
        dots.forEach(id => {
          const dx = rc.left + rc.width * det.pos[id][0] / 100 - ev.clientX, dy = rc.top + rc.height * det.pos[id][1] / 100 - ev.clientY;
          const dd = Math.sqrt(dx * dx + dy * dy); if (dd < bd) { bd = dd; best = id; }
        });
        if (!best || bd > 46) { map.classList.remove("shake"); void map.offsetWidth; map.classList.add("shake"); return; }
        q.done = true;
        const el = map.querySelector(`.${C}dot[data-s="${best}"]`);
        if (best === q.id) { el.classList.add("ok"); stickPin(el, sc, det.pos[best][0], det.pos[best][1]); later(() => finish(q, 2), RM() ? 600 : 1300); }
        else {
          el.classList.add("ng");
          const okd = map.querySelector(`.${C}dot[data-s="${q.id}"]`); if (okd) okd.classList.add("glow");
          later(() => finish(q, 1), 1000);
        }
      });
      return;
    }
    // 名前の選択肢（正解＋同じエリアの行ける場所から3つ・並びは問題ごとに固定）
    const r = rng(IslandPlay.dayKey() + q.i * 131);
    const others = cands.filter(id => id !== q.id).sort(() => r() - .5).slice(0, 3);
    const opts = others.concat([q.id]).sort(() => r() - .5);
    const zoom = det ? `<img src="${esc(det.img)}" alt="" style="display:block;width:100%;border-radius:12px" decoding="async">`
      : `<div class="${C}zoom" style="background-image:url('${MAP_IMG}');background-position:${q.area.mx}% ${q.area.my}%"></div>`;
    stage().innerHTML = `<div class="${C}step">${head}${zoom}<div class="${C}choices">` +
      opts.map(id => `<button data-s="${id}">${esc(KONRON_SPOTS[id].name)}</button>`).join("") + `</div></div>`;
    stage().querySelectorAll(`.${C}choices button`).forEach(b => {
      b.onclick = () => {
        if (q.done) return; q.done = true;
        const sid = b.getAttribute("data-s");
        if (sid === q.id) { b.classList.add("ok"); later(() => finish(q, 2), 600); }
        else {
          b.classList.add("ng");
          const ok = stage().querySelector(`.${C}choices button[data-s="${q.id}"]`); if (ok) ok.classList.add("glow");
          later(() => finish(q, 1), 1000);
        }
      };
    });
  }

  function finish(q, r) {
    stamp(r === 2 ? "ok" : "half");
    setMimi(r === 2 ? pickLine(MIMI_OK, q.i) : pickLine(MIMI_HALF, q.i));
    answer(q, r);
    later(() => reveal(q, r), r === 2 ? 450 : 200);
  }

  // 記録（その場で保存＝閉じても答え直しはできない）
  function answer(q, r) {
    const d = D();
    if (d.ans[q.i]) return;
    d.ans[q.i] = { r: r, h: q.hint ? 1 : 0 };
    if (r === 2) { d.streak += 1; d.found[q.id] = 1; } else d.streak = 0;
    if (d.streak > d.best) d.best = d.streak;
    if (d.ans.length >= d.qs.length && d.finDay !== d.day) {
      d.finDay = d.day; d.plays += 1;
      const all = d.ans.every(a => a && a.r === 2);
      d.lastNew = null;
      if (all) {
        d.perfect += 1;
        const t = TITLES.filter(x => d.perfect >= x.n).pop();
        if (t && d.titles.indexOf(t.t) < 0) { d.titles.push(t.t); d.lastNew = t.t; }
      }
      if (all && d.kikoDay !== d.day) {
        d.kikoDay = d.day;
        try { if (typeof IslandPlay.kiko === "function") { const last = KONRON_SPOTS[d.qs[d.qs.length - 1]] || {}; IslandPlay.kiko("quiz", { score: d.qs.length, streak: d.streak, spots: d.qs.map(id => (KONRON_SPOTS[id] || {}).name || ""), src: last.photo || "" }); } } catch (e) {}
      }
      const fc = Object.keys(d.found).length;
      if (fc >= FOUND_TITLE.n && d.titles.indexOf(FOUND_TITLE.t) < 0) { d.titles.push(FOUND_TITLE.t); d.lastNew = d.lastNew || FOUND_TITLE.t; }
    }
    IslandPlay.save();
  }

  function revealMap(q) {
    const det = detailOf(q.area.id);
    if (det && det.pos && det.pos[q.id]) {
      const p = det.pos[q.id];
      return `<div class="${C}map"><img src="${esc(det.img)}" alt="${esc(q.area.name)}の地図" width="1600" height="1000" decoding="async">` +
        `<div class="${C}dot glow" style="left:${p[0]}%;top:${p[1]}%"><i></i><label>${esc(q.s.name)}</label>${NEEDLE}</div></div>`;
    }
    return islandMapHtml([q.area]).replace(`${C}pin"`, `${C}pin glow"`);
  }
  function reveal(q, r) {
    const d = D(), last = q.i >= d.qs.length - 1;
    const verdict = r === 2 ? "◯ 正解！" + (q.hint ? "（ヒントあり）" : "") : r === 1 ? "△ エリアは正解。場所はここでした" : "× ざんねん。正解はここでした";
    const sp = stage(); if (!sp) return;
    sp.innerHTML = `<div class="${C}reveal r${r}">
      <div class="${C}verdict">${verdict}</div>
      ${revealMap(q)}
      <div class="${C}revk">${areaG(q.area)} ${esc(q.area.name)} ・ ${catG(q.s)}${esc(catName(q.s))}</div>
      <div class="${C}revn">${esc(q.s.name)}</div>
      <p class="${C}revl">${esc(q.s.line || "")}</p>
      <div class="${C}btns"><button class="${C}go">ここへ行く</button><button class="${C}next">${last ? "今日の結果へ" : "次の問題へ ▶"}</button></div>
    </div>`;
    const hb = sh.body.querySelector(`.${C}hintbtn`); if (hb) hb.disabled = true;
    const dots = sh.body.querySelector(`.${C}dots`); if (dots) dots.innerHTML = dotsHtml(d, -1);
    bumpFire(d.streak);
    sp.querySelector(`.${C}go`).onclick = () => go(q.id);
    sp.querySelector(`.${C}next`).onclick = () => { if (last) renderSummary(true); else render(); };
    later(() => { try { sp.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {} }, 60);
  }

  function go(id) {
    try { if (!IslandPlay.open(id)) { IslandPlay.toast("まだ行けない場所です"); return; } } catch (e) { return; }
    if (sh) sh.close();
    try { IslandPlay.goto(id); } catch (e) { console.warn("photoquiz goto", e); }
  }

  function renderSummary(fresh) {
    const d = D(), ok = d.ans.filter(a => a && a.r === 2).length, n = d.qs.length, all = ok === n;
    const fc = Object.keys(d.found).filter(id => KONRON_SPOTS[id]).length, pc = pool().length;
    const newT = fresh && d.lastNew ? d.lastNew : null;
    sh.body.innerHTML = `<div class="${C}wrap ${C}sum">
      <div><h2>今日の${n}問</h2><p class="${C}lead">日付が変わると、新しい${PER_DAY}枚が届きます</p></div>
      <div class="${C}show">
        <div class="${C}slide end"><div class="${C}mosaic">${d.qs.map((id, i) => `<img src="${esc((KONRON_SPOTS[id] || {}).photo || "")}" alt="" style="animation-delay:${i * 70}ms">`).join("")}</div><b>${ok} / ${n}</b><span>${all ? "全問正解！" : "今日の" + n + "枚"}</span></div>
        ${d.qs.slice().reverse().map((id, j) => { const i = n - 1 - j, s = KONRON_SPOTS[id] || {}, a = d.ans[i] || { r: 0 };
          return `<div class="${C}slide" data-i="${i}" style="--rot:${((i * 37) % 7) - 3}deg"><img src="${esc(s.photo || "")}" alt=""><em class="r${a.r}">${a.r === 2 ? "◯" : a.r === 1 ? "△" : "×"}</em><p>${esc(s.name || "")}<small>第${i + 1}問</small></p></div>`; }).join("")}
      </div>
      <button class="${C}replay">▶ もう一度めくる</button>
      <div class="${C}mimi"><b>ミミ</b><span>${esc(all ? "全部当たりましたっ！ 島の地図、だんだん頭に入ってきた気がします！" : ok >= Math.ceil(n / 2) ? "けっこう当たりましたっ！ 外れたところ、今度行ってみたいです！" : "うう……島って、思ってたより広いんですね。明日はもっと当てますっ！")}</span></div>
      ${newT ? `<div class="${C}ribbon"><small>称号を記録しました</small>「${esc(newT)}」</div>` : (all ? `<div class="${C}ribbon"><small>今日は全問正解</small>島の景色を、ちゃんと覚えています</div>` : "")}
      <div class="${C}thumbs">` +
      d.qs.map((id, i) => {
        const s = KONRON_SPOTS[id] || {}, a = d.ans[i] || { r: 0 };
        return `<button class="${C}thumb" data-s="${id}"><img src="${esc(s.photo || "")}" alt="" loading="lazy"><em class="r${a.r}">${a.r === 2 ? "◯" : a.r === 1 ? "△" : "×"}</em><span>${esc(s.name || "")}${a.h ? " " + G("lightbulb") : ""}</span></button>`;
      }).join("") +
      `</div>
      <div class="${C}stats"><div><b>${d.streak}</b>連続正解</div><div><b>${d.best}</b>最高記録</div><div><b>${fc}<small style="font-size:12px"> / ${pc}</small></b>当てた場所</div></div>
      ${d.titles.length ? `<div class="${C}titles">${d.titles.map(t => `<span>${G("tag")} ${esc(t)}</span>`).join("")}</div>` : ""}
      <p class="${C}foot">写真を押すと、その場所へ行けます</p>
    </div>`;
    sh.body.querySelectorAll(`.${C}thumb`).forEach(b => { b.onclick = () => go(b.getAttribute("data-s")); });
    try { sh.body.scrollTop = 0; } catch (e) {}
    playShow(!fresh);
  }

  // 結果のスライドショー：写真が1枚ずつめくれていき、最後に今日の結果
  let showTimer = null;
  function playShow(instant) {
    const box = sh && sh.body.querySelector(`.${C}show`); if (!box) return;
    const slides = Array.from(box.querySelectorAll(`.${C}slide[data-i]`)).sort((a, b) => a.getAttribute("data-i") - b.getAttribute("data-i"));
    clearTimeout(showTimer);
    slides.forEach(s => s.classList.remove("out"));
    const end = box.querySelector(`.${C}slide.end`);
    if (end) end.classList.remove("on");
    const finish = () => { clearTimeout(showTimer); slides.forEach(s => s.classList.add("out")); if (end) end.classList.add("on"); };
    if (instant || RM()) { finish(); }
    else {
      let k = 0;
      const step = () => { if (!alive() || !box.isConnected) return; if (k >= slides.length) return; slides[k++].classList.add("out"); if (k >= slides.length && end) end.classList.add("on"); showTimer = setTimeout(step, 1150); };
      showTimer = setTimeout(step, 1300);
    }
    box.onclick = finish;
    const rb = sh.body.querySelector(`.${C}replay`); if (rb) rb.onclick = () => playShow(false);
  }

  // ── 受け口 ─────────────────────────────────────────────────────────────
  IslandPlay.register({
    id: ID, order: 20,
    hub: () => {
      if (!pool().length) return null;
      const d = D(), t = todayState();
      let sub;
      if (t.done) sub = `今日 ${t.ok}/${t.n} 正解 ・ 最高連続 ${d.best}`;
      else if (t.started) sub = `今日の${t.n}問 ${t.at}/${t.n} まで ・ 連続 ${d.streak}`;
      else sub = d.best ? `今日の${PER_DAY}枚が届いています ・ 最高連続 ${d.best}` : `写真の場所を、島の地図で当てる`;
      return { ic: "📍", title: "この景色はどこ？", sub: sub, badge: t.started ? null : "NEW", open: openSheet };
    }
  });
})();
