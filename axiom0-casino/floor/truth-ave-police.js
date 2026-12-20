/**
 * Truth Ave Relay — KCPD (GTA-style wanted level).
 *  - Heat 0–5 stars. Carjacking, gunfire near people, explosions and ramming cruisers raise it.
 *  - Black-and-white cruisers with red/blue lightbars and a wailing siren roll in from out of
 *    sight; officers bail out and run you down on foot. From 3 stars they carry tasers (non-lethal).
 *  - Officers cannot be shot — you evade them. Get caught standing still near an officer and
 *    you're BUSTED (the run ends; your soul stays free).
 *  - Break line of sight long enough and the stars fall away; the safe house cools you off fast,
 *    and they can't follow you into Truth Ave.
 */
import * as THREE from './three.module.js';
import { buildHuman, animateHuman } from './truth-ave-humans.js';
import { buildCar } from './truth-ave-vehicle.js';

export const MAX_STARS = 5;
export const LOSE_SEC = 18;      // out of sight this long → one star drops
export const BUST_SEC = 1.6;     // officer at arm's length while you're stopped
const officerLook = () => ({
  height: 1.74 + Math.random() * 0.14, build: Math.random() < 0.5 ? 'strong' : 'lean',
  skin: [0x3b2219, 0x5a3727, 0x8a5a3c, 0xb98a68, 0xd6a88a][Math.floor(Math.random() * 5)],
  top: 0x1c2740, jacket: 0x16203a, legs: 0x141b30, shoes: 0x0b0b0e, hair: null,
});

/** Cruiser: KCPD black & white with a lightbar. */
export function buildCruiser() {
  const g = buildCar(0x0d0f14);
  const white = new THREE.MeshStandardMaterial({ color: 0xf1f3f6, roughness: 0.35, metalness: 0.4 });
  for (const sx of [-1, 1]) { const door = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.5, 2.2), white); door.position.set(0.93 * sx, 0.78, 0.1); g.add(door); }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.3), new THREE.MeshStandardMaterial({ color: 0x222831 })); bar.position.set(0, 1.84, -0.2); g.add(bar);
  const red = new THREE.MeshBasicMaterial({ color: 0xff1a2e }), blue = new THREE.MeshBasicMaterial({ color: 0x1a5cff });
  const lr = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.13, 0.28), red), lb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.13, 0.28), blue);
  lr.position.set(-0.33, 1.9, -0.2); lb.position.set(0.33, 1.9, -0.2); g.add(lr, lb);
  g.userData.lights = { red, blue, lr, lb };
  return g;
}

