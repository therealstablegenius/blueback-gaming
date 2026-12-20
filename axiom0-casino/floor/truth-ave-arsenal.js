/**
 * Truth Ave Relay — ARSENAL (Howard's ArsenalSystem spec, wired into the AfroKoin armory).
 *  - 6 weapons: VX-9 Pulse Carbine, SG-12 Breach Enforcer, M99 Kinetic Railgun, K-Vector 1050 SMG,
 *    HX-40 Thermobaric Launcher, Tactical Blade — sold alongside the original 4 guns
 *  - Attachments (optic / muzzle / underbarrel / magazine, blade edges) unlocked with AfroKoin,
 *    fitted per weapon in the Gunsmith; stats are recomputed from the fitted kit
 *  - Procedural viewmodel built from the kit (shared by the in-run viewmodel and the Gunsmith bench)
 *  - Pooled brass shell casings + muzzle-flash star
 * AfroKoin are Blueback demo credits: nonredeemable, no real money.
 */
import * as THREE from './three.module.js';

// Attachment catalogue. cost = AfroKoin unlock (once; then fits any compatible weapon).
export const ATTACHMENTS = Object.freeze({
  // Optics
  iron_sights: { name: 'Iron Sights', slot: 'optic', cost: 0, zoomFov: 65, adsSpeed: 14, spreadMult: 1.0 },
  holo_sight: { name: 'Holographic Sight', slot: 'optic', cost: 60, zoomFov: 52, adsSpeed: 12, spreadMult: 0.85 },
  reflex_dot: { name: 'Micro Red Dot', slot: 'optic', cost: 50, zoomFov: 58, adsSpeed: 16, spreadMult: 0.9 },
  scope_8x: { name: '8x Ballistic Scope', slot: 'optic', cost: 140, zoomFov: 18, adsSpeed: 7, spreadMult: 0.25, scope: true },
  thermal_optic: { name: 'Thermal Optic', slot: 'optic', cost: 120, zoomFov: 48, adsSpeed: 10, spreadMult: 0.85, thermal: true },
  // Muzzles
  standard_muzzle: { name: 'Factory Muzzle', slot: 'muzzle', cost: 0, damageMult: 1.0, recoilMult: 1.0, silent: false, rangeMult: 1.0 },
  suppressor: { name: 'Tactical Suppressor', slot: 'muzzle', cost: 90, damageMult: 0.92, recoilMult: 0.88, silent: true, rangeMult: 0.9 },
  compensator: { name: 'Ported Compensator / Muzzle Brake', slot: 'muzzle', cost: 70, damageMult: 1.0, recoilMult: 0.72, silent: false, rangeMult: 1.05 },
  choke_barrel: { name: 'Full Choke', slot: 'muzzle', cost: 60, damageMult: 1.05, recoilMult: 1.0, silent: false, rangeMult: 1.25, spreadMult: 0.65 },
  heavy_barrel: { name: 'Heavy Barrel', slot: 'muzzle', cost: 80, damageMult: 1.15, recoilMult: 1.15, silent: false, rangeMult: 1.2 },
  // Underbarrel
  no_grip: { name: 'Bare Rail', slot: 'underbarrel', cost: 0, recoilMult: 1.0, moveSpeedMult: 1.0, hipSpreadMult: 1.0 },
  vertical_grip: { name: 'Vertical Foregrip / Bipod', slot: 'underbarrel', cost: 55, recoilMult: 0.78, moveSpeedMult: 0.97, hipSpreadMult: 0.85 },
  laser_sight: { name: '5mW Tactical Laser / Designator', slot: 'underbarrel', cost: 65, recoilMult: 0.95, moveSpeedMult: 1.0, hipSpreadMult: 0.55, hasLaser: true },
  // Magazines
  std_mag: { name: 'Standard Mag', slot: 'magazine', cost: 0, magMult: 1.0, reloadMult: 1.0 },
  ext_mag: { name: 'Extended / Drum Mag (+50%)', slot: 'magazine', cost: 80, magMult: 1.5, reloadMult: 1.2 },
  fast_mag: { name: 'Quick-Eject / AP Mag', slot: 'magazine', cost: 70, magMult: 1.0, reloadMult: 0.68 },
  // Blade edges
  plain_edge: { name: 'Factory Edge', slot: 'edge', cost: 0, damageMult: 1.0 },
  carbon_edge: { name: 'Carbon Edge', slot: 'edge', cost: 70, damageMult: 1.3 },
  emp_emitter: { name: 'EMP Emitter', slot: 'edge', cost: 150, damageMult: 1.0, emp: 2.5 },
});
export const SLOTS = ['optic', 'muzzle', 'underbarrel', 'magazine'];
export const DEFAULT_FIT = { optic: 'iron_sights', muzzle: 'standard_muzzle', underbarrel: 'no_grip', magazine: 'std_mag', edge: 'plain_edge' };

