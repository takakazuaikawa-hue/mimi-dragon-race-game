"use strict";

const ink = "#51443a", far = "#9c805c", shade = "#433746";
const paper = "#fff1cf", deck = "#ba8c62", dragon = "#4c5e59";

function shape(g, points, fill, stroke = ink) {
  g.beginPath();
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath();
  g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.stroke(); }
}
function line(g, points, color = ink, width = 2) {
  g.beginPath();
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.strokeStyle = color; g.lineWidth = width; g.stroke(); g.lineWidth = 2;
}
function ellipse(g, x, y, rx, ry, fill, stroke = ink) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.stroke(); }
}
function fillPath(g, commands, fill, stroke = ink) {
  g.beginPath();
  for (const [method, ...args] of commands) g[method](...args);
  g.closePath(); g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.stroke(); }
}
function space(g) {
  const ground = g.createLinearGradient(0, 0, 30, 480);
  ground.addColorStop(0, "#efd39f"); ground.addColorStop(1, "#d3b386");
  g.fillStyle = ground; g.fillRect(0, 0, 270, 480);
  shape(g, [[0,300],[76,188],[227,185],[270,272],[270,480],[0,480]], "#b89d78", null);
  for (const x of [28, 82, 156, 227, 294]) line(g, [[143,190],[x,480]], "#ad9270", 1);
  for (const y of [291, 340, 410]) line(g, [[0,y],[270,y-8]], "#a58a66", 1);
}
function gate(g) {
  fillPath(g, [["moveTo",61,294],["lineTo",61,154],["quadraticCurveTo",66,106,145,99],
    ["quadraticCurveTo",218,106,226,153],["lineTo",226,290],["lineTo",206,290],
    ["lineTo",206,155],["quadraticCurveTo",195,127,144,122],["quadraticCurveTo",92,129,80,156],
    ["lineTo",80,294]], "#8b6c56");
  shape(g, [[67,147],[87,147],[87,209],[76,220],[67,212]], shade);
  shape(g, [[206,147],[222,147],[222,212],[214,220],[206,211]], shade);
  for (const y of [162,173,185]) line(g, [[91,y+15],[196,y-4]], far, 2);
  line(g, [[82,244],[206,228]], far, 2);
  line(g, [[82,255],[206,240]], far, 2);
  for (const x of [90, 110, 136, 162, 185, 200]) line(g, [[x,249-(x-90)*.13],[x,260-(x-90)*.13]], far, 1.5);
}
function table(g) {
  shape(g, [[0,321],[235,299],[270,389],[270,480],[0,480]], deck);
  line(g, [[0,338],[238,316],[270,392]], "#99724e", 1.5);
  line(g, [[0,369],[249,344]], "#99724e", 1.5);
  line(g, [[0,439],[270,411]], "#99724e", 1.5);
}
function bowl(g) {
  fillPath(g, [["moveTo",32,334],["quadraticCurveTo",42,376,78,361],["quadraticCurveTo",88,351,92,331]], "#7b5146");
  ellipse(g,62,331,30,10,"#a27548");
  ellipse(g,62,331,23,6,"#c48152",null);
  line(g,[[52,310],[56,300],[51,290]],"#f5e2c4",2);
  line(g,[[68,311],[73,302],[69,294]],"#f5e2c4",2);
}
function sheet(g, points, rules) {
  shape(g, points, paper);
  for (const [x,y,x2,y2] of rules) line(g, [[x,y],[x2,y2]], "#ac9672", 1.6);
}
function reference(g) {
  g.setLineDash([3,4]); ellipse(g,179,175,14,14,"#f7df9833","#995c31"); g.setLineDash([]);
}
function widePaper(g, lifted) {
  space(g); gate(g); table(g); bowl(g);
  if (lifted) {
    sheet(g, [[112,333],[179,175],[229,236],[223,355]], [[132,303,196,263],[142,277,205,249],[152,253,207,239]]);
    reference(g);
  } else {
    sheet(g, [[104,333],[199,314],[237,365],[128,388]], [[127,339,193,326],[135,350,201,338],[143,362,210,348]]);
    line(g, [[177,288],[201,281],[216,273]], "#9f704c", 1.5);
  }
}
function wrist(g, x, y, angle) {
  g.save(); g.translate(x,y); g.rotate(angle);
  shape(g, [[-119,43],[-69,21],[-44,44],[-107,94]], "#68615b");
  fillPath(g, [["moveTo",-73,26],["quadraticCurveTo",-54,18,-43,9],
    ["quadraticCurveTo",-36,-2,-19,-4],["lineTo",8,-10],["quadraticCurveTo",20,-11,19,-4],
    ["lineTo",-8,10],["lineTo",3,10],["quadraticCurveTo",11,11,9,16],["lineTo",-21,33],
    ["quadraticCurveTo",-38,42,-59,48]], "#d5aa82");
  line(g,[[-39,18],[-24,11],[-8,10]],"#a77e61",1.5);
  g.restore();
}
function pin(g, held) {
  space(g);
  shape(g, [[0,228],[270,154],[270,480],[0,480]], deck);
  for (const y of [254,315,373,429]) line(g,[[0,y],[270,y-72]],"#99724e",1.5);
  if (held) {
    sheet(g, [[87,249],[202,215],[240,301],[115,348]], [[104,257,198,231],[111,273,207,250],[121,287,214,267]]);
    wrist(g, 123, 289, -.23);
    line(g, [[218,206],[229,201],[237,203]], "#9f704c", 1.5);
  } else {
    sheet(g, [[86,229],[156,115],[221,153],[225,282]], [[107,222,200,174],[115,202,207,164],[130,179,207,155]]);
    wrist(g, 103, 321, -.47);
    line(g, [[78,285],[86,269],[95,257]], "#9f704c", 1.5);
  }
}
function attendant(g) {
  ellipse(g, 193, 255, 3, 3, "#e2b989");
  shape(g, [[189,259],[197,259],[198,271],[188,271]], "#73554c");
  line(g, [[191,271],[189,279]], ink, 2);
  line(g, [[195,271],[197,279]], ink, 2);
  line(g, [[189,261],[185,267]], ink, 1.5);
}
const wingPoses = {
  fold: {
    outline: [["moveTo",115,237],["quadraticCurveTo",135,200,153,210],
      ["quadraticCurveTo",171,194,184,214],["quadraticCurveTo",167,217,175,226],
      ["quadraticCurveTo",154,219,159,236],["lineTo",138,245]],
    bone: [[129,236],[153,210],[184,214]]
  },
  cross: {
    outline: [["moveTo",115,237],["quadraticCurveTo",132,195,179,175],
      ["quadraticCurveTo",168,199,184,213],["quadraticCurveTo",158,207,162,226],
      ["quadraticCurveTo",145,222,138,245]],
    bone: [[130,235],[153,203],[179,175]]
  },
  open: {
    outline: [["moveTo",115,237],["quadraticCurveTo",151,159,202,165],
      ["quadraticCurveTo",238,157,252,182],["quadraticCurveTo",224,192,229,220],
      ["quadraticCurveTo",205,201,192,226],["quadraticCurveTo",165,213,138,245]],
    bone: [[131,236],[168,195],[202,165]],
    edge: [[168,195],[210,181],[252,182]]
  }
};
function beast(g, stage) {
  const {outline,bone,edge} = wingPoses[stage];
  const grounded = stage !== "fold";
  if (stage === "open") {
    fillPath(g, [["moveTo",116,236],["quadraticCurveTo",81,171,30,147],
      ["quadraticCurveTo",10,136,-13,149],["quadraticCurveTo",15,167,31,200],
      ["quadraticCurveTo",60,196,80,228],["lineTo",97,242]],"#687a68","#4b6158");
    line(g,[[111,235],[79,186],[30,147]],"#4b6158",1.6);
  }
  fillPath(g, outline, "#7d8a70");
  line(g,bone,dragon,2);
  if (edge) line(g,edge,dragon,1.2);
  fillPath(g, [["moveTo",81,238],["lineTo",89,226],["lineTo",104,226],["lineTo",107,217],
    ["lineTo",113,232],["quadraticCurveTo",152,229,170,242],["quadraticCurveTo",195,247,215,241],
    ["quadraticCurveTo",207,256,170,252],["lineTo",161,270],["lineTo",155,270],
    ["lineTo",151,251],["lineTo",grounded?125:121,254],["lineTo",grounded?113:124,273],
    ["lineTo",grounded?106:118,273],["lineTo",112,248],["lineTo",91,244]], dragon);
  ellipse(g, 103, 232, 1.7, 1.5, "#f2d2a0",null);
}
function wing(g, stage) {
  space(g); gate(g); beast(g, stage); attendant(g);
  if (stage === "cross") reference(g);
  table(g);
  sheet(g, [[104,333],[199,314],[237,365],[128,388]], [[138,343,194,330],[149,359,210,345]]);
  wrist(g, 138, 350, -.2);
  shape(g, [[0,409],[0,224],[17,211],[24,184],[36,188],[39,222],[60,232],[66,273],[51,308],[88,356],[111,480],[0,480]], "#64554e");
  line(g, [[12,279],[32,267],[52,277]], "#8c715c", 1.2);
}

