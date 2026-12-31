/**
 * Drive the real Kansas City streets. Pick a car from the garage (made-up names on the shared Blueback models),
 * then W/S for gas and brake or reverse, A/D to steer, Space for the hand brake. Buildings, trees and poles stop you;
 * traffic stops for you and you stop for traffic. Simple car handling for a game, not a physics engine.
 */
import * as THREE from './three.module.js';
import { makeVehicle } from './kc-vehicles.js';
import { rideMesh, sitter } from './kc-rides.js';

export const GARAGE = [
  { name: 'Apex GT', kind: 'coupe', color: 0xc8322b, accel: 7, top: 38, steer: 0.55 },
  { name: 'Vanta R', kind: 'fastback', color: 0x9ad43c, accel: 9.5, top: 46, steer: 0.5 },
  { name: 'Crown Executive', kind: 'suv', color: 0x9ca9bf, accel: 5.5, top: 33, steer: 0.5 },
  { name: 'Prospect Hauler', kind: 'pickup', color: 0x1f4e79, accel: 5, top: 31, steer: 0.48 },
  { name: 'Valkyrie Superbike', kind: 'valkyrie', bike: true, accel: 12, top: 52, steer: 0.42 },
  { name: 'Interceptor Streetfighter', kind: 'interceptor', bike: true, accel: 13, top: 46, steer: 0.48 },
  // Howard's own cars, and two ways to pedal
  { name: 'Howard\u2019s 1983 280ZX', kind: '280zx', mine: true, accel: 9, top: 45, steer: 0.52 },
  { name: 'Howard\u2019s 1981 Trans Am', kind: 'transam', mine: true, accel: 8, top: 43, steer: 0.5 },
  { name: 'Howard\u2019s Escalade ESV', kind: 'escalade', mine: true, accel: 6, top: 37, steer: 0.48 },
  { name: 'Howard\u2019s Challenger', kind: 'challenger', mine: true, accel: 9.5, top: 47, steer: 0.5 },
  { name: 'Bicycle', kind: 'cycle', mine: true, small: true, accel: 2.4, top: 9, steer: 0.45 },
  { name: 'Recumbent bike', kind: 'recumbent', mine: true, small: true, accel: 2.6, top: 11.5, steer: 0.4 },
];

/** You, on a motorcycle: helmet, jacket, hands on the bars and boots on the pegs. */
export function rider() {
  const g = new THREE.Group(), cloth = new THREE.MeshStandardMaterial({ color: 0x17191f, roughness: 0.75 }), denim = new THREE.MeshStandardMaterial({ color: 0x27324a, roughness: 0.9 }), shell = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.25, metalness: 0.3 }), visor = new THREE.MeshStandardMaterial({ color: 0x0a0d12, roughness: 0.1, metalness: 0.6 });
  const limb = (m, r, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), c = new THREE.Mesh(new THREE.CapsuleGeometry(r, A.distanceTo(B), 4, 10), m); c.position.copy(A).lerp(B, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); c.castShadow = true; g.add(c); };
  limb(cloth, 0.19, [0, 0.98, -0.32], [0, 1.4, -0.02]); for (const e of [-1, 1]) { limb(cloth, 0.065, [e * 0.23, 1.42, 0], [e * 0.3, 1.2, 0.22]); limb(cloth, 0.055, [e * 0.3, 1.2, 0.22], [e * 0.3, 1.04, 0.48]); limb(denim, 0.09, [e * 0.13, 0.9, -0.32], [e * 0.24, 0.82, 0.08]); limb(denim, 0.07, [e * 0.24, 0.82, 0.08], [e * 0.2, 0.42, -0.22]); }
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), shell); helmet.position.set(0, 1.68, 0.08); helmet.castShadow = true; const face = new THREE.Mesh(new THREE.SphereGeometry(0.172, 18, 8, 0, Math.PI, 1.15, 0.7), visor); face.position.copy(helmet.position); g.add(helmet, face); return g;
}

/** One step of the car: speed from gas/brake, heading from steering, both scaled by dt. Pure, for tests.
 *  A spec may carry its own wheelbase, brake strength and reverse top (the trip vehicles do —
 *  kc-trip-routes.js); absent, the numbers are the ones this step has always run on. */
