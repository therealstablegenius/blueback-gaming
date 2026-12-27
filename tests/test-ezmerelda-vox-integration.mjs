/**
 * test-ezmerelda-vox-integration.mjs — the Ezmerelda Vox integration
 * battery. Proves, per surface, the fail-closed contract:
 *   no cross-origin isolation → every line rides the surface fallback;
 *   no Ollama → scripted fallback lines, mode reported honestly;
 *   recorded lines → the stack invokes nothing;
 *   every engine dispatch → preempt:false, through the arbitrator.
 *
 * Run: node --test tests/test-ezmerelda-vox-integration.mjs
 * (from ~/workspace/ezmerelda-vox-integration/)
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const FLOOR = join(HERE, '..', 'axiom0-casino', 'floor', 'speech', 'ezmerelda');
const PKG = join(HERE, '..', '..', 'ezmerelda-vox', 'ezmerelda');

const { createEzmereldaHost, detectSpeechSupport, EZ_PRIORITY } = await import(join(FLOOR, 'ezmerelda-host-core.js'));
const { createCasinoFloorEzmerelda } = await import(join(FLOOR, 'casino-floor.js'));
const { createDiscoveryHost, PHASE } = await import(join(FLOOR, 'discovery-host.js'));
const { createFlightCallouts } = await import(join(FLOOR, 'flight-callouts.js'));
const { createCabCompanion } = await import(join(FLOOR, 'corridor-cab.js'));
const { createCitizenTalk, CROWD_CHANNELS } = await import(join(FLOOR, 'kc3d-citizens.js'));
const { createYardCourtLayer, createTruthAveLayer } = await import(join(FLOOR, 'recorded-primary-layer.js'));
const { OllamaBridge } = await import(join(FLOOR, 'ollama-bridge.js'));
const { ZIGGY, DUO_PRIORITY } = await import(join(FLOOR, 'ziggy-voice.js'));

/** A suite double with the arbitrator's expected surface. Records
 *  every speak() call so the battery can audit preempt discipline. */
function mockSuite() {
  const calls = [];
  const dna = [];
  const doneFns = [];
  return {
    calls, dna,
    speak(voiceId, text, opts = {}) { calls.push({ voiceId, text, opts }); return true; },
    getChannelOwner() { return 0; }, // CHANNEL_OWNER.IDLE
    addUtteranceDoneListener(fn) { doneFns.push(fn); },
    setVoiceDNA(id, d) { dna.push({ id, d: Array.from(d) }); },
    setRadioMode() {},
    finish(id) { for (const fn of doneFns) fn(id); },
    async init() { return true; }
  };
}

const NO_ISOLATION = { SharedArrayBuffer: undefined, crossOriginIsolated: false };
const ISOLATED = { SharedArrayBuffer, crossOriginIsolated: true };
const deadFetch = async () => { throw new Error('connect ECONNREFUSED'); };

function ndjsonStream(lines) {
  const enc = new TextEncoder();
  return new ReadableStream({
    start(c) { for (const l of lines) c.enqueue(enc.encode(l + '\n')); c.close(); }
  });
}
function mockOllamaFetch() {
  return async (url) => {
    if (url.endsWith('/api/tags')) return { ok: true, status: 200 };
    if (url.endsWith('/api/chat')) {
      return { ok: true, status: 200, body: ndjsonStream([
        JSON.stringify({ message: { content: 'Well now. ' }, done: false }),
        JSON.stringify({ message: { content: 'That table is yours for the evening.' }, done: true })
      ]) };
    }
    return { ok: false, status: 404 };
  };
}

// ---------- package integrity: deployment copies are byte-identical ----------

