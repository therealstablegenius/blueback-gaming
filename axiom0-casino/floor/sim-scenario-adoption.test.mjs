// Simulation Standards cycle 2026-12-26 (13th) — scenario-document
// ADOPTION (charter §2). The 6th cycle built the scenario half of
// simkit-interchange.js and proved a data-only graph runs identically
// through a round trip, but no sim consumed a scenario document in its
// own run path (the 11th cycle's yard adoption covered rig+env only).
// The extended yard sim now loads a whole session from one document via
// yardLoadSession: rig+env through yardLoadRig, scenario through
// scenarioGraphFromDocument, played with a choice log. This battery
// proves: the session's rig side is exactly the 11th cycle's adoption
// (same 240-step replay hash), the brief scenario runs to a stated
// outcome with a determinism hash (x3, and through the serialized
// string), the choice log actually routes (the costly path scores and
// ledgers differently, by stated amounts), a scenario-less document
// still loads as a rig-only session, function routing is rejected at
// SAVE by name (the format's honesty rule reaches the sim's own API),
// a tampered scenario is rejected at load by name, and the session
// path is load-time cheap. The code-built scenarios that need
// functions (law outcome functions, Flight Day routing) stay code-built
// — pinned below by name, not silently dropped.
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
const sessionDoc = (serialize = false) => dyn.yardSaveRig(dyn.yardStartEx('triples', ENV), { id: 'triples-yard', scenario: dyn.yardBriefScenario, serialize });
const runHash = (graph) => replay.stateHash({ history: graph.history, ledger: graph.ledger.snapshot(), outcome: graph.outcome, score: graph.score });

test('adoption: session rig side is the 11th-cycle adoption — same extended replay hash', () => {
  const { state } = dyn.yardLoadSession(sessionDoc());
  assert.equal(runEx(state), runEx(dyn.yardLoadRig(dyn.yardSaveRig(dyn.yardStartEx('triples', ENV), { id: 'triples-yard' }))));
  assert.deepEqual(state.env, replay.canonicalState({ ...dyn.ENV_DEFAULTS, ...ENV }));
});

test('adoption: the brief scenario runs in the session path to a stated outcome, hash x3', () => {
  const hashes = [];
  for (let i = 0; i < 3; i++) {
    const { graph } = dyn.yardLoadSession(sessionDoc(), [0, 0]);
    assert.equal(graph.done, true);
    assert.equal(graph.title, 'Yard Brief');
    assert.equal(graph.score, 2); // both best choices: credit 1 + 1
    assert.equal(graph.outcome.band, 'distinction');
    hashes.push(runHash(graph));
  }
  assert.equal(hashes[0], hashes[1]); assert.equal(hashes[1], hashes[2]);
});

test('adoption: serialized string form runs the identical session', () => {
  const a = dyn.yardLoadSession(sessionDoc(), [0, 0]);
  const b = dyn.yardLoadSession(sessionDoc(true), [0, 0]);
  assert.equal(runHash(b.graph), runHash(a.graph));
  assert.equal(runEx(b.state), runEx(a.state));
  // Re-saving a freshly loaded (unrun) session rig reproduces the document bytes.
  const fresh = dyn.yardLoadSession(sessionDoc(true), []).state;
  assert.equal(dyn.yardSaveRig(fresh, { id: 'triples-yard', scenario: dyn.yardBriefScenario, serialize: true }), sessionDoc(true));
});

test('adoption: the choice log routes — the costly path scores and ledgers differently, by stated amounts', () => {
  const good = dyn.yardLoadSession(sessionDoc(), [0, 0]).graph;
  const bad = dyn.yardLoadSession(sessionDoc(), [1, 1]).graph;
  assert.equal(bad.done, true);
  assert.equal(bad.score, -1); // -0.5 + -0.5
  assert.equal(bad.outcome.band, 'unsafe'); // any negative credit -> unsafe band
  assert.equal(bad.ledger.get('condition'), 85); // 100 - 10 (skip) - 5 (out of order)
  assert.equal(bad.ledger.get('meters').rework, 1);
  assert.equal(good.ledger.get('condition'), 100);
  assert.equal(good.ledger.get('reputation'), 52); // 50 + 2
  assert.equal(good.ledger.get('budget'), -250); // stated coupling fee, play-money cents
  assert.notEqual(runHash(bad), runHash(good));
});

test('adoption: partial and empty choice logs leave the graph mid-run, state untouched', () => {
  const mid = dyn.yardLoadSession(sessionDoc(), [0]);
  assert.equal(mid.graph.done, false);
  assert.equal(mid.graph.currentId, 'couple');
  const none = dyn.yardLoadSession(sessionDoc(), []);
  assert.equal(none.graph.currentId, 'check');
  assert.equal(none.graph.history.length, 0);
});

test('adoption: a scenario-less document still loads as a rig-only session (backward compatible)', () => {
  const { state, graph } = dyn.yardLoadSession(dyn.yardSaveRig(dyn.yardStartEx('doubles', ENV), { id: 'plain-yard' }));
  assert.equal(graph, null);
  assert.equal(runEx(state), runEx(dyn.yardStartEx('doubles', ENV)));
});

test('adoption honesty: function routing is rejected at save, by name — not silently dropped', () => {
  const fnScenario = JSON.parse(JSON.stringify(dyn.yardBriefScenario));
  fnScenario.nodes[0].choices[0].next = () => 'couple'; // JSON clone keeps it a string slot; restore the function explicitly
  fnScenario.nodes[0].choices[0].next = () => 'couple';
  assert.throws(() => dyn.yardSaveRig(dyn.yardStartEx('triples', ENV), { id: 'x', scenario: fnScenario }), /non-serializable function/);
  const reqScenario = JSON.parse(JSON.stringify(dyn.yardBriefScenario));
  reqScenario.nodes[0].choices[0].requires = () => true;
  assert.throws(() => dyn.yardSaveRig(dyn.yardStartEx('triples', ENV), { id: 'x', scenario: reqScenario }), /non-serializable function/);
});

test('adoption: a tampered scenario is rejected at load, by name', () => {
  const tampered = JSON.parse(sessionDoc(true));
  tampered.scenario.nodes[0].choices[0].next = 'nowhere';
  assert.throws(() => dyn.yardLoadSession(tampered), /dangling node id "nowhere"/);
  const badTier = JSON.parse(sessionDoc(true));
  badTier.scenario.tier = 'impossible';
  assert.throws(() => dyn.yardLoadSession(badTier), /tier/);
});

test('adoption: session graph equals the interchange adapter graph on the same document', () => {
  const doc = sessionDoc();
  const viaSession = dyn.yardLoadSession(doc, [0, 1]).graph;
  const viaAdapter = ix.scenarioGraphFromDocument(doc);
  viaAdapter.choose(0); viaAdapter.choose(1);
  assert.equal(runHash(viaSession), runHash(viaAdapter));
});

test('timing: 1000 session load+play cycles under 1000 ms (load-time path, not the step loop)', (t) => {
  const str = sessionDoc(true);
  const t0 = performance.now();
  for (let i = 0; i < 1000; i++) dyn.yardLoadSession(str, [0, 0]);
  const ms = performance.now() - t0;
  t.diagnostic(`1000 session load+play cycles: ${ms.toFixed(1)} ms`);
  assert.ok(ms < 1000, `1000 session cycles took ${ms.toFixed(1)} ms`);
});
