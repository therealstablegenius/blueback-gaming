// Fictional miniature habitat; no species parameters or handling guidance.
export const DT=1/60;
export const M=Object.freeze({maxX:2.3,speed:.8,seconds:6,halfEnvelope:.95,
  animalZ:-1.6,fenceZ:.8,fenceHalf:.08,sideWall:4.6,fixtureX:3.8,fixtureHalf:.38});
const profiles=['left','right','rest'];
export function createRun(){return {profile:'left',left:false,right:false,obstacle:false,phase:'setup',x:0,travel:0,t:0,choice:null,observed:false,fault:null};}
export const clearance=s=>Math.min(M.sideWall-M.halfEnvelope-Math.abs(s.x),
  M.fenceZ-M.fenceHalf-M.animalZ-M.halfEnvelope,
  M.fixtureX-M.fixtureHalf-M.halfEnvelope-Math.abs(s.x));
export function configure(s,key){
 if(s.phase!=='setup'||!['left','right','obstacle'].includes(key))return false;
 s[key]=!s[key];return true;
}
export function chooseProfile(s,p){
 if(s.phase!=='setup'||!profiles.includes(p))return false;s.profile=p;return true;
}
export const canStart=s=>s.phase==='setup'&&s.left&&s.right&&!s.obstacle&&clearance(s)>0&&s.x===0;
export function start(s){
 if(!canStart(s))return false;
 s.phase='observe';s.choice=s.profile==='rest'?'refuge':s.profile==='left'?'left fixture':'right fixture';return true;
}
// Exact constant-speed point movement along a separated model aisle.
// Choice is a scenario script, not a prediction of animal behavior.
export function step(s,dt=DT){
 if(s.phase!=='observe'||!Number.isFinite(dt)||dt<=0||dt>DT)return false;
 if(!Number.isFinite(s.x)||!Number.isFinite(s.t)||s.t<0||s.t>M.seconds||
    !Number.isFinite(s.travel)||s.travel<0||!profiles.includes(s.profile)||
    !s.left||!s.right||s.obstacle||clearance(s)<=0||Math.abs(s.x)>M.maxX+1e-9){
  s.phase='fault';s.fault='invalid model or blocked path';return false;
 }
 const remaining=Math.min(dt,M.seconds-s.t),target=s.profile==='rest'?0:(s.profile==='left'?-1:1)*M.maxX;
 const dx=Math.sign(target-s.x)*Math.min(Math.abs(target-s.x),M.speed*remaining);
 const next=s.x+dx;
 // Fixed straight aisle: endpoint min is also segment min (absolute x convex).
 if(clearance({x:next})<=0){s.phase='fault';s.fault='clearance guard';return false;}
 s.x=next;s.travel+=Math.abs(dx);s.t=Math.min(M.seconds,s.t+remaining);
 if(M.seconds-s.t<1e-9){s.t=M.seconds;s.phase='review';}
 return true;
}
export const canRecord=s=>s.phase==='review'&&!s.fault&&!s.observed&&s.left&&s.right&&!s.obstacle&&clearance(s)>0&&s.t===M.seconds;
export function record(s){if(!canRecord(s))return false;s.observed=true;s.phase='complete';return true;}
export function report(s){return {trainingOnly:true,model:'fictional miniature habitat v1',profile:s.profile,choice:s.choice,
  modelSeconds:s.t,positionM:s.x,travelM:s.travel,minimumGeometricClearanceM:clearance(s),phase:s.phase,
  fixtures:{left:s.left,right:s.right},obstacle:s.obstacle,fault:s.fault,observed:s.observed};}
// Distance-driven non-biological visual foot placement. Stance local z advances
// one-for-one with forward travel (world foot fixed); swing lifts and returns.
export function footPose(distance,index){
 const stride=.8,stance=.6,phase=((Math.max(0,distance)/stride+[0,.5,.75,.25][index])%1);
 if(phase<stance)return {z:-.24+phase*stride,y:0};
 const q=(phase-stance)/(1-stance);return {z:.24-.48*q,y:.14*Math.sin(Math.PI*q)};
}
