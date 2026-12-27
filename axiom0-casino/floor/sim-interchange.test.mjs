// Simulation Standards cycle 2026-12-26 (6th) — spatial interchange
// (charter §2). Before this cycle rig layouts and scenarios existed only
// as code (audit: Spatial interchange 1, design-guide). simkit-
// interchange.js is the versioned format of record
// ("blueback-simkit-rig-scenario-1", v1) and this battery proves:
// canonical byte-stable serialization, round-trip hash identity (x3),
// key-order invariance, tamper sensitivity at/above the 1e-6 quantum and
// insensitivity below it, strict validation (wrong schema/version,
// unknown keys, dangling/duplicate scenario routing, out-of-band env,
// non-serializable function routing rejected by name), a yard rig that
// survives serialize->parse->reconstruct and replays to the same state
// hash as the original, and a data-only scenario that runs identically
// before and after a round trip. OpenDRIVE/OpenSCENARIO/OpenUSD/3D Tiles
// remain design guides — no conformance to any of them is claimed.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as ix from './simkit-interchange.js';
import * as dyn from './simkit-dynamics.js';
import * as replay from './simkit-replay.js';

const sampleDoc = () => ix.rigDocumentFromYard(dyn.yardStartEx('triples', { seed: 4, surface: 0.8, load: 0.5, windSpeed: 6, gust: 0.3 }), { id: 'triples-yard' });
const withScenario = () => {
  const d = sampleDoc();
  d.scenario = {
    id: 'yard-brief', title: 'Yard Brief', tier: 'standard', start: 'check',
    nodes: [
      { id: 'check', name: 'Pre-trip check', choices: [
        { text: 'Walk the rig', credit: 1, effects: { reputation: 2, time: 5 }, next: 'couple' },
        { text: 'Skip it', credit: -0.5, effects: { condition: -10 }, next: 'couple' },
      ] },
      { id: 'couple', name: 'Couple the trailers', terminal: true, choices: [
        { text: 'Couple in order', credit: 1, effects: { budget: -250 }, next: 'end' },
      ] },
    ],
  };
  return ix.parseDocument(d);
};

test('round trip: serialize -> parse returns the same document hash x3', () => {
  const d = withScenario();
  const h = ix.documentHash(d);
  for (let i = 0; i < 3; i++) assert.equal(ix.documentHash(ix.parseDocument(ix.serializeDocument(d))), h);
  assert.equal(ix.serializeDocument(ix.parseDocument(ix.serializeDocument(d))), ix.serializeDocument(d), 'serialization must be idempotent');
});

test('canonical form: key order in the source object does not change bytes or hash', () => {
  const d = sampleDoc();
  const shuffled = { env: d.env, version: d.version, rig: { parts: d.rig.parts.map((p) => Object.fromEntries(Object.entries(p).reverse())), kind: d.rig.kind, id: d.rig.id }, schema: d.schema };
  assert.equal(ix.serializeDocument(shuffled), ix.serializeDocument(d));
  assert.equal(ix.documentHash(shuffled), ix.documentHash(d));
});

test('tamper sensitivity: a >=quantum change flips the hash, sub-quantum noise does not', () => {
  const d = sampleDoc(), h = ix.documentHash(d);
  const moved = ix.parseDocument(JSON.parse(ix.serializeDocument(d)));
  moved.rig.parts[1].x += 0.01;
  assert.notEqual(ix.documentHash(moved), h);
  const noise = ix.parseDocument(JSON.parse(ix.serializeDocument(d)));
  noise.rig.parts[1].x += 1e-7; // below the stated 1e-6 canonical quantum
  assert.equal(ix.documentHash(noise), h);
});

test('validation: wrong schema and wrong version are each rejected by name', () => {
  const d = sampleDoc();
  const badSchema = { ...d, schema: 'something-else-1' };
  assert.equal(ix.validateDocument(badSchema).ok, false);
  assert.ok(ix.validateDocument(badSchema).errors.some((e) => e.startsWith('schema:')));
  const badVersion = { ...d, version: 2 };
  assert.ok(ix.validateDocument(badVersion).errors.some((e) => e.startsWith('version:')));
  assert.throws(() => ix.serializeDocument(badVersion), /version/);
});

test('validation: unknown keys are errors, never silently dropped', () => {
  const d = sampleDoc();
  const typo = JSON.parse(ix.serializeDocument(d)); typo.env.surfce = 0.5; // misspelling of surface
  const v = ix.validateDocument(typo);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => e.includes('unknown key "surfce"')), v.errors.join('; '));
});

