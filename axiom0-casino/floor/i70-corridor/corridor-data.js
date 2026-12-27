// Blueback SimKit — I-70 KCMO<->STL corridor: THE shared dataset.
//
// Single source of truth for the corridor. I-70 Run, the KCMO-STL bridge
// sim, and any future consumer draw route, towns, stops and speed zones
// from HERE — no divergent copies (duplicate-deletion discipline,
// standards Cycle 10). The exit/milepost facts are transcribed from the
// game's own proven dataset (floor/i70-exits.js, itself sourced from the
// MoDOT/Wikipedia exit list) and the centerline from floor/i70-route.js
// (MoDOT RoadsDynamic measured travelways, retrieved 2026-12-22). When
// this package lands in the repo, corridor-data.js RE-EXPORTS those two
// modules instead of carrying transcribed copies — see INTEGRATION.md.
// Town lat/lon below are interpolated from that measured centerline at
// each town's exit milepost (computed 2026-12-27), so every anchor sits
// on the road, not beside it.
//
// Citizens named anywhere in this package are fictional semi-soul
// citizens (statistical, wake-on-talk). Places are real; people are not.

export const CORRIDOR = Object.freeze({
  id: 'i70-kcmo-stl',
  name: 'Interstate 70 — Kansas City to St. Louis',
  lengthMi: 250.06,
  mileToM: 1609.344,
  // ENU anchors for the two city maps this corridor docks to. KC matches
  // the shared-maps layer origin exactly (one origin rule travels).
  kcEnuOrigin: Object.freeze({ lat: 39.0997, lon: -94.5786, groundM: 273.50 }),
  stlEnuOrigin: Object.freeze({ lat: 38.6458, lon: -90.1785, groundM: 138.0 }), // downtown STL, mile 250.06 endpoint of the measured centerline
  routeSource: Object.freeze({
    authority: 'Missouri Department of Transportation',
    layer: 'RoadsDynamic MapServer/1 (measured eastbound+westbound travelways)',
    retrieved: '2026-12-22',
    gameModule: 'floor/i70-route.js (I70_ROUTE, routeAtMile)',
    exitsModule: 'floor/i70-exits.js (EXITS, STOPS, RIVERS)',
  }),
});

// [mile, exit, town, lat, lon] — mileposts/exits per i70-exits.js STOPS;
// lat/lon interpolated from the measured centerline (see header).
export const TOWNS = Object.freeze([
  [2.94, '3A', 'Kansas City', 39.09619, -94.56484, 'kc'],
  [4.42, '4B', 'Kansas City · 18th St', 39.09260, -94.54330, 'kc'],
  [12.60, '12', 'Independence', 39.04603, -94.41546, null],
  [20.39, '20', 'Blue Springs', 39.03028, -94.27219, null],
  [28.17, '28', 'Oak Grove', 39.01629, -94.12902, null],
  [36.99, '37', 'Odessa', 39.00849, -93.96569, null],
  [49.39, '49', 'Higginsville', 39.00086, -93.73548, null],
  [58.57, '58', 'Concordia', 38.99193, -93.56794, null],
  [66.89, '66', 'Sweet Springs', 38.97701, -93.41517, null],
  [78.17, '78', 'Marshall Jct · Sedalia', 38.96201, -93.20755, null],
  [98.00, '98', 'Arrow Rock', 38.93516, -92.84667, null],
  [101.78, '101', 'Boonville', 38.93571, -92.77650, null],
  [115.51, '115', 'Rocheport', 38.96699, -92.53362, null],
  [126.55, '126', 'Columbia', 38.96907, -92.33363, 'como'],
  [128.89, '128A', 'Jefferson City (US 63 S)', 38.97120, -92.29700, 'jc'],
  [147.96, '148', 'Kingdom City · Fulton', 38.94432, -91.94085, null],
  [161.32, '161', 'Williamsburg', 38.91136, -91.70035, null],
  [174.98, '175', 'Hermann turnoff · New Florence', 38.89945, -91.45595, null],
  [193.48, '193', 'Warrenton', 38.82109, -91.13880, null],
  [198.96, '199', 'Wright City', 38.82832, -91.03924, null],
  [208.23, '208', 'Wentzville', 38.81000, -90.87526, null],
  [217.76, '217', "O'Fallon", 38.80242, -90.70059, null],
  [222.10, '222', 'St. Peters', 38.79982, -90.62067, null],
  [228.28, '228', 'St. Charles', 38.77700, -90.51214, null],
  [235.63, '235C', 'Lambert Airport · KSTL', 38.74310, -90.38602, 'stl'],
  [247.22, '247', 'St. Louis · Grand Blvd', 38.65200, -90.21400, 'stl'],
  [249.34, '249B', 'St. Louis · Downtown', 38.64516, -90.18971, 'stl'],
].map(r => Object.freeze({ mile: r[0], exit: r[1], name: r[2], lat: r[3], lon: r[4], city: r[5] })));

// River crossings on the corridor itself (per i70-exits.js RIVERS).
export const RIVER_CROSSINGS = Object.freeze([
  Object.freeze({ mile: 114.71, name: 'Missouri River — Lance Corporal Leon Deraps I-70 Bridge (Rocheport)', widthMi: 0.35 }),
  Object.freeze({ mile: 230.13, name: 'Missouri River — Blanchette Memorial Bridge (St. Charles)', widthMi: 0.30 }),
]);

// Rest areas: mileposts approximate (flagged, not surveyed) — placed at
// real I-70 Missouri rest-area corridors; confidence rides in the data.
export const REST_STOPS = Object.freeze([
  Object.freeze({ mile: 62.0, name: 'Concordia Rest Area', side: 'both', confidence: 'approximate' }),
  Object.freeze({ mile: 104.0, name: 'Boonville Rest Area', side: 'both', confidence: 'approximate' }),
  Object.freeze({ mile: 158.0, name: 'Mineola Rest Area', side: 'both', confidence: 'approximate' }),
  Object.freeze({ mile: 197.0, name: 'Wright City Rest Area', side: 'both', confidence: 'approximate' }),
]);

// Posted-limit model (mph): metro bookends 60, rural 70, STL approach 65.
// A stated model for the sim, transcribed into corridor-config.js's sheet.
export const SPEED_ZONES = Object.freeze([
  Object.freeze({ fromMi: 0.0, toMi: 18.0, mph: 60, note: 'KC metro' }),
  Object.freeze({ fromMi: 18.0, toMi: 225.0, mph: 70, note: 'rural Missouri' }),
  Object.freeze({ fromMi: 225.0, toMi: 238.0, mph: 65, note: 'St. Charles / STL approach' }),
  Object.freeze({ fromMi: 238.0, toMi: 250.06, mph: 60, note: 'STL metro' }),
]);

export const LENGTH_M = CORRIDOR.lengthMi * CORRIDOR.mileToM;

export function speedLimitAt(mile) {
  for (const z of SPEED_ZONES) if (mile >= z.fromMi && mile < z.toMi) return z.mph;
  return 70;
}
export function townAtMile(mile, tolMi = 0.75) {
  let best = null, bd = Infinity;
  for (const t of TOWNS) { const d = Math.abs(t.mile - mile); if (d < bd) { bd = d; best = t; } }
  return bd <= tolMi ? best : null;
}
