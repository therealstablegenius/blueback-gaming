// THE CROSSING — rules core. Pure (no DOM, no three). Fiction + education; play credits only.
// The Channel swim (Dover → Cap Gris-Nez side), the SS Blueback cruise ship, its people, the gym lifts.
export function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const UNIT_M = 20;                 // 1 world unit = 20 m
export const COURSE_KM = 33.8;            // the swim as played (real shortest crossing is about 21 miles / 34 km)
export const COURSE_U = COURSE_KM * 1000 / UNIT_M;
export const SHIP_KM = 8;
export const SHIP_U = SHIP_KM * 1000 / UNIT_M;
export const SHIP_SIDE_X = -30;           // the ship lies alongside the route; its pilot ladder is here
export const LANDING_HALF_WIDTH = 160;    // units either side of the landing line

export const FACTS = [
  { km: 0.2, title: 'The rules', text: 'A sanctioned Channel swim is done in standard swimwear — no wetsuit — with a pilot boat alongside. You may not touch the boat or anyone on it. Swimmers book pilots a year or more ahead.' },
  { km: 2.5, title: 'Cold water', text: 'Even in summer the Channel sits around 15–18 °C. Cold, not distance, ends most attempts. Qualifying swims usually include hours in cold water first.' },
  { km: 6, title: 'The first crossing', text: 'Captain Matthew Webb swam it first in 1875, in about 21 hours 45 minutes. Gertrude Ederle was the first woman, in 1926.' },
  { km: 11, title: 'Busiest strait', text: 'The Dover Strait is among the busiest shipping lanes on Earth. Traffic runs in two separated lanes, and the pilot boat keeps the swimmer clear of them.' },
  { km: 15, title: 'Tides', text: 'Tides push a swimmer sideways, so the real route is an S-curve, not a straight line. Good pilots time the swim to the tidal flow.' },
  { km: 19, title: 'Jellyfish', text: 'Lion’s mane and compass jellyfish do drift through the Channel in summer. Their stings hurt but are rarely dangerous; swimmers rinse and carry on.' },
  { km: 23, title: 'Sharks (and gators)', text: 'Real Channel sharks are rare, such as porbeagle or blue sharks, and they avoid swimmers. There are no alligators in these waters — they are this game’s fiction.' },
  { km: 28, title: 'Feeding', text: 'Swimmers are fed warm drinks and carbohydrate from the pilot boat about every 30–60 minutes, handed over without touching the boat.' },
  { km: 32, title: 'Landing', text: 'You finish by clearing the water onto dry land, even if the tide has carried you far from the planned landing.' }
];

// -------- swimmer, hazards
export function buildHazards(seed = 1) {
  const r = mulberry(seed), out = [];
  const add = (kind, n, f) => { for (let i = 0; i < n; i++) out.push(Object.assign({ kind, id: out.length, dead: false }, f(r(), r(), r()))); };
  add('jelly', 70, (a, b) => ({ d: 30 + a * (COURSE_U - 60), x: (b - 0.5) * 160, r: 2.2, dmg: 6, slow: 0.55, vx: 0, vd: 0, under: false }));
  add('shark', 24, (a, b, c) => ({ d: 120 + a * (COURSE_U - 160), x: (b - 0.5) * 220, r: 3, dmg: 14, slow: 1, vx: (c - 0.5) * 3, vd: -1.8, under: false }));
  add('gator', 8, (a, b, c) => ({ d: 300 + a * (COURSE_U - 400), x: (b - 0.5) * 220, r: 3.2, dmg: 18, slow: 1, vx: (c - 0.5) * 4, vd: -1.2, under: false }));
  add('boat', 30, (a, b, c) => ({ d: 80 + a * (COURSE_U - 120), x: (b > 0.5 ? 1 : -1) * 190, r: 4.5, len: 12, dmg: 34, slow: 1, vx: (b > 0.5 ? -1 : 1) * (7 + c * 6), vd: 0, under: false, lane: (a > 0.28 && a < 0.72) }));
  return out;
}

