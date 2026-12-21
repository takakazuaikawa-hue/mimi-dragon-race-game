// =========================================================================
// ui_sns.js — ミミのSNS「Pyogram」＝Instagram風に忠実（写真主体）。js/sns.js のデータを表示。
// =========================================================================
// 3セクション：🏠フィード（ストーリーズ＋写真フィード）／👤プロフィール（3カラムグリッド）／💬DM（ファンレター）。
// 日替わりで遊べる要素はInstagramの文法に載せ替え：
//   ・ストーリーズ … その日の島のお題と、島の人のひとこと。
//   ・フィード     … 日替わりの写真投稿。ダブルタップ/♡でいいね、💬でコメント（選択肢→返信）。
//   ・自分で投稿   … カメラロールから写真＋キャプション→プロフィールのグリッドに増え、いいねが伸びてバズる。
//   ・連続ログイン … プロフィールのハイライト＋バッジ（コスメ・コイン非干渉）。
// 完全に表示専用メタ（[[race-math-immutable]]）。ホームのナビ「📱 SNS」1枠から開く。
// =========================================================================

let _snsTab = "feed";

function _igIslandAvailable(){
  const p=state.player;
  return !!(p&&!p.flags?.gameCleared&&!p.shingan?.festival?.active?.receipt&&
    typeof epilogueOn==='function'&&epilogueOn()&&typeof chapterRead==='function'&&chapterRead('5')&&
    typeof renderShinganRace==='function'&&(!playerBroke()||p.shingan?.festival?.active));
}
function renderSns(tab, afterShare=false) {
  if (typeof broadcastOn === "function" && !broadcastOn()) {   // Ⓐ 早期解放を封じる：SNSはスマホ購入(配信モード)で開く。
    if (typeof renderHome === "function") renderHome();
    if (typeof showInfoPopup === "function") showInfoPopup("Pyogram（SNS）",
      `<div class="mm-row"><span class="mm-ic">${gi("lock")}</span><div><b>まだ使えません</b><small>スマホを手に入れると、ミミのSNSがはじまります。</small></div></div>`);
    return;
  }
  const was=_snsTab;
  if (tab) _snsTab = ({ timeline: "feed", home: "feed", fanletters: "dm", letters: "dm", profile: "profile" }[tab]) || tab;
  if (["feed", "profile", "dm"].indexOf(_snsTab) < 0) _snsTab = "feed";
  state.ui.screen = "sns";
  _igIconCss();
  const app = beginScreen();
  if(afterShare||tab||was!==_snsTab){app.scrollTop=0;window.scrollTo(0,0)}
  if(_igIslandAvailable()){
    const jump=el('button','sa-homeward','第５話　'+ShinganFinale.label(state.player)+' ›');
    jump.onclick=()=>renderShinganRace();app.append(jump);
  }
  const ig = el("div", "ig-app");

  // 連続ログイン（その日はじめて開いた時のチェックイン）
  const ci = (typeof snsCheckin === "function") ? snsCheckin() : { streak: 0, isNew: false };

  // 上：ブランドバー（Pyogramロゴ）
  const top = el("div", "ig-topbar");
  // ★Pyogramロゴ＝タップでフィードへ（Instagramと同じ：ロゴ→ホームフィード）。
  const logo = el("button", "ig-logo");
  logo.textContent = "Pyogram";
  logo.title = "フィードへ";
  logo.onclick = () => renderSns("feed");
  top.appendChild(logo);
  // 右側＝❓遊び方 ＋ ✉️DM（2つ並ぶので入れ物でまとめる。topbarは space-between なので直付けすると散る）
  const acts = el("div", "ig-topacts");
  const helpBtn = el("button", "ig-top-help");
  helpBtn.innerHTML = gi("help");
  helpBtn.title = "Pyogramの遊び方";
  helpBtn.onclick = () => showSnsHelp();
  acts.appendChild(helpBtn);
  const dmBtn = el("button", "ig-top-dm");
  const unread = (typeof snsUnreadLetters === "function") ? snsUnreadLetters() : 0;
  dmBtn.innerHTML = `${gi("send")}${unread ? `<span class="ig-dmbadge">${unread}</span>` : ""}`;
  dmBtn.setAttribute("aria-label","届いた手紙"+(unread?"　未読"+unread+"通":""));
  dmBtn.onclick = () => renderSns("dm");
  acts.appendChild(dmBtn);
  top.appendChild(acts);
  ig.appendChild(top);

  const body = el("div", "ig-body");
  if (_snsTab === "profile") _igProfile(body, ci);
  else if (_snsTab === "dm") _igDM(body);
  else _igFeed(body, ci);
  ig.appendChild(body);

  // 長いタイムラインの途中でも、書いたり自分の写真へ戻ったりできる。
  const nav = el("div", "ig-nav");
  const mkNav = (id, on, label) => {
    const b = el("button", "ig-nav-b" + (id === _snsTab ? " on" : ""));
    b.innerHTML = `<span class="ig-nav-ic">${on}</span><span class="ig-nav-lb">${label}</span>`;
    b.onclick = () => id==="write"?_igCompose():renderSns(id);
    if(id===_snsTab)b.setAttribute("aria-current","page");
    return b;
  };
  nav.appendChild(mkNav("feed", gi("home"), "フィード"));
  nav.appendChild(mkNav("write", gi("camera"), "投稿する"));
  const mine=mkNav("profile", gi("user"), "自分の投稿");
  mine.setAttribute("aria-label","自分の投稿・プロフィール");
  nav.appendChild(mine);
  const dn = mkNav("dm", gi("mail"), "メッセージ");
  if (unread) { const d = el("span", "ig-nav-dot"); dn.appendChild(d); }
  nav.appendChild(dn);
  ig.appendChild(nav);

  app.appendChild(ig);
  // M2：一日の締め（SNS→ホームへ）。docs/GAME_EXPERIENCE_DESIGN §3。IG風画面に明示的な戻りが
  // 無いので、ループ結線と「配信を閉じる」出口を兼ねる。
  try { const _nx = (typeof nextSuggestRow === "function") && nextSuggestRow("sns"); if (_nx) app.appendChild(_nx); } catch (e) {}
  if (!afterShare && !_snsP()?.sns?.myPosts?.length && !state.player.flags?._chapter_intro_4) maybeShowSnsHelpFirstTime();
}

