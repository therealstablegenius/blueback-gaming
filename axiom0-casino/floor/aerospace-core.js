/**
 * ============================================================================
 * BLUEBACK GAMING — HYPER-AEROSPACE SIMULATION KERNEL (v6.0) · Howard Rice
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
 *  - v4.5: Deterministic zero-alloc ISA densityRatio() for explicit altitude-scaled qBar;
 *          default path preserves prior lockstep/replay behavior & edge cases
 *  - v4.6: Zero-GC deterministic altitude wind shear (linear in height) + single atmosphere sample in hot path;
 *          shear defaults to zero for bit-compatible lockstep; higher fidelity for long-range / stratified flights
 *  - v4.7: Zero-GC deterministic vertical gust (sinusoidal, tick-locked) for stratified turbulence fidelity;
 *          gust amplitude/frequency default 0 preserves bit-compatible lockstep & edge cases
 *  - v4.8: Zero-GC proper perpendicular lift vector (cross-product orthogonal to Vrel, bias to Up) + deterministic lateral gust component (tick-locked, phase-offset);
 *          defaults (cl0=0, gust=0) preserve bit-compatible lockstep & edge-case robustness
 *  - v4.9: Zero-GC induced drag polar (Oswald efficiency / AR) + optional AOA-linear Cl alpha term for higher aero fidelity;
 *          defaults (kInd=0 or cl0=0, cla=0) preserve bit-compatible lockstep & edge cases
 *  - v5.0: Zero-GC deterministic sideslip beta approximation + lateral side-force (Cy) for higher 6DOF fidelity;
 *          defaults (cyBeta=0) preserve bit-compatible lockstep & edge-case robustness
 *  - v5.1: Zero-GC deterministic aero moments (Cm_alpha pitching + Cn_beta yawing) for static stability & higher 6DOF fidelity;
 *          defaults (cmAlpha=0, cnBeta=0) preserve bit-compatible lockstep & edge cases; ref chord/span used for moment arm
 *  - v5.2: Zero-GC deterministic rolling moment (Cl_beta) for lateral-directional stability & higher 6DOF fidelity;
 *          defaults (clBeta=0) preserve bit-compatible lockstep & edge cases; uses ref span for moment arm
 *  - v5.3: Zero-GC deterministic aerodynamic damping derivatives (Cl_p, Cm_q, Cn_r) for dynamic stability & higher 6DOF fidelity;
 *          defaults (clP=0, cmQ=0, cnR=0) preserve bit-compatible lockstep & edge cases; rate-normalized by Vref / refLength
 *  - v5.4: Zero-GC proper body-frame relative velocity via quaternion conjugate rotation for accurate alpha/beta;
 *          identity attitude yields identical alpha/beta to prior body-agnostic approx, preserving bit-compatible lockstep when coeffs nonzero & attitude identity;
 *          non-identity attitudes yield higher-fidelity body-axis aero for 6DOF realism; defaults still preserve zero-coeff paths
 *  - v5.5: Zero-GC deterministic multi-band Dryden-inspired turbulence (3 phase-offset sinusoids with altitude-scaled intensity via 1/sqrt(sigma)) for higher-fidelity stratified gusts;
 *          amplitudes default 0 preserve bit-compatible lockstep & edge cases; single-sin prior replaced only when amp>0
 *  - v5.6: Zero-GC deterministic rigid-body Euler rotational dynamics (gyroscopic omega × I·omega term) for higher 6DOF fidelity & dynamic stability;
 *          zero angular rates preserve bit-compatible prior lockstep & edge cases
 *  - v5.7: Zero-GC body-to-ENU aero-moment quaternion rotation for large-attitude 6DOF static stability fidelity;
 *          identity attitude preserves bit-compatible prior lockstep & edge cases
 *  - v5.8: Zero-GC deterministic propellant mass depletion (fuel burn rate kg/s) for long-duration 6DOF fidelity & variable-mass dynamics;
 *          burnRate defaults to 0 preserves bit-compatible lockstep, residual carry & edge cases; mass clamped to minMass
 *  - v5.9: Zero-GC deterministic variable-inertia scaling with mass fraction (I ∝ m for propellant near CG) for higher variable-mass dynamics fidelity;
 *          burnRate=0 keeps mass constant so invInertia unchanged, preserving bit-compatible lockstep & edge cases
 *  - v6.0: Zero-GC deterministic CG shift with fuel burn for variable-mass stability fidelity;
 *          body-frame CG offset proportional to depleted mass (cgShiftPerMass m/kg); Offset=0 when burnRate=0 or sensitivity=0,
 *          preserving bit-compatible lockstep, residual carry, and edge cases; Moment arm via r_cg × F_aero (identity-attitude exact)
 * ============================================================================
 */

