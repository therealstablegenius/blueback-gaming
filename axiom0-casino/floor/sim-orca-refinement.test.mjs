// Simulation Standards cycle 2026-12-26 (18th) — step-refinement,
// second application: the ORCA crowd step (charter §5 + §7, VV&A).
// Queue item 2 from the 17th cycle. The 16th cycle's shared harness
// (simkit-refinement.js) was proven on ODE-style cores (yard, flight)
// whose observables are final-state values. ORCA is a different animal:
// it is VELOCITY-discrete — each step solves for a velocity, then
// integrates it — so whether its answers converge as dt halves was a
// real open question, and final positions cannot answer it: the
// arrival clamp in prefToward (pref = min(maxSpeed, dist/dt)) lands
// agents EXACTLY on their goals at every dt, so final error saturates
// at ~0 and "converges" trivially. This battery therefore observes the
// TRAJECTORY: positions snapshotted at a fixed physical time (t = 4 s),
// the trajectory minimum separation, total path length, and mean first-
// arrival time (0.05 m band). Stated tolerance for the feasible
// scenarios: 0.5% (0.005) relative move on the finest pair
// (dt 1/60 -> 1/120, base 1/30 — the agents battery's own step),
// judged against stated scales for zero-crossing observables.
// Findings, stated up front (detail in the tests):
//  (1) Feasible scenarios (head-on pair, 8-agent antipodal) CONVERGE:
//      snapshot positions move ~first order (observed orders
//      0.9-1.3), every trajectory observable inside the 0.5% band
//      with margin (largest snapshot finest move 0.023%, antipodal
//      snap0x, judged against the stated span scale), min separation
//      converges to the radii sum from above.
//  (2) The infeasible pile-up (32 agents through one centre point,
//      LP3 least-penetration regime) converges GEOMETRICALLY —
//      snapshot positions <= 0.17% finest move, min separation rises
//      0.6969 -> 0.6993 -> 0.6998 m toward the 0.700 radii sum
//      (observed order ~2.1) — but its trajectory INTEGRALS do not
//      converge on this ladder: path length's finest move is 1.03%
//      and GROWS per halving (order -2.3), and mean arrival time
//      drifts +1.8%. Finer steps spend more steps in the LP3 shuffle
//      and walk farther doing it. That is pinned by a characterization
//      test below, not hidden: any future citizen integration that
//      budgets effort by path length or arrival time in dense crowds
//      must know those numbers are dt-sensitive in the LP3 regime,
//      while positions and separation are not.
//  (3) Arrival time is a discrete event: its resolution is one step.
//      The head-on coarse level reads exactly one coarse step later
//      than the finer levels, which then agree exactly — quantization,
//      not non-convergence, and the battery says so by name.
// Calculation verification only (V&V 10 style): convergence to the
// model's own continuous answer, never calibration to real pedestrians.
// Citizens are semi-soul / wake-on-talk; this is a movement layer only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OrcaAgent, stepCrowd } from './simkit-orca.js';
import { refinementStudy } from './simkit-refinement.js';
import { stateHash, seededRandom } from './simkit-replay.js';

const RADII_SUM = 0.7;
const SNAP_T = 4; // fixed physical snapshot time (s) for trajectory positions
const TOL = 0.005; // stated tolerance: 0.5% finest-pair move

function prefToward(a, goal, dt) {
  const dx = goal.x - a.p.x, dz = goal.z - a.p.z, d = Math.hypot(dx, dz);
  if (d < 1e-6) return { x: 0, z: 0 };
  const s = Math.min(a.maxSpeed, d / dt);
  return { x: dx / d * s, z: dz / d * s };
}

