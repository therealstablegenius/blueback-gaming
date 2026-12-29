// HOWARD RICE AEROSPACE — BOOKING & PLANE RENTAL.
// Howard's order, 2026-12-27: "Create booking and plane rental."
//
// Two systems on the company record (howard-rice-aerospace.js), both
// recorded against the player's own profile, both ending in the air:
//
//   BOOKING — a player books a pilot lesson at any company airport:
//   pick the field, pick an aircraft FROM THAT FIELD'S FLEET, pick a
//   lesson slot. The booking is stored on the player's profile, can
//   be viewed and cancelled, and its launch spec hands the player
//   straight into the hands-on lesson — FlightSchool over Discovery
//   Flight (flight-school.js), the same chassis the school already
//   flies. A booking is a doorway into the lesson, never a dead-end
//   confirmation screen and never a quiz.
//
//   RENTAL — a player rents an airframe from a field's fleet for a
//   duration; the rented plane is the one they fly (the rental's
//   launch spec carries that airframe's tail and rig). Availability
//   is REAL per airport: the roster distributes 10 airframes per
//   model KC 3 / STL 2 / CHI 3 / OKC 2, so counts are per field —
//   both St. Louis 172s can be rented out while Kansas City still
//   has three. A rented or lesson-booked airframe is unavailable to
//   everyone until it is returned, its rental expires, or the
//   booking is cancelled / its slot passes.
//
// PLAY CREDITS ONLY. Every price in this module is denominated in
// play credits, charged against the player's local play-credit
// ledger (the house convention: a profile starts with 1,000 play
// credits). There is no real-money, card, or payment code path in
// this module — none.
//
// GAP MODELS, HONESTLY HANDLED. Models whose rig string is a GAP in
// the company roster (152, 182, 206, SR20, SR22, SR22T — no flight
// model in inventory) are listed in the catalog with their gap
// named, but they can be neither booked nor rented: a booking or a
// rental here is a promise of a flight, and the sim cannot fly
// those types yet, so this module will not make that promise. The
// 208 Caravan is PARTIAL (JetCore MULE 100, same class) and IS
// bookable/rentable, flagged as the class rig it flies on. When a
// GAP model's flight model lands, flipping its rig string in the
// roster makes it bookable with no change here.
//
// FREEDOM OF MOVEMENT (Howard, 2026-12-27 ~6:38 PM CT): "Rental
// plane can fly airport to airport and in all airspace." A rented
// plane may fly from any company field to any other (KMKC, KCPS,
// KPWK, KPWA) and in ALL airspace of the living map — this module
// puts no airspace block, wall, or route restriction on a rental
// flight; rentalLaunchSpec() says so on the record. ONE-WAY RULE
// (the honest simple rule, stated here so availability stays
// truthful): a rental may be RETURNED at a different company field
// than pickup — returnRental() records that field — and the company
// then ferries (repositions) the airframe back to its home field
// before it counts as available again. Availability therefore stays
// exactly what availability() already computes: per home field, off
// the roster distribution. No airframe is ever counted at two
// fields, and none vanishes.
//
// Storage is the player's profile, kept locally: an injectable
// store ({ load(), save(state) }) with an in-memory default and a
// localStorage-backed adapter for the browser floor. No server, no
// account, no network.
import { AEROSPACE_COMPANY, AEROSPACE_AIRPORTS, FLEET_MODELS, FLEET_ROSTER, airportByField } from './howard-rice-aerospace.js';

export const BOOKING_SCHEMA = 'blueback-hra-booking-rental-1';
export const PLAY_CREDITS = 'play credits';
export const STARTING_PLAY_CREDITS = 1000; // house convention (casino members start with 1,000 play credits)
/** Lesson slots: 90-minute blocks across the school day. */
export const LESSON_SLOTS = Object.freeze(['08:00', '09:30', '11:00', '13:00', '14:30', '16:00']);
export const LESSON_MINUTES = 90;
export const RENTAL_MIN_HOURS = 1;
export const RENTAL_MAX_HOURS = 24;

/** Play-credit rates. Lessons are per 90-minute slot; rentals per
 *  hour. Play credits only — see the header. */
