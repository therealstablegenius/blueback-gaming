/**
 * RIVER RUN TOWNS — the waterfronts you pass: brick main streets, houses, steeples, grain elevators and water towers; marinas with slips and your
 * houseboat; the Capitol at Jefferson City; the Kansas City and St. Louis skylines and the Gateway Arch. No downloads, no real business names.
 * One mesh for each town, standing where riverboat.js put its plain blocks. Windows are worked out in the shader, so a tower costs a few triangles.
 * The Arch follows the curve and the triangular sections its builders published (R. Osserman, "Mathematics of the Gateway Arch", Notices of the AMS,
 * February 2010, https://www.ams.org/notices/201002/rtx100200220p.pdf). Buildings are invented except the Arch and the Capitol, which are simplified.
 */
import { Shape, lin } from './river-boat.js';

const fract = (v) => v - Math.floor(v), hash = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453), mix = (a, b, t) => a + (b - a) * t, dim = (c, k) => c.map((v) => v * k), pick = (l, h) => l[Math.floor(h * l.length) % l.length];
const FT = 0.3048;

/** A Shape whose walls carry window measurements: wall = metres along, metres up, bay width, storey height; look = window share across, share up, seed. */
class Town extends Shape {
  constructor(place) { super(); this.w = []; this.k = []; this.place = place; this.ox = this.oz = 0; this.c0 = 1; this.s0 = 0; }
  tri(...a) { const n = this.p.length; super.tri(...a); for (let i = n; i < this.p.length; i += 3) { const x = this.p[i], z = this.p[i + 2], u = this.n[i], v = this.n[i + 2]; this.p[i] = this.ox + x * this.c0 + z * this.s0; this.p[i + 2] = this.oz - x * this.s0 + z * this.c0; this.n[i] = u * this.c0 + v * this.s0; this.n[i + 2] = -u * this.s0 + v * this.c0; this.w.push(0, 0, 0, 0); this.k.push(0, 0, 0); } }
  /** Work in the frame of a spot on the bank: along the river, metres from mid-channel; +x points away from the water. */
  at(along, out, f, turn = 0) { const p = this.place(along, out), a = p.yaw + turn, keep = [this.ox, this.oz, this.c0, this.s0]; this.ox = p.x; this.oz = p.z; this.c0 = Math.cos(a); this.s0 = Math.sin(a); f(); [this.ox, this.oz, this.c0, this.s0] = keep; }
  glow(f) { const n = this.w.length; f(); for (let i = n; i < this.w.length; i += 4) this.w[i + 2] = -1; }
  /** Four walls and a roof; win: [bay, storey, share across, share up] or null. */
  block(w, h, d, x, y, z, col, win, { roof = dim(col, 0.6), seed = 1, base = 0 } = {}) {
    const X = w / 2, Z = d / 2, sides = [[[-X, Z], [X, Z], w], [[X, -Z], [-X, -Z], w], [[X, Z], [X, -Z], d], [[-X, -Z], [-X, Z], d]];
    sides.forEach(([a, b, l], i) => { const n = this.w.length; this.quad([x + a[0], y, z + a[1]], [x + b[0], y, z + b[1]], [x + b[0], y + h, z + b[1]], [x + a[0], y + h, z + a[1]], col); if (!win) return; const bays = Math.max(1, Math.round(l / win[0])), U = bays, V = (h - base) / win[1]; [[0, -base / win[1]], [U, -base / win[1]], [U, V], [0, -base / win[1]], [U, V], [0, V]].forEach((q, j) => { this.w.splice(n + j * 4, 4, q[0], q[1], l / bays, win[1]); this.k.splice(n / 4 * 3 + j * 3, 3, win[2], win[3], seed + i * 7); }); });
    this.quad([x - X, y + h, z + Z], [x + X, y + h, z + Z], [x + X, y + h, z - Z], [x - X, y + h, z - Z], roof);
  }
  gable(w, h, d, x, y, z, col, wall) { const X = w / 2 + 0.4, Z = d / 2 + 0.4; this.quad([x - X, y, z + Z], [x + X, y, z + Z], [x + X, y + h, z], [x - X, y + h, z], col); this.quad([x + X, y, z - Z], [x - X, y, z - Z], [x - X, y + h, z], [x + X, y + h, z], col); for (const s of [-1, 1]) { const a = [x + s * w / 2, y, z + d / 2], b = [x + s * w / 2, y, z - d / 2], c = [x + s * w / 2, y + h, z]; s > 0 ? this.tri(a, b, c, wall) : this.tri(b, a, c, wall); } }
  /** A turned shape: rows of [radius, height]. */
  turned(rows, x, z, col, n = 16) { this.sheet(rows.map(([r, y]) => Array.from({ length: n + 1 }, (_, j) => { const a = j / n * Math.PI * 2; return [x + Math.sin(a) * r, y, z + Math.cos(a) * r]; })), col, true); }
}
const BRICK = [0x7a3b2a, 0x8b4a33, 0x6b3a2c, 0x9a6a4a, 0xa88f72, 0x5e3a30].map(lin), CLAP = [0xe6e2d6, 0xd9d3c0, 0xb9c4c8, 0xc9b98f, 0xe9e6df, 0x9fae9a].map(lin), STONE = [0xb7ad98, 0x9c9384, 0x8a8f94, 0xa39a8c, 0x6f767d, 0x77685a].map(lin), GLASS = [0x3f5563, 0x4a5a5c, 0x2f4552, 0x58676b].map(lin), ROOF = [0x4a4643, 0x5a4a42, 0x3d4247].map(lin), wood = lin(0x8d7358), white = lin(0xe9e7df), steel = lin(0x9aa0a3), tin = lin(0xb4b8b8);

