// FIXED EDITION — node:test determinism + integration battery.
// Exact gates live here (the harness is the smoke gate): phoneme
// sequences, trie loads, DNA sanitizing, the normalizer, and the
// SpeechArbitrator's serialization/priority contract incl. the
// preempt:false integration rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AerospaceSpeechSuite, StaticPronunciationTrie, AviationTextNormalizer,
  SpeechArbitrator, SPEECH_PRIORITY, CHANNEL_OWNER, sanitizeVoiceDNA, PH
} from '../src/index.js';

test('trie: lookups deterministic and seed words resolve', () => {
  const enc = new TextEncoder();
  const t1 = new StaticPronunciationTrie(); const t2 = new StaticPronunciationTrie();
  for (const word of ['TELEMETRY', 'WHEELER', 'QUINDAR', 'NOMINAL', 'TRAJECTORY']) {
    const bytes = enc.encode(word);
    const oa = new Uint8Array(32); const ob = new Uint8Array(32);
    const na = t1.lookupSlice(bytes, 0, bytes.length, oa, 0, 32);
    const nb = t2.lookupSlice(bytes, 0, bytes.length, ob, 0, 32);
    assert.ok(na > 0, `${word} resolves in the seed lexicon`);
    assert.equal(na, nb);
    assert.deepEqual([...oa.slice(0, na)], [...ob.slice(0, nb)]);
  }
});

test('g2p: suite phoneme sequences are deterministic and digits are audible', () => {
  const s1 = new AerospaceSpeechSuite(null); const s2 = new AerospaceSpeechSuite(null);
  const line = 'Squawk 7700, heading 270, FL350';
  const q1 = new Uint8Array(256); const q2 = new Uint8Array(256);
  const n1 = s1._textToPhonemes(line, q1);
  const n2 = s2._textToPhonemes(line, q2);
  assert.equal(n1, 69, 'his verified count for this line');
  assert.equal(n1, n2);
  assert.deepEqual([...q1.slice(0, n1)], [...q2.slice(0, n2)]);
  const silent = new AerospaceSpeechSuite(null);
  const q3 = new Uint8Array(256);
  assert.ok(silent._textToPhonemes('270', q3) > 0, 'bare digits produce phonemes via the normalizer');
});

test('normalizer: spec example byte-for-byte; ICAO decimal; FL expansion', () => {
  const buf = new Uint8Array(512);
  const norm = new AviationTextNormalizer({ strictIcao: false, maxOutputLen: 512 });
  const n = norm.normalize('Caution, G-load 4.5 at FL350, squawk 7700.', { targetBuf: buf });
  assert.equal(Buffer.from(buf.subarray(0, n)).toString('ascii'),
    'CAUTION, G-LOAD FOUR POINT FIVE AT FLIGHT LEVEL THREE FIVE ZERO, SQUAWK SEVEN SEVEN ZERO ZERO.');
  const icao = new AviationTextNormalizer({ strictIcao: true, maxOutputLen: 512 });
  const n2 = icao.normalize('118.1', { targetBuf: buf });
  assert.equal(Buffer.from(buf.subarray(0, n2)).toString('ascii'), 'ONE ONE EIGHT DECIMAL ONE');
  const n3 = norm.normalize('9', { targetBuf: buf });
  assert.equal(Buffer.from(buf.subarray(0, n3)).toString('ascii'), 'NINER');
});

test('dna: sanitizeVoiceDNA clamps hostile input to the stability envelope', () => {
  const safe = sanitizeVoiceDNA(new Float32Array([NaN, 99, -5, Infinity, 1.5, -1, 500, 10, 0.01, 1.05, -2, 9]));
  assert.equal(safe[0], 115);
  assert.ok(safe[9] < 0.99 && safe[9] >= 0.9, 'resonator radius inside the unit circle with margin');
  const s = new AerospaceSpeechSuite(null);
  s.setVoiceDNA(0, new Float32Array([9999, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]));
  assert.ok(s.voiceDnaBank[9] < 0.99, 'bank write is sanitized too');
});

