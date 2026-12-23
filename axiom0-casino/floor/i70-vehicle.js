/**
 * I-70 VEHICLE SHOP — what the motorcycle, the traffic and the trooper cars share: shape tools and one material.
 * A whole vehicle is one draw: paint, glass, rubber, chrome and lamps are told apart by numbers on each corner, and the
 * wheels are turned on the graphics card. No textures, no downloads, looks only.
 */
import { Shell } from './i70-car.js';

/** paint = takes the vehicle's colour; rough = 0 mirror to 1 chalk; glow: 1 headlamp, 2 tail lamp, 3 red flasher, 4 blue flasher */
export const LOOK = Object.freeze({ paint: [1, 0.34, 0], gloss: [0, 0.3, 0], trim: [0, 0.6, 0], cloth: [0, 0.82, 0], rubber: [0, 0.9, 0], steel: [0, 0.32, 0], glass: [0, 0.12, 0], head: [0, 0.2, 1], tail: [0, 0.3, 2], red: [0, 0.3, 3], blue: [0, 0.3, 4] });
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
export const lerp = (a, b, t) => a + (b - a) * t;

export class Shop extends Shell {
  /** A four-cornered face turned so that it looks away from `from` (or towards it, if `inward`). */
  face(mat, a, b, c, d, from, col, top = col, inward = false) { const n = cross(sub(c, a), sub(d, b)), m = [0, 1, 2].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4 - from[i]); dot(n, m) > 0 !== inward ? this.quad(mat, a, b, c, d, col, top) : this.quad(mat, d, c, b, a, top, col); }
  /** A skin over rings of points; every ring has the same number of points. `ends` closes it. */
  loft(mat, rings, col, ends = true, paint = null) {
    const mid = rings.map((r) => [0, 1, 2].map((i) => r.reduce((s, p) => s + p[i], 0) / r.length));
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < rings[i].length; j++) { const k = (j + 1) % rings[i].length, from = [0, 1, 2].map((q) => (mid[i][q] + mid[i + 1][q]) / 2), own = paint?.(i, j); this.face(own?.[0] ?? mat, rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j], from, own?.[1] ?? col); }
    if (ends) for (const [i, o] of [[0, 1], [rings.length - 1, rings.length - 2]]) { const r = rings[i], own = paint?.(i ? i - 1 : 0, 0); for (let j = 0; j < r.length; j++) { const a = r[j], b = r[(j + 1) % r.length], n = cross(sub(a, mid[i]), sub(b, mid[i])), out = sub(mid[i], mid[o]); dot(n, out) > 0 ? this.tri(own?.[0] ?? mat, mid[i], a, b, own?.[1] ?? col) : this.tri(own?.[0] ?? mat, mid[i], b, a, own?.[1] ?? col); } }
  }
  /** A round bar through points [x, y, z, radius, radius the other way]. */
  tube(mat, pts, n, col, ends = true, paint = null) {
    const rings = pts.map((p, i) => { const d = unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])), ref = Math.abs(d[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0], v = unit(cross(d, ref)), u = cross(v, d), r = p[3], q = p[4] ?? r; return Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * q; return [0, 1, 2].map((j) => p[j] + u[j] * c + v[j] * s); }); });
    this.loft(mat, rings, col, ends, paint);
  }
  /** The same thing on both sides: the callback gets s = 1, then s = -1. */
  sides(make) { make(1); make(-1); }
  /** A box with its long edges cut off, from z0 to z1: half width w, y0..y1, cut c. */
  bar(mat, w, y0, y1, z0, z1, c, col, x = 0, w1 = w, h1 = y1) { const ring = (W, Y, z) => [[W - c, y0], [W, y0 + c], [W, Y - c], [W - c, Y], [c - W, Y], [-W, Y - c], [-W, y0 + c], [c - W, y0]].map(([a, b]) => [x + a, b, z]); this.loft(mat, [ring(w, y1, z0), ring(w1, h1, z1)], col); }
  /**
   * One wheel. Its material names carry the axle ("rubber@0.34,0.8"), which is how the graphics card knows what to turn and about which line.
   * open = you can see through it, as on a motorcycle.
   */
  wheel({ x, y, z, r, w, rim, side = 1, spokes = 5, open = false, hub = [0.5, 0.52, 0.55] }, n) {
    const at = (m) => `${m}@${y},${z}`, P = (i, dx, q) => { const a = i / n * Math.PI * 2; return [x + dx * side, y + Math.sin(a) * q, z + Math.cos(a) * q]; }, h = w / 2, black = [0.018, 0.018, 0.02], from = [x, y, z], crown = open ? 0.93 : 0.985;
    for (let i = 0; i < n; i++) {
      const strip = (m, a, b, col, inward = false) => this.face(at(m), P(i, ...a), P(i, ...b), P(i + 1, ...b), P(i + 1, ...a), inward ? [x, ...P(i + 0.5, 0, r * 2).slice(1)] : from, col);
      strip('rubber', [-h, r * crown], [open ? 0 : -h * 0.7, r], black); if (open) strip('rubber', [0, r], [h, r * crown], black); else { strip('rubber', [-h * 0.7, r], [h * 0.7, r], black); strip('rubber', [h * 0.7, r], [h, r * crown], black); }
      const wall = (dx, sgn) => { const a = P(i, dx, rim), b = P(i, dx, r * crown), c = P(i + 1, dx, r * crown), d = P(i + 1, dx, rim); this.face(at('rubber'), a, b, c, d, [x + (dx - sgn) * side, y, z], black); };
      wall(h, 1); wall(-h, -1);
      if (open) strip('steel', [-h, rim], [h, rim], hub, true); else { const c = [x + h * 0.55 * side, y, z], a = P(i, h * 0.55, rim), b = P(i + 1, h * 0.55, rim); side > 0 ? this.tri(at('trim'), c, b, a, [0.02, 0.02, 0.022]) : this.tri(at('trim'), c, a, b, [0.02, 0.02, 0.022]); strip('steel', [h * 0.55, rim], [h, rim], hub, true); }
    }
    for (let k = 0; k < spokes; k++) { const a = k / spokes * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), v = (q, t, dx) => [x + dx * side, y + s * q + c * t, z + c * q - s * t], t = open ? rim * 0.07 : rim * 0.2, o = open ? h * 0.45 : h * 0.9; for (const e of open ? [o, -o] : [o]) this.face(at('steel'), v(0.02, -t, e), v(0.02, t, e), v(rim, t * 0.8, e), v(rim, -t * 0.8, e), [x + (e > 0 ? -1 : 1) * side, y, z], hub); if (open) for (const e of [t, -t]) this.face(at('steel'), v(0.02, e, o), v(rim, e * 0.8, o), v(rim, e * 0.8, -o), v(0.02, e, -o), v(rim / 2, 0, 0), hub.map((q) => q * 0.6)); }
  }
  /** Everything as one list of triangles, ready for one draw. */
  finish() {
    const out = { position: [], normal: [], color: [], kind: [], axle: [] };
    for (const [name, d] of Object.entries(this.done())) { const [mat, axle] = name.split('@'), kind = LOOK[mat], turn = axle ? axle.split(',').map(Number) : [0, 0]; if (!kind) throw new Error('no such material: ' + mat); for (const k of ['position', 'normal', 'color']) for (const v of d[k]) out[k].push(v); for (let i = 0; i < d.position.length; i += 3) { out.kind.push(...kind); out.axle.push(...turn); } }
    return { ...out, triangles: out.position.length / 9 };
  }
}

