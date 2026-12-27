// Fictional Blueback yard exercise. Existing articulated solver is reused as-is.
// Metres, local X/Z plane; no real-world predictive driving or certification.
import {yardStart,yardStep} from './simkit-dynamics.js';
export const DT=1/120, MAX_STEPS=12, RADIUS=.61, GATE_Z=17;
export const LABELS=['Tractor','Trailer 1','Dolly 1','Trailer 2','Dolly 2','Trailer 3'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=Number.isFinite;
export function footprint(p){
 return {x:p.x,z:p.z,yaw:p.yaw,front:p.front,back:p.back,halfWidth:p.kind==='dolly'?1.20:1.30};
}
export function clearanceToCircle(p,c){
 if(![p.x,p.z,p.yaw,p.front,p.back,p.halfWidth,c.x,c.z,c.r].every(finite) ||
    p.front<0||p.back<0||p.halfWidth<=0||c.r<=0)throw new RangeError('Invalid footprint');
 const dx=c.x-p.x,dz=c.z-p.z,s=Math.sin(p.yaw),co=Math.cos(p.yaw);
 const x=co*dx-s*dz,z=s*dx+co*dz;
 const qx=clamp(x,-p.halfWidth,p.halfWidth),qz=clamp(z,-p.back,p.front);
 const margin=Math.hypot(x-qx,z-qz)-c.r;
 return {margin,contact:margin<=1e-9,closestX:p.x+co*qx+s*qz,closestZ:p.z-s*qx+co*qz};
}
export function nearestClearance(parts,cones){
 let best=null;
 for(let i=0;i<parts.length;i++)for(let j=0;j<cones.length;j++){
  const result=clearanceToCircle(footprint(parts[i]),cones[j]);
  if(!best||result.margin<best.margin)best={...result,part:i,cone:j};
 }
 return best;
}
export function backmostZ(p){
 const f=footprint(p),s=Math.abs(Math.sin(f.yaw)),c=Math.cos(f.yaw);
 return f.z-s*f.halfWidth+Math.min(-f.back*c,f.front*c);
}
const obstacle=(x,z)=>({x,z,r:RADIUS});
export function createYard(scenario='clear'){
 if(!['clear','obstructed'].includes(scenario))throw new RangeError('Unknown scenario');
 const rig=yardStart('triples');
 const cones=[obstacle(-3.2,12),obstacle(3.2,12),obstacle(-3.2,16),obstacle(3.2,16)];
 if(scenario==='obstructed')cones.push(obstacle(0,12));
 return {scenario,rig,cones,ticks:0,remainder:0,status:'READY',nearest:nearestClearance(rig.parts,cones),
  minMargin:Infinity,hit:null};
}
export function stepYard(run,input){
 if(run.status!=='RUNNING')return run;
 const throttle=finite(input?.throttle)?clamp(input.throttle,0,1):0;
 const steer=finite(input?.steer)?clamp(input.steer,-1,1):0;
 yardStep(run.rig,{throttle,steer,brake:!!input?.brake},DT,[]);
 run.ticks++;
 run.nearest=nearestClearance(run.rig.parts,run.cones);
 run.minMargin=Math.min(run.minMargin,run.nearest.margin);
 if(run.nearest.contact){run.hit={part:run.nearest.part,cone:run.nearest.cone,tick:run.ticks};run.status='CONTACT';}
 else if(run.rig.stopped)run.status='LIMIT';
 else if(run.rig.parts.every(p=>backmostZ(p)>GATE_Z))run.status='CLEAR';
 if(run.status!=='RUNNING')run.rig.speed=0;
 return run;
}
export function advanceYard(run,input,seconds){
 if(run.status!=='RUNNING'||!finite(seconds)||seconds<=0)return 0;
 run.remainder+=Math.min(seconds,DT*MAX_STEPS);
 let n=0;
 while(run.remainder+1e-12>=DT&&n<MAX_STEPS&&run.status==='RUNNING'){
  run.remainder=Math.max(0,run.remainder-DT);stepYard(run,input);n++;
 }
 return n;
}