/** The 6 Arsenal weapons in the armory's catalog format (category WEAPON, arsenal: true). */
export const ARSENAL_WEAPONS = [
  {
    id: 'pulse_carbine', category: 'WEAPON', arsenal: true, key: '5', name: 'VX-9 Pulse Carbine', costAFK: 320,
    desc: 'Full-auto assault rifle, 750 RPM, 28 damage, 1.8× headshots. Takes sights, suppressor, foregrip and extended mags.',
    ballistics: { muzzleVelMps: 900, fireRateRpm: 750, auto: true, magCapacity: 30, damage: 28, headshotMult: 1.8, spreadRad: 0.012, adsSpread: 0.002, recoilPitchRad: 0.018, recoilYawRad: 0.009, reloadSec: 1.65, rangeM: 250, howardKnockbackM: 2.8, howardStunSec: 0.5, kelvinTracer: 6800 },
    color: 0x2b303a, accent: 0x00f0ff, pbrSpec: { metalness: 0.75, roughness: 0.3, emissiveHex: 0x00f0ff },
    compat: { optic: ['iron_sights', 'holo_sight', 'reflex_dot', 'thermal_optic'], muzzle: ['standard_muzzle', 'suppressor', 'compensator'], underbarrel: ['no_grip', 'vertical_grip', 'laser_sight'], magazine: ['std_mag', 'ext_mag', 'fast_mag'] },
  },
  {
    id: 'void_shotgun', category: 'WEAPON', arsenal: true, key: '6', name: 'SG-12 Breach Enforcer', costAFK: 260,
    desc: 'Pump-action tactical shotgun: 10-pellet buckshot, 16 damage per pellet. Reflex sight, full choke, laser and drum mag.',
    ballistics: { muzzleVelMps: 520, fireRateRpm: 95, auto: false, magCapacity: 8, damage: 16, pellets: 10, headshotMult: 1.4, spreadRad: 0.075, adsSpread: 0.042, recoilPitchRad: 0.065, recoilYawRad: 0.025, reloadSec: 2.1, rangeM: 45, howardKnockbackM: 5.5, howardStunSec: 1.5, kelvinTracer: 6800 },
    color: 0x1e2024, accent: 0xff5500, pbrSpec: { metalness: 0.75, roughness: 0.3, emissiveHex: 0xff5500 },
    compat: { optic: ['iron_sights', 'reflex_dot', 'holo_sight'], muzzle: ['standard_muzzle', 'choke_barrel'], underbarrel: ['no_grip', 'laser_sight', 'vertical_grip'], magazine: ['std_mag', 'ext_mag'] },
  },
  {
    id: 'rail_sniper', category: 'WEAPON', arsenal: true, key: '7', name: 'M99 Kinetic Railgun', costAFK: 520,
    desc: 'Semi-auto anti-materiel rifle: 115 damage, 2.5× headshots, 600 m. 8x scope, muzzle brake, bipod, AP mag.',
    ballistics: { muzzleVelMps: 1400, fireRateRpm: 48, auto: false, magCapacity: 5, damage: 115, headshotMult: 2.5, spreadRad: 0.045, adsSpread: 0.0002, recoilPitchRad: 0.095, recoilYawRad: 0.015, reloadSec: 2.4, rangeM: 600, howardKnockbackM: 8, howardStunSec: 2.5, kelvinTracer: 11500 },
    color: 0x383e42, accent: 0xffd700, pbrSpec: { metalness: 0.8, roughness: 0.25, emissiveHex: 0xffd700 },
    compat: { optic: ['iron_sights', 'scope_8x', 'thermal_optic'], muzzle: ['standard_muzzle', 'suppressor', 'compensator'], underbarrel: ['no_grip', 'vertical_grip'], magazine: ['std_mag', 'fast_mag'] },
  },
  {
    id: 'arc_smg', category: 'WEAPON', arsenal: true, key: '8', name: 'K-Vector 1050 SMG', costAFK: 300,
    desc: 'Close-quarters shredder: 1050 RPM, 19 damage, high mobility. Red dot, compensator, angled grip, fast mag.',
    ballistics: { muzzleVelMps: 800, fireRateRpm: 1050, auto: true, magCapacity: 25, damage: 19, headshotMult: 1.6, spreadRad: 0.022, adsSpread: 0.006, recoilPitchRad: 0.014, recoilYawRad: 0.014, reloadSec: 1.25, rangeM: 110, howardKnockbackM: 1.4, howardStunSec: 0.3, kelvinTracer: 3200 },
    color: 0x25282c, accent: 0x39ff14, pbrSpec: { metalness: 0.75, roughness: 0.3, emissiveHex: 0x39ff14 },
    compat: { optic: ['iron_sights', 'reflex_dot', 'holo_sight'], muzzle: ['standard_muzzle', 'suppressor', 'compensator'], underbarrel: ['no_grip', 'vertical_grip', 'laser_sight'], magazine: ['std_mag', 'ext_mag', 'fast_mag'] },
  },
  {
    id: 'plasma_launcher', category: 'WEAPON', arsenal: true, key: '9', name: 'HX-40 Thermobaric Launcher', costAFK: 600,
    desc: 'Single-shot heavy ordnance: arcing round, 145 splash damage in 6.5 m. Thermal optic, heavy barrel, laser designator. Careful — the blast hurts you too.',
    ballistics: { muzzleVelMps: 48, fireRateRpm: 55, auto: false, magCapacity: 4, damage: 145, splashM: 6.5, gravity: 14, spreadRad: 0.01, adsSpread: 0.003, recoilPitchRad: 0.085, recoilYawRad: 0.02, reloadSec: 2.6, rangeM: 300, howardKnockbackM: 10, howardStunSec: 3, kelvinTracer: 11500 },
    color: 0x2f352f, accent: 0xff2a55, pbrSpec: { metalness: 0.7, roughness: 0.35, emissiveHex: 0xff2a55 },
    compat: { optic: ['iron_sights', 'holo_sight', 'thermal_optic'], muzzle: ['standard_muzzle', 'heavy_barrel'], underbarrel: ['no_grip', 'vertical_grip', 'laser_sight'], magazine: ['std_mag'] },
  },
  {
    id: 'tactical_blade', category: 'WEAPON', arsenal: true, key: '0', name: 'Tactical Blade', costAFK: 120,
    desc: 'Melee: instant 85-damage slash, no ammo, plus a 1.5 s sprint boost. Carbon Edge (+30%) or EMP Emitter (stuns and strips Howard\u2019s shield).',
    ballistics: { melee: true, fireRateRpm: 110, auto: false, magCapacity: 0, damage: 85, reachM: 2.6, howardKnockbackM: 4, howardStunSec: 1.2 },
    color: 0x2a2d33, accent: 0xe5e7eb, pbrSpec: { metalness: 0.9, roughness: 0.2, emissiveHex: 0xe5e7eb },
    compat: { edge: ['plain_edge', 'carbon_edge', 'emp_emitter'] },
  },
];

