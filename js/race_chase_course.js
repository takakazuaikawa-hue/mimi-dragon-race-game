/* Geometry shared by the road, runners, scenery and the finish camera.
   Positive lateral offsets go to the right of the local forward vector. */
function rcChaseCourse(race) {
  const built=race.shintoRoad&&typeof ShintoWorks!=="undefined"&&ShintoWorks.course(race);
  if(built)return built;
  const grand = race.region === "グランドクロック地域";
  const straight = 200, radius = 78, bend = Math.PI * radius;
  const length = ({short:420, mid:500, long:590, marathon:680})[race.distance] || 500;
  const smooth = x => x*x*(3-2*x);
  const clamp = x => Math.min(1, Math.max(0, x));
  function heading(p) {
    const mid = clamp(3*p-1), end = clamp(3*p-2);
    const sweep = race.mid === "grand_turn" ? 1.62 :
      race.mid === "aerial_wind_lane" ? -.62 : .32;
    const esses = race.mid === "repeated_small_turns" ? .48*Math.sin(2*Math.PI*mid) : 0;
    return sweep*smooth(mid) + esses + (race.late === "final_grand_turn" ? 1.18*smooth(end) : 0);
  }
  function height(p) {
    const mid = clamp(3*p-1);
    const climb = race.early === "uphill_start" ? 5*smooth(clamp(3*p)) : 0;
    const crest = race.mid === "rolling_terrain" ? 3.8*Math.sin(2*Math.PI*mid)**2 :
      race.mid === "aerial_wind_lane" ? 5*Math.sin(Math.PI*mid)**2 :
      race.mid === "crowded_bridge" ? 2.8*Math.sin(Math.PI*mid)**2 : 0;
    return climb+crest;
  }
  if (grand) {
    const lap = 2*(straight+bend);
    const distance = p => p < 1/3 ? 3*p*straight : p < 2/3 ?
      straight+(3*p-1)*bend : straight+bend+(3*p-2)*straight*.62;
    function point(s, offset) {
      let d = ((s%lap)+lap)%lap;
      let x, z, yaw;
      const r = radius+offset;
      if (d < straight) { x=d-straight/2; z=r; yaw=0; }
      else if ((d-=straight)<bend) { yaw=d/radius; x=straight/2+Math.sin(yaw)*r; z=Math.cos(yaw)*r; }
      else if ((d-=bend)<straight) { x=straight/2-d; z=-r; yaw=Math.PI; }
      else { yaw=Math.PI+(d-straight)/radius; x=-straight/2+Math.sin(yaw)*r; z=Math.cos(yaw)*r; }
      return {x,z,y:height(Math.min(1,Math.max(0,s/(3*straight)))),yaw};
    }
    return {grand, distance, point, start:0, end:lap};
  }
  // Integrate the course tangent once. Run-in and run-out extend the end
  // tangents so a finisher never wraps around to the starting line.
  const steps=360, step=length/steps, xs=[0], zs=[0];
  for(let i=0;i<steps;i++){
    const a=heading((i+.5)/steps);
    xs.push(xs[i]+step*Math.cos(a)); zs.push(zs[i]-step*Math.sin(a));
  }
  function point(s, offset) {
    const p=clamp(s/length), i=Math.min(steps-1,Math.floor(p*steps));
    const f=p*steps-i, tangent=heading(p), ext=s-p*length;
    // Carry the approach and exit around the shore/ridge beyond the timed straight.
    // A camera looking back down the course must never see the quad end in mid-air.
    const sign=Math.sign(ext), beyond=Math.max(0,Math.abs(ext)-35);
    const turn=Math.min(1.35,beyond/110), rest=beyond-turn*110;
    const along=sign*(Math.min(35,Math.abs(ext))+110*Math.sin(turn)+rest*Math.cos(turn));
    const lateralBend=110*(1-Math.cos(turn))+rest*Math.sin(turn);
    const yaw=tangent+sign*turn;
    const x=xs[i]+(xs[i+1]-xs[i])*f-xs[steps/2]+along*Math.cos(tangent)-lateralBend*Math.sin(tangent);
    const z=zs[i]+(zs[i+1]-zs[i])*f-zs[steps/2]-along*Math.sin(tangent)-lateralBend*Math.cos(tangent);
    const neck=race.early==="narrow_start" ? .23*(1-smooth(clamp(3*p))) : 0;
    const bridge=race.mid==="crowded_bridge" ? .20*Math.sin(Math.PI*clamp(3*p-1))**2 : 0;
    const lateral=offset*(1-neck-bridge);
    return {x:x+Math.sin(yaw)*lateral,z:z+Math.cos(yaw)*lateral,y:height(p),yaw};
  }
  return {grand, distance:p=>p*length, point, start:-430, end:length+430};
}

