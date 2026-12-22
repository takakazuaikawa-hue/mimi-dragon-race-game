'use strict';
// 飛行の軽量画面。ゲーム内の骨格・門・紙舟を使って透過アトラスを一枚焼く。
// node tools/bake_rondo_sky.cjs http://127.0.0.1:8797 <出力先.webp>
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=1',process.argv[2]);
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
assert(process.argv[3]?.endsWith('.webp'));
async function bake(){
  await rcLoadChaseRuntime();
  const T=window.THREE,atlas=document.createElement('canvas');
  atlas.width=2304;atlas.height=1920;
  const ctx=atlas.getContext('2d',{willReadFrequently:true});
  const engine=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  const stone=new Image();stone.src=RondoAir.ROCK;await stone.decode();
  const rock=new T.Texture(stone);rock.colorSpace=T.SRGBColorSpace;rock.needsUpdate=true;
  rock.wrapS=rock.wrapT=T.RepeatWrapping;rock.anisotropy=2;
  const scene=new T.Scene(),sun=new T.DirectionalLight(0xffefcb,2.75);
  sun.position.set(-6,8,2);
  const ambient=new T.HemisphereLight(0xfff4e0,0x9bcfd8,1.46);
  const frames=[];
  function capture(x,y,w,h,camera){
    scene.add(ambient,sun);
    if(engine.domElement.width!==w*2||engine.domElement.height!==h*2)engine.setSize(w*2,h*2,false);
    engine.render(scene,camera);ctx.drawImage(engine.domElement,x,y,w,h);
    const a=ctx.getImageData(x,y,w,h).data;
    let minX=w,minY=h,maxX=0,maxY=0;
    for(let i=3;i<a.length;i+=4)if(a[i]>12){
      const u=(i>>2)%w,v=Math.floor(i/4/w);
      minX=Math.min(minX,u);maxX=Math.max(maxX,u);minY=Math.min(minY,v);maxY=Math.max(maxY,v);
    }
    if(minX>maxX)throw Error('空のフレーム '+x+' '+y);
    frames.push([minX,minY,w-maxX-1,h-maxY-1]);
  }
  const model=RondoPoro.create(T);
  scene.add(model.group);model.group.scale.setScalar(.7);
  const camera=new T.PerspectiveCamera(2*Math.atan(160/744)*180/Math.PI,384/320,.1,80);
  camera.position.set(0,3.3,7.35);camera.lookAt(0,0,0);
  for(let i=0;i<24;i++){
    const phase=i*Math.PI/12;
    model.pose(phase,1,0,0,.78);
    model.torso.children[1].rotation.set(.38+.09*Math.sin(phase-2),.28*Math.sin(phase-.4),0);
    capture(i%6*384,Math.floor(i/6)*320,384,320,camera);
  }
  for(const [i,kind] of ['gate','tower','span'].entries()){
    scene.clear();
    const span=i===2;
    const data=span?{posts:[],spans:[{x:0,d:37,h:9,l:6,r:1.48}]}:
      {posts:[{x:0,d:37,r:1.5,h:10,kind}],spans:[]};
    RondoSky.makeWorld(T,scene,data,rock);
    const cam=span?new T.OrthographicCamera(-8,8,11.5,6.5,.1,80):
      new T.OrthographicCamera(-3.5,3.5,14,0,.1,80);
    cam.position.set(0,0,0);
    capture(i*320,1280,span?1024:320,span?320:640,cam);
  }
  scene.clear();
  const boat=new T.Group();scene.add(boat);
  for(const {vertices,color} of RondoModels.hull){
    const geom=new T.BufferGeometry(),v=[];
    for(let i=1;i+1<vertices.length;i++)v.push(...vertices[0],...vertices[i],...vertices[i+1]);
    geom.setAttribute('position',new T.Float32BufferAttribute(v,3));
    boat.add(new T.Mesh(geom,new T.MeshBasicMaterial({color,side:T.DoubleSide})));
  }
  boat.rotation.y=Math.PI/2;
  const cam=new T.OrthographicCamera(-32,32,46,-18,.1,200);
  cam.position.set(0,43,100);cam.lookAt(0,0,0);
  capture(1664,1280,256,256,cam);
  engine.dispose();
  return {frames,encoded:atlas.toDataURL('image/webp',.956).split(',')[1]};
}
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage();
    await p.route('**/js/rondo_sky.js*',async r=>{
      const response=await r.fetch();
      await r.fulfill({response,body:(await response.text()).replace('root.RondoSky={mount}','root.RondoSky={mount,makeWorld}')});
    });
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    const {frames,encoded}=await p.evaluate(bake);
    assert.equal(frames.length,28);
    frames.forEach(([l,t,r,b],i)=>assert(l>1&&t>1&&r>1&&(b>1||i===24||i===25),'外周の欠け '+i));
    console.log(JSON.stringify(frames));
    fs.writeFileSync(process.argv[3],Buffer.from(encoded,'base64'));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
