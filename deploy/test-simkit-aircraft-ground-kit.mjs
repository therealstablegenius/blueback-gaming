import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CLASSROOM_WHEELS,visualChockProfile,createClassroomGroundKit} from '../axiom0-casino/floor/simkit-aircraft-ground-kit.js';
test('all wheel circles contact the fictional local plane; profile tangent clears circle',()=>{
 for(const w of CLASSROOM_WHEELS){
  assert.equal(w.y-w.r,0);
  const p=visualChockProfile(w.r);
  for(let i=0;i<=100;i++){
   const y=p.height*i/100,edge=p.base+(p.top-p.base)*i/100;
   assert.ok(edge>=Math.sqrt(2*w.r*y-y*y)+.0019);
  }
 }
 assert.throws(()=>visualChockProfile(NaN));assert.throws(()=>visualChockProfile(0));
});
test('real Three.js scene construction creates six stationary chocks and starts hidden',()=>{
 const k=createClassroomGroundKit(THREE);assert.equal(k.object.visible,false);
 assert.equal(k.object.children.length,6);k.object.updateMatrixWorld(true);
 for(const w of CLASSROOM_WHEELS){
  const fronts=k.object.children.filter(c=>c.name.startsWith(w.name+'-'));
  assert.equal(fronts.length,2);
  for(const g of fronts){assert.equal(g.position.x,w.x);assert.equal(g.position.z,w.z);const b=new THREE.Box3().setFromObject(g);assert.ok(Math.abs(b.min.y)<1e-7);assert.ok(b.min.x<w.x&&b.max.x>w.x);}
  assert.ok(new THREE.Box3().setFromObject(fronts[0]).max.z<w.z);
  assert.ok(new THREE.Box3().setFromObject(fronts[1]).min.z>w.z);
 }
 k.dispose();
});
test('opt-in and repeated teardown release each shared resource once without touching host',()=>{
 const parent=new THREE.Group(),sentinel=new THREE.Group();parent.add(sentinel);
 const k=createClassroomGroundKit(THREE);parent.add(k.object);
 const gs=new Set(),ms=new Set();k.object.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);assert.ok(o.material.isMeshStandardMaterial);}});
 let gDisposes=0,mDisposes=0;for(const g of gs)g.addEventListener('dispose',()=>gDisposes++);for(const m of ms)m.addEventListener('dispose',()=>mDisposes++);
 k.setClassroomActive(true);assert.equal(k.object.visible,true);k.setClassroomActive(false);assert.equal(k.object.visible,false);
 k.dispose();k.dispose();k.setClassroomActive(true);
 assert.equal(gDisposes,gs.size);assert.equal(mDisposes,ms.size);assert.deepEqual(parent.children,[sentinel]);
});
