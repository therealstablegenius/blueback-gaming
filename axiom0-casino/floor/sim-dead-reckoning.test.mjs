// Simulation Standards cycle 2026-12-26 (12th) — DIS dead reckoning
// (charter §3), the port the audit queue named item 2.
// Before this cycle dead reckoning lived ONLY in the standards-work tree
// (floor/standards/dead-reckoning.js, Cycle 1) and Distributed state /
// federation scored 0: every sim here is local and single-process, and
// nothing in this tree could extrapolate entity state between updates.
// simkit-dead-reckoning.js ports that proven math unchanged into the
// canonical tree, and this battery re-proves its numbers HERE:
// extrapolation closed forms exact, first-send + heartbeat exact,
// straight-line silence exact, the turning entity's update count and
// receiver error bound, threshold monotonicity, yaw wrap-around,
// determinism of the update schedule (hash x3), and the timing budget.
// Port equivalence with the standards-work copy was proven at port time
// (<1e-12, no drift); that duplicate was then DELETED on Howard's order
// (2026-12-26 23:32 CST) and the last test below guards the deletion.
// Honesty: DIS (IEEE 1278) is applicable for the dead-reckoning
// mathematics only; the PDU wire format and HLA federation stay
// design-guide (charter §3). No sim's networking uses this yet — there
// is no networking — and remote drive keeps input lockstep for graded
// sessions. This moves the audit score as a standalone module, the same
// basis sensors/environment/agents scored 3 on.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dr from './simkit-dead-reckoning.js';
import { existsSync } from 'node:fs';
import { stateHash } from './simkit-replay.js';

const S = (p, v, a, yaw = 0, yawRate = 0) => ({ p, v, a, yaw, yawRate });

// The Cycle 1 turning-entity scenario, verbatim in construction: exact
// circular motion at 10 m/s, yawRate 0.1 rad/s, sender+receiver paired.
function turningRun(opts = {}, seconds = 120) {
  const dt = 1 / 30, spd = 10, yawRate = 0.1;
  let yaw = 0, p = [0, 0, 0];
  const sender = new dr.DeadReckoningSender(opts);
  const receiver = new dr.DeadReckoningReceiver();
  let updates = 0, maxErr = 0;
  const times = [];
  for (let s = 0; s <= seconds / dt; s++) {
    const tt = s * dt;
    const v = [Math.cos(yaw) * spd, 0, Math.sin(yaw) * spd];
    const a = [-Math.sin(yaw) * spd * yawRate, 0, Math.cos(yaw) * spd * yawRate];
    const state = S([...p], v, a, yaw, yawRate);
    if (sender.shouldSend(state, tt)) { sender.markSent(state, tt); receiver.receive(state, tt); updates++; times.push(tt); }
    const rp = receiver.at(tt);
    const err = Math.hypot(rp.p[0] - p[0], rp.p[2] - p[2]);
    if (err > maxErr) maxErr = err;
    yaw += yawRate * dt;
    p = [p[0] + Math.cos(yaw - yawRate * dt / 2) * spd * dt, 0, p[2] + Math.sin(yaw - yawRate * dt / 2) * spd * dt];
  }
  return { updates, maxErr, times, hash: stateHash(times) };
}

test('extrapolate: dt=0 is identity; constant velocity and acceleration match the closed form exactly', () => {
  const s = S([1, 2, 3], [4, -1, 0.5], [0.2, 0, -2], 0.3, -0.1);
  assert.deepEqual(dr.extrapolate(s, 0), s);
  const e = dr.extrapolate(s, 2.5);
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(e.p[i] - (s.p[i] + s.v[i] * 2.5 + 0.5 * s.a[i] * 6.25)) < 1e-12, `p[${i}]`);
    assert.ok(Math.abs(e.v[i] - (s.v[i] + s.a[i] * 2.5)) < 1e-12, `v[${i}]`);
  }
  assert.ok(Math.abs(e.yaw - (0.3 - 0.25)) < 1e-12);
  assert.deepEqual(e.a, s.a); assert.equal(e.yawRate, s.yawRate);
  // the source state is not mutated by extrapolation
  assert.deepEqual(s.p, [1, 2, 3]);
});

test('defaults: DIS thresholds are the stated frozen values', () => {
  assert.ok(Object.isFrozen(dr.DR_DEFAULTS));
  assert.equal(dr.DR_DEFAULTS.posThreshold, 1.0);
  assert.equal(dr.DR_DEFAULTS.yawThreshold, 0.0524);
  assert.equal(dr.DR_DEFAULTS.heartbeat, 5.0);
});

test('sender: first state always sends; straight constant-velocity flight is silent until the heartbeat', () => {
  const sender = new dr.DeadReckoningSender();
  const state = S([0, 0, 0], [8, 0, 0], [0, 0, 0]);
  assert.equal(sender.shouldSend(state, 0), true, 'first state always sends');
  sender.markSent(state, 0);
  for (let tt = 0.1; tt < 4.9; tt += 0.1) {
    assert.equal(sender.shouldSend(dr.extrapolate(state, tt), tt), false, `no update at ${tt.toFixed(1)}s`);
  }
  assert.equal(sender.shouldSend(dr.extrapolate(state, 5.0), 5.0), true, 'heartbeat at exactly 5 s');
});