// Height above the track, shared by both cameras. Sample by distance so
// pausing, scrubbing and a change of leader never restart the manoeuvre.
function rcRaceFlight(race, dragons, rigs, reducedMotion, duration=55) {
  const course=rcChaseCourse(race);
  const wind = race.mid === "aerial_wind_lane";
  const confined = race.mid === "crowded_bridge" || race.mid === "repeated_small_turns";
  const start = wind ? .30 : confined ? .61 : .46;
  const plans = new Map(dragons.map((dr,i) => {
    const wing = Math.max(0, Math.min(100, dr.dragon.stats?.wing ?? 55));
    const surge = dr.events.find(ev => ev.type === "surge");
    const offset = surge ? Math.max(-.036,Math.min(.036,(surge.u-.55)*.12)) : 0;
    const takeoff = start+offset+(60-wing)*.0006;
    const cadence=(dr.id==="poro"?6.6:5.45)+(wing-55)*.012;
    const design=dragonDesign(dr.id),accent=design.accent;
    const tint=accent==="ember" || accent==="firegold" ? "amber" : accent==="snow" || accent==="mist" ? "ice" : "pearl";
    const period=dr.id==="poro"?1.28:design.build==="heavy"?2.05:1.72;
    const offsetCycles=Array.from(dr.id).reduce((n,c)=>(n*31+c.charCodeAt(0))%997,0)/997;
    const kickAt=surge?.reserveKick?surge.u:null;
    let strokeOffset=0;
    if(kickAt!==null && !reducedMotion){
      // Arrive at the top of the stroke when this dragon releases. Spread
      // the phase correction over the gather so neither wing snaps into pose.
      const lift=kickAt-.006;
      const phase=i*1.81+cadence*duration*dr.finishTau*(lift*.48+tlInterp(dr._cum,lift)*.52);
      const difference=Math.PI*.5-phase;
      strokeOffset=Math.atan2(Math.sin(difference),Math.cos(difference));
    }
    return [dr.id,{dr,kickAt,strokeOffset,tint,period,offsetCycles,seed:i*1.81,cadence,rig:rigs[i],takeoff,crest:takeoff+(wind ? .17 : .105),
      metres:(wind ? 9 : confined ? 3.2 : 5.8)*(.68+wing*.005)}];
  }));
  // Compare adjacent intervals of course travel on the race clock. This also
  // works on the first frame after a camera cut or a backwards seek.
  function acceleration(id,tau){
    const dr=plans.get(id).dr;
    const own=tau/dr.finishTau, step=.46/(duration*dr.finishTau);
    if(reducedMotion || own<3*step || own>=1)return 0;
    const recent=tlInterp(dr._cum,own)-tlInterp(dr._cum,own-step);
    const before=(tlInterp(dr._cum,own-step)-tlInterp(dr._cum,own-3*step))*.5;
    const gain=Math.max(0,Math.min(1,(recent-before)/Math.max(step*.35,before)/.25));
    return gain*gain*(3-2*gain);
  }
  const level = {height:0, pitch:0, stroke:0};
  return {
    start,course,acceleration,
    setStride(id,length){plans.get(id).stride=length;},
    lastCrest:Math.max(...Array.from(plans.values(),plan=>plan.crest)),
    beat(id,p,tau){
      const plan=plans.get(id),own=tau/plan.dr.finishTau;
      // Mix elapsed time with distance travelled. Acceleration increases
      // the beat frequency without a phase jump at a cut, pause or overtake.
      const since=plan.kickAt===null?1:own-plan.kickAt;
      const kick=tlKickThrust(since), gather=tlKickGather(since);
      const reserve=plan.kickAt===null?0:1-tlKickWindow(own,.30,.62);
      const surge=plan.dr.events.reduce((peak,ev)=>{
        if(ev.type!=="surge")return peak;
        if(ev.reserveKick)return Math.max(peak,kick);
        const d=Math.min(1,Math.abs(own-ev.u)/.055);
        return Math.max(peak,1-d*d*(3-2*d));
      },0);
      // Integrate distance into the respiratory clock. A surge or a late
      // fade shortens the breaths smoothly, including on a backward seek.
      const cycles=plan.offsetCycles+duration*(.46*tau+.54*Math.min(1,p)*plan.dr.finishTau)/plan.period+
        (plan.dr.collapse?2.8*Math.max(0,own-.68)**2:0)+
        plan.dr.events.reduce((n,e)=>e.type==="surge"?n+.30*Math.atan((own-e.u)*32)/Math.PI:n,0);
      const breath=cycles-Math.floor(cycles);
      const inhale=Math.min(1,breath/.43),release=Math.max(0,Math.min(1,(breath-.43)/.37));
      const chest=Math.sin(inhale*Math.PI*.5)**2*(1-release*release*(3-2*release));
      const wingClock=duration*(tau*.48+Math.min(p,1)*plan.dr.finishTau*.52);
      // Integrate a short burst of faster strokes; never restart the wing phase.
      const phase=plan.seed+plan.cadence*wingClock+(plan.kickAt===null || reducedMotion?0:
        plan.strokeOffset*tlKickWindow(since,-.067,-.009)+5.8*tlKickWindow(since,-.006,.060));
      const fatigue=plan.dr.collapse?Math.min(1,Math.max(0,(own-.68)*6)):0;
      const glide=Math.max(0,Math.min(1,(p-plan.crest)*19,(.91-p)*18))*
        (.5+.5*Math.sin(p*38+plan.seed))*(1-surge);
      // The loaded downstroke is shorter than the return. Body lift follows
      // the shoulder; the wrist keeps travelling after the shoulder turns.
      const swing=phase+.30*(1-Math.sin(phase));
      const extension=Math.sin(swing),recovery=(1+Math.cos(swing))*.5;
      const accel=acceleration(id,tau);
      const thrust=reducedMotion?0:Math.max(kick*.84,accel);
      const amplitude=reducedMotion?0:(.93+.30*surge+.20*accel-.19*reserve-.27*gather)*(1-.86*glide);
      if(plan.winged==null && plan.rig?.ok)plan.winged=plan.rig.rig.parts.some(part=>part.role==="wing");
      const heave=plan.winged?amplitude*Math.sin(swing-2.67):0;
      const stride=plan.seed+course.distance(p)*2*Math.PI/(plan.stride||4.0);
      return {phase,breath,accel,thrust,winged:plan.winged,extension,recovery,amplitude,heave,stride,mobile:!reducedMotion,kick:reducedMotion?0:kick,gather:reducedMotion?0:gather,reserve:reducedMotion?0:reserve,chest:reducedMotion?0:chest,cycle:Math.floor(cycles-.43),
        vapor:reducedMotion || p>=1?0:((race.weather==="fog" || race.region==="ミストレイク地域") ? .88 : .63)+.28*surge+.18*fatigue,
        tint:plan.tint,charge:reducedMotion || p>=1?0:surge*(.30+.70*chest),power:reducedMotion?1:.95+.50*surge-.22*reserve-.37*gather-.68*glide-.12*fatigue,
        lean:reducedMotion?0:.046*surge+.060*kick+.065*accel-.10*gather-.036*fatigue,drive:reducedMotion?0:surge,glide:reducedMotion?0:glide};
    },
    sample(id,p) {
      const plan=plans.get(id);
      if(course.survey&&!reducedMotion&&plan?.rig?.rig?.parts.some(part=>part.role==="wing")){
        const {sectionsAt:legs,length}=course.survey;
        const [water,hill,sky]=legs;
        // 水面すれすれ → 火口へ → 峡谷を横断。飛ばない子のためには足場が続く。
        const rise=ShintoWorks.between;
        const flightHeight=u=>{
          const coast=rise(u,water.a-.01,water.a+.062)*(1-rise(u,hill.a-.032,hill.a+.046));
          const soaring=rise(u,hill.a+.055,sky.a+.048)*(1-rise(u,sky.b-.054,.91));
          const lift=id==="phenix"?3.5*rise(u,sky.b-.085,sky.b)*(1-rise(u,sky.b+.018,.97)):0;
          const low=id==="glaze"||id==="yomi"?.08:id==="poro"?.78:1.38;
          return low*coast+plan.metres*1.72*soaring+lift;
        };
        const climb=(flightHeight(p+.001)-flightHeight(p-.001))/(.002*length);
        return {height:flightHeight(p),pitch:Math.atan(climb),stroke:Math.max(-1,Math.min(1,climb*12))};
      }
      if(reducedMotion || !plan || p<=plan.takeoff || p>=.90 ||
          !plan.rig?.rig?.parts.some(part=>part.role==="wing"))return level;
      const rising=p<plan.crest;
      const span=rising ? plan.crest-plan.takeoff : .90-plan.crest;
      const t=rising ? (p-plan.takeoff)/span : (.90-p)/span;
      const slope=(rising?1:-1)*6*t*(1-t);
      return {height:plan.metres*t*t*(3-2*t),
        pitch:Math.atan(slope*plan.metres/(span*480)),stroke:slope/1.5};
    }
  };
}

