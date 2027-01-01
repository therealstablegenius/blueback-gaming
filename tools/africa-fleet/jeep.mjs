import { V, T, Part, box, cyl, cylX, cylZ, sph, at, pipe, slab, bar, rounded, lathe, patch, cut, keep, join, decal, mirror } from './kit.mjs';
import { R } from './decals.mjs';
const SAND = 0xb8965c, AMBER = 0xc86a10, PI = Math.PI;

export function wheel({ r, w, rim = 0.58, blocks = 26, tone = 0x9b8a63, spokes = 8, lugs = 6 }) {
  const p = new Part('wheel'), h = w / 2, ri = r * rim, tr = r - 0.018;
  // tyre carcass, shoulder to bead
  const prof = [[ri - 0.012, -h * 0.72], [ri + 0.012, -h * 0.8], [ri + (r - ri) * 0.35, -h * 0.97], [ri + (r - ri) * 0.62, -h * 0.98], [tr - 0.012, -h * 0.9], [tr, -h * 0.78], [tr + 0.003, 0], [tr, h * 0.78], [tr - 0.012, h * 0.9], [ri + (r - ri) * 0.62, h * 0.98], [ri + (r - ri) * 0.35, h * 0.97], [ri + 0.012, h * 0.8], [ri - 0.012, h * 0.72]];
  p.add(lathe(prof, 56).rotateZ(-PI / 2), 'rubber', { lod: 2 });
  for (const s of [-1, 1]) p.add(at(new T.TorusGeometry(ri + (r - ri) * 0.5, 0.004, 5, 56), s * h * 0.975, 0, 0, 0, PI / 2), 'rubber', { lod: 0 });
  // tread: staggered centre blocks and shoulder lugs, cut from real pieces
  const tread = [], step = PI * 2 / blocks;
  for (let i = 0; i < blocks; i++) { const a = i * step; for (const [x, da, bw, bl, sk] of [[-h * 0.24, 0, w * 0.2, 0.62, 0.35], [h * 0.24, 0.5, w * 0.2, 0.62, -0.35], [-h * 0.72, 0.5, w * 0.24, 0.66, 0.12], [h * 0.72, 0, w * 0.24, 0.66, -0.12]]) { const g = box(bw, 0.024, r * step * bl, 0.004, 1); g.rotateY(sk); g.translate(0, tr + 0.006, 0); g.rotateX(a + da * step); g.translate(x, 0, 0); tread.push(g); } for (const s of [-1, 1]) { const g = box(0.016, 0.05, r * step * 0.5, 0.004, 1); g.rotateZ(s * 0.18); g.translate(s * h * 0.95, tr - 0.03, 0); g.rotateX(a + (s > 0 ? 0 : 0.5) * step); tread.push(g); } }
  p.add(join(tread), 'rubber', { lod: 1, c: 0x17181a });
  // steel rim: barrel, dished face with real holes, hub, nuts
  p.add(lathe([[ri - 0.004, -h * 0.76], [ri + 0.008, -h * 0.74], [ri - 0.006, -h * 0.62], [ri - 0.035, -h * 0.4], [ri - 0.04, h * 0.3], [ri - 0.012, h * 0.6], [ri + 0.008, h * 0.74], [ri - 0.004, h * 0.79], [ri - 0.02, h * 0.74], [ri - 0.026, h * 0.55], [ri - 0.05, h * 0.28], [ri - 0.055, -h * 0.4], [ri - 0.03, -h * 0.7]], 48).rotateZ(-PI / 2), 'paint', { c: tone, lod: 2 });
  let face = lathe([[0.0, h * 0.5], [ri * 0.34, h * 0.5], [ri * 0.42, h * 0.44], [ri * 0.66, h * 0.56], [ri * 0.82, h * 0.5], [ri - 0.05, h * 0.26], [ri - 0.05, h * 0.18], [ri * 0.8, h * 0.42], [ri * 0.66, h * 0.47], [ri * 0.42, h * 0.35], [0, h * 0.4]], 48).rotateZ(-PI / 2);
  const holes = []; for (let i = 0; i < spokes; i++) { const a = (i + 0.5) / spokes * PI * 2; holes.push(at(cylX(ri * 0.1, w, 14), 0, Math.cos(a) * ri * 0.6, Math.sin(a) * ri * 0.6, 0, 0, 0)); }
  p.add(cut(face, holes), 'paint', { c: tone, lod: 1 }); p.add(at(cylX(ri * 0.86, 0.02, 24), h * 0.2, 0, 0), 'dark', { lod: 2 });
  p.add(at(cylX(ri * 0.2, h * 0.34, 20, ri * 0.17), h * 0.62, 0, 0), 'dark', { lod: 1 }); p.add(at(cylX(ri * 0.12, 0.02, 16), h * 0.82, 0, 0), 'steel', { lod: 0 });
  for (let i = 0; i < lugs; i++) { const a = i / lugs * PI * 2; p.add(at(cylX(0.011, 0.03, 6), h * 0.56, Math.cos(a) * ri * 0.3, Math.sin(a) * ri * 0.3), 'chrome', { lod: 0 }); }
  p.add(at(cylX(ri * 0.55, h * 0.3, 24), -h * 0.55, 0, 0), 'steel', { c: 0x3b3d40, lod: 1 }); // brake drum
  p.add(at(cylX(0.004, 0.05, 6), h * 0.6, ri * 0.86, 0, 0, 0, 0), 'rubber', { lod: 0 });
  return p;
}

