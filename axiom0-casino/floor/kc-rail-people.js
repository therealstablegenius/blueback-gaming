/** Who is aboard, where they sit and what they do. No drawing here (tested in Node). Places are in a car's own metres: x right, z forward, 0 in the middle. */
export const FLOOR = 1.25, PASSENGERS = 100, NIGHT = 0.8;
const Q = Math.PI / 2, mix = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t)), ends = (z, x) => mix(x, 0, (Math.abs(z) - 11.3) / 0.9); // every aisle comes back to the middle for the door
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
/** use: home (somebody's own seat or suite), meal, lounge, wellness, film. pose: sit, stand, walk (in place), lie. */
export const PLANS = {
  parlor: { name: 'Parlor car', has: '30 reclining seats, footrests, seat screens, refreshment bar', aisle: (z) => ends(z, 0.27), spots: range(10, (i) => [-1.08, -0.5, 1.05].map((x) => ({ x, z: 8.3 - i * 1.8, yaw: 0, pose: 'sit', use: 'home' }))) },
  suite: { name: 'Sleeping suites', has: '10 private suites with double beds, sofas, vanities and screens', aisle: (z) => ends(z, 0.95), spots: range(10, (i) => [-1.05, -0.4].map((x, k) => ({ x, z: 9.5 - i * 2.3, yaw: 0, pose: 'sit', use: 'home', bed: { x: -0.55, z: 10.45 - i * 2.3 + k * 0.6, yaw: -Q, pose: 'lie' } }))) },
  cafe: { name: 'Cafe car', has: 'counter service, 16 seats at small tables, video screens playing Mandingo Wave (DJ Sexchun8\u2019s station \u2014 the same videos as the city player)', aisle: (z) => ends(z, 0.55), spots: range(8, (i) => [-1, 1].flatMap((s) => [[1.05, 0], [0.55, Math.PI]].map(([x, yaw]) => ({ x: s * x, z: 9.4 - i * 2.2, yaw, pose: 'sit', use: 'meal' })))) },
  party: { name: 'Party car', has: 'open floor, sofas and stools, big screens playing Blueback TV (the 28-channel lineup, PPV locked) \u2014 reservable per leg from the MEMBERS tab', aisle: (z) => ends(z, 0), spots: [...range(6, (i) => [-1, 1].map((s) => ({ x: s * 1.08, z: 10 - i * 1.15, yaw: -s * Q, pose: 'sit', use: 'lounge' }))), ...range(5, (i) => ({ x: 0.08, z: 1.4 - i * 0.85, yaw: -Q, pose: 'perch', use: 'lounge' })), ...range(4, (i) => ({ x: -0.95, z: -8.0 - i * 0.95, yaw: Q, pose: 'sit', use: 'lounge' }))] },
  diner: { name: 'Dining car', has: '32 seats at 8 tables, full galley', aisle: (z) => ends(z, mix(0, 0.88, (2 - z) / 1.2)), spots: range(4, (i) => [-1, 1].flatMap((s) => [[1.13, -0.72, 0], [0.64, -0.72, 0], [1.13, 0.72, Math.PI], [0.64, 0.72, Math.PI]].map(([x, z, yaw]) => ({ x: s * x, z: 9.6 - i * 2.15 + z, yaw, pose: 'sit', use: 'meal' })))) },
  lounge: { name: 'Glass-roof lounge', has: 'bar, grand piano, fireplace, sofas, library chairs', aisle: (z) => ends(z, z < 2.5 ? 0.8 : 0), spots: [...range(6, (i) => [-1, 1].map((s) => ({ x: s * 1.08, z: 10 - i * 1.1, yaw: -s * Q, pose: 'sit', use: 'lounge' }))), ...range(5, (i) => ({ x: 0.08, z: 1.6 - i * 0.85, yaw: -Q, pose: 'perch', use: 'lounge' })), ...range(4, (i) => ({ x: -0.95, z: -8.0 - i * 0.95, yaw: Q, pose: 'sit', use: 'lounge' }))] },
  wellness: { name: 'Spa, gym and cinema', has: '2 massage rooms, 2 treadmills, salon, 12-seat screening room', aisle: (z) => ends(z, 0.6), spots: [...range(2, (i) => ({ x: -0.9, z: 10.2 - i * 2, yaw: 0, pose: 'walk', use: 'wellness' })), ...range(2, (i) => ({ x: -0.85, z: 5.9 - i * 2.4, yaw: 0, pose: 'lie', use: 'wellness' })), ...range(2, (i) => ({ x: -0.95, z: 1.6 - i * 1.5, yaw: Q, pose: 'sit', use: 'wellness' })), ...range(6, (i) => [-1.1, -0.45].map((x) => ({ x, z: -3.7 - i * 1.25, yaw: 0, pose: 'sit', use: 'film' })))] },
  crew: { name: 'Crew and baggage', has: 'crew bunks, mess table, first-aid bay, luggage racks', aisle: (z) => ends(z, 0.55), spots: [] },
  streetcar: { name: 'KC Streetcar', has: 'open low-floor saloon, 26 seats down both sides, poles to hold, driver cab \u2014 walk through it while it runs', aisle: () => 0, spots: range(13, (i) => [-1, 1].map((s) => ({ x: s * 0.98, z: [12.4, 10.9, 8.3, 6.4, 4.5, 1.6, -0.3, -2.2, -4.8, -6.7, -8.5, -11.2, -12.8][i], yaw: -s * Q, pose: 'sit', use: 'home' }))) },
};
const at = (kind, x, z, yaw, pose = 'stand', n = 0) => ({ kind, n, x, z, yaw, pose });
/** The crew. rounds: the cars they walk; without rounds they stay at their post. */
export const CREW = [
  { role: 'Engineer', cab: true }, { role: 'Conductor', post: at('crew', -0.95, 3.2, 0, 'sit'), rounds: ['parlor', 'suite', 'diner', 'cafe', 'party', 'lounge', 'wellness'] },
  ...range(2, (n) => ({ role: 'Assistant conductor', post: at('parlor', 0.27, 9.8, Math.PI, 'stand', n), rounds: ['parlor', 'suite'] })),
  { role: 'Chef', post: at('diner', -0.4, -3.2, -Q) }, ...range(2, (i) => ({ role: 'Cook', post: at('diner', -0.4, -5.6 - i * 2.2, -Q) })), ...range(3, (i) => ({ role: 'Server', post: at('diner', 0, 1.9, 0), rounds: ['diner', i ? 'cafe' : 'lounge'] })),
  { role: 'Bartender', post: at('lounge', -0.98, -0.3, Q) }, { role: 'Pianist', post: at('lounge', -0.72, -5.0, 0, 'sit') }, { role: 'Spa therapist', post: at('wellness', -0.2, 5.6, -Q) }, { role: 'Stylist', post: at('wellness', -0.25, 1.0, -Q) },
  ...range(2, (n) => ({ role: 'Suite attendant', post: at('suite', 0.95, 11.0, Math.PI, 'stand', n), rounds: ['suite'] })), { role: 'Medic', post: at('crew', -0.3, -3.6, -Q) },
];
const WANT = { meal: 0.19, lounge: 0.15, wellness: 0.05, film: 0.08 };
export class Aboard {
  /** cars: kinds from the front. rnd: 0 to 1, for tests. */
  constructor(cars, rnd = Math.random) {
    this.rnd = rnd; this.cars = cars; this.where = {}; cars.forEach((k, i) => { if (PLANS[k]) (this.where[k] ||= []).push(i); });
    this.spots = cars.flatMap((k, car) => (PLANS[k]?.spots || []).map((s) => ({ ...s, car, who: null }))); this.homes = this.spots.filter((s) => s.use === 'home').slice(0, PASSENGERS); this.seats = this.homes.length; this.people = []; this.id = 0; this.night = false;
    for (const home of this.homes) { const p = this.add(home); this.pick(p); this.put(p, p.goal); p.wait = rnd() * 150; }
    this.crew = CREW.filter((c) => c.cab || this.where[c.post.kind]).map((c) => { const q = { crew: true, role: c.role, cab: !!c.cab, id: this.id++, look: this.look(true), wait: 5 + rnd() * 30, rounds: c.rounds?.filter((k) => this.where[k]) }; if (!c.cab) { const list = this.where[c.post.kind]; q.post = { ...c.post, car: list[c.post.n % list.length] }; this.put(q, q.post); } return q; });
  }
  look(crew) { const r = this.rnd; return { skin: Math.floor(r() * 7), hair: Math.floor(r() * 6), top: crew ? -1 : Math.floor(r() * 12), legs: crew ? -1 : Math.floor(r() * 6), tall: 0.93 + r() * 0.13 }; }
  add(home) { const p = { id: this.id++, home, look: this.look(false), wait: 0, goal: null, car: home.car, x: home.x, z: home.z }; home.who = p; this.people.push(p); return p; }
  get count() { return this.people.length; }
  in(car) { return this.people.reduce((n, p) => n + (p.car === car), 0); }
  put(p, s) { Object.assign(p, { car: s.car, x: s.x, z: s.z, yaw: s.yaw, pose: s.pose, goal: s, moving: false }); }
  /** What next: home to bed at night, otherwise mostly their own seat, sometimes a meal, a drink, a film or the spa. */
  pick(p) {
    if (p.seat) { p.seat.who = null; p.seat = null; } if (p.goal?.via) { p.x = p.goal.via.x; p.z = p.goal.via.z; } const mine = this.night && p.home.bed ? (p.home.sleep ||= { ...p.home, ...p.home.bed, via: p.home }) : p.home; p.goal = mine; if (this.night && this.rnd() < 0.85) return; let r = this.rnd();
    for (const [use, share] of Object.entries(WANT)) { if ((r -= share) > 0) continue; const free = this.spots.filter((s) => s.use === use && !s.who); if (free.length) { const s = free[Math.floor(this.rnd() * free.length)]; s.who = p; p.seat = s; p.goal = s; } return; }
  }
  setNight(on) { if (on === this.night) return; this.night = on; for (const p of this.people) if (!p.leaving) p.wait = this.rnd() * 40; }
  /** Doors open: some get off, and as many get on. */
  exchange(share = 0.18) { const go = this.people.filter(() => this.rnd() < share).slice(0, 30); for (const p of go) { if (p.seat) { p.seat.who = null; p.seat = null; } p.leaving = true; p.moving = true; p.goal = { car: p.car, x: PLANS[this.cars[p.car]].aisle(11.9), z: p.z > 0 ? 11.9 : -11.9, yaw: 0, pose: 'stand' }; } return go.length; }
  update(dt) {
    for (const p of [...this.people, ...this.crew]) {
      if (p.cab) continue; if (p.moving) { this.walk(p, dt); continue; } p.wait -= dt; if (p.wait > 0) continue;
      if (p.crew) { if (!p.rounds?.length) { p.wait = 60; continue; } const away = p.goal !== p.post && this.rnd() < 0.3; if (away) p.goal = p.post; else { const list = this.where[p.rounds[Math.floor(this.rnd() * p.rounds.length)]], car = list[Math.floor(this.rnd() * list.length)], z = (this.rnd() - 0.5) * 20; p.goal = { car, x: PLANS[this.cars[car]].aisle(z), z, yaw: this.rnd() < 0.5 ? Q : -Q, pose: 'stand' }; } p.wait = 8 + this.rnd() * 25; }
      else { const was = p.goal; this.pick(p); p.wait = 60 + this.rnd() * 200; if (p.goal === was) continue; }
      p.moving = true;
    }
    if (this.people.some((p) => p.gone)) this.people = this.people.filter((p) => !p.gone);
  }
  /** Down the aisle, car to car, then across to the seat. A lower car number is further forward. */
  walk(p, dt) {
    const g = p.goal, to = g.via || g, step = (p.crew ? 1.25 : 1.05) * dt, line = PLANS[this.cars[p.car]]?.aisle || (() => 0), slide = (x) => { const d = x - p.x; p.x += Math.sign(d) * Math.min(Math.abs(d), step); return Math.abs(d) <= step; }; p.pose = 'step';
    if (p.car === g.car && Math.abs(p.z - to.z) < 0.02) { p.yaw = p.x > to.x ? -Q : Q; if (slide(to.x)) { this.put(p, g); if (p.leaving) { p.gone = true; const n = this.add(p.home); Object.assign(n, { car: g.car, x: g.x, z: g.z, yaw: 0, pose: 'stand', moving: false, wait: 2 + this.rnd() * 9 }); n.goal = null; } } return; }
    const aisle = line(p.z); if (Math.abs(p.x - aisle) > 0.16) { p.yaw = p.x > aisle ? -Q : Q; slide(aisle); return; }
    const way = p.car === g.car ? Math.sign(to.z - p.z) : g.car < p.car ? 1 : -1, left = p.car === g.car ? Math.abs(to.z - p.z) : Infinity; p.z += way * Math.min(step, left); p.x = line(p.z); p.yaw = way > 0 ? 0 : Math.PI;
    if (Math.abs(p.z) > 13) { const next = p.car - way; if (PLANS[this.cars[next]]) { p.car = next; p.z = -way * 13; p.x = 0; } else { p.z = way * 12.9; p.goal = p.home || p.post; } }
  }
}
