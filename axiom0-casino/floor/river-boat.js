/**
 * RIVER RUN BOATS — the 42 ft centre console you drive and Howard's black one, built from numbers. No downloads.
 * Forward is +z. The hull is drawn to float where riverboat.js puts it: y = 0 here is 0.15 m above the river at rest, 0.55 m on plane.
 * Looks only: the game steers and collides with a point, not with this shape.
 */
import { WHEEL } from './river-helmsman.js';
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const HULL = Object.freeze({ aft: -6.2, bow: 6.95, sole: 0.55, keel: -0.62 });
/** The hull's shape at z: half-widths and heights of the top edge, the chine (the hard corner near the waterline) and the keel. */
export function station(z) {
  const t = clamp((z - HULL.aft) / (HULL.bow - HULL.aft)), a = Math.max(0, (t - 0.45) / 0.55), c = Math.max(0, (t - 0.32) / 0.68);
  return { sheerW: 0.03 + 1.83 * (1 - a ** 2.7) * mix(0.95, 1, Math.min(1, t * 3)), sheerY: 0.98 + 0.62 * t ** 2.1, chineW: 0.02 + 1.6 * (1 - c ** 2.1) * mix(0.96, 1, Math.min(1, t * 3)), chineY: -0.06 + 1.02 * Math.max(0, (t - 0.42) / 0.58) ** 2.1, keelY: HULL.keel + 1.5 * Math.max(0, (t - 0.66) / 0.34) ** 2.1 };
}

