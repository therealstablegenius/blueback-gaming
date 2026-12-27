import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('./zoo/zoo-core.js',import.meta.url),'utf8');
const {DT,M,createRun,configure,chooseProfile,canStart,start,step,canRecord,record,report,clearance,footPose}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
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
 const s=run('rest');assert.equal(s.x,0);assert.equal(s.travel,0);assert.equal(s.choice,'refuge');assert(canRecord(s));assert(record(s));assert.equal(s.phase,'complete');assert(!record(s));
});
test('no premature record and no intervention during observation',()=>{
 const s=setup();assert(start(s));assert(!record(s));for(const id of ['left','right','obstacle'])assert(!configure(s,id));assert(!chooseProfile(s,'rest'));assert(step(s));assert(!record(s));
});
test('fixed step reproduces analytic speed and arrival, 60/120 agreement',()=>{
 for(const dt of [DT,DT/2]){const s=setup('right');assert(start(s));for(let i=0;i<Math.round(1/dt);i++)step(s,dt);assert(Math.abs(s.x-M.speed)<1e-10);assert(Math.abs(s.travel-M.speed)<1e-10);}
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
