/* SHE DEVIL — the street kit: ground-floor shopfronts, sidewalk furniture, street trees and scored pavement.
 *
 * Original shapes built here in metres; original maps from tools/photoreal/gen_kc_street_kit.py. One material, one set of maps.
 * Shapes are instanced. Only what stands near you is drawn in full; the rest of the street gets a plain version, and far props are dropped.
 * Until the maps arrive (or if they never do) nothing is shown and the street looks as it did.
 *
 * Looks only: reads the game's numbers, never writes them, and never draws from the game's random numbers.
 * Everything stands behind the curb, where you cannot go, clear of the people, billboards and landmarks. */
import * as THREE from './three.module.js';

export const KIT_MAPS = Object.freeze(['atlas-color', 'atlas-normal', 'atlas-orm', 'rooms', 'sidewalk']);
export const kitFile = (name, low) => `street-kit-${name}${low ? '-512' : ''}.webp`;
export const LAMP = Object.freeze({ first: 10, step: 28 }); // where buildMission() stands the lamps
export const BASE = 0.16; // top of the sidewalk
const TOP = 4.62, ROOM = 3.3, STONE = 0, BRICK = 1, WOOD = 2, IRON = 3, CANVAS = 4, STRIPE = 5, SLAT = 6, BARK = 7, TWIG = 8, LEAF = 9, BENCH = 10, SOIL = 11;
const COURSES = { [BRICK]: 30, [SLAT]: 26 }; // whole brick courses and slats, so neighbouring pieces line up
const PLAIN = 0, PAINT = 1, CLOTH = 2, SIGN = 3, GLASS = 4, LAMPLIT = 5; // what a corner is: bare, shop paint, awning cloth, sign board, window, electric light

/** A fixed number in [0, 1) for a place on the street. */
export function hash(...v) { let h = 2166136261; for (const x of v) { h ^= Math.round(x * 16) | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; } return (h >>> 0) / 4294967296; }
/** three.js names its objects with Math.random; lend it other numbers so the game's own sequence is untouched. */
let own = 0x51ab7; function aside(make) { const game = Math.random; Math.random = () => ((own = (Math.imul(own, 1664525) + 1013904223) >>> 0) / 4294967296); try { return make(); } finally { Math.random = game; } }

/* ---------------- shapes ---------------- */
export class Shape {
  constructor(plain = false) { this.plain = plain; this.p = []; this.n = []; this.t = []; this.c = []; this.k = []; this.i = []; this.r = 0; }
  next() { return hash(this.r++, 7.3); }
  cell(id, u, v) { const e = 0.012; return [(id % 4 + e + u * (1 - 2 * e)) / 4, 1 - (Math.floor(id / 4) + 1 - e - v * (1 - 2 * e)) / 4]; }
  /** Four corners, anticlockwise from outside, starting bottom left. */
  quad(q, n, uv, tone = [1, 1], kind = PLAIN, tint = [1, 1, 1]) { const b = this.p.length / 3; q.forEach((v, j) => { this.p.push(...v); this.n.push(...(Array.isArray(n[0]) ? n[j] : n)); this.t.push(...uv[j]); const s = kind === GLASS ? 1 : tone[j > 1 ? 1 : 0]; this.c.push(tint[0] * s, tint[1] * s, tint[2] * s); this.k.push(kind); }); this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  /** A flat face, split so no piece is wider than one 2 m cell. */
  face(id, o, ax, ay, w, h, n, tone, kind, tint) {
    const nx = this.plain ? 1 : Math.ceil(w / 2 - 1e-6), ny = this.plain ? 1 : Math.ceil(h / 2 - 1e-6), dw = w / nx, dh = h / ny, su = Math.min(1, dw / 2), rows = COURSES[id], sv = rows ? Math.max(1, Math.min(rows, Math.round(dh / 2 * rows))) / rows : Math.min(1, dh / 2);
    let shift = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = (1 - su) * this.next(), r = (1 - sv) * this.next(); if (!i) shift = rows ? Math.floor(r * rows + 1e-6) / rows : r; const v = rows ? shift : r, at = (a, b) => [0, 1, 2].map((k) => o[k] + ax[k] * (i + a) * dw + ay[k] * (j + b) * dh), t = (b) => tone[0] + (tone[1] - tone[0]) * (j + b) / ny;
      this.quad([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], n, [this.cell(id, u, v), this.cell(id, u + su, v), this.cell(id, u + su, v + sv), this.cell(id, u, v + sv)], [t(0), t(1)], kind, tint); }
  }
  /** x, z: middle. y: bottom. sides: which faces to make (f front, b back, l, r, t top, u under). */
  box(id, w, h, d, x, y, z, { sides = 'flrtu', tone = [1, 1], kind = PLAIN, tint } = {}) {
    const X = w / 2, Z = d / 2; if (this.plain) sides = sides.replace(/[u]/g, '');
    if (sides.includes('f')) this.face(id, [x - X, y, z + Z], [1, 0, 0], [0, 1, 0], w, h, [0, 0, 1], tone, kind, tint);
    if (sides.includes('b')) this.face(id, [x + X, y, z - Z], [-1, 0, 0], [0, 1, 0], w, h, [0, 0, -1], tone, kind, tint);
    if (sides.includes('r')) this.face(id, [x + X, y, z + Z], [0, 0, -1], [0, 1, 0], d, h, [1, 0, 0], tone, kind, tint);
    if (sides.includes('l')) this.face(id, [x - X, y, z - Z], [0, 0, 1], [0, 1, 0], d, h, [-1, 0, 0], tone, kind, tint);
    if (sides.includes('t')) this.face(id, [x - X, y + h, z + Z], [1, 0, 0], [0, 0, -1], w, d, [0, 1, 0], [tone[1], tone[1]], kind, tint);
    if (sides.includes('u')) this.face(id, [x - X, y, z - Z], [1, 0, 0], [0, 0, 1], w, d, [0, -1, 0], [tone[0] * 0.7, tone[0] * 0.7], kind, tint);
  }
  /** Turned round an axis from (radius, height) pairs. axis: up unless given; o: foot of the axis. */
  turn(id, rings, seg, o = [0, 0, 0], { axis = [0, 1, 0], tone = [1, 1], kind = PLAIN, tint = [1, 1, 1], wrap = 1 } = {}) {
    const Y = new THREE.Vector3(...axis).normalize(), X = new THREE.Vector3(Math.abs(Y.y) > 0.9 ? 1 : 0, Math.abs(Y.y) > 0.9 ? 0 : 1, 0).cross(Y).normalize(), Z = X.clone().cross(Y), b = this.p.length / 3, last = rings.length - 1, tall = rings[last][1] - rings[0][1] || 1;
    rings.forEach(([r, h], j) => { const a = rings[Math.max(0, j - 1)], c = rings[Math.min(last, j + 1)], dr = c[0] - a[0], dh = c[1] - a[1], l = Math.hypot(dr, dh) || 1; for (let i = 0; i <= seg; i++) { const q = i / seg * Math.PI * 2, x = Math.cos(q), z = Math.sin(q), dir = X.clone().multiplyScalar(x).addScaledVector(Z, z), n = dir.clone().multiplyScalar(dh / l).addScaledVector(Y, -dr / l); dir.multiplyScalar(r).addScaledVector(Y, h); this.p.push(o[0] + dir.x, o[1] + dir.y, o[2] + dir.z); this.n.push(n.x, n.y, n.z); const f = (h - rings[0][1]) / tall, s = tone[0] + (tone[1] - tone[0]) * f; this.t.push(...this.cell(id, Math.abs((i / seg * 2 * wrap) % 2 - 1), Math.min(1, Math.abs(h - rings[0][1]) / 2))); this.c.push(tint[0] * s, tint[1] * s, tint[2] * s); this.k.push(kind); } });
    for (let j = 0; j < last; j++) for (let i = 0; i < seg; i++) { const q = b + j * (seg + 1) + i; this.i.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); }
  }
  /** A pane. The room behind it runs from left to right (both in metres from the middle of the shop). */
  glass(w, h, x, y, z, room) { this.quad([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1], GLASS, [(room[0] + 8) / 16, (room[1] + 8) / 16, 1]); }
  geometry() { const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.t, 2); f('color', this.c, 3); f('aKind', this.k, 1); g.setIndex(this.i); return g; }
}
const IRONWORK = [0.10, 0.11, 0.12], GALV = [0.62, 0.64, 0.66], DARK = [0.06, 0.06, 0.07];