test('trie load: oversize and corrupt buffers are rejected loudly; valid loads reconcile', () => {
  const small = new StaticPronunciationTrie(64, 256);
  assert.throws(() => small.loadBinaryBuffer(new Int32Array(28 * 65), new Uint8Array(4)), RangeError);
  assert.throws(() => small.loadBinaryBuffer(new Int32Array(30), new Uint8Array(4)), RangeError);
  const ok = new StaticPronunciationTrie(64, 256);
  const nodes = new Int32Array(28 * 2).fill(-1);
  ok.loadBinaryBuffer(nodes, new Uint8Array(0));
  assert.equal(ok.nodeCount, 2, 'nodeCount reconciles from the loaded buffer');
});

// ------------------------------------------------------------ arbitrator
function mockSuite() {
  const calls = [];
  const listeners = [];
  const owners = new Array(8).fill(CHANNEL_OWNER.IDLE);
  return {
    calls, listeners,
    getChannelOwner: (v) => owners[v],
    setOwner: (v, o) => { owners[v] = o; },
    addUtteranceDoneListener: (fn) => listeners.push(fn),
    done: (v) => listeners.forEach(fn => fn(v)),
    speak: (v, text, opts) => { calls.push({ v, text, opts }); return true; }
  };
}

test('arbitrator: serializes per channel and ALWAYS passes preempt:false', () => {
  const suite = mockSuite();
  const arb = new SpeechArbitrator(suite);
  assert.equal(arb.speak(1, 'First line.'), 'spoken');
  assert.equal(arb.speak(1, 'Second line.'), 'queued');
  assert.equal(suite.calls.length, 1, 'second line held while the first is in flight');
  suite.done(1);
  assert.equal(suite.calls.length, 2, 'second line dispatched on completion');
  assert.ok(suite.calls.every(c => c.opts.preempt === false), 'integration rule: preempt:false on every dispatch');
});

test('arbitrator: safety jumps the queue and preempts queued lower priorities', () => {
  const suite = mockSuite();
  const arb = new SpeechArbitrator(suite);
  arb.speak(0, 'Routine one.');
  arb.speak(0, 'Ambient color.', { priority: SPEECH_PRIORITY.AMBIENT });
  arb.speak(0, 'Routine two.', { priority: SPEECH_PRIORITY.RESPONSE });
  arb.speak(0, 'Caution, high G.', { priority: SPEECH_PRIORITY.SAFETY, preempt: true });
  suite.done(0);
  assert.equal(suite.calls[1].text, 'Caution, high G.', 'safety speaks next');
  suite.done(0);
  assert.equal(suite.calls[2].text, 'Routine two.');
  suite.done(0);
  assert.equal(suite.calls.length, 3, 'the ambient line was dropped by the safety preemption');
});

test('arbitrator: ambient drops on a busy channel; foreign-owned channels are refused', () => {
  const suite = mockSuite();
  const arb = new SpeechArbitrator(suite);
  arb.speak(4, 'Instructor talking.');
  assert.equal(arb.speak(4, 'Crowd murmur.', { priority: SPEECH_PRIORITY.AMBIENT, dropIfBusy: true }), 'dropped');
  suite.setOwner(5, CHANNEL_OWNER.WEBRTC);
  assert.equal(arb.speak(5, 'Synth on a relay channel.'), 'dropped');
  assert.equal(arb.stats.refusedProducer, 1);
});

test('arbitrator: channel ownership in the real suite starts IDLE on all channels', () => {
  const s = new AerospaceSpeechSuite(null);
  for (let v = 0; v < 8; v++) assert.equal(s.getChannelOwner(v), CHANNEL_OWNER.IDLE);
  assert.equal(PH.SIL, 0);
});
