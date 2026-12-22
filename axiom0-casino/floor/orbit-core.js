/** Orbital bay rules (pure). Mag boots, lunar gravity with momentum drift, cycling coolant vents that shove you sideways, and a rotating centrifuge bar. Fiction; play credits only. */
export const ORBIT = { earthGravity: -22, lunarGravity: -3.8, deckHalfWidth: 4, ventPush: 18, ringSpeed: 1.1 };
export class OrbitBay {
  constructor() { this.magBoots = true; this.v = { x: 0, y: 0, z: 0 }; this.p = { x: 0, y: 0, z: 0 }; this.t = 0; this.ring = 0; this.lostToSpace = false; this.vents = [{ x: -3.6, y: 1.2, z: -8, dx: 1, c: 0 }, { x: 3.6, y: 1.2, z: -26, dx: -1, c: 2 }]; }
  toggleMagBoots() { this.magBoots = !this.magBoots; return this.magBoots; }
  ventActive(v) { return Math.sin(v.c * 1.4) > 0; }
  /** The centrifuge sweep bar passes through the player's height band when its angle is near vertical at the gate (z = -16). */
  barHits(p) { if (Math.abs(p.z + 16) > 0.5) return false; const a = this.ring % Math.PI; const bx = Math.sin(a) * 4.1, by = 3.2 + Math.cos(a) * 4.1; return Math.hypot(bx - p.x, (by - 3.2) - (p.y - 3.2)) < 1.2 && p.y < 7.4; }
  jump() { if (this.p.y <= 0.001) this.v.y = this.magBoots ? 7 : 5.5; }
  update(dt, input = {}) {
    this.t += dt; this.ring += dt * ORBIT.ringSpeed; for (const v of this.vents) v.c += dt;
    const sp = this.magBoots ? 4 : 1.5; if (this.p.y <= 0.001) { this.v.x += (input.x || 0) * sp * dt * 6; this.v.z += (input.z || 0) * sp * dt * 6; }
    for (const v of this.vents) if (this.ventActive(v) && Math.abs(this.p.z - v.z) < 1.2 && Math.abs(this.p.y - v.y) < 1.4 && !(this.magBoots && this.p.y <= 0.001)) this.v.x += v.dx * ORBIT.ventPush * dt;
    this.v.y += (this.magBoots ? ORBIT.earthGravity : ORBIT.lunarGravity) * dt;
    this.p.x += this.v.x * dt; this.p.y += this.v.y * dt; this.p.z += this.v.z * dt;
    if (this.p.y <= 0 && Math.abs(this.p.x) <= ORBIT.deckHalfWidth) { this.p.y = 0; this.v.y = 0; const d = this.magBoots ? 0.82 : 0.98; this.v.x *= d; this.v.z *= d; }
    if (this.p.y < -12) this.lostToSpace = true;
    return { barHit: this.barHits(this.p) };
  }
  /** Grapple Watch: reel back onto the deck centre. */
  grapple() { if (!this.lostToSpace && this.p.y > -12) { this.v.x = -Math.sign(this.p.x) * 6; this.v.y = Math.max(this.v.y, 4); return true; } return false; }
}
