/**
 * RANCH RAIDS — the fight itself, on the estate grounds, with the Truth Ave arsenal.
 *  Your gun is the one you have equipped in the Truth Ave armory (with its fitted attachments); with nothing owned
 *  you get the ranch's lever rifle. Ranch hands (Truth Ave crew archetypes) hold the house for an owner who isn't
 *  there. An owner who comes to defend is the other player, live: shots between you go through the server.
 *  Your armor from the Truth Ave armory soaks half of each hit until it's gone. C uses a medkit from your pack.
 */
import * as THREE from './three.module.js';
import { StreetCombat } from './truth-ave-combat.js';
import { ARSENAL_WEAPONS, buildGunModel, effectiveStats, fitFor } from './truth-ave-arsenal.js';
import { AXIOM_ARMORY_CATALOG } from './truth-ave-armory.js';
import { FIGHTER_HP, RANCH_HANDS, pickWeapon, takeHit, rayCylinder } from './estate-raid-core.js';

export const RAID_WEAPONS = [...AXIOM_ARMORY_CATALOG.filter((i) => i.category === 'WEAPON'), ...ARSENAL_WEAPONS];
const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (parent || document.body).append(e); return e; };

export class RanchFight {
  /** o: { scene, camera, me() → {x, z, y, yaw, camYaw, speed, mesh}, ground(x, z), blocked(x, z), remote(id) → mesh|null, sendHit(id, dmg, head), onEvent(type, data) } */
  constructor(o) {
    this.o = o; this.active = false; this.arena = new THREE.Group(); o.scene.add(this.arena);
    this.combat = new StreetCombat(this.arena, { audio: { gunshot: (d, kind, pan) => this.boom(d, pan), whiz: () => {} } });
    this.ui = el('div', 'rf-hud'); this.ui.hidden = true;
    this.cross = el('div', 'rf-cross', this.ui); this.status = el('div', 'rf-status', this.ui);
    const bars = el('div', 'rf-bars', this.ui); this.hpEl = el('div', 'rf-hp', bars); this.armEl = el('div', 'rf-armor', bars); this.ammoEl = el('div', 'rf-ammo', bars);
    this.hitFx = el('div', 'rf-hitfx', this.ui);
    const tb = el('div', 'rf-touch', this.ui), fire = el('button', '', tb, 'FIRE'), rel = el('button', '', tb, 'RELOAD'), med = el('button', '', tb, 'MEDKIT');
    fire.type = rel.type = med.type = 'button';
    fire.addEventListener('pointerdown', (e) => { e.preventDefault(); this.trigger = true; }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) fire.addEventListener(ev, () => { this.trigger = false; });
    rel.addEventListener('click', () => this.reload()); med.addEventListener('click', () => this.medkit());
    this.trigger = false; this.ac = null;
  }
  /** opts: { side: 'raider'|'defender', estate, center: {x, z}, padY, hands, owner, save, opponent } */
  start(opts) {
    this.stop(true); Object.assign(this, { side: opts.side, estate: opts.estate, padY: opts.padY, opponent: opts.opponent || null, active: true, cleared: false, downSent: false, t: 0, spawned: 0 });
    this.arena.position.set(0, opts.padY, 0);
    const A = (opts.save && opts.save.armory) || {}; this.save = opts.save;
    this.weapon = pickWeapon(opts.save, RAID_WEAPONS);
    this.fit = this.weapon.arsenal ? fitFor(this.weapon, (A.att && A.att.fit) || {}, (A.att && A.att.owned) || []) : {};
    this.stats = effectiveStats(this.weapon, this.fit); const b = this.weapon.ballistics;
    this.mag = this.stats.magCapacity || b.magCapacity || 8; this.ammo = this.mag; this.cool = 0; this.reloading = 0;
    this.auto = b.auto ?? (b.fireRateRpm >= 300); this.interval = 60 / (b.fireRateRpm || 120);
    this.hp = FIGHTER_HP; this.armor = Math.max(0, Math.min(100, A.armor || 0)); this.medkits = A.medkits || 0;
    // the gun in your hand
    const me = this.o.me(), rig = me.mesh.userData.rig; this.gun = buildGunModel(this.weapon, this.fit); this.gun.scale.setScalar(1.0);
    if (rig) { this.gun.position.set(0, -0.32 * rig.s, 0.12); this.gun.rotation.set(-Math.PI / 2, 0, 0); rig.arms[0].elbow.add(this.gun); }
    // ranch hands spread around the house, facing the way the raider came
    const n = opts.hands || 0;
    for (let k = 0; k < n; k++) { const a = (k / Math.max(1, n)) * Math.PI * 2 + 0.4, d = 26 + (k % 3) * 9; let x = opts.center.x + Math.sin(a) * d, z = opts.center.z + Math.cos(a) * d; if (this.o.blocked(x, z)) { x += 6; z += 6; } this.combat.spawnBot(RANCH_HANDS[k % RANCH_HANDS.length], x, z); this.spawned++; }
    this.ui.hidden = false; this.paint();
  }
  stop(quiet) {
    this.active = false; this.trigger = false; this.combat.reset(); this.ui.hidden = true;
    if (this.gun) { this.gun.parent?.remove(this.gun); this.gun = null; }
    if (!quiet) this.o.onEvent?.('stopped');
  }
  setOpponent(id) { this.opponent = id; }
  get handsLeft() { return this.combat.alive; }
  reload() { if (!this.active || this.reloading > 0 || this.ammo >= this.mag) return; this.reloading = this.stats.reloadSec || 2; this.paint(); }
  medkit() { if (!this.active || this.medkits <= 0 || this.hp >= FIGHTER_HP) return; this.medkits--; this.hp = Math.min(FIGHTER_HP, this.hp + 45); if (this.save && this.save.armory) this.save.armory.medkits = this.medkits; this.o.onEvent?.('medkit', this.medkits); this.paint(); }
  /** A hit from the other player (relayed by the server). */
  applyHit(dmg) { if (!this.active) return; const r = takeHit(this.hp, this.armor, dmg); this.hp = r.hp; this.armor = r.armor; this.flash(); this.paint(); if (this.hp <= 0) this.down(); }
  down() { if (this.downSent) return; this.downSent = true; this.paint(); this.o.onEvent?.('down'); }
  flash() { this.hitFx.classList.remove('on'); void this.hitFx.offsetWidth; this.hitFx.classList.add('on'); }
  boom(d = 10, pan = 0) {
    try { if (!this.ac) this.ac = new (window.AudioContext || window.webkitAudioContext)(); const ac = this.ac, t = ac.currentTime, n = ac.sampleRate * 0.25, buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; src.buffer = buf; f.type = 'lowpass'; f.frequency.value = Math.max(500, 4000 - d * 40); g.gain.value = Math.min(0.6, 6 / (d + 6));
      src.connect(f).connect(g); if (p) { p.pan.value = pan; g.connect(p).connect(ac.destination); } else g.connect(ac.destination); src.start(t); } catch { /* no audio */ }
  }
  /** Fire one trigger pull: hitscan from the camera through the crosshair, with the gun's spread and pellets. */
  shoot() {
    const cam = this.o.camera, b = this.weapon.ballistics, st = this.stats, me = this.o.me();
    const o = cam.getWorldPosition(new THREE.Vector3()), fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const muzzle = new THREE.Vector3(me.x + Math.sin(me.camYaw) * 0.6, me.y + 1.4, me.z + Math.cos(me.camYaw) * 0.6);
    const pellets = b.pellets || 1, spread = st.hipSpread || 0.006, range = st.rangeM || 200;
    let total = 0, head = false, hitAny = false; const botDmg = new Map();
    for (let p = 0; p < pellets; p++) {
      const d = fwd.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2 * spread, (Math.random() - 0.5) * 2 * spread, (Math.random() - 0.5) * 2 * spread)).normalize();
      let best = range, target = null;
      this.combat.crew.forEach((c, i) => { if (c.down) return; const tt = rayCylinder(o, d, { x: c.x, z: c.z, y0: this.padY, y1: this.padY + c.h, r: 0.45 * c.spec.scale }); if (tt > 0 && tt < best) { best = tt; target = { bot: i, y: o.y + d.y * tt, top: this.padY + c.h }; } });
      const om = this.opponent ? this.o.remote(this.opponent) : null;
      if (om) { const gp = om.position, tt = rayCylinder(o, d, { x: gp.x, z: gp.z, y0: gp.y, y1: gp.y + 1.85, r: 0.45 }); if (tt > 0 && tt < best) { best = tt; target = { player: true, y: o.y + d.y * tt, top: gp.y + 1.85 }; } }
      const end = o.clone().addScaledVector(d, Math.min(best, range));
      if (p < 3) this.combat.tracer(muzzle.x, muzzle.y - this.padY, muzzle.z, end.x, end.y - this.padY, end.z, this.weapon.accent || 0xffd27a);
      if (!target) continue; hitAny = true;
      const isHead = target.y > target.top - 0.3, dmg = (st.damage || b.damage) * (isHead ? (st.headshotMult || 1.5) : 1);
      if (target.player) { total += dmg; head = head || isHead; }
      else botDmg.set(target.bot, (botDmg.get(target.bot) || 0) + dmg);
    }
    for (const [i, dmg] of botDmg) { const c = this.combat.crew[i]; this.combat.damage(i, Math.round(dmg), { x: c.x, y: c.h * 0.7, z: c.z }); }
    if (total > 0 && this.opponent) this.o.sendHit(this.opponent, Math.min(200, Math.round(total)), head);
    if (hitAny) { this.cross.classList.remove('hit'); void this.cross.offsetWidth; this.cross.classList.add('hit'); }
    this.boom(2, 0);
  }
  update(dt) {
    if (!this.active) return; this.t += dt; const me = this.o.me();
    // aim pose: the gun arm up, toward the crosshair
    const rig = me.mesh.userData.rig; if (rig) { rig.arms[0].sh.rotation.x = -1.45; rig.arms[0].elbow.rotation.x = -0.1; me.mesh.rotation.y = me.camYaw; }
    if (this.reloading > 0) { this.reloading -= dt; if (this.reloading <= 0) this.ammo = this.mag; }
    this.cool -= dt;
    if (this.trigger && this.cool <= 0 && this.reloading <= 0 && this.hp > 0) {
      if (this.ammo <= 0) this.reload(); else { this.ammo--; this.cool = this.interval; this.shoot(); if (!this.auto) this.trigger = false; }
    }
    const out = this.combat.update(dt, { px: me.x, py: me.y + 1.75 - this.padY, pz: me.z, yaw: me.camYaw, speed: me.speed, inCar: false, active: false, safe: true, los: () => true, blocked: this.o.blocked });
    for (const h of out.hits) { const r = takeHit(this.hp, this.armor, h.damage); this.hp = r.hp; this.armor = r.armor; this.flash(); }
    for (const k of out.pickups) if (k === 'med') this.hp = Math.min(FIGHTER_HP, this.hp + 30);
    if (this.hp <= 0 && !this.downSent) this.down();
    if (this.spawned > 0 && this.combat.alive === 0 && !this.cleared && this.side === 'raider') { this.cleared = true; this.o.onEvent?.('cleared'); }
    if ((this.paintT = (this.paintT || 0) - dt) <= 0) { this.paintT = 0.15; this.paint(); }
  }
  paint() {
    this.hpEl.textContent = `HEALTH ${Math.ceil(this.hp)}`; this.hpEl.classList.toggle('low', this.hp < 35);
    this.armEl.textContent = this.armor > 0 ? `ARMOR ${Math.ceil(this.armor)}` : ''; this.armEl.hidden = this.armor <= 0;
    this.ammoEl.textContent = `${this.weapon.name.toUpperCase()} · ${this.reloading > 0 ? 'RELOADING' : `${this.ammo}/${this.mag}`}${this.medkits ? ` · MEDKITS ${this.medkits}` : ''}`;
    const base = this.side === 'raider' ? `${this.spawned ? `RANCH HANDS LEFT: ${this.combat.alive}` : 'RAID'}${this.opponent ? ' · THE OWNER IS HERE' : ''}${this.note ? ' · ' + this.note : ''}` : `DEFEND YOUR RANCH${this.combat.alive ? ` · HANDS ${this.combat.alive}` : ''}`;
    this.status.textContent = this.hp <= 0 ? 'DOWN' : this.reloading > 0 ? 'RELOADING…' : base;
  }
}
