/**
 * I-70 TOWN BUILDINGS — original Missouri roadside buildings for the stops: brick storefront rows and old brick lofts in Kansas City
 * and St. Louis, gas stations, motels, diners, metal warehouses, and grain elevators at the rural exits.
 * Everything is made here: geometry from numbers, one texture sheet painted on a canvas, every business name invented. No downloads.
 * Presentation only: no drive state, no page randomness (each plot has its own fixed seed). Each town is one mesh and one draw call,
 * in a light version for every machine and a detailed one the road kit switches on for the nearest towns.
 * The first half is plain numbers (no three.js, no page), so the tests can build every town and measure it.
 */
export const NAMES = Object.freeze({
  shop: ['HONEYLOCUST HARDWARE', 'PAWPAW & SON SHOES', 'TIN LIZARD ANTIQUES', 'REDBUD DRUGS', 'SPARROWHAWK BOOKS', 'OLD CROWBAR PAWN', 'CORNFLOWER FABRICS', 'BLUE CICADA COFFEE', 'LOOSE MOOSE TOYS', 'MISS OPAL\'S HAIR', 'FENCEPOST BARBER', 'DOC WRENCHLEY PARTS'],
  gas: ['ZIPPERJACK', 'HOOT OWL FUEL', 'PRAIRIE PUMP'],
  motel: ['SLEEPY MULE MOTEL', 'WHIPPOORWILL MOTEL', 'MOONLIT CATFISH MOTEL'],
  diner: ['DOTTIE MAE\'S DINER', 'THE GREASY SPOKE', 'BISCUIT TRACK DINER', 'GATE CITY BAR-B-Q', 'BLACK CASTLE', 'HOLE TRUTH DONUTS'], // the last three are the game's own stops
  ware: ['MUDCAT FREIGHT', 'TALLGRASS PALLET CO.', 'OXBOW GASKET & BELT'],
  elev: ['BLUESTEM GRAIN', 'MEADOWLARK FEED', 'THREE CROWS GRAIN'],
  loft: ['MULE KICK COFFEE', 'GOLDEN PAWPAW FLOUR', 'TEN PENNY NAILS'],
});
const HOME_DINER = { kc: 3, stl: 4, como: 5 };

/* ---- the texture sheet: name -> [pixels wide, high, metres wide, high, opening [u0, v0, u1, v1] from the bottom left, depth] */
const SHEET = 2048, PAD = 8, SPEC = {
  brick: [256, 256, 4, 4], tan: [256, 256, 4, 4], rib: [128, 128, 4, 4], stucco: [128, 128, 4, 4], lap: [128, 128, 3, 3], shingle: [192, 192, 4, 4], roof: [128, 128, 6, 6],
  lot: [256, 256, 9, 9], pool: [256, 192, 16, 10], walk: [128, 128, 4, 4], gravel: [192, 192, 7, 7], concrete: [192, 192, 5, 5], bin: [128, 128, 3, 3], steel: [128, 128, 3, 3], stall: [128, 256, 2.75, 5.5], plain: [16, 16, 1, 1], glow: [16, 16, 1, 1],
  shopA: [320, 208, 6, 3.6, [0.06, 0.13, 0.94, 0.9], 0.35], shopB: [320, 208, 6, 3.6, [0.06, 0.13, 0.94, 0.9], 0.35], shopC: [320, 208, 6, 3.6, [0.06, 0.13, 0.94, 0.9], 0.35],
  upBrick: [128, 192, 2.4, 3.6, [0.22, 0.2, 0.78, 0.8], 0.16], upBrickLit: [128, 192, 2.4, 3.6, [0.22, 0.2, 0.78, 0.8], 0.16], upTan: [128, 192, 2.4, 3.6, [0.22, 0.2, 0.78, 0.8], 0.16], upTanLit: [128, 192, 2.4, 3.6, [0.22, 0.2, 0.78, 0.8], 0.16],
  sash: [224, 192, 4.4, 3.8, [0.1, 0.18, 0.9, 0.86], 0.22], sashLit: [224, 192, 4.4, 3.8, [0.1, 0.18, 0.9, 0.86], 0.22],
  room: [224, 152, 4.2, 2.85], roomLit: [224, 152, 4.2, 2.85], office: [224, 152, 4.2, 2.85],
  dine: [192, 176, 3, 2.9, [0.05, 0.36, 0.95, 0.88], 0.1], dineDoor: [128, 176, 2, 2.9], mart: [256, 192, 5, 3.7, [0.04, 0.1, 0.96, 0.88], 0.15], martDoor: [160, 192, 3.1, 3.7],
  dock: [192, 208, 3.6, 4], door: [64, 128, 1.1, 2.2], win: [96, 80, 1.5, 1.25], winLit: [96, 80, 1.5, 1.25],
  unit: [128, 96, 1.8, 1.3], fan: [96, 96, 1.5, 1.5], pump: [96, 176, 1, 1.85], ice: [128, 128, 1.8, 1.8], lights: [192, 96, 8, 4], stripes: [128, 64, 2, 1], price: [160, 256, 2.3, 3.7], ghost: [288, 192, 9, 6],
};
for (const [kind, list] of Object.entries(NAMES)) list.forEach((_, i) => { if (kind === 'motel') SPEC['motel' + i] = [240, 200, 3.4, 2.85]; else if (kind !== 'loft') SPEC[kind + i] = kind === 'elev' ? [320, 80, 8, 2] : [320, 52, 5.6, 0.9]; });
for (const i of [1, 2]) SPEC['ghost' + i] = SPEC.ghost;
SPEC.price1 = SPEC.price2 = SPEC.price;

/** Shelf packing, tallest first: where each tile sits on the sheet. */
export const ATLAS = (() => {
  const tiles = {}; let x = 0, y = 0, row = 0;
  for (const [name, [w, h, mw, mh, hole, deep]] of Object.entries(SPEC).sort((a, b) => b[1][1] - a[1][1] || (a[0] < b[0] ? -1 : 1))) {
    if (x + w + PAD * 2 > SHEET) { x = 0; y += row; row = 0; }
    tiles[name] = { x: x + PAD, y: y + PAD, w, h, mw, mh, hole, deep }; x += w + PAD * 2; row = Math.max(row, h + PAD * 2);
  }
  return { w: SHEET, h: Math.ceil((y + row) / 4) * 4, tiles };
})();

const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hex = (c) => [c >> 16, (c >> 8) & 255, c & 255].map((v) => (v / 255) ** 2.2), WHITE = 0xffffff;

/* ---- a small mesh writer. Plot frame: x along the front, left to right as seen from the road; y up; +z toward the road. */
function writer(detail) {
  const P = [], N = [], U = [], C = [], I = [], tints = new Map(); let put = (x, z) => [x, z], turn = (x, z) => [x, z];
  const tint = (c) => { if (!tints.has(c)) tints.set(c, hex(c)); return tints.get(c); };
  /** Corners bottom left, bottom right, top right, top left as seen from outside; uv = part of the tile, 0..1 from its bottom left. */
  function quad(p, tile, colour = WHITE, [u0, v0, u1, v1] = [0, 0, 1, 1], shade = null) {
    const t = ATLAS.tiles[tile], base = P.length / 3, [a, b, , d] = p, c = p[2], [r, g, bl] = tint(colour);
    let e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; if (Math.hypot(...f) < 1e-6) f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, [nx, nz] = turn(n[0] / l, n[2] / l), up = n[1] / l;
    const us = [u0, u1, u1, u0], vs = [v0, v0, v1, v1];
    p.forEach(([x, y, z], i) => {
      const [wx, wz] = put(x, z), k = shade ? shade[i] : Math.abs(up) > 0.5 ? (up < 0 ? 0.72 : 1) : 0.74 + 0.26 * Math.min(1, y / 2.6); // walls darken toward the ground
      P.push(wx, y, wz); N.push(nx, up, nz); U.push((t.x + us[i] * t.w) / ATLAS.w, 1 - (t.y + (1 - vs[i]) * t.h) / ATLAS.h); C.push(r * k, g * k, bl * k);
    });
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  /** A flat surface from corner o, `lu` metres along u and `lv` along v, covered in repeats of the tile. */
  function grid(o, u, v, lu, lv, tile, colour, scale = 1) {
    const t = ATLAS.tiles[tile], mw = t.mw * scale, mh = t.mh * scale, at = (a, b) => [0, 1, 2].map((i) => o[i] + u[i] * a + v[i] * b);
    for (let a = 0; a < lu - 1e-6; a += mw) for (let b = 0; b < lv - 1e-6; b += mh) { const a1 = Math.min(lu, a + mw), b1 = Math.min(lv, b + mh); quad([at(a, b), at(a1, b), at(a1, b1), at(a, b1)], tile, colour, [0, 0, (a1 - a) / mw, (b1 - b) / mh]); }
  }
  const run = ([ax, az], [bx, bz]) => { const l = Math.hypot(bx - ax, bz - az); return { l, d: [(bx - ax) / l, 0, (bz - az) / l] }; };
  const wall = (a, b, y0, y1, tile, colour, scale) => { const { l, d } = run(a, b); grid([a[0], y0, a[1]], d, [0, 1, 0], l, y1 - y0, tile, colour, scale); };
  const panel = (a, b, y0, y1, tile, colour, uv, shade) => quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], tile, colour, uv, shade);
  /** A whole painted bay. In the detailed version its opening really is set back into the wall. */
  function bay(a, b, y0, y1, tile, colour) {
    const { hole, deep } = ATLAS.tiles[tile]; if (!detail || !hole) return panel(a, b, y0, y1, tile, colour);
    const { l, d } = run(a, b), [u0, v0, u1, v1] = hole, h = y1 - y0, at = (u, v, back = 0) => [a[0] + d[0] * l * u + d[2] * back, y0 + h * v, a[1] + d[2] * l * u - d[0] * back];
    const cut = (p0, q0, p1, q1) => quad([at(p0, q0), at(p1, q0), at(p1, q1), at(p0, q1)], tile, colour, [p0, q0, p1, q1]);
    cut(0, 0, u0, 1); cut(u1, 0, 1, 1); cut(u0, 0, u1, v0); cut(u0, v1, u1, 1);
    quad([at(u0, v0, deep), at(u1, v0, deep), at(u1, v1, deep), at(u0, v1, deep)], tile, colour, hole);
    const rev = 0x8c8880, side = (p, q, back, k) => quad([p, q, [q[0], q[1], q[2]], p].map((c, i) => (i < 2 ? c : back[i - 2])), 'plain', rev, undefined, [k, k, k, k]);
    side(at(u0, v0), at(u0, v0, deep), [at(u0, v1, deep), at(u0, v1)], 0.6); side(at(u1, v0, deep), at(u1, v0), [at(u1, v1), at(u1, v1, deep)], 0.6);
    side(at(u0, v0), at(u1, v0), [at(u1, v0, deep), at(u0, v0, deep)], 0.95); side(at(u0, v1, deep), at(u1, v1, deep), [at(u1, v1), at(u0, v1)], 0.35);
  }
  const flat = (x0, z0, x1, z1, y, tile, colour, scale) => grid([x0, y, z1], [1, 0, 0], [0, 0, -1], x1 - x0, z1 - z0, tile, colour, scale);
  const under = (x0, z0, x1, z1, y, tile, colour) => grid([x0, y, z0], [1, 0, 0], [0, 0, 1], x1 - x0, z1 - z0, tile, colour);
  const spread = (x0, z0, x1, z1, y, tile, colour) => quad([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], tile, colour);
  /** Walls round a rectangle: front, right, back, left (skip with a string of those initials). */
  function shell(x0, z0, x1, z1, y0, y1, tile, colour, skip = '', scale) {
    if (!skip.includes('f')) wall([x0, z1], [x1, z1], y0, y1, tile, colour, scale); if (!skip.includes('r')) wall([x1, z1], [x1, z0], y0, y1, tile, colour, scale);
    if (!skip.includes('b')) wall([x1, z0], [x0, z0], y0, y1, tile, colour, scale); if (!skip.includes('l')) wall([x0, z0], [x0, z1], y0, y1, tile, colour, scale);
  }
  /** Plain tinted box, one quad a face. */
  function box(x0, y0, z0, x1, y1, z1, colour, tile = 'plain', bottom = y0 > 0.3) {
    panel([x0, z1], [x1, z1], y0, y1, tile, colour); panel([x1, z1], [x1, z0], y0, y1, tile, colour); panel([x1, z0], [x0, z0], y0, y1, tile, colour); panel([x0, z0], [x0, z1], y0, y1, tile, colour);
    spread(x0, z0, x1, z1, y1, 'plain', colour); if (bottom) quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], 'plain', colour);
  }
  /** Upright cylinder or cone, optionally only the arc from a0 to a1; `tall` metres of tile per repeat up the side. */
  function drum(x, z, r0, r1, y0, y1, n, tile, colour, cap = true, a0 = 0, a1 = Math.PI * 2, flip = false) {
    const t = ATLAS.tiles[tile], rows = Math.max(1, Math.round((y1 - y0) / t.mh / 1.6)), p = (a, r, y) => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, u = i % 2 ? 0.5 : 0;
      for (let k = 0; k < rows; k++) { const f = k / rows, g = (k + 1) / rows, ya = y0 + (y1 - y0) * f, yb = y0 + (y1 - y0) * g, ra = r0 + (r1 - r0) * f, rb = r0 + (r1 - r0) * g, s = (y) => 0.74 + 0.26 * Math.min(1, y / 4); quad([p(a, ra, ya), p(b, ra, ya), p(b, rb, yb), p(a, rb, yb)], tile, colour, [u, 0, u + 0.5, 1], r1 < r0 * 0.6 ? null : [s(ya), s(ya), s(yb), s(yb)]); }
      if (cap && r1 > 0.05) quad([[x, y1, z], p(a, r1, y1), p(b, r1, y1), [x, y1, z]], 'plain', colour, [0.2, 0.2, 0.8, 0.8]);
    }
  }
  return { quad, grid, wall, panel, bay, flat, under, spread, shell, box, drum, detail,
    plot(x, z) { put = (lx, lz) => [x + lz, z - lx]; turn = (lx, lz) => [lz, -lx]; },
    done: () => ({ position: P, normal: N, uv: U, color: C, index: I, triangles: I.length / 3 }) };
}

