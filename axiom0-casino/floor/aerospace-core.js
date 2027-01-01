/** 
 * ============================================================================
 * BLUEBACK GAMING — HYPER-AEROSPACE SIMULATION KERNEL (v6.25) · Howard Rice
 * ============================================================================
 * Architecture Standards:
 *  - NASA Power-of-Ten Flight Software Rules (zero dynamic allocation in step,
 *    strictly bounded loops, deterministic execution)
 *  - Hybrid Precision: Q32.32 BigInt fixed-point authoritative network/ledger
 *    state + Float64Array double-precision RK4 6-DOF solver
 *  - Geodesy: WGS-84 Ellipsoid -> ECEF -> Local Tangent Plane (ENU)
 *  - Aerodynamics: 1976 US Standard Atmosphere (ISA) + Mach wave drag + deterministic ENU wind + altitude wind shear + vertical multi-band gust + lift + explicit densityRatio
 *  - Guidance, Navigation & Control (GNC): Closed-Loop Attitude & Waypoint PID
 *  - Accurate local ENU Earth-rate Coriolis + altitude-dependent gravity (zero-alloc)
 *  - Residual fractional carry on fixed-point latch for long-run determinism
 *  - v4.5-v6.3: prior zero-GC deterministic aero, moments, damping, gust, fuel burn, variable inertia, CG shift, attitude-aware forces, quaternion renormalization (see history)
 *  - v6.4: Zero-GC residual fractional carry on FixedQ32 latch (residualFixed accumulates sub-LSB error for long-run determinism);
 *          zero-allocation local ENU Coriolis acceleration (-2ω×v) using GeodesyFrame.computeLocalOmega in RK4 derivative.
 *          Defaults (zero residual, origin omega) preserve short-run/lockstep numerical behavior; improves edge-case robustness & 6DOF fidelity for extended simulations without allocation.
 *          externalForceBodyFrame default false preserves bit-compatible ENU lockstep.
 *  - v6.13: Zero-GC deterministic ground effect: optional groundEffect (default 0) scales CL by 1 + groundEffect * exp(-h / (0.3 * refSpan))
 *           when altitude above ground < refSpan. Applied in aero force block. Defaults preserve exact prior numerical behavior.
 *  - v6.14: Zero-GC deterministic relative airspeed: subtract ENU wind + altitude-proportional shear + tick-locked multi-band gust
 *           from inertial velocity before qBar/Cd/Cl/drag/lift. Defaults (zero wind/shear/gust) preserve exact prior lockstep.
 *           Advances aero fidelity under wind/turbulence while keeping zero-GC, determinism, and model/controller separation.
 *  - v6.15: Zero-GC deterministic induced drag (CDi = kInd * CL^2) + optional Prandtl-Glauert compressibility on CL (subsonic).
 *           Applied after base CL (incl. ground effect). Defaults (kInd=0, no compress) preserve exact prior lockstep/short-run.
 *           Advances highest-spec protocol (induced drag fidelity, compressibility, zero-GC, determinism, edge-case robustness).
 *  - v6.16: Zero-GC deterministic lift force perpendicular to relative airspeed (Gram-Schmidt of world-up orthogonal to V_rel).
 *           When CL/cla/cl0/groundEffect/kInd are zero, identical to prior. Improves non-level and high-alpha fidelity.
 *           Defaults preserve exact prior short-run/lockstep numerical behavior.
 *  - v6.17: Zero-GC deterministic aerodynamic moments (roll/pitch/yaw from alpha/beta + rate damping).
 *           Relative air velocity rotated to body frame via quaternion conjugate (inline, zero-alloc).
 *           Moments added to torque evaluation in derivative (no state mutation). Defaults (moment coeffs=0)
 *           preserve exact prior short-run/lockstep numerical behavior. Advances 6DOF attitude fidelity,
 *           edge-case robustness, zero-GC, model/controller separation.
 *  - v6.18: Zero-GC deterministic sideforce from sideslip (cyBeta * betaB in body frame, rotated to ENU)
 *           + proper body-to-ENU rotation of externalForce when externalForceBodyFrame=true.
 *           Defaults (cyBeta=0, externalForceBodyFrame=false) preserve exact prior short-run/lockstep.
 *           Advances lateral aero fidelity, actuator body-frame support, zero-GC, determinism,
 *           edge-case robustness, model/controller separation.
 *  - v6.19: Zero-GC deterministic mass-dependent inertia scaling (invInertia *= refMass/mass) and
 *           optional CG-shift moment arm (cgOffset = cgShiftPerMass * (refMass - mass) along body-x).
 *           Aero/external forces produce additional body moments via r × F (zero-alloc). Defaults
 *           (cgShiftPerMass=0, mass=refMass) preserve exact prior short-run/lockstep numerical behavior.
 *           Advances variable-mass 6DOF fidelity, fuel-burn realism, edge-case robustness, zero-GC, model/controller separation.
 *  - v6.20: Zero-GC deterministic stall CL clamp (optional clMax > 0) + post-stall drag increment (stallDrag * excess alpha).
 *           Applied after base CL computation (incl. ground effect/compress). Defaults (clMax=0, stallDrag=0)
 *           preserve exact prior short-run/lockstep. Advances high-alpha edge-case robustness, stall fidelity,
 *           zero-GC, determinism, model/controller separation.
 *  - v6.21: Zero-GC deterministic landing-gear ground reaction (optional). When gearEnabled and altitude
 *           below gearContactAlt, apply vertical spring-damper force (gearStiffness, gearDamping) +
 *           optional lateral friction (gearFriction) opposing horizontal velocity. Defaults
 *           (gearEnabled=false) preserve exact prior short-run/lockstep. Advances touchdown/runway
 *           edge-case robustness, ground-handling fidelity, zero-GC, determinism, model/controller separation.
 *  - v6.22: Zero-GC deterministic flap/spoiler control surfaces (optional flapDeflection 0..1).
 *           Adds clFlap * flapDeflection to CL and cdFlap * flapDeflection^2 to base CD.
 *           Applied in aero block after base CL. Defaults (flapDeflection=0, clFlap=0, cdFlap=0)
 *           preserve exact prior short-run/lockstep. Advances control-surface fidelity,
 *           high-lift/landing configuration, zero-GC, determinism, model/controller separation.
 *  - v6.23: Zero-GC deterministic density-ratio thrust scaling (optional thrustDensityScale 0..1).
 *           Scales externalForce (and thus net force) by (1-s + s * densityRatio) for air-breathing
 *           engine fidelity at altitude. Defaults (thrustDensityScale=0) preserve exact prior short-run/lockstep.
 *           Advances high-altitude performance, variable-density edge-case robustness, zero-GC, determinism,
 *           model/controller separation.
 *  - v6.24: Zero-GC deterministic primary control surfaces (optional elevator/aileron/rudder deflections).
 *           Adds cmElevator * elevatorDeflection to pitch moment, clAileron * aileronDeflection to roll,
 *           cnRudder * rudderDeflection to yaw (body frame). Defaults (all 0) preserve exact prior short-run/lockstep.
 *           Advances control-surface GNC fidelity, high-alpha/edge-case robustness, zero-GC, determinism,
 *           model/controller separation.
 *  - v6.25: Zero-GC deterministic thrust vectoring (optional thrustVecPitch/thrustVecYaw radians).
 *           When externalForceBodyFrame, rotates externalForce by nozzle pitch/yaw (small-angle exact sin/cos)
 *           before body-to-ENU transform. Optional thrustVecMomentArm produces body moments from offset thrust line.
 *           Defaults (all 0) preserve exact prior short-run/lockstep. Advances vectored-thrust GNC, high-alpha/low-speed
 *           control authority, STOVL edge-case robustness, zero-GC, determinism, model/controller separation.
 *  - v6.26: Restored command inputs dropped in the v6.13–v6.25 rewrites (the design verified in the
 *           Azure-validation restore, 2b258fd8): autopilotEngaged + a per-step GNC step, manual
 *           command force/torque (this.force / this.torque) combined with externalForce, and the
 *           ground datum clamp (groundHeight, default 0). this.force / this.torque are pure
 *           inputs again — the kernel never overwrites them; step() snapshots the step's command
 *           into preallocated scratch, and the total force / aero torque the solver computes are
 *           published on the new totalForce / totalTorque arrays instead. (v6.25 wrote the totals
 *           into the input arrays, which is why no consumer could safely command the kernel:
 *           a stale total would feed back as next-step input.) Defaults (autopilot off, zero
 *           command, datum 0) preserve exact prior lockstep for the externalForce consumers
 *           (jet, paramotor, KC-3D, Truth Ave), which never set a command.
 * ============================================================================
 */

