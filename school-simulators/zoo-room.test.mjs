import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('./zoo/zoo-core.js',import.meta.url),'utf8');
const {DT,M,createRun,configure,chooseProfile,canStart,start,step,canRecord,record,report,clearance,footPose,gaitPose,trajectory,ARRIVAL,LEG,legPose}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const setup=(p='left')=>{const s=createRun();assert(chooseProfile(s,p));assert(configure(s,'left'));assert(configure(s,'right'));return s;};
function run(p,dt=DT){const s=setup(p);assert(start(s));let min=Infinity;for(let i=0;i<1000&&s.phase==='observe';i++){assert(step(s,dt));min=Math.min(min,clearance(s));assert(Math.abs(s.x)<=M.maxX+1e-9);}assert.equal(s.phase,'review');assert(min>0);return s;}
test('layout requires both fixtures; blocked aisle refuses start and can be cleared',()=>{
 const s=createRun();assert(!canStart(s));assert(!start(s));assert(configure(s,'left'));assert(!canStart(s));assert(configure(s,'right'));assert(canStart(s));assert(configure(s,'obstacle'));assert(!start(s));assert(!record(s));assert(configure(s,'obstacle'));assert(start(s));
});
test('left and right script move in actual mirrored directions, exact target and travel, then observe',()=>{
 const l=run('left'),r=run('right');assert.equal(l.x,-M.maxX);assert.equal(r.x,M.maxX);assert.equal(l.t,6);assert.equal(r.t,6);assert(Math.abs(l.travel-M.maxX)<1e-9);assert(Math.abs(r.travel-M.maxX)<1e-9);
 assert.equal(l.choice,'left fixture');assert.equal(r.choice,'right fixture');assert.equal(clearance(l),clearance(r));
});
test('stationary refuge counts as valid voluntary fictional choice, no forced motion',()=>{
 const s=run('rest');assert.equal(s.x,0);assert.equal(s.travel,0);assert.equal(s.velocity,0);assert.equal(s.choice,'refuge');assert(canRecord(s));assert(record(s));assert.equal(s.phase,'complete');assert(!record(s));
});
test('no premature record and no intervention during observation',()=>{
 const s=setup();assert(start(s));assert(!record(s));for(const id of ['left','right','obstacle'])assert(!configure(s,id));assert(!chooseProfile(s,'rest'));assert(step(s));assert(!record(s));
});
test('fixed step reproduces analytic speed and arrival, 60/120 agreement',()=>{
 for(const dt of [DT,DT/2]){const s=setup('right');assert(start(s));for(let i=0;i<Math.round(1/dt);i++)step(s,dt);assert(Math.abs(s.x-.4)<1e-10);assert(Math.abs(s.travel-.4)<1e-10);assert(Math.abs(s.velocity-M.speed)<1e-10);}
 const a=run('left',DT),b=run('left',DT/2);assert(Math.abs(a.x-b.x)<1e-9);assert(Math.abs(a.travel-b.travel)<1e-9);assert.equal(a.t,b.t);assert.deepEqual(report(a),report(run('left')));
});
test('geometric guard rejects injected invalid state, blocked path and invalid steps',()=>{
 for(const patch of [{x:Infinity},{x:3},{x:4.5},{obstacle:true},{left:false},{t:NaN},{travel:NaN}]){
  const s=setup();start(s);Object.assign(s,patch);assert(!step(s));assert.equal(s.phase,'fault');assert(!record(s));
 }const s=setup();start(s);for(const dt of [NaN,Infinity,-1,0,1])assert(!step(s,dt));assert.equal(s.x,0);
});
test('visual foot stance stays fixed in world under local forward travel; lifted swing bounded',()=>{
 const a=footPose(.08,0),b=footPose(.16,0);assert.equal(a.y,0);assert.equal(b.y,0);assert(Math.abs((b.z-a.z)-.08)<1e-12);
 for(let i=0;i<4;i++)for(let d=0;d<5;d+=.01){const p=footPose(d,i);assert(p.y>=0&&p.y<=.14+1e-9);assert(Math.abs(p.z)<=.24+1e-9);}
});
test('local report has no identity, keeps explicit fictional scope and no credential score',()=>{
 const s=run('right');record(s);const r=report(s);assert(r.trainingOnly&&r.observed);assert(!('student' in r));assert(!('welfareScore' in r));assert(!('certification' in r));
});

