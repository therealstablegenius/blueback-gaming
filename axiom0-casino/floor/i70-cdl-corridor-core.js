// Blueback original, local fictional training. Imported existing offline MoDOT route and fleet layout.
// 110 rendered metres per map mile. This is a route-guided arcade/classroom model, not real CDL qualification.
import { gamePointAtMile, gameTangentAtMile, routeAtMile, I70_ROUTE_SOURCE } from './i70-route.js';
import { EXITS, STOPS, I70_LENGTH_MI } from './i70-exits.js';
import { RIG_CONFIGS, rigLayout } from './cdl-training-core.js';
export const SCALE=110, DT=1/60, MAX_STEPS=12, STOP_WINDOW=.22, MAX_SPEED=26.8;
export const CAMPUSES=Object.freeze({
 kc:{name:'Blueback University • Kansas City',company:'Truth Logistics • KC training terminal',mile:STOPS.find(s=>s.exit==='4B').mile,exit:'4B',count:24},
 stl:{name:'Blueback University • St. Louis',company:'Truth Logistics • St. Louis',mile:STOPS.find(s=>s.exit==='249B').mile,exit:'249B',count:200}
});
export const MID=STOPS.find(s=>s.town==='COLUMBIA').mile;
export const COURSE_MILES=2*(CAMPUSES.stl.mile-CAMPUSES.kc.mile);
export { I70_ROUTE_SOURCE, RIG_CONFIGS };
export const CHECKS=Object.freeze(['tractor','couplings','rear']);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), n=(v,f=0)=>Number.isFinite(v)?v:f, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const other=city=>city==='kc'?'stl':'kc';
export function fleetFor(city){
 const site=CAMPUSES[city];if(!site)throw new RangeError('Unknown campus');
 return Array.from({length:site.count},(_,i)=>({id:city.toUpperCase()+'-'+String(i+1).padStart(3,'0'),kind:'triples',slot:i,city}));
}
export function slotPose(slot){
 // 20 cabs per row; rows spaced for the full original three-pup chain. No slot overlap.
 return {x:(slot%20-9.5)*7.2,z:Math.floor(slot/20)*47-211.5,yaw:0};
}
export function frameAt(mile,dir=1,lateral=0){
 const p=gamePointAtMile(mile,SCALE),t=gameTangentAtMile(mile),tx=t.x*dir,tz=t.z*dir;
 return {x:p.x-tz*lateral,z:p.z+tx*lateral,yaw:Math.atan2(tx,tz),tx,tz,rx:-tz,rz:tx};
}
function point(p,d){return{x:p.x+Math.sin(p.yaw)*d,z:p.z+Math.cos(p.yaw)*d}}
export function makeChain(kind,lead){
 const layout=rigLayout(kind),parts=[{kind:'tractor',front:5.53,back:.8,hitch:.25,...lead}];
 for(const tr of layout.trailers){
  const pivot=tr.rear+1.75;
  parts.push({kind:'trailer',front:tr.front-pivot,back:1.75,hitch:tr.rear-.14-pivot,drawbar:tr.front-.55-pivot});
  const d=layout.dollies[tr.n-1];
  if(d)parts.push({kind:'dolly',front:d.hitch-d.axle,back:.8,hitch:0,drawbar:d.hitch-.14-d.axle});
 }
 for(let i=1;i<parts.length;i++){const p=parts[i],prev=parts[i-1],h=point(prev,prev.hitch);Object.assign(p,{yaw:lead.yaw,x:h.x-Math.sin(lead.yaw)*p.drawbar,z:h.z-Math.cos(lead.yaw)*p.drawbar});}
 return parts;
}
export function followChain(parts,lead){
 Object.assign(parts[0],lead);let max=0;
 for(let i=1;i<parts.length;i++){
  const p=parts[i],prev=parts[i-1],h=point(prev,prev.hitch),dx=h.x-p.x,dz=h.z-p.z;
  if(Math.hypot(dx,dz)>1e-7)p.yaw=Math.atan2(dx,dz);
  p.x=h.x-Math.sin(p.yaw)*p.drawbar;p.z=h.z-Math.cos(p.yaw)*p.drawbar;
  max=Math.max(max,Math.abs(wrap(p.yaw-prev.yaw))*180/Math.PI);
 }
 return max;
}
export function nextExit(mile,dir){
 const arr=dir>0?EXITS:EXITS.slice().reverse();return arr.find(e=>dir*(e[0]-mile)>.015)??null;
}
function targets(origin){const dest=other(origin);return [
 {city:'como',mile:MID,label:'Columbia • Exit 126',kind:'rest'},
 {city:dest,mile:CAMPUSES[dest].mile,label:CAMPUSES[dest].name,kind:'turnaround'},
 {city:'como',mile:MID,label:'Columbia • Exit 126',kind:'rest'},
 {city:origin,mile:CAMPUSES[origin].mile,label:CAMPUSES[origin].name,kind:'finish'}];}