/** One bay between posts: sill panel, pane, bar, top lights. */
function bay(s, x, w, room, { shut = false } = {}) {
  const y = BASE, lo = s.plain;
  s.box(WOOD, w, 0.62, 0.22, x, y, 0.21, { sides: 'ft', tone: [0.62, 0.95], kind: PAINT });
  if (!lo) { s.box(WOOD, w - 0.36, 0.34, 0.03, x, y + 0.14, 0.335, { sides: 'flrt', tone: [0.8, 1.08], kind: PAINT }); s.box(STONE, w, 0.07, 0.34, x, y + 0.62, 0.21, { sides: 'ftu' }); }
  if (shut) { s.box(SLAT, w - 0.1, 2.03, 0.06, x, y + 0.69, 0.16, { sides: 'f', tone: [0.96, 0.62] }); s.box(IRON, w, 0.3, 0.3, x, y + 2.72, 0.2, { sides: 'fu', tint: GALV, tone: [0.7, 0.9] }); return; }
  s.glass(w, 2.05, x, y + 0.69, 0.12, room); s.box(WOOD, w, 0.12, 0.2, x, y + 2.74, 0.16, { sides: 'fu', tone: [0.9, 1], kind: PAINT }); s.glass(w, 0.5, x, y + 2.86, 0.12, room);
  if (lo) return; const n = Math.max(1, Math.round(w / 1.7)); for (let i = 0; i <= n; i++) s.box(WOOD, 0.07, 2.05, 0.12, x - w / 2 + w * i / n, y + 0.69, 0.13, { sides: 'flr', kind: PAINT, tone: [1, 0.85] });
  const m = Math.max(2, Math.round(w / 0.8)); for (let i = 0; i <= m; i++) s.box(WOOD, 0.05, 0.5, 0.1, x - w / 2 + w * i / m, y + 2.86, 0.13, { sides: 'flr', kind: PAINT, tone: [0.9, 0.75] });
}
/** A glazed shop door with its frame and top light. */
function door(s, x, w, room, { solid = false } = {}) {
  const y = BASE, lo = s.plain, z = 0.07; s.box(STONE, w, 0.05, 0.4, x, y - 0.02, 0.24, { sides: 'ft', tone: [0.6, 0.8] });
  if (solid) { s.box(WOOD, w - 0.12, 2.24, 0.05, x, y + 0.03, z, { sides: 'f', kind: PAINT, tone: [0.7, 0.85] }); if (!lo) for (const [a, h] of [[0.2, 0.8], [1.2, 0.8]]) for (const e of [-1, 1]) s.box(WOOD, w * 0.32, h, 0.03, x + e * w * 0.21, y + a, z + 0.035, { sides: 'flrtu', kind: PAINT, tone: [0.75, 0.95] }); }
  else { s.glass(w - 0.32, 1.75, x, y + 0.42, z, room); s.box(WOOD, w - 0.12, 0.4, 0.08, x, y + 0.03, z, { sides: 'ft', kind: PAINT, tone: [0.65, 0.85] }); for (const e of [-1, 1]) s.box(WOOD, 0.13, 1.86, 0.08, x + e * (w / 2 - 0.12), y + 0.42, z, { sides: 'flr', kind: PAINT, tone: [0.85, 0.9] }); s.box(WOOD, w - 0.12, 0.12, 0.08, x, y + 2.16, z, { sides: 'fu', kind: PAINT }); }
  for (const e of [-1, 1]) s.box(WOOD, 0.1, 3.22, 0.24, x + e * w / 2, y, 0.14, { sides: 'flr', kind: PAINT, tone: [0.7, 0.95] });
  s.box(WOOD, w, 0.12, 0.16, x, y + 2.28, 0.12, { sides: 'fu', kind: PAINT }); s.glass(w - 0.1, 0.94, x, y + 2.42, z, room);
  if (!lo) { s.turn(IRON, [[0.014, 0], [0.014, 0.34]], 6, [x + w * 0.29, y + 0.95, z + 0.1], { tint: [0.75, 0.58, 0.26] }); s.box(IRON, w - 0.36, 0.2, 0.01, x, y + 0.08, z + 0.046, { sides: 'f', tint: [0.6, 0.48, 0.24] }); }
}
function pier(s, id, x, w) { const y = BASE; s.box(id, w, TOP - y - 0.5, 0.34, x, y, 0.19, { sides: 'flr', tone: [0.68, 1] }); s.box(STONE, w + 0.08, 0.3, 0.42, x, y, 0.22, { sides: 'flrt', tone: [0.58, 0.9] }); if (!s.plain) s.box(STONE, w + 0.08, 0.14, 0.42, x, y + 3.3, 0.22, { sides: 'flrtu' }); }
function cornice(s, W) { s.box(STONE, W, 0.16, 0.44, 0, TOP - 0.52, 0.22, { sides: 'flru', tone: [0.8, 0.95] }); s.box(STONE, W + 0.05, 0.2, 0.62, 0, TOP - 0.36, 0.31, { sides: 'flrtu' }); s.box(STONE, W + 0.12, 0.12, 0.74, 0, TOP - 0.16, 0.37, { sides: 'flrtu', tone: [0.94, 1.06] }); if (!s.plain) for (let x = -W / 2 + 0.24; x < W / 2 - 0.1; x += 0.46) s.box(STONE, 0.14, 0.13, 0.12, x, TOP - 0.49, 0.5, { sides: 'flru', tone: [0.75, 0.95] }); }
function board(s, x, w, y = BASE + 3.4) { s.box(WOOD, w + 0.1, 0.7, 0.1, x, y, 0.34, { sides: 'flrtu', kind: PAINT, tone: [0.75, 1] }); const z = 0.397, h = w / 8, m = y + 0.35; s.quad([[x - w / 2, m - h / 2, z], [x + w / 2, m - h / 2, z], [x + w / 2, m + h / 2, z], [x - w / 2, m + h / 2, z]], [0, 0, 1], [[0.002, 0.189], [0.498, 0.189], [0.498, 0.2485], [0.002, 0.2485]], [1, 1], SIGN); }
function awning(s, x, w) {
  const y1 = BASE + 3.36, y0 = BASE + 2.62, z1 = 0.36, z0 = 1.42, n = s.plain ? 1 : Math.max(2, Math.round(w / 1.4)), l = Math.hypot(y1 - y0, z0 - z1), N = [0, (z0 - z1) / l, (y1 - y0) / l], id = s.plain && s.thin ? CANVAS : STRIPE; // from afar on a phone the stripes run together
  for (let i = 0; i < n; i++) { const a = x - w / 2 + w * i / n, b = a + w / n, mid = (a + b) / 2, sag = s.plain ? 0 : 0.035, q = (px, py, pz) => [px, py, pz], uv = (u, v) => s.cell(id, u, v), zc = (z0 + z1) / 2, yc = (y0 + y1) / 2 - sag;
    for (const [p0, p1, u0, u1] of s.plain ? [[a, b, 0, 1]] : [[a, mid, 0, 0.5], [mid, b, 0.5, 1]]) { const m0 = p0 === mid ? yc : yc + sag, m1 = p1 === mid ? yc : yc + sag;
      if (s.plain) s.quad([q(p0, y0, z0), q(p1, y0, z0), q(p1, y1, z1), q(p0, y1, z1)], N, [uv(u0, 0), uv(u1, 0), uv(u1, 1), uv(u0, 1)], [1, 0.95], CLOTH);
      else { s.quad([q(p0, y0, z0), q(p1, y0, z0), q(p1, m1, zc), q(p0, m0, zc)], N, [uv(u0, 0.1), uv(u1, 0.1), uv(u1, 0.55), uv(u0, 0.55)], [1, 1], CLOTH); s.quad([q(p0, m0, zc), q(p1, m1, zc), q(p1, y1, z1), q(p0, y1, z1)], N, [uv(u0, 0.55), uv(u1, 0.55), uv(u1, 1), uv(u0, 1)], [1, 0.9], CLOTH);
        s.quad([q(p1, y0, z0), q(p0, y0, z0), q(p0, y1, z1), q(p1, y1, z1)], N.map((v) => -v), [uv(u1, 0.1), uv(u0, 0.1), uv(u0, 1), uv(u1, 1)], [0.6, 0.4], CLOTH); } }
    s.quad([q(a, y0 - 0.22, z0), q(b, y0 - 0.22, z0), q(b, y0, z0), q(a, y0, z0)], [0, 0, 1], [uv(0, 0), uv(1, 0), uv(1, 0.1), uv(0, 0.1)], [0.9, 1], CLOTH); }
  for (const e of [-1, 1]) { const X = x + e * w / 2, tri = [[X, y0, z1], [X, y0, z0], [X, y1, z1], [X, y1, z1]]; s.quad(e > 0 ? [tri[1], tri[0], tri[2], tri[3]] : tri, [e, 0, 0], [s.cell(CANVAS, 0, 0), s.cell(CANVAS, 0.5, 0), s.cell(CANVAS, 0.5, 0.4), s.cell(CANVAS, 0.5, 0.4)], [0.9, 0.9], CLOTH);
    if (!s.plain) s.turn(IRON, [[0.013, 0], [0.013, 1.1]], 5, [X - e * 0.05, y0 - 0.02, z1], { axis: [0, 0, 1], tint: GALV }); }
}
function gooseneck(s, x) { const y = BASE + 4.02; s.turn(IRON, [[0.012, 0], [0.012, 0.5]], 5, [x, y + 0.1, 0.4], { axis: [0, 0.25, 1], tint: DARK }); s.turn(IRON, [[0.13, 0], [0.12, 0.03], [0.05, 0.11], [0.02, 0.15]], 10, [x, y + 0.08, 0.88], { tint: DARK }); s.turn(IRON, [[0.001, 0], [0.09, 0.01]], 10, [x, y + 0.075, 0.88], { axis: [0, -1, 0], kind: LAMPLIT, tint: [1, 0.86, 0.62] }); }
/** The way up to the flats: a brick wall with a panelled door and a small lamp. */
function stairDoor(s, x, w) { const y = BASE; s.box(BRICK, w, TOP - y - 0.5, 0.2, x, y, 0.1, { sides: 'f', tone: [0.7, 1] }); s.box(WOOD, 0.98, 2.14, 0.06, x, y + 0.12, 0.2, { sides: 'f', kind: PAINT, tone: [0.75, 0.95] }); s.box(STONE, 1.3, 0.12, 0.62, x, y, 0.4, { sides: 'flrt', tone: [0.7, 1] }); s.box(STONE, 1.36, 0.24, 0.16, x, y + 2.28, 0.26, { sides: 'flrtu' }); for (const e of [-1, 1]) s.box(WOOD, 0.1, 2.16, 0.12, x + e * 0.54, y + 0.12, 0.22, { sides: 'flr', kind: PAINT }); if (!s.plain) { for (const a of [0.22, 1.22]) for (const e of [-1, 1]) s.box(WOOD, 0.32, 0.78, 0.03, x + e * 0.22, y + 0.12 + a, 0.24, { kind: PAINT, tone: [0.8, 1] }); s.turn(IRON, [[0.02, 0], [0.09, 0.04], [0.11, 0.2], [0.03, 0.26]], 8, [x, y + 2.72, 0.32], { kind: LAMPLIT, tint: [1, 0.82, 0.55] }); } }

