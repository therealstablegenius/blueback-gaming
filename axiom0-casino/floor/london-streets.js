/**
 * Kansas City Werewolf in London — the street furniture the nine stages need: Covent Garden's market, a Tower Bridge that
 * really lifts, the Tower's walls and gate, and the two ends of the ghost train. Built once with the city (london-landmarks.js).
 * Shapes are simplified and original. Gates are solids that switch between "off" (1 cm) and their real height.
 */
import * as THREE from './three.module.js';
import { labelSprite } from './truth-ave-atlas.js';

const OFF = 0.01;
export function gate(atlas, minX, maxX, minZ, maxZ, h, tag, open = true) { const c = { minX, maxX, minZ, maxZ, maxY: open ? OFF : h, h, tag }; atlas.addCollider(c); return c; }
export const setGate = (c, shut) => { c.maxY = shut ? c.h : OFF; };
const inst = (W, geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach(([x, y, z, sx = 1, sy = 1, sz = 1, ry = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); m.receiveShadow = true; W.add(m); return m; };

/** Moving ripples for the Thames: one small tiling normal map, scrolled. */
export function riverSkin(mat) {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), T = Math.PI * 2 / n;
  const h = (x, y) => Math.sin((x * 3 + y) * T) * 0.5 + Math.sin((x * 2 - y * 5) * T + 1.3) * 0.32 + Math.sin((x * 7 + y * 4) * T + 0.4) * 0.18;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, dx = (h(x + 1, y) - h(x - 1, y)) * 2.2, dy = (h(x, y + 1) - h(x, y - 1)) * 2.2, l = Math.hypot(dx, dy, 1); im.data[i] = (0.5 - dx / l / 2) * 255; im.data[i + 1] = (0.5 - dy / l / 2) * 255; im.data[i + 2] = (0.5 + 0.5 / l) * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); mat.normalMap = t; mat.normalScale = new THREE.Vector2(0.9, 0.9); mat.needsUpdate = true; return t;
}

function market(atlas, M, W, mats) { // Covent Garden: iron-and-glass hall, barrows, strings of lamps
  const h = M(51.5117, -0.1235), iron = new THREE.MeshStandardMaterial({ color: 0x1f3b33, roughness: 0.5, metalness: 0.5 }), wood = new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.85 });
  const stripe = [0xb3121f, 0x1f5f46, 0x23407a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide })), lamp = new THREE.MeshBasicMaterial({ color: 0xffd58a });
  const fruit = [0xd8442b, 0xf0a020, 0x7fae3a, 0xe8d24a, 0x8e3a6e].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: 0.12 }));
  const box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.SphereGeometry(0.5, 8, 6), cx = h.x + 27, cz = h.z + 6, hw = 11, hd = 17;
  // the hall: open sides, so you can run through it
  const posts = []; for (let k = 0; k <= 6; k++) for (const s of [-1, 1]) { const x = cx + s * hw, z = cz - hd + k * hd / 3; posts.push([x, 2.6, z, 0.34, 5.2, 0.34]); atlas.addCollider({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25, maxY: 5.2, tag: 'MARKET' }); }
  inst(W, box, iron, posts); const ribs = []; for (let k = 0; k <= 12; k++) ribs.push([cx, 7.4, cz - hd + k * hd / 6, hw * 2, 0.14, 0.14]); inst(W, box, iron, ribs);
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fc3cf, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) { const roof = new THREE.Group(), pane = new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(hw, 3.6), hd * 2), glass); pane.rotation.x = -Math.PI / 2; roof.add(pane); roof.position.set(cx + s * hw / 2, 7, cz); roof.rotation.z = -s * Math.atan2(3.6, hw); W.add(roof); }
  const sg = labelSprite('COVENT GARDEN MARKET', '#f5d77b', 60, 1.2); sg.position.set(cx - hw, 6.6, cz); W.add(sg);
  // barrows: in the hall and either side of the safe-house lane
  const tops = [], legs = [], awn = [[], [], []], heaps = fruit.map(() => []), bulbs = [], spots = [];
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) spots.push([cx + s * 6, cz - 13 + k * 6.5, Math.PI / 2]);
  for (const [dx, dz] of [[-8.5, 1], [-8.5, 7], [-8.5, 13], [8.5, 1], [8.5, 7], [8.5, 13]]) spots.push([h.x + dx, h.z + dz, Math.PI / 2]);
  spots.forEach(([x, z], i) => { // each barrow: 1.4 m deep (x), 2.6 m long (z), waist high — the wolf can vault it
    tops.push([x, 0.92, z, 1.4, 0.1, 2.6]); for (const a of [-1, 1]) for (const b of [-1, 1]) legs.push([x + a * 0.6, 0.45, z + b * 1.2, 0.09, 0.9, 0.09], [x + a * 0.6, 1.6, z + b * 1.2, 0.06, 1.4, 0.06]);
    awn[i % 3].push([x, 2.32, z, 1.9, 0.07, 3]); for (let q = 0; q < 6; q++) heaps[(i + q) % 5].push([x - 0.35 + (q % 2) * 0.7, 1.05, z - 0.9 + Math.floor(q / 2) * 0.9, 0.55, 0.42, 0.75]); bulbs.push([x, 2.1, z, 0.22, 0.22, 0.22]);
    atlas.addCollider({ minX: x - 0.7, maxX: x + 0.7, minZ: z - 1.3, maxZ: z + 1.3, maxY: 1, tag: 'BARROW' });
  });
  inst(W, box, wood, tops); inst(W, box, wood, legs); awn.forEach((l, i) => l.length && inst(W, box, stripe[i], l)); heaps.forEach((l, i) => l.length && inst(W, ball, fruit[i], l));
  for (let k = 0; k < 9; k++) for (const x of [cx - 4, cx + 4]) bulbs.push([x, 5.6 - Math.sin(k / 8 * Math.PI) * 0.5, cz - hd + k * hd / 4, 0.3, 0.3, 0.3]); inst(W, ball, lamp, bulbs);
  const cob = new THREE.Mesh(new THREE.PlaneGeometry(62, 40), mats.sidewalk); cob.rotation.x = -Math.PI / 2; cob.position.set(h.x + 12, 0.02, h.z + 6); cob.receiveShadow = true; W.add(cob);
  atlas.keepClear.push({ minX: h.x - 16, maxX: cx + hw + 4, minZ: h.z - 14, maxZ: cz + hd + 4 });
}

