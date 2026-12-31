// Truth Logistics — personal rigs [BUILD-COMPLETED, 2026-12-28,
// from Howard's approved upgrade (5) and tweak (5)].
//
// The trucking counterpart of the Flight School's personal aircraft:
// a player can own a tractor, kept at a home depot, with its own
// memory (truth-trucks-memory.js — hours, squawks, wear), flyable —
// drivable — by its owner for practice and contracted hauls once
// endorsed (truth-career.js gates the configurations).
//
// LEASE-BACK (Howard's tweak): while the owner is offline in-world,
// the rig can be leased back to the company. It runs ambient
// freight-board loads out of its home hub, earns play credits at the
// board's STANDARD rate — payoutFor(), no special multiplier — and
// its hours and squawks honestly accumulate. It returns with its
// board (boardLog) updated: what it hauled, what it earned, what the
// shop found. Settlement is deterministic (seeded by rig + lease
// start), so the same lease settles the same way twice.
//
// PLAY CREDITS ONLY. No real-money path exists in this module.
// Purchase prices below are [BUILD-COMPLETED] placeholders in play
// credits, flagged for Howard's pricing pass — the same treatment as
// the Flight School's desk figures; they are not approved prices.

import { HUBS, routesFrom } from './truth-logistics-data.js';
import { payoutFor } from './truth-freight-board.js';
import { newUnitMemory, accrue, rollSquawks } from './truth-trucks-memory.js';
import { seededRandom } from '../simkit-replay.js';

export const RIG_CATALOG = Object.freeze([
  Object.freeze({ id: 'daycab', label: 'Day Cab Tractor', price: 4500, note: 'play credits — placeholder price for Howard’s pricing pass' }),
  Object.freeze({ id: 'sleeper', label: 'Sleeper Tractor', price: 7200, note: 'play credits — placeholder price for Howard’s pricing pass' }),
]);
export const PERSONAL_RIG_SCHEMA = 'truth-personal-rigs-1';

function fail(code, message) { const e = new Error(message); e.code = code; throw e; }
export function memoryRigStore() { let s = null; return { load: () => s, save: (v) => { s = v; } }; }
export function localRigStore(key = 'truth-personal-rigs-v1') {
  const ls = typeof localStorage !== 'undefined' ? localStorage : null;
  if (!ls) return memoryRigStore();
  return { load: () => { try { const r = ls.getItem(key); return r ? JSON.parse(r) : null; } catch { return null; } }, save: (v) => { try { ls.setItem(key, JSON.stringify(v)); } catch { /* stays in memory */ } } };
}

export class PersonalRigs {
  constructor({ store = null, now = null } = {}) {
    this.store = store || localRigStore();
    this.now = now || (() => Date.now());
    this.state = this.store.load() || { schema: PERSONAL_RIG_SCHEMA, seq: 0, rigs: [] };
  }
  _save() { this.store.save(this.state); }
  rigsOf(ownerId) { return this.state.rigs.filter((r) => r.ownerId === ownerId).map((r) => ({ ...r, memory: { ...r.memory, squawks: [...r.memory.squawks] } })); }
  _rig(rigId) { const r = this.state.rigs.find((x) => x.id === rigId); if (!r) fail('NO_RIG', 'no personal rig ' + rigId); return r; }

  /** Buy a tractor. Money moves through the caller's purse check:
   *  creditsAvailable is the owner's play-credit balance; the caller
   *  debits the returned cost. */
  buyRig({ ownerId, modelId, homeHub, creditsAvailable }) {
    const model = RIG_CATALOG.find((m) => m.id === modelId);
    if (!model) fail('NO_MODEL', 'no tractor model ' + modelId);
    if (!HUBS[homeHub]) fail('NO_HUB', 'no hub ' + homeHub);
    if (creditsAvailable < model.price) fail('INSUFFICIENT_CREDITS', `${model.label} costs ${model.price} play credits; balance is ${creditsAvailable}`);
    const id = 'PR-' + String(++this.state.seq).padStart(3, '0');
    const rig = { id, ownerId, model: model.id, label: model.label, homeHub, status: 'parked', memory: newUnitMemory(id), lease: null, boardLog: [{ at: this.now(), line: `Bought at ${HUBS[homeHub].role} — ${model.price} play credits.` }] };
    this.state.rigs.push(rig); this._save();
    return { rig: { ...rig }, cost: model.price };
  }

  /** Lease the rig back to the company for a set number of hours. */
  leaseOut(rigId, hours) {
    const rig = this._rig(rigId);
    if (rig.status !== 'parked') fail('NOT_PARKED', 'rig ' + rigId + ' is ' + rig.status);
    if (!Number.isFinite(hours) || hours < 1 || hours > 24 * 14) fail('BAD_LEASE', 'lease must be 1 hour to 14 days');
    rig.status = 'leased';
    rig.lease = { startMs: this.now(), hours, settled: false };
    rig.boardLog.push({ at: this.now(), line: `Leased back to Truth Logistics for ${hours} h — runs the board at the standard rate.` });
    this._save();
    return { ...rig };
  }

  /**
   * Settle a lease whose time has run (or settle early at the
   * elapsed hours). Deterministic: the same rig + lease start
   * settles identically. Earnings at the standard board rate for
   * single-trailer freight out of the home hub; hours, miles and
   * squawks accrue on the rig's own memory.
   */
  settleLease(rigId) {
    const rig = this._rig(rigId);
    if (rig.status !== 'leased' || !rig.lease) fail('NOT_LEASED', 'rig ' + rigId + ' is not leased');
    const elapsedH = Math.min(rig.lease.hours, Math.max(0, (this.now() - rig.lease.startMs) / 3600000));
    const rng = seededRandom(([...rig.id].reduce((a, c) => a + c.charCodeAt(0), 0) * 7919 + Math.floor(rig.lease.startMs / 3600000)) >>> 0);
    const routes = routesFrom(rig.homeHub);
    let t = 0, earnings = 0, loads = 0;
    const lines = [];
    while (routes.length) {
      const route = routes[Math.floor(rng() * routes.length)];
      const legH = route.lengthMi / 55 + 1.5; // drive + dock dwell
      if (t + legH > elapsedH) break;
      t += legH; loads++;
      const pay = payoutFor(route.id, 'single');
      earnings += pay;
      accrue(rig.memory, route.lengthMi);
      const added = rollSquawks(rig.memory, rng);
      lines.push(`${route.from.toUpperCase()} -> ${route.to.toUpperCase()} · ${route.highway} · ${pay} cr${added.length ? ' · shop note: ' + added.map((s) => s.text).join('; ') : ''}`);
      // backhaul half the time, else the clock runs out at the far hub
      if (rng() < 0.5) { t += legH; loads++; earnings += pay; accrue(rig.memory, route.lengthMi); lines.push(`${route.to.toUpperCase()} -> ${route.from.toUpperCase()} · ${route.highway} · ${pay} cr (backhaul)`); }
      if (t >= elapsedH) break;
    }
    for (const line of lines) rig.boardLog.push({ at: this.now(), line });
    rig.boardLog.push({ at: this.now(), line: `Lease settled: ${loads} loads, ${earnings} play credits at the standard rate. Rig returned to ${HUBS[rig.homeHub].role}.` });
    rig.status = 'parked'; rig.lease = null;
    this._save();
    return Object.freeze({ rigId, loadsRun: loads, earnings, hoursRun: t, lines: Object.freeze(lines) });
  }
}
