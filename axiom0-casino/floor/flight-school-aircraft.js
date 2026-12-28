// AIRCRAFT THAT REMEMBER — and PERSONAL AIRCRAFT at the school.
// [BUILD-COMPLETED — Ziggy, 2026-12-28, under Howard's orders of
// 2026-12-28 14:30 CST (refinement 4: "per-aircraft state — hours,
// squawks on its board, quirks that teach the preflight; write-ups
// clear when the lesson addresses them") and 14:32 CST ("Add
// personal aircraft as well to the school").]
//
// Every airframe the school touches keeps a record: hours flown,
// squawks written up on its board, and the quirks a student learns
// to look for. The walkaround's findings ARE the quirks surfacing —
// a nest in the cowl is a squawk until somebody clears it, and the
// clearing is the addressing: remedy the finding and the write-up
// closes, in the same motion, because they are the same fact kept
// in two places. State persists in the house pattern under
// 'flight_school_aircraft_v1'.
//
// PERSONAL AIRCRAFT: a student may keep their own plane at the
// school — tied down at their home hangar, on the apron and on the
// personal-aircraft board at the desk beside the fleet board. A
// personal aircraft is a full citizen of this system (its own
// hours, squawks, quirks) with its record tied to its owner's
// logbook identity. Acquisition is a play-credit desk transaction
// in the booking module's pattern — play credits only, no payment
// machinery of any kind exists here. The prices below are
// PLAY-CREDIT PLACEHOLDERS set by Ziggy for the build, flagged for
// Howard's pricing pass; they are not approved prices.
//
// THE INSTRUCTOR'S RULE, stated plainly (also the desk copy):
// before the relevant tier sign-off, lessons fly school aircraft;
// once the tier is signed off, a student may take lessons in their
// own aircraft. Practice and cross-city flights in your own plane
// are yours from the day you own her.

import { FLEET_ROSTER, fleetAt } from './howard-rice-aerospace.js';
import { rigInfo } from './aerospace-booking-rental.js';
import { FLEET_MODELS } from './howard-rice-aerospace.js';

export const AIRCRAFT_KEY = 'flight_school_aircraft_v1';
export const AIRCRAFT_SCHEMA = 'blueback-flight-school-aircraft-1';
export const PERSONAL_RULE = 'Lessons fly school aircraft until the relevant tier is signed off; after sign-off, a student may take lessons in their own aircraft. Practice and cross-city flights in your own plane are yours from the day you own her.';

/** Play-credit PLACEHOLDER prices for personal aircraft — Ziggy-set
 *  for the build, awaiting Howard's pricing pass. NOT approved
 *  prices. Only models with a flight rig can be bought: a purchase
 *  here promises a flyable plane, the same rule the booking desk
 *  keeps. */
export const PERSONAL_PRICES = Object.freeze({
  '172 Skyhawk': 4800,
  '208 Caravan': 9600,
  'Vision Jet SF50': 24000,
});
export const TIEDOWN_PER_MONTH = 60; // play credits, placeholder — Howard's pricing pass

/** The squawk a walkaround finding writes up, and the quirk it
 *  teaches. Finding ids are kmkc-action.js's own. */
export const FINDING_SQUAWKS = Object.freeze({
  nest: Object.freeze({ squawk: 'Bird\u2019s nest packed against the cowl baffling', quirk: 'Birds build fast at this field — open the cowl every time, even if she flew yesterday.' }),
  'soft-tire': Object.freeze({ squawk: 'Left tire soft — she would pull on the roll', quirk: 'Thumb the tire before you trust the gauge; a soft tire shows in the roll, not the cockpit.' }),
  water: Object.freeze({ squawk: 'Water beads in the fuel sample', quirk: 'Sump her and read the cup in the light — fuel tells the truth in a clear sample.' }),
});
/** Squawks the airframe itself raises (the runup writes the mag). */
export const RUNUP_SQUAWKS = Object.freeze({
  'rough-mag': Object.freeze({ squawk: 'Rough mag on the runup — written up', quirk: 'A rough mag is the engine talking during the runup. You do not argue with it; you write it up and she stays.' }),
});

export function memoryAircraftStore() {
  let state = null;
  return { load: () => state, save: (s) => { state = s; } };
}
export function localAircraftStore(key = AIRCRAFT_KEY) {
  const ls = typeof localStorage !== 'undefined' ? localStorage : null;
  if (!ls) return memoryAircraftStore();
  return {
    load: () => { try { const raw = ls.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; } },
    save: (s) => { try { ls.setItem(key, JSON.stringify(s)); } catch { /* state stays in memory */ } },
  };
}

const blankFrame = (tail) => ({ tail, minutes: 0, squawks: [], flights: 0 });

