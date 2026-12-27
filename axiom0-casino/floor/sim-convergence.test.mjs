// Simulation Standards — CONVERGENCE record and DELETION GUARD.
// Cycles 1–10 built the standards math twice (this tree and the
// standards-work tree); the 10th cycle designated the canonical copies
// and froze the duplicates; the 12th cycle ported the last sole copy
// (dead reckoning) here. On Howard's order (2026-12-26 23:32 CST) the
// duplicates were DELETED. This battery no longer compares two live
// copies — it pins the canonical modules to their reference values and
// fails if any duplicate ever reappears in the standards tree.
//
// Canonical designation (10th cycle, recorded in the audit):
//   ISA + wave spectra -> simkit-environment.js   (was: isa-atmosphere.js + wave-spectra.js)
//   ORCA               -> simkit-orca.js          (was: orca-lite.js — stale, no LP3)
//   SoA store          -> simkit-soa.js           (was: soa-agents.js)
//   State hash (v2)    -> simkit-replay.js stateHash, quantum 1e-6
//                         (the floor line's Q32.32 hashState stays the
//                          floor line's own — a documented quantum
//                          difference between lines, not drift; the
//                          staging duplicate simkit-fixed.js is deleted)
//   Dead reckoning     -> simkit-dead-reckoning.js (ported 12th cycle;
//                          was: standards-work dead-reckoning.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as envC from './simkit-environment.js';
import { OrcaAgent as OrcaC, stepCrowd } from './simkit-orca.js';
import { SoaAgents as SoaC, makeAosAgents, aosIntegrate, aosCountWithin } from './simkit-soa.js';
import { stateHash, seededRandom } from './simkit-replay.js';

const DUP = (name) => new URL(`../sim-standards-work/repo/axiom0-casino/floor/standards/${name}`, import.meta.url);

test('ISA: canonical environment module matches the published table (duplicate deleted)', () => {
  const rows = [
    // alt m, p (Pa), rho (kg/m^3) — published ISA values
    [0, 101325, 1.2250],
    [5000, 54048, 0.73643],
    [11000, 22632, 0.36392],
    [20000, 5474.9, 0.088035],
  ];
  for (const [alt, p, rho] of rows) {
    const s = envC.sampleAtmosphere(alt);
    assert.ok(Math.abs(s.p - p) / p <= 0.008, `p at ${alt}: ${s.p} vs ${p}`);
    assert.ok(Math.abs(s.rho - rho) / rho <= 0.008, `rho at ${alt}: ${s.rho} vs ${rho}`);
  }
  assert.ok(Math.abs(envC.densityAltitude(envC.sampleAtmosphere(3000).rho) - 3000) <= 6, 'densityAltitude inverts');
});

test('wave spectra: canonical PM/JONSWAP/Hs pins hold; built sea is seed-deterministic (duplicate deleted)', () => {
  const fp = envC.pmPeakHz(10);
  let argmax = 0, best = -1;
  for (let f = 0.02; f <= 1.0; f += 0.001) { const v = envC.pmSpectrum(f, 10); if (v > best) { best = v; argmax = f; } }
  assert.ok(Math.abs(argmax - fp) / fp <= 0.05, `PM argmax ${argmax} vs fp ${fp}`);
  const ratio = envC.jonswapSpectrum(fp, 10, 3.3) / envC.pmSpectrum(fp, 10);
  assert.ok(Math.abs(ratio - 3.3) / 3.3 <= 0.01, `JONSWAP peak ratio ${ratio}`);
  const hs10 = envC.significantHeight((f) => envC.pmSpectrum(f, 10));
  assert.ok(Math.abs(hs10 - 2.14) / 2.14 <= 0.15, `Hs(10) = ${hs10}`);
  const spec = (f) => envC.jonswapSpectrum(f, 12);
  const seaA = envC.buildSea(spec, { seed: 42 }), seaB = envC.buildSea(spec, { seed: 42 });
  assert.equal(seaA.eta(13.7, 5.25), seaB.eta(13.7, 5.25), 'same seed, same sea');
});

function prefToward(a, goal, dt) {
  const dx = goal.x - a.p.x, dz = goal.z - a.p.z, d = Math.hypot(dx, dz);
  if (d < 1e-6) return { x: 0, z: 0 };
  const s = Math.min(a.maxSpeed, d / dt);
  return { x: dx / d * s, z: dz / d * s };
}
function runAntipodal() {
  const DT = 1 / 30;
  const agents = [], goals = [];
  for (let i = 0; i < 8; i++) {
    const th = i * Math.PI / 4;
    agents.push(new OrcaC(i, Math.cos(th) * 6, Math.sin(th) * 6));
    goals.push({ x: -Math.cos(th) * 6, z: -Math.sin(th) * 6 });
  }
  let minSep = Infinity;
  for (let s = 0; s < 30 / DT; s++) {
    agents.forEach((a, i) => { a.pref = prefToward(a, goals[i], DT); });
    minSep = Math.min(minSep, stepCrowd(agents, DT));
    if (agents.every((a, i) => Math.hypot(a.p.x - goals[i].x, a.p.z - goals[i].z) < 0.05)) break;
  }
  return { minSep, agents };
}