export const WGS84 = Object.freeze({
  A: 6378137.0,
  F: 1.0 / 298.257223563,
  E2: 0.0066943799901413165,
  GM: 3.986004418e14,
  OMEGA: 7.292115e-5,
});

export const ISA = Object.freeze({
  G0: 9.80665,
  R: 287.05287,
  GAMMA: 1.4,
  T0: 288.15,
  P0: 101325.0,
  RHO0: 1.225,
  LAPSE: 0.0065,
});

export class FixedQ32 {
  static SHIFT = 32n;
  static ONE = 1n << 32n;
  static MASK = 0xffffffffffffffffn;

  static fromFloat(val) {
    if (!Number.isFinite(val)) return 0n;
    return BigInt(Math.round(val * 4294967296.0)) & this.MASK;
  }

  static toFloat(q) {
    const signed = (q & (1n << 63n)) ? q - (1n << 64n) : q;
    return Number(signed) / 4294967296.0;
  }

  static mul(a, b) {
    return (a * b) >> 32n;
  }

  static div(a, b) {
    if (b === 0n) return 0n;
    return (a << 32n) / b;
  }
}

export class GeodesyFrame {
  constructor(originLatDeg = 39.0997, originLonDeg = -94.5786, originAltM = 270.0) {
    this.originECEF = new Float64Array(3);
    this.enuMatrix = new Float64Array(9);
    this._scratch = new Float64Array(3);
    this.setOrigin(originLatDeg, originLonDeg, originAltM);
  }

