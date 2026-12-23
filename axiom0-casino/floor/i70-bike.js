/**
 * I-70 PLAYER MOTORCYCLE — an original twin-cylinder roadster with a rider in helmet, jacket and gloves. No real make or badge.
 * Made from numbers with the tools in i70-vehicle.js: one draw for bike and rider, one for the soft shadow. No downloads.
 * Looks only: it is told the speed and never writes the drive. The game still leans it, exactly as it leaned the old one.
 */
import { Shop, lerp, shadowMaterial, vehicleBatch, vehicleMaterial } from './i70-vehicle.js';

/** Half width, height and half length it must stay inside: the old block bike's height and length; only the bars and elbows are wider. */
export const BOX = Object.freeze({ x: 0.4, y: 2.06, z: 1.19 });
export const TYRE = Object.freeze({ r: 0.335, front: 0.8, rear: -0.77 });
const BLACK = [0.02, 0.021, 0.024], DARK = [0.045, 0.047, 0.052], STEEL = [0.5, 0.51, 0.53], CAST = [0.16, 0.165, 0.175], JACKET = [0.026, 0.028, 0.034], JEANS = [0.022, 0.026, 0.038], GLOVE = [0.012, 0.012, 0.013], GOLD = [0.913, 0.485, 0.054], PIPING = [0.34, 0.35, 0.36];

