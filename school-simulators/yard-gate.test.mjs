import test from 'node:test';
import assert from 'node:assert/strict';
import {gateSection,sweepGateFootprint,GATE_HALF_OPENING,GATE_POST_X,GATE_POST_WIDTH} from '../axiom0-casino/floor/yard-sweep-core.js';
import {createYard,stepYard,sweepGateRig,footprint,advanceYard,DT,GATE_Z,backmostZ} from '../axiom0-casino/floor/yard-clearance-core.js';
const box=(x,z,yaw=0)=>({x,z,yaw,front:2,back:1,halfWidth:1});
const gate=(a,b,opts)=>sweepGateFootprint(a,b,GATE_Z,GATE_HALF_OPENING,opts);
const run=(mode='clear',offset=0)=>{const r=createYard(mode);r.rig.parts.forEach(p=>p.x+=offset);r.status='RUNNING';return r;};
const finish=r=>{while(r.status==='RUNNING'&&r.ticks<3600)stepYard(r,{throttle:1});return r;};
const err=(a,b)=>Math.abs(a-b)<1e-8;
test('visible post dimensions define full opening and axis-aligned plane section',()=>{
 assert.equal(GATE_HALF_OPENING,GATE_POST_X-GATE_POST_WIDTH/2);
 assert.deepEqual(gateSection(box(2,17),17),{minX:1,maxX:3});
 assert.equal(gateSection(box(2,12),17),null);
 const e=gateSection(box(0,17,Math.PI/2),17);
 assert(err(e.minX,-1)&&err(e.maxX,2));
});
test('clear crossing and side bypass, including missed intermediate plane between endpoints',()=>{
 assert.equal(gate(box(0,10),box(0,25)).state,'CLEAR');
 const a=box(8,10),b=box(8,25);
 assert.equal(gateSection(a,17),null);assert.equal(gateSection(b,17),null);
 const h=gate(a,b);assert.equal(h.state,'GATE_MISS');assert(h.section.minX>GATE_HALF_OPENING);
 assert.equal(gate(box(9,5),box(9,10)).state,'CLEAR');
 assert.equal(gate(box(-8,25),box(-8,10)).state,'GATE_MISS');
});
test('post tangency, rotated corner and both sides use the same aperture',()=>{
 assert.equal(gate(box(GATE_HALF_OPENING-1,17),box(GATE_HALF_OPENING-1,17)).state,'GATE_MISS');
 assert.equal(gate(box(-GATE_HALF_OPENING+1,17),box(-GATE_HALF_OPENING+1,17)).state,'GATE_MISS');
 assert.equal(gate(box(4.4,17,.8),box(4.4,17,.8)).state,'GATE_MISS');
 assert.equal(gate(box(4.4,17),box(4.4,17)).state,'CLEAR');
});
test('ambiguous arcs, malformed geometry, changing dimensions and exhausted search fail closed',()=>{
 const a=box(0,12),b=box(0,22);
 assert.equal(gate(a,{...b,yaw:Math.PI}).state,'GATE_UNRESOLVED');
 assert.equal(gate(a,{...b,x:NaN}).state,'GATE_UNRESOLVED');
 assert.equal(gate(a,{...b,halfWidth:2}).state,'GATE_UNRESOLVED');
 assert.equal(gate(a,b,{maxVisits:0}).state,'GATE_UNRESOLVED');
 const p=box(4.8,14),q=box(4.2,21);
 assert.equal(gate(p,q,{maxDepth:0}).state,'GATE_UNRESOLVED');
});
test('all six parts screened, last trailer and both dollies can independently miss',()=>{
 const before=run().rig.parts.map(p=>({...p,z:0})),after=before.map(p=>({...p}));
 for(const i of [2,4,5]){
  const a=before.map(p=>({...p})),b=after.map(p=>({...p}));
  a[i].x=8;a[i].z=10;b[i].x=8;b[i].z=25;
  const h=sweepGateRig(a,b);assert.equal(h.state,'GATE_MISS');assert.equal(h.part,i);
 }
});
test('straight clear accounts for model envelope; cone and side holds unchanged; side bypass fails with exact held pose',()=>{
 const clear=finish(run());assert.equal(clear.status,'CLEAR');assert.equal(clear.ticks,884);assert(err(clear.minMargin,1.255));
 assert(clear.rig.parts.every(p=>backmostZ(p)>GATE_Z));assert.equal(clear.gateScreen,null);
 const cone=finish(run('obstructed'));assert.equal(cone.status,'CONTACT');assert.equal(cone.ticks,214);assert.equal(cone.gateScreen,null);
 const bypass=run('clear',8);let previous;
 while(bypass.status==='RUNNING'&&bypass.ticks<3600){previous=JSON.parse(JSON.stringify(bypass.rig));stepYard(bypass,{throttle:1});}
 assert.equal(bypass.status,'GATE_MISS');assert.equal(bypass.ticks,360);assert.equal(bypass.gateScreen.part,0);
 assert.deepEqual(bypass.rig.parts,previous.parts);assert.equal(bypass.rig.speed,0);assert.equal(bypass.hit,null);
 const snapshot=JSON.stringify(bypass);stepYard(bypass,{throttle:1});assert.equal(JSON.stringify(bypass),snapshot);
 assert.equal(createYard().gateScreen,null);assert.equal(createYard().gateVisits,0);
});
test('gate screen is deterministic across frame grouping and bounded per tick',()=>{
 const a=run(),b=run();for(let i=0;i<884;i++)advanceYard(a,{throttle:1},DT);
 for(let i=0;i<442;i++)advanceYard(b,{throttle:1},2*DT);
 assert.deepEqual(a,b);assert.equal(a.status,'CLEAR');assert.equal(a.gateVisits,5304);assert.equal(a.maxGateVisits,6);
});
// Independent inverse-transform linear interval oracle: at world z=GATE_Z,
// local lateral and longitudinal slab inequalities constrain a world-x interval.
function oracle(p){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw),dz=GATE_Z-p.z;
 let lo=-Infinity,hi=Infinity;
 for(const [k,off,a,b] of [[c,-s*dz,-p.halfWidth,p.halfWidth],[s,c*dz,-p.back,p.front]]){
  if(Math.abs(k)<1e-14){if(off<a||off>b)return null;continue;}
  const u=(a-off)/k,v=(b-off)/k;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
 }
 return lo<=hi?{minX:p.x+lo,maxX:p.x+hi}:null;
}
let seed=0xb17e2;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const randomPose=()=>({x:20*rand()-10,z:6+22*rand(),yaw:2*Math.PI*rand()-Math.PI,front:.2+6*rand(),back:.2+3*rand(),halfWidth:.2+2*rand()});
test('5000 section comparisons against independent local slab oracle',()=>{
 for(let i=0;i<5000;i++){const p=randomPose(),a=gateSection(p,GATE_Z),b=oracle(p);assert.equal(!!a,!!b);if(a)assert(err(a.minX,b.minX)&&err(a.maxX,b.maxX));}
});
test('1000 seeded moving footprints, accepted intervals have no out-of-aperture dense samples',()=>{
 let clear=0,miss=0,held=0;
 for(let i=0;i<1000;i++){
  const a=randomPose(),b={...a,x:a.x+12*rand()-6,z:a.z+18*rand()-9,yaw:a.yaw+2.8*rand()-1.4};
  const h=gate(a,b);assert(h.visits<=127);
  if(h.state==='CLEAR'){clear++;for(let j=0;j<=256;j++){const t=j/256,p={...a,x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z),yaw:a.yaw+t*(b.yaw-a.yaw)},s=oracle(p);if(s)assert(s.minX>-GATE_HALF_OPENING&&s.maxX<GATE_HALF_OPENING);}}
  else if(h.state==='GATE_MISS'){miss++;const s=oracle(h.pose);assert(s&&(s.minX<=-GATE_HALF_OPENING+1e-7||s.maxX>=GATE_HALF_OPENING-1e-7));}
  else held++;
 }
 assert(clear>100&&miss>100);assert(clear+miss+held===1000);
});
