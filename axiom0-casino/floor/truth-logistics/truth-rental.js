// TRUTH LOGISTICS — RENT A TRUCK (Howard, 2026-12-27 ~6:37 PM CT:
// "Rent a truck takes you to truck company").
//
// The trucking counterpart of Howard Rice Aerospace's plane
// rental, with the same discipline where it honestly fits:
//
//   - PLAY CREDITS ONLY. Rates below are play credits per hour
//     against a local profile ledger (house convention: 1,000 to
//     start). No real-money, card, or payment code path exists in
//     this module — none.
//   - AVAILABILITY IS THE FLEET'S REAL STATE. A rental comes out
//     of the hub's STAGED fleet — units the fleet sim (truth-fleet.js)
//     is holding AT_HUB at that hub, in the configuration asked
//     for. Nothing is rented from thin air: when a hub has no
//     staged unit of a configuration, the rental refuses and says
//     so. The rented unit is out of the staged pool until it is
//     returned; returns restore it.
//   - CONFIGURATIONS AS THE FLEET HAS THEM: single / double /
//     triple, the roster's own mix, per hub.
//   - FREEDOM OF MOVEMENT (Howard, 2026-12-27 ~6:38 PM CT): cars
//     and trucks — rented trucks included — can drive ALL roads
//     and highways of the living map. This module puts no road
//     class restriction on a rental; driveability of the full
//     network is a map-layer property, verified at the joint
//     deploy (see INTEGRATION.md), not something a rental record
//     can grant or withhold.
//   - THE FLOW: select rent-a-truck \u2192 the game takes you to the
//     truck company (the hub you selected) \u2192 the rental is
//     completed at the hub and the truck is yours to drive.
//     planTruckRental() is the pure travel/hand-off resolver: the
//     travel target is the hub's own anchor from
//     truth-logistics-data.js, travelled with the host's go()
//     idiom at host wiring time (see
//     companies-menu-build/host/kc-3d-menu-wiring.md \u00a75).
//
// Storage mirrors the aerospace desk: an injectable store with an
// in-memory default and a localStorage-backed adapter; the rentals
// themselves live on the player's local profile. No server.

import { COMPANY, HUBS, HUB_ORDER, CONFIGS, CONFIG_ORDER } from './truth-logistics-data.js';
import { STATE } from './truth-fleet.js';

export const TRUCK_RENTAL_SCHEMA = 'blueback-truth-rental-1';
export const PLAY_CREDITS = 'play credits';
export const STARTING_PLAY_CREDITS = 1000; // house convention, same as the aerospace desk
/** Play-credit rental rates per hour, by configuration. */
export const TRUCK_RENTAL_RATES = Object.freeze({ single: 90, double: 130, triple: 170 });
export const TRUCK_RENTAL_MIN_HOURS = 1;
export const TRUCK_RENTAL_MAX_HOURS = 24;

function fail(code, message) { const e = new Error(message); e.code = code; throw e; }
const hubOf = (hubId) => {
  const h = HUBS[hubId];
  if (!h) fail('NO_HUB', 'no Truth Logistics hub: ' + hubId);
  return h;
};

/** In-memory store (tests, headless). */
export function memoryStore() {
  let state = null;
  return { load: () => state, save: (s) => { state = s; } };
}
/** Browser floor store: the player's profile in localStorage. */
export function localProfileStore(key = 'truth-rental-v1') {
  const ls = typeof localStorage !== 'undefined' ? localStorage : null;
  if (!ls) return memoryStore();
  return {
    load: () => { try { const raw = ls.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; } },
    save: (s) => { try { ls.setItem(key, JSON.stringify(s)); } catch { /* profile stays in memory */ } },
  };
}

/**
 * What a hub can actually rent right now, read off a LIVE fleet
 * sim's state: units AT_HUB at that hub, by configuration, minus
 * this service's active rentals. Pure read of the sim — the fleet
 * sim stays the single source of truth for where trucks are.
 */