/** The five fronts. W: width along the street, in metres. */
export const FRONTS = Object.freeze({
  awning(s, W) { const wide = W > 11, up = wide ? 1.9 : 0, a = -W / 2 + 0.45, b = W / 2 - 0.45 - up, d = 1.14, m = (a + b) / 2 + (wide ? 0 : 0.9), room = [a, b]; pier(s, BRICK, -W / 2 + 0.225, 0.45); pier(s, BRICK, W / 2 - 0.225, 0.45); if (wide) { stairDoor(s, W / 2 - 0.45 - up / 2, up); pier(s, BRICK, b + 0.1, 0.3); }
    bay(s, (a + m - d / 2) / 2, m - d / 2 - a, room); bay(s, (b + m + d / 2) / 2, b - m - d / 2, room); door(s, m, d, room); board(s, (a + b) / 2, Math.min(5.4, b - a - 0.5)); awning(s, (a + b) / 2, b - a - 0.2); cornice(s, W); },
  toplight(s, W) { const wide = W > 11, a = -W / 2 + 0.5, b = W / 2 - 0.5, d = 1.2, room = [a, b], doors = wide ? [-0.62, 0.62] : [-W / 2 + 0.5 + 0.7]; pier(s, STONE, -W / 2 + 0.25, 0.5); pier(s, STONE, W / 2 - 0.25, 0.5);
    if (wide) { bay(s, (a - 1.24) / 2, -1.24 - a, room); bay(s, (b + 1.24) / 2, b - 1.24, room); } else { const r = doors[0] + 0.62; bay(s, (r + b) / 2, b - r, room); } for (const x of doors) door(s, x, d, room); board(s, 0, Math.min(5.6, W - 2)); if (!s.plain) for (const x of [-1.9, 0, 1.9]) gooseneck(s, x); cornice(s, W); },
  shuttered(s, W) { const a = -W / 2 + 0.45, b = W / 2 - 0.45, d = 1.1, m = W > 11 ? 1.4 : -0.6, room = [a, b]; pier(s, BRICK, -W / 2 + 0.225, 0.45); pier(s, BRICK, W / 2 - 0.225, 0.45); s.box(BRICK, b - a, 0.42, 0.2, (a + b) / 2, BASE + 3.0, 0.14, { sides: 'f', tone: [0.8, 0.95] }); bay(s, (a + m - d / 2) / 2, m - d / 2 - a, room, { shut: true }); bay(s, (b + m + d / 2) / 2, b - m - d / 2, room, { shut: true }); door(s, m, d, room, { solid: true }); board(s, (a + b) / 2, 5); cornice(s, W); },
  flats(s, W) { const y = BASE, wide = W > 11; s.box(BRICK, W, TOP - y - 0.3, 0.16, 0, y, 0.08, { sides: 'flr', tone: [0.74, 1] }); s.box(STONE, W, 0.62, 0.24, 0, y, 0.12, { sides: 'flrt', tone: [0.6, 0.95] }); s.box(STONE, W, 0.22, 0.3, 0, TOP - 0.32, 0.15, { sides: 'flrtu' });
    for (let i = 0; i < 3; i++) s.box(STONE, 2.1 - i * 0.12, 0.15, 1.15 - i * 0.32, 0, y + i * 0.15, (1.15 - i * 0.32) / 2 + 0.1, { sides: 'flrt', tone: [0.66, 1.02] });
    s.box(WOOD, 1.3, 2.2, 0.06, 0, y + 0.45, 0.17, { sides: 'f', kind: PAINT, tone: [0.72, 0.9] }); s.glass(1.24, 0.42, 0, y + 2.72, 0.19, [-1.2, 1.2]); for (const e of [-1, 1]) { s.box(STONE, 0.3, 2.86, 0.26, e * 0.84, y + 0.45, 0.24, { sides: 'flr', tone: [0.78, 1] }); if (!s.plain) for (const a of [0.2, 1.2]) s.box(WOOD, 0.46, 0.84, 0.03, e * 0.31, y + 0.45 + a, 0.21, { kind: PAINT, tone: [0.8, 1] }); }
    s.box(STONE, 2.2, 0.2, 0.42, 0, y + 3.3, 0.26, { sides: 'flrtu' }); s.box(STONE, 2.44, 0.1, 0.52, 0, y + 3.5, 0.3, { sides: 'flrtu' }); if (!s.plain) for (const e of [-1, 1]) s.turn(IRON, [[0.03, 0], [0.08, 0.05], [0.1, 0.24], [0.02, 0.32]], 8, [e * 1.28, y + 2.2, 0.32], { kind: LAMPLIT, tint: [1, 0.82, 0.55] });
    for (const x of wide ? [-4.6, -2.5, 2.5, 4.6] : [-3.1, 3.1]) { const w = wide ? 1.15 : 1.5, L = x < 0 ? [-W / 2, -1.2] : [1.2, W / 2]; s.glass(w, 1.95, x, y + 1.12, 0.175, L); s.box(STONE, w + 0.34, 0.13, 0.3, x, y + 0.99, 0.24, { sides: 'flrtu' }); s.box(STONE, w + 0.4, 0.26, 0.14, x, y + 3.07, 0.2, { sides: 'flrtu' }); if (!s.plain) { for (const e of [-1, 0, 1]) s.box(WOOD, e ? 0.08 : 0.04, 1.95, 0.08, x + e * w / 2, y + 1.12, 0.2, { sides: 'flr', kind: PAINT }); for (const a of [0, 0.95, 1.89]) s.box(WOOD, w, 0.07, 0.08, x, y + 1.12 + a, 0.2, { sides: 'ftu', kind: PAINT }); } } },
  warehouse(s, W) { const y = BASE, wide = W > 11, dw = wide ? 3.6 : 3.2, at = wide ? [-3.5, 0.9] : [-1.9]; s.box(BRICK, W, TOP - y - 0.2, 0.14, 0, y, 0.07, { sides: 'flr', tone: [0.66, 0.98] }); s.box(STONE, W, 0.24, 0.24, 0, TOP - 0.24, 0.12, { sides: 'flrtu' });
    for (const x of at) { s.box(SLAT, dw, 3.3, 0.05, x, y, 0.17, { sides: 'f', tone: [0.8, 0.7], kind: PAINT }); s.box(IRON, dw + 0.5, 0.34, 0.2, x, y + 3.3, 0.2, { sides: 'flrtu', tint: IRONWORK }); for (const e of [-1, 1]) { s.box(IRON, 0.16, 3.3, 0.18, x + e * (dw / 2 + 0.06), y, 0.2, { sides: 'flr', tint: IRONWORK }); s.turn(IRON, [[0.09, 0], [0.09, 0.86], [0.06, 0.93], [0, 0.95]], s.plain ? 5 : 10, [x + e * (dw / 2 + 0.2), y, 0.72], { tint: [0.78, 0.6, 0.12], tone: [0.7, 1] }); } }
    const x = W / 2 - 1.55; door(s, x, 1.05, [x - 1.5, x + 1.5], { solid: true }); s.box(IRON, 2, 0.09, 1.0, x, y + 3.36, 0.5, { tint: IRONWORK }); if (!s.plain) s.turn(IRON, [[0.13, 0], [0.12, 0.05], [0.03, 0.16]], 8, [x, y + 3.18, 0.6], { kind: LAMPLIT, tint: [1, 0.86, 0.62] }); },
});

