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
import { AERO, aeroModel, buildAero } from './aero-vehicles.js';
/** Parked spot number → a vehicle from the space-program garage. */
export const AERO_SPOTS = { 1: 'orbiter', 3: 'crewcab', 4: 'dually', 5: 'valkyrie', 8: 'interceptor' };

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

/** Street bike: same 6-DOF core underneath, two visible wheels, leans into turns. */
export function buildBike(color = 0xb02222) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.5, metalness: 0.7 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, roughness: 0.15, metalness: 1 });
  const tire = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.9 });
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.9), paint); tank.position.set(0, 0.98, 0.2);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.7), dark); seat.position.set(0, 1.0, -0.45);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.32, 1.4), dark); frame.position.set(0, 0.66, -0.05);
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.5), chrome); engine.position.set(0, 0.55, 0.1);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), chrome); fork.position.set(0, 0.78, 0.86); fork.rotation.x = -0.4;
  const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), chrome); bars.rotation.z = Math.PI / 2; bars.position.set(0, 1.2, 0.68);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 8), chrome); pipe.rotation.x = Math.PI / 2; pipe.position.set(0.22, 0.42, -0.5);
  body.add(tank, seat, frame, engine, fork, bars, pipe);
  const spin = [];
  for (const z of [1.02, -0.88]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 18), tire); w.rotation.z = Math.PI / 2; const hub = new THREE.Group(); hub.position.set(0, 0.34, z); hub.add(w); body.add(hub); spin.push(hub); }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3d6 })); head.position.set(0, 1.05, 1.0);
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2020, emissiveIntensity: 2.5 });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.04), tailMat); tail.position.set(0, 0.98, -0.82);
  body.add(head, tail);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // The physics core positions four hardpoint wheels; a bike keeps them as invisible markers.
  const wheels = [0, 1, 2, 3].map(() => { const m = new THREE.Object3D(); g.add(m); return m; });
  Object.assign(g.userData, { wheels, tailMat, bike: true, body, spin });
  return g;
}