// =========================================================================
// 遊び方（❓からいつでも／はじめて開いた時に一度だけ自動で）
// =========================================================================
// ★ユーザー指摘（2026-07-31）「SNS始めた後チュートリアルがない」：スマホを買うとPyogramが開くのに、
//   この画面にだけオンボーディングが無かった（他画面は予想入門の🆕/✓・モールや暮らしの？がある）。
//   Instagramの文法をそのまま説明するのではなく、「この島で何をすると何が起きるか」を書く。
function showSnsHelp() {
  if (typeof showInfoPopup !== "function") return;
  showInfoPopup("Pyogram の遊び方",
    `<div class="mm-row"><span class="mm-ic">${gi("home")}</span><div><b>フィード</b>` +
      `<small>島のみんなの投稿が流れます。写真をダブルタップ、または${gi("heart")}でいいね。${gi("comment")}から返事を選ぶと会話が続きます。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${gi("chart")}</span><div><b>きょうのお題（ストーリーズ）</b>` +
      `<small>上の「投票」から、みんなの予想に一票。答えると島の投票結果が見られます。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${gi("plus")}</span><div><b>自分で投稿する</b>` +
      `<small>「投稿する」で島めぐりの写真を選び、ひとこと添えます。「自分の投稿」で写真を開くと届いた返事を読めます。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${gi("user")}</span><div><b>あとで読みたい投稿</b>` +
      `<small>${gi("bookmark")}で保存した写真は「自分の投稿」の「保存一覧」へ。日替わりの投稿も残ります。</small></div></div>` +
    `<div class="mm-row"><span class="mm-ic">${gi("mail")}</span><div><b>メッセージ（ファンレター）</b>` +
      `<small>あなたの戦績や物語の進みに応じて、島の人たちから手紙が届きます。赤い数字は未読の数です。</small></div></div>` +
    `<div class="mm-note">返信から島を訪ねると、取材の続きが見つかることも。いいねやフォロワー数で着順・オッズ・配当は変わりません。</div>`);
}
// はじめて開いた時に一度だけ（VN・別ポップアップ中は次回に回す＝重ねない。終章メーターの説明と同じ流儀）。
function maybeShowSnsHelpFirstTime() {
  if (typeof getStoryFlag === "function" && getStoryFlag("snsHelpSeen")) return;
  if (typeof showInfoPopup !== "function" || typeof document === "undefined") return;
  if (document.querySelector(".navpop-ov")) return;                       // 別ポップアップが開いている
  if (document.querySelector(".dlg-overlay:not(.hidden)")) return;        // VN再生中
  if (typeof setStoryFlag === "function") setStoryFlag("snsHelpSeen", true);
  showSnsHelp();
}

// =========================== 🏠 フィード ===========================
// ★アバターと操作アイコン（2026-12-06・絵文字→デザインしたアイコン）。投稿本文の絵文字はそのまま。
//   ミミ＝今の衣装の顔、顧問＝立ち絵の顔、ほかの書き手＝線のアイコンを色つきの丸に。
const _IG_FACE = { "@sake_oyakata": "sake", "サケ・ウダダ": "sake", "@mizu_market": "mizu", "ミズ": "mizu",
  "@makura_live": "makura", "@sumika_village": "sumika", "@celestia_sky": "celestia", "セレスティア": "celestia",
  "ミズ・アオラ": "mizu", "スミカ・ラグナ": "sumika", "マクラ": "makura", "実況マクラ": "makura", "セレスティア・ブラックメテオ": "celestia" };
function _igAv(cls, ic, who) {
  const k = String(ic || "").replace(/\uFE0F/g, "");
  if (k === "🐰" || who === "@mimi_yosou") {
    const s = (typeof mimiAvatarStyle === "function") ? mimiAvatarStyle() : "";
    if (s) return `<span class="${cls} ig-av-face" style="${s}"></span>`;
  }
  const f = _IG_FACE[who];
  if (f === "celestia") {
    if (typeof _snsCastOk === "function" && _snsCastOk(f))
      return `<span class="${cls} ig-av-face" style="${CELESTIA_PORTRAIT}"></span>`;
    return `<span class="${cls} ig-av-ic">${_emo2gi("", "user")}</span>`;
  }
  if (f) return `<span class="${cls} ig-av-face" style="background:#1c1c1c url('images/cast/${f}.png') 50% 14%/cover no-repeat"></span>`;
  return `<span class="${cls} ig-av-ic">${_emo2gi(ic, "user")}</span>`;
}
function _igIconCss() {
  if (typeof document === "undefined" || document.getElementById("gi-sns")) return;
  const st = document.createElement("style"); st.id = "gi-sns";
  st.textContent =
    ".ig-av-face{font-size:0}" +
    ".ig-av-ic{color:#f5d7e2;background:radial-gradient(circle at 35% 30%,#3a2f3a,#1d1a20)}" +
    ".ig-av-ic .gi{width:52%;height:52%;vertical-align:0}" +
    ".ig-av-ic.poll{color:#fff;background:linear-gradient(135deg,#f9a03f,#e1306c 55%,#833ab4)}" +
    ".ig-like .gi,.ig-comment .gi,.ig-share .gi,.ig-save .gi{width:25px;height:25px;vertical-align:0;color:#fafafa}" +
    ".ig-like.on .gi{color:#ff3040;fill:#ff3040}.ig-save.on .gi{fill:currentColor}" +
    ".ig-heart-burst .gi{width:96px;height:96px;color:#fff;fill:#fff;filter:drop-shadow(0 4px 18px rgba(0,0,0,.5))}" +
    ".ig-top-help,.ig-top-dm{color:#fafafa}.ig-top-help .gi,.ig-top-dm .gi{width:23px;height:23px;vertical-align:0}" +
    ".ig-nav-ic .gi{width:24px;height:24px;vertical-align:0}.ig-nav-b.on .ig-nav-ic .gi{stroke-width:2.5}" +
    ".ig-hi-c .gi{width:24px;height:24px;vertical-align:0}" +
    ".ig-st-x .gi{width:20px;height:20px;vertical-align:0}" +
    ".ig-verif{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;background:#3897f0;color:#fff;vertical-align:-2px}" +
    ".ig-verif .gi{width:10px;height:10px;stroke-width:3.2;vertical-align:0}" +
    ".ig-tagtab .gi{width:20px;height:20px;vertical-align:-4px}" +
    ".ig-cell-mine{display:inline-flex;width:18px;height:18px;border-radius:50%;align-items:center;justify-content:center;background:rgba(0,0,0,.55);color:#fff}.ig-cell-mine .gi{width:11px;height:11px;vertical-align:0}" +
    ".ig-buzz .gi{width:1em;height:1em;margin-right:2px;vertical-align:-.15em}" +
    ".ig-com-ic{display:inline-flex;margin-right:4px;opacity:.75}.ig-com-ic .gi{width:1em;height:1em}" +
    ".mm-ic .gi{vertical-align:-.15em}";
  document.head.appendChild(st);
}
function _igFeed(body, ci) {
  // ストーリーズ
  body.appendChild(_igStories(ci));
  window.ShinganFinale?.appendDispatch?.(body,state.player);
  if (typeof appendIslandLifeFeed === "function") appendIslandLifeFeed(body);
  // ★自分の投稿もフィードに出す（プロフィールだけ更新されフィードに出ないバグ修正）。新しい順で最上部に。
  const mine = (typeof myPosts === "function") ? myPosts() : [];
  const today = (typeof _snsDay === "function") ? _snsDay() : 0;
  const minePosts = mine.map(function (m) {
    const d = today - (m.day || today);
    return { id: m.id, ic: "🐰", name: "予想家ミミ", handle: "@mimi_yosou",
      base: (typeof myPostReacts === "function") ? myPostReacts(m) : 0,
      text: m.text, img: m.img, subject:m.subject, source:m.source, replies: typeof myPostReplies === "function" ? myPostReplies(m) : [], ago: d <= 0 ? "きょう" : d + "日前", _mine: true };
  });
  // フィード投稿＝自分の投稿（上）＋みんなの投稿（下）
  const posts = minePosts.concat((typeof timelinePosts === "function") ? timelinePosts() : []);
  posts.forEach(po => body.appendChild(_igPost(po)));
  if (!posts.length) body.appendChild(el("div", "ig-empty", "まだ投稿がありません。"));
}

