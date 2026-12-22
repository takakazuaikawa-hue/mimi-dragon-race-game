/* Fixed course landmarks shared by broadcast and chase. */
const RC_ISLAND_FESTIVALS={
  "白兎神域地域":{vista:"shinto",silk:"#efe7cf",ink:"#a02630",trim:"#b8893c",pole:0x913d36,sign:"hare"},
  "煉獄頂地域":{vista:"entei",silk:"#962e25",ink:"#ffe6a6",trim:"#d39943",pole:0x543f36,sign:"sun"},
  "竜王圏地域":{vista:"ryuo",silk:"#284578",ink:"#ffdc81",trim:"#c7a454",pole:0x664943,sign:"scale"},
  "灼熱回廊地域":{vista:"hansho",silk:"#ce7030",ink:"#fff0c3",trim:"#b4482c",pole:0x573d38,sign:"flame"},
  "ラパン祭典地域":{silk:"#b73c54",ink:"#ffe5ad",trim:"#d39a46",pole:0x975139,sign:"hare"}
};
// Broken quartz has long prism faces and a separate, light-catching crown.
function rcShoreQuartz(T){
  const pos=[],colors=[],indices=[];
  const point=(i,ring)=>{
    const angle=(i%6)*Math.PI/3+.20,facet=Math.sin(angle*2+.41);
    const r=[.65,1,.89,.035][ring]*(1+.12*facet);
    return [r*Math.cos(angle)+(ring===3?.14:0),[-1,-.64,.43+.13*facet,1][ring],r*Math.sin(angle)];
  };
  for(let i=0;i<6;i++)for(let ring=0;ring<3;ring++){
    const start=pos.length/3,light=.70+.17*Math.cos(i*Math.PI/3-.55);
    for(const [j,k] of [[i,ring],[i+1,ring],[i+1,ring+1],[i,ring+1]]){
      pos.push(...point(j,k));
      const value=light*[.49,.70,1,1.29][k]*(ring===2?1.12:1);
      colors.push(value*.88,value*.96,value);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);return geo;
}
// Survey streamers mark the wind on the same chainages in both broadcasts.
const RC_WIND_STATIONS=[.10,.265,.42,.575,.755,.905];
function rcWindStreamer(u,t,station){
  return .25*Math.sin(9*u-3.8*t+station)*u+.13*Math.sin(16*u-5.1*t+station)*u*u-.18*u;
}
function rcWindSurvey2D(ctx,slug,xAt,h,t){
  const blue=slug==="lumina";
  for(const [i,p] of RC_WIND_STATIONS.entries()){
    const x=xAt(p),y=h*(.707+.009*Math.sin(i*3)),unit=h*.022;
    if(x< -unit*5 || x>ctx.canvas.width+unit*5)continue;
    ctx.save();ctx.translate(x,y);ctx.scale(unit,unit);
    ctx.fillStyle=blue?"#535666":"#534638";ctx.fillRect(-.085,-3.8,.17,3.8);
    ctx.fillStyle="#c1a779";ctx.fillRect(-.17,-3.93,.34,.24);
    for(let j=0;j<12;j++){
      const a=j/12,b=(j+1)/12;
      ctx.fillStyle=j>=3&&j<5||j>=8&&j<10?"#e7d9ad":blue?"#387785":"#ac5537";
      ctx.beginPath();ctx.moveTo(a*3.7,-3.55-rcWindStreamer(a,t,i));
      ctx.lineTo(b*3.7,-3.55-rcWindStreamer(b,t,i));ctx.lineTo(b*3.7,-3.55-rcWindStreamer(b,t,i)+.48*(1-b*.77));
      ctx.lineTo(a*3.7,-3.55-rcWindStreamer(a,t,i)+.48*(1-a*.77));ctx.fill();
    }
    ctx.restore();
  }
}
function rcWindSurvey3D(T,scene,course,width,slug,clock){
  const loc=[],colors=[],uv=[],index=[],matrices=[],dummy=new T.Object3D();
  const white=new T.Color(0xe7d9ad),color=new T.Color(slug==="lumina"?0x387785:0xac5537);
  for(const [i,progress] of RC_WIND_STATIONS.entries()){
    const p=course.point(course.distance(progress),-(width+2.8));
    dummy.position.set(p.x,p.y+1.65,p.z);dummy.scale.set(.16,4.25,.16);dummy.updateMatrix();matrices.push(dummy.matrix.clone());
    for(let j=0;j<12;j++){
      const start=loc.length/3,c=j>=3&&j<5||j>=8&&j<10?white:color;
      for(const [u,v] of [[j/12,0],[(j+1)/12,0],[j/12,1],[(j+1)/12,1]]){
        const along=3.9*u;
        loc.push(p.x+Math.cos(p.yaw)*along,p.y+3.52-v*.51*(1-.77*u),p.z-Math.sin(p.yaw)*along-.67*u);
        uv.push(u,i);colors.push(c.r,c.g,c.b);
      }
      index.push(start,start+1,start+2,start+1,start+3,start+2);
    }
  }
  const poles=new T.InstancedMesh(new T.CylinderGeometry(.76,1,1,7),new T.MeshStandardMaterial({color:0x685944}),matrices.length);
  matrices.forEach((m,i)=>poles.setMatrixAt(i,m));scene.add(poles);
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(loc,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(index);
  const cloth=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  cloth.onBeforeCompile=s=>{
    s.uniforms.windTime=clock;
    s.vertexShader="uniform float windTime;\n"+s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nfloat u=uv.x, i=uv.y; transformed.y+=u*.25*sin(9.*u-3.8*windTime+i)+u*u*.13*sin(16.*u-5.1*windTime+i)-.18*u;");
  };
  scene.add(new T.Mesh(geo,cloth));
}

// Stone voussoirs follow an actual arc. Openings reveal the ravine and the
// far-bank painting from different bearings rather than turning with the lens.
function rcRussetArcade(T,scene,course,width){
  const pos=[],col=[],indices=[];
  function block(p,side,sill,outline,tint){
    const base=pos.length/3,c=new T.Color(tint);
    for(const z of [-1.3,1.3])for(const [x,y] of outline){
      const point=course.point(p+x,side*(width+47)+z);
      pos.push(point.x,sill+y,point.z);col.push(c.r,c.g,c.b);
    }
    for(const q of [[0,1,2,3],[7,6,5,4],[4,5,1,0],[1,5,6,2],[2,6,7,3],[3,7,4,0]]){
      indices.push(base+q[0],base+q[1],base+q[2],base+q[0],base+q[2],base+q[3]);
    }
  }
  for(const [p,side,n] of [[.46,-1,9],[.73,1,6]]){
    const start=course.distance(p)-n*5,base=course.point(start,0).y+2.7;
    for(let j=0;j<n;j++){
      const s=start+10*j,shade=j%2?0x874b3e:0x815044;
      block(s,side,base,[[-5,-15],[-3.7,-15],[-3.7,0],[-5,0]],shade);
      block(s,side,base,[[3.7,-15],[5,-15],[5,0],[3.7,0]],shade);
      for(let k=0;k<9;k++){
        const a=Math.PI*k/9,b=Math.PI*(k+1)/9;
        const at=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
        block(s,side,base,[at(3.7,a),at(3.7,b),at(5,b),at(5,a)],[0x985e4c,0x8a5143,0x9c6652][(k+j)%3]);
        block(s,side,base,[at(5,a),at(5,b),[5*Math.cos(b),5.3],[5*Math.cos(a),5.3]],shade);
      }
      block(s,side,base,[[-5,5.3],[5,5.3],[5,5.82],[-5,5.82]],0xb67d59);
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("color",new T.Float32BufferAttribute(col,3));
  geo.setIndex(indices);geo.computeVertexNormals();scene.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
}
const RC_FESTIVAL_STATIONS=[.035,.12,.245,.33,.47,.56,.69,.81,.905,.972];
const rcFestivalCloths=new Map();
function rcFestivalStandard(festival){
  if(rcFestivalCloths.has(festival))return rcFestivalCloths.get(festival);
  const canvas=document.createElement("canvas");canvas.width=144;canvas.height=240;
  const g=canvas.getContext("2d");
  g.beginPath();g.moveTo(6,4);g.lineTo(138,4);g.lineTo(136,231);
  g.lineTo(72,205);g.lineTo(8,231);g.closePath();g.clip();
  g.fillStyle=festival.silk;g.fillRect(0,0,144,240);
  g.strokeStyle=festival.trim;g.lineWidth=4;g.strokeRect(13,12,118,224);
  g.lineWidth=1;g.strokeRect(19,18,106,218);
  g.strokeStyle=festival.ink;g.lineWidth=3;
  g.beginPath();g.arc(72,94,40,0,Math.PI*2);g.stroke();
  g.fillStyle=festival.ink;
  function ellipse(x,y,a,b,r=0){g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);g.fill();}
  if(festival.sign==="hare"){
    ellipse(69,101,18,13,-.25);ellipse(85,90,9,9);ellipse(83,77,3.7,13,-.33);
    ellipse(90,78,3.4,12,.20);ellipse(53,96,5,5);ellipse(77,111,14,3,-.08);
  }else if(festival.sign==="sun"){
    ellipse(72,94,14,14);
    for(let j=0;j<12;j++){g.save();g.translate(72,94);g.rotate(j*Math.PI/6);
      g.beginPath();g.moveTo(-3,-19);g.lineTo(1,-33);g.lineTo(4,-19);g.fill();g.restore();}
  }else if(festival.sign==="scale"){
    for(const [x,y] of [[61,88],[83,88],[72,108]]){
      g.beginPath();g.moveTo(x,y-11);g.quadraticCurveTo(x+16,y,x,y+12);g.quadraticCurveTo(x-16,y,x,y-11);g.fill();}
  }else{
    g.beginPath();g.moveTo(68,118);g.bezierCurveTo(42,102,75,88,66,65);
    g.bezierCurveTo(94,82,74,92,88,86);g.bezierCurveTo(97,105,80,121,68,118);g.fill();
  }
  g.globalAlpha=.45;g.lineWidth=1.6;
  for(let row=0;row<3;row++)for(let x=1;x<160;x+=24){g.beginPath();g.arc(x+(row%2)*12,173+row*12,12,Math.PI,2*Math.PI);g.stroke();}
  g.globalAlpha=1;const folds=g.createLinearGradient(0,0,144,0);
  for(const [p,c] of [[0,"#2f223b56"],[.22,"#fff4c71a"],[.46,"#321e321e"],[.73,"#fff2d330"],[1,"#231f332a"]])folds.addColorStop(p,c);
  g.fillStyle=folds;g.fillRect(0,0,144,240);rcFestivalCloths.set(festival,canvas);return canvas;
}
// Standards on the final straight kindle as the field reaches their station.
function rcFestivalLamp(leader,station,metres){
  if(station<.80)return 0;
  const fraction=Math.max(0,Math.min(1,1+(leader-station)*metres/30));
  return fraction*fraction*(3-2*fraction);
}
function rcBroadcastFestival(ctx,cloth,left,span,w,h,seconds,leader,metres){
  const height=h*.122,base=h*.705;
  for(const [i,p] of RC_FESTIVAL_STATIONS.entries()){
    const x=w*(.08+.86*(p-left)/span);
    if(x< -height||x>w+height)continue;
    const breeze=Math.sin(seconds*1.8+i),arm=height*(.36+.032*breeze);
    ctx.save();ctx.translate(x,base);ctx.fillStyle="#654e40";ctx.fillRect(-1.6,-height*1.32,3.2,height*1.32);
    ctx.fillStyle="#d6ad62";ctx.fillRect(-3,-height*1.26,arm+7,2);
    ctx.drawImage(cloth,2,-height*1.23,arm,height*.82);
    if(leader!=null && p>=.80){
      const lit=rcFestivalLamp(leader,p,metres),r=Math.max(1.8,height*.055);
      ctx.translate(0,-height*1.31);
      ctx.fillStyle="rgba(255,197,99,"+(.24*lit)+")";
      ctx.beginPath();ctx.arc(0,0,r*(1+1.1*lit),0,Math.PI*2);ctx.fill();
      ctx.fillStyle=lit ? "rgb(255,"+Math.round(161+80*lit)+","+Math.round(77+132*lit)+")" : "#b68d53";
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
}
// One painted skyline faces the broadcast bank. Across the valley, the
// original transparent middle-distance plate supplies the opposite shore.
function rcRegionalHorizon(T,scene,sky,town,course,slug,texture){
  const atlas=document.createElement("canvas");atlas.width=4096;atlas.height=768;
  const ink=atlas.getContext("2d"),cap=126,stripH=atlas.height-cap;
  const span=1472,overlap=128;
  const skyStrip=document.createElement("canvas");skyStrip.width=1;skyStrip.height=48;
  const strip=skyStrip.getContext("2d");
  strip.drawImage(sky,0,0,sky.width,sky.height*.49,0,0,1,48);
  const skyColor=y=>{
    const c=strip.getImageData(0,y,1,1).data;
    return "rgb("+c[0]+","+c[1]+","+c[2]+")";
  };
  const air=ink.createLinearGradient(0,0,0,atlas.height);
  const zenithColor=skyColor(0);
  scene.background.setStyle(zenithColor);
  air.addColorStop(0,zenithColor);air.addColorStop(.28,skyColor(5));air.addColorStop(.60,skyColor(32));air.addColorStop(1,skyColor(47));
  ink.fillStyle=air;ink.fillRect(0,0,atlas.width,atlas.height);
  // Both ends of the reverse plate terminate underneath the main painting.
  const reverse=atlas.width-span+overlap*2;
  // L2 has a padded sky band above the ridgeline. Blend its painted slopes
  // into the original sky, including on the reverse bank in the orbit shot.
  const back=document.createElement("canvas");back.width=reverse;back.height=stripH;
  const bg=back.getContext("2d");
  const backTop=.24,backBottom=.74;
  bg.drawImage(town,0,town.height*backTop,town.width,town.height*(backBottom-backTop),0,stripH*.30,reverse,stripH*.70);
  bg.globalCompositeOperation="destination-in";
  const mist=bg.createLinearGradient(0,stripH*.30,0,stripH*.51);
  mist.addColorStop(0,"transparent");mist.addColorStop(1,"black");bg.fillStyle=mist;bg.fillRect(0,0,reverse,stripH);
  for(const x of [span-overlap,span-overlap-atlas.width]){
    ink.drawImage(sky,sky.width*.015,0,sky.width*.38,sky.height*.66,x,cap,reverse,stripH);
    ink.drawImage(back,x,cap,reverse,stripH);
  }
  const hero=document.createElement("canvas");hero.width=span+overlap*2;hero.height=atlas.height;
  const g=hero.getContext("2d");
  const bottom=slug==="lumina"||slug==="mistlake"?.73:slug==="vento"?.76:.79;
  g.drawImage(sky,0,0,sky.width,sky.height*bottom,0,cap,hero.width,stripH);
  g.save();g.translate(0,cap);g.scale(1,-1);g.filter="blur(7px)";
  g.drawImage(sky,0,0,sky.width,sky.height*.15,-4,-3,hero.width+8,cap+8);g.restore();
  g.globalCompositeOperation="destination-in";
  const fade=g.createLinearGradient(0,0,hero.width,0);
  fade.addColorStop(0,"transparent");fade.addColorStop(overlap/hero.width,"black");
  fade.addColorStop(1-overlap/hero.width,"black");fade.addColorStop(1,"transparent");
  g.fillStyle=fade;g.fillRect(0,0,hero.width,hero.height);
  const zenith=g.createLinearGradient(0,0,0,cap);zenith.addColorStop(0,"transparent");zenith.addColorStop(1,"black");
  g.fillStyle=zenith;g.fillRect(0,0,hero.width,hero.height);
  ink.drawImage(hero,-overlap,0);ink.drawImage(hero,atlas.width-overlap,0);
  const map=texture(atlas);map.name="venue-panorama";map.wrapS=T.RepeatWrapping;map.repeat.x=-1;
  const focal=({caldera:.21,ringrosso:.43,notte:.36,vento:.28,lumina:.27,mistlake:.40,lapan:.37})[slug]??.45;
  const courseYaw=course.point(course.distance(.53),0).yaw;
  map.offset.x=(courseYaw+Math.PI+.52)/(2*Math.PI)+(focal*hero.width-overlap)/atlas.width;
  const geo=new T.CylinderGeometry(720,720,1100,160,1,true),pos=geo.attributes.position,uv=geo.attributes.uv;
  const low=slug==="caldera"?-195:slug==="vento"?-109:-94,top=slug==="caldera"?165:186;
  for(let i=0;i<pos.count;i++)uv.setY(i,(pos.getY(i)-low)/((top-low)*atlas.height/stripH));
  const dome=new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.BackSide,fog:false}));
  scene.add(dome);return dome;
}
function rcFestivalHorizon(T,scene,art,course,texture){
  // The main arc faces the championship site. From the opposite bank the
  // spectator sees the home region. Feather both joins around the ring.
  const panel=1365,[main,,,reverse]=art.imgs,atlas=document.createElement("canvas");
  atlas.width=panel*3;atlas.height=768;
  const ink=atlas.getContext("2d"),layer=document.createElement("canvas");
  const overlap=116;layer.width=panel+overlap;layer.height=atlas.height;
  const g=layer.getContext("2d"),fade=g.createLinearGradient(0,0,overlap,0);
  fade.addColorStop(0,"transparent");fade.addColorStop(1,"black");
  for(let i=-1;i<=3;i++){
    const section=(i+3)%3,front=section===0,img=front?main:reverse;
    const left=section===2?.40:0,span=front?1:section===1?.77:.60;
    g.clearRect(0,0,layer.width,layer.height);
    g.drawImage(img,img.width*left,0,img.width*span,img.height*(front?1:.80),0,0,layer.width,layer.height);
    g.globalCompositeOperation="destination-in";g.fillStyle=fade;g.fillRect(0,0,layer.width,layer.height);
    g.globalCompositeOperation="source-over";ink.drawImage(layer,i*panel-overlap,0);
  }
  // Tilt can reveal sky above the painted strip. Extend the clouds into a
  // zenith of one colour; clamping a detailed top scanline produces streaks.
  const domeArt=document.createElement("canvas"),cap=256;
  domeArt.width=atlas.width;domeArt.height=atlas.height+cap;
  const sky=domeArt.getContext("2d"),swatch=document.createElement("canvas");
  swatch.width=swatch.height=1;
  const pick=swatch.getContext("2d");pick.drawImage(atlas,0,0,atlas.width,48,0,0,1,1);
  const [r,gc,b]=pick.getImageData(0,0,1,1).data,color=r+","+gc+","+b;
  scene.background.setRGB(r/255,gc/255,b/255,T.SRGBColorSpace);
  sky.fillStyle="rgb("+color+")";sky.fillRect(0,0,domeArt.width,domeArt.height);
  sky.save();sky.translate(0,cap);sky.scale(1,-1);sky.filter="blur(12px)";
  sky.drawImage(atlas,0,0,atlas.width,190,-5,-6,atlas.width+10,cap+18);sky.restore();
  sky.drawImage(atlas,0,cap);
  const zenith=sky.createLinearGradient(0,0,0,cap+18);
  zenith.addColorStop(0,"rgb("+color+")");zenith.addColorStop(.22,"rgb("+color+")");
  zenith.addColorStop(.83,"rgba("+color+",.12)");zenith.addColorStop(1,"rgba("+color+",0)");
  sky.fillStyle=zenith;sky.fillRect(0,0,atlas.width,cap+18);
  const map=texture(domeArt);map.name="venue-panorama";map.wrapS=T.RepeatWrapping;map.repeat.x=-1;
  const bend=course.point(course.distance(.55),0).yaw;
  map.offset.x=(bend+Math.PI)/(2*Math.PI)+.29;
  const geo=new T.CylinderGeometry(720,720,1100,160,1,true),uv=geo.attributes.uv,pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)uv.setY(i,(pos.getY(i)+292)/(410*domeArt.height/atlas.height));
  const dome=new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.BackSide,fog:false}));
  scene.add(dome);return dome;
}
function rcChaseFestival(T,scene,course,width,festival,clock,texture,night){
  const cloth=rcFestivalStandard(festival),matrix=new T.Object3D(),posts=[],arms=[],feet=[],crowns=[],flags=[],bowls=[],lights=[],stations=[];
  function put(batch,p,y,w,h,d){
    matrix.position.set(p.x,p.y+y,p.z);matrix.rotation.set(0,p.yaw,0);matrix.scale.set(w,h,d);matrix.updateMatrix();batch.push(matrix.matrix.clone());
  }
  for(let j=0;j<RC_FESTIVAL_STATIONS.length;j++)for(const side of [-1,1]){
    // Leave the last stretch of the camera-side verge open for a photo finish.
    const stagger=side<0?0:j===RC_FESTIVAL_STATIONS.length-1?-.025:.018;
    const p=RC_FESTIVAL_STATIONS[j]+stagger,s=course.distance(p);
    // 三工区には、実際に立てた五本の標識がある。水上や橋には石灯籠を重ねない。
    if(course.survey&&course.survey.section(p)>=0)continue;
    const at=course.point(s,side*(width+5.8)),high=j>7?5.8:4.8;
    // The final tracking camera follows the near verge. Keep its sight line
    // open and carry the tall standards on the far side of the straight.
    if(side<0 || p<.81){
      put(feet,at,-1.7,1.3,4.6,1.3);put(posts,at,high*.43,.20,high*1.15,.20);
      const arm=course.point(s+1.10,side*(width+5.8));
      put(arms,arm,high,2.7,.12,.12);put(crowns,at,high+.2,.38,.55,.38);
      put(flags,arm,high-1.58,2.15,3.0,1);
    }
    const lamp=course.point(s-2.6,side*(width+4.65));
    put(feet,lamp,-1.65,1.08,4.1,1.08);put(bowls,lamp,.58,1.12,.32,1.12);
    stations.push(p);
    put(lights,lamp,1.02,.67,festival.sign==="hare"?.85:1.05,.67);
    if(festival.sign==="hare")put(bowls,lamp,1.50,.86,.18,.86);
  }
  function batch(geometry,material,items){
    const m=new T.InstancedMesh(geometry,material,items.length);
    items.forEach((a,i)=>m.setMatrixAt(i,a));scene.add(m);return m;
  }
  const metal=new T.MeshStandardMaterial({color:0xc69b52,metalness:.37,roughness:.48});
  batch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:festival.pole}),posts);
  batch(new T.BoxGeometry(1,1,1),metal,arms);
  batch(new T.CylinderGeometry(.46,.62,1,8),new T.MeshStandardMaterial({color:festival.sign==="hare"?0x968b82:0x534445}),feet);
  batch(new T.OctahedronGeometry(.6),metal,crowns);
  batch(new T.CylinderGeometry(.62,.34,1,12),metal,bowls);
  const paper=festival.sign==="hare",bulbs=new T.MeshBasicMaterial({color:paper?0xffda98:0xffaf4b});
  const lampMesh=batch(paper?new T.SphereGeometry(.58,12,10):new T.OctahedronGeometry(.69,1),bulbs,lights);
  const silk=new T.MeshBasicMaterial({map:texture(cloth),side:T.DoubleSide,alphaTest:.4,color:night?0xb4afbd:0xffffff});
  silk.onBeforeCompile=s=>{
    s.uniforms.windTime=clock;
    s.vertexShader="uniform float windTime;\n"+s.vertexShader.replace("#include <begin_vertex>",[
      "#include <begin_vertex>","float t=1.0-uv.y;",
      "float phase=windTime*2.0+instanceMatrix[3].x*.11+instanceMatrix[3].z*.09;",
      "transformed.z+=t*(.19+.24*sin(phase+4.*t+uv.x*1.6));",
      "transformed.x+=.08*t*sin(phase*.9+5.*t);"].join("\n"));
  };
  batch(new T.PlaneGeometry(1,1,6,12),silk,flags);
  if(!festival.vista)return;
  const idle=bulbs.color.clone(),peak=new T.Color(0xfff1d1),color=new T.Color();
  bulbs.color.set(0xffffff);
  const levels=new Float32Array(stations.length).fill(-1);
  function lightStandards(leader,metres){
    let changed=false;
    stations.forEach((station,i)=>{
      const light=Math.round(rcFestivalLamp(leader,station,metres)*100);
      if(light===levels[i])return;
      levels[i]=light;
      lampMesh.setColorAt(i,color.copy(idle).lerp(peak,light/100));
      changed=true;
    });
    if(changed)lampMesh.instanceColor.needsUpdate=true;
  }
  lightStandards(0,1e4);
  return lightStandards;
}

