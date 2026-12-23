/**
 * Killa City Arena: street light, grounding and building depth. Scenery only: no colliders, no game state, no sound.
 *
 *  - The five tall blocks become one brick mesh and one trim mesh with recessed windows, lit shopfronts, cornices and
 *    rooftop equipment. Every wall stands exactly on the block's collision box, so what you see is still what stops you.
 *  - Light from the shopfronts and lit windows is worked out once, at load, from the panes that are actually lit, and
 *    laid into the road's own material together with the shade beside buildings, cover, walls and lamps. It adds no
 *    lights and no draw calls.
 *  - On desktop the wet road also mirrors the lit panes. Phones keep the baked light and skip the mirror.
 *  - One batched mesh puts a soft contact shadow under every character, and a longer one away from the nearest lamp.
 *
 * All art is painted and built here by code. The random numbers are private and seeded; the game's own are not used.
 * ?quality=low, ?kit-off=street and ?kit-off=facades leave this out.
 */
export const WARM = [1, 0.7, 0.4], COOL = [0.58, 0.8, 1];
const G = 3.4; // top of the ground storey, metres
/* Blocks with a street sign, and the side it hangs on: no window behind the sign. */
const SIGN_SIDE = [[0, 1], [1, 0], [-1, 0], [1, 0], [-1, 0]];
const SHOPS = ['BARBER', 'DINER', 'RECORDS', 'TAILOR', 'HARDWARE', 'LAUNDRY'];
/* Atlas cells: 0-5 lit shops, 6 dark shop, 7 roll-down shutter; windows 0-3 warm, 4 cool, 5-7 dark. */
const seeded = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);

/** Where every opening goes (pure; tested). u runs left to right along a face seen from the street, v is height. */
export function streetPlan(layout) {
  const rnd = seeded(0x51ce7a11), faces = [];
  layout.forEach(([x, z, w, d, h], block) => {
    if (h < 4) return;
    for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const len = nx ? d : w, bays = Math.round(len / 4), bay = len / bays, rx = nz, rz = -nx;
      const ox = x + nx * w / 2 - rx * len / 2, oz = z + nz * d / 2 - rz * len / 2;
      const signed = SIGN_SIDE[block] && SIGN_SIDE[block][0] === nx && SIGN_SIDE[block][1] === nz, cells = [];
      const floors = h < 5 ? 0 : Math.max(1, Math.round((h - G - 0.7) / 3)), fh = floors ? (h - G - 0.7) / floors : 0;
      for (let i = 0; i < bays; i++) {
        const r = rnd(), cell = r < 0.62 ? Math.floor(rnd() * 6) : r < 0.78 ? 6 : 7, m = bay * 0.1;
        cells.push({ kind: 'shop', cell, u0: i * bay + m, u1: (i + 1) * bay - m, v0: 0.32, v1: 2.72, lit: cell < 6 ? 1 : 0, color: cell === 2 || cell === 5 ? COOL : WARM, bay: i });
      }
      for (let f = 0; f < floors; f++) for (let i = 0; i < bays; i++) {
        const r = rnd(), cell = r < 0.4 ? Math.floor(rnd() * 4) : r < 0.5 ? 4 : 5 + Math.floor(rnd() * 3);
        const u0 = (i + 0.24) * bay, u1 = (i + 0.76) * bay;
        if (signed && h - G < 5 ? Math.abs((u0 + u1) / 2 - len / 2) < 3.9 && f === 0 : signed && f === floors - 1 && Math.abs((u0 + u1) / 2 - len / 2) < 3.9) continue;
        cells.push({ kind: 'window', cell, u0, u1, v0: G + fh * (f + 0.2), v1: G + fh * (f + 0.84), lit: cell < 5 ? 0.55 : 0, color: cell === 4 ? COOL : WARM, bay: i, floor: f });
      }
      faces.push({ block, nx, nz, rx, rz, ox, oz, len, h, bays, bay, floors, fh, signed: !!signed, cells });
    }
  });
  return faces;
}

const hitsBox = (ax, ay, az, bx, by, bz, b) => { // segment against [minX, maxX, minZ, maxZ, top]
  let t0 = 0.001, t1 = 0.999; const dx = bx - ax, dy = by - ay, dz = bz - az;
  for (const [o, e, lo, hi] of [[ax, dx, b[0], b[1]], [az, dz, b[2], b[3]], [ay, dy, 0, b[4]]]) {
    if (Math.abs(e) < 1e-9) { if (o < lo || o > hi) return false; continue; }
    let p = (lo - o) / e, q = (hi - o) / e; if (p > q) { const s = p; p = q; q = s; }
    if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) return false;
  }
  return true;
};

/**
 * The road's light map (pure; tested): N x N texels over `size` metres, centred on the arena.
 * RGB = light from the lit panes (square root coded, full scale LIGHT_MAX); A = how much of the other light still arrives.
 */
