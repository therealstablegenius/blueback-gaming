// Kansas City by the block: the tile service, the geometry, collisions and address search, on real 27th & Prospect records.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import * as S from './src/kc-tiles.ts';
import {fakeSources, asked} from './deploy/kc-fixture.mjs';
const dir = mkdtempSync(join(tmpdir(), 'kc-'));
const floor = async (n) => { writeFileSync(join(dir, n + '.mjs'), readFileSync(`axiom0-casino/floor/${n}.js`, 'utf8')); return import(pathToFileURL(join(dir, n + '.mjs')).href); };
const G = await floor('kc-grid'), C = await floor('truth-ave-core'), geo = C.makeGeodesic(), M = (a, b) => geo.toMeters(a, b);
const {c, r} = G.tileAt(39.0768, -94.5522), real = await S.buildTile(c, r, fakeSources({onlyReal: true})), tile = G.decodeTile(real, M);
const get = (path, opt = {}, init) => S.kcMap(new Request('https://x.test' + path, init), {fetch: fakeSources(), ...opt});

test('server and page share one grid, and the mission map sits exactly on its edges', () => {
  assert.deepEqual({...S.GRID}, {...G.GRID}); const K = G.CORE, a = G.tileSW(K.c0, K.r0), b = G.tileSW(K.c1 + 1, K.r1 + 1);
  for (const [x, y] of [[a.lat, 39.088], [a.lon, -94.564], [b.lat, 39.116], [b.lon, -94.544]]) assert.ok(Math.abs(x - y) < 1e-9);
  for (const d of G.DISTRICTS) { const t = G.tileAt(d.lat, d.lon); assert.ok(G.onGrid(t.c, t.r), d.name); }
});
test('real 27th & Prospect records become streets, buildings and addresses in the right place', () => {
  assert.deepEqual(new Set(tile.streets.map((s) => s.name)), new Set(['Prospect Ave', 'Lockridge Ave', 'E 27th St', 'Montgall Ave']));
  const p = M(39.076773, -94.552274), near = G.addressIndex(tile.addresses).near(p.x, p.z, 5)[0];
  assert.equal(near.text, '2701–2705 Prospect Ave'); assert.equal(near.zip, 64128);
  const corner = G.streetCorners(tile.streets).find((q) => q.arms.some((a) => a.name === 'Prospect Ave') && q.arms.some((a) => a.name === 'E 27th St')), at = M(39.077094, -94.55248);
  assert.ok(corner && Math.hypot(corner.x - at.x, corner.z - at.z) < 0.2, 'the real corner'); assert.equal(G.hundredBlock(G.addressIndex(tile.addresses), 'Prospect Ave', corner.x, corner.z), '2700');
});
test('no owner, person or parcel field is ever requested', () => { for (const u of asked) assert.ok(!/owner|parcel|name=|FULLNAME|OWN/i.test(decodeURIComponent(u).replace(/St_Name|BASENAME|NAME,MTFCC/g, '')), u); });
test('streets cut at tile edges meet with no gap or overlap', () => {
  const line = [[-94.7, 39.0], [-94.55, 39.05], [-94.4, 39.0]]; let sum = 0; const len = (p) => p.slice(1).reduce((a, v, i) => a + Math.hypot(v[0] - p[i][0], v[1] - p[i][1]), 0);
  for (let i = 0; i < S.GRID.cols; i++) for (let j = 40; j < 62; j++) for (const p of S.clipLine(line, S.tileBox(i, j))) sum += len(p);
  assert.ok(Math.abs(sum - len(line)) < 1e-9, String(sum - len(line)));
});
test('geometry: finite, unit normals, faces wound outward, porches and roofs on houses', () => {
  const {layers, colliders} = G.buildGeometry(tile, {triangulate: (p) => p.slice(2).map((_, i) => [0, i + 1, i + 2])});
  for (const k of ['road', 'line', 'walk', 'white', 'roof', 'trim', 'flat']) assert.ok(layers[k]?.pos.length, k);
  for (const l of Object.values(layers)) { assert.equal(l.pos.length, l.nor.length); assert.equal(l.pos.length, l.col.length); for (let i = 0; i < l.pos.length; i += 9) { const [a, b, d] = [0, 3, 6].map((o) => l.pos.slice(i + o, i + o + 3)), n = l.nor.slice(i, i + 3), u = b.map((v, q) => v - a[q]), v = d.map((w, q) => w - a[q]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; assert.ok(l.pos.slice(i, i + 9).every(Number.isFinite)); assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6); assert.ok(x[0] * n[0] + x[1] * n[1] + x[2] * n[2] >= -1e-6); } }
  assert.ok(colliders.length >= tile.buildings.length);
});
test('buildings at an angle leave the street beside them open', () => {
  const sq = [[0, 20], [20, 0], [40, 20], [20, 40]].map(([x, z]) => ({x, z})), boxes = G.solidBoxes(sq, 8), inside = (x, z) => boxes.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ);
  assert.ok(inside(20, 20.4) && inside(34, 20.4)); assert.ok(!inside(3, 3) && !inside(37, 37), 'corners of the bounding box stay clear');
});
test('a district left behind takes its walls with it, and only its own', () => {
  const ix = new C.SpatialManifoldIndex(32, 4096), T = {}; for (let i = 0; i < 50; i++) ix.insert({minX: i * 5, maxX: i * 5 + 3, minZ: 0, maxZ: 3, live: i % 2 ? T : null});
  ix.queryRadius(0, 0, 400, []); ix.removeWhere((q) => q.live === T); const left = ix.queryRadius(125, 0, 400, []); assert.equal(left.length, 25); assert.ok(left.every((q) => !q.live));
});
test('service: caches whole tiles, never keeps a half tile, refuses anything off the grid', async () => {
  const saved = new Map(), cache = {match: async (k) => saved.get(k)?.clone(), put: async (k, v) => { saved.set(k, v); }};
  const a = await get(`/api/kc/tile/${c}/${r}`, {cache}); assert.equal(a.status, 200); assert.match(a.headers.get('Cache-Control'), /max-age=604800/); const n = asked.length;
  assert.equal((await get(`/api/kc/tile/${c}/${r}`, {cache})).status, 200); assert.equal(asked.length, n, 'second player costs the sources nothing');
  const half = await get(`/api/kc/tile/${c}/${r + 1}`, {cache, fetch: fakeSources({fail: ['addresses']})}); assert.deepEqual((await half.json()).missing, ['addresses']); assert.equal(saved.size, 1); assert.match(half.headers.get('Cache-Control'), /max-age=60$/);
  assert.equal((await get('/api/kc/tile/3/3', {fetch: fakeSources({fail: ['streets', 'buildings', 'addresses']})})).status, 502);
  for (const p of ['/api/kc/tile/88/1', '/api/kc/tile/1/145', '/api/kc/tile/-1/2', '/api/kc/tile/1/2/3', '/api/kc/x']) assert.equal((await get(p)).status, 404, p); assert.equal(await get('/other'), null);
});
test('a square too dense for one answer is split until it fits', async () => {
  const base = fakeSources(); let splits = 0;
  const f = async (u) => { const w = new URL(u).searchParams.get('geometry')?.split(',').map(Number); if (/Structures/.test(u) && w[2] - w[0] > 0.003) { splits++; return new Response(JSON.stringify({features: [], exceededTransferLimit: true})); } return base(u); };
  const t = await S.buildTile(c, r, f); assert.equal(splits, 1); assert.ok(t.b.length >= 14); assert.deepEqual(t.missing, []);
});
test('search: address, corner, bad input and quotes', async () => {
  const f = fakeSources(), hall = await S.findPlace('414 E 12th St', f); assert.equal(hall.length, 1, 'only matches inside the map'); assert.equal(hall[0].label, '414 E 12th St, Kansas City, MO 64106');
  const x = await S.findPlace('27th and Prospect', f); assert.equal(x[0].label, 'E 27th St & Prospect Ave'); assert.equal(x[0].lat, 39.077094);
  assert.deepEqual(await S.findPlace('', f), []); assert.deepEqual(await S.findPlace('asdf', f), []);
  await S.findPlace("27th' OR 1=1-- & Prospect", f); const q = new URL(asked.at(-1)).searchParams.get('where'); assert.equal((q.match(/'/g) || []).length, 4, 'typed quotes never reach the query: ' + q);
  assert.equal((await get('/api/kc/find', {}, {method: 'POST', body: '{'})).status, 400); assert.equal((await get('/api/kc/find')).status, 405);
});
test('a house at every address: real 27th & Prospect points with no outline get one, facing their street, off the road and clear of other buildings', async () => {
  const t = G.decodeTile(real, M), before = t.buildings.length, n = G.fillAddresses(t), made = t.buildings.filter((b) => b.made);
  assert.ok(n > 0 && made.length === n && t.buildings.length === before + n, 'houses added: ' + n);
  const inP = (p, x, z) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].z > z) !== (p[j].z > z) && x < p[j].x + (z - p[j].z) / (p[i].z - p[j].z) * (p[i].x - p[j].x)) k = !k; return k; };
  for (const a of t.addresses) assert.ok(t.buildings.some((b) => inP(b.pts, a.x, a.z) || b.pts.some((v) => Math.hypot(v.x - a.x, v.z - a.z) < 14)), 'building at ' + a.num + ' ' + a.street);
  for (const b of made) {
    for (const v of b.pts) { const s = G.nearestOnStreets(t.streets, v.x, v.z); assert.ok(!s || s.d >= s.street.width / 2 + 1.5, 'off the road'); }
    for (const o of t.buildings) if (o !== b) assert.ok(!o.pts.some((v) => inP(b.pts, v.x, v.z)) && !b.pts.some((v) => inP(o.pts, v.x, v.z)), 'clear of other buildings');
  }
  const again = G.decodeTile({...real, missing: ['buildings']}, M); assert.equal(G.fillAddresses(again), 0, 'no guessing when the outlines did not load');
  const {layers} = G.buildGeometry(t, {triangulate: (p) => p.slice(2).map((_, i) => [0, i + 1, i + 2])}); assert.ok(layers.roof.pos.length > 0);
});
test('street trees and lamps line the real streets, clear of the roads, corners and buildings', () => {
  const t = G.decodeTile(real, M); G.fillAddresses(t); const {layers, colliders} = G.buildGeometry(t, {triangulate: (p) => p.slice(2).map((_, i) => [0, i + 1, i + 2])});
  assert.ok(t.life.trees > 20 && t.life.lamps > 10, JSON.stringify(t.life)); assert.ok(layers.leaf.pos.length && layers.lamp.pos.length && layers.pole.pos.length);
  for (const c of colliders.filter((q) => q.tree)) { const x = (c.minX + c.maxX) / 2, z = (c.minZ + c.maxZ) / 2, s = G.nearestOnStreets(t.streets, x, z); assert.ok(s.d > s.street.width / 2, 'off the roadway'); }
  assert.ok(layers.stone.pos.length > 0, 'limestone foundations');
});
test('traffic drives the real streets: right-hand lane, turns at corners, keeps a gap, stops for you, headlights at night, your vans in the mix', async () => {
  writeFileSync(join(dir, 'kc-traffic.mjs'), readFileSync('axiom0-casino/floor/kc-traffic.js', 'utf8').replace('./three.module.js', pathToFileURL('node_modules/three/build/three.module.js').href));
  const T = await import(pathToFileURL(join(dir, 'kc-traffic.mjs')).href), THREE = await import('three'), t = G.decodeTile(real, M);
  const roads = t.streets.filter(T.drivable); assert.ok(roads.length >= 4);
  const s = roads.find((q) => T.nextStreets(roads, q.pts.at(-1), q).length); assert.ok(s, 'streets meet at corners'); for (const o of T.nextStreets(roads, s.pts.at(-1), s)) assert.ok(Math.hypot(o.pts[0].x - s.pts.at(-1).x, o.pts[0].z - s.pts.at(-1).z) < 3, 'the next street starts where this one ends');
  const night = {value: 0}, live = new Map([['0,0', {tile: t}]]), scene = new THREE.Scene(); let vans = 2;
  const tr = new T.Traffic(scene, {live}, {max: 20, reach: 300, height: () => 0, night, fleet: () => vans}), me = {x: s.pts[0].x, z: s.pts[0].z, low: false};
  for (let i = 0; i < 600; i++) tr.update(1 / 20, me);
  assert.ok(tr.cars.length >= 10 && tr.body.count === tr.cars.length, 'cars on the road: ' + tr.cars.length); assert.equal(tr.vans, 2, 'hired drivers out as vans');
  for (const c of tr.cars) { assert.ok(Number.isFinite(c.x + c.z + c.yaw)); const n = G.nearestOnStreets([c.street], c.x, c.z); assert.ok(n.d < c.street.width / 2 && n.d > 0.5, 'in a lane, off the centre line'); }
  for (const a of tr.cars) for (const b of tr.cars) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2.5 || a.street !== b.street, 'no two cars in one spot');
  const c = tr.cars[0]; me.x = c.x + Math.sin(c.yaw) * 7; me.z = c.z + Math.cos(c.yaw) * 7; me.low = true; for (let i = 0; i < 40; i++) tr.update(1 / 20, me); assert.ok(c.v < 0.5, 'stops for you: ' + c.v);
  assert.equal(tr.beamMat.opacity, 0); night.value = 1; tr.update(1 / 20, me); assert.ok(tr.beamMat.opacity > 0.1 && tr.headMat.color.r > 0.9, 'headlights on after dark');
  vans = 0; tr.update(1 / 20, me); assert.equal(tr.vans, 0);
});
test('Kansas City Dash: neighbours order, you deliver, they remember; homes by block, never by house number', async () => {
  const D = await floor('kc-society'), t = G.decodeTile(real, M); t.corners = G.streetCorners(t.streets);
  const homes = t.addresses.slice(0, 8).map((a, i) => ({x: a.x, z: a.z, ax: 1, az: 0, block: Math.floor(parseInt(a.num) / 100) * 100 + ' block of ' + a.street, street: a.street}));
  const shops = [0, 1, 2].map((i) => ({x: i * 30, z: 0, ax: 1, az: 0, street: 'Prospect Ave'})), world = {homes, shops, commons: {x: 0, z: 40, ax: 1, az: 0, label: 'the corner of Prospect Ave & E 27th St'}};
  const S = new D.Society(world, null, 7); assert.equal(S.citizens.length, 8); assert.equal(S.shops[0].name, 'My Gifted Hands Catering');
  for (const c of S.citizens) { assert.match(c.home.block, /^\d+00 block of /); c.hunger = 90; c.wallet = 100; }
  S.tick(1); assert.ok(S.orders.length > 0, 'hungry neighbours order'); const o = S.orders[0];
  assert.ok(S.accept(o.id)); assert.equal(S.accept(S.orders[1]?.id), null, 'one run at a time');
  assert.equal(S.arrive(9999, 9999), null); const from = S.shops[o.from]; assert.ok(S.arrive(from.x, from.z).picked);
  const before = S.credits, who = S.citizens[o.who]; assert.ok(S.arrive(o.to.x, o.to.z).delivered); assert.equal(S.credits, before + o.pay); assert.ok(who.hunger < 60 && who.trust > 40 && !who.order);
  assert.equal(S.hire(who), false, 'trust first'); who.trust = 80; S.credits = 100; assert.ok(S.hire(who)); assert.equal(D.shiftAt(16, who), 'fleet');
  const copy = new D.Society(world, JSON.parse(JSON.stringify(S.save()))); assert.equal(copy.citizens[who.id].fleet, true); assert.equal(copy.credits, S.credits);
  assert.ok(S.talk(S.citizens[1]).length > 5); for (const f of S.feed) assert.doesNotMatch(f.text, /\b\d{3,5} (?!block)[A-Z]/, 'no house numbers in the feed');
  for (let i = 0; i < 2000; i++) S.tick(1); assert.ok(S.day > 1 && S.orders.length <= 6);
});