function bridge(atlas, p, W) { // Tower Bridge: fixed approaches, two leaves hinged at the towers, a tall ship to lift for
  const road = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.8 }), blue = new THREE.MeshStandardMaterial({ color: 0x5b8fc7, roughness: 0.5, metalness: 0.3 }), line = new THREE.MeshBasicMaterial({ color: 0xc9cdd4 });
  const HALF = 52, w = 22, mk = (g, sx, sy, sz, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.set(x, y, z); o.receiveShadow = true; g.add(o); return o; };
  for (const s of [-1, 1]) { mk(W, w, 0.4, 88, road, p.x, 0.12, p.z + s * (HALF + 44)); for (const e of [-1, 1]) mk(W, 0.4, 1.1, 88, blue, p.x + e * w / 2, 0.85, p.z + s * (HALF + 44)); }
  const leaves = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(p.x, 0.32, p.z + s * HALF); mk(g, w, 0.9, HALF, road, 0, -0.45, -s * HALF / 2); for (const e of [-1, 1]) mk(g, 0.4, 1.1, HALF, blue, e * w / 2, 0.55, -s * HALF / 2); for (let k = 0; k < 6; k++) mk(g, 0.3, 0.04, 4, line, 0, 0.03, -s * (4 + k * 8.4)); mk(g, w - 1, 0.6, 1.2, blue, 0, -0.2, -s * (HALF - 0.6)); W.add(g); return { g, s }; });
  // the ship: a two-master with furled sails and lamps
  const ship = new THREE.Group(), hull = new THREE.MeshStandardMaterial({ color: 0x20140e, roughness: 0.7 }), spar = new THREE.MeshStandardMaterial({ color: 0x8a6238, roughness: 0.8 }), sail = new THREE.MeshStandardMaterial({ color: 0xd9d0bb, roughness: 0.95, emissive: 0x3a3a44, emissiveIntensity: 0.4 });
  mk(ship, 34, 4, 8, hull, 0, 1.6, 0); mk(ship, 8, 5, 6, hull, 19, 2.4, 0).rotation.z = 0.35; mk(ship, 10, 2.6, 8, hull, -14, 4.6, 0);
  for (const x of [-7, 8]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 30, 8), spar); m.position.set(x, 17, 0); ship.add(m); for (const y of [13, 20, 26]) { const l = 15 - (y - 13) * 0.45; mk(ship, 0.3, 0.3, l, spar, x, y, 0); mk(ship, 0.9, 0.9, l * 0.92, sail, x, y - 0.6, 0); } }
  for (const [x, y] of [[21, 6], [-18, 7], [8, 32]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffdf9a })); b.position.set(x, y, 0); ship.add(b); }
  ship.visible = false; W.add(ship);
  const bars = [-1, 1].map((s) => gate(atlas, p.x - 11, p.x + 11, p.z + s * (HALF + 1.5) - 0.6, p.z + s * (HALF + 1.5) + 0.6, 6, 'BRIDGE_GATE'));
  const arms = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(p.x - 11, 1, p.z + s * (HALF + 1.5)); for (let k = 0; k < 11; k++) mk(g, 2, 0.24, 0.2, new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffffff : 0xd3202e }), 1 + k * 2, 0, 0); g.rotation.z = 1.45; W.add(g); return g; });
  return { p, lift: 0, up: false, ship, sail: 0,
    tick(dt) {
      this.lift += Math.max(-dt * 0.16, Math.min(dt * 0.16, (this.up ? 1 : 0) - this.lift)); const e = this.lift * this.lift * (3 - 2 * this.lift);
      for (const l of leaves) l.g.rotation.x = l.s * e * 1.32; for (const a of arms) a.rotation.z = 1.45 * (1 - Math.min(1, this.lift * 6));
      const shut = this.up || this.lift > 0.02; for (const b of bars) setGate(b, shut);
      if (this.up && this.lift > 0.55) this.sail = Math.min(1, this.sail + dt / 15); if (!this.up && this.lift <= 0) this.sail = 0;
      ship.visible = this.sail > 0 && this.sail < 1; ship.position.set(p.x - 150 + this.sail * 300, Math.sin(this.sail * 40) * 0.12, p.z);
      return shut;
    } };
}

