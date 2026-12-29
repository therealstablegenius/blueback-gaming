// Fictional tabletop motion model, not human swimming or fluid dynamics.
export const DT=1/60;
export const M=Object.freeze({lane:8,half:4,margin:1.4,maxX:2.6,drive:2.4,drag:2,scale:.8,arm1:.48,arm2:.46,leg1:.42,leg2:.43});
export function createRun(){return {x:-M.maxX,v:0,t:0,distance:0,strokeDistance:0,dir:1,lengths:0,phase:'ready',drive:true,recorded:false,fault:null};}
// This is an internal coherence check, not identity/security or physical validation.
const EPS=1e-9, span=2*M.maxX, speedLimit=M.drive/M.drag;
function coherent(s){
 if(!s||![s.x,s.v,s.t,s.distance,s.strokeDistance].every(Number.isFinite)||
    Math.abs(s.x)>M.maxX+EPS||s.v<0||s.v>speedLimit+EPS||s.t<0||
    s.distance<0||s.distance>2*span+EPS||s.distance>speedLimit*s.t+EPS||
    s.strokeDistance<0||s.strokeDistance>s.distance||
    ![1,-1].includes(s.dir)||typeof s.drive!=='boolean'||
    typeof s.recorded!=='boolean'||s.fault!==null)return false;
 const close=(a,b)=>Math.abs(a-b)<=EPS;
 if(s.phase==='turn')return s.lengths===1&&s.dir===1&&s.v===0&&
    close(s.x,M.maxX)&&close(s.distance,span)&&!s.recorded;
 if(s.phase==='review'||s.phase==='complete')return s.lengths===2&&s.dir===-1&&s.v===0&&
    close(s.x,-M.maxX)&&close(s.distance,2*span)&&s.recorded===(s.phase==='complete');
 if(!['ready','travel','paused'].includes(s.phase)||![0,1].includes(s.lengths)||
    s.dir!==(s.lengths===0?1:-1)||s.recorded)return false;
 const progress=M.maxX+s.dir*s.x;
 if(!close(s.distance,s.lengths*span+progress))return false;
 return s.phase==='ready'?(close(progress,0)&&s.v===0):M.maxX-s.dir*s.x>0;
}
function fault(s){if(s&&typeof s==='object'){s.phase='fault';s.fault='invalid state or tick';s.recorded=false;}return false;}
function validAction(s,phases){return !!s&&phases.includes(s.phase)&&(coherent(s)||fault(s));}
export function start(s){if(!validAction(s,['ready','paused']))return false;s.phase='travel';return true;}
export function pause(s){if(!validAction(s,['travel']))return false;s.phase='paused';return true;}
export function throttle(s,on){if(typeof on!=='boolean'||!validAction(s,['travel','paused','ready']))return false;s.drive=on;return true;}
export function turn(s){if(!validAction(s,['turn']))return false;s.dir=-1;s.phase='ready';return true;}
export function record(s){if(!validAction(s,['review']))return false;s.recorded=true;s.phase='complete';return true;}
// Exact integral of the fictional first-order response. Split the nonnegative
// initial-velocity and target terms; use a local Taylor series to avoid small-z cancellation.
function displacement(v0,target,dt){
 const z=M.drag*dt, decay=-Math.expm1(-z), a=decay/M.drag;
 const b=z<.001?z*z*(.5+z*(-1/6+z*(1/24+z*(-1/120+z/720))))/M.drag:dt-a;
 return v0*a+target*b;
}
function markerTime(v0,target,remaining,dt){
 let lo=0,hi=dt;
 // Monotone distance for v0,target >=0. Fixed bound; no iterative wall-clock dependency.
 for(let i=0;i<48;i++){const mid=(lo+hi)/2;
   if(displacement(v0,target,mid)>=remaining)hi=mid;else lo=mid;
 }
 return hi;
}
export function step(s,dt=DT){
 if(!s||s.phase!=='travel')return false;
 if(!Number.isFinite(dt)||dt<=0||dt>.1||!coherent(s))return fault(s);
 const target=s.drive?speedLimit:0,v0=s.v,dx=displacement(v0,target,dt),before=s.distance;
 const remaining=M.maxX-s.x*s.dir;
 const arrived=dx>=remaining||s.dir*(s.x+s.dir*dx)>=M.maxX;
 if(arrived){
   s.t+=markerTime(v0,target,remaining,dt);
   s.x=M.maxX*s.dir;s.v=0;s.lengths++;s.distance=span*s.lengths;
   s.phase=s.lengths===1?'turn':'review';
 }else{
   s.x+=s.dir*dx;s.distance+=dx;s.t+=dt;
   s.v=v0+(target-v0)*(-Math.expm1(-M.drag*dt));
 }
 // Artistic stroke phase advances only on accepted powered displacement. Coast
 // still moves the torso via linear resistance; paused/turn/idle do not stroke.
 // Clamp numerical roundoff, without changing route distance or reported time.
 if(s.drive)s.strokeDistance=Math.min(s.distance,s.strokeDistance+(s.distance-before));
 return true;
}
// Local-space joint chains. Vary joint angles, never segment length.
export function limbPose(distance,side,leg=false){
 const phase=2*Math.PI*distance/1.0+(side===1?Math.PI:0);
 const a=leg?.15*Math.sin(phase):.65*Math.sin(phase), b=leg?.23+.14*Math.cos(phase):.45+.32*Math.cos(phase);
 const root=leg?[side*.17,.17,.55]:[side*.25,.24,-.3], l1=leg?M.leg1:M.arm1,l2=leg?M.leg2:M.arm2,sign=leg?1:-1;
 const joint=[root[0],root[1]+l1*Math.sin(a),root[2]+sign*l1*Math.cos(a)];
 const end=[joint[0],joint[1]+l2*Math.sin(a+b),joint[2]+sign*l2*Math.cos(a+b)];
 return {root,joint,end};
}
export const clearance=s=>M.half-M.margin-Math.abs(s.x);
export function report(s){
 if(!coherent(s))return {trainingOnly:true,model:'fictional tabletop linear resistance',laneM:M.lane,
   centerTravelM:null,modelSeconds:null,completedLengths:0,roundTrip:false,recorded:false,
   phase:'fault',fault:'invalid state or tick'};
 return {trainingOnly:true,model:'fictional tabletop linear resistance',laneM:M.lane,
   centerTravelM:s.distance,modelSeconds:s.t,completedLengths:s.lengths,roundTrip:s.lengths===2,
   recorded:s.recorded,phase:s.phase,fault:s.fault};
}
