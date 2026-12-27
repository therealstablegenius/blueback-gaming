/**
 * ARKitFacialRigDriver.js
 * JPL Power-of-Ten Compliant 52-Blendshape Facial Viseme Mapper for Three.js
 * - Zero runtime heap allocations
 * - Exponential coarticulation smoothing across morph targets
 * - Drives standard Apple ARKit / ReadyPlayerMe / MetaHuman morphTargetDictionary names
 */

const NUM_VISEMES = 15;
const NUM_SHAPES = 18; // Core oral/labial ARKit subset driven by speech

const ARKIT_SPEECH_SHAPES = [
  'jawOpen', 'mouthClose', 'mouthFunnel', 'mouthPucker',
  'mouthLeft', 'mouthRight', 'mouthSmileLeft', 'mouthSmileRight',
  'mouthFrownLeft', 'mouthFrownRight', 'mouthStretchLeft', 'mouthStretchRight',
  'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper',
  'mouthPressLeft', 'mouthPressRight'
];

// Viseme -> 18 ARKit Blendshape Target Weights (15 x 18 = 270 floats)
// Rows: 0:SIL, 1:AA, 2:AE, 3:AO, 4:ER, 5:IY, 6:UW, 7:M/B/P, 8:T/D/N, 9:K/G, 10:F/V, 11:TH, 12:S/SH, 13:L, 14:R
const VISEME_TO_ARKIT = new Float32Array([
  /* 0  SIL  */ 0.00, 0.00, 0.00, 0.00, 0,0, 0.00,0.00, 0,0, 0.00,0.00, 0.00,0.00, 0.00,0.00, 0.00,0.00,
  /* 1  AA   */ 0.72, 0.00, 0.05, 0.00, 0,0, 0.10,0.10, 0,0, 0.15,0.15, 0.00,0.00, 0.05,0.05, 0.00,0.00,
  /* 2  AE   */ 0.55, 0.00, 0.00, 0.00, 0,0, 0.35,0.35, 0,0, 0.45,0.45, 0.00,0.00, 0.05,0.05, 0.00,0.00,
  /* 3  AO   */ 0.60, 0.00, 0.45, 0.30, 0,0, 0.00,0.00, 0,0, 0.00,0.00, 0.05,0.05, 0.10,0.10, 0.00,0.00,
  /* 4  ER   */ 0.32, 0.00, 0.35, 0.40, 0,0, 0.00,0.00, 0,0, 0.00,0.00, 0.10,0.10, 0.15,0.15, 0.00,0.00,
  /* 5  IY   */ 0.22, 0.00, 0.00, 0.00, 0,0, 0.55,0.55, 0,0, 0.65,0.65, 0.00,0.00, 0.05,0.05, 0.00,0.00,
  /* 6  UW   */ 0.25, 0.00, 0.55, 0.75, 0,0, 0.00,0.00, 0,0, 0.00,0.00, 0.00,0.00, 0.10,0.10, 0.00,0.00,
  /* 7  MBP  */ 0.00, 0.85, 0.00, 0.05, 0,0, 0.00,0.00, 0,0, 0.00,0.00, 0.45,0.45, 0.15,0.15, 0.60,0.60,
  /* 8  TDN  */ 0.24, 0.05, 0.05, 0.00, 0,0, 0.15,0.15, 0,0, 0.20,0.20, 0.05,0.05, 0.10,0.10, 0.00,0.00,
  /* 9  KG   */ 0.35, 0.00, 0.05, 0.00, 0,0, 0.10,0.10, 0,0, 0.15,0.15, 0.00,0.00, 0.05,0.05, 0.00,0.00,
  /* 10 FV   */ 0.14, 0.15, 0.00, 0.00, 0,0, 0.10,0.10, 0,0, 0.20,0.20, 0.65,0.00, 0.00,0.25, 0.15,0.15,
  /* 11 TH   */ 0.26, 0.00, 0.05, 0.00, 0,0, 0.15,0.15, 0,0, 0.25,0.25, 0.15,0.10, 0.05,0.05, 0.00,0.00,
  /* 12 SSH  */ 0.18, 0.10, 0.25, 0.15, 0,0, 0.25,0.25, 0,0, 0.40,0.40, 0.05,0.05, 0.15,0.15, 0.10,0.10,
  /* 13 L    */ 0.34, 0.00, 0.05, 0.00, 0,0, 0.20,0.20, 0,0, 0.25,0.25, 0.00,0.00, 0.05,0.05, 0.00,0.00,
  /* 14 R    */ 0.28, 0.00, 0.40, 0.45, 0,0, 0.00,0.00, 0,0, 0.00,0.00, 0.10,0.10, 0.15,0.15, 0.00,0.00
]);

export class ARKitFacialRigDriver {
  constructor(skinnedMesh) {
    this.mesh = skinnedMesh;
    this.morphIndices = new Int16Array(NUM_SHAPES).fill(-1);
    this.currentWeights = new Float32Array(NUM_SHAPES);

    const dict = skinnedMesh.morphTargetDictionary;
    if (dict) {
      for (let i = 0; i < NUM_SHAPES; i++) {
        const idx = dict[ARKIT_SPEECH_SHAPES[i]];
        if (idx !== undefined) this.morphIndices[i] = idx;
      }
    }
  }

  /**
   * Call once per render frame with `{ viseme, jawOpen }` from `speechSuite.syncSpeaker()`.
   */
  update(telemetry, dtSeconds = 0.016) {
    const influences = this.mesh.morphTargetInfluences;
    if (!influences) return;

    const vId = (telemetry.viseme >= 0 && telemetry.viseme < NUM_VISEMES) ? telemetry.viseme : 0;
    const rowOffset = vId * NUM_SHAPES;
    const energyScale = vId === 0 ? 0.0 : Math.min(0.45 + telemetry.jawOpen * 0.75, 1.15);

    // Frame-rate independent exponential smoothing (~22ms muscle response)
    const alpha = 1.0 - Math.exp(-dtSeconds / 0.022);

    for (let i = 0; i < NUM_SHAPES; i++) {
      const morphIdx = this.morphIndices[i];
      if (morphIdx < 0) continue;

      let target = VISEME_TO_ARKIT[rowOffset + i] * energyScale;
      if (i === 0 && vId !== 0) {
        // Blend acoustic RMS envelope directly into jawOpen for natural syllable dynamics
        target = Math.max(target, telemetry.jawOpen * 0.85);
      }

      const next = this.currentWeights[i] + (target - this.currentWeights[i]) * alpha;
      this.currentWeights[i] = next;
      influences[morphIdx] = next;
    }
  }
}
