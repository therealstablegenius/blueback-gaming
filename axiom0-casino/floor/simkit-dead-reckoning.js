// Blueback SimKit — DIS-style dead reckoning (Simulation Standards, charter §3).
// Ported from the proven standards-work copy
// (sim-standards-work/repo/axiom0-casino/floor/standards/dead-reckoning.js,
// Cycle 1: turning entity 31 updates vs 600 at 5 Hz, max error 0.986 m)
// into this canonical tree — arithmetic unchanged, so those numbers carry.
// This tree is now canonical for dead reckoning; the standards-work copy
// becomes the duplicate (its freeze/deletion waits on Howard's push
// approval, same rule as the 10th-cycle convergence).
//
// Charter §3: IEEE 1278 (DIS) / RPR FOM dead reckoning is class (a) for the
// mathematics — an entity's state is extrapolated by both sides from the
// last update; the sender transmits a new update only when the receiver's
// extrapolated state would drift past a stated error threshold (DIS
// defaults: 1 m position, ~3° orientation, 5 s heartbeat). The PDU wire
// format itself is class (b) design-guide — our transport is web, not UDP
// PDUs, and NO federation claim is made: every sim in this line is still
// local and single-process, and remote drive still runs deterministic
// input lockstep for graded sessions. This module is the sync model for
// what does NOT need lockstep (ambient/spectator mirroring), ready to
// compose — no sim's networking uses it yet, because there is none.
//
// State: { p:[x,y,z], v:[x,y,z], a:[x,y,z], yaw, yawRate } — SI units.
// House kernel rules (charter §8, in spirit): extrapolate() is pure and
// allocation is one small state object per call — a query-time function,
// never a per-entity hot-loop store (hot state belongs in simkit-soa.js).

export const DR_DEFAULTS = Object.freeze({
  posThreshold: 1.0,      // m — DIS position threshold
  yawThreshold: 0.0524,   // rad ≈ 3° — DIS orientation threshold class
  heartbeat: 5.0,         // s — DIS heartbeat
});

/** Extrapolate a state dt seconds forward (constant velocity + acceleration, constant yaw rate). */
export function extrapolate(s, dt) {
  return {
    p: [
      s.p[0] + s.v[0] * dt + 0.5 * s.a[0] * dt * dt,
      s.p[1] + s.v[1] * dt + 0.5 * s.a[1] * dt * dt,
      s.p[2] + s.v[2] * dt + 0.5 * s.a[2] * dt * dt,
    ],
    v: [s.v[0] + s.a[0] * dt, s.v[1] + s.a[1] * dt, s.v[2] + s.a[2] * dt],
    a: [...s.a],
    yaw: s.yaw + s.yawRate * dt,
    yawRate: s.yawRate,
  };
}

function posError(a, b) {
  return Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);
}
function yawError(a, b) {
  let d = Math.abs(a.yaw - b.yaw) % (2 * Math.PI);
  return d > Math.PI ? 2 * Math.PI - d : d;
}

/**
 * Sender side. Feed it the true state every step; it answers whether an
 * update must be sent now — true when the receiver (extrapolating from the
 * last sent state) would be wrong by more than the thresholds, or the
 * heartbeat has elapsed. Call markSent(state, t) when an update goes out.
 */
export class DeadReckoningSender {
  constructor(opts = {}) {
    this.cfg = { ...DR_DEFAULTS, ...opts };
    this.lastSent = null;
    this.lastSentT = -Infinity;
  }
  shouldSend(trueState, t) {
    if (!this.lastSent) return true;
    if (t - this.lastSentT >= this.cfg.heartbeat) return true;
    const predicted = extrapolate(this.lastSent, t - this.lastSentT);
    return posError(predicted, trueState) > this.cfg.posThreshold
      || yawError(predicted, trueState) > this.cfg.yawThreshold;
  }
  markSent(state, t) { this.lastSent = state; this.lastSentT = t; }
}

/** Receiver side: holds the last update and extrapolates to any query time. */
export class DeadReckoningReceiver {
  constructor() { this.state = null; this.t = 0; }
  receive(state, t) { this.state = state; this.t = t; }
  at(t) { return this.state ? extrapolate(this.state, t - this.t) : null; }
}
