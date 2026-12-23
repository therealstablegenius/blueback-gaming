/**
 * RIVER RUN TRAFFIC — the barge tows, the drift logs and the person at the wheel, as they look. No downloads; everything is code.
 * A tow is six standard hopper barges (175 x 26 ft, three wide and two long) pushed by a towboat. The game counts a hit within 70 m along and
 * 14 m across from the tow's middle, so the drawing is centred there and fills that box: 126.7 m long and 24.2 m wide.
 * A drift log is hit within 4.5 m of its middle, so it is 9 m long. Looks only: nothing here moves anything or draws from Math.random during play.
 */
import { Shape, lin } from './river-boat.js';
import { captain } from './river-captain.js';

const fract = (v) => v - Math.floor(v), hash = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453), mix = (a, b, t) => a + (b - a) * t, dim = (c, k) => c.map((v) => v * k);
export const TOW = Object.freeze({ long: 53.3, wide: 7.93, gap: 0.17, bow: 63.35, stern: -63.35, half: 12.1 });
export const LOG = 9;

/** A Shape that also remembers how strongly each corner shines by itself: 0 no, 1 always lit, 2 a window (lit after dark). */
export class Lit extends Shape {
  constructor() { super(); this.g = []; this.on = 0; }
  tri(...a) { const n = this.p.length; super.tri(...a); if (this.p.length > n) this.g.push(this.on, this.on, this.on); }
  glow(k, f) { this.on = k; f(); this.on = 0; }
  mesh(THREE, material, name) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['glow', this.g, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); const m = new THREE.Mesh(g, material); m.name = name; return m; }
  get triangles() { return this.p.length / 9; }
}
/** Painted steel and weathered wood: vertex colours, streaked and blotched by the river's own noise tile. */
export function weathered(THREE, uTile, uNight, amount = 0.5) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  m.onBeforeCompile = (o) => { o.uniforms.uTile = uTile; o.uniforms.uNight = uNight;
    o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = glow; vAt = position;');
    o.fragmentShader = o.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uTile; uniform float uNight; varying float vGlow; varying vec3 vAt;').replace('#include <color_fragment>', `#include <color_fragment>\n { float streak = texture2D(uTile, vec2((vAt.x + vAt.z) * .13, vAt.y * .035)).b, blot = texture2D(uTile, vec2(vAt.x + vAt.y, vAt.z + vAt.y) * .055).b, k = ${amount.toFixed(2)} * step(vGlow, .5); diffuseColor.rgb *= 1. + (streak * .9 + blot * .9 - .9) * k; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .045, .02), smoothstep(.56, .8, streak * .55 + blot * .5) * k * .8); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vGlow > 1.5 ? vec3(1., .72, .38) * uNight * .8 : vGlow > .5 ? diffuseColor.rgb * mix(.35, 2.2, uNight) : vec3(0.);'); };
  m.customProgramCacheKey = () => 'river-weathered-' + amount; return m;
}

