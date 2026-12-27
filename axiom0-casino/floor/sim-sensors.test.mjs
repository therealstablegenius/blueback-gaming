// Simulation Standards cycle 2026-12-26 (3rd) — sensors (charter §4).
// Before this cycle SimKit had NO sensor model at all (audit: Sensors 0):
// any sim that showed an instrument read ground truth directly, which the
// charter's OSI design rule forbids. simkit-sensors.js is the stated model
// of record — reading = Q(scale*truth(t-L) + bias + N(0,sigma)), seeded
// dropout with hold-or-null — and this battery proves its numbers:
// passthrough exactness, exact step latency, bias/scale exactness,
// quantization bound, Gaussian statistics vs the stated sigma, dropout
// rate vs the stated p, hold-policy exactness, and replay determinism of
// a full reading stream (hash x3) including composition over flight state.
// Classroom model only: parameters are stated scenario numbers, not
// measurements of any real sensor (no EMVA/PBRT claim — charter §4).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sensors from './simkit-sensors.js';
import * as dyn from './simkit-dynamics.js';
import * as replay from './simkit-replay.js';

const N = 20000;
const stats = (xs) => {
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
  return { mean, sd };
};

test('passthrough: zero-model sensor returns truth exactly, every step', () => {
  const s = sensors.createSensor({});
  for (let i = 0; i < 1000; i++) {
    const truth = Math.sin(i / 37) * 12.5 - 3;
    assert.equal(s.sample(truth), truth);
  }
  assert.equal(s.drops, 0);
});

test('bias/scale: noiseless reading is scale*truth + bias to float precision', () => {
  const s = sensors.createSensor({ bias: 0.4, scale: 1.02 });
  for (const truth of [-10, -0.5, 0, 3.25, 42]) {
    assert.ok(Math.abs(s.sample(truth) - (1.02 * truth + 0.4)) < 1e-12, `truth ${truth}`);
  }
  // the model of record is readable back off the instance (OSI: stated model)
  assert.equal(s.model.bias, 0.4); assert.equal(s.model.scale, 1.02);
  assert.ok(Object.isFrozen(s.model));
});

test('latency: reading at step t is the truth from exactly L steps earlier', () => {
  const L = 5, s = sensors.createSensor({ latencySteps: L });
  const truth = Array.from({ length: 200 }, (_, i) => i * 0.5 - 20);
  const out = truth.map((v) => s.sample(v));
  for (let i = 0; i < L; i++) assert.equal(out[i], null, `warmup step ${i} must be null`);
  for (let i = L; i < truth.length; i++) assert.equal(out[i], truth[i - L], `step ${i}`);
});

test('quantization: readings sit on the grid and error never exceeds q/2', () => {
  const q = 0.25, s = sensors.createSensor({ quantize: q, seed: 3 });
  for (let i = 0; i < 5000; i++) {
    const truth = Math.sin(i / 91) * 30;
    const r = s.sample(truth);
    assert.ok(Math.abs(r / q - Math.round(r / q)) < 1e-9, `off-grid reading ${r}`);
    assert.ok(Math.abs(r - truth) <= q / 2 + 1e-12, `error ${Math.abs(r - truth)} > q/2`);
  }
});

test('noise statistics: sample mean -> bias and sample sd -> sigma (N=20000)', (t) => {
  const sigma = 0.5, bias = 0.3, s = sensors.createSensor({ sigma, bias, seed: 11 });
  const xs = Array.from({ length: N }, () => s.sample(10)); // truth 10, scale 1
  const { mean, sd } = stats(xs.map((v) => v - 10));
  t.diagnostic(`noise: mean err ${(mean - bias).toFixed(4)} (band +/-${(4 * sigma / Math.sqrt(N)).toFixed(4)}), sd ${sd.toFixed(4)} vs sigma ${sigma} (band +/-5%)`);
  assert.ok(Math.abs(mean - bias) <= 4 * sigma / Math.sqrt(N), `mean ${mean} vs bias ${bias}`);
  assert.ok(Math.abs(sd - sigma) / sigma <= 0.05, `sd ${sd} vs sigma ${sigma}`);
  const within1 = xs.filter((v) => Math.abs(v - 10 - bias) <= sigma).length / N;
  assert.ok(Math.abs(within1 - 0.6827) <= 0.02, `within-1-sigma fraction ${within1} vs 0.6827 (Gaussian shape)`);
});