function _igStories(ci) {
  const row = el("div", "ig-stories");
  // あなた（投稿する）
  const you = el("button", "ig-story");
  you.innerHTML = `<span class="ig-story-ring you">${_igAv("ig-story-av", "🐰")}<span class="ig-story-plus">＋</span></span><span class="ig-story-nm">投稿する</span>`;
  you.onclick = () => _igCompose();
  row.appendChild(you);
  // きょうの島のお題（投票）
  const poll = (typeof todayPoll === "function") ? todayPoll() : null;
  if (poll) {
    const voted = (typeof pollVoted === "function") ? (pollVoted(poll) != null) : false;
    const st = el("button", "ig-story");
    st.innerHTML = `<span class="ig-story-ring${voted ? " seen" : ""}"><span class="ig-story-av ig-av-ic poll">${gi("chart")}</span></span><span class="ig-story-nm">今日の投票</span>`;
    st.onclick = () => _igStoryPoll(poll);
    row.appendChild(st);
  }
  // NPCのストーリー（軽い・タップで画像＋ひとこと）
  // ★門番：まだ出会っていない相手はストーリー枠にも出さない（gate＝sns.js の _snsCastOk と同じ台帳）。
  //   マクラは第4話で出会うまで出さない。
  const npc = [
    { ic: "🔥", nm: "推し竜", h: "@oshi_dragon", t: "本命は決めた。…当たるとは言ってない。" },
    { ic: "🎤", nm: "マクラ", h: "@makura_live", t: "さあ今日も竜が駆ける——！🐉🔥", gate: "makura" }
  ].filter(n => !n.gate || ((typeof _snsCastOk === "function") ? _snsCastOk(n.gate) : false));   // fail-closed
  npc.forEach((n, i) => {
    const st = el("button", "ig-story");
    st.innerHTML = `<span class="ig-story-ring">${_igAv("ig-story-av", n.ic, n.h)}</span><span class="ig-story-nm">${n.nm}</span>`;
    st.onclick = () => _igStorySimple(n);
    row.appendChild(st);
  });
  return row;
}