/** Triangles with a colour at each corner, collected by material. */
export class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, col, na, nb, nc) { if (!na) { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m); if (l < 1e-9) return; na = nb = nc = m.map((v) => v / l); } this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); this.c.push(...col, ...col, ...col); }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  /** A smooth sheet of points[i][j]; both: seen from both sides. */
  sheet(P, col, flip = false) {
    const I = P.length, J = P[0].length, N = P.map((r) => r.map(() => [0, 0, 0]));
    for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) { const u = P[Math.min(I - 1, i + 1)][j].map((v, k) => v - P[Math.max(0, i - 1)][j][k]), w = P[i][Math.min(J - 1, j + 1)].map((v, k) => v - P[i][Math.max(0, j - 1)][k]), s = flip ? -1 : 1, m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m) || 1; N[i][j] = m.map((v) => v / l * s); }
    const C = typeof col === 'function' ? col : () => col;
    for (let i = 0; i + 1 < I; i++) for (let j = 0; j + 1 < J; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = q.map(([a, b]) => P[a][b]), n = q.map(([a, b]) => N[a][b]), k = C(i, j); for (const t of flip ? [[0, 2, 1], [0, 3, 2]] : [[0, 1, 2], [0, 2, 3]]) this.tri(v[t[0]], v[t[1]], v[t[2]], k, n[t[0]], n[t[1]], n[t[2]]); }
  }
  /** A box; top: how much narrower/shorter the top is, tilt: how far the top leans forward. */
  box(w, h, d, x, y, z, col, { topW = 1, topD = 1, tilt = 0 } = {}) {
    const P = (u, v, s) => [x + u * w / 2 * (v ? topW : 1), y + (v ? h : 0), z + s * d / 2 * (v ? topD : 1) + (v ? tilt : 0)], q = (a, b, c, e) => this.quad(P(...a), P(...b), P(...c), P(...e), col);
    q([-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]); q([1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]); q([1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]); q([-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]); q([-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]); q([-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]);
  }
  /** A box with soft corners: round 1 is an egg, small values are nearly square. */
  pad(w, h, d, x, y, z, col, round = 0.35, seg = 12, bend = null) {
    const pw = (v) => Math.sign(v) * Math.abs(v) ** round, P = []; for (let i = 0; i <= seg; i++) { const a = -Math.PI / 2 + i / seg * Math.PI, r = []; for (let j = 0; j <= seg * 2; j++) { const b = j / seg * Math.PI, q = [pw(Math.cos(a)) * pw(Math.cos(b)) * w / 2, pw(Math.sin(a)) * h / 2, pw(Math.cos(a)) * pw(Math.sin(b)) * d / 2]; if (bend) bend(q); r.push([x + q[0], y + q[1], z + q[2]]); } P.push(r); } this.sheet(P, col);
  }
  pipe(a, b, r, col, sides = 7) {
    const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1, w = d.map((v) => v / l), h = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], u0 = X(h, w), ul = Math.hypot(...u0), u = u0.map((v) => v / ul), v = X(w, u), P = [[], []];
    for (let i = 0; i <= sides; i++) { const t = i / sides * Math.PI * 2, n = u.map((q, k) => q * Math.cos(t) + v[k] * Math.sin(t)); P[0].push(n.map((q, k) => a[k] + q * r)); P[1].push(n.map((q, k) => b[k] + q * r)); } this.sheet(P, col, true);
  }
}
export const lin = (hex) => [16, 8, 0].map((s) => { const v = (hex >> s & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });

function hull(S, C, seg) {
  const { gloss, matte } = S, zs = Array.from({ length: seg + 1 }, (_, i) => mix(HULL.aft, HULL.bow, 1 - (1 - i / seg) ** 1.25)), st = zs.map(station);
  for (const sd of [-1, 1]) {
    const flip = sd < 0, at = (i, w, y) => [sd * w, y, zs[i]];
    gloss.sheet(st.map((s, i) => Array.from({ length: 7 }, (_, j) => { const f = j / 6, w = mix(s.chineW, s.sheerW, f ** 0.72 * 0.94 + f * 0.06), y = mix(s.chineY, s.sheerY, f); return at(i, w, y); })), (i, j) => j === 0 ? C.stripe : j === 5 ? C.trim : C.side, !flip);
    gloss.sheet(st.map((s, i) => [at(i, 0, s.keelY), at(i, s.chineW * 0.45, mix(s.keelY, s.chineY, 0.42)), at(i, s.chineW * 0.9, mix(s.keelY, s.chineY, 0.9))]), C.bottom, !flip); gloss.sheet(st.map((s, i) => [at(i, s.chineW * 0.9, mix(s.keelY, s.chineY, 0.9)), at(i, s.chineW, s.chineY - 0.02), at(i, s.chineW, s.chineY)]), C.stripe, !flip);
    const inW = (s) => Math.max(0.01, s.sheerW - 0.26); gloss.sheet(st.map((s, i) => [at(i, s.sheerW, s.sheerY), at(i, s.sheerW - Math.min(0.05, s.sheerW * 0.3), s.sheerY + 0.05), at(i, inW(s), s.sheerY + 0.055)]), C.deck, !flip);
    matte.sheet(st.map((s, i) => [at(i, inW(s), s.sheerY + 0.055), at(i, Math.max(0.005, inW(s) - 0.05), Math.min(s.sheerY, HULL.sole))]), C.liner, !flip);
    matte.sheet(st.map((s, i) => [at(i, Math.max(0.005, inW(s) - 0.05), HULL.sole), at(i, 0, HULL.sole)]), C.sole, !flip);
  }
  const s = st[0], z = zs[0], w = s.sheerW, rim = Array.from({ length: 7 }, (_, j) => { const f = j / 6; return [mix(s.chineW, w, f ** 0.72 * 0.94 + f * 0.06), mix(s.chineY, s.sheerY, f)]; });
  for (let j = 0; j < 6; j++) gloss.quad([-rim[j][0], rim[j][1], z], [-rim[j + 1][0], rim[j + 1][1], z], [rim[j + 1][0], rim[j + 1][1], z], [rim[j][0], rim[j][1], z], C.side); gloss.tri([0, s.keelY, z], [-s.chineW, s.chineY, z], [s.chineW, s.chineY, z], C.bottom);
  gloss.box(w * 2 - 0.1, s.sheerY - HULL.sole + 0.05, 0.42, 0, HULL.sole, z + 0.22, C.deck);
}
function outboard(S, C, x) {
  const { gloss, matte, metal } = S, z = HULL.aft - 0.62; // cowling, leg, cavitation plate, gearcase and propeller
  gloss.pad(0.66, 0.86, 1.02, x, 1.34, z, C.cowl, 0.55, 12, (q) => { const t = q[1] / 0.86 + 0.5; q[0] *= 0.86 + 0.14 * t; q[2] = q[2] * (0.84 + 0.16 * t) - t * 0.1; }); gloss.pad(0.675, 0.07, 1.0, x, 1.16, z - 0.03, C.accent, 0.5, 8);
  matte.box(0.34, 0.9, 0.56, x, 0.1, z + 0.02, C.leg, { topW: 1.5, topD: 1.25 }); matte.box(0.44, 0.5, 0.36, x, 0.5, z + 0.48, C.leg); matte.box(0.15, 0.85, 0.42, x, -0.72, z - 0.06, C.leg, { topW: 1.4, topD: 1.2 }); matte.box(0.36, 0.035, 0.8, x, -0.1, z - 0.12, C.leg);
  matte.pad(0.2, 0.2, 0.84, x, -0.66, z - 0.1, C.leg, 1, 8); matte.box(0.05, 0.3, 0.3, x, -1.0, z - 0.1, C.leg); for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, e = [x + Math.cos(a) * 0.2, -0.66 + Math.sin(a) * 0.2, z - 0.56]; metal.tri([x, -0.66, z - 0.52], [e[0] - Math.sin(a) * 0.1, e[1] + Math.cos(a) * 0.1, e[2] + 0.05], [e[0] + Math.sin(a) * 0.1, e[1] - Math.cos(a) * 0.1, e[2] - 0.05], C.steel); }
}

