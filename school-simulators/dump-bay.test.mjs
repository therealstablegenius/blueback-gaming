import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const load = name => import('data:text/javascript;base64,' +
  readFileSync(new URL('../axiom0-casino/floor/'+name, import.meta.url)).toString('base64'));
const { LABS } = await load('practice3d-specs.js');
const { createRun, moveObject, completeGoal } = await load('practice3d-core.js');
const spec = LABS.dump;
const start = () => { const run = createRun(spec); run.selected = 'vehicle'; return run; };
function move(run, direction, n) {
  // Bounded UI-style steps, avoiding the known obstacle, not direct pose assignment.
  const step = .5;
  while(n > 1e-10) {
    const delta = Math.min(n, step);
    assert.equal(moveObject(run, 'vehicle', direction, delta, spec).ok, true);
    n -= delta;
  }
}
function accept(run, step) {
  assert.equal(completeGoal(run, spec).ok, true);
  assert.equal(run.step, step);
}
function blocked(run, feedback) {
  const before = structuredClone(run);
  const attempt = completeGoal(run, spec);
  assert.equal(attempt.ok, false);
  assert.match(attempt.note, feedback);
  assert.deepEqual(run, before, 'An off-bay attempt must not update progress, cargo, state or log');
}
function loadBay(run) {
  move(run, 'north', 14);
  move(run, 'right', 3);
  accept(run, 1);
}
function unloadBay(run) {
  move(run, 'right', 12);
  accept(run, 3);
}
test('load is refused if vehicle leaves the acknowledged model loading bay', () => {
  const run = start();
  loadBay(run);
  move(run, 'south', 3);
  blocked(run, /Loading bay/);
  assert.equal(run.cargo, null);
  move(run, 'north', 3);
  accept(run, 2);
  assert.equal(run.cargo, 'material');
  assert.equal(run.actions.at(-1).target, 'load');
});
test('unload is refused if vehicle leaves the acknowledged model unloading bay', () => {
  const run = start();
  loadBay(run);
  accept(run, 2);
  unloadBay(run);
  move(run, 'south', 3);
  blocked(run, /Unloading bay/);
  assert.equal(run.cargo, 'material');
  move(run, 'north', 3);
  accept(run, 4);
  assert.equal(run.cargo, null);
  assert.equal(run.actions.at(-1).target, 'unload');
});
test('bay tolerance includes radius 1.5 model units and rejects greater distance', () => {
  const run = start();
  loadBay(run);
  move(run, 'north', 1.5001);
  blocked(run, /Loading bay/);
  move(run, 'south', .0001);
  accept(run, 2);
});
test('the bounded five-action model workflow replays exactly, with detached cargo remaining stationary', () => {
  function replay() {
    const run = start();
    loadBay(run);
    accept(run, 2);
    unloadBay(run);
    accept(run, 4);
    const unloaded = structuredClone(run.objects.material);
    move(run, 'south', 14);
    move(run, 'right', 1);
    accept(run, 5);
    assert.ok(run.completed);
    assert.deepEqual(run.objects.material, unloaded);
    assert.ok(!run.cargo);
    return run;
  }
  assert.deepEqual(replay(), replay());
});