/* ---- shared fittings */
function roofUnit(b, x, y, z, w = 1.8) {
  const d = w * 0.7, h = w * 0.62; b.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, 0xc9ccc8, 'unit', false);
  if (b.detail) { b.spread(x - d * 0.42, z - d * 0.42, x + d * 0.42, z + d * 0.42, y + h + 0.03, 'fan'); b.box(x + w / 2, y + 0.1, z - 0.2, x + w / 2 + 0.7, y + 0.5, z + 0.2, 0x9a9e9c); }
}
function flatRoof(b, x0, z0, x1, z1, y, parapet, colour, tile, cap = 0xb9b3a6) { // the roof sits below its parapet
  const t = 0.3; b.flat(x0, z0, x1, z1, y, 'roof');
  b.wall([x1, z1 - t], [x0, z1 - t], y, y + parapet, tile, colour); b.wall([x0, z0 + t], [x1, z0 + t], y, y + parapet, tile, colour); // inner faces of the parapet
  b.wall([x1 - t, z0], [x1 - t, z1], y, y + parapet, tile, colour); b.wall([x0 + t, z1], [x0 + t, z0], y, y + parapet, tile, colour);
  for (const [ax, az, bx, bz] of [[x0, z1 - t, x1, z1], [x0, z0, x1, z0 + t], [x0, z0 + t, x0 + t, z1 - t], [x1 - t, z0 + t, x1, z1 - t]]) b.box(ax - 0.05, y + parapet - 0.02, az - (az === z0 ? 0.05 : 0), bx + 0.05, y + parapet + 0.12, bz + (bz === z1 ? 0.05 : 0), cap, 'plain', false);
}
const PAINT = [0x7f1d1d, 0x1f3b63, 0xd8d8d4, 0x2b2d30, 0x9aa0a6, 0x35543c, 0xc9b88a];
/** A parked car or pickup, nose toward -z: side outline swept across, dark glass, four wheels. */
function parked(b, x, z, R, dir = 1) {
  const paint = PAINT[Math.floor(R() * PAINT.length)], truck = R() < 0.4, W = 0.92, G = 0x1a222a;
  const low = [[-2.3, 0.35], [-2.3, 0.78], [-1.0, 0.98], [2.25, 1.0], [2.3, 0.4]], top = truck ? [[-0.9, 0.98], [-0.35, 1.72], [0.75, 1.74], [0.85, 1.0]] : [[-1.0, 0.98], [-0.2, 1.42], [1.15, 1.44], [1.9, 1.0]];
  const p = (sx, [l, y], w) => [x + sx * w * dir, y + 0.12, z + l * dir], strip = (pts, w0, w1, c, roofOnly) => { for (let i = 0; i + 1 < pts.length; i++) b.quad([p(1, pts[i], i ? w1 : w0), p(-1, pts[i], i ? w1 : w0), p(-1, pts[i + 1], i + 2 < pts.length ? w1 : w0), p(1, pts[i + 1], i + 2 < pts.length ? w1 : w0)], 'plain', roofOnly !== undefined && i !== roofOnly ? G : c); };
  strip(low, W, W, paint); strip(top, W, W * 0.8, paint, 1);
  for (const s of [1, -1]) {
    const face = (q, c, k) => b.quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], 'plain', c, undefined, [k, k, k, k]);
    face([p(s, low[4], W), p(s, low[0], W), p(s, low[1], W), p(s, low[3], W)], paint, 0.85); face([p(s, low[3], W), p(s, low[1], W), p(s, low[2], W), p(s, low[3], W)], paint, 0.9);
    face([p(s, top[3], W), p(s, top[0], W), p(s, top[1], W * 0.8), p(s, top[2], W * 0.8)], G, 1);
    for (const l of [-1.45, 1.4]) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = a + Math.PI / 3, q = (t) => p(s, [l + Math.cos(t) * 0.36, 0.26 + Math.sin(t) * 0.36], W + 0.03); b.quad(s > 0 ? [p(s, [l, 0.26], W + 0.03), q(c), q(a), p(s, [l, 0.26], W + 0.03)] : [p(s, [l, 0.26], W + 0.03), q(a), q(c), p(s, [l, 0.26], W + 0.03)], 'plain', 0x141414, undefined, [1.6, 1, 1, 1.6]); }
  }
  const lamp = (l, y, c) => { for (const s of [0.62, -0.62]) { const q = [[s - 0.2, y], [s + 0.2, y], [s + 0.2, y + 0.16], [s - 0.2, y + 0.16]].map(([a, h]) => [x + a * (l < 0 ? -1 : 1) * dir, h + 0.12, z + (l + Math.sign(l) * 0.02) * dir]); b.quad(q, 'plain', c); } };
  lamp(-2.3, 0.55, 0xe8e6da); lamp(2.32, 0.6, 0x8a1414);
}
function lampPost(b, x, z, h = 6) { b.box(x - 0.07, 0.1, z - 0.07, x + 0.07, h, z + 0.07, 0x5d6266); b.box(x - 0.14, h, z - 0.3, x + 0.14, h + 0.12, z + 0.9, 0x5d6266); b.under(x - 0.1, z + 0.2, x + 0.1, z + 0.8, h - 0.01, 'glow'); }
/** A pole sign square to the road, so drivers coming from either side read it. Faces are { tile, y0, y1 }; r = half its width. */
function pylon(b, x, z, r, y0, y1, colour, face, posts = [0]) {
  for (const o of posts) b.box(x - 0.13, 0.12, z + o - 0.13, x + 0.13, y0 + 0.1, z + o + 0.13, 0x6a6f73); b.box(x - 0.2, y0, z - r, x + 0.2, y1, z + r, colour);
  for (const s of [1, -1]) b.panel([x + s * 0.22, z + s * (r - 0.07)], [x + s * 0.22, z - s * (r - 0.07)], face.y0, face.y1, face.tile);
}
function slab(b, w, d, tile, colour, y = 0.12) { b.flat(-w / 2, -d / 2, w / 2, d / 2, y, tile, colour); b.shell(-w / 2, -d / 2, w / 2, d / 2, 0, y, 'plain', 0x8d8a82, '', 40); }
const pick = (R, list) => list[Math.floor(R() * list.length)];

