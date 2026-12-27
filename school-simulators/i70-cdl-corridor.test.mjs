import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMPUSES,COURSE_MILES,DT,MAX_STEPS,STOP_WINDOW,SCALE,CHECKS,fleetFor,slotPose,newTrip,frameAt,inspect,ready,dispatch,targetOf,canPark,park,resumeRest,retryApproach,advance,tick,followChain,mapReadout,exportResult} from '../axiom0-casino/floor/i70-cdl-corridor-core.js';
import { I70_ROUTE, gamePointAtMile } from '../axiom0-casino/floor/i70-route.js';
import { STOPS } from '../axiom0-casino/floor/i70-exits.js';
import { rigLayout } from '../axiom0-casino/floor/cdl-training-core.js';
import { buildInspectionRig,articulateInspectionRig,disposeInspectionRig } from '../axiom0-casino/floor/cdl-rig-view.js';
import {buildDistant} from '../axiom0-casino/floor/i70-fleet.js';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`);
function start(city,kind){const r=newTrip(city,kind);for(const c of CHECKS)assert(inspect(r,c));assert(dispatch(r));return r}
test('200 individual triple-ready St Louis fleet slots, 24 KC teaching slots, spacing and exact models',()=>{
 const s=fleetFor('stl');assert.equal(s.length,200);assert.equal(new Set(s.map(v=>v.id)).size,200);
 assert(s.every(v=>v.kind==='triples'));assert.equal(fleetFor('kc').length,24);
 for(let i=0;i<200;i++)for(let j=i+1;j<200;j++){const a=slotPose(i),b=slotPose(j);assert(Math.abs(a.x-b.x)>=7.1||Math.abs(a.z-b.z)>rigLayout('triples').length);}
 assert(buildDistant('tractor').position.length>0);assert(buildDistant('box').position.length>0);
 assert.throws(()=>newTrip('stl','triples',200));
 assert.equal(newTrip('stl','single',199).rigId,'STL-200');
});
test('both campuses attached to existing map exits, reversed bearings and distinct endpoints',()=>{
 assert.equal(CAMPUSES.kc.mile,STOPS.find(s=>s.exit==='4B').mile);assert.equal(CAMPUSES.stl.mile,STOPS.find(s=>s.exit==='249B').mile);near(COURSE_MILES,489.84);
 assert(I70_ROUTE.length>1000);
 for(const m of [4.42,60,126.55,200,249.34]){const e=frameAt(m,1,0),w=frameAt(m,-1,0),p=gamePointAtMile(m,SCALE);near(e.x,p.x);near(e.z,p.z);near(e.tx,-w.tx);near(e.tz,-w.tz);const lane=frameAt(m,1,13.05);near(Math.hypot(lane.x-e.x,lane.z-e.z),13.05);}
 assert.equal(mapReadout(newTrip()).kind,'STATIC_SIM_ROUTE');
});
test('all three physical configurations construct and articulate original geometry and exact chain constraints',()=>{
 for(const [kind,num] of [['single',2],['doubles',4],['triples',6]]){
  const r=start('kc',kind);const g=buildInspectionRig(kind);assert.equal(articulateInspectionRig(g).length,num);disposeInspectionRig(g);assert.equal(r.parts.length,num);
  for(let i=0;i<600;i++)tick(r,{throttle:1,steer:i<60?.2:0});
  for(let i=1;i<r.parts.length;i++){const a=r.parts[i-1],b=r.parts[i];const h=[a.x+Math.sin(a.yaw)*a.hitch,a.z+Math.cos(a.yaw)*a.hitch];near(h[0],b.x+Math.sin(b.yaw)*b.drawbar);near(h[1],b.z+Math.cos(b.yaw)*b.drawbar);}
 }
});
test('inspection gates, controls, stationary and wrong-lane checkpoint rejection',()=>{
 const r=newTrip('kc','triples');assert(!dispatch(r));assert(!inspect(r,'none'));for(const c of CHECKS)inspect(r,c);assert(ready(r)&&dispatch(r));assert(!inspect(r,'tractor'));
 for(let i=0;i<120;i++)tick(r,{throttle:1,steer:1});assert(r.speed>0);assert(r.lat>13.05);assert(!park(r));
 r.mile=targetOf(r).mile;r.speed=0;r.lat=8.5;assert(!canPark(r));r.lat=13.05;r.speed=4;assert(!canPark(r));r.speed=.1;assert(park(r));assert.equal(r.phase,'rest');assert(resumeRest(r));
});
test('determinism across frame groupings, bounded stall and invalid input',()=>{
 const a=start('stl','doubles'),b=start('stl','doubles');for(let i=0;i<120;i++)advance(a,{throttle:1,steer:.15},DT);for(let i=0;i<60;i++)advance(b,{throttle:1,steer:.15},2*DT);assert.deepEqual(a,b);
 assert.equal(advance(a,{},NaN),0);assert.equal(advance(a,{throttle:Infinity},999),MAX_STEPS);assert(Number.isFinite(a.speed));
});
test('missed checkpoint cannot silently count; retry restores one approach without completing it',()=>{
 const r=start('kc','triples');const t=targetOf(r);r.mile=t.mile+STOP_WINDOW-.001;r.speed=26;for(let i=0;i<10;i++)tick(r,{throttle:1});assert.equal(r.phase,'missed');assert.equal(r.completed.length,0);assert(!park(r));assert(retryApproach(r));assert.equal(r.overshoot,1);assert(r.mile<t.mile);assert.equal(r.speed,0);
});
function roundtrip(origin,kind){
 const r=start(origin,kind),order=[],maxTicks=220000;
 while(r.phase!=='complete'&&r.ticks<maxTicks){
  if(r.phase==='drive'){
   const t=targetOf(r),distance=(t.mile-r.mile)*r.dir*SCALE;
   if(canPark(r)){order.push(t.kind);assert(park(r));continue;}
   const stopDistance=r.speed*r.speed/(2*5.4)+r.speed*DT+5;
   tick(r,distance<stopDistance?{brake:true}:{throttle:1});
  }else if(r.phase==='rest'){assert(resumeRest(r));}else if(r.phase==='turnaround'){
   assert.notEqual(r.city,origin);assert(!dispatch(r));for(const c of CHECKS)inspect(r,c);assert(dispatch(r));
  }else throw new Error('unexpected '+r.phase+' at '+r.mile);
 }
 assert.equal(r.phase,'complete');assert.equal(r.city,origin);assert.equal(r.completed.length,4);assert.deepEqual(order,['rest','turnaround','rest','finish']);assert.equal(r.overshoot,0);assert(Math.abs(r.mapMiles-COURSE_MILES)<1);assert(r.mapMiles>489);
 const e=exportResult(r);assert(e.fictionalTrainingOnly&&e.notCertification);assert.equal(e.checkpointCount,4);return {origin,kind,ticks:r.ticks,virtualSeconds:r.seconds,mapMiles:r.mapMiles,maxArt:r.maxArt};
}
for(const city of ['kc','stl'])for(const kind of ['single','doubles','triples'])test(city+' '+kind+' full deterministically driven outbound and return',()=>{console.log(JSON.stringify(roundtrip(city,kind)))});
