/**
 * ezmerelda/conversation.js — the discipline between the minds and
 * the voices.
 *
 * Two speakers live in this package: Ezmerelda, who hosts the house,
 * and Ziggy, its narrator and guide, alongside her (Howard's
 * direction, 2026-12-27). Both think in streamed tokens
 * (ollama-bridge.js) and speak through the deterministic engine
 * (../engine). This module is the only path from a mind to a voice,
 * and it holds the standing integration rules:
 *
 *  - EVERY speak goes through the engine's SpeechArbitrator. No code
 *    in this package calls suite.speak* directly, and nothing anywhere
 *    passes preempt:true to the suite — the arbitrator's dispatch is
 *    preempt:false by construction, and preemption exists only as
 *    queue policy (priority order), never as a mid-utterance flush.
 *  - ONE VOICE AT A TIME — per speaker, and across the pair. Each
 *    speaker submits a single line to their arbitrator and holds the
 *    rest in their own outbox; the shared Stage (below) grants the
 *    floor to one speaker at a time, so the host and the narrator
 *    interleave without ever talking over each other. A line already
 *    speaking is never cut off — the floor changes hands only when an
 *    utterance completes.
 *  - PRIORITY CLASSES: SAFETY > HOST duties / NARRATION > CHATTER,
 *    mapped onto the engine's SPEECH_PRIORITY (host duties and
 *    narration share the RESPONSE class). When both speakers wait at
 *    the same class, the host takes the moment — she runs the room —
 *    and the narrator is next. That tie-break is the whole politics of
 *    the pair, and it is written here, not improvised.
 *  - STALE LINES DROP SILENTLY: every line carries an age budget.
 *    Chatter that waited too long is yesterday's remark and is dropped
 *    without a sound; host/narration lines get a longer budget;
 *    safety lines do not expire in the outbox.
 *  - FAIL-CLOSED: if the bridge reports a mind unreachable, ask()
 *    speaks that speaker's scripted bridge and duty lines and reports
 *    mode 'fallback'. Neither of them fakes a thought they did not
 *    have.
 */

import { SpeechArbitrator, SPEECH_PRIORITY } from '../engine/src/SpeechArbitrator.js';
import { PERSONA, VOICE_DNA, DEFAULT_VOICE_ID } from './persona.js';
import { GREETINGS, BRIDGE_LINES, DUTY_LINES, makeRotation } from './fallback-lines.js';

export const EZ_PRIORITY = Object.freeze({
  SAFETY: SPEECH_PRIORITY.SAFETY,
  HOST: SPEECH_PRIORITY.RESPONSE,
  NARRATION: SPEECH_PRIORITY.RESPONSE,
  CHATTER: SPEECH_PRIORITY.COLOR
});

// Age budgets in the outbox (ms). Infinity = never stale.
const MAX_AGE = Object.freeze({
  [EZ_PRIORITY.SAFETY]: Infinity,
  [EZ_PRIORITY.HOST]: 30000,
  [EZ_PRIORITY.CHATTER]: 6000
});

/**
 * The Stage — one floor, two speakers. Grants the floor to a single
 * speaker at a time and, whenever it frees, offers it to the waiting
 * line with the best claim: lowest priority class first, host before
 * narrator on a tie (rank order). Deterministic: the offer is a pure
 * function of the outboxes' heads and the speakers' ranks.
 */
export class Stage {
  constructor() {
    this.holder = null;
    this.speakers = [];
  }

  register(speaker) { this.speakers.push(speaker); }

  /** Choose the next speaker and let them pump. No-op while held. */
  arbitrate() {
    if (this.holder) return;
    let best = null;
    for (const s of this.speakers) {
      const head = s._headPriority();
      if (head === null) continue;
      if (!best || head < best.head || (head === best.head && s.rank < best.speaker.rank)) {
        best = { speaker: s, head };
      }
    }
    if (best) {
      this.holder = best.speaker;
      best.speaker._pump();
      // A speaker whose head lines all proved stale dispatches
      // nothing; the floor must not stay granted to silence.
      if (!best.speaker.inFlight && this.holder === best.speaker) {
        this.holder = null;
        this.arbitrate();
      }
    }
  }