test('pairing-layer copies are byte-identical to the Ezmerelda Vox package', (t) => {
  // In the integration staging tree the package sits beside the work
  // and the copies must match it byte for byte. In the repo, the
  // floor copies ARE the shipped source and the package lives in its
  // own home — the comparison skips where the package is not present.
  if (!existsSync(PKG)) { t.skip('Ezmerelda Vox package not beside this tree'); return; }
  for (const f of ['persona.js', 'ollama-bridge.js', 'fallback-lines.js', 'conversation.js', 'index.js', 'ziggy.js']) {
    const a = createHash('md5').update(readFileSync(join(FLOOR, f))).digest('hex');
    const b = createHash('md5').update(readFileSync(join(PKG, f))).digest('hex');
    assert.equal(a, b, `${f} must match the package exactly`);
  }
});

test('no integration file duplicates the engine', () => {
  for (const f of readdirSync(FLOOR)) {
    if (!f.endsWith('.js')) continue;
    const src = readFileSync(join(FLOOR, f), 'utf8');
    assert.ok(!src.includes('class AerospaceSpeechSuite'), `${f} must reference the engine, not copy it`);
  }
});

// ---------- host core: fail closed without isolation ----------

test('detectSpeechSupport requires SAB + crossOriginIsolated', () => {
  assert.equal(detectSpeechSupport(NO_ISOLATION), false);
  assert.equal(detectSpeechSupport(ISOLATED), true);
  assert.equal(detectSpeechSupport({ SharedArrayBuffer, crossOriginIsolated: false }), false);
});

test('no isolation: every line rides the surface fallback, engine never constructed', () => {
  const carried = [];
  let constructed = 0;
  const host = createEzmereldaHost({
    surface: 'test', env: NO_ISOLATION,
    createSuite: () => { constructed++; return mockSuite(); },
    fallbackSpeak: (t, meta) => carried.push({ t, meta })
  });
  assert.equal(host.available, false);
  assert.equal(constructed, 0);
  assert.equal(host.say('Welcome in.'), 'fallback');
  assert.equal(host.alert('Mind the step.'), 'fallback');
  assert.equal(carried.length, 2);
  assert.equal(carried[0].meta.surface, 'test');
});

test('no isolation + member name: greeting by name rides the fallback with the name in it', () => {
  const carried = [];
  const host = createEzmereldaHost({ surface: 'test', env: NO_ISOLATION, fallbackSpeak: (t) => carried.push(t) });
  assert.equal(host.greet('Howard'), 'fallback');
  assert.ok(carried[0].includes('Howard'), 'the member is greeted BY NAME');
});

test('recorded lines invoke nothing, isolated or not', () => {
  const carried = [];
  const host = createEzmereldaHost({ surface: 'test', env: NO_ISOLATION, fallbackSpeak: (t) => carried.push(t) });
  assert.equal(host.say('A recorded line.', { recorded: true }), 'recorded');
  assert.equal(carried.length, 0);
});

// ---------- host core: engine tier under isolation ----------

test('isolated: lines dispatch through the arbitrator, preempt:false on every call, her DNA on her channel', () => {
  const suite = mockSuite();
  const host = createEzmereldaHost({ surface: 'test', env: ISOLATED, createSuite: () => suite, fallbackSpeak: () => { throw new Error('fallback must not fire'); } });
  assert.equal(host.available, true);
  assert.equal(host.say('First line.'), 'engine');
  assert.equal(suite.calls.length, 1);
  assert.equal(suite.calls[0].voiceId, 3);
  for (const c of suite.calls) assert.equal(c.opts.preempt, false, 'preempt:false ALWAYS');
  assert.equal(suite.dna.length, 2, 'the pair: both DNAs set at construction');
  assert.equal(suite.dna[0].id, 3);
  assert.equal(suite.dna[0].d[0], 196.0, 'her authored base pitch');
  assert.equal(suite.dna[1].id, 4);
  assert.equal(suite.dna[1].d[0], 118.0, 'his authored base pitch (package-supplied)');
});

