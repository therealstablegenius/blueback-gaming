/**
 * I-70 DOWNTOWN STREETS — what the Kansas City skyline stands on: streets, pavements, car parks, lamps, parked cars and a few signs.
 * The ground is one flat picture painted here (lines, crossings, stalls, shade, and at night the light under every lamp); the things
 * on it are a few boxes each. All of it is one mesh and one draw. Phones get half the cars and a sheet a quarter of the size.
 * Every name on a sign is invented. Looks only: it stands well off the road, and nobody can drive there.
 */
import { BUILDINGS, GROUND } from './i70-skyline.js';
/** Streets: [west end, east end, north edge, south edge] in game metres. Long side = direction of travel. */
export const STREETS = Object.freeze([
  [-7.5, 322, -57.5, -48.5], [-7.5, 322, -109.5, -98.5], [-7.5, 322, -285, -277], // front, main, back
  [-7.5, 0.5, -285, -48.5], [314, 322, -285, -48.5], [33.1, 40.4, -285, -48.5], // west, east, 2nd
  [116.5, 125.5, -166.5, -48.5], [223, 232, -211, -48.5], [270.5, 279.5, -166.5, -98.5], [145.5, 154.5, -211, -157.5],
  [-7.5, 40.4, -166.5, -157.5], [116.5, 322, -166.5, -157.5], [145.5, 322, -211, -204],
]);
/** Car parks [x0, x1, z0, z1] and lawns. */
export const LOTS = Object.freeze([[44, 112, -94, -62], [170, 219, -94, -62], [236, 310, -94, -62], [44, 101, -200, -180], [246, 310, -270, -246]]);
export const LAWNS = Object.freeze([[4, 29.5, -94.5, -61.5], [129.5, 166, -94.5, -61.5], [44, 128, -270, -236], [176, 219, -270, -246], [4, 29.5, -152, -114]]);
const SIGNS = ['PARK ALL DAY $8', 'BLUESTEM HOTEL', 'COPPER KETTLE CAFE', 'TWELVE BAR LOUNGE', 'MERIDIAN LOFTS', 'PRAIRIE STAGE', 'PARKING', 'LOFTS FOR LEASE'], SIGN_COL = ['#123f7a', '#7a1f1c', '#2f4a2c', '#3a1f5c', '#20272e', '#8a4a12', '#123f7a', '#0f5a55'];
export const SHEET = Object.freeze({ size: 1024, scale: 1024 / GROUND.w, signs: 752, sign: [256, 64], plain: [32, 928], lamp: [96, 928] });
const fract = (v) => v - Math.floor(v), hash = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const inside = (x, z, [x0, x1, z0, z1], pad = 0) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad;
const built = (x, z, pad) => BUILDINGS.some((b) => Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad), street = (x, z, pad) => STREETS.some((s) => inside(x, z, s, pad));

