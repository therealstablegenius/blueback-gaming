// Route 66 on the KC-3D living map (Howard, 2026-12-28: "Create a Route 66 end
// to end driving experience leaving from Chicago leaving from stl leaving from
// Kansas City"): the Mother Road admitted the same way as every extension
// before it — a band around the routed centerline in BOTH grid copies, set
// pieces with colliders, the trip assembled on the Trip system's own machinery
// (kc-trip-routes.js buildRoute) in the vehicles that system provides. Kansas
// City is not a Route 66 town: its route joins the road at Joplin, and the
// tests hold that line. Offline: federal sources are the fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import * as S from './src/kc-tiles.ts';
import { fakeSources } from './deploy/kc-fixture.mjs';

const dir = mkdtempSync(join(tmpdir(), 'us66-'));
const floor = async (n, edit = (s) => s) => { writeFileSync(join(dir, n + '.mjs'), edit(readFileSync(`axiom0-casino/floor/${n}.js`, 'utf8'))); return import(pathToFileURL(join(dir, n + '.mjs')).href); };
// the trip machinery chain (kc-us66-trip -> kc-trip-routes -> the interstate
// modules) is copied with its imports rewritten to the .mjs copies, the same
// trick check builds use for cross-importing floor modules
const chain = (s) => s.replace(/from '\.\/([a-z0-9-]+)\.js'/g, "from './$1.mjs'");
for (const n of ['i70-route', 'i55-route', 'i35-route', 'us66-route', 'us66-join-route', 'kc-trip-routes', 'kc-us66-trip']) writeFileSync(join(dir, n + '.mjs'), chain(readFileSync(`axiom0-casino/floor/${n}.js`, 'utf8')));
const G = await floor('kc-grid');
const C = await floor('truth-ave-core');
const U = await import(pathToFileURL(join(dir, 'us66-route.mjs')).href);
const J = await import(pathToFileURL(join(dir, 'us66-join-route.mjs')).href);
const TR = await import(pathToFileURL(join(dir, 'kc-trip-routes.mjs')).href);
const UT = await import(pathToFileURL(join(dir, 'kc-us66-trip.mjs')).href);
const geo = C.makeGeodesic(), M = (lat, lon) => geo.toMeters(lat, lon);

test('one unchanged grid; client and server onGrid agree everywhere sampled, old walls unmoved', () => {
  assert.deepEqual({ ...S.GRID }, { ...G.GRID });
  for (let c = -4900; c <= 1650; c += 37) for (let r = -1400; r <= 1050; r += 29) assert.equal(G.onGrid(c, r), S.onGrid(c, r), `${c},${r}`);
  for (let c = 0; c < 88; c++) for (let r = 0; r < 145; r++) assert.ok(G.onGrid(c, r) && S.onGrid(c, r), 'KC tile ' + c + ',' + r);
  // the earlier extensions' boundary assertions, unchanged by the new band
  assert.equal(G.onGrid(88, 1), false); assert.equal(G.onGrid(951, -90), false); assert.equal(G.onGrid(500, -106), false); assert.equal(G.onGrid(88, 5), true);
  assert.equal(G.onGrid(1500, 764), false); assert.equal(G.onGrid(-547, -1200), false); assert.equal(G.onGrid(-1200, 0), false); assert.equal(G.onGrid(0, -400), false);
  // Phoenix is real country the road does not touch: still outside
  const phx = G.tileAt(33.4484, -112.0740); assert.ok(!G.onGrid(phx.c, phx.r) && !S.onGrid(phx.c, phx.r), 'Phoenix stays off the map');
  // the new country is admitted
  for (const [name, lat, lon] of [['Santa Monica Pier', 34.0100, -118.4957], ['Amarillo', 35.1989, -101.8313], ['Albuquerque', 35.0844, -106.6504], ['Flagstaff', 35.1982, -111.6513], ['Springfield MO', 37.2090, -93.2923], ['Joplin', 37.0842, -94.5133], ['Baxter Springs', 37.0236, -94.7356], ['Barstow', 34.8958, -117.0228]]) {
    const t = G.tileAt(lat, lon); assert.ok(G.onGrid(t.c, t.r) && S.onGrid(t.c, t.r), name + ' admitted');
  }
});

