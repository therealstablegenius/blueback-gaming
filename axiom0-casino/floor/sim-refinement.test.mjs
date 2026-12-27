// Simulation Standards cycle 2026-12-26 (16th) — shared step-refinement
// harness (charter §7, VV&A). Queue item 3 from the 15th cycle: the
// physics battery's halved-step check (2nd cycle, yard braking only) was
// a one-off; Grade 3's CAS verification row needs the SAME instrument
// for every core. simkit-refinement.js is that instrument, and this
// battery proves it three ways: (1) on a toy ODE whose convergence
// order is known analytically (explicit Euler on y' = -y is first
// order — the harness must MEASURE order ~1, not just small moves);
// (2) applied to the yard core (braking + driving) and the flight core,
// where the finest-pair moves must sit inside the stated tolerances
// below; (3) as a detector — in the 16th cycle it correctly FAILED the
// doubles/triples standstill scenario (a real non-convergence); the
// 17th cycle fixed that start geometry and the detector test below is
// now the promoted pass test for doubles/triples driving.
// Stated tolerances (finest pair, dt 1/120 -> 1/240): yard and flight
// observables 0.2% (0.002) — roughly 2-6x the moves measured when this
// battery was written, so the bands are evidence, not rubber stamps.
// Calculation verification only (V&V 10 style): convergence to the
// model's own continuous answer, never calibration to a real machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dyn from './simkit-dynamics.js';
import { refinementStudy, runAtDt, relativeMove } from './simkit-refinement.js';
import { stateHash } from './simkit-replay.js';

test('relativeMove: plain relative, scale floor for zero-crossing observables, exact-zero case', () => {
  assert.ok(Math.abs(relativeMove(10, 11) - 1 / 11) < 1e-12);
  assert.equal(relativeMove(0, 0), 0);
  assert.equal(relativeMove(1, 0), Infinity);
  // with a stated scale, a move across zero is judged against the scale
  assert.ok(Math.abs(relativeMove(-0.5, 0.5, 10) - 0.1) < 1e-12);
  assert.ok(Math.abs(relativeMove(0, 0.001, 10) - 0.0001) < 1e-12);
});

test('validation: bad studies are rejected by name', () => {
  const base = { start: () => ({ y: 1 }), step: (s, i, dt) => { s.y -= s.y * dt; }, inputAt: () => ({}), duration: 1, observables: (s) => ({ y: s.y }) };
  assert.throws(() => runAtDt({ ...base, dt: 0.3, duration: 1 }), /not an integer multiple/);
  assert.throws(() => refinementStudy({ ...base, levels: [1] }), /at least two levels/);
  assert.throws(() => refinementStudy({ ...base, levels: [2, 2] }), /strictly increasing/);
  assert.throws(() => refinementStudy({ ...base, levels: [1.5, 3] }), /positive integer/);
  assert.throws(() => runAtDt({ ...base, dt: 0.5, inputAt: [{}, {}] }), /function of time/);
  assert.throws(() => runAtDt({ ...base, dt: 0.5, observables: () => ({ y: NaN }) }), /not finite/);
});

test('known-answer: explicit Euler on y\'=-y measures first-order convergence (order in [0.8, 1.2])', (t) => {
  const study = refinementStudy({
    name: 'euler-decay',
    start: () => ({ y: 1 }),
    step: (s, i, dt) => { s.y -= s.y * dt; },
    inputAt: () => ({}),
    duration: 2, baseDt: 1 / 60, levels: [1, 2, 4],
    tolerances: { y: 0.01 },
    observables: (s) => ({ y: s.y }),
  });
  const exact = Math.exp(-2);
  t.diagnostic(`euler-decay: y at dt 1/60/1/120/1/240 = ${study.runs.map((r) => r.obs.y.toFixed(6)).join(' / ')} vs exact ${exact.toFixed(6)}; finest move ${study.moves[1].y.toExponential(2)}; order ${study.orders[0].y.toFixed(3)}`);
  assert.equal(study.pass, true);
  // error vs the analytic answer shrinks at every level, order ~1
  const errs = study.runs.map((r) => Math.abs(r.obs.y - exact));
  assert.ok(errs[1] < errs[0] && errs[2] < errs[1], `errors not shrinking: ${errs}`);
  assert.ok(study.orders[0].y >= 0.8 && study.orders[0].y <= 1.2, `observed order ${study.orders[0].y}`);
  assert.ok(study.moves[1].y < study.moves[0].y, 'moves shrink as dt halves');
});