/** Sidewalk furniture. Each stands on y = 0 and faces +z. */
export const PROPS = Object.freeze({
  hydrant(s) { const q = s.plain ? 7 : 12, o = { kind: PAINT, tone: [0.7, 1] }; s.turn(IRON, s.plain ? [[0.17, 0], [0.11, 0.08], [0.11, 0.5], [0.15, 0.53], [0.125, 0.63], [0.03, 0.8]] : [[0.17, 0], [0.17, 0.05], [0.12, 0.07], [0.11, 0.1], [0.11, 0.5], [0.15, 0.51], [0.15, 0.56], [0.13, 0.58], [0.125, 0.63], [0.09, 0.7], [0.035, 0.73], [0.035, 0.79], [0, 0.8]], q, [0, 0, 0], o); for (const [a, r, l, y] of [[[0, 0, 1], 0.078, 0.2, 0.36], [[1, 0, 0], 0.055, 0.19, 0.4], [[-1, 0, 0], 0.055, 0.19, 0.4]]) { s.turn(IRON, s.plain ? [[r, 0], [r, l], [0, l + 0.04]] : [[r * 0.8, 0], [r * 0.8, l - 0.06], [r, l - 0.06], [r, l], [r * 0.3, l + 0.005], [r * 0.3, l + 0.04], [0, l + 0.04]], s.plain ? 5 : 9, [0, y, 0], { axis: a, kind: PAINT }); } },
  meter(s) { const q = s.plain ? 5 : 8; s.turn(IRON, [[0.07, 0], [0.07, 0.02], [0.03, 0.03], [0.03, 1.02]], q, [0, 0, 0], { tint: GALV, tone: [0.6, 1] }); s.box(IRON, 0.17, 0.24, 0.13, 0, 1.02, 0, { sides: 'fblrtu', kind: PAINT, tone: [0.85, 1] }); s.turn(IRON, [[0.085, 0], [0.085, 0.13]], s.plain ? 6 : 12, [0, 1.26, -0.065], { axis: [0, 0, 1], kind: PAINT }); s.turn(IRON, [[0.085, 0], [0, 0.001]], s.plain ? 6 : 12, [0, 1.26, 0.065], { axis: [0, 0, 1], kind: PAINT }); s.box(IRON, 0.1, 0.075, 0.012, 0, 1.25, 0.07, { sides: 'f', tint: [0.5, 0.56, 0.5] }); if (!s.plain) s.box(IRON, 0.05, 0.07, 0.02, 0.02, 1.08, 0.07, { tint: [0.4, 0.4, 0.42] }); },
  can(s) { const n = s.plain ? 0 : 16; s.turn(IRON, [[0.24, 0.04], [0.25, 0.86]], s.plain ? 8 : 14, [0, 0, 0], { tint: s.plain ? IRONWORK : DARK, tone: [0.6, 0.9] }); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, x = Math.cos(a), z = Math.sin(a), r0 = 0.27, r1 = 0.3, w = 0.032, p = (r, y, e) => [x * r - z * w * e, y, z * r + x * w * e]; s.quad([p(r0, 0.05, 1), p(r0, 0.05, -1), p(r1, 0.88, -1), p(r1, 0.88, 1)], [x, 0, z], [s.cell(IRON, 0, 0), s.cell(IRON, 0.05, 0), s.cell(IRON, 0.05, 0.45), s.cell(IRON, 0, 0.45)], [0.75, 1], PLAIN, IRONWORK.map((v) => v * 1.5)); } for (const [y, r] of [[0.03, 0.28], [0.44, 0.292], [0.86, 0.312]]) s.turn(IRON, [[r, 0], [r + 0.012, 0.01], [r + 0.012, 0.04], [r - 0.02, 0.05]], s.plain ? 8 : 14, [0, y, 0], { tint: IRONWORK }); s.turn(IRON, [[0.29, 0.92], [0.25, 1.0], [0.12, 1.04], [0.11, 1.0]], s.plain ? 8 : 14, [0, 0, 0], { tint: IRONWORK }); },
  bench(s) { const o = { tint: IRONWORK }; for (const e of [-1, 1]) { const x = e * 0.78; s.box(IRON, 0.05, 0.44, 0.06, x, 0, 0.2, { sides: 'fblr', ...o }); s.box(IRON, 0.05, 0.88, 0.06, x, 0, -0.24, { sides: 'fblrt', ...o }); s.box(IRON, 0.05, 0.05, 0.5, x, 0.39, -0.02, { sides: 'lrfu', ...o }); s.box(IRON, 0.05, 0.04, 0.46, x, 0.64, 0, { sides: 'flrtu', ...o }); s.box(IRON, 0.05, 0.22, 0.05, x, 0.44, 0.2, { sides: 'fblr', ...o }); }
    // Original solid timber, not one-sided cards. The 35 mm seat boards overlap
    // the existing steel braces by 5 mm; the 36 mm back boards meet the uprights.
    // Keep the original outside envelope, grain bands and seat/top position.
    const plank = (y, z, back, count) => {
      for (let i = 0; i < count; i++) {
        const x0 = -0.88, x1 = 0.88;
        const y0 = back ? y + i * 0.115 : y - 0.035, y1 = back ? y0 + 0.085 : y;
        const z1 = back ? z + 0.018 : z - i * 0.11, z0 = back ? z - 0.018 : z1 - 0.085;
        const u = s.next() * 0.1, v = (i % 6 + 0.12) / 6;
        const face = (q, normal, wide = 0.88, tall = 0.13, tone = [1, 1]) =>
          s.quad(q, normal, [s.cell(BENCH, u, v), s.cell(BENCH, u + wide, v),
            s.cell(BENCH, u + wide, v + tall), s.cell(BENCH, u, v + tall)], tone);
        face([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]], [0,0,1], 0.88, back ? 0.13 : 0.05, back ? [0.9,1] : [0.7,0.9]);
        face([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]], [0,0,-1], 0.88, back ? 0.13 : 0.05, [0.9,1]);
        face([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]], [0,1,0], 0.88, back ? 0.05 : 0.13);
        face([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]], [0,-1,0], 0.88, back ? 0.05 : 0.13, [0.65,0.65]);
        face([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]], [1,0,0], 0.04, 0.05, [0.72,0.9]);
        face([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]], [-1,0,0], 0.04, 0.05, [0.72,0.9]);
      }
    }; plank(0.47, 0.24, false, 4); plank(0.54, -0.2, true, 3); },
  tree(s, leafy) { // a young street tree in its pit: bare in winter
    const rim = 0.75; s.quad([[-rim, 0.012, rim], [rim, 0.012, rim], [rim, 0.012, -rim], [-rim, 0.012, -rim]], [0, 1, 0], [s.cell(SOIL, 0, 0), s.cell(SOIL, 0.75, 0), s.cell(SOIL, 0.75, 0.75), s.cell(SOIL, 0, 0.75)], [0.9, 0.9]); for (const e of [-1, 1]) { s.box(STONE, 1.66, 0.07, 0.1, 0, 0, e * 0.78, { sides: 'fbt', tone: [0.7, 0.95] }); s.box(STONE, 0.1, 0.07, 1.46, e * 0.78, 0, 0, { sides: 'lrt', tone: [0.7, 0.95] }); }
    const q = s.plain ? 5 : 8; s.turn(BARK, [[0.15, 0], [0.105, 0.14], [0.09, 1.0], [0.082, 2.0], [0.066, 3.0], [0.04, 4.2], [0.015, 5.2]], q, [0, 0, 0], { tone: [0.7, 1], wrap: 1 }); const card = (o, dir, size, id, roll) => { const up = new THREE.Vector3(...dir).normalize(), side = new THREE.Vector3(Math.sin(roll), 0, Math.cos(roll)).cross(up).normalize(), n = side.clone().cross(up).normalize(), low = id === LEAF ? -0.5 : 0, P = (a, b) => [0, 1, 2].map((k) => o[k] + side.getComponent(k) * a * size + up.getComponent(k) * (b + low) * size), nn = id === LEAF ? [P(-0.5, 0), P(0.5, 0), P(0.5, 1), P(-0.5, 1)].map((v) => new THREE.Vector3(v[0], v[1] - 3.4, v[2]).normalize().toArray()) : [n.x * 0.4, 0.9, n.z * 0.4]; s.quad([P(-0.5, 0), P(0.5, 0), P(0.5, 1), P(-0.5, 1)], nn, [s.cell(id, 0, 0), s.cell(id, 1, 0), s.cell(id, 1, 1), s.cell(id, 0, 1)], id === LEAF ? [0.62, 1] : [0.5, 0.62]); };
    if (s.plain && s.thin) { for (const [r, lean, y, z] of [[0.3, 0.1, 2.5, 2.9], [1.35, 0.5, 2.2, 2.6], [2.4, -0.5, 2.1, 2.7]]) card([0, leafy ? 4.3 : y, 0], [Math.sin(r) * lean, 1, Math.cos(r) * lean].map((v, i) => i === 1 ? v : v + (i ? -Math.sin(r) : Math.cos(r)) * lean * 0.6), leafy ? z + 0.6 : z, leafy ? LEAF : TWIG, r); return; } // phones: three crossed cards, so far less is drawn on top of itself
    const limbs = s.plain ? 5 : 8; for (let i = 0; i < limbs; i++) { const y = 2.35 + i * 2.1 / limbs, a = i * 2.4 + 0.5, l = 1.35 - i * 0.09, d = [Math.cos(a), 0.95 + i * 0.09, Math.sin(a)], m = Math.hypot(...d), tip = d.map((v) => v / m * l); s.turn(BARK, [[0.036, 0], [0.026, l * 0.55], [0.012, l]], s.plain ? 3 : 5, [0, y, 0], { axis: d }); if (leafy) { card([tip[0], y + tip[1], tip[2]], [d[0] * 0.4, 1, d[2] * 0.4], 1.95, LEAF, a); card([tip[0] * 0.7, y + tip[1] + 0.35, tip[2] * 0.7], [0.3, 1, 0.2], 1.9, LEAF, a + 1.5); } else for (const [f, r, z] of [[0.35, 0, 1.75], [0.62, 1.5, 1.7]]) card([tip[0] * f, y + tip[1] * f, tip[2] * f], [d[0] * 0.8, d[1], d[2] * 0.8], z, TWIG, a + r); }
    if (leafy) card([0, 5.1, 0], [0, 1, 0.1], 2, LEAF, 0.3); else for (const r of [0, 1.6]) card([0, 3.9, 0], [0, 1, 0], 2.1, TWIG, r); },
});