export class AircraftMemory {
  constructor({ store = null } = {}) {
    this.store = store || localAircraftStore();
    this.state = this.store.load() || { schema: AIRCRAFT_SCHEMA, frames: {}, personal: {} };
    // Seed the school fleet boards from Howard's roster — every
    // rostered airframe exists on the board from the first day.
    let dirty = false;
    for (const f of FLEET_ROSTER) if (!this.state.frames[f.tail]) { this.state.frames[f.tail] = blankFrame(f.tail); dirty = true; }
    if (dirty) this._save();
  }
  _save() { this.store.save(this.state); }
  /** One airframe's board: hours, open squawks, quirks learned. */
  board(tail) {
    const f = this.state.frames[tail];
    if (!f) return null;
    return { tail, hours: +(f.minutes / 60).toFixed(1), minutes: f.minutes, flights: f.flights,
      openSquawks: f.squawks.filter((s) => !s.cleared), clearedSquawks: f.squawks.filter((s) => s.cleared) };
  }
  /** The fleet board for one field — what is parked on the apron
   *  there, with each board's open squawks. GAP models appear with
   *  their gap named (they are rostered and parked; they do not fly). */
  fleetBoard(cityId) {
    return fleetAt(cityId).map((f) => {
      const entry = FLEET_MODELS.find((m) => m.model === f.model);
      const info = entry ? rigInfo(entry) : { flyable: false, note: 'no rig record' };
      const b = this.board(f.tail);
      return { tail: f.tail, make: f.make, model: f.model, flyable: info.flyable, partial: !!info.partial, rigNote: info.note, hours: b.hours, openSquawks: b.openSquawks.map((s) => s.squawk) };
    });
  }
  /** Write up a squawk (from a finding, a rough runup, a lesson). */
  writeUp(tail, squawkId, at = null) {
    const f = this.state.frames[tail]; if (!f) return null;
    const src = FINDING_SQUAWKS[squawkId] || RUNUP_SQUAWKS[squawkId];
    if (!src) return null;
    if (f.squawks.some((s) => s.id === squawkId && !s.cleared)) return f.squawks.find((s) => s.id === squawkId && !s.cleared);
    const rec = { id: squawkId, squawk: src.squawk, quirk: src.quirk, at: at || new Date().toISOString(), cleared: false, clearedAt: null };
    f.squawks.push(rec); this._save();
    return rec;
  }
  /** Address a squawk — the remedy IS the addressing (clearing the
   *  nest closes the nest write-up). Returns the closed record. */
  address(tail, squawkId, at = null) {
    const f = this.state.frames[tail]; if (!f) return null;
    const rec = f.squawks.find((s) => s.id === squawkId && !s.cleared);
    if (!rec) return null;
    rec.cleared = true; rec.clearedAt = at || new Date().toISOString();
    this._save();
    return rec;
  }
  /** Credit a flown flight to the airframe: hours accumulate. */
  flown(tail, minutes) {
    const f = this.state.frames[tail]; if (!f) return null;
    f.minutes += Math.max(0, Math.round(minutes || 0)); f.flights++;
    this._save();
    return this.board(tail);
  }

  // ---- PERSONAL AIRCRAFT ----
  /** Buy a personal aircraft at the desk: play credits only, from
   *  the student's booking-profile balance the caller passes in
   *  (the desk wires the booking module's profile; this system
   *  keeps the aircraft record). The caller charges the profile;
   *  this records the plane. Price is the flagged placeholder. */
  acquirePersonal({ ownerId, model, homeCityId, tail = null } = {}) {
    const entry = FLEET_MODELS.find((m) => m.model === model);
    if (!entry) throw new Error('personal aircraft: no such model in the company lineup: ' + model);
    const info = rigInfo(entry);
    if (!info.flyable) { const e = new Error(`personal aircraft: the ${entry.make} ${entry.model} cannot be bought yet — ${info.note}. A purchase promises a flyable plane.`); e.code = 'AIRCRAFT_NOT_FLYABLE'; throw e; }
    const price = PERSONAL_PRICES[model];
    if (price === undefined) { const e = new Error('personal aircraft: no placeholder price for ' + model); e.code = 'NO_PRICE'; throw e; }
    const mine = Object.values(this.state.personal).filter((p) => p.ownerId === ownerId);
    const own = tail || `N9${String(100 + mine.length * 7 + Object.keys(this.state.personal).length).slice(-3)}HR`;
    if (this.state.personal[own] || this.state.frames[own]) { const e = new Error('personal aircraft: tail ' + own + ' is taken'); e.code = 'TAIL_TAKEN'; throw e; }
    const rec = { tail: own, ownerId, make: entry.make, model: entry.model, homeCityId, acquiredAt: new Date().toISOString(), pricePaid: price, currency: 'play credits', priceStatus: 'PLACEHOLDER — Ziggy-set for the build, awaiting Howard\u2019s pricing pass' };
    this.state.personal[own] = rec;
    this.state.frames[own] = blankFrame(own);
    this._save();
    return rec;
  }
  /** A student's personal aircraft, with their boards. */
  personalFor(ownerId) {
    return Object.values(this.state.personal).filter((p) => p.ownerId === ownerId)
      .map((p) => ({ ...p, board: this.board(p.tail) }));
  }
  /** May this student fly this aircraft, and for what? Practice and
   *  cross-city: the owner's, always. A lesson in your own plane:
   *  only once the relevant tier is signed off — the caller passes
   *  the logbook's unlocked classes; the lesson module rules. */
  mayFly(ownerId, tail, { forLesson = false, lessonSignedOff = false } = {}) {
    const p = this.state.personal[tail];
    if (p) {
      if (p.ownerId !== ownerId) return { ok: false, reason: 'that is not your aircraft' };
      if (forLesson && !lessonSignedOff) return { ok: false, reason: PERSONAL_RULE };
      return { ok: true, personal: true };
    }
    if (this.state.frames[tail]) return { ok: true, personal: false }; // school airframe — the booking desk rules
    return { ok: false, reason: 'no such airframe on any board' };
  }
}