/** Where everything stands, worked out from the lists above and the same on every visit. */
export function downtownPlan(small = false) {
  const lamps = [], cars = [], trees = [];
  for (const [n, [x0, x1, z0, z1]] of STREETS.entries()) {
    const wide = x1 - x0 > z1 - z0, long = wide ? x1 - x0 : z1 - z0, half = (wide ? z1 - z0 : x1 - x0) / 2, at = (a, off) => wide ? [x0 + a, (z0 + z1) / 2 + off] : [(x0 + x1) / 2 + off, z0 + a];
    for (let i = 0, a = 9; a < long - 4; a += 17, i++) { const side = i % 2 ? 1 : -1; for (const [list, off, gap] of [[lamps, side, 1.1], [trees, -side, 2.4]]) { const [x, z] = at(a, off * (half + gap)); if (!street(x, z, gap - 0.4) && !built(x, z, gap === 1.1 ? 1 : 3.2) && inside(x, z, [-10, 326, -290, -48], -0.4) && !LOTS.some((l) => inside(x, z, l, 0.5)) && !(list === lamps && lamps.some((l) => Math.hypot(l.x - x, l.z - z) < 12))) list.push(list === lamps ? { x, z, dx: wide ? 0 : -side, dz: wide ? -side : 0 } : { x, z, size: 0.62 + hash(n, i) * 0.16 }); } }
    if (half > 4.4) for (let a = 8, i = 0; a < long - 8; a += 6.6, i++) for (const side of [-1, 1]) { const [x, z] = at(a, side * (half - 1.25)); if (hash(n * 3 + side, i) > 0.42 || STREETS.some((s, k) => k !== n && inside(x, z, s, 5))) continue; cars.push({ x, z, yaw: (wide ? Math.PI / 2 : 0) + (side > 0 ? 0 : Math.PI) }); }
  }
  for (const [n, [x0, x1, z0, z1]] of LOTS.entries()) { const rows = z1 - z0 > 30 ? [z0 + 3, z0 + 14, z0 + 19.4, z1 - 3] : [z0 + 3, z1 - 3]; rows.forEach((z, r) => { for (let x = x0 + 2.4, i = 0; x < x1 - 2; x += 2.8, i++) if (hash(n * 17 + r, i) < 0.6) cars.push({ x, z, yaw: hash(i, r + n) < 0.5 ? 0 : Math.PI }); }); for (let x = x0 + 11; x < x1 - 6; x += 24) lamps.push({ x, z: (z0 + z1) / 2 + 0.7, dx: 0, dz: 1, lot: true }); }
  for (const [n, [x0, x1, z0, z1]] of LAWNS.entries()) for (let i = 0; i < (x1 - x0) * (z1 - z0) / 150; i++) { const x = x0 + 2.5 + hash(i, n + 40) * (x1 - x0 - 5), z = z0 + 2.5 + hash(i, n + 60) * (z1 - z0 - 5); if (!built(x, z, 3.2) && !trees.some((t) => Math.hypot(t.x - x, t.z - z) < 5)) trees.push({ x, z, size: 0.8 + hash(i, n) * 0.4 }); }
  for (const t of trees) t.oak = true; // no cedars on city pavements
  return { lamps, cars: small ? cars.filter((_, i) => i % 2 === 0) : cars, trees };
}