/* ---------------- the one material ---------------- */
function kitMaterial(maps, lit, own, { cards = false, matte = false } = {}) {
  const m = new THREE[matte ? 'MeshLambertMaterial' : 'MeshStandardMaterial']({ map: maps['atlas-color'], aoMap: maps['atlas-orm'], vertexColors: true, ...(matte ? {} : { normalMap: maps['atlas-normal'], roughnessMap: maps['atlas-orm'], metalnessMap: maps['atlas-orm'], metalness: 1 }), ...(cards ? { alphaTest: 0.4, side: THREE.DoubleSide, shadowSide: THREE.BackSide } : {}) });
  const chunk = THREE.ShaderChunk.lights_fragment_begin, mark = 'pointLight = pointLights[ i ];', first = LAMP.first.toFixed(1), step = LAMP.step.toFixed(1);
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uLamp: lit.uLamp, uStreet: lit.uStreet, uNight: lit.uNight || { value: 0 }, snowCover: lit.snowCover || { value: 0 } }, own);
    s.vertexShader = `attribute float aKind; attribute vec4 aPath, iInfo; attribute vec3 iPaint, iCloth; uniform vec3 uLamp; uniform vec2 uStreet; varying vec3 vTint, vEye, vAt, vLampVec; flat varying vec4 vInfo; flat varying float vKind; varying float vCap;\n${s.vertexShader}`
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n vec2 kitSign = aKind == 3. ? vec2(mod(iInfo.x, 2.) * .5, -floor(iInfo.x / 2.) * .0625) : vec2(0.); vMapUv += kitSign;${matte ? '' : ' vNormalMapUv += kitSign; vRoughnessMapUv += kitSign; vMetalnessMapUv += kitSign;'} vAoMapUv += kitSign;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
 vCap = smoothstep(.45, .85, normal.y)${cards ? " * (normal.y > .97 ? 1. : .25)" : ""}; vKind = aKind; vInfo = iInfo; vTint = aKind == 1. ? iPaint : aKind == 2. ? iCloth : vec3(1.); vAt = transformed; { mat3 turn = mat3(instanceMatrix); vec3 q = turn * transformed; vec3 world = q + instanceMatrix[3].xyz; vEye = (world - cameraPosition) * turn;
  // Light from the street lamps, added up as one arrow: the same lamps, reach and fall-off as the road and walls (she-devil-light.js).
  vLampVec = vec3(0.); if (uLamp.r > 0.) { vec2 t = aPath.zw, n = vec2(-t.y, t.x), p = vec2(aPath.x + dot(q.xz, t), aPath.y + dot(q.xz, n)); float near = floor((p.x - ${first}) / ${step} + .5); vec3 sum = vec3(0.);
   for (int k = -1; k <= 1; k++) for (int e = -1; e <= 1; e += 2) { float ds = ${first} + (near + float(k)) * ${step} - p.x, dd = float(e) * uStreet.x - p.y, up = 7.1 - world.y, w = max(0., 1. - ds * ds / 1764.), r2 = max(.5, ds * ds + dd * dd + up * up), r = sqrt(r2), x = clamp((up / r - .15) / .8, 0., 1.); vec2 way = t * ds + n * dd; sum += vec3(way.x, up, way.y) * (w * w / r2 / r * (.62 + .58 * x * x * (3. - 2. * x))); }
   vLampVec = (viewMatrix * vec4(sum, 0.)).xyz; } }`);
    let f = `uniform vec3 uLamp; uniform sampler2D uRooms; uniform float uDay, uNight; varying vec3 vTint, vEye, vAt, vLampVec; flat varying vec4 vInfo; flat varying float vKind; varying float vCap; uniform float snowCover;