export function stagedAtHub(sim, hubId, rentedUnits = new Set()) {
  hubOf(hubId);
  const hi = HUB_ORDER.indexOf(hubId);
  const byConfig = {};
  for (const c of CONFIG_ORDER) byConfig[c] = { staged: 0, units: [] };
  for (let i = 0; i < sim.roster.length; i++) {
    if (sim.state[i] !== STATE.AT_HUB || sim.hub[i] !== hi) continue;
    const u = sim.roster[i];
    if (rentedUnits.has(u.unit)) continue;
    const cfg = CONFIG_ORDER[sim.cfg[i]];
    byConfig[cfg].staged++;
    byConfig[cfg].units.push(u.unit);
  }
  return byConfig;
}

export class TruthRentalService {
  /**
   * @param {object} o
   * @param {object} o.sim  a live fleet sim from truth-fleet.js createFleet()
   * @param {{load:Function, save:Function}} [o.store] profile store
   * @param {Function} [o.now] clock, ms epoch — injected for tests
   * @param {number} [o.startingCredits] play credits a new profile starts with
   */
  constructor({ sim, store = null, now = null, startingCredits = STARTING_PLAY_CREDITS } = {}) {
    if (!sim || !sim.roster || !sim.state) fail('NO_FLEET', 'TruthRentalService needs a fleet sim from createFleet()');
    this.sim = sim;
    this.store = store || localProfileStore();
    this.now = now || (() => Date.now());
    this.startingCredits = startingCredits;
    this.state = this.store.load() || { schema: TRUCK_RENTAL_SCHEMA, seq: 0, players: {} };
  }
  _save() { this.store.save(this.state); }
  _profile(playerId) {
    if (!playerId) fail('NO_PLAYER', 'a player id is required');
    let p = this.state.players[playerId];
    if (!p) { p = { credits: this.startingCredits, rentals: [] }; this.state.players[playerId] = p; this._save(); }
    return p;
  }
  profile(playerId) {
    const p = this._profile(playerId);
    return { playerId, credits: p.credits, currency: PLAY_CREDITS, rentals: [...p.rentals] };
  }
  _rentedUnits() {
    const at = this.now();
    const out = new Set();
    for (const p of Object.values(this.state.players))
      for (const r of p.rentals)
        if (r.status === 'rented' && at < r.endMs) out.add(r.unit);
    return out;
  }
  /** Per-hub availability: staged units by configuration, right now. */
  availability(hubId) {
    const h = hubOf(hubId);
    const byConfig = stagedAtHub(this.sim, hubId, this._rentedUnits());
    const configs = {};
    for (const c of CONFIG_ORDER) configs[c] = { label: CONFIGS[c].label, staged: byConfig[c].staged, units: byConfig[c].units, ratePerHour: TRUCK_RENTAL_RATES[c], currency: PLAY_CREDITS };
    return { hub: hubId, name: h.role, city: h.city, configs };
  }
  /** Rent a truck out of a hub's staged fleet. The rented unit is
   *  the truck they drive — see planTruckRental() for the travel
   *  and hand-off. Play credits only. */
  rentTruck({ playerId, hubId, config = null, hours } = {}) {
    const p = this._profile(playerId);
    const h = hubOf(hubId);
    if (!Number.isFinite(hours) || hours < TRUCK_RENTAL_MIN_HOURS || hours > TRUCK_RENTAL_MAX_HOURS)
      fail('BAD_DURATION', `rental duration must be ${TRUCK_RENTAL_MIN_HOURS}\u2013${TRUCK_RENTAL_MAX_HOURS} hours`);
    if (config !== null && !CONFIG_ORDER.includes(config)) fail('NO_CONFIG', 'no such configuration: ' + config);
    const byConfig = stagedAtHub(this.sim, hubId, this._rentedUnits());
    const cfg = config || CONFIG_ORDER.find((c) => byConfig[c].staged > 0);
    if (!cfg || byConfig[cfg].staged <= 0)
      fail('TRUCK_UNAVAILABLE', `no ${config || 'truck'} staged at ${h.role} (${h.city}) right now \u2014 rentals come out of the hub's staged fleet`);
    const unit = byConfig[cfg].units[0];
    const cost = TRUCK_RENTAL_RATES[cfg] * hours;
    if (p.credits < cost) fail('INSUFFICIENT_CREDITS', `renting the ${CONFIGS[cfg].label} costs ${cost} ${PLAY_CREDITS}; balance is ${p.credits} ${PLAY_CREDITS}`);
    p.credits -= cost;
    const start = this.now();
    const rental = {
      id: 'tr_' + String(++this.state.seq).padStart(4, '0'), kind: 'truck-rental', status: 'rented',
      playerId, hub: hubId, city: h.city, unit, config: cfg,
      hours, startMs: start, endMs: start + hours * 3600000,
      cost, currency: PLAY_CREDITS, createdMs: start,
      roads: 'all roads and highways',
    };
    p.rentals.push(rental); this._save();
    return { ...rental, plan: planTruckRental(rental) };
  }
  listRentals(playerId, { activeOnly = false } = {}) {
    const p = this._profile(playerId);
    const at = this.now();
    return p.rentals.filter((r) => !activeOnly || (r.status === 'rented' && at < r.endMs)).map((r) => ({ ...r }));
  }
  returnTruck(playerId, rentalId) {
    const p = this._profile(playerId);
    const r = p.rentals.find((x) => x.id === rentalId);
    if (!r) fail('NO_RENTAL', 'no truck rental ' + rentalId + ' on this profile');
    if (r.status !== 'rented') fail('NOT_ACTIVE', 'truck rental ' + rentalId + ' is already ' + r.status);
    r.status = 'returned'; r.returnedMs = this.now();
    this._save();
    return { ...r };
  }
  /** Mark rentals whose time has run out as expired — the unit is
   *  back in the hub's staged pool. Availability already treats
   *  them as back; this settles the record. */
  sweepExpired() {
    const at = this.now(); let n = 0;
    for (const p of Object.values(this.state.players))
      for (const r of p.rentals)
        if (r.status === 'rented' && at >= r.endMs) { r.status = 'expired'; r.expiredMs = at; n++; }
    if (n) this._save();
    return n;
  }
}

