/**
 * Kansas City Dash: a small made-up neighbourhood that lives on the real map (kc-dash.js draws it). No DOM, no Three.js.
 * Twelve citizens, each with a home on a real block, a day job and an evening job at Howard's businesses, and four needs
 * (hunger, tiredness, company, ambition) that drift with a game clock. Hungry citizens order from those businesses; the
 * player runs the orders, talks with citizens and can hire them to drive. Citizens who save up open a side hustle.
 * Everything here is invented: names, people, jobs and orders. Homes are shown by block ("2700 block of Prospect Ave"),
 * never by house number, so no citizen is presented as living at a real address. Credits are play credits.
 */
export const SHOPS = Object.freeze([
  { name: 'My Gifted Hands Catering', items: [['Soul food plate', 14], ['Smothered chicken dinner', 18], ['Peach cobbler', 9]] },
  { name: 'The Burning Spear', items: [['Wings basket', 13], ['Catfish and fries', 15]] },
  { name: 'Built By Rice', items: [['Detail kit', 22], ['Floor mats', 16]] },
  { name: 'Blueback Radio', items: [['Concert tickets', 25], ['Merch box', 19]] },
  { name: 'Mandingo Foundry', items: [['Hand-forged skillet', 28]] },
  { name: 'Hidden Hands', items: [['Event beacon kit', 24]] },
  { name: 'Something Good TV', items: [['Studio snack box', 11]] },
]);
const FIRST = ['Marcus', 'Keisha', 'Devon', 'Tasha', 'Darnell', 'Imani', 'Carlos', 'Simone', 'Jerome', 'Aaliyah', 'Malik', 'Nadia', 'Andre', 'Brianna', 'Tariq', 'Renee'];
const LAST = ['Vance', 'Brooks', 'Jenkins', 'Hayes', 'Carter', 'Washington', 'Gomez', 'Foster', 'Reed', 'Ortiz', 'Coleman', 'Pryor'];
const TRAITS = ['Dreamer', 'Hustler', 'Caretaker', 'Thinker', 'Night owl', 'Builder'];
const HUSTLES = ['porch BBQ stand', 'sneaker repair table', 'beat studio', 'braiding chair', 'plant stand', 'car wash'];
export const RATE = 1 / 40; // game hours per real second: a day in 16 minutes
export const HIRE_COST = 45;
const clamp = (v) => Math.max(0, Math.min(100, v));
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** What a citizen is doing at an hour of the day. */
export function shiftAt(hour, c) {
  const t = (hour + c.offset + 24) % 24;
  if (t >= 7.5 && t < 14.5) return 'job1';
  if (t >= 14.5 && t < 21.5) return c.fleet ? 'fleet' : 'job2';
  if (t >= 21.5 && t < 23 && c.social < 55) return 'commons';
  return 'home';
}