function _igCaptionText(text) {
  return String(text || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function _igPost(po) {
  const card = el("div", "ig-post");
  const txt = (typeof _snsText === "function") ? _snsText(po.text) : (typeof po.text === "function" ? po.text() : po.text);
  const img = (typeof _snsPostImg === "function") ? _snsPostImg(po) : "";
  const liked = (typeof postLiked === "function") ? postLiked(po.id) : false;
  const replied = (typeof postReplied === "function") ? postReplied(po.id) : null;

  card.innerHTML =
    `<div class="ig-post-head">` +
      _igAv("ig-post-av", po.ic, po.handle) +
      `<span class="ig-post-who"><b>${(po.handle || "").replace(/^@/, "")}</b>${po.ago ? `<small>${po.ago}</small>` : ""}</span>` +
    `</div>` +
    `<div class="ig-post-imgwrap"><img class="ig-post-img" src="${img}" alt="" loading="lazy" decoding="async"><span class="ig-heart-burst">${gi("heart")}</span></div>` +
    `<div class="ig-post-actions"><span class="ig-act-left"><button class="ig-like${liked ? " on" : ""}" aria-label="いいね">${gi("heart")}</button><button class="ig-comment" aria-label="コメント">${gi("comment")}</button></span><button class="ig-save" aria-label="保存">${gi("bookmark")}</button></div>` +
    `<div class="ig-likes"><b>${(typeof postLikeCount === "function" ? postLikeCount(po) : (po.base || 0)).toLocaleString()}</b> 件のいいね！</div>` +
    `<div class="ig-cap"><b>${(po.handle || "").replace(/^@/, "")}</b> ${po._mine ? _igCaptionText(txt) : txt}</div>` +
    `<div class="ig-comline"></div>` +
    `<div class="ig-post-time">${po.ago || "今日"}</div>`;

  // いいね（♡ボタン＋写真ダブルタップ）
  const likeBtn = card.querySelector(".ig-like");
  const imgEl = card.querySelector(".ig-post-img");
  if(po._mine)_igSketch(imgEl,po.subject || po.source);
  const burst = card.querySelector(".ig-heart-burst");
  const paintLike = () => {
    const lk = postLiked(po.id);
    likeBtn.classList.toggle("on", lk);
    card.querySelector(".ig-likes b").textContent = (typeof postLikeCount === "function" ? postLikeCount(po) : 0).toLocaleString();
  };
  likeBtn.onclick = () => { if (typeof likePost === "function") likePost(po.id); if (window.Sfx) Sfx.play("tick"); paintLike(); };
  let _lastTap = 0;
  imgEl.onclick = () => {
    const now = (window.performance && performance.now) ? performance.now() : 0;
    if (now - _lastTap < 320) {  // ダブルタップ＝いいね
      if (!postLiked(po.id) && typeof likePost === "function") { likePost(po.id); paintLike(); if (window.Sfx) Sfx.play("coin"); }
      burst.classList.remove("go"); void burst.offsetWidth; burst.classList.add("go");
    }
    _lastTap = now;
  };
  // コメント行
  const comline = card.querySelector(".ig-comline");
  const paintComments = () => {
    comline.innerHTML = "";
    if (po._mine) { _igPlaceReplyRows(comline, po.replies,po); return; }
    if (po.replies && po.replies.length) {
      const r2 = postReplied(po.id);
      if (r2 == null) {
        const a = el("button", "ig-comlink", "コメントする…");
        a.onclick = () => _igComments(po, card);
        comline.appendChild(a);
      } else {
        const r = po.replies[r2];
        comline.innerHTML = `<div class="ig-com"><b>${(po.handle || "").replace(/^@/, "")}</b> ${r.back}</div><div class="ig-com mine"><b>あなた</b> ${r.choice}</div>`;
        const a = el("button", "ig-comlink", "コメントを見る");
        a.onclick = () => _igComments(po, card);
        comline.appendChild(a);
      }
    }
  };
  paintComments();
  const original=po._mine&&myPosts().find(p=>p.id===po.id);
  const reply=()=>original?_igMyPostDetail(original):_igComments(po, card);
  card.querySelector(".ig-comment").onclick = reply;
  if(original){
    const read=el("button","ig-read-post",(original.replies?.length?"返事を開く":"投稿を開く")+" ›");
    read.onclick=reply;card.querySelector(".ig-act-left").append(read);
  }
  _igBookmark(card.querySelector(".ig-save"),po.id);
  return card;
}

function _igBookmark(button,id){
  const paint=()=>{
    const marked=snsBookmarks().some(r=>r.id===id);
    button.classList.toggle("on",marked);
    button.setAttribute("aria-pressed",String(marked));
    button.setAttribute("aria-label",marked?"保存を解除":"保存");
    button.title=marked?"保存を解除":"保存";
    if(button.classList.contains("ig-clip-detail"))
      button.innerHTML=gi("bookmark")+(marked?"保存済み":"保存");
  };
  paint();button._paintClip=paint;
  button.onclick=()=>{
    const err=snsToggleClip(id);
    if(err){_snsToast(err);return}
    for(const b of document.querySelectorAll(".ig-save"))b._paintClip?.();
    document.querySelector(".ig-post-tabs")?._refreshClips?.();
    _snsToast(button.classList.contains("on")?"保存一覧に追加しました":"保存を解除しました");
  };
}

// コメント（IGのコメント欄風モーダル：相手の本文＋あなたの選べる返信）。
function _igPlaceReplyRows(host, replies, post) {
  (replies || []).slice(0, 1).forEach(r => {
    const row = el("div", "ig-com");
    const author = document.createElement("b"); author.innerHTML = `<span class="ig-com-ic">${_emo2gi(r.ic, "comment")}</span>`; author.appendChild(document.createTextNode(String(r.by == null ? "" : r.by)));
    row.appendChild(author); row.appendChild(document.createTextNode(" " + r.back)); host.appendChild(row);
    if(post?.subject?.kind==='proposal'){
      const clue=snsProposalLetter(post.subject,post.img)?.clue;
      if(clue&&!clue.seen&&snsRouteOpen(clue.spotId)){
        const go=el('button','secondary ig-next-clue','次の取材　'+KONRON_SPOTS[clue.spotId].name+'へ ›');
        go.dataset.observe=clue.id;
        go.onclick=()=>{
          const overlay=go.closest('.navpop-ov');
          if(!snsRouteOpen(clue.spotId))return;
          window.JourneyLinks?.remember('post',post.id);
          if(kmGotoSpot(clue.spotId,{observeId:clue.id,deferGift:true}))overlay?.remove();
        };
        host.append(go);
      }
      return;
    }
    if(post?.subject?.kind==='field'&&typeof IslandMailUI!=='undefined'){
      IslandMailUI.route(host,post.subject.id,()=>host.closest('.navpop-ov')?.remove());
    }
    if(post?.subject?.kind==='rondo'&&typeof snsRondoThreads==='function'){
      const thread=snsRondoThreads([post])[0];
      if(thread){
        // 取材を終えた手帖があるときは、済んだ用事を改めて頼まずに今の返事を先に読めるように。
        if(thread.found&&thread.text){
          const earlier=el('details','ig-earlier');
          earlier.append(el('summary','','初めの便り'),row);
          host.append(earlier,el('div','ig-com ig-rondo-next','✉ '+thread.by+'　'+thread.text));
        }else if(thread.text)host.appendChild(el('div','ig-com ig-rondo-next','↳ '+thread.text));
        if(thread.journal||thread.spotId){
          const b=el('button','secondary',thread.journal?(thread.found?'手帖で絵と発見を並べる ›':'手帖で予想を立てる ›'):KONRON_SPOTS[thread.spotId].name+'を地図で開く ›');
          b.dataset.thread=thread.id;
          b.onclick=()=>{
            const overlay=b.closest('.navpop-ov');
            if(!thread.journal&&!snsRouteOpen(thread.spotId))return;
            window.JourneyLinks?.remember("post",post.id);
            if(thread.journal)renderIslandDiscovery(thread.caseId,thread.id);
            else if(!kmGotoSpot(thread.spotId,{observeId:thread.observe,deferGift:true}))return;
            overlay?.remove();
          };
          host.appendChild(b);
        }
        return;
      }
    }
    const questions = r.by === '市場の水汲み当番' ? snsWaterQuestions() : [];
    if (questions.length) {
      for (const q of questions) {
        const conversation = el('details', 'id-field-hint');
        conversation.appendChild(el('summary', '', q.ask));
        conversation.appendChild(el('p', '', '水番「' + q.say + '」'));
        const follow = el('button', 'secondary', q.label + ' ›');
        follow.onclick = () => {
          const overlay = follow.closest('.navpop-ov');
          if (q.spotId) {
            if (!snsRouteOpen(q.spotId))return;
            const purpose=q.spotId==="tanada"?{care:true}:
              {observeId:SNS_FIELD_ROUTES.harbor.find(([id])=>q.spotId===id)?.[1]};
            if(!kmGotoSpot(q.spotId,{...purpose,deferGift:true}))return;
          } else {
            renderIslandDiscovery(q.caseId);
          }
          overlay?.remove();
        };
        conversation.appendChild(follow); host.appendChild(conversation);
      }
      return;
    }
    if (r.spotId && snsRouteOpen(r.spotId)) {
      const b = el('button','secondary');
      b.textContent = KONRON_SPOTS[r.spotId].name + 'を地図で開く ›';
      b.onclick = () => {
        if (!snsRouteOpen(r.spotId)) return;
        const overlay = b.closest('.navpop-ov');
        const observeId = Object.values(SNS_FIELD_ROUTES).flat().find(([spot])=>spot===r.spotId)?.[1];
        if (post && typeof validMakuraPost === "function" && validMakuraPost(post) &&
            chapterRead("4") && !chapterRead("5") && !makuraPostReviewed()) window.JourneyLinks?.remember("letter",post.id);
        if (kmGotoSpot(r.spotId,{observeId,deferGift:true})) overlay?.remove();
      };
      host.appendChild(b);
    }
  });
}
function _igComments(po, card) {
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop ig-comments");
  const txt = (typeof _snsText === "function") ? _snsText(po.text) : po.text;
  const render = () => {
    const replied = (typeof postReplied === "function") ? postReplied(po.id) : null;
    box.innerHTML = `<div class="ig-cm-head">${_igAv("ig-post-av", po.ic, po.handle)}<div><b>${(po.handle || "").replace(/^@/, "")}</b><div class="ig-cm-cap">${po._mine ? _igCaptionText(txt) : txt}</div></div></div>`;
    const list = el("div", "ig-cm-list");
    if (po._mine) {
      _igPlaceReplyRows(list, po.replies,po);
      if (!(po.replies || []).length) list.appendChild(el("div", "ig-empty", "まだ返事はありません。"));
      box.appendChild(list);
      const btns = el("div", "navpop-btns"), close = el("button", "navpop-go", "とじる");
      close.onclick = () => ov.remove(); btns.appendChild(close); box.appendChild(btns);
      return;
    }
    if (replied != null) {
      const r = po.replies[replied];
      list.innerHTML = `<div class="ig-cm-row mine">${_igAv("ig-post-av sm", "🐰")}<div><b>あなた</b> ${r.choice}</div></div>` +
        `<div class="ig-cm-row">${_igAv("ig-post-av sm", po.ic, po.handle)}<div><b>${(po.handle || "").replace(/^@/, "")}</b> ${r.back}</div></div>`;
      box.appendChild(list);
      const btns = el("div", "navpop-btns"); const ok = el("button", "navpop-go", "とじる"); ok.onclick = () => { ov.remove(); if (card) _igRefreshPost(po, card); }; btns.appendChild(ok); box.appendChild(btns);
    } else {
      box.appendChild(list);
      box.appendChild(el("div", "ig-cm-pick-lb", "コメントを選ぶ"));
      const pick = el("div", "ig-cm-picks");
      (po.replies || []).forEach((r, i) => {
        const b = el("button", "ig-cm-pick", r.choice);
        b.onclick = () => { if (typeof replyPost === "function") replyPost(po.id, i); if (window.Sfx) Sfx.play("coin"); render(); };
        pick.appendChild(b);
      });
      box.appendChild(pick);
      const btns = el("div", "navpop-btns"); const c = el("button", "navpop-cancel", "やめる"); c.onclick = () => ov.remove(); btns.appendChild(c); box.appendChild(btns);
    }
  };
  render();
  ov.appendChild(box); ov.onclick = (e) => { if (e.target === ov) { ov.remove(); if (card) _igRefreshPost(po, card); } };
  document.body.appendChild(ov);
}
function _igRefreshPost(po, card) { const nu = _igPost(po); card.replaceWith(nu); }

// ストーリー：お題（投票スティッカー）。
function _igStoryPoll(poll) {
  const ov = el("div", "ig-story-ov");
  const box = el("div", "ig-story-card");
  const render = () => {
    const voted = (typeof pollVoted === "function") ? pollVoted(poll) : null;
    box.innerHTML = `<div class="ig-st-bar"><i></i></div>` +
      `<div class="ig-st-head"><span class="ig-story-av sm ig-av-ic poll">${gi("chart")}</span><b>きょうのお題</b><button class="ig-st-x" aria-label="とじる">${gi("close")}</button></div>`;
    const sticker = el("div", "ig-st-sticker");
    sticker.innerHTML = `<div class="ig-st-q">${poll.q}</div>`;
    const opts = el("div", "ig-st-opts");
    if (voted == null) {
      poll.options.forEach((o, i) => {
        const b = el("button", "ig-st-opt", o.t);
        b.onclick = () => { if (typeof votePoll === "function") votePoll(poll, i); if (window.Sfx) Sfx.play("tick"); render(); };
        opts.appendChild(b);
      });
    } else {
      const res = (typeof pollResults === "function") ? pollResults(poll) : poll.options.map(() => 0);
      poll.options.forEach((o, i) => {
        const r = el("div", "ig-st-res" + (i === voted ? " mine" : ""));
        r.innerHTML = `<i style="width:${res[i]}%"></i><span class="ig-st-rt">${o.t}${i === voted ? " ✓" : ""}</span><span class="ig-st-rp">${res[i]}%</span>`;
        opts.appendChild(r);
      });
    }
    sticker.appendChild(opts);
    if (voted != null) sticker.appendChild(el("div", "ig-st-note", "みんなの回答。明日はちがうお題だよ。"));
    box.appendChild(sticker);
    box.querySelector(".ig-st-x").onclick = () => ov.remove();
  };
  render();
  ov.appendChild(box); ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
}
// ストーリー：NPCの軽いやつ（画像＋ひとこと）。
function _igStorySimple(n) {
  const ov = el("div", "ig-story-ov");
  const box = el("div", "ig-story-card");
  const img = (typeof _snsPostImg === "function") ? _snsPostImg({ handle: n.h, id: n.h }) : "";
  box.innerHTML = `<div class="ig-st-bar"><i></i></div>` +
    `<div class="ig-st-head">${_igAv("ig-story-av sm", n.ic, n.h)}<b>${(n.h || "").replace(/^@/, "")}</b><button class="ig-st-x" aria-label="とじる">${gi("close")}</button></div>` +
    `<div class="ig-st-photo" style="background-image:url('${img}')"></div>` +
    `<div class="ig-st-cap">${n.t}</div>`;
  box.querySelector(".ig-st-x").onclick = () => ov.remove();
  ov.appendChild(box); ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
}

// 投稿する（カメラロール→写真選択＋キャプション）。
// 配信済みの九景を同じ縮尺で切り出す。投稿データは取材先だけを持ち、画像は増やさない。
function _igSketch(node,ref){
  if (!node) return;
  const img = node.tagName === "IMG";
  delete node.dataset.album;
  delete node.dataset.angle;
  window.StallKitchen?.decorate(node,ref);
  if (node.classList?.contains?.("ig-cp-prev")) {
    node.classList.remove("sm-marked");node.querySelector(".sm-ink")?.remove();
  }
  if (ref?.kind === "outfit") node.dataset.album = "outfit";
  if (ref?.kind === "raceFrame" && typeof MakuraCamera !== "undefined") {
    const saved = MakuraCamera.photo(state.player,ref.id);
    if (saved && saved.ref.id === ref.id) {
      if (img) { node.src = saved.src; node.alt = saved.name; }
      else node.style.backgroundImage = "url('" + saved.src + "')";
      node.dataset.album = "race";
    }
  }
  if (ref?.kind === "photo" && ["wide","tight","tilt"].includes(ref.angle)) {
    node.dataset.angle = ref.angle;
    if (img) node.alt = ref.spotName || "島の写真";
    if (ref.pencil && window.SumikaMap) {
      if (img && node.parentElement) SumikaMap.annotate(node.parentElement,ref);
      else if(node.classList?.contains?.("ig-cp-prev")) SumikaMap.annotate(node,ref);
      else node.dataset.pencil="1";
    }
  }
  if(node.dataset.field){
    node.style.aspectRatio='';delete node.dataset.field;
  }
  if(ref?.kind==='course'&&typeof StableParadeUI!=='undefined')StableParadeUI.crop(node,null);
  if(typeof ShintoNotice!=='undefined'&&ShintoNotice.crop(node,ref)){
    delete node.dataset.drawing;return;
  }
  if(typeof StableParadeUI!=='undefined'&&StableParadeUI.crop(node,ref)){delete node.dataset.drawing;return}
  if(typeof ScoutField!=='undefined'&&ScoutField.crop(node,ref)){delete node.dataset.drawing;return}
  const i=ref?.kind==='rondo'&&typeof RondoRuins!=='undefined'?RondoRuins.sheetIndex(ref.id):-1;
  if(node.tagName==='IMG'){
    if(i<0)return;
    Object.assign(node.style,{width:'300%',height:'300%',maxWidth:'none',maxHeight:'none',
      transform:'translate('+(-(i%3)*100/3)+'%,'+(-Math.floor(i/3)*100/3)+'%)'});
    node.alt=RondoRuins.finds[i][0];
  }else{
    node.style.backgroundSize=i<0?'':'300% 300%';
    node.style.backgroundPosition=i<0?'':i%3*50+'% '+Math.floor(i/3)*50+'%';
  }
  if(i>=0)node.dataset.drawing=ref.id;
  else delete node.dataset.drawing;
}
function _igCompose({drawing,field,proposal,parade,course,pencil,stall,host=document.body,beforePost,afterPost}={}) {
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop ig-compose");
  let picked = 0;
  const cam = [];
  // Place actual photographs ahead of stock material, most recent first.
  const films = typeof MakuraCamera !== "undefined" ? MakuraCamera.album(state.player) : [];
  if (films.length) cam.push(films[0]);
  const kz = state.player.kurashi;
  const circle = !parade && !course && typeof SumikaMap !== "undefined" && SumikaMap.first(state.player);
  if (circle) {
    const ref=snsPlacePostSource({spotId:circle.id,kind:"photo",pencil:true},circle.src);
    if (ref) {
      if (pencil===true) picked=cam.length;
      cam.push({img:circle.src,ref,cap:snsPlacePostCaption(ref,circle.src)});
    }
  }
  if (!parade && !course && kz?.photoStars && typeof KONRON_SPOTS !== "undefined") {
    const ids = Object.keys(kz.photoStars).filter(id => Number.isInteger(kz.photoStars[id])).sort((a,b) =>
      Number(b === kz.latestPhoto) - Number(a === kz.latestPhoto) || kz.photoStars[b] - kz.photoStars[a]);
    for (const spotId of ids) {
      const img = KONRON_SPOTS[spotId]?.photo;
      const ref = img && snsPlacePostSource({spotId,kind:"photo"},img);
      if (!ref?.photoStars) continue;
      const recent = kz.placeShots?.[spotId] && snsPlacePostSource({spotId, kind:"photo",shot:true},img);
      if (recent && (recent.angle!==ref.angle || recent.photoStars!==ref.photoStars)) {
        cam.push({img,ref:{...recent,shot:true},cap:snsPlacePostCaption({...recent,shot:true},img)});
      }
      cam.push({img,ref,cap:snsPlacePostCaption(ref,img)});
    }
  }
  cam.push(...films.slice(1));
  const outfit = OUTFITS.find(o => o.id === currentOutfitId() && outfitOwned(o));
  if (outfit) cam.push({ img: outfitImg(outfit.id), ref:{kind:'outfit',id:outfit.id}, cap: "今日の装いは「" + outfit.name + "」。" });
  if(typeof StallKitchen!=='undefined')cam.push(...StallKitchen.photos());
  if(typeof StableParadeUI!=='undefined')cam.push(...StableParadeUI.photos());
  if(typeof snsProposalPages==='function')cam.push(...snsProposalPages());
  if(typeof snsRondoPages==='function')cam.push(...snsRondoPages());
  if(typeof ScoutField!=='undefined')cam.push(...ScoutField.photos());
  DRAGONS.filter(d => state.player.collection?.[d.id]?.scouted === true).forEach(d => {
    cam.push({ img: "images/dragons/" + d.id + ".png", ref:{kind:'dragon',id:d.id}, cap: "島で仲よくなった" + d.name + "を紹介します。"});
  });
  if (typeof MEALS !== 'undefined') {
    for (const meal of MEALS) {
      if (state.player.meals?.eaten?.[meal.id] !== true) continue;
      if (meal.photo) cam.push({img:meal.photo,ref:{kind:'meal',id:meal.id},cap:'前に味わった「' + meal.name + '」。'});
    }
  }
  if(typeof ShintoNotice!=='undefined')cam.push(...ShintoNotice.photos(course));
  if (typeof SNS_CAMERA !== 'undefined') cam.push(...SNS_CAMERA);
  box.innerHTML = `<div class="navpop-t">新しい投稿</div>`;
  const prev = el("div", "ig-cp-prev");
  const ta = el("textarea", "ig-cp-cap"); ta.setAttribute("maxlength", "140"); ta.setAttribute("placeholder", "キャプションを書く…");
  const roll = el("div", "ig-cp-roll");
  const rollLabel = el("div", "ig-cp-rolllabel");
  rollLabel.setAttribute("aria-live","polite");
  if(parade||course||stall){
    const shot=cam.find(c=>c.ref?.kind===(stall?'stall':course?'course':'parade'));
    if(!shot)return;
    cam.splice(0,cam.length,shot);box.classList.add('pd-compose');
  }
  if(drawing||field||proposal){
    picked=proposal ? cam.findIndex(c=>c.ref?.kind==='proposal'&&c.ref.id===proposal) :
      cam.findIndex(c=>c.ref?.kind===(field?'field':'rondo')&&c.ref.id===(field||drawing));
    if(picked<0)return;
  }
  const paint = () => {
    prev.style.backgroundImage = cam[picked] ? `url('${cam[picked].img}')` : "none";
    const ref = cam[picked]?.ref;
    _igSketch(prev,ref);
    rollLabel.textContent = ref?.kind === "photo" && ref.photoStars ?
      (ref.pencil ? "スミカと見た丸印　" + ref.spotName : (ref.shot?"直近　":"") + ref.spotName + "　" + "★".repeat(ref.photoStars) + "　" + ({wide:"引き",tight:"寄り",tilt:"ナナメ"}[ref.angle] || "")) :
      ref?.kind === "stall" ? "縁日のたこ焼き　" + StallPan.taste(ref.shot) :
      ref?.kind === "proposal" ? "調査の手帖　" + ref.name :
      ref?.kind === "rondo" ? "ロンド元宮　" + RondoRuins.finds[RondoRuins.sheetIndex(ref.id)][0] :
      ref?.kind === "raceFrame" ? "中継で撮った一枚　" + cam[picked].name : "カメラロール　写真を選ぶ";
    if(ta.isConnected){
      ta.style.height='auto';
      ta.style.height=Math.min(Math.max(78,window.innerHeight*.22),ta.scrollHeight+2)+'px';
    }
    [].forEach.call(roll.children, (c, i) => c.classList.toggle("on", i === picked));
  };
  cam.forEach((c, i) => {
    const t = el("button", "ig-cp-thumb"); t.style.backgroundImage = `url('${c.img}')`;
    _igSketch(t,c.ref);
    t.setAttribute("aria-label", c.cap);
    t.onclick = () => { if (!ta.value.trim() || ta.value === cam[picked].cap) ta.value = c.cap; picked = i; paint(); };
    roll.appendChild(t);
  });
  box.appendChild(prev);
  if(!parade&&!course&&!stall){
    box.appendChild(rollLabel);
    box.appendChild(roll);
  }
  box.appendChild(ta);
  const btns = el("div", "navpop-btns");
  const post = el("button", "navpop-go", "シェアする");
  post.onclick = () => {
    const cap = ta.value.trim() || (cam[picked] ? cam[picked].cap : "📷");
    if(beforePost&&!beforePost()){
      if(parade||course||drawing||field||stall)box.querySelector('.navpop-t').textContent='別の画面のセーブを読み直してください';
      return;
    }
    const submitted = typeof addMyPost === "function" ? addMyPost(cap, cam[picked]?.img, cam[picked]?.ref) : null;
    if(!submitted&&['stall','parade','course','raceFrame','rondo','field','proposal','photo','gourmet'].includes(cam[picked]?.ref?.kind)){
      box.querySelector('.navpop-t').textContent='保存できません。空き容量を確認してもう一度。';
      return;
    }
    if(afterPost)afterPost();
    if (window.Sfx) Sfx.play("bigwin");
    ov.remove(); renderSns("profile",true);
    if (submitted && (myPostReplies(submitted).length || window.journeyPostWords?.(submitted))) _igMyPostDetail(submitted);
    else _snsToast("シェアしたよ！🐰");
  };
  const cancel = el("button", "navpop-cancel", "やめる"); cancel.onclick = () => ov.remove();
  btns.appendChild(post); btns.appendChild(cancel); box.appendChild(btns);
  ov.appendChild(box); ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  host.appendChild(ov);
  if (cam[picked]) ta.value = cam[picked].cap;
  paint();
  if(drawing||field||proposal||pencil===true){
    const selected=roll.children[picked];
    selected.focus({preventScroll:true});
    roll.scrollLeft=selected.offsetLeft-roll.offsetLeft-(roll.clientWidth-selected.offsetWidth)/2;
  }
}
function _snsToast(msg) {
  const t = el("div", "sns-toast", msg); document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add("show"));
  setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 300); }, 1900);
}

