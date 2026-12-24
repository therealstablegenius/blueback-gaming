// CITY LIFE (3D) — people, children and pets on the streets, 24/7, from the households in city-life-core.js.
import * as THREE from './three.module.js';
import { makeHouseholds, streetCast, walkerTarget, snapshot } from './city-life-core.js';

export class CityLife {
  constructor(scene, atlas, { seed = 11, apartments = 600 } = {}) {
    this.scene = scene; this.atlas = atlas; this.seed = seed; this.group = new THREE.Group(); scene.add(this.group);
    this.households = makeHouseholds(seed, apartments); this.walkers = []; this.hour = -1; this.acc = 0; this.near = null;
    const mats = [0x8a5a3a, 0xc0875a, 0x5a3a28, 0xe0b080, 0x6b4430];
    this.skin = mats.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
    this.cloth = [0x2a3a6a, 0x6a2a2a, 0x2a5a4a, 0x5a4a2a, 0x4a2a5a, 0x333333, 0xb0602a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
    this.petMat = { dog: new THREE.MeshStandardMaterial({ color: 0x5a3a20 }), cat: new THREE.MeshStandardMaterial({ color: 0x555555 }), bird: new THREE.MeshStandardMaterial({ color: 0xf0c020 }) };
  }
  _person(p, i) {
    const g = new THREE.Group(), s = p.role === 'child' ? 0.62 : p.role === 'grandparent' ? 0.92 : 1;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.28 * s, 0.95 * s, 8), this.cloth[i % this.cloth.length]); body.position.y = 0.95 * s; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17 * s, 8, 8), this.skin[i % this.skin.length]); head.position.y = 1.62 * s; g.add(head);
    g.userData.person = p; return g;
  }
  _pet(pet) {
    const g = new THREE.Group(), m = this.petMat[pet.type] || this.petMat.dog, big = pet.type === 'dog';
    const body = new THREE.Mesh(new THREE.BoxGeometry(big ? 0.7 : 0.45, big ? 0.38 : 0.26, 0.26), m); body.position.y = big ? 0.42 : 0.2; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), m); head.position.set(big ? 0.42 : 0.28, big ? 0.55 : 0.28, 0); g.add(head);
    g.userData.pet = pet; return g;
  }
  _pickSegment(px, pz) {
    const segs = this.atlas.roadSegments; if (!segs.length) return null;
    for (let tries = 0; tries < 40; tries++) { const s = segs[Math.floor(Math.random() * segs.length)]; const mx = (s.x1 + s.x2) / 2, mz = (s.z1 + s.z2) / 2; if (Math.hypot(mx - px, mz - pz) < 240 && Math.hypot(s.x2 - s.x1, s.z2 - s.z1) > 6) return s; }
    return null;
  }
  _spawn(group, px, pz) {
    const s = this._pickSegment(px, pz); if (!s) return null;
    const w = new THREE.Group(); const t = Math.random(), off = (s.width || 8) / 2 + 1.2 + Math.random() * 1.5, dx = s.x2 - s.x1, dz = s.z2 - s.z1, len = Math.hypot(dx, dz) || 1;
    group.people.forEach((p, i) => { const f = this._person(p, i + group.household.length); f.position.set(i * 0.7, 0, 0); w.add(f); });
    group.pets.forEach((pt, i) => { const f = this._pet(pt); f.position.set(-0.8 - i * 0.6, 0, 0.5); w.add(f); });
    const nx = -dz / len, nz = dx / len; w.userData = { s, t, dir: Math.random() < 0.5 ? 1 : -1, off, nx, nz, len, speed: 1.1 + Math.random() * 0.5, group, phase: Math.random() * 6 };
    this.group.add(w); return w;
  }
  _place(w) {
    const u = w.userData, s = u.s, x = s.x1 + (s.x2 - s.x1) * u.t + u.nx * u.off, z = s.z1 + (s.z2 - s.z1) * u.t + u.nz * u.off;
    w.position.set(x, 0, z); w.rotation.y = Math.atan2((s.x2 - s.x1) * u.dir, (s.z2 - s.z1) * u.dir) - Math.PI / 2 + Math.PI; // face direction of travel
  }
  /** `hour` 0–23 (the city's clock). Keeps the street populated; rebuilds the cast when the hour changes. */
  update(dt, px, pz, hour, weekend = false) {
    if (hour !== this.hour) { this.hour = hour; this.cast = streetCast(this.households, hour, this.seed, weekend, 60); this.target = walkerTarget(hour, 1, weekend); this.snap = snapshot(this.households, hour, weekend); for (const w of this.walkers) this.group.remove(w); this.walkers = []; }
    this.acc += dt; let guard = 0;
    while (this.walkers.length < this.target && guard++ < 3) { const g = this.cast[Math.floor(Math.random() * this.cast.length)]; const w = this._spawn(g, px, pz); if (w) { this.walkers.push(w); this._place(w); } else break; }
    for (let i = this.walkers.length - 1; i >= 0; i--) {
      const w = this.walkers[i], u = w.userData; u.t += (u.dir * u.speed * dt) / u.len; u.phase += dt * 5;
      if (u.t > 1 || u.t < 0) { u.dir *= -1; u.t = Math.max(0, Math.min(1, u.t)); }
      this._place(w); w.position.y = Math.abs(Math.sin(u.phase)) * 0.05;
      if (Math.hypot(w.position.x - px, w.position.z - pz) > 330) { this.group.remove(w); this.walkers.splice(i, 1); }
    }
    // Nearest group, for the readout.
    let best = null, bd = 14; for (const w of this.walkers) { const d = Math.hypot(w.position.x - px, w.position.z - pz); if (d < bd) { bd = d; best = w; } }
    this.near = best ? { text: `${best.userData.group.family} family out · ${best.userData.group.people.map((p) => p.name + ' (' + p.role + ')').join(', ')}${best.userData.group.pets.length ? ' · with ' + best.userData.group.pets.map((p) => p.name + ' the ' + p.type).join(', ') : ''}`, d: bd } : null;
  }
  line() { const s = this.snap; if (!s) return ''; return `${this.walkers.length} on the street · ${s.lit} of ${s.households} apartments lit · ${s.home} home, ${s.asleep} asleep, ${s.work} at work, ${s.school} at school`; }
}
