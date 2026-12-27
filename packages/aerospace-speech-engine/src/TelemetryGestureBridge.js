/**
 * TelemetryGestureBridge.js — FIXED EDITION (FE-11)
 * JPL Power-of-Ten Compliant Telemetry Callout Trigger & Vocal-Stress Gesture Driver
 * - Zero post-init heap allocations (flat Float32Array/Uint8Array state rings)
 * - Monitors aerospace telemetry thresholds to trigger priority CapCom/crew callouts
 * - Extracts syllable stress peaks from `jawOpen` RMS to drive procedural hand/head beat gestures
 *
 * FE-11: callouts route through the SpeechArbitrator (the conversation
 * engine's serialization/priority wrapper), never raw suite.speak:
 * caution/warning callouts (high-G, wheel saturation) speak as SAFETY
 * priority with queue preemption; informational callouts (Mach, Max-Q)
 * speak as RESPONSE. Pass a shared arbitrator or let the bridge build
 * its own.
 */
import { SpeechArbitrator, SPEECH_PRIORITY } from './SpeechArbitrator.js';

const MAX_TRACKED_CHANNELS = 8;
const CALLOUT_COOLDOWN_SEC = 6.0;

// Fixed Telemetry Alert Flags (Bitmask)
export const TELEM_ALERT = {
  NONE: 0,
  MAX_Q: 1 << 0,
  MACH_1: 1 << 1,
  HIGH_G: 1 << 2,
  WHEEL_SAT: 1 << 3,
  SLOSH_WARN: 1 << 4
};

export class TelemetryGestureBridge {
  constructor(speechSuite, arbitrator = null) {
    this.suite = speechSuite;
    this.speech = arbitrator || new SpeechArbitrator(speechSuite);

    // Pre-allocated per-channel gesture state (Stride = 6 floats):
    // [prevRms, rmsVelocity, beatImpulse, gesturePhase, gestureTargetX, gestureTargetY]
    this.gestureState = new Float32Array(MAX_TRACKED_CHANNELS * 6);

    // Pre-allocated telemetry alert cooldown timers (seconds remaining per alert bit)
    this.alertCooldowns = new Float32Array(8);
    this.latchedAlerts = 0;

    // Reusable output struct (zero GC pressure in render loop)
    this.outPose = {
      handOffsetX: 0,
      handOffsetY: 0,
      handOffsetZ: 0,
      headPitchRad: 0,
      gestureEnergy: 0
    };
  }