test('validation: env bands match the dynamics clamps (surface/load/fatigue)', () => {
  const d = sampleDoc();
  for (const [k, val] of [['surface', 1.4], ['surface', 0.2], ['load', 1.5], ['fatigue', -0.1], ['windSpeed', -1]]) {
    const bad = JSON.parse(ix.serializeDocument(d)); bad.env[k] = val;
    assert.equal(ix.validateDocument(bad).ok, false, `${k}=${val} must fail`);
  }
});

test('validation: scenario routing must resolve — duplicate ids and dangling next rejected', () => {
  const dup = withScenario(); dup.scenario.nodes.push({ id: 'check', name: 'Again' });
  assert.ok(ix.validateDocument(dup).errors.some((e) => e.includes('duplicate node id')));
  const dangling = withScenario(); dangling.scenario.nodes[0].choices[0].next = 'nowhere';
  assert.ok(ix.validateDocument(dangling).errors.some((e) => e.includes('dangling node id "nowhere"')));
  const badStart = withScenario(); badStart.scenario.start = 'ghost';
  assert.ok(ix.validateDocument(badStart).errors.some((e) => e.includes('scenario.start')));
});

test('non-serializable content is rejected by name: function routing, NaN, cycles', () => {
  const fnDoc = withScenario();
  fnDoc.scenario.nodes[0].choices[0].next = () => 'couple'; // ScenarioGraph allows this in code; interchange must not
  const v = ix.validateDocument(fnDoc);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => e.includes('non-serializable function')), v.errors.join('; '));
  const nanDoc = sampleDoc(); nanDoc.rig.parts[0].x = NaN;
  assert.ok(ix.validateDocument(nanDoc).errors.some((e) => e.includes('non-finite')));
  const cyc = sampleDoc(); cyc.env.self = cyc.env;
  assert.ok(ix.validateDocument(cyc).errors.some((e) => e.includes('circular') || e.includes('unknown key')));
});

test('yard round trip: reconstructed rig replays to the same state hash as the original x3', () => {
  const run = (state) => replay.replay({
    start: () => state,
    step: (s, input, dt) => dyn.yardStep(s, input, dt),
    inputLog: Array.from({ length: 240 }, (_, i) => ({ throttle: i < 60 ? 0.6 : 0, steer: Math.sin(i / 30) * 0.4, brake: i >= 200 })),
  }).hash;
  const original = dyn.yardStart('triples');
  const doc = ix.rigDocumentFromYard(original, { id: 'triples-yard' });
  const rebuilt = ix.yardStateFromRig(ix.parseDocument(ix.serializeDocument(doc)));
  const h = run(dyn.yardStart('triples'));
  assert.equal(run(rebuilt), h); assert.equal(run(ix.yardStateFromRig(doc)), h);
  assert.equal(rebuilt.parts.length, original.parts.length);
});

test('scenario round trip: data-only graph runs identically before and after serialization', () => {
  const play = (doc) => {
    const g = ix.scenarioGraphFromDocument(doc);
    g.choose(0); g.choose(0);
    return replay.stateHash({ history: g.history, ledger: g.ledger.snapshot(), outcome: g.outcome });
  };
  const d = withScenario();
  const h = play(d);
  assert.equal(play(ix.parseDocument(ix.serializeDocument(d))), h);
  assert.equal(play(d), h);
});

test('bounds and timing: oversize documents rejected; 1000 round trips under 1000 ms (load-time path, not the step loop)', (t) => {
  const d = withScenario();
  assert.throws(() => ix.parseDocument(' '.repeat(ix.MAX_BYTES + 1)), /exceeds/);
  const many = sampleDoc(); many.rig.parts = Array.from({ length: ix.MAX_PARTS + 1 }, (_, i) => ({ kind: i === 0 ? 'tractor' : 'trailer', x: 0, z: i, yaw: 0, front: 1, back: 1, hitch: 0 }));
  assert.equal(ix.validateDocument(many).ok, false);
  const t0 = performance.now();
  for (let i = 0; i < 1000; i++) ix.parseDocument(ix.serializeDocument(d));
  const ms = performance.now() - t0;
  t.diagnostic(`1000 serialize+parse round trips: ${ms.toFixed(1)} ms`);
  assert.ok(ms < 1000, `1000 round trips took ${ms.toFixed(1)} ms`);
});
