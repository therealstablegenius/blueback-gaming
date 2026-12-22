/**
 * NeuroKineticAvatarEngine.js
 * Conversational body engine: ARKit blendshape co-articulation (when a face mesh exists), ocular vergence,
 * a spine, neck and head kinematic chain, breathing, and a PAD (valence, arousal, dominance) emotion driver.
 * In Truth Ave it drives the pedestrian who is speaking a street-talk line: breathing chest and clavicles,
 * the turn toward the runner split across spine, neck and head, and a head tilt that follows the emotion.
 * The pedestrian figures have no face morph targets or skin shader, so those parts stay idle for them.
 */

export const EMOTION_VECTORS = Object.freeze({
  NEUTRAL: { valence: 0.0, arousal: 0.2, dominance: 0.5 },
  ENGAGED: { valence: 0.6, arousal: 0.5, dominance: 0.6 },
  SKEPTICAL: { valence: -0.3, arousal: 0.4, dominance: 0.7 },
  EMPATHETIC: { valence: 0.4, arousal: 0.3, dominance: 0.3 },
  SURPRISED: { valence: 0.2, arousal: 0.9, dominance: 0.4 },
});

// ARKit viseme to blendshape weights (subset of core phonemes)
const VISEME_PROFILES = Object.freeze({
  SIL: { jawOpen: 0, mouthFunnel: 0, mouthPucker: 0, mouthStretchLeft: 0, mouthStretchRight: 0, mouthClose: 0 },
  PP: { jawOpen: 0.05, mouthFunnel: 0, mouthPucker: 0.15, mouthStretchLeft: 0, mouthStretchRight: 0, mouthClose: 0.85 }, // P, B, M
  FF: { jawOpen: 0.12, mouthFunnel: 0, mouthPucker: 0, mouthStretchLeft: 0.2, mouthStretchRight: 0.2, mouthRollLower: 0.65 }, // F, V
  TH: { jawOpen: 0.22, mouthFunnel: 0, mouthPucker: 0, mouthStretchLeft: 0.3, mouthStretchRight: 0.3, tongueOut: 0.45 },
  AA: { jawOpen: 0.78, mouthFunnel: 0.1, mouthPucker: 0, mouthStretchLeft: 0.15, mouthStretchRight: 0.15, mouthClose: 0 },
  OH: { jawOpen: 0.55, mouthFunnel: 0.75, mouthPucker: 0.45, mouthStretchLeft: 0, mouthStretchRight: 0, mouthClose: 0 },
  EE: { jawOpen: 0.25, mouthFunnel: 0, mouthPucker: 0, mouthStretchLeft: 0.75, mouthStretchRight: 0.75, mouthClose: 0 },
});

export class NeuroKineticAvatarEngine {
  /** @param rig { spine, chest, neck, head, leftEye, rightEye, leftClavicle, rightClavicle, mesh } (any may be missing) */
  constructor(rig, skinMaterial) {
    this.rig = rig; this.skinMaterial = skinMaterial;
    this.padCurrent = { valence: 0, arousal: 0.2, dominance: 0.5 }; this.padTarget = { valence: 0, arousal: 0.2, dominance: 0.5 };
    this.visemeQueue = [];
    this.currentBlendshapes = new Float32Array(64); this.targetBlendshapes = new Float32Array(64); this.blendshapeVelocities = new Float32Array(64);
    this.breathPhase = 0; this.heartRateBPM = 68; this.pulsePhase = 0; this.blinkTimer = 0; this.nextBlink = 2.8;
    this.springs = { headPitch: { x: 0, v: 0 }, headYaw: { x: 0, v: 0 }, headRoll: { x: 0, v: 0 }, spineYaw: { x: 0, v: 0 }, spinePitch: { x: 0, v: 0 } };
    this.dict = rig.mesh?.morphTargetDictionary || {};
  }

  /** Timestamped phoneme frames from a TTS engine: [{ viseme: 'OH', startTime, duration, stress }]. Mouth shapes begin 80 ms before the sound. */
  enqueueVisemes(frames) { this.visemeQueue.push(...frames); }

  setEmotion(e) { this.padTarget.valence = e.valence; this.padTarget.arousal = e.arousal; this.padTarget.dominance = e.dominance; }

  _stepSpring(s, target, k, c, dt) { s.v += ((target - s.x) * k - s.v * c) * dt; s.x += s.v * dt; return s.x; }

  /** @param userHeadWorldPos the listener's head in the speaker's local frame (z forward) */
  update(dt, audioTime, userHeadWorldPos, userVoiceProsody) {
    const step = Math.min(dt, 0.033);
    this._updateAutonomicState(step, userVoiceProsody);
    this._solveCoArticulation(audioTime, step);
    this._solveUpperBodyKinematics(userHeadWorldPos, step);
    this._solveOcularVergence(userHeadWorldPos);
    this._updateSubsurfaceShader();
    this._flushMorphTargets(step);
  }

  _updateAutonomicState(dt, prosody) {
    const p = this.padCurrent, t = this.padTarget;
    p.valence += (t.valence - p.valence) * dt * 2.5; p.arousal += (t.arousal - p.arousal) * dt * 3; p.dominance += (t.dominance - p.dominance) * dt * 2;
    this.heartRateBPM += (64 + p.arousal * 42 - this.heartRateBPM) * dt * 1.5; // arousal drives heart rate and breathing
    this.breathPhase = (this.breathPhase + dt * ((14 + p.arousal * 10) / 60) * Math.PI * 2) % (Math.PI * 2);
    this.pulsePhase = (this.pulsePhase + dt * (this.heartRateBPM / 60) * Math.PI * 2) % (Math.PI * 2);
    if (prosody?.isSpeaking && prosody?.pitchDelta > 0.25) this.springs.headPitch.v += 0.65 * dt * 60; // listening nod
  }