export class Swim {
  constructor(seed = 1) {
    this.seed = seed; this.hazards = buildHazards(seed);
    this.d = 0; this.x = 0; this.t = 0;
    this.stamina = 100; this.warmth = 100; this.health = 100; this.air = 100;
    this.feeds = 6; this.feedCd = 0; this.slowT = 0; this.invT = 0; this.diving = false;
    this.state = 'swimming'; this.log = []; this.factsSeen = new Set(); this.shipSeen = false;
  }
  say(m) { this.log.push({ t: this.t, m }); if (this.log.length > 40) this.log.shift(); }
  // input: {steer:-1..1, stroke:0..1, sprint, dive, feed}
  update(dt, input = {}) {
    if (this.state !== 'swimming') return [];
    const ev = []; this.t += dt;
    if (this.feedCd > 0) this.feedCd -= dt; if (this.invT > 0) this.invT -= dt; if (this.slowT > 0) this.slowT -= dt;
    const stroke = Math.max(0, Math.min(1, input.stroke || 0));
    const wantSprint = input.sprint && this.stamina > 8 && stroke > 0;
    this.diving = !!input.dive && this.air > 0;
    if (this.diving) this.air = Math.max(0, this.air - 22 * dt); else this.air = Math.min(100, this.air + 40 * dt);
    if (this.air <= 0 && input.dive) this.diving = false;
    let speed = (wantSprint ? 4.2 : 2.6) * stroke * (this.slowT > 0 ? 0.55 : 1) * (this.stamina < 15 ? 0.6 : 1) * (this.diving ? 0.8 : 1);
    this.d += speed * dt;
    const tide = Math.sin(this.d / 140) * 1.4 + 0.6;       // sideways push, strongest mid-channel
    this.x += ((input.steer || 0) * 3.2 * (stroke > 0 ? 1 : 0.3) + tide) * dt;
    this.stamina = Math.max(0, Math.min(100, this.stamina - (wantSprint ? 7 : 1.6) * stroke * dt + (stroke === 0 ? 3.5 * dt : 0.4 * dt)));
    this.warmth = Math.max(0, this.warmth - 0.05 * dt * (this.stamina < 20 ? 1.6 : 1));
    if (input.feed && this.feeds > 0 && this.feedCd <= 0) { this.feeds--; this.feedCd = 12; this.stamina = Math.min(100, this.stamina + 32); this.warmth = Math.min(100, this.warmth + 10); ev.push({ type: 'feed' }); this.say('Warm drink from the pilot boat.'); }
    for (const h of this.hazards) {
      if (h.dead) continue;
      h.x += h.vx * dt; h.d += h.vd * dt;
      if (Math.abs(h.d - this.d) > 400) continue;
      const dx = h.x - this.x, dd = h.d - this.d;
      const hit = h.kind === 'boat' ? (Math.abs(dx) < h.len / 2 + 1 && Math.abs(dd) < h.r) : (dx * dx + dd * dd < (h.r + 1) * (h.r + 1));
      if (!hit || this.invT > 0) continue;
      if (h.kind === 'boat' && this.diving) { ev.push({ type: 'under-boat' }); continue; }
      this.health -= h.dmg; this.invT = 1.2;
      if (h.slow) this.slowT = 4;
      ev.push({ type: 'hit', kind: h.kind, dmg: h.dmg }); this.say(h.kind === 'jelly' ? 'Jellyfish sting!' : h.kind === 'boat' ? 'A hull clips you!' : h.kind === 'shark' ? 'Shark bump!' : 'Gator snap!');
    }
    for (const f of FACTS) if (!this.factsSeen.has(f.km) && this.d * UNIT_M / 1000 >= f.km) { this.factsSeen.add(f.km); ev.push({ type: 'fact', fact: f }); }
    if (!this.shipSeen && this.d >= SHIP_U - 120) { this.shipSeen = true; ev.push({ type: 'ship-sighted' }); }
    if (this.health <= 0) { this.state = 'lost'; this.reason = 'Pulled from the water by the pilot boat — too hurt to continue.'; ev.push({ type: 'end', win: false }); }
    else if (this.warmth <= 0) { this.state = 'lost'; this.reason = 'Hypothermia — the pilot boat takes you aboard.'; ev.push({ type: 'end', win: false }); }
    else if (this.d >= COURSE_U) {
      if (Math.abs(this.x) <= LANDING_HALF_WIDTH) { this.state = 'won'; ev.push({ type: 'end', win: true }); }
      else { this.state = 'lost'; this.reason = 'The tide carried you past the landing — you reach France far down the coast. Aim for the green beacon.'; ev.push({ type: 'end', win: false }); }
    }
    return ev;
  }
  nearShip() { return Math.hypot(this.d - SHIP_U, this.x - SHIP_SIDE_X) < 26; }
  rest(hours) { this.stamina = 100; this.warmth = 100; this.health = Math.min(100, this.health + 25); this.air = 100; this.feeds = Math.max(this.feeds, 6); this.say('Rested on the Blueback (' + hours + ' h).'); }
}

