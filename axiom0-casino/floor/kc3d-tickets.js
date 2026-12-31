// KC3D TICKETS — the Afrosphere Chamber of Commerce box office, with the
// till locked. The Chamber is the seller and host of record for every
// experience in the catalog (kc3d-tickets-catalog.js STOREFRONT); this
// module is its box office machinery.
//
// What is LIVE in this module (no money anywhere near it):
//   • the session calendar — the slots each experience can honestly run;
//   • the hold book — host-issued hold codes (invitations, comps, press,
//     neighbours) that book a seat without a purchase, the way a box
//     office has always held seats at the door;
//   • the waitlist — a guest leaves a display name and the experience
//     they want. That is all anyone can leave: records are allowlisted,
//     and a record carrying an email, a phone number or anything
//     payment-shaped is refused, not stored.
//
// What is NOT live: selling. SALES_ENABLED is a constant false, and
// purchase() throws GATE_CLOSED naming the gates still shut, in the
// pattern of src/conversion/gates.js — the lock is in the code, not in
// a policy page:
//   • HOWARD_PRICING_APPROVAL — no experience has a price until Howard
//     sets one, per experience, on the record.
//   • STRIPE_TEST_AND_REFUND_PATH — no charge may exist before a Stripe
//     test-mode run and a working refund path have both been proven.
// Until both open, there is deliberately no real-sale code path at all —
// not disabled, not stubbed: absent. Play credits inside the games are
// untouched by this module; tickets are real-world products and they
// stay behind this gate.
import { TICKET_CATALOG, catalogEntry } from './kc3d-tickets-catalog.js';

export const SALES_ENABLED = false;
export const TICKET_GATES = Object.freeze(['HOWARD_PRICING_APPROVAL', 'STRIPE_TEST_AND_REFUND_PATH']);

export class GateClosedError extends Error {
  constructor(reason, attempted) {
    super(`GATE_CLOSED: ${reason}. Sale refused. Missing gates: ${TICKET_GATES.join(', ')}.`);
    this.name = 'GateClosedError';
    this.code = 'GATE_CLOSED';
    this.missingGates = [...TICKET_GATES];
    this.attempted = attempted;
  }
}

/** The one door every sale must walk through. It is shut. */
export function assertSalesOpen(attempted = 'purchase') {
  if (!SALES_ENABLED) throw new GateClosedError('ticket sales are not open', attempted);
}

/** Attempting to buy a ticket today ends here, naming what is missing. */
export function purchase(request) {
  assertSalesOpen('purchase');
  throw new GateClosedError('no sale path exists in this build', 'purchase'); // unreachable while the gate holds
}

// ── Guest identity: a display name the guest chooses, and nothing else ──
const RECORD_KEYS = Object.freeze(['guestName', 'experienceId', 'slotId', 'code']);
export function assertGuestRecord(rec) {
  if (!rec || typeof rec !== 'object') throw Error('A guest record is required');
  for (const k of Object.keys(rec)) if (!RECORD_KEYS.includes(k)) throw Error(`Unexpected field in guest record: ${k} — a display name is all a guest leaves here`);
  return rec;
}
export function assertDisplayName(name) {
  if (typeof name !== 'string') throw Error('A display name is required');
  const n = name.trim();
  if (n.length < 1 || n.length > 24) throw Error('Display name must be 1–24 characters');
  if (/@/.test(n)) throw Error('That looks like an email address — a display name is all a guest leaves here');
  if (/\d{5,}/.test(n.replace(/[\s-]/g, ''))) throw Error('That looks like a number worth protecting — a display name is all a guest leaves here');
  return n;
}

// Small deterministic hash for local code storage. PRODUCTION NOTE: hold
// and pairing codes are issued and hashed server-side by the pairing
// stack (src/machine.ts stores sha256 hashes only); this local book
// mirrors that flow so the mechanics run and test in source today. The
// hash here is a stand-in, and the book says so rather than dressing up.
export const localHash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L — codes are read aloud
export const makeCode = (rng, len = 6) => Array.from({ length: len }, () => CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)]).join('');

/**
 * The session calendar: the slots each experience can run in a day.
 * Windows are the house's honest hours for hosted sessions — a cadence
 * Howard sets (see the brief); these defaults are the shape, not a
 * promise. Slots are data: id, start (minutes from midnight CT), and
 * the experience's own duration and capacity from the catalog.
 */
