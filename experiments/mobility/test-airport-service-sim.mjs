import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createAirportServiceSim} from './airport-service-sim.mjs';

const origin = {x: 20, y: 200, z: -40};
const sim = createAirportServiceSim({origin, headingRadians: Math.PI / 2, grade: 0.02});
const boundaries = [0, 12, 42, 51, 61, 67];
const names = ['TAXI_TO_FUEL', 'FUELING', 'TAXI_TO_PARK', 'PARKED', 'TAXI_TO_HANGAR', 'HANGARED'];

test('fictional ground service advances through taxi, fuel, parking and a stable hangar state', () => {
  assert.equal(sim.completionSeconds, 67);
  for (const [index, time] of boundaries.entries()) {
    const state = sim.sample(time);
    assert.equal(state.phase, names[index]);
    assert.equal(state.source, 'SIM');
    assert.equal(state.speedMps, 0);
  }
  assert.deepEqual(sim.sample(67), sim.sample(3600));
});

test('service updates fictional fuel only while stopped at the fuel stand', () => {
  const before = sim.sample(12);
  const mid = sim.sample(27);
  assert.equal(before.fuelFraction, 0.25);
  assert.equal(mid.fuelFraction, 0.625);
  assert.equal(sim.sample(42).fuelFraction, 1);
  assert.equal(sim.sample(67).fuelFraction, 1);
  for (const field of ['x', 'y', 'z', 'speedMps']) {
    assert.equal(mid[field], before[field]);
  }
});

test('phase boundaries preserve position, stop smoothly and follow pavement grade', () => {
  for (const time of boundaries.slice(1)) {
    const left = sim.sample(time - 1e-5);
    const right = sim.sample(time + 1e-5);
    assert.ok(Math.hypot(left.x - right.x, left.y - right.y, left.z - right.z) < 1e-8);
    assert.ok(Math.max(left.speedMps, right.speedMps) < 1e-4);
  }
  for (let time = 0; time <= 67; time += 0.125) {
    const state = sim.sample(time);
    assert.ok(state.speedMps >= 0 && state.speedMps <= 4);
    assert.ok(Math.abs(state.y - origin.y - 0.02 * (state.x - origin.x)) < 1e-10);
    assert.ok(Math.abs(state.z - origin.z) < 1e-10);
  }
});

test('replay is independent of sample history and mutable caller objects', () => {
  const start = {...origin};
  const replay = createAirportServiceSim({origin: start, headingRadians: Math.PI / 2, grade: 0.02});
  start.x = -400;
  const timestamps = [66.9, 0, 12, 38.7, 16, 66.9, 67, 51];
  assert.deepEqual(timestamps.map(replay.sample), timestamps.map(sim.sample));
  const northbound = createAirportServiceSim({origin, headingRadians: 0});
  assert.equal(northbound.sample(12).x, origin.x);
  assert.equal(northbound.sample(12).z, origin.z - 32);
});

test('invalid time or geometry fails before a sample can be rendered', () => {
  for (const time of [-1, Infinity, NaN, '12']) {
    assert.throws(() => sim.sample(time), RangeError);
  }
  for (const options of [
    {origin: null, headingRadians: 0},
    {origin: {...origin, y: Infinity}, headingRadians: 0},
    {origin, headingRadians: NaN},
    {origin, headingRadians: 0, grade: 0.051},
  ]) {
    assert.throws(() => createAirportServiceSim(options), RangeError);
  }
});

test('existing observed aircraft buffer rejects simulated service samples', async () => {
  const core = await readFile(new URL('../../axiom0-casino/floor/kmkc-air-core.js', import.meta.url));
  const {ObservedAirBuffer} = await import('data:text/javascript;base64,' + core.toString('base64'));
  const observed = new ObservedAirBuffer();
  const now = 10_000;
  const fixture = {id: 'fixture', lat: 39, lon: -94, alt_msl_m: 230, heading_deg: 10, ts_ms: now};
  observed.ingest({source: 'OBSERVED', state: 'AVAILABLE', tracks: [
    {...fixture, source: 'OBSERVED'},
    {...fixture, id: 'synthetic-service', ...sim.sample(27)},
  ]}, now);
  assert.deepEqual(observed.positions(now).map(track => track.id), ['fixture']);
  observed.ingest({source: 'SIM', state: 'AVAILABLE', tracks: [{...fixture, source: 'OBSERVED'}]}, now);
  assert.deepEqual(observed.positions(now), []);
  assert.equal(sim.sample(27).phase, 'FUELING');
});


