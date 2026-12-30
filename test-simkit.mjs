// SimKit regression suite: the shared classroom runtime and every game that
// adopted it — rig registry, helm determinism, decks completable, telemetry
// schema, the law library, the mall shift, the airport ambience, and the
// standalone simkit/ package staying byte-identical to the vendored copies.
import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'simkit-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
for (const f of ['simkit-core.js', 'simkit-dynamics.js', 'simkit-rig.js', 'simkit-aviation.js', 'simkit-law.js', 'kmkc-scenarios.js', 'kmkc-ambience.js', 'truth-ave-drills.js', 'prospect-core.js', 'court-law-cases.js', 'howard-mall-core.js', 'howard-mall-scenario.js']) copyFileSync('axiom0-casino/floor/' + f, join(dir, f));
// prospect-core pulls a wider floor closure; stage the rest of the floor beside it
cpSync('axiom0-casino/floor', dir, { recursive: true, filter: (s) => !s.includes('node_modules') });
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const helmDir = join(dir, 'helm'); cpSync('riverboat/integration', helmDir, { recursive: true });
writeFileSync(join(helmDir, 'package.json'), '{"type":"module"}');
const F = (f) => import(pathToFileURL(join(dir, f)).href);
const H = (f) => import(pathToFileURL(join(helmDir, f)).href);
const complete = (engine) => { while (!engine.complete) { const s = engine.steps[engine.index]; engine.submit(s.answer); if (!engine.complete) engine.focus(engine.index + 1); } return engine.score; };

test('rig registry: yard kinds build the layouts rigLayout always made, and the boat is registered', async () => {
  const rig = await F('simkit-rig.js'), dyn = await F('simkit-dynamics.js');
  assert.deepEqual(rig.RIG_REGISTRY.list(), ['single', 'doubles', 'triples', 'river-run-boat', 'kenworth-triples', 'afrosphere-one']);
  for (const kind of ['single', 'doubles', 'triples']) assert.deepEqual(rig.rigFor(kind).build(), rig.rigLayout(kind), kind);
  const boat = rig.rigFor('river-run-boat');
  assert.equal(boat.build().name, 'The Blueback Runner'); assert.equal(boat.build().tankGal, 120);
  assert.deepEqual(boat.stations().map((s) => s.id), ['bow', 'helm', 'tank', 'stern']);
  assert.throws(() => rig.RIG_REGISTRY.get('nope'), /Rig not registered/);
  const yard = dyn.yardStart('doubles'); assert.equal(yard.parts.filter((p) => p.kind === 'trailer').length, 2);
});

test('helm: deterministic spool, cut zeroes the axes, events ride the bus, telemetry is the simkit schema', async () => {
  const { createHelm } = await H('simkit-helm.js');
  const run = () => { const h = createHelm(); const out = []; for (let i = 0; i < 600; i++) out.push(h.update(1 / 60, 1, 0.25)); return { h, out }; };
  const a = run(), b = run();
  assert.deepEqual(a.out, b.out, 'same inputs, same helm');
  assert.ok(a.out.at(-1).throttle > 0.95 && a.out.at(-1).steer > 0.9, 'held helm saturates the smoothed axis, as the axis model answers');
  const seen = []; a.h.bus.on('helm', (d) => seen.push(d));
  a.h.update(1 / 60, 0.4, 0); a.h.cut();
  assert.equal(a.h.state.throttle, 0); assert.ok(seen.some((e) => e.why === 'cut'));
  const snap = JSON.parse(a.h.log()); assert.equal(snap.schema, 'blueback-simkit-1'); assert.equal(snap.educationalOnly, true); assert.ok(snap.events.length >= 1);
  assert.equal(a.h.rig.id, 'river-run-boat');
});

test('pre-sail checklist: eight stations on the boat rig, completable, every station a rig station', async () => {
  const { createPreSail, PRESAIL_STEPS } = await H('simkit-presail.js');
  const ps = createPreSail();
  assert.equal(PRESAIL_STEPS.length, 8);
  for (const s of PRESAIL_STEPS) assert.ok(ps.stations.some((st) => st.id === s.role), s.id);
  assert.equal(complete(ps.engine), 8);
  assert.equal(JSON.parse(ps.log()).schema, 'blueback-simkit-1');
});

