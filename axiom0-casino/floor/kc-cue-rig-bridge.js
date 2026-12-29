/**
 * KC-3D LAW ENFORCEMENT ENGINE — CUE RIG BRIDGE.
 * Howard's kit (ezmerelda-vox/cue-library-10000/src/systems/cueRigBridge.js), woven
 * into the floor verbatim except ONE import: EMOTIONS/ACTIONS come from
 * ./kc-cue-matrix-data.js (the same tables, extracted from his generator) instead of
 * the build script. [BUILD-COMPLETED import adaptation] resolveOfficerCue binds each
 * enforcement phase (pullOver / warning / ticket / fleeEnd) to a cue id, blendshapes,
 * and the dsp packet TacticalAudioEngine.playOfficerCue consumes.
 */
import { EMOTIONS, ACTIONS } from './kc-cue-matrix-data.js';

const ENFORCEMENT_CUE_MAP = {
  pullOver: { emotion: 'Authoritative', action: 'radio_click_in', blend: { browDownRight: 0.45, jawOpen: 0.25 } },
  warning:  { emotion: 'Matter_Of_Fact', action: 'throat_clear', blend: { browInnerUp: 0.2, mouthSmileLeft: 0.15 } },
  ticket:   { emotion: 'Stoic', action: 'radio_click_out', blend: { browDownRight: 0.35, jawOpen: 0.2 } },
  fleeEnd:  { emotion: 'Urgent', action: 'comms_static_burst', blend: { eyeWideLeft: 0.35, eyeWideRight: 0.35 } }
};

export function resolveCueByPair(emotion, action) {
  const eIdx = EMOTIONS.indexOf(emotion);
  const aIdx = ACTIONS.indexOf(action);
  if (eIdx === -1 || aIdx === -1) return null;

  const seq = eIdx * ACTIONS.length + aIdx + 1;
  return {
    id: String(seq).padStart(5, '0'),
    code: `${String(seq).padStart(5, '0')}_${emotion}_${action}`,
    tag: `[${emotion.toLowerCase()}:${action}]`,
    arousal: Number(((100 - eIdx) / 100).toFixed(2)),
    priority: aIdx < 20 ? 'HIGH_INTERRUPT' : 'NORMAL_QUEUE'
  };
}

export function resolveOfficerCue(officer, phase, audioProfile = {}) {
  const spec = ENFORCEMENT_CUE_MAP[phase] || ENFORCEMENT_CUE_MAP.ticket;
  const cue = resolveCueByPair(spec.emotion, spec.action);
  return {
    cue,
    blendshapes: spec.blend,
    dsp: {
      chirpHz: audioProfile.chirpHz || 1100,
      squelchTailMs: audioProfile.squelchTailMs || 140,
      bandpassHz: phase === 'fleeEnd' ? 1650 : 1200
    },
    fallbackLine: officer?.voiceLines?.[phase] || ''
  };
}
