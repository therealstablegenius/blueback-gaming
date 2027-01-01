// Offline modelling kit for the Africa fleet: shapes, boolean cuts, baked shading, distance versions.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Brush, Evaluator, SUBTRACTION, INTERSECTION } from 'three-bvh-csg';
import { MeshoptSimplifier } from 'meshoptimizer';
export { T };
export const V = (x, y, z) => new T.Vector3(x, y, z);
// Surface columns in the shared look-up texture (fleet-assets.js holds the same order).
export const MAT = { paint: 0, matte: 1, steel: 2, alu: 3, dark: 4, plastic: 5, rubber: 6, chrome: 7, interior: 8, gloss: 9, leather: 10, hot: 11 };
const COL = { paint: 0xffffff, matte: 0x555555, steel: 0x8d9094, alu: 0xb9bcc0, dark: 0x2b2e31, plastic: 0x17191b, rubber: 0x121314, chrome: 0xd8dadd, interior: 0x2a2724, gloss: 0x08090a, leather: 0x3d2a1b, hot: 0x5b463a };
const noIdx = (g) => { const n = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); if (!n.attributes.uv) n.setAttribute('uv', new T.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); n.morphAttributes = {}; n.clearGroups(); return n; };

// ---- shapes ----
export const box = (w, h, d, r = 0.012, s = 2) => { const m = Math.min(w, h, d) / 2 * 0.98; return new RoundedBoxGeometry(w, h, d, s, Math.min(r, m)); };
export const cyl = (r, h, n = 20, r2 = r) => new T.CylinderGeometry(r2, r, h, n);
export const cylX = (r, h, n = 20, r2 = r) => cyl(r, h, n, r2).rotateZ(-Math.PI / 2);
export const cylZ = (r, h, n = 20, r2 = r) => cyl(r, h, n, r2).rotateX(Math.PI / 2);
export const sph = (r, a = 20, b = 14) => new T.SphereGeometry(r, a, b);
export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => g.clone().applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz)));
export function mirror(g) { const n = noIdx(g); n.scale(-1, 1, 1); for (const k of ['position', 'normal', 'uv']) { const a = n.attributes[k], s = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let c = 0; c < s; c++) { const p = a.array[(i + 1) * s + c]; a.array[(i + 1) * s + c] = a.array[(i + 2) * s + c]; a.array[(i + 2) * s + c] = p; } } const nn = n.attributes.normal; if (nn) for (let i = 0; i < nn.count; i++) { /* scale() already maps normals */ } return n; }
/** Bent tube through points, with rounded corners. */
export function pipe(pts, r, n = 10, bend = 0.08) {
  const p = pts.map((q) => q.isVector3 ? q : V(...q)), path = new T.CurvePath(); let a = p[0];
  for (let i = 1; i < p.length - 1; i++) { const d0 = p[i - 1].clone().sub(p[i]), d1 = p[i + 1].clone().sub(p[i]), b = Math.min(bend, d0.length() * 0.45, d1.length() * 0.45), s = p[i].clone().addScaledVector(d0.normalize(), b), e = p[i].clone().addScaledVector(d1.normalize(), b); path.add(new T.LineCurve3(a, s)); path.add(new T.QuadraticBezierCurve3(s, p[i], e)); a = e; }
  path.add(new T.LineCurve3(a, p.at(-1)));
  // sample only where it bends
  const pos = [], ring = []; const samples = [];
  for (const c of path.curves) { const k = c.isLineCurve3 ? 1 : 5; for (let i = 0; i < k; i++) samples.push([c.getPoint(i / k), c.getTangent(i / k)]); } const l = path.curves.at(-1); samples.push([l.getPoint(1), l.getTangent(1)]);
  let nrm = Math.abs(samples[0][1].y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0); const N = [], I = [];
  samples.forEach(([q, t]) => { nrm = nrm.clone().addScaledVector(t, -nrm.dot(t)).normalize(); const bi = t.clone().cross(nrm); for (let j = 0; j <= n; j++) { const an = j / n * Math.PI * 2, d = nrm.clone().multiplyScalar(Math.cos(an)).addScaledVector(bi, Math.sin(an)); pos.push(q.x + d.x * r, q.y + d.y * r, q.z + d.z * r); N.push(d.x, d.y, d.z); } });
  for (let i = 0; i < samples.length - 1; i++) for (let j = 0; j < n; j++) { const q = i * (n + 1) + j, w = q + n + 1; I.push(q, q + 1, w, q + 1, w + 1, w); }
  const end = (i, s) => { const c = pos.length / 3, [q, t] = samples[i]; pos.push(q.x, q.y, q.z); N.push(t.x * s, t.y * s, t.z * s); for (let j = 0; j <= n; j++) { const o = (i * (n + 1) + j) * 3; pos.push(pos[o], pos[o + 1], pos[o + 2]); N.push(t.x * s, t.y * s, t.z * s); } for (let j = 0; j < n; j++) s > 0 ? I.push(c, c + 1 + j, c + 2 + j) : I.push(c, c + 2 + j, c + 1 + j); };
  end(0, -1); end(samples.length - 1, 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export const shape = (pts) => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; };
/** Side-view outline (z, y) pushed across x from x0 to x1. */
export function slab(pts, x0, x1, bevel = 0.01, seg = 2) { const s = pts instanceof T.Shape ? pts : shape(pts), d = Math.abs(x1 - x0) - bevel * 2, g = new T.ExtrudeGeometry(s, { depth: Math.max(d, 1e-4), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 16 }); g.applyMatrix4(new T.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0))); g.translate(Math.max(x0, x1) - bevel, 0, 0); return g; }
/** Front-view outline (x, y) pushed along z from z0 to z1. */
export function bar(pts, z0, z1, bevel = 0.01, seg = 2) { const s = pts instanceof T.Shape ? pts : shape(pts), g = new T.ExtrudeGeometry(s, { depth: Math.max(Math.abs(z1 - z0) - 2 * bevel, 1e-4), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 16 }); g.translate(0, 0, Math.min(z0, z1) + bevel); return g; }
export function rounded(pts, r) { const s = new T.Shape(), n = pts.length, v = pts.map((p) => new T.Vector2(...p)); for (let i = 0; i < n; i++) { const a = v[(i + n - 1) % n], b = v[i], c = v[(i + 1) % n], q = Array.isArray(r) ? r[i] : r, d0 = a.clone().sub(b), d1 = c.clone().sub(b), e = Math.min(q, d0.length() * 0.48, d1.length() * 0.48), p0 = b.clone().addScaledVector(d0.normalize(), e), p1 = b.clone().addScaledVector(d1.normalize(), e); i ? s.lineTo(p0.x, p0.y) : s.moveTo(p0.x, p0.y); s.quadraticCurveTo(b.x, b.y, p1.x, p1.y); } s.closePath(); return s; }
export const lathe = (pts, n = 32, a = 0, l = Math.PI * 2) => new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), n, a, l);