// -------- the gym: 135 → 500 lb
export const LIFT_STEPS = [135, 185, 225, 275, 315, 365, 405, 455, 500];
// timing: 0..1 where 0.5 is the sweet spot. Heavier = narrower window and more stamina.
export function liftWindow(weight) { return Math.max(0.04, 0.34 - (weight - 135) / 365 * 0.3); }
export function liftAttempt(weight, timing, strength = 1) {
  const w = liftWindow(weight) * strength;
  const err = Math.abs(timing - 0.5);
  const ok = err <= w / 2;
  return { ok, err, window: w, cost: Math.round(4 + weight / 40) };
}
export class LiftChallenge {
  constructor() { this.idx = 0; this.best = 0; this.reps = 0; this.strength = 1; this.done = false; }
  get weight() { return LIFT_STEPS[this.idx]; }
  // one rep at the current weight; 3 clean reps advance the bar
  rep(timing) {
    if (this.done) return { ok: false, done: true };
    const r = liftAttempt(this.weight, timing, this.strength);
    if (!r.ok) { this.reps = 0; return Object.assign(r, { fail: true }); }
    this.reps++; this.best = Math.max(this.best, this.weight);
    if (this.reps >= 3) { this.reps = 0; if (this.idx === LIFT_STEPS.length - 1) this.done = true; else this.idx++; r.levelUp = true; }
    r.done = this.done; return r;
  }
}

