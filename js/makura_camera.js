// 第4話。マクラに借りたカメラで、手元にある中継から本当の一コマを選ぶ。
// 投稿に使った原板は共通のアルバムに保管する。下撮りの間は、一枚を何度でも撮り直せる。
(function (root) {
  "use strict";
  const dragon = id => typeof DRAGONS !== "undefined" && DRAGONS.find(d => d.id === id);
  const nameOf = d => typeof commentaryName === "function" ? commentaryName(d.id) : d.name;
  const face = id => "images/dragons/" + id + ".png";
  const photoOK = src => typeof src === "string" && src.length >= 80 && src.length <= 98304 &&
    /^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+=*$/.test(src);
  function reel(p) {
    if (!root.ShinganCinema?.show) return null;
    const first = root.FirstFlight?.reel(p);
    if (first) {
      const called = root.MakuraSignal?.chosen(p);
      if (called) return {film:first.film,id:called.id,name:called.name,label:"配信席で名前を呼んだ子"};
      const who = root.FirstFlight?.told?.(p);
      return who && who.id !== first.id
        ? {film:first.film,id:who.id,name:who.name,label:"初戦でサケに話した子"}
        : { film:first.film, id:first.id, name:first.name, label:"初めてのレース" };
    }
    // 旧セーブにも手帖の実際の録画がある場合はその竜を追える。
    const notes = Array.isArray(p?.readingNotes) ? p.readingNotes : [];
    for (const n of notes.slice(-6).reverse()) {
      if (!n || !n.selections?.[0]) continue;
      const film = root.ShinganCinema.filmFor(p, n);
      const d = film && dragon(n.selections[0].dragonId);
      if (d) return { film, id:d.id, name:nameOf(d), label:"手帖のレース" };
    }
    return null;
  }
  const limit=8;
  function stamp(a) {
    // 初期版の同じコマを、角度だけ変えてもう一度撮れる。最初の一枚のキーは変更しない。
    return [a.raceId,a.id,a.tick,a.place].join("_")+(Number.isSafeInteger(a.copy) && a.copy>0?"_"+a.copy:"");
  }
  function developPrint(a) {
    if (!a || a.version !== 1 || !photoOK(a.src) || !Number.isInteger(a.tick) || a.tick < 0 || a.tick > 1000 ||
        !Number.isInteger(a.place) || a.place < 1 || a.place > 8 || typeof RACES === "undefined" ||
        !RACES.some(r=>r.id===a.raceId)) return null;
    const d = dragon(a.id);
    if (!d) return null;
    const name = nameOf(d), ref = {kind:"raceFrame", id:stamp(a)};
    const when = a.tick >= 980 ? "ゴールの" : (a.tick < 330 ? "序盤の" : a.tick < 660 ? "中盤の" : "終盤の");
    const cap = when + name + "。この瞬間を、見てほしくて。";
    return {ref, name, dragonId:a.id, place:a.place, img:face(a.id), src:a.src, cap};
  }
  function filed(p) {
    return Array.isArray(p?.makuraAlbum) ? p.makuraAlbum.slice(0,limit-1) : [];
  }
  function album(p) {
    return [p?.makuraFrame,...filed(p)].map(developPrint).filter(Boolean);
  }
  function photo(p,id) {
    return id===undefined ? developPrint(p?.makuraFrame) : album(p).find(item=>item.ref.id===id);
  }
  function subject(p, ref, img) {
    const saved = photo(p,ref?.id);
    return saved && ref?.kind === "raceFrame" && saved.ref.id === ref.id && saved.img === img
      ? { kind:"raceFrame", id:ref.id, name:saved.name } : null;
  }
  function locked(p) {
    return retained(p).length>=limit;
  }
  function retained(p) {
    const need = new Set([p?.makuraPostMemory,...(Array.isArray(p?.sns?.myPosts)?p.sns.myPosts:[])]
      .filter(post=>post?.subject?.kind==="raceFrame").map(post=>post.subject.id));
    return [p?.makuraFrame,...filed(p)].filter(a=>a && need.has(stamp(a)) && developPrint(a));
  }
  function proof(frame) {
    const c = document.createElement("canvas");
    for (const width of [594,472,380]) {
      c.width = Math.max(1, Math.min(frame.width, width));
      c.height = Math.max(1, Math.round(c.width * frame.height/frame.width));
      const g = c.getContext("2d");
      if (!g) break;
      g.imageSmoothingQuality = "high";
      g.drawImage(frame,0,0,c.width,c.height);
      const src = c.toDataURL("image/webp",.86);
      if (photoOK(src)) return src;
    }
    return null;
  }
  function keep(p, shot) {
    if (state.player !== p || !developPrint(shot)) return false;
    const archive=retained(p);
    if (archive.length>=limit) return false;
    const before = p.makuraFrame, previous=p.makuraAlbum;
    const next = {...shot};
    delete next.copy;
    while (archive.some(a=>stamp(a)===stamp(next))) next.copy=(next.copy||0)+1;
    p.makuraFrame=next;
    if(archive.length)p.makuraAlbum=archive;else delete p.makuraAlbum;
    if (saveGame() !== false) return true;
    if (before) p.makuraFrame=before;else delete p.makuraFrame;
    if (previous) p.makuraAlbum=previous;else delete p.makuraAlbum;
    return false;
  }
  function develop(p, roll, shot, kept) {
    const {dlg, frame, exit, at, focus, t} = shot;
    const tick = Math.round(at * 1000);
    const place = t.standingsAt(at).indexOf(focus) + 1;
    const print = el("dialog","s5-print jj-print");
    print.setAttribute("aria-label","マクラのカメラ");
    const status = el("b",null,(dragon(focus)?nameOf(dragon(focus)):roll.name) + "　" + (at >= t.byId[focus].finishTau ? place + "着" : place + "番手"));
    status.setAttribute("aria-live","polite");
    const controls = el("div"), retry = el("button",null,"撮り直す"), choose = el("button","s5-take","この一枚にする");
    retry.onclick = () => print.close();
    choose.onclick = () => {
      if (!keep(p,{version:1,id:focus,raceId:roll.film.id,tick,place,src:proof(frame)})) {
        status.textContent = "写真を残せませんでした。空き容量を確認してください。";
        return;
      }
      root.Sfx?.play("unfold");
      kept(); print.close(); exit();
    };
    print.onclose = () => { frame.width = frame.height = 1; print.remove(); };
    controls.append(retry,choose); print.append(status,frame,controls);
    dlg.appendChild(print); print.showModal();
    root.Sfx?.play("journalPhoto");
  }
  async function open(button,focus) {
    const p = state.player, roll = reel(p);
    // 撮り直す時は呼んだ名前の記憶に触れず、カメラだけ切り替える。
    const track = focus || p?.makuraFrame?.id;
    const runner = track && roll && root.FirstFlight?.runners?.(p).find(d=>d.id===track);
    if (runner) {roll.id=runner.id;roll.name=runner.name;}
    if (!roll || locked(p) || button.disabled) return;
    button.disabled = true;
    let saved = false;
    try {
      const cinema = root.ShinganCinema;
      await cinema.show(cinema.ordinary(roll.film), {
        focus:roll.id, from:.025, journal:true, souvenir:true, title:"好きな瞬間に「撮る」", next:"配信席へ",
        press: shot => develop(p,roll,shot,()=>{saved=true;})
      });
    } catch (_) {
      if (button.isConnected) button.after(el("p",null,"映像を開けませんでした。島で撮った写真や、今日の装いも選べます。"));
    } finally { button.disabled = false; }
    if (!saved || state.player !== p || !button.isConnected) return;
    renderChapterFourJourney(true);
  }
  root.MakuraCamera = {reel,photo,album,subject,locked,open,keep};
})(window);