test('fictional wheel contacts stay on the sloped surface across headings and phases', () => {
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const difference = (a, b) => ({x: a.x - b.x, y: a.y - b.y, z: a.z - b.z});
  for (const grade of [-0.05, 0, 0.05]) {
    for (const headingRadians of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2, 0.61]) {
      const fixture = createAirportServiceSim({origin, headingRadians, grade});
      const up = 1 / Math.hypot(1, grade);
      const normal = {x: -grade * up * Math.sin(headingRadians), y: up,
        z: grade * up * Math.cos(headingRadians)};
      for (const time of [0, 8, ...boundaries.slice(1), 90]) {
        const state = fixture.sample(time);
        assert.ok(Math.abs(Math.tan(state.pitchRadians) - grade) < 1e-14);
        assert.deepEqual(state.wheels.map(wheel => wheel.name), ['nose', 'left-main', 'right-main']);
        for (const wheel of state.wheels) {
          assert.ok(Math.abs(dot(difference(wheel.contact, origin), normal)) < 1e-11);
          const offset = difference(wheel.center, wheel.contact);
          assert.ok(Math.abs(dot(offset, normal) - wheel.radius) < 1e-11);
          assert.ok(Math.abs(Math.hypot(offset.x, offset.y, offset.z) - wheel.radius) < 1e-11);
        }
        const [, left, right] = state.wheels;
        const track = difference(right.contact, left.contact);
        assert.ok(Math.abs(Math.hypot(track.x, track.y, track.z) - 2.3) < 1e-11);
      }
    }
  }
});

test('wheel roll uses distance along the grade and stays fixed at each stop', () => {
  const angle = (t, i) => sim.sample(t).wheels[i].rollRadians;
  for (const [index, wheel] of sim.sample(12).wheels.entries()) {
    assert.equal(angle(0, index), 0);
    assert.ok(angle(8, index) > 0 && angle(8, index) < angle(12, index));
    assert.ok(Math.abs(angle(12, index) * wheel.radius - 32 * Math.hypot(1, 0.02)) < 1e-11);
    assert.equal(angle(12, index), angle(42, index));
    assert.equal(angle(51, index), angle(61, index));
    assert.equal(angle(67, index), angle(3600, index));
  }
  const reference = sim.sample(22);
  const changed = sim.sample(22);
  changed.wheels[0].contact.y -= 100;
  assert.deepEqual(sim.sample(22), reference);
});

test('compound apron slope preserves ground contact and rigid wheel track', () => {
  const delta = (a, b) => [a.x - b.x, a.y - b.y, a.z - b.z];
  const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
  for (const [grade, crossfall] of [[0, .04], [.03, .04], [-.03, -.04], [.03, -.04]]) {
    for (const headingRadians of [0, Math.PI / 2, Math.PI, -Math.PI / 2, .61]) {
      const fixture = createAirportServiceSim({origin, headingRadians, grade, crossfall});
      const east = Math.sin(headingRadians);
      const south = -Math.cos(headingRadians);
      const travel = [east, grade, south];
      const normal = [-grade * east + crossfall * south, 1, -grade * south - crossfall * east];
      for (const time of [0, 8, ...boundaries.slice(1), 90]) {
        const state = fixture.sample(time);
        assert.equal(state.source, 'SIM');
        assert.equal(Math.sign(state.bankRadians), Math.sign(crossfall));
        assert.ok(Math.abs(state.bankRadians) < .05);
        const [, left, right] = state.wheels;
        const track = delta(right.contact, left.contact);
        assert.ok(Math.abs(Math.hypot(...track) - 2.3) < 1e-11);
        assert.ok(Math.abs(dot(track, travel)) < 1e-11);
        assert.equal(Math.sign(track[1]), Math.sign(crossfall));
        for (const wheel of state.wheels) {
          assert.ok(Math.abs(dot(delta(wheel.contact, origin), normal)) < 1e-11);
          const unitNormal = normal.map(value => value / Math.hypot(...normal));
          const offset = delta(wheel.center, wheel.contact);
          offset.forEach((value, i) => assert.ok(Math.abs(value - unitNormal[i] * wheel.radius) < 1e-11));
        }
      }
    }
  }
});

test('crossfall affects only ground pose and supports exact zero-slope replay', () => {
  const options = {origin, headingRadians: .61, grade: .03};
  const crowned = createAirportServiceSim({...options, crossfall: -.04});
  const flat = createAirportServiceSim(options);
  const zero = createAirportServiceSim({...options, crossfall: 0});
  const repeat = createAirportServiceSim({...options, crossfall: -.04});
  const travelState = ({wheels, bankRadians, ...state}) => state;
  for (const time of [61, 8, 12, 67, 29, 0, 8]) {
    assert.deepEqual(flat.sample(time), zero.sample(time));
    const state = crowned.sample(time);
    assert.deepEqual(state, repeat.sample(time));
    assert.deepEqual(travelState(state), travelState(flat.sample(time)));
    assert.deepEqual(state.wheels.map(wheel => wheel.rollRadians),
      flat.sample(time).wheels.map(wheel => wheel.rollRadians));
  }
  assert.equal(flat.sample(8).bankRadians, 0);
  for (const crossfall of [NaN, Infinity, '0.04', .051, .041]) {
    assert.throws(() => createAirportServiceSim({...options, crossfall}), RangeError);
  }
});
