"use strict";

// Coordinates in metres. Both dragons fly the bend on separate lines.
const CORNER_SECONDS = 2.8;
const TAU = Math.PI * 2;
const cClamp = (n, min, max) => Math.min(max, Math.max(min, n));
const cMix = (a, b, t) => a + (b-a)*t;
const cEase = n => { const t=cClamp(n,0,1); return t*t*(3-2*t); };
const cDot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cSub = (a,b) => a.map((n,i)=>n-b[i]);
const cCross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const cUnit = a => { const n=Math.hypot(...a) || 1; return a.map(v=>v/n); };
const arc = (r,a,y=0) => [r*Math.sin(a),y,r*Math.cos(a)];

function lens(width,height,angle,progress) {
  const bank=cEase((progress-.18)/.77);
  const eye=arc(cMix(8.7,9.3,bank),angle+cMix(.41,.025,bank),cMix(3.98,4.95,bank));
  const target=arc(17.9,angle+.025,3.7);
  const forward=cUnit(cSub(target,eye));
  const horizontal=cUnit(cCross([0,1,0],forward));
  const vertical=cCross(forward,horizontal);
  // Keep both silhouettes inside the centre crop of the tall dialogue screen.
  const focal=width*.585;
  return point => {
    const v=cSub(point,eye), z=cDot(v,forward);
    if(z<.35) return null;
    return {x:width*.685+cDot(v,horizontal)*focal/z,y:height*.49-cDot(v,vertical)*focal/z,z};
  };
}
function lit(rgb,amount) {
  return "rgb("+rgb.map(v=>Math.round(cClamp(v*amount,0,255))).join(",")+")";
}
function paintPolygon(g,points,fill,edge) {
  g.beginPath(); g.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++)g.lineTo(points[i].x,points[i].y);
  g.closePath(); g.fillStyle=fill; g.fill();
  if(edge){g.lineWidth=.65;g.strokeStyle=edge;g.stroke();}
}
function flightPose(t,inside) {
  const p=cClamp(t/CORNER_SECONDS,0,1);
  return {
    radius:inside?15.5:19.9,
    angle:-1.04+t*.54+(inside?cMix(-.139,-.039,cEase(p)):.019),
    altitude:inside ? 2.38 + .20*cEase((p-.25)/.53) : 3.37 + .09*Math.sin(TAU*p*.68),
    size:inside?.90:1.07
  };
}

