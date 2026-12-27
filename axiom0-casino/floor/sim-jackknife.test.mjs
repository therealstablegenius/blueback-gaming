// Simulation Standards cycle 2026-12-26 (19th) — jackknife-onset
// boundary battery (physics, charter §1; aerospace-grade Grade 3
// envelope evidence for the Kenworth yard line; audit queue item 2
// from the 18th cycle — item 1, sea adoption, again not taken: it
// lives in the River Run / riverboat program's own tree).
//
// Stated behaviour under test (the register's "jackknife 35°/65°"):
//   65° — the enforced articulation limit in yardStep: a step whose
//         max joint articulation exceeds it stops the rig, speed
//         zeroed, reason 'Articulation limit — reset exercise.'
//   35° — the onset: in reverse, articulation is an unstable mode —
//         any non-zero steer seed grows through 35° and then trips
//         65°, while straight reverse (steer exactly 0) stays at
//         exactly 0° and forward driving at full steer never reaches
//         35°. 35° is also the measured last-recoverable point for
//         doubles/triples: braking to a halt begun at the 35°
//         crossing saves the rig; begun at 40° it does not. (Single:
//         recoverable at 30°, not at 35° — pinned, not smoothed over.)
// Characterizations pinned honestly, not hidden:
//   - The limit is checked AFTER the step, so the recorded art at the
//     stop overshoots 65° by one step of fold growth (observed up to
//     ~107° in the triples small-steer case); the battery bounds the
//     overshoot instead of asserting a false exact 65°.
//   - Counter-steering alone NEVER recovers a seeded fold in this
//     model (even countering from 10° still trips the limit); the
//     recoverable action is braking to a halt, and only from at or
//     below the onset bracket above.
//   - For doubles/triples the joint that trips is the dolly joint
//     (part index 2); for a single it is the trailer joint (index 1).
// This is calculation verification against the model's own stated
// thresholds (V&V 10 style), NOT calibration to a real rig.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dyn from './simkit-dynamics.js';
import * as replay from './simkit-replay.js';

const DT = 1 / 60;
const LIMIT = dyn.YARD_ART_LIMIT_DEG;
const ONSET = dyn.YARD_JACKKNIFE_ONSET_DEG;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const jointArts = (s) => s.parts.map((p, i) => (i === 0 ? 0 : Math.abs(wrap(p.yaw - s.parts[i - 1].yaw)) * 180 / Math.PI));

// Reverse at constant steer/throttle until the rig stops or the clock
// runs out; record the first crossings of ONSET and of the stop.
function reverseRun(kind, steer, seconds = 10) {
  const s = dyn.yardStartEx(kind, {});
  let tOnset = null, tStop = null;
  for (let i = 0; i < seconds * 60; i++) {
    dyn.yardStepEx(s, { throttle: -0.5, steer }, DT, []);
    const t = (i + 1) * DT;
    if (tOnset === null && s.maxArt >= ONSET) tOnset = t;
    if (s.stopped) { tStop = t; break; }
  }
  return { s, tOnset, tStop };
}

// Reverse at full steer until articulation first reaches triggerDeg,
// then apply `rescue` input until the rig halts (speed 0), trips the
// limit, or the clock runs out.
function rescueRun(kind, triggerDeg, rescue) {
  const s = dyn.yardStartEx(kind, {});
  let phase = 1;
  for (let i = 0; i < 30 * 60; i++) {
    if (phase === 1) {
      dyn.yardStepEx(s, { throttle: -0.5, steer: 1 }, DT, []);
      if (s.art >= triggerDeg) phase = 2;
    } else dyn.yardStepEx(s, rescue, DT, []);
    if (s.stopped) return { saved: false, s };
    if (phase === 2 && s.speed === 0) return { saved: true, s };
  }
  return { saved: null, s };
}

test('stated thresholds: the exported constants are 35 (onset) and 65 (limit), and the limit is the one yardStep enforces', () => {
  assert.equal(ONSET, 35);
  assert.equal(LIMIT, 65);
  const { s } = reverseRun('single', 1, 5);
  assert.equal(s.stopped, true);
  assert.equal(s.reason, 'Articulation limit — reset exercise.');
  assert.ok(s.art > LIMIT, `recorded art ${s.art} must exceed the limit on the stopping step`);
});

