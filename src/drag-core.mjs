/** DRAG HOWARD AGAINST THE WORLD — the race itself. A quarter mile, a tree of lights, five gears and one burst. */
export const QUARTER = 402.336, MPH = 2.23694, SHIFT = 0.16, BURST = 1.6;
export const CARS = Object.freeze([
  { id: 'orbiter', name: 'OV-106 Orbiter GT', top: 104, pull: 15.6, model: 'orbiter' }, { id: 'valkyrie', name: 'OV-X1 Valkyrie', top: 98, pull: 16.4, model: 'valkyrie' }, { id: 'interceptor', name: 'OV-X9 Interceptor', top: 90, pull: 17.6, model: 'interceptor' },
  { id: 'crewcab', name: 'OV-250 Crew Cab', top: 74, pull: 12.2, model: 'crewcab' }, { id: 'dually', name: 'OV-450 Dually', top: 70, pull: 12.8, model: 'dually' }, { id: 'coupe', name: 'Black and gold coupe', top: 97, pull: 15.9, model: null },
]);
export const carById = (id) => CARS.find((c) => c.id === id) || CARS[0];
/** The world, one city at a time, then him. skill 0..1: how well they launch and shift. */
export const LADDER = Object.freeze([
  { city: 'Kansas City', who: 'Big Tuesday', car: 'crewcab', skill: 0.2, says: 'I got a couch in the back. Still beating you.' }, { city: 'St. Louis', who: 'Miss Levee', car: 'dually', skill: 0.55, says: 'Six wheels. Count them as I go by.' }, { city: 'Lagos', who: 'Tunde Express', car: 'interceptor', skill: 0.3, says: 'I learned to drive in real traffic.' }, { city: 'London', who: 'Dame Clutch', car: 'valkyrie', skill: 0.45, says: 'Terribly sorry in advance.' },
  { city: 'Tokyo', who: 'Midnight Aiko', car: 'interceptor', skill: 0.62, says: 'One clean run. That is all I ever need.' }, { city: 'S\u00e3o Paulo', who: 'Rei da Reta', car: 'valkyrie', skill: 0.74, says: 'The straight is mine.' }, { city: 'Dubai', who: 'Falcon Six', car: 'orbiter', skill: 0.8, says: 'Mine has heat tiles for a reason.' }, { city: '18th & Vine', who: 'Howard', car: 'coupe', skill: 1, says: 'I waved the flag for all of them. Nobody\u2019s holding it now.' },
]);
export const FACTS = Object.freeze(['A quarter mile is 1,320 feet. Most drag strips measured that way for decades.', 'Reaction time and elapsed time are separate. Leave late and you can lose with the faster run.', 'Tires grip best with a little slip. Spin them and you give that grip away.', 'Air resistance grows with the square of speed: twice as fast means four times the drag.', 'Power is force times speed, so the same engine pushes less the faster you go.', 'Gears trade speed for force. Shift near the power peak and you spend the least time off it.', 'Leaving before green is a red light, and a red light loses no matter who was quicker.', 'Weight moves to the back when you launch. That is why drag cars drive the rear wheels.']);
const TOPS = [0.24, 0.42, 0.6, 0.8, 1.04];
export class Racer {
  constructor(car) { this.car = car; this.s = 0; this.v = 0; this.gear = 0; this.gap = 0; this.burst = BURST; this.burning = false; this.left = null; this.time = null; this.spin = 0; this.shifts = []; }
  get rpm() { return Math.min(1.08, Math.max(0.22, this.v / (this.car.top * TOPS[this.gear]))); }
  go(t) { if (this.left === null) { this.left = t; this.spin = 0.35; } }
  shift() { if (this.left === null || this.gap > 0 || this.gear >= 4 || this.time !== null) return null; const r = this.rpm, q = r > 1 ? 'late' : r > 0.86 ? 'perfect' : r > 0.7 ? 'good' : 'early'; this.gear++; this.gap = q === 'perfect' ? SHIFT * 0.55 : SHIFT * 1.3; this.shifts.push(q); return q; }
  fire() { if (this.left !== null && this.burst > 0) this.burning = true; }
  step(dt, t) {
    if (this.left === null || t < this.left) return; const r = this.rpm, c = this.car, torque = r >= 1.05 ? 0 : 0.55 + 0.45 * Math.sin(Math.min(1, r / 0.92) * Math.PI / 2);
    let a = this.gap > 0 ? 0 : c.pull * torque * (1 - this.gear * 0.13) * (1 - this.spin * 0.6); this.gap = Math.max(0, this.gap - dt); this.spin = Math.max(0, this.spin - dt);
    if (this.burning) { a += c.pull * 0.42; this.burst -= dt; if (this.burst <= 0) { this.burst = 0; this.burning = false; } }
    a -= c.pull * 0.3 * (this.v / c.top) ** 2; const v0 = this.v; this.v = Math.max(0, this.v + a * dt); const s0 = this.s; this.s += (v0 + this.v) / 2 * dt; if (this.time === null && this.s >= QUARTER) { const k = (QUARTER - s0) / (this.s - s0); this.time = t - dt + dt * k - this.left; this.trap = this.v * MPH; }
  }
}
/** The other lane. Deterministic: same skill and seed, same run. */
export class Driver { constructor(r, skill, seed = 1) { this.r = r; this.skill = skill; const n = (k) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }; this.react = 0.34 - skill * 0.27 + n(1) * 0.05 * (1.2 - skill); this.at = [0, 1, 2, 3].map((k) => (skill >= 1 ? 0.95 : 0.93 - (1 - skill) * 0.3 * n(k + 2))); this.when = 30 + (1 - skill) * 140; }
  step(t) { if (this.r.left === null) return this.r.go(this.react); if (this.r.gear < 4 && this.r.rpm > this.at[this.r.gear]) this.r.shift(); if (this.r.s > this.when && !this.r.burning && this.r.burst > 0) this.r.fire(); void t; } }