export function stepCar(car, spec, dt, { ahead = 0, turn = 0, brake = false } = {}) {
  let v = car.v + ahead * spec.accel * dt;
  if (ahead < 0 && car.v > 0) v = car.v - (spec.brake ?? 14) * dt; // pressing S while rolling forward brakes first
  v *= Math.exp(-dt * (ahead ? 0.08 : 0.45)); if (brake) v *= Math.exp(-dt * 5);
  v = Math.max(-(spec.reverseTop ?? 8), Math.min(spec.top, v));
  const yaw = car.yaw + Math.tan(turn * spec.steer) * v / (spec.wheelbase ?? 2.8) * dt;
  return { x: car.x + Math.sin(yaw) * v * dt, z: car.z + Math.cos(yaw) * v * dt, yaw, v };
}

export class Drive {
  /** blocked(x, z, r) → true where the car can't go; cars() → [{x, z}] other vehicles.
   *  surface(x, z, spec) → the terrain-physics response under the vehicle (kc-terrain-physics.js):
   *  the same ground rules in Kansas City, on the corridor and in St. Louis. */
  constructor(scene, { ground, blocked, cars = () => [], surface = null }) {
    Object.assign(this, { scene, ground, blocked, cars, surface }); this.pick = 0; this.car = null; this.state = { x: 0, z: 0, yaw: 0, v: 0 }; this.terrain = null;
  }
  get spec() { return this.custom || GARAGE[this.pick]; }
  /** Drive a spec that is not in the garage (the trip vehicles), or hand the wheel back to the garage. */
  useSpec(spec) { this.custom = spec || null; if (this.car) this.enter(this.state.x, this.state.z, this.state.yaw); }
  choose(i) { this.custom = null; this.pick = ((i % GARAGE.length) + GARAGE.length) % GARAGE.length; if (this.car) this.enter(this.state.x, this.state.z, this.state.yaw); }
  enter(x, z, yaw) {
    if (this.car) this.scene.remove(this.car);
    this.car = this.spec.build ? this.spec.build() : this.spec.mine ? rideMesh(this.spec.kind, { seed: 5 }) : makeVehicle(this.spec.kind, this.spec.color); if (this.spec.mine && !this.spec.small) sitter(this.car, 'driver', 5); if (this.spec.bike) (this.car.userData.body || this.car).add(rider()); this.scene.add(this.car); Object.assign(this.state, { x, z, yaw, v: 0 }); this.place(); return this.car;
  }
  leave() { if (this.car) this.scene.remove(this.car); this.car = null; this.state.v = 0; }
  place() { const s = this.state, g = this.ground(s.x, s.z); this.car.position.set(s.x, (g ?? 0) - (this.terrain?.sink || 0), s.z); this.car.rotation.y = s.yaw; }
  /** input: { ahead, turn, brake }. Returns the car's pose. */
  update(dt, input) {
    if (!this.car) return null; const s = this.state;
    const terr = this.surface ? this.surface(s.x, s.z, this.spec) : null; this.terrain = terr;
    const spec = terr ? { ...this.spec, accel: this.spec.accel * terr.traction, top: this.spec.top * terr.top, steer: this.spec.steer * terr.steer } : this.spec;
    let n = stepCar(s, spec, dt, input);
    if (terr && terr.rollDrag) n = { ...n, v: n.v * Math.exp(-dt * terr.rollDrag * Math.min(1, Math.abs(n.v) / 6)) }; // granular rolling resistance, worst at working speeds
    const r = this.spec.radius ?? (this.spec.bike || this.spec.small ? 0.7 : 1.3);
    let hit = this.blocked(n.x, n.z, r);
    if (!hit) for (const o of this.cars()) { const dx = o.x - n.x, dz = o.z - n.z; if (Math.hypot(dx, dz) < 4 && (dx * Math.sin(n.yaw) + dz * Math.cos(n.yaw)) * Math.sign(n.v || 1) > 0) { hit = true; break; } }
    if (hit) { s.v = 0; s.yaw = n.yaw; } else Object.assign(s, n);
    const t = input.turn || 0; this.car.userData?.aero?.update(dt, { v: s.v, steer: t * this.spec.steer, brake: input.brake ? 1 : 0, ridden: true, turn: Math.tan(t * this.spec.steer) * s.v / (this.spec.wheelbase ?? 2.8) }); // the bike leans into the turn
    this.place(); return s;
  }
}
