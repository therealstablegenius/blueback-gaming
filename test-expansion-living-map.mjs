// The Chicago and Oklahoma extensions of the KC-3D living map (Howard, 2026-12-27,
// after St. Louis): the same lattice admitted north-east on I-55 to Chicago and south
// on I-35 to Oklahoma City, with the I-44 spur to Tulsa. One grid, unchanged KC and
// Missouri keys, real tiles served for the new metros, every drive simulated end to
// end and back. Offline: federal sources are the fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import * as S from './src/kc-tiles.ts';
import { fakeSources } from './deploy/kc-fixture.mjs';

const dir = mkdtempSync(join(tmpdir(), 'exp-'));
const floor = async (n, edit = (s) => s) => { writeFileSync(join(dir, n + '.mjs'), edit(readFileSync(`axiom0-casino/floor/${n}.js`, 'utf8'))); return import(pathToFileURL(join(dir, n + '.mjs')).href); };
const G = await floor('kc-grid');
const C = await floor('truth-ave-core');
const R55 = await floor('i55-route');
const R35 = await floor('i35-route');
const R44 = await floor('i44-route');
const T = await floor('kc-terrain-physics', (s) => s.replace("'./kc-grid.js'", "'./kc-grid.mjs'"));
const geo = C.makeGeodesic(), M = (lat, lon) => geo.toMeters(lat, lon);

test('one unchanged grid; client and server onGrid agree everywhere sampled, old walls unmoved', () => {
  assert.deepEqual({ ...S.GRID }, { ...G.GRID });
  for (let c = -1300; c <= 1650; c += 37) for (let r = -1250; r <= 1050; r += 29) assert.equal(G.onGrid(c, r), S.onGrid(c, r), `${c},${r}`);
  for (let c = 0; c < 88; c++) for (let r = 0; r < 145; r++) assert.ok(G.onGrid(c, r) && S.onGrid(c, r), 'KC tile ' + c + ',' + r);
  // the Missouri extension's boundary assertions, unchanged by the new bands (its (951,-30)
  // probe moved to (951,-90) when the world grew past it — see test-missouri-living-map.mjs)
  assert.equal(G.onGrid(88, 1), false); assert.equal(G.onGrid(951, -90), false); assert.equal(G.onGrid(500, -106), false); assert.equal(G.onGrid(88, 5), true);
  // the new country is admitted, and its outside is still outside
  for (const [c, r] of [[1430, 764], [916, -47], [-511, -283], [-547, -839], [-242, -667], [41, 69]]) assert.ok(G.onGrid(c, r) && S.onGrid(c, r), `${c},${r} admitted`);
  for (const [c, r] of [[1500, 764], [-547, -1200], [-1200, 0], [1430, 100], [0, -400], [-900, -400]]) assert.ok(!G.onGrid(c, r) && !S.onGrid(c, r), `${c},${r} still outside`);
});

test('every interstate sample, district and corridor town of the new legs is on the map', () => {
  for (const R of [R55, R35, R44]) for (const [, lon, lat] of (R.I55_ROUTE || R.I35_ROUTE || R.I44_ROUTE)) { const t = G.tileAt(lat, lon); assert.ok(G.onGrid(t.c, t.r), 'route ' + lat + ',' + lon); assert.ok(S.onGrid(t.c, t.r)); }
  const places = [...G.CHI_DISTRICTS, ...G.I55_TOWNS, ...G.OKC_DISTRICTS, ...G.WICHITA_DISTRICTS, ...G.TULSA_DISTRICTS, ...G.I35_TOWNS, ...G.I44_TOWNS];
  assert.ok(places.length >= 40, 'the new places lists are populated');
  for (const d of places) { const t = G.tileAt(d.lat, d.lon); assert.ok(G.onGrid(t.c, t.r), d.name); assert.ok(S.onGrid(t.c, t.r), d.name); }
  assert.equal(G.cityAt(41.8781, -87.6298), 'CHI'); assert.equal(G.cityAt(35.4676, -97.5164), 'OKC');
  assert.equal(G.cityAt(36.1540, -95.9923), 'TULSA'); assert.equal(G.cityAt(37.6889, -97.3375), 'WICHITA');
  assert.equal(G.cityAt(38.631, -90.196), 'STL'); assert.equal(G.cityAt(39.0998, -94.5783), 'KC');
});

