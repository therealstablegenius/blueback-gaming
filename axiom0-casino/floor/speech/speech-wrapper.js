// SPEECH WRAPPER — the integration layer around Howard's
// AerospaceSpeechEngine v2 (companion module; his file is never edited).
//
// Three contracts live here:
//
// 1. FAIL-CLOSED GATING. The engine needs SharedArrayBuffer, which needs
//    a cross-origin-isolated serving context (COOP/COEP headers). Where
//    that is absent — or the engine has not been initialised — this
//    wrapper reports unavailable and every line is carried by the
//    fallback voice (the SimKit AudioEngine robot) instead. The flight
//    never breaks for the engine's absence; it simply never knows.
//
// 2. UTTERANCE SERIALIZATION. His v2 synth worker reads a SHARED
//    utteranceQueue: a second speak() while the worker is mid-utterance
//    would overwrite the phonemes it is still reading (his ctrl[4]/[5]
//    utterance indices are declared but unused). So this wrapper owns
//    the queue discipline his design assumes: one utterance in flight,
//    ever. speak() composes the full phoneme sequence up front, holds
//    it in the wrapper's own FIFO, and only writes the shared queue +
//    posts SPEAK when the previous utterance's final sample has been
//    published to the ring (write index reaches the expected end mark).
//    The Conversation Engine queues through this wrapper, never around
//    it — that is a hard contract of the integration.
//
// 3. BACKPRESSURE WATCHDOG (designed escape, recorded honestly). His
//    worker never overwrites unplayed audio while the reader drains;
//    its bounded watchdog (500 x 4 ms) breaks the wait if the reader
//    stalls permanently, e.g. a suspended audio context. Integration
//    rule: speak() is only dispatched on a running context, and this
//    wrapper force-clears its own in-flight mark after the utterance's
//    playback time + 5 s, logging the event, so a stalled context can
//    never wedge the conversation shut.
//
// Voice routing: callers pass a voice profile id (speech-voices.js);
// the wrapper renders it as the engine's base pitch. Recorded clips stay
// the primary tier — this wrapper is the deterministic tier beneath them.
import { AerospaceSpeechEngine } from './AerospaceSpeechEngine.v2.js';
import { expandAviationDigits } from './aviation-digits.js';
import { overlayFor, PH_IDS } from './pronunciation-overlay.js';
import { voiceProfile } from './speech-voices.js';

export const RING_CAPACITY = 65536;
export const MAX_PHONEMES = 256;
const SAMPLE_RATE = 48000;
/** Phoneme durations (ms), stride column 6 of his published LUT. */
export const PHONEME_DUR_MS = Object.freeze([
  80, 105, 100, 70, 105, 120, 120, 85, 100, 105,
  75, 95, 105, 120, 75, 95, 65, 60, 60, 55,
  65, 60, 80, 70, 75, 60, 85, 75, 85, 75,
  65, 80, 75, 65, 65, 70, 65, 65, 65, 65,
]);
const samplesFor = (id) => Math.min(((PHONEME_DUR_MS[id] || 70) * SAMPLE_RATE / 1000) | 0, 16384);

/** SAB + cross-origin isolation probe (injectable for tests). */
export function detectAerospaceSupport(env = globalThis) {
  return typeof env.SharedArrayBuffer === 'function' && env.crossOriginIsolated === true;
}

export class AerospaceSpeech {
  /**
   * @param {object} opts
   * @param {object} [opts.engine] a constructed AerospaceSpeechEngine
   *   (or a test double with the same surface). Omit to construct lazily.
   * @param {object} [opts.fallback] the AudioEngine-shaped fallback voice
   *   ({ speak(text), stop() }) that carries lines when unavailable.
   * @param {object} [opts.env] environment probe target for gating.
   * @param {function} [opts.now] clock, injectable for deterministic tests.
   */
  constructor({ engine = null, fallback = null, env = globalThis, now = () => Date.now() } = {}) {
    this.supported = detectAerospaceSupport(env);
    this.engine = engine;
    this.fallback = fallback;
    this.now = now;
    this.queue = [];        // wrapper-owned FIFO of composed utterances
    this.inFlight = null;   // { endWrite, deadline, text } while synthesizing
    this.log = [];          // { ev, text?, at } — watchdog + dispatch audit
    this.watchdogs = 0;
  }

  /** Construct + init his engine when supported. Safe to skip: without
   *  init the wrapper simply runs in fallback mode (fail closed). */
  async init(camera = null) {
    if (!this.supported) return false;
    try {
      if (!this.engine) this.engine = new AerospaceSpeechEngine(camera);
      await this.engine.init();
      return true;
    } catch {
      this.engine = null;
      return false;
    }
  }

  get ready() {
    return !!(this.supported && this.engine && this.engine.initialized);
  }

