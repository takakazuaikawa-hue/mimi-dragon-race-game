/* Continuous verges, cliff shelves and shores share course coordinates with
   the track. Details are sampled on those surfaces so their roots stay planted. */
function rcChaseLandscape(T, course, width, slug, venue){
  const cliff=slug==="vento" || slug==="caldera";
  const lake=slug==="mistlake" || slug==="lumina";
  const sections=course.grand?360:480;
  const levels=cliff?[0,.12,.24,.34,.45,.49,.55,.62,.68,.72,.82,.89,.94,1,1.15,1.35]:
    [0,.12,.24,.38,.5,.64,.78,.90,1,1.12,1.28];
  const length=course.end-course.start;
  function terrain(u,v,side){
    const s=course.start+u*length;
    const swell=Math.sin(s*.023+side*2)+.46*Math.sin(s*.057-side)+.19*Math.sin(s*.127+side);
    const cove=lake?16*Math.sin(s*.019+side):0;
    const toe=lake?width+78+cove:width+17;
    const ripple=Math.sin(s*.073+v*3.5)*.7+Math.sin(s*.153-side)*.3;
    const reach=toe+v*(cliff?104:82)+v*(1-v)*(8*swell+5*ripple);
    const a=course.point(s-1,0).yaw,b=course.point(s+1,0).yaw;
    const bend=Math.atan2(Math.sin(b-a),Math.cos(b-a))*.5;
    // Inner banks narrow through tight turns. Keep rows ordered inside the bend.
    const room=bend*side<-.001?Math.max(4,.94/Math.abs(bend)-width):Infinity;
    const extra=reach-width;
    const offset=Number.isFinite(room)?width+room*-Math.expm1(-extra/room):reach;
    const p=course.point(s,side*offset);
    let relief;
    if(cliff){
      const terrace=T.MathUtils.smoothstep(v,.13,.45)*.32+
        T.MathUtils.smoothstep(v,.49,.68)*.35+T.MathUtils.smoothstep(v,.73,.95)*.33;
      const massif=T.MathUtils.smoothstep(Math.sin(s*.028+side)+.57*Math.cos(s*.037),-.14,.88);
      const progress=s/course.distance(1);
      const opening=venue==="entei"||venue==="hansho"?T.MathUtils.smoothstep(progress,.20,.43)*(1-T.MathUtils.smoothstep(progress,.65,.88)):0;
      const peak=-7+((slug==="vento"?15:18)+(venue==="entei"?6:0)+swell*3.5+ripple)*massif*(1-.63*opening);
      relief=-9+terrace*(peak+9)+v*(1-v)*2*ripple;
      relief-=T.MathUtils.smoothstep(v,.94,1.35)*(peak+28);
    }else{
      relief=-8.9+T.MathUtils.smoothstep(v,.05,.9)*((lake?6.2:slug==="ringrosso"?10:7.5)+swell*(lake?1.7:2.2));
    }
    if(venue==="shinto")relief-=8+10*T.MathUtils.smoothstep(v,.07,.62);
    if(!cliff)relief-=14*T.MathUtils.smoothstep(v,.93,1.28);
    p.y+=relief;
    return p;
  }
  const surfaces=new Map();
  function geometry(side){
    const positions=[],uv=[],flow=[],colors=[],indices=[];
    for(let i=0;i<=sections;i++){
      const u=i/sections;
      let previous=null,across=0;
      for(let j=0;j<levels.length;j++){
        const v=levels[j],p=terrain(u,v,side);positions.push(p.x,p.y,p.z);
        // Measure across the slope, including its rise. Top-down texture
        // coordinates collapse to a scanline on a steep inside bank.
        if(previous)across+=Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z);
        uv.push(u*length/11,across/9);
        previous=p;
        flow.push(u*length/17+.11*Math.sin(19*v+u*9),v*5.8+p.y*.026);
        const light=.69+.20*v+.055*Math.sin(u*47+side)+.035*Math.sin(v*28+u*11);
        colors.push(light,light*.985,light*.965);
        if(i && j){const k=i*levels.length+j;indices.push(k-levels.length-1,k-1,k,k-levels.length-1,k,k-levels.length);}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    g.setAttribute("flowCoord",new T.Float32BufferAttribute(flow,2));
    g.setIndex(indices);g.computeVertexNormals();
    surfaces.set(side,g.attributes.position);
    const normals=g.attributes.normal,shades=g.attributes.color;
    for(let i=0;i<normals.count;i++){
      const up=normals.getY(i)<0?-1:1;
      const light=.88+.23*Math.max(0,up*(-.40*normals.getX(i)+.69*normals.getY(i)+.53*normals.getZ(i)));
      shades.setXYZ(i,shades.getX(i)*light,shades.getY(i)*light,shades.getZ(i)*light);
    }
    return g;
  }
  function vergeGeometry(side){
    const positions=[],uv=[],flow=[],shades=[],indices=[];
    for(let i=0;i<=sections;i++){
      const u=i/sections,s=course.start+u*length,edge=course.point(s,side*width);
      const variation=Math.sin(s*.12+side)+.48*Math.sin(s*.31-side);
      const toe=!lake?terrain(u,0,side):course.point(s,side*(width+18+variation*3.8));
      const drop=!lake?toe.y-edge.y:-8.6;
      // Keep a level footing under the rail, signal lamps and festival flags.
      const shelf=Math.min(.62,(venue?7.6:3.4)/Math.max(1,Math.hypot(toe.x-edge.x,toe.z-edge.z)));
      const distances=[0,shelf*.5,shelf,...[.15,.35,.58,.81,1].map(t=>shelf+t*(1-shelf))];
      for(let j=0;j<distances.length;j++){
        const v=distances[j],weight=v;
        const x=T.MathUtils.lerp(edge.x,toe.x,weight),z=T.MathUtils.lerp(edge.z,toe.z,weight);
        const fall=Math.max(0,(v-shelf)/(1-shelf));
        const y=edge.y+drop*T.MathUtils.smoothstep(fall,0,1)+Math.sin(fall*Math.PI)*variation*.38;
        positions.push(x,y,z);
        uv.push(u*length/11,-Math.hypot(x-toe.x,y-(edge.y+drop),z-toe.z)/9);
        flow.push(u*length/17+.11*Math.sin(u*9),(v-1)*1.1+y*.026);
        const light=.78+.15*v+.045*variation;shades.push(light,light,light);
        if(i && j){const k=i*distances.length+j;indices.push(k-distances.length-1,k-1,k,k-distances.length-1,k,k-distances.length);}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("color",new T.Float32BufferAttribute(shades,3));
    g.setAttribute("flowCoord",new T.Float32BufferAttribute(flow,2));g.setIndex(indices);return g;
  }
  // Return the point on the rendered triangle, including its slope. A plant
  // placed on the analytic height alone can hover above a broad cliff facet.
  function surface(u,v,side){
    const pos=surfaces.get(side);
    if(!pos || u<0 || u>1 || v<0 || v>levels[levels.length-1])return terrain(u,v,side);
    const row=Math.min(sections-1,Math.floor(u*sections)),du=u*sections-row;
    let col=0;while(col<levels.length-2 && levels[col+1]<v)col++;
    const dv=(v-levels[col])/(levels[col+1]-levels[col]),a=row*levels.length+col,d=a+levels.length+1;
    const b=dv<=du?a+levels.length:a+1,wa=1-Math.max(du,dv),wc=Math.min(du,dv),wb=1-wa-wc;
    const x=pos.getX(a),y=pos.getY(a),z=pos.getZ(a);
    const bx=pos.getX(b)-x,by=pos.getY(b)-y,bz=pos.getZ(b)-z;
    const dx=pos.getX(d)-x,dy=pos.getY(d)-y,dz=pos.getZ(d)-z;
    const det=bx*dz-dx*bz;
    return {x:x+wb*bx+wc*dx,y:y+wb*by+wc*dy,z:z+wb*bz+wc*dz,
      slopeX:Math.abs(det)>.0001?(by*dz-dy*bz)/det:0,slopeZ:Math.abs(det)>.0001?(bx*dy-dx*by)/det:0};
  }
  return {terrain:surface,geometry,vergeGeometry,cliff,lake,sections};
}

// Broken reflections of the lamps on either edge of the wet road.
function rcWetShoulder(material,width,length){
  material.onBeforeCompile=shader=>{
    shader.uniforms.roadSize={value:[width,length]};
    shader.vertexShader="attribute vec2 roadCoord; varying vec2 wetPoint;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\nwetPoint=roadCoord;");
    shader.fragmentShader="uniform vec2 roadSize; varying vec2 wetPoint;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      float period=roadSize.y/12.;
      float x=mod(wetPoint.x+period*.5,period)-period*.5;
      float d=roadSize.x-abs(wetPoint.y);
      float grain=sin(wetPoint.y*9.8+2.2*sin(wetPoint.x*2.3)+sin(wetPoint.y*1.7));
      float streak=exp(-x*x/(.32+.22*d)-d*.48)*(.44+.56*smoothstep(-.65,.82,grain));
      diffuseColor.rgb+=vec3(.59,.28,.072)*streak*step(0.,wetPoint.x)*step(wetPoint.x,roadSize.y);
    `);
  };
}
// Lava forks follow the course and the fall line.
function rcLavaStrata(material,clock){
  material.onBeforeCompile=shader=>{
    shader.uniforms.lavaTime=clock;
    shader.vertexShader="attribute vec2 flowCoord; varying vec2 slopeUV;\n"+shader.vertexShader.replace("#include <uv_vertex>",
      "#include <uv_vertex>\nslopeUV=flowCoord;");
    shader.fragmentShader="uniform float lavaTime; varying vec2 slopeUV;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 p=slopeUV;
      float grain=sin(p.x*7.1+p.y*4.4+sin(p.y*12.))+ .44*sin(p.x*16.9-p.y*9.);
      float path=p.x*.16+.012*grain+.13*sin(p.y*1.6+p.x*.32)+.062*sin(p.y*4.7+p.x*1.2)+.020*sin(p.y*13.);
      float split=.08*sin(p.y*1.5+.4);
      float core=min(abs(fract(path+.5)-.5),abs(fract(path+split+.5)-.5)+.005);
      float coverage=smoothstep(-.7,.45,sin(p.x*.13+1.7))*(1.-smoothstep(4.4,6.0,p.y));
      float crust=smoothstep(-.77,.45,grain+.42*sin(p.y*5.-p.x*1.4));
      float glow=1.-smoothstep(.003,.024,core);
      diffuseColor.rgb*=vec3(.77,.70,.74);
      float pulse=.84+.16*sin(p.y*5.2+p.x*.5+lavaTime*1.7);
      diffuseColor.rgb+=coverage*pulse*(.22+.78*crust)*(glow*vec3(.58,.060,.005)+(1.-smoothstep(.001,.008,core))*vec3(.47,.22,.036));
    `);
  };
}
// Project the actual reflected shore, lamps and sky onto the lake. The road,
 // banks and trees share world positions with the main view.
function rcChaseLake(T,material,haze,clock){
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
  const perspective=new T.PerspectiveCamera(),parallel=new T.OrthographicCamera(),matrix=new T.Matrix4(),advance=new T.Vector3();
  const previousEye=new T.Vector3(Infinity,Infinity,Infinity),previousLook=new T.Quaternion();
  const lastProjection=new T.Matrix4();
  let previousFov=NaN;
  const planeY=-5.4;
  const clip=[new T.Plane(new T.Vector3(0,1,0),-planeY+.03)];
  material.transparent=true;
  material.depthWrite=false;
  material.color.copy(haze).lerp(new T.Color(0x304748),.80);
  material.onBeforeCompile=shader=>{
    shader.uniforms.shore={value:target.texture};shader.uniforms.reflectionVP={value:matrix};
    shader.uniforms.lakeTime=clock;
    shader.vertexShader="uniform mat4 reflectionVP; varying vec4 reflectionClip; varying vec3 lakePoint;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nlakePoint=(modelMatrix*vec4(transformed,1.)).xyz; reflectionClip=reflectionVP*vec4(lakePoint,1.);");
    shader.fragmentShader="varying vec4 reflectionClip; varying vec3 lakePoint; uniform sampler2D shore; uniform float lakeTime;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec3 ray=cameraPosition-lakePoint;
      vec2 uv=reflectionClip.xy/reflectionClip.w*.5+.5;
      float d=length(ray), fresnel=pow(1.-abs(normalize(ray).y),3.);
      float a=dot(lakePoint.xz,vec2(.47,1.9)), b=dot(lakePoint.xz,vec2(-1.48,.59));
      float wave=sin(a+.74*sin(b*.23)+lakeTime)+.44*sin(b*2.4-lakeTime*.63);
      float falloff=1.-smoothstep(.14,1.15,fwidth(a));
      uv+=vec2(sin(b+lakeTime),wave)*vec2(.0018,.0042)*falloff;
      // Let the painted, fog-bound waterline take over beyond the shore.
      diffuseColor.a*=1.-smoothstep(105.,295.,d);
      vec3 shoreLight=texture2D(shore,clamp(uv,.002,.998)).rgb;
      vec2 edge=min(uv,1.-uv);
      float valid=step(.001,reflectionClip.w)*smoothstep(0.,.025,min(edge.x,edge.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,shoreLight,valid*(.46+.34*fresnel));
      // Low silver crests sit in the same wind bands as the reflected shore.
      float wind=.5+.5*sin(dot(lakePoint.xz,vec2(.047,-.074))-.21*lakeTime);
      float crest=smoothstep(.84,1.32,wave)*falloff*wind;
      diffuseColor.rgb+=mix(vec3(.018,.032,.036),vec3(.09,.13,.14),fresnel)*crest;
    `);
  };
  material.needsUpdate=true;
  return {
    render(renderer,scene,camera,water,models,w,h,lowSpec){
      const lens=camera.isOrthographicCamera?parallel:perspective;
      const width=Math.min(lowSpec?272:512,Math.max(160,Math.round(w*.52))),height=Math.max(80,Math.round(width*h/w));
      // Only scenery is reflected. Tiny lens moves can reproject the same image.
      const sameLens=camera.isOrthographicCamera?lastProjection.equals(camera.projectionMatrix):
        Math.abs(camera.fov-previousFov)<.12 && camera.projectionMatrix.elements[14]===lastProjection.elements[14];
      if(target.width===width && target.height===height && sameLens &&
        previousEye.distanceToSquared(camera.position)<(lowSpec?1:.12) && previousLook.angleTo(camera.quaternion)<.012)return;
      previousEye.copy(camera.position);previousLook.copy(camera.quaternion);lastProjection.copy(camera.projectionMatrix);previousFov=camera.fov??NaN;
      if(target.width!==width || target.height!==height)target.setSize(width,height);
      lens.copy(camera,false);lens.position.y=2*planeY-camera.position.y;
      camera.getWorldDirection(advance);advance.y*=-1;advance.add(lens.position);
      lens.up.set(0,-1,0);lens.lookAt(advance);lens.updateMatrixWorld();
      matrix.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse);
      const previous=renderer.getRenderTarget(),planes=renderer.clippingPlanes;
      try{
        water.visible=false;for(const m of models.values())m.group.visible=false;
        renderer.clippingPlanes=clip;renderer.setRenderTarget(target);renderer.render(scene,lens);
      }finally{
        renderer.setRenderTarget(previous);renderer.clippingPlanes=planes;water.visible=true;
        for(const m of models.values())m.group.visible=true;
      }
    },
    dispose(){target.dispose();}
  };
}

// Each species shares one draw call. Upright sprites turn about their fixed
// roots; the ridge, shore, buildings and course retain their world geometry.
// Fine sprays grow from a central stem; one transparent texture serves a stand
// of varied heights. Keep gaps between the upper branches against the mist.
function rcLakesideFir(){
  const image=document.createElement("canvas");image.width=152;image.height=228;
  const p=image.getContext("2d");
  let state=73;const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  p.fillStyle="#373e39";p.beginPath();p.moveTo(77,2);p.lineTo(79,226);p.lineTo(74,226);p.fill();
  for(let tier=36;tier>=0;tier--){
    const y=8+tier*5.1,spread=(1.56*tier+3)*(.78+.22*Math.sin(tier*.78)**2);
    for(const side of [-1,1]){
      const reach=spread*(.50+.66*rand()),sag=2+reach*.22,base=76+Math.sin(tier*.39)*2.5;
      for(let k=0;k<30;k++){
        const u=k/29, x=base+side*reach*u;
        const by=y+sag*Math.sin(u*2.1),tips=(4+spread*.28)*(1-u*.66)*(.5+rand());
        const light=Math.round(27+21*rand()+19*u+(side<0?15:0));
        p.strokeStyle="rgb("+light+","+(light+15)+","+(light+13)+")";p.lineWidth=1.5+2*(1-u);
        p.beginPath();p.moveTo(x,by);p.lineTo(x+side*(2+tips*.30),by+tips);p.stroke();
      }
    }
  }
  return image;
}

function rcTracksidePlants(T,scene,course,width,slug,land,time,textures,ready,isDisposed,shrineTrees=[],procession=false){
  const high=land.cliff,lake=land.lake,grand=slug==="grandclock";
  const species=slug==="caldera" || slug==="ringrosso"?["volcano_rock","volcano_bush"]:
    slug==="vento"?["cliff_rock","cliff_bush"]:lake?["grass_rock","sea_bush"]:["grass_rock","grass_bush"];
  if(slug==="mistlake")species.push("fir");
  if(shrineTrees.length)species.push("shrine_cherry");
  const batches=species.map(()=>[]);
  if(shrineTrees.length)batches[batches.length-1]=shrineTrees;
  if(!procession)for(const side of [-1,1])for(let i=0;i<(grand?35:51);i++){
    const hash=k=>{const n=Math.sin(i*97.31+k*23.73+side*31.47)*4579.92;return n-Math.floor(n)};
    const u=(i+.14+.68*hash(1))/(grand?35:51),s=course.start+u*(course.end-course.start);
    if(slug==="mistlake" && hash(11)>.22){
      const copse=3+Math.floor(hash(91)*6);
      for(let j=0;j<copse;j++){
        const v=.48+.44*hash(20+j);
        const pos=land.terrain(u+(hash(42+j)-.5)*.022,v,side);
        if(pos.y>-5.34)batches[2].push({pos,height:3.4+9*hash(60+j)**1.6,flip:hash(78+j)>.5?1:-1});
      }
    }
    for(let n=0;n<1+Math.floor(hash(2)*3);n++){
      const v=.18+.49*hash(7+n);
      const pos=grand?course.point(s+n*1.7,side*(width+3+hash(3+n)*9)):
        land.terrain(u+.0018*n,v,side);
      if(lake && pos.y< -5.55)continue;
      const kind=!grand && n===0 && hash(8)<.53?0:1;
      const height=(grand?.75:high?kind===0?3.6:2.5:lake?1.4:1.9)*(.52+hash(4+n)*.9);
      batches[kind].push({pos,height,flip:hash(5+n)>.5?1:-1});
    }
  }
  // Root small groups in the level shoulder just beyond the course edge.
  // Distant vegetation alone barely moves when the leaders accelerate.
  if(!procession)for(const side of [-1,1])for(let i=0;i<(grand?40:56);i++){
    const sample=k=>{const v=Math.sin(i*81.7+side*39.1+k*13.92)*43758.51;return v-Math.floor(v);};
    const station=course.start+(i+.2+.59*sample(1))*(course.end-course.start)/(grand?40:56);
    for(let j=0;j<1+Math.floor(3*sample(2));j++){
      const pos=course.point(station+j*(.9+sample(5)),side*(width+1.55+1.3*sample(3+j)));
      const rock=sample(8+j)<(high?.65:lake?.29:.19);
      batches[rock?0:1].push({pos,height:(grand?.44:high?.95:.68)*(.40+.82*sample(12+j)),flip:sample(6+j)>.5?-1:1});
    }
  }
  const ground=[],shade=[],faces=[];
  for(const batch of batches)for(const {pos,height} of batch){
    const base=ground.length/3,r=Math.min(1.45,height*.36);
    ground.push(pos.x,pos.y+.031,pos.z);shade.push(.065,.056,.049,.34);
    for(let j=0;j<8;j++){
      const angle=j*Math.PI/4,dx=r*1.35*Math.cos(angle),dz=r*Math.sin(angle);
      ground.push(pos.x+dx,pos.y+.031+dx*(pos.slopeX||0)+dz*(pos.slopeZ||0),pos.z+dz);
      shade.push(.065,.056,.049,0);faces.push(base,base+1+(j+1)%8,base+j+1);
    }
  }
  const contact=new T.BufferGeometry();
  contact.setAttribute("position",new T.Float32BufferAttribute(ground,3));
  contact.setAttribute("color",new T.Float32BufferAttribute(shade,4));contact.setIndex(faces);
  scene.add(new T.Mesh(contact,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})));
  species.forEach((name,kind)=>{
    const batch=batches[kind];if(!batch.length)return;
    function place(img){
      if(isDisposed())return;
      const geo=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(1,1);
      geo.copy(quad);quad.dispose();
      const anchors=[],sizes=[];
      for(const {pos,height,flip} of batch){
        anchors.push(pos.x,pos.y-(name==="shrine_cherry"?.015:kind===0?.24:.10)*height,pos.z);
        sizes.push(height*img.width/img.height*flip,height);
      }
      geo.setAttribute("rootPoint",new T.InstancedBufferAttribute(new Float32Array(anchors),3));
      geo.setAttribute("plantSize",new T.InstancedBufferAttribute(new Float32Array(sizes),2));geo.instanceCount=batch.length;
      const map=new T.Texture(img);map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;textures.push(map);
      const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.42,
        color:time==="night"?0x798397:time==="dusk"?0xa397a9:time==="sunset"?0xcfab96:high?0xb8ac9e:0xd6d8c8});
      material.onBeforeCompile=shader=>{
        shader.vertexShader="attribute vec3 rootPoint;\nattribute vec2 plantSize;\n"+shader.vertexShader.replace("#include <begin_vertex>",
          "vec3 across=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vec3 transformed=rootPoint+across*position.x*plantSize.x+vec3(0.,(position.y+.5)*plantSize.y,0.);");
      };
      const plants=new T.Mesh(geo,material);plants.frustumCulled=false;scene.add(plants);ready();
    };
    if(name==="fir")queueMicrotask(()=>{if(!isDisposed())place(rcLakesideFir());});
    else {
      const img=new Image();img.onload=()=>place(img);img.src="images/scout/props/"+name+".webp";
    }
  });
}

/* The same continuous stone seam can be followed from a terrace over its
   lip. Sample in world space so the drawing survives corners and camera cuts. */
function rcGroundGrain(T){
  let seed=7193;
  const pixels=new Uint8Array(128*128);
  for(let i=0;i<pixels.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    pixels[i]=seed>>>24;
  }
  const map=new T.DataTexture(pixels,128,128,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
function rcTerrainFinish(material,map,slug,vista,bank){
  const previous=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey();
  const cliff=slug==="vento" || slug==="caldera" || slug==="ringrosso";
  const water=slug==="mistlake" || slug==="lumina";
  material.customProgramCacheKey=()=>key+"-soil-"+slug+"-"+vista+"-"+bank;
  material.onBeforeCompile=shader=>{
    previous(shader);shader.uniforms.rockGrain={value:map};
    shader.vertexShader="varying vec3 soilSite;\n"+shader.vertexShader.replace("#include <project_vertex>",
      "#include <project_vertex>\nsoilSite=(modelMatrix*vec4(transformed,1.)).xyz;");
    shader.fragmentShader="varying vec3 soilSite; uniform sampler2D rockGrain;\n"+shader.fragmentShader.replace("#include <map_fragment>",`
      #include <map_fragment>
      vec2 site=soilSite.xz+soilSite.y*vec2(.21,.68);
      float bed=texture2D(rockGrain,site*.0013).r;
      float chips=texture2D(rockGrain,site*.0181).r;
      float sand=texture2D(rockGrain,site*.108).r;
      float seam=texture2D(rockGrain,vec2(site.x*.0016+site.y*.0008,soilSite.y*.007+bed*.023+chips*.002)).r*2.-1.;
      float ledge=smoothstep(.38,.93,seam);
      ${bank && cliff?`float strata=.71+.38*bed+.13*ledge+.12*chips;
        diffuseColor.rgb*=strata*mix(vec3(.83,.89,1.02),vec3(1.22,1.04,.87),ledge);
        diffuseColor.rgb+=vec3(.012,.009,.006)*smoothstep(.72,.98,seam)*chips;`:
        water?`float wet=smoothstep(.18,.78,bed+.18*chips);
        diffuseColor.rgb*=mix(vec3(.72,.84,.95),vec3(1.06,1.05,.97),wet);
        diffuseColor.rgb+=vec3(.015,.027,.037)*(1.-wet)*smoothstep(.48,.83,sand);`:
        `diffuseColor.rgb*=mix(vec3(.78,.81,.86),vec3(1.12,1.09,1.02),bed)*(.87+.25*chips);
        diffuseColor.rgb+=vec3(.025,.023,.016)*smoothstep(.63,.92,sand)*chips;`}
    `);
  };
}
