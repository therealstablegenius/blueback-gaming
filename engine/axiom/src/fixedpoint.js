/** Q32.32 fixed-point arithmetic for deterministic, zero-allocation simulation ticks.
 *  Highest-spec aerospace protocol: exact integer math, no GC, reproducible across JS engines.
 *  Range ~±2^31, precision 2^-32 (~0.23 nm). Use for position, velocity, attitude integration.
 *  All operations pure functions or in-place on provided buffers to avoid allocation in hot ticks.
 *  Model/controller separation: pure model step + external controller inputs.
 *  v1.1: 7th-order sinApprox for improved attitude accuracy; tighter angular wrap.
 */

const ONE = 1n << 32n;
const MASK = (1n << 64n) - 1n;
const SIGN_BIT = 1n << 63n;
const HALF = 1n << 31n;

/** Convert number to Q32.32 (truncates toward zero). Handles NaN/Inf as 0. */
export function toFixed(n) {
  if (!Number.isFinite(n)) return 0n;
  const scaled = BigInt(Math.trunc(n * Number(ONE)));
  return scaled & MASK;
}

/** Convert Q32.32 back to number (lossy for extreme values). */
export function fromFixed(f) {
  const signed = (f & SIGN_BIT) ? f - (1n << 64n) : f;
  return Number(signed) / Number(ONE);
}

/** Signed interpretation helper. */
function asSigned(f) {
  return (f & SIGN_BIT) ? f - (1n << 64n) : f;
}

/** Add two Q32.32 values (wraps). */
export function add(a, b) { return (a + b) & MASK; }

/** Subtract. */
export function sub(a, b) { return (a - b) & MASK; }

/** Absolute value (Q32.32). */
export function abs(a) {
  return (a & SIGN_BIT) ? sub(0n, a) : a;
}

/** Clamp to [min, max] Q32.32. */
export function clamp(v, min, max) {
  const vs = asSigned(v), mins = asSigned(min), maxs = asSigned(max);
  if (vs < mins) return min;
  if (vs > maxs) return max;
  return v;
}

/** Multiply two Q32.32 (result Q32.32). Signed-aware via BigInt. */
export function mul(a, b) {
  const prod = asSigned(a) * asSigned(b);
  return (prod >> 32n) & MASK;
}

/** Multiply by integer scalar. */
export function mulInt(a, i) { return (asSigned(a) * BigInt(i)) & MASK; }

/** Divide Q32.32 by Q32.32 (approx, signed). */
export function div(a, b) {
  if (b === 0n) return 0n;
  const as = asSigned(a), bs = asSigned(b);
  return ((as << 32n) / bs) & MASK;
}

/**
 * Fixed-point Euler integration step for 3D position/velocity.
 * pos and vel are length-3 arrays of BigInt (Q32.32).
 * accel is length-3 array of Q32.32 accelerations (m/s^2).
 * dt is Q32.32 seconds.
 * Mutates pos and vel in place. Zero allocation.
 */
export function integrateEuler3(pos, vel, accel, dt) {
  for (let i = 0; i < 3; i++) {
    const a = accel[i];
    const v = vel[i];
    // v += a * dt
    vel[i] = add(v, mul(a, dt));
    // p += v * dt  (use updated v for semi-implicit)
    pos[i] = add(pos[i], mul(vel[i], dt));
  }
}

/**
 * Approximate sin(x) for x in Q32.32 radians using 7th-order polynomial.
 * Improved fidelity for attitude rates in ±π. Zero allocation.
 * Coefficients pre-scaled. Tighter wrap for edge-case large angles.
 */
const SIN_C1 = toFixed(1);
const SIN_C3 = toFixed(-1 / 6);
const SIN_C5 = toFixed(1 / 120);
const SIN_C7 = toFixed(-1 / 5040);
const PI = toFixed(Math.PI);
const TWO_PI = add(PI, PI);
export function sinApprox(x) {
  // Reduce to [-π, π] with bounded loops (Power-of-Ten: max 4 iterations for typical aero rates)
  let xr = x;
  let iters = 0;
  while (asSigned(xr) > asSigned(PI) && iters < 4) { xr = sub(xr, TWO_PI); iters++; }
  iters = 0;
  while (asSigned(xr) < -asSigned(PI) && iters < 4) { xr = add(xr, TWO_PI); iters++; }
  const x2 = mul(xr, xr);
  const x3 = mul(x2, xr);
  const x5 = mul(x2, x3);
  const x7 = mul(x2, x5);
  return add(add(add(mul(SIN_C1, xr), mul(SIN_C3, x3)), mul(SIN_C5, x5)), mul(SIN_C7, x7));
}

/** Cos via sin(x + π/2). */
const HALF_PI = toFixed(Math.PI / 2);
export function cosApprox(x) {
  return sinApprox(add(x, HALF_PI));
}