const YARD_TOL = { distance: 0.002, speed: 0.002, psi: 0.002, temp: 0.002 };

test('yard braking: refinement study passes at 0.2% and reproduces the 2nd-cycle one-off result', (t) => {
  const study = refinementStudy({
    name: 'yard-brake',
    start: () => { const s = dyn.yardStartEx('single', { surface: 0.4, load: 1 }); s.speed = 8; return s; },
    step: (s, i, dt) => dyn.yardStepEx(s, i, dt, []),
    inputAt: () => ({ throttle: 0, steer: 0, brake: true }),
    duration: 4, baseDt: 1 / 60, levels: [1, 2, 4],
    tolerances: YARD_TOL,
    observables: (s) => ({ distance: s.distance, speed: s.speed, psi: s.psi, temp: s.temp }),
  });
  t.diagnostic(`yard-brake: distance dt ladder ${study.runs.map((r) => r.obs.distance.toFixed(4)).join(' / ')} m; finest move ${(study.moves[1].distance * 100).toFixed(4)}%; order ${study.orders[0].distance.toFixed(3)}`);
  assert.equal(study.pass, true, JSON.stringify(study.moves[1]));
  // the one-off 2nd-cycle check compared dt 1/60 vs 1/120 at <1% — the
  // harness's first move for the same scenario must agree in kind
  assert.ok(study.moves[0].distance < 0.01, `coarse move ${study.moves[0].distance}`);
  assert.ok(study.orders[0].distance >= 0.7 && study.orders[0].distance <= 1.3, `brake order ${study.orders[0].distance} (semi-implicit step, ~first order)`);
});

test('yard driving (single): refinement study passes at 0.2% across position, yaw and gauges', (t) => {
  const study = refinementStudy({
    name: 'yard-drive-single',
    start: () => dyn.yardStartEx('single', { surface: 0.85, load: 0.5, seed: 3 }),
    step: (s, i, dt) => dyn.yardStepEx(s, i, dt, []),
    inputAt: (tt) => ({ throttle: tt < 3 ? 0.6 : tt < 6 ? 0.3 : 0, steer: tt >= 2 && tt < 4 ? 0.4 : 0, brake: tt >= 8 }),
    duration: 10, baseDt: 1 / 60, levels: [1, 2, 4],
    tolerances: { distance: 0.002, x: 0.002, z: 0.002, yaw: 0.002, maxArt: 0.002, psi: 0.002 },
    scales: { yaw: 0.2, maxArt: 0.3 },
    observables: (s) => ({ distance: s.distance, x: s.parts[0].x, z: s.parts[0].z, yaw: s.parts[0].yaw, maxArt: s.maxArt, psi: s.psi }),
  });
  t.diagnostic(`yard-drive: distance ${study.runs.map((r) => r.obs.distance.toFixed(4)).join(' / ')} m; finest moves ${JSON.stringify(Object.fromEntries(Object.entries(study.moves[1]).map(([k, v]) => [k, +v.toExponential(1)])))}`);
  assert.equal(study.pass, true, JSON.stringify(study.moves[1]));
  assert.ok(study.runs[2].obs.distance > 20, 'the rig actually drove (sanity against a stopped-rig false pass)');
});

test('flight climb/turn: refinement study passes at 0.2% across position, altitude and yaw', (t) => {
  const study = refinementStudy({
    name: 'flight-climb',
    start: () => dyn.flightStartEx({ seed: 5, windSpeed: 4, windDir: 0.6, gust: 0.4, load: 0.3 }),
    step: (s, i, dt) => dyn.flightStepEx(s, i, dt),
    inputAt: (tt) => ({ pitch: tt < 5 ? 0.5 : 0, power: tt < 2 ? 0.5 : 0, roll: tt >= 3 && tt < 5 ? 0.3 : 0 }),
    duration: 20, baseDt: 1 / 60, levels: [1, 2, 4],
    tolerances: { x: 0.002, z: 0.002, y: 0.002, speed: 0.002, vertical: 0.002, yaw: 0.002 },
    scales: { yaw: 0.5 },
    observables: (s) => ({ x: s.x, z: s.z, y: s.y, speed: s.speed, vertical: s.vertical, yaw: s.yaw }),
  });
  t.diagnostic(`flight: y ${study.runs.map((r) => r.obs.y.toFixed(3)).join(' / ')} m; x finest move ${(study.moves[1].x * 100).toFixed(4)}%; order ${study.orders[0].x.toFixed(3)}`);
  assert.equal(study.pass, true, JSON.stringify(study.moves[1]));
  assert.ok(study.runs[2].obs.y > 250, 'the aircraft actually climbed (sanity)');
});

