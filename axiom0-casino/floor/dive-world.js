/**
 * OZARK DEEP · the world — Cipher Hollow Lake, the town it drowned, and the cave under the bluff.
 *  The lake (fiction, set in the real Ozarks) filled a valley in 1931 and swallowed the town of Cipher Hollow:
 *  main street at 150 ft, the bluff wall at 390 ft, and in the wall a karst cave — Ozark limestone, like the
 *  real thing — full of things that have never seen light.
 *  Units: metres. Lake surface y = 0. +z is south (toward the boat), −z north (toward the bluff).
 */
import * as THREE from './three.module.js';

export const LAKE = Object.freeze({ name: 'Cipher Hollow Lake', lat0: 38.0571, lon0: -92.7184, town: 'Cipher Hollow', flooded: 1931 });
export function gpsOf(x, z) { const lat = LAKE.lat0 - z / 111320, lon = LAKE.lon0 + x / (111320 * Math.cos(LAKE.lat0 * Math.PI / 180)); return { lat, lon }; }
export const CLIFF_Z = -420;
export const BOAT = Object.freeze({ x: 40, z: 250 });

const sm = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Lake bottom height (y, negative = depth) at x, z. */
export function bottomY(x, z) {
  let y;
  if (z > 200) y = -2 - (300 - Math.min(300, z)) / 100 * 18;
  else if (z > 120) y = -20 - sm(200, 120, z) * 26;
  else if (z > -150) y = -46;
  else if (z > -380) y = -46 - sm(-150, -380, z) * 59;
  else y = -105 - sm(-380, -420, z) * 16;
  const ax = Math.abs(x); if (ax > 300) y = Math.min(3, y + (ax - 300) * 0.6);
  if (z > 300) y = Math.min(3, y + (z - 300) * 0.4);
  y += Math.sin(x * 0.05) * Math.cos(z * 0.043) * 0.8 + Math.sin(x * 0.17 + z * 0.11) * 0.25;
  return y;
}

/* ---------------- the cave (signed distance: negative = water you can swim in) ---------------- */
export const CAVE_NODES = Object.freeze({
  E: [0, -117.5, -416], N1: [0, -118, -445], H: [0, -121, -480],
  a1: [-30, -123, -500], A: [-60, -125, -520], b1: [30, -119, -505], B: [62, -118, -525],
  c1: [0, -127, -515], C: [0, -131, -560], d1: [-25, -133, -590], D: [-45, -135, -615],
  g1: [95, -116, -515], G: [128, -113, -470], X: [150, -112.5, -428], XO: [150, -112, -412],
});
export const CAVE_EDGES = Object.freeze([['E', 'N1', 3.3], ['N1', 'H', 3.6], ['H', 'a1', 3.2], ['a1', 'A', 3.2], ['H', 'b1', 3.2], ['b1', 'B', 3.2], ['H', 'c1', 3.4], ['c1', 'C', 3.4], ['C', 'd1', 3.0], ['d1', 'D', 3.0], ['B', 'g1', 3.0], ['g1', 'G', 3.0], ['G', 'X', 3.0], ['X', 'XO', 3.2]]);
export const CHAMBERS = Object.freeze({ H: 13, A: 11, B: 11, C: 14, D: 10, G: 8 });
/** Eight golden ciphers, two in each far chamber. */
export const CIPHERS = Object.freeze([['A', [-6, 3, 2]], ['A', [5, -5, -4]], ['B', [6, 2, -3]], ['B', [-4, -4, 5]], ['C', [8, 4, 0]], ['C', [-7, -6, -5]], ['D', [3, 3, -3]], ['D', [-4, -4, 2]]]);
export const GATE = Object.freeze({ a: 'G', b: 'X', at: 0.55 }); // the cipher gate between the last chamber and the way out
const V = (k) => CAVE_NODES[k];

function segDist(p, a, b) {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2], apx = p[0] - a[0], apy = p[1] - a[1], apz = p[2] - a[2];
  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / (abx * abx + aby * aby + abz * abz)));
  return Math.hypot(apx - abx * t, apy - aby * t, apz - abz * t);
}
const rock = (x, y, z) => Math.sin(x * 0.35) * Math.sin(y * 0.41 + 1.3) * Math.sin(z * 0.29 + 0.7) * 0.7 + Math.sin(x * 1.3 + z * 0.9) * Math.sin(y * 1.1) * 0.22;
/**
 * Cave SDF at p ([x,y,z]). opts.collapsed blocks the entrance tunnel; opts.gateOpen opens the way out.
 * Negative inside the water-filled cave.
 */
