/**
 * src/SpeechArbitrator.js — FIXED EDITION (new module, FIX F-12)
 * The conversation-engine serialization/priority wrapper for the suite.
 *
 * The suite's own speak() hands an utterance straight to the synth
 * worker's per-channel slot queue. Modules that speak on their own
 * initiative (telemetry callouts, crowd chatter, game surfaces) must NOT
 * call suite.speak directly: two initiators on one channel interleave
 * unpredictably, and an ambient line can land on top of a safety callout.
 * Everything initiative-driven routes through this arbitrator:
 *
 *  - ONE in-flight utterance per channel, tracked via the worker's
 *    UTTERANCE_DONE messages (FIX F-01 plumbing). The next line on a
 *    channel is dispatched only when the previous one has finished
 *    synthesizing — lines never splice.
 *  - PRIORITY CLASSES: SAFETY (0) > RESPONSE (1) > COLOR (2) > AMBIENT (3).
 *    Queues are priority-ordered, FIFO within a class. Preemption is
 *    honest about physics: audio already synthesizing cannot be
 *    recalled, so a SAFETY line preempts the QUEUE — it goes next, ahead
 *    of everything waiting — and, with { preempt: true }, it also drops
 *    queued AMBIENT/COLOR lines behind it on that channel.
 *  - AMBIENT lines (crowd chatter) are droppable by design: with
 *    dropIfBusy they are refused outright when the channel is busy, and
 *    they are the first dropped when a queue overflows.
 *  - Deterministic: dispatch order is a pure function of enqueue order
 *    and priorities — no clocks, no randomness.
 *
 * The arbitrator arbitrates the PROCEDURAL producer only; channels
 * owned by NEURAL or WEBRTC (his ctrl[7] ownership) are refused here.
 *
 * INTEGRATION RULE (preempt): his suite defaults preempt to TRUE in
 * speak/speakNeural/streamNeuralClonePCM — any direct call steals the
 * channel and flushes the utterance in flight. The engine keeps his
 * default; THIS wrapper is the discipline: every dispatch passes
 * preempt:false, and preemption exists only as queue policy here
 * (priority ordering + SAFETY queue-jumps), never as a mid-utterance
 * flush. No integration code may call suite.speak* directly.
 */

import { CHANNEL_OWNER } from './AerospaceSpeechSuite.js';

export const SPEECH_PRIORITY = Object.freeze({
  SAFETY: 0, RESPONSE: 1, COLOR: 2, AMBIENT: 3
});

const MAX_CHANNELS = 8;

export class SpeechArbitrator {
  constructor(suite, { maxQueuePerChannel = 4 } = {}) {
    this.suite = suite;
    this.maxQueuePerChannel = maxQueuePerChannel;
    this.queues = Array.from({ length: MAX_CHANNELS }, () => []);
    this.inFlight = new Array(MAX_CHANNELS).fill(false);
    this.stats = { spoken: 0, queued: 0, dropped: 0, preemptedDrops: 0, refusedProducer: 0 };
    if (typeof suite.addUtteranceDoneListener === 'function') {
      suite.addUtteranceDoneListener((voiceId) => this._onUtteranceDone(voiceId));
    }
  }

  /** True while the channel has an utterance synthesizing or queued. */
  busy(voiceId) {
    return !!(this.inFlight[voiceId] || this.queues[voiceId]?.length);
  }

  /**
   * Speak through the arbitrator. Returns:
   *  'spoken'  — dispatched immediately (channel was idle)
   *  'queued'  — waiting behind the in-flight utterance, in priority order
   *  'dropped' — refused: ambient-on-busy, queue full, bad channel, or the
   *              channel is owned by a non-SYNTH producer
   */
  speak(voiceId, text, { priority = SPEECH_PRIORITY.RESPONSE, quindar = false, dropIfBusy = false, preempt = false } = {}) {
    if (voiceId < 0 || voiceId >= MAX_CHANNELS || !text) return 'dropped';
    const owner = typeof this.suite.getChannelOwner === 'function' ? this.suite.getChannelOwner(voiceId) : CHANNEL_OWNER.IDLE;
    if (owner === CHANNEL_OWNER.NEURAL || owner === CHANNEL_OWNER.WEBRTC) { this.stats.refusedProducer++; return 'dropped'; }

    if (preempt) {
      // A SAFETY line jumps the queue and clears queued COLOR/AMBIENT
      // lines behind it — but a queued RESPONSE line is information, not
      // decoration: it is re-ordered behind the safety line, not deleted.
      const q = this.queues[voiceId];
      for (let i = q.length - 1; i >= 0; i--) {
        if (q[i].priority >= SPEECH_PRIORITY.COLOR && q[i].priority > priority) {
          q.splice(i, 1); this.stats.preemptedDrops++; this.stats.dropped++;
        }
      }
    }

    if (!this.inFlight[voiceId] && this.queues[voiceId].length === 0) {
      if (this._dispatch(voiceId, { text, quindar })) return 'spoken';
      return 'dropped';
    }
    if (dropIfBusy && priority >= SPEECH_PRIORITY.AMBIENT) { this.stats.dropped++; return 'dropped'; }
    const q = this.queues[voiceId];
    if (q.length >= this.maxQueuePerChannel) {
      // Overflow: drop the lowest-priority tail; if the newcomer is the
      // lowest, it is the one dropped.
      let worst = -1, worstPri = priority;
      for (let i = 0; i < q.length; i++) if (q[i].priority >= worstPri) { worstPri = q[i].priority; worst = i; }
      if (worst === -1) { this.stats.dropped++; return 'dropped'; }
      q.splice(worst, 1);
      this.stats.dropped++;
    }
    // Priority-ordered insert, FIFO within a class.
    let at = q.length;
    while (at > 0 && q[at - 1].priority > priority) at--;
    q.splice(at, 0, { text, quindar, priority });
    this.stats.queued++;
    return 'queued';
  }

  _dispatch(voiceId, item) {
    // preempt:false ALWAYS (integration rule in the header): the suite
    // must never flush an utterance in flight on this layer's behalf.
    const ok = this.suite.speak(voiceId, item.text, { quindar: item.quindar, preempt: false });
    if (ok !== false) { this.inFlight[voiceId] = true; this.stats.spoken++; return true; }
    return false;
  }

  _onUtteranceDone(voiceId) {
    this.inFlight[voiceId] = false;
    const q = this.queues[voiceId];
    if (q && q.length) {
      const next = q.shift();
      if (!this._dispatch(voiceId, next)) {
        // Producer vanished mid-queue (mode switch): drop the rest honestly.
        this.stats.dropped += q.length;
        q.length = 0;
      }
    }
  }

  /** Host pump for environments where UTTERANCE_DONE is unavailable
   *  (headless doubles): advances channels whose in-flight flag the host
   *  has cleared via markIdle(). Not used in the live wiring. */
  markIdle(voiceId) { this._onUtteranceDone(voiceId); }
}