  setOrigin(latDeg, lonDeg, altM) {
    const lat = (latDeg * Math.PI) / 180.0;
    const lon = (lonDeg * Math.PI) / 180.0;
    this.geodeticToECEF(latDeg, lonDeg, altM, this.originECEF);

    const sLat = Math.sin(lat), cLat = Math.cos(lat);
    const sLon = Math.sin(lon), cLon = Math.cos(lon);

    this.enuMatrix[0] = -sLon;
    this.enuMatrix[1] = cLon;
    this.enuMatrix[2] = 0.0;
    this.enuMatrix[3] = -sLat * cLon;
    this.enuMatrix[4] = -sLat * sLon;
    this.enuMatrix[5] = cLat;
    this.enuMatrix[6] = cLat * cLon;
    this.enuMatrix[7] = cLat * sLon;
    this.enuMatrix[8] = sLat;
  }

  geodeticToECEF(latDeg, lonDeg, altM, outVec3) {
    const lat = (latDeg * Math.PI) / 180.0;
    const lon = (lonDeg * Math.PI) / 180.0;
    const sLat = Math.sin(lat), cLat = Math.cos(lat);
    const sLon = Math.sin(lon), cLon = Math.cos(lon);
    const N = WGS84.A / Math.sqrt(1.0 - WGS84.E2 * sLat * sLat);
    outVec3[0] = (N + altM) * cLat * cLon;
    outVec3[1] = (N + altM) * cLat * sLon;
    outVec3[2] = (N * (1.0 - WGS84.E2) + altM) * sLat;
  }

  geodeticToLocalENU(latDeg, lonDeg, altM, outENU) {
    this.geodeticToECEF(latDeg, lonDeg, altM, this._scratch);
    const dx = this._scratch[0] - this.originECEF[0];
    const dy = this._scratch[1] - this.originECEF[1];
    const dz = this._scratch[2] - this.originECEF[2];
    const m = this.enuMatrix;
    outENU[0] = m[0] * dx + m[1] * dy + m[2] * dz;
    outENU[1] = m[6] * dx + m[7] * dy + m[8] * dz;
    outENU[2] = -(m[3] * dx + m[4] * dy + m[5] * dz);
  }

  computeLocalOmega(outOmega) {
    const lat = Math.asin(this.enuMatrix[8]);
    const sLat = Math.sin(lat), cLat = Math.cos(lat);
    outOmega[0] = 0.0;
    outOmega[1] = WGS84.OMEGA * cLat;
    outOmega[2] = WGS84.OMEGA * sLat;
  }
}

export class AtmosphereAeroSolver {
  constructor() {
    this.env = new Float64Array(4);
  }

  sampleAtmosphere(altM) {
    let h = Number.isFinite(altM) ? altM : 0.0;
    h = Math.max(0.0, Math.min(h, 47000.0));
    let T, P;
    if (h <= 11000.0) {
      T = ISA.T0 - ISA.LAPSE * h;
      P = ISA.P0 * Math.pow(T / ISA.T0, ISA.G0 / (ISA.LAPSE * ISA.R));
    } else if (h <= 20000.0) {
      T = 216.65;
      const p11 = 22632.1;
      P = p11 * Math.exp((-ISA.G0 * (h - 11000.0)) / (ISA.R * T));
    } else {
      T = 216.65 + 0.001 * (h - 20000.0);
      const p20 = 5474.89;
      P = p20 * Math.pow(T / 216.65, -ISA.G0 / (0.001 * ISA.R));
    }
    if (!Number.isFinite(T) || T <= 0) T = ISA.T0;
    if (!Number.isFinite(P) || P <= 0) P = ISA.P0;
    const rho = P / (ISA.R * T);
    const a = Math.sqrt(ISA.GAMMA * ISA.R * T);
    this.env[0] = T;
    this.env[1] = P;
    this.env[2] = Math.max(1e-6, rho);
    this.env[3] = Math.max(1.0, a);
    return this.env;
  }

  densityRatio(altM) {
    const env = this.sampleAtmosphere(altM);
    return env[2] / ISA.RHO0;
  }

  computeDragCoefficient(cd0, mach) {
    const m = Math.max(0, Math.min(mach, 10));
    if (m < 0.8) {
      return cd0 / Math.sqrt(Math.max(0.15, 1.0 - m * m));
    } else if (m <= 1.2) {
      const t = (m - 0.8) / 0.4;
      return cd0 * (1.66 + 2.4 * t * t);
    }
    return cd0 * (1.2 + 2.2 / Math.sqrt(m * m - 0.6));
  }
}

export class AerospaceGNC {
  constructor() {
    this.kpAtt = 14.0;
    this.kdAtt = 4.2;
    this.targetPos = new Float64Array(3);
    this.targetQuat = new Float64Array([1.0, 0.0, 0.0, 0.0]);
    this.cmdForce = new Float64Array(3);
    this.cmdTorque = new Float64Array(3);
  }

  setTargetWaypoint(x, y, z) {
    this.targetPos[0] = x;
    this.targetPos[1] = y;
    this.targetPos[2] = z;
  }

