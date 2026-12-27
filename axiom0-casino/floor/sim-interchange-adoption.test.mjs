// Simulation Standards cycle 2026-12-26 (11th) — interchange ADOPTION
// (charter §2). The 6th cycle built simkit-interchange.js as a standalone
// format; the audit queue's next item was a first real customer. The
// extended yard sim (simkit-dynamics.js yardStartEx/yardStepEx) now saves
// and loads through it via yardSaveRig/yardLoadRig. This battery proves:
// the loaded rig is the saved rig (layout + env, on the 1e-6 quantum),
// an extended 240-step replay of the loaded rig hashes identically to
// the original (x3, and through the serialized string form), all three
// rig kinds adopt, the v1 skeleton adapter's env loss is pinned by name
// (it is why the adoption needed its own loader), a tampered document is
// rejected at load, env actually couples (loaded wet/heavy rig stops
// longer than loaded dry/light rig — the saved env is live, not inert),
// and the save/load path is load-time cheap. No OpenDRIVE/OpenSCENARIO
// conformance is claimed; the format remains the house format of record.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dyn from './simkit-dynamics.js';
import * as ix from './simkit-interchange.js';
import * as replay from './simkit-replay.js';

const ENV = { seed: 4, surface: 0.8, load: 0.5, windSpeed: 6, gust: 0.3, windDir: 0.4, fatigue: 0.2 };
const INPUT_LOG = Array.from({ length: 240 }, (_, i) => ({ throttle: i < 60 ? 0.6 : 0, steer: Math.sin(i / 30) * 0.4, brake: i >= 200 }));
const runEx = (state) => replay.replay({
  start: () => state,
  step: (s, input, dt) => dyn.yardStepEx(s, input, dt),
  inputLog: INPUT_LOG,
}).hash;

test('adoption: loaded rig carries the saved layout and env exactly (1e-6 quantum)', () => {
  const original = dyn.yardStartEx('triples', ENV);
  const loaded = dyn.yardLoadRig(dyn.yardSaveRig(original, { id: 'triples-yard' }));
  assert.equal(loaded.kind, 'triples');
  assert.equal(loaded.parts.length, original.parts.length);
  for (let i = 0; i < original.parts.length; i++) {
    assert.equal(loaded.parts[i].kind, original.parts[i].kind, `part ${i} kind`);
    for (const f of ['x', 'z', 'yaw', 'front', 'back', 'hitch', 'drawbar'])
      if (original.parts[i][f] !== undefined)
        assert.equal(loaded.parts[i][f], replay.canonicalState(original.parts[i][f]), `part ${i} ${f}`);
  }
  assert.deepEqual(loaded.env, replay.canonicalState({ ...dyn.ENV_DEFAULTS, ...ENV }));
  assert.equal(loaded.fatigue, replay.canonicalState(ENV.fatigue)); assert.equal(loaded.slip, 0); assert.equal(loaded.nearMiss, 0);
  assert.equal(loaded.speed, 0); assert.equal(loaded.psi, 120);
});

test('adoption: extended replay of the loaded rig hashes identically to the original x3', () => {
  const h = runEx(dyn.yardStartEx('triples', ENV));
  for (let i = 0; i < 3; i++) {
    const loaded = dyn.yardLoadRig(dyn.yardSaveRig(dyn.yardStartEx('triples', ENV), { id: 'triples-yard' }));
    assert.equal(runEx(loaded), h);
  }
});

test('adoption: serialized string form round-trips to the same replay hash', () => {
  const original = dyn.yardStartEx('triples', ENV);
  const str = dyn.yardSaveRig(original, { id: 'triples-yard', serialize: true });
  assert.equal(typeof str, 'string');
  assert.equal(runEx(dyn.yardLoadRig(str)), runEx(dyn.yardStartEx('triples', ENV)));
  // Saving the loaded rig again yields the identical document bytes.
  assert.equal(dyn.yardSaveRig(dyn.yardLoadRig(str), { id: 'triples-yard', serialize: true }), str);
});

