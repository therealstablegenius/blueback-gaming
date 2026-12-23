/**
 * I-70 ROADSIDE TREES — white oak and eastern red cedar, the two you see most from the Missouri interstate.
 * Leaves, bark and whole distant trees are painted by this file on one canvas; the shapes are numbers. No downloads.
 * Where trees stand is i70-scenery.js's business. No tree here reaches past 2.4 m x its size, the radius that file keeps clear.
 * Phones: every tree is two crossed cards. Desktop: trees near the car also get a trunk, limbs and leaf clusters.
 */
export const REACH = 2.4, NEAR_MAX = 90;
export const SHEET = Object.freeze({ size: 1024, tiles: Object.freeze({ oakA: [0, 0, 384, 512], oakB: [384, 0, 384, 512], cedar: [768, 0, 256, 512], leaves: [0, 512, 384, 384], sprays: [384, 512, 384, 384], bark: [768, 512, 256, 256] }) });
const TAU = Math.PI * 2, fract = (v) => v - Math.floor(v), hash = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
/** A repeatable stream of numbers, so every visit grows the same tree. */
const stream = (seed) => { let i = 0; return () => hash(seed, ++i); };

/** What stands at a spot: always the same tree there. */
export function treeLook({ x, z, size, oak = false }) {
  const a = hash(x * 0.37, z * 0.53), b = hash(z * 0.71, x * 0.29), c = hash(x * 0.13 + 5, z * 0.17), grove = Math.sin(x * 0.011) + Math.sin(z * 0.013 + 1);
  const kind = !oak && a < 0.4 + grove * 0.14 ? 'cedar' : c < 0.5 ? 'oakA' : 'oakB', v = 0.82 + b * 0.3;
  return { kind, turn: a * 97 % TAU, wide: size * (0.9 + c * 0.1), tall: size * (kind === 'cedar' ? 0.92 + b * 0.3 : 0.95 + b * 0.22), tint: [v * (0.94 + c * 0.16), v, v * (0.92 + a * 0.12)] };
}

class Mesh {
  constructor() { this.position = []; this.normal = []; this.uv = []; this.color = []; this.index = []; }
  /** A leaf card, seen from both sides with the same lighting. p: four corners from bottom left; n and col: per corner. */
  card(tile, p, n, col, flip = false) {
    const [tx, ty, tw, th] = SHEET.tiles[tile], S = SHEET.size, o = this.position.length / 3, u = flip ? [1, 0, 0, 1] : [0, 1, 1, 0];
    p.forEach((q, i) => { const r = Math.hypot(q[0], q[2]), k = r > REACH ? REACH / r : 1; this.position.push(q[0] * k, Math.max(0, q[1]), q[2] * k); const l = Math.hypot(...n[i]) || 1; this.normal.push(...n[i].map((v) => v / l)); this.uv.push((tx + 2 + u[i] * (tw - 4)) / S, 1 - (ty + (i > 1 ? 2 : th - 2)) / S); this.color.push(col[i], col[i], col[i]); });
    this.index.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 1, o, o + 3, o + 1, o + 3, o + 2);
  }
  /** A tapering limb from a to b. */
  limb(a, b, r0, r1, sides, shade) {
    const [tx, ty, tw, th] = SHEET.tiles.bark, S = SHEET.size, o = this.position.length / 3, d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), w = d.map((v) => v / l), h = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], uu = cross(h, w), ul = Math.hypot(...uu), u = uu.map((v) => v / ul), v = cross(w, u);
    for (let i = 0; i <= sides; i++) for (const [c, r, y] of [[a, r0, 0], [b, r1, 1]]) { const t = i / sides * TAU, n = u.map((q, k) => q * Math.cos(t) + v[k] * Math.sin(t)); this.position.push(...n.map((q, k) => c[k] + q * r)); this.normal.push(...n); this.uv.push((tx + 4 + i / sides * (tw - 8)) / S, 1 - (ty + 4 + (1 - y) * (th - 8)) / S); this.color.push(shade, shade, shade); }
    for (let i = 0; i < sides; i++) { const k = o + i * 2; this.index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  get triangles() { return this.index.length / 3; }
}