export const LIGHT_MAX = 4;
export function bakeRoad(layout, faces, { N, size, lamps, half, basin }) {
  const len = (a, c) => Math.sqrt(a * a + c * c), px = size / N, light = new Float32Array(N * N * 3), out = new Uint8Array(N * N * 4), at = (i) => (i + 0.5) * px - size / 2, idx = (m) => Math.floor((m + size / 2) / px);
  const boxes = layout.map(([x, z, w, d, h]) => [x - w / 2, x + w / 2, z - d / 2, z + d / 2, h]), cover = boxes.filter((b) => b[4] < 4);
  // every lit pane is three small lamps in a row; each reaches 13 m
  const R = 13;
  for (const f of faces) for (const c of f.cells) {
    if (!c.lit) continue;
    const y = (c.v0 + c.v1) / 2, area = (c.u1 - c.u0) * (c.v1 - c.v0) / 3, power = c.lit * area * 0.62;
    for (let k = 0; k < 3; k++) {
      const u = c.u0 + (c.u1 - c.u0) * (k + 0.5) / 3, x = f.ox + f.rx * u, z = f.oz + f.rz * u;
      const near = cover.filter((b) => b[0] < x + R && b[1] > x - R && b[2] < z + R && b[3] > z - R);
      for (let j = Math.max(0, idx(z - R)); j <= Math.min(N - 1, idx(z + R)); j++) for (let i = Math.max(0, idx(x - R)); i <= Math.min(N - 1, idx(x + R)); i++) {
        const dx = at(i) - x, dz = at(j) - z, out1 = dx * f.nx + dz * f.nz; if (out1 <= 0) continue;
        const d2 = dx * dx + dz * dz + y * y, r = len(dx, dz); if (r > R) continue;
        const e = power * y * (out1 + 0.25) / (d2 * d2) * (1 - r / R) * 7.5; if (e < 0.002) continue;
        if (near.length && near.some((b) => hitsBox(at(i), 0.02, at(j), x + f.nx * 0.05, y, z + f.nz * 0.05, b))) continue;
        const o = (j * N + i) * 3; light[o] += e * c.color[0]; light[o + 1] += e * c.color[1]; light[o + 2] += e * c.color[2];
      }
    }
  }
  const solid = boxes.concat([[-half - 4, half + 4, -half - 4, -half, 8], [-half - 4, half + 4, half, half + 4, 8], [-half - 4, -half, -half, half, 8], [half, half + 4, -half, half, 8]]);
  const AMBIENT = 0.3;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = at(i), z = at(j), o = j * N + i; let open = 1, contact = 1;
    for (const b of solid) {
      const dx = Math.max(b[0] - x, 0, x - b[1]), dz = Math.max(b[2] - z, 0, z - b[3]), dd = dx * dx + dz * dz; if (dd > 256) continue; const d = Math.sqrt(dd);
      open *= 1 - 0.5 * (1 - d / len(d, b[4])); if (d < 4) contact *= 1 - 0.55 * Math.exp(-d / 0.4);
    }
    const fd = Math.max(0, len(x - basin.x, z - basin.z) - basin.r); if (fd < 4) contact *= 1 - 0.6 * Math.exp(-fd / 0.45);
    let all = 0, seen = 0;
    for (const [lx, lz] of lamps) {
      const r = len(x - lx, z - lz); if (r < 2) contact *= 1 - 0.5 * Math.exp(-r / 0.22); if (r > 25) continue;
      const d = len(r, 7), e = Math.pow(d, -1.6) * 34 * (7 / d) * Math.pow(Math.max(0, 1 - Math.pow(d / 26, 4)), 2); all += e;
      if (!boxes.some((b) => hitsBox(x, 0.02, z, lx, 7, lz, b))) seen += e;
    }
    out[o * 4 + 3] = Math.round(255 * Math.min(1, contact * (AMBIENT * open + seen) / (AMBIENT + all)));
    for (let k = 0; k < 3; k++) out[o * 4 + k] = Math.round(255 * Math.sqrt(Math.min(1, light[o * 3 + k] * (0.5 + 0.5 * contact) / LIGHT_MAX)));
  }
  return out;
}

