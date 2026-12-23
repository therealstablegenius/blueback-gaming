/**
 * I-70 PLAYER CAR — an original two-door muscle car: gold body, black roof. No real make or badge.
 * Everything is made here from numbers, plus two small painted canvases (plate, shadow). No downloads.
 * Looks only: it is told the speed and never writes the drive. It stays inside the box the old block car filled
 * (2.18 wide, 1.58 high, 4.67 long), so what you see is still what the traffic rules measure.
 * The first half is plain numbers (no three.js, no page), so the tests can build it and measure it.
 */
export const BOX = Object.freeze({ x: 1.09, y: 1.58, z: 2.335 });
export const WHEELS = Object.freeze({ x: 0.85, front: 1.42, rear: -1.38, r: 0.37 }), FILL = Object.freeze([1.055, 1.08, 1]);
const BLACK = [0.022, 0.024, 0.028], RUBBER = [0.02, 0.02, 0.022], WELL = [0.006, 0.006, 0.007], STEEL = [0.5, 0.52, 0.55], SEAM = [0.01, 0.01, 0.012];
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** A smooth curve through [z, value] keys. */
export function curve(keys) {
  return (z) => {
    if (z <= keys[0][0]) return keys[0][1]; const n = keys.length - 1; if (z >= keys[n][0]) return keys[n][1];
    let i = 0; while (z > keys[i + 1][0]) i++;
    const [x0, y0] = keys[i], [x1, y1] = keys[i + 1], h = x1 - x0, t = (z - x0) / h, slope = (k) => { const a = keys[Math.max(0, k - 1)], b = keys[Math.min(n, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
    return (2 * t ** 3 - 3 * t * t + 1) * y0 + (t ** 3 - 2 * t * t + t) * h * slope(i) + (3 * t * t - 2 * t ** 3) * y1 + (t ** 3 - t * t) * h * slope(i + 1);
  };
}
const HALF = curve([[-2.3, 0.84], [-2.0, 0.9], [-1.4, 0.94], [-0.5, 0.89], [0.5, 0.89], [1.4, 0.93], [2.0, 0.88], [2.3, 0.8]]);
const SHOULDER = curve([[-2.3, 0.9], [-1.9, 0.925], [-1.3, 0.93], [-0.5, 0.86], [0.6, 0.85], [1.4, 0.855], [2.0, 0.79], [2.3, 0.7]]);
const DECK = curve([[-2.3, 0.955], [-1.9, 0.96], [-1.3, 0.95], [0.6, 0.9], [1.1, 0.925], [1.7, 0.88], [2.1, 0.81], [2.3, 0.73]]);
const SILL = curve([[-2.3, 0.33], [-1.9, 0.25], [-1, 0.21], [1, 0.21], [2.3, 0.23]]);
const ARCH = 0.415, HUB = 0.335;
const bend = (x, z) => z > 1.5 ? z - 0.17 * (x / 0.9) ** 2 * ((z - 1.5) / 0.8) : z < -1.6 ? z + 0.1 * (x / 0.9) ** 2 * ((-1.6 - z) / 0.7) : z; // nose and tail curve round in plan
function underside(z) { let y = SILL(z); for (const c of [WHEELS.front, WHEELS.rear]) { const d = Math.abs(z - c); if (d <= ARCH + 1e-6) y = Math.max(y, HUB + Math.sqrt(Math.max(0, ARCH * ARCH - d * d))); } return y; }
function section(z) {
  const w = HALF(z), s = SHOULDER(z), b = underside(z), k = DECK(z), up = (y, i) => Math.max(y, b + i * 0.012);
  return [[w - 0.045, b], [w - 0.012, up(SILL(z) + 0.09, 1)], [w, up(0.5, 2)], [w - 0.02, up(s - 0.12, 3)], [w - 0.05, up(s - 0.035, 4)], [w - 0.1, up(s, 5)], [w * 0.62, mix(s, k, 0.62) + 0.008], [w * 0.3, mix(s, k, 0.93) + 0.004], [0, k]];
}

/** Collects triangles by what they are made of; normals are smoothed across edges flatter than 40 degrees. */
export class Shell {
  constructor() { this.by = {}; }
  tri(mat, a, b, c, col = [1, 1, 1], colB = col, colC = col) { (this.by[mat] ??= []).push([a, b, c, col, colB, colC]); }
  quad(mat, a, b, c, d, col, top = col) { this.tri(mat, a, b, c, col, col, top); this.tri(mat, a, c, d, col, top, top); }
  /** The same thing on both sides of the car: give it with x > 0, wound to face right. */
  pair(mat, a, b, c, d, col, top) { const m = ([x, y, z]) => [-x, y, z]; this.quad(mat, a, b, c, d, col, top); this.quad(mat, m(b), m(a), m(d), m(c), col, top); }
  box(mat, [x0, y0, z0], [x1, y1, z1], col) {
    const p = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0];
    for (const f of [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]]) this.quad(mat, ...f.map((q) => p(...q)), col);
  }
  disc(mat, [x, y, z], r, dir, n, col, r0 = 0) { for (let i = 0; i < n; i++) { const p = (q, t) => { const a = t / n * Math.PI * 2; return [x + Math.cos(a) * q * dir, y + Math.sin(a) * q, z]; }; r0 ? this.quad(mat, p(r0, i), p(r, i), p(r, i + 1), p(r0, i + 1), col) : this.tri(mat, [x, y, z], p(r, i), p(r, i + 1), col); } }
  done(smooth = Math.cos(40 * Math.PI / 180)) {
    const out = {};
    for (const [mat, tris] of Object.entries(this.by)) {
      const near = new Map(), key = (p) => p.map((v) => Math.round(v * 2000)).join(), position = [], normal = [], color = [], uv = [];
      for (const t of tris) { const [a, b, c] = t, u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); t.n = n; t.u = n.map((q) => q / (l || 1)); if (l > 1e-9) for (const p of [a, b, c]) { const k = key(p); near.has(k) ? near.get(k).push(t) : near.set(k, [t]); } }
      for (const t of tris) for (let i = 0; i < 3; i++) { if (Math.hypot(...t.n) <= 1e-9) continue; const s = [0, 0, 0]; for (const o of near.get(key(t[i])) || [t]) if (o.u[0] * t.u[0] + o.u[1] * t.u[1] + o.u[2] * t.u[2] > smooth) for (let k = 0; k < 3; k++) s[k] += o.n[k]; const l = Math.hypot(...s) || 1; position.push(...t[i]); normal.push(...s.map((v) => v / l)); color.push(...t[3 + i]); uv.push((PLATE.w - t[i][0]) / (PLATE.w * 2), (t[i][1] - PLATE.y + PLATE.h) / (PLATE.h * 2)); }
      out[mat] = { position, normal, color, uv, triangles: position.length / 9 };
    }
    return out;
  }
}
export const PLATE = Object.freeze({ w: 0.17, h: 0.085, y: 0.56 });

