// =============================================================================
// dex_dragon_3d.js — 竜図鑑「立体で見る」（2026-12-08・表示のみ・数値非干渉）
// =============================================================================
// ★レースの追いかけカメラ（js/race_chase_camera.js）が竜を立体にしている手順を、そのまま一頭ぶん使う。
//   レース側のファイルには手を入れない（壊すとレース中継が止まるため）。下の createDragon は
//   race_chase_camera.js の createDragon の写し（2026-12-08 時点）。レース側を直したら、ここも写し直す。
//   周りの道具（three.js・頭・脚・翼の付け根）は rcLoadChaseRuntime() で読み込むレースと同じもの。
// 使い方：dexShow3D(dragon) … 全画面の窓で、指でなぞると回る／放っておくとゆっくり回る。
// =============================================================================
function dexShow3D(dr) {
  if (!dr) return;
  const ov = document.createElement("div"); ov.className = "dx3-ov";
  ov.innerHTML = `<div class="dx3-stage"><canvas class="dx3-cv"></canvas><div class="dx3-load">立体を組み立てています…</div></div>` +
    `<div class="dx3-cap"><b>${dr.name}</b><small>指でなぞると回せます</small></div><button class="dx3-x" aria-label="とじる">とじる</button>`;
  document.body.appendChild(ov);
  let alive = true, stop = null;
  const close = () => { alive = false; try { stop && stop(); } catch (e) {} ov.remove(); };
  ov.querySelector(".dx3-x").onclick = close;
  const fail = (msg) => { const l = ov.querySelector(".dx3-load"); if (l) l.textContent = msg || "この端末では立体を出せませんでした。"; };
  if (typeof rcLoadChaseRuntime !== "function" || typeof _rcDragonRigV2 !== "function") { fail(); return; }
  rcLoadChaseRuntime().then(() => new Promise((res, rej) => {
    let n = 0;
    const tick = () => { if (!alive) return rej(); const e = _rcDragonRigV2(dr.id); if (e && e.ok) return res(e.rig); if (e && e.bad) return rej(); if (++n > 80) return rej(); setTimeout(tick, 100); };
    tick();
  })).then(rig => { if (alive) stop = _dex3dRun(ov, dr, rig, fail); }).catch(() => { if (alive) fail(); });
}

// 図鑑と絵地図で同じ立体の竜を使う。レース用のカメラと描画状態は所有しない。
function _dexFlap(m,phase,amp){
      const { bands, coords } = m.wings[0];
      for (let band = 0; band < bands.length; band++) {
        const tt = band / (bands.length - 1), wrist = tt * tt * (3 - 2 * tt), wave = phase - .86 * wrist;
        const swing = wave + .30 * (1 - Math.sin(wave)), recovery = (1 + Math.cos(swing)) * .5;
        const stroke = amp * (.68 * Math.sin(swing) + .20 * wrist * Math.sin(swing - .92));
        const flap = .16 + Math.atan(stroke * (.70 + .42 * wrist)), sin = Math.sin(flap), cos = Math.cos(flap);
        const fold = 1 - amp * .22 * wrist * recovery, incidence = .36 + .17 * (1 - recovery) - .045 * tt;
        for (const { geo, side } of m.wings) {
          const attr = geo.attributes.position;
          for (const i of bands[band]) {
            const [chord, span] = coords[i], reach = span * 1.15 * fold;
            const camber = .18 * amp * Math.max(0, reach) * (1 - tt) * (1 - recovery);
            attr.setXYZ(i, chord - .21 * recovery * amp * span * wrist, reach * sin + camber + chord * incidence, side * reach * cos);
          }
        }
      }
      for (const { geo } of m.wings) geo.attributes.position.needsUpdate = true;
}
function _dexDragonModel(T,scene,textures,dragon,liveRig,closed) {
  function mesh(parent, geo, mat, x = 0, y = 0, z = 0) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; }
  function texture(canvas) { const tex = new T.CanvasTexture(canvas); tex.colorSpace = T.SRGBColorSpace; textures.push(tex); return tex; }
  function imageMaterial(map) { return new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: .22 }); }
  const shadowStamp = document.createElement("canvas"); shadowStamp.width = shadowStamp.height = 64;
  { const pen = shadowStamp.getContext("2d"), blur = pen.createRadialGradient(32, 32, 2, 32, 32, 32);
    blur.addColorStop(0, "rgba(20,12,8,.5)"); blur.addColorStop(.58, "rgba(20,12,8,.26)"); blur.addColorStop(1, "rgba(20,12,8,0)"); pen.fillStyle = blur; pen.fillRect(0, 0, 64, 64); }
  const shadows = new T.MeshBasicMaterial({ map: texture(shadowStamp), transparent: true, depthWrite: false });
  // レースの進行（flight）の代わり：歩幅を受け取るだけ・息の色は琥珀
  const flight = { setStride() {}, beat() { return { tint: "amber" }; }, start: 0 };
  const portraits = (typeof rcLoadRaceFronts === "function") ? rcLoadRaceFronts([dragon]) : new Map();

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
    const legRig=rcChaseLegs(T,dr.id,body,canvas,rect,b,k,texture,!!wing);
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
        if(closed())return;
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
  return createDragon(dragon,liveRig);
}