function shop(S, along, out, y, k) { // a brick main-street front, its face to the river (−x)
  const w = 8 + hash(k, 1) * 5, storeys = hash(k, 2) < 0.65 ? 2 : 3, h = 4.4 + (storeys - 1) * 3.7, d = 17 + hash(k, 3) * 6, c = pick(BRICK, hash(k, 4)), tr = dim(c, 1.45);
  S.at(along, out, () => { S.block(d, h, w, d / 2, y, 0, c, [2.3, 3.7, 0.44, 0.56], { seed: k, base: 4.4, roof: ROOF[0] }); S.box(0.5, 0.65, w, -0.12, y + h - 0.3, 0, tr); S.box(0.3, 0.3, w, -0.1, y + 4.1, 0, tr); const n = S.w.length; S.quad([-0.06, y + 0.5, -w / 2 + 0.6], [-0.06, y + 0.5, w / 2 - 0.6], [-0.06, y + 3.3, w / 2 - 0.6], [-0.06, y + 3.3, -w / 2 + 0.6], lin(0x2a2320)); const b = 3; [[0, 0], [b, 0], [b, 1], [0, 0], [b, 1], [0, 1]].forEach((q, j) => { S.w.splice(n + j * 4, 4, q[0], q[1], w / b, 2.8); S.k.splice(n / 4 * 3 + j * 3, 3, 0.88, 0.84, k + 50); });
    if (hash(k, 5) < 0.7) { const a = pick([0x7a2320, 0x24503a, 0x2b3f63, 0xc2b48c].map(lin), hash(k, 6)); S.quad([-1.9, y + 3.0, -w / 2 + 0.5], [-1.9, y + 3.0, w / 2 - 0.5], [-0.05, y + 3.9, w / 2 - 0.5], [-0.05, y + 3.9, -w / 2 + 0.5], a); } S.box(0.9, 1.6, 0.9, d * 0.6, y + h, w * 0.28, c); }); return w;
}
function house(S, along, out, y, k) { const w = 9 + hash(k, 7) * 4, d = 8 + hash(k, 8) * 3, h = hash(k, 9) < 0.5 ? 3.4 : 6.2, c = pick(CLAP, hash(k, 10)); S.at(along, out, () => { S.block(w, h, d, 0, y, 0, c, [2.6, 3.0, 0.36, 0.5], { seed: k }); S.gable(w, 3.1, d, 0, y + h, 0, pick(ROOF, hash(k, 11)), c); S.box(0.8, 3.4, 0.8, w * 0.3, y + h + 0.4, 0.6, BRICK[0]); S.box(2, 0.2, d * 0.8, -w / 2 - 1, y + 2.6, 0, white); for (const z of [-0.36, 0.36]) S.box(0.16, 2.6, 0.16, -w / 2 - 1.8, y, z * d, white); }, (hash(k, 12) - 0.5) * 0.5 + (hash(k, 13) < 0.4 ? Math.PI / 2 : 0)); }
function church(S, along, out, y) { S.at(along, out, () => { S.block(24, 7, 11, 6, y, 0, BRICK[1], [4, 7, 0.24, 0.66], { seed: 3 }); S.gable(24, 5.4, 11, 6, y + 7, 0, ROOF[2], BRICK[1]); S.block(5, 15, 5, -8, y, 0, BRICK[1], [5, 7.5, 0.2, 0.4], { seed: 4 }); S.turned([[3.3, y + 15], [2.1, y + 20], [0.02, y + 33]], -8, 0, lin(0x54605c), 8); S.box(0.16, 2.2, 0.16, -8, y + 32.6, 0, white); S.box(0.16, 0.16, 1.2, -8, y + 34, 0, white); }); }
function elevator(S, along, out, y, big) { S.at(along, out, () => { const n = big ? 6 : 4; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) S.turned([[4.1, y - 2], [4.1, y + 31]], r * 8.4, (i - (n - 1) / 2) * 8.3, dim(lin(0xcac5b6), 0.92 + hash(i, r) * 0.14), 12); S.block(18, 2.2, n * 8.3 + 1, 4.2, y + 31, 0, lin(0xb7b2a4), null); S.block(9, 8, n * 8.3 - 12, 4.2, y + 33, 0, lin(0xc4bfb1), [6, 8, 0.25, 0.16], { seed: 9 }); S.block(9, 47, 8, 4.2, y - 2, n * 4.15 + 4.6, lin(0xbdb8aa), [4.5, 9, 0.2, 0.12], { seed: 11 });
  S.box(1.4, 1.4, 1.4, -4, y + 30, 0, steel); S.pipe([-4, y + 30.5, 0], [-58, y + 13, 0], 0.7, steel, 6); S.pipe([-58, y + 13, 0], [-60, y + 7, 0], 0.55, dim(steel, 0.7), 6); for (const x of [-22, -42]) for (const z of [-1.4, 1.4]) S.pipe([x, y - 5, z], [x, mix(y + 30, y + 13, (x + 4) / -54), z * 0.3], 0.18, dim(steel, 0.6), 4); }); } // the leg that loads barges
