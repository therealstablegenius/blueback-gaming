import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const {DT,M,createRun,start,pause,throttle,turn,record,step,limbPose,report,clearance}=await import('data:text/javascript;base64,'+Buffer.from(readFileSync(new URL('./swim/swim-core.js',import.meta.url))).toString('base64'));
const near=(a,b,tol=1e-9)=>assert(Math.abs(a-b)<tol,`${a} vs ${b}`);
function advance(s,dt=DT){for(let i=0;i<2000&&s.phase==='travel';i++){assert(step(s,dt));assert(clearance(s)>=-1e-9);}assert.notEqual(s.phase,'travel');}
test('analytic driven transient and coasting integral agree at fixed tick',()=>{const s=createRun();start(s);for(let i=0;i<60;i++)step(s);near(s.v,1.2*(1-Math.exp(-2)));near(s.distance,1.2*(1-(1-Math.exp(-2))/2));const v=s.v,d=s.distance;throttle(s,false);for(let i=0;i<60;i++)step(s);near(s.v,v*Math.exp(-2));near(s.distance-d,v*(1-Math.exp(-2))/2);});
test('exact analytical partition 60 versus 120 Hz before boundary',()=>{const a=createRun(),b=createRun();start(a);start(b);for(let i=0;i<120;i++)step(a,DT);for(let i=0;i<240;i++)step(b,DT/2);near(a.x,b.x);near(a.v,b.v);near(a.t,b.t);});
test('two marker arrivals and manual reversal; no duplicate or premature record',()=>{const s=createRun();assert(!turn(s));assert(!record(s));start(s);advance(s);assert.equal(s.phase,'turn');assert.equal(s.lengths,1);near(s.x,M.maxX);assert(!record(s));assert(turn(s));assert(!turn(s));start(s);advance(s);assert.equal(s.phase,'review');near(s.x,-M.maxX);near(s.distance,4*M.maxX);assert.equal(s.lengths,2);assert(record(s));assert(!record(s));assert(report(s).recorded);});
test('pause freezes and resume preserves state, reset independent',()=>{const s=createRun();start(s);step(s);assert(pause(s));const snap={...s};assert(!step(s));assert.deepEqual(s,snap);assert(start(s));step(s);assert(s.distance>snap.distance);assert.equal(createRun().distance,0);});
test('no thrust from rest; invalid changes rejected; invalid tick fail closed',()=>{const s=createRun();assert(!throttle(s,1));throttle(s,false);start(s);for(let i=0;i<120;i++)step(s);near(s.distance,0);assert(!step(s,NaN));assert.equal(s.phase,'fault');assert(!record(s));});
test('limb lengths and geometric envelope are stable for sampled phases',()=>{const norm=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));for(let i=0;i<=300;i++)for(const side of [-1,1])for(const leg of [false,true]){const p=limbPose(i/37,side,leg);near(norm(p.root,p.joint),leg?M.leg1:M.arm1);near(norm(p.joint,p.end),leg?M.leg2:M.arm2);for(const x of Object.values(p))assert((Math.abs(x[2])+.1)*M.scale<M.margin);}});
test('distance-based pose periodicity and mirror offset',()=>{const a=limbPose(.25,1),b=limbPose(1.25,1),c=limbPose(.75,-1);for(const k of ['root','joint','end']){a[k].forEach((v,i)=>near(v,b[k][i]));near(a[k][0],-c[k][0]);near(a[k][1],c[k][1]);near(a[k][2],c[k][2]);}});
test('replay deterministic, refinement preserves endpoint distance within one coarse tick per arrival',()=>{function run(dt){const s=createRun();start(s);advance(s,dt);turn(s);start(s);advance(s,dt);return report(s);}assert.deepEqual(run(DT),run(DT));const a=run(DT),b=run(DT/2);near(a.centerTravelM,b.centerTravelM);assert(Math.abs(a.modelSeconds-b.modelSeconds)<=2*DT+1e-9);});

