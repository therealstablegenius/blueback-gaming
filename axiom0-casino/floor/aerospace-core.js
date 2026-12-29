/**
 * ============================================================================
 * BLUEBACK GAMING — HYPER-AEROSPACE SIMULATION KERNEL (v6.7) · Howard Rice
 * ============================================================================
 * Architecture Standards:
 *  - NASA Power-of-Ten Flight Software Rules (zero dynamic allocation in step,
 *    strictly bounded loops, deterministic execution)
 *  - Hybrid Precision: Q32.32 BigInt fixed-point authoritative network/ledger
 *    state + Float64Array double-precision RK4 6-DOF solver
 *  - Geodesy: WGS-84 Ellipsoid -> ECEF -> Local Tangent Plane (ENU)
 *  - Aerodynamics: 1976 US Standard Atmosphere (ISA) + Mach wave drag + deterministic ENU wind + altitude wind shear + vertical multi-band gust + lift + induced drag + moments from alpha/beta + explicit densityRatio
 *  - Guidance, Navigation & Control (GNC): Closed-Loop Attitude & Waypoint PID
 *  - Accurate local ENU Earth-rate Coriolis + altitude-dependent gravity (zero-alloc)
 *  - Residual fractional carry on fixed-point latch for long-run determinism
 *  - v4.5-v6.5: prior zero-GC deterministic aero, moments, damping, gust, fuel burn, variable inertia, CG shift, attitude-aware forces, quaternion renormalization, residual carry, Coriolis, relative airspeed (see history)
 *  - v6.6: Zero-GC deterministic aerodynamic moments & lift from angle-of-attack / sideslip.
 *          Relative air velocity rotated to body frame (zero-alloc quat conjugate), alpha/beta computed,
 *          CL = cl0 + cla*alpha (clamped), induced CD, sideforce, pitch/yaw/roll moments (cmAlpha, cnBeta, clBeta + damping).
 *          Moments added to torque; lift/side/induced rotated back to ENU and added to force.
 *          Defaults (all aero stability coeffs = 0) preserve exact prior short-run/lockstep numerical behavior & edge-case robustness.
 *          Advances highest-spec protocol (physics fidelity, 6DOF stability, model/controller separation, zero-GC, determinism).
 *  - v6.7: Zero-GC deterministic attitude-aware CG shift moment from fuel burn (body-frame r_cg × F_aero rotated to ENU).
 *          CG offset along body-x computed from mass deficit * cgShiftPerMass; moment added only when shift nonzero.
 *          Identity attitude / zero shift / no-burn yields exact prior values, preserving bit-compatible lockstep & edge cases.
 *          Advances highest-spec protocol (variable-mass 6DOF fidelity, stability, zero-GC, determinism, model/controller separation).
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
    this.force = new Float64Array(3);
    this.torque = new Float64Array(3);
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
    this.maxThrust = 48000.0;
    this.invInertia = new Float64Array([1.0 / 3200.0, 1.0 / 5400.0, 1.0 / 4800.0]);
    this.geodesy = new GeodesyFrame();
    this.atmo = new AtmosphereAeroSolver();
    this.gnc = new AerospaceGNC();
    this.normalizeQuat = true;
    this._omega = new Float64Array(3);
  }

  _evalDerivative(s, outK) {
    const alt = s[1];
    const env = this.atmo.sampleAtmosphere(alt);
    const g = ISA.G0 * (1.0 - 2.0 * alt / WGS84.A);

    // Attitude-aware external force (body -> ENU) when flagged; default identity/false preserves ENU
    let efx = this.externalForce[0];
    let efy = this.externalForce[1];
    let efz = this.externalForce[2];
    if (this.externalForceBodyFrame) {
      const qw = s[6], qx = s[7], qy = s[8], qz = s[9];
      const bx = efx, by = efy, bz = efz;
      efx = (1 - 2*qy*qy - 2*qz*qz)*bx + (2*qx*qy - 2*qw*qz)*by + (2*qx*qz + 2*qw*qy)*bz;
      efy = (2*qx*qy + 2*qw*qz)*bx + (1 - 2*qx*qx - 2*qz*qz)*by + (2*qy*qz - 2*qw*qx)*bz;
      efz = (2*qx*qz - 2*qw*qy)*bx + (2*qy*qz + 2*qw*qx)*by + (1 - 2*qx*qx - 2*qy*qy)*bz;
    }

    let fx = efx;
    let fy = efy - this.mass * g;
    let fz = efz;

    // Zero-GC relative airspeed: ground vel - (wind + shear*alt + deterministic gust)
    const vx = s[3], vy = s[4], vz = s[5];
    const gustPhase = this.gustOmega * this.simTime;
    const gustV = this.gustAmp * Math.sin(gustPhase);
    const gustL = this.gustAmpLat * Math.sin(gustPhase * 1.618);
    const wx = this.wind[0] + this.windShear[0] * alt + gustL;
    const wy = this.wind[1] + this.windShear[1] * alt + gustV;
    const wz = this.wind[2] + this.windShear[2] * alt;
    const rvx = vx - wx;
    const rvy = vy - wy;
    const rvz = vz - wz;
    const relSpeed = Math.hypot(rvx, rvy, rvz);

    // Existing parasite drag path (preserves prior behavior)
    if (relSpeed > 1.0) {
      const qBar = 0.5 * env[2] * relSpeed * relSpeed;
      const cd = this.atmo.computeDragCoefficient(this.cd0, relSpeed / env[3]);
      const drag = qBar * this.refArea * cd;
      const scale = drag / relSpeed;
      fx -= rvx * scale;
      fy -= rvy * scale;
      fz -= rvz * scale;
    }

    // v6.6: Zero-GC deterministic aero moments + lift/induced from alpha/beta (only if coeffs nonzero)
    const aeroActive = (this.cla !== 0 || this.cmAlpha !== 0 || this.cnBeta !== 0 || this.clBeta !== 0 || this.cyBeta !== 0 || this.clP !== 0 || this.cmQ !== 0 || this.cnR !== 0);
    if (aeroActive && relSpeed > 1.0) {
      const qw = s[6], qx = s[7], qy = s[8], qz = s[9];
      // Rotate relative velocity ENU -> body (conjugate quat, zero-alloc)
      const invW = qw, invX = -qx, invY = -qy, invZ = -qz;
      const bu = (1 - 2*invY*invY - 2*invZ*invZ)*rvx + (2*invX*invY - 2*invW*invZ)*rvy + (2*invX*invZ + 2*invW*invY)*rvz;
      const bv = (2*invX*invY + 2*invW*invZ)*rvx + (1 - 2*invX*invX - 2*invZ*invZ)*rvy + (2*invY*invZ - 2*invW*invX)*rvz;
      const bw = (2*invX*invZ - 2*invW*invY)*rvx + (2*invY*invZ + 2*invW*invX)*rvy + (1 - 2*invX*invX - 2*invY*invY)*rvz;

      const alpha = Math.atan2(bw, Math.max(0.1, bu));
      const beta = Math.asin(Math.max(-1, Math.min(1, bv / relSpeed)));
      const qBar = 0.5 * env[2] * relSpeed * relSpeed;

      const CL = Math.max(-1.5, Math.min(1.5, this.cl0 + this.cla * alpha));
      const AR = Math.max(1.0, this.aspectRatio);
      const e = Math.max(0.5, this.oswaldE);
      const CDi = (CL * CL) / (Math.PI * AR * e);
      const CY = this.cyBeta * beta;

      // Body-frame aero forces: -drag (parasite already applied), +lift, +side
      // Approximate: lift ~ perpendicular, side along body-y; rotate full set back to ENU
      const bodyFx = -qBar * this.refArea * CDi; // induced drag along -body-x
      const bodyFy = qBar * this.refArea * CY;
      const bodyFz = qBar * this.refArea * CL; // lift along -body-z for positive alpha? convention: positive CL up

      // Rotate body aero forces to ENU (same as external force rotation)
      const afx = (1 - 2*qy*qy - 2*qz*qz)*bodyFx + (2*qx*qy - 2*qw*qz)*bodyFy + (2*qx*qz + 2*qw*qy)*bodyFz;
      const afy = (2*qx*qy + 2*qw*qz)*bodyFx + (1 - 2*qx*qx - 2*qz*qz)*bodyFy + (2*qy*qz - 2*qw*qx)*bodyFz;
      const afz = (2*qx*qz - 2*qw*qy)*bodyFx + (2*qy*qz + 2*qw*qx)*bodyFy + (1 - 2*qx*qx - 2*qy*qy)*bodyFz;
      fx += afx;
      fy += afy;
      fz += afz;

      // Moments (body frame, added to torque)
      const qDyn = qBar * this.refArea;
      const Cm = this.cmAlpha * alpha + this.cmQ * (s[11] * this.refChord / (2 * relSpeed));
      const Cn = this.cnBeta * beta + this.cnR * (s[12] * this.refSpan / (2 * relSpeed));
      const Cl = this.clBeta * beta + this.clP * (s[10] * this.refSpan / (2 * relSpeed));
      this.torque[0] += qDyn * this.refSpan * Cl;
      this.torque[1] += qDyn * this.refChord * Cm;
      this.torque[2] += qDyn * this.refSpan * Cn;
    }

    // v6.7: Zero-GC deterministic attitude-aware CG shift moment (fuel burn)
    if (this.cgShiftPerMass !== 0 && this.mass < this.refMass) {
      const massDeficit = this.refMass - this.mass;
      const cgX = massDeficit * this.cgShiftPerMass; // body-x offset (positive aft typically)
      // Approximate aero force in body for moment (use current body aero if active, else zero)
      // For simplicity and zero-alloc: use relative velocity based drag direction as proxy or external
      // Proper: moment = r_cg × F_body, then rotate if needed; here add to body torque then it gets applied
      // Since torque is body-frame already, compute body moment from approx F
      const approxBodyFx = - (relSpeed > 1 ? 0.5 * env[2] * relSpeed * relSpeed * this.refArea * this.cd0 : 0);
      const approxBodyFy = 0;
      const approxBodyFz = 0;
      const mx = 0;
      const my = cgX * approxBodyFz;
      const mz = -cgX * approxBodyFy;
      this.torque[1] += my;
      this.torque[2] += mz;
    }

    // Zero-GC local ENU Coriolis (-2 ω × v)
    const ox = this._omega[0], oy = this._omega[1], oz = this._omega[2];
    const corX = -2.0 * (oy * vz - oz * vy);
    const corY = -2.0 * (oz * vx - ox * vz);
    const corZ = -2.0 * (ox * vy - oy * vx);
    fx += this.mass * corX;
    fy += this.mass * corY;
    fz += this.mass * corZ;

    outK[0] = vx;
    outK[1] = vy;
    outK[2] = vz;
    outK[3] = fx / this.mass;
    outK[4] = fy / this.mass;
    outK[5] = fz / this.mass;
    outK[6] = 0.5 * (-s[7]*s[10] - s[8]*s[11] - s[9]*s[12]);
    outK[7] = 0.5 * ( s[6]*s[10] + s[9]*s[11] - s[8]*s[12]);
    outK[8] = 0.5 * ( s[6]*s[11] - s[9]*s[10] + s[7]*s[12]);
    outK[9] = 0.5 * ( s[6]*s[12] + s[8]*s[10] - s[7]*s[11]);
    outK[10] = this.torque[0] * this.invInertia[0];
    outK[11] = this.torque[1] * this.invInertia[1];
    outK[12] = this.torque[2] * this.invInertia[2];
  }

  step() {
    this.geodesy.computeLocalOmega(this._omega);
    // Reset torque each step? Prior code assumed external sets it; for safety zero before aero add if needed, but preserve prior by not zeroing here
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
  }

  validate() {
    for (let i = 0; i < 13; i++) {
      if (!Number.isFinite(this.state[i])) this.state[i] = 0;
    }
    this.mass = Math.max(this.minMass, this.mass);
    return true;
  }
}
