import test from 'node:test';
import assert from 'node:assert/strict';
import {LABS} from '../axiom0-casino/floor/practice3d-specs.js';
import {createRun,moveObject,completeGoal} from '../axiom0-casino/floor/practice3d-core.js';

function exercise(id){
 const spec=LABS[id],r=createRun(spec);
 r.selected='vehicle';
 const move=(dir,n=1)=>{for(let i=0;i<n;i++)assert(moveObject(r,'vehicle',dir,.5,spec).ok);};
 assert(!completeGoal(r,spec).ok);
 move('right',6);move('north',id==='forklift'?26:28);
 assert(completeGoal(r,spec).ok);
 move('leftTurn');
 const cargo=id==='forklift'?'pallet':'material',o=r.objects.vehicle,c=r.objects[cargo];
 assert(completeGoal(r,spec).ok);assert.equal(r.cargo,cargo);
 assert.equal(c.heading,o.heading,'cargo heading when attached');
 move('leftTurn');assert.equal(c.heading,o.heading,'cargo heading on stationary left turn');
 move('rightTurn');assert.equal(c.heading,o.heading,'cargo heading on stationary right turn');
 move('right',24);assert.equal(c.heading,o.heading);assert.equal(c.x,o.x);assert.equal(c.z,o.z);
 assert(completeGoal(r,spec).ok);assert(completeGoal(r,spec).ok);assert.equal(r.cargo,null);
 const detached={...c};
 move('leftTurn');
 move('south',id==='forklift'?24:28);
 assert(completeGoal(r,spec).ok);assert(r.completed);assert.deepEqual(c,detached);
 assert.equal(r.collisions,0);assert.equal(r.actions.length,5);
 return r;
}
for(const id of ['forklift','dump'])test(id+' cargo follows attachment and stationary turn; release is stable; deterministic replay',()=>{
 assert.deepEqual(exercise(id),exercise(id));
});

test('forklift obstacle contact remains blocked with unchanged position and no credit',()=>{
 const spec=LABS.forklift,r=createRun(spec);r.selected='vehicle';
 for(let i=0;i<16;i++)assert(moveObject(r,'vehicle','right',.5,spec).ok);
 for(let i=0;i<7;i++)assert(moveObject(r,'vehicle','north',.5,spec).ok);
 const position={...r.objects.vehicle},distance=r.distance;
 assert.equal(moveObject(r,'vehicle','north',.5,spec).ok,false);
 assert.deepEqual(r.objects.vehicle,position);assert.equal(r.distance,distance);assert.equal(r.collisions,1);
 assert.equal(completeGoal(r,spec).ok,false);assert.equal(r.step,0);
});