// -------- the ship
export const THEATERS = [
  { id: 't1', name: 'The Rotunda Theater', search: '80s hip hop classics music video' },
  { id: 't2', name: 'The Boombox Theater', search: '1980s old school hip hop' },
  { id: 't3', name: 'The Cypher Theater', search: '80s rap videos playlist' }
];
export const VENUES = {
  suite: { name: 'Howard’s Suite', search: 'MF DOOM' },
  comedy: { name: 'The Blue Mic Comedy Club', search: 'Nate Jackson comedy' },
  gym: { name: 'The Iron Deck Gym', search: 'full body workout video' }
};
export const BUFFET = [
  { name: 'Smoked brisket & burnt ends', energy: 28 }, { name: 'Fried catfish & grits', energy: 26 }, { name: 'Jollof rice & plantains', energy: 24 },
  { name: 'Mac & cheese bar', energy: 22 }, { name: 'Pasta & fresh bread', energy: 30 }, { name: 'Fruit, oats & honey', energy: 18 }, { name: 'Peach cobbler', energy: 12 }
];
export const STAFF = [
  { name: 'Captain Imani Okafor', role: 'Captain', workout: 'Morning mobility & stretch routine' },
  { name: 'Chef Dre Calloway', role: 'Executive chef', workout: 'Kettlebell circuit for the galley' },
  { name: 'Coach Tasha Greer', role: 'Head trainer', workout: 'Barbell basics: squat, bench, deadlift form' },
  { name: 'DJ Boomerang', role: 'Entertainment director', workout: 'Cardio dance class, 80s breakbeat tempo' },
  { name: 'Marcus “Doc” Bell', role: 'Ship’s medic', workout: 'Shoulder prehab for swimmers' },
  { name: 'Lena Vasquez', role: 'Pool & swim instructor', workout: 'Open-water drills: sighting & breathing' },
  { name: 'Ollie Park', role: 'Comedy club host', workout: 'Core & posture in 10 minutes' },
  { name: 'Mama Joyce', role: 'Buffet captain', workout: 'Chair yoga for the long weekend' }
];
const FIRST = ['Aaliyah', 'Marcus', 'Priya', 'Deshawn', 'Elena', 'Jamal', 'Sofia', 'Terrence', 'Keisha', 'Mateo', 'Nia', 'Omar', 'Hannah', 'Andre', 'Camille', 'Luis', 'Tamika', 'Victor', 'Imani', 'Gabe', 'Renee', 'Malik', 'Yuki', 'Dominic', 'Bianca', 'Kofi', 'Rosa', 'Theo', 'Zora', 'Leon'];
const LAST = ['Johnson', 'Rivera', 'Patel', 'Washington', 'Nguyen', 'Brooks', 'Okoye', 'Harris', 'Moreau', 'Jackson', 'Santos', 'Coleman', 'Reed', 'Kim', 'Bennett', 'Diallo', 'Foster', 'Alvarez', 'Price', 'Mensah'];
const JOBS = ['nurse', 'bus driver', 'high-school teacher', 'welder', 'barber', 'accountant', 'DJ', 'baker', 'paramedic', 'software tester', 'record-store owner', 'pastor', 'electrician', 'librarian', 'line cook', 'mail carrier', 'dental hygienist', 'plumber', 'graphic designer', 'retired postal worker'];
const TOWNS = ['Kansas City', 'St. Louis', 'Atlanta', 'Brooklyn', 'Leeds', 'Lagos', 'Houston', 'Marseille', 'Oakland', 'Birmingham', 'Toronto', 'Detroit', 'Accra', 'Philadelphia', 'Lyon'];
const STORIES = ['is on a first big trip after years of saving', 'is celebrating a 25th anniversary', 'came with the whole family reunion', 'won the cruise in a church raffle', 'is here to see the old-school hip-hop shows', 'is writing a first album between buffets', 'is recovering from a rough year and just wants the sea air', 'brought a boombox older than the crew', 'is training to swim the Channel next summer', 'wants to try every dessert on the ship'];
const VENUE_ORDER = ['cabin', 't1', 't2', 't3', 'comedy', 'gym', 'buffet', 'deck'];
export function makePassengers(seed = 7, n = 600) {
  const r = mulberry(seed), ps = [];
  for (let i = 0; i < n; i++) {
    const first = FIRST[Math.floor(r() * FIRST.length)], last = LAST[Math.floor(r() * LAST.length)];
    const gym = r() < 0.2, laugh = r() < 0.3, music = r() < 0.55;
    ps.push({ id: i, name: first + ' ' + last, age: 19 + Math.floor(r() * 56), job: JOBS[Math.floor(r() * JOBS.length)], home: TOWNS[Math.floor(r() * TOWNS.length)],
      cabin: 1 + (i % 300), story: STORIES[Math.floor(r() * STORIES.length)], gym, laugh, music, seed: Math.floor(r() * 1e6), mood: 0.4 + r() * 0.6 });
  }
  return ps;
}
// where a passenger is at a ship-clock hour (0..24)
export function whereIs(p, hour) {
  const h = ((hour % 24) + 24) % 24, rr = mulberry(p.seed + Math.floor(h * 2))();
  if (h < 6.5 || h >= 23.5) return 'cabin';
  if ((h >= 7 && h < 9) || (h >= 12 && h < 13.5) || (h >= 18 && h < 20)) return rr < 0.75 ? 'buffet' : 'deck';
  if (h >= 9 && h < 12) return p.gym && rr < 0.6 ? 'gym' : rr < 0.5 ? 'deck' : rr < 0.8 ? 't' + (1 + Math.floor(rr * 30) % 3) : 'cabin';
  if (h >= 13.5 && h < 18) return p.music && rr < 0.6 ? 't' + (1 + Math.floor(rr * 30) % 3) : p.gym && rr < 0.75 ? 'gym' : rr < 0.9 ? 'deck' : 'cabin';
  if (h >= 20 && h < 23.5) return p.laugh && rr < 0.6 ? 'comedy' : p.music && rr < 0.85 ? 't' + (1 + Math.floor(rr * 30) % 3) : rr < 0.95 ? 'deck' : 'cabin';
  return 'deck';
}
export function crowd(passengers, hour) {
  const c = { cabin: 0, t1: 0, t2: 0, t3: 0, comedy: 0, gym: 0, buffet: 0, deck: 0 };
  for (const p of passengers) c[whereIs(p, hour)]++;
  return c;
}
export function talk(p, hour) {
  const where = whereIs(p, hour), at = { cabin: 'in cabin ' + p.cabin, t1: 'in the Rotunda Theater', t2: 'in the Boombox Theater', t3: 'in the Cypher Theater', comedy: 'at the comedy club', gym: 'in the gym', buffet: 'at the buffet', deck: 'out on deck' }[where];
  return { where, text: p.name + ', ' + p.age + ', a ' + p.job + ' from ' + p.home + ' — ' + p.story + '. Right now: ' + at + '.' };
}
export function shipClock(t) { return (9 + t / 30) % 24; }   // 1 game second = 2 ship minutes
export function fmtHour(h) { const hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return (hh % 12 || 12) + ':' + String(mm).padStart(2, '0') + (hh < 12 ? ' AM' : ' PM'); }

