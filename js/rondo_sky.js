// ロンド元宮。陸の遺跡は固定し、カメラと水面の鏡像を同じ飛行座標で更新する。
(function(root){
  'use strict';
  const G=root.RondoAir;
  function makeWorld(T,scene,map,rock,atlas){
    const ferns=[],crests=[];
    const material=new T.MeshLambertMaterial({map:rock});
    // 側面には湖の照り返し、上面には葉陰。空の光が石の凹凸に沿って変化する。
    const shade=mat=>{
      mat.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 stone;\n'+shader.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\nstone=(instanceMatrix*vec4(position,1.)).xyz;');
        shader.fragmentShader='varying vec3 stone;\n'+shader.fragmentShader.replace('#include <map_fragment>',[
          '#include <map_fragment>',
          map.photo?'if(stone.y<0.)discard;':'if(stone.z>cameraPosition.z-5.6||stone.y<0.)discard;',
          'float umbra=.5+.5*sin(stone.y*1.3+.43*stone.x+sin(stone.z*.69+stone.x*.84)*1.6);',
          'float wash=smoothstep(0.,1.6,stone.y);',
          'diffuseColor.rgb*=mix(vec3(.39,.74,.72),vec3(.88,.94,.95),wash);',
          'diffuseColor.rgb*=mix(vec3(.74,.9,1.),vec3(2.7,2.04,1.31),smoothstep(.46,.97,umbra)*.88);',
          'diffuseColor.rgb+=vec3(.012,.14,.095)*exp(-abs(stone.y-.3)*2.5);'
        ].join('\n'));
      };
      return mat;
    };
    shade(material);
    const metal=new T.MeshPhongMaterial({color:0xefba58,specular:0xffce89,shininess:19});
    const moss=new T.MeshLambertMaterial({color:0x688232});
    const boxes=[],round=[],strips=[],green=[],jades=[],ridges=[],knots=[],palm=[],blades=[];
    shade(metal);shade(moss);
    const gem=shade(new T.MeshLambertMaterial({color:0x52f2de,emissive:0x078b94}));
    const trim=shade(new T.MeshLambertMaterial({color:0xda9e41,emissive:0x532811}));
    const rnd=i=>.5+.5*Math.sin(i*15.813+Math.cos(i*22.1));
    for(const {x,d,r,h,kind} of map.posts){
      // 一枚岩を縦に引き伸ばさず、積み上げるごとに石目を回す。
      const n=Math.ceil(h/(r*1.37));
      for(let i=0;i<n;i++){
        const size=r*(1-.078*i/n);
        round.push([x,(i+.5)*h/n,-d,size,h/n-.014,size,0,Math.floor(rnd(d+i)*4)*Math.PI/4]);
      }
      for(const [y,k,b] of [[.29,1.3,.78],[.96,1.15,.45],[h-.56,1.09,.38],[h-.1,1.17,.41]]){
        boxes.push([x,y,-d,r*k*1.73,b,r*k*1.73,0,.05]);
      }
      if(kind==='gate'){
        for(const y of [1.25,h-1.22,h-1.03,h-.34])strips.push([x,y,-d,1.09*r,.105,r*1.09]);
        // 対の尖塔。位置が同じ二つの門でも遠くから見分けられるようにする。
        for(const side of [-1,1]){
          const a=side*.54*r;
          boxes.push([x+a,h*.51,-d+r*.86,.32*r,h-2.65,.32*r]);
          ridges.push([x+a,h*.51,-d+r*1.04,.046*r,h-2.8,.08*r]);
        }
        ridges.push([x,h*.51,-d+r*1.02,.17,h*.39,.11]);
        knots.push([x,h*.51,-d+r*1.06,.71*r,.97*r,.32*r,Math.PI*.25]);
        jades.push([x,h*.51,-d+r*1.31,.37*r,.91*r,.33*r]);
        ridges.push([x,h+.25,-d,1.46*r,.11,1.46*r]);
        boxes.push([x,h+.52,-d,1.18*r,.45,1.18*r]);
        jades.push([x,h+.85,-d,r*.32,r*.63,r*.32]);
        for(let i=0;i<4;i++){
          const a=i*Math.PI/2;
          boxes.push([x+.89*r*Math.sin(a),h*.51,-d+.89*r*Math.cos(a),.23*r,h-2.1,.23*r]);
        }
      }
      green.push([x,h+.11,-d,r*.92,.21,r*.98]);
      if(atlas){
        // 中庭に自生する羊歯。石の上と水際に根を置き、角度をずらして重ねる。
        for(let i=0;i<3;i++){
          const v=i*2.094+rnd(d),k=(.85+.71*rnd(x+i))*r;
          ferns.push([x+.63*r*Math.sin(v),h+k*.29,-d+.63*r*Math.cos(v),k,k,1,0,v]);
        }
        if(r>1.3||kind==='gate'){
          const k=r*(.94+.35*rnd(x));
          ferns.push([x+Math.sign(x||1)*r*.64,k*.34,-d+1.15*r,k,k,1,0,-.22*x]);
          ferns.push([x-r*.48,h-.07,-d+1.03*r,k*.91,k*.82,1,-.32,.19]);
        }
        continue;
      }
      for(let i=0;i<9;i++){
        const v=i*2.399+d;
        const h1=.6+rnd(x+i)*1.14;
        palm.push([x+.68*Math.sin(v)*r,h+.31,-d+Math.cos(v)*r,.28,h1,.21,-Math.sin(v)*1.32,v,Math.cos(v)*.9]);
        if(kind==='gate'||r>1.7){
          const dx=r*(i<5?.88:-.84)+.18*Math.sin(v);
          for(let j=1;j<=3;j++){
            const dy=j*.57;
            blades.push([x+dx+.17*Math.cos(i*21+j),h-j*.44*rnd(x+i+2),-d+1.06*r+.15*Math.sin(v+j),.14,.35*rnd(i*5-j)+.17,.11,Math.sin(i*2+j),v*.11]);
          }
        }
      }
      for(let i=0;i<8;i++){
        const k=rnd(d+i+x),b=.17+.75*k*k;
        green.push([x+r*1.96*(rnd(i+d)-.5),h+.15-b*.5,-d+r*(.94+.14*k),.11+.14*k,b,.12,-.1]);
      }
    }
    // 梁の内縁は当たり判定と同じ放物線。
    for(const {x,d,h,r,l} of map.spans){
      for(let i=-4;i<=4;i++){
        const u=i/4.5,b=h-1.6*u*u,t=h+1.2-b;
        boxes.push([x+u*l,b+t*.5,-d,l/4.44,t,1.54*r,-Math.atan(1.65*u/l)]);
        boxes.push([x+u*l,h+1.28,-d,l/4.51,.2,1.79*r]);
        green.push([x+u*l,h+1.47,-d,l/4.57,rnd(d+i)*.38,.92*r]);
        ridges.push([x+u*l,b+.09,-d+r*.8,l/4.44,.086,.11,-Math.atan(3.2*u/l)]);
        if(!i&&atlas){
          // 梁の浮彫。上から飛び越えられる高さを石像で塞がない。
          crests.push([x,h+.88,-d+r*.99,4.34,2.15,1]);
          for(const side of [-1,1])ridges.push([x+side*2.81,h+.59,-d+r*.92,1.31,.095,.19,side*.25]);
        }else if(!i){
          knots.push([x,h+.63,-d+r*1.01,1.64,1.64,.56,Math.PI/4]);
          jades.push([x,h+.63,-d+r*1.28,.48,1.02,.45]);
          for(const side of [-1,1]){
            for(let j=1;j<=3;j++){
              ridges.push([x+side*(j*.67+.77),h+.66-j*.065,-d+r*.92,1.08,.12,.19,side*.46]);
            }
          }
        }
      }
    }
    const sections=[];
    function group(list,geo,mat){
      // 近くの区画だけを転送する。岸の外も遠景も毎フレーム描かない。
      list.sort((a,b)=>b[2]-a[2]);
      const bins=new Map();
      for(const row of list){
        const zone=Math.floor(-row[2]/44);
        if(!bins.has(zone))bins.set(zone,[]);
        bins.get(zone).push(row);
      }
      for(const [zone,rows] of bins)chunk(rows,geo,mat,zone);
    }
    function chunk(list,geo,mat,zone){
      const nodes=new T.InstancedMesh(geo,mat,list.length),o=new T.Object3D();
      for(let i=0;i<list.length;i++){
        const [x,y,z,a,b,c,rz=0,ry=0,rx=0]=list[i];
        o.position.set(x,y,z);o.scale.set(a,b,c);o.rotation.set(rx,ry,rz);o.updateMatrix();
        nodes.setMatrixAt(i,o.matrix);
        nodes.setColorAt(i,new T.Color().setScalar(.71+.44*rnd(i)));
      }
      scene.add(nodes);
      sections.push({nodes,from:zone*44-6,to:zone*44+50});
    }
    const column=new T.CylinderGeometry(1,1,1,8,1,false,Math.PI/8);
    const uv=column.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*3);
    group(boxes,new T.BoxGeometry(),material);group(round,column,material);
    group(strips,new T.CylinderGeometry(1,1,1,8),metal);group(green,new T.IcosahedronGeometry(.73,0),moss);
    group(knots,new T.BoxGeometry(),metal);group(ridges,new T.BoxGeometry(),trim);
    group(jades,new T.OctahedronGeometry(),gem);
    group(palm,new T.OctahedronGeometry(),shade(new T.MeshLambertMaterial({color:0x709529})));
    group(blades,new T.OctahedronGeometry(),shade(new T.MeshLambertMaterial({color:0x608231})));
    if(atlas){
      const mat=shade(new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide,alphaTest:.48}));
      for(const [list,u] of [[ferns,0],[crests,.5]]){
        const plane=new T.PlaneGeometry(),uv=plane.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setXY(i,u+.003+uv.getX(i)*.494,.003+uv.getY(i)*.494);
        group(list,plane,mat);
      }
    }
    return d=>{for(const {nodes,from,to} of sections)nodes.visible=from<d+116&&to>d-(map.photo?116:8)};
  }
  function water(T,scene,reflection,sky){
    const uniforms={image:{value:sky},mirror:{value:reflection.texture},clock:{value:0},
      ratio:{value:1},travel:{value:0},eye:{value:new T.Vector3()},slope:{value:0},zoom:{value:1},light:{value:0}};
    const mat=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.9999,1.);}',
      fragmentShader:[
        'uniform sampler2D image,mirror;',
        'uniform float clock,ratio,travel,slope,zoom,light;',
        'uniform vec3 eye;varying vec2 v;',
        'void main(){',
        ' float y=.5+slope*zoom-v.y;',
        ' float vx=(v.x-.5)*ratio;',
        // 真下まで写るカメラでは水底の画像端が引き伸ばされる。波の振幅も含めて水面に収める。
        ' float lakeScale=min(.776,.488/(.5+slope*zoom));',
        ' vec2 base=vec2(.44+vx*min(.618,.80/ratio)+eye.x*.002,.497-y*(y<0.?1.30:lakeScale));',
        ' vec3 rgb=texture2D(image,base).rgb;',
        ' if(y>0.){',
        '   float z=eye.y*zoom/max(y,.004);',
        '   vec2 w=vec2(vx*z/zoom+eye.x,z+travel);',
        '   float k=smoothstep(.0,.16,y);',
        '   float r=sin(w.x*1.9+sin(w.y*1.6+clock))*sin(w.y*3.-clock*2.+w.x*1.9);',
        '   float p=sin(w.x*2.6-w.y*7.+sin(w.y*4.+clock)*1.8+clock);',
        '   vec2 uv=base+vec2(r*.005,(r+p)*.004)*k;',
        '   vec3 bottom=texture2D(image,uv).rgb;',
        '   vec4 m=texture2D(mirror,vec2(v.x,1.-v.y)+k*vec2(.009*p,.014*r+.007*p));',
        '   rgb=mix(bottom,m.rgb*vec3(.44,.80,.85)+vec3(.008,.051,.051),m.a*(.90-.29*k));',
        '   float f=abs(sin(w.x*1.46+w.y*.67+sin(w.y*.76-clock*.53))+sin(w.y*1.2-w.x*.73+sin(clock+w.x*1.52)));',
        '   rgb+=vec3(.025,.19,.13)*exp(-f*12.)*k*k;',
        '   rgb+=vec3(1.,.91,.63)*pow(max(.0,r*.54+p*.46),9.)*(.45+k);',
        ' }',
        ' gl_FragColor=vec4(rgb,1.);',
        ' #include <colorspace_fragment>',
        '}'
      ].join('\n')});
    const surface=new T.Mesh(new T.PlaneGeometry(2,2),mat);
    surface.renderOrder=-100;surface.frustumCulled=false;scene.add(surface);
    return {surface,uniforms};
  }
  function prepare(T,canvas,map,sky,stone,atlas){
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.2,116);
    const mirror=new T.PerspectiveCamera(),textures=[];
    const reflection=new T.WebGLRenderTarget(164,312,{depthBuffer:true});
    const dispose=()=>{
      scene.traverse(o=>{
        o.geometry?.dispose();o.dispose?.();
        for(const m of [].concat(o.material||[]))m.dispose();
      });
      for(const tex of textures)tex.dispose();
      reflection.dispose();renderer.dispose();renderer.forceContextLoss?.();
    };
    try{
      const tex=img=>{
        const t=new T.Texture(img);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;textures.push(t);return t;
      };
      const rock=tex(stone);rock.wrapS=rock.wrapT=T.RepeatWrapping;rock.anisotropy=2;
      scene.fog=new T.FogExp2(0xb6e7ed,.011);
      scene.add(new T.HemisphereLight(0xfff4e0,0x9bcfd8,1.46));
      const sun=new T.DirectionalLight(0xffefcb,2.75);
      sun.position.set(-6,8,2);scene.add(sun);
      const cull=makeWorld(T,scene,map,rock,atlas&&tex(atlas));
      const {surface,uniforms:U}=water(T,scene,reflection,tex(sky));
      const model=root.RondoPoro.create(T);
      const rider=model.group;scene.add(rider);
      rider.scale.setScalar(.70);
      const boat=new T.Group();scene.add(boat);boat.scale.setScalar(.049);
      for(const {vertices,color} of root.RondoModels.hull){
        const geo=new T.BufferGeometry(),v=[];
        for(let i=1;i<vertices.length-1;i++)v.push(...vertices[0],...vertices[i],...vertices[i+1]);
        geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
        boat.add(new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide})));
      }
      const stars=map.jewels.map(p=>{
        const gem=new T.Mesh(new T.OctahedronGeometry(.68),new T.MeshPhongMaterial({
          color:0xffc448,emissive:0xf48c13,emissiveIntensity:.73,specular:0xffecb8,shininess:32
        }));
        scene.add(gem);gem.scale.y=1.73;gem.position.set(p.x,p.y,-p.d);return gem;
      });
      function draw(s,c){
        const {width,height,phase,t,x,y,d,pitch,focal}=c;
        if(canvas.width!==width||canvas.height!==height){
          renderer.setSize(width,height,false);
          reflection.setSize(Math.ceil(width*.38),Math.ceil(height*.38));
        }
        cull(s.d);
        if(map.photo)camera.near=c.near;
        camera.aspect=width/height;camera.fov=360/Math.PI*Math.atan(.5/focal);camera.updateProjectionMatrix();
        camera.position.set(x,y,-d);camera.rotation.set(-pitch,c.yaw||0,0,'YXZ');
        U.eye.value.copy(camera.position);U.travel.value=d;U.slope.value=Math.tan(pitch);
        U.ratio.value=camera.aspect;U.clock.value=t;U.zoom.value=focal;
        rider.position.set(s.x,s.y+Math.sin(phase)*.072,-s.d);
        rider.rotation.set(s.vy*.024,-s.vx*.031-Math.cos(t*.8)*.047,-s.bank*.83,'YXZ');
        model.pose(phase,t,s.bank,s.vy*.07,s.vy< -3||s.dive?.10:s.boost?.32:.78);
        boat.position.set(s.paper.x,.20+.06*Math.sin(4*t),-s.paper.d);
        boat.rotation.set(.08*Math.sin(t*4),Math.PI/2-Math.atan(G.river(s.paper.d+1,map.sign)-s.paper.x),.037*Math.sin(t*5),'YXZ');
        for(const [i,v] of stars.entries()){v.visible=!map.photo&&!map.jewels[i].found&&!map.jewels[i].missed;v.rotation.y=t*2}
        // 反射用の視点で陸を一度だけ小さく描く。水面は最後にこの像をゆがめる。
        mirror.copy(camera);mirror.position.y=-y;mirror.rotation.x=pitch;
        if(c.updateMirror){
          // 高空ではポロは水鏡の画角外。湖面に近づいたら翼の反射を戻す。
          rider.visible=map.photo||s.y<5;
          surface.visible=false;renderer.setRenderTarget(reflection);renderer.render(scene,mirror);
          rider.visible=true;
        }
        surface.visible=true;renderer.setRenderTarget(null);renderer.render(scene,camera);
      }
      return {draw,dispose};
    }catch(e){dispose();throw e}
  }
  function load(url){
    const img=new Image();img.src=url;return img;
  }
  // 初めて絵地図を解いた余韻のうちに画像だけを展開。描画領域は飛ぶ時に作る。
  let pending=null;
  function warm(){
    if(pending)return pending;
    const sky=load(G.SKY),stone=load(G.ROCK),atlas=load('images/story/late/rondo_court.webp');
    const optional=Promise.race([atlas.decode().catch(()=>null),new Promise(done=>setTimeout(done,1400))]);
    const runtime=typeof rcLoadChaseRuntime==='function'?Promise.resolve().then(()=>rcLoadChaseRuntime()):null;
    pending={sky,stone,atlas,ready:Promise.all([runtime,sky.decode(),stone.decode(),optional])};
    pending.ready.catch(()=>{});
    const ticket=pending;
    setTimeout(()=>{if(pending===ticket)pending=null},8000);
    return ticket;
  }
  function mount(stage,s,calm,invalidate){
    const {sky,stone,atlas,ready}=warm(),icon=load('images/dragons/poro.png');
    pending=null;
    const canvas=document.createElement('canvas'),fx=document.createElement('canvas');
    canvas.className='ra-world';fx.className='ra-fx';stage.append(canvas,fx);
    const ctx=fx.getContext('2d');
    const rig=typeof _rcDragonRigV2==='function'?_rcDragonRigV2('poro'):null;
    let disposed=false,world=null,phase=0,t=0,w=1,h=1,quality=1,frames=0,mean=0;
    // 同じモデルから描いた飛行用のコマ。立体の初期化に失敗した時と、一時停止で軽量表示を選んだ時に読む。
    let sheet=null,turn=null,loading=null,failed=false;
    function framesReady(){
      if(!loading){
        sheet=load('images/story/late/rondo_airstrip.webp');
        if(s.map.photo)turn=load('images/story/late/rondo_turn.webp');
        loading=Promise.allSettled([sheet.decode(),turn?.decode(),sky.decode()]);
      }
      return loading;
    }
    const lost=()=>{
      if(disposed||failed)return;
      failed=true;canvas.hidden=true;
      framesReady().then(()=>{if(!disposed){stage.dataset.ready='flat';invalidate?.()}});
    };
    const canSwitch=()=>!!world&&!disposed&&!failed&&!s.map.photo;
    let qualityRequest=0;
    async function smooth(on){
      const request=++qualityRequest;
      if(!canSwitch())return false;
      if(on){
        await framesReady();
        if(request!==qualityRequest||!canSwitch()||!sheet.naturalWidth||!sky.naturalWidth)return false;
      }
      canvas.hidden=on;
      stage.dataset.ready=on?'flat':'gl';
      draw(0);
      return true;
    }
    canvas.addEventListener('webglcontextlost',lost);
    function boot(){
      if(!root.RondoPoro||typeof rcLoadChaseRuntime!=='function')return lost();
      if(!canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'}))return lost();
      ready.then(()=>{
        if(!disposed&&root.THREE&&!canvas.hidden){world=prepare(root.THREE,canvas,s.map,sky,stone,atlas.complete&&atlas.naturalWidth?atlas:null);stage.dataset.ready='gl';invalidate?.()}
      }).catch(e=>{lost();console.warn('水路を軽量表示に切り替えました',e)});
    }
    try{boot()}catch{lost()}
    const limit=setTimeout(()=>{if(!disposed&&!world){lost()}},3500);
    const c={x:0,y:0,d:0,pitch:.135,focal:.89,updateMirror:true};
    function resize(){
      w=Math.max(1,stage.clientWidth);h=Math.max(1,stage.clientHeight);
      const scale=s.map.photo?Math.min(2.5,960/w):Math.min(1.65,devicePixelRatio||1,1040/h);
      fx.width=Math.round(w*scale);fx.height=Math.round(h*scale);
      ctx.setTransform(scale,0,0,scale,0,0);
      const resolution=s.map.photo?scale:Math.min(scale,1.38)*quality;
      c.width=Math.round(w*resolution);c.height=Math.round(h*resolution);
    }
    const ro=new ResizeObserver(()=>{resize();invalidate?.()});ro.observe(stage);resize();
    const xy=(x,y,d)=>{
      const z=c.yaw?(d-c.d)*Math.cos(c.yaw)-(x-c.x)*Math.sin(c.yaw):d-c.d;
      const side=c.yaw?(x-c.x)*Math.cos(c.yaw)+(d-c.d)*Math.sin(c.yaw):x-c.x;
      const a=y-c.y,reach=z*Math.cos(c.pitch)-a*Math.sin(c.pitch);
      const k=h*c.focal/Math.max(.1,reach);
      return {x:w*.5+side*k,y:h*.5-(a*Math.cos(c.pitch)+z*Math.sin(c.pitch))*k,k,z};
    };
    function stoneBlock(x,y,w,h){
      if(w<1||h<1||x>fx.width||x+w<0||y>fx.height||y+h<0)return;
      if(stone.naturalWidth)ctx.drawImage(stone,x,y,w,h);
      else{ctx.fillStyle='#506759';ctx.fillRect(x,y,w,h)}
      ctx.fillStyle='#11283076';ctx.fillRect(x+.7*w,y,.3*w,h);
      ctx.fillStyle='#fbe9c388';ctx.fillRect(x,y,.6*w,1.3);
    }
    function flat(){
      if(sky.naturalWidth){
        const width=Math.max(h/.618,w/.80),left=w*.5-width*(.44+c.x*.002);
        const lake=h*(.5-Math.tan(c.pitch)*c.focal),cut=sky.height*.503;
        const above=h*.503/1.30,below=Math.max(h*.497/.776,h-lake+1);
        ctx.drawImage(sky,0,0,sky.width,cut,left,lake-above,width,above+1);
        ctx.drawImage(sky,0,cut,sky.width,sky.height-cut,left,lake,width,below);
      }
      const all=[...s.map.posts,...s.map.spans,s.paper];
      const items=s.map.photo?all.filter(p=>!p.l||Math.abs(Math.cos(c.yaw))>.66)
        .map(p=>({p,z:xy(p.x,0,p.d).z})).filter(q=>(q.p===s.paper&&s.pair||q.z>c.near+.58)&&q.z<96).sort((a,b)=>b.z-a.z).map(q=>q.p):
        all.filter(p=>p.d>c.d+1.4&&p.d<s.d+96).sort((a,b)=>b.d-a.d);
      for(const p of items){
        const low=xy(p.x,0,p.d),high=xy(p.x,p.h||0,p.d);
        if(p===s.paper){
          if(s.map.photo){
            const facing=Math.PI/2-Math.atan(G.river(p.d+1,s.map.sign)-p.x);
            ctx.save();ctx.translate(low.x,low.y);ctx.scale(low.k*.049,low.k*.049);
            root.RondoModels.boat2d(ctx,{x:0,y:0,z:3,bank:.18,angle:c.yaw-facing});
            ctx.restore();continue;
          }
          if(sheet?.naturalWidth){
            const k=low.k*.049;
            ctx.drawImage(sheet,1664,1280,256,256,low.x-32*k,low.y-50*k,64*k,64*k);continue;
          }
          ctx.save();ctx.translate(low.x,low.y);ctx.scale(low.k*.049,low.k*.049);
          root.RondoModels.boat2d(ctx,{x:0,y:0,z:0,bank:.2,angle:-1.25});ctx.restore();continue;
        }
        const r=p.r*low.k;
        ctx.save();ctx.globalAlpha=Math.min(1,(96-low.z)/48);
        if(sheet?.naturalWidth){
          if(p.l){
            const top=xy(p.x,p.h+2.5,p.d),foot=xy(p.x,p.h-2.5,p.d);
            const extent=p.l*high.k*8/6;
            ctx.drawImage(sheet,640,1280,1024,320,high.x-extent,top.y,extent*2,foot.y-top.y);
            if(atlas.naturalWidth&&atlas.complete){
              const side=atlas.naturalWidth/2;
              ctx.drawImage(atlas,side,side,side,side,high.x-high.k*2.17,high.y-1.96*high.k,4.34*high.k,2.15*high.k);
            }
          }else{
            const col=p.kind==='gate'?0:320;
            const top=xy(p.x,p.h*1.4,p.d);
            const extent=r*7/3,height=low.y-top.y;
            ctx.drawImage(sheet,col,1280,320,640,low.x-extent,top.y,extent*2,height);
            ctx.globalAlpha*=.31;
            ctx.translate(low.x,low.y);ctx.scale(1,-.82);
            ctx.drawImage(sheet,col,1280,320,640,-extent,-height,extent*2,height);
          }
        }else if(p.l){
          for(let j=-4;j<=4;j++){
            const a=xy(p.x+j*p.l/4,p.h-1.6*(j/4)**2,p.d);
            stoneBlock(a.x-p.l*a.k/8,high.y-1.3*high.k,p.l*a.k/4+1,a.y-high.y+1.3*high.k);
          }
        }else{
          const n=Math.ceil(p.h/(1.5*p.r));
          for(let j=0;j<n;j++){
            const y=low.y+(high.y-low.y)*j/n;
            stoneBlock(low.x-r,y+(high.y-low.y)/n,r*2,(low.y-high.y)/n+1);
          }
          stoneBlock(high.x-1.12*r,high.y,2.24*r,.47*r);
          ctx.fillStyle='#54782f';ctx.fillRect(high.x-r,high.y-.12*r,2*r,.21*r);
          ctx.globalAlpha*=.34;stoneBlock(low.x-r,low.y,r*2,(low.y-high.y)*.8);
        }
        ctx.restore();
      }
    }
    // 青い滝の上端から風が吹き上がる。近づくと水の幕を通り、低空の先も見通せる。
    function falls(){
      for(const f of s.map.falls){
        const z=f.d-s.d;
        if(z<2||z>86)continue;
        const top=xy(f.x,f.h,f.d),foot=xy(f.x,0,f.d);
        const r=top.k*2.67;
        if(top.x+r<0||top.x-r>w||foot.y<0)continue;
        ctx.save();
        ctx.globalAlpha=Math.min(1,z/13,(86-z)/28);
        const gr=ctx.createLinearGradient(0,top.y,0,foot.y);
        gr.addColorStop(0,'#dcffffeb');gr.addColorStop(.14,'#85fafb73');
        gr.addColorStop(.72,'#5dc6ea4d');gr.addColorStop(1,'#f3ffffb5');
        ctx.fillStyle=gr;
        ctx.beginPath();ctx.moveTo(top.x-r,top.y);ctx.lineTo(top.x+r,top.y);
        ctx.lineTo(foot.x+foot.k*3.24,foot.y);ctx.lineTo(foot.x-foot.k*3.24,foot.y);ctx.fill();
        for(let i=0;i<37;i++){
          const a=i*47.52,v=Math.sin(a),y=(t*.92+i*.27)%1;
          const x=f.x+v*2.63;
          const start=xy(x,f.h*(1-y*y),f.d-.3);
          const end=xy(x+.14*v,Math.max(.1,f.h*(1-y*y)-.47-y*.61),f.d-.22);
          ctx.strokeStyle=i%3?'#ddffff93':'#ffffffdc';ctx.lineWidth=Math.max(1,.074*top.k);
          ctx.beginPath();ctx.moveTo(start.x,start.y);ctx.lineTo(end.x,end.y);ctx.stroke();
          ctx.fillStyle='#daffff82';
          ctx.beginPath();ctx.arc(foot.x+v*3*foot.k,foot.y-foot.k*(.5+.45*Math.sin(a+t*3)),foot.k*(.34+.18*Math.sin(a)),0,Math.PI*2);ctx.fill();
        }
        // 風の立つ上端。高い飛び口と、それ以外の抜け道が同時に見える。
        ctx.strokeStyle='#9bffff';ctx.lineWidth=2.4;
        for(let i=0;i<2;i++){
          const y=top.y-(i+.5+Math.sin(t*6)*.16)*top.k*.64;
          ctx.beginPath();ctx.moveTo(top.x-top.k,y);ctx.lineTo(top.x,y-.5*top.k);ctx.lineTo(top.x+top.k,y);ctx.stroke();
        }
        ctx.restore();
      }
    }
    // 水路で追う金の魚と石橋の輪を、降りる前に門の中から見せる。
    const fork=s.map.short?s.map.jewels.slice(-2):[];
    function landings(){
      if(!fork.length||s.west!==null||s.d<82)return [];
      return fork.map((goal,i)=>{
        const pt=xy(goal.x,goal.y,goal.d);
        return {goal,i,x:Math.max(30,Math.min(w-30,pt.x)),y:Math.max(h*.25,Math.min(h*.62,pt.y))};
      });
    }
    // 画面上の目標は同じカメラで投影する。タップは行き先だけを変え、届くかどうかは飛行に任せる。
    let picked=null;
    function releaseAim(){picked=null}
    function aim(x,y,wide=false){
      picked=null;
      const branches=landings();
      const choices=branches.map(a=>({...a,gap:Math.hypot(x-a.x,y-a.y)})).sort((a,b)=>a.gap-b.gap);
      if(choices.length)return choices[0].gap<=(wide?68:44)?choices[0].goal:null;
      const options=[];
      const offer=(spot,kind)=>{
        const p=xy(spot.x,spot.y,spot.d);
        if(p.x<0||p.x>w||p.y<0||p.y>h)return;
        const gap=Math.hypot(x-p.x,y-p.y);
        if(gap<Math.max(wide?47:29,Math.min(68,p.k*2)))options.push({spot,kind,gap});
      };
      for(const p of s.map.jewels){
        if(p.d-s.d>65||p.d<=s.d||p.missed||p.found||fork.includes(p))continue;
        offer(p,'gold');
      }
      for(const f of s.map.falls){
        if(f.d-s.d>78||f.d<=s.d)continue;
        offer({x:f.x,y:f.h+.5,d:f.d},'fall');
      }
      const found=options.sort((a,b)=>a.gap-b.gap)[0];
      if(found){picked=found;return {...found.spot,kind:found.kind}}
      if(s.loaded&&y>h*.53)return {x:s.x,y:.97,kind:'dive'};
    }
    function sight(){
      if(!picked)return;
      const {spot,kind}=picked;
      if(s.d>=spot.d||landings().length){releaseAim();return}
      const {x,y,k}=xy(spot.x,spot.y,spot.d);
      const radius=Math.max(15,Math.min(62,k*2.1));
      ctx.save();ctx.translate(x,y);
      ctx.strokeStyle=kind==='gold'?'#ffed8f':'#a7fffc';ctx.lineWidth=2.6;
      ctx.shadowColor='#002836';ctx.shadowBlur=4;
      for(let i=0;i<4;i++){
        const a=Math.PI*.5*i;
        ctx.beginPath();ctx.arc(0,0,radius,a-.46,a+.46);ctx.stroke();
      }
      ctx.restore();
    }
    function signs(){
      for(const {x,y,i,goal} of landings()){
        const blue=i===1,active=Math.abs(goal.x-s.x)<3.4;
        ctx.save();ctx.translate(x,y);
        ctx.globalAlpha=Math.min(1,(s.d-82)/5);
        const color=blue?'#72f8ff':'#ffdc65';
        ctx.lineWidth=active?3:1.8;ctx.strokeStyle=color;
        ctx.shadowColor='#07222d';ctx.shadowBlur=6;ctx.fillStyle='#092837e8';
        ctx.beginPath();ctx.arc(0,0,active?24:21,0,2*Math.PI);ctx.fill();ctx.stroke();
        ctx.shadowBlur=0;
        ctx.fillStyle=color;
        if(blue){
          ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(0,-6,9,6,-.15,0,Math.PI*2);ctx.stroke();
          ctx.beginPath();ctx.moveTo(-14,11);ctx.quadraticCurveTo(0,-3,14,11);ctx.stroke();
          ctx.fillRect(-12,10,3,4);ctx.fillRect(9,10,3,4);
        }else{
          ctx.rotate(-.29+.16*Math.sin(t*5));
          ctx.beginPath();ctx.ellipse(-3,0,11,6.5,0,0,Math.PI*2);ctx.fill();
          ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(14,-7);ctx.lineTo(14,7);ctx.fill();
          ctx.fillStyle='#0a414e';ctx.beginPath();ctx.arc(-8,-1,1.6,0,Math.PI*2);ctx.fill();
        }
        ctx.restore();
      }
    }
    function trail(){
      falls();
      if(s.ghost){
        ctx.save();ctx.setLineDash([3,6]);ctx.strokeStyle='#ffe7a4b3';ctx.lineWidth=2;ctx.beginPath();
        for(let i=Math.ceil((s.d+4)/5);i<Math.min(s.ghost.length,(s.d+40)/5);i++){
          const p=xy(s.ghost[i][0]*.1,s.ghost[i][1]*.1,i*5);
          ctx.lineTo(p.x,p.y);
        }
        ctx.stroke();ctx.restore();
      }
      for(let i=0;i<65;i++){
        const side=i%2?1:-1;
        const d=(i*27.407-s.d%50+50)%50;
        const x=Math.sin(i*3.2)*10;
        const p=xy(x,0,s.d+d-4);
        if(p.y>h||p.x<0||p.x>w)continue;
        ctx.fillStyle=i%4?'#dffdf6aa':'#ffd661aa';
        ctx.beginPath();ctx.ellipse(p.x,p.y,p.k*.18,.7,side*.08,0,7);ctx.fill();
      }
      for(const wind of s.map.wind){
        if(wind.d+wind.life<s.d-4||wind.d>s.d+67)continue;
        for(let i=0;i<14;i++){
          const a=i*2.4+t*1.2,off=wind.d+(i*.71+t*.57)%1*wind.life;
          if(off<=s.d-4)continue;
          const x=wind.x+Math.sin(a)*2.08,y=Math.max(.18,wind.y+Math.cos(a)*1.71);
          const p=xy(x,y,off),q=xy(x+.31*Math.cos(a),y-.25*Math.sin(a),off+2.5);
          ctx.strokeStyle=i%3?'#e5ffffb3':'#76ffecb3';
          ctx.lineWidth=Math.min(3,p.k*.07);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
        }
      }
      for(const p of s.map.jewels){
        if(p.d-s.d>65||p.found||p.missed)continue;
        const {x,y,k}=xy(p.x,p.y,p.d);
        ctx.save();ctx.translate(x,y);
        const rad=k*1.94;
        const gold=ctx.createRadialGradient(0,0,0,0,0,rad);
        gold.addColorStop(0,'#ffffde');gold.addColorStop(.38,'#ffb631a6');gold.addColorStop(1,'#ffad1a00');
        ctx.fillStyle=gold;ctx.fillRect(-rad,-rad,rad*2,rad*2);
        ctx.strokeStyle='#fff4b8';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.ellipse(0,0,k*(1.34+.23*Math.sin(t*4)),k*1.75,.16,0,7);ctx.stroke();
        ctx.restore();
      }
      for(let i=0;i<48;i++){
        const n=(i*.48+t*1.42)%1,boat=i<28;
        const src=boat?s.paper:s;
        if(src.d<=s.d-4||(!boat&&s.y>2.6)||(boat&&src.d-s.d<10&&Math.abs(src.x-s.x)<1.3&&s.y>1.2))continue;
        const fade=boat?1:Math.min(1,2.6-s.y);
        const a=xy(src.x+(i%2?1:-1)*(.41+1.46*n),.15+Math.sin(n*3.14)*(.16+.31*Math.sin(i)),src.d-n*3.6);
        ctx.fillStyle='rgba(228,255,246,'+(fade*(1-n)*.9)+')';
        ctx.beginPath();ctx.ellipse(a.x,a.y,a.k*.11,a.k*.044,0,0,7);ctx.fill();
      }
      signs();sight();
      if(calm)return;
      const intensity=Math.min(1,(s.dive?1:s.boost?.65:0)+s.draft*.41+Math.max(0,2-s.y)*.2);
      if(intensity<.05)return;
      ctx.lineWidth=1.3;
      for(let i=0;i<39;i++){
        const a=i*77.8,ray=(t*1.36+i*.27)%1;
        const dx=Math.cos(a)*w*.63,dy=Math.sin(a)*h*.66;
        ctx.strokeStyle='rgba(255,252,215,'+(intensity*ray*.8)+')';
        ctx.beginPath();ctx.moveTo(w*.5+dx*(.42+ray*.68),h*.43+dy*(.42+ray*.68));
        ctx.lineTo(w*.5+dx*(.47+ray*.78),h*.43+dy*(.47+ray*.78));ctx.stroke();
      }
    }
    function draw(delta){
      if(s.t){phase=s.flap;t=s.t}
      else{t+=delta;phase+=delta*4}
      const start=1-Math.min(1,s.t/1.2);
      const wide=Math.min(1,w/h/.6);
      c.focal=.84*(.82+.18*wide)-(calm?0:.06*Math.min(1,s.boost+s.dive));
      c.pitch=.154;
      c.phase=phase;c.t=t;c.x=s.x*.93-s.vx*.042-start*.41*s.map.sign;
      c.y=s.y+2.86+.51*wide+.07*start;
      c.d=s.d-7.1-(1-wide)*1.7;
      if(s.map.photo){
        phase=c.phase=s.flap;t=c.t=s.t;c.yaw=s.yaw;
        c.focal=.94;c.radius=3.94/Math.min(1,w/h);
        c.pitch=.136;
        let tx=s.x,ty=s.y,td=s.d,front=0;
        if(s.pair){
          // ポロと紙舟を動かさず、カメラだけを二人の間に振る。回り込んだ時も近い方の翼を切らない。
          const dx=s.paper.x-s.x,dy=.20-s.y,dd=s.paper.d-s.d;
          const side=dx*Math.cos(c.yaw)+dd*Math.sin(c.yaw);
          const z=dd*Math.cos(c.yaw)-dx*Math.sin(c.yaw);
          const f=.40;
          tx+=dx*f;ty+=dy*f;td+=dd*f;
          c.pitch=.32;
          const up=dy*Math.cos(c.pitch)+z*Math.sin(c.pitch);
          const depth=z*Math.cos(c.pitch)-dy*Math.sin(c.pitch);
          for(const k of [-f,1-f]){
            const xPad=k<0?1.40:1.08, yPad=k<0?1.13:.91;
            const reach=c.focal*Math.max((Math.abs(k*side)+xPad)*2.16*h/w,
              (Math.abs(k*up)+yPad)*2.51)-k*depth;
            c.radius=Math.max(c.radius,reach*Math.cos(c.pitch));
            front=Math.min(front,k*depth);
          }
        }
        c.near=Math.max(.1,c.radius+front-1.58);
        c.x=tx+c.radius*Math.sin(c.yaw);c.y=ty+c.radius*Math.tan(c.pitch);
        c.d=td-c.radius*Math.cos(c.yaw);
      }else if(world&&s.t>0&&!canvas.hidden){
        frames++;
        if(frames>3&&frames<=21&&delta>0)mean+=delta;
        // 見渡している間は解像度を落とさない。操作を始めた時だけ切り替える。
        const slowStart=frames>=8&&frames<12&&mean>.34;
        if(s.t>0&&quality===1&&(slowStart||frames>=21&&mean>.57)){
          quality=(slowStart||mean>1.16) ? .69 : .87;resize();
        }
        c.updateMirror=frames<3||quality>.9||frames%2===0||delta===0;
      }
      const gl=world&&!canvas.hidden;
      ctx.clearRect(0,0,w,h);
      if(!stage.dataset.ready)return;
      if(gl){
        try{world.draw(s,c)}catch(e){lost();world.dispose();world=null;flat();console.warn('飛行を軽量表示に切り替えました',e)}
      }else flat();
      if(!s.map.photo)trail();
      if(!gl){
        const p=xy(s.x,s.y,s.d);
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-s.bank*.54);
        if(turn?.naturalWidth){
          const i=Math.round(s.yaw*6/Math.PI+12)%12,j=Math.round(phase*4/Math.PI)%8;
          const size=3.1*p.k;
          ctx.rotate(s.bank*(.54-.83*Math.cos(s.yaw))+s.vy*.024*Math.sin(s.yaw));
          ctx.drawImage(turn,i*256,j*256,256,256,-size/2,-size/2,size,size);
        }else if(sheet?.naturalWidth){
          const frame=Math.floor(phase*12/Math.PI)%24,scale=h*c.focal/744;
          ctx.translate(0,-Math.sin(phase)*.072*p.k);ctx.scale(scale,scale);
          ctx.drawImage(sheet,frame%6*384,Math.floor(frame/6)*320,384,320,-192,-160,384,320);
        }else if(rig?.ok&&typeof rcDrawDragonRigV2==='function'){
          ctx.scale(s.vx<0?-1:1,1);
          rcDrawDragonRigV2(ctx,{id:'poro',x:61,y:9,gait:phase*.75,scale:1.85,color:'#9571c9'});
        }else if(icon.naturalWidth)ctx.drawImage(icon,-72,-72,144,144);
        ctx.restore();
      }
    }
    return {draw,aim,releaseAim,canSwitch,smooth,dispose(){
      disposed=true;clearTimeout(limit);ro.disconnect();canvas.removeEventListener('webglcontextlost',lost);
      world?.dispose();canvas.remove();fx.remove();
    }};
  }
  root.RondoSky={mount,warm};
})(window);