test('every Route 66 sample, town, stop and set piece is on the map', () => {
  for (const R of [U.US66_ROUTE, U.US66_KS_SEGMENT, J.US66_JOIN_ROUTE]) for (const [, lon, lat] of R) { const t = G.tileAt(lat, lon); assert.ok(G.onGrid(t.c, t.r), 'route ' + lat + ',' + lon); assert.ok(S.onGrid(t.c, t.r)); }
  for (const t of [...U.US66_TOWNS, ...U.US66_KS_TOWNS]) { const q = G.tileAt(t.lat, t.lon); assert.ok(G.onGrid(q.c, q.r), t.name); }
  assert.equal(G.US66_STOPS.length, U.US66_TOWNS.length + 2, 'Places carries every town plus the two Kansas-segment stops');
  for (const d of G.US66_STOPS) { const t = G.tileAt(d.lat, d.lon); assert.ok(G.onGrid(t.c, t.r), d.name); }
  const lm = readFileSync('axiom0-casino/floor/kc-us66-landmarks.js', 'utf8');
  const sets = [...lm.matchAll(/lat: ([\d.]+), lon: (-[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.equal(sets.length, 8, 'eight set pieces');
  for (const [lat, lon] of sets) { const t = G.tileAt(lat, lon); assert.ok(G.onGrid(t.c, t.r), `set piece ${lat},${lon} on the map`); }
});

test('the tile service builds the new country: real geometry at the western stops', async () => {
  for (const [name, lat, lon] of [['Santa Monica', 34.0100, -118.4957], ['Amarillo', 35.1989, -101.8313], ['Albuquerque', 35.0844, -106.6504], ['Flagstaff', 35.1982, -111.6513], ['Springfield MO', 37.2090, -93.2923], ['Joplin', 37.0842, -94.5133]]) {
    const t = G.tileAt(lat, lon), path = 'https://x.test/api/kc/tile/' + t.c + '/' + t.r;
    const res = await S.kcMap(new Request(path), { fetch: fakeSources() });
    assert.equal(res.status, 200, name + ' tile serves'); const raw = await res.json();
    assert.deepEqual(raw.missing, []); assert.equal(raw.c, t.c); assert.equal(raw.r, t.r);
    const tile = G.decodeTile(raw, M);
    assert.ok(tile.streets.length > 0 && tile.buildings.length > 0, name + ': streets and modeled buildings');
  }
  for (const [name, lat, lon] of [['Barstow', 34.8958, -117.0228], ['Baxter Springs', 37.0236, -94.7356], ['Tucumcari', 35.1717, -103.7278]]) {
    const t = G.tileAt(lat, lon);
    const res = await S.kcMap(new Request('https://x.test/api/kc/tile/' + t.c + '/' + t.r), { fetch: fakeSources() });
    assert.equal(res.status, 200, name + ' tile serves'); const tile = G.decodeTile(await res.json(), M);
    assert.ok(tile.streets.length > 0, name + ': streets');
  }
  const phx = G.tileAt(33.4484, -112.0740);
  assert.equal((await S.kcMap(new Request('https://x.test/api/kc/tile/' + phx.c + '/' + phx.r), { fetch: fakeSources() })).status, 404);
});

test('the routes assemble on the Trip machinery: totals, nodes, stops, the honest join', () => {
  const [chi, stl, kc] = UT.US66_ROUTES;
  assert.equal(chi.totalMiles, U.US66_ROUTE_SOURCE.totalMiles);
  assert.equal(chi.totalMiles, 2186.25);
  assert.equal(stl.totalMiles, 1882.50);
  assert.equal(kc.totalMiles, 1752.52);
  assert.equal(UT.US66_KS_ROUTE.totalMiles, U.US66_KS_SOURCE.totalMiles);
  assert.equal(chi.nodes[0].name, 'Chicago, IL'); assert.equal(chi.nodes.at(-1).name, 'Santa Monica, CA');
  assert.equal(stl.nodes[0].name, 'St. Louis, MO'); assert.equal(stl.start.lat, 38.6332);
  // Kansas City is not a Route 66 town, and the route says so — in its name and
  // in its first leg, which is the I-49 joiner and nothing else.
  assert.match(kc.name, /joins the Mother Road at Joplin/);
  assert.match(kc.legs[0].roads, /joiner/);
  assert.equal(kc.legs[0].miles, J.US66_JOIN_SOURCE.totalMiles);
  assert.equal(kc.nodes[1].name, 'Joplin, MO'); assert.equal(kc.nodes[1].atMile, J.US66_JOIN_SOURCE.totalMiles);
  assert.ok(!U.US66_TOWNS.some((t) => t.name === 'Kansas City'), 'Kansas City is not listed as a Route 66 town');
  for (const r of [...UT.US66_ROUTES, UT.US66_KS_ROUTE]) {
    assert.ok(r.spine.length > 100, r.key + ' has a spine');
    for (let i = 1; i < r.stops.length; i++) assert.ok(r.stops[i].atMile > r.stops[i - 1].atMile, r.key + ' stops in order');
    assert.equal(r.stops.at(-1).atMile, r.totalMiles, r.key + ' ends at its last stop');
    assert.ok(r.endLine && r.endLine.length > 20, r.key + ' has its arrival line');
    const end = r.spine.at(-1), at = TR.routeMileAt(r, end.lat, end.lon);
    assert.ok(Math.abs(at.mile - r.totalMiles) < 0.5, r.key + ': the spine\u2019s end reads as the total');
  }
  // the vehicles are the Trip system's own — Route 66 forks nothing
  assert.deepEqual(TR.TRIP_VEHICLES.map((v) => v.key), ['car', 'van', 'motorcycle', 'semi', 'hovercraft']);
});

const driveEdit = (s) => s.replace(/^import .*$/gm, '').replace('makeVehicle(', '(() => ({ position: { set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: {} }))(');
const driveSim = async (route, anchorLat, anchorLon, label, specs) => {
  const D = await floor('kc-drive', driveEdit);
  const pts = route.map(([, lon, lat]) => M(lat, lon));
  const driveLeg = (spec, seq) => {
    let car = { ...seq[0], yaw: Math.atan2(seq[1].x - seq[0].x, seq[1].z - seq[0].z), v: 0 }, target = 1, steps = 0;
    while (steps++ < 8_000_000) {
      const goal = seq[target]; if (!goal) break;
      if (Math.hypot(goal.x - car.x, goal.z - car.z) < 160) { target++; continue; }
      const want = Math.atan2(goal.x - car.x, goal.z - car.z);
      let diff = want - car.yaw; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI;
      const turn = Math.max(-1, Math.min(1, diff / Math.max(0.2, spec.steer)));
      car = D.stepCar(car, spec, 0.1, { ahead: 1, turn });
      if (steps % 500 === 0) { const g = geo.toLatLon(car.x, car.z), t = G.tileAt(g.lat, g.lon); assert.ok(G.onGrid(t.c, t.r), label + ' left the map at ' + g.lat + ',' + g.lon); }
    }
    return { car, target };
  };
  const anchor = M(anchorLat, anchorLon);
  for (const spec of specs) {
    const out = driveLeg(spec, pts);
    assert.equal(out.target, pts.length, label + ': ' + spec.name + ' reached the far end');
    assert.ok(Math.hypot(out.car.x - anchor.x, out.car.z - anchor.z) < 2500, label + ': ' + spec.name + ' finished at the destination');
    const back = driveLeg(spec, [...pts].reverse());
    assert.equal(back.target, pts.length, label + ': ' + spec.name + ' drove back');
    assert.ok(Math.hypot(back.car.x - pts[0].x, back.car.z - pts[0].z) < 2500, label + ': ' + spec.name + ' arrived home');
  }
};
const slice66 = (fromName, toName) => {
  const towns = U.US66_TOWNS, a = towns.find((t) => t.name === fromName && (fromName !== 'Springfield' || t.state === 'MO')), b = towns.find((t) => t.name === toName);
  return U.US66_ROUTE.filter(([m]) => m >= a.miles && m <= b.miles);
};

test('drive simulation: Kansas City -> Joplin -> Kansas City on the joiner, car and motorcycle', async () => {
  const D = await floor('kc-drive', driveEdit);
  await driveSim(J.US66_JOIN_ROUTE, 37.0842, -94.5133, 'joiner', [D.GARAGE[1], D.GARAGE[4]]);
});

test('drive simulation: St. Louis -> Joplin on I-44 (the leg the old map could not drive), car and motorcycle', async () => {
  const D = await floor('kc-drive', driveEdit);
  await driveSim(slice66('St. Louis', 'Joplin'), 37.0842, -94.5133, 'I-44 MO', [D.GARAGE[1], D.GARAGE[4]]);
});

test('drive simulation: Oklahoma City -> Amarillo and Albuquerque -> Flagstaff, car and motorcycle', async () => {
  const D = await floor('kc-drive', driveEdit);
  await driveSim(slice66('Oklahoma City', 'Amarillo'), 35.1989, -101.8313, 'I-40 TX', [D.GARAGE[1], D.GARAGE[4]]);
  await driveSim(slice66('Albuquerque', 'Flagstaff'), 35.1982, -111.6513, 'I-40 AZ', [D.GARAGE[1], D.GARAGE[4]]);
});

test('drive simulation: Barstow -> Santa Monica, finishing at the pier, car and motorcycle', async () => {
  const D = await floor('kc-drive', driveEdit);
  await driveSim(slice66('Barstow', 'Santa Monica'), 34.0100, -118.4957, 'I-15/I-10', [D.GARAGE[1], D.GARAGE[4]]);
});

test('drive simulation: Chicago -> Santa Monica end to end, the car, both ways', async () => {
  const D = await floor('kc-drive', driveEdit);
  await driveSim(U.US66_ROUTE, 34.0100, -118.4957, 'Route 66 whole', [D.GARAGE[1]]);
});

test('the shell: Route 66 is wired into kc-3d and the build carries its files', () => {
  const js = readFileSync('axiom0-casino/floor/kc-3d.js', 'utf8');
  assert.ok(js.includes("from './kc-us66-trip.js'") && js.includes("from './kc-us66-landmarks.js'"), 'kc-3d imports the Route 66 trip and set pieces');
  assert.ok(js.includes('buildUs66Sets(scene, geo') && js.includes('us66Sets.colliders') && js.includes('us66Sets.seat('), 'set pieces built, collided and seated');
  assert.ok(js.includes('...US66_STOPS'), 'Places carries the stops');
  assert.ok(js.includes('Route 66 from Kansas City — joins the road at Joplin'), 'the Kansas City button states the join');
  assert.ok(js.includes('Route 66 — the Mother Road, end to end'), 'the dialog carries the Route 66 section');
  assert.ok(js.includes('tripRoute.stops'), 'progress names the towns');
  const build = readFileSync('deploy/build-casino.mjs', 'utf8');
  for (const f of ['kc-us66-landmarks.js', 'us66-route.js', 'us66-join-route.js', 'kc-us66-trip.js', 'kc-trip-routes.js']) assert.ok(build.includes(`'${f}'`), f + ' in the build allowlist');
});
