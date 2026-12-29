import test from 'node:test';
import assert from 'node:assert/strict';
import {createYard,stepYard,advanceYard,clearanceToCircle,nearestClearance,backmostZ,sweepRig,DT,MAX_STEPS,GATE_Z} from '../axiom0-casino/floor/yard-clearance-core.js';
import {buildInspectionRig,articulateInspectionRig,disposeInspectionRig} from '../axiom0-casino/floor/cdl-rig-view.js';
const p={x:0,z:0,yaw:0,front:3,back:2,halfWidth:1};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
const circle=(x,z,r=.5)=>({x,z,r});
const run=scenario=>{const r=createYard(scenario);r.status='RUNNING';return r;};
test('closest circle against sides, ends, corner and tangency',()=>{
 near(clearanceToCircle(p,circle(2,0)).margin,.5);
 near(clearanceToCircle(p,circle(0,3.5)).margin,0);assert(clearanceToCircle(p,circle(0,3.5)).contact);
 near(clearanceToCircle(p,circle(0,-2.7)).margin,.2);
 near(clearanceToCircle(p,circle(1.4,3.4)).margin,Math.hypot(.4,.4)-.5);
 assert(!clearanceToCircle(p,circle(1.4,3.4)).contact);
 assert(clearanceToCircle(p,circle(0,0)).contact);
});
test('rotated and translated local frame retains analytic contact',()=>{
 const a={...p,x:3,z:7,yaw:Math.PI/2};
 const c=clearanceToCircle(a,circle(6.5,7));
 near(c.margin,0);near(c.closestX,6);near(c.closestZ,7);assert(c.contact);
 for(let i=0;i<90;i++){const yaw=i*.12,s=Math.sin(yaw),co=Math.cos(yaw);
  const b={...p,x:2,z:-3,yaw},v=circle(2+co*1.8+s*1.3,-3-s*1.8+co*1.3);
  near(clearanceToCircle(b,v).margin,.3);}
 assert.throws(()=>clearanceToCircle(p,circle(NaN,0)),RangeError);
});
test('all six articulated original parts have footprint identities and render groups',()=>{
 const r=run('clear'),g=buildInspectionRig('triples','blue'),parts=articulateInspectionRig(g);
 assert.equal(parts.length,6);assert.deepEqual(r.rig.parts.map(p=>p.kind),['tractor','trailer','dolly','trailer','dolly','trailer']);
 for(const i of [2,4,5]){
  const p=r.rig.parts[i],hit=nearestClearance(r.rig.parts,[circle(p.x+1.1,p.z,.12)]);
  assert.equal(hit.part,i);assert(hit.contact);
 }
 disposeInspectionRig(g);
});
test('straight clear gate requires last footprint to cross; freezes on completion',()=>{
 const r=run('clear');while(r.status==='RUNNING'&&r.ticks<3600)stepYard(r,{throttle:1});
 assert.equal(r.status,'CLEAR');assert.equal(r.ticks,884);assert(r.rig.parts.every(p=>backmostZ(p)>GATE_Z));
 near(r.minMargin,1.255);assert.equal(r.rig.speed,0);const snapshot=JSON.stringify(r);stepYard(r,{throttle:1});assert.equal(JSON.stringify(r),snapshot);
});
test('obstructed gate stops on sampled overlap and rolls back, one event',()=>{
 const r=run('obstructed');while(r.status==='RUNNING'&&r.ticks<3600)stepYard(r,{throttle:1});
 assert.equal(r.status,'CONTACT');assert.equal(r.hit.part,0);assert.equal(r.hit.cone,4);assert(!r.nearest.contact);assert(r.sweep.margin<=1e-9);
 assert.equal(r.ticks,214);assert.equal(r.rig.speed,0);const hit={...r.hit};stepYard(r,{steer:1});assert.deepEqual(r.hit,hit);
});
test('fixed tick determinism across frame grouping; bounded invalid and stalled inputs',()=>{
 const a=run('clear'),b=run('clear');
 for(let i=0;i<120;i++)advanceYard(a,{throttle:1,steer:.15},DT);
 for(let i=0;i<60;i++)advanceYard(b,{throttle:1,steer:.15},DT*2);
 assert.deepEqual(a.rig,b.rig);assert.equal(a.ticks,b.ticks);assert.equal(a.minMargin,b.minMargin);
 assert.equal(advanceYard(a,{},NaN),0);assert.equal(advanceYard(a,{},999),MAX_STEPS);
});
test('rear footprint includes yaw and steering and brake change the rig',()=>{
 near(backmostZ({...p,kind:'trailer'}),-2.114);near(backmostZ({...p,kind:'trailer',yaw:Math.PI/2}),-1.3);
 const r=run('clear');for(let i=0;i<100;i++)stepYard(r,{throttle:1,steer:.4});
 assert(r.rig.parts[0].yaw>0);assert(r.rig.speed>0);for(let i=0;i<120;i++)stepYard(r,{brake:true});assert.equal(r.rig.speed,0);
 assert.equal(createYard('obstructed').status,'READY');
});

