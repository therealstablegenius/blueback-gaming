/**
 * The stable — horses at every estate, and the countryside to ride them across (real terrain, real GPS).
 *  BREEDS   Arabian stallions and a Thoroughbred run fast · a Quarter Horse does everything · Clydesdales
 *           pull the hay wagon · the Shetland pony and the mini are pets that follow you around.
 *  MISSIONS Hay Run (drive the Clydesdale team and wagon to the crossroads market) · Stallion Sprint
 *           (ride the checkpoint rings against the clock) · The Posse (carry a ledger page to the river
 *           crossing while the county Mounted Patrol rides you down — lose them or get there).
 *  Riders, the team, the wagon and the patrol all stand on the real ground (height(x, z)).
 */
import * as THREE from './three.module.js';
import { buildHuman, animateHuman } from './truth-ave-humans.js';
import { createEquine, animateEquine, poseMountedRider, saddleHorse, releaseEquine } from './estate-equine.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const clamp = THREE.MathUtils.clamp, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** walk / gallop in m/s; role: fast · ride · pull · pet */
export const BREEDS = Object.freeze({
  arabian: { name: 'Arabian stallion', role: 'fast', coat: 0x15110e, mane: 0x050505, scale: 1.0, walk: 4, gallop: 17.5, blurb: 'Fast and fiery. Outruns the Mounted Patrol.' },
  arabianWhite: { name: 'White Arabian stallion', role: 'fast', coat: 0xe9e4da, mane: 0xd8d2c4, scale: 1.0, walk: 4, gallop: 17.5, blurb: 'The grey ghost. Just as quick.' },
  thoroughbred: { name: 'Thoroughbred', role: 'fast', coat: 0x6b3e1f, mane: 0x1a1410, scale: 1.05, walk: 4.2, gallop: 18.5, blurb: 'Bred to race. The fastest in the barn.' },
  quarter: { name: 'Quarter Horse', role: 'ride', coat: 0x8a4a22, mane: 0x3b2516, scale: 0.98, walk: 3.8, gallop: 15, blurb: 'Steady, quick off the mark, good all day.' },
  clydesdale: { name: 'Clydesdale', role: 'pull', coat: 0x5a2f18, mane: 0x1a1410, scale: 1.28, walk: 3.4, gallop: 9, feathers: true, blaze: true, blurb: 'A gentle giant. Pulls the hay wagon in a team of two.' },
  pony: { name: 'Shetland pony', role: 'pet', coat: 0xc9a05a, mane: 0xf1e6c8, scale: 0.55, walk: 2.4, gallop: 6, blurb: 'Biscuit. Follows you around and loves a carrot.' },
  mini: { name: 'Miniature horse', role: 'pet', coat: 0x2a2420, mane: 0xe9e4da, scale: 0.42, walk: 2.2, gallop: 5, blurb: 'Pepper. Small, nosy, everybody\u2019s favorite.' },
});
export const PET_NAMES = { pony: 'Biscuit', mini: 'Pepper' };
export const STABLE = ['arabian', 'arabianWhite', 'thoroughbred', 'quarter', 'clydesdale', 'clydesdale', 'pony', 'mini'];

export function buildHorseBreed(breed, { coat } = {}) {
  const b = BREEDS[breed], g = createEquine(breed, coat === undefined ? b : { ...b, coat });
  Object.assign(g.userData, { kind: 'horse', breed, speed: b.walk * 0.35, name: PET_NAMES[breed] || b.name });
  return g;
}

/** Articulated stance/recovery locomotion. Speed and path remain game-owned. */
export function gait(h, t, speed, opts) { animateEquine(h, t, speed, opts); }

