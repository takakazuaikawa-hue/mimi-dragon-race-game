"use strict";

const plateWidth = 941;
const plateHeight = 1672;
const wideSeconds = 1.0;
const turnSeconds = 3.0;
const paperStarts = 4.92;

// Mattes traced against opening-art-corner-v2.png in source pixels.
const railEdge = "M0 1362 L80 1347 L82 1340 L110 1333 L145 1333 L167 1340 L524 1278 L525 1264 L535 1253 L560 1247 L586 1250 L604 1260 L725 1239 L726 1227 L734 1215 L762 1209 L782 1211 L793 1222 L896 1201 L896 1189 L904 1177 L926 1173 L941 1180 V1672 H0Z";
const bannerEdge = "M235 1014 Q248 1007 251 1022 L247 1033 L249 1046 C276 1054 305 1050 328 1066 Q365 1085 413 1092 Q384 1097 356 1099 L320 1100 Q358 1113 415 1144 Q358 1136 328 1141 Q286 1135 246 1141 L246 1281 L252 1293 L250 1298 Q265 1300 255 1307 L226 1308 Q218 1306 220 1300 L229 1296 L231 1287 L234 1036 Q222 1030 228 1019Z";

const easeFlight = p => {
  const x = Math.max(0, Math.min(1, p));
  return x * x * (3 - 2 * x);
};
const mixFlight = (a, b, p) => a + (b - a) * p;

function flightImage(path) {
  const img = new Image();
  img.src = path;
  return img.decode().then(() => img);
}

function flightCanvas(width = plateWidth, height = plateHeight) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d");
}

function matte(img, outline) {
  const g = flightCanvas();
  g.clip(new Path2D(outline));
  g.drawImage(img, 0, 0);
  return g.canvas;
}

function splitCorner(img, clean) {
  return {
    back:clean,
    rail:matte(img, railEdge),
    banner:matte(img, bannerEdge)
  };
}

const flyerShapes = {
  rubel:{root:[.58,.62], high:[.28,.18,.40,.36], low:[.80,.31,.28,.21], neck:[.91,.73,.18,.14]},
  // Rosso's two sails are both above the chest. Keep the mesh away from
  // their roots, the jaw and the independent forelegs and hindlegs.
  rosso:{root:[.56,.54], high:[.38,.13,.40,.23], low:[.68,.16,.17,.18],
    neck:[.91,.62,.16,.13], tail:[.13,.51,.20,.10]}
};

function ovalWeight(x,y,zone) {
  const [cx,cy,rx,ry]=zone;
  const weight=Math.max(0,1-((x-cx)/rx)**2-((y-cy)/ry)**2);
  return weight*weight;
}

async function loadFlyer(id) {
  const file=id==="rosso"?"flight-dragon-rosso-repaint.png":"flight-dragon-rubel.png";
  const img=await flightImage(file);
  const shape=flyerShapes[id];
  const width=610,height=Math.round(img.height*width/img.width);
  const g=flightCanvas(width,height);
  g.drawImage(img,0,0,width,height);
  const source=g.getImageData(0,0,width,height).data;
  for(let i=3;i<source.length;i+=4) {
    if(source[i]<98) source[i]=Math.round(98*easeFlight((source[i]-32)/66));
  }
  const fields=new Float32Array(width*height*5);
  const tail=shape.tail ?? [.13,.48,.29,.23], chest=[.64,.62,.22,.21];
  for(let j=0;j<height;j++) for(let i=0;i<width;i++){
    const x=i/width,y=j/height,k=(j*width+i)*5;
    fields[k]=ovalWeight(x,y,shape.high);
    fields[k+1]=ovalWeight(x,y,shape.low);
    fields[k+2]=ovalWeight(x,y,tail);
    fields[k+3]=ovalWeight(x,y,chest);
    fields[k+4]=ovalWeight(x,y,shape.neck);
  }
  const wingCage = id === "rosso" ? new Float32Array(width*height) : null;
  if (wingCage) {
    for(let y=0;y<height;y++) for(let x=0;x<width;x++){
      const leaveHorns = 1-easeFlight((x/width-.675)/.09);
      const leaveShoulder = 1-easeFlight((y/height-.34)/.13);
      wingCage[y*width+x]=leaveHorns*leaveShoulder;
    }
  }
  return {g,source,fields,wingCage,draft:g.createImageData(width,height),root:shape.root};
}