test('adoption: all three rig kinds (single, doubles, triples) save, load and replay identically', () => {
  for (const kind of ['single', 'doubles', 'triples']) {
    const h = runEx(dyn.yardStartEx(kind, ENV));
    const loaded = dyn.yardLoadRig(dyn.yardSaveRig(dyn.yardStartEx(kind, ENV), { id: `${kind}-yard` }));
    assert.equal(runEx(loaded), h, kind);
    assert.equal(loaded.parts.length, dyn.yardStartEx(kind, ENV).parts.length, kind);
  }
});

test('adoption gap pinned: the v1 skeleton adapter alone loses the env (why yardLoadRig exists)', () => {
  const doc = dyn.yardSaveRig(dyn.yardStartEx('triples', ENV), { id: 'triples-yard' });
  const skeleton = ix.yardStateFromRig(doc);
  assert.equal(skeleton.env, undefined, 'yardStateFromRig returns no env — extended callers must not use it alone');
  assert.equal(skeleton.fatigue, undefined);
  assert.notEqual(runEx(skeleton), runEx(dyn.yardStartEx('triples', ENV)),
    'stepping the bare skeleton with yardStepEx must NOT reproduce the extended run');
});

test('adoption: the saved env is live — a loaded wet/heavy rig stops longer than a loaded dry/light rig', () => {
  const stopDistance = (env) => {
    // 'single', as in the physics battery, whose baseline cell this is.
    // (At this cycle's writing a preset-speed triples rig tripped the
    // articulation limit on its first step — the yardStart start-
    // geometry defect the 17th cycle later fixed; see
    // sim-multitrailer.test.mjs. It was identical either side of the
    // round trip, i.e. never an adoption effect.)
    const s = dyn.yardLoadRig(dyn.yardSaveRig(dyn.yardStartEx('single', env), { id: 'env-live' }));
    s.speed = 8;
    let steps = 0;
    while (s.speed > 0 && steps++ < 2000) dyn.yardStepEx(s, { brake: true }, 1 / 60);
    return s.distance;
  };
  const dry = stopDistance({ surface: 1, load: 0 });
  const wet = stopDistance({ surface: 0.4, load: 1 });
  assert.ok(wet > dry * 1.3, `wet/heavy ${wet.toFixed(2)} m must exceed dry/light ${dry.toFixed(2)} m by >30%`);
});

test('adoption: tampered or invalid documents are rejected at load, by name', () => {
  const str = dyn.yardSaveRig(dyn.yardStartEx('triples', ENV), { id: 'triples-yard', serialize: true });
  const tampered = JSON.parse(str); tampered.env.surface = 1.4; // outside the dynamics clamp band
  assert.throws(() => dyn.yardLoadRig(tampered), /surface/);
  assert.throws(() => dyn.yardLoadRig('{"schema":"nope"}'), /schema/);
  assert.throws(() => dyn.yardLoadRig('not json'), /not JSON/);
});

test('adoption: default-env rig (no env argument) also round-trips identically', () => {
  const h = runEx(dyn.yardStartEx('doubles'));
  const loaded = dyn.yardLoadRig(dyn.yardSaveRig(dyn.yardStartEx('doubles'), { id: 'plain-yard' }));
  assert.deepEqual(loaded.env, { ...dyn.ENV_DEFAULTS });
  assert.equal(runEx(loaded), h);
});

test('timing: 1000 save+load cycles under 1000 ms (load-time path, not the step loop)', (t) => {
  const original = dyn.yardStartEx('triples', ENV);
  const t0 = performance.now();
  for (let i = 0; i < 1000; i++) dyn.yardLoadRig(dyn.yardSaveRig(original, { id: 'triples-yard', serialize: true }));
  const ms = performance.now() - t0;
  t.diagnostic(`1000 save+load cycles: ${ms.toFixed(1)} ms`);
  assert.ok(ms < 1000, `1000 save+load cycles took ${ms.toFixed(1)} ms`);
});