/* ---------- painted sheets ---------- */
function sheets(size) {
  const rnd = seeded(0x2f6b91), mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.scale(size / 1024, size / 1024); return [c, g]; };
  const [ca, a] = mk(), [ce, e] = mk(), [cr, r] = mk(), box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  box(a, '#777', 0, 0, 1024, 1024); box(e, '#000', 0, 0, 1024, 1024); box(r, '#d0d0d0', 0, 0, 1024, 1024);
  for (let i = 0; i < 8; i++) { // shopfronts, 256 x 200
    const x = (i % 4) * 256, y = Math.floor(i / 4) * 200, cool = i === 2 || i === 5;
    if (i === 7) { box(a, '#4b4f54', x, y, 256, 200); for (let q = 0; q < 200; q += 9) { box(a, '#2b2e32', x, y + q, 256, 3); box(a, '#5d6268', x, y + q + 3, 256, 2); } box(a, '#23262a', x + 112, y + 180, 32, 8); continue; }
    box(a, '#17191c', x, y, 256, 200); box(r, '#1c1c1c', x + 6, y + 6, 244, 176);
    if (i === 6) { const g = a.createLinearGradient(x, y, x + 256, y + 200); g.addColorStop(0, '#1b2530'); g.addColorStop(1, '#080b10'); a.fillStyle = g; a.fillRect(x + 6, y + 6, 244, 176); }
    else { // a lit room: back wall, ceiling strip, shelves and goods in silhouette, brighter towards the top
      const c = cool ? ['#dff0ff', '#8fb6d6', '#3f5a70'] : ['#ffe6b8', '#e0a055', '#6b3f1c'];
      const g = e.createLinearGradient(0, y, 0, y + 184); g.addColorStop(0, c[0]); g.addColorStop(0.35, c[1]); g.addColorStop(1, c[2]); e.fillStyle = g; e.fillRect(x + 6, y + 6, 244, 176);
      box(e, cool ? '#fff' : '#fff3d8', x + 20, y + 14, 216, 5);
      for (let s = 0; s < 3; s++) { const sy = y + 62 + s * 34; box(e, 'rgba(20,10,6,.75)', x + 10, sy, 150, 3); for (let q = x + 12; q < x + 154;) { const w = 5 + rnd() * 12, h = 8 + rnd() * 18; box(e, `rgba(${20 + rnd() * 120 | 0},${14 + rnd() * 70 | 0},${10 + rnd() * 60 | 0},.72)`, q, sy - h, w, h); q += w + 1 + rnd() * 7; } }
      box(e, 'rgba(12,8,6,.8)', x + 10, y + 146, 150, 36); // counter
      if (i % 2) { box(e, 'rgba(10,6,4,.85)', x + 128, y + 92, 14, 60); e.fillStyle = 'rgba(10,6,4,.85)'; e.beginPath(); e.arc(x + 135, y + 84, 9, 0, 7); e.fill(); }
      a.globalAlpha = 0.3; a.drawImage(ce, x * size / 1024, y * size / 1024, 256 * size / 1024, 200 * size / 1024, x, y, 256, 200); a.globalAlpha = 1;
    }
    for (const g of [a, e]) { const k = g === a ? '#24282c' : '#000'; box(g, k, x, y, 256, 6); box(g, k, x, y + 180, 256, 20); box(g, k, x, y, 6, 200); box(g, k, x + 250, y, 6, 200); box(g, k, x + 168, y, 7, 200); box(g, k, x + 175, y + 40, 75, 5); box(g, k, x + 86, y, 4, 184); }
    box(a, '#8d8f8f', x + 182, y + 104, 4, 26); // door pull
  }
  for (let i = 0; i < 8; i++) { // sash windows, 128 x 160
    const x = i * 128, y = 400, warm = i < 4, lit = i < 5; box(a, '#2d3236', x, y, 128, 160); box(r, '#181818', x + 6, y + 6, 116, 148);
    const g = a.createLinearGradient(x, y, x + 128, y + 160); g.addColorStop(0, '#1d2833'); g.addColorStop(1, '#090c11'); a.fillStyle = g; a.fillRect(x + 6, y + 6, 116, 148);
    if (lit) { const c = warm ? ['#ffdca0', '#d08f48', '#7d4f26'] : ['#cfe6ff', '#86aed2', '#486680'], q = e.createLinearGradient(0, y, 0, y + 160); q.addColorStop(0, c[1]); q.addColorStop(0.4, c[0]); q.addColorStop(1, c[2]); e.fillStyle = q; e.fillRect(x + 6, y + 6, 116, 148);
      if (i === 1 || i === 4) for (let s = 0; s < 80; s += 7) box(e, 'rgba(20,10,4,.5)', x + 6, y + 6 + s, 116, 3); // blinds
      if (i === 0 || i === 2) for (const s of [6, 92]) for (let q2 = 0; q2 < 30; q2 += 6) box(e, `rgba(90,40,20,${0.45 + (q2 % 12) / 40})`, x + s + q2, y + 6, 6, 148); // curtains
      if (i === 3) { box(e, 'rgba(14,8,4,.8)', x + 20, y + 112, 60, 42); box(e, 'rgba(14,8,4,.8)', x + 88, y + 70, 5, 84); } }
    else if (i === 6) box(a, 'rgba(120,116,104,.35)', x + 6, y + 6, 116, 64);
    for (const g2 of [a, e]) { const k = g2 === a ? '#30363a' : '#000'; box(g2, k, x + 61, y, 6, 160); box(g2, k, x, y + 76, 128, 7); }
  }
  SHOPS.forEach((t, i) => { // fascia signs, 340 x 56, two columns
    const x = (i % 2) * 344, y = 566 + Math.floor(i / 2) * 60, tone = ['#3a1512', '#123026', '#14203c', '#33240f', '#2a2d31', '#0f2c36'][i]; box(a, tone, x, y, 340, 56); box(r, '#909090', x, y, 340, 56);
    for (const g of [a, e]) { g.font = '700 38px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = g === a ? '#efe3c8' : i === 2 || i === 5 ? '#7fb4d8' : '#c98f4e'; g.fillText(t, x + 170, y + 30); }
  });
  const swatch = (i, c, spread) => { const x = 700 + (i % 5) * 64, y = 568 + Math.floor(i / 5) * 64; box(a, c, x, y, 60, 60); for (let k = 0; k < 260; k++) { box(a, rnd() < 0.5 ? `rgba(0,0,0,${rnd() * spread})` : `rgba(255,255,255,${rnd() * spread})`, x + rnd() * 57, y + rnd() * 57, 2 + rnd() * 2, 2); } };
  swatch(0, '#8a8174', 0.12); swatch(1, '#2b2d31', 0.1); swatch(2, '#6d7378', 0.08); swatch(3, '#4a3626', 0.2); swatch(4, '#1a1c1f', 0.08); swatch(5, '#5c1d18', 0.08); swatch(6, '#1c4032', 0.08);
  // condenser front: louvres
  { const x = 0, y = 760; box(a, '#73797d', x, y, 128, 96); for (let q = 8; q < 88; q += 7) box(a, '#34383b', x + 8, y + q, 112, 4); }
  return { albedo: ca, glow: ce, rough: cr };
}
const cellUV = (x, y, w, h, inset = 1.5) => [(x + inset) / 1024, 1 - (y + h - inset) / 1024, (x + w - inset) / 1024, 1 - (y + inset) / 1024];
const shopUV = (i) => cellUV((i % 4) * 256, Math.floor(i / 4) * 200, 256, 200), windowUV = (i) => cellUV(i * 128, 400, 128, 160), fasciaUV = (i) => cellUV((i % 2) * 344, 566 + Math.floor(i / 2) * 60, 340, 56);
const swatchUV = (i) => cellUV(700 + (i % 5) * 64, 568 + Math.floor(i / 5) * 64, 60, 60, 6), STONE = swatchUV(0), ROOF = swatchUV(1), METAL = swatchUV(2), WOOD = swatchUV(3), DARK = swatchUV(4), RED = swatchUV(5), GREEN = swatchUV(6), LOUVRE = cellUV(0, 760, 128, 96);

