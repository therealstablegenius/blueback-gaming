/**
 * Truth Ave Relay — TACTICAL LOADOUT (Howard's TacticalLoadoutSystem spec).
 * Unlocked once with AfroKoin; charges recharge on the spec cooldowns during a run.
 *   M67-X Plasma Frag (hold Z to cook, release to throw) · ARC-9 EMP Overloader (K)
 *   Adreno-Core Stim (J) · Aegis Hard-Light Barricade (L) · Pulse-Echo Recon Dart (M)
 * (The spec's G/Q/X/V/F/C keys already run the jammer, grapple, cloak, car, decoy and crouch.)
 * Throwables bounce off KC buildings and the street; the barricade blocks Syndicate fire.
 */
import * as THREE from './three.module.js';

export const TACTICAL_CATALOG = Object.freeze({
  frag_grenade: { id: 'frag_grenade', key: 'Z', name: 'M67-X Plasma Frag', costAFK: 180, maxCharges: 2, cooldown: 12.0, fuseTime: 2.6, throwSpeed: 24.0, damage: 165, radius: 8.5, color: 0xff4500,
    desc: 'Hold Z to cook (2.6 s fuse), release to throw. Bounces off walls; 165 damage in 8.5 m. 2 charges, 12 s recharge. The blast can hurt you.' },
  emp_pulse: { id: 'emp_pulse', key: 'K', name: 'ARC-9 EMP Overloader', costAFK: 220, maxCharges: 2, cooldown: 10.0, throwSpeed: 28.0, damage: 45, stunDuration: 4.5, radius: 14.0, color: 0x00e5ff,
    desc: 'Press K: bursts on impact — 14 m sphere stuns Syndicate crews 4.5 s (they can\u2019t shoot) and strips Howard\u2019s 11500K shield. 2 charges, 10 s recharge.' },
  stim_injector: { id: 'stim_injector', key: 'J', name: 'Adreno-Core Stim', costAFK: 150, maxCharges: 2, cooldown: 14.0, healAmount: 55, speedMultiplier: 1.35, duration: 6.0, color: 0x39ff14,
    desc: 'Press J: +55 health and +35% walk/sprint speed for 6 s. 2 charges, 14 s recharge.' },
  deploy_shield: { id: 'deploy_shield', key: 'L', name: 'Aegis Hard-Light Barricade', costAFK: 200, maxCharges: 1, cooldown: 18.0, shieldHp: 350, duration: 16.0, color: 0x3b82f6,
    desc: 'Press L: drops a 350-HP hard-light wall in front of you for 16 s. Syndicate bullets stop on it; yours pass through. 18 s recharge.' },
  recon_dart: { id: 'recon_dart', key: 'M', name: 'Pulse-Echo Recon Dart', costAFK: 120, maxCharges: 2, cooldown: 11.0, dartSpeed: 42.0, scanRadius: 26.0, duration: 10.0, color: 0xffd700,
    desc: 'Press M: fires a sonar dart that sticks to walls and pings every 1.4 s for 10 s, marking crews and Howard within 26 m through walls. 2 charges.' },
});
export const TACTICAL_ORDER = ['frag_grenade', 'emp_pulse', 'stim_injector', 'deploy_shield', 'recon_dart'];

/** Point inside a building box? */
function insideBox(list, x, y, z) {
  for (const c of list) if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && y < (c.maxY || 20)) return c;
  return null;
}

