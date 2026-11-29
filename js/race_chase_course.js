/* Geometry shared by the road, runners, scenery and the finish camera.
   Positive lateral offsets go to the right of the local forward vector. */
function rcChaseCourse(race) {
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
  const level = {height:0, pitch:0, stroke:0};
  return {
    start,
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
      return {phase,breath,kick:reducedMotion?0:kick,gather:reducedMotion?0:gather,reserve:reducedMotion?0:reserve,chest:reducedMotion?0:chest,cycle:Math.floor(cycles-.43),
        vapor:reducedMotion || p>=1?0:((race.weather==="fog" || race.region==="ミストレイク地域") ? .88 : .63)+.28*surge+.18*fatigue,
        tint:plan.tint,charge:reducedMotion || p>=1?0:surge*(.30+.70*chest),power:reducedMotion?1:.95+.50*surge-.22*reserve-.37*gather-.68*glide-.12*fatigue,
        lean:reducedMotion?0:.052*surge+.088*kick-.10*gather-.036*fatigue,drive:reducedMotion?0:surge,glide:reducedMotion?0:glide};
    },
    sample(id,p) {
      const plan=plans.get(id);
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