/** One barge, its middle at (x, z). rake: which end slopes up out of the water (1 the bow, 0 neither). load: cover, coal or empty. */
function barge(S, x, z, { rake = 1, load = 'cover', k = 0, near = true }) {
  const L = TOW.long, W = TOW.wide, up = load === 'empty' ? 3.1 : 1.35, low = -0.5, a = z - L / 2, b = z + L / 2, paint = [0x4d2417, 0x2f3a40, 0x5b2d1b, 0x33302e, 0x44291f, 0x27343c][k % 6], hull = lin(paint), deck = lin([0x5e4334, 0x545a5b, 0x6b4a38][k % 3]), rust = lin(0x4a2415), trim = dim(hull, 0.7), n = near ? 14 : 3;
  // sides in plates, so each takes its own shade; a dark wet band at the waterline
  const slope = rake ? 6.5 : 0, end = (t, y) => { const f = (y - low) / (up - low); return t ? b - slope * (1 - f) ** 1.4 : a; }, wet = 0.32;
  for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, X = x + sd * W / 2, at = (t, y) => [X, y, mix(end(0, y), end(1, y), t)], tone = dim(hull, 0.84 + hash(i + k * 7, sd + 3) * 0.32), put = (y0, y1, c) => sd > 0 ? S.quad(at(q, y0), at(p, y0), at(p, y1), at(q, y1), c) : S.quad(at(p, y0), at(q, y0), at(q, y1), at(p, y1), c); put(low, wet, dim(hull, 0.42)); put(wet, up, tone); }
  { const f = near ? 4 : 1; for (let i = 0; i < f; i++) { const y0 = mix(low, up, i / f), y1 = mix(low, up, (i + 1) / f); S.quad([x - W / 2, y0, end(1, y0)], [x + W / 2, y0, end(1, y0)], [x + W / 2, y1, end(1, y1)], [x - W / 2, y1, end(1, y1)], y0 < 0.2 ? dim(hull, 0.42) : hull); } S.quad([x + W / 2, low, a], [x - W / 2, low, a], [x - W / 2, up, a], [x + W / 2, up, a], hull); }
  // deck round the hopper, and the coaming that stands up around the hold
  const fore = 5.2, aft = 2.7, side = 0.95, h = load === 'cover' ? 0.95 : 1.05, hx = W / 2 - side, z0 = a + aft, z1 = b - fore, D = up + 0.01;
  for (const [e, f] of [[z1, b], [a, z0]]) S.quad([x - W / 2, D, f], [x + W / 2, D, f], [x + W / 2, D, e], [x - W / 2, D, e], deck);
  for (const sd of [-1, 1]) { const o = x + sd * W / 2, i = x + sd * hx, l = Math.min(o, i), r = Math.max(o, i); S.quad([l, D, z1], [r, D, z1], [r, D, z0], [l, D, z0], deck); }
  const wall = (w, d, X, Z, c) => S.box(w, h, d, X, up, Z, c), coam = dim(hull, 1.18); for (const sd of [-1, 1]) wall(0.16, z1 - z0, x + sd * hx, (z0 + z1) / 2, coam); for (const Z of [z0, z1]) wall(hx * 2, 0.16, x, Z, coam);
  if (near) { for (const sd of [-1, 1]) for (let i = 0; i <= 14; i++) S.box(0.22, h - 0.1, 0.12, x + sd * (hx + 0.15), up, mix(z0, z1, i / 14), trim, { topW: 0.3 }); }
  const T = up + h;
  if (load === 'cover') { // rolling covers: curved lids, every other one riding over its neighbours
    const c = 9, len = (z1 - z0) / c, r = near ? 6 : 2; for (let i = 0; i < c; i++) { const lift = i % 2 ? 0.17 : 0, e = i % 2 ? 0.35 : 0, p0 = z0 + i * len - e, p1 = z0 + (i + 1) * len + e, white = dim(lin([0xd6d2c4, 0xc7c6bd, 0xb9b4a4][(i * 5 + k) % 3]), 0.8 + hash(i, k + 40) * 0.24), arc = (j, zz) => { const u = j / r * 2 - 1; return [x + u * (hx + 0.12), T + lift + 0.62 * (1 - u * u) + 0.03, zz]; };
      S.sheet(Array.from({ length: r + 1 }, (_, j) => [arc(j, p0), arc(j, p1)]), white, true); if (!near) continue; for (let j = 0; j < r; j++) for (const [zz, f] of [[p0, 0], [p1, 1]]) { const g0 = arc(j, zz), g1 = arc(j + 1, zz), l0 = [g0[0], T, zz], l1 = [g1[0], T, zz]; f ? S.quad(l0, l1, g1, g0, dim(white, 0.62)) : S.quad(l1, l0, g0, g1, dim(white, 0.62)); }
      for (const q of [0.32, 0.68]) { const zz = mix(p0, p1, q); S.sheet(Array.from({ length: r + 1 }, (_, j) => [[0, 0.05, zz - 0.07], [0, 0.05, zz + 0.07]].map((o) => { const v = arc(j, o[2]); return [v[0], v[1] + o[1], v[2]]; })), dim(white, 0.8), true); } } }
  else { const floor = load === 'coal' ? 0 : -up + 0.6, dark = lin(0x15110e), nz = near ? 22 : 6, nx = near ? 6 : 2; // an open hold: heaped coal, or bare ribbed steel
    if (load === 'coal') S.sheet(Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j) => { const u = i / nx * 2 - 1, v = j / nz, heap = (1 - u * u) * (0.75 + 0.55 * Math.sin(v * 17 + k) ** 2) * Math.min(1, v * 9, (1 - v) * 9); return [x + u * hx, up + 0.35 + heap + (hash(i, j + k) - 0.5) * 0.2 * (near ? 1 : 0), mix(z0, z1, v)]; })), (i, j) => dim(lin(0x1a1a1c), 0.7 + hash(i, j) * 0.8), true);
    else { S.quad([x - hx, up + floor, z1], [x + hx, up + floor, z1], [x + hx, up + floor, z0], [x - hx, up + floor, z0], dim(rust, 0.6)); for (const sd of [-1, 1]) { const X = x + sd * (hx - 0.1), c = dim(rust, 0.75), A = [X, up + floor, z0], B = [X, up + floor, z1], C = [X, T, z1], E = [X, T, z0]; sd > 0 ? S.quad(A, B, C, E, c) : S.quad(B, A, E, C, c); if (near) for (let i = 1; i < 16; i++) S.box(0.14, T - up - floor, 0.16, x + sd * (hx - 0.18), up + floor, mix(z0, z1, i / 16), dim(rust, 1.1)); } for (const Z of [z0 + 0.1, z1 - 0.1]) { const f = Z < z ? 1 : -1; f > 0 ? S.quad([x - hx, up + floor, Z], [x + hx, up + floor, Z], [x + hx, T, Z], [x - hx, T, Z], dark) : S.quad([x + hx, up + floor, Z], [x - hx, up + floor, Z], [x - hx, T, Z], [x + hx, T, Z], dark); } } }
  if (!near) return up;
  // timberheads, cleats and hatches at the corners
  for (const sd of [-1, 1]) for (const zz of [a + 0.8, a + 1.9, b - 1.0, b - 3.4]) { S.pipe([x + sd * 3.3, up, zz], [x + sd * 3.3, up + 0.52, zz], 0.14, trim, 6); S.box(0.12, 0.12, 0.8, x + sd * 3.3, up + 0.36, zz, trim); }
  for (const xx of [-1.6, 1.6]) S.box(0.8, 0.22, 0.8, x + xx, up, b - 2.6, dim(deck, 0.75));
  return up;
}