function brickSheets(size) { // 4 m x 4 m, repeats: 56 courses would shimmer, so 28 double courses
  const rnd = seeded(0x4b43ac1d), k = size / 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.scale(k, k); return [c, g]; };
  const [ca, a] = mk(), [cb, b] = mk(), H = 512 / 40, W = 512 / 16; a.fillStyle = '#4a3a32'; a.fillRect(0, 0, 512, 512); b.fillStyle = '#666'; b.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 40; row++) for (let i = -1; i < 16; i++) {
    const x = i * W + (row % 2) * W / 2, y = row * H, v = 0.72 + rnd() * 0.42, dark = rnd() < 0.12; if (i < 0 && !(row % 2)) continue;
    a.fillStyle = `rgb(${(dark ? 84 : 134) * v | 0},${(dark ? 62 : 72) * v | 0},${(dark ? 54 : 54) * v | 0})`; b.fillStyle = `rgb(${190 + rnd() * 40 | 0},0,0)`;
    for (const g of [a, b]) { g.fillRect(x + 1, y + 1, W - 2, H - 2); if (i === 15 && row % 2) g.fillRect(x - 512 + 1, y + 1, W - 2, H - 2); }
  }
  a.globalAlpha = 0.16; for (let i = 0; i < 26; i++) { const x = rnd() * 512, w = 6 + rnd() * 22, y = rnd() * 400, g = a.createLinearGradient(0, y, 0, y + 110); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); a.fillStyle = g; a.fillRect(x, y, w, 110); }
  return { albedo: ca, bump: cb };
}

/* ---------- geometry: two growing lists of quads ---------- */
class Quads {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.i = []; }
  /** four corners, anticlockwise seen from the front; uv = [u0, v0, u1, v1]; shade per corner or one number */
  add(a, b, c, d, n, uv, s = 1) {
    const o = this.p.length / 3, S = Array.isArray(s) ? s : [s, s, s, s];
    this.p.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) { this.n.push(...n); this.c.push(S[k], S[k], S[k]); }
    this.t.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  geometry(THREE) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}