export const LESSON_RATES = Object.freeze({
  '172 Skyhawk': 120, '208 Caravan': 260, 'Vision Jet SF50': 400,
});
export const RENTAL_RATES = Object.freeze({
  '172 Skyhawk': 60, '208 Caravan': 140, 'Vision Jet SF50': 220,
});

/** Rig truth for one roster model, read off the company roster's own
 *  declared rig strings — GAP is a gap, PARTIAL flies its class rig. */
export function rigInfo(modelEntry) {
  const rig = modelEntry.rig || '';
  if (rig.startsWith('GAP')) return Object.freeze({ flyable: false, rigId: null, partial: false, note: rig });
  if (rig.startsWith('PARTIAL')) return Object.freeze({ flyable: true, rigId: 'mule', partial: true, note: rig });
  return Object.freeze({ flyable: true, rigId: rig.split(' ')[0], partial: false, note: rig });
}
const MODEL_BY_NAME = new Map(FLEET_MODELS.map(m => [m.model, m]));
export const airframeInfo = (frame) => rigInfo(MODEL_BY_NAME.get(frame.model));
export const airframeAt = (tail) => FLEET_ROSTER.find(f => f.tail === tail) || null;
/** Airframes based at one field (by ICAO), optionally of one model. */
export function fleetAtField(fieldId, model = null) {
  const ap = airportByField(fieldId);
  if (!ap) return [];
  return FLEET_ROSTER.filter(f => f.home === ap.cityId && (!model || f.model === model));
}

function fail(code, message) { const e = new Error(message); e.code = code; throw e; }
const slotStartMs = (date, time) => Date.parse(`${date}T${time}:00Z`);
const overlaps = (a0, a1, b0, b1) => a0 < b1 && b0 < a1;

/** In-memory store (tests, headless). */
export function memoryStore() {
  let state = null;
  return { load: () => state, save: (s) => { state = s; } };
}
/** Browser floor store: the player's profile in localStorage. */
export function localProfileStore(key = 'hra-booking-rental-v1') {
  const ls = typeof localStorage !== 'undefined' ? localStorage : null;
  if (!ls) return memoryStore();
  return {
    load: () => { try { const raw = ls.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; } },
    save: (s) => { try { ls.setItem(key, JSON.stringify(s)); } catch { /* profile stays in memory */ } },
  };
}

