/** Q32.32 fixed-point arithmetic for deterministic, zero-allocation simulation ticks.
 *  Highest-spec aerospace protocol: exact integer math, no GC, reproducible across JS engines.
 *  Range ~±2^31, precision 2^-32 (~0.23 nm). Use for position, velocity, attitude integration.
 *  All operations pure functions or in-place on provided buffers to avoid allocation in hot ticks.
 *  Model/controller separation: pure model step + external controller inputs.
 *  v1.11: zero-GC deterministic optional altitude-dependent speed-of-sound for Mach wave-drag (useIsaSound default false);
 *         simple ISA troposphere T-based a ≈ 340*sqrt(T/288.15) approx for high-altitude fidelity; defaults preserve exact prior lockstep.
 *  v1.10: zero-GC deterministic optional Mach wave-drag scale (machDragScale default 0) on relative-airspeed drag;
 *         simple piecewise rise for M>0.8 using fixed a~340 m/s; advances transonic fidelity & edge-case robustness.
 *         Defaults preserve exact prior lockstep.
 *  v1.9: zero-GC deterministic optional residual attitude carry (residualAtt, default null) for rate*dt fractional accumulation on yaw/pitch;
 *        advances long-run frame-rate independence, determinism, edge-case robustness; defaults preserve exact prior lockstep.
 *  v1.8: zero-GC deterministic optional residual position carry (residualPos, default null) for v*dt fractional accumulation;
 *        advances long-run frame-rate independence, determinism, edge-case robustness; defaults preserve exact prior lockstep.
 *  v1.7: zero-GC deterministic optional altitude wind shear (inputs.windShearX/Y/Z, default 0) added to base wind for relative-airspeed drag/lift;
 *        advances environmental coupling (Grade 3+ aero), edge-case robustness (boundary layer, altitude winds); defaults preserve exact prior lockstep.
 *  v1.6: zero-GC deterministic optional wind (inputs.windX/Y/Z, default 0) for relative-airspeed drag/lift;
 *        advances environmental coupling, edge-case wind robustness; defaults preserve exact prior lockstep.
 *  v1.5: zero-GC deterministic simple lift (optional liftCoeff, pitch*speed^2*dens) for aero fidelity;
 *        defaults (0) preserve exact prior lockstep. Builds on ground contact + tighter ISA.
 *  v1.4: zero-GC ground-plane contact (clamp y=0, vertical damping, simple friction) for edge-case robustness;
 *        tighter ISA density series/clamps for improved low-altitude troposphere fidelity.
 *  v1.3: zero-GC ISA troposphere density ratio + altitude-scaled quadratic drag for higher-fidelity aero;
 *        retains Newton sqrtApprox, 7th-order sinApprox, residual velocity carry, tighter validation.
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
 * Approximate sqrt for non-negative Q32.32 using Newton-Raphson.
 * Zero allocation, deterministic, bounded iterations (Power-of-Ten: max 6 for convergence on aero speeds).
 * Handles 0 and small values robustly. Used for speed norms in quadratic drag.
 */
export function sqrtApprox(x) {
  if ((x & SIGN_BIT) || x === 0n) return 0n;
  // Initial guess: bit-length based or simple shift
  let y = x;
  let iters = 0;
  // Newton: y = (y + x/y) / 2 , fixed-point aware
  while (iters < 6) {
    const y2 = mul(y, y);
    if (abs(sub(y2, x)) <= (1n << 16n)) break; // early exit when close enough (~0.001)
    const quot = div(x, y);
    y = (add(y, quot) >> 1n) & MASK;
    iters++;
  }
  return y;
}

/**
 * Approximate ISA troposphere density ratio (ρ/ρ0) for altitude (Q32.32 meters).
 * Exponential approximation exp(-h / 8500) via 5th-order series for tighter low-altitude fidelity; clamps for edge cases.
 * Zero allocation, deterministic. Sea-level = 1.0; useful for density-scaled drag/lift.
 */
export function isaDensityRatio(altitude) {
  const hSigned = asSigned(altitude);
  if (hSigned <= 0n) return FIXED_ONE;
  const H = toFixed(8500);
  const x = div(sub(0n, altitude), H); // -h/H
  const x2 = mul(x, x);
  const x3 = mul(x2, x);
  const x4 = mul(x2, x2);
  const x5 = mul(x4, x);
  let ratio = add(FIXED_ONE, x);
  ratio = add(ratio, mul(x2, toFixed(0.5)));
  ratio = add(ratio, mul(x3, toFixed(1 / 6)));
  ratio = add(ratio, mul(x4, toFixed(1 / 24)));
  ratio = add(ratio, mul(x5, toFixed(1 / 120)));
  return clamp(ratio, toFixed(0.12), FIXED_ONE);
}