// =========================== 👤 プロフィール ===========================
function _igProfile(body, ci) {
  const followers = (typeof _snsFollowers === "function") ? _snsFollowers() : 0;
  const mine = (typeof myPosts === "function") ? myPosts() : [];
  const streak = (ci && ci.streak) || (snsData ? snsData().checkin.streak : 0) || 0;
  const badge = (typeof snsStreakBadge === "function") ? snsStreakBadge(streak) : { e: "🌱", t: "" };
  // グリッドに出す画像：自分の投稿＋日替わり/マイルストーンの写真。
  const tl = (typeof timelinePosts === "function") ? timelinePosts() : [];
  const gridItems = mine.map(p => ({ img: p.img, my: true, post: p }))
    .concat(tl.map(po => ({ img: (typeof _snsPostImg === "function") ? _snsPostImg(po) : "", po: po })));
  const postCount = mine.length;

  const head = el("div", "ig-prof-head");
  head.innerHTML =
    `<span class="ig-prof-ring">${_igAv("ig-prof-av", "🐰")}</span>` +
    `<div class="ig-prof-stats">` +
      `<span class="ig-prof-stat"><b>${postCount}</b><small>投稿</small></span>` +
      `<span class="ig-prof-stat"><b>${_igNum(followers)}</b><small>フォロワー</small></span>` +
      `<span class="ig-prof-stat"><b>${42 + (typeof _snsRank === "function" ? _snsRank() : 1) * 3}</b><small>フォロー中</small></span>` +
    `</div>`;
  body.appendChild(head);

  const info = el("div", "ig-prof-info");
  info.innerHTML = `<div class="ig-prof-name">予想家ミミ <span class="ig-verif">${gi("check")}</span></div>` +
    `<div class="ig-prof-cat">予想家・配信者</div>` +
    `<div class="ig-prof-bio">バニーガール予想家🐰 竜とみんなを応援してます。ぱほぱほ〜♪<br>🏁 きょうも当てにいく</div>`;
  const about=el("details","ig-about");
  const intro=el("summary","ig-more");
  intro.appendChild(info.querySelector(".ig-prof-name"));
  intro.appendChild(el("span","","プロフィール"));
  about.append(intro,info);
  body.append(about);

  const acts = el("div", "ig-prof-btns");
  const write=el("button","ig-prof-btn","＋ 写真を投稿する");
  write.onclick=()=>_igCompose();
  const share=el("button","ig-prof-btn","ゲームを紹介");
  share.onclick=()=>{ if(typeof shareGameInfo==="function")shareGameInfo() };
  acts.append(write,share);about.append(acts);

  // ハイライト（連続ログイン＋固定）
  const hi = el("div", "ig-highlights");
  // タップで中身へ：連続＝記録／名場面＝最高記録／推し竜＝竜図鑑／グルメ＝ごはん
  const mkHi = (e, lb, go) => { const b = el("button", "ig-hi", `<span class="ig-hi-c">${_emo2gi(e)}</span><span class="ig-hi-lb">${lb}</span>`); b.onclick = go; return b; };
  const _p = state.player || {};
  hi.appendChild(mkHi(badge.e, `${streak}日連続`, () => _snsToast(`${streak}日連続でログイン中！`)));
  hi.appendChild(mkHi("🏆", "名場面", () => _snsToast(`最高 ${_p.bestStreak || 0}連勝／最高所持 ${fmtCoins(_p.maxCoinsReached || 0)}`)));
  hi.appendChild(mkHi("🐉", "推し竜", () => { if (typeof renderCollection === "function") renderCollection(); }));
  hi.appendChild(mkHi("🍽", "グルメ", () => { if (typeof renderMeals === "function") renderMeals(); }));
  about.appendChild(hi);

  // 自分が公開した写真と、島から届いた投稿を混ぜない。
  const gtab=el('div','ig-gridtab ig-post-tabs');
  const own=el('button','','自分の投稿　'+postCount),island=el('button','','島のみんな');
  const saved=el("button","ig-saved-tab","保存一覧");
  gtab.append(own,island,saved);body.appendChild(gtab);

  // 3カラムグリッド
  const grid = el("div", "ig-grid");
  let selection;
  function selectGrid(tab){
    selection=tab;
    for(const option of [own,island,saved])option.setAttribute("aria-pressed",String(tab===option));
    const marked=snsClipList();
    saved.textContent="保存一覧"+(marked.length?"　"+marked.length:"");
    grid.replaceChildren();
    const photos=tab===saved?marked:gridItems.filter(it=>!!it.my===(tab===own));
    photos.forEach(it => {
      const cell = el("button", "ig-cell");
      cell.style.backgroundImage = it.img ? "url("+JSON.stringify(it.img)+")" : "none";
      cell.setAttribute("aria-label",it.post?.text||_snsText(it.po?.text)||"投稿を読む");
      if(it.my)_igSketch(cell,it.post.subject || it.post.source);
      if (it.my) cell.appendChild(el("span", "ig-cell-mine", gi("user")));
      cell.onclick = () => it.my ? _igMyPostDetail(it.post) : _igPostDetailFromTL(it.po);
      grid.appendChild(cell);
    });
    if (!grid.childElementCount) grid.appendChild(el("div","ig-empty",tab===saved?"気になる写真の "+gi("bookmark")+" を押すと、あとでここから読めます。":tab===own?"まだ投稿がありません。「投稿する」で写真を選べます。":"島の投稿を待っています。"));
  }
  for(const tab of [own,island,saved])tab.onclick=()=>{
    selectGrid(tab);
    if(grid.getBoundingClientRect().top>window.innerHeight-156)gtab.scrollIntoView({block:"center"});
  };
  gtab._refreshClips=()=>{
    if(selection===saved)selectGrid(saved);
    else{
      const count=snsClipList().length;
      saved.textContent="保存一覧"+(count?"　"+count:"");
    }
  };
  selectGrid(own);
  body.appendChild(grid);
}
function _igNum(n) { return n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, "") + "万" : n.toLocaleString(); }

