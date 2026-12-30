// Blueback SimKit — Truth Logistics hub facilities.
//
// Placement records for the four terminals, in each city map's own
// conventions: a real lat/lon anchor (the maps' go(lat, lon) rule), a
// yard AABB in local ENU metres about the anchor that joins the tile
// collider set (KC-3D tiles carry colliders as {minX, maxX, minZ, maxZ}
// AABBs), dock doors along the terminal building's south face, and yard
// slots for staged rigs. Parked rigs at a hub are the fleet sim's
// AT_HUB units homed there — the yard population IS the roster, so the
// yard visibly fills and empties with dispatch, and the count is
// conserved by the fleet module, not decorated here.
//
// KC and St. Louis anchors target the LIVE maps. Chicago and Oklahoma
// City anchors are written against the same lat/lon + ENU convention so
// they land unchanged when those two maps land (integration note,
// INTEGRATION.md in this build's staging root).

import { HUBS, HUB_ORDER } from './truth-logistics-data.js';

export function hubFacility(hubId) {
  const h = HUBS[hubId];
  const { w, d } = h.footprintM;
  return Object.freeze({
    hub: hubId,
    name: 'Truth Logistics — ' + h.role,
    anchor: Object.freeze({ lat: h.lat, lon: h.lon }),
    near: h.near,
    // Yard collider AABB (local ENU metres about the anchor): the
    // drivable yard is the apron INSIDE this box; the box itself is the
    // reserved footprint other city placement must not overlap.
    collider: Object.freeze({ minX: -w / 2, maxX: w / 2, minZ: -d / 2, maxZ: d / 2 }),
    terminal: Object.freeze({
      // Terminal building along the yard's north edge, dock doors on
      // its south face.
      wM: Math.round(w * 0.62), dM: 26, hM: 11,
      dockDoors: h.dockDoors,
      doorPitchM: 3.7,
      signText: 'TRUTH LOGISTICS',
      signLivery: 'gold-on-black',
    }),
    yard: Object.freeze({
      stalls: h.yardStalls,
      // Angled parking rows for staged combinations; triples park on
      // the pull-through row only (turnFactor discipline, data table).
      pullThroughStalls: Math.ceil(h.yardStalls * 0.3),
      stallPitchM: 4.2,
    }),
    rosterHome: h.rosterHome,
  });
}

export const ALL_FACILITIES = Object.freeze(HUB_ORDER.map(hubFacility));

/** Yard slot (local ENU) for the k-th staged unit at a hub. */
export function yardSlot(hubId, k) {
  const f = hubFacility(hubId);
  const perRow = Math.floor(f.yard.stalls / 3);
  const row = Math.floor(k / perRow), col = k % perRow;
  return Object.freeze({
    x: -f.yard.stallPitchM * perRow / 2 + col * f.yard.stallPitchM,
    z: 30 + row * 34,
    headingDeg: row === 0 ? 90 : 0,   // first row = pull-through, angled for triples
    pullThrough: row === 0,
  });
}