const EDGE_DATA = CAVE_EDGES.map(([a, b, r]) => { const A = V(a), B = V(b), ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]; return { a, b, r, A, ab, inv: 1 / (ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2]) }; });
const CH_DATA = Object.entries(CHAMBERS).map(([k, r]) => ({ c: V(k), r }));
export function caveSDF(p, opts = {}) {
  let d = Infinity; const px = p[0], py = p[1], pz = p[2];
  for (const e of EDGE_DATA) {
    if (opts.collision && ((e.a === GATE.a && e.b === GATE.b && !opts.gateOpen) || (e.a === 'E' && opts.collapsed))) continue;
    const apx = px - e.A[0], apy = py - e.A[1], apz = pz - e.A[2], t = Math.max(0, Math.min(1, (apx * e.ab[0] + apy * e.ab[1] + apz * e.ab[2]) * e.inv));
    const q = Math.hypot(apx - e.ab[0] * t, apy - e.ab[1] * t, apz - e.ab[2] * t) - e.r; if (q < d) d = q;
  }
  for (const h of CH_DATA) { const q = Math.hypot(px - h.c[0], (py - h.c[1]) * 1.45, pz - h.c[2]) - h.r; if (q < d) d = q; }
  if (d > 4) return d; // far inside the rock: no need for the texture
  return d + rock(p[0], p[1], p[2]);
}
export function gatePoint() { const a = V(GATE.a), b = V(GATE.b); return [a[0] + (b[0] - a[0]) * GATE.at, a[1] + (b[1] - a[1]) * GATE.at, a[2] + (b[2] - a[2]) * GATE.at]; }
export const CAVE_FACE = CLIFF_Z - 0.5;
export const inCave = (p) => p[2] < CAVE_FACE;
/** The rectangle of the bluff face the cave mesh covers (the rest of the bluff is built around it). */
export const CAVE_RECT = Object.freeze({ x0: -80, x1: 172, y0: -152, y1: -96 });

/**
 * Build the cave surface with naive surface nets (one smooth, seamless rock skin around every
 * tunnel and chamber). Returns a BufferGeometry with normals pointing into the water.
 */
export function buildCaveGeometry(step = 1.4) {
  const x0 = -80, x1 = 172, y0 = -152, y1 = -96, z0 = -634, z1 = -404;
  const nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1;
  const val = new Float32Array(nx * ny * nz), I = (i, j, k) => (k * ny + j) * nx + i, P = [0, 0, 0];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { P[0] = x0 + i * step; P[1] = y0 + j * step; P[2] = z0 + k * step; val[I(i, j, k)] = P[2] > CAVE_FACE ? -1 : caveSDF(P); } // open water in front of the bluff: the face gets its holes for free
  const cell = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), C = (i, j, k) => (k * (ny - 1) + j) * (nx - 1) + i;
  const pos = [], nor = [], uv = [], idx = [];
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const g = [0, 0, 0], e = 0.4, v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    for (let q = 0; q < 8; q++) { const c = corners[q]; v[q] = val[I(i + c[0], j + c[1], k + c[2])]; }
    let neg = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) neg++;
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of edges) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]), ca = corners[a], cb = corners[b];
      sx += ca[0] + (cb[0] - ca[0]) * t; sy += ca[1] + (cb[1] - ca[1]) * t; sz += ca[2] + (cb[2] - ca[2]) * t; n++;
    }
    const px = x0 + (i + sx / n) * step, py = y0 + (j + sy / n) * step, pz = z0 + (k + sz / n) * step;
    cell[C(i, j, k)] = pos.length / 3; pos.push(px, py, pz);
    // normal: into the water (−∇sdf)
    for (let a = 0; a < 3; a++) { const p1 = [px, py, pz], p2 = [px, py, pz]; p1[a] += e; p2[a] -= e; g[a] = caveSDF(p2) - caveSDF(p1); }
    const gl = Math.hypot(g[0], g[1], g[2]) || 1; nor.push(g[0] / gl, g[1] / gl, g[2] / gl);
    const ax = Math.abs(g[0]), ay = Math.abs(g[1]);
    uv.push(ax > ay && ax > Math.abs(g[2]) ? pz / 6 : px / 6, ay > ax && ay > Math.abs(g[2]) ? pz / 6 : py / 6);
  }
  // quads across every grid edge with a sign change
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = val[I(i, j, k)] < 0, b = val[I(i + 1, j, k)] < 0; if (a !== b) quad(cell[C(i, j - 1, k - 1)], cell[C(i, j, k - 1)], cell[C(i, j, k)], cell[C(i, j - 1, k)], a); }
  for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = val[I(i, j, k)] < 0, b = val[I(i, j + 1, k)] < 0; if (a !== b) quad(cell[C(i - 1, j, k - 1)], cell[C(i - 1, j, k)], cell[C(i, j, k)], cell[C(i, j, k - 1)], a); }
  for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = val[I(i, j, k)] < 0, b = val[I(i, j, k + 1)] < 0; if (a !== b) quad(cell[C(i - 1, j - 1, k)], cell[C(i, j - 1, k)], cell[C(i, j, k)], cell[C(i - 1, j, k)], a); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeBoundingSphere();
  return geo;
}

