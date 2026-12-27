// Simulation Standards cycle — kernel execution / VV&A.
// Aerospace-grade spec Grade 1 requires: same input log -> same state hash,
// proven by test. Before this cycle flightStartEx seeded gustPhase from
// Math.random(), so no extended-flight run could ever replay identically.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dyn from './simkit-dynamics.js';
import * as replay from './simkit-replay.js';

const DT = 1 / 60;
const flightLog = (n = 600) => Array.from({ length: n }, (_, i) => ({ power: i < 120 ? 0.4 : 0, pitch: Math.sin(i / 50) * 0.4, roll: Math.cos(i / 70) * 0.3, rudder: 0 }));
const yardLog = (n = 240) => Array.from({ length: n }, (_, i) => ({ throttle: i < 180 ? 0.6 : 0, steer: Math.sin(i / 40) * 0.5, brake: i >= 200 }));

test('seeded PRNG: same seed same stream, different seed different stream', () => {
  const a = replay.seededRandom(42), b = replay.seededRandom(42), c = replay.seededRandom(43);
  const sa = Array.from({ length: 8 }, () => a()), sb = Array.from({ length: 8 }, () => b()), sc = Array.from({ length: 8 }, () => c());
  assert.deepEqual(sa, sb); assert.notDeepEqual(sa, sc);
  assert.ok(sa.every(v => v >= 0 && v < 1));
});

test('flightStartEx is deterministic: no Math.random start state', () => {
  const s1 = dyn.flightStartEx({ seed: 7, windSpeed: 10, gust: 0.6 });
  const s2 = dyn.flightStartEx({ seed: 7, windSpeed: 10, gust: 0.6 });
  assert.equal(s1.gustPhase, s2.gustPhase);
  assert.equal(replay.stateHash(s1), replay.stateHash(s2));
  const s3 = dyn.flightStartEx({ seed: 8, windSpeed: 10, gust: 0.6 });
  assert.notEqual(s1.gustPhase, s3.gustPhase);
  // default (no seed) is also deterministic
  assert.equal(dyn.flightStartEx({}).gustPhase, dyn.flightStartEx({}).gustPhase);
});

test('replay: same flight input log -> same state hash (600 steps)', () => {
  const args = { start: () => dyn.flightStartEx({ seed: 7, windDir: Math.PI / 2, windSpeed: 10, gust: 0.6 }), step: dyn.flightStepEx, inputLog: flightLog(), dt: DT };
  const v = replay.verifyDeterminism(args, 3);
  assert.equal(v.deterministic, true, JSON.stringify(v.hashes));
  assert.equal(v.steps, 600);
});

test('replay: same yard input log -> same state hash (240 steps)', () => {
  const args = { start: () => dyn.yardStartEx('single', { surface: 0.4, load: 0.5 }), step: (s, i, dt) => dyn.yardStepEx(s, i, dt, [{ x: 0, z: 30 }]), inputLog: yardLog(), dt: DT };
  const v = replay.verifyDeterminism(args, 3);
  assert.equal(v.deterministic, true, JSON.stringify(v.hashes));
  assert.equal(v.steps, 240);
});

test('hash sensitivity: one changed input changes the hash; quantum noise does not', () => {
  const base = { start: () => dyn.flightStartEx({ seed: 7 }), step: dyn.flightStepEx, inputLog: flightLog(120), dt: DT };
  const h1 = replay.replay(base).hash;
  const changed = flightLog(120); changed[60] = { ...changed[60], pitch: -0.9 };
  assert.notEqual(replay.replay({ ...base, inputLog: changed }).hash, h1);
  const s = dyn.flightStartEx({ seed: 7 });
  assert.equal(replay.stateHash(s), replay.stateHash({ ...s, x: s.x + 1e-9 })); // below 1e-6 quantum
  assert.notEqual(replay.stateHash(s), replay.stateHash({ ...s, x: s.x + 1e-3 })); // above quantum
});

test('replay timing budget: 600-step flight replay under 50 ms', () => {
  const r = replay.replay({ start: () => dyn.flightStartEx({ seed: 7, windSpeed: 10 }), step: dyn.flightStepEx, inputLog: flightLog(), dt: DT });
  assert.equal(r.steps, 600);
  assert.ok(r.ms < 50, `replay took ${r.ms.toFixed(2)} ms`);
});
