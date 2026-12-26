/**
 * KEEPER OF THE RAGE: the rules of a run. No screen, no sound, no chance: the same buttons always give the same run,
 * so a recorded run can prove an episode can be finished (test-keeper.mjs).
 * x goes right, y goes up, in pixels of a 540-high view. One step is 1/60 s.
 * He carries four numbers from Howard's pack: rage, composure, heat, receipts. Composure 0: he breaks. Heat 100: they box him in.
 * Rage 100 takes him over. Rage is also the only thing that breaks glass, so he has to carry it, not lose it.
 */
import { level } from './keeper-levels.js';
export const DT = 1 / 60, START = Object.freeze({ rage: 28, composure: 75, heat: 15, receipts: 1 });
export const MARK = 25, REACH = 125, W = 11, TALL = 54;
const RUN = 205, JUMP = 545, G = 1500, BREATH = 1.7, clamp = (v) => Math.max(0, Math.min(100, v));
/** Numbers a run may start with, so a bad last run never makes the next one impossible. */
export const fair = (m) => ({ rage: Math.min(60, clamp(m.rage)), composure: Math.max(55, clamp(m.composure)), heat: Math.min(30, clamp(m.heat)) });

export class Run {
  /** series, stage: 0 to 8. carry: the numbers from the run before. scars: black marks stamped so far. choir: witnesses who came along. */
  constructor(series, stage, { carry = START, scars = 0, choir = 0 } = {}) {
    const L = level(series, stage), m = fair(carry);
    Object.assign(this, { series, stage, L, t: 0, done: false, lost: '', rage: series === 6 ? Math.max(70, m.rage) : m.rage, composure: m.composure, heat: m.heat, got: 0, choir: series === 3 ? Math.min(5, choir) : 0, scars: Math.min(5, scars), noise: 0, breath: BREATH, winded: false, taken: 0, ring: 0, echo: series === 7 ? 2 : 0, ev: [] });
    this.p = { x: 60, y: 0, vx: 0, vy: 0, ground: true, on: -1, face: 1, hurt: 0, act: 0, held: false, acted: false, safe: [60, 0], hold: false };
    this.recs = L.recs.map((r) => ({ ...r, got: false })); this.gates = L.gates.map((g) => ({ ...g, open: false, tries: 0, work: 0 })); this.wits = L.wits.map((w) => ({ ...w, got: false }));
    this.foes = L.foes.map((f) => ({ ...f, dir: 1, stun: 0 })); this.rocks = L.rocks.map((r) => ({ ...r, y: r.y, t: -1 })); this.shots = []; this.trail = []; this.weight = 0; this.mover = 0; this.hunt = 0;
    this.boss = L.boss ? { x: L.boss.x, home: L.boss.x, state: 'WAIT', t: 0, hp: 3, patience: 5, dir: -1 } : null;
  }
  say(n, d) { this.ev.push([n, d]); }
  /** Series 3: the power sags for 2.5 s of every 10. It fades down and up. Nothing flashes. */
  get sag() { if (this.series !== 2) return 0; const c = this.t % 10; return c < 7 ? 0 : c < 7.5 ? (c - 7) * 2 : c < 9.5 ? 1 : (10 - c) * 2; }
  get out() { return this.sag >= 1; }
  get need() { return this.L.need; }
  plat(q) { const s = Math.sin((this.mover / q.per + (q.ph || 0)) * Math.PI * 2); return { x: q.x + (q.ax || 0) * s, y: q.y + (q.ay || 0) * s, w: q.w }; }
  shutter(g) { return ((this.mover + g.ph) % g.per) < g.up; }
  shut(g) { return g.kind === 'shutter' ? !this.shutter(g) : !g.open; }
  eye(e) { return e.x + e.r * Math.sin((this.mover / e.per + e.ph) * Math.PI * 2); }
  get water() { const w = this.L.water; return w ? w.base + w.amp * Math.sin((this.mover / w.per) * Math.PI * 2) : -999; }
  /** Which way the crowd is walking: it turns with the announcements. */
  push(z) { const c = ((this.mover + z.ph) % z.per) / z.per; return (c < 0.5 ? 1 : -1) * z.v * Math.min(1, 8 * Math.min(c % 0.5, 0.5 - (c % 0.5))); }
  hit(composure, rage, from = 0) {
    const p = this.p; if (p.hurt > 0) return; p.hurt = 1.1; p.act = 0;
    if (this.choir > 0) { this.choir--; this.say('choir'); return; }
    this.composure = clamp(this.composure - composure); this.rage = clamp(this.rage + rage); if (from) { p.vx = from * 230; if (p.ground) { p.vy = 180; p.ground = false; p.on = -1; } } this.say('hit');
    if (this.series === 1) { const r = this.recs.filter((q) => q.got && !q.order).pop(); if (r) { r.got = false; r.x = p.safe[0]; r.y = p.safe[1]; this.got--; this.say('dropped'); } }
  }
  mark() {
    const p = this.p; if (this.rage < MARK) { this.say('empty'); return; } this.rage -= MARK; this.ring = 0.45; this.heat = clamp(this.heat + 8); this.noise += 45; this.say('mark'); if (this.series === 6) this.composure = clamp(this.composure + 3);
    this.shots = this.shots.filter((s) => Math.abs(s.x - p.x) > REACH + 40); for (const g of this.gates) if (g.kind === 'glass' && !g.open && Math.abs(g.x - p.x) < REACH) { g.open = true; this.say('glass'); }
    for (const f of this.foes) if (Math.abs(f.x - p.x) < REACH) f.stun = 3.2; for (const w of this.wits) if (!w.got && !w.saw && Math.abs(w.x - p.x) < 170) { w.saw = true; this.heat = clamp(this.heat + 8); this.say('saw'); }
    const b = this.boss; if (b && b.hp > 0 && b.state !== 'DOWN' && b.state !== 'WAIT' && Math.abs(b.x - p.x) < REACH + 25) { b.hp--; b.state = 'DOWN'; b.t = 0; this.say('boss'); }
  }
  /** What FILE would do right here, or null. */
  near() {
    const p = this.p, r = this.recs.find((q) => !q.got && Math.abs(q.x - p.x) < 34 && Math.abs(q.y - p.y) < 40 && (!q.order || q.order === this.got + 1)); if (r) return { kind: 'rec', o: r, time: 0.6 };
    const g = this.gates.find((q) => !q.open && q.kind !== 'shutter' && Math.abs(q.x - p.x) < 46); if (g) return { kind: g.kind, o: g, time: g.kind === 'reader' ? 0.45 : 2.2 };
    const w = this.wits.find((q) => !q.got && Math.abs(q.x - p.x) < 34 && Math.abs(q.y - p.y) < 40); if (w) return { kind: 'wit', o: w, time: 0.6 };
    const b = this.L.bench; if (b !== null && this.weight && Math.abs(b - p.x) < 40 && p.y < 5) return { kind: 'bench', o: null, time: 0.5 }; return null;
  }
  file(n) {
    this.p.act = 0; this.p.acted = true;
    if (n.kind === 'rec') { n.o.got = true; this.got++; this.weight++; this.say('receipt'); if (this.series === 1) this.composure = clamp(this.composure + 2 * this.got); }
    else if (n.kind === 'reader') { if (this.out) { this.say('dead'); return; } n.o.tries++; if (n.o.tries >= 3) { n.o.open = true; this.say('paid'); } else { this.rage = clamp(this.rage + 6); this.say('declined'); } }
    else if (n.kind === 'glass') { n.o.open = true; this.rage = clamp(this.rage + 12); this.say('slot'); }
    else if (n.kind === 'wit') { n.o.got = true; this.choir = Math.min(5, this.choir + 1); this.say('witness'); }
    else { this.weight = 0; this.composure = clamp(this.composure + 6); this.say('bench'); }
  }
  /** i: {l, r, j, h, f, m} left, right, jump, hold, file, mark. */
  step(i) {
    if (this.done || this.lost) return; const { L, p, series: s } = this, dt = DT; this.t += dt; if (!this.out) this.mover += dt;
    p.hurt = Math.max(0, p.hurt - dt); this.ring = Math.max(0, this.ring - dt); this.echo = Math.max(0, this.echo - dt); const was = p.on >= 0 ? this.plat(L.plats[p.on]) : null;
    if (this.taken > 0) { this.taken -= dt; i = { r: true }; if (this.taken <= 0) this.say('back'); }
    // the breath he holds it with
    if (this.winded && this.breath >= 0.7) this.winded = false; p.hold = !!i.h && !this.winded && this.breath > 0; if (p.hold) { this.breath -= dt * (s === 4 ? 1.5 : 1); this.rage = clamp(this.rage - 15 * dt); if (s === 7) this.echo = Math.max(this.echo, 3); if (this.breath <= 0) { this.winded = true; this.say('winded'); } } else this.breath = Math.min(BREATH, this.breath + 0.8 * dt);
    // walk and jump
    const drown = p.y + 14 < this.water, heavy = s === 4 ? 1 - 0.035 * this.weight : 1, top = RUN * heavy * (p.hold ? 0.45 : 1) * (drown ? 0.6 : 1), want = ((i.r ? 1 : 0) - (i.l ? 1 : 0)) * (p.act > 0 ? 0 : top); if (want) p.face = Math.sign(want); p.vx += Math.max(-1500 * dt, Math.min(1500 * dt, want - p.vx));
    if (i.j && !p.held && p.ground) { p.vy = JUMP * (s === 4 ? 1 - 0.012 * this.weight : 1); p.ground = false; p.on = -1; this.say('jump'); } if (!i.j && p.held && p.vy > 200) p.vy = 200; p.held = !!i.j;
    let drift = 0; if (p.ground) for (const z of L.crowds) if (p.x > z.x0 && p.x < z.x1 && p.y < 5) drift += this.push(z) * (p.hold ? 0.25 : 1);
    if (was && p.on >= 0 && !this.out) { const q = this.plat(L.plats[p.on]); p.x += q.x - this.lastPlat(p.on); p.y = q.y; }
    const x0 = p.x; p.x = Math.max(20, Math.min(L.len - 5, p.x + (p.vx + drift) * dt)); for (const g of this.gates) if (this.shut(g) && Math.abs(p.x - g.x) < W + 7) { const side = x0 <= g.x ? -1 : 1; p.x = g.x + side * (W + 7); if (p.vx * side < 0) p.vx = 0; } const b = this.boss; if (b && b.hp > 0 && b.patience > 0 && p.x > L.wall - W) p.x = L.wall - W;
    const y0 = p.y; if (!p.ground) { p.vy -= G * dt; p.y += p.vy * dt; } const fall = p.vy <= 0; let on = -2; if (fall || p.ground) { for (let k = 0; k < L.plats.length; k++) { const q = this.plat(L.plats[k]); if (p.x > q.x - 8 && p.x < q.x + q.w + 8 && y0 >= q.y - 9 && p.y <= q.y + 1.5) { on = k; p.y = q.y; break; } } if (on === -2 && p.y <= 1 && y0 >= -9 && L.floors.some(([a, z]) => p.x > a - 6 && p.x < z + 6)) { on = -1; p.y = 0; } }
    if (on !== -2) { if (!p.ground) { this.say('land'); this.noise += 9; } p.ground = true; p.vy = 0; p.on = on; if (on === -1 && this.water < 14 && L.floors.some(([a, z]) => p.x > a + 24 && p.x < z - 24)) p.safe = [p.x, 0]; } else { if (p.ground) p.vy = 0; p.ground = false; p.on = -1; }
    if (p.y < -170) { p.hurt = 0; this.hit(16, 8); p.x = p.safe[0]; p.y = Math.max(0, p.safe[1]); p.vx = p.vy = 0; p.ground = true; p.on = -1; p.hurt = 1.6; this.say('fell'); if (this.trail.length) this.trail.length = 0; }
    // hands
    if (!i.f) { p.act = 0; p.acted = false; } else if (!p.acted && p.ground && this.taken <= 0) { const n = this.near(); if (n) { p.act += dt; if (p.act >= n.time) this.file(n); } else p.act = 0; }
    if (i.m && !p.marked && this.taken <= 0) this.mark(); p.marked = !!i.m;
    // what the street does
    this.rage = clamp(this.rage + (s === 6 ? 2.2 : 0.9) * dt); if (L.hot && p.ground && p.on === -1) this.composure = clamp(this.composure - L.hot * dt); if (drown) this.composure = clamp(this.composure - 15 * dt); if (s === 4 && this.weight) this.composure = clamp(this.composure - 0.25 * this.weight * dt);
    let lit = false; if (!this.out) for (const e of L.eyes) if (Math.abs(this.eye(e) - p.x) < e.w) lit = true; if (lit && !this.lit) this.say('seen'); this.lit = lit; this.heat = clamp(this.heat + (lit ? (p.hold ? 5 : 24) : -1.6) * dt);
    for (const c of L.throwers) { if (Math.abs(c.x - p.x) > 620 || Math.abs(c.x - p.x) < 50) continue; const k = (this.t + c.ph) % c.per; if (k < dt) { const d = Math.sign(p.x - c.x); this.shots.push({ x: c.x + d * 20, y: c.low ? 18 : 40, vx: d * c.v, word: c.word }); this.say('throw'); } }
    for (const q of this.shots) { q.x += q.vx * dt; if (Math.abs(q.x - p.x) < 19 && q.y > p.y - 6 && q.y < p.y + TALL + 4) { q.gone = true; if (p.hold) { this.rage = clamp(this.rage + 4); this.say('block'); } else this.hit(9, 10, Math.sign(q.vx) * 0.5); } if (this.gates.some((g) => this.shut(g) && Math.abs(g.x - q.x) < 6)) q.gone = true; if (Math.abs(q.x - p.x) > 760) q.gone = true; } if (this.shots.some((q) => q.gone)) this.shots = this.shots.filter((q) => !q.gone);
    for (const f of this.foes) { if (f.stun > 0) { f.stun -= dt; continue; } if (this.out && f.kind === 'lift') continue; f.x += f.dir * f.v * dt; if (f.x > f.x1) { f.x = f.x1; f.dir = -1; } if (f.x < f.x0) { f.x = f.x0; f.dir = 1; } if (Math.abs(f.x - p.x) < f.w + W && p.y < f.h) this.hit(12, 10, Math.sign(p.x - f.x) || 1); }
    for (const r of this.rocks) { if (r.t < 0) { if (Math.abs(r.x - p.x) < 95) { r.t = 0; this.say('crack'); } continue; } r.t += dt; if (r.t > 0.55 && r.y > -40) { r.y -= (r.t - 0.55) * 1100 * dt; if (Math.abs(r.x - p.x) < 24 && r.y < p.y + TALL && r.y > p.y - 10) { if (p.hold) this.composure = clamp(this.composure - 4); this.hit(12, 6); r.y = -99; } } }
    // Ghost Docket: too much noise and somebody comes to look
    if (s === 5) { this.noise = clamp(this.noise + (p.ground && Math.abs(p.vx) > 130 ? 15 : p.hold || Math.abs(p.vx) < 20 ? -34 : -10) * dt); if (this.noise >= 100) { this.noise = 30; this.hunt = 7; this.patrol = { x: p.x - 460, v: 178 }; this.say('patrol'); } if (this.hunt > 0) { const q = this.patrol; this.hunt -= dt; q.x += Math.sign(p.x - q.x) * q.v * dt; if (Math.abs(q.x - p.x) < 24 && p.y < 50) { this.hit(12, 8, Math.sign(p.x - q.x) || 1); this.heat = clamp(this.heat + 10); this.hunt = 0; } } }
    // Sovereign Reckoning: what he did before walks the same way behind him
    if (s === 8) { this.trail.push(p.x, p.y); const late = Math.round((3.4 - 0.2 * this.scars) * 60) * 2; if (this.trail.length > late) { const x = this.trail.shift(), y = this.trail.shift(); this.shade = { x, y }; if (Math.hypot(x - p.x, y - p.y) < 24 && p.hurt <= 0) { this.hit(14, 10); this.trail.length = 0; this.shade = null; } } else this.shade = null; }
    if (b && b.hp > 0 && b.patience > 0) this.collector(b);
    if (this.rage >= 100 && this.taken <= 0) { this.taken = 1.4; this.rage = 80; this.mark(); this.composure = clamp(this.composure - 16); this.heat = clamp(this.heat + 8); this.rage = 40; this.say('taken'); }
    if (this.composure <= 0) { this.lost = 'broke'; this.say('lost'); } else if (this.heat >= 100) { this.lost = 'boxed'; this.say('lost'); }
    else if (p.x > L.len - 50 && p.y < 5 && this.got >= L.need) { this.done = true; this.say('done'); }
  }
  lastPlat(k) { const q = this.L.plats[k]; return q.x + (q.ax || 0) * Math.sin(((this.mover - DT) / q.per + (q.ph || 0)) * Math.PI * 2); }
  /** The Collector, on the plaza. Three black marks put him down. Or don't give him one: hold through five of his stamps and he leaves. */
  collector(b) {
    const p = this.p, dt = DT, d = p.x - b.x; b.t += dt; if (b.state === 'WAIT') { if (Math.abs(d) < 330) { b.state = 'WALK'; b.t = 0; this.say('collector'); } return; }
    if (b.state === 'WALK') { b.dir = Math.sign(d) || 1; b.x += b.dir * (62 + 4 * this.series) * dt; if (b.t > 1.1 && Math.abs(d) < 300) { b.state = 'TELL'; b.t = 0; this.say('tell'); } }
    else if (b.state === 'TELL') { if (b.t > 0.7) { b.state = 'STAMP'; b.t = 0; b.dir = Math.sign(d) || 1; b.met = false; } }
    else if (b.state === 'STAMP') { b.x += b.dir * 470 * dt; if (!b.met && Math.abs(p.x - b.x) < 34 && p.y < 62) { b.met = true; if (p.hold) { b.patience--; this.rage = clamp(this.rage + 14); this.say('refused'); if (b.patience <= 0) this.say('leaves'); } else this.hit(15, 14, b.dir); } if (b.t > 0.75) { b.state = 'WALK'; b.t = 0; } }
    else if (b.state === 'DOWN') { if (b.hp <= 0) return; if (b.t > 1.8) { b.state = 'WALK'; b.t = 0; } } b.x = Math.max(this.L.wall - 620, Math.min(this.L.wall - 20, b.x)); if (b.hp <= 0) this.say('falls');
  }
}
/** Howard's three choices, with his numbers. */
export function choose(m, mode) {
  const n = { ...m }; if (mode === 'hold') { n.composure = clamp(n.composure + 8); n.rage = clamp(n.rage - 6); n.heat = clamp(n.heat + 5); } else if (mode === 'receipt') { n.receipts = Math.min(99, n.receipts + 1); n.composure = clamp(n.composure - 4); n.rage = clamp(n.rage + 7); } else { n.rage = clamp(n.rage + 16); n.heat = clamp(n.heat + 18); n.composure = clamp(n.composure - 12); } return n;
}
/** How the whole cycle ends. The first two names are his; the third is for somebody who filed more than anything else. */
export function verdict(rage, picks = {}) { if (rage >= 75 || (picks.mark || 0) > 40) return 'BLACK MARK SOVEREIGN'; return (picks.receipt || 0) > 40 ? 'THE OPEN LEDGER' : 'UNBROKEN WITNESS'; }