function tank(S, along, out, y) { S.at(along, out, () => { S.turned([[2.4, y - 1], [1.5, y + 4], [1.4, y + 24], [2.8, y + 27.5], [6.6, y + 31], [7.6, y + 34.5], [6.6, y + 38], [3.2, y + 40.2], [0.02, y + 40.8]], 0, 0, lin(0xd3dadb), 16); }); }
function dam(S, along, out, y, k) { S.at(along, out, () => { S.block(26, 9, 44, 0, y, 0, pick(BRICK, hash(k, 20)), [3.4, 4.5, 0.52, 0.56], { seed: k }); S.box(0.5, 0.6, 44.3, -13, y + 8.8, 0, dim(BRICK[2], 1.3)); S.turned([[1.6, y], [1.0, y + 26]], 5, 24, BRICK[1], 9); }); } // a brick riverside works
function tower(S, along, out, k, tall) { // setbacks, a crown, plant on the roof
  const kind = hash(k, 31), w = 24 + hash(k, 32) * 18, d = 24 + hash(k, 33) * 18, glass = kind > 0.66, c = glass ? pick(GLASS, hash(k, 34)) : kind > 0.3 ? pick(STONE, hash(k, 34)) : pick(BRICK, hash(k, 34)), win = glass ? [2.2, 3.7, 0.86, 0.8] : kind > 0.3 ? [3.2, 3.8, hash(k, 35) < 0.5 ? 0.5 : 0.86, 0.5] : [3.0, 3.6, 0.42, 0.52]; let y = -1, W = w, D = d, left = tall;
  S.at(along, out, () => { const steps = tall < 45 ? 1 : glass ? 1 + (hash(k, 36) < 0.5) : 2 + (hash(k, 37) < 0.6); for (let i = 0; i < steps; i++) { const h = i === steps - 1 ? left : left * (i ? 0.55 : 0.42 + hash(k, 38) * 0.2); S.block(W, h, D, 0, y, 0, c, win, { seed: k * 3 + i, roof: lin(0x3f3f3f) }); if (!glass) { S.box(W + 0.7, 0.9, D + 0.7, 0, y + h - 0.5, 0, dim(c, 1.25)); } y += h; left -= h; if (i < steps - 1) { W *= 0.74; D *= 0.74; } }
    S.block(W * 0.45, 4.5, D * 0.4, W * 0.08, y, 0, dim(c, 0.6), null); if (tall > 110) { if (hash(k, 39) < 0.45) S.turned([[W * 0.36, y], [W * 0.3, y + 7], [W * 0.12, y + 15], [0.02, y + 24]], 0, 0, lin(0x5f7f74), 8); else S.pipe([0, y, 0], [0, y + 24, 0], 0.4, white, 4); S.glow(() => S.box(1, 1, 1, 0, y + 24, 0, [1.2, 0.04, 0.02])); } });
}
function capitol(S, along, out) { S.at(along, out, () => { const c = lin(0xd9d3c2), win = [4.4, 7, 0.3, 0.52], y = 8; S.quad([-52, -1, 95], [-52, -1, -95], [-34, y, -68], [-34, y, 68], lin(0x5b6b38)); S.block(68, y + 1, 136, 0, -1, 0, lin(0x8f8a74), null); S.block(38, 24, 128, 4, y, 0, c, win, { seed: 2 }); S.block(50, 25, 34, 2, y, 0, c, win, { seed: 5 }); S.box(40, 1.1, 130, 4, y + 23.4, 0, dim(c, 1.1));
  for (let i = 0; i < 8; i++) S.turned([[1.15, y + 5], [1.0, y + 22]], -27, (i - 3.5) * 4.2, dim(c, 1.08), 9); S.box(8, 3, 34, -26, y + 22, 0, c); S.gable(8, 5, 34, -26, y + 25, 0, c, c); for (let i = 0; i < 5; i++) S.box(3, 1, 30, -31 - i * 2, y + 4 - i, 0, dim(c, 0.9));
  S.turned([[17, y + 25], [17, y + 32], [14.5, y + 33]], 0, 0, c, 20); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; S.box(1.1, 12, 1.1, Math.sin(a) * 14.4, y + 33, Math.cos(a) * 14.4, dim(c, 1.1)); } S.turned([[11.8, y + 33], [11.8, y + 45]], 0, 0, dim(c, 0.55), 20); S.turned([[15.4, y + 45], [15.4, y + 46.6], [13, y + 47], [12.6, y + 51], [11.4, y + 56.5], [8.8, y + 61.5], [5, y + 65], [3, y + 66], [2.8, y + 71], [1.6, y + 74], [0.02, y + 77]], 0, 0, dim(c, 1.02), 24); }); }

