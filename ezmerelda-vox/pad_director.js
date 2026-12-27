/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Deterministic PAD Performance Director (no autonomous baseline mutation).
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createPadDirector({
  baseline = { p: 0.05, a: 0.0, d: 0.1 }, // Frozen until gated commit
  lambdaBase = { p: 0.35, a: 0.55, d: 0.3 },
  gain = 0.45,
  noiseAmp = 0.0, // Set > 0 only with explicit seed replay
  seed = 1337,
} = {}) {
  const B = { ...baseline };
  let state = { ...baseline };
  let scarLambdaScale = { p: 1, a: 1, d: 1 };
  let tick = 0;

  function step(dtSec, appraisalEvent = null, { commitBaseline = null } = {}) {
    tick++;
    const dt = Math.max(0, dtSec);
    const rng = mulberry32((seed ^ Math.imul(tick, 0x9e3779b1)) >>> 0);

    // 1. Leaky integration toward frozen baseline B (with scar-biased decay)
    for (const axis of ['p', 'a', 'd']) {
      const lam = lambdaBase[axis] * scarLambdaScale[axis];
      const decayed = B[axis] + (state[axis] - B[axis]) * Math.exp(-lam * dt);
      const jitter = noiseAmp > 0 ? (rng() * 2 - 1) * noiseAmp : 0;
      state[axis] = clamp(decayed + jitter, -1, 1);
    }

    // 2. Appraised event with arousal-scaled gain
    if (appraisalEvent) {
      const scale = 1 + Math.abs(state.a) * gain;
      const conf = clamp(appraisalEvent.confidence ?? 1, 0, 1);
      state.p = clamp(state.p + (appraisalEvent.dp ?? 0) * scale * conf, -1, 1);
      state.a = clamp(state.a + (appraisalEvent.da ?? 0) * scale * conf, -1, 1);
      state.d = clamp(state.d + (appraisalEvent.dd ?? 0) * scale * conf, -1, 1);

      if (appraisalEvent.scarA) {
        // Lowered recovery rate (show memory), bounded and reversible
        scarLambdaScale.a = clamp(scarLambdaScale.a * (1 - clamp(appraisalEvent.scarA, 0, 0.6)), 0.25, 1.0);
      }
    }

    // 3. Optional gated baseline update (never happens implicitly)
    let baselineCommitted = false;
    if (commitBaseline && commitBaseline.approvedByHuman === true) {
      B.p = clamp(commitBaseline.p ?? B.p, -1, 1);
      B.a = clamp(commitBaseline.a ?? B.a, -1, 1);
      B.d = clamp(commitBaseline.d ?? B.d, -1, 1);
      baselineCommitted = true;
    }

    return {
      tick,
      pad: { ...state },
      baseline: { ...B },
      scarLambdaScale: { ...scarLambdaScale },
      appraiser: appraisalEvent?.appraiserId ?? 'NONE',
      baselineCommitted,
    };
  }

  function clearScars() {
    scarLambdaScale = { p: 1, a: 1, d: 1 };
  }

  return { step, clearScars };
}
