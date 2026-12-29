/**
 * Blueback STRATUS SJ50 — personal-jet flight core.
 * Built from Howard's SF50-class envelope notes: ~2,722 kg MTOW, 18 m² wing, ~8.2 kN single turbofan
 * with asymmetric spool lag (up 1.8 s / down 1.2 s), flap lift/drag steps, gear drag, ISA density,
 * ~67 kt full-flap stall, and a ballistic airframe parachute.
 *
 *  - Translational motion is honest: lift, drag, side force, thrust and gravity integrated with RK4.
 *  - Rotation is a rate-command stick (the "fly-by-wire" feel games need): stick = pitch/roll rate,
 *    neutral stick holds attitude, the rudder auto-coordinates turns. A stall breaks that: lift
 *    collapses and the nose drops on its own until you lower it and add power.
 *  - Ground: gear on the runway, nose-wheel steering, brakes, rotation, touchdown scoring.
 *  - Autopilot: HDG/ALT/SPD hold and NAV direct to a point; AUTOLAND flies a 3° approach, flares and stops.
 *  - From Howard's blade-element notes: a 3D wind field (steady wind, boundary-layer shear, gusts) so you fly
 *    through moving air; Wieselsberger ground effect within a wingspan of the ground; Prandtl-Glauert Mach
 *    correction on lift; the dorsal engine's nose-down pitch coupling on throttle bursts; asymmetric wing drop
 *    in a stall with roll or yaw (an incipient spin — nose down and opposite rudder to recover); 120 Hz physics.
 *
 *  - Aerospace kernel (opt-in, `new JetCore(type, { kernel: true })`; Blueback Estates flies it): Howard's
 *    HyperAerospaceCore integrates the translation on its RK4 solver with its own 1/r² gravity and Earth-rate
 *    Coriolis, the 1976 standard atmosphere gives density, temperature and the speed of sound above and below the
 *    tropopause, and its transonic curve adds drag rise past Mach 0.75. Built on public aerospace models; a game,
 *    not flight training.
 *
 * Frame: Three.js world, Y up. The jet's nose is -Z in body axes; heading 0 = north = -Z world.
 * Units SI. No DOM: the page, the tests and the autopilot all drive the same core.
 */
import * as THREE from './three.module.js';
import { HyperAerospaceCore, ISA } from './aerospace-core.js';

export const KT = 1.94384, FT = 3.28084, G = 9.80665;
/**
 * The hangar: every aircraft flies the same core with its own numbers.
 * thrust: jets = N1² × maxThrust (spool lag); props = power-limited: min(static thrust, η·P / V), so thrust falls with speed.
 * vr rotate, vapp final approach, vcruise, ceiling (ft); pitchRate / rollRate shape the stick feel.
 */
