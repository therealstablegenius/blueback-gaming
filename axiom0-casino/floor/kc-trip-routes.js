/**
 * Directional trips for Kansas City in 3D (Howard, 2026-12-27: "Add a button for
 * stl to kc add a button for kc to stl to Chicago to Oklahoma and then to Kansas
 * City map the route with selected cars vans motorcycles 18 wheeler hovercraft
 * for the trip").
 *
 * The routes are assembled from the frozen interstate route modules — the same
 * MoDOT / OSRM geometry the corridors were built from (i70-route.js, i55-route.js,
 * i35-route.js). Nothing here invents a road: a leg is a route module read forward
 * or backward, and every mileage is the module's own number, summed. The Grand
 * Circuit runs Kansas City → St. Louis → Chicago → Oklahoma City → Kansas City on
 * the interstates this map actually carries: I-70, I-55, I-35, and home on I-35
 * northbound. (I-44 through southwest Missouri is not part of the living map's
 * grid yet, so Chicago → Oklahoma City rides I-55 south, I-70 west and I-35 south
 * — the roads that exist here — rather than a line drawn over unbuilt country.)
 *
 * Also here, pure like kc-boat.js so the tests can drive the numbers: the trip
 * vehicle table, the 18-wheeler's trailer step (kingpin kinematics, the same
 * model diesel-core.js runs its Class 8 rig on), and the hovercraft step.
 */
import { I70_ROUTE } from './i70-route.js';
import { I55_ROUTE } from './i55-route.js';
import { I35_ROUTE } from './i35-route.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------- the cities ---------------- */
export const CITIES = Object.freeze({
  KC: Object.freeze({ key: 'KC', name: 'Kansas City', lat: 39.0998, lon: -94.5783, label: 'Kansas City · City Hall — trip start' }),
  STL: Object.freeze({ key: 'STL', name: 'St. Louis', lat: 38.6332, lon: -90.1994, label: 'St. Louis · Downtown — trip start' }),
  CHI: Object.freeze({ key: 'CHI', name: 'Chicago', lat: 41.8781, lon: -87.6298, label: 'Chicago · The Loop' }),
  OKC: Object.freeze({ key: 'OKC', name: 'Oklahoma City', lat: 35.4676, lon: -97.5164, label: 'Oklahoma City · Downtown' }),
});

/* ---------------- legs from the frozen route modules ---------------- */
// A segment is one route module in one direction: pts are {lon, lat} in travel
// order, miles is the module's own total (its last sampled mile).
const seg = (route, reverse = false) => {
  const pts = route.map(([, lon, lat]) => ({ lon, lat }));
  if (reverse) pts.reverse();
  return { pts, miles: route[route.length - 1][0] };
};
const I70_E = seg(I70_ROUTE), I70_W = seg(I70_ROUTE, true);   // KC <-> St. Louis
const I55_N = seg(I55_ROUTE), I55_S = seg(I55_ROUTE, true);   // St. Louis <-> Chicago
const I35_S = seg(I35_ROUTE), I35_N = seg(I35_ROUTE, true);   // KC <-> Oklahoma City

// A city leg: one named hop of a trip, possibly over several segments.
const leg = (from, to, roads, segments) => ({ from: CITIES[from], to: CITIES[to], roads, segments, miles: segments.reduce((a, s) => a + s.miles, 0) });

/**
 * Assemble a route from city legs: a flat spine of {lat, lon, mile} in travel
 * order (joint points deduplicated), the city nodes with their arrival miles,
 * and the total — every number summed from the route modules, never typed in.
 */
export function buildRoute(key, name, legs) {
  const spine = [];
  const nodes = [];
  let mile = 0;
  legs.forEach((l, li) => {
    if (li === 0) nodes.push({ name: l.from.name, lat: l.from.lat, lon: l.from.lon, atMile: 0 });
    for (const s of l.segments) {
      s.pts.forEach((p, i) => {
        if (i === 0 && spine.length) return; // the joint belongs to the last segment too
        const local = (i / (s.pts.length - 1)) * s.miles;
        spine.push({ lat: p.lat, lon: p.lon, mile: mile + local });
      });
      mile += s.miles;
    }
    nodes.push({ name: l.to.name, lat: l.to.lat, lon: l.to.lon, atMile: mile });
  });
  return Object.freeze({ key, name, legs, nodes, spine, totalMiles: mile, start: legs[0].from });
}