/** The buildings as two quad lists (pure; tested). fine = brackets, sills and more roof detail. */
export function buildBlocks(layout, faces, fine) {
  const brick = new Quads(), trim = new Quads();
  const ao = (v, h) => (0.42 + 0.58 * Math.min(1, v / 1.3)) * (v > h - 1 ? 0.72 : 1);
  for (const f of faces) {
    const n = [f.nx, 0, f.nz], P = (u, v, o = 0) => [f.ox + f.rx * u + f.nx * o, v, f.oz + f.rz * u + f.nz * o];
    const wall = (u0, v0, u1, v1) => { if (u1 - u0 > 1e-4 && v1 - v0 > 1e-4) brick.add(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), n, [u0 / 4, v0 / 4, u1 / 4, v1 / 4], [ao(v0, f.h), ao(v0, f.h), ao(v1, f.h), ao(v1, f.h)]); };
    /** a box standing out from the wall: front, top, bottom and both ends */
    const bar = (u0, v0, u1, v1, out, uv, s = 1, front = uv) => {
      trim.add(P(u0, v0, out), P(u1, v0, out), P(u1, v1, out), P(u0, v1, out), n, front, s); trim.add(P(u0, v1, out), P(u1, v1, out), P(u1, v1), P(u0, v1), [0, 1, 0], uv, s);
      trim.add(P(u0, v0), P(u1, v0), P(u1, v0, out), P(u0, v0, out), [0, -1, 0], uv, s * 0.5); trim.add(P(u0, v0), P(u0, v0, out), P(u0, v1, out), P(u0, v1), [-f.rx, 0, -f.rz], uv, s * 0.8); trim.add(P(u1, v0, out), P(u1, v0), P(u1, v1), P(u1, v1, out), [f.rx, 0, f.rz], uv, s * 0.8);
    };
    const opening = (c, a0, b0, a1, b1) => { // cell a..b with a hole; the glass sits back in the wall
      wall(a0, b0, a1, c.v0); wall(a0, c.v1, a1, b1); wall(a0, c.v0, c.u0, c.v1); wall(c.u1, c.v0, a1, c.v1);
      const shop = c.kind === 'shop', back = shop ? -0.34 : -0.2, s = shop && c.lit ? 0.9 : 0.55;
      trim.add(P(c.u0, c.v0, back), P(c.u1, c.v0, back), P(c.u1, c.v1, back), P(c.u0, c.v1, back), n, shop ? shopUV(c.cell) : windowUV(c.cell));
      const r = shop ? DARK : STONE; trim.add(P(c.u0, c.v0), P(c.u0, c.v0, back), P(c.u0, c.v1, back), P(c.u0, c.v1), [f.rx, 0, f.rz], r, s); trim.add(P(c.u1, c.v0, back), P(c.u1, c.v0), P(c.u1, c.v1), P(c.u1, c.v1, back), [-f.rx, 0, -f.rz], r, s);
      trim.add(P(c.u0, c.v0), P(c.u1, c.v0), P(c.u1, c.v0, back), P(c.u0, c.v0, back), [0, 1, 0], STONE, s); trim.add(P(c.u0, c.v1, back), P(c.u1, c.v1, back), P(c.u1, c.v1), P(c.u0, c.v1), [0, -1, 0], r, s * 0.6);
    };
    const at = new Map(f.cells.map((c) => [c.kind + c.bay + '/' + (c.floor ?? ''), c]));
    for (let i = 0; i < f.bays; i++) {
      const a0 = i * f.bay, a1 = a0 + f.bay, c = at.get('shop' + i + '/'), mid = (a0 + a1) / 2, sign = f.signed && f.h < 5 && Math.abs(mid - f.len / 2) < 5;
      opening(c, a0, 0, a1, G);
      if (!sign) { bar(c.u0 - 0.1, 2.84, c.u1 + 0.1, 3.3, 0.14, DARK, 1, c.cell < 6 ? fasciaUV(c.cell) : DARK);
        if (c.lit && (i + f.block) % 3 === 0) { const w = c.cell % 2 ? GREEN : RED, u0 = c.u0 - 0.05, u1 = c.u1 + 0.05, l = Math.hypot(0.75, 0.42); // awning
          trim.add(P(u0, 2.42, 0.8), P(u1, 2.42, 0.8), P(u1, 2.84, 0.04), P(u0, 2.84, 0.04), [f.nx * 0.42 / l, 0.75 / l, f.nz * 0.42 / l], w); trim.add(P(u0, 2.84, 0.03), P(u1, 2.84, 0.03), P(u1, 2.42, 0.79), P(u0, 2.42, 0.79), [f.nx * -0.42 / l, -0.75 / l, f.nz * -0.42 / l], w, 1.3); trim.add(P(u0, 2.24, 0.8), P(u1, 2.24, 0.8), P(u1, 2.42, 0.8), P(u0, 2.42, 0.8), n, w); } }
      let v = G;
      for (let k = 0; k < f.floors; k++) { const q = at.get('window' + i + '/' + k), t = v + f.fh; if (q) { opening(q, a0, v, a1, t); if (fine) { bar(q.u0 - 0.12, q.v0 - 0.12, q.u1 + 0.12, q.v0, 0.1, STONE); bar(q.u0 - 0.1, q.v1, q.u1 + 0.1, q.v1 + 0.16, 0.05, STONE); } } else wall(a0, v, a1, t); v = t; }
      wall(a0, v, a1, f.h);
      if (fine) for (let u = a0 + 0.4; u < a1; u += 0.8) if (f.h > 5) bar(u - 0.07, f.h - 0.55, u + 0.07, f.h - 0.32, 0.22, STONE, 0.8);
    }
    if (f.floors) bar(0, G, f.len, G + 0.16, 0.08, STONE); // storey band
    if (!(f.signed && f.h < 5)) bar(-0.12, f.h - 0.68, f.len + 0.12, f.h - 0.55, 0.12, STONE, 0.9); 
    bar(-0.3, f.h - 0.32, f.len + 0.3, f.h, 0.3, STONE); // cornice, two steps
  }
  // roofs: membrane, then equipment well back from the edge
  const box = (x0, x1, y0, y1, z0, z1, uv, side = uv) => {
    trim.add([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], uv); trim.add([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], side, 0.85); trim.add([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], side, 0.85);
    trim.add([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], side, 0.85); trim.add([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], side, 0.85);
  };
  layout.forEach(([x, z, w, d, h], b) => {
    if (h < 4) return;
    trim.add([x - w / 2, h, z + d / 2], [x + w / 2, h, z + d / 2], [x + w / 2, h, z - d / 2], [x - w / 2, h, z - d / 2], [0, 1, 0], ROOF, 0.9);
    const s = x < 0 ? 1 : -1;
    box(x - 1.2, x + 1.2, h, h + 0.9, z - d * 0.3 - 0.8, z - d * 0.3 + 0.8, METAL, LOUVRE); box(x + s * w * 0.26 - 0.8, x + s * w * 0.26 + 0.8, h, h + 0.8, z + d * 0.22 - 0.7, z + d * 0.22 + 0.7, METAL, LOUVRE);
    if (h < 5) return;
    { const bx = x - s * w * 0.24, bz = z + d * 0.1; box(bx - 1.3, bx + 1.3, h, h + 2.3, bz - 1.6, bz + 1.6, ROOF, STONE); box(bx - 1.45, bx + 1.45, h + 2.3, h + 2.42, bz - 1.75, bz + 1.75, DARK); }
    if (h > 8) { // water tank on legs
      const tx = x + s * w * 0.2, tz = z - d * 0.12, r = 1.45, y0 = h + 1.7, y1 = h + 4.1, K = fine ? 14 : 9; for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(tx + a - 0.08, tx + a + 0.08, h, y0, tz + c - 0.08, tz + c + 0.08, DARK);
      for (let k = 0; k < K; k++) { const p = k / K * Math.PI * 2, q = (k + 1) / K * Math.PI * 2, m = (p + q) / 2, A = [tx + Math.sin(p) * r, tz + Math.cos(p) * r], B = [tx + Math.sin(q) * r, tz + Math.cos(q) * r];
        trim.add([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], [Math.sin(m), 0, Math.cos(m)], WOOD, k % 2 ? 1 : 0.86); trim.add([A[0], y1, A[1]], [B[0], y1, B[1]], [tx, y1 + 0.8, tz], [tx, y1 + 0.8, tz], [Math.sin(m) * 0.5, 0.87, Math.cos(m) * 0.5], DARK); }
    }
    if (fine) for (let k = 0; k < 3; k++) { const vx = x - w * 0.36 + k * 1.1, vz = z + d * 0.38 - (b % 2) * 1.4; box(vx - 0.12, vx + 0.12, h, h + 0.8, vz - 0.12, vz + 0.12, METAL); }
  });
  return { brick, trim };
}