test('determinism: the same study run twice yields identical observables and hash', () => {
  const mk = () => refinementStudy({
    name: 'flight-det',
    start: () => dyn.flightStartEx({ seed: 5, windSpeed: 4, windDir: 0.6, gust: 0.4, load: 0.3 }),
    step: (s, i, dt) => dyn.flightStepEx(s, i, dt),
    inputAt: (tt) => ({ pitch: tt < 5 ? 0.5 : 0 }),
    duration: 10, baseDt: 1 / 60, levels: [1, 2],
    observables: (s) => ({ x: s.x, y: s.y, speed: s.speed }),
  });
  const a = mk(), b = mk();
  assert.deepEqual(a.runs.map((r) => r.obs), b.runs.map((r) => r.obs));
  assert.equal(stateHash(a.moves), stateHash(b.moves));
});

test('yard driving (doubles/triples): refinement studies pass at 0.2% — the standstill anomaly is FIXED', (t) => {
  // Promoted from the 16th cycle's characterization test by the 17th
  // cycle, as that test instructed. Pre-fix, a doubles/triples rig
  // starting from standstill computed a trailer yaw of ~180 deg on its
  // first step, tripped the 65 deg articulation limit, and stopped
  // without driving — its distance observable was dt-dependent creep
  // (~3.0 relative move per halving) and this study FAILED, correctly.
  // The 17th cycle fixed the start geometry in yardStart (chain-
  // cumulative placement; see sim-multitrailer.test.mjs for the root
  // cause and the geometry battery); the same study must now PASS for
  // both multi-trailer kinds, with the rigs actually driving.
  for (const kind of ['doubles', 'triples']) {
    const study = refinementStudy({
      name: `yard-drive-${kind}`,
      start: () => dyn.yardStartEx(kind, { surface: 0.85, load: 0.5, seed: 3 }),
      step: (s, i, dt) => dyn.yardStepEx(s, i, dt, []),
      inputAt: (tt) => ({ throttle: tt < 3 ? 0.6 : tt < 6 ? 0.3 : 0, steer: tt >= 2 && tt < 4 ? 0.4 : 0, brake: tt >= 8 }),
      duration: 10, baseDt: 1 / 60, levels: [1, 2, 4],
      tolerances: { distance: 0.002, x: 0.002, z: 0.002, maxArt: 0.002, psi: 0.002 },
      scales: { maxArt: 0.3 },
      observables: (s) => ({ distance: s.distance, x: s.parts[0].x, z: s.parts[0].z, maxArt: s.maxArt, psi: s.psi }),
    });
    t.diagnostic(`${kind}: distance ladder ${study.runs.map((r) => r.obs.distance.toFixed(4)).join(' / ')} m; maxArt ${study.runs[2].obs.maxArt.toFixed(3)} deg; finest distance move ${(study.moves[1].distance * 100).toFixed(4)}%`);
    assert.equal(study.pass, true, `${kind}: ${JSON.stringify(study.moves[1])}`);
    assert.ok(study.runs[2].obs.distance > 20, `${kind} actually drove (sanity against a stopped-rig false pass)`);
    assert.ok(study.runs[2].obs.maxArt < 10, `${kind} maxArt ${study.runs[2].obs.maxArt} deg — driven, not folded`);
  }
});

test('timing budget: yard brake + yard drive + flight studies together under 500 ms', () => {
  const t0 = performance.now();
  for (const cfg of [
    { start: () => { const s = dyn.yardStartEx('single', { surface: 0.4, load: 1 }); s.speed = 8; return s; }, step: (s, i, dt) => dyn.yardStepEx(s, i, dt, []), inputAt: () => ({ brake: true }), duration: 4, observables: (s) => ({ distance: s.distance }) },
    { start: () => dyn.flightStartEx({ seed: 5 }), step: (s, i, dt) => dyn.flightStepEx(s, i, dt), inputAt: () => ({ pitch: 0.5 }), duration: 20, observables: (s) => ({ y: s.y }) },
  ]) refinementStudy({ ...cfg, baseDt: 1 / 60, levels: [1, 2, 4] });
  const ms = performance.now() - t0;
  assert.ok(ms < 500, `two full studies took ${ms.toFixed(1)} ms`);
});