const partitions=[1/30,DT,DT/2,.02,.013,.1];
const drivenArrival=4.833301650972816; // independently solved 1.2*(t-(1-exp(-2t))/2)=5.2.
test('terminal event consumes only physical-model elapsed time, across six tick sizes',()=>{
 for(const dt of partitions){const s=createRun();assert(start(s));advance(s,dt);
  near(s.t,drivenArrival,1e-9);near(s.x,M.maxX);near(s.v,0);near(s.distance,2*M.maxX);
  assert.equal(s.phase,'turn');assert(!record(s));const t=s.t;assert(turn(s));near(s.t,t);
  assert(start(s));advance(s,dt);near(s.t,2*drivenArrival,1e-9);
  near(s.x,-M.maxX);near(s.distance,4*M.maxX);assert(record(s));assert(report(s).roundTrip);
 }
});
test('coast crossing matches the independent logarithmic root at each partition',()=>{
 const priorT=5,x=2.51,v=.6,expected=priorT-Math.log(1-M.drag*(M.maxX-x)/v)/M.drag;
 for(const dt of partitions){const s={...createRun(),x,v,t:priorT,distance:x+M.maxX,drive:false,phase:'travel'};
  advance(s,dt);near(s.t,expected,1e-9);near(s.x,M.maxX);near(s.distance,2*M.maxX);
  assert.equal(s.phase,'turn');near(s.v,0);
 }
});
test('tiny powered tick has positive finite displacement and stable leading term',()=>{
 const s=createRun();assert(start(s));const dt=1e-9;assert(step(s,dt));
 assert(s.distance>0);assert(Math.abs(s.distance/(M.drive*dt*dt/2)-1)<1e-8);
 assert(Math.abs(s.v/(M.drive*dt)-1)<1e-8);assert.equal(s.phase,'travel');
});
test('coast short of marker cannot invent a terminal event',()=>{
 const s={...createRun(),x:2,v:.3,t:5,distance:4.6,drive:false,phase:'travel'};
 for(let i=0;i<60;i++)assert(step(s,DT));assert.equal(s.phase,'travel');
 near(s.x,2+.3*(1-Math.exp(-2))/2);near(s.t,6);assert(!record(s));
});
test('inconsistent finite progress or direction fails closed before a tick',()=>{
 for(const patch of [{distance:1},{dir:-1},{lengths:2},{drive:'yes'},{recorded:true},{t:-1}]){
  const s={...createRun(),phase:'travel',...patch};
  assert(!step(s));assert.equal(s.phase,'fault');assert(!report(s).roundTrip);assert(!report(s).recorded);
 }
});
test('terminal record requires coherent endpoint, distance, direction, clock and stopped state',()=>{
 const valid={...createRun(),x:-M.maxX,t:10,distance:4*M.maxX,dir:-1,lengths:2,phase:'review'};
 for(const patch of [{x:0},{distance:0},{dir:1},{v:.1},{t:1},{recorded:true}]){
  const s={...valid,...patch};
  assert(!report(s).roundTrip);assert(!record(s));assert.equal(s.phase,'fault');assert(!report(s).recorded);
 }
 assert(record(valid));assert(report(valid).recorded);assert(report(valid).roundTrip);
});
test('turn marker needs a stopped coherent completed outbound length',()=>{
 const s={...createRun(),phase:'turn',lengths:1};
 assert(!turn(s));assert.equal(s.phase,'fault');assert(!report(s).recorded);
});
test('event exactly at current full tick boundary does not add a second tick',()=>{
 const dt=.1,v=.6,target=1.2;
 const dx=target*dt+(v-target)*(1-Math.exp(-2*dt))/2;
 const x=M.maxX-dx;const s={...createRun(),phase:'travel',x,v,distance:x+M.maxX,t:5};
 assert(step(s,dt));assert.equal(s.phase,'turn');near(s.t,5+dt,1e-9);assert(!step(s,dt));near(s.t,5+dt,1e-9);
});