function boatAt(S, x, z, k, sd) { const c = pick([0xe9e9e4, 0x27405e, 0xe4e0d2, 0x7c2522].map(lin), hash(k, 61)), l = 6.5 + hash(k, 62) * 3, w = 2.5; const P = [[-l / 2, w / 2], [l * 0.1, w / 2], [l * 0.36, w * 0.3], [l / 2, 0]]; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const [a, p] = P[i], [b, q] = P[i + 1], A = [x + a * sd, 0, z + s * p * 0.75], B = [x + b * sd, 0, z + s * q * 0.75], C = [x + b * sd, 1.25, z + s * q], D = [x + a * sd, 1.1, z + s * p]; (s * sd > 0) ? S.quad(A, B, C, D, c) : S.quad(B, A, D, C, c); const E = [x + a * sd, 1.0, z], F = [x + b * sd, 1.1, z]; (s * sd > 0) ? S.quad(D, C, F, E, white) : S.quad(C, D, E, F, white); } S.box(0.1, 1.1, w * 1, x - l / 2 * sd, 0, z, c); S.box(1.9, 1.0, 1.7, x, 1.0, z, white, { topW: 0.7 }); S.box(2.4, 0.09, 2.1, x - 0.2 * sd, 2.7, z, k % 2 ? lin(0x26405f) : white); for (const s of [-0.9, 0.9]) S.box(0.07, 1.7, 0.07, x - 0.8 * sd, 1.0, z + s, steel); }
/** x runs away from the river here, 0 at mid-channel, so the docks are where the game keeps them: a float at 147–157 m, your houseboat at 118 m. */
function marina(S, HALF, small) {
  S.at(0, 0, () => {
    const D = HALF + 12, top = 0.85, plank = (w, d, x, z) => { S.box(w, 0.32, d, x, top - 0.32, z, wood); S.box(w * 0.94, 0.5, d * 0.98, x, 0, z, lin(0x23262a)); }; plank(5, 120, D - 1, 0);
    for (let z = -56; z <= 56; z += 16) { S.pipe([D + 1.9, -1, z], [D + 1.9, 3.4, z], 0.2, dim(wood, 0.7), 6); S.pipe([D + 1.9, 3.4, z], [D + 1.9, 3.65, z], 0.24, white, 6); if (!(z % 32)) { S.pipe([D - 3, top, z], [D - 3, top + 3.2, z], 0.06, steel, 4); S.glow(() => S.box(0.5, 0.16, 0.3, D - 3.2, top + 3.2, z, lin(0xffdc9a))); } }
    // Original fictional gangway: keep the deck surface and both landings exactly where the port already puts them.
    // Closed 100 mm deck, supported handrails and midrails. The slope is existing scenery, not an accessibility certification.
    const x0 = D + 1.4, x1 = D + 14, y0 = top, y1 = 2.9, thickness = 0.1;
    const A = [x0, y0, 3], B = [x1, y1, 3], C = [x1, y1, 1], E = [x0, y0, 1];
    const [a, b, c, e] = [A, B, C, E].map(([x, y, z]) => [x, y - thickness, z]);
    S.quad(A, B, C, E, wood);
    S.quad(e, c, b, a, dim(wood, 0.65));
    S.quad(a, b, B, A, wood); S.quad(b, c, C, B, wood);
    S.quad(c, e, E, C, wood); S.quad(e, a, A, E, wood);
    const start = x0 + 0.08, end = x1 - 0.08, heightAt = (x) => mix(y0, y1, (x - x0) / (x1 - x0));
    for (const z of [1.08, 2.92]) {
      for (let j = 0; j <= 6; j++) {
        const x = mix(start, end, j / 6), y = heightAt(x);
        S.box(0.10, 1.065, 0.10, x, y - 0.03, z, steel);
      }
      for (const [h, r] of [[1, 0.04], [0.50, 0.025]])
        S.pipe([start, heightAt(start) + h, z], [end, heightAt(end) + h, z], r, steel, small ? 4 : 6);
    }
    for (const [z, k] of [[-50, 1], [-36, 2], [-22, 3], [24, 4], [38, 5], [52, 6]]) { plank(11, 1.3, D - 9, z); boatAt(S, D - 9, z + 4.4, k, k % 2 ? 1 : -1); if (k % 3) boatAt(S, D - 9, z - 4.4, k + 9, -1); }
    for (const Z of [-36, 38]) { S.quad([D - 15.6, 4.3, Z + 14], [D - 9, 5.6, Z + 14], [D - 9, 5.6, Z - 14], [D - 15.6, 4.3, Z - 14], tin); S.quad([D - 9, 5.6, Z + 14], [D - 2.4, 4.3, Z + 14], [D - 2.4, 4.3, Z - 14], [D - 9, 5.6, Z - 14], tin); S.quad([D - 15.6, 4.26, Z - 14], [D - 2.4, 4.26, Z - 14], [D - 2.4, 4.26, Z + 14], [D - 15.6, 4.26, Z + 14], dim(tin, 0.45)); for (const z of [-14, 0, 14]) for (const x of [-15, -3]) S.pipe([D + x, 0, Z + z], [D + x, 4.3, Z + z], 0.09, steel, 4); } // covered slips
    plank(D - 3 - (HALF - 17), 2, (D - 3 + HALF - 17) / 2, -4); // the walk out to your houseboat
    S.block(9, 3.2, 14, D + 21, 2.6, -22, CLAP[2], [2.4, 3.2, 0.5, 0.5], { seed: 77 }); S.gable(9, 2.4, 14, D + 21, 5.8, -22, ROOF[2], CLAP[2]); for (const z of [-3, -1.6]) S.box(0.8, 1.7, 0.6, D - 1.6, top, z - 6, lin(z < -2 ? 0xb3261e : 0xe2e0d8)); // the store and two fuel pumps
  });
  // your houseboat, on pontoons
  S.at(0, HALF - 22, () => {
    for (const x of [-3, 3]) S.pad(2, 1.5, 27, x, 0.25, 0, lin(0x8f969a), 0.3, small ? 4 : 7); S.box(9, 0.35, 26, 0, 0.95, 0, white); S.box(8.8, 0.06, 25.8, 0, 1.3, 0, wood);
    S.block(7.4, 2.8, 17, 0, 1.36, -1.5, lin(0xe8e5da), [2.4, 2.8, 0.76, 0.56], { seed: 21, roof: wood }); S.box(9, 0.22, 21.5, 0, 4.16, -0.6, white); S.box(7.44, 0.3, 17.04, 0, 1.5, -1.5, lin(0x23405f)); S.block(6, 2.5, 9, 0, 4.38, -3.6, lin(0xe8e5da), [2.2, 2.5, 0.74, 0.56], { seed: 23, roof: white }); S.box(7.4, 0.2, 11, 0, 6.88, -3.4, white); S.box(4.6, 0.12, 5, 0, 7.02, -3.4, lin(0x25364a)); // solar panels
    for (const [y, x, z0, z1] of [[1.36, 4.35, -12.8, 12.8], [4.38, 4.35, -11.2, 10]]) for (const h of [0.55, 1.05]) { for (const s of [-1, 1]) S.pipe([x * s, y + h, z0], [x * s, y + h, z1], 0.04, steel, 4); for (const z of [z0, z1]) S.pipe([-x, y + h, z], [x, y + h, z], 0.04, steel, 4); } if (!small) for (const s of [-1, 1]) for (let z = -11; z <= 10; z += 2.6) { S.pipe([s * 4.35, 1.36, z], [s * 4.35, 4.2, z], 0.05, steel, 4); S.pipe([s * 4.35, 4.38, z], [s * 4.35, 5.43, z], 0.035, steel, 4); }
    S.turned([[1.45, 4.38], [1.5, 5.2], [1.3, 5.22], [1.28, 5.05]], 1.6, 6.2, lin(0x7a4d30), 14); S.turned([[1.28, 5.05], [0.01, 5.05]], 1.6, 6.2, lin(0x4aa3b8), 14); S.box(1.5, 0.3, 1.9, -2, 4.6, 6, lin(0xd9cdb0)); S.box(1.5, 0.7, 0.3, -2, 4.7, 7, lin(0xd9cdb0)); S.box(3.4, 0.1, 3.4, 0, 6.9, 3.4, lin(0x31506e)); for (const x of [-1.5, 1.5]) S.pipe([x, 4.38, 4.8], [x, 6.9, 4.8], 0.05, steel, 4);
    S.glow(() => { for (const z of [-9, -3, 3]) for (const s of [-1, 1]) S.box(0.16, 0.22, 0.3, s * 3.78, 3.6, z, lin(0xffcf87)); });
  });
}
/** The Gateway Arch, 630 ft tall and 630 ft wide, across the x axis. */
export function archGeometry(THREE, steps = 44) {
  const A = 68.7672, B = 0.0100333, half = 299.2239, top = 625.0925, S = new Shape(), rows = []; for (let i = 0; i <= steps; i++) { const x = -half + 2 * half * i / steps, Y = A * (Math.cosh(B * x) - 1), y = top - Y, q = 125.1406 + 1.81977 * Y, side = Math.sqrt(q * 4 / Math.sqrt(3)), sl = -A * B * Math.sinh(B * x), l = Math.hypot(1, sl), out = [-sl / l, 1 / l], r = side / (2 * Math.sqrt(3)); rows.push([[x + out[0] * r, y + out[1] * r, side / 2], [x + out[0] * r, y + out[1] * r, -side / 2], [x - out[0] * r * 2, y - out[1] * r * 2, 0]].map((p) => p.map((v) => v * FT))); }
  for (let i = 0; i < steps; i++) for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; S.quad(rows[i][j], rows[i + 1][j], rows[i + 1][k], rows[i][k], [1, 1, 1]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3)); return g;
}

