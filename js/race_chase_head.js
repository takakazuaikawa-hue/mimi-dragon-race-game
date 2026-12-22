/* Pupil centres measured in the racing body and frontal portrait (left eye).
   Both orthographic projections address the same opaque skull surface. */
const RC_CHASE_EYES={
  akane:[.845,.36,.325,.58],
  arashi:[.845,.36,.315,.60],
  banju:[.846,.54,.335,.59],
  baran:[.865,.52,.27,.59],
  benio:[.845,.36,.30,.59],
  chiri:[.854,.49,.344,.65],
  enma:[.694,.395,.30,.48],
  fugaku:[.846,.52,.34,.645],
  gando:[.856,.65,.28,.62],
  gekka:[.858,.57,.34,.73],
  glaze:[.846,.66,.318,.66],
  goka:[.845,.43,.313,.65],
  goro:[.846,.52,.315,.53],
  gozan:[.845,.57,.34,.56],
  guren:[.85,.43,.35,.60],
  hayao:[.845,.36,.33,.63],
  hayate:[.845,.36,.32,.56],
  hibana:[.845,.39,.33,.60],
  kabe:[.83,.48,.335,.53],
  kazemaru:[.845,.36,.305,.55],
  kirari:[.871,.40,.34,.67],
  kogane:[.845,.37,.35,.62],
  konron:[.845,.56,.31,.61],
  miruka:[.858,.684,.317,.663],
  momu:[.855,.38,.31,.64],
  murasame:[.864,.54,.33,.71],
  nagi:[.845,.365,.31,.58],
  phenix:[.89,.79,.368,.75],
  poro:[.793,.466,.295,.64],
  raijin:[.845,.38,.365,.62],
  raika:[.845,.46,.33,.695],
  raiou:[.85,.43,.35,.645],
  reppu:[.865,.37,.335,.62],
  rosso:[.859,.36,.315,.63],
  rubel:[.88,.56,.29,.595],
  sazare:[.86,.43,.33,.645],
  senpu:[.88,.415,.35,.67],
  seram:[.865,.29,.28,.58],
  shakunetsu:[.85,.41,.345,.64],
  shio:[.845,.365,.32,.61],
  shirahae:[.896,.535,.365,.755],
  sora:[.845,.37,.33,.625],
  souten:[.845,.50,.365,.69],
  stella:[.845,.385,.315,.63],
  susu:[.845,.355,.33,.62],
  taiga:[.80,.635,.30,.565],
  tenku:[.845,.365,.32,.665],
  tsumuji:[.858,.43,.325,.655],
  yoi:[.877,.515,.358,.765],
  yomi:[.889,.455,.377,.73],
  yugiri:[.86,.38,.34,.67],
  yumeji:[.858,.55,.36,.705]
};

// The paired horns or antlers in these portraits have open sky between them.
// Feather fans, rock armour and the painted flame crests use their own outlines.
const RC_CHASE_SPLIT_CROWNS=new Set([
  "akane","arashi","benio","chiri","gekka","glaze","hayao",
  "hayate","hibana","kazemaru","kirari","kogane","murasame","nagi",
  "raijin","raika","raiou","reppu","rosso","sazare","senpu",
  "seram","shio","shirahae","sora","stella","susu","tenku",
  "tsumuji","yoi","yomi","yugiri","yumeji"
]);

// Poro's bow hangs below the chin and its two curved horns rise from separate
// temples. Keep those pieces outside the cheek's side-to-front projection.
function rcPoroProfileTrim(T, body, canvas, rect, b, k){
  const ox=rect.x-b.x,oy=rect.y-b.y,ctx=canvas.getContext("2d");
  const layer=ctx.getImageData(ox,oy,rect.w,rect.h),d=layer.data;
  for(let y=0;y<rect.h;y++)for(let x=0;x<rect.w;x++){
    const i=4*(y*rect.w+x),u=x/rect.w,v=y/rect.h;
    const horn=v<.39 && u>.39 && u<.80 && d[i]>d[i+2]*1.04;
    const silk=u>.48 && u<.88 && v>.58 && v<.90 && d[i]>1.32*d[i+2] && d[i]>1.25*d[i+1];
    if(horn || silk)d[i+3]=0;
  }
  ctx.putImageData(layer,ox,oy);
  // Two gathered silk loops, a pinched knot and two short notched ends.
  const ribbon=new T.Group();body.add(ribbon);
  ribbon.rotation.y=.44;
  ribbon.position.set((ox+.665*rect.w-b.w/2)*k,(b.h-oy-.716*rect.h)*k,0);
  const material=new T.MeshStandardMaterial({color:0xab2826,roughness:.56,side:T.DoubleSide});
  const points=[],indices=[];
  function strip(rows,cols,sample){
    const start=points.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      points.push(...sample(i/cols,j/rows));
      if(i && j){const p=start+j*(cols+1)+i;indices.push(p-cols-2,p-1,p,p-cols-2,p,p-cols-1);}
    }
  }
  for(const sign of [-1,1]){
    strip(5,20,(u,v)=>{
      const lobe=Math.sin(Math.PI*u),fold=Math.sin(2*Math.PI*u);
      return [.20*fold-.14*lobe,(v-.5)*(.11+.32*lobe)+.13*lobe,sign*(.055+.49*lobe)];
    });
    strip(8,4,(u,v)=>[.028+.13*v-.11*v*v+.04*Math.sin(Math.PI*u),
      -.04-.34*v+.075*v*Math.max(0,1-2*Math.abs(u-.5)),sign*(.025+.16*v+.12*u)]);
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geo.setIndex(indices);geo.computeVertexNormals();ribbon.add(new T.Mesh(geo,material));
  const knot=new T.Mesh(new T.SphereGeometry(.125,12,8),material);
  knot.position.x=.035;knot.scale.set(.85,1,.83);ribbon.add(knot);
}

