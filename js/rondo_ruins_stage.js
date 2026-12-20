// 元宮の１部屋を立体で組み、石積みと日差しを一度だけ描き込む。
// 携帯端末は手番ごとに影を再計算しない。板の座標は軽量版の同じ石の中心に合わせる。
(function(root){
  'use strict';
  const worker=typeof document==='undefined';
  if(worker)importScripts('vendor/three-r160.min.js','rondo_ruins.js'+root.location.search);
  const source=worker?'':document.currentScript?.src;
  const canvas=()=>worker?new OffscreenCanvas(980,1260):document.createElement('canvas');
  const G=root.RondoRuins,PI=Math.PI;
  const sin=80/94,cos=Math.sqrt(1-sin*sin);
  const depth=y=>y-487/80;
  const tint={
    yard:[0xffeca6,0x92dbf4,0x27624f,0x5c9630],
    pool:[0xbfefff,0x77bfec,0x34476b,0x5bc989],
    fern:[0xffe487,0x96dcbe,0x4d5444,0x86b02b],
    belfry:[0xffbc7b,0xbfbfef,0x304762,0x9c9226],
    stands:[0xffe29d,0xbaccee,0x415839,0x81af38],
    wing:[0xe5f7ff,0x85bdff,0x3b6581,0x7faf63],
    run:[0xffc385,0xcc9cb0,0x763136,0xaa6432],
    well:[0xfffcb1,0x94c2dd,0x354742,0xa4b531],
    vault:[0xe5bfff,0x9dabe8,0x413466,0x854f99]
  };
  function create(T,images){
    const {stone,floor}=images;
    const cv=canvas();
    const gl=cv.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true});
    if(!gl)return null;
    const renderer=new T.WebGLRenderer({canvas:cv,context:gl,alpha:true,antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(980,1260,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0,0);
    const camera=new T.OrthographicCamera(-490/94,490/94,630/94,-630/94,.1,60);
    camera.position.set(0,27*sin,27*cos);camera.lookAt(0,0,0);
    const textures=[],materials=[],geometry=[],buffers=new Map();
    function texture(source){
      const tex=new T.Texture(source);tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;tex.needsUpdate=true;
      textures.push(tex);return tex;
    }
    function material(args,shade=false){
      const a=new T.MeshLambertMaterial(args);
      if(shade)a.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 vRuins;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nvRuins=(instanceMatrix*vec4(position,1.)).xyz;');
        shader.fragmentShader='varying vec3 vRuins;\n'+shader.fragmentShader.replace('#include <map_fragment>',[
          '#ifdef USE_MAP',
          '  vec2 mip=vMapUv;',
          '  if(abs(normalize(cross(dFdx(vRuins),dFdy(vRuins))).y)>.8) mip=vRuins.xz*.465;',
          '  diffuseColor *= texture2D(map,mip);',
          '#endif',
          'float shadowPattern=sin(vRuins.x*2.9+vRuins.z*1.8+sin(vRuins.x*3.3)+sin(vRuins.z*3.5));',
          'float rays=sin(vRuins.x*1.46+vRuins.z*.77+sin(vRuins.z*.65)*.52+.18*shadowPattern);',
          'float leaf=smoothstep(.04,.58,rays+.21*shadowPattern);',
          'diffuseColor.rgb*=mix(vec3(.58,.75,.87),vec3(1.45,1.29,1.1),leaf);',
          'diffuseColor.rgb*=1.-.36*smoothstep(3.65,5.,abs(vRuins.x));',
          'diffuseColor.rgb+=vec3(.005,.062,.071)*exp(-abs(vRuins.y+.24)*3.);'
        ].join('\n'));
      };
      materials.push(a);return a;
    }
    const brick=material({map:texture(stone)},true),paving=material({map:texture(floor)},true);
    const gold=material({color:0xffc56d,emissive:0x593111}),jade=material({color:0x89ffe4,emissive:0x24ddd6});
    const plants=material({color:0xffffff,side:T.DoubleSide}),solid=material({color:0xffffff});
    const box=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,12,1,false,PI/12);
    const sphere=new T.IcosahedronGeometry(1,0),cone=new T.ConeGeometry(1,1,8);
    const leaf=new T.OctahedronGeometry(1);
    const circle=new T.TorusGeometry(1,.044,6,28);
    const post=new T.CylinderGeometry(.84,1,1,8);
    geometry.push(box,cylinder,sphere,leaf,circle,cone,post);
    function add(shape,mat,x,y,z,w,h,d,col=0xffffff,rz=0,ry=0,rx=0){
      const key=shape.id+'-'+mat.id;
      if(!buffers.has(key))buffers.set(key,{shape,mat,parts:[]});
      const parts=buffers.get(key).parts;
      parts.push({x,y,z,w,h,d,col,rx,ry,rz});
    }
    const block=(mat,...v)=>add(box,mat,...v);
    const disk=(mat,x,y,z,r,h,col)=>add(cylinder,mat,x,y,z,r,h,r,col);
    const jewel=(x,y,z,r=.12)=>add(leaf,jade,x,y,z,r,r*1.7,r);
    const noise=(x,z)=>Math.abs(Math.sin(19.37*x+31.19*z)*32179.71)%1;
    const green=(x,z,a)=>noise(x+a,z);
    let last=null,failed=false;
    function bake(s){
      const scene=new T.Scene();
      const [warm,sky,ground,plant]=tint[s.kind];
      const sun=new T.DirectionalLight(warm,2.13);
      const sign=s.mirror?1:-1;
      sun.position.set(sign*7,12,-5.6);sun.castShadow=true;
      Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:38});
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.017;
      scene.add(sun,sun.target,new T.HemisphereLight(sky,ground,1.54));
      const west=new T.DirectionalLight(0x8bfff4,.57);west.position.set(-sign*4,1,6);scene.add(west);
      function fern(x,y,z,size){
        const k=noise(x,z);
        for(let i=0;i<8;i++){
          const a=i*2.38+3*k,d=size*(.3+.9*green(x,z,i));
          add(leaf,plants,x+d*.3*Math.sin(a),y+d*.28,z+d*.3*Math.cos(a),d*.105,d*.56,d*.036,
            i%4===0?0xcbdf67:i%3===0?0x315d30:plant,0,a,.58+i*.092);
        }
        if(k>.72)for(let i=0;i<5;i++){
          add(sphere,plants,x+.061*Math.sin(i*1.26),y+size*.57,z+.061*Math.cos(i*1.26),.06,.061,.054,
            k>.88?0xff8c4c:0xfffbcb);
        }
      }
      function tower(x,y,z,r,k){
        const n=noise(x,z);
        disk(brick,x,y-.15,z,r*1.24,.42);
        disk(brick,x,y+.085,z,r*1.09,.18);
        add(post,brick,x,y+k*.5+.14,z,r,k,r);
        disk(gold,x,y+.19,z,r*1.013,.047);
        disk(brick,x,y+k+.18,z,r*1.15,.16);
        disk(gold,x,y+k+.23,z,r*1.19,.029);
        disk(paving,x,y+k+.306,z,r*1.08,.10);
        if(n>.33)fern(x-r*.45,y+k+.34,z+r*.24,r*.81);
        if(n<.45)fern(x+.28,y,z+.3,r*.73);
      }
      const stair=s.kind==='stands',spire=s.kind==='belfry',high=s.kind==='wing',dark=s.kind==='vault';
      for(let j=0;j<=13;j++){
        for(const side of [-1,1]){
          const x=side*5.01,z=depth(j);
          block(brick,x,-.33,z,.93,1.2,1.01);
          if(j%3===1){
            tower(x,.12,z,.42,spire?1.29:high?.97:.7);
            jewel(x-side*.22,spire?1.71:1.1,z+.16,.114);
          }else fern(x-side*.13,.12,z,s.kind==='fern'?1.01:.65);
          if(j%2)block(gold,x-side*.426,.29,z,.045,.044,2.02);
        }
      }
      for(let i=0;i<G.N;i++){
        const x=G.X(i)-4,z=depth(G.Y(i)),t=s.floor[i];
        const y=s.height[i]*74/(94*cos);
        if(t==='~'||t==='=')continue;
        if(G.Y(i)===0||G.Y(i)===12){
          if(G.Y(i)===0){
            if(!s.doors.includes(i))block(brick,x,.24,z-.48,.995,1.87,1.12);
            else block(paving,x,-.16,z,.994,.32,1);
          }else{
            for(let j=0;j<4;j++)block(brick,x,-.18-j*.07,z-.38+j*.25,.997,.27,.246);
            if(Math.abs(x)>1)fern(x,-.08,z,.64);
          }
          continue;
        }
        if(s.bridges.includes(i)){
          for(let j=0;j<5;j++)block(solid,x,.02,z-.4+j*.20,.999,.095,.188,j%2?0x9f6734:0xc79555);
          for(const side of [-1,1])block(gold,x+side*.394,.067,z,.04,.017,1);
          continue;
        }
        const n=noise(x,z);
        const tintFloor=new T.Color().setScalar(.85+n*.25);
        block(brick,x,y-.55,z,.991,.86,.992);
        block(paving,x,y-.076,z,.984,.152,.981,tintFloor);
        if(t==='#'){
          const k=n*.53+.21;
          if(stair){
            for(let j=0;j<3;j++)block(brick,x,y+.2+(2-j)*.16,z+(j-1)*.32,.99,.43,.337);
          }else if(s.kind==='fern'){
            for(let j=0;j<5;j++)add(sphere,plants,x+.23*Math.cos(j*2.4),y+.19,z+.26*Math.sin(j*2.4),.34,.32+green(x,z,j)*.42,.32,j%2?0x6d942e:plant);
            fern(x,y+.55,z,1.04);
          }else if(spire&&i%2){
            tower(x,y,z,.34,.33);
            add(post,gold,x,y+.72,z,.29,.44,.29);disk(gold,x,y+.52,z,.35,.044);
          }else{
            tower(x,y,z,.34,k);
            if(dark||high)jewel(x,y+k+.49,z,.108);
          }
        }else if(n<.18&&t==='.'&&!s.markers[i])fern(x+.39,y,z+.39,.29);
        if(t==='!'||s.markers[i])continue;
        if((i%4===0&&s.kind==='run')||G.X(i)===4&&dark){
          block(gold,x,y+.005,z,.038,.012,.92);
        }
      }
      for(const i of s.doors){
        const x=G.X(i)-4,z=depth(0)-.22;
        for(const side of [-1,1]){
          const xx=x+side*.718;
          tower(xx,0,z,.22,.97);jewel(xx,1.51,z,.128);
          for(let j=0;j<4;j++){
            const a=.26+.14*j;
            add(leaf,gold,x+side*(.52+j*.146),1.38+.13*j,z,.102,.38,.132,0xffffff,-side*(.75+a));
          }
        }
        block(brick,x,1.23,z,1.73,.23,.38);block(gold,x,1.32,z+.196,1.79,.049,.05);
        jewel(x,1.45,z+.15,.18);
        for(let j=-2;j<=2;j++)block(gold,x+.18*j,.53,z,.059,1.14,.045);
        add(circle,gold,x,.68,z+.072,.42,.42,.42);
      }
      if(s.bridges.length){
        for(const n of [0,2]){
          const i=s.bridges[n];
          for(const j of [-1,1]){
            const x=G.X(i)-4+(n===0?-.48:.48),z=depth(G.Y(i))+j*.71;
            tower(x,.02,z,.105,.46);
            jewel(x,.92,z,.064);
          }
        }
      }
      const tmp=new T.Object3D(),color=new T.Color(),meshes=[];
      for(const b of buffers.values()){
        if(!b.parts.length)continue;
        const m=new T.InstancedMesh(b.shape,b.mat,b.parts.length);
        let j=0;
        for(const p of b.parts){
          tmp.position.set(p.x,p.y,p.z);tmp.rotation.set(p.rx,p.ry,p.rz,'YXZ');
          tmp.scale.set(p.w,p.h,p.d);tmp.updateMatrix();m.setMatrixAt(j,tmp.matrix);
          m.setColorAt(j++,color.set(p.col));
        }
        m.receiveShadow=true;m.castShadow=true;m.frustumCulled=false;
        b.parts.length=0;scene.add(m);meshes.push(m);
      }
      try{renderer.render(scene,camera)}finally{
        for(const m of meshes)m.dispose();sun.shadow.dispose();scene.clear();
      }
    }
    const cache=canvas();cache.width=980;cache.height=1260;
    let bridge=-1;
    function draw(g,s){
      if(failed||gl.isContextLost())return false;
      if(s!==last||s.pressed!==bridge){
        try{
          bake(s);
          const t=cache.getContext('2d');t.clearRect(0,0,980,1260);t.drawImage(cv,0,0);last=s;bridge=s.pressed;
        }catch(e){failed=true;console.warn('回廊を軽量表示に切り替えます',e);return false}
      }
      g.drawImage(cache,0,0);return true;
    }
    return {draw,dispose(){
      for(const i of [...materials,...geometry,...textures])i.dispose();
      buffers.clear();renderer.dispose();renderer.forceContextLoss?.();cache.width=cv.width=1;
    }};
  }
  // 各部屋の立体描画は入室時と橋が降りた時だけ。一歩ごとの描画とは独立させる。
  if(worker){
    const fetchTile=async name=>{
      const response=await fetch('../images/story/late/rondo_'+name+'.webp');
      if(!response.ok)throw Error('床材の読み込みに失敗');
      return createImageBitmap(await response.blob(),{imageOrientation:'flipY'});
    };
    let scene;
    // 立体側で陰影を確定してから渡す。描画待ちのテクスチャを操作側で同期させない。
    const render=canvas(),g=render.getContext('2d',{willReadFrequently:true});
    root.onmessage=async({data:{id,room}})=>{
      try{
        scene??=Promise.all([fetchTile('masonry'),fetchTile('paving')]).then(([stone,floor])=>create(root.THREE,{stone,floor}));
        const stage=await scene;
        g.clearRect(0,0,980,1260);
        if(!stage?.draw(g,room))throw Error('立体描画を使用できません');
        const image=render.transferToImageBitmap();
        root.postMessage({id,image},[image]);
      }catch{root.postMessage({id,failed:true})}
    };
    return;
  }
  function background(changed,unavailable){
    if(!source||!root.Worker||!root.OffscreenCanvas||!root.createImageBitmap||location.protocol==='file:')return null;
    let job;
    try{job=new Worker(source,{name:'元宮の石床'})}catch{return null}
    let closed=false,id=0,active=null,pressed=null,bitmap=null;
    function dispose(){
      if(closed)return;
      closed=true;job.terminate();bitmap?.close();bitmap=null;
    }
    function fail(){
      if(closed)return;
      dispose();unavailable();
    }
    job.onerror=e=>{e.preventDefault();fail()};
    job.onmessage=({data})=>{
      if(closed||data.id!==id){data.image?.close();return}
      if(data.failed)return fail();
      bitmap?.close();bitmap=data.image;changed();
    };
    return {draw(g,s){
      if(closed)return false;
      if(active!==s||pressed!==s.pressed){
        bitmap?.close();bitmap=null;active=s;pressed=s.pressed;
        const {kind,mirror,doors,floor,height,markers,bridges}=s;
        try{job.postMessage({id:++id,room:{kind,mirror,doors,floor,height,markers,bridges,pressed}})}
        catch{fail()}
      }
      if(!bitmap)return false;
      g.drawImage(bitmap,0,0);return true;
    },dispose};
  }
  root.RondoRuinsStage={create,background};
})(typeof window==='undefined'?self:window);