// A pane is a hole into a painted room: follow the eye's line to the wall, floor or ceiling it meets.
vec3 kitRoom(vec3 at, vec3 v, vec2 ends) { vec3 d = vec3(v.xy, max(-v.z, .03)); vec2 box = vec2(d.x > 0. ? ends.y : ends.x, d.y > 0. ? ${(BASE + ROOM).toFixed(2)} : ${BASE.toFixed(2)}); vec2 g = abs(d.xy) + 1e-4; float tx = abs(box.x - at.x) / g.x, ty = abs(box.y - at.y) / g.y, tz = 2.6 / d.z, t = min(tx, min(ty, tz)); vec3 h = at + vec3(d.xy, -d.z) * t;
 float wide = ends.y - ends.x, n = max(1., floor(wide / 3.2 + .5)), u = fract((h.x - ends.x) / wide * n * .9999), y = clamp((h.y - ${BASE.toFixed(2)}) / ${ROOM.toFixed(2)}, .01, .99), lod = clamp(log2(max(length(vEye), 1.) * .11), 0., 4.); vec2 cell = vec2(mod(vInfo.y, 2.), 1. - floor(vInfo.y / 2.)) * .5; vec3 wall = textureLod(uRooms, cell + vec2(clamp(u, .02, .98), y) * .5, lod).rgb;
 vec3 c = wall; if (tx < tz && tx < ty) c = textureLod(uRooms, cell + vec2(clamp(fract(h.z * .31), .05, .95), y) * .5, 4.).rgb * .72; else if (ty < tz) { if (d.y > 0.) { float strip = step(abs(fract(h.z * .8) - .5), .10) * step(.12, abs(fract(h.x * .45) - .5)); c = vec3(.42, .40, .36) + strip * 2.2; } else c = mix(vec3(.16, .11, .075), vec3(.24, .22, .20), step(.5, fract(floor(h.x * 2.2) * .5 + floor(h.z * 2.2) * .5))); }
 return c * (1. - .30 * clamp((at.z - h.z) / 2.6, 0., 1.)); }\n${s.fragmentShader}`;
    f = f.replace('#include <map_fragment>', 'bool pane = vKind > 3.5 && vKind < 4.5; if (pane) diffuseColor = vec4(vec3(.012), 1.); else {\n#include <map_fragment>\n}').replace('#include <color_fragment>', 'if (!pane) { diffuseColor.rgb *= vColor * vTint;  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .83, .88), min(1., snowCover * 1.2) * vCap); }' + (matte ? '\nvec4 texelRoughness = texture2D(aoMap, vAoMapUv); if (!pane) diffuseColor.rgb *= 1. - .7 * texelRoughness.b;' : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if (pane) roughnessFactor = .12;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = pane ? 0. : metalness * texelRoughness.b;').replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv )', 'texelRoughness')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (pane) normal = nonPerturbedNormal;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 { float dark = uNight, on = vInfo.z; if (pane) { vec3 v = normalize(vEye); vec3 in_ = kitRoom(vAt, v, vColor.xy * 16. - 8.) * mix(vec3(.95, 1., 1.02) * (.13 + .30 * on) * uDay, mix(vec3(.018, .02, .03), vec3(1.05, .80, .52) * .62, on), dark);
   float face = clamp(-v.z, 0., 1.), k = .05 + .75 * pow(1. - face, 4.); vec3 sky = fogColor * smoothstep(-.03, .30, v.y + .02), street = vec3(.085, .06, .05) * uDay + vec3(.02, .013, .008); totalEmissiveRadiance += in_ * (1. - k) + (sky + street) * k * mix(1., .6, dark); }
  else if (vKind > 4.5) totalEmissiveRadiance += vColor * dark * 2.4; else if (vKind > 2.5) totalEmissiveRadiance += diffuseColor.rgb * dark * on * .34; }`);
    // The four lamps that follow you are left out here, as on the road and walls; people's and curse lights still count.
    if (chunk.includes(mark)) f = f.replace('#include <lights_fragment_begin>', chunk.replace(mark, `#if UNROLLED_LOOP_INDEX > 3\n${mark}`).replace(/(\bRE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);)(\s*\}\s*#pragma unroll_loop_end)/, '$1\n#endif$2')
      + '\nif (uLamp.r > 0.) { float e = max(dot(normal, vLampVec), 0.); reflectedLight.directDiffuse += material.diffuseColor * uLamp * (RECIPROCAL_PI * .8 * e);' + (matte ? ' }' : ' vec3 half_ = normalize(normalize(vLampVec + 1e-6) + geometryViewDir); float g = 2. / max(material.roughness * material.roughness * material.roughness * material.roughness, .002); reflectedLight.directSpecular += uLamp * e * min(g, 60.) * .0032 * pow(max(dot(normal, half_), 0.), g); }'));
    if (cards) f = f.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); // twigs and leaves are lit the same from both sides
    s.fragmentShader = f; };
  m.customProgramCacheKey = () => `street-kit-${cards ? 'cards' : 'solid'}${matte ? '-matte' : ''}`; return m;
}
/** Dark under things, and shop light spilling on the pavement: one draw, laid flat. */
function groundMarks() { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uNight: { value: 0 } },
  vertexShader: '#include <fog_pars_vertex>\nattribute vec4 iMark; varying vec2 q; varying vec4 c; void main() { q = position.xy * 2.; c = iMark; vec4 mvPosition = viewMatrix * instanceMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition; \n#include <fog_vertex>\n }',
  fragmentShader: '#include <fog_pars_fragment>\nuniform float uNight; varying vec2 q; varying vec4 c; void main() { float r = max(0., 1. - dot(q, q)); r *= r; float k = 1. - smoothstep(fogNear, fogFar, vFogDepth); gl_FragColor = vec4(c.rgb * r * uNight, c.a * r) * k;\n#include <colorspace_fragment>\n gl_FragColor.rgb *= step(.0001, c.r); }' }); }

/* ---------------- where things stand ---------------- */
const PAINTS = [[0.13, 0.30, 0.24], [0.38, 0.08, 0.06], [0.10, 0.17, 0.33], [0.46, 0.35, 0.16], [0.15, 0.14, 0.13], [0.62, 0.57, 0.46], [0.30, 0.18, 0.10], [0.18, 0.34, 0.42]];
const CLOTHS = [[0.62, 0.09, 0.07], [0.09, 0.32, 0.19], [0.10, 0.20, 0.46], [0.75, 0.48, 0.11], [0.46, 0.14, 0.23], [0.62, 0.59, 0.52]];
const SHARE = { foot: { awning: 0.36, toplight: 0.28, shuttered: 0.12, flats: 0.24 }, car: { awning: 0.30, toplight: 0.24, shuttered: 0.14, flats: 0.20, warehouse: 0.12 }, bottoms: { awning: 0.14, toplight: 0.14, shuttered: 0.16, flats: 0.14, warehouse: 0.42 } };
const isBottoms = (id, f) => id === 'truck' ? f < 0.75 : id === 'bike' && f > 0.72;