// Keep mist and vent plumes in their valleys. As the lens turns, the bank
// and the racing dragons naturally pass in front of them.
function rcIslandAir(T,scene,course,land,slug,festival,clock,texture,time){
  const steam=slug==="caldera",spray=festival?.vista==="ryuo",cloud=festival?.vista==="shinto";
  if(!steam && !spray && !cloud && !land.lake && slug!=="vento")return;
  const stamp=document.createElement("canvas");stamp.width=128;stamp.height=96;
  const g=stamp.getContext("2d");
  for(let i=0;i<14;i++){
    const x=26+i*5.4,y=46+10*Math.sin(i*1.94),r=17+9*Math.sin(i*1.47)**2;
    const fade=g.createRadialGradient(x,y,0,x,y,r);
    fade.addColorStop(0,"rgba(255,255,255,.27)");fade.addColorStop(.55,"rgba(255,255,255,.11)");fade.addColorStop(1,"transparent");
    g.fillStyle=fade;g.fillRect(x-r,y-r,2*r,2*r);
  }
  const geometry=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(1,1);
  geometry.copy(quad);quad.dispose();
  const positions=[],shapes=[];
  for(let j=0;j<14;j++)for(const side of [-1,1]){
    const s=course.distance((j+.3+.18*Math.sin(j*13+side))/14);
    const u=(s-course.start)/(course.end-course.start);
    const p=land.terrain(u,(land.lake?.15:.30)+.14*Math.sin(j*3.21)**2,side);
    const y=cloud?p.y-4:land.lake?-5.15:p.y-.6;
    const breadth=(steam?9:spray?12:cloud?42:27)*(1+.22*Math.sin(j*7+side));
    for(let puff=0;puff<(steam||spray?3:2);puff++){
      positions.push(p.x,y,p.z);shapes.push(breadth,steam?12:spray?6:cloud?12:5,j*1.618+puff*.337+side*.11,steam?11:spray?6:2.0);
    }
  }
  geometry.setAttribute("airRoot",new T.InstancedBufferAttribute(new Float32Array(positions),3));
  geometry.setAttribute("airShape",new T.InstancedBufferAttribute(new Float32Array(shapes),4));
  geometry.instanceCount=positions.length/3;
  const material=new T.MeshBasicMaterial({map:texture(stamp),transparent:true,depthWrite:false,
    color:time==="night"?0x8595b6:steam?0xe0c1b1:slug==="vento"?0xdfc9af:0xd9eef3,opacity:cloud?.63:steam?.58:.39});
  material.onBeforeCompile=s=>{
    s.uniforms.airClock=clock;
    s.vertexShader="uniform float airClock; attribute vec3 airRoot; attribute vec4 airShape; varying float density;\n"+s.vertexShader.replace("#include <begin_vertex>",[
      "float age=fract(airClock*.105+airShape.z); density=sin(age*3.14159);",
      "vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));",
      "vec3 transformed=airRoot+vec3(age*(3.+.32*airShape.x),age*airShape.w,age*1.5);",
      "transformed+=right*position.x*airShape.x*(.75+.48*age);",
      "transformed.y+=(position.y+.28)*airShape.y*(.64+.64*age);"].join("\n"));
    s.fragmentShader="varying float density;\n"+s.fragmentShader.replace("#include <alphamap_fragment>","#include <alphamap_fragment>\ndiffuseColor.a*=density;");
  };
  const haze=new T.Mesh(geometry,material);haze.frustumCulled=false;scene.add(haze);
}