  computeGuidance(state, mass, maxThrust) {
    const ex = this.targetPos[0] - state[0];
    const ey = this.targetPos[1] - state[1];
    const ez = this.targetPos[2] - state[2];
    const evx = -state[3];
    const evy = -state[4];
    const evz = -state[5];
    let fx = mass * (1.8 * ex + 2.4 * evx);
    let fy = mass * (2.2 * ey + 2.8 * evy + ISA.G0);
    let fz = mass * (1.8 * ez + 2.4 * evz);
    const mag = Math.hypot(fx, fy, fz);
    if (mag > maxThrust && mag > 1e-6) {
      const scale = maxThrust / mag;
      fx *= scale;
      fy *= scale;
      fz *= scale;
    }
    this.cmdForce[0] = fx;
    this.cmdForce[1] = fy;
    this.cmdForce[2] = fz;
    const qw = state[6], qx = state[7], qy = state[8], qz = state[9];
    const tw = this.targetQuat[0], tx = this.targetQuat[1], ty = this.targetQuat[2], tz = this.targetQuat[3];
    const eqx = -tw * qx + tx * qw - ty * qz + tz * qy;
    const eqy = -tw * qy + tx * qz + ty * qw - tz * qx;
    const eqz = -tw * qz - tx * qy + ty * qx + tz * qw;
    this.cmdTorque[0] = this.kpAtt * eqx - this.kdAtt * state[10];
    this.cmdTorque[1] = this.kpAtt * eqy - this.kdAtt * state[11];
    this.cmdTorque[2] = this.kpAtt * eqz - this.kdAtt * state[12];
  }
}

export class HyperAerospaceCore {
  constructor(dt = 1.0 / 120.0) {
    this.dt = dt;
    this.simTime = 0.0;
    this.tickCount = 0n;
    this.state = new Float64Array(13);
    this.state[6] = 1.0;
    this.fixedState = new BigInt64Array(13);
    this.residualFixed = new BigInt64Array(13);
    this._k1 = new Float64Array(13);
    this._k2 = new Float64Array(13);
    this._k3 = new Float64Array(13);
    this._k4 = new Float64Array(13);
    this._tmp = new Float64Array(13);
    this.force = new Float64Array(3); // manual command force (ENU, N): a pure input, set before step(); the kernel never overwrites it
    this.autopilotEngaged = false; // v6.26 restored: when true, step() runs the GNC step and flies gnc.cmdForce/cmdTorque instead of the manual command
    this.groundHeight = 0.0; // v6.26 restored: ground datum (state[1] units); step() clamps altitude to it and zeroes a downward vertical velocity there
    this._cmdForce = new Float64Array(3); // per-step command snapshot (zero-GC scratch, never an input surface)
    this._cmdTorque = new Float64Array(3);
    this.totalForce = new Float64Array(3); // v6.26: the solver's total force (ENU, N), published here instead of overwriting the force input
    this.totalTorque = new Float64Array(3); // v6.26: the solver's aero/CG torque (N·m), published here instead of overwriting the torque input
    this.telemetry = new Float64Array(6); // v5.x compatibility surface, updated at the end of step(): [0] altitude MSL, [1] speed, [2] Mach, [3] qBar, [4] vertical accel in g, [5] deterministic state hash. Paramotor, jet and KC-3D flight consumers read telemetry[5] — the v6 rewrite dropped this array and every one of them threw on its first airborne step.
    this.torque = new Float64Array(3); // manual command torque (N·m): a pure input, set before step(); the kernel never overwrites it
    this.externalForce = new Float64Array(3);
    this.externalForceBodyFrame = false;
    this.wind = new Float64Array(3);
    this.windShear = new Float64Array(3);
    this.gustAmp = 0.0;
    this.gustAmpLat = 0.0;
    this.gustOmega = 0.0;
    this.mass = 2400.0;
    this.refMass = 2400.0;
    this.fuelBurnRate = 0.0;
    this.cgShiftPerMass = 0.0;
    this.minMass = 200.0;
    this.refArea = 14.5;
    this.cd0 = 0.028;
    this.cl0 = 0.0;
    this.cla = 0.0;
    this.aspectRatio = 8.0;
    this.oswaldE = 0.8;
    this.kInd = 0.0;
    this.cyBeta = 0.0;
    this.cmAlpha = 0.0;
    this.cnBeta = 0.0;
    this.clBeta = 0.0;
    this.clP = 0.0;
    this.cmQ = 0.0;
    this.cnR = 0.0;
    this.refChord = 2.4;
    this.refSpan = 12.0;
    this.groundEffect = 0.0;
    this.compressibility = false; // v6.15 optional Prandtl-Glauert
    this.clMax = 0.0; // v6.20 optional stall CL limit (0 = unlimited, preserves prior)
    this.stallDrag = 0.0; // v6.20 post-stall drag scale on excess |CL| or alpha
    this.gearEnabled = false; // v6.21 optional landing gear (false preserves prior lockstep)
    this.gearContactAlt = 0.5; // meters AGL where contact begins
    this.gearStiffness = 120000.0; // N/m
    this.gearDamping = 8000.0; // N/(m/s)
    this.gearFriction = 0.6; // optional lateral friction coefficient
    this.flapDeflection = 0.0; // v6.22 optional flap 0..1 (0 preserves prior)
    this.clFlap = 0.0; // v6.22 CL increment per unit flap
    this.cdFlap = 0.0; // v6.22 CD increment per unit flap (squared)
    this.thrustDensityScale = 0.0; // v6.23 optional 0..1 density-ratio thrust scale (0 preserves prior lockstep)
    this.elevatorDeflection = 0.0; // v6.24 optional elevator -1..1 (0 preserves prior)
    this.aileronDeflection = 0.0; // v6.24 optional aileron -1..1
    this.rudderDeflection = 0.0; // v6.24 optional rudder -1..1
    this.cmElevator = 0.0; // v6.24 pitch moment coeff per unit elevator
    this.clAileron = 0.0; // v6.24 roll moment coeff per unit aileron
    this.cnRudder = 0.0; // v6.24 yaw moment coeff per unit rudder
    this.thrustVecPitch = 0.0; // v6.25 optional nozzle pitch deflection (radians, 0 preserves prior lockstep)
    this.thrustVecYaw = 0.0; // v6.25 optional nozzle yaw deflection (radians)
    this.thrustVecMomentArm = 0.0; // v6.25 optional nozzle-to-CG longitudinal arm (m) for moments from vectored thrust (0 preserves)
    this.maxThrust = 48000.0;
    this.invInertia = new Float64Array([1.0 / 3200.0, 1.0 / 5400.0, 1.0 / 4800.0]);
    this.geodesy = new GeodesyFrame();
    this.atmo = new AtmosphereAeroSolver();
    this.gnc = new AerospaceGNC();
    this.normalizeQuat = true;
    this._omega = new Float64Array(3);
  }