test('analytic trapezoid matches independent reference values at ramps and arrival',()=>{
 assert(Math.abs(ARRIVAL-3.875)<1e-12);
 for(const [t,d,v] of [[0,0,0],[.5,.1,.4],[1,.4,.8],[2.875,1.9,.8],[3.375,2.2,.4],[3.875,2.3,0],[6,2.3,0]]){
  const r=trajectory('right',t),l=trajectory('left',t);
  assert(Math.abs(r.x-d)<1e-12&&Math.abs(r.travel-d)<1e-12&&Math.abs(r.velocity-v)<1e-12);
  assert(Math.abs(l.x+d)<1e-12&&Math.abs(l.velocity+v)<1e-12);
 }
});
test('bound speed, acceleration, monotone travel and clearance at 60 and 120 Hz',()=>{
 for(const dt of [DT,DT/2,.013])for(const p of ['left','right','rest']){
  const s=setup(p);start(s);let last=s.velocity,lastTravel=0,lastClear=s.minClearance;
  for(let i=0;i<1000&&s.phase==='observe';i++){
   assert(step(s,dt));assert(Math.abs(s.velocity)<=M.speed+1e-12);
   assert(Math.abs(s.velocity-last)<=M.acceleration*dt+1e-12);
   assert(s.travel>=lastTravel-1e-12&&s.minClearance<=lastClear+1e-12);
   assert(Math.abs(s.minClearance-clearance(s))<1e-9);
   last=s.velocity;lastTravel=s.travel;lastClear=s.minClearance;
  }
  assert.equal(s.phase,'review');assert.equal(s.velocity,0);assert.equal(s.t,6);
  assert.equal(s.travel,p==='rest'?0:M.maxX);assert(canRecord(s));
  if(p!=='rest')assert(Math.abs(s.minClearance-.17)<1e-12);
 }
});
test('trajectory is timestep partition independent at common elapsed time',()=>{
 const a=setup('right'),b=setup('right');start(a);start(b);
 for(let i=0;i<173;i++){step(a);step(b,DT/2);step(b,DT/2);}
 for(const k of ['t','x','travel','velocity','minClearance'])assert(Math.abs(a[k]-b[k])<1e-10,k);
});
test('forged finite observation states fail closed before updates',()=>{
 for(const patch of [{t:6,x:0},{t:1,x:.4,travel:.4,velocity:0},{t:.3},{velocity:.1},{travel:1},{minClearance:9},{choice:'refuge'},{observed:true},{fault:'injected'}]){
  const s=setup('left');start(s);Object.assign(s,patch);assert(!step(s));assert.equal(s.phase,'fault');assert(!record(s));
 }
});
test('inconsistent review cannot record even without a step',()=>{
 for(const patch of [{x:0,travel:0},{velocity:.1},{minClearance:1},{choice:'refuge'},{profile:'rest'},{t:5.9},{left:false},{observed:true}]){
  const s=run('right');Object.assign(s,patch);assert(!record(s));
 }
});
test('zero speed settles all four feet to neutral; full speed preserves gait',()=>{
 for(let i=0;i<4;i++)for(let d=0;d<5;d+=.03){
  const z=gaitPose(d,i,0),a=gaitPose(d,i,M.speed),b=footPose(d,i);
  assert.equal(z.y,0);assert.equal(Math.abs(z.z),0);
  assert.deepEqual(a,b);
 }
});
test('last walking frame is visually near neutral, no prior snap',()=>{
 const scale=.55,at=ARRIVAL-DT,r=trajectory('right',at);
 for(let i=0;i<4;i++){
  const f=gaitPose(r.travel/scale,i,r.velocity);
  assert(Math.abs(f.z)*scale<.0002&&f.y*scale<.0002);
 }
});
test('bad trajectory inputs rejected; impossible initial state blocked',()=>{
 for(const [p,t] of [['bad',0],['left',NaN],['right',-1],['rest',6.1]])assert.equal(trajectory(p,t),null);
 const a=setup();a.velocity=.8;assert(!start(a));
});

test('neutral and invalid inputs recover original settled articulated pose',()=>{
 for(const v of [0,-0,NaN,Infinity])for(let i=0;i<4;i++){
  const p=legPose(0,i,v);
  assert(Math.abs(p.kneeY-.57)<1e-12&&Math.abs(p.kneeZ-.12)<1e-12);
  assert.equal(p.footY,.13);assert.equal(Math.abs(p.footZ),0);
 }
});
test('fixed segment lengths at 60/120 Hz and non-divisor steps, identical feet and mirror',()=>{
 for(const dt of [DT,DT/2,.013])for(let t=0;t<=M.seconds;t+=dt){
  const r=trajectory('right',t),l=trajectory('left',t);
  for(let i=0;i<4;i++){
   const d=r.travel/.55,p=legPose(d,i,r.velocity),f=gaitPose(d,i,r.velocity);
   assert.equal(p.footY,.13+f.y);assert.equal(p.footZ,f.z);assert.equal(p.lift,f.y);
   assert(Math.abs(Math.hypot(p.kneeY-LEG.hipY,p.kneeZ)-LEG.upper)<1e-12);
   assert(Math.abs(Math.hypot(p.footY-p.kneeY,p.footZ-p.kneeZ)-LEG.lower)<1e-12);
   assert.deepEqual(p,legPose(l.travel/.55,i,l.velocity));
  }
 }
});
test('continuous gait envelope is reachable including near-straight extremes',()=>{
 const dMax=Math.hypot(LEG.hipY-LEG.footY,.24);
 assert(dMax<LEG.upper+LEG.lower&&.75>Math.abs(LEG.upper-LEG.lower));
 let prev;
 for(let j=0;j<=8000;j++){
  const d=j/10000,p=legPose(d,0,M.speed);
  assert(Object.values(p).every(Number.isFinite));
  assert(Math.abs(Math.hypot(p.kneeY-LEG.hipY,p.kneeZ)-LEG.upper)<1e-12);
  assert(Math.abs(Math.hypot(p.footY-p.kneeY,p.footZ-p.kneeZ)-LEG.lower)<1e-12);
  if(prev)assert(Math.hypot(p.kneeY-prev.kneeY,p.kneeZ-prev.kneeZ)<.01);
  prev=p;
 }
});
test('legPose can reuse per-leg result object and does not change training state',()=>{
 const s=run('right'),before=report(s),o={};
 assert.equal(legPose(s.travel/.55,0,s.velocity,o),o);
 assert.deepEqual(report(s),before);
});