/** The named routes behind the Trip dialog's route buttons. */
export const ROUTES = Object.freeze([
  buildRoute('stl-kc', 'St. Louis → Kansas City', [
    leg('STL', 'KC', 'I-70 west', [I70_W]),
  ]),
  buildRoute('grand-circuit', 'Grand Circuit — Kansas City → St. Louis → Chicago → Oklahoma City → Kansas City', [
    leg('KC', 'STL', 'I-70 east', [I70_E]),
    leg('STL', 'CHI', 'I-55 north', [I55_N]),
    leg('CHI', 'OKC', 'I-55 south · I-70 west · I-35 south', [I55_S, I70_W, I35_S]),
    leg('OKC', 'KC', 'I-35 north', [I35_N]),
  ]),
]);
export const routeByKey = (key) => ROUTES.find((r) => r.key === key) || null;

/** The one-way trips (the Trip dialog's original three), as mapped routes too. */
export function oneWayRoute(key) {
  if (key === 'STL') return buildRoute('kc-stl', 'Kansas City → St. Louis', [leg('KC', 'STL', 'I-70 east', [I70_E])]);
  if (key === 'CHI') return buildRoute('kc-chi', 'Kansas City → Chicago', [leg('KC', 'STL', 'I-70 east', [I70_E]), leg('STL', 'CHI', 'I-55 north', [I55_N])]);
  if (key === 'OKC') return buildRoute('kc-okc', 'Kansas City → Oklahoma City', [leg('KC', 'OKC', 'I-35 south', [I35_S])]);
  return null;
}

/** Where along the route is this lat/lon? Windowed nearest-spine search (the
 *  spine is sampled every quarter mile); widens to a full scan when the window
 *  misses, so a Places jump still lands on the right mile. */
export function routeMileAt(route, lat, lon, hint = 0) {
  const pts = route.spine;
  if (!pts.length) return { index: 0, mile: 0, distM: Infinity };
  const kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 110540;
  const dist = (p) => Math.hypot((p.lon - lon) * kx, (p.lat - lat) * ky);
  const h = clamp(hint, 0, pts.length - 1);
  let best = { index: h, mile: 0, distM: Infinity };
  // The circuit retraces its own roads (out on I-55, back on I-55), so the same
  // ground appears twice in the spine at different miles: an exact distance tie
  // breaks toward the pass nearest the hint, which is the one being driven.
  const scan = (a, b) => { for (let i = Math.max(0, a); i <= Math.min(pts.length - 1, b); i++) { const d = dist(pts[i]); if (d < best.distM - 0.5 || (Math.abs(d - best.distM) <= 0.5 && Math.abs(i - h) < Math.abs(best.index - h))) best = { index: i, mile: pts[i].mile, distM: d }; } };
  scan(best.index - 80, best.index + 80);
  if (best.distM > 3000) { best = { index: 0, mile: 0, distM: Infinity }; scan(0, pts.length - 1); }
  return best;
}

export const formatMiles = (m) => Math.round(m).toLocaleString('en-US');

/* ---------------- the trip vehicles ---------------- */
// One table, five rides. Car and Motorcycle are the garage's own profiles
// (Apex GT, Valkyrie Superbike). The Van is heavier than the car on purpose:
// slower off the line, lazier steering, a longer wheelbase. The 18-Wheeler is
// the heavy class — slowest of all, a 6 m wheelbase, gentle brakes, a wide
// collision radius, and it sinks and bogs on soft ground (kc-terrain-physics
// reads spec.heavy). The Hovercraft is not a Drive vehicle at all: it has its
// own step below and its own mode in kc-3d.js.
export const TRIP_VEHICLES = Object.freeze([
  Object.freeze({ key: 'car', name: 'Car', sub: 'the Apex GT from the garage', kind: 'coupe', color: 0xc8322b, accel: 7, top: 38, steer: 0.55, controls: 'W/S gas and brake · A/D steer · Space hand brake' }),
  Object.freeze({ key: 'van', name: 'Van', sub: 'a high-roof cargo van — heavier, calmer', kind: 'cargo', color: 0xe8e6df, accel: 4.6, top: 30, steer: 0.44, wheelbase: 3.7, controls: 'W/S gas and brake · A/D steer · Space hand brake — a van takes its time turning' }),
  Object.freeze({ key: 'motorcycle', name: 'Motorcycle', sub: 'the Valkyrie Superbike from the garage', kind: 'valkyrie', bike: true, accel: 12, top: 52, steer: 0.42, controls: 'W/S gas and brake · A/D steer · Space hand brake — it leans into the turn' }),
  Object.freeze({ key: 'semi', name: '18-Wheeler', sub: 'a Class 8 tractor and a 53 ft trailer', kind: 'semi', semi: true, heavy: true, accel: 2.6, top: 33, steer: 0.34, wheelbase: 6.0, brake: 8, reverseTop: 4, radius: 2.3, controls: 'W/S gas and brake · A/D steer — wide, slow turns, long stops · Space brake · the trailer swings on its kingpin; interstates and highways are its roads' }),
  Object.freeze({ key: 'hovercraft', name: 'Hovercraft', sub: 'rides its cushion over land and water', hover: true, controls: 'W/S throttle · A/D rudder · shores are a doorway, not a wall — buildings still stop it' }),
]);
export const vehicleByKey = (key) => TRIP_VEHICLES.find((v) => v.key === key) || TRIP_VEHICLES[0];