  _evalDerivative(s, outK) {
    let aeroTx = 0.0, aeroTy = 0.0, aeroTz = 0.0;
    const alt = s[1];
    const env = this.atmo.sampleAtmosphere(alt);
    const g = ISA.G0 * (1.0 - 2.0 * alt / WGS84.A);
    // Zero-GC body-to-ENU external force when flag set (defaults false preserve ENU lockstep).
    let fx = this.externalForce[0];
    let fy = this.externalForce[1];
    let fz = this.externalForce[2];
    // v6.25 zero-GC deterministic thrust vectoring (body-frame nozzle pitch/yaw). Applied before body-to-ENU. Defaults (0) preserve lockstep.
    if (this.externalForceBodyFrame && (this.thrustVecPitch !== 0.0 || this.thrustVecYaw !== 0.0)) {
      const cp = Math.cos(this.thrustVecPitch), sp = Math.sin(this.thrustVecPitch);
      const cy = Math.cos(this.thrustVecYaw), sy = Math.sin(this.thrustVecYaw);
      const tx = fx, ty = fy, tz = fz;
      fx = tx * cp * cy - ty * sy + tz * sp * cy;
      fy = tx * sy + ty * cy;
      fz = -tx * sp * cy + tz * cp;
      if (this.thrustVecMomentArm !== 0.0) {
        aeroTy += this.thrustVecMomentArm * fz;
        aeroTz += -this.thrustVecMomentArm * fy;
      }
    }
    if (this.externalForceBodyFrame) {
      const qw = s[6], qx = s[7], qy = s[8], qz = s[9];
      // Rotate body force to world (ENU) using quaternion (standard, zero-alloc).
      const ix = qx, iy = qy, iz = qz; // positive for body-to-world
      const uvx = iy * fz - iz * fy;
      const uvy = iz * fx - ix * fz;
      const uvz = ix * fy - iy * fx;
      const uuvx = iy * uvz - iz * uvy;
      const uuvy = iz * uvx - ix * uvz;
      const uuvz = ix * uvy - iy * uvx;
      fx = fx + 2.0 * (qw * uvx + uuvx);
      fy = fy + 2.0 * (qw * uvy + uuvy);
      fz = fz + 2.0 * (qw * uvz + uuvz);
    }
    // v6.23 zero-GC deterministic density-ratio thrust scaling. Defaults (thrustDensityScale=0) preserve lockstep.
    if (this.thrustDensityScale > 0.0) {
      const densityRatio = env[2] / ISA.RHO0;
      const scale = 1.0 - this.thrustDensityScale + this.thrustDensityScale * densityRatio;
      fx *= scale;
      fy *= scale;
      fz *= scale;
    }
    // v6.26 restored command force: the per-step snapshot (GNC when the autopilot is engaged,
    // otherwise the manual this.force command) is world-space ENU and combines with the
    // external force above. Zero command preserves exact prior lockstep.
    fx += this._cmdForce[0];
    fy += this._cmdForce[1];
    fz += this._cmdForce[2];
    fy -= this.mass * g;
    const vx = s[3], vy = s[4], vz = s[5];

    // Zero-GC deterministic relative air velocity (wind + shear + multi-band gust). Defaults=0 preserve prior lockstep.
    const hNorm = Math.max(0.0, alt) / 1000.0;
    const shearX = this.windShear[0] * hNorm;
    const shearY = this.windShear[1] * hNorm;
    const shearZ = this.windShear[2] * hNorm;
    const phase = this.simTime * this.gustOmega;
    const gustV = this.gustAmp * Math.sin(phase);
    const gustL = this.gustAmpLat * Math.sin(phase * 1.7);
    const relVx = vx - (this.wind[0] + shearX + gustL);
    const relVy = vy - (this.wind[1] + shearY + gustV);
    const relVz = vz - (this.wind[2] + shearZ);
    const relSpeed = Math.hypot(relVx, relVy, relVz);

    if (relSpeed > 1.0) {
      const qBar = 0.5 * env[2] * relSpeed * relSpeed;
      const mach = relSpeed / env[3];
      let cd = this.atmo.computeDragCoefficient(this.cd0, mach);
      const drag = qBar * this.refArea * cd;
      const scale = drag / relSpeed;
      fx -= relVx * scale;
      fy -= relVy * scale;
      fz -= relVz * scale;
      // Ground-effect lift + induced drag + optional compressibility + perpendicular lift direction (zero-GC, defaults off preserve prior lockstep)
      if (this.cla !== 0.0 || this.cl0 !== 0.0 || this.groundEffect !== 0.0 || this.kInd !== 0.0 || this.flapDeflection > 0.0) {
        const horiz = Math.hypot(relVx, relVz);
        const alpha = horiz > 0.1 ? Math.atan2(relVy, horiz) : 0.0;
        let cl = this.cl0 + this.cla * alpha;
        // v6.22 zero-GC deterministic flap control surfaces. Defaults (flapDeflection=0) preserve lockstep.
        if (this.flapDeflection > 0.0) {
          cl += this.clFlap * this.flapDeflection;
          if (this.cdFlap > 0.0) {
            const flapCd = this.cdFlap * this.flapDeflection * this.flapDeflection;
            const flapDrag = qBar * this.refArea * flapCd;
            const flapScale = flapDrag / relSpeed;
            fx -= relVx * flapScale;
            fy -= relVy * flapScale;
            fz -= relVz * flapScale;
          }
        }
        if (this.groundEffect !== 0.0 && alt < this.refSpan) {
          const hRel = Math.max(0.0, alt);
          cl *= 1.0 + this.groundEffect * Math.exp(-hRel / (0.3 * this.refSpan));
        }
        if (this.compressibility && mach < 0.8) {
          const pg = 1.0 / Math.sqrt(Math.max(0.15, 1.0 - mach * mach));
          cl *= pg;
        }
        // v6.20 zero-GC deterministic stall CL clamp + post-stall drag. Defaults (clMax=0, stallDrag=0) preserve lockstep.
        if (this.clMax > 0.0) {
          const clAbs = Math.abs(cl);
          if (clAbs > this.clMax) {
            cl = Math.sign(cl) * this.clMax;
            if (this.stallDrag > 0.0) {
              const excess = clAbs - this.clMax;
              const stallCd = this.stallDrag * excess;
              const stallDragForce = qBar * this.refArea * stallCd;
              const stallScale = stallDragForce / relSpeed;
              fx -= relVx * stallScale;
              fy -= relVy * stallScale;
              fz -= relVz * stallScale;
            }
          }
        }
        if (this.kInd !== 0.0) {
          const cdi = this.kInd * cl * cl;
          const induced = qBar * this.refArea * cdi;
          const indScale = induced / relSpeed;
          fx -= relVx * indScale;
          fy -= relVy * indScale;
          fz -= relVz * indScale;
        }
        // Perpendicular lift direction (Gram-Schmidt orthogonal to V_rel)
        const upX = 0.0, upY = 1.0, upZ = 0.0;
        const dot = relVx * upX + relVy * upY + relVz * upZ;
        let lx = upX - (dot / (relSpeed * relSpeed)) * relVx;
        let ly = upY - (dot / (relSpeed * relSpeed)) * relVy;
        let lz = upZ - (dot / (relSpeed * relSpeed)) * relVz;
        const lNorm = Math.hypot(lx, ly, lz);
        if (lNorm > 1e-6) {
          lx /= lNorm; ly /= lNorm; lz /= lNorm;
          const lift = qBar * this.refArea * cl;
          fx += lx * lift;
          fy += ly * lift;
          fz += lz * lift;
        }
      }
      // v6.17/v6.18/v6.24 zero-GC deterministic aero moments + sideforce + control surfaces
      if (this.cmAlpha !== 0.0 || this.cnBeta !== 0.0 || this.clBeta !== 0.0 || this.clP !== 0.0 || this.cmQ !== 0.0 || this.cnR !== 0.0 || this.cmElevator !== 0.0 || this.clAileron !== 0.0 || this.cnRudder !== 0.0) {
        // Rotate relative velocity to body frame (quaternion conjugate)
        const qw = s[6], qx = s[7], qy = s[8], qz = s[9];
        const ix = -qx, iy = -qy, iz = -qz;
        const uvx = iy * relVz - iz * relVy;
        const uvy = iz * relVx - ix * relVz;
        const uvz = ix * relVy - iy * relVx;
        const uuvx = iy * uvz - iz * uvy;
        const uuvy = iz * uvx - ix * uvz;
        const uuvz = ix * uvy - iy * uvx;
        const bodyVx = relVx + 2.0 * (qw * uvx + uuvx);
        const bodyVy = relVy + 2.0 * (qw * uvy + uuvy);
        const bodyVz = relVz + 2.0 * (qw * uvz + uuvz);
        const bodySpeed = Math.hypot(bodyVx, bodyVy, bodyVz);
        if (bodySpeed > 1.0) {
          const alphaB = Math.atan2(bodyVz, bodyVx);
          const betaB = Math.asin(Math.max(-1.0, Math.min(1.0, bodyVy / bodySpeed)));
          const p = s[10], qq = s[11], r = s[12];
          const inv2V = 1.0 / (2.0 * bodySpeed);
          const qBarS = qBar * this.refArea;
          aeroTx = qBarS * this.refSpan * (this.clBeta * betaB + this.clP * (p * this.refSpan * inv2V));
          aeroTy = qBarS * this.refChord * (this.cmAlpha * alphaB + this.cmQ * (qq * this.refChord * inv2V));
          aeroTz = qBarS * this.refSpan * (this.cnBeta * betaB + this.cnR * (r * this.refSpan * inv2V));
          // v6.24 primary control surfaces
          if (this.elevatorDeflection !== 0.0 || this.aileronDeflection !== 0.0 || this.rudderDeflection !== 0.0) {
            aeroTy += qBarS * this.refChord * this.cmElevator * this.elevatorDeflection;
            aeroTx += qBarS * this.refSpan * this.clAileron * this.aileronDeflection;
            aeroTz += qBarS * this.refSpan * this.cnRudder * this.rudderDeflection;
          }
          // v6.18 sideforce
          if (this.cyBeta !== 0.0) {
            const sideForceBodyY = qBarS * this.cyBeta * betaB;
            const qw2 = s[6], qx2 = s[7], qy2 = s[8], qz2 = s[9];
            const ix2 = qx2, iy2 = qy2, iz2 = qz2;
            const uvx2 = iy2 * 0.0 - iz2 * sideForceBodyY;
            const uvy2 = iz2 * 0.0 - ix2 * 0.0;
            const uvz2 = ix2 * sideForceBodyY - iy2 * 0.0;
            const uuvx2 = iy2 * uvz2 - iz2 * uvy2;
            const uuvy2 = iz2 * uvx2 - ix2 * uvz2;
            const uuvz2 = ix2 * uvy2 - iy2 * uvx2;
            fx += 0.0 + 2.0 * (qw2 * uvx2 + uuvx2);
            fy += sideForceBodyY + 2.0 * (qw2 * uvy2 + uuvy2);
            fz += 0.0 + 2.0 * (qw2 * uvz2 + uuvz2);
          }
        }
      }
    }
    // v6.21 zero-GC deterministic landing-gear ground reaction. Defaults (gearEnabled=false) preserve lockstep.
    if (this.gearEnabled && alt < this.gearContactAlt) {
      const penetration = this.gearContactAlt - alt;
      const vVert = s[4];
      const gearFy = this.gearStiffness * penetration - this.gearDamping * vVert;
      fy += gearFy;
      if (this.gearFriction > 0.0) {
        const horizSpeed = Math.hypot(s[3], s[5]);
        if (horizSpeed > 0.1) {
          const fricScale = (this.gearFriction * Math.abs(gearFy)) / horizSpeed;
          fx -= s[3] * fricScale;
          fz -= s[5] * fricScale;
        }
      }
    }
    // v6.19: Zero-GC deterministic mass-dependent inertia + optional CG-shift moment arm (defaults preserve lockstep).
    const massRatio = this.refMass > 1e-6 ? this.mass / this.refMass : 1.0;
    const invIx = this.invInertia[0] / massRatio;
    const invIy = this.invInertia[1] / massRatio;
    const invIz = this.invInertia[2] / massRatio;
    const cgOffset = this.cgShiftPerMass * (this.refMass - this.mass);
    if (cgOffset !== 0.0) {
      aeroTx += 0.0;
      aeroTy += cgOffset * fz;
      aeroTz += -cgOffset * fy;
    }
    // Coriolis (zero-GC)
    this.geodesy.computeLocalOmega(this._omega);
    const omx = this._omega[0], omy = this._omega[1], omz = this._omega[2];
    const corX = -2.0 * (omy * vz - omz * vy);
    const corY = -2.0 * (omz * vx - omx * vz);
    const corZ = -2.0 * (omx * vy - omy * vx);
    fx += this.mass * corX;
    fy += this.mass * corY;
    fz += this.mass * corZ;

    this.totalForce[0] = fx;
    this.totalForce[1] = fy;
    this.totalForce[2] = fz;
    this.totalTorque[0] = aeroTx;
    this.totalTorque[1] = aeroTy;
    this.totalTorque[2] = aeroTz;

    // Integrate rates (angular velocity from torque / inertia)
    outK[0] = vx;
    outK[1] = vy;
    outK[2] = vz;
    outK[3] = fx / this.mass;
    outK[4] = fy / this.mass;
    outK[5] = fz / this.mass;
    // Quaternion derivative
    const qw = s[6], qx = s[7], qy = s[8], qz = s[9];
    const p = s[10], qq = s[11], r = s[12];
    outK[6] = 0.5 * (-qx * p - qy * qq - qz * r);
    outK[7] = 0.5 * (qw * p + qy * r - qz * qq);
    outK[8] = 0.5 * (qw * qq + qz * p - qx * r);
    outK[9] = 0.5 * (qw * r + qx * qq - qy * p);
    // v6.26 restored command torque: the per-step snapshot (GNC when engaged, otherwise the
    // manual this.torque command) adds to the aero/CG moments above. Zero command preserves
    // exact prior lockstep.
    outK[10] = (this._cmdTorque[0] + aeroTx) * invIx;
    outK[11] = (this._cmdTorque[1] + aeroTy) * invIy;
    outK[12] = (this._cmdTorque[2] + aeroTz) * invIz;
  }

