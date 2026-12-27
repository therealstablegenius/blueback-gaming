// Simulation Standards cycle 2026-12-26 (14th) — sensors adoption
// (charter §4). Queue item 2: the first sim instrument view through
// simkit-sensors.js. The module has been standalone since the 3rd cycle;
// now the extended flight core's run path derives s.readings from ground
// truth through a sensor bank (opt-in via env.sensors: true = the stated
// default bank in simkit-dynamics.js, object = per-channel specs).
// Charter §4's OSI separation rule is the point of the adoption, and the
// battery proves it two ways: readings differ from truth by exactly the
// stated model, and the ground-truth trajectory is BIT-IDENTICAL with
// sensors on and off — the instrument view cannot steer the machine.
// Adoption is opt-in so every prior replay hash survives; the battery
// pins the 8th cycle's density-on hash as the no-sensors baseline.
// Classroom model only: channel parameters are stated scenario numbers,
// not measurements of any real sensor (no EMVA/PBRT claim).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dyn from './simkit-dynamics.js';
import * as replay from './simkit-replay.js';

const DT = 1 / 60;
const flightLog = (n = 600) => Array.from({ length: n }, (_, i) => ({ power: i < 120 ? 0.4 : 0, pitch: Math.sin(i / 50) * 0.4, roll: Math.cos(i / 70) * 0.3, rudder: 0 }));
const DENSITY_ON_HASH = '49167eb8'; // 8th cycle: density-on flight replay, cycles 8-13

test('opt-in only: no env.sensors -> no readings field, no bank, prior density-on hash unchanged', () => {
  const args = { start: () => dyn.flightStartEx({ seed: 7, windDir: Math.PI / 2, windSpeed: 10, gust: 0.6 }), step: dyn.flightStepEx, inputLog: flightLog(), dt: DT };
  const r = replay.replay(args);
  assert.equal('readings' in r.state, false);
  assert.equal(dyn.flightSensorBankOf(r.state), null);
  assert.equal(r.hash, DENSITY_ON_HASH);
});

test('zero-model adoption: readings equal ground truth exactly, every step', () => {
  const s = dyn.flightStartEx({ seed: 3, sensors: { speed: {}, y: {}, vertical: {} } });
  assert.equal(s.readings, null); // no reading issued before the first step
  for (let i = 0; i < 300; i++) {
    dyn.flightStepEx(s, { pitch: Math.sin(i / 50) * 0.3 }, DT);
    assert.deepEqual(s.readings, { speed: s.speed, y: s.y, vertical: s.vertical }, `step ${i}`);
  }
});

test('stated default model: flightSensorSpec is the model of record and the bank carries it frozen', () => {
  const spec = dyn.flightSensorSpec(7);
  assert.equal(spec.speed.bias, 0.2); assert.equal(spec.speed.sigma, 0.3); assert.equal(spec.speed.quantize, 0.1);
  assert.equal(spec.y.sigma, 1.5); assert.equal(spec.y.latencySteps, 2);
  assert.equal(spec.vertical.sigma, 0.15); assert.equal(spec.vertical.latencySteps, 1);
  const s = dyn.flightStartEx({ seed: 7, sensors: true });
  const bank = dyn.flightSensorBankOf(s);
  assert.ok(bank, 'sensors:true must build the bank at start');
  assert.equal(bank.channels.y.model.latencySteps, 2);
  assert.equal(bank.channels.speed.model.seed, spec.speed.seed);
  assert.ok(Object.isFrozen(bank.channels.speed.model));
  // the bank handle is runtime-only: the canonical hash never sees it
  assert.equal(Object.keys(s).includes('_sensorBank'), false);
});

test('latency in the run path: altitude reading at step t is the truth from exactly 2 steps earlier', () => {
  const s = dyn.flightStartEx({ seed: 1, sensors: { y: { latencySteps: 2 } } });
  const truthY = [];
  const seen = [];
  for (let i = 0; i < 120; i++) {
    dyn.flightStepEx(s, { pitch: 0.2 }, DT);
    truthY.push(s.y); seen.push(s.readings.y);
  }
  assert.equal(seen[0], null); assert.equal(seen[1], null); // warmup: nothing old enough to report
  for (let i = 2; i < 120; i++) assert.equal(seen[i], truthY[i - 2], `step ${i}`);
  assert.equal(s.readings.speed, s.speed); // fields with no channel pass through untouched (the bank's stated rule, 3rd cycle) — they are not sensor data
  assert.equal(s.readings.vertical, s.vertical);
});

