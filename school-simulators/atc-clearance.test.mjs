import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {LABS} from '../axiom0-casino/floor/practice3d-specs.js';
import {createRun,moveTo,moveObject,completeGoal} from '../axiom0-casino/floor/practice3d-core.js';
import {model} from '../axiom0-casino/floor/practice3d-models.js';

const spec=LABS.atc;
const pos=(o)=>[o.x,o.y,o.z,o.heading];
const safe=(r)=>{
 const p=Object.values(r.objects).filter(o=>o.model==='plane');
 for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++)
  assert(Math.hypot(p[i].x-p[j].x,p[i].z-p[j].z)+1e-10>=4.2);
};
test('ATC rejects direct drag into another traffic model',()=>{
 const r=createRun(spec),b=r.objects.b,a=r.objects.a,before=pos(b);
 assert(!moveTo(r,'b',a.x,a.z,spec).ok);
 assert.deepEqual(pos(b),before);assert.equal(r.distance,0);assert.equal(r.step,0);
 assert.equal(r.collisions,1);assert.match(r.actions[0].note,/blocked/i);safe(r);
});
test('ATC rejects swept drag and keyboard movement crossing a peer even if endpoint is clear',()=>{
 for(const move of [r=>moveTo(r,'b',12,7,spec),r=>moveObject(r,'b','right',12,spec)]){
  const r=createRun(spec),before=pos(r.objects.b);
  assert(!move(r).ok);assert.deepEqual(pos(r.objects.b),before);assert.equal(r.distance,0);safe(r);
 }
});
test('ATC blocks vertical bypass and rejects snap into a model occupying a destination',()=>{
 const r=createRun(spec);assert(!moveObject(r,'b','up',1,spec).ok);
 assert.equal(r.objects.b.y,0);
 // Two valid nonoverlapping initial positions at the zone edge: confirming
 // would snap B to x=-8, just 4 units from A at x=-12, violating 4.2.
 assert(moveTo(r,'a',-12,-5,spec).ok);
 assert(moveTo(r,'b',-7,-5,spec).ok);
 safe(r);
 r.selected='b';
 assert(!completeGoal(r,spec).ok);assert.equal(r.step,0);assert(!r.objects.b.placed);
});
test('ATC complete ordered safe physical transfers, no progress for wrong assignment or blocked contact',()=>{
 const r=createRun(spec);
 assert(!completeGoal(r,spec).ok);
 r.selected='a';assert(!completeGoal(r,spec).ok);
 for(const [id,target] of [['b','hold'],['a','taxi'],['c','stand']]){
  r.selected=id;const t=r.objects[target];assert(moveTo(r,id,t.x,t.z,spec).ok);
  assert(completeGoal(r,spec).ok);assert.equal(r.objects[id].y,0);assert(r.objects[id].placed);safe(r);
 }
 assert.equal(r.step,3);assert(r.completed);assert.equal(r.collisions,0);
 assert(!moveTo(r,'b',0,0,spec).ok);assert(!completeGoal(r,spec).ok);
});
test('traffic clearance circles cover the actual normalized original plane mesh at any heading',()=>{
 const mesh=model({model:'plane'});mesh.updateMatrixWorld(true);
 let radius=0,vertex=new THREE.Vector3();
 mesh.traverse(m=>{const a=m.geometry?.attributes.position;if(!a)return;
  for(let i=0;i<a.count;i++){vertex.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);radius=Math.max(radius,Math.hypot(vertex.x,vertex.z));}
 });
 assert(radius>2&&radius<=2.1,'measured model horizontal bounding vertex radius '+radius);
 for(const o of spec.objects.filter(o=>o.model==='plane')){
  assert.equal(o.trafficRadius,2.1);
  const withClearance=model(o);
  assert(withClearance.children.some(m=>m.geometry?.type==='RingGeometry'&&Math.abs(m.geometry.parameters.outerRadius-2.1)<1e-10));
 }
 assert(!mesh.children.some(m=>m.geometry?.type==='RingGeometry'));
 assert.equal(LABS.aircraft.objects[0].trafficRadius,undefined);
});
test('traffic clearance boundary is deterministic and rejects sub-boundary moves',()=>{
 const r=createRun(spec);
 assert(moveTo(r,'b',4.8,7,spec).ok);safe(r);
 const before=pos(r.objects.b),distance=r.distance;
 assert(!moveObject(r,'b','right',.001,spec).ok);
 assert.deepEqual(pos(r.objects.b),before);assert.equal(r.distance,distance);
 assert(moveObject(r,'b','left',.001,spec).ok);safe(r);
});
test('identical commands replay identical bounded state and contacts',()=>{
 const replay=()=>{const r=createRun(spec);
 for(const id of ['b','a','c']){
  r.selected=id;
  if(id==='b')assert(!moveTo(r,id,12,7,spec).ok);
  const t=r.objects[spec.goals[r.step].target];
  assert(moveTo(r,id,t.x,t.z,spec).ok);assert(completeGoal(r,spec).ok);safe(r);
 }
 return r;};
 assert.deepEqual(replay(),replay());
});