  /**
   * Evaluates a telemetry snapshot (e.g., from SharedArrayBuffer physics worker)
   * and triggers deterministic CapCom / Flight Director callouts on state transitions.
   */
  evaluateTelemetry(snapshot, dtSeconds = 0.016, capcomVoiceId = 0, flightVoiceId = 1) {
    for (let i = 0; i < 8; i++) {
      if (this.alertCooldowns[i] > 0) {
        this.alertCooldowns[i] = Math.max(0, this.alertCooldowns[i] - dtSeconds);
      }
    }

    // 1. Transonic / Mach 1 Transition
    if (snapshot.mach >= 1.0 && !(this.latchedAlerts & TELEM_ALERT.MACH_1) && this.alertCooldowns[1] === 0) {
      this.latchedAlerts |= TELEM_ALERT.MACH_1;
      this.alertCooldowns[1] = CALLOUT_COOLDOWN_SEC;
      this.speech.speak(capcomVoiceId, 'Wheeler Ground, vehicle is supersonic, telemetry nominal.', { quindar: true, priority: SPEECH_PRIORITY.RESPONSE });
    } else if (snapshot.mach < 0.92) {
      this.latchedAlerts &= ~TELEM_ALERT.MACH_1;
    }

    // 2. Max-Q Dynamic Pressure Threshold (e.g., > 32,000 Pa)
    if (snapshot.dynamicPressurePa >= 32000 && !(this.latchedAlerts & TELEM_ALERT.MAX_Q) && this.alertCooldowns[0] === 0) {
      this.latchedAlerts |= TELEM_ALERT.MAX_Q;
      this.alertCooldowns[0] = CALLOUT_COOLDOWN_SEC;
      this.speech.speak(flightVoiceId, 'Guidance is go through Max Q.', { priority: SPEECH_PRIORITY.RESPONSE });
    }

    // 3. High G-Load Warning (> 4.5 G)
    if (snapshot.gLoad >= 4.5 && !(this.latchedAlerts & TELEM_ALERT.HIGH_G) && this.alertCooldowns[2] === 0) {
      this.latchedAlerts |= TELEM_ALERT.HIGH_G;
      this.alertCooldowns[2] = CALLOUT_COOLDOWN_SEC;
      this.speech.speak(flightVoiceId, 'Caution, axial G load exceeding four point five.', { priority: SPEECH_PRIORITY.SAFETY, preempt: true });
    } else if (snapshot.gLoad < 3.8) {
      this.latchedAlerts &= ~TELEM_ALERT.HIGH_G;
    }

    // 4. Reaction Wheel Saturation (> 85%)
    if (snapshot.wheelSaturation >= 0.85 && !(this.latchedAlerts & TELEM_ALERT.WHEEL_SAT) && this.alertCooldowns[3] === 0) {
      this.latchedAlerts |= TELEM_ALERT.WHEEL_SAT;
      this.alertCooldowns[3] = CALLOUT_COOLDOWN_SEC;
      this.speech.speak(capcomVoiceId, 'Control, reaction wheel saturation warning, prepare thruster desat.', { quindar: true, priority: SPEECH_PRIORITY.SAFETY, preempt: true });
    } else if (snapshot.wheelSaturation < 0.65) {
      this.latchedAlerts &= ~TELEM_ALERT.WHEEL_SAT;
    }
  }

  /**
   * Computes procedural hand IK offsets & head nod pitch driven by vocal syllable stress peaks.
   * Call once per frame after `syncSpeaker()`. Returns a reused `outPose` reference.
   */
  computeVocalGesture(voiceId, telemetry, dtSeconds = 0.016) {
    const out = this.outPose;
    if (voiceId < 0 || voiceId >= MAX_TRACKED_CHANNELS) {
      out.handOffsetX = 0; out.handOffsetY = 0; out.handOffsetZ = 0;
      out.headPitchRad = 0; out.gestureEnergy = 0;
      return out;
    }

    const base = voiceId * 6;
    const prevRms = this.gestureState[base + 0];
    let beatImpulse = this.gestureState[base + 2];
    let phase = this.gestureState[base + 3];

    const rms = telemetry.viseme === 0 ? 0.0 : telemetry.jawOpen;
    const riseRate = (rms - prevRms) / Math.max(dtSeconds, 0.001);

    // Detect syllable stress onset (sharp upward vocal energy transient)
    if (riseRate > 3.2 && rms > 0.35 && beatImpulse < 0.25) {
      beatImpulse = Math.min(rms * 1.15, 1.0);
    }

    // Critically damped spring decay (~180ms gesture arc)
    const decay = Math.exp(-dtSeconds / 0.18);
    beatImpulse *= decay;

    if (rms > 0.05) {
      phase += dtSeconds * 5.2;
      if (phase > 6.283185) phase -= 6.283185;
    }

    this.gestureState[base + 0] = rms;
    this.gestureState[base + 1] = riseRate;
    this.gestureState[base + 2] = beatImpulse;
    this.gestureState[base + 3] = phase;

    // Map impulse into subtle, natural hand-beat & head-nod offsets (meters / radians)
    out.gestureEnergy = beatImpulse;
    out.handOffsetX = Math.sin(phase) * 0.035 * beatImpulse;
    out.handOffsetY = beatImpulse * 0.055; // Downward/upward emphasis beat
    out.handOffsetZ = beatImpulse * 0.040; // Forward reach emphasis
    out.headPitchRad = beatImpulse * 0.085; // Natural conversational head nod

    return out;
  }
}
