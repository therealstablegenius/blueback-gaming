// FLIGHT SCHOOL LOGBOOK — one book across all four schools.
// [BUILD-COMPLETED — Ziggy, 2026-12-28, under Howard's orders of
// 2026-12-28 14:26–14:31 CST: the lesson-experience spec ("a way to
// track progress") and the four-hangar amendment ("A student's
// logbook is ONE book across all four schools").]
//
// The student's record: lessons flown, hours, every preflight item
// and circuit leg marked TO STANDARD or NEEDS WORK, instructor
// sign-offs per completed lesson, and the progression tiers
// (circuit → cross-city → night → weather) computed from the record
// itself — a sign-off in Chicago counts in Kansas City because there
// is only one book. Persistence follows the house pattern (the
// booking module's store shape): localStorage under
// 'flight_school_logbook_v1' in the browser, an in-memory store
// headless. This is a GAME logbook. It is not a pilot logbook, it
// logs no real time, and nothing in it certifies anything — the
// record says so on its face.

export const LOGBOOK_KEY = 'flight_school_logbook_v1';
export const LOGBOOK_SCHEMA = 'blueback-flight-school-logbook-1';
export const LOGBOOK_DISCLAIMER = 'Game logbook for the Howard Rice Aerospace flight school — a simulator record. It is not a pilot logbook, logs no real flight time, and certifies nothing.';

export const MARK = Object.freeze({ STANDARD: 'to-standard', NEEDS_WORK: 'needs-work' });

/** Progression tiers (Howard, 2026-12-28 14:30 CST), on the Career
 *  Ladder pattern: each tier is earned from the record and unlocks
 *  the next lesson class. */
export const TIERS = Object.freeze([
  Object.freeze({ id: 'first-circuit', name: 'First Circuit', unlocks: 'cross-city', rule: 'One circuit lesson signed off at any school.' }),
  Object.freeze({ id: 'cross-city', name: 'First Cross-City', unlocks: 'night-circuit', rule: 'A signed-off lesson or a completed personal/school flight that lands at a different company hangar than it left.' }),
  Object.freeze({ id: 'night-circuit', name: 'Night Circuit', unlocks: 'weather-circuit', rule: 'One circuit lesson signed off flown at night.' }),
  Object.freeze({ id: 'weather-circuit', name: 'Weather Circuit', unlocks: null, rule: 'One circuit lesson signed off flown in weather (crosswind or gusty).' }),
]);
export const LESSON_CLASSES = Object.freeze(['circuit', 'cross-city', 'night-circuit', 'weather-circuit']);

/** In-memory store (tests, headless) — the booking module's shape. */
export function memoryLogbookStore() {
  let state = null;
  return { load: () => state, save: (s) => { state = s; } };
}
/** Browser store: the one book, in localStorage. */
export function localLogbookStore(key = LOGBOOK_KEY) {
  const ls = typeof localStorage !== 'undefined' ? localStorage : null;
  if (!ls) return memoryLogbookStore();
  return {
    load: () => { try { const raw = ls.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; } },
    save: (s) => { try { ls.setItem(key, JSON.stringify(s)); } catch { /* book stays in memory */ } },
  };
}

const emptyBook = (studentId) => ({
  schema: LOGBOOK_SCHEMA, studentId, disclaimer: LOGBOOK_DISCLAIMER,
  lessons: [], flights: [], totalMinutes: 0, signOffs: 0,
});

/** The tiers the record has earned, and the lesson classes they
 *  unlock. Pure over the book — the hangar wall board and the desk
 *  read this same truth. */
export function tiersEarned(book) {
  const signed = book.lessons.filter((l) => l.signedOff);
  const earned = [];
  if (signed.length) earned.push('first-circuit');
  const crossCity = signed.some((l) => l.class === 'cross-city')
    || book.flights.some((f) => f.kind === 'cross-city' && f.completed);
  if (earned.length && crossCity) earned.push('cross-city');
  if (earned.includes('cross-city') && signed.some((l) => l.class === 'night-circuit')) earned.push('night-circuit');
  if (earned.includes('night-circuit') && signed.some((l) => l.class === 'weather-circuit')) earned.push('weather-circuit');
  return TIERS.filter((t) => earned.includes(t.id));
}
/** Lesson classes open to this student today: the base circuit
 *  class, plus whatever the earned tiers unlock. */
