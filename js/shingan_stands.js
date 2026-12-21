// いつもの席。島の人の申し出と、図面で本当に見える場所だけをつなぐ。
// 竜の発見・友情・コース・中継の正本はそれぞれ元のまま。人数の架空の加算はしない。
(function(root){
  'use strict';
  const offers={
    raiou:['棚田の水番','harbor_guide','雷が光るより先に、走り出すとこを見たい。','浜の草、刈っておいたよ。出足が見えるように。','草を刈った浜に、田んぼの仲間が並んだ！'],
    poro:['竜舎の餌番','dragonkeeper','水しぶきで見失うんだ。小さい子の目の高さで見たいな。','子ども用に、背の低い手すりをこしらえたよ。','低い手すりの向こう、赤い帽子が跳ねた！'],
    glaze:['浜のかき氷屋','vendor','子竜がどこで涼むか、聞いてきてくれる？','あの翼とおんなじ形の日よけ、縫ってみたんだ。','翼の形の日よけから、子竜が顔を出した！'],
    fugaku:['旗の人','fan','坂でも歩幅は変わらないんだ。ちゃんと数えたこと、なかったな。','一歩ずつ旗を立ててみる。あの日の続き、俺も見たい。','あの赤い旗！　一歩ごとに振ってるよ！'],
    goka:['溶岩海岸の道案内','mechanic','抜かれた途端、足跡が深くなる。どうしてだろう？','追い返すとこ、両側から見られるよう岩をどけたよ。','黒い砂のついた靴が、一斉に踏み鳴らされた！'],
    yomi:['水上市の舟売り','harbor_guide','あの眠そうな子、帰りだけ船より速いんだ。','下り口が見えるとこに、舟をつないでおくよ。','水上市の舟だ！　下りを見上げてる！'],
    souten:['帆を張る船乗り','harbor_guide','追いかけっこに誘うとき、どんな声で鳴くんだ？','谷まで届く口笛、船の仲間に教えてきたぞ。','谷の向こうから、船乗りの口笛が返ってきた！'],
    phenix:['風見の見張り番','fan','ほかの子が通り過ぎたあと、空が赤く染まるんだよ。','櫓の場所を貸すよ。最後の子までずっと見えるんだ。','見張り番が櫓のてっぺんから手を振ってる！']
  };
  const who=id=>Object.hasOwn(offers,id)?offers[id]:null;
  function face(el,id){
    const im=el('img','ss-person');im.src='images/cast/stand/mob_'+who(id)[1]+'.webp';im.alt='';return im;
  }
  // 掲載した現地の写真か、本当に届いた招待状だけ。写真の説明文を判定には使わない。
  const assignments={
    raiou:['pier','浜を蹴った一歩目、こっちから撮るよ。'],
    poro:['stall','背の低いところは任せて。並んで撮ろうよ。'],
    glaze:['pier','日よけの下から、翼の裏側が撮れた！'],
    fugaku:['flag','崖を登るときの歩幅、一歩ずつ写したよ。'],
    goka:['stall','石畳に映る影まで、店先から撮れたよ。'],
    yomi:['pier','こっちは舟の上。ミミさんの写真と並べてごらん！'],
    souten:['flag','帆柱の上から見たら、翼が風をつかむのが見えたぞ。'],
    phenix:['flag','櫓から撮ってみたよ。翼の色がよく見えるね。']
  };
  function workers(p){
    const M=root.IslandMail;
    if(!p||!M?.sites)return {};
    const out={},posts={};
    if(typeof root.snsPlacePostSource==='function'&&typeof state!=='undefined'&&p===state.player&&Array.isArray(p.sns?.myPosts)){
      for(const post of p.sns.myPosts){
        if(post?.subject?.kind==='parade'&&root.StableParadeUI?.subject(post.subject,post.img,false))posts.ryusha=true;
        const r=post?.source;
        if(r?.version!==1||r.kind!=='photo'||![2,3].includes(r.photoStars))continue;
        const place=root.snsPlacePostSource(r,post.img);
        if(place?.visited&&place.photoStars>=r.photoStars)posts[place.spotId]=true;
      }
    }
    for(const [id,[where,reply]] of Object.entries(assignments)){
      const site=M.sites[id];
      if(!site)continue;
      const sns=posts[site.spot],mail=!sns&&p.islandMail?.[id]&&M.read(p,id);
      if(!mail&&!sns)continue;
      const by=site.person;
      out[id]={volunteer:id,where,reply,by,kind:sns?'photo':'mail',
        title:(sns?'投稿':'招待状')+'「'+by+'」',
        text:(sns?'ミミさんの写真、見たよ！':'招待状、届いたよ！')+'　今度は私もカメラを持っていくよ。'};
    }
    return out;
  }
  // 仲間になって戻ったら取材で見た走りに応える。席の完成台詞とは別。
  const homecoming={
    poro:'袖、くわえたまんまだ。そんなに一緒に行きたいのかい。',
    fugaku:'坂を登り切ったとこ、見えた？　俺、あそこでも旗を振りたいな。',
    raiou:'ほら、田んぼにも稲妻が走った。一歩目から見ててよかった！',
    goka:'おっと、靴の底を見せて。あの子とおんなじ、赤い土だ！',
    glaze:'小さい子も一緒かい？　うちの店先にも日陰がいるね。',
    souten:'今の声、聞こえたぞ。俺も口笛で返してみるか！',
    yomi:'もう帰ってきたのかい！　舟の綱、まだほどいてもいないよ。',
    phenix:'ほら、うしろ！　あんたが来た道、まだ赤いよ。'
  };
  function visitor(ui,id,here,photo=false){
    const {el}=ui,data=who(id);
    const box=el('div','ss-voice');
    const friend=workers(ui.p)[id];
    const say=el('div');
    say.append(el('b','',data[0]),document.createTextNode('　'+(here?homecoming[id]:data[2])));
    if(friend)say.append(el('small','',(friend.by===data[0]?'':friend.by+'から　')+(friend.kind==='photo'?'投稿、見たよ！':'招待状ありがとう！')+'　工事と撮影、手伝うよ'));
    else if(photo) {
      const zone=root.ShintoWorks?.sections.find(d=>d.workers.includes(id));
      say.append(el('small','',(zone?.name||'コース')+'の杭打ち、１本引き受けるよ！'));
    }else if(id!=='poro')say.append(el('small','',here?'素顔の写真があれば、コース作りも手伝えるよ。':'青いカメラで撮ると、この子の好きな話がわかる'));
    box.append(face(el,id),say);
    return box;
  }
  function atMap(ui,host,s,known,open){
    const {el,button,art}=ui;
    const W=root.ShintoWorks,works=W.read(s);
    if(!known.some(who))return;
    const group=el('div','ss-strip');
    for(const [i,d] of W.sections.entries()){
      const live=works.built[i]&&W.survey(i,works.built[i]);
      const friends=d.workers.filter(id=>known.includes(id));
      const id=d.workers.find(k=>!known.includes(k));
      const seats=live?live.stands.filter(t=>t.ok).map(t=>t.id):friends;
      const b=button(group,'',()=>open(id,i),'ss-town');
      b.style.backgroundImage='linear-gradient(#001a3338,#051121ed),url(images/story/late/'+
        (live?'course_'+d.id+'_view':'works_'+d.id)+'.webp)';
      const row=el('span');
      for(const member of d.workers){
        const im=art(member,'');if(!seats.includes(member))im.classList.add('ss-shadow');row.append(im);
      }
      b.append(row,el('b','',live?d.short+'の席 '+seats.length+'/'+d.workers.length:friends.length===d.workers.length?'集合！　'+d.short:d.short+'の仲間 '+friends.length+'/'+d.workers.length));
      b.setAttribute('aria-label',d.name+'　'+(id&&!known.includes('poro')?'相棒を探す':id?commentaryName(id)+'を探す':known.length<8?'仲間に会う':!s.welcome?'竜舎へ':'工事図を開く'));
    }
    host.append(group);
  }
  function scene(ui,host,i,live,lens,watch){
    const {el,button}=ui,d=root.ShintoWorks.sections[i];
    const panel=el('section','ss-site');
    const k=lens>=0?lens:Math.max(0,live.stands.findIndex(m=>m.ok));
    const m=live.stands[k],v=who(m.id);
    panel.style.backgroundImage='linear-gradient(90deg,#08182af5,#051322bd 62%,#06213011),url(images/story/late/course_'+d.id+'_view.webp)';
    panel.append(face(el,m.id),el('strong','',v[0]+'　'+(m.ok?(m.post+1)+'番の席へ':'席の相談')),el('p','',m.ok?v[3]:v[2]));
    if(watch&&m.ok)button(panel,'▶ '+commentaryName(m.id)+'の席まで試走',()=>watch(m.id),'ss-window');
    host.append(panel);
  }
  // 全員からよく見えた下見から、一人につき一本だけ。曲がりと補強はプレイヤーに残す。
  const stakes={
    raiou:[0,8,'出足を撮るなら砂浜を広く。'],poro:[2,14,'潮が押す分、沖に浮標を！'],glaze:[3,12,'島の右に日陰を作るよ。'],
    fugaku:[1,18,'右の岩沿いなら歩幅を保てる。'],goka:[3,-6,'ここは崩れるぞ。石畳はあるか？'],
    yomi:[0,-11,'最初は右へ流されるよ。'],souten:[2,-2,'ここから帆綱をまっすぐに。'],phenix:[4,10,'翼が開く分、最後は岩から遠くへ。']
  };
  const west={raiou:[0,-12,'浜を左に使って、出足を見よう。'],poro:[2,-27,'左の水路、岩から離しておくよ。'],glaze:[3,-24,'左の入り江に日陰を作るよ。']};
  function guide(id,values){
    if(!who(id))return null;
    const p=values?.pins;
    const left=p&&(p[2]<-8||Math.abs(p[2])<=8&&p[1]+p[3]<-12);
    const [j,x,tip]=left&&west[id]||stakes[id];
    const paved=id==='goka'&&(values?.brace===4||values?.extra===4);
    return {id,j,x,tip:paved?'石畳の外も、岩まで一頭ぶん空けよう。':tip,by:who(id)[0]};
  }
  function helpers(ui,host,index,album,onMark){
    const {el,button}=ui;
    const ids=root.ShintoWorks.sections[index].workers,crew=workers(ui.p);
    const row=el('div','ss-sitesman'),by=el('span'),name=el('b'),msg=el('small');
    const other=el('span','ss-set');
    const move=button(row,'',()=>onMark(current),'ss-place');
    let current;
    by.append(name,msg);
    host.append(row);
    return (lens,failed,live,hide)=>{
      const available=ids.filter(id=>album[id]||crew[id]||failed);
      const fresh=available.filter(id=>{
        const g=guide(id,live.values);
        return !live.stands.find(t=>t.id===id).ok&&live.values.pins[g.j]!==g.x;
      });
      row.hidden=hide||!available.length;
      if(row.hidden){current=null;return null}
      const id=available.includes(ids[lens])?ids[lens]:fresh[0]||available.find(k=>!live.stands.find(t=>t.id===k).ok)||available[0];
      const next=guide(id,live.values);
      const offer=fresh.includes(id);
      const {ok:done,tip}=live.stands.find(t=>t.id===id);
      if(!offer){
        if(current?.id!==id||current.done!==done||current.x!==next.x||current.tip!==tip){
          current={...next,done,tip};
          name.textContent=next.by;
          msg.textContent=done?'うん、ここからならよく見える！':tip;
          other.textContent=done?'見えるよ ✓':(next.j+1)+'番に印';
          row.replaceChildren(face(el,id),by,other);
        }
        return null;
      }
      if(id!==current?.id||current.done!=null||current.x!==next.x||current.tip!==next.tip){
        current=next;
        name.textContent=crew[id]?crew[id].by+(crew[id].kind==='photo'?'　投稿、見たよ！':'　招待状、届いたよ！'):next.by+(album[id]?'　写真、見たよ！':'　手を貸すよ！');
        msg.textContent=next.tip;
        move.textContent=(next.j+1)+'番を任せる';
        row.replaceChildren(face(el,id),by,move);
      }
      return current;
    };
  }
  root.ShinganStands={portrait:id=>who(id)?.[1],workers,voice:id=>who(id)?.[0],guide,helpers,visitor,atMap,scene,call:id=>who(id)?.[4]};
})(window);
