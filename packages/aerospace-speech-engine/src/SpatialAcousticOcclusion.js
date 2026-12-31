/**
 * src/SpatialAcousticOcclusion.js
 * JPL Power-of-Ten Compliant Bulkhead Occlusion & Spacecraft Cabin Reverberation
 * - Per-channel acoustic occlusion (airlock doors, hull bulkheads, EVA helmet attenuation)
 * - Deterministic Schroeder 4-comb + 2-allpass metallic cockpit reverb in AudioWorklet
 * - Zero post-init heap allocations
 *
 * NOTE (integration): as delivered, the reverb worklet's delay-length arrays were
 * truncated in transit — `this.combLens =;` and `this.apLens =;` are syntax errors.
 * The lengths are recoverable unambiguously from the allocated buffer sizes:
 * combLens = [1051, 1277, 1523, 1789], apLens = [241, 337]. The fixed edition
 * restores them from those buffer lengths; this file is the as-delivered record.
 *
 * FIXED EDITION (FE-08): the arrays below are the restored values, and
 * Howard's own "Fixed" revision guard is folded in — process() checks
 * outL before touching inputs and reads each input sample as
 * `inp ? inp[i] : 0.0`, so a missing input block decays the reverb tail
 * through the filters instead of ending the render quantum early.
 */

const MAX_VOICES = 8;
const QUANTUM_SIZE = 128;

// Pre-allocated control array per voice: [targetCutoffHz, targetGain, wetSendGain, unused]
const CABIN_REVERB_WORKLET = `
class SpacecraftCabinReverbProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    // Prime delay lengths (@ 48kHz) tuned for tight metallic cockpit / capsule acoustics (~22-37ms)
    this.combLens = [1051, 1277, 1523, 1789];
    this.combBufs = [
      new Float32Array(1051),
      new Float32Array(1277),
      new Float32Array(1523),
      new Float32Array(1789)
    ];
    this.combIdx = new Int32Array(4);
    this.combLp = new Float32Array(4);

    this.apLens = [241, 337];
    this.apBufs = [new Float32Array(241), new Float32Array(337)];
    this.apIdx = new Int32Array(2);
  }

  process(inputs, outputs) {
    const inp = inputs[0]?.[0];
    const outL = outputs[0]?.[0];
    const outR = outputs[0]?.[1] || outL;
    if (!outL) return true;

    const feedback = 0.72; // Crisp metallic capsule decay (~0.45s RT60)
    const damp = 0.35;     // High-frequency reflection brightness

    for (let i = 0; i < ${QUANTUM_SIZE}; i++) {
      const x = inp ? inp[i] : 0.0;
      let combSumL = 0.0;
      let combSumR = 0.0;

      // 4 Parallel Low-Pass Feedback Comb Filters
      for (let c = 0; c < 4; c++) {
        const buf = this.combBufs[c];
        const len = this.combLens[c];
        const idx = this.combIdx[c];

        const delayed = buf[idx];
        this.combLp[c] = delayed * (1.0 - damp) + this.combLp[c] * damp;
        buf[idx] = x + this.combLp[c] * feedback;

        this.combIdx[c] = (idx + 1 >= len) ? 0 : (idx + 1);
        if ((c & 1) === 0) combSumL += delayed;
        else combSumR += delayed;
      }

      // 2 Series Allpass Diffusers
      let wet = (combSumL + combSumR) * 0.25;
      for (let a = 0; a < 2; a++) {
        const buf = this.apBufs[a];
        const len = this.apLens[a];
        const idx = this.apIdx[a];

        const bufOut = buf[idx];
        const v = wet + bufOut * 0.5;
        buf[idx] = v;
        wet = bufOut - v * 0.5;

        this.apIdx[a] = (idx + 1 >= len) ? 0 : (idx + 1);
      }

      outL[i] = wet * 0.85 + combSumL * 0.15;
      outR[i] = wet * 0.85 + combSumR * 0.15;
    }

    return true;
  }
}
registerProcessor('spacecraft-cabin-reverb', SpacecraftCabinReverbProcessor);
`;

