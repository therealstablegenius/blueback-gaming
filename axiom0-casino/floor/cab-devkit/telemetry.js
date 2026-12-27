// Classroom-only telemetry derived from the active simulator. No CAN, network, or vehicle data.
const finite=(v,d=0)=>Number.isFinite(v)?v:d;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function sampleTelemetry(run, previous=null){
 const ticks=Math.max(0,Math.floor(finite(run.ticks))), speed=Math.max(0,finite(run.speed));
 const stepSeconds=previous?(ticks-previous.ticks)/60:0;
 return {ticks, speed, mph:speed*2.236936, steer:clamp(finite(run.steer),-1,1),
  acceleration:stepSeconds>0?(speed-previous.speed)/stepSeconds:0, lane:finite(run.lat,13.05),
  articulation:Math.max(0,finite(run.art)), mile:finite(run.mile), direction:run.dir===-1?'WEST':'EAST',
  trailers:Math.max(1,Math.min(3,Math.floor(finite(run.trailers,1)))), phase:String(run.phase||'drive')};
}
// Samples every six 60 Hz simulation ticks, not every rendered frame; history bounded.
export function createTelemetry(){
 let current=null;const history=[];
 return {history,get current(){return current},update(run){
  if(current && run.ticks<current.ticks){current=null;history.length=0;}
  if(current && run.ticks-current.ticks<6)return false;
  current=sampleTelemetry(run,current);history.push(current);
  if(history.length>60)history.shift();
  return true;
 }};
}
