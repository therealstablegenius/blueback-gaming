// Simulation Standards cycle 2026-12-26 (8th) — environment adoption
// (charter §6). Queue item 1: wire simkit-environment.js into one sim.
// The queue named the helicopter first, but the helicopter already adopted
// the ISA in its own program tree (aerospace-grade register v1.1: hover
// collective tracks 1/sigma, Grade 2) — the un-adopted sim in THIS tree is
// the extended flight core, which flew in a density-free world: its climb
// term never knew the air thins. Now flightStepEx samples sigma(y) from
// the shared environment service every step and scales the pitch-lift
// climb term by it (stated classroom model in simkit-dynamics.js:
// lift ∝ rho at fixed speed). Paired tests by construction: env.density
// false disables the coupling (sigma = 1 exactly) and must reproduce the
// pre-adoption dynamics bit-for-bit. Classroom model only — sigma comes
// from the published ISA table, the coupling coefficient is the stated
// simplification, and no real-aircraft performance is claimed.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dyn from './simkit-dynamics.js';
import * as env from './simkit-environment.js';
import * as replay from './simkit-replay.js';

const DT = 1 / 60;
const flightLog = (n = 600) => Array.from({ length: n }, (_, i) => ({ power: i < 120 ? 0.4 : 0, pitch: Math.sin(i / 50) * 0.4, roll: Math.cos(i / 70) * 0.3, rudder: 0 }));
const PRE_ADOPTION_HASH = '26c345b8'; // sim-standards flight hash, cycles 1-7

test('sigma agreement: flightDensitySigma IS the environment service sigma at the same altitude', () => {
  const svc = env.createEnvironment({});
  for (const y of [0, 130, 300, 600, 650, 1500, 3000]) {
    const a = dyn.flightDensitySigma(y), b = svc.sample(0, y).sigma;
    assert.ok(Math.abs(a - b) < 1e-12, `sigma(${y}): flight ${a} vs service ${b}`);
  }
  assert.ok(Math.abs(dyn.flightDensitySigma(0) - 1) < 1e-6, `sigma(0) ${dyn.flightDensitySigma(0)}`); // rho = p/(R*T) lands 1.5e-8 off 1.225, as the environment battery records
  let prev = Infinity;
  for (let y = 0; y <= 3000; y += 250) { const s = dyn.flightDensitySigma(y); assert.ok(s < prev, `sigma not decreasing at ${y}`); prev = s; }
});

test('stated values: sigma at the flight envelope — 0.9876 at start (130 m), 0.9391 at ceiling (650 m)', (t) => {
  const s130 = dyn.flightDensitySigma(130), s650 = dyn.flightDensitySigma(650);
  t.diagnostic(`sigma(130) ${s130.toFixed(4)}, sigma(650) ${s650.toFixed(4)}`);
  assert.ok(Math.abs(s130 - 0.9876) < 0.001, `sigma(130) ${s130}`);
  assert.ok(Math.abs(s650 - 0.9391) < 0.001, `sigma(650) ${s650}`);
});

test('state exposure: s.sigma tracks the service sigma at the current altitude while flying', () => {
  const svc = env.createEnvironment({});
  const s = dyn.flightStartEx({ seed: 7, windSpeed: 6, gust: 0.4 });
  for (let i = 0; i < 300; i++) dyn.flightStepEx(s, { pitch: 0.3 }, DT);
  // sigma is sampled at the altitude the step started from; one step of
  // climb moves y by < 0.2 m, so agreement is well inside 1e-3.
  assert.ok(Math.abs(s.sigma - svc.sample(0, s.y).sigma) < 1e-3, `s.sigma ${s.sigma} vs service ${svc.sample(0, s.y).sigma} at y ${s.y.toFixed(1)}`);
  const off = dyn.flightStartEx({ density: false });
  assert.equal(off.sigma, 1);
});

