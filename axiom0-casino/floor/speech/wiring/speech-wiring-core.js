// SPEECH WIRING CORE — the shared integration layer that binds Howard's
// AerospaceSpeechSuite (fixed edition) to a game surface.
//
// Rules enforced here (see speech-wiring-chart.md, the controlled doc):
//  - FAIL CLOSED: the suite activates only where SharedArrayBuffer is
//    available (cross-origin isolation). Where it is not, every line is
//    carried by the surface's existing voice path (recorded clips /
//    SimKit AudioEngine) — a surface never loses speech it has today.
//  - RECORDED PRIMARY: where a recorded clip exists for a line, the clip
//    plays and the engine stays silent. The engine is the spatial layer
//    + deterministic fallback tier beneath the recordings.
//  - ONE PRODUCER PER CHANNEL + ARBITRATION: all engine speech goes
//    through the SpeechArbitrator, which always dispatches with
//    preempt:false (his suite defaults preempt to true; the wrapper is
//    the discipline). Nothing here calls suite.speak* directly.
//  - CHANNEL STANDARD (fixed assignments, chart §2):
//      0  ATC-Ground / CapCom      4–7  crowd / remote WebRTC peers
//      1  Instructor / Flight
//      2  Student / Clone
//      3  Auxiliary: Tower on flight surfaces, Crew Chief where a
//         crew speaker exists (justified equivalent — a surface never
//         has both a tower and a crew chief speaking)
import {
  AerospaceSpeechSuite, SpeechArbitrator, VOICE_PRESETS
} from '../../../aerospace-speech-engine-fixed/src/index.js';

export const CHANNEL = Object.freeze({
  GROUND: 0, INSTRUCTOR: 1, STUDENT: 2, AUX: 3,
  CROWD: Object.freeze([4, 5, 6, 7])
});

/** Voice DNA for a persona: a suite preset with the registry pitch. His
 *  sanitizeVoiceDNA clamps on write, so out-of-envelope values are safe. */
export function dnaFor(pitchHz, preset = VOICE_PRESETS.CAPCOM_MALE) {
  const dna = new Float32Array(preset);
  dna[0] = pitchHz;
  return dna;
}

export const PERSONA_DNA = Object.freeze({
  INSTRUCTOR: () => dnaFor(110, VOICE_PRESETS.CAPCOM_MALE),
  TOWER: () => dnaFor(185, VOICE_PRESETS.COMMANDER_FEM),
  GROUND: () => dnaFor(95, VOICE_PRESETS.TACTICAL_BASS),
  STUDENT: () => dnaFor(150, VOICE_PRESETS.SYNTH_AI),
  CAPCOM: () => dnaFor(120, VOICE_PRESETS.FLIGHT_DIR),
  PILOT: () => dnaFor(110, VOICE_PRESETS.CAPCOM_MALE),
  CREW_CHIEF: () => dnaFor(95, VOICE_PRESETS.TACTICAL_BASS)
});

export function detectSpeechSupport(env = globalThis) {
  return typeof env.SharedArrayBuffer === 'function' && env.crossOriginIsolated === true;
}

/**
 * Build a surface speech binding.
 * @param {object} cfg
 * @param {object} cfg.roles { roleName: { channel, persona, radio, quindar } }
 * @param {object} cfg.fallback the surface's existing voice path:
 *   { speak(text, role) } — carries every line when the engine tier is
 *   unavailable, and recorded lines even when it is available.
 * @param {function} [cfg.createSuite] factory (tests inject a double).
 * @param {object} [cfg.env] isolation probe target (tests inject).
 * @param {object} [cfg.camera] three camera for the suite (spatial).
 */
export function createSurfaceSpeech({ roles, fallback, createSuite = null, env = globalThis, camera = null }) {
  const supported = detectSpeechSupport(env);
  let suite = null;
  let arbitrator = null;
  let initError = null;

  if (supported) {
    try {
      suite = createSuite ? createSuite(camera) : new AerospaceSpeechSuite(camera);
      arbitrator = new SpeechArbitrator(suite);
      for (const cfg of Object.values(roles)) {
        suite.setVoiceDNA(cfg.channel, PERSONA_DNA[cfg.persona]());
        suite.setRadioMode(cfg.channel, !!cfg.radio);
      }
    } catch (err) {
      initError = err;
      suite = null;
      arbitrator = null;
    }
  }

  return {
    /** True only when the engine tier is live on this surface. */
    get available() { return !!suite; },
    get support() { return supported; },
    get initError() { return initError; },
    suite, arbitrator,

    async init() {
      if (!suite) return false;
      try { await suite.init(); return true; }
      catch (err) { initError = err; suite = null; arbitrator = null; return false; }
    },

    /**
     * Speak one line for a role.
     * - recorded: true → a recorded clip carries this line; the engine
     *   stays silent (recorded-primary rule) and the fallback is NOT
     *   invoked either (the host is already playing the clip).
     * - engine unavailable → the fallback carries the line.
     * - otherwise → the arbitrator speaks it on the role's channel.
     * Returns 'recorded' | 'engine' | 'queued' | 'dropped' | 'fallback'.
     */
    speak(role, text, { recorded = false, priority = 1, quindar = null } = {}) {
      if (recorded) return 'recorded';
      const cfg = roles[role];
      if (!cfg) throw new Error(`unknown speech role: ${role}`);
      if (!arbitrator) {
        if (fallback) { fallback.speak(text, role); return 'fallback'; }
        return 'dropped';
      }
      return arbitrator.speak(cfg.channel, text, {
        priority,
        quindar: quindar ?? !!cfg.quindar
      });
    }
  };
}
