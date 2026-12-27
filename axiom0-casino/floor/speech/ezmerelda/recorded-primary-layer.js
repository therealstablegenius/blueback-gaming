/**
 * recorded-primary-layer.js — the stack as a fallback/conversation
 * layer ONLY, for surfaces whose recorded voices are the product:
 * Yard Court (Judge Howard's ~200 recorded MP3s) and Truth Ave (its
 * recorded/scripted drill and episode lines).
 *
 * The rule is absolute and this module exists to enforce it in code:
 * a line with a recording is carried by the recording. The engine is
 * never invoked for it, Ezmerelda never speaks over it, and the
 * result code says so ('recorded'). The stack serves only lines with
 * NO recording — procedural overflow, unscripted questions at the
 * bench, a drill variation the recordings don't cover — through the
 * host core's fail-closed seam (engine under isolation, surface
 * fallback everywhere else).
 *
 * Ezmerelda's role on these surfaces is the house host at the door
 * (welcome, wayfinding), never the judge, never a character in an
 * episode. Court and story voices stay exactly who they are.
 */

import { createEzmereldaHost } from './ezmerelda-host-core.js';
import { makeRotation } from './ezmerelda-stack.js';
import { DUO_PRIORITY } from './ziggy-voice.js';

/** Who speaks on these surfaces (chart amendment §B6/B7): the
 *  recorded voices are the product — Judge Howard in the court,
 *  Ziggy's recorded narration across Truth Ave's episodes and
 *  drills. Ezmerelda hosts at the door only. Ziggy's stack tier
 *  serves ONLY narration lines that have no recording. */
export const VOICES = Object.freeze({
  ezmerelda: { channel: 3, tier: 'door host lines only', fallback: 'surface voice path' },
  ziggy: { channel: 4, tier: 'recorded narration PRIMARY; stack tier for unrecorded narration only, on his package DNA', fallback: 'surface voice path' },
  recorded: { tier: 'primary, always — the stack invokes nothing for a recorded line' }
});

export const COURT_DOOR_LINES = Object.freeze([
  'Court\u2019s in session beyond that door, friend. I\u2019m Ezmerelda — I keep the welcome out here; the judge keeps everything in there.',
  'Mind your manners in the courtroom and it\u2019ll mind you back. That\u2019s the whole orientation.'
]);

export const TRUTH_DOOR_LINES = Object.freeze([
  'Truth Ave runs its own stories, friend. I\u2019m Ezmerelda — I hold the door, not the tale. What\u2019s recorded in there stays recorded.',
  'Mind the crossing and the low bridge. The Ave teaches by doing.'
]);

export function createRecordedPrimaryLayer({ surface, doorLines, ...hostDeps }) {
  const host = createEzmereldaHost({ surface, channel: 3, ...hostDeps });
  const nextDoor = makeRotation(doorLines);
  return {
    host,
    get available() { return host.available; },

    /**
     * Speak a surface line. hasClip: true → 'recorded', and NOTHING
     * in this stack is invoked — the recording carries it, full stop.
     * hasClip: false → the stack's fallback/conversation tier serves
     * the line through the host core.
     */
    speakLine(text, { hasClip = false, ...opts } = {}) {
      if (hasClip) return 'recorded';
      return host.say(text, opts);
    },

    /** Her one job on these surfaces: the welcome at the door. */
    doorWelcome() { return host.say(nextDoor(), { kind: 'door' }); },

    /**
     * Ziggy's narration, same law as speakLine: a narration line
     * with a recording is 'recorded' and nothing is invoked; only
     * unrecorded narration reaches his stack tier.
     */
    narrate(text, { hasClip = false } = {}) {
      if (hasClip) return 'recorded';
      return host.ziggy.narrate(text, { priority: DUO_PRIORITY.NARRATION, kind: 'narration' });
    },
    voices: VOICES,

    /** Unscripted questions are answered at the door, not in the
     *  courtroom or the episode. */
    ask(question) { return host.ask(question); }
  };
}

export function createYardCourtLayer(deps = {}) {
  return createRecordedPrimaryLayer({ surface: 'yard-court', doorLines: COURT_DOOR_LINES, ...deps });
}

export function createTruthAveLayer(deps = {}) {
  return createRecordedPrimaryLayer({ surface: 'truth-ave', doorLines: TRUTH_DOOR_LINES, ...deps });
}