/** The hay wagon: bed, four wheels, the driver's bench, a load of hay; hitched to a pair of Clydesdales. */
export function buildTeam() {
  const g = new THREE.Group(), wood = M(0x7a5232), iron = M(0x2a2d32, { metalness: 0.6 }), hay = M(0xd9b45a, { roughness: 1 });
  const wagon = new THREE.Group(); wagon.position.z = -3.2; g.add(wagon);
  wagon.add(box(1.8, 0.12, 3.4, wood, 0, 1.05, 0));
  for (const sx of [-1, 1]) wagon.add(box(0.08, 0.5, 3.4, wood, 0.9 * sx, 1.35, 0));
  wagon.add(box(1.8, 0.5, 0.08, wood, 0, 1.35, -1.7));
  wagon.add(box(1.4, 0.12, 0.5, wood, 0, 1.75, 1.45)); // bench
  for (let i = 0; i < 6; i++) { const b = box(0.7, 0.45, 0.9, hay, (i % 2 - 0.5) * 0.75, 1.35 + Math.floor(i / 4) * 0.45, -1.0 + (i % 3) * 0.45); wagon.add(b); }
  const wheels = [];
  for (const [x, z, r] of [[-1.0, 1.1, 0.5], [1.0, 1.1, 0.5], [-1.0, -1.2, 0.62], [1.0, -1.2, 0.62]]) { const w = cyl(r, r, 0.1, wood, x, r, z, 14); w.rotation.z = Math.PI / 2; wagon.add(w); wheels.push(w); const hub = cyl(0.12, 0.12, 0.14, iron, x, r, z, 8); hub.rotation.z = Math.PI / 2; wagon.add(hub); }
  wagon.add(box(0.1, 0.1, 2.6, wood, 0, 1.0, 2.9)); // tongue
  const horses = [-0.7, 0.7].map((x) => { const h = buildHorseBreed('clydesdale'); h.position.set(x, 0, 1.2); g.add(h); return h; });
  g.userData = { horses, wheels, bench: new THREE.Vector3(0, 1.85, -1.75) };
  return g;
}

/** A Mounted Patrol officer on a dark horse. */
export function buildMountedOfficer() {
  const g = new THREE.Group(), h = buildHorseBreed('quarter', { coat: 0x1b1714 });
  g.add(h);
  const rider = buildHuman({ height: 1.8, build: 'strong', skin: 0x6b4430, top: 0x1d2a44, jacket: 0x1d2a44, legs: 0x0f172a, shoes: 0x0a0a0a, hair: 0x120d0a });
  g.add(rider);
  const rig = rider.userData.rig;
  const hat = cyl(0.13, 0.16, 0.10, M(0x0f172a), 0, .22, 0, 12); hat.name='police-cap'; rig.head.add(hat);
  const badge = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf5d58a })); badge.position.set(-.09,.22,.14); rig.chestJ.add(badge);
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3b82f6 })); light.position.set(.25, .08, -.08); rig.chestJ.add(light);
  g.userData = { horse: h, rider, light, x: 0, z: 0, yaw: 0, v: 0 };
  saddleHorse(h, true); poseMountedRider(rider, h, 0);
  return g;
}

/**
 * Missions from an estate. Targets are placed out in the real countryside by bearing and distance;
 * the ground under them is real, and the GPS readout shows where you are.
 *  kind: 'wagon' (Clydesdale team) · 'sprint' (checkpoint rings) · 'posse' (Mounted Patrol chase)
 */
export const HORSE_MISSIONS = Object.freeze([
  { id: 'hay', kind: 'wagon', name: 'HAY RUN', reward: 150, needs: 'clydesdale', bearing: 2.2, dist: 2600, time: 600,
    brief: 'Hitch the Clydesdales and drive a load of hay down to the crossroads market before it closes. Slow and steady — they pull, they don\u2019t race.' },
  { id: 'sprint', kind: 'sprint', name: 'STALLION SPRINT', reward: 100, needs: 'fast', bearing: 0.6, dist: 900, rings: 6, time: 240,
    brief: 'Six rings across the fields. Take a fast horse (an Arabian or the Thoroughbred) and ride them in order against the clock.' },
  { id: 'posse', kind: 'posse', name: 'THE POSSE', reward: 250, needs: 'any', bearing: 4.0, dist: 5200, time: 900,
    brief: 'A page fell out of Howard\u2019s ledger with your name on it, and the county Mounted Patrol wants it back. Ride it to the river crossing. Lose them or get there — if they ride alongside you for two seconds, you\u2019re caught.' },
]);

export class MountedPatrol {
  constructor(scene, ground) { this.scene = scene; this.ground = ground; this.units = []; this.close = 0; }
  spawn(x, z, yaw, n = 3) {
    this.clear();
    for (let i = 0; i < n; i++) {
      const u = buildMountedOfficer(), a = yaw + Math.PI + (i - (n - 1) / 2) * 0.35, d = 260 + i * 60;
      Object.assign(u.userData, { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, yaw, v: 0, top: 15.6 + i * 0.25 });
      this.scene.add(u); this.units.push(u);
    }
    this.close = 0;
  }
  clear() { for (const u of this.units) { this.scene.remove(u); releaseEquine(u.userData.horse); } this.units.length = 0; }
  /** Returns { caught, nearest } */
  update(dt, t, px, pz, pSpeed) {
    let nearest = Infinity, alongside = false;
    for (const u of this.units) {
      const s = u.userData, dx = px - s.x, dz = pz - s.z, d = Math.hypot(dx, dz);
      nearest = Math.min(nearest, d);
      const want = Math.atan2(dx, dz); s.yaw += wrap(want - s.yaw) * Math.min(1, dt * 2.2);
      const target = d < 6 ? Math.min(s.top, pSpeed + 0.5) : s.top; s.v += clamp(target - s.v, -6 * dt, 4 * dt);
      s.x += Math.sin(s.yaw) * s.v * dt; s.z += Math.cos(s.yaw) * s.v * dt;
      u.position.set(s.x, this.ground(s.x, s.z), s.z); u.rotation.y = s.yaw;
      gait(s.horse, t, s.v); animateHuman(s.rider, dt, 0, 0.4); poseMountedRider(s.rider, s.horse, s.v);
      u.userData.light.visible = Math.floor(t * 4) % 2 === 0;
      if (d < 4.5) alongside = true;
    }
    this.close = alongside ? this.close + dt : Math.max(0, this.close - dt * 2);
    return { caught: this.close > 2, nearest };
  }
}