import {sweepFootprint} from '../axiom0-casino/floor/yard-sweep-core.js';
const narrow={x:0,z:0,yaw:0,front:.3,back:.3,halfWidth:1};
test('translation detects contact missed by both endpoint samples',()=>{
 const a={...narrow,x:-3},b={...narrow,x:3},c=circle(0,0,.2);
 assert(!clearanceToCircle(a,c).contact&&!clearanceToCircle(b,c).contact);
 const result=sweepFootprint(a,b,c);assert.equal(result.state,'CONTACT');near(result.sample,.5);
});
test('near miss clears and tangent blocks; off-center contact subdivides',()=>{
 const a={...narrow,x:-3},b={...narrow,x:3};
 assert.equal(sweepFootprint(a,b,circle(0,.6,.2)).state,'CLEAR');
 assert.equal(sweepFootprint(a,b,circle(0,.5,.2)).state,'CONTACT');
 assert.equal(sweepFootprint(a,b,circle(-2,.3,.2)).state,'CONTACT');
});
test('rotation-only swept contact and wrapped short arc',()=>{
 const p={...narrow,front:2,back:2,halfWidth:.25},a={...p,yaw:-Math.PI/4},b={...p,yaw:Math.PI/4},c=circle(0,1.9,.1);
 assert(!clearanceToCircle(a,c).contact&&!clearanceToCircle(b,c).contact);
 assert.equal(sweepFootprint(a,b,c).state,'CONTACT');
 assert.equal(sweepFootprint({...p,yaw:Math.PI-.01},{...p,yaw:-Math.PI+.01},circle(1,0,.1)).state,'CLEAR');
});
test('cap is fail-closed and invalid or ambiguous geometry cannot clear',()=>{
 const a={...narrow,x:-3},b={...narrow,x:3},c=circle(0,.50001,.2);
 assert.equal(sweepFootprint(a,b,c,{maxDepth:0}).state,'POTENTIAL');
 const cap=sweepFootprint(a,b,c,{maxVisits:1});assert.equal(cap.state,'POTENTIAL');assert.equal(cap.visits,1);
 assert.equal(sweepFootprint(a,{...b,yaw:Math.PI},c).state,'POTENTIAL');
 assert.equal(sweepFootprint(a,{...b,halfWidth:NaN},c).state,'POTENTIAL');
 assert.equal(sweepFootprint(a,{...b,halfWidth:2},c).state,'POTENTIAL');
});
test('six-part sweep includes last dolly and rolls back entire tick',()=>{
 const r=run('clear'),before=r.rig.parts.map(p=>({...p})),after=before.map(p=>({...p}));
 after[4].x+=6;const hit=sweepRig(before,after,[circle(before[4].x+3,before[4].z,.1)]);
 assert.equal(hit.state,'CONTACT');assert.equal(hit.part,4);
 const blocked=run('obstructed');let previous;
 while(blocked.status==='RUNNING'){previous=structuredClone(blocked.rig);stepYard(blocked,{throttle:1});}
 previous.speed=0;assert.deepEqual(blocked.rig,previous);
 assert(blocked.sweepVisits>0&&blocked.maxSweepVisits<=6*5*127);
});
test('seeded finite-domain dense oracle finds no false-clear intervals',()=>{
 let seed=20261228,clear=0,blocked=0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<1000;i++){
  const a={x:rand()*8-4,z:rand()*8-4,yaw:rand()*6-3,front:.2+rand()*5,back:.2+rand()*5,halfWidth:.25+rand()*1.4};
  const dy=rand()*6-3,b={...a,x:a.x+rand()*8-4,z:a.z+rand()*8-4,yaw:a.yaw+dy},c=circle(rand()*8-4,rand()*8-4,.1+rand());
  const result=sweepFootprint(a,b,c);assert(result.visits<=127);
  if(result.state==='CLEAR'){
   clear++;
   for(let j=0;j<=256;j++){
    const t=j/256;
    assert(!clearanceToCircle({...a,x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,yaw:a.yaw+dy*t},c).contact,'dense oracle hit on certified-clear interpolation '+i);
   }
  }else{blocked++;if(result.state==='CONTACT')assert(clearanceToCircle(result.pose,c).contact);}
 }
 assert(clear>100&&blocked>100);
});
