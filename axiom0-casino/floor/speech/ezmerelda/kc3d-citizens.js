/**
 * kc3d-citizens.js — the Ezmerelda Vox stack as the conversation
 * layer for Kansas City in 3D's citizens.
 *
 * Citizens are statistical semi-souls: scheduled, distance-culled,
 * wake-on-talk. They are not sentient and this module never calls
 * them so — in code, in lines, or in docs. What "wake-on-talk" means
 * mechanically: a citizen carries scripted lines and a position; when
 * a player talks to one, it wakes for that exchange — a scripted line,
 * or, where a local Ollama answers (host seat / local play), a short
 * generated reply in the citizen's own scripted character frame.
 *
 * What the stack adds: the arbitration discipline (citizens speak on
 * the crowd band, channels 4–7, AMBIENT priority, dropIfBusy — a
 * citizen line NEVER competes with a real voice), the fail-closed
 * seam (no isolation → the city's existing talk path carries the
 * line; no Ollama → scripted lines), and Ezmerelda's frame: she is
 * the host who introduces the city, never a citizen herself here.
 *
 * The arbitrator is constructed over the surface's suite when one is
 * provided; with no suite, every wake resolves through fallbackSpeak.
 */

import { SpeechArbitrator, SPEECH_PRIORITY } from './ezmerelda-stack.js';
import { makeRotation } from './ezmerelda-stack.js';
import { createDuoCoordinator } from './duo.js';
import { DUO_PRIORITY } from './ziggy-voice.js';

/** Who speaks on this surface (chart amendment §B5): Ezmerelda is
 *  the host who frames the city (she is not a citizen here); Ziggy
 *  guides — his narration walks the visitor through the city;
 *  citizens speak for themselves, statistically, on the crowd band. */
export const VOICES = Object.freeze({
  ezmerelda: { channel: 3, tier: 'host frame lines via the host core on host-seat surfaces', fallback: 'city talk path' },
  ziggy: { channel: '2 (talk path)', tier: 'city-guide narration on the talk path — the crowd band (4-7) belongs to the citizens on this surface, so his package-default channel 4 yields here', fallback: 'city talk path' },
  citizens: { channel: '4-7 (crowd band)', tier: 'scripted wake lines; optional local-Ollama reply in the citizen\u2019s scripted frame', fallback: 'city talk path' }
});

export const GUIDE_LINES = Object.freeze([
  'This city runs on a ledger and a long memory. Walk it like you\u2019re reading — every street is a sentence somebody lived.',
  'Fifty thousand statistical souls and every one of them headed somewhere. Pick a direction; the city will meet you halfway.'
]);

export const CROWD_CHANNELS = Object.freeze([4, 5, 6, 7]);

export const CITIZEN_GREETINGS = Object.freeze([
  'Well hey. You caught me mid-errand — what\u2019s on your mind?',
  'Afternoon. I\u2019m just out walking my part of the city. You need something?',
  'You\u2019re the first person to stop me all day. Make it count, neighbor.'
]);

export const CITIZEN_SMALLTALK = Object.freeze([
  'City\u2019s got its troubles, but the light on this street at this hour? Worth the walk.',
  'I keep my routes simple: work, home, and one place that makes me happy. Today it\u2019s this one.',
  'Everybody\u2019s headed somewhere. Half the city\u2019s just polite about it.'
]);

export function createCitizenTalk({ suite = null, fallbackSpeak = null, bridge = null } = {}) {
  const arbitrator = suite ? new SpeechArbitrator(suite) : null;
  const duo = createDuoCoordinator({ suite, fallbackSpeak });
  let channelCursor = 0;
  const nextGreeting = makeRotation(CITIZEN_GREETINGS);
  const nextSmalltalk = makeRotation(CITIZEN_SMALLTALK);
  const nextGuide = makeRotation(GUIDE_LINES);

  function speakAmbient(text) {
    if (!arbitrator) {
      if (fallbackSpeak) { fallbackSpeak(text, { kind: 'citizen' }); return 'fallback'; }
      return 'dropped';
    }
    const channel = CROWD_CHANNELS[channelCursor++ % CROWD_CHANNELS.length];
    return arbitrator.speak(channel, text, {
      priority: SPEECH_PRIORITY.AMBIENT,
      dropIfBusy: true
    });
  }

  return {
    arbitrator,
    duo,
    voices: VOICES,
    get available() { return !!arbitrator; },

    /** Ziggy guides the visitor through the city — narration at
     *  GUIDE class through the duo gate (fallback-bound while his
     *  DNA sits at the swap point). */
    guide(text = null) {
      return duo.speak({ voice: 'ziggy', channel: 2, text: text || nextGuide(), priority: DUO_PRIORITY.GUIDE, kind: 'guide', engineBound: false });
    },

    /**
     * A citizen wakes for one exchange. Scripted by default; if a
     * bridge is provided AND healthy, one short generated reply in
     * the citizen's frame replaces the smalltalk line. The greeting
     * is always scripted — a wake should sound like the citizen, not
     * like a model warming up.
     */
    async wake(citizen = {}) {
      const greeting = nextGreeting();
      const g = speakAmbient(greeting);
      let reply = nextSmalltalk();
      let mode = 'scripted';
      if (bridge && citizen.frame) {
        try {
          if (await bridge.health()) {
            const prior = bridge.onUtterance;
            const heard = [];
            bridge.onUtterance = (u) => heard.push(u);
            const res = await bridge.chat([
              { role: 'system', content: `You are a Kansas City citizen in a simulated city: ${citizen.frame}. One or two short, plainspoken sentences. You are a scripted character in a game, and you stay in that frame.` },
              { role: 'user', content: citizen.prompt || 'Say hello back.' }
            ]);
            bridge.onUtterance = prior;
            if (res && res.ok && heard.length) { reply = heard[0]; mode = 'ollama'; }
          }
        } catch { /* fail closed: scripted line stands */ }
      }
      const r = speakAmbient(reply);
      return { mode, greeting: g, reply: r, lines: [greeting, reply] };
    }
  };
}
