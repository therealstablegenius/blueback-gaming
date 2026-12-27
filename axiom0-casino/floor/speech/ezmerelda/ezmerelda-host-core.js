/**
 * ezmerelda-host-core.js — the surface seam for the Ezmerelda Vox stack.
 *
 * One factory every surface uses to bring Ezmerelda (persona + Ollama
 * bridge + Vox Populi engine, disciplined by the package's
 * EzmereldaConversation / SpeechArbitrator) onto a game surface
 * without ever weakening the surface's existing voice path.
 *
 * Rules enforced here (wiring chart §1 + the Ezmerelda amendment):
 *  - FAIL CLOSED: the engine tier exists only where cross-origin
 *    isolation holds (SharedArrayBuffer + crossOriginIsolated). Where
 *    it does not — including today's public host, which does not yet
 *    send COOP/COEP outside the scoped speech paths — every line is
 *    carried by the surface's fallback voice path (recorded clips /
 *    SimKit AudioEngine / scripted display). A surface never loses
 *    speech it has today, and the engine never half-activates.
 *  - RECORDED PRIMARY: a line flagged recorded is carried by the
 *    host's clip player; this layer invokes nothing for it.
 *  - ARBITRATION: all engine speech goes through the package's
 *    EzmereldaConversation, which dispatches through SpeechArbitrator
 *    with preempt:false — always. No integration code calls
 *    suite.speak* directly.
 *  - OLLAMA IS LOCAL OR ABSENT: the bridge talks to a local Ollama
 *    (host seat / cabinet / local play). Where no bridge answers, ask()
 *    resolves in fallback mode and she speaks her scripted lines —
 *    she never fakes a thought she did not have.
 */

import {
  EzmereldaConversation, ZiggyConversation, Stage, EZ_PRIORITY, OllamaBridge,
  PERSONA, VOICE_DNA, DEFAULT_VOICE_ID
} from './ezmerelda-stack.js';
import { createDuoCoordinator } from './duo.js';
import { ZIGGY } from './ziggy-voice.js';

export { EZ_PRIORITY };
export const HOST_PRIORITY = EZ_PRIORITY;
export { ZIGGY };

export function detectSpeechSupport(env = globalThis) {
  return typeof env.SharedArrayBuffer === 'function' && env.crossOriginIsolated === true;
}

/**
 * @param {object} cfg
 * @param {string} cfg.surface surface name, for lines/logging
 * @param {number} [cfg.channel] engine channel for Ezmerelda's voice
 *   (chart standard; package default 3 unless the surface's chart row
 *   assigns otherwise)
 * @param {function} cfg.fallbackSpeak (text, {surface, kind}) — the
 *   surface's existing voice path; carries every line when the engine
 *   tier is unavailable.
 * @param {function} [cfg.createSuite] suite factory (browser default
 *   constructs the real suite; tests inject a double)
 * @param {object} [cfg.env] isolation probe target (tests inject)
 * @param {object|null} [cfg.bridge] an OllamaBridge; omit for
 *   scripted-only surfaces
 * @param {string} [cfg.ollamaUrl] if set (and no bridge given), a
 *   bridge is constructed against this local Ollama base URL
 * @param {string} [cfg.model] Ollama model name for the bridge
 * @param {function} [cfg.fetchImpl] fetch for the bridge (tests inject)
 */