/** kind: oakA, oakB or cedar. The far tree is the painted one on crossed cards; the near one is built. */
export function buildTree(kind, near, leaves = 1, bare = false) {
  const m = new Mesh(), cedar = kind === 'cedar', H = cedar ? 6 : 7.2, W = cedar ? 1.65 : 2.4;
  if (!near) { for (const a of [0, Math.PI / 2]) { const c = Math.cos(a) * W, s = Math.sin(a) * W; m.card(kind, [[-c, 0, -s], [c, 0, s], [c, H, s], [-c, H, -s]], [[-c * 0.25, 1, -s * 0.25], [c * 0.25, 1, s * 0.25], [c * 0.25, 1, s * 0.25], [-c * 0.25, 1, -s * 0.25]], [0.78, 0.78, 0.9, 0.9], a > 0); } return m; }
  const rnd = stream(kind === 'oakA' ? 11 : kind === 'oakB' ? 29 : 47);
  if (cedar) {
    m.limb([0, 0, 0], [0, 1.6, 0], 0.17, 0.12, 6, 0.8);
    for (const a of [0.4, 0.4 + Math.PI / 2]) { const c = Math.cos(a) * 1.2, s = Math.sin(a) * 1.2; m.card('cedar', [[-c, 0.1, -s], [c, 0.1, s], [c, 5.9, s], [-c, 5.9, -s]], Array(4).fill([0, 1, 0]), [0.5, 0.5, 0.75, 0.75]); }
    for (let t = 0; t < 7; t++) { const f = t / 6, y = mix(0.75, 5.1, f), R = mix(1.28, 0.16, f ** 1.15), n = t > 4 ? 4 : 6; for (let i = 0; i < n; i++) {
      const a = (i + rnd() * 0.6) / n * TAU + t * 0.7, c = Math.cos(a), s = Math.sin(a), w = mix(0.95, 0.42, f), h = mix(1.6, 1.15, f), lean = 0.32, o = R * (0.88 + rnd() * 0.24), P = (u, v) => { const r = o - v * h * lean * 0.7; return [c * r - s * u * w, y - h * 0.4 + v * h, s * r + c * u * w]; };
      m.card('sprays', [P(-1, 0), P(1, 0), P(0.8, 1), P(-0.8, 1)], [[c - s * -0.5, 0.35, s + c * -0.5], [c - s * 0.5, 0.35, s + c * 0.5], [c - s * 0.5, 0.9, s + c * 0.5], [c - s * -0.5, 0.9, s + c * -0.5]], [0.72, 0.72, 1.15, 1.15], rnd() < 0.5); } }
    return m;
  }
  const fork = kind === 'oakA' ? 2.1 : 1.75; m.limb([0, 0, 0], [0.05, 0.5, 0], 0.34, 0.24, 8, 0.75); m.limb([0.05, 0.5, 0], [0.02, fork, 0.04], 0.24, 0.2, 8, 0.8);
  const lumps = [[0, 5.6, 0, 1.2]]; for (let i = 0; i < 5; i++) { const a = (i + rnd() * 0.5) / 5 * TAU; lumps.push([Math.cos(a) * 1.22, 3.5 + rnd() * 0.75, Math.sin(a) * 1.22, 1.08]); } for (let i = 0; i < 3; i++) { const a = (i + rnd() * 0.5) / 3 * TAU; lumps.push([Math.cos(a) * 0.8, 4.75 + rnd() * 0.4, Math.sin(a) * 0.8, 1.05]); }
  lumps.forEach(([x, y, z], i) => m.limb([0.02, fork - 0.1, 0.04], [x * 0.8, y - 0.2, z * 0.8], i ? 0.09 : 0.15, 0.03, 5, 0.6));
  if (leaves < 0.5) for (const [x, y, z, r] of lumps) for (let i = 0; i < 4; i++) { const a = i * 1.7 + rnd() * 1.2, t = 0.35 + rnd() * 0.5, from = [x * 0.8 * t, mix(fork, y - 0.2, t), z * 0.8 * t], e = [x + Math.cos(a) * r * 0.75, y + (rnd() - 0.1) * r * 0.8, z + Math.sin(a) * r * 0.75], l = Math.hypot(e[0], e[2]) / 2.3; m.limb(from, [e[0] / Math.max(1, l), Math.min(6.9, e[1]), e[2] / Math.max(1, l)], 0.045, 0.012, 3, 0.62); } // bare: the branches show
  for (const [x, y, z, r] of lumps) for (let i = 0, N = bare ? 5 : 7; i < N; i++) {
    const up = 1 - 2 * (i + 0.5) / N, a = i * 2.39996 + rnd(), q = Math.sqrt(1 - up * up), d = [Math.cos(a) * q, up * 0.85, Math.sin(a) * q], c = [x + d[0] * r * 0.55, y + d[1] * r * 0.6, z + d[2] * r * 0.55];
    const face = [d[0] + rnd() * 0.5 - 0.25, d[1] * 0.6 + rnd() * 0.3, d[2] + rnd() * 0.5 - 0.25], fl = Math.hypot(...face), f = face.map((v) => v / fl), sl = Math.hypot(f[2], f[0]) || 1, sx = [f[2] / sl, 0, -f[0] / sl], sy = [f[1] * sx[2] - f[2] * sx[1], f[2] * sx[0] - f[0] * sx[2], f[0] * sx[1] - f[1] * sx[0]], roll = rnd() * TAU, k = r * (0.82 + rnd() * 0.2) * (leaves < 0.5 ? 0.86 : 1), P = (u, v) => { const g = (u * Math.cos(roll) - v * Math.sin(roll)) * k, h = (u * Math.sin(roll) + v * Math.cos(roll)) * k; return c.map((o, j) => o + sx[j] * g + sy[j] * h); };
    const p = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)].map((v) => [v[0], Math.min(v[1], 6.7), v[2]]); m.card('leaves', p, p.map((v) => [v[0] - x * 0.4, (v[1] - 3.6) * 0.75 + 0.5, v[2] - z * 0.4]), p.map((v) => clamp(0.54 + (v[1] - 2.4) / 4.2 * 0.5 + Math.hypot(v[0], v[2]) * 0.1, 0.5, 1.2)), rnd() < 0.5);
  }
  return m;
}