/** small: fewer triangles for phones. Returns a group of at most five meshes and the wheel (userData.wheel; turn it about z). */
export function buildRiverBoat({ THREE, small = false, howard = false }) {
  const S = { gloss: new Shape(), matte: new Shape(), metal: new Shape(), glass: new Shape(), lamp: new Shape() }, helm = new Shape(), w = lin(0xf1f1ec);
  const C = howard ? { side: lin(0x08080a), stripe: lin(0x5a0b0b), trim: lin(0x17171a), bottom: lin(0x050506), deck: lin(0x121214), liner: lin(0x0b0b0d), sole: lin(0x19191c), cowl: lin(0x0a0a0c), accent: lin(0x7a1010), leg: lin(0x0a0a0b), steel: lin(0x55555a), seat: lin(0x3a0a0c), dark: lin(0x060607), roof: lin(0x0c0c0e) }
    : { side: lin(0x12305c), stripe: w, trim: lin(0xc9a04e), bottom: lin(0x2c3036), deck: w, liner: lin(0xdfe0dc), sole: lin(0xb9b6ac), cowl: lin(0xe9eaea), accent: lin(0x12305c), leg: lin(0xb9bdc2), steel: lin(0xd2d6da), seat: lin(0x9a6a43), dark: lin(0x14171c), roof: w };
  hull(S, C, small ? 16 : 30); for (const x of [-0.46, 0.46]) outboard(S, C, x);
  const { gloss, matte, metal, glass, lamp } = S, D = HULL.sole;
  // the helm: console, dash with two screens, wheel, throttles, windshield
  gloss.box(1.3, 1.22, 1.25, 0, D, 1.5, C.deck, { topW: 0.92, topD: 0.8, tilt: 0.08 }); gloss.pad(1.24, 0.22, 0.75, 0, D + 1.24, 1.52, C.dark, 0.4, 8); matte.box(1.12, 0.44, 0.05, 0, D + 0.98, 1.0, C.dark, { tilt: 0.16 });
  for (const x of [-0.24, 0.24]) lamp.quad([x + 0.2, D + 1.05, 0.985], [x - 0.2, D + 1.05, 0.985], [x - 0.2, D + 1.35, 1.095], [x + 0.2, D + 1.35, 1.095], howard ? lin(0x4a0808) : lin(0x174f63));
  { const R = 0.2, n = small ? 20 : 32, m = small ? 6 : 9, q = (i, r = R) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }; helm.sheet(Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => { const b = j / m * Math.PI * 2, p = q(i, R + Math.cos(b) * 0.014); p[2] = Math.sin(b) * 0.014; return p; })), C.steel); helm.pad(0.075, 0.075, 0.03, 0, 0, 0, C.dark, 1, 8); for (const a of [90, 210, 330]) helm.pipe([0, 0, 0], q(a / 360 * n), 0.011, C.steel, 4); metal.pipe([0, D + 0.98, 0.84], [0, D + 0.98, 1.05], 0.03, C.steel, 6); } // the wheel is its own part, round its own hub, so that it can turn
  if (howard) matte.box(0.78, 0.1, 0.62, 0, D, 0.47, C.trim, { topW: 0.97, topD: 0.96 }); // a step at the wheel
  for (const x of [0.42, 0.5]) metal.pipe([x, D + 1.0, 0.98], [x, D + 1.2, 0.88], 0.016, C.steel, 5);
  { const P = [], n = 8; for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * 2, x = a * 0.6, z = 2.02 - a * a * 0.34; P.push([[x, D + 1.28, z], [x * 0.96, D + 1.86, z - 0.24]]); } glass.sheet(P, lin(0x9fb6c0)); for (let i = 0; i < n; i++) metal.pipe(P[i][1], P[i + 1][1], 0.012, C.steel, 4); }
  // leaning post, bow lounge, stern seat, hatches, cleats, bow rail
  gloss.box(1.2, 0.78, 0.5, 0, D, -0.62, C.deck, { topW: 0.95 }); gloss.pad(1.24, 0.17, 0.52, 0, D + 0.84, -0.6, C.seat, 0.35, 8); gloss.pad(1.24, 0.46, 0.13, 0, D + 1.12, -0.88, C.seat, 0.35, 8);
  gloss.pad(1.12, 0.42, 0.62, 0, D + 0.2, 2.5, C.seat, 0.3, 8); for (const sd of [-1, 1]) { const a = [4.1, 5.0].map((z) => station(z)); gloss.pad(0.44, 0.4, 1.9, sd * (a[0].sheerW - 0.55), D + 0.2, 3.95, C.seat, 0.3, 8); } gloss.pad(1.5, 0.36, 0.5, 0, D + 0.26, -5.5, C.seat, 0.3, 8);
  matte.box(0.8, 0.012, 0.8, 0, D, -2.6, C.liner); matte.box(0.8, 0.012, 0.8, 0, D, -3.8, C.liner); { const s = station(5.2); gloss.sheet([[[-s.sheerW + 0.25, s.sheerY + 0.03, 5.2], [0, s.sheerY + 0.08, 5.2], [s.sheerW - 0.25, s.sheerY + 0.03, 5.2]], [[-0.05, 1.62, 6.7], [0, 1.63, 6.7], [0.05, 1.62, 6.7]]], C.deck, true); }
  for (const sd of [-1, 1]) { for (const z of [-5.4, 0.4, 4.9]) { const s = station(z); metal.pipe([sd * (s.sheerW - 0.13), s.sheerY + 0.1, z - 0.13], [sd * (s.sheerW - 0.13), s.sheerY + 0.1, z + 0.13], 0.02, C.steel, 5); } let last = null; for (let z = 2.4; z < 6.6; z += 0.8) { const s = station(z), p = [sd * (s.sheerW - 0.1), s.sheerY + 0.28, z]; metal.pipe([p[0], s.sheerY + 0.04, z], p, 0.013, C.steel, 4); if (last) metal.pipe(last, p, 0.015, C.steel, 5); last = p; } }
  // T-top: four raked legs, hoops, a curved roof with a dark underside, rod holders, radar, antennas
  const T = D + 2.62, leg = [[-0.62, -0.55, -0.95, -0.95], [-0.68, 2.0, -0.95, 1.85]]; for (const sd of [-1, 1]) { for (const [x0, z0, x1, z1] of leg) metal.pipe([sd * x0, D, z0], [sd * x1, T, z1], 0.034, C.steel); metal.pipe([sd * 0.95, T, -1.5], [sd * 0.95, T, 2.3], 0.03, C.steel); metal.pipe([sd * 0.65, D + 0.9, -0.68], [sd * 0.75, D + 0.9, 2.0], 0.02, C.steel, 5); } for (const z of [-0.95, 1.85]) metal.pipe([-0.95, T, z], [0.95, T, z], 0.03, C.steel);
  for (const [y, col, flip] of [[T + 0.12, C.roof, false], [T - 0.05, howard ? C.dark : lin(0x6a6f7c), true]]) gloss.sheet(Array.from({ length: 7 }, (_, i) => Array.from({ length: 7 }, (_, j) => { const u = i / 3 - 1, v = j / 3 - 1; return [u * 1.22, y - 0.09 * u * u - 0.05 * v * v, 0.42 + v * 2.1]; })), col, !flip);
  gloss.pad(2.46, 0.1, 4.22, 0, T + 0.03, 0.42, C.roof, 0.18, 8, (q) => { q[1] -= 0.09 * (q[0] / 1.22) ** 2 + 0.05 * (q[2] / 2.1) ** 2; });
  gloss.pad(0.62, 0.22, 0.62, 0, T + 0.24, 0.7, C.deck, 0.7, 10); for (const sd of [-1, 1]) metal.pipe([sd * 0.9, T + 0.05, -1.4], [sd * 1.0, T + 2.3, -2.0], 0.012, C.deck, 4); for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) metal.pipe([x, T, -1.7], [x, T + 0.34, -1.9], 0.026, C.steel, 5);
  // running lights: port red, starboard green, white all round. Port is +x when forward is +z.
  { const s = station(6.0); lamp.pad(0.07, 0.07, 0.12, s.sheerW - 0.02, s.sheerY + 0.1, 6.0, howard ? [1.6, 0.05, 0.03] : [1.6, 0.05, 0.03], 1, 6); lamp.pad(0.07, 0.07, 0.12, -s.sheerW + 0.02, s.sheerY + 0.1, 6.0, howard ? [1.6, 0.05, 0.03] : [0.03, 1.3, 0.2], 1, 6); lamp.pad(0.08, 0.1, 0.08, 0, T + 0.46, 0.7, howard ? [1.8, 0.06, 0.03] : [1.5, 1.45, 1.3], 1, 6); }
  const g = new THREE.Group(), mats = { gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0 }), matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.9 }), glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), lamp: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  let triangles = 0; for (const [k, s] of Object.entries(S)) { const geo = new THREE.BufferGeometry(); for (const [n, a] of [['position', s.p], ['normal', s.n], ['color', s.c]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Mesh(geo, mats[k]); m.name = `river-boat-${k}`; m.castShadow = k !== 'glass' && k !== 'lamp'; m.receiveShadow = k !== 'lamp'; g.add(m); triangles += s.p.length / 9; }
  const wheel = new THREE.Mesh(new THREE.BufferGeometry(), mats.metal); for (const [n, a] of [['position', helm.p], ['normal', helm.n], ['color', helm.c]]) wheel.geometry.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); triangles += helm.p.length / 9; wheel.name = 'river-boat-wheel'; wheel.castShadow = wheel.receiveShadow = true;
  const slant = new THREE.Group(); slant.position.set(0, D + WHEEL.y, WHEEL.z); slant.rotation.x = Math.atan2(WHEEL.up[2], WHEEL.up[1]); slant.add(wheel); g.add(slant); g.userData.wheel = wheel;
  g.userData.triangles = triangles; return g;
}

