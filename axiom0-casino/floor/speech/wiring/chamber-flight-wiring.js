// CHAMBER FLIGHT / KMKC TOWER SURFACE — wiring (chart §3.2).
// A tower-and-pilot surface: tower on the auxiliary channel, pilot on
// the flight channel, ground on channel 0. Radio mode (UHF bandpass) is
// ON for tower, ground, and pilot readbacks — this surface IS the radio.
// Quindar tones are OFF: KMKC is a civil field and civil ATC does not
// key Quindar beeps; the choice is recorded in the chart.
import { createSurfaceSpeech, CHANNEL } from './speech-wiring-core.js';

export const CHAMBER_ROLES = Object.freeze({
  ground: { channel: CHANNEL.GROUND, persona: 'GROUND', radio: true, quindar: false },
  pilot: { channel: CHANNEL.INSTRUCTOR, persona: 'PILOT', radio: true, quindar: false },
  tower: { channel: CHANNEL.AUX, persona: 'TOWER', radio: true, quindar: false }
});

export function createChamberFlightSpeech({ fallback, createSuite = null, env = globalThis, camera = null } = {}) {
  return createSurfaceSpeech({ roles: CHAMBER_ROLES, fallback, createSuite, env, camera });
}