/* ---------------- the 18-wheeler's trailer ---------------- */
// Kingpin kinematics, the same model diesel-core.js runs: the trailer's heading
// chases the tractor's through the hitch angle, at a rate set by the speed over
// the kingpin-to-axle distance. Fold the hitch past the jackknife angle and the
// rig stops — it never crashes; kc-3d.js eases the trailer straight while the
// rig stands, so a driver can always recover by easing forward.
export const SEMI = Object.freeze({ kingpinBack: 4.6, trailerAxleBack: 12.3, trailerLen: 16.15, jackknife: 1.25 });

export function newTrailer(yaw = 0) { return { yaw, jackknifed: false }; }

/** rig: the tractor's {x, z, yaw, v} (Drive's state). Returns the trailer state. */
export function stepTrailer(tr, rig, dt) {
  const rel = wrap(rig.yaw - tr.yaw);
  if (Math.abs(rel) > SEMI.jackknife) return { yaw: tr.yaw, jackknifed: true };
  const yaw = wrap(tr.yaw + (rig.v / SEMI.trailerAxleBack) * Math.sin(rel) * dt);
  return { yaw, jackknifed: Math.abs(wrap(rig.yaw - yaw)) > SEMI.jackknife };
}

/** Where the fifth wheel sits, behind the tractor's origin along its heading. */
export const kingpinOf = (rig) => ({ x: rig.x - Math.sin(rig.yaw) * SEMI.kingpinBack, z: rig.z - Math.cos(rig.yaw) * SEMI.kingpinBack });

/* ---------------- the hovercraft ---------------- */
// A hovercraft rides a cushion of air, so the ground rules change: it crosses
// the shoreline the boat beaches on, because its surface is whatever is under
// the skirt — the tile service's real water where there is water, the terrain
// where there is land. It is slower over land (skirt drag, and the same
// MLS-MPM-informed surface model the rest of the map drives on says soft ground
// costs speed) and quicker over water. Buildings still stop it: the skirt
// catches, the craft holds, and S backs it off. No invisible walls, no crashes.
export const HOVER = Object.freeze({ topWater: 17, topLand: 9.5, reverse: 3, accel: 3.4, turn: 0.75, cushion: 0.55 });

export function newHover(x, z, yaw = 0) { return { x, z, yaw, v: 0, y: null, kind: null, held: false, bumped: false }; }

/**
 * One step. input: { ahead: -1..1, turn: -1..1 }.
 * surface(x, z) → { y, kind: 'water' | 'land' } or null where nothing is loaded
 * (the craft holds its cushion and waits — a streaming gap is not a wall).
 * blocked(x, z) → true where a building stands: the skirt catches there.
 */
export function stepHover(h, input, dt, surface, blocked) {
  const here = surface(h.x, h.z);
  const top = here && here.kind === 'water' ? HOVER.topWater : HOVER.topLand;
  const ask = input.ahead > 0 ? input.ahead * top : input.ahead * HOVER.reverse;
  let v = h.v + clamp(ask - h.v, -HOVER.accel * (input.ahead < 0 ? 2.4 : 1) * dt, HOVER.accel * dt);
  if (!input.ahead) v *= Math.exp(-dt * (here && here.kind === 'water' ? 0.35 : 0.85)); // skirt drag, worse over land
  const yaw = h.yaw + input.turn * HOVER.turn * dt * Math.min(1, Math.abs(v) / 3 + 0.35) * (v < 0 ? -1 : 1);
  const nx = h.x + Math.sin(yaw) * v * dt, nz = h.z + Math.cos(yaw) * v * dt;
  const s = surface(nx, nz);
  if (!s) return { ...h, yaw, v: 0, held: true, bumped: false };
  if (blocked && blocked(nx, nz)) return { ...h, yaw, v: 0, y: here ? here.y : h.y, kind: here ? here.kind : h.kind, held: false, bumped: true };
  return { x: nx, z: nz, yaw, v, y: s.y, kind: s.kind, held: false, bumped: false };
}
