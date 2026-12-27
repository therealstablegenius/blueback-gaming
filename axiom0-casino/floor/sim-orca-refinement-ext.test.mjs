// Simulation Standards cycle 2026-12-26 (20th) — LP3-integral
// refinement extension: the ORCA pile-up ladder one level finer
// (charter §5 + §7, VV&A). Queue item 2 from the 19th cycle. Item 1
// (sea adoption) was again NOT taken: it lives in the River Run /
// riverboat program's own tree and rides that program's push groups.
//
// The 18th cycle measured, on dt in [1/30, 1/120], that the infeasible
// 32-agent pile-up (LP3 least-penetration regime) converges
// GEOMETRICALLY but its trajectory INTEGRALS do not: path length's
// move GREW per halving (order -2.31) and mean arrival drifted +1.8%.
// The open question this battery answers: was that a ladder artifact
// (integrals turn over and converge one level finer) or a property
// of the LP3 regime? This battery re-runs the identical pile-up
// scenario (seed 1234, same builders/observables as the 18th cycle)
// on the extended ladder dt 1/30 -> 1/60 -> 1/120 -> 1/240.
//
// Answer, stated up front (detail in the tests):
//  (1) Geometric observables keep converging at 1/240: minSep rises
//      0.696909 / 0.699276 / 0.699835 / 0.699959 m toward the 0.700
//      radii sum (finest move 0.0178%, observed order ~2.2 on the
//      new pair), and every snapshot-position finest move SHRINKS
//      vs the previous pair and sits under 0.08%.
//  (2) The integrals do NOT turn over into convergence. They
//      REVERSE DIRECTION while their moves GROW: path length peaks
//      at dt 1/120 (671.90 / 673.30 / 680.33 m) then falls to
//      670.48 m at 1/240 — finest move 1.469%, larger than the
//      previous pair's 1.033% (order -0.51); mean arrival likewise
//      peaks at 1/120 (16.438 / 16.556 / 16.858 s) then falls to
//      16.474 s — finest move 2.330%, larger than 1.792%
//      (order -0.38). A direction reversal with a growing move is
//      non-monotonic dt-sensitivity, not convergence: the 18th
//      cycle's characterization is a PROPERTY of the LP3 regime on
//      dt in [1/30, 1/240], not an artifact of stopping at 1/120.
//  (3) Practical bound, unchanged and now stronger: a citizen step
//      in dense crowds may budget from positions / separation
//      (dt-stable, converging) and must NEVER budget effort, cost,
//      or arrival promises from path length or arrival time in the
//      LP3 regime — at no tested dt do those integrals settle.
// Calculation verification only (V&V 10 style): convergence to the
// model's own continuous answer, never calibration to real
// pedestrians. Citizens are semi-soul / wake-on-talk; movement only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OrcaAgent, stepCrowd } from './simkit-orca.js';
import { refinementStudy } from './simkit-refinement.js';
import { stateHash, seededRandom } from './simkit-replay.js';

const RADII_SUM = 0.7;
const SNAP_T = 4;
const TOL = 0.005; // the 18th cycle's stated tolerance: 0.5%

function prefToward(a, goal, dt) {
  const dx = goal.x - a.p.x, dz = goal.z - a.p.z, d = Math.hypot(dx, dz);
  if (d < 1e-6) return { x: 0, z: 0 };
  const s = Math.min(a.maxSpeed, d / dt);
  return { x: dx / d * s, z: dz / d * s };
}