const base = { cd0: 0.026, k: 0.052, stallAlpha: 0.27, flapCL: 0.38, flapCD: 0.048, gearCD: 0.024, retract: true, caps: false, pitchRate: 0.32, rollRate: 1.25, spoolUp: 1.8, spoolDown: 1.2, span: 11.8, eye: [-0.3, 2.0, -2.05] };
// Fidelity correction (2026-12-26, Chamber Flight Grade 3 battery): the Mule's
// documented Vr (62 kt) sat below the model's own stall speed for its weight and
// wing (~70 kt) — it could not lift at Vr at any technique; corrected to 76 kt.
// The Longbow's Vr (118 kt) measured 127.5 kt at liftoff (+8.05%, outside the +8%
// band); corrected to 124 kt. Both corrections are pinned by the battery in
// chamber-flight.js, which fails if liftoff drifts from Vr again.
export const AIRCRAFT = Object.freeze({
  sj50: Object.freeze({ ...base, id: 'sj50', name: 'STRATUS SJ50', kind: 'Personal jet', radio: 'Vision jet', seats: 7, mass: 2722, wingArea: 18, maxThrust: 8200, gearHeight: 1.35, vr: 85 / KT, vapp: 88 / KT, vcruise: 300 / KT, ceiling: 31000, caps: true, span: 11.8,
    blurb: 'Single-engine personal jet with the engine on its back, a whole-airframe parachute and a glass cockpit. The way to cross Missouri.' }),
  skylark: Object.freeze({ ...base, id: 'skylark', name: 'SKYLARK 172', kind: 'Piston trainer', radio: 'Skylark', seats: 4, mass: 1110, wingArea: 16.2, maxThrust: 2900, power: 119000, gearHeight: 1.05, retract: false, gearCD: 0.018, cd0: 0.031, k: 0.045, vr: 55 / KT, vapp: 65 / KT, vcruise: 120 / KT, ceiling: 13000, pitchRate: 0.42, rollRate: 1.1, spoolUp: 0.6, spoolDown: 0.5, span: 11, eye: [-0.3, 1.75, -0.6],
    blurb: 'High-wing four-seater. Slow, forgiving, fixed gear — the best way to learn the stick, the flaps and the landing flare.' }),
  mule: Object.freeze({ ...base, id: 'mule', name: 'MULE 100', kind: 'Turboprop utility', radio: 'Mule', seats: 10, mass: 3290, wingArea: 22.3, maxThrust: 12500, power: 560000, gearHeight: 1.35, retract: false, gearCD: 0.022, cd0: 0.034, vr: 76 / KT, vapp: 78 / KT, vcruise: 170 / KT, ceiling: 25000, pitchRate: 0.36, rollRate: 1.0, spoolUp: 1.0, spoolDown: 0.8, span: 13.7, eye: [-0.35, 2.25, -1.2],
    blurb: 'Big-tired, big-winged bush plane. Hauls ten, lands short on grass, climbs like an elevator. Fixed gear.' }),
  redtail: Object.freeze({ ...base, id: 'redtail', name: 'RED TAIL', kind: 'WWII fighter', radio: 'Red Tail', seats: 1, mass: 4100, wingArea: 21.8, maxThrust: 17000, power: 1110000, gearHeight: 1.45, cd0: 0.021, k: 0.06, vr: 100 / KT, vapp: 105 / KT, vcruise: 330 / KT, ceiling: 35000, pitchRate: 0.55, rollRate: 2.4, spoolUp: 0.7, spoolDown: 0.6, span: 11.3, eye: [0, 2.25, 0.2],
    blurb: 'A silver propeller fighter with its tail painted red, in honor of the Tuskegee Airmen of the 332nd Fighter Group. Rolls fast and climbs hard.' }),
  longbow: Object.freeze({ ...base, id: 'longbow', name: 'LONGBOW 7', kind: 'Midsize business jet', radio: 'Longbow', seats: 9, mass: 16000, wingArea: 48.5, maxThrust: 58000, gearHeight: 1.6, cd0: 0.022, k: 0.05, vr: 124 / KT, vapp: 122 / KT, vcruise: 440 / KT, ceiling: 45000, pitchRate: 0.26, rollRate: 0.9, spoolUp: 2.4, spoolDown: 1.6, span: 21, eye: [-0.45, 2.35, -6.6], flapCL: 0.5,
    blurb: 'Two engines, swept wings, a cabin for nine. The fastest thing in the hangar — and the longest landing. Use all 1,200 m.' }),
});
export const SJ50 = AIRCRAFT.sj50;

/** ISA density, sea level to the tropopause. */
export function airDensity(h) { const T = 288.15 - 0.0065 * Math.max(0, Math.min(11000, h)); return 1.225 * Math.pow(T / 288.15, 4.2561); }
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = THREE.MathUtils.clamp;