test('the tile service builds the new metros: real geometry, signed and four-digit tiles', async () => {
  for (const [name, lat, lon] of [['Chicago', 41.8781, -87.6298], ['Oklahoma City', 35.4676, -97.5164], ['Tulsa', 36.1540, -95.9923], ['Wichita', 37.6889, -97.3375]]) {
    const t = G.tileAt(lat, lon), path = 'https://x.test/api/kc/tile/' + t.c + '/' + t.r;
    const res = await S.kcMap(new Request(path), { fetch: fakeSources() });
    assert.equal(res.status, 200, name + ' tile serves'); const raw = await res.json();
    assert.equal(raw.c, t.c); assert.equal(raw.r, t.r); assert.deepEqual(raw.missing, []);
    const tile = G.decodeTile(raw, M);
    assert.ok(tile.streets.length > 0 && tile.buildings.length > 0, name + ': streets and modeled buildings');
    const built = G.buildGeometry(tile, { triangulate: (p) => p.slice(2).map((_, i) => [0, i + 1, i + 2]) });
    assert.ok(built.layers.road.pos.length > 0 && built.colliders.length >= tile.buildings.length, name + ': roads drawn, buildings solid');
  }
  assert.equal((await S.kcMap(new Request('https://x.test/api/kc/tile/1500/764'), { fetch: fakeSources() })).status, 404);
  assert.equal((await S.kcMap(new Request('https://x.test/api/kc/tile/-547/-1200'), { fetch: fakeSources() })).status, 404);
});

const driveSim = async (route, anchorLat, anchorLon, label) => {
  const D = await floor('kc-drive', (s) => s.replace(/^import .*$/gm, '').replace('makeVehicle(', '(() => ({ position: { set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: {} }))('));
  const pts = route.map(([, lon, lat]) => M(lat, lon));
  const driveLeg = (spec, seq) => {
    let car = { ...seq[0], yaw: Math.atan2(seq[1].x - seq[0].x, seq[1].z - seq[0].z), v: 0 }, target = 1, steps = 0;
    while (steps++ < 6_000_000) {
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
  for (const spec of [D.GARAGE[1], D.GARAGE[4]]) { // Vanta R (car) and Valkyrie Superbike (motorcycle)
    const out = driveLeg(spec, pts);
    assert.equal(out.target, pts.length, label + ': ' + spec.name + ' reached the far end');
    assert.ok(Math.hypot(out.car.x - anchor.x, out.car.z - anchor.z) < 2500, label + ': ' + spec.name + ' finished at the destination');
    const back = driveLeg(spec, [...pts].reverse());
    assert.equal(back.target, pts.length, label + ': ' + spec.name + ' drove back');
    assert.ok(Math.hypot(back.car.x - pts[0].x, back.car.z - pts[0].z) < 2500, label + ': ' + spec.name + ' arrived home');
  }
};

test('drive simulation: St. Louis -> Chicago -> St. Louis on I-55, car and motorcycle', async () => {
  await driveSim(R55.I55_ROUTE, 41.8788, -87.6359, 'I-55'); // finishes at Willis Tower
});

test('drive simulation: Kansas City -> Oklahoma City -> Kansas City on I-35, car and motorcycle', async () => {
  await driveSim(R35.I35_ROUTE, 35.4676, -97.5164, 'I-35'); // finishes at Devon Tower
});

test('drive simulation: Oklahoma City -> Tulsa -> Oklahoma City on I-44, car and motorcycle', async () => {
  await driveSim(R44.I44_ROUTE, 36.1531, -95.9912, 'I-44'); // finishes at the BOK Center
});

test('terrain physics: the same shared answer in the new country', () => {
  const street = { name: 'I- 55', cls: 1, width: 20, arterial: true, pts: [{ x: 0, z: -500 }, { x: 0, z: 500 }] };
  const tiles = [{ streets: [street], buildings: [] }];
  assert.equal(T.surfaceAt(tiles, 3, 0).kind, 'pavement');
  assert.equal(T.surfaceAt(tiles, 300, 0).kind, 'soil');
  assert.equal(T.surfaceAt([], 0, 0).kind, 'pavement', 'a streaming gap never bogs anyone down');
});

test('companies menu: both companies in the same menu, every anchor on the map (Howard, 2026-12-27)', () => {
  const html = readFileSync('axiom0-casino/floor/kc-3d.html', 'utf8');
  const js = readFileSync('axiom0-casino/floor/kc-3d.js', 'utf8');
  assert.equal((html.match(/<dialog id="companies"/g) || []).length, 1, 'exactly one Companies dialog — one menu home');
  assert.ok(html.includes('id="companies-btn"'), 'the toolbar carries the one Companies button');
  const block = js.slice(js.indexOf('const COMPANIES'), js.indexOf('];', js.indexOf('const COMPANIES')));
  assert.ok(block.includes('Truth Logistics') && block.includes('Howard Rice Aerospace'), 'both companies live in the same menu data');
  const anchors = [...block.matchAll(/lat: ([\d.]+), lon: (-[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.equal(anchors.length, 8, 'four terminals + four fields');
  for (const [lat, lon] of anchors) { const t = G.tileAt(lat, lon); assert.ok(G.onGrid(t.c, t.r), `company anchor ${lat},${lon} is on the map`); }
});