/** What stands in a town. place(along, out) says where a spot on the bank is. */
export function buildTown({ t, i, HALF, place, small }) {
  const S = new Town(place), KC = t.name.startsWith('Kansas City'), SL = t.name.startsWith('St. Louis'), big = KC || SL, base = HALF + 24;
  if (t.marina) marina(S, HALF, small);
  if (big) { const n = small ? 30 : 46, seed = KC ? 100 : 400; for (let k = 0; k < n; k++) { const u = hash(seed + k, 51) * 2 - 1, along = (KC ? 90 : 60) + u * 560, out = base + 190 + hash(seed + k, 52) * 560, core = Math.exp(-(((along - 80) / 260) ** 2) - ((out - 580) / 260) ** 2), tall = 16 + core * (60 + hash(seed + k, 53) ** 1.3 * 130) + hash(seed + k, 54) * 18; if (SL && Math.abs(along) < 90 && out < HALF + 330) continue; tower(S, along, out, seed + k, tall); } // the riverfront: old brick warehouses
    for (let k = 0; k < 8; k++) if (!(SL && Math.abs(k - 3.5) < 2)) dam(S, (k - 3.5) * 82, base + 92 + hash(k, seed) * 20, 0.6, k + seed); elevator(S, KC ? -430 : 470, base + 80, 1.5, true); if (SL) S.at(0, HALF + 160, () => { S.quad([-130, 0.6, 330], [150, 0.6, 330], [150, 0.6, -330], [-130, 0.6, -330], lin(0x6f7550)); for (let s = 0; s < 6; s++) S.box(6, 1, 180, -112 + s * 6, s * 0.5 - 0.6, 0, lin(0x9a958a)); }); }
  else { const n = small ? 9 : 14, seed = i * 31 + 7; let a = -70 - hash(seed, 1) * 20; for (let k = 0; k < n; k++) { if (k === (n >> 1)) a += 14; const w = 8 + hash(seed + k, 1) * 5; shop(S, a + w / 2, base + 58, 1.9, seed + k); a += w + 0.15; }
    const h = small ? 12 : 24; for (let k = 0; k < h; k++) { const s = k % 2 ? 1 : -1, along = s * (105 + (k >> 1) * 27 + hash(seed + k, 60) * 14); house(S, along, base + 62 + hash(seed + k, 61) * 120, 1.1, seed + k + 200); } for (let k = 0; k < h / 2; k++) house(S, (hash(seed + k, 62) - 0.5) * 230, base + 120 + hash(seed + k, 63) * 70, 0.8, seed + k + 300);
    church(S, 48, base + 128, 0.6); tank(S, -175, base + 205, 0); if (i % 2 || t.name === 'Lexington') elevator(S, i % 4 < 2 ? 330 : -330, base + 66, 1.2, false); else dam(S, -300, base + 74, 1.0, seed); if (t.name === 'Jefferson City') capitol(S, -40, HALF + 262); }
  return S;
}