// The processional road disappears into the cloud sea before its modelled end.
function rcShrineCloudVeil(material){
  const prepare=material.onBeforeCompile, key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+"-shrine-clouds";
  material.onBeforeCompile=function(shader,renderer){
    prepare.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace("#include <fog_fragment>",[
      "#include <fog_fragment>",
      "#ifdef USE_FOG",
      "float cloudCover=smoothstep(175.,410.,vFogDepth);",
      "vec2 cell=mod(floor(gl_FragCoord.xy),4.);",
      "vec2 low=mod(cell,2.), high=floor(cell*.5);",
      "float rank=(2.*low.x+3.*low.y-4.*low.x*low.y)*4.+2.*high.x+3.*high.y-4.*high.x*high.y;",
      "if(cloudCover>(rank+.5)/16.)discard;",
      "#endif"
    ].join("\n"));
  };
}
function rcShrinePaving(material,width,stone=false){
  material.onBeforeCompile=s=>{
    s.uniforms.shrineWidth={value:width};
    s.vertexShader="attribute vec2 roadCoord; varying vec2 stonePoint;\n"+s.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\nstonePoint=roadCoord;");
    s.fragmentShader="uniform float shrineWidth; varying vec2 stonePoint;\n"+s.fragmentShader.replace("#include <color_fragment>",[
      "#include <color_fragment>",
      "float row=floor(stonePoint.y/2.7);",
      "vec2 tile=vec2(stonePoint.x/4.9+.5*mod(row,2.),stonePoint.y/2.7);",
      "vec2 edge=min(fract(tile),1.-fract(tile))*vec2(4.9,2.7);",
      "float joint=1.-smoothstep(.013,.042,min(edge.x,edge.y));",
      "float grain=fract(sin(dot(floor(tile),vec2(23.51,68.17)))*1357.4);",
      stone?"diffuseColor.rgb*=mix(vec3(.75,.81,.94),vec3(1.16,1.08,.99),smoothstep(-shrineWidth,shrineWidth,stonePoint.y));":
        "diffuseColor.rgb*=.96+.065*grain-.16*joint;",
      "float rim=shrineWidth-abs(stonePoint.y);",
      "float brass=1.-smoothstep(.014,.055,min(abs(rim-.72),abs(rim-1.13)));",
      "diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.37,.15),.74*brass);"
    ].join("\n"));
  };
}

