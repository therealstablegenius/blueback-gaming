/** Rolling stock and trackside models for the railroad: original Blueback designs, built from shapes. No real railroad's livery or logo. */
import * as THREE from './three.module.js';
const BLUE = 0x1c4fa0, GOLD = 0xe3a72f, DARK = 0x17191d, STEEL = 0x8b9097, GREY = 0x4a4f57, WHITE = 0xe9ecef, LAMP = 0xfff0c8, RED = 0xff3020, WINDOW = 0xffe2a8;
/** Collects coloured boxes, tubes and extruded profiles into three layers: fixed colours, the car's own paint, and things that glow at night. */
export class Kit {
  constructor() { this.parts = {}; this.trucks = []; }
  add(layer, g, color) { const n = g.index ? g.toNonIndexed() : g, c = new THREE.Color(color), a = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv'); (this.parts[layer] ||= []).push(n); return this; }
  box(layer, color, x0, x1, y0, y1, z0, z1) { const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return this.add(layer, g, color); }
  pair(layer, color, x0, x1, y0, y1, z0, z1) { return this.box(layer, color, x0, x1, y0, y1, z0, z1).box(layer, color, -x1, -x0, y0, y1, z0, z1); }
  /** A tube along x ('x'), y or z. */
  tube(layer, color, axis, r, len, x, y, z, n = 14) { const g = new THREE.CylinderGeometry(r, r, len, n); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return this.add(layer, g, color); }
  /** A cross-section [x, y][] carried from z0 to z1. */
  loft(layer, color, profile, z0, z1) { const s = new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); return this.add(layer, g, color); }
  /** Trucks are separate models, so each one swivels on its own pivot and its axles turn. z: pivot, metres ahead of the car's middle. */
  truck(z, axles, gap = 1.75, r = 0.5) { this.trucks.push({ z, axles, gap, r }); return this; }
  couplers(L) { for (const s of [-1, 1]) this.box('fixed', DARK, -0.13, 0.13, 0.72, 0.98, Math.min(s * (L / 2 - 0.7), s * L / 2), Math.max(s * (L / 2 - 0.7), s * L / 2)).tube('fixed', 0x111317, 'z', 0.04, 0.7, 0.35, 0.62, s * (L / 2 - 0.35), 6); return this; }
  done() {
    const out = {}; for (const [k, list] of Object.entries(this.parts)) { if (!list.length) continue; const n = list.reduce((a, g) => a + g.attributes.position.count, 0), g = new THREE.BufferGeometry(); for (const name of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const p of list) { a.set(p.attributes[name].array, o); o += p.attributes[name].array.length; } g.setAttribute(name, new THREE.BufferAttribute(a, 3)); } out[k] = g; } out.trucks = this.trucks; return out;
  }
}
const hood = (w, y0, y1, c = 0.22) => [[-w, y0], [w, y0], [w, y1 - c], [w - c, y1], [c - w, y1], [-w, y1 - c]];
function diesel() { // six-axle wide-cab road diesel, 22.6 m
  const k = new Kit(), L = 22.6; k.truck(7.1, 3).truck(-7.1, 3).couplers(L);
  k.box('fixed', DARK, -1.5, 1.5, 1.02, 1.4, -10.6, 10.6); k.loft('fixed', 0x25282d, [[-1.35, 0.35], [1.35, 0.35], [1.5, 0.7], [1.5, 1.05], [-1.5, 1.05], [-1.5, 0.7]], -4.1, 3.8); // frame, fuel tank
  k.loft('paint', WHITE, hood(0.95, 1.4, 3.95), -9.9, 4.4); k.loft('paint', WHITE, hood(1.48, 2.9, 4.35, 0.5), -10.3, -6.4); k.loft('paint', WHITE, hood(1.5, 1.4, 4.45, 0.35), 4.4, 7.35); // long hood, flared radiators, cab
  k.loft('paint', WHITE, hood(1.25, 1.4, 2.72, 0.3), 7.35, 9.55); k.loft('paint', GOLD, hood(1.18, 1.4, 2.55, 0.35), 9.55, 9.78); // nose
  k.pair('fixed', GOLD, 1.5, 1.515, 1.06, 1.3, -10.6, 10.6); k.pair('fixed', GOLD, 0.95, 0.962, 2.25, 2.55, -6.3, 4.38); k.pair('fixed', GOLD, 1.5, 1.512, 2.25, 2.55, 4.42, 7.3);
  for (let z = -9.3; z < -6.8; z += 1.15) k.tube('fixed', 0x2f3339, 'y', 0.52, 0.12, 0, 4.4, z, 18); for (let z = -5.7; z < 4; z += 0.95) k.pair('fixed', 0x10131a, 0.95, 0.965, 1.6, 2.15, z, z + 0.82); k.box('fixed', DARK, -0.35, 0.35, 3.95, 4.3, -1.2, 0.4); // fans, doors, stack
  k.pair('fixed', 0x22262c, 1.48, 1.495, 3.0, 3.8, -10.1, -6.6); k.pair('glass', 0x1c2a38, 1.5, 1.515, 3.0, 3.75, 4.85, 5.9); k.pair('glass', 0x1c2a38, 1.5, 1.515, 3.0, 3.75, 6.05, 6.95); k.pair('glass', 0x1c2a38, 0.08, 1.15, 3.05, 3.8, 7.34, 7.37);
  for (const s of [-1, 1]) { for (let z = -10.3; z < 4.3; z += 1.6) k.tube('fixed', WHITE, 'y', 0.022, 1.05, s * 1.46, 1.92, z, 6); k.tube('fixed', WHITE, 'z', 0.022, 14.4, s * 1.46, 2.44, -3.1, 6); for (const z of [-10.75, 10.0]) for (let y = 0.5; y < 1.5; y += 0.3) k.box('fixed', WHITE, Math.min(s * 1.1, s * 1.5), Math.max(s * 1.1, s * 1.5), y, y + 0.04, z, z + 0.3); }
  for (const x of [-0.17, 0.17]) k.tube('glow', LAMP, 'z', 0.12, 0.06, x, 4.12, 7.4, 12); for (const x of [-1.05, 1.05]) k.tube('glow', LAMP, 'z', 0.11, 0.06, x, 1.52, 10.62, 12); k.pair('glow', RED, 0.5, 0.65, 3.3, 3.45, -10.33, -10.31);
  k.box('fixed', 0x1b1e22, -1.35, 1.35, 0.18, 0.95, 10.45, 10.8); k.box('fixed', GREY, 0.3, 0.9, 4.45, 4.62, 5.2, 5.75); return k.done(); // plow, horn cluster
}
function express() { // streamlined passenger diesel, 21.2 m
  const k = new Kit(), L = 21.2; k.truck(6.5, 2, 2.7).truck(-6.5, 2, 2.7).couplers(L); k.box('fixed', 0x24272c, -1.25, 1.25, 0.45, 1.1, -3.6, 3.6);
  k.loft('paint', WHITE, hood(1.5, 0.95, 4.3, 0.5), -10.3, 7.3);
  const ring = [[-1.5, 0.95], [1.5, 0.95], [1.5, 3.8], [1.0, 4.3], [-1.0, 4.3], [-1.5, 3.8]], tip = [[-1.1, 0.95], [1.1, 0.95], [1.1, 2.1], [0.85, 2.35], [-0.85, 2.35], [-1.1, 2.1]], pos = []; // raked nose
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, a = [...ring[i], 7.3], b = [...ring[j], 7.3], c = [...tip[j], 10.2], d = [...tip[i], 10.2]; pos.push(...a, ...b, ...c, ...a, ...c, ...d); } for (let i = 1; i < 5; i++) pos.push(...tip[0], 10.2, ...tip[i], 10.2, ...tip[i + 1], 10.2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.add('paint', g, WHITE);
  const w = new THREE.BufferGeometry(), at = (x, t) => [x * (1 - 0.18 * t), 4.3 - 1.95 * t + 0.02, 7.3 + 2.9 * t + 0.03]; w.setAttribute('position', new THREE.Float32BufferAttribute([...at(-0.98, 0.12), ...at(-1.0, 0.55), ...at(1.0, 0.55), ...at(-0.98, 0.12), ...at(1.0, 0.55), ...at(0.98, 0.12)], 3)); w.computeVertexNormals(); k.add('glass', w, 0x16222e);
  k.pair('fixed', GOLD, 1.5, 1.512, 1.55, 1.85, -10.3, 7.3); k.pair('fixed', BLUE, 1.5, 1.51, 0.95, 1.5, -10.3, 7.3); k.pair('glass', 0x16222e, 1.5, 1.514, 2.85, 3.6, 5.5, 7.0); k.pair('fixed', 0x22262c, 1.5, 1.512, 2.4, 3.7, -8.8, -3.2); for (const z of [-7.5, -5.4, -1]) k.tube('fixed', 0x2f3339, 'y', 0.6, 0.12, 0, 4.33, z, 18);
  for (const x of [-0.75, -0.45, 0.45, 0.75]) k.tube('glow', LAMP, 'z', 0.11, 0.06, x, 1.85, 10.22, 12); k.pair('glow', RED, 1.1, 1.3, 1.9, 2.05, -10.33, -10.31); k.box('fixed', 0x1b1e22, -1.2, 1.2, 0.2, 0.9, 10.0, 10.4); return k.done();
}
function coach() {
  const k = new Kit(), L = 26; k.truck(9, 2, 2.6, 0.46).truck(-9, 2, 2.6, 0.46).couplers(L); k.box('fixed', 0x24272c, -1.2, 1.2, 0.5, 1.05, -5.5, 5.5); k.loft('paint', WHITE, hood(1.5, 1.0, 4.2, 0.45), -12.75, 12.75);
  k.pair('fixed', BLUE, 1.5, 1.51, 1.0, 1.55, -12.75, 12.75); k.pair('fixed', GOLD, 1.5, 1.512, 1.6, 1.8, -12.75, 12.75); k.pair('fixed', 0x20242b, 1.5, 1.508, 2.25, 3.3, -11.1, 11.1);
  for (let z = -10.9; z < 10.4; z += 1.55) k.pair('glow', WINDOW, 1.5, 1.514, 2.38, 3.16, z, z + 1.2); for (const z of [-12.1, 11.3]) { k.pair('fixed', GREY, 1.5, 1.514, 1.05, 3.4, z, z + 0.85); k.pair('glow', WINDOW, 1.5, 1.518, 2.4, 3.1, z + 0.22, z + 0.63); }
  for (const z of [-8, 0, 8]) k.box('fixed', 0xb9bdc2, -0.8, 0.8, 4.2, 4.38, z - 1.2, z + 1.2); for (const s of [-1, 1]) k.box('fixed', DARK, -0.55, 0.55, 1.05, 3.3, Math.min(s * 12.75, s * 12.98), Math.max(s * 12.75, s * 12.98)); k.pair('glow', RED, 1.1, 1.25, 3.5, 3.62, -12.78, -12.76); return k.done();
}

