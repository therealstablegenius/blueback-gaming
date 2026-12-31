/**
 * discovery-host.js — Ezmerelda beside Discovery Flight.
 *
 * The recorded Ziggy clips (the 1,000-line library) are PRIMARY and
 * stay primary: in flight, the air belongs to Ground / Instructor /
 * Student / Tower on channels 0–3 and to the clips. Ezmerelda's layer
 * is the HOST layer around the flight — the welcome at the briefing
 * table and the welcome back at debrief — plus live conversation for a
 * guest who wants to talk before or after.
 *
 * PHASE GATE (one producer per channel, enforced): her channel is 3,
 * which in flight belongs to TOWER. She may use it only in BRIEFING
 * and DEBRIEF phases, when the tower producer is not active. During
 * FLIGHT phase her speak path refuses the engine and defers to the
 * recorded/clip path ('recorded'), so the two voices can never
 * contend for the ring.
 */

import { createEzmereldaHost } from './ezmerelda-host-core.js';
import { makeRotation } from './ezmerelda-stack.js';
import { DUO_PRIORITY } from './ziggy-voice.js';

/** Who speaks on this surface (chart amendment §B2). Ziggy IS the
 *  recorded voice of this surface — the 1,000-line clip library is
 *  his narration, primary in all phases. */
export const VOICES = Object.freeze({
  ezmerelda: { channel: 3, tier: 'host layer, BRIEFING/DEBRIEF phases only (phase gate vs TOWER)', fallback: 'recorded clips + AudioEngine' },
  ziggy: { channel: 4, tier: 'recorded clips PRIMARY (the library); engine for unrecorded guide lines on his package DNA', fallback: 'recorded clips + AudioEngine' }
});

/** Unrecorded guide lines — the only Discovery lines Ziggy's engine
 *  tier would ever carry; everything with a clip stays a clip. */
export const GUIDE_LINES = Object.freeze([
  'First time up? Everybody\u2019s first flight starts on the ground. Walk the airplane like you mean it — the lesson begins at the cowl.',
  'Wheeler sits in the river bend like it was poured there. You\u2019ll see the whole downtown from pattern altitude — best classroom in Missouri.'
]);

export const PHASE = Object.freeze({ BRIEFING: 'briefing', FLIGHT: 'flight', DEBRIEF: 'debrief' });

export const BRIEFING_LINES = Object.freeze([
  'Welcome to Wheeler, friend. I\u2019m Ezmerelda — I keep the welcome while the instructor keeps the airplane. Your recorded briefing is primary; I\u2019m just the face at the door.',
  'Before you fly: the voices in that cockpit are recorded and they run the lesson. I\u2019m here for the talk before and after — questions, nerves, all of it.'
]);

export const DEBRIEF_LINES = Object.freeze([
  'Welcome back to the ground. However it went up there, you flew it — now let\u2019s talk it over like pilots do.',
  'Back safe is the first grade. The rest is detail, and I\u2019ve got time for all of it.'
]);

export function createDiscoveryHost(deps = {}) {
  const host = createEzmereldaHost({ surface: 'discovery-flight-host', channel: 3, ...deps });
  const nextBriefing = makeRotation(BRIEFING_LINES);
  const nextDebrief = makeRotation(DEBRIEF_LINES);
  const nextGuide = makeRotation(GUIDE_LINES);
  let phase = PHASE.BRIEFING;
  return {
    host,
    ziggy: host.ziggy,
    voices: VOICES,
    get available() { return host.available; },
    get phase() { return phase; },
    setPhase(p) {
      if (!Object.values(PHASE).includes(p)) throw new Error(`unknown phase: ${p}`);
      phase = p;
    },
    /** Host speech, phase-gated: in flight she defers to the clips. */
    say(text, opts = {}) {
      if (phase === PHASE.FLIGHT) return 'recorded';
      return host.say(text, opts);
    },
    welcome() {
      if (phase === PHASE.FLIGHT) return 'recorded';
      return host.say(nextBriefing(), { kind: 'briefing' });
    },
    welcomeBack() {
      if (phase === PHASE.FLIGHT) return 'recorded';
      return host.say(nextDebrief(), { kind: 'debrief' });
    },
    /** Conversation is a ground activity: in flight, defer. */
    async ask(question) {
      if (phase === PHASE.FLIGHT) return { mode: 'recorded' };
      return host.ask(question);
    },
    /**
     * Ziggy's narration. A line with a clip is 'recorded' in every
     * phase — the library owns it. An unrecorded guide line speaks
     * on the ground phases only; in flight it defers to the clips.
     */
    narrate(text = null, { recorded = false } = {}) {
      if (recorded) return 'recorded';
      if (phase === PHASE.FLIGHT) return 'recorded';
      return host.ziggy.narrate(text || nextGuide(), { priority: DUO_PRIORITY.NARRATION, kind: 'guide' });
    }
  };
}