function rcPoroCrown(T,head,img,rect,b,k,texture){
  const clean=document.createElement("canvas");clean.width=img.width;clean.height=img.height;
  const ctx=clean.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,img.width,img.height),rgba=pixels.data;
  const hornRows=[];
  for(let y=0;y<img.height*.37;y++)for(let x=0;x<img.width;x++){
    const i=4*(y*img.width+x);
    if(rgba[i+3]>60 && rgba[i]>1.08*rgba[i+2] && rgba[i]>1.04*rgba[i+1]){
      if(x<img.width*.43){
        const run=hornRows[y]||(hornRows[y]=[x,x,x,x]);
        if(x>run[3]+2)run[2]=x;
        run[3]=x;if(run[3]-run[2]>run[1]-run[0]){run[0]=run[2];run[1]=run[3];}
      }
      rgba[i+3]=0;
    }
  }
  ctx.putImageData(pixels,0,0);
  // A horn bud tapers up and back from inside each temple. Round the end by
  // bringing the rings to a tiny cap; fine bands follow the curved surface.
  const pos=[],uv=[],indices=[],steps=16,rings=14;
  const width=rect.h*k*.68*img.width/img.height;
  for(const side of [-1,1]){
    const start=pos.length/3;
    for(let j=0;j<=rings;j++){
      const t=j/rings,r=.084*rect.h*k*Math.pow(1-t,.63)*(1+.028*Math.cos(t*22));
      const row=Math.round(img.height*(.30-.272*t));
      const [left,right]=hornRows[row] || [img.width*.10,img.width*.19];
      for(let i=0;i<=steps;i++){
        const a=i/steps*2*Math.PI;
        pos.push((rect.x-b.x+(.621-.122*t)*rect.w-b.w/2)*k+r*Math.cos(a),
          (b.h-rect.y+b.y-(.317-.295*t)*rect.h)*k,
          side*(width*(.215+.09*t-.029*t*t)+r*Math.sin(a)));
        const u=(left+(right-left)*(.5+.44*Math.cos(a)))/img.width;
        uv.push(side<0?1-u:u,1-row/img.height);
        if(i && j){const p=start+j*(steps+1)+i;indices.push(p-steps-2,p-1,p,p-steps-2,p,p-steps-1);}
      }
    }
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
  const keratin=new T.MeshBasicMaterial({map:texture(img),side:T.DoubleSide});
  keratin.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>",[
      "vec4 horn=texture2D(map,vMapUv); vec3 plain=vec3(.235,.120,.085)*(.75+.5*vMapUv.y);",
      "float brown=smoothstep(1.,1.12,horn.r/max(.001,horn.b))*smoothstep(.85,1.,horn.a)*(1.-smoothstep(.42,.62,horn.r));",
      "diffuseColor.rgb*=mix(plain,horn.rgb,brown);"
    ].join("\n"));
  };
  head.add(new T.Mesh(g,keratin));
  return clean;
}

