/**
 * ezmerelda/conversation.js — the discipline between the mind and the
 * voice.
 *
 * Ezmerelda thinks in streamed tokens (ollama-bridge.js) and speaks
 * through a deterministic engine (../engine). This wrapper is the only
 * path from one to the other, and it holds the standing integration
 * rules:
 *
 *  - EVERY speak goes through the engine's SpeechArbitrator. No code
 *    in this package calls suite.speak* directly, and nothing anywhere
 *    passes preempt:true to the suite — the arbitrator's dispatch is
 *    preempt:false by construction, and preemption exists only as
 *    queue policy (priority order), never as a mid-utterance flush.
 *  - ONE VOICE AT A TIME: this layer keeps its own outbox and submits
 *    a single line to the arbitrator; the next line is submitted only
 *    when the suite reports the previous utterance done.
 *  - PRIORITY CLASSES: SAFETY > HOST (her duties and answers) >
 *    CHATTER (color and bridges). Mapped onto the engine's
 *    SPEECH_PRIORITY — safety maps to SAFETY, host to RESPONSE,
 *    chatter to COLOR.
 *  - STALE LINES DROP SILENTLY: every line carries an age budget.
 *    Chatter that waited too long is yesterday's remark and is dropped
 *    without a sound; host lines get a longer budget; safety lines do
 *    not expire in the outbox.
 *  - FAIL-CLOSED: if the bridge reports the mind unreachable, ask()
 *    speaks a scripted bridge line and a duty line from
 *    fallback-lines.js and reports mode 'fallback'. She never fakes a
 *    thought she did not have.
 */

import { SpeechArbitrator, SPEECH_PRIORITY } from '../engine/src/SpeechArbitrator.js';
import { PERSONA, VOICE_DNA, DEFAULT_VOICE_ID } from './persona.js';
import { GREETINGS, BRIDGE_LINES, DUTY_LINES, makeRotation } from './fallback-lines.js';

export const EZ_PRIORITY = Object.freeze({
  SAFETY: SPEECH_PRIORITY.SAFETY,
  HOST: SPEECH_PRIORITY.RESPONSE,
  CHATTER: SPEECH_PRIORITY.COLOR
});

// Age budgets in the outbox (ms). Infinity = never stale.
const MAX_AGE = Object.freeze({
  [EZ_PRIORITY.SAFETY]: Infinity,
  [EZ_PRIORITY.HOST]: 30000,
  [EZ_PRIORITY.CHATTER]: 6000
});

export class EzmereldaConversation {
  /**
   * @param suite  an AerospaceSpeechSuite (or a test double with the
   *               same speak/getChannelOwner/addUtteranceDoneListener
   *               surface). The suite is NOT initialized here — the
   *               host owns engine lifecycle and cross-origin
   *               isolation; without them the engine refuses to speak
   *               and this layer reports it, per fail-closed.
   * @param bridge an OllamaBridge (optional — without one, she works
   *               scripted-only and says so in `mode`).
   */
  constructor(suite, { bridge = null, voiceId = DEFAULT_VOICE_ID, now = () => Date.now() } = {}) {
    this.suite = suite;
    this.bridge = bridge;
    this.voiceId = voiceId;
    this.now = now;
    this.arbitrator = new SpeechArbitrator(suite);
    this.outbox = [];
    this.inFlight = false;
    this.mode = bridge ? 'live' : 'fallback';
    this.history = [{ role: 'system', content: PERSONA.systemPrompt }];
    this.stats = { spoken: 0, staleDropped: 0, refused: 0, fallbackTurns: 0 };
    this._nextGreeting = makeRotation(GREETINGS);
    this._nextBridge = makeRotation(BRIDGE_LINES);
    this._nextDuty = makeRotation(DUTY_LINES);
    if (typeof suite.addUtteranceDoneListener === 'function') {
      suite.addUtteranceDoneListener((id) => { if (id === this.voiceId) { this.inFlight = false; this._pump(); } });
    }
    if (typeof suite.setVoiceDNA === 'function') suite.setVoiceDNA(voiceId, VOICE_DNA);
  }

  /** Queue a line for her voice. Returns the outbox depth. */
  say(text, { priority = EZ_PRIORITY.HOST } = {}) {
    if (!text || !String(text).trim()) return this.outbox.length;
    this.outbox.push({ text: String(text).trim(), priority, enqueuedAt: this.now() });
    // Priority-ordered, FIFO within a class — same rule as the engine.
    this.outbox.sort((a, b) => a.priority - b.priority || a.enqueuedAt - b.enqueuedAt);
    this._pump();
    return this.outbox.length;
  }

  greet() { return this.say(this._nextGreeting(), { priority: EZ_PRIORITY.HOST }); }

  _pump() {
    if (this.inFlight) return;
    while (this.outbox.length) {
      const next = this.outbox[0];
      if (this.now() - next.enqueuedAt > (MAX_AGE[next.priority] ?? 0)) {
        this.outbox.shift();
        this.stats.staleDropped++;
        continue; // stale chatter dies quietly; loop takes the next line
      }
      this.outbox.shift();
      const result = this.arbitrator.speak(this.voiceId, next.text, { priority: next.priority });
      if (result === 'spoken') { this.inFlight = true; this.stats.spoken++; }
      else { this.stats.refused++; }
      return;
    }
  }

  /** Host pump for headless hosts/doubles where the suite's
   *  utterance-done signal is driven manually. */
  markIdle() { this.inFlight = false; this._pump(); }

  /**
   * One conversational turn. Streams the bridge's reply into HOST
   * utterances as sentences complete. On any bridge failure, speaks
   * scripted fallback lines and resolves { mode: 'fallback' }.
   */
  async ask(userText) {
    if (!this.bridge) return this._fallbackTurn();
    const healthy = await this.bridge.health();
    if (!healthy) return this._fallbackTurn();
    this.history.push({ role: 'user', content: String(userText) });
    const priorUtterance = this.bridge.onUtterance;
    this.bridge.onUtterance = (u) => this.say(u, { priority: EZ_PRIORITY.HOST });
    let result;
    try {
      result = await this.bridge.chat(this.history);
    } finally {
      this.bridge.onUtterance = priorUtterance;
    }
    if (!result.ok) return this._fallbackTurn();
    this.mode = 'live';
    this.history.push({ role: 'assistant', content: result.text });
    return { mode: 'live', text: result.text };
  }

  _fallbackTurn() {
    this.mode = 'fallback';
    this.stats.fallbackTurns++;
    this.say(this._nextBridge(), { priority: EZ_PRIORITY.HOST });
    this.say(this._nextDuty(), { priority: EZ_PRIORITY.CHATTER });
    return { mode: 'fallback' };
  }
}