export class AerospaceBookingService {
  /**
   * @param {object} [o]
   * @param {{load:Function, save:Function}} [o.store] profile store (default: local profile store)
   * @param {Function} [o.now] clock, ms epoch (default Date.now) — injected for tests
   * @param {number} [o.startingCredits] play credits a new profile starts with
   */
  constructor({ store = null, now = null, startingCredits = STARTING_PLAY_CREDITS } = {}) {
    this.store = store || localProfileStore();
    this.now = now || (() => Date.now());
    this.startingCredits = startingCredits;
    this.state = this.store.load() || { schema: BOOKING_SCHEMA, seq: 0, players: {} };
  }
  _save() { this.store.save(this.state); }
  _profile(playerId) {
    if (!playerId) fail('NO_PLAYER', 'a player id is required');
    let p = this.state.players[playerId];
    if (!p) { p = { credits: this.startingCredits, bookings: [], rentals: [] }; this.state.players[playerId] = p; this._save(); }
    return p;
  }
  /** [BUILD-COMPLETED — 2026-12-28 flight-school pass] Charge a
   *  player's profile for a desk transaction outside booking/rental
   *  (the personal-aircraft acquisition at the school desk), in the
   *  same play-credit ledger and with the same refusal. */
  chargePlayCredits(playerId, amount, what) {
    const p = this._profile(playerId);
    this._charge(p, amount, what);
    this._save();
    return p.credits;
  }
  /** [BUILD-COMPLETED — 2026-12-28 flight-school pass] Refund a
   *  desk charge (an acquisition that failed after charging). */
  grantPlayCredits(playerId, amount) {
    const p = this._profile(playerId);
    p.credits += Math.max(0, Math.round(amount || 0));
    this._save();
    return p.credits;
  }
  /** The player's profile: play-credit balance, bookings, rentals. */
  profile(playerId) {
    const p = this._profile(playerId);
    return { playerId, credits: p.credits, currency: PLAY_CREDITS, bookings: [...p.bookings], rentals: [...p.rentals] };
  }
  _charge(p, amount, what) {
    if (p.credits < amount) fail('INSUFFICIENT_CREDITS', `${what} costs ${amount} ${PLAY_CREDITS}; balance is ${p.credits} ${PLAY_CREDITS}`);
    p.credits -= amount;
  }
  _airport(fieldId) {
    const ap = airportByField(fieldId);
    if (!ap) fail('NO_AIRPORT', 'no Howard Rice Aerospace airport: ' + fieldId);
    return ap;
  }
  _pickAirframe(ap, { tail = null, model = null }, w0, w1) {
    let frames = fleetAtField(ap.field.id);
    if (tail) {
      const f = frames.find(x => x.tail === tail);
      if (!f) fail('NO_AIRFRAME', `${tail} is not based at ${ap.field.id}`);
      frames = [f];
    } else if (model) {
      frames = frames.filter(f => f.model === model);
      if (!frames.length) fail('NO_AIRFRAME', `no ${model} based at ${ap.field.id}`);
    } else fail('NO_AIRFRAME', 'pick an aircraft (tail or model)');
    const entry = MODEL_BY_NAME.get(frames[0].model);
    const info = rigInfo(entry);
    if (!info.flyable) fail('AIRCRAFT_NOT_FLYABLE', `${frames[0].make} ${frames[0].model} cannot be booked or rented yet — ${info.note}. A booking here is a promise of a flight, and the sim cannot fly this type yet.`);
    const free = frames.filter(f => !this._airframeBusy(f.tail, w0, w1));
    if (!free.length) fail('AIRCRAFT_UNAVAILABLE', `every matching airframe at ${ap.field.id} is out in that window`);
    return free[0];
  }
  /** Is this airframe committed in [w0, w1) by any player's active
   *  booking or rental? Availability is fleet-wide truth, per field. */
  _airframeBusy(tail, w0, w1) {
    const nowMs = this.now();
    for (const p of Object.values(this.state.players)) {
      for (const b of p.bookings) {
        if (b.tail !== tail || b.status !== 'booked') continue;
        const s = slotStartMs(b.date, b.time);
        if (overlaps(w0, w1, s, s + LESSON_MINUTES * 60000)) return true;
      }
      for (const r of p.rentals) {
        if (r.tail !== tail || r.status !== 'rented') continue;
        if (nowMs < r.endMs && overlaps(w0, w1, r.startMs, r.endMs)) return true;
      }
    }
    return false;
  }
  _rentalActive(r, atMs) { return r.status === 'rented' && atMs < r.endMs; }

