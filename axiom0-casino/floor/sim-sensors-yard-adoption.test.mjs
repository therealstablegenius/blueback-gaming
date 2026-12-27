// Simulation Standards cycle 2026-12-26 (15th) — sensors adoption,
// second customer (charter §4). Queue item 3: the extended yard core's
// psi/temp gauges through simkit-sensors.js in its own run path, the
// same pattern the flight core adopted in the 14th cycle. Opt-in via
// env.sensors: true = the stated default bank in simkit-dynamics.js
// (yardSensorSpec), object = per-channel specs.
// The separation proof is the same as flight's: readings differ from
// truth by exactly the stated model, and the ground-truth trajectory
// is BIT-IDENTICAL with sensors on and off (stripped hash) — the
// gauges cannot steer the rig. Adoption is opt-in so every prior yard
// replay hash survives; the battery pins the sensors-off hash.
// Classroom model only: channel parameters are stated scenario
// numbers, not measurements of any real gauge (no EMVA/PBRT claim).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dyn from './simkit-dynamics.js';
import * as replay from './simkit-replay.js';

const DT = 1 / 60;
const yardLog = (n = 240) => Array.from({ length: n }, (_, i) => ({ throttle: i < 180 ? 0.6 : 0, steer: Math.sin(i / 40) * 0.5, brake: i >= 200 }));
const yardArgs = (extra = {}) => ({
  start: () => dyn.yardStartEx('single', { surface: 0.4, load: 0.5, ...extra }),
  step: (s, i, dt) => dyn.yardStepEx(s, i, dt, [{ x: 0, z: 30 }]),
  inputLog: yardLog(), dt: DT,
});
const strip = (st) => { const c = JSON.parse(JSON.stringify(st)); delete c.readings; if (c.env) delete c.env.sensors; return replay.stateHash(c); };

test('opt-in only: no env.sensors -> no readings field, no bank', () => {
  const r = replay.replay(yardArgs());
  assert.equal('readings' in r.state, false);
  assert.equal(dyn.yardSensorBankOf(r.state), null);
});

test('zero-model adoption: readings equal ground truth exactly, every step', () => {
  const s = dyn.yardStartEx('single', { sensors: { psi: {}, temp: {} } });
  assert.equal(s.readings, null); // no reading issued before the first step
  for (let i = 0; i < 240; i++) {
    dyn.yardStepEx(s, yardLog()[i], DT);
    assert.deepEqual(s.readings, { psi: s.psi, temp: s.temp }, `step ${i}`);
  }
});

test('stated default model: yardSensorSpec is the model of record and the bank carries it frozen', () => {
  const spec = dyn.yardSensorSpec(7);
  assert.equal(spec.psi.sigma, 0.8); assert.equal(spec.psi.quantize, 0.5); assert.equal(spec.psi.latencySteps ?? 0, 0);
  assert.equal(spec.temp.sigma, 2); assert.equal(spec.temp.quantize, 1); assert.equal(spec.temp.latencySteps, 2);
  const s = dyn.yardStartEx('single', { seed: 7, sensors: true });
  const bank = dyn.yardSensorBankOf(s);
  assert.ok(bank, 'sensors:true must build the bank at start');
  assert.equal(bank.channels.temp.model.latencySteps, 2);
  assert.equal(bank.channels.psi.model.seed, spec.psi.seed);
  assert.ok(Object.isFrozen(bank.channels.psi.model));
  assert.equal(Object.keys(s).includes('_yardSensorBank'), false);
});

test('latency in the run path: temp reading at step t is the truth from exactly 2 steps earlier (zero-noise channel)', () => {
  const s = dyn.yardStartEx('single', { sensors: { temp: { latencySteps: 2 } } });
  const truthTemp = [];
  const seen = [];
  for (let i = 0; i < 120; i++) {
    dyn.yardStepEx(s, { throttle: 0.6, brake: i > 60 }, DT);
    truthTemp.push(s.temp); seen.push(s.readings.temp);
  }
  assert.equal(seen[0], null); assert.equal(seen[1], null);
  for (let i = 2; i < 120; i++) assert.equal(seen[i], truthTemp[i - 2], `step ${i}`);
  assert.equal(s.readings.psi, s.psi); // no channel -> passthrough, not sensor data
});

test('separation: sensors-on ground truth is bit-identical to sensors-off (gauges cannot steer)', (t) => {
  const off = replay.replay(yardArgs({ seed: 7 }));
  const on = replay.replay(yardArgs({ seed: 7, sensors: true }));
  t.diagnostic(`yard ground-truth hash off ${strip(off.state)} vs on ${strip(on.state)} (full on-hash ${on.hash}, off-hash ${off.hash})`);
  assert.equal(strip(on.state), strip(off.state));
  assert.notEqual(on.hash, off.hash, 'the readings themselves are state and must hash in');
});

test('readings differ from truth by the stated model: psi reading sits on its 0.5 grid, temp on its 1-degree grid', () => {
  const s = dyn.yardStartEx('single', { seed: 7, sensors: true });
  let checked = 0;
  for (let i = 0; i < 240; i++) {
    dyn.yardStepEx(s, yardLog()[i], DT);
    if (s.readings && s.readings.psi !== null) {
      checked++;
      assert.ok(Math.abs(s.readings.psi / 0.5 - Math.round(s.readings.psi / 0.5)) < 1e-9, 'psi reading off its 0.5 grid');
    }
    if (s.readings && s.readings.temp !== null) {
      assert.ok(Math.abs(s.readings.temp - Math.round(s.readings.temp)) < 1e-9, 'temp reading off its 1-degree grid');
    }
  }
  assert.ok(checked > 200, `only ${checked} psi readings`);
});

test('dropout in the run path: a p=1 hold temp channel never fabricates a temperature', () => {
  const s = dyn.yardStartEx('single', { sensors: { temp: { dropout: 1, seed: 5 } } });
  for (let i = 0; i < 60; i++) {
    dyn.yardStepEx(s, { throttle: 0.6 }, DT);
    assert.equal(s.readings.temp, null, `step ${i}: dropped with no last good must be null`);
  }
  assert.equal(dyn.yardSensorBankOf(s).channels.temp.drops, 60);
});

test('determinism after adoption: sensors-on replay hash identical x3, seed-sensitive', (t) => {
  const v = replay.verifyDeterminism(yardArgs({ seed: 7, sensors: true }), 3);
  t.diagnostic(`sensors-on yard hash ${v.hashes[0]} x3, ms ${v.ms.join('/')}`);
  assert.equal(v.deterministic, true, JSON.stringify(v.hashes));
  assert.notEqual(replay.replay(yardArgs({ seed: 8, sensors: true })).hash, v.hashes[0]);
});

test('timing budget: 600 sensor-coupled yard steps under 50 ms', () => {
  const args = { ...yardArgs({ seed: 7, sensors: true }), inputLog: yardLog(600) };
  const r = replay.replay(args);
  assert.equal(r.steps, 600);
  assert.ok(r.ms < 50, `replay took ${r.ms.toFixed(2)} ms`);
});