// グリッドのタップ：自分の投稿の詳細（いいね数＝バズ）。
function _igMyPostDetail(p) {
  const reacts = (typeof myPostReacts === "function") ? myPostReacts(p) : 0;
  const buzz = (typeof myPostBuzzing === "function") ? myPostBuzzing(p) : false;
  const ov = el("div", "navpop-ov");
  const box = el("div","navpop ig-detail ig-personal");
  box.appendChild(el("div","ig-post-head",_igAv("ig-post-av","🐰") +
    '<span class="ig-post-who"><b>mimi_yosou</b></span>' + (buzz ? '<span class="ig-buzz">' + gi("flame") + 'バズ中</span>' : '')));
  const clip=el("button","ig-save ig-clip-detail");
  _igBookmark(clip,p.id);
  box.firstElementChild.append(clip);
  const mat = el("button","ig-post-imgwrap ig-enlarge"), img = el("img","ig-post-img");
  mat.setAttribute("aria-expanded","false");
  mat.setAttribute("aria-label","写真を大きく見る");
  mat.onclick=()=>{
    const large=mat.getAttribute("aria-expanded")!=="true";
    mat.setAttribute("aria-expanded",String(large));
    mat.setAttribute("aria-label",large?"写真を元の大きさに戻す":"写真を大きく見る");
    mat.scrollIntoView({block:"nearest"});
  };
  img.alt = "";
  if (p.img) img.src = p.img;
  // 取材写真は掲載枠の縦横比も決める。フィードと同じく、枠を作ってから切り出す。
  mat.appendChild(img); box.appendChild(mat);
  if (p.subject || p.source) _igSketch(img,p.subject || p.source);
  box.appendChild(el("div","ig-likes","<b>" + reacts.toLocaleString() + "</b> 件のいいね！"));
  box.appendChild(el("div","ig-cap","<b>mimi_yosou</b> " + _igCaptionText(p.text)));
  _igPlaceReplyRows(box, typeof myPostReplies === "function" ? myPostReplies(p) : [],p);
  const moment=window.journeyPostWords?.(p);
  if(moment)appendJourneyVoices(box,[moment],ov);
  const btns = el("div", "navpop-btns");
  if(p.subject?.kind==='proposal'&&typeof renderIslandDiscovery==='function'&&
      typeof chapterRead==='function'&&chapterRead('3')&&konronMapUnlocked()&&snsProposalLetter(p.subject,p.img)){
    const back=el('button','secondary ig-plan-return','調査の手帖へ');
    back.onclick=()=>{ov.remove();renderIslandDiscovery(p.subject.id,'plan')};
    btns.append(back);
  }
  if(p.subject?.kind==='course'){
    if(myPostReplies(p).length)window.ShintoNotice?.response?.(box,p.subject);
    const works=state.player?.shingan?.festival?.story?.reportStep==='works'&&!state.player.flags?.gameCleared;
    const back=el('button','secondary kn-return',works?'レース場へ戻る':'案内を刷る');
    back.onclick=()=>{ov.remove();if(works)renderShinganRace();else ShintoNotice.open(p.subject.id)};btns.append(back);
  }
  if(p.subject?.kind==='stall'&&window.StallKitchen?.subject(p.subject,p.img,false)&&StallKitchen.available()){
    const stall=el('button','secondary yp-return','縁日の屋台へ');
    stall.onclick=()=>{ov.remove();if(!kmGotoSpot('ennichi',{quiet:true}))StallKitchen.open()};btns.append(stall);
  }
  if(p.subject?.kind==='parade'){
    const welcome=state.player?.shingan?.festival?.story?.reportStep==='welcome'&&!state.player.flags?.gameCleared;
    const back=el('button','secondary pd-return',welcome?'竜舎に戻る':'紀行を開く');
    back.onclick=()=>{ov.remove();if(welcome)renderShinganRace();else renderKiko()};btns.append(back);
  }
  if(p.subject?.kind==='rondo'&&state.ui.screen==='sns'&&_igIslandAvailable()){
    const stage=state.player.shingan?.festival?.story?.reportStep;
    const atlas=!stage||stage==='atlas';
    const back=el('button','secondary rondo-return',atlas?'元宮の絵に戻る':'第５話の続きへ');
    back.onclick=()=>{
      ov.remove();renderShinganRace();
      document.querySelector('.sa-pin[data-id="rondo"]')?.dispatchEvent(new Event('rondoreturn'));
    };
    btns.append(back);
  }
  if(p.subject?.kind==='field'&&_igIslandAvailable()){
    const scouting=state.player?.shingan?.festival?.story?.reportStep==='coast';
    const fieldPlayer=state.player;
    if(window.ScoutField?.bookReturn&&ScoutField.album(fieldPlayer)[p.subject.id]){
      const album=el('button','secondary field-album','この子の写真帳へ');
      album.onclick=()=>{ov.remove();ScoutField.bookReturn(fieldPlayer,p.subject.id)()};
      btns.append(album);
    }
    const back=el('button','secondary field-return',scouting?'八頭の取材地図に戻る':'第５話の地図へ');
    back.onclick=()=>{
      ov.remove();
      if(fieldPlayer!==state.player)return;
      if(scouting)window.ShinganJournalUI?.focusScout?.(fieldPlayer,p.subject.id);
      renderShinganRace();
    };btns.append(back);
  }
  // ★2026-12-11 第5話の条件「投稿への反応をマクラと読む」へ、投稿そのものから行けるようにする（Codex 指摘：入口が別画面で分からない）。
  try {
    if (typeof chapterRead === "function" && chapterRead("4") && !chapterRead("5") && typeof makuraPostReviewed === "function"
        && typeof validMakuraPost === "function" && validMakuraPost(p) && typeof renderChapterFourJourney === "function") {
      const mk = el("button", makuraPostReviewed() ? "secondary" : "navpop-go", state.player?.makuraPostMemory?.id===p.id ? "マクラと読み返す" : "マクラと一緒に読む");
      mk.onclick = () => { ov.remove(); renderChapterFourJourney(true,p.id); };
      btns.appendChild(mk);
    }
  } catch (e) {}
  const ok = el("button", btns.childElementCount ? "secondary" : "navpop-go", "とじる"); ok.onclick = () => ov.remove(); btns.appendChild(ok);
  // 返事が長い場合も、下の戻りボタンが本文や取材先を隠さない。
  const paper=el("div","ig-paper");
  paper.append(...box.children);
  box.append(paper,btns);
  ov.appendChild(box); ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
}
function _igPostDetailFromTL(po) {
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop ig-detail");
  box.appendChild(_igPost(po));
  const btns = el("div", "navpop-btns"); const ok = el("button", "navpop-go", "とじる"); ok.onclick = () => ov.remove(); btns.appendChild(ok); box.appendChild(btns);
  ov.appendChild(box); ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
}

