// Simulation Standards cycle 2026-12-26 (9th) — SoA agent store (charter §8).
// Queue item 1 from the 8th cycle: soa-agents.js lived only in the
// standards-work tree. simkit-soa.js ports that proven copy into the
// canonical simkit-v2 tree next to simkit-orca.js (arithmetic unchanged),
// so the crowd pair is complete in one tree. This battery re-proves the
// numbers IN THIS TREE: bitwise AoS equivalence, radius counts, swap-remove
// semantics, capacity growth, velocity derivation, determinism hash x3 via
// simkit-replay (plus hash sensitivity), a SoA->ORCA composition smoke
// test for the woken few, and a timing budget at city scale.
// Citizens are semi-soul / wake-on-talk: this is a storage layout for the
// statistical hot loop. It claims nothing about minds or sentience.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SoaAgents, makeAosAgents, aosIntegrate, aosCountWithin } from './simkit-soa.js';
import { OrcaAgent, stepCrowd } from './simkit-orca.js';
import * as replay from './simkit-replay.js';

function seededInit(n, seed, extent = 200) {
  const rand = replay.seededRandom(seed);
  return Array.from({ length: n }, (_, i) => ({
    id: i, x: rand() * extent * 2 - extent, z: rand() * extent * 2 - extent,
    heading: rand() * Math.PI * 2, speed: 0.5 + rand() * 2, state: i % 4,
  }));
}
function fill(init, cap) {
  const s = new SoaAgents(cap ?? init.length);
  for (const a of init) s.add(a.id, a.x, a.z, a.heading, a.speed, a.state);
  return s;
}

test('add: velocity derives from heading/speed exactly; fields and state round-trip', () => {
  const s = new SoaAgents(4);
  const i = s.add(7, 3, -2, Math.PI / 3, 2.5, 3);
  assert.equal(i, 0); assert.equal(s.count, 1);
  assert.equal(s.vx[0], Math.sin(Math.PI / 3) * 2.5);
  assert.equal(s.vz[0], Math.cos(Math.PI / 3) * 2.5);
  assert.equal(s.id[0], 7); assert.equal(s.state[0], 3);
  assert.equal(s.x[0], 3); assert.equal(s.z[0], -2);
});

test('growth: adding past capacity doubles storage and preserves every field', (t) => {
  const init = seededInit(1000, 11);
  const s = fill(init, 4);
  assert.equal(s.count, 1000);
  assert.ok(s.capacity >= 1000, `capacity ${s.capacity}`);
  t.diagnostic(`capacity grew 4 -> ${s.capacity} for 1000 agents`);
  for (let i = 0; i < init.length; i++) {
    assert.equal(s.x[i], init[i].x); assert.equal(s.z[i], init[i].z);
    assert.equal(s.heading[i], init[i].heading); assert.equal(s.id[i], init[i].id);
    assert.equal(s.state[i], init[i].state);
  }
});

test('integrate is bitwise-identical to the AoS reference (500 agents x 600 steps)', () => {
  const init = seededInit(500, 7);
  const soa = fill(init, 512);
  const aos = makeAosAgents(init);
  const dt = 1 / 60;
  for (let s = 0; s < 600; s++) { soa.integrate(dt); aosIntegrate(aos, dt); }
  for (let i = 0; i < init.length; i++) {
    assert.equal(soa.x[i], aos[i].x, `x[${i}] bitwise`);
    assert.equal(soa.z[i], aos[i].z, `z[${i}] bitwise`);
    assert.equal(soa.vx[i], aos[i].vx, `vx[${i}] bitwise`);
    assert.equal(soa.vz[i], aos[i].vz, `vz[${i}] bitwise`);
  }
});

test('countWithin agrees with the AoS reference across centres and radii', () => {
  const init = seededInit(500, 7);
  const soa = fill(init, 512);
  const aos = makeAosAgents(init);
  for (const [cx, cz, r] of [[0, 0, 40], [50, -30, 25], [-120, 80, 60], [0, 0, 0], [999, 999, 10]]) {
    assert.equal(soa.countWithin(cx, cz, r), aosCountWithin(aos, cx, cz, r), `count at ${cx},${cz},${r}`);
  }
  assert.equal(soa.countWithin(999, 999, 10), 0);
});