function _dex3dRun(ov, dr, rig, fail) {
  const T = window.THREE; if (!T) { fail(); return null; }
  const cv = ov.querySelector(".dx3-cv");
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { fail(); return null; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 200);
  scene.add(new T.HemisphereLight(0xfff0d6, 0x8a8478, 2.2));
  const sun = new T.DirectionalLight(0xffe4be, 1.6); sun.position.set(-20, 40, 25); scene.add(sun);
  const textures = [];
  let disposed=false;
  function texture(canvas) { const tex = new T.CanvasTexture(canvas); tex.colorSpace = T.SRGBColorSpace; textures.push(tex); return tex; }
  let m;
  try { m = _dexDragonModel(T,scene,textures,dr,rig,()=>disposed); } catch (e) { try { console.warn("dex3d", e); } catch (_) {} fail(); return null; }
  const ld = ov.querySelector(".dx3-load"); if (ld) ld.remove();
  // 竜の大きさに合わせて、カメラの距離と注視点を決める
  const winged = m.wings.length > 0;
  if (winged) m.body.position.y = 1.2;
  // 翼のない竜は脚で立たせる（レースと同じ式：足の裏の高さぶん胴を下げる）
  const _stand = (g) => { try { const sole = rcPoseChaseLegs(m.legRig, g, 0, false, 0, { glide: 0, kick: 0 }); m.body.position.y = .032 - sole; } catch (e) {} };
  // 翼のない竜は脚で立たせ、台座の上に少し浮かせる
  if (!winged && m.legRig && typeof rcPoseChaseLegs === "function") { _stand(0); m.body.position.y += .9; }
  // 台座：飾り棚のように、光る輪の上に浮かせて見せる（翼のない竜も同じ）。床の影は使わない。
  m.shadow.visible = false; if (m.footShadows) m.footShadows.visible = false;
  const box = new T.Box3().setFromObject(m.body), size = new T.Vector3(), mid = new T.Vector3();
  box.getSize(size); box.getCenter(mid);
  const _pr = Math.max(size.x, size.z) * .36;   // 台座の大きさ＝竜の長さに合わせる
  const ringMat = new T.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false });
  const ring = new T.Mesh(new T.RingGeometry(_pr * .94, _pr, 64), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.set(mid.x, .02, mid.z); m.group.add(ring);
  const glowC = document.createElement("canvas"); glowC.width = glowC.height = 64;
  { const g = glowC.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,210,150,.55)"); r.addColorStop(1, "rgba(255,210,150,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const disc = new T.Mesh(new T.CircleGeometry(_pr, 48), new T.MeshBasicMaterial({ map: texture(glowC), transparent: true, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.set(mid.x, .01, mid.z); m.group.add(disc);
  const radius = Math.max(size.x, size.y * 1.4, size.z) * 2.25 + 2;   // 翼を広げた幅と尾の先まで枠に収まる距離
  let yaw = 0.55, pitch = 0.16, vel = 0.0035, dragging = false, lx = 0, ly = 0, lastTouch = 0;
  const st = ov.querySelector(".dx3-stage");
  st.addEventListener("pointerdown", e => { dragging = true; lx = e.clientX; ly = e.clientY; vel = 0; try { st.setPointerCapture(e.pointerId); } catch (_) {} });
  st.addEventListener("pointermove", e => { if (!dragging) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    yaw -= dx * .011; pitch = Math.max(-.1, Math.min(.75, pitch + dy * .006)); vel = -dx * .0006; lastTouch = performance.now(); });
  const up = () => { dragging = false; }; st.addEventListener("pointerup", up); st.addEventListener("pointercancel", up);
  const resize = () => { const r = st.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); };
  resize(); window.addEventListener("resize", resize);
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const offset = new T.Vector3();
  let raf = 0; const t0 = performance.now();
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000;
    if (!dragging) { if (now - lastTouch > 2500 && !reduce) vel += (0.0035 - vel) * .02; yaw += vel; }
    camera.position.set(mid.x + Math.sin(yaw) * Math.cos(pitch) * radius, mid.y + Math.sin(pitch) * radius, mid.z + Math.cos(yaw) * Math.cos(pitch) * radius);
    camera.lookAt(mid);
    // 息・尾・羽ばたき（ゆっくりの待機。レースの式を穏やかな値で）
    m.lungs.value = reduce ? .3 : .5 + .5 * Math.sin(t * 1.6);
    m.tailPhase.value = reduce ? 0 : t * 1.3;
    if (winged) {
      const phase = reduce ? 1.2 : t * 2.4, amp = .55;
      _dexFlap(m,phase,amp);
      m.body.position.y = 1.2 + (reduce ? 0 : .12 * Math.sin(phase));
    } else if (m.legRig && typeof rcPoseChaseLegs === "function") {
      _stand(0); m.body.position.y += .9 + (reduce ? 0 : .08 * Math.sin(t * 1.4));   // 立ち姿のまま台座の上にふわり（歩かせると足が地面をすべって見えるため）
    }
    // 正面の顔と横顔の切り替え（レースと同じ判定）
    if (m.face && m.face.userData.mix) {
      offset.subVectors(camera.position, m.group.position);
      const cosine = offset.x / Math.max(.001, Math.hypot(offset.x, offset.z));
      rcAimFace(m.face, cosine, offset.z);
    }
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf); disposed = true; window.removeEventListener("resize", resize);
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(x => x.dispose()); } });
    textures.forEach(x => x.dispose()); renderer.dispose();
  };
}
if (typeof window !== "undefined") window.dexShow3D = dexShow3D;