test('turning entity (Cycle 1 scenario): 31 updates vs 600 at 5 Hz, max receiver error 0.986 m <= 1.0 m threshold', (t) => {
  const r = turningRun();
  t.diagnostic(`turning: updates ${r.updates} vs 5 Hz baseline 600 (${(100 * (1 - r.updates / 600)).toFixed(1)}% cut); maxErr ${r.maxErr.toFixed(4)} m vs 1.0 m DIS threshold; schedule hash ${r.hash}`);
  assert.equal(r.updates, 31);
  assert.ok(r.updates < 600 * 0.4);
  assert.ok(r.maxErr <= 1.0, `maxErr ${r.maxErr} must stay inside the stated 1.0 m threshold`);
  assert.ok(Math.abs(r.maxErr - 0.986) < 0.01, 'matches the Cycle 1 standards-work measurement 0.986 m');
});

test('thresholds are live: tighter position threshold sends more and errs less; heartbeat floors the loose case', (t) => {
  const tight = turningRun({ posThreshold: 0.25 });
  const loose = turningRun({ posThreshold: 4 });
  t.diagnostic(`tight 0.25 m: ${tight.updates} updates, maxErr ${tight.maxErr.toFixed(4)}; loose 4 m: ${loose.updates} updates, maxErr ${loose.maxErr.toFixed(4)}`);
  assert.equal(tight.updates, 49); assert.ok(tight.maxErr <= 0.25 + 1e-9);
  // loose: position alone would rarely trigger, so the 5 s heartbeat
  // dominates — 120 s / 5 s + initial = 25 updates, err bounded by the
  // turn's drift inside one heartbeat, NOT by the 4 m threshold.
  assert.equal(loose.updates, 25); assert.ok(loose.maxErr < 4);
  assert.ok(tight.updates > 31 && 31 > loose.updates - 6, 'monotone in threshold, heartbeat floor aside');
});

test('yaw threshold: a yaw divergence past ~3 deg triggers even with zero position error; wrap-around does not', () => {
  const sender = new dr.DeadReckoningSender();
  const base = S([0, 0, 0], [0, 0, 0], [0, 0, 0], 0, 0);
  sender.markSent(base, 0);
  assert.equal(sender.shouldSend(S([0, 0, 0], [0, 0, 0], [0, 0, 0], 0.05, 0), 1), false, '0.05 rad < 0.0524 threshold');
  assert.equal(sender.shouldSend(S([0, 0, 0], [0, 0, 0], [0, 0, 0], 0.06, 0), 1), true, '0.06 rad > threshold');
  // wrap: pi-0.01 vs -pi+0.01 are 0.02 rad apart, not ~2pi apart
  const s2 = new dr.DeadReckoningSender();
  s2.markSent(S([0, 0, 0], [0, 0, 0], [0, 0, 0], Math.PI - 0.01, 0), 0);
  assert.equal(s2.shouldSend(S([0, 0, 0], [0, 0, 0], [0, 0, 0], -Math.PI + 0.01, 0), 1), false);
});

test('receiver: null before any update; after receive, at(t) extrapolates and at(t0) returns the sent state', () => {
  const r = new dr.DeadReckoningReceiver();
  assert.equal(r.at(0), null);
  const s = S([10, 0, -4], [2, 0, 1], [0, 0, 0], 0.5, 0.1);
  r.receive(s, 3);
  assert.deepEqual(r.at(3), s);
  const later = r.at(5);
  assert.ok(Math.abs(later.p[0] - 14) < 1e-12 && Math.abs(later.p[2] - (-2)) < 1e-12);
  assert.ok(Math.abs(later.yaw - 0.7) < 1e-12);
});

test('determinism: the turning update schedule hashes identically x3; a different threshold flips it', () => {
  const h = turningRun().hash;
  assert.equal(h, '5066e513');
  assert.equal(turningRun().hash, h); assert.equal(turningRun().hash, h);
  assert.notEqual(turningRun({ posThreshold: 0.25 }).hash, h, 'different threshold, different schedule');
});

test('sole copy: the standards-work duplicate is deleted; this module is the only dead reckoning', () => {
  // Port equivalence was proven against the duplicate at port time
  // (<1e-12 on extrapolate, identical DR_DEFAULTS and sender behaviour).
  // Howard ordered the duplicates deleted (2026-12-26 23:32 CST); this
  // test fails if the duplicate ever reappears in the standards tree.
  const dup = new URL('../sim-standards-work/repo/axiom0-casino/floor/standards/dead-reckoning.js', import.meta.url);
  assert.equal(existsSync(dup), false, 'standards-work dead-reckoning.js must stay deleted');
  // The canonical defaults are the stated DIS values, pinned by value.
  assert.deepEqual(dr.DR_DEFAULTS, { posThreshold: 1.0, yawThreshold: 0.0524, heartbeat: 5.0 });
});

test('timing budget: 20 full 120 s turning runs (72,020 sender checks) under 500 ms', () => {
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) turningRun();
  const ms = performance.now() - t0;
  assert.ok(ms < 500, `20 turning runs took ${ms.toFixed(1)} ms`);
});