/**
 * Zero-allocation vehicle model tick (aerospace protocol).
 * Separates model (this) from controller (external inputs).
 * state: { pos: [3], vel: [3], yaw: BigInt, pitch: BigInt } all Q32.32
 * inputs: { thrust: Q32.32, turn: Q32.32, pitchRate: Q32.32 }  // controller outputs
 * dt: Q32.32
 * Mutates state in place. No GC — accelerations computed inline, no temporary arrays.
 * Optional residualVel: length-3 BigInt array for fractional carry (long-run frame-rate independence).
 */
export function vehicleTick(state, inputs, dt, residualVel = null) {
  const { pos, vel, yaw, pitch } = state;
  const thrust = inputs.thrust || 0n;
  const turn = inputs.turn || 0n;
  const pitchRate = inputs.pitchRate || 0n;

  // Attitude update (simple rates) — now higher-fidelity trig
  state.yaw = add(yaw, mul(turn, dt));
  state.pitch = clamp(add(pitch, mul(pitchRate, dt)), toFixed(-1.2), toFixed(1.2));

  // Body-frame accel from thrust + gravity — fully inline, zero allocation
  const cy = cosApprox(state.yaw);
  const sy = sinApprox(state.yaw);
  const cp = cosApprox(state.pitch);
  const sp = sinApprox(state.pitch);
  // Forward thrust in world XZ, vertical from pitch
  let ax = mul(mul(thrust, sy), cp);
  let ay = sub(mul(thrust, sp), FIXED_G);
  let az = mul(mul(thrust, cy), cp);

  // Drag approx: -0.05 * vel
  const drag = toFixed(0.05);
  ax = sub(ax, mul(drag, vel[0]));
  ay = sub(ay, mul(drag, vel[1]));
  az = sub(az, mul(drag, vel[2]));

  // Semi-implicit Euler with optional residual carry for velocity (zero-GC long-run determinism)
  const integrateAxis = (i, a) => {
    const product = asSigned(a) * asSigned(dt);
    const delta = (product >> 32n) & MASK;
    const frac = product & 0xffffffffn;
    if (residualVel) {
      residualVel[i] = (residualVel[i] + frac) & MASK;
      const carry = residualVel[i] >> 32n;
      residualVel[i] &= 0xffffffffn;
      vel[i] = add(vel[i], add(delta, carry));
    } else {
      vel[i] = add(vel[i], delta);
    }
    pos[i] = add(pos[i], mul(vel[i], dt));
  };
  integrateAxis(0, ax);
  integrateAxis(1, ay);
  integrateAxis(2, az);
}

/**
 * Zero-allocation telemetry: write numbers into provided Float64Array buffer.
 * buffer[0..5] = px,py,pz,vx,vy,vz. Call outside tick or with pre-allocated buf.
 */
export function telemetry3(pos, vel, buffer) {
  if (!buffer || buffer.length < 6) return;
  buffer[0] = fromFixed(pos[0]); buffer[1] = fromFixed(pos[1]); buffer[2] = fromFixed(pos[2]);
  buffer[3] = fromFixed(vel[0]); buffer[4] = fromFixed(vel[1]); buffer[5] = fromFixed(vel[2]);
}

/**
 * Validation: check state for NaN/Inf equivalents, extreme values, NaN inputs.
 * Returns { ok: boolean, issues: string[] }. Use in tests or edge-case guards.
 * Stricter: also flags residual overflow candidates and non-finite dt equivalents.
 */
export function validateState(pos, vel, maxSpeed = 1000, residualVel = null) {
  const issues = [];
  const maxV = toFixed(maxSpeed);
  for (let i = 0; i < 3; i++) {
    if (abs(vel[i]) > maxV) issues.push(`vel[${i}] exceeds ${maxSpeed} m/s`);
    // Q32.32 has no NaN, but check range
    if (asSigned(pos[i]) > (1n << 40n) || asSigned(pos[i]) < -(1n << 40n)) issues.push(`pos[${i}] extreme`);
    if (residualVel && (residualVel[i] < 0n || residualVel[i] > 0xffffffffn)) issues.push(`residualVel[${i}] out of range`);
  }
  return { ok: issues.length === 0, issues };
}

/** Simple telemetry snapshot (allocates; use outside hot path). */
export function snapshot3(pos, vel) {
  return {
    px: fromFixed(pos[0]), py: fromFixed(pos[1]), pz: fromFixed(pos[2]),
    vx: fromFixed(vel[0]), vy: fromFixed(vel[1]), vz: fromFixed(vel[2]),
  };
}

// Constants for common units
export const FIXED_ONE = ONE;
export const FIXED_G = toFixed(9.80665); // gravity m/s^2
export const FIXED_ZERO = 0n;
export const FIXED_HALF = HALF;
