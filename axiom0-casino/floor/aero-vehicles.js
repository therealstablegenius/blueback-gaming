/**
 * 3D models for the space-program garage (aero-models.js): the Orbiter GT, two crew-cab trucks and two motorcycles.
 * Each faces +z with its tires on y = 0. Parts that share a material are merged, so a vehicle is about a dozen draws.
 * userData: { L, W, seat, driver, lights, kind, wheels, tailMat, aero } — aero.update(dt, s) turns the wheels, steers,
 * banks the bikes, fires the thrusters, heats the brakes and moves the canopy, tailgate and rear wing.
 */
import * as THREE from './three.module.js';
import { AERO, CRAFT } from './aero-models.js';
export { AERO, AERO_IDS, aeroModel, CRAFT, DuctedCraft } from './aero-models.js';

/* ---------------- shared textures and materials ---------------- */
let S = null;
function canvas(w, h, draw, color = true) {
  if (typeof document === 'undefined') return null; // tests run without a page
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function shared() {
  if (S) return S;
  const tiles = (seam, face) => (g, w) => { g.fillStyle = seam; g.fillRect(0, 0, w, w); const n = 8, s = w / n; for (let y = 0; y < n; y++) for (let x = -1; x <= n; x++) { g.fillStyle = face((x + n) % n * 7 + y * 13); g.fillRect((x + (y % 2) / 2) * s + 1, y * s + 1, s - 2, s - 2); } };
  const tile = canvas(256, 256, tiles('#8d949c', (k) => { const v = 244 + (k * 37) % 11; return `rgb(${v},${v},${v})`; })), tileBump = canvas(256, 256, tiles('#000', () => '#fff'), false);
  const weave = canvas(64, 64, (g, w) => { for (let y = 0; y < w; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = ((x + y) / 8) % 4 < 2 ? '#fff' : '#a4a8ae'; g.fillRect(x, y, 8, 8); } });
  const plate = canvas(128, 128, (g, w) => { g.fillStyle = '#555'; g.fillRect(0, 0, w, w); g.fillStyle = '#fff'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.save(); g.translate(16 + x * 32, 16 + y * 32); g.rotate((x + y) % 2 ? 0.78 : -0.78); g.fillRect(-11, -3, 22, 6); g.restore(); } }, false);
  const foil = canvas(128, 128, (g, w) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, w); for (let i = 0; i < 160; i++) { g.strokeStyle = i % 2 ? '#fff' : '#222'; g.beginPath(); const x = (i * 73) % w, y = (i * 137) % w; g.moveTo(x, y); g.lineTo(x + ((i % 5) - 2) * 9, y + ((i % 7) - 3) * 9); g.stroke(); } }, false);
  const std = (color, roughness, metalness, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  S = { tile, tileBump, glass: std(0x0b1622, 0.07, 0.4, { transparent: true, opacity: 0.72 }), dark: std(0x14171c, 0.55, 0.45), plate: std(0x59616b, 0.42, 0.75, { bumpMap: plate, bumpScale: 1.2 }),
    gold: std(0xe0a62a, 0.28, 0.92, { bumpMap: foil, bumpScale: 1.5 }), steel: std(0xc4cbd3, 0.25, 0.9), tire: std(0x101114, 0.86, 0.05), rim: std(0xb9c0c8, 0.24, 0.88), weave };
  return S;
}
const decals = new Map();
function decal(code, sub, ink, accent) {
  const k = code + ink + accent; if (decals.has(k)) return decals.get(k);
  const hex = (c) => '#' + c.toString(16).padStart(6, '0');
  const map = canvas(512, 160, (g) => { g.fillStyle = hex(ink); g.font = '900 78px Arial, sans-serif'; g.fillText(code, 10, 82, 490); g.fillStyle = hex(accent); g.fillRect(12, 98, 300, 12); g.fillStyle = hex(ink); g.font = '700 26px Arial, sans-serif'; g.fillText(sub, 12, 144, 490); });
  const m = map && new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }); decals.set(k, m); return m;
}

