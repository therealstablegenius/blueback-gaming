/**
 * OZARK DEEP · Missouri wildlife. Every animal here lives in Missouri.
 *  In the lake: largemouth & smallmouth bass, bluegill, black crappie (around the drowned buildings), walleye,
 *  channel & flathead catfish, paddlefish (Missouri's state aquatic animal), longnose gar, lake sturgeon,
 *  common snapping turtles, red-eared sliders, Ozark hellbenders, crayfish and freshwater mussels.
 *  In the cave: Ozark cavefish and grotto salamanders (the small, real ones — the monsters are something else).
 *  On the shore: white-tailed deer, wild turkeys, a great blue heron and a bald eagle overhead.
 * Fish school, wander their own depths, and scatter when you swim at them.
 */
import * as THREE from './three.module.js';
import { bottomY } from './dive-world.js';

/** [id, name, length m, back colour, belly colour, depth range m (positive down), count, body depth ratio, habit] */
export const SPECIES = Object.freeze([
  ['bluegill', 'Bluegill', 0.18, 0x3f5a3a, 0xe08a3a, [2, 12], 24, 0.55, 'school'],
  ['largemouth', 'Largemouth bass', 0.45, 0x4b5d2a, 0xdcd8b0, [3, 18], 8, 0.32, 'cruise'],
  ['smallmouth', 'Smallmouth bass', 0.4, 0x6b5a32, 0xd8c79a, [4, 20], 6, 0.3, 'cruise'],
  ['crappie', 'Black crappie', 0.25, 0x5a6060, 0xe0e4e0, [30, 46], 22, 0.5, 'school'],
  ['walleye', 'Walleye', 0.5, 0x8a7a3a, 0xe8e0c0, [12, 35], 6, 0.22, 'cruise'],
  ['channelcat', 'Channel catfish', 0.6, 0x55606e, 0xe8e8e8, [20, 60], 5, 0.22, 'bottom'],
  ['flathead', 'Flathead catfish', 1.1, 0x5a4630, 0xcabb90, [40, 50], 3, 0.24, 'bottom'],
  ['paddlefish', 'Paddlefish', 1.5, 0x5c6670, 0xd0d4d8, [8, 40], 4, 0.18, 'cruise'],
  ['gar', 'Longnose gar', 1.0, 0x6a6a40, 0xe0dcc0, [0.5, 4], 5, 0.12, 'surface'],
  ['sturgeon', 'Lake sturgeon', 1.4, 0x4a4a46, 0xd4d0c8, [60, 105], 2, 0.16, 'bottom'],
]);

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.08, ...o });
function skin(back, belly, pattern) {
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!c) return null;
  c.width = 128; c.height = 64; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#' + back.toString(16).padStart(6, '0')); g.addColorStop(0.55, '#' + back.toString(16).padStart(6, '0')); g.addColorStop(1, '#' + belly.toString(16).padStart(6, '0'));
  x.fillStyle = g; x.fillRect(0, 0, 128, 64); x.globalAlpha = 0.45; x.fillStyle = '#101410';
  if (pattern === 'largemouth' || pattern === 'walleye') x.fillRect(0, 28, 128, 5);
  if (pattern === 'smallmouth' || pattern === 'bluegill') for (let i = 8; i < 120; i += 14) x.fillRect(i, 6, 5, 34);
  if (pattern === 'crappie' || pattern === 'flathead' || pattern === 'channelcat') for (let i = 0; i < 70; i++) x.fillRect(Math.random() * 128, Math.random() * 44, 3, 3);
  if (pattern === 'sturgeon') for (let i = 6; i < 128; i += 10) { x.fillRect(i, 10, 4, 4); x.fillRect(i + 5, 30, 4, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Original caudal silhouettes, in body-length units, not scanned fish.
// A hinged fin is built in the fish's Y/Z plane. Local +Z trails the head;
// rotation.y then sweeps the trailing edge laterally around the peduncle.
// These are broad visual types, not biological measurements or CFD.
const CAUDAL_PROFILES = Object.freeze({
  bluegill: 'shallow', largemouth: 'shallow', smallmouth: 'shallow',
  crappie: 'rounded', walleye: 'forked', channelcat: 'deep-fork',
  flathead: 'square', paddlefish: 'asymmetric', gar: 'rounded',
  sturgeon: 'asymmetric', cavefish: 'rounded',
});
const FIN_OUTLINES = {
  // [axial distance, half-height fraction], traced around the perimeter.
  shallow: [[.052,-.10],[.21,-.51],[.30,-.48],[.27,-.22],[.235,0],[.27,.22],[.30,.48],[.21,.51],[.052,.10]],
  forked: [[.052,-.10],[.21,-.50],[.30,-.55],[.25,-.25],[.175,0],[.25,.25],[.30,.55],[.21,.50],[.052,.10]],
  'deep-fork': [[.052,-.10],[.20,-.47],[.30,-.55],[.23,-.27],[.125,0],[.23,.27],[.30,.55],[.20,.47],[.052,.10]],
  square: [[.052,-.10],[.21,-.48],[.28,-.45],[.30,-.24],[.285,0],[.30,.24],[.28,.45],[.21,.48],[.052,.10]],
  rounded: [[.052,-.10],[.20,-.47],[.26,-.43],[.29,-.24],[.30,0],[.29,.24],[.26,.43],[.20,.47],[.052,.10]],
  asymmetric: [[.052,-.10],[.16,-.38],[.23,-.40],[.20,-.19],[.145,0],[.24,.25],[.30,.61],[.19,.48],[.052,.10]],
};
const caudalGeometries = new Map();
function caudalGeometry(id, len, deep) {
  const type = CAUDAL_PROFILES[id] || 'shallow';
  const key = type + ':' + len + ':' + deep;
  if (caudalGeometries.has(key)) return caudalGeometries.get(key);
  // The leading fin root stays embedded in the tapered body at every stroke.
  // A thin closed extrusion, centered on its hinge, has 40 triangles.
  const outline = [[-.004,-.06], ...FIN_OUTLINES[type], [-.004,.06]];
  const thickness = len * .004;
  const shape = new THREE.Shape(outline.map(([z,y]) => new THREE.Vector2(z * len, y * len * deep)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, steps: 1, curveSegments: 1 });
  geo.rotateY(-Math.PI / 2);
  geo.translate(thickness / 2, 0, 0);
  // Known size/species combinations share their immutable fin geometry.
  // Arbitrary custom callers are allowed without an unbounded lifetime cache.
  if (caudalGeometries.size < 24) caudalGeometries.set(key, geo);
  return geo;
}
/** A fish: tapered body, tail, dorsal fin; long snout for paddlefish and gar, whiskers for catfish. */
export function buildFish(sp) {
  const [id, , len, back, belly, , , deep] = sp, g = new THREE.Group();
  const prof = []; for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push(new THREE.Vector2(Math.sin(Math.PI * Math.pow(t, 0.8)) * len * deep * 0.5 + 0.001, (t - 0.5) * len)); }
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 12), M(0xffffff, { map: skin(back, belly, id) }));
  body.rotation.x = Math.PI / 2; body.scale.set(id === 'flathead' || id === 'sturgeon' ? 1.2 : 0.55, 1, 1); g.add(body);
  const finM = M(back, { side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const tail = new THREE.Mesh(caudalGeometry(id, len, deep), finM); tail.position.z = len * 0.42; g.add(tail);
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(len * 0.12, len * deep * 0.5, 3), finM); dorsal.scale.set(0.1, 1, 2); dorsal.position.set(0, len * deep * 0.45, -len * 0.02); g.add(dorsal);
  if (id === 'paddlefish') { const p = new THREE.Mesh(new THREE.BoxGeometry(len * 0.12, len * 0.012, len * 0.45), M(back)); p.position.z = -len * 0.7; g.add(p); }
  if (id === 'gar') { const p = new THREE.Mesh(new THREE.ConeGeometry(len * 0.025, len * 0.3, 6), M(back)); p.rotation.x = -Math.PI / 2; p.position.z = -len * 0.62; g.add(p); }
  if (id === 'channelcat' || id === 'flathead') for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.002, len * 0.22, 4), M(0x222222)); w.rotation.set(Math.PI / 2, 0, s * 0.6); w.position.set(s * len * 0.06, -len * 0.02, -len * 0.52); g.add(w); }
  g.userData = { tail, len, id };
  return g;
}
function buildTurtle(shell = 0x4a4030, size = 0.4) {
  const g = new THREE.Group(), m = M(shell, { roughness: 0.7 }), skinM = M(0x55503a, { roughness: 0.8 });
  const sh = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), m); sh.scale.set(0.8, 0.45, 1); g.add(sh);
  const head = new THREE.Mesh(new THREE.SphereGeometry(size * 0.22, 8, 6), skinM); head.position.set(0, 0.03, -size * 1.05); g.add(head);
  const legs = []; for (const [x, z] of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(size * 0.45, size * 0.08, size * 0.25), skinM); l.position.set(x * size * 0.75, 0, z * size * 0.75); g.add(l); legs.push(l); }
  g.userData = { legs }; return g;
}
function buildHellbender() {
  const g = new THREE.Group(), m = M(0x5a4a32, { roughness: 0.9 });
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.35, 4, 8), m); b.rotation.x = Math.PI / 2; b.scale.set(1.6, 1, 0.6); g.add(b);
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.22), m); t.position.z = 0.3; g.add(t);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.03), m); l.position.set(x * 0.11, -0.02, z * 0.12); g.add(l); }
  return g;
}
function buildCrayfish() {
  const g = new THREE.Group(), m = M(0x8a3a22, { roughness: 0.6 });
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.07, 3, 6), m); b.rotation.x = Math.PI / 2; g.add(b);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.05), m); c.position.set(s * 0.03, 0, -0.07); c.rotation.y = s * 0.4; g.add(c); }
  return g;
}
function buildCavefish(pale = 0xf3d6d0, len = 0.09) { const f = buildFish(['cavefish', 'Ozark cavefish', len, pale, 0xfff0ea, [0, 0], 0, 0.22]); return f; }

