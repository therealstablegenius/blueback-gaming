// HELICOPTER "AFROSPHERE ONE" — wiring (chart §3.3).
// The surface has no scripted spoken lines of its own today, so the
// wiring is the TELEMETRY-GESTURE CALLOUT PATH ONLY: the fixed edition's
// TelemetryGestureBridge watches flight telemetry and speaks priority
// callouts through the shared arbitrator (safety callouts preempt the
// queue; nothing flushes mid-utterance). Pilot and crew-chief channels
// are assigned and DNA-configured so the day spoken lines arrive, the
// routing already exists — but this module claims no spoken-line wiring
// that does not exist.
import { createSurfaceSpeech, CHANNEL } from './speech-wiring-core.js';
import { TelemetryGestureBridge } from '../../../aerospace-speech-engine-fixed/src/index.js';

export const HELICOPTER_ROLES = Object.freeze({
  pilot: { channel: CHANNEL.INSTRUCTOR, persona: 'PILOT', radio: false, quindar: false },
  crewChief: { channel: CHANNEL.AUX, persona: 'CREW_CHIEF', radio: false, quindar: false }
});

export function createHelicopterSpeech({ fallback, createSuite = null, env = globalThis, camera = null } = {}) {
  const surface = createSurfaceSpeech({ roles: HELICOPTER_ROLES, fallback, createSuite, env, camera });
  // Telemetry callouts exist only when the engine tier is live; without
  // isolation the surface simply has no callouts (it has none today, so
  // nothing is lost — fail closed, honestly).
  const telemetry = surface.suite
    ? new TelemetryGestureBridge(surface.suite, surface.arbitrator)
    : null;
  return { ...surface, telemetry };
}