export function buildBike(detail, rider = true) {
  const q = new Shop(), n = detail ? 10 : 6, W = detail ? 30 : 16, R = TYRE.r, oval = (y, z, w, h, k, low = 1) => Array.from({ length: k }, (_, i) => { const a = (i + 0.5) / k * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.8 * w, y + (s < 0 ? s * low : s) * h, z]; });
  // wheels, discs, fork, swinging arm
  q.wheel({ x: 0, y: R, z: TYRE.front, r: R, w: 0.12, rim: 0.225, open: true, hub: CAST }, W); q.wheel({ x: 0, y: R, z: TYRE.rear, r: R, w: 0.17, rim: 0.22, open: true, hub: CAST }, W);
  for (const [x, z, r] of [[0.075, TYRE.front, 0.14], [-0.075, TYRE.front, 0.14], [-0.1, TYRE.rear, 0.11]]) q.tube('steel', [[x - 0.004, R, z, r], [x + 0.004, R, z, r]], detail ? 20 : 10, STEEL);
  q.sides((s) => {
    q.tube('steel', [[s * 0.1, R, TYRE.front, 0.026], [s * 0.1, 0.68, 0.605, 0.026]], n, STEEL); q.tube('trim', [[s * 0.1, 0.66, 0.615, 0.034], [s * 0.1, 1.04, 0.42, 0.034]], n, DARK);
    q.tube('trim', [[s * 0.115, R, TYRE.rear, 0.03], [s * 0.11, 0.42, -0.2, 0.034]], n, DARK); q.tube('steel', [[s * 0.135, 0.4, TYRE.rear + 0.04, 0.03], [s * 0.125, 0.76, -0.55, 0.03]], n, STEEL);
    // frame: down from the steering head, under the engine, up to the seat and back
    q.tube('trim', [[s * 0.03, 0.94, 0.42, 0.024], [s * 0.12, 0.5, 0.33, 0.022], [s * 0.13, 0.3, 0.2, 0.022], [s * 0.13, 0.29, -0.18, 0.022], [s * 0.12, 0.5, -0.33, 0.022], [s * 0.11, 0.77, -0.42, 0.022], [s * 0.09, 0.8, -0.86, 0.02]], detail ? 8 : 4, BLACK);
    q.tube('steel', [[s * 0.14, 0.355, -0.12, 0.014], [s * 0.255, 0.35, -0.12, 0.014]], 5, STEEL); // foot pegs
  });
  if (detail) q.sides((s) => { const y0 = 0.42, y1 = 0.74, z0 = TYRE.rear + 0.05, z1 = -0.555; for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7; q.tube('trim', [[s * lerp(0.135, 0.126, t), lerp(y0, y1, t) - 0.008, lerp(z0, z1, t), 0.044], [s * lerp(0.135, 0.126, t), lerp(y0, y1, t) + 0.008, lerp(z0, z1, t) + 0.005, 0.044]], 8, BLACK); } });
  // front mudguard
  { const k = detail ? 8 : 4, ring = (i) => { const a = lerp(0.35, 2.3, i / k), at = (x, r) => [x, R + Math.sin(a) * r, TYRE.front + Math.cos(a) * r]; return [at(0.068, R + 0.012), at(0.05, R + 0.034), at(-0.05, R + 0.034), at(-0.068, R + 0.012)]; }; q.loft('paint', Array.from({ length: k + 1 }, (_, i) => ring(i)), [1, 1, 1]); }
  // engine: crankcase, two finned cylinders in a V, covers, two pipes joining a silencer on the right
  q.bar('trim', 0.15, 0.27, 0.5, -0.22, 0.24, 0.04, CAST); q.sides((s) => { q.tube('steel', [[s * 0.14, 0.385, 0.05, 0.105], [s * 0.185, 0.385, 0.05, 0.085]], detail ? 16 : 8, STEEL); q.tube('steel', [[s * 0.14, 0.4, -0.15, 0.07], [s * 0.17, 0.4, -0.15, 0.055]], detail ? 12 : 6, CAST); });
  for (const [z, lean] of [[0.17, 0.32], [-0.09, -0.28]]) { const c = detail ? 7 : 3; for (let i = 0; i < c; i++) { const y = lerp(0.52, 0.71, i / (c - 1)), h = detail ? 0.009 : 0.026, k = z + (y - 0.5) * lean; q.bar('steel', 0.125, y - h, y + h, k - 0.085, k + 0.085, 0.012, [0.3, 0.305, 0.315]); } q.bar('trim', 0.095, 0.48, 0.755, z - 0.045, z + 0.075, 0.02, DARK); }
  q.tube('steel', [[0.09, 0.62, 0.3, 0.026], [0.14, 0.5, 0.4, 0.026], [0.185, 0.31, 0.3, 0.026], [0.2, 0.27, 0.05, 0.026], [0.205, 0.29, -0.25, 0.03]], n, STEEL); q.tube('steel', [[0.09, 0.6, -0.2, 0.026], [0.17, 0.48, -0.26, 0.026], [0.205, 0.31, -0.3, 0.03]], n, STEEL);
  q.tube('steel', [[0.205, 0.285, -0.22, 0.032], [0.21, 0.3, -0.34, 0.052], [0.22, 0.345, -0.84, 0.056], [0.222, 0.35, -0.9, 0.044]], detail ? 14 : 8, STEEL); q.tube('trim', [[0.222, 0.35, -0.899, 0.03], [0.222, 0.35, -0.903, 0.03]], 8, [0.005, 0.005, 0.005]);
  // tank, seat, tail
  const T = detail ? 14 : 8; q.loft('paint', [[0.46, 0.05, 0.06], [0.42, 0.105, 0.105], [0.28, 0.155, 0.14], [0.1, 0.165, 0.135], [-0.06, 0.13, 0.11], [-0.14, 0.09, 0.075]].map(([z, w, h]) => oval(0.89 - (0.46 - z) * 0.05, z, w, h, T, 0.75)), [1, 1, 1]); q.tube('steel', [[0, 1.0, 0.18, 0.045], [0, 1.03, 0.18, 0.04]], detail ? 14 : 8, STEEL);
  q.loft('cloth', [[-0.08, 0.1, 0.03], [-0.16, 0.13, 0.05], [-0.42, 0.155, 0.055], [-0.62, 0.13, 0.055], [-0.74, 0.1, 0.05]].map(([z, w, h]) => oval(0.835 + (z < -0.5 ? 0.03 : 0), z, w, h, T, 0.8)), [0.014, 0.014, 0.015]);
  q.loft('paint', [[-0.56, 0.11, 0.045], [-0.76, 0.115, 0.065], [-0.92, 0.085, 0.05], [-0.97, 0.07, 0.04]].map(([z, w, h]) => oval(0.835 + (-0.56 - z) * 0.09, z, w, h, T, 0.9)), [1, 1, 1]);
  q.bar('tail', 0.075, 0.832, 0.888, -0.995, -0.96, 0.012, [0.35, 0.02, 0.02]);
  q.bar('trim', 0.075, 0.5, 0.82, -0.95, -0.92, 0.01, BLACK); q.bar('trim', 0.1, 0.55, 0.68, -0.975, -0.955, 0.008, [0.62, 0.66, 0.69]); q.bar('trim', 0.085, 0.563, 0.586, -0.978, -0.97, 0.004, [0.03, 0.08, 0.17]); // plain plate
  q.sides((s) => { q.tube('trim', [[s * 0.07, 0.8, -0.94, 0.01], [s * 0.15, 0.8, -0.94, 0.01]], 5, BLACK); q.tube('tail', [[s * 0.15, 0.8, -0.965, 0.022], [s * 0.15, 0.8, -0.925, 0.026]], detail ? 10 : 6, [0.5, 0.16, 0.01]); });
  // bars, headlamp, clocks, mirrors
  q.tube('steel', [[-0.37, 1.1, 0.27, 0.013], [-0.2, 1.12, 0.33, 0.013], [-0.09, 1.06, 0.4, 0.013], [0.09, 1.06, 0.4, 0.013], [0.2, 1.12, 0.33, 0.013], [0.37, 1.1, 0.27, 0.013]], detail ? 8 : 5, DARK);
  q.tube('trim', [[0, 0.93, 0.44, 0.06], [0, 0.93, 0.5, 0.095], [0, 0.93, 0.59, 0.105]], detail ? 18 : 10, BLACK); q.tube('steel', [[0, 0.93, 0.585, 0.108], [0, 0.93, 0.605, 0.104]], detail ? 18 : 10, STEEL); q.tube('head', [[0, 0.93, 0.6, 0.092], [0, 0.93, 0.615, 0.08]], detail ? 18 : 10, [1, 0.97, 0.88]);
  q.sides((s) => { q.tube('trim', [[s * 0.055, 1.06, 0.42, 0.042], [s * 0.055, 1.1, 0.4, 0.046]], detail ? 14 : 7, BLACK); q.tube('trim', [[s * 0.27, 1.12, 0.3, 0.008], [s * 0.31, 1.24, 0.3, 0.008]], 5, BLACK); q.tube('trim', [[s * 0.325, 1.27, 0.315, 0.056, 0.04], [s * 0.325, 1.27, 0.295, 0.056, 0.04]], detail ? 12 : 6, BLACK); q.tube('glass', [[s * 0.325, 1.27, 0.2955, 0.048, 0.033], [s * 0.325, 1.27, 0.2935, 0.048, 0.033]], detail ? 12 : 6, [0.2, 0.26, 0.32]); q.tube('steel', [[s * 0.22, 1.1, 0.35, 0.007], [s * 0.35, 1.085, 0.32, 0.007]], 4, STEEL); });

  if (!rider) return q.finish();
  // the rider: hips, a back that leans in, shoulders; arms to the bars, legs to the pegs
  const B = detail ? 16 : 10, back = [[0.86, -0.3, 0.155, 0.13], [0.98, -0.29, 0.155, 0.12], [1.1, -0.25, 0.15, 0.112], [1.24, -0.19, 0.175, 0.12], [1.36, -0.125, 0.2, 0.125], [1.44, -0.08, 0.2, 0.115], [1.51, -0.035, 0.15, 0.09], [1.57, 0.0, 0.08, 0.072]];
  const body = back.map(([y, z, rx, rz]) => [0.86 + (y - 0.86) * 0.82, z, rx, rz]).map(([y, z, rx, rz]) => Array.from({ length: B }, (_, i) => { const a = (i + 0.5) / B * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.85 * rx, y - s * rz * 0.35, z + Math.sign(s) * Math.abs(s) ** 0.9 * rz]; }));
  q.loft('cloth', body, JACKET, true, (i) => i === 0 ? ['cloth', JEANS] : i === 4 ? ['trim', PIPING] : null); // a grey reflective band across the shoulders
  q.sides((s) => {
    q.tube('cloth', [[s * 0.15, 1.33, -0.075, 0.07], [s * 0.225, 1.305, -0.055, 0.076], [s * 0.285, 1.21, 0.03, 0.058], [s * 0.315, 1.18, 0.09, 0.054], [s * 0.318, 1.14, 0.18, 0.047], [s * 0.31, 1.12, 0.235, 0.042]], n, JACKET);
    q.tube('trim', [[s * 0.309, 1.13, 0.19, 0.05], [s * 0.309, 1.12, 0.245, 0.044]], n, GLOVE); q.tube('trim', [[s * 0.262, 1.118, 0.285, 0.046], [s * 0.3, 1.115, 0.28, 0.052], [s * 0.352, 1.105, 0.27, 0.044]], n, GLOVE); // cuff, fist on the grip
    q.tube('cloth', [[s * 0.085, 0.92, -0.3, 0.1], [s * 0.15, 0.9, -0.13, 0.092], [s * 0.215, 0.845, 0.1, 0.073], [s * 0.225, 0.8, 0.165, 0.067], [s * 0.225, 0.72, 0.15, 0.064], [s * 0.22, 0.52, 0.01, 0.052]], n, JEANS);
    q.tube('trim', [[s * 0.22, 0.6, 0.065, 0.06], [s * 0.22, 0.43, -0.05, 0.05], [s * 0.22, 0.39, -0.055, 0.052]], n, BLACK); q.tube('trim', [[s * 0.22, 0.39, -0.12, 0.042, 0.03], [s * 0.22, 0.39, -0.02, 0.05, 0.036], [s * 0.222, 0.385, 0.09, 0.047, 0.032], [s * 0.222, 0.38, 0.13, 0.03, 0.02]], n, BLACK); // boot
  });
  q.tube('cloth', [[0, 1.4, -0.02, 0.07], [0, 1.5, 0.03, 0.062]], n, GLOVE);
  // full-face helmet: gold shell, dark visor, black edge
  { const across = detail ? 24 : 12, up = detail ? 14 : 8, C = [0, 1.64, 0.065], ring = (k) => { const e = lerp(-0.92, Math.PI / 2 - 0.06, k / up); return Array.from({ length: across }, (_, i) => { const a = i / across * Math.PI * 2, c = Math.cos(e), z = Math.cos(a) * c, chin = z > 0 && e < 0.1 ? 1.1 : 1; return [C[0] + Math.sin(a) * c * 0.15, C[1] + Math.sin(e) * (e < 0 ? 0.178 : 0.158), C[2] + z * 0.178 * chin]; }); };
    q.loft('gloss', Array.from({ length: up + 1 }, (_, k) => ring(k)), GOLD, true, (k, i) => { const a = (i + 0.5) / across * 2, side = Math.min(a, 2 - a), e = lerp(-0.92, Math.PI / 2 - 0.06, (k + 0.5) / up); return k === 0 ? ['trim', BLACK] : side < 0.4 && e > -0.22 && e < 0.42 ? ['glass', [0.012, 0.015, 0.02]] : null; }); }
  return q.finish();
}

