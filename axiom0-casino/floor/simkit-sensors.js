// Blueback SimKit — synthetic sensor model (Simulation Standards, charter §4).
// Charter rule (ASAM OSI as design guide): a sensor view must be derived
// from ground truth through a STATED sensor model, never read ground truth
// directly. This module is that stated model for the SimKit line: a scalar
// channel that turns a truth stream into a reading stream through, in order,
//   scale + bias  ->  additive Gaussian noise  ->  quantization
//   ->  latency (fixed-step delay)  ->  dropout (seeded, hold-or-null)
// Every stochastic element draws from the seeded PRNG in simkit-replay.js,
// so a sensor stream replays bit-for-bit under the Grade 1 determinism
// harness: same seed + same truth stream -> same reading stream hash.
// Model of record (per channel, all parameters stated at construction):
//   reading(t) = Q( scale * truth(t - L) + bias + N(0, sigma) )
//   dropped with probability p per step (seeded Bernoulli); on a drop the
//   channel returns its last good reading (hold) or null, per `onDropout`.
// sigma = 0, bias = 0, scale = 1, quantize = 0, latencySteps = 0, dropout = 0
// is an exact passthrough. Classroom model only: the parameters are stated
// numbers a scenario chooses, not measurements of any real sensor, and no
// EMVA 1288 / PBRT radiometric claim is made anywhere (charter §4: those
// stay design-guide / aspirational for this stack).
// House kernel rules (charter §8, in spirit): the delay line is a
// preallocated ring buffer — sample() allocates nothing and loops are
// bounded by the fixed channel count.
import { seededRandom } from './simkit-replay.js';

const clampP = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

// One sensor channel. `spec` is frozen onto the instance so a test (or a
// debrief) can read back exactly which model produced a reading stream.
export function createSensor(spec = {}) {
  const model = Object.freeze({
    seed: spec.seed ?? 1,
    bias: Number.isFinite(spec.bias) ? spec.bias : 0,
    scale: Number.isFinite(spec.scale) ? spec.scale : 1,
    sigma: Number.isFinite(spec.sigma) ? Math.max(0, spec.sigma) : 0,
    quantize: Number.isFinite(spec.quantize) ? Math.max(0, spec.quantize) : 0,
    latencySteps: Number.isFinite(spec.latencySteps) ? Math.max(0, Math.trunc(spec.latencySteps)) : 0,
    dropout: clampP(spec.dropout ?? 0),
    onDropout: spec.onDropout === 'null' ? 'null' : 'hold',
  });
  const rand = seededRandom(model.seed);
  // Box-Muller with a cached spare: deterministic because `rand` is.
  let spare = null;
  const gauss = () => {
    if (spare !== null) { const v = spare; spare = null; return v; }
    let u = 0; do { u = rand(); } while (u <= 1e-12);
    const r = Math.sqrt(-2 * Math.log(u)), th = Math.PI * 2 * rand();
    spare = r * Math.sin(th);
    return r * Math.cos(th);
  };
  // Delay line: ring buffer of pre-quantization values, sized latency+1.
  // Warmup: until the line fills, the channel has seen nothing old enough
  // to report, so sample() returns null regardless of onDropout.
  const L = model.latencySteps;
  const ring = new Float64Array(L + 1);
  let head = 0, filled = 0, lastGood = null, drops = 0, samples = 0;
  function sample(truth) {
    samples++;
    let v = model.scale * truth + model.bias;
    if (model.sigma > 0) v += model.sigma * gauss();
    if (model.quantize > 0) v = Math.round(v / model.quantize) * model.quantize;
    if (Object.is(v, -0)) v = 0;
    // Push through the delay line; the value that emerges is L steps old.
    ring[head] = v; head = (head + 1) % ring.length;
    if (filled <= L) filled++;
    if (filled <= L) return null; // still warming up (only when L > 0)
    const delayed = L === 0 ? v : ring[head];
    // Drop draw: one PRNG draw per reported step, after the noise draws —
    // a fixed draw order is what makes the stream replay exactly. Warmup
    // steps (above) return before this draw, so the drop stream starts at
    // the first reported reading.
    if (model.dropout > 0 && rand() < model.dropout) {
      drops++;
      return model.onDropout === 'null' ? null : lastGood;
    }
    lastGood = delayed;
    return delayed;
  }
  return {
    model,
    sample,
    get drops() { return drops; },
    get samples() { return samples; },
    get lastGood() { return lastGood; },
  };
}

// A named bank of channels over a truth object: sense(state) picks the
// stated fields through their channels and returns a readings object.
// Fields with no channel pass through untouched (they are not sensor data).
export function createSensorBank(channels = {}) {
  const bank = {};
  for (const [field, spec] of Object.entries(channels)) bank[field] = createSensor(spec);
  return Object.freeze({
    channels: Object.freeze(bank),
    sense(state) {
      const out = {};
      for (const k of Object.keys(state)) out[k] = bank[k] ? bank[k].sample(state[k]) : state[k];
      return out;
    },
  });
}