/** Who won: a red light loses; otherwise first across the line, reaction included. */
export function result(me, you) { const red = (r) => r.left !== null && r.left < 0, at = (r) => (r.time === null ? Infinity : r.left + r.time); if (red(me) && red(you)) return me.left > you.left ? 'win' : 'lose'; if (red(me)) return 'lose'; if (red(you)) return 'win'; return at(me) <= at(you) ? 'win' : 'lose'; }
/** A run in a link, so a friend anywhere can race it. Read strictly: a link is somebody else\u2019s text. */
export const pack = (r) => [r.car.id, r.left.toFixed(3), r.time.toFixed(3)].join('_');
export function unpack(text) { const m = /^([a-z]{3,12})_(\d\.\d{3})_(\d{1,2}\.\d{3})$/.exec(text || ''); if (!m || !CARS.some((c) => c.id === m[1])) return null; const left = +m[2], time = +m[3]; return time < 5 || time > 40 || left > 3 ? null : { car: m[1], left, time }; }
/** Replays a packed run: the same car, eased so it crosses the line exactly when the real one did. */
export function ghostAt(g, t) { const u = Math.max(0, t - g.left) / g.time; return QUARTER * (u <= 1 ? u ** 1.62 : 1 + (u - 1) * 1.62); }

/* ---------------- live racing: a run is its button presses ---------------- */
export const HZ = 240, KINDS = ['go', 'shift', 'fire'], EARLIEST = -384; // 1.6 s before green: the first moment a car can move
/** The same presses at the same ticks give the same run on both screens and on the server. */
export class Run {
  constructor(car, events = []) { this.car = car; this.events = []; this.restart(); for (const [k, n] of events) this.hear(k, n); }
  restart() { this.racer = new Racer(carById(this.car)); this.n = EARLIEST; this.next = 0; }
  /** Your own press: runs up to that tick, tries it, and keeps it only if the car accepted it. */
  press(k, tick) {
    tick = Math.max(EARLIEST, this.n, Math.floor(tick)); this.advance(tick); const r = this.racer; if (this.next < this.events.length) return null; let took;
    if (k === 'go') { took = r.left === null; r.go(tick / HZ); } else if (k === 'shift') took = r.shift(); else { took = r.left !== null && r.time === null && r.burst > 0 && !r.burning; if (took) r.fire(); }
    if (!took) return null; this.events.push([k, tick]); this.next = this.events.length; return { k, n: tick, took };
  }
  /** Somebody else's press, which may arrive after we have already drawn past it: then the run is replayed. */
  hear(k, tick) { this.events.push([k, tick]); if (tick < this.n) { const to = this.n; this.restart(); this.advance(to); } }
  advance(to) {
    const r = this.racer; for (; this.n < to; this.n++) {
      while (this.next < this.events.length && this.events[this.next][1] <= this.n) { const [k, n] = this.events[this.next++]; if (k === 'go') r.go(n / HZ); else if (k === 'shift') r.shift(); else r.fire(); }
      if (r.left !== null) r.step(1 / HZ, (this.n + 1) / HZ);
    } return r;
  }
}
/** From my side. A dead heat is a dead heat. */
export function verdict(a, b) { if (!a) return b ? 'lose' : 'tie'; if (!b) return 'win'; if ((a.left < 0) === (b.left < 0) && (a.left < 0 ? a.left === b.left : a.left + a.time === b.left + b.time)) return 'tie'; return result(a, b); }