/** Fitted kit for a weapon: only owned + compatible attachments, defaults elsewhere. */
export function fitFor(weapon, fits = {}, ownedAtt = []) {
  const f = {}, chosen = fits[weapon.id] || {};
  for (const [slot, list] of Object.entries(weapon.compat || {})) {
    const k = chosen[slot];
    f[slot] = k && list.includes(k) && (ATTACHMENTS[k].cost === 0 || ownedAtt.includes(k)) ? k : DEFAULT_FIT[slot];
  }
  return f;
}

/** Effective numbers for a weapon with a kit (all weapons; non-arsenal guns ignore attachments). */
export function effectiveStats(weapon, fit = {}) {
  const b = weapon.ballistics, A = (s) => ATTACHMENTS[fit[s] || DEFAULT_FIT[s]];
  const o = A('optic'), m = A('muzzle'), u = A('underbarrel'), g = A('magazine'), e = A('edge');
  const arsenal = !!weapon.arsenal;
  return {
    damage: b.damage * (arsenal ? (b.melee ? e.damageMult : m.damageMult) : 1),
    rangeM: (b.rangeM || 220) * (arsenal ? m.rangeMult : 1),
    recoilMult: arsenal ? m.recoilMult * u.recoilMult : 1,
    hipSpread: (b.spreadRad || 0.004) * (arsenal ? o.spreadMult * (m.spreadMult || 1) * u.hipSpreadMult : 1),
    adsSpread: (b.adsSpread ?? (b.spreadRad || 0.004) * 0.4) * (arsenal ? o.spreadMult * (m.spreadMult || 1) : 1),
    magCapacity: Math.round((b.magCapacity || 0) * (arsenal ? g.magMult : 1)),
    reloadSec: (b.reloadSec || 1.4) * (arsenal ? g.reloadMult : 1),
    zoomFov: arsenal ? o.zoomFov : 62, adsSpeed: arsenal ? o.adsSpeed : 14,
    silent: arsenal && !!m.silent, laser: arsenal && !!u.hasLaser, scope: arsenal && !!o.scope, thermal: arsenal && !!o.thermal,
    moveMult: arsenal ? u.moveSpeedMult : 1, emp: arsenal && b.melee ? (e.emp || 0) : 0,
    headshotMult: b.headshotMult || 1.5,
  };
}