/* ---------------- building blocks ---------------- */
/** A smooth hull through cross-sections [z, halfWidth, bottom, top, squareness]. */
function loft(sections, { seg = 24, sub = 4 } = {}) {
  const at = (i) => sections[Math.max(0, Math.min(sections.length - 1, i))], rows = [];
  for (let i = 0; i < sections.length - 1; i++) for (let k = 0; k < sub; k++) { const t = k / sub, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; rows.push(b.map((_, j) => (j === 0 ? b[0] + (c[0] - b[0]) * t : 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)))); }
  rows.push(sections.at(-1));
  const pos = [], uv = [], idx = [], n = seg + 1;
  for (const [z, hw, y0, y1, e] of rows) for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), p = 2 / (e || 3.2); pos.push(Math.sign(c) * Math.abs(c) ** p * hw, (y0 + y1) / 2 + Math.sign(s) * Math.abs(s) ** p * (y1 - y0) / 2, z); uv.push(k / seg * 4, z * 0.8); }
  for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < seg; k++) { const a = r * n + k, b = a + n; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  for (const [r, flip] of [[0, true], [rows.length - 1, false]]) { const c = pos.length / 3, z = rows[r][0]; pos.push(0, (rows[r][2] + rows[r][3]) / 2, z); uv.push(0.5, 0.5); const base = pos.length / 3; for (let k = 0; k <= seg; k++) { const o = (r * n + k) * 3; pos.push(pos[o], pos[o + 1], z); uv.push(0.5, 0.5); } for (let k = 0; k < seg; k++) idx.push(c, ...(flip ? [base + k + 1, base + k] : [base + k, base + k + 1])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function profile(points, width, bevel = 0.02) { // side view [z, y] pushed out to a width
  const sh = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y))), g = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
  g.translate(0, 0, -width / 2); g.rotateY(-Math.PI / 2); return g;
}
/** Collects geometry per material, then makes one mesh for each. */
class Parts {
  constructor() { this.by = new Map(); }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); const g = geo.index ? geo.toNonIndexed() : geo; if (!this.by.has(mat)) this.by.set(mat, []); this.by.get(mat).push(g); return this; }
  box(mat, w, h, d, x, y, z, rx, ry, rz) { return this.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  tube(mat, r0, r1, len, x, y, z, rx = 0, ry = 0, rz = 0, seg = 14, open = false) { return this.add(mat, new THREE.CylinderGeometry(r0, r1, len, seg, 1, open), x, y, z, rx, ry, rz); }
  into(group) {
    const out = [];
    for (const [mat, list] of this.by) {
      const n = list.reduce((a, g) => a + g.attributes.position.count, 0), g = new THREE.BufferGeometry(); let o = 0;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      for (const q of list) { pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3); uv.set(q.attributes.uv.array, o * 2); o += q.attributes.position.count; q.dispose(); }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, mat); m.castShadow = !mat.transparent; m.receiveShadow = true; group.add(m); out.push(m);
    }
    return out;
  }
}
const lamp = (color, base) => new THREE.MeshStandardMaterial({ color: base, emissive: color, emissiveIntensity: 1.2, roughness: 0.3 });
/** Steering pivot > spinning wheel. offsets: tire centers across the axle (two for a dually). */
function wheel(parent, x, r, z, width, rotor, { offsets = [0], thin = false } = {}) {
  const s = shared(), pivot = new THREE.Group(), spin = new THREE.Group(), p = new Parts(); pivot.position.set(x, r, z); pivot.add(spin); parent.add(pivot);
  for (const o of offsets) {
    if (thin) p.add(s.tire, new THREE.TorusGeometry(r - width * 0.45, width * 0.45, 10, 30), o, 0, 0, 0, Math.PI / 2); else { p.tube(s.tire, r, r, width * 0.8, o, 0, 0, 0, 0, Math.PI / 2, 26, true); for (const e of [-1, 1]) p.add(s.tire, new THREE.TorusGeometry(r - 0.045, 0.05, 6, 26), o + e * width * 0.4, 0, 0, 0, Math.PI / 2).add(s.tire, new THREE.RingGeometry(r * 0.62, r - 0.03, 26), o + e * (width * 0.4 + 0.03), 0, 0, 0, e * Math.PI / 2); }
    const rr = thin ? r - width * 0.8 : r * 0.64, half = thin ? width * 0.2 : width * 0.4;
    p.tube(s.dark, rr, rr, half * 1.5, o, 0, 0, 0, 0, Math.PI / 2, 24, false);
    for (const e of [-1, 1]) { p.add(s.rim, new THREE.TorusGeometry(rr, thin ? 0.012 : 0.022, 6, 26), o + e * half, 0, 0, 0, Math.PI / 2); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; p.box(s.rim, 0.025, rr, thin ? 0.03 : 0.065, o + e * half, Math.cos(a) * rr / 2, Math.sin(a) * rr / 2, a); } p.tube(s.steel, rr * 0.2, rr * 0.2, 0.05, o + e * half, 0, 0, 0, 0, Math.PI / 2, 8); }
  }
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, thin ? width * 0.75 : width * 0.66, 22), rotor); disc.rotation.z = Math.PI / 2; disc.position.x = offsets[0]; spin.add(disc);
  p.into(spin); return { pivot, spin, r };
}
function plume(parent, x, y, z, r, len, rx = 0) {
  const g = new THREE.ConeGeometry(r, len, 12, 1, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, -len / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x7ecbff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.position.set(x, y, z); m.rotation.x = rx; m.visible = false; parent.add(m); return m;
}
function sides(body, mat, w, h, x, y, z, tilt = 0) { if (mat) for (const e of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(e * x, y, z); m.rotation.set(0, e * Math.PI / 2, 0); m.rotateX(-tilt); body.add(m); } }

/* ---------------- the three shapes ---------------- */
function orbiter(root, body, m, spec) {
  const s = shared(), p = new Parts(), R = {};
  p.add(m.hull, loft([[-2.32, 0.72, 0.46, 0.9], [-1.7, 0.94, 0.24, 1.0], [-0.6, 0.93, 0.2, 0.92], [0.5, 0.92, 0.2, 0.82], [1.4, 0.93, 0.2, 0.74], [2.0, 0.86, 0.2, 0.6], [2.28, 0.72, 0.22, 0.5]]));
  p.add(m.carbon, loft([[-2.26, 0.8, 0.16, 0.42, 5], [-1, 0.97, 0.13, 0.32, 5], [1.4, 0.97, 0.13, 0.32, 5], [2.2, 0.88, 0.14, 0.36, 4], [2.46, 0.56, 0.2, 0.42, 2.6]]));
  p.box(m.carbon, 2.02, 0.035, 0.42, 0, 0.13, 2.28); p.box(m.carbon, 1.7, 0.03, 0.5, 0, 0.2, -2.3, 0.28); for (const x of [-0.6, -0.2, 0.2, 0.6]) p.box(m.carbon, 0.025, 0.2, 0.5, x, 0.24, -2.28);
  for (const e of [-1, 1]) for (const [z, r] of [[1.45, 0.45], [-1.45, 0.48]]) { // wheel arches, open to the side
    const arch = new THREE.CylinderGeometry(r, r + 0.03, 0.34, 26, 1, true, 0, Math.PI); arch.rotateZ(Math.PI / 2); p.add(m.arch, arch, e * 0.86, 0.38, z); p.add(s.dark, new THREE.CircleGeometry(r, 26, 0, Math.PI), e * 0.945, 0.38, z, 0, e * Math.PI / 2); }
  for (const e of [-1, 1]) { p.box(m.carbon, 0.16, 0.12, 1.7, e * 0.96, 0.2, 0); p.box(m.carbon, 0.05, 0.24, 0.62, e * 0.9, 0.62, -0.78, 0.18); }
  p.add(s.gold, loft([[-2.2, 0.42, 0.7, 1.0, 3], [-1.7, 0.5, 0.74, 1.09, 3], [-1.15, 0.44, 0.74, 1.04, 3]]));
  p.add(m.hull, profile([[-1.0, 1.0], [-1.95, 1.72], [-2.36, 1.72], [-2.18, 0.95]], 0.05));
  for (const e of [-1, 1]) p.box(m.carbon, 0.04, 0.34, 0.24, e * 0.58, 1.04, -2.12);
  for (const [x, y, r] of [[0, 0.8, 0.17], [-0.32, 0.58, 0.14], [0.32, 0.58, 0.14]]) p.add(s.steel, new THREE.CylinderGeometry(r, r * 0.6, 0.32, 20, 1, true), x, y, -2.42, -Math.PI / 2).tube(s.dark, r * 0.6, r * 0.6, 0.02, x, y, -2.28, Math.PI / 2);
  for (const e of [-1, 1]) { p.box(s.dark, 0.46, 0.1, 0.52, e * 0.3, 0.72, -0.12).box(s.dark, 0.44, 0.44, 0.12, e * 0.3, 0.9, -0.4, -0.2); p.box(m.head, 0.36, 0.045, 0.1, e * 0.62, 0.52, 2.17, 0, e * 0.3); }
  p.box(m.tail, 1.36, 0.05, 0.05, 0, 0.87, -2.36); p.into(body);
  R.lid = new THREE.Group(); R.lid.position.set(0, 0.8, 1.05); body.add(R.lid);
  const q = new Parts(); q.add(s.glass, loft([[-2.2, 0.3, -0.02, 0.14, 2.2], [-1.7, 0.56, -0.06, 0.38, 2.4], [-1.05, 0.66, -0.06, 0.45, 2.4], [-0.45, 0.58, -0.06, 0.28, 2.4], [0, 0.36, -0.06, 0.03, 2.2]])); q.add(m.arch, loft([[-2.24, 0.09, 0.02, 0.18, 3], [-1.7, 0.08, 0.3, 0.41, 3], [-1.05, 0.07, 0.38, 0.475, 3], [-0.45, 0.05, 0.2, 0.31, 3], [0, 0.04, 0, 0.05, 3]])); q.into(R.lid);
  R.wing = new THREE.Group(); R.wing.position.set(0, 1.23, -2.14); body.add(R.wing); const w = new Parts(); w.add(m.carbon, profile([[-0.22, 0], [0.2, 0.0], [0.2, 0.035], [-0.22, 0.05]], 1.96, 0.004)); for (const e of [-1, 1]) w.box(m.arch, 0.03, 0.24, 0.48, e * 1.0, -0.03, 0); w.into(R.wing);
  sides(body, decal(spec.code, 'KANSAS CITY', 0x16202c, 0xb3261e), 0.95, 0.3, 0.942, 0.52, 0.05);
  R.wheels = [[0.86, 0.36, 1.45], [-0.86, 0.36, 1.45], [0.85, 0.385, -1.45], [-0.85, 0.385, -1.45]].map(([x, r, z]) => wheel(root, x, r, z, z < 0 ? 0.34 : 0.28, m.rotor));
  R.plumes = [[0, 0.8, 0.15], [-0.32, 0.58, 0.12], [0.32, 0.58, 0.12]].map(([x, y, r]) => plume(body, x, y, -2.55, r, 1.5));
  R.open = (k) => { R.lid.rotation.x = k * 0.62; }; // hinged at the front, so it lifts clear of the fin
  return R;
}
function truck(root, body, m, spec, dual) {
  const s = shared(), p = new Parts(), R = {}, bed = dual ? 1.02 : 0.99;
  p.box(s.dark, 1.1, 0.2, 5.7, 0, 0.6, 0).box(s.dark, 2.14, 0.32, 0.36, 0, 0.7, 2.9).box(s.plate, 1.4, 0.06, 0.7, 0, 0.5, 2.72, 0.35).box(s.dark, 2.08, 0.24, 0.26, 0, 0.66, -3.0).tube(s.dark, 0.1, 0.1, 0.6, 0, 0.74, 3.08, 0, 0, Math.PI / 2);
  for (const e of [-1, 1]) p.add(s.steel, new THREE.TorusGeometry(0.07, 0.02, 6, 12), e * 0.62, 0.66, 3.1, 0, Math.PI / 2);
  p.add(m.hull, loft([[0.95, 1.0, 0.68, 1.42, 7], [1.9, 1.0, 0.68, 1.38, 7], [2.6, 0.99, 0.7, 1.3, 7], [2.86, 0.95, 0.74, 1.2, 6]], { seg: 32 })); // hood and fenders
  p.add(m.carbon, loft([[1.3, 0.42, 1.36, 1.49, 5], [2.0, 0.42, 1.34, 1.46, 5], [2.5, 0.36, 1.26, 1.36, 5]])); p.box(m.carbon, 1.36, 0.42, 0.08, 0, 1.0, 2.86); for (const y of [0.88, 1.0, 1.12]) p.box(s.steel, 1.3, 0.025, 0.03, 0, y, 2.91);
  p.add(m.hull, loft([[-1.22, 1.0, 0.66, 1.42, 9], [0.95, 1.0, 0.66, 1.42, 9]], { seg: 32, sub: 1 })); // cab, up to the windows
  p.add(m.hull, loft([[-1.18, 0.8, 1.93, 2.03, 6], [-0.7, 0.83, 1.95, 2.08, 6], [0.1, 0.81, 1.94, 2.07, 6], [0.42, 0.76, 1.9, 1.99, 6]]));
  p.add(s.glass, loft([[-1.2, 0.95, 1.36, 1.98, 7], [0.18, 0.95, 1.36, 1.98, 7], [1.02, 0.9, 1.36, 1.46, 6]], { seg: 32, sub: 1 }));
  for (const e of [-1, 1]) { // pillars, door seams, handles, mirrors, running boards, lamps, wheel arches
    for (const [z, w] of [[-1.13, 0.14], [-0.12, 0.09]]) p.box(m.hull, 0.05, 0.6, w, e * 0.925, 1.66, z, 0, 0, e * 0.08); p.box(m.hull, 0.05, 0.9, 0.06, e * 0.86, 1.68, 0.62, -0.92, 0, e * 0.05);
    for (const z of [-1.18, -0.12, 0.93]) p.box(s.dark, 0.012, 0.66, 0.014, e * 1.0, 1.06, z); for (const z of [-0.98, 0.05]) p.box(s.dark, 0.035, 0.04, 0.17, e * 1.005, 1.28, z);
    p.box(s.dark, 0.22, 0.24, 0.11, e * 1.14, 1.55, 0.66).box(s.plate, 0.22, 0.05, 2.0, e * 1.05, 0.58, -0.12).box(m.head, 0.24, 0.32, 0.06, e * 0.82, 1.0, 2.87).box(s.dark, 0.15, 0.2, 0.07, e * 0.79, 1.0, 2.875).box(m.tail, 0.13, 0.42, 0.06, e * 0.95, 1.14, -3.0);
    for (const z of [1.95, -1.95]) { const r = 0.6, wide = dual && z < 0 ? 0.5 : 0.2, a = new THREE.CylinderGeometry(r, r, wide, 24, 1, true, 0, Math.PI); a.rotateZ(Math.PI / 2); p.add(dual && z < 0 ? m.arch : s.dark, a, e * (dual && z < 0 ? 1.12 : 0.97), 0.56, z); if (dual && z < 0) p.add(m.arch, new THREE.RingGeometry(0.5, r, 24, 1, 0, Math.PI), e * 1.37, 0.56, z, 0, e * Math.PI / 2); p.add(s.dark, new THREE.CircleGeometry(0.58, 24), e * 1.012, 0.56, z, 0, e * Math.PI / 2); }
    p.box(m.hull, 0.12, 0.74, 1.76, e * (bed - 0.05), 1.05, -2.11).box(s.dark, 0.16, 0.04, 1.76, e * (bed - 0.05), 1.43, -2.11);
  }
  p.box(s.plate, 1.8, 0.08, 1.72, 0, 0.82, -2.1).box(m.hull, 1.9, 0.74, 0.08, 0, 1.05, -1.27).box(s.dark, 1.84, 0.06, 0.07, 0, 2.02, -1.36).box(s.gold, 1.3, 0.44, 0.6, 0, 1.08, -1.66).box(s.dark, 1.34, 0.04, 0.64, 0, 1.31, -1.66);
  for (const x of [-0.88, -0.3, 0.3, 0.88]) p.box(s.dark, 0.06, 0.62, 0.06, x, 1.72, -1.36);
  p.box(s.dark, 1.3, 0.09, 0.14, 0, 2.12, 0.1).box(m.head, 1.2, 0.055, 0.03, 0, 2.12, 0.18); p.into(body);
  for (const e of [-1, 1]) { const q = new Parts().box(s.dark, 0.55, 0.12, 0.5, e * 0.42, 1.0, 0.1).box(s.dark, 0.52, 0.62, 0.13, e * 0.42, 1.3, -0.16, -0.12); q.into(body); }
  R.gate = new THREE.Group(); R.gate.position.set(0, 0.74, -3.0); body.add(R.gate); new Parts().box(m.hull, 1.8, 0.66, 0.08, 0, 0.33, 0).box(s.dark, 0.34, 0.05, 0.03, 0, 0.54, -0.05).into(R.gate);
  sides(body, decal(spec.code, 'KANSAS CITY RECOVERY', dual ? 0xf3ead6 : 0x16202c, spec.trim), 0.98, 0.31, 1.006, 0.98, -0.62);
  R.wheels = [[0.9, 1.95], [-0.9, 1.95], [0.9, -1.95], [-0.9, -1.95]].map(([x, z]) => { const two = dual && z < 0; return wheel(root, two ? Math.sign(x) * 1.0 : x, 0.48, z, two ? 0.27 : 0.32, m.rotor, two ? { offsets: [-Math.sign(x) * 0.17, Math.sign(x) * 0.17] } : {}); });
  R.plumes = [plume(body, -0.6, 0.46, -3.05, 0.07, 0.7), plume(body, 0.6, 0.46, -3.05, 0.07, 0.7)];
  R.open = (k) => { R.gate.rotation.x = -k * 1.5; };
  return R;
}
function bike(root, body, m, spec, naked) {
  const s = shared(), p = new Parts(), R = { bike: true };
  p.add(m.hull, loft([[-0.2, 0.1, 0.82, 0.93, 2.4], [0.02, 0.17, 0.8, 1.02, 2.6], [0.28, 0.2, 0.78, 1.06, 2.6], [0.5, 0.13, 0.8, 0.98, 2.4]])); // tank
  p.add(s.dark, loft([[-0.62, 0.11, 0.88, 0.95, 3], [-0.3, 0.14, 0.8, 0.88, 3], [-0.08, 0.1, 0.8, 0.9, 3]])); p.add(m.hull, loft([[-1.04, 0.05, 1.03, 1.08, 2.6], [-0.75, 0.12, 0.88, 1.02, 3], [-0.45, 0.13, 0.76, 0.86, 3]])); // saddle, tail
  p.box(m.carbon, 0.2, 0.1, 0.72, 0, 0.7, 0.12, 0.25).box(m.carbon, 0.16, 0.42, 0.12, 0, 0.6, -0.26, -0.15).add(s.steel, loft([[-0.2, 0.15, 0.32, 0.62, 5], [0.1, 0.18, 0.26, 0.66, 5], [0.32, 0.15, 0.34, 0.62, 5]])).tube(s.dark, 0.1, 0.1, 0.42, 0, 0.42, -0.02, 0, 0, Math.PI / 2, 16).tube(s.gold, 0.07, 0.07, 0.44, 0, 0.42, -0.02, 0, 0, Math.PI / 2, 16);
  p.box(m.carbon, 0.05, 0.1, 0.6, 0.12, 0.38, -0.46, -0.08).box(s.dark, 0.01, 0.045, 0.62, -0.1, 0.4, -0.44); // swingarm, chain
  for (const e of [-1, 1]) p.tube(s.steel, 0.05, 0.062, 0.4, e * 0.09, 0.88, -0.86, -Math.PI / 2 + 0.3, 0, 0, 16, true).box(s.steel, 0.12, 0.02, 0.05, e * 0.2, 0.42, -0.22);
  if (naked) { p.add(m.hull, loft([[0.5, 0.1, 0.86, 1.02, 3], [0.68, 0.13, 0.82, 1.04, 3], [0.8, 0.07, 0.86, 0.98, 3]])); for (const e of [-1, 1]) p.box(m.head, 0.07, 0.05, 0.03, e * 0.055, 0.93, 0.8).box(m.hull, 0.035, 0.24, 0.32, e * 0.2, 0.68, 0.36, 0.25, e * -0.2).box(m.accent, 0.02, 0.5, 0.05, e * 0.13, 0.62, 0.02, -0.7); }
  else {
    p.add(m.hull, loft([[0.4, 0.21, 0.72, 0.98, 3], [0.66, 0.19, 0.7, 0.98, 2.8], [0.86, 0.11, 0.74, 0.9, 2.4], [0.98, 0.03, 0.79, 0.84, 2]])); p.add(s.glass, loft([[0.36, 0.13, 0.98, 1.2, 2.3], [0.56, 0.14, 0.95, 1.12, 2.3], [0.8, 0.07, 0.88, 0.94, 2.2]]));
    for (const e of [-1, 1]) { p.add(m.hull, profile([[-0.16, 0.3], [-0.24, 0.52], [0.1, 0.8], [0.6, 0.86], [0.66, 0.66], [0.38, 0.32]], 0.03, 0.012), e * 0.21); p.box(m.carbon, 0.15, 0.014, 0.15, e * 0.27, 0.76, 0.68, 0.12, 0, e * -0.2).box(m.head, 0.11, 0.035, 0.03, e * 0.075, 0.85, 0.87, 0, e * 0.6); }
    sides(body, decal(spec.code, 'KANSAS CITY', 0x16202c, spec.trim), 0.46, 0.145, 0.244, 0.58, 0.16);
  }
  p.box(m.tail, 0.16, 0.03, 0.03, 0, 1.05, -1.04); p.into(body);
  // front end: forks, bars and wheel turn together around the raked steering stem
  R.fork = new THREE.Group(); R.fork.position.set(0, 0.95, 0.5); R.fork.rotation.x = -0.4; body.add(R.fork); const f = new Parts();
  for (const e of [-1, 1]) f.tube(s.gold, 0.027, 0.027, 0.42, e * 0.105, -0.12, 0).tube(s.steel, 0.02, 0.02, 0.4, e * 0.105, -0.46, 0).tube(s.dark, 0.017, 0.017, 0.26, e * 0.24, 0.1, -0.03, 0, 0, Math.PI / 2 + e * 0.12);
  f.box(s.dark, 0.28, 0.035, 0.07, 0, 0.06, 0).box(m.carbon, 0.15, 0.015, 0.34, 0, -0.33, 0.06, 0.4); f.into(R.fork);
  const front = wheel(R.fork, 0, 0, 0, 0.13, m.rotor, { thin: true }); R.fork.remove(front.pivot); const fw = wheel(R.fork, 0, 0.32, 0, 0.13, m.rotor, { thin: true }); fw.pivot.position.set(0, -0.684, 0);
  R.wheels = [fw, wheel(body, 0, 0.33, -0.74, 0.19, m.rotor, { thin: true })];
  R.stand = new THREE.Group(); R.stand.position.set(0.12, 0.34, -0.1); body.add(R.stand); new Parts().tube(s.steel, 0.013, 0.013, 0.33, 0, -0.165, 0).into(R.stand);
  R.plumes = [-0.09, 0.09].map((x) => plume(body, x, 0.94, -1.05, 0.055, 0.75, 0.3)); R.open = () => {};
  return R;
}

/** Build one. color is optional: every model has its own paint. */
export function buildAero(id, color) {
  const spec = AERO[id]; if (!spec) throw Error('Unknown vehicle ' + id);
  const s = shared(), paint = Number.isFinite(color) ? color : spec.color, own = (more = {}) => new THREE.MeshPhysicalMaterial({ color: paint, roughness: 0.3, metalness: 0.08, clearcoat: 0.8, clearcoatRoughness: 0.14, side: THREE.DoubleSide, ...more });
  const m = { hull: own(id === 'orbiter' && s.tile ? { map: s.tile, bumpMap: s.tileBump, bumpScale: 0.8 } : {}), arch: own(), accent: new THREE.MeshStandardMaterial({ color: spec.trim, roughness: 0.35, metalness: 0.4 }),
    carbon: new THREE.MeshStandardMaterial({ color: 0x24282f, map: s.weave, roughness: 0.42, metalness: 0.35, emissive: 0xff3b00, emissiveIntensity: 0, side: THREE.DoubleSide }), rotor: new THREE.MeshStandardMaterial({ color: 0x6b7480, roughness: 0.3, metalness: 0.85, emissive: 0xff2a00, emissiveIntensity: 0 }), head: lamp(0xf2f7ff, 0xdfe9f5), tail: lamp(0xff2020, 0x5a0808) };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.name = spec.name;
  const R = spec.family === 'bike' ? bike(root, body, m, spec, id === 'interceptor') : id === 'orbiter' ? orbiter(root, body, m, spec) : truck(root, body, m, spec, id === 'dually');
  const lights = []; root.traverse((o) => { if (o.isMesh && (o.material === m.head || o.material === m.tail)) lights.push(o); });
  const st = { spin: 0, steer: 0, lean: 0, heat: 0, brake: 0, burn: 0, open: 0, wing: 0, stand: 1, wheelie: 0, t: 0 };
  const ease = (k, to, dt, rate) => { st[k] += (to - st[k]) * Math.min(1, dt * rate); return st[k]; };
  const aero = {
    spec, state: st, opened: false,
    /** s: { v m/s forward, steer radians (+ = left), brake 0..1, boost, ridden, turn rad/s } — all optional */
    update(dt, { v = 0, steer = 0, brake = 0, boost = false, ridden = false, turn = 0 } = {}) {
      st.t += dt; ease('steer', steer, dt, 10); const burn = ease('burn', boost ? 1 : 0, dt, 12);
      for (const [i, w] of R.wheels.entries()) { w.spin.rotation.x = (w.spin.rotation.x + v * dt / w.r) % (Math.PI * 2); if (!R.bike && i < 2) w.pivot.rotation.y = st.steer; }
      if (R.bike) { body.rotation.z = ease('lean', ridden || Math.abs(v) > 0.3 ? Math.max(-0.84, Math.min(0.84, -Math.atan(v * turn / 9.81))) : -0.12, dt, 7); body.rotation.x = ease('wheelie', boost && v > 6 && v < 34 ? -0.13 : brake > 0.5 && v > 8 ? 0.04 : 0, dt, 5); body.position.y = Math.abs(Math.sin(body.rotation.x)) * (body.rotation.x < 0 ? 0.74 : 0.8); R.fork.rotation.y = st.steer * 0.7; R.stand.rotation.set(ease('stand', ridden ? 1 : 0, dt, 8) * 1.4, 0, 0.42 * (1 - st.stand)); }
      if (R.wing) R.wing.rotation.x = ease('wing', boost ? 0 : 0.14 + Math.min(0.2, Math.abs(v) * 0.004) + brake * 0.35, dt, 6);
      R.open(ease('open', aero.opened ? 1 : 0, dt, 4));
      m.rotor.emissiveIntensity = ease('brake', brake * Math.min(1, Math.abs(v) / 14), dt, brake ? 1.4 : 0.6) ** 2 * 3; m.carbon.emissiveIntensity = id === 'orbiter' ? ease('heat', boost ? 1 : 0, dt, boost ? 0.5 : 0.7) ** 2 * 0.16 : 0;
      for (const [i, q] of R.plumes.entries()) { q.visible = burn > 0.03; q.material.opacity = burn * (0.6 + 0.2 * Math.sin(st.t * 70 + i * 2)); q.scale.z = 0.85 + 0.2 * Math.sin(st.t * 53 + i); }
    },
  };
  aero.update(1);
  const seats = { orbiter: [0.32, 0.5, -0.1], crewcab: [0.42, 0.95, 0.05], dually: [0.42, 0.95, 0.05], valkyrie: [0, 0.62, -0.5], interceptor: [0, 0.62, -0.5] }[id], driver = R.bike ? new THREE.Vector3(0, 0.5, -0.1) : new THREE.Vector3(seats[0], seats[1], seats[2]);
  root.userData = { L: spec.L, W: spec.W, seat: R.bike ? new THREE.Vector3(...seats) : new THREE.Vector3(-seats[0], seats[1], seats[2]), driver, lights, kind: spec.family, model: id, body, tailMat: m.tail, wheels: [0, 1, 2, 3].map(() => { const o = new THREE.Object3D(); root.add(o); return o; }), aero }; // markers the physics core places; tire smoke starts there
  return root;
}

/** Original visual-only duct shell for the fictional Apex; metres, y is the rotor axis.
 * Closed radial section, not an aerodynamic design or engineering specification.
 * The rotor remains untouched. Detail is opt-in because other games share buildCraft. */
export function apexDuctShell(detail = 'high') {
  const low = detail === 'low';
  const profile = low
    ? [[.565,-.21],[.592,-.21],[.606,-.14],[.635,.18],[.624,.21],[.585,.21],[.57,.08],[.57,-.12],[.565,-.21]]
    : [[.565,-.21],[.58,-.218],[.592,-.21],[.605,-.185],[.610,-.12],[.622,.08],[.635,.18],[.632,.201],[.624,.21],[.600,.214],[.585,.208],[.575,.18],[.57,.08],[.57,-.12],[.565,-.21]];
  return new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)), low ? 20 : 32);
}