function rcShrineCliffs(T,scene,course,land,limestone,clock,texture,time,treeSites){
  const pillars=[],falls=[],matrix=new T.Object3D();
  for(const side of [-1,1])for(let j=0;j<11;j++){
    const s=course.distance((j+.28+.13*Math.sin(j*4.1+side))/11);
    for(let k=0;k<4;k++){
      const u=(s+k*3.3-course.start)/(course.end-course.start);
      const p=land.terrain(u,.26+.13*Math.sin(j*2.73+side)**2+.035*k,side);
      const radius=2.7+1.4*Math.sin(j*6.8+k*1.6)**2;
      const height=12+6*Math.sin(j*3+side)+4*Math.cos(k*1.81);
      matrix.position.set(p.x,p.y+height*.46-1.4,p.z);matrix.rotation.set(0,p.yaw+.25*k,.035*Math.sin(j));
      matrix.scale.set(radius,height,radius*.85);matrix.updateMatrix();pillars.push(matrix.matrix.clone());
      if(k===0 && j%3!==2){
        treeSites.push({pos:{x:p.x,y:p.y+height*.96-1.7,z:p.z},height:8.4+2.8*Math.cos(j*1.7+side),flip:j%2?1:-1});
      }
      if(k!==0 || j%3!==1)continue;
      matrix.position.set(p.x-side*radius*.74*Math.sin(p.yaw),p.y+height*.46-2,p.z-side*radius*.74*Math.cos(p.yaw));
      matrix.rotation.set(0,p.yaw,0);matrix.scale.set(radius*.79,height*1.05,1);matrix.updateMatrix();falls.push(matrix.matrix.clone());
    }
  }
  const tint=time==="night"?0x868ea2:time==="dusk"?0xb2a5bd:0xe2e5df;
  const rock=new T.InstancedMesh(new T.CylinderGeometry(.74,1,1,7,1),
    new T.MeshLambertMaterial({map:limestone,color:tint,flatShading:true}),pillars.length);
  pillars.forEach((m,i)=>rock.setMatrixAt(i,m));scene.add(rock);
  const sheet=document.createElement("canvas");sheet.width=96;sheet.height=128;
  const g=sheet.getContext("2d");
  for(let x=0;x<96;x++){
    const strength=Math.sin(Math.PI*x/96)**.55;
    for(let y=0;y<128;y+=2){
      const ripples=.46+.25*Math.cos(y*Math.PI/64+x*.25)+.14*Math.cos(x*1.723+Math.sin(y*Math.PI/32));
      g.fillStyle="rgba(220,247,255,"+(strength*ripples).toFixed(3)+")";g.fillRect(x,y,1,2);
    }
  }
  const waterMap=texture(sheet);waterMap.wrapT=T.RepeatWrapping;
  const water=new T.MeshBasicMaterial({map:waterMap,transparent:true,depthWrite:false,side:T.DoubleSide,color:tint});
  water.onBeforeCompile=s=>{
    s.uniforms.flowTime=clock;
    s.vertexShader="uniform float flowTime;\n"+s.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\nvMapUv.y+=flowTime*.60;");
  };
  const spouts=new T.InstancedMesh(new T.PlaneGeometry(1,1),water,falls.length);
  falls.forEach((m,i)=>spouts.setMatrixAt(i,m));scene.add(spouts);
}


