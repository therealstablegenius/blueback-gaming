// Original Blueback KC fictional cockpit motion contract. No provider, network,
// persistence, game mutation, or operational navigation. Game x east, y up, z south.
// Clock is an independent host simulation-tick clock; not wall time or observed aircraft.
export const FRAME='KC_XE_YU_ZS_MPS';
export const WIND_FRAME='ENU_TOWARD_MPS';
export const MAX_SAMPLE_AGE_TICKS=3;
export const MAX_WIND_SPAN_TICKS=3600;
const MAX_COMPONENT=1000, MAX_WIND_COMPONENT=100, MIN_GROUND_SPEED=.05, EPS=1e-6;
const tick=x=>Number.isSafeInteger(x)&&x>=0;
const finiteIn=(x,limit)=>Number.isFinite(x)&&Math.abs(x)<=limit;
const degrees=(east,north)=>((Math.atan2(east,north)*180/Math.PI)%360+360)%360;
const none=(status)=>({source:'SIM',status,ageTicks:null,simSeconds:null,headingDeg:null,trackDeg:null,groundMS:null,worldMS:null,verticalMS:null,airRelativeMS:null,windStatus:'UNAVAILABLE',windAgeTicks:null});
function windAt(w,epoch,at,now){
  if(w==null)return {status:'UNAVAILABLE'};
  if(w.source!=='SIM'||w.frame!==WIND_FRAME)return {status:'SOURCE_REJECTED'};
  if(!tick(w.epoch)||w.epoch!==epoch)return {status:'EPOCH_MISMATCH'};
  if(!tick(w.atTick)||!tick(w.validThroughTick)||w.validThroughTick<w.atTick||w.validThroughTick-w.atTick>MAX_WIND_SPAN_TICKS||
     ![w.eastMS,w.northMS,w.upMS].every(v=>finiteIn(v,MAX_WIND_COMPONENT)))return {status:'INVALID'};
  if(w.atTick>at)return {status:'FUTURE'};
  if(w.validThroughTick<now)return {status:'STALE'};
  return {status:'SIM',ageTicks:now-w.atTick,e:w.eastMS,n:w.northMS,u:w.upMS};
}
/** Consume only the local KernelTrack 48-slot snapshot, not a LIVE/SCHEDULED envelope.
 * Explicit local session epoch is required and must be changed on respawn/restart.
 * Track (north clockwise) is null near rest; heading is null for a vertical nose.
 * Ground speed = horizontal earth-relative motion. Wind is a TOWARD velocity vector,
 * not wind-from degrees. Model air-relative norm is not instrument-calibrated IAS.
 * No default zero wind: unknown wind suppresses air-relative speed.
 */
export function deriveMotion(sample,clock,wind=null){
  if(!sample||sample.source!=='SIM'||sample.frame!==FRAME)return none('SOURCE_REJECTED');
  if(!clock||!tick(clock.epoch)||!tick(clock.tick)||typeof clock.paused!=='boolean')return none('CLOCK_INVALID');
  if(!tick(sample.epoch)||sample.epoch!==clock.epoch)return none('EPOCH_MISMATCH');
  if(clock.paused)return none('PAUSED');
  const s=sample.slots;
  if(!(s instanceof Float64Array)||!(s.buffer instanceof ArrayBuffer)||s.length!==48||!tick(s[41])||!Number.isFinite(s[40])||s[40]<0)return none('SAMPLE_INVALID');
  const at=s[41],age=clock.tick-at;
  if(age<0)return none('FUTURE');
  if(age>MAX_SAMPLE_AGE_TICKS)return none('STALE');
  const [e,u,z]=[s[3],s[4],s[5]],n=-z;
  if(![e,u,z].every(v=>finiteIn(v,MAX_COMPONENT)))return none('SAMPLE_INVALID');
  const [w,x,y,q]=[s[6],s[7],s[8],s[9]],norm=Math.hypot(w,x,y,q);
  if(!Number.isFinite(norm)||Math.abs(norm-1)>EPS)return none('SAMPLE_INVALID');
  const qw=w/norm,qx=x/norm,qy=y/norm,qz=q/norm;
  const fe=-2*(qx*qz+qw*qy),fn=1-2*(qx*qx+qy*qy);
  const groundMS=Math.hypot(e,n),worldMS=Math.hypot(e,n,u),aw=windAt(wind,sample.epoch,at,clock.tick);
  return {source:'SIM',status:'CURRENT',ageTicks:age,simSeconds:s[40],
    headingDeg:Math.hypot(fe,fn)<EPS?null:degrees(fe,fn),
    trackDeg:groundMS<MIN_GROUND_SPEED?null:degrees(e,n),groundMS,worldMS,verticalMS:u,
    airRelativeMS:aw.status==='SIM'?Math.hypot(e-aw.e,n-aw.n,u-aw.u):null,
    windStatus:aw.status,windAgeTicks:aw.ageTicks??null};
}
const decimal=v=>v===null?'—':v.toFixed(1)+' m/s';
const bearing=v=>v===null?'—':String(Math.round(v)%360).padStart(3,'0')+'°';
/** Text-only display contract; labels remain meaningful without color, audio or motion. */
export function motionRows(r){
  return [
    {label:'Source',value:'SIM · '+r.status},
    {label:'Sample age (local tick clock)',value:r.ageTicks===null?'—':r.ageTicks+' ticks'},
    {label:'Model heading (true north axis)',value:bearing(r.headingDeg)},
    {label:'Ground track (true north axis)',value:bearing(r.trackDeg)},
    {label:'Horizontal ground speed',value:decimal(r.groundMS)},
    {label:'Vertical speed (+ up)',value:decimal(r.verticalMS)},
    {label:'3D earth-relative speed',value:decimal(r.worldMS)},
    {label:'Model air-relative speed (not IAS)',value:decimal(r.airRelativeMS)},
    {label:'Fictional wind',value:r.windStatus+(r.windAgeTicks===null?'':' · '+r.windAgeTicks+' ticks old')}
  ];
}
