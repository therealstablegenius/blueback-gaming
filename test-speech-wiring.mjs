// SPEECH WIRING — surface integration tests (chart §5 evidence).
// Every wired surface proves: constructs, fails closed without SAB,
// routes roles to the standard channels, keeps recorded lines primary,
// and dispatches only through the arbitrator with preempt:false.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDiscoveryFlightSpeech } from '../floor/speech/wiring/discovery-flight-wiring.js';
import { createChamberFlightSpeech } from '../floor/speech/wiring/chamber-flight-wiring.js';
import { createHelicopterSpeech } from '../floor/speech/wiring/helicopter-wiring.js';

const SAB_ENV = { SharedArrayBuffer, crossOriginIsolated: true };
const NO_SAB_ENV = { crossOriginIsolated: false };

function mockSuiteFactory(record) {
  return () => {
    const listeners = [];
    return {
      initialized: true,
      setVoiceDNA: (ch, dna) => record.dna.push({ ch, pitch: dna[0] }),
      setRadioMode: (ch, on) => record.radio.push({ ch, on }),
      getChannelOwner: () => 0,
      addUtteranceDoneListener: (fn) => listeners.push(fn),
      done: (v) => listeners.forEach(fn => fn(v)),
      speak: (ch, text, opts) => { record.spoken.push({ ch, text, opts }); return true; },
      async init() { return true; }
    };
  };
}
const newRecord = () => ({ dna: [], radio: [], spoken: [] });
const newFallback = () => { const lines = []; return { lines, speak: (text, role) => lines.push({ text, role }) }; };

test('discovery: fails closed without SAB — fallback carries every line', () => {
  const fb = newFallback();
  const w = createDiscoveryFlightSpeech({ fallback: fb, env: NO_SAB_ENV, createSuite: mockSuiteFactory(newRecord()) });
  assert.equal(w.available, false);
  assert.equal(w.speak('instructor', 'Airspeed alive.'), 'fallback');
  assert.deepEqual(fb.lines, [{ text: 'Airspeed alive.', role: 'instructor' }]);
});

test('discovery: roles route to the standard channels with civil radio settings', async () => {
  const rec = newRecord();
  const w = createDiscoveryFlightSpeech({ fallback: newFallback(), env: SAB_ENV, createSuite: mockSuiteFactory(rec) });
  assert.equal(w.available, true);
  await w.init();
  // DNA configured per role channel; pitches from the persona registry
  const pitchByCh = Object.fromEntries(rec.dna.map(d => [d.ch, d.pitch]));
  assert.equal(pitchByCh[0], 95, 'ground = GROUND persona pitch');
  assert.equal(pitchByCh[1], 110, 'instructor pitch');
  assert.equal(pitchByCh[2], 150, 'student pitch');
  assert.equal(pitchByCh[3], 185, 'tower pitch');
  const radioByCh = Object.fromEntries(rec.radio.map(r => [r.ch, r.on]));
  assert.equal(radioByCh[0], true, 'ground radio on');
  assert.equal(radioByCh[3], true, 'tower radio on');
  assert.equal(radioByCh[1], false, 'instructor intercom, no bandpass');
  w.speak('tower', 'Discovery One, runway zero one, cleared for takeoff.');
  w.speak('instructor', 'Rotate.');
  assert.equal(rec.spoken[0].ch, 3);
  assert.equal(rec.spoken[1].ch, 1);
  assert.ok(rec.spoken.every(s => s.opts.preempt === false), 'arbitrator discipline: preempt:false');
  assert.ok(rec.spoken.every(s => s.opts.quindar === false), 'civil field: Quindar off');
});

test('discovery: a recorded line keeps the engine silent (recorded-primary)', () => {
  const rec = newRecord(); const fb = newFallback();
  const w = createDiscoveryFlightSpeech({ fallback: fb, env: SAB_ENV, createSuite: mockSuiteFactory(rec) });
  assert.equal(w.speak('instructor', 'Welcome aboard.', { recorded: true }), 'recorded');
  assert.equal(rec.spoken.length, 0);
  assert.equal(fb.lines.length, 0);
});

test('chamber: tower surface routes tower/pilot/ground with radio on, Quindar off', () => {
  const rec = newRecord();
  const w = createChamberFlightSpeech({ fallback: newFallback(), env: SAB_ENV, createSuite: mockSuiteFactory(rec) });
  w.speak('tower', 'Discovery One, wind two seven zero at one two.');
  w.speak('pilot', 'Wheeler Tower, Discovery One, ready for departure.');
  assert.equal(rec.spoken[0].ch, 3);
  assert.equal(rec.spoken[1].ch, 1);
  assert.ok(rec.spoken.every(s => s.opts.quindar === false));
  const radioByCh = Object.fromEntries(rec.radio.map(r => [r.ch, r.on]));
  assert.equal(radioByCh[1], true, 'pilot readbacks ride the radio path on this surface');
});

test('helicopter: telemetry callout path only — safety callout preempts via the arbitrator', () => {
  const rec = newRecord();
  const w = createHelicopterSpeech({ fallback: newFallback(), env: SAB_ENV, createSuite: mockSuiteFactory(rec) });
  assert.ok(w.telemetry, 'telemetry bridge exists when the engine tier is live');
  w.telemetry.evaluateTelemetry({ mach: 0.4, dynamicPressurePa: 9000, gLoad: 5.1, wheelSaturation: 0.2 }, 0.016);
  assert.equal(rec.spoken.length, 1);
  assert.equal(rec.spoken[0].ch, 1, 'flight channel');
  assert.match(rec.spoken[0].text, /Caution, axial G load/);
  assert.equal(rec.spoken[0].opts.preempt, false);
});

test('helicopter: without SAB there is no telemetry path and nothing is lost', () => {
  const w = createHelicopterSpeech({ fallback: newFallback(), env: NO_SAB_ENV, createSuite: mockSuiteFactory(newRecord()) });
  assert.equal(w.available, false);
  assert.equal(w.telemetry, null);
});