// Coordinates are sampled from each original L3 painting. The road is above
// the foreground curb at Ringrosso and below the far curb at Mistlake.
const RC_CHASE_PAINT = {
  grandclock:{road:[.27,.548,.115,.07], verge:[.04,.79,.09,.17]},
  lumina:    {road:[.42,.59,.12,.08], verge:[.68,.78,.10,.12]},
  ringrosso: {road:[.34,.48,.12,.09], verge:[.24,.84,.11,.10]},
  caldera:   {road:[.39,.61,.10,.08], verge:[.44,.83,.11,.10]},
  mistlake:  {road:[.46,.62,.10,.10], verge:[.66,.81,.09,.11]},
  vento:     {road:[.44,.57,.11,.09], verge:[.22,.80,.12,.12]},
  notte:     {road:[.38,.56,.11,.08], verge:[.48,.82,.12,.10]},
  lapan:     {road:[.37,.56,.11,.09], verge:[.64,.82,.11,.10]}
};

// Neutral alpha is shared by the WebGL puffs and the tinted broadcast stamps.
const RC_BREATH_COLORS={amber:"#ffd3a2",ice:"#c3efff",pearl:"#e1e8e5"};
const rcBreathStamps=new Map();
// Each race painting contains both wings. These points trace the visible
// leading edge to the near wrist, then the forearm back to its shoulder.
// Coordinates are percentages of the original cutout, independent of its mip.
const RC_NEAR_WING={
  akane:[68,0,74,9,69,91],arashi:[53,2,66,17,68,92],baran:[57,0,77,13,73,87],benio:[45,7,64,14,62,92],
  chiri:[58,3,65,33,66,82],enma:[53,0,66,2,62,86],gando:[59,2,70,12,63,78],gekka:[26,5,66,42,65,90],
  glaze:[32,7,66,37,62,91],goka:[46,3,68,8,65,89],guren:[45,7,60,13,59,90],hayao:[52,0,69,15,69,88],
  hayate:[50,1,65,17,64,89],hibana:[50,0,65,17,65,89],kabe:[45,0,57,5,49,95],kazemaru:[46,0,78,21,65,88],
  kirari:[31,0,65,36,64,88],kogane:[45,0,63,15,62,88],miruka:[23,12,68,50,66,91],momu:[49,2,65,25,67,85],
  murasame:[26,8,65,42,64,90],nagi:[44,0,68,16,63,94],phenix:[39,31,69,43,71,91],poro:[28,21,71,53,69,91],
  raijin:[47,0,66,20,64,91],raiou:[44,12,63,30,61,87],raika:[28,25,67,30,65,91],reppu:[46,0,74,33,67,90],
  rosso:[51,2,72,27,68,93],rubel:[34,4,71,45,68,90],sazare:[47,0,70,26,63,91],senpu:[48,0,67,29,62,91],
  seram:[15,10,78,34,80,90],shakunetsu:[42,9,59,17,59,91],shio:[51,0,68,18,62,89],shirahae:[25,9,69,44,68,91],
  sora:[48,1,72,11,65,90],souten:[36,22,66,43,67,95],stella:[37,13,63,40,71,96],susu:[49,1,64,17,62,89],
  tenku:[54,1,77,10,64,92],tsumuji:[45,1,69,29,66,91],yoi:[25,9,65,43,63,91],yomi:[28,11,66,46,63,89],
  yugiri:[26,5,72,38,68,91],yumeji:[46,2,69,35,68,86]
};
function rcSingleWing(id,img){
  const fit=RC_NEAR_WING[id];
  if(!fit)return img;
  const [start,top,wrist,y,root,base]=fit;
  const w=img.width/100,h=img.height/100;
  const cut=document.createElement("canvas");
  cut.width=Math.max(1,Math.ceil((Math.max(wrist+5,root+1))*w));cut.height=img.height;
  const pen=cut.getContext("2d");
  pen.scale(w,h);pen.beginPath();pen.moveTo(0,0);pen.lineTo(start,0);pen.lineTo(start,top);
  pen.quadraticCurveTo((start+wrist)*.51,top+(y-top)*.21,wrist,y);
  pen.quadraticCurveTo(wrist+4,y-1,wrist+5,y+6);
  pen.quadraticCurveTo(wrist+1,y+4,wrist-1,y+8);
  pen.bezierCurveTo(wrist-5,y+14,root-8,base-15,root,base);
  pen.quadraticCurveTo(root-4,base+3,root-10,base-1);
  pen.lineTo(0,100);pen.closePath();pen.clip();pen.setTransform(1,0,0,1,0,0);
  pen.drawImage(img,0,0);
  // Discard disconnected flecks from the far wing or painted toes. Classify
  // only a thumbnail; the final edge and colour still come from the full art.
  const stamp=document.createElement("canvas");stamp.width=80;stamp.height=64;
  const small=stamp.getContext("2d",{willReadFrequently:true});small.drawImage(cut,0,0,80,64);
  const frame=small.getImageData(0,0,80,64),labels=new Uint16Array(80*64),queue=new Uint16Array(labels.length);
  let label=0,largest=0,area=0;
  for(let i=0;i<labels.length;i++){
    if(labels[i] || frame.data[i*4+3]<35)continue;
    label++;let length=1;queue[0]=i;labels[i]=label;
    for(let j=0;j<length;j++){
      const pos=queue[j],x=pos%80;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const n=pos+80*dy+dx;
        if(x+dx<0 || x+dx>=80 || n<0 || n>=labels.length || labels[n] || frame.data[n*4+3]<35)continue;
        labels[n]=label;queue[length++]=n;
      }
    }
    if(length>area){area=length;largest=label;}
  }
  if(label>1){
    // Cut only isolated painted cells; leave fully transparent cells and
    // antialiased contour pixels around the retained component untouched.
    for(let i=0;i<labels.length;i++)frame.data[4*i+3]=labels[i] && labels[i]!==largest?0:255;
    small.putImageData(frame,0,0);pen.globalCompositeOperation="destination-in";pen.drawImage(stamp,0,0,cut.width,cut.height);
  }
  return cut;
}

