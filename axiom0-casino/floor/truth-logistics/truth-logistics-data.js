// Blueback SimKit — Truth Logistics: company, hubs and routes dataset.
//
// Single source of truth for the in-world trucking company Howard ordered
// 2026-12-27: an Oklahoma-based carrier, 200 Freightliner-class tractors
// in the repo's Truth livery (black-and-gold; livery reference art:
// truth-and-i70/assets/truth-logistics-rig-i70.webp), hubs in Chicago,
// Kansas City and St. Louis, HQ in Oklahoma City.
//
// Company name: TRUTH LOGISTICS — the name carried on the repo's own rig
// art and the truth-and-i70 pack README ("haul I-70 across Missouri for
// Truth Logistics"). No other carrier name exists on the repo rigs.
//
// PLACEMENT REFINEMENT [BUILD-COMPLETED, 2026-12-28]: hub anchors below
// were verified against the live map by the church/precinct method —
// live tiles from /api/kc/tile/{c}/{r} decoded with the game's own
// kc-grid.js (decodeTile + fillAddresses), yard AABB tested against
// every FEMA footprint, made house and street margin. Three of Howard's
// four original anchors took buildings or a street inside the yard and
// were re-sited inside the same freight district:
//   KC  39.1492,-94.6118  -> 39.14911,-94.60868 (270 m E; Fairfax Trfy
//       crossed the original yard; 6 footprint hits -> 0, margin 11.0 m)
//   STL 38.7783,-90.4783  -> 38.77830,-90.47853 (20 m W; 1 hit -> 0)
//   OKC 35.4089,-97.4847  -> 35.40890,-97.46649 (1,575 m E, same
//       latitude; the original anchor takes 4 footprint hits in the
//       full 420x260 yard and NO clear full-size lot exists within
//       +/-950 m of it. A first pass fell back to a trimmed yard
//       (360x225 m / 84 stalls at 35.40268,-97.48713); Howard called
//       the trim on 2026-12-28 ("Can you fix it") and a wider search
//       the same day — lattice over the whole junction district, zero
//       clears inside 1.2 km, first clears at ~1.6 km — found this
//       lot: a vacant superblock between Empire Blvd and S Madera
//       Blvd (SE 55th-58th), east of I-35. Howard's 420x260 m /
//       110-stall spec is RESTORED IN FULL: 0 footprint hits
//       (nearest edge 23.8 m), street margin +51.8 m, 0 addresses
//       inside the yard, no missing tile data. Re-test also showed
//       the trimmed fallback lot itself FAILS the street test under
//       exact segment geometry — Crossroads Blvd and Jody St cross
//       it — so the trim was never a sound fallback. Evidence:
//       integration report section 2A.)
//   CHI 41.4910,-88.1527 unchanged — clears as specced (0 hits, nearest
//       footprint 57.4 m). Note: cityAt() classifies Joliet as CORRIDOR
//       (the I-55 band), not CHI; the anchor is on-grid via that band.
// Full evidence: goals/blueback-gaming-casino/files/
// truth-logistics-review-update-2026-12-28.md
//
// Places are real; people are fictional semi-soul citizens (statistical,
// wake-on-talk) drawn from each city's population process — the same
// honesty rule as the corridor package.
//
// Trailer signage: trailer side panels are a SIGNAGE SURFACE under the
// standing in-game rotation (bb-campaign.js): Howard Rice Media pack
// 00:00–12:00 CT, campaign pack (campaign-hr/) 12:00–24:00 CT, inside
// games only. The fleet module never hard-codes campaign creative; it
// asks bb-campaign for the trailer banner skin (bannerSkin). The Truth
// livery is the fleet's base identity and is what shows on the tractor,
// the trailer nose and tail, and whenever the rotation pack is off.

export const COMPANY = Object.freeze({
  name: 'Truth Logistics',
  legal: 'Truth Logistics, LLC',
  hqCity: 'okc',
  founded: 'Oklahoma City, Oklahoma',
  livery: Object.freeze({
    name: 'Truth black-and-gold',
    cab: 0x0a0a0c,          // black tractor
    stripe: 0xc99700,       // gold band (matches rig art)
    trailer: 0x101014,      // black trailer body
    lettering: 0xd8b13a,    // gold lettering
    referenceArt: 'truth-and-i70/assets/truth-logistics-rig-i70.webp',
  }),
  signage: Object.freeze({
    surface: 'trailer-side-banner',
    system: 'bb-campaign',           // existing rotation loader, floor/bb-campaign.js
    skinExport: 'bannerSkin',        // the loader's own trailer/banner material API
    rotation: 'HRM pack 00:00-12:00 CT / campaign pack 12:00-24:00 CT, in-game only',
    packDirs: Object.freeze({ hrm: './campaign/', campaign: './campaign-hr/' }),
  }),
});

