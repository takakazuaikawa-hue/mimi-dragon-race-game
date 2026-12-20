// 設営した会場の中継。上空図、横中継、追走は同じ杭の座標と区間の弧長を読む。
(function(root){
  'use strict';
  const W=root.ShintoWorks,cache=new Map();
  const file=id=>'images/story/late/course_'+id+'.webp';
  function asset(id){
    if(!cache.has(id)){const im=new Image();im.src=file(id);cache.set(id,im)}
    return cache.get(id);
  }
  const obstacles=['islet','crag','karst'];
  const emblems=new Map();
  function emblem(id){
    if(!emblems.has(id)){
      const im=new Image();im.src='images/dragons/'+id+'.png';emblems.set(id,im);
    }
    return emblems.get(id);
  }
  function badge(ctx,im,x,y,r){
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    ctx.beginPath();ctx.arc(0,0,.945,0,Math.PI*2);const sun=ctx.createLinearGradient(0,-1,0,1);
    sun.addColorStop(0,'#314963');sun.addColorStop(.51,'#d6e8df');sun.addColorStop(1,'#416579');
    ctx.fillStyle=sun;ctx.fill();
    ctx.lineWidth=.105;ctx.strokeStyle='#ffdb78';ctx.stroke();ctx.clip();
    const h=1.94*im.naturalHeight/im.naturalWidth;
    ctx.drawImage(im,-.97,-h/2,1.94,h);ctx.restore();
  }
  function warm(){
    for(const d of W.sections)for(const id of d.workers)emblem(id);
    root.ShintoStreet?.warm();
    for(const k of ['water','sanctuary','grit','basalt','tiles','street',...obstacles])asset(k);
    for(const d of W.sections){asset(d.id+'_view');asset(d.id)}
  }
  function chart(survey,p){
    const i=survey.section(p);
    if(i<0)return 0;
    const l=survey.sectionsAt[i];
    return survey.plans[i].curve((p-l.a)/(l.b-l.a));
  }
  // 中継の進み具合。白い端が現在地、金の小点が施工した場所。
  function line(c,route,l,r,y,p){
    const x=t=>l+t*(r-l),v=t=>y+chart(route,t)*.32;
    c.lineCap='round';c.lineJoin='round';
    function draw(a,b,width,tint){
      c.beginPath();c.moveTo(x(a),v(a));
      for(let t=a+.005;t<b;t+=.005)c.lineTo(x(t),v(t));
      c.lineTo(x(b),v(b));c.strokeStyle=tint;c.lineWidth=width;c.stroke();
    }
    draw(0,1,6,'#081223b5');draw(0,1,3.5,'#bcab82');
    route.sectionsAt.forEach((leg,i)=>{
      draw(leg.a,leg.b,3.5,['#30deef','#ff9950','#9daaff'][i]);
      for(const brace of W.posts(route.plans[i])){
        const t=route.uAt(i,W.site(brace-1));
        c.beginPath();c.arc(x(t),v(t),4,0,Math.PI*2);
        c.fillStyle='#ffe182';c.fill();c.strokeStyle='#492410';c.lineWidth=1.3;c.stroke();
      }
    });
    draw(0,W.clamp(p,0,1),1.65,'#fff');
    return v;
  }
  // 横中継。コース上に固定した赤い旗は、同じ区間を巻き戻しても同じ順に現れる。
  function broadcast(c,route,p,xAt,w,h,t,scroll){
    const i=route.section(p);
    for(let j=0;j<3;j++){
      const strength=route.mix(p,j);
      if(!strength)continue;
      const im=asset(W.sections[j].id+'_view');if(!im.naturalWidth)continue;
      const part=route.sectionsAt[j],u=W.clamp((p-part.a)/(part.b-part.a),0,1);
      const sw=Math.max(1.28*w,h*im.width/im.height),sh=sw*im.height/im.width;
      c.save();c.globalAlpha=strength;
      c.drawImage(im,-(sw-w)*(.04+u*.92),-(sh-h)*.44,sw,sh);
      if(j===0){
        c.lineCap='round';
        for(let d=0;d<96;d++){
          const f=(d*.618033)%1,x=((d*227-scroll*(.2+f*.8))%(w+46)+(w+46))%(w+46)-23;
          const y=h*(.65+f*.34)+Math.sin(t*2.3+d)*1.7;
          c.beginPath();c.moveTo(x,y);c.lineTo(x+4+12*f,y-.6);
          c.strokeStyle='rgba(250,250,238,'+(.22+.21*Math.cos(t*3.2+d*16))+')';
          c.lineWidth=.7+f;c.stroke();
        }
      }
      const feature=asset(obstacles[j]);
      if(feature.naturalWidth)for(const [left,along,size] of W.sections[j].rocks){
        const at=route.uAt(j,along/100),x=xAt(at);
        if(x< -w||x>2*w)continue;
        const right=left>50+chart(route,at);
        const span=h*[.64,.45,.28][j]*(size/10);
        const high=span*feature.height/feature.width;
        c.save();c.translate(x,h*[.594,.68,1.22][j]);if(right)c.scale(-1,1);
        c.drawImage(feature,-span*.5,-high,span,high);c.restore();
      }
      const y=h*(j===2?.81:.86)+chart(route,p)*.0018*h;
      for(let k=0;k<5;k++){
        const at=route.uAt(j,W.site(k)),x=xAt(at);
        if(x<-45||x>w+45)continue;
        const stand=route.plans[j].stands.find(m=>m.post===k&&m.ok);
        if(stand){
          const im=emblem(stand.id);
          if(im.naturalWidth)badge(c,im,x,y-h*.14,Math.max(17,h*.065));
        }
        const gold=W.posts(route.plans[j]).includes(k+1);
        c.save();c.translate(x,y-h*.11);
        c.strokeStyle='#4a2519';c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.lineTo(0,h*.11);c.stroke();
        c.fillStyle=gold?'#d69220':'#a92822';c.beginPath();c.moveTo(0,0);c.lineTo(30,4+Math.sin(t*6)*2);c.lineTo(0,21);c.fill();
        c.fillStyle='#fff9da';c.font='bold 11px sans-serif';c.textAlign='center';c.fillText(String(k+1),8,13);c.restore();
      }
      c.restore();
    }
    const street=asset('street');
    const near=W.between(p,.823,.84)*(1-W.between(p,.917,.955));
    if(near>0&&street.naturalWidth){
      const height=h*1.075,width=height*street.width/street.height;
      c.save();c.globalAlpha=near;
      const u=W.clamp((p-.823)/.132,0,1);
      const left=(w-width)*(.01+.98*u);
      c.drawImage(street,left,-h*.038,width,height);
      for(const f of root.ShintoStreet.stalls(route)){
        const x=left+width*(f.u-.823)/.132;
        if(x<0||x>w)continue;
        const y=h*.221;
        c.fillStyle='#593520';c.fillRect(x-.055*h,y-2,2,.38*h);
        c.drawImage(root.ShintoStreet.banner(f.id).canvas,x-.05*h,y,.1*h,.267*h);
      }
      c.restore();
    }
    return i;
  }
  function bind(material,key,prepare){
    const previous=material.onBeforeCompile.bind(material),stamp=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>stamp+'-'+key;
    material.onBeforeCompile=(shader,renderer)=>{previous(shader,renderer);prepare(shader)};
  }
  function horizon(T,dome,course,texture,refresh,alive){
    const shrine=asset('sanctuary');
    function paintShrine(){
      if(!alive())return;
      dome.material.map.image=shrine;dome.material.map.needsUpdate=true;refresh();
    }
    if(shrine.naturalWidth)paintShrine();else shrine.addEventListener('load',paintShrine,{once:true});
    const maps=W.sections.map(d=>{
      const im=asset(d.id+'_view');
      const map=texture(im.naturalWidth?im:dome.material.map.image);
      map.wrapS=T.MirroredRepeatWrapping;
      if(!im.naturalWidth)im.addEventListener('load',()=>{if(alive()){map.image=im;map.needsUpdate=true;refresh()}},{once:true});
      return map;
    });
    // 不透明な家並みと岩の後ろは奥行き判定に任せる。空は見える部分だけ描く。
    dome.renderOrder=50;
    const weights=new T.Vector3();
    bind(dome.material,'builtPanorama',shader=>{
      Object.assign(shader.uniforms,{lagoon:{value:maps[0]},caldera:{value:maps[1]},gorge:{value:maps[2]},weights:{value:weights}});
      shader.fragmentShader='uniform vec3 weights; uniform sampler2D lagoon,caldera,gorge;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 loc=vec2(.51+.448*(vMapUv.x-2.042)+weights.y*.157+weights.z*.12,.502+.442*(2./(1.+exp(-1.49*(vMapUv.y-.84)))-1.));
        vec3 land=vec3(0.);
        if(weights.x>0.)land+=texture2D(lagoon,loc).rgb*weights.x;
        if(weights.y>0.)land+=texture2D(caldera,loc).rgb*weights.y;
        if(weights.z>0.)land+=texture2D(gorge,loc).rgb*weights.z;
        float dose=min(1.,weights.x+weights.y+weights.z);
        if(dose<1.){
          vec2 shrineUV=vec2(.33+.467*(vMapUv.x-2.042),.578+.42*(2./(1.+exp(-2.31*(vMapUv.y-.84)))-1.));
          vec3 shrine=mix(texture2D(map,shrineUV).rgb,vec3(.62,.69,.78),.017);
          land+=mix(shrine,vec3(.12,.36,.78),smoothstep(1.56,2.64,vMapUv.y))*(1.-dose);
        }
        // 回り込んだ画角は原画より高い空まで見える。火山の上空にある雲を継ぐ。
        float highSky=smoothstep(1.15,1.91,vMapUv.y);
        if(highSky>0.){
          float arcU=.31+.245*sin(2.1*(vMapUv.x-2.042));
          float arcV=.867+.121*smoothstep(1.14,2.92,vMapUv.y);
          vec3 clouds=texture2D(caldera,vec2(arcU,arcV)).rgb;
          land=mix(land,clouds,highSky);
        }
        diffuseColor.rgb=land;
      `).replace('smoothstep(.88,1.00,vMapUv.y)','smoothstep(2.27,3.73,vMapUv.y)')
        .replace('smoothstep(-.03,.11,vMapUv.y)','smoothstep(-.03-.37*dose,.11+.08*dose,vMapUv.y)');
    });
    const s=course.survey;
    // 一つ目の鈴の助走位置は海岸の起点からわずか２m。停まった画面に神域を二重写しにしない。
    return p=>weights.set(p<s.sectionsAt[0].a?W.between(p,0,.036):
      (1-W.between(p,s.sectionsAt[0].b-.018,s.sectionsAt[0].b+.018)),s.mix(p,1),s.mix(p,2));
  }
  // 海は浅瀬の水面、山は石組み、渓谷は翼のない竜のための吊り橋。
  function ground(T,dirt,course,texture,clock,refresh,alive){
    const s=course.survey;
    function swatch(key,box){
      const im=asset(key),[x,y,w,h]=box,canvas=document.createElement('canvas');
      canvas.width=canvas.height=key==='tiles'?512:1024;
      const ctx=canvas.getContext('2d'),map=texture(canvas);
      map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
      map.anisotropy=4;
      const load=()=>{
        if(!alive())return;
        ctx.drawImage(im,x*im.width,y*im.height,w*im.width,h*im.height,0,0,canvas.width,canvas.height);
        map.needsUpdate=true;refresh();
      };
      ctx.fillStyle=key==='water'?'#16a4af':'#946b4b';ctx.fillRect(0,0,canvas.width,canvas.height);
      if(im.naturalWidth)load();else im.addEventListener('load',load,{once:true});
      return map;
    }
    const reef=swatch('water',[0,0,1,1]),ridge=swatch('grit',[0,0,1,1]),planks=swatch('tiles',[.505,.005,.49,.489]);
    const paved=s.plans[1].brace,extra=s.plans[1].extra;
    dirt.transparent=true;dirt.forceSinglePass=true;
    bind(dirt,'builtBed',shader=>{
      Object.assign(shader.uniforms,{
        routeLength:{value:s.length},shallow:{value:reef},ridge:{value:ridge},planks:{value:planks},tide:clock,
        stonework:{value:new T.Vector2(paved?s.uAt(1,W.site(paved-1)):-1,extra?s.uAt(1,W.site(extra-1)):-1)},
        edges:{value:new T.Vector4(s.sectionsAt[0].a,s.sectionsAt[1].a,s.sectionsAt[2].a,s.sectionsAt[2].b)}
      });
      shader.fragmentShader=shader.fragmentShader.replace('if(cloudCover>(rank+.5)/16.)discard;',
        'gl_FragColor.a*=1.-smoothstep(143.,350.,vFogDepth);if(vFogDepth>350.)discard;');
      shader.fragmentShader='uniform sampler2D shallow,ridge,planks;uniform vec4 edges;uniform float routeLength,tide;uniform vec2 stonework;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float u=stonePoint.x/routeLength;
        vec2 v=stonePoint;
        float sea=smoothstep(edges.x,edges.x+.018,u)*(1.-smoothstep(edges.y-.019,edges.y,u));
        float mount=smoothstep(edges.y-.019,edges.y,u)*(1.-smoothstep(edges.z-.007,edges.z,u));
        float air=smoothstep(edges.z-.007,edges.z,u)*(1.-smoothstep(edges.w-.01,edges.w,u));
        if(sea>0.){
          vec2 swell=.009*vec2(sin(v.y*1.8+tide*2.6),cos(v.x*1.2+tide*2.3));
          vec3 wave=texture2D(shallow,v*.031+swell).rgb*vec3(.58,.84,.97);
          wave*=.85+.18*cos(v.x*.18+v.y*.26+tide*.9);
          wave+=vec3(.23,.32,.29)*smoothstep(.57,.77,texture2D(shallow,v*.064+swell*2.-tide*.018).g);
          outgoingLight=mix(outgoingLight,wave,sea);
          // 外海との境界。航路の縁を一直線の帯に見せない。
          float shoal=abs(v.y)+1.65*sin(v.x*.16+tide*.83)+.6*sin(v.x*.57-tide);
          diffuseColor.a*=1.-sea*smoothstep(10.,25.,shoal);
        }
        if(mount>0.){
          float paved=1.-smoothstep(.035,.037,min(abs(stonework.x-u),abs(stonework.y-u)));
          vec3 scree=texture2D(ridge,v*.079).rgb;
          vec3 trail=mix(scree*(.77+1.06*texture2D(ridge,vec2(.017*v.x,.029*v.y)).rgb),outgoingLight,paved);
          // 坂の左の切り通し。谷筋と雲の影を地表に固定する。
          float bankShade=6.8*sin(v.x*.036)+3.5*cos(v.x*.105)-11.;
          trail*=mix(vec3(.48,.57,.69),vec3(1.18,1.1,1.),smoothstep(bankShade-2.1,bankShade+1.3,v.y));
          trail*=.97+.14*cos(v.x*.065-v.y*.12);
          outgoingLight=mix(outgoingLight,trail,mount);
        }
        if(air>0.){
          float gapBoard=1.-smoothstep(.018,.039,min(fract(v.x*.58),1.-fract(v.x*.58)));
          float timber=.73+.31*fract(sin(floor(v.x*.58))*718.14)-.46*gapBoard;
          float board=floor(v.x*.58);
          float saw=v.x*.58+sin(v.y*.45+v.x)*.036;
          float plank=fract(v.y*.123+fract(sin(board)*41.27));
          float jointBoard=1.-smoothstep(.0,.009,min(plank,1.-plank));
          vec3 decking=texture2D(planks,vec2(v.y*.084+sin(board)*12.,saw*.152)).rgb;
          float bolt=length(vec2((min(plank,1.-plank)-.027)*8.,(abs(fract(v.x*.58)-.5)-.26)*1.72));
          vec3 bridge=timber*(decking*vec3(1.44,1.2,.94)+vec3(.053,.028,.01))*(1.-jointBoard*.53);
          bridge*=.61+.39*smoothstep(.0,4.,abs(abs(v.y)-21.));
          bridge=mix(bridge,vec3(.084,.06,.049),1.-smoothstep(.058,.084,bolt));
          bridge=mix(bridge,vec3(.84,.46,.12),1.-smoothstep(.038,.08,abs(abs(v.y)-19.5)));
          outgoingLight=mix(outgoingLight,bridge,air);
        }
        // 町家の軒と、頭上を横切る四本の綱の影。地面に固定し、カメラとは独立して動く。
        if(u>.817&&u<.959){
          float mainStreet=smoothstep(.817,.835,u)*(1.-smoothstep(.944,.959,u));
          float lot=floor((v.x+v.y*.31)/15.03);
          float shade=sin(lot*43.)*4.8+3.*cos(lot*9.);
          float houses=smoothstep(9.+shade,10.2+shade,v.y);
          vec4 gaps=abs(vec4(.839,.867,.899,.932)*routeLength-v.x+3.7+v.y*.14);
          float nearest=min(min(gaps.x,gaps.y),min(gaps.z,gaps.w));
          float pennant=1.-smoothstep(.08,1.2,nearest+abs(fract(v.y*.426)-.5)*1.36);
          vec3 shadowed=mix(vec3(1.11,1.02,.92),vec3(.41,.51,.65),houses);
          outgoingLight*=mix(vec3(1.),shadowed*(1.-.32*pennant),mainStreet);
        }
        #include <opaque_fragment>
      `);
    });
    return {reef,ridge,planks,rock:swatch('basalt',[0,0,1,1])};
  }
  function banks(T,scene,course,width,surfaces,clock,texture,refresh,alive,registerStrip){
    const town=root.ShintoStreet.street(T,scene,course,texture,clock,refresh,alive);
    const s=course.survey,at=(i,t,side=0)=>course.point(course.distance(s.uAt(i,t)),side);
    const add=(g,m,p)=>{
      const obj=new T.Mesh(g,m);obj.position.set(p.x,p.y,p.z);scene.add(obj);return obj;
    };
    // 山腹を切り通す道と対岸の盛土。追走時に登り坂や最終直線が空中に浮かないよう、
    // 岩肌は杭の軌道から外側へ広げ、端を谷と海面まで落とす。
    const xyz=[],groundUV=[],faces=[];
    for(const [i,side] of [[1,-1],[1,1],[2,-1],[2,1]]){
      const home=i===2,base=xyz.length/3;
      for(let k=0;k<=130;k++){
        const t=k/130,d=home?s.length*s.sectionsAt[2].b+365*t:s.length*s.uAt(1,t);
        const pt=course.point(d),amp=home?1:W.between(t,0,.15)*(1-W.between(t,.92,1));
        for(let j=0;j<=8;j++){
          const noise=Math.sin(k*.31+side+j*.76)+.36*Math.sin(k*1.79+j)+.22*Math.cos(k+3*j);
          const r=width+4+j*9+Math.min(1,j*.33)*noise*3;
          const shoulder=course.point(d,side*Math.min(26,r));
          const height=home?-.8-j*j*1.2:Math.min(1,j*.62)*amp*(3.2+noise*1.5+4*Math.sin(t*12+side)**2)-1.25-j*j*.76;
          xyz.push(shoulder.x,pt.y+height,shoulder.z+side*Math.max(0,r-26));
          groundUV.push(d/28,r/27);
          if(j&&k){
            const a=base+k*9+j;
            faces.push(a-10,a-9,a,a-10,a,a-1);
          }
        }
      }
    }
    const banks=new T.BufferGeometry();banks.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    banks.setAttribute('uv',new T.Float32BufferAttribute(groundUV,2));banks.setIndex(faces);banks.computeVertexNormals();registerStrip?.(banks);
    const earth=new T.MeshLambertMaterial({map:surfaces.ridge,side:T.DoubleSide,color:0xcfc2ae,transparent:true});
    const gap={value:0};
    earth.forceSinglePass=true;
    bind(earth,'bankMist',shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
        gl_FragColor.a*=1.-smoothstep(143.,340.,vFogDepth);`);
    });
    add(banks,screen(earth,true),{x:0,y:0,z:0});
    // 岩棚の切り口。近景は凹凸のある立体、遠景は現地の稜線に重ねる。
    const talus=new T.IcosahedronGeometry(1,1),stonePos=talus.attributes.position;
    for(let k=0;k<stonePos.count;k++){
      const x=stonePos.getX(k),y=stonePos.getY(k),z=stonePos.getZ(k);
      const scale=.82+.16*Math.cos(14*x+6*y)+.19*Math.sin(7*y+8*z);
      stonePos.setXYZ(k,x*scale,Math.sign(y)*Math.sqrt(Math.abs(y))*scale,z*scale);
    }
    talus.computeVertexNormals();
    const lava=new T.MeshLambertMaterial({map:surfaces.ridge,color:0x908982,side:T.DoubleSide});
    const debris=[],stoneMaterial=screen(lava,true),part=new T.Object3D(),chunk=16;
    for(const side of [-1,1])for(let j=0;j<160;j++){
      if(j%chunk===0){
        const rocks=new T.InstancedMesh(talus,stoneMaterial,chunk);
        scene.add(rocks);debris.push(rocks);
      }
      const t=.023+j*.0059,r=1.38+Math.cos(7.18*j)*.78;
      const off=25+Math.sin(j*13.7)*1.65;
      const pt=at(1,t,side*off);
      part.position.set(pt.x,pt.y-.61,pt.z);part.rotation.set(.6*j,.33*side*j,.26*j);
      part.scale.set(r*1.37,r*.72,r);
      part.updateMatrix();debris[debris.length-1].setMatrixAt(j%chunk,part.matrix);
    }
    // 溶岩の切り通し。稜線の折れ、途中の棚、崩れた足元を同じ断面でつなぐ。
    // 高低差のある層も地続きに見えるよう、見かけの地層を世界の高さに寄せる。
    const slabs=[],ink=[],strips=[],triangles=[];
    const levels=19,steps=230;
    const noise=(k,j)=>{const v=Math.sin(k*141.67+j*13.63)*34512.45;return v-Math.floor(v)-.5};
    for(const side of [-1,1])for(let k=0;k<=steps;k++){
      const t=k/steps,p=at(1,t,side*(width+4.3));
      const raw=.57+.45*Math.sin(12*t+side)**2+.22*Math.sin(29*t+side)+.15*Math.sin(t*65)+.09*Math.sin(k*1.26);
      const height=raw*(side<0?21:13)*W.between(t,0,.15)*(1-W.between(t,.84,.99));
      let path=0,lastY=0,lastR=0;
      for(let j=0;j<levels;j++){
        const v=j/(levels-1),grain=noise(k+side*3,j);
        const face=Math.min(1,v*1.36);
        const ridge=face*(height+.83*Math.sin(k*4.3)+grain*1.6);
        const y=ridge-1.18-11*W.between(v,.76,1);
        const r=2+v*12+v**4*25+face*(Math.sin(k*.77+v)+1.64*Math.sin(k*.166)+grain*2.1+1.3*Math.sin(14*v));
        if(j)path+=Math.hypot(y-lastY,r-lastR);
        lastY=y;lastR=r;
        const index=slabs.length/3;
        slabs.push(p.x+.44*grain,p.y+y,p.z+side*r);
        strips.push(t*s.sectionsAt[1].span/16,(path*.21+.37*r+.81*y+.44*p.y)/21);
        const light=(side>0?.76:1.19)*(.65+.31*face+grain*.27+.18*Math.sin(k*.26+v));
        ink.push(light,light*(side<0?.96:1.05),light*(side<0?.88:1.21));
        if(k&&j)triangles.push(index-levels-1,index-levels,index,index-levels-1,index,index-1);
      }
    }
    const basalt=new T.BufferGeometry();
    for(const [name,n,a] of [['position',3,slabs],['color',3,ink],['uv',2,strips]])basalt.setAttribute(name,new T.Float32BufferAttribute(a,n));
    basalt.setIndex(triangles);basalt.computeVertexNormals();registerStrip?.(basalt);
    const strata=add(basalt,screen(new T.MeshBasicMaterial({map:surfaces.rock,side:T.DoubleSide,vertexColors:true}),true),{x:0,y:0,z:0});
    // 走者より手前の岩山は透かすが、路面の下の岩盤は隠さない。
    // 航路・吊り橋・土手で側面の厚みが異なる。手動カメラでも灰色の断面が出ないようにする。
    function footing(begin,end,deck){
      const xyz=[],uv=[],ink=[],tri=[];
      const steps=Math.ceil((end-begin)/2);
      const levels=deck?3:7;
      for(const side of [-1,1])for(let k=0;k<=steps;k++){
        const d=begin+(end-begin)*k/steps,p=course.point(d,side*(width+7.65));
        for(let j=0;j<levels;j++){
          const q=j/(levels-1),seed=noise(k,j),rough=seed*1.4+.45*Math.sin(k*.71+j);
          const r=deck?0:q*(12+3.8*rough);
          const depth=deck?q*1.45:q*(36+rough*2.7);
          const base=xyz.length/3;
          xyz.push(p.x,p.y-depth-.012,p.z+side*r);
          uv.push(d/(deck?6.5:18),deck?q:.61+depth/22+.17*Math.cos(d*.25+j*.6));
          const tint=deck?(j===1?.77:.39):(.86+.32*rough)*(1-q*.69);
          ink.push(tint,tint*(deck?.68:.96),tint*(deck?.41:1.02));
          if(k&&j)tri.push(base-levels-1,base-levels,base,base-levels-1,base,base-1);
        }
      }
      const g=new T.BufferGeometry();
      for(const [key,size,data] of [['position',3,xyz],['color',3,ink],['uv',2,uv]])g.setAttribute(key,new T.Float32BufferAttribute(data,size));
      g.setIndex(tri);registerStrip?.(g);
      const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,map:deck?surfaces.planks:surfaces.rock,transparent:true});
      mat.forceSinglePass=true;
      bind(mat,'underTrack',shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n gl_FragColor.a*=1.-smoothstep(96.,222.,vFogDepth);');
      });
      add(g,mat,{x:0,y:0,z:0});
    }
    const a=s.sectionsAt;
    footing(course.start,s.length*a[0].a,false);
    footing(s.length*a[1].a,s.length*a[1].b,false);
    footing(s.length*a[2].a,s.length*a[2].b,true);
    footing(s.length*a[2].b,course.end,false);
    const center=at(0,.51);
    const ocean=new T.MeshBasicMaterial({map:surfaces.reef,transparent:true});
    bind(ocean,'lagoon',shader=>{
      shader.uniforms.tide=clock;
      shader.fragmentShader='uniform float tide;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 v=vMapUv*vec2(15.,20.);
        vec2 swell=.014*vec2(sin(v.x*18.+tide*2.),cos(v.y*19.+tide*2.3));
        vec3 reef=texture2D(map,v+swell).rgb;
        float gleam=texture2D(map,v*1.94-swell*2.+vec2(tide*.042,0.)).g;
        // 登り坂で振り返ったとき、水平線の向こうに板状の端が出ないよう霧に溶かす。
        vec2 coast=abs(vMapUv-.5);
        float rim=max(coast.x,coast.y)+.009*cos(v.x*3.)+.007*sin(v.y*3.3);
        diffuseColor.a*=1.-smoothstep(.435,.490,rim);
        diffuseColor.a*=1.-smoothstep(142.,300.,vFogDepth);
        if(diffuseColor.a<.01)discard;
        float farBlue=smoothstep(.033,.22,coast.y);
        diffuseColor.rgb=mix(reef,vec3(.01,.23,.36),farBlue*.85)+vec3(.31,.35,.31)*smoothstep(.54,.88,gleam);
      `);
    });
    const water=add(new T.PlaneGeometry(s.sectionsAt[0].span+135,770),ocean,{...center,y:-5.035});
    // 半透明の波頭より先に水底を描く。透明な走路の裏へ、桟橋の水中の柱を映さない。
    water.rotation.x=-Math.PI/2;water.renderOrder=-3;
    // 波頭を各竜の向きと足元に追従させる。位置の読み取りのみ。
    const foam=new T.MeshBasicMaterial({color:0xf0ffff,transparent:true,side:T.DoubleSide,depthWrite:false});
    bind(foam,'wake',shader=>{
      shader.uniforms.tide=clock;
      shader.vertexShader='varying vec2 plume;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplume=uv;');
      shader.fragmentShader='uniform float tide;varying vec2 plume;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float k=1.-plume.x;
        float r=abs(plume.y-.5)*2.;
        float edge=.08+.79*k+.03*sin(tide*9.+k*25.);
        float froth=.5+.25*sin(k*62.-tide*17.+sin(r*37.))+.25*sin(45.*r-tide*8.);
        diffuseColor.a*=clamp(1.-abs(edge-r)*6.,0.,1.)*(.33+froth)*(1.-k*k)*smoothstep(0.,.09,k);
        #include <opaque_fragment>
      `);
    });
    const wakes=new T.InstancedMesh(new T.PlaneGeometry(10,5).translate(-5,0,0).rotateX(-Math.PI/2),foam,8);
    wakes.frustumCulled=false;scene.add(wakes);
    // 索を張る主塔は出走幅の外側。索・吊り材・橋桁は同じ弧長を読む。
    // 追走の視線が横を向くとき、カメラと竜の間の柱だけを消す。
    // カメラ直前の柱が画面いっぱいに伸びるのを防ぎ、遠い側の目印は残す。
    function screen(material,ridge=false){
      material.transparent=true;material.forceSinglePass=true;
      bind(material,ridge?'nearRidge':'nearPost',shader=>{
        shader.uniforms.rowDepth=gap;
        shader.fragmentShader='uniform float rowDepth;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float nearPost=${ridge?'smoothstep(rowDepth-4.,rowDepth+5.,vFogDepth)':'smoothstep(max(3.,rowDepth*.82),max(10.,rowDepth*1.02),vFogDepth)'};
          if(nearPost<.035)discard;
          diffuseColor.a*=nearPost*(1.-smoothstep(142.,290.,vFogDepth));
          #include <opaque_fragment>
        `);
      });
      return material;
    }
    const beams=[],axis=new T.Vector3(0,1,0),matrix=new T.Object3D();
    function beam(a,b,r,color){
      matrix.position.lerpVectors(a,b,.5);
      const up=new T.Vector3().subVectors(b,a);
      matrix.scale.set(r,up.length(),r);matrix.quaternion.setFromUnitVectors(axis,up.normalize());
      matrix.updateMatrix();beams.push([matrix.matrix.clone(),new T.Color(color)]);
    }
    for(const side of [-1,1]){
      let prev,foot;
      for(let j=0;j<=80;j++){
        const t=j/80,pt=at(2,t,side*(width+3.8));
        const h=4+18*Math.pow((t-.5)*2,2),a=new T.Vector3(pt.x,pt.y,pt.z),b=a.clone();b.y+=h;
        if(j%4===0)beam(a,b,.098,0xb57237);
        if(j%80===0){
          const top=b.clone(),base=a.clone();top.y+=3;base.y-=23;
          beam(base,top,.91,0x9c3021);
          for(const y of [0,4,17,21,24]){
            const collar=a.clone();collar.y+=y;
            const end=collar.clone();end.y+=.65;beam(collar,end,1.09,0xf7bd54);
          }
        }
        if(prev){beam(prev,b,.235,0x58361f);beam(foot,a,.48,0x542619)}
        prev=b;foot=a;
      }
    }
    const bridge=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,8),screen(new T.MeshLambertMaterial()),beams.length);
    beams.forEach(([m,tint],j)=>{bridge.setMatrixAt(j,m);bridge.setColorAt(j,tint)});scene.add(bridge);
    const pivot=new T.Object3D(),stones=[],flags=[];
    for(let i=0;i<3;i++){
      const im=asset(obstacles[i]),map=texture(im.naturalWidth?im:document.createElement('canvas'));
      if(!im.naturalWidth)im.addEventListener('load',()=>{if(alive()){map.image=im;map.needsUpdate=true;refresh()}},{once:true});
      const material=new T.MeshBasicMaterial({map,alphaTest:.36,side:T.DoubleSide,transparent:i>0});
      if(i){
        material.forceSinglePass=true;
        bind(material,'softFoot',shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
            vec2 toe=vMapUv;
            float toeFade=smoothstep(.0,.16,toe.y)*smoothstep(.0,.094,min(toe.x,1.-toe.x));
            if(toeFade<.015)discard;
            diffuseColor.a*=toeFade*(1.-smoothstep(174.,343.,vFogDepth));
            #include <opaque_fragment>
          `);
        });
      }
      const rock=new T.PlaneGeometry(1,1);
      const place=(t,side,size)=>{
        const p=at(i,t,side),h=size*[.5,.5,1.77][i];
        const m=add(rock,material,{...p,y:(i===0?-5:p.y)+h*[.371,.03,-.185][i]});
        m.scale.set(size*(side>0?1:-1),h,1);stones.push(m);
      };
      for(const [x,y,r] of W.sections[i].rocks){
        const t=y/100,side=x-50>s.plans[i].curve(t)?1:-1;
        place(t,side*(width+[35,20,21][i]),[58,61,48][i]*r*.1);
      }
      for(let j=0;j<9;j++){
        const t=(j+.5)/9;
        place(t,(j%2?1:-1)*(105+36*Math.sin(j*8+i)),[103,116,67][i]*(1+.25*Math.cos(4*j)));
      }
      for(let j=0;j<5;j++){
        const t=W.site(j),side=s.plans[i].curve(t)>.01?1:-1;
        const p=at(i,t,(width+1.2)*side);
        const show=s.plans[i].stands.find(m=>m.post===j&&m.ok);
        flags.push({p,gold:W.posts(s.plans[i]).includes(j+1),j,show,support:show&&at(i,t+.017,-width-3.75)});
      }
    }
    const mast=new T.InstancedMesh(new T.CylinderGeometry(.105,.15,9,7),screen(new T.MeshLambertMaterial({color:0x814727})),flags.length);
    const cv=document.createElement('canvas');cv.width=1024;cv.height=320;
    const ctx=cv.getContext('2d'),v=[],uv=[],tri=[];
    for(const [n,{p,j,gold}] of flags.entries()){
      pivot.position.set(p.x,p.y+4,p.z);pivot.updateMatrix();mast.setMatrixAt(n,pivot.matrix);
      const x=j*200,y=gold?160:0;
      ctx.fillStyle=gold?'#f6a725':'#ae2421';ctx.beginPath();ctx.moveTo(x+1,y+1);ctx.lineTo(x+199,y+1);
      ctx.lineTo(x+150,y+80);ctx.lineTo(x+199,y+159);ctx.lineTo(x+1,y+159);ctx.fill();
      ctx.fillStyle='#fff6dc';ctx.font='bold 122px serif';ctx.fillText(j+1,x+41,y+120);
      for(let k=0;k<=8;k++){
        const a=k/8;
        for(let l=0;l<=1;l++){
          v.push(p.x+4*a,p.y+8.3-l*3.2-a*.45,p.z+.3*Math.sin(6*a));
          uv.push((x+2+196*a)/1024,1-(y+2+156*l)/320);
        }
        const b=v.length/3-2;
        if(k)tri.push(b-2,b-1,b,b,b-1,b+1);
      }
    }
    scene.add(mast);
    // 桟敷の印は金縁の布に染める。縦の幟は、観戦案内を届けた門前町だけ。
    for(const {show,support} of flags){
      if(!show)continue;
      const {canvas,image}=root.ShintoStreet.banner(show.id);
      const m=texture(canvas);
      if(!image.naturalWidth)image.addEventListener('load',()=>{if(alive()){m.needsUpdate=true;refresh()}},{once:true});
      m.anisotropy=4;
      m.repeat.set(.96875,186/512);m.offset.set(.015625,1-198/512);
      const cloth=screen(new T.MeshBasicMaterial({map:m,side:T.DoubleSide}));
      bind(cloth,'clubFlag',shader=>{
        shader.uniforms.air=clock;
        shader.vertexShader='uniform float air;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n float wake=uv.x*7.9-4.7*air+.36*position.y; transformed.z+=uv.x*(.26*sin(wake)+.085*sin(wake*2.7)); transformed.y+=uv.x*(.25*cos(wake*.85)-.26);');
      });
      const pos={...support,y:support.y+9.3};
      const post=add(new T.CylinderGeometry(.098,.143,10.2,7),screen(new T.MeshLambertMaterial({color:0x913523})),{...pos,y:pos.y-4.9});
      const g=new T.PlaneGeometry(4.1,4.1,12,5);
      const flag=add(g.translate(2.05,-2.05,0),cloth,pos);
      flag.rotation.y=post.rotation.y=pos.yaw;
    }
    const cloth=new T.BufferGeometry();
    cloth.setAttribute('position',new T.Float32BufferAttribute(v,3));cloth.setAttribute('uv',new T.Float32BufferAttribute(uv,2));cloth.setIndex(tri);
    const bunting=new T.MeshBasicMaterial({map:texture(cv),alphaTest:.35,side:T.DoubleSide});
    bind(bunting,'flutter',shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 sideUV=vMapUv;
        if(!gl_FrontFacing)sideUV.x=(floor(sideUV.x*5.12)*2.+1.)/5.12-sideUV.x;
        diffuseColor*=texture2D(map,sideUV);
      `);
      shader.uniforms.tide=clock;
      shader.vertexShader='uniform float tide;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed.z+=fract(uv.x*5.12)*sin(tide*6.-position.x*2.)*.46;`);
    });
    add(cloth,screen(bunting),{x:0,y:0,z:0});
    return (head,cam,focus,models,quiet)=>{
      const dx=focus.x-cam.x,dz=focus.z-cam.z,dist=Math.max(1,Math.hypot(dx,dz));
      town(head,cam,quiet);gap.value=Math.hypot(dist,focus.y-cam.y);
      strata.visible=head>.221&&head<.77;
      for(const rocks of debris)rocks.visible=strata.visible;
      bridge.visible=head>.398;
      for(const m of stones){
        const x=m.position.x-cam.x,z=m.position.z-cam.z,q=(x*dx+z*dz)/dist;
        m.visible=q>0&&q<345&&(q>dist+4||Math.abs(x*dz-z*dx)/dist>Math.abs(m.scale.x)*.51+10);
        if(m.visible)m.rotation.y=Math.atan2(-x,-z);
      }
      wakes.count=0;
      for(const {group} of models.values()){
        const {x,z}=group.position;
        if(x<at(0,.166).x||x>at(0,.995).x||wakes.count>=8)continue;
        pivot.position.set(x,-4.91,z);pivot.rotation.y=group.rotation.y;pivot.updateMatrix();wakes.setMatrixAt(wakes.count++,pivot.matrix);
      }
      if(wakes.count)wakes.instanceMatrix.needsUpdate=true;
    };
  }
  root.ShintoRoute={warm,line,chart,broadcast,horizon,ground,banks,sanctuary:()=>asset('sanctuary')};
})(window);