/** Places that must stay clear: [s, side (0 both), before, after]. The same numbers as buildMission() and spawnMission(); a test holds them together. */
export function keepClear(m, H, L) {
  const out = []; for (let s = 24, k = 0; s < L - 16; s += m.mode === 'foot' ? 55 : 130, k++) out.push({ s, side: k % 2 ? 1 : -1, near: 4.5, before: 34, after: 7 }); // billboards: nothing beside them, no trees in front of them
  for (const t of m.threats) if (t.kind === 'ex' || t.kind === 'wife') out.push({ s: L * t.at, side: 0, near: 5, before: 26, after: 5 });
  if (m.id === 'keys') out.push({ s: 4, side: -1, near: 13, before: 16, after: 14, wall: 1 }, { s: L * 0.2, side: 1, near: 11, before: 26, after: 12, wall: 1 }); // the museum and the Gem
  out.push({ s: L - 6, side: 0, near: 8, before: 30, after: 9, wall: 1 }); return out; // the sign where each mission ends
}
/** What goes where along one street. Pure: the same mission always gives the same street. */
export function plan(m, H, L, blds) {
  const clear = keepClear(m, H, L), free = (s, side, tree) => clear.every((c) => (c.side && c.side !== side) || s < c.s - (tree ? c.before : c.near) || s > c.s + (tree ? c.after : c.near)), fronts = [], props = [];
  blds.forEach((b) => { const wide = m.mode !== 'foot'; if (b.side && clear.some((c) => c.wall && (!c.side || c.side === b.side) && Math.abs(b.s - c.s) < 9 + (c.s === 4 ? 4 : 0))) return; const h = (n) => hash(b.s, b.side, n, m.mode.length * 3 + m.id.length), share = SHARE[!wide ? 'foot' : isBottoms(m.id, b.s / L) ? 'bottoms' : 'car']; let r = h(1), kind = 'awning'; for (const [k, v] of Object.entries(share)) { kind = k; if ((r -= v) < 0) break; }
    const trade = Math.floor(h(2) * 8), paint = kind === 'warehouse' ? [[0.30, 0.31, 0.31], [0.16, 0.24, 0.22], [0.34, 0.25, 0.16]][Math.floor(h(3) * 3)] : PAINTS[Math.floor(h(3) * 8)]; fronts.push({ kind, s: b.s, side: b.side, d: b.side * (b.d - b.w / 2), paint, cloth: CLOTHS[Math.floor(h(4) * 6)], info: [trade, [0, 1, 2, 2, 2, 2, 3, 2][trade], h(5) < (kind === 'flats' ? 0.5 : 0.66) ? 1 : 0, h(6)] }); });
  const put = (kind, s, side, d, turn = 0) => { if (s > 4 && s < L - 8 && free(s, side, kind === 'tree')) props.push({ kind, s, side, d: side * (H + d), turn, paint: { hydrant: [0.42, 0.05, 0.035], meter: [0.20, 0.22, 0.23] }[kind] || [1, 1, 1], cloth: [1, 1, 1], info: [0, 0, 0, 0] }); };
  for (let k = 0, s = LAMP.first; s < L; k++, s += LAMP.step) for (const side of [1, -1]) { const h = (n) => hash(k, side, n + 20, m.id.length), rough = isBottoms(m.id, s / L);
    if (h(0) < 0.42) put('hydrant', s + 2.6, side, 0.72, Math.PI * 0); if (h(1) < 0.62) put('can', s + 1.5 - 3, side, 0.95); if (!rough) { put('meter', s + 5.4, side, 0.62); put('meter', s + 12.1, side, 0.62); put('meter', s + 18.8, side, 0.62); put('meter', s + 25.4, side, 0.62); if (h(3) < 0.5) put('bench', s + 15.4, side, 1.35, Math.PI); }
    if (h(4) < (rough ? 0.3 : 0.9)) put('tree', s + 8.8, side, 1.35, h(5) * 6.28); if (h(6) < (rough ? 0.2 : 0.85)) put('tree', s + 21.9, side, 1.35, h(7) * 6.28); }
  return { fronts, props };
}

/* ---------------- the kit ---------------- */
/** Where the camera stands and faces on the ground, and how wide it sees (t: tangent of half the angle across). */
const facing = new THREE.Vector3(); function look(camera) { camera.getWorldDirection(facing); const l = Math.hypot(facing.x, facing.z) || 1; return { x: camera.position.x, z: camera.position.z, fx: facing.x / l, fz: facing.z / l, t: Math.tan(camera.fov * Math.PI / 360) * camera.aspect / (camera.zoom || 1) }; }
/** Could something r metres round (x, z) be in the picture? Generous: it covers a cast shadow, and how far the camera moves (2 m, 3 degrees) before we look again. */
export function inView(e, x, z, r) { const X = x - e.x, Z = z - e.z, ahead = X * e.fx + Z * e.fz, across = Math.abs(X * e.fz - Z * e.fx), pad = r + 3, k = 1 + e.t * e.t; return ahead > -pad && across < Math.max(0, ahead) * (e.t + 0.08 * k) + pad * Math.sqrt(k); }