/** Shore animals (above water). */
function buildDeer() {
  const g = new THREE.Group(), m = M(0x8a5a32, { roughness: 0.9 }), w = M(0xe8e0d0);
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.8, 4, 8), m); b.rotation.z = Math.PI / 2; b.position.y = 1.0; g.add(b);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.6, 6), m); neck.position.set(0.55, 1.15, 0); neck.rotation.z = -1.2; g.add(neck); // head down, drinking
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 6), m); head.rotation.z = Math.PI * 0.9; head.position.set(0.82, 0.88, 0); g.add(head);
  for (const [x, z] of [[-0.4, -0.15], [-0.4, 0.15], [0.4, -0.15], [0.4, 0.15]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.9, 5), m); l.position.set(x, 0.45, z); g.add(l); }
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), w); tail.position.set(-0.62, 1.1, 0); g.add(tail);
  return g;
}
function buildTurkey() {
  const g = new THREE.Group(), m = M(0x2a2220, { roughness: 0.6, metalness: 0.3 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), m); b.scale.set(1.2, 1, 0.9); b.position.y = 0.55; g.add(b);
  const fan = new THREE.Mesh(new THREE.CircleGeometry(0.35, 10, 0, Math.PI), M(0x5a3a22, { side: THREE.DoubleSide })); fan.position.set(-0.3, 0.7, 0); fan.rotation.y = Math.PI / 2; g.add(fan);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), M(0xb33a3a)); head.position.set(0.32, 0.95, 0); g.add(head);
  for (const z of [-0.08, 0.08]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 4), M(0x8a6a4a)); l.position.set(0, 0.18, z); g.add(l); }
  return g;
}
function buildBird(wing, body, span) {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(span * 0.06, span * 0.3, 4, 6), M(body)); b.rotation.x = Math.PI / 2; g.add(b);
  const wings = []; for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(span * 0.5, 0.02, span * 0.16), M(wing)); w.position.x = s * span * 0.27; g.add(w); wings.push(w); }
  g.userData.wings = wings; return g;
}

