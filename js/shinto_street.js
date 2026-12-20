// 白兎神域の門前町。吊り橋を渡ったあとの最終直線のうち、桟敷手前の約400m。
// 施工済みの図面だけで使用。通常の神兎の背景と競走時計は変更しない。
(function(root){
  'use strict';
  const names=['market','machiya','tiles','street'],cache=new Map();
  const begin=.829,end=.948;
  function asset(key){
    if(!cache.has(key)){
      const im=new Image();
      im.src='images/story/late/course_'+key+'.webp';cache.set(key,im);
    }
    return cache.get(key);
  }
  function warm(){for(const k of names)asset(k)}
  function lots(course,side){
    const a=course.point(course.distance(begin)).x,b=course.point(course.distance(end)).x;
    const row=[];
    // 角店の間に小路を残す。両側の屋根の高さや間口は揃えない。
    for(let j=0;j<14;j++){
      const id=j+(side>0?4:0),w=(b-a)/14;
      const inset=[0,1.5,0,.4,2.5,.9,0][id%7];
      const height=[2,2,3,2,1,2,3,2,2][id%9];
      const facing=[3,0,2,1,0,3,1,2,0,2,3,1,2,0][id%14];
      row.push({x:a+w*(j+.5),width:w-1-inset,depth:10+id%5,
        z:30+inset,floors:height,shop:facing,window:(id+Math.floor(id/3))%4});
    }
    return row;
  }
  // 応援席で待つ読者が、観戦案内の竜を染めた幟を両側の商店に預ける。
  // 宣伝していない会場には掲げない。同じ三本の位置を全カメラで使う。
  const dyes={raiou:'#975006',poro:'#65326e',glaze:'#066668',fugaku:'#4d4137',
    goka:'#9d2a19',yomi:'#493067',souten:'#17446d',phenix:'#9a3f16'};
  const fabric=new Map();
  function banner(id){
    if(fabric.has(id))return fabric.get(id);
    const canvas=document.createElement('canvas'),image=new Image();
    canvas.width=192;canvas.height=512;
    const ctx=canvas.getContext('2d');
    const paint=()=>{
      ctx.fillStyle=dyes[id];ctx.fillRect(0,0,192,512);
      ctx.strokeStyle='#ffe3a1';ctx.lineWidth=4;ctx.strokeRect(9,10,174,492);
      ctx.beginPath();ctx.arc(96,104,78,0,Math.PI*2);ctx.fillStyle='#ffefc9';ctx.fill();
      if(image.naturalWidth){
        const scale=Math.min(161/image.width,154/image.height);
        ctx.drawImage(image,96-image.width*scale/2,104-image.height*scale/2,image.width*scale,image.height*scale);
      }
      const name=Array.from(commentaryName(id)),h=Math.min(74,280/name.length);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+h+'px serif';
      name.forEach((k,i)=>ctx.fillText(k,96,342+(i-(name.length-1)/2)*h));
      const silk=ctx.createLinearGradient(0,0,192,0);
      ['#10000042','#ffffe61f','#200b0444','#fff8c426','#31080027'].forEach((v,i)=>silk.addColorStop(i/4,v));
      ctx.fillStyle=silk;ctx.fillRect(0,0,192,512);
    };
    paint();image.onload=paint;image.src='images/dragons/'+id+'.png';
    const item={canvas,image};fabric.set(id,item);return item;
  }
  function stalls(route){
    const ids=route.readers;
    if(!ids?.length)return [];
    return [.848,.873,.898,.92,.942].map((u,k)=>({u,id:ids[k%ids.length]}));
  }
  function street(T,scene,course,texture,clock,refresh,alive){
    const maps=names.map(id=>{
      const im=asset(id),map=texture(im.naturalWidth?im:document.createElement('canvas'));
      map.anisotropy=4;
      if(!im.naturalWidth)im.addEventListener('load',()=>{
        if(alive()){map.image=im;map.needsUpdate=true;refresh()}
      },{once:true});
      return map;
    });
    const walls=maps.map(map=>new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true}));
    const trim=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const paper=new T.MeshLambertMaterial({emissive:0x652409,side:T.DoubleSide});
    const groups=[];
    // 一方の街区を材質ごとに一つのメッシュに束ねる。
    function batch(group){
      const all=new Map();
      function panel(mat,tile,corners,ink=0xffffff,shade=[1,1,1,1]){
        if(!all.has(mat))all.set(mat,{xyz:[],uv:[],rgb:[],indices:[]});
        const {xyz,uv,rgb,indices}=all.get(mat),base=xyz.length/3;
        const col=new T.Color(ink),u=(tile%2)*.5,v=tile>=2?0:.5;
        for(let j=0;j<4;j++){
          xyz.push(...corners[j]);const light=shade[j];
          rgb.push(col.r*light,col.g*light,col.b*light);
          if(mat===walls[3]){
            const [l,r,b,t]=tile;
            uv.push((j===1||j===2?r:l)/2172,1-(j>=2?t:b)/724);
          }else uv.push(u+(j===1||j===2?.493:.007),v+(j>=2?.493:.007));
        }
        indices.push(base,base+1,base+2,base+2,base+3,base);
      }
      function box(x,y,z,w,h,d,tint,material=trim){
        const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z-d/2,k=z+d/2;
        const A=[l,b,f],B=[r,b,f],C=[r,b,k],D=[l,b,k],E=[l,t,f],F=[r,t,f],G=[r,t,k],H=[l,t,k];
        for(const q of [[B,A,E,F],[D,C,G,H],[A,D,H,E],[C,B,F,G],[E,H,G,F],[A,B,C,D]])panel(material,0,q,tint);
      }
      function flush(){
        for(const [mat,{xyz,uv,rgb,indices}] of all){
          const geo=new T.BufferGeometry();
          for(const [id,a,n] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(id,new T.Float32BufferAttribute(a,n));
          geo.setIndex(indices);geo.computeVertexNormals();
          group.add(new T.Mesh(geo,mat));
        }
      }
      return {panel,box,flush};
    }
    const pillars=0x543120,timber=0x70442b,edge=0x423022,stone=0x524944;
    const rims=[0x852a1b,0x344d58,0xb67a3f,0x903824];
    const silks=new Map();
    function dyed(id){
      if(silks.has(id))return silks.get(id);
      const {canvas,image}=banner(id),map=texture(canvas);map.anisotropy=4;
      if(!image.naturalWidth)image.addEventListener('load',()=>{if(alive()){map.needsUpdate=true;refresh()}},{once:true});
      const m=new T.MeshBasicMaterial({map,side:T.DoubleSide});
      m.onBeforeCompile=s=>{
        s.uniforms.breeze=clock;
        s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed.z+=(1.-uv.y)*(.19*sin(position.y*1.57+4.1*breeze)+.11*cos(position.x*4.3-5.3*breeze));');
      };
      silks.set(id,m);return m;
    }
    for(const side of [-1,1]){
      const group=new T.Group();
      group.name='門前町 '+(side<0?'山側':'浜側');
      group.scale.z=side;scene.add(group);
      const {panel,box,flush}=batch(group);
      const light=side<0?[1.1,.91,.49,.54]:[.8,.66,.37,.43];
      for(const {u,id} of stalls(course.survey)){
        const x=course.point(course.distance(u)).x;
        box(x-1.73,5.8,25.6,.135,11.6,.135,timber);
        box(x,11.22,25.6,3.87,.12,.12,edge);
        const banner=new T.Mesh(new T.PlaneGeometry(3.06,8.16,6,12),dyed(id));
        banner.name='応援幟 '+id;
        banner.position.set(x,7.04,25.6);
        banner.rotation.y=side<0?0:Math.PI;
        group.add(banner);
      }
      const lanterns=[];
      for(const [j,lot] of lots(course,side).entries()){
        const {x,width:w,depth:d,z,floors,shop,window:frame}=lot;
        const foot=1.14,story=5.55,ridge=foot+story*floors;
        const a=x-w/2,b=x+w/2;
        const front=(m,id,l,r,y,Y,k,shade)=>panel(m,id,[[l,y,k],[r,y,k],[r,Y,k],[l,Y,k]],0xffffff,shade);
        const floor=(m,id,l,r,i,o,y)=>panel(m,id,[[l,y,i],[r,y,i],[r,y,o],[l,y,o]],0xffffff,[.93,.96,.61,.49]);
        front(walls[2],2,x-7.61,x+7.61,-11,foot,27.5,light);
        floor(walls[2],3,x-7.61,x+7.61,27.5,z+d,foot);
        for(const k of [a,b]){
          panel(walls[2],2,[[k,-10,z],[k,-10,z+d],[k,foot,z+d],[k,foot,z]]);
        }
        for(let level=0;level<floors;level++){
          const y=foot+story*level,Y=y+story;
          front(walls[level?1:0],level?(frame+level-1)%4:shop,a,b,y,Y,z,light);
          front(walls[1],1,a,b,y,Y,z+d,light);
          // 桟敷の上、開いた窓で出走を待つ家族。実際の窓枠の向こうに置く。
          if(level===1&&(shop!==1||j%3===0)){
            const row=[[107,363,330,230],[678,862,330,235],[939,1167,331,249],[1883,2088,329,233]][(j+shop+(side<0?1:2))%4];
            front(walls[3],row,a+.34,b-.34,y+.49,Y-.38,z-.08,[.97,.93,.78,.82]);
          }
          for(const k of [a,b]){
            panel(walls[1],level?1:frame,[[k,y,z],[k,y,z+d],[k,Y,z+d],[k,Y,z]],0xffebcd,[.77,.72,.33,.41]);
            box(k,y+story/2,z,.38,story,.52,pillars);
          }
          box(x,Y-.09,z,w+.35,.28,.55,timber);
          if(level===0){
            // 店先の棚と張り出した庇。
            floor(walls[2],1,a,b,z-.87,z+.05,y+1.1);
            box(x,y+1.04,z-.85,w,.18,.17,timber);
            panel(walls[2],0,[[a-.35,Y-.8,z-2.5],[b+.35,Y-.8,z-2.5],[b+.35,Y,z],[a-.35,Y,z]]);
            box(x,Y-.91,z-2.5,w+.82,.23,.17,pillars);
            for(const place of [a+.43,b-.43]){
              box(place,Y-1.24,z-2.46,.085,.76,.085,edge);
              lanterns.push([place,Y-2.03,z-2.46,j%3]);
            }
          }else if((j+level)%3!==2){
            floor(walls[2],1,a,b,z-1.41,z,y+.18);
            box(x,y+.09,z-1.41,w,.27,.22,timber);
            box(x,y+1.6,z-1.41,w,.16,.22,rims[shop]);
            for(let k=0;k<=13;k++)box(a+k*w/13,y+.8,z-1.41,.095,1.58,.095,pillars);
          }
        }
        // 瓦の稜線に反りを持たせる。屋根の両端は実際に軒先から張り出す。
        const peak=ridge+3.62;
        for(const k of [a,b]){
          panel(walls[1],1,[[k,ridge,z],[k,ridge,z+d],[k,peak,z+d*.5],[k,peak,z+d*.5]]);
        }
        for(const sign of [-1,1]){
          const z0=z+d/2,z1=z0+sign*(d/2+1.65);
          for(let k=0;k<4;k++){
            const l=a-.78+k*(w+1.56)/4,r=l+(w+1.56)/4;
            const y=ridge-.24+.58*((k-2)/2)**4,Y=ridge-.24+.58*((k-1)/2)**4;
            panel(walls[2],0,[[l,y,z1],[r,Y,z1],[r,peak,z0],[l,peak,z0]],0xffffff,sign===side?[.74,.72,1.1,1.08]:[.46,.43,.64,.66]);
            panel(trim,0,[[l,y-.35,z1],[r,Y-.35,z1],[r,Y,z1],[l,y,z1]],edge);
          }
        }
        box(x,peak,z+d/2,w+2.1,.54,.72,stone);
        for(const k of [a-.96,b+.96])box(k,peak+.29,z+d/2,.45,.62,.66,stone);
      }
      flush();
      const silk=new T.InstancedMesh(new T.SphereGeometry(1,12,8),paper,lanterns.length);
      const pivot=new T.Object3D();
      lanterns.forEach(([x,y,z,col],i)=>{
        pivot.position.set(x,y,z);pivot.scale.set(.57,.84,.57);pivot.updateMatrix();
        silk.setMatrixAt(i,pivot.matrix);
        silk.setColorAt(i,new T.Color([0xf5be78,0xe24429,0xffdd98][col]));
      });
      group.add(silk);groups.push({group,side});
    }
    // 競走帯のはるか上を横断する飾り綱。地上からは幕の裏、町の上からは屋根が見える。
    const garland=new T.Group(),{panel,box,flush}=batch(garland);
    const cloth=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
    cloth.onBeforeCompile=s=>{
      s.uniforms.timeOfDay=clock;
      s.vertexShader='uniform float timeOfDay;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x+=(1.-uv.y*2.)*(.64+.39*sin(timeOfDay*5.1+position.z*.72+position.x));');
    };
    for(const [j,u] of [.839,.867,.899,.932].entries()){
      const x=course.point(course.distance(u)).x;
      const y=z=>16.6+j%2+4.38*(z/27)**2;
      for(const sign of [-1,1]){
        const z=sign*27;
        box(x,10.25,z,.34,22,.34,0x853621);
        box(x,21.23,z,.51,.44,.51,0xe9ba66);
      }
      for(let k=0;k<23;k++){
        const l=54*k/23-27,r=54*(k+1)/23-27,m=(l+r)/2;
        panel(trim,0,[[x,y(l),l],[x,y(r),r],[x,y(r)+.094,r],[x,y(l)+.094,l]],edge);
        const color=[0xb71d16,0xffe3a4,0x19546a,0xe8a336,0xf8f1e1][(k+j)%5];
        panel(cloth,0,[[x,y(m)-1.9,m-.014],[x,y(m)-1.9,m+.014],[x,y(r-.18),r-.18],[x,y(l+.18),l+.18]],color);
      }
    }
    flush();scene.add(garland);
    // 参道の桜。綱のあたりから落ち、同じ時刻に巻き戻せば同じ位置を通る。
    // 座標は町に固定し、追走で近くをかすめた花だけが大きく流れる。
    const flake=new T.BufferGeometry();
    flake.setAttribute('position',new T.Float32BufferAttribute([
      0,.17,0,-.085,.04,.035,-.064,-.09,.02,0,-.057,0,.064,-.09,.02,.085,.04,.035
    ],3));flake.setIndex([0,1,3,1,2,3,0,3,5,3,4,5]);
    const spring=new T.MeshBasicMaterial({side:T.DoubleSide});
    spring.onBeforeCompile=s=>{
      s.uniforms.townClock=clock;
      s.vertexShader='uniform float townClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 where=instanceMatrix[3].xyz;
        float phase=where.x*102.71+where.z*.64;
        float t=townClock*1.83+phase;
        float a=cos(t*2.1),b=sin(t*2.1);
        transformed.xz=mat2(a,-b,b,a)*transformed.xz;
        transformed.yz+=vec2(.52*cos(t),2.4*sin(t*.83));
        transformed.y+=mod(where.y-townClock*2.9+15.,18.)-where.y;
        transformed.x+=1.2*sin(t*1.31);
      `);
    };
    const petals=new T.InstancedMesh(flake,spring,960),stem=new T.Object3D();
    // 風の揺れに使う平行移動量は花弁の大きさによらず一定にする。
    const sample=k=>{const q=Math.sin(k*51.149)*32583.62;return q-Math.floor(q)};
    for(let j=0;j<petals.count;j++){
      const p=course.point(course.distance(.817+.161*sample(4*j)),(sample(4*j+1)-.5)*46);
      stem.position.set(p.x,sample(4*j+2)*18,p.z);stem.updateMatrix();
      petals.setMatrixAt(j,stem.matrix);
      petals.setColorAt(j,new T.Color([0xfffcf3,0xffb4b7,0xffe0d5,0xffefed,0xf6869c][j%5]));
    }
    petals.frustumCulled=false;scene.add(petals);
    return (progress,eye,quiet)=>{
      petals.visible=!quiet&&progress>.73&&progress<.989;
      const active=progress>.678;
      garland.visible=active;
      for(const {group,side} of groups){
        // 横から撮るカメラは屋内や裏通りまで引く。手前側だけ断面にして選手を隠さない。
        group.visible=active&&side*eye.z<25.8;
      }
    };
  }
  // 軽量表示。立体版と同じ街区・間口・階数を投影。店と窓の写真を両三角形に分ける。
  function passage(ctx,s,point,w,h){
    if(s.d<s.end*begin-215||s.d>s.end*end+20)return;
    const im=asset('street');
    if(!im.naturalWidth)return;
    // 軒を縦に分割する。近いほうが大きくなるため、間口全体を一枚のアフィン変換で
    // 引き伸ばすと、柱や窓が対角線で折れ曲がって見える。
    const facade=(d,span,z,y,x,v)=>{
      const start=d-span/2;
      const a=point(start,z,y),b=point(start+span,z,y);
      if(Math.max(a[0],b[0])<0||Math.min(a[0],b[0])>w)return;
      const n=Math.min(60,Math.max(3,Math.ceil(Math.abs(a[0]-b[0])/5)));
      let prev=a;
      for(let k=1;k<=n;k++){
        const end=start+span*k/n,p=point(end,z,y);
        const l=Math.min(prev[0],p[0]),width=Math.abs(p[0]-prev[0]);
        if(l<w&&l+width>0){
          const low=point(end-span*.5/n,z,-.2);
          const top=(p[1]+prev[1])*.5;
          const extent=Math.max(1,low[1]-top);
          const u=x+(p[0]<prev[0]?n-k:k-1)*247/n;
          ctx.drawImage(im,u,533-v,247/n,v,l,top,width+1,extent);
        }
        prev=p;
      }
      ctx.lineWidth=Math.max(1,.42*Math.min(27,(a[2]+b[2])*.5));ctx.strokeStyle='#453530';ctx.beginPath();
      ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
    };
    const first=s.course.point(s.course.distance(begin)).x;
    const step=(end-begin)*s.end/14;
    for(const side of [-1,1]){
      const homes=lots(s.course,side);
      for(let j=homes.length-1;j>=0;j--){
        const lot=homes[j],d=begin*s.end+lot.x-first;
        if(d<s.d-26||d>s.d+232)continue;
        ctx.globalAlpha=1-root.ShintoWorks.between(d-s.d,138,229);
        facade(d,step*1.01,side*26.4,4+lot.floors*5.65,[666,923,1270,1630][lot.shop],lot.floors===1?188:341);
      }
    }
    ctx.globalAlpha=1;
    for(const {u,id} of stalls(s.course.survey).reverse()){
      const d=u*s.end;if(d<s.d||d>s.d+160)continue;
      for(const side of [-1,1]){
        const [x,y,k]=point(d,side*25.6,11.2);
        ctx.drawImage(banner(id).canvas,x-1.43*k,y,2.86*k,8.16*k);
      }
    }
    for(const u of [.932,.899,.867,.839]){
      const d=u*s.end;
      if(d<s.d||d>s.d+158)continue;
      for(let k=0;k<23;k++){
        const z=54*k/23-27,Y=16.6+4.38*(z/27)**2;
        const a=point(d,z,Y),b=point(d,z+2.3,Y),c=point(d,z+1.15,Y-1.9);
        ctx.fillStyle=['#b71d16','#ffe3a4','#19546a','#e8a336','#f8f1e1'][k%5];
        ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.fill();
      }
    }
  }
  root.ShintoStreet={warm,street,passage,lots,begin,end,banner,stalls};
})(window);