// Small, identifiable scenes on the outer bank. Both cameras use the same
// silhouettes, colours, station and clock. Local coordinates are metres.
function rcIslandTableau(race) {
  const slug=RC_PARA_SLUG[race.region],festival=RC_ISLAND_FESTIVALS[race.region];
  const kind=slug==="caldera"?"vent":festival || slug==="grandclock"?"kite":
    slug==="mistlake" || slug==="lumina"?"sail":"bird";
  const facets=[];
  const face=(color,...pts)=>facets.push({color,pts});
  // Encode moving extremities in the fourth component. Roots stay fixed.
  if(kind==="sail"){
    const bow=[7,1,0],stern=[-5,.8,0];
    for(const side of [-1,1]){
      face(side>0?"#80553e":"#4d3331",bow,[3,1,2*side],[-4,.9,1.7*side],stern,[-3,-.45,0],[3,-.5,0]);
      face("#c3a170",bow,[3,1.12,2*side],[-4,1,1.7*side],stern);
    }
    face("#47392e",[-.28,.8,0],[.06,.8,0],[.04,10.8,0],[-.15,10.8,0]);
    face("#fff0c8",[.2,10.2,0],[3.9,4.1,1.05],[5.2,2,.28],[.2,2.05,0]);
    face("#cdbb91",[.2,10.2,0],[.6,4.2,1.3],[3.9,4.1,1.05]);
    face("#ac6947",[-.5,8.3,0],[-.5,2,.1],[-4.75,2.25,-.35]);
    // Sailcloth panels follow the bellied leech. Pick out the boom and
    // the gunwale against the lake when the bow turns into silhouette.
    for(let j=1;j<=5;j++){
      const u=j/6,right=.2+5*u,y=10.2-8.2*u,belly=.4*Math.sin(Math.PI*u);
      face("#e3c99f",[.2,y,.12+belly],[right,y-.28,.38+belly],[right-.04,y-.40,.38+belly],[.2,y-.10,.12+belly]);
    }
    for(const side of [-1,1]){
      face("#bca883",[-4,1,1.72*side],[3,1.15,2.02*side],[6.9,1,0],[3,.92,2.0*side],[-4,.81,1.7*side]);
      face("#6d5d4e",[-.16,10.4,0],[-.07,10.4,0],[-4.7,1,.8*side],[-4.8,1,.8*side]);
    }
    face("#6d513b",[.12,2.08,0],[5.5,1.96,.28],[5.5,1.78,.28],[.12,1.88,0]);
    face("#f2b667",[-.12,10.7,0],[-3.1,10.3,0,1],[-.12,10.1,0]);
  }else if(kind==="kite"){
    const silk=festival?.silk||"#943f35",brass=festival?.trim||"#d8ad62";
    face(silk,[0,3.6,0],[-3.4,.6,0,1],[0,-2.6,0]);
    face(brass,[0,3.6,0],[0,-2.6,0],[3.4,.6,0,1]);
    face("#fbebc5",[0,1.9,.08],[-.9,.5,.08],[0,-.45,.08],[.9,.5,.08]);
    for(const side of [-1,1])for(let j=0;j<4;j++){
      const a=[side*(1.3+.5*j),-1.55-j*1.2,0,j*.35+.15],b=[side*(1.8+.5*j),-2.75-j*1.2,0,j*.35+.5];
      face(j%2?silk:brass,a,[a[0]+.32,a[1],0,a[3]], [b[0]+.20,b[1],0,b[3]],b);
    }
  }else if(kind==="bird"){
    face("#5f5044",[2.3,.1,0],[.4,.5,.45],[-2.2,0,0],[.4,.5,-.45]);
    for(const side of [-1,1]){
      const wrist=[.2,.7,2*side,.42], tip=[-1.7,1.15,4.4*side,1];
      face("#706555",[1,.2,0],wrist,tip,[-1.1,.15,1.5*side,.28],[-1,.12,0]);
      face("#d7c6a9",wrist,tip,[-1.1,.15,1.5*side,.28]);
    }
  }else{
    // Wind carries small incandescent drops off the existing basalt face.
    // A feathered envelope keeps the hot core inside each drop at close range.
    for(let j=1;j<=26;j++){
      const r=j%5===0?.24:.085+.06*(j%3),h=r*(j%5===0?3.3:1.65);
      face(j%5===0?"#ff963e":"#ffc26b",[-r,-h,0,j],[r,-h,0,j],[r,h,0,j],[-r,h,0,j]);
    }
  }
    let ember=null;
  if(kind==="vent"){
    ember=document.createElement("canvas");ember.width=ember.height=32;
    const pen=ember.getContext("2d"),glow=pen.createRadialGradient(16,16,0,16,16,16);
    glow.addColorStop(0,"#fff9ce");glow.addColorStop(.20,"#ffdd8e");glow.addColorStop(.43,"#ff9739bf");glow.addColorStop(1,"#fa4f0700");
    pen.fillStyle=glow;pen.fillRect(0,0,32,32);
  }
  const stations=[.085,.29,.48,.685,.87];
  function point(out,vertex,t,i){
    const [x,y,z,k=0]=vertex,phase=t+i*1.71;
    let dx=0,dy=0,dz=0;
    if(kind==="vent" && k){
      const cycle=phase*.53+k*.381966,age=cycle-Math.floor(cycle),angle=k*2.39996;
      const spread=(4+k%4)*age;
      dx=spread*Math.cos(angle);dz=spread*Math.sin(angle);
      dy=.25+4*age*(1-age)*(2.5+k%5);
    }else if(kind==="sail"){
      dy=.22*Math.sin(phase*1.7)+.029*x*Math.sin(phase*.88);
      dx=.13*y*Math.sin(phase*.75);dz=k*Math.sin(phase*4);
    }else if(kind==="kite"){
      dx=2.1*Math.sin(phase*.62)+k*.85*Math.sin(phase*3+k);
      dy=12+1.25*Math.sin(phase*.82)+.14*x*Math.cos(phase*.62);
      dz=2.2*Math.cos(phase*.62);
    }else if(kind==="bird"){
      dx=7*Math.sin(phase*.38);dz=4*Math.cos(phase*.38);
      dy=10+2*Math.sin(phase*.52)+k*(.5+1.5*Math.sin(phase*3.1));
    }
    out[0]=x+dx;out[1]=y+dy;out[2]=z+dz;return out;
  }
  return {kind,facets,stations,point,ember};
}
function rcTableauChase(T,scene,tableau,course,land,width,texture){
  const positions=[],colors=[],local=[],basis=[],indices=[],uv=[];
  for(const [i,progress] of tableau.stations.entries())for(const side of [-1,1]){
    const distance=course.distance(progress+(side>0?.037:0));
    const station=course.point(distance,side*(width+(course.survey?96:tableau.kind==="sail"?38:22)));
    if(course.survey)station.y+=9;
    if(tableau.kind==="sail")station.y=-5.4;
    if(tableau.kind==="vent")Object.assign(station,land.terrain((distance-course.start)/(course.end-course.start),.56,side));
    const scale=(tableau.kind==="sail"?.74:.82)+.18*Math.sin(i*3+side);
    const cs=scale*Math.cos(station.yaw),sn=scale*Math.sin(station.yaw);
    for(const {color,pts} of tableau.facets){
      const first=positions.length/3,c=new T.Color(color);
      if(tableau.ember)uv.push(0,0,1,0,1,1,0,1);
      for(const [x,y,z,k=0] of pts){
        positions.push(station.x+x*cs+z*sn,station.y+y*scale,station.z-x*sn+z*cs);
        local.push(x,y,z,k);basis.push(cs,sn,scale,(i+side*.22)*1.71);colors.push(c.r,c.g,c.b);
      }
      for(let j=1;j<pts.length-1;j++)indices.push(first,first+j,first+j+1);
    }
  }
  // One static buffer for both banks. Only the scene clock changes each frame.
  const geo=new T.BufferGeometry(),clock={value:0};
  for(const [name,data,size] of [["position",positions,3],["color",colors,3],["localPoint",local,4],["siteBasis",basis,4]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
  geo.setIndex(indices);
  const motion={
    sail:"d.y=.22*sin(t*1.7)+.029*p.x*sin(t*.88); d.x=.13*p.y*sin(t*.75); d.z=k*sin(t*4.);",
    bird:"d.x=7.*sin(t*.38);d.z=4.*cos(t*.38);d.y=10.+2.*sin(t*.52)+k*(.5+1.5*sin(t*3.1));",
    kite:"d.x=2.1*sin(t*.62)+k*.85*sin(t*3.+k);d.y=12.+1.25*sin(t*.82)+.14*p.x*cos(t*.62);d.z=2.2*cos(t*.62);",
    vent:"if(k>0.){float a=fract(t*.53+k*.381966),r=(4.+mod(k,4.))*a;d=vec3(r*cos(k*2.39996),.25+4.*a*(1.-a)*(2.5+mod(k,5.)),r*sin(k*2.39996));}"
  };
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  if(tableau.ember){
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    mat.map=texture(tableau.ember);mat.transparent=true;mat.depthWrite=false;mat.blending=T.AdditiveBlending;mat.forceSinglePass=true;
  }
  mat.customProgramCacheKey=()=>"course-tableau-"+tableau.kind+(course.survey?"-built":"");
  mat.onBeforeCompile=shader=>{
    shader.uniforms.siteTime=clock;
    if(course.survey)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'if(vFogDepth<45.)discard;\n#include <opaque_fragment>');
    shader.vertexShader="uniform float siteTime; attribute vec4 localPoint,siteBasis;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n{vec3 p=localPoint.xyz,d=vec3(0.);float k=localPoint.w,t=siteTime+siteBasis.w;"+motion[tableau.kind]+
      "transformed+=vec3(d.x*siteBasis.x+d.z*siteBasis.y,d.y*siteBasis.z,-d.x*siteBasis.y+d.z*siteBasis.x);"+
      // A bird or kite crossing right in front of the lens would fill the frame
      // with one flat triangle. Fold it away before it gets that close.
      (tableau.kind==="vent" || course.survey?"":"vec3 hub=position-vec3(p.x*siteBasis.x+p.z*siteBasis.y,(p.y-"+(tableau.kind==="sail"?"4.":"11.")+")*siteBasis.z,-p.x*siteBasis.y+p.z*siteBasis.x);"+
        "transformed=mix(hub,transformed,smoothstep(17.,30.,distance(hub,cameraPosition)));")+"}");
  };
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;scene.add(mesh);
  return t=>{clock.value=t;};
}
function rcTableauBroadcast(ctx,tableau,xAt,w,h,t){
  const out=[];
  for(const [i,station] of tableau.stations.entries()){
    const x=xAt(station),unit=h*(.0042+.0005*Math.sin(i*3-1));
    if(x< -35 || x>w+35)continue;
    const y=h*(tableau.kind==="sail"?.61:tableau.kind==="vent"?.65:.57);
    for(const {color,pts} of tableau.facets){
      if(tableau.ember){
        tableau.point(out,pts[0],t,i-.22);
        const sw=unit*(pts[1][0]-pts[0][0]),sh=unit*(pts[2][1]-pts[0][1]);
        ctx.drawImage(tableau.ember,x+unit*(out[0]+.48*out[2]),y-unit*(out[1]-.19*out[2])-sh,Math.max(1,sw),Math.max(1.5,sh));
        continue;
      }
      ctx.beginPath();pts.forEach((v,j)=>{
        tableau.point(out,v,t,i-.22);
        const px=x+unit*(out[0]+.48*out[2]),py=y-unit*(out[1]-.19*out[2]);
        if(j)ctx.lineTo(px,py);else ctx.moveTo(px,py);
      });
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
  }
}

function rcPassingLight(material,clock,time){
  const key=material.customProgramCacheKey();
  const previous=material.onBeforeCompile.bind(material);
  material.customProgramCacheKey=()=>key+"-passing-light-"+time;
  material.onBeforeCompile=shader=>{
    previous(shader);
    shader.uniforms.lightClock=clock;
    shader.vertexShader="varying vec2 lightSite;\n"+shader.vertexShader.replace("#include <worldpos_vertex>",
      "#include <worldpos_vertex>\nlightSite=(modelMatrix*vec4(transformed,1.)).xz;");
    shader.fragmentShader="varying vec2 lightSite; uniform float lightClock;\n"+shader.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\nfloat along=dot(lightSite,vec2(.039,.021)); float across=dot(lightSite,vec2(-.015,.046));"+
      "float light=smoothstep(-.65,.77,sin(along+lightClock*.09+.8*sin(across))+.47*sin(across*1.6-lightClock*.06));"+
      (time==="night"||time==="dusk"?"diffuseColor.rgb*=mix(vec3(.83,.86,.96),vec3(1.04,1.04,1.09),light);":
      "diffuseColor.rgb*=mix(vec3(.72,.80,.91),vec3(1.12,1.07,.99),light);"));
  };
}

