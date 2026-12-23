/**
 * St. Louis: Eight Nights. Howard's request (2026-12-23): eight missions, one an hour, each darker, on real streets, with what he
 * learned in HEAVELL (the sword, the parry, the shadow step, the second jump, the chain, the lit blade) and in the Kansas City games
 * (climbing, vaulting, sliding, running walls). Every night starts from something in the St. Louis news and then stops being true.
 * Rules only. Buildings, streets and public facts are real. The people, the dead and the bargains are made up.
 */
import { Veil } from './heavell-core.js';
import { clear } from './queen-core.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Night extends Veil {
  constructor(stage, game) { super(stage, game); this.dolls = (stage.dolls || []).map(([x, y, z, yaw = 0]) => ({ doll: true, x, y, z, yaw, home: { x, z, yaw }, broken: 0, awake: false, seen: true, v: 0 })); this.fallT = 1; this.fallN = 0; }
  step(dt, i) { super.step(dt, i); if (this.over || this.game.asking || this.stop > 0) return; if (this.dolls.length) this.still(dt, i.yaw, i.half || 0.92); if (this.stage.falls) this.letters(dt); }
  /** They only move when he isn't looking. Looking is a skill: keep them in front of you, or keep something solid between. */
  watched(d, yaw, half) { const p = this.p, dx = d.x - p.x, dz = d.z - p.z, r = Math.hypot(dx, dz); if (r < 0.5) return true; return Math.abs(wrap(Math.atan2(-dx, -dz) - yaw)) < half && clear({ x: p.x, y: p.y + 1.55, z: p.z }, { x: d.x, y: d.y + 1.3, z: d.z }, this.solids); }
  still(dt, yaw, half) {
    const p = this.p; let near = 99; for (const d of this.dolls) {
      const r = far(d, p), same = Math.abs(d.y - p.y) < 1.5; if (d.broken > 0) { d.broken -= dt; if (d.broken <= 0) Object.assign(d, { x: d.home.x, z: d.home.z, yaw: d.home.yaw, awake: false }); continue; } d.seen = this.watched(d, yaw, half); d.v = 0; if (!d.awake) { if (r < (this.stage.wake || 13) && same) d.awake = true; else continue; } if (d.seen || !same) continue;
      if (r < 1.15) { this.hit(this.stage.grip || 24, 'doll'); this.game.emit('grab', d); d.broken = 4; continue; } const v = Math.min(this.stage.haste || 3.6, r * 3) * dt, mx = (p.x - d.x) / r * v, mz = (p.z - d.z) / r * v; d.yaw = Math.atan2(p.x - d.x, p.z - d.z); if (this.tread(d, d.x + mx, d.z + mz) || this.tread(d, d.x + mx, d.z) || this.tread(d, d.x, d.z + mz)) { d.v = v / dt; near = Math.min(near, r); } }
    if (near < 9 && (this.creak = (this.creak || 0) - dt) <= 0) { this.creak = 0.45 + near * 0.05; this.game.emit('creak', { r: near }); }
  }
  /** The sword breaks them. They come back together where they started, when nobody's looking. */
  shoot(yaw) { const n = this.game.swings; super.shoot(yaw); if (this.game.swings === n) return; const p = this.p; for (const d of this.dolls) if (d.broken <= 0 && far(d, p) < 2.7 && Math.abs(d.y - p.y) < 1.6 && Math.abs(wrap(Math.atan2(-(d.x - p.x), -(d.z - p.z)) - yaw)) < 1.1) { d.broken = 9; this.combo++; this.comboT = 1.25; this.stop = 0.03; this.game.hits++; this.game.feed(8); this.game.emit('shatter', d); } }
  /** The name on the building is coming down a letter at a time. A shadow, a second and a bit, then the letter. */
  letters(dt) { const f = this.stage.falls, p = this.p; if (p.z > f.from || p.z < f.to || (this.fallT -= dt) > 0) return; this.fallT = f.every; this.rocks.push({ ch: f.text[this.fallN++ % f.text.length], x: p.x + p.vx * 0.55, z: p.z + p.vz * 0.55, y: p.y, t: 1.3 }); this.game.emit('creak', { r: 4 }); }
}