test('separation: sensors-on ground truth is bit-identical to sensors-off (instruments cannot steer)', (t) => {
  const strip = (st) => { const c = JSON.parse(JSON.stringify(st)); delete c.readings; delete c.env.sensors; return replay.stateHash(c); };
  const off = replay.replay({ start: () => dyn.flightStartEx({ seed: 7, windDir: Math.PI / 2, windSpeed: 10, gust: 0.6 }), step: dyn.flightStepEx, inputLog: flightLog(), dt: DT });
  const on = replay.replay({ start: () => dyn.flightStartEx({ seed: 7, windDir: Math.PI / 2, windSpeed: 10, gust: 0.6, sensors: true }), step: dyn.flightStepEx, inputLog: flightLog(), dt: DT });
  t.diagnostic(`ground-truth hash off ${strip(off.state)} vs on ${strip(on.state)} (full on-hash ${on.hash})`);
  assert.equal(strip(on.state), strip(off.state));
  assert.equal(strip(off.state), DENSITY_ON_HASH);
  assert.notEqual(on.hash, off.hash, 'the readings themselves are state and must hash in');
});

test('readings differ from truth by the stated model: biased airspeed sits above truth, quantized to its grid', () => {
  const s = dyn.flightStartEx({ seed: 7, sensors: true });
  let checked = 0, above = 0;
  for (let i = 0; i < 600 && !s.stopped; i++) {
    dyn.flightStepEx(s, { pitch: Math.sin(i / 50) * 0.3 }, DT);
    if (s.readings && s.readings.speed !== null) {
      checked++;
      // bias +0.2 with sigma 0.3: the mean offset over the run is the bias
      if (s.readings.speed > s.speed) above++;
      assert.ok(Math.abs(s.readings.speed / 0.1 - Math.round(s.readings.speed / 0.1)) < 1e-9, 'airspeed reading off its 0.1 grid');
    }
  }
  assert.ok(checked > 500, `only ${checked} readings`);
  assert.ok(above / checked > 0.6, `biased channel above truth only ${(100 * above / checked).toFixed(0)}% of steps`);
});

test('dropout in the run path: a p=1 hold channel never fabricates an altitude', () => {
  const s = dyn.flightStartEx({ seed: 1, sensors: { y: { dropout: 1, seed: 5 } } });
  for (let i = 0; i < 60; i++) {
    dyn.flightStepEx(s, { pitch: 0.2 }, DT);
    assert.equal(s.readings.y, null, `step ${i}: dropped with no last good must be null`);
    assert.ok(s.y > 100, 'ground truth keeps flying while the instrument is dark');
  }
  assert.equal(dyn.flightSensorBankOf(s).channels.y.drops, 60);
});

test('determinism after adoption: sensors-on replay hash identical x3, seed-sensitive', (t) => {
  const args = (seed) => ({ start: () => dyn.flightStartEx({ seed, windDir: Math.PI / 2, windSpeed: 10, gust: 0.6, sensors: true }), step: dyn.flightStepEx, inputLog: flightLog(), dt: DT });
  const v = replay.verifyDeterminism(args(7), 3);
  t.diagnostic(`sensors-on flight hash ${v.hashes[0]} x3, ms ${v.ms.join('/')}`);
  assert.equal(v.deterministic, true, JSON.stringify(v.hashes));
  assert.notEqual(replay.replay(args(8)).hash, v.hashes[0], 'a different seed must give a different reading stream');
});

test('timing budget: 600 sensor-coupled flight steps under 50 ms', () => {
  const r = replay.replay({ start: () => dyn.flightStartEx({ seed: 7, windSpeed: 10, sensors: true }), step: dyn.flightStepEx, inputLog: flightLog(), dt: DT });
  assert.equal(r.steps, 600);
  assert.ok(r.ms < 50, `replay took ${r.ms.toFixed(2)} ms`);
});
