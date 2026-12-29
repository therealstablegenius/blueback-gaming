import test from 'node:test';
import assert from 'node:assert/strict';
import {environment} from '../axiom0-casino/floor/practice3d-models.js';
import {LABS} from '../axiom0-casino/floor/practice3d-specs.js';
import {HARBOR_BOLLARDS as B,createRun,moveObject,completeGoal} from '../axiom0-casino/floor/practice3d-core.js';
const lab=LABS.tugboat;
function fixture(x,z,heading=0,spec=lab){
 const r=createRun(spec);r.selected='vehicle';Object.assign(r.objects.vehicle,{x,z,heading});return r;
}
const move=(r,dir,amount,spec=lab)=>moveObject(r,'vehicle',dir,amount,spec);
function hold(r,dir,amount){
 const before=structuredClone(r);const result=move(r,dir,amount);
 assert.equal(result.ok,false);assert.match(result.note,/East quay bollard/);
 assert.deepEqual(r.objects,before.objects);assert.equal(r.distance,before.distance);
 assert.equal(r.step,before.step);assert.equal(r.completed,before.completed);
 assert.equal(r.collisions,before.collisions+1);assert.equal(r.actions.length,before.actions.length+1);
 assert.equal(r.actions.at(-1).boundary,'East quay bollard');
}
test('bollards match original exact dimensions and placement',()=>{
 assert.equal(B.length,6);assert.deepEqual(B.map(b=>b.z),[-11,-7,-3,1,5,9]);
 assert(Object.isFrozen(B));for(const b of B){assert(Object.isFrozen(b));assert.deepEqual([b.x,b.radius,b.height,b.y],[10.5,.17,.6,.3])}
});
test('real original harbor mesh cylinders match all six physical fixtures',()=>{
 const harbor=environment('harbor');
 for(const b of B){
  const matches=harbor.children.filter(c=>c.geometry?.type==='CylinderGeometry'&&c.position.x===b.x&&c.position.y===b.y&&c.position.z===b.z);
  assert.equal(matches.length,1);
  const g=matches[0].geometry.parameters;assert.equal(g.radiusTop,b.radius);assert.equal(g.radiusBottom,b.radius);assert.equal(g.height,b.height);
 }
});
test('lateral move held where hull and bollard actually overlap',()=>{
 for(const z of [-7,-3,1,5,9])hold(fixture(9.45,z),'right',.15);
});
test('clear gap between bollards and retreat remain open',()=>{
 const r=fixture(9.45,3);assert(move(r,'right',.15).ok);assert.equal(r.collisions,0);
 const q=fixture(9.45,1);hold(q,'right',.15);assert(move(q,'left',.15).ok);assert.equal(q.collisions,1);
});
test('clear endpoints do not permit swept translation through bollard',()=>hold(fixture(9.6,-1),'south',4));
test('clear endpoints do not permit swept rotation across bollard',()=>hold(fixture(8.9,1),'leftTurn',Math.PI));
test('regular move controls reproduce false yaw, hold then retreat',()=>{
 const r=createRun(lab);r.selected='vehicle';
 for(const [d,n,a] of [['right',32,.54],['north',14,.54],['leftTurn',2,.16]])for(let i=0;i<n;i++)assert(move(r,d,a).ok);
 assert(Math.abs(r.objects.vehicle.x-9.28)<1e-12);assert(Math.abs(r.objects.vehicle.z-.44)<1e-12);
 hold(r,'leftTurn',.16);assert.equal(r.objects.vehicle.heading,.32);
 assert(move(r,'rightTurn',.16).ok);assert(move(r,'left',.54).ok);assert.equal(r.step,0);
});
test('clear three-checkpoint route unchanged and deterministic',()=>{
 function route(){const r=createRun(lab);r.selected='vehicle';for(const leg of [[['north',13],['right',6]],[['north',9],['right',16]],[['right',6],['north',9]]]){
 for(const [d,n] of leg)for(let i=0;i<n;i++)assert(move(r,d,.54).ok);
 if(r.step===2)for(let i=0;i<10;i++)assert(move(r,'leftTurn',.16).ok);
 assert(completeGoal(r,lab).ok);
 }return r}
 const r=route();assert(r.completed);assert.equal(r.collisions,0);assert.deepEqual(route(),r);
});
test('non-tug harbor uses the original movement policy',()=>{
 for(const id of ['maritime-duo','riverboat']){const spec=LABS[id],r=fixture(9.45,1,0,spec);assert(move(r,'right',.15,spec).ok);assert.equal(r.collisions,0)}
});