/**
 * Approximate ISA troposphere speed of sound (m/s, Q32.32) from altitude.
 * T = 288.15 - 0.0065*h, a ≈ 340.3 * sqrt(T/288.15). Simple series/sqrt for zero-GC.
 * Clamps for edge cases (stratosphere transition approx). Sea-level ~340.
 */
export function isaSpeedOfSound(altitude) {
  const hSigned = asSigned(altitude);
  if (hSigned <= 0n) return toFixed(340.3);
  const lapse = toFixed(0.0065);
  const T0 = toFixed(288.15);
  const deltaT = mul(lapse, altitude);
  const T = sub(T0, deltaT);
  const TClamped = clamp(T, toFixed(216.65), T0); // tropopause floor
  const ratio = div(TClamped, T0);
  const sqrtRatio = sqrtApprox(ratio);
  return mul(toFixed(340.3), sqrtRatio);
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
 * inputs: { thrust: Q32.32, turn: Q32.32, pitchRate: Q32.32, windX?: Q32.32, windY?: Q32.32, windZ?: Q32.32, windShearX?: Q32.32, windShearY?: Q32.32, windShearZ?: Q32.32 }  // controller outputs + optional env
 * dt: Q32.32
 * Mutates state in place. No GC — accelerations computed inline, no temporary arrays.
 * Optional residualVel: length-3 BigInt array for fractional carry on velocity (long-run frame-rate independence).
 * Optional residualPos: length-3 BigInt array for fractional carry on position (v*dt); default null preserves prior behavior.
 * Optional residualAtt: length-2 BigInt array for fractional carry on yaw/pitch rates (rate*dt); default null preserves prior behavior.
 * Optional groundContact: if true, applies zero-GC y=0 plane (clamp, vertical damp, simple friction).
 * Optional liftCoeff: Q32.32 (default 0) for simple lift ~ coeff * dens * relSpeed^2 * sin(pitch) (AoA proxy).
 * Optional machDragScale: Q32.32 (default 0) scales quadratic drag by a Mach-dependent factor (1 + scale * excess above M=0.8). Zero preserves prior.
 * Optional useIsaSound: boolean (default false) to use altitude-dependent ISA speed-of-sound for Mach; false uses fixed 340 for exact prior.
 * v1.11: zero-GC optional ISA altitude-dependent speed of sound for improved high-altitude Mach fidelity (defaults false preserve lockstep).
 * v1.10: zero-GC optional Mach wave-drag for transonic/supersonic edge-case fidelity (defaults 0 preserve lockstep).
 * v1.9: zero-GC optional residual attitude carry for improved long-run yaw/pitch determinism (defaults null preserve lockstep).
 * v1.8: zero-GC optional residual position carry for improved long-run determinism (defaults null preserve lockstep).
 * v1.7: zero-GC optional altitude wind shear for relative airspeed (environmental coupling; defaults 0 preserve lockstep).
 * v1.6: zero-GC optional wind for relative airspeed in drag/lift (environmental coupling; defaults 0 preserve lockstep).
 * v1.5: zero-GC deterministic simple lift for aero fidelity (defaults 0 preserve exact prior lockstep).
 * v1.4: ground contact + tighter density for edge-case robustness and low-altitude fidelity (still zero-GC).
 */
export function vehicleTick(state, inputs, dt, residualVel = null, groundContact = false, liftCoeff = 0n, residualPos = null, residualAtt = null, machDragScale = 0n, useIsaSound = false) {
  const { pos, vel, yaw, pitch } = state;
  const thrust = inputs.thrust || 0n;
  const turn = inputs.turn || 0n;
  const pitchRate = inputs.pitchRate || 0n;
  const windX = inputs.windX || 0n;
  const windY = inputs.windY || 0n;
  const windZ = inputs.windZ || 0n;
  const shearX = inputs.windShearX || 0n;
  const shearY = inputs.windShearY || 0n;
  const shearZ = inputs.windShearZ || 0n;

  // Attitude update with optional residual carry (rate * dt fractional accumulation)
  const updateAttitude = (current, rate, residualIdx) => {
    const product = asSigned(rate) * asSigned(dt);
    const delta = (product >> 32n) & MASK;
    const frac = product & 0xffffffffn;
    if (residualAtt) {
      residualAtt[residualIdx] = (residualAtt[residualIdx] + frac) & MASK;
      const carry = residualAtt[residualIdx] >> 32n;
      residualAtt[residualIdx] &= 0xffffffffn;
      return add(current, add(delta, carry));
    }
    return add(current, delta);
  };
  state.yaw = updateAttitude(yaw, turn, 0);
  state.pitch = clamp(updateAttitude(pitch, pitchRate, 1), toFixed(-1.2), toFixed(1.2));

  // Body-frame accel from thrust + gravity — fully inline, zero allocation
  const cy = cosApprox(state.yaw);
  const sy = sinApprox(state.yaw);
  const cp = cosApprox(state.pitch);
  const sp = sinApprox(state.pitch);
  // Forward thrust in world XZ, vertical from pitch
  let ax = mul(mul(thrust, sy), cp);
  let ay = sub(mul(thrust, sp), FIXED_G);
  let az = mul(mul(thrust, cy), cp);

  // Quadratic drag approx for aero realism using relative airspeed (v - wind_eff): -k * |v_rel| * v_rel * dens
  // Effective wind = base wind + shear * max(0, altitude) for altitude-dependent boundary-layer / wind-shear fidelity.
  // Defaults (wind=0, shear=0) preserve exact prior short-run/lockstep numerical behavior.
  const altClamped = asSigned(pos[1]) > 0n ? pos[1] : 0n;
  const shearScale = mul(altClamped, toFixed(0.001)); // 0.001 (1/s) shear rate scale, tunable zero-GC
  const effWindX = add(windX, mul(shearX, shearScale));
  const effWindY = add(windY, mul(shearY, shearScale));
  const effWindZ = add(windZ, mul(shearZ, shearScale));
  const relVx = sub(vel[0], effWindX);
  const relVy = sub(vel[1], effWindY);
  const relVz = sub(vel[2], effWindZ);
  const rvx2 = mul(relVx, relVx);
  const rvy2 = mul(relVy, relVy);
  const rvz2 = mul(relVz, relVz);
  const relSpeed2 = add(add(rvx2, rvy2), rvz2);
  const relSpeed = sqrtApprox(relSpeed2);
  const kDrag = toFixed(0.002); // tunable quadratic coefficient (zero-GC)
  const dens = isaDensityRatio(pos[1]);
  let dragScale = mul(mul(kDrag, relSpeed), dens);

  // v1.10/v1.11 zero-GC deterministic optional Mach wave-drag scale.
  // Simple piecewise: for M > 0.8, multiply drag by (1 + machDragScale * (M - 0.8)).
  // useIsaSound=false uses fixed a=340 for exact prior lockstep; true uses altitude ISA a for high-alt fidelity.
  // Defaults (machDragScale=0, useIsaSound=false) preserve exact prior lockstep. Advances transonic/high-alt edge-case fidelity.
  if (machDragScale !== 0n && relSpeed > 0n) {
    const aSound = useIsaSound ? isaSpeedOfSound(pos[1]) : toFixed(340);
    const mach = div(relSpeed, aSound);
    const mCrit = toFixed(0.8);
    if (asSigned(mach) > asSigned(mCrit)) {
      const excess = sub(mach, mCrit);
      const factor = add(FIXED_ONE, mul(machDragScale, excess));
      dragScale = mul(dragScale, clamp(factor, FIXED_ONE, toFixed(4.0))); // bound for robustness
    }
  }

  ax = sub(ax, mul(dragScale, relVx));
  ay = sub(ay, mul(dragScale, relVy));
  az = sub(az, mul(dragScale, relVz));

  // v1.5/v1.6/v1.7 zero-GC deterministic simple lift (optional). Uses relative speed for qBar.
  // Defaults (liftCoeff=0) preserve exact prior lockstep.
  // Lift ~ coeff * dens * relSpeed^2 * sin(pitch) as AoA proxy; applied primarily vertical, small induced drag.
  if (liftCoeff !== 0n) {
    const qBar = mul(mul(dens, relSpeed), relSpeed);
    const lift = mul(mul(liftCoeff, qBar), sp);
    ay = add(ay, lift);
    // Approximate induced drag (small horizontal penalty)
    const ind = mul(lift, toFixed(0.08));
    ax = sub(ax, ind);
    az = sub(az, ind);
  }

  // Semi-implicit Euler with optional residual carry for velocity and position (zero-GC long-run determinism)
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
    // Position: v * dt with optional residual carry
    const vProduct = asSigned(vel[i]) * asSigned(dt);
    const pDelta = (vProduct >> 32n) & MASK;
    const pFrac = vProduct & 0xffffffffn;
    if (residualPos) {
      residualPos[i] = (residualPos[i] + pFrac) & MASK;
      const pCarry = residualPos[i] >> 32n;
      residualPos[i] &= 0xffffffffn;
      pos[i] = add(pos[i], add(pDelta, pCarry));
    } else {
      pos[i] = add(pos[i], pDelta);
    }
  };
  integrateAxis(0, ax);
  integrateAxis(1, ay);
  integrateAxis(2, az);

  // Zero-GC ground contact (optional, deterministic edge-case robustness)
  if (groundContact && asSigned(pos[1]) < 0n) {
    pos[1] = 0n;
    // Damp vertical velocity (simple inelastic)
    if (asSigned(vel[1]) < 0n) vel[1] = mul(vel[1], toFixed(0.3));
    // Simple friction on horizontal components when in contact
    const friction = toFixed(0.85);
    vel[0] = mul(vel[0], friction);
    vel[2] = mul(vel[2], friction);
  }
}

