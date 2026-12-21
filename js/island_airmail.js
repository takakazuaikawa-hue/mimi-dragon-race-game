// 島のあそび「飛ぶ招待状」。紙を放す前の狙いと、一度だけあおいだ風を保存。
// 描画周期によらず 1/90 秒。公式戦の計時・能力・抽選・お金とは独立。
(function(root){
  'use strict';
  const Hz=90, W=1000,H=670, pairTicks=Math.ceil(Hz*.48);
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  // 現地の写真に合わせた旗と手前の風。風は [中心x,y,半径x,y,横,縦]。
  const sites={
    poro:{spot:'ryusha',name:'竜舎林',title:'最初のお便り',person:'竜舎の餌番',
      from:[104,502],goal:[824,338],radius:73,wind:[],span:3.6,
      sky:[454,278,248,321,195],size:134,
      hint:'ポロも一緒に追いかけてきます。',answer:'ちゃんと届いた！　おや、こっちの袖にもポロの歯形だ。'},
    fugaku:{spot:'kibishis',name:'キビシス崖線',title:'崖を駆け上がる風',person:'崖の散歩仲間',
      art:'images/story/late/mail_kibishis.webp',
      from:[98,515],goal:[833,195],radius:60,wind:[[458,240,172,300,-22,-127]],span:3.57,ground:true,
      sky:[596,524,422,312,254],size:103,
      hint:'崖の下から、潮風が吹き上がる。',answer:'下から見ると、ここの柵が旗を振っているみたいなんだよ。今度は私が振る番だ。'},
    goka:{spot:'bangara',name:'バンガラ溶岩海岸',title:'潮を割る熱風',person:'溶岩海岸の道案内',
      from:[105,430],goal:[804,408],radius:54,wind:[[348,430,166,296,14,-294],[672,206,159,240,9,173]],span:3.7,
      sky:[416,370,171,321,192],size:143,
      hint:'熱い岩の上だけ、灰が舞い上がる。',answer:'開いてみたら、黒い砂が一粒。ゴウカを見つけたら、靴を鳴らして応援するよ。'},
    raiou:{spot:'tanada',name:'ルミナの棚田',title:'水鏡を追い抜いて',person:'棚田の水番',
      from:[87,469],goal:[872,382],radius:53,wind:[[405,255,225,199,172,67],[690,495,150,140,-72,-132]],span:3.1,
      sky:[306,173,243,229,140],size:124,
      hint:'田んぼに映る雲がどんどん先へ行く。',answer:'水門を閉めたらすぐ行くよ。あの子が先頭に出るところ、見逃せない。'},
    souten:{spot:'kirimina',name:'霧港',title:'帆綱の口笛',person:'帆を張る船乗り',
      from:[94,518],goal:[818,305],radius:50,wind:[[387,335,197,265,-79,92],[643,367,126,228,42,-201]],span:4.2,
      sky:[351,305,198,148,74],size:113,
      hint:'帆に当たった風が、船べりで跳ね返る。',answer:'おれが口笛を吹くと、あの子、少しだけ翼を傾けるんだ。見ててくれ。'},
    yomi:{spot:'suijo_ichi',name:'エサナの水上市',title:'舟の間をすり抜けて',person:'水上市の舟売り',
      from:[102,500],goal:[810,409],radius:49,wind:[[427,255,200,202,-27,244],[631,466,190,150,56,-160]],span:4.65,
      sky:[457,418,336,386,258],size:119,
      hint:'上は向かい風。舟の間には追い風。',answer:'桟橋から遠い舟にも見えるように、今日はひときわ大きな旗を持っていくよ。'},
    phenix:{spot:'kazami_yagura',name:'風見の櫓',title:'最後のひとあおぎ',person:'風見の見張り番',
      from:[108,520],goal:[774,189],radius:52,wind:[[326,336,150,283,24,165],[661,379,191,284,15,-221]],span:3.82,
      sky:[440,323,282,167,46],size:139,
      hint:'櫓のすぐ下で、風が空へ折れる。',answer:'届いた、届いた！　振り切れたと思った最後に、まだ上がるんだね。'},
    glaze:{spot:'sena',name:'セナ浜',title:'波打ち際の涼み風',person:'浜のかき氷屋',
      from:[98,501],goal:[809,371],radius:57,wind:[[355,240,201,215,-167,-34],[606,331,197,220,103,153]],span:4.74,
      sky:[430,227,244,277,250],size:135,
      hint:'木陰に入ると、風向きが逆になる。',answer:'子どもたちも連れて行くよ。氷を削ってるうちに終わったら悔しいから、店はお休み！'}
  };
  function windAt(site,x,y){
    let u=0,v=0;
    for(const [cx,cy,rx,ry,a,b] of site.wind){
      const r=((x-cx)/rx)**2+((y-cy)/ry)**2;
      if(r>=1)continue;
      const f=(1-r)**2;
      u+=a*f;v+=b*f;
    }
    return [u,v];
  }
  // 各点の間を接線がつながる曲線で補間。紙がゆっくりなら先を取られる。
  function dragon(site,t){
    const a=site.sky, run=(t/site.span)*1.28-.15;
    // フガクの足場は見晴らし台まで。端へ向けて歩幅を小さくする。
    const u=site.ground&&run>.62?.62+.151*Math.tanh((run-.62)/.151):run;
    const q=clamp(u*4,0,4),i=Math.min(3,Math.floor(q)),f=q-i;
    const p=a[i],r=a[i+1],m=(r-a[Math.max(0,i-1)])*.5,n=(a[Math.min(i+2,4)]-p)*.5;
    const y=p+f*(m+f*(3*(r-p)-2*m-n+f*(2*(p-r)+m+n)));
    const slope=(m+f*(2*(3*(r-p)-2*m-n)+3*f*(2*(p-r)+m+n)))/250;
    return {x:u*1000,y,angle:Math.atan(slope),stride:(u+.15)*site.span/1.28};
  }
  function launch(site,x,y){
    x=clamp(Math.round(x),210,999);y=clamp(Math.round(y),1,669);
    const [sx,sy]=site.from;
    // 無風なら指先を通る。遠い狙いほど速く、近い狙いほど長く浮く。
    const vx=205+158*(x-210)/789;
    const t=-Math.log(1-.155*(x-sx)/vx)/.155;
    const drift=(1-Math.exp(-.31*t))/.31;
    const vy=clamp((y-sy-400*(t-drift))/drift,-452,38);
    return {x:sx,y:sy,vx,vy,aim:[x,y],i:0,near:Infinity,longest:0,streak:0,win:false,done:false};
  }
  function fly(site,s,puff=0){
    if(s.done)return s;
    if(!s.puff&&(puff===-1||puff===1)){
      s.puff=puff*(s.i+1);
      s.vy+=puff*111;s.vx+=13;
    }
    const [u,v]=windAt(site,s.x,s.y);
    s.vx+=(u-.155*s.vx)/Hz;
    s.vy+=(124+v-.31*s.vy)/Hz;
    s.x+=s.vx/Hz;s.y+=s.vy/Hz;
    const d=dragon(site,++s.i/Hz);
    const f=Math.hypot(s.x-site.goal[0],s.y-site.goal[1]);
    if(f<s.near){s.near=f;s.nearest=[s.x,s.y]}
    s.close=Math.abs(d.x-s.x)<142&&Math.abs(s.y-d.y)<(site.ground?151:97);
    s.streak=s.close?s.streak+1:0;
    s.longest=Math.max(s.longest,s.streak);
    if(s.longest>=pairTicks)s.pair=true;
    s.win=f<=site.radius;
    s.done=s.win||s.y>H+10||s.x>W+15||s.i>=Hz*7;
    return s;
  }
  // 一番近づいた地点だけを上下で比べると、向かい風で戻った機体も「通り過ぎた」ことになる。
  function miss(site,s){
    const [gx,gy]=site.goal, high=s.nearest[1]<gy;
    if(s.nearest[0]<gx-site.radius*1.2&&s.x<gx-site.radius){
      if(s.vx<0||s.nearest[0]>s.x)return ['風に押し戻された！','旗の近くまで指を伸ばすと、速く飛ぶよ。'];
      return ['旗の手前に落ちた！','少し上を狙うか、途中で浮かせよう。'];
    }
    const near=s.near<site.radius*1.35;
    return [near?'あと、ほんの少し！':high?'旗の上を通った！':'旗より低かった！',
      high?'次は低く狙うか、途中で下へ。':'次は高く狙うか、途中で上へ。'];
  }
  // 飛行中と後日開いた返事で、同じ一瞬を選ぶ。保存するのは従来通り投げた座標とあおいだ瞬間だけ。
  function photograph(site,m){
    const s=m.flight;
    if(s.i%3===0||s.done)m.path.push([s.x,s.y]);
    if(s.i%3||s.x<=160||s.x>=760||s.y<=40||s.y>=620)return;
    const d=dragon(site,s.i/Hz);
    const score=Math.abs(d.x-500)+Math.abs(s.x-563)*.35+
      Math.max(0,116-Math.hypot((s.x-d.x)*.56,s.y-d.y))*5+(s.close?0:106);
    if(d.x>125&&d.x<805&&score<(m.shot?.score??Infinity)){
      m.shot={x:s.x,y:s.y,vx:s.vx,vy:s.vy,i:s.i,score};
    }
  }
  function play(id,code,record){
    if(!Object.hasOwn(sites,id)||!Array.isArray(code)||code.length!==3||!code.every(Number.isInteger))return null;
    const [x,y,k]=code,site=sites[id];
    if(x<210||x>999||y<1||y>669||Math.abs(k)>Hz*7)return null;
    const s=launch(site,x,y);
    if(record){record.path=[site.from];record.flight=s;record.shot=null}
    while(!s.done){
      fly(site,s,s.i+1===Math.abs(k)?Math.sign(k):0);
      if(record)photograph(site,record);
    }
    return (s.puff||0)===k?s:null;
  }
  function postcard(id,code){
    const m={arrived:0};
    return play(id,code,m)?.win?m:null;
  }
  function read(p,id){
    const code=p?.islandMail?.[id],end=code&&play(id,code);
    return end?.win?{id,code:[...code],pair:!!end.pair}:null;
  }
  const collection=p=>Object.keys(sites).map(id=>read(p,id)).filter(Boolean);
  // 当日の席は締め切り時点で固定。クリア後の遊び直しや壊れた記録を混ぜない。
  function guests(story){
    const list=story?.invitations;
    if(!Array.isArray(list))return [];
    const islandMail={};
    for(const row of list.slice(0,8)){
      if(typeof row?.id==='string'&&Object.hasOwn(sites,row.id))islandMail[row.id]=row.code;
    }
    return collection({islandMail});
  }
  root.IslandMail={sites,Hz,W,H,pairTicks,windAt,dragon,launch,fly,photograph,postcard,play,read,collection,guests,miss};
})(window);