/** A Life Guard's horse: capsule body, four hinged legs, neck, head, mane and tail, a red saddle blanket and a hidden rider. */
export function buildHorse(color = 0x1d1713) {
  const g = new THREE.Group();
  const hide = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0d0a08, roughness: 0.7 });
  const blanket = new THREE.MeshStandardMaterial({ color: 0x9e1b22, roughness: 0.7 });
  const coat = new THREE.MeshStandardMaterial({ color: 0x1b2a55, roughness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd8b04a, roughness: 0.3, metalness: 0.8 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 1.25, 4, 10), hide); body.rotation.x = Math.PI / 2; body.position.y = 1.45; g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.95, 8), hide); neck.position.set(0, 1.95, 0.95); neck.rotation.x = 0.55; g.add(neck);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.7), hide); head.position.set(0, 2.2, 1.4); head.rotation.x = 0.35; g.add(head);
  for (const x of [-0.1, 0.1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), hide); ear.position.set(x, 2.45, 1.2); g.add(ear); }
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.7), dark); mane.position.set(0, 2.2, 0.8); mane.rotation.x = 0.55; g.add(mane);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.03, 0.9, 6), dark); tail.position.set(0, 1.35, -1.25); tail.rotation.x = -0.35; g.add(tail);
  const sad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.8), blanket); sad.position.set(0, 1.93, 0.05); g.add(sad);
  const legs = [];
  for (const [x, z] of [[-0.24, 0.72], [0.24, 0.72], [-0.24, -0.72], [0.24, -0.72]]) {
    const pivot = new THREE.Group(); pivot.position.set(x, 1.2, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 1.2, 6), hide); leg.position.y = -0.6; pivot.add(leg);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.1, 6), dark); hoof.position.y = -1.18; pivot.add(hoof);
    g.add(pivot); legs.push(pivot);
  }
  const rider = new THREE.Group(); rider.visible = false; rider.position.set(0, 2.0, 0.05);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.85, 10), coat); torso.position.y = 0.5; rider.add(torso);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), brass); helm.position.y = 1.08; rider.add(helm);
  g.add(rider);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.wheels = []; g.userData.legs = legs; g.userData.rider = rider; g.userData.horse = true;
  return g;
}
export const HORSE_COLORS = [0x1d1713, 0x6b4a2f, 0xb9b2a6];
const HORSE_TOP = 14; // m/s: a gallop
export const gaitName = (v) => { const a = Math.abs(v); return a < 0.5 ? 'STANDING' : a < 3 ? 'WALK' : a < 7 ? 'TROT' : a < 11 ? 'CANTER' : 'GALLOP'; };
const BIKE_COLORS = [0xb02222, 0x111111, 0xf5b942, 0x2d5a8a, 0xd9dbe0];

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class VehicleSystem {
  constructor(scene) {
    this.scene = scene; this.cars = []; this.driving = null; this.stall = 0; this.field = 0;
    // Every third parked spot is a motorcycle, parked beside the curb; both steal the same way (V).
    PARKED_SPOTS.forEach(([x, z, yaw], i) => {
      if (AERO_SPOTS[i]) this.add(x, z, yaw, undefined, AERO[AERO_SPOTS[i]].family, AERO_SPOTS[i]);
      else if (i % 3 === 2) this.add(x, z, yaw, BIKE_COLORS[(i / 3 | 0) % BIKE_COLORS.length], 'bike');
      else this.add(x, z, yaw, [0x6b1d1d, 0x2b3a55, 0xd9dbe0, 0x3d4a3a, 0x8a8f96, 0x101418][this.cars.length % 6]);
    });
    this._near = [];
  }
  add(x, z, yaw, color, kind = 'car', model = null) {
    const spec = aeroModel(model); if (spec) { kind = spec.family; color = Number.isFinite(color) ? color : spec.color; }
    // procedural PBR muscle car (clearcoat) or street bike, both driven by the 6-DOF aerospace vehicle core
    const bike = kind === 'bike', horse = kind === 'horse';
    const mesh = spec ? buildAero(model, color) : horse ? buildHorse(color) : bike ? buildBike(color) : createProceduralMuscleCar({ paintColor: color }).root; mesh.position.set(x, horse ? 0 : 0.023, z); mesh.rotation.y = yaw; this.scene.add(mesh);
    const car = { mesh, x, z, yaw, v: 0, kind, model: spec ? model : null, color, hw: spec ? spec.W / 2 : horse ? 0.5 : bike ? 0.4 : 0.95, hl: spec ? spec.L / 2 : horse ? 1.3 : bike ? 1.15 : 2.3, ridden: 0, phase: 0, collider: { minX: 0, maxX: 0, minZ: 0, maxZ: 0, maxY: 1.8, vx: 0, vz: 0, tag: 'PARKED' } };
    this.updateCollider(car); this.cars.push(car); return car;
  }
  updateCollider(car) {
    const c = Math.abs(Math.cos(car.yaw)), s = Math.abs(Math.sin(car.yaw)), hx = car.hw * c + car.hl * s, hz = car.hw * s + car.hl * c;
    Object.assign(car.collider, { minX: car.x - hx, maxX: car.x + hx, minZ: car.z - hz, maxZ: car.z + hz, vx: Math.sin(car.yaw) * car.v, vz: Math.cos(car.yaw) * car.v });
  }
  /** Call every frame: canopies and tailgates move, thrusters burn out and brakes cool on the ones you left. */
  idle(dt) { for (const c of this.cars) if (c.model && c !== this.driving && c.shutIn !== undefined && c.shutIn > -3) { c.shutIn -= dt; if (c.shutIn < 0) c.mesh.userData.aero.opened = false; c.mesh.userData.aero.update(dt, {}); } }
  remove(car) { this.cars = this.cars.filter((c) => c !== car); this.scene.remove(car.mesh); car.mesh.traverse((o) => o.isMesh && o.geometry.dispose()); }
  /** Move a car somewhere else in one go (the ride panel). */
  place(car, x, z, yaw) { Object.assign(car, { x, z, yaw, v: 0, yaw0: yaw }); car.phys?.setPose(x, z, yaw); car.mesh.position.set(x, 0.023, z); car.mesh.rotation.set(0, yaw, 0); this.updateCollider(car); }
  /** Parked/abandoned cars are solid to a runner on foot. */
  colliders() { return this.cars.filter((c) => c !== this.driving).map((c) => c.collider); }
  nearest(px, pz, r = 3.4) { let best = null, d0 = r; for (const c of this.cars) { const d = Math.hypot(c.x - px, c.z - pz); if (d < d0) { d0 = d; best = c; } } return best; }
  enter(car) {
    this.driving = car; car.v = 0; this.stall = 0;
    if (car.kind === 'horse') { car.mesh.userData.rider.visible = true; return; } // a horse has no engine core
    const spec = aeroModel(car.model); if (spec) car.mesh.userData.aero.opened = false;
    car.phys = new AerospaceVehicleCore({ hardpoints: CAR_HARDPOINTS, ...(spec ? { topSpeed: spec.top, engineTorque: spec.pull } : {}) }); car.phys.setPose(car.x, car.z, car.yaw);
  }
  /** Returns a safe spot beside the driver's door. */
  exit(isFree) {
    const car = this.driving; if (!car) return null;
    this.driving = null; car.v = 0; this.updateCollider(car); if (car.model) { car.mesh.userData.aero.opened = true; car.shutIn = 6; } // canopy up, tailgate down
    if (car.kind === 'horse') { car.mesh.userData.rider.visible = false; for (const l of car.mesh.userData.legs) l.rotation.x = 0; }
    const lx = Math.cos(car.yaw), lz = -Math.sin(car.yaw);
    for (const side of [1, -1]) { const x = car.x + lx * 2.3 * side, z = car.z + lz * 2.3 * side; if (isFree(x, z)) return { x, z }; }
    return { x: car.x - Math.sin(car.yaw) * 3.6, z: car.z - Math.cos(car.yaw) * 3.6 };
  }
  /** A horse: simple gaits (walk to gallop), turns even when slow, stops dead at walls, legs swing with speed. */
  rideHorse(dt, input, spatialIndex, dynamic) {
    const car = this.driving, th = input.throttle;
    const target = th > 0 ? HORSE_TOP * Math.min(1, th) : th < 0 ? -2 : 0;
    car.v += (target - car.v) * Math.min(1, dt * (Math.abs(target) > Math.abs(car.v) ? 1.5 : 3.5));
    if (Math.abs(car.v) < 0.05 && target === 0) car.v = 0;
    car.yaw -= input.steer * dt * 1.7 * Math.min(1, 0.35 + Math.abs(car.v) / 5) / (1 + Math.max(0, Math.abs(car.v) - 6) * 0.09);
    const ox = car.x, oz = car.z, nx = ox + Math.sin(car.yaw) * car.v * dt, nz = oz + Math.cos(car.yaw) * car.v * dt;
    const sg = Math.sign(car.v || 1), fx = nx + Math.sin(car.yaw) * car.hl * sg, fz = nz + Math.cos(car.yaw) * car.hl * sg;
    const list = spatialIndex.queryRadius(nx, nz, 8, this._near).concat(dynamic, this.colliders());
    let hit = false;
    for (const c of list) {
      if (c === car.collider) continue;
      for (const p of [[fx, fz], [nx, nz]]) if (p[0] > c.minX - 0.5 && p[0] < c.maxX + 0.5 && p[1] > c.minZ - 0.5 && p[1] < c.maxZ + 0.5 && (c.maxY || 20) > 0.4) hit = true;
      if (hit) break;
    }
    if (hit) { this.lastImpact = Math.abs(car.v) * 0.7; car.v = -car.v * 0.15; } else { car.x = nx; car.z = nz; car.ridden += Math.abs(car.v) * dt; }
    car.phase += Math.abs(car.v) * dt * 1.25;
    const u = car.mesh.userData, amp = Math.min(0.85, Math.abs(car.v) / 9), bob = Math.abs(car.v) > 0.5 ? Math.abs(Math.sin(car.phase)) * 0.07 * Math.min(1, Math.abs(car.v) / 8) : 0;
    u.legs.forEach((l, i) => { l.rotation.x = Math.sin(car.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * amp; });
    car.mesh.position.set(car.x, bob, car.z); car.mesh.rotation.y = car.yaw;
    this.updateCollider(car);
  }
  /** input {throttle,-1..1 steer, handbrake}; obstacles(x,z,r) → collider list; howardDist */
  drive(dt, input, spatialIndex, dynamic, howardDist) {
    const car = this.driving; if (!car) return;
    if (car.kind === 'horse') return this.rideHorse(dt, input, spatialIndex, dynamic);
    // Howard's field: inside 15 m for 1.5 s and the engine dies for 4 s.
    this.field = howardDist < 15 ? this.field + dt : 0;
    if (this.field > 1.5 && this.stall <= 0) this.stall = 4;
    if (this.stall > 0) this.stall -= dt;
    const P = car.phys || (this.enter(car), car.phys), vLong = P.forwardSpeed;
    // W: throttle (or brake when rolling backwards); S: brake, then reverse once stopped
    const f = this.stall > 0 ? Math.min(0, input.throttle) : input.throttle;
    const spec = aeroModel(car.model), boost = !!(spec && input.boost && f > 0 && vLong > 3); // SHIFT: thrusters
    if (spec) { P.topSpeed = spec.top * (boost ? 1.12 : 1); P.engineTorque = spec.pull * (boost ? spec.thrust : 1); }
    P.controls.throttle = f > 0 ? (vLong < -1 ? 0 : f) : (f < 0 && vLong < 1 ? f * 0.6 : 0);
    P.controls.brake = f < 0 && vLong >= 1 ? -f : f > 0 && vLong < -1 ? f : 0;
    P.controls.steer = -input.steer; P.controls.handbrake = input.handbrake ? 1 : 0;
    const px = P.x, pz = P.z;
    P.dryD ??= P.pacejka.D; P.pacejka.D = P.dryD * (this.grip ?? 1); // the real street under the tires
    P.step(dt);
    const yaw = P.yaw, sg = Math.sign(P.forwardSpeed || 1), nx = P.x, nz = P.z;
    const front = { x: nx + Math.sin(yaw) * car.hl * sg, z: nz + Math.cos(yaw) * car.hl * sg };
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
    if (spec) car.mesh.userData.aero.update(dt, { v: car.v, steer: P.wheels[0][0], brake: Math.max(P.controls.brake, P.controls.handbrake), boost, ridden: true, turn: dt > 0 ? wrap(car.yaw - (car.yaw0 ?? car.yaw)) / dt : 0 });
    car.yaw0 = car.yaw;
    if (car.kind === 'bike' && !spec) { // lean into the turn, spin the two real wheels
      const u = car.mesh.userData, lean = THREE.MathUtils.clamp(input.steer * Math.min(1, Math.abs(car.v) / 12) * 0.42, -0.42, 0.42);
      u.body.rotation.z += (lean - u.body.rotation.z) * Math.min(1, dt * 6);
      for (const h of u.spin) h.rotation.x += car.v * dt / 0.34;
    }
    this.updateCollider(car);
    void rayAABB;
  }
}