/** Everything as plain lists: position, normal, uv, color. */
export function buildDowntown(small = false) {
  const plan = downtownPlan(small), out = { position: [], normal: [], uv: [], color: [] }, S = SHEET.size;
  const quad = (p, col, uv) => { const [a, b, c] = p, u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const i of [0, 1, 2, 0, 2, 3]) { out.position.push(...p[i]); out.normal.push(n[0] / l, n[1] / l, n[2] / l); const w = uv[0].length ? uv[i] : uv; out.uv.push(w[0] / S, 1 - w[1] / S); out.color.push(...col); } };
  /** A box, narrower at the top by `in` (x, z), turned by yaw; no underside. cols: colour of the sides, and of the top. */
  const box = (x, z, yaw, w, d, y0, y1, side, top = side, tile = SHEET.plain, slim = [0, 0], at = [0, 0]) => { const c = Math.cos(yaw), s = Math.sin(yaw), P = (i, j, y) => { const k = y === y1 ? 1 : 0, a = at[0] + i * (w / 2 - slim[0] * k), b = at[1] + j * (d / 2 - slim[1] * k); return [x + a * c + b * s, y, z - a * s + b * c]; }, R = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; R.forEach(([i, j], n) => { const [k, m] = R[(n + 1) % 4]; quad([P(i, j, y0), P(k, m, y0), P(k, m, y1), P(i, j, y1)], side, tile); }); quad(R.map(([i, j]) => P(i, j, y1)), top, tile); };
  { const { x, z, w, d } = GROUND, k = SHEET.scale, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2; quad([[x0, 0.12, z1], [x1, 0.12, z1], [x1, 0.12, z0], [x0, 0.12, z0]], [1, 1, 1], [[0, d * k], [w * k, d * k], [w * k, 0], [0, 0]]); }
  const STEEL = [0.16, 0.17, 0.18], HEAD = [1, 1, 1], PAINT = [[0.62, 0.63, 0.65], [0.8, 0.8, 0.78], [0.05, 0.055, 0.06], [0.2, 0.21, 0.23], [0.3, 0.035, 0.03], [0.05, 0.1, 0.24], [0.34, 0.31, 0.25], [0.07, 0.14, 0.11]];
  for (const { x, z, dx, dz } of plan.lamps) { box(x, z, 0, 0.18, 0.18, 0.12, 7.4, STEEL); box(x + dx * 0.9, z + dz * 0.9, 0, 0.12 + Math.abs(dx) * 1.8, 0.12 + Math.abs(dz) * 1.8, 7.3, 7.42, STEEL); box(x + dx * 1.8, z + dz * 1.8, 0, 0.5 + Math.abs(dx) * 0.35, 0.5 + Math.abs(dz) * 0.35, 7.08, 7.34, HEAD, STEEL, SHEET.lamp); }
  plan.cars.forEach(({ x, z, yaw }, i) => { const col = PAINT[Math.floor(hash(i, 7) * PAINT.length)], tall = hash(i, 9) < 0.4, h = tall ? 1.74 : 1.42, belt = tall ? 1.02 : 0.88, glass = [0.03, 0.036, 0.045];
    box(x, z, yaw, 1.84, 4.6, 0.36, belt, col, col, SHEET.plain, [0.06, 0.1]); box(x, z, yaw, 1.7, tall ? 3.3 : 2.7, belt, h, glass, col, SHEET.plain, [0.2, tall ? 0.35 : 0.62], [0, tall ? -0.5 : -0.2]); for (const j of small ? [0] : [-1.42, 1.42]) box(x, z, yaw, 1.88, small ? 3.6 : 0.68, 0.12, small ? 0.4 : 0.74, [0.015, 0.015, 0.016], [0.015, 0.015, 0.016], SHEET.plain, [0, 0], [0, j]); });
  /** A sign on two posts: words on both faces. facing = the way its front looks. */
  const sign = (n, x, z, facing, w, y, h = w / 4) => { const [sw, sh] = SHEET.sign, u = (n % 4) * sw, v = SHEET.signs + Math.floor(n / 4) * sh, c = Math.cos(facing), s = Math.sin(facing), uv = [[u + 2, v + sh - 2], [u + sw - 2, v + sh - 2], [u + sw - 2, v + 2], [u + 2, v + 2]]; for (const f of [1, -1]) { const P = (i, q) => [x + (i * w / 2 * c + 0.16 * s) * f, q, z + (-i * w / 2 * s + 0.16 * c) * f]; quad([P(-1, y), P(1, y), P(1, y + h), P(-1, y + h)], [1, 1, 1], uv); } box(x, z, facing, w + 0.24, 0.3, y - 0.12, y + h + 0.12, STEEL); };
  const post = (x, z, facing, w, y0, y1) => { for (const i of [-0.36, 0.36]) box(x + Math.cos(facing) * w * i, z - Math.sin(facing) * w * i, facing, 0.22, 0.22, y0, y1, STEEL); };
  for (const [n, x, z, f, w, y] of [[0, 78, -60.2, 0.25, 8, 3.4], [6, 195, -60.2, 0.4, 7, 3.4], [0, 273, -60.2, 0.5, 8, 3.4], [7, 148, -60.6, 0.35, 8, 2.2]]) { post(x, z, f, w, 0.12, y); sign(n, x, z, f, w, y); }
  for (const [n, k, f, w] of [[1, 16, 0.9, 18], [3, 13, 0, 15], [4, 10, 0.5, 18], [2, 15, 0, 15], [5, 12, 0, 18]]) { const b = BUILDINGS[k], top = b.tiers.at(-1)[1], z = f ? b.z : b.z + b.d / 2 - 2.2; post(b.x, z, f, w, top, top + 1.8); sign(n, b.x, z, f, w, top + 1.8); } // on the brick lofts' roofs
  return { ...out, triangles: out.position.length / 9, plan };
}

