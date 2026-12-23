/**
 * Everything people ride on the history tour: Howard's own cars (the 280ZX, the Trans Am, the Escalade, the Challenger),
 * a bicycle and a recumbent with working pedals, a paraglider, and the Starliner-25 tour bus. Each faces +z with its wheels on
 * y = 0; userData.aero.update(dt, { v }) keeps wheels and feet moving.
 */
import * as THREE from './three.module.js';
import { buildCoachwork } from './prospect-render.js';
import { createProceduralMuscleCar } from './truth-ave-musclecar.js';
import { ProceduralParagliderAsset } from './paraglider-asset.js';

const M = (color, roughness = 0.6, metalness = 0.1) => new THREE.MeshStandardMaterial({ color, roughness, metalness }), Y = new THREE.Vector3(0, 1, 0), V = () => new THREE.Vector3();
const COATS = [0x1d4ed8, 0xb91c1c, 0x0f766e, 0xd9a441, 0x7c3aed, 0x334155, 0xbe185d, 0x4d7c0f], SKIN = [0x3b2417, 0x5a3825, 0x7d5236, 0x9a6b48, 0xc39470, 0xe0b892];
const pick = (list, seed) => list[Math.abs(Math.floor(seed)) % list.length];
/** A rod between two points that can be moved every frame. */
function rod(g, m, r) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), m); c.castShadow = true; g.add(c); const a = V(), b = V(); return (ax, ay, az, bx, by, bz) => { a.set(ax, ay, az); b.set(bx, by, bz); c.position.copy(a).lerp(b, 0.5); b.sub(a); c.scale.y = b.length() || 0.01; c.quaternion.setFromUnitVectors(Y, b.normalize()); }; }
const ball = (g, m, r, x, y, z) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; };