/** For i70.js. Made once when the page loads; dress(group, colour) puts it into the group the game drives and leans. */
export function createPlayerBike({ THREE, NIGHT }) {
  const material = vehicleMaterial({ THREE, NIGHT }), make = (d) => vehicleBatch({ THREE, material, data: buildBike(d), count: 1, name: 'i70-bike' + (d ? '-full' : '') }), root = new THREE.Group(); root.name = 'i70-bike';
  const light = make(false), shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.7).rotateX(-Math.PI / 2), shadowMaterial({ THREE, NIGHT })); shadow.position.y = 0.035; shadow.renderOrder = 1; root.add(light, shadow);
  let full = null, detail = false, roll = 0, last = 0, glow = 0;
  const show = () => { for (const m of [light, full]) if (m) { const l = m.geometry.attributes.live; l.setXYZW(0, roll, 0, 0, glow > 0 ? 1.4 : 0); l.needsUpdate = true; } };
  return {
    root, material, shadow, get braking() { return glow > 0; }, get detail() { return detail; },
    dress(group, color) { group.clear(); for (const m of [light, full]) if (m) { m.instanceColor.setXYZ(0, ...material.color.clone().set(color).toArray()); m.instanceColor.needsUpdate = true; } last = 0; group.add(root); return group; },
    /** env = the painted sky the coupe already reflects. */
    setDetail(on, env = null) { if (on === detail) return; if (on && !full) { full = make(true); full.instanceColor.copyArray(light.instanceColor.array); root.add(full); } detail = on; light.visible = !on; if (full) full.visible = on; material.envMap = on ? env : null; material.envMapIntensity = NIGHT ? 0.8 : 0.6; material.metalness = on ? 0.3 : 0.12; material.needsUpdate = true; show(); },
    update(dt, v) { if (dt <= 0) return; roll = (roll + v / TYRE.r * dt) % (Math.PI * 2); const slowing = v < last - 6 * dt; last = v; glow = slowing ? 0.18 : Math.max(0, glow - dt); if (root.parent) shadow.rotation.z = -root.parent.rotation.z; show(); },
  };
}