/** The Apex 300: four tilting ducted fans, two jets, skids. userData.aero.update(dt, craft) follows a DuctedCraft. */
export function buildCraft(color = CRAFT.color, { ductDetail = 'legacy' } = {}) {
  const s = shared(), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hull = new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide }), head = lamp(0xf2f7ff, 0xdfe9f5), tail = lamp(0xff2020, 0x5a0808), ring = lamp(0x38bdf8, 0x0b3a55), duct = new THREE.MeshStandardMaterial({ color: 0x98a3b0, metalness: 0.85, roughness: 0.28, side: THREE.DoubleSide }), p = new Parts();
  p.add(hull, loft([[-2.5, 0.12, 0.98, 1.22, 2.2], [-1.6, 0.6, 0.62, 1.42, 2.4], [-0.3, 0.92, 0.4, 1.46, 2.5], [0.9, 0.9, 0.4, 1.3, 2.5], [1.8, 0.62, 0.5, 1.08, 2.3], [2.35, 0.2, 0.68, 0.88, 2.1]], { seg: 32, sub: 6 }));
  p.add(s.dark, loft([[-1.7, 0.4, 0.5, 0.75, 3], [0, 0.7, 0.33, 0.6, 3], [1.6, 0.5, 0.42, 0.65, 3]])); p.add(s.glass, loft([[-1.0, 0.3, 1.3, 1.46, 2.2], [-0.4, 0.64, 1.1, 1.78, 2.3], [0.4, 0.7, 1.0, 1.76, 2.3], [1.2, 0.56, 0.92, 1.34, 2.3], [1.75, 0.28, 0.9, 1.06, 2.2]], { sub: 6 })); p.add(hull, loft([[-1.0, 0.07, 1.4, 1.5, 3], [-0.4, 0.06, 1.72, 1.81, 3], [0.4, 0.06, 1.7, 1.79, 3], [1.2, 0.05, 1.28, 1.37, 3], [1.75, 0.04, 1.02, 1.09, 3]], { sub: 6 }));
  p.add(s.gold, loft([[-2.0, 0.24, 1.2, 1.38, 3], [-1.3, 0.34, 1.32, 1.58, 3], [-0.95, 0.3, 1.34, 1.54, 3]]));
  for (const e of [-1, 1]) {
    p.box(s.dark, 0.1, 0.07, 2.7, e * 0.8, 0.05, 0).tube(s.dark, 0.035, 0.035, 0.3, e * 0.8, 0.12, 1.42, 0.9); for (const z of [-0.8, 0.8]) p.box(s.dark, 0.06, 0.52, 0.15, e * 0.7, 0.29, z, 0, 0, e * 0.35); p.box(s.dark, 0.36, 0.5, 0.42, e * 0.27, 1.12, -0.05); p.box(head, 0.32, 0.04, 0.06, e * 0.42, 0.9, 1.98, 0, e * 0.72);
    p.add(hull, profile([[1.45, 0], [0.95, 0], [0.98, 0.1], [1.4, 0.1]], 1.0, 0.02), e * 1.15, 0.88, 0).add(hull, profile([[-1.1, 0], [-1.7, 0], [-1.66, 0.1], [-1.15, 0.1]], 1.05, 0.02), e * 1.15, 1.1, 0);
    p.add(duct, new THREE.CylinderGeometry(0.2, 0.17, 1.3, 20, 1, true), e * 0.46, 1.2, -1.85, Math.PI / 2).add(s.dark, new THREE.CircleGeometry(0.17, 18), e * 0.46, 1.2, -1.3).add(s.dark, new THREE.CircleGeometry(0.15, 18), e * 0.46, 1.2, -2.35, 0, Math.PI);
    p.add(hull, profile([[-1.7, 0], [-2.3, 0], [-2.55, 0.62], [-2.2, 0.62]], 0.04, 0.01), e * 0.6, 1.32, 0, 0, 0, -e * 0.45).box(tail, 0.04, 0.04, 0.3, e * 0.88, 1.95, -2.36);
  }
  p.into(body); sides(body, decal(CRAFT.code, 'KANSAS CITY AIR', 0xeef3f8, CRAFT.trim), 0.8, 0.25, 0.955, 0.93, -0.1, 0);
  const ducts = [[1.8, 0.95, 1.2], [-1.8, 0.95, 1.2], [1.9, 1.17, -1.4], [-1.9, 1.17, -1.4]].map(([x, y, z], i) => {
    const g = new THREE.Group(), fan = new THREE.Group(); g.position.set(x, y, z); body.add(g); g.add(fan);
    const detailed = ductDetail === 'high' || ductDetail === 'low', low = ductDetail === 'low';
    const wall = detailed ? apexDuctShell(ductDetail) : new THREE.CylinderGeometry(0.62, 0.57, 0.42, 32, 1, true);
    // Retain the original painted inlet lip, status ring and fixed supports. The
    // mobile tier reduces lathe/torus tessellation. Seat the original status
    // ring on the new outer lip so the emissive cue remains visible.
    new Parts().add(duct, wall).add(hull, new THREE.TorusGeometry(0.62, 0.045, low ? 6 : 10, low ? 20 : 32), 0, 0.21, 0, Math.PI / 2).add(ring, new THREE.TorusGeometry(detailed ? .595 : .57, .022, low ? 6 : 8, low ? 20 : 32), 0, detailed ? -.205 : -.2, 0, Math.PI / 2).box(s.dark, 1.16, 0.05, 0.05, 0, -0.12, 0).box(s.dark, 0.05, 0.05, 1.16, 0, -0.12, 0).into(g);
    const f = new Parts().tube(s.dark, 0.05, 0.14, 0.34, 0, 0.05, 0); for (let b = 0; b < 8; b++) { const a = b / 8 * Math.PI * 2, blade = new THREE.BoxGeometry(0.42, 0.014, 0.1); blade.rotateX(0.42); f.add(s.dark, blade, Math.cos(a) * 0.34, 0.03, -Math.sin(a) * 0.34, 0, a, 0); } f.into(fan); return { g, fan, d: i % 2 ? 1 : -1 };
  });
  const plumes = [-0.46, 0.46].map((x) => plume(body, x, 1.2, -2.45, 0.16, 2.3)); let burn = 0, t = 0, rpm = 0;
  root.userData = { L: 5, W: 5, body, lights: [], kind: 'craft', wheels: [], aero: { opened: false, update(dt, c) {
    t += dt; rpm += ((c.landed ? 0 : 38 + c.tilt * 30) - rpm) * Math.min(1, dt * 1.5); burn += ((c.jets ? 1 : 0) - burn) * Math.min(1, dt * 10); root.position.set(c.x, c.y, c.z); root.rotation.y = c.yaw; body.rotation.set(c.pitch, 0, c.roll);
    for (const q of ducts) { q.g.rotation.x = c.tilt * Math.PI * 0.48; q.fan.rotation.y += q.d * rpm * dt; } ring.emissive.setHex(c.jets ? 0xf59e0b : 0x38bdf8); ring.emissiveIntensity = Math.min(2.2, 0.3 + rpm / 22);
    plumes.forEach((q, i) => { q.visible = burn > 0.03; q.material.opacity = burn * (0.6 + 0.2 * Math.sin(t * 70 + i)); q.scale.z = 0.85 + 0.2 * Math.sin(t * 53 + i); });
  } } };
  return root;
}