/** Procedural gun model from the kit (spec viewmodel builder, plus a blade). Local −Z = forward. */
export function buildGunModel(weapon, fit = {}) {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: weapon.color, metalness: 0.75, roughness: 0.3 });
  const accent = new THREE.MeshBasicMaterial({ color: weapon.accent });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111215, metalness: 0.85, roughness: 0.25 });
  if (weapon.ballistics.melee) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.045, 0.34), new THREE.MeshStandardMaterial({ color: fit.edge === 'carbon_edge' ? 0x1a1a1a : 0xd6d9de, metalness: 1, roughness: 0.12 }));
    blade.position.set(0, 0.01, -0.2);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.023, 0.07, 4), blade.material); tip.rotation.x = -Math.PI / 2; tip.position.set(0, 0.01, -0.4); tip.scale.x = 0.25;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.015), dark); guard.position.set(0, 0, -0.025);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.13, 10), dark); handle.rotation.x = Math.PI / 2; handle.position.set(0, -0.005, 0.045);
    g.add(blade, tip, guard, handle);
    if (fit.edge === 'emp_emitter') { const coil = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 16), new THREE.MeshBasicMaterial({ color: 0x00e5ff })); coil.position.set(0, 0, -0.05); g.add(coil); }
    g.userData.muzzle = new THREE.Vector3(0, 0, -0.42);
    return g;
  }
  const id = weapon.id;
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.46), body);
  const barrelLen = id === 'rail_sniper' ? 0.55 : id === 'arc_smg' ? 0.22 : id === 'plasma_launcher' ? 0.3 : 0.36;
  const barrelR = id === 'plasma_launcher' ? 0.05 : 0.017;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(barrelR, barrelR * 1.1, barrelLen, 12), dark);
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.025, -0.23 - barrelLen / 2);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.012, 0.38), accent); strip.position.set(0, 0.035, -0.02);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.06), dark); grip.position.set(0, -0.1, 0.12); grip.rotation.x = 0.3;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.2), body); stock.position.set(0, -0.01, 0.32);
  g.add(receiver, barrel, strip, grip, stock);
  if (id === 'void_shotgun') { const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.15, 10), dark); pump.rotation.x = Math.PI / 2; pump.position.set(0, -0.03, -0.32); g.add(pump); }
  let tipZ = -0.23 - barrelLen;
  if (fit.optic && fit.optic !== 'iron_sights') {
    const h = fit.optic === 'scope_8x' ? 0.055 : 0.04, len = fit.optic === 'scope_8x' ? 0.24 : 0.09;
    const om = fit.optic === 'scope_8x' ? new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len, 14), dark) : new THREE.Mesh(new THREE.BoxGeometry(0.045, h, len), dark);
    if (fit.optic === 'scope_8x') om.rotation.x = Math.PI / 2;
    om.position.set(0, 0.085, 0.02);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), new THREE.MeshBasicMaterial({ color: fit.optic === 'thermal_optic' ? 0xff7a00 : weapon.accent }));
    lens.position.set(0, 0.085, 0.02 + len / 2 + 0.002);
    g.add(om, lens);
  } else { const post = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.03, 0.008), dark); post.position.set(0, 0.075, tipZ + 0.06); g.add(post); }
  if (fit.muzzle && fit.muzzle !== 'standard_muzzle') {
    const r = fit.muzzle === 'suppressor' ? 0.026 : fit.muzzle === 'heavy_barrel' ? barrelR * 1.35 : 0.022;
    const len = fit.muzzle === 'suppressor' ? 0.18 : fit.muzzle === 'heavy_barrel' ? 0.12 : 0.08;
    const mm = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), dark); mm.rotation.x = Math.PI / 2; mm.position.set(0, 0.025, tipZ - len / 2);
    g.add(mm); tipZ -= len;
  }
  if (fit.underbarrel === 'vertical_grip') { const vg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.035), dark); vg.position.set(0, -0.085, -0.17); g.add(vg); }
  else if (fit.underbarrel === 'laser_sight') {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.07), dark); pod.position.set(0.045, 0.01, -0.18);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 30, 6), new THREE.MeshBasicMaterial({ color: 0xff0033, transparent: true, opacity: 0.45, depthWrite: false }));
    beam.rotation.x = Math.PI / 2; beam.position.set(0.045, 0.01, -15.2); beam.name = 'laser';
    g.add(pod, beam);
  }
  if (id !== 'plasma_launcher') {
    const magLen = fit.magazine === 'ext_mag' ? 0.22 : 0.14;
    const mag = new THREE.Mesh(id === 'void_shotgun' && fit.magazine === 'ext_mag' ? new THREE.CylinderGeometry(0.06, 0.06, 0.07, 16) : new THREE.BoxGeometry(0.042, magLen, 0.065), dark);
    mag.position.set(0, -0.06 - magLen / 2, -0.04); mag.rotation.x = 0.15; g.add(mag);
  }
  g.userData.muzzle = new THREE.Vector3(0, 0.025, tipZ - 0.02);
  g.userData.port = new THREE.Vector3(0.045, 0.04, -0.06);
  return g;
}