export class JetCore {
  constructor(type = 'sj50', { kernel = false } = {}) {
    this.ac = AIRCRAFT[type] || AIRCRAFT.sj50;
    if (kernel) { // kept off the run record's walk (its scratch arrays would crowd it); its Q32.32 hash goes in instead
      const aero = new HyperAerospaceCore(1 / 120); aero.mass = this.ac.mass; aero.refArea = this.ac.wingArea; aero.maxThrust = this.ac.maxThrust; aero.cd0 = 0; // the polar below carries the drag
      Object.defineProperty(this, 'aero', { value: aero, enumerable: false });
      this.aeroHash = 0; this.rho = ISA.RHO0; this.sos = 340.29; this.tempK = ISA.T0; this.machTrue = 0;
    }
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.heading = 0; this.pitch = 0; this.roll = 0;   // radians; heading clockwise from north (-Z)
    this.q = new THREE.Quaternion();
    this.rates = new THREE.Vector3();                  // actual pitch, roll, yaw rates (rad/s)
    this.n1 = 0.22; this.throttle = 0;                 // N1 fraction (idle 22%), lever 0..1
    this.flaps = 0; this.gear = true; this.brakes = false; this.caps = false;
    this.onGround = true; this.crashed = false; this.alpha = 0; this.stall = false;
    this.ground = () => 0;                             // terrain height under (x, z)
    this.touchdown = null;                             // { fpm, kt, onRunway, grade }
    this.ap = null;                                    // autopilot state, see setAutopilot
    this.wind = { dir: 270 * Math.PI / 180, kt: 8, gust: 1 }; // FROM direction (radians, true), knots, gust factor 0..2
    this.msl0 = 0;                                     // ground elevation above sea level (m): density and altimeter use MSL
    this.t = 0; this.spin = 0; this.groundEffect = false; this.mach = 0;
    this._w = new THREE.Vector3(); this._va = new THREE.Vector3();
    this._fb = new THREE.Vector3(); this._vb = new THREE.Vector3(); this._qi = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ');
    // Zero-allocation RK4 / rate-command / ground-roll scratch (120 Hz aerospace ticks)
    this._want = new THREE.Vector3();
    this._a1 = new THREE.Vector3(); this._a2 = new THREE.Vector3(); this._a3 = new THREE.Vector3(); this._a4 = new THREE.Vector3();
    this._v2 = new THREE.Vector3(); this._v3 = new THREE.Vector3(); this._v4 = new THREE.Vector3();
    this._dv = new THREE.Vector3(); this._vOld = new THREE.Vector3(); this._fwd = new THREE.Vector3();
    // Zero-allocation command and guidance scratch (eliminates per-tick object literals in 120 Hz path)
    this._cmd = { pitch: 0, roll: 0, yaw: 0 };
    this._apOut = { pitch: 0, roll: 0, yaw: 0 };
    this._guide = { hdg: 0, alt: 0, spd: 0, path: null };
    this.updateQuat();
  }
  /** Park on the ground at (x, z) pointing `heading`. */
  place(x, z, heading) {
    this.pos.set(x, this.ground(x, z) + this.ac.gearHeight, z); this.vel.set(0, 0, 0); this.heading = heading; this.pitch = 0; this.roll = 0;
    this.rates.set(0, 0, 0); this.onGround = true; this.crashed = false; this.caps = false; this.gear = true; this.touchdown = null; this.n1 = 0.22; this.throttle = 0; this.updateQuat();
  }
  /** Air at the jet's height above sea level from the kernel's 1976 standard atmosphere: temperature, density, speed of sound. */
  airData() { const e = this.aero.atmo.sampleAtmosphere(this.pos.y + this.msl0); this.tempK = e[0]; this.rho = e[2]; this.sos = e[3]; return this; }
  /** Puts the jet's position, velocity and attitude into the kernel's state (x east, y above sea level, z south; quaternion w, x, y, z). */
  syncAero() {
    const s = this.aero.state; s[0] = this.pos.x; s[1] = this.pos.y + this.msl0; s[2] = this.pos.z; s[3] = this.vel.x; s[4] = this.vel.y; s[5] = this.vel.z;
    s[6] = this.q.w; s[7] = this.q.x; s[8] = this.q.y; s[9] = this.q.z; s[10] = s[11] = s[12] = 0; // the stick's rate command turns the jet; the kernel carries the attitude, not its own spin
  }
  updateQuat() { this._e.set(this.pitch, -this.heading, -this.roll, 'YXZ'); this.q.setFromEuler(this._e); }
  get ias() { return this.air().length(); }          // airspeed (through the air)
  get gs() { return Math.hypot(this.vel.x, this.vel.z); } // ground speed
  get msl() { return this.pos.y + this.msl0; }
  get agl() { return this.pos.y - this.ground(this.pos.x, this.pos.z) - this.ac.gearHeight; }
  get track() { return Math.atan2(this.vel.x, -this.vel.z); }