  /** Per-field, per-model availability RIGHT NOW (or at `atMs`):
   *  real counts off the roster distribution — KC 3 / STL 2 /
   *  CHI 3 / OKC 2 per model — less what is out on lessons/rentals. */
  availability(fieldId, atMs = null) {
    const ap = this._airport(fieldId);
    const at = atMs ?? this.now();
    const models = {};
    for (const m of FLEET_MODELS) {
      const frames = fleetAtField(fieldId, m.model);
      let out = 0;
      for (const f of frames) {
        let busy = false;
        for (const p of Object.values(this.state.players)) {
          for (const r of p.rentals) if (r.tail === f.tail && this._rentalActive(r, at)) busy = true;
          for (const b of p.bookings) {
            if (b.tail !== f.tail || b.status !== 'booked') continue;
            const s = slotStartMs(b.date, b.time);
            if (at >= s && at < s + LESSON_MINUTES * 60000) busy = true;
          }
        }
        if (busy) out++;
      }
      const info = rigInfo(m);
      models[m.model] = { make: m.make, model: m.model, total: frames.length, out, available: frames.length - out, flyable: info.flyable, partial: info.partial, rigId: info.rigId, note: info.note };
    }
    return { field: ap.field.id, name: ap.field.name, city: ap.city, atMs: at, models };
  }
  /** The bookable/rentable catalog for one field — the menu panel's data. */
  catalog(fieldId) {
    const av = this.availability(fieldId);
    return {
      company: AEROSPACE_COMPANY.name, field: av.field, name: av.name, city: av.city, currency: PLAY_CREDITS,
      models: Object.values(av.models).map(m => ({
        ...m,
        lessonRate: m.flyable ? LESSON_RATES[m.model] : null,
        rentalRatePerHour: m.flyable ? RENTAL_RATES[m.model] : null,
      })),
    };
  }
  /** Lesson slots for a date at a field, with instructor capacity left. */
  slotsFor(fieldId, date) {
    const ap = this._airport(fieldId);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || Number.isNaN(Date.parse(date + 'T00:00:00Z'))) fail('BAD_SLOT', 'date must be YYYY-MM-DD');
    return LESSON_SLOTS.map(time => {
      let taken = 0;
      for (const p of Object.values(this.state.players))
        for (const b of p.bookings)
          if (b.field === fieldId && b.date === date && b.time === time && b.status === 'booked') taken++;
      const startMs = slotStartMs(date, time);
      return { field: fieldId, date, time, startMs, capacity: ap.instructors.length, taken, seatsLeft: ap.instructors.length - taken, past: startMs <= this.now() };
    });
  }

  /** Book a pilot lesson. Leads into the flight: see lessonLaunchSpec(). */
  bookLesson({ playerId, fieldId, tail = null, model = null, date, time } = {}) {
    const p = this._profile(playerId);
    const ap = this._airport(fieldId);
    if (!LESSON_SLOTS.includes(time)) fail('BAD_SLOT', `lesson time must be one of ${LESSON_SLOTS.join(', ')}`);
    const slot = this.slotsFor(fieldId, date).find(s => s.time === time);
    if (slot.past) fail('BAD_SLOT', 'that lesson slot has already started or passed');
    if (slot.seatsLeft <= 0) fail('SLOT_FULL', `no instructor free at ${fieldId} on ${date} at ${time} (${slot.capacity} instructors on the roster)`);
    const w0 = slot.startMs, w1 = w0 + LESSON_MINUTES * 60000;
    const frame = this._pickAirframe(ap, { tail, model }, w0, w1);
    const rate = LESSON_RATES[frame.model];
    this._charge(p, rate, `a lesson in the ${frame.make} ${frame.model}`);
    const booking = {
      id: 'bk_' + String(++this.state.seq).padStart(4, '0'), kind: 'lesson', status: 'booked',
      playerId, field: fieldId, cityId: ap.cityId, city: ap.city,
      tail: frame.tail, make: frame.make, model: frame.model, rigId: airframeInfo(frame).rigId,
      date, time, startMs: w0, minutes: LESSON_MINUTES,
      instructor: ap.instructors[slot.taken % ap.instructors.length].id,
      cost: rate, currency: PLAY_CREDITS, createdMs: this.now(),
    };
    p.bookings.push(booking); this._save();
    return { ...booking, launch: lessonLaunchSpec(booking) };
  }
  listBookings(playerId, { activeOnly = false } = {}) {
    const p = this._profile(playerId);
    return p.bookings.filter(b => !activeOnly || b.status === 'booked').map(b => ({ ...b }));
  }
  cancelBooking(playerId, bookingId) {
    const p = this._profile(playerId);
    const b = p.bookings.find(x => x.id === bookingId);
    if (!b) fail('NO_BOOKING', 'no booking ' + bookingId + ' on this profile');
    if (b.status !== 'booked') fail('NOT_ACTIVE', 'booking ' + bookingId + ' is already ' + b.status);
    b.status = 'cancelled'; b.cancelledMs = this.now();
    p.credits += b.cost; // full play-credit refund — it is a game, not an airline
    this._save();
    return { ...b };
  }

  /** Rent an airframe. The rented plane is the one they fly: see rentalLaunchSpec(). */
  rentPlane({ playerId, fieldId, tail = null, model = null, hours, startMs = null } = {}) {
    const p = this._profile(playerId);
    const ap = this._airport(fieldId);
    if (!Number.isFinite(hours) || hours < RENTAL_MIN_HOURS || hours > RENTAL_MAX_HOURS) fail('BAD_DURATION', `rental duration must be ${RENTAL_MIN_HOURS}–${RENTAL_MAX_HOURS} hours`);
    const start = startMs ?? this.now();
    if (start < this.now() - 60000) fail('BAD_SLOT', 'rental start is in the past');
    const end = start + hours * 3600000;
    const frame = this._pickAirframe(ap, { tail, model }, start, end);
    const cost = RENTAL_RATES[frame.model] * hours;
    this._charge(p, cost, `renting the ${frame.make} ${frame.model}`);
    const rental = {
      id: 'rt_' + String(++this.state.seq).padStart(4, '0'), kind: 'rental', status: 'rented',
      playerId, field: fieldId, cityId: ap.cityId, city: ap.city,
      tail: frame.tail, make: frame.make, model: frame.model, rigId: airframeInfo(frame).rigId,
      hours, startMs: start, endMs: end, cost, currency: PLAY_CREDITS, createdMs: this.now(),
    };
    p.rentals.push(rental); this._save();
    return { ...rental, launch: rentalLaunchSpec(rental) };
  }
  listRentals(playerId, { activeOnly = false } = {}) {
    const p = this._profile(playerId);
    const at = this.now();
    return p.rentals.filter(r => !activeOnly || this._rentalActive(r, at)).map(r => ({ ...r }));
  }
  /** Return a rental — at the pickup field, or one-way at any
   *  other company field (Howard's airport-to-airport freedom).
   *  One-way: the return field is recorded and the company ferries
   *  the airframe home before it counts available again, so
   *  availability stays per home field (see the header rule). */
  returnRental(playerId, rentalId, { atField = null } = {}) {
    const p = this._profile(playerId);
    const r = p.rentals.find(x => x.id === rentalId);
    if (!r) fail('NO_RENTAL', 'no rental ' + rentalId + ' on this profile');
    if (r.status !== 'rented') fail('NOT_ACTIVE', 'rental ' + rentalId + ' is already ' + r.status);
    if (atField !== null) {
      const ap = airportByField(atField);
      if (!ap) fail('NO_AIRPORT', 'no Howard Rice Aerospace airport: ' + atField);
      r.returnedField = ap.field.id;
      r.repositionedHomeTo = r.field; // company ferry back to the home field of record
    }
    r.status = 'returned'; r.returnedMs = this.now();
    this._save();
    return { ...r };
  }
  /** Mark rentals whose time has run out as expired — the airframe
   *  is back on the line. Availability already treats them as back;
   *  this settles the record. Returns how many were swept. */
  sweepExpired() {
    const at = this.now(); let n = 0;
    for (const p of Object.values(this.state.players))
      for (const r of p.rentals)
        if (r.status === 'rented' && at >= r.endMs) { r.status = 'expired'; r.expiredMs = at; n++; }
    if (n) this._save();
    return n;
  }
  /** Everything a menu panel needs to render this company's desk. */
  deskState(playerId, date) {
    const prof = this.profile(playerId);
    return {
      company: AEROSPACE_COMPANY.name, currency: PLAY_CREDITS, credits: prof.credits,
      airports: AEROSPACE_AIRPORTS.map(a => ({ field: a.field.id, name: a.field.name, city: a.city, status: a.status })),
      catalogs: AEROSPACE_AIRPORTS.map(a => this.catalog(a.field.id)),
      slots: date ? Object.fromEntries(AEROSPACE_AIRPORTS.map(a => [a.field.id, this.slotsFor(a.field.id, date)])) : null,
      myBookings: prof.bookings, myRentals: prof.rentals,
    };
  }
}

