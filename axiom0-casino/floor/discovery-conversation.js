// DISCOVERY FLIGHT — CONVERSATION ENGINE (R8-C). One voice at a time on
// the flight's narration channel, under the same arbitration discipline
// as the Ezmerelda Vox SpeechArbitrator (aerospace-speech-engine-fixed,
// FIX F-12), translated to the recorded-line layer:
//
//   - ONE IN FLIGHT. A line is dispatched only when the previous line has
//     finished (utteranceDone()). Lines never splice, never overlap.
//   - PRIORITY CLASSES, the arbitrator's own numbers: SAFETY (0) >
//     RESPONSE (1) > COLOR (2) > AMBIENT (3). Queues are priority-
//     ordered, FIFO within a class. SAFETY preempts the QUEUE — it goes
//     next, ahead of everything waiting — and with { preempt: true } it
//     also drops queued COLOR/AMBIENT lines behind it. It never flushes
//     the line in flight: every dispatch reaches the sink with
//     { preempt: false }, always — preemption here is queue policy,
//     never a mid-utterance steal, exactly the arbitrator's rule.
//   - STALE BEATS DROP SILENTLY. A queued line older than its class
//     window is discarded without a sound (the moment it belonged to has
//     passed): AMBIENT 6 s (the chatter window), COLOR 12 s, RESPONSE
//     30 s (the host/narration window), SAFETY never. Ages run off an
//     injected clock so the behaviour is testable and replayable.
//   - PER-PHASE SILENCE BUDGETS. Each flight phase has a budget of
//     non-SAFETY lines per visit (DF_PHASE_BUDGETS). Past the budget the
//     phase goes quiet — queued color is dropped, not banked — because a
//     flight that never stops talking teaches nothing. SAFETY is exempt:
//     a budget never silences a warning. setPhase() opens a new budget.
//   - BRIDGE LINES NEED THEIR ANTECEDENT. A line declared with
//     { after: '<line-id>' } is spoken only if that line was ACTUALLY
//     SAID by this engine. If the antecedent is still queued ahead, the
//     bridge waits behind it; if it was never said and is nowhere in the
//     queue, the bridge drops silently — a bridge to a line nobody heard
//     is worse than silence.
//   - RECORDED PRIMARY. The original 63 are the flight's wired script.
//     speakLine() resolves ids against the original library FIRST, and
//     offerMoment() refuses an expansion line outright when a recorded
//     original is offered for the same moment. The expansion fills the
//     air around the originals; it never talks over their moments.
//
// Deterministic: dispatch order is a pure function of enqueue order,
// priorities, the injected clock and the phase/budget state — no
// randomness anywhere in this file.
import { lineById as originalLineById } from './discovery-narration.js';
import { EXPANDED_INDEX } from './discovery-narration-expanded.js';

export const DF_PRIORITY = Object.freeze({ SAFETY: 0, RESPONSE: 1, COLOR: 2, AMBIENT: 3 });

/** Stale windows by priority class (ms). SAFETY never goes stale. */
export const DF_STALE_MS = Object.freeze({
  [DF_PRIORITY.SAFETY]: Infinity,
  [DF_PRIORITY.RESPONSE]: 30000,
  [DF_PRIORITY.COLOR]: 12000,
  [DF_PRIORITY.AMBIENT]: 6000,
});

/** Non-SAFETY lines allowed per phase visit before the phase goes quiet. */
export const DF_PHASE_BUDGETS = Object.freeze({
  briefing: 8, preflight: 8, start: 6, taxi: 6, runup: 6, takeoff: 4,
  climb: 5, cruise: 6, descent: 5, approach: 5, landing: 4, shutdown: 6,
  debrief: 8, radio: 8, abnormal: 8,
});
export const DF_DEFAULT_BUDGET = 6;

/** The priority class a library line flies at, by its authoring shape:
 *  abnormals are SAFETY, radio work and instructor cues are RESPONSE
 *  (they answer the moment), guest questions are AMBIENT (they fill the
 *  air and are droppable), everything else is COLOR. */