// ---- smooth bodies ----
/** A skin through cross-sections along z. Each: { z, w, b, c, t, n } = half width, bottom, widest height, top, squareness. */
export class Loft {
  constructor(st) { this.st = [...st].sort((a, b) => a.z - b.z); this.keys = ['w', 'b', 'c', 't', 'n']; this.z0 = this.st[0].z; this.z1 = this.st.at(-1).z; this.tan = this.keys.map((k) => this._mono(k)); }
  _mono(k) { const s = this.st, n = s.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((s[i + 1][k] - s[i][k]) / (s[i + 1].z - s[i].z)); for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); return m; }
  sec(z) { const s = this.st; z = Math.min(this.z1, Math.max(this.z0, z)); let i = 0; while (i < s.length - 2 && z > s[i + 1].z) i++; const h = s[i + 1].z - s[i].z, t = (z - s[i].z) / h, o = {}; this.keys.forEach((k, j) => { const m = this.tan[j], t2 = t * t, t3 = t2 * t; o[k] = (2 * t3 - 3 * t2 + 1) * s[i][k] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * s[i + 1][k] + (t3 - t2) * h * m[i + 1]; }); return o; }
  pt(z, a, off = 0) { const s = this.sec(z), c = Math.cos(a), q = Math.sin(a), e = 2 / s.n, p = V(Math.sign(c) * Math.pow(Math.abs(c), e) * s.w, s.c + Math.sign(q) * Math.pow(Math.abs(q), e) * (q > 0 ? s.t - s.c : s.c - s.b), z); return off ? p.addScaledVector(this.nrm(z, a), off) : p; }
  nrm(z, a) { const e = 1e-3, za = Math.min(this.z1 - 2e-3, Math.max(this.z0 + 2e-3, z)), u = this.pt(za, a + e).sub(this.pt(za, a - e)), v = this.pt(za + e, a).sub(this.pt(za - e, a)), n = u.cross(v).normalize(); return n.lengthSq() ? n : V(0, 0, 1); }
  /** Angle on side s (+1 / -1) where the skin passes height y. */
  ang(z, y, s = 1) { let lo = -Math.PI / 2, hi = Math.PI / 2; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; this.pt(z, m).y < y ? lo = m : hi = m; } const a = (lo + hi) / 2; return s > 0 ? a : Math.PI - a; }
  on(z, y, s = 1, off = 0) { return this.pt(z, this.ang(z, y, s), off); }
  mesh(zs, n = 56, off = 0) { if (typeof zs === 'number') { const k = zs; zs = []; for (let i = 0; i <= k; i++) zs.push(this.z0 + (this.z1 - this.z0) * (0.5 - 0.5 * Math.cos(Math.PI * i / k)) * 0.35 + (this.z1 - this.z0) * i / k * 0.65); }
    const P = [], N = [], I = [], U = []; zs.forEach((z) => { for (let j = 0; j <= n; j++) { const a = -Math.PI / 2 + j / n * Math.PI * 2, nn = this.nrm(z, a), p = this.pt(z, a).addScaledVector(nn, off); P.push(p.x, p.y, p.z); N.push(nn.x, nn.y, nn.z); U.push(0, 0); } });
    for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    for (const [i, s] of [[0, -1], [zs.length - 1, 1]]) { const c = P.length / 3, q = this.sec(zs[i]); P.push(0, q.c, zs[i] + s * off); N.push(0, 0, s); U.push(0, 0); for (let j = 0; j <= n; j++) { const o = (i * (n + 1) + j) * 3; P.push(P[o], P[o + 1], P[o + 2]); N.push(0, 0, s); U.push(0, 0); } for (let j = 0; j < n; j++) s > 0 ? I.push(c, c + 1 + j, c + 2 + j) : I.push(c, c + 2 + j, c + 1 + j); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
  /** Strip lying on the skin, between heights lo(z) and hi(z). */
  band(z0, z1, lo, hi, s = 1, off = 0.0035, k = 40, r = 5) { return patch(k, r, (u, v) => { const z = z0 + (z1 - z0) * u, a = lo(z), b = hi(z); return this.on(z, a + (b - a) * v, s, off); }, (z0 < z1) === (s > 0)); }
  /** Thin seam or rubber seal along a closed or open outline of [z, y] points on the skin. */
  line(pts, s, r, closed = true, flat = 0.5, off = 0.0018) { const p = [], m = pts.length; for (let i = 0; i < (closed ? m : m - 1); i++) { const a = pts[i], b = pts[(i + 1) % m], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.06)); for (let j = 0; j < k; j++) p.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); } p.push(closed ? p[0] : pts.at(-1)); return this.strip(p.map(([z, y]) => { const a = this.ang(z, y, s); return [this.pt(z, a), this.nrm(z, a)]; }), r, flat, off); }
  ring(z, r, a0 = 0, a1 = Math.PI * 2, flat = 0.5, off = 0.0018) { const p = []; for (let i = 0; i <= 48; i++) { const a = a0 + (a1 - a0) * i / 48; p.push([this.pt(z, a), this.nrm(z, a)]); } return this.strip(p, r, flat, off); }
  strip(p, r, flat, off) { const P = [], N = [], I = [], c = [[-1, 0], [-0.7, 0.8], [0, 1], [0.7, 0.8], [1, 0]]; p.forEach(([q, n], i) => { const t = p[Math.min(i + 1, p.length - 1)][0].clone().sub(p[Math.max(0, i - 1)][0]).normalize(), b = t.clone().cross(n).normalize(); for (const [x, y] of c) { const w = q.clone().addScaledVector(b, x * r).addScaledVector(n, y * r * flat + off), m = b.clone().multiplyScalar(x * 0.7).addScaledVector(n, y + 0.3).normalize(); P.push(w.x, w.y, w.z); N.push(m.x, m.y, m.z); } });
    for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return faceOut(g); }
}
// make triangle winding agree with the normals given
function faceOut(g) { const p = g.attributes.position, n = g.attributes.normal, I = g.index.array, a = V(), b = V(), c = V(), m = V(); for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(p, I[i]); b.fromBufferAttribute(p, I[i + 1]); c.fromBufferAttribute(p, I[i + 2]); m.fromBufferAttribute(n, I[i]); b.sub(a); c.sub(a); if (b.cross(c).dot(m) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } } return g; }
export function patch(nu, nv, f, flip = false) { const P = [], U = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = f(i / nu, j / nv); P.push(p.x, p.y, p.z); U.push(i / nu, j / nv); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; flip ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
/** Wing or tail skin between two ends. prof(t) picks chord fraction range. ends: {x,y,z(lead),c(chord),th} */
export function foil(a, b, f0 = 0, f1 = 1, n = 16, k = 6, vertical = false, round = false) {
  const th = (x) => 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4), cam = (x) => a.cam === 0 ? 0 : 0.02 * 4 * x * (1 - x) * 1.1, ring = [];
  for (let i = 0; i <= n; i++) { const x = f0 + (f1 - f0) * (0.5 + 0.5 * Math.cos(Math.PI * i / n)); ring.push([x, 1]); } for (let i = 1; i <= n; i++) { const x = f0 + (f1 - f0) * (0.5 - 0.5 * Math.cos(Math.PI * i / n)); ring.push([x, -1]); }
  const P = [], I = [], m = ring.length; const put = (t, s) => { const e = (q) => a[q] + (b[q] - a[q]) * t; for (const [x, sd] of ring) { const y = cam(x) * e('c') + sd * th(x) * e('th') * e('c') * s; vertical ? P.push(e('x') + y, e('y'), e('z') - x * e('c')) : P.push(e('x'), e('y') + y, e('z') - x * e('c')); } };
  for (let i = 0; i <= k; i++) put(i / k, 1); for (let i = 0; i < k; i++) for (let j = 0; j < m; j++) { const q = i * m + j, r = i * m + (j + 1) % m; I.push(q, r, q + m, r, r + m, q + m); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const caps = []; for (const i of [0, k]) { const Q = [], o = i * m; let c = V(); for (let j = 0; j < m; j++) c.add(V(P[(o + j) * 3], P[(o + j) * 3 + 1], P[(o + j) * 3 + 2])); c.multiplyScalar(1 / m); for (let j = 0; j < m; j++) { const p = (o + j) * 3, q = (o + (j + 1) % m) * 3; i === 0 ? Q.push(c.x, c.y, c.z, P[q], P[q + 1], P[q + 2], P[p], P[p + 1], P[p + 2]) : Q.push(c.x, c.y, c.z, P[p], P[p + 1], P[p + 2], P[q], P[q + 1], P[q + 2]); } const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(Q, 3)); h.computeVertexNormals(); caps.push(h); }
  g = mergeGeometries([noIdx(g), ...caps.map(noIdx)]);
  // orient outward whichever way the ends run
  const pa = g.attributes.position.array; let vol = 0; for (let i = 0; i < pa.length; i += 9) vol += V(pa[i], pa[i + 1], pa[i + 2]).dot(V(pa[i + 3], pa[i + 4], pa[i + 5]).cross(V(pa[i + 6], pa[i + 7], pa[i + 8]))); if (vol < 0) { for (const q of ['position', 'normal']) { const ar = g.attributes[q].array; for (let i = 0; i < ar.length; i += 9) for (let c = 0; c < 3; c++) { const t = ar[i + 3 + c]; ar[i + 3 + c] = ar[i + 6 + c]; ar[i + 6 + c] = t; } } const ar = g.attributes.normal.array; for (let i = 0; i < ar.length; i++) ar[i] *= -1; }
  return g;
}
/** Height of a wing's top skin above its chord line. */
export const foilTop = (f, c, th) => c * (0.088 * f * (1 - f) + th * 5 * (0.2969 * Math.sqrt(f) - 0.126 * f - 0.3516 * f * f + 0.2843 * f ** 3 - 0.1036 * f ** 4));
// ---- boolean cuts ----
const ev = new Evaluator(); ev.attributes = ['position', 'normal', 'uv']; ev.useGroups = false;
const prep = (g) => { const n = mergeVertices(noIdx(g), 1e-5); const b = new Brush(n); b.updateMatrixWorld(); return b; };
export const cut = (g, ...tools) => { let r = prep(g); for (const t of tools.flat()) { r = ev.evaluate(r, prep(t), SUBTRACTION); r.updateMatrixWorld(); } return noIdx(r.geometry); };
export const keep = (g, tool) => noIdx(ev.evaluate(prep(g), prep(tool), INTERSECTION).geometry);
export const join = (...g) => mergeGeometries(g.flat().map(noIdx));
/** Lay a flat picture onto whatever is under it. o: origin, u/v: edge vectors, d: direction to throw it. */
export function decal(target, o, u, v, d, rect, nu = 18, nv = 8, off = 0.0022) {
  const t = mergeVertices(noIdx(target)), bvh = new MeshBVH(t), ray = new T.Ray(), nrm = new T.BufferAttribute(new Float32Array((nu + 1) * (nv + 1) * 3), 3); let k = 0, last = null;
  const g = patch(nu, nv, (a, b) => { ray.origin.copy(o).addScaledVector(u, a).addScaledVector(v, b); ray.direction.copy(d); const h = bvh.raycastFirst(ray, T.DoubleSide); const p = h ? h.point.clone().addScaledVector(d, -off) : ray.origin.clone().addScaledVector(d, last ?? 0); if (h) last = h.distance - off; return p; });
  const n = u.clone().cross(v); if (n.dot(d) > 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; } g.computeVertexNormals(); }
  const q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, rect[0] + (rect[2] - rect[0]) * q.getX(i), rect[1] + (rect[3] - rect[1]) * q.getY(i)); return g;
}