/** The towboat: push knees, three decks and a pilothouse with glass all round, stacks, rails, searchlights. About 19.6 m. */
function towboat(S, near) {
  const white = lin(0xe4e2d8), grey = lin(0x4a4d4f), black = lin(0x1a1b1d), red = lin(0x7c1f1a), glassy = lin(0x182128), z1 = -43.6, z0 = TOW.stern, mid = (z0 + z1) / 2, L = z1 - z0, W = 9.2, low = -0.5, up = 1.7;
  for (const [y0, y1, c] of [[low, 0.35, dim(black, 0.6)], [0.35, 1.35, black], [1.35, up, red]]) S.box(W, y1 - y0, L, 0, y0, mid, c); S.quad([-W / 2, up + 0.01, z1], [W / 2, up + 0.01, z1], [W / 2, up + 0.01, z0], [-W / 2, up + 0.01, z0], grey);
  for (const sd of [-1, 1]) { S.box(1.0, 4.3, 1.1, sd * 3.0, low, z1 - 0.1, black, { topD: 0.7 }); if (near) for (let i = 0; i < 6; i++) S.box(1.04, 0.09, 1.14, sd * 3.0, 0.7 + i * 0.5, z1 - 0.08, dim(black, 2)); }
  const windows = (w, y, zA, zB, X, h, every) => { for (const sd of [-1, 1]) for (let zz = zA; zz < zB; zz += every) { const A = [sd * X, y, zz], B = [sd * X, y, zz + w], C = [sd * X, y + h, zz + w], E = [sd * X, y + h, zz]; S.glow(hash(zz, sd) < 0.6 ? 2 : 0, () => sd > 0 ? S.quad(B, A, E, C, glassy) : S.quad(A, B, C, E, glassy)); } };
  const house = (w, h, d, y, z) => { S.box(w, h, d, 0, y, z, white); S.box(w + 0.7, 0.14, d + 0.8, 0, y + h, z, dim(grey, 1.3)); S.box(w + 0.02, 0.22, d + 0.02, 0, y + 0.02, z, red); };
  house(7.4, 2.5, 14.2, up, mid - 0.6); house(6.4, 2.4, 9.6, up + 2.64, mid + 0.4); house(5.0, 1.2, 5.4, up + 5.18, mid + 1.6);
  windows(0.8, up + 1.1, mid - 6.6, mid + 5.6, 3.72, 0.85, 1.75); windows(0.8, up + 3.7, mid - 3.6, mid + 4.4, 3.22, 0.85, 1.6);
  // pilothouse: glass from waist to roof, leaning out, with posts
  { const y0 = up + 6.52, y1 = y0 + 0.85, y2 = y1 + 1.35, z = mid + 1.6, w = 2.2, d = 2.3; S.box(w * 2, 0.85, d * 2, 0, y0, z, white); const o = 0.16, c = [[-w, -d], [w, -d], [w, d], [-w, d]]; for (let i = 0; i < 4; i++) { const [ax, az] = c[(i + 1) % 4], [bx, bz] = c[i], k = (v, h) => v * (1 + o * h / Math.abs(v) ); S.glow(2, () => S.quad([ax, y1, z + az], [bx, y1, z + bz], [k(bx, 1), y2, z + k(bz, 1)], [k(ax, 1), y2, z + k(az, 1)], glassy)); if (near) for (const t of [0, 0.33, 0.67]) S.pipe([mix(ax, bx, t), y1, z + mix(az, bz, t)], [k(mix(ax, bx, t) || 1e-3, 0) + (Math.abs(ax - bx) < 0.1 ? Math.sign(ax) * o : 0), y2, z + mix(az, bz, t) + (Math.abs(az - bz) < 0.1 ? Math.sign(az) * o : 0)], 0.07, white, 4); }
    S.box(w * 2 + 1.1, 0.2, d * 2 + 1.1, 0, y2, z, white); S.box(1.7, 0.1, 0.16, 0, y2 + 0.95, z - 0.4, white); S.pipe([0, y2, z - 0.4], [0, y2 + 1.0, z - 0.4], 0.07, grey, 5); S.pipe([0, y2, z - 1.7], [0, y2 + 3.4, z - 1.7], 0.06, white, 5); S.glow(1, () => S.pad(0.24, 0.24, 0.24, 0, y2 + 3.4, z - 1.7, lin(0xfff3d6), 1, 4));
    for (const sd of [-1, 1]) { S.pipe([sd * 1.5, y2 + 0.1, z + 1.9], [sd * 1.5, y2 + 0.5, z + 1.9], 0.06, grey, 4); S.pad(0.5, 0.5, 0.6, sd * 1.5, y2 + 0.7, z + 1.9, dim(grey, 0.7), 0.8, near ? 5 : 2); S.glow(1, () => S.box(0.2, 0.26, 0.4, sd * 2.75, y1 - 0.7, z + 1.4, sd > 0 ? [0.9, 0.02, 0.01] : [0.01, 0.65, 0.1])); } } // port red is on +x when the bow is +z
  for (const sd of [-1, 1]) { S.pipe([sd * 2.1, up + 5.1, mid - 3.4], [sd * 2.1, up + 8.4, mid - 3.6], 0.42, black, near ? 10 : 5); S.pipe([sd * 2.1, up + 7.5, mid - 3.55], [sd * 2.1, up + 7.9, mid - 3.57], 0.45, red, near ? 10 : 5); }
  if (!near) return;
  const rail = (w, z0, z1, y) => { for (const h of [0.5, 1.0]) for (const sd of [-1, 1]) S.pipe([sd * w, y + h, z0], [sd * w, y + h, z1], 0.028, white, 3); for (const h of [0.5, 1.0]) S.pipe([-w, y + h, z0], [w, y + h, z0], 0.028, white, 3); for (const sd of [-1, 1]) for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 7) S.pipe([sd * w, y, z], [sd * w, y + 1, z], 0.03, white, 3); };
  rail(4.45, z0 + 0.3, z1 - 1.4, up); rail(3.9, mid - 7.7, mid + 6.3, up + 2.6); rail(3.4, mid - 4.6, mid + 5.4, up + 5.15);
  for (let i = 0; i < 9; i++) S.box(0.9, 0.07, 0.3, 4.05, up + 0.28 + i * 0.28, mid - 5.6 + i * 0.32, grey); // the stair
  for (const zz of [z0 + 2, mid, z1 - 2.6]) for (const sd of [-1, 1]) S.pad(0.26, 0.8, 0.8, sd * 4.66, 0.85, zz, dim(black, 0.8), 0.9, 6); // tyres
  for (const sd of [-1, 1]) S.pad(0.14, 0.7, 0.7, sd * 3.76, up + 1.5, mid + 6.1, lin(0xc9501e), 1, 6); S.box(2.2, 1.1, 1.4, 0, up, z0 + 1.5, grey); S.box(3.4, 0.5, 1.4, -0.6, up + 5.2, mid - 1.9, lin(0xb9b6aa));
}