/** light: createStreetLight()'s result. low: the phone tier (512 maps, shorter reach, no cast shadows from the fronts). */
export function createStreetKit({ light, hemi, low = false, base = '', leafy = (() => { const m = new Date().getMonth(); return m > 2 && m < 10; })() }) {
  const FAR = low ? 240 : 420, maps = {}, own = { uRooms: { value: null }, uDay: { value: 1 } }; let left = KIT_MAPS.length, failed = false, live = null, walkMat = null, solid, cards, matte, matteCards, marks;
  const dressWalk = () => { if (!walkMat || left || failed) return; walkMat.map = maps.sidewalk; walkMat.needsUpdate = true; };
  aside(() => { const load = new THREE.TextureLoader(); for (const n of KIT_MAPS) { const t = maps[n] = load.load(base + kitFile(n, low), () => { left--; if (!left && !failed) { if (live) live.group.visible = true; dressWalk(); } }, undefined, () => { failed = true; }); t.anisotropy = low ? 2 : 4; if (n === 'atlas-color' || n === 'rooms' || n === 'sidewalk') t.colorSpace = THREE.SRGBColorSpace; if (n === 'sidewalk') t.wrapS = t.wrapT = THREE.RepeatWrapping; } own.uRooms.value = maps.rooms; solid = kitMaterial(maps, light.uniforms, own); cards = kitMaterial(maps, light.uniforms, own, { cards: true }); if (low) { matte = kitMaterial(maps, light.uniforms, own, { matte: true }); matteCards = kitMaterial(maps, light.uniforms, own, { cards: true, matte: true }); } marks = groundMarks(); });
  const shapes = new Map(), shape = (kind, W, plain) => { const id = `${kind}/${W}/${plain}`; if (!shapes.has(id)) { const s = new Shape(plain); s.thin = low; if (FRONTS[kind]) FRONTS[kind](s, W); else PROPS[kind](s, leafy); shapes.set(id, s.geometry()); } return shapes.get(id); };
  const dummy = aside(() => new THREE.Object3D()), pt = new THREE.Vector3();

  /** One instanced draw that is refilled as you move. */
  function pool(g, geo, mat, room, shadow) {
    const own = new THREE.BufferGeometry(); own.setIndex(geo.index); for (const [n, a] of Object.entries(geo.attributes)) own.setAttribute(n, a); const add = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(room * k), k); a.setUsage(THREE.DynamicDrawUsage); own.setAttribute(n, a); return a; };
    const m = new THREE.InstancedMesh(own, mat, room); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = shadow; if (shadow && mat.alphaTest) m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: maps['atlas-color'], alphaTest: 0.4 }); g.add(m);
    return { m, info: add('iInfo', 4), paint: add('iPaint', 3), cloth: add('iCloth', 3), path: add('aPath', 4), push(o) { const i = m.count++; m.instanceMatrix.array.set(o.matrix, i * 16); this.info.array.set(o.info, i * 4); this.paint.array.set(o.paint, i * 3); this.cloth.array.set(o.cloth, i * 3); this.path.array.set(o.path, i * 4); }, done() { m.visible = m.count > 0; for (const a of [m.instanceMatrix, this.info, this.paint, this.cloth, this.path]) { a.clearUpdateRanges(); a.addUpdateRange(0, m.count * a.itemSize); a.needsUpdate = true; } } };
  }

  /** Leave out what the camera cannot see of the street's own long meshes. Same picture, less work. */
  const thin = { list: [],
    // an instanced mesh; far: { shape, from } draws a simpler shape beyond that many metres
    instances(m, r, far) { const all = { m, r, from: far ? far.from : Infinity, n: m.count, at: [m.instanceMatrix, m.instanceColor, m.geometry.getAttribute('aPath')].filter(Boolean).map((a) => ({ a, all: a.array.slice() })) }; for (const { a } of all.at) a.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; if (far) { all.far = new THREE.InstancedMesh(far.shape, m.material, m.count); all.far.frustumCulled = false; m.parent.add(all.far); } this.list.push(all); },
    // a ribbon laid along the street, `per` index numbers to each step
    ribbon(m, per) { const { index, attributes: { position: p } } = m.geometry, all = index.array.slice(), chunk = per * 10, parts = []; for (let i = 0; i < all.length; i += chunk) { const end = Math.min(all.length, i + chunk); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let j = i; j < end; j++) { const x = p.getX(all[j]), z = p.getZ(all[j]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } parts.push([i, end, (x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2]); } index.setUsage(THREE.DynamicDrawUsage); this.list.push({ m, all, parts }); },
    look(eye) { for (const t of this.list) { let n = 0, q = 0; if (t.parts) { const { index } = t.m.geometry; for (const [a, b, x, z, r] of t.parts) if (inView(eye, x, z, r)) { index.array.set(t.all.subarray(a, b), n); n += b - a; } t.m.geometry.setDrawRange(0, n); index.clearUpdateRanges(); index.addUpdateRange(0, n); index.needsUpdate = true; continue; }
      const mx = t.at[0].all; for (let i = 0; i < t.n; i++) { const x = mx[i * 16 + 12], z = mx[i * 16 + 14]; if (!inView(eye, x, z, t.r)) continue; if (Math.hypot(x - eye.x, z - eye.z) > t.from) { t.far.instanceMatrix.array.set(mx.subarray(i * 16, i * 16 + 16), q++ * 16); continue; } for (const { a, all } of t.at) a.array.set(all.subarray(i * a.itemSize, (i + 1) * a.itemSize), n * a.itemSize); n++; }
      const send = (a, k) => { a.clearUpdateRanges(); a.addUpdateRange(0, k * a.itemSize); a.needsUpdate = true; }; t.m.count = n; t.m.visible = n > 0; for (const { a } of t.at) send(a, n); if (t.far) { t.far.count = q; t.far.visible = q > 0; send(t.far.instanceMatrix, q); } } },
  };

  const api = { maps, plan: null, get ready() { return !left && !failed; },
    /** The game's own sidewalk gets the scored slab; uv is (across, along) in metres. */
    walk(mat) { walkMat = mat; dressWalk(); return mat; },
    /** Called once per street mission, after the buildings are placed. */
    build(g, { mission, H, L, blds, pose, tanAt, norAt, own: { ribbons = [], walls, posts, heads } = {} }) { aside(() => {
      thin.list = []; for (const m of ribbons) thin.ribbon(m, m.name.startsWith('sd-curb') ? 18 : 6); if (walls) thin.instances(walls, 9); if (posts) thin.instances(posts, 8); if (heads) thin.instances(heads, 1, low ? { shape: new THREE.SphereGeometry(0.4, 6, 3), from: 60 } : null);
      const drive = low && mission.mode !== 'foot', group = new THREE.Group(); group.name = 'sd-street-kit'; group.visible = !left && !failed; g.add(group); const W = mission.mode === 'foot' ? 9 : 12, { fronts, props } = plan(mission, H, L, blds); api.plan = { fronts, props };
      const place = (o, y) => { const t = tanAt(o.s), n = norAt(o.s); pose(o.s, o.d, pt); dummy.position.set(pt.x, y, pt.z); dummy.rotation.set(0, Math.atan2(-o.side * n.x, -o.side * n.z) + (o.turn || 0), 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); o.matrix = dummy.matrix.toArray(); o.path = [o.s, o.d, t.x, t.z]; o.x = pt.x; o.z = pt.z; }; for (const o of fronts) place(o, 0); for (const o of props) place(o, BASE);
      const kinds = new Map(); for (const [list, far] of [[fronts, true], [props, true]]) for (const o of list) { let k = kinds.get(o.kind); if (!k) { const mat = o.kind === 'tree' ? (drive ? matteCards : cards) : drive ? matte : solid; k = { list: [], near: null, far: null, front: list === fronts, mat }; kinds.set(o.kind, k); } k.list.push(o);  }
      for (const [kind, k] of kinds) { k.near = pool(group, shape(kind, k.front ? W : 0, false), k.mat, k.list.length, !low || !k.front); k.far = pool(group, shape(kind, k.front ? W : 0, true), !low ? k.mat : kind === 'tree' ? matteCards : matte, k.list.length, false); if (k.front) k.near.m.renderOrder = k.far.m.renderOrder = -1; /* before the walls they hide */ if (low) k.far.m.receiveShadow = false; k.r = k.front ? W / 2 + 3.5 : 6; k.near.m.name = `sd-kit-${kind}`; k.far.m.name = `sd-kit-${kind}-far`; }
      const plane = new THREE.PlaneGeometry(1, 1), room = 240, mk = new THREE.InstancedMesh(plane, marks, room); plane.setAttribute('iMark', new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4)); mk.frustumCulled = false; mk.renderOrder = 1; mk.name = 'sd-kit-ground-marks'; mk.count = 0; group.add(mk);
      live = { group, kinds, mk, room, near: !low ? 60 : mission.mode === 'foot' ? 42 : 28, propFar: !low ? 170 : mission.mode === 'foot' ? 90 : 70, at: NaN, eye: null, fight: null, norAt, pose }; }); },
    /** s: how far along you are. fight: true while the camera stands in the road looking at the right-hand sidewalk. */
    update(s, fight, camera = null) { if (!live || !live.group.parent) return; own.uDay.value = Math.min(1.2, hemi.intensity); marks.uniforms.uNight.value = light.uniforms.uNight?.value ?? (light.uniforms.uLamp.value.r > 0 ? 1 : 0); const cell = Math.floor(s / 5); const last = live.eye, eye = camera && look(camera); if (cell === live.at && fight === live.fight && !eye === !last && (!eye || Math.abs(eye.x - last.x) + Math.abs(eye.z - last.z) < 2 && eye.fx * last.fx + eye.fz * last.fz > 0.9988 && Math.abs(eye.t - last.t) < 0.02)) return; live.eye = eye; if (eye) thin.look(eye); const NEAR = live.near, PROP_FAR = live.propFar; live.at = cell; live.fight = fight; const c = cell * 5 + 2.5, { mk } = live; mk.count = 0;
      const mark = (o, w, d, push, rgba) => { if (mk.count >= live.room) return; const n = live.norAt(o.s), f = -o.side; dummy.position.set(o.x + n.x * f * push, BASE + 0.012, o.z + n.z * f * push); dummy.rotation.set(-Math.PI / 2, 0, Math.atan2(n.x, n.z)); dummy.rotation.order = 'XYZ'; dummy.scale.set(w, d, 1); dummy.updateMatrix(); mk.setMatrixAt(mk.count, dummy.matrix); mk.geometry.attributes.iMark.array.set(rgba, mk.count * 4); mk.count++; };
      for (const [kind, k] of live.kinds) { k.near.m.count = k.far.m.count = 0; for (const o of k.list) { const gap = o.s - c; if (gap < -26 || gap > (k.front ? FAR : PROP_FAR)) continue; if (fight && !k.front && o.side > 0 && Math.abs(o.s - s) < 9) continue; if (eye && !inView(eye, o.x, o.z, k.r)) continue; const near = gap < (k.front ? NEAR : NEAR * 0.55); (near ? k.near : k.far).push(o); if (gap < (low ? 42 : 60)) { if (k.front) { mark(o, k.w || 13, 1.5, 0.3, [0, 0, 0, 0.62]); if (o.info[2] && (kind === 'awning' || kind === 'toplight')) mark(o, 9.5, 5.6, 1.7, [0.26, 0.15, 0.062, 0]); } else { const r = { hydrant: 0.75, meter: 0.4, can: 1.05, bench: 2.2, tree: 0.7 }[kind]; mark(o, r, kind === 'bench' ? 1 : r, 0, [0, 0, 0, 0.7]); } } } k.near.done(); k.far.done(); }
      mk.instanceMatrix.needsUpdate = true; mk.geometry.attributes.iMark.needsUpdate = true; },
  };
  return api;
}
