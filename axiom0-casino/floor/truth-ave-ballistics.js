/**
 * Truth Ave's rounds on Howard's aerospace kernel. Every round in flight is stepped by a HyperAerospaceCore: its RK4
 * solver carries the round with the kernel's altitude gravity (1/r²) and Earth-rate Coriolis, and the 1976 standard
 * atmosphere gives the air at the round's real height above sea level (the city's ground height plus game height), so
 * drag follows air density and the speed of sound (drag climbs through the transonic rise, Mach 0.8 to 1.2).
 * The game still owns everything else: which gun fires what, where rounds hit, buildings, Howard's shield, damage.
 * Drag is matched to the armory's own tuning at the muzzle (8% of speed a second in sea-level air), so the guns handle
 * as before; a round that slows sheds less, thin air drags less. Built on public aerospace models; a game, not a ballistics table.
 */
import { HyperAerospaceCore } from './aerospace-core.js';

const G0 = 9.80665, RHO0 = 1.225, A0 = 340.294; // sea-level standard gravity, air density (kg/m³), speed of sound (m/s)
export const MUZZLE_DRAG = 0.08; // the armory's tuned loss: fraction of speed a second, at the muzzle, in sea-level air

export class KernelBallistics {
  /** mslM: metres above sea level of the city's street level (game y = 0). */
  constructor(mslM = 0) {
    const core = new HyperAerospaceCore(1 / 60); core.mass = 1; core.refArea = 1; // unit mass and area: cd0 carries each round's ballistic coefficient
    Object.defineProperty(this, 'core', { value: core, enumerable: false });
    this.msl = Number.isFinite(mslM) ? mslM : 0; this.hash = 0; this.steps = 0;
  }
  setGround(mslM) { this.msl = Number.isFinite(mslM) ? mslM : 0; return this; }
  /** Drag coefficient (per unit area and mass) that gives MUZZLE_DRAG at muzzle speed v0 in sea-level air. Splash rounds fly drag-free, as before. */
  arm(p, v0, splash = false) {
    const mach = v0 / A0, rise = this.core.atmo.computeDragCoefficient(1, mach);
    p.cd0 = splash || !(v0 > 0) ? 0 : (2 * MUZZLE_DRAG) / (RHO0 * v0 * rise); return p;
  }
  /** Air at game height y: [temperature K, pressure Pa, density kg/m³, speed of sound m/s] (reused array). */
  air(y) { return this.core.atmo.sampleAtmosphere(y + this.msl); }
  /** One kernel step for a round {pos, vel (THREE.Vector3-like), grav, cd0}. Gravity is the kernel's; a round tuned to fall
   *  harder (the plasma launcher's 14 m/s²) gets the difference as a force, so its arc is unchanged. */
  step(p, dt) {
    const c = this.core, s = c.state, m = c.mass;
    s[0] = p.pos.x; s[1] = p.pos.y + this.msl; s[2] = p.pos.z; s[3] = p.vel.x; s[4] = p.vel.y; s[5] = p.vel.z;
    s[6] = 1; s[7] = s[8] = s[9] = s[10] = s[11] = s[12] = 0;
    c.cd0 = p.cd0 || 0; c.externalForce[0] = c.externalForce[2] = 0; c.externalForce[1] = -m * ((p.grav ?? G0) - G0); // externalForce channel (2026-12-26): c.force is overwritten inside _evalDerivative
    c.torque[0] = c.torque[1] = c.torque[2] = 0; c.dt = dt; c.step();
    p.pos.x = s[0]; p.pos.y = s[1] > 0 ? s[1] - this.msl : Math.min(-1e-3, -this.msl); // the kernel stops at sea level; the game retires rounds below its street
    p.pos.z = s[2]; p.vel.x = s[3]; p.vel.y = s[4]; p.vel.z = s[5];
    this.hash = c.telemetry[5]; this.steps++; return p;
  }
}