/** k = pixels per sheet unit. day = what the sun shows; the night picture is the same ground with only the lamps' light on it. */
function paint(k, plan, lawn) {
  const S = SHEET.size, make = () => { const c = document.createElement('canvas'); c.width = c.height = S * k; const g = c.getContext('2d'); g.scale(k, k); return [c, g]; }, [day, g] = make(), m = SHEET.scale, X = (x) => (x - GROUND.x + GROUND.w / 2) * m, Z = (z) => (z - GROUND.z + GROUND.d / 2) * m, H = GROUND.d * m;
  const area = (q, [x0, x1, z0, z1], col) => { q.fillStyle = col; q.fillRect(X(x0), Z(z0), (x1 - x0) * m, (z1 - z0) * m); }, dot = (q, x, z, r, col) => { q.fillStyle = col; q.beginPath(); q.arc(X(x), Z(z), r * m, 0, 7); q.fill(); };
  area(g, [-10, 326, -290, -48], '#8b8880'); for (let x = -10; x < 326; x += 3) area(g, [x, x + 0.33, -290, -48], 'rgba(40,38,34,.16)'); for (let z = -290; z < -48; z += 3) area(g, [-10, 326, z, z + 0.33], 'rgba(40,38,34,.16)');
  for (let i = 0; i < 700; i++) { const x = hash(i, 1) * 336 - 10, z = hash(i, 2) * 242 - 290; dot(g, x, z, 0.8 + hash(i, 3) * 2.6, hash(i, 4) < 0.5 ? 'rgba(30,28,25,.07)' : 'rgba(210,205,190,.07)'); }
  for (const q of LAWNS) { area(g, q, '#77736a'); const [a, b, c, d] = q; area(g, [a + 0.5, b - 0.5, c + 0.5, d - 0.5], lawn); g.save(); g.beginPath(); g.rect(X(a + 0.5), Z(c + 0.5), (b - a - 1) * m, (d - c - 1) * m); g.clip(); for (let i = 0; i < 90; i++) dot(g, a + hash(i, a) * (b - a), c + hash(i, c) * (d - c), 1 + hash(i, 5) * 3, i % 2 ? 'rgba(20,24,8,.09)' : 'rgba(235,225,170,.07)'); g.restore(); area(g, [(a + b) / 2 - 0.9, (a + b) / 2 + 0.9, c, d], '#96928a'); }
  for (const t of plan.trees) if (!LAWNS.some((l) => inside(t.x, t.z, l))) area(g, [t.x - 0.9, t.x + 0.9, t.z - 0.9, t.z + 0.9], '#3e3428');
  const tar = (q, col) => { area(g, q, col); g.save(); g.beginPath(); g.rect(X(q[0]), Z(q[2]), (q[1] - q[0]) * m, (q[3] - q[2]) * m); g.clip(); for (let i = 0; i < 160; i++) dot(g, q[0] + hash(i, q[0]) * (q[1] - q[0]), q[2] + hash(i, q[3]) * (q[3] - q[2]), 0.5 + hash(i, 8) * 2.6, i % 3 ? 'rgba(12,12,14,.16)' : 'rgba(150,150,150,.09)'); g.restore(); };
  for (const [x0, x1, z0, z1] of STREETS) area(g, [x0 - 0.45, x1 + 0.45, z0 - 0.45, z1 + 0.45], '#b4b0a6'); // kerbs
  for (const q of LOTS) { tar(q, '#4a4b4d'); const [x0, x1, z0, z1] = q; for (const [a, b] of z1 - z0 > 30 ? [[z0 + 0.4, z0 + 5.6], [z0 + 11.3, z0 + 22], [z1 - 5.6, z1 - 0.4]] : [[z0 + 0.4, z0 + 5.6], [z1 - 5.6, z1 - 0.4]]) for (let x = x0 + 1; x < x1; x += 2.8) area(g, [x - 0.12, x + 0.12, a, b], 'rgba(225,225,218,.75)'); }
  for (const q of STREETS) tar(q, '#3b3c3f');
  STREETS.forEach((q, n) => { const [x0, x1, z0, z1] = q, wide = x1 - x0 > z1 - z0, long = wide ? x1 - x0 : z1 - z0, mid = wide ? (z0 + z1) / 2 : (x0 + x1) / 2, at = (a, b, c, d) => wide ? [x0 + a, x0 + b, mid + c, mid + d] : [mid + c, mid + d, z0 + a, z0 + b], half = (wide ? z1 - z0 : x1 - x0) / 2;
    const crossing = (a) => { const [p, , r] = at(a, a, 0, 0); return STREETS.some((s, k) => k !== n && inside(p, r, s, 1)); }, near = (a) => { const [p, , r] = at(a, a, 0, 0); return STREETS.some((s, k) => k !== n && inside(p, r, s, 4)); };
    for (let a = 0; a < long; a += 1) if (!near(a)) for (const c of [-0.3, 0.14]) area(g, at(a, a + 1.05, c, c + 0.17), '#c9a637'); else if (!crossing(a)) for (let c = -half + 0.5; c < half - 0.4; c += 1.2) area(g, at(a, a + 1.05, c, c + 0.6), 'rgba(228,228,220,.8)'); });
  const night = make(), [lit, n] = make(); // light first, then the ground's own colours laid through it
  n.fillStyle = '#060709'; n.fillRect(0, 0, S, S); n.globalCompositeOperation = 'lighter';
  const pool = (x, z, r, a, c) => { const q = n.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * m); for (const [t, v] of [[0, 1], [0.25, 0.8], [0.55, 0.34], [0.8, 0.09], [1, 0]]) q.addColorStop(t, `rgba(${c},${v * a})`); n.fillStyle = q; n.fillRect(X(x - r), Z(z - r), r * 2 * m, r * 2 * m); };
  for (const l of plan.lamps) pool(l.x + l.dx * 1.8, l.z + l.dz * 1.8, l.lot ? 21 : 16, l.lot ? 1 : 0.85, '255,214,150'); for (const b of BUILDINGS) for (const [x, z] of [[-0.3, 0.5], [0.3, 0.5], [0.5, 0], [-0.5, 0], [0, -0.5]]) pool(b.x + x * b.w, b.z + z * b.d, 9, 0.4, '255,196,120');
  // day only: shade of the towers (the sun stands where i70.js puts it), then of the cars
  const base = make(); base[1].drawImage(day, 0, 0, S, S); const under = (q) => { for (const c of plan.cars) { q.save(); q.translate(X(c.x), Z(c.z)); q.rotate(-c.yaw); q.fillStyle = 'rgba(0,0,0,.5)'; q.fillRect(-1.1 * m, -2.5 * m, 2.2 * m, 5 * m); q.restore(); } };
  { const [c, q] = make(); q.fillStyle = '#000'; for (const b of BUILDINGS) for (const [w, top] of b.tiers) { const [sx, sz] = [top * 0.6, -top * 0.4], a = b.w / 2 * w, d = b.d / 2 * w; q.beginPath(); for (const [x, z] of [[-a, -d], [-a, d], [a, d], [a + sx, d + sz], [a + sx, -d + sz], [-a + sx, -d + sz]]) q.lineTo(X(b.x + x), Z(b.z + z)); q.fill(); } g.save(); g.beginPath(); g.rect(0, 0, S, H); g.clip(); g.globalAlpha = 0.5; g.drawImage(c, 0, 0, S, S); g.restore(); }
  under(g); under(base[1]); night[1].drawImage(base[0], 0, 0, S, S); night[1].globalCompositeOperation = 'multiply'; night[1].drawImage(lit, 0, 0, S, S); night[1].globalCompositeOperation = 'source-over';
  const [sw, sh] = SHEET.sign; for (const [q, dark] of [[g, false], [night[1], true]]) {
    q.fillStyle = dark ? '#000' : '#fff'; q.fillRect(0, SHEET.signs + sh * 2, S, S); q.fillStyle = dark ? '#fff2d6' : '#d8d6cc'; q.fillRect(SHEET.lamp[0] - 30, SHEET.lamp[1] - 30, 60, 60);
    SIGNS.forEach((t, i) => { const x = (i % 4) * sw, y = SHEET.signs + Math.floor(i / 4) * sh; q.fillStyle = SIGN_COL[i]; q.fillRect(x, y, sw, sh); q.strokeStyle = '#f4ecd8'; q.lineWidth = 3; q.strokeRect(x + 6, y + 6, sw - 12, sh - 12); let px = 40; q.textAlign = 'center'; q.textBaseline = 'middle'; do q.font = `700 ${px}px "Segoe UI", system-ui, sans-serif`; while (q.measureText(t).width > sw - 30 && --px > 12); q.fillStyle = i % 2 ? '#ffe9b0' : '#ffffff'; q.fillText(t, x + sw / 2, y + sh / 2 + 2); if (dark) { q.fillStyle = 'rgba(0,0,0,.28)'; q.fillRect(x, y, sw, sh); } }); }
  return { day, night: night[0] };
}

/** Adds the streets. lawn = colour of the grass squares. trees: where street trees stand, for the forest to plant. */
export function createDowntown({ THREE, NIGHT, scene, small = false, anisotropy = 4, lawn = '#5d7a3a' }) {
  const d = buildDowntown(small), g = new THREE.BufferGeometry(), art = paint(small ? 0.5 : 1, d.plan, lawn), sheet = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = small ? 4 : anisotropy; return t; };
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d[k], n));
  const material = new THREE.MeshLambertMaterial({ map: sheet(art.day), vertexColors: true }); if (NIGHT) { material.emissive.set(0xffffff); material.emissiveMap = sheet(art.night); material.emissiveIntensity = 1.1; }
  const mesh = new THREE.Mesh(g, material); mesh.name = 'i70-downtown'; scene.add(mesh); return { mesh, material, triangles: d.triangles, trees: d.plan.trees };
}
