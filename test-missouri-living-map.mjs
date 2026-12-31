// The Missouri living map: KC-3D's world extended east in its own lattice to St. Louis
// (Howard, 2026-12-27). One grid, unchanged KC keys, the I-70 corridor admitted, real
// tiles served for St. Louis, the drive simulated end to end and back, and the terrain
// physics answering the same in every area. Offline: federal sources are the fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import * as S from './src/kc-tiles.ts';
import { fakeSources } from './deploy/kc-fixture.mjs';

const dir = mkdtempSync(join(tmpdir(), 'mo-'));
const floor = async (n, edit = (s) => s) => { writeFileSync(join(dir, n + '.mjs'), edit(readFileSync(`axiom0-casino/floor/${n}.js`, 'utf8'))); return import(pathToFileURL(join(dir, n + '.mjs')).href); };
const G = await floor('kc-grid');
const C = await floor('truth-ave-core');
const R = await floor('i70-route');
const T = await floor('kc-terrain-physics', (s) => s.replace("'./kc-grid.js'", "'./kc-grid.mjs'"));
const geo = C.makeGeodesic(), M = (lat, lon) => geo.toMeters(lat, lon);

test('one unchanged KC grid; client and server onGrid agree everywhere sampled', () => {
  assert.deepEqual({ ...S.GRID }, { ...G.GRID });
  for (let c = -120; c <= 1000; c += 37) for (let r = -160; r <= 200; r += 29) assert.equal(G.onGrid(c, r), S.onGrid(c, r), `${c},${r}`);
  for (let c = 0; c < 88; c++) for (let r = 0; r < 145; r++) assert.ok(G.onGrid(c, r) && S.onGrid(c, r), 'KC tile ' + c + ',' + r); // every original KC tile still admitted
  assert.equal(G.onGrid(88, 1), false); assert.equal(G.onGrid(500, -106), false); assert.equal(G.onGrid(88, 5), true);
  // The (951,-30) wall probe moved to (951,-90) in the Chicago/Oklahoma extension: I-55's
  // real centerline passes within a few tiles of (951,-30) leaving St. Louis, so that tile
  // is corridor now. (951,-90) is still empty country outside every band — same assertion.
  assert.equal(G.onGrid(951, -90), false);
});

test('the whole I-70 route, every corridor town and both cities districts are on the map', () => {
  for (const [, lon, lat] of R.I70_ROUTE) { const t = G.tileAt(lat, lon); assert.ok(G.onGrid(t.c, t.r), 'route ' + lat + ',' + lon); assert.ok(S.onGrid(t.c, t.r)); }
  for (const d of [...G.ALL_DISTRICTS, ...G.CORRIDOR_TOWNS]) { const t = G.tileAt(d.lat, d.lon); assert.ok(G.onGrid(t.c, t.r), d.name); assert.ok(S.onGrid(t.c, t.r), d.name); }
  const arch = G.tileAt(38.6247, -90.1850); assert.ok(arch.r < 0, 'St. Louis lives in signed southern rows');
});

test('the tile service builds St. Louis: signed rows, real geometry, KC untouched', async () => {
  const t = G.tileAt(38.631, -90.196), path = 'https://x.test/api/kc/tile/' + t.c + '/' + t.r;
  const res = await S.kcMap(new Request(path), { fetch: fakeSources() });
  assert.equal(res.status, 200); const raw = await res.json();
  assert.equal(raw.c, t.c); assert.equal(raw.r, t.r); assert.equal(raw.v, 1); assert.deepEqual(raw.missing, []);
  const tile = G.decodeTile(raw, M);
  assert.ok(tile.streets.length > 0 && tile.buildings.length > 0, 'streets and modeled buildings in the STL tile');
  const built = G.buildGeometry(tile, { triangulate: (p) => p.slice(2).map((_, i) => [0, i + 1, i + 2]) });
  assert.ok(built.layers.road.pos.length > 0 && built.colliders.length >= tile.buildings.length, 'roads drawn, buildings solid');
  assert.equal((await S.kcMap(new Request('https://x.test/api/kc/tile/951/-90'), { fetch: fakeSources() })).status, 404); // probe moved with the world (see the grid test above)
  assert.equal((await S.kcMap(new Request('https://x.test/api/kc/tile/500/-106'), { fetch: fakeSources() })).status, 404);
  const kc = G.tileAt(39.0768, -94.5522), kres = await S.kcMap(new Request('https://x.test/api/kc/tile/' + kc.c + '/' + kc.r), { fetch: fakeSources({ onlyReal: true }) });
  assert.equal(kres.status, 200); const kraw = await kres.json();
  assert.ok(G.decodeTile(kraw, M).streets.some((s) => s.name === 'Prospect Ave'), 'KC still builds from its real records');
});

