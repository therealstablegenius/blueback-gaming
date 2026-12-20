/**
 * Truth Ave Relay — street combat.
 *  - Syndicate crews: armed rival-crew shooters who move up, take a firing line and shoot back.
 *    Accuracy falls with distance and with how fast you move; walls block their shots.
 *    Downed shooters drop ammo and pay a bounty. Only crews, Sentinels and Howard can be hit —
 *    pedestrians duck and scatter when shots fly.
 *  - Pickups along the run: ammo crates (a magazine for every gun you own), medkits.
 */
import * as THREE from './three.module.js';
import { buildHuman, animateHuman } from './truth-ave-humans.js';

export const CREW_HEALTH = 100;
const crewLook = () => ({
  height: 1.72 + Math.random() * 0.14, build: Math.random() < 0.5 ? 'strong' : 'lean',
  skin: [0x3b2219, 0x5a3727, 0x8a5a3c, 0xb98a68, 0xd6a88a][Math.floor(Math.random() * 5)],
  top: 0x15161b, jacket: 0x1b1d24, legs: 0x15161b, shoes: 0x0c0c0e, hair: null,
});

/** Chance one crew shot hits: closer, steadier and slower targets get hit more. */
export function hitChance(dist, targetSpeed, inCar = false) {
  return Math.max(0.06, Math.min(0.5, 0.55 - dist * 0.008 - targetSpeed * 0.03)) * (inCar ? 0.6 : 1);
}