/* ---- the buildings. (b writer, w and d plot size, R seeded numbers, o { city, name }, Q seeded numbers for the detailed version only, so both versions agree) */
const MAKE = {
  /** A block of shops built at different times: brick, painted brick or stucco, one to three storeys. */
  store(b, w, d, R, o, Q) {
    slab(b, w, d, 'walk'); const z1 = d / 2 - 3.2, z0 = -d / 2 + 0.6, half = w / 2 - 0.5, n = 4, cuts = [-half]; for (let i = 1; i < n; i++) cuts.push(-half + (2 * half * i) / n + (R() - 0.5) * 1.4); cuts.push(half);
    const first = Math.floor(R() * NAMES.shop.length); let last = 0;
    for (let i = 0; i < n; i++) {
      const x0 = cuts[i], x1 = cuts[i + 1], W = x1 - x0; let floors = o.city ? 2 + (R() < 0.35) : 1 + (R() < 0.5); if (floors === last && i % 2) floors = floors > 1 ? floors - 1 : 2; last = floors;
      const tan = R() < 0.4, painted = R() < (o.city ? 0.2 : 0.35), tile = tan ? 'tan' : 'brick', up = tan ? 'upTan' : 'upBrick', c = painted ? pick(R, [0xf0ead8, 0xcfe0dc, 0xe9d9c0]) : pick(R, [0xffffff, 0xf0dcd2, 0xd8c8c0]);
      const top = 4.75 + (floors - 1) * 3.6, h = top + (floors > 1 ? 0.6 : 0.95), trim = pick(R, [0xd9d2bf, 0x3c4a44, 0x6b2f27, 0x2d3f57]);
      b.wall([x0, z1], [x0 + 0.35, z1], 0.1, 3.7, tile, c); b.wall([x1 - 0.35, z1], [x1, z1], 0.1, 3.7, tile, c); b.bay([x0 + 0.35, z1], [x1 - 0.35, z1], 0.12, 3.7, pick(R, ['shopA', 'shopB', 'shopC']), WHITE);
      b.wall([x0, z1], [x1, z1], 3.7, 4.75, tile, c); const sw = Math.min(W - 0.7, 5.6), mid = (x0 + x1) / 2; b.box(mid - sw / 2 - 0.06, 3.78, z1, mid + sw / 2 + 0.06, 4.62, z1 + 0.12, trim); b.panel([mid - sw / 2, z1 + 0.14], [mid + sw / 2, z1 + 0.14], 3.82, 4.58, 'shop' + (first + i) % NAMES.shop.length);
      const bays = Math.max(2, Math.round(W / 2.4)); for (let f = 1; f < floors; f++) for (let k = 0; k < bays; k++) b.bay([x0 + (W * k) / bays, z1], [x0 + (W * (k + 1)) / bays, z1], 1.15 + f * 3.6, 4.75 + f * 3.6, up + (R() < 0.35 ? 'Lit' : ''), c);
      b.wall([x0, z1], [x1, z1], top, h, tile, c); const side = (x, a, e) => b.wall([x, a], [x, e], 0.1, h, tile, c); side(x1, z1, z0); side(x0, z0, z1); b.wall([x1, z0], [x0, z0], 0.1, h, tile, c);
      flatRoof(b, x0, z0, x1, z1, h - 0.7, 0.7, c, tile, painted ? trim : 0xb9b3a6);
      b.box(x0 + 0.02, h - 0.35, z1, x1 - 0.02, h - 0.02, z1 + (floors > 1 ? 0.42 : 0.18), floors > 1 ? trim : 0xb9b3a6);
      roofUnit(b, mid + (R() - 0.5) * 1.5, h - 0.7, z1 - 5 - R() * 4);
      for (const [k, x, q] of [[0, x0 - 0.04, 1], [n - 1, x1 + 0.04, -1]]) if (i === k) { // the two end walls show from the road
        const at = (z) => z1 - 0.8 - z; b.panel([x, q > 0 ? at(9.2) : at(0.6)], [x, q > 0 ? at(0.6) : at(9.2)], 2.9, 4.25, 'shop' + (first + i) % NAMES.shop.length); for (const z of [2.2, 5.6]) for (let f = 1; f < floors; f++) b.panel([x, q > 0 ? at(z + 1.4) : at(z)], [x, q > 0 ? at(z) : at(z + 1.4)], 2.2 + f * 3.6, 3.9 + f * 3.6, R() < 0.4 ? 'winLit' : 'win');
        b.panel([x, q > 0 ? at(11.6) : at(10.5)], [x, q > 0 ? at(10.5) : at(11.6)], 0.12, 2.32, 'door', 0x8a6a58);
      }
      if (!b.detail) continue;
      if (Q() < 0.75) { const y = 3.7, out = 1.35, stripes = Q() < 0.6 ? 'stripes' : 'plain', ac = pick(Q, [0x9c2f2a, 0x2f5f4a, 0x2e4a7d, 0xc2872e]), a = x0 + 0.5, e = x1 - 0.5, m = Math.round((e - a) / 2); for (let k = 0; k < m; k++) { const p = a + ((e - a) * k) / m, q = a + ((e - a) * (k + 1)) / m; b.quad([[p, y - 0.75, z1 + out], [q, y - 0.75, z1 + out], [q, y, z1 + 0.02], [p, y, z1 + 0.02]], stripes, ac); b.panel([p, z1 + out], [q, z1 + out], y - 0.98, y - 0.75, stripes, ac); b.quad([[p, y - 0.76, z1 + 0.02], [q, y - 0.76, z1 + 0.02], [q, y - 0.76, z1 + out], [p, y - 0.76, z1 + out]], 'plain', 0x4a4038); } }
      else for (const x of [mid - 1.6, mid + 1.6]) { b.box(x - 0.03, 4.7, z1, x + 0.03, 4.76, z1 + 0.6, 0x24262a); b.drum(x, z1 + 0.6, 0.24, 0.08, 4.5, 4.74, 6, 'plain', 0x24262a); }
      if (floors > 1) for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.75) b.box(x, h - 0.72, z1, x + 0.16, h - 0.35, z1 + 0.3, trim);
      for (let f = 1; f < floors; f++) for (let k = 0; k < bays; k++) { const x = x0 + (W * (k + 0.5)) / bays, y = 1.15 + f * 3.6 + 0.6, r = (W / bays) * 0.31; b.box(x - r, y, z1, x + r, y + 0.12, z1 + 0.12, 0xcfc8b6); }
      b.box(x1 - 0.2, 0.15, z0 - 0.12, x1 - 0.08, h - 0.7, z0, 0x8b8f90); b.panel([mid + 0.6, z0 - 0.02], [mid - 0.5, z0 - 0.02], 0.12, 2.3, 'door', 0x9a9a92);
    }
    if (b.detail) { lampPost(b, -half + 3, d / 2 - 0.9, 5); lampPost(b, half - 5, d / 2 - 0.9, 5); for (const x of [-half + 7, half - 9]) { b.box(x - 0.8, 0.12, z1 + 1.9, x + 0.8, 0.55, z1 + 2.35, 0x6e4e33); b.box(x - 0.8, 0.55, z1 + 1.9, x + 0.8, 1.0, z1 + 1.97, 0x6e4e33); b.drum(x + 1.5, z1 + 2.1, 0.28, 0.32, 0.12, 1, 8, 'plain', 0x2f4438); } }
  },

  /** An old brick warehouse turned lofts: steel-sash windows, a painted wall sign gone pale, a tank on the roof. */
  loft(b, w, d, R, o, Q) {
    slab(b, w, d, 'walk'); const x0 = -w / 2 + 0.7, x1 = w / 2 - 0.7, z1 = d / 2 - 1.6, z0 = -d / 2 + 0.7, tan = R() < 0.35, tile = tan ? 'tan' : 'brick', c = pick(R, [0xffffff, 0xe2cfc6, 0xc9b7ae]), floors = 3 + Math.floor(R() * 2), n = 5, top = 4.4 + floors * 3.8, sash = (f) => (R() < 0.3 ? 'sashLit' : 'sash');
    for (let k = 0; k < n; k++) { const a = x0 + ((x1 - x0) * k) / n, e = x0 + ((x1 - x0) * (k + 1)) / n; b.wall([a, z1], [e, z1], 0.1, 4.4, tile, c); b.panel([a + 0.55, z1 + 0.04], [e - 0.55, z1 + 0.04], 0.14, k === 2 ? 3.4 : 3.9, k === 2 ? 'martDoor' : 'dock', k === 2 ? 0xd9d2c0 : 0x8f9c8c); for (let f = 0; f < floors; f++) b.bay([a, z1], [e, z1], 4.4 + f * 3.8, 8.2 + f * 3.8, sash(), c); }
    for (const [x, a, e] of [[x1, z1, z0], [x0, z0, z1]]) { b.wall([x, a], [x, e], 0.1, 4.4, tile, c); const m = 3; for (let k = 0; k < m; k++) for (let f = 0; f < floors; f++) b.bay([x, a + ((e - a) * k) / m], [x, a + ((e - a) * (k + 1)) / m], 4.4 + f * 3.8, 8.2 + f * 3.8, sash(), c); b.wall([x, a], [x, e], top, top + 1.2, tile, c); }
    b.wall([x1, z0], [x0, z0], 0.1, top + 1.2, tile, c); b.wall([x0, z1], [x1, z1], top, top + 1.2, tile, c); flatRoof(b, x0, z0, x1, z1, top + 0.3, 0.9, c, tile);
    b.box(x0 - 0.1, top - 0.05, z1, x1 + 0.1, top + 0.3, z1 + 0.4, 0xc9c0ac); b.box(x0 - 0.05, 4.2, z1, x1 + 0.05, 4.5, z1 + 0.2, 0xc9c0ac);
    const g = ['ghost', 'ghost1', 'ghost2'][Math.floor(R() * 3)], gy = top - 6.6; for (const [x, s] of [[x1 + 0.06, 1], [x0 - 0.06, -1]]) b.panel([x, s * 4.6], [x, s * -4.6], gy, gy + 6.2, g);
    const tx = x0 + 5.5, tz = -1.5, ty = top + 0.3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(tx + i * 1.2 - 0.1, ty, tz + j * 1.2 - 0.1, tx + i * 1.2 + 0.1, ty + 2.6, tz + j * 1.2 + 0.1, 0x4c4f52); b.drum(tx, tz, 1.9, 1.8, ty + 2.6, ty + 5.6, b.detail ? 14 : 8, 'lap', 0x8a6748); b.drum(tx, tz, 2.05, 0.05, ty + 5.6, ty + 6.9, b.detail ? 14 : 8, 'plain', 0x5b5f62, false);
    b.box(x1 - 6, ty, z0 + 2, x1 - 2.5, ty + 2.8, z0 + 5.5, 0xa89a8c); roofUnit(b, 2, ty, 1.5, 2.6);
    if (!b.detail) return;
    for (let k = 0; k <= n; k++) { const x = Math.min(x1 - 0.5, Math.max(x0, x0 + ((x1 - x0) * k) / n - 0.25)); b.box(x, 0.12, z1, x + 0.5, top - 0.05, z1 + 0.16, tan ? 0xb39a78 : 0x7d4336); } // brick piers
    const fx = x0 + ((x1 - x0) * 3) / n + 0.5; for (let f = 1; f < floors; f++) { const y = 4.7 + f * 3.8, I = 0x23272a; b.box(fx, y, z1 + 0.16, fx + 3.4, y + 0.08, z1 + 1.25, I); for (const h of [0.5, 1]) b.box(fx, y + h, z1 + 1.2, fx + 3.4, y + h + 0.05, z1 + 1.25, I); for (let x = fx; x < fx + 3.5; x += 0.56) b.box(x, y, z1 + 1.2, x + 0.04, y + 1, z1 + 1.25, I); if (f > 1) for (let q = 0; q < 9; q++) b.box(fx + 0.4 + q * 0.28, y - 3.8 + q * 0.42 + 0.3, z1 + 0.3, fx + 0.75 + q * 0.28, y - 3.8 + q * 0.42 + 0.35, z1 + 0.9, I); }
    roofUnit(b, 5.6, ty, -3, 2.2);
  },

  /** Pre-engineered metal building: ribbed siding, low gable, loading docks and a corner office. */
  ware(b, w, d, R, o, Q) {
    slab(b, w, d, o.rural ? 'gravel' : 'lot'); const x0 = -w / 2 + 0.8, x1 = w / 2 - 0.8, z0 = -d / 2 + 0.7, z1 = d / 2 - 6, H = 6.4, rise = 1.5, c = pick(R, [0xe6e2d4, 0xc9d3d6, 0xd9cba8]), t = pick(R, [0x7a2e26, 0x2b4a6b, 0x39543f]), zm = (z0 + z1) / 2, ov = 0.3;
    b.shell(x0, z0, x1, z1, 0.1, 1.3, 'rib', t); b.shell(x0, z0, x1, z1, 1.3, H, 'rib', c);
    for (const [x, a, e] of [[x1, z1, z0], [x0, z0, z1]]) { const m = 4, y = (z) => H + rise * (1 - Math.abs(z - zm) / (z1 - zm)); for (let k = 0; k < m; k++) { const p = a + ((e - a) * k) / m, q = a + ((e - a) * (k + 1)) / m; b.quad([[x, H, p], [x, H, q], [x, y(q), q], [x, y(p), p]], 'rib', c, [0, 0, 1, 0.35]); } }
    const l = Math.hypot(rise, z1 - zm), k = (z1 - zm) / l, s = rise / l; b.grid([x0 - ov, H - s * ov, z1 + ov * k], [1, 0, 0], [0, s, -k], x1 - x0 + ov * 2, l + ov, 'rib', 0xb7bdc0); b.grid([x1 + ov, H - s * ov, z0 - ov * k], [-1, 0, 0], [0, s, k], x1 - x0 + ov * 2, l + ov, 'rib', 0xb7bdc0);
    b.box(x0 - ov, H - 0.3, z1 + 0.02, x1 + ov, H + 0.02, z1 + ov, t); for (let i = 0; i < 3; i++) { const x = x0 + 9.4 + i * 5.3; b.panel([x, z1 + 0.05], [x + 3.7, z1 + 0.05], 0.14, 4.1, 'dock', WHITE); b.box(x - 0.18, 0.12, z1, x, 4.3, z1 + 0.14, t); b.box(x + 3.7, 0.12, z1, x + 3.88, 4.3, z1 + 0.14, t); b.box(x - 0.18, 4.1, z1, x + 3.88, 4.35, z1 + 0.14, t); }
    b.panel([x0 + 1, z1 + 0.05], [x0 + 2.1, z1 + 0.05], 0.12, 2.32, 'door', t); for (const x of [x0 + 2.8, x0 + 5.2]) b.panel([x, z1 + 0.05], [x + 1.9, z1 + 0.05], 1, 2.5, 'winLit'); b.box(x0 + 0.6, 2.75, z1, x0 + 7.6, 2.95, z1 + 1.5, t); const sx = x0 + 13; b.panel([sx - 1, z1 + 0.14], [sx + 8.4, z1 + 0.14], 4.55, 6.02, 'ware' + o.name);
    for (let i = 0; i < 3; i++) { const x = x0 + 5 + i * 8; b.drum(x, zm, 0.5, 0.5, H + rise - 0.1, H + rise + 0.55, b.detail ? 10 : 6, 'steel', 0xc8ccce); b.drum(x, zm, 0.75, 0.05, H + rise + 0.55, H + rise + 0.95, b.detail ? 10 : 6, 'plain', 0x9ea3a5, false); }
    if (!b.detail) return;
    for (const x of [x0 + 8.6, x0 + 14.2, x0 + 19.5]) { b.box(x - 0.15, 4.45, z1, x + 0.15, 4.7, z1 + 0.3, 0x33373a); b.under(x - 0.13, z1 + 0.03, x + 0.13, z1 + 0.28, 4.44, 'glow'); }
    for (const x of [x0 + 0.1, x0 + 8.2, x1 - 0.2]) b.box(x, 0.15, z1, x + 0.1, H - 0.3, z1 + 0.1, 0xb9bdbd); for (const x of [x0 + 0.8, x0 + 7.4]) b.box(x - 0.05, 0.12, z1 + 1.35, x + 0.05, 2.75, z1 + 1.45, 0x55595c);
    const tx = x0 + 11.25, tz = z1 + 0.35; b.box(tx - 1.25, 1.1, tz, tx + 1.25, 3.85, tz + 5.2, 0xe3e3de, 'rib'); b.box(tx - 1.1, 0.8, tz + 0.1, tx + 1.1, 1.1, tz + 5, 0x2c2e30); for (const z of [tz + 0.7, tz + 1.8]) for (const s2 of [-1, 1]) b.box(tx + s2 * 0.95 - 0.16, 0.13, z - 0.45, tx + s2 * 0.95 + 0.16, 1.0, z + 0.45, 0x17181a); b.box(tx - 0.9, 0.13, tz + 4.1, tx - 0.75, 1.1, tz + 4.3, 0x44484a); b.box(tx + 0.75, 0.13, tz + 4.1, tx + 0.9, 1.1, tz + 4.3, 0x44484a); // a drop trailer at dock 1
    b.box(x1 - 3.6, 0.13, d / 2 - 2.2, x1 - 1.2, 1.5, d / 2 - 0.7, 0x2f5a45); b.box(x1 - 3.7, 1.5, d / 2 - 2.3, x1 - 1.1, 1.62, d / 2 - 0.6, 0x22262a); for (let i = 0; i < 6; i++) b.box(x1 - 7, 0.14 + i * 0.17, d / 2 - 2.4, x1 - 5.8, 0.25 + i * 0.17, d / 2 - 1.2, 0xa98455);
    parked(b, x0 + 3, z1 + 3.4, Q, -1); parked(b, x0 + 6, z1 + 3.4, Q);
  },

  /** Canopy over four pumps, small market behind, price sign at the corner. */
  gas(b, w, d, R, o, Q) {
    slab(b, w, d, 'lot'); const col = [[0xb3261e, 0xf2efe6], [0x1f5a43, 0xf3e9c8], [0x1d4f8c, 0xf4f4f0]][o.name], cz0 = 0.6, cz1 = d / 2 - 1, cx0 = -w / 2 + 1, cx1 = w / 2 - 6, my = 0.15; b.spread(cx0 - 0.5, cz0 - 3, cx1 + 1, cz1 + 0.7, my, 'pool');
    const y0 = 4.7, y1 = 5.7; b.box(cx0, y0, cz0, cx1, y1, cz1, col[1], 'plain', false); b.under(cx0, cz0, cx1, cz1, y0 - 0.01, 'lights'); for (const [p, q] of [[[cx0 - 0.03, cz1 + 0.03], [cx1 + 0.03, cz1 + 0.03]], [[cx1 + 0.03, cz1], [cx1 + 0.03, cz0]], [[cx1, cz0 - 0.03], [cx0, cz0 - 0.03]], [[cx0 - 0.03, cz0], [cx0 - 0.03, cz1]]]) b.panel(p, q, y0 + 0.02, y0 + 0.38, 'plain', col[0]);
    const cm = (cx0 + cx1) / 2; b.panel([cm - 3.2, cz1 + 0.07], [cm + 3.2, cz1 + 0.07], y0 + 0.08, y1 - 0.06, 'gas' + o.name); b.panel([cx1 + 0.07, 7.2], [cx1 + 0.07, 2.6], y0 + 0.14, y1 - 0.12, 'gas' + o.name); b.panel([cx0 - 0.07, 2.6], [cx0 - 0.07, 7.2], y0 + 0.14, y1 - 0.12, 'gas' + o.name);
    const zp = (cz0 + cz1) / 2; for (const x of [cx0 + 4.4, cx1 - 4.4]) { b.box(x - 0.7, 0.13, cz0 + 1.2, x + 0.7, 0.32, cz1 - 1.2, 0xb9b6ac); for (const z of [cz0 + 1.9, cz1 - 1.9]) b.box(x - 0.2, 0.3, z - 0.2, x + 0.2, y0, z + 0.2, col[1]); for (const z of [zp - 1.1, zp + 1.1]) { for (const s of [1, -1]) b.panel([x + s * 0.32, z + s * 0.5], [x + s * 0.32, z - s * 0.5], 0.32, 2.15, 'pump'); b.panel([x - 0.32, z + 0.5], [x + 0.32, z + 0.5], 0.32, 2.15, 'plain', 0xc9ccc9); b.panel([x + 0.32, z - 0.5], [x - 0.32, z - 0.5], 0.32, 2.15, 'plain', 0xc9ccc9); b.spread(x - 0.32, z - 0.5, x + 0.32, z + 0.5, 2.15, 'plain', col[0]); } }
    const sx0 = -w / 2 + 1.4, sx1 = w / 2 - 6.6, sz0 = -d / 2 + 0.7, sz1 = -4.2, h = 4.4, tan = o.name === 1 ? 'tan' : 'stucco', sc = o.name === 1 ? WHITE : 0xe7dfcd; b.shell(sx0, sz0, sx1, sz1, 0.1, h, tan, sc, 'f'); const W = sx1 - sx0, bays = [0.25, 0.25, 0.2, 0.3]; let x = sx0; bays.forEach((f, i) => { const e = x + W * f; b.bay([x, sz1], [e, sz1], 0.12, 3.5, i === 2 ? 'martDoor' : 'mart', WHITE); x = e; }); b.wall([sx0, sz1], [sx1, sz1], 3.5, h, 'plain', col[1], 40);
    flatRoof(b, sx0, sz0, sx1, sz1, h, 0.5, sc, tan, col[0]); b.wall([sx0, sz1], [sx1, sz1], h, h + 0.5, 'plain', col[1], 40); b.box(sx0 - 0.05, 3.5, sz1, sx1 + 0.05, 3.75, sz1 + 0.5, col[0]); roofUnit(b, sx0 + 4, h, sz0 + 2.6, 2.2); roofUnit(b, sx1 - 5, h, sz0 + 3.2);
    const px = w / 2 - 1.7, pz = d / 2 - 1.7; pylon(b, px, pz, 1.25, 3.6, 7.8, col[0], { tile: 'price' + (o.name || ''), y0: 3.68, y1: 7.72 }, [-0.95, 0.95]);
    if (!b.detail) return;
    b.box(px - 0.6, 0.12, pz - 1.5, px + 0.6, 0.5, pz + 1.5, 0x9a8d7c); b.box(sx1 - 2.6, 0.13, sz1 + 0.1, sx1 - 0.8, 1.95, sz1 + 0.9, 0xe8ecee); b.panel([sx1 - 2.58, sz1 + 0.93], [sx1 - 0.82, sz1 + 0.93], 0.2, 1.93, 'ice');
    for (const q of [cx0 + 4.4, cx1 - 4.4]) for (const z of [cz0 + 1, cz1 - 1]) for (const s of [-0.75, 0.75]) b.drum(q + s, z, 0.09, 0.09, 0.12, 1.05, 6, 'plain', 0xd9a514); for (let i = 0; i < 6; i++) b.drum(sx0 + 1.4 + i * 2.6, sz1 + 1.3, 0.09, 0.09, 0.12, 1, 6, 'plain', 0xd9a514);
    parked(b, cx0 + 2.3, zp + 0.4, Q); parked(b, cx1 - 2.3, zp - 0.3, Q, -1); for (let i = 0; i < 2; i++) b.spread(w / 2 - 5.4 + i * 2.7, -9.5, w / 2 - 2.75 + i * 2.7, -4, 0.15, 'stall'); parked(b, w / 2 - 4, -7, Q); b.panel([sx1 + 0.03, sz1 - 1.5], [sx1 + 0.03, sz1 - 2.7], 0.12, 2.4, 'door', 0x8b9296); b.box(sx0 + 1, h, sz0 + 5, sx0 + 1.3, h + 1.2, sz0 + 5.3, 0x9ea3a5);
  },

  /** Two floors of rooms opening on an outside walkway, office at one end, sign on a pole. */
  motel(b, w, d, R, o, Q) {
    slab(b, w, d, 'lot'); const n = 6, B = 4.2, x0 = -w / 2 + 0.7, x1 = x0 + n * B, z0 = -d / 2 + 0.9, z1 = -1.2, H = 5.9, tile = ['lap', 'stucco', 'tan'][o.name], c = [0xf0e6cf, 0xe6d3b8, WHITE][o.name], trim = [0x9a3324, 0x2f6e6a, 0x35506f][o.name], out = 1.7;
    b.shell(x0, z0, x1, z1, 0.1, H, tile, c, 'f'); for (let k = 0; k < n; k++) for (const f of [0, 1]) { const a = x0 + k * B; b.panel([a, z1], [a + B, z1], 0.14 + f * 2.95, 2.95 + f * 2.95, k === n - 1 && !f ? 'office' : R() < 0.45 ? 'roomLit' : 'room', k === n - 1 && !f ? WHITE : c); }
    b.flat(x0, z1, x1, z1 + out, 0.24, 'walk'); b.panel([x0, z1 + out], [x1, z1 + out], 0.1, 0.24, 'plain', 0xaaa79e); b.box(x0, 2.8, z1, x1, 3.0, z1 + out, 0xd8d3c6);
    const rf = 0.35, ez = z1 + out + rf, bz = z0 - rf, mz = (ez + bz) / 2, rise = 1.75, roof = [0x6b625a, 0x7d4a3a, 0x5a6066][o.name], l = Math.hypot(rise, ez - mz), s = rise / l, k = (ez - mz) / l; b.grid([x0 - rf, H, ez], [1, 0, 0], [0, s, -k], x1 - x0 + rf * 2, l, 'shingle', roof); b.grid([x1 + rf, H, bz], [-1, 0, 0], [0, s, k], x1 - x0 + rf * 2, l, 'shingle', roof);
    for (const [x, p, q] of [[x1, ez, bz], [x0, bz, ez]]) b.quad([[x, H, p], [x, H, q], [x, H + rise, mz], [x, H + rise, mz]], 'plain', trim); b.quad([[x0 - rf, H, bz], [x1 + rf, H, bz], [x1 + rf, H, ez], [x0 - rf, H, ez]], 'plain', 0xb8b2a4); b.box(x0 - rf, H - 0.2, ez - 0.08, x1 + rf, H + 0.06, ez, trim);
    for (let i = 0; i <= n; i++) { const x = Math.min(x1 - 0.14, x0 + i * B); b.box(x, 0.2, z1 + out - 0.16, x + 0.14, H, z1 + out - 0.02, 0xf2efe6); } if (!b.detail) { b.panel([x0, z1 + out - 0.05], [x1, z1 + out - 0.05], 3.0, 3.12, 'plain', trim); b.panel([x0, z1 + out - 0.05], [x1, z1 + out - 0.05], 3.92, 4.02, 'plain', trim); }
    const sz = z1 + out + 0.7; for (let i = 0; i < 9; i++) b.spread(x0 + i * 2.75, sz, x0 + (i + 1) * 2.75, sz + 5.5, 0.15, 'stall'); b.box(x0 + 1.5, H + rise - 0.6, mz - 0.3, x0 + 2.2, H + rise + 0.7, mz + 0.4, 0x8a4a3a);
    const px = w / 2 - 1.5, pz = d / 2 - 2.2; pylon(b, px, pz, 1.9, 5.2, 8.5, trim, { tile: 'motel' + o.name, y0: 5.28, y1: 8.42 }, [-0.9, 0.9]);
    if (!b.detail) return;
    for (const y of [3.45, 3.95]) b.box(x0, y, z1 + out - 0.12, x1, y + 0.06, z1 + out - 0.06, trim); for (let x = x0 + 0.3; x < x1; x += 0.42) b.box(x, 3.0, z1 + out - 0.11, x + 0.035, 3.95, z1 + out - 0.07, trim);
    for (let q = 0; q < 12; q++) b.box(x1 + 0.1 + q * 0.28, 0.12 + (11 - q) * 0.24, z1 + 0.35, x1 + 0.42 + q * 0.28, 0.2 + (11 - q) * 0.24, z1 + 1.45, 0x9a9890); b.box(x1, 2.82, z1 + 0.3, x1 + 0.2, 3, z1 + 1.5, 0x9a9890); for (const y of [0, 0.9]) b.quad([[x1 + 0.1, 3.0 + y, z1 + 1.5], [x1 + 3.45, 0.2 + y, z1 + 1.5], [x1 + 3.45, 0.28 + y, z1 + 1.5], [x1 + 0.1, 3.08 + y, z1 + 1.5]], 'plain', trim);
    for (let i = 0; i < 9; i++) { b.box(x0 + i * 2.75 + 0.5, 0.15, sz + 0.1, x0 + i * 2.75 + 2.2, 0.28, sz + 0.25, 0xc9c6bb); if (Q() < 0.5) parked(b, x0 + (i + 0.5) * 2.75, sz + 2.9, Q, Q() < 0.8 ? 1 : -1); } b.box(px - 0.8, 0.12, pz - 1.4, px + 0.8, 0.45, pz + 1.4, 0x8f5a48); for (let i = 0; i < 5; i++) b.drum(px + (i % 2 ? 0.45 : -0.45), pz - 0.9 + i * 0.45, 0.3, 0.05, 0.45, 0.95, 5, 'plain', 0x3f6b35, false); b.box(x1 - 2, 0.25, z1 + 0.1, x1 - 1.2, 2, z1 + 0.8, 0xa3231f);
  },

  /** A stainless dining car with rounded ends, a barrel roof and its name on the roof. */
  diner(b, w, d, R, o, Q) {
    slab(b, w, d, 'lot'); const x0 = -w / 2 + 2, x1 = w / 2 - 4.4, z1 = 0.6, z0 = -d / 2 + 1, r = 1.5, y1 = 3.4, red = [0xb0281f, 0x1e6f78, 0xb0281f, 0x7a2a16, 0x202226, 0xb8578a][o.name], n = b.detail ? 6 : 3; b.spread(x0 - 1, z1 - 0.4, x1 + 1, z1 + 2.4, 0.15, 'walk');
    const inner = x1 - x0 - r * 2, bays = Math.round((inner - 2) / 3), bw = (inner - 2) / bays, mid = Math.floor(bays / 2); let x = x0 + r; for (let k = 0; k <= bays; k++) { const W = k === mid ? 2 : bw; b.bay([x, z1], [x + W, z1], 0.14, y1, k === mid ? 'dineDoor' : 'dine', WHITE); x += W; }
    for (const [cx, cz, a] of [[x1 - r, z1 - r, 0], [x1 - r, z0 + r, 1], [x0 + r, z0 + r, 2], [x0 + r, z1 - r, 3]]) b.drum(cx, cz, r, r, 0.14, y1, n, 'steel', WHITE, false, a * Math.PI / 2, (a + 1) * Math.PI / 2);
    b.bay([x1, z1 - r], [x1, z0 + r], 0.14, y1, 'dine', WHITE); b.bay([x0, z0 + r], [x0, z1 - r], 0.14, y1, 'dine', WHITE); b.wall([x1 - r, z0], [x0 + r, z0], 0.14, y1, 'steel', 0xd5d8d8);
    const e = 0.22, m = b.detail ? 8 : 4, depth = z1 - z0 + e * 2, zc = (z0 + z1) / 2, arc = (i) => { const t = -Math.PI / 2 + (Math.PI * i) / m; return [y1 + 0.32 + Math.cos(t) * 0.95, zc - Math.sin(t) * depth / 2]; };
    b.box(x0 - e, y1, z0 - e, x1 + e, y1 + 0.34, z1 + e, red); for (let i = 0; i < m; i++) { const [ya, za] = arc(i), [yb, zb] = arc(i + 1); b.quad([[x0 - e, ya, za], [x1 + e, ya, za], [x1 + e, yb, zb], [x0 - e, yb, zb]], 'plain', 0xc3c8ca); b.quad([[x1 + e, y1 + 0.3, za], [x1 + e, y1 + 0.3, zb], [x1 + e, yb, zb], [x1 + e, ya, za]], 'plain', 0xaeb3b5); b.quad([[x0 - e, y1 + 0.3, zb], [x0 - e, y1 + 0.3, za], [x0 - e, ya, za], [x0 - e, yb, zb]], 'plain', 0xaeb3b5); }
    b.panel([x0, z1 + e + 0.02], [x1, z1 + e + 0.02], y1 + 0.12, y1 + 0.2, 'glow'); const sx = (x0 + x1) / 2, sw = 4.6; b.box(sx - sw - 0.1, y1 + 1.25, z1 - 1.5, sx + sw + 0.1, y1 + 2.85, z1 - 1.2, red); b.panel([sx - sw, z1 - 1.18], [sx + sw, z1 - 1.18], y1 + 1.33, y1 + 2.77, 'diner' + o.name); b.panel([sx + sw, z1 - 1.52], [sx - sw, z1 - 1.52], y1 + 1.33, y1 + 2.77, 'diner' + o.name); for (const q of [-3.6, 0, 3.6]) b.box(sx + q - 0.07, y1 + 0.6, z1 - 1.42, sx + q + 0.07, y1 + 1.3, z1 - 1.28, 0x55595c);
    for (let i = 0; i < 6; i++) b.spread(x0 + i * 2.75, z1 + 2.4, x0 + (i + 1) * 2.75, z1 + 7.4, 0.15, 'stall'); roofUnit(b, x0 + 3, y1 + 1.1, zc - 0.6);
    const px = w / 2 - 1.2, pz = d / 2 - 2; pylon(b, px, pz, 1.7, 5.2, 6.7, red, { tile: 'diner' + o.name, y0: 5.62, y1: 6.28 });
    if (!b.detail) return;
    const dx = x0 + r + mid * bw; b.box(dx - 0.3, 2.75, z1, dx + 2.3, 2.95, z1 + 1.5, red); for (const q of [dx - 0.15, dx + 2.05]) b.box(q, 0.14, z1 + 1.3, q + 0.09, 2.75, z1 + 1.39, 0xc9cdd0); b.box(dx - 0.2, 0.14, z1, dx + 2.2, 0.32, z1 + 1.3, 0xb1ada2);
    for (let i = 0; i < 6; i++) if (Q() < 0.6) parked(b, x0 + (i + 0.5) * 2.75, z1 + 5, Q); lampPost(b, x0 - 1, d / 2 - 1.2, 6.5); b.drum(x1 - 2.6, zc + 1, 0.35, 0.35, y1 + 1, y1 + 2.1, 8, 'steel', 0xb7bbbd); b.box(x0 + r, 0.14, z1 + 0.35, x0 + r + 3, 0.6, z1 + 0.8, 0x7a5a42);
  },

  /** Concrete silos under a headhouse, a steel bin, a drive-through dump shed and a scale office. */
  elev(b, w, d, R, o, Q) {
    slab(b, w, d, 'gravel'); const r = 2.6, n = b.detail ? 16 : 8, H = 23 + R() * 3, sx = -w / 2 + r + 0.8, za = -d / 2 + r + 0.7, zb = za + r * 2, col = 0xe4e0d6;
    for (let i = 0; i < 3; i++) for (const z of [za, zb]) b.drum(sx + i * r * 2, z, r, r, 0.1, H, n, 'concrete', col); const ex = sx + r * 4, y2 = H + 4.6; b.shell(sx - 0.8, za - 0.8, ex + 0.8, zb + 0.8, 0.1, H, 'concrete', 0xb5b0a4); b.shell(sx - r + 0.6, za - 1.4, ex + r - 0.6, zb + 1.4, H, H + 2.6, 'concrete', 0xd9d4c8); b.flat(sx - r + 0.6, za - 1.4, ex + r - 0.6, zb + 1.4, H + 2.6, 'roof');
    b.shell(sx - 1.6, za - 0.6, sx + 3.4, zb + 0.6, H + 2.6, y2 + 2.6, 'concrete', col); b.flat(sx - 1.6, za - 0.6, sx + 3.4, zb + 0.6, y2 + 2.6, 'roof'); for (const y of [H + 3.6, y2 + 0.8]) for (const x of [sx - 0.6, sx + 1.4]) b.panel([x, zb + 0.63], [x + 1.1, zb + 0.63], y, y + 1, 'win');
    const m = sx + r * 2; b.panel([m - 5.2, zb + r + 0.04], [m + 5.2, zb + r + 0.04], H - 6.2, H - 3.6, 'elev' + o.name); // on a board across the front silos
    b.box(m - 5.3, H - 6.3, zb + r - 0.35, m + 5.3, H - 3.5, zb + r + 0.02, 0xd8d4c8); const bx = w / 2 - 3.6, bz = -d / 2 + 4, br = 2.9; b.drum(bx, bz, br, br, 0.1, 9.4, n, 'bin', WHITE, false); b.drum(bx, bz, br + 0.12, 0.35, 9.4, 11.6, n, 'steel', 0xd2d6d8, true);
    b.quad([[bx - 0.35, 11.6, bz], [bx + 0.05, 11.6, bz], [sx + 3.4, y2 + 1.4, za + 2.8], [sx + 3.4, y2 + 1.9, za + 2.8]], 'steel', 0xaeb4b6); b.quad([[bx + 0.05, 11.6, bz - 0.05], [bx - 0.35, 11.6, bz - 0.05], [sx + 3.4, y2 + 1.9, za + 2.75], [sx + 3.4, y2 + 1.4, za + 2.75]], 'steel', 0xaeb4b6); // spout from the headhouse
    const dz0 = zb + r + 0.1, dz1 = Math.min(d / 2 - 0.5, dz0 + 4.6), dx0 = sx - r + 0.4, dx1 = dx0 + 8.6; b.shell(dx0, dz0, dx1, dz1, 0.1, 4.9, 'rib', 0xc9cfd1, 'rl'); for (const [x, p, q] of [[dx1, dz1, dz0], [dx0, dz0, dz1]]) { b.panel([x, p], [x, q], 0.12, 4.3, 'dock', 0x6d7478); b.panel([x, p], [x, q], 4.3, 4.9, 'plain', 0xc9cfd1); } b.quad([[dx0 - 0.2, 4.85, dz1 + 0.2], [dx1 + 0.2, 4.85, dz1 + 0.2], [dx1 + 0.2, 5.9, dz0], [dx0 - 0.2, 5.9, dz0]], 'rib', 0x9fa7aa);
    for (const [x, g] of [[dx1, 1], [dx0, -1]]) b.quad(g > 0 ? [[x, 4.9, dz1], [x, 4.9, dz0], [x, 5.88, dz0], [x, 5.88, dz0]] : [[x, 4.9, dz0], [x, 4.9, dz1], [x, 5.88, dz0], [x, 5.88, dz0]], 'plain', 0xc9cfd1);
    const ox0 = w / 2 - 7.6, ox1 = w / 2 - 1.2, oz1 = d / 2 - 1.2, oz0 = oz1 - 4; b.shell(ox0, oz0, ox1, oz1, 0.1, 2.9, 'lap', 0xf0ece0); b.panel([ox0 + 0.5, oz1 + 0.04], [ox0 + 1.6, oz1 + 0.04], 0.12, 2.3, 'door', 0x7b3a2c); for (const x of [ox0 + 2.2, ox0 + 4.3]) b.panel([x, oz1 + 0.04], [x + 1.5, oz1 + 0.04], 0.95, 2.2, 'winLit'); b.box(ox0 - 0.25, 2.9, oz0 - 0.2, ox1 + 0.25, 3.15, oz1 + 0.35, 0x6a4b3a);
    if (!b.detail) return;
    b.box(ox1 - 1.6, 3.15, oz0 + 0.6, ox1 - 0.4, 3.9, oz0 + 1.6, 0xc9ccc8, 'unit', false); const lx = sx + 0.2, lz = zb + r * 0.98, S = 0x8d9294; for (const s of [-0.3, 0.3]) b.box(lx + s - 0.03, 5.8, lz, lx + s + 0.03, H + 0.9, lz + 0.08, S); for (let y = 6.2; y < H + 0.5; y += 0.75) b.box(lx - 0.3, y, lz + 0.01, lx + 0.3, y + 0.05, lz + 0.06, S);
    const yr = H + 2.6; for (const h of [0.55, 1.05]) { b.box(sx + 3.4, yr + h, zb + 1.3, ex + r - 0.6, yr + h + 0.06, zb + 1.36, S); b.box(ex + r - 0.66, yr + h, za - 1.4, ex + r - 0.6, yr + h + 0.06, zb + 1.36, S); } for (let x = sx + 3.5; x < ex + r - 0.6; x += 1.2) b.box(x, yr, zb + 1.3, x + 0.06, yr + 1.1, zb + 1.36, S);
    b.box(bx - 1.2, 0.12, bz + br - 0.05, bx - 0.2, 2, bz + br + 0.12, 0x9ba2a5, 'door'); b.drum(bx + 1.3, bz + br + 0.3, 0.45, 0.45, 0.2, 1.1, 8, 'steel', 0x7f8a90); for (let i = 1; i < 4; i++) b.drum(bx, bz, br + 0.05, br + 0.05, i * 2.35, i * 2.35 + 0.1, n, 'plain', 0x9aa0a3, false); parked(b, ox0 - 1.6, d / 2 - 3.2, Q);
  },
};

