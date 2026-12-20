/**
 * Truth Ave Relay — street combat (Howard's EnemyBotSystem spec on KC streets).
 *  - Syndicate crews in four archetypes — Enforcer, CQB Shock Breacher, Ghost-Line Marksman,
 *    Aegis Juggernaut — arrive in escalating waves, hold their preferred range, strafe, and shoot back.
 *  - Head and torso hitboxes (head = top of the body; weapon headshot multipliers apply),
 *    floating health bars, impact sparks, EMP stun (cyan visor, no shooting), recon/thermal marks.
 *  - Walls and the Aegis barricade block their fire (line of sight); a shot lands only if its
 *    spread passes within 0.58 m of you — moving fast or driving makes you harder to hit.
 *  - Downed shooters drop ammo and pay an AfroKoin bounty. Pedestrians are never targets.
 *  - Pickups along the run: ammo crates (a magazine for every gun you own), medkits.
 */
import * as THREE from './three.module.js';
import { buildHuman, animateHuman } from './truth-ave-humans.js';

export const BOT_ARCHETYPES = Object.freeze({
  enforcer: { id: 'enforcer', name: 'Syndicate Enforcer', hp: 120, speed: 5.2, preferredRange: 18, fireRate: 1.4, damage: 14, accuracy: 0.055, color: 0xdc2626, visorColor: 0xff5555, scale: 1.0, scoreValue: 150 },
  breacher: { id: 'breacher', name: 'CQB Shock Breacher', hp: 160, speed: 7.8, preferredRange: 6, fireRate: 0.85, damage: 34, accuracy: 0.11, color: 0xd97706, visorColor: 0xfbbf24, scale: 1.05, scoreValue: 200 },
  marksman: { id: 'marksman', name: 'Ghost-Line Marksman', hp: 90, speed: 3.8, preferredRange: 42, fireRate: 0.42, damage: 44, accuracy: 0.015, color: 0x7c3aed, visorColor: 0xc084fc, scale: 0.96, scoreValue: 250 },
  juggernaut: { id: 'juggernaut', name: 'Aegis Juggernaut', hp: 360, speed: 3.1, preferredRange: 12, fireRate: 2.2, damage: 16, accuracy: 0.08, color: 0x1f2937, visorColor: 0xf59e0b, scale: 1.28, scoreValue: 500 },
  // Killa City Arena boss (KCLandmarksAndExtraction spec): spawns when a runner steps into the Truth Ave fold
  howard_boss: { id: 'howard_boss', name: 'HOWARD, KEEPER OF THE LEDGER', hp: 1200, speed: 6.4, preferredRange: 4.5, fireRate: 1 / 1.15, damage: 22, accuracy: 0, color: 0x090d16, visorColor: 0xff0033, scale: 1.45, scoreValue: 1000, boss: true, reach: 45 },
});
export const CREW_HEALTH = BOT_ARCHETYPES.enforcer.hp;
/** AfroKoin bounty for a downed shooter. */
export const bounty = (spec) => Math.round(spec.scoreValue / 5);
/** Wave roster (spec): wave 1 = 2 Enforcers + Breacher; +Marksman/Breacher from wave 2; +Juggernaut/Enforcer from wave 3. */
export function waveRoster(n) {
  const r = ['enforcer', 'enforcer', 'breacher'];
  if (n >= 2) r.push('marksman', 'breacher');
  if (n >= 3) r.push('juggernaut', 'enforcer');
  return r;
}

/** Chance cap for one crew shot on a moving street target (cover, chaos, crowds). */
export function hitChance(dist, targetSpeed, inCar = false) {
  return Math.max(0.06, Math.min(0.5, 0.55 - dist * 0.008 - targetSpeed * 0.03)) * (inCar ? 0.6 : 1);
}
/** Spec hit test: the shot's spread must pass within 0.58 m of the runner. rand() in [0,1). */
export function shotHits(dist, accuracy, targetSpeed, inCar, rand = Math.random) {
  const spread = accuracy + targetSpeed * 0.0035 + (inCar ? accuracy * 0.4 : 0);
  const ox = (rand() - 0.5) * spread, oy = (rand() - 0.5) * spread;
  return dist * Math.hypot(ox, oy) <= 0.58;
}

