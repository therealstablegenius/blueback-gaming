/**
 * Truth Ave × I-70 — the transportation layer.
 * Every Truth Ave city has a gateway exit on I-70. Leave a city from the pause menu and you
 * are on the interstate at that city's exit, in the same car or bike, carrying your health
 * (as damage) and whether the police were after you. Take the destination city's exit and you
 * roll into that city's Truth Ave in the same ride.
 *
 * The hand-off lives in sessionStorage (this tab only, cleared on arrival), so nothing is sent
 * anywhere and a stale trip can't follow you into another session. No DOM, no Three.js: both
 * the I-70 page and every Truth Ave city import this.
 */
import { aeroModel } from './aero-models.js';
export const GATEWAYS = Object.freeze({
  kc: { name: 'Kansas City', exit: '4B', mile: 4.42, url: '/truth-ave', note: '18th St · downtown' },
  como: { name: 'Columbia', exit: '126', mile: 126.55, url: '/columbia', note: 'Providence Rd · downtown' },
  jc: { name: 'Jefferson City', exit: '128A', mile: 128.89, url: '/jefferson-city', note: 'US 63 South, then the river', spur: 'US 63 S' },
  stl: { name: 'St. Louis', exit: '249B', mile: 249.34, url: '/st-louis', note: 'downtown · the Arch' },
});
export const CITY_ORDER = ['kc', 'como', 'jc', 'stl'];
/** Each city's own game: Truth Ave is Kansas City's alone. */
export const CITY_GAME = Object.freeze({ kc: 'Truth Ave', stl: 'The River Ledger', como: 'The Ash Ledger', jc: 'The Walls Ledger' });
const KEY = 'bb-trip', MAX_AGE_MS = 3 * 60 * 60 * 1000;

const store = () => { try { return window.sessionStorage; } catch { return null; } };
const clampHp = (n) => Math.max(1, Math.min(100, Math.round(Number(n) || 100)));
const clean = (o) => ({ ...(aeroModel(o.model) ? { model: o.model } : {}), veh: aeroModel(o.model)?.family || (o.veh === 'bike' ? 'bike' : 'car'), color: Number.isFinite(o.color) ? o.color : 0xf5b942, hp: clampHp(o.hp), heat: Math.max(0, Math.min(5, Math.round(Number(o.heat) || 0))) });

/** Miles of interstate between two cities' gateway exits. */
export function tripMiles(from, to) { return Math.abs(GATEWAYS[to].mile - GATEWAYS[from].mile); }
/** +1 = eastbound (toward St. Louis), -1 = westbound. */
export function tripDir(from, to) { return GATEWAYS[to].mile >= GATEWAYS[from].mile ? 1 : -1; }

/** Write the hand-off record. Returns it (tests read it back). */
export function writeTrip(rec) {
  const r = { v: 1, t: Date.now(), ...rec };
  const s = store(); if (s) try { s.setItem(KEY, JSON.stringify(r)); } catch { /* storage full or blocked */ }
  return r;
}
function readTrip() {
  const s = store(); if (!s) return null;
  try { const r = JSON.parse(s.getItem(KEY) || 'null'); if (!r || r.v !== 1 || Date.now() - r.t > MAX_AGE_MS) return null; return r; } catch { return null; }
}
function clearTrip() { const s = store(); if (s) try { s.removeItem(KEY); } catch { /* */ } }

/** Truth Ave → I-70: get on the highway at this city's gateway, headed for `to`. */
export function leaveCity(from, to, ride = {}, go = (u) => location.assign(u)) {
  if (!GATEWAYS[from] || !GATEWAYS[to] || from === to) return null;
  const r = writeTrip({ kind: 'depart', from, to, ...clean(ride) });
  go(`/i70?trip=${from}-${to}`);
  return r;
}
/** I-70 reads the trip it was sent (or null for a normal run). */
export function pendingDeparture(search = location.search) {
  const m = /[?&]trip=([a-z]+)-([a-z]+)/.exec(search || ''); if (!m) return null;
  const r = readTrip();
  if (r && r.kind === 'depart' && r.from === m[1] && r.to === m[2]) return r;
  // a shared or bookmarked /i70?trip= link still works: default ride, full health
  return GATEWAYS[m[1]] && GATEWAYS[m[2]] && m[1] !== m[2] ? { kind: 'depart', from: m[1], to: m[2], ...clean({}) } : null;
}
/** I-70 → Truth Ave: take `city`'s exit into that city, in the same ride. */
export function arriveCity(city, ride = {}, go = (u) => location.assign(u)) {
  if (!GATEWAYS[city]) return null;
  const r = writeTrip({ kind: 'arrive', to: city, via: GATEWAYS[city].exit, ...clean(ride) });
  go(GATEWAYS[city].url);
  return r;
}
/** Truth Ave reads (and consumes) an arrival meant for this city. */
export function takeArrival(city) {
  const r = readTrip();
  if (!r || r.kind !== 'arrive' || r.to !== city) return null;
  clearTrip(); return r;
}
