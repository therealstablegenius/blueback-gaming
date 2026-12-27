import test from 'node:test';
import assert from 'node:assert/strict';
import {LABS} from '../axiom0-casino/floor/practice3d-specs.js';
import {createRun,validateSpec} from '../axiom0-casino/floor/practice3d-core.js';
import {FORK,makeLiftExercise,moveLift,performLift} from '../axiom0-casino/floor/practice3d-forklift.js';

const spec=makeLiftExercise(LABS.forklift);
function start(){
 const run=createRun(spec);
 run.selected='vehicle';
 run.objects.vehicle.forkHeight=FORK.floor;
 return run;
}
function move(run,direction,count,step=.54){
 for(let i=0;i<count;i++)assert(moveLift(run,direction,step,spec).ok,direction);
}
function pickup(run){move(run,'forward',21);assert(performLift(run,spec).ok);}
test('whole transfer and park through controls with deterministic replay',()=>{
 assert(validateSpec(spec));
 const outcomes=[];
 for(let attempt=0;attempt<3;attempt++){
  const run=start();
  pickup(run);
  move(run,'up',3);move(run,'back',6);move(run,'rightTurn',10);move(run,'forward',22);
  move(run,'leftTurn',10);move(run,'forward',7);
  assert(!performLift(run,spec).ok);
  move(run,'down',3);
  assert(performLift(run,spec).ok);
  const pallet={...run.objects.pallet};
  assert.equal(pallet.y,0);
  assert(Math.hypot(pallet.x-7,pallet.z+5)<FORK.tolerance);
  move(run,'back',19);
  assert(performLift(run,spec).ok);
  assert(run.completed);
  assert.deepEqual(run.objects.pallet,pallet);
  outcomes.push(run);
 }
 assert.deepEqual(outcomes[0],outcomes[1]);assert.deepEqual(outcomes[1],outcomes[2]);
});
test('wrong alignment, runner angle and premature action award no progress',()=>{
 const run=start();
 assert(!performLift(run,spec).ok);
 move(run,'forward',21);move(run,'leftTurn',2);
 assert(!performLift(run,spec).ok);
 assert.equal(run.step,0);
 assert.equal(run.cargo,null);
});
test('carriage bounds and load travel interlock',()=>{
 const run=start();pickup(run);
 const startZ=run.objects.vehicle.z;
 assert(!moveLift(run,'back',.54,spec).ok);
 assert.equal(run.objects.vehicle.z,startZ);
 move(run,'up',10);assert.equal(run.objects.vehicle.forkHeight,FORK.ceiling);
 assert(!moveLift(run,'leftTurn',.16,spec).ok);
 assert(!moveLift(run,'forward',NaN,spec).ok);
 move(run,'down',10);assert.equal(run.objects.vehicle.forkHeight,FORK.floor);
 assert.equal(run.objects.pallet.y,0);
});