/**
 * "THE LEDGER", Howard's own lettering (red Georgia on black, as it always was), big enough to read: along both sides of the hull, on a board across the
 * back of the T-top, above the engines, and on one facing forward. One mesh. Measured in the boat's own metres.
 */
export function ledgerName({ THREE, small = false }) {
  const w = small ? 512 : 1024, h = w / 4, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#c21'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [y, size] of [[h * 0.255, 0.4], [h * 0.755, 0.44]]) { g.font = `bold ${h * size}px Georgia, "Times New Roman", serif`; const k = Math.min(1.5, w * 0.94 / g.measureText('THE LEDGER').width); g.save(); g.translate(w / 2, y); g.scale(k, 1); g.fillText('THE LEDGER', 0, 0); g.restore(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = small ? 2 : 8;
  const p = [], uv = [], idx = [], quad = (P, v0, v1) => { const n = P.length, o = p.length / 3; P.forEach(([a, b], i) => { p.push(...a, ...b); uv.push(i / (n - 1), v0, i / (n - 1), v1); if (i) { const k = o + i * 2; idx.push(k - 2, k, k - 1, k, k + 1, k - 1); } }); };
  const side = (z, f, sd) => { const s = station(z); return [sd * (mix(s.chineW, s.sheerW, f ** 0.72 * 0.94 + f * 0.06) + 0.025), mix(s.chineY, s.sheerY, f), z]; }; // follows the hull, just off it
  for (const sd of [-1, 1]) quad(Array.from({ length: 9 }, (_, i) => { const z = sd > 0 ? mix(1.9, -4.9, i / 8) : mix(-4.9, 1.9, i / 8); return [side(z, 0.2, sd), side(z, 0.93, sd)]; }), 0, 0.5);
  const top = HULL.sole + 2.74, W = 1.5, H = 0.72; quad([[[W, top, -1.78], [W, top + H, -1.72]], [[-W, top, -1.78], [-W, top + H, -1.72]]].slice(), 0.5, 1); quad([[[-W, top, -1.66], [-W, top + H, -1.7]], [[W, top, -1.66], [W, top + H, -1.7]]], 0.5, 1);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5 })); m.name = 'river-ledger'; return m;
}