test('drive simulation: car and motorcycle follow I-70 KC -> St. Louis -> KC, never leaving the map', async () => {
  const D = await floor('kc-drive', (s) => s.replace(/^import .*$/gm, '').replace('makeVehicle(', '(() => ({ position: { set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: {} }))('));
  const pts = R.I70_ROUTE.map(([, lon, lat]) => M(lat, lon));
  const driveLeg = (spec, from, to) => {
    let car = { ...from, yaw: Math.atan2(to.x - from.x, to.z - from.z), v: 0 }, target = 1, steps = 0;
    const seq = pts.map((p) => ({ ...p })); if (from !== pts[0]) seq.reverse();
    while (steps++ < 4_000_000) {
      const goal = seq[target]; if (!goal) break;
      if (Math.hypot(goal.x - car.x, goal.z - car.z) < 160) { target++; continue; }
      const want = Math.atan2(goal.x - car.x, goal.z - car.z);
      let diff = want - car.yaw; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI;
      const turn = Math.max(-1, Math.min(1, diff / Math.max(0.2, spec.steer)));
      car = D.stepCar(car, spec, 0.1, { ahead: 1, turn });
      if (steps % 500 === 0) { const g = geo.toLatLon(car.x, car.z), t = G.tileAt(g.lat, g.lon); assert.ok(G.onGrid(t.c, t.r), 'left the map at ' + g.lat + ',' + g.lon); }
    }
    return { car, target };
  };
  for (const spec of [D.GARAGE[1], D.GARAGE[4]]) { // Vanta R (car) and Valkyrie Superbike (motorcycle)
    const out = driveLeg(spec, pts[0], pts[pts.length - 1]);
    assert.equal(out.target, pts.length, spec.name + ' reached the St. Louis end of the route');
    const arch = M(38.6247, -90.1850);
    assert.ok(Math.hypot(out.car.x - arch.x, out.car.z - arch.z) < 2500, spec.name + ' finished at St. Louis');
    const back = driveLeg(spec, pts[pts.length - 1], pts[0]);
    assert.equal(back.target, pts.length, spec.name + ' drove back');
    assert.ok(Math.hypot(back.car.x - pts[0].x, back.car.z - pts[0].z) < 2500, spec.name + ' arrived home in Kansas City');
  }
});

test('terrain physics: pavement on real streets, soft ground off them, same answer in KC and STL', async () => {
  const street = { name: 'I- 70', cls: 1, width: 20, arterial: true, pts: [{ x: 0, z: -500 }, { x: 0, z: 500 }] };
  const tiles = [{ streets: [street], buildings: [] }];
  assert.equal(T.surfaceAt(tiles, 3, 0).kind, 'pavement');
  assert.equal(T.surfaceAt(tiles, 300, 0).kind, 'soil');
  assert.equal(T.surfaceAt([], 0, 0).kind, 'pavement', 'a streaming gap never bogs anyone down');
  const D = await floor('kc-drive', (s) => s.replace(/^import .*$/gm, '').replace('makeVehicle(', '(() => ({ position: { set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: {} }))('));
  const car = D.GARAGE[1], bike = D.GARAGE[4];
  assert.ok(T.responseFor(T.SURFACES.soil, car).top < 1 && T.responseFor(T.SURFACES.soil, car).sink > 0);
  assert.ok(T.responseFor(T.SURFACES.soil, bike).sink < T.responseFor(T.SURFACES.soil, car).sink, 'the bike sits lighter in the soil');
  const scene = { add() {}, remove() {} };
  const run = (surface) => { const d = new D.Drive(scene, { ground: () => 10, blocked: () => false, cars: () => [], surface: () => surface }); d.enter(0, 0, 0); for (let i = 0; i < 300; i++) d.update(0.1, { ahead: 1 }); return d; };
  const onRoad = run(T.responseFor(T.SURFACES.pavement, car)), offRoad = run(T.responseFor(T.SURFACES.soil, car));
  assert.ok(offRoad.state.v < onRoad.state.v * 0.75, 'soft ground caps speed: ' + offRoad.state.v + ' vs ' + onRoad.state.v);
  assert.ok(offRoad.state.z < onRoad.state.z, 'soft ground costs distance');
  assert.equal(offRoad.car.position.y, 10 - T.responseFor(T.SURFACES.soil, car).sink, 'and the car sits in it');
});
