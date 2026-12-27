// Simulation Standards cycle 2026-12-26 (17th) — multi-trailer start
// geometry fix (physics, charter §1; audit queue item 1 from the 16th
// cycle). Root cause, proven by the 16th cycle's refinement
// characterization: yardStart placed every trailer at the same absolute
// descriptor coordinate (z = tr.rear + 1.75 in the staging layout, whose
// trailer descriptors carry identical dimensions) and never placed a
// dolly at all (the dolly lookup used tr.n, which the staging layout
// does not carry). The second trailer therefore sat AHEAD of the first
// trailer's hitch point; yardStep's first yaw snap read the direction
// to that hitch as 180 deg, and doubles/triples rigs tripped the 65 deg
// articulation limit on their first step, from standstill and at preset
// speed alike — every multi-trailer replay hash to that date described
// a rig that never drove. The fix (simkit-dynamics.js yardStart):
// follower locals are descriptor differences (lengths, invariant under
// placement) and positions are built cumulatively down the chain —
// each follower starts exactly at the previous part's hitch point
// minus its drawbar, yaw 0 — with the dolly after trailer i indexed by
// loop position (descriptor `n` honoured when present). yardStep is
// untouched. This battery proves: the initial condition satisfies
// yardStep's own hitch constraint exactly, the chain composition is
// tractor/trailer/dolly alternating, the first step articulates 0 deg,
// doubles and triples DRIVE from standstill, a preset-speed triples
// rig brakes to a stop like a single (the 11th cycle's quirk, closed),
// replay determinism x3 with the new hashes recorded, and the single
// rig's replay hash is UNCHANGED from its pre-fix value (c37943fc for
// this battery's log — the fix moves only the rigs that were broken).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dyn from './simkit-dynamics.js';
import * as replay from './simkit-replay.js';

const DT = 1 / 60;
const DRIVE_LOG = Array.from({ length: 600 }, (_, i) => ({
  throttle: i < 180 ? 0.6 : i < 360 ? 0.3 : 0,
  steer: i >= 120 && i < 240 ? 0.4 : 0,
  brake: i >= 480,
}));
const HASH_LOG = Array.from({ length: 240 }, (_, i) => ({ throttle: i < 60 ? 0.6 : 0, steer: Math.sin(i / 30) * 0.4, brake: i >= 200 }));
const HASH_ENV = { seed: 4, surface: 0.8, load: 0.5 };
const runHash = (kind) => replay.replay({
  start: () => dyn.yardStartEx(kind, HASH_ENV),
  step: (s, input, dt) => dyn.yardStepEx(s, input, dt),
  inputLog: HASH_LOG, dt: DT,
}).hash;

test('initial condition: every follower sits exactly on the hitch constraint (distance == drawbar, yaw 0)', () => {
  for (const kind of ['single', 'doubles', 'triples']) {
    const s = dyn.yardStart(kind);
    for (let i = 1; i < s.parts.length; i++) {
      const prev = s.parts[i - 1], p = s.parts[i];
      const hx = prev.x + Math.sin(prev.yaw) * prev.hitch, hz = prev.z + Math.cos(prev.yaw) * prev.hitch;
      const d = Math.hypot(hx - p.x, hz - p.z);
      assert.ok(Math.abs(d - p.drawbar) < 1e-9, `${kind} part ${i}: hitch distance ${d} != drawbar ${p.drawbar}`);
      assert.equal(p.yaw, 0, `${kind} part ${i} yaw`);
      // Behind the previous part's HITCH point (not its origin — the
      // tractor's origin sits behind its own hitch, so trailer 1's
      // origin is legitimately ahead of the tractor's).
      assert.ok(p.z < hz, `${kind} part ${i} must sit behind part ${i - 1}'s hitch point (z ${p.z} !< ${hz})`);
    }
  }
});