  _solveCoArticulation(audioTime, dt) {
    this.targetBlendshapes.fill(0);
    const lookahead = 0.08;
    this.visemeQueue = this.visemeQueue.filter((f) => audioTime <= f.startTime + f.duration + 0.1);
    for (const f of this.visemeQueue) {
      const center = f.startTime + f.duration * 0.5, dist = Math.abs(audioTime + lookahead - center), sigma = Math.max(0.045, f.duration * 0.65);
      const w = Math.exp(-(dist * dist) / (2 * sigma * sigma)) * (f.stress || 1);
      if (w <= 0.01) continue;
      for (const [name, val] of Object.entries(VISEME_PROFILES[f.viseme] || VISEME_PROFILES.SIL)) {
        const i = this.dict[name]; if (i !== undefined) this.targetBlendshapes[i] = Math.min(1, this.targetBlendshapes[i] + val * w);
      }
    }
    const add = (name, v) => { const i = this.dict[name]; if (i !== undefined) this.targetBlendshapes[i] += v; };
    add('mouthSmileLeft', Math.max(0, this.padCurrent.valence * 0.45)); add('mouthSmileRight', Math.max(0, this.padCurrent.valence * 0.45));
    add('browInnerUp', Math.max(0, this.padCurrent.arousal * 0.4)); if (this.padCurrent.valence < 0) add('browDownLeft', Math.abs(this.padCurrent.valence) * 0.5);
    this.blinkTimer += dt;
    if (this.blinkTimer >= this.nextBlink) {
      const p = (this.blinkTimer - this.nextBlink) / 0.12, b = p <= 1 ? Math.sin(p * Math.PI) : 0;
      for (const n of ['eyeBlinkLeft', 'eyeBlinkRight']) if (this.dict[n] !== undefined) this.targetBlendshapes[this.dict[n]] = b;
      if (p > 1) { this.blinkTimer = 0; this.nextBlink = 2.2 + Math.random() * 3; }
    }
  }

  _solveUpperBodyKinematics(u, dt) {
    const R = this.rig, breath = Math.sin(this.breathPhase);
    if (R.chest) R.chest.rotation.x = breath * 0.022;
    if (R.leftClavicle && R.rightClavicle) { R.leftClavicle.rotation.z = breath * 0.03; R.rightClavicle.rotation.z = -breath * 0.03; }
    const dz = Math.max(0.4, u.z), totalYaw = Math.atan2(u.x, dz), totalPitch = -Math.atan2(u.y - 1.65, dz); // turn shared by spine 25%, neck 35%, head 40%
    const S = this.springs;
    const spineYaw = this._stepSpring(S.spineYaw, totalYaw * 0.25, 18, 8, dt);
    const headYaw = this._stepSpring(S.headYaw, totalYaw * 0.4, 55, 12, dt);
    const headPitch = this._stepSpring(S.headPitch, totalPitch * 0.45, 55, 12, dt);
    const dominancePitch = -this.padCurrent.dominance * 0.05, empathyRoll = this.padCurrent.valence * 0.06; // chin up with dominance, head tilt with warmth
    const headRoll = this._stepSpring(S.headRoll, empathyRoll, 40, 10, dt);
    if (R.spine) R.spine.rotation.y = spineYaw;
    if (R.neck) { R.neck.rotation.y = totalYaw * 0.35; R.neck.rotation.x = totalPitch * 0.35; }
    if (R.head) R.head.rotation.set(headPitch + dominancePitch, headYaw, headRoll);
  }

  _solveOcularVergence(u) {
    const R = this.rig; if (!R.leftEye || !R.rightEye) return;
    const dist = Math.hypot(u.x, u.y - 1.65, u.z), vergence = Math.atan2(0.032, Math.max(0.25, dist)); // 64 mm interpupillary distance
    const ep = -this.springs.headPitch.x * 0.5, ey = -this.springs.headYaw.x * 0.5; // vestibulo-ocular reflex
    R.leftEye.rotation.set(ep, ey - vergence, 0); R.rightEye.rotation.set(ep, ey + vergence, 0);
  }

  _updateSubsurfaceShader() {
    const U = this.skinMaterial?.uniforms; if (!U) return;
    const pulse = Math.pow(Math.max(0, Math.sin(this.pulsePhase)), 4) * 0.08, flush = Math.max(0, this.padCurrent.arousal * 0.35);
    if (U.uBlushIntensity) U.uBlushIntensity.value = flush + pulse;
    if (U.uPupilDilation) U.uPupilDilation.value = 0.35 + this.padCurrent.arousal * 0.45;
  }

  _flushMorphTargets(dt) {
    const inf = this.rig.mesh?.morphTargetInfluences; if (!inf) return;
    for (let i = 0; i < inf.length; i++) {
      const target = this.targetBlendshapes[i] || 0, cur = this.currentBlendshapes[i], vel = this.blendshapeVelocities[i];
      const nv = vel + ((target - cur) * 180 - vel * 22) * dt, nx = cur + nv * dt; // fast facial muscle snap
      this.blendshapeVelocities[i] = nv; this.currentBlendshapes[i] = nx; inf[i] = Math.max(0, Math.min(1, nx));
    }
  }
}
