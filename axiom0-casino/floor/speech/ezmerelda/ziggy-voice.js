/**
 * ziggy-voice.js — Ziggy, the second voice of the stack.
 *
 * THE PAIRING RULE (Howard, 2026-12-27 02:05 CST, standing): wherever
 * the Ezmerelda Vox stack is added, Ziggy stands alongside Ezmerelda.
 * She hosts; he narrates and guides — his standing standard is that
 * Ziggy narrates the written parts of every Blueback game and ad.
 * The stack never ships with Ezmerelda alone. Inscribed as Rule A0
 * of the wiring-chart amendment.
 *
 * His persona, Voice DNA, and channel are supplied by the Ezmerelda
 * Vox package (persona.js: ZIGGY_PERSONA / ZIGGY_VOICE_DNA /
 * DEFAULT_ZIGGY_VOICE_ID) — authored there as data, a pitch/timbre
 * identity, not a clone of anyone. This module re-exports them as the
 * integration layer's single reference; nothing here invents a
 * parameter. His conversation discipline is the package's
 * ZiggyConversation on the shared Stage (conversation.js): rank 1 —
 * at equal priority the host takes the moment, he is next.
 */

import { ZIGGY_PERSONA, ZIGGY_VOICE_DNA, DEFAULT_ZIGGY_VOICE_ID } from './persona.js';
import { EZ_PRIORITY } from './conversation.js';

export const ZIGGY = Object.freeze({
  name: ZIGGY_PERSONA.name,
  role: ZIGGY_PERSONA.role,
  persona: ZIGGY_PERSONA,
  channel: DEFAULT_ZIGGY_VOICE_ID, // 4 — the package's wiring for the pair
  voiceDNA: ZIGGY_VOICE_DNA,       // 118 Hz narrator's baritone, package-authored
  suppliedBy: 'Ezmerelda Vox package, ezmerelda/persona.js (2026-12-27)'
});

/** Priority classes across the pair (chart amendment §A): SAFETY >
 *  HOST duties / NARRATION (one class — the pair interleaves line by
 *  line, host first on a tie, per the Stage) > GUIDE / CHATTER >
 *  AMBIENT (crowd). */
export const DUO_PRIORITY = Object.freeze({
  SAFETY: EZ_PRIORITY.SAFETY,
  NARRATION: EZ_PRIORITY.NARRATION,
  HOST: EZ_PRIORITY.HOST,
  GUIDE: EZ_PRIORITY.CHATTER,
  CHATTER: EZ_PRIORITY.CHATTER,
  AMBIENT: 3
});
