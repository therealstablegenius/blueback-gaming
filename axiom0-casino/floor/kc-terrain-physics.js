/**
 * Terrain physics for the whole living map — Kansas City, the I-70 corridor and St. Louis
 * alike (Howard, 2026-12-27: "I want mls all across", "Drive fly motorcycle all that").
 *
 * WHAT IS REAL HERE: the surface under a vehicle is read from the map's own live data —
 * the nearest real street in the streamed tile (TIGER centre lines with the game's road
 * widths). On a street you are on pavement; off it you are on soil/grass. That test is
 * identical in every area because every area is built from the same tile pipeline.
 *
 * WHAT THE RESPONSE MODEL IS: an MLS-MPM-INFORMED terramechanics model, not a live
 * MLS-MPM simulation. Granular-soil behaviour follows the pressure–sinkage / traction
 * tradition (Bekker) that MPM soil models are validated against: soft ground costs
 * rolling resistance that grows with sinkage, caps traction, and dulls steering, and a
 * vehicle sits visibly lower in it. The stack's true MLS-MPM solver (MLS-MPM with
 * Neo-Hookean elasticity, operating-room-mpm.js) runs in the Operating Room, where its
 * domain is a tissue block; a world-scale particle simulation of 400 km of Missouri
 * does not fit a phone's frame budget, and this module does not pretend otherwise.
 * Parameters are per surface and per vehicle class (bike / car / bicycle), applied in
 * kc-drive.js so every garage vehicle — cars, trucks, motorcycles, bicycles — meets
 * the same ground the same way, in every city on the map.
 */
import { nearestOnStreets } from './kc-grid.js';

export const SURFACES = Object.freeze({
  pavement: Object.freeze({ kind: 'pavement', label: 'Pavement', traction: 1, top: 1, steer: 1, rollDrag: 0, sink: 0 }),
  soil: Object.freeze({ kind: 'soil', label: 'Soft ground', traction: 0.55, top: 0.62, steer: 0.8, rollDrag: 0.55, sink: 0.07 }),
});

/**
 * The surface at (x, z). `tiles` are live tiles (each with .streets in world metres).
 * On the running surface of a real street (centre line within half its width plus a
 * tyre's margin) is pavement; anything else with ground is soil. No tiles loaded yet
 * answers pavement, so a streaming gap never bogs a vehicle down.
 */
export function surfaceAt(tiles, x, z) {
  const streets = [];
  for (const t of tiles || []) for (const s of t.streets || []) streets.push(s);
  if (!streets.length) return SURFACES.pavement;
  const n = nearestOnStreets(streets, x, z);
  if (n && n.d <= n.street.width / 2 + 0.4) return SURFACES.pavement;
  return SURFACES.soil;
}

/** Per-class adjustment: light vehicles sink less and keep more pace on soft ground;
 *  heavy ones (spec.heavy — the trip 18-wheeler) sink more and bog down sooner. */
export function responseFor(surface, spec = {}) {
  if (surface.kind === 'pavement') return surface;
  if (spec.heavy) return Object.freeze({ ...surface, traction: 0.42, top: 0.5, steer: 0.7, rollDrag: 0.85, sink: 0.16 });
  const light = spec.bike || spec.small;
  return Object.freeze({
    ...surface,
    traction: light ? 0.62 : surface.traction,
    top: light ? 0.7 : surface.top,
    rollDrag: light ? 0.42 : surface.rollDrag,
    sink: light ? 0.045 : surface.sink,
  });
}

/**
 * One place to ask, for any mode: given the live city's near() tiles, what ground is
 * under (x, z) and what does it do to this vehicle spec. Pure and testable.
 */
export function groundResponse(city, x, z, spec) {
  return responseFor(surfaceAt(city && city.near ? city.near(x, z, 45) : [], x, z), spec);
}