test('straight reverse is exactly stable: steer 0 for 10 s holds articulation at exactly 0 deg (all kinds)', (t) => {
  for (const kind of ['single', 'doubles', 'triples']) {
    const { s, tOnset, tStop } = reverseRun(kind, 0, 10);
    t.diagnostic(`${kind}: distance ${s.distance.toFixed(2)} m, maxArt ${s.maxArt}`);
    assert.equal(s.maxArt, 0, `${kind} straight-reverse articulation`);
    assert.equal(tOnset, null); assert.equal(tStop, null);
    assert.equal(s.stopped, false);
    assert.ok(s.distance > 20, `${kind} actually reversed (${s.distance} m)`);
  }
});

test('forward is stable at full steer: 10 s never reaches the 35 deg onset (all kinds)', (t) => {
  for (const kind of ['single', 'doubles', 'triples']) {
    const s = dyn.yardStartEx(kind, {});
    for (let i = 0; i < 600; i++) dyn.yardStepEx(s, { throttle: 0.5, steer: 1 }, DT, []);
    t.diagnostic(`${kind}: forward maxArt ${s.maxArt.toFixed(3)} deg over 10 s`);
    assert.equal(s.stopped, false, `${kind} forward run stopped: ${s.reason || ''}`);
    assert.ok(s.maxArt < ONSET, `${kind} forward maxArt ${s.maxArt} reached the onset`);
  }
  // Stated values: doubles 24.459 deg, triples 24.801 deg, single 0.852 deg.
  const d = dyn.yardStartEx('doubles', {});
  for (let i = 0; i < 600; i++) dyn.yardStepEx(d, { throttle: 0.5, steer: 1 }, DT, []);
  assert.ok(Math.abs(d.maxArt - 24.459) < 0.01, `doubles forward maxArt ${d.maxArt}`);
});

test('reverse jackknife sweep: every non-zero steer crosses 35 deg, then trips 65 deg and stops (all kinds, both signs)', (t) => {
  for (const kind of ['single', 'doubles', 'triples']) {
    for (const steer of [0.05, 0.2, 0.5, 1, -1]) {
      const { s, tOnset, tStop } = reverseRun(kind, steer, 10);
      assert.equal(s.stopped, true, `${kind} steer ${steer} never stopped`);
      assert.equal(s.reason, 'Articulation limit — reset exercise.');
      assert.ok(tOnset !== null && tStop !== null, `${kind} steer ${steer}: onset/stop times`);
      assert.ok(tOnset < tStop, `${kind} steer ${steer}: 35 deg crossing (${tOnset}) must precede the 65 deg stop (${tStop})`);
      assert.ok(tStop - tOnset <= 0.25, `${kind} steer ${steer}: onset-to-stop gap ${tStop - tOnset} s — the fold completes fast once seeded`);
      assert.equal(s.speed, 0, 'the stop zeroes speed');
      // Overshoot is one step of fold growth past the post-step check —
      // bounded, never asserted exact (see header characterization).
      assert.ok(s.art > LIMIT && s.art <= 115, `${kind} steer ${steer}: stop art ${s.art} outside (65, 115]`);
      if (kind === 'triples' && steer === 1) t.diagnostic(`triples full steer: t35 ${tOnset.toFixed(3)} s, tStop ${tStop.toFixed(3)} s, stop art ${s.art.toFixed(2)} deg`);
    }
  }
});

test('onset timing is monotone in |steer|: larger steer folds sooner (doubles)', (t) => {
  const times = [0.2, 0.5, 1].map((steer) => reverseRun('doubles', steer, 5).tStop);
  t.diagnostic(`doubles tStop by steer 0.2/0.5/1: ${times.map((x) => x.toFixed(3)).join(' / ')} s`);
  assert.ok(times[0] > times[1] && times[1] > times[2], `tStop must decrease with |steer|: ${times}`);
  // Stated values for this model: 0.983 / 0.900 / 0.833 s.
  assert.ok(Math.abs(times[0] - 0.9833) < 0.02 && Math.abs(times[2] - 0.8333) < 0.02, `stated tStop values moved: ${times}`);
});

