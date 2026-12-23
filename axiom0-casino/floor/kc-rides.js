/**
 * Everything people ride on the history tour: Howard's own cars (the 280ZX, the Trans Am, the Escalade, the Challenger),
 * a bicycle and a recumbent with working pedals, a paraglider, and the open-top tour bus. Each faces +z with its wheels on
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

/** Seat n on the open top deck: six rows of four. Everything is in the bus's own space, facing +z. */
export const seatAt = (n) => ({ x: [-0.93, -0.46, 0.46, 0.93][n % 4], y: 3.2, z: 1.75 - Math.floor(n / 4) * 1.15 });
export function buildBus(label) {
  const g = new THREE.Group(), red = M(0x8f1d22, 0.4, 0.3), cream = M(0xf2e6cb, 0.6), glass = M(0x131b26, 0.12, 0.6), black = M(0x15171b, 0.8), gold = M(0xd9a441, 0.35, 0.7), box = (m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  box(red, 2.5, 1.05, 10.6, 0, 0.95, 0); box(glass, 2.46, 0.95, 10.4, 0, 1.93, 0); box(cream, 2.52, 0.34, 10.6, 0, 2.5, 0); box(gold, 2.54, 0.06, 10.62, 0, 1.46, 0); for (const z of [-5.25, -3, -1, 1, 3, 5.25]) box(red, 2.5, 0.95, 0.12, 0, 1.93, z);
  for (const e of [-1, 1]) { box(red, 0.08, 0.62, 10.6, e * 1.23, 2.95, 0); box(gold, 0.05, 0.05, 10.6, e * 1.23, 3.29, 0); } box(red, 2.5, 0.62, 0.08, 0, 2.95, -5.27); box(red, 2.5, 0.72, 0.08, 0, 3, 5.27); const shield = box(new THREE.MeshStandardMaterial({ color: 0xbfe3f2, roughness: 0.1, transparent: true, opacity: 0.18, depthWrite: false }), 2.3, 0.5, 0.04, 0, 3.6, 5.25); shield.castShadow = false;
  const wheel = new THREE.CylinderGeometry(0.5, 0.5, 0.32, 18), wheels = []; for (const z of [3.5, -3.3]) for (const e of [-1, 1]) { const w = new THREE.Group(), t = new THREE.Mesh(wheel, black); t.rotation.z = Math.PI / 2; w.add(t); const hub = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.1), gold); w.add(hub); w.position.set(e * 1.12, 0.5, z); g.add(w); wheels.push(w); }
  for (let n = 0; n < 24; n++) { const s = seatAt(n); box(black, 0.42, 0.1, 0.44, s.x, s.y - 0.14, s.z); box(black, 0.42, 0.5, 0.08, s.x, s.y + 0.12, s.z - 0.24); }
  const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const k = c.getContext('2d'); k.fillStyle = '#f2e6cb'; k.fillRect(0, 0, 1024, 96); k.fillStyle = '#5c1216'; k.font = '700 58px Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(label, 512, 50, 990); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  for (const e of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.6), m); p.position.set(e * 1.265, 0.98, 0.1); p.rotation.y = e * Math.PI / 2; g.add(p); }
  g.userData = { roll: (d) => { for (const w of wheels) w.rotation.x += d / 0.5; } }; return g;
}
/** Up to 24 people sitting on the top deck, drawn at once. */
export class Passengers {
  constructor(bus) { const parts = [[new THREE.CapsuleGeometry(0.17, 0.34, 3, 8), 0.22, 0], [new THREE.SphereGeometry(0.125, 12, 9), 0.66, 0.02], [new THREE.BoxGeometry(0.34, 0.14, 0.46), -0.03, 0.18]]; this.mesh = parts.map(([g, y, z], i) => { const m = new THREE.InstancedMesh(g.translate(0, y, z), new THREE.MeshStandardMaterial({ roughness: 0.85 }), 24); m.count = 0; m.frustumCulled = false; for (let n = 0; n < 24; n++) m.setColorAt(n, new THREE.Color(0xffffff)); m.userData.part = i; bus.add(m); return m; }); }
  /** list: [{ seat, seed }]. */
  seat(list) { const X = new THREE.Matrix4(), C = new THREE.Color(); for (const m of this.mesh) { m.count = list.length; list.forEach((q, i) => { const s = seatAt(q.seat); m.setMatrixAt(i, X.makeTranslation(s.x, s.y, s.z)); m.setColorAt(i, C.set([pick(COATS, q.seed), pick(SKIN, q.seed * 7), 0x1f2937][m.userData.part])); }); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
}
