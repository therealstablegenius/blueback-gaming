// Fictional miniature habitat; no species parameters or handling guidance.
export const DT=1/60;
export const M=Object.freeze({maxX:2.3,speed:.8,acceleration:.8,seconds:6,halfEnvelope:.95,
  animalZ:-1.6,fenceZ:.8,fenceHalf:.08,sideWall:4.6,fixtureX:3.8,fixtureHalf:.38,
  groundY:.054});
const profiles=['left','right','rest'],EPS=1e-9;
const rampTime=M.speed/M.acceleration,rampDistance=.5*M.acceleration*rampTime**2;
const cruiseTime=(M.maxX-2*rampDistance)/M.speed;
export const ARRIVAL=2*rampTime+cruiseTime;
const choiceFor=p=>p==='rest'?'refuge':p+' fixture';
const close=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<=EPS;
export const clearance=s=>Math.min(M.sideWall-M.halfEnvelope-Math.abs(s.x),
  M.fenceZ-M.fenceHalf-M.animalZ-M.halfEnvelope,
  M.fixtureX-M.fixtureHalf-M.halfEnvelope-Math.abs(s.x));
// Analytic rest-to-rest trapezoidal speed profile. Exact across step partitions;
// all coefficients are invented for the model, not measured animal motion.
export function trajectory(p,t){
 if(!profiles.includes(p)||!Number.isFinite(t)||t<0||t>M.seconds)return null;
 if(p==='rest')return {x:0,travel:0,velocity:0};
 let d,v;
 if(t<rampTime){d=.5*M.acceleration*t*t;v=M.acceleration*t;}
 else if(t<rampTime+cruiseTime){d=rampDistance+M.speed*(t-rampTime);v=M.speed;}
 else if(t<ARRIVAL){const remaining=ARRIVAL-t;d=M.maxX-.5*M.acceleration*remaining*remaining;v=M.acceleration*remaining;}
 else{d=M.maxX;v=0;}
 const sign=p==='left'?-1:1;
 return {x:d===0?0:sign*d,travel:d,velocity:v===0?0:sign*v};
}
export function createRun(){return {profile:'left',left:false,right:false,obstacle:false,phase:'setup',x:0,travel:0,velocity:0,t:0,
 minClearance:clearance({x:0}),choice:null,observed:false,fault:null};}
export function configure(s,key){
 if(s.phase!=='setup'||!['left','right','obstacle'].includes(key))return false;
 s[key]=!s[key];return true;
}
export function chooseProfile(s,p){
 if(s.phase!=='setup'||!profiles.includes(p))return false;s.profile=p;return true;
}
function coherent(s){
 const p=trajectory(s.profile,s.t);
 return !!p&&close(s.x,p.x)&&close(s.travel,p.travel)&&close(s.velocity,p.velocity)&&
  close(s.minClearance,clearance(p))&&clearance(s)>0&&s.left===true&&s.right===true&&s.obstacle===false&&s.fault===null;
}
export const canStart=s=>s.phase==='setup'&&s.t===0&&s.x===0&&s.travel===0&&s.velocity===0&&
 s.choice===null&&!s.observed&&coherent(s);
export function start(s){
 if(!canStart(s))return false;
 s.phase='observe';s.choice=choiceFor(s.profile);return true;
}
export function step(s,dt=DT){
 if(s.phase!=='observe'||!Number.isFinite(dt)||dt<=0||dt>DT)return false;
 if(!coherent(s)||s.t>=M.seconds||s.choice!==choiceFor(s.profile)||s.observed!==false){
  s.phase='fault';s.fault='invalid model or blocked path';return false;
 }
 const nextT=M.seconds-s.t<=dt+EPS?M.seconds:s.t+dt;
 if(!(nextT>s.t))return false;
 const next=trajectory(s.profile,nextT);
 // Monotone straight aisle: |x| maxima, thus minimum clearance, occur at
 // one endpoint on each segment. Report the minimum over completed steps.
 const minimum=Math.min(s.minClearance,clearance(s),clearance(next));
 if(minimum<=0){s.phase='fault';s.fault='clearance guard';return false;}
 Object.assign(s,next,{t:nextT,minClearance:minimum});
 if(nextT===M.seconds)s.phase='review';
 return true;
}
export const canRecord=s=>s.phase==='review'&&s.observed===false&&s.t===M.seconds&&s.choice===choiceFor(s.profile)&&coherent(s);
export function record(s){if(!canRecord(s))return false;s.observed=true;s.phase='complete';return true;}
export function report(s){return {trainingOnly:true,model:'fictional miniature habitat v2',profile:s.profile,choice:s.choice,
  modelSeconds:s.t,positionM:s.x,travelM:s.travel,velocityMps:s.velocity,minimumGeometricClearanceM:s.minClearance,
  instantaneousClearanceM:clearance(s),phase:s.phase,fixtures:{left:s.left,right:s.right},obstacle:s.obstacle,fault:s.fault,observed:s.observed};}
// Distance-driven non-biological visual foot placement. Stance local z advances
// one-for-one with forward travel (world foot fixed *at full gait weight*).
export function footPose(distance,index){
 const stride=.8,stance=.6,phase=((Math.max(0,distance)/stride+[0,.5,.75,.25][index])%1);
 if(phase<stance)return {z:-.24+phase*stride,y:0};
 const q=(phase-stance)/(1-stance);return {z:.24-.48*q,y:.14*Math.sin(Math.PI*q)};
}
// Smoothly settle all four feet to neutral as speed approaches zero. This
// deliberately stylized transition sacrifices exact stance-lock during ramps.
export function gaitPose(distance,index,speed){
 if(!Number.isFinite(distance)||distance<0||!Number.isInteger(index)||index<0||index>3||!Number.isFinite(speed))return {z:0,y:0};
 const u=Math.min(1,Math.abs(speed)/M.speed),weight=u*u*(3-2*u),p=footPose(distance,index);
 return {z:p.z*weight,y:p.y*weight};
}

// Original toy rig's neutral segment lengths in animal-local model metres.
// This is geometric two-link IK, not a biological joint model.
export const LEG=Object.freeze({hipY:1.02,footY:.13,upper:Math.hypot(.45,.12),lower:Math.hypot(.44,.12)});
// The foot trajectory stays identical; the knee takes the positive-local-z
// branch of the circle intersection. No hip/foot translation or bone scaling.
export function legPose(distance,index,speed,out={}){
 const p=gaitPose(distance,index,speed);
 const dy=LEG.footY+p.y-LEG.hipY,dz=p.z,d=Math.hypot(dy,dz);
 if(!Number.isFinite(d)||d<Math.abs(LEG.upper-LEG.lower)||d>LEG.upper+LEG.lower)throw new RangeError('Unreachable visual leg pose');
 const along=(LEG.upper**2-LEG.lower**2+d*d)/(2*d);
 const bend=Math.sqrt(Math.max(0,LEG.upper**2-along*along));
 const uy=dy/d,uz=dz/d;
 out.footY=LEG.footY+p.y;out.footZ=dz;out.kneeY=LEG.hipY+along*uy+bend*uz;out.kneeZ=along*uz-bend*uy;out.lift=p.y;
 return out;
}