// Register Poro's short muzzle and broad forehead on a closed skull. The
// two camera projections share the eye line; neither silhouette cuts holes
// in the cheek when the camera crosses a temple.
function rcPoroHead(T,body,img,rect,b,k,flank,texture){
  const neck=new T.Group();body.add(neck);
  const front=rcPoroCrown(T,neck,img,rect,b,k,texture);
  // Side height, back, nose, frontal half-width and frontal V, in the original side and front artwork.
  const profile=[
    [0.08,0.745,0.753,0.025,0.083],
    [0.122,0.686,0.811,0.17,0.16],
    [0.175,0.619,0.85,0.27,0.23],
    [0.235,0.562,0.886,0.35,0.31],
    [0.32,0.521,0.925,0.42,0.41],
    [0.403,0.5,0.947,0.465,0.53],
    [0.466,0.492,0.955,0.475,0.64],
    [0.53,0.512,0.966,0.47,0.706],
    [0.584,0.537,0.985,0.452,0.777],
    [0.625,0.567,0.994,0.417,0.83],
    [0.665,0.624,0.968,0.356,0.9],
    [0.7,0.71,0.925,0.23,0.968],
    [0.715,0.79,0.874,0.078,0.992],
    [0.718,0.826,0.854,0.015,0.998]
  ];
  const positions=[],temple=[],sideUV=[],frontUV=[],indices=[];
  const steps=56,bands=40,width=rect.h*k*.68*img.width/img.height;
  for(let j=0;j<=bands;j++){
    const t=j/bands*(profile.length-1),lo=Math.min(profile.length-2,Math.floor(t));
    const [y,back,nose,span,v]=profile[lo].map((n,i)=>T.MathUtils.lerp(n,profile[lo+1][i],t-lo));
    for(let i=0;i<=steps;i++){
      const a=2*Math.PI*i/steps,forward=Math.cos(a),side=Math.sin(a);
      const templeX=back+.30*(nose-back);
      const u=forward>=0 ? nose-(nose-templeX)*Math.pow(Math.abs(side),.98) :
        back+(templeX-back)*(1+forward);
      const z=side*width*span;
      positions.push((rect.x-b.x+u*rect.w-b.w/2)*k,(b.h-rect.y+b.y-y*rect.h)*k,z);
      // Wrap one portrait around the muzzle. The side painting joins it
      // behind the eyes, so a turn can never expose a second pair of pupils.
      const bearing=Math.acos(T.MathUtils.clamp(forward,-1,1));
      temple.push(T.MathUtils.smoothstep(bearing,.79,1.46));
      sideUV.push((rect.x-b.x+u*rect.w)/b.w,1-(rect.y-b.y+y*rect.h)/b.h);
      frontUV.push(.5-side*span,1-v);
      if(i && j){const q=positions.length/3-1;indices.push(q-steps-2,q-1,q,q-steps-2,q,q-steps-1);}
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(frontUV,2));
  geometry.setAttribute("profileUv",new T.Float32BufferAttribute(sideUV,2));
  geometry.setAttribute("temple",new T.Float32BufferAttribute(temple,1));geometry.setIndex(indices);
  const mix={value:0},material=new T.MeshBasicMaterial({map:texture(front),side:T.DoubleSide});
  material.onBeforeCompile=s=>{
    s.uniforms.profileMap={value:flank.map};s.uniforms.frontTurn=mix;
    s.vertexShader="attribute vec2 profileUv; attribute float temple; varying float atTemple; varying vec2 sideUv;\n"+s.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\nsideUv=profileUv;atTemple=temple;");
    s.fragmentShader="uniform sampler2D profileMap; uniform float frontTurn; varying float atTemple; varying vec2 sideUv;\n"+s.fragmentShader.replace("#include <map_fragment>",[
      "vec4 side=texture2D(profileMap,sideUv), front=texture2D(map,vMapUv);",
      "vec3 skin=vec3(.285,.120,.39);",
      "vec3 cheek=mix(skin,side.rgb,side.a);",
      "diffuseColor.rgb*=mix(cheek,mix(skin,front.rgb,front.a),smoothstep(.40,.77,frontTurn)*(1.-atTemple));"
    ].join("\n"));
  };
  // Hide the painted side head only after the portrait is ready.
  const configure=flank.onBeforeCompile;
  flank.onBeforeCompile=function(s,renderer){
    configure.call(this,s,renderer);
    s.uniforms.poroRect={value:new T.Vector4((rect.x-b.x)/b.w,(rect.y-b.y)/b.h,rect.w/b.w,rect.h/b.h)};
    s.fragmentShader="uniform vec4 poroRect;\n"+s.fragmentShader.replace("#include <alphatest_fragment>",
      "vec2 p=(vec2(vMapUv.x,1.-vMapUv.y)-poroRect.xy)/poroRect.zw; if(p.y<.722 && p.x>mix(.405,.59,smoothstep(.25,.70,p.y)))discard;\n#include <alphatest_fragment>");
  };
  flank.needsUpdate=true;
  const face=new T.Mesh(geometry,material);neck.add(face);
  neck.position.set((rect.x-b.x+.56*rect.w-b.w/2)*k,(b.h-rect.y+b.y-.55*rect.h)*k,0);
  for(const part of neck.children)part.position.sub(neck.position);
  face.userData.neck=neck;face.userData.mix=mix;
  face.userData.profileMuzzle={u:.994,v:.625};
  face.userData.nares=[2,steps-2].map(i=>({pos:new T.Vector3().fromBufferAttribute(geometry.attributes.position,Math.round(9*bands/(profile.length-1))*(steps+1)+i),turn:new T.Vector3()}));
  return face;
}

// The two painted reliefs meet along the spine and the belly, but the art ends
// before their depth reaches zero, which leaves a slit open to the sky. Close
// every opaque run of every column from the near relief across to the far one.
function rcSealRelief(T,body,mat,alpha,depth,nx,ny,width,height,tailWeight,tailY){
  const pos=[],uv=[],weight=[],idx=[],columns=[];
  for(let x=0;x<=nx;x++){
    const spans=[];
    for(let y=0;y<=ny;){
      if(alpha[4*(y*(nx+1)+x)+3]<50){y++;continue;}
      const from=y;while(y<=ny && alpha[4*(y*(nx+1)+x)+3]>=50)y++;
      const rim=[],mean=[0,0,0];
      for(let row=from;row<y;row++)for(let c=0;c<3;c++)mean[c]+=alpha[4*(row*(nx+1)+x)+c]/(y-from);
      // Colour comes from inside the outline, past the painted rim light: of
      // the first few rows, the one closest to the hide as a whole.
      const paintFrom=(row,step)=>{
        let best=row,least=Infinity;
        for(let n=1;n<=5 && n<=(y-1-from)*.5;n++){
          const i=4*((row+n*step)*(nx+1)+x),off=Math.hypot(...mean.map((m,c)=>m-alpha[i+c]))+n*3;
          if(alpha[i+3]>200 && off<least){least=off;best=row+n*step;}
        }
        return best;
      };
      for(const [row,paint] of [[from,paintFrom(from,1)],[y-1,paintFrom(y-1,-1)]]){
        const i=row*(nx+1)+x;
        rim.push(pos.length/3);
        for(const side of [-1,1]){
          pos.push((x/nx-.5)*width,(1-row/ny)*height+tailY[i],side*depth[i]);
          uv.push(x/nx,1-paint/ny);weight.push(tailWeight[i]);
        }
      }
      spans.push({from,to:y-1,rim});
    }
    columns.push(spans);
  }
  const quad=(a,b)=>idx.push(a,b,a+1,b,b+1,a+1);
  columns.forEach((spans,x)=>{
    for(const span of spans){
      for(const next of columns[x+1]||[])if(next.from<=span.to+1 && next.to>=span.from-1){
        quad(span.rim[0],next.rim[0]);quad(span.rim[1],next.rim[1]);
      }
      // Where the neighbouring column is shorter or absent, wall off the step.
      for(const step of [-1,1]){
        const beside=columns[x+step]||[];let last=-1;
        for(let row=span.from;row<=span.to;row++){
          const open=!beside.some(s=>s.from<row && s.to>row);
          if(!open && last<0)continue;
          const i=row*(nx+1)+x,at=pos.length/3;
          for(const side of [-1,1]){
            pos.push((x/nx-.5)*width,(1-row/ny)*height+tailY[i],side*depth[i]);
            uv.push(Math.max(0,Math.min(1,(x-step*1.4)/nx)),1-(row+(row-span.from<span.to-row?1:-1)*Math.min(1,(span.to-span.from)*.3))/ny);weight.push(tailWeight[i]);
          }
          if(last>=0)quad(last,at);
          last=open?at:-1;
        }
      }
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("normal",new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setAttribute("tailWeight",new T.Float32BufferAttribute(weight,1));geo.setIndex(idx);
  const seal=new T.Mesh(geo,mat);seal.userData.seal=true;body.add(seal);return seal;
}

// Aim the head for the lens. cosine: lens against the direction of travel;
// side: which flank it stands on. The profile and the portrait both read well,
// but halfway between them the muzzle shears. So the dragon turns its neck a
// little: away up to 45 degrees, then towards the lens, and passes the
// in-between quickly, the way an animal glances at something beside the track.
function rcAimFace(face,cosine,side){
  const data=face?.userData;
  if(!data?.mix)return;
  const ease=(v,a,b)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u);};
  if(!data.glance){data.mix.value=ease(cosine,.44,.94);return;}
  const seen=Math.asin(Math.max(-1,Math.min(1,cosine)))*180/Math.PI;
  const shown=seen<=26||seen>=74?seen:
    seen<42?26+(seen-26)*.25:seen<50?30+36*ease(seen,42,50):66+(seen-50)*(8/24);
  data.glance.value=(side<0?-1:1)*(shown-seen)*Math.PI/180;
  data.mix.value=ease(shown,30,64);
}
// Carry a point on the resting head along with that turn of the neck.
function rcGlancePoint(face,point){
  const data=face.userData;
  if(!data.glance)return point;
  const [root,reach]=data.nape,u=Math.max(0,Math.min(1,(point.x-root)/reach));
  const a=data.glance.value*u*u*(3-2*u),x=point.x-root,z=point.z;
  point.x=root+x*Math.cos(a)-z*Math.sin(a);point.z=x*Math.sin(a)+z*Math.cos(a);
  return point;
}

function rcChaseHead(T,id,body,img,canvas,rect,b,k,depth,nx,ny,flank,texture){
  if(id==="poro")return rcPoroHead(T,body,img,rect,b,k,flank,texture);
  const rubel=id==="rubel";
  const [eyeX,eyeY,leftEye,eyeV]=RC_CHASE_EYES[id];
  const [,cy,relativeHeight,noseV]=RC_FRONT_HEADS[id];
  const miruka=id==="miruka";
  const cut=miruka?.581:eyeX-.215;
  const resolution=192;
  function mask(source,x,y,w,h){
    const tile=document.createElement("canvas");tile.width=tile.height=resolution;
    const ctx=tile.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(source,x,y,w,h,0,0,resolution,resolution);
    return ctx.getImageData(0,0,resolution,resolution).data;
  }
  const side=mask(canvas,rect.x-b.x,rect.y-b.y,rect.w,rect.h);
  const front=mask(img,0,0,img.width,img.height);
  const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
  const row=y=>clamp(Math.round(y*(resolution-1)),0,resolution-1);
  const ends=[],widths=[];
  for(let j=0;j<resolution;j++){
    let end=cut,half=0;
    for(let x=0;x<resolution;x++){
      const index=4*(j*resolution+x)+3,u=x/(resolution-1);
      if(side[index]>75 && u>cut)end=u;
      if(front[index]>65)half=Math.max(half,Math.abs(u-.5));
    }
    if(miruka){
      // Exclude both horns and the pointed ears from the skull silhouette.
      // In particular the first ear pixel must not widen an entire brow ring.
      const v=j/(resolution-1);
      half=Math.min(half,Math.max(.005,1.5*(v-.245)),.20+.145*T.MathUtils.smoothstep(v,.36,.71));
    }
    ends.push(end);widths.push(Math.max(.004,half));
  }
  // The tips of Rubel's swept horns reach the top of the side cutout.
  const top=miruka ? .348 : rubel ? 0 : Math.min(eyeY-.055,Math.max(0,cy-relativeHeight*.5));
  let bottom=eyeY;
  for(let j=row(eyeY);j<resolution;j++)if(ends[j]>eyeX-.045)bottom=j/(resolution-1);
  bottom=clamp(bottom,eyeY+.08,1);
  let noseY=eyeY+(bottom-eyeY)*.55,best=-Infinity;
  for(let j=row(eyeY+.01);j<=row(bottom-.01);j++){
    const v=j/(resolution-1),score=ends[j]-.07*Math.abs((v-eyeY)/(bottom-eyeY)-.55);
    if(score>best){best=score;noseY=v;}
  }
  noseY=clamp(noseY,eyeY+.006,bottom-.006);
  const bridge=rubel ? eyeX-.08 : cut+.034;
  const endEye=Math.max(eyeX+.004,ends[row(eyeY)]);
  const qEye=clamp((.5-leftEye)/widths[row(eyeV)],.10,.96);
  let frontHeight=relativeHeight;
  const portraitAspect=img.width/img.height;
  if(miruka){
    // Her tall horns and flared ears make the head crop much larger than
    // the skull. Fit those ears to the racing rib cage; keep the eye line
    // and the profile from chin to horn tip registered to the original art.
    const first=Math.ceil((rect.x+.20*rect.w-b.x)*nx/b.w);
    const last=Math.floor((rect.x+.48*rect.w-b.x)*nx/b.w);
    let ribRadius=0;
    for(let y=0;y<=ny;y++)for(let x=first;x<=last;x++){
      ribRadius=Math.max(ribRadius,depth[y*(nx+1)+x]);
    }
    if(ribRadius>0)frontHeight=Math.min(relativeHeight,2*1.45*ribRadius/(rect.h*k*portraitAspect));
  }
  const width=rect.h*k*frontHeight*portraitAspect;
  const pos=[],turnPose=[],uv=[],sideUV=[],rim=[],cheek=[],idx=[],rings=48,steps=40,cols=steps+3;
  // Profile outline behind the brow, cheek and chin in Miruka's painting.
  const cheekOutline=[[.348,.846],[.42,.807],[.50,.732],[.57,.659],[.67,.645],[.72,.67],[.77,.745],[.82,.811],[.86,.873],[.90,.954]];
  function rearOfCheek(y){
    const i=cheekOutline.findIndex(p=>p[0]>=y);
    if(i<=0)return cheekOutline[i<0?cheekOutline.length-1:0][1];
    const [a,x]=cheekOutline[i-1],[b,z]=cheekOutline[i];return lerp(x,z,(y-a)/(b-a));
  }
  const eyeJoin=miruka?rearOfCheek(eyeY)+.018:bridge;
  const exponent=clamp(Math.log(clamp((endEye-eyeX)/(endEye-eyeJoin),.008,.98))/Math.log(qEye),.35,7);
  const crownV=miruka?.246:0;
  const crownRows=RC_CHASE_SPLIT_CROWNS.has(id) ? Math.floor((eyeV-.065)*rings) : 0;
  for(let j=0;j<=rings;j++){
    const v=lerp(crownV,1,j/rings);
    const y=v<eyeV?lerp(top,eyeY,(v-crownV)/(eyeV-crownV)):v<noseV?lerp(eyeY,noseY,(v-eyeV)/(noseV-eyeV)):lerp(noseY,bottom,(v-noseV)/(1-noseV));
    const end=ends[row(y)],extent=widths[row(v)];
    const back=miruka?Math.min(end,rearOfCheek(y)):cut;
    const join=miruka?Math.min(end,back+.018):Math.min(bridge,end);
    // Both cheeks use the same profile eye throughout the turn. The portrait
    // supplies the bridge and crown without painting a second iris over it.
    const eyeBand=rubel ? T.MathUtils.smoothstep(v,.38,.49)*(1-T.MathUtils.smoothstep(v,.71,.84)) : 0;
    for(let i=-1;i<=steps+1;i++){
      const skirt=i<0||i>steps;
      const q=Math.sin((clamp(i/steps,0,1)-.5)*Math.PI);
      const x=skirt?back:end-(end-join)*Math.pow(Math.abs(q),exponent);
      const sx=(rect.x-b.x+x*rect.w)/b.w,sy=(rect.y-b.y+y*rect.h)/b.h;
      const base=depth[clamp(Math.round(sy*ny),0,ny)*(nx+1)+clamp(Math.round(sx*nx),0,nx)];
      // Rubel's long, low neck blends into a deeper cheek. Keep the seam and
      // tip of the nose registered to the side art and the finish line.
      const cheekLift = rubel ? .20 * T.MathUtils.smoothstep(x, cut, eyeX) * (eyeY-y) : 0;
      pos.push((sx-.5)*b.w*k,(1-sy)*b.h*k+cheekLift*rect.h*k,-q*(skirt?base:extent*width));
      // Correct the length foreshortening of the illustrated muzzle on a turn.
      // The neck seam stays fixed. Both views still share one depth surface.
      const muzzle=Math.max(0,1-Math.pow((v-noseV)/.58,2));
      // Keep Rubel's brow and muzzle at their measured profile positions.
      const tipTaper=miruka?Math.min(1,extent/.20):1;
      const faceX=rubel ? x : eyeX+.045+.078*muzzle-.085*q*q*tipTaper;
      const faceY=eyeY+(v-eyeV)*frontHeight-(rubel?.032:0);
      turnPose.push(skirt?0:(faceX-x)*rect.w*k,skirt?0:(y-cheekLift-faceY)*rect.h*k,0);
      uv.push(.5+q*extent,1-v);sideUV.push(sx,1-sy);
      rim.push(skirt ? 1 : miruka && v<.48 ? -1+T.MathUtils.smoothstep(v,.35,.48) : eyeBand && eyeBand*T.MathUtils.smoothstep(Math.abs(q)*extent,.075,.17));
      // Change both sides of a pupil together as the lens passes the cheek.
      const iris=miruka?1-T.MathUtils.smoothstep(Math.hypot((Math.abs(q)*extent-(.5-leftEye))/.115,(v-eyeV)/.12),.68,1):0;
      cheek.push(lerp(Math.abs(q),.78,iris));
      if(j>crownRows && i>0 && i<=steps){const a=pos.length/3-1;idx.push(a-cols-1,a-1,a,a-cols-1,a,a-cols);}
    }
  }
  // Above the brow the same scanline can contain several separate horns.
  // Give every painted interval a rounded front and back. Both paintings
  // then project onto the same volume, including the air between the tips.
  if(crownRows>0){
    function runs(pixels,j,first){
      const spans=[];
      for(let x=first;x<resolution;x++){
        if(pixels[4*(j*resolution+x)+3]<65)continue;
        const start=x;
        while(x+1<resolution && pixels[4*(j*resolution+x+1)+3]>=65)x++;
        if(x>start)spans.push([start/(resolution-1),x/(resolution-1)]);
      }
      return spans;
    }
    const across=64;
    for(let j=0;j<=crownRows;j++){
      const v=j/rings,at=j*cols+1;
      const y=(1-sideUV[at*2+1])*b.h/rect.h-(rect.y-b.y)/rect.h;
      const outline=runs(front,row(v),0);
      const profile=runs(side,row(y),row(cut));
      const extent=widths[row(v)],end=ends[row(y)];
      const join=Math.min(end,bridge);
      const intoBrow=T.MathUtils.smoothstep(j,crownRows-5,crownRows);
      const muzzle=Math.max(0,1-Math.pow((v-noseV)/.58,2));
      const height=j/crownRows;
      for(let i=0;i<=across;i++){
        const u=i/across,q=clamp((u-.5)/extent,-1,1);
        let span=outline[0],nearest=Infinity;
        for(const part of outline){
          const distance=Math.max(part[0]-u,u-part[1],0);
          if(distance<nearest){span=part;nearest=distance;}
        }
        const local=span?clamp((2*u-span[0]-span[1])/(span[1]-span[0]),-1,1):0;
        let back=cut,fore=end;
        if(profile.length){
          // When both profiles split, match each temple to its own swept
          // horn. The longer near horn is further back in the side painting.
          const piece=outline.length>=2 && profile.length>=2
            ? profile[u<.5 ? 0 : profile.length-1] : profile[profile.length-1];
          [back,fore]=piece;
        }
        const radius=.5*(fore-back),round=Math.sqrt(Math.max(0,1-local*local));
        for(let layer=0;layer<2;layer++){
          const lobe=(back+fore)*.5+(layer ? -1 : 1)*radius*round;
          const oldX=layer?cut:end-(end-join)*Math.pow(Math.abs(q),exponent);
          const x=lerp(lobe,oldX,intoBrow);
          const sx=(rect.x-b.x+x*rect.w)/b.w,sy=(rect.y-b.y+y*rect.h)/b.h;
          pos.push((sx-.5)*b.w*k,(1-sy)*b.h*k,(.5-u)*width);
          const faceX=eyeX+.045+.078*muzzle-.085*q*q;
          // Carry each horn forwards from its swept tip to its own temple.
          // The side mask can fork abruptly between rows; its painted outline
          // supplies the profile while this continuous axis carries the turn.
          const spanWidth=span ? span[1]-span[0] : 0;
          const crownAxis=eyeX-.25+.28*height+.055*(.5-u);
          const relief=clamp(spanWidth*rect.h/rect.w*.42,.003,.095);
          const turned=crownAxis+(layer?-1:1)*relief*round;
          const target=lerp(turned,layer ? cut : faceX,intoBrow);
          turnPose.push((target-x)*rect.w*k,
            (y-eyeY-(v-eyeV)*frontHeight)*rect.h*k,0);
          uv.push(u,1-v);sideUV.push(sx,1-sy);cheek.push(Math.abs(q));rim.push(3-.3*intoBrow);
          if(i && j){
            const n=pos.length/3-1,stride=2*(across+1);
            idx.push(n-stride-2,n-2,n,n-stride-2,n,n-stride);
          }
        }
      }
    }
  }
  if(miruka){
    // Close the cheek behind its silhouette, down to the rounded chin. A
    // flat skirt to the neck exposes a cut edge when the snout turns away.
    const rearSteps=20,rearStart=pos.length/3;
    for(let j=0;j<=rings;j++){
      const edge=j*cols+1,at=edge*3,v=1-uv[edge*2+1],extent=pos[at+2];
      const qHeight=T.MathUtils.smoothstep(v,.25,.51)*(1-T.MathUtils.smoothstep(v,.75,1));
      const arc=Math.min(extent*.72,rect.w*k*(.014+.088*qHeight));
      for(let i=0;i<=rearSteps;i++){
        const phi=i*Math.PI/rearSteps,q=Math.cos(phi),sweep=arc*Math.sin(phi);
        pos.push(pos[at]-sweep,pos[at+1],extent*q);
        turnPose.push(turnPose[at]-Math.max(0,turnPose[at])*Math.sin(phi),turnPose[at+1],0);
        const neckX=.64-.23*Math.sin(phi),neckY=.53+.15*(v-crownV)/(1-crownV);
        uv.push((rect.x-b.x+neckX*rect.w)/b.w,1-(rect.y-b.y+neckY*rect.h)/b.h);
        sideUV.push(sideUV[edge*2]-sweep/(b.w*k),sideUV[edge*2+1]);
        // A second neck sample supplies skin behind the brow on oblique
        // views. In profile keep the painted negative space between the horns.
        rim.push(2);cheek.push(1);
        if(j && i){const n=rearStart+j*(rearSteps+1)+i;idx.push(n-rearSteps-2,n-1,n,n-rearSteps-2,n,n-rearSteps-1);}
      }
    }
    // Two disjoint horns share scanlines in both paintings. Loft each one
    // through its own outlines; stretching one cheek ring across both creates
    // a bridge of skin in the gap. The final rings sink beneath the brow.
    // portrait height, left horn edges, profile height, near and far horn edges
    const horn=[
      [.004,.313,.318,.003,.620,.623,.729,.732],
      [.05,.231,.286,.053,.611,.623,.722,.738],
      [.10,.172,.259,.105,.603,.627,.721,.745],
      [.18,.124,.239,.181,.603,.643,.727,.769],
      [.25,.106,.259,.251,.615,.668,.742,.809],
      [.30,.113,.293,.300,.632,.704,.763,.851],
      [.36,.132,.322,.364,.653,.754,.790,.889],
      [.42,.166,.351,.421,.687,.793,.805,.907],
      [.50,.196,.379,.486,.714,.809,.816,.911],
      [.568,.234,.362,.548,.751,.807,.827,.887]
    ];
    const ear=[
      [.392,.004,.012,.480,.626,.635,.646,.652],
      [.421,.006,.073,.507,.631,.677,.657,.691],
      [.458,.014,.156,.537,.649,.712,.677,.728],
      [.506,.032,.220,.572,.676,.745,.699,.764],
      [.550,.064,.235,.598,.699,.761,.718,.780],
      [.584,.095,.242,.610,.708,.772,.729,.785],
      [.597,.039,.247,.621,.654,.771,.676,.789],
      [.635,.083,.254,.644,.686,.786,.708,.796],
      [.695,.178,.264,.697,.752,.794,.760,.808]
    ];
    const around=20;
    for(const sections of [horn,ear])for(const sign of [1,-1]){
      const start=pos.length/3;
      for(let j=0;j<sections.length;j++){
        const [v,left,right,y,near0,near1,far0,far1]=sections[j];
        const lo=sign>0?near0:far0,hi=sign>0?near1:far1;
        for(let i=0;i<=around;i++){
          const a=2*Math.PI*i/around;
          const fx=lerp(left,right,(1+Math.cos(a))*.5);
          const px=lerp(lo,hi,(1+Math.sin(a))*.5);
          const fy=sections===horn && sign>0?y+.012*(1-v/.568):y;
          const sx=(rect.x-b.x+px*rect.w)/b.w,sy=(rect.y-b.y+fy*rect.h)/b.h;
          pos.push((sx-.5)*b.w*k,(1-sy)*b.h*k,sign*(.5-fx)*width);
          const frontY=eyeY+(v-eyeV)*frontHeight;
          const frontX=sections===horn?lerp(.78,.914,T.MathUtils.smoothstep(v,.23,.55)):lerp(.80,.925,T.MathUtils.smoothstep(v,.40,.67));
          turnPose.push((frontX-px)*rect.w*k,(fy-frontY)*rect.h*k,0);
          uv.push(sign>0?fx:1-fx,1-v);sideUV.push(sx,1-sy);
          cheek.push(.43);rim.push(0);
          if(j && i){const n=start+j*(around+1)+i;idx.push(n-around-2,n-1,n,n-around-2,n,n-around-1);}
        }
      }
    }
  }
  const naped=[];let nape0=0;
  // Average hide of the trunk: what to fall back on where the art is clear.
  const hide=new T.Vector3();
  {
    let n=0;
    for(let y=row(eyeY-.15);y<row(eyeY+.12);y++)for(let x=row(.25);x<row(cut);x++){
      const i=4*(y*resolution+x);if(side[i+3]<240)continue;
      const c=new T.Color().setRGB(side[i]/255,side[i+1]/255,side[i+2]/255,T.SRGBColorSpace);
      hide.x+=c.r;hide.y+=c.g;hide.z+=c.b;n++;
    }
    hide.multiplyScalar(1/Math.max(1,n));
  }
  // The neck is a hollow tube cut open behind the cheeks. Round it off inside
  // the skull, so the gaps between horns and crest show skin and not the sky.
  {
    const u=(rect.x-b.x+cut*rect.w)/b.w,col=clamp(Math.floor(u*nx),1,nx-1);
    // Horns and a mane can pass over the same column: the neck is the run
    // level with the eye.
    const level=(rect.y-b.y+(eyeY+.05)*rect.h)/b.h*ny;
    const neckAt=column=>{
      let run=null,off=Infinity;
      for(let y=0;y<=ny;){
        if(!depth[y*(nx+1)+column]){y++;continue;}
        const start=y;while(y<=ny && depth[y*(nx+1)+column])y++;
        const away=Math.max(start-level,level-y+1,0)-.02*(y-start);
        if(away<off && y-start>2){off=away;run=[start,y-1];}
      }
      return run;
    };
    let [from,to]=neckAt(col)||[0,-1];
    // Horns, crests and crowns that reach back past the cut are replaced by the
    // portrait's own. Mark what stands above the nape in each column, and roof
    // over the neck wherever a crest was joined to it.
    if(to>from){
      const reach=Math.round(nx*.2),far=[];
      for(let x=col-reach;x<=col-reach*.6;x++){const run=x>0 && neckAt(x);if(run)far.push(run[0]);}
      const nape=far.length?far.sort((a,b)=>a-b)[far.length>>1]:0;
      let roof=-1;
      for(let x=Math.max(1,col-reach);x<=col;x++){
        const run=neckAt(x);if(!run)continue;
        // The nape itself, however high the crest on it was painted.
        const crest=run[0]<nape-ny*.05 && x>col-reach*.6,edge=crest?Math.round(nape-ny*.02):run[0];
        naped[x]=edge-1;
        if(!crest || edge>=run[1]){roof=-1;continue;}
        const at=pos.length/3,z=depth[edge*(nx+1)+x];
        for(const side of [-1,1]){
          pos.push((x/nx-.5)*b.w*k,(1-edge/ny)*b.h*k,side*z);turnPose.push(0,0,0);
          uv.push(x/nx,1-Math.min(run[1],edge+2)/ny);sideUV.push(x/nx,1-edge/ny);cheek.push(1);rim.push(4);
        }
        if(roof>=0)idx.push(roof,roof+1,at,roof+1,at+1,at);
        roof=at;
      }
      // Everything ahead of the cut belongs to the portrait on a turn.
      for(let x=col+1;x<=nx;x++)naped[x]=naped[col]??from-1;
      if(from<nape-ny*.05)from=Math.min(to-3,Math.round(nape-ny*.02));
    }
    const bands=12,around=14;nape0=from;
    if(to>from)for(let j=0;j<=bands;j++){
      const t=j/bands,at=from+(to-from)*t,near=Math.floor(at),far=Math.min(to,near+1),v=2*t-1;
      const radius=lerp(depth[near*(nx+1)+col],depth[far*(nx+1)+col],at-near);
      for(let i=0;i<=around;i++){
        const phi=Math.PI*i/around,ahead=Math.sin(phi)*Math.sqrt(1-v*v);
        pos.push((col/nx-.5)*b.w*k+ahead*.42*(eyeX-cut)*rect.w*k,(1-at/ny)*b.h*k,Math.cos(phi)*radius);
        turnPose.push(0,0,0);
        const paintY=1-(from+(to-from)*(.5+.38*v))/ny;
        uv.push(u-(.012+.05*Math.sin(phi)),paintY);sideUV.push(u,paintY);
        cheek.push(1);rim.push(4);
        if(i && j){const n=pos.length/3-1;idx.push(n-around-2,n-1,n,n-around-2,n,n-around-1);}
      }
    }
  }
  // Join the cheeks to the neck from beneath the spikes of the portrait. Run
  // from their very tips, the skirt would tear into streaks on every turn.
  if(!miruka)for(const sign of [-1,1]){let above=null;for(let j=0;j<=rings;j++){
    const strip=[];let nested=true;
    const v=j/rings,y=v<eyeV?lerp(top,eyeY,v/eyeV):v<noseV?lerp(eyeY,noseY,(v-eyeV)/(noseV-eyeV)):lerp(noseY,bottom,(v-noseV)/(1-noseV));
    let calm=0,n=0;
    for(let a=-4;a<=4;a++){
      let least=1;
      for(let c=-4;c<=4;c++)least=Math.min(least,widths[clamp(row(v)+a*2+c*2,0,resolution-1)]);
      calm+=least;n++;
    }
    const full=widths[row(v)],extent=Math.min(full,calm/n)*.93,q=extent/full;
    const end=ends[row(y)],join=Math.min(bridge,end);
    for(let i=0;i<2;i++){
      const x=i?cut:end-(end-join)*Math.pow(q,exponent);
      const sx=(rect.x-b.x+x*rect.w)/b.w,sy=(rect.y-b.y+y*rect.h)/b.h;
      const base=depth[clamp(Math.round(sy*ny),0,ny)*(nx+1)+clamp(Math.round(sx*nx),0,nx)];
      const lift=rubel?.20*T.MathUtils.smoothstep(x,cut,eyeX)*(eyeY-y):0;
      const muzzle=Math.max(0,1-Math.pow((v-noseV)/.58,2));
      const faceX=rubel?x:eyeX+.045+.078*muzzle-.085*q*q;
      if(sy*ny<nape0+1)nested=false;
      strip.push({at:[(sx-.5)*b.w*k,(1-sy)*b.h*k+lift*rect.h*k,sign*(i?base:extent*width)],
        turn:[i?0:(faceX-x)*rect.w*k-.02,i?0:(y-lift-eyeY-(v-eyeV)*frontHeight+(rubel?.032:0))*rect.h*k,0],
        paint:[.5-sign*extent,1-v],flank:[sx,1-sy],q,seam:i?1:0});
    }
    // Above the nape there is no neck to join: those rows serve the profile only.
    if(above && j>crownRows){
      const at=pos.length/3,joined=nested && above.nested;
      for(const c of [...above.strip,...strip]){
        pos.push(...c.at);turnPose.push(...c.turn);uv.push(...c.paint);sideUV.push(...c.flank);
        cheek.push(c.q);rim.push(joined?c.seam:5);
      }
      idx.push(at,at+1,at+2,at+1,at+3,at+2);
    }
    above={strip,nested};
  }}
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute("turnPose",new T.Float32BufferAttribute(turnPose,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute("flankUv",new T.Float32BufferAttribute(sideUV,2));
  geometry.setAttribute("cheek",new T.Float32BufferAttribute(cheek,1));
  geometry.setAttribute("neck",new T.Float32BufferAttribute(rim,1));geometry.setIndex(idx);
  const mix={value:0},glance={value:0};
  const nape=[((rect.x-b.x+cut*rect.w)/b.w-.5)*b.w*k,(eyeX-cut)*.72*rect.w*k];
  const material=new T.MeshBasicMaterial({map:texture(img),side:T.DoubleSide});
  material.onBeforeCompile=s=>{
    s.uniforms.hide={value:hide};s.uniforms.glance=glance;s.uniforms.nape={value:new T.Vector2(...nape)};
    s.uniforms.flankMap={value:flank.map};s.uniforms.frontMix=mix;
    s.vertexShader="uniform float frontMix; uniform float glance; uniform vec2 nape; attribute vec3 turnPose; attribute vec2 flankUv; attribute float neck; attribute float cheek; varying float flankAmount; varying vec2 sideUv; varying float seam;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed+=turnPose*(neck>2.65 && neck<3.2?mix(frontMix,1.,clamp((neck-2.7)/.3,0.,1.)):frontMix); float bend=glance*smoothstep(0.,nape.y,transformed.x-nape.x); vec2 away=vec2(transformed.x-nape.x,transformed.z); transformed.x=nape.x+away.x*cos(bend)-away.y*sin(bend); transformed.z=away.x*sin(bend)+away.y*cos(bend);").replace("#include <uv_vertex>","#include <uv_vertex>\nsideUv=flankUv; seam=neck; flankAmount=cheek;");
    s.fragmentShader="uniform vec3 hide; uniform sampler2D flankMap; uniform float frontMix; varying float flankAmount; varying vec2 sideUv; varying float seam;\n"+s.fragmentShader.replace("#include <map_fragment>",[
      "vec4 profile=texture2D(flankMap,sideUv), portrait=texture2D(map,vMapUv);",
      // Reveal the nose first and the outside cheek last. The narrow
      // overlap keeps individual scales, pupils and nostrils legible.
      "float threshold=.20+.58*flankAmount;",
      "float blend=smoothstep(threshold-.11,threshold+.11,frontMix)*(1.0-max(0.,seam));",
      "if(seam>4.5){if(frontMix>=.30)discard;blend=0.;",
      "} else if(seam>3.5){vec4 nape=texture2D(flankMap,vMapUv);profile=vec4(mix(hide,nape.rgb,smoothstep(.75,1.,nape.a))*.88,1.);portrait=profile;blend=0.;",
      "} else if(seam>2.5){",
      "  if(frontMix<.30 || portrait.a<.36 || profile.a+smoothstep(.10,.37,frontMix)<.30)discard;",
      "  blend=max(max(smoothstep(.10,.55,frontMix),1.-profile.a),clamp((seam-2.7)/.3,0.,1.));",
      "} else if(seam>1.5){portrait=texture2D(flankMap,vMapUv);blend=frontMix*(1.-smoothstep(.10,.65,profile.a));} else blend=max(blend,-seam);",
      "float a=mix(profile.a,portrait.a,blend); if(a<.36)discard;",
      "diffuseColor.rgb*=mix(profile.rgb*profile.a,portrait.rgb*portrait.a,blend)/max(.001,a);",
      "if(seam>.02 && seam<1.5 && hide.r>=hide.b*.97){vec3 own=diffuseColor.rgb;float cool=(min(own.g,own.b)-own.r)-(min(hide.g,hide.b)-hide.r);",
      "  diffuseColor.rgb=mix(own,hide*dot(own,vec3(.3,.6,.1))/max(.01,dot(hide,vec3(.3,.6,.1))),smoothstep(0.,.1,cool)*smoothstep(.05,.45,frontMix));}"
    ].join("\n"));
  };
  const margin=new T.Vector3((rect.x-b.x+cut*rect.w)/b.w,1-(rect.y-b.y+bottom*rect.h)/b.h,1-(rect.y-b.y+(miruka?0:top)*rect.h)/b.h);
  const configureBody=flank.onBeforeCompile;
  flank.onBeforeCompile=function(s,renderer){
    configureBody.call(this,s,renderer);
    s.uniforms.headCut={value:margin};s.uniforms.hide={value:hide};s.uniforms.warmHide={value:id!=="phenix" && hide.x>=hide.z*.97?1:0};
    // In profile the horns are the side painting's own, swept as they were
    // drawn; the pair rounded for the portrait takes over as the head turns.
    Object.assign(s.uniforms,{glance,nape:{value:new T.Vector2(...nape)},frontMix:mix,
      crownBase:{value:crownRows>0?sideUV[((crownRows*cols+1)*2)+1]:margin.z}});
    s.vertexShader="uniform float glance; uniform vec2 nape; attribute float aboveNape; varying float loose; varying vec3 hideSite;\n"+s.vertexShader.replace("#include <project_vertex>",
      "loose=aboveNape; hideSite=transformed; float bend=glance*smoothstep(0.,nape.y,transformed.x-nape.x); vec2 away=vec2(transformed.x-nape.x,transformed.z); transformed.x=nape.x+away.x*cos(bend)-away.y*sin(bend); transformed.z=away.x*sin(bend)+away.y*cos(bend);\n#include <project_vertex>");
    // Below the chin only the soft fringe of the painted jaw is left.
    s.uniforms.jawCut={value:(rect.x-b.x+(eyeX-.045)*rect.w)/b.w};
    // Keep the neck beneath Miruka's open cheeks. Only the old horns must
    // be removed all the way to the rear of the crown.
    s.uniforms.neckJoin={value:new T.Vector3(1-(rect.y-b.y+.55*rect.h)/b.h,
      1-(rect.y-b.y+.465*rect.h)/b.h,miruka?.187*rect.w/b.w:0)};
    s.fragmentShader="varying float loose; varying vec3 hideSite; uniform vec3 hide; uniform float warmHide; uniform vec3 headCut; uniform vec3 neckJoin; uniform float jawCut; uniform float frontMix; uniform float crownBase;\n"+s.fragmentShader.replace("#include <alphatest_fragment>",
      "float headStart=headCut.x+neckJoin.z*(1.-smoothstep(neckJoin.x,neckJoin.y,vMapUv.y)); if(vMapUv.x>=headStart && vMapUv.y>=headCut.y && vMapUv.y<=(frontMix<.30?crownBase:2.))discard; if(loose>1.5 || (frontMix>=.30 && loose>.5))discard; if(vMapUv.x>=jawCut && vMapUv.y<headCut.y)discard;\n"+
      // The cool rim light is a few pixels wide from the side, but the back
      // stretches it into bands. Return it to the hide as the lens comes round.
      "vec3 slope=cross(dFdx(hideSite),dFdy(hideSite)); float level=1.-smoothstep(.25,.75,abs(slope.z)/max(1.e-9,length(slope)));"+
      "vec3 own=diffuseColor.rgb; float cool=(min(own.g,own.b)-own.r)-(min(hide.g,hide.b)-hide.r);"+
      "vec3 calm=hide*dot(own,vec3(.3,.6,.1))/max(.01,dot(hide,vec3(.3,.6,.1)));"+
      "diffuseColor.rgb=mix(own,mix(calm,hide,.4),warmHide*level*smoothstep(.0,.10,cool)*smoothstep(.05,.45,frontMix));\n#include <alphatest_fragment>");
  };
  for(const part of body.children){
    if(part.material!==flank)continue;
    const map=part.geometry.attributes.uv,mark=new Float32Array(map.count);
    const place=part.geometry.attributes.position;
    // Paired horns stand apart: the seam that closes the back must not web them together.
    const web=part.userData.seal && RC_CHASE_SPLIT_CROWNS.has(id);
    for(let i=0;i<map.count;i++){
      const edge=naped[Math.round((place.getX(i)/(b.w*k)+.5)*nx)];
      if(edge!==undefined && (1-place.getY(i)/(b.h*k))*ny<edge+.01)mark[i]=web?3:1;
    }
    part.geometry.setAttribute("aboveNape",new T.BufferAttribute(mark,1));
  }
  flank.needsUpdate=true;
  const head=new T.Mesh(geometry,material);Object.assign(head.userData,{mix,glance,nape});
  // A pair of vertices on the muzzle ring, with the same portrait morph as
  // the skin. The exhale therefore stays on the snout even when seen head-on.
  head.userData.nares=[-.27,.27].map(q=>{
    const i=Math.round((Math.asin(q)/Math.PI+.5)*steps)+1;
    const n=Math.round((noseV-crownV)/(1-crownV)*rings)*cols+i;
    return {pos:new T.Vector3().fromBufferAttribute(geometry.attributes.position,n),
      turn:new T.Vector3().fromBufferAttribute(geometry.attributes.turnPose,n)};
  });
  head.userData.profileMuzzle={u:ends[row(noseY)],v:noseY};
  body.add(head);return head;
}