test('swap-remove: middle removal moves the last agent intact; last removal is clean', () => {
  const s = new SoaAgents(4);
  s.add(10, 0, 0, 0, 1, 1); s.add(11, 1, 1, 0.5, 2, 2); s.add(12, 2, 2, 1, 3, 3);
  const moved = s.remove(0);
  assert.equal(s.count, 2); assert.equal(moved, 12);
  assert.deepEqual([s.id[0], s.id[1]].sort((a, b) => a - b), [11, 12]);
  // The moved agent (id 12) keeps all of its fields in its new slot.
  const slot = s.id[0] === 12 ? 0 : 1;
  assert.equal(s.x[slot], 2); assert.equal(s.z[slot], 2);
  assert.equal(s.heading[slot], 1); assert.equal(s.speed[slot], 3); assert.equal(s.state[slot], 3);
  // Removing the (new) last slot leaves the other agent untouched.
  s.remove(s.count - 1);
  assert.equal(s.count, 1);
  assert.ok(s.id[0] === 11 || s.id[0] === 12);
});

test('empty store: integrate and countWithin are no-ops', () => {
  const s = new SoaAgents(8);
  s.integrate(1 / 60);
  assert.equal(s.count, 0); assert.equal(s.countWithin(0, 0, 100), 0);
});

test('determinism: seeded 2000-agent run hashes identically x3; one heading change flips it', (t) => {
  const run = (perturb = false) => {
    const init = seededInit(2000, 99, 1000);
    if (perturb) init[0] = { ...init[0], heading: init[0].heading + 0.01 };
    const s = fill(init);
    for (let k = 0; k < 300; k++) s.integrate(1 / 60);
    return replay.stateHash([Array.from(s.x.subarray(0, s.count)), Array.from(s.z.subarray(0, s.count))]);
  };
  const h = run();
  t.diagnostic(`SoA 2000x300 final-state hash ${h}`);
  assert.equal(run(), h); assert.equal(run(), h);
  assert.notEqual(run(true), h, 'a real change must change the hash');
});

test('composition smoke: woken few materialised from the store run through ORCA collision-free', (t) => {
  // The intended composition, proven at smoke scale only: statistical
  // agents live in the store; the woken few are copied out as OrcaAgents,
  // stepped with stepCrowd, and their separation guarantee is ORCA's.
  const s = new SoaAgents(8);
  for (let i = 0; i < 8; i++) {
    const th = i * Math.PI / 4;
    s.add(i, 6 * Math.cos(th), 6 * Math.sin(th), th, 0, 0);
  }
  const agents = [], goals = [];
  for (let i = 0; i < s.count; i++) {
    agents.push(new OrcaAgent(s.id[i], s.x[i], s.z[i]));
    const th = (s.id[i] + 4) * Math.PI / 4;
    goals.push({ x: 6 * Math.cos(th), z: 6 * Math.sin(th) });
  }
  const DT = 1 / 30;
  let minSep = Infinity;
  for (let k = 0; k < 25 * 30; k++) {
    agents.forEach((a, i) => {
      const dx = goals[i].x - a.p.x, dz = goals[i].z - a.p.z, d = Math.hypot(dx, dz);
      const sp = d < 1e-6 ? 0 : Math.min(a.maxSpeed, d / DT);
      a.pref = d < 1e-6 ? { x: 0, z: 0 } : { x: dx / d * sp, z: dz / d * sp };
    });
    const m = stepCrowd(agents, DT);
    if (m < minSep) minSep = m;
  }
  t.diagnostic(`SoA->ORCA antipodal min separation ${minSep.toFixed(3)} m vs radii sum 0.700`);
  assert.ok(minSep >= 0.7 - 0.01, `min separation ${minSep}`);
  agents.forEach((a, i) => assert.ok(Math.hypot(a.p.x - goals[i].x, a.p.z - goals[i].z) <= 0.75, `agent ${i} arrived`));
});

test('timing budget: 5000 agents x 120 steps + 50 radius scans under 500 ms', (t) => {
  const init = seededInit(5000, 99, 1000);
  const soa = fill(init);
  const aos = makeAosAgents(init);
  const dt = 1 / 60;
  let t0 = performance.now();
  for (let k = 0; k < 120; k++) soa.integrate(dt);
  let scan = 0; for (let q = 0; q < 50; q++) scan += soa.countWithin(q * 17 - 400, q * 11 - 300, 60);
  const soaMs = performance.now() - t0;
  t0 = performance.now();
  for (let k = 0; k < 120; k++) aosIntegrate(aos, dt);
  let scan2 = 0; for (let q = 0; q < 50; q++) scan2 += aosCountWithin(aos, q * 17 - 400, q * 11 - 300, 60);
  const aosMs = performance.now() - t0;
  assert.equal(scan, scan2, 'scan results identical');
  t.diagnostic(`SoA ${soaMs.toFixed(1)} ms vs AoS ${aosMs.toFixed(1)} ms (5000 x 120 steps + 50 scans)`);
  assert.ok(soaMs < 500, `SoA workload took ${soaMs.toFixed(1)} ms`);
});
