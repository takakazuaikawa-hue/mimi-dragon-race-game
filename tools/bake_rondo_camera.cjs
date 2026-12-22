'use strict';
// 紙舟の思い出。WebGL が使えない端末用に本編のポロを十二方向から撮る。
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright');
const url=new URL('/index.html?chapter5preview=1&island=1&new=1&rondo=1',process.argv[2]);
assert(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname));
assert(process.argv[3]?.endsWith('.webp'));
async function bake(){
  await rcLoadChaseRuntime();
  const T=window.THREE,atlas=document.createElement('canvas');
  atlas.width=3072;atlas.height=2048;
  const ctx=atlas.getContext('2d',{willReadFrequently:true});
  const engine=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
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
  const camera=new T.OrthographicCamera(-1.55,1.55,1.55,-1.55,.1,80);
  for(let i=0;i<12;i++){
    const yaw=i*Math.PI/6;
    camera.position.set(7*Math.sin(yaw),.98,7*Math.cos(yaw));camera.lookAt(0,0,0);
    for(let j=0;j<8;j++){
      const phase=j*Math.PI/4;
      model.pose(phase,1,0,0,.78);
      capture(i*256,j*256,256,256,camera);
    }
  }
  engine.dispose();
  return {frames,encoded:atlas.toDataURL('image/webp',.956).split(',')[1]};
}
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage();
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    const {frames,encoded}=await p.evaluate(bake);
    assert.equal(frames.length,96);
    frames.forEach((f,i)=>assert(Math.min(...f)>1,'外周の欠け '+i+' '+f));
    console.log(JSON.stringify(frames));
    fs.writeFileSync(process.argv[3],Buffer.from(encoded,'base64'));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});