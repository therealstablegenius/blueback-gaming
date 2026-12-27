// Model-space constraints for the fictional warehouse exercise.
import {clamp, moveObject, completeGoal} from './practice3d-core.js';

export const FORK = Object.freeze({reach: 1.38, floor: .18, ceiling: 1.12, carryMin: .50, carryMax: .85, tolerance: .42});

export function makeLiftExercise(base) {
 const [, attach, , release, park] = base.goals;
 return {
  ...base,
  title: 'Forklift pallet transfer',
  brief: 'Align the tines with the pallet, raise the carriage, then lower the load in the marked storage bay.',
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

export function moveLift(run, direction, amount, spec) {
 const vehicle = run.objects.vehicle;
 if (run.completed || run.selected !== 'vehicle') return blocked('Select the forklift.');
 if (!Number.isFinite(amount) || amount <= 0) return blocked('Invalid control input.');
 if (direction === 'up' || direction === 'down') {
  const change = Math.min(amount, .54) * .32 * (direction === 'up' ? 1 : -1);
  vehicle.forkHeight = clamp(vehicle.forkHeight + change, FORK.floor, FORK.ceiling);
  followForks(run, vehicle);
  return {ok: true, note: 'Carriage height updated.'};
 }
 if (!['forward','back','leftTurn','rightTurn'].includes(direction)) return blocked('Use forward, reverse and turn controls.');
 if (run.cargo && (vehicle.forkHeight < FORK.carryMin || vehicle.forkHeight > FORK.carryMax)) {
  return blocked('Move the carriage into the marked simulated travel band.');
 }
 const limit = direction.endsWith('Turn') ? .16 : .54;
 const result = moveObject(run, vehicle.id, direction, Math.min(amount, limit), spec);
 if (result.ok) followForks(run, vehicle);
 return result;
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
  run.cargo = target.id;
  followForks(run, vehicle);
 } else {
  if (run.cargo !== goal.cargo) return blocked('Pick up a pallet first.');
  followForks(run, vehicle);
  run.objects[run.cargo].y = 0;
  run.cargo = null;
  target.state = 'complete';
 }
 return completeGoal(run, spec);
}
