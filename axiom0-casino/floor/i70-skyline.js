/**
 * I-70 KANSAS CITY SKYLINE — an invented downtown in the city's manner: stepped stone towers, brick lofts, glass and concrete slabs.
 * No real building, sign or logo. Every wall is numbers, and the windows are painted here on one sheet (a second one at night for
 * the lights). The whole city is one mesh and one draw, the same on phones with a smaller sheet. Looks only: it stands well off the road.
 */
export const BAY = 3.6, FLOOR = 4, SHEET = Object.freeze({ size: 1024, bays: 8, floors: 12, tiles: Object.freeze({
  stoneA: [0, 0, 256, 512], glassA: [256, 0, 256, 512], brickA: [512, 0, 256, 512], slabA: [768, 0, 256, 512], stoneB: [0, 512, 256, 512], glassB: [256, 512, 256, 512], brickB: [512, 512, 256, 512],
  crown: [768, 512, 256, 192], shops: [768, 704, 256, 128], plain: [768, 832, 128, 192], beacon: [896, 832, 128, 192] }) });
/** The paved blocks downtown stands on: the only thing trees must keep off. */
export const GROUND = Object.freeze({ x: 158, z: -186, yaw: 0, w: 336, d: 178 });
const CREAM = [1, 0.95, 0.85], GREY = [0.86, 0.88, 0.9], BUFF = [0.98, 0.86, 0.7], RED = [1, 0.9, 0.86], BLUE = [0.86, 0.96, 1], GREEN = [0.84, 1, 0.95];
/** x, z = middle; w (east-west) by d; tiers = [share of the width kept, height it reaches]; sides: 4 = square, more = rounded. */
export const BUILDINGS = Object.freeze([
  { x: 120, z: -205, w: 32, d: 28, wall: 'stone', tint: CREAM, tiers: [[1, 72], [0.8, 108], [0.6, 132], [0.4, 146]], crown: 1, mast: 16 },
  { x: 180, z: -188, w: 29, d: 29, wall: 'glass', tint: BLUE, tiers: [[1, 160]], cut: 5, slope: 14 },
  { x: 60, z: -218, w: 38, d: 18, wall: 'slab', tint: GREY, tiers: [[1, 112]], plant: 1 },
  { x: 228, z: -226, w: 27, d: 27, wall: 'stone', tint: BUFF, tiers: [[1, 84], [0.78, 108]], crown: 1, roof: 22 },
  { x: 86, z: -160, w: 25, d: 24, wall: 'glass', tint: GREEN, tiers: [[1, 84]], plant: 1 },
  { x: 150, z: -254, w: 30, d: 30, wall: 'slab', tint: CREAM, tiers: [[1, 124], [0.6, 132]], sides: 12 },
  { x: 268, z: -178, w: 32, d: 20, wall: 'stone', tint: GREY, tiers: [[1, 64], [0.7, 80]], plant: 1 },
  { x: 298, z: -228, w: 25, d: 23, wall: 'slab', tint: BUFF, tiers: [[1, 96]], plant: 1, mast: 9 },
  { x: 20, z: -240, w: 25, d: 23, wall: 'stone', tint: CREAM, tiers: [[1, 60], [0.74, 82], [0.5, 94]], mast: 8 },
  { x: 18, z: -178, w: 26, d: 20, wall: 'glass', tint: GREY, tiers: [[1, 68]], plant: 1 },
  { x: 207, z: -146, w: 24, d: 20, wall: 'brick', tint: RED, tiers: [[1, 44]], tank: 1 },
  { x: 142, z: -138, w: 27, d: 18, wall: 'brick', tint: BUFF, tiers: [[1, 32]], tank: 1 },
  { x: 58, z: -132, w: 25, d: 18, wall: 'brick', tint: RED, tiers: [[1, 28]] },
  { x: 104, z: -122, w: 21, d: 16, wall: 'brick', tint: GREY, tiers: [[1, 20]] },
  { x: 250, z: -128, w: 28, d: 18, wall: 'glass', tint: BLUE, tiers: [[1, 36]], plant: 1 },
  { x: 176, z: -124, w: 20, d: 16, wall: 'brick', tint: RED, tiers: [[1, 24]] },
  { x: 298, z: -140, w: 22, d: 20, wall: 'brick', tint: CREAM, tiers: [[1, 40]], tank: 1 },
]);
const fract = (v) => v - Math.floor(v), hash = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);