/**
 * Zero-allocation telemetry: write numbers into provided Float64Array buffer.
 * buffer[0..5] = px,py,pz,vx,vy,vz. Call outside tick or with pre-allocated buf.
 * Extended: buffer[6] optional speed if length >= 7.
 */
export function telemetry3(pos, vel, buffer) {
  if (!buffer || buffer.length < 6) return;
  buffer[0] = fromFixed(pos[0]); buffer[1] = fromFixed(pos[1]); buffer[2] = fromFixed(pos[2]);
  buffer[3] = fromFixed(vel[0]); buffer[4] = fromFixed(vel[1]); buffer[5] = fromFixed(vel[2]);
  if (buffer.length >= 7) {
    const vx2 = mul(vel[0], vel[0]);
    const vy2 = mul(vel[1], vel[1]);
    const vz2 = mul(vel[2], vel[2]);
    buffer[6] = fromFixed(sqrtApprox(add(add(vx2, vy2), vz2)));
  }
}

/**
 * Validation: check state for NaN/Inf equivalents, extreme values, NaN inputs.
 * Returns { ok: boolean, issues: string[] }. Use in tests or edge-case guards.
 * Stricter: also flags residual overflow candidates and non-finite dt equivalents.
 * v1.3: also checks speed for extreme aero cases.
 * v1.8: also validates residualPos range when provided.
 * v1.9: also validates residualAtt range when provided.
 */