export function priorityForLine(line) {
  if (!line) return DF_PRIORITY.COLOR;
  if (line.phase === 'abnormal' || line.cat === 'ab') return DF_PRIORITY.SAFETY;
  if (line.cat === 'ra' || line.cat === 'cu') return DF_PRIORITY.RESPONSE;
  if (line.cat === 'qa') return DF_PRIORITY.AMBIENT;
  return DF_PRIORITY.COLOR;
}

/** Resolve a line id: the ORIGINAL 63 first (recorded primary is
 *  structural, not a promise), then the expansion library. */
export function resolveLine(id) {
  return originalLineById(id) || EXPANDED_INDEX.get(id) || undefined;
}

export class DiscoveryConversation {
  /**
   * @param sink   (item, { preempt:false }) => !== false when the line is
   *               accepted by the voice layer. Default: an internal log.
   * @param now    injected clock, ms. Default performance.now.
   * @param budgets / staleMs / maxQueue — discipline overrides (tests).
   */
  constructor({ sink, now, budgets, staleMs, maxQueue = 8 } = {}) {
    this.sink = sink || ((item) => { this.spokenLog.push(item.id); return true; });
    this.now = now || (() => performance.now());
    this.budgets = budgets || DF_PHASE_BUDGETS;
    this.staleMs = staleMs || DF_STALE_MS;
    this.maxQueue = maxQueue;
    this.current = null;      // the line in flight, or null
    this.queue = [];          // priority-ordered, FIFO within a class
    this.said = new Set();    // ids ACTUALLY dispatched — antecedent truth
    this.spokenLog = [];      // default sink's record
    this.phase = 'briefing';
    this.phaseSpoken = 0;     // non-SAFETY lines dispatched this phase visit
    this.stats = { spoken: 0, queued: 0, dropped: 0, staleDropped: 0,
      antecedentDropped: 0, budgetDropped: 0, recordedPrimary: 0, preemptedDrops: 0 };
  }

  busy() { return !!(this.current || this.queue.length); }
  pending() { return this.queue.map(q => q.line.id); }
  budgetFor(phase) { return this.budgets[phase] ?? DF_DEFAULT_BUDGET; }

  /** Open a new phase visit: the silence budget resets. */
  setPhase(phase) { this.phase = phase; this.phaseSpoken = 0; return phase; }

  /**
   * Offer a moment that may have BOTH a recorded original and an
   * expansion line. The recorded original wins outright — the expansion
   * line is refused, never queued behind it. Returns which was used.
   */
  offerMoment({ recorded, expanded, ...opts } = {}) {
    if (recorded) {
      if (expanded) this.stats.recordedPrimary++;
      return { used: 'recorded', result: this.say(recorded, opts) };
    }
    if (expanded) return { used: 'expanded', result: this.say(expanded, opts) };
    return { used: null, result: 'dropped' };
  }

  /** Speak a line by id — originals resolve first (recorded primary). */
  speakLine(id, opts = {}) {
    const line = resolveLine(id);
    if (!line) { this.stats.dropped++; return 'dropped'; }
    return this.say(line, opts);
  }