export function createEzmereldaHost({
  surface,
  channel = DEFAULT_VOICE_ID,
  fallbackSpeak = null,
  createSuite = null,
  env = globalThis,
  bridge = undefined,
  ollamaUrl = null,
  model = undefined,
  fetchImpl = undefined
} = {}) {
  if (!surface) throw new Error('createEzmereldaHost: surface is required');
  const supported = detectSpeechSupport(env);
  let suite = null;
  let conversation = null;
  let ziggyConversation = null;
  let stage = null;
  let initError = null;

  if (bridge === undefined && ollamaUrl) {
    bridge = new OllamaBridge({ baseUrl: ollamaUrl, model, fetchImpl });
  }

  if (supported) {
    try {
      suite = createSuite ? createSuite() : null;
      if (suite) {
        // THE PAIR, on the package's Stage: one floor, two speakers.
        // She is rank 0, he is rank 1 — at equal priority the moment
        // is hers, and the floor changes hands only as utterances
        // complete. Neither conversation dispatches around the other.
        stage = new Stage();
        conversation = new EzmereldaConversation(suite, { bridge: bridge || null, voiceId: channel, stage });
        ziggyConversation = new ZiggyConversation(suite, { stage });
      }
    } catch (err) {
      initError = err;
      suite = null;
      conversation = null;
      ziggyConversation = null;
      stage = null;
    }
  }

  function toFallback(text, kind) {
    if (fallbackSpeak) { fallbackSpeak(text, { surface, kind }); return 'fallback'; }
    return 'dropped';
  }

  // The fallback tier's sequencer: with no engine, both voices'
  // initiative lines reach the surface voice path through this one
  // ordered queue (duo.js). With an engine, the Stage above rules
  // and this queue stays empty.
  const duo = createDuoCoordinator({
    fallbackSpeak: fallbackSpeak
      ? (text, meta) => fallbackSpeak(text, { surface, kind: meta.kind, voice: meta.voice })
      : null
  });

  // Ziggy's surface adapter — one narrate() for every surface:
  // recorded → nothing invoked; engine tier → his ZiggyConversation
  // (NARRATION class, or GUIDE/CHATTER at ambient priorities);
  // no engine → the fallback sequencer, in order with her lines.
  const ziggy = {
    channel: ZIGGY.channel,
    persona: ZIGGY.persona,
    voiceDNA: ZIGGY.voiceDNA,
    get engineReady() { return !!ziggyConversation; },
    get swapPointActive() { return false; }, // package supplied his DNA 2026-12-27
    narrate(text, { recorded = false, priority = EZ_PRIORITY.NARRATION, kind = 'narration' } = {}) {
      if (recorded) return 'recorded';
      if (!text || !String(text).trim()) return 'dropped';
      if (ziggyConversation) {
        if (priority >= EZ_PRIORITY.CHATTER) ziggyConversation.guide(text);
        else ziggyConversation.narrate(text);
        return 'engine';
      }
      return duo.speak({ voice: 'ziggy', text, kind });
    }
  };

  const host = {
    surface,
    channel,
    persona: PERSONA,
    voiceDNA: VOICE_DNA,
    /** True only when the engine tier is live on this surface. */
    get available() { return !!conversation; },
    get support() { return supported; },
    get initError() { return initError; },
    get mode() { return conversation ? conversation.mode : 'fallback'; },
    suite, conversation, ziggyConversation, stage,
    /** The pair: the fallback sequencer + Ziggy's narrator adapter. */
    duo, ziggy,

    /**
     * An initiative line for Ezmerelda (announcements, greetings,
     * callouts). On the engine tier it enters her conversation
     * outbox, where the Stage keeps it from ever overlapping a
     * Ziggy narration in flight; off the engine it rides the
     * fallback sequencer, in order with his lines.
     */
    sayInitiative(text, { priority = EZ_PRIORITY.HOST, recorded = false, kind = 'line' } = {}) {
      if (recorded) return 'recorded';
      if (!text || !String(text).trim()) return 'dropped';
      if (conversation) { conversation.say(text, { priority }); return 'engine'; }
      return duo.speak({ voice: 'ezmerelda', text, kind });
    },

    async init() {
      if (!suite || typeof suite.init !== 'function') return !!conversation;
      try { await suite.init(); return true; }
      catch (err) { initError = err; suite = null; conversation = null; host.suite = null; host.conversation = null; return false; }
    },

    /**
     * Speak one line in Ezmerelda's voice.
     * - recorded: true → a recorded clip carries the line; nothing here
     *   is invoked (recorded-primary rule). Returns 'recorded'.
     * - engine tier live → the conversation layer queues it at the
     *   given priority (arbitrator dispatches preempt:false).
     *   Returns 'engine'.
     * - otherwise → the surface fallback carries it. Returns 'fallback'
     *   (or 'dropped' if the surface gave no fallback path).
     */
    say(text, { priority = EZ_PRIORITY.HOST, recorded = false, kind = 'line' } = {}) {
      if (recorded) return 'recorded';
      if (!text || !String(text).trim()) return 'dropped';
      if (conversation) { conversation.say(text, { priority }); return 'engine'; }
      return toFallback(text, kind);
    },

    /** A safety line: highest priority, never stale. */
    alert(text) { return host.say(text, { priority: EZ_PRIORITY.SAFETY, kind: 'alert' }); },

    /** An ambient/color line: lowest of her classes, droppable. */
    murmur(text) { return host.say(text, { priority: EZ_PRIORITY.CHATTER, kind: 'murmur' }); },

    /**
     * Greet a member by name when the house knows it (the members
     * system does), else her rotating scripted greeting.
     */
    greet(memberName = null) {
      if (memberName) {
        return host.say(`${memberName}. Well, look who's home. Ezmerelda, at your service — your seat's right where you left it.`, { kind: 'greeting' });
      }
      if (conversation) { conversation.greet(); return 'engine'; }
      return toFallback('Well, come on in. I\u2019m Ezmerelda — this is my floor, and you\u2019re welcome on it.', 'greeting');
    },

    /**
     * One conversational turn. Live only where a local Ollama answers;
     * everywhere else it resolves { mode: 'fallback' } and her scripted
     * bridge + duty lines are spoken through the same say() path.
     */
    async ask(userText) {
      if (conversation) return conversation.ask(userText);
      // No engine tier: she still answers, scripted, through the
      // surface's own voice path.
      toFallback('Give me a moment, friend — even a host has to think before she speaks.', 'bridge');
      toFallback('While you\u2019re deciding: every table in this house runs on play credits. They\u2019re for the playing, nothing else.', 'duty');
      return { mode: 'fallback' };
    }
  };
  return host;
}
