/**
 * Show Me the Dark. Howard's request (2026-12-23): eight missions, one an hour, each darker, on real streets, with what he
 * learned in HEAVELL (the sword, the parry, the shadow step, the second jump, the chain, the lit blade) and in the Kansas City games
 * (climbing, vaulting, sliding, running walls). Every night starts from something in the St. Louis news and then stops being true.
 * Rules only. Buildings, streets and public facts are real. The people, the dead and the bargains are made up.
 */
import { Veil } from './heavell-core.js';
import { clear } from './queen-core.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Night extends Veil {
  constructor(stage, game) { super(stage, game); this.dolls = (stage.dolls || []).map(([x, y, z, yaw = 0]) => ({ doll: true, x, y, z, yaw, home: { x, z, yaw }, broken: 0, awake: false, seen: true, v: 0 })); this.fallT = 1; this.fallN = 0; this.trains = (stage.trains || []).map((q) => ({ len: 62, ...q, x: null })); this.level = 0; this.fires2 = (stage.barrels || []).map(([x, z, blue]) => ({ x, z, blue: !!blue })); this.cold = stage.chill ? 0 : undefined; this.trail = []; this.copies = []; for (let i = 0; i < (stage.copies || 0); i++) this.copy(); }
  /** Night 2 on: the chains hang there for anybody. */
  get chains() { return !!this.stage.rings && (!this.stage.chainsAfter || !!this.spots.find((q) => q.id === this.stage.chainsAfter)?.done); }
  step(dt, i) { super.step(dt, i); if (this.over || this.game.asking || this.stop > 0) return; if (this.dolls.length) this.still(dt, i.yaw, i.half || 0.92); if (this.stage.falls) this.letters(dt); if (this.trains.length) this.rails(dt); if (this.copies.length) this.echo(dt); if (this.stage.chill) this.freeze(dt); if (this.stage.surge) this.flood(dt); if (this.stage.balls) this.wreck(dt); }
  touch(q) { super.touch(q); if (q.copy) this.copy(); if (q.light) { this.fires2.push({ x: q.x, z: q.z, blue: false }); this.game.emit('ignite', {}); } }
  fall() { super.fall(); this.trail = []; if (this.stage.chill) this.cold = Math.min(this.cold, 35); }
  /** Night 4: the cold. It climbs all the time. An orange fire takes it off him. A blue one only looks like it does. At the top it starts on him. */
  freeze(dt) {
    const p = this.p; let near = null, d0 = 5; for (const f of this.fires2) { const d = far(f, p); if (d < d0) { d0 = d; near = f; } } this.by = near; const was = this.cold;
    this.cold = Math.max(0, Math.min(100, this.cold + (near ? (near.blue ? 13 : -30) : this.stage.chill) * dt)); if (near?.blue && d0 > 1.4) { p.vx += (near.x - p.x) / d0 * 5 * dt; p.vz += (near.z - p.z) / d0 * 5 * dt; } if (near && !near.blue && this.game.blood < 45) this.game.feed(14 * dt);
    if (this.cold >= 100) { if ((this.bite = (this.bite || 0) - dt) <= 0) { this.bite = 1; this.p.hurt = 0; this.hit(9, 'cold'); this.game.emit('freezing', {}); } } else if (Math.floor(was / 20) < Math.floor(this.cold / 20)) this.game.emit('frost', { n: this.cold }); if (this.game.blood < 16 && this.solids.some((b) => b.ice && !b.gone && Math.abs((b.z0 + b.z1) / 2 - p.z) < 6)) this.game.blood = 16; // there's always one step left in him at the ice
  }
  /** Night 6: a wrecking ball, on its own time. Where it is across the way, and how high off the ground. */
  crane(q, t = this.t) { const a = Math.sin(t * q.w + (q.phase || 0)); return { x: (q.x || 0) + a * q.wide, y: (q.y || 0) + 1.15 + a * a * 2.6, v: Math.cos(t * q.w + (q.phase || 0)) * q.w * q.wide }; }
  wreck(dt) { const p = this.p; for (const q of this.stage.balls) { const b = this.crane(q), was = q.was; q.was = b.x; if (was !== undefined && Math.sign(was - (q.x || 0)) !== Math.sign(b.x - (q.x || 0)) && Math.abs(p.z - q.z) < 26) this.game.emit('swoosh', { r: Math.abs(p.z - q.z) }); if (Math.hypot(b.x - p.x, q.z - p.z) < 1.55 && Math.abs(b.y - (p.y + 0.9)) < 1.9 && p.roll <= 0 && !(p.step > 0)) { const s = Math.sign(b.v) || 1; p.vx = s * 11; p.vz += p.z > q.z ? 5 : -5; p.vy = 4; p.ground = false; p.hurt = 0; this.hit(38, 'ball'); this.game.emit('wrecked', {}); } for (const f of this.foes) if (f.hp > 0 && Math.hypot(b.x - f.x, q.z - f.z) < 1.5 && Math.abs(b.y - f.y - 0.9) < 2) this.damage(f, 400); for (const w of this.wardens) if (w.state !== 'DEAD' && Math.hypot(b.x - w.x, q.z - w.z) < 1.5) this.wound(w, 400, true); } }
  /** Night 5: how high the water is, and how long till it comes. It draws back, it roars, it fills the street, it draws back. */
  tide(t = this.t) { const q = this.stage.surge, k = ((t + (q.phase || 0)) % q.every + q.every) % q.every, up = q.every - 6.5, S = (a) => { const x = Math.max(0, Math.min(1, a)); return x * x * (3 - 2 * x); }; return { y: q.high * (k < up ? 0 : k < up + 1.6 ? S((k - up) / 1.6) : k < up + 4.4 ? 1 : 1 - S((k - up - 4.4) / 2.1)), left: k < up ? up - k : 0 }; }
  /** Be on something. It takes everybody else's feet out too. */
  flood(dt) {
    const p = this.p, w = this.tide(), was = this.level; this.level = w.y; if (w.left && w.left < 2.8 && this.told !== Math.floor((this.t + (this.stage.surge.phase || 0)) / this.stage.surge.every)) { this.told = Math.floor((this.t + (this.stage.surge.phase || 0)) / this.stage.surge.every); this.game.emit('surge', {}); } if (was < 0.3 && w.y >= 0.3) this.game.emit('flooded', {});
    if (w.y > 0.45 && p.y < w.y - 0.4) { p.vz += 26 * dt; if ((this.gulp = (this.gulp || 0) - dt) <= 0) { this.gulp = 0.7; p.hurt = 0; this.hit(13, 'water'); this.game.emit('drown', {}); } } if (w.y > 0.7) { for (const f of this.foes) if (f.hp > 0 && f.y < w.y - 0.5) this.damage(f, 400); for (const q of this.wardens) if (q.state !== 'DEAD' && q.y < w.y - 0.5) this.wound(q, 400, true); }
    if (!this.game.lit && this.game.blood < 45 && this.solids.some((b) => b.root && !b.gone && Math.abs((b.z0 + b.z1) / 2 - p.z) < 7)) this.game.blood = 45;
  }
  /** Ice doesn't open for a sword. It opens for a man who isn't quite there. */
  glide(dt, i) { const p = this.p; if (p.step > 0) for (const b of this.solids) if (b.ice && !b.gone && p.x > b.x0 - 1.3 && p.x < b.x1 + 1.3 && p.z > b.z0 - 1.3 && p.z < b.z1 + 1.3) { b.gone = true; b.back = 1e9; this.game.emit('shatter', { x: p.x, y: p.y, z: (b.z0 + b.z1) / 2 }); this.game.emit('iced', b); } super.glide(dt, i); }
  /** They only move when he isn't looking. Looking is a skill: keep them in front of you, or keep something solid between. */
  watched(d, yaw, half) { const p = this.p, dx = d.x - p.x, dz = d.z - p.z, r = Math.hypot(dx, dz); if (r < 0.5) return true; return Math.abs(wrap(Math.atan2(-dx, -dz) - yaw)) < half && clear({ x: p.x, y: p.y + 1.55, z: p.z }, { x: d.x, y: d.y + 1.3, z: d.z }, this.solids); }
  still(dt, yaw, half) {
    const p = this.p; let near = 99; for (const d of this.dolls) {
      const r = far(d, p), same = Math.abs(d.y - p.y) < 1.5; if (d.broken > 0) { d.broken -= dt; if (d.broken <= 0) Object.assign(d, { x: d.home.x, z: d.home.z, yaw: d.home.yaw, awake: false }); continue; } d.seen = this.watched(d, yaw, half); d.v = 0; if (!d.awake) { if (r < (this.stage.wake || 13) && same) d.awake = true; else continue; } if (d.seen || !same) continue;
      if (r < 1.15) { this.hit(this.stage.grip || 24, 'doll'); this.game.emit('grab', d); d.broken = 4; continue; } const v = Math.min(this.stage.haste || 3.6, r * 3) * dt, mx = (p.x - d.x) / r * v, mz = (p.z - d.z) / r * v; d.yaw = Math.atan2(p.x - d.x, p.z - d.z); if (this.tread(d, d.x + mx, d.z + mz) || this.tread(d, d.x + mx, d.z) || this.tread(d, d.x, d.z + mz)) { d.v = v / dt; near = Math.min(near, r); } }
    if (near < 9 && (this.creak = (this.creak || 0) - dt) <= 0) { this.creak = 0.45 + near * 0.05; this.game.emit('creak', { r: near }); }
  }
  /** The sword breaks them. They come back together where they started, when nobody's looking. */
  shoot(yaw) { const n = this.game.swings; super.shoot(yaw); if (this.game.swings === n) return; const p = this.p; if (this.game.lit) for (const b of this.solids) if (b.root && !b.gone && p.x > b.x0 - 2.6 && p.x < b.x1 + 2.6 && p.z > b.z0 - 2.6 && p.z < b.z1 + 2.6) { b.gone = true; b.back = 1e9; this.game.emit('shatter', { x: p.x, y: p.y, z: (b.z0 + b.z1) / 2 }); this.game.emit('uproot', b); } for (const c of this.copies) if (c.here && far(c, p) < 2.7 && Math.abs(c.y - p.y) < 1.6 && Math.abs(wrap(Math.atan2(-(c.x - p.x), -(c.z - p.z)) - yaw)) < 1.1) { c.broken = 5; c.here = false; this.combo++; this.comboT = 1.25; this.stop = 0.03; this.game.hits++; this.game.feed(8); this.game.emit('shatter', c); } for (const d of this.dolls) if (d.broken <= 0 && far(d, p) < 2.7 && Math.abs(d.y - p.y) < 1.6 && Math.abs(wrap(Math.atan2(-(d.x - p.x), -(d.z - p.z)) - yaw)) < 1.1) { d.broken = 9; this.combo++; this.comboT = 1.25; this.stop = 0.03; this.game.hits++; this.game.feed(8); this.game.emit('shatter', d); } }
  /** Night 3: a picture of him. It does everything he did, where he did it, a little later. So he can't stay put. */
  copy() { const n = this.copies.length; this.copies.push({ copy: true, n, lag: 2.3 + n * 1.25, x: 0, y: -99, z: 0, yaw: 0, v: 0, broken: 0.01, here: false }); }
  echo(dt) {
    const p = this.p, q = this.trail; if ((this.sample = (this.sample || 0) - dt) <= 0) { this.sample = 1 / 30; q.push([this.t, p.x, p.y, p.z, p.yaw || 0]); while (q.length > 400) q.shift(); }
    for (const c of this.copies) { if (c.broken > 0) c.broken -= dt; const at = this.t - c.lag, k = q.findIndex((s) => s[0] >= at), s = k > 0 ? q[k] : null; c.here = !!s && c.broken <= 0; if (!s) continue; const o = q[k - 1]; c.v = Math.hypot(s[1] - o[1], s[3] - o[3]) * 30; [, c.x, c.y, c.z, c.yaw] = s; if (!c.here) continue; const d = far(c, p); if (d < 7 && (c.say = (c.say || 0) - dt) <= 0) { c.say = 0.5 + d * 0.09; this.game.emit('click', { r: d }); } if (d < 0.75 && Math.abs(c.y - p.y) < 1.2) { this.hit(20, 'copy'); this.game.emit('grab', c); c.broken = 3.5; } }
  }
  /** Where the front of a train is, along x, or null when there isn't one. It takes far longer to stop than you have. */
  front(q, t = this.t) { const far = 115, s = ((t + (q.phase || 0)) % q.every) * q.speed; return s > far * 2 + q.len ? null : q.dir * (s - far); }
  on(q, x, t = this.t, room = 0) { const f = this.front(q, t); if (f === null) return false; const back = f - q.dir * q.len; return x > Math.min(f, back) - room && x < Math.max(f, back) + room; }
  /** Trains don't care who's on the track. Neither side. */
  rails(dt) {
    const p = this.p; for (const q of this.trains) {
      const was = q.x; q.x = this.front(q); if (q.x !== null && was === null && !q.quiet) this.game.emit('horn', { near: Math.abs(q.z - p.z) }); if (q.x === null) continue; if (this.on(q, p.x) && Math.abs(q.z - p.z) < 16 && (this.roar = (this.roar || 0) - dt) <= 0) { this.roar = 0.13; this.game.emit('roar', { r: Math.abs(q.z - p.z) }); }
      if (Math.abs(p.z - q.z) < 1.9 && p.y < 3.7 && this.on(q, p.x, this.t, 0.3)) { const side = p.z > q.z ? 1 : -1; p.z = q.z + side * 2.4; p.vz = side * 7; p.vx = q.dir * 5; p.vy = 3; p.ground = false; p.hurt = 0; this.hit(46, 'train'); this.game.emit('struck', {}); }
      for (const f of this.foes) if (f.hp > 0 && Math.abs(f.z - q.z) < 1.8 && this.on(q, f.x)) this.damage(f, 400); for (const w of this.wardens) if (w.state !== 'DEAD' && Math.abs(w.z - q.z) < 1.8 && this.on(q, w.x)) this.wound(w, 400, true); }
  }
  /** The name on the building is coming down a letter at a time. A shadow, a second and a bit, then the letter. */
  letters(dt) { const f = this.stage.falls, p = this.p; if (p.z > f.from || p.z < f.to || (this.fallT -= dt) > 0) return; this.fallT = f.every; this.rocks.push({ ch: f.text[this.fallN++ % f.text.length], x: p.x + p.vx * 0.55, z: p.z + p.vz * 0.55, y: p.y, t: 1.3 }); this.game.emit('creak', { r: 4 }); }
}