/** A whole tow, bow toward +z, its middle at 0. */
export function buildTow(k = 0, near = true) {
  const S = new Lit(), P = TOW.wide + TOW.gap, z = [TOW.bow - TOW.long / 2, TOW.bow - TOW.long * 1.5 - 0.2], loads = [['cover', 'cover', 'coal', 'cover', 'empty', 'cover'], ['coal', 'coal', 'cover', 'coal', 'cover', 'cover'], ['empty', 'cover', 'cover', 'empty', 'cover', 'coal']][k % 3], tops = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) tops.push(barge(S, (c - 1) * P, z[r], { rake: r === 0, load: loads[r * 3 + c], k: r * 3 + c + k * 2, near }));
  towboat(S, near); if (!near) return S;
  // rigging: wires crossed over every joint, tightened with ratchets, and the wires that hold the towboat to the barges
  const wire = lin(0x6d6a63), rope = (a, b) => S.pipe(a, b, 0.045, wire, 4), top = (r, c) => tops[r * 3 + c] + 0.3, X = (c, sd) => (c - 1) * P + sd * 3.3, aft0 = z[0] - TOW.long / 2 + 0.8, fwd1 = z[1] + TOW.long / 2 - 1.0;
  for (let c = 0; c < 3; c++) { rope([X(c, -1), top(0, c), aft0], [X(c, 1), top(1, c), fwd1]); rope([X(c, 1), top(0, c), aft0], [X(c, -1), top(1, c), fwd1]); }
  for (let c = 0; c < 2; c++) for (const [r, zz] of [[0, z[0] + TOW.long / 2 - 1], [0, aft0], [1, fwd1], [1, z[1] - TOW.long / 2 + 0.8]]) { const a = [X(c, 1), top(r, c), zz], b = [X(c + 1, -1), top(r, c + 1), zz + (zz > z[r] ? -2.4 : 1.1)]; rope(a, b); S.pipe(a.map((v, i) => mix(v, b[i], 0.35)), a.map((v, i) => mix(v, b[i], 0.65)), 0.1, lin(0x9a4a22), 5); }
  for (const sd of [-1, 1]) for (const zz of [z[1] - TOW.long / 2 + 0.8, z[1] - TOW.long / 2 + 1.9]) rope([sd * 4.2, 2.1, -47.5 - (zz % 1)], [sd * (P + 3.3 * (zz % 2 ? 1 : -1)), top(1, sd > 0 ? 2 : 0), zz]);
  for (const x of [-P, P]) S.glow(1, () => S.pad(0.26, 0.3, 0.26, x, tops[x < 0 ? 0 : 2] + 0.9, TOW.bow - 0.7, x > 0 ? [0.9, 0.02, 0.01] : [0.01, 0.65, 0.1], 1, 4)); // side lights on the lead barges
  S.glow(1, () => S.pad(0.3, 0.3, 0.3, 0, tops[1] + 0.9, TOW.bow - 0.7, lin(0xffb020), 1, 4)); return S;
}

