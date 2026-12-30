// Truth Logistics — the freight board [BUILD-COMPLETED, 2026-12-28,
// from Howard's approved upgrade (2) and tweak (2)].
//
// The board runs on the house dispatch grammar — the same shape as
// police callouts and ON THE BEAT dispatch: a posted load is a card
// {id, from, to, route, config, cargo, window, pay}, and taking it is
// a commitment with a hand-off. Loads come from two springs:
//   - BASELINE inter-hub freight, the company's ordinary book.
//   - THE CITY'S OWN LIFE: world-life events posted to the board by
//     the world layer — a public works job needs an equipment move, a
//     marina needs a boat hauled, the precinct and the hangars take
//     deliveries, a storm spawns EMERGENCY generator hauls.
// Loads AGE (Howard's tweak): past half their window they start
// paying more (up to +75%); past the full window they risk
// cancellation on every board tick — an old load is money and danger
// at once. Emergency loads pay 1.5x and carry short windows.
//
// The board is a PLACE before it is a screen (tweak 1): this module
// is the paper on the dispatch-office wall. The world layer renders
// it at the depot and in the Companies desk from the same records.
//
// Play credits only. Rates are the company's standard book — the
// lease-back of personal rigs pays THIS rate, no multiplier
// (truth-personal-rigs.js imports payoutFor).

import { HUBS, HUB_ORDER, ROUTES, routeBetween } from './truth-logistics-data.js';
import { seededRandom } from '../simkit-replay.js';

export const RATE_PER_MILE = Object.freeze({ single: 2.0, double: 2.6, triple: 3.2 });
export const EMERGENCY_MULT = 1.5;
export const AGE_CAP = 1.75;

/** Standard payout for a route + configuration, play credits. */
export function payoutFor(routeId, config = 'single', { emergency = false } = {}) {
  const r = ROUTES.find((x) => x.id === routeId);
  if (!r) return 0;
  return Math.round(r.lengthMi * (RATE_PER_MILE[config] || RATE_PER_MILE.single) * (emergency ? EMERGENCY_MULT : 1));
}

const CARGO_BASELINE = Object.freeze(['dry freight — retail replenishment', 'auto parts, palletised', 'building materials', 'packaged foods', 'paper goods', 'furniture, crated', 'farm supplies']);
const CITY_LIFE = Object.freeze({
  'public-works': { cargo: 'equipment move — public works', source: 'city-life' },
  'marina': { cargo: 'boat haul — marina delivery', source: 'city-life' },
  'precinct': { cargo: 'vehicle transport — precinct delivery', source: 'city-life' },
  'hangar': { cargo: 'aircraft parts — hangar delivery', source: 'city-life' },
  'storm': { cargo: 'generator haul — storm emergency', source: 'emergency', emergency: true },
});

function fail(code, message) { const e = new Error(message); e.code = code; throw e; }
export function memoryBoardStore() { let s = null; return { load: () => s, save: (v) => { s = v; } }; }
export function localBoardStore(key = 'truth-freight-board-v1') {
  const ls = typeof localStorage !== 'undefined' ? localStorage : null;
  if (!ls) return memoryBoardStore();
  return { load: () => { try { const r = ls.getItem(key); return r ? JSON.parse(r) : null; } catch { return null; } }, save: (v) => { try { ls.setItem(key, JSON.stringify(v)); } catch { /* stays in memory */ } } };
}

