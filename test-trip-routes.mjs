// Directional trips for KC-3D (Howard, 2026-12-27: "Add a button for stl to kc
// add a button for kc to stl to Chicago to Oklahoma and then to Kansas City map
// the route with selected cars vans motorcycles 18 wheeler hovercraft for the
// trip"). The route module is pure: these tests assemble the routes from the
// frozen interstate modules and check every number against them, drive the
// trailer and the hovercraft through their steps, and pin the wiring in
// kc-3d.js / kc-3d.html / build-casino.mjs so the feature cannot quietly fall
// out of the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'trips-'));
const floor = async (n) => { writeFileSync(join(dir, n + '.mjs'), readFileSync(`axiom0-casino/floor/${n}.js`, 'utf8')); return import(pathToFileURL(join(dir, n + '.mjs')).href); };
// the route modules import nothing, but kc-trip-routes imports them by relative
// .js path — stage the set as .mjs and point its imports at the staged names.
for (const n of ['i70-route', 'i55-route', 'i35-route']) writeFileSync(join(dir, n + '.mjs'), readFileSync(`axiom0-casino/floor/${n}.js`, 'utf8'));
writeFileSync(join(dir, 'kc-trip-routes.mjs'), readFileSync('axiom0-casino/floor/kc-trip-routes.js', 'utf8').replaceAll(/-route\.js'/g, "-route.mjs'"));
const T = await import(pathToFileURL(join(dir, 'kc-trip-routes.mjs')).href);
const I70 = await floor('i70-route'), I55 = await floor('i55-route'), I35 = await floor('i35-route');
const kc3d = readFileSync('axiom0-casino/floor/kc-3d.js', 'utf8');
const kcHtml = readFileSync('axiom0-casino/floor/kc-3d.html', 'utf8');
const build = readFileSync('deploy/build-casino.mjs', 'utf8');

const i70mi = I70.I70_ROUTE[I70.I70_ROUTE.length - 1][0];
const i55mi = I55.I55_ROUTE[I55.I55_ROUTE.length - 1][0];
const i35mi = I35.I35_ROUTE[I35.I35_ROUTE.length - 1][0];

test('routes: St. Louis → Kansas City is the I-70 module read westbound, at its own mileage', () => {
  const r = T.routeByKey('stl-kc');
  assert.ok(r, 'route exists');
  assert.equal(r.legs.length, 1);
  assert.ok(Math.abs(r.totalMiles - i70mi) < 1e-9, `total is the module's ${i70mi}, got ${r.totalMiles}`);
  assert.equal(r.start.name, 'St. Louis');
  const first = r.spine[0], last = r.spine[r.spine.length - 1];
  assert.ok(Math.abs(first.lon - -90.1994) < 0.25 && Math.abs(first.lat - 38.6332) < 0.25, 'spine starts at St. Louis');
  assert.ok(Math.abs(last.lon - -94.6074) < 0.05 && Math.abs(last.lat - 39.1089) < 0.05, 'spine ends where the I-70 module ends, in Kansas City');
  assert.ok(r.spine.every((p, i) => i === 0 || p.mile >= r.spine[i - 1].mile), 'spine miles never run backward');
});

test('routes: the Grand Circuit visits KC → STL → Chicago → OKC → KC and totals the modules’ own miles', () => {
  const r = T.routeByKey('grand-circuit');
  assert.deepEqual(r.nodes.map((n) => n.name), ['Kansas City', 'St. Louis', 'Chicago', 'Oklahoma City', 'Kansas City']);
  const expect = 2 * (i70mi + i55mi + i35mi); // out on I-70/I-55/I-35, home the same roads reversed
  assert.ok(Math.abs(r.totalMiles - expect) < 1e-6, `circuit total ${r.totalMiles} = 2×(${i70mi}+${i55mi}+${i35mi}) = ${expect}`);
  assert.deepEqual(r.legs.map((l) => l.miles.toFixed(2)), [i70mi.toFixed(2), i55mi.toFixed(2), (i55mi + i70mi + i35mi).toFixed(2), i35mi.toFixed(2)]);
  // the spine is continuous along each module (quarter-mile samples); the only
  // longer steps are the two downtown seams where one module's anchor hands off
  // to the next (St. Louis: I-70's end to I-55's start; Kansas City: I-70's start
  // to I-35's start) — the ribbon draws those as the downtown connectors they are.
  for (let i = 1; i < r.spine.length; i++) {
    const a = r.spine[i - 1], b = r.spine[i];
    const d = Math.hypot((b.lon - a.lon) * 88, (b.lat - a.lat) * 111); // rough km per degree here
    assert.ok(d < 3.2, `spine joint ${i} jumps ${d.toFixed(2)} km`);
  }
  assert.equal(r.nodes[4].atMile, r.totalMiles, 'the last node is the finish');
});

test('routes: the one-way trips are mapped routes with the modules’ totals', () => {
  assert.ok(Math.abs(T.oneWayRoute('STL').totalMiles - i70mi) < 1e-9);
  assert.ok(Math.abs(T.oneWayRoute('CHI').totalMiles - (i70mi + i55mi)) < 1e-9, 'Chicago rides I-70 then I-55');
  assert.ok(Math.abs(T.oneWayRoute('OKC').totalMiles - i35mi) < 1e-9);
  assert.equal(T.oneWayRoute('NOWHERE'), null);
});

test('routes: progress tracks the pass being driven — the circuit retraces its own roads', () => {
  const r = T.routeByKey('grand-circuit');
  const start = T.routeMileAt(r, r.spine[0].lat, r.spine[0].lon, 0);
  assert.ok(start.mile < 0.3 && start.distM < 50, 'a cold start reads mile zero at the start');
  // the same I-55 ground appears twice in the spine: northbound (mile ~350) and
  // southbound on the way to Oklahoma (mile ~756). With the hint where the drive
  // actually is, progress resolves to the pass being driven — both ways.
  const north = r.spine.reduce((acc, p, i) => (Math.abs(p.mile - 350) < Math.abs(r.spine[acc].mile - 350) ? i : acc), 0);
  const south = r.spine.reduce((acc, p, i) => (i > north && Math.abs(p.lat - r.spine[north].lat) < 1e-9 && Math.abs(p.lon - r.spine[north].lon) < 1e-9 ? i : acc), -1);
  assert.ok(south > north, 'the twin point exists on the return pass');
  const pN = T.routeMileAt(r, r.spine[north].lat, r.spine[north].lon, north);
  assert.ok(Math.abs(pN.mile - r.spine[north].mile) < 0.3, `northbound pass: ${pN.mile} vs ${r.spine[north].mile}`);
  const pS = T.routeMileAt(r, r.spine[south].lat, r.spine[south].lon, south);
  assert.ok(Math.abs(pS.mile - r.spine[south].mile) < 0.3, `southbound pass: ${pS.mile} vs ${r.spine[south].mile}`);
  const off = T.routeMileAt(r, r.spine[north].lat + 0.5, r.spine[north].lon, north);
  assert.ok(off.distM > 3000, 'half a degree off the line reads as off-route');
});

test('vehicles: five rides, class-true profiles', () => {
  assert.deepEqual(T.TRIP_VEHICLES.map((v) => v.key), ['car', 'van', 'motorcycle', 'semi', 'hovercraft']);
  const [car, van, bike, semi, hover] = T.TRIP_VEHICLES;
  assert.ok(van.accel < car.accel && van.top < car.top && van.wheelbase > (car.wheelbase ?? 2.8), 'the van is heavier and calmer than the car');
  assert.equal(bike.bike, true, 'the motorcycle is a bike in Drive’s terms');
  assert.ok(semi.accel < van.accel && semi.wheelbase > van.wheelbase && semi.brake < 14 && semi.radius > 1.3 && semi.heavy, 'the 18-wheeler is the heavy class: slow, long, gentle brakes, wide, sinks on soil');
  assert.equal(hover.hover, true, 'the hovercraft is its own mode, not a Drive spec');
  for (const v of T.TRIP_VEHICLES) assert.ok(v.controls && v.controls.length > 10, `${v.key} carries its controls line`);
});

test('trailer: it follows the kingpin straight, swings in a turn, and jackknifes past the fold', () => {
  const rig = { x: 0, z: 0, yaw: 0, v: 20 };
  let tr = T.newTrailer(0);
  for (let t = 0; t < 10; t += 0.05) { rig.z += rig.v * 0.05; tr = T.stepTrailer(tr, rig, 0.05); }
  assert.ok(Math.abs(tr.yaw) < 1e-9 && !tr.jackknifed, 'straight running keeps the trailer true');
  const kp = T.kingpinOf(rig);
  assert.ok(Math.abs(kp.z - (rig.z - T.SEMI.kingpinBack)) < 1e-9, 'the kingpin sits kingpinBack behind the tractor');
  // a sustained turn: the trailer cuts inside (its heading lags the tractor’s)
  rig.yaw = 0; let tr2 = T.newTrailer(0);
  for (let t = 0; t < 6; t += 0.05) { rig.yaw += 0.12 * 0.05; rig.x += Math.sin(rig.yaw) * rig.v * 0.05; rig.z += Math.cos(rig.yaw) * rig.v * 0.05; tr2 = T.stepTrailer(tr2, rig, 0.05); }
  assert.ok(tr2.yaw > 0 && tr2.yaw < rig.yaw, `the trailer follows, lagging: ${tr2.yaw.toFixed(3)} behind ${rig.yaw.toFixed(3)}`);
  const folded = T.stepTrailer(T.newTrailer(0), { x: 0, z: 0, yaw: 1.5, v: 0 }, 0.05);
  assert.equal(folded.jackknifed, true, 'a hitch angle past the fold reads jackknifed — the rig stops, it never crashes');
});

test('hovercraft: crosses the shoreline, quicker on water, stopped by buildings, held by unloaded map', () => {
  // a world that is land (y=10) west of x=0 and water (level 4) east of it
  const surface = (x, z) => (x < 0 ? { y: 10, kind: 'land' } : { y: 4, kind: 'water' });
  let h = T.newHover(-30, 0, Math.PI / 2); // facing +x
  let crossed = false, landTop = 0;
  for (let t = 0; t < 40; t += 0.05) { h = T.stepHover(h, { ahead: 1, turn: 0 }, 0.05, surface, () => false); if (h.x < 0) landTop = Math.max(landTop, h.v); if (h.kind === 'water') crossed = true; }
  assert.ok(crossed && h.x > 30, 'it rides off the land and onto the water without stopping');
  assert.ok(landTop <= T.HOVER.topLand + 1e-6, `land speed is capped at the land top: ${landTop.toFixed(1)}`);
  assert.ok(h.v > T.HOVER.topLand, `on water it runs past the land top: ${h.v.toFixed(1)}`);
  const bumped = T.stepHover(T.newHover(0, 0, 0), { ahead: 1, turn: 0 }, 0.05, surface, () => true);
  assert.equal(bumped.bumped, true); assert.equal(bumped.v, 0); assert.equal(bumped.x, 0, 'a building stops the skirt where it stands');
  const held = T.stepHover({ ...T.newHover(0, 0, 0), v: 5 }, { ahead: 1, turn: 0 }, 0.05, () => null, () => false);
  assert.equal(held.held, true); assert.equal(held.x, 0, 'unloaded country holds the craft — a streaming gap is not a wall and not a road');
});

test('wiring: the game carries the routes, the rides and the hovercraft mode', () => {
  assert.ok(kc3d.includes("from './kc-trip-routes.js'"), 'kc-3d imports the trip module');
  for (const frag of ['data-trip-vehicles', 'data-trip-routes', 'data-trip-active', 'startRoute(oneWayRoute(t.key))', "setMode('hover')", 'stepTrailer', 'stepHover', 'updateTripProgress()', 'switchVehicle'])
    assert.ok(kc3d.includes(frag), `kc-3d wiring: ${frag}`);
  assert.ok(kcHtml.includes('data-mode="hover"'), 'the Hovercraft mode button is on the page');
  assert.ok(kcHtml.includes('data-trip-routes') && kcHtml.includes('data-trip-vehicles'), 'the Trip dialog carries the ride picker and the route buttons');
  assert.ok(build.includes("'kc-trip-routes.js'"), 'the casino build ships the trip module');
});