/** A drift log: a bent, tapering trunk with a torn root ball, stubs of limbs, bleached on top and black with wet underneath. */
export function buildLog(small = false) {
  const S = new Lit(), n = small ? 6 : 16, sides = small ? 7 : 14, bend = (t) => [Math.sin(t * 3.1 + 0.4) * 0.14, Math.sin(t * 2.3) * 0.08], R = (t) => mix(0.5, 0.27, t ** 0.8), rings = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, [by, bz] = [bend(t)[1], bend(t)[0]]; return Array.from({ length: sides + 1 }, (_, j) => { const a = j / sides * Math.PI * 2, r = R(t) * (0.86 + hash(j % sides, 2) * 0.2 + hash(j % sides, i) * 0.06); return [mix(-LOG / 2 + 0.35, LOG / 2, t), by + Math.sin(a) * r, bz + Math.cos(a) * r]; }); });
  const bark = (y, q) => { const w = Math.max(0, Math.min(1, (y + 0.05) / 0.32)); return [mix(0.024, 0.15, w) * q, mix(0.016, 0.102, w) * q, mix(0.010, 0.06, w) * q]; };
  S.sheet(rings, (i, j) => bark(rings[i][j][1], 0.62 + hash(5, j) * 0.6 + hash(i * 3, j) * 0.18));
  const end = rings[n]; for (let j = 0; j < sides; j++) S.tri([LOG / 2 + 0.02, bend(1)[1], bend(1)[0]], end[j + 1], end[j], lin(0xa08058));
  for (const [t, a, l, r] of [[0.42, 0.9, 1.15, 0.12], [0.6, 2.5, 0.75, 0.1], [0.8, 1.4, 1.35, 0.085]].slice(0, small ? 2 : 3)) { const x = mix(-LOG / 2, LOG / 2, t), b = [x, Math.sin(a) * 0.2, Math.cos(a) * 0.2], e = [x + l * 0.55, Math.sin(a) * l, Math.cos(a) * l]; S.pipe(b, e, r, bark(0.3, 0.9), 5); if (!small) S.pipe(e.map((v, i) => mix(b[i], v, 0.7)), [e[0] + 0.45, e[1] + 0.02, e[2] - 0.4], r * 0.5, bark(0.3, 1), 4); }
  // the root ball: roots leave the flared butt, thin out and curl back over the trunk
  const roots = small ? 7 : 15; S.pad(0.7, 0.62, 0.62, -LOG / 2 + 0.6, 0, 0, bark(0.1, 0.55), 0.9, small ? 3 : 5);
  for (let i = 0; i < roots; i++) { const a = i / roots * Math.PI * 2 + hash(i, 3) * 0.7, l = 0.7 + hash(i, 4) * 0.7, r = 0.07 + hash(i, 6) * 0.07, at = (d, x) => [-LOG / 2 + x, Math.sin(a + d * 0.25) * d, Math.cos(a + d * 0.25) * d], b = at(0.24, 0.75), m = at(l * 0.55, 0.3 + hash(i, 5) * 0.2), e = at(l, 0.15 + hash(i, 7) * 0.75);
    S.pipe(b, m, r, bark(m[1], 0.7), small ? 3 : 5); S.pipe(m, e, r * 0.55, bark(e[1], 0.85), small ? 3 : 4); }
  return S;
}

