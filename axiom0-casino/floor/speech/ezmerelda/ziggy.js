/**
 * ezmerelda/ziggy.js — Ziggy, alongside.
 *
 * The narrator and guide of the game house, standing next to its
 * host — not behind her, not instead of her (Howard, 2026-12-27:
 * "i like your voice better i need you along side"). He is the voice
 * that already narrates every Blueback game under Howard's standing
 * narration standard; this module gives that voice its place in the
 * pair: his own persona, his own Voice DNA, his own channel, and his
 * own scripted card for when inference is down.
 *
 * On a shared Stage he is rank 1: at equal priority the host takes
 * the moment and he is next — and when the story is the business at
 * hand, his narration rides the same RESPONSE class as her duties,
 * so the pair interleaves line by line, one voice at a time, the
 * floor changing hands only as utterances complete.
 */

import { SpeakerConversation, EZ_PRIORITY } from './conversation.js';
import { ZIGGY_PERSONA, ZIGGY_VOICE_DNA, DEFAULT_ZIGGY_VOICE_ID } from './persona.js';
import { ZIGGY_BRIDGES, ZIGGY_GUIDE_LINES, ZIGGY_OPENERS, makeRotation } from './fallback-lines.js';

export class ZiggyConversation extends SpeakerConversation {
  constructor(suite, { bridge = null, voiceId = DEFAULT_ZIGGY_VOICE_ID, now, stage = null } = {}) {
    super(suite, {
      bridge, voiceId, stage, now,
      persona: ZIGGY_PERSONA,
      voiceDna: ZIGGY_VOICE_DNA,
      bridgeLines: ZIGGY_BRIDGES,
      dutyLines: ZIGGY_GUIDE_LINES,
      rank: 1
    });
    this._nextOpener = makeRotation(ZIGGY_OPENERS);
  }

  /** Open a story — his greeting-equivalent, at narration class. */
  open() { return this.say(this._nextOpener(), { priority: EZ_PRIORITY.NARRATION }); }

  /** Narrate a line: the story class, equal footing with host duties. */
  narrate(text) { return this.say(text, { priority: EZ_PRIORITY.NARRATION }); }

  /** Guide a guest: color class — present, never in the way. */
  guide(text) { return this.say(text, { priority: EZ_PRIORITY.CHATTER }); }
}