function drawCorner(g,width,height,time) {
  const t=cClamp(time,0,CORNER_SECONDS), p=t/CORNER_SECONDS;
  const middle=-1.04+t*.54, project=lens(width,height,middle,p);
  const faces=[];
  const sky=g.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,"#535775"); sky.addColorStop(.37,"#d09581"); sky.addColorStop(.51,"#edb483"); sky.addColorStop(1,"#44383b");
  g.fillStyle=sky; g.fillRect(0,0,width,height);
  const light=g.createRadialGradient(width*.92,height*.25,2,width*.92,height*.25,width*.84);
  light.addColorStop(0,"#fbe0a975"); light.addColorStop(1,"#fbe0a900");
  g.fillStyle=light;g.fillRect(0,0,width,height);
  for(let i=0;i<7;i++){
    const x=width*(.12+i*.14-.10*p), y=height*(.18+((i*37)%13)*.015);
    const cloud=g.createRadialGradient(x,y,0,x,y,width*.28);
    cloud.addColorStop(0,i%2?"#f2ae9350":"#f9d0a186"); cloud.addColorStop(1,"#f4ccba00");
    g.save(); g.translate(x,y); g.scale(1,.11); g.translate(-x,-y);
    g.fillStyle=cloud;g.fillRect(x-width*.28,y-width*.28,width*.56,width*.56);g.restore();
  }
  const ridge=[.03,.21,.07,.11,.27,.18,.52,.67,.45,.18,.17,.12,.22,.11];
  g.beginPath(); g.moveTo(0,height*.59);
  ridge.forEach((peak,i)=>g.lineTo(i*width/(ridge.length-1),height*(.48-.21*peak)));
  g.lineTo(width,height*.60);g.closePath();g.fillStyle="#756779";g.fill();
  function queue(points,fill,edge) {
    const view=points.map(project);
    if(view.some(pt=>!pt))return;
    const z=view.reduce((sum,pt)=>sum+pt.z,0)/view.length;
    faces.push({view,z,fill,edge});
  }
  function ribbon(r1,r2,a,b,h1,h2,fill) {
    queue([arc(r1,a,h1),arc(r2,a,h2),arc(r2,b,h2),arc(r1,b,h1)],fill);
  }
  function vertical(r,a,b,y1,y2,fill) {
    queue([arc(r,a,y1),arc(r,b,y1),arc(r,b,y2),arc(r,a,y2)],fill);
  }

  // Rings of the grandstand hold the curve in view as the camera tracks the pack.
  const part=.091;
  const start=Math.floor((middle-1.60)/part), end=Math.ceil((middle+1.2)/part);
  for(let i=start;i<=end;i++){
    const a=i*part,b=(i+1)*part;
    ribbon(2.8,24.0,a,b,-.045,-.045,"#7e664d");
    ribbon(12.3,23.7,a,b,.0,.0,i%2?"#ae825d":"#ac805b");
    for(let k=0;k<4;k++){
      const edge=12.9+((i*13+k*19+90)%34)*.29;
      ribbon(edge,edge+.052,a+part*.12+k*.011,a+part*.24+k*.013,.011,.011,k%2?"#b99067":"#9a704f");
    }
    for(const r of [12.35,16.8,20.9,23.63]) ribbon(r,r+.075,a,b,.015,.015,"#d4b47e");
    ribbon(12.23,12.33,a,b,.54,.54,"#e6d3ab");
    vertical(12.22,a,a+.018,0,.54,"#8d745d");
    if(i%4===0){
      vertical(12.23,a,a+.022,.54,2.45,"#ba986c");
      vertical(12.25,a,a+.055,1.90,2.43,"#a96a60");
    }
    vertical(23.85,a,b,0,.85,"#595451");
    ribbon(23.82,24.6,a,b,.85,.87,"#d3ad83");
    for(let row=0;row<3;row++){
      const r=24.55+row*2.2,y=.87+row*.97;
      ribbon(r,r+2.2,a,b,y,y+.96,row%2?"#a18b76":"#bb9c79");
      for(let n=0;n<4;n++){
        const c=a+part*(.12+n*.23);
        const coat=(i+120+row+n)%3===0?"#ddd0ac":"#66565c";
        vertical(r+.8,c,c+.012,y+.28,y+.79,coat);
      }
    }
    ribbon(31.1,33.2,a,b,3.8,4.05,"#5c4a55");
    if(i%4===0){
      const a0=a+part*.18;
      vertical(30.7,a0,a0+.009,3.49,6.0,"#d6ba89");
      vertical(30.71,a0,a0+.057,5.16,5.96, i%8===0?"#785361":"#aa6757");
    }
  }
  // Fixed purple course marker shown at the inside of this same bend in the wide.
  vertical(12.20,.05,.075,.60,2.96,"#99705c");
  vertical(12.19,.07,.165,2.22,2.91,"#5f466b");
  vertical(12.185,.075,.159,2.81,2.86,"#e6ba87");

  function model(inside) {
    const {radius,angle,altitude,size}=flightPose(t,inside);
    const body=inside?[64,137,112]:[174,78,59];
    const belly=inside?[159,182,137]:[235,157,102];
    const ridge=inside?[113,183,153]:[233,123,75];
    const film=inside?[110,171,142]:[194,100,79];
    const power=inside ? Math.sin(Math.PI*cClamp((t-.54)/.91,0,1)) :
      .42*Math.sin(Math.PI*cClamp((t-.12)/.85,0,1));
    const stroke=(inside ? .66 : .40)*power;
    const roll=(inside?.60:.29)*(.64+.36*Math.sin(Math.PI*p));
    const rise=.05*Math.sin(TAU*t*.55)+.09*power;
    const base=arc(radius,angle,altitude);
    const right=[Math.sin(angle),0,Math.cos(angle)], forward=[Math.cos(angle),0,-Math.sin(angle)];
    function world(x,y,z) {
      const xx=x*Math.cos(roll)-y*Math.sin(roll), yy=x*Math.sin(roll)+y*Math.cos(roll);
      return [base[0]+size*(right[0]*xx+forward[0]*z),base[1]+size*yy,base[2]+size*(right[2]*xx+forward[2]*z)];
    }
    function facet(local,rgb,outline=false) {
      const pts=local.map(q=>world(...q));
      const norm=cUnit(cCross(cSub(pts[1],pts[0]),cSub(pts[2],pts[0])));
      const sun=cDot(norm,[-.45,.77,.45]);
      const shade=.90+.22*sun;
      queue(pts,lit(rgb,shade),outline?lit(rgb,.65):null);
    }
    function squash(origin,radii,rgb,steps=9,rows=5) {
      const rings=[];
      for(let j=0;j<=rows;j++){
        const b=Math.PI*j/rows;
        rings.push(Array.from({length:steps},(_,i)=>{
          const a=TAU*i/steps;
          return [origin[0]+radii[0]*Math.sin(b)*Math.cos(a),origin[1]+radii[1]*Math.cos(b),origin[2]+radii[2]*Math.sin(b)*Math.sin(a)];
        }));
      }
      for(let j=0;j<rows;j++)for(let i=0;i<steps;i++){
        const k=(i+1)%steps;
        facet([rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k]],rgb);
      }
    }
    function beam(a,b,ra,rb,rgb,n=6) {
      const v=cUnit(cSub(b,a)), u=cUnit(cCross(v,Math.abs(v[2])>.84?[0,1,0]:[0,0,1]));
      const w=cCross(v,u);
      const ring=(point,r)=>Array.from({length:n},(_,i)=>{
        const ang=TAU*i/n;
        return point.map((q,j)=>q+r*(u[j]*Math.cos(ang)+w[j]*Math.sin(ang)));
      });
      const x=ring(a,ra), y=ring(b,rb);
      for(let i=0;i<n;i++){const k=(i+1)%n;facet([x[i],y[i],y[k],x[k]],rgb);}
    }
    // The shadow moves along the course beneath the flying body.
    const shadow=Array.from({length:12},(_,i)=>{
      const a=TAU*i/12;
      const spot=world(1.40*Math.cos(a)+.24,.02,2.85*Math.sin(a));
      return [spot[0],.025,spot[2]];
    });
    queue(shadow,"#382c2b43");
    const chest=inside?1.36:1.21;
    const poll=inside?1.78:1.54;
    squash([0,chest+rise,-.27],[inside?.49:.64,inside?.59:.45,inside?1.24:1.57],body,12,7);
    squash([0,chest-.21+rise,.33],[.45,.29,.95],belly,9,5);
    squash([0,chest+.04+rise,.61],[inside?.54:.63,.48,.75],body,11,6);
    squash([0,poll-.14+rise,1.17],[inside?.30:.42,.40,.71],body,10,6);
    squash([0,poll+rise,1.74],[inside?.30:.40,inside?.32:.26,.53],ridge,11,6);
    squash([0,poll-.10+rise,2.05],[.30,.15,.44],belly);
    squash([0,poll-.01+rise,2.15],[inside?.23:.34,.14,.34],body,9,5);
    for(let i=0;i<5;i++){
      const z=.83-i*.48, y=chest+.42+rise;
      facet([[-.10,y,z-.25],[0,y+(inside?.22:.34),z-.28],[.10,y,z+.12]],ridge,true);
    }
    for(const side of [-1,1]){
      const flap=-.10+cClamp((t-.26)*2.0,0,1)*.11-stroke;
      const wing=(x,y,z)=>{
        const y0=y-1.63;
        return [side*(x*Math.cos(flap)-y0*Math.sin(flap)),
          1.63+rise+x*Math.sin(flap)+y0*Math.cos(flap),z-.18*power*x];
      };
      const root=wing(.41,1.63,.34);
      const elbow=wing(inside?1.20:1.19,inside?2.08:1.88,inside?.14:-.16);
      const tip=wing(inside?2.42:2.09,inside?2.14:1.89,inside?-.68:-1.15);
      const point=wing(inside?2.11:1.69,1.58,inside?-2.02:-2.24);
      const second=wing(inside?1.58:1.07,1.39,inside?-1.98:-2.12);
      const third=wing(inside?1.05:.67,1.41,inside?-1.79:-1.66);
      const scallop1=wing(inside?1.94:1.43,1.56,inside?-1.60:-1.87);
      const scallop2=wing(inside?1.32:.91,1.41,inside?-1.61:-1.74);
      const hinge=[(root[0]+elbow[0])*.50,(root[1]+elbow[1])*.50,(root[2]+elbow[2])*.50];
      facet([root,elbow,tip,point,scallop1],film,true);
      facet([root,scallop1,second,scallop2],film.map(v=>v*.94),true);
      facet([root,scallop2,third],film.map(v=>v*.88),true);
      beam(root,elbow,.13,.065,ridge);
      beam(elbow,tip,.070,.016,ridge);
      beam(elbow,point,.037,.012,ridge,4);
      beam(hinge,second,.033,.010,ridge,4);
      beam(root,third,.025,.008,ridge,4);
      const horn=[side*.24,poll+.20+rise,1.57];
      const hornBend=[side*(inside?.38:.46),poll+(inside?.48:.31)+rise,inside?1.17:1.40];
      beam(horn,hornBend,.09,.050,belly);
      beam(hornBend,[side*(inside?.46:.50),poll+(inside?.62:.43)+rise,inside?.72:1.29],.049,0,belly);
      squash([side*(inside?.27:.35),poll+.066+rise,1.99],[.030,.047,.083],[255,223,145],7,4);
      for(const z of [.77,-1.16]){
        const leg=[side*.45,chest+rise,z];
        const knee=[side*(inside?.57:.48),.93+rise,z-.16];
        const toe=[side*(inside?.47:.33),(inside?.59:.87)+rise,z-(inside?.52:.37)];
        beam(leg,knee,inside?.15:.22,inside?.093:.14,body);
        beam(knee,toe,inside?.089:.13,.063,body);
        for(const spread of [-.065,.065]){
          const tip=[toe[0]+spread,toe[1]-.07,toe[2]-(inside?.25:.14)];
          beam(toe,tip,.061,.031,ridge);
          beam(tip,[tip[0],tip[1]-.095,tip[2]-.06],.031,.004,belly);
        }
      }
    }
    const tailTip=Math.sin(TAU*t*.72)*.34-.17;
    const tail=inside?
      [[0,1.25+rise,-1.33],[.06,1.09,-2.23],[tailTip*.62,1.05,-3.01],[tailTip,1.03,-3.70],[tailTip*1.3,1.06,-4.16]]:
      [[0,1.17+rise,-1.39],[.06,.97,-2.25],[tailTip*.46,.84,-3.14],[tailTip,.97,-3.89],[tailTip*1.3,1.35,-4.33]];
    for(let i=0;i<tail.length-1;i++)beam(tail[i],tail[i+1],.24-i*.054,Math.max(.022,.17-i*.048),body);
    const [x,y,z]=tail.at(-1);
    facet(inside?
      [[x-.28,y+.11,z-.18],[x,y,z+.32],[x+.25,y+.17,z-.21],[x,y+.06,z-.28]]:
      [[x-.11,y,z+.32],[x+.04,y+.40,z-.05],[x+.12,y+.09,z-.31],[x,y-.04,z+.04]],ridge,true);
  }
  model(false); model(true);
  faces.sort((a,b)=>b.z-a.z).forEach(f=>paintPolygon(g,f.view,f.fill,f.edge));
  const vignette=g.createRadialGradient(width*.56,height*.49,height*.27,width*.52,height*.49,height*.65);
  vignette.addColorStop(0,"transparent");vignette.addColorStop(1,"#24203188");
  g.fillStyle=vignette;g.fillRect(0,0,width,height);
}