export class Society {
  /** world: { homes: [{x,z,block}], shops: [{x,z,street}], commons: {x,z,label} }, made from the real map (kc-dash.js). */
  constructor(world, save = null, seed = 1) {
    const r = rng(seed); this.world = world; this.day = 1; this.hour = 8; this.credits = 60; this.runs = 0; this.orders = []; this.feed = []; this.next = 1; this.bank = 0;
    this.shops = world.shops.slice(0, SHOPS.length).map((s, i) => ({ ...s, ...SHOPS[i], id: i }));
    const n = Math.min(12, world.homes.length);
    this.citizens = Array.from({ length: n }, (_, i) => {
      const j1 = i % this.shops.length, j2 = (i * 3 + 1) % this.shops.length;
      return { id: i, name: FIRST[(i * 5) % FIRST.length] + ' ' + LAST[(i * 7) % LAST.length], trait: TRAITS[i % TRAITS.length], home: world.homes[i],
        job1: j1, job2: j2 === j1 ? (j1 + 1) % this.shops.length : j2, offset: Math.round((r() - 0.5) * 6) / 10,
        hunger: 25 + r() * 40, tired: 15 + r() * 30, social: 45 + r() * 45, ambition: 30 + r() * 70, wallet: 40 + Math.round(r() * 80),
        trust: 40, fleet: false, hustle: null, order: null, at: 'home', since: 0, said: '', memories: [] };
    });
    if (save) this.restore(save);
    for (const c of this.citizens) c.at = shiftAt(this.hour, c);
  }
  log(kind, text) { this.feed.unshift({ kind, text, day: this.day, hour: this.hour }); this.feed.length = Math.min(this.feed.length, 30); this.changed = true; }
  shopOf(c, which = c.at) { return this.shops[which === 'job2' ? c.job2 : c.job1]; }
  /** Where to find someone right now: their door, their workplace, the corner, or on the way (hidden). */
  where(c) {
    if (this.hour - c.since < 0.4 && this.hour >= c.since) return null; // on the way
    const k = c.id % 5 - 2, shift = (p, along = 1.3) => ({ x: p.x + (p.ax || 0) * k * along, z: p.z + (p.az || 0) * k * along });
    if (c.at === 'home') return { x: c.home.x, z: c.home.z };
    if (c.at === 'commons') return shift(this.world.commons, 1.6);
    if (c.at === 'fleet') return null; // out on a route
    return shift(this.shopOf(c));
  }
  /** Advance the clock by real seconds. */
  tick(sec) {
    const dh = sec * RATE; this.hour += dh; if (this.hour >= 24) { this.hour -= 24; this.day++; this.log('day', `Day ${this.day} begins in the neighborhood.`); }
    for (const c of this.citizens) {
      const now = shiftAt(this.hour, c); if (now !== c.at) { c.at = now; c.since = this.hour; this.changed = true; }
      const working = c.at === 'job1' || c.at === 'job2' || c.at === 'fleet';
      c.hunger = clamp(c.hunger + dh * 6); c.tired = clamp(c.tired + dh * (working ? 5 : c.at === 'home' ? -12 : 2)); c.social = clamp(c.social + dh * (c.at === 'commons' ? 30 : -3));
      if (working) c.wallet += dh * (c.at === 'fleet' ? 16 : c.at === 'job1' ? 14 : 12);
      if (c.at === 'fleet') { this.bank += dh * 4; c.drops = (c.drops || 0) + dh * 1.5; }
      if (c.at === 'home' && c.hunger > 40) { c.hunger = clamp(c.hunger - dh * 10); } // cooking at home
      if (!c.order && c.hunger > 72 && this.orders.length < 6 && c.at !== 'commons') this.order(c);
      if (!c.hustle && c.ambition > 65 && c.wallet > 200) { c.hustle = HUSTLES[c.id % HUSTLES.length]; c.wallet -= 95; c.memories.push(`Opened a ${c.hustle} at home.`); this.log('hustle', `${c.name} saved up and opened a ${c.hustle} on the ${c.home.block}.`); }
    }
    if (this.bank >= 1) { const k = Math.floor(this.bank); this.bank -= k; this.credits += k; this.changed = true; }
  }
  order(c) {
    const from = this.shops[(c.id + this.day) % this.shops.length], [item, price] = from.items[(c.id + this.next) % from.items.length];
    if (c.wallet < price) return null;
    c.wallet -= price; const to = c.at === 'home' ? { x: c.home.x, z: c.home.z, label: c.home.block } : { ...this.where(c) || this.shopOf(c), label: this.shopOf(c).name + ' (on shift)' };
    const o = { id: this.next++, who: c.id, item, from: from.id, to, pay: Math.round(price * 0.6 + 5), stage: 'open' }; c.order = o.id; this.orders.push(o);
    this.log('order', `${c.name} ordered ${item} from ${from.name}.`); return o;
  }
  accept(id) { const o = this.orders.find((q) => q.id === id && q.stage === 'open'); if (!o || this.orders.some((q) => q.stage !== 'open')) return null; o.stage = 'pickup'; this.changed = true; return o; }
  get run() { return this.orders.find((o) => o.stage !== 'open') || null; }
  /** The player is at (x, z): pick up or drop off when close enough. Returns what happened, if anything. */
  arrive(x, z, reach = 12) {
    const o = this.run; if (!o) return null;
    const t = o.stage === 'pickup' ? this.shops[o.from] : o.to; if (Math.hypot(t.x - x, t.z - z) > reach) return null;
    if (o.stage === 'pickup') { o.stage = 'dropoff'; this.changed = true; return { picked: o }; }
    const c = this.citizens[o.who]; this.orders = this.orders.filter((q) => q !== o); this.credits += o.pay; this.runs++;
    c.order = null; c.hunger = clamp(c.hunger - 60); c.trust = clamp(c.trust + 8); c.memories.push(`You brought the ${o.item}.`);
    this.log('done', `You delivered ${o.item} to ${c.name}. +${o.pay} credits.`); return { delivered: o };
  }
  drop() { const o = this.run; if (o) { o.stage = 'open'; this.changed = true; } }
  talk(c) {
    c.trust = clamp(c.trust + 5); c.social = clamp(c.social + 12);
    const job = (k) => this.shops[k].name, lines = c.fleet ? [`Driving for you beats my old evening shift at ${job(c.job2)}.`, `${Math.floor(c.drops || 0)} drops so far. The Paseo at night is something else.`]
      : c.tired > 70 ? [`Two shifts today. ${job(c.job1)}, then ${job(c.job2)}. I'm running on fumes.`, `If you ever need a driver, I'd take it over another night at ${job(c.job2)}.`]
      : c.hustle ? [`Come by the ${c.hustle} sometime. The ${c.home.block} knows about it.`]
      : c.hunger > 60 ? ['I could eat. Is My Gifted Hands still open?', 'Haven\u2019t had a real meal since this morning.']
      : [`Good to see you. ${job(c.job1)} was busy today.`, 'Saving up. One of these days I\u2019m opening something of my own.', 'The Oracle says every block has a lesson. Mine is patience.'];
    c.said = lines[(c.memories.length + this.day) % lines.length]; c.memories.push('Talked with you.'); this.changed = true; return c.said;
  }
  hire(c) {
    if (c.fleet || this.credits < HIRE_COST || c.trust < 50) return false;
    this.credits -= HIRE_COST; c.fleet = true; c.wallet += 25; c.trust = clamp(c.trust + 10); c.memories.push('Hired to drive for your Dash fleet.');
    this.log('fleet', `${c.name} left the evening shift at ${this.shops[c.job2].name} to drive for your fleet.`); return true;
  }
  save() { return { v: 1, day: this.day, hour: this.hour, credits: this.credits, runs: this.runs, bank: this.bank, next: this.next, world: this.world, orders: this.orders, feed: this.feed.slice(0, 12),
    citizens: this.citizens.map(({ id, hunger, tired, social, ambition, wallet, trust, fleet, hustle, order, drops, memories }) => ({ id, hunger, tired, social, ambition, wallet, trust, fleet, hustle, order, drops, memories: memories.slice(-6) })) }; }
  restore(s) {
    if (s?.v !== 1) return; Object.assign(this, { day: s.day, hour: s.hour, credits: s.credits, runs: s.runs, bank: s.bank || 0, next: s.next, orders: s.orders || [], feed: s.feed || [] });
    for (const q of s.citizens || []) if (this.citizens[q.id]) Object.assign(this.citizens[q.id], q);
  }
}