test('priority: a SAFETY line jumps queued chatter', () => {
  const suite = mockSuite();
  const host = createEzmereldaHost({ surface: 'test', env: ISOLATED, createSuite: () => suite });
  host.say('Holding line.');                       // in flight
  host.murmur('Ambient color.');                   // queued (CHATTER)
  host.alert('Safety first.');                     // queued (SAFETY) — must go next
  suite.finish(3);                                  // holding line done → pump
  assert.equal(suite.calls[1].text, 'Safety first.');
  suite.finish(3);
  assert.equal(suite.calls[2].text, 'Ambient color.');
  for (const c of suite.calls) assert.equal(c.opts.preempt, false);
});

// ---------- Ollama seam: down → scripted; up → live ----------

test('ask with Ollama down resolves fallback and speaks scripted bridge + duty lines', async () => {
  const suite = mockSuite();
  const bridge = new OllamaBridge({ fetchImpl: deadFetch });
  const host = createEzmereldaHost({ surface: 'test', env: ISOLATED, createSuite: () => suite, bridge });
  const res = await host.ask('What is open tonight?');
  assert.equal(res.mode, 'fallback');
  assert.equal(host.mode, 'fallback');
  assert.ok(suite.calls.length >= 1, 'her scripted lines were spoken, not silence');
  assert.ok(suite.calls[0].text.includes('Give me a moment'), 'bridge line first');
});

test('ask with no bridge at all (public site shape) resolves fallback through the surface path', async () => {
  const carried = [];
  const host = createEzmereldaHost({ surface: 'test', env: NO_ISOLATION, fallbackSpeak: (t) => carried.push(t) });
  const res = await host.ask('Hello?');
  assert.equal(res.mode, 'fallback');
  assert.equal(carried.length, 2, 'bridge + duty lines carried by the surface');
});

test('ask with Ollama up streams utterances live, in order', async () => {
  const suite = mockSuite();
  const bridge = new OllamaBridge({ fetchImpl: mockOllamaFetch() });
  const host = createEzmereldaHost({ surface: 'test', env: ISOLATED, createSuite: () => suite, bridge });
  const res = await host.ask('Evening, Ezmerelda.');
  assert.equal(res.mode, 'live');
  assert.equal(suite.calls[0].text, 'Well now.');
  suite.finish(3);
  assert.equal(suite.calls[1].text, 'That table is yours for the evening.');
});

// ---------- casino floor (flagship) ----------

test('casino floor: member greeted by name; announcements rotate deterministically', () => {
  const carried = [];
  const ez = createCasinoFloorEzmerelda({ env: NO_ISOLATION, fallbackSpeak: (t) => carried.push(t) });
  assert.equal(ez.greetMember('Howard'), 'fallback');
  assert.ok(carried[0].includes('Howard'));
  ez.announce(); ez.announce();
  assert.notEqual(carried[1], carried[2], 'rotation advances');
});

// ---------- discovery host: phase gate ----------

test('discovery host: BRIEFING speaks, FLIGHT defers to the clips, DEBRIEF speaks', async () => {
  const carried = [];
  const ez = createDiscoveryHost({ env: NO_ISOLATION, fallbackSpeak: (t) => carried.push(t) });
  assert.equal(ez.welcome(), 'fallback');
  ez.setPhase(PHASE.FLIGHT);
  assert.equal(ez.welcome(), 'recorded');
  assert.deepEqual(await ez.ask('Am I ready?'), { mode: 'recorded' });
  ez.setPhase(PHASE.DEBRIEF);
  assert.equal(ez.welcomeBack(), 'fallback');
  assert.equal(carried.length, 2, 'nothing was spoken during FLIGHT phase');
});

// ---------- flight callouts ----------