  /** Wind (m/s, world) at a point: steady wind + shear near the ground + gusts that move with time. */
  windAt(pos, t, out = this._w) {
    const w = this.wind, agl = Math.max(0, pos.y - this.ground(pos.x, pos.z));
    const shear = clamp(0.35 + agl / 300, 0.35, 1.25), sp = w.kt / KT * shear;
    const g = w.gust * clamp(agl / 60, 0.2, 1);
    const gx = Math.sin(pos.x * 0.0031 + t * 0.9) * Math.cos(pos.z * 0.0027 + t * 0.4) * 2.2 * g;
    const gy = Math.sin(pos.x * 0.005 + pos.z * 0.005 + t * 1.6) * 0.9 * g;
    const gz = Math.cos(pos.z * 0.0029 + t * 0.7) * 1.9 * g;
    // wind blowing FROM w.dir travels toward w.dir + 180°
    return out.set(-Math.sin(w.dir) * sp + gx, gy, Math.cos(w.dir) * sp + gz);
  }
  /** Airspeed vector (velocity through the air). */
  air(vel = this.vel, pos = this.pos) { return this._va.copy(vel).sub(this.windAt(pos, this.t)); }
  get tas() { return this.air().length(); }

  /** World acceleration at a given velocity (the RK4 stage function). */
  accel(pos, vel, out) {
    const k = this.aero, rho = k ? this.rho : airDensity(pos.y + this.msl0), m = this.ac.mass, T0 = 288.15 - 0.0065 * clamp(pos.y + this.msl0, 0, 11000);
    const air = this.onGround ? this._va.copy(vel).sub(this.windAt(pos, this.t)).setY(0) : this._va.copy(vel).sub(this.windAt(pos, this.t));
    this._qi.copy(this.q).invert(); const vb = this._vb.copy(air).applyQuaternion(this._qi);
    const V = vb.length(), u = Math.max(0.1, -vb.z), w = vb.y;
    const alpha = V < 1 ? 0 : Math.atan2(-w, u), beta = V < 1 ? 0 : Math.asin(clamp(vb.x / V, -1, 1));
    const stall = !this.onGround && Math.abs(alpha) > this.ac.stallAlpha;
    const machT = V / (k ? this.sos : Math.sqrt(1.4 * 287.05 * T0)), mach = Math.min(0.85, machT), pg = 1 / Math.sqrt(1 - mach * mach); // Prandtl-Glauert
    const agl = pos.y - this.ground(pos.x, pos.z) - this.ac.gearHeight, hb = Math.max(0.05, agl / this.ac.span);
    const phi = hb < 1 ? (16 * hb) ** 2 / (1 + (16 * hb) ** 2) : 1;                                      // Wieselsberger ground effect
    const clLin = (0.24 + 4.95 * alpha + this.flaps * this.ac.flapCL * 0.5) * pg, clPost = 0.45 * Math.sin(2 * alpha);
    const blend = THREE.MathUtils.smoothstep(Math.abs(alpha), this.ac.stallAlpha - 0.03, this.ac.stallAlpha + 0.05);
    const cl = this.onGround ? clLin : THREE.MathUtils.lerp(clLin, clPost, blend);
    const cd = this.ac.cd0 + this.ac.k * cl * cl * phi + this.flaps * this.ac.flapCD * 0.5 + (this.gear ? this.ac.gearCD : 0) + (stall ? 0.4 * Math.sin(alpha) ** 2 : 0)
      + (k && machT > 0.75 ? k.atmo.computeDragCoefficient(this.ac.cd0, machT) - k.atmo.computeDragCoefficient(this.ac.cd0, 0.75) : 0); // the kernel's transonic drag rise
    this.mach = mach; if (k) this.machTrue = machT; this.groundEffect = phi < 0.85;
    const qS = 0.5 * rho * V * V * this.ac.wingArea;
    const L = qS * cl, D = qS * cd, Y = qS * -0.85 * beta, T = this.ac.power ? this.n1 * Math.min(this.ac.maxThrust, 0.8 * this.ac.power / Math.max(V, 5)) * (rho / 1.225) ** 0.8 : this.n1 * this.n1 * this.ac.maxThrust * (rho / 1.225) ** 0.7;
    const fb = this._fb.set(Y, L * Math.cos(alpha) + D * Math.sin(alpha) + T * 0.052, -T + D * Math.cos(alpha) - L * Math.sin(alpha));
    out.copy(fb.applyQuaternion(this.q)).divideScalar(m); out.y -= G;
    this.alpha = alpha; this.stall = stall; this.lift = L;
    return out;
  }

