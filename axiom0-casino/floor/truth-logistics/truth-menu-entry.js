// Truth Logistics — Companies menu entry (Howard's order, 2026-12-27:
// both living-map companies go in the SAME menu).
//
// The smallest hook: a pure-data adapter from this package's own records
// to the shared menu's entry shape (floor/companies-menu.js). No DOM, no
// sim state — the menu reads name/facts/locations from here, so the
// company data file stays the single source of truth. The fleet layer
// registers its live opener with the menu registry at host wiring time
// (see companies-menu-build/INTEGRATION.md); until then the menu's
// fallback flies the camera to the HQ yard.

import { COMPANY, HUBS, HUB_ORDER, ROUTES, CONFIG_COUNTS } from './truth-logistics-data.js';

export const MENU_ENTRY = Object.freeze({
  id: 'truth-logistics',
  name: COMPANY.name,
  blurb: 'Oklahoma-based freight. 200 Freightliner-class tractors in Truth black-and-gold — singles, doubles and triples on the interstates between four hubs.',
  facts: Object.freeze([
    'HQ: Oklahoma City, Oklahoma',
    'Fleet: 200 (' + CONFIG_COUNTS.single + ' single / ' + CONFIG_COUNTS.double + ' double / ' + CONFIG_COUNTS.triple + ' triple)',
    'Routes: ' + ROUTES.map((r) => r.highway).filter((v, i, a) => a.indexOf(v) === i).join(' · '),
  ]),
  locations: Object.freeze(HUB_ORDER.map((id) => {
    const h = HUBS[id];
    return Object.freeze({
      id,
      label: h.role,
      sub: h.city + ' — ' + h.near,
      lat: h.lat,
      lon: h.lon,
      goLabel: COMPANY.name + ' — ' + h.role + ', ' + h.city,
    });
  })),
  // Where the menu's fallback goes, and what its opener receives.
  homeLocationId: 'okc',
  open: Object.freeze({ kind: 'fleet', homeHub: COMPANY.hqCity }),
  openLabel: 'Open the fleet',
  // The company desk (Howard, 2026-12-27 ~6:37 PM CT: "Rent a truck
  // takes you to truck company"): one rent-a-truck item, served by
  // truth-rental.js (TRUCK_MENU_ITEM carries the same id/label —
  // the menu and the service agree; there is one entry, not two).
  // Selecting it travels the player to the hub and completes the
  // rental there, out of that hub's staged fleet.
  // Desk extended [BUILD-COMPLETED, 2026-12-28] for Howard's approved
  // upgrades: the freight board (truth-freight-board.js) and the
  // driver board (truth-career.js — ladder, endorsements, company
  // safety record) hang off the same desk, served by the world layer
  // (kc-truth-logistics.js) at host wiring time.
  actions: Object.freeze([
    Object.freeze({ id: 'tl-rent-truck', label: 'Rent a Truck', desk: 'rental', action: 'rentTruck' }),
    Object.freeze({ id: 'tl-freight-board', label: 'Freight Board', desk: 'dispatch', action: 'openFreightBoard' }),
    Object.freeze({ id: 'tl-driver-board', label: 'Driver Board', desk: 'career', action: 'openDriverBoard' }),
  ]),
});