// One crowd scenario as a refinement-study subject. The wrapper state
// records trajectory observables as the run proceeds (min separation,
// path length, first-arrival times, the t = SNAP_T snapshot); the
// harness's observables() then reads them off the final state.
function crowdStudy(name, build, duration, tolerances, scales) {
  return refinementStudy({
    name,
    start: () => {
      const { agents, goals } = build();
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
    duration, baseDt: 1 / 30, levels: [1, 2, 4],
    tolerances, scales,
    observables: (s) => ({
      meanErr: s.agents.reduce((acc, a, i) => acc + Math.hypot(a.p.x - s.goals[i].x, a.p.z - s.goals[i].z), 0) / s.agents.length,
      minSep: s.minSep,
      pathLen: s.pathLen,
      meanArrive: s.arrive.reduce((acc, v) => acc + (v ?? duration), 0) / s.arrive.length,
      snap0x: s.snap[0][0], snap0z: s.snap[0][1],
      snap1x: s.snap[1][0], snap1z: s.snap[1][1],
    }),
  });
}

const headOnBuild = () => ({
  agents: [new OrcaAgent(0, -5, 0), new OrcaAgent(1, 5, 0)],
  goals: [{ x: 5, z: 0 }, { x: -5, z: 0 }],
});
const antipodalBuild = () => ({
  agents: Array.from({ length: 8 }, (_, i) => {
    const th = i * Math.PI / 4;
    return new OrcaAgent(i, 6 * Math.cos(th), 6 * Math.sin(th));
  }),
  goals: Array.from({ length: 8 }, (_, i) => {
    const th = (i + 4) * Math.PI / 4;
    return { x: 6 * Math.cos(th), z: 6 * Math.sin(th) };
  }),
});
const pileupBuild = () => {
  const rand = seededRandom(1234);
  const agents = [], goals = [];
  for (let i = 0; i < 32; i++) {
    const th = (i / 32) * Math.PI * 2, r = 9 + rand() * 2;
    agents.push(new OrcaAgent(i, r * Math.cos(th), r * Math.sin(th), 0.35, 1.2 + rand() * 0.4));
    goals.push({ x: -r * Math.cos(th), z: -r * Math.sin(th) });
  }
  return { agents, goals };
};

// Feasible-scenario tolerance set: every trajectory observable judged
// at 0.5%; scales are the scenario span (positions / final error) and
// the duration (arrival time), so zero-crossers are judged fairly.
const feasibleTol = (span, duration) => ({
  tolerances: { meanErr: TOL, minSep: TOL, pathLen: TOL, meanArrive: TOL, snap0x: TOL, snap0z: TOL, snap1x: TOL, snap1z: TOL },
  scales: { meanErr: span, snap0x: span, snap0z: span, snap1x: span, snap1z: span, meanArrive: duration },
});

test('head-on pair: trajectory observables converge at 0.5%, snapshot positions ~first order', (t) => {
  const study = crowdStudy('orca-head-on', headOnBuild, 15, ...Object.values(feasibleTol(10, 15)));
  t.diagnostic(`head-on: minSep ladder ${study.runs.map((r) => r.obs.minSep.toFixed(6)).join(' / ')} m; snap0 finest moves x ${(study.moves[1].snap0x * 100).toFixed(4)}% / z ${(study.moves[1].snap0z * 100).toFixed(4)}%; snap orders ${study.orders[0].snap0x.toFixed(2)} / ${study.orders[0].snap0z.toFixed(2)}; pathLen ${study.runs.map((r) => r.obs.pathLen.toFixed(3)).join(' / ')} m`);
  assert.equal(study.pass, true, JSON.stringify(study.moves[1]));
  // separation converges to the radii sum from above at every level
  for (const r of study.runs) assert.ok(r.obs.minSep >= RADII_SUM - 0.001, `minSep ${r.obs.minSep}`);
  // snapshot positions converge at roughly first order (velocity sampled
  // per step, positions integrated — the expected rate for this scheme)
  assert.ok(study.orders[0].snap0x >= 0.5 && study.orders[0].snap0x <= 1.5, `snap0x order ${study.orders[0].snap0x}`);
  assert.ok(study.orders[0].snap0z >= 0.5 && study.orders[0].snap0z <= 1.5, `snap0z order ${study.orders[0].snap0z}`);
  // arrival happened at every level (final error saturated by the clamp)
  assert.ok(study.runs[2].obs.meanErr < 1e-3, `final meanErr ${study.runs[2].obs.meanErr}`);
});

test('arrival time is step-quantized: coarse level one step late, finer levels agree exactly', (t) => {
  const study = crowdStudy('orca-head-on-arrive', headOnBuild, 15, {}, {});
  const [c, m, f] = study.runs.map((r) => r.obs.meanArrive);
  t.diagnostic(`meanArrive ladder ${c.toFixed(4)} / ${m.toFixed(4)} / ${f.toFixed(4)} s (coarse dt 1/30)`);
  // the coarse reading sits within one coarse step of the fine reading,
  // and the two finer levels agree to float-accumulation noise in the
  // t += dt clock (measured difference ~1e-13 s, far below either
  // step quantum). Quantization, named as such.
  assert.ok(Math.abs(c - f) <= 1 / 30 + 1e-9, `coarse-fine arrival gap ${Math.abs(c - f)}`);
  assert.ok(Math.abs(m - f) < 1e-9, `finer levels disagree by ${Math.abs(m - f)} s`);
});

test('8-agent antipodal: trajectory observables converge at 0.5%', (t) => {
  const study = crowdStudy('orca-antipodal', antipodalBuild, 25, ...Object.values(feasibleTol(12, 25)));
  t.diagnostic(`antipodal: minSep ladder ${study.runs.map((r) => r.obs.minSep.toFixed(6)).join(' / ')} m; snap0x finest move ${(study.moves[1].snap0x * 100).toFixed(4)}% (order ${study.orders[0].snap0x.toFixed(2)}); pathLen finest move ${(study.moves[1].pathLen * 100).toFixed(4)}%`);
  assert.equal(study.pass, true, JSON.stringify(study.moves[1]));
  for (const r of study.runs) assert.ok(r.obs.minSep >= RADII_SUM - 0.001, `minSep ${r.obs.minSep}`);
  assert.ok(study.runs[2].obs.meanErr < 1e-3, 'all agents arrived at the finest level');
});

test('pile-up (LP3 regime): positions and separation converge — minSep rises toward the radii sum, order ~2', (t) => {
  // Only the GEOMETRIC observables carry tolerances here; pathLen and
  // meanArrive are deliberately untolerated (verdict null) and are
  // pinned by the characterization test below.
  const study = crowdStudy('orca-pileup-geom', pileupBuild, 30,
    { minSep: TOL, snap0x: TOL, snap0z: TOL, snap1x: TOL, snap1z: TOL, meanErr: TOL },
    { snap0x: 22, snap0z: 22, snap1x: 22, snap1z: 22, meanErr: 22 });
  const seps = study.runs.map((r) => r.obs.minSep);
  t.diagnostic(`pile-up: minSep ladder ${seps.map((v) => v.toFixed(6)).join(' / ')} m (order ${study.orders[0].minSep.toFixed(2)}); snap finest moves ${JSON.stringify(Object.fromEntries(['snap0x', 'snap0z', 'snap1x', 'snap1z'].map((k) => [k, +(study.moves[1][k] * 100).toFixed(4)])))}%`);
  assert.equal(study.pass, true, JSON.stringify(study.moves[1]));
  assert.equal(study.verdict.pathLen, null, 'pathLen carries no tolerance in this regime — see characterization test');
  assert.equal(study.verdict.meanArrive, null, 'meanArrive carries no tolerance in this regime — see characterization test');
  // min separation RISES toward the radii sum as dt refines (the coarse
  // step's LP3 shuffle is the least accurate), never exceeding it here
  assert.ok(seps[0] < seps[1] && seps[1] < seps[2], `minSep ladder not rising: ${seps}`);
  assert.ok(seps[2] <= RADII_SUM + 1e-9 && seps[2] >= RADII_SUM - 0.005, `finest minSep ${seps[2]}`);
  assert.ok(study.orders[0].minSep >= 1.5 && study.orders[0].minSep <= 2.6, `minSep order ${study.orders[0].minSep}`);
  assert.ok(study.runs[2].obs.meanErr < 1e-3, 'all pile-up agents still arrive at the finest level');
});

test('pile-up characterization: path length and arrival time do NOT converge on this ladder (pinned, not hidden)', (t) => {
  const study = crowdStudy('orca-pileup-integrals', pileupBuild, 30, {}, {});
  const pl = study.moves.map((m) => m.pathLen), ma = study.moves.map((m) => m.meanArrive);
  t.diagnostic(`pile-up integrals: pathLen ladder ${study.runs.map((r) => r.obs.pathLen.toFixed(2)).join(' / ')} m, moves ${(pl[0] * 100).toFixed(3)}% -> ${(pl[1] * 100).toFixed(3)}% (order ${study.orders[0].pathLen.toFixed(2)}); meanArrive ${study.runs.map((r) => r.obs.meanArrive.toFixed(3)).join(' / ')} s, finest move ${(ma[1] * 100).toFixed(3)}%`);
  // finest-pair moves EXCEED the 0.5% band the feasible scenarios pass,
  // and the path-length move GROWS per halving (negative observed
  // order): on dt in [1/30, 1/120] these integrals are dt-sensitive in
  // the LP3 regime. If a future solver change makes them converge,
  // this test must be promoted to a pass test — that is its job.
  assert.ok(pl[1] > TOL, `pathLen finest move ${(pl[1] * 100).toFixed(3)}% should exceed the 0.5% band`);
  assert.ok(pl[1] > pl[0], `pathLen moves should grow per halving here: ${pl}`);
  assert.ok(study.orders[0].pathLen < 0, `pathLen order ${study.orders[0].pathLen} should be negative`);
  assert.ok(ma[1] > TOL, `meanArrive finest move ${(ma[1] * 100).toFixed(3)}% should exceed the 0.5% band`);
});

test('determinism: the same crowd study run twice yields identical observables and moves hash', () => {
  const mk = () => crowdStudy('orca-det', antipodalBuild, 25, {}, {});
  const a = mk(), b = mk();
  assert.deepEqual(a.runs.map((r) => r.obs), b.runs.map((r) => r.obs));
  assert.equal(stateHash(a.moves), stateHash(b.moves));
});

test('timing budget: head-on + antipodal + pile-up studies together under 3000 ms', (t) => {
  // The pile-up study alone is ~0.5 s solo (32 agents x 6,300 steps
  // across the ladder, LP3 active); the budget is stated for the whole
  // battery so a load flake reads as a flake, not a regression.
  const t0 = performance.now();
  crowdStudy('orca-t1', headOnBuild, 15, {}, {});
  crowdStudy('orca-t2', antipodalBuild, 25, {}, {});
  crowdStudy('orca-t3', pileupBuild, 30, {}, {});
  const ms = performance.now() - t0;
  t.diagnostic(`three crowd studies: ${ms.toFixed(1)} ms`);
  assert.ok(ms < 3000, `three studies took ${ms.toFixed(1)} ms`);
});