function islandBackdrop(g) {
  const dusk = g.createLinearGradient(0,0,0,214);
  dusk.addColorStop(0,"#42465a"); dusk.addColorStop(.64,"#d6a679"); dusk.addColorStop(1,"#f2c898");
  g.fillStyle = dusk; g.fillRect(0,0,270,480);
  shape(g,[[0,119],[106,92],[140,103],[166,88],[186,68],[201,54],[217,57],[228,83],[270,109],[270,220],[0,205]],"#77676a",null);
  shape(g,[[124,142],[173,99],[203,59],[204,77],[220,80],[229,100],[270,113],[270,222]],"#565d63",null);
  line(g,[[202,59],[209,61],[212,69],[219,74]],"#d69563",1.2);
  shape(g,[[0,134],[128,123],[151,169],[102,209],[0,260]],"#6e8990",null);
  for (const [x,y,w] of [[3,153,45],[7,160,18],[31,172,47],[0,184,27],[50,184,37],[4,208,32]])
    line(g,[[x,y],[x+w,y-4]],"#b4b9a7",.8);
  shape(g,[[87,139],[148,119],[208,111],[270,127],[270,480],[0,480],[0,282],[63,191]],"#6a7164",null);
  shape(g,[[0,313],[62,222],[108,176],[167,159],[264,177],[270,410],[216,480],[0,480]],"#535b52",null);
}
function ovalPoint(xRadius, yRadius, angle, y = 0) {
  return [xRadius * Math.cos(angle), y + yRadius * Math.sin(angle)];
}
function buildAmphitheatre(g) {
  g.save(); g.translate(138,239); g.rotate(-.19);
  ellipse(g,2,29,128,86,"#394746",null);
  ellipse(g,0,17,127,89,"#77544b","#554a43");
  ellipse(g,0,4,126,90,"#a58265","#665648");
  ellipse(g,0,-4,125,90,"#bc9a75","#ddbb8d");
  for (let tier = 0; tier < 3; tier++) {
    const rx = 121 - tier * 6.4, ry = 86 - tier * 4.9;
    ellipse(g,0,-5,rx,ry,tier % 2 ? "#a28467":"#917359","#dcc296");
    for (let row = 0; row < 2; row++) {
      const n = 132 - tier * 5;
      for (let i = 0; i < n; i++) {
        const a = (i + .19 + row * .5) * Math.PI * 2 / n;
        const [x,y] = ovalPoint(rx - 1.4 - row*2.45,ry - 1.2 - row*2.05,a,-5);
        const shade = ((i*7+row*11+tier*13) % 17) < 8 ? "#d5b28a" : "#534b50";
        ellipse(g,x,y,1.12,.56,shade,null);
      }
    }
  }
  ellipse(g,0,-2,101,68,"#624e49","#e1bd86");
  ellipse(g,0,-2,97,65,"#a97955",null);
  ellipse(g,0,-2,92.5,61.4,"#b89162","#d9ad78");
  ellipse(g,0,-2,84.7,54.8,"#bf9869","#d9ae7a");
  ellipse(g,0,-2,78.8,49.9,"#656d58","#f0ca90");
  ellipse(g,0,-2,73,44,"#727a5d",null);
  for (const y of [-23,-14,2,17]) line(g,[[-55,y],[32,y-6]],"#949975",.55);
  for (let theta = .61; theta < 5.95; theta += .27) {
    const [x,y] = ovalPoint(98.5,66.1,theta,-2);
    line(g,[[x,y+1],[x,y-3.9]],"#ded2a0",.7);
  }
  const at = .98;
  for (let i=0; i<10; i++) {
    const k=i/10, next=(i+1)/10;
    shape(g,[
      ovalPoint(79+k*18,49+k*14,at,-2), ovalPoint(79+next*18,49+next*14,at,-2),
      ovalPoint(79+next*18,49+next*14,at+.035,-2), ovalPoint(79+k*18,49+k*14,at+.035,-2)
    ],i%2?"#463e3d":"#fff0c5",null);
  }
  for (const a of [.4,1.8,3.1,4.44,5.41]) {
    const [x,y] = ovalPoint(124,90,a,-5);
    shape(g,[[x-6,y+3],[x-6,y-10],[x,y-15],[x+6,y-10],[x+6,y+3]],"#806556","#d8b78e");
    line(g,[[x,y-11],[x,y+1]],"#4b4547",1);
  }
  g.restore();
}
function trackDragon(g, x, y, size, ready, tone) {
  g.save(); g.translate(x,y); g.scale(size,size);
  ellipse(g,2,6,17,7,"#353b3a55",null);
  if (ready) {
    fillPath(g,[["moveTo",-5,-1],["quadraticCurveTo",-12,-13,-28,-15],["quadraticCurveTo",-22,-4,-18,-3],
      ["lineTo",-10,5],["quadraticCurveTo",-9,0,-5,-1]],"#8e9b75","#374b4b");
    fillPath(g,[["moveTo",0,-1],["quadraticCurveTo",9,-20,21,-21],["quadraticCurveTo",19,-10,16,-9],
      ["lineTo",14,2],["quadraticCurveTo",7,-4,0,-1]],"#9ba782","#374b4b");
  } else {
    shape(g,[[-6,1],[-15,-8],[-7,-8],[4,-1]],"#7e8f75","#374b4b");
  }
  fillPath(g,[["moveTo",-8,3],["lineTo",-15,-2],["lineTo",-18,-8],["lineTo",-14,-12],
    ["lineTo",-9,-8],["lineTo",-6,-3],["quadraticCurveTo",3,-7,10,-2],["quadraticCurveTo",15,0,21,-4],
    ["quadraticCurveTo",18,3,10,4],["lineTo",7,10],["lineTo",3,10],["lineTo",4,5],
    ["lineTo",-5,5],["lineTo",-9,10],["lineTo",-12,10]],tone,"#354546");
  g.restore();
}
function stadiumGate(g) {
  shape(g,[[178,343],[178,326],[185,321],[204,321],[211,326],[211,344],[205,344],[205,330],
    [201,326],[188,326],[184,330],[184,343]],"#79585b","#dbc69f");
  shape(g,[[179,329],[184,329],[184,341],[182,344],[179,341]],"#5a436e",null);
  shape(g,[[205,329],[210,329],[210,342],[208,345],[205,342]],"#5a436e",null);
}
function entryTunnel(g) {
  shape(g,[[178,346],[212,348],[207,313],[194,294],[179,300]],"#79726a","#574b45");
  line(g,[[181,344],[183,301],[187,295]],"#d4b58e",1.5);
  line(g,[[209,345],[204,315],[193,297]],"#c8a784",1.5);
  for (const y of [337,327,317]) line(g,[[183,y],[203,y+2]],"#978276",.8);
}
function usher(g,x,y) {
  ellipse(g,x,y-5,1.4,1.35,"#e7bf90",null);
  line(g,[[x,y-3.5],[x,y+1],[x-1.6,y+4]],"#483e40",1.1);
  line(g,[[x,y+1],[x+1.5,y+4]],"#483e40",1.1);
}
function standsFlag(g,x,y,raised) {
  const tip = y - (raised ? 21 : 10);
  line(g,[[x,y],[x,tip]],"#dabc91",1.25);
  shape(g,[[x,tip],[x+9,tip+2],[x+7,tip+7],[x,tip+5]],"#b76e5b","#5a4548");
}
function upperDeck(g, stage) {
  shape(g,[[0,385],[270,359],[270,480],[0,480]],"#7d6c60","#463e40");
  line(g,[[0,386],[270,360]],"#dac28f",4.5);
  line(g,[[0,402],[270,377]],"#b29276",3);
  for (const x of [6,51,98,145,192,239]) line(g,[[x,386-x*.096],[x,414-x*.096]],"#c3aa8a",2);
  const spectators = [[14,463,19,"#5e5361"],[58,465,21,"#986f65"],[105,469,22,"#4f5b61"],
    [157,448,24,"#685b58"],[224,452,25,"#715759"],[263,446,21,"#475653"]];
  for (const [x, base, size, coat] of spectators) {
    const y = stage === 2 && (x === 58 || x === 157) ? base-22 : base;
    ellipse(g,x,y+17,size*1.36,size*1.02,coat,null);
    ellipse(g,x,y-size*.58,size*.57,size*.63,"#413d42","#918178");
  }
  if (stage === 2) {
    line(g,[[59,451],[69,435],[74,417]],"#9f766b",6);
    ellipse(g,74,415,3.5,5,"#bd9985");
  }
  line(g,[[7,464],[27,337]],"#c6b692",2.5);
  shape(g,[[27,337],[65,347],[45,356],[61,366],[24,359]],"#583f5e","#d6ba8a");
  line(g,[[32,344],[46,353],[32,355]],"#d7b681",1.5);
}
function wideFlightDragon(g, x, y, inside, phase) {
  g.save(); g.translate(x,y); g.rotate(-.29 + .12 * phase);
  const d = inside ? "#426e57" : "#9d503e";
  const light = inside ? "#89ab78" : "#d18b64";
  const flap = Math.sin(phase * Math.PI * 2) * 3;
  fillPath(g,[["moveTo",0,1],["quadraticCurveTo",-6,-6,-11,-12-flap],["lineTo",-18,-13-flap],
    ["quadraticCurveTo",-14,-4,-11,0],["lineTo",-6,-1],["lineTo",-8,5]],light,d);
  fillPath(g,[["moveTo",1,1],["quadraticCurveTo",4,-5,14,-8+flap],["lineTo",19,-7+flap],
    ["quadraticCurveTo",14,-3,13,2],["lineTo",9,0],["lineTo",7,4]],light,d);
  fillPath(g,[["moveTo",-16,4],["quadraticCurveTo",-5,5,-2,0],["quadraticCurveTo",3,-2,8,0],
    ["lineTo",12,-3],["lineTo",16,-2],["lineTo",18,0],["lineTo",11,2],
    ["quadraticCurveTo",-1,8,-16,4]],d,"#343640");
  g.restore();
}

