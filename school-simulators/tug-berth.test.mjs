import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../axiom0-casino/floor/three.module.js';
import {model} from '../axiom0-casino/floor/practice3d-models.js';
import {LABS} from '../axiom0-casino/floor/practice3d-specs.js';
import {TUG_BERTH as B,berthAlignment,createRun,completeGoal,moveObject} from '../axiom0-casino/floor/practice3d-core.js';
const spec=LABS.tugboat, target={x:7,y:0,z:-9};
const p=(along=0,across=0,error=0)=>({x:target.x-along,y:0,z:target.z-across,heading:B.heading+error});
function fixture(pose=p(),lab=spec){
 const r=createRun(lab);r.step=2;r.selected='vehicle';Object.assign(r.objects.vehicle,pose);return r;
}
function failAtomic(r,reason){const before=structuredClone(r);const out=completeGoal(r,spec);assert(!out.ok);if(reason)assert.match(out.note,reason);assert.deepEqual(r,before);}
test('a previously creditable centered but perpendicular or reversed hull is rejected without mutation',()=>{
 for(const a of [-Math.PI/2,Math.PI])failAtomic(fixture(p(0,0,a)),/bow/);
});
test('both center offsets independently reject old radial-only near misses',()=>{
 for(const pose of [p(.71),p(-.71),p(0,.51),p(0,-.51)])failAtomic(fixture(pose),/Center/);
});
test('inclusive limits and tolerance policy; beyond epsilon fails',()=>{
 for(const sign of [-1,1]){
  assert(berthAlignment(p(sign*.7,sign*.5,sign*.22),target).ready);
  assert(!berthAlignment(p(sign*(.7+1e-6),0,0),target).ready);
  assert(!berthAlignment(p(0,sign*(.5+1e-6),0),target).ready);
  assert(!berthAlignment(p(0,0,sign*(.22+1e-6)),target).ready);
 }
});
test('heading wraps through whole revolutions, preserves sign and rejects reverse',()=>{
 for(const turns of [-10,-1,0,1,10]){
  const pose=p(.1,.2,-.1);pose.heading+=turns*2*Math.PI;
  const a=berthAlignment(pose,target);assert(a.ready);assert(Math.abs(a.headingError+.1)<1e-12);
 }
 assert(!berthAlignment(p(0,0,Math.PI),target).ready);
});
test('nonfinite pose/target and off-water pose fail closed',()=>{
 for(const field of ['x','y','z','heading'])for(const v of [NaN,Infinity,-Infinity]){
  failAtomic(fixture({...p(),[field]:v}),/Invalid/);
 }
 failAtomic(fixture({...p(),y:.01}),/water plane/);
 assert(!berthAlignment(p(),{...target,z:Infinity}).ready);
});
test('aligned confirmation independently rejects actual moved fixture contact',()=>{
 const r=fixture();Object.assign(r.objects.buoy1,{x:7,z:-9});failAtomic(r,/clearance blocked/);
});
test('confirmed pose records heading/local geometry and does not snap the hull',()=>{
 const r=fixture(p(.12,.26,.029));const original=structuredClone(r.objects.vehicle);
 assert(completeGoal(r,spec).ok);assert(r.completed);assert.deepEqual(r.objects.vehicle,original);
 const a=r.actions.at(-1);assert(a.berth.ready);assert.equal(a.heading,original.heading);assert.equal(a.target,'g3');
 assert(!completeGoal(r,spec).ok);
});
test('original waterline mesh fits the guide for seeded accepted poses; separate geometry oracle',()=>{
 const tug=model(spec.objects[0]);const hull=tug.children[0];assert(hull.isMesh);
 const verts=hull.geometry.attributes.position;let state=123;
 function rng(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32;}
 for(let k=0;k<300;k++){
  const pose=p((rng()*2-1)*B.maxAlong,(rng()*2-1)*B.maxAcross,(rng()*2-1)*B.maxHeadingError);
  assert(berthAlignment(pose,target).ready);
  tug.position.set(pose.x,0,pose.z);tug.rotation.y=pose.heading;tug.updateMatrixWorld(true);
  for(let i=0;i<verts.count;i++){
   const v=new THREE.Vector3().fromBufferAttribute(verts,i).applyMatrix4(hull.matrixWorld);
   assert(Math.abs(v.x-target.x)<=B.halfLength+1e-6);assert(Math.abs(v.z-target.z)<=B.halfWidth+1e-6);
  }
 }
});
test('guide bounds sit inside both original quay planes; no actual mapping claim',()=>{
 assert(target.x+B.halfLength<10.5);assert(target.z-B.halfWidth>-11);
});
test('ordinary cruise/cargo and riverboat final checkpoint remains radial and orientation-independent',()=>{
 for(const id of ['maritime-duo','riverboat']){
  const lab=LABS[id],r=createRun(lab);r.step=2;r.selected='vehicle';const g=lab.goals[2],t=r.objects[g.target];
  Object.assign(r.objects.vehicle,{x:t.x,z:t.z,y:t.y,heading:Math.PI});
  assert(completeGoal(r,lab).ok);assert(r.completed);assert(!('berth' in r.actions.at(-1)));
 }
});
test('first two tug objectives retain their existing radial contract',()=>{
 for(const k of [0,1]){
  const r=createRun(spec);r.step=k;r.selected='vehicle';const t=r.objects[spec.goals[k].target];
  Object.assign(r.objects.vehicle,{x:t.x,z:t.z,y:t.y,heading:Math.PI});
  assert(completeGoal(r,spec).ok);assert.equal(r.step,k+1);
 }
});
