/**
 * I-70 TRAFFIC AND TROOPER CARS — four everyday bodies, a patrol saloon, and a highway tractor with three trailers.
 * All original shapes: no real makes, badges, haulage firms or police insignia. Made from numbers with the tools in i70-vehicle.js.
 * Each shape is drawn once for every copy of it in view, so all of the traffic costs a handful of draws.
 * Looks only: it reads where the game has put each vehicle and never writes the drive. Lengths and widths stay inside the old blocks'.
 */
import { curve } from './i70-car.js';
import { brakeWatch, lampsOf } from './i70-light.js';
import { Shop, lerp, shadowMaterial, vehicleBatch, vehicleMaterial } from './i70-vehicle.js';

/** Half width, half length of the old block car; of the old block truck, whose nose was at +8.03 and tail at -6.93. */
export const CAR = Object.freeze({ x: 1.09, z: 2.335 }), TRUCK = Object.freeze({ x: 1.3, front: 8.03, rear: -6.93, y: 4.2 });
const BLACK = [0.02, 0.021, 0.024], SEAM = [0.008, 0.008, 0.01], STEEL = [0.5, 0.51, 0.53], ALLOY = [0.36, 0.37, 0.39], WHITE = [0.8, 0.82, 0.84], GOLD = [0.75, 0.42, 0.06], AMBER = [0.75, 0.28, 0.02], WELL = [0.006, 0.006, 0.007], clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** z runs from the tail (-) to the nose (+). roof = height of the cabin along the car; panes = side windows; bed = open load bed. */
export const BODIES = {
  sedan: { half: [[-2.28, 0.79], [-1.7, 0.88], [0, 0.9], [1.5, 0.89], [2.28, 0.76]], belt: [[-2.28, 0.86], [-1.4, 0.92], [0.6, 0.88], [1.5, 0.82], [2.28, 0.66]], roof: [[-1.78, 0.9], [-1.05, 1.36], [-0.35, 1.45], [0.2, 1.42], [1.1, 0.87]], back: [-1.7, -1.05], front: [0.24, 1.04], panes: [[-1.22, -0.42], [-0.33, 0.78]], axles: [1.4, -1.36], r: 0.335, sill: 0.22, lean: 0.17, doors: [0.72, -0.37, -1.2], tail: 'bar' },
  suv: { half: [[-2.28, 0.84], [-1.7, 0.91], [0, 0.93], [1.5, 0.92], [2.28, 0.8]], belt: [[-2.28, 1.0], [0.6, 0.99], [1.5, 0.94], [2.28, 0.8]], roof: [[-2.2, 1.0], [-2.02, 1.52], [-1.75, 1.69], [-0.6, 1.73], [0.2, 1.69], [1.12, 0.99]], back: [-2.17, -1.92], front: [0.26, 1.06], panes: [[-1.86, -1.28], [-1.2, -0.36], [-0.28, 0.8]], axles: [1.4, -1.38], r: 0.375, sill: 0.3, lean: 0.12, doors: [0.76, -0.32, -1.24], tail: 'post', rails: [-1.75, 0.0, 1.75] },
  pickup: { half: [[-2.29, 0.9], [-1.7, 0.93], [0, 0.93], [1.5, 0.93], [2.29, 0.84]], belt: [[-2.29, 1.03], [0.7, 1.03], [1.6, 1.0], [2.29, 0.9]], roof: [[-0.84, 1.03], [-0.76, 1.6], [-0.55, 1.74], [0.0, 1.77], [0.38, 1.72], [1.08, 1.04]], back: [-0.82, -0.72], front: [0.42, 1.03], panes: [[-0.62, -0.12], [-0.05, 0.78]], axles: [1.45, -1.4], r: 0.4, sill: 0.34, lean: 0.12, doors: [0.78, -0.08, -0.66], tail: 'post', bed: [-2.2, -0.9] },
  van: { half: [[-2.28, 0.85], [-1.7, 0.92], [0, 0.94], [1.5, 0.91], [2.28, 0.76]], belt: [[-2.28, 0.98], [0.9, 0.96], [1.7, 0.86], [2.28, 0.68]], roof: [[-2.22, 0.98], [-2.08, 1.5], [-1.85, 1.7], [-0.6, 1.77], [0.4, 1.72], [1.62, 0.92]], back: [-2.19, -1.98], front: [0.48, 1.55], panes: [[-1.9, -1.08], [-1.0, -0.06], [0.04, 1.12]], axles: [1.42, -1.36], r: 0.345, sill: 0.25, lean: 0.13, doors: [1.1, 0.0, -1.04], tail: 'post' },
};
export const KINDS = Object.freeze(Object.keys(BODIES));
/** kind: a name above, or a shape of your own in the same form (motor-pool.js); more(tools) adds parts to it. */
/** A car: detail false for phones and the middle distance, true for a desktop close up. patrol = the trooper's version of the saloon. */
export function buildCar(kind, detail, patrol = false) {
  const B = typeof kind === 'string' ? BODIES[kind] : kind, q = new Shop(), HALF = curve(B.half), BELT = curve(B.belt), ROOF = curve(B.roof), zN = B.half.at(-1)[0], zT = B.half[0][0], arch = B.r + 0.055, seg = detail ? 12 : 6, mirror = ([x, y, z]) => [-x, y, z];
  const zF = zN - 0.78, zR = zT + 0.58, bend = (x, z) => z > zF ? z - 0.15 * (x / 0.9) ** 2 * ((z - zF) / 0.78) : z < zR ? z + 0.07 * (x / 0.9) ** 2 * ((zR - z) / 0.58) : z;
  const under = (z) => { let y = B.sill; for (const c of B.axles) { const d = Math.abs(z - c); if (d <= arch + 1e-6) y = Math.max(y, B.r + Math.sqrt(Math.max(0, arch * arch - d * d))); } return y; };
  const inBed = (z) => B.bed && z >= B.bed[0] && z <= B.bed[1];
  const section = (z) => { const w = HALF(z), s = BELT(z), b = under(z), up = (y, i) => Math.max(y, b + i * 0.01), end = clamp((Math.abs(z) - (zN - 0.09)) / 0.09) ** 2 * 0.04; return [[w - 0.045, b], [w - 0.01, up(B.sill + 0.1, 1)], [w, up((B.sill + s) / 2 + 0.03, 2)], [w - 0.018, up(s - 0.13, 3)], [w - 0.05, up(s - 0.03, 4)], ...(inBed(z) ? [[w - 0.09, s], [w - 0.15, s - 0.005], [w - 0.16, 0.62], [0, 0.62]] : [[w - 0.1, s], [w * 0.62, s + 0.03], [w * 0.3, s + 0.042], [0, s + 0.046]])].map(([x, y], i) => [Math.max(0, x - (i < 8 ? end : 0)), i > 4 && !inBed(z) ? y - end : y]); };
  const zs = new Set([zT, zT + 0.03, zT + 0.1, -0.6, 0.1, 0.7, zN - 0.1, zN - 0.03, zN, 1.0]); if (detail) for (const z of [-1.9, -0.2, 0.4, 1.95]) zs.add(z); if (patrol) for (const z of [-0.36, 0.71]) zs.add(z);
  if (B.bed) for (const z of B.bed) { zs.add(z); zs.add(z + (z < -1.5 ? -0.002 : 0.002)); }
  for (const c of B.axles) { for (let i = 0; i <= seg; i++) zs.add(+(c + Math.cos(i / seg * Math.PI) * arch).toFixed(4)); zs.add(c + arch + 0.004); zs.add(c - arch - 0.004); }
  const order = [...zs].sort((a, b) => a - b), rows = order.map((z) => section(z).map(([x, y]) => [x, y, bend(x, z)])), shade = (y) => { const v = 0.55 + 0.45 * clamp((y - B.sill) / 0.4); return [v, v, v]; };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < 8; j++) {
    const a = rows[i + 1][j], b = rows[i][j], c = rows[i][j + 1], d = rows[i + 1][j + 1], z = (order[i] + order[i + 1]) / 2, under1 = B.open && j > 4 && z > B.roof[0][0] && z < B.front[1], liner = under1 || j > 5 && inBed(z) || j > 5 && B.bed && (order[i] === B.bed[1] || order[i + 1] === B.bed[0]), door = patrol && z > -0.36 && z < 0.71 && j > 0 && j < 5, mat = liner ? 'trim' : door ? 'gloss' : 'paint', col = (p) => liner ? BLACK : shade(p[1]).map((v, k) => door ? v * WHITE[k] : v);
    for (const [w, x, y, t] of [[a, b, c, d], [mirror(b), mirror(a), mirror(d), mirror(c)]]) { q.tri(mat, w, x, y, col(w), col(x), col(y)); q.tri(mat, w, y, t, col(w), col(y), col(t)); }
  }
  for (const [row, front] of [[rows[0], false], [rows.at(-1), true]]) for (let j = 0; j < 8; j++) for (let k = -2; k < 2; k++) { const P = (p, t) => [p[0] * t, p[1], bend(p[0] * t, front ? zN : zT)], v = [P(row[j], k / 2), P(row[j], (k + 1) / 2), P(row[j + 1], (k + 1) / 2), P(row[j + 1], k / 2)]; q.quad('paint', ...(front ? v : [v[1], v[0], v[3], v[2]]), shade(row[j][1]), shade(row[j + 1][1])); }
  // wheel wells, floor, wheels
  for (const c of B.axles) { const w = HALF(c), S = detail ? 8 : 4; for (let i = 0; i < S; i++) { const p = (t, x) => { const a = t / S * Math.PI; return [x, B.r + Math.sin(a) * arch, c + Math.cos(a) * arch]; }; q.sides((s) => { for (const [a, b] of [[i, i + 1], [i + 1, i]]) { const v = [p(a, 0.5), p(a, w - 0.04), p(b, w - 0.04), p(b, 0.5)].map(([x, y, z]) => [x * s, y, z]); q.quad('trim', ...v, WELL); } }); q.pair('trim', [0.54, 0.2, p(i, 0)[2]], [0.54, 0.2, p(i + 1, 0)[2]], p(i + 1, 0.54), p(i, 0.54), WELL); } for (const s of [1, -1]) q.wheel({ x: s * (w - 0.13), y: B.r, z: c, r: B.r, w: 0.22, rim: B.r * 0.66, side: s, spokes: detail ? 6 : 4, hub: patrol ? [0.06, 0.06, 0.065] : ALLOY }, detail ? 20 : 10); }
  q.quad('trim', [-0.78, B.sill + 0.03, zT + 0.08], [0.78, B.sill + 0.03, zT + 0.08], [0.78, B.sill + 0.03, zN - 0.2], [-0.78, B.sill + 0.03, zN - 0.2], WELL);
  /** a strip laid on the nose or tail, following its curve */
  const panel = (mat, front, x0, x1, y0, y1, out, col, top = col, n = 3) => { const z = (x) => bend(x, front ? zN : zT) + (front ? out : -out); for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), v = [[a, y0, z(a)], [b, y0, z(b)], [b, y1, z(b)], [a, y1, z(a)]]; q.quad(mat, ...(front ? v : [v[1], v[0], v[3], v[2]]), col, top); } }, both = (mat, front, x0, x1, ...r) => { panel(mat, front, x0, x1, ...r); panel(mat, front, -x1, -x0, ...r); };
  const nose = BELT(zN), wN = HALF(zN) - 0.06, end = BELT(zT), wT = HALF(zT) - 0.05, g0 = nose - 0.26, g1 = nose - 0.09;
  panel('trim', true, -wN * 0.62, wN * 0.62, g0, g1, 0.008, WELL, BLACK, 4); for (let i = 1; i < (detail ? 4 : 2); i++) panel('steel', true, -wN * 0.6, wN * 0.6, lerp(g0, g1, i / (detail ? 4 : 2)) - 0.008, lerp(g0, g1, i / (detail ? 4 : 2)) + 0.008, 0.016, B.bed ? STEEL : [0.12, 0.12, 0.13], undefined, 4);
  both('head', true, wN * 0.66, wN, g0 + 0.03, g1 + 0.01, 0.014, [0.9, 0.92, 0.95]); panel('trim', true, -wN * 0.8, wN * 0.8, B.sill + 0.04, B.sill + 0.15, 0.01, BLACK, BLACK, 4); panel('trim', true, -0.16, 0.16, B.sill + 0.17, B.sill + 0.26, 0.018, [0.6, 0.63, 0.66], undefined, 1);
  if (B.bed) { panel('steel', true, -wN - 0.02, wN + 0.02, B.sill + 0.02, B.sill + 0.17, 0.035, STEEL, undefined, 5); panel('steel', false, -wT - 0.02, wT + 0.02, B.sill + 0.08, B.sill + 0.22, 0.035, STEEL, undefined, 5); }
  if (B.tail === 'bar') { both('tail', false, wT * 0.48, wT, end - 0.2, end - 0.07, 0.012, [0.34, 0.012, 0.012]); if (!patrol) panel('trim', false, -wT * 0.46, wT * 0.46, end - 0.1, end - 0.07, 0.01, STEEL, undefined, 2); } else both('tail', false, wT - 0.15, wT, end - 0.36, end - 0.03, 0.014, [0.34, 0.012, 0.012], undefined, 1);
  panel('trim', false, -0.17, 0.17, end - 0.33, end - 0.235, 0.014, [0.6, 0.63, 0.66], undefined, 1); if (!B.bed) panel('trim', false, -wT * 0.9, wT * 0.9, B.sill + 0.03, B.sill + 0.17, 0.012, BLACK, BLACK, 4);

  // cabin: one skin split into roof, pillars and glass
  const cuts = new Set([...B.roof.map((k) => k[0]), ...B.back, ...B.front, ...B.panes.flat()]); if (detail) { const [a, b] = B.front; for (const t of [0.25, 0.5, 0.75]) cuts.add(lerp(a, b, t)); cuts.add(lerp(...B.back, 0.5)); }
  const zr = [...cuts].sort((a, b) => a - b), top = Math.max(...B.roof.map((k) => k[1])), cab = zr.map((z) => { const b = BELT(z) - 0.004, h = Math.max(ROOF(z), b + 0.012), wb = HALF(z) - 0.095, wt = wb - B.lean * 1.05, lo = Math.min(b + 0.035, h - 0.008), hi = Math.max(lo, h - 0.075), t = (y) => lerp(wb, wt, clamp((y - b) / (top - b)) ** 1.2); return [[wb + 0.012, b - 0.03], [t(lo), lo], [t(hi), hi], [t(h) - 0.012, h - 0.018], [t(h) - 0.07, h], [t(h) * 0.5, h + 0.018], [0, h + 0.024]].map(([x, y]) => [x, y, z]); });
  const within = (a, b, [x, y]) => a >= x - 1e-6 && b <= y + 1e-6;
  for (let i = 0; i + 1 < cab.length; i++) for (let j = 0; j < 6; j++) {
    const a = cab[i + 1][j], b = cab[i][j], c = cab[i][j + 1], d = cab[i + 1][j + 1], z0 = zr[i], z1 = zr[i + 1], pane = j === 1 && B.panes.some((p) => within(z0, z1, p)), screen = j > 3 && (within(z0, z1, B.front) || within(z0, z1, B.back)), pillar = j === 1 || j === 0;
    if (B.open && pane && within(z0, z1, B.panes.at(-1))) continue; // window down
    const mat = pane || screen ? 'glass' : pillar && !patrol && !B.bed && !B.solid ? 'trim' : patrol ? 'gloss' : 'paint', col = (p) => { if (mat === 'glass') { const k = clamp((p[1] - 0.9) / 0.7); return [lerp(0.018, 0.07, k), lerp(0.023, 0.09, k), lerp(0.028, 0.11, k)]; } return mat === 'trim' ? BLACK : patrol ? WHITE : [0.95, 0.95, 0.95]; };
    for (const [w, x, y, t] of [[a, b, c, d], [mirror(b), mirror(a), mirror(d), mirror(c)]]) { q.tri(mat, w, x, y, col(w), col(x), col(y)); q.tri(mat, w, y, t, col(w), col(y), col(t)); if (B.open) { q.tri('trim', w, y, x, BLACK, BLACK, BLACK); q.tri('trim', w, t, y, BLACK, BLACK, BLACK); } }
  }
  const skin = (z, y, out = 0.005) => { const s = section(z); let i = 0; while (i < 4 && y > s[i + 1][1]) i++; const t = clamp((y - s[i][1]) / (s[i + 1][1] - s[i][1] || 1)); return [lerp(s[i][0], s[i + 1][0], t) + out, y, z]; }, line = (z0, z1, y0, y1, col, mat = 'trim', n = 1) => { for (let i = 0; i < n; i++) { const a = lerp(y0, y1, i / n), b = lerp(y0, y1, (i + 1) / n); q.pair(mat, skin(z1, a), skin(z0, a), skin(z0, b), skin(z1, b), col); } };
  const mz = B.front[1] - 0.22, my = BELT(mz), mw = HALF(mz); for (const s of [-1, 1]) q.bar(patrol ? 'gloss' : 'paint', 0.075, my + 0.02, my + 0.13, mz - 0.05, mz + 0.05, 0.02, patrol ? WHITE : [0.9, 0.9, 0.9], s * (mw + 0.005));
  if (detail) { const s = BELT(0) - 0.02; for (const z of B.doors) line(z - 0.005, z + 0.005, B.sill + 0.08, z < B.axles[1] + arch ? Math.max(s - 0.12, under(z) + 0.05) : s, SEAM, 'trim', 1); for (const z of B.doors.slice(1)) line(z + 0.05, z + 0.2, s - 0.13, s - 0.1, patrol ? BLACK : STEEL, 'steel'); line(B.doors[1] - 0.6, 0.8, B.sill + 0.01, B.sill + 0.05, BLACK); line(zN - 0.32, zN - 0.22, g0 + 0.02, g0 + 0.06, AMBER); if (B.rails) for (const s of [-1, 1]) q.tube('steel', [[s * 0.66, B.rails[2] - 0.02, B.rails[0], 0.014], [s * 0.66, B.rails[2] + 0.035, B.rails[0] + 0.15, 0.014], [s * 0.66, B.rails[2] + 0.035, B.rails[1] - 0.15, 0.014], [s * 0.66, B.rails[2] - 0.02, B.rails[1], 0.014]], 5, BLACK); }
  if (patrol) {
    // light bar as big as the old one, red on the left and blue on the right, plus small flashers front and back; push bar; gold stripe
    q.bar('trim', 0.6, 1.462, 1.5, -0.2, 0.08, 0.01, BLACK, 0); for (const [mat, x, c] of [['red', -0.38, [0.3, 0.004, 0.004]], ['blue', 0.38, [0.004, 0.02, 0.32]]]) { q.bar(mat, 0.28, 1.5, 1.68, -0.22, 0.1, 0.035, c, x); panel(mat, true, x < 0 ? -0.34 : 0.14, x < 0 ? -0.14 : 0.34, g0 + 0.05, g1 - 0.03, 0.03, c, undefined, 1); panel(mat, false, x < 0 ? -0.36 : 0.16, x < 0 ? -0.16 : 0.36, end - 0.055, end - 0.015, 0.012, c, undefined, 1); } q.bar('trim', 0.1, 1.5, 1.66, -0.2, 0.08, 0.02, [0.55, 0.56, 0.58]);
    line(0.72, 1.0, 0.62, 0.66, GOLD, 'gloss'); line(-1.0, -0.37, 0.62, 0.66, GOLD, 'gloss'); for (const s of [-1, 1]) q.bar('trim', 0.03, 0.3, 0.72, zN + 0.005, zN + 0.045, 0.008, BLACK, s * 0.26); q.bar('trim', 0.36, 0.5, 0.55, zN + 0.01, zN + 0.05, 0.01, BLACK);
  }
  B.more?.({ q, panel, both, line, BELT, HALF, ROOF, zN, zT, detail });
  return q.finish();
}
/** Where the patrol car's lettering goes: four corners and the slice of the sheet (0 door, 1 boot). */
export function patrolLettering() {
  const position = [], uv = [], put = (c, k) => { for (const i of [0, 1, 2, 0, 2, 3]) { position.push(...c[i]); uv.push([0, 1, 1, 0][i], [k, k, k + 1, k + 1][i] / 2); } }, x = 0.913, y0 = 0.5, y1 = 0.72;
  put([[x, y0, 0.68], [x, y0, -0.33], [x - 0.004, y1, -0.33], [x - 0.004, y1, 0.68]], 1); put([[-x, y0, -0.33], [-x, y0, 0.68], [-x + 0.004, y1, 0.68], [-x + 0.004, y1, -0.33]], 1); put([[0.23, 0.668, -2.3], [-0.23, 0.668, -2.3], [-0.23, 0.782, -2.3], [0.23, 0.782, -2.3]], 0);
  return { position, uv };
}

