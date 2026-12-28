/**
 * Route 66 as trips of the living map (Howard, 2026-12-28: "Create a Route 66
 * end to end driving experience leaving from Chicago leaving from stl leaving
 * from Kansas City") — assembled with the Trip system's own machinery
 * (kc-trip-routes.js: buildRoute, routeMileAt, formatMiles), never a second
 * implementation. The spine is us66-route.js, the frozen OSRM centerline of
 * the drivable modern shadow (I-55 / I-44 / I-40 / I-15 / I-10); every mileage
 * below is that module's own number, sliced at its towns.
 *
 * The three starts Howard named: Chicago (the true eastern terminus),
 * St. Louis, and Kansas City. Kansas City is NOT a Route 66 town — its route
 * runs 157.02 mi down the I-49 joiner (us66-join-route.js) and joins the
 * Mother Road at Joplin, and the route says so in its name and its first leg.
 * The Kansas segment (Joplin-Galena-Baxter Springs-Miami, the historic
 * alignment itself) is a fourth, shorter route out of Joplin.
 */
import { buildRoute, CITIES } from './kc-trip-routes.js';
import { US66_ROUTE, US66_TOWNS, US66_KS_SEGMENT, US66_KS_TOWNS } from './us66-route.js';
import { US66_JOIN_ROUTE, US66_JOIN_SOURCE } from './us66-join-route.js';

// US66_TOWNS runs westbound: 0 Chicago · 1 Joliet · 2 Springfield IL ·
// 3 St. Louis · 4 Springfield MO · 5 Joplin · 6 Miami · 7 Tulsa ·
// 8 Oklahoma City · 9 Amarillo · 10 Adrian · 11 Tucumcari · 12 Santa Rosa ·
// 13 Albuquerque · 14 Gallup · 15 Holbrook · 16 Winslow · 17 Flagstaff ·
// 18 Seligman · 19 Kingman · 20 Needles · 21 Barstow · 22 San Bernardino ·
// 23 Santa Monica. Legs are named by index because the road has two
// Springfields and means both of them.
const cityOf = (t) => Object.freeze({ key: 'r66-' + t.name.toLowerCase().replace(/[^a-z]+/g, '-') + '-' + t.state.toLowerCase(), name: `${t.name}, ${t.state}`, lat: t.lat, lon: t.lon, label: `Route 66 · ${t.name}, ${t.state}` });

/** One segment of a frozen route module between two mile marks (samples are
 *  exact quarter miles, and town mileages are sample mileages, so slices meet
 *  at shared samples — buildRoute deduplicates the joints). */
const slice = (route, fromMile, toMile) => {
  const pts = route.filter(([m]) => m >= fromMile - 1e-9 && m <= toMile + 1e-9);
  return { pts: pts.map(([, lon, lat]) => ({ lon, lat })), miles: pts[pts.length - 1][0] - pts[0][0] };
};
const whole = (route) => ({ pts: route.map(([, lon, lat]) => ({ lon, lat })), miles: route[route.length - 1][0] });

/** [fromTownIndex, toTownIndex, road name] — the Mother Road's legs westbound. */
const LEGS = [
  [0, 3, 'I-55 south — the road out of Chicago'],
  [3, 4, 'I-44 west — Missouri opens up'],
  [4, 5, 'I-44 west'],
  [5, 7, 'I-44 west — through Miami to Tulsa'],
  [7, 8, 'I-44 west — the Turner Turnpike'],
  [8, 9, 'I-40 west — the Panhandle'],
  [9, 11, 'I-40 west'],
  [11, 13, 'I-40 west — through Santa Rosa'],
  [13, 14, 'I-40 west'],
  [14, 17, 'I-40 west — through Holbrook and Winslow'],
  [17, 19, 'I-40 west — through Seligman'],
  [19, 21, 'I-40 west — the Mojave, through Needles'],
  [21, 22, 'I-15 south — down Cajon Pass'],
  [22, 23, 'I-10 west — Los Angeles to the ocean'],
];
const legAt = (i) => { const [a, b, roads] = LEGS[i]; return { from: cityOf(US66_TOWNS[a]), to: cityOf(US66_TOWNS[b]), roads, miles: +(US66_TOWNS[b].miles - US66_TOWNS[a].miles).toFixed(2), segments: [slice(US66_ROUTE, US66_TOWNS[a].miles, US66_TOWNS[b].miles)] }; };
/** Legs from a town index westward to Santa Monica. */
const legsFrom = (townIndex) => LEGS.map((l, i) => [l, i]).filter(([l]) => l[0] >= townIndex).map(([, i]) => legAt(i));