/** The one material. envMap is set by whoever turns the desktop version on. */
export function vehicleMaterial({ THREE, NIGHT }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.12, roughness: 0.5 }), swap = (s, at, more) => { if (!s.includes(at)) throw new Error('three.js no longer has ' + at); return s.replace(at, more); };
  m.onBeforeCompile = (s) => {
    const turn = (v) => `if ( axle.x > 0.0 ) { float c = cos( live.x ), n = sin( live.x ); vec2 p = ${v}; ${v} = vec2( p.x * c - p.y * n, p.x * n + p.y * c ); }`;
    s.vertexShader = 'attribute vec3 kind;\nattribute vec2 axle;\nattribute vec4 live;\nvarying float vRough;\nvarying vec3 vLamp;\n' + s.vertexShader;
    s.vertexShader = swap(s.vertexShader, '#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${turn('objectNormal.yz')}`);
    s.vertexShader = swap(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>\ntransformed.yz -= axle; ${turn('transformed.yz')} transformed.yz += axle;`);
    s.vertexShader = swap(s.vertexShader, '#include <color_vertex>', `vColor = color * mix( vec3( 1.0 ), instanceColor, kind.x );
      vRough = kind.y;
      vLamp = kind.z < 0.5 ? vec3( 0.0 ) : kind.z < 1.5 ? color * vec3( 1.0, 0.89, 0.6 ) * ${NIGHT ? '2.0' : '0.4'} : kind.z < 2.5 ? vec3( 1.0, 0.008, 0.012 ) * ${NIGHT ? '0.9' : '0.5'} * ( 1.0 + live.w ) : kind.z < 3.5 ? vec3( 1.0, 0.004, 0.012 ) * live.y : vec3( 0.0, 0.06, 1.0 ) * live.z;`);
    s.fragmentShader = 'varying float vRough;\nvarying vec3 vLamp;\n' + s.fragmentShader;
    s.fragmentShader = swap(s.fragmentShader, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vRough;');
    s.fragmentShader = swap(s.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vLamp${NIGHT ? ' + diffuseColor.rgb * vec3( 0.12, 0.13, 0.16 )' : ''};`);
  };
  m.customProgramCacheKey = () => 'i70-vehicle'; return m;
}
/** Up to `count` copies of one shape. live = [wheel turn, red, blue, brake] for each. */
export function vehicleBatch({ THREE, material, data, count, name }) {
  const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['kind', 3], ['axle', 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(data[k], n));
  const live = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); g.setAttribute('live', live);
  const m = new THREE.InstancedMesh(g, material, count); m.name = name; m.frustumCulled = false; for (let i = 0; i < count; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); m.setMatrixAt(0, new THREE.Matrix4()); return m;
}
/** The soft dark patch under a vehicle, drawn once here. */
export function shadowMaterial({ THREE, NIGHT }) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(7px)'; g.fillStyle = `rgba(0,0,0,${NIGHT ? 0.6 : 0.72})`; g.fillRect(13, 13, 38, 102);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