  /**
   * input: { pitch, roll, yaw  (-1..1 stick/rudder; pitch +1 = nose UP), throttle (0..1 lever, optional), brakes }
   */
  step(dt, input = {}) {
    const n = Math.max(1, Math.ceil(dt / (1 / 120) - 1e-6));
    for (let i = 0; i < n; i++) this.tick(dt / n, input);
  }
  tick(dt, input = {}) {
    if (this.crashed) return;
    this.t += dt;
    if (input.throttle !== undefined) this.throttle = clamp(input.throttle, 0, 1);
    this.brakes = !!input.brakes;
    let cmd = this._cmd;
    cmd.pitch = input.pitch || 0; cmd.roll = input.roll || 0; cmd.yaw = input.yaw || 0;
    if (this.ap) cmd = this.autopilot(dt, cmd);
    // turbofan spool: N1 follows the lever (idle 22%) slower up than down
    const n1Cmd = 0.22 + 0.78 * this.throttle, tau = n1Cmd > this.n1 ? this.ac.spoolUp : this.ac.spoolDown, n1Was = this.n1;
    this.n1 += (n1Cmd - this.n1) * Math.min(1, dt / tau); this.n1Rate = (this.n1 - n1Was) / Math.max(dt, 1e-4);

    if (this.caps) { // airframe parachute: forward speed bleeds off, ~8 m/s sink, wings come level
      this.vel.x *= Math.exp(-1.4 * dt); this.vel.z *= Math.exp(-1.4 * dt); this.vel.y += (-8.2 - this.vel.y) * 2.5 * dt;
      this.roll *= Math.exp(-2 * dt); this.pitch += (-0.05 - this.pitch) * dt; this.pos.addScaledVector(this.vel, dt); this.updateQuat();
      this.groundContact(dt); return;
    }

    if (this.aero) this.airData();
    // rotation: rate command
    const V = this.ias, auth = clamp(V / (this.ac.vr * 0.9), 0.15, 1);
    const want = this._want.set(cmd.pitch * this.ac.pitchRate * auth, cmd.roll * this.ac.rollRate * auth, 0);
    if (this.onGround) {
      want.y = 0; this.roll *= Math.exp(-6 * dt);
      if (V < this.ac.vr * 0.92 && cmd.pitch > 0) want.x = 0; // can't rotate before Vr
      want.z = cmd.yaw * clamp(V / 12, 0, 1) * 0.35;    // nose-wheel steering
    } else {
      // coordinated turn + a little rudder
      want.z = (G * Math.tan(clamp(this.roll, -1.2, 1.2))) / Math.max(30, V) + cmd.yaw * 0.08;
      if (this.stall) {                                  // stall break: the nose drops …
        want.x = Math.min(want.x, -0.35);
        // … and with roll or yaw in it, the low wing stalls first: an incipient spin until you unload and use opposite rudder
        const drive = this.rates.y * 0.8 + cmd.yaw * 0.6 + cmd.roll * 0.3;
        if (Math.abs(drive) > 0.15 || Math.abs(this.spin) > 0.2) this.spin = clamp(this.spin + Math.sign(drive || this.spin) * dt * 1.2 - Math.sign(this.spin) * Math.max(0, -cmd.pitch + 0.2) * Math.max(0, -cmd.yaw * Math.sign(this.spin)) * dt * 3, -1.6, 1.6);
        want.y += this.spin * 1.4; want.z += this.spin * 0.6;
      } else this.spin *= Math.exp(-2 * dt);
      want.x -= Math.max(0, this.n1Rate || 0) * 0.08;   // dorsal engine above the CG: power bursts pitch the nose down
      if (!this.stall && Math.abs(this.spin) < 0.1 && Math.abs(cmd.roll) < 0.05 && Math.abs(this.roll) < 0.06) want.y = -this.roll * 1.5; // wings-level hold near level
    }
    this.rates.lerp(want, Math.min(1, dt * 5));
    this.pitch = clamp(this.pitch + this.rates.x * dt, -1.2, 1.3);
    this.roll = wrapPi(this.roll + this.rates.y * dt); this.roll = clamp(this.roll, -1.4, 1.4);
    this.heading = wrapPi(this.heading + this.rates.z * dt);
    if (this.onGround) this.pitch = clamp(this.pitch, 0, 0.24);
    this.updateQuat();

    // translation: RK4 on velocity/position (attitude held over the step) — zero-allocation
    const a1 = this.accel(this.pos, this.vel, this._a1);
    this._v2.copy(this.vel).addScaledVector(a1, dt / 2);
    const a2 = this.accel(this.pos, this._v2, this._a2);
    this._v3.copy(this.vel).addScaledVector(a2, dt / 2);
    const a3 = this.accel(this.pos, this._v3, this._a3);
    this._v4.copy(this.vel).addScaledVector(a3, dt);
    const a4 = this.accel(this.pos, this._v4, this._a4);
    this._dv.copy(a1).add(this._a2.multiplyScalar(2)).add(this._a3.multiplyScalar(2)).add(a4).multiplyScalar(dt / 6);
    if (this.aero) this.integrate(dt, this._dv);
    else {
      this._vOld.copy(this.vel);
      this.vel.add(this._dv);
      this.pos.addScaledVector(this._vOld.add(this.vel).multiplyScalar(0.5), dt);
    }
    if (this.onGround) this.groundRoll(dt);
    this.groundContact(dt);
    // Edge-case robustness: clamp / recover from non-finite states (NaN, Inf) without allocation
    if (!Number.isFinite(this.pos.x) || !Number.isFinite(this.pos.y) || !Number.isFinite(this.pos.z) ||
        !Number.isFinite(this.vel.x) || !Number.isFinite(this.vel.y) || !Number.isFinite(this.vel.z) ||
        !Number.isFinite(this.pitch) || !Number.isFinite(this.roll) || !Number.isFinite(this.heading)) {
      this.vel.set(0, 0, 0);
      this.rates.set(0, 0, 0);
      this.pitch = clamp(this.pitch, -1.2, 1.3) || 0;
      this.roll = clamp(this.roll, -1.4, 1.4) || 0;
      this.heading = wrapPi(this.heading) || 0;
      if (!Number.isFinite(this.pos.y)) this.pos.y = this.ground(this.pos.x || 0, this.pos.z || 0) + this.ac.gearHeight;
    }
  }