test('flight callouts: tower/crew route through the binding; host lines stay off working channels', () => {
  const seen = [];
  const binding = { speak: (role, text, opts) => { seen.push({ role, text, opts }); return 'spoken'; } };
  const fc = createFlightCallouts({ binding });
  fc.towerCallout('Wind one eight zero at eight.', { safety: true });
  fc.crewCallout('Density altitude three thousand one hundred.', { safety: true });
  assert.equal(seen[0].role, 'TOWER');
  assert.equal(seen[0].opts.priority, 0, 'SAFETY class');
  assert.equal(seen[1].role, 'CREW_CHIEF');
  assert.equal(seen[1].opts.priority, 0);
  const hostLines = [];
  const fc2 = createFlightCallouts({ binding: null, fallbackSpeak: (t, m) => hostLines.push({ t, m }) });
  assert.equal(fc2.chamberWelcome(), 'fallback');
  assert.equal(hostLines[0].m.role, 'HOST', 'Ezmerelda hosts; she does not take the tower channel');
  assert.equal(fc2.towerCallout('Cleared for takeoff.'), 'fallback', 'no binding: fallback carries the callout');
});

// ---------- corridor cab ----------

test('cab companion: overspeed fires once per edge + cooldown; replay is deterministic', () => {
  const mk = () => createCabCompanion({ env: NO_ISOLATION, fallbackSpeak: () => {}, thresholds: { companionEverySteps: Infinity } });
  const drive = (cab) => {
    const out = [];
    for (let i = 0; i < 100; i++) out.push(...cab.step({ speedMph: 60, speedLimitMph: 70, brakeLinePsi: 120, brakeLineMinPsi: 90, articulationDeg: 5 }));
    for (let i = 0; i < 10; i++) out.push(...cab.step({ speedMph: 82, speedLimitMph: 70, brakeLinePsi: 120, brakeLineMinPsi: 90, articulationDeg: 5 }));
    for (let i = 0; i < 50; i++) out.push(...cab.step({ speedMph: 82, speedLimitMph: 70, brakeLinePsi: 120, brakeLineMinPsi: 90, articulationDeg: 5 }));
    return out.map(f => `${f.kind}:${f.text}`);
  };
  const a = drive(mk());
  const b = drive(mk());
  assert.deepEqual(a, b, 'same state sequence → same callouts');
  assert.equal(a.filter(s => s.startsWith('overspeed')).length, 1, 'one overspeed callout for one continuous episode');
});

test('cab companion: brake-line and articulation alerts fire at SAFETY/HOST classes', () => {
  const cab = createCabCompanion({ env: NO_ISOLATION, fallbackSpeak: () => {}, thresholds: { companionEverySteps: Infinity } });
  const fired = cab.step({ speedMph: 40, speedLimitMph: 70, brakeLinePsi: 60, brakeLineMinPsi: 90, articulationDeg: 40 });
  const kinds = fired.map(f => f.kind).sort();
  assert.deepEqual(kinds, ['articulation', 'brake']);
  assert.equal(fired.find(f => f.kind === 'brake').priority, EZ_PRIORITY.SAFETY);
});

// ---------- KC3D citizens ----------

test('citizens: wake speaks AMBIENT on the crowd band and drops when busy', async () => {
  const suite = mockSuite();
  const talk = createCitizenTalk({ suite });
  const r1 = await talk.wake({});
  assert.equal(r1.mode, 'scripted');
  assert.ok(CROWD_CHANNELS.includes(suite.calls[0].voiceId), 'crowd band channel');
  // Channel now busy (arbitrator holds in-flight): further ambient wakes drop.
  const talk2 = createCitizenTalk({ suite: mockSuite() });
  talk2.arbitrator.speak(4, 'Someone talking.', { priority: 3, dropIfBusy: true });
  const dropped = talk2.arbitrator.speak(4, 'Second citizen.', { priority: 3, dropIfBusy: true });
  assert.equal(dropped, 'dropped', 'ambient never competes with a voice in flight');
});

test('citizens: no suite → scripted lines ride the city talk path', async () => {
  const carried = [];
  const talk = createCitizenTalk({ suite: null, fallbackSpeak: (t) => carried.push(t) });
  const r = await talk.wake({});
  assert.equal(r.mode, 'scripted');
  assert.equal(carried.length, 2);
});

// ---------- Yard Court / Truth Ave: recorded primary ----------