test('ORCA: canonical antipodal swap is collision-free and self-deterministic (duplicate deleted)', () => {
  const r1 = runAntipodal(), r2 = runAntipodal();
  assert.ok(r1.minSep >= 0.699, `antipodal minSep ${r1.minSep}`);
  assert.equal(
    stateHash(r1.agents.map((a) => [a.p.x, a.p.z])),
    stateHash(r2.agents.map((a) => [a.p.x, a.p.z])),
    'identical runs hash identically',
  );
});

test('ORCA LP3: canonical pile-up holds separation — the stale duplicate that lacked it is gone', () => {
  // 32-agent exact-centre pile-up (the sim-agents characterization case,
  // seed 1234, jittered ring). The deleted orca-lite.js collapsed to
  // 0.069 m here; the canonical copy with LP3 holds the radii sum.
  const DT = 1 / 30;
  const rand = seededRandom(1234);
  const agents = [], goals = [];
  for (let i = 0; i < 32; i++) {
    const th = i * 2 * Math.PI / 32, r = 9 + rand() * 2;
    agents.push(new OrcaC(i, Math.cos(th) * r, Math.sin(th) * r, 0.35, 1.2 + rand() * 0.4));
    goals.push({ x: -Math.cos(th) * r, z: -Math.sin(th) * r });
  }
  let minSep = Infinity;
  for (let s = 0; s < Math.round(30 / DT); s++) {
    agents.forEach((a, i) => { a.pref = prefToward(a, goals[i], DT); });
    minSep = Math.min(minSep, stepCrowd(agents, DT));
  }
  assert.ok(minSep >= 0.69, `canonical pile-up minSep ${minSep}`);
});

test('SoA: canonical store integrates bitwise-identically to its AoS oracle (duplicate deleted)', () => {
  const rng = seededRandom(99);
  const list = Array.from({ length: 300 }, (_, i) => ({ id: i, x: rng() * 100 - 50, z: rng() * 100 - 50, heading: rng() * 6.28, speed: 0.5 + rng(), state: i % 3 }));
  const a = new SoaC(4);
  for (const e of list) a.add(e.id, e.x, e.z, e.heading, e.speed, e.state);
  const aos = makeAosAgents(list);
  for (let s = 0; s < 600; s++) { a.integrate(1 / 60); aosIntegrate(aos, 1 / 60); }
  for (let i = 0; i < list.length; i++) {
    assert.ok(a.x[i] === aos[i].x && a.z[i] === aos[i].z, `agent ${i} bitwise`);
  }
  assert.equal(a.countWithin(0, 0, 25), aosCountWithin(aos, 0, 0, 25), 'counts agree with the oracle');
});

test('hash decision stands: v2 stateHash (1e-6) is canonical for SimKit v2 (staging duplicate deleted)', () => {
  const s1 = { x: 1.23456789, z: -3.5, n: 42 };
  assert.equal(stateHash(s1), stateHash(structuredClone(s1)), 'identity is stable');
  assert.notEqual(stateHash({ ...s1, x: s1.x + 0.01 }), stateHash(s1), 'a real change flips the hash');
  assert.equal(stateHash({ ...s1, x: s1.x + 1e-7 }), stateHash(s1), 'a 1e-7 change is below the v2 quantum');
});

test('deletion guard: all six duplicates stay deleted; canonical modules present; guard is cheap', () => {
  const t0 = performance.now();
  for (const name of ['isa-atmosphere.js', 'wave-spectra.js', 'orca-lite.js', 'soa-agents.js', 'simkit-fixed.js', 'dead-reckoning.js']) {
    assert.equal(existsSync(DUP(name)), false, `${name} must stay deleted from the standards tree`);
  }
  for (const name of ['simkit-environment.js', 'simkit-orca.js', 'simkit-soa.js', 'simkit-replay.js', 'simkit-dead-reckoning.js']) {
    assert.equal(existsSync(new URL(`./${name}`, import.meta.url)), true, `${name} is the canonical copy and must exist`);
  }
  const ms = performance.now() - t0;
  assert.ok(ms < 500, `deletion guard took ${ms} ms`);
});