// Deform the approved texture as one surface. Wing tips, chest and lip have
// separate weights while the shoulder, eye and horns retain their artwork.
function flyerTexture(rig,pose) {
  const {g,source,fields,wingCage,draft}=rig;
  const {width,height,data}=draft;
  const high=pose.wing*.28*height;
  const low=(1-pose.spread)*.27*height;
  const tuck=pose.bank*.045*width;
  const tail=pose.tail*.29*height;
  const breathe=pose.breath*.045*height;
  const fold=pose.stroke ?? 0;
  const shoulderY=.47*height;
  const compression=1/(1-.57*fold)-1;
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const i=y*width+x,k=i*5;
    const wing=wingCage?.[i] ?? 0;
    const ox=Math.round(x+tuck*(fields[k]+.52*fields[k+1])+(shoulderY-y)*fold*wing*.34);
    const oy=Math.round(y+fields[k]*high-fields[k+1]*low+fields[k+2]*tail-
      breathe*(fields[k+3]+.52*fields[k+4])+(y-shoulderY)*compression*wing);
    const dst=i*4;
    if(ox<0||ox>=width||oy<0||oy>=height){
      data[dst+3]=0;
    }else{
      const src=(oy*width+ox)*4;
      data[dst]=source[src]; data[dst+1]=source[src+1]; data[dst+2]=source[src+2]; data[dst+3]=source[src+3];
    }
  }
  g.putImageData(draft,0,0);
  return g.canvas;
}

function paintFlyer(g, rig, pose) {
  const art=flyerTexture(rig,pose);
  const width=1000,height=art.height*width/art.width;
  g.save();
  g.translate(pose.x,pose.y);
  g.rotate(pose.pitch);
  g.transform(1,0,pose.bank*.12,1-pose.bank*.055,0,0);
  g.scale(pose.scale,pose.scale);
  g.filter = pose.close ? "brightness(.95) saturate(.90)" : "brightness(.88) saturate(.88)";
  g.drawImage(art,-rig.root[0]*width,-rig.root[1]*height,width,height);
  g.restore();
}

function airShadow(g,x,y,spread,opacity) {
  g.save();
  g.translate(x,y); g.rotate(-.08); g.scale(spread,spread*.23);
  const shadow = g.createRadialGradient(0,0,.07,0,0,1);
  shadow.addColorStop(0,`rgba(65,35,38,${opacity})`);
  shadow.addColorStop(.56,`rgba(78,48,42,${opacity*.59})`);
  shadow.addColorStop(1,"rgba(78,48,42,0)");
  g.fillStyle = shadow;
  g.fillRect(-1,-1,2,2);
  g.restore();
}

function coverFlight(g,img,zoom = 1,centerX = .5,centerY = .5) {
  const scale = Math.max(plateWidth/img.width,plateHeight/img.height)*zoom;
  const w = img.width*scale, h = img.height*scale;
  g.drawImage(img,(plateWidth-w)*centerX,(plateHeight-h)*centerY,w,h);
}

function showWide(g, wide, rubel, rosso, t) {
  coverFlight(g,wide,1+t*.019,.81,.51);
  const x = 490 + t*244;
  const y = 519 + 20*t - 31*Math.sin(.9*Math.PI*t);
  airShadow(g,x+38,588+t*61,40,.29);
  airShadow(g,x-28,611+t*69,39,.34);
  paintFlyer(g,rubel,{x,y,scale:.117,pitch:.07-.13*Math.sin(t*1.5),bank:.05,tail:.026,wing:.055*Math.sin(7*t),spread:.95,breath:0});
  paintFlyer(g,rosso,{x:x-66,y:y+63,scale:.121,pitch:.06,bank:.27,tail:.042,wing:.14*Math.sin(6*t),spread:.94,breath:0});
}

function showTurn(g, stage, rubel, rosso, p) {
  const drift = mixFlight(0,1,p);
  const rise = Math.sin(p*Math.PI)*13;
  const farX = -44-34*drift;
  const flagX = -62-97*drift;
  const railX = -70-124*drift;
  const floorY = -198-rise;
  g.fillStyle = "#413a38";
  g.fillRect(0,0,plateWidth,plateHeight);
  g.drawImage(stage.back,farX,floorY,plateWidth*1.135,plateHeight*1.15);

  const drive = easeFlight((p-.26)/.18)*(1-easeFlight((p-.49)/.28));
  const gain = .18*easeFlight(p/.47)+.82*easeFlight((p-.43)/.52);
  const roll = Math.sin(Math.PI*easeFlight((p-.03)/.93));
  const red = {
    x:mixFlight(584,606,p),y:735-24*roll - 65*p,
    scale:mixFlight(.356,.401,p),pitch:-.039-.060*roll+.071*p,
    bank:.16+.21*roll,tail:.045*Math.sin(7*p-.3),wing:.090*roll-.036*Math.sin(8*p),
    spread:1.03-.22*roll,breath:.31*Math.sin(8*p),close:false
  };
  const green = {
    x:mixFlight(310,574,gain),y:875-76*gain+40*roll+31*drive,
    scale:mixFlight(.365,.423,p),pitch:-.02-.13*roll+.11*drive-.025*gain+.055*p,
    bank:.23+.67*roll,tail:.10*Math.sin(7*p+.36)-.045*roll,
    wing:.12*roll-.03*drive,spread:1.02-.18*roll,
    breath:0,stroke:drive,close:true
  };
  airShadow(g,red.x+42+21*p,1130+25*p,124,.40);
  airShadow(g,green.x+21,1170+31*p,132,.54);
  paintFlyer(g,rubel,red);
  paintFlyer(g,rosso,green);

  airShadow(g,flagX+246*1.18,floorY+1307*1.15,22,.39);
  g.drawImage(stage.banner,flagX,floorY,plateWidth*1.18,plateHeight*1.15);
  g.drawImage(stage.rail,railX,floorY-1,plateWidth*1.222,plateHeight*1.153);
}