// Register the surviving painted wing to the chest once per rig. The crop can
// end at a wrist or a transparent margin; neither is the shoulder joint.
function rcWingAttachment(id,wing,body){
  if(wing._attachment)return wing._attachment;
  const art=wing._single || (wing._single=rcSingleWing(id,wing._img));
  const mask=document.createElement("canvas");mask.width=96;mask.height=80;
  const pen=mask.getContext("2d",{willReadFrequently:true});
  function solidPoint(img,u,v){
    const w=mask.width,h=mask.height;
    pen.clearRect(0,0,w,h);pen.drawImage(img,0,0,w,h);
    const pixels=pen.getImageData(0,0,w,h).data;
    let best=Infinity,point={u,v};
    for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
      const i=4*(y*w+x)+3;
      if(Math.min(pixels[i],pixels[i-8],pixels[i+8],pixels[i-8*w],pixels[i+8*w])<160)continue;
      const a=(x+.5)/w,b=(y+.5)/h;
      const distance=((a-u)*img.width)**2+((b-v)*img.height)**2;
      if(distance<best){best=distance;point={u:a,v:b};}
    }
    return point;
  }
  const fit=RC_NEAR_WING[id],r=wing.rect,b=body.rect;
  const rootU=fit?fit[4]*.01:(wing.pivot.x-r.x)/r.w;
  const rootV=fit?fit[5]*.01:(wing.pivot.y-r.y)/r.h;
  const joint=solidPoint(art,rootU*wing._img.width/art.width,rootV);
  const chest=solidPoint(body._img,(wing.pivot.x-b.x)/b.w,(wing.pivot.y-b.y)/b.h);
  return wing._attachment={...joint,x:b.x+chest.u*b.w,y:b.y+chest.v*b.h};
}