/**
 * Howard's truck flow: rent a truck \u2192 takes you to the truck
 * company. Pure plan for the host wiring: travel to the rental's
 * hub \u2014 the anchor is the hub's own record in
 * truth-logistics-data.js \u2014 where the rental is completed and the
 * truck is handed over: unit, configuration, and the all-roads
 * freedom term ride on the hand-off. `rental` is a record from
 * TruthRentalService.rentTruck().
 */
export function planTruckRental(rental) {
  if (!rental || rental.kind !== 'truck-rental') throw new Error('truth rental: planTruckRental needs a truck rental record');
  const h = hubOf(rental.hub);
  return Object.freeze({
    flow: 'rent a truck \u2192 the truck company \u2192 your truck',
    travel: Object.freeze({
      lat: h.lat, lon: h.lon,
      label: COMPANY.name + ' \u2014 ' + h.role + ', ' + h.city,
      hub: rental.hub,
    }),
    handoff: Object.freeze({
      at: COMPANY.name + ' \u2014 ' + h.role,
      unit: rental.unit, config: rental.config, rentalId: rental.id,
      roads: 'all roads and highways',
    }),
  });
}

/** The Companies-menu desk item for this desk (the Truth adapter
 *  carries the same id/label in its actions, so the menu and the
 *  service agree on the one rent-a-truck entry \u2014 no duplicate). */
export const TRUCK_MENU_ITEM = Object.freeze({ id: 'tl-rent-truck', label: 'Rent a Truck', desk: 'rental', action: 'rentTruck', service: 'TruthRentalService' });
