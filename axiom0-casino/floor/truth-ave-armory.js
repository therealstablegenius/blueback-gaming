/**
 * ============================================================================
 * BLUEBACK 3D ENGINE // AXIOM ARMORY & BALLISTICS SOLVER v4.0 (UNIT 04 SPEC)
 * Truth Ave Relay's AfroKoin Armory: weapons, field tools and soul supplies.
 *  - Ballistic projectiles: muzzle velocity, gravity drop, quadratic drag,
 *    swept-segment hits on Howard (no tunnelling at Mach 4), buildings stop rounds
 *  - Newton-Euler recoil kick on the camera, muzzle blackbody bloom, inertial sway
 *  - Zero-GC 512-slot projectile ring
 *  - Howard's 11500K singularity shield soaks kinetic hits (15% knockback, 30% stun)
 *    until the PASEO-9K Coil Lance strips it for 4.5 s — then every round lands in full
 * AfroKoin here are Blueback demo credits: nonredeemable, no real money.
 * ============================================================================
 */
import * as THREE from './three.module.js';
import { rayAABB } from './truth-ave-core.js';

export const AXIOM_ARMORY_CATALOG = Object.freeze([
  // --- CATEGORY 1: AEROSPACE KINETIC & BLACKBODY WEAPONS ---
  {
    id: 'axiom_pdw_762', category: 'WEAPON', key: '1', name: 'AXIOM-762 PDW (Suppressed Short-Barrel)', costAFK: 280,
    desc: 'Compact 7.62x39mm tactical carbine with silent captured buffer. Fires subsonic heavy slugs that stagger Howard by 3.5m on torso hits without alerting rival Syndicate crews.',
    ballistics: { muzzleVelMps: 315.0, fireRateRpm: 650, magCapacity: 30, recoilPitchRad: 0.022, recoilYawRad: 0.008, howardKnockbackM: 3.5, howardStunSec: 0.65, kelvinTracer: 3200, damage: 34 },
    pbrSpec: { metalness: 0.88, roughness: 0.24, emissiveHex: 0xffb74d },
  },
  {
    id: 'paseo_arc_railgun', category: 'WEAPON', key: '2', name: 'PASEO-9K Electromagnetic Coil Lance', costAFK: 450,
    desc: 'Hyper-velocity Mach-4 rail lance powered by Unit 04 capacitor cells. Pierces brick cover on Prospect Ave and strips Howard’s 11500K singularity shield for 4.5 seconds.',
    ballistics: { muzzleVelMps: 1360.0, fireRateRpm: 75, magCapacity: 6, recoilPitchRad: 0.068, recoilYawRad: 0.014, howardKnockbackM: 9.0, howardStunSec: 4.5, kelvinTracer: 11500, pierce: true, stripsShield: 4.5, damage: 140 },
    pbrSpec: { metalness: 0.92, roughness: 0.14, emissiveHex: 0xd8b4fe },
  },
  {
    id: 'independence_scatter_12', category: 'WEAPON', key: '3', name: 'INDEPENDENCE-12 Inertia Breacher', costAFK: 220,
    desc: 'Semi-auto 12-gauge inertia shotgun loaded with magnesium-tungsten flechettes. Devastating close-quarters stopping power in narrow alleys and Truth Ave chokepoints.',
    ballistics: { muzzleVelMps: 420.0, fireRateRpm: 210, magCapacity: 8, pellets: 8, spreadRad: 0.055, recoilPitchRad: 0.055, recoilYawRad: 0.018, howardKnockbackM: 6.2, howardStunSec: 1.8, kelvinTracer: 6800, damage: 16 },
    pbrSpec: { metalness: 0.82, roughness: 0.30, emissiveHex: 0x38e8ff },
  },
  {
    id: 'kc9_sidearm', category: 'WEAPON', key: '4', name: 'KC-9 Sidearm', costAFK: 90,
    desc: 'Compact 9mm service pistol. Cheap, quick, reliable — the first gun most runners carry. 15-round magazine.',
    ballistics: { muzzleVelMps: 360.0, fireRateRpm: 400, magCapacity: 15, recoilPitchRad: 0.03, recoilYawRad: 0.01, howardKnockbackM: 1.6, howardStunSec: 0.35, kelvinTracer: 3200, damage: 26 },
    pbrSpec: { metalness: 0.85, roughness: 0.28, emissiveHex: 0xffd27a },
  },
  // --- CATEGORY 2: TACTICAL FIELD TOOLS & BREACHING GEAR ---
  {
    id: 'grapple_winch_mk2', category: 'TOOL', name: 'Titan-Carbon Grapple Winch Mk.II', costAFK: 190,
    desc: 'Upgrades tether range to 68 meters with motorized high-torque reel-in (18 m/s) for instant vertical rooftop escapes above Prospect and Independence Ave.',
    effect: { grappleRangeM: 68.0, winchSpeedMps: 18.0 }, pbrSpec: { metalness: 0.90, roughness: 0.20, emissiveHex: 0x38e8ff },
  },
  {
    id: 'kerr_phase_cloak', category: 'TOOL', key: 'X', name: 'Zero-Allocation Kerr Phase Cloak', costAFK: 340,
    desc: 'Bends light around your PBR silhouette for 8 seconds—breaking Howard’s proximity radar lock and allowing silent passage past Bound Sentinels. Press X (25 s cooldown).',
    effect: { cloakDurationSec: 8.0, cooldownSec: 25.0 }, pbrSpec: { metalness: 0.40, roughness: 0.10, emissiveHex: 0x9333ea },
  },
  {
    id: 'seismic_thumper_beacon', category: 'TOOL', key: 'T', consumable: true, name: 'Q64.64 Seismic Decoy Thumper', costAFK: 160,
    desc: 'Deployable ground spike that broadcasts a spoofed 11500K SHA-256 signature—luring Howard 60 meters away from your active pod extraction. Press T to throw. Stackable.',
    effect: { decoyDurationSec: 12.0, lureRadiusM: 85.0, throwM: 60 }, pbrSpec: { metalness: 0.85, roughness: 0.28, emissiveHex: 0xf5b942 },
  },
  // --- CATEGORY 3: BIOMETRIC SUPPLIES & SOUL-LEDGER CONSUMABLES ---
  {
    id: 'soul_anchor_syringe', category: 'SUPPLY', consumable: true, name: 'Umbilical Soul-Anchor Injector', costAFK: 260,
    desc: 'Emergency cryptographic adrenaline stim. Instantly restores 100% stamina and prevents Howard’s 8m proximity tether from binding your soul once per run.',
    effect: { staminaRestore: 100, soulShieldCharges: 1 }, pbrSpec: { metalness: 0.70, roughness: 0.18, emissiveHex: 0x5ef29c },
  },
  {
    id: 'unit04_coolant_canister', category: 'SUPPLY', consumable: true, name: 'Liquid Helium Pod Coolant', costAFK: 140,
    desc: 'Drops relay reactor temperature from 11500K Singularity down to 3200K Idle during Task 7, cutting hold time in half.',
    effect: { hashSpeedMult: 2.0 }, pbrSpec: { metalness: 0.80, roughness: 0.22, emissiveHex: 0x38e8ff },
  },
  {
    id: 'ammo_bundle', category: 'SUPPLY', consumable: true, name: 'Ammo Bundle', costAFK: 60,
    desc: 'Two spare magazines for every gun you own (Coil Lance: six capacitor rounds). Crates on the street and downed Syndicate shooters drop more.',
    effect: { mags: 2 }, pbrSpec: { metalness: 0.6, roughness: 0.4, emissiveHex: 0x16a34a },
  },
  {
    id: 'kevlar_vest', category: 'SUPPLY', consumable: true, name: 'Paseo Kevlar Vest', costAFK: 160,
    desc: 'Body armour: soaks 60% of incoming Syndicate fire until it wears through (100 armour). Buy again to refill.',
    effect: { armor: 100 }, pbrSpec: { metalness: 0.2, roughness: 0.8, emissiveHex: 0x4f6a8a },
  },
  {
    id: 'field_medkit', category: 'SUPPLY', consumable: true, name: 'Field Medkit', costAFK: 45,
    desc: 'Patches you up for +50 health (Tasha, a paramedic, gets +75). Press H to use. Stackable.',
    effect: { heal: 50 }, pbrSpec: { metalness: 0.3, roughness: 0.6, emissiveHex: 0xd94040 },
  },
]);