function hexTexture(color) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const x = c.getContext('2d');
  const col = '#' + color.toString(16).padStart(6, '0');
  x.fillStyle = 'rgba(30,60,140,.25)'; x.fillRect(0, 0, 128, 96); x.strokeStyle = col; x.lineWidth = 2;
  const r = 10, h = r * Math.sqrt(3);
  for (let row = -1; row < 7; row++) for (let col2 = -1; col2 < 9; col2++) {
    const cx = col2 * r * 1.5, cy = row * h + (col2 % 2 ? h / 2 : 0);
    x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export class TacticalSystem {
  constructor(scene, { audio } = {}) {
    this.scene = scene; this.audio = audio;
    this.owned = []; this.equipment = {};
    for (const id of TACTICAL_ORDER) this.equipment[id] = { spec: TACTICAL_CATALOG[id], charges: 0, recharge: 0 };
    this.thrown = []; this.shockwaves = []; this.shields = []; this.darts = [];
    this.cooking = false; this.cookTimer = 0; this.stimLeft = 0;
    this.hexTex = hexTexture(TACTICAL_CATALOG.deploy_shield.color);
  }
  /** Start of a run: unlocked items come full. */
  reset(owned) {
    this.owned = owned.slice();
    for (const id of TACTICAL_ORDER) { const e = this.equipment[id]; e.charges = this.owned.includes(id) ? e.spec.maxCharges : 0; e.recharge = 0; }
    for (const o of this.thrown) this.scene.remove(o.mesh); this.thrown.length = 0;
    for (const s of this.shockwaves) this.scene.remove(s.mesh); this.shockwaves.length = 0;
    for (const s of this.shields) this.scene.remove(s.mesh); this.shields.length = 0;
    for (const d of this.darts) this.scene.remove(d.mesh); this.darts.length = 0;
    this.cooking = false; this.stimLeft = 0;
  }
  has(id) { return this.owned.includes(id) && this.equipment[id].charges > 0; }
  _use(id) { if (!this.has(id)) return false; this.equipment[id].charges--; return true; }
  _throwDir(camera, up) { const d = new THREE.Vector3(0, up, -1).normalize().applyQuaternion(camera.quaternion); return d; }

  startCook() { if (this.cooking || !this.has('frag_grenade')) return false; this.cooking = true; this.cookTimer = TACTICAL_CATALOG.frag_grenade.fuseTime; this.audio?.playTone?.(1200, 0.07, 'triangle', 0.12); return true; }
  releaseFrag(camera, carryVel) {
    if (!this.cooking) return false; this.cooking = false;
    if (!this._use('frag_grenade')) return false;
    const spec = TACTICAL_CATALOG.frag_grenade, dir = this._throwDir(camera, 0.14);
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), new THREE.MeshStandardMaterial({ color: 0x22252a, emissive: spec.color, emissiveIntensity: 1.5 }));
    mesh.position.copy(camera.position).addScaledVector(dir, 0.75); this.scene.add(mesh);
    this.thrown.push({ type: 'frag', mesh, vel: dir.multiplyScalar(spec.throwSpeed).add(carryVel || new THREE.Vector3()), fuse: Math.max(0.15, this.cookTimer), bounce: 0.48, spec });
    return true;
  }
  throwEmp(camera) {
    if (!this._use('emp_pulse')) return false;
    const spec = TACTICAL_CATALOG.emp_pulse, dir = this._throwDir(camera, 0.1);
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 1), new THREE.MeshBasicMaterial({ color: spec.color }));
    mesh.position.copy(camera.position).addScaledVector(dir, 0.75); this.scene.add(mesh);
    this.thrown.push({ type: 'emp', mesh, vel: dir.multiplyScalar(spec.throwSpeed), fuse: 3.0, bounce: 0, spec });
    return true;
  }
  useStim() {
    if (this.stimLeft > 0 || !this._use('stim_injector')) return 0;
    this.stimLeft = TACTICAL_CATALOG.stim_injector.duration;
    this.audio?.playTone?.(280, 0.28, 'sine', 0.2); this.audio?.playTone?.(880, 0.2, 'sine', 0.12, 0.12);
    return TACTICAL_CATALOG.stim_injector.healAmount;
  }
  get speedMult() { return this.stimLeft > 0 ? TACTICAL_CATALOG.stim_injector.speedMultiplier : 1; }
  deployBarricade(px, pz, feetY, yaw) {
    if (!this._use('deploy_shield')) return false;
    const spec = TACTICAL_CATALOG.deploy_shield, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const x = px + fx * 2.2, z = pz + fz * 2.2, alongX = Math.abs(fz) > Math.abs(fx); // wall faces the player
    const mat = new THREE.MeshStandardMaterial({ color: spec.color, emissive: spec.color, emissiveIntensity: 0.65, map: this.hexTex, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(alongX ? 2.6 : 0.12, 1.9, alongX ? 0.12 : 2.6), mat);
    mesh.position.set(x, feetY + 0.95, z); this.scene.add(mesh);
    const col = { minX: x - (alongX ? 1.3 : 0.2), maxX: x + (alongX ? 1.3 : 0.2), minZ: z - (alongX ? 0.2 : 1.3), maxZ: z + (alongX ? 0.2 : 1.3), maxY: feetY + 1.9, barricade: true };
    const s = { mesh, col, hp: spec.shieldHp, life: spec.duration };
    col.onBlock = (dmg) => { s.hp -= dmg; mesh.material.opacity = 0.25 + 0.3 * Math.max(0, s.hp / spec.shieldHp); };
    this.shields.push(s); this.audio?.playTone?.(600, 0.3, 'sawtooth', 0.12);
    return true;
  }
  /** Colliders that block Syndicate fire (and the runner's body). */
  get colliders() { return this.shields.map((s) => s.col); }
  fireDart(camera) {
    if (!this._use('recon_dart')) return false;
    const spec = TACTICAL_CATALOG.recon_dart, dir = this._throwDir(camera, 0);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.35, 8), new THREE.MeshBasicMaterial({ color: spec.color }));
    mesh.position.copy(camera.position).addScaledVector(dir, 0.6); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); this.scene.add(mesh);
    this.darts.push({ mesh, vel: dir.multiplyScalar(spec.dartSpeed), stuck: false, life: spec.duration, pulse: 0, spec });
    this.audio?.playTone?.(1500, 0.06, 'triangle', 0.1);
    return true;
  }
  _shockwave(pos, radius, color, dur) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, wireframe: true, depthWrite: false }));
    mesh.position.copy(pos); this.scene.add(mesh); this.shockwaves.push({ mesh, radius, dur, t: 0 });
  }
  /**
   * Steps everything. ctx: { spatialIndex, feetY(x,z) }.
   * Returns events: [{type:'frag'|'emp', x,y,z, radius, damage, stun}] and [{type:'scan', x,z,radius}].
   */
  update(dt, ctx) {
    const ev = [];
    for (const id of TACTICAL_ORDER) {
      const e = this.equipment[id];
      if (!this.owned.includes(id) || e.charges >= e.spec.maxCharges) { e.recharge = 0; continue; }
      e.recharge += dt; if (e.recharge >= e.spec.cooldown) { e.charges++; e.recharge = 0; }
    }
    if (this.cooking) { this.cookTimer -= dt; if (this.cookTimer <= 0) this.cookedOff = true; }
    if (this.stimLeft > 0) this.stimLeft = Math.max(0, this.stimLeft - dt);
    const near = [];
    for (let i = this.thrown.length - 1; i >= 0; i--) {
      const o = this.thrown[i], p = o.mesh.position;
      o.fuse -= dt; o.vel.y -= 20 * dt;
      const nx = p.x + o.vel.x * dt, ny = p.y + o.vel.y * dt, nz = p.z + o.vel.z * dt;
      const list = ctx.spatialIndex ? ctx.spatialIndex.queryRadius(nx, nz, 3, near) : [];
      const hit = insideBox(list, nx, ny, nz);
      if (hit) {
        if (o.type === 'emp') o.fuse = 0;
        else {
          // bounce off the face we entered through
          if (!insideBox([hit], nx, p.y, p.z)) o.vel.x *= -o.bounce;
          else if (!insideBox([hit], p.x, p.y, nz)) o.vel.z *= -o.bounce;
          else o.vel.y = Math.abs(o.vel.y) * o.bounce;
        }
      } else p.set(nx, ny, nz);
      const floor = ctx.feetY ? ctx.feetY(p.x, p.z) : 0;
      if (p.y <= floor + 0.12) {
        p.y = floor + 0.12;
        if (o.type === 'emp') o.fuse = 0; else { o.vel.y = Math.abs(o.vel.y) * o.bounce; o.vel.x *= 0.72; o.vel.z *= 0.72; }
      }
      o.mesh.rotation.x += 8 * dt; o.mesh.rotation.z += 6 * dt;
      if (o.fuse <= 0) {
        const s = o.spec;
        this._shockwave(p, s.radius, s.color, o.type === 'frag' ? 0.35 : 0.4);
        if (o.type === 'frag') this.audio?.explosion?.(); else { this.audio?.playTone?.(1200, 0.36, 'sawtooth', 0.25); this.audio?.playTone?.(65, 0.3, 'sawtooth', 0.2, 0.05); }
        ev.push({ type: o.type, x: p.x, y: p.y, z: p.z, radius: s.radius, damage: s.damage, stun: s.stunDuration || 0 });
        this.scene.remove(o.mesh); o.mesh.geometry.dispose(); o.mesh.material.dispose(); this.thrown.splice(i, 1);
      }
    }
    for (let i = this.darts.length - 1; i >= 0; i--) {
      const d = this.darts[i]; d.life -= dt; const p = d.mesh.position;
      if (!d.stuck) {
        const nx = p.x + d.vel.x * dt, ny = p.y + d.vel.y * dt, nz = p.z + d.vel.z * dt;
        const list = ctx.spatialIndex ? ctx.spatialIndex.queryRadius(nx, nz, 3, near) : [];
        const floor = ctx.feetY ? ctx.feetY(nx, nz) : 0;
        if (insideBox(list, nx, ny, nz) || ny <= floor) { d.stuck = true; d.pulse = 0; } else p.set(nx, ny, nz);
      } else {
        d.pulse -= dt;
        if (d.pulse <= 0) { d.pulse = 1.4; this._shockwave(p, d.spec.scanRadius, d.spec.color, 0.55); ev.push({ type: 'scan', x: p.x, z: p.z, radius: d.spec.scanRadius }); this.audio?.playTone?.(1800, 0.05, 'sine', 0.05); }
      }
      if (d.life <= 0) { this.scene.remove(d.mesh); this.darts.splice(i, 1); }
    }
    for (let i = this.shields.length - 1; i >= 0; i--) {
      const s = this.shields[i]; s.life -= dt;
      if (s.life <= 0 || s.hp <= 0) { this.scene.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh.material.dispose(); this.shields.splice(i, 1); }
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i]; s.t += dt; const k = s.t / s.dur;
      if (k >= 1) { this.scene.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh.material.dispose(); this.shockwaves.splice(i, 1); }
      else { s.mesh.scale.setScalar(0.5 + (s.radius - 0.5) * k); s.mesh.material.opacity = (1 - k) * 0.45; }
    }
    return ev;
  }
  /** Splash falloff 1 → 0 across the radius. */
  static falloff(dist, radius) { return dist >= radius ? 0 : 1 - dist / radius; }
}