function stadium(g, stage, flight = stage / 2) {
  islandBackdrop(g); buildAmphitheatre(g); entryTunnel(g); stadiumGate(g);
  trackDragon(g,174,331,.91,true,"#485e57");
  if (stage === 0) {
    trackDragon(g,126,356,.65,false,"#875f57");
    trackDragon(g,245,347,.68,false,"#5b636b");
    usher(g,132,349); usher(g,240,344);
  } else {
    trackDragon(g,145,325,.68,false,"#875f57");
    trackDragon(g,205,312,.69,false,"#5b636b");
    usher(g,132,327); usher(g,218,309);
  }
  usher(g,179,331);
  if (stage === 2) {
    standsFlag(g,77,179,true); standsFlag(g,102,167,true);
    standsFlag(g,135,154,true); standsFlag(g,194,156,true);
    standsFlag(g,226,167,true);
  } else {
    standsFlag(g,77,179,false); standsFlag(g,135,154,false);
  }
  const p = Math.max(0, Math.min(1, flight));
  const red = [54+147*p,178-19*Math.sin(p*Math.PI)];
  const green = [30+141*p,192-18*Math.sin(p*Math.PI)];
  for (const [index,[x,y]] of [red,green].entries()) {
    ellipse(g,x-1,y+18,11,1.9,"#41444452",null);
    wideFlightDragon(g,x,y,index===1,p + index*.28);
  }
  line(g,[[203,182],[203,157]],"#e2bc8d",1.5);
  shape(g,[[203,157],[222,158],[218,167],[203,166]],"#5f466b","#d0a67e");
  upperDeck(g, stage);
}

const layouts = {
  "paper-start": g => widePaper(g,false), "paper-up": g => widePaper(g,true),
  "pin-start": g => pin(g,false), "pin-stop": g => pin(g,true),
  "wing-fold": g => wing(g,"fold"), "wing-cross": g => wing(g,"cross"), "wing-open": g => wing(g,"open"),
  "stadium-arrive": g => stadium(g,0), "stadium-ready": g => stadium(g,1), "stadium-cheer": g => stadium(g,2),
  "corner-entry": g => drawCorner(g,270,480,.24),
  "corner-closing": g => drawCorner(g,270,480,1.27),
  "corner-level": g => drawCorner(g,270,480,2.77),
  "mimi-low": g => drawMimiCel(g,0), "mimi-high": g => drawMimiCel(g,1)
};

document.querySelectorAll("[data-board]").forEach(canvas => {
  const g = canvas.getContext("2d");
  if (!g) return;
  g.scale(canvas.width/270, canvas.height/480);
  g.lineWidth = 2; g.lineJoin = "round"; g.lineCap = "round";
  layouts[canvas.dataset.board](g);
});
