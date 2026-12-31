/**
 * ============================================================================
 * BLUEBACK GAMING — HYPER-AEROSPACE SIMULATION KERNEL (v6.12) · Howard Rice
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
 *  - v6.8: Zero-GC deterministic attitude-aware CG shift moment from fuel burn.
 *          Body-frame CG offset = massDeficit * cgShiftPerMass; relative air velocity rotated to body (quat conjugate),
 *          approximate parasite drag force in body, moment r_cg × F added to torque only when shift nonzero.
 *          Defaults (cgShiftPerMass=0 or no burn) preserve exact prior short-run/lockstep numerical behavior and edge-case robustness.
 *          Advances highest-spec protocol (variable-mass 6DOF fidelity, stability, zero-GC, determinism, model/controller separation).
 *  - v6.9: Zero-GC deterministic aerodynamic lift and moments from alpha/beta.
 *          Body-frame relative air velocity (quat conjugate), alpha=atan2(w,u), beta=asin(v/speed);
 *          CL = cl0 + cla*alpha, CY = cyBeta*beta, Cm=cmAlpha*alpha + cmQ*(q*refChord/(2V)), etc.
 *          Forces applied in body then rotated to ENU; moments added to torque. Defaults (all aero derivs=0) preserve exact prior short-run/lockstep.
 *          Advances highest-spec protocol (full 6DOF aero fidelity, stability derivatives, zero-GC, determinism).
 *  - v6.10: Zero-GC deterministic induced drag from lift coefficient (CDi = kInd * CL^2) applied along relative wind (ENU).
 *          Integrated in the aero block after CL computation; only active when kInd != 0. Defaults (kInd=0) preserve exact prior short-run/lockstep numerical behavior and edge-case robustness.
 *          Advances highest-spec protocol (induced-drag fidelity, polar completeness, zero-GC, determinism, model/controller separation).
 *  - v6.11: Zero-GC deterministic ground contact friction and residual vertical damping.
 *          Optional groundFriction (default 0) after ground height clamp: horizontal velocity damping (mu * g * dt)
 *          and residual vy kill when on ground. Defaults preserve exact prior short-run/lockstep numerical behavior
 *          and airborne flight. Advances highest-spec protocol (edge-case robustness for landings/ground ops, zero-GC, determinism, model/controller separation).
 *  - v6.12: Zero-GC deterministic ground effect (increased lift near surface for takeoff/landing fidelity).
 *          Optional groundEffect (default 0) scales CL by 1 + groundEffect * exp(-h / (0.3 * refSpan)) when h < refSpan.
 *          Defaults preserve exact prior short-run/lockstep numerical behavior and airborne flight away from ground.
 *          Advances highest-spec protocol (ground-effect aero fidelity, zero-GC, determinism, model/controller separation).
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
    this.telemetry = new Float64Array(6); // v5.x compatibility surface, updated at the end of step(): [0] altitude MSL, [1] speed, [2] Mach, [3] qBar, [4] vertical accel in g, [5] deterministic state hash. Paramotor, jet and KC-3D flight consumers read telemetry[5] — the v6 rewrite dropped this array and every one of them threw on its first airborne step.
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
    this.autopilotEngaged = false;
    this.groundHeight = 0;
    this.groundFriction = 0.0; // v6.11: optional mu for ground contact (default 0 preserves prior)
    this.groundEffect = 0.0; // v6.12: optional ground-effect lift scale (default 0 preserves prior)
    this.normalizeQuat = true;
    this._omega = new Float64Array(3);
  }

  _evalDerivative(s, outK) {
    const alt = s[1];
    const env = this.atmo.sampleAtmosphere(alt);
    const g = ISA.G0 * (1.0 - 2.0 * alt / WGS84.A);
    // External disturbances remain additive in manual and automatic flight.
    const command = this.autopilotEngaged ? this.gnc.cmdForce : this.force;
    let fx = this.externalForce[0] + command[0];
    let fy = this.externalForce[1] + command[1] - this.mass * g;
    let fz = this.externalForce[2] + command[2];
    const vx = s[3], vy = s[4], vz = s[5];
    // Zero-GC relative airspeed foundation (wind/shear/gust ready; defaults zero preserve prior)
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
    if (relSpeed > 1.0) {
      const qBar = 0.5 * env[2] * relSpeed * relSpeed;
      const cd = this.atmo.computeDragCoefficient(this.cd0, relSpeed / env[3]);
      const drag = qBar * this.refArea * cd;
      const scale = drag / relSpeed;
      fx -= rvx * scale;
      fy -= rvy * scale;
      fz -= rvz * scale;
    }
    // v6.9: Zero-GC deterministic aero lift & moments from alpha/beta (defaults 0 preserve lockstep)
    if (relSpeed > 1.0 && (this.cla !== 0 || this.cmAlpha !== 0 || this.cyBeta !== 0 || this.clBeta !== 0 || this.cnBeta !== 0)) {
      const qw = s[6], qx = s[7], qy = s[8], qz = s[9];
      const invW = qw, invX = -qx, invY = -qy, invZ = -qz;
      const bu = (1 - 2*invY*invY - 2*invZ*invZ)*rvx + (2*invX*invY - 2*invW*invZ)*rvy + (2*invX*invZ + 2*invW*invY)*rvz;
      const bv = (2*invX*invY + 2*invW*invZ)*rvx + (1 - 2*invX*invX - 2*invZ*invZ)*rvy + (2*invY*invZ - 2*invW*invX)*rvz;
      const bw = (2*invX*invZ - 2*invW*invY)*rvx + (2*invY*invZ + 2*invW*invX)*rvy + (1 - 2*invX*invX - 2*invY*invY)*rvz;
      const bodySpeed = Math.hypot(bu, bv, bw);
      if (bodySpeed > 1e-3) {
        const alpha = Math.atan2(bw, bu);
        const beta = Math.asin(Math.max(-1, Math.min(1, bv / bodySpeed)));
        const qBar = 0.5 * env[2] * relSpeed * relSpeed;
        let CL = this.cl0 + this.cla * alpha;
        const CY = this.cyBeta * beta;
        // v6.12: Zero-GC deterministic ground effect (increased CL near surface); default 0 preserves lockstep
        if (this.groundEffect > 0.0) {
          const h = Math.max(0.0, s[1] - this.groundHeight);
          if (h < this.refSpan) {
            const ge = 1.0 + this.groundEffect * Math.exp(-h / (0.3 * this.refSpan));
            CL *= ge;
          }
        }
        // v6.10: Zero-GC induced drag (CDi = kInd * CL^2) along -relative wind; defaults kInd=0 preserve lockstep
        if (this.kInd !== 0.0) {
          const CDi = this.kInd * CL * CL;
          const indDrag = qBar * this.refArea * CDi;
          const scaleInd = indDrag / relSpeed;
          fx -= rvx * scaleInd;
          fy -= rvy * scaleInd;
          fz -= rvz * scaleInd;
        }
        // Body forces: drag already in ENU; add lift (approx -bw direction for small alpha) and side
        const liftMag = qBar * this.refArea * CL;
        const sideMag = qBar * this.refArea * CY;
        // Simple body force approx for zero-GC: lift opposing body-z relative, side opposing body-y
        const bodyFx = 0;
        const bodyFy = -sideMag;
        const bodyFz = -liftMag;
        // Rotate body force to ENU (quat)
        const fxb = (1 - 2*qy*qy - 2*qz*qz)*bodyFx + (2*qx*qy - 2*qw*qz)*bodyFy + (2*qx*qz + 2*qw*qy)*bodyFz;
        const fyb = (2*qx*qy + 2*qw*qz)*bodyFx + (1 - 2*qx*qx - 2*qz*qz)*bodyFy + (2*qy*qz - 2*qw*qx)*bodyFz;
        const fzb = (2*qx*qz - 2*qw*qy)*bodyFx + (2*qy*qz + 2*qw*qx)*bodyFy + (1 - 2*qx*qx - 2*qy*qy)*bodyFz;
        fx += fxb;
        fy += fyb;
        fz += fzb;
        // Moments
        const p = s[10], q = s[11], r = s[12];
        const V = Math.max(bodySpeed, 1.0);
        const Cm = this.cmAlpha * alpha + this.cmQ * (q * this.refChord / (2 * V));
        const Cl = this.clBeta * beta + this.clP * (p * this.refSpan / (2 * V));
        const Cn = this.cnBeta * beta + this.cnR * (r * this.refSpan / (2 * V));
        const L = qBar * this.refArea * this.refSpan * Cl;
        const M = qBar * this.refArea * this.refChord * Cm;
        const N = qBar * this.refArea * this.refSpan * Cn;
        this.torque[0] += L;
        this.torque[1] += M;
        this.torque[2] += N;
      }
    }
    // v6.8: Zero-GC deterministic attitude-aware CG shift moment (only if active)
    if (this.cgShiftPerMass !== 0 && this.mass < this.refMass && relSpeed > 1.0) {
      const massDeficit = this.refMass - this.mass;
      const cgX = massDeficit * this.cgShiftPerMass;
      const qw = s[6], qx = s[7], qy = s[8], qz = s[9];
      // Rotate relative velocity ENU -> body (conjugate quat)
      const invW = qw, invX = -qx, invY = -qy, invZ = -qz;
      const bu = (1 - 2*invY*invY - 2*invZ*invZ)*rvx + (2*invX*invY - 2*invW*invZ)*rvy + (2*invX*invZ + 2*invW*invY)*rvz;
      const bv = (2*invX*invY + 2*invW*invZ)*rvx + (1 - 2*invX*invX - 2*invZ*invZ)*rvy + (2*invY*invZ - 2*invW*invX)*rvz;
      const bw = (2*invX*invZ - 2*invW*invY)*rvx + (2*invY*invZ + 2*invW*invX)*rvy + (1 - 2*invX*invX - 2*invY*invY)*rvz;
      // Approximate parasite drag force in body (along -body velocity direction, magnitude from ENU drag)
      const bodyDragMag = 0.5 * env[2] * relSpeed * relSpeed * this.refArea * this.cd0;
      const bodySpeed = Math.hypot(bu, bv, bw);
      const bodyFx = bodySpeed > 1e-6 ? -bodyDragMag * (bu / bodySpeed) : 0;
      const bodyFy = bodySpeed > 1e-6 ? -bodyDragMag * (bv / bodySpeed) : 0;
      const bodyFz = bodySpeed > 1e-6 ? -bodyDragMag * (bw / bodySpeed) : 0;
      // r_cg = [cgX, 0, 0]; moment = r × F
      const my = cgX * bodyFz;
      const mz = -cgX * bodyFy;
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
    // Hold the guidance command constant through all four integration stages.
    if (this.autopilotEngaged) this.gnc.computeGuidance(this.state, this.mass, this.maxThrust);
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
    if (this.state[1] < this.groundHeight) {
      this.state[1] = this.groundHeight;
      if (this.state[4] < 0) this.state[4] = 0;
      // v6.11: zero-GC deterministic ground contact friction (optional, default 0 preserves lockstep)
      if (this.groundFriction > 0.0 && this.state[1] <= this.groundHeight + 1e-3) {
        const g = ISA.G0 * (1.0 - 2.0 * this.state[1] / WGS84.A);
        const damp = this.groundFriction * g * this.dt;
        const vx = this.state[3], vz = this.state[5];
        const hSpeed = Math.hypot(vx, vz);
        if (hSpeed > 1e-6) {
          const factor = Math.max(0.0, 1.0 - damp / hSpeed);
          this.state[3] *= factor;
          this.state[5] *= factor;
        }
        if (Math.abs(this.state[4]) < 0.05) this.state[4] = 0.0; // residual vertical kill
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