/* ---------------- the drowned town ---------------- */
/** Buildings: [name, x, z, w, d, h, kind, intact] — footprints in metres on main street (y = −46). */
export const TOWN = Object.freeze([
  ['CIPHER HOLLOW BANK', -30, -20, 14, 12, 7, 'brick', true],
  ['GENERAL STORE', 20, -20, 16, 12, 6, 'wood', false],
  ['FIRST CHURCH', -40, 40, 14, 22, 9, 'stone', false],
  ['SCHOOLHOUSE', 40, 45, 14, 12, 6, 'wood', false],
  ['POST OFFICE', -30, -60, 10, 10, 6, 'brick', true],
  ['HOTEL', 25, -65, 18, 14, 10, 'brick', false],
  ['HOUSE', -75, 0, 10, 10, 6, 'wood', false],
  ['HOUSE', 75, 0, 10, 10, 6, 'wood', false],
  ['HOUSE', -75, -45, 10, 10, 6, 'wood', true],
  ['HOUSE', 70, -45, 10, 10, 6, 'wood', false],
  ['FEED MILL', 0, -110, 16, 12, 12, 'wood', false],
]);
/** Treasure in the town: [building index, local offset, name, AFK] */
export const TREASURE = Object.freeze([
  [0, [2, 0, 2], 'the bank vault: a sack of 1920s gold coins', 150],
  [1, [-3, 0, 1], 'the store safe: silver certificates and a pocket watch', 90],
  [2, [0, 0, -6], 'the church: a silver communion set', 110],
  [3, [3, 0, 2], 'the schoolhouse: the teacher\u2019s brass bell', 60],
  [5, [-4, 0, 3], 'the hotel: a jewelry case from room 6', 120],
  [10, [2, 0, -2], 'the mill: the miller\u2019s strongbox', 80],
]);
export const TOWN_Y = -46;
/** Wall boxes (world AABBs) for collision: front wall has the doorway. */
export function townWalls() {
  const out = [];
  TOWN.forEach(([, x, z, w, d, h], bi) => {
    const t = 0.5, y0 = TOWN_Y - 1, y1 = TOWN_Y + h;
    out.push({ bi, min: [x - w / 2, y0, z - d / 2], max: [x + w / 2, y1, z - d / 2 + t] });                  // back (north)
    out.push({ bi, min: [x - w / 2, y0, z - d / 2], max: [x - w / 2 + t, y1, z + d / 2] });                  // west
    out.push({ bi, min: [x + w / 2 - t, y0, z - d / 2], max: [x + w / 2, y1, z + d / 2] });                  // east
    out.push({ bi, min: [x - w / 2, y0, z + d / 2 - t], max: [x - 1.6, y1, z + d / 2] });                    // front left of the door
    out.push({ bi, min: [x + 1.6, y0, z + d / 2 - t], max: [x + w / 2, y1, z + d / 2] });                    // front right
    out.push({ bi, min: [x - 1.6, TOWN_Y + 3, z + d / 2 - t], max: [x + 1.6, y1, z + d / 2] });             // over the door
  });
  return out;
}

/* ---------------- the monsters: giant blind Ozark cavefish ---------------- */
export const MONSTER_LINES = Object.freeze(['When I get you, I\u2019m gonna eat you!', 'When I get you\u2026 I\u2019m gonna eat you.', 'I can taste your bubbles. When I get you, I\u2019m gonna eat you!']);
export const MONSTER_HOMES = Object.freeze(['H', 'A', 'B', 'C', 'D']);