function p42() { // GE P42DC long-distance passenger diesel, 21.2 m — the Grand's power: same streamlining family as the Charger, GE nose and roofline
  const k = new Kit(), L = 21.2; k.truck(6.5, 2, 2.7).truck(-6.5, 2, 2.7).couplers(L); k.box('fixed', 0x24272c, -1.25, 1.25, 0.45, 1.1, -3.6, 3.6);
  k.loft('paint', WHITE, hood(1.5, 0.95, 4.25, 0.5), -10.3, 6.9);
  const ring = [[-1.5, 0.95], [1.5, 0.95], [1.5, 3.75], [1.0, 4.25], [-1.0, 4.25], [-1.5, 3.75]], tip = [[-1.05, 0.95], [1.05, 0.95], [1.05, 2.0], [0.8, 2.25], [-0.8, 2.25], [-1.05, 2.0]], pos = [];
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, a = [...ring[i], 6.9], b = [...ring[j], 6.9], c = [...tip[j], 10.2], d = [...tip[i], 10.2]; pos.push(...a, ...b, ...c, ...a, ...c, ...d); } for (let i = 1; i < 5; i++) pos.push(...tip[0], 10.2, ...tip[i], 10.2, ...tip[i + 1], 10.2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.add('paint', g, WHITE);
  const w = new THREE.BufferGeometry(), at = (x, t) => [x * (1 - 0.18 * t), 4.25 - 1.9 * t + 0.02, 6.9 + 3.3 * t + 0.03]; w.setAttribute('position', new THREE.Float32BufferAttribute([...at(-0.98, 0.12), ...at(-1.0, 0.55), ...at(1.0, 0.55), ...at(-0.98, 0.12), ...at(1.0, 0.55), ...at(0.98, 0.12)], 3)); w.computeVertexNormals(); k.add('glass', w, 0x16222e);
  k.pair('fixed', GOLD, 1.5, 1.512, 1.55, 1.85, -10.3, 6.9); k.pair('fixed', BLUE, 1.5, 1.51, 0.95, 1.5, -10.3, 6.9); k.pair('glass', 0x16222e, 1.5, 1.514, 2.85, 3.6, 5.2, 6.7); k.pair('fixed', 0x22262c, 1.5, 1.512, 2.4, 3.7, -8.8, -3.2); for (const z of [-7.5, -5.4, -1]) k.tube('fixed', 0x2f3339, 'y', 0.6, 0.12, 0, 4.28, z, 18);
  for (const x of [-0.75, -0.45, 0.45, 0.75]) k.tube('glow', LAMP, 'z', 0.11, 0.06, x, 1.85, 10.22, 12); k.pair('glow', RED, 1.1, 1.3, 1.9, 2.05, -10.33, -10.31); k.box('fixed', 0x1b1e22, -1.2, 1.2, 0.2, 0.9, 10.0, 10.4); return k.done();
}
function cafe() { // cafe car exterior: coach shell, serving-counter windows and a gold cafe band
  const k = new Kit(), L = 26; k.truck(9, 2, 2.6, 0.46).truck(-9, 2, 2.6, 0.46).couplers(L); k.box('fixed', 0x24272c, -1.2, 1.2, 0.5, 1.05, -5.5, 5.5); k.loft('paint', WHITE, hood(1.5, 1.0, 4.2, 0.45), -12.75, 12.75);
  k.pair('fixed', BLUE, 1.5, 1.51, 1.0, 1.55, -12.75, 12.75); k.pair('fixed', GOLD, 1.5, 1.512, 1.6, 1.8, -12.75, 12.75); k.pair('fixed', 0x20242b, 1.5, 1.508, 2.25, 3.3, -11.1, 11.1);
  for (let z = -10.9; z < 10.4; z += 1.55) k.pair('glow', WINDOW, 1.5, 1.514, 2.38, 3.16, z, z + 1.2); for (const z of [-12.1, 11.3]) { k.pair('fixed', GREY, 1.5, 1.514, 1.05, 3.4, z, z + 0.85); k.pair('glow', WINDOW, 1.5, 1.518, 2.4, 3.1, z + 0.22, z + 0.63); }
  k.pair('fixed', GOLD, 1.5, 1.516, 3.32, 3.52, -6, 6); for (const z of [-8, 0, 8]) k.box('fixed', 0xb9bdc2, -0.8, 0.8, 4.2, 4.38, z - 1.2, z + 1.2); for (const s of [-1, 1]) k.box('fixed', DARK, -0.55, 0.55, 1.05, 3.3, Math.min(s * 12.75, s * 12.98), Math.max(s * 12.75, s * 12.98)); k.pair('glow', RED, 1.1, 1.25, 3.5, 3.62, -12.78, -12.76); return k.done();
}
function party() { // party car exterior: panoramic glass band under the roof, so the room reads as one lit space at night
  const k = new Kit(), L = 26; k.truck(9, 2, 2.6, 0.46).truck(-9, 2, 2.6, 0.46).couplers(L); k.box('fixed', 0x24272c, -1.2, 1.2, 0.5, 1.05, -5.5, 5.5); k.loft('paint', WHITE, hood(1.5, 1.0, 4.2, 0.45), -12.75, 12.75);
  k.pair('fixed', BLUE, 1.5, 1.51, 1.0, 1.55, -12.75, 12.75); k.pair('fixed', GOLD, 1.5, 1.512, 1.6, 1.8, -12.75, 12.75); k.pair('glass', 0x9fc3d8, 1.5, 1.512, 2.3, 3.55, -11.4, 11.4);
  for (let z = -11.2; z < 11.2; z += 2.8) k.pair('fixed', 0x20242b, 1.5, 1.514, 2.3, 3.55, z, z + 0.18); for (const z of [-12.1, 11.3]) { k.pair('fixed', GREY, 1.5, 1.514, 1.05, 3.4, z, z + 0.85); k.pair('glow', WINDOW, 1.5, 1.518, 2.4, 3.1, z + 0.22, z + 0.63); }
  for (const z of [-8, 0, 8]) k.box('fixed', 0xb9bdc2, -0.8, 0.8, 4.2, 4.38, z - 1.2, z + 1.2); for (const s of [-1, 1]) k.box('fixed', DARK, -0.55, 0.55, 1.05, 3.3, Math.min(s * 12.75, s * 12.98), Math.max(s * 12.75, s * 12.98)); k.pair('glow', RED, 1.1, 1.25, 3.5, 3.62, -12.78, -12.76); return k.done();
}
function streetcar() { // CAF Urbos 3 style: three-section low-floor car, silver-white with blue accents, big glass, doors down both sides
  const k = new Kit(), L = 29; k.truck(9.5, 4, 1.6, 0.35).truck(-9.5, 4, 1.6, 0.35).couplers(L); k.box('fixed', 0x24272c, -1.25, 1.25, 0.3, 0.75, -13.5, 13.5);
  k.loft('paint', WHITE, hood(1.45, 0.75, 3.6, 0.55), -14.2, 14.2);
  k.pair('fixed', BLUE, 1.45, 1.46, 0.78, 1.3, -14.2, 14.2); k.pair('fixed', GOLD, 1.45, 1.462, 1.34, 1.5, -14.2, 14.2); k.pair('glass', 0x16222e, 1.45, 1.462, 1.95, 3.05, -13.6, 13.6);
  for (let z = -13.4; z < 13.4; z += 2.65) k.pair('fixed', 0xd6dade, 1.45, 1.464, 1.95, 3.05, z, z + 0.16); for (const z of [-9.5, -3.2, 3.2, 9.5]) k.pair('fixed', 0xb9bdc2, 1.45, 1.466, 0.8, 3.1, z - 0.65, z + 0.65);
  for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(), pos = [s * 1.3, 1.0, s * 14.2, s * 1.3, 3.3, s * 14.2, s * 0.7, 3.45, s * 14.45, s * 1.3, 1.0, s * 14.2, s * 0.7, 3.45, s * 14.45, s * 0.55, 1.1, s * 14.45]; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.add('glass', g, 0x16222e); k.box('fixed', 0x1b1e22, -1.1, 1.1, 0.25, 0.8, Math.min(s * 14.2, s * 14.5), Math.max(s * 14.2, s * 14.5)); }
  for (const x of [-0.6, 0.6]) k.tube('glow', LAMP, 'z', 0.1, 0.06, x, 1.6, 14.52, 12); k.pair('glow', RED, 1.0, 1.2, 1.7, 1.85, -14.52, -14.5); k.box('fixed', 0xb9bdc2, -0.7, 0.7, 3.6, 3.72, -2, 2); return k.done();
}
function well() { // container car: two 40-foot boxes, one over the other
  const k = new Kit(), L = 21.5; k.truck(8.6, 2, 1.8, 0.46).truck(-8.6, 2, 1.8, 0.46).couplers(L); k.pair('fixed', GOLD, 1.28, 1.46, 0.5, 1.5, -7, 7).box('fixed', 0x3a3e45, -1.28, 1.28, 0.42, 0.55, -7, 7); for (const s of [-1, 1]) k.box('fixed', GOLD, -1.4, 1.4, 1.1, 1.5, Math.min(s * 7, s * 10.1), Math.max(s * 7, s * 10.1));
  const crate = (layer, color, y) => { k.box(layer, color, -1.22, 1.22, y, y + 2.59, -6.1, 6.1); for (let z = -5.95; z < 6; z += 0.42) k.pair(layer, color, 1.22, 1.245, y + 0.15, y + 2.45, z, z + 0.2); for (const x of [-0.6, 0, 0.6]) k.box('fixed', STEEL, x - 0.02, x + 0.02, y + 0.1, y + 2.5, -6.13, -6.1); }; crate('paint', WHITE, 0.58); crate('fixed', BLUE, 3.19); return k.done();
}
function boxcar() {
  const k = new Kit(), L = 17.4; k.truck(6.1, 2, 1.8, 0.46).truck(-6.1, 2, 1.8, 0.46).couplers(L); k.box('fixed', DARK, -1.3, 1.3, 0.85, 1.1, -8.2, 8.2); k.loft('paint', WHITE, [[-1.5, 1.05], [1.5, 1.05], [1.5, 4.25], [0, 4.5], [-1.5, 4.25]], -8.2, 8.2);
  for (let z = -8; z < 8; z += 0.62) if (Math.abs(z + 0.06) > 1.75) k.pair('paint', WHITE, 1.5, 1.54, 1.15, 4.15, z, z + 0.12); k.pair('paint', 0xc8c8c8, 1.5, 1.56, 1.2, 4.1, -1.55, 1.55); for (const z of [-0.9, 0.9]) k.pair('fixed', STEEL, 1.56, 1.59, 1.3, 4.0, z - 0.03, z + 0.03); k.pair('fixed', WHITE, 1.54, 1.55, 2.9, 3.5, 3.2, 6.4);
  for (const s of [-1, 1]) for (let y = 1.3; y < 4; y += 0.42) k.box('fixed', STEEL, -1.45, -0.95, y, y + 0.03, s * 8.24 - 0.02, s * 8.24 + 0.02); return k.done();
}
function hopper() {
  const k = new Kit(), L = 17.4; k.truck(6.3, 2, 1.8, 0.46).truck(-6.3, 2, 1.8, 0.46).couplers(L); k.box('fixed', DARK, -0.25, 0.25, 0.85, 1.15, -8.2, 8.2); k.loft('paint', WHITE, [[-1.1, 1.75], [1.1, 1.75], [1.5, 2.3], [1.5, 3.9], [1.05, 4.4], [-1.05, 4.4], [-1.5, 3.9], [-1.5, 2.3]], -7.3, 7.3);
  for (let z = -7; z < 7.1; z += 1.16) k.pair('paint', WHITE, 1.5, 1.55, 2.35, 3.85, z - 0.05, z + 0.05); for (const z of [-3.6, 0, 3.6]) k.box('paint', WHITE, -0.95, 0.95, 1.0, 1.8, z - 0.9, z + 0.9).box('fixed', GREY, -0.5, 0.5, 0.55, 1.0, z - 0.4, z + 0.4); k.box('fixed', GREY, -0.3, 0.3, 4.4, 4.52, -7, 7); for (const s of [-1, 1]) k.box('fixed', 0x6c7077, -1.3, 1.3, 1.1, 1.22, Math.min(s * 7.2, s * 8.3), Math.max(s * 7.2, s * 8.3)).pair('fixed', 0x6c7077, 1.1, 1.2, 1.2, 3.9, s * 8.0 - 0.06, s * 8.0 + 0.06); return k.done();
}
function tankcar() {
  const k = new Kit(), L = 17.4; k.truck(6.2, 2, 1.8, 0.46).truck(-6.2, 2, 1.8, 0.46).couplers(L); k.box('fixed', DARK, -0.4, 0.4, 0.85, 1.2, -8.3, 8.3).tube('paint', WHITE, 'z', 1.48, 14.6, 0, 2.66, 0, 28); for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(1.48, 24, 12); g.scale(1, 1, 0.42); g.translate(0, 2.66, s * 7.3); k.add('paint', g, WHITE); k.box('fixed', DARK, -1.1, 1.1, 1.05, 1.6, s * 6.2 - 0.3, s * 6.2 + 0.3); }
  k.tube('fixed', GREY, 'y', 0.48, 0.5, 0, 4.25, 0, 18).box('fixed', STEEL, -0.9, 0.9, 4.1, 4.15, -1.3, 1.3); for (const x of [-0.9, 0.9]) k.tube('fixed', STEEL, 'z', 0.025, 2.6, x, 4.95, 0, 6); for (const z of [-4.5, 4.5]) k.tube('fixed', 0x2a2d33, 'z', 1.495, 0.12, 0, 2.66, z, 28); return k.done();
}
/** A truck's side frames and bolster; the axles are drawn apart from it so they can turn. */
function truckFrame({ axles, gap, r }) { const k = new Kit(), half = (axles - 1) / 2 * gap; k.pair('fixed', DARK, 0.86, 1.12, 0.42, 0.86, -half - 0.65, half + 0.65).box('fixed', DARK, -0.86, 0.86, 0.5, 0.8, -0.25, 0.25).pair('fixed', 0x3a3e45, 1.0, 1.16, 0.5, 0.84, -0.28, 0.28); for (let i = 0; i < axles; i++) k.pair('fixed', 0x33373d, 1.0, 1.2, r - 0.16, r + 0.18, i * gap - half - 0.17, i * gap - half + 0.17); return k.done().fixed; }
/** One axle, centred on itself. The three marks on each wheel are what the eye follows when it turns. */
function wheelset(r) { const k = new Kit(); k.tube('steel', 0x2b2e33, 'x', 0.09, 1.9, 0, 0, 0, 8); for (const s of [-1, 1]) { k.tube('steel', 0xb9bec4, 'x', r, 0.13, s * 0.76, 0, 0, 24).tube('steel', 0x4b4038, 'x', r * 0.86, 0.02, s * 0.835, 0, 0, 24); for (let i = 0; i < 3; i++) { const a = i * 2.094, y = Math.cos(a) * r * 0.5, z = Math.sin(a) * r * 0.5; k.box('steel', 0x14161a, s * 0.85 - 0.01, s * 0.85 + 0.01, y - 0.07, y + 0.07, z - 0.07, z + 0.07); } } return k.done().steel; }
const MAKE = { diesel, express, p42, streetcar, coach, cafe, party, well, boxcar, hopper, tankcar };
const roomLight = { value: 0.2 }; let mats = null, lit = false; // lit: the scene has a sky to reflect. Bare metal without one renders black.
function materials() {
  if (mats) return mats; const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  mats = { fixed: std({ roughness: 0.6, metalness: 0.25 }), paint: std({ roughness: 0.45, metalness: 0.1 }), steel: std({ roughness: 0.2, metalness: lit ? 0.95 : 0.35 }), glass: std({ roughness: 0.12, metalness: 0.5 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), room: std({ roughness: 0.75, metalness: 0.02 }), clear: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }) }; mats.room.onBeforeCompile = (s) => { s.uniforms.uRoom = roomLight; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uRoom;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.0, 0.9, 0.74 ) * uRoom;'); }; return mats;
}
/** Everything on rails that is in view, in a few draws. begin(), then for each car put(kind, matrix, color) and its trucks, then end(). */
export class RollingStock {
  constructor(parent, { max = 90, shadows = true, reflect = false } = {}) { this.group = new THREE.Group(); this.group.name = 'railroad rolling stock'; parent.add(this.group); this.max = max; this.shadows = shadows; this.sets = new Map(); this.c = new THREE.Color(); this.R = new THREE.Matrix4(); lit = reflect; }
  set(key, max, layers) {
    let e = this.sets.get(key); if (e) return e; const M = materials(), made = layers(); e = { n: 0, max, trucks: made.trucks, meshes: Object.entries(made).filter(([k]) => k !== 'trucks').map(([layer, g]) => { const m = new THREE.InstancedMesh(g, M[layer], max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = this.shadows && !['glow', 'room', 'clear'].includes(layer); if (layer === 'clear') m.renderOrder = 2; m.receiveShadow = this.shadows; m.userData.layer = layer; m.count = 0; if (layer === 'paint') m.setColorAt(0, this.c.set(WHITE)); this.group.add(m); return m; }) }; this.sets.set(key, e); return e;
  }
  begin() { for (const e of this.sets.values()) e.n = 0; }
  add(e, matrix, color) { if (e.n >= e.max) return; const i = e.n++; for (const m of e.meshes) { m.setMatrixAt(i, matrix); if (m.userData.layer === 'paint') m.setColorAt(i, this.c.set(color)); } }
  trucks(kind) { return this.set(kind, this.max, MAKE[kind]).trucks; }
  put(kind, matrix, color) { this.add(this.set(kind, this.max, MAKE[kind]), matrix, color); }
  /** matrix: where the pivot is and which way the rail runs there. rolled: metres this car has travelled. */
  putTruck(t, matrix, rolled, flip) {
    this.add(this.set(`truck ${t.axles} ${t.gap} ${t.r}`, this.max * 2, () => ({ fixed: truckFrame(t) })), matrix); const axle = this.set('axle ' + t.r, this.max * 5, () => ({ steel: wheelset(t.r) })), turn = rolled / t.r % (Math.PI * 2) * flip;
    for (let i = 0; i < t.axles; i++) { this.R.makeRotationX(turn).setPosition(0, t.r, (i - (t.axles - 1) / 2) * t.gap).premultiply(matrix); this.add(axle, this.R); }
  }
  end() { for (const e of this.sets.values()) for (const m of e.meshes) { m.count = e.n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  dusk(v) { roomLight.value = 0.16 + v * 0.45; materials().glow.color.setScalar(0.45 + 0.75 * v); }
}
/** Exhaust and brake sparks: one cloud of points each, old ones reused. */
export class Puffs {
  constructor(parent, max, { size, color, glow = false, rise = 0, fall = 0, grow = 0 }) {
    Object.assign(this, { max, rise, fall, i: 0, life: new Float32Array(max), age: new Float32Array(max).fill(9), v: new Float32Array(max * 3), due: 0 }); const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 2, 32, 32, 31); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64);
    this.pos = new THREE.BufferAttribute(new Float32Array(max * 3), 3); this.look = new THREE.BufferAttribute(new Float32Array(max * 2), 2); const q = new THREE.BufferGeometry(); q.setAttribute('position', this.pos); q.setAttribute('look', this.look); this.grow = grow; this.size = size; // look: opacity, size
    const m = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), color, size: 1, transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !glow });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 look; varying float vSee;\nvoid main() { vSee = look.x;').replace('gl_PointSize = size;', 'gl_PointSize = size * look.y;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vSee;\nvoid main() {').replace('#include <map_particle_fragment>', '#include <map_particle_fragment>\n diffuseColor.a *= vSee;'); };
    this.mesh = new THREE.Points(q, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; parent.add(this.mesh); this.origin = new THREE.Vector3();
  }
  /** rate: puffs a second. place(): [x, y, z, vx, vy, vz] for a new one. */
  update(dt, rate, strength, life, place) {
    const P = this.pos.array, V = this.v, O = this.origin; this.due = Math.min(20, this.due + rate * dt);
    while (this.due >= 1) { this.due--; const i = this.i++ % this.max, q = place(); if (Math.hypot(q[0] - O.x, q[2] - O.z) > 1500) { for (let j = 0; j < this.max; j++) this.age[j] = 9; O.set(q[0], q[1], q[2]); this.mesh.position.copy(O); } P[i * 3] = q[0] - O.x; P[i * 3 + 1] = q[1] - O.y; P[i * 3 + 2] = q[2] - O.z; V.set(q.slice(3), i * 3); this.age[i] = 0; this.life[i] = life * (0.7 + Math.random() * 0.6); this.look.array[i * 2] = strength; this.look.array[i * 2 + 1] = strength; }
    for (let i = 0; i < this.max; i++) { const a = this.age[i] += dt, u = a / (this.life[i] || 1); if (u >= 1) { this.look.array[i * 2] = 0; continue; } V[i * 3 + 1] += (this.rise - this.fall) * dt; const slow = Math.exp(-dt * (this.rise ? 0.9 : 0.2)); V[i * 3] *= slow; V[i * 3 + 2] *= slow; for (let k = 0; k < 3; k++) P[i * 3 + k] += V[i * 3 + k] * dt; this.look.array[i * 2] *= Math.exp(-dt * 2 / this.life[i]); if (u > 0.85) this.look.array[i * 2] *= 0.8; this.look.array[i * 2 + 1] = this.size + this.grow * a; }
    this.pos.needsUpdate = this.look.needsUpdate = true;
  }
}
const basic = (color) => new THREE.MeshBasicMaterial({ color }), solid = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o }), part = (g, m, x, y, z) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); return q; };
let S = null; const shared = () => S || (S = { mast: solid(0x9aa0a6, { metalness: 0.5 }), black: solid(0x101215), white: solid(0xf2f2ee), red: solid(0xc22a22), panel: solid(0x2a2c2f), slab: solid(0xa9a59b), edge: solid(0xe8c33a), pole: new THREE.CylinderGeometry(0.07, 0.09, 1, 10), lamp: new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16).rotateX(Math.PI / 2), plate: new THREE.BoxGeometry(1, 1, 1) });
/** A three-lamp signal mast. Faces the train: local +z is the way the train is going. */
export function signalMast() { const s = shared(), g = new THREE.Group(), pole = part(s.pole, s.mast, 0, 2.6, 0); pole.scale.y = 5.2; const back = part(s.plate, s.black, 0, 5.2, 0); back.scale.set(0.62, 1.6, 0.08); g.add(pole, back); const colors = [0xff2a1c, 0xffb31a, 0x2bff7a], lamps = colors.map((c, i) => part(s.lamp, basic(0x1a1a1a), 0, 4.7 + i * 0.5, -0.08)); g.add(...lamps); g.userData.aspect = (a) => lamps.forEach((l, i) => l.material.color.setHex(i === a ? colors[i] : 0x1c1c1c)); g.userData.own = lamps.map((l) => l.material); return g; }
/** A grade crossing: road panels, crossbucks, and lights or gates when the real crossing has them. Local z runs along the track. */
export function crossingSet(device, width) {
  const s = shared(), g = new THREE.Group(), slab = part(s.plate, s.panel, 0, -0.1, 0); slab.scale.set(width + 3.4, 0.16, 7.5); g.add(slab); const lamps = [], arms = [];
  for (const side of [-1, 1]) { const q = new THREE.Group(); q.position.set(side * (width / 2 + 2.9), 0, side * 4.6); q.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2; const pole = part(s.pole, s.mast, 0, 1.9, 0); pole.scale.y = 3.8; q.add(pole); for (const a of [-0.8, 0.8]) { const b = part(s.plate, s.white, 0, 3.4, 0.1); b.scale.set(1.3, 0.2, 0.04); b.rotation.z = a; q.add(b); }
    if (device) for (const x of [-0.38, 0.38]) { const l = part(s.lamp, basic(0x2a0806), x, 2.55, 0.12); lamps.push(l); q.add(l); }
    if (device === 2) { const arm = new THREE.Group(); arm.position.set(0.25, 1.1, 0.2); for (let i = 0; i < 6; i++) { const b = part(s.plate, i % 2 ? s.white : s.red, 0.5 + i * 0.85, 0, 0); b.scale.set(0.85, 0.11, 0.05); arm.add(b); } arm.rotation.z = Math.PI / 2 - 0.06; arms.push(arm); q.add(arm); } g.add(q); }
  let down = 0; g.userData.run = (on, t, dt) => { const flash = on && Math.floor(t * 2) % 2; lamps.forEach((l, i) => l.material.color.setHex(on && (i % 2 === flash) ? 0xff2415 : 0x2a0806)); down += Math.max(-dt / 6, Math.min(dt / 6, (on ? 1 : 0) - down)); for (const a of arms) a.rotation.z = (Math.PI / 2 - 0.06) * (1 - down); }; g.userData.own = lamps.map((l) => l.material); return g;
}
/** A switch: points that move and a stand whose target turns. Local +z is the way the train arrives. */
export function switchStand() {
  const s = shared(), g = new THREE.Group(), points = new THREE.Group(), steel = solid(0xb4bac0, { metalness: 0.4, roughness: 0.3 }); for (const x of [-0.69, 0.69]) { const b = part(s.plate, steel, x, -0.07, 2.6); b.scale.set(0.05, 0.13, 5.2); points.add(b); } points.position.z = -6; const rod = part(s.plate, s.mast, 1.3, -0.12, -6); rod.scale.set(3.4, 0.06, 0.1);
  const stand = new THREE.Group(), pole = part(s.pole, s.mast, 0, 0.9, 0), disc = part(s.plate, solid(0xffffff), 0, 1.75, 0), lamp = part(s.plate, basic(0xffffff), 0, 1.3, 0); pole.scale.y = 1.8; disc.scale.set(0.62, 0.62, 0.05); lamp.scale.set(0.2, 0.2, 0.2); stand.position.set(3, -0.2, -6); stand.add(pole, disc, lamp); g.add(points, rod, stand); let now = 0;
  g.userData.own = [steel, disc.material, lamp.material]; g.userData.set = (turn, dt) => { const want = Math.abs(turn) < 0.09 ? 0 : Math.sign(turn), c = want ? 0xf2b01e : 0x22b35a; disc.material.color.setHex(c); lamp.material.color.setHex(c); now += (want - now) * Math.min(1, dt * 6); points.rotation.y = -now * 0.022; stand.rotation.y = now * Math.PI / 2; }; return g;
}
export function nameBoard(text) { const c = document.createElement('canvas'); c.width = 512; c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#0d2a5c'; g.fillRect(0, 0, 512, 80); g.fillStyle = '#fff'; g.font = '650 38px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 42, 490); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.1), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); m.userData.own = [m.material, t, m.geometry]; return m; }
/** A station departures board: the station's name over the trains that stop there. Lines come from the caller
 * (trainsServing in kc-rail-core.js); the board prints no times, because the railroad runs no timetable. */
export function departuresBoard(title, lines) { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#10131c'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#e3a72f'; g.fillRect(0, 0, 1024, 10); g.fillRect(0, 502, 1024, 10); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#f5b942'; g.font = '650 54px system-ui, sans-serif'; g.fillText(title, 48, 74, 928); g.fillStyle = '#8fa3bd'; g.font = '600 30px system-ui, sans-serif'; g.fillText('DEPARTURES \u00b7 TRAINS THAT STOP HERE', 48, 138, 928); g.font = '600 40px system-ui, sans-serif'; lines.forEach((line, i) => { g.fillStyle = i % 2 ? '#dfe6ef' : '#ffffff'; g.fillText(line, 48, 224 + i * 76, 928); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); m.userData.own = [m.material, t, m.geometry]; return m; }
export function platformPiece() { const s = shared(), g = new THREE.Group(), slab = part(s.plate, s.slab, 0, -0.35, 0), edge = part(s.plate, s.edge, -1.75, 0.206, 0); slab.scale.set(3.8, 1.1, 10.2); edge.scale.set(0.3, 0.02, 10.2); const pole = part(s.pole, s.mast, 0.9, 1.9, 0), roof = part(s.plate, s.panel, 0.3, 3.7, 0); pole.scale.y = 3.5; roof.scale.set(3, 0.14, 10.2); g.add(slab, edge, pole, roof); return g; }
/** The engineer's side of a cab, drawn around the camera. */
export function cabFrame() {
  const g = new THREE.Group(), dark = solid(0x1d2024), desk = solid(0x2c3036), bar = (x, y, z, sx, sy, sz, m = dark, rz = 0) => { const q = part(shared().plate, m, x, y, z); q.scale.set(sx, sy, sz); q.rotation.z = rz; g.add(q); };
  bar(0, -0.62, -0.95, 2.6, 0.12, 0.5, desk); bar(0, -0.9, -0.8, 2.6, 0.5, 0.2, desk); bar(0, 0.62, -1.15, 2.8, 0.12, 0.12); bar(0.62, 0, -1.15, 0.1, 1.3, 0.1); bar(-1.02, 0, -1.1, 0.12, 1.4, 0.12); bar(1.05, 0, -0.9, 0.12, 1.4, 0.12); bar(-0.35, -0.48, -0.95, 0.05, 0.22, 0.05, solid(0xc9962e)); bar(0.3, -0.48, -0.95, 0.05, 0.22, 0.05, solid(0xb03028)); return g;
}
/** For the train-assets repo, which exports these as .glb files. */
export { MAKE as CAR_MODELS, truckFrame, wheelset };
