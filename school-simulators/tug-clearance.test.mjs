import assert from 'node:assert/strict';
import test from 'node:test';
import { LABS } from '../axiom0-casino/floor/practice3d-specs.js';
import { createRun, moveObject, completeGoal } from '../axiom0-casino/floor/practice3d-core.js';

const spec = LABS.tugboat;

function move(run, direction, amount) {
  return moveObject(run, 'vehicle', direction, amount, spec);
}

function fixture(x, z, heading = 0) {
  const run = createRun(spec);
  run.selected = 'vehicle';
  Object.assign(run.objects.vehicle, { x, z, heading });
  return run;
}

test('bow near a buoy has less clearance than the beam', () => {
  const bow = fixture(-1, 6.1);
  assert.equal(move(bow, 'north', 0.4).ok, false);
  assert.equal(bow.objects.vehicle.z, 6.1);
  assert.equal(bow.distance, 0);
  assert.equal(bow.actions[0].boundary, 'Buoy');

  const beam = fixture(-2.8, 4);
  assert.equal(move(beam, 'right', 0.45).ok, true);
  assert.equal(beam.collisions, 0);
});

test('bow sweep detects a buoy between clear translation or turn endpoints', () => {
  const translation = fixture(-4, 4);
  assert.equal(move(translation, 'right', 6).ok, false);
  assert.equal(translation.objects.vehicle.x, -4);
  const turn = fixture(-1, 5.75, -Math.PI / 2);
  assert.equal(move(turn, 'leftTurn', Math.PI).ok, false);
  assert.equal(turn.objects.vehicle.heading, -Math.PI / 2);
  assert.equal(turn.collisions, 1);
});

test('the rendered east and north quay faces reject hull penetration', () => {
  const east = fixture(9.6, 0);
  assert.equal(move(east, 'right', 0.2).ok, false);
  assert.equal(east.actions[0].boundary, 'East quay');
  const north = fixture(6, -9.3);
  assert.equal(move(north, 'north', 0.4).ok, false);
  assert.equal(north.actions[0].boundary, 'North quay');
});

test('subdivision catches contacts at varying phases and headings', () => {
  for (let i = 0; i < 60; i++) {
    const heading = 2 * Math.PI * i / 60;
    const run = fixture(-4 - (i % 7) / 10, 4, heading);
    assert.equal(move(run, 'right', 6.5).ok, false);
    assert.equal(run.collisions, 1);
  }
});

test('ordinary controls can complete all three checkpoints reproducibly', () => {
  function route() {
    const run = createRun(spec);
    run.selected = 'vehicle';
    const legs = [
      [['north',13],['right',6]],
      [['north',9],['right',16]],
      [['right',6],['north',9]],
    ];
    for (const leg of legs) {
      for (const [direction,count] of leg) {
        for (let i = 0; i < count; i++) assert.equal(move(run,direction,0.54).ok,true);
      }
      if(run.step===2)for(let i=0;i<10;i++)assert.equal(move(run,"leftTurn",.16).ok,true);
      assert.equal(completeGoal(run,spec).ok,true);
    }
    return run;
  }
  const run = route();
  assert.equal(run.completed,true);
  assert.equal(run.collisions,0);
  assert.deepEqual(route(),run);
});

test('invalid amounts do not mutate harbor state or award credit', () => {
  for (const amount of [Infinity, NaN, -1, 37]) {
    const run = fixture(-8,8);
    const before = structuredClone(run);
    assert.equal(move(run,'north',amount).ok,false);
    assert.deepEqual(run,before);
    assert.equal(completeGoal(run,spec).ok,false);
  }
});

test('cruise/cargo and riverboat retain the existing movement contract', () => {
  for (const id of ['maritime-duo','riverboat']) {
    const lab = LABS[id];
    const run = createRun(lab);
    const boat = run.objects.vehicle;
    assert.equal(moveObject(run,'vehicle','leftTurn',0.16,lab).ok,true);
    assert.equal(boat.heading,0.16);
    assert.equal(moveObject(run,'vehicle','forward',0.54,lab).ok,true);
    assert.ok(Math.abs(run.distance-0.54) < 1e-9);
  }
});
