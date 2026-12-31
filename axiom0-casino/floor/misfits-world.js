/**
 * MISFITS WORLD — the living Kansas City every Misfits Theater game shares, built only from what the Blueback repo already has:
 * real street-name signs at the corners (kc-live.js), people on the real sidewalks at this hour (kc-people.js), traffic on the
 * real streets (kc-traffic.js, motor-pool.js), shops on the real commercial buildings (kc-shops.js), the campaign billboards
 * (kc-signs.js), and what Kansas City is really dealing with today: the weather report and local news (kc-today.js, /api/kc-today).
 * The story never changes; the city around it is today's city.
 */
import { StreetFurniture } from './kc-live.js';
import { StreetPeople } from './kc-people.js';
import { Traffic } from './kc-traffic.js';
import { ShopsView } from './kc-shops.js';
import { CitySigns } from './kc-signs.js';
import { fetchToday } from './kc-today.js';

/** The hour in Kansas City right now, 0..23. */
export const kcHour = (d = new Date()) => +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(d) % 24;

export class KCLife {
  constructor(scene, city, camera, { low = false, night = { value: 1 } } = {}) {
    const flat = () => 0; this.city = city; this.on = false;
    const make = (f, what) => { try { return f(); } catch (e) { console.warn('Kansas City life: no ' + what, e?.message || e); return null; } };
    this.furniture = make(() => new StreetFurniture(scene, city, low ? { corners: 3, numbers: 8 } : {}), 'street signs');
    this.people = make(() => new StreetPeople(scene, city, { max: low ? 50 : 160, reach: low ? 80 : 120 }), 'people');
    this.traffic = make(() => new Traffic(scene, city, { max: low ? 10 : 26, reach: low ? 160 : 230, height: flat, night }), 'traffic');
    this.shops = make(() => new ShopsView(scene, city, { ground: flat }), 'shops');
    this.signs = make(() => new CitySigns(scene, city, { ground: flat, camera, low }), 'billboards');
    this.parts = [this.furniture, this.people, this.traffic, this.shops, this.signs].filter(Boolean);
    this.show(false);
  }
  /** Outside: the city lives. Inside a set: it waits. `quiet` empties the street (a scene the script says is deserted). */
  show(on, { quiet = false } = {}) { this.on = on; this.quiet = quiet; for (const p of this.parts) if (p.group) p.group.visible = on && !(quiet && (p === this.people || p === this.traffic)); }
  update(dt, x, z) {
    if (!this.on) return; const me = { x, z, y: 1.6 };
    try { this.furniture?.update(x, z); } catch { /* a square still loading */ }
    if (!this.quiet) { try { this.people?.update(dt, x, z); } catch { /* */ } try { this.traffic?.update(dt, me); } catch { /* */ } }
    try { this.shops?.update(dt, me); } catch { /* */ } try { this.signs?.update(dt, x, z); } catch { /* */ }
  }
}

/**
 * Today in Kansas City, as weather for a scene: rain, snow or clear, how cold, and one line the narrator can carry.
 * Resolves null when the city reading is unavailable; the scene then keeps the weather the script wrote.
 */
export async function todayAir() {
  const d = await fetchToday().catch(() => null); if (!d?.weather?.ok) return null;
  const w = d.weather, words = (w.words || '').toLowerCase(), g = w.ground || {};
  return { rain: /rain|drizzle|shower|storm|thunder/.test(words), snow: /snow|sleet|flurr/.test(words) || g.kind === 'snow', fog: /fog|mist|haze/.test(words), tempF: w.tempF, words: w.words, line: `Kansas City today: ${w.tempF}°F, ${w.words}.`, headline: d.job?.source || '' };
}