/** Every wall and roof as plain lists: position, normal, uv, color. */
export function buildCity() {
  const out = { position: [], normal: [], uv: [], color: [] }, S = SHEET.size;
  const quad = (p, uv, col) => { const [a, b, c] = p, u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const i of p.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) { out.position.push(...p[i]); out.normal.push(n[0] / l, n[1] / l, n[2] / l); out.uv.push(uv[i][0] / S, 1 - uv[i][1] / S); out.color.push(...col); } };
  const flat = (p, col, tile = 'plain') => { const [x, y, w, h] = SHEET.tiles[tile]; quad(p, p.map(() => [x + w / 2, y + h / 2]), col); };
  /** A wall from a to b (seen from outside, left to right), cut into whole windows; the picture never stretches more than half a bay. */
  function wall(a, b, y0, y1, kind, col, seed) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), one = kind === 'crown' || kind === 'shops', bays = Math.max(1, Math.round(L / BAY)), rows = one ? 1 : Math.max(1, Math.round((y1 - y0) / FLOOR)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], start = bays > 5 ? 0 : Math.floor(hash(seed) * (SHEET.bays - bays));
    for (let i = 0, k = 0; i < bays; k++) { const from = i ? 0 : start, n = Math.min(SHEET.bays - from, bays - i); for (let j = 0, r = 0; j < rows; r++) {
      const m = one ? 1 : Math.min(SHEET.floors, rows - j), pick = hash(seed + k * 7, r * 3 + 1), [x, y, w, h] = SHEET.tiles[one ? kind : kind === 'slab' ? 'slabA' : kind + (pick < 0.5 ? 'A' : 'B')], turn = fract(pick * 7) < 0.5, cw = w / SHEET.bays, ch = h / (one ? 1 : SHEET.floors), inset = one ? 1.5 : 0; let u0 = x + from * cw, u1 = u0 + n * cw; if (turn) [u0, u1] = [2 * x + w - u0, 2 * x + w - u1];
      const p = at(i / bays), q = at((i + n) / bays), lo = y0 + (y1 - y0) * j / rows, hi = y0 + (y1 - y0) * (j + m) / rows, v1 = y + h - inset, v0 = v1 - m * ch + inset * 2; quad([[p[0], lo, p[1]], [q[0], lo, q[1]], [q[0], hi, q[1]], [p[0], hi, p[1]]], [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], col); j += m; } i += n; }
  }
  /** Corners in order as seen from above, so that walls face outward. */
  const plan = (b, k) => { if (b.sides) return Array.from({ length: b.sides }, (_, i) => { const a = (i + 0.5) / b.sides * Math.PI * 2; return [b.x + Math.cos(a) * b.w / 2 * k, b.z - Math.sin(a) * b.d / 2 * k]; }); const w = b.w / 2 * k, d = b.d / 2 * k, c = b.cut || 0; return (c ? [[-w + c, d], [w - c, d], [w, d - c], [w, -d + c], [w - c, -d], [-w + c, -d], [-w, -d + c], [-w, d - c]] : [[-w, d], [w, d], [w, -d], [-w, -d]]).map(([x, z]) => [b.x + x, b.z + z]); };
  const each = (p, f) => p.forEach((a, i) => f(a, p[(i + 1) % p.length], i)), lid = (p, y, col) => { for (let i = 1; i + 1 < p.length; i++) flat([p[0], p[i], p[i + 1]].map(([x, z]) => [x, y, z]), col); };
  const box = (x, z, w, d, y0, y1, col, tile, sides) => { const p = plan({ x, z, w, d, sides }, 1); each(p, (a, b) => flat([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], col, tile)); lid(p, y1, col); };
  const ROOF = [0.3, 0.3, 0.31], LEAD = [0.42, 0.43, 0.45];
  BUILDINGS.forEach((b, n) => {
    let y = 5; const foot = plan(b, 1); each(foot, (p, q, i) => wall(p, q, 0, 5, 'shops', [1, 1, 1], n * 31 + i));
    b.tiers.forEach(([k, top], t) => {
      const p = plan(b, k), last = t === b.tiers.length - 1, lit = b.crown && last, tip = (q) => last && b.slope ? top + b.slope * (0.5 - (q[0] - b.x) / b.w) : top;
      each(p, (a, c, i) => { wall(a, c, y, top, lit ? 'crown' : b.wall, b.tint, n * 31 + t * 7 + i); if (last && b.slope) flat([[a[0], top, a[1]], [c[0], top, c[1]], [c[0], tip(c), c[1]], [a[0], tip(a), a[1]]], [0.42, 0.52, 0.6]); });
      if (!(last && b.slope)) { each(p, (a, c) => { const e = 1 + 0.35 / (b.w / 2 * k), o = ([x, z]) => [b.x + (x - b.x) * e, b.z + (z - b.z) * e], [a2, c2] = [o(a), o(c)], tone = b.tint.map((v) => v * (b.wall === 'glass' ? 0.4 : 0.74)); flat([[a2[0], top - 0.5, a2[1]], [c2[0], top - 0.5, c2[1]], [c2[0], top + 0.9, c2[1]], [a2[0], top + 0.9, a2[1]]], tone); flat([[c[0], top - 0.1, c[1]], [a[0], top - 0.1, a[1]], [a2[0], top + 0.9, a2[1]], [c2[0], top + 0.9, c2[1]]], tone); }); lid(p, top, ROOF); }
      else for (let i = 1; i + 1 < p.length; i++) flat([p[0], p[i], p[i + 1]].map((q) => [q[0], tip(q), q[1]]), [0.3, 0.36, 0.42]);
      y = top;
      if (last && b.roof) each(p, (a, c) => flat([[a[0], top, a[1]], [c[0], top, c[1]], [b.x, top + b.roof, b.z]], [0.3, 0.52, 0.45]));
    });
    const [k, top] = b.tiers.at(-1), w = b.w * k, d = b.d * k;
    if (b.plant) { box(b.x + w * 0.1, b.z, w * 0.5, d * 0.5, top, top + 4.5, LEAD); box(b.x - w * 0.3, b.z + d * 0.15, 4, 4, top, top + 2.6, ROOF); }
    if (b.tank) { const x = b.x - w * 0.22, z = b.z - d * 0.1; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(x + i * 1.3, z + j * 1.3, 0.3, 0.3, top, top + 3.4, [0.2, 0.18, 0.17]); box(x, z, 4.2, 4.2, top + 3.4, top + 7, [0.45, 0.33, 0.25], 'plain', 10); each(plan({ x, z, w: 4.6, d: 4.6, sides: 10 }, 1), (a, c) => flat([[a[0], top + 7, a[1]], [c[0], top + 7, c[1]], [x, top + 8.6, z]], [0.25, 0.22, 0.2])); box(b.x + w * 0.25, b.z, 5, 4, top, top + 3, LEAD); }
    if (b.mast) { box(b.x, b.z, 1.6, 1.6, top, top + b.mast * 0.55, LEAD); box(b.x, b.z, 0.6, 0.6, top + b.mast * 0.55, top + b.mast, LEAD); box(b.x, b.z, 1.5, 1.5, top + b.mast, top + b.mast + 1.5, [1, 1, 1], 'beacon', 6); }
  });
  const pave = (x0, x1, z0, z1, y, col) => flat([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], col); { const { x, z, w, d } = GROUND; pave(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0.08, [0.075, 0.077, 0.082]); }
  for (const b of BUILDINGS) pave(b.x - b.w / 2 - 4, b.x + b.w / 2 + 4, b.z - b.d / 2 - 4, b.z + b.d / 2 + 4, 0.2, [0.3, 0.295, 0.28]); // pavements; the streets are what is left between
  return { ...out, triangles: out.position.length / 9 };
}