function rcBreathStamp(color){
  if(rcBreathStamps.has(color))return rcBreathStamps.get(color);
  const cv=document.createElement("canvas");cv.width=72;cv.height=48;
  const pen=cv.getContext("2d");
  for(const [x,y,rx,ry,a] of [[29,25,26,12,.76],[42,20,19,12,.62],[48,28,18,9,.38],[20,26,16,6,.46]]){
    pen.save();pen.translate(x,y);pen.scale(rx,ry);
    const g=pen.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(.42,color+"bb");g.addColorStop(1,color+"00");
    pen.globalAlpha=a;pen.fillStyle=g;pen.fillRect(-1,-1,2,2);pen.restore();
  }
  rcBreathStamps.set(color,cv);return cv;
}
// Sequential parcels separate from the nostril during the outward stroke.
// Fixed phases let the same exhale survive an orbit, pause or replay.
function rcBreathParcel(beat,i){
  const a=(beat.breath-.43-i*.046)/.36;
  if(a<=0 || a>=1 || !beat.vapor)return null;
  const power=1+beat.drive*.52;
  return {ahead:(.12+1.65*a)*power,up:.035-.12*a+.69*a*a,
    spread:.07+.56*a,size:(.27+1.28*a)*power,
    opacity:Math.sin(Math.min(1,a*6)*Math.PI*.5)*(1-a)**1.12*beat.vapor};
}