test('chain composition: dollies alternate between trailers (none missing, none extra)', () => {
  assert.deepEqual(dyn.yardStart('single').parts.map((p) => p.kind), ['tractor', 'trailer']);
  assert.deepEqual(dyn.yardStart('doubles').parts.map((p) => p.kind), ['tractor', 'trailer', 'dolly', 'trailer']);
  assert.deepEqual(dyn.yardStart('triples').parts.map((p) => p.kind), ['tractor', 'trailer', 'dolly', 'trailer', 'dolly', 'trailer']);
});

test('first step from standstill: articulation exactly 0 deg and the rig is not stopped (all kinds)', () => {
  for (const kind of ['single', 'doubles', 'triples']) {
    const s = dyn.yardStartEx(kind, { surface: 0.85, load: 0.5, seed: 3 });
    dyn.yardStepEx(s, { throttle: 0.6 }, DT, []);
    assert.equal(s.maxArt, 0, `${kind} first-step articulation`);
    assert.equal(s.stopped, false, `${kind} must not trip the articulation limit on step one`);
  }
});

test('standstill drive: doubles and triples actually drive 10 s (distance > 20 m, no articulation stop)', (t) => {
  for (const kind of ['doubles', 'triples']) {
    const s = dyn.yardStartEx(kind, { surface: 0.85, load: 0.5, seed: 3 });
    for (const input of DRIVE_LOG) dyn.yardStepEx(s, input, DT, []);
    t.diagnostic(`${kind}: distance ${s.distance.toFixed(3)} m, maxArt ${s.maxArt.toFixed(3)} deg, stopped ${s.stopped}`);
    assert.ok(s.distance > 20, `${kind} drove only ${s.distance} m`);
    assert.equal(s.stopped, false, `${kind} stopped: ${s.reason || ''}`);
    assert.ok(s.maxArt < 10, `${kind} maxArt ${s.maxArt} deg — a driven rig, not a folded one`);
  }
});

test('preset-speed braking: a triples rig preset to 8 brakes to a stop like a single (11th-cycle quirk closed)', () => {
  const stop = (kind) => {
    const s = dyn.yardStartEx(kind, {});
    s.speed = 8;
    let n = 0;
    while (s.speed > 0 && n++ < 2000) dyn.yardStepEx(s, { brake: true }, DT, []);
    return s;
  };
  const single = stop('single'), triples = stop('triples');
  assert.equal(triples.stopped, false, `triples stopped by fault: ${triples.reason || ''}`);
  assert.ok(Math.abs(triples.distance - single.distance) < 1e-9, `triples ${triples.distance} vs single ${single.distance}`);
  assert.ok(Math.abs(single.distance - 5.029) < 0.001, `single baseline cell unchanged at ${single.distance} m (2nd-cycle physics battery)`);
});

test('determinism: doubles/triples 240-step replay hashes identical x3; single hash unchanged from pre-fix', (t) => {
  const hDoubles = runHash('doubles'), hTriples = runHash('triples'), hSingle = runHash('single');
  t.diagnostic(`240-step hashes: single ${hSingle}, doubles ${hDoubles}, triples ${hTriples}`);
  for (let i = 0; i < 3; i++) {
    assert.equal(runHash('doubles'), hDoubles);
    assert.equal(runHash('triples'), hTriples);
  }
  // Pre-fix single hash for this exact log/env, computed from the old
  // construction before the fix landed: the single rig was never
  // broken, and its hash must not move.
  assert.equal(hSingle, 'c37943fc', 'single-rig hash moved — the fix was supposed to leave singles untouched');
  assert.notEqual(hDoubles, hTriples, 'different chains must hash differently');
});

test('timing budget: 600 triples steps under 50 ms', () => {
  const s = dyn.yardStartEx('triples', {});
  const t0 = performance.now();
  for (let i = 0; i < 600; i++) dyn.yardStepEx(s, { throttle: 0.6 }, DT, []);
  const ms = performance.now() - t0;
  assert.ok(ms < 50, `600 triples steps took ${ms.toFixed(1)} ms`);
  assert.ok(s.distance > 40, `triples covered ${s.distance} m in 10 s at steady throttle`);
});