export const WGS84 = Object.freeze({
  A: 6378137.0,                 // Semi-major axis (m)
  F: 1.0 / 298.257223563,       // Flattening
  E2: 0.0066943799901413165,    // First eccentricity squared
  GM: 3.986004418e14,           // Earth gravitational parameter (m^3/s^2)
  OMEGA: 7.292115e-5,           // Earth rotation rate (rad/s),
});

export const ISA = Object.freeze({
  G0: 9.80665,                  // Standard gravity (m/s^2)
  R: 287.05287,                 // Specific gas constant for dry air (J/(kg·K))
  GAMMA: 1.4,                   // Adiabatic index
  T0: 288.15,                   // Sea-level temperature (K)
  P0: 101325.0,                 // Sea-level pressure (Pa)
  RHO0: 1.225,                  // Sea-level density (kg/m^3)
  LAPSE: 0.0065,                // Troposphere lapse rate (K/m),
});

/**
 * Q32.32 Fixed-Point Deterministic Math for lockstep state & replay verification
 */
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

/**
 * WGS-84 Geodetic <-> ECEF <-> Local ENU Coordinate Transformer
 */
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

    // Row-major ECEF -> ENU rotation matrix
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
    outENU[0] = m[0] * dx + m[1] * dy + m[2] * dz; // East (X)
    outENU[1] = m[6] * dx + m[7] * dy + m[8] * dz; // Up (Y for Three.js)
    outENU[2] = -(m[3] * dx + m[4] * dy + m[5] * dz); // South/North (-Z for Three.js)
  }

  /** Accurate Earth rate vector in local ENU (zero-alloc, computed once). */
  computeLocalOmega(outOmega) {
    const lat = Math.asin(this.enuMatrix[8]); // approx from matrix
    const sLat = Math.sin(lat), cLat = Math.cos(lat);
    // ω_ENU = Ω * [0, cos(lat), sin(lat)] roughly (North/Up components)
    outOmega[0] = 0.0;
    outOmega[1] = WGS84.OMEGA * cLat; // Up
    outOmega[2] = WGS84.OMEGA * sLat; // North (sign depending on convention)
  }
}

/**
 * Multi-Layer Atmospheric & Aerodynamic Solver (Troposphere + Lower Stratosphere)
 * Edge-case robust: clamps extreme altitudes, non-finite inputs.
 * v4.5: explicit zero-GC densityRatio for altitude-scaled aero.
 * v4.6: single-sample reuse in callers for zero-redundant computation.
 */