test('paired climb: vertical-speed ratio between 130 m and 600 m starts equals the sigma ratio', (t) => {
  const climb = (y0) => {
    const s = dyn.flightStartEx({ seed: 1 }); s.y = y0; s.pitch = 0.25;
    for (let i = 0; i < 120; i++) dyn.flightStepEx(s, {}, DT);
    return s.vertical;
  };
  const lo = climb(130), hi = climb(600);
  const ratio = hi / lo, stated = dyn.flightDensitySigma(600) / dyn.flightDensitySigma(130);
  t.diagnostic(`climb: vertical 130 m ${lo.toFixed(3)} vs 600 m ${hi.toFixed(3)}; ratio ${ratio.toFixed(4)} vs stated sigma ratio ${stated.toFixed(4)}`);
  assert.ok(hi < lo, 'thinner air must climb slower at the same pitch and speed');
  assert.ok(Math.abs(ratio - stated) / stated < 0.02, `ratio ${ratio.toFixed(4)} vs stated ${stated.toFixed(4)} (2% band)`);
});

test('paired by construction: density off at 600 m gains altitude at the sigma^-1 rate of density on', (t) => {
  const gain = (extra) => {
    const s = dyn.flightStartEx({ seed: 1, ...extra }); s.y = 600; s.pitch = 0.25;
    for (let i = 0; i < 120; i++) dyn.flightStepEx(s, {}, DT);
    return s.y - 600;
  };
  const on = gain({}), off = gain({ density: false });
  const ratio = on / off, sigma = dyn.flightDensitySigma(600);
  t.diagnostic(`600 m climb gain: density on ${on.toFixed(3)} m vs off ${off.toFixed(3)} m; ratio ${ratio.toFixed(4)} vs sigma ${sigma.toFixed(4)}`);
  assert.ok(on < off, 'density coupling must measurably reduce the climb');
  assert.ok(Math.abs(ratio - sigma) / sigma < 0.02, `gain ratio ${ratio.toFixed(4)} vs sigma ${sigma.toFixed(4)} (2% band)`);
});

test('adoption safety: density:false reproduces the pre-adoption replay hash 26c345b8 exactly', () => {
  const args = { start: () => dyn.flightStartEx({ seed: 7, windDir: Math.PI / 2, windSpeed: 10, gust: 0.6, density: false }), step: dyn.flightStepEx, inputLog: flightLog(), dt: DT };
  const r = replay.replay(args);
  // The only state differences from the pre-adoption shape are the two
  // adoption bookkeeping fields (s.sigma, env.density) — strip exactly
  // those; every dynamics field must hash to the pre-adoption value.
  const st = JSON.parse(JSON.stringify(r.state)); delete st.sigma; delete st.env.density;
  assert.equal(replay.stateHash(st), PRE_ADOPTION_HASH);
  assert.equal(r.state.sigma, 1);
});

test('determinism after adoption: density-on flight replay hash identical x3 and changed from pre-adoption', (t) => {
  const args = { start: () => dyn.flightStartEx({ seed: 7, windDir: Math.PI / 2, windSpeed: 10, gust: 0.6 }), step: dyn.flightStepEx, inputLog: flightLog(), dt: DT };
  const v = replay.verifyDeterminism(args, 3);
  t.diagnostic(`density-on flight hash ${v.hashes[0]} x3, ms ${v.ms.join('/')}`);
  assert.equal(v.deterministic, true, JSON.stringify(v.hashes));
  assert.notEqual(v.hashes[0], PRE_ADOPTION_HASH, 'density coupling must change the trajectory');
});

test('timing budget: 600 density-coupled flight steps under 50 ms', () => {
  const r = replay.replay({ start: () => dyn.flightStartEx({ seed: 7, windSpeed: 10 }), step: dyn.flightStepEx, inputLog: flightLog(), dt: DT });
  assert.equal(r.steps, 600);
  assert.ok(r.ms < 50, `replay took ${r.ms.toFixed(2)} ms`);
});