/** k = pixels per sheet unit. lights = true paints what glows at night instead of what the sun shows. */
function paint(k, lights) {
  const c = document.createElement('canvas'); c.width = c.height = SHEET.size * k; const g = c.getContext('2d'); g.scale(k, k); const box = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, T = SHEET.tiles;
  const WALLS = { stone: ['#b9ab93', '#2a2620'], brick: ['#7d4a38', '#1d1210'], slab: ['#a5a39c', '#24252a'], glass: ['#4d6170', '#0c1420'] }, WARM = ['#ffd9a0', '#ffcb84', '#ffe6bd'], COOL = ['#dfeeff', '#f3f6ea', '#cfe2f4'];
  for (const [name, [x, y, w, h]] of Object.entries(T)) {
    const kind = name.replace(/[AB]$/, ''), wall = WALLS[kind]; if (!wall) continue; const cw = w / SHEET.bays, ch = h / SHEET.floors, n = name.charCodeAt(0) + (name.endsWith('B') ? 50 : 0); box(wall[lights ? 1 : 0], x, y, w, h);
    if (!lights && kind !== 'glass') { for (let i = 0; i < 500; i++) box(hash(i, n) < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)', x + hash(i, n + 1) * (w - 9), y + hash(i, n + 2) * (h - 3), 9, 3); }
    for (let f = 0; f < SHEET.floors; f++) { const busy = hash(f, n + 9) ** 2 * 0.75 + 0.06, tones = kind === 'slab' || kind === 'glass' && f % 3 ? COOL : WARM; for (let b = 0; b < SHEET.bays; b++) {
      const X = x + b * cw, Y = y + f * ch, on = hash(b * 3 + f * 17, n) < busy, [l, t, W, H] = kind === 'glass' ? [1.5, 3, cw - 3, ch - 6] : kind === 'slab' ? [2.5, 11, cw - 5, ch - 22] : kind === 'stone' ? [9, 8, cw - 18, ch - 17] : [6, 9, cw - 12, ch - 18];
      if (lights) { if (on) { g.globalAlpha = kind === 'glass' ? 0.25 + hash(b, f + n) * 0.5 : 0.55 + hash(b, f + n) * 0.45; if (kind === 'glass') { box(tones[(b * 5 + f * 3 + n) % 3], X + l, Y + t + 4, W, H * 0.5); box('rgba(90,120,160,.35)', X + l, Y + t + 4 + H * 0.5, W, H * 0.3); for (let i = 1; i < 3; i++) box('#0a101a', X + l + W * i / 3 - 1, Y + t, 2, H); } else box(tones[(b * 5 + f * 3 + n) % 3], X + l, Y + t, W, H); g.globalAlpha = 1; if (kind !== 'glass') box('rgba(20,14,8,.5)', X + l, Y + t, W, H * hash(f, b + n) * 0.5); } else box('#070a10', X + l, Y + t, W, H); }
      else { const v = hash(b + f * 9, n + 4), s = kind === 'glass' ? 70 + (1 - f / 12) * 40 + v * 26 : 30 + v * 34; box(`rgb(${s * 0.62 | 0},${s * 0.86 | 0},${s * 1.05 | 0})`, X + l, Y + t, W, H); box('rgba(255,255,255,.12)', X + l, Y + t, W, 3); if (kind === 'glass') for (let i = 1; i < 3; i++) box('rgba(20,30,40,.55)', X + l + W * i / 3 - 1, Y + t, 1.5, H); if (kind === 'brick') { box('#c0b19a', X + l - 1, Y + t + H, W + 2, 3); box('rgba(230,225,210,.5)', X + l + W / 2 - 1, Y + t, 2, H); } if (kind === 'stone') { box('#8c8070', X + l - 1, Y + t + H, W + 2, 6); box('rgba(255,250,235,.35)', X, Y, 3, ch); box('rgba(0,0,0,.18)', X + 3, Y, 2, ch); } if (kind === 'slab') box('rgba(0,0,0,.16)', X, Y + ch - 4, cw, 4); }
      if (lights && kind === 'stone') box('rgba(90,78,60,.35)', X, Y, 3, ch);
    } }
  }
  { const [x, y, w, h] = T.crown, s = g.createLinearGradient(0, y, 0, y + h); if (lights) { s.addColorStop(0, '#5a3a16'); s.addColorStop(0.6, '#d08c3a'); s.addColorStop(1, '#ffdc9a'); } else { s.addColorStop(0, '#cdbfa6'); s.addColorStop(1, '#b3a58d'); } g.fillStyle = s; g.fillRect(x, y, w, h); for (let b = 0; b < 8; b++) { box(lights ? 'rgba(30,14,4,.7)' : '#4a4f55', x + b * 32 + 10, y + 26, 12, h - 60); box(lights ? 'rgba(255,240,200,.25)' : 'rgba(255,255,255,.25)', x + b * 32, y, 4, h); } }
  { const [x, y, w, h] = T.shops; box(lights ? '#15120f' : '#6c655b', x, y, w, h); for (let b = 0; b < 8; b++) { const lit = hash(b, 77) < 0.7; box(lights ? (lit ? WARM[b % 3] : '#0a0a0c') : '#27313a', x + b * 32 + 3, y + 44, 26, h - 50); if (lights && lit) box('rgba(60,30,10,.35)', x + b * 32 + 3, y + 90, 26, 32); box(lights ? '#2a2018' : ['#7a2f2a', '#2f4a3c', '#3a4560', '#8a7a4a'][b % 4], x + b * 32 + 2, y + 28, 28, 14); } }
  { const [x, y, w, h] = T.plain; box(lights ? '#07080b' : '#ffffff', x, y, w, h); } { const [x, y, w, h] = T.beacon; box(lights ? '#ff2a18' : '#a8281c', x, y, w, h); }
  return c;
}

/** Adds the city. small = phones: the same city, a sheet a quarter of the size. */
export function createSkyline({ THREE, NIGHT, scene, small = false, anisotropy = 4 }) {
  const d = buildCity(), g = new THREE.BufferGeometry(), sheet = (lights) => { const t = new THREE.CanvasTexture(paint(small ? 0.5 : 1, lights)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = small ? 2 : anisotropy; return t; };
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d[k], n));
  const material = new THREE.MeshStandardMaterial({ map: sheet(false), vertexColors: true, roughness: 0.62, metalness: 0.05 }); if (NIGHT) { material.emissive.set(0xffffff); material.emissiveMap = sheet(true); material.emissiveIntensity = 0.95; }
  const mesh = new THREE.Mesh(g, material); mesh.name = 'i70-skyline'; scene.add(mesh); return { mesh, material, triangles: d.triangles };
}