export function unlockedClasses(book) {
  const open = ['circuit'];
  for (const t of tiersEarned(book)) if (t.unlocks) open.push(t.unlocks);
  return open;
}

export class FlightSchoolLogbook {
  constructor({ store = null } = {}) {
    this.store = store || localLogbookStore();
    this.state = this.store.load() || { schema: LOGBOOK_SCHEMA, books: {} };
  }
  _save() { this.store.save(this.state); }
  /** The student's one book (created on first touch). */
  book(studentId) {
    if (!studentId) throw new Error('logbook: a student id is required');
    let b = this.state.books[studentId];
    if (!b) { b = emptyBook(studentId); this.state.books[studentId] = b; this._save(); }
    return b;
  }
  /**
   * Record a completed lesson. `entry`: { cityId, field, class,
   * instructorId, tail, minutes, preflight: [{id, mark}], legs:
   * [{id, mark}], signedOff, note }. Sign-off is the instructor's —
   * the lesson module decides it from the standards; the book only
   * keeps what it is given, and counts it.
   */
  recordLesson(studentId, entry) {
    const b = this.book(studentId);
    const rec = {
      at: entry.at || new Date().toISOString(),
      cityId: entry.cityId, field: entry.field, class: entry.class || 'circuit',
      instructorId: entry.instructorId || null, tail: entry.tail || null,
      minutes: Math.max(0, Math.round(entry.minutes || 0)),
      preflight: (entry.preflight || []).map((i) => ({ id: i.id, mark: i.mark === MARK.STANDARD ? MARK.STANDARD : MARK.NEEDS_WORK })),
      legs: (entry.legs || []).map((l) => ({ id: l.id, mark: l.mark === MARK.STANDARD ? MARK.STANDARD : MARK.NEEDS_WORK })),
      signedOff: !!entry.signedOff, note: entry.note || '',
    };
    b.lessons.push(rec);
    b.totalMinutes += rec.minutes;
    if (rec.signedOff) b.signOffs++;
    this._save();
    return rec;
  }
  /** Record a non-lesson flight (practice / cross-city in a school
   *  rental or a personal aircraft). Cross-city = departed one
   *  company hangar, landed at another. */
  recordFlight(studentId, { fromField, toField, tail, minutes, completed = true, at = null } = {}) {
    const b = this.book(studentId);
    const rec = {
      at: at || new Date().toISOString(), fromField, toField, tail: tail || null,
      minutes: Math.max(0, Math.round(minutes || 0)), completed: !!completed,
      kind: fromField && toField && fromField !== toField ? 'cross-city' : 'practice',
    };
    b.flights.push(rec);
    b.totalMinutes += rec.minutes;
    this._save();
    return rec;
  }
  /** The desk/wall summary: totals, tiers, unlocks, recent lessons. */
  summary(studentId) {
    const b = this.book(studentId);
    const tiers = tiersEarned(b);
    return {
      studentId, disclaimer: LOGBOOK_DISCLAIMER,
      lessonsFlown: b.lessons.length, signOffs: b.signOffs,
      flights: b.flights.length, totalMinutes: b.totalMinutes,
      hours: +(b.totalMinutes / 60).toFixed(1),
      tiers: tiers.map((t) => ({ id: t.id, name: t.name })),
      nextTier: TIERS.find((t) => !tiers.includes(t)) || null,
      unlockedClasses: unlockedClasses(b),
      byCity: b.lessons.reduce((m, l) => { m[l.cityId] = (m[l.cityId] || 0) + 1; return m; }, {}),
      recent: b.lessons.slice(-5).reverse(),
    };
  }
}