export class FreightBoard {
  constructor({ store = null, now = null, seed = 20261228 } = {}) {
    this.store = store || localBoardStore();
    this.now = now || (() => Date.now());
    this.rng = seededRandom(seed);
    this.state = this.store.load() || { seq: 0, loads: [] };
  }
  _save() { this.store.save(this.state); }
  _post({ from, to, config, cargo, source, emergency = false, windowMin = 480 }) {
    const route = routeBetween(from, to);
    if (!route) fail('NO_ROUTE', `no Truth route ${from} -> ${to}`);
    const at = this.now();
    const load = {
      id: 'ld_' + String(++this.state.seq).padStart(4, '0'),
      from, to, routeId: route.id, highway: route.highway, config, cargo, source,
      emergency, postedAtMs: at, windowMin, status: 'open', takenBy: null, payLocked: null,
      payBase: payoutFor(route.id, config, { emergency }),
    };
    this.state.loads.push(load); this._save();
    return load;
  }
  /** Post a baseline inter-hub load. */
  postBaseline() {
    const from = HUB_ORDER[Math.floor(this.rng() * HUB_ORDER.length)];
    const others = HUB_ORDER.filter((h) => h !== from);
    const to = others[Math.floor(this.rng() * others.length)];
    const config = ['single', 'single', 'double', 'triple'][Math.floor(this.rng() * 4)];
    return this._post({ from, to, config, cargo: CARGO_BASELINE[Math.floor(this.rng() * CARGO_BASELINE.length)], source: 'baseline', windowMin: 480 });
  }
  /**
   * Post a load from the city's own life. event: {kind, hub} with
   * kind one of CITY_LIFE's keys; destination is a deterministic
   * other hub. Storm loads are emergency: 90-minute window, 1.5x.
   */
  postCityLife(event) {
    const spec = CITY_LIFE[event?.kind];
    if (!spec) fail('NO_EVENT', 'no city-life load kind: ' + (event && event.kind));
    if (!HUBS[event.hub]) fail('NO_HUB', 'no hub: ' + event.hub);
    const others = HUB_ORDER.filter((h) => h !== event.hub);
    const to = others[Math.floor(this.rng() * others.length)];
    return this._post({ from: event.hub, to, config: event.kind === 'storm' ? 'single' : 'double', cargo: spec.cargo, source: spec.source, emergency: !!spec.emergency, windowMin: spec.emergency ? 90 : 360 });
  }
  /** Current pay for a load: base aged by elapsed/window, capped. */
  payNow(load, atMs = this.now()) {
    const elapsed = Math.max(0, (atMs - load.postedAtMs) / 60000);
    const age = Math.min(1, elapsed / load.windowMin);
    const mult = 1 + (AGE_CAP - 1) * Math.max(0, age - 0.5) * 2;
    return Math.round(load.payBase * Math.min(AGE_CAP, mult));
  }
  isPastWindow(load, atMs = this.now()) { return (atMs - load.postedAtMs) / 60000 > load.windowMin; }
  openLoads(atMs = this.now()) {
    return this.state.loads.filter((l) => l.status === 'open').map((l) => ({ ...l, payNow: this.payNow(l, atMs), pastWindow: this.isPastWindow(l, atMs) }));
  }
  /**
   * Board tick: keep the book stocked (~8 open), and roll
   * cancellation on past-window loads (10% per tick, called hourly
   * by the world layer). Returns what changed.
   */
  tick() {
    const events = [];
    for (const l of this.state.loads) {
      if (l.status === 'open' && this.isPastWindow(l) && this.rng() < 0.10) { l.status = 'cancelled'; events.push({ type: 'cancelled', id: l.id }); }
    }
    let open = this.state.loads.filter((l) => l.status === 'open').length;
    while (open < 8) { const l = this.postBaseline(); events.push({ type: 'posted', id: l.id }); open++; }
    this._save();
    return events;
  }
  /** Take a load. canHaul(config) enforces endorsements (truth-career). */
  accept(loadId, { by = 'player', canHaul = null } = {}) {
    const l = this.state.loads.find((x) => x.id === loadId);
    if (!l) fail('NO_LOAD', 'no load ' + loadId);
    if (l.status !== 'open') fail('NOT_OPEN', 'load ' + loadId + ' is ' + l.status);
    if (canHaul) { const gate = canHaul(l.config); if (!gate.ok) fail('ENDORSEMENT', gate.reason); }
    l.status = 'taken'; l.takenBy = by; l.payLocked = this.payNow(l);
    this._save();
    return { ...l };
  }
  /** Complete a taken load: pays the locked rate. */
  complete(loadId) {
    const l = this.state.loads.find((x) => x.id === loadId);
    if (!l) fail('NO_LOAD', 'no load ' + loadId);
    if (l.status !== 'taken') fail('NOT_TAKEN', 'load ' + loadId + ' is ' + l.status);
    l.status = 'delivered'; l.deliveredAtMs = this.now();
    this._save();
    return Object.freeze({ load: { ...l }, payout: l.payLocked });
  }
  release(loadId) {
    const l = this.state.loads.find((x) => x.id === loadId);
    if (!l || l.status !== 'taken') return null;
    l.status = 'open'; l.takenBy = null; l.payLocked = null; this._save();
    return { ...l };
  }
}
