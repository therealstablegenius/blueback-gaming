import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=name=>import('data:text/javascript;base64,'+Buffer.from(readFileSync(new URL('../axiom0-casino/floor/'+name,import.meta.url))).toString('base64'));
const {LABS}=await load('practice3d-specs.js');
const {createRun,moveObject,completeGoal,validateSpec}=await load('practice3d-core.js');
const spec=LABS.forklift;
function movement(run,dir,n){for(let i=0;i<n;i++)assert(moveObject(run,'vehicle',dir,.5,spec).ok);}
function start(){assert(validateSpec(spec));const r=createRun(spec);r.selected='vehicle';movement(r,'forward',26);movement(r,'right',6);assert(completeGoal(r,spec).ok);return r;}
function snapshot(r){return JSON.stringify(r);}
test('forklift: confirm pickup, leave bay, reject attachment without mutation, return and carry',()=>{
 const r=start();movement(r,'back',4);const before=snapshot(r);assert.equal(completeGoal(r,spec).ok,false);assert.equal(snapshot(r),before);
 movement(r,'forward',4);assert.equal(completeGoal(r,spec).ok,true);assert.equal(r.cargo,'pallet');movement(r,'right',24);
 assert.equal(r.objects.pallet.x,7);assert.equal(r.objects.pallet.z,-5);assert.equal(r.objects.pallet.state,'carried');assert.equal(r.step,2);
});
test('forklift: storage confirmation does not authorize unloading outside the bay; delivered cargo does not follow parked vehicle',()=>{
 const r=start();assert(completeGoal(r,spec).ok);movement(r,'right',24);assert(completeGoal(r,spec).ok);movement(r,'back',4);
 const before=snapshot(r);assert.equal(completeGoal(r,spec).ok,false);assert.equal(snapshot(r),before);movement(r,'forward',4);
 assert(completeGoal(r,spec).ok);assert.equal(r.cargo,null);assert.deepEqual([r.objects.pallet.x,r.objects.pallet.y,r.objects.pallet.z],[7,0,-5]);assert(r.objects.pallet.placed);
 movement(r,'back',24);movement(r,'right',2);assert(completeGoal(r,spec).ok);assert(r.completed);assert.deepEqual([r.objects.pallet.x,r.objects.pallet.y,r.objects.pallet.z],[7,0,-5]);
 const fresh=createRun(spec);assert.equal(fresh.step,0);assert.equal(fresh.cargo,null);assert(!fresh.objects.pallet.placed);
});
test('forklift: missing or detached cargo never earns transfer credit',()=>{
 const r=start();r.objects.pallet.x+=4;assert(!completeGoal(r,spec).ok);assert.equal(r.step,1);r.objects.pallet.x-=4;assert(completeGoal(r,spec).ok);
 movement(r,'right',24);assert(completeGoal(r,spec).ok);r.cargo=null;assert(!completeGoal(r,spec).ok);assert.equal(r.step,3);
});