/** The tractor: long bonnet, sleeper, stacks. Nose at z = 8. */
export function buildTractor(detail) {
  const q = new Shop(), n = detail ? 14 : 8, W = detail ? 20 : 10, ring = (w, y0, y1, z, c) => [[w - c, y0], [w, y0 + c], [w, y1 - c], [w - c, y1], [c - w, y1], [-w, y1 - c], [-w, y0 + c], [c - w, y0]].map(([x, y]) => [x, y, z]), P = [1, 1, 1], LOW = [0.8, 0.8, 0.8];
  q.bar('trim', 0.44, 0.55, 0.88, 1.75, 7.4, 0.03, BLACK);
  q.loft('paint', [ring(0.72, 0.72, 1.5, 7.93, 0.1), ring(0.78, 0.72, 1.62, 7.8, 0.12), ring(0.9, 0.72, 1.98, 6.55, 0.14)], P);
  q.loft('paint', [ring(1.0, 0.85, 2.04, 6.68, 0.06), ring(1.07, 0.85, 2.86, 6.22, 0.08), ring(1.1, 0.85, 3.0, 5.9, 0.1), ring(1.12, 0.85, 3.05, 5.2, 0.1)], P, true, (i, j) => i === 0 && j === 3 ? ['glass', [0.05, 0.065, 0.08]] : null);
  q.loft('paint', [ring(1.13, 0.85, 3.0, 5.22, 0.1), ring(1.17, 0.85, 3.4, 4.9, 0.12), ring(1.2, 0.85, 3.8, 4.2, 0.14), ring(1.2, 0.85, 3.88, 3.72, 0.14)], P, true);
  q.sides((s) => {
    const F = (mat, z0, z1, y0, y1, x, col, x1 = x) => q.face(mat, [s * x, y0, z0], [s * x, y0, z1], [s * x1, y1, z1], [s * x1, y1, z0], [0, y0, z0], col);
    F('glass', 5.42, 6.2, 1.98, 2.66, 1.125, [0.04, 0.052, 0.064]); F('glass', 4.35, 4.75, 2.2, 2.6, 1.206, [0.03, 0.04, 0.05]); F('trim', 5.22, 5.24, 0.9, 2.9, 1.135, SEAM); F('steel', 3.76, 6.6, 0.98, 1.05, 1.208, STEEL);
    { const k = detail ? 8 : 4, at = (a, x, r) => [s * x, 0.5 + Math.sin(a) * r, 6.98 + Math.cos(a) * r]; q.loft('paint', Array.from({ length: k + 1 }, (_, i) => { const a = lerp(-0.05, Math.PI + 0.1, i / k); return [at(a, 0.7, 0.56), at(a, 1.22, 0.56), at(a, 1.24, 0.6), at(a, 1.16, 0.68), at(a, 0.7, 0.72)]; }), LOW); } // wing over the steering wheel
    q.wheel({ x: s * 1.05, y: 0.5, z: 6.98, r: 0.5, w: 0.3, rim: 0.3, side: s, spokes: 5, hub: STEEL }, W); for (const z of [3.05, 1.98]) q.wheel({ x: s * 0.98, y: 0.5, z, r: 0.5, w: 0.52, rim: 0.3, side: s, spokes: 5, hub: ALLOY }, W);
    q.tube('steel', [[s * 0.92, 0.72, 4.05, 0.3], [s * 0.92, 0.72, 5.5, 0.3]], n, STEEL); q.tube('steel', [[s * 1.1, 0.95, 3.6, 0.075], [s * 1.1, 3.95, 3.6, 0.075], [s * 1.1, 4.12, 3.52, 0.07]], detail ? 10 : 6, STEEL);
    q.bar('steel', 0.13, 1.0, 1.24, 7.62, 7.86, 0.03, STEEL, s * 0.93); q.bar('head', 0.1, 1.03, 1.21, 7.86, 7.875, 0.02, [1, 0.97, 0.88], s * 0.93); q.bar('trim', 0.06, 1.9, 2.5, 6.42, 6.5, 0.02, BLACK, s * 1.235); q.bar('trim', 0.1, 0.78, 0.84, 1.7, 1.74, 0.01, BLACK, s * 0.7); q.bar('tail', 0.08, 0.74, 0.84, 1.68, 1.7, 0.01, [0.34, 0.012, 0.012], s * 0.7);
    if (detail) { q.bar('trim', 0.1, 0.42, 0.46, 5.55, 6.2, 0.01, STEEL, s * 1.08); q.tube('steel', [[s * 0.5, 3.1, 5.95, 0.05], [s * 0.5, 3.12, 6.25, 0.07]], 8, STEEL); for (const x of [0.3, 0.75]) q.bar('head', 0.05, 2.93, 2.98, 6.14, 6.22, 0.01, AMBER, s * x); }
  });
  q.bar('steel', 0.52, 0.8, 1.46, 7.92, 7.965, 0.05, STEEL); q.bar('trim', 0.46, 0.86, 1.4, 7.965, 7.97, 0.03, WELL); for (let i = 0; i < (detail ? 9 : 4); i++) { const c = detail ? 9 : 4; q.bar('steel', 0.016, 0.87, 1.39, 7.97, 7.985, 0.004, STEEL, lerp(-0.4, 0.4, i / (c - 1))); }
  q.bar('steel', 1.2, 0.36, 0.7, 7.78, 8.02, 0.05, STEEL); q.bar('trim', 0.18, 0.46, 0.58, 8.02, 8.026, 0.01, [0.6, 0.63, 0.66]);
  return q.finish();
}
export const TRAILERS = Object.freeze(['box', 'tank', 'hay']);
/** What it pulls: a box trailer, a steel tanker or a flat bed of round bales. The stripe takes the tractor's colour. */
export function buildTrailer(kind, detail) {
  const q = new Shop(), W = detail ? 20 : 10, T0 = -6.85, T1 = 3.3, PALE = [0.72, 0.73, 0.74], RED = [0.34, 0.012, 0.012], bed = kind === 'tank' ? 1.0 : 1.12;
  q.sides((s) => {
    for (const z of [-4.75, -5.95]) q.wheel({ x: s * 0.98, y: 0.5, z, r: 0.5, w: 0.52, rim: 0.3, side: s, spokes: 5, hub: ALLOY }, W);
    q.bar('trim', 0.05, 0.62, bed + 0.02, T0 + 0.1, T1 - 1.2, 0.01, BLACK, s * 0.5); q.bar('trim', 0.05, 0.12, bed, 0.35, 0.47, 0.01, BLACK, s * 0.7); // rails, landing legs
    q.bar('tail', 0.14, bed - 0.16, bed - 0.06, T0 - 0.045, T0 - 0.02, 0.01, RED, s * 1.05); q.bar('trim', 0.26, 0.16, 0.92, -6.62, -6.6, 0.01, BLACK, s * 0.98);
    if (detail) q.bar('trim', 0.02, bed - 0.04, bed + 0.02, -6.8, 3.2, 0.005, [0.5, 0.1, 0.06], s * 1.27); for (const z of [3.1, -1.6]) q.bar('head', 0.012, bed + 0.02, bed + 0.07, z - 0.05, z + 0.05, 0.004, AMBER, s * 1.28);
  });
  q.bar('trim', 1.24, bed - 0.2, bed - 0.03, T0 - 0.02, T0 + 0.1, 0.02, BLACK); q.bar('trim', 1.1, 0.46, 0.56, T0 + 0.02, T0 + 0.1, 0.01, [0.45, 0.45, 0.46]); for (const x of [-0.7, 0.7]) q.bar('trim', 0.04, 0.5, bed - 0.1, T0 + 0.03, T0 + 0.09, 0.01, BLACK, x); q.bar('trim', 0.17, bed - 0.17, bed - 0.07, T0 - 0.03, T0 - 0.02, 0.005, [0.6, 0.63, 0.66], 0.45);
  if (kind === 'box') {
    q.bar('gloss', 1.27, bed, 4.15, T0, T1, 0.04, PALE); q.sides((s) => { const F = (mat, z0, z1, y0, y1, o, col) => q.face(mat, [s * o, y0, z0], [s * o, y0, z1], [s * o, y1, z1], [s * o, y1, z0], [0, y0, z0], col); F('paint', T0 + 0.1, T1 - 0.1, 1.5, 1.82, 1.275, [1, 1, 1]); F('paint', T0 + 0.1, T1 - 0.1, 1.9, 1.97, 1.275, [1, 1, 1]); F('trim', -3.6, 2.0, 0.5, bed - 0.02, 1.2, [0.3, 0.31, 0.32]); if (detail) for (let z = -6.2; z < 3; z += 0.75) F('trim', z, z + 0.02, bed + 0.1, 4.05, 1.273, [0.5, 0.51, 0.52]); F('trim', T0 + 0.03, T1 - 0.03, bed + 0.01, bed + 0.09, 1.274, STEEL); });
    const D = (mat, x0, x1, y0, y1, o, col) => q.quad(mat, [x1, y0, T0 - o], [x0, y0, T0 - o], [x0, y1, T0 - o], [x1, y1, T0 - o], col); D('trim', -1.22, 1.22, bed + 0.04, 4.1, 0.004, [0.52, 0.53, 0.54]); D('gloss', -1.13, -0.012, bed + 0.12, 4.0, 0.012, PALE); D('gloss', 0.012, 1.13, bed + 0.12, 4.0, 0.012, PALE); D('paint', -1.13, -0.012, 1.5, 1.82, 0.016, [1, 1, 1]); D('paint', 0.012, 1.13, 1.5, 1.82, 0.016, [1, 1, 1]);
    for (const x of [-0.62, -0.22, 0.22, 0.62]) q.bar('steel', 0.018, bed + 0.1, 4.02, T0 - 0.045, T0 - 0.02, 0.004, STEEL, x); for (const x of [-1.05, -0.12, 0.12, 1.05]) q.bar('tail', 0.05, 4.04, 4.09, T0 - 0.02, T0 - 0.004, 0.004, RED, x); D('trim', -1.13, 1.13, bed + 0.06, bed + 0.1, 0.02, [0.5, 0.1, 0.06]);
  } else if (kind === 'tank') {
    const pts = [[T0 + 0.02, 0.45], [T0 + 0.1, 0.8], [T0 + 0.28, 0.98], [-3.4, 1], [-3.38, 1.02], [-3.26, 1.02], [-3.24, 1], [0.1, 1], [0.12, 1.02], [0.24, 1.02], [0.26, 1], [T1 - 0.28, 0.98], [T1 - 0.1, 0.8], [T1 - 0.02, 0.45]]; q.tube('steel', pts.map(([z, k]) => [0, 2.12, z, 1.18 * k, 1.0 * k]), detail ? 26 : 14, [0.46, 0.47, 0.49], true, (i, j) => [3, 4, 5, 7, 8, 9].includes(i) ? ['steel', [0.3, 0.31, 0.32]] : null);
    q.sides((s) => { const at = (a) => [s * Math.cos(a) * 1.19, 2.12 + Math.sin(a) * 1.01]; const [x0, y0] = at(-0.16), [x1, y1] = at(0.16); q.face('paint', [x0, y0, -6.3], [x0, y0, 2.8], [x1, y1, 2.8], [x1, y1, -6.3], [0, 2.1, -1], [1, 1, 1]); q.tube('steel', [[s * 0.18, 1.2, T0 - 0.03, 0.02], [s * 0.18, 3.1, T0 - 0.0, 0.02], [s * 0.18, 3.18, T0 + 0.6, 0.02]], 5, STEEL); });
    for (let i = 0; i < (detail ? 7 : 4); i++) q.bar('steel', 0.18, 1.35 + i * (detail ? 0.27 : 0.5), 1.38 + i * (detail ? 0.27 : 0.5), T0 - 0.04, T0 - 0.02, 0.005, STEEL); q.bar('trim', 0.3, 3.1, 3.16, -6.2, 2.6, 0.01, [0.3, 0.3, 0.31]); for (const z of [-4.8, -1.6, 1.5]) q.tube('steel', [[0, 3.1, z, 0.26], [0, 3.28, z, 0.24]], detail ? 14 : 8, STEEL);
  } else {
    q.bar('trim', 1.27, bed, bed + 0.17, T0, T1, 0.02, [0.2, 0.13, 0.07]); q.bar('steel', 1.2, bed + 0.17, bed + 1.35, T1 - 0.1, T1, 0.03, ALLOY); const straw = [0.4, 0.28, 0.1], c = detail ? 16 : 9; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const z = -6.12 + i * 1.42, r = 0.69; q.tube('cloth', [[s * 0.03, bed + 0.17 + r, z, r * 0.95], [s * 0.1, bed + 0.17 + r, z, r], [s * 1.18, bed + 0.17 + r, z, r], [s * 1.25, bed + 0.17 + r, z, r * 0.93]], c, straw.map((v) => v * (0.88 + 0.24 * ((i * 7 + (s > 0 ? 3 : 0)) % 5) / 4)), true, (k) => k === 2 ? ['cloth', straw.map((v) => v * 0.72)] : null); }
    for (let i = 0; i < 6; i++) { const z = -6.12 + (i + 0.5) * 1.42; q.sides((s) => q.bar('trim', 0.012, bed + 0.1, bed + 1.35, z - 0.03, z + 0.03, 0.004, AMBER, s * 1.2)); q.bar('trim', 1.2, bed + 1.36, bed + 1.375, z - 0.03, z + 0.03, 0.004, AMBER); }
  }
  return q.finish();
}

