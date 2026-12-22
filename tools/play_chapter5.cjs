'use strict';
// Local play only. The main game needs HTTP for voice manifests, rig data, and WebGL textures.
// Run from any working directory. Closing this process stops the server.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=fs.realpathSync(path.resolve(__dirname,'..'));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.json':'application/json',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml',
  '.ico':'image/x-icon','.gif':'image/gif','.mp3':'audio/mpeg','.ogg':'audio/ogg','.m4a':'audio/mp4',
  '.wav':'audio/wav','.mp4':'video/mp4','.webm':'video/webm','.woff2':'font/woff2','.woff':'font/woff',
  '.wasm':'application/wasm','.moc3':'application/octet-stream','.bin':'application/octet-stream'};
const server=http.createServer((req,res)=>{
  const end=code=>{res.writeHead(code);res.end();};
  if(req.headers.host!=='127.0.0.1:'+server.address().port)return end(403);
  if(!['GET','HEAD'].includes(req.method))return end(405);
  let file,size;
  try{
    const route=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).slice(1)||'tools/play_island.html';
    if(!/^(?:tools\/play_island\.html|index\.html|manifest\.json|[^/]+\.(?:css|svg|webmanifest)|(?:images|js|bgm|sfx|voice|live2d)\/.+)$/.test(route) ||
        route.includes('..') || /[:\\\0]/.test(route))return end(404);
    file=fs.realpathSync(path.join(root,route));
    if(!file.startsWith(root+path.sep))return end(403);
    const stat=fs.statSync(file);
    if(!stat.isFile())return end(404);
    size=stat.size;
  }catch{return end(404);}
  const type=types[path.extname(file).toLowerCase()];
  if(!type)return end(404);
  res.setHeader('Content-Type',type);
  res.setHeader('Cache-Control','no-cache');
  res.setHeader('Accept-Ranges','bytes');
  let start=0,last=size-1;
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){
    start=Number(range[1]);
    last=range[2]?Math.min(last,Number(range[2])):last;
    if(start>last){res.setHeader('Content-Range','bytes */'+size);return end(416);}
    res.setHeader('Content-Range','bytes '+start+'-'+last+'/'+size);
  }
  res.setHeader('Content-Length',last-start+1);
  res.writeHead(range?206:200);
  if(req.method==='HEAD'||!size)return res.end();
  const stream=fs.createReadStream(file,{start,end:last});
  stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
});
const port=process.argv.includes('--fixed')?8797:0;
server.listen(port,'127.0.0.1',()=>{
  const entry=process.argv.includes('--ruins')?'ruins':process.argv.includes('--rondo')?'1':'';
  const menu=process.argv.includes('--tour')?'/tools/play_island.html?tour=1':'/tools/play_island.html';
  const url='http://127.0.0.1:'+server.address().port+(entry?'/index.html?chapter5preview=1&island=1&new=1&rondo='+entry:menu);
  console.log('Chapter 5 | '+url+'\nKeep this window open while playing. Press Ctrl+C to stop.');
  if(process.platform==='win32'&&process.argv.includes('--open')){
    require('node:child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true},err=>{
      if(err)console.warn('Open the URL above in a browser.');
    });
  }
});
