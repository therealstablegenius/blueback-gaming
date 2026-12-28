// Howard Rice Aerospace — Companies menu entry (Howard's order,
// 2026-12-27: both living-map companies go in the SAME menu).
//
// The smallest hook: a pure-data adapter from this package's own
// records to the shared menu's entry shape (floor/companies-menu.js).
// No DOM, no flight state — the menu reads name/facts/locations from
// here, so howard-rice-aerospace.js stays the single source of truth.
// The company layer registers its live opener with the menu
// registry at host wiring time (see companies-menu-build/
// INTEGRATION.md); until then the menu's fallback flies the camera
// to the company's HQ field, KMKC. NOTE (2026-12-27 ~6:35 PM CT,
// Howard: "Flight school goes in there too"): the Flight School is
// its OWN entry in the menu now (flight-school-menu-entry.js), and
// ITS opener is the FlightSchool — this company entry's Open is the
// company itself (its fields), so the two never compete.

import { AEROSPACE_COMPANY, AEROSPACE_AIRPORTS, FLEET_ROSTER } from './howard-rice-aerospace.js';

export const MENU_ENTRY = Object.freeze({
  id: AEROSPACE_COMPANY.id,
  name: AEROSPACE_COMPANY.name,
  blurb: AEROSPACE_COMPANY.tagline + ' An airport in every major city, pilot lessons on the Discovery Flight, and a ' + FLEET_ROSTER.length + '-airframe Cessna and Cirrus training fleet.',
  facts: Object.freeze([
    'HQ: ' + AEROSPACE_COMPANY.hq,
    'Fleet: ' + FLEET_ROSTER.length + ' airframes (10 of every training model)',
    'Lessons: Discovery Flight, graded report card, sales gated through the Chamber',
  ]),
  locations: Object.freeze(AEROSPACE_AIRPORTS.map((a) => Object.freeze({
    id: a.cityId,
    label: a.field.id + ' — ' + a.field.name,
    sub: a.city + (a.status === 'live' ? '' : a.status === 'live-map' ? ' — field lands with the city tile build' : ' — lands with the ' + a.city + ' build'),
    lat: a.field.lat,
    lon: a.field.lon,
    goLabel: a.field.name + ' (' + a.field.id + '), ' + a.city,
    cityId: a.cityId,
  }))),
  // Where the menu's fallback goes, and what its opener receives.
  homeLocationId: 'kcmo',
  open: Object.freeze({ kind: 'company', homeCity: 'kcmo' }),
  openLabel: 'Open the airports',
});