/** kind: 'cycle' or 'recumbent'. The rider's knees follow the cranks. */
function pedals(kind, seed = 1) {
  const low = kind === 'recumbent', g = new THREE.Group(), frame = M(low ? 0xd9a441 : 0xb91c1c, 0.3, 0.6), black = M(0x15171b, 0.8), coat = M(pick(COATS, seed), 0.8), pants = M(0x1f2937, 0.9), skin = M(pick(SKIN, seed * 7), 0.7);
  const R = low ? [0.26, 0.33] : [0.34, 0.34], Z = low ? [0.72, -0.72] : [0.52, -0.52], crank = low ? [0.62, 1.12] : [0.29, 0], hip = low ? [0.42, -0.28] : [0.94, -0.24], shoulder = low ? [0.86, -0.66] : [1.42, 0.06], bar = low ? [0.62, 0.12] : [0.98, 0.42];
  const wheels = R.map((r, i) => { const w = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(r - 0.02, 0.022, 8, 28), black); t.rotation.y = Math.PI / 2; w.add(t); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, r * 1.9, 4), M(0xc0c6cc, 0.3, 0.8)); s.rotation.x = k * Math.PI / 4; w.add(s); } w.position.set(0, r, Z[i]); g.add(w); return { w, r }; });
  const tube = (a, b, r = 0.02) => rod(g, frame, r)(0, a[0], a[1], 0, b[0], b[1]); if (low) { tube([R[1], Z[1]], [0.4, -0.3]); tube([0.4, -0.3], crank); tube([0.5, 0.72], [R[0], Z[0]]); tube([0.45, -0.3], [0.78, -0.72]); } else { tube(crank, [0.86, -0.2]); tube(crank, [0.86, 0.36]); tube([0.84, -0.18], [0.84, 0.36]); tube([0.98, 0.42], [R[0], Z[0]]); tube(crank, [R[1], Z[1]]); tube([0.84, -0.18], [R[1], Z[1]]); }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(low ? 0.34 : 0.16, 0.05, low ? 0.34 : 0.26), black); seat.position.set(0, hip[0] - 0.08, hip[1]); g.add(seat); const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8), black); bars.rotation.z = Math.PI / 2; bars.position.set(0, bar[0], bar[1]); g.add(bars);
  rod(g, coat, 0.15)(0, hip[0] + 0.04, hip[1], 0, shoulder[0], shoulder[1]); const lean = low ? 0.02 : 0.08, head = ball(g, skin, 0.11, 0, shoulder[0] + 0.28, shoulder[1] + lean), helmet = ball(g, M(0xf1f3f5, 0.4), 0.125, 0, shoulder[0] + 0.32, shoulder[1] + lean); helmet.scale.y = 0.75; void head;
  for (const e of [-1, 1]) { rod(g, coat, 0.05)(e * 0.18, shoulder[0] - 0.02, shoulder[1], e * 0.26, (shoulder[0] + bar[0]) / 2 - 0.05, (shoulder[1] + bar[1]) / 2); rod(g, skin, 0.04)(e * 0.26, (shoulder[0] + bar[0]) / 2 - 0.05, (shoulder[1] + bar[1]) / 2, e * 0.23, bar[0], bar[1]); }
  const legs = [-1, 1].map((e) => ({ e, thigh: rod(g, pants, 0.075), shin: rod(g, pants, 0.055), foot: ball(g, black, 0.06, 0, 0, 0), arm: rod(g, M(0xc0c6cc, 0.3, 0.8), 0.012) })); let turn = 0;
  const update = (dt, { v = 0 } = {}) => {
    turn += v * dt / 0.9; for (const { w, r } of wheels) w.rotation.x += v * dt / r;
    for (const l of legs) { const a = turn + (l.e > 0 ? Math.PI : 0), py = crank[0] - Math.cos(a) * 0.17, pz = crank[1] + Math.sin(a) * 0.17, dy = py - hip[0], dz = pz - hip[1], d = Math.min(0.87, Math.hypot(dy, dz)), h = Math.sqrt(Math.max(0, 0.44 * 0.44 - d * d / 4)), ky = (hip[0] + py) / 2 + dz / d * h, kz = (hip[1] + pz) / 2 - dy / d * h, x = l.e * 0.1; l.thigh(x, hip[0], hip[1], x, ky, kz); l.shin(x, ky, kz, x, py, pz); l.foot.position.set(x, py, pz + 0.04); l.arm(l.e * 0.05, crank[0], crank[1], l.e * 0.05, py, pz); }
  }; update(0); g.userData = { L: 1.8, W: 0.6, aero: { update }, kind }; return g;
}
/** Howard's wing, with somebody in the harness. */
function glider(low, seed = 2) {
  const g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); const a = new ProceduralParagliderAsset({ span: 11.8, chord: 2.65, cells: 38, lineLength: 6.7, archRadius: 6.8, pod: false, detail: low ? 'low' : 'high' });
  for (const k of [a.canopyGroup, a.linesGroup]) { k.rotation.y = Math.PI; k.position.y = 1.1; tilt.add(k); } const coat = M(pick(COATS, seed), 0.8), pants = M(0x1f2937, 0.9), black = M(0x15171b);
  rod(tilt, coat, 0.17)(0, 0.72, -0.08, 0, 1.25, -0.02); ball(tilt, M(0xe9ad30, 0.3), 0.14, 0, 1.5, 0); const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.28), black); pack.position.set(0, 1, -0.32); tilt.add(pack);
  const cage = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.02, 6, 28), M(0xaeb9c2, 0.4, 0.6)); cage.position.set(0, 1, -0.5); tilt.add(cage); const prop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.02), black); prop.position.copy(cage.position); tilt.add(prop);
  for (const e of [-1, 1]) { rod(tilt, coat, 0.05)(e * 0.2, 1.2, 0, e * 0.38, 1.72, 0.06); rod(tilt, pants, 0.08)(e * 0.11, 0.72, -0.05, e * 0.12, 0.62, 0.42); rod(tilt, pants, 0.06)(e * 0.12, 0.62, 0.42, e * 0.12, 0.22, 0.5); }
  g.userData = { L: 2, W: 2, kind: 'glide', aero: { update(dt, { bank = 0, motor = true } = {}) { tilt.rotation.z = -bank; if (motor) prop.rotation.z += dt * 40; } } }; return g;
}
/** A build for each ride id; seed changes the clothes. */
export function rideMesh(id, { low = false, seed = 3 } = {}) {
  let g;
  if (id === 'cycle' || id === 'recumbent') return pedals(id, seed); if (id === 'glide') return glider(low, seed);
  if (id === 'challenger') { g = createProceduralMuscleCar({ paintColor: 0x4c1d95 }).root; g.userData = { L: 5, W: 1.95, driver: V().set(-0.42, 0.42, -0.2), seat: V().set(0.42, 0.42, -0.2) }; }
  else { const [kind, color, trim, y] = { '280zx': ['fastback', 0xb91c1c, 0xe5e7eb, 0.42], transam: ['coupe', 0x0b0b0e, 0xd4a54a, 0.45], escalade: ['suv', 0x111114, 0xc0c6cc, 1] }[id]; g = buildCoachwork({ kind, color, trim }, { low }); g.userData = { ...g.userData, L: 5, W: 1.9, driver: V().set(-0.4, y, -0.35), seat: V().set(0.4, y, -0.35) }; }
  return g;
}
/** Head and shoulders of somebody sitting in a car. who: 'driver' or 'seat'. */
export function sitter(car, who, seed = 1) { const g = new THREE.Group(), coat = M(pick(COATS, seed), 0.8); rod(g, coat, 0.17)(0, 0, 0, 0, 0.42, -0.06); ball(g, M(pick(SKIN, seed * 7), 0.7), 0.12, 0, 0.66, -0.03); g.position.copy(car.userData[who]); g.name = 'sitter-' + who; car.add(g); return g; }
/** Somebody on foot, far enough away that a simple figure does. */
export function walkerMesh(seed = 1) { const g = new THREE.Group(), coat = M(pick(COATS, seed), 0.85), pants = M(0x1f2937, 0.9), skin = M(pick(SKIN, seed * 7), 0.7), legs = [-1, 1].map((e) => ({ e, r: rod(g, pants, 0.085) })), arms = [-1, 1].map((e) => ({ e, r: rod(g, coat, 0.055) })); rod(g, coat, 0.19)(0, 0.88, 0, 0, 1.42, 0); ball(g, skin, 0.125, 0, 1.68, 0); let t = 0;
  const update = (dt, { v = 0 } = {}) => { t += v * dt * 2.2; const k = Math.min(0.32, v * 0.12) * Math.sin(t); for (const l of legs) l.r(l.e * 0.1, 0.9, 0, l.e * 0.1, 0.05, l.e * k); for (const a of arms) a.r(a.e * 0.25, 1.38, 0, a.e * 0.29, 0.86, -a.e * k * 0.8); }; update(0); g.userData = { L: 0.5, W: 0.5, kind: 'walk', aero: { update } }; return g; }

