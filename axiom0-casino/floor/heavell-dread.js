/**
 * The house keeps working on him. Twelve pieces of Howard's hundred-element codex (2026-12-23), by his numbers: 1 the cut that never
 * closes, 3 footsteps behind his, 6 three knocks, 10 the figurine's weight near a drop, 13 its hands closing, 24 it begs when he's
 * nearly gone, 38 the stain that never clears, 46 his misses read back to him, 58 the growl near a seam, 64 the late echo of his own
 * sword, 65 somebody at the window, 67 a hallway that breathes. 51, 55 and 56 were already in the building.
 * The eyes, the pulse and the dread that climbs the longer he stays are from his AtmosphericDreadEngine.
 */
import * as THREE from './three.module.js';
export class Dread {
  constructor(scene, snd, still) {
    this.snd = snd; this.still = still; const m = this.drops = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7a0810, roughness: 0.15, metalness: 0.1, emissive: 0x3a0206, polygonOffset: true, polygonOffsetFactor: -2 }), 60); m.frustumCulled = false; m.count = 0; scene.add(m); this.o = new THREE.Object3D(); this.at = new THREE.Vector3();
    const ball = this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 14), new THREE.MeshStandardMaterial({ color: 0xd8c8b8, emissive: 0x5a1a14, roughness: 0.15, fog: false }), 40), iris = this.irises = new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 16, 12).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: 0x7a0c08, fog: false }), 40), pupil = this.pupils = new THREE.InstancedMesh(new THREE.SphereGeometry(0.36, 12, 10).translate(0, 0, 0.82), new THREE.MeshBasicMaterial({ color: 0x020000, fog: false }), 40); for (const e of [ball, iris, pupil]) { e.frustumCulled = false; e.count = 0; scene.add(e); } this.reset();
  }
  /** They never blink. All of them watch his head. */
  watch(list, p) { const o = this.o, n = Math.min(40, list.length); this.at.set(p.x, p.y + 1.6, p.z); for (let i = 0; i < n; i++) { const [x, y, z, r] = list[i]; o.position.set(x, y, z); o.scale.setScalar(r); o.lookAt(this.at); o.updateMatrix(); for (const m of [this.balls, this.irises, this.pupils]) m.setMatrixAt(i, o.matrix); } o.rotation.set(0, 0, 0); for (const m of [this.balls, this.irises, this.pupils]) { m.count = n; m.instanceMatrix.needsUpdate = true; } }
  reset() { this.n = 0; this.drops.count = 0; this.drip = 5; this.knock = 16; this.step = 0; this.late = []; this.flash = 0; this.sky = 7; this.growl = 0; this.tick = 1; this.level = 0.25; this.beat = 3; this.thump = 0; for (const m of [this.balls, this.irises, this.pupils]) m.count = 0; }
  later(s, f) { this.late.push({ s, f }); }
  knocks(wait = 0) { const s = this.snd; for (const d of [0, 0.72, 1.44]) this.later(wait + d + 0.01, () => { s.tone(62, 0.3, 0.42, 'sine', 27); s.hiss(0.05, 0.12, 240); }); }
  /** He swings; a long way off, three seconds later, somebody else does. */
  swing(set) { if (set === 'house') this.later(2.9, () => { this.snd.hiss(0.2, 0.07, 1900, 1.1, 'bandpass'); this.snd.tone(430, 0.14, 0.02, 'triangle', 200); }); }
  /** Returns how far the figurine is pulling his eyes down. */
  update(dt, { game, play, bob, zone, speed }) {
    const p = play.p, s = this.snd, on = s.on, set = play.stage.set, owes = game.ledger.count('debt') > 0, cut = game.level.id !== 1 || play.spots.some((q) => q.id === 'figure' && q.done) || game.stage > 0; for (const l of this.late) if ((l.s -= dt) <= 0 && on) l.f(); this.late = this.late.filter((l) => l.s > 0);
    if (cut && p.ground && (this.drip -= dt) <= 0) { this.drip = 9; const o = this.o, k = this.n++ % 60, big = 0.7 + (k * 7 % 5) * 0.2; o.position.set(p.x - Math.cos(p.yaw) * 0.28, p.y + 0.03, p.z + Math.sin(p.yaw) * 0.28); o.scale.set(big, 1, big * 0.85); o.updateMatrix(); this.drops.setMatrixAt(k, o.matrix); this.drops.count = Math.min(60, this.n); this.drops.instanceMatrix.needsUpdate = true; if (on) s.tone(900, 0.05, 0.03, 'sine', 420); }
    const step = Math.floor(bob * 2 / Math.PI); if (step !== this.step) { this.step = step; if (owes && p.ground && speed > 1 && !play.stage.nave) this.later(0.42, () => s.hiss(0.07, 0.07, 520, 1, 'bandpass')); }
    if (cut && !play.stage.nave && !play.ball?.on && (this.knock -= dt) <= 0) { this.knock = 31 + (this.n * 7) % 16; this.knocks(); }
    this.level = Math.min(1, this.level + dt * (0.005 + game.ledger.count('debt') * 0.0012)); this.thump = Math.max(0, this.thump - dt * 1.7); if (set !== 'home' && (this.beat -= dt) <= 0) { this.beat = 4.4 - this.level * 2.4; this.thump = 1; if (on) { const v = 0.12 + this.level * 0.26; s.tone(52, 0.2, v, 'sine', 24); this.later(0.24, () => { s.tone(42, 0.2, v, 'sine', 22); s.hiss(0.24, 0.05 * this.level, 1100, 6, 'bandpass'); }); } }
    if (zone.eyes2) this.watch(zone.eyes2, p); if (zone.veins) { zone.veins.t.value = this.still ? 0 : play.t; zone.veins.d.value = this.level; }
    if (set === 'home') { if ((this.tick -= dt) <= 0) { this.tick = 1; this.tock = !this.tock; if (on) s.tone(this.tock ? 920 : 680, 0.045, 0.05, 'triangle', 180); } if ((this.sky -= dt) <= 0) { this.sky = 15; this.flash = 1; this.later(0.9, () => s.hiss(2.4, 0.2, 130)); } this.flash = Math.max(0, this.flash - dt * 1.1); if (zone.pane) zone.pane.value = this.still ? this.flash * 0.4 : this.flash; }
    if (play.stage.turns) { const near = Math.max(Math.abs(p.x) - 8, p.z - 22); if (near > 0 && (this.growl -= dt) <= 0) { this.growl = 3; if (on) { s.tone(38, 2.6, 0.4, 'sawtooth', 31); s.hiss(2.2, 0.16, 120); } } if (!this.still) zone.base.g?.scale.set(1 + Math.sin(play.t * 1.57) * 0.022, 1 + Math.sin(play.t * 1.57) * 0.03, 1); }
    if (this.still || !game.ledger.wish || !p.ground || !game.level.id || !play.edgeAhead(p.yaw)) return 0; return 0.02;
  }
  /** 38: what never washes out. */
  stain(ledger) { return Math.min(0.12, ledger.count('debt') * 0.04) + (this.still ? 0.5 : this.thump) * this.level * 0.22; }
}