export function jeep() {
  const b = new Part('body'), C = { c: SAND };
  const arch = (z, r = 0.575) => at(cylX(r, 0.62, 40), 0.9, 0.45, z), arches = [1.35, -1.35].flatMap((z) => [arch(z), mirror(arch(z))]);
  // ---- front end ----
  const grille = at(box(1.06, 0.34, 0.2, 0.05), 0, 0.98, 2.12);
  const nose = cut(slab(rounded([[0.93, 0.6], [2.13, 0.66], [2.15, 1.1], [2.1, 1.2], [0.93, 1.24]], [0.01, 0.06, 0.05, 0.05, 0.01]), -0.915, 0.915, 0.035, 3), ...arches.filter((_, i) => i < 2), grille, at(cylZ(0.137, 0.2, 32), 0.715, 0.98, 2.14), at(cylZ(0.137, 0.2, 32), -0.715, 0.98, 2.14));
  b.add(nose, 'paint', { ...C, lod: 2, tess: 0.16 });
  const hoodTop = (x) => 0.026 - 0.05 * x * x + (Math.abs(x) < 0.34 ? 0.018 * (0.5 + 0.5 * Math.cos(Math.min(1, Math.max(0, (Math.abs(x) - 0.22) / 0.12)) * PI)) : 0);
  const hp = []; for (let i = 0; i <= 32; i++) { const x = -0.735 + 1.47 * i / 32; hp.push([x, hoodTop(x)]); } const hs = new T.Shape(); hs.moveTo(-0.735, -0.1); hp.forEach((q) => hs.lineTo(...q)); hs.lineTo(0.735, -0.1); hs.closePath();
  b.add(at(bar(hs, 0.955, 2.115, 0.022, 4), 0, 1.35, 0, 0.055, 0, 0), 'paint', { ...C, lod: 2, tess: 0.16 });
  for (const x of [-0.5, 0.5]) { b.add(at(box(0.05, 0.03, 0.09, 0.008), x, 1.262, 2.045), 'plastic', { lod: 0 }); b.add(at(box(0.03, 0.09, 0.03, 0.008), x * 1.5, 1.2, 1.92), 'rubber', { lod: 0 }); }
  for (let i = 0; i < 5; i++) b.add(at(box(0.2, 0.006, 0.014, 0.002, 1), 0.48, 1.312 - i * 0.0012, 1.3 - i * 0.032, 0.055), 'plastic', { lod: 0, both: true });
  // grille, lamps, badge
  b.add(at(box(1.05, 0.33, 0.015, 0.002), 0, 0.98, 2.03), 'gloss', { lod: 2 });
  for (let i = 0; i < 6; i++) b.add(at(box(1.02, 0.02, 0.035, 0.006), 0, 0.85 + i * 0.052, 2.085, 0.3), 'plastic', { lod: 1 });
  for (const x of [-0.35, 0, 0.35]) b.add(at(box(0.016, 0.31, 0.02, 0.004), x, 0.98, 2.065), 'plastic', { lod: 0 });
  b.add(pipe([[-0.52, 0.825, 2.135], [0.52, 0.825, 2.135], [0.52, 1.135, 2.13], [-0.52, 1.135, 2.13], [-0.52, 0.825, 2.135]], 0.012, 8, 0.05), 'dark', { lod: 1 });
  const lamp = (x, y, z, r, white = true) => { b.add(at(lathe([[r, 0.0], [r * 0.98, 0.018], [r * 0.86, 0.02], [r * 0.84, -0.01], [r * 0.5, -0.045], [0.02, -0.06], [0.0, -0.06]], 32).rotateX(PI / 2), x, y, z), 'chrome', { lod: 1, clean: 1 }); b.add(at(sph(r * 0.87, 24, 8), x, y, z - 0.008, PI / 2, 0, 0, 1, 0.2, 1), 'paint', { group: white ? 'head' : 'tail', lod: 2, clean: 1 }); b.add(at(new T.TorusGeometry(r * 0.98, 0.009, 8, 32), x, y, z + 0.008), 'dark', { lod: 1 }); };
  lamp(0.715, 0.98, 2.118, 0.118); lamp(-0.715, 0.98, 2.118, 0.118);
  for (const s of [-1, 1]) { b.add(at(box(0.1, 0.045, 0.03, 0.012), s * 0.81, 1.135, 2.118), 'gloss', { c: AMBER, lod: 1, clean: 0.8 }); b.add(at(box(0.02, 0.05, 0.11, 0.009), s * 0.925, 1.08, 1.98), 'gloss', { c: AMBER, lod: 0, clean: 0.8 }); }
  // wheel-arch flares and liners
  for (const z of [1.35, -1.35]) { const a0 = 0.1, l = PI - 0.05, fl = lathe([[0.57, 0], [0.585, 0], [0.6, 0.06], [0.6, 0.25], [0.585, 0.285], [0.555, 0.29], [0.565, 0.26], [0.57, 0.06]], 36, 0, PI * 1.06).rotateZ(-PI / 2).rotateX(PI * 1.03); b.add(at(fl, 0.885, 0.45, z), 'plastic', { both: true, lod: 2 });
    b.add(at(lathe([[0.57, 0], [0.57, 0.4]], 28, 0, PI).rotateZ(-PI / 2).rotateX(PI), 0.5, 0.45, z), 'matte', { c: 0x151515, both: true, lod: 1 });
    for (let i = 0; i < 9; i++) { const a = PI * (0.04 + 0.92 * i / 8); b.add(at(cylX(0.008, 0.008, 8), 0.918 + 0.02, 0.45 + Math.sin(a) * 0.612 - 0.006, z + Math.cos(a) * 0.612), 'dark', { lod: 0, both: true }); } }
  // ---- cab: cowl, floor, sills, doors with true gaps ----
  b.add(at(box(1.83, 0.16, 0.14, 0.03), 0, 1.2, 0.885), 'paint', { ...C, lod: 2 });
  for (const x of [-0.45, 0.1, 0.5]) b.add(at(box(0.32, 0.012, 0.05, 0.004), x, 1.283, 0.9), 'plastic', { lod: 0 });
  b.add(at(box(1.66, 0.05, 3.0, 0.01), 0, 0.645, -0.58), 'interior', { lod: 2 });
  b.add(at(box(1.66, 0.55, 0.03, 0.01), 0, 0.92, 0.9), 'interior', { lod: 1 });
  b.add(at(box(0.13, 0.13, 1.75, 0.03), 0.84, 0.63, 0.06), 'paint', { ...C, both: true, lod: 2 });
  const skin = (pts, r, x0 = 0.862, x1 = 0.915) => slab(rounded(pts, r), x0, x1, 0.016, 3);
  const front = [[0.055, 0.705], [0.83, 0.705], [0.83, 1.235], [0.055, 1.235]], rear = [[0.035, 0.705], [0.035, 1.235], [-0.765, 1.235], [-0.765, 0.94], [-0.66, 0.705]];
  const rib = (z0, z1) => at(box(0.02, 0.012, z1 - z0, 0.005), 0.915, 1.115, (z0 + z1) / 2);
  for (const d of [front, rear]) b.add(skin(d, 0.035), 'paint', { ...C, both: true, lod: 2, tess: 0.16 });
  b.add([rib(0.09, 0.8), rib(-0.73, 0.0)], 'paint', { ...C, both: true, lod: 0 });
  for (const [z0, z1] of [[0.055, 0.83], [-0.765, 0.035]]) { b.add(at(box(0.07, 0.022, z1 - z0 - 0.02, 0.009), 0.885, 1.245, (z0 + z1) / 2), 'rubber', { both: true, lod: 1 }); b.add(at(box(0.02, 0.36, z1 - z0 - 0.14, 0.01), 0.856, 0.98, (z0 + z1) / 2), 'interior', { c: 0x4a3c2a, both: true, lod: 1 }); b.add(pipe([[0.84, 1.03, z1 - 0.18], [0.8, 1.06, z1 - 0.2], [0.8, 1.06, z0 + 0.24], [0.84, 1.03, z0 + 0.22]], 0.012, 8, 0.03), 'plastic', { both: true, lod: 0 }); }
  for (const z of [0.15, -0.665]) { b.add(at(box(0.018, 0.05, 0.14, 0.008), 0.918, 1.175, z), 'dark', { both: true, lod: 1 }); b.add(pipe([[0.917, 1.178, z - 0.055], [0.945, 1.178, z - 0.045], [0.945, 1.178, z + 0.045], [0.917, 1.178, z + 0.055]], 0.008, 8, 0.015), 'chrome', { both: true, lod: 0 }); }
  for (const z of [0.835, 0.045]) for (const y of [0.83, 1.1]) b.add([at(cyl(0.014, 0.075, 10), 0.925, y, z), at(box(0.016, 0.05, 0.07, 0.004), 0.915, y, z - 0.045)], 'dark', { both: true, lod: 0 });
  b.add(at(box(0.06, 0.6, 0.12, 0.01), 0.87, 0.94, 0.895), 'paint', { c: 0x6a5636, both: true, lod: 1 });
  // ---- rear tub ----
  const tub = cut(skin([[-0.775, 0.94], [-0.775, 1.235], [-2.13, 1.235], [-2.13, 0.66], [-0.7, 0.66]], [0.02, 0.02, 0.05, 0.08, 0.02]), arch(-1.35)); b.add(tub, 'paint', { ...C, both: true, lod: 2, tess: 0.16 });
  b.add(at(box(1.72, 0.57, 0.05, 0.015), 0, 0.95, -2.115), 'paint', { ...C, lod: 2, tess: 0.2 }); b.add(at(box(1.5, 0.4, 0.02, 0.05), 0, 0.96, -2.143), 'paint', { ...C, lod: 1 });
  b.add(at(box(0.07, 0.022, 1.34, 0.009), 0.885, 1.245, -1.455), 'rubber', { both: true, lod: 1 });
  b.add(at(box(0.36, 0.05, 1.3, 0.015), 0.68, 1.03, -1.42), 'interior', { c: 0x6d5a3b, both: true, lod: 1 });
  b.add(at(box(0.03, 0.4, 1.3, 0.01), 0.51, 0.85, -1.42), 'interior', { c: 0x6d5a3b, both: true, lod: 1 });
  for (let i = 0; i < 9; i++) b.add(at(box(0.03, 0.012, 1.3, 0.004), -0.4 + i * 0.1, 0.676, -1.4), 'interior', { lod: 0 });
  for (const s of [-1, 1]) { b.add(at(box(0.09, 0.3, 0.03, 0.012), s * 0.83, 0.97, -2.15), 'plastic', { lod: 1 }); b.add(at(cylZ(0.036, 0.02, 20), s * 0.83, 0.97, -2.168), 'gloss', { c: AMBER, lod: 1, clean: 0.7 }); b.add(at(cylZ(0.036, 0.02, 20), s * 0.83, 0.88, -2.168), 'gloss', { c: 0xc9c9c4, lod: 1, clean: 0.7 }); b.add(at(cylZ(0.038, 0.022, 20), s * 0.83, 1.062, -2.168), 'paint', { group: 'tail', lod: 2, clean: 1 }); }
  // ---- windscreen: frame, glass, wipers, mirrors ----
  const W = (g) => at(g, 0, 1.3, 0.87, -0.27); const fr = cut(bar(rounded([[-0.875, -0.02], [0.875, -0.02], [0.845, 0.78], [-0.845, 0.78]], 0.06), -0.024, 0.024, 0.01, 2), bar(rounded([[-0.815, 0.05], [0.815, 0.05], [0.79, 0.715], [-0.79, 0.715]], 0.07), -0.1, 0.1, 0));
  b.add(W(fr), 'paint', { ...C, lod: 2 }); b.add(W(at(box(0.03, 0.68, 0.03, 0.006), 0, 0.38, 0)), 'plastic', { lod: 1 });
  b.add(W(bar(rounded([[-0.82, 0.045], [0.82, 0.045], [0.795, 0.72], [-0.795, 0.72]], 0.07), -0.004, 0.004, 0)), 'paint', { group: 'glass', lod: 2 });
  for (const x of [-0.62, 0.18]) b.add([W(pipe([[x, 0.02, 0.035], [x + 0.1, 0.06, 0.04], [x + 0.42, 0.1, 0.018]], 0.006, 6, 0.03)), W(at(box(0.5, 0.014, 0.01, 0.003, 1), x + 0.3, 0.085, 0.012, 0, 0, 0.1))], 'plastic', { lod: 0 });
  for (const s of [-1, 1]) { b.add(pipe([[s * 0.87, 1.34, 0.84], [s * 1.05, 1.42, 0.82], [s * 1.05, 1.66, 0.8]], 0.011, 8, 0.05), 'plastic', { lod: 1 }); b.add(at(box(0.15, 0.24, 0.05, 0.022, 3), s * 1.08, 1.6, 0.8), 'plastic', { lod: 1 }); b.add(at(box(0.125, 0.21, 0.006, 0.002), s * 1.08, 1.6, 0.773), 'chrome', { lod: 1, clean: 1 }); }
  // ---- roll cage and laced canvas roof ----
  const X = 0.845, hoop = (z, y, lean = 0) => pipe([[-X, 1.2, z], [-X, y - 0.02, z + lean], [-X + 0.16, y + 0.03, z + lean], [X - 0.16, y + 0.03, z + lean], [X, y - 0.02, z + lean], [X, 1.2, z]], 0.026, 12, 0.1);
  for (const z of [-0.36, -1.3]) b.add(hoop(z, 2.03), 'dark', { lod: 2 }); b.add(hoop(-2.04, 2.0), 'dark', { lod: 2 });
  b.add(pipe([[X - 0.02, 2.05, 0.64], [X, 2.04, -0.36], [X, 2.03, -1.3], [X, 2.01, -2.04]], 0.024, 10), 'dark', { both: true, lod: 2 }); b.add(pipe([[X, 1.95, -1.32], [X, 1.3, -2.0]], 0.02, 8), 'dark', { both: true, lod: 1 }); b.add(pipe([[X, 1.66, -0.36], [X, 1.66, -1.3]], 0.016, 8), 'dark', { both: true, lod: 1 });
  const sag = (z) => { const h = [0.66, -0.36, -1.3, -2.06]; for (let i = 0; i < 3; i++) if (z <= h[i] && z >= h[i + 1]) { const t = (h[i] - z) / (h[i] - h[i + 1]); return 0.03 * Math.sin(t * PI); } return 0; };
  const roof = (e) => (u, v) => { const z = 0.72 - 2.84 * u, q = v * 2 - 1, k = Math.abs(q), x = Math.sign(q) * Math.min(0.93, k * 1.02), drop = k > 0.9 ? Math.pow((k - 0.9) / 0.1, 1.3) * 0.13 : 0; return V(x, 2.125 + 0.05 * (1 - q * q) - sag(z) * (1 - 0.35 * k) - drop - 0.02 * u + e, z + (k > 0.92 ? Math.sin(z * 9) * 0.004 : 0)); };
  b.add([patch(44, 40, roof(0.006), true), patch(44, 40, roof(-0.006), false)], 'matte', { c: 0x8c8158, group: 'fabric', lod: 2 });
  for (const s of [-1, 1]) b.add(pipe(Array.from({ length: 13 }, (_, i) => roof(0)(i / 12, s > 0 ? 1 : 0)), 0.009, 6), 'matte', { c: 0x5c5337, lod: 1 }); for (const u of [0, 1]) b.add(pipe(Array.from({ length: 21 }, (_, i) => roof(0)(u, i / 20)), 0.01, 6), 'matte', { c: 0x5c5337, lod: 1 });
  for (let i = 0; i < 9; i++) { const z = 0.45 - i * 0.3; b.add([at(box(0.012, 0.15, 0.03, 0.003, 1), 0.925, 1.985, z), at(box(0.018, 0.03, 0.042, 0.004, 1), 0.928, 1.95, z)], 'leather', { both: true, lod: 0 }); }
  // ---- inside ----
  b.add(slab(rounded([[0.86, 1.02], [0.86, 1.285], [0.68, 1.3], [0.6, 1.22], [0.64, 1.02]], [0.01, 0.02, 0.05, 0.04, 0.03]), -0.83, 0.83, 0.015), 'interior', { lod: 2 });
  b.add(at(box(0.44, 0.15, 0.05, 0.03), -0.45, 1.255, 0.645, -0.35), 'plastic', { lod: 1 }); const pod = at(box(0.4, 0.14, 0.012, 0.03), -0.45, 1.265, 0.62, -0.35); b.add(pod, 'gloss', { lod: 1 });
  b.add(decal(pod, V(-0.255, 1.19, 0.2), V(-0.39, 0, 0), V(0, 0.14, 0), V(0, 0, 1), R.gauges, 2, 1, 0.002), 'paint', { group: 'decal', lod: 0 });
  for (const x of [0.02, 0.12, 0.22]) b.add(at(cylZ(0.016, 0.03, 12), x, 1.17, 0.61), 'chrome', { lod: 0 }); b.add(at(box(0.32, 0.03, 0.03, 0.01), 0.52, 1.2, 0.6), 'dark', { lod: 1 }); b.add(at(box(0.3, 0.1, 0.02, 0.01), 0.52, 1.11, 0.62), 'interior', { c: 0x33302c, lod: 0 });
  const sw = (g) => at(g, -0.45, 1.245, 0.53, -0.55); b.add(sw(new T.TorusGeometry(0.19, 0.0135, 10, 40)), 'leather', { c: 0x1b1712, lod: 1 }); b.add(sw(at(cylZ(0.05, 0.03, 20), 0, 0, 0.012)), 'plastic', { lod: 1 }); for (const a of [0, PI, -PI / 2]) b.add(sw(at(box(0.17, 0.028, 0.01, 0.004), Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.008, 0, 0, a)), 'steel', { c: 0x55585c, lod: 1 }); b.add(pipe([[-0.45, 1.24, 0.54], [-0.45, 1.12, 0.76]], 0.024, 10), 'plastic', { lod: 1 });
  b.add(at(box(0.28, 0.16, 0.95, 0.04), 0, 0.75, 0.28), 'interior', { lod: 1 }); for (const [z, h] of [[0.42, 0.26], [0.3, 0.16]]) { b.add(pipe([[0, 0.82, z], [0, 0.82 + h, z - 0.05]], 0.009, 8), 'steel', { lod: 1 }); b.add(at(sph(0.025, 14, 10), 0, 0.83 + h, z - 0.05), 'gloss', { lod: 1 }); } b.add(pipe([[-0.1, 0.83, 0.15], [-0.1, 0.92, 0.33]], 0.012, 8), 'plastic', { lod: 0 });
  for (const [x, w] of [[-0.58, 0.06], [-0.46, 0.06], [-0.35, 0.04]]) b.add(at(box(w, 0.07, 0.012, 0.004), x, 0.79, 0.74, 0.4), 'rubber', { lod: 0 });
  const HIDE = 0x4b3420, seat = (x, z, wd, y = 0.9, bh = 0.58, n = 1) => { const q = { c: HIDE, lod: 1 }; b.add([at(box(wd, 0.13, 0.5, 0.055, 4), x, y, z), at(box(wd, bh, 0.12, 0.055, 4), x, y + bh / 2 + 0.06, z - 0.25, -0.16)], 'leather', { ...q, lod: 2 }); const k = n > 1 ? n : 1; for (let s = 0; s < k; s++) { const cx = x - wd / 2 + wd * (s + 0.5) / k, cw = wd / k; for (let i = 0; i < 4; i++) b.add(at(box(cw - 0.13, 0.035, 0.088, 0.016, 3), cx, y + 0.067, z - 0.14 + i * 0.095), 'leather', { ...q, lod: 1 }); for (let i = 0; i < 4; i++) b.add(at(box(cw - 0.13, 0.1, 0.035, 0.016, 3), cx, y + 0.18 + i * 0.107, z - 0.176 - i * 0.0172, -0.16), 'leather', q); for (const e of [-1, 1]) { b.add(at(box(0.055, 0.06, 0.46, 0.026, 3), cx + e * (cw / 2 - 0.035), y + 0.07, z), 'leather', q); b.add(at(box(0.055, bh - 0.06, 0.07, 0.026, 3), cx + e * (cw / 2 - 0.035), y + bh / 2 + 0.05, z - 0.192, -0.16), 'leather', q); } b.add(at(box(0.25, 0.15, 0.085, 0.035, 3), cx, y + bh + 0.15, z - 0.335, -0.12), 'leather', q); for (const e of [-0.06, 0.06]) b.add(at(cyl(0.007, 0.12, 8), cx + e, y + bh + 0.07, z - 0.325), 'chrome', { lod: 0 }); } b.add(at(box(wd * 0.85, 0.2, 0.4, 0.02), x, y - 0.15, z), 'dark', { lod: 1 }); };
  seat(-0.45, 0.12, 0.5); seat(0.45, 0.12, 0.5); seat(0, -0.72, 1.32, 1.0, 0.5, 3); seat(0, -1.62, 0.96, 1.1, 0.46, 2);
  for (const z of [-0.36, -1.3]) b.add(pipe([[-0.78, 1.5, z], [-0.78, 1.55, z + 0.06], [0.78, 1.55, z + 0.06], [0.78, 1.5, z]], 0.016, 8, 0.05), 'dark', { lod: 0 });
  // ---- bull bar, winch, recovery gear, steps ----
  b.add(slab(rounded([[2.13, 0.5], [2.34, 0.53], [2.36, 0.68], [2.13, 0.72]], 0.03), -0.98, 0.98, 0.02), 'dark', { lod: 2 });
  b.add(pipe([[-0.62, 0.66, 2.33], [-0.56, 1.22, 2.3], [0.56, 1.22, 2.3], [0.62, 0.66, 2.33]], 0.027, 12, 0.14), 'dark', { lod: 2 }); b.add(pipe([[-0.95, 0.68, 2.3], [-0.95, 1.08, 2.26], [-0.58, 1.08, 2.3], [0.58, 1.08, 2.3], [0.95, 1.08, 2.26], [0.95, 0.68, 2.3]], 0.02, 10, 0.08), 'dark', { lod: 1 }); b.add(pipe([[-0.6, 0.9, 2.31], [0.6, 0.9, 2.31]], 0.018, 10), 'dark', { lod: 1 });
  b.add(at(cylX(0.045, 0.3, 20), 0, 0.765, 2.26), 'steel', { c: 0x6f6a5f, lod: 1 }); for (let i = 0; i < 9; i++) b.add(at(new T.TorusGeometry(0.047, 0.005, 5, 20), -0.12 + i * 0.03, 0.765, 2.26, 0, PI / 2), 'steel', { lod: 0 }); for (const s of [-1, 1]) b.add(at(cylX(0.07, 0.13, 20), s * 0.22, 0.765, 2.26), 'plastic', { lod: 1 }); b.add(at(box(0.3, 0.1, 0.03, 0.01), 0, 0.6, 2.37), 'steel', { lod: 1 }); b.add(pipe([[0.1, 0.6, 2.385], [0.16, 0.56, 2.41], [0.2, 0.6, 2.4]], 0.012, 8, 0.03), 'paint', { c: 0xa01810, lod: 0 });
  for (const s of [-1, 1]) { b.add(at(new T.TorusGeometry(0.035, 0.012, 8, 16), s * 0.7, 0.55, 2.375, 0, PI / 2), 'paint', { c: 0xa01810, lod: 0 }); lamp(s * 0.32, 1.33, 2.31, 0.088); b.add(at(lathe([[0.03, -0.09], [0.07, -0.07], [0.09, 0]], 24).rotateX(PI / 2), s * 0.32, 1.33, 2.31), 'plastic', { lod: 1 }); b.add(at(box(0.03, 0.06, 0.03, 0.006), s * 0.32, 1.25, 2.3), 'dark', { lod: 1 }); }
  b.add(pipe([[1.0, 0.56, 0.72], [1.06, 0.5, 0.68], [1.06, 0.5, -0.56], [1.0, 0.56, -0.6]], 0.03, 12, 0.08), 'dark', { both: true, lod: 2 }); for (const z of [0.6, 0.06, -0.48]) b.add(pipe([[0.7, 0.58, z], [1.05, 0.505, z]], 0.018, 8), 'dark', { both: true, lod: 1 });
  b.add(at(box(1.9, 0.16, 0.14, 0.035), 0, 0.58, -2.2), 'dark', { lod: 2 }); b.add(at(box(0.12, 0.07, 0.2, 0.01), 0, 0.5, -2.3), 'steel', { c: 0x3c3e41, lod: 1 }); b.add([at(cyl(0.012, 0.07, 10), 0, 0.55, -2.37), at(sph(0.027, 16, 12), 0, 0.6, -2.37)], 'chrome', { lod: 0 });
  // snorkel, aerial, shovel, jack, cans
  b.add(pipe([[-0.94, 1.1, 1.05], [-0.955, 1.28, 0.97], [-0.93, 1.98, 0.74], [-0.93, 2.1, 0.72]], 0.036, 14, 0.12), 'plastic', { lod: 1 }); b.add(at(box(0.1, 0.13, 0.14, 0.035, 3), -0.93, 2.12, 0.745), 'plastic', { lod: 1 }); b.add(at(box(0.04, 0.16, 0.34, 0.03), -0.935, 1.1, 1.12), 'plastic', { lod: 1 });
  b.add(pipe([[0.86, 1.22, 1.0], [0.9, 1.9, 0.9], [0.9, 2.2, 0.8]], 0.004, 5), 'plastic', { lod: 0 });
  b.add(pipe([[0.95, 1.02, -0.9], [0.95, 1.02, -1.75]], 0.014, 8), 'leather', { c: 0x8b6a3c, lod: 1 }); b.add(at(slab(rounded([[0, 0], [0.24, 0.02], [0.24, 0.2], [0, 0.22]], 0.05), 0, 0.008, 0.002), 0.945, 0.91, -2.0), 'steel', { c: 0x4a4b4c, lod: 1 }); for (const z of [-0.98, -1.62]) b.add(at(box(0.05, 0.05, 0.03, 0.008), 0.935, 1.02, z), 'rubber', { lod: 0 });
  for (const x of [-0.58, 0.58]) { const can = at(box(0.17, 0.42, 0.32, 0.03, 3), x, 1.0, -2.3, 0, PI / 2, 0); b.add(can, 'paint', { c: 0x4b5232, lod: 1 }); for (const a of [-1, 1]) b.add(pipe([[x - 0.12, 0.84 + (a > 0 ? 0 : 0.3), -2.388], [x + 0.12, 0.84 + (a > 0 ? 0.3 : 0), -2.388]], 0.008, 6), 'paint', { c: 0x4b5232, lod: 0 }); for (const q of [-0.05, 0, 0.05]) b.add(pipe([[x - 0.09, 1.21, -2.3 + q], [x - 0.07, 1.245, -2.3 + q], [x + 0.03, 1.245, -2.3 + q], [x + 0.05, 1.21, -2.3 + q]], 0.008, 6, 0.02), 'paint', { c: 0x4b5232, lod: 0 }); b.add(at(cyl(0.028, 0.05, 14), x + 0.11, 1.22, -2.3), 'steel', { lod: 0 }); b.add([at(box(0.35, 0.025, 0.2, 0.006), x, 0.78, -2.3), at(box(0.35, 0.03, 0.01, 0.003), x, 0.95, -2.395)], 'dark', { lod: 1 }); }
  b.add(at(cylZ(0.05, 0.16, 16), 0, 1.0, -2.19), 'dark', { lod: 1 });
  // ---- underneath ----
  const f = { lod: 1 }; b.add(at(box(0.07, 0.12, 4.2, 0.01), 0.4, 0.52, 0), 'dark', { both: true, ...f }); for (const z of [1.95, 0.7, -0.4, -1.95]) b.add(at(box(0.78, 0.08, 0.07, 0.01), 0, 0.52, z), 'dark', f);
  for (const z of [1.35, -1.35]) { b.add(at(cylX(0.045, 1.8, 14), 0, 0.45, z), 'dark', f); b.add(at(sph(0.15, 20, 14), 0.14, 0.45, z, 0, 0, 0, 0.85, 1, 1.05), 'dark', f); b.add(at(cylX(0.1, 0.06, 20), 0.85, 0.45, z), 'steel', { c: 0x55504a, both: true, ...f }); for (let i = 0; i < 4; i++) b.add(pipe([[0.56, 0.5 + i * 0.012, z - 0.5 + i * 0.09], [0.56, 0.405 + i * 0.012, z], [0.56, 0.5 + i * 0.012, z + 0.5 - i * 0.09]], 0.007, 6, 0.3), 'steel', { c: 0x4c4a47, both: true, lod: 0 }); b.add([at(cyl(0.028, 0.2, 12), 0.5, 0.56, z - 0.12, 0.2, 0, 0.12), at(cyl(0.02, 0.2, 12), 0.515, 0.47, z - 0.14, 0.2, 0, 0.12)], 'paint', { c: 0xb0a020, both: true, lod: 0 }); b.add(at(box(0.03, 0.02, 0.1, 0.004), 0.56, 0.4, z), 'dark', { both: true, lod: 0 }); }
  b.add(pipe([[0.14, 0.47, 1.25], [0.08, 0.52, 0.3]], 0.028, 12), 'steel', { c: 0x5a5854, ...f }); b.add(pipe([[0.14, 0.47, -1.25], [0.05, 0.52, -0.1]], 0.028, 12), 'steel', { c: 0x5a5854, ...f }); b.add(at(box(0.34, 0.2, 0.55, 0.05), 0.03, 0.54, 0.1), 'alu', { c: 0x77787a, ...f }); b.add(at(box(0.6, 0.2, 0.7, 0.05), -0.02, 0.56, -1.82), 'dark', f); b.add(pipe([[-0.25, 0.5, 1.0], [-0.27, 0.47, 0.2], [-0.27, 0.47, -0.9], [-0.66, 0.55, -1.3], [-0.72, 0.42, -2.0], [-0.72, 0.4, -2.34]], 0.026, 12, 0.1), 'hot', f); b.add(at(cylZ(0.075, 0.5, 18), -0.27, 0.47, -0.3, 0, 0, 0, 1.3, 0.8, 1), 'hot', f); b.add(at(box(0.8, 0.02, 0.5, 0.006), 0, 0.42, 1.95, 0.18), 'alu', f); b.add(pipe([[-0.78, 0.4, 1.18], [0.78, 0.4, 1.18]], 0.014, 8), 'steel', { c: 0x55504a, lod: 0 });
  // ---- markings ----
  const side = b.solid(2); for (const s of [1, -1]) { b.add(decal(side, V(s * 1.2, 0.84, s > 0 ? 0.66 : 0.1), V(0, 0, -s * 0.56), V(0, 0.21, 0), V(-s, 0, 0), R.safari, 10, 4), 'paint', { group: 'decal', lod: 2 }); }
  b.add(decal(at(box(0.5, 0.13, 0.01, 0.003), 0, 0.93, 2.345), V(-0.22, 0.88, 2.6), V(0.44, 0, 0), V(0, 0.1, 0), V(0, 0, -1), R.plate, 1, 1), 'paint', { group: 'decal', lod: 1 }); b.add(at(box(0.47, 0.125, 0.008, 0.003), 0, 0.93, 2.34), 'alu', { lod: 1 });
  b.add(at(box(0.47, 0.125, 0.008, 0.003), 0, 0.585, -2.276), 'alu', { lod: 1 }); b.add(decal(at(box(0.5, 0.13, 0.01, 0.003), 0, 0.585, -2.278), V(0.22, 0.535, -2.6), V(-0.44, 0, 0), V(0, 0.1, 0), V(0, 0, 1), R.plate, 1, 1), 'paint', { group: 'decal', lod: 1 });
  const wh = wheel({ r: 0.46, w: 0.3 }), spare = new Part('spare'); wh.items.forEach((i) => b.items.push({ ...i, g: at(i.g, 0, 1.02, -2.34, 0, PI / 2, 0), lod: Math.min(i.lod, 1) })); // spare on the tailgate
  const dust = (p, n) => Math.min(1, Math.max(0, 0.62 - (p.y - 0.25) * 0.85) * (Math.abs(p.x) < 0.84 && p.y > 0.66 && p.z < 0.9 && p.z > -2.05 ? 0.45 : 1) + Math.max(0, n.y) * 0.1 + (p.z < -1.9 ? 0.18 : 0));
  return { body: b, dust, wheel: wh, wheelDust: (p, n) => 0.1 + 0.26 * Math.min(1, Math.hypot(p.y, p.z) / 0.46) * (Math.abs(p.x) > 0.13 ? 1 : 0.9) };
}
