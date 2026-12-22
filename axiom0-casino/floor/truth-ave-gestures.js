/**
 * Co-speech hand gestures for the pedestrian who is talking. A trimmed take on the ProceduralGestureIK idea:
 * the street figures have shoulder and elbow joints but no finger bones, so each arm is a spring-driven
 * shoulder lift and elbow bend instead of a full two-bone IK chain. Beat strokes land on spoken words (the
 * browser's word-boundary events), the dominant hand alternates, and arousal and dominance from the PAD
 * emotion widen and lift the gesture space. Blended over the walk animation, so stopping to talk and
 * resuming the walk are both smooth.
 */
import * as THREE from './three.module.js';

export class SpeakerGestures {
  /** @param arms rig.arms: [{ sh, elbow, side }] */
  constructor(arms) {
    this.arms = arms; this.w = 0; this.t = 0; this.cool = 0; this.active = 0; this.beatImpulse = 0;
    this.s = arms.map(() => ({ x: 0, v: 0, e: 0, ev: 0 })); // shoulder pitch offset and elbow offset, each with velocity
  }
  /** A stressed word: a downward stroke on the active hand, a smaller echo on the other, and sometimes a hand swap. */
  beat(power = 1, pad = { arousal: 0.5, dominance: 0.6 }) {
    if (this.cool > 0) return;
    this.cool = 0.28 - pad.arousal * 0.1; this.beatImpulse = Math.min(1, power);
    if (Math.random() < 0.35) this.active = this.active ? 0 : 1;
    const k = 0.65 + pad.arousal * 0.85, a = this.s[this.active], o = this.s[this.active ? 0 : 1];
    a.v += 2.6 * k; a.ev -= 3.2 * k; o.v += 0.7 * k; // shoulder drops, elbow snaps open; the other hand echoes
  }
  update(dt, speaking, pad) {
    const d = Math.min(dt, 0.033); this.t += d; this.cool = Math.max(0, this.cool - d); this.beatImpulse *= Math.exp(-d * 8.5);
    this.w += ((speaking ? 1 : 0) - this.w) * Math.min(1, d * 4); // blend weight against the walk animation
    if (this.w < 0.01) return;
    const lift = -0.55 - pad.arousal * 0.3, bend = -1.15 - pad.dominance * 0.15; // gesture space rises with arousal
    this.arms.forEach((A, i) => {
      const S = this.s[i], drift = Math.sin(this.t * (2.1 + i * 0.6) + i) * 0.06; // hands never freeze between beats
      S.v += ((0 - S.x) * 65 - S.v * 13) * d; S.x += S.v * d;
      S.ev += ((0 - S.e) * 65 - S.ev * 13) * d; S.e += S.ev * d;
      const sh = lift + drift + THREE.MathUtils.clamp(S.x, -0.9, 0.9), el = bend + THREE.MathUtils.clamp(S.e, -0.8, 0.8);
      A.sh.rotation.x += (sh - A.sh.rotation.x) * this.w;
      A.elbow.rotation.x += (el - A.elbow.rotation.x) * this.w;
      A.sh.rotation.z += (A.side * (0.18 + pad.dominance * 0.1) - A.sh.rotation.z) * this.w; // elbows out a little: open, explaining
    });
  }
}