test('truth ave drills: both decks completable at full score, telemetry holds, the job union is untouched', async () => {
  const drills = await F('truth-ave-drills.js');
  for (const id of ['drill-pedestrian', 'drill-lowbridge']) {
    const s = drills.startDrill(id); assert.ok(s.bus && s.telemetry && s.engine);
    assert.equal(complete(s.engine), s.engine.steps.length, id);
    const snap = JSON.parse(s.log()); assert.equal(snap.schema, 'blueback-simkit-1'); assert.equal(snap.educationalOnly, true);
  }
  assert.equal(drills.downloadDrillLog(null), false);
  const { STREET_JOBS } = await F('prospect-core.js');
  const combined = drills.allStreetJobs();
  // Freeze the known IDs, not the count: a legitimate next episode may append,
  // but an overwritten catalog must not silently discard or reorder any
  // existing job or change its saved-job ID.
  const protectedPrefix = [
    'drop', 'collect', 'sprint', 'getaway', 'cliff', 'kingpin',
    'ep001-last-intake', 'ep002-closed-loop', 'ep003-dead-wire',
    'ep004-unlit-mile', 'ep005-uncollected', 'ep006-uncovered',
    'ep007-undelivered', 'ep008-refreeze', 'ep009-exclusion-zone',
    'ep010-repeat-address', 'ep011-last-car', 'ep012-thousandth-door',
    'ep013-second-story', 'ep014-unallocated', 'ep015-fifteenth-ring',
    'ep016-extra-years', 'ep017-safety-net', 'ep018-two-percent',
    'ep019-twenty-sixth-name', 'ep020-thirty-sixth-grower',
    'ep021-twenty-sixth-day', 'ep022-twenty-fifth-degree',
    'ep023-the-last-lights', 'ep024-the-saturday-run', 'ep025-the-open-count',
    'ep026-the-leftover-evergreen', 'ep027-the-closing-window',
    'ep028-the-empty-seat', 'ep029-the-second-giving',
  ];
  const ids = STREET_JOBS.map(j => j.id);
  assert.deepEqual(ids.slice(0, protectedPrefix.length), protectedPrefix, 'all 6 jobs and Episodes 1–29 retain their exact saved IDs and order');
  // New episodes may append in sequence; do not accept a duplicate/renumbered code.
  for (const [i, job] of STREET_JOBS.slice(6).entries()) {
    const code = 'ep' + String(i + 1).padStart(3, '0');
    assert.ok(job.id.startsWith(code + '-') && job.id.length > code.length + 1, 'ordered episode ID: ' + job.id);
    assert.equal(job.crewCode, code, 'stable crew code: ' + job.id);
  }
  assert.deepEqual(drills.DRILL_JOBS.map(j => j.id), ['drill-pedestrian', 'drill-lowbridge'], 'both drill IDs and order');
  const expected = [...STREET_JOBS, ...drills.DRILL_JOBS];
  assert.deepEqual(combined.map(j => j.id), expected.map(j => j.id), 'preserve every job and drill in order');
  assert.equal(new Set(combined.map(j => j.id)).size, combined.length, 'no duplicate job IDs');
  for (const job of expected) assert.equal(drills.resolveJob(job.id), job, 'job resolves to its own catalog entry: ' + job.id);
  assert.equal(drills.resolveJob('ep029-the-second-giving').name, 'EP 29 · THE SECOND GIVING');
  assert.equal(drills.resolveJob('not-a-registered-street-job'), null);
});

test('law library: twelve charges in docket format, ninety-six deterministic cases, clean text', async () => {
  const law = await F('court-law-cases.js');
  assert.equal(law.LAW_OFFENCE_LIST.length, 12); assert.equal(law.LAW_TOTAL, 96);
  assert.deepEqual(Object.keys(law.LAW_GROUPS), ['law']);
  for (const o of law.LAW_OFFENCE_LIST) { assert.equal(o.group, 'law'); assert.match(o.cls, /^[BCDEM]$/, o.id); for (const pair of [o.scenes, o.evidence, o.defenses]) { assert.equal(pair.length, 2); assert.notEqual(pair[0], pair[1]); assert.ok(pair.every((s) => s.length > 8), o.id); } }
  assert.equal(new Set(law.LAW_OFFENCE_LIST.map((o) => o.id)).size, 12);
  assert.deepEqual(law.lawCaseAt(41), law.lawCaseAt(41)); assert.equal(law.lawCaseAt(41).id, 'LAW-041');
  assert.equal(law.lawCaseAt(0), null); assert.equal(law.lawCaseAt(97), null);
  for (let n = 1; n <= law.LAW_TOTAL; n++) { const c = law.lawCaseAt(n); for (const f of [c.scene, c.evidence, c.defense]) assert.doesNotMatch(f, /[{}|]|undefined|NaN/, c.id); for (const f of [c.evidence, c.defense]) assert.match(f, /[.!?]$/, c.id); }
});