export function buildStreets(atlas, mats) {
  const M = (a, b) => atlas.latLonToMeters(a, b), W = atlas.worldGroup, stone = new THREE.MeshStandardMaterial({ color: 0x8f8468, roughness: 0.9 }), dark = new THREE.MeshStandardMaterial({ color: 0x5a1016, roughness: 0.6 }), glow = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
  const bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; W.add(o); return o; };
  market(atlas, M, W, mats);
  const br = bridge(atlas, M(51.5057, -0.0754), W);
  // The Tower's curtain wall is solid now; the way in is the west gate.
  const t = M(51.50812, -0.07595), wall = (x0, x1, z0, z1, h = 11) => atlas.addCollider({ minX: t.x + x0, maxX: t.x + x1, minZ: t.z + z0, maxZ: t.z + z1, maxY: h, tag: 'TOWER_WALL', noGrapple: true });
  wall(-64, 64, -64, -60); wall(-64, 64, 60, 64); wall(60, 64, -64, 64); wall(-64, -60, -64, -6); wall(-64, -60, 6, 64); for (const a of [-62, 62]) for (const b of [-62, 62]) wall(a - 7, a + 7, b - 7, b + 7, 16);
  for (const s of [-1, 1]) { bx(4, 11, 56, stone, t.x - 62, 5.5, t.z + s * 34); const c = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 15, 12), stone); c.position.set(t.x - 62, 7.5, t.z + s * 9); W.add(c); } bx(5, 5, 12, stone, t.x - 62, 11, t.z);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), mats.parkGrass); lawn.rotation.x = -Math.PI / 2; lawn.position.set(t.x, 0.045, t.z); W.add(lawn); atlas.keepClear.push({ minX: t.x - 82, maxX: t.x + 72, minZ: t.z - 72, maxZ: t.z + 72 });
  // The ghost train: Aldwych (shut since 1994) and Tower Hill.
  const station = (lat, lon, text) => { const p = M(lat, lon); bx(9, 5, 4, dark, p.x, 2.5, p.z - 3.5); bx(3.4, 3, 0.2, glow, p.x, 1.6, p.z - 1.45); atlas.addCollider({ minX: p.x - 4.5, maxX: p.x + 4.5, minZ: p.z - 5.5, maxZ: p.z - 1.5, maxY: 5, tag: 'STATION' }); atlas.keepClear.push({ x: p.x, z: p.z, r: 15 }); const s = labelSprite(text, '#ffe2a8', 54, 1); s.position.set(p.x, 6.2, p.z - 1.3); W.add(s); return p; };
  const aldwych = station(51.51232, -0.11945, 'ALDWYCH STATION · CLOSED 1994'), towerHill = station(51.50945, -0.0782, 'TOWER HILL STATION');
  // Police roadblock on the Strand, only up while the wolf is on his way east.
  const r = M(51.5112, -0.1040), block = new THREE.Group(); block.position.set(r.x, 0, r.z); const by = new THREE.MeshStandardMaterial({ color: 0xf3f5f7, roughness: 0.4 }), yl = new THREE.MeshStandardMaterial({ color: 0xe6e200, roughness: 0.5, emissive: 0x6a6800, emissiveIntensity: 0.6 }), bl = new THREE.MeshBasicMaterial({ color: 0x2f6bff });
  const gates = [], pc = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); block.add(o); return o; };
  for (const z of [-6.4, 6.4]) { pc(2, 1, 4.6, by, 0, 0.75, z); pc(1.8, 0.7, 2.4, new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.2 }), 0, 1.55, z); for (let k = 0; k < 4; k++) pc(2.04, 0.34, 0.58, k % 2 ? by : yl, 0, 0.8, z - 1.72 + k * 1.15); pc(0.4, 0.18, 1.3, bl, 0, 2, z); gates.push(gate(atlas, r.x - 1.1, r.x + 1.1, r.z + z - 2.4, r.z + z + 2.4, 1.9, 'ROADBLOCK')); }
  pc(0.3, 1, 3.4, yl, 0, 0.6, 1.6); gates.push(gate(atlas, r.x - 0.3, r.x + 0.3, r.z - 0.1, r.z + 3.3, 1.1, 'ROADBLOCK')); block.visible = false; W.add(block);
  return { bridge: br, tower: { x: t.x, z: t.z, gate: { x: t.x - 74, z: t.z }, prize: { x: t.x + 53, z: t.z } }, aldwych, towerHill, roadblock: { x: r.x, z: r.z, show(on) { if (block.visible === on) return; block.visible = on; gates.forEach((g) => setGate(g, on)); } } };
}
