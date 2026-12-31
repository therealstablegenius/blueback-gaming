/**
 * casino-floor.js — Ezmerelda on the casino floor / members surface.
 * THE FLAGSHIP. This is her home: she is the host of the game house,
 * the members system knows the member's name, and her greeting is the
 * house's promise — the game remembers you, and so does she.
 *
 * Channel: 3 (her package-default voice id; on this surface ch 3 is
 * the host band — no tower or crew chief speaks here, so the chart's
 * justified-equivalent rule holds).
 * Producer: PROCEDURAL via the arbitrator, only under isolation.
 * Fallback: the floor's existing voice path (AudioEngine / scripted
 * floor lines) carries every line — including on today's public host.
 * Ollama: host-seat / cabinet installs only; the public floor runs
 * scripted by design.
 */

import { createEzmereldaHost, EZ_PRIORITY } from './ezmerelda-host-core.js';
import { makeRotation } from './ezmerelda-stack.js';
import { DUO_PRIORITY } from './ziggy-voice.js';

/** Who speaks on this surface (chart amendment §B1). */
export const VOICES = Object.freeze({
  ezmerelda: { channel: 3, tier: 'engine under isolation; floor voice path otherwise', fallback: 'floor AudioEngine / scripted lines' },
  ziggy: { channel: 4, tier: 'recorded narration primary where clips exist; engine tier on his package DNA', fallback: 'floor voice path (narration text + AudioEngine)' }
});

/** Ziggy's narration for the house's written parts — the game
 *  introductions and house stories he tells alongside her hosting. */
export const ZIGGY_FLOOR_NARRATION = Object.freeze([
  'This house was built the slow way: one game, one table, one honest rule at a time. Play credits only — the playing is the prize.',
  'Every game on this floor has a story written into it. Find the one that sounds like yours, and sit down a while.'
]);

export const FLOOR_ANNOUNCEMENTS = Object.freeze([
  'Tables are open across the floor, friends. Play credits only, and every seat is a good one.',
  'A reminder from your host: the house remembers its regulars. Sign in, and I\u2019ll know your name next time too.',
  'The floor is warm tonight. New games on the boards, old friends at the tables — that\u2019s a game house.'
]);

export const MEMBER_DUTY_LINES = Object.freeze([
  'Your credits are play credits — for the playing, nothing else. That\u2019s what keeps this house honest and fun.',
  'Members get remembered here: your games, your seat, your name. That\u2019s the whole promise, and I keep it.'
]);

export function createCasinoFloorEzmerelda(deps = {}) {
  const host = createEzmereldaHost({ surface: 'casino-floor', channel: 3, ...deps });
  const nextAnnouncement = makeRotation(FLOOR_ANNOUNCEMENTS);
  const nextDuty = makeRotation(MEMBER_DUTY_LINES);
  const nextNarration = makeRotation(ZIGGY_FLOOR_NARRATION);
  return {
    host,
    ziggy: host.ziggy,
    voices: VOICES,
    get available() { return host.available; },
    /** The flagship line: a member greeted BY NAME. */
    greetMember(memberName = null) { return host.greet(memberName); },
    greetGuest() { return host.greet(null); },
    /** Her announcements are initiative lines: through the duo gate,
     *  so they never overlap a narration in flight. */
    announce(text = null) {
      return host.sayInitiative(text || nextAnnouncement(), { priority: EZ_PRIORITY.CHATTER, kind: 'announcement' });
    },
    duty() { return host.murmur(nextDuty()); },
    /** Ziggy narrates alongside her — through the same gate. */
    narrate(text = null) {
      return host.ziggy.narrate(text || nextNarration(), { priority: DUO_PRIORITY.NARRATION, kind: 'floor-narration' });
    },
    ask(question) { return host.ask(question); },
    say(text, opts) { return host.say(text, opts); }
  };
}
