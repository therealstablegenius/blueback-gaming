// Model-space constraints for the fictional warehouse exercise.
import {clamp, completeGoal} from './practice3d-core.js';
import {fixedFixtures,sweepLift} from './forklift-sweep-core.js';

export const FORK = Object.freeze({reach: 1.38, floor: .18, ceiling: 1.12, carryMin: .50, carryMax: .85, tolerance: .42});

export function makeLiftExercise(base) {
 const [, attach, , release, park] = base.goals;
 return {
  ...base,
  title: 'Forklift pallet transfer',
  brief: 'Align the tines with the pallet, raise the carriage, avoid the barrier and rack, then lower the load in the marked storage bay.',
  objects: base.objects.map(object => object.id === 'vehicle' ? {...object, liftMast: true, x: -5} : object),
  goals: [
   {...attach, operation: 'engageLift', description: 'Align the forks and pick up the pallet'},
   {...release, operation: 'depositLift', target: 'drop', description: 'Carry the pallet to storage and lower it into the bay'},
   park
  ]
 };
}

export function forkPosition(vehicle) {
 return {
  x: vehicle.x - Math.sin(vehicle.heading) * FORK.reach,
  z: vehicle.z - Math.cos(vehicle.heading) * FORK.reach
 };
}

function followForks(run, vehicle) {
 if (!run.cargo) return;
 Object.assign(run.objects[run.cargo], forkPosition(vehicle), {
  y: vehicle.forkHeight - FORK.floor, heading: vehicle.heading
 });
}

const blocked = note => ({ok: false, note});

function vehiclePose(vehicle) {return {x:vehicle.x,z:vehicle.z,heading:vehicle.heading,height:vehicle.forkHeight-FORK.floor};}
function blockSweep(run,result) {
 run.clearance=result;
 if (result.state==='CONTACT') run.collisions++;
 else run.clearanceUnresolved=(run.clearanceUnresolved||0)+1;
 const note=(result.state==='CONTACT'?'Contact: ':'Clearance unresolved: ')+(result.partLabel||'geometry')+' / '+(result.fixtureLabel||'fixture')+'. Previous pose held.';
 run.actions.push({step:run.step,type:result.state==='CONTACT'?'contact':'clearance-unresolved',note,id:'vehicle',part:result.part,fixture:result.fixture});
 if(run.actions.length>1000)run.actions.shift();
 return {ok:false,note};
}
export function moveLift(run, direction, amount, spec) {
 const vehicle = run.objects.vehicle;
 if (run.completed || run.selected !== 'vehicle') return blocked('Select the forklift.');
 if (!Number.isFinite(amount) || amount <= 0) return blocked('Invalid control input.');
 const vertical=direction==='up'||direction==='down';
 if(!vertical&&!['forward','back','leftTurn','rightTurn'].includes(direction))return blocked('Use forward, reverse and turn controls.');
 if(!vertical&&run.cargo&&(vehicle.forkHeight<FORK.carryMin||vehicle.forkHeight>FORK.carryMax))return blocked('Move the carriage into the marked simulated travel band.');
 const next={...vehicle};
 if(vertical)next.forkHeight=clamp(vehicle.forkHeight+Math.min(amount,.54)*.32*(direction==='up'?1:-1),FORK.floor,FORK.ceiling);
 else if(direction.endsWith('Turn')){
  next.heading=vehicle.heading+Math.min(amount,.16)*(direction==='leftTurn'?1:-1);
 }else{
  const step=Math.min(amount,.54)*(direction==='forward'?1:-1);
  next.x=clamp(vehicle.x-Math.sin(vehicle.heading)*step,-12,12);
  next.z=clamp(vehicle.z-Math.cos(vehicle.heading)*step,-12,12);
 }
 const result=sweepLift(vehiclePose(vehicle),vehiclePose(next),!!run.cargo,fixedFixtures(run.objects));
 if(result.state!=='CLEAR')return blockSweep(run,result);
 const distance=Math.hypot(next.x-vehicle.x,next.z-vehicle.z);
 Object.assign(vehicle,next);run.distance+=distance;run.clearance=null;followForks(run,vehicle);
 return {ok:true,note:vertical?'Carriage height updated.':distance?'Moved '+vehicle.label:'Heading or boundary updated.'};
}

export function performLift(run, spec) {
 const vehicle = run.objects.vehicle;
 if (run.completed || run.selected !== 'vehicle') return completeGoal(run, spec);
 const goal = spec.goals[run.step];
 const pickingUp = goal.operation === 'engageLift';
 if (!pickingUp && goal.operation !== 'depositLift') return completeGoal(run, spec);
 if (Math.abs(vehicle.forkHeight - FORK.floor) > .025) return blocked('Lower the carriage to the pickup and deposit line.');
 const fork = forkPosition(vehicle);
 const target = run.objects[pickingUp ? goal.cargo : 'drop'];
 if (Math.hypot(fork.x - target.x, fork.z - target.z) > FORK.tolerance) {
  return blocked(pickingUp ? 'Align the fork tips with the pallet center.' : 'Align the pallet with the storage bay center.');
 }
 if (pickingUp) {
  if (Math.abs(Math.sin(vehicle.heading - target.heading)) > .22) return blocked('Line the tines up with the pallet runners.');
  const p=vehiclePose(vehicle),check=sweepLift(p,p,true,fixedFixtures(run.objects));
  if(check.state!=='CLEAR')return blockSweep(run,check);
  run.cargo = target.id;run.clearance=null;
  followForks(run, vehicle);
 } else {
  if (run.cargo !== goal.cargo) return blocked('Pick up a pallet first.');
  followForks(run, vehicle);
  run.objects[run.cargo].y = 0;
  run.cargo = null;run.clearance=null;
  target.state = 'complete';
 }
 return completeGoal(run, spec);
}
