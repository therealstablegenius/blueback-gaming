// CHAMBER ECONOMY — in-game monetization for the simulator experiences.
// Play credits only, everywhere, labelled as such. A session has a seat
// price from the machine registry (DRAFT — Howard adjusts); settling a
// session splits it exactly: the citizen operator who hosted earns the
// operator share into the citizen economy, the Chamber takes its house
// cut, the venue fund takes the rest, and the split is written into the
// session record the report card shows. Standing gates premium sessions.
// The real-money rail is NOT here: kc3d-tickets' sales gate (Howard
// pricing approval + Stripe test/refund path) is untouched, and no
// real-money field exists in this module.
import { machineById, EXPERIENCE_PRICES, EXPERIENCE_UNLOCKS, GRADE_PRICE } from './chamber-machines.js';

export const SPLIT = Object.freeze({ operator: 0.70, chamber: 0.20, venue: 0.10 }); // DRAFT — mirrors the dump program's session split shape
export const ECONOMY_SCHEMA = 'blueback-chamber-economy-1';

/** Exact integer split of a play-credit price: shares sum to the price,
 *  remainders dealt one credit at a time in operator → chamber → venue
 *  order (largest-remainder by fractional part, ties in that order). */
export function splitPrice(price) {
  const raw = [SPLIT.operator * price, SPLIT.chamber * price, SPLIT.venue * price];
  const base = raw.map(Math.floor);
  let rest = price - base.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - base[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; rest > 0; k++, rest--) base[order[k % 3][1]]++;
  return { operator: base[0], chamber: base[1], venue: base[2] };
}

export class CreditLedger {
  constructor() { this.balances = new Map(); this.earnings = new Map(); this.sessions = []; }
  balance(id) { return this.balances.get(id) || 0; }
  fund(id, credits) { this.balances.set(id, this.balance(id) + credits); return this.balance(id); }
  earnedBy(id) { return this.earnings.get(id) || { credits: 0, sessions: 0 }; }
  /**
   * Settle one session. opts: { guest, operator, machineId | experienceId,
   * standing (the guest's standing number in the host district),
   * standingBook (optional live standing journal with .apply) }.
   * Refusals are clean and total: nothing moves on a refused session.
   */
  settle({ guest, operator, machineId = null, experienceId = null, standing = 0, standingBook = null } = {}) {
    let price, label, unlock = { standing: 0 }, venueAccount = 'venue:house';
    if (machineId) {
      const m = machineById(machineId);
      if (!m) return { ok: false, reason: 'unknown-machine', note: 'No such machine in the registry.' };
      price = m.priceCredits; label = m.name; unlock = m.unlock || unlock; venueAccount = 'venue:' + m.home.system;
    } else if (experienceId) {
      price = EXPERIENCE_PRICES[experienceId];
      if (price === undefined) return { ok: false, reason: 'unknown-experience', note: 'No such experience in the Chamber catalog.' };
      label = experienceId; unlock = EXPERIENCE_UNLOCKS[experienceId] || unlock; venueAccount = 'venue:chamber-experiences';
    } else return { ok: false, reason: 'no-session', note: 'A session names a machine or an experience.' };
    if (standing < (unlock.standing || 0)) return { ok: false, reason: 'standing', note: `This session opens at standing ${unlock.standing}; the guest stands at ${standing}. ${unlock.note || ''}`.trim(), price };
    if (this.balance(guest) < price) return { ok: false, reason: 'funds', note: `The seat is ${price} play credits; the guest carries ${this.balance(guest)}.`, price };
    const split = splitPrice(price);
    this.balances.set(guest, this.balance(guest) - price);
    this.balances.set(operator, this.balance(operator) + split.operator);
    this.balances.set('chamber', this.balance('chamber') + split.chamber);
    this.balances.set(venueAccount, this.balance(venueAccount) + split.venue);
    const e = this.earnedBy(operator);
    this.earnings.set(operator, { credits: e.credits + split.operator, sessions: e.sessions + 1 });
    // the citizen economy breathes both ways: hosting work is standing work
    let standingEntry = null;
    if (standingBook && typeof standingBook.apply === 'function' && machineId) {
      const m = machineById(machineId);
      standingEntry = standingBook.apply({ district: m.home.district, delta: 1, source: 'chamber-session', reason: `${operator} hosted ${m.name} — a paid session in ${m.home.place}.` });
    }
    const record = {
      schema: ECONOMY_SCHEMA, kind: 'chamber-session', currency: 'play credits',
      session: label, guest, operator, price, split,
      guestSees: `You paid ${price} play credits for ${label}.`,
      operatorSees: `You earned ${split.operator} play credits hosting ${label} (Chamber ${split.chamber}, venue ${split.venue}).`,
      standingEntry: standingEntry ? { district: standingEntry.district, delta: standingEntry.delta } : null,
    };
    this.sessions.push(record);
    return { ok: true, record };
  }
}

/** DRAFT pricing table for Howard's adjustment: grade base + every
 *  machine and experience seat price in the line. */
export function pricingTable() {
  const rows = [{ id: 'grade-base', label: 'Seat price by sim grade (DRAFT)', prices: { ...GRADE_PRICE } }];
  return rows;
}