/** Hides the plain tows and logs and draws these in the same places. Everything is made here, once. */
export function createTraffic({ THREE, tows, logs, small, uTile, uNight }) {
  const root = new THREE.Group(), steel = weathered(THREE, uTile, uNight, 0.55), wood = weathered(THREE, uTile, uNight, 0.7), kinds = small ? 1 : 3, near = Array.from({ length: kinds }, (_, k) => buildTow(k, true).mesh(THREE, steel, 'river-tow')), far = buildTow(0, false).mesh(THREE, steel, 'river-tow-far'), reach = small ? 150 : 620;
  root.name = 'river-traffic'; const sets = tows.map((t, i) => { const a = new THREE.Mesh(near[i % kinds].geometry, steel), b = new THREE.Mesh(far.geometry, steel); a.name = 'river-tow'; b.name = 'river-tow-far'; a.castShadow = a.receiveShadow = !small; a.visible = b.visible = false; return { t, a, b }; });
  const S = buildLog(small), one = S.mesh(THREE, wood, 'river-log'), most = 40, pile = new THREE.InstancedMesh(one.geometry, wood, most); pile.name = 'river-logs'; pile.frustumCulled = false; pile.castShadow = !small; pile.count = 0; root.add(pile);
  const m4 = new THREE.Matrix4();
  return { root, triangles: { tow: near[0].geometry.attributes.position.count / 3, towFar: far.geometry.attributes.position.count / 3, log: S.triangles },
    /** Swap the old pictures for these: cannot fail. */
    hang(scene) { scene.add(root); for (const { t, a, b } of sets) { for (const c of t.m.children) c.visible = false; t.m.add(a, b); } for (const l of logs) l.m.visible = false; },
    nearest: null,
    update(camera) {
      const cx = camera.position.x, cz = camera.position.z; let best = null, bd = 900 * 900; for (const { t, a, b } of sets) { const d = (t.m.position.x - cx) ** 2 + (t.m.position.z - cz) ** 2; a.visible = d < reach * reach; b.visible = !a.visible && d < 9000 * 9000; if (d < bd) { bd = d; best = t; } } this.nearest = best;
      let n = 0; for (const l of logs) { const p = l.m.position, d = (p.x - cx) ** 2 + (p.z - cz) ** 2; if (d > 1800 * 1800 || n >= most) continue; l.m.updateMatrix(); m4.copy(l.m.matrix); m4.elements[13] -= 0.13; pile.setMatrixAt(n++, m4); } pile.count = n; pile.visible = n > 0; if (n) pile.instanceMatrix.needsUpdate = true; } };
}

