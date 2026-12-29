import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist-school-preview/casino-floor/three.module.js';
import {model} from '../dist-school-preview/casino-floor/practice3d-models.js';
import {addDeskSupport} from '../dist-school-preview/casino-floor/broker-desk-support.js';
const eps=1e-6;
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<eps,`${actual} != ${expected}`);
const bounds=o=>{o.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(o,true)};
const area=(a,b)=>Math.max(0,Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x))*Math.max(0,Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z));
const width=a=>a.max.x-a.min.x,depth=a=>a.max.z-a.min.z;
function desk(){
 const g=new THREE.Group(),o=model({model:'console'});g.add(o);
 const top=o.children.find(x=>x.geometry?.parameters?.width===2.1&&x.geometry.parameters.height===.14);
 const deck=new THREE.Mesh(new THREE.BoxGeometry(2.1,.09,.72),new THREE.MeshStandardMaterial());
 deck.position.set(0,1.241,-.78);g.add(deck);
 return {g,o,top,deck};
}
test('exact Blueback console baseline has 25% deck footprint on top; extension supports 100%',()=>{
 const {g,o,top,deck}=desk(),old=bounds(top),d=bounds(deck);
 near(area(old,d)/(width(d)*depth(d)),.25);
 const e=addDeskSupport(g,o,deck),surface=e.getObjectByName('matching-tabletop-extension'),b=bounds(surface);
 near(area(b,d)/(width(d)*depth(d)),.75);near((area(old,d)+area(b,d))/(width(d)*depth(d)),1);
 near(b.min.z,d.min.z);near(b.max.z,old.min.z);near(b.max.y,old.max.y);near(b.min.y,old.min.y);
 assert.equal(surface.material,top.material);assert.equal(e.children.length,3);
 console.log('Support footprint: baseline='+area(old,d).toFixed(6)+' m² of '+(width(d)*depth(d)).toFixed(6)+'; candidate='+ (area(old,d)+area(b,d)).toFixed(6)+' model m²');
});
test('both actual front support legs are grounded, contact underside, and fit below extension',()=>{
 const {g,o,deck}=desk(),e=addDeskSupport(g,o,deck),slab=bounds(e.children[0]);
 const oldLeg=o.children.find(x=>x.geometry?.parameters?.height===1.1);
 for(const leg of e.children.slice(1)){
  const b=bounds(leg);near(b.min.y,0);near(b.max.y,slab.min.y);
  assert(b.min.z>=slab.min.z-eps&&b.max.z<=slab.max.z+eps);
  assert(b.min.x>=slab.min.x-eps&&b.max.x<=slab.max.x+eps);
  assert.equal(leg.material,oldLeg.material);
 }
});
test('all twelve actual key footprints gain complete support; visible keyboard geometry stays above extension',()=>{
 const {g,o,top,deck}=desk(),old=bounds(top),e=addDeskSupport(g,o,deck),slab=bounds(e.children[0]);
 for(let i=0;i<12;i++){
  const key=new THREE.Mesh(new THREE.BoxGeometry(.43,.11,.22));key.position.set(.75-(i%4)*.5,1.30,-.55-Math.floor(i/4)*.24);g.add(key);
  const a=bounds(key),fraction=area(old,a)/(width(a)*depth(a)),after=(area(old,a)+area(slab,a))/(width(a)*depth(a));
  near(fraction,i<4?.16/.22:0);near(after,1);assert(a.min.y>slab.max.y);
 }
});
test('support creation leaves original transforms and desk controls unchanged',()=>{
 const {g,o,deck}=desk();const before=o.children.map(x=>[x.uuid,...x.position.toArray(),...x.rotation.toArray(),x.material.uuid]);
 const pos=deck.position.toArray();addDeskSupport(g,o,deck);
 assert.deepEqual(o.children.map(x=>[x.uuid,...x.position.toArray(),...x.rotation.toArray(),x.material.uuid]),before);assert.deepEqual(deck.position.toArray(),pos);
});
