import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../axiom0-casino/floor/three.module.js';
import {model} from '../axiom0-casino/floor/practice3d-models.js';
import {FORK} from '../axiom0-casino/floor/practice3d-forklift.js';

const bounds = o => new THREE.Box3().setFromObject(o, true);
const near = (actual, expected) => assert(Math.abs(actual-expected) < 1e-7, `${actual} != ${expected}`);
const rails = g => g.children.filter(o => o.isMesh && o.position.z === -.65 && Math.abs(o.position.x) === .5);
test('lift-only carriage plate overlaps both guide rails through every sampled physical control height', () => {
 const rig = model({model:'forklift',liftMast:true}), carriage=rig.userData.forkCarriage, plate=carriage.children[0];
 const guides=rails(rig); assert.equal(guides.length,2);
 for (const rail of guides) { const b=bounds(rail); near(b.min.y,.4); near(b.max.y,2.425); }
 for(let i=0;i<=100;i++){
  carriage.position.y=(FORK.ceiling-FORK.floor)*i/100;
  rig.updateMatrixWorld(true);
  const a=bounds(plate);
  for(const rail of guides){
   const b=bounds(rail);
   for(const axis of ['x','y','z']){
    const overlap=Math.min(a.max[axis],b.max[axis])-Math.max(a.min[axis],b.min[axis]);
    assert(overlap>=(axis==='y'?.085-1e-7:.0299999), `disconnected ${axis} at sample ${i}: ${overlap}`);
   }
  }
 }
});
test('ordinary forklift retains original guide transforms and has no lift carriage',()=>{
 const rig=model({model:'forklift'});assert.equal(rig.userData.forkCarriage,undefined);
 const guides=rails(rig);assert.equal(guides.length,2);
 for(const rail of guides){near(rail.position.y,1.55);near(rail.geometry.parameters.height,1.75);}
});
