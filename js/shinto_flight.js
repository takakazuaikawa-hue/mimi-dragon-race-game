// ポロの開通飛行。プレイヤーの道を渡って、三班が結んだ十五の鈴を鳴らす。
// 競走に参加しない時間にだけ開く。プレイヤーが動かすのはポロ一頭。
(function(root){
  'use strict';
  const W=root.ShintoWorks,{clamp,site,between}=W;
  const positions=[[-4,6,9,2,-7],[-8,-1,9,4,-8],[7,10,-2,-9,4]];
  const height=(s,d)=>5.15+s.mix(d/s.length,2)*2.05;
  function layout(course){
    const s=course.survey,goals=[];
    for(let i=0;i<3;i++)for(let j=0;j<5;j++){
      const t=site(j),d=s.uAt(i,t)*s.length,plan=s.plans[i],sign=plan.curve(.36)<0?-1:1;
      // 施工班が補強した場所は通れる幅が広い。島の外へ膨らむ向きで鈴も左右反転。
      const special=W.posts(plan).includes(j+1);
      const x=clamp(positions[i][j]*sign+plan.drift[j]*.32,-11,11);
      const r=special?6:j===0&&i===0?5.5:4.4;
      const mark=plan.stands.find(m=>m.post===j&&m.id!=='poro');
      goals.push({i,j,d,x,r,special,hit:null,perfect:false,who:mark?.id,reach:mark?.ok?r:1.8});
    }
    if(s.inspect!=null)return goals.filter(g=>g.i===s.inspect);
    // 最後の直線で、鳴らし損ねた鈴を島の人が差し出す。既に揃っていれば祝奏。
    [-7,5,10,-3].forEach((x,j)=>goals.push({i:3,j,d:s.length-284+79*j,x,r:5.5,special:true,hit:null,perfect:false}));
    return goals;
  }
  function create(course){
    const goals=layout(course),s=course.survey;
    const short=s.inspect!=null,limit=short?goals[4].d+29:s.length;
    const start=short?Math.max(goals[0].d-98,s.length*s.sectionsAt[s.inspect].a-16):goals[0].d-128;
    return {course,short,limit,landed:false,d:start,x:0,v:0,target:0,speed:36,t:0,phase:0,bank:0,
      friends:[],score:0,chain:0,best:0,perfect:0,bits:0,missed:[],rescued:0,goals,next:0,stamp:-10,end:s.length,done:false};
  }
  function step(s,delta,ring){
    const c=s.course,L=c.survey.length;
    // 低い描画頻度でも鈴を横切った時点の横位置を補間し、連続して判定する。
    for(let a=0;a<delta&&!s.done&&!s.landed;){
      const dt=Math.min(1/90,delta-a);a+=dt;
      const d=s.d,x=s.x;
      s.t+=dt;
      const fall=c.survey.mix(d/L,2),rise=c.survey.mix(d/L,1);
      const boost=s.t-s.stamp<.54&&s.goals[s.next-1]?.perfect;
      const speed=36+fall*9-rise*3+between(d/L,.81,.93)*17+Math.min(10,s.chain*1.5)+(boost?6:0);
      s.speed+=(speed-s.speed)*(1-Math.exp(-dt*4));
      const bend=(c.point(d+6).yaw-c.point(d-6).yaw)/12;
      const push=clamp(bend*s.speed*s.speed,-45,45);
      s.v+=((s.target-x)*99-17*s.v+push)*dt;s.v=clamp(s.v,-35,35);
      s.x=clamp(x+s.v*dt,-16,16);
      s.bank+=(clamp(s.v*.032-push*.015,-1,1)-s.bank)*(1-Math.exp(-dt*9));
      s.d+=s.speed*dt;s.phase+=dt*(8+rise*2.8-fall*2.4+s.chain*.16);
      const g=s.goals[s.next];
      if(g&&s.d>=g.d){
        g.offset=x+(s.x-x)*(g.d-d)/(s.d-d)-g.x;
        const diff=Math.abs(g.offset);
        g.when=s.t-(s.d-g.d)/s.speed;g.pass=Math.round(g.when*10);
        g.hit=diff<=g.r;g.perfect=diff<=1.48;s.stamp=s.t;
        if(g.hit){
          const id=g.i<3?s.next:s.missed.shift();
          if(id!=null){s.bits|=1<<id;s.score++;if(g.i===3)s.rescued++}
          // 応援席があれば輪全体が合図の範囲になる。席がなくても中心を狙えば届く。
          // 町では取り戻した鈴の主が走り込む。余った祝奏も中心なら一頭に届く。
          const call=g.i<3?(diff<=g.reach?g.who:null):s.goals[id]?.who||
            (g.perfect?s.goals.find(a=>a.who&&!s.friends.includes(a.who))?.who:null);
          if(call&&!s.friends.includes(call)){s.friends.push(call);g.called=call}
          s.chain++;if(g.perfect)s.perfect++;
        }else{
          if(g.i<3)s.missed.push(s.next);
          s.chain=0;
        }
        s.best=Math.max(s.best,s.chain);s.next++;ring?.(g);
      }
      if(s.d>=s.limit){
        const time=Math.round((s.t-(s.d-s.limit)/s.speed)*10);
        s.d=s.limit;
        if(s.short)s.landed=true;
        else{
          s.done=true;
          if(s.score===15)s.pace=s.goals.map(g=>g.pass).concat(time);
        }
      }
    }
  }
  // 伴走者は設営した旗の前後だけ姿を見せ、町では呼べた竜が合流する。
  // d は開通飛行の距離。公式戦の並び・時計・能力は一切使わない。
  // 開通した道での並走撮影。競走や飛行中の個体とは別に、時刻だけで再現できる。
  const partners=['raiou','glaze','fugaku','goka','yomi','souten','phenix'];
  function tandem(c,id,zone,seconds){
    const index=partners.indexOf(id),u=c.survey;
    if(index<0||!Number.isInteger(zone)||zone<0||zone>3||!Number.isFinite(seconds))return null;
    const t=clamp(seconds,0,5),phase=(t-2.5)*Math.PI/5;
    // 飛び出して待つ、後ろから追いつく、いったん譲って抜き返す。
    const q=[-Math.sin(phase),.65*Math.sin(phase),-.8*Math.sin(phase),Math.sin(2.5*phase+.7),
      Math.sin(phase-.42),Math.sin(phase*1.75-.25),Math.sin(phase-.66)][index];
    const gap=q*6,ground=id==='fugaku';
    const stand=u.plans[zone]?.stands.find(m=>m.id===id);
    const spot=stand?clamp(site(stand.post),.39,.67):.5;
    const center=zone===3?streetPhoto*u.length:u.uAt(zone,spot)*u.length;
    const d=center+(t-2.5)*15-gap/2,h=ground?0:3.35+Math.sin(3*t)*.4+(id==='yomi'?3*(1-between(t,1,3)):0);
    return {course:c,d,x:3.35,end:u.length,t:t+3,phase:t*8+1.7,speed:36,stamp:-10,
      friends:[],next:0,goals:[],angle:0,bank:.12*Math.sin(t*4),pair:{id,d:d+gap,x:-3.35,y:h,ground,zone,gap}};
  }
  function company(s){
    if(s.pair)return [s.pair];
    const here=[];
    const lanes=[-8,8,-14,14,-6,6,0],ahead=[10,12,24,26,34,36,49];
    for(const g of s.goals){
      if(!g.who)continue;
      const id=g.who,ground=id==='fugaku',a=s.d-g.d;
      const called=s.friends.indexOf(id);
      const side=g.x>0?-1:1;
      // 工区の練習も、鈴が届いた子は区間の出口で合流する。
      // 鈴に触れた直後は元の伴走位置から滑らかに並ぶ。通常の一周・一輪練習は別。
      if(s.short&&s.practiceGate==null&&called>=0&&s.limit-s.d<76){
        const close=between(s.d,Math.max(s.limit-76,g.d),s.limit);
        const bend=close*close*(3-2*close);
        const lead=called===2?16:10;
        const lane=called===2?0:called===1?6.6:-6.6;
        const entry=id==='goka'?8+between(a,-20,22)*11:id==='souten'?10:12;
        const fly=g.i===2?7:2.6,out=between(a,6,93);
        const startX=a>=93?lane:g.x*(1-out)+side*(7.8+out*6);
        const startY=fly+(id==='phenix'?out*5:0);
        const x=clamp(s.x*.82,-9,9)+lane;
        here.push({id,d:s.d+(1-bend)*(entry+out*63)+bend*lead,
          x:startX*(1-bend)+x*bend,y:ground?0:startY*(1-bend)+bend*(called===2?11:7),ground});
      }else if(s.d>s.end-299&&called>=0){
        const bell=s.goals.find(m=>m.called===id);
        const t=between(s.d,Math.max(s.end-299, (bell?.d||0)-8),Math.max(s.end-213,(bell?.d||0)+26));
        const x=lanes[called],y=ground?0:2.5+Math.floor(called/2)*1.72;
        here.push({id,d:s.d+ahead[called]+(1-t)*(84+called*6),x:x+(1-t)*(x<0?-3:3),y,ground});
      }else if(a>-107&&a<93&&s.d<s.end-299){
        const approach=1-between(a,-107,-6),out=between(a,6,93);
        const lead=(id==='goka'?8+between(a,-20,22)*11:id==='souten'?23-13*between(a,-75,4):12);
        const fly=g.i===2?7:2.6;
        const y=ground?0:fly+(id==='yomi'?approach*13:0)+(id==='phenix'?out*5:0);
        const d=s.d+lead+approach*(id==='raiou'?65:41)+out*(called>=0?63:94);
        const x=g.x*(1-approach)*(1-out)+side*(7.8+approach*5+out*6);
        here.push({id,d,x,y,ground});
      }
    }
    return here;
  }
  // 開通記念の一枚。門前町の店から撮影。先着を競うレースの記録とは分ける。
  const streetPhoto=.8786;
  function groupShot(s){
    const slots=[[3,5,0],[-7,2,1.6],[7,-3,1.7],[-12,-5,6.05],[5,-7,5.85],[-10,-10,10.3],[0,-10,10.05]];
    const friends=s.friends.slice().sort((a,b)=>Number(b==='fugaku')-Number(a==='fugaku'));
    const origin=streetPhoto*s.end;
    return friends.map((id,i)=>{
      const [d,x,y]=slots[i+(friends[0]==='fugaku'?0:1)];
      return {id,d:origin+d,x,y,ground:id==='fugaku'};
    });
  }
  // 飛行の取材フィルム。最新の一周を開いている間だけ保持。再生では判定を呼ばない。
  function film(){
    const samples=[],fields=['d','x','phase','speed','bank','v','target'];
    function expose(s){
      const last=samples.at(-1);
      if(last&&s.t-last.t<1/60&&!s.done&&last.next===s.next)return;
      const sample={t:s.t,next:s.next};
      for(const key of fields)sample[key]=s[key];
      samples.push(sample);
    }
    function frame(s,seconds,angle=null){
      const t=clamp(seconds,0,s.t);
      let a=0,b=samples.length-1;
      while(a+1<b){
        const k=(a+b)>>1;
        if(samples[k].t<t)a=k;else b=k;
      }
      const left=samples[a],right=samples[b];
      const q=right.t===left.t?0:(t-left.t)/(right.t-left.t);
      const out={course:s.course,end:s.end,goals:s.goals,t,angle,review:true,stamp:-10,next:0,friends:[]};
      for(const key of fields)out[key]=left[key]+q*(right[key]-left[key]);
      for(const g of s.goals){
        if(g.d>out.d)break;
        if(g.called)out.friends.push(g.called);
        out.next++;out.stamp=g.when;
      }
      return out;
    }
    // 直前の輪を抜けた時の勢いと横滑りも持ってくる。一周の成績は読み取り専用。
    function cut(trip,k){
      const prev=trip.goals[k-1],goal=trip.goals[k];
      const start=Math.max(prev?prev.when+.045:0,goal.when-2.45);
      const entry=frame(trip,start),run=create(trip.course);
      for(const key of fields)run[key]=entry[key];
      run.t=start;run.next=k;run.practiceGate=k;run.short=true;run.limit=Math.min(run.end,goal.d+25);
      for(let j=0;j<k;j++){
        const g=trip.goals[j];
        run.goals[j]={...g};
        if(g.called)run.friends.push(g.called);
        run.chain=g.hit?run.chain+1:0;
        if(j<15&&!g.hit)run.missed.push(j);
        if(j>=15&&g.hit)run.missed.shift();
      }
      run.stamp=prev?.when??-10;
      return run;
    }
    return {expose,frame,cut};
  }
  // 最初の輪がカーブの向こうにあると、右に操るべき時に左に見える。
  // 離陸前はポロと同じ横位置で最初の輪を通る線にカメラを合わせ、近づいたら通常の追走へ。
  function firstView(s,eye,look,dist){
    const g=s.goals?.[0];if(s.next||s.pair||!g||s.angle!=null||s.t>=1.85)return;
    const pt=s.course.point(s.d,s.x),ahead=s.course.point(g.d,s.x);
    const dir=Math.atan2(ahead.z-pt.z,ahead.x-pt.x),ux=Math.cos(dir),uz=Math.sin(dir);
    const mix=1-between(s.t,.28,1.85);
    eye.x+=(pt.x-dist*ux-eye.x)*mix;
    eye.z+=(pt.z-dist*uz-eye.z)*mix;
    const bias=(17+dist)*.006*s.x;
    look.x+=(pt.x+17*ux+bias*uz-look.x)*mix;
    look.z+=(pt.z+17*uz-bias*ux-look.z)*mix;
  }
  function stage(T,scene,c,s,texture,shadows,wake,quiet){

    const rig=root.RondoPoro.create(T),body=rig.group;
    scene.add(body);body.scale.setScalar(1.46);
    const wings=rig.wings.map(({wrist,end})=>({mesh:wrist,end}));
    const pilot=new Map([['poro',{wings}]]);
    // 走路の傾斜に沿う柔らかな影。翼端は羽ばたきに合わせて胴から離れる。
    const shadow=new T.Group(),stamp=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
    const shade=new T.Mesh(stamp,shadows);shade.scale.set(3.5,1,1.94);
    const tips=[-1,1].map(side=>{
      const part=new T.Mesh(stamp,shadows);
      part.rotation.y=side*.41;shadow.add(part);return part;
    });
    shadow.add(shade);shadow.renderOrder=1;scene.add(shadow);
    const tint=(color)=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
    const gilded=new T.MeshPhongMaterial({color:0xffc548,emissive:0x9f4b0a,specular:0xffffda,shininess:30});
    const rim=tint(0xfff4ae),ribbon=tint(0xb51d18),brass=tint(0xd48812),throat=tint(0x692b14);
    const hoop=new T.TorusGeometry(1,.046,7,56),fillet=new T.TorusGeometry(.94,.012,5,56);
    const pendant=new T.SphereGeometry(.28,10,8),lip=new T.TorusGeometry(.8,.09,6,19);
    const shape=new T.LatheGeometry([[0,.99],[.36,.91],[.53,.63],[.63,.05],[.85,-.32],[.8,-.37],[.01,-.36]].map(p=>new T.Vector2(...p)),22);
    function mesh(p,g,m,x=0,y=0,z=0){const a=new T.Mesh(g,m);a.position.set(x,y,z);p.add(a);return a}
    const silk=new T.PlaneGeometry(.32,1.66);
    const markers=s.goals.map(g=>{
      const pt=c.point(g.d,g.x),p=new T.Group();scene.add(p);
      p.position.set(pt.x,pt.y+height(c.survey,g.d),pt.z);p.rotation.y=pt.yaw-Math.PI/2;
      const edge=mesh(p,hoop,g.special?rim:gilded);edge.scale.setScalar(g.r);
      mesh(p,fillet,rim).scale.setScalar(g.r);
      const bell=mesh(p,shape,gilded,0,g.r-1.23);
      mesh(bell,lip,brass,0,-.32).rotation.x=Math.PI/2;
      mesh(bell,pendant,throat,0,-.45);
      for(const k of [-1,1])mesh(bell,silk,ribbon,k*.5,-1.05).rotation.z=k*.32;
      return {p,bell,edge};
    });
    const bit=new T.PlaneGeometry(.28,.62);
    const scrap=new T.Object3D();
    const pieces=[rim,ribbon,gilded].map((material,j)=>{
      const batch=new T.InstancedMesh(bit,material,j===2?10:11);
      batch.frustumCulled=false;batch.visible=false;scene.add(batch);
      return batch;
    });
    const center=new T.Vector3();
    return (s,cam,focus)=>{
      if(s.done){
        if(wake)wake.mesh.visible=false;
        for(const {p} of markers)p.visible=false;
        for(const bit of pieces)bit.visible=false;
        const pos=c.point(streetPhoto*s.end,9);
        body.position.set(pos.x+6,5.25,pos.z);body.rotation.set(.02,-Math.PI/2-.17,-.1,'YXZ');
        rig.pose(1.72,1,.39,.02,1);
        shadow.position.set(pos.x+6,.1,pos.z);shadow.rotation.set(0,0,0);
        const dist=37;
        cam.position.set(pos.x+18,6.4,32.32);
        focus.set(pos.x,6.1,0);
        cam.fov=2*Math.atan(Math.max(18,25/cam.aspect)/2/dist)*180/Math.PI;
        cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld();
        cam.projectionMatrix.elements[9]=0;
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        return;
      }
      const {d,x,bank,t}=s,pt=c.point(d,x),ahead=c.point(d+12,x*.55),behind=c.point(d-14,x*.55);
      const y=pt.y+(s.pair?4.6:height(c.survey,d)),pitch=Math.atan2(ahead.y-behind.y,26);
      body.position.set(pt.x,y+.11*Math.sin(s.phase),pt.z);
      body.rotation.set(pitch,pt.yaw-Math.PI/2-bank*.2,-bank*.76,'YXZ');
      rig.pose(s.phase,t,bank,pitch,1-.55*c.survey.mix(d/s.end,2));
      const grade=Math.atan2(c.point(d+1).y-c.point(d-1).y,2);
      shadow.position.set(pt.x,pt.y+.11,pt.z);
      shadow.rotation.set(0,pt.yaw,grade,'YZX');
      const spread=1-.53*Math.sin(s.phase)**2;
      for(let j=0;j<2;j++){
        tips[j].position.set(-.33,0,(j?1:-1)*spread*2.12);
        tips[j].scale.set(1.64,1,spread*1.73);
      }
      const sprint=between(d/s.end,.78,.87)*(1-between(d/s.end,.962,1));
      const rush=between(s.speed,40,68);
      const flash=quiet||!s.goals[s.next-1]?.perfect?0:1-between(t-s.stamp,.06,.58);
      const wide=between(cam.aspect,.71,1.55);
      const dist=clamp(14/cam.aspect,15.5,20)-sprint*(3.35-wide*1.5),base=c.point(d-dist,x*.81);
      cam.position.set(base.x,base.y+height(c.survey,d)+6.2-sprint*3.15,base.z);
      cam.fov=clamp(46/cam.aspect,56,67)+rush*4.8+flash*1.6;cam.updateProjectionMatrix();
      const far=c.point(d+17,x*.75);
      // 急な折り返しでもポロを画面に残す。視点の横振りは画角から制限する。
      const along=17/dist,lead=Math.max(1.5,cam.aspect*3.3);
      const directZ=pt.z+(pt.z-base.z)*along;
      focus.set(far.x,far.y+height(c.survey,d)+1.4-sprint*2,clamp(far.z,directZ-lead,directZ+lead));
      firstView(s,cam.position,focus,dist);
      if(s.angle!=null){
        // 顔を横切る柱や屋根を避け、旋回の中心を常にポロの体に置く。
        const angle=s.angle-pt.yaw;
        const radius=8.2;
        cam.position.set(pt.x+radius*Math.cos(angle),y+1.32+pitch*6*Math.cos(s.angle),pt.z+radius*Math.sin(angle));
        focus.set(pt.x,y+.34,pt.z);
        cam.fov=Math.min(94,2*Math.atan(Math.max(6.6,10.6/cam.aspect)/(2*radius))*180/Math.PI);
        cam.updateProjectionMatrix();
      }
      if(s.pair){
        const b=s.pair,other=c.point(b.d,b.x);
        focus.set((pt.x+other.x)/2,(y+other.y+b.y+1.6)/2,(pt.z+other.z)/2);
        const base=c.point((d+b.d)/2+17,1.7);
        cam.position.set(base.x,focus.y+2.55,base.z);
        cam.fov=2*Math.atan(Math.max(12.6,16/cam.aspect)/34)*180/Math.PI;
        cam.updateProjectionMatrix();
      }
      cam.lookAt(focus);cam.updateMatrixWorld();
      // 画面を横にすると、上り坂では尾がフレームの外に出る。消失点だけを上げ、
      // 翼や次の輪の遠近と、プレイヤーの横方向の狙いは変えない。
      center.copy(body.position).project(cam);
      const crop=Math.max(0,-center.y-(.255-.046*wide));
      if(crop&&!s.pair){
        cam.projectionMatrix.elements[9]-=crop;
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      }
      const last=s.goals[s.next-1],elapsed=t-s.stamp;
      for(const [k,{p,bell,edge}] of markers.entries()){
        if(s.pair){p.visible=false;continue}
        const g=s.goals[k],gap=g.d-d;
        p.visible=s.angle==null&&(s.practiceGate==null||s.practiceGate===k)&&gap<205&&gap> -dist*.76;
        if(!p.visible)continue;
        const pop=g.hit&&k<s.next?Math.min(1,elapsed*3):0;
        p.scale.setScalar(1+pop*.6);bell.rotation.z=.22*Math.sin(t*4+k)+pop;
        edge.material=(g.hit&&k<s.next)||g.special?rim:gilded;
      }
      const scatter=s.angle==null&&(s.practiceGate==null||s.next>s.practiceGate)&&!!last?.hit&&elapsed<.65;
      for(const batch of pieces)batch.visible=scatter;
      if(scatter){
        for(let i=0;i<32;i++){
          const a=i*2.399,b=elapsed*(5+i%8),p=c.point(d+3-elapsed*14,last.x+(2+b)*Math.cos(a));
          scrap.position.set(p.x,p.y+height(c.survey,d)+(2+b)*Math.sin(a)-b*elapsed*.55,p.z);
          scrap.rotation.set(i+t*4,i*3+t*11,a+elapsed*5);
          scrap.updateMatrix();pieces[i%3].setMatrixAt(Math.floor(i/3),scrap.matrix);
        }
        for(const batch of pieces)batch.instanceMatrix.needsUpdate=true;
      }
      // 空気の筋は過去の翼端の位置に残す。左右の旋回、羽ばたき、加速で異なる。
      wake?.update(t,.29*rush+.38*flash,cam,pilot,['poro'],quiet||s.landed);
      center.copy(body.position).project(cam);s.screen=[.5+.5*center.x,.5-.5*center.y];
    };
  }
  const pictures=new Map();
  function pic(name){
    if(!pictures.has(name)){
      const im=new Image();im.src='images/story/late/'+name+'.webp';pictures.set(name,im);
    }
    return pictures.get(name);
  }
  // 軽量表示でも同じ弧長、鈴の座標、ポロの羽ばたきと判定を使う。
  function flat(ctx,s,w,h,vista){
    const {course:c,d,x}=s,p=d/s.end;
    const a=c.point(d-18,x*.81),b=c.point(d+17,x*.75),f=Math.min(h*.85,w*1.12);
    const player=c.point(d,x),direct=player.z+(player.z-a.z)*17/18;
    b.z=clamp(b.z,direct-1.5,direct+1.5);
    firstView(s,a,b,18);
    const yaw=Math.atan2(b.z-a.z,b.x-a.x),tilt=(b.y-a.y)/35;
    const horizon=h*(.41-.079*between(w/h,.74,1.7));
    function point(k,z,y=0){
      const q=c.point(k,z),u=q.x-a.x,v=q.z-a.z,dist=Math.max(1,u*Math.cos(yaw)+v*Math.sin(yaw)),scale=f/dist;
      return [w*.5+(v*Math.cos(yaw)-u*Math.sin(yaw))*scale,horizon+(a.y+height(c.survey,d)+6-q.y-y+tilt*dist)*scale,scale];
    }
    // 同じ神域の朝景に帰る。背景を切り替えるたびに水面や坂まで急に変えない。
    const srf=c.survey,gate=srf.sectionsAt[2].b;
    const env=[...W.sections.map(d=>pic('course_'+d.id+'_view')),vista];
    const rear=(bg,alpha)=>{
      if(!bg?.naturalWidth||alpha<=0)return;
      // 入り江の写真の砂浜は高さの54%付近。投影した水面のすぐ上に合わせる。
      const lagoon=bg===env[0];
      const scale=Math.max(w/bg.width,lagoon?horizon/(.56*bg.height):h/bg.height);
      ctx.globalAlpha=alpha;
      ctx.drawImage(bg,(w-bg.width*scale)*(.5+.37*Math.sin(yaw)),lagoon?horizon-bg.height*scale*.56:(h-bg.height*scale)*.45,bg.width*scale,bg.height*scale);
      ctx.globalAlpha=1;
    };
    ctx.fillStyle='#95c1d4';ctx.fillRect(0,0,w,h);
    rear(env[0],1);
    for(let j=0;j<3;j++){
      const end=srf.sectionsAt[j].b;
      rear(env[j+1],between(p,end-.028,end+.003));
    }
    const basalt=pic('course_basalt'),sea=pic('course_water'),crag=pic('course_grit'),stone=pic('shinto_road'),wood=pic('course_tiles');
    const zones=srf.sectionsAt,slab=W.posts(srf.plans[1]).map(j=>srf.uAt(1,site(j-1)));
    // 近くの海だけを走路の幅に切ると、空中に水の板が浮いて見える。
    // 水平線まで水を延ばし、目印の外でも波をつなぐ。
    const atSea=1-between(p,zones[0].b-.028,zones[0].b);
    if(atSea&&sea.naturalWidth){
      const line=Math.round(horizon);
      const mist=ctx.createLinearGradient(0,line,0,line+h*.16);
      mist.addColorStop(0,'#b4dfe7b5');mist.addColorStop(1,'#17afba00');
      ctx.globalAlpha=atSea;
      ctx.drawImage(sea,0,line,w,h-line);
      ctx.fillStyle=mist;ctx.fillRect(0,line,w,h*.16);ctx.globalAlpha=1;
    }
    const rail=[];
    const stroke=(x,y,X,Y,width,col)=>{
      ctx.lineWidth=width;ctx.strokeStyle=col;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
    };
    for(let k=Math.floor((d+230)/2)*2;k>d-15;k-=2){
      const [l,t,ls]=point(k,-22),[r,u,rs]=point(k,22),[l1,t1]=point(k-2,-22),[r1,u1]=point(k-2,22);
      if(Math.min(t,u)>h*1.3||r<=l||t1<=t&&u1<=u)continue;
      const v=k/s.end,j=v<zones[0].b?0:v<zones[1].b?1:v<gate?2:3;
      if(s.short&&srf.inspect===0&&j!==0)continue;
      const paved=j===3||j===1&&slab.some(pos=>Math.abs(pos-v)<.036);
      const tex=j===0?sea:paved?stone:j===2?wood:crag;
      ctx.globalAlpha=1-between(k-d,134,228);
      if(j===0&&sea.naturalWidth){
        const y=(t+u)*.5,h2=(t1+u1)*.5-y;
        if(h2>0)ctx.drawImage(sea,0,(1-(k%64+2)/64)*sea.height,sea.width,sea.height/32,(l+r)*.5-w*1.8,y,w*3.6,h2+1);
        if(k%10===0){
          stroke(l,t,l1,t1,Math.max(1,ls*.46),'#f9e7ac');stroke(r,u,r1,u1,Math.max(1,rs*.46),'#f9e7ac');
        }
        continue;
      }
      // 海から見た取り付け道路。水際に近づくまで岩を低くし、桟橋の両側に波を走らせる。
      const inland=j===1?k-zones[0].b*s.end:Infinity;
      if(j===1||j===3){
        // 峠の切り通し、町の軒下まで地面を伸ばす。崖際に青空が入らないようにする。
        for(const sign of [-1,1]){
          const [X,Y]=sign<0?[l,t]:[r,u],[U,V]=sign<0?[l1,t1]:[r1,u1];
          const [R,B]=point(k,sign*27,-.6);
          const [S,D]=point(k-2,sign*27,-.6);
          ctx.fillStyle=j===1?'#53453a':'#695449';
          ctx.beginPath();ctx.moveTo(X,Y-1);ctx.lineTo(R,B-1);ctx.lineTo(S,D+1);ctx.lineTo(U,V+1);ctx.closePath();ctx.fill();
          if(j===1&&basalt.naturalWidth){
            const ridge=z=>(7+3.8*Math.sin(z*.083+sign)+.61*Math.sin(z*.63)+1.2*Math.cos(z*.137))*between(inland,2,52);
            // 稜線に沿って切片を傾けて、画面の両脇に階段状のすき間が出るのを防ぐ。
            const [ax,ay]=point(k,sign*24,ridge(k)),[bx,by]=point(k-2,sign*24,ridge(k-2));
            const base=point(k-1,sign*24,-2);
            const rise=by-ay,wide=bx-ax,extent=base[1]-(ay+by)*.5;
            if(Math.min(ax,bx)<w&&Math.max(ax,bx)>0&&extent>0&&Math.abs(wide)>.02){
              ctx.save();
              ctx.transform(wide,rise,0,extent,ax,ay);
              ctx.drawImage(basalt,(k-2)%32*basalt.width/32,0,basalt.width/16,basalt.height,
                -.025,0,1.05,1.14);
              ctx.restore();
            }
          }
          stroke(X,Y,U,V,Math.max(1,ls*.32),'#d4b677');
          if(inland<30){
            stroke(R,B,S,D,Math.max(1,ls*(1.6+.42*Math.sin(k+s.t*5))),'#e2ffff88');
            if(k%10===0){
              stroke(X,Y,X,Y-ls*3,Math.max(1,ls*.48),'#774429');
              stroke(X,Y-ls*3,X,Y-ls*3.9,Math.max(1,ls*.5),'#ffdf82');
            }
          }
        }
      }
      ctx.save();
      // 四角の遠い二点を結ぶ軸に原画の切片を乗せる。
      ctx.beginPath();ctx.moveTo(l,t-.5);ctx.lineTo(r,u-.5);ctx.lineTo(r1,u1+.8);ctx.lineTo(l1,t1+.8);ctx.closePath();
      ctx.clip();
      const H=Math.max(1,(t1+u1-t-u)*.5);
      ctx.transform(r-l,u-t,(r1+l1-r-l)*.5,H,l,t);
      ctx.fillStyle=['#218698','#80644d','#976440','#685449'][j];ctx.fillRect(-.3,-1,1.6,3);
      if(tex.naturalWidth){
        const swatch=tex===wood;
        const w0=swatch?.48:1,h0=swatch?.48:1;
        ctx.drawImage(tex,swatch?.51*tex.width:0,((swatch?.01:0)+h0*(1-(k%64+2)/64))*tex.height,
          tex.width*w0,tex.height*h0/32,-.046,-.07,1.092,1.18);
      }
      if(j===2){
        ctx.fillStyle=k%4?'#6136173b':'#7b4b2c37';ctx.fillRect(-.2,-1,1.4,3);
        ctx.fillStyle='#271305b0';ctx.fillRect(0,0,1,.058);
        for(const side of [.04,.952])ctx.fillRect(side,0,.008,1);
      }
      ctx.restore();
      if(j===2){
        for(const [x,y,z] of [[l,t,ls],[r,u,rs]]){
          const q=(v-zones[2].a)/(gate-zones[2].a),top=y-z*(4+18*(q*2-1)**2);
          if(k%16===0)stroke(x,y,x,top,Math.max(1,z*.2),'#613420');
          if(rail[x===l?0:1])stroke(x,top,...rail[x===l?0:1],Math.max(1,z*.32),'#633920');
          rail[x===l?0:1]=[x,top];
        }
      }
      if(k%10===0){
        stroke(l,t,l1,t1,Math.max(1,ls*.46),'#f9e7ac');stroke(r,u,r1,u1,Math.max(1,rs*.46),'#f9e7ac');
      }
    }
    ctx.globalAlpha=1;
    root.ShintoStreet.passage(ctx,s,point,w,h);
    // 軽量版でも同じ七頭が同じ地点で走る。横顔は通常中継の翼と足のリグを使う。
    for(const ally of company(s).sort((a,b)=>b.d-a.d)){
      if(!_rcRigV2Ok(ally.id))continue;
      const [X,Y,z]=point(ally.d,ally.x,ally.y);
      const size=4.3*z/(RC_DSP_H*(RC_SIZE_MUL[ally.id]||1)),foot=ally.ground;
      const half=rcDragonSpriteHalfW(ally.id,size);
      ctx.save();ctx.translate(X,Y);ctx.scale(ally.x>0?-.87:.87,1);
      rcDrawDragonRigV2(ctx,{id:ally.id,x:half,y:0,gait:foot?ally.d*1.5:s.t*5.2,grounded:foot,scale:size});
      ctx.restore();
    }
    for(let k=s.practiceGate??(s.goals.length-1);k>=s.next;k--){
      const g=s.goals[k];if(g.d>d+215)continue;
      const [u,v,scale]=point(g.d,g.x,height(c.survey,g.d));
      ctx.save();ctx.translate(u,v);ctx.scale(scale,scale);
      ctx.beginPath();ctx.arc(0,0,g.r,0,Math.PI*2);
      ctx.lineWidth=.55;ctx.strokeStyle='#793b1b';ctx.stroke();
      ctx.lineWidth=.32;ctx.strokeStyle=g.special?'#fff9ba':'#ffcb49';ctx.stroke();
      ctx.translate(0,-g.r+1.1);ctx.rotate(.2*Math.cos(s.t*4));
      ctx.fillStyle='#bb2518';ctx.fillRect(-.19,.2,.38,1.5);
      ctx.fillStyle='#ffc548';ctx.beginPath();ctx.arc(0,0,.8,Math.PI,Math.PI*2);ctx.lineTo(.96,.5);ctx.lineTo(-.96,.5);ctx.fill();ctx.restore();
    }
    const [u,v,scale]=point(d,x,height(c.survey,d)),sheet=pic('rondo_airstrip');
    s.screen=[u/w,v/h];
    if(sheet.naturalWidth){
      const [sx,sy]=point(d,x);
      ctx.save();ctx.translate(sx,sy);ctx.scale(scale*2.58,scale*.86);
      const blur=ctx.createRadialGradient(0,0,0,0,0,1);
      blur.addColorStop(0,'#140b29a0');blur.addColorStop(1,'#140b2900');
      ctx.fillStyle=blur;ctx.fillRect(-1,-1,2,2);ctx.restore();
      ctx.save();ctx.translate(u,v);ctx.rotate(s.bank*.68);
      const frame=Math.floor(s.phase*12/Math.PI)%24,size=scale*7.3;
      ctx.drawImage(sheet,frame%6*384,Math.floor(frame/6)*320,384,320,-size*.5,-size*5/12,size,size*5/6);ctx.restore();
    }
  }
  function portrait(id){
    const key='runner_'+id;
    if(!pictures.has(key)){
      const im=new Image();im.src='images/dragons/'+id+'.png';pictures.set(key,im);
    }
    return pictures.get(key);
  }
  function flatPhoto(ctx,s,w,h){
    const im=pic('course_street');
    if(im.naturalWidth){
      const fit=Math.max(w/im.width,h/im.height);
      ctx.drawImage(im,(w-im.width*fit)*.5,(h-im.height*fit)*.5,im.width*fit,im.height*fit);
    }
    const unit=Math.min(w/26,h/18);
    const pose=groupShot(s).concat({id:'poro',d:s.end*streetPhoto+6,x:9,y:4.1});
    for(const a of pose){
      const id=a.id,foot=a.ground;
      const x=w/2+unit*(.876*(a.d-s.end*streetPhoto)-.48*a.x);
      const y=h*.5+(6.5-a.y)*unit;
      const height=unit*(id==='poro'?3.7:4.2);
      const size=height/(RC_DSP_H*(RC_SIZE_MUL[id]||1));
      if(_rcRigV2Ok(id)){
        const half=rcDragonSpriteHalfW(id,size);
        ctx.save();ctx.translate(x,y);ctx.scale(Math.min(1,unit*3.4/half),1);
        rcDrawDragonRigV2(ctx,{id,x:half,y:0,gait:1.12,grounded:foot,scale:size});
        ctx.restore();
      }else{
        const still=portrait(id);
        if(still.naturalWidth)ctx.drawImage(still,x-height*.66,y-height,height*1.33,height);
      }
    }
  }
  function pairFlat(ctx,s,w,h){
    const b=s.pair,im=pic(b.zone===3?'course_street':'course_'+W.sections[b.zone].id+'_view');
    ctx.fillStyle='#446c79';ctx.fillRect(0,0,w,h);
    if(im.naturalWidth){
      const fit=Math.max(w/im.naturalWidth,h/im.naturalHeight)*1.12;
      ctx.drawImage(im,(w-im.naturalWidth*fit)*(.05+.18*(s.t-3)),(h-im.naturalHeight*fit)*.5,im.naturalWidth*fit,im.naturalHeight*fit);
    }
    const unit=Math.min(w/23,h/15);
    // フガクは地を走る。遠景の上に足元の走路も敷く。
    const floor=h*.51+4.4*unit;
    if(b.ground){
      const road=pic(['course_tiles','course_grit','course_tiles','shinto_road'][b.zone]);
      const lip=floor-1.18*unit;
      ctx.fillStyle='#594f45';ctx.fillRect(0,lip,w,h-lip);
      if(road.naturalWidth){
        const tile=unit*21,offset=(s.t*4*unit)%tile;
        for(let i=offset-tile;i<w;i+=tile)ctx.drawImage(road,i,lip,tile+.8,h-lip);
      }
      ctx.fillStyle='#dcb87b';ctx.fillRect(0,lip,w,unit*.09);
      ctx.save();ctx.translate(w/2+unit*b.gap*.67,floor);
      ctx.scale(4.8*unit,.66*unit);
      const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,'#150e0bc9');shadow.addColorStop(1,'#150e0b00');
      ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    for(const id of [b.id,'poro']){
      const rabbit=id==='poro',foot=!rabbit&&b.ground;
      const x=w/2+(rabbit?-1:1)*unit*b.gap*.67;
      const y=foot?floor:h*.51+unit*((rabbit?-1.1:4.4)+.4*Math.sin(s.t*5+(rabbit?0:1.2)));
      const size=unit*(rabbit?4.8:5.1)/(RC_DSP_H*(RC_SIZE_MUL[id]||1));
      ctx.save();ctx.translate(x,y);
      if(_rcRigV2Ok(id)){
        const half=rcDragonSpriteHalfW(id,size);
        ctx.scale(Math.min(1,unit*6/half),1);
        rcDrawDragonRigV2(ctx,{id,x:half,y:0,gait:s.t*12,grounded:foot,scale:size});
      }else{
        const im=portrait(id);if(im.naturalWidth)ctx.drawImage(im,-unit*4,-unit*6,unit*8,unit*6);
      }
      ctx.restore();
    }
  }
  // 台紙は選んだ一枚を大きく、残りを撮影順に配置。画面と保存で同じ原稿を使う。
  function spread(canvas,album,lead){
    const entries=[album.get(lead),...Array.from(album.values()).filter(a=>a.id!==lead)];
    canvas.width=1500;
    const boxes=[{x:54,y:212,w:1392}];
    let bottom=1242,rest=entries.length-1;
    while(rest){
      const count=rest===4?2:Math.min(rest,3),w=1416/count-24;
      for(let k=0;k<count;k++)boxes.push({x:54+k*(w+24),y:bottom,w});
      bottom+=Math.ceil(w*2/3)+83;rest-=count;
    }
    canvas.height=bottom+8;
    const special=entries.length===7&&entries.every(a=>a.star);
    const g=canvas.getContext('2d'),gold=special?'#ffdc81':'#eab859',ink=special?'#1e253f':'#102d38',paper='#fff5db';
    const text=(s,x,y,size,col,font='system-ui')=>{
      g.fillStyle=col;g.font='700 '+size+'px '+font;g.fillText(s,x,y);
    };
    g.fillStyle=paper;g.fillRect(0,0,canvas.width,canvas.height);
    g.fillStyle=ink;g.fillRect(0,0,1500,168);
    g.fillStyle=gold;g.fillRect(0,168,1500,8);
    if(special){
      const ribbon=g.createLinearGradient(0,0,1500,0);
      ['#b4782b','#fff2b1','#d99f32','#fff8d1','#c68420'].forEach((c,i)=>ribbon.addColorStop(i/4,c));
      g.fillStyle=ribbon;g.fillRect(0,161,1500,15);
      for(let i=0;i<7;i++){
        g.save();g.translate(972+i*74,48+12*Math.cos(i*Math.PI/3));
        const r=i===3?30:18;g.beginPath();
        for(let k=0;k<16;k++){
          const a=k*Math.PI/8,v=k%2?r*.3:k%4?r*.62:r;
          g.lineTo(Math.cos(a)*v,Math.sin(a)*v);
        }
        g.closePath();g.fill();g.restore();
      }
    }
    text(special?'崑崙島　／　七つ星特別号':'崑崙島　／　聖龍レース開通記念',58,58,30,gold);
    text('ポロと駆けた道',54,135,66,paper,'serif');
    g.textAlign='right';
    text('ミミのドラゴンレース紀行',1442,125,35,paper,'serif');
    g.textAlign='left';
    for(const [i,a] of entries.entries()){
      const {x,y,w}=boxes[i],h=w*2/3;
      g.drawImage(a.photo,x,y,w,h);
      const label=commentaryName(a.id)+'　／　'+['海岸平地','火山登り','峡谷降り','門前町'][a.zone];
      text(label,x,y+h+(i?43:56),i?26:38,ink,'serif');
      if(a.star)text('★',x+w-(i?38:56),y+h+(i?43:56),i?32:48,'#b76516');
    }
  }
  // 写真自体は保存しない。貼った順と位置は最大７頭ぶん。星は再び二頭の距離から求める。
  function photoBook(raw){
    const shots=[];
    if(Array.isArray(raw?.shots))for(const row of raw.shots.slice(0,7)){
      if(!partners.includes(row?.id)||shots.some(x=>x.id===row.id))continue;
      const {id,zone,t}=row;
      if(!Number.isInteger(zone)||zone<0||zone>3||!Number.isFinite(t)||t<0||t>5)continue;
      shots.push({id,zone,t,flat:row.flat===true});
    }
    return {cover:shots.some(s=>s.id===raw?.cover)?raw.cover:shots[0]?.id||null,shots};
  }
  const notebooks=new WeakMap();
  function open(works,record,sector=null){
    const short=sector!=null,total=short?5:15;
    const race={...RACES.find(d=>d.id==='race_lapan_shinto_grand'),shintoProgram:'opening',shintoRoad:W.approved({works})};
    if(!short)race.shintoReaders=root.ShintoNotice?.wishes({works});
    const c=short?W.inspection(works,sector):W.course(race);if(!c)return;
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dialog=document.createElement('dialog');dialog.className='kf';dialog.setAttribute('aria-label','ポロの開通飛行');
    const add=(tag,css,text='',parent=dialog)=>{
      const el=document.createElement(tag);el.className=css;el.textContent=text;parent.append(el);return el;
    };
    const scene=add('div','kf-scene'),glass=add('canvas','kf-glass','',scene),ctx=glass.getContext('2d');
    scene.style.background='center / cover url("'+pic('works_'+W.sections[sector??0].id).src+'")';
    const top=add('div','kf-top'),leave=add('button','kf-back','‹ 戻る',top),count=add('b','','鈴　0 / 15',top),pause=add('button','','休憩',top);
    const menu=add('div','kf-menu'),heading=add('h2','','ポロの開通飛行',menu),hint=add('p','','金の輪をくぐると、仲間も一緒に飛ぶよ。',menu);
    const time=add('b','kf-time','',menu),secs=t=>(t/10).toFixed(1)+'秒';
    let pace=!short&&W.recordTime(works.pace);
    if(pace){
      time.textContent='鈴15個　自己ベスト '+secs(pace[19]);
      hint.textContent='金の輪の真ん中を抜けると加速！';
    }
    const gates=add('div','kf-checkpoints','',menu);
    let previous;
    const start=add('button','kf-start','会場を準備中…',menu),light=add('button','kf-light','軽量表示で飛ぶ',menu);
    const stamp=add('button','kf-print','八頭の記念印を見に行く',menu);
    if(short){
      heading.textContent=W.sections[sector].name+'　五つの鈴';
      dialog.setAttribute('aria-label',heading.textContent);
      hint.textContent='金の輪をくぐると、'+W.sections[sector].workers.filter(k=>k!=='poro').map(k=>commentaryName(k)).join('と')+'がついてくるよ。';
      count.textContent='鈴 0/5　1頭';
    }
    stamp.hidden=true;
    start.disabled=pause.disabled=true;
    let s=create(c),world=null,off=false,ready=false,playing=false,raf=0,then=0,pointer=null,scale=1,first=true;
    // 自分たちで曲げた道の最初の輪を、飛び立つ前に狙える。飛行時計や鈴の判定はまだ動かさない。
    menu.classList.add('kf-launch');
    const helm=add('div','kf-helm','',menu),guide=add('span','','左右になぞって、紫の丸を金色へ',helm);
    const wheel=add('input','','',helm),goal=s.goals[0],reach=goal.who?goal.reach:goal.r;
    const pc=v=>(v+16)*100/32+'%';
    helm.style.setProperty('--lo',pc(Math.max(-16,goal.x-reach)));
    helm.style.setProperty('--hi',pc(Math.min(16,goal.x+reach)));
    menu.insertBefore(helm,start);
    wheel.type='range';wheel.min=-16;wheel.max=16;wheel.step=.25;wheel.value=0;
    wheel.setAttribute('aria-label','一つ目の金の輪にポロを合わせる');
    function lineUp(x){
      if(!first||session||off)return;
      wheel.value=x;s.target=s.x=wheel.valueAsNumber;
      const diff=goal.x-s.x,ok=Math.abs(diff)<=reach;
      const near=Math.abs(diff)<1;
      const note=near?'ぴったり！　飛んでいる間もこの調子':ok?'輪の中だ！　飛んでいる間も左右に動かせる':diff>0?'もう少し右へ　→':'←　もう少し左へ';
      if(ok&&!helm.classList.contains('kf-on'))ping('fieldBell');
      helm.classList.toggle('kf-on',ok);
      guide.textContent=note;wheel.setAttribute('aria-valuetext',note);
      refresh();
    }
    wheel.oninput=()=>lineUp(wheel.valueAsNumber);
    let slow=0,choice=false,lag=0;
    const quick=add('button','kf-quick','軽量表示へ');quick.hidden=true;
    let replayStart=16,studyMiss=false,reel,review=false,rolling=false,at=0,angle=null;
    const photos=add('button','kf-photos','飛行を見返す・撮影と練習',menu);
    // 走破記録に触れず、選んだ写真だけを紀行に残す。
    const pairOpen=add('button','kf-pair-open','ポロと並んで撮る　／　三連写',menu);
    pairOpen.hidden=short;pairOpen.disabled=true;
    const booth=add('section','kf-booth'),lineup=add('div','kf-lineup','',booth);
    const locations=add('div','kf-places','',booth),burst=add('div','kf-burst','',booth);
    const cue=add('div','kf-cue','',booth),controls=add('div','kf-controls','',booth);
    const shutter=add('button','kf-shutter','三連写',controls),fine=add('button','kf-fine','コマ送り',controls);
    const seek=add('input','kf-seek','',booth);
    seek.type='range';seek.min=0;seek.max=5;seek.step=.01;seek.setAttribute('aria-label','二頭の位置を合わせる');
    booth.hidden=true;
    let session=null,buddy=partners[0],siteNo=0;
    const owner=typeof state!=='undefined'&&state.player||{};
    const saved=photoBook(short?null:owner.kikoTandem);
    const draft=notebooks.get(owner)||{album:new Map(),cover:saved.cover};
    if(!short)notebooks.set(owner,draft);
    const album=draft.album;
    if(!album.size)for(const item of saved.shots){
      const pos=tandem(c,item.id,item.zone,item.t);
      album.set(item.id,{...item,star:Math.abs(pos.pair.gap)<.52});
    }
    const browse=add('button','kf-browse','',menu);browse.disabled=browse.hidden=true;
    let saving=0,developing=false;
    const stars=()=>[...album.values()].filter(a=>a.star).length;
    function offer(){
      if(!album.size||short)return;
      pairOpen.textContent='三連写　★ '+stars()+'/7';
      browse.textContent='写真紀行　'+album.size+'枚';browse.hidden=false;
      menu.classList.add('kf-file');
    }
    offer();
    const nextSubject=()=>partners.find(id=>!album.has(id))||partners.find(id=>!album.get(id).star);
    if(album.size){
      buddy=nextSubject()||draft.cover;
      siteNo=(album.get(draft.cover).zone+1)%4;
    }
    const paste=add('button','kf-paste','紀行に貼る',controls);
    const book=add('dialog','kf-book'),sheet=add('canvas','','',book);
    const strip=add('div','kf-covers','',book);
    const memo=add('small','','',book),bookTools=add('div','kf-booktools','',book);
    const retake=add('button','','撮影に戻る',bookTools),print=add('button','','紀行を保存',bookTools);
    book.setAttribute('aria-label','ポロと駆けた道　写真紀行');
    let coverId=draft.cover;
    const next=add('button','kf-next','',bookTools);
    bookTools.insertBefore(next,print);
    next.onclick=()=>{
      const id=nextSubject();if(!id)return;
      buddy=id;siteNo=(siteNo+1)%4;
      book.close();beginPair();
    };
    function openPage(id){
      draft.cover=coverId=id;spread(sheet,album,id);
      const target=nextSubject();
      next.hidden=!target;
      if(target)next.textContent='次は'+commentaryName(target);
      for(const b of strip.children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
      const summary=(stars()===7?'七つ星特別号、完成！':'★ '+stars()+'/7　七頭の星で特別号に')+(album.size>1?'　顔を押すと表紙が変わります。':'');
      memo.textContent=summary;
      const record=photoBook({cover:id,shots:[...album.values()]});
      if(JSON.stringify(record)===JSON.stringify(owner.kikoTandem))return;
      const token=++saving;
      memo.textContent+='　保存中…';
      root.ShinganOfficial.keepTandem(owner,record).then(()=>{
        if(token===saving)memo.textContent=summary+'　旅の記録に残しました。';
      },err=>{
        if(token===saving)memo.textContent='このページだけの下書きです。'+err.message;
      });
    }
    function printFrame(shot,flat){
      const photo=document.createElement('canvas');photo.width=1392;photo.height=928;
      const pen=photo.getContext('2d');
      if(!flat&&world){world.fly(shot,photo.width,photo.height);pen.drawImage(world.surface,0,0)}
      else pairFlat(pen,shot,photo.width,photo.height);
      return photo;
    }
    async function showBook(){
      if(developing||!album.size||off)return;
      const missing=[...album.values()].filter(item=>!item.photo);
      if(missing.length){
        developing=true;
        const label=browse.textContent,at=session;
        browse.disabled=paste.disabled=true;
        browse.textContent=paste.textContent='写真を開いています…';
        try{
          const flyers=[...missing.map(item=>item.id),'poro'];
          const until=performance.now()+5500;
          await flatReady;
          while(!off&&session===at&&performance.now()<until&&
            flyers.some(id=>!_rcRigV2Ok(id)&&!_rcDragonRigV2(id)?.bad))await new Promise(r=>setTimeout(r,45));
          if(off||session!==at||playing)return;
          for(const item of missing){
            const shot=tandem(c,item.id,item.zone,item.t);
            item.photo=printFrame(shot,item.flat||!flyers.every(_rcRigV2Ok));
          }
        }catch{
          (session?cue:hint).textContent='写真を開けませんでした。もう一度試してください。';return;
        }finally{
          developing=false;browse.textContent=label;
          browse.disabled=paste.disabled=false;if(session)panelState();refresh();
        }
      }
      retake.textContent=session?'撮影に戻る':'飛行に戻る';
      strip.replaceChildren();
      for(const item of album.values()){
        const b=add('button','','',strip);b.dataset.id=item.id;
        b.setAttribute('aria-label',commentaryName(item.id)+'を表紙にする');
        const img=add('img','','',b);img.alt='';img.src=portrait(item.id).src;
        b.onclick=()=>openPage(item.id);
      }
      openPage(coverId);book.showModal();ping('unfold');
    }
    browse.onclick=showBook;
    retake.onclick=()=>book.close();
    book.onkeydown=e=>e.stopPropagation();
    book.onclose=()=>{sheet.width=sheet.height=1;then=0;if(session)refresh()};
    print.onclick=()=>{
      try{
        const a=document.createElement('a');
        a.download='ミミのドラゴンレース紀行_ポロと駆けた道_'+commentaryName(coverId)+(stars()===7?'_七つ星特別号':'')+'.png';
        a.href=sheet.toDataURL('image/png');a.click();ping('fieldBell');
      }catch{memo.textContent='保存できませんでした。'}
    };
    paste.onclick=()=>{
      if(!session.frames){if(album.size)showBook();return}
      const shot=poseAt(session.t);
      try{
        const photo=printFrame(shot,!world);
        album.set(buddy,{photo,id:buddy,zone:siteNo,t:session.t,flat:!world,star:Math.abs(shot.pair.gap)<.52});
        coverId=buddy;offer();showBook();panelState();if(stars()===7)ping('rondoLight');
      }catch{cue.textContent='撮り直してね。'}
      finally{refresh()}
    };
    const poseAt=t=>tandem(c,buddy,siteNo,t);
    function panelState(){
      const {frames,manual}=session;
      burst.hidden=!frames;locations.hidden=lineup.hidden=!!frames;
      paste.hidden=!frames&&!album.size;
      paste.textContent=frames?(album.has(buddy)?'貼り替える':'紀行に貼る'):'紀行 '+album.size+'/7';
      fine.hidden=!!frames;seek.hidden=!manual||!!frames;
      fine.textContent=manual?'動かす':'コマ送り';
      shutter.textContent=frames?'もう一度撮る':'三連写';
      pause.disabled=!frames;pause.textContent='写真を保存';
      count.textContent=commentaryName(buddy)+'とポロ';
      for(const b of lineup.children){
        b.setAttribute('aria-pressed',String(b.dataset.id===buddy));
        const item=album.get(b.dataset.id);
        b.classList.toggle('kf-gold',!!item?.star);
        b.classList.toggle('kf-filed',!!item);
        b.setAttribute('aria-label',commentaryName(b.dataset.id)+(item?.star?'　星つき':item?'　掲載済み':''));
      }
      for(const [j,b] of [...locations.children].entries())b.setAttribute('aria-pressed',String(j===siteNo));
      refresh();
    }
    function beginPair(){
      session={t:calm?1.1:0,manual:calm,frames:null,seen:false};
      then=0;seek.value=session.t;
      dialog.classList.remove('kf-done');dialog.classList.add('kf-studio');
      menu.hidden=true;booth.hidden=false;leave.textContent='‹ 戻る';
      panelState();shutter.focus({preventScroll:true});
    }
    for(const id of partners){
      const b=add('button','','',lineup);
      b.dataset.id=id;b.setAttribute('aria-label',commentaryName(id));
      const img=add('img','','',b);img.alt='';img.src=portrait(id).src;
      b.onclick=()=>{buddy=id;session.seen=false;panelState();ping('tick')};
    }
    for(const [j,label] of ['海','火山','峡谷','門前町'].entries()){
      const b=add('button','',label,locations);
      b.onclick=()=>{siteNo=j;panelState();ping('unfold')};
    }
    function chooseFrame(j){
      session.t=session.frames[j];
      for(const [i,b] of [...burst.children].entries())b.setAttribute('aria-pressed',String(i===j));
      const p=poseAt(session.t).pair,delta=Math.abs(p.gap)/.52;
      paste.textContent=album.get(buddy)?.star&&delta>=1?'★を外して貼る':album.has(buddy)?'貼り替える':'紀行に貼る';
      cue.textContent=delta<1?'★ ぴったり！　差 '+delta.toFixed(2)+' m':(p.gap<0?'ポロ':commentaryName(buddy))+'が '+delta.toFixed(1)+' m 前';
      refresh();
    }
    shutter.onclick=()=>{
      if(session.frames)return beginPair();
      const t=session.t;
      // 端の瞬間も選べるようにし、同じコマを二度並べない。
      session.frames=t<.18?[t,t+.18,t+.36]:t>4.82?[t-.36,t-.18,t]:[t-.18,t,t+.18];
      burst.replaceChildren();
      let closest=1;
      for(const [j,v] of session.frames.entries()){
        const gap=Math.abs(poseAt(v).pair.gap);
        if(gap<Math.abs(poseAt(session.frames[closest]).pair.gap))closest=j;
        const b=add('button','',v===t?'その瞬間':(v<t?'−':'+')+Math.abs(v-t).toFixed(2)+'秒',burst);
        add('small','',(gap<.52?'★ ':'')+(gap/.52).toFixed(2)+' m',b);
        b.onclick=()=>{chooseFrame(j);ping('tick')};
      }
      panelState();chooseFrame(closest);
      ping(Math.abs(poseAt(session.t).pair.gap)<.52?'fieldBell':'unfold');
      if(!calm)glass.animate([{opacity:.5,background:'white'},{opacity:1,background:'transparent'}],{duration:160});
    };
    fine.onclick=()=>{session.manual=!session.manual;seek.value=session.t;then=0;panelState()};
    seek.oninput=()=>{session.t=seek.valueAsNumber;pairFrame(0);refresh()};
    pairOpen.onclick=beginPair;
    function leavePair(){
      session=null;then=0;booth.hidden=true;menu.hidden=false;
      dialog.classList.remove('kf-studio');dialog.classList.toggle('kf-done',s.done);
      pause.textContent=s.done?'写真を保存':'休憩';pause.disabled=!s.done;
      count.textContent='鈴 '+s.score+'/15　'+(s.friends.length+1)+'頭';
      pairOpen.focus({preventScroll:true});refresh();
    }
    function pairFrame(dt){
      const b=session;
      const rig=_rcDragonRigV2(buddy);
      const waiting=world&&!rig?.ok&&!rig?.bad;
      if(world&&rig?.bad){release();scene.dataset.mode='flat';light.hidden=true}
      shutter.disabled=!!waiting;
      if(waiting){
        cue.textContent=commentaryName(buddy)+'がこちらへ向かっています';
        refresh();return poseAt(b.t);
      }
      if(!b.frames&&!b.manual&&!document.hidden&&!book.open){
        if(b.seen)b.t=(b.t+Math.min(.075,dt))%5;
        refresh();
      }
      const frame=poseAt(b.t);
      if(!b.frames){
        const gap=frame.pair.gap;
        const text=Math.abs(gap)<.52?'★ 今！　三連写':(gap>0?'ポロが追う':'ポロが前')+'　差 '+(Math.abs(gap)/.52).toFixed(1)+' m';
        const close=Math.abs(gap)<.52;
        if(close&&!b.close)ping('fieldBell',1.35);
        b.close=close;
        const label=!close&&(!b.seen||b.t<.65)?'差が１m未満で ★ を撮ろう':text;
        if(cue.textContent!==label)cue.textContent=label;
      }
      b.seen=true;
      return frame;
    }
    const deck=add('section','kf-deck'),jump=add('div','kf-jump','',deck);
    const rail=add('input','kf-rail','',deck);
    rail.type='range';rail.min=0;rail.step=.01;rail.setAttribute('aria-label','撮りたい瞬間');
    const bar=add('div','kf-bar','',deck),roll=add('button','kf-roll','再生',bar);
    const lens=add('button','kf-lens','横から',bar);
    const practice=add('button','kf-practice','',bar);
    const caption=add('small','kf-caption','',deck);
    const panel=add('div','kf-drill'),feedback=add('b','','',panel);
    const attempt=add('button','','飛ぶ',panel),returnFilm=add('button','','映像へ',panel);
    panel.hidden=true;
    let drill=null;
    const place=g=>(W.sections[g.i]?.short||'町')+' '+(g.j+1)+'番';
    function selectedGate(){
      const j=s.goals.findIndex(g=>g.when>=at-.16);
      return j<0?s.goals.length-1:j;
    }
    deck.hidden=photos.hidden=true;
    function rollingNow(value){
      rolling=value;then=0;
      roll.textContent=rolling?'停止':'再生';
      refresh();
    }
    function updateFilm(){
      rail.value=at;
      const sector=s.goals[selectedGate()].i;
      for(const [i,b] of [...jump.children].entries())b.setAttribute('aria-pressed',String(i===sector));
      count.textContent=at.toFixed(1)+' 秒';
      const g=s.goals[selectedGate()];
      const label=place(g)+'を練習';
      if(practice.textContent!==label)practice.textContent=label;
    }
    function turn(){
      lens.hidden=!world;
      lens.textContent=angle==null?'ポロの顔へ':'後ろから';
      caption.textContent=angle!=null?'画面をなぞって、ポロの周りを回る':'つまみで選んだ瞬間を写真に';
      refresh();
    }
    function showFilm(on){
      review=on;pointer=null;
      rollingNow(false);
      deck.hidden=!on;menu.hidden=on;
      dialog.classList.toggle('kf-done',!on);
      dialog.classList.toggle('kf-review',on);
      leave.textContent=on?'‹ 結果へ':'‹ 戻る';
      if(!on){
        count.textContent='鈴 '+s.score+'/15　'+(1+s.friends.length)+'頭';
        photos.focus({preventScroll:true});return;
      }
      rail.max=s.t;
      at=s.goals[replayStart].when-.28;angle=world&&!studyMiss?1.02:null;
      turn();updateFilm();rail.focus({preventScroll:true});
    }
    for(const [i,text] of ['海','坂','谷','門前町'].entries()){
      const b=add('button','',text,jump);
      b.onclick=()=>{at=s.goals[[1,6,11,16][i]].when-.26;rollingNow(false);updateFilm()};
    }
    rail.oninput=()=>{at=rail.valueAsNumber;rollingNow(false);updateFilm()};
    roll.onclick=()=>{if(at>=s.t-.01)at=0;rollingNow(!rolling)};
    lens.onclick=()=>{angle=angle==null?1.02:null;turn()};
    photos.onclick=()=>showFilm(true);
    function aimHint(g){
      if(g.perfect)return '真ん中を通過！';
      const dir=g.offset<0?'右':'左';
      return (g.hit?'もう少し':'輪の外。もっと')+dir+'へ';
    }
    function drillReady(){
      s=reel.cut(drill.trip,drill.k);
      const original=drill.trip.goals[drill.k];
      feedback.textContent=place(original)+'　前回は'+(original.perfect?'真ん中！':original.offset<0?'左寄り。右へ':'右寄り。左へ');
      count.textContent=place(original)+'　練習';
      attempt.textContent='ここから飛ぶ';panel.hidden=false;attempt.focus({preventScroll:true});
      refresh();
    }
    practice.onclick=()=>{
      rollingNow(false);
      drill={trip:s,k:selectedGate()};
      review=false;deck.hidden=true;pause.hidden=true;
      leave.textContent='‹ 映像へ';dialog.classList.remove('kf-review');
      drillReady();
    };
    function exitDrill(){
      playing=false;clear();s=drill.trip;drill=null;
      panel.hidden=true;pause.hidden=false;pause.disabled=false;pause.textContent='写真を保存';
      review=true;deck.hidden=false;leave.textContent='‹ 結果へ';dialog.classList.add('kf-review');
      turn();updateFilm();practice.focus({preventScroll:true});refresh();
    }
    returnFilm.onclick=exitDrill;
    attempt.onclick=()=>{
      if(s.landed)drillReady();
      panel.hidden=true;play();
    };
    function drillResult(){
      playing=false;clear();
      const g=s.goals[drill.k];
      feedback.textContent=(g.called?commentaryName(g.called)+'が来た！　':g.hit?'鳴った！　':'')+aimHint(g);
      panel.hidden=false;attempt.textContent='もう一度';attempt.focus({preventScroll:true});refresh();
    }
    function newReel(){
      reel=film();reel.expose(s);photos.hidden=true;
    }
    newReel();
    const maxScale=Math.min(1.5,devicePixelRatio||1);
    scale=maxScale;
    const keys=new Set(),ping=(id,pitch)=>root.Sfx?.play(id,pitch);
    const motif=[0,4,7,9,7,4,5,9,12,7,12,14,16,14,12,9,7,4,0];
    function ring(g){
      if(!g.hit){ping('tick');return}
      if(g.called)ping('fieldGuide',1+.08*s.friends.length);
      const pitch=Math.pow(2,motif[s.next-1]/12);
      ping('fieldBell',pitch);if(g.perfect)ping('rondoLight',pitch*392/440);
    }
    const refresh=()=>{if(!off&&!raf)raf=requestAnimationFrame(draw)};
    let wind=null;
    function slipstream(){
      if(!wind)return;
      const p=s.d/s.end,{begin,end}=root.ShintoStreet;
      const street=between(p,begin-.008,begin)*(1-between(p,end,end+.008));
      const roof=Math.sin((p-begin)*14*Math.PI/(end-begin))**2;
      const dive=c.survey.mix(p,2),beat=Math.max(0,-Math.cos(s.phase-.42))**2;
      const boost=s.goals[s.next-1]?.perfect?1-between(s.t-s.stamp,0,.52):0;
      wind.follow(clamp((s.speed-30)/40,0,1),s.bank,c.survey.mix(p,0),dive,street,
        beat*(1-.55*dive),roof,s.x/16,boost);
    }
    const clear=()=>{quick.hidden=true;pointer=null;keys.clear();then=0;wind?.stop();wind=null};
    const release=()=>{if(world){world.dispose();world=null}};
    function dispose(){
      if(off)return;
      off=true;release();clear();cancelAnimationFrame(raf);
      if(!short)for(const item of album.values())item.photo=null;
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('blur',stop);window.removeEventListener('resize',refresh);
      dialog.remove();
    }
    function stop(){
      if(session){then=0;return}
      if(review){rollingNow(false);return}
      if(!playing)return;
      playing=false;clear();
      if(drill){panel.hidden=false;attempt.textContent='続きから';feedback.textContent='ひと休み';return}
      pause.disabled=true;menu.hidden=false;
      heading.textContent='ひと休み';hint.textContent='左右になぞるか、← → で移動';
      time.textContent=pace?'自己ベスト '+secs(pace[19]):'';
      pairOpen.hidden=browse.hidden=true;start.textContent='続きから飛ぶ';light.hidden=!world;
    }
    function land(){
      playing=false;clear();pause.hidden=true;menu.hidden=false;
      const missed=s.goals.find(g=>g.who&&!g.called),gap=s.goals.find(g=>!g.hit);
      const stand=c.survey.plans[sector].stands.find(m=>m.id===missed?.who);
      heading.textContent=missed?(s.friends.length?'あと一息！':'金の輪で仲間を呼ぼう'):s.score===5?'五つの鈴、全員に届いた！':'みんなが応えてくれた！';
      hint.textContent=missed?(missed.j+1)+'番の'+commentaryName(missed.who)+'へ。'+
        (stand?.ok?'輪の中に入ると届くよ。':('真ん中を狙うか、応援席で広げよう。'+stand.tip)):
        gap?(gap.j+1)+'番の鈴も鳴らせるかな？':s.friends.map(k=>commentaryName(k)).join('、')+'と一緒に飛んだ！';
      previous=s.goals;
      gates.replaceChildren();
      for(const g of previous){
        const name=g.who?commentaryName(g.who):'鈴';
        const b=add('button','',String(g.j+1)+' '+(g.called?'♥':g.perfect?'★':g.hit?'✓':'×'),gates);
        add('small','',name,b);
        b.dataset.hit=g.hit?'yes':'no';
        b.setAttribute('aria-pressed','false');
        b.onclick=()=>{
          for(const other of gates.children)other.setAttribute('aria-pressed',String(other===b));
          heading.textContent=(g.j+1)+'番　'+(g.called?name+'も一緒に！':g.hit?'鈴が鳴った！':'輪の外だった');
          hint.textContent=(g.hit?aimHint(g):g.offset<0?'次はもう少し右へ':'次はもう少し左へ')+(g.who&&!g.called&&g.reach<g.r?'。'+name+'の応援席を作ると輪の端でも届くよ。':'');
          ping(g.hit?'fieldBell':'tick',Math.pow(2,motif[g.j]/12));
        };
      }
      start.textContent='もう一度飛ぶ';light.hidden=!world;leave.textContent='‹ 工事図へ';
      ping(missed?'unfold':'fieldBell');
      record?.(s);
    }
    function finish(){
      playing=false;clear();pause.disabled=false;pause.textContent='写真を保存';
      pairOpen.hidden=photos.hidden=false;browse.hidden=!album.size;
      dialog.classList.add('kf-done');refresh();
      const all=s.score===15;
      ping(all?'fieldBell':'unfold');
      menu.hidden=false;heading.textContent=all?'十五の鈴、全部鳴った！':s.score+' 個の鈴を鳴らした！';
      const encore=s.goals.filter(g=>g.i===3&&g.hit).length-s.rescued;
      if(s.best===19)heading.textContent='十五の鈴と、四つの祝奏！';
      hint.textContent='鈴 '+s.score+'/15　最長 '+s.best+'連続'+(encore?'　祝奏 '+encore+'音':'');
      if(s.friends.length===7)heading.textContent='八頭で駆け抜けた！';
      else if(s.score>0)hint.textContent=(s.friends.length+1)+'頭で町へ　'+hint.textContent;
      if(s.rescued)hint.append(document.createElement('br'),'門前町のみんなと鈴を'+s.rescued+'個取り戻した！');
      const diff=pace&&all?s.pace[19]-pace[19]:0;
      time.textContent=all?secs(s.pace[19])+'　'+(!pace?'十五鈴の初記録！':diff<0?secs(-diff)+'更新！':diff>0?'ベストまで '+secs(diff):'自己ベストと同じ！'):
        pace?'記録に挑むには鈴を15個集めよう':'';
      const weak=s.goals.find(g=>g.who&&!s.friends.includes(g.who))||s.goals.find(g=>!g.hit);
      studyMiss=!!weak;replayStart=weak?s.goals.indexOf(weak):16;
      photos.textContent=weak?place(weak)+'を見返す・撮影と練習':'飛行を見返す・撮影と練習';
      start.textContent=all?'真ん中を抜けて、もっと速く':'もう一度飛ぶ';light.hidden=!world;
      if(record){
        const trip=s;
        Promise.resolve().then(()=>record(trip)).then(ok=>{
          if(!off&&ok!==false)pace=W.faster(pace,trip.pace);
          if(!off&&(s===trip||drill?.trip===trip)&&ok!==false&&trip.friends.length===7){stamp.hidden=false;refresh()}
          if(!off&&s===trip&&ok===false)hint.textContent='飛行記録を保存できませんでした。写真は残せます。';
        }).catch(error=>{
          if(!off&&s===trip)hint.textContent=error.message+' 写真は残せます。';
        });
      }
    }
    function play(){
      if(off||!ready||playing)return;
      if(s.done||s.landed){
        s=create(c);newReel();dialog.classList.remove('kf-done');pause.hidden=false;pause.textContent='休憩';count.textContent='鈴 0/'+total+'　1頭';
      }
      gates.replaceChildren();
      if(!drill)stamp.hidden=true;
      menu.hidden=true;clear();playing=true;first=false;helm.remove();menu.classList.remove('kf-launch');
      pause.disabled=false;scene.focus({preventScroll:true});ping('fieldGuide');wind=root.Sfx?.openingWind?.();refresh();
    }
    function hud(w,h){
      const last=s.goals[s.next-1],passed=drill&&s.next>drill.k;
      const g=passed?s.goals[drill.k]:s.goals[s.next],elapsed=s.t-s.stamp;
      const reach=Math.min(w-60,460),x=w*.5,y=h-clamp(h*.128,45,86);
      const pos=a=>x+a*reach/32;
      const line=(a,b,y,color,sw)=>{ctx.strokeStyle=color;ctx.lineWidth=sw;ctx.beginPath();ctx.moveTo(a,y);ctx.lineTo(b,y);ctx.stroke()};
      ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle';
      const say=(text,u,v,size,color)=>{
        ctx.font='bold '+size+'px system-ui';ctx.lineWidth=4;ctx.strokeStyle='#0a1c2cc7';ctx.strokeText(text,u,v);ctx.fillStyle=color;ctx.fillText(text,u,v);
      };
      const hit=last&&elapsed<.65;
      const note=drill?(s.next>drill.k?aimHint(s.goals[drill.k]):'金の輪の真ん中へ'):hit&&last.called?commentaryName(last.called)+'も一緒に！':hit?last.hit?(last.perfect?'真ん中！　':'')+s.chain+' 連続！':(last.offset<0?'左に外れた！':'右に外れた！'):g?.i===3?(s.missed.length?'取り逃した鈴だ！　もう一度':'最後は、みんなと祝奏！'):g?W.sections[g.i].name+'　'+(g.j+1)+' 番':'ゴールまであと '+Math.ceil((s.limit-s.d)/.52)+' m';
      if(!drill||playing)say(note,x,h>.1*w+410?101:72,16,hit&&last.hit?'#ffe282':'#fff');
      if(g){
        line(pos(-16),pos(16),y,'#121b24cc',19);
        line(pos(g.x-g.r),pos(g.x+g.r),y,g.who?'#906644':'#f0b324',14);
        if(g.who){
          line(pos(g.x-g.reach),pos(g.x+g.reach),y,'#ffc044',14);
          if(!passed)say(commentaryName(g.who)+(g.reach===g.r?'　応援席！':'　金の真ん中へ'),clamp(pos(g.x),92,w-92),y-30,14,'#ffe8a3');
        }
        line(pos(g.x),pos(g.x),y,'#fff5d4',6);
        if(short&&previous&&!passed){
          const old=previous[g.j],at=pos(old.x+old.offset);
          if(!old.hit||old.who&&!old.called){
            line(at,at,y,'#651a29',14);
            ctx.strokeStyle='#ffe5de';ctx.lineWidth=2;ctx.beginPath();
            ctx.moveTo(at-4,y-4);ctx.lineTo(at+4,y+4);ctx.moveTo(at-4,y+4);ctx.lineTo(at+4,y-4);ctx.stroke();
          }
        }
        const pin=pos(passed?g.x+g.offset:s.x);
        line(pin,pin,y,'#421537',23);line(pin,pin,y,'#f4dfff',17);
        if(passed)say('今回',clamp(pin,29,w-29),y+28,13,'#f4dfff');
        else{
          const guide=s.t<2?'紫を金色へ':Math.ceil((g.d-s.d)/.52)+' m';
          say(place(g)+'　'+guide,x,y+(h<445?25:32),14,'#fff');
        }
      }
      if(h>410&&!short&&!drill)root.ShintoRoute.line(ctx,c.survey,28,w-28,68,s.d/s.end);
      if(drill){
        const index=drill.k,old=drill.trip.goals[index];
        const ghost=pos(old.x+old.offset);
        ctx.beginPath();ctx.arc(ghost,y,13,0,Math.PI*2);
        ctx.lineWidth=2;ctx.strokeStyle='#a6efff';ctx.stroke();
        say('前回',clamp(ghost,29,w-29),y-(passed?28:51),12,'#b3f7ff');
        return;
      }
      if(pace&&last){
        const dt=last.pass-pace[s.next-1];
        const text=dt===0?'自己ベストと同じ':secs(Math.abs(dt))+(dt<0?' 速い':' 遅い');
        say(text,x,h>445?132:105,13,dt>0?'#ffd19b':'#a5ffda');
      }
      const score='鈴 '+s.score+'/'+total+'　'+(s.friends.length+1)+'頭';
      if(count.textContent!==score)count.textContent=score;
    }
    function draw(time){
      raf=0;if(off)return;
      if(!scene.isConnected){dispose();return}
      if(!ready)return;
      const w=scene.clientWidth,h=scene.clientHeight;if(!w||!h)return;
      const dt=then?(time-then)/1000:0;then=time;
      if(playing){
        const dir=Number(keys.has('ArrowRight')||keys.has('d'))-Number(keys.has('ArrowLeft')||keys.has('a'));
        const elapsed=Math.min(.09,dt)*(calm?.76:1);
        if(dir)s.target=clamp(s.target+dir*28*elapsed,-15.6,15.6);
        step(s,elapsed,ring);if(!short&&!drill)reel.expose(s);slipstream();
        // 一時的な読み込みで永久に低解像度にならないようにする。
        if(world&&dt>0){
          slow=dt>.046?Math.max(0,slow)+1:dt<.026?Math.min(0,slow)-1:0;
          if(slow>=9){scale=Math.max(.69,scale-.14);slow=0}
          lag=clamp(lag+(dt>.115?1:-2),0,24);
          if(!drill&&lag>=18)quick.hidden=false;
          if(lag<5)quick.hidden=true;
          if(slow<=-65){scale=Math.min(maxScale,scale+.07);slow=0}
        }
      }
      if(review&&rolling){
        at=Math.min(s.t,at+Math.min(dt,.12)*.55);updateFilm();
        if(at>=s.t)rollingNow(false);else refresh();
      }
      const shown=session?pairFrame(dt):review?reel.frame(s,at,angle):s;
      const ratio=Math.min(1.55,devicePixelRatio||1);
      if(glass.width!==Math.round(w*ratio)||glass.height!==Math.round(h*ratio)){
        glass.width=Math.round(w*ratio);glass.height=Math.round(h*ratio);
      }
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
      if(world){
        try{const density=session?(session.frames?maxScale:Math.min(1,scale)):s.done&&!rolling?maxScale:scale;world.fly(shown,Math.round(w*density),Math.round(h*density))}
        catch(err){console.warn('軽量表示に切り替えます',err);release();scene.dataset.mode='flat';light.hidden=quick.hidden=true;if(review){angle=null;turn()}}
      }
      if(!world&&session)pairFlat(ctx,shown,w,h);
      else if(!world&&s.done&&!review)flatPhoto(ctx,s,w,h);
      else if(!world)flat(ctx,shown,w,h,pic('course_sanctuary').naturalWidth?pic('course_sanctuary'):art?.imgs[0]);
      if(playing){
        if(s.done||s.landed){
          if(drill){drillResult();return}
          count.textContent='鈴 '+s.score+'/'+total+'　'+(1+s.friends.length)+'頭';
          if(short)land();else finish();
        }else{hud(w,h);refresh()}
      }else if(drill)hud(w,h);
    }
    let startX=0,firstAngle=0;
    function aim(e){
      if(pointer!==e.pointerId)return;
      if(review){
        if(angle!=null){angle=firstAngle+(e.clientX-startX)*Math.PI*2/scene.clientWidth;refresh()}
        return;
      }
      const b=scene.getBoundingClientRect(),x=clamp((e.clientX-b.left-b.width*.5)*32/Math.min(b.width-60,460),-16,16);
      if(first)lineUp(x);else s.target=x;
    }
    scene.tabIndex=-1;
    scene.onpointerdown=e=>{
      if(session||(!playing&&!review&&!first)||pointer!==null||e.button!==0)return;
      if(review){startX=e.clientX;firstAngle=angle}
      pointer=e.pointerId;scene.setPointerCapture(pointer);aim(e);
    };
    scene.onpointermove=aim;
    scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null};
    dialog.onkeydown=e=>{
      if(session){
        if(book.open)return;
        if(e.key==='Escape'){e.preventDefault();leavePair()}
        else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();shutter.click()}
        return;
      }
      if(review){
        if(e.key==='Escape'){e.preventDefault();showFilm(false)}
        else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();roll.click()}
        else if(world&&['a','d'].includes(e.key)){angle=(angle??1.02)+(e.key==='a'?-.12:.12);turn()}
        return;
      }
      if(drill&&e.key==='Escape'){e.preventDefault();exitDrill();return}
      if(e.key==='Escape'&&playing){e.preventDefault();stop();return}
      if(['ArrowLeft','ArrowRight','a','d'].includes(e.key)){
        if(first){
          if(e.target===wheel&&e.key.startsWith('Arrow'))return;
          e.preventDefault();lineUp(s.x+(['ArrowLeft','a'].includes(e.key)?-1:1));return;
        }
        e.preventDefault();keys.add(e.key)
      }
      if(e.key===' '&&playing&&e.target===scene){e.preventDefault();stop()}
    };
    dialog.onkeyup=e=>keys.delete(e.key);
    stamp.onclick=()=>{
      if(stamp.hidden||off||playing)return;
      dialog.close();dispose();root.ShintoNotice.open('poro');
    };
    function souvenir(){
      if(!session&&!s.done){stop();return}
      let shot=session?poseAt(session.t):s;
      if(review){rollingNow(false);shot=reel.frame(s,at,angle)}
      const paper=document.createElement('canvas');paper.width=1800;paper.height=1200;
      if(review||session){
        const aspect=scene.clientWidth/scene.clientHeight;
        paper.width=Math.round(Math.min(1,aspect)*1800);
        paper.height=Math.round(Math.min(1,1/aspect)*1800);
      }
      const caption=paper.getContext('2d');
      try{
        if(world){
          world.fly(shot,paper.width,paper.height);
          caption.drawImage(world.surface,0,0);refresh();
        }else if(session)pairFlat(caption,shot,paper.width,paper.height);
        else if(review)flat(caption,shot,paper.width,paper.height,pic('course_sanctuary'));
        else flatPhoto(caption,s,paper.width,paper.height);
        const link=document.createElement('a');
        link.download=session?'ポロと'+commentaryName(buddy)+'_'+['海','火山','峡谷','門前町'][siteNo]+'_'+session.t.toFixed(2)+'秒.png':review?'ポロと開通飛行_'+at.toFixed(2)+'秒.png':'ポロと開通記念_'+(1+s.friends.length)+'頭.png';
        link.href=paper.toDataURL('image/png');link.click();ping('unfold');
      }catch(err){
        (session?cue:review?deck.querySelector('.kf-caption'):hint).textContent='写真を保存できませんでした。';refresh();
      }
    }
    dialog.onclose=dispose;leave.onclick=()=>session?leavePair():drill?exitDrill():review?showFilm(false):dialog.close();pause.onclick=souvenir;start.onclick=play;
    function available(){
      ready=true;scene.style.background='';browse.disabled=pairOpen.disabled=start.disabled=false;light.hidden=!world;scene.dataset.mode=world?'3d':'flat';
      if(first)start.textContent='飛び立つ';refresh();
    }
    quick.onclick=()=>{
      if(!playing||!world)return;
      quick.hidden=true;pointer=null;choice=true;release();available();then=0;
      scene.focus({preventScroll:true});
    };
    light.onclick=async()=>{
      if(light.disabled||off)return;
      light.disabled=start.disabled=pairOpen.disabled=true;choice=true;release();
      light.textContent="景色を読み込み中…";
      await flatReady;
      if(!off){available();play()}
    };
    const visibility=()=>{if(session&&!document.hidden){then=0;refresh()}else stop()};
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('blur',stop);window.addEventListener('resize',refresh);
    document.body.append(dialog);dialog.showModal();
    const racers=s.goals.filter(g=>g.who).map(({who:id})=>({
      id,dragon:DRAGONS.find(d=>d.id===id),events:[],finishTau:1,_cum:[0,1]
    }));
    const rigs=racers.map(dr=>_rcDragonRigV2(dr.id));
    _rcDragonRigV2('poro');
    for(const id of ['poro',...racers.map(r=>r.id)])portrait(id);
    pic('course_street');
    root.ShintoRoute.warm();
    const art=rcParaFor(race,null,RC_TIME_DIR[rcRaceTime(race)]);
    const flatReady=Promise.allSettled(['rondo_airstrip','course_water','course_grit','course_basalt','course_tiles','shinto_road','course_sanctuary',...W.sections.map(d=>'course_'+d.id+'_view')].map(k=>pic(k).decode())).then(refresh);
    async function prepare(){
      try{
        await rcLoadChaseRuntime();
        for(let j=0;j<240&&!art?.ok&&!art?.fail&&!choice&&!off;j++)await new Promise(r=>setTimeout(r,40));
        if(choice||off||!art?.ok)return;
        const escort=rcRaceFlight(race,racers,rigs,calm,44);
        world=rcChaseCamera(race,racers,Object.fromEntries(racers.map((d,i)=>[d.id,i])), {...escort,course:c,opening:s,redrawScenery:refresh},rcLoadRaceFronts(racers));
        if(world){
          scene.prepend(world.surface);
          // 離陸前に一緒に飛ぶ最初の一頭だけを先読みし、全員分の一括転送を避ける。
          const queue=racers.slice(0,1),deadline=performance.now()+6000;
          const warm=()=>{
            if(off||!world||choice||s.done||performance.now()>deadline)return;
            const j=queue.findIndex(dr=>_rcDragonRigV2(dr.id)?.ok);
            if(j!==-1)world.prepareRunner(queue.splice(j,1)[0]);
            if(queue.length&&queue.some(dr=>!_rcDragonRigV2(dr.id)?.bad))requestAnimationFrame(warm);
          };
          requestAnimationFrame(warm);
        }
      }catch(err){console.warn('開通飛行を軽量表示で開きます',err);release()}
      finally{if(!world)await flatReady;if(!choice&&!off)available()}
    }
    refresh();prepare();
  }
  root.ShintoFlight={tandem,partners,photoBook,firstView,layout,create,step,stage,open,company,groupShot,streetPhoto,film};
})(window);