// ---- an assembled rigid part ----
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y, z) => { const i = Math.floor, a = i(x), b = i(y), c = i(z), s = (t) => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b), w = s(z - c), L = (p, q, t) => p + (q - p) * t; return L(L(L(hash(a, b, c), hash(a + 1, b, c), u), L(hash(a, b + 1, c), hash(a + 1, b + 1, c), u), v), L(L(hash(a, b, c + 1), hash(a + 1, b, c + 1), u), L(hash(a, b + 1, c + 1), hash(a + 1, b + 1, c + 1), u), v), w); };
export class Part {
  constructor(name) { this.name = name; this.items = []; }
  /** lod: 0 = close up only, 1 = close and middle, 2 = always. group: body, fabric, glass, head, tail, decal. */
  add(g, mat, { c, lod = 1, group = 'body', both = false, clean = 0, tess = 0 } = {}) { const list = Array.isArray(g) ? g : [g]; for (const q of list) { this.items.push({ g: noIdx(q), mat, c, lod, group, clean, tess }); if (both) this.items.push({ g: mirror(q), mat, c, lod, group, clean, tess }); } return this; }
  solid(level = 0) { return mergeGeometries(this.items.filter((i) => i.lod >= level && !['glass', 'decal'].includes(i.group)).map((i) => { const g = i.g.clone(); g.deleteAttribute('uv'); return g; })); }
  /** Bake shading, dust and surface look-ups, and return finished geometry per group and distance. */
  bake({ dust = () => 0, dustColor = 0xa98458, occ = null, rays = 40, reach = 0.7, floor = null, levels = 3, aoMin = 0.22 } = {}) {
    const out = {}, groups = [...new Set(this.items.map((i) => i.group))], bvh = occ === false ? null : new MeshBVH(mergeVertices((() => { const s = [this.solid(1), ...(occ || [])].map((g) => { const n = noIdx(g); n.deleteAttribute('uv'); n.deleteAttribute('normal'); return n; }); return mergeGeometries(s); })(), 1e-4)), dirs = []; for (let i = 0; i < rays; i++) { const u = (i + 0.5) / rays, f = i * 2.399963, r = Math.sqrt(u); dirs.push(V(r * Math.cos(f), r * Math.sin(f), Math.sqrt(1 - u))); }
    const ray = new T.Ray(), q = new T.Quaternion(), Z = V(0, 0, 1), cache = new Map(), dc = new T.Color(dustColor);
    const ao = (p, n) => { if (!bvh) return 1; const key = [p.x, p.y, p.z].map((v) => Math.round(v * 250)).join() + '|' + [n.x, n.y, n.z].map((v) => Math.round(v * 6)).join(); if (cache.has(key)) return cache.get(key); q.setFromUnitVectors(Z, n); let s = 0; ray.origin.copy(p).addScaledVector(n, 0.006); for (const d of dirs) { ray.direction.copy(d).applyQuaternion(q); let t = Infinity; const h = bvh.raycastFirst(ray, T.DoubleSide); if (h) t = h.distance; if (floor !== null && ray.direction.y < -1e-4) t = Math.min(t, ((floor - ray.origin.y) / ray.direction.y) * 2.2); s += t > reach ? 1 : Math.pow(t / reach, 0.8); } const v = aoMin + (1 - aoMin) * Math.pow(s / dirs.length, 1.15); cache.set(key, v); return v; };
    for (const gr of groups) { const src = this.items.filter((i) => i.group === gr), lv = [];
      for (let L = 0; L < levels; L++) { const its = src.filter((i) => i.lod >= L); if (!its.length) { lv.push(null); continue; }
        if (['glass', 'decal'].includes(gr)) { lv.push(mergeVertices(mergeGeometries(its.map((i) => i.g)), 1e-5)); continue; }
        if (L > 0 && lv[0] && its.length) { /* built from its own parts, then reduced */ }
        const parts = its.map((i) => { let g = i.g; if (i.tess && L === 0) g = new TessellateModifier(i.tess, 5).modify(g); const p = g.attributes.position, n = g.attributes.normal, C = new Float32Array(p.count * 3), U = new Float32Array(p.count * 2), a = V(), m = V(), base = new T.Color(); for (let k = 0; k < p.count; k++) { a.fromBufferAttribute(p, k); m.fromBufferAttribute(n, k).normalize(); if (!m.lengthSq()) m.set(0, 1, 0); base.set(typeof i.c === 'function' ? i.c(a, m) : i.c ?? COL[i.mat]); const gritty = 0.75 + 0.5 * noise(a.x * 7, a.y * 7, a.z * 7), d = Math.min(1, Math.max(0, dust(a, m) * gritty * (1 - i.clean))), o = ao(a, m), v = 0.96 + 0.08 * noise(a.x * 3 + 9, a.y * 3, a.z * 3); base.lerp(dc, d * 0.85).multiplyScalar(o * v); C.set([base.r, base.g, base.b], k * 3); if (gr === 'fabric') { const ax = Math.abs(m.x), ay = Math.abs(m.y), az = Math.abs(m.z); ay >= ax && ay >= az ? U.set([a.x * 6, a.z * 6], k * 2) : ax >= az ? U.set([a.z * 6, a.y * 6], k * 2) : U.set([a.x * 6, a.y * 6], k * 2); } else U.set([(MAT[i.mat] + 0.5) / 16, 0.03 + d * 0.94], k * 2); } const r = new T.BufferGeometry(); r.setAttribute('position', p); r.setAttribute('normal', n); r.setAttribute('color', new T.BufferAttribute(C, 3)); r.setAttribute('uv', new T.BufferAttribute(U, 2)); return r; });
        let g = mergeVertices(mergeGeometries(parts), 1e-4); if (L < 2) g = reduce(g, [0.3, 0.14, 0.04][L], [0.0018, 0.012, 0.05][L], [0.25, 0.12, 0.03][L]); lv.push(L === 2 ? far(g) : g); }
      out[gr] = lv; }
    return out;
  }
}
await MeshoptSimplifier.ready;
/** The far-away version: weld everything that touches, then take it down hard. */
function far(g) { const p = new Float32Array(g.attributes.position.array), seen = new Map(), I = new Uint32Array(g.index.array); for (let i = 0; i < I.length; i++) { const o = I[i] * 3, k = Math.round(p[o] * 200) + ',' + Math.round(p[o + 1] * 200) + ',' + Math.round(p[o + 2] * 200); if (!seen.has(k)) seen.set(k, I[i]); I[i] = seen.get(k); } const J = []; for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) J.push(I[i], I[i + 1], I[i + 2]); const K = new Uint32Array(J), want = Math.min(K.length, 9000 * 3), [r] = MeshoptSimplifier.simplify(K, p, 3, Math.min(want, Math.floor(K.length * 0.25 / 3) * 3), 0.04 / MeshoptSimplifier.getScale(p, 3), ['Prune']); g.setIndex(new T.BufferAttribute(new Uint32Array(r), 1)); g.computeVertexNormals(); return mergeVertices(g.toNonIndexed(), 1e-4); }
function reduce(g, ratio, metres, wt) { const p = new Float32Array(g.attributes.position.array), n = g.attributes.normal, c = g.attributes.color, at = new Float32Array(p.length / 3 * 6); for (let i = 0; i < n.count; i++) at.set([n.getX(i), n.getY(i), n.getZ(i), c.getX(i), c.getY(i), c.getZ(i)], i * 6); g.computeBoundingSphere(); const I = new Uint32Array(g.index.array), want = Math.floor(I.length * ratio / 3) * 3, [r] = MeshoptSimplifier.simplifyWithAttributes(I, p, 3, at, 6, [wt, wt, wt, wt * 0.6, wt * 0.6, wt * 0.6], null, want, metres / MeshoptSimplifier.getScale(p, 3), ['Prune']); g.setIndex(new T.BufferAttribute(new Uint32Array(r), 1)); return mergeVertices(g.toNonIndexed(), 1e-4); }
export const tris = (g) => g ? g.index.count / 3 : 0;
