// Simulation Standards cycle 2026-12-26 (5th) — agents/crowds (charter §5).
// Before this cycle the simkit-v2 tree had NO crowd-avoidance module
// (audit: Agents/crowds 1, design-guide): the charter's ORCA entry was
// proven only in the standards-work tree. simkit-orca.js ports that proven
// RVO2/ORCA solver into the canonical tree (math unchanged) and adds
// stepCrowd, the snapshot-compute-apply crowd step Cycle 1 proved
// necessary. This battery re-proves the numbers IN THIS TREE:
// head-on and antipodal collision-freedom + arrival, determinism hash x3
// (via the simkit-replay canonical hash), neighbour-order invariance,
// max-speed bound under a seeded dense crossing, overlap separation,
// the keep-right tie-break vs the documented pure-ORCA symmetry deadlock,
// and a timing budget at crowd scale.
// Citizens are semi-soul / wake-on-talk: this is a movement layer for
// discs on a plane. It claims nothing about minds or sentience.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OrcaAgent, stepCrowd } from './simkit-orca.js';
import * as replay from './simkit-replay.js';

const DT = 1 / 30;
const RADII_SUM = 0.7; // two default agents: 0.35 + 0.35

function prefToward(a, goal, dt) {
  const dx = goal.x - a.p.x, dz = goal.z - a.p.z, d = Math.hypot(dx, dz);
  if (d < 1e-6) return { x: 0, z: 0 };
  const s = Math.min(a.maxSpeed, d / dt);
  return { x: dx / d * s, z: dz / d * s };
}

// Drive agents to goals through stepCrowd (snapshot semantics); track the
// worst separation seen after any step.
function runCrowd(agents, goals, seconds, opts = {}) {
  let minSep = Infinity;
  const steps = Math.round(seconds / DT);
  for (let s = 0; s < steps; s++) {
    agents.forEach((a, i) => { a.pref = prefToward(a, goals[i], DT); });
    const m = stepCrowd(agents, DT, opts);
    if (m < minSep) minSep = m;
  }
  return minSep;
}

const distTo = (a, g) => Math.hypot(a.p.x - g.x, a.p.z - g.z);

test('no neighbours: chosen velocity is the preferred velocity, clamped to maxSpeed', () => {
  const a = new OrcaAgent(0, 0, 0);
  a.pref = { x: 0.5, z: -0.25 };
  // keepRight 0 isolates the solver: with no neighbours and no bias the
  // preferred velocity comes back exact.
  const v = a.computeVelocity([], 2.0, DT, 0);
  assert.ok(Math.abs(v.x - 0.5) < 1e-12 && Math.abs(v.z + 0.25) < 1e-12, `v=${v.x},${v.z}`);
  // With the default bias, the no-neighbour velocity is the biased target
  // (pref shifted right by keepRight*|pref|) — stated behaviour, not drift.
  const vb = a.computeVelocity([]);
  assert.ok(Math.abs(vb.x - 0.475) < 1e-9 && Math.abs(vb.z + 0.3) < 1e-9, `biased v=${vb.x},${vb.z}`);
  a.pref = { x: 10, z: 0 }; // far over maxSpeed 1.4
  const vc = a.computeVelocity([]);
  assert.ok(Math.abs(Math.hypot(vc.x, vc.z) - 1.4) < 1e-9, `clamped speed ${Math.hypot(vc.x, vc.z)}`);
});

test('head-on swap: collision-free (min sep >= radii sum) and both agents arrive', (t) => {
  const a = new OrcaAgent(0, -5, 0), b = new OrcaAgent(1, 5, 0);
  const goals = [{ x: 5, z: 0 }, { x: -5, z: 0 }];
  const minSep = runCrowd([a, b], goals, 15);
  t.diagnostic(`head-on min separation ${minSep.toFixed(3)} m vs radii sum ${RADII_SUM}`);
  assert.ok(minSep >= RADII_SUM - 0.01, `min separation ${minSep}`);
  assert.ok(distTo(a, goals[0]) <= 0.6 && distTo(b, goals[1]) <= 0.6, 'both arrived');
});

