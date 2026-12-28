// Standalone fictional apron kinematics; no airport, engine, feed, or scene wiring.
// Orthonormal fixed pavement plane in local scene metres X east, Y up, Z south.
// Travel reference is main axle midpoint, not the aircraft model origin.
const MAX_PAVEMENT_SLOPE = .05;
const LEGS = Object.freeze([
  Object.freeze({phase:'TAXI_TO_FUEL',start:0,end:12,metres:32,offset:0}),
  Object.freeze({phase:'FUELING',start:12,end:42,metres:0,offset:32}),
  Object.freeze({phase:'TAXI_TO_PARK',start:42,end:51,metres:24,offset:32}),
  Object.freeze({phase:'PARKED',start:51,end:61,metres:0,offset:56}),
  Object.freeze({phase:'TAXI_TO_HANGAR',start:61,end:67,metres:16,offset:56}),
]);
const WHEELS = Object.freeze([
  Object.freeze({name:'nose',forward:3,right:0,radius:.26}),
  Object.freeze({name:'left-main',forward:0,right:-1.15,radius:.36}),
  Object.freeze({name:'right-main',forward:0,right:1.15,radius:.36}),
]);
const magnitude = a => Math.hypot(...a);
const normalize = a => {const n=magnitude(a);return a.map(x=>x/n);};
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const add = (a,b,k=1) => a.map((x,i)=>x+b[i]*k);
const xyz = a => ({x:a[0],y:a[1],z:a[2]});
const clip = (n,a,b) => Math.min(b,Math.max(a,n));

export function createAirportTurnService({origin,headingRadians=0,grade=0,crossfall=0,turn=1}={}) {
  if(!origin||![origin.x,origin.y,origin.z,headingRadians,grade,crossfall].every(Number.isFinite)
      ||magnitude([grade,crossfall])>MAX_PAVEMENT_SLOPE||![1,-1].includes(turn))
    throw new RangeError('Expected finite fictional local plane, slope <= 5%, turn ±1');
  // Restrict coordinate magnitude so sub-millimetre numerical tests are meaningful.
  const start=[origin.x,origin.y,origin.z];
  if(start.some(v=>Math.abs(v)>1e6))throw new RangeError('Use a bounded local origin');
  const east=Math.sin(headingRadians),south=-Math.cos(headingRadians);
  const initialForward=normalize([east,grade,south]);
  const n=normalize([-grade*east+crossfall*south,1,-grade*south-crossfall*east]);
  const initialRight=normalize(cross(initialForward,n));
  // Positive turn rotates toward the local right, unlike OpenDRIVE's plan-view sign.
  // Arc lengths are measured on the pavement plane, not on an ellipsoid.
  const curvature=turn*Math.PI/48; // quarter-turn over 24 m
  function sample(elapsedSeconds){
    if(!Number.isFinite(elapsedSeconds)||elapsedSeconds<0)throw new RangeError('Expected finite nonnegative simulation time');
    const leg=LEGS.find(l=>elapsedSeconds<l.end);
    const t=leg?clip((elapsedSeconds-leg.start)/(leg.end-leg.start),0,1):1;
    const distance=leg?leg.offset+leg.metres*t*t*(3-2*t):72;
    const speedMps=leg?leg.metres*6*t*(1-t)/(leg.end-leg.start):0;
    const approach=Math.min(distance,32),arc=clip(distance-32,0,24),exit=Math.max(0,distance-56);
    const angle=curvature*arc;
    const ca=Math.cos(angle),sa=Math.sin(angle);
    const forward=add(initialForward.map(v=>v*ca),initialRight,sa);
    const right=add(initialRight.map(v=>v*ca),initialForward,-sa);
    const along=approach+sa/curvature+exit*ca;
    const side=(1-ca)/curvature+exit*sa;
    const axle=add(add(start,initialForward,along),initialRight,side);
    const activeK=leg?.phase==='TAXI_TO_PARK'&&speedMps>0?curvature:0;
    // Main-wheel differential path lengths; nose steer is tangent to its own curve.
    // A step in steering occurs at zero ground speed, with no rolling jump.
    const wheels=WHEELS.map(w=>{
      const contact=add(add(axle,forward,w.forward),right,w.right);
      const factor=Math.hypot(1-curvature*w.right,curvature*w.forward);
      const velocityFactor=Math.hypot(1-activeK*w.right,activeK*w.forward);
      return {name:w.name,radius:w.radius,contact:xyz(contact),center:xyz(add(contact,n,w.radius)),
        steerRadians:Math.atan2(activeK*w.forward,1-activeK*w.right),
        rollRadians:(approach+arc*factor+exit)/w.radius,
        speedMps:speedMps*velocityFactor};
    });
    return {source:'SIM',phase:leg?.phase??'HANGARED',...xyz(axle),speedMps,
      headingRadians:Math.atan2(forward[0],-forward[2]),
      pitchRadians:Math.atan2(forward[1],Math.hypot(forward[0],forward[2])),
      bankRadians:Math.atan2(right[1],Math.hypot(right[0],right[2])),
      forward:xyz(forward),right:xyz(right),normal:xyz(n),distanceMetres:distance,wheels,
      fuelFraction:.25+.75*clip((elapsedSeconds-12)/30,0,1)};
  }
  return Object.freeze({sample,completionSeconds:67});
}
