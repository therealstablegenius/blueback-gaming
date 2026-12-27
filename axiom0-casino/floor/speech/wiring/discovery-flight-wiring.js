// DISCOVERY FLIGHT — flagship surface wiring (chart §3.1).
// Recorded Ziggy narration clips remain the PRIMARY voice: the host
// passes recorded:true for any line a clip covers, and the engine stays
// silent. The engine provides (a) the spatial layer (HRTF positions +
// sample-accurate viseme telemetry via suite.syncSpeaker) and (b) the
// deterministic fallback voice for lines with no recording, routed by
// speaker role. Quindar is OFF — Wheeler is a civil field; the tower and
// ground channels use the plain UHF bandpass only.
import { createSurfaceSpeech, CHANNEL } from './speech-wiring-core.js';

export const DISCOVERY_ROLES = Object.freeze({
  ground: { channel: CHANNEL.GROUND, persona: 'GROUND', radio: true, quindar: false },
  instructor: { channel: CHANNEL.INSTRUCTOR, persona: 'INSTRUCTOR', radio: false, quindar: false },
  student: { channel: CHANNEL.STUDENT, persona: 'STUDENT', radio: false, quindar: false },
  tower: { channel: CHANNEL.AUX, persona: 'TOWER', radio: true, quindar: false }
  // No capcom role on this surface: one channel carries one persona's
  // DNA, and channel 0 belongs to Ground. (A mission surface that needs
  // CapCom assigns it channel 0 as its primary persona instead.)
});

export function createDiscoveryFlightSpeech({ fallback, createSuite = null, env = globalThis, camera = null } = {}) {
  return createSurfaceSpeech({ roles: DISCOVERY_ROLES, fallback, createSuite, env, camera });
}