  /**
   * The kernel moves the jet: lift, drag, side force and thrust (the RK4-averaged aerodynamic acceleration above, less
   * standard gravity) go in as a force; the kernel's RK4 adds its own gravity for the height and the Coriolis of the
   * turning Earth, then the jet takes the kernel's position and velocity. The ground and the tyres still act after it.
   */
  integrate(dt, dv) {
    const c = this.aero, m = this.ac.mass, inv = 1 / dt;
    this.syncAero();
    // Through the kernel's externalForce channel (2026-12-26): writing
    // c.force here never survived — _evalDerivative overwrites it with its
    // own aero total before integrating, which froze kernel-mode flight.
    c.externalForce[0] = m * dv.x * inv; c.externalForce[1] = m * (dv.y * inv + G); c.externalForce[2] = m * dv.z * inv;
    c.torque[0] = c.torque[1] = c.torque[2] = 0; c.dt = dt; c.step();
    const s = c.state; this.pos.set(s[0], s[1] - this.msl0, s[2]); this.vel.set(s[3], s[4], s[5]); this.aeroHash = c.telemetry ? c.telemetry[5] : 0; // fail soft: a kernel without telemetry must never throw mid-flight
  }

  groundRoll(dt) {
    // tyres: no sideways slide, rolling + brake friction along the nose
    const fwd = this._fwd.set(Math.sin(this.heading), 0, -Math.cos(this.heading));
    let along = this.vel.dot(fwd);
    const mu = this.brakes ? 0.45 : 0.02, dec = mu * G * dt;
    along = Math.abs(along) <= dec ? 0 : along - Math.sign(along) * dec;
    const vy = this.vel.y; this.vel.copy(fwd.multiplyScalar(along)); this.vel.y = vy;
  }