test('8-agent antipodal circle swap: collision-free and every agent arrives', (t) => {
  const agents = Array.from({ length: 8 }, (_, i) => {
    const th = i * Math.PI / 4;
    return new OrcaAgent(i, 6 * Math.cos(th), 6 * Math.sin(th));
  });
  const goals = Array.from({ length: 8 }, (_, i) => {
    const th = (i + 4) * Math.PI / 4;
    return { x: 6 * Math.cos(th), z: 6 * Math.sin(th) };
  });
  const minSep = runCrowd(agents, goals, 25);
  t.diagnostic(`circle min separation ${minSep.toFixed(3)} m vs radii sum ${RADII_SUM}`);
  assert.ok(minSep >= RADII_SUM - 0.01, `min separation ${minSep}`);
  agents.forEach((a, i) => assert.ok(distTo(a, goals[i]) <= 0.75, `agent ${i} arrived (${distTo(a, goals[i]).toFixed(2)})`));
});

test('determinism: antipodal run replays to the same canonical hash x3', () => {
  const run = () => {
    const agents = Array.from({ length: 8 }, (_, i) => {
      const th = i * Math.PI / 4;
      return new OrcaAgent(i, 6 * Math.cos(th), 6 * Math.sin(th));
    });
    const goals = Array.from({ length: 8 }, (_, i) => {
      const th = (i + 4) * Math.PI / 4;
      return { x: 6 * Math.cos(th), z: 6 * Math.sin(th) };
    });
    runCrowd(agents, goals, 25);
    return replay.stateHash(agents.map((a) => [a.p.x, a.p.z, a.v.x, a.v.z]));
  };
  const h = run();
  assert.equal(run(), h); assert.equal(run(), h);
});

test('neighbour order invariance: shuffled neighbour list gives the identical velocity', () => {
  const mk = () => [
    new OrcaAgent(0, 0, 0), new OrcaAgent(1, 1.5, 0.4), new OrcaAgent(2, -1, 1.2),
    new OrcaAgent(3, 0.8, -1.4), new OrcaAgent(4, 2.5, 2.5),
  ];
  const run = (order) => {
    const agents = mk();
    agents[0].pref = { x: 1.2, z: 0.3 };
    const near = order.map((i) => agents[i]);
    return agents[0].computeVelocity(near, 2.0, DT);
  };
  const v1 = run([1, 2, 3, 4]);
  const v2 = run([4, 2, 1, 3]); // computeVelocity sorts by id internally
  assert.equal(v1.x, v2.x); assert.equal(v1.z, v2.z);
});

test('keep-right breaks the symmetry deadlock pure ORCA falls into', (t) => {
  // Pure ORCA (keepRight 0), exactly head-on: the pair parks at the
  // midpoint — Cycle 1's documented failure. Distance-to-goal stays large.
  const stuck = [new OrcaAgent(0, -5, 0), new OrcaAgent(1, 5, 0)];
  const goals = [{ x: 5, z: 0 }, { x: -5, z: 0 }];
  runCrowd(stuck, goals, 15, { keepRight: 0 });
  const stuckErr = Math.max(distTo(stuck[0], goals[0]), distTo(stuck[1], goals[1]));
  // With the default keep-right bias the same setup arrives (head-on test).
  const free = [new OrcaAgent(0, -5, 0), new OrcaAgent(1, 5, 0)];
  runCrowd(free, goals, 15);
  const freeErr = Math.max(distTo(free[0], goals[0]), distTo(free[1], goals[1]));
  t.diagnostic(`symmetry: keepRight 0 final error ${stuckErr.toFixed(2)} m vs keepRight 0.1 error ${freeErr.toFixed(2)} m`);
  assert.ok(stuckErr > 2, `pure ORCA should stall head-on (err ${stuckErr})`);
  assert.ok(freeErr <= 0.6, `keep-right should arrive (err ${freeErr})`);
});

test('overlap recovery: agents starting overlapped separate to >= radii sum', () => {
  const agents = [new OrcaAgent(0, 0, 0), new OrcaAgent(1, 0.3, 0)]; // 0.3 < 0.7 radii sum
  agents[0].pref = { x: -1, z: 0 };
  agents[1].pref = { x: 1, z: 0 };
  let sep = 0;
  for (let s = 0; s < 90; s++) sep = stepCrowd(agents, DT);
  assert.ok(sep >= RADII_SUM - 0.01, `separation after 3 s ${sep.toFixed(3)}`);
});

