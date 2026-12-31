/**
 * THE THINGS WE KEEP: the rules of a house, played like Keeper of the Rage (Howard, Dec 25, 2026).
 * No screen, no sound, no chance: the same buttons always give the same run, so a recorded run proves a house can be
 * finished (test-things-we-keep.mjs, tools/keep-solve.mjs). x goes right, y goes up, in pixels of a 540-high view. One step is 1/60 s.
 *
 * Chestnut carries the job's numbers: NERVE (zero, he breaks and flees), the thing's ATTENTION (at the top it strikes;
 * HOLD STEADY is the dodge), LIGHT (dark work is half-speed work) and CLEAN % (the job). Three truths and a clean house open
 * the thing's room: then KEEP IT / LEAVE IT / DESTROY IT. In-game money only. No real money, no gambling, ever.
 */
import { level } from './keep-levels.js';
export const DT = 1 / 60, W = 11, TALL = 54, PX = 40;
const RUN = 200, JUMP = 545, G = 1500, clamp = (v) => Math.max(0, Math.min(100, v));
export const fee = (n) => 150 + 25 * (n - 1);

export class Run {
  /** n: house 1 to 13. tools: { gloves, blacklight }. stock: { battery, coffee, sedative }. kept: things in the Bag. fled: houses run from. */
  constructor(n, { tools = {}, stock = {}, kept = 0, fled = 0 } = {}) {
    const L = level(n, { kept });
    Object.assign(this, { n, L, kept, tools: { ...tools }, stock: { battery: 0, coffee: 0, sedative: 0, ...stock }, used: { battery: 0, coffee: 0, sedative: 0 }, t: 0, done: '', lost: '', ev: [] });
    this.nerve = 100; this.attention = Math.min(60, L.base + 3 * kept + 6 * fled); this.peak = this.attention; this.battery = 100; this.noise = 0; this.struck = 0; this.dodged = 0;
    this.p = { x: 70, y: 0, vx: 0, vy: 0, ground: true, on: -1, face: 1, hurt: 0, act: 0, held: false, safe: [70, 0], still: false, steady: 0 };
    this.stains = L.stains.map((s) => ({ ...s, done: 0, started: false }));
    this.truths = L.truths.map((q) => ({ ...q, got: false }));
    this.sights = L.sights.map((s) => ({ ...s, seen: false }));
    this.foes = L.foes.map((f) => ({ ...f, x: f.x0 + (f.x1 - f.x0) * (f.ph || 0), dir: 1 }));
    this.drops = L.drops.map((d) => ({ ...d, y: 330, t: -1 }));
    this.beats = L.beats.map((b) => ({ ...b, said: false })); this.entered = [];
    this.thing = L.thing ? { ...L.thing, x: L.thing.home, state: 'WAIT', t: 0, dir: -1 } : null;
  }
  say(name, data) { this.ev.push([name, data]); }
  get work() { return this.stains.reduce((a, s) => a + s.work, 0); }
  get clean() { const w = this.work; return w ? Math.floor((100 * this.stains.reduce((a, s) => a + s.done, 0)) / w + 1e-9) : 100; }
  get got() { return this.truths.filter((q) => q.got).length; }
  get ready() { return this.got >= this.L.need && this.clean >= 100; }
  get dark() { return this.battery <= 0; }
  get water() { const w = this.L.water; return w ? w.base + w.amp * Math.sin((this.t / w.per) * Math.PI * 2) : -999; }
  plat(q) { const s = Math.sin((this.t / (q.per || 4) + (q.ph || 0)) * Math.PI * 2); return { x: q.x + (q.ax || 0) * s, y: q.y + (q.ay || 0) * s, w: q.w }; }
  lastPlat(k) { const q = this.L.plats[k]; return q.x + (q.ax || 0) * Math.sin(((this.t - DT) / (q.per || 4) + (q.ph || 0)) * Math.PI * 2); }
  nerveHit(v, why) { if (this.tools.blacklight && why === 'sight') v = Math.ceil(v / 2); this.nerve = clamp(this.nerve - v); }
  heat(v) { this.attention = clamp(this.attention + v); this.peak = Math.max(this.peak, this.attention); }
  /** What holding WORK would do right here, or null. */
  near() {
    const p = this.p, L = this.L;
    if (p.x > L.climax - 60 && p.y < 5) return this.ready ? { kind: 'thing', time: 1.1 } : { kind: 'locked', time: 99 };
    const q = this.truths.find((o) => !o.got && Math.abs(o.x - p.x) < 36 && Math.abs(o.y - p.y) < 40); if (q) return { kind: 'truth', o: q, time: 0.9 };
    const s = this.stains.find((o) => o.done < o.work && Math.abs(o.x - p.x) < 40 && Math.abs(o.y - p.y) < 40); if (s) return { kind: 'stain', o: s };
    if (p.x < 110 && p.y < 5 && this.t > 3) return { kind: 'door', time: 1.4 };
    return null;
  }
  /** Use what's in the bag: battery, coffee or sedative. */
  use(id) {
    if (this.done || this.lost || !this.stock[id]) return false; this.stock[id]--; this.used[id]++;
    if (id === 'battery') this.battery = Math.min(100, this.battery + 40); if (id === 'coffee') this.nerve = clamp(this.nerve + 25); if (id === 'sedative') this.heat(-30);
    this.say('used', id); return true;
  }
  /** i: { l, r, j, h, f } left, right, jump, hold steady, work. */
  step(i = {}) {
    if (this.done || this.lost) return; const { L, p } = this, dt = DT; this.t += dt; p.hurt = Math.max(0, p.hurt - dt);
    const was = p.on >= 0 ? this.plat(L.plats[p.on]) : null;
    // hold steady: stand still, breathe, let it look
    p.still = !!i.h && p.ground; p.steady = p.still ? p.steady + dt : 0;
    // walk and jump
    const drown = p.y + 14 < this.water, top = RUN * (p.still ? 0 : 1) * (drown ? 0.6 : 1) * (p.act > 0 ? 0 : 1), want = ((i.r ? 1 : 0) - (i.l ? 1 : 0)) * top;
    if (want) p.face = Math.sign(want); p.vx += Math.max(-1800 * dt, Math.min(1800 * dt, want - p.vx));
    if (i.j && !p.held && p.ground && !p.still) { p.vy = JUMP; p.ground = false; p.on = -1; this.say('jump'); }
    if (!i.j && p.held && p.vy > 200) p.vy = 200; p.held = !!i.j;
    if (was && p.on >= 0) { const q = this.plat(L.plats[p.on]); p.x += q.x - this.lastPlat(p.on); p.y = q.y; }
    p.x = Math.max(20, Math.min(L.len - 5, p.x + p.vx * dt));
    const y0 = p.y; if (!p.ground) { p.vy -= G * dt; p.y += p.vy * dt; }
    let on = -2; if (p.vy <= 0 || p.ground) {
      for (let k = 0; k < L.plats.length; k++) { const q = this.plat(L.plats[k]); if (p.x > q.x - 8 && p.x < q.x + q.w + 8 && y0 >= q.y - 2 && p.y <= q.y + 1) { on = k; p.y = q.y; break; } }
      if (on === -2 && p.y <= 0 && y0 >= -2 && L.floors.some(([a, z]) => p.x > a && p.x < z)) { on = -1; p.y = 0; }
    }
    if (on !== -2) { if (!p.ground) { this.say('land'); this.heat(this.L.loud); } p.ground = true; p.vy = 0; p.on = on; if (on === -1 && L.floors.some(([a, z]) => p.x > a + 24 && p.x < z - 24) && this.water < 14) p.safe = [p.x, 0]; }
    else if (p.ground) { p.ground = false; p.on = -1; if (p.vy > 0) p.vy = 0; }
    if (p.y < -170) { p.hurt = 0; this.hit(14, 10, 0, 'fell'); p.x = p.safe[0]; p.y = 0; p.vx = p.vy = 0; p.ground = true; p.on = -1; p.hurt = 1.4; }
    // hands: hold WORK where there's work
    if (!i.f || !p.ground) { if (p.act > 0 && this.near()?.kind === 'door') { /* let go of the door */ } p.act = 0; }
    else { const n = this.near(); if (n) this.handle(n, dt); else p.act = 0; }
    // the light runs down; the dark is hungry
    this.battery = Math.max(0, this.battery - dt * (100 / L.light)); if (this.battery <= 0 && !this.saidDark) { this.saidDark = true; this.say('dark'); }
    // what the house does
    if (drown) this.nerveHit(7 * dt);
    for (const h of L.hot) if (p.x > h.x0 && p.x < h.x1 && p.y < 5) this.nerveHit(h.rate * dt);
    for (const s of this.sights) if (!s.seen && Math.abs(s.x - p.x) < 150) { s.seen = true; this.nerveHit(p.still ? s.nerve / 2 : s.nerve, 'sight'); this.heat(4); this.say('sight', s.label); }
    // his story, in order: a sentence is read when he reaches the room it happens in, and the house does what the sentence says
    const nb = this.beats.find((b) => !b.said); if (nb && p.x >= nb.x) { nb.said = true; this.say('beat', nb.line); if (nb.cue === 's') { if (this.attention < 60) this.heat(Math.min(4, 60 - this.attention)); this.woke = 2.5; this.say('stir'); } else if (nb.cue === 'c') { this.nerveHit(p.still ? 1 : 3, 'sight'); this.say('chill'); } else if (nb.cue === 'f') { this.flick = 1.4; this.say('flicker'); } }
    this.flick = Math.max(0, (this.flick || 0) - dt); this.woke = Math.max(0, (this.woke || 0) - dt);
    L.rooms.forEach((R, i) => { if (this.entered[i] === undefined && p.x >= R.x0) { this.entered[i] = this.t; if (i) this.say('room', R.name); } });
    for (const f of this.foes) { f.x += f.dir * f.v * dt; if (f.x > f.x1) { f.x = f.x1; f.dir = -1; } if (f.x < f.x0) { f.x = f.x0; f.dir = 1; } if (Math.abs(f.x - p.x) < f.w + W && p.y < (f.h || 16) && p.hurt <= 0) this.hit(f.nerve, 6, Math.sign(p.x - f.x), 'swarm'); }
    for (const d of this.drops) { if (d.t < 0) { if (Math.abs(d.x - p.x) < 95) { d.t = 0; this.say('crack'); } continue; } d.t += dt; if (d.t > 0.55 && d.y > -40) { d.y -= (d.t - 0.55) * 1100 * dt; if (Math.abs(d.x - p.x) < 24 && d.y < p.y + TALL && d.y > p.y && p.hurt <= 0) { this.hit(10, 8, 0, 'drop'); d.y = -50; } } }
    // attention: noise and speed raise it; stillness and steady hands lower it
    const fast = p.ground && Math.abs(p.vx) > 150; this.heat(((fast ? L.loud * 0.7 : 0) - (p.still ? 9 : 1.2)) * dt);
    if (this.thing) this.hunt(this.thing);
    if (this.nerve <= 0) { this.lost = 'fled'; this.say('fled'); }
  }
  handle(n, dt) {
    const p = this.p;
    if (n.kind === 'stain') {
      const s = n.o, rate = (this.dark ? 0.5 : 1) * (this.tools.gloves && s.danger ? 1.15 : 1);
      if (!s.started) { s.started = true; if (s.nerve) this.nerveHit(s.nerve, 'task'); this.say('scrub', s.label); }
      s.done = Math.min(s.work, s.done + rate * dt); if (s.danger) this.heat((this.tools.gloves ? 3 : 6) * dt); else this.heat(-0.5 * dt);
      if (s.done >= s.work) { this.nerve = clamp(this.nerve + 4); this.say('scrubbed', s.label); } p.act = 0; return;
    }
    if (n.kind === 'locked') { if (p.act === 0) this.say('notyet'); p.act += dt; return; }
    p.act += dt; if (p.act < n.time) return; p.act = 0;
    if (n.kind === 'truth') { n.o.got = true; this.nerve = clamp(this.nerve + 3); this.say('truth', n.o.label); }
    else if (n.kind === 'thing') { this.done = 'decided'; this.say('thing'); }
    else if (n.kind === 'door') { this.done = 'left'; this.say('left'); }
  }
  hit(nerve, attention, from, why = 'hit') {
    const p = this.p; if (p.hurt > 0) return; p.hurt = 1.1; p.act = 0; this.nerveHit(nerve); this.heat(attention);
    if (from) { p.vx = from * 230; if (p.ground) { p.vy = 180; p.ground = false; p.on = -1; } } this.say(why);
  }
  /** The thing. It waits in its place, watches past half, comes for him past three quarters, and strikes at the top. */
  hunt(b) {
    const p = this.p, dt = DT, d = p.x - b.x, L = this.L; b.t += dt;
    const near = Math.abs(d) < b.sense; b.rest = Math.max(0, (b.rest || 0) - dt);
    if (b.state === 'WAIT' || b.state === 'WATCH') {
      b.state = this.attention >= 50 && near ? 'WATCH' : 'WAIT'; b.dir = Math.sign(d) || b.dir;
      if (this.attention >= 75 && near && !(b.rest > 0)) { b.state = 'STALK'; b.t = 0; this.say('stalk'); }
      else b.x += Math.sign(b.home - b.x) * Math.min(Math.abs(b.home - b.x), 40 * dt);
    } else if (b.state === 'STALK') {
      b.dir = Math.sign(d) || 1; b.x += b.dir * b.v * dt; b.x = Math.max(b.den[0], Math.min(b.den[1], b.x));
      if (this.attention >= 100 || (Math.abs(d) < 60 && b.t > 1.2)) { b.state = 'TELL'; b.t = 0; this.say('tell'); }
      else if (this.attention < 55 || !near) { b.state = 'WAIT'; b.t = 0; }
    } else if (b.state === 'TELL') {
      if (b.t > 0.75) { b.state = 'LUNGE'; b.t = 0; b.dir = Math.sign(d) || 1; b.met = false; this.say('lunge'); }
    } else if (b.state === 'LUNGE') {
      b.x += b.dir * b.dash * dt; b.x = Math.max(b.den[0] - 40, Math.min(b.den[1] + 40, b.x));
      if (!b.met && Math.abs(p.x - b.x) < b.reach && p.y < 70) {
        b.met = true; this.struck++;
        if (p.still && p.steady > 0.1) { this.dodged++; this.attention = 30; this.nerveHit(2); b.rest = 6; this.say('dodged'); }
        else { p.hurt = 0; this.hit(b.bite, 0, b.dir, 'struck'); this.attention = 55; }
      }
      if (b.t > 0.55) { b.state = 'BACK'; b.t = 0; if (!b.met) { this.attention = Math.min(this.attention, 70); b.rest = 3; } }
    } else if (b.state === 'BACK') { b.x += Math.sign(b.home - b.x) * Math.min(Math.abs(b.home - b.x), 120 * dt); if (Math.abs(b.home - b.x) < 2 || b.t > 3) { b.state = 'WAIT'; b.t = 0; } }
    if (b.kind === 'house' && this.attention > 50) for (const s of this.stains) if (s.done > 0 && s.done < s.work && Math.abs(s.x - p.x) > 300) s.done = Math.max(0, s.done - 0.02 * dt); // the house puts things back the way it remembers them
    if (L.thingHeat && near) this.heat(L.thingHeat * dt);
  }
  grade() {
    if (this.done === 'fled' || this.lost) return 'Fled'; const c = this.clean;
    if (c >= 100 && this.got >= 3 && this.nerve >= 50) return 'S'; if (c >= 90 && this.got >= 3) return 'A'; if (c >= 70) return 'B'; if (c >= 50) return 'C'; return 'D';
  }
  /** The pay and the score, with the same numbers as the room game (game-loop.js). */
  results() {
    const how = this.lost ? 'fled' : this.done || 'left', c = this.clean; let pay = 0;
    if (how === 'decided') pay = Math.round((fee(this.n) * c) / 100) + this.got * 25 + (this.peak >= 75 ? 40 : this.peak >= 50 ? 20 : 0) + (this.tools.blacklight ? 25 : 0);
    else if (how === 'left') pay = Math.round(((fee(this.n) * c) / 100) * 0.5);
    const score = how === 'fled' ? 0 : c * 2 + this.got * 50 + Math.round(this.nerve / 2) + (how === 'decided' ? 100 : 0) + this.dodged * 15;
    return { how, clean: c, truths: this.got, nerve: Math.round(this.nerve), attentionPeak: Math.round(this.peak), pay, score, grade: this.grade(), struck: this.struck, dodged: this.dodged, used: { ...this.used }, time: Math.round(this.t) };
  }
}
/** The finale reads the whole campaign: what he kept, how he worked, and what he ran from. */
export function ending(kept, camp = {}) {
  const fled = camp.fled || 0, score = typeof camp.score === 'number' ? camp.score : null;
  if (kept >= 8) return 'the-house-keeps-you';
  if (kept >= 4 && fled >= 2) return 'the-house-keeps-you';
  if (kept >= 4 && score !== null && score < 900) return 'the-house-keeps-you';
  if (kept >= 4) return 'the-shelf';
  if (fled >= 2) return 'the-shelf';
  return 'clean-hands';
}