export const SHIELD_KNOCKBACK = 0.15, SHIELD_STUN = 0.3;

/** Swept segment (p0→p1) vs Howard's upright cylinder. Returns hit fraction or null. */
export function segmentHitsCylinder(p0, p1, cx, cz, radius, yMin, yMax) {
  const dx = p1.x - p0.x, dz = p1.z - p0.z, L2 = dx * dx + dz * dz;
  let t = L2 > 1e-9 ? ((cx - p0.x) * dx + (cz - p0.z) * dz) / L2 : 0;
  t = Math.max(0, Math.min(1, t));
  const x = p0.x + dx * t, z = p0.z + dz * t, y = p0.y + (p1.y - p0.y) * t;
  return Math.hypot(x - cx, z - cz) < radius && y >= yMin && y <= yMax ? t : null;
}

export class AxiomArmorySystem {
  constructor(scene, camera) {
    this.scene = scene; this.camera = camera;
    this.equippedWeapon = null; this.ammoInMag = 0; this.fireCooldown = 0; this.reloadTimer = 0;
    this.reserve = null; // { weaponId: rounds } — limited ammo; null means unlimited (tests)
    this.cloakTimer = 0; this.cloakCooldown = 0;
    this.recoilOffsetZ = 0; this.swayTime = 0;
    this.maxProjectiles = 512;
    const boltGeo = new THREE.BoxGeometry(0.04, 0.04, 0.65);
    this.projectiles = Array.from({ length: this.maxProjectiles }, () => {
      const m = new THREE.Mesh(boltGeo, new THREE.MeshBasicMaterial({ color: 0xf5b942 }));
      m.visible = false; m.frustumCulled = false; scene.add(m);
      return { active: false, pos: new THREE.Vector3(), prev: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, knockback: 0, stunSec: 0, strips: 0, pierce: false, mesh: m };
    });
    this.next = 0;
    this.viewModel = new THREE.Group(); camera.add(this.viewModel);
    this.muzzleFlash = new THREE.PointLight(0xffb74d, 0, 12);
    this.muzzleFlash.position.set(0.24, -0.16, -0.85); this.viewModel.add(this.muzzleFlash);
    this._v = new THREE.Vector3(); this._near = [];
  }
  take(id, n) { if (!this.reserve) return n; const have = this.reserve[id] || 0, t = Math.min(n, have); this.reserve[id] = have - t; return t; }
  rounds(id) { return this.reserve ? (this.reserve[id] || 0) : Infinity; }
  equipWeapon(spec) {
    const prev = this.equippedWeapon;
    if (prev && this.reserve && this.ammoInMag > 0 && this.reloadTimer <= 0) this.reserve[prev.id] = (this.reserve[prev.id] || 0) + this.ammoInMag;
    this.equippedWeapon = spec; this.ammoInMag = spec ? this.take(spec.id, spec.ballistics.magCapacity) : 0; this.reloadTimer = 0;
    while (this.viewModel.children.length > 1) this.viewModel.remove(this.viewModel.children[1]);
    if (!spec) return;
    const body = new THREE.MeshStandardMaterial({ color: 0x141822, metalness: spec.pbrSpec.metalness, roughness: spec.pbrSpec.roughness });
    const glow = new THREE.MeshBasicMaterial({ color: spec.pbrSpec.emissiveHex });
    const gun = new THREE.Group();
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.44), body);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, spec.id === 'paseo_arc_railgun' ? 0.56 : 0.36, 12), body);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, spec.id === 'paseo_arc_railgun' ? -0.44 : -0.34);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.42), glow); rail.position.set(0, 0.062, -0.12);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.06), body); grip.position.set(0, -0.1, 0.1); grip.rotation.x = 0.3;
    gun.add(receiver, barrel, rail, grip);
    if (spec.id === 'independence_scatter_12') { const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 10), body); pump.rotation.x = Math.PI / 2; pump.position.set(0, -0.025, -0.3); gun.add(pump); }
    gun.scale.setScalar(0.62); gun.position.set(0.2, -0.19, -0.42); gun.traverse((o) => { o.frustumCulled = false; });
    this.viewModel.add(gun);
    this.muzzleFlash.color.setHex(spec.pbrSpec.emissiveHex);
  }
  reload() { const w = this.equippedWeapon; if (w && this.reloadTimer <= 0 && this.ammoInMag < w.ballistics.magCapacity && this.rounds(w.id) > 0) this.reloadTimer = 1.4; }
  /** core: AxiomHyperGeodesicCore (recoil writes yaw/pitch back to the caller via return) */
  fire() {
    const w = this.equippedWeapon;
    if (!w || this.fireCooldown > 0 || this.reloadTimer > 0) return null;
    if (this.ammoInMag <= 0) { this.reload(); return this.rounds(w.id) > 0 ? null : { dry: true }; }
    const b = w.ballistics;
    this.fireCooldown = 60 / b.fireRateRpm; this.ammoInMag--;
    if (this.ammoInMag === 0 && this.rounds(w.id) > 0) this.reloadTimer = 1.4; // tactical auto-reload
    this.recoilOffsetZ = 0.085; this.muzzleFlash.intensity = 18;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const origin = this.camera.position.clone().addScaledVector(forward, 0.8);
    for (let k = 0; k < (b.pellets || 1); k++) {
      const p = this.projectiles[this.next]; this.next = (this.next + 1) % this.maxProjectiles;
      const dir = forward.clone();
      if (b.spreadRad) { dir.x += (Math.random() - 0.5) * b.spreadRad; dir.y += (Math.random() - 0.5) * b.spreadRad; dir.z += (Math.random() - 0.5) * b.spreadRad; dir.normalize(); }
      p.active = true; p.pos.copy(origin); p.prev.copy(origin); p.vel.copy(dir).multiplyScalar(b.muzzleVelMps);
      p.life = 1.6; p.knockback = b.howardKnockbackM; p.stunSec = b.howardStunSec; p.strips = b.stripsShield || 0; p.pierce = !!b.pierce; p.damage = b.damage || 20;
      p.mesh.material.color.setHex(w.pbrSpec.emissiveHex); p.mesh.position.copy(origin); p.mesh.lookAt(this._v.copy(origin).add(dir)); p.mesh.visible = true;
    }
    return { pitch: b.recoilPitchRad, yaw: (Math.random() - 0.5) * b.recoilYawRad };
  }
  activateCloak(item) {
    if (this.cloakCooldown > 0) return false;
    this.cloakTimer = item.effect.cloakDurationSec; this.cloakCooldown = item.effect.cooldownSec; return true;
  }
  get cloaked() { return this.cloakTimer > 0; }
  /** Steps rounds; returns hits [{target:'howard'|'person', index, damage, knockbackM, stunSec, strips, dir}].
   *  targets: [{x, z, alive}] — Sentinels and Syndicate crews (pedestrians are never targets). */
  update(dt, speedMps, howard, spatialIndex, targets = []) {
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.reloadTimer > 0) { this.reloadTimer -= dt; const w = this.equippedWeapon; if (this.reloadTimer <= 0 && w) this.ammoInMag += this.take(w.id, w.ballistics.magCapacity - this.ammoInMag); }
    this.cloakTimer = Math.max(0, this.cloakTimer - dt); this.cloakCooldown = Math.max(0, this.cloakCooldown - dt);
    this.muzzleFlash.intensity = Math.max(0, this.muzzleFlash.intensity - 140 * dt);
    this.recoilOffsetZ += (0 - this.recoilOffsetZ) * Math.min(1, 16 * dt);
    this.swayTime += dt * (1.5 + speedMps * 0.8);
    this.viewModel.position.set(Math.cos(this.swayTime * 0.5) * 0.008, Math.sin(this.swayTime) * 0.008 - (this.reloadTimer > 0 ? 0.12 : 0), this.recoilOffsetZ);
    const hits = [];
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0 || p.pos.y < 0) { p.active = false; p.mesh.visible = false; continue; }
      p.prev.copy(p.pos);
      p.vel.y -= 9.81 * dt; p.vel.multiplyScalar(1 - 0.08 * dt);
      p.pos.addScaledVector(p.vel, dt); p.mesh.position.copy(p.pos);
      // Buildings stop rounds (the Coil Lance pierces brick).
      if (!p.pierce && spatialIndex) {
        const seg = p.pos.distanceTo(p.prev), d = this._v.copy(p.pos).sub(p.prev).normalize();
        const list = spatialIndex.queryRadius((p.pos.x + p.prev.x) / 2, (p.pos.z + p.prev.z) / 2, seg / 2 + 2, this._near);
        let blocked = false;
        for (const c of list) { const t = rayAABB(p.prev.x, p.prev.y, p.prev.z, d.x, d.y, d.z, c.minX, 0, c.minZ, c.maxX, c.maxY || 20, c.maxZ); if (t !== null && t <= seg) { blocked = true; break; } }
        if (blocked) { p.active = false; p.mesh.visible = false; continue; }
      }
      if (howard && howard.visible) {
        if (segmentHitsCylinder(p.prev, p.pos, howard.position.x, howard.position.z, 1.0, 0, 2.3) !== null) {
          p.active = false; p.mesh.visible = false;
          hits.push({ target: 'howard', knockbackM: p.knockback, stunSec: p.stunSec, strips: p.strips, dir: new THREE.Vector3(p.vel.x, 0, p.vel.z).normalize() });
          continue;
        }
      }
      for (let i = 0; i < targets.length; i++) {
        const s = targets[i]; if (s.alive === false) continue;
        if (segmentHitsCylinder(p.prev, p.pos, s.x, s.z, 0.6, 0, 2) !== null) { p.active = false; p.mesh.visible = false; hits.push({ target: 'person', index: i, damage: p.damage, stunSec: 2 }); break; }
      }
    }
    return hits;
  }
}