const WINDOWS = `\n if (vWall.z > .1) { vec2 fw = fwidth(vWall.xy), f = fract(vWall.xy), cell = floor(vWall.xy), hw = vLook.xy * .5; vec2 e = clamp((hw - abs(f - vec2(.5, .52))) / max(fw, 1e-4) + .5, 0., 1.); float far = clamp(max(fw.x, fw.y) * 1.6 - .3, 0., 1.), pane = mix(e.x * e.y, vLook.x * vLook.y, far) * step(0., vWall.y); float h = fract(sin(dot(cell + vLook.z, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(h * 57.3); vec3 glassy = mix(vec3(.018, .024, .03), vec3(.13, .17, .2), h2 * .7 + .3 * f.y); float mull = (1. - far) * smoothstep(fw.x * 1.2, 0., abs(f.x - .5)) * step(vLook.x, .8); glassy = mix(glassy, vec3(.35, .34, .31), mull * .7); diffuseColor.rgb = mix(diffuseColor.rgb, glassy, pane); lit = pane * mix(step(.58, h), .42, far) * (.5 + .7 * h2); }\n`;
/** Hides the plain blocks and stands these in their places. Everything is made here, once. */
export function createTowns({ THREE, towns, at, LEN, HALF, small, uNight }) {
  const root = new THREE.Group(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }); root.name = 'river-towns';
  m.onBeforeCompile = (o) => { o.uniforms.uNight = uNight; o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 wall; attribute vec3 look; varying vec4 vWall; varying vec3 vLook;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWall = wall; vLook = look;'); o.fragmentShader = o.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying vec4 vWall; varying vec3 vLook;').replace('#include <color_fragment>', `#include <color_fragment>\n float lit = 0.; ${WINDOWS}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vWall.z < -.5 ? diffuseColor.rgb * mix(.3, 2.4, uNight) : vec3(1., .74, .42) * lit * uNight * .62;'); };
  m.customProgramCacheKey = () => 'river-towns'; let triangles = 0;
  const made = towns.map((t, i) => { const o = at(t.s), place = (along, out) => { const p = at(Math.max(1, Math.min(LEN - 2, t.s + along))), lat = out * t.sd; return { x: p.x + Math.cos(p.hdg) * lat - o.x, z: p.z - Math.sin(p.hdg) * lat - o.z, yaw: p.hdg + (t.sd < 0 ? Math.PI : 0) }; }, S = buildTown({ t, i, HALF, place, small }), g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', S.p, 3], ['normal', S.n, 3], ['color', S.c, 3], ['wall', S.w, 4], ['look', S.k, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); triangles += S.p.length / 9; const mesh = new THREE.Mesh(g, m); mesh.name = 'river-town'; mesh.position.set(o.x, 0, o.z); mesh.receiveShadow = true; root.add(mesh); return { t, mesh }; });
  const arched = towns.find((t) => t.arch), arch = arched ? archGeometry(THREE, small ? 28 : 48) : null;
  return { root, triangles: Math.round(triangles / Math.max(1, towns.length)),
    hang(scene) { scene.add(root); for (const { t } of made) { for (const o of t.plain ?? []) o.visible = false; if (t.houseboat) for (const o of t.houseboat.children) { const plate = o.geometry?.type === 'PlaneGeometry'; o.visible = plate; if (plate) { o.position.set(0, 5.0, 10.12); o.scale.setScalar(0.9); } } } if (arch) { arched.arch.geometry = arch; arched.arch.material = arched.arch.material.clone(); arched.arch.material.roughness = 0.3; arched.arch.material.flatShading = false; } },
    update(camera) { for (const { mesh } of made) mesh.visible = (mesh.position.x - camera.position.x) ** 2 + (mesh.position.z - camera.position.z) ** 2 < 9500 * 9500; } };
}
