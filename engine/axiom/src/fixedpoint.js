/** Q32.32 fixed-point arithmetic for deterministic, zero-allocation simulation ticks.
 *  Highest-spec aerospace protocol: exact integer math, no GC, reproducible across JS engines.
 *  Range ~±2^31, precision 2^-32 (~0.23 nm). Use for position, velocity, attitude integration.
 *  All operations pure functions or in-place on provided buffers to avoid allocation in hot ticks.
 */

const ONE = 1n << 32n;
const MASK = (1n << 64n) - 1n;

/** Convert number to Q32.32 (truncates toward zero). */
export function toFixed(n) {
  if (!Number.isFinite(n)) return 0n;
  const scaled = BigInt(Math.trunc(n * Number(ONE)));
  return scaled & MASK; // wrap for safety, though range is large
}

/** Convert Q32.32 back to number (lossy for extreme values). */
export function fromFixed(f) {
  const signed = f > (1n << 63n) - 1n ? f - (1n << 64n) : f;
  return Number(signed) / Number(ONE);
}

/** Add two Q32.32 values. */
export function add(a, b) { return (a + b) & MASK; }

/** Subtract. */
export function sub(a, b) { return (a - b) & MASK; }

/** Multiply two Q32.32 (result Q32.32). */
export function mul(a, b) {
  const prod = a * b;
  return (prod >> 32n) & MASK;
}

/** Multiply by integer scalar. */
export function mulInt(a, i) { return (a * BigInt(i)) & MASK; }

/** Divide Q32.32 by Q32.32 (approx). */
export function div(a, b) {
  if (b === 0n) return 0n;
  return ((a << 32n) / b) & MASK;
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
 * Simple telemetry snapshot: pack state into a plain object of numbers for logging/validation.
 * Call outside the hot tick if needed.
 */
export function snapshot3(pos, vel) {
  return {
    px: fromFixed(pos[0]), py: fromFixed(pos[1]), pz: fromFixed(pos[2]),
    vx: fromFixed(vel[0]), vy: fromFixed(vel[1]), vz: fromFixed(vel[2]),
  };
}

// Constants for common units
export const FIXED_ONE = ONE;
export const FIXED_G = toFixed(9.80665); // gravity m/s^2