// 第五話の白兎神域。通常の五会場・五時間帯の画像キャッシュには入れない。
// 取材中は石の参道。本番と保存した中継には、招待状を手にした人が集まる。
const rcShintoPrints=(()=>{
  const images=new Map();
  function get(key){
    if(!images.has(key)){
      const im=new Image();
      im.src='images/story/late/shinto_'+key+'.webp';
      images.set(key,im);
    }
    return images.get(key);
  }
  return race=>{
    if(!race?.shintoProgram||race.region!=='白兎神域地域')return null;
    return {road:get('road'),cheer:race.shintoProgram==='final'?get('cheer'):null};
  };
})();

function rcShintoHorizon(T,scene,vista,course,texture){
  // 実況で使う、朝の社から海へ下る横長の原画。逆側でも夜のラパンに切り替えない。
  const sky=texture(vista),geo=new T.CylinderGeometry(740,740,course.survey?2480:1536,160,1,true);
  const yaw=course.point(course.distance(1),0).yaw;
  const uv=geo.attributes.uv,pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    uv.setXY(i,3.542+3*yaw/Math.PI-6*uv.getX(i),(pos.getY(i)+236)/280);
  }
  sky.wrapS=T.MirroredRepeatWrapping;
  const mat=new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false,depthWrite:false});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',[
      '#include <map_fragment>',
      'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.85,.92),.19);',
      'float cap=smoothstep(.88,1.00,vMapUv.y);',
      'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.36,.72),cap);',
      'diffuseColor.rgb=mix(vec3(.70,.91,.96),diffuseColor.rgb,smoothstep(-.03,.11,vMapUv.y));'
    ].join('\n'));
  };
  const dome=new T.Mesh(geo,mat);
  dome.renderOrder=-50;
  scene.add(dome);
  return dome;
}