  step() {
    // v6.26 restored GNC step + command snapshot: hold one command across all four RK4 stages.
    // With the autopilot engaged the guidance law runs once, from the current state, and its
    // command flies the step; otherwise the manual this.force / this.torque command is used.
    // The input arrays themselves are never written by the kernel, so a command a host sets
    // once stays set until the host changes it.
    if (this.autopilotEngaged) {
      this.gnc.computeGuidance(this.state, this.mass, this.maxThrust);
      this._cmdForce[0] = this.gnc.cmdForce[0];
      this._cmdForce[1] = this.gnc.cmdForce[1];
      this._cmdForce[2] = this.gnc.cmdForce[2];
      this._cmdTorque[0] = this.gnc.cmdTorque[0];
      this._cmdTorque[1] = this.gnc.cmdTorque[1];
      this._cmdTorque[2] = this.gnc.cmdTorque[2];
    } else {
      this._cmdForce[0] = this.force[0];
      this._cmdForce[1] = this.force[1];
      this._cmdForce[2] = this.force[2];
      this._cmdTorque[0] = this.torque[0];
      this._cmdTorque[1] = this.torque[1];
      this._cmdTorque[2] = this.torque[2];
    }
    this.geodesy.computeLocalOmega(this._omega);
    this._evalDerivative(this.state, this._k1);
    for (let i = 0; i < 13; i++) this._tmp[i] = this.state[i] + 0.5 * this.dt * this._k1[i];
    this._evalDerivative(this._tmp, this._k2);
    for (let i = 0; i < 13; i++) this._tmp[i] = this.state[i] + 0.5 * this.dt * this._k2[i];
    this._evalDerivative(this._tmp, this._k3);
    for (let i = 0; i < 13; i++) this._tmp[i] = this.state[i] + this.dt * this._k3[i];
    this._evalDerivative(this._tmp, this._k4);
    for (let i = 0; i < 13; i++) {
      this.state[i] += (this.dt / 6.0) * (this._k1[i] + 2*this._k2[i] + 2*this._k3[i] + this._k4[i]);
    }
    // v6.26 restored ground contact: the datum stops a fall — altitude clamps to groundHeight
    // and a downward vertical velocity zeroes there, before the fixed-point latch so the
    // published state and hash are the grounded ones. Clear the residual carry on the
    // constrained axes so the latch cannot drift off the datum.
    if (this.state[1] <= this.groundHeight) {
      this.state[1] = this.groundHeight;
      this.residualFixed[1] = 0n;
      if (this.state[4] < 0.0) {
        this.state[4] = 0.0;
        this.residualFixed[4] = 0n;
      }
    }
    if (this.normalizeQuat) {
      const qw = this.state[6], qx = this.state[7], qy = this.state[8], qz = this.state[9];
      const norm = Math.hypot(qw, qx, qy, qz);
      if (norm > 1e-12) {
        const inv = 1.0 / norm;
        this.state[6] *= inv;
        this.state[7] *= inv;
        this.state[8] *= inv;
        this.state[9] *= inv;
      }
    }
    if (this.fuelBurnRate > 0) {
      this.mass = Math.max(this.minMass, this.mass - this.fuelBurnRate * this.dt);
    }
    this.simTime += this.dt;
    this.tickCount += 1n;
    // Residual fractional carry for long-run fixed-point determinism (zero-GC)
    const SCALE = 4294967296.0;
    for (let i = 0; i < 13; i++) {
      const scaled = this.state[i] * SCALE;
      const withRes = scaled + Number(this.residualFixed[i]);
      const rounded = Math.round(withRes);
      this.fixedState[i] = BigInt(rounded) & FixedQ32.MASK;
      const error = withRes - rounded;
      this.residualFixed[i] = BigInt(Math.round(error * SCALE));
    }
    // Telemetry latch (zero-GC): same hash the v5.x kernel published, over the latched fixed-point state.
    let hash = 0;
    for (let i = 0; i < 13; i++) hash = (hash * 31 + Number(this.fixedState[i] & 0xffffffffn)) | 0;
    const env = this.atmo.sampleAtmosphere(this.state[1]);
    const speed = Math.hypot(this.state[3], this.state[4], this.state[5]);
    this.telemetry[0] = this.state[1];
    this.telemetry[1] = speed;
    this.telemetry[2] = speed / Math.max(1.0, env[3]);
    this.telemetry[3] = 0.5 * env[2] * speed * speed;
    this.telemetry[4] = this._k1[4] / ISA.G0;
    this.telemetry[5] = hash >>> 0;
  }

  validate() {
    for (let i = 0; i < 13; i++) {
      if (!Number.isFinite(this.state[i])) this.state[i] = 0;
    }
    this.mass = Math.max(this.minMass, this.mass);
    return true;
  }
}
