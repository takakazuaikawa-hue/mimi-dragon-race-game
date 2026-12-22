/* Orbit camera for the race broadcast. Coordinates are metres within a scaled
   model of the course. The broadcast timeline remains the position authority. */
// Attachment coordinates in each individual body cutout. X and Y locate the
// head centre; height spans chin to horn tip. Nose Y is measured in the front art.
const RC_FRONT_HEADS = {
  akane:[.84,.30,.59,.75], arashi:[.84,.30,.61,.75], banju:[.84,.46,.66,.79],
  baran:[.88,.51,.60,.71], benio:[.84,.30,.60,.76], chiri:[.84,.36,.70,.75],
  enma:[.74,.40,.80,.71], fugaku:[.85,.48,.45,.71], gando:[.85,.64,.55,.73],
  gekka:[.85,.36,.72,.82], glaze:[.85,.48,.96,.81], goka:[.84,.36,.60,.75],
  goro:[.86,.55,.48,.74], gozan:[.86,.56,.47,.74], guren:[.84,.36,.72,.75],
  hayao:[.84,.30,.61,.75], hayate:[.84,.33,.66,.72], hibana:[.84,.30,.59,.75],
  kabe:[.85,.49,.72,.69], kazemaru:[.84,.29,.61,.74], kirari:[.84,.32,.60,.75],
  kogane:[.84,.30,.59,.75], konron:[.85,.58,.41,.70], miruka:[.85,.46,.89,.852],
  momu:[.86,.35,.69,.74], murasame:[.83,.35,.71,.79], nagi:[.84,.29,.59,.75],
  phenix:[.84,.50,1.00,.84], poro:[.78,.35,.70,.78], raijin:[.84,.31,.59,.79],
  raika:[.82,.32,.65,.78], raiou:[.83,.32,.65,.80], reppu:[.84,.29,.56,.73],
  rosso:[.86,.34,.59,.75], rubel:[.87,.52,.66,.74], sazare:[.84,.31,.62,.74],
  senpu:[.84,.32,.60,.73], seram:[.89,.34,.52,.76], shakunetsu:[.83,.35,.70,.76],
  shio:[.85,.29,.58,.74], shirahae:[.85,.34,.67,.80], sora:[.84,.29,.60,.75],
  souten:[.85,.34,.68,.79], stella:[.84,.31,.62,.80], susu:[.84,.33,.65,.74],
  taiga:[.85,.63,.69,.76], tenku:[.84,.30,.60,.75], tsumuji:[.84,.32,.62,.75],
  yoi:[.85,.34,.68,.81], yomi:[.85,.34,.68,.80], yugiri:[.84,.34,.64,.79],
  yumeji:[.82,.35,.69,.77]
};

function rcLoadRaceFronts(dragons){
  const images=new Map();
  for(const {id} of dragons){
    if(!RC_FRONT_HEADS[id])continue;
    const img=new Image();
    img.src="images/dragons_front/"+id+".webp"+(id==="poro"?"?v=3":"");
    images.set(id,img);
  }
  return images;
}

