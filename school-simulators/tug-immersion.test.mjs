import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../axiom0-casino/floor/three.module.js';
import {model,environment} from '../axiom0-casino/floor/practice3d-models.js';
import {TUG_BERTH,createRun,moveObject,completeGoal} from '../axiom0-casino/floor/practice3d-core.js';
import {LABS} from '../axiom0-casino/floor/practice3d-specs.js';
const tol=1e-6,close=(a,b)=>assert(Math.abs(a-b)<tol,`${a} != ${b}`);
const bbox=m=>new THREE.Box3().setFromObject(m,true);
const hullOf=g=>g.children.find(m=>m.geometry?.type==='SphereGeometry');
const plane=()=>environment('harbor').children.find(m=>m.geometry?.type==='BoxGeometry'&&m.geometry.parameters.width===30&&m.geometry.parameters.depth===30);
const vertices=m=>{m.updateWorldMatrix(true,false);let a=m.geometry.attributes.position;return Array.from({length:a.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld));};
test('tug hull straddles actual original room water surface, not an assumed zero plane',()=>{
 const g=model({model:'tug'}),h=hullOf(g),water=bbox(plane()).max.y, b=bbox(h),v=vertices(h);
 close(water,-.01);
 assert(b.min.y<water-.25,'original hull never entered the water');
 assert(b.max.y>water+.5);
 assert(v.some(p=>p.y<water)&&v.some(p=>p.y>water),'actual triangle positions straddle water');
 close(b.min.y,-.5);close(b.max.y,1);
});
test('same original plan envelope fits authored conservative contact capsule at every vertex',()=>{
 const g=model({model:'tug'}),h=hullOf(g),b=bbox(h);
 close(b.min.x,-.8);close(b.max.x,.8);close(b.min.z,-1.5);close(b.max.z,1.5);
 for(const p of vertices(h))assert(Math.hypot(p.x,Math.max(0,Math.abs(p.z)-TUG_BERTH.halfAxis))<=TUG_BERTH.radius+tol);
});
test('deck, cabin, windows and stack preserve original fittings and hull/deck contact',()=>{
 const g=model({model:'tug'}),[h,deck,cabin,glass,stack]=g.children;assert.equal(g.children.length,5);
 assert.deepEqual([deck.position.y,cabin.position.y,glass.position.y,stack.position.y],[.75,1.35,1.7,2.05]);
 close(deck.geometry.parameters.width,1.5);close(deck.geometry.parameters.height,.25);close(deck.geometry.parameters.depth,2.4);
 assert(bbox(h).max.y>bbox(deck).min.y);assert(bbox(deck).max.y>bbox(cabin).min.y);
});
test('cruise and riverboat retain their own original hull bounds and fitting count',()=>{
 for(const [name,length] of [['ship',5],['riverboat',4]]){
  const g=model({model:name}),h=hullOf(g),b=bbox(h);
  close(b.min.y,0);close(b.max.y,1);close(b.min.x,-.8);close(b.max.x,.8);close(b.min.z,-length/2);close(b.max.z,length/2);assert.equal(g.children.length,8);
 }
});