export class StreetCombat {
  constructor(scene, opts = {}) {
    this.scene = scene; this.audio = opts.audio; this.low = !!opts.low;
    this.crew = []; this.pickups = []; this.tracers = []; this.t = 0; this.nextCrew = 35; this.nextCrate = 20; this.lastShotNear = -99;
    const visor = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
    this.visorMat = visor;
    this.tracerMat = new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9 });
    this.crateGeo = new THREE.BoxGeometry(0.9, 0.6, 0.6);
    this.crateMat = new THREE.MeshStandardMaterial({ color: 0x3d4a3a, roughness: 0.7, emissive: 0x16a34a, emissiveIntensity: 0.25 });
    this.medMat = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.6, emissive: 0xd94040, emissiveIntensity: 0.25 });
  }
  reset() {
    for (const c of this.crew) this.scene.remove(c.mesh);
    for (const p of this.pickups) this.scene.remove(p.mesh);
    for (const tr of this.tracers) this.scene.remove(tr.line);
    this.crew.length = 0; this.pickups.length = 0; this.tracers.length = 0; this.nextCrew = 35; this.nextCrate = 20; this.t = 0;
  }
  /** Spawn a crew ahead of the player. `clear(x, z)` (optional) says whether a spot has a clean line to the player. */
  spawnCrew(px, pz, yaw, clear) {
    const n = 2 + (Math.random() < 0.4 ? 1 : 0);
    let cx = 0, cz = 0;
    for (let tries = 0; tries < 14; tries++) {
      const ahead = (tries < 8 ? 45 : 25) + Math.random() * 25, a = yaw + (Math.random() - 0.5) * (tries < 8 ? 0.8 : Math.PI * 2);
      cx = px - Math.sin(a) * ahead; cz = pz - Math.cos(a) * ahead;
      if (!clear || clear(cx, cz)) break;
    }
    for (let i = 0; i < n; i++) {
      const mesh = buildHuman(crewLook());
      const r = mesh.userData.rig;
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.05), this.visorMat); v.position.set(0, 0.115 * r.s, 0.1 * r.s); r.head.add(v);
      const gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8, roughness: 0.3 }));
      gun.position.set(0, -0.32 * r.s, 0.18); r.arms[0].elbow.add(gun);
      mesh.position.set(cx + (i - 1) * 2.5, 0, cz + (Math.random() - 0.5) * 3); this.scene.add(mesh);
      this.crew.push({ mesh, x: mesh.position.x, z: mesh.position.z, hp: CREW_HEALTH, down: 0, cool: 1.5 + Math.random() * 2, stand: 18 + Math.random() * 12, stun: 0 });
    }
  }
  dropPickup(x, z, kind = 'ammo') {
    const mesh = new THREE.Mesh(this.crateGeo, kind === 'ammo' ? this.crateMat : this.medMat);
    mesh.position.set(x, 0.3, z); this.scene.add(mesh);
    this.pickups.push({ mesh, kind, x, z, life: 90 });
  }
  /** Bullet damage from the armory. */
  damage(i, amount) {
    const c = this.crew[i]; if (!c || c.down) return false;
    c.hp -= amount; c.stun = Math.max(c.stun, 0.35);
    if (c.hp <= 0) { c.down = 10; c.mesh.rotation.x = -Math.PI / 2; c.mesh.position.y = 0.25; this.dropPickup(c.x + 0.8, c.z, 'ammo'); return true; }
    return false;
  }
  targets() { return this.crew.map((c) => ({ x: c.x, z: c.z, alive: !c.down })); }
  /**
   * Per frame. ctx: { px, py, pz, yaw, speed, inCar, los(ax,ay,az,bx,by,bz), active (after Task 2), safe (near Home) }
   * Returns { hits: [damage...], pickups: [kind...], shots: bool }
   */
  update(dt, ctx) {
    this.t += dt; const out = { hits: [], pickups: [], shots: false };
    if (ctx.active && !ctx.safe) {
      this.nextCrew -= dt;
      const alive = this.crew.filter((c) => !c.down).length;
      if (this.nextCrew <= 0 && alive === 0) { this.spawnCrew(ctx.px, ctx.pz, ctx.yaw, (x, z) => ctx.los(x, 1.45, z, ctx.px, ctx.py - 0.4, ctx.pz)); this.nextCrew = 50 + Math.random() * 50; this.audio?.caption?.('SYNDICATE CREW on the block — they are armed. Find cover.', 3500); }
    }
    this.nextCrate -= dt;
    if (this.nextCrate <= 0) {
      const ang = ctx.yaw + (Math.random() - 0.5) * 1.2, d = 30 + Math.random() * 40;
      this.dropPickup(ctx.px - Math.sin(ang) * d, ctx.pz - Math.cos(ang) * d, Math.random() < 0.28 ? 'med' : 'ammo');
      this.nextCrate = 30 + Math.random() * 25;
    }
    for (let i = this.crew.length - 1; i >= 0; i--) {
      const c = this.crew[i];
      if (c.down) { c.down -= dt; if (c.down <= 0) { this.scene.remove(c.mesh); this.crew.splice(i, 1); } continue; }
      const dx = ctx.px - c.x, dz = ctx.pz - c.z, d = Math.hypot(dx, dz);
      if (d > 220) { this.scene.remove(c.mesh); this.crew.splice(i, 1); continue; }
      c.stun = Math.max(0, c.stun - dt);
      let sp = 0;
      if (d > c.stand && c.stun <= 0) { sp = 3.4; c.x += dx / d * sp * dt; c.z += dz / d * sp * dt; }
      c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = Math.atan2(dx, dz);
      animateHuman(c.mesh, dt, sp, 0.6);
      const rig = c.mesh.userData.rig; rig.arms[0].sh.rotation.x = -1.45; rig.arms[0].elbow.rotation.x = -0.1; // aim
      c.cool -= dt;
      if (c.cool <= 0 && c.stun <= 0 && d < 75) {
        c.cool = 1.1 + Math.random() * 0.8;
        const mx = c.x + Math.sin(c.mesh.rotation.y) * 0.5, mz = c.z + Math.cos(c.mesh.rotation.y) * 0.5;
        const clear = ctx.los(mx, 1.45, mz, ctx.px, ctx.py - 0.4, ctx.pz);
        if (!clear) c.stand = Math.max(5, c.stand - 6); // no clean shot: close the distance / flank
        if (clear) {
          const hit = Math.random() < hitChance(d, ctx.speed, ctx.inCar);
          const miss = hit ? 0 : 0.8 + Math.random() * 1.5, ma = Math.random() * Math.PI * 2;
          this.tracer(mx, 1.45, mz, ctx.px + Math.cos(ma) * miss, ctx.py - 0.4 + (Math.random() - 0.5) * miss, ctx.pz + Math.sin(ma) * miss);
          this.audio?.gunshot?.(d);
          if (hit) out.hits.push(9 + Math.random() * 5);
          out.shots = true; this.lastShotNear = this.t; this.shotsFired = (this.shotsFired || 0) + 1;
        }
      }
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i]; p.life -= dt; p.mesh.rotation.y += dt * 1.5;
      if (Math.hypot(p.x - ctx.px, p.z - ctx.pz) < 2.2 && !ctx.inCar) { out.pickups.push(p.kind); this.scene.remove(p.mesh); this.pickups.splice(i, 1); continue; }
      if (p.life <= 0 || Math.hypot(p.x - ctx.px, p.z - ctx.pz) > 260) { this.scene.remove(p.mesh); this.pickups.splice(i, 1); }
    }
    for (let i = this.tracers.length - 1; i >= 0; i--) { const tr = this.tracers[i]; tr.t -= dt; if (tr.t <= 0) { this.scene.remove(tr.line); tr.line.geometry.dispose(); this.tracers.splice(i, 1); } }
    return out;
  }
  tracer(ax, ay, az, bx, by, bz) {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(ax, ay, az), new THREE.Vector3(bx, by, bz)]);
    const line = new THREE.Line(g, this.tracerMat); line.frustumCulled = false; this.scene.add(line);
    this.tracers.push({ line, t: 0.08 });
  }
  /** Where shots rang out recently (pedestrians take cover). */
  gunfireNear() { return this.t - this.lastShotNear < 4; }
}