/**
 * The Starliner-25, Howard's own tour bus design: ceramic skirts, a glass canopy, 25 seats, a six-woofer bass wall at the back
 * and twin thrusters. Drawn at 0.72 of his drawing so it fits a Kansas City street. Everything is in the bus's space, facing +z.
 */
const K = 0.72, COLS = [-1.52, -0.78, 0.78, 1.52], IDLE = new THREE.Color(0x38bdf8), WARP = new THREE.Color(0xc084fc);
export const BUS_SEATS = 25;
/** Five rows of four, then five across the back. */
export const seatAt = (n) => (n < 20 ? { x: COLS[n % 4] * K, y: 0.88, z: (4.4 - Math.floor(n / 4) * 1.6) * K } : { x: (n - 22) * 0.8 * K, y: 0.88, z: -3.7 * K });
export function buildBus(label) {
  const out = new THREE.Group(), g = new THREE.Group(); g.scale.setScalar(K); out.add(g); const obsidian = M(0x141b29, 0.32, 0.35), ceramic = M(0xe6ecf5, 0.3, 0.15), metal = M(0x2a3649, 0.4, 0.4), deck = M(0x172033, 0.6), leather = M(0x2a3040, 0.7), black = M(0x0b0f18, 0.7);
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fd4ff, roughness: 0.08, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }), neon = new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), box = (m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = m !== glass && m !== neon; b.receiveShadow = m !== neon; g.add(b); return b; };
  box(obsidian, 4.4, 0.55, 14.6, 0, 0.5, 0); box(deck, 4.1, 0.12, 13.8, 0, 0.82, 0); box(obsidian, 4.48, 3.05, 0.35, 0, 2.2, -7.2); box(ceramic, 4.44, 1.15, 1.4, 0, 1.15, 7.2).rotation.x = 0.22; const roof = box(glass, 4.4, 0.12, 13.8, 0, 3.68, 0); box(glass, 4.3, 1.9, 0.06, 0, 2.65, 6.9);
  for (const e of [-1, 1]) { box(ceramic, 0.16, 1.05, 13.6, e * 2.22, 1, 0); box(glass, 0.08, 1.95, 13.6, e * 2.18, 2.45, 0); box(neon, 0.08, 0.08, 13, e * 1.95, 3.55, 0); box(neon, 0.08, 0.08, 13, e * 1.95, 0.92, 0); box(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }), 0.75, 0.18, 0.12, e * 1.55, 1.15, 7.92); for (let z = -6; z <= 6; z += 3) box(metal, 0.14, 2.3, 0.16, e * 2.22, 2.5, z); }
  for (let z = -6; z <= 6; z += 3) box(metal, 4.5, 0.14, 0.18, 0, 3.69, z); box(metal, 3.8, 0.85, 0.7, 0, 1.3, 6.45); box(neon, 3.2, 0.08, 0.12, 0, 1.76, 6.45);
  const wheels = [], tyre = new THREE.CylinderGeometry(0.68, 0.68, 0.42, 24), rim = new THREE.TorusGeometry(0.46, 0.045, 8, 24); for (const z of [4.6, -3.2, -5]) for (const e of [-1, 1]) { const w = new THREE.Group(), t = new THREE.Mesh(tyre, black), r = new THREE.Mesh(rim, neon), spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.86, 0.07), neon); t.rotation.z = Math.PI / 2; r.rotation.y = Math.PI / 2; r.position.x = spoke.position.x = e * 0.21; w.add(t, r, spoke); w.position.set(e * 2.1, 0.68, z); g.add(w); wheels.push(w); }
  const X = new THREE.Matrix4(), part = (geo, m, y, z) => { const i = new THREE.InstancedMesh(geo.translate(0, y, z), m, BUS_SEATS); for (let n = 0; n < BUS_SEATS; n++) { const q = seatAt(n); i.setMatrixAt(n, X.makeTranslation(q.x / K, 0.88, q.z / K)); } i.frustumCulled = false; g.add(i); return i; };
  part(new THREE.BoxGeometry(0.68, 0.24, 0.62), leather, 0.22, 0); part(new THREE.BoxGeometry(0.68, 0.88, 0.16).rotateX(-0.14), leather, 0.64, -0.26); const led = part(new THREE.BoxGeometry(0.46, 0.06, 0.08), new THREE.MeshBasicMaterial(), 1.02, -0.36);
  const cones = [], cone = new THREE.CylinderGeometry(0.46, 0.14, 0.22, 24).rotateX(Math.PI / 2), ring = new THREE.TorusGeometry(0.49, 0.04, 10, 28); box(obsidian, 4, 2.65, 0.35, 0, 2.2, -6.92); for (const x of [-1.2, 0, 1.2]) for (const y of [1.62, 2.78]) { const r = new THREE.Mesh(ring, neon), c = new THREE.Mesh(cone, metal); r.position.set(x, y, -6.72); c.position.set(x, y, -6.74); g.add(r, c); cones.push(c); }
  const flameM = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }), flames = [-1.18, 1.18].map((x) => { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.92, 1.15, 24, 1, true), metal); n.material.side = THREE.DoubleSide; n.rotation.x = Math.PI / 2; n.position.set(x, 1.15, -7.85); const f = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 20, 1, true).translate(0, 0.8, 0), flameM); f.rotation.x = -Math.PI / 2; f.position.set(x, 1.15, -8.2); g.add(n, f); return f; });
  // streaks around the outside, only while the hyperdrive show is on
  const pos = []; for (let i = 0; i < 220; i++) { const a = i * 2.399, d = 7 + (i * 37 % 100) / 100 * 30, x = Math.cos(a) * d, y = Math.abs(Math.sin(a)) * d + 1, z = (i * 61 % 220) - 110; pos.push(x, y, z, x, y, z - 8 - i % 15); } const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const warp = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); warp.visible = false; warp.frustumCulled = false; g.add(warp);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 80; const k = c.getContext('2d'); k.fillStyle = '#e6ecf5'; k.fillRect(0, 0, 1024, 80); k.fillStyle = '#10203a'; k.font = '700 50px system-ui, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(label, 512, 42, 1000); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }); for (const e of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 0.52), m); p.position.set(e * 2.31, 1.16, 0.7); p.rotation.y = e * Math.PI / 2; g.add(p); }
  let hyper = 0, clock = 0; const tone = new THREE.Color();
  out.userData = { roll: (d) => { for (const w of wheels) w.rotation.x += d / (0.68 * K); },
    /** o: { hyper: is the show on, bass: 0..1, calm: no streaks or flicker, cutaway }. */
    show: (dt, o) => { clock += dt; hyper += ((o.hyper ? 1 : 0) - hyper) * Math.min(1, dt * 2.2); tone.copy(IDLE).lerp(WARP, hyper); neon.color.copy(tone); flameM.color.copy(tone); flameM.opacity = 0.4 + hyper * 0.4; const beat = o.calm ? 0.2 : ((Math.sin(clock * 2.1 * Math.PI * 2) + 1) / 2) ** 2.5; for (const q of cones) q.position.z = -6.74 + beat * 0.16 * o.bass; for (const f of flames) f.scale.set(1, 0.6 + hyper * 3 + (o.calm ? 0 : Math.sin(clock * 28) * 0.06), 1); warp.visible = hyper > 0.06 && !o.calm; warp.material.opacity = hyper * 0.8; warp.position.z = 30 - clock * 180 % 60; roof.visible = !o.cutaway; },
    /** Headrest lights: green for a real person, amber for a made-up rider, dim for an empty seat. */
    lights: (real, made) => { const C = new THREE.Color(); for (let n = 0; n < BUS_SEATS; n++) led.setColorAt(n, C.set(real.has(n) ? 0x10b981 : made.has(n) ? 0xf59e0b : 0x334155)); led.instanceColor.needsUpdate = true; } }; return out;
}
/** Everybody sitting on the bus, drawn at once. */
export class Passengers {
  constructor(bus) { const parts = [[new THREE.CapsuleGeometry(0.17, 0.34, 3, 8), 0.22, 0], [new THREE.SphereGeometry(0.125, 12, 9), 0.66, 0.02], [new THREE.BoxGeometry(0.34, 0.14, 0.46), -0.03, 0.18]]; this.mesh = parts.map(([g, y, z], i) => { const m = new THREE.InstancedMesh(g.translate(0, y, z), new THREE.MeshStandardMaterial({ roughness: 0.85 }), BUS_SEATS); m.count = 0; m.frustumCulled = false; for (let n = 0; n < BUS_SEATS; n++) m.setColorAt(n, new THREE.Color(0xffffff)); m.userData.part = i; bus.add(m); return m; }); }
  /** list: [{ seat, seed }]. */
  seat(list) { const X = new THREE.Matrix4(), C = new THREE.Color(); for (const m of this.mesh) { m.count = list.length; list.forEach((q, i) => { const s = seatAt(q.seat); m.setMatrixAt(i, X.makeTranslation(s.x, s.y, s.z)); m.setColorAt(i, C.set([pick(COATS, q.seed), pick(SKIN, q.seed * 7), 0x1f2937][m.userData.part])); }); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
}
