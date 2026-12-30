import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist-school-preview/casino-floor/three.module.js';
import {buildDumpRig,setDumpView} from '../dist-school-preview/casino-floor/cdl-rig-view.js';
import * as model from './dump-stability/dump-stability-model.js';
// Negative control: exact parent lacks the bench-only adapter, so the original
// shared behavior is measured without applying the intervention.
const seat=model.seatShortHoist??(()=>{});
const eps=1e-9, v=new THREE.Vector3();
function extents(mesh,axis,base){
 const a=mesh.geometry.attributes.position;
 let min=Infinity,max=-Infinity;
 for(let i=0;i<a.count;i++){
  const q=v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).sub(base).dot(axis);
  min=Math.min(min,q);max=Math.max(max,q);
 }
 return [min,max];
}
function build(){const rig=buildDumpRig(),group=new THREE.Group();group.add(rig);return {rig,group};}
test('actual original hoist cylinder vertices remain attached to bed and one another in 303 poses',()=>{
 const {rig,group}=build();const {bed,ram,ramInner,ramOuter}=rig.userData;
 let poses=0,misses=0,detached=0,maxError=0,maxGap=0,minOverlap=Infinity,maxProtrusion=0;
 for(let i=0;i<=100;i++)for(const roll of [-.7,0,.7]){
  setDumpView(rig,{bed:.78*i/100,payload:.6,gate:false});seat(rig);
  group.rotation.z=roll;group.updateMatrixWorld(true);
  const base=ram.getWorldPosition(new THREE.Vector3()),anchor=bed.localToWorld(new THREE.Vector3(0,.19,4.55)),length=anchor.distanceTo(base),axis=anchor.clone().sub(base).normalize();
  const [outerStart,outerEnd]=extents(ramOuter,axis,base),[innerStart,innerEnd]=extents(ramInner,axis,base);
  const err=Math.abs(innerEnd-length),gap=innerStart-outerEnd;
  poses++;if(err>eps)misses++;if(gap>eps)detached++;
  maxError=Math.max(maxError,err);maxGap=Math.max(maxGap,gap);maxProtrusion=Math.max(maxProtrusion,innerEnd-length);minOverlap=Math.min(minOverlap,-gap);
  assert.ok(Math.abs(outerStart)<eps,'outer cylinder remains on base');
 }
 console.log(JSON.stringify({poses,misses,detached,maxError,maxGap,maxProtrusion,minOverlap}));
 assert.equal(poses,303);assert.equal(misses,0);assert.equal(detached,0);assert.ok(minOverlap>0);
});
test('extended poses preserve exact shared original geometry and material identities',()=>{
 const {rig}=build(),{ramInner,ramOuter}=rig.userData;let count=0;
 for(let i=0;i<=100;i++){
  setDumpView(rig,{bed:.78*i/100,payload:.9,gate:false});
  if(ramOuter.scale.y<.68)continue;
  const a=[ramInner.position.y,ramInner.scale.y,ramOuter.scale.y,ramOuter.position.y,ramInner.geometry,ramInner.material];
  seat(rig);assert.deepEqual([ramInner.position.y,ramInner.scale.y,ramOuter.scale.y,ramOuter.position.y,ramInner.geometry,ramInner.material],a);count++;
 }
 assert.ok(count>80);console.log('extended unchanged poses',count);
});
