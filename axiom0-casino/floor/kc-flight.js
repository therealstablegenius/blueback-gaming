/**
 * Kansas City in 3D on Howard's aerospace kernel. The Apex 300 (Fly mode) and the paraglider move on a HyperAerospaceCore:
 * every move is integrated by its RK4 solver (with its own 1/r² gravity and Earth-rate Coriolis), and the 1976 standard
 * atmosphere gives the air at your height above sea level: density, temperature, speed of sound, Mach and dynamic pressure.
 * The game still decides where you want to go (its controls, walls, roofs and the map edge stay exactly as they were); the
 * kernel carries you there. Built on public aerospace models; a game, not flight training.
 */
import { HyperAerospaceCore, ISA } from './aerospace-core.js';

export const KC_MSL0 = 225; // metres above sea level at y = 0 in kc-3d.js (about the Missouri River)

/** One flying thing's track on the kernel. x east, y up (game metres), z south; heading is a compass bearing in radians. */
export class KernelTrack {
  constructor({ mass = 1000, msl0 = KC_MSL0 } = {}) {
    const core = new HyperAerospaceCore(1 / 60); core.mass = mass; core.cd0 = 0; core.maxThrust = mass * 40; // the game's own model carries the drag
    Object.defineProperty(this, 'core', { value: core, enumerable: false }); // its scratch arrays stay off anything that walks the object
    this.msl0 = msl0; this.out = new Float64Array(3); this.hash = 0; this.speed = 0;
    this.tempK = ISA.T0; this.rho = ISA.RHO0; this.sigma = 1; this.sos = 340.29; this.mach = 0; this.qBar = 0;
    this.air(0, 0);
  }
  /** Air at game height y from the 1976 standard atmosphere. */
  air(y, speed = this.speed) {
    const e = this.core.atmo.sampleAtmosphere(y + this.msl0); this.tempK = e[0]; this.rho = e[2]; this.sos = e[3]; this.sigma = this.rho / ISA.RHO0;
    this.speed = speed; this.mach = speed / this.sos; this.qBar = 0.5 * this.rho * speed * speed; return this;
  }
  /** Attitude as a unit quaternion (YXZ, nose along −Z at heading 0, like the HUD reads it): heading, nose-up pitch, bank left. */
  attitude(heading, pitch, roll) {
    const s = this.core.state, x = pitch / 2, y = -heading / 2, z = roll / 2;
    const c1 = Math.cos(x), s1 = Math.sin(x), c2 = Math.cos(y), s2 = Math.sin(y), c3 = Math.cos(z), s3 = Math.sin(z);
    s[6] = c1 * c2 * c3 + s1 * s2 * s3; s[7] = s1 * c2 * c3 + c1 * s2 * s3; s[8] = c1 * s2 * c3 - s1 * c2 * s3; s[9] = c1 * c2 * s3 - s1 * s2 * c3;
  }
  /** Puts the kernel on the craft without moving it (boarding, a fresh launch). */
  place(x, y, z, vx = 0, vy = 0, vz = 0, heading = 0, pitch = 0, roll = 0) {
    const s = this.core.state; s[0] = x; s[1] = y + this.msl0; s[2] = z; s[3] = vx; s[4] = vy; s[5] = vz; s[10] = s[11] = s[12] = 0;
    this.attitude(heading, pitch, roll); this.out[0] = x; this.out[1] = y; this.out[2] = z; return this.air(y, Math.hypot(vx, vy, vz));
  }
  /** One kernel step from (x, y, z) at the velocity the game asks for. Returns where the RK4 solver put it (reused array). */
  move(dt, x, y, z, vx, vy, vz, heading = 0, pitch = 0, roll = 0) {
    const c = this.core, s = c.state, m = c.mass, inv = 1 / dt;
    s[0] = x; s[1] = y + this.msl0; s[2] = z; this.attitude(heading, pitch, roll);
    c.externalForce[0] = m * (vx - s[3]) * inv; c.externalForce[1] = m * ((vy - s[4]) * inv + ISA.G0); c.externalForce[2] = m * (vz - s[5]) * inv; // externalForce channel (2026-12-26): c.force is overwritten by the kernel's own aero total inside _evalDerivative
    c.torque[0] = c.torque[1] = c.torque[2] = 0; c.dt = dt; c.step();
    this.out[0] = s[0]; this.out[1] = s[1] - this.msl0; this.out[2] = s[2]; this.hash = c.telemetry ? c.telemetry[5] : 0; // fail soft: this track flies inside KC-3D — a kernel without telemetry must never crash the map
    this.air(this.out[1], Math.hypot(s[3], s[4], s[5])); return this.out;
  }
  /** Fills the glass-cockpit HUD's 48-slot snapshot. */
  snapshot(snap) {
    const c = this.core, s = snap, f = c.force; s.set(c.state, 0);
    s[13] = c.state[1]; s[14] = this.speed; s[15] = this.mach; s[16] = this.qBar; s[17] = Math.hypot(f[0], f[1], f[2]) / (c.mass * ISA.G0) || 1; s[18] = this.hash;
    s[19] = f[0]; s[20] = f[1]; s[21] = f[2]; s[32] = 0; s[40] = c.simTime; s[41] = Number(c.tickCount); return s;
  }
}
