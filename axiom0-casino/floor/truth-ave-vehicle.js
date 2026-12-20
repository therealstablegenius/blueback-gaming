/**
 * Truth Ave Relay — steal a car.
 * Walk up to any car (traffic stops for a runner in the lane) or a parked one and press V.
 * Arcade driving: throttle, brake/reverse, speed-scaled steering, handbrake slide (Space);
 * buildings, the train and other cars bounce you; chase camera behind the car.
 * Howard's 11500K field stalls the engine when he gets close. Tasks are done on foot.
 */
import * as THREE from './three.module.js';
import { rayAABB } from './truth-ave-core.js';
import { PARKED_SPOTS } from './truth-ave-atlas.js';
import { createProceduralMuscleCar, CAR_HARDPOINTS } from './truth-ave-musclecar.js';
import { AerospaceVehicleCore } from './truth-ave-carphysics.js';

export function buildCar(color = 0x2b3a55) {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.65 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0c1118, roughness: 0.06, metalness: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.82, 4.5), paint); body.position.y = 0.72;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.66, 2.3), glass); cabin.position.set(0, 1.45, -0.2);
  g.add(body, cabin);
  const tire = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  const wheels = [];
  for (const [x, z] of [[-0.92, 1.45], [0.92, 1.45], [-0.92, -1.45], [0.92, -1.45]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14), tire); w.rotation.z = Math.PI / 2; w.position.set(x, 0.36, z); g.add(w); wheels.push(w);
  }
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.06), new THREE.MeshBasicMaterial({ color: 0xfff3d6 })); head.position.set(0, 0.85, 2.26);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.06), new THREE.MeshBasicMaterial({ color: 0xff2a2a })); tail.position.set(0, 0.85, -2.26);
  g.add(head, tail);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.wheels = wheels;
  return g;
}

export { PARKED_SPOTS };

export class VehicleSystem {
  constructor(scene) {
    this.scene = scene; this.cars = []; this.driving = null; this.stall = 0; this.field = 0;
    for (const [x, z, yaw] of PARKED_SPOTS) this.add(x, z, yaw, [0x6b1d1d, 0x2b3a55, 0xd9dbe0, 0x3d4a3a, 0x8a8f96, 0x101418][this.cars.length % 6]);
    this._near = [];
  }
  add(x, z, yaw, color) {
    // procedural PBR muscle car (clearcoat), driven by the 6-DOF aerospace vehicle core
    const mesh = createProceduralMuscleCar({ paintColor: color }).root; mesh.position.set(x, 0.023, z); mesh.rotation.y = yaw; this.scene.add(mesh);
    const car = { mesh, x, z, yaw, v: 0, collider: { minX: 0, maxX: 0, minZ: 0, maxZ: 0, maxY: 1.8, vx: 0, vz: 0, tag: 'PARKED' } };
    this.updateCollider(car); this.cars.push(car); return car;
  }
  updateCollider(car) {
    const c = Math.abs(Math.cos(car.yaw)), s = Math.abs(Math.sin(car.yaw)), hx = 0.95 * c + 2.3 * s, hz = 0.95 * s + 2.3 * c;
    Object.assign(car.collider, { minX: car.x - hx, maxX: car.x + hx, minZ: car.z - hz, maxZ: car.z + hz, vx: Math.sin(car.yaw) * car.v, vz: Math.cos(car.yaw) * car.v });
  }
  /** Parked/abandoned cars are solid to a runner on foot. */
  colliders() { return this.cars.filter((c) => c !== this.driving).map((c) => c.collider); }
  nearest(px, pz, r = 3.4) { let best = null, d0 = r; for (const c of this.cars) { const d = Math.hypot(c.x - px, c.z - pz); if (d < d0) { d0 = d; best = c; } } return best; }
  enter(car) {
    this.driving = car; car.v = 0; this.stall = 0;
    car.phys = new AerospaceVehicleCore({ hardpoints: CAR_HARDPOINTS }); car.phys.setPose(car.x, car.z, car.yaw);
  }
  /** Returns a safe spot beside the driver's door. */
  exit(isFree) {
    const car = this.driving; if (!car) return null;
    this.driving = null; car.v = 0; this.updateCollider(car);
    const lx = Math.cos(car.yaw), lz = -Math.sin(car.yaw);
    for (const side of [1, -1]) { const x = car.x + lx * 2.3 * side, z = car.z + lz * 2.3 * side; if (isFree(x, z)) return { x, z }; }
    return { x: car.x - Math.sin(car.yaw) * 3.6, z: car.z - Math.cos(car.yaw) * 3.6 };
  }
  /** input {throttle,-1..1 steer, handbrake}; obstacles(x,z,r) → collider list; howardDist */
  drive(dt, input, spatialIndex, dynamic, howardDist) {
    const car = this.driving; if (!car) return;
    // Howard's field: inside 15 m for 1.5 s and the engine dies for 4 s.
    this.field = howardDist < 15 ? this.field + dt : 0;
    if (this.field > 1.5 && this.stall <= 0) this.stall = 4;
    if (this.stall > 0) this.stall -= dt;
    const P = car.phys || (this.enter(car), car.phys), vLong = P.forwardSpeed;
    // W: throttle (or brake when rolling backwards); S: brake, then reverse once stopped
    const f = this.stall > 0 ? Math.min(0, input.throttle) : input.throttle;
    P.controls.throttle = f > 0 ? (vLong < -1 ? 0 : f) : (f < 0 && vLong < 1 ? f * 0.6 : 0);
    P.controls.brake = f < 0 && vLong >= 1 ? -f : f > 0 && vLong < -1 ? f : 0;
    P.controls.steer = -input.steer; P.controls.handbrake = input.handbrake ? 1 : 0;
    const px = P.x, pz = P.z;
    P.step(dt);
    const yaw = P.yaw, sg = Math.sign(P.forwardSpeed || 1), nx = P.x, nz = P.z;
    const front = { x: nx + Math.sin(yaw) * 2.3 * sg, z: nz + Math.cos(yaw) * 2.3 * sg };
    const list = spatialIndex.queryRadius(nx, nz, 8, this._near).concat(dynamic, this.colliders());
    let hit = false;
    for (const c of list) {
      if (c === car.collider) continue;
      for (const p of [front, { x: nx, z: nz }]) if (p.x > c.minX - 0.8 && p.x < c.maxX + 0.8 && p.z > c.minZ - 0.8 && p.z < c.maxZ + 0.8 && (c.maxY || 20) > 0.4) hit = true;
      if (hit) break;
    }
    if (hit) { this.lastImpact = Math.abs(P.forwardSpeed); P.bounce(px, pz); }
    car.x = P.x; car.z = P.z; car.yaw = P.yaw; car.v = P.forwardSpeed;
    P.syncThreeMesh(car.mesh, car.mesh.userData.wheels);
    this.updateCollider(car);
    void rayAABB;
  }
}