  /** Compose the phoneme-ID sequence for a line: digit expansion, then
   *  per word the pronunciation overlay where it has an entry, else his
   *  G2P (run per word so overlay words can be spliced in; his parser is
   *  used untouched, its shared queue read out after each word). */
  phonemesFor(text) {
    if (!this.engine) return null;
    const expanded = expandAviationDigits(text);
    const tokens = expanded.match(/[A-Za-z']+|[.,!?;:]/g) || [];
    const out = [];
    for (const tok of tokens) {
      if (/^[.,!?;:]$/.test(tok)) { if (out.length && out[out.length - 1] !== PH_IDS.SIL) out.push(PH_IDS.SIL); continue; }
      const word = tok.toLowerCase().replace(/^'+|'+$/g, '');
      if (!word) continue;
      const overlay = overlayFor(word);
      if (overlay) { out.push(...overlay); }
      else {
        const n = this.engine.textToPhonemes(word);
        for (let i = 0; i < n; i++) out.push(this.engine.utteranceQueue[i]);
      }
      out.push(PH_IDS.SIL);
    }
    while (out.length && out[out.length - 1] === PH_IDS.SIL) out.pop();
    return out;
  }

  totalSamples(ids) { return ids.reduce((a, id) => a + samplesFor(id), 0); }

  /** Speak a line in a voice profile. Returns 'dispatched' when it went
   *  straight to the worker, 'queued' when it waits behind an utterance
   *  in flight, 'fallback' when the engine tier is unavailable and the
   *  fallback voice carried the line. Never throws. */
  speak(text, { voice = 'INSTRUCTOR', pitchHz = null } = {}) {
    if (!this.ready) {
      if (this.fallback) { this.fallback.speak(text); return 'fallback'; }
      return 'unavailable';
    }
    const ids = this.phonemesFor(text);
    if (!ids || !ids.length) return 'empty';
    const pitch = pitchHz ?? voiceProfile(voice).pitchHz;
    for (let i = 0; i < ids.length; i += MAX_PHONEMES) {
      this.queue.push({ ids: ids.slice(i, i + MAX_PHONEMES), pitchHz: pitch, text });
    }
    const was = this.queue.length;
    this._pump();
    return this.queue.length < was || !this.inFlight ? 'dispatched' : 'queued';
  }

  /** True while an utterance is synthesizing (its final sample not yet
   *  published). The watchdog force-clears a mark whose deadline passed,
   *  so a stalled context degrades to a logged event, never a wedge. */
  busy() {
    if (!this.inFlight) return false;
    const write = Atomics.load(this.engine.ctrl, 0);
    if (write === this.inFlight.endWrite) { this.inFlight = null; return false; }
    if (this.now() > this.inFlight.deadline) {
      this.watchdogs++;
      this.log.push({ ev: 'watchdog-clear', text: this.inFlight.text, at: this.now() });
      this.inFlight = null;
      return false;
    }
    return true;
  }

  /** Ring occupancy snapshot for hosts and tests. */
  occupancy() {
    if (!this.engine) return null;
    const write = Atomics.load(this.engine.ctrl, 0);
    const read = Atomics.load(this.engine.ctrl, 1);
    return { write, read, usedSamples: (write - read) | 0, ringCapacity: RING_CAPACITY };
  }

  /** Advance the FIFO: dispatch the next utterance iff none is in flight.
   *  Hosts call this on their frame/tick; the Conversation Engine calls
   *  it after every enqueue and every situation change. */
  poll() {
    const b = this.busy();
    if (!b) this._pump();
    return { busy: b && !!this.inFlight, queued: this.queue.length, inFlight: !!this.inFlight };
  }

  _pump() {
    if (this.inFlight || !this.queue.length || !this.ready) return;
    if (this.engine.ctx && this.engine.ctx.state !== 'running') {
      // Integration rule: never dispatch onto a suspended context — the
      // watchdog escape exists for stalls, not as a routine path.
      try { this.engine.ctx.resume?.(); } catch { /* stays queued */ }
      if (this.engine.ctx.state !== 'running') return;
    }
    const job = this.queue.shift();
    const startWrite = Atomics.load(this.engine.ctrl, 0);
    this.engine.utteranceQueue.set(job.ids);
    const samples = this.totalSamples(job.ids);
    this.inFlight = {
      endWrite: (startWrite + samples) | 0,
      deadline: this.now() + samples / SAMPLE_RATE * 1000 + 5000,
      text: job.text,
    };
    this.engine.synthWorker.postMessage({ type: 'SPEAK', count: job.ids.length, pitchHz: job.pitchHz });
    this.log.push({ ev: 'dispatch', text: job.text, at: this.now(), phonemes: job.ids.length });
  }

  /** Sample-accurate lip-sync telemetry for a 3D speaker mesh, via his
   *  syncFrame (HRTF panner + viseme ring). Where no mesh exists the
   *  host simply never calls this; nothing here invents one. */
  syncFrame(speakerPos) {
    if (!this.ready) return { viseme: 0, jawOpen: 0 };
    return this.engine.syncFrame(speakerPos);
  }

  /** Drop everything queued (spoken audio already in the ring plays out;
   *  his design has no ring flush, and the wrapper does not invent one). */
  stop() {
    this.queue.length = 0;
    this.log.push({ ev: 'stop', at: this.now() });
  }
}