/** The body: { paint, trim, tail, head, plate } triangle lists. +z is forward. */
export function buildBody(detail) {
  const q = new Shell(), arc = detail ? 14 : 8, zs = new Set([-2.3, -2.27, -2.18, -1.98, -0.75, -0.45, 0.1, 0.65, 2.02, 2.14, 2.24, 2.3]);
  if (detail) for (const z of [-2.08, -0.88, -0.6, -0.2, 0.4, 0.82, 1.92]) zs.add(z);
  for (const c of [WHEELS.front, WHEELS.rear]) { for (let i = 0; i <= arc; i++) zs.add(+(c + Math.cos(i / arc * Math.PI) * ARCH).toFixed(4)); zs.add(c + ARCH + 0.004); zs.add(c - ARCH - 0.004); }
  const rows = [...zs].sort((a, b) => a - b).map((z) => { const end = clamp((Math.abs(z) - 2.2) / 0.1) ** 2 * 0.035; return section(z).map(([x, y], i) => { const X = Math.max(0, x - (i ? end : end * 0.5)), Y = i > 4 ? y - end : y; return [X, Y, bend(X, z)]; }); });
  const shade = (p) => { const v = 0.55 + 0.45 * clamp((p[1] - 0.2) / 0.42); return [v, v, v]; }, face = (mat, a, b, c, d) => { q.tri(mat, a, b, c, shade(a), shade(b), shade(c)); q.tri(mat, a, c, d, shade(a), shade(c), shade(d)); }, flip = ([x, y, z]) => [-x, y, z];
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) { const a = rows[i + 1][j], b = rows[i][j], c = rows[i][j + 1], d = rows[i + 1][j + 1]; face('paint', a, b, c, d); face('paint', flip(b), flip(a), flip(d), flip(c)); }
  for (const [row, front] of [[rows[0], false], [rows.at(-1), true]]) for (let j = 0; j + 1 < row.length; j++) { const steps = 4, at = (p, t) => { const x = p[0] * t, z = front ? 2.3 : -2.3; return [x, p[1], bend(x, z)]; }; for (let k = -steps; k < steps; k++) { const a = at(row[j], k / steps), b = at(row[j], (k + 1) / steps), c = at(row[j + 1], (k + 1) / steps), d = at(row[j + 1], k / steps); front ? face('paint', a, b, c, d) : face('paint', b, a, d, c); } }
  // wheel wells and floor, all in shadow
  for (const c of [WHEELS.front, WHEELS.rear]) for (let i = 0; i < arc; i++) { const p = (t, x) => { const a = t / arc * Math.PI; return [x, HUB + Math.sin(a) * ARCH, c + Math.cos(a) * ARCH]; }, w = HALF(c) - 0.05; q.pair('trim', p(i, 0.5), p(i, w), p(i + 1, w), p(i + 1, 0.5), WELL); q.pair('trim', [0.52, 0.2, p(i, 0)[2]], [0.52, 0.2, p(i + 1, 0)[2]], p(i + 1, 0.52), p(i, 0.52), WELL); }
  q.quad('trim', [-0.8, 0.235, -2.2], [0.8, 0.235, -2.2], [0.8, 0.235, 2.1], [-0.8, 0.235, 2.1], WELL);
  /** A flat-ish panel laid on the nose or tail: x0..x1, y0..y1, `out` metres proud of it, following its curve. */
  const panel = (mat, front, x0, x1, y0, y1, out, col, top, n = 4) => { const z0 = front ? 2.3 : -2.3, s = front ? 1 : -1, z = (x) => bend(x, z0) + s * out; for (let i = 0; i < n; i++) { const a = mix(x0, x1, i / n), b = mix(x0, x1, (i + 1) / n), v = [[a, y0, z(a)], [b, y0, z(b)], [b, y1, z(b)], [a, y1, z(a)]]; q.quad(mat, ...(front ? v : [v[1], v[0], v[3], v[2]]), col, top); } };
  const both = (mat, front, x0, x1, ...rest) => { panel(mat, front, x0, x1, ...rest); panel(mat, front, -x1, -x0, ...rest); };

  // tail: black lamp panel with two slim bars a side, plate, valance, four pipes, small spoiler
  panel('trim', false, -0.76, 0.76, 0.69, 0.875, 0.006, BLACK, BLACK, 8);
  for (const y of [0.712, 0.793]) both('tail', false, 0.27, 0.735, y, y + 0.058, 0.012, [1, 1, 1], [1, 0.82, 0.82]);
  both('trim', false, 0.2, 0.25, 0.712, 0.851, 0.011, [0.62, 0.62, 0.6]); // reversing lamps
  panel('trim', false, -0.74, 0.74, 0.31, 0.445, 0.01, BLACK, BLACK, 6); panel('trim', false, -0.8, 0.8, 0.655, 0.664, 0.004, SEAM, SEAM, 8);
  panel('trim', false, -0.2, 0.2, 0.455, 0.655, 0.005, BLACK, BLACK, 2); panel('plate', false, -PLATE.w, PLATE.w, PLATE.y - PLATE.h, PLATE.y + PLATE.h, 0.012, [1, 1, 1], [1, 1, 1], 1);
  for (const x of [-0.6, -0.46, 0.46, 0.6]) { const z = bend(x, -2.3) - 0.03, n = detail ? 14 : 8; q.disc('trim', [x, 0.375, z], 0.05, -1, n, STEEL, 0.036); q.disc('trim', [x, 0.375, z + 0.006], 0.036, -1, n, WELL); for (let i = 0; i < n; i++) { const p = (t, k) => { const a = t / n * Math.PI * 2; return [x + Math.cos(a) * 0.05, 0.375 + Math.sin(a) * 0.05, k]; }; q.quad('trim', p(i, z), p(i, z + 0.05), p(i + 1, z + 0.05), p(i + 1, z), STEEL); } }
  for (let i = 0; i < 6; i++) { const x = (k) => mix(-0.74, 0.74, k / 6), z = (k, o) => bend(x(k), -2.3) + o, y = 0.94, h = 0.998, a = x(i), b = x(i + 1); q.quad('trim', [b, y, z(i + 1, -0.012)], [a, y, z(i, -0.012)], [a, h, z(i, -0.02)], [b, h, z(i + 1, -0.02)], BLACK); q.quad('trim', [a, h, z(i, -0.02)], [a, y + 0.01, z(i, 0.17)], [b, y + 0.01, z(i + 1, 0.17)], [b, h, z(i + 1, -0.02)], [0.05, 0.053, 0.06], [0.05, 0.053, 0.06]); }
  for (const s of [-1, 1]) { const z = bend(0.74, -2.3), v = [[s * 0.74, 0.94, z - 0.012], [s * 0.74, 0.998, z - 0.02], [s * 0.74, 0.95, z + 0.17]]; q.tri('trim', ...(s > 0 ? v : [v[0], v[2], v[1]]), BLACK); }
  // nose: wide black grille, twin round lamps a side, lower intake and lip
  panel('trim', true, -0.7, 0.7, 0.475, 0.655, 0.006, WELL, BLACK, 8); for (let i = 1; i < 4; i++) panel('trim', true, -0.38, 0.38, 0.475 + i * 0.045, 0.482 + i * 0.045, 0.012, [0.12, 0.125, 0.13], [0.12, 0.125, 0.13], 4);
  for (const x of [0.46, 0.61]) for (const s of [-1, 1]) { const z = bend(x, 2.3) + 0.014; q.disc('trim', [x * s, 0.565, z], 0.077, 1, detail ? 18 : 10, STEEL, 0.062); q.disc('head', [x * s, 0.565, z - 0.004], 0.063, 1, detail ? 18 : 10, [1, 1, 1]); }
  panel('trim', true, -0.56, 0.56, 0.29, 0.405, 0.006, WELL, BLACK, 6); panel('trim', true, -0.78, 0.78, 0.235, 0.268, 0.03, BLACK, BLACK, 8); both('trim', true, 0.63, 0.73, 0.34, 0.385, 0.01, [0.75, 0.3, 0.03]);

  // roof and glass: one skin, split into black roof, pillars and windows
  const H = curve([[-1.74, 0.955], [-1.35, 1.14], [-0.95, 1.295], [-0.45, 1.345], [-0.02, 1.31], [0.35, 1.13], [0.74, 0.9]]), BELT = (z) => SHOULDER(z) - 0.004, WB = curve([[-1.74, 0.7], [-1.2, 0.79], [-0.4, 0.8], [0.4, 0.79], [0.74, 0.74]]), WT = curve([[-1.74, 0.64], [-1.1, 0.59], [-0.4, 0.585], [0.0, 0.6], [0.74, 0.7]]);
  const zr = detail ? [-1.74, -1.69, -1.5, -1.3, -1.14, -1.04, -0.95, -0.72, -0.64, -0.42, -0.2, -0.04, 0.03, 0.18, 0.34, 0.5, 0.67, 0.74] : [-1.74, -1.69, -1.36, -1.04, -0.95, -0.72, -0.64, -0.3, -0.04, 0.03, 0.34, 0.67, 0.74];
  const roof = zr.map((z) => { const h = Math.max(H(z), BELT(z) + 0.012), b = BELT(z), wb = WB(z), wt = WT(z), lo = Math.min(b + 0.03, h - 0.008), hi = Math.max(lo, h - 0.055), t = (y) => mix(wb, wt, clamp((y - b) / (h - b)) ** 1.25); return [[wb + 0.012, b - 0.03, z], [t(lo), lo, z], [t(hi), hi, z], [wt, h - 0.012, z], [wt - 0.055, h, z], [wt * 0.5, h + 0.014, z], [0, h + 0.018, z]]; });
  const glass = (p, side) => { const k = clamp((p[1] - 0.9) / 0.42); return side ? [mix(0.03, 0.15, k), mix(0.038, 0.19, k), mix(0.045, 0.225, k)] : [mix(0.035, 0.12, k), mix(0.045, 0.155, k), mix(0.055, 0.19, k)]; };
  for (let i = 0; i + 1 < roof.length; i++) for (let j = 0; j < 6; j++) {
    const z0 = zr[i], z1 = zr[i + 1], a = roof[i + 1][j], b = roof[i][j], c = roof[i][j + 1], d = roof[i + 1][j + 1], side = j === 1 && z0 >= -1.36 && z1 <= 0.51 && !(z0 >= -0.73 && z1 <= -0.63), screen = j >= 4 && ((z0 >= 0.02 && z1 <= 0.68) || (z0 >= -1.7 && z1 <= -1.03)), mat = side || screen ? 'glass' : 'trim';
    const col = (p) => mat === 'glass' ? glass(p, side) : BLACK; for (const [w, x, y, z] of [[a, b, c, d], [flip(b), flip(a), flip(d), flip(c)]]) { q.tri(mat, w, x, y, col(w), col(x), col(y)); q.tri(mat, w, y, z, col(w), col(y), col(z)); }
  }
  // seams, handles, mirrors, side lamps: 4 mm proud of the door skin
  const skin = (z, y, out = 0.004) => { const s = section(z); let i = 0; while (i < 5 && y > s[i + 1][1]) i++; const t = clamp((y - s[i][1]) / (s[i + 1][1] - s[i][1])); return [mix(s[i][0], s[i + 1][0], t) + out, y, z]; };
  const line = (z0, z1, y0, y1, col, n = 1) => { for (let i = 0; i < n; i++) { const a = mix(y0, y1, i / n), b = mix(y0, y1, (i + 1) / n); q.pair('trim', skin(z1, a), skin(z0, a), skin(z0, b), skin(z1, b), col); } };
  line(0.58, 0.588, 0.27, 0.84, SEAM, 4); line(-0.668, -0.66, 0.27, 0.85, SEAM, 4); line(-0.66, 0.58, 0.266, 0.274, SEAM); line(-0.6, -0.46, 0.725, 0.75, STEEL); line(1.96, 2.06, 0.57, 0.61, [0.75, 0.3, 0.03]); line(-2.06, -1.96, 0.6, 0.64, [0.45, 0.02, 0.02]); line(-0.9, 0.95, 0.225, 0.262, BLACK);
  for (const s of [-1, 1]) { const x = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)]; const [m0, m1] = x(0.86, 1.03), [n0, n1] = x(0.76, 0.88); q.box('paint', [m0, 0.93, 0.36], [m1, 1.03, 0.46], [0.9, 0.9, 0.9]); q.quad('trim', [m1 - 0.012, 0.94, 0.357], [m0 + 0.012, 0.94, 0.357], [m0 + 0.012, 1.02, 0.357], [m1 - 0.012, 1.02, 0.357], [0.16, 0.2, 0.24]); q.box('trim', [n0, 0.9, 0.39], [n1, 0.95, 0.43], BLACK); }
  if (detail) { // shut lines on the boot and bonnet, scoop, wipers, aerial, badge bar
    const top = (x, z, o = 0.004) => { const s = section(z), ax = Math.abs(x); let i = 5; while (i < 7 && ax < s[i + 1][0]) i++; const t = clamp((ax - s[i][0]) / (s[i + 1][0] - s[i][0])); return [x, mix(s[i][1], s[i + 1][1], t) + o, bend(x, z)]; }, strip = (x0, z0, x1, z1, w, col, n = 4) => { const l = Math.hypot(x1 - x0, z1 - z0), px = -(z1 - z0) / l * w, pz = (x1 - x0) / l * w; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, P = (t, s) => top(mix(x0, x1, t) + px * s, mix(z0, z1, t) + pz * s); q.quad('trim', P(a, -1), P(a, 1), P(b, 1), P(b, -1), col); } };
    strip(-0.68, -1.83, -0.72, -2.1, 0.005, SEAM); strip(0.72, -2.1, 0.68, -1.83, 0.005, SEAM); strip(0.68, -1.83, -0.68, -1.83, 0.005, SEAM, 8); strip(-0.74, 0.86, -0.66, 2.05, 0.005, SEAM, 8); strip(0.66, 2.05, 0.74, 0.86, 0.005, SEAM, 8); strip(-0.66, 2.05, 0.66, 2.05, 0.005, SEAM, 8);
    for (const s of [-1, 1]) { q.box('trim', [s * 0.25 - 0.11, 0.9, 1.0], [s * 0.25 + 0.11, 0.952, 1.42], BLACK); q.box('trim', [s * 0.3 - 0.27, 0.915, 0.715], [s * 0.3 + 0.27, 0.93, 0.735], BLACK); }
    q.box('trim', [-0.69, 0.94, -1.86], [-0.684, 1.45, -1.854], BLACK);
  }
  const parts = q.done(); for (const p of Object.values(parts)) p.position = p.position.map((v, i) => v * FILL[i % 3]); return parts; // drawn a touch slim; filled out to the old car's box
}