export class Wildlife {
  constructor(scene) {
    this.scene = scene; this.fish = []; this.crawl = []; this.birds = []; this.t = 0;
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (const sp of SPECIES) {
      const [, , , , , [d0, d1], n, , habit] = sp;
      // a home for the group: crappie over the drowned town, bass in the shallows, sturgeon in the deep
      const home = sp[0] === 'crappie' ? [0, -20] : sp[0] === 'flathead' ? [-30, -20] : sp[0] === 'sturgeon' ? [rnd(-120, 120), -330] : habit === 'surface' ? [rnd(-80, 120), 220] : d1 < 25 ? [rnd(-120, 160), rnd(150, 250)] : [rnd(-150, 150), rnd(-150, 120)];
      for (let i = 0; i < n; i++) {
        const m = buildFish(sp); const s = 0.8 + Math.random() * 0.45; m.scale.setScalar(s);
        const p = new THREE.Vector3(home[0] + rnd(-25, 25), -rnd(d0, d1), home[1] + rnd(-25, 25)); p.y = Math.max(p.y, bottomY(p.x, p.z) + 0.6);
        m.position.copy(p); scene.add(m);
        this.fish.push({ m, sp, home, d0, d1, habit, v: new THREE.Vector3(rnd(-1, 1), 0, rnd(-1, 1)).normalize().multiplyScalar(0.3), phase: Math.random() * 6, speed: (habit === 'bottom' ? 0.25 : habit === 'school' ? 0.5 : 0.45) * (0.8 + Math.random() * 0.4), flee: 0 });
      }
    }
    // bottom life
    const put = (mesh, x, z, kind, extra = {}) => { mesh.position.set(x, bottomY(x, z) + 0.05, z); mesh.rotation.y = Math.random() * 6; scene.add(mesh); this.crawl.push({ m: mesh, kind, home: [x, z], ...extra }); };
    for (let i = 0; i < 6; i++) put(buildTurtle(0x4a4030, 0.35), rnd(-120, 150), rnd(140, 260), 'snapper');
    for (let i = 0; i < 5; i++) { const t = buildTurtle(0x3a5a2a, 0.15); t.position.set(rnd(-60, 140), -rnd(0.5, 3), rnd(200, 280)); scene.add(t); this.fish.push({ m: t, sp: ['slider', 'Red-eared slider', 0.25], home: [t.position.x, t.position.z], d0: 0.5, d1: 3, habit: 'surface', v: new THREE.Vector3(1, 0, 0), phase: 0, speed: 0.25, flee: 0, turtle: true }); }
    for (let i = 0; i < 6; i++) put(buildHellbender(), rnd(-60, 140), rnd(205, 285), 'hellbender');
    for (let i = 0; i < 30; i++) put(buildCrayfish(), rnd(-140, 160), rnd(-160, 260), 'crayfish');
    const mus = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), M(0x2a2a22, { roughness: 0.5, metalness: 0.2 }), 400), m4 = new THREE.Matrix4();
    for (let i = 0; i < 400; i++) { const x = rnd(-150, 170), z = rnd(120, 280); m4.compose(new THREE.Vector3(x, bottomY(x, z) + 0.03, z), new THREE.Quaternion(), new THREE.Vector3(1.6, 0.5, 1)); mus.setMatrixAt(i, m4); }
    scene.add(mus);
    // shore and sky
    this.shore = [];
    for (let i = 0; i < 4; i++) { const d = buildDeer(); const x = rnd(-200, 200); d.position.set(x, 0.3, 312 + rnd(0, 6)); d.rotation.y = -Math.PI / 2 + rnd(-0.4, 0.4); scene.add(d); this.shore.push(d); }
    for (let i = 0; i < 6; i++) { const t = buildTurkey(); t.position.set(rnd(-260, -120), 1.2, 318 + rnd(0, 12)); t.rotation.y = rnd(0, 6); scene.add(t); this.shore.push(t); this.crawl.push({ m: t, kind: 'turkey', home: [t.position.x, t.position.z] }); }
    const heron = buildBird(0x7a8a9a, 0x9aa8b6, 1.8); heron.position.set(120, 1.4, 305); heron.userData.wings.forEach((w) => { w.rotation.z = 0; w.scale.x = 0.4; }); scene.add(heron);
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 4), M(0x444)); legs.position.set(120, 0.7, 305); scene.add(legs);
    const eagle = buildBird(0x3a2a1a, 0x3a2a1a, 2.1); const eh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), M(0xf2f2f2)); eh.position.z = -0.45; eagle.add(eh); eagle.position.set(0, 60, 150); scene.add(eagle); this.birds.push(eagle);
  }
  /** Ozark cavefish and grotto salamanders, small and pale, in the cave chambers. */
  cave(points) {
    for (const p of points) {
      for (let i = 0; i < 5; i++) { const f = buildCavefish(); f.position.set(p[0] + (Math.random() - 0.5) * 8, p[1] + (Math.random() - 0.5) * 4, p[2] + (Math.random() - 0.5) * 8); this.scene.add(f); this.fish.push({ m: f, sp: ['cavefish', 'Ozark cavefish', 0.09], home: [p[0], p[2]], cy: p[1], d0: 0, d1: 0, habit: 'cave', v: new THREE.Vector3(1, 0, 0), phase: Math.random() * 6, speed: 0.12, flee: 0 }); }
      const s = buildHellbender(); s.scale.setScalar(0.45); s.children.forEach((c) => c.material && (c.material = M(0xe8c8b8, { roughness: 0.6 }))); s.position.set(p[0] + 2, p[1] - 3, p[2]); this.scene.add(s);
    }
  }
  update(dt, player) {
    this.t += dt; const t = this.t;
    for (const f of this.fish) {
      const m = f.m, p = m.position, toP = p.distanceTo(player);
      if (toP > 140) continue; // out of sight in the murk: skip
      if (toP < 3.5) { f.flee = 1.2; const away = p.clone().sub(player).setY(0).normalize(); f.v.addScaledVector(away, dt * 3); }
      f.flee = Math.max(0, f.flee - dt);
      // wander around home, stay in the depth band
      const hx = f.home[0] - p.x, hz = f.home[1] - p.z, hd = Math.hypot(hx, hz);
      if (hd > 35) { f.v.x += hx / hd * dt * 0.2; f.v.z += hz / hd * dt * 0.2; }
      f.v.x += Math.sin(t * 0.3 + f.phase * 3) * dt * 0.1; f.v.z += Math.cos(t * 0.27 + f.phase * 2) * dt * 0.1;
      const top = f.habit === 'cave' ? f.cy + 2 : -f.d0, bot = f.habit === 'cave' ? f.cy - 2 : Math.max(-f.d1, bottomY(p.x, p.z) + (f.habit === 'bottom' ? 0.4 : 1.2));
      f.v.y += ((p.y > top ? -0.3 : p.y < bot ? 0.3 : 0) - f.v.y * 0.5) * dt;
      const sp = f.speed * (f.flee > 0 ? 3.5 : 1), l = Math.hypot(f.v.x, f.v.z) || 1; f.v.x = f.v.x / l * sp; f.v.z = f.v.z / l * sp;
      p.addScaledVector(f.v, dt);
      m.rotation.y = Math.atan2(-f.v.x, -f.v.z);
      if (m.userData.tail) m.userData.tail.rotation.y = Math.sin(t * (6 + sp * 8) + f.phase) * 0.35;
      if (f.turtle) for (const lg of m.userData.legs || []) lg.rotation.y = Math.sin(t * 2 + f.phase) * 0.4;
    }
    for (const c of this.crawl) {
      if (c.kind === 'crayfish' || c.kind === 'turkey') { const k = c.kind === 'turkey' ? 0.4 : 0.05; c.m.position.x = c.home[0] + Math.sin(t * 0.2 + c.home[1]) * k * 8; c.m.position.z = c.home[1] + Math.cos(t * 0.17 + c.home[0]) * k * 6; if (c.kind === 'crayfish') c.m.position.y = bottomY(c.m.position.x, c.m.position.z) + 0.03; c.m.rotation.y = t * 0.2 + c.home[0]; }
    }
    for (const b of this.birds) { b.position.set(Math.sin(t * 0.05) * 160, 60 + Math.sin(t * 0.2) * 6, 120 + Math.cos(t * 0.05) * 160); b.rotation.set(0, -t * 0.05 + Math.PI / 2, 0.25); b.userData.wings.forEach((w, i) => { w.rotation.z = Math.sin(t * 1.2) * 0.12 * (i ? 1 : -1); }); }
  }
  /** The nearest named animal within r (for the field guide readout). */
  nearest(player, r = 6) { let best = null, d0 = r; for (const f of this.fish) { const d = f.m.position.distanceTo(player); if (d < d0) { d0 = d; best = f.sp[1]; } } for (const c of this.crawl) { const d = c.m.position.distanceTo(player); if (d < d0) { d0 = d; best = { snapper: 'Common snapping turtle', hellbender: 'Ozark hellbender', crayfish: 'Crayfish', turkey: 'Wild turkey' }[c.kind]; } } return best; }
}