export class PoliceSystem {
  constructor(scene, opts = {}) {
    this.scene = scene; this.audio = opts.audio; this.low = !!opts.low;
    this.heat = 0; this.units = []; this.unseen = 0; this.bust = 0; this.t = 0; this.tased = 0; this.gunfireT = 0; this.reasonCd = 0;
    this.flash = opts.low ? null : new THREE.PointLight(0xff1a2e, 0, 26); if (this.flash) scene.add(this.flash);
    this.siren = null;
  }
  get stars() { return Math.ceil(this.heat); }
  reset() {
    for (const u of this.units) { this.scene.remove(u.car); for (const o of u.officers) this.scene.remove(o.mesh); }
    this.units.length = 0; this.heat = 0; this.unseen = 0; this.bust = 0; this.tased = 0; this.gunfireT = 0;
    if (this.flash) this.flash.intensity = 0; this._sirenGain(0);
  }
  /** Raise the wanted level: at least `min` stars, plus `inc`. */
  crime(min, inc = 0, why = '') {
    const before = this.stars;
    this.heat = Math.min(MAX_STARS, Math.max(this.heat, min) + inc);
    this.unseen = 0;
    if (this.stars > before) { this.lastCrime = why; this.raised = true; }
  }
  /** Cruiser colliders (they block you and your car). */
  colliders() { return this.units.map((u) => u.col); }
  _sirenGain(v) {
    const a = this.audio; if (!a || !a.ctx) return;
    if (!this.siren && v > 0) {
      const c = a.ctx, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'square'; o.frequency.value = 950; lfo.type = 'sine'; lfo.frequency.value = 0.42; lg.gain.value = 340;
      lfo.connect(lg); lg.connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 2400; g.gain.value = 0;
      o.connect(f); f.connect(g); g.connect(a.master || c.destination); o.start(); lfo.start();
      this.siren = { o, lfo, g };
    }
    if (this.siren) {
      this.siren.g.gain.setTargetAtTime(v * 0.09, a.ctx.currentTime, 0.15);
      this.siren.lfo.frequency.setTargetAtTime(this.stars >= 3 ? 2.6 : 0.42, a.ctx.currentTime, 0.3); // wail → yelp at 3 stars
    }
  }
  _spawn(ctx) {
    // out of sight: behind you, 90–130 m, on open street
    for (let k = 0; k < 16; k++) {
      const a = ctx.yaw + Math.PI + (Math.random() - 0.5) * 2.2, d = 90 + Math.random() * 40;
      const x = ctx.px - Math.sin(a) * d, z = ctx.pz - Math.cos(a) * d;
      if (ctx.blocked(x, z)) continue;
      const car = buildCruiser(); car.position.set(x, 0, z); this.scene.add(car);
      const u = { car, x, z, yaw: Math.atan2(ctx.px - x, ctx.pz - z), v: 0, officers: [], parked: false, stuckT: 0, detour: 0,
        col: { minX: x - 1.2, maxX: x + 1.2, minZ: z - 1.2, maxZ: z + 1.2, maxY: 1.6, vx: 0, vz: 0, cruiser: true } };
      this.units.push(u); return u;
    }
    return null;
  }
  _bailOut(u) {
    for (let i = 0; i < 2; i++) {
      const mesh = buildHuman(officerLook()), r = mesh.userData.rig;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.115 * r.s, 0.12 * r.s, 0.07 * r.s, 14), new THREE.MeshStandardMaterial({ color: 0x0f1626 }));
      cap.position.set(0, 0.13 * r.s, 0); r.head.add(cap);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.01), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.3 }));
      badge.position.set(-0.08, 0.12, 0.16); r.chestJ.add(badge);
      const side = i ? 1 : -1, x = u.x + Math.cos(u.yaw) * 1.4 * side, z = u.z - Math.sin(u.yaw) * 1.4 * side;
      mesh.position.set(x, 0, z); this.scene.add(mesh);
      u.officers.push({ mesh, x, z, taserCd: 1.5 + Math.random() * 2 });
    }
    u.parked = true;
  }
  /**
   * ctx: { px, pz, yaw, speed (runner m/s), inCar, carSpeed, blocked(x,z), los(ax,ay,az,bx,by,bz), hidden (Truth Ave), safe (safe house) }
   * Returns { busted, tased, seen, raised }
   */
  update(dt, ctx) {
    this.t += dt; const out = { busted: false, tased: false, seen: false, raised: false };
    this.tased = Math.max(0, this.tased - dt); this.gunfireT = Math.max(0, this.gunfireT - dt * 0.5);
    if (this.raised) { out.raised = true; this.raised = false; }
    // cooling off
    const want = this.stars;
    if (want > 0) {
      while (this.units.length < Math.min(5, want) && this._spawn(ctx)) { /* roll another unit */ }
    }
    let nearest = Infinity;
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      const dx = ctx.px - u.x, dz = ctx.pz - u.z, d = Math.hypot(dx, dz);
      // leave when the heat is gone (or they got stranded far away)
      if (want === 0 || d > 260) {
        if (d > 70 || want === 0 && u.leaveT > 6) { this.scene.remove(u.car); for (const o of u.officers) this.scene.remove(o.mesh); this.units.splice(i, 1); continue; }
        u.leaveT = (u.leaveT || 0) + dt;
      }
      nearest = Math.min(nearest, d);
      // lightbar
      const L = u.car.userData.lights, ph = Math.floor(this.t * 6) % 2;
      L.lr.visible = want > 0 && ph === 0; L.lb.visible = want > 0 && ph === 1;
      // --- cruiser driving: chase until close, then officers take over on foot ---
      const chaseCar = ctx.inCar && ctx.carSpeed > 6;
      if (u.parked && chaseCar && u.officers.every((o) => Math.hypot(o.x - u.x, o.z - u.z) < 3)) { // everyone back in: resume the chase
        for (const o of u.officers) this.scene.remove(o.mesh); u.officers.length = 0; u.parked = false;
      }
      if (!u.parked && want > 0) {
        const target = Math.atan2(dx, dz);
        let yawWant = target + u.detour;
        const top = Math.min(34, 15 + 4 * want), speed = d < 30 && !chaseCar ? Math.max(4, d * 0.5) : top;
        u.v += (speed - u.v) * Math.min(1, dt * 1.6);
        // steer; if the road ahead is blocked, try detours either side
        const look = (yw, m) => ctx.blocked(u.x + Math.sin(yw) * m, u.z + Math.cos(yw) * m);
        if (look(yawWant, 6)) { for (const off of [0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) if (!look(target + off, 6)) { u.detour = off; yawWant = target + off; break; } }
        else if (Math.abs(u.detour) > 0 && !look(target, 10)) u.detour = 0;
        let dy = ((yawWant - u.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        u.yaw += Math.max(-2.4 * dt, Math.min(2.4 * dt, dy));
        const nx = u.x + Math.sin(u.yaw) * u.v * dt, nz = u.z + Math.cos(u.yaw) * u.v * dt;
        if (!ctx.blocked(nx, nz)) { u.x = nx; u.z = nz; u.stuckT = 0; } else { u.v *= 0.3; u.stuckT += dt; if (u.stuckT > 2) { u.detour = (Math.random() < 0.5 ? 1 : -1) * 1.5; u.stuckT = 0; } }
        if (d < 16 && !chaseCar) this._bailOut(u);
      }
      u.car.position.set(u.x, 0, u.z); u.car.rotation.y = u.yaw;
      for (const w of u.car.userData.wheels) w.rotation.x += u.v * dt / 0.36;
      u.col.minX = u.x - 1.2; u.col.maxX = u.x + 1.2; u.col.minZ = u.z - 1.2; u.col.maxZ = u.z + 1.2;
      // --- officers on foot ---
      for (const o of u.officers) {
        const ox = ctx.px - o.x, oz = ctx.pz - o.z, od = Math.hypot(ox, oz);
        const back = chaseCar || want === 0;
        const tx = back ? u.x - o.x : ox, tz = back ? u.z - o.z : oz, td = Math.hypot(tx, tz);
        const sp = td > 1.3 ? (back ? 8 : 6.4 + 0.45 * want) : 0;
        if (sp) { const nx = o.x + tx / td * sp * dt, nz = o.z + tz / td * sp * dt; if (!ctx.blocked(nx, nz)) { o.x = nx; o.z = nz; } else if (!ctx.blocked(nx, o.z)) o.x = nx; else if (!ctx.blocked(o.x, nz)) o.z = nz; }
        o.mesh.position.set(o.x, 0, o.z); o.mesh.rotation.y = Math.atan2(tx, tz);
        animateHuman(o.mesh, dt, sp, 0.4);
        nearest = Math.min(nearest, od);
        if (back || ctx.hidden) continue;
        // taser (non-lethal) from 3 stars
        o.taserCd -= dt;
        if (want >= 3 && od < 8 && od > 1.5 && o.taserCd <= 0 && ctx.los(o.x, 1.4, o.z, ctx.px, 1.3, ctx.pz)) {
          o.taserCd = 4 + Math.random() * 1.5;
          this.audio?.playTone?.(2400, 0.25, 'square', 0.05);
          if (Math.random() < 0.55) { this.tased = 1.2; out.tased = true; }
        }
        // arrest: at arm's length while you're stopped (or tased)
        if (od < 1.8 && (ctx.speed < 4 || this.tased > 0) && (!ctx.inCar || ctx.carSpeed < 2)) this.bust += dt / BUST_SEC;
      }
    }
    if (nearest > 2.2 || ctx.hidden) this.bust = Math.max(0, this.bust - dt * 0.8);
    if (this.bust >= 1) { out.busted = true; this.bust = 0; }
    // seen / losing them
    if (want > 0) {
      const seen = !ctx.hidden && this.units.some((u) => {
        const pts = [{ x: u.x, z: u.z }, ...u.officers.map((o) => ({ x: o.x, z: o.z }))];
        return pts.some((p) => Math.hypot(p.x - ctx.px, p.z - ctx.pz) < 70 && ctx.los(p.x, 1.6, p.z, ctx.px, 1.4, ctx.pz));
      });
      out.seen = seen;
      if (seen) this.unseen = 0; else this.unseen += dt * (ctx.safe ? 3 : ctx.hidden ? 2 : 1);
      if (this.unseen >= LOSE_SEC) { this.heat = Math.max(0, Math.ceil(this.heat) - 1); this.unseen = 0; }
    }
    // siren + light spill from the nearest cruiser
    this._sirenGain(want > 0 ? Math.max(0, 1 - nearest / 120) : 0);
    if (this.flash) {
      const u = this.units[0];
      if (u && want > 0) { this.flash.position.set(u.x, 2.4, u.z); this.flash.color.setHex(Math.floor(this.t * 6) % 2 ? 0x1a5cff : 0xff1a2e); this.flash.intensity = nearest < 60 ? 5 : 0; }
      else this.flash.intensity = 0;
    }
    return out;
  }
}