/** The person at the wheel. sway: how far the body leans, turn: how far the head turns; the hands stay on the wheel. */
export function createCaptain({ THREE }) {
  const d = captain(), g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', d.position, 3], ['normal', d.normal, 3], ['color', d.color, 3], ['lean', d.lean, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, n)); g.setIndex(new THREE.BufferAttribute(d.index, 1));
  let hx = 0, hz = 0, n = 0; for (let i = 0; i < d.lean.length / 2; i++) if (d.lean[i * 2 + 1] > 0.9) { hx += d.position[i * 3]; hz += d.position[i * 3 + 2]; n++; } hx /= n || 1; hz /= n || 1;
  const uPose = { value: new THREE.Vector3() }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.6 });
  m.onBeforeCompile = (o) => { o.uniforms.uPose = uPose; o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lean; uniform vec3 uPose;').replace('#include <begin_vertex>', `#include <begin_vertex>\n { float a = uPose.y * lean.y, c = cos(a), s = sin(a); vec2 h = vec2(${hx.toFixed(4)}, ${(hz - 0.03).toFixed(4)}), q = transformed.xz - h; transformed.xz = h + vec2(c * q.x + s * q.y, -s * q.x + c * q.y); transformed.x += uPose.x * lean.x; transformed.z += uPose.z * lean.x; }`); };
  const mesh = new THREE.Mesh(g, m); mesh.name = 'river-captain'; mesh.castShadow = true; mesh.receiveShadow = true;
  return { mesh, triangles: d.index.length / 3, update(rudder, v, t) { const k = Math.min(1, Math.abs(v) / 20); uPose.value.set(rudder * 0.05 * k + Math.sin(t * 0.9) * 0.006, rudder * 0.5 + Math.sin(t * 0.23) * 0.16 * Math.max(0, Math.sin(t * 0.11)), Math.sin(t * 2.1) * 0.004 * k); } };
}
