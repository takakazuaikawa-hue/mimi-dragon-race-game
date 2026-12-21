// 神兎大レースの設営。取材で得た地図上に五本の杭を打つ。
// 空間の形と通りやすさだけを決める。競走時計、能力値、順位、精算とは独立。
(function(root){
  'use strict';
  const sections=[
    {id:'lagoon',name:'海岸平地',short:'海',workers:['raiou','poro','glaze'],team:'桟橋の船乗り',
      aid:'錨',action:'潮に流される浮標を固定',unit:'浮標',rocks:[[50,52,10.3]],
      want:'ライオウの出足にポロがついていけるように、浜から緩やかに。グレイズの隣も空けたいですっ。'},
    {id:'ascent',name:'火山登り',short:'陸',workers:['fugaku','goka'],team:'朝市の石運び',
      aid:'石畳',action:'崩れやすい坂を一か所固める',unit:'杭',rocks:[[30,39,8.7],[63,76,9.2]],
      want:'坂でも足どりが変わらないフガク。抜かれて火がつくゴウカ。二頭が並べる足場が要りますね。'},
    {id:'gorge',name:'峡谷降り',short:'空',workers:['yomi','souten','phenix'],team:'坂の旗振り',
      aid:'風よけ',action:'横風を弱めて翼を広げる',unit:'旗',rocks:[[68,38,12.5],[25,78,10.3]],
      want:'降りで目を覚ますヨミに、追うソウテン。最後にフェニックスが一気に翼を広げるところも見たいです！'}
  ];
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const between=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
  const fresh=()=>({pins:[0,0,0,0,0],brace:0,extra:0});
  const posts=r=>[r.brace,r.extra].filter(Boolean);
  // 1〜5は下から順。０なら施工班の道具を使わない。
  function valid(row){
    return !!row&&Number.isInteger(row.brace)&&row.brace>=0&&row.brace<=5&&
      (row.extra==null||row.extra===0||Number.isInteger(row.extra)&&row.extra>=1&&row.extra<=5&&row.brace>0&&row.extra!==row.brace)&&
      Array.isArray(row.pins)&&row.pins.length===5&&Array.from(row.pins).every(x=>Number.isInteger(x)&&Math.abs(x)<=36);
  }
  function copy(row){return valid(row)?{pins:row.pins.slice(),brace:row.brace,extra:row.extra||0}:fresh()}
  const same=(a,b)=>valid(a)&&valid(b)&&a.brace===b.brace&&(a.extra||0)===(b.extra||0)&&a.pins.every((n,i)=>n===b.pins[i]);
  const site=i=>(i+2)/8;
  const forces=[[1,5,9,6,1],[0,0,0,0,0],[5,11,1,-12,-6]];
  const bed=[[46,34,9.5],[53,62,12]];
  // 四本の杭を混ぜて補間。両端は三重に固定し、別々に工事した区間も接線を保つ。
  function spline(values){
    const a=[0,0,0,...values,0,0,0];
    return t=>{
      const v=clamp(t*8,0,8),i=Math.min(7,Math.floor(v)),u=v-i,b=1-u;
      return (a[i]*b*b*b+a[i+1]*(4-6*u*u+3*u*u*u)+a[i+2]*(4-6*b*b+3*b*b*b)+a[i+3]*u*u*u)/6;
    };
  }
  const dist=(x,y,b)=>Math.hypot(x-b[0],y-b[1])-b[2];
  // 下見の見せ場。安全に通れるかとは別に、地形だけを調べて応援席を置く。
  // 視線の両端を結ぶ弦からどれだけ曲がるか、岩までの余白、踏み替えが続く度合い。
  function stands(index,marks){
    function reach(a,b){
      const from=marks[a],to=marks[b];
      let gap=100,sight=0,curl=0,side=0,spot=from.t;
      for(let j=a;j<=b;j++){
        const m=marks[j],shift=Math.abs(m.x-(from.x+(to.x-from.x)*(j-a)/(b-a)));
        if(shift>sight){sight=shift;spot=m.t}
        gap=Math.min(gap,m.clearance);
        curl=Math.max(curl,m.turn);
        side=Math.max(side,Math.abs(m.slope));
      }
      return {gap,sight,curl,side,spot,zone:[from.t,to.t],safe:!marks.slice(a,b+1).some(m=>m.issue)};
    }
    const result=[];
    function add(k,post,m,ok,name,tip,story){
      const {zone,safe}=m;
      result.push({id:sections[index].workers[k],post,zone,ok:ok&&safe,name,tip,story});
    }
    if(index===0){
      const start=reach(10,52),chase=reach(54,107),bay=reach(87,127);
      add(0,0,start,start.side<=.77,'先陣',Math.abs(marks[40].x-50)<4?'１番はほぼ中央。２番までの曲がりを緩めよう。':'１番と２番を中央に寄せ、飛び出す浜をまっすぐに。','浜を蹴った瞬間、先頭で雷が弾けた！');
      add(1,2,chase,chase.sight<=6.1,'伴走','２〜４番を緩い弧に。曲がった先の背中が見えるように。','先に行く背中を見つけて、ポロが水しぶきの中へ！');
      add(2,3,bay,bay.gap>=4.6,'涼み場','３番から４番は島から離して、隣に寄り添える幅を。','グレイズの隣へ寄ると、二頭の羽音が揃った。');
    }else if(index===1){
      const climb=reach(23,88),pass=reach(81,127);
      add(0,1,climb,climb.curl<=1.02,'不動','１〜３番の曲がりを緩く。石畳でも歩幅を変えずに。','山を登る足音が、下から上まで同じ間隔だ。');
      add(1,3,pass,pass.gap>=5&&pass.side<=1.2,'追い返し','４番の岩から離れ、抜き返せる幅を。急に曲げないで。','横から一頭が前に出た。途端に、ゴウカの炎が上がる！');
    }else{
      const dive=reach(19,59),chase=reach(58,106),exit=reach(108,152);
      add(0,0,dive,dive.side<=.54,'急降下','１番と２番で風を相殺。谷へまっすぐ飛び込めるように。','眠そうだったヨミが、谷に入った途端に飛び込んだ！');
      add(1,2,chase,chase.sight<=2.05,'追走','２番から４番の旗を一直線に。前の二頭が見える道に。','前を飛ぶ二頭に、ソウテンがぐんと迫った！');
      add(2,4,exit,exit.side<=.48&&exit.gap>=4,'不死の翼',exit.gap<4?'岩柱から離れて、翼を開ける幅を残そう。':'４番から５番を中央へ。橋までまっすぐ飛べるように。','橋を抜けた、その先でフェニックスの翼に火が灯る。');
    }
    return result;
  }
  function survey(index,row){
    const s=sections[index];
    if(!s||!valid(row))return null;
    const {pins,brace}=row,anchors=posts(row);
    const drift=forces[index].map((f,i)=>f*(!brace?1:[0,.55,1][Math.min(2,...anchors.map(k=>Math.abs(i+1-k)))]));
    const fixed=spline(pins),curve=spline(pins.map((n,i)=>n+drift[i]));
    const supports=anchors.map(k=>site(k-1));
    const marks=[],problems=[];
    let rough=0,space=100,prev=0,previous=0;
    // 八頭が一斉に通る帯の外縁まで確認。急角度で折ると翼を戻す幅が余分に要る。
    for(let i=0;i<=160;i++){
      const t=i/160,y=100*t,dx=curve(t),x=50+dx;
      const slope=(dx-prev)*1.6,turn=Math.abs(slope-previous)*16;
      const radius=(index===2?6.1:5.4)+Math.min(2.5,turn*.24);
      const clearance=Math.min(x-6,94-x,...s.rocks.map(b=>dist(x,y,b)))-radius;
      const gravel=index===1&&bed.some(b=>dist(x,y,b)<1.7);
      const paved=gravel&&supports.some(p=>Math.abs(t-p)<=.155);
      const bendLimit=index===0?1.65:index===1?1.58:1.83;
      const issue=clearance<0?'rock':gravel&&!paved?'scree':Math.abs(slope)>bendLimit?'turn':
        turn>3.6?'fold':null;
      if(issue&&!problems.some(p=>p.issue===issue&&t-p.t<.24))problems.push({t,x,issue});
      marks.push({t,x,slope,turn,radius,issue,paved,clearance});
      space=Math.min(space,clearance);
      rough=Math.max(rough,turn);
      previous=slope;prev=dx;
    }
    const ok=!problems.length;
    const margin=Math.min(1,Math.max(0,space/4)),smooth=clamp(1-rough/4.8,0,1);
    const grade=ok?Math.round(55+20*margin+25*smooth):0;
    return {stands:stands(index,marks),marks,problems,ok,grade,space,rough,curve,fixed,drift,brace,extra:row.extra||0,index,values:copy(row)};
  }
  // ほかの杭を動かさずに測る。全線の正解を示さず、触った一本の近くで
  // 道が切れない範囲と、選んだ竜の見せ場が残る範囲だけを色分けする。
  function gauge(index,row,j,lens=-1){
    const test=copy(row),bars=[];
    if(j<0||j>4)return bars;
    for(let x=-36;x<=36;x++){
      test.pins[j]=x;
      const trial=survey(index,test);
      const near=trial.marks.every(m=>Math.abs(m.t-site(j))>.123||!m.issue);
      if(!near)continue;
      const glow=!!trial.stands[lens]?.ok,last=bars.at(-1);
      if(last&&last.glow===glow&&last.to===x-1)last.to=x;
      else bars.push({from:x,to:x,glow});
    }
    return bars;
  }
  // 開通飛行の自己記録は十五鈴を集めた一周だけ。十九の通過点と終着を十分の一秒で保存。
  function recordTime(a){
    return Array.isArray(a)&&a.length===20&&Array.from(a).every((v,i)=>
      Number.isInteger(v)&&v>0&&v<=750&&(!i||v>a[i-1]))?a.slice():null;
  }
  function faster(a,b){
    const current=recordTime(a),trial=recordTime(b);
    return trial&&(!current||trial[19]<current[19])?trial:current;
  }
  function read(story){
    const raw=story?.works;
    const plans=sections.map((_,i)=>{
      const item=raw?.built?.[i];
      return valid(item)&&survey(i,item).ok?copy(item):null;
    });
    const drafts=plans.map((plan,i)=>copy(valid(raw?.drafts?.[i])?raw.drafts[i]:plan));
    const selected=[0,1,2].includes(raw?.selected)?raw.selected:Math.max(0,plans.findIndex(v=>!v));
    const best=Number.isInteger(raw?.best)?clamp(raw.best,0,15):0;
    const supply=sections.map((_,i)=>{
      const score=raw?.supply?.[i];
      return Math.max(plans[i]?.extra||drafts[i].extra?1:0,Number.isInteger(score)?clamp(score,0,3):0);
    });
    const company=plans.every(Boolean)&&Number.isInteger(raw?.company)?clamp(raw.company,0,7):0;
    const pace=best===15&&plans.every(Boolean)?recordTime(raw?.pace):null;
    // 透かして重ねる比較用の紙。施工案と混ぜない。運んでいない道具や旧セーブの欠損も持ち込まない。
    const copies=sections.map((_,i)=>{
      const row=raw?.copies?.[i];
      return valid(row)&&(!row.extra||supply[i]>0)?copy(row):null;
    });
    return {built:plans,drafts,selected,best,supply,company,...(pace?{pace}:{}),
      ...(copies.some(Boolean)?{copies}:{})};
  }
  const count=works=>works.built.filter(Boolean).length;
  function approved(story){
    const data=read(story);
    return count(data)===3?data.built:null;
  }
  // 発行した紀行の帳簿は固定。後から同じコースで遊んだ記録は図面一致時だけ合算する。
  function memories(p){
    const works=read(p?.shingan?.festival?.story),trip=p?.kikoOpening;
    if(trip?.road?.length===3&&works.built.every((r,i)=>same(r,trip.road[i]))){
      if(Number.isInteger(trip.company))works.company=clamp(trip.company,works.company,7);
      if(Number.isInteger(trip.best))works.best=clamp(trip.best,works.best,15);
      if(trip.best===15&&recordTime(trip.pace))works.pace=faster(works.pace,trip.pace);
    }
    return works;
  }
  function plan(story){
    const rows=approved(story);
    return rows&&rows.map((row,i)=>survey(i,row));
  }
  // 公式の区間距離を弧長にする。杭の横移動と標高差に使ったぶん、前進成分だけを短くする。
  // 走破時計から区間内の位置を引くときも、どの案も同じ計測線を同じ時刻に通過する。
  function course(race){
    if(!race?.shintoProgram||race.id!=='race_lapan_shinto_grand'||!race.shintoRoad)return null;
    const plans=plan({works:{built:race.shintoRoad}});
    if(!plans)return null;
    const result=trace(plans);
    // 観戦案内から来た各組が町へ運ぶ幟。開催時に記録した応援席だけ。
    result.survey.readers=plans.flatMap(({stands},i)=>{
      const q=Array.isArray(race.shintoReaders)&&race.shintoReaders.find(m=>m?.i===i&&
        stands.some(s=>s.id===m.id&&s.post===m.post&&s.ok));
      return q?[q.id]:[];
    });
    return result;
  }
  // 開通した区間だけの確認飛行。工事前の隣区間は助走のための接線だけを持つ。
  // race や works.built には書き出さず、全線開通の判定には使わない。
  function inspection(works,i){
    if(![0,1,2].includes(i))return null;
    const approved=survey(i,works?.built?.[i]);
    if(!approved?.ok)return null;
    const plans=sections.map((_,k)=>k===i?approved:{
      curve:()=>0,stands:[],brace:0,extra:0,drift:[0,0,0,0,0]
    });
    const route=trace(plans);
    route.survey.inspect=i;
    return route;
  }
  function trace(plans){
    const scale=.52,metres=SHINGAN_SEGS.reduce((n,d)=>n+d.len,0),length=scale*metres;
    const edge=[0];
    for(const part of SHINGAN_SEGS)edge.push(edge.at(-1)+part.len);
    const uAt=(i,t)=>(edge[i+1]+SHINGAN_SEGS[i+1].len*t)/metres;
    const f=(t)=>between(t,0,1),lateral=.31;
    const slope=(i,t)=>i===0?-5*f(t*6):i===1?-5+81*f(t):76-76*f(t);
    const N=metres,px=new Float64Array(N+1),py=new Float64Array(N+1),pz=new Float64Array(N+1),angle=new Float64Array(N+1);
    const sectionsAt=[];
    for(let m=1;m<=N;m++){
      const i=m<edge[1]?-1:m<edge[2]?0:m<edge[3]?1:m<edge[4]?2:3;
      if(i>=0&&i<3){
        const t=(m-edge[i+1])/SHINGAN_SEGS[i+1].len;
        pz[m]=plans[i].curve(t)/100*SHINGAN_SEGS[i+1].len*scale*lateral;
        py[m]=slope(i,t);
      }
      const dz=pz[m]-pz[m-1],dy=py[m]-py[m-1];
      px[m]=px[m-1]+Math.sqrt(Math.max(0,scale*scale-dz*dz-dy*dy));
    }
    for(let m=1;m<N;m++)angle[m]=Math.atan2(pz[m-1]-pz[m+1],px[m+1]-px[m-1]);
    const middle=px[N]/2;
    function point(s,offset=0){
      const m=clamp(s/scale,0,N),i=Math.min(N-1,Math.floor(m)),q=m-i;
      const yaw=angle[i]+(angle[i+1]-angle[i])*q;
      const x=px[i]+(px[i+1]-px[i])*q-middle+(s-m*scale);
      const y=py[i]+(py[i+1]-py[i])*q;
      const z=pz[i]+(pz[i+1]-pz[i])*q;
      return {x:x+Math.sin(yaw)*offset,y,z:z+Math.cos(yaw)*offset,yaw};
    }
    for(let i=0;i<3;i++)sectionsAt.push({a:uAt(i,0),b:uAt(i,1),span:SHINGAN_SEGS[i+1].len*scale});
    const section=p=>p<sectionsAt[0].a||p>=sectionsAt[2].b?-1:p<sectionsAt[0].b?0:p<sectionsAt[1].b?1:2;
    const mix=(p,i)=>between(p,sectionsAt[i].a-.018,sectionsAt[i].a+.018)*(1-between(p,sectionsAt[i].b-.018,sectionsAt[i].b+.018));
    return {grand:false,point,distance:p=>p*length,start:-230,end:length+240,
      survey:{plans,sectionsAt,uAt,mix,section,length,metres,slope,lateral}};
  }
  root.ShintoWorks={sections,site,posts,bed,forces,survey,gauge,valid,fresh,copy,same,read,memories,count,approved,plan,clamp,between,course,inspection,recordTime,faster};
})(window);