/* ---------- the lit panes as one strip, for the mirror in the wet road ---------- */
const STRIP = [2048, 64], STRIP_H = 9, PER_M = 5;
function paneStrip(faces, glow, size) {
  const c = document.createElement('canvas'); c.width = STRIP[0]; c.height = STRIP[1]; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); let at = 4;
  for (const f of faces) { f.strip = at;
    for (const q of f.cells) if (q.lit) { const shop = q.kind === 'shop', s = size / 1024, y = (v) => STRIP[1] * (1 - v / STRIP_H); g.drawImage(glow, (shop ? (q.cell % 4) * 256 : q.cell * 128) * s, (shop ? Math.floor(q.cell / 4) * 200 : 400) * s, (shop ? 256 : 128) * s, (shop ? 200 : 160) * s, at + q.u0 * PER_M, y(q.v1), (q.u1 - q.u0) * PER_M, y(q.v0) - y(q.v1)); }
    at += Math.ceil(f.len * PER_M) + 8; }
  return c;
}

/** Shares the baked light (and on desktop the mirrored panes) with the road's own material. */
function lightRoad(THREE, mat, map, size, faces, strip, cover) {
  const blocks = [...new Set(faces.map((f) => f.block))].map((b) => faces.filter((f) => f.block === b));
  const U = { kcLow: { value: cover.map(([x, z, w, d]) => new THREE.Vector4(x - w / 2, x + w / 2, z - d / 2, z + d / 2)) }, kcLowTop: { value: cover.map((c) => c[4]) }, kcRoad: { value: map }, kcStrip: { value: strip }, kcBox: { value: blocks.map((q) => { const e = q.find((f) => f.nx === 1), w = q.find((f) => f.nx === -1), s = q.find((f) => f.nz === 1), n = q.find((f) => f.nz === -1); return new THREE.Vector4(w.ox, e.ox, n.oz, s.oz); }) }, kcTop: { value: blocks.map((q) => q[0].h) }, kcFace: { value: blocks.map((q) => new THREE.Vector4(q[0].strip || 0, q[1].strip || 0, q[2].strip || 0, q[3].strip || 0)) } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 kcW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n kcW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    const mirror = strip ? `
      vec3 kcV = normalize(kcW - cameraPosition), kcN = normalize(mix(vec3(0.0, 1.0, 0.0), inverseTransformDirection(normal, viewMatrix), 0.22)), kcR = reflect(kcV, kcN);
      if (kcR.y > 0.0) { float best = 90.0, side = 0.0, seen = 1.0; vec2 kcUV = vec2(-1.0);
        for (int i = 0; i < ${blocks.length}; i++) { vec4 b = kcBox[i]; float t; vec3 h; vec4 fs = kcFace[i];
          t = ((kcR.x > 0.0 ? b.x : b.y) - kcW.x) / (abs(kcR.x) < 1e-4 ? 1e-4 : kcR.x); if (t > 0.0 && t < best) { h = kcW + kcR * t; if (h.z > b.z && h.z < b.w && h.y < kcTop[i]) { best = t; side = min(h.z - b.z, b.w - h.z); kcUV = vec2(kcR.x > 0.0 ? fs.w + (h.z - b.z) * ${PER_M}.0 : fs.y + (b.w - h.z) * ${PER_M}.0, h.y); } }
          t = ((kcR.z > 0.0 ? b.z : b.w) - kcW.z) / (abs(kcR.z) < 1e-4 ? 1e-4 : kcR.z); if (t > 0.0 && t < best) { h = kcW + kcR * t; if (h.x > b.x && h.x < b.y && h.y < kcTop[i]) { best = t; side = min(h.x - b.x, b.y - h.x); kcUV = vec2(kcR.z > 0.0 ? fs.z + (b.y - h.x) * ${PER_M}.0 : fs.x + (h.x - b.x) * ${PER_M}.0, h.y); } } }
        if (kcUV.x >= 0.0) for (int i = 0; i < ${cover.length}; i++) { vec4 b = kcLow[i]; vec3 inv = 1.0 / (abs(kcR) + 1e-4) * vec3(kcR.x < 0.0 ? -1.0 : 1.0, 1.0, kcR.z < 0.0 ? -1.0 : 1.0); // cover hides what is behind it
          vec2 p = (b.xz - kcW.xz) * inv.xz, q = (b.yw - kcW.xz) * inv.xz, lo = min(p, q), hi = max(p, q); float t0 = max(max(lo.x, lo.y), 0.0), t1 = min(hi.x, hi.y); if (t0 < t1 && t0 < best) { float soft = 0.4 + t0 * 0.09; seen *= 1.0 - smoothstep(0.0, soft, t1 - t0) * smoothstep(0.0, soft * 0.5, kcLowTop[i] - t0 * kcR.y); } }
        if (kcUV.x >= 0.0) { float wet = 1.0 - roughnessFactor, lod = clamp(log2(1.0 + best * (0.12 + roughnessFactor)), 0.0, 4.0);
          vec3 pane = textureLod(kcStrip, vec2(kcUV.x / ${STRIP[0]}.0, kcUV.y / ${STRIP_H}.0), lod).rgb; float fres = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(-kcV, kcN)), 4.0);
          outgoingLight += pane * fres * (0.12 + 1.6 * wet * wet) * kcL.a * seen * smoothstep(0.0, 0.4 + best * 0.09, side); // a rough road has no crisp building corner in it
          } }` : '';
    sh.fragmentShader = `varying vec3 kcW; uniform sampler2D kcRoad; uniform sampler2D kcStrip; uniform vec4 kcBox[${blocks.length}]; uniform vec4 kcFace[${blocks.length}]; uniform float kcTop[${blocks.length}]; uniform vec4 kcLow[${cover.length}]; uniform float kcLowTop[${cover.length}];\n` + sh.fragmentShader.replace('#include <opaque_fragment>', `{ vec4 kcL = texture2D(kcRoad, kcW.xz / ${size.toFixed(1)} + 0.5); outgoingLight = outgoingLight * kcL.a + (diffuseColor.rgb + 0.02) * kcL.rgb * kcL.rgb * ${LIGHT_MAX.toFixed(1)};${mirror} }\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'kc-road' + (strip ? '-mirror' : ''); mat.needsUpdate = true;
}

/* ---------- soft shadows under characters: one draw for all of them ---------- */
function groundShadows(THREE, scene, lamps, max = 96) {
  const base = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position);
  const put = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), turn = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); put.setUsage(THREE.DynamicDrawUsage); turn.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aPut', put); g.setAttribute('aTurn', turn); g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { fog: { value: scene.fog.density } },
    vertexShader: 'attribute vec4 aPut; attribute vec4 aTurn; varying vec2 vP; varying float vA; varying float vD; void main() { vP = position.xz; vA = aTurn.z; vec2 q = vec2(position.x * aPut.z, position.z * aPut.w); vec2 w = vec2(q.x * aTurn.y + q.y * aTurn.x, -q.x * aTurn.x + q.y * aTurn.y) + aPut.xy; vec4 m = viewMatrix * vec4(w.x, 0.02, w.y, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float fog; varying vec2 vP; varying float vA; varying float vD; void main() { float d = 1.0 - smoothstep(0.0, 1.0, length(vP)); gl_FragColor = vec4(0.0, 0.0, 0.0, d * vA * exp(-fog * fog * vD * vD)); }' });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'kc-ground-shadows'; mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh); let n = 0;
  const one = (x, z, w, l, yaw, a) => { if (n >= max) return; put.setXYZW(n, x, z, w, l); turn.setXYZW(n, Math.sin(yaw), Math.cos(yaw), a, 0); n++; };
  return { mesh,
    begin() { n = 0; },
    standing(x, z, h) { one(x, z, 0.42 * h / 1.8, 0.42 * h / 1.8, 0, 0.8); let best = null, bd = 20; for (const l of lamps) { const d = Math.hypot(x - l[0], z - l[1]); if (d < bd) { bd = d; best = l; } }
      if (best && bd > 0.3) { const len = Math.min(4.5, h * bd / (7 - h)) / 2 + 0.25, k = Math.max(0, 1 - bd / 20), ux = (x - best[0]) / bd, uz = (z - best[1]) / bd; one(x + ux * (len - 0.2), z + uz * (len - 0.2), 0.36, len, Math.atan2(ux, uz), 0.62 * k); } },
    lying(x, z, h) { one(x, z - h / 2, 0.55, h * 0.62, 0, 0.75); }, small(x, z) { one(x, z, 0.5, 0.5, 0, 0.6); },
    end() { g.instanceCount = n; mesh.visible = n > 0; if (n) { put.needsUpdate = turn.needsUpdate = true; } } };
}

/** Builds it all. fine = desktop. Returns { ms, triangles, update({ crew, remotes, pickups }) }. */
export function createStreet({ THREE, scene, layout, half, size, road, lamps, basin, anisotropy = 4, fine = true }) {
  const t0 = performance.now(), faces = streetPlan(layout), S = fine ? 1024 : 512, { brick, trim } = buildBlocks(layout, faces, fine), art = sheets(S), wall = brickSheets(S / 2);
  const tex = (c, srgb, repeat) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy; return t; };
  const brickMat = new THREE.MeshStandardMaterial({ map: tex(wall.albedo, true, true), roughness: 0.88, metalness: 0.02, vertexColors: true, ...(fine ? { bumpMap: tex(wall.bump, false, true), bumpScale: 1.6 } : {}) });
  const trimMat = new THREE.MeshStandardMaterial({ map: tex(art.albedo, true), emissive: 0xffffff, emissiveMap: tex(art.glow, true), emissiveIntensity: 1.25, roughness: 1, roughnessMap: tex(art.rough, false), metalness: 0.05, vertexColors: true, envMapIntensity: 1.1 });
  const add = (q, mat, name) => { const m = new THREE.Mesh(q.geometry(THREE), mat); m.name = name; m.matrixAutoUpdate = false; scene.add(m); return m; };
  add(brick, brickMat, 'kc-facade'); add(trim, trimMat, 'kc-facade-trim');
  // the cyan lines keep their place, as an edge rather than a glowing lid (against a cover block the old lid filled the whole screen)
  const neon = new Quads(), U = [0, 0, 1, 1];
  for (const [x, z, w, d, h] of layout) {
    const tall = h >= 4, e = tall ? 0.31 : 0.02, k = tall ? 0.12 : 0.025, y0 = tall ? h : h - 0.005, y1 = tall ? h + 0.12 : h + 0.045, X = w / 2 + e, Z = d / 2 + e;
    for (const [x0, x1, z0, z1] of [[x - X, x + X, z + Z - k, z + Z], [x - X, x + X, z - Z, z - Z + k], [x - X, x - X + k, z - Z + k, z + Z - k], [x + X - k, x + X, z - Z + k, z + Z - k]]) {
      neon.add([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], U); neon.add([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], U); neon.add([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], U);
      neon.add([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], U); neon.add([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], U);
    }
  }
  add(neon, new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 2.2, toneMapped: false }), 'kc-neon');
  const N = fine ? 768 : 512, map = new THREE.DataTexture(bakeRoad(layout, faces, { N, size, lamps, half, basin }), N, N, THREE.RGBAFormat); map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = anisotropy; map.needsUpdate = true;
  let strip = null; if (fine) { strip = tex(paneStrip(faces, art.glow, S), true); strip.flipY = true; }
  lightRoad(THREE, road, map, size, faces, strip, layout.filter((b) => b[4] < 4));
  const under = groundShadows(THREE, scene, lamps);
  return { ms: Math.round(performance.now() - t0), triangles: (brick.i.length + trim.i.length + neon.i.length) / 3, faces,
    update({ crew = [], remotes = [], pickups = [] }) {
      under.begin(); for (const c of crew) if (c.down) under.lying(c.x, c.z, c.h); else under.standing(c.x, c.z, c.h);
      for (const r of remotes) if (r.mesh.visible) under.standing(r.x, r.z, 1.8); for (const p of pickups) under.small(p.x, p.z); under.end();
    } };
}