  groundContact(dt) {
    const gy = this.ground(this.pos.x, this.pos.z) + this.ac.gearHeight, below = this.pos.y <= gy;
    if (!below) { if (this.onGround && this.pos.y > gy + 0.3) this.onGround = false; return; }
    if (!this.onGround) { // touching down
      const fpm = -this.vel.y * 196.85, kt = this.ias * KT;
      const bad = (!this.gear && this.ac.retract) || fpm > 1500 || Math.abs(this.roll) > 0.35 || this.pitch < -0.22;
      if (this.caps) this.touchdown = { fpm, kt, grade: 'CAPS — down under canopy', ok: true };
      else if (bad) { this.crashed = true; this.touchdown = { fpm, kt, grade: !this.gear ? 'GEAR UP — belly landing' : 'CRASH', ok: false }; this.vel.set(0, 0, 0); }
      else this.touchdown = { fpm, kt, ok: true, grade: fpm < 180 ? 'BUTTER' : fpm < 400 ? 'SMOOTH' : fpm < 800 ? 'FIRM' : 'HARD' };
    }
    this.pos.y = gy; if (this.vel.y < 0) this.vel.y = 0; this.onGround = true;
  }

  /* ---------------- autopilot / autoland ---------------- */
  /** mode: 'hold' (hdg, alt, spd), 'nav' ({x,z} target, alt, spd), 'land' (runway) or null. */
  setAutopilot(ap) { this.ap = ap ? { ...ap, iErr: 0 } : null; }
  autopilot(dt, manual) {
    const ap = this.ap, V = this.ias, out = this._apOut;
    out.pitch = 0; out.roll = 0; out.yaw = 0;
    if (Math.abs(manual.pitch) > 0.4 || Math.abs(manual.roll) > 0.4) { this.ap = null; this.apDisc = true; return manual; } // stick override disconnects
    let hdg = ap.hdg ?? this.heading, alt = ap.alt ?? this.pos.y, spd = ap.spd ?? this.ac.vcruise, path = null;
    if (ap.mode === 'nav' && ap.to) hdg = Math.atan2(ap.to.x - this.pos.x, -(ap.to.z - this.pos.z));
    if (ap.mode === 'land') ({ hdg, alt, spd, path } = this.landGuidance(ap.rwy));
    if (this.onGround && ap.mode !== 'land') { // auto-takeoff: full power, rotate at Vr, gear up at 300 ft
      this.throttle = 1; out.yaw = clamp(wrapPi(hdg - this.heading) * 3, -1, 1);
      if (V > this.ac.vr) out.pitch = clamp((0.16 - this.pitch) * 6, -1, 1);
      return out;
    }
    if (ap.mode === 'land' && this.onGround) { const g = this.gs; this.throttle = 0; this.brakes = g > 1; out.yaw = clamp(wrapPi(hdg - this.heading) * 3, -1, 1); out.pitch = clamp((0 - this.pitch) * 4, -1, 1); if (g < 1) this.ap = null; return out; }
    if (this.agl > 90 && this.gear && ap.mode !== 'land' && this.ac.retract) this.gear = false;
    if (this.agl > 150 && this.flaps && ap.mode !== 'land' && V > 70) this.flaps = 0; // clean up after takeoff
    // lateral: heading → bank (max 25°)
    const bank = clamp(wrapPi(hdg - this.heading) * 1.6, -0.44, 0.44);
    out.roll = clamp((bank - this.roll) * 3, -1, 1);
    // vertical: altitude → flight-path angle (or the glide path)
    const gamma = path ?? clamp((alt - this.pos.y) * 0.004, -0.11, 0.12);
    const curGamma = Math.asin(clamp(this.vel.y / Math.max(V, 1), -1, 1));
    out.pitch = clamp((gamma - curGamma) * 5 + (gamma - curGamma) * 0, -1, 1);
    // auto-throttle
    const e = spd - V; ap.iErr = clamp(ap.iErr + e * dt, -60, 60);
    this.throttle = clamp(0.45 + e * 0.06 + ap.iErr * 0.006 + Math.max(0, gamma) * 3, 0, 1);
    return out;
  }
  /** Runway: { x, z, heading (landing direction), length }. Threshold at (x,z) - half length along heading. */
  landGuidance(r) {
    const fx = Math.sin(r.heading), fz = -Math.cos(r.heading);
    const thx = r.x - fx * r.length * 0.38, thz = r.z - fz * r.length * 0.38;   // aim point ~12% down the runway
    const dx = this.pos.x - thx, dz = this.pos.z - thz;
    const along = -(dx * fx + dz * fz);                                          // metres before the aim point
    const right = dx * -fz + dz * fx;                                            // + = right of the centreline
    const gy = this.ground(thx, thz) + this.ac.gearHeight, h = this.pos.y - gy, ap = this.ap || (this._fd ||= {});
    const sc = Math.max(1, this.ac.vapp / (88 / KT));           // faster airplanes get a longer, gentler final
    const g = this._guide;
    // join a 7 km final from wherever we are: fly to the intercept fix first unless already lined up behind the runway
    if (!ap.final) {
      const lined = along > 6000 && along < 12000 && Math.abs(right) < along * 0.2 && h < along * 0.0524 + 150 && Math.abs(wrapPi(this.heading - r.heading)) < 1.2;
      const ix = thx - fx * 7000 * sc, iz = thz - fz * 7000 * sc, di = Math.hypot(ix - this.pos.x, iz - this.pos.z);
      if (lined || di < 1200 * sc) ap.final = true;
      else {
        g.hdg = Math.atan2(ix - this.pos.x, -(iz - this.pos.z));
        g.alt = gy + clamp((di - 4000) * 0.055, 380, Math.max(380, this.pos.y - gy));
        g.spd = di > 15000 ? Math.min(this.ac.vcruise, 250 / KT) : this.ac.vapp * 1.7;
        g.path = null;
        return g;
      }
    }
    if (along < 250 && h > 45) { ap.final = false; ap.goArounds = (ap.goArounds || 0) + 1; if (this.ap) { this.gear = false; this.flaps = 1; }
      g.hdg = r.heading; g.alt = gy + 450; g.spd = this.ac.vapp * 1.6; g.path = 0.08;
      return g; } // too high: go around
    if (this.ap) { if (along < 4000) { this.flaps = 2; this.gear = true; } else if (along < 7500) this.flaps = Math.max(this.flaps, 1); } // only the autopilot moves your levers
    const hdg = r.heading - clamp(right * 0.0025 / sc, -0.6, 0.6);
    if (h < 8) {
      g.hdg = r.heading - clamp(right * 0.002, -0.05, 0.05); g.alt = gy; g.spd = this.ac.vapp * 0.75; g.path = -0.006 * sc * sc;
      return g; }   // flare (firmer for fast airplanes: no floating)
    const target = Math.max(0, along) * 0.0524;                                  // 3° glide path
    const path = h > target + 30 ? -0.09 : clamp(-0.0524 + (target - h) * 0.004, -0.09, 0.01);
    g.hdg = hdg; g.alt = gy; g.spd = along < 4000 ? this.ac.vapp : this.ac.vapp * 1.5; g.path = path;
    return g;
  }
}