test('yard court: a recorded line invokes nothing in the stack; an unrecorded line uses the tier', () => {
  const carried = [];
  const court = createYardCourtLayer({ env: NO_ISOLATION, fallbackSpeak: (t) => carried.push(t) });
  assert.equal(court.speakLine('Order in the court.', { hasClip: true }), 'recorded');
  assert.equal(carried.length, 0, 'the recording carried it — the stack stayed silent');
  assert.equal(court.speakLine('An unscripted procedural question.', { hasClip: false }), 'fallback');
  assert.equal(carried.length, 1);
  assert.equal(court.doorWelcome(), 'fallback');
});

test('truth ave: recorded episode lines invoke nothing; door welcome is hers', () => {
  const carried = [];
  const ave = createTruthAveLayer({ env: NO_ISOLATION, fallbackSpeak: (t) => carried.push(t) });
  assert.equal(ave.speakLine('Episode line.', { hasClip: true }), 'recorded');
  assert.equal(carried.length, 0);
  assert.equal(ave.doorWelcome(), 'fallback');
  assert.ok(carried[0].includes('Ezmerelda'));
});

// ---------- THE PAIR: Ziggy alongside Ezmerelda (standing rule) ----------

test('the pair is package-supplied: Ziggy\u2019s persona, DNA, and channel come from the package, not from here', () => {
  assert.equal(ZIGGY.channel, 4, 'DEFAULT_ZIGGY_VOICE_ID from the package');
  assert.equal(ZIGGY.voiceDNA[0], 118.0, 'his authored baritone');
  assert.equal(ZIGGY.persona.name, 'Ziggy');
  const suite = mockSuite();
  const host = createEzmereldaHost({ surface: 'test', env: ISOLATED, createSuite: () => suite, fallbackSpeak: () => {} });
  assert.equal(host.ziggy.engineReady, true);
  assert.equal(host.ziggy.swapPointActive, false);
});

test('the Stage: Ziggy\u2019s narration waits while Ezmerelda holds the floor, then takes it on his own channel', () => {
  const suite = mockSuite();
  const carried = [];
  const ez = createCasinoFloorEzmerelda({
    env: ISOLATED, createSuite: () => suite,
    fallbackSpeak: (t) => carried.push(t)
  });
  assert.equal(ez.announce('Floor announcement.'), 'engine');
  assert.equal(suite.calls.length, 1);
  assert.equal(suite.calls[0].voiceId, 3, 'her channel');
  ez.narrate('A narration line.');
  assert.equal(suite.calls.length, 1, 'held in his outbox — one voice at a time, the Stage holds the floor for her');
  suite.finish(3);
  assert.equal(suite.calls.length, 2, 'the floor changed hands as her utterance completed');
  assert.equal(suite.calls[1].voiceId, 4, 'his channel, his DNA');
  assert.equal(suite.calls[1].text, 'A narration line.');
  assert.equal(carried.length, 0, 'nothing fell to fallback on an engine surface');
  for (const c of suite.calls) assert.equal(c.opts.preempt, false);
});

test('the Stage: a SAFETY initiative jumps a queued narration; at equal class the host precedes the narrator', () => {
  const suite = mockSuite();
  const ez = createCasinoFloorEzmerelda({
    env: ISOLATED, createSuite: () => suite,
    fallbackSpeak: () => {}
  });
  ez.announce('Holding the floor.');
  ez.narrate('Narration, in no hurry.');
  ez.host.sayInitiative('Safety initiative.', { priority: 0, kind: 'alert' });
  suite.finish(3);
  assert.equal(suite.calls[1].text, 'Safety initiative.', 'safety class beats narration class when the floor frees');
  assert.equal(suite.calls[1].voiceId, 3);
  suite.finish(3);
  assert.equal(suite.calls[2].text, 'Narration, in no hurry.');
  assert.equal(suite.calls[2].voiceId, 4);
  for (const c of suite.calls) assert.equal(c.opts.preempt, false, 'preempt:false across the pair');
});

