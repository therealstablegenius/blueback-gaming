import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
// Browser ESM inside the CommonJS casino package. Keep the package type unchanged.
const source = await readFile(new URL('./axiom0-casino/floor/npc-aerospace-core.js',import.meta.url));
const {AerospaceNPCWorld, AERO_LIMITS:L, fictionalRoutes, angleDelta} = await import('data:text/javascript;base64,'+source.toString('base64'));
const run=(w,hz,s)=>{for(let i=0;i<hz*s;i++)w.advance(1/hz); return w;};
const scenario=()=>new AerospaceNPCWorld(fictionalRoutes({x:1000,z:-900},3));
test('deterministic 30/60/120Hz partitions over 180 seconds',()=>{
 const states=[30,60,120].map(h=>run(scenario(),h,180));
 for(const w of states){assert.equal(w.tick,5400);assert.ok(w.aircraft.every(a=>a.waypoints>3));}
 assert.deepEqual(states[0].aircraft,states[1].aircraft);assert.deepEqual(states[1].aircraft,states[2].aircraft);
});
test('envelope, bounded history and continuous motion through turns',()=>{
 const w=scenario();let maxBank=0;
 for(let i=0;i<3600;i++){const before=w.aircraft.map(a=>({...a}));w.advance(1/30);w.aircraft.forEach((a,j)=>{
  assert.ok([a.x,a.y,a.z,a.speed,a.heading,a.bank,a.pitch,a.climb].every(Number.isFinite));
  assert.ok(a.speed>=L.minSpeed&&a.speed<=L.maxSpeed&&a.y>=L.minAltitude&&a.y<=L.maxAltitude);
  assert.ok(Math.abs(a.bank)<=L.maxBank+1e-9&&Math.abs(a.climb)<=L.maxClimb);
  assert.ok(Math.hypot(a.x-before[j].x,a.z-before[j].z)<2.7);
  assert.ok(Math.abs(angleDelta(before[j].heading,a.heading))<.01);
  assert.ok(a.memory.length<=8);maxBank=Math.max(maxBank,Math.abs(a.bank));
 });}assert.ok(maxBank>.15);
});
test('higher ID adapts intent, remembers yield, and resumes after fictional encounter',()=>{
 const r=(id,x,other)=>({id,speed:40,route:[{x,y:320,z:0},{x:other,y:320,z:0},{x:other,y:320,z:1600},{x,y:320,z:1600}]});
 const w=new AerospaceNPCWorld([r('A',-380,1400),r('B',380,-1400)],{wind:{x:0,z:0}});
 w.advance(1/30);const [a,b]=w.aircraft;assert.equal(a.intent,'route');assert.equal(b.intent,'yield');assert.equal(b.memory[0].event,'yield');
 run(w,30,55);assert.ok(b.memory.some(m=>m.event==='resume'));assert.ok(b.y>320);assert.equal(b.intent,'route');
});
test('wind drift, bounded catch-up and invalid input',()=>{
 const route=fictionalRoutes({x:0,z:0},1);
 const a=new AerospaceNPCWorld(route,{wind:{x:0,z:0}}),b=new AerospaceNPCWorld(route,{wind:{x:5,z:-2}});
 run(a,30,1);run(b,30,1);assert.ok(Math.abs(b.aircraft[0].x-a.aircraft[0].x-5)<.2);assert.ok(Math.abs(b.aircraft[0].z-a.aircraft[0].z+2)<.2);
 const w=scenario();assert.equal(w.advance(10),7);assert.equal(w.droppedTime,9.75);assert.equal(w.advance(NaN),0);assert.equal(w.advance(-1),0);
 assert.throws(()=>new AerospaceNPCWorld([]));assert.throws(()=>new AerospaceNPCWorld([route[0],route[0]]));assert.throws(()=>fictionalRoutes({x:NaN,z:0}));
});