/** Paints the sheet: leaves lit from the upper left, darker underneath. k: pixels per sheet unit. */
function paintSheet(k, oak) {
  const c = document.createElement('canvas'); c.width = c.height = SHEET.size * k; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(k, k);
  const T = SHEET.tiles, inside = (tile, f) => { const [x, y, w, h] = T[tile]; g.save(); g.beginPath(); g.rect(x + 3, y + 3, w - 6, h - 6); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  const green = (l, r, cedar) => cedar ? `rgb(${mix(18, 98, l) + r * 14 | 0},${mix(33, 118, l) + r * 10 | 0},${mix(21, 66, l) | 0})` : `rgb(${mix(oak.dark[0], oak.light[0], l) + r * 26 | 0},${mix(oak.dark[1], oak.light[1], l) + r * 16 | 0},${mix(oak.dark[2], oak.light[2], l) | 0})`;
  const dab = (x, y, s, a, col, thin = 0.5) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, s, s * thin, a, 0, TAU); g.fill(); };
  const wood = oak.bare ? '#6b665f' : '#4a3f33', bough = (pts, w) => { g.strokeStyle = wood; g.lineCap = 'round'; for (let i = 0; i + 1 < pts.length; i++) { g.lineWidth = mix(w, 1.5, i / pts.length); g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke(); } };
  /** Leaves over a set of round lumps [x, y, r]: back to front, dark and deep first, bright and high last. */
  /** Bare wood: a branch that keeps forking until it is twigs. */
  const fork = (x, y, a, len, w, deep, rnd) => { const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len, v = 70 + rnd() * 34 | 0; g.strokeStyle = oak.bare ? `rgb(${v + 34 - deep * 5},${v + 29 - deep * 5},${v + 22 - deep * 5})` : `rgb(${v + 8},${v - 4},${v - 18})`; g.lineCap = 'round'; g.lineWidth = Math.max(w, oak.bare ? 1.15 : 1.7); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.25) * len * 0.5, y + Math.sin(a + 0.25) * len * 0.5, X, Y); g.stroke(); if (deep) for (let i = 0, n = rnd() < 0.5 ? 3 : 2; i < n; i++) fork(X, Y, a + (i - (n - 1) / 2) * (0.62 + rnd() * 0.3) + (rnd() - 0.5) * 0.3, len * (0.66 + rnd() * 0.2), w * 0.62, deep - 1, rnd); };
  const foliage = (lumps, count, size, rnd) => { for (let pass = 0; pass < 3; pass++) for (const [x, y, r] of lumps) for (let i = 0; i < count; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * (1 - pass * 0.08), dx = Math.cos(a) * d, dy = Math.sin(a) * d - pass * r * 0.07, l = clamp(0.2 + pass * 0.14 - dy / r * 0.34 - dx / r * 0.14 + (rnd() - 0.5) * 0.3); if (pass && rnd() > 0.5 - dy / r * 0.45) continue; dab(x + dx, y + dy, size * (0.7 + rnd() * 0.7), rnd() * TAU, green(l, rnd())); } };
  for (const [tile, seed, lean] of [['oakA', 3, 0], ['oakB', 8, 16]]) inside(tile, (w, h) => {
    const rnd = stream(seed), cx = w / 2; g.fillStyle = wood; g.beginPath(); g.moveTo(cx - 27, h); g.quadraticCurveTo(cx - 15, h - 40, cx - 13, h - 170); g.lineTo(cx + 13, h - 170); g.quadraticCurveTo(cx + 15, h - 40, cx + 27, h); g.fill(); g.fillStyle = 'rgba(20,16,12,.45)'; g.fillRect(cx + 1, h - 170, 14, 170);
    for (const [x, y] of [[-120, 250], [110, 240], [-60, 150], [70, 140], [10, 90]]) bough([[cx, h - 160], [cx + x * 0.45, mix(h - 160, y, 0.55)], [cx + x, y]], 13);
    const lumps = [[cx, 90, 74], [cx - 74 - lean, 150, 76], [cx + 76, 142 + lean, 76], [cx - 112, 238, 70], [cx + 112 - lean * 0.4, 244 - lean, 70], [cx - 4, 190, 92], [cx - 46, 286, 58], [cx + 50, 292 - lean, 60]]; if (oak.leaves < 1) for (const [a, l] of [[-2.75, 50], [-2.35, 62], [-1.95, 76], [-1.57, 84], [-1.2, 76], [-0.8, 62], [-0.4, 50]]) fork(cx, h - 158, a, l * (0.92 + rnd() * 0.16), 11, oak.bare ? 5 : 6, rnd);
    if (oak.leaves > 0.1 || lean) foliage(lumps, 330 * oak.leaves | 0, 6.2, rnd); // one oak in two holds on to a few brown leaves all winter
  });
  inside('cedar', (w, h) => { const rnd = stream(5), cx = w / 2; g.fillStyle = '#54402f'; g.fillRect(cx - 9, h - 70, 18, 70); for (let i = 0; i < 4600; i++) { const f = Math.sqrt(rnd()), y = mix(8, h - 34, f), edge = (0.05 + 0.95 * f ** 0.8 * (f > 0.86 ? 1 - (f - 0.86) * 1.8 : 1)) * (w / 2 - 12) * (0.86 + 0.14 * Math.sin(y * 0.21) + 0.06 * Math.sin(y * 0.53 + 2)), u = (rnd() * 2 - 1), l = clamp(0.4 - u * 0.24 - (f - 0.5) * 0.22 + (rnd() - 0.5) * 0.4 + 0.1 * Math.sin(y * 0.21 + u * 3)); dab(cx + u * edge, y, 4 + rnd() * 6, -Math.PI / 2 + u * 0.75 + (rnd() - 0.5) * 0.6, green(l, rnd(), true), 0.3); } });
  inside('leaves', (w, h) => { const rnd = stream(13), lumps = [[w / 2, h / 2, 118]]; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rnd() * 0.4, d = 92 + rnd() * 26; lumps.push([w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 50 + rnd() * 16]); } if (oak.leaves < 1) for (let i = 0; i < 9; i++) fork(w / 2, h / 2, i / 9 * TAU + rnd() * 0.4, 50, 4, oak.bare ? 3 : 4, rnd); for (let i = 0; i < 1500 * oak.leaves * (oak.leaves < 0.5 ? 0.35 : 1); i++) { const [x, y, r] = lumps[i % lumps.length], a = rnd() * TAU, d = Math.sqrt(rnd()) * r; dab(x + Math.cos(a) * d, y + Math.sin(a) * d, 8 + rnd() * 7, rnd() * TAU, green(clamp(0.22 + i / 1500 / oak.leaves * 0.34 + (rnd() - 0.5) * 0.34), rnd())); } });
  inside('sprays', (w, h) => { const rnd = stream(17); for (let i = 0; i < 1500; i++) { const f = rnd(), y = mix(14, h - 14, f), e = Math.sin(clamp(f * 0.86 + 0.12) * Math.PI) ** 0.6 * (w / 2 - 14) * (0.8 + 0.2 * Math.sin(y * 0.19)), u = rnd() * 2 - 1; dab(w / 2 + u * e, y, 8 + rnd() * 9, -Math.PI / 2 + u * 0.8 + (rnd() - 0.5) * 0.5, green(clamp(0.26 + i / 1500 * 0.26 + (rnd() - 0.5) * 0.4), rnd(), true), 0.28); } });
  { const [x, y, w, h] = T.bark, rnd = stream(23); g.fillStyle = '#5b5044'; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < 700; i++) dab(x + rnd() * w, y + rnd() * h, 10 + rnd() * 26, Math.PI / 2 + (rnd() - 0.5) * 0.25, rnd() < 0.55 ? 'rgba(36,30,25,.5)' : 'rgba(132,122,108,.4)', 0.13); g.restore(); }
  // clear pixels keep a leaf colour, so distant trees don't get black edges
  const { data } = g.getImageData(0, 0, c.width, c.height), px = new Uint8Array(data.length), n = c.width; for (let r = 0; r < n; r++) for (let i = 0; i < n; i++) { const a = (r * n + i) * 4, b = ((n - 1 - r) * n + i) * 4, on = data[a + 3] > 40, bare = oak.leaves < 0.5 && (r < n / 2 ? i < n * 0.75 : i < n * 0.375) ? (oak.bare ? [112, 106, 98] : [84, 72, 58]) : [48, 66, 28]; for (let c = 0; c < 3; c++) px[b + c] = on ? data[a + c] : bare[c]; px[b + 3] = data[a + 3]; }
  return { px, n };
}