/** Brass casings (pooled) and a muzzle-flash star on the viewmodel. */
export class GunFX {
  constructor(scene) {
    this.scene = scene;
    const geo = new THREE.CylinderGeometry(0.006, 0.006, 0.028, 6), mat = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.95, roughness: 0.25 });
    this.casings = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(geo, mat); m.visible = false; scene.add(m); return { m, v: new THREE.Vector3(), spin: new THREE.Vector3(), life: 0, floor: 0 }; });
    this.next = 0;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.25, 'rgba(255,200,80,.9)'); gr.addColorStop(1, 'rgba(255,120,0,0)');
    x.fillStyle = gr; x.beginPath();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = i % 2 ? 12 : 32; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
    x.fill();
    this.flash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.flash.visible = false; this.flash.frustumCulled = false; this.flashT = 0;
    this._v = new THREE.Vector3(); this._q = new THREE.Quaternion();
  }
  /** gun: the viewmodel gun group (in camera space); feetY: ground under the shooter */
  shot(gun, camera, silent, feetY, eject = true) {
    if (gun && gun.userData.muzzle) {
      if (this.flash.parent !== gun) gun.add(this.flash);
      this.flash.position.copy(gun.userData.muzzle); this.flash.rotation.z = Math.random() * Math.PI;
      this.flash.scale.setScalar(silent ? 0.35 : 0.8 + Math.random() * 0.5); this.flash.visible = true; this.flashT = silent ? 0.03 : 0.05;
    }
    if (!eject || !gun || !gun.userData.port) return;
    const c = this.casings[this.next]; this.next = (this.next + 1) % this.casings.length;
    gun.localToWorld(c.m.position.copy(gun.userData.port));
    camera.getWorldQuaternion(this._q);
    c.v.set(1.6 + Math.random(), 1.4 + Math.random() * 0.8, 0.3).applyQuaternion(this._q);
    c.spin.set(Math.random() * 20, Math.random() * 20, Math.random() * 20);
    c.life = 2.2; c.floor = feetY + 0.01; c.m.visible = true;
  }
  update(dt) {
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) this.flash.visible = false; }
    for (const c of this.casings) {
      if (!c.m.visible) continue;
      c.life -= dt; if (c.life <= 0) { c.m.visible = false; continue; }
      c.v.y -= 9.8 * dt; c.m.position.addScaledVector(c.v, dt);
      c.m.rotation.x += c.spin.x * dt; c.m.rotation.y += c.spin.y * dt; c.m.rotation.z += c.spin.z * dt;
      if (c.m.position.y < c.floor) { c.m.position.y = c.floor; c.v.y = Math.abs(c.v.y) * 0.35; c.v.x *= 0.5; c.v.z *= 0.5; c.spin.multiplyScalar(0.5); }
    }
  }
}