// Identical pile-up study subject to the 18th cycle's battery, with
// the ladder extended to levels [1, 2, 4, 8] (dt 1/240 finest).
function pileupStudy(levels = [1, 2, 4, 8]) {
  return refinementStudy({
    name: 'orca-pileup-ext',
    start: () => {
      const rand = seededRandom(1234);
      const agents = [], goals = [];
      for (let i = 0; i < 32; i++) {
        const th = (i / 32) * Math.PI * 2, r = 9 + rand() * 2;
        agents.push(new OrcaAgent(i, r * Math.cos(th), r * Math.sin(th), 0.35, 1.2 + rand() * 0.4));
        goals.push({ x: -r * Math.cos(th), z: -r * Math.sin(th) });
      }
      return { agents, goals, minSep: Infinity, pathLen: 0, t: 0, snap: null, arrive: agents.map(() => null) };
    },
    step: (s, input, dt) => {
      s.agents.forEach((a, i) => { a.pref = prefToward(a, s.goals[i], dt); });
      const m = stepCrowd(s.agents, dt);
      if (m < s.minSep) s.minSep = m;
      s.t += dt;
      s.agents.forEach((a, i) => {
        s.pathLen += Math.hypot(a.v.x, a.v.z) * dt;
        if (s.arrive[i] === null && Math.hypot(a.p.x - s.goals[i].x, a.p.z - s.goals[i].z) <= 0.05) s.arrive[i] = s.t;
      });
      if (!s.snap && s.t >= SNAP_T - 1e-9) s.snap = s.agents.map((a) => [a.p.x, a.p.z]);
    },
    inputAt: () => ({}),
    duration: 30, baseDt: 1 / 30, levels,
    tolerances: { minSep: TOL, snap0x: TOL, snap0z: TOL, snap1x: TOL, snap1z: TOL },
    scales: { snap0x: 22, snap0z: 22, snap1x: 22, snap1z: 22 },
    observables: (s) => ({
      minSep: s.minSep,
      pathLen: s.pathLen,
      meanArrive: s.arrive.reduce((acc, v) => acc + (v ?? 30), 0) / s.arrive.length,
      snap0x: s.snap[0][0], snap0z: s.snap[0][1],
      snap1x: s.snap[1][0], snap1z: s.snap[1][1],
    }),
  });
}

test('extended ladder reproduces the 18th-cycle levels exactly at dt 1/30, 1/60, 1/120', (t) => {
  const study = pileupStudy();
  const seps = study.runs.map((r) => r.obs.minSep);
  const pl = study.runs.map((r) => r.obs.pathLen);
  t.diagnostic(`minSep ladder ${seps.map((v) => v.toFixed(6)).join(' / ')} m; pathLen ${pl.map((v) => v.toFixed(2)).join(' / ')} m`);
  // The first three levels are the 18th cycle's published ladder —
  // the extension must reproduce them, not quietly change the scenario.
  assert.ok(Math.abs(seps[0] - 0.696909) < 1e-5 && Math.abs(seps[1] - 0.699276) < 1e-5 && Math.abs(seps[2] - 0.699835) < 1e-5, `minSep ${seps}`);
  assert.ok(Math.abs(pl[0] - 671.90) < 0.05 && Math.abs(pl[1] - 673.30) < 0.05 && Math.abs(pl[2] - 680.33) < 0.05, `pathLen ${pl}`);
});

test('geometric observables keep converging at dt 1/240: minSep rises to the radii sum, snapshot moves shrink', (t) => {
  const study = pileupStudy();
  const seps = study.runs.map((r) => r.obs.minSep);
  t.diagnostic(`minSep finest move ${(study.moves[2].minSep * 100).toFixed(4)}%, order ${study.orders[1].minSep.toFixed(2)}; snap finest moves ${JSON.stringify(Object.fromEntries(['snap0x', 'snap0z', 'snap1x', 'snap1z'].map((k) => [k, +(study.moves[2][k] * 100).toFixed(4)])))}%`);
  assert.equal(study.pass, true, JSON.stringify(study.moves[2]));
  assert.ok(seps[0] < seps[1] && seps[1] < seps[2] && seps[2] < seps[3], `minSep ladder not rising: ${seps}`);
  assert.ok(seps[3] <= RADII_SUM + 1e-9 && seps[3] >= RADII_SUM - 0.001, `finest minSep ${seps[3]}`);
  assert.ok(study.orders[1].minSep >= 1.5 && study.orders[1].minSep <= 2.8, `minSep new-pair order ${study.orders[1].minSep}`);
  for (const k of ['snap0x', 'snap0z', 'snap1x', 'snap1z']) {
    assert.ok(study.moves[2][k] < study.moves[1][k], `${k} finest move ${study.moves[2][k]} did not shrink vs ${study.moves[1][k]}`);
    assert.ok(study.moves[2][k] < 0.001, `${k} finest move ${(study.moves[2][k] * 100).toFixed(4)}%`);
  }
});

