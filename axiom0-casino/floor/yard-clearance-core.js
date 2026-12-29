// Fictional Blueback yard exercise. Existing articulated solver is reused as-is.
// Metres, local X/Z plane; no real-world predictive driving or certification.
import {yardStart,yardStep} from './simkit-dynamics.js';
import {clearanceToCircle,sweepFootprint,sweepGateFootprint} from './yard-sweep-core.js';
export {clearanceToCircle,GATE_POST_X,GATE_POST_WIDTH,GATE_HALF_OPENING} from './yard-sweep-core.js';
export const DT=1/120, MAX_STEPS=12, RADIUS=.61, GATE_Z=17;
export const LABELS=['Tractor','Trailer 1','Dolly 1','Trailer 2','Dolly 2','Trailer 3'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=Number.isFinite;
export function footprint(p){
 // Closed-hood original triple rig: conservative model-local envelopes, measured
 // from the rendered pivot-local mesh vertices in yard-envelope.test.mjs.
 // These do not change the inherited hitch or axle dynamics.
 const halfWidth=p.kind==='tractor'?1.335:p.kind==='dolly'?1.20:1.30;
 const back=p.kind==='tractor'?Math.max(p.back,1.021):p.kind==='trailer'?Math.max(p.back,2.114):p.back;
 const front=p.kind==='dolly'?Math.max(p.front,3.071):p.front;
 return {x:p.x,z:p.z,yaw:p.yaw,front,back,halfWidth};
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
  minMargin:Infinity,hit:null,sweep:null,sweepVisits:0,maxSweepVisits:0,gateScreen:null,gateVisits:0,maxGateVisits:0};
}
export function stepYard(run,input){
 if(run.status!=='RUNNING')return run;
 const throttle=finite(input?.throttle)?clamp(input.throttle,0,1):0;
 const steer=finite(input?.steer)?clamp(input.steer,-1,1):0;
 const previous={...run.rig,parts:run.rig.parts.map(p=>({...p})),hit:[...run.rig.hit]};
 yardStep(run.rig,{throttle,steer,brake:!!input?.brake},DT,[]);
 run.ticks++;
 const swept=sweepRig(previous.parts,run.rig.parts,run.cones);
 run.sweepVisits+=swept.visits;run.maxSweepVisits=Math.max(run.maxSweepVisits,swept.visits);
 if(swept.state!=='CLEAR'){
  run.rig=previous;run.status=swept.state;run.sweep=swept;
  run.hit={part:swept.part,cone:swept.cone,tick:run.ticks};
 }else{
  const gate=sweepGateRig(previous.parts,run.rig.parts);
  run.gateVisits+=gate.visits;run.maxGateVisits=Math.max(run.maxGateVisits,gate.visits);
  if(gate.state!=='CLEAR'){run.rig=previous;run.status=gate.state;run.gateScreen=gate;}
 }
 run.nearest=nearestClearance(run.rig.parts,run.cones);
 run.minMargin=Math.min(run.minMargin,run.nearest.margin);
 if(run.status==='RUNNING'){
  if(run.rig.stopped)run.status='LIMIT';
  else if(run.rig.parts.every(p=>backmostZ(p)>GATE_Z))run.status='CLEAR';
 }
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

// Order is part index then cone index; no earliest-time-of-impact claim.
export function sweepRig(before,after,cones){
 let visits=0;
 for(let part=0;part<before.length;part++)for(let cone=0;cone<cones.length;cone++){
  const result=sweepFootprint(footprint(before[part]),footprint(after[part]),cones[cone]);
  visits+=result.visits;
  if(result.state!=='CLEAR')return {...result,part,cone,visits};
 }
 return {state:'CLEAR',visits};
}

export function sweepGateRig(before,after){
 let visits=0;
 for(let part=0;part<before.length;part++){
  const result=sweepGateFootprint(footprint(before[part]),footprint(after[part]),GATE_Z);
  visits+=result.visits;
  if(result.state!=='CLEAR')return {...result,part,visits};
 }
 return {state:'CLEAR',visits};
}