/** The forest for i70.js: plant(list, isNear) whenever the car reaches a new stretch; setDetail(true) is the desktop version.
 *  oak.bare: fine twigs with soft edges. oak.blend and oak.cut: blend them instead, dropping the faintest edge, where there is no antialiasing to soften them. oak.glow: how much of the night glow they keep. */
export function createTrees({ THREE, NIGHT = false, scene, small, max, oak = { dark: [20, 36, 12], light: [124, 142, 50], leaves: 1 } }) {
  const { px, n } = paintSheet(small ? 0.5 : 1, oak), map = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.anisotropy = small ? 2 : 6; map.needsUpdate = true;
  const material = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: oak.bare ? oak.cut ?? 0 : 0.4, alphaToCoverage: !oak.blend, transparent: !!oak.blend }), KINDS = ['oakA', 'oakB', 'cedar'], far = {}, near = {}; if (NIGHT) { material.emissive.setRGB(0.075, 0.09, 0.135).multiplyScalar(oak.glow ?? 1); material.emissiveMap = map; } let shade = null;
  if (oak.blend) { material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (vMapUv.y > .5 ? vMapUv.x > .75 : vMapUv.x > .375) { if (diffuseColor.a < .4) discard; diffuseColor.a = 1.; }'); }; material.customProgramCacheKey = () => 'i70-twig-blend'; } // only the oaks blend: cedars and bark keep their hard edge
  // shade: how leaves are cut out of a cast shadow (i70-sun.js)
  // three.js gives a shadow the material's own cut-off. Bare twigs have none (their edges are soft), and without one every card would cast a solid square
  const depth = () => { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); if (oak.bare) { d.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (diffuseColor.a < .3) discard;'); }; d.customProgramCacheKey = () => 'i70-twig-shadow'; } return d; };
  const make = (kind, close, count) => { const d = buildTree(kind, close, oak.leaves, oak.bare), g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d[k], s)); g.setIndex(d.index); const m = new THREE.InstancedMesh(g, material, count); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.name = `i70-trees-${kind}${close ? '-near' : ''}`; m.count = 0; m.frustumCulled = false; if (close) { m.castShadow = true; m.customDepthMaterial = shade ??= depth(); } scene.add(m); return m; };
  for (const k of KINDS) far[k] = make(k, false, max);
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(); let detail = false, last = null;
  function plant(list, isNear) {
    last = [list, isNear]; const all = [...Object.values(far), ...Object.values(near)]; for (const m of all) m.count = 0;
    for (const t of list) { const look = t.look ??= treeLook(t), close = detail && isNear(t) && near[look.kind].count < near[look.kind].instanceMatrix.count, m = (close ? near : far)[look.kind]; if (m.count >= max) continue; m4.compose(p.set(t.x, 0, t.z), q.setFromAxisAngle(up, look.turn), s.set(look.wide, look.tall, look.wide)); m.setMatrixAt(m.count, m4); m.setColorAt(m.count++, col.setRGB(...look.tint)); }
    for (const m of all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
  }
  return { material, far, near, plant, get detail() { return detail; }, setDetail(on) { if (on === detail) return; if (on) for (const k of KINDS) near[k] ??= make(k, true, NEAR_MAX); detail = on; if (last) plant(...last); } };
}
