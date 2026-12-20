// 絵地図の上の舟は紙の折り面から組み立てる。ポロは飛行と同じ骨格。
// WebGL がない時も同じ投影、航跡、当たり判定で遊べる。
(function(root){
  'use strict';
  const sin=.74,cos=Math.sqrt(1-sin*sin);
  const cloth=[
    [[-39,11,0],[-21,-3,6],[21,-3,6],[41,11,0],[0,8,12]],
    [[-39,11,0],[0,8,12],[-4,6,0]],
    [[41,11,0],[0,8,12],[-4,6,0]],
    [[-17,6,1],[15,6,1],[-2,32,0]],
    [[-17,6,1],[-1,11,8],[-2,32,0]],
    [[15,6,1],[-1,11,8],[-2,32,0]],
    [[-35,10.6,.5],[0,7.7,12.4],[0,5,12.2]],
    [[35,10.6,1.6],[0,7.7,12.4],[0,5,12.2]]
  ];
  const fabric=['#f9edce','#b54d42','#ff7852','#fea536','#f8bf40','#fff6bc','#ed553d','#df442d'];
  const scarlet=['#ff5b38','#97142d','#e32c33','#fa4933','#ffba65','#ff6854','#ffd976','#ffbd59'];
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function faces(){
    return [-1,1].flatMap(sign=>cloth.map((face,i)=>({
      vertices:face.map(([x,y,z])=>[x,y,z*sign]),
      color:fabric[i]
    })));
  }
  const hull=faces();
  function boat2d(ctx,s){
    const c=Math.cos(s.angle),q=Math.sin(s.angle),tilt=s.bank*.32;
    const points=hull.map(({vertices,color},i)=>{
      const p=vertices.map(([x,y,z])=>{
        const h=y*Math.cos(tilt)-z*Math.sin(tilt),side=z*Math.cos(tilt)+y*Math.sin(tilt);
        return [x*c-side*q,(x*q+side*c)*sin-h*cos,(x*q+side*c)*cos+h*sin];
      });
      return {p,color:s.red?scarlet[i%scarlet.length]:color,depth:p.reduce((a,b)=>a+b[2],0)/p.length};
    }).sort((a,b)=>a.depth-b.depth);
    ctx.save();ctx.translate(s.x,s.y-s.z*cos-3);
    for(const {p,color} of points){
      ctx.fillStyle=color;ctx.strokeStyle='#81412c';ctx.lineWidth=.67;
      ctx.beginPath();for(const v of p)ctx.lineTo(v[0],v[1]);ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  function player2d(ctx,s,icon,phase){
    const p=s.poro;
    ctx.save();
    ctx.translate(p.x,p.y-(p.z+42)*cos-5);
    ctx.scale(Math.cos(p.angle)>0?1:-1,1);
    ctx.rotate(.22*Math.sin(p.angle));
    if(typeof _rcRigV2Ok==='function'&&_rcRigV2Ok('poro')){
      rcDrawDragonRigV2(ctx,{id:'poro',x:40,y:10,gait:phase*.75,scale:1.13,color:'#9571c9'});
    }else if(icon.naturalWidth)ctx.drawImage(icon,-37,-56,74,74);
    ctx.restore();
    boat2d(ctx,s);
  }
  function create(stage){
    const icon=new Image();icon.src='images/dragons/poro.png';
    const cv=document.createElement('canvas');cv.className='rw-model';
    const entry=typeof _rcDragonRigV2==='function'?_rcDragonRigV2('poro'):null;
    let renderer,scene,camera,m,boat,T,disposed=false,ready=false,fail=false,phase=0,twist=0;
    const textures=[];
    const release=()=>{
      ready=false;cv.remove();
      scene?.traverse(o=>{o.geometry?.dispose();if(o.material)for(const a of [].concat(o.material))a.dispose()});
      textures.forEach(t=>t.dispose());textures.length=0;
      if(renderer){renderer.dispose();renderer.forceContextLoss?.();renderer=null}
      scene=null;
    };
    function build(){
      T=root.THREE;
      if(!T||disposed||fail)return;
      renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'low-power'});
      renderer.outputColorSpace=T.SRGBColorSpace;
      scene=new T.Scene();
      scene.add(new T.HemisphereLight(0xfff2ce,0x7dbdd7,2.1));
      const sun=new T.DirectionalLight(0xffeab8,1.8);sun.position.set(-6,10,4);scene.add(sun);
      camera=new T.OrthographicCamera(-180,180,145,-145,.1,1800);
      camera.position.set(0,600*sin,600*cos);camera.lookAt(0,0,0);
      m=root.RondoPoro.create(T);scene.add(m.group);
      m.group.scale.setScalar(22.9);
      boat=new T.Group();scene.add(boat);
      for(const {vertices,color} of hull){
        const geo=new T.BufferGeometry(),v=[];
        for(let i=1;i<vertices.length-1;i++)v.push(...vertices[0],...vertices[i],...vertices[i+1]);
        geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
        geo.computeVertexNormals();
        const material=new T.MeshBasicMaterial({color,side:T.DoubleSide});
        boat.add(new T.Mesh(geo,material));
        const edge=new T.EdgesGeometry(geo,35);
        boat.add(new T.LineSegments(edge,new T.LineBasicMaterial({color:0x864120,transparent:true,opacity:.67})));
      }
      // 小さな描画面だけを GPU に任せる。地図を拡大しても竜の輪郭を保つ。
      renderer.setSize(480,386,false);
      stage.append(cv);
      cv.addEventListener('webglcontextlost',()=>{ready=false;fail=true;cv.remove()});
      ready=true;
    }
    if(root.RondoPoro&&typeof rcLoadChaseRuntime==='function'){
      const probe=document.createElement('canvas');
      if(probe.getContext('webgl2')){
        probe.getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext();
        rcLoadChaseRuntime().then(build).catch(err=>{fail=true;release();console.warn('絵地図の竜を平面で表示',err)});
      }
    }
    function draw(ctx,s,cam,delta){
      phase+=delta*(4.2+Math.hypot(s.vx,s.vy)*.024);
      if(ready){
        const p=s.poro;
        const zoom=cam.zoom;
        const dx=(s.x-cam.x)*zoom,dy=(s.y-cam.y)*zoom;
        cv.style.transform='translate3d('+(dx-180*zoom)+'px,'+(dy-145*zoom)+'px,0) scale('+zoom+')';
        m.group.position.set(p.x-s.x,42+p.z+2.2*Math.sin(phase),(p.y-s.y)/sin);
        twist+=wrap(-p.angle-twist)*Math.min(1,delta*12);
        m.group.rotation.y=twist-Math.PI/2;
        m.group.rotation.z=s.bank*.34;
        m.pose(phase,s.t,s.bank,0,p.z>0?.89:.58);
        boat.position.set(0,s.z+3+Math.sin(s.t*3),0);boat.rotation.order='YXZ';
        boat.rotation.y=-s.angle;boat.rotation.x=s.bank*.29;
        boat.rotation.z=s.z>0?s.vz*.00086:.025*Math.sin(s.t*4);
        renderer.render(scene,camera);
      }else player2d(ctx,s,icon,phase);
    }
    return {draw,dispose(){disposed=true;release()}};
  }
  root.RondoModels={create,hull,boat2d};
})(window);