/** Which name each plot shows. Neighbouring towns differ, and the home-town stops keep the game's own food names. */
export function plotName(type, stop, i) { return type === 'diner' && stop.city in HOME_DINER ? HOME_DINER[stop.city] : i % 3; }
/** One town's buildings as plain vertex arrays in the town's own frame. `detail` false = the light version. */
export function buildTown(site, stop, i, detail) {
  const b = writer(detail), city = stop.city === 'kc' || stop.city === 'stl', parts = [];
  site.buildings.forEach((p, k) => { const from = b.done().position.length; b.plot(p.x, p.z); MAKE[p.type](b, p.w, p.d, seeded(i * 97 + k * 13 + 5), { city, rural: site.buildings.some((q) => q.type === 'elev'), name: plotName(p.type, stop, i) }, seeded(i * 89 + k * 17 + 3)); parts.push({ plot: p, from, to: b.done().position.length }); });
  return { ...b.done(), parts };
}

/* ============================================================ the page half: paint the sheet, make the meshes */
/** Paint every tile. g draws the colour sheet; e (night only) what gives off its own light. Units are sheet pixels. */
function paintSheet(g, e) {
  const R = seeded(70), T = ATLAS.tiles, font = (px, face = '"Arial Black", "Segoe UI", system-ui, sans-serif', w = 800) => `${w} ${px}px ${face}`;
  let w, h; const fill = (c, x = 0, y = 0, a = w, b = h) => { g.fillStyle = c; g.fillRect(x, y, a, b); }, glow = (c, x = 0, y = 0, a = w, b = h) => { if (e) { e.fillStyle = c; e.fillRect(x, y, a, b); } };
  const fade = (ctx, x0, y0, x1, y1, stops) => { const q = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, c]) => q.addColorStop(t, c)); return q; };
  const speck = (n, light, dark, max = 2) => { for (let i = 0; i < n; i++) fill(R() < 0.5 ? light : dark, R() * w, R() * h, 1 + R() * max, 1 + R() * max); };
  const stain = (n, c, r) => { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, s = r * (0.5 + R()), q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); fill(q, x - s, y - s, s * 2, s * 2); } };
  function bricks(base, spread, mortar) { fill(mortar); for (let y = 0, k = 0; y < h; y += 5, k++) for (let x = k % 2 ? -7 : 0; x < w; x += 14) { const v = (R() - 0.5) * spread + (R() < 0.07 ? -26 : 0); fill(`rgb(${base.map((c) => Math.round(c + v)).join(',')})`, x, y, 13, 4); } stain(5, 'rgba(20,10,5,.16)', 50); }
  const RED = [[139, 72, 56], 34, '#a4978a'], TAN = [[184, 156, 118], 28, '#b7ab98'];
  /** Glass with a daytime sky reflection, or a lit room behind it at night. */
  function glass(x, y, a, b, lit = 0, warm = '255,206,130') {
    fill(fade(g, 0, y, 0, y + b, [[0, '#7f97a8'], [0.45, '#46586a'], [0.5, '#27323d'], [1, '#1b232b']]), x, y, a, b); g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); g.fillStyle = 'rgba(215,230,240,.16)'; for (const o of [0.1, 0.62]) { g.beginPath(); g.moveTo(x + a * o, y + b); g.lineTo(x + a * (o + 0.12), y + b); g.lineTo(x + a * (o + 0.5), y); g.lineTo(x + a * (o + 0.38), y); g.fill(); } g.restore();
    if (lit && e) glow(fade(e, 0, y, 0, y + b, [[0, `rgba(${warm},${lit})`], [0.6, `rgba(${warm},${lit * 0.8})`], [1, `rgba(${warm},${lit * 0.45})`]]), x, y, a, b);
  }
  const both = (c, dim, x, y, a, b) => { fill(c, x, y, a, b); glow(dim, x, y, a, b); }; // something standing in front of a lit window
  function label(text, x, y, width, px, colour, lit = null, face, weight) { for (const [ctx, c] of lit && e ? [[g, colour], [e, lit]] : [[g, colour]]) { let s = px; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(s, face, weight); while (ctx.measureText(text).width > width && s > 6) ctx.font = font(--s, face, weight); ctx.fillStyle = c; ctx.fillText(text, x, y); } }
  function window2(x, y, a, b, lit) { // painted double-hung sash
    fill('#e4ddcb', x - 3, y - 3, a + 6, b + 6); glass(x, y, a, b, lit ? 0.85 : 0); if (lit) { fill('rgba(226,205,160,.35)', x, y, a, b * 0.5); } else fill('rgba(228,222,205,.5)', x, y, a, b * (0.15 + R() * 0.3)); both('#e4ddcb', '#000', x, y + b / 2 - 2, a, 4); both('#e4ddcb', '#000', x + a / 2 - 1.5, y, 3, b);
  }
  function upper(kind, lit) { bricks(...kind); const [u0, v0, u1, v1] = SPEC.upBrick[4], x = w * u0, a = w * (u1 - u0), y = h * (1 - v1), b = h * (v1 - v0); fill('#cfc7b4', x - 6, y - 16, a + 12, 14); fill('#8d8577', x - 6, y - 3, a + 12, 3); window2(x + 4, y + 4, a - 8, b - 8, lit); fill('#cfc7b4', x - 5, y + b, a + 10, 8); fill('rgba(30,20,15,.28)', x - 5, y + b + 8, a + 10, 5); }
  function sash(lit) { bricks(...RED); const [u0, v0, u1, v1] = SPEC.sash[4], x = w * u0, a = w * (u1 - u0), y = h * (1 - v1), b = h * (v1 - v0); fill('#7a3e31', x - 3, y - 12, a + 6, 12); glass(x, y, a, b, lit ? 0.8 : 0, R() < 0.5 ? '255,214,150' : '255,190,110'); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if (R() < 0.25) fill(`rgba(${R() < 0.5 ? '190,205,205' : '20,28,34'},.4)`, x + i * a / 6, y + j * b / 5, a / 6, b / 5); for (let i = 0; i <= 6; i++) both('#22292c', '#000', x + i * a / 6 - 1.5, y, 3, b); for (let j = 0; j <= 5; j++) both('#22292c', '#000', x, y + j * b / 5 - 1.5, a, 3); fill('#b9b09c', x - 4, y + b, a + 8, 6); }
  const PEOPLE = ['#8d2f2f', '#2e5a78', '#c79a3b', '#4d6b45', '#7a5a86', '#d8d0c0', '#31343a'];
  function shopfront(style) {
    const trim = ['#23352f', '#5a2420', '#1f2f4a'][style]; fill(trim); const [u0, v0, u1, v1] = SPEC.shopA[4], x = w * u0, a = w * (u1 - u0), y = h * (1 - v1), b = h * (v1 - v0), door = [0.5, 0.18, 0.82][style], dw = 46;
    glass(x, y, a, b, 0.95, ['255,214,150', '255,226,180', '236,240,255'][style]); const dx = x + (a - dw) * door;
    for (let q = x + 8; q < x + a - 16; q += 13 + R() * 12) { if (q > dx - 14 && q < dx + dw + 4) continue; const hh = 18 + R() * 46, ww = 8 + R() * 12, c = PEOPLE[Math.floor(R() * PEOPLE.length)]; fill(c, q, y + b - hh, ww, hh); if (e) { e.globalAlpha = 0.42; glow(c, q, y + b - hh, ww, hh); e.globalAlpha = 1; } } // goods in the window
    both('#3a3027', '#241a10', x, y + b - 8, a, 8); both(trim, '#000', x, y + 34, a, 5); for (const q of [0, 0.34, 0.66, 1]) both(trim, '#000', x + (a - 5) * q, y, 5, b);
    both(trim, '#000', dx - 4, y + 34, dw + 8, b - 34); glass(dx + 6, y + 44, dw - 12, b - 66, 0.9); fill('#c8b27a', dx + dw - 10, y + 100, 3, 18); fill('#e9e2cf', dx + 12, y + 62, dw - 24, 12); fill('#8f867a', 0, h - 6, w, 6); fill('rgba(255,255,255,.12)', 0, 0, w, 3);
  }
  function room(lit, office) {
    fill('#ffffff'); speck(500, 'rgba(255,255,255,.4)', 'rgba(60,50,40,.07)'); const door = ['#8a3b2c', '#2f6e6a'][office ? 1 : 0]; fill('#efe9dc', 22, 22, 56, h - 22); fill(door, 27, 27, 46, h - 27); fill('rgba(0,0,0,.22)', 33, 36, 34, 40); fill('rgba(0,0,0,.22)', 33, 88, 34, 50); fill('#e3c766', 66, 90, 4, 6); fill('#efe9dc', 40, 44, 20, 12); label(String(100 + Math.floor(R() * 90)), 50, 50, 18, 9, '#222');
    const x = 98, a = 104, y = 34, b = 62; fill('#efe9dc', x - 5, y - 5, a + 10, b + 10); glass(x, y, a, b, lit ? 0.85 : 0, office ? '240,244,255' : '255,196,112'); if (office) { label('OFFICE', x + a / 2, y + 16, 70, 15, '#ffd9d0', '#ff5a3c'); label('VACANCY', x + a / 2, y + 40, 80, 14, '#bfe8ff', '#58c8ff'); } else { for (let i = 0; i < 13; i++) { const c = i % 2 ? 'rgba(214,190,150,.78)' : 'rgba(188,160,120,.78)', q = x + i * a / 13; if (i < 4 || i > 8) { fill(c, q, y, a / 13, b); if (lit) glow('rgba(120,70,30,.45)', q, y, a / 13, b); } } both('#efe9dc', '#000', x + a / 2 - 2, y, 4, b); }
    fill('#c9c6bc', x + 26, 106, 52, 28); for (let i = 0; i < 5; i++) fill('#77766f', x + 30, 110 + i * 5, 44, 2); fill('#2b2b2b', 84, 30, 7, 10); both('#fff1c8', '#ffdf9a', 85, 34, 5, 8); if (e) { const q = e.createRadialGradient(88, 40, 2, 88, 40, 46); q.addColorStop(0, 'rgba(255,205,130,.55)'); q.addColorStop(1, 'rgba(255,205,130,0)'); e.fillStyle = q; e.fillRect(40, 0, 100, 90); } fill('rgba(60,50,40,.25)', 0, h - 4, w, 4);
  }
  const steel = (horizontal) => { fill('#c5cacc'); if (horizontal) for (let y = 0; y < h; y += 8) { fill('#e6eaeb', 0, y, w, 2); fill('#8f979b', 0, y + 5, w, 2); } else for (let x = 0; x < w; x += 8) { fill('#e6eaeb', x, 0, 2, h); fill('#979ea2', x + 5, 0, 2, h); } };
  const signColours = { shop: [['#1f3b33', '#f3e6c0'], ['#f0e6cc', '#6b1f1a'], ['#7a1f1c', '#fff3d6'], ['#1d2c4d', '#ffd98a'], ['#e9e4d6', '#24324a'], ['#2a2a2a', '#ffcf4a']], gas: [['#b3261e', '#ffffff'], ['#1f5a43', '#ffe28a'], ['#1d4f8c', '#ffffff']], ware: [['#7a2e26', '#ffffff'], ['#2b4a6b', '#ffffff'], ['#39543f', '#ffffff']], elev: [['#f2efe4', '#1d5a3a'], ['#f2efe4', '#a3231f'], ['#f2efe4', '#23262c']], diner: [['#b0281f', '#fff6de'], ['#1e6f78', '#fff0c4'], ['#f6ecd2', '#b0281f'], ['#7a2a16', '#ffcf6a'], ['#202226', '#f4f4f4'], ['#b8578a', '#fff4fa']] };
  const paint = {
    brick: () => bricks(...RED), tan: () => bricks(...TAN),
    rib: () => { fill('#ffffff'); for (let x = 0; x < w; x += 16) { fill('rgba(40,50,60,.38)', x, 0, 3, h); fill('rgba(40,50,60,.16)', x + 3, 0, 3, h); fill('rgba(40,50,60,.10)', x + 9, 0, 2, h); } stain(3, 'rgba(90,60,30,.07)', 40); },
    stucco: () => { fill('#ffffff'); speck(900, 'rgba(255,255,255,.5)', 'rgba(60,50,40,.10)'); stain(4, 'rgba(70,55,40,.09)', 45); }, lap: () => { fill('#ffffff'); for (let y = 0; y < h; y += 8) { fill('rgba(50,45,40,.34)', 0, y, w, 1.5); fill('rgba(50,45,40,.10)', 0, y + 1.5, w, 2); } },
    shingle: () => { for (let y = 0, k = 0; y < h; y += 8, k++) for (let x = k % 2 ? -8 : 0; x < w; x += 16) { const v = 190 + R() * 60; fill(`rgb(${v},${v},${v})`, x, y, 16, 8); fill('rgba(0,0,0,.35)', x, y + 6.5, 16, 1.5); fill('rgba(0,0,0,.22)', x, y, 1, 7); } },
    roof: () => { fill('#8e8b84'); speck(700, 'rgba(210,205,195,.4)', 'rgba(50,48,45,.3)'); stain(4, 'rgba(40,40,40,.25)', 40); fill('rgba(60,60,58,.5)', 0, 62, w, 2); },
    lot: () => { fill('#5a5b5c'); speck(3200, 'rgba(150,150,148,.35)', 'rgba(25,25,27,.35)'); stain(7, 'rgba(15,15,17,.32)', 34); g.strokeStyle = 'rgba(25,25,26,.7)'; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { g.beginPath(); let x = R() * w, y = R() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += (R() - 0.4) * 40, y += (R() - 0.4) * 40); g.stroke(); } },
    pool: () => { fill('#8c8b86'); speck(1500, 'rgba(190,188,180,.35)', 'rgba(60,60,58,.3)'); for (let x = 0; x < w; x += 64) fill('rgba(50,50,48,.6)', x, 0, 1.5, h); for (let y = 0; y < h; y += 64) fill('rgba(50,50,48,.6)', 0, y, w, 1.5); stain(8, 'rgba(20,20,20,.3)', 18); if (e) { const q = e.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.56); q.addColorStop(0, 'rgba(225,235,240,.50)'); q.addColorStop(0.6, 'rgba(225,235,240,.24)'); q.addColorStop(1, 'rgba(225,235,240,0)'); glow(q); } },
    walk: () => { fill('#b0aca1'); speck(700, 'rgba(230,226,215,.35)', 'rgba(80,76,70,.25)'); for (let i = 0; i < w; i += 43) { fill('rgba(70,66,60,.55)', i, 0, 1.5, h); fill('rgba(70,66,60,.55)', 0, i, w, 1.5); } stain(3, 'rgba(50,45,40,.15)', 30); },
    gravel: () => { fill('#948b7a'); speck(4200, 'rgba(205,196,178,.5)', 'rgba(70,62,50,.4)'); stain(6, 'rgba(60,52,40,.22)', 40); },
    concrete: () => { fill('#e9e6dd'); speck(700, 'rgba(255,255,255,.35)', 'rgba(90,85,75,.10)'); for (let y = 0; y < h; y += 48) fill('rgba(80,76,68,.20)', 0, y, w, 1.5); for (let i = 0; i < 9; i++) { const x = R() * w; fill(fade(g, 0, 0, 0, h, [[0, 'rgba(70,64,55,.02)'], [0.5, 'rgba(70,64,55,.16)'], [1, 'rgba(70,64,55,.02)']]), x, 0, 3 + R() * 9, h); } },
    bin: () => steel(true), steel: () => steel(false), plain: () => fill('#ffffff'), glow: () => both('#fff4d8', '#ffe2a8', 0, 0, w, h),
    stall: () => { fill('#5a5b5c'); speck(1300, 'rgba(150,150,148,.35)', 'rgba(25,25,27,.35)'); stain(1, 'rgba(10,10,12,.45)', 26); fill('rgba(232,230,220,.85)', 0, 0, 4, h); },
    shopA: () => shopfront(0), shopB: () => shopfront(1), shopC: () => shopfront(2), upBrick: () => upper(RED, 0), upBrickLit: () => upper(RED, 1), upTan: () => upper(TAN, 0), upTanLit: () => upper(TAN, 1), sash: () => sash(0), sashLit: () => sash(1), room: () => room(0), roomLit: () => room(1), office: () => room(1, true),
    dine: () => { steel(true); fill('#b0281f', 0, h - 44, w, 7); fill('#b0281f', 0, h - 30, w, 4); const [u0, v0, u1, v1] = SPEC.dine[4], x = w * u0, a = w * (u1 - u0), y = h * (1 - v1), b = h * (v1 - v0); fill('#eef1f1', x - 4, y - 4, a + 8, b + 8); glass(x, y, a, b, 1, '255,220,160'); for (let i = 0; i < 4; i++) { const q = x + 14 + i * 42; both('#7c1f1a', '#5a1712', q, y + b - 26, 24, 26); both('#e8e2d4', '#c8a878', q + 26, y + b - 16, 12, 3); } for (const q of [30, 100, 160]) both('#fff0c8', '#fff3d0', q, y + 8, 12, 7); both('#dfe4e4', '#111', x + a / 2 - 2, y, 4, b); },
    dineDoor: () => { steel(true); fill('#eef1f1', 14, 14, 100, h - 14); glass(20, 20, 88, 34, 1); both('#c9ced0', '#000', 20, 58, 88, h - 58); glass(28, 66, 72, 84, 0.95); fill('#b0281f', 28, 156, 72, 12); fill('#888', 92, 100, 4, 26); label('OPEN', 64, 37, 60, 22, '#ffd9d0', '#ff4a30'); },
    mart: () => { fill('#d8d6ce'); const [u0, v0, u1, v1] = SPEC.mart[4], x = w * u0, a = w * (u1 - u0), y = h * (1 - v1), b = h * (v1 - v0); glass(x, y, a, b, 1, '238,244,255'); for (let r = 0; r < 3; r++) for (let q = x + 8; q < x + a - 12; q += 9) { const c = PEOPLE[Math.floor(R() * 6)]; fill(c, q, y + 72 + r * 24, 7, 16); if (e) { e.globalAlpha = 0.55; glow(c, q, y + 72 + r * 24, 7, 16); e.globalAlpha = 1; } } [['ICE COLD', '#1d4f8c'], ['HOT COFFEE', '#a3231f']].forEach(([t, c], i) => { const q = x + 14 + i * 112; both('#f4f1e6', '#b9b6a8', q, y + 10, 96, 42); label(t, q + 48, y + 31, 84, 18, c, c); }); for (const q of [0, 0.5, 1]) both('#9aa0a2', '#000', x + (a - 5) * q, y, 5, b); fill('#7f7d76', 0, h - 12, w, 12); },
    martDoor: () => { fill('#d8d6ce'); fill('#8f9699', 12, 22, w - 24, h - 22); for (const q of [18, 83]) { glass(q, 52, 59, h - 58, 0.95, '238,244,255'); fill('#2c3033', q + (q < 50 ? 50 : 4), 110, 4, 34); } glass(18, 28, 124, 18, 1, '238,244,255'); fill('#e5b93a', 60, 80, 14, 9); },
    dock: () => { fill('#ffffff'); for (let y = 0; y < h; y += 26) { fill('rgba(50,55,60,.42)', 0, y, w, 2); fill('rgba(50,55,60,.12)', 0, y + 2, w, 4); for (let x = 12; x < w; x += 45) { g.strokeStyle = 'rgba(50,55,60,.16)'; g.strokeRect(x, y + 7, 33, 13); } } for (const x of [40, 126]) glass(x, 58, 26, 14, 0.5); fill('#17181a', 0, h - 9, w, 9); for (const x of [10, 164]) fill('#17181a', x, h - 32, 18, 26); stain(3, 'rgba(60,50,40,.14)', 40); },
    door: () => { fill('#ffffff'); fill('rgba(0,0,0,.4)', 0, 0, 3, h); fill('rgba(0,0,0,.4)', w - 3, 0, 3, h); fill('rgba(0,0,0,.4)', 0, 0, w, 3); glass(18, 16, 28, 34, 0.6); fill('#c9ccc8', 50, 66, 6, 8); }, win: () => { fill('#e8e4d8'); glass(6, 6, w - 12, h - 12); both('#e8e4d8', '#000', w / 2 - 2, 0, 4, h); }, winLit: () => { fill('#e8e4d8'); glass(6, 6, w - 12, h - 12, 0.9); for (let y = 10; y < h - 8; y += 6) both('rgba(235,230,215,.5)', 'rgba(60,40,15,.45)', 6, y, w - 12, 2.5); both('#e8e4d8', '#000', w / 2 - 2, 0, 4, h); },
    unit: () => { fill('#d6d8d4'); for (let y = 16; y < h - 14; y += 5) fill('rgba(50,54,56,.55)', 8, y, w * 0.55, 2.5); fill('rgba(50,54,56,.35)', w * 0.68, 14, w * 0.25, h - 28); fill('rgba(40,40,40,.4)', 0, h - 5, w, 5); }, fan: () => { fill('#c4c7c4'); g.fillStyle = '#2b2f31'; g.beginPath(); g.arc(w / 2, h / 2, 42, 0, 7); g.fill(); g.strokeStyle = '#8c9294'; g.lineWidth = 2; for (let r = 8; r < 42; r += 7) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke(); } },
    pump: () => { fill('#e6e8e6'); fill('#b3261e', 0, 0, w, 24); both('#142026', '#5fd0e0', 18, 34, 60, 26); label('4.70', 48, 48, 50, 18, '#bff2ff', '#d9fbff'); ['#2e8b57', '#d8b23a', '#b3261e'].forEach((c, i) => both(c, c, 16 + i * 23, 70, 18, 14)); fill('#4d5357', 14, 96, 68, 50); for (const x of [22, 56]) { fill('#17191b', x, 100, 14, 34); fill('#17191b', x + 5, 132, 3, 36); } fill('#9aa0a2', 0, h - 12, w, 12); },
    ice: () => { fill('#e9f2f6'); fill('#9fb4bf', w / 2 - 2, 44, 4, h); fill('#1d5f9c', 0, 0, w, 44); label('ICE', w / 2, 23, 100, 34, '#ffffff', '#9fd4ff'); fill('#7d8e98', 50, 70, 5, 26); fill('#7d8e98', 73, 70, 5, 26); },
    lights: () => { fill('#f1f1ec'); glow('rgba(200,215,225,.30)'); for (let x = 0; x < w; x += 32) fill('rgba(120,120,115,.35)', x, 0, 1.5, h); for (const x of [32, 96, 160]) for (const y of [24, 72]) both('#ffffff', '#ffffff', x - 11, y - 9, 22, 18); },
    stripes: () => { fill('#ffffff'); for (let x = 16; x < w; x += 32) fill('rgba(255,255,255,1)', x, 0, 16, h); g.globalCompositeOperation = 'multiply'; for (let x = 0; x < w; x += 32) fill('#ffffff', x, 0, 16, h); g.globalCompositeOperation = 'source-over'; for (let x = 0; x < w; x += 32) fill('rgba(0,0,0,.28)', x, 0, 16, h); },
  };
  [['#b3261e', 0], ['#1f5a43', 1], ['#1d4f8c', 2]].forEach(([c, i]) => { paint['price' + (i || '')] = () => { both('#f6f3e8', '#8f8c80', 0, 0, w, h); both(c, c, 0, 0, w, 70); label(NAMES.gas[i], w / 2, 36, w - 16, 30, '#ffffff', '#ffffff'); [['REGULAR', '2.79'], ['PLUS', '3.19'], ['DIESEL', '3.45']].forEach(([t, p], k) => { const y = 84 + k * 58; both('#15181a', '#050505', 8, y, w - 16, 48); label(t, 42, y + 25, 56, 13, '#f0efe6', '#8a8880'); label(p, 112, y + 26, 74, 32, '#ffd24a', k === 2 ? '#5cff7a' : '#ff5a34'); }); }; });
  NAMES.loft.forEach((t, i) => { paint['ghost' + (i || '')] = () => { bricks(...RED); g.globalAlpha = 0.62; fill(['#e9e0c8', '#24405a', '#d9c27a'][i], 8, 8, w - 16, h - 16); const c = ['#7a1f1c', '#f0e6c8', '#23262c'][i], words = t.split(' '), tail = words.pop(); label(words.join(' '), w / 2, 60, w - 50, 46, c, null, 'Georgia, serif'); label(tail, w / 2, 122, w - 50, 60, c, null, 'Georgia, serif'); g.globalAlpha = 0.5; for (let k = 0; k < 900; k++) fill('#8b4838', R() * w, R() * h, 3 + R() * 9, 2 + R() * 3); g.globalAlpha = 1; }; });
  for (const [kind, colours] of Object.entries(signColours)) NAMES[kind].forEach((t, i) => { const [bg, fg] = colours[i % colours.length]; paint[kind + i] = () => { const lit = kind === 'ware' || kind === 'elev' ? 0.35 : 1; fill(bg); if (e) { e.globalAlpha = lit * 0.45; glow(bg); e.globalAlpha = 1; } g.strokeStyle = fg; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8); if (e) e.globalAlpha = lit; label(t, w / 2, h / 2 + 2, w - 28, h * 0.62, fg, fg, kind === 'shop' && i % 2 ? 'Georgia, serif' : undefined); if (e) e.globalAlpha = 1; }; });
  NAMES.motel.forEach((t, i) => { const [bg, fg, neon] = [['#17324a', '#fff0c4', '#ffcf5a'], ['#2f5f5a', '#fff6e2', '#7affd6'], ['#22264e', '#ffe9b0', '#ff8ad0']][i]; paint['motel' + i] = () => { fill(bg); if (e) { e.globalAlpha = 0.4; glow(bg); e.globalAlpha = 1; } for (const [ctx, c] of e ? [[g, fg], [e, neon]] : [[g, fg]]) { ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.strokeRect(8, 8, w - 16, h - 16); } const words = t.replace(' MOTEL', '').split(' '), size = words.length > 1 ? 44 : 34; words.forEach((q, k) => label(q, w / 2, (words.length > 1 ? 42 : 62) + k * 42, w - 36, size, fg, neon, 'Georgia, serif')); label('MOTEL', w / 2, 132, 150, 34, '#ffffff', '#ff5a4a'); both('#10141a', '#000', 40, 156, w - 80, 26); label('COLOR TV · POOL', w / 2, 170, w - 96, 15, '#d8f0ff', '#8fdcff'); }; });
  for (const [name, t] of Object.entries(T)) { ({ w, h } = t); for (const ctx of e ? [g, e] : [g]) { ctx.save(); ctx.translate(t.x, t.y); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); } if (!paint[name]) throw new Error('no paint for ' + name); paint[name](); for (const ctx of e ? [g, e] : [g]) ctx.restore(); }
}
/** Stretch each tile's edge pixels into the gap round it, so smaller mips don't mix neighbours. */
function bleed(ctx, k) { const c = ctx.canvas; for (const t of Object.values(ATLAS.tiles)) { const [x, y, w, h] = [t.x, t.y, t.w, t.h].map((v) => v * k), p = PAD * k; for (const a of [[x, y, w, 1, x, y - p, w, p], [x, y + h - 1, w, 1, x, y + h, w, p]]) ctx.drawImage(c, ...a); for (const a of [[x, y - p, 1, h + p * 2, x - p, y - p, p, h + p * 2], [x + w - 1, y - p, 1, h + p * 2, x + w, y - p, p, h + p * 2]]) ctx.drawImage(c, ...a); } }