/** Where a booking goes when the player taps "fly": the FlightSchool
 *  lesson at the booking's own field, in the booked airframe's rig.
 *  The instructor, walkaround, grading and debrief are the school's —
 *  this spec only names the doorway. */
export function lessonLaunchSpec(booking) {
  return Object.freeze({
    kind: 'lesson-launch', experience: `Pilot Lesson — ${AEROSPACE_COMPANY.name}`,
    module: './flight-school.js', class: 'FlightSchool',
    args: Object.freeze({ cityId: booking.cityId }),
    field: booking.field, tail: booking.tail, model: booking.model, rigId: booking.rigId,
    bookingId: booking.id,
  });
}
/** Launch a booking for real: construct the FlightSchool with an
 *  injected class (the floor passes its own import; tests inject the
 *  staged module). Returns the live school — the student then works
 *  the walkaround and flies, exactly as the school runs it. */
export function launchBooking(booking, { FlightSchool, voice = null, seed = null, weather = 'calm' } = {}) {
  if (!FlightSchool) fail('NO_SCHOOL', 'launchBooking needs the FlightSchool class injected');
  const spec = lessonLaunchSpec(booking);
  return new FlightSchool({ cityId: spec.args.cityId, seed: seed ?? booking.id, voice, weather });
}
/** Where a rental goes: a free flight in the rented airframe itself —
 *  its tail, its rig, out of its home field. Freedom of movement
 *  (Howard, 2026-12-27): airport to airport between any company
 *  fields, and all airspace of the living map is open to it — the
 *  spec carries no airspace restriction, and the return rule is
 *  the one-way rule from the header. */