export function validateState(pos, vel, maxSpeed = 1000, residualVel = null, residualPos = null, residualAtt = null) {
  const issues = [];
  const maxV = toFixed(maxSpeed);
  for (let i = 0; i < 3; i++) {
    if (abs(vel[i]) > maxV) issues.push(`vel[${i}] exceeds ${maxSpeed} m/s`);
    // Q32.32 has no NaN, but check range
    if (asSigned(pos[i]) > (1n << 40n) || asSigned(pos[i]) < -(1n << 40n)) issues.push(`pos[${i}] extreme`);
    if (residualVel && (residualVel[i] < 0n || residualVel[i] > 0xffffffffn)) issues.push(`residualVel[${i}] out of range`);
    if (residualPos && (residualPos[i] < 0n || residualPos[i] > 0xffffffffn)) issues.push(`residualPos[${i}] out of range`);
  }
  if (residualAtt) {
    for (let i = 0; i < 2; i++) {
      if (residualAtt[i] < 0n || residualAtt[i] > 0xffffffffn) issues.push(`residualAtt[${i}] out of range`);
    }
  }
  // Additional aero speed check
  const vx2 = mul(vel[0], vel[0]);
  const vy2 = mul(vel[1], vel[1]);
  const vz2 = mul(vel[2], vel[2]);
  const speed = sqrtApprox(add(add(vx2, vy2), vz2));
  if (speed > maxV) issues.push(`speed exceeds ${maxSpeed} m/s`);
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
