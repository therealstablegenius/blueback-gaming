/**
 * Pack pursuit for the bound sentinels: flanking plus wall sliding. Pure maths, no THREE, so it is testable in node.
 * It only chooses where a chaser aims and keeps it out of walls. Damage, stun and the tether rules stay in truth-ave.js.
 */
const TAU = Math.PI * 2;

/** SwarmWallCollider: pushes a circle out of axis-aligned boxes ({minX,maxX,minZ,maxZ,maxY}). Returns true if it moved. */
export const SwarmWallCollider = {
  resolve(p, r, boxes) {
    let hit = false;
    for (const b of boxes) {
      if (!b || (b.maxY !== undefined && b.maxY < 0.8) || b.transit) continue;
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
      let dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      hit = true;
      if (d2 < 1e-9) { // centre inside the box: leave by the nearest face
        const l = p.x - b.minX, rr = b.maxX - p.x, t = p.z - b.minZ, bt = b.maxZ - p.z, m = Math.min(l, rr, t, bt);
        if (m === l) p.x = b.minX - r; else if (m === rr) p.x = b.maxX + r; else if (m === t) p.z = b.minZ - r; else p.z = b.maxZ + r;
      } else { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
    }
    return hit;
  },
};

/**
 * ApexSwarmCognition: each chaser gets a slot on a ring around the target, spread evenly by its rank in the pack.
 * Far away the slot is ignored and the chaser runs straight in; inside `ring` metres it closes on its slot, so the pack
 * surrounds the runner instead of stacking in a line. A slot that is walled off falls back to straight pursuit.
 */
export class ApexSwarmCognition {
  constructor({ ring = 9, close = 1.2, lead = 0.3 } = {}) { this.ring = ring; this.close = close; this.lead = lead; this.spin = 0; }
  /** chasers: [{x,z}], target: {x,z,vx?,vz?}. Returns one aim point per chaser, in order. */
  aims(chasers, target, dt = 0) {
    const n = chasers.length, out = []; this.spin = (this.spin + dt * 0.35) % TAU;
    if (!n) return out;
    // rank by bearing from the target so neighbours get neighbouring slots and nobody crosses over
    const order = chasers.map((c, i) => ({ i, a: Math.atan2(c.z - target.z, c.x - target.x) })).sort((p, q) => p.a - q.a);
    const base = order[0].a;
    order.forEach((o, rank) => {
      const c = chasers[o.i], d = Math.hypot(c.x - target.x, c.z - target.z);
      if (n === 1 || d > this.ring * 3) { out[o.i] = { x: target.x + (target.vx || 0) * this.lead, z: target.z + (target.vz || 0) * this.lead, slot: false }; return; }
      const a = base + this.spin + rank / n * TAU, r = Math.max(this.close, Math.min(this.ring, d));
      out[o.i] = { x: target.x + Math.cos(a) * r * (d > this.ring ? 1 : 0.55), z: target.z + Math.sin(a) * r * (d > this.ring ? 1 : 0.55), slot: true };
    });
    return out;
  }
}