const crewLook = (spec) => ({
  height: (1.72 + Math.random() * 0.14), build: spec.id === 'juggernaut' ? 'muscular' : Math.random() < 0.5 ? 'strong' : 'lean',
  skin: [0x3b2219, 0x5a3727, 0x8a5a3c, 0xb98a68, 0xd6a88a][Math.floor(Math.random() * 5)],
  top: 0x15161b, jacket: new THREE.Color(spec.color).multiplyScalar(0.55).getHex(), legs: 0x15161b, shoes: 0x0c0c0e, hair: null,
});

export class StreetCombat {
  constructor(scene, opts = {}) {
    this.scene = scene; this.audio = opts.audio; this.low = !!opts.low;
    this.crew = []; this.pickups = []; this.tracers = []; this.sparks = []; this.t = 0; this.nextCrew = 35; this.nextCrate = 20; this.lastShotNear = -99; this.wave = 0;
    this.tracerMat = new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9 });
    this.crateGeo = new THREE.BoxGeometry(0.9, 0.6, 0.6);
    this.crateMat = new THREE.MeshStandardMaterial({ color: 0x3d4a3a, roughness: 0.7, emissive: 0x16a34a, emissiveIntensity: 0.25 });
    this.medMat = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.6, emissive: 0xd94040, emissiveIntensity: 0.25 });
    this.sparkGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
    this.barBg = new THREE.SpriteMaterial({ color: 0x000000, depthWrite: false });
    this.markMat = new THREE.SpriteMaterial({ color: 0xffd700, depthTest: false, depthWrite: false, transparent: true });
  }
  reset() {
    for (const c of this.crew) this.scene.remove(c.mesh);
    for (const p of this.pickups) this.scene.remove(p.mesh);
    for (const tr of this.tracers) this.scene.remove(tr.line);
    for (const s of this.sparks) this.scene.remove(s.mesh);
    this.crew.length = 0; this.pickups.length = 0; this.tracers.length = 0; this.sparks.length = 0; this.nextCrew = 35; this.nextCrate = 20; this.t = 0; this.wave = 0;
  }
  /** One bot of an archetype at (x, z). */
  /** build(): optional custom figure (the Arena boss uses Howard's own model — mole and all). */
  spawnBot(type, x, z, build = null) {
    const spec = BOT_ARCHETYPES[type] || BOT_ARCHETYPES.enforcer;
    const look = crewLook(spec), mesh = build ? build() : buildHuman(look), r = mesh.userData.rig;
    if (build) look.height = 1.9;
    // visor: Howard's crimson tether light sits off his face so the mole stays visible
    const v = new THREE.Mesh(new THREE.BoxGeometry(build ? 0.05 : 0.17, 0.035, 0.05), new THREE.MeshBasicMaterial({ color: spec.visorColor }));
    v.position.set(build ? 0.3 * r.s : 0, build ? 0.32 * r.s : 0.115 * r.s, build ? 0 : 0.1 * r.s); r.head.add(v);
    if (!build) {
      const gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, spec.id === 'marksman' ? 0.7 : 0.42), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8, roughness: 0.3 }));
      gun.position.set(0, -0.32 * r.s, 0.18); r.arms[0].elbow.add(gun);
    }
    if (spec.id === 'juggernaut') { const plate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.3), new THREE.MeshStandardMaterial({ color: spec.color, metalness: 0.7, roughness: 0.35 })); plate.position.set(0, 1.3 * r.s, 0); mesh.add(plate); }
    mesh.scale.setScalar(spec.scale);
    const h = look.height * spec.scale;
    // floating health bar + recon mark
    const bg = new THREE.Sprite(this.barBg); bg.scale.set(0.85, 0.08, 1); bg.position.y = h + 0.3;
    const fill = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x22c55e, depthWrite: false })); fill.center.set(0, 0.5); fill.scale.set(0.81, 0.05, 1); fill.position.set(-0.405, h + 0.3, 0.01);
    const mark = new THREE.Sprite(this.markMat); mark.scale.set(0.5, 0.5, 1); mark.position.y = h + 0.75; mark.visible = false; mark.renderOrder = 999;
    for (const s of [bg, fill, mark]) { s.scale.divideScalar(spec.scale); s.position.divideScalar(spec.scale); mesh.add(s); }
    mesh.position.set(x, 0, z); this.scene.add(mesh);
    const c = { mesh, spec, visor: v, fill, mark, x, z, h, hp: spec.hp, maxHp: spec.hp, down: 0, cool: 0.6 + Math.random() * 0.8 + 1, stun: 0, emp: 0, marked: 0,
      strafeDir: Math.random() < 0.5 ? 1 : -1, strafeT: 1.5 + Math.random() * 2, blockedT: 0 };
    this.crew.push(c); return c;
  }
  /** A whole wave ahead of the player. `clear(x, z)` = spot has a clean line to the player and is open street. */
  spawnWave(px, pz, yaw, clear) {
    this.wave++;
    const roster = waveRoster(this.wave);
    roster.forEach((type, k) => {
      let x = 0, z = 0;
      const spec = BOT_ARCHETYPES[type], want = Math.min(60, spec.preferredRange + 18);
      for (let tries = 0; tries < 14; tries++) {
        const d = want * (tries < 8 ? 1 : 0.6) + Math.random() * 12, a = yaw + (k / roster.length - 0.5) * 1.4 + (tries < 8 ? 0 : (Math.random() - 0.5) * Math.PI * 2);
        x = px - Math.sin(a) * d; z = pz - Math.cos(a) * d;
        if (!clear || clear(x, z)) break;
      }
      this.spawnBot(type, x, z);
    });
    return roster;
  }
  /** Back-compat: a small crew (wave 1 roster). */
  spawnCrew(px, pz, yaw, clear) { return this.spawnWave(px, pz, yaw, clear); }
  dropPickup(x, z, kind = 'ammo') {
    const mesh = new THREE.Mesh(this.crateGeo, kind === 'ammo' ? this.crateMat : this.medMat);
    mesh.position.set(x, 0.3, z); this.scene.add(mesh);
    this.pickups.push({ mesh, kind, x, z, life: 90 });
  }
  sparksAt(x, y, z, color, n) {
    if (this.low) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.sparkGeo, new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); this.scene.add(m);
      this.sparks.push({ mesh: m, v: new THREE.Vector3((Math.random() - 0.5) * 9, Math.random() * 6 + 1, (Math.random() - 0.5) * 9), life: 0.28 + Math.random() * 0.15 });
    }
  }
  _bar(c) {
    const k = Math.max(0, c.hp / c.maxHp);
    c.fill.scale.x = Math.max(0.001, 0.81 * k) / c.spec.scale;
    c.fill.material.color.setHex(k > 0.5 ? 0x22c55e : k > 0.25 ? 0xf59e0b : 0xef4444);
  }
  /**
   * Damage from guns, blades and blasts. Returns the archetype when this hit downs the shooter, else false.
   * point: {x,y,z} for sparks; head: headshot (gold sparks).
   */
  damage(i, amount, point = null, head = false) {
    const c = this.crew[i]; if (!c || c.down) return false;
    c.hp -= amount; c.stun = Math.max(c.stun, 0.35); this._bar(c);
    const p = point || { x: c.x, y: c.h * 0.6, z: c.z };
    this.sparksAt(p.x, p.y, p.z, head ? 0xffd700 : 0xff4500, head ? 12 : 6);
    if (c.hp <= 0) {
      c.down = 10; c.mesh.rotation.x = -Math.PI / 2; c.mesh.position.y = 0.25; c.fill.visible = false; c.mark.visible = false;
      this.sparksAt(c.x, 1.1, c.z, c.spec.visorColor, 20);
      this.dropPickup(c.x + 0.8, c.z, 'ammo'); return c.spec;
    }
    return false;
  }
  /** Server snapshot: set a puppet's health bar. */
  setHp(c, hp, maxHp) { c.hp = hp; c.maxHp = maxHp; this._bar(c); }
  /** Remove a bot without a death (left the snapshot). */
  remove(c) { const i = this.crew.indexOf(c); if (i >= 0) { this.scene.remove(c.mesh); this.crew.splice(i, 1); } }
  /** EMP / stun. */
  stun(i, sec, emp = false) { const c = this.crew[i]; if (!c || c.down) return; c.stun = Math.max(c.stun, sec); if (emp) c.emp = Math.max(c.emp, sec); }
  /** Recon dart / thermal: show the mark through walls for `sec`. */
  markNear(x, z, radius, sec) { let n = 0; for (const c of this.crew) if (!c.down && Math.hypot(c.x - x, c.z - z) <= radius) { c.marked = Math.max(c.marked, sec); n++; } return n; }
  targets() { return this.crew.map((c) => ({ x: c.x, z: c.z, alive: !c.down, h: c.h, r: 0.6 * c.spec.scale })); }
  get alive() { return this.crew.filter((c) => !c.down).length; }
  /**
   * Per frame. ctx: { px, py, pz, yaw, speed, inCar, los(ax,ay,az,bx,by,bz), active (after Task 2), safe (near Home), blocked(x,z), camera }
   * Returns { hits: [{damage, from:{x,z}, name}], pickups: [kind...], shots: bool, wave: roster|null }
   */
  update(dt, ctx) {
    this.t += dt; const out = { hits: [], pickups: [], shots: false, wave: null };
    if (ctx.active && !ctx.safe) {
      this.nextCrew -= dt;
      if (this.nextCrew <= 0 && this.alive === 0) {
        out.wave = this.spawnWave(ctx.px, ctx.pz, ctx.yaw, (x, z) => (!ctx.blocked || !ctx.blocked(x, z)) && ctx.los(x, 1.45, z, ctx.px, ctx.py - 0.4, ctx.pz));
        this.nextCrew = 40 + Math.random() * 40;
      }
    }
    this.nextCrate -= dt;
    if (this.nextCrate <= 0) {
      const ang = ctx.yaw + (Math.random() - 0.5) * 1.2, d = 30 + Math.random() * 40;
      this.dropPickup(ctx.px - Math.sin(ang) * d, ctx.pz - Math.cos(ang) * d, Math.random() < 0.28 ? 'med' : 'ammo');
      this.nextCrate = 30 + Math.random() * 25;
    }
    for (let i = this.crew.length - 1; i >= 0; i--) {
      const c = this.crew[i], spec = c.spec;
      if (c.down) { c.down -= dt; if (c.down <= 0) { this.scene.remove(c.mesh); this.crew.splice(i, 1); } continue; }
      const dx = ctx.px - c.x, dz = ctx.pz - c.z, d = Math.hypot(dx, dz);
      if (d > 240 && !c.puppet) { this.scene.remove(c.mesh); this.crew.splice(i, 1); continue; }
      c.stun = Math.max(0, c.stun - dt); c.emp = Math.max(0, c.emp - dt); c.marked = Math.max(0, c.marked - dt);
      c.mark.visible = c.marked > 0;
      c.visor.material.color.setHex(c.emp > 0 ? 0x00e5ff : spec.visorColor);
      c.mesh.rotation.z = c.emp > 0 ? Math.sin(this.t * 40) * 0.12 : 0;
      if (c.puppet) { // server-owned bot (Killa City Arena co-op): glide to the replicated pose, no local AI
        const k = Math.min(1, dt * 12), ox = c.x, oz = c.z; c.x += (c.tx - c.x) * k; c.z += (c.tz - c.z) * k;
        c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.trot ?? Math.atan2(dx, dz);
        animateHuman(c.mesh, dt, Math.hypot(c.x - ox, c.z - oz) / Math.max(dt, 1e-3), 0.6);
        const rg = c.mesh.userData.rig; rg.arms[0].sh.rotation.x = -1.45; rg.arms[0].elbow.rotation.x = -0.1;
        continue;
      }
      if (c.emp > 0) continue; // EMP: frozen, can't shoot
      // hold preferred range + strafe (spec); slide along KC buildings
      c.strafeT -= dt; if (c.strafeT <= 0) { c.strafeDir *= -1; c.strafeT = 1.4 + Math.random() * 2.2; }
      const fx = dx / (d || 1), fz = dz / (d || 1), want = spec.preferredRange + (c.blockedT > 2 ? -spec.preferredRange * 0.6 : 0);
      let mx = 0, mz = 0;
      if (d > want + 2.5) { mx += fx; mz += fz; } else if (d < want - 3) { mx -= fx * 0.6; mz -= fz * 0.6; }
      mx += -fz * c.strafeDir * 0.65; mz += fx * c.strafeDir * 0.65;
      const ml = Math.hypot(mx, mz); let sp = 0;
      if (ml > 0 && c.stun <= 0) {
        sp = spec.speed; const nx = c.x + mx / ml * sp * dt, nz = c.z + mz / ml * sp * dt;
        if (!ctx.blocked || !ctx.blocked(nx, nz)) { c.x = nx; c.z = nz; }
        else if (!ctx.blocked(nx, c.z)) c.x = nx; else if (!ctx.blocked(c.x, nz)) c.z = nz; else { c.strafeDir *= -1; sp = 0; }
      }
      c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = Math.atan2(dx, dz);
      animateHuman(c.mesh, dt, sp, 0.6);
      const rig = c.mesh.userData.rig; rig.arms[0].sh.rotation.x = -1.45; rig.arms[0].elbow.rotation.x = -0.1; // aim
      c.cool -= dt;
      const reach = spec.reach || (spec.id === 'marksman' ? 95 : 60);
      if (c.cool <= 0 && c.stun <= 0 && d < reach) {
        c.cool = (1 / spec.fireRate) * (0.85 + Math.random() * 0.3);
        const mx0 = c.x + Math.sin(c.mesh.rotation.y) * 0.5, mz0 = c.z + Math.cos(c.mesh.rotation.y) * 0.5, my = c.h * 0.78;
        const clear = ctx.los(mx0, my, mz0, ctx.px, ctx.py - 0.4, ctx.pz, spec.damage);
        if (!clear) { c.blockedT += 1 / spec.fireRate; continue; } // no clean shot: close in / flank
        c.blockedT = 0;
        const hit = spec.boss ? true : shotHits(d, spec.accuracy, ctx.speed, ctx.inCar) && Math.random() < 0.55 / (ctx.inCar ? 1.2 : 1);
        const miss = hit ? 0 : 0.8 + Math.random() * 1.5, ma = Math.random() * Math.PI * 2;
        this.tracer(mx0, my, mz0, ctx.px + Math.cos(ma) * miss, ctx.py - 0.4 + (Math.random() - 0.5) * miss, ctx.pz + Math.sin(ma) * miss, spec.visorColor);
        // spatial: pan by where the shooter stands relative to where you're looking
        const pan = ctx.yaw === undefined ? 0 : Math.max(-1, Math.min(1, ((c.x - ctx.px) * Math.cos(ctx.yaw) - (c.z - ctx.pz) * Math.sin(ctx.yaw)) / (d || 1)));
        this.audio?.gunshot?.(d, spec.boss ? 'rail' : spec.id === 'marksman' ? 'sniper' : spec.id === 'breacher' ? 'shotgun' : 'rifle', pan);
        if (!hit && miss < 2.4) this.audio?.whiz?.(pan);
        if (hit) out.hits.push({ damage: spec.damage, from: { x: c.x, z: c.z }, name: spec.name });
        out.shots = true; this.lastShotNear = this.t; this.shotsFired = (this.shotsFired || 0) + 1;
      }
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i]; p.life -= dt; p.mesh.rotation.y += dt * 1.5;
      if (Math.hypot(p.x - ctx.px, p.z - ctx.pz) < 2.2 && !ctx.inCar) { out.pickups.push(p.kind); this.scene.remove(p.mesh); this.pickups.splice(i, 1); continue; }
      if (p.life <= 0 || Math.hypot(p.x - ctx.px, p.z - ctx.pz) > 260) { this.scene.remove(p.mesh); this.pickups.splice(i, 1); }
    }
    for (let i = this.tracers.length - 1; i >= 0; i--) { const tr = this.tracers[i]; tr.t -= dt; if (tr.t <= 0) { this.scene.remove(tr.line); tr.line.geometry.dispose(); if (tr.line.material !== this.tracerMat) tr.line.material.dispose(); this.tracers.splice(i, 1); } }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i]; s.life -= dt; s.v.y -= 15 * dt; s.mesh.position.addScaledVector(s.v, dt); s.mesh.scale.setScalar(Math.max(0.01, s.life / 0.43));
      if (s.life <= 0) { this.scene.remove(s.mesh); s.mesh.material.dispose(); this.sparks.splice(i, 1); }
    }
    return out;
  }
  tracer(ax, ay, az, bx, by, bz, color) {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(ax, ay, az), new THREE.Vector3(bx, by, bz)]);
    const line = new THREE.Line(g, color ? new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.75 }) : this.tracerMat); line.frustumCulled = false; this.scene.add(line);
    this.tracers.push({ line, t: 0.08 });
  }
  /** Where shots rang out recently (pedestrians take cover). */
  gunfireNear() { return this.t - this.lastShotNear < 4; }
}