/**
 * The towns' buildings for i70.js. `groups[i]` is the town group that `sites[i]` (from layoutTowns) describes.
 * update(point) shows towns inside the fog and, with detail on, draws the ones within 420 m in full.
 */
export function createTownBuildings({ THREE, NIGHT, sites, stops, groups, small = false, anisotropy = 4 }) {
  const sheet = (k) => { const c = document.createElement('canvas'); c.width = ATLAS.w * k; c.height = ATLAS.h * k; const x = c.getContext('2d'); x.scale(k, k); return x; }, texture = (x, k) => { x.setTransform(1, 0, 0, 1, 0, 0); bleed(x, k); const t = new THREE.CanvasTexture(x.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; return t; };
  const k = small ? 0.75 : 1, ek = small ? 0.5 : 1, g = sheet(k), e = NIGHT ? sheet(ek) : null; if (e) { e.fillStyle = '#000'; e.fillRect(0, 0, ATLAS.w, ATLAS.h); } g.fillStyle = '#777'; g.fillRect(0, 0, ATLAS.w, ATLAS.h); paintSheet(g, e);
  const material = new THREE.MeshLambertMaterial({ map: texture(g, k), vertexColors: true }); material.color.setScalar(NIGHT ? 1.15 : 1.5); if (e) { material.emissive.set(0xffffff); material.emissiveMap = texture(e, ek); material.emissiveIntensity = 1; }
  const mesh = (i, detail) => { const d = buildTown(sites[i], stops[i], i, detail), q = new THREE.BufferGeometry(); for (const [key, a, n] of [['position', d.position, 3], ['normal', d.normal, 3], ['uv', d.uv, 2], ['color', d.color, 3]]) q.setAttribute(key, new THREE.Float32BufferAttribute(a, n)); q.setIndex(d.index); const m = new THREE.Mesh(q, material); m.name = 'i70-town-buildings'; m.castShadow = m.receiveShadow = true; groups[i].add(m); return m; };
  const light = sites.map((_, i) => mesh(i, false)), full = new Map(); let detail = false;
  return {
    sites, material, get detail() { return detail; }, setDetail(on) { detail = on; if (!on) { for (const [i, m] of full) { groups[i].remove(m); m.geometry.dispose(); light[i].visible = true; } full.clear(); } },
    update(p) {
      let made = false;
      groups.forEach((q, i) => { const d = Math.hypot(q.position.x - p.x, q.position.z - p.z); q.visible = d < 1700; if (!detail) return; const near = d < 420; if (near && !full.has(i) && !made) { full.set(i, mesh(i, true)); made = true; } const m = full.get(i); if (m) { m.visible = near; light[i].visible = !near; } }); // at most one town built a frame
    },
  };
}