// =========================== 💬 DM（ファンレター） ===========================
function _igDM(body) {
  const ls = (typeof fanLetters === "function") ? fanLetters() : [];
  const unread = (typeof snsUnreadLetters === "function") ? snsUnreadLetters() : 0;
  body.appendChild(el("div", "ig-dm-head", `メッセージ${unread ? `・未読 ${unread}` : ""}`));
  const box = el("div", "ig-dm-list");
  ls.forEach(l => {
    const read = letterRead(l.id);
    const row = el("button", "ig-dm-row" + (read ? "" : " unread"));
    row.innerHTML =
      _igAv("ig-dm-av", l.ic, l.from) +
      `<span class="ig-dm-tx"><b>${l.from}</b><small>${l.subject}</small></span>` +
      `${read ? "" : `<span class="ig-dm-dot"></span>`}`;
    row.onclick = () => showLetterDetail(l);
    box.appendChild(row);
  });
  if (!ls.length) box.appendChild(el("div", "ig-empty", "まだメッセージはありません。レースを重ねると届きます。"));
  body.appendChild(box);
}

function showLetterDetail(l) {
  if (typeof readLetter === "function") readLetter(l.id);
  const ov = el("div", "navpop-ov");
  const box = el("div", "navpop ig-dm-pop");
  const close = () => { ov.remove(); if (state.ui.screen === "sns" && typeof renderSns === "function") renderSns(); };
  box.innerHTML =
    `<div class="ig-dm-pop-head">${_igAv("ig-dm-av", l.ic, l.from)}<b>${l.from}</b></div>` +
    `<div class="ig-dm-bubble">${String(_snsText(l.body)).replace(/</g, "&lt;").replace(/\n/g, "<br>")}</div>`;
  const btns = el("div", "navpop-btns"); const ok = el("button", "navpop-go", "とじる"); ok.onclick = () => close(); btns.appendChild(ok); box.appendChild(btns);
  ov.appendChild(box); ov.onclick = (e) => { if (e.target === ov) close(); };
  document.body.appendChild(ov);
  if (window.Sfx) Sfx.play("tick");
}

// 後方互換（旧 ?go=timeline / fanletters・既存呼び出し）。
function renderTimeline() { renderSns("feed"); }
function renderFanletters() { renderSns("dm"); }