// Short ribbons of condensed air stay where the outermost painted wing tip passed.
function rcChaseWingWake(T,scene,texture){
  const count=16, slots=Array.from({length:6},()=>({
    id:null,history:Array.from({length:count},()=>new T.Vector3()),times:new Float64Array(count),
    tip:new T.Vector3(),last:-Infinity,index:0,size:0
  }));
  const stamp=document.createElement("canvas");stamp.width=2;stamp.height=32;
  const pen=stamp.getContext("2d"),feather=pen.createLinearGradient(0,0,0,32);
  for(const [at,a] of [[0,0],[.27,.18],[.5,.86],[.73,.18],[1,0]])feather.addColorStop(at,"rgba(255,255,255,"+a+")");
  pen.fillStyle=feather;pen.fillRect(0,0,2,32);
  const geometry=new T.BufferGeometry(),n=count*2*slots.length;
  const positions=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
  const colors=new T.BufferAttribute(new Float32Array(n*4).fill(1),4).setUsage(T.DynamicDrawUsage);
  const uv=[],indices=[];
  for(let i=0;i<n;i+=2){
    uv.push(0,0,0,1);
    if((i/2)%count<count-1)indices.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  geometry.setAttribute("position",positions);geometry.setAttribute("color",colors);
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
  const mat=new T.MeshBasicMaterial({map:texture(stamp),color:0xe3edf0,vertexColors:true,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  const ribbon=new T.Mesh(geometry,mat);ribbon.frustumCulled=false;ribbon.visible=false;scene.add(ribbon);
  const tangent=new T.Vector3(),eye=new T.Vector3(),across=new T.Vector3();
  let primed=false;
  return {mesh:ribbon,update(time,base,camera,models,order,quiet){
    ribbon.visible=!quiet && (base>.001 || order.slice(0,3).some(id=>(models.get(id)?.resp?.drive||0)>.015 || (models.get(id)?.resp?.thrust||0)>.025));
    if(!ribbon.visible){
      for(const slot of slots)slot.size=0;
      // Submit the initially degenerate mesh during grid warm-up.
      ribbon.visible=!primed;primed=true;return;
    }
    // Keep each trail with its dragon across a lead change.
    const pair=slots[0].id===order[1] || slots[2].id===order[0] ? [order[1],order[0]] : order;
    let occupied=false;
    slots.forEach((slot,s)=>{
      const id=s<4?pair[s>>1]:order[2],model=models.get(id),wing=model?.wings[s%2];
      const beat=model?.resp;
      const amount=s<4?Math.max(base*(1-(beat?.reserve||0)),(beat?.drive||0)*.82,(beat?.thrust||0)*1.38):beat?.thrust||0;
      if(slot.id!==id || time<slot.last || time-slot.last>.16)slot.size=0;
      slot.id=id;
      if(amount<.001 || !wing || (wing.tip===undefined&&!wing.end)){slot.size=0;}
      else{
        wing.mesh.updateWorldMatrix(true,false);
        if(wing.end)slot.tip.copy(wing.end);
        else slot.tip.fromBufferAttribute(wing.geo.attributes.position,wing.tip);
        slot.tip.applyMatrix4(wing.mesh.matrixWorld);
        if(!slot.size || time-slot.last>=.031){
          slot.index=(slot.index+1)%count;slot.history[slot.index].copy(slot.tip);
          slot.times[slot.index]=time;slot.last=time;slot.size=Math.min(count,slot.size+1);
        }
      }
      occupied ||= slot.size>1;
      let previous=slot.tip;
      for(let j=0;j<count;j++){
        const k=(slot.index-j+count)%count;
        const p=j===0?slot.tip:j<slot.size?slot.history[k]:previous;
        const next=j+1<slot.size?slot.history[(k+count-1)%count]:p;
        const age=j===0?0:Math.min(1,(time-slot.times[k])/.50);
        tangent.subVectors(previous,next);eye.subVectors(camera.position,p);
        across.crossVectors(tangent,eye).normalize().multiplyScalar((.12+.21*age)*(1+.55*(beat?.thrust||0)));
        const fade=j<slot.size?amount*(1-age)*(1-age)*Math.min(1,(slot.size-j-1)/3):0;
        const row=2*(s*count+j);
        positions.setXYZ(row,p.x-across.x,p.y-across.y,p.z-across.z);
        positions.setXYZ(row+1,p.x+across.x,p.y+across.y,p.z+across.z);
        colors.setW(row,fade);colors.setW(row+1,fade);previous=p;
      }
    });
    ribbon.visible=occupied;positions.needsUpdate=true;colors.needsUpdate=true;
  }};
}

// Airborne grit and spray originate behind the moving body, below its
// trailing feet. Birth positions are retained while the dragon runs on.
function rcTrackSpray(T,scene,slug,texture) {
  const n=40,vertices=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
  const shades=new T.BufferAttribute(new Float32Array(n*4).fill(1),4).setUsage(T.DynamicDrawUsage);
  const g=new T.BufferGeometry();g.setAttribute("position",vertices);g.setAttribute("color",shades);
  const stamp=document.createElement("canvas");stamp.width=stamp.height=48;
  const pen=stamp.getContext("2d"),wash=pen.createRadialGradient(23,24,2,24,24,23);
  const wet=slug==="mistlake"||slug==="lumina";
  wash.addColorStop(0,wet?"#e1f3ef":"#f7d7ae");wash.addColorStop(.35,wet?"#bededeaa":"#c2a27caa");wash.addColorStop(1,"transparent");
  pen.fillStyle=wash;pen.fillRect(0,0,48,48);
  const mat=new T.PointsMaterial({size:wet?.52:.88,map:texture(stamp),transparent:true,vertexColors:true,depthWrite:false});
  const points=new T.Points(g,mat);points.frustumCulled=false;scene.add(points);
  const drops=Array.from({length:n},()=>({birth:-10}));let slot=0,last=-10,lastTick=-1,primed=false;
  return (seconds,order,positions,models,drive,quiet)=>{
    if(quiet){points.visible=false;last=-10;return;}
    if(seconds<last || seconds-last>.24){for(const p of drops)p.birth=-10;lastTick=-1;}
    const tick=Math.floor(seconds*12);
    if(tick!==lastTick){
      for(const id of order.slice(0,2)){
        const m=models.get(id),p=positions.get(id);if(!m || !p)continue;
        if(m.wings.length && m.body.position.y>2.15)continue;
        const effort=drive.get(id)||0;
        if(m.wings.length && effort<.25)continue;
        const yaw=m.group.rotation.y,sn=Math.sin(yaw),cs=Math.cos(yaw);
        for(const side of [-1,1]){
          const drop=drops[slot++%n],v=.5+.5*Math.sin(tick*17+slot*8);
          Object.assign(drop,{birth:seconds,x:p.x-1.7*cs+side*.56*sn,y:m.group.position.y+.10,z:p.z+1.7*sn+side*.56*cs,
            vx:-cs*(.8+v)+side*sn*v,vy:(wet?2.6:1.4)+v,vz:sn*(.8+v)+side*cs*v,life:.33+.27*v,alpha:.50+.35*effort});
        }
      }
      lastTick=tick;
    }
    let active=false;
    for(let i=0;i<n;i++){
      const d=drops[i],a=seconds-d.birth;
      if(a>=0 && a<d.life){
        active=true;vertices.setXYZ(i,d.x+d.vx*a,d.y+d.vy*a-(wet?3.4:.9)*a*a,d.z+d.vz*a);
        shades.setW(i,d.alpha*(1-a/d.life)**1.5);
      }else shades.setW(i,0);
    }
    last=seconds;points.visible=active || !primed;primed=true;vertices.needsUpdate=true;shades.needsUpdate=true;
  };
}

function rcChaseCamera(race, dragons, lanes, flight, portraits=rcLoadRaceFronts(dragons), duration=55, recording=false) {
  const T = window.THREE;
  const rendererOptions={antialias:true,alpha:false};
  {
    // 通常レースでも録画でも、取得できない端末では本編の横中継をそのまま使う。
    const canvas=document.createElement("canvas"),attributes={alpha:true,antialias:true,depth:true,stencil:!!recording};
    const context=canvas.getContext("webgl2",attributes)||canvas.getContext("webgl",attributes)||canvas.getContext("experimental-webgl",attributes);
    if(!context)return null;
    Object.assign(rendererOptions,{canvas,context});
  }
  const renderer = new T.WebGLRenderer(rendererOptions);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,2,.12,1500);
  scene.background=new T.Color(0xbed8dc);
  scene.fog=new T.FogExp2(0xd1cbc0,.0027);
  scene.add(new T.HemisphereLight(0xfff0d6,0xaaa69a,2.1));
  const sun=new T.DirectionalLight(0xffe4be,2.3);sun.position.set(-50,95,50);scene.add(sun);
  const textures=[], materials=new Map();
  function matte(color){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.86}));
    return materials.get(color);
  }
  function mesh(parent,geo,mat,x=0,y=0,z=0){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  function box(parent,x,y,z,w,h,d,color){
    return mesh(parent,new T.BoxGeometry(w,h,d),matte(color),x,y,z);
  }
  function cylinder(parent,x,y,z,top,bottom,h,color,n=12){
    return mesh(parent,new T.CylinderGeometry(top,bottom,h,n),matte(color),x,y,z);
  }
  function texture(canvas){
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);return tex;
  }
  // The broad clock stadium has an apron outside its eight racing lanes.
  const laneSpacing=4.8, width=(race.region==="グランドクロック地域"?9.8:laneSpacing)*4.15;
  const course=flight.course, coursePoint=course.point, distanceAt=course.distance;
  const slug=RC_PARA_SLUG[race.region] || "stadium", grandclock=slug==="grandclock";
  const paint=RC_CHASE_PAINT[slug] || RC_CHASE_PAINT.grandclock;
  const festival=RC_ISLAND_FESTIVALS[race.region];
  const accent=REGION_THEME[race.region]?.accent || "#d4a850";
  const time=rcRaceTime(race), twilight=time==="night" || time==="dusk";
  const haze=twilight ? 0x47405e : time==="sunset" ? 0xaf8484 : race.weather==="fog" ? 0xa4b5b9 : 0xb9bcc2;
  scene.background.setHex(haze);
  scene.fog=new T.FogExp2(haze,race.weather==="fog"?.0021:.00145);
  sun.intensity=twilight?1.1:1.8;
  const shrine=festival?.vista==="shinto",shrineTrees=[];
  const shinto=race.shintoProgram&&shrine?rcShintoPrints(race):null;
  let shintoSky=null,terrace=null,frozenFrame=null,routeSky=null,shoreline=null;
  // 開通飛行の離陸前と記念撮影では描画を止めている。背景が揃ったら一枚だけ描く。
  const repaintScene=()=>{frozenFrame=null;flight.redrawScenery?.()};
  // 開通飛行は同じ帯を海から市街地まで使う。隠れた区間は頂点を送らず、
  // 写真でカメラを逆に向けた場合もそのフレームの視野に合わせて切り直す。
  // Static indexed course meshes in world coordinates. Keep both views intact for finish photos.
  const courseStrips=[];
  function registerStrip(g){
    const indices=g.index.array;
    const parts=[],point=new T.Vector3(),pos=g.attributes.position;
    for(let i=0;i<indices.length;i+=192){
      const end=Math.min(indices.length,i+192),bounds=new T.Box3();
      for(let j=i;j<end;j++)bounds.expandByPoint(point.fromBufferAttribute(pos,indices[j]));
      parts.push({i,end,bounds:bounds.expandByScalar(.25)});
    }
    courseStrips.push({g,parts});
  }
  const volume=new T.Frustum(),projection=new T.Matrix4();
  function restrictStrips(full=false){
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    volume.setFromProjectionMatrix(projection);
    for(const {g,parts} of courseStrips){
      if(full){g.setDrawRange(0,Infinity);continue;}
      let left=0,right=parts.length-1;
      while(left<=right&&!volume.intersectsBox(parts[left].bounds))left++;
      while(right>=left&&!volume.intersectsBox(parts[right].bounds))right--;
      if(right<left)g.setDrawRange(0,0);
      else g.setDrawRange(parts[left].i,parts[right].end-parts[left].i);
    }
  }
  function ribbon(inner,outer,bottom,top,material,repeats=1){
    const verts=[],uv=[],coords=[],indices=[];
    const sections=course.survey?960:land.sections;
    for(let i=0;i<=sections;i++){
      for(const [side,y,v] of [[inner,bottom,0],[outer,top,1]]){
        const p=coursePoint(course.start+(course.end-course.start)*i/sections,side);
        verts.push(p.x,y+p.y,p.z);
        if(material===dirt && (slug==="mistlake" || shrine))coords.push(course.start+(course.end-course.start)*i/sections,side);
        if(repeats===1)uv.push(p.x/340+.5,p.z/340+.5);
        else uv.push(i/sections*repeats,v);
      }
      const u=course.survey?(course.start+(course.end-course.start)*(i-.5)/sections)/course.survey.length:0;
      if(course.survey&&material!==dirt&&u>.064&&u<.353)continue;
      if(i){const j=i*2;indices.push(j-2,j-1,j,j-1,j+1,j);}
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(verts,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    if(coords.length)g.setAttribute("roadCoord",new T.Float32BufferAttribute(coords,2));
    g.setIndex(indices);g.computeVertexNormals();
    if(course.survey)registerStrip(g);
    material.side=T.DoubleSide;return mesh(scene,g,material);
  }
  function crop(img,x,y,w,h) {
    const cv=document.createElement("canvas");
    cv.width=Math.max(2,Math.round(img.width*w));cv.height=Math.max(2,Math.round(img.height*h));
    cv.getContext("2d").drawImage(img,x*img.width,y*img.height,w*img.width,h*img.height,0,0,cv.width,cv.height);
    return texture(cv);
  }
  function mapped(map,repeatX=1,repeatY=1){
    map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
    map.repeat.set(repeatX,repeatY);
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return new T.MeshBasicMaterial({map,side:T.DoubleSide});
  }
  function ring(inner,outer,height,mat){
    const geo=new T.RingGeometry(inner,outer,192);geo.rotateX(-Math.PI/2);
    // Match the verge density across the infield, including the far side of the track.
    const {position,uv}=geo.attributes;
    for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/340+.5,position.getZ(i)/340+.5);
    return mesh(scene,geo,mat,0,height,0);
  }
  const grass=new T.MeshBasicMaterial({color:0x41442c}),dirt=new T.MeshBasicMaterial({color:0xb67a51});
  const valleyFloor=-.08;
  const land=rcChaseLandscape(T,course,width,slug,festival?.vista);
  let cliffMaterial, waterMaterial, waterSurface, reflection;
  const lakeClock={value:0};
  // In the canyon the distant valley floor is already in the landscape painting.
  // A level infield extending to the horizon cuts straight across the escarpments.
  if(grandclock)ring(.01,880,valleyFloor,grass);
  if(shrine){rcShrinePaving(dirt,width,!!shinto);rcShrineCloudVeil(dirt);}
  if(slug==="mistlake")rcWetShoulder(dirt,width,course.distance(1));
  const dais=shinto?width+7.65:width;
  ribbon(-dais,dais,0,0,dirt);
  if(shinto){
    for(const side of [-1,1]){
      if(!course.survey)ribbon(side*dais,side*dais,-14,0,matte(0x756d6d));
      const end=side*(width+2.36);
      for(const high of [.80,1.18])ribbon(end,end,high,high+.106,matte(0x7d3025));
      ribbon(end,end,.03,.37,matte(0x753932));
      ribbon(end,end+side*.36,.37,.37,matte(0xd5a060));
    }
  }

  const finishPoint=coursePoint(distanceAt(1),0);
  const forward=new T.Vector3(Math.cos(finishPoint.yaw),0,-Math.sin(finishPoint.yaw));
  const normal=new T.Vector3(Math.sin(finishPoint.yaw),0,Math.cos(finishPoint.yaw));
  const finishOrigin=new T.Vector3(finishPoint.x,finishPoint.y,finishPoint.z);

  const checkers=document.createElement("canvas");checkers.width=48;checkers.height=2;
  const checkerPen=checkers.getContext("2d");
  for(let x=0;x<48;x++)for(let y=0;y<2;y++){
    checkerPen.fillStyle=(x+y)%2?"#43382c":"#e1c8a2";checkerPen.fillRect(x,y,1,1);
  }
  const stripe=new T.PlaneGeometry(2*width,.9);
  stripe.rotateX(-Math.PI/2);stripe.rotateY(Math.PI/2+finishPoint.yaw);
  const tile=texture(checkers);tile.magFilter=T.NearestFilter;
  mesh(scene,stripe,new T.MeshBasicMaterial({map:tile}),finishPoint.x,finishPoint.y+.04,finishPoint.z);
  const courseMetres=DISTANCE_TOTAL[race.distance]||1800;
  const markMat=new T.MeshBasicMaterial({map:texture(rcSprintInlay()),transparent:true,depthWrite:false});
  const markGeo=new T.PlaneGeometry(2.8,1.45);markGeo.rotateX(-Math.PI/2);
  const marks=new T.InstancedMesh(markGeo,markMat,12),mount=new T.Object3D(),markTint=new T.Color();
  const glints=new T.BufferGeometry(),glintPositions=[];
  const glintColors=new T.BufferAttribute(new Float32Array(24).fill(1),4).setUsage(T.DynamicDrawUsage);
  let markCount=0;
  for(const metres of RC_SPRINT_MARKS){
    const station=distanceAt(1-metres/courseMetres);
    for(const side of [-1,1])for(let j=0;j<metres/50;j++){
      const p=coursePoint(station-j*1.22,side*(width-1.1));
      mount.position.set(p.x,p.y+.07,p.z);mount.rotation.y=p.yaw;mount.updateMatrix();
      if(j===0)glintPositions.push(p.x,p.y+.14,p.z);
      marks.setMatrixAt(markCount,mount.matrix);marks.setColorAt(markCount++,markTint);
    }
  }
  scene.add(marks);
  glints.setAttribute("position",new T.Float32BufferAttribute(glintPositions,3));glints.setAttribute("color",glintColors);
  const glintLights=new T.Points(glints,new T.PointsMaterial({size:3.1,map:texture(rcSprintGlint()),
    vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  glintLights.frustumCulled=false;scene.add(glintLights);
  let warmGlints=true;
  const gate=new T.Group();scene.add(gate);gate.position.set(finishPoint.x,finishPoint.y,finishPoint.z);
  gate.rotation.y=finishPoint.yaw;
  const gold=0xc39548, enamel=0x294348;
  const standard=new T.Group();gate.add(standard);
  for(const side of [-1,1]){
    const z=side*(width+.7);
    if(side>0){
      // A low brass marker leaves the crossing noses visible from the line camera.
      cylinder(gate,0,.16,z,.40,.46,.32,gold);
      continue;
    }
    cylinder(standard,0,2.85,z,.21,.36,5.7,enamel);
    for(const y of [.45,3.9,5.35])cylinder(standard,0,y,z,.35,.36,.18,gold);
    mesh(standard,new T.SphereGeometry(.42,16,10),matte(gold),0,5.83,z);
  }
  // Two continuous strips share an edge until the winning lane opens them.
  const winner=dragons.reduce((a,b)=>a.finishTau<b.finishTau?a:b);
  const winningLane=(lanes[winner.id]-(dragons.length-1)/2)*laneSpacing;
  const folds=12, cloth=new T.BufferGeometry(), seams=[];
  const clothPos=new T.BufferAttribute(new Float32Array((folds+1)*12),3).setUsage(T.DynamicDrawUsage);
  for(let side=0;side<2;side++)for(let i=0;i<folds;i++){
    const a=(side*(folds+1)+i)*2;seams.push(a,a+1,a+2,a+1,a+3,a+2);
  }
  cloth.setIndex(seams);cloth.setAttribute("position",clothPos);
  const silk=new T.MeshBasicMaterial({color:0xffdfa1,side:T.DoubleSide,transparent:true,depthWrite:false});
  const tape=mesh(gate,cloth,silk);tape.frustumCulled=false;
  let lastFold=-1;
  function drawTape(tau,photo){
    const age=(tau-winner.finishTau)*duration;
    tape.visible=!photo && age<.85 && !(quietScenery && age>=0);
    if(!tape.visible)return;
    const t=T.MathUtils.clamp(age/.85,0,1);
    if(t===lastFold)return;
    lastFold=t;silk.opacity=.95*(1-t*t);
    for(let side=0;side<2;side++)for(let i=0;i<=folds;i++){
      const f=i/folds,end=(side?1:-1)*(width+.7);
      const z=T.MathUtils.lerp(end,winningLane,f*(1-.75*t*t));
      const curl=f*f*Math.sin(t*Math.PI);
      const y=T.MathUtils.lerp(2.15,.32,(z+width+.7)/(2*(width+.7)))+curl*(1.4+.45*Math.sin(f*7-t*6));
      const x=curl*(4+.6*Math.sin(f*8-t*5));
      const a=2*(side*(folds+1)+i);
      clothPos.setXYZ(a,x,y-.11,z);clothPos.setXYZ(a+1,x,y+.11,z);
    }
    clothPos.needsUpdate=true;
  }
  // The finish sign is carried by the far standard.
  const sign=document.createElement("canvas");sign.width=512;sign.height=192;
  const ink=sign.getContext("2d");
  ink.fillStyle="#20383b";ink.fillRect(0,0,512,192);ink.strokeStyle="#ddbd76";ink.lineWidth=9;
  ink.strokeRect(8,8,496,176);ink.fillStyle="#fff1bf";ink.textAlign="center";
  ink.font="bold 88px Georgia";ink.fillText("FINISH",256,106);
  ink.font="bold 32px system-ui";ink.fillText(race.region.replace(/地域$/,""),256,158,470);
  const signMat=new T.MeshBasicMaterial({map:texture(sign),transparent:true});
  signMat.name="finish-standard-face";
  const face=new T.PlaneGeometry(5.8,2.18);
  for(const side of [-1,1]){
    const flag=mesh(standard,face,signMat,side*.02,4.3,-(width+3.6));
    flag.rotation.y=side*Math.PI/2;
  }
  const finishes=new Map([[signMat,signMat]]);
  for(const part of standard.children){
    if(!finishes.has(part.material)){
      const finish=part.material.clone();finish.transparent=true;
      finishes.set(part.material,finish);
    }
    part.material=finishes.get(part.material);
  }
  const boardCenter=finishOrigin.clone().addScaledVector(normal,-(width+3.6));
  boardCenter.y+=4.3;
  const sight=new T.Vector3(),toBoard=new T.Vector3();
  function frameFinishStandard(first,second){
    camera.getWorldDirection(sight);
    // Fade before the sign or its pole can pass in front of either contender.
    const clearance=Math.min(toBoard.subVectors(boardCenter,first).dot(sight),
      toBoard.subVectors(boardCenter,second).dot(sight));
    const depth=toBoard.subVectors(boardCenter,camera.position).dot(sight);
    const frameWidth=2*depth*Math.tan(T.MathUtils.degToRad(camera.fov*.5))*camera.aspect;
    const opacity=T.MathUtils.smoothstep(clearance-3,0,5)*T.MathUtils.smoothstep(frameWidth,18,29);
    standard.visible=opacity>0;
    for(const material of finishes.values())material.opacity=opacity;
  }
  let disposed=false, sceneryReady=false;
  const festivalClock={value:0},quietScenery=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tableau=rcTableauChase(T,scene,rcIslandTableau(race),course,land,width,texture);
  const rockGrain=rcGroundGrain(T);textures.push(rockGrain);
  rcPassingLight(dirt,festivalClock,time);
  rcTerrainFinish(dirt,rockGrain,slug,festival?.vista,false);
  rcIslandAir(T,scene,course,land,slug,festival,festivalClock,texture,time);
  if(slug==="vento" || slug==="lumina")rcWindSurvey3D(T,scene,course,width,slug,festivalClock);
  if(slug==="ringrosso" && !festival)rcRussetArcade(T,scene,course,width);
  const lightStandards=festival && rcChaseFestival(T,scene,course,width,festival,festivalClock,texture,twilight);
  if(!grandclock){
    // Batch repeated course furniture by geometry. Each object is anchored
    // outside the racing lanes and keeps its position when the camera orbits.
    const batches=new Map(), transform=new T.Object3D(), lamps=[],wires=[];
    const shapes={quartz:rcShoreQuartz(T),lamp:new T.SphereGeometry(.5,8,6),post:new T.BoxGeometry(1,1,1), rock:new T.IcosahedronGeometry(1,1),
      beacon:new T.OctahedronGeometry(1,0), column:new T.CylinderGeometry(.78,1,1,7)};
    function prop(shape,p,lateral,height,w,h,d,color,turn=0,lean=0){
      const pt=coursePoint(distanceAt(p),lateral);
      transform.position.set(pt.x,pt.y+height,pt.z);
      transform.rotation.set(0,pt.yaw+turn,lean);transform.scale.set(w,h,d);transform.updateMatrix();
      if(!batches.has(shape))batches.set(shape,[]);
      batches.get(shape).push([transform.matrix.clone(),new T.Color(color)]);
    }
    for(let i=0;i<=24;i++){
      const p=i/24;
      for(const side of [-1,1]){
        const rim=side*(width+1);
        const photoSideAtLine=i===24 && side>0;
        if(shinto){
          if(side<0&&(!course.survey||p<.05||p>.352)){
            const place=side*(width+2.5);
            for(let j=0;j<4;j++){
              const u=p+j/96;
              prop('post',u,place,.67,.24,1.37,.24,0x733631);
              prop('post',u,place,1.36,.32,.11,.32,0xc8a160);
            }
          }
          continue;
        }
        if(slug!=="mistlake" && slug!=="caldera"){
          prop("post",p,rim,.49,.28,.98,.28,0x635950);
          prop("post",p,rim,1.03,.38,.17,.38,accent);
        }
        // Bridge parapets and piers follow the actual narrowed deck.
        if(race.mid==="crowded_bridge" && p>=1/3 && p<=2/3){
          prop("column",p,rim,-3.9,.9,8,.9,0x514947);
          prop("post",p,rim,1.16,distanceAt(1)/24+.1,.22,.32,0x897866);
        }
        if(i%2)continue;
        const n=i/2, stagger=Math.sin(n*8+side*5);
        const bank=side*(width+29+(1+stagger)*11);
        if(slug==="lumina" || slug==="notte"){
          const u=(distanceAt(p)-course.start)/(course.end-course.start);
          const foot=land.terrain(u,.36+.17*stagger,side);
          const site=coursePoint(distanceAt(p),0);
          const lateral=(foot.x-site.x)*Math.sin(site.yaw)+(foot.z-site.z)*Math.cos(site.yaw);
          for(let k=0;k<3;k++){
            const size=(k===1?5.4:3.3)+(1+stagger);
            const y=Math.max(slug==="lumina"?-5.55:-Infinity,foot.y)-site.y;
            prop("quartz",p+.004*k,lateral+side*k*1.35,y+size*.44,1.15,size*.9,1.3,
              slug==="notte"?[0x9893d0,0xc1a4dc,0x949bd4][k]:[0x78c8d1,0xb7e3dc,0x7db5d5][k],n+k,.16*(k-1));
          }
        }
        if(slug==="mistlake"){
          // Shore lamps follow the warm lights in the broadcast painting.
          const sill=side*(width+1.55);
          prop("column",p,sill,.32,.55,.64,.55,0x393f3e);
          prop("lamp",p,sill,.82,.49,.50,.49,0xffda8c);
          const bulb=coursePoint(distanceAt(p),sill);lamps.push(bulb.x,bulb.y+.82,bulb.z);
          prop("column",p,sill,1.04,.46,.13,.46,0x4b453a);
        }
        if((slug==="ringrosso" || slug==="lapan") && (!festival || festival.sign==="hare")){
          const temple=race.region==="白兎神域地域", royal=race.region==="竜王圏地域";
          const sill=side*(width+(temple?11:8)), top=temple?3.6:royal?6:4.3;
          prop("column",p,sill,(top-17)/2,.40,top+17,.40,slug==="lapan"?0x785341:0x654641);
          prop("post",p,sill,top,temple?4:2.2,.28,.42,temple?0xbea168:0x99714f);
          if(slug==="lapan")prop("beacon",p+.001,sill,top-.8,.72,1,.72,temple?0xffdb94:0xff9c50);
          else prop("post",p+.001,sill,top-1,1.5,1.8,.10,accent);
          if(slug==="lapan" && i<24){
            let previous=null;
            for(let j=0;j<=8;j++){
              const u=j/8,here=p+u/12,pt=coursePoint(distanceAt(here),sill);
              const y=top-.18-1.15*Math.sin(Math.PI*u);
              if(previous)wires.push(...previous,pt.x,pt.y+y,pt.z);
              previous=[pt.x,pt.y+y,pt.z];
              if(j%2)prop("lamp",here,sill,y-.40,.55,.80,.55,
                [0xffbb69,0xe77b49,0xffd89a,0xe78c71][(n+(j-1)/2)%4]);
            }
          }
        }
        if(slug!=="vento" && slug!=="lumina" && (race.mid==="aerial_wind_lane" || race.late==="tailwind_straight") && side===1 && i%4===0 && !photoSideAtLine){
          prop("post",p,rim+2,2.15,.17,4.3,.17,0x74675d);
          prop("post",p+.002,rim+2,4.05,2.1,.38,.075,accent,0,.12);
        }
        if(race.early==="fire_gate_start" && i<=4 || race.region==="灼熱回廊地域" && i%4===0 && !photoSideAtLine){
          prop("column",p,rim+side*3,1.4,.7,2.8,.7,0x443431);
          prop("beacon",p,rim+side*3,3.25,.53,1.05,.53,0xff923f,0,.11);
        }
      }
    }
    for(const [shape,items] of batches){
      const material=shape==="quartz"?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):shape==="lamp"?new T.MeshBasicMaterial({color:0xffffff}):shape==="rock" ? (cliffMaterial=new T.MeshLambertMaterial({flatShading:true})) : matte(0xffffff);
      const instances=new T.InstancedMesh(shapes[shape],material,items.length);
      items.forEach(([matrix,color],i)=>{instances.setMatrixAt(i,matrix);instances.setColorAt(i,color);});
      scene.add(instances);
    }
    for(const shape of Object.keys(shapes))if(!batches.has(shape))shapes[shape].dispose();
    if(wires.length){
      const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(wires,3));
      scene.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0x554538})));
    }
    if(lamps.length){
      const glow=document.createElement("canvas");glow.width=glow.height=64;
      const p=glow.getContext("2d"),fade=p.createRadialGradient(32,32,0,32,32,32);
      fade.addColorStop(0,"rgba(255,226,156,.96)");fade.addColorStop(.23,"rgba(255,171,79,.48)");
      fade.addColorStop(1,"rgba(238,142,64,0)");p.fillStyle=fade;p.fillRect(0,0,64,64);
      const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(lamps,3));
      scene.add(new T.Points(geo,new T.PointsMaterial({size:5,map:texture(glow),transparent:true,
        depthWrite:false,blending:T.AdditiveBlending})));
    }
    if(slug==="mistlake" || slug==="lumina"){
      waterMaterial=new T.MeshBasicMaterial();
      const surface=new T.PlaneGeometry(1450,1450,48,48);surface.rotateX(-Math.PI/2);
      waterSurface=mesh(scene,surface,waterMaterial,0,-5.4,0);
    }
  }
  function scenery(){
    if(disposed||sceneryReady)return;
    const art=rcParaFor(race,null,RC_TIME_DIR[rcRaceTime(race)]);
    if(disposed||!art?.ok||sceneryReady)return;
    sceneryReady=true;
    const [sky,town,near]=art.imgs;
    const sample=document.createElement("canvas");sample.width=sample.height=1;
    const sampler=sample.getContext("2d");
    sampler.drawImage(sky,sky.width*.12,sky.height*.18,sky.width*.62,sky.height*.14,0,0,1,1);
    const [hr,hg,hb]=sampler.getImageData(0,0,1,1).data;
    scene.fog.color.setRGB(hr/255,hg/255,hb/255,T.SRGBColorSpace);
    scene.fog.color.lerp(new T.Color(RC_SKY_CONF[time].haze),.16);
    scene.background.copy(scene.fog.color);
    function groundMap(mat,img,region,repeat){
      mat.color.set(0xffffff);mat.map=crop(img,...region);
      mat.map.wrapS=mat.map.wrapT=T.MirroredRepeatWrapping;
      mat.map.repeat.set(repeat,repeat);mat.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());mat.needsUpdate=true;
    }
    groundMap(dirt,near,paint.road,112);
    const soil=dirt.map.image.getContext("2d");
    if(grandclock){soil.fillStyle="rgba(149,100,66,.53)";soil.fillRect(0,0,soil.canvas.width,soil.canvas.height);}
    // Restore fine grit lost when the thin strip of painted earth is enlarged.
    const gravel=document.createElement("canvas");gravel.width=gravel.height=256;
    const gc=gravel.getContext("2d");gc.drawImage(soil.canvas,0,0,256,256);
    sampler.drawImage(soil.canvas,0,0,1,1);
    const average=sampler.getImageData(0,0,1,1).data;
    const grains=gc.getImageData(0,0,256,256);let seed=17;
    // The Grand Clock painting shades the dirt from near to far. Baking
    // that lighting into every tile creates broad stripes right across the track.
    const rowLight=new Float32Array(256*3);
    const evenSoil=grandclock || slug==="notte";
    if(evenSoil){
      for(let y=0;y<256;y++)for(let x=0;x<256;x++)for(let k=0;k<3;k++){
        rowLight[y*3+k]+=grains.data[(y*256+x)*4+k]/256;
      }
    }
    for(let i=0;i<grains.data.length;i+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const shade=(seed/4294967296-.5)*24;
      for(let k=0;k<3;k++){
        const ix=i+k;
        grains.data[ix]=evenSoil ? average[k]+(grandclock?.66:.32)*(grains.data[ix]-rowLight[3*Math.floor(i/1024)+k])+shade*.70 :
          average[k]*.64+grains.data[ix]*.36+shade*.55;
      }
    }
    gc.putImageData(grains,0,0);dirt.map.image=gravel;
    dirt.map.repeat.setScalar(grandclock?130:slug==="notte"?76:36);dirt.map.needsUpdate=true;
    groundMap(grass,near,paint.verge,grandclock?82:105);
    // A verge crop can contain a dark stump or a slash of sunlight. Keep
    // the local grain but remove those baked shadows before tiling it uphill.
    function surfaceAlbedo(map,dayColor){
      const image=map.image,context=image.getContext("2d");
      const frame=context.getImageData(0,0,image.width,image.height),pixels=frame.data;
      let sum=0,squares=0,count=0;
      for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>96){
        const lum=.28*pixels[i]+.54*pixels[i+1]+.18*pixels[i+2];
        sum+=lum;squares+=lum*lum;count++;
      }
      const mean=sum/Math.max(1,count),sd=Math.sqrt(Math.max(1,squares/Math.max(1,count)-mean*mean));
      const tint=new T.Color(dayColor).lerp(scene.fog.color,.20);
      tint.multiplyScalar(time==="night"?.49:time==="dusk"?.64:time==="sunset"?.79:.95).convertLinearToSRGB();
      for(let i=0;i<pixels.length;i+=4){
        const lum=.28*pixels[i]+.54*pixels[i+1]+.18*pixels[i+2];
        const detail=pixels[i+3]>96?T.MathUtils.clamp((lum-mean)/sd,-2,2)*8:0;
        pixels[i]=255*tint.r+detail;pixels[i+1]=255*tint.g+detail;pixels[i+2]=255*tint.b+detail;pixels[i+3]=255;
      }
      context.putImageData(frame,0,0);map.needsUpdate=true;
    }
    surfaceAlbedo(grass.map,slug==="caldera"?0x473531:slug==="mistlake"?0x36444a:land.cliff?0x817260:land.lake?0x667563:0x606b45);
    if(cliffMaterial)groundMap(cliffMaterial,town,slug==="vento"?[.065,.33,.095,.18]:[.18,.45,.24,.26],1);

    if(!grandclock){
      const rock=slug!=="vento" && slug!=="lumina";
      const bank=mapped(rock?crop(near,.12,.71,.26,.23):land.cliff?crop(town,.10,.26,.11,.24):crop(near,...paint.road));
      bank.vertexColors=true;
      if(slug==="mistlake")surfaceAlbedo(bank.map,0x495761);
      else if(rock){
        // Keep the painted grains but suppress highlights baked for one view.
        const cv=bank.map.image,pen=cv.getContext("2d");pen.globalAlpha=.43;
        pen.fillStyle=({caldera:"#473239",ringrosso:"#6c3833",lapan:"#584339",notte:"#554466",mistlake:"#47565a"})[slug] || "#525257";pen.fillRect(0,0,cv.width,cv.height);
      }else surfaceAlbedo(bank.map,slug==="vento"?0x736962:land.lake?0x677d72:0x687750);
      if(festival?.vista==="shinto"){
        // Use the track's mineral grain on the cliff face. The panorama
        // contains shrine windows and people that would repeat on each rock.
        const stone=document.createElement("canvas");stone.width=stone.height=256;
        stone.getContext("2d").drawImage(gravel,0,0);
        bank.map.image=stone;
        surfaceAlbedo(bank.map,0x9aa9a6);
        rcShrineCloudVeil(bank);
        surfaceAlbedo(dirt.map,0x899496);
        if(shinto){
          const use=(im,apply)=>{
            if(!im)return;
            const load=()=>{
              if(disposed||!im.naturalWidth)return;
              apply(im);repaintScene();
            };
            if(im.complete)load();else im.addEventListener('load',load,{once:true});
          };
          use(shinto.road,im=>{
            // 1枚あたり約12m。カメラが走っても石が動いて見えないようワールド座標で貼る。
            rcReplaceBackdrop(dirt.map,im);dirt.map.repeat.setScalar(28);
          });
          use(shinto.cheer,im=>{terrace=rcShintoStands(T,scene,course,width,im,texture,race.shintoInvites)});
          for(const u of course.survey?[.014,.026,.04,.827,.835,.86,.91,.945,.961]:[.173,.185,.212,.395,.428,.545,.715,.76,.767]){
            const p=course.point(course.distance(u),-width-6.8);
            p.y-=.52;
            shrineTrees.push({pos:p,height:6.5+4.6*Math.sin(42*u)**2,flip:Math.cos(89*u)>.1?1:-1});
          }
        }
        if(course.survey){
          const surfaces=ShintoRoute.ground(T,dirt,course,texture,festivalClock,repaintScene,()=>!disposed);
          shoreline=ShintoRoute.banks(T,scene,course,width,surfaces,festivalClock,texture,repaintScene,()=>!disposed,registerStrip);
        }else rcShrineCliffs(T,scene,course,land,bank.map,festivalClock,texture,time,shrineTrees);
      }
      if(slug==="caldera")rcLavaStrata(bank,festivalClock);
      rcPassingLight(bank,festivalClock,time);
      rcTerrainFinish(bank,rockGrain,slug,festival?.vista,true);
      for(const side of [-1,1]){
        if(!shinto)mesh(scene,land.vergeGeometry(side),bank);
        if(!shinto)mesh(scene,land.geometry(side),bank);
      }
      if(shinto)bank.dispose();
      // Follow both verges with the painted curb colour. It stays legible
      // in rain and indicates the racing corridor through an oblique turn.
      if(slug!=="mistlake" && slug!=="caldera")for(const side of [-1,1]){
        const trim=new T.MeshBasicMaterial({color:new T.Color(accent).multiplyScalar(.68)});
        if(shrine)rcShrineCloudVeil(trim);
        ribbon(side*(width-.28),side*width,.025,.025,trim);
      }
    }
    if(slug==="mistlake" || slug==="caldera"){
      // Unwrap the actual sloping curb into a straight masonry strip. The
      // lake painting has a much steeper vanishing line than the volcanic road.
      const wet=slug==="mistlake", stone=document.createElement("canvas");
      stone.width=512;stone.height=48;
      const paintStone=stone.getContext("2d");
      for(let x=0;x<stone.width;x++){
        const u=wet?.038+.257*x/stone.width:.128+.408*x/stone.width;
        const y=wet?.528-.40*u:.371-.028*Math.sin(u*Math.PI);
        paintStone.drawImage(near,u*near.width,y*near.height,near.width*(wet?.257:.408)/stone.width,
          near.height*(wet?.082:.063),x,0,1,48);
      }
      const edging=mapped(texture(stone));
      const blocks=(course.end-course.start)/(wet?8.5:13);
      for(const side of [-1,1]){
        const lip=side*(width-.10),back=side*(width+.45);
        ribbon(lip,lip,.005,.32,edging,blocks);
        ribbon(lip,back,.32,.29,edging,blocks);
      }
    }
    rcTracksidePlants(T,scene,course,width,slug,land,time,textures,()=>{frozenFrame=null;},()=>disposed,shrineTrees,!!shinto);
    function band(r,bottom,top,map,repeats){
      // Close the panorama with an overlap. Mirroring the entire painting
      // makes identical mountain peaks meet face to face when panning.
      const source=map.image,overlap=Math.max(2,Math.round(source.width*.09));
      const joined=document.createElement("canvas");
      joined.width=source.width-overlap;joined.height=source.height;
      const painter=joined.getContext("2d");
      painter.drawImage(source,-overlap,0);
      const seam=document.createElement("canvas");seam.width=overlap;seam.height=source.height;
      const blend=seam.getContext("2d");blend.drawImage(source,0,0);
      const fade=blend.createLinearGradient(0,0,overlap,0);
      fade.addColorStop(0,"transparent");fade.addColorStop(1,"black");
      blend.globalCompositeOperation="destination-in";blend.fillStyle=fade;blend.fillRect(0,0,overlap,seam.height);
      painter.drawImage(seam,joined.width-overlap,0);
      map.image=joined;map.needsUpdate=true;
      const mat=mapped(map,repeats);
      map.wrapS=T.RepeatWrapping;
      return mesh(scene,new T.CylinderGeometry(r,r,top-bottom,160,1,true),mat,0,(bottom+top)/2,0);
    }
    // Each venue has one main view of its painting. Extend the surrounding
    // ridges around the rest of the circuit without duplicating the active crater.
    if(shinto){
      shintoSky=rcShintoHorizon(T,scene,sky,course,texture);
      if(course.survey)routeSky=ShintoRoute.horizon(T,shintoSky,course,texture,repaintScene,()=>!disposed);
    }else if(festival?.vista){
      rcFestivalHorizon(T,scene,art,course,texture);
    }else if(!grandclock){
      rcRegionalHorizon(T,scene,sky,town,course,slug,texture);
      if(waterMaterial)reflection=rcChaseLake(T,waterMaterial,scene.fog.color,lakeClock);
    }else{
      const horizon=band(540,-42,212,crop(sky,0,0,.64,.69),6);
      horizon.material.fog=false;
      // The wide tracking shot can see above the painted stadium skyline.
      const skyPanel=horizon.material.map.image,ink=skyPanel.getContext("2d");
      sampler.drawImage(skyPanel,0,0,skyPanel.width,2,0,0,1,1);
      const [r,g,b]=sampler.getImageData(0,0,1,1).data;
      scene.background.setRGB(r/255,g/255,b/255,T.SRGBColorSpace);
      const top=ink.createLinearGradient(0,0,0,skyPanel.height*.1);
      top.addColorStop(0,"rgb("+[r,g,b]+")");top.addColorStop(1,"rgba("+[r,g,b]+",0)");
      ink.fillStyle=top;ink.fillRect(0,0,skyPanel.width,skyPanel.height*.1);
    }
    // Surround the course with the original village and wooded slopes.
    // Different radii give the village, verge and mountains distinct parallax.
    // Outdoor L1 already includes its distant ridge. Grand Clock has a separate village.
    if(grandclock){
      const ridge=crop(sky,.025,.469,.56,.22);
      const ridgeCanvas=ridge.image, rc=ridgeCanvas.getContext("2d");
      const fade=rc.createLinearGradient(0,0,0,ridgeCanvas.height*.28);
      fade.addColorStop(0,"transparent");fade.addColorStop(1,"black");
      rc.globalCompositeOperation="destination-in";rc.fillStyle=fade;rc.fillRect(0,0,ridgeCanvas.width,ridgeCanvas.height);
      const village=band(250,-20,16,ridge,9);
      // The painting includes its own aerial perspective. Applying course
      // fog over it again at this radius flattens the entire shore to one hue.
      village.material.fog=false;
      village.material.transparent=true;village.material.depthWrite=false;
    }
    // The town in the broadcast lies on wooded hills below the clock.
    // Continue that same painted slope into the infield at a separate depth.
    if(grandclock){
      const hillGeo=new T.PlaneGeometry(148,148,52,52);
      hillGeo.rotateX(-Math.PI/2);
      const pos=hillGeo.attributes.position, uv=hillGeo.attributes.uv;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),z=pos.getZ(i);
        const d=Math.hypot(x/71,z/32);
        pos.setY(i,Math.max(-.2,5.6*Math.exp(-4*d*d)-.35));
        uv.setXY(i,x/210,z/210);
      }
      mesh(scene,hillGeo,grass,16,0,-181);
    }
    if(grandclock)for(const offset of [-width,width]){
      const wall=ribbon(offset,offset,0,.70,mapped(crop(near,0,.427,1,.073)),76);
      wall.material.color.set(0xf7e4ca);
      ribbon(offset-.24,offset+.24,.70,.70,wall.material,76);
    }
    if(grandclock){
      // Sample masonry and the lit dial from the actual race painting.
      const base=new T.Group();base.position.set(16,5,-181);base.scale.setScalar(1.18);scene.add(base);
      const wall=mapped(crop(sky,.675,.351,.016,.077));
      const dial=mapped(crop(sky,.692,.297,.016,.049));
      mesh(base,new T.BoxGeometry(4.9,12,4.9),wall,0,6,0);
      mesh(base,new T.BoxGeometry(5,5,5),[dial,dial,wall,wall,dial,dial],0,14.2,0);
      for(const y of [1,9.5,11.9,16.7])box(base,0,y,0,5.5,.35,5.5,0x635444);
      const roof=cylinder(base,0,19,0,.05,3.9,5.3,0x3f4140,4);roof.rotation.y=Math.PI/4;
      for(const x of [-2.45,2.45])for(const z of [-2.45,2.45])
        cylinder(base,x,17.3,z,0,.36,2.4,0x41403b,6);
    }
  }
  if(rcParaFor(race,scenery,RC_TIME_DIR[rcRaceTime(race)])?.ok)scenery();
  const shadowStamp=document.createElement("canvas");shadowStamp.width=shadowStamp.height=64;
  const pen=shadowStamp.getContext("2d"),blur=pen.createRadialGradient(32,32,2,32,32,32);
  blur.addColorStop(0,"rgba(43,26,18,.42)");blur.addColorStop(.58,"rgba(43,26,18,.24)");
  blur.addColorStop(1,"rgba(43,26,18,0)");pen.fillStyle=blur;pen.fillRect(0,0,64,64);
  const landscapeLens=new T.PerspectiveCamera(39,1,.1,2600);
  const photoLens=new T.OrthographicCamera(-12,12,8,-8,.1,900);
  const shadows=new T.MeshBasicMaterial({map:texture(shadowStamp),transparent:true,depthWrite:false});
  const models=new Map();
  function imageMaterial(map){
    return new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.22});
  }
  function createDragon(dr,rig){
    const group=new T.Group();scene.add(group);
    const shadow=mesh(group,new T.CircleGeometry(1,32),shadows,0,.04,0);
    shadow.rotation.x=-Math.PI/2;shadow.scale.set(2.6,.85,1);
    const body=new T.Group();group.add(body);
    const parts=rig._zsorted, wing=parts.find(p=>p.role==='wing'&&p._img);
    const b=rig._bbox, k=(dr.id==="poro"?5.15:6.8)/b.w;
    const canvas=document.createElement('canvas');canvas.width=Math.ceil(b.w);canvas.height=Math.ceil(b.h);
    const c=canvas.getContext('2d');
    for(const p of parts)if(p!==wing&&p._img)c.drawImage(p._img,p.rect.x-b.x,p.rect.y-b.y,p.rect.w,p.rect.h);
    const torso=parts.find(p=>p.role==="body");
    const rect=torso?.rect||b;
    if(dr.id==="poro")rcPoroProfileTrim(T,body,canvas,rect,b,k);
    const legRig=rcChaseLegs(T,dr.id,body,canvas,rect,b,k,texture,!!wing,!!course.survey);
    if(legRig && !wing)flight.setStride(dr.id,legRig.stride);
    const mat=imageMaterial(texture(canvas));
    // Sample the side art into two joined relief surfaces. Alpha retains the
    // full-resolution scales, eyes and silhouette even for a close camera.
    const nx=100, ny=64, mask=document.createElement('canvas');mask.width=nx+1;mask.height=ny+1;
    const mc=mask.getContext('2d');mc.drawImage(canvas,0,0,nx+1,ny+1);
    const alpha=mc.getImageData(0,0,nx+1,ny+1).data;
    // Fit a rounded cross-section to each opaque run. Separate runs keep air
    // between horns and below the jaw. The muzzle narrows over several
    // columns instead of pinching two flat cheeks together at the last pixel.
    const depth=new Float32Array(alpha.length/4);
    const tail=parts.find(p=>p.role==="tail");
    const tailWeight=new Float32Array(depth.length),tailY=new Float32Array(depth.length);
    const tailPhase={value:0};
    // The tail cutout sometimes contains a hind foot below the tail. Track
    // only the upper opaque run, up to the actual attachment in the painting.
    if(tail){
      const root=tail.pivot.x,tip=tail.rect.x,length=Math.max(1,root-tip);
      for(let x=0;x<=nx;x++){
        const u=(root-b.x-b.w*x/nx)/length;
        if(u<=0 || u>1.04)continue;
        // Flames, fans and curls split one column into several runs. Take the
        // longest as the tail itself; every run in the column stays flat with it.
        let top=0,end=0;
        for(let y=0;y<=ny;){
          if(alpha[4*(y*(nx+1)+x)+3]<48){y++;continue;}
          const from=y;while(y<=ny && alpha[4*(y*(nx+1)+x)+3]>=48)y++;
          if(y-from>end-top){top=from;end=y;}
        }
        const center=(top+end-1)/2;
        const weight=T.MathUtils.smoothstep(u,0,.96);
        const height=(end-top)*b.h*k/ny;
        // Feather fans and the upright sickle on Konron keep their painted height.
        const narrow=dr.id==="phenix" || dr.id==="konron"?0:
          Math.min(.25,Math.max(0,(height-(.25+.85*(1-u)))*.48))*weight;
        for(let y=0;y<=ny;y++){
          const i=y*(nx+1)+x;tailWeight[i]=weight;
          tailY[i]=(y-center)*b.h*k/ny*narrow;
        }
      }
      mat.onBeforeCompile=shader=>{
        shader.uniforms.tailPhase=tailPhase;
        shader.vertexShader="uniform float tailPhase; attribute float tailWeight;\n"+shader.vertexShader.replace("#include <begin_vertex>",
          "#include <begin_vertex>\ntransformed.z+=.39*tailWeight*sin(tailPhase-1.35*tailWeight); transformed.y+=.105*tailWeight*cos(tailPhase-1.5*tailWeight);");
      };
    }

    const lungs={value:0},heat={value:0};
    const chestBounds=new T.Vector4((rect.x-b.x)/b.w,(rect.y-b.y)/b.h,rect.w/b.w,rect.h/b.h);
    const heatTone={value:new T.Color(RC_BREATH_COLORS[flight.beat(dr.id,0,0).tint])};
    const tailShader=mat.onBeforeCompile;
    mat.onBeforeCompile=function(shader,renderer){
      tailShader.call(this,shader,renderer);
      Object.assign(shader.uniforms,{lungs,heat,heatTone,chestBounds:{value:chestBounds}});
      shader.vertexShader="uniform float lungs; uniform vec4 chestBounds; varying float throat;\n"+shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\nvec2 q=(vec2(uv.x,1.-uv.y)-chestBounds.xy)/chestBounds.zw; vec2 rib=(q-vec2(.52,.54))*vec2(6.,4.); float fullness=lungs*exp(-dot(rib,rib)); transformed.z*=1.+.17*fullness; transformed.y+=.085*fullness; vec2 neck=(q-vec2(.64,.52))*vec2(7.,5.); throat=exp(-dot(neck,neck));");
      shader.fragmentShader="uniform float heat; uniform vec3 heatTone; varying float throat;\n"+shader.fragmentShader.replace("#include <map_fragment>",
        "#include <map_fragment>\ndiffuseColor.rgb+=heatTone*.32*heat*throat*clamp(.2+dot(diffuseColor.rgb,vec3(.5,1.,.3)),.2,1.);");
    };
    for(let x=0;x<=nx;x++){
      const bodyX=(b.x+b.w*x/nx-rect.x)/rect.w;
      const head=bodyX>.69;
      const nose=Math.sqrt(Math.max(.015,1-Math.pow(Math.max(0,(bodyX-.80)/.20),2)));
      let y=0;
      while(y<=ny){
        if(alpha[(y*(nx+1)+x)*4+3]<50){y++;continue;}
        const start=y;
        while(y<=ny && alpha[(y*(nx+1)+x)*4+3]>=50)y++;
        const height=(y-start)*b.h*k/ny;
        const bodyRadius=dr.id==="poro" && !head ? .64 : .75;
        const breadth=Math.min(head?.82:bodyRadius,height*(head?.70:.59))*(head?nose:1);
        for(let row=start;row<y;row++){
          const v=2*(row-start+.5)/(y-start)-1;
          const i=row*(nx+1)+x;
          const tailCap=.065+.62*(1-tailWeight[i]);
          depth[i]=(tailWeight[i]?Math.min(breadth,tailCap):breadth)*Math.sqrt(Math.max(0,1-v*v));
        }
      }
    }
    // Drop empty cells before sending the two reliefs to the GPU. Keep a
    // one-cell fringe around every sampled alpha value, including thin whiskers.
    const outline=[];
    for(let x=0;x<=nx;x+=4){
      let top=-1,bottom=-1,widest=-1;
      for(let y=0;y<=ny;y++){
        const index=y*(nx+1)+x;
        if(alpha[index*4+3]<96)continue;
        if(top<0)top=y;
        bottom=y;
        if(widest<0 || depth[index]>depth[widest*(nx+1)+x])widest=y;
      }
      if(top<0)continue;
      for(const y of [top,widest,bottom])for(const side of [-1,1]){
        outline.push(new T.Vector3((x/nx-.5)*b.w*k,(1-y/ny)*b.h*k,side*depth[y*(nx+1)+x]));
      }
    }
    const indices=[];
    for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      let occupied=false;
      for(let row=Math.max(0,y-1);row<=Math.min(ny,y+2) && !occupied;row++){
        for(let col=Math.max(0,x-1);col<=Math.min(nx,x+2);col++){
          if(alpha[4*(row*(nx+1)+col)+3]){occupied=true;break;}
        }
      }
      if(!occupied)continue;
      const a=y*(nx+1)+x,b=a+nx+1;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
    for(const side of [-1,1]){
      const geo=new T.PlaneGeometry(b.w*k,b.h*k,nx,ny),pos=geo.attributes.position;
      geo.setIndex(indices);
      if(tail)geo.setAttribute("tailWeight",new T.BufferAttribute(tailWeight,1));
      for(let i=0;i<pos.count;i++){
        pos.setY(i,pos.getY(i)+b.h*k/2+tailY[i]);pos.setZ(i,side*depth[i]);
      }
      mesh(body,geo,mat);
    }
    rcSealRelief(T,body,mat,alpha,depth,nx,ny,b.w*k,b.h*k,tailWeight,tailY);
    let face=null;
    const img=portraits.get(dr.id);
    if(img && RC_CHASE_EYES[dr.id]){
      const attachFace=()=>{
        if(disposed)return;
        frozenFrame=null;
        face=rcChaseHead(T,dr.id,body,img,canvas,rect,b,k,depth,nx,ny,mat,texture);
        rig._profileMuzzle=face.userData.profileMuzzle;
      };
      if(img.complete && img.naturalWidth)attachFace();
      else img.addEventListener("load",attachFace,{once:true});
    }
    const wings=[];
    if(wing && torso?._img){
      const joint=rcWingAttachment(dr.id,wing,torso);
      const source=wing._single || (wing._single=rcSingleWing(dr.id,wing._img));
      const r={...wing.rect,w:wing.rect.w*source.width/wing._img.width};

      const wmat=imageMaterial(texture(source));
      // Use the deformed membrane for light and shade on its painted surface.
      wmat.onBeforeCompile=shader=>{
        shader.vertexShader="varying vec3 membraneSite;\n"+shader.vertexShader.replace("#include <project_vertex>",
          "#include <project_vertex>\nmembraneSite=(modelMatrix*vec4(transformed,1.)).xyz;");
        shader.fragmentShader="varying vec3 membraneSite;\n"+shader.fragmentShader.replace("#include <map_fragment>",`
          #include <map_fragment>
          vec3 n=cross(dFdx(membraneSite),dFdy(membraneSite));
          n*=inversesqrt(max(dot(n,n),1.e-10));
          float sky=dot(n,vec3(-.34,.87,.35))*.5+.5;
          diffuseColor.rgb*=mix(vec3(.65,.72,.84),vec3(1.15,1.10,1.04),sky);`);
      };
      // The shoulder marker lies inside a side-view cutout. Find the actual
      // root edge in its alpha mask before unrolling the span into depth.
      const wm=document.createElement("canvas");wm.width=64;wm.height=40;
      const wc=wm.getContext("2d");wc.drawImage(source,0,0,64,40);
      const wa=wc.getImageData(0,0,64,40).data;
      // Embed the painted root inside the relief. Use a chest sample with
      // real thickness, including on silhouettes with an open cut below the wing.
      let anchor=0,nearest=Infinity;
      for(let i=0;i<depth.length;i++){
        if(depth[i]<.22)continue;
        const dx=b.x+(i%(nx+1))*b.w/nx-joint.x;
        const dy=b.y+Math.floor(i/(nx+1))*b.h/ny-joint.y;
        const d=dx*dx+dy*dy;
        if(d<nearest){anchor=i;nearest=d;}
      }
      const shoulderX=((anchor%(nx+1))/nx-.5)*b.w*k;
      const shoulderY=(1-Math.floor(anchor/(nx+1))/ny)*b.h*k;
      // Unfold the painted membrane along its shoulder-to-wing axis. Its
      // fore/aft chord stays on the same bank even at the top of the stroke.
      let axisX=0,axisY=0;
      for(let y=0;y<40;y++)for(let x=0;x<64;x++){
        const weight=wa[(y*64+x)*4+3]/255;
        axisX+=((x+.5)/64-joint.u)*r.w*weight;
        axisY+=((y+.5)/40-joint.v)*r.h*weight;
      }
      const axisLength=Math.hypot(axisX,axisY)||1;
      axisX/=axisLength;axisY/=axisLength;
      const rootDepth=depth[anchor]*.55,coords=[],bands=Array.from({length:32},()=>[]);
      const template=new T.PlaneGeometry(1,1,22,9),uv=template.attributes.uv;
      let extent=0;
      for(let i=0;i<uv.count;i++){
        const dx=(uv.getX(i)-joint.u)*r.w*k,dy=(1-uv.getY(i)-joint.v)*r.h*k;
        const outward=axisX*dx+axisY*dy;
        const inset=rootDepth*.55;
        const span=outward<0?inset*Math.expm1(outward/inset):outward;
        coords.push([(-axisY*dx+axisX*dy)*.82+.22*dx,span]);
        extent=Math.max(extent,span);
      }
      for(let i=0;i<coords.length;i++)bands[Math.round(31*Math.max(0,coords[i][1])/extent)].push(i);
      for(const side of [-1,1]){
        const geo=side<0?template:template.clone(),m=mesh(body,geo,wmat);
        m.frustumCulled=false;
        m.position.set(shoulderX,shoulderY,side*rootDepth);
        // Keep a compact contour from the painted alpha silhouette, so transparent
        // wing corners never push the tracking lens away from a close duel.
        const rim=[];
        for(let col=0;col<=22;col+=2){
          let top=-1,bottom=-1;
          for(let row=0;row<=9;row++){
            const x=Math.min(63,Math.round(col*63/22)),y=Math.min(39,Math.round(row*39/9));
            if(wa[(y*64+x)*4+3]<42)continue;
            if(top<0)top=row;bottom=row;
          }
          if(top>=0)rim.push(top*23+col,bottom*23+col);
        }
        const tip=rim.reduce((best,i)=>best===undefined || coords[i][1]>coords[best][1]?i:best,undefined);
        wings.push({geo,coords,bands,side,mesh:m,rim,tip});
      }
    }
    let footShadows=null;
    if(!wing && legRig){
      const pad=new T.PlaneGeometry(1,1);pad.rotateX(-Math.PI/2);
      footShadows=new T.InstancedMesh(pad,shadows,4);
      footShadows.frustumCulled=false;group.add(footShadows);
    }
    return {group,body,wings,shadow,footShadows,tailPhase,lungs,heat,outline,legRig,get face(){return face;}};
  }
  const breathCloud=rcChaseBreath(T,scene,texture);
  const wake=rcChaseWingWake(T,scene,texture);
  const trackSpray=rcTrackSpray(T,scene,slug,texture),drive=new Map();
  const footStamp=new T.Object3D();
  const focus=new T.Vector3(),look=new T.Vector3(),offset=new T.Vector3();
  function modelFor(dr){
    if(models.has(dr.id))return models.get(dr.id);
    const rig=_rcDragonRigV2(dr.id)?.rig;
    if(!rig)return null;
    const model=createDragon(dr,rig);models.set(dr.id,model);return model;
  }
  function animateRunner(m,dr,beat,pose,distance,theta,pos){
    m.resp=beat;m.lungs.value=beat.chest;m.heat.value=beat.charge;
    const phase=beat.phase;drive.set(dr.id,beat.drive);
    const neck=m.face?.userData.neck;
    if(neck)neck.rotation.z=beat.mobile?-.031*beat.heave+.024*beat.gather:0;
    m.tailPhase.value=phase*.64;
    const winged=m.wings.length>0;
    const grade=Math.atan2(coursePoint(distance+1,0).y-coursePoint(distance-1,0).y,2);
    const gait=winged?phase:beat.stride;
    const pitch=pose.pitch-beat.lean+(winged?.052*beat.heave:beat.mobile?.042*Math.sin(gait-.65):0);
    m.body.rotation.z=pitch+(winged?0:grade);
    const sole=m.legRig?rcPoseChaseLegs(m.legRig,gait,Math.min(1,pose.height/5+.23*beat.drive+.21*beat.accel),winged,pitch,beat):0;
    m.body.position.y=winged?1.65+pose.height+.32*beat.heave:(.032-sole)/Math.cos(grade);
    if(!winged)pos.y+=m.body.position.y-1.65;
    m.shadow.rotation.order="ZXY";m.shadow.rotation.z=grade;
    if(m.footShadows){
      m.legRig.legs.forEach((leg,i)=>{
        const x=leg.groundX*Math.cos(grade)-leg.groundY*Math.sin(grade);
        const contact=1/(1+6*Math.max(0,leg.groundY-sole));
        footStamp.position.set(x,x*Math.tan(grade)+.035,leg.root.position.z+leg.tipZ);
        footStamp.rotation.z=grade;footStamp.scale.set(.76*contact,1,.50*contact);
        footStamp.updateMatrix();m.footShadows.setMatrixAt(i,footStamp.matrix);
      });
      m.footShadows.instanceMatrix.needsUpdate=true;
    }
    const turnAhead=coursePoint(distance+5,0).yaw-theta;
    m.body.rotation.x=pose.height*Math.sin(turnAhead)*.13;
    const contact=1/(1+.09*pose.height);
    m.shadow.scale.set(2.6*contact,.85*contact,1);
    // Share the spanwise stroke samples between the two articulated wings.
    if(!m.wings.length)return;
    const {bands,coords}=m.wings[0];
    for(let band=0;band<bands.length;band++){
      const t=band/(bands.length-1);
      const wrist=t*t*(3-2*t),wave=phase-.86*wrist;
      const swing=wave+.30*(1-Math.sin(wave)),recovery=(1+Math.cos(swing))*.5;
      const stroke=beat.amplitude*((.68+.12*pose.stroke)*Math.sin(swing)+.20*wrist*Math.sin(swing-.92));
      const flap=.12+.08*beat.glide+Math.atan(stroke*(.70+.42*wrist));
      const sin=Math.sin(flap),cos=Math.cos(flap);
      const fold=1-beat.amplitude*(.22+.12*beat.gather)*wrist*recovery;
      // Pitch the leading edge into the airflow. The chord gives the
      // membrane a readable surface head-on without pulling it inboard.
      const incidence=.36+.17*(1-recovery)-.045*t;
      for(const {geo,side} of m.wings){
        const attr=geo.attributes.position;
        for(const i of bands[band]){
          const [chord,span]=coords[i],reach=span*1.15*fold;
          const camber=.18*beat.amplitude*Math.max(0,reach)*(1-t)*(1-recovery);
          attr.setXYZ(i,chord-(.21*recovery*beat.amplitude+.10*beat.kick)*span*wrist,
            reach*sin+camber+chord*incidence,side*reach*cos);
        }
      }
    }
    for(const {geo} of m.wings)geo.attributes.position.needsUpdate=true;
  }
  const nameplates=new Map();
  let labelWidth=0, labelHeight=0, labelPhoto=false;
  let lastTau=-1, lastWidth=0,lastHeight=0, lastHeadDistance=0;
  let shotSide=1, directorYaw=0, liftAngle=0, lastRange=0, lastFit=0, wasDirecting=false, lastSubject=null;
  // Course progress keeps the shot reproducible at every playback speed and on seek.
  const middlePullStart=Math.max(.36,flight.start-.05);
  function pullAt(progress,start){
    return T.MathUtils.smoothstep(progress,start,start+.065)*
      (1-T.MathUtils.smoothstep(progress,start+.115,start+.18));
  }
  // 島の立体コース。山頂へ向けた手動カメラが斜面の下へ潜らないよう、
  // 視線上の地点を図面の中心線へ投影し、路面を横切る時だけ持ち上げる。
  function clearSlope(target,station){
    let floor=camera.position.y;
    for(let i=1;i<=5;i++){
      const t=i/5,x=T.MathUtils.lerp(target.x,camera.position.x,t),z=T.MathUtils.lerp(target.z,camera.position.z,t);
      for(let j=0;j<4;j++){
        const p=coursePoint(station,0);
        station+=(x-p.x)*Math.cos(p.yaw)-(z-p.z)*Math.sin(p.yaw);
      }
      const bed=coursePoint(station,0);
      const side=Math.abs((x-bed.x)*Math.sin(bed.yaw)+(z-bed.z)*Math.cos(bed.yaw));
      const edge=T.MathUtils.smoothstep(side,width-5,width);
      const clearance=1.25+1.2*t+edge*.98;
      floor=Math.max(floor,target.y+(bed.y+clearance-target.y)/t);
    }
    if(camera.position.y<floor){
      camera.position.y=floor;
      camera.lookAt(target);camera.updateMatrixWorld();
    }
  }
  function draw(ctx,w,h,degrees,tau,progressAt,standings,directing,photo=false,lowSpec=false,gapLabel="",raceOrder=standings,pressure=0,picks=null,wide=0,equal=null,subject=null,sideShot=false,pendingPhoto=false,print=false,captionTies=equal){
    const seconds=tau*duration;
    lakeClock.value=seconds;
    festivalClock.value=quietScenery?0:seconds;
    tableau(festivalClock.value);
    const stationary=tau===lastTau;
    const key=[tau,w,h,subject,sideShot,print,directing?0:degrees,directing,photo,lowSpec,wide,progressAt(standings[0]),progressAt(standings[1]),standings[0],standings[1],raceOrder.indexOf(standings[0]),raceOrder.indexOf(standings[1]),gapLabel,captionTies,ctx.canvas.width,ctx.canvas.height].join("|");
    if(frozenFrame===key)return false;
    let a=degrees*Math.PI/180;
    const points=new Map(), head=progressAt(standings[0]);
    let leadersLift=0;
    const headDistance=distanceAt(head);
    if(lightStandards)lightStandards(progressAt(raceOrder[0]),courseMetres);
    const remaining=(1-head)*courseMetres;
    const inLightRange=remaining<RC_SPRINT_MARKS[0]+20 && remaining>RC_SPRINT_MARKS[2]-24;
    if(inLightRange || glintLights.visible){
      let marker=0,glint=0;
      for(const metres of RC_SPRINT_MARKS){
        const lit=rcSprintLight(remaining-metres);
        glintColors.setW(glint++,lit);glintColors.setW(glint++,lit);
        markTint.setRGB(.31+.69*lit,.28+.72*lit,.25+.75*lit);
        for(let j=0;j<2*metres/50;j++)marks.setColorAt(marker++,markTint);
      }
      marks.instanceColor.needsUpdate=true;glintColors.needsUpdate=true;
      glintLights.visible=inLightRange || warmGlints;warmGlints=false;
    }
    const finishBlend=T.MathUtils.smoothstep(head,.90,.985);
    const souvenir=race.shintoSouvenir&&subject&&!photo;
    const finishCamera=directing&&!souvenir ? finishBlend : 0;
    // 取材と応援の追走だけ、二番手の被写体を置き去りにしない。隊列と座標はそのまま。
    const followSecond=subject!=null&&subject===standings[1]&&finishCamera>0;
    const overview=directing?Math.max(pullAt(head,middlePullStart),pullAt(head,.735)):0;
    // 密着取材で広角の俯瞰まで引くと、縦画面では走者が豆粒になる。
    const reporting=course.survey&&subject&&directing&&!photo&&!sideShot;
    const pull=photo || quietScenery || souvenir || reporting?0:Math.max(overview,.68*pressure*
      T.MathUtils.smoothstep(head,.15,.26)*(1-T.MathUtils.smoothstep(head,.90,.96)));
    const headPoint=coursePoint(headDistance,0);
    for(const dr of dragons){
      const gap=headDistance-distanceAt(progressAt(dr.id));
      const secondGap=headDistance-distanceAt(progressAt(standings[1]));
      const leadGap=12*Math.asinh(Math.min(gap,secondGap)/16);
      const trailingGap=Math.max(0,gap-secondGap);
      const distance=T.MathUtils.lerp(headDistance-leadGap-14*Math.asinh(trailingGap/10),
        distanceAt(progressAt(dr.id)),T.MathUtils.smoothstep(head,.76,.985));
      const rigBox=_rcDragonRigV2(dr.id)?.rig?._bbox;
      const noseOffset=rigBox ? (dr.id==="poro"?2.575:3.4) : 0;
      const pt=coursePoint(distance,(lanes[dr.id]-(dragons.length-1)/2)*laneSpacing);
      const theta=pt.yaw, nose=noseOffset*finishBlend;
      const pos=new T.Vector3(pt.x-nose*Math.cos(theta),pt.y,pt.z+nose*Math.sin(theta));
      points.set(dr.id,pos);
      const m=modelFor(dr);
      if(!m)continue;
      m.group.position.copy(pos);m.group.rotation.y=theta;
      const pose=flight.sample(dr.id,progressAt(dr.id));
      pos.y+=pose.height; // The focus and nameplate follow the body; the shadow stays on the course.
      if(dr.id===standings[0] || dr.id===standings[1])leadersLift+=pose.height*.5;
      const beat=flight.beat(dr.id,progressAt(dr.id),tau);
      animateRunner(m,dr,beat,pose,distance,theta,pos);
    }
    const first=points.get(standings[0]),second=points.get(standings[1]);
    look.addVectors(first,second).multiplyScalar(.5);
    if(pull && standings.length>2){
      const third=points.get(standings[2]),fourth=points.get(standings[3])||third;
      offset.addVectors(third,fourth).multiplyScalar(.5).sub(look).clampLength(0,12);
      look.addScaledVector(offset,.60*pull);
    }
    // 指名中継では競っている間だけ二頭を追う。離れた相手で画角が広がり続けないよう
    // 注視点とシルエットの収まりを同じ割合で一頭に移す。記録写真は二頭のまま。
    const portrait=reporting&&points.has(subject);
    const longitudinal=portrait?Math.abs(distanceAt(progressAt(standings[0]))-distanceAt(progressAt(standings[1]))):0;
    const soloFocus=souvenir?1:portrait?Math.max(T.MathUtils.smoothstep(first.distanceTo(second),11,24),
      T.MathUtils.smoothstep(longitudinal,6.5,11.5)):0;
    if(soloFocus)look.lerp(points.get(subject),soloFocus);
    // The pair can gain a little ground on the tracking camera as they launch.
    // Ease back onto the normal composition before reaching the line camera.
    const impulse=Math.max(models.get(standings[0])?.resp?.accel||0,models.get(standings[1])?.resp?.accel||0);
    const lag=photo?0:2.1*impulse*(1-finishBlend);
    look.x-=lag*Math.cos(headPoint.yaw);
    look.z+=lag*Math.sin(headPoint.yaw);
    look.y+=souvenir?2.25:2.95-leadersLift*.22;
    const reset=lastSubject!==subject || sideShot || lastTau<0 || tau<lastTau || tau-lastTau>.025;
    const dt=reset?1:Math.min(1,(tau-lastTau)*duration);
    if(reset)focus.copy(look);
    else {
      // Carry the previous target along the course first. Damping only the
      // change of leader avoids trailing the pack by a whole dragon length.
      const old=coursePoint(lastHeadDistance,0);
      focus.x+=headPoint.x-old.x;
      if(course.survey)focus.y+=headPoint.y-old.y;
      focus.z+=headPoint.z-old.z;
      focus.lerp(look,1-Math.exp(-dt*8));
    }
    lastSubject=subject;
    lastHeadDistance=headDistance;
    lastTau=tau;
    // Hold the side of the course for the whole shot, even when ranks reverse.
    // Look more steeply down the lanes if one body crosses in front of another.
    const newShot=reset || directing!==wasDirecting;
    wasDirecting=directing;
    if(directing){
      if(newShot)shotSide=head>=flight.start-.055 || lanes[standings[0]]<lanes[standings[1]]?1:-1;
      // Open the final tracking shot on the same bank as the line camera.
      // Settle the orbit during the wide view, before the noses reach the stripe.
      if(head>=.65 || (course.survey && head<.12))shotSide=1;
      // Open the three-quarter shot toward both faces as the second nose
      // closes. Keep the chosen bank even if the order reverses.
      const gap=Math.max(0,headDistance-distanceAt(progressAt(standings[1])));
      const duel=1-T.MathUtils.smoothstep(gap,3,30);
      const laneRoom=T.MathUtils.smoothstep(Math.abs(lanes[standings[0]]-lanes[standings[1]])*laneSpacing,2,10);
      const leadGapAlongCourse=12*Math.asinh(gap/16);
      const laneSplit=Math.abs(lanes[standings[0]]-lanes[standings[1]])*laneSpacing;
      const sideBearing=Math.min(.44,Math.atan2(leadGapAlongCourse*.30+1,laneSplit+1));
      const closeBearing=sideBearing+duel*(.20+.42*laneRoom)+.035*Math.sin(tau*18);
      // From the high shot, see the field advance across the frame as well as into it.
      const straight=T.MathUtils.smoothstep(head,.76,.955);
      const bearing=T.MathUtils.lerp(T.MathUtils.lerp(closeBearing,.48,.52*pull),.23,straight);
      // On a deep pair, looking too far up-course can put the trailing
      // nose several body lengths ahead on screen. Keep the same bank,
      // but ease toward broadside when lane parallax opposes the lead.
      const dx=first.x-second.x,dz=first.z-second.z;
      const along=Math.max(0,dx*Math.cos(headPoint.yaw)-dz*Math.sin(headPoint.yaw));
      const nearer=shotSide*(dx*Math.sin(headPoint.yaw)+dz*Math.cos(headPoint.yaw));
      const readable=nearer>1?Math.min(bearing,Math.atan2(along*.62+.16,nearer)):bearing;
      const desired=souvenir?.40:shotSide>0?readable:Math.PI-readable;
      directorYaw=newShot?desired:directorYaw+(desired-directorYaw)*(1-Math.exp(-dt*2.4));
      a=directorYaw;
    }
    const yaw=headPoint.yaw+a;
    camera.aspect=w/h;
    const dx=first.x-second.x,dz=first.z-second.z;
    const across=Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw));
    const depth=Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw));
    const baseLift=grandclock?.047:.062+(course.survey?.mix(head,1)||0)*.115+(course.survey?.mix(head,2)||0)*.125;
    // 取材の停止画だけ、コースの真横から見下ろして奥の竜にも視線を通す。
    const desiredLift=sideShot?.48:baseLift+.26*pull+(directing?.165:.085)*(1-T.MathUtils.smoothstep(across,2,8));
    liftAngle=newShot?desiredLift:T.MathUtils.lerp(liftAngle,desiredLift,1-Math.exp(-dt*3));
    const verticalRange=(Math.abs(first.y-second.y)+7.2)/(2*Math.tan(Math.PI/10));
    const pairRange=Math.max(14,(across+11)/(2*Math.tan(Math.PI/10)*camera.aspect)*1.14+depth*.55,depth*.8+8,verticalRange+depth*.5);
    const needed=T.MathUtils.lerp(pairRange,17/Math.min(1,camera.aspect),soloFocus);
    // Keep room immediately when a new rival enters; ease back into the close-up.
    const range=directing && !newShot?Math.max(needed,T.MathUtils.lerp(lastRange,needed,1-Math.exp(-dt*2))):needed;
    lastRange=range;
    // When the pair is several lanes deep, stand farther back and tighten
    // the lens together. Both noses then have comparable apparent size.
    const lensRange=range*(1+.24*pull)+Math.min(range,depth*.85)*(1-finishCamera)*(1-soloFocus);
    camera.fov=2*Math.atan(Math.tan(Math.PI/10)*range/lensRange)*180/Math.PI;
    camera.updateProjectionMatrix();
    offset.set(Math.sin(yaw)*lensRange,lensRange*liftAngle+.55,Math.cos(yaw)*lensRange);
    camera.position.copy(focus).add(offset);
    const target=look.copy(focus);
    const lateralFocus=focus.clone().sub(finishOrigin).dot(normal);
    const finishTarget=finishOrigin.clone().addScaledVector(normal,lateralFocus);
    finishTarget.y+=2.8;
    if(finishCamera){
      // Pan alongside the noses. A fixed target at the stripe forced the lens
      // extremely wide until the runners actually arrived there.
      const liveTarget=finishTarget.clone();
      let pan=0;
      if(!photo){
        const lead=offset.subVectors(first,finishOrigin).dot(forward);
        const gap=Math.max(0,offset.subVectors(first,second).dot(forward));
        pan=lead-(followSecond?Math.max(gap*.5,gap-.35):Math.min(gap*.5,3))+1.7;
        liveTarget.addScaledVector(forward,pan);
        liveTarget.y=(followSecond?second:first).y+2.1;
        if(subject){
          const actor=followSecond?second:first,solo=T.MathUtils.smoothstep(gap,5,13);
          const lane=offset.subVectors(actor,finishOrigin).dot(normal);
          liveTarget.addScaledVector(normal,(lane-lateralFocus)*solo);
        }
      }
      const leadGap=Math.abs(offset.subVectors(first,second).dot(forward));
      const standoff=width+24+28*(1-T.MathUtils.smoothstep(leadGap,2,9));
      const photoPosition=finishOrigin.clone().addScaledVector(normal,standoff);
      const lineSlope=course.survey&&!subject?.15:(10.5-2.8)/(width+24);
      photoPosition.y+=2.8+lineSlope*standoff;
      photoPosition.addScaledVector(forward,pan);
      target.lerp(liveTarget,finishCamera);camera.position.lerp(photoPosition,finishCamera);
    }
    camera.lookAt(target);
    if(directing && !photo){
      const bearing=Math.atan2(camera.position.x-target.x,camera.position.z-target.z)-headPoint.yaw;
      draw.angle=Math.round(Math.atan2(Math.sin(bearing),Math.cos(bearing))*180/Math.PI);
    }
    // Test both silhouettes in lens space. When the nearer dragon changes
    // lanes in the frame, its apparent width can exceed the centre-line fit.
    if(!photo){
      camera.updateMatrixWorld();
      const tanV=Math.tan(camera.fov*Math.PI/360);
      // Fit the actual cheek, claws and wing membranes. A fixed box around
      // each lane pulls far away from a pair flying at different heights.
      let fit=.25;
      const eye=new T.Vector3();
      function framePoint(){
        eye.applyMatrix4(camera.matrixWorldInverse);
        const depth=Math.max(.1,-eye.z);
        const hudLeft=eye.y/depth/tanV>.25 && eye.x<0;
        const horizontal=hudLeft?.77:.93,vertical=eye.y<0?.66:.81;
        fit=Math.max(fit,Math.abs(eye.x)/(depth*tanV*camera.aspect*horizontal),
          Math.abs(eye.y)/(depth*tanV*vertical));
      }
      const subjects=standings.slice(0,2);
      if(followSecond || (soloFocus && subject===subjects[1]))subjects.reverse();
      for(const id of subjects){
        const model=models.get(id);if(!model)continue;
        model.group.updateWorldMatrix(true,true);
        const leadFit=fit;
        for(const point of model.outline){eye.copy(point).applyMatrix4(model.body.matrixWorld);framePoint();}

        // Reserve a steady pocket beyond the muzzle throughout the cycle;
        // fitting each puff separately would move the lens with every breath.
        const muzzle=model.face?.userData.nares?.[0];
        if(muzzle && !quietScenery && !finishCamera){
          rcGlancePoint(model.face,eye.copy(muzzle.pos).addScaledVector(muzzle.turn,model.face.userData.mix.value));
          eye.x+=1.65;eye.applyMatrix4(model.face.matrixWorld);framePoint();
        }
        for(const wing of model.wings)for(const i of wing.rim){
          eye.fromBufferAttribute(wing.geo.attributes.position,i).applyMatrix4(wing.mesh.matrixWorld);framePoint();
        }
        for(const leg of model.legRig?.legs || []){
          eye.set(leg.tipX,leg.tipY,leg.tipZ).applyMatrix4(leg.ankle.matrixWorld);framePoint();
        }
        if(id===subjects[1] && (finishCamera || soloFocus)){
          const gap=Math.max(0,offset.subVectors(first,second).dot(forward));
          const solo=T.MathUtils.smoothstep(gap,4,12)*finishCamera;
          fit=T.MathUtils.lerp(fit,Math.min(fit,Math.max(.32,leadFit*1.18)),solo);
          if(soloFocus)fit=leadFit+Math.min(fit-leadFit,(1-soloFocus)*1.7);
        }
      }
      fit=Math.max(fit,(souvenir?3.85:5.1+.6*soloFocus)/(lensRange*tanV));
      if(pull){
        // Fit the chasing group only as far as the two leaders remain readable.
        const pairFit=fit, overviewLimit=camera.aspect<1 ? 1.40 : 1.58;
        for(let i=2;i<Math.min(4,standings.length);i++){
          const model=models.get(standings[i]);
          if(!model)continue;
          model.body.updateWorldMatrix(true,false);
          for(const x of [-3,3]){
            eye.set(x,2,0).applyMatrix4(model.body.matrixWorld);framePoint();
          }
        }
        fit=T.MathUtils.lerp(pairFit,T.MathUtils.clamp(fit,pairFit*1.16,pairFit*overviewLimit),pull);
      }
      if(!newShot && dt>0)fit=Math.max(fit,T.MathUtils.lerp(lastFit,fit,1-Math.exp(-dt*2.6)));
      lastFit=fit;
      camera.fov=2*Math.atan(tanV*fit)*180/Math.PI;
      // Dolly away from the framed pair while preserving the perspective lens.
      if(wide)camera.position.sub(target).multiplyScalar(1+.8*wide).add(target);
      camera.updateProjectionMatrix();
    }
    // 吊り橋の出口で背後の並走カメラに切り、軒をくぐってから決勝線の横へ戻す。
    // 手動の角度、写真判定と、先頭が直線の終盤に入ってからの中継には干渉しない。
    const streetId=subject||standings[0],routeP=course.survey?progressAt(streetId):head;
    const streetShot=course.survey&&(directing||souvenir)&&!photo&&!quietScenery&&routeP>.802&&routeP<.925&&
      (souvenir||race.shintoProgram==='practice'||progressAt(raceOrder[0])<.932);
    if(course.survey&&!photo&&!streetShot&&routeP>.19&&routeP<.867){
      clearSlope(target,distanceAt(routeP));
    }
    // 画角を手で回しても、手前の走者の中にカメラが入らないようにする。
    function clearRunners(hero,dx,dz,radius,lift){
      for(const [id,pos] of points){
        if(id===streetId)continue;
        const x=pos.x-hero.x,z=pos.z-hero.z;
        const along=x*dx+z*dz,cross=Math.abs(z*dx-x*dz);
        const amount=T.MathUtils.smoothstep(along,1,5)*(1-T.MathUtils.smoothstep(along,radius-1,radius+4))*
          (1-T.MathUtils.smoothstep(cross,1.2,6.8));
        lift=Math.max(lift,2+amount*T.MathUtils.clamp((pos.y+(souvenir?8:5.6)-hero.y)*radius/Math.max(5,along),0,souvenir?21:13));
      }
      return lift;
    }
    if((souvenir||portrait&&!finishCamera)&&!streetShot){
      const hero=points.get(streetId),x=camera.position.x-hero.x,z=camera.position.z-hero.z;
      const radius=Math.max(1,Math.hypot(x,z));
      const lift=clearRunners(hero,x/radius,z/radius,radius,2);
      // 中継は追走の低い目線を保ち、視線上に別の竜が入る時だけ少し上がる。
      const floor=souvenir?hero.y+lift+2.3:camera.position.y+
        T.MathUtils.smoothstep(lift,2,5)*Math.max(0,hero.y+lift+.8-camera.position.y);
      if(camera.position.y<floor){
        camera.position.y=floor;
        camera.lookAt(target);camera.updateMatrixWorld();
      }
    }
    if(streetShot&&souvenir){
      // 記念写真では通りの先で待ち受ける。角度を一度動かしても、
      // 同じ竜と軒先が同じ大きさのまま回り込めるよう、手動も同じレンズを使う。
      const hero=points.get(streetId);
      const banner=race.shintoBanner;
      const forSign=banner?.id===streetId;
      const extra=forSign?T.MathUtils.smoothstep(Math.abs(hero.z),7,17):0;
      const center=forSign&&streetId!=='poro'?-.37:.62;
      const radius=(streetId==='poro'?11.85:forSign?15.65:14)+wide*8+4.65*extra;
      let bearing=directing?(hero.z>0?Math.PI-.79:.79):a;
      // 返事から飛んだ開通試走だけ。実際の幟の列を竜の尾の外側に収める。
      // 手動回転後は角度を尊重し、他の竜を追う時や決勝のカメラには触れない。
      if(directing&&forSign&&Math.abs(routeP-banner.u)<.022){
        const x=hero.x+center-course.point(course.distance(banner.u)).x;
        const z=25.6-Math.abs(hero.z),r=Math.hypot(x,z);
        const edge=Math.atan(.373*(.776-.04*extra));
        const turn=Math.atan2(x,z)-edge-Math.asin(Math.min(.96,Math.sin(edge)*radius/r));
        const eased=T.MathUtils.lerp(.79,T.MathUtils.clamp(turn,-.88,.9),1-T.MathUtils.smoothstep(Math.abs(routeP-banner.u),0,.018));
        bearing=hero.z>0?Math.PI-eased:eased;
      }
      const dx=Math.sin(bearing),dz=Math.cos(bearing);
      const rise=clearRunners(hero,dx,dz,radius,2);
      const lift=1.8+T.MathUtils.smoothstep(rise,3,17)*6.5;
      target.copy(hero);target.x+=center;target.y+=2.56+1.65*extra;
      camera.position.set(target.x+radius*dx,target.y+lift,target.z+radius*dz);
      camera.fov=2*Math.atan(Math.max(.29,.373/camera.aspect))*180/Math.PI;
      camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
      draw.angle=Math.round(Math.atan2(dx,dz)*180/Math.PI);
    }else if(streetShot){
      const hero=points.get(streetId);
      // 橋を降りる背中から、町の二本目の綱を合図に横顔まで回り込む。
      // カメラの軌道は再生位置の関数。竜の進み方と画面上の前後関係は変えない。
      const q=T.MathUtils.smoothstep(routeP,.836,.912);
      const bearing=hero.z>0?-1:1;
      const radius=(camera.aspect<.75?16.8:13.5)+wide*8-q*2.7;
      const yaw=.275+q*1.81,dx=-Math.cos(yaw),dz=bearing*Math.sin(yaw);
      const above=T.MathUtils.smoothstep(routeP,.805,.868);
      const lift=clearRunners(hero,dx,dz,radius,5.2-3.18*above);
      camera.position.set(hero.x+radius*dx,hero.y+lift+2.3,hero.z+radius*dz);
      target.copy(hero);target.x+=4.5-3.7*q;target.y+=2.41;
      camera.fov=T.MathUtils.clamp(42/camera.aspect+above*4,45,66)-q*4;
      camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
      draw.angle=Math.round(Math.atan2(camera.position.x-target.x,camera.position.z-target.z)*180/Math.PI);
    }
    for(const model of models.values()){
      if(!model.face?.userData.mix)continue;
      // A climb changes elevation, not which cheek the camera sees. The
      // finish camera has parallel sight lines across all lanes.
      const toCamera=photo?normal:offset.subVectors(camera.position,model.group.position);
      const heading=model.group.rotation.y;
      const cosine=(toCamera.x*Math.cos(heading)-toCamera.z*Math.sin(heading))/
        Math.max(.001,Math.hypot(toCamera.x,toCamera.z));
      rcAimFace(model.face,cosine,toCamera.x*Math.sin(heading)+toCamera.z*Math.cos(heading));
    }
    if(shintoSky)shintoSky.position.copy(camera.position);
    if(routeSky)routeSky(subject?routeP:head);
    if(shoreline)shoreline(streetShot?routeP:head,camera.position,target,models,quietScenery||photo);
    if(terrace)terrace(festivalClock.value,progressAt(raceOrder[0]),camera.position);
    // Keep the 2D names and commentary at native resolution on slow devices.
    const nativeDensity=window.devicePixelRatio||1;
    // 下見や見比べの停止中は、端末が省負荷へ移った後も鞍や角が読める解像度に戻す。
    const stillDensity=Math.min(1.45,Math.max(1.22,nativeDensity),Math.max(1,1500/Math.max(w,h)));
    const density=!print&&!photo&&course.survey&&stationary?stillDensity:print?Math.min(3,1600/Math.max(w,h)):photo ? Math.min(2,nativeDensity) : lowSpec ? ((streetShot||souvenir)&&stationary?Math.min(1.35,nativeDensity):.72) : Math.min(1.5,nativeDensity);
    const rw=Math.round(w*density),rh=Math.round(h*density);
    if(rw!==lastWidth||rh!==lastHeight){renderer.setSize(rw,rh,false);lastWidth=rw;lastHeight=rh;}
    camera.updateMatrixWorld();
    if(course.survey)restrictStrips(photo);
    let lens=camera;
    gate.visible=!photo;
    if(!photo)frameFinishStandard(first,second);
    drawTape(tau,photo);
    if(photo){
      // A line camera has no perspective advantage for the near lane.
      const leading=first.clone().sub(finishOrigin).dot(forward);
      const chasing=second.clone().sub(finishOrigin).dot(forward);
      const left=Math.min(-1.5,leading-4,chasing-4);
      const right=Math.max(1.5,leading+4,chasing+4);
      const cx=(left+right)/2,span=Math.max(12,(right-left)*1.15);
      const center=finishTarget.clone().addScaledVector(forward,cx);
      const trio=course.survey&&equal?.length===3;
      let slope=.19,side=1;
      const laneDepth=Math.abs(first.clone().sub(second).dot(normal));
      let height=5+laneDepth*slope*.5;
      if(trio){
        // 決勝線の両側から見た胴の高さを投影する。すぐ後ろの竜も含めて
        // 上下の重なりが少なく、三頭を大きく収められる位置にレンズを置く。
        const pack=[];
        for(const [id,point] of points){
          offset.subVectors(point,finishOrigin);
          if(!equal.includes(id)&&Math.abs(offset.dot(forward))>8)continue;
          const m=models.get(id);
          pack.push({lane:offset.dot(normal),y:m?m.group.position.y+m.body.position.y:point.y+1.65});
        }
        const lanes=pack.map(d=>d.lane);
        const middle=(Math.min(...lanes)+Math.max(...lanes))*.5;
        center.addScaledVector(normal,middle-lateralFocus);
        let best=-Infinity;
        for(const sign of [1,-1])for(const rise of [.12,.16,.20,.24,.28,.32,.37,.43,.50,.58,.67,.79,.92,1.1]){
          const rows=pack.map(d=>d.y-sign*rise*(d.lane-middle)).sort((a,b)=>a-b);
          const length=Math.hypot(1,rise);
          const half=Math.max(3.9+(rows.at(-1)-rows[0])/(2*length),span/(2*camera.aspect));
          let gap=3.1;
          for(let i=1;i<rows.length;i++)gap=Math.min(gap,(rows[i]-rows[i-1])/length);
          const score=gap/half-.095*rise-(sign<0 ? .011 : 0);
          if(score>best){
            best=score;side=sign;slope=rise;height=half;
            center.y=.4+(rows[0]+rows.at(-1))*.5;
          }
        }
      }
      const halfH=Math.max(height,span/(2*camera.aspect));
      photoLens.left=-halfH*camera.aspect;photoLens.right=halfH*camera.aspect;
      photoLens.top=halfH;photoLens.bottom=-halfH;
      const setback=width+Math.max(55,halfH/slope+8);
      photoLens.near=.1;
      photoLens.far=setback*Math.hypot(1,slope)+width+Math.abs(lateralFocus)+8;
      photoLens.updateProjectionMatrix();
      photoLens.position.copy(center).addScaledVector(normal,setback*side);
      photoLens.position.y+=setback*slope;photoLens.lookAt(center);
      photoLens.updateMatrixWorld();lens=photoLens;

      // Both frusta have the same rectangle at the far edge of the racing
      // lanes. The line photo keeps parallel sight lines across all noses;
      // hills, water and buildings beyond it recede into the actual venue.
      const join=halfH/Math.tan(T.MathUtils.degToRad(landscapeLens.fov*.5));
      landscapeLens.aspect=camera.aspect;
      landscapeLens.near=join;
      landscapeLens.far=join+2400;
      landscapeLens.updateProjectionMatrix();
      landscapeLens.position.copy(photoLens.position).addScaledVector(photoLens.getWorldDirection(offset),photoLens.far-join);
      landscapeLens.quaternion.copy(photoLens.quaternion);
      landscapeLens.updateMatrixWorld();
    }
    const gap=headDistance-distanceAt(progressAt(standings[1]));
    const charge=T.MathUtils.smoothstep(head,flight.start,flight.start+.095)*
      (1-T.MathUtils.smoothstep(head,.946,.99))*(1-T.MathUtils.smoothstep(gap,8,32));
    wake.update(seconds,charge*.55,camera,models,standings,photo || quietScenery);
    breathCloud(lens,models,standings,photo || head>=1);
    trackSpray(seconds,standings,points,models,drive,quietScenery || photo || lowSpec || head>.97 || course.survey?.section(head)===0);
    if(photo){
      if(reflection)reflection.render(renderer,scene,landscapeLens,waterSurface,models,rw,rh,lowSpec);
      renderer.render(scene,landscapeLens);
    }
    if(reflection){
      const visible=wake.mesh.visible;wake.mesh.visible=false;
      try{reflection.render(renderer,scene,lens,waterSurface,models,rw,rh,lowSpec);}
      finally{wake.mesh.visible=visible;}
    }
    if(photo){
      const background=scene.background;
      scene.background=null;renderer.autoClear=false;
      try{renderer.clearDepth();renderer.render(scene,lens);}
      finally{scene.background=background;renderer.autoClear=true;}
    }else renderer.render(scene,lens);
    ctx.clearRect(0,0,w,h);
    ctx.save();
    if(race.weather==="rain" || race.weather==="thunder"){
      ctx.strokeStyle="rgba(203,224,242,.34)";ctx.lineWidth=1;ctx.beginPath();
      for(let i=0;i<34;i++){
        const x=((i*.61803+tau*5)%1)*w, y=((i*.41421+tau*38)%1)*h;
        ctx.moveTo(x,y);ctx.lineTo(x-2,y+Math.max(4,h*.016));
      }
      ctx.stroke();
    }
    const font=Math.max(11,Math.min(16,w*.023));
    ctx.font="600 "+font+"px system-ui";ctx.textBaseline="middle";ctx.textAlign="center";
    // Place the pair together, in screen pixels. At portrait aspect ratios
    // an offset based on canvas height can leave a name a whole body away.
    const bodyBounds=standings.slice(0,equal?.length===3?3:2).map(id=>{
      const m=models.get(id),p=points.get(id);
      const bounds={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
      const vector=new T.Vector3(),contour=[];
      const outline=m?.outline.length?m.outline:[new T.Vector3(0,1.65,0)];
      function includePoint(){
        vector.project(lens);
        const sx=(1+vector.x)*w/2,sy=(1-vector.y)*h/2;
        contour.push({x:sx,y:sy});
        bounds.left=Math.min(bounds.left,sx);bounds.right=Math.max(bounds.right,sx);
        bounds.top=Math.min(bounds.top,sy);bounds.bottom=Math.max(bounds.bottom,sy);
      }
      for(const point of outline){
        vector.copy(point);
        if(m)vector.applyMatrix4(m.body.matrixWorld);else vector.add(p);
        includePoint();
      }
      for(const leg of m?.legRig?.legs||[]){
        vector.set(leg.tipX,leg.tipY,leg.tipZ).applyMatrix4(leg.ankle.matrixWorld);
        includePoint();
      }
      bounds.contour=contour;
      return bounds;
    });
    let subjectBox=subject&&bodyBounds[standings.indexOf(subject)];
    if(sideShot&&bodyBounds[0]&&bodyBounds[1]){
      const [a,b]=bodyBounds;
      subjectBox={left:Math.min(a.left,b.left),right:Math.max(a.right,b.right),
        top:Math.min(a.top,b.top),bottom:Math.max(a.bottom,b.bottom)};
    }
    draw.subjectBox=subjectBox?{x:(subjectBox.left+subjectBox.right)/(2*w),y:(subjectBox.top+subjectBox.bottom)/(2*h),
      w:(subjectBox.right-subjectBox.left)/w,h:(subjectBox.bottom-subjectBox.top)/h}:null;
    const viewport=ctx.canvas.getBoundingClientRect();
    const obstacles=bodyBounds.slice();
    if(viewport.width && viewport.height){
      const scaleX=w/viewport.width,scaleY=h/viewport.height;
      for(const selector of [".rc-hud","#rc-board","#rc-yt","#rc-mine","#rc-play",".rc-fitness",".rc-goal-call strong",".rc-replay-caption"]){
        const box=ctx.canvas.closest(".rc-stage").querySelector(selector)?.getBoundingClientRect();
        if(box?.height)obstacles.push({left:(box.left-viewport.left)*scaleX,right:(box.right-viewport.left)*scaleX,
          top:(box.top-viewport.top)*scaleY,bottom:(box.bottom-viewport.top)*scaleY});
      }
    }
    function overlap(a,b){
      return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*
        Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
    }
    const now=performance.now();
    if(newShot || photo!==labelPhoto || w!==labelWidth || h!==labelHeight || stationary)nameplates.clear();
    labelWidth=w;labelHeight=h;labelPhoto=photo;
    // フレーム内の二頭は通過順。差は後続に、抜いた瞬間の表示は前に出た竜に。
    const callIndex=gapLabel==="先頭交代" || gapLabel==="逆転"?0:1;
    const candidates=bodyBounds.map((body,i)=>{
      const previous=nameplates.get(standings[i]);
      const label=(picks?.has(standings[i])?"◆ ":"")+(pendingPhoto?"":captionTies?.includes(standings[i])?"同着 ":raceOrder.indexOf(standings[i])+1+"位 ")+commentaryName(standings[i])+(gapLabel && i===callIndex?"  "+gapLabel:""),width=ctx.measureText(label).width+14;
      const height=font+7,cx=(body.left+body.right)/2;
      const options=[];
      for(const above of [false,true])for(const shift of [0,-.58,.58]){
        const x=T.MathUtils.clamp(cx+shift*width,width/2+3,w-width/2-3);
        const edge=above?body.top:body.bottom;
        const cost=p=>Math.abs(p.x-x)*.55+Math.abs(p.y-edge);
        const anchor=body.contour.reduce((best,p)=>cost(p)<cost(best)?p:best);
        const y=T.MathUtils.clamp(edge+(above?-1:1)*(height/2+5),height/2+4,h-height/2-4);
        const box={left:x-width/2,right:x+width/2,top:y-height/2,bottom:y+height/2};
        const score=obstacles.reduce((v,o)=>v+overlap(box,o),0)*4+Math.abs(x-anchor.x)+Math.abs(y-anchor.y)+(above?12:0);
        // A sliver of overlap or a moving foot is not enough to move a plate
        // to the other side. Keep the preference with the dragon at an overtake.
        const changeCost=previous ? (above!==previous.above?540:0)+(shift!==previous.shift?180:0) : 0;
        options.push({label,x,y,box,score:score+changeCost,anchor,above,shift});
      }
      return options;
    });
    let pair,lowest=Infinity;
    for(const firstLabel of candidates[0])for(const secondLabel of candidates[1]){
      const score=firstLabel.score+secondLabel.score+12*overlap(firstLabel.box,secondLabel.box);
      if(score>=lowest)continue;
      if(!candidates[2]){lowest=score;pair=[firstLabel,secondLabel];continue;}
      // 神兎の決勝写真。三つ目の名札も翼やほかの名札と重ならない候補を選ぶ。
      for(const third of candidates[2]){
        const cost=score+third.score+12*(overlap(firstLabel.box,third.box)+overlap(secondLabel.box,third.box));
        if(cost<lowest){lowest=cost;pair=[firstLabel,secondLabel,third];}
      }
    }
    for(const id of nameplates.keys())if(id!==standings[0] && id!==standings[1] && (!candidates[2]||id!==standings[2]))nameplates.delete(id);
    pair.forEach(({label,x,y,box,anchor,above,shift},i)=>{
      const body=bodyBounds[i];
      if((streetShot||soloFocus)&&standings[i]!==streetId&&(body.right<0||body.left>w||body.bottom<0||body.top>h||
        offset.copy(points.get(standings[i])).applyMatrix4(camera.matrixWorldInverse).z>-.5))return;
      if(finishCamera && (body.right<0 || body.left>w))return;
      const id=standings[i],previous=nameplates.get(id);
      const width=box.right-box.left,height=box.bottom-box.top;
      if(previous){
        const elapsed=Math.max(0,now-previous.time);
        // Keep the name steady when the trailing gap text changes length.
        x=rcFollowRaceLabel(previous.left,x-width/2,elapsed,85,1)+width/2;
        y=rcFollowRaceLabel(previous.y,y,elapsed,135,2);
        anchor.x=rcFollowRaceLabel(previous.ax,anchor.x,elapsed,85,1);
        anchor.y=rcFollowRaceLabel(previous.ay,anchor.y,elapsed,85,1);
      }
      x=T.MathUtils.clamp(x,width/2+3,w-width/2-3);
      y=T.MathUtils.clamp(y,height/2+4,h-height/2-4);
      nameplates.set(id,{left:x-width/2,y,ax:anchor.x,ay:anchor.y,above,shift,time:now});
      x=Math.round(x);y=Math.round(y);
      box={left:x-width/2,right:x+width/2,top:y-height/2,bottom:y+height/2};
      obstacles.push(box);
      const picked=picks?.has(id);
      const tint=picked||equal?"#ffe38d":i?"#e3eef3":"#ffda86";
      ctx.strokeStyle=tint;ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(anchor.x,anchor.y);ctx.lineTo(T.MathUtils.clamp(anchor.x,box.left+5,box.right-5),above?box.bottom:box.top);ctx.stroke();
      ctx.fillStyle=picked||equal?"#554319":i?"rgba(24,36,43,.94)":"rgba(70,46,16,.94)";
      ctx.fillRect(box.left,box.top,box.right-box.left,box.bottom-box.top);
      ctx.fillStyle=tint;ctx.fillText(label,x,y);
    });
    // Place the curb marker after the moving nameplates have settled.
    if(finishCamera>.995){
      const rim=offset.copy(finishOrigin).addScaledVector(normal,-width);
      rim.y+=.05;rim.project(lens);
      const x=(1+rim.x)*w/2,y=(1-rim.y)*h/2;
      if(x>2 && x<w-2 && y>24 && y<h){
        ctx.fillStyle="#ffdf9c";ctx.beginPath();
        ctx.moveTo(x-3,y-6);ctx.lineTo(x+3,y-6);ctx.lineTo(x,y-2);ctx.fill();
        for(const shift of [0,38,-38,68,-68]){
          const cx=T.MathUtils.clamp(x+shift,32,w-32);
          const box={left:cx-30,right:cx+30,top:y-28,bottom:y-9};
          if(obstacles.some(o=>overlap(box,o)>0))continue;
          ctx.strokeStyle="#dfc18b";ctx.lineWidth=1;ctx.beginPath();
          ctx.moveTo(x,y-7);ctx.lineTo(cx,y-12);ctx.stroke();
          ctx.fillStyle="#253337";ctx.fillRect(cx-29,y-27,58,16);
          ctx.fillStyle="#ffdf9c";ctx.fillText(photo?"決勝写真":"決勝線",cx,y-19);
          break;
        }
      }
    }
    ctx.restore();
    frozenFrame=photo||tau>=1||stationary ? key : null;
    return true;
  }
  // 設営後の開通飛行専用。中継と同じ地形・観客席を使い、出走処理は一切呼ばない。
  if(flight.opening&&course.survey){
    tape.visible=glintLights.visible=wake.mesh.visible=false;
    const fly=ShintoFlight.stage(T,scene,course,flight.opening,texture,shadows,wake,quietScenery);
    const pilot={position:null,rotation:{y:0}},patrol=new Map();
    const guides=new Map(dragons.map(d=>[d.id,d]));
    const anchor=new T.Vector3();
    function escort(s){
      patrol.clear();patrol.set('poro',{group:pilot});
      for(const m of models.values())m.group.visible=false;
      for(const ally of s.done?ShintoFlight.groupShot(s):ShintoFlight.company(s)){
        const {id,d,x,y}=ally,dr=guides.get(id);
        if(!dr||!_rcDragonRigV2(id)?.ok)continue;
        const m=modelFor(dr);if(!m)continue;
        const pt=course.point(d,x),u=d/course.survey.length;
        m.group.visible=true;m.group.position.set(pt.x,pt.y,pt.z);m.group.rotation.y=pt.yaw;
        const beat=flight.beat(id,u,s.t/44);
        const slope=Math.atan2(course.point(d+2).y-course.point(d-2).y,4);
        const pose={height:y,pitch:ally.ground?0:slope,stroke:0};
        if(s.done&&!ally.ground){
          // 記念撮影は翼と顔が重ならない羽ばたきの頂点を採る。
          const j=s.friends.indexOf(id);
          beat.amplitude=1.08;beat.phase=1.4+.21*(j%4);beat.glide=0;
          m.group.rotation.y=-.08-.061*(j%3);
          pose.pitch=.07*Math.sin(j*3.64);
        }
        animateRunner(m,dr,beat,pose,d,pt.yaw,anchor.copy(m.group.position));
        m.shadow.renderOrder=1;
        if(m.face?.userData.mix){m.face.userData.mix.value=s.done && !m.face.userData.glance?.31:0;if(m.face.userData.glance)m.face.userData.glance.value=0;}
        patrol.set(id,m);
      }
    }
    draw.fly=(s,w,h)=>{
      if(gl.isContextLost())throw Error('会場の描画を再開できません');
      if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
      camera.aspect=w/h;
      festivalClock.value=quietScenery?0:s.t;
      tableau(festivalClock.value);
      fly(s,camera,focus);
      restrictStrips();
      const p=s.done?ShintoFlight.streetPhoto:s.d/course.survey.length;
      if(shintoSky)shintoSky.position.copy(camera.position);
      routeSky?.(p);terrace?.(festivalClock.value,p,camera.position);
      pilot.position=course.point(s.d,s.x);pilot.rotation.y=pilot.position.yaw;
      escort(s);
      shoreline?.(p,camera.position,focus,patrol,quietScenery);
      renderer.render(scene,camera);
    };
  }
  draw.resetLabels=()=>{nameplates.clear();frozenFrame=null;draw.subjectBox=null;};
  draw.surface=renderer.domElement;
  draw.prepareRunner=runner=>{
    const model=modelFor(runner);
    model?.group.traverse(part=>{if(part.material?.map)renderer.initTexture(part.material.map);});
  };
  // Submitting a shader or texture does not mean the first live frame can use it yet.
  // Wait on the GPU during the grid preparation without blocking the browser.
  const gl=renderer.getContext();
  let warmFence=null;
  draw.warmupComplete=()=>{
    if(gl.isContextLost())throw Error("WebGL context lost");
    if(!gl.fenceSync){gl.finish();return true;}
    if(!warmFence){
      warmFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      if(!warmFence)throw Error("WebGL fence unavailable");
      gl.flush();
    }
    const status=gl.clientWaitSync(warmFence,0,0);
    if(status===gl.TIMEOUT_EXPIRED)return false;
    gl.deleteSync(warmFence);warmFence=null;
    if(status===gl.WAIT_FAILED)throw Error("WebGL warmup failed");
    return true;
  };
  draw.dispose=()=>{disposed=true;if(warmFence)gl.deleteSync(warmFence);reflection?.dispose();const mats=new Set();scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isSkinnedMesh)o.skeleton.dispose();if(o.geometry)o.geometry.dispose();if(o.material)for(const m of [].concat(o.material))mats.add(m);});mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();renderer.domElement.width=renderer.domElement.height=1;};
  return draw;
}