test('law decks: evidence, trial and moot all run through the ScenarioEngine to completion', async () => {
  const core = await F('simkit-core.js'), lawKit = await F('simkit-law.js');
  for (const id of ['evidence', 'trial', 'moot']) { const e = new core.ScenarioEngine(lawKit.LAW_TRACKS[id].steps, new core.EventBus()); assert.equal(complete(e), e.steps.length, id); }
  assert.match(lawKit.CASE_FILE.title, /Riverbend/);
});

test('kmkc layer: walkaround and tower completable through the layer, audio engine aboard, ambience rotates', async () => {
  const { KmkcScenarioLayer } = await F('kmkc-scenarios.js');
  const layer = new KmkcScenarioLayer();
  assert.ok(layer.audio && layer.bus && layer.telemetry);
  layer.focusWalkaround(0); complete(layer.walkaround);
  layer.focusAtc(0); complete(layer.atc);
  assert.deepEqual(layer.score, { walkaround: 10, atc: 6 }); assert.ok(layer.complete);
  const amb = await F('kmkc-ambience.js');
  const a = new amb.KmkcAmbience(); const beats = Array.from({ length: 8 }, () => a.next());
  assert.deepEqual(beats.map((b) => b.tick), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(new Set(beats.map((b) => b.line)).size, 8, 'chatter rotates without repeating');
  assert.match(amb.AMBIENCE_DISCLAIMER, /Not real aircraft/);
});

test('howard mall: the opening shift completable at full score, in the mall\u2019s own kinds', async () => {
  const mall = await F('howard-mall-scenario.js'), core = await F('howard-mall-core.js');
  assert.equal(mall.OPENING_SHIFT.length, 6);
  const text = mall.OPENING_SHIFT.map((s) => s.name + s.lesson + s.question).join(' ');
  for (const k of core.KINDS) assert.ok(text.includes(k.signs[0]) || text.toLowerCase().includes(k.id), k.id);
  const s = mall.startMallScenario(); assert.equal(complete(s.engine), 6);
  assert.equal(JSON.parse(s.log()).schema, 'blueback-simkit-1');
});

test('simkit package: manifest parses, contract ships, copies byte-identical to the vendored runtime', () => {
  const manifest = JSON.parse(readFileSync('simkit/manifest.json', 'utf8'));
  assert.equal(manifest.name, 'blueback-simkit'); assert.equal(manifest.telemetrySchema, 'blueback-simkit-1'); assert.equal(manifest.educationalOnly, true);
  const readme = readFileSync('simkit/README.md', 'utf8');
  for (const phrase of ['Opt-in', 'no personal data', 'RigRegistry', 'AudioEngine', 'Disclaimers travel']) assert.ok(readme.includes(phrase), phrase);
  for (const f of ['simkit-core.js', 'simkit-dynamics.js', 'simkit-rig.js', 'simkit-aviation.js', 'simkit-court-view.js', 'simkit-law.js']) assert.equal(readFileSync('simkit/' + f, 'utf8'), readFileSync('axiom0-casino/floor/' + f, 'utf8'), f + ' identical');
  assert.equal(readFileSync('riverboat/integration/simkit-rig.js', 'utf8'), readFileSync('axiom0-casino/floor/simkit-rig.js', 'utf8'), 'riverboat rig copy in sync');
  assert.equal(readFileSync('riverboat/integration/simkit-dynamics.js', 'utf8'), readFileSync('axiom0-casino/floor/simkit-dynamics.js', 'utf8'), 'riverboat dynamics copy in sync');
});