/**
 * The county Mounted Police on their beat: two officers ride a slow loop around the estate grounds
 * (outside the lawn fence), tip a hat when you pass, and turn back into a chase when you're wanted.
 * route: [[localX, localZ], ...] around the estate; x0/z0 = the estate's world origin.
 */
export class PatrolBeat {
  constructor(scene, ground, route) { this.scene = scene; this.ground = ground; this.route = route; this.units = []; this.at = null; }
  place(x0, z0) {
    this.clear(); this.at = [x0, z0];
    const L = this.route.length;
    for (let i = 0; i < 2; i++) {
      const u = buildMountedOfficer(); u.userData.light.visible = false;
      Object.assign(u.userData, { leg: (i * Math.floor(L / 2)) % L, f: 0, v: 3.2, x: x0 + this.route[(i * Math.floor(L / 2)) % L][0], z: z0 + this.route[(i * Math.floor(L / 2)) % L][1], yaw: 0, greeted: -99 });
      this.scene.add(u); this.units.push(u);
    }
  }
  clear() { for (const u of this.units) { this.scene.remove(u); releaseEquine(u.userData.horse); } this.units.length = 0; this.at = null; }
  set visible(v) { for (const u of this.units) u.visible = v; }
  /** Returns the officer within `r` of (px, pz), if any (for a greeting). */
  update(dt, t, px, pz, r = 12) {
    if (!this.at) return null; let near = null;
    for (const u of this.units) {
      const s = u.userData, [tx, tz] = this.route[(s.leg + 1) % this.route.length], wx = this.at[0] + tx, wz = this.at[1] + tz;
      const dx = wx - s.x, dz = wz - s.z, d = Math.hypot(dx, dz);
      if (d < 3) s.leg = (s.leg + 1) % this.route.length;
      s.yaw += wrap(Math.atan2(dx, dz) - s.yaw) * Math.min(1, dt * 1.5);
      s.x += Math.sin(s.yaw) * s.v * dt; s.z += Math.cos(s.yaw) * s.v * dt;
      u.position.set(s.x, this.ground(s.x, s.z), s.z); u.rotation.y = s.yaw;
      gait(s.horse, t, s.v); animateHuman(s.rider, dt, 0, 0); poseMountedRider(s.rider, s.horse, s.v);
      if (Math.hypot(px - s.x, pz - s.z) < r && t - s.greeted > 60) { s.greeted = t; near = u; }
    }
    return near;
  }
}
/** The beat: a loop outside the lawn fence (local metres). */
export const BEAT_ROUTE = Object.freeze([[-265, 230], [290, 230], [290, 0], [-265, 0]]);

/** A ring checkpoint (sprint) or a finish marker (hay market, river crossing) planted on the real ground. */
export function buildMarker(label, color = 0xf5b942, ring = false) {
  const g = new THREE.Group();
  if (ring) { const t = new THREE.Mesh(new THREE.TorusGeometry(5, 0.35, 10, 40), new THREE.MeshBasicMaterial({ color })); t.position.y = 5.5; g.add(t); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(ring ? 0.25 : 2.5, ring ? 0.25 : 2.5, 80, 12, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 40; g.add(beam);
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = '700 44px system-ui'; const w = Math.ceil(x.measureText(label).width) + 40; c.width = w; c.height = 70; x.font = '700 44px system-ui';
  x.fillStyle = 'rgba(8,11,18,.85)'; x.fillRect(0, 0, w, 70); x.fillStyle = '#' + color.toString(16).padStart(6, '0'); x.textBaseline = 'middle'; x.fillText(label, 20, 37);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true })); s.scale.set(w / 18, 70 / 18, 1); s.position.y = ring ? 14 : 22; g.add(s);
  return g;
}