// Trailer configurations — Howard's spec (2026-12-27): "Double and triple
// bottom even mix with single trailer." Bottom = the trailer set behind
// the tractor (a "bottom" in doubles/triples slang is one pup + dolly).
// Even thirds across the 200-unit roster AND across the on-road subset.
export const CONFIGS = Object.freeze({
  single: Object.freeze({
    id: 'single', label: 'Single', trailers: 1,
    trailerLenM: 16.15,                 // one 53 ft van
    dollyCount: 0,
    totalLenM: 22.9,                    // tractor 7.3 + gap + 53 ft van
    accel: 1.05, brake: 4.2, desiredFactor: 0.94,   // corridor semi-class dynamics
    turnFactor: 1.0,                    // relative off-tracking / turning allowance
  }),
  double: Object.freeze({
    id: 'double', label: 'Doubles', trailers: 2,
    trailerLenM: 8.69,                  // two 28.5 ft pups
    dollyCount: 1,                      // one converter dolly between pups
    totalLenM: 31.6,
    accel: 0.92, brake: 3.9, desiredFactor: 0.92,
    turnFactor: 0.82,
  }),
  triple: Object.freeze({
    id: 'triple', label: 'Triples', trailers: 3,
    trailerLenM: 8.69,                  // three 28.5 ft pups
    dollyCount: 2,
    totalLenM: 41.9,
    accel: 0.82, brake: 3.6, desiredFactor: 0.90,
    turnFactor: 0.68,
  }),
});
export const CONFIG_ORDER = Object.freeze(['single', 'double', 'triple']);
// 200 units, even thirds: 67 single / 67 double / 66 triple.
export const CONFIG_COUNTS = Object.freeze({ single: 67, double: 67, triple: 66 });

// Hubs. Anchors are real industrial/freight districts on the interstates
// the routes use; footprint is the yard AABB the city maps reserve, in
// metres, following the KC-3D tile convention (colliders as AABBs,
// minX/maxX/minZ/maxZ in local ENU metres about the anchor).
export const HUBS = Object.freeze({
  okc: Object.freeze({
    id: 'okc', city: 'Oklahoma City, Oklahoma', role: 'Headquarters & Central Terminal',
    // I-35 / I-240 junction freight district, south OKC — the junction of
    // I-35 (KC), I-40 (east-west) and the I-44 Turner corridor to St. Louis
    // is why HQ sits in Oklahoma City: all four other hubs are one
    // interstate day from this yard. The yard itself sits east of I-35
    // on the district's vacant superblock between Empire Blvd and
    // S Madera Blvd (SE 55th–58th); Howard's original west-side anchor
    // takes 4 buildings inside the full yard (see the header note).
    lat: 35.4089, lon: -97.46649, near: 'Empire Blvd / S Madera Blvd, east of I-35, Oklahoma City, OK',
    dockDoors: 48, yardStalls: 110, rosterHome: 80,
    footprintM: Object.freeze({ w: 420, d: 260 }),
  }),
  kc: Object.freeze({
    id: 'kc', city: 'Kansas City, Kansas', role: 'Hub — Kansas City',
    // Fairfax industrial district, KCK (I-70 / I-635), the city's heavy
    // freight cluster, minutes from the downtown KC map origin.
    lat: 39.14911, lon: -94.60868, near: 'Fairfax District, I-70 / I-635, Kansas City, KS',
    dockDoors: 28, yardStalls: 60, rosterHome: 45,
    footprintM: Object.freeze({ w: 320, d: 200 }),
  }),
  stl: Object.freeze({
    id: 'stl', city: 'St. Louis, Missouri', role: 'Hub — St. Louis',
    // Earth City freight district at I-70 / I-270, the STL region's
    // largest trucking cluster, on the corridor's west-side approach.
    lat: 38.77830, lon: -90.47853, near: 'Earth City, I-70 / I-270, St. Louis, MO',
    dockDoors: 24, yardStalls: 55, rosterHome: 40,
    footprintM: Object.freeze({ w: 300, d: 190 }),
  }),
  chi: Object.freeze({
    id: 'chi', city: 'Chicago, Illinois', role: 'Hub — Chicago',
    // Joliet / I-55 freight corridor (CenterPoint intermodal district),
    // the Chicago region's truck terminal cluster, at the end of I-55.
    lat: 41.4910, lon: -88.1527, near: 'I-55 / I-80, Joliet, IL (Chicago hub)',
    dockDoors: 20, yardStalls: 45, rosterHome: 35,
    footprintM: Object.freeze({ w: 280, d: 180 }),
  }),
});
export const HUB_ORDER = Object.freeze(['okc', 'kc', 'stl', 'chi']);

// Inter-hub routes on the real corridors. Lengths are interstate
// centreline miles between the hub anchors (stated model values, the
// same standard as corridor-data.js: KC-STL reuses the measured
// corridor length 250.06 mi exactly).
export const ROUTES = Object.freeze([
  Object.freeze({ id: 'okc-kc',  from: 'okc', to: 'kc',  highway: 'I-35',            lengthMi: 353.0, limitMph: 70 }),
  Object.freeze({ id: 'kc-stl',  from: 'kc',  to: 'stl', highway: 'I-70',            lengthMi: 250.06, limitMph: 70, corridor: 'i70-kcmo-stl' }),
  Object.freeze({ id: 'stl-chi', from: 'stl', to: 'chi', highway: 'I-55',            lengthMi: 296.0, limitMph: 70 }),
  Object.freeze({ id: 'okc-stl', from: 'okc', to: 'stl', highway: 'I-44',            lengthMi: 500.0, limitMph: 70 }),
  Object.freeze({ id: 'kc-chi',  from: 'kc',  to: 'chi', highway: 'I-35 / I-80',     lengthMi: 509.0, limitMph: 70 }),
  Object.freeze({ id: 'okc-chi', from: 'okc', to: 'chi', highway: 'I-44 / I-55',     lengthMi: 796.0, limitMph: 70 }),
]);
export const routeBetween = (a, b) => ROUTES.find((r) => (r.from === a && r.to === b) || (r.from === b && r.to === a)) || null;
// Routes out of a hub, for dispatch.
export const routesFrom = (hub) => ROUTES.filter((r) => r.from === hub || r.to === hub);