function rcShintoStands(T,scene,course,width,cheer,texture,invites=[]){
  // 走路の向こうの階段をコースに沿わせる。カメラ側の手前には席を作らない。
  const crowd=texture(cheer);
  crowd.anisotropy=4;crowd.wrapS=T.RepeatWrapping;
  const cloth=new T.MeshBasicMaterial({map:crowd,alphaTest:.42,color:0xb6b6c5});
  const wood=new T.MeshStandardMaterial({color:0x582c20,roughness:.72});
  const brass=new T.MeshStandardMaterial({color:0xf4bd69,roughness:.49,metalness:.38});
  function bank(start,end,count){
    const units=count*12,from=course.distance(start),to=course.distance(end);
    const pier=course.survey?.section((start+end)*.5)===0;
    const lift=pier?1.65:0;
    function strip(a,b,material){
      const xyz=[],uv=[],indices=[];
      for(let i=0;i<=units;i++){
        const u=i/units,station=T.MathUtils.lerp(from,to,u);
        for(const [side,h,v] of [a,b]){
          const p=course.point(station,-width-side);
          xyz.push(p.x,p.y+h+lift,p.z);uv.push(u*count,v);
        }
        const j=2*i;
        if(i>0)indices.push(j-2,j,j-1,j,j+1,j-1);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(indices);g.computeVertexNormals();
      scene.add(new T.Mesh(g,material));
    }
    strip([2.85,-.48,.07],[8.1,7.6,.955],cloth);
    strip([2.98,-13,0],[2.98,-.20,1],wood);
    if(pier){
      // 海岸の観客席は桟橋。潮の上に厚い縁と金具を出し、端から見える木口も塞ぐ。
      strip([2.93,-1.1,0],[2.93,-.96,1],brass);
      const sideWood=new T.MeshStandardMaterial({color:0x683822,roughness:.81,side:T.DoubleSide});
      for(const d of [from,to]){
        const a=course.point(d,-width-2.98),b=course.point(d,-width-8.1);
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute([
          a.x,a.y-1,a.z,b.x,b.y-1,b.z,a.x,a.y+lift-.45,a.z,b.x,b.y+lift+7.1,b.z
        ],3));
        g.setIndex([0,1,2,2,1,3]);g.computeVertexNormals();scene.add(new T.Mesh(g,sideWood));
      }
      for(let i=0;i<=10;i++){
        const p=course.point(T.MathUtils.lerp(from,to,i/10),-width-2.65);
        const peg=new T.Mesh(new T.CylinderGeometry(.19,.23,2.65,7),wood);
        peg.position.set(p.x,p.y+.47,p.z);scene.add(peg);
      }
    }
    strip([2.79,-.25,0],[2.79,-.13,1],brass);
  }
  const specials=course.survey?course.survey.plans.flatMap((plan,i)=>plan.stands.filter(m=>m.ok).map(m=>{
    const u=course.survey.uAt(i,ShintoWorks.site(m.post));
    return [u-.012,u+.012];
  })):[];
  if(course.survey){
    for(const [a,b] of specials)bank(a,b,2);
    bank(-.038,.057,6);
    bank(.832,1.05,15);
  }else{
    bank(-.06,.15,5);
    bank(.23,.37,4);
    bank(.59,.70,3);
    bank(.79,1.095,8);
  }
  // 前列と後列で別の速さで旗が揺れる。島で手渡した招待状だけが紙飛行機になって上がる。
  const seats=[];
  for(const [a,b] of course.survey?[[-.03,.05],[.84,1.05],...specials]:[[-.04,.14],[.24,.36],[.60,.69],[.8,1.06]]){
    const n=Math.ceil((b-a)*62);
    for(let i=0;i<n;i++){
      const u=a+(i+.37+.23*Math.sin(i*62))/(n)*(b-a),upper=i%3!==1;
      const spot=course.point(course.distance(u),-width-(upper?6.9:4.26));
      if(course.survey?.section(u)===0)spot.y+=1.65;
      seats.push({u,spot,upper,phase:u*78});
    }
  }
  const flag=new T.Shape();
  flag.moveTo(-.028,-.22);flag.lineTo(.028,-.22);flag.lineTo(.028,.69);
  flag.lineTo(1.09,.45);flag.lineTo(.96,1.05);flag.lineTo(-.028,1.32);flag.closePath();
  const clothRed=new T.MeshBasicMaterial({side:T.DoubleSide,color:0xd5292a});
  const flags=new T.InstancedMesh(new T.ShapeGeometry(flag),clothRed,seats.length);
  flags.frustumCulled=false;scene.add(flags);
  const pivot=new T.Object3D(),letters=[];
  if(invites.length){
    const fold=new T.BufferGeometry();
    const tip=[1.45,.19,0],tail=[-.63,0,0],left=[-.82,.36,-.64],right=[-.82,.46,.64],bottom=[-.61,-.42,0];
    fold.setAttribute('position',new T.Float32BufferAttribute([...left,...tail,...tip,...tail,...right,...tip,...bottom,...tip,...tail],3));
    fold.setAttribute('color',new T.Float32BufferAttribute([
      1,.92,.68, .82,.73,.55, 1,1,1, 1,1,.9, 1,1,1, 1,1,1, .46,.44,.47, 1,.94,.9, .79,.66,.56
    ],3));
    const paper=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
    for(const [i,id] of invites.slice(0,8).entries()){
      const u=rcShintoSeat(i),p=course.point(course.distance(u),-width-7.7);
      const m=new T.Mesh(fold,paper);m.name='招待状 '+id;
      letters.push({p,m,u});scene.add(m);
    }
  }
  return (seconds,lead,eye)=>{
    // 逆向きのカメラでは桟敷の裏。客の手を離れて小旗だけが宙に残るのを防ぐ。
    const facing=p=>(eye.x-p.x)*Math.sin(p.yaw)+(eye.z-p.z)*Math.cos(p.yaw)>1;
    for(let i=0;i<seats.length;i++){
      const {u,spot:p,upper,phase}=seats[i];
      const wave=seconds?Math.sin(4.3*seconds+phase):0;
      const loud=seconds?1-T.MathUtils.smoothstep(Math.abs(u-lead),0,.056):0;
      pivot.position.set(p.x,p.y+(upper?5.61:1.94)+.31*loud,p.z);
      pivot.rotation.set(0,p.yaw+.23*wave,wave*(.26+.39*loud)-.22);
      pivot.scale.setScalar(facing(p)?.68+.19*Math.abs(Math.sin(phase)):0);
      pivot.updateMatrix();flags.setMatrixAt(i,pivot.matrix);
    }
    flags.instanceMatrix.needsUpdate=true;
    for(const {p,m,u} of letters){
      const phase=seconds?Math.sin(3.8*seconds+u*44):0;
      const rise=seconds?1-T.MathUtils.smoothstep(Math.abs(u-lead),0,.055):.7;
      m.visible=facing(p);
      m.position.set(p.x,p.y+5.7+1.72*rise+.29*phase,p.z);
      m.rotation.set(-.45,p.yaw-.19,.14+.15*phase);
    }
  };
}
function rcShintoSeat(i){
  return [1.008,.989,1.024,.972,.945,.927,.893,.868][i];
}
function rcShintoGallery(ctx,xAt,h,seconds,lead,invites=[]){
  for(let i=0;i<Math.min(invites.length,8);i++){
    const u=rcShintoSeat(i),x=xAt(u);
    const distance=Math.min(1,Math.abs(lead-u)/.055);
    const lift=seconds?1-distance*distance*(3-2*distance):.7;
    const wave=seconds?Math.sin(3.8*seconds+u*44):0;
    ctx.save();ctx.translate(x,h*(.625-.037*lift+.009*wave));ctx.rotate(-.16-.14*wave);
    const scale=h*.001;ctx.scale(scale,scale);
    ctx.beginPath();ctx.moveTo(-19,-10);ctx.lineTo(22,-6);ctx.lineTo(-15,10);ctx.lineTo(-14,1);
    ctx.closePath();ctx.fillStyle='#fff6de';ctx.fill();ctx.strokeStyle='#6a433066';ctx.stroke();
    ctx.beginPath();ctx.moveTo(-15,10);ctx.lineTo(22,-6);ctx.lineTo(-9,0);
    ctx.closePath();ctx.fillStyle='#ae926a';ctx.fill();
    ctx.restore();
  }
}