  vacate(speaker) { if (this.holder === speaker) this.holder = null; }
}

/**
 * One speaker's full discipline: outbox, pump, turn-taking, fallback.
 * Ezmerelda and Ziggy are both instances of this pattern, differing in
 * persona, voice, channel, rank, and scripted lines.
 */
export class SpeakerConversation {
  constructor(suite, {
    bridge = null,
    voiceId,
    persona,
    voiceDna,
    bridgeLines,
    dutyLines,
    stage = null,
    rank = 0,
    now = () => Date.now()
  }) {
    this.suite = suite;
    this.bridge = bridge;
    this.voiceId = voiceId;
    this.persona = persona;
    this.stage = stage;
    this.rank = rank;
    this.now = now;
    this.arbitrator = new SpeechArbitrator(suite);
    this.outbox = [];
    this.inFlight = false;
    this.mode = bridge ? 'live' : 'fallback';
    this.history = [{ role: 'system', content: persona.systemPrompt }];
    this.stats = { spoken: 0, staleDropped: 0, refused: 0, fallbackTurns: 0 };
    this._nextBridge = makeRotation(bridgeLines);
    this._nextDuty = makeRotation(dutyLines);
    if (typeof suite.addUtteranceDoneListener === 'function') {
      suite.addUtteranceDoneListener((id) => {
        if (id !== this.voiceId) return;
        this.inFlight = false;
        if (this.stage) { this.stage.vacate(this); this.stage.arbitrate(); }
        else this._pump();
      });
    }
    if (typeof suite.setVoiceDNA === 'function') suite.setVoiceDNA(voiceId, voiceDna);
    if (this.stage) this.stage.register(this);
  }

  /** Priority class of the line at the head of the outbox, or null. */
  _headPriority() { return this.outbox.length ? this.outbox[0].priority : null; }

  /** Queue a line for this voice. Returns the outbox depth. */
  say(text, { priority = EZ_PRIORITY.HOST } = {}) {
    if (!text || !String(text).trim()) return this.outbox.length;
    this.outbox.push({ text: String(text).trim(), priority, enqueuedAt: this.now() });
    // Priority-ordered, FIFO within a class — same rule as the engine.
    this.outbox.sort((a, b) => a.priority - b.priority || a.enqueuedAt - b.enqueuedAt);
    if (this.stage) this.stage.arbitrate();
    else this._pump();
    return this.outbox.length;
  }

  _pump() {
    if (this.inFlight) return;
    if (this.stage && this.stage.holder !== this) return;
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
  markIdle() {
    this.inFlight = false;
    if (this.stage) { this.stage.vacate(this); this.stage.arbitrate(); }
    else this._pump();
  }

  /**
   * One conversational turn. Streams the bridge's reply into
   * utterances at HOST class as sentences complete. On any bridge
   * failure, speaks scripted fallback lines and resolves
   * { mode: 'fallback' }.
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

/**
 * Ezmerelda — the host. Rank 0 on a shared Stage: at equal priority
 * the moment is hers, because the room is.
 */
export class EzmereldaConversation extends SpeakerConversation {
  constructor(suite, { bridge = null, voiceId = DEFAULT_VOICE_ID, now, stage = null } = {}) {
    super(suite, {
      bridge, voiceId, stage, now,
      persona: PERSONA,
      voiceDna: VOICE_DNA,
      bridgeLines: BRIDGE_LINES,
      dutyLines: DUTY_LINES,
      rank: 0
    });
    this._nextGreeting = makeRotation(GREETINGS);
  }

  greet() { return this.say(this._nextGreeting(), { priority: EZ_PRIORITY.HOST }); }
}