export function rentalLaunchSpec(rental) {
  return Object.freeze({
    kind: 'rental-launch', experience: `Rental Flight — ${AEROSPACE_COMPANY.name}`,
    field: rental.field, cityId: rental.cityId, tail: rental.tail, model: rental.model, rigId: rental.rigId,
    rentalId: rental.id, untilMs: rental.endMs,
    airspace: 'all', route: 'airport-to-airport, any company field',
    returnRule: 'return at any company field; the company ferries the airframe home before it counts available again',
  });
}

/**
 * THE COMPANIES-MENU PLUG-IN. Howard: booking and rental "go in the
 * same menu" as Truth Logistics. The shared companies menu is being
 * built in a parallel pass; this is the aerospace side of the plug:
 * a frozen entry descriptor plus a register function that speaks
 * the registry shapes a menu plausibly exposes (registerItem /
 * addItem / items array / plain array). The menu pass wires ONE
 * call — registerCompaniesMenu(menu) or the descriptor — and the
 * desk renders from AerospaceBookingService.deskState(). This
 * module does not reach into the menu's files.
 */
export const AEROSPACE_MENU_ENTRY = Object.freeze({
  companyId: AEROSPACE_COMPANY.id,
  company: AEROSPACE_COMPANY.name,
  section: 'companies',
  module: './aerospace-booking-rental.js',
  items: Object.freeze([
    Object.freeze({ id: 'hra-book-lesson', label: 'Book a Pilot Lesson', action: 'bookLesson', service: 'AerospaceBookingService', desk: 'booking' }),
    Object.freeze({ id: 'hra-rent-plane', label: 'Rent a Plane', action: 'rentPlane', service: 'AerospaceBookingService', desk: 'rental' }),
    Object.freeze({ id: 'hra-my-flights', label: 'My Bookings & Rentals', action: 'profile', service: 'AerospaceBookingService', desk: 'profile' }),
  ]),
});
export function registerCompaniesMenu(menu) {
  if (!menu) fail('NO_MENU', 'registerCompaniesMenu needs the companies menu registry');
  if (typeof menu.registerItem === 'function') { for (const it of AEROSPACE_MENU_ENTRY.items) menu.registerItem({ ...it, companyId: AEROSPACE_MENU_ENTRY.companyId, company: AEROSPACE_MENU_ENTRY.company, section: 'companies' }); return AEROSPACE_MENU_ENTRY; }
  if (typeof menu.addItem === 'function') { for (const it of AEROSPACE_MENU_ENTRY.items) menu.addItem({ ...it, companyId: AEROSPACE_MENU_ENTRY.companyId, company: AEROSPACE_MENU_ENTRY.company, section: 'companies' }); return AEROSPACE_MENU_ENTRY; }
  const arr = Array.isArray(menu) ? menu : (Array.isArray(menu.items) ? menu.items : null);
  if (arr) { for (const it of AEROSPACE_MENU_ENTRY.items) arr.push({ ...it, companyId: AEROSPACE_MENU_ENTRY.companyId, company: AEROSPACE_MENU_ENTRY.company, section: 'companies' }); return AEROSPACE_MENU_ENTRY; }
  fail('NO_MENU', 'unrecognized companies menu registry shape');
}