export const SESSION_WINDOWS = Object.freeze({
  'ride-along': Object.freeze([10 * 60, 13 * 60, 16 * 60]),
  'remote-drive': Object.freeze([11 * 60, 14 * 60, 17 * 60, 19 * 60]),
  'chair-guest': Object.freeze([10 * 60, 12 * 60, 15 * 60, 17 * 60]),
  'guided-tour': Object.freeze([9 * 60, 12 * 60, 15 * 60, 18 * 60]),
});
export class SessionCalendar {
  constructor(catalog = TICKET_CATALOG) { this.catalog = catalog; }
  slots(experienceId, day) {
    const e = catalogEntry(experienceId); if (!e) throw Error('Unknown experience: ' + experienceId);
    const starts = SESSION_WINDOWS[e.format] || SESSION_WINDOWS['ride-along'];
    return starts.map((start, i) => ({
      id: `${experienceId}@${day}#${i}`,
      experienceId, day, startMin: start, durationMin: e.durationMin, capacity: e.capacity,
    }));
  }
  slot(experienceId, slotId) {
    const day = (String(slotId).match(/@([^#]+)#/) || [])[1];
    if (!day) throw Error('Malformed slot id: ' + slotId);
    return this.slots(experienceId, day).find((s) => s.id === slotId) || null;
  }
}

/**
 * The hold book. A hold is a seat kept at the door by the house — issued
 * by a host, single-use, good for seven days — and it books a seat with
 * no purchase anywhere in the flow. Codes are stored hashed only.
 */
export class HoldBook {
  constructor({ rng = Math.random, now = () => Date.now() } = {}) {
    this.rng = rng; this.now = now; this.holds = new Map(); // hash -> {experienceId, expires, used}
  }
  issue(experienceId, { by = 'host' } = {}) {
    if (!catalogEntry(experienceId)) throw Error('Unknown experience: ' + experienceId);
    const code = makeCode(this.rng);
    this.holds.set(localHash(code), { experienceId, by: String(by).slice(0, 24), expires: this.now() + 7 * 86400000, used: false });
    return code;
  }
  redeem(code) {
    const h = this.holds.get(localHash(String(code || '').trim().toUpperCase()));
    if (!h) throw Error('Hold code not recognised');
    if (h.used) throw Error('Hold code already used');
    if (this.now() > h.expires) throw Error('Hold code expired');
    h.used = true;
    return { ...h };
  }
  get size() { return this.holds.size; }
}

/** The box office: calendar + holds + bookings + waitlist, one ledger. */
export class BoxOffice {
  constructor({ rng = Math.random, now = () => Date.now(), catalog = TICKET_CATALOG } = {}) {
    this.calendar = new SessionCalendar(catalog);
    this.holds = new HoldBook({ rng, now });
    this.bookings = [];   // append-only; corrections are new records
    this.waitlist = [];   // append-only
    this.seq = 0;
  }
  /**
   * Book a seat with a hold code — the invited path. There is no other
   * path: without a hold, a guest joins the waitlist, and a purchase
   * attempt hits the gate.
   */
  book(rec) {
    assertGuestRecord(rec);
    const guestName = assertDisplayName(rec.guestName);
    const slot = this.calendar.slot(rec.experienceId, rec.slotId);
    if (!slot) throw Error('Unknown slot: ' + rec.slotId);
    const taken = this.bookings.filter((b) => b.slotId === slot.id && b.state === 'booked').length;
    if (taken >= slot.capacity) throw Error('That session is full');
    const hold = this.holds.redeem(rec.code); // throws on unknown/used/expired
    if (hold.experienceId !== rec.experienceId) throw Error('That hold is for a different experience');
    const booking = { id: 'bk-' + (++this.seq), experienceId: rec.experienceId, slotId: slot.id, guestName, state: 'booked', via: 'hold' };
    this.bookings.push(booking);
    return booking;
  }
  cancel(bookingId, reason = '') {
    const b = this.bookings.find((x) => x.id === bookingId);
    if (!b) throw Error('Unknown booking: ' + bookingId);
    const rec = { ...b, state: 'cancelled', reason: String(reason).slice(0, 120) };
    this.bookings.push(rec);
    return rec;
  }
  /** Join the waitlist: a display name and an experience. Nothing else is taken. */
  joinWaitlist(rec) {
    assertGuestRecord(rec);
    const guestName = assertDisplayName(rec.guestName);
    if (!catalogEntry(rec.experienceId)) throw Error('Unknown experience: ' + rec.experienceId);
    const entry = { guestName, experienceId: rec.experienceId, position: this.waitlist.filter((w) => w.experienceId === rec.experienceId).length + 1 };
    this.waitlist.push(entry);
    return entry;
  }
  /** Buy a ticket. The gate answers. */
  buy(rec) { assertGuestRecord(rec); return purchase(rec); }
  export() { return JSON.stringify({ bookings: this.bookings, waitlist: this.waitlist }, null, 2); }
}
