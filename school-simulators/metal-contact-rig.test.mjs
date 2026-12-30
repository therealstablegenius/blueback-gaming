import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CONTACT_RIG,receiverCenter,buildContactBench,buildContactRig} from './metalwork/metal-contact-rig.js';
import {createRun,setTarget,step,injectFault,MODEL,eligible,record,report} from './metalwork/metal-core.js';
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t,`${a} versus ${b}`);
function rigAt(gap){
 const scene=new THREE.Scene(),m=new THREE.MeshStandardMaterial();
 return {scene,...buildContactBench(THREE,scene,{dark:m,rail:m}),...buildContactRig(THREE,scene,gap,{steel:m,sourceStrip:m,receiverStrip:m,rail:m,dark:m})};
}
function bounds(o){o.updateWorldMatrix(true,false);return new THREE.Box3().setFromObject(o,true);}
function checkPose(r,gap){
 r.receiver.position.x=receiverCenter(gap);
 r.scene.updateMatrixWorld(true);
 const source=bounds(r.sourceBody),receiver=bounds(r.receiverBody),moving=bounds(r.movingSupport);
 near(receiver.min.x-source.max.x,gap);
 for(const part of [r.fixedLower,r.fixedUpper]){
  const fixed=bounds(part);
  // Real positive gap in the axis that separates the two supports;
  // y/z intentionally overlap so a false x claim cannot hide a collision.
  assert.ok(Math.min(fixed.max.y,moving.max.y)>Math.max(fixed.min.y,moving.min.y));
  assert.ok(Math.min(fixed.max.z,moving.max.z)>Math.max(fixed.min.z,moving.min.z));
  near(moving.min.x-fixed.max.x,gap+.04);
  assert.ok(!fixed.intersectsBox(moving));
 }
 near(source.max.x-source.min.x,.9);near(receiver.max.x-receiver.min.x,.9);
 const bench=bounds(r.bench),lower=bounds(r.fixedLower),upper=bounds(r.fixedUpper);
 near(moving.min.y,bench.max.y);near(moving.max.y,receiver.min.y);
 near(lower.min.y,bench.max.y);near(lower.max.y,upper.min.y);near(upper.max.y,source.min.y);
 for(const b of [lower,moving]){
  assert.ok(b.min.x>=bench.min.x&&b.max.x<=bench.max.x);
  assert.ok(b.min.z>=bench.min.z&&b.max.z<=bench.max.z);
  assert.ok(b.max.y>b.min.y);
 }
 for(const guide of r.rails){
  const g=bounds(guide);near(g.min.y,bench.max.y);near(g.max.y,CONTACT_RIG.railTop);
  for(const b of [lower,moving])near(g.min.z>0?g.min.z-b.max.z:b.min.z-g.max.z,.005);
  assert.equal(g.intersectsBox(lower),false);assert.equal(g.intersectsBox(moving),false);
 }
 for(const bolt of r.bolts)near(bounds(bolt).min.y,CONTACT_RIG.railTop);
}
test('shared layout keeps the original contact and inset support clearance',()=>{
 assert.ok(Object.isFrozen(CONTACT_RIG));
 assert.equal(CONTACT_RIG.sampleWidth,.9);assert.equal(CONTACT_RIG.supportWidth,.86);
 for(let i=0;i<=80;i++){const g=i/100;near(receiverCenter(g)-CONTACT_RIG.sourceX-CONTACT_RIG.sampleWidth,g,1e-12);near(receiverCenter(g)-CONTACT_RIG.sourceX-CONTACT_RIG.supportWidth,g+.04,1e-12);}
});
test('actual Three mesh world bounds reproduce clear sample and support faces at all slider marks',()=>{
 const r=rigAt(MODEL.maxGap);
 for(let i=0;i<=16;i++)checkPose(r,i*.05);
 for(const part of [r.fixedLower,r.fixedUpper,r.movingSupport])near(part.geometry.parameters.width,.86);
});
test('actual native scene and unchanged thermal state agree on all approach and retract ticks',()=>{
 const s=createRun(),r=rigAt(s.gap);setTarget(s,0);let samples=0;
 for(let i=1;i<=80;i++){assert.equal(step(s),true);checkPose(r,s.gap);assert.equal(s.transfer,0);samples++;}
 assert.equal(s.gap,0);for(let i=0;i<300;i++)step(s);assert.ok(s.transfer>=MODEL.energyGoal);
 setTarget(s,MODEL.maxGap);for(let i=1;i<=80;i++){assert.equal(step(s),true);checkPose(r,s.gap);samples++;}
 assert.equal(samples,160);assert.equal(s.gap,.8);assert.ok(eligible(s));assert.ok(record(s));assert.ok(report(s).complete);
});
test('fault retract remains clear across all poses and grants no credit',()=>{
 const s=createRun(),r=rigAt(s.gap);setTarget(s,0);for(let i=0;i<100;i++)step(s);
 const q=s.transfer;assert.ok(injectFault(s));for(let i=0;i<80;i++){step(s);checkPose(r,s.gap);}
 assert.equal(s.transfer,q);assert.equal(s.gap,.8);assert.equal(eligible(s),false);
});

test('native bench and sample support have exact contact without guide penetration over 801 poses',()=>{
 const r=rigAt(.8);for(let i=0;i<=800;i++)checkPose(r,i/1000);
});