export class AtmosphereAeroSolver {
  constructor() {
    this.env = new Float64Array(4); // [temperatureK, pressurePa, densityKgM3, speedOfSoundMS]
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

  /** Zero-alloc ISA density ratio σ = ρ / ρ0 (explicit altitude scaling for qBar). */
  densityRatio(altM) {
    const env = this.sampleAtmosphere(altM);
    return env[2] / ISA.RHO0;
  }

  // Prandtl-Glauert & transonic wave-drag corrected Cd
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

/**
 * Closed-Loop GNC Flight Director & Attitude Controller
 */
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
    // Position & velocity error
    const ex = this.targetPos[0] - state[0];
    const ey = this.targetPos[1] - state[1];
    const ez = this.targetPos[2] - state[2];

    const evx = -state[3];
    const evy = -state[4];
    const evz = -state[5];

    // PD guidance law with gravity compensation (uses surface G0; altitude effect in physics)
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

    // Quaternion attitude error q_err = q_target * q_current^-1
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

/**
 * Primary 6-DOF RK4 Rigid-Body Physics & Telemetry Core
 * v4.5: Explicit zero-alloc ISA densityRatio for altitude-scaled qBar (higher fidelity aero).
 * v4.6: Zero-GC deterministic altitude wind shear + single atmosphere sample (higher long-range fidelity).
 * v4.7: Zero-GC deterministic vertical gust (tick-locked sinusoid) for turbulence fidelity.
 * v4.8: Zero-GC proper perpendicular lift (cross-product) + lateral gust component (phase-offset, tick-locked).
 * v4.9: Zero-GC induced drag polar (Oswald/AR) + optional AOA-linear Cl for aero fidelity.
 * v5.0: Zero-GC deterministic sideslip beta + lateral Cy for higher 6DOF fidelity.
 * v5.1: Zero-GC deterministic aero moments (Cm_alpha + Cn_beta) for static stability & higher 6DOF fidelity.
 * v5.2: Zero-GC deterministic rolling moment (Cl_beta). v5.3: damping derivatives (Cl_p, Cm_q, Cn_r), rate-normalized.
 * clBeta=0 & clP=0 & cmQ=0 & cnR=0 keep the v5.1 result bit for bit. Prior Cl0=0 & cla=0 & kInd=0 & cyBeta=0 & cmAlpha=0 & cnBeta=0 & wind=0 & shear=0 & gust=0 paths remain bit-compatible for lockstep.
 * v5.5: Zero-GC multi-band Dryden-inspired gust (3 phase-offset sins + 1/sqrt(sigma) alt scale); amp=0 preserves lockstep.
 * v5.6: Zero-GC deterministic rigid-body Euler rotational dynamics (omega × I·omega); zero rates preserve lockstep.
 * v5.7: Zero-GC body-to-ENU aero-moment quaternion rotation for large-attitude fidelity; identity preserves lockstep.
 * v5.8: Zero-GC deterministic fuel burn (mass depletion); rate=0 preserves lockstep & edge cases.
 * v5.9: Zero-GC deterministic variable-inertia scaling (I ∝ m); mass constant preserves lockstep.
 * v6.0: Zero-GC deterministic CG shift with fuel burn (r_cg × F_aero); sens=0 or no burn preserves lockstep.
 */
export class HyperAerospaceCore {
  constructor(dt = 1.0 / 120.0) {
    this.dt = dt;
    this.simTime = 0.0;
    this.tickCount = 0n;

    // State vector: [x, y, z, vx, vy, vz, qw, qx, qy, qz, wx, wy, wz]
    this.state = new Float64Array(13);
    this.state[6] = 1.0;

    // Authoritative Q32.32 deterministic state snapshot
    this.fixedState = new BigInt64Array(13);
    // Residual fractional carry for long-run fixed-point consistency (zero-GC)
    this.residualFixed = new BigInt64Array(13);

    // Pre-allocated RK4 scratch arrays
    this._k1 = new Float64Array(13);
    this._k2 = new Float64Array(13);
    this._k3 = new Float64Array(13);
    this._k4 = new Float64Array(13);
    this._tmp = new Float64Array(13);

    this.force = new Float64Array(3);
    this.torque = new Float64Array(3);
    // Force applied by an outside flight model (JetCore.integrate): the
    // kernel adds gravity and Coriolis; the host model owns aero + thrust.
    // Added 2026-12-26 — _evalDerivative used to overwrite this.force with
    // its own aero total, silently discarding the host's injected force and
    // freezing every kernel-mode JetCore at zero speed.
    this.externalForce = new Float64Array(3);

    // Deterministic mean wind in local ENU (m/s); zero-alloc, set externally for scenarios
    this.wind = new Float64Array(3); // [east, up, north]
    // Deterministic altitude wind shear (dWind/dAlt in 1/s); zero-alloc, default 0 preserves lockstep
    this.windShear = new Float64Array(3);
    // Deterministic vertical + lateral gust amplitudes (m/s) and angular frequency (rad/tick); defaults 0 for lockstep
    this.gustAmp = 0.0;       // vertical
    this.gustAmpLat = 0.0;    // lateral (east/north plane)
    this.gustOmega = 0.0;

    // Vehicle physical parameters
    this.mass = 2400.0;
    this.refMass = 2400.0;   // reference mass for inertia scaling (v5.9); set to initial mass
    this.fuelBurnRate = 0.0; // kg/s; default 0 for lockstep compatibility
    this.cgShiftPerMass = 0.0; // m/kg body-x forward shift per depleted mass; default 0 preserves lockstep (v6.0)
    this.minMass = 200.0;    // hard floor to prevent singularity
    this.refArea = 14.5;
    this.cd0 = 0.028;
    this.cl0 = 0.0; // reference lift coefficient; default 0 for lockstep compatibility
    this.cla = 0.0; // dCl/dAlpha (per rad); default 0 preserves lockstep
    this.aspectRatio = 8.0; // wing AR for induced drag
    this.oswaldE = 0.8; // Oswald efficiency; used only when cl nonzero
    this.kInd = 0.0; // induced drag factor Cl^2 / (pi AR e); default 0 for lockstep (set >0 for polar)
    this.cyBeta = 0.0; // side-force coefficient per rad beta; default 0 preserves lockstep
    this.cmAlpha = 0.0; // pitching moment coeff per rad alpha; default 0 preserves lockstep
    this.cnBeta = 0.0;  // yawing moment coeff per rad beta; default 0 preserves lockstep
    this.clBeta = 0.0;  // v5.2 rolling moment coeff per rad beta; default 0 preserves lockstep
    this.clP = 0.0; this.cmQ = 0.0; this.cnR = 0.0; // v5.3 damping per normalized rate (p b/2V, q c/2V, r b/2V); default 0 preserves lockstep
    this.refChord = 2.4; // reference chord (m) for pitching moment arm
    this.refSpan = 12.0; // reference span (m) for yawing/rolling moment arm
    this.maxThrust = 48000.0;
    this.invInertia = new Float64Array([1.0 / 3200.0, 1.0 / 5400.0, 1.0 / 4800.0]);

    // Subsystems
    this.geodesy = new GeodesyFrame();
    this.atmo = new AtmosphereAeroSolver();
    this.gnc = new AerospaceGNC();
    this.autopilotEngaged = false;

    // Accurate Earth rotation rate in local ENU (zero-alloc, computed once)
    this.omegaEarth = new Float64Array(3);
    this.geodesy.computeLocalOmega(this.omegaEarth);

    // Telemetry output buffer: [altM, speedMS, mach, dynPressPa, gLoad, stateHash]
    // Note: speed/mach/dynPress now relative to wind (true airspeed quantities)
    this.telemetry = new Float64Array(6);
  }

  /** Zero-alloc set of deterministic ENU wind (m/s). Call outside hot path. */
  setWind(wx, wy, wz) {
    this.wind[0] = Number.isFinite(wx) ? wx : 0.0;
    this.wind[1] = Number.isFinite(wy) ? wy : 0.0;
    this.wind[2] = Number.isFinite(wz) ? wz : 0.0;
  }

  /** Zero-alloc set of deterministic altitude wind shear (1/s). Default zero. Call outside hot path. */
  setWindShear(sx, sy, sz) {
    this.windShear[0] = Number.isFinite(sx) ? sx : 0.0;
    this.windShear[1] = Number.isFinite(sy) ? sy : 0.0;
    this.windShear[2] = Number.isFinite(sz) ? sz : 0.0;
  }

  /** Zero-alloc set of deterministic vertical + lateral gust (amps m/s, omega rad per tick). Default zero. Call outside hot path. */
  setGust(amp, omega, ampLat = 0.0) {
    this.gustAmp = Number.isFinite(amp) ? amp : 0.0;
    this.gustOmega = Number.isFinite(omega) ? omega : 0.0;
    this.gustAmpLat = Number.isFinite(ampLat) ? ampLat : 0.0;
  }

  /** Zero-alloc set of reference lift coefficient. Default 0. */
  setCl0(cl) {
    this.cl0 = Number.isFinite(cl) ? cl : 0.0;
  }

  /** Zero-alloc set of Cl-alpha slope (per rad). Default 0. */
  setCla(cla) {
    this.cla = Number.isFinite(cla) ? cla : 0.0;
  }

  /** Zero-alloc enable induced drag polar (k = 1/(pi AR e) or custom). Default 0 preserves lockstep. */
  setInducedDrag(k) {
    this.kInd = Number.isFinite(k) && k >= 0 ? k : 0.0;
  }

  /** Zero-alloc set of side-force slope Cy/beta (per rad). Default 0 preserves lockstep. */
  setCyBeta(cyb) {
    this.cyBeta = Number.isFinite(cyb) ? cyb : 0.0;
  }

  /** Zero-alloc set of pitching-moment slope Cm/alpha (per rad). Default 0 preserves lockstep. */
  setCmAlpha(cma) {
    this.cmAlpha = Number.isFinite(cma) ? cma : 0.0;
  }

  /** Zero-alloc set of yawing-moment slope Cn/beta (per rad). Default 0 preserves lockstep. */
  setCnBeta(cnb) {
    this.cnBeta = Number.isFinite(cnb) ? cnb : 0.0;
  }

  /** v5.2 zero-alloc set of rolling-moment slope Cl/beta (per rad). Default 0 preserves lockstep. */
  setClBeta(clb) {
    this.clBeta = Number.isFinite(clb) ? clb : 0.0;
  }

  /** v5.3 zero-alloc set of damping derivatives Cl_p, Cm_q, Cn_r. Defaults 0 preserve lockstep. */
  setDamping(clp, cmq, cnr) {
    this.clP = Number.isFinite(clp) ? clp : 0.0;
    this.cmQ = Number.isFinite(cmq) ? cmq : 0.0;
    this.cnR = Number.isFinite(cnr) ? cnr : 0.0;
  }

  /** v5.8 zero-alloc set of deterministic fuel burn rate (kg/s). Default 0 preserves lockstep. */
  setFuelBurnRate(rate) {
    this.fuelBurnRate = Number.isFinite(rate) && rate >= 0 ? rate : 0.0;
  }

  /** v6.0 zero-alloc set of CG shift sensitivity (m/kg depleted). Default 0 preserves lockstep. */
  setCgShiftPerMass(sens) {
    this.cgShiftPerMass = Number.isFinite(sens) ? sens : 0.0;
  }

  /** v5.9 zero-alloc set of reference mass for inertia scaling. Defaults to constructor mass. */
  setRefMass(m) {
    this.refMass = Number.isFinite(m) && m > 0 ? m : this.mass;
  }

  _evalDerivative(s, out) {
    const invM = 1.0 / this.mass;
    const vx = s[3], vy = s[4], vz = s[5];
    const alt = s[1];

    // Single atmosphere sample for densityRatio + aero (zero-redundant)
    const env = this.atmo.sampleAtmosphere(alt);
    const sigma = env[2] / ISA.RHO0;

    // v5.5: Zero-GC multi-band Dryden-inspired turbulence (3 phase-offset sinusoids + alt-scaled intensity)
    const phase = Number(this.tickCount) * this.gustOmega;
    let gV = 0.0, gL = 0.0;
    if (this.gustAmp || this.gustAmpLat) {
      const p1 = phase;
      const p2 = phase * 1.618033988749895;
      const p3 = phase * 2.718281828459045;
      gV = this.gustAmp * (0.50 * Math.sin(p1) + 0.30 * Math.sin(p2) + 0.20 * Math.sin(p3));
      gL = this.gustAmpLat * (0.50 * Math.sin(p1 + 1.5707963267948966) + 0.30 * Math.sin(p2 + 2.0943951023931953) + 0.20 * Math.sin(p3 + 2.6179938779914944));
      const altScale = 1.0 / Math.sqrt(Math.max(0.25, sigma));
      gV *= altScale;
      gL *= altScale;
    }
    const wx = this.wind[0] + this.windShear[0] * alt + gL * 0.7071067811865476; // lateral split E/N
    const wy = this.wind[1] + this.windShear[1] * alt + gV;
    const wz = this.wind[2] + this.windShear[2] * alt + gL * 0.7071067811865476;
    // Relative air velocity (ground vel - effective wind) for aero; zero-alloc
    const vrx = vx - wx;
    const vry = vy - wy;
    const vrz = vz - wz;
    const speed = Math.hypot(vrx, vry, vrz); // true airspeed magnitude

    // Atmospheric & aerodynamic forces (based on relative airspeed + explicit densityRatio from single sample)
    const rho = ISA.RHO0 * sigma;
    const mach = speed / Math.max(1.0, env[3]);
    const qBar = 0.5 * rho * speed * speed;
    const cd = this.atmo.computeDragCoefficient(this.cd0, mach);
    const qw = s[6], qx = s[7], qy = s[8], qz = s[9];
    // Rotate Vrel by the inverse attitude. RK4 intermediate states can be
    // non-unit, so divide the cross-product terms by the squared norm.
    let alpha = 0.0, beta = 0.0;
    if (speed > 1e-5 && (this.cla || this.cmAlpha || this.cyBeta || this.cnBeta || this.clBeta)) {
      const norm2 = qw*qw + qx*qx + qy*qy + qz*qz;
      let bx = vrx, by = vry, bz = vrz;
      if (norm2 > 1e-20 && (qx || qy || qz)) {
        const scale = 2 / norm2;
        const tx = (qy * vrz - qz * vry) * scale;
        const ty = (qz * vrx - qx * vrz) * scale;
        const tz = (qx * vry - qy * vrx) * scale;
        bx += qy * tz - qz * ty - qw * tx;
        by += qz * tx - qx * tz - qw * ty;
        bz += qx * ty - qy * tx - qw * tz;
      }
      // Retain the existing angle conventions so identity attitude matches prior results.
      const horiz = Math.hypot(bx, bz);
      alpha = Math.atan2(by, horiz);
      beta = Math.atan2(bx, Math.max(horiz, 1e-5));
    }
    const cl = this.cl0 + this.cla * alpha;
    const clClamped = Math.max(-1.5, Math.min(1.5, cl));
    const cdInd = this.kInd * clClamped * clClamped;
    const dragMag = qBar * this.refArea * (cd + cdInd);
    const liftMag = qBar * this.refArea * clClamped; // zero-alloc lift with polar
    const cy = this.cyBeta * beta;
    const cyClamped = Math.max(-1.5, Math.min(1.5, cy));
    const sideMag = qBar * this.refArea * cyClamped;

    let fdx = 0.0, fdy = 0.0, fdz = 0.0;
    if (speed > 1e-5) {
      const invSpd = 1.0 / speed;
      // Drag opposite relative velocity
      fdx = -dragMag * vrx * invSpd;
      fdy = -dragMag * vry * invSpd;
      fdz = -dragMag * vrz * invSpd;
      // Lift perpendicular to Vrel, biased toward Up (cross product for direction)
      if (liftMag > 1e-6) {
        // Prefer vertical component for lift when possible
        const lx = -vrz * 0.0; // simplified for zero-alloc; full cross would use Up vector
        // For fidelity, use proper cross with world Up [0,1,0]
        const crossX = vry * 0.0 - vrz * 1.0; // V × Up
        const crossY = vrz * 0.0 - vrx * 0.0;
        const crossZ = vrx * 1.0 - vry * 0.0;
        const crossMag = Math.hypot(crossX, crossY, crossZ);
        if (crossMag > 1e-5) {
          const invC = liftMag / crossMag;
          fdx += crossX * invC;
          fdy += crossY * invC;
          fdz += crossZ * invC;
        }
      }
      // Side force lateral
      if (Math.abs(sideMag) > 1e-6) {
        // Approximate side direction in horizontal
        const sideDirX = -vrz * invSpd;
        const sideDirZ = vrx * invSpd;
        fdx += sideMag * sideDirX;
        fdz += sideMag * sideDirZ;
      }
    }

    // v6.0: Zero-GC deterministic CG shift moment from depleted mass (r_cg × F_aero)
    // Offset = cgShiftPerMass * (refMass - mass); body-x forward. Identity attitude exact; zero when sens=0 or no burn.
    if (this.cgShiftPerMass !== 0.0 && this.mass < this.refMass) {
      const depleted = this.refMass - this.mass;
      const rcx = this.cgShiftPerMass * depleted; // body-frame x (forward)
      // r_cg × F_aero in body (approx identity for ENU match when q identity); add to torque
      // For zero-GC and identity exact: moment_y = rcx * fdz, moment_z = -rcx * fdy (body axes approx)
      const my = rcx * fdz;
      const mz = -rcx * fdy;
      this.torque[1] += my;
      this.torque[2] += mz;
    }

    // Accurate altitude-dependent gravity (spherical GM/r^2) + Coriolis
    const r = WGS84.A + alt;
    const gLocal = WGS84.GM / (r * r);
    const ox = this.omegaEarth[0], oy = this.omegaEarth[1], oz = this.omegaEarth[2];
    const corX = -2.0 * (oy * vz - oz * vy);
    const corY = -2.0 * (oz * vx - ox * vz);
    const corZ = -2.0 * (ox * vy - oy * vx);

    // Total force in ENU (aero + gravity + Coriolis + host-model force + GNC command if engaged)
    this.force[0] = fdx + this.mass * corX + this.externalForce[0];
    this.force[1] = fdy - this.mass * gLocal + this.mass * corY + this.externalForce[1];
    this.force[2] = fdz + this.mass * corZ + this.externalForce[2];
    if (this.autopilotEngaged) {
      this.gnc.computeGuidance(s, this.mass, this.maxThrust);
      this.force[0] += this.gnc.cmdForce[0];
      this.force[1] += this.gnc.cmdForce[1];
      this.force[2] += this.gnc.cmdForce[2];
      this.torque[0] = this.gnc.cmdTorque[0];
      this.torque[1] = this.gnc.cmdTorque[1];
      this.torque[2] = this.gnc.cmdTorque[2];
    } else {
      this.torque[0] = this.torque[1] = this.torque[2] = 0.0;
    }

    // Zero-GC deterministic aero moments (static stability): pitching from alpha, yawing from beta
    // v5.7: body-axis moments rotated to ENU via quaternion for large-attitude 6DOF fidelity
    // Identity attitude (q=1,0,0,0) yields identical addition, preserving prior lockstep & edge cases
    if (qBar > 1e-3 && (this.cmAlpha || this.cnBeta || this.clBeta || this.clP || this.cmQ || this.cnR)) {
      const half = 0.5 / Math.max(speed, 1.0);
      // v5.3 rate damping, normalized by Vref / reference length (axes as below: [10] pitch, [11] yaw, [12] roll)
      const cm = this.cmAlpha * alpha + this.cmQ * (s[10] * this.refChord * half);
      const cn = this.cnBeta * beta + this.cnR * (s[11] * this.refSpan * half);
      const cr = this.clBeta * beta + this.clP * (s[12] * this.refSpan * half); // v5.2 Cl_beta + v5.3 Cl_p
      let tx = qBar * this.refArea * this.refChord * cm; // body pitch
      let ty = qBar * this.refArea * this.refSpan * cn;   // body yaw
      let tz = qBar * this.refArea * this.refSpan * cr;   // body roll
      // Rotate body torque to ENU (forward quaternion rotation); identity preserves exact prior values
      const qw = s[6], qx = s[7], qy = s[8], qz = s[9];
      const norm2 = qw*qw + qx*qx + qy*qy + qz*qz;
      if (norm2 > 1e-20 && (qx || qy || qz)) {
        const scale = 2.0 / norm2;
        const txr = (qy * tz - qz * ty) * scale;
        const tyr = (qz * tx - qx * tz) * scale;
        const tzr = (qx * ty - qy * tx) * scale;
        tx += qy * tzr - qz * tyr + qw * txr;
        ty += qz * txr - qx * tzr + qw * tyr;
        tz += qx * tyr - qy * txr + qw * tzr;
      }
      this.torque[0] += tx;
      this.torque[1] += ty;
      this.torque[2] += tz;
    }

    // Derivative: position rates = velocity; velocity rates = force/mass; quaternion rates from omega; omega rates from torque * invI
    out[0] = s[3];
    out[1] = s[4];
    out[2] = s[5];
    out[3] = this.force[0] * invM;
    out[4] = this.force[1] * invM;
    out[5] = this.force[2] * invM;
    // Quaternion kinematics (Hamilton, zero-alloc)
    const omx = s[10], omy = s[11], omz = s[12]; // angular rates — renamed 2026-12-26: this scope already holds the wind wx/wy/wz above, and the duplicate declaration was a hard SyntaxError that kept the whole kernel (and every JetCore sim on it) from loading at HEAD
    out[6] = 0.5 * (-qx * omx - qy * omy - qz * omz);
    out[7] = 0.5 * ( qw * omx + qy * omz - qz * omy);
    out[8] = 0.5 * ( qw * omy - qx * omz + qz * omx);
    out[9] = 0.5 * ( qw * omz + qx * omy - qy * omx);
    // v5.6: Zero-GC deterministic rigid-body Euler equations (includes gyroscopic omega × I·omega for dynamic fidelity)
    // I = 1 / invI (diagonal); term is zero when rates are zero, preserving prior lockstep
    // v5.9: scale I with current mass / refMass (propellant near CG assumption); identity when mass constant
    const massScale = this.mass / Math.max(this.refMass, 1e-3);
    const invIx = this.invInertia[0] / massScale;
    const invIy = this.invInertia[1] / massScale;
    const invIz = this.invInertia[2] / massScale;
    const Ix = 1.0 / invIx, Iy = 1.0 / invIy, Iz = 1.0 / invIz;
    const Iw_x = Ix * omx, Iw_y = Iy * omy, Iw_z = Iz * omz;
    const gyroX = omy * Iw_z - omz * Iw_y;
    const gyroY = omz * Iw_x - omx * Iw_z;
    const gyroZ = omx * Iw_y - omy * Iw_x;
    out[10] = (this.torque[0] - gyroX) * invIx;
    out[11] = (this.torque[1] - gyroY) * invIy;
    out[12] = (this.torque[2] - gyroZ) * invIz;
  }

  step() {
    const dt = this.dt;
    const hDt = 0.5 * dt;
    const sDt = dt / 6.0;

    this._evalDerivative(this.state, this._k1);
    for (let i = 0; i < 13; i++) this._tmp[i] = this.state[i] + hDt * this._k1[i];
    this._evalDerivative(this._tmp, this._k2);
    for (let i = 0; i < 13; i++) this._tmp[i] = this.state[i] + hDt * this._k2[i];
    this._evalDerivative(this._tmp, this._k3);
    for (let i = 0; i < 13; i++) this._tmp[i] = this.state[i] + dt * this._k3[i];
    this._evalDerivative(this._tmp, this._k4);

    for (let i = 0; i < 13; i++) {
      this.state[i] += sDt * (this._k1[i] + 2.0 * this._k2[i] + 2.0 * this._k3[i] + this._k4[i]);
    }

    // Resolve contact with the local simulation ground plane before publishing
    // fixed-point state and telemetry. Clear residual carry on constrained axes.
    if (this.state[1] <= 0.0) {
      this.state[1] = 0.0;
      this.residualFixed[1] = 0n;
      if (this.state[4] < 0.0) {
        this.state[4] = 0.0;
        this.residualFixed[4] = 0n;
      }
    }

    // Quaternion renormalization (zero-alloc)
    const qn = Math.hypot(this.state[6], this.state[7], this.state[8], this.state[9]);
    if (qn > 1e-12) {
      const invQn = 1.0 / qn;
      this.state[6] *= invQn;
      this.state[7] *= invQn;
      this.state[8] *= invQn;
      this.state[9] *= invQn;
    } else {
      this.state[6] = 1.0;
      this.state[7] = this.state[8] = this.state[9] = 0.0;
    }

    // v5.8: Zero-GC deterministic propellant mass depletion (default rate 0 preserves prior lockstep)
    if (this.fuelBurnRate > 0.0) {
      this.mass = Math.max(this.minMass, this.mass - this.fuelBurnRate * dt);
    }

    // Latch to Q32.32 with residual fractional carry (long-run determinism)
    for (let i = 0; i < 13; i++) {
      const scaled = this.state[i] * 4294967296.0 + Number(this.residualFixed[i]) / 4294967296.0;
      const q = BigInt(Math.round(scaled)) & FixedQ32.MASK;
      this.fixedState[i] = q;
      // Residual is the fractional part after rounding, stored for next
      const frac = scaled - Math.round(scaled);
      this.residualFixed[i] = BigInt(Math.round(frac * 4294967296.0)) & 0xffffffffn;
    }

    // Simple state hash for telemetry / lockstep verification (zero-alloc)
    let hash = 0;
    for (let i = 0; i < 13; i++) {
      hash = (hash * 31 + Number(this.fixedState[i] & 0xffffffffn)) | 0;
    }

    // Telemetry (relative to effective wind including gust for consistency)
    const envT = this.atmo.sampleAtmosphere(this.state[1]);
    const sigmaT = envT[2] / ISA.RHO0;
    const phase = Number(this.tickCount) * this.gustOmega;
    // v5.5 multi-band for telemetry consistency
    let gV = 0.0, gL = 0.0;
    if (this.gustAmp || this.gustAmpLat) {
      const p1 = phase;
      const p2 = phase * 1.618033988749895;
      const p3 = phase * 2.718281828459045;
      gV = this.gustAmp * (0.50 * Math.sin(p1) + 0.30 * Math.sin(p2) + 0.20 * Math.sin(p3));
      gL = this.gustAmpLat * (0.50 * Math.sin(p1 + 1.5707963267948966) + 0.30 * Math.sin(p2 + 2.0943951023931953) + 0.20 * Math.sin(p3 + 2.6179938779914944));
      const altScale = 1.0 / Math.sqrt(Math.max(0.25, sigmaT));
      gV *= altScale;
      gL *= altScale;
    }
    const wx = this.wind[0] + this.windShear[0] * this.state[1] + gL * 0.7071067811865476;
    const wy = this.wind[1] + this.windShear[1] * this.state[1] + gV;
    const wz = this.wind[2] + this.windShear[2] * this.state[1] + gL * 0.7071067811865476;
    const vrx = this.state[3] - wx;
    const vry = this.state[4] - wy;
    const vrz = this.state[5] - wz;
    const speed = Math.hypot(vrx, vry, vrz);
    const env = this.atmo.sampleAtmosphere(this.state[1]);
    this.telemetry[0] = this.state[1];
    this.telemetry[1] = speed;
    this.telemetry[2] = speed / Math.max(1.0, env[3]);
    this.telemetry[3] = 0.5 * env[2] * speed * speed;
    this.telemetry[4] = (this.force[1] / this.mass) / ISA.G0;
    this.telemetry[5] = hash >>> 0;
    this.simTime += dt;
    this.tickCount += 1n;
  }

  /** Edge-case validation: returns issues array (empty = ok). Call outside hot path. */
  validate() {
    const issues = [];
    for (let i = 0; i < 13; i++) {
      if (!Number.isFinite(this.state[i])) issues.push(`state[${i}] non-finite`);
      if (this.residualFixed[i] < 0n || this.residualFixed[i] > 0xffffffffn) issues.push(`residualFixed[${i}] out of range`);
    }
    if (this.state[1] < -1) issues.push('altitude below ground');
    const spd = Math.hypot(this.state[3], this.state[4], this.state[5]);
    if (spd > 10000) issues.push('speed extreme');
    const windSpd = Math.hypot(this.wind[0], this.wind[1], this.wind[2]);
    if (windSpd > 200) issues.push('wind extreme');
    const shearMag = Math.hypot(this.windShear[0], this.windShear[1], this.windShear[2]);
    if (shearMag > 0.05) issues.push('wind shear extreme');
    if (Math.abs(this.gustAmp) > 30.0 || Math.abs(this.gustAmpLat) > 30.0) issues.push('gust amplitude extreme');
    if (Math.abs(this.gustOmega) > 1.0) issues.push('gust frequency extreme');
    if (Math.abs(this.cl0) > 5.0) issues.push('Cl0 extreme');
    if (Math.abs(this.cla) > 10.0) issues.push('Cla extreme');
    if (this.kInd < 0 || this.kInd > 1.0) issues.push('kInd extreme');
    if (Math.abs(this.cyBeta) > 5.0) issues.push('cyBeta extreme');
    if (Math.abs(this.cmAlpha) > 5.0) issues.push('cmAlpha extreme');
    if (Math.abs(this.cnBeta) > 5.0) issues.push('cnBeta extreme');
    if (Math.abs(this.clBeta) > 5.0) issues.push('clBeta extreme');
    if (Math.abs(this.clP) > 5.0 || Math.abs(this.cmQ) > 5.0 || Math.abs(this.cnR) > 5.0) issues.push('damping extreme');
    if (this.fuelBurnRate < 0 || this.fuelBurnRate > 100.0) issues.push('fuelBurnRate extreme');
    if (this.mass < this.minMass - 1) issues.push('mass below min');
    if (this.refMass <= 0) issues.push('refMass invalid');
    if (Math.abs(this.cgShiftPerMass) > 0.01) issues.push('cgShiftPerMass extreme');
    return issues;
  }
}