/** Everything again as a few dozen flat faces, for vehicles too far off to show more. */
export function buildDistant(kind) {
  const q = new Shop(), patrol = kind === 'patrol', B = BODIES[patrol ? 'sedan' : kind], ring = (w, y0, y1, z, c, w1 = w) => [[-w, y0, z], [w, y0, z], [w, y1 - c, z], [w1 - c, y1, z], [c - w1, y1, z], [-w, y1 - c, z]], disc = (z, r, x, w) => q.sides((s) => q.tube('rubber', [[s * (x - w), r, z, r], [s * x, r, z, r]], 7, [0.02, 0.02, 0.022])), lamp = (mat, x0, x1, y0, y1, z, col) => q.sides((s) => q.face(mat, [s * x0, y0, z], [s * x1, y0, z], [s * x1, y1, z], [s * x0, y1, z], [0, y0, 0], col)), RED = [0.34, 0.012, 0.012], LAMP = [0.95, 0.94, 0.9];
  if (B) {
    const H = curve(B.half), Y = curve(B.belt), [zT, zN] = [B.half[0][0], B.half.at(-1)[0]], white = patrol ? ['gloss', WHITE] : null, top = Math.max(...B.roof.map((k) => k[1])), rows = B.roof.filter((k, i) => i === 0 || i === B.roof.length - 1 || k[1] > top - 0.12), wide = (z) => H(z) - 0.1;
    q.loft('paint', [zT, zT + 0.12, -0.6, 0.9, zN - 0.12, zN].map((z, i) => ring(H(z) - (i % 5 ? 0 : 0.04), B.sill + 0.05, Y(z) + 0.03, z, 0.1)), [0.94, 0.94, 0.94], true, (i, j) => j === 0 ? ['trim', BLACK] : null);
    if (B.bed) q.bar('trim', 0.74, 0.9, Y(-1.5) + 0.034, B.bed[0], B.bed[1], 0.01, BLACK);
    q.loft('paint', rows.map(([z, y], i) => { const end = i === 0 || i === rows.length - 1, b = Y(z) - 0.02, w = wide(z); return end ? [[-w, b, z], [w, b, z], [w, b + 0.02, z], [w - 0.06, b + 0.03, z], [0.06 - w, b + 0.03, z], [-w, b + 0.02, z]] : [[-w, b, z], [w, b, z], [w - B.lean, y - 0.07, z], [w - B.lean - 0.07, y + 0.015, z], [B.lean + 0.07 - w, y + 0.015, z], [B.lean - w, y - 0.07, z]]; }), [0.94, 0.94, 0.94], false, (i, j) => j === 1 || j === 5 || i === 0 || i === rows.length - 2 ? ['glass', [0.035, 0.045, 0.055]] : white);
    for (const z of B.axles) disc(z, B.r, H(z) - 0.02, 0.22);
    lamp('head', 0.5, 0.7, Y(zN) - 0.24, Y(zN) - 0.1, zN + 0.006, LAMP); lamp('trim', 0, 0.46, Y(zN) - 0.26, Y(zN) - 0.1, zN + 0.006, BLACK); B.tail === 'bar' ? lamp('tail', 0.38, 0.73, Y(zT) - 0.2, Y(zT) - 0.07, zT - 0.006, RED) : lamp('tail', 0.64, 0.8, Y(zT) - 0.36, Y(zT) - 0.05, zT - 0.006, RED);
    if (patrol) { for (const [mat, x, c] of [['red', -0.38, [0.3, 0.004, 0.004]], ['blue', 0.38, [0.004, 0.02, 0.32]]]) { q.bar(mat, 0.28, 1.47, 1.68, -0.22, 0.1, 0.03, c, x); q.bar(mat, 0.11, 0.46, 0.55, zN, zN + 0.02, 0.01, c, Math.sign(x) * 0.24); q.bar(mat, 0.11, 0.78, 0.83, zT - 0.02, zT, 0.01, c, Math.sign(x) * 0.26); } q.sides((s) => q.face('gloss', [s * 0.906, 0.3, -0.36], [s * 0.906, 0.3, 0.71], [s * 0.904, 0.8, 0.71], [s * 0.904, 0.8, -0.36], [0, 0.5, 0], WHITE)); }
  } else if (kind === 'tractor') {
    const P = [1, 1, 1]; q.bar('trim', 1.1, 0.45, 0.88, 1.75, 7.3, 0.05, BLACK); q.loft('paint', [ring(0.78, 0.72, 1.55, 7.93, 0.1), ring(0.92, 0.72, 2.0, 6.6, 0.12)], P); q.loft('paint', [ring(1.05, 0.85, 2.1, 6.62, 0.06), ring(1.1, 0.85, 2.95, 6.1, 0.1), ring(1.18, 0.85, 3.2, 4.95, 0.12), ring(1.2, 0.85, 3.86, 4.0, 0.12), ring(1.2, 0.85, 3.86, 3.72, 0.12)], P, true, (i, j) => i === 0 && j === 3 ? ['glass', [0.05, 0.065, 0.08]] : null);
    q.sides((s) => { q.face('glass', [s * 1.125, 1.98, 5.3], [s * 1.125, 1.98, 6.1], [s * 1.125, 2.66, 6.1], [s * 1.125, 2.66, 5.3], [0, 2, 5.7], [0.04, 0.05, 0.06]); q.bar('paint', 0.26, 0.98, 1.2, 6.4, 7.65, 0.08, P, s * 0.94); q.bar('steel', 0.06, 0.95, 4.1, 3.54, 3.66, 0.02, STEEL, s * 1.1); q.bar('steel', 0.26, 0.45, 0.98, 4.05, 5.5, 0.1, STEEL, s * 0.92); }); disc(6.98, 0.5, 1.2, 0.3); for (const z of [3.05, 1.98]) disc(z, 0.5, 1.24, 0.5);
    lamp('trim', 0, 0.5, 0.82, 1.44, 7.945, BLACK); lamp('head', 0.8, 1.05, 1.0, 1.2, 7.7, LAMP); q.bar('steel', 1.2, 0.36, 0.7, 7.8, 8.02, 0.05, STEEL);
  } else {
    const T0 = -6.85, T1 = 3.3, bed = kind === 'tank' ? 1.0 : 1.12; for (const z of [-4.75, -5.95]) disc(z, 0.5, 1.24, 0.5); q.bar('trim', 0.6, 0.62, bed, T0 + 0.1, 2.1, 0.02, BLACK); q.bar('trim', 1.24, bed - 0.2, bed, T0 - 0.02, T0 + 0.1, 0.02, BLACK); lamp('tail', 0.9, 1.18, bed - 0.17, bed - 0.05, T0 - 0.03, RED);
    if (kind === 'box') { q.bar('gloss', 1.27, bed, 4.15, T0, T1, 0.04, [0.72, 0.73, 0.74]); q.sides((s) => { for (const [y0, y1] of [[1.5, 1.82], [1.9, 1.97]]) q.face('paint', [s * 1.276, y0, T0 + 0.1], [s * 1.276, y0, T1 - 0.1], [s * 1.276, y1, T1 - 0.1], [s * 1.276, y1, T0 + 0.1], [0, y0, 0], [1, 1, 1]); }); lamp('paint', 0.01, 1.13, 1.5, 1.82, T0 - 0.012, [1, 1, 1]); }
    else if (kind === 'tank') { q.tube('steel', [[0, 2.12, T0 + 0.02, 0.6, 0.5], [0, 2.12, T0 + 0.25, 1.16, 0.98], [0, 2.12, T1 - 0.25, 1.16, 0.98], [0, 2.12, T1 - 0.02, 0.6, 0.5]], 12, [0.46, 0.47, 0.49]); q.sides((s) => q.face('paint', [s * 1.17, 1.96, -6.3], [s * 1.17, 1.96, 2.8], [s * 1.17, 2.28, 2.8], [s * 1.17, 2.28, -6.3], [0, 2.1, -1], [1, 1, 1])); }
    else { q.bar('trim', 1.27, bed, bed + 0.17, T0, T1, 0.02, [0.2, 0.13, 0.07]); q.bar('steel', 1.2, bed + 0.17, bed + 1.35, T1 - 0.1, T1, 0.03, ALLOY); for (let i = 0; i < 7; i++) q.tube('cloth', [[-1.22, bed + 0.85, -6.12 + i * 1.42, 0.69], [1.22, bed + 0.85, -6.12 + i * 1.42, 0.69]], 7, [0.38 - (i % 3) * 0.03, 0.27 - (i % 3) * 0.02, 0.1]); }
  }
  return q.finish();
}

