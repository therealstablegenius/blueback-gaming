// Truth Ave's player physics, on African ground (Howard, 2027-01-01: "Africa needs to play like Truth ... player physics").
// This runs the SAME solver Truth Ave runs, not a copy: sprint, stamina, momentum slide, coyote jump, wall-run, wall-kick,
// grapple, mantle and rooftops all come from truth-ave-core.js, so a tuning change there reaches Africa too.
// Truth Ave's streets are flat at y = 0. Here the solver works in height above the ground under your feet, and this file
// converts to real terrain height around every 240 Hz step.
import { AxiomHyperGeodesicCore, SpatialManifoldIndex, Q64, EYE } from '/casino-floor/truth-ave-core.js';

/** Colliders carry their true top (topY); the solver is handed the top measured from the ground you stand on. */
class TerrainIndex extends SpatialManifoldIndex {
  base = 0;
  queryRadius(x, z, r, out) {
    super.queryRadius(x, z, r, out);
    for (const c of out) c.maxY = (c.topY - this.base) || 1e-6; // the solver reads 0 as "no height given"
    return out;
  }
}
const CLIFF = 1.9; // rise over run past which you leave the ground instead of running down it

export class TruthPhysics extends AxiomHyperGeodesicCore {
  /** heightAt(x, z) → ground in metres. limit() → how far from the middle the ground goes. */
  constructor({ heightAt, limit = () => Infinity, ...spec }) {
    super(spec); this.heightAt = heightAt; this.limit = limit; this.spatialIndex = new TerrainIndex(32, 4096);
  }
  /** Stand at x, z: on the ground, or at feetY. */
  place(x, z, feetY = this.heightAt(x, z)) {
    this.releaseGrapple(); this.setPosition(x, z, feetY);
    this.grounded = true; this.wallRunning = false; this.slideTime = 0; this.jumpBuffer = 0; this.accumulator = 0; this.landSpring = { v: 0, x: 0 };
  }
  /** boxes: [{ minX, maxX, minZ, maxZ, topY }] */
  setBoxes(boxes) { this.releaseGrapple(); this.indexWorldColliders(boxes); }
  _lift(by) { // move the solver's frame up or down
    this.pos.y += Q64.fromFloat(by); if (this.grappleActive) this.grappleAnchor = { ...this.grappleAnchor, y: this.grappleAnchor.y + by };
  }
  _integrate240Hz(input) {
    const x0 = this.x, z0 = this.z, y0 = this.y, g0 = this.heightAt(x0, z0);
    this.spatialIndex.base = g0; this._lift(-g0);
    super._integrate240Hz(input);
    const onGround = this.grounded && this.y <= EYE + 1e-6, lim = this.limit();
    this._lift(g0); this._px = x0; this._py = y0; this._pz = z0;
    if (Math.abs(this.x) > lim) { this.pos.x = Q64.fromFloat(Math.sign(this.x) * lim); this.vel.x = 0n; }
    if (Math.abs(this.z) > lim) { this.pos.z = Q64.fromFloat(Math.sign(this.z) * lim); this.vel.z = 0n; }
    const g1 = this.heightAt(this.x, this.z), feet = this.y - EYE, run = Math.hypot(this.x - x0, this.z - z0);
    if (onGround) {
      if (feet - g1 > run * CLIFF + 1e-4) this.grounded = false; // ran off an edge
      else this.pos.y = Q64.fromFloat(g1 + EYE);
    } else if (feet < g1) { // the hill came up to meet you
      const vy = Q64.toFloat(this.vel.y);
      if (!this.grounded && vy < -3) this.landSpring.v += Math.max(-9, vy * 0.45);
      this.pos.y = Q64.fromFloat(g1 + EYE); if (vy < 0) { this.vel.y = 0n; this.grounded = true; }
    }
  }
}
export { EYE };