function rcChaseBreath(T,scene,texture){
  const geometry=new T.BufferGeometry(),slots=20,indices=[],uv=[];
  const xyz=new T.Float32BufferAttribute(slots*12,3).setUsage(T.DynamicDrawUsage);
  const rgba=new T.Float32BufferAttribute(slots*16,4).setUsage(T.DynamicDrawUsage);
  for(let i=0;i<slots;i++){
    const n=i*4;indices.push(n,n+1,n+2,n,n+2,n+3);uv.push(0,0,1,0,1,1,0,1);
  }
  geometry.setAttribute("position",xyz);geometry.setAttribute("color",rgba);
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
  const material=new T.MeshBasicMaterial({map:texture(rcBreathStamp("#ffffff")),transparent:true,depthWrite:false,vertexColors:true});
  const cloud=new T.Mesh(geometry,material);cloud.name="race-breath";cloud.frustumCulled=false;scene.add(cloud);
  const colors=Object.fromEntries(Object.entries(RC_BREATH_COLORS).map(([key,v])=>[key,new T.Color(v)]));
  const origin=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
  return function update(lens,models,standings,hidden){
    right.setFromMatrixColumn(lens.matrixWorld,0);up.setFromMatrixColumn(lens.matrixWorld,1);
    let count=0;
    for(let j=0;!hidden && j<2;j++){
      const m=models.get(standings[j]),face=m?.face,beat=m?.resp;
      if(!face?.userData.nares || !beat?.vapor)continue;
      face.updateWorldMatrix(true,false);
      for(let i=4;i>=0;i--){
        const puff=rcBreathParcel(beat,i);if(!puff)continue;
        const color=colors[beat.tint];
        for(const nare of face.userData.nares){
          rcGlancePoint(face,origin.copy(nare.pos).addScaledVector(nare.turn,face.userData.mix.value));
          origin.x+=puff.ahead;origin.y+=puff.up;origin.z+=Math.sign(nare.pos.z)*puff.spread;
          origin.applyMatrix4(face.matrixWorld);
          for(let v=0;v<4;v++){
            const x=(v===0||v===3?-1:1)*puff.size*.78,y=(v<2?-1:1)*puff.size*.43;
            xyz.setXYZ(count,origin.x+x*right.x+y*up.x,origin.y+x*right.y+y*up.y,origin.z+x*right.z+y*up.z);
            rgba.setXYZW(count++,color.r,color.g,color.b,puff.opacity);
          }
        }
      }
    }
    geometry.setDrawRange(0,count/4*6);
    if(count){xyz.needsUpdate=true;rgba.needsUpdate=true;}
  };
}
