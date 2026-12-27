// Simulation Standards cycle 2026-12-26 (2nd) — physics / continuum.
// Aerospace-grade spec Grade 2/3: "brake distance grows with load within
// +/-15% of the model's stated factor", proven by a tolerance battery, not
// asserted. Before this cycle the yard braking model failed its own stated
// intent on measurement: load had NO effect on stopping distance (5.029 m
// at every load 0..1) and low grip SHORTENED it (3.065 m at grip 0.4 vs
// 5.029 m at grip 1.0). yardStepEx now brakes at the stated decel
//   a = 5.5 * grip / (1 + 0.5 * load)     (yardBrakeDecel, model of record)
// and this battery verifies the INTEGRATED stopping distance against the
// closed form of the stated ODE, dv/dt = -(a + c*v) with rolling drag
// c = 0.15/s from the core's exp(-0.15*dt) step decay:
//   T = ln((a + c*v0)/a) / c ,  d = v0/c - (a/c)*T
// Tolerance: measured within +/-5% of the closed form in every cell
// (Grade 3 default). Classroom model only — the closed form validates the
// code against its own stated model (calculation verification, ASME V&V 10
// style); it does not calibrate anything to a real truck.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dyn from './simkit-dynamics.js';
import * as replay from './simkit-replay.js';

const DT = 1 / 60, C = 0.15;

function stopRun(env, v0 = 8, dt = DT) {
  const s = dyn.yardStartEx('single', env);
  s.speed = v0;
  const d0 = s.distance;
  let n = 0;
  while (s.speed > 0 && n < 60 * 60 && !s.stopped) { dyn.yardStepEx(s, { throttle: 0, steer: 0, brake: true }, dt, []); n++; }
  assert.equal(s.stopped, false, 'rig hit a boundary instead of braking to a stop');
  assert.equal(s.speed, 0, 'rig did not reach a full stop');
  return { dist: s.distance - d0, time: n * dt, steps: n };
}
function closedForm(env, v0 = 8) {
  const a = dyn.yardBrakeDecel(env);
  const T = Math.log((a + C * v0) / a) / C;
  return { a, dist: v0 / C - (a / C) * T, time: T };
}
const within = (got, want, pct) => Math.abs(got - want) / want <= pct;

test('stated decel factors: baseline 5.5, full load /1.5, grip scales linearly', () => {
  assert.equal(dyn.yardBrakeDecel({ surface: 1, load: 0 }), 5.5);
  assert.ok(within(dyn.yardBrakeDecel({ surface: 1, load: 1 }), 5.5 / 1.5, 1e-9));
  assert.ok(within(dyn.yardBrakeDecel({ surface: 0.4, load: 0 }), 2.2, 1e-9));
  assert.equal(dyn.yardBrakeDecel({ surface: 9, load: -3 }), dyn.yardBrakeDecel({ surface: 1.15, load: 0 })); // clamps
});

test('tolerance battery: stopping distance vs closed form, +/-5%, load x grip grid at v0=8', () => {
  const cells = [
    { surface: 1, load: 0 }, { surface: 1, load: 0.5 }, { surface: 1, load: 1 },
    { surface: 0.4, load: 0 }, { surface: 0.7, load: 0.5 }, { surface: 0.4, load: 1 },
    { surface: 1.15, load: 0 },
  ];
  for (const env of cells) {
    const m = stopRun(env), cf = closedForm(env);
    assert.ok(within(m.dist, cf.dist, 0.05), `${JSON.stringify(env)} measured ${m.dist.toFixed(3)} vs closed form ${cf.dist.toFixed(3)}`);
    assert.ok(within(m.time, cf.time, 0.05), `${JSON.stringify(env)} stop time ${m.time.toFixed(3)} vs ${cf.time.toFixed(3)}`);
  }
});

test('tolerance battery: entry-speed sweep vs closed form, +/-5%', () => {
  for (const v0 of [4, 6, 8, 10]) {
    const m = stopRun({ surface: 1, load: 0 }, v0), cf = closedForm({ surface: 1, load: 0 }, v0);
    assert.ok(within(m.dist, cf.dist, 0.05), `v0=${v0} measured ${m.dist.toFixed(3)} vs ${cf.dist.toFixed(3)}`);
  }
});

test('baseline regression: unloaded dry-yard stop from 8 is the pre-fix 5.029 m (+/-1%)', () => {
  // The fix must not move the v1 baseline cell: grip 1 / load 0 keeps decel 5.5.
  assert.ok(within(stopRun({ surface: 1, load: 0 }).dist, 5.029, 0.01));
});

test('spec band: full-load distance grows within +/-15% of the stated 1.5x factor (Grade 2 example)', () => {
  const ratio = stopRun({ surface: 1, load: 1 }).dist / stopRun({ surface: 1, load: 0 }).dist;
  assert.ok(within(ratio, 1.5, 0.15), `load ratio ${ratio.toFixed(3)} (drag shortens the pure-decel 1.5x; measured ~1.42)`);
  const gripRatio = stopRun({ surface: 0.4, load: 0 }).dist / stopRun({ surface: 1, load: 0 }).dist;
  assert.ok(gripRatio > 2, `grip 0.4 must more than double the stop, got ${gripRatio.toFixed(3)}x (pre-fix it was 0.61x — inverted)`);
});

test('monotonicity: distance strictly increases with load, strictly decreases with grip', () => {
  const byLoad = [0, 0.25, 0.5, 0.75, 1].map(load => stopRun({ surface: 1, load }).dist);
  const byGrip = [0.4, 0.55, 0.7, 0.85, 1].map(surface => stopRun({ surface, load: 0 }).dist);
  for (let i = 1; i < byLoad.length; i++) assert.ok(byLoad[i] > byLoad[i - 1], `load series not increasing: ${byLoad}`);
  for (let i = 1; i < byGrip.length; i++) assert.ok(byGrip[i] < byGrip[i - 1], `grip series not decreasing: ${byGrip}`);
});

test('step refinement (V&V 10 style): halving dt moves the worst-case stop < 1%', () => {
  const env = { surface: 0.4, load: 1 }; // longest stop in the grid
  const coarse = stopRun(env, 8, DT).dist, fine = stopRun(env, 8, DT / 2).dist;
  assert.ok(within(fine, coarse, 0.01), `dt 1/60 ${coarse.toFixed(3)} vs dt 1/120 ${fine.toFixed(3)}`);
});

test('braking replay is deterministic under the new model (replay harness)', () => {
  const log = Array.from({ length: 240 }, (_, i) => ({ throttle: i < 120 ? 0.6 : 0, steer: 0, brake: i >= 120 }));
  const args = { start: () => dyn.yardStartEx('single', { surface: 0.4, load: 0.5 }), step: (s, inp, dt) => dyn.yardStepEx(s, inp, dt, []), inputLog: log, dt: DT };
  const v = replay.verifyDeterminism(args, 3);
  assert.equal(v.deterministic, true, JSON.stringify(v.hashes));
});

test('battery timing budget: worst-case stop run (237 steps) under 50 ms', () => {
  const t0 = performance.now();
  const r = stopRun({ surface: 0.4, load: 1 });
  const ms = performance.now() - t0;
  assert.ok(r.steps > 200 && ms < 50, `steps ${r.steps}, ${ms.toFixed(2)} ms`);
});