  /**
   * Queue (or dispatch) one line. line: a library line { id, text, ... }
   * or any { id, text }. opts: { priority, after, at, preempt, dropIfBusy }.
   * Returns 'spoken' | 'queued' | 'dropped', the arbitrator's vocabulary.
   */
  say(line, { priority, after = null, at, preempt = false, dropIfBusy = false } = {}) {
    if (!line || !line.id || !line.text) { this.stats.dropped++; return 'dropped'; }
    const item = { line, priority: priority ?? priorityForLine(line), after, at: at ?? this.now() };

    if (preempt) {
      // SAFETY queue policy (arbitrator semantics): drop queued lines of
      // LOWER class than the newcomer at COLOR or below; RESPONSE lines
      // are information and are re-ordered behind, never deleted.
      for (let i = this.queue.length - 1; i >= 0; i--) {
        const q = this.queue[i];
        if (q.priority >= DF_PRIORITY.COLOR && q.priority > item.priority) {
          this.queue.splice(i, 1); this.stats.preemptedDrops++; this.stats.dropped++;
        }
      }
    }

    if (!this.current && this.queue.length === 0) {
      const r = this._tryDispatch(item);
      if (r === 'spoken') return 'spoken';
      if (r === 'dropped') return 'dropped';
      // 'held' — antecedent still queued ahead is impossible with an
      // empty queue, so a hold here means the antecedent is the line in
      // flight... which is also impossible. Fall through to queueing.
      this.queue.push(item); this.stats.queued++; return 'queued';
    }
    if (dropIfBusy && item.priority >= DF_PRIORITY.AMBIENT) { this.stats.dropped++; return 'dropped'; }
    if (this.queue.length >= this.maxQueue) {
      // Overflow (arbitrator rule): the lowest-priority tail goes; if the
      // newcomer is itself the lowest, it is the one dropped.
      let worst = -1, worstPri = item.priority;
      for (let i = 0; i < this.queue.length; i++) {
        if (this.queue[i].priority >= worstPri) { worstPri = this.queue[i].priority; worst = i; }
      }
      if (worst === -1) { this.stats.dropped++; return 'dropped'; }
      this.queue.splice(worst, 1); this.stats.dropped++;
    }
    // Priority-ordered insert, FIFO within a class.
    let atIdx = this.queue.length;
    while (atIdx > 0 && this.queue[atIdx - 1].priority > item.priority) atIdx--;
    this.queue.splice(atIdx, 0, item);
    this.stats.queued++;
    return 'queued';
  }

  /** The voice layer reports the in-flight line finished: advance. */
  utteranceDone() {
    this.current = null;
    this._pump();
    return this.current;
  }

  /** Advance the injected clock's consequences: drop stale beats, pump. */
  tick() { this._pump(); }

  _stale(item, t) { return t - item.at > (this.staleMs[item.priority] ?? Infinity); }

  /** Try to put one item on the voice NOW. Returns 'spoken', 'dropped',
   *  or 'held' (antecedent spoken-pending: still queued or in flight). */
  _tryDispatch(item) {
    const t = this.now();
    if (this._stale(item, t)) { this.stats.staleDropped++; this.stats.dropped++; return 'dropped'; }
    if (item.after) {
      if (!this.said.has(item.after)) {
        const pending = (this.current && this.current.line.id === item.after)
          || this.queue.some(q => q.line.id === item.after);
        if (pending) return 'held';
        // Never said and nowhere pending: the bridge has no far bank.
        this.stats.antecedentDropped++; this.stats.dropped++; return 'dropped';
      }
    }
    if (item.priority !== DF_PRIORITY.SAFETY && this.phaseSpoken >= this.budgetFor(this.phase)) {
      this.stats.budgetDropped++; this.stats.dropped++; return 'dropped';
    }
    // preempt:false ALWAYS — the arbitrator's integration rule. This
    // layer never flushes a line in flight.
    const ok = this.sink(item, { preempt: false });
    if (ok === false) { this.stats.dropped++; return 'dropped'; }
    this.current = item;
    this.said.add(item.line.id);
    if (item.priority !== DF_PRIORITY.SAFETY) this.phaseSpoken++;
    this.stats.spoken++;
    return 'spoken';
  }

  _pump() {
    while (!this.current && this.queue.length) {
      const head = this.queue[0];
      const r = this._tryDispatch(head);
      if (r === 'spoken') { this.queue.shift(); break; }
      if (r === 'dropped') { this.queue.shift(); continue; }
      // Held: the head is a bridge waiting on its antecedent. If the
      // antecedent is the line in flight, we simply wait for
      // utteranceDone(). If it is queued BEHIND the bridge, dependency
      // order pulls it to the front — a bridge never deadlocks the
      // channel behind its own antecedent.
      const ai = this.queue.findIndex(q => q.line.id === head.after);
      if (ai > 0) {
        const [ant] = this.queue.splice(ai, 1);
        this.queue.unshift(ant);
        continue;
      }
      break;
    }
  }
}