function showMimi(g,mimi,time) {
  // The approved expression and jaw stay identical. The passing wing darkens
  // the opening and edge of the paper very briefly as she catches sight of it.
  coverFlight(g,mimi);
  const shade = .19*Math.exp(-Math.pow((time-.14)/.17,2));
  const pass = g.createLinearGradient(666,580,941,580);
  pass.addColorStop(0,"rgba(65,43,58,0)");
  pass.addColorStop(1,`rgba(65,43,58,${shade})`);
  g.fillStyle = pass;
  g.fillRect(666,0,plateWidth-666,plateHeight);
}

function printEntrySheet(paper,rubel,rosso) {
  const g=flightCanvas();
  coverFlight(g,paper);
  const font="Yu Mincho, MS PMincho, serif";
  g.fillStyle="#5c3a2f";
  g.textAlign="center"; g.textBaseline="middle";
  g.font=`600 30px ${font}`;
  g.fillText("新人競竜杯",plateWidth*.5,494);
  g.font=`600 58px ${font}`;
  g.fillText("出走表",plateWidth*.5,558);
  g.strokeStyle="#673d335b"; g.lineWidth=1.7;
  const entrants=[
    ["赤翼竜ルベル",rubel],["火尾竜バラン"],["旋爪竜ロッソ",rosso],["青翼竜セラム"],
    ["泣き虫竜ポロ"],["岩鱗竜ガンド"],["霧角竜ミルカ"],["眠雲竜モム"]
  ];
  for(let row=0;row<=entrants.length;row++){
    const y=597+row*80;
    g.beginPath();g.moveTo(150,y);g.lineTo(791,y);g.stroke();
  }
  g.textAlign="left";
  g.font=`600 48px ${font}`;
  for(const [index,[name,rig]] of entrants.entries()){
    const y=637+index*80;
    if(rig){
      const art=flyerTexture(rig,{wing:0,spread:1,bank:0,tail:0,breath:0});
      const width=119;
      const h=art.height*width/art.width;
      g.save();
      g.globalAlpha=.87;
      g.filter="saturate(.73) sepia(.1) contrast(.9)";
      g.drawImage(art,178,y-h*.54,width,h);
      g.restore();
    }
    g.fillText(name,335,y);
  }
  return g.canvas;
}

function showEntrySheet(g,sheet,hand,time) {
  // The hand first travels along the printed entries, then rests beside Rosso.
  // The paper is a prop in this shot: no highlight, selection or win marker.
  coverFlight(g,sheet,1.036,.46,.49);
  const reach=easeFlight((time-.15)/1.05);
  const x=mixFlight(184,314,reach);
  const y=mixFlight(1096,824,reach);
  const wrist=mixFlight(-.11,-.034,reach);
  const width=660,height=width*hand.height/hand.width;
  const hop=Math.sin(reach*Math.PI)*10;
  g.save();
  g.translate(x,y-hop);g.rotate(wrist);
  g.shadowColor="rgba(58,21,15,.41)";
  g.shadowBlur=8+hop;g.shadowOffsetX=-4;g.shadowOffsetY=7+hop;
  g.drawImage(hand,-width*.829,-height*.061,width,height);
  g.restore();
}

async function prepareFlight() {
  const [wide,corner,clean,mimi,paper,hand,rubel,rosso] = await Promise.all([
    flightImage("opening-art-wide.png"),flightImage("opening-art-corner-v2.png"),
    flightImage("flight-corner-clean.png"),flightImage("opening-art-mimi-v2.png"),
    flightImage("flight-paper.png"),flightImage("flight-hand.png"),
    loadFlyer("rubel"),loadFlyer("rosso")
  ]);
  const layers = splitCorner(corner,clean);
  const list=printEntrySheet(paper,rubel,rosso);
  return {
    draw(g,time) {
      g.save();
      g.scale(g.canvas.width/plateWidth,g.canvas.height/plateHeight);
      if (time < wideSeconds) {
        showWide(g,wide,rubel,rosso,time/wideSeconds);
      } else if (time < wideSeconds+turnSeconds) {
        showTurn(g,layers,rubel,rosso,(time-wideSeconds)/turnSeconds);
      } else if (time < paperStarts) {
        showMimi(g,mimi,time-wideSeconds-turnSeconds);
      } else {
        showEntrySheet(g,list,hand,time-paperStarts);
      }
      g.restore();
    }
  };
}