test('dense two-way sidewalk flow: separation holds at the radii sum, speed bound every step', (t) => {
  // The citizen-shaped scenario: two opposing lanes (keep-right side each),
  // goals ping-pong on arrival so the flow is continuous and never piles
  // up at an endpoint. 32 agents, 40 s.
  const rand = replay.seededRandom(42);
  const N = 32;
  const agents = [], goals = [];
  for (let i = 0; i < N; i++) {
    const east = i % 2 === 0;
    const x = -18 + (i >> 1) * 3.6 + rand() * 1.2, z = east ? -1.1 : 1.1;
    agents.push(new OrcaAgent(i, x, z, 0.35, 1.3));
    goals.push({ x: east ? 22 : -22, z });
  }
  let minSep = Infinity, trips = 0;
  for (let s = 0; s < 40 * 30; s++) {
    agents.forEach((a, i) => {
      if (Math.abs(a.p.x - goals[i].x) <= 1.2) { goals[i] = { x: -goals[i].x, z: goals[i].z }; trips++; }
      a.pref = prefToward(a, goals[i], DT);
    });
    const m = stepCrowd(agents, DT);
    if (m < minSep) minSep = m;
    for (const a of agents) {
      assert.ok(Math.hypot(a.v.x, a.v.z) <= a.maxSpeed + 1e-9, `agent ${a.id} over maxSpeed`);
    }
  }
  t.diagnostic(`sidewalk flow: min separation ${minSep.toFixed(3)} m over 40 s; completed trips ${trips}`);
  assert.ok(minSep >= RADII_SUM - 0.01, `min separation ${minSep}`);
  assert.ok(trips >= 20, `flow stalled: only ${trips} trips`);
});

test('exact-centre antipodal pile-up: LP3 fallback holds separation at the radii sum (promoted)', (t) => {
  // 32 agents sent through the exact same centre point at once: the ORCA
  // linear program goes infeasible in the pile-up. Before the LP3
  // least-penetration fallback (7th cycle) this was a characterized
  // limitation at min separation 0.069 m; with LP3 it holds at the radii
  // sum within the same 0.01 m tolerance the other crowd tests use
  // (measured 0.697 m at seed 1234). Promoted from characterization to
  // pass test per the audit queue, exactly as that test instructed.
  const rand = replay.seededRandom(1234);
  const N = 32;
  const agents = [], goals = [];
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2, r = 9 + rand() * 2;
    agents.push(new OrcaAgent(i, r * Math.cos(th), r * Math.sin(th), 0.35, 1.2 + rand() * 0.4));
    goals.push({ x: -r * Math.cos(th), z: -r * Math.sin(th) });
  }
  const minSep = runCrowd(agents, goals, 30);
  t.diagnostic(`antipodal pile-up min separation ${minSep.toFixed(3)} m (radii sum ${RADII_SUM})`);
  assert.ok(minSep >= RADII_SUM - 0.01, `min separation ${minSep}`);
  agents.forEach((a, i) => assert.ok(distTo(a, goals[i]) <= 1.0, `agent ${i} arrives (liveness holds)`));
});

test('stepCrowd snapshot semantics: result independent of agent array order', () => {
  // Same physical crowd, agents listed in reverse id order: because
  // velocities come from one snapshot and neighbours sort by id, final
  // positions per id must match the forward-order run exactly.
  const build = (reverse) => {
    const agents = Array.from({ length: 6 }, (_, i) => {
      const th = i * Math.PI / 3;
      return new OrcaAgent(i, 5 * Math.cos(th), 5 * Math.sin(th));
    });
    const goals = new Map(agents.map((a, i) => {
      const th = (i + 3) * Math.PI / 3;
      return [a.id, { x: 5 * Math.cos(th), z: 5 * Math.sin(th) }];
    }));
    const list = reverse ? [...agents].reverse() : agents;
    for (let s = 0; s < 450; s++) {
      list.forEach((a) => { a.pref = prefToward(a, goals.get(a.id), DT); });
      stepCrowd(list, DT);
    }
    return new Map(agents.map((a) => [a.id, [a.p.x, a.p.z]]));
  };
  const fwd = build(false), rev = build(true);
  for (const [id, p] of fwd) {
    const q = rev.get(id);
    assert.ok(Math.abs(p[0] - q[0]) < 1e-12 && Math.abs(p[1] - q[1]) < 1e-12, `agent ${id} order-dependent`);
  }
});

test('timing budget: 64 agents x 300 steps of stepCrowd under 500 ms', (t) => {
  const rand = replay.seededRandom(77);
  const agents = Array.from({ length: 64 }, (_, i) =>
    new OrcaAgent(i, rand() * 40 - 20, rand() * 40 - 20, 0.35, 1.4));
  agents.forEach((a) => { a.pref = { x: 1, z: 0.2 }; });
  const t0 = performance.now();
  for (let s = 0; s < 300; s++) stepCrowd(agents, DT);
  const ms = performance.now() - t0;
  t.diagnostic(`64 agents x 300 steps: ${ms.toFixed(1)} ms`);
  assert.ok(ms < 500, `crowd step took ${ms.toFixed(1)} ms`);
});