test('duo without isolation: both voices ride the fallback in order', () => {
  const carried = [];
  const ez = createCasinoFloorEzmerelda({ env: NO_ISOLATION, fallbackSpeak: (t) => carried.push(t) });
  ez.announce();
  ez.narrate();
  assert.equal(carried.length, 2);
  assert.ok(carried[1].includes('built the slow way'), 'his narration line followed her announcement');
});

test('discovery narration: clips primary in every phase; guide lines are ground-only', () => {
  const carried = [];
  const ez = createDiscoveryHost({ env: NO_ISOLATION, fallbackSpeak: (t) => carried.push(t) });
  assert.equal(ez.narrate('A library line.', { recorded: true }), 'recorded');
  assert.equal(carried.length, 0);
  assert.equal(ez.narrate(), 'fallback', 'BRIEFING: unrecorded guide line speaks');
  ez.setPhase(PHASE.FLIGHT);
  assert.equal(ez.narrate(), 'recorded', 'FLIGHT: guide lines defer to the clips');
  assert.equal(carried.length, 1);
});

test('cab: Ziggy narrates a landmark once per edge, alongside her callouts', () => {
  const carried = [];
  const cab = createCabCompanion({ env: NO_ISOLATION, fallbackSpeak: (t) => carried.push(t), thresholds: { companionEverySteps: Infinity } });
  const calm = { speedMph: 65, speedLimitMph: 70, brakeLinePsi: 120, brakeLineMinPsi: 90, articulationDeg: 4 };
  let fired = cab.step({ ...calm, landmark: 'gateway-arch' });
  assert.equal(fired.length, 1);
  assert.equal(fired[0].voice, 'ziggy');
  assert.equal(fired[0].kind, 'landmark');
  assert.ok(fired[0].text.includes('Six hundred thirty feet'));
  fired = cab.step({ ...calm, landmark: 'gateway-arch' });
  assert.equal(fired.length, 0, 'same landmark does not re-narrate');
  fired = cab.step({ ...calm, landmark: 'columbia' });
  assert.equal(fired.length, 1, 'a new landmark is a new narration');
});

test('citizens: Ziggy guides through the duo gate; citizens keep the crowd band', async () => {
  const carried = [];
  const talk = createCitizenTalk({ suite: null, fallbackSpeak: (t) => carried.push(t) });
  assert.equal(talk.guide(), 'fallback');
  assert.ok(carried[0].includes('ledger and a long memory'));
  assert.ok(String(talk.voices.ziggy.channel).startsWith('2'), 'on this surface his guide yields the crowd band');
  assert.deepEqual(talk.voices.citizens.channel, '4-7 (crowd band)');
});

test('flight callouts: Ziggy narrates the experience; recorded stays recorded', () => {
  const seen = [];
  const fc = createFlightCallouts({ binding: null, fallbackSpeak: (t, m) => seen.push({ t, m }) });
  assert.equal(fc.narrateChamber('Intro line.', { recorded: true }), 'recorded');
  assert.equal(seen.length, 0);
  assert.equal(fc.narrateChamber(), 'fallback');
  assert.equal(seen[0].m.role, 'NARRATOR');
  assert.equal(fc.narrateHeli(), 'fallback');
  assert.ok(fc.voices.ezmerelda.tier.includes('never the tower'), 'her boundary is on the surface record');
});

test('court/truth narration: Ziggy\u2019s recorded narration invokes nothing; unrecorded reaches his tier', () => {
  const carried = [];
  const court = createYardCourtLayer({ env: NO_ISOLATION, fallbackSpeak: (t) => carried.push(t) });
  assert.equal(court.narrate('Court narration, recorded.', { hasClip: true }), 'recorded');
  assert.equal(carried.length, 0);
  assert.equal(court.narrate('Unrecorded narration.', { hasClip: false }), 'fallback');
  assert.equal(carried[0], 'Unrecorded narration.');
  assert.equal(court.voices.ziggy.tier.includes('PRIMARY'), true);
});
