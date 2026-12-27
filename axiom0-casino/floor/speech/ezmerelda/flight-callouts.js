/**
 * flight-callouts.js — the stack's discipline on the flight surfaces
 * that already have voices of their own: Chamber Flight / KMKC tower
 * and Helicopter "Afrosphere One".
 *
 * What the Ezmerelda Vox stack honestly adds here is NOT Ezmerelda's
 * voice — the tower keeps the tower's voice (ch 3, TOWER persona) and
 * the crew chief keeps his (ch 3 on the heli surface). What it adds:
 *  - every callout routed through ONE arbitrator seam with the
 *    priority classes (SAFETY callouts jump the queue; ambient
 *    callouts drop when busy), preempt:false always — the same
 *    discipline her conversation layer enforces;
 *  - Ezmerelda's HOST lines on the ground channel (Chamber) and the
 *    pad channel (heli) carried by the surface's existing voice path:
 *    she is the host who welcomes you to the field, not the tower,
 *    and this module never swaps her DNA onto a working channel.
 *
 * The seam takes the surface's wiring binding (speech-wiring-core's
 * createSurfaceSpeech result: speak(role, text, {priority, quindar,
 * recorded})) so it composes with the R8 wiring instead of replacing
 * it. binding === null (engine tier down) still works: the binding's
 * own fallback carries the lines — callouts degrade, never vanish.
 */

import { SPEECH_PRIORITY } from './ezmerelda-stack.js';
import { makeRotation } from './ezmerelda-stack.js';
import { DUO_PRIORITY } from './ziggy-voice.js';

/** Who speaks on these surfaces (chart amendment §B3). The working
 *  voices (tower, pilot, crew chief) are unchanged from chart §3.2 /
 *  §3.3; the pair stands alongside them: Ezmerelda hosts at the door,
 *  Ziggy narrates the experience — intros, grading, the story of the
 *  flight — recorded where the surface carries his clips. */
export const VOICES = Object.freeze({
  ezmerelda: { channel: 'door (surface voice path)', tier: 'host lines only; never the tower/chief channel', fallback: 'surface voice path' },
  ziggy: { channel: 4, tier: 'recorded narration primary; fallback tier for unrecorded narration (the working voices own this engine)', fallback: 'surface voice path' }
});

export const CHAMBER_NARRATION = Object.freeze([
  'A checkride is a story with a rubric. Fly it honest, and the grade takes care of itself.',
  'Five airplanes, one downtown field, and a tower that has seen every mistake twice. Yours will be original — make it a safe one.'
]);

export const HELI_NARRATION = Object.freeze([
  'Afrosphere One doesn\u2019t forgive density altitude, but she explains it beautifully. Watch the numbers; she\u2019s talking to you.',
  'A hover held in the band is a sentence spoken clearly. Everything after that is conversation.'
]);

export const CHAMBER_HOST_LINES = Object.freeze([
  'Welcome to Wheeler Downtown. I\u2019m Ezmerelda — I keep the welcome; the tower keeps the sky. Check in, and we\u2019ll get you a checkride.',
  'KMKC is a working field, friend. Mind the tower\u2019s word over mine — I\u2019m hospitality, they\u2019re the law up there.'
]);

export const HELI_HOST_LINES = Object.freeze([
  'Afrosphere One is spooled and waiting. I\u2019m Ezmerelda — the crew chief has the aircraft, I have the welcome.',
  'Mind the density altitude on that HUD, friend. The machine will tell you the truth if you let it.'
]);

export function createFlightCallouts({ binding = null, fallbackSpeak = null, coordinator = null } = {}) {
  const nextChamber = makeRotation(CHAMBER_HOST_LINES);
  const nextHeli = makeRotation(HELI_HOST_LINES);
  const nextChamberNarration = makeRotation(CHAMBER_NARRATION);
  const nextHeliNarration = makeRotation(HELI_NARRATION);

  function viaBinding(role, text, opts) {
    if (binding) return binding.speak(role, text, opts);
    if (fallbackSpeak) { fallbackSpeak(text, { role }); return 'fallback'; }
    return 'dropped';
  }

  return {
    /** Tower callout (Chamber/KMKC). Safety class jumps the queue. */
    towerCallout(text, { safety = false } = {}) {
      return viaBinding('TOWER', text, { priority: safety ? SPEECH_PRIORITY.SAFETY : SPEECH_PRIORITY.RESPONSE });
    },
    /** Pilot readback (Chamber). */
    pilotReadback(text) {
      return viaBinding('PILOT', text, { priority: SPEECH_PRIORITY.RESPONSE });
    },
    /** Crew-chief / telemetry callout (Afrosphere One). Telemetry
     *  alerts arrive pre-classified by the TelemetryGestureBridge;
     *  safety alerts preempt the queue as policy, never mid-utterance. */
    crewCallout(text, { safety = false } = {}) {
      return viaBinding('CREW_CHIEF', text, { priority: safety ? SPEECH_PRIORITY.SAFETY : SPEECH_PRIORITY.COLOR });
    },
    /** Ezmerelda's host lines — the surface voice path carries them;
     *  she does not take the tower's or the chief's channel. */
    chamberWelcome() {
      if (fallbackSpeak) { fallbackSpeak(nextChamber(), { role: 'HOST' }); return 'fallback'; }
      return viaBinding('GROUND', nextChamber(), { priority: SPEECH_PRIORITY.COLOR });
    },
    heliWelcome() {
      if (fallbackSpeak) { fallbackSpeak(nextHeli(), { role: 'HOST' }); return 'fallback'; }
      return viaBinding('CREW_CHIEF', nextHeli(), { priority: SPEECH_PRIORITY.COLOR });
    },
    /** Ziggy narrates the experience alongside the working voices.
     *  Through the duo coordinator when the surface provides one (so
     *  narration never overlaps her host lines); recorded clips stay
     *  primary wherever the surface carries them. */
    narrateChamber(text = null, { recorded = false } = {}) {
      const line = text || nextChamberNarration();
      if (recorded) return 'recorded';
      if (coordinator) return coordinator.speak({ voice: 'ziggy', channel: 4, text: line, priority: DUO_PRIORITY.NARRATION, kind: 'narration', engineBound: false });
      if (fallbackSpeak) { fallbackSpeak(line, { role: 'NARRATOR' }); return 'fallback'; }
      return 'dropped';
    },
    narrateHeli(text = null, { recorded = false } = {}) {
      const line = text || nextHeliNarration();
      if (recorded) return 'recorded';
      if (coordinator) return coordinator.speak({ voice: 'ziggy', channel: 4, text: line, priority: DUO_PRIORITY.NARRATION, kind: 'narration', engineBound: false });
      if (fallbackSpeak) { fallbackSpeak(line, { role: 'NARRATOR' }); return 'fallback'; }
      return 'dropped';
    },
    voices: VOICES
  };
}