/** The stops of a route in the route's own miles: every town on the road, so
 *  the progress readout can name the next town, not just the next city. */
const stopsOf = (towns) => towns.map((t) => Object.freeze({ name: t.name, state: t.state, lat: t.lat, lon: t.lon, atMile: t.miles }));

const JOPLIN = US66_TOWNS[5], ST_LOUIS = US66_TOWNS[3];

const END_OF_TRAIL = 'Santa Monica Pier — the End of the Trail. The sign is over the pier entrance, the Pacific is in front of you, and the Mother Road is behind you: every mile of it driven. The gold line stays drawn until you end the trip in the Trip menu.';

export const US66_ROUTES = Object.freeze([
  Object.freeze({ ...buildRoute('us66-chicago', 'Route 66 — Chicago → Santa Monica, end to end', legsFrom(0)), startName: 'Chicago', stops: stopsOf(US66_TOWNS), endLine: END_OF_TRAIL }),
  Object.freeze({ ...buildRoute('us66-stl', 'Route 66 — St. Louis → Santa Monica, end to end', legsFrom(3)), startName: 'St. Louis', stops: stopsOf(US66_TOWNS.slice(3).map((t) => ({ ...t, miles: t.miles - ST_LOUIS.miles }))), endLine: END_OF_TRAIL }),
  Object.freeze({
    ...buildRoute('us66-kc', 'Route 66 — Kansas City → Santa Monica (Kansas City joins the Mother Road at Joplin)', [
      { from: CITIES.KC, to: cityOf(JOPLIN), roads: 'I-49 south — the joiner: Kansas City is not a Route 66 town; the Mother Road is joined at Joplin', miles: US66_JOIN_SOURCE.totalMiles, segments: [whole(US66_JOIN_ROUTE)] },
      ...legsFrom(5),
    ]),
    startName: 'Kansas City',
    stops: stopsOf([{ name: 'Kansas City', state: 'MO', lat: CITIES.KC.lat, lon: CITIES.KC.lon, miles: 0 },
      ...US66_TOWNS.slice(5).map((t) => ({ ...t, miles: t.miles - JOPLIN.miles + US66_JOIN_SOURCE.totalMiles }))]),
    endLine: END_OF_TRAIL,
  }),
]);

/** The Kansas segment: 13 of the road's miles are Kansas's — the historic
 *  alignment itself, out of Joplin through Galena and Baxter Springs to Miami. */
export const US66_KS_ROUTE = Object.freeze({
  ...buildRoute('us66-kansas-segment', 'Route 66 — the Kansas segment: Joplin → Galena → Baxter Springs → Miami', [0, 1, 2].map((i) => ({
    from: cityOf(US66_KS_TOWNS[i]), to: cityOf(US66_KS_TOWNS[i + 1]),
    roads: ['the historic alignment — KS-66 through Galena', 'the historic alignment — US-69A to Baxter Springs', 'the historic alignment — US-69A south to Miami'][i],
    miles: +(US66_KS_TOWNS[i + 1].miles - US66_KS_TOWNS[i].miles).toFixed(2),
    segments: [slice(US66_KS_SEGMENT, US66_KS_TOWNS[i].miles, US66_KS_TOWNS[i + 1].miles)],
  }))),
  startName: 'Joplin',
  stops: stopsOf(US66_KS_TOWNS),
  endLine: 'Miami, Oklahoma — the Kansas segment is behind you: 13 miles of the Mother Road are Kansas\u2019s, and you drove the alignment itself. The gold line stays drawn until you end the trip in the Trip menu.',
});

export const us66RouteByKey = (key) => key === US66_KS_ROUTE.key ? US66_KS_ROUTE : US66_ROUTES.find((r) => r.key === key) || null;
