'use strict';
// node tools/check_fifth_routes.cjs http://127.0.0.1:8797 [名前 ...]
// 各回、実保存に触れない新しいブラウザと新しいページで開始。メモリを占有しないよう一回ずつ。
const cp=require('node:child_process');
const groups={
  rondo:['pier',{RONDO:1,WIDTH:390,HEIGHT:844,TOUCH:1,ORDER:'1',SHORT:1,ISLAND:1,PHOTO:'near',LEARN:'raiou3',ARCHIVE:1}],
  opening:['pier',{STAR:'souten',WIDTH:1280,HEIGHT:780,ORDER:'120',PHOTO:'near',LEARN:'goka1',CHEER:1,ARCHIVE:1,KEEP:1}],
  lightning:['pier',{WIDTH:360,HEIGHT:640,TOUCH:1,ORDER:'1',SHORT:1,ISLAND:1,PHOTO:'near',LEARN:'raiou3',ARCHIVE:1}],
  coast:['pier',{STAR:'fugaku',DETOUR:1,WIDTH:320,HEIGHT:568,TOUCH:1,PHOTO:'near',ORDER:'021',LEARN:'goka4',CHEER:1,ARCHIVE:1,REALTIME:1}],
  returning:['stall',{STAR:'raiou',DETOUR:1,SWAP:1,CARDS:1,SAVE_CARD:1,HISTORY:1,FRIENDS:3,WIDTH:375,HEIGHT:790,TOUCH:1,ORDER:'120',LEARN:'phenix21',KEEP:1,PHOTO:'near',CHEER:1,ARCHIVE:1}],
  familiar:['pier',{HISTORY:1,FRIENDS:7,WIDTH:1390,HEIGHT:889,ORDER:'021',LEARN:'goka00',PHOTO:'near',ARCHIVE:1}],
  legacy:['stall',{STAR:'poro',HISTORY:1,FRIENDS:8,ROBE:1,WIDTH:415,HEIGHT:800,ORDER:'201',LEARN:'phenix11',PHOTO:'near',CHEER:1,ARCHIVE:1,ROLLBACK:1}],
  beach:['stall',{WALK:1,NORMAL:1,WIDTH:390,HEIGHT:844,TOUCH:1,PHOTO:'near',ORDER:'012',ARCHIVE:1,KEEP:1}],
  harbor:['pier',{STAR:'glaze',DETOUR:1,WALK:1,NORMAL:1,WIDTH:1100,HEIGHT:860,PHOTO:'near',ORDER:'120',ARCHIVE:1,CLUB:1,LEARN:'goka04',CHEER:1}],
  clubStall:['stall',{THREE:1,STAR:'poro',WIDTH:360,HEIGHT:640,TOUCH:1,ORDER:'201',LEARN:'poro01',CLUB:1,PHOTO:'solo',CHEER:1,RETAKE:1,KEEP:1,ARCHIVE:1}],
  clubPier:['pier',{STAR:'goka',DETOUR:1,WIDTH:1280,HEIGHT:820,ORDER:'120',LEARN:'goka04',CLUB:1,PHOTO:'near',RETAKE:1,ROLLBACK:1}],
  clubFlag:['miss',{WIDTH:385,HEIGHT:840,ORDER:'012',LEARN:'goka44',TOUCH:1,CLUB:1,PHOTO:'near',RETAKE:1,KEEP:1,ARCHIVE:1}],
  poro:['stall',{THREE:1,CARDS:1,ALL_REPLAYS:1,WIDTH:320,HEIGHT:568,TOUCH:1,ORDER:'0',LEARN:'poro10',CLUB:1,PHOTO:'near',CHEER:1,KEEP:1,ARCHIVE:1,SHORT:1,ISLAND:1}],
  oneFlag:['miss',{APPRAISE:1,STAR:'phenix',DETOUR:1,WIDTH:360,HEIGHT:640,ISLAND:1,SHORT:1,BROADCAST_ONLY:1,KEEP:1,TOUCH:1,PHOTO:'solo',LEARN:'yomi24',ARCHIVE:1}],
  stepsPier:['pier',{WIDTH:539,HEIGHT:900,KEEP:1,VN_MS:1600,ORDER:'201',LEARN:'phenix33',CHEER:1,PHOTO:'near',REALTIME:1,ARCHIVE:1}],
  oneStall:['stall',{WIDTH:375,HEIGHT:667,ISLAND:1,SHORT:1,REDUCED:1,ORDER:'1',PHOTO:'near',LEARN:'phenix21',CHEER:1,ROLLBACK:1}],
  allFlag:['miss',{WIDTH:470,HEIGHT:836,TOUCH:1,KEEP:1,ORDER:'102',VN_MS:2400,PHOTO:'near',LEARN:'yomi44',REALTIME:1,ROLLBACK:1,ARCHIVE:1}],
  tiny:['miss',{STAR:'yomi',DETOUR:1,WIDTH:320,HEIGHT:568,BROADCAST_ONLY:1,TOUCH:1,LEARN:'yomi22',ORDER:'210',ARCHIVE:1}],
  dawn:['stall',{WIDTH:430,HEIGHT:932,TOUCH:1,DRAG:1,ORDER:'021',PHOTO:'solo',CHEER:1,ARCHIVE:1}],
  dock:['pier',{WIDTH:1200,HEIGHT:860,DRAG:1,ORDER:'120',ROLLBACK:1,ARCHIVE:1}],
  breeze:['pier',{WIDTH:390,HEIGHT:800,LEARN:'goka03',PHOTO:'near',SHORT:1,ORDER:'0',TOUCH:1,REALTIME:1}],
  climb:['pier',{WIDTH:414,HEIGHT:896,LEARN:'goka30',ORDER:'102',CHEER:1,REDUCED:1}],
  first:['pier',{WIDTH:1024,HEIGHT:768,LEARN:'phenix02',ORDER:'201',BROADCAST_ONLY:1,KEEP:1}],
  ridge:['pier',{WIDTH:540,HEIGHT:740,LEARN:'phenix20',ORDER:'012',TOUCH:1,PHOTO:'solo'}],
  wings:['pier',{WIDTH:1920,HEIGHT:1080,LEARN:'phenix40',ISLAND:1,SHORT:1,ORDER:'1',CHEER:1,ARCHIVE:1}]
};
const url=process.argv[2]||'http://127.0.0.1:8797';
const names=process.argv.length>3?process.argv.slice(3):Object.keys(groups);
const failed=[];
for(const name of names){
  if(!Object.hasOwn(groups,name))throw Error(name);
  const [route,options]=groups[name];
  const start=Date.now();
  console.log(new Date().toISOString(),name,'start',route,JSON.stringify(options));
  const env={...process.env,...Object.fromEntries(Object.entries(options).map(([k,v])=>['FINALE_'+k,String(v)]))};
  const job=cp.spawnSync(process.execPath,[require.resolve('./play_finale.cjs'),url,route],
    {stdio:'inherit',env,windowsHide:true,timeout:1200000});
  const secs=Math.round((Date.now()-start)/1000);
  if(job.status!==0||job.error){
    failed.push(name);
    console.error(name,'FAIL',secs,job.error||job.status);
  }else console.log(name,'OK',secs);
}
console.log('Finished',names.length,'Failed',failed);
if(failed.length)process.exitCode=1;
