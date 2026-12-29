// Howard Rice Aerospace FLIGHT SCHOOL — Companies menu entry
// (Howard's order, 2026-12-27 ~6:35 PM CT: "Flight school goes in
// there too").
//
// The school is listed in the shared Companies menu IN ITS OWN
// RIGHT — a first-class entry beside Truth Logistics and Howard
// Rice Aerospace, not a sub-item buried under the Aerospace entry
// (whose Open used to be the school; that is exactly the
// invisibility Howard corrected). The Aerospace entry now opens the
// company; this entry opens the school. Ownership is stated on the
// card: the school is Howard Rice Aerospace's.
//
// Like the company adapters, this is pure data + pure plans: facts
// and locations are computed from the company's own records
// (howard-rice-aerospace.js) and the booking/rental module's own
// rates and rig truth (aerospace-booking-rental.js). No DOM, no
// flight state. The desk actions on the card ARE the booking module's
// frozen AEROSPACE_MENU_ENTRY items (book a lesson / rent a plane /
// my flights) — one desk, no duplicate or competing entries: lesson
// booking is the school's front door, and the rental desk is the
// FBO & Flight School desk at each field.
//
// TRAVEL FLOWS (Howard, 2026-12-27 ~6:36–6:37 PM CT):
//   "When booked takes you to airport starts lesson."
//   "Select rental takes you to rental desk."
// planBookingActivation() and planRentalSelection() below are the
// pure resolvers: an activated booking resolves to (travel to the
// booking's own field) + (the booking module's lessonLaunchSpec —
// FlightSchool lesson mode at that field, booked aircraft and
// instructor, starting on arrival); a selected rental resolves to
// (travel to that field's rental desk — the FBO & Flight School
// desk, whose scenery sits at the field anchor) + (the module's
// rentalLaunchSpec — the rented tail and rig, the plane they fly).
// The travel itself rides the host's go() at host wiring time (go()
// lives in kc-3d.js; see companies-menu-build/host/kc-3d-menu-wiring.md
// §5) — this module names the target and the launch, it does not
// move the camera.

import { AEROSPACE_COMPANY, AEROSPACE_AIRPORTS, FLEET_MODELS } from './howard-rice-aerospace.js';
import { AEROSPACE_MENU_ENTRY, LESSON_MINUTES, LESSON_RATES, RENTAL_RATES, PLAY_CREDITS, rigInfo, lessonLaunchSpec, rentalLaunchSpec } from './aerospace-booking-rental.js';
import { airportByField } from './howard-rice-aerospace.js';

const flyable = FLEET_MODELS.filter((m) => rigInfo(m).flyable);
const flyableLabel = (m) => {
  const info = rigInfo(m);
  return m.make + ' ' + m.model + (info.partial ? ' (class rig)' : '');
};
const lessonPrices = Object.values(LESSON_RATES);
const rentalPrices = Object.values(RENTAL_RATES);
const instructorCount = AEROSPACE_AIRPORTS.reduce((n, a) => n + a.instructors.length, 0);