// Default screen queues: real YouTube links found by search (Dec 2026). Players loop through them back to back.
// Nothing is hosted or copied here; the YouTube player streams them. Some uploaders block embedding — NEXT skips on.
const YT = (id) => 'https://www.youtube.com/watch?v=' + id;
export const DEFAULT_LINKS = {
  suite: ['_JUpTOFJUTU', 'h69FSgua80A', 'lWpRJK_z08I', 'LMeluRz2wv4', 'DC35wC2FhtE'].map(YT),
  t1: [YT('zr_9ojbtUyQ'), YT('Kj56ZzWof2o'), 'https://www.youtube.com/playlist?list=PLzGCz1llY3LNRmDJG8cT5Oj6fgEPsFTVl'],
  t2: [YT('ZvzIkb6b7b0'), YT('7z4IWPkBlRI'), 'https://www.youtube.com/playlist?list=PLGBuKfnErZlDV3Iy2Kh51RRAET4bicVKz'],
  t3: [YT('zr_9ojbtUyQ'), 'https://www.youtube.com/playlist?list=PLGBuKfnErZlDV3Iy2Kh51RRAET4bicVKz', YT('Kj56ZzWof2o')],
  comedy: ['8nAH35Sh8lg', 'WBalNUhOnRg', 'dBezoOoSBZ4', 'bkkHYv5MaSw', 'ggNvQkvi1iE', 'ry7wODp2w6M', 'ayWdXv7XQEk', 'GbY2BhgVE38', 'fYspymQKi7g'].map(YT),
  gym: ['Gyvco298_lI', 'Ir9oL5Mw5Zo', 'jaW3oueNPt0', 'L7G3eIKBxvI', 'Cza-Rvsn5Ew', 'avoIxjW_Gm4'].map(YT)
};