/** One wheel, axle along x, outer face at +x. */
export function buildWheel(detail) {
  const q = new Shell(), n = detail ? 28 : 14, R = WHEELS.r, tyre = [[-0.12, 0.24], [-0.125, 0.325], [-0.095, R], [0.095, R], [0.125, 0.325], [0.115, 0.255], [0.075, 0.245], [0.04, 0.2]], P = (i, [x, r]) => { const a = i / n * Math.PI * 2; return [x, Math.sin(a) * r, Math.cos(a) * r]; };
  for (let i = 0; i < n; i++) { for (let j = 0; j + 1 < tyre.length; j++) q.quad('trim', P(i, tyre[j]), P(i, tyre[j + 1]), P(i + 1, tyre[j + 1]), P(i + 1, tyre[j]), j < 5 ? RUBBER : STEEL); q.tri('trim', [0.035, 0, 0], P(i + 1, [0.035, 0.21]), P(i, [0.035, 0.21]), WELL); q.tri('trim', [-0.11, 0, 0], P(i, [-0.11, 0.25]), P(i + 1, [-0.11, 0.25]), WELL); }
  for (let k = 0; k < 5; k++) for (const o of detail ? [-0.13, 0.13] : [0]) { const a = k / 5 * Math.PI * 2 + o, w = detail ? 0.024 : 0.045, c = Math.cos(a), s = Math.sin(a), v = (r, t, x) => [x, s * r + c * t, c * r - s * t]; q.quad('trim', v(0.03, -w, 0.1), v(0.03, w, 0.1), v(0.244, w, 0.082), v(0.244, -w, 0.082), STEEL); if (detail) for (const e of [-1, 1]) q.quad('trim', ...[v(0.03, w * e, 0.1), v(0.244, w * e, 0.082), v(0.244, w * e, 0.045), v(0.03, w * e, 0.045)].map((p, i, l) => l[e > 0 ? 3 - i : i]), [0.25, 0.26, 0.28]); }
  for (let i = 0; i < n; i += 2) q.tri('trim', [0.112, 0, 0], P(i + 2, [0.104, 0.045]), P(i, [0.104, 0.045]), [0.3, 0.31, 0.33]);
  return q.done().trim;
}