export const SCHOOL_ENTRY = Object.freeze({
  id: 'flight-school',
  name: 'Flight School',
  operator: AEROSPACE_COMPANY.name,
  blurb: AEROSPACE_COMPANY.name + '\u2019s schoolhouse. Hands-on pilot lessons on the Discovery Flight \u2014 you work the walkaround and fly the circuit with an instructor talking, at the company\u2019s four fields.',
  facts: Object.freeze([
    'Lessons at ' + AEROSPACE_AIRPORTS.map((a) => a.field.id).join(' · '),
    instructorCount + ' instructors on the rosters across the four fields',
    'Flyable today: ' + flyable.map(flyableLabel).join(' · '),
    'Lessons: ' + LESSON_MINUTES + '-minute slots, ' + Math.min(...lessonPrices) + '\u2013' + Math.max(...lessonPrices) + ' ' + PLAY_CREDITS + '; rentals ' + Math.min(...rentalPrices) + '\u2013' + Math.max(...rentalPrices) + ' ' + PLAY_CREDITS + '/hour \u2014 play credits only',
    'Rentals fly airport to airport, in all airspace \u2014 return at any company field',
  ]),
  locations: Object.freeze(AEROSPACE_AIRPORTS.map((a) => Object.freeze({
    id: a.cityId,
    label: a.field.id + ' \u2014 ' + a.field.name,
    sub: a.city + ' \u2014 flight school & rental desk',
    lat: a.field.lat,
    lon: a.field.lon,
    goLabel: a.field.name + ' (' + a.field.id + ') Flight School, ' + a.city,
    cityId: a.cityId,
  }))),
  // Where the menu's fallback goes, and what its opener receives.
  homeLocationId: 'kcmo',
  open: Object.freeze({ kind: 'flight-school', homeCity: 'kcmo' }),
  openLabel: 'Open the Flight School',
  // The school desk: the booking module's own frozen items, verbatim.
  // hra-book-lesson is the school's front door; hra-rent-plane is the
  // rental desk at the same FBO; hra-my-flights is the player's book.
  actions: Object.freeze(AEROSPACE_MENU_ENTRY.items.map((it) => Object.freeze({
    id: it.id, label: it.label, desk: it.desk, action: it.action,
  }))),
});

/** The field record a booking/rental names, or a plain failure. */
function fieldOf(fieldId) {
  const ap = airportByField(fieldId);
  if (!ap) throw new Error('flight school menu: no company field ' + fieldId);
  return ap;
}

/**
 * Howard's booking flow: book \u2192 go to your airport \u2192 lesson starts.
 * Pure plan for the host wiring: travel to the BOOKING'S OWN field
 * (not the school home), then launch the booking module's lesson
 * spec \u2014 FlightSchool lesson mode at that field, in the booked
 * airframe, with the booked instructor \u2014 on arrival, no extra
 * screens. `booking` is a record from AerospaceBookingService.
 */
export function planBookingActivation(booking) {
  if (!booking || booking.kind !== 'lesson') throw new Error('flight school menu: planBookingActivation needs a lesson booking');
  const ap = fieldOf(booking.field);
  return Object.freeze({
    flow: 'booked \u2192 airport \u2192 lesson',
    travel: Object.freeze({
      lat: ap.field.lat, lon: ap.field.lon,
      label: ap.field.name + ' (' + ap.field.id + ') \u2014 Flight School, ' + ap.city,
      field: ap.field.id, cityId: ap.cityId,
    }),
    launch: lessonLaunchSpec(booking),
  });
}

/**
 * Howard's rental flow: select rental \u2192 the rental desk. Pure
 * plan: travel to the selected field's rental desk \u2014 the FBO &
 * Flight School desk at that field (the company scenery places the
 * FBO at the field anchor; the desk label names it) \u2014 where the
 * rental is completed and handed off: the launch spec carries the
 * rented tail and rig, the plane the player then flies. `rental`
 * is a record from AerospaceBookingService.rentPlane().
 */
export function planRentalSelection(rental) {
  if (!rental || rental.kind !== 'rental') throw new Error('flight school menu: planRentalSelection needs a rental record');
  const ap = fieldOf(rental.field);
  return Object.freeze({
    flow: 'select rental \u2192 rental desk \u2192 your plane',
    travel: Object.freeze({
      lat: ap.field.lat, lon: ap.field.lon,
      label: ap.field.name + ' (' + ap.field.id + ') \u2014 Rental Desk (FBO & Flight School), ' + ap.city,
      field: ap.field.id, cityId: ap.cityId, desk: 'rental',
    }),
    // The launch spec itself carries the freedom terms (airspace:
    // 'all', airport-to-airport route, one-way return rule) — the
    // desk hands over the plane, the whole sky is the rental's.
    launch: rentalLaunchSpec(rental),
  });
}