test('path length REVERSES at dt 1/240 but its move GROWS — non-monotonic, not convergence (pinned)', (t) => {
  const study = pileupStudy();
  const pl = study.runs.map((r) => r.obs.pathLen);
  const moves = study.moves.map((m) => m.pathLen);
  t.diagnostic(`pathLen ladder ${pl.map((v) => v.toFixed(2)).join(' / ')} m; moves ${moves.map((v) => (v * 100).toFixed(3) + '%').join(' -> ')}; new-pair order ${study.orders[1].pathLen.toFixed(2)}`);
  // Direction reversal: rising through 1/120, falling at 1/240.
  assert.ok(pl[0] < pl[1] && pl[1] < pl[2] && pl[3] < pl[2], `pathLen did not peak at 1/120: ${pl}`);
  // But the finest move EXCEEDS the 0.5% band and GROWS vs the
  // previous pair — a reversal with a growing move is oscillation /
  // dt-sensitivity, never convergence. If a future solver change
  // makes this integral converge, promote this test — that is its job.
  assert.ok(moves[2] > TOL, `pathLen finest move ${(moves[2] * 100).toFixed(3)}% should exceed the 0.5% band`);
  assert.ok(moves[2] > moves[1], `pathLen moves should grow on the new pair here: ${moves}`);
  assert.ok(study.orders[1].pathLen < 0, `pathLen new-pair order ${study.orders[1].pathLen} should be negative`);
});

test('mean arrival time REVERSES at dt 1/240 but its move GROWS — same verdict as path length (pinned)', (t) => {
  const study = pileupStudy();
  const ma = study.runs.map((r) => r.obs.meanArrive);
  const moves = study.moves.map((m) => m.meanArrive);
  t.diagnostic(`meanArrive ladder ${ma.map((v) => v.toFixed(3)).join(' / ')} s; moves ${moves.map((v) => (v * 100).toFixed(3) + '%').join(' -> ')}; new-pair order ${study.orders[1].meanArrive.toFixed(2)}`);
  assert.ok(ma[0] < ma[1] && ma[1] < ma[2] && ma[3] < ma[2], `meanArrive did not peak at 1/120: ${ma}`);
  assert.ok(moves[2] > TOL, `meanArrive finest move ${(moves[2] * 100).toFixed(3)}% should exceed the 0.5% band`);
  assert.ok(moves[2] > moves[1], `meanArrive moves should grow on the new pair here: ${moves}`);
  assert.ok(study.orders[1].meanArrive < 0, `meanArrive new-pair order ${study.orders[1].meanArrive} should be negative`);
});

test('conclusion bound: at dt 1/240 the integrals are FARTHER from settling than the geometry — spread check', (t) => {
  const study = pileupStudy();
  const pl = study.runs.map((r) => r.obs.pathLen);
  const spread = (Math.max(...pl) - Math.min(...pl)) / Math.min(...pl);
  t.diagnostic(`pathLen spread across the 4-level ladder: ${(spread * 100).toFixed(3)}%; minSep spread: ${((Math.max(...study.runs.map((r) => r.obs.minSep)) - Math.min(...study.runs.map((r) => r.obs.minSep))) * 1000).toFixed(3)} mm`);
  // Across the whole extended ladder the path integral wanders by
  // >1% while separation wanders by ~3 mm — the quantitative form of
  // the budgeting rule in the header.
  assert.ok(spread > 0.01, `pathLen ladder spread ${(spread * 100).toFixed(3)}%`);
  assert.ok(Math.max(...study.runs.map((r) => r.obs.minSep)) - Math.min(...study.runs.map((r) => r.obs.minSep)) < 0.005, 'minSep ladder spread should stay under 5 mm');
});

test('determinism: the extended study run twice yields identical observables and moves hash', () => {
  const a = pileupStudy(), b = pileupStudy();
  assert.deepEqual(a.runs.map((r) => r.obs), b.runs.map((r) => r.obs));
  assert.equal(stateHash(a.moves), stateHash(b.moves));
});

test('timing budget: one extended 4-level pile-up study under 5000 ms', (t) => {
  const t0 = performance.now();
  pileupStudy();
  const ms = performance.now() - t0;
  t.diagnostic(`extended pile-up study: ${ms.toFixed(1)} ms`);
  assert.ok(ms < 5000, `extended study took ${ms.toFixed(1)} ms`);
});