/** Which body and colour each of the game's vehicles wears: by its place in the list, so it never asks for a random number. */
const CAR_LOOKS = ['sedan', 'pickup', 'suv', 'sedan', 'van', 'pickup', 'sedan', 'suv'], TRUCK_COLORS = [0x9b1c1c, 0xe4e6ea, 0x1f3a8a, 0x0f5c46, 0xc7781a, 0x3d434b];
// Every second truck pulls a box trailer: i70.js hangs the campaign banners on those.
export const lookOf = (i, semi) => semi ? { kind: 'tractor', trailer: i % 8 === 0 ? 'box' : i % 16 === 4 ? 'tank' : 'hay', color: TRUCK_COLORS[(i / 4) % 6] } : { kind: CAR_LOOKS[(i - (i >> 2) - 1) % 8] };

/**
 * For i70.js: traffic = the game's list (mesh is an empty group it moves), colors = its colour list, troopers = its patrol cars.
 * sun = i70-sun.js: where it casts real shadows, `casters` throw them (even for vehicles just out of view) and the soft patches stay away.
 * update(camera) copies positions into the batches, skipping whatever is out of view; close vehicles use the full shapes on a desktop.
 */
export function createFleet({ THREE, NIGHT, scene, traffic, troopers, colors, sun = null, glow = null }) {
  const material = vehicleMaterial({ THREE, NIGHT }), blob = shadowMaterial({ THREE, NIGHT }), NEAR = 45, MID = 110, FAR = 1300, root = new THREE.Group(); root.name = 'i70-fleet'; scene.add(root);
  const cars = traffic.map((c, i) => { const l = lookOf(i, c.semi); return { it: c, ...l, tint: new THREE.Color(l.color ?? colors[i % colors.length]), r: c.semi ? 0.5 : BODIES[l.kind].r, reach: c.semi ? 8.6 : 2.7 }; }), patrol = troopers.map((t) => ({ it: t, kind: 'patrol', tint: new THREE.Color(0x13233f), r: BODIES.sedan.r, reach: 2.7, bar: t.mesh.userData.bar })), all = [...cars, ...patrol]; for (const v of all) { v.lamps = lampsOf(v.kind); v.slowing = brakeWatch(); } // glow = { light, time, own }: the light on the road after dark (i70-light.js)
  const need = {}; for (const v of all) for (const k of [v.kind, v.trailer]) if (k) need[k] = (need[k] || 0) + 1;
  const shape = (k, d) => d === 'far' ? buildDistant(k) : k === 'patrol' ? buildCar('sedan', d, true) : k === 'tractor' ? buildTractor(d) : TRAILERS.includes(k) ? buildTrailer(k, d) : buildCar(k, d), make = (d) => Object.fromEntries(Object.entries(need).map(([k, count]) => { const m = vehicleBatch({ THREE, material, data: shape(k, d), count, name: `i70-fleet-${k}-${d === 'far' ? d : d ? 'full' : 'light'}` }); m.count = 0; m.visible = false; m.receiveShadow = true; root.add(m); return [k, m]; }));
  const far = make('far'), mid = make(false); let near = null, detail = false, casters = null; const plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  /** Drawn into the shadow map only: a count of nothing everywhere else. */
  const caster = ([k, m]) => { const c = new THREE.InstancedMesh(m.geometry, plain, need[k]); c.name = `i70-fleet-${k}-caster`; c.frustumCulled = false; c.castShadow = true; c.count = c.userData.n = 0; c.onBeforeShadow = () => { c.count = c.userData.n; }; c.onAfterShadow = () => { c.count = 0; }; root.add(c); return [k, c]; };
  const shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blob, all.length); shadows.name = 'i70-fleet-shadows'; shadows.frustumCulled = false; shadows.renderOrder = 1; root.add(shadows);
  const words = document.createElement('canvas'); words.width = 512; words.height = 256; { const g = words.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#13233f'; g.font = '900 84px "Arial Narrow", Arial, sans-serif'; g.fillText('ROAD PATROL', 256, 58, 490); g.fillStyle = '#c98a1e'; g.fillRect(16, 106, 480, 12); g.fillStyle = '#e9edf2'; g.font = '900 104px Arial, sans-serif'; g.fillText('PATROL', 256, 196, 480); }
  const sheet = new THREE.CanvasTexture(words); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 4; const L = patrolLettering(), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L.position, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(L.uv, 2)); lg.computeVertexNormals();
  const letters = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ map: sheet, alphaTest: 0.5, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), patrol.length); letters.name = 'i70-fleet-lettering'; letters.frustumCulled = false; root.add(letters);
  const view = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(), flat = new THREE.Matrix4(), lift = new THREE.Vector3();
  return {
    root, material, get detail() { return detail; }, get batches() { return { far, mid, near }; },
    setDetail(on, env = null) { if (on === detail) return; if (on && !near) near = make(true); if (on && sun) casters ??= Object.fromEntries(Object.entries(mid).map(caster)); detail = on; if (!on && near) for (const m of Object.values(near)) m.visible = false; material.envMap = on ? env : null; material.envMapIntensity = NIGHT ? 0.8 : 0.6; material.metalness = on ? 0.3 : 0.12; material.needsUpdate = true; },
    update(camera) {
      camera.updateMatrixWorld(); view.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const sets = detail ? [far, mid, near] : [far, mid]; for (const s of sets) for (const m of Object.values(s)) m.count = 0; let shade = 0, text = 0; const lit = !!(casters && sun.on), now = glow ? glow.time() : 0; glow?.light.begin(camera); if (casters) for (const c of Object.values(casters)) { c.userData.n = 0; c.visible = lit; }
      for (const v of all) {
        const { mesh } = v.it, p = mesh.position; if (!mesh.visible || !p.x && !p.z) continue; const d = p.distanceTo(camera.position); if (d > FAR) continue; const slowing = !!glow && v.slowing(v.it.s, now); if (glow) { mesh.updateMatrix(); glow.light.vehicle(mesh.matrix, v.lamps, d, slowing, v.it.state !== 'parked'); } const real = lit && sun.covers(p); if (lit && sun.covers(p, v.reach)) { mesh.updateMatrix(); for (const k of [v.kind, v.trailer]) if (k) { const c = casters[k]; c.setMatrixAt(c.userData.n++, mesh.matrix); c.instanceMatrix.needsUpdate = true; } } ball.center.set(p.x, 1.6, p.z); ball.radius = v.reach; if (!view.intersectsSphere(ball)) continue;
        mesh.updateMatrix(); const close = d - v.reach, set = close > (v.trailer ? MID * 1.5 : MID) ? far : detail && close < NEAR ? near : mid, roll = (v.it.s * (v.it.dir ?? 1) / v.r) % (Math.PI * 2);
        for (const k of [v.kind, v.trailer]) if (k) { const m = set[k], i = m.count++; m.setMatrixAt(i, mesh.matrix); m.setColorAt(i, v.tint); m.geometry.attributes.live.setXYZW(i, roll, v.bar ? v.bar.red.emissiveIntensity * 0.42 : 0, v.bar ? v.bar.blue.emissiveIntensity * 0.42 : 0, slowing ? 2 : 0); }
        if (d < 260 && !real) { const long = !!v.trailer; shadows.setMatrixAt(shade++, flat.makeScale(long ? 3.6 : 2.7, 1, long ? 17.4 : 5.6).setPosition(lift.set(0, 0.03, long ? 0.6 : 0)).premultiply(mesh.matrix)); }
        if (v.bar && d < 160) letters.setMatrixAt(text++, mesh.matrix);
      }
      if (glow) { glow.own(glow.light); glow.light.end(); }
      shadows.count = shade; letters.count = text; shadows.instanceMatrix.needsUpdate = letters.instanceMatrix.needsUpdate = true;
      for (const s of sets) for (const m of Object.values(s)) if ((m.visible = m.count > 0)) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.geometry.attributes.live.needsUpdate = true; }
    },
  };
}
