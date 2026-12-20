// 取材の絵地図で飛ぶポロ。原画 docs/art/poro-20261216/poro-flight-01.png。
// -Z が鼻先、左右は X の符号だけで分ける。左右の翼は同じ肩、肘、指の局所座標を使う。
(function(root){
  'use strict';
  function create(T){
    const v=(x,y,z)=>new T.Vector3(x,y,z),color=n=>new T.Color(n);
    const group=new T.Group(),head=new T.Group(),torso=new T.Group(),tail=new T.Group();
    group.add(torso);torso.add(head,tail);head.position.set(0,.522,-.83);tail.position.set(0,-.09,.43);
    const ink=0x431958,violet=0x8b47b6,orchid=0xaa64d3,plum=0x77349e;
    const skin=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x694275,shininess:26});
    // 紫の鱗が日陰で黒ずむのを防ぐ。島の空からの反射は輪郭に、ごく細い艶は光の側に。
    skin.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 skyRay=normalize(vec3(.38,.72,.68));
        vec3 toEye=normalize(vViewPosition);
        float crystal=pow(clamp(1.-dot(normal,toEye),0.,1.),3.);
        float luster=pow(max(.0,dot(normal,normalize(skyRay+toEye))),31.);
        float sunlit=clamp(.52+dot(normal,skyRay)*.46,.04,1.);
        float pale=smoothstep(.05,.62,diffuseColor.b+diffuseColor.r);
        outgoingLight+=diffuseColor.rgb*vec3(.19,.23,.34)*(.27+.73*sunlit);
        outgoingLight+=vec3(.40,.54,.91)*(crystal*sunlit*.38+luster*.31)*(.2+.8*pale);
        outgoingLight+=vec3(.32,.15,.38)*pale*pow(max(0.,normal.y),6.)*.3;
        #include <opaque_fragment>
      `);
    };
    // 同じ骨と一緒に動く形を一つにまとめて描く。
    const clusters=new Map();
    function add(parent,geo,tint,shade){
      if(!clusters.has(parent))clusters.set(parent,{positions:[],normals:[],tints:[],indices:[]});
      const {positions,normals,tints,indices}=clusters.get(parent);
      const base=positions.length/3,p=geo.attributes.position,n=geo.attributes.normal;
      const rgb=color(tint);
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        positions.push(x,y,z);normals.push(n.getX(i),n.getY(i),n.getZ(i));
        const k=shade?shade(x,y,z,i):1;
        if(Array.isArray(k))tints.push(rgb.r*k[0],rgb.g*k[1],rgb.b*k[2]);
        else tints.push(rgb.r*k,rgb.g*k,rgb.b*k);
      }
      if(geo.index)for(const i of geo.index.array)indices.push(base+i);
      else for(let i=0;i<p.count;i++)indices.push(base+i);
      geo.dispose();
    }
    function egg(parent,x,y,z,rx,ry,rz,tint,roll=0,tilt=0,n=14){
      const geo=new T.SphereGeometry(1,n,Math.max(5,Math.floor(n*.67)));
      geo.scale(rx,ry,rz);geo.rotateX(tilt);geo.rotateZ(roll);geo.translate(x,y,z);
      add(parent,geo,tint,(_,a)=>.86+.18*(a-y)/ry);
    }
    // 断面の向きを前の輪から運ぶ。角先やしっぽが折り返してもねじれない。
    function sweep(parent,points,radius,tint,n=14,m=10,pattern=null){
      const path=new T.CatmullRomCurve3(points.map(p=>v(...p))),frame=path.computeFrenetFrames(n,false);
      const pos=[],idx=[];
      for(let i=0;i<=n;i++){
        const u=i/n,center=path.getPointAt(u),r=radius(u);
        for(let j=0;j<m;j++){
          const a=j/m*Math.PI*2;
          const point=center.clone().addScaledVector(frame.normals[i],r*Math.cos(a)).addScaledVector(frame.binormals[i],r*Math.sin(a));
          pos.push(point.x,point.y,point.z);
          if(i<n){
            const a=i*m+j,b=i*m+(j+1)%m;
            idx.push(a,b,a+m,b,b+m,a+m);
          }
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
      add(parent,geo,tint,pattern?(_x,_y,_z,i)=>pattern(Math.floor(i/m)/n):null);
    }
    // 丸い鱗が尾に向かって重なる。濃い縁と中央のなだらかな盛り上がり。
    function scale(parent,center,normal,size,b,tint){
      const outward=v(...normal).normalize(),axis=v(0,0,1);
      const across=outward.clone().cross(axis).normalize(),back=across.clone().cross(outward);
      const ring=[[-1,-.48],[-.67,-.95],[0,-1.06],[.67,-.95],[1,-.48],[.92,.36],[.64,.81],[0,1.25],[-.64,.81],[-.92,.36]];
      const pos=[],idx=[];
      for(const [r,h] of [[1,0],[.91,.21],[.52,.38],[.03,.44]]){
        for(const [a,d] of ring){
          const p=center.clone().addScaledVector(across,a*r*size).addScaledVector(back,d*r*b).addScaledVector(outward,h*size-.012);
          pos.push(p.x,p.y,p.z);
        }
      }
      for(let k=0;k<3;k++)for(let i=0;i<10;i++){
        const a=10*k+i,c=10*k+(i+1)%10;
        idx.push(a,c,a+10,c,c+10,a+10);
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setIndex(idx);geo.computeVertexNormals();
      add(parent,geo,tint,(_x,_y,_z,i)=>[.41,.83,1.04,1.2][Math.floor(i/10)]);
    }
    egg(torso,0,-.054,0,.48,.455,.88,violet,0,.075,24);
    egg(torso,0,-.19,-.19,.411,.379,.679,0xd291db,0,.08,20);
    for(let i=0;i<10;i++){
      const z=-.54+.127*i,k=Math.sqrt(1-z*z/(.88*.88));
      for(let j=-4;j<=4;j++){
        const a=j*.34+(i%2?.17:0);
        scale(torso,v(.47*k*Math.sin(a),-.063+.448*k*Math.cos(a)-.073*z,z),
          [Math.sin(a),Math.cos(a),z*.51],.098*k,.114,j%2?0x9245bb:0xa15bc7);
      }
    }
    // 短い尾。根元は腰に埋め、付け根から緩い弧を描く。
    const path=t=>[0,-.14*t+.082*t*t,1.36*t];
    sweep(tail,[0,.24,.5,.76,1].map(path),t=>.348*(1-t)**.77+.005,0x914eb6,22,16);
    for(let i=0;i<8;i++){
      const t=i*.117,r=.35*(1-t)**.77,k=1-.74*t;
      const [,cy,z]=path(t);
      for(let j=-3;j<=3;j++){
        const a=j*.465+(i%2*.19);
        scale(tail,v(Math.sin(a)*r,cy+Math.cos(a)*r,z),[Math.sin(a),Math.cos(a),.18],.098*k,.129*k,0xa15bce);
      }
    }
    const spike=(parent,y,z,r)=>{
      sweep(parent,[[0,y-.04,z],[0,y+r*.59,z+.02],[0,y+r*1.39,z+r*.56]],t=>r*.71*Math.pow(1-t,.64)+.001,0xad65ce,9,9);
    };
    for(let i=0;i<6;i++)spike(torso,.40-i*.016,-.44+i*.18,.128);
    for(let i=1;i<7;i++){const t=i*.14;spike(tail,path(t)[1]+.35*(1-t)**.77,path(t)[2],.108*(1-t*.83))}
    egg(torso,0,.18,-.694,.43,.157,.445,0xb12e3b,0,.44,20);
    egg(torso,0,.065,-.864,.372,.206,.274,0x9b263a,0,.44,20);
    for(const side of [-1,1]){
      const a=side;
      egg(torso,.176*a,-.038,-1.05,.154,.153,.104,0xdb3341,-.28*a);
      egg(torso,.106*a,-.157,-1.035,.079,.15,.055,0xc32938,a*.38);
      // 脚を胴の下にたたみ、飛行中は爪の先まで流れに沿う。
      for(const rear of [false,true]){
        const x=rear?.37:.323,z=rear?.32:-.432;
        egg(torso,x*a,-.167,z,.18,.24,.256,0x954ab9,.17*a,-.23);
        const foot=new T.Group();foot.position.set(x*a,-.25,z);torso.add(foot);
        foot.userData={foot:true,side,rear};
        const f=rear?.185:-.075;
        egg(foot,.046*a,-.108,f*.5,.126,.212,.13,orchid,a*.24,rear?-.62:.32);
        egg(foot,.091*a,-.267,f,.14,.119,.14,0x9c5ac9);
        for(let j=-1;j<=1;j++){
          egg(foot,.091*a+j*.076,-.345,f+(rear?.04:-.04),.042,.07,.051,0x64317e,0,rear?-.43:.43,9);
        }
      }
    }
    egg(torso,0,-.038,-1.151,.108,.108,.048,0xffbe74);
    egg(torso,0,-.038,-1.18,.084,.084,.053,0x9e1135);
    egg(torso,-.021,-.014,-1.233,.022,.022,.009,0xffecd5);
    // 頭は頭頂より頬がふっくらした形。鼻と瞳は前を向いたときにも読めるように作る。
    egg(head,0,0,0,.544,.501,.531,0xa356c8,0,0,30);
    egg(head,0,-.201,-.159, .496,.302,.438,0xac67ce,0,0,26);
    egg(head,0,-.242,-.476,.316,.178,.226,0xbb76db,0,0,26);
    const eyes=new T.Group();head.add(eyes);eyes.position.set(0,-.058,-.02);
    for(const a of [-1,1]){
      // 巻き角は外へ張り出し、後ろへ反って、上に向かって細くなる。
      sweep(head,[[.313*a,.295,.046],[.524*a,.462,.218],[.556*a,.605,.429],[.457*a,.76,.554],[.436*a,.86,.51]],
        t=>(.206*(1-t)**.63+.004)*(1-.085*Math.pow(.5+.5*Math.cos(11*Math.PI*t),6)),0xc68268,48,20,
        t=>.84+.25*t-.31*Math.pow(.5+.5*Math.cos(11*Math.PI*t),6));
      for(const d of [0,1]){
        sweep(head,[[a*.396,-.059-.12*d,-.016],[a*.53,-.025-.135*d,.064],[a*(.69-.08*d),.041-.17*d,.153]],
          t=>.136*(1-t)**.66+.003,0xad62c6,10,9);
      }
      const eye=new T.Group();eyes.add(eye);eye.position.set(a*.274,.037,-.43);eye.rotation.y=-a*.58;
      // 一枚の凸面に虹彩のグラデーションを持たせ、縮小時の白目とのちらつきをなくす。
      const lens=new T.SphereGeometry(1,32,24);
      lens.scale(.148,.164,.105);lens.translate(0,-.004,-.012);
      add(eye,lens,0xc98afc,(x,y,z)=>{
        const r=Math.hypot(x/.148,(y+.004)/.164);
        const glow=Math.exp(-((y+.103)**2)/.0021)*Math.max(0,1-3*Math.max(0,r-.56));
        return [.039+.61*glow,.028+.30*glow,.053+.48*glow];
      });
      egg(eye,-.036,.053,-.112,.036,.038,.014,0xffffff,0,0,16);
      egg(eye,.043,-.071,-.104,.017,.018,.01,0xffeaff,0,0,12);
      egg(eye,.016,.09,-.097,.014,.014,.011,0xfffaff,0,0,10);
      egg(head,a*.13,-.203,-.677,.032,.014,.013,ink,.34*a);
      sweep(head,[[0,-.334,-.672],[.083*a,-.351,-.645],[.177*a,-.347,-.61],[.277*a,-.298,-.577]],u=>.009,ink,9,5);
    }
    for(let i=0;i<6;i++){
      const a=-1.03+i*.52;
      spike(head,.478*Math.cos(a),.491*Math.sin(a),.119);
      egg(head,0,.468*Math.cos(a),.493*Math.sin(a),.082,.110,.107,orchid,0,a+.2);
      if(i>0&&i<5)for(const side of [-1,1]){
        scale(head,v(side*.159,.461*Math.cos(a),.462*Math.sin(a)),[side*.37,Math.max(.18,Math.cos(a)),Math.sin(a)],.1,.111,0xb372d4);
      }
    }
    const wings=[];
    for(const side of [-1,1]){
      const shoulder=new T.Group(),wrist=new T.Group();
      shoulder.position.set(side*.315,.195,-.354);
      wrist.position.set(side*.439,.328,-.019);
      torso.add(shoulder);shoulder.add(wrist);
      wings.push({side,shoulder,wrist});
      // 翼腕の丸い付け根。肩から手首までの骨は下げ切った時も肩を離れない。
      sweep(shoulder,[[0,0,0],[side*.24,.128,.047],[side*.439,.328,-.019]],t=>.109-.059*t,0x9443b0,12,9);
      egg(shoulder,0,0,.012,.128,.126,.154,violet);
      // 内側の翼膜は肘から肩に向かって戻る。上げ切ったときにも隙間を残さない。
      const web=new T.BufferGeometry();
      web.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.439*side,.328,-.019,.323*side,.038,.224,.068*side,-.161,.461,0,-.115,.285],3));
      web.setIndex([0,1,2,0,2,3,0,3,4]);web.computeVertexNormals();add(shoulder,web,0xb063ba);
      egg(wrist,0,0,0,.073,.072,.081,0xc67fd8);
      const fingers=[
        [[0,0,0],[.37,.083,.055],[.826,.019,.226],[1.146,-.15,.36]],
        [[0,0,0],[.272,-.038,.184],[.591,-.197,.481],[.833,-.411,.748]],
        [[0,0,0],[.183,-.13,.304],[.337,-.392,.615],[.38,-.565,.845]],
        [[0,0,0],[-.071,-.215,.267],[-.195,-.44,.48],[-.316,-.564,.669]]
      ].map(path=>path.map(([x,y,z])=>[side*x,y,z]));
      // 開通飛行の翼端渦がたどる、手首基準の一番長い指先。
      wings.at(-1).end=v(...fingers[0].at(-1));
      for(let i=0;i<fingers.length;i++)sweep(wrist,fingers[i],u=>(i?.041:.06)*(1-u)**.62+.005,0x9044bb,14,8);
      const curves=fingers.map(p=>new T.CatmullRomCurve3(p.map(q=>v(...q))));
      for(let i=0;i<3;i++){
        const pos=[],idx=[],n=12;
        for(let u=0;u<=n;u++)for(let j=0;j<=n;j++){
          const t=u/n,l=j/n,bow=Math.sin(l*Math.PI);
          const p=curves[i].getPoint(t).lerp(curves[i+1].getPoint(t),l);
          p.y+=bow*(.073*Math.sin(t*Math.PI)+.092*t**4);
          p.z-=bow*.134*t**4;
          pos.push(p.x,p.y,p.z);
          const a=u*(n+1)+j;
          if(u<n&&j<n)idx.push(a,a+1,a+n+1,a+n+1,a+1,a+n+2);
        }
        const surface=new T.BufferGeometry();surface.setIndex(idx);
        surface.setAttribute('position',new T.Float32BufferAttribute(pos,3));surface.computeVertexNormals();
        add(wrist,surface,0xffb1f2,(_x,_y,_z,j)=>{
          const r=Math.floor(j/(n+1))/n,q=j%(n+1)/n;
          const edge=Math.sin(q*Math.PI);
          const vein=.038*Math.cos(60*q+4*r);
          const lit=.61+.34*edge+vein;
          return [(.18+.87*r*r)*lit,(.24+.69*r)*lit,(.68+.26*r+.13*edge)*lit];
        });
      }
    }
    for(const [node,{positions,normals,tints,indices}] of clusters){
      const shape=new T.BufferGeometry();shape.setIndex(indices);
      shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      shape.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      shape.setAttribute('color',new T.Float32BufferAttribute(tints,3));
      node.add(new T.Mesh(shape,skin));
    }
    clusters.clear();
    const feet=torso.children.filter(o=>o.userData.foot);
    function pose(phase,time,bank=0,pitch=0,strength=1){
      torso.position.y=.036*Math.sin(phase-.4);
      head.rotation.set(.055*Math.sin(phase-.17)+pitch*.11,-bank*.36,-bank*.17);
      const blink=time%4.1;
      eyes.scale.y=1-.982*Math.max(0,1-Math.abs(blink-3.8)*12);
      tail.rotation.set(.38+.122*Math.sin(phase*.68-2)-pitch*.2,.35*Math.sin(phase*.52-.4)+bank*.5,0);
      for(const foot of feet){
        const {rear,side}=foot.userData;
        foot.rotation.x=(rear?-.32:.07)+.14*Math.sin(phase-.45)+side*bank*.39;
      }
      for(const {side,shoulder,wrist} of wings){
        const wave=phase+.29*Math.sin(phase);
        shoulder.rotation.z=side*(-.08+strength*.47*Math.sin(wave));
        shoulder.rotation.y=side*(.04-.063*Math.cos(wave));
        wrist.rotation.z=side*(.082+.42*strength*Math.sin(wave-1.05));
        wrist.rotation.x=.10+.29*strength*Math.cos(wave-.7);
        wrist.rotation.y=-side*strength*(.15+.16*Math.cos(wave));
      }
    }
    pose(0,0);
    return {group,head,torso,wings,pose};
  }
  root.RondoPoro={create};
})(window);
