/**
 * THE YARD COURT, the part with no graphics: a full-size FIBA court (metres), a ball that flies, spins off a real rim, banks off the glass and slows
 * in the net, and the score. x runs across, z runs end to end, y is up. Howard's own court simulation is where this started.
 */
export const COURT = Object.freeze({ W: 15, L: 28, RIM_Y: 3.05, RIM_R: 0.2286, TUBE: 0.009, BALL: 0.12, RIM_IN: 1.575, BOARD_IN: 1.2, BOARD_W: 1.8, BOARD_H: 1.05, BOARD_Y: 2.9, ARC: 6.75, CORNER: 6.6, KEY_W: 4.9, KEY_L: 5.8, CIRCLE: 1.8, NET: 0.42 });
const C = COURT, G = 9.81;
export const rimZ = (side) => side * (C.L / 2 - C.RIM_IN), boardZ = (side) => side * (C.L / 2 - C.BOARD_IN);
/** Two or three points from this spot, shooting at the basket on this side. */
export function points(x, z, side) { const out = C.L / 2 - Math.abs(z) , near = z * side > 0 && out < 2.99; return near ? (Math.abs(x) >= C.CORNER ? 3 : 2) : Math.hypot(x, z - rimZ(side)) >= C.ARC ? 3 : 2; }
/** How well a held shot was let go: 1 is perfect. The bar fills in 0.9 s, and the sweet spot is at 0.72. */
export const SWEET = 0.72; export const touch = (held) => { const f = Math.min(1, held / 0.9); return Math.max(0, 1 - Math.abs(f - SWEET) / 0.42); };
export class Ball {
  constructor(rand = Math.random) { Object.assign(this, { rand, p: { x: 0, y: 2, z: 7.5 }, v: { x: 0, y: 0, z: 0 }, live: false, side: -1, scored: false, spot: { x: 0, z: 7.5 }, hits: [], left: 0, spin: 0 }); }
  /** Stand somewhere on the floor. You shoot at the basket you are facing: the far one from past half court, otherwise the near one. */
  stand(x, z, side = z > 0 ? 1 : -1) { const cl = (v, m) => Math.max(-m, Math.min(m, v)); this.spot = { x: cl(x, C.W / 2 - 0.4), z: cl(z, C.L / 2 - 0.6) }; this.side = side; const q = this.spot, rz = rimZ(side); if (Math.abs(q.x) < 1.3 && q.z * side > (rz * side) - 1.3) q.z = side * (rz * side - 1.3); else if (Math.abs(q.x) < 4 && q.z * side > 12.6) q.z = side * 12.6; /* never under the ring or behind the glass */ const d = this.dir(); this.p = { x: this.spot.x + d.x * 0.25, y: 2.15, z: this.spot.z + d.z * 0.25 }; this.v = { x: 0, y: 0, z: 0 }; this.live = this.scored = false; return this; }
  dir() { const dx = -this.spot.x, dz = rimZ(this.side) - this.spot.z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, d }; }
  /** quality 0 to 1. A perfect release drops; a poor one is short, long or wide. */
  shoot(quality = 0.7) {
    const d = this.dir(), dist = Math.max(0.6, d.d - 0.25), miss = (1 - quality) ** 1.35, off = (k) => (this.rand() + this.rand() - 1) * k, long = off(1) * miss * (0.28 + dist * 0.075), wide = off(1) * miss * (0.14 + dist * 0.035);
    const tx = -d.z * wide + d.x * long, tz = rimZ(this.side) + d.x * wide + d.z * long, dx = tx - this.p.x, dz = tz - this.p.z, run = Math.hypot(dx, dz), rise = C.RIM_Y + 0.02 - this.p.y, angle = Math.max(0.9, Math.min(run < 1.3 ? 1.42 : 1.25, 0.88 + 0.5 * Math.atan2(rise, run) + (run < 1.3 ? 0.4 : run < 2.5 ? 0.2 : 0))), cos = Math.cos(angle), v2 = G * run * run / (2 * cos * cos * (run * Math.tan(angle) - rise)), v = Math.sqrt(Math.max(1, v2));
    this.v = { x: dx / run * v * cos, y: v * Math.sin(angle), z: dz / run * v * cos }; this.live = true; this.scored = false; this.age = 0; this.hits = []; this.spin = 9; this.worth = points(this.spot.x, this.spot.z, this.side); return this;
  }
  /** Runs the flight. Returns what happened: 'score', 'rim', 'board', 'floor', 'net', 'dead'. */
  step(dt) { const out = []; this.left += Math.min(dt, 0.1); const h = 1 / 480; while (this.left >= h) { this.left -= h; if (this.live) this.tick(h, out); } return out; }
  tick(h, out) {
    const p = this.p, v = this.v, was = p.y; this.age += h; v.y -= G * h; p.x += v.x * h; p.y += v.y * h; p.z += v.z * h;
    const push = (nx, ny, nz, deep, e, name) => { p.x += nx * deep; p.y += ny * deep; p.z += nz * deep; const vn = v.x * nx + v.y * ny + v.z * nz; if (vn >= 0) return; v.x -= (1 + e) * vn * nx; v.y -= (1 + e) * vn * ny; v.z -= (1 + e) * vn * nz; if (vn < -0.25) { out.push(name); this.hits.push(name); } };
    for (const s of [-1, 1]) {
      const rz = rimZ(s), bz = boardZ(s); if (Math.abs(p.z - rz) > 1.4) continue;
      const dx = p.x, dz = p.z - rz, r = Math.hypot(dx, dz) || 1e-6, qx = dx / r * C.RIM_R, qz = dz / r * C.RIM_R, ex = p.x - qx, ey = p.y - C.RIM_Y, ez = p.z - rz - qz, e = Math.hypot(ex, ey, ez), reach = C.BALL + C.TUBE; // the nearest point of the ring
      if (e < reach && e > 1e-6) push(ex / e, ey / e, ez / e, reach - e, 0.52, 'rim');
      const cx = Math.max(-C.BOARD_W / 2, Math.min(C.BOARD_W / 2, p.x)), cy = Math.max(C.BOARD_Y, Math.min(C.BOARD_Y + C.BOARD_H, p.y)), cz = Math.max(Math.min(bz, bz + s * 0.05), Math.min(Math.max(bz, bz + s * 0.05), p.z)), ax = p.x - cx, ay = p.y - cy, az = p.z - cz, a = Math.hypot(ax, ay, az); // the glass
      if (a < C.BALL && a > 1e-6) push(ax / a, ay / a, az / a, C.BALL - a, 0.68, 'board');
      const inside = Math.hypot(p.x, p.z - rz) < C.RIM_R; if (inside && was >= C.RIM_Y && p.y < C.RIM_Y && v.y < 0 && !this.scored) { this.scored = true; this.made = s === this.side; if (this.made) out.push('score'); }
      if (this.scored && inside && p.y < C.RIM_Y && p.y > C.RIM_Y - C.NET) { const k = Math.exp(-7 * h); v.x *= k; v.z *= k; if (v.y < -2.6) v.y += (-2.6 - v.y) * (1 - Math.exp(-16 * h)); if (!this.swish) { this.swish = true; out.push('net'); } } else if (p.y < C.RIM_Y - C.NET) this.swish = false;
    }
    if (p.y < C.BALL) { p.y = C.BALL; if (v.y < 0) { if (v.y < -0.5) out.push('floor'); v.y = v.y < -0.35 ? -v.y * 0.76 : 0; const k = v.y ? 0.93 : 1 - 0.7 * h; v.x *= k; v.z *= k; } }
    const X = C.W / 2 + 2.6, Z = C.L / 2 + 2.6; if (Math.abs(p.x) > X) { p.x = Math.sign(p.x) * X; v.x *= -0.55; } if (Math.abs(p.z) > Z) { p.z = Math.sign(p.z) * Z; v.z *= -0.55; } // the walls
    if (this.age > 7 || (p.y <= C.BALL + 0.001 && !v.y && Math.hypot(v.x, v.z) < 0.35)) { this.live = false; out.push('dead'); }
  }
}