/**
 * The car for i70.js. Made once when the page loads; dress(group, colour) puts it into the group the game drives.
 * update(dt, speed, steer) turns the wheels and lights the brakes. setDetail(true) is the desktop version.
 */
export function createPlayerCar({ THREE, NIGHT }) {
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const paint = std({ color: 0xf5b942, metalness: 0.12, roughness: 0.4 }), trim = std({ metalness: 0.1, roughness: 0.42 }), glass = std({ metalness: 0, roughness: 0.12 });
  const tail = std({ color: 0x7a0c0c, emissive: 0xff1c14, emissiveIntensity: NIGHT ? 1.7 : 0.55, roughness: 0.3 }), head = std({ color: 0xfff7e2, emissive: 0xfff0c8, emissiveIntensity: NIGHT ? 2 : 0.35, roughness: 0.2 });
  const tag = canvas(256, 128, (g) => { g.fillStyle = '#eef3f6'; g.fillRect(0, 0, 256, 128); const s = g.createLinearGradient(0, 0, 0, 40); s.addColorStop(0, '#6fa3cc'); s.addColorStop(1, '#eef3f6'); g.fillStyle = s; g.fillRect(0, 0, 256, 40); g.strokeStyle = '#1d3f66'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 122); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1d3f66'; g.font = '700 21px Arial, sans-serif'; g.fillText('MISSOURI', 128, 21); g.font = '900 60px "Arial Narrow", Arial, sans-serif'; g.fillText('BLU 70', 128, 74, 224); });
  const plate = new THREE.MeshStandardMaterial({ map: tag, roughness: 0.5 }); if (NIGHT) { plate.emissive.set(0xffffff); plate.emissiveMap = tag; plate.emissiveIntensity = 0.35; }
  const under = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: canvas(64, 128, (g) => { g.filter = 'blur(7px)'; g.fillStyle = `rgba(0,0,0,${NIGHT ? 0.6 : 0.72})`; g.fillRect(13, 13, 38, 102); }) });
  const materials = { paint, trim, glass, tail, head, plate }, geometry = (d) => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d[k], n)); return g; };
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 5.7).rotateX(-Math.PI / 2), under); shadow.position.y = 0.035; shadow.renderOrder = 1;
  const make = (detail) => { const g = new THREE.Group(); for (const [k, d] of Object.entries(buildBody(detail))) { const m = new THREE.Mesh(geometry(d), materials[k]); m.name = 'i70-car-' + k; g.add(m); } const w = new THREE.InstancedMesh(geometry(buildWheel(detail)), trim, 4); w.name = 'i70-car-wheels'; w.frustumCulled = false; g.add(w); g.userData.wheels = w; return g; };
  const light = make(false), root = new THREE.Group(); root.name = 'i70-car'; root.add(light, shadow); let full = null, env = null, detail = false, roll = 0, turn = 0, last = 0, glow = 0;
  /** What the paint reflects on the desktop version: a small painted sky, treeline and road. */
  function sky() {
    const w = 64, h = 32, d = new Float32Array(w * h * 4), k = NIGHT ? 0.07 : 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (y + 0.5) / h, a = x / w * Math.PI * 2, tree = 0.5 + 0.02 * Math.sin(a * 5) + 0.012 * Math.sin(a * 13 + 1), sun = Math.exp(-(((x / w - 0.35) * 9) ** 2 + ((v - 0.8) * 9) ** 2)) * 3, c = v < 0.5 ? [0.16, 0.16, 0.17] : v < tree ? [0.07, 0.1, 0.05] : [mix(1.0, 0.24, (v - 0.5) * 2) + sun, mix(1.05, 0.46, (v - 0.5) * 2) + sun, mix(1.1, 0.95, (v - 0.5) * 2) + sun]; d.set([c[0] * k, c[1] * k, c[2] * k * (NIGHT ? 1.5 : 1), 1], (y * w + x) * 4); }
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  const m4 = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), qn = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  function pose() { const w = (detail ? full : light).userData.wheels; [[-1, WHEELS.front], [1, WHEELS.front], [-1, WHEELS.rear], [1, WHEELS.rear]].forEach(([s, z], i) => { e.set(s * roll, (z > 0 ? turn : 0) + (s < 0 ? Math.PI : 0), 0); w.setMatrixAt(i, m4.compose(p.set(s * WHEELS.x, WHEELS.r, z), qn.setFromEuler(e), one)); }); w.instanceMatrix.needsUpdate = true; }
  pose();
  return {
    root, materials, shadow, get braking() { return glow > 0; }, get sky() { return env; }, get detail() { return detail; },
    dress(group, color) { group.clear(); paint.color.set(color); last = 0; group.add(root); return group; },
    setDetail(on) {
      if (on === detail) return; if (on && !full) { full = make(true); env = sky(); root.add(full); }
      detail = on; light.visible = !on; if (full) full.visible = on;
      for (const [m, metal, rough, k] of [[paint, 0.42, 0.26, NIGHT ? 0.8 : 0.62], [trim, 0.25, 0.3, NIGHT ? 0.8 : 0.6], [glass, 0, 0.05, 0.55]]) { m.envMap = on ? env : null; m.envMapIntensity = k; [m.metalness, m.roughness] = on ? [metal, rough] : m === paint ? [0.12, 0.4] : m === trim ? [0.1, 0.42] : [0, 0.12]; m.needsUpdate = true; } pose();
    },
    update(dt, v, steer = 0) {
      if (dt <= 0) return; roll = (roll + v / WHEELS.r * dt) % (Math.PI * 2); turn += (clamp(steer, -0.32, 0.32) - turn) * Math.min(1, dt * 8);
      const slowing = v < last - 6 * dt; last = v; glow = slowing ? 0.18 : Math.max(0, glow - dt); tail.emissiveIntensity = (NIGHT ? 1.7 : 0.55) * (glow > 0 ? 2.4 : 1); pose();
    },
  };
}