test('dropout: measured rate within band of stated p; hold returns last good exactly', (t) => {
  const p = 0.1, s = sensors.createSensor({ dropout: p, seed: 5 });
  let prev = null, heldChecked = 0;
  for (let i = 0; i < N; i++) {
    const r = s.sample(i); // truth = step index: a hold is visible as a repeat
    if (r === prev && prev !== null) heldChecked++;
    if (r !== null) prev = r;
  }
  const rate = s.drops / s.samples;
  t.diagnostic(`dropout: measured rate ${rate.toFixed(4)} vs stated ${p}; held repeats observed ${heldChecked}`);
  assert.ok(Math.abs(rate - p) <= 0.01, `rate ${rate} vs p ${p}`);
  assert.ok(heldChecked > 0, 'hold policy never engaged in 20000 steps at p=0.1');
  const sn = sensors.createSensor({ dropout: 1, onDropout: 'null', seed: 5 });
  assert.equal(sn.sample(7), null); assert.equal(sn.drops, 1); // p=1: every report drops
  const sh = sensors.createSensor({ dropout: 1, seed: 5 });
  assert.equal(sh.sample(7), null); // hold with no last good yet is null, not a fabrication
});

test('determinism: same seed + same truth stream -> identical reading-stream hash x3', () => {
  const run = (seed) => {
    const s = sensors.createSensor({ seed, sigma: 0.4, bias: 0.1, latencySteps: 3, dropout: 0.05, quantize: 0.05 });
    const stream = Array.from({ length: 1200 }, (_, i) => s.sample(Math.sin(i / 40) * 20 + i * 0.001));
    return replay.stateHash(stream);
  };
  const h = run(9);
  assert.equal(run(9), h); assert.equal(run(9), h);
  assert.notEqual(run(10), h, 'different seed must give a different stream');
});

test('ground-truth separation: returned readings are values, not live views of truth', () => {
  const bank = sensors.createSensorBank({ speed: { sigma: 0.2, seed: 2 }, yaw: { latencySteps: 2 } });
  const state = { speed: 40, yaw: 0.3, label: 'rig' };
  const r1 = bank.sense(state);
  state.speed = 999; state.yaw = 9; // mutating truth afterwards...
  assert.notEqual(r1.speed, 999);    // ...cannot rewrite an issued reading
  assert.equal(r1.label, 'rig');     // unchannelled fields pass through, named as non-sensor
  assert.equal(r1.yaw, null);        // yaw channel still in its 2-step warmup
});

test('composition: flight state through a sensor bank replays to the same hash x3', () => {
  const run = () => {
    const bank = sensors.createSensorBank({
      speed: { sigma: 0.3, bias: 0.2, seed: 21, quantize: 0.1 },
      y: { sigma: 1.5, seed: 22, latencySteps: 2 },
    });
    const s = dyn.flightStartEx({ seed: 7, windSpeed: 8, gust: 0.5 });
    const readings = [];
    for (let i = 0; i < 300; i++) {
      dyn.flightStepEx(s, { pitch: Math.sin(i / 50) * 0.3 }, 1 / 60);
      readings.push(bank.sense({ speed: s.speed, y: s.y }));
    }
    return replay.stateHash(readings);
  };
  const h = run();
  assert.equal(run(), h); assert.equal(run(), h);
});

test('timing budget: 20000 noisy samples under 50 ms (no per-sample allocation blowup)', () => {
  const s = sensors.createSensor({ sigma: 0.5, latencySteps: 4, dropout: 0.05, seed: 1 });
  const t0 = performance.now();
  for (let i = 0; i < N; i++) s.sample(i * 0.01);
  const ms = performance.now() - t0;
  assert.ok(ms < 50, `20000 samples took ${ms.toFixed(2)} ms`);
});
