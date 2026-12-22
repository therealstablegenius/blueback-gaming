/**
 * Drive the real Kansas City streets. Pick a car from the garage (made-up names on the shared Blueback models),
 * then W/S for gas and brake or reverse, A/D to steer, Space for the hand brake. Buildings, trees and poles stop you;
 * traffic stops for you and you stop for traffic. Simple car handling for a game, not a physics engine.
 */
import * as THREE from './three.module.js';
import { makeVehicle } from './kc-vehicles.js';

export const GARAGE = [
  { name: 'Apex GT', kind: 'coupe', color: 0xc8322b, accel: 7, top: 38, steer: 0.55 },
  { name: 'Vanta R', kind: 'fastback', color: 0x9ad43c, accel: 9.5, top: 46, steer: 0.5 },
  { name: 'Crown Executive', kind: 'suv', color: 0x9ca9bf, accel: 5.5, top: 33, steer: 0.5 },
  { name: 'Prospect Hauler', kind: 'pickup', color: 0x1f4e79, accel: 5, top: 31, steer: 0.48 },
];

/** One step of the car: speed from gas/brake, heading from steering, both scaled by dt. Pure, for tests. */
export function stepCar(car, spec, dt, { ahead = 0, turn = 0, brake = false } = {}) {
  let v = car.v + ahead * spec.accel * dt;
  if (ahead < 0 && car.v > 0) v = car.v - 14 * dt; // pressing S while rolling forward brakes first
  v *= Math.exp(-dt * (ahead ? 0.08 : 0.45)); if (brake) v *= Math.exp(-dt * 5);
  v = Math.max(-8, Math.min(spec.top, v));
  const yaw = car.yaw + Math.tan(turn * spec.steer) * v / 2.8 * dt;
  return { x: car.x + Math.sin(yaw) * v * dt, z: car.z + Math.cos(yaw) * v * dt, yaw, v };
}

export class Drive {
  /** blocked(x, z, r) → true where the car can't go; cars() → [{x, z}] other vehicles. */
  constructor(scene, { ground, blocked, cars = () => [] }) {
    Object.assign(this, { scene, ground, blocked, cars }); this.pick = 0; this.car = null; this.state = { x: 0, z: 0, yaw: 0, v: 0 };
  }
  get spec() { return GARAGE[this.pick]; }
  choose(i) { this.pick = ((i % GARAGE.length) + GARAGE.length) % GARAGE.length; if (this.car) this.enter(this.state.x, this.state.z, this.state.yaw); }
  enter(x, z, yaw) {
    if (this.car) this.scene.remove(this.car);
    this.car = makeVehicle(this.spec.kind, this.spec.color); this.scene.add(this.car); Object.assign(this.state, { x, z, yaw, v: 0 }); this.place(); return this.car;
  }
  leave() { if (this.car) this.scene.remove(this.car); this.car = null; this.state.v = 0; }
  place() { const s = this.state, g = this.ground(s.x, s.z); this.car.position.set(s.x, g ?? 0, s.z); this.car.rotation.y = s.yaw; }
  /** input: { ahead, turn, brake }. Returns the car's pose. */
  update(dt, input) {
    if (!this.car) return null; const s = this.state, n = stepCar(s, this.spec, dt, input), r = 1.3;
    let hit = this.blocked(n.x, n.z, r);
    if (!hit) for (const o of this.cars()) { const dx = o.x - n.x, dz = o.z - n.z; if (Math.hypot(dx, dz) < 4 && (dx * Math.sin(n.yaw) + dz * Math.cos(n.yaw)) * Math.sign(n.v || 1) > 0) { hit = true; break; } }
    if (hit) { s.v = 0; s.yaw = n.yaw; } else Object.assign(s, n);
    this.place(); return s;
  }
}