test('the folding joint: dolly joint (index 2) trips doubles/triples; trailer joint (index 1) trips a single', () => {
  for (const [kind, idx] of [['single', 1], ['doubles', 2], ['triples', 2]]) {
    const { s } = reverseRun(kind, 1, 5);
    const arts = jointArts(s);
    const maxIdx = arts.indexOf(Math.max(...arts));
    assert.equal(maxIdx, idx, `${kind}: folding joint is ${maxIdx}, expected ${idx} (arts ${arts.map((a) => a.toFixed(1))})`);
    assert.ok(arts[idx] > LIMIT, `${kind} joint ${idx} art ${arts[idx]}`);
  }
});

test('brake-recovery boundary at the onset: braking from 35 deg saves doubles/triples, from 40 deg does not; single bracket is 30/35', (t) => {
  for (const kind of ['doubles', 'triples']) {
    const saved = rescueRun(kind, 35, { brake: true });
    t.diagnostic(`${kind} brake@35: saved ${saved.saved}, halted art ${saved.s.art.toFixed(2)} deg`);
    assert.equal(saved.saved, true, `${kind} braking from 35 deg must halt without tripping the limit`);
    assert.equal(saved.s.stopped, false);
    assert.ok(saved.s.art < LIMIT, `${kind} halted art ${saved.s.art}`);
    assert.ok(Math.abs(saved.s.art - 57.32) < 0.5, `${kind} stated halted art 57.32 deg, got ${saved.s.art}`);
    const lost = rescueRun(kind, 40, { brake: true });
    assert.equal(lost.saved, false, `${kind} braking from 40 deg must NOT save the rig`);
    assert.equal(lost.s.stopped, true);
  }
  const singleSaved = rescueRun('single', 30, { brake: true });
  assert.equal(singleSaved.saved, true, 'single braking from 30 deg must save');
  assert.ok(singleSaved.s.art < LIMIT, `single halted art ${singleSaved.s.art}`);
  const singleLost = rescueRun('single', 35, { brake: true });
  assert.equal(singleLost.saved, false, 'single braking from 35 deg must NOT save (its bracket sits lower — pinned)');
});

test('characterization: counter-steering alone never recovers a seeded fold (pinned, not hidden)', () => {
  for (const kind of ['doubles', 'triples']) {
    const r = rescueRun(kind, 10, { throttle: -0.5, steer: -1 });
    assert.equal(r.saved, false, `${kind}: counter-steer from 10 deg unexpectedly recovered — promote this characterization`);
    assert.equal(r.s.stopped, true);
  }
});

test('a stopped rig is frozen: further steps change nothing (reset is the recovery)', () => {
  const { s } = reverseRun('doubles', 1, 5);
  const snap = JSON.stringify(s);
  for (let i = 0; i < 60; i++) dyn.yardStepEx(s, { throttle: -0.5, steer: 1 }, DT, []);
  assert.equal(JSON.stringify(s), snap);
});

test('determinism: the jackknife replay hash is identical x3', (t) => {
  const LOG = Array.from({ length: 240 }, () => ({ throttle: -0.5, steer: 0.5 }));
  const run = () => replay.replay({
    start: () => dyn.yardStartEx('triples', { seed: 4, surface: 1, load: 0 }),
    step: (s, input, dt) => dyn.yardStepEx(s, input, dt),
    inputLog: LOG, dt: DT,
  }).hash;
  const h = run();
  t.diagnostic(`triples jackknife 240-step hash ${h}`);
  assert.equal(run(), h); assert.equal(run(), h);
  assert.equal(h, 'b7b28051', 'jackknife replay hash moved — the fold path changed');
});

test('timing budget: the full boundary sweep runs under 500 ms', () => {
  const t0 = performance.now();
  for (const kind of ['single', 'doubles', 'triples']) {
    for (const steer of [0, 0.05, 0.2, 0.5, 1, -1]) reverseRun(kind, steer, 10);
    rescueRun(kind, 35, { brake: true }); rescueRun(kind, 40, { brake: true });
  }
  const ms = performance.now() - t0;
  assert.ok(ms < 500, `boundary sweep took ${ms.toFixed(1)} ms`);
});