export class SpatialAcousticOcclusion {
  constructor(speechSuite) {
    this.suite = speechSuite;
    this.initialized = false;
    this.channelNodes = new Array(MAX_VOICES).fill(null);
    this.reverbNode = null;
    this.reverbMasterGain = null;

    // Pre-allocated occlusion state per voice: [currentOcclusion (0..1), targetOcclusion (0..1)]
    this.occlusionState = new Float32Array(MAX_VOICES * 2);
  }

  async init({ cabinWetLevel = 0.22 } = {}) {
    await this.suite.init();
    if (this.initialized) return;

    const ctx = this.suite.ctx;
    const url = URL.createObjectURL(new Blob([CABIN_REVERB_WORKLET], { type: 'application/javascript' }));
    await ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);

    this.reverbNode = new AudioWorkletNode(ctx, 'spacecraft-cabin-reverb', {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [2]
    });

    this.reverbMasterGain = ctx.createGain();
    this.reverbMasterGain.gain.value = cabinWetLevel;
    this.reverbNode.connect(this.reverbMasterGain);
    this.reverbMasterGain.connect(ctx.destination);

    // Re-route each voice's PannerNode through an Occlusion BiquadFilter + Cabin Reverb Send
    for (let v = 0; v < MAX_VOICES; v++) {
      const ch = this.suite.channels[v];
      ch.panner.disconnect();

      const occlusionFilter = ctx.createBiquadFilter();
      occlusionFilter.type = 'lowpass';
      occlusionFilter.frequency.value = 18000.0;
      occlusionFilter.Q.value = 0.707;

      const dryGain = ctx.createGain();
      dryGain.gain.value = 1.0;

      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 1.0;

      ch.panner.connect(occlusionFilter);
      occlusionFilter.connect(dryGain);
      dryGain.connect(ctx.destination);

      occlusionFilter.connect(reverbSend);
      reverbSend.connect(this.reverbNode);

      this.channelNodes[v] = { occlusionFilter, dryGain, reverbSend };
    }

    this.initialized = true;
  }

  /**
   * Sets target acoustic occlusion [0.0 = clear line-of-sight, 1.0 = sealed airlock bulkhead / EVA hull].
   * Call whenever an airlock door state changes or raycast hits a bulkhead between camera and speaker.
   */
  setChannelOcclusion(voiceId, occlusionFactor) {
    if (voiceId < 0 || voiceId >= MAX_VOICES) return;
    this.occlusionState[voiceId * 2 + 1] = Math.min(Math.max(occlusionFactor, 0.0), 1.0);
  }

  /**
   * Smoothly interpolates bulkhead low-pass cutoff (18kHz -> 380Hz) and gain attenuation per frame.
   */
  update(dtSeconds = 0.016) {
    if (!this.initialized) return;
    const alpha = 1.0 - Math.exp(-dtSeconds / 0.08); // 80ms mechanical door/bulkhead acoustic transition

    for (let v = 0; v < MAX_VOICES; v++) {
      const base = v * 2;
      const cur = this.occlusionState[base];
      const tgt = this.occlusionState[base + 1];
      if (Math.abs(tgt - cur) < 0.0005) continue;

      const next = cur + (tgt - cur) * alpha;
      this.occlusionState[base] = next;

      const nodes = this.channelNodes[v];
      // Exponential frequency sweep from 18,000 Hz (open) down to 380 Hz (thick hull bulkhead)
      nodes.occlusionFilter.frequency.value = 18000.0 * Math.pow(380.0 / 18000.0, next);
      nodes.dryGain.gain.value = 1.0 - next * 0.68;
      // Suppress internal cabin reflections when speaker is outside hull (EVA)
      nodes.reverbSend.gain.value = Math.max(0.0, 1.0 - next * 1.2);
    }
  }
}
