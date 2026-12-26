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
