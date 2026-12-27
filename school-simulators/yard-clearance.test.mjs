import test from 'node:test';
import assert from 'node:assert/strict';
import {createYard,stepYard,advanceYard,clearanceToCircle,nearestClearance,backmostZ,DT,MAX_STEPS,GATE_Z} from '../axiom0-casino/floor/yard-clearance-core.js';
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
 assert.equal(r.status,'CLEAR');assert.equal(r.ticks,880);assert(r.rig.parts.every(p=>backmostZ(p)>GATE_Z));
 near(r.minMargin,1.29);assert.equal(r.rig.speed,0);const snapshot=JSON.stringify(r);stepYard(r,{throttle:1});assert.equal(JSON.stringify(r),snapshot);
});
test('obstructed gate stops on actual circle/rectangle contact, one event',()=>{
 const r=run('obstructed');while(r.status==='RUNNING'&&r.ticks<3600)stepYard(r,{throttle:1});
 assert.equal(r.status,'CONTACT');assert.equal(r.hit.part,0);assert.equal(r.hit.cone,4);assert(r.nearest.contact);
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
 near(backmostZ({...p,kind:'trailer'}),-2);near(backmostZ({...p,kind:'trailer',yaw:Math.PI/2}),-1.3);
 const r=run('clear');for(let i=0;i<100;i++)stepYard(r,{throttle:1,steer:.4});
 assert(r.rig.parts[0].yaw>0);assert(r.rig.speed>0);for(let i=0;i<120;i++)stepYard(r,{brake:true});assert.equal(r.rig.speed,0);
 assert.equal(createYard('obstructed').status,'READY');
});