export function newTrip(origin='stl',kind='triples',slot=0){
 if(!(origin in CAMPUSES)||!(kind in RIG_CONFIGS)||!Number.isInteger(slot)||slot<0||slot>=CAMPUSES[origin].count)throw new RangeError('Invalid dispatch');
 const dir=origin==='kc'?1:-1,mile=CAMPUSES[origin].mile;
 return {schema:1,origin,city:origin,rigId:fleetFor(origin)[slot].id,slot,kind,phase:'campus',dir,mile,lat:13.05,speed:0,lateralVelocity:0,ticks:0,seconds:0,mapMiles:0,steer:0,art:0,maxArt:0,roadEdgeSeconds:0,overshoot:0,targetIndex:0,targets:targets(origin),completed:[],inspected:[],parts:makeChain(kind,frameAt(mile,dir,13.05)),remainder:0};
}
export function inspect(run,id){
 if(!['campus','turnaround'].includes(run.phase)||!CHECKS.includes(id))return false;
 if(!run.inspected.includes(id))run.inspected.push(id);return true;
}
export const ready=run=>CHECKS.every(c=>run.inspected.includes(c));
export function dispatch(run){
 if(!['campus','turnaround'].includes(run.phase)||!ready(run))return false;
 if(run.phase==='turnaround'){run.dir=-run.dir;run.mile=CAMPUSES[run.city].mile;}
 run.phase='drive';run.lat=13.05;run.speed=0;run.lateralVelocity=0;run.remainder=0;
 run.parts=makeChain(run.kind,frameAt(run.mile,run.dir,run.lat));return true;
}
export function targetOf(run){return run.targets[run.targetIndex]??null}
export function canPark(run){
 const t=targetOf(run);return run.phase==='drive'&&!!t&&Math.abs(run.mile-t.mile)<=STOP_WINDOW&&run.speed<=.55&&run.lat>=11.2&&run.lat<=15.4;
}
export function park(run){
 if(!canPark(run))return false;
 const t=targetOf(run);run.completed.push({label:t.label,kind:t.kind,mapMile:run.mile,virtualSeconds:run.seconds});run.targetIndex++;run.speed=0;run.lateralVelocity=0;run.remainder=0;
 if(t.kind==='rest')run.phase='rest';
 else if(t.kind==='turnaround'){run.phase='turnaround';run.city=t.city;run.inspected=[];}
 else{run.phase='complete';run.city=run.origin;}
 return true;
}
export function resumeRest(run){if(run.phase!=='rest')return false;run.phase='drive';run.remainder=0;return true;}
export function retryApproach(run){
 if(run.phase!=='missed')return false;
 const t=targetOf(run);run.mile=t.mile-run.dir*.65;run.speed=0;run.lat=13.05;run.lateralVelocity=0;run.remainder=0;
 run.parts=makeChain(run.kind,frameAt(run.mile,run.dir,run.lat));run.phase='drive';return true;
}
export function tick(run,input={}){
 if(run.phase!=='drive')return;
 const throttle=clamp(n(input.throttle),0,1),steer=clamp(n(input.steer),-1,1),brake=!!input.brake,old=run.mile;
 // Generic education-only acceleration/deceleration; no OEM, weight, air-brake or legal model.
 const accel=brake?-5.4:throttle*2.1-.10-.035*run.speed;
 run.speed=clamp(run.speed+accel*DT,0,MAX_SPEED);
 run.steer+=(steer-run.steer)*Math.min(1,DT*7);
 const lateralTarget=run.steer*Math.min(2.6,run.speed*.25);
 run.lateralVelocity+=(lateralTarget-run.lateralVelocity)*Math.min(1,DT*5);
 run.lat=clamp(run.lat+run.lateralVelocity*DT,5.0,19.5);
 const next=targetOf(run);
 run.mile=clamp(run.mile+run.dir*run.speed*DT/SCALE,0,I70_LENGTH_MI);
 if(next&&run.dir*(run.mile-next.mile)>STOP_WINDOW){run.mile=next.mile+run.dir*STOP_WINDOW;run.speed=0;run.lateralVelocity=0;run.phase='missed';run.overshoot++;}
 run.mapMiles+=Math.abs(run.mile-old);run.seconds+=DT;run.ticks++;
 const f=frameAt(run.mile,run.dir,run.lat);
 // Right of the map tangent is (-tz, tx), which is negative rotation around +Y from a +Z lead.
 f.yaw-=Math.atan2(run.lateralVelocity,Math.max(.5,run.speed));
 run.art=followChain(run.parts,f);run.maxArt=Math.max(run.maxArt,run.art);
 if(run.lat<7.9||run.lat>16.1)run.roadEdgeSeconds+=DT;
}
export function advance(run,input,seconds){
 if(run.phase!=='drive'||!Number.isFinite(seconds)||seconds<=0)return 0;
 run.remainder+=Math.min(seconds,MAX_STEPS*DT);let count=0;
 while(run.remainder+1e-12>=DT&&count<MAX_STEPS&&run.phase==='drive'){run.remainder=Math.max(0,run.remainder-DT);tick(run,input);count++;}
 return count;
}
export function mapReadout(run){const g=routeAtMile(run.mile);return {mile:g.mile,latitude:g.lat,longitude:g.lon,kind:'STATIC_SIM_ROUTE',source:I70_ROUTE_SOURCE.authority}}
export function exportResult(run){return {schema:1,fictionalTrainingOnly:true,origin:run.origin,rigId:run.rigId,configuration:run.kind,phase:run.phase,nominalCourseMapMiles:COURSE_MILES,drivenMapMiles:run.mapMiles,ticks:run.ticks,virtualSeconds:run.seconds,checkpointCount:run.completed.length,completed:run.completed.slice(),missedStops:run.overshoot,roadEdgeSeconds:run.roadEdgeSeconds,maxArticulationDegrees:run.maxArt,source:'offline Blueback I-70 route',notCertification:true}}
