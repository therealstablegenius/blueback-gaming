// Issue #729: a half tile must not become permanent. When a tile source fails, the
// partial square stands and is useful; when the source recovers, a bounded retry
// replaces the live geometry AND colliders with the complete copy, atomically -
// and the persistent cache only ever holds complete tiles. Same fixture, mock
// Cache Storage and synthetic clocks as the #729 reproduction; network denied.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import * as S from './src/kc-tiles.ts';
import {fakeSources} from './deploy/kc-fixture.mjs';
const dir = join(tmpdir(), 'kc-recovery-' + process.pid); mkdirSync(dir, {recursive: true});
const three = pathToFileURL('node_modules/three/build/three.module.js').href;
for (const n of ['kc-grid', 'kc-live', 'truth-ave-core']) writeFileSync(join(dir, n + '.mjs'), readFileSync(`axiom0-casino/floor/${n}.js`, 'utf8').replace("'./three.module.js'", `'${three}'`).replace("'./kc-grid.js'", "'./kc-grid.mjs'"));
writeFileSync(join(dir, 'three.module.mjs'), readFileSync('axiom0-casino/floor/three.module.js', 'utf8'));
const G = await import(pathToFileURL(join(dir, 'kc-grid.mjs')).href), L = await import(pathToFileURL(join(dir, 'kc-live.mjs')).href), C = await import(pathToFileURL(join(dir, 'truth-ave-core.mjs')).href), THREE = await import('three');
const geo = C.makeGeodesic(), {c, r} = G.tileAt(39.0768, -94.5522), key = c + ',' + r;
const center = geo.toMeters(39.0768, -94.5522), sw = G.tileSW(c + 2, r), away = geo.toMeters(sw.lat + .001, sw.lon + .001);
const originalFetch = globalThis.fetch, originalDate = Date.now, originalPerf = performance.now;
const mockCache = () => { const map = new Map(); return {map, async match(k) { return map.get(k)?.clone(); }, async put(k, v) { map.set(k, v.clone()); }, async delete(k) { return map.delete(k); }}; };
const settle = async (store) => { for (let i = 0; i < 1000; i++) { if (!store.active && !store.queue.length) { await new Promise(setImmediate); return; } await new Promise(setImmediate); } throw Error('tile jobs did not settle'); };
function setup(layer, persist) {
  let clock = 1000, failed = true;
  const client = mockCache(), server = mockCache(), calls = [], events = [];
  globalThis.fetch = () => { throw Error('external network forbidden'); };
  Date.now = () => 1_000_000 + clock; performance.now = () => clock;
  if (persist) globalThis.caches = {open: async () => client}; else delete globalThis.caches;
  const fetcher = async (path) => { calls.push(path); return S.kcMap(new Request('https://fixture.invalid' + path), {cache: server, fetch: fakeSources({onlyReal: true, fail: failed ? [layer] : []})}); };
  const store = new G.TileStore((lat, lon) => geo.toMeters(lat, lon), {fetcher});
  const city = new L.LiveCity(new THREE.Group(), geo, {store, materials: L.kcMaterials({value: 0}), ring: 0,
    onTile: (t) => events.push(['on', t.c + ',' + t.r, t.missing.join(',')]), offTile: (t) => events.push(['off', t.c + ',' + t.r, t.missing.join(',')])});
  const at = async (p) => { city.update(p.x, p.z); await settle(store); city.update(p.x, p.z); };
  const targetCalls = () => calls.filter((p) => p.endsWith('/' + c + '/' + r)).length;
  return {client, server, store, city, events, at, targetCalls, recover() { failed = false; }, advance(ms) { clock += ms; }};
}
const restore = () => { Date.now = originalDate; performance.now = originalPerf; globalThis.fetch = originalFetch; delete globalThis.caches; };
for (const layer of ['buildings', 'addresses', 'streets', 'water']) {
  test(layer + ': bounded retry swaps the complete tile into the active scene, geometry and colliders together', async () => {
    try {
      const x = setup(layer, false);
      await x.at(center);
      const first = x.city.live.get(key);
      assert.deepEqual(first.tile.missing, [layer]); assert.equal(x.targetCalls(), 1);
      x.recover(); x.advance(61_000); await x.at(center);
      const e = x.city.live.get(key);
      assert.notStrictEqual(e, first, 'the live entry was replaced');
      assert.deepEqual(e.tile.missing, []); assert.deepEqual([e.tile.buildings.length, e.tile.colliders.length, e.group.children.length], [18, 184, 13], 'the complete fixture square, not the partial one');
      assert.deepEqual(x.store.get(c, r).missing, [], 'the store holds the complete tile');
      assert.equal(x.targetCalls(), 2, 'exactly one retry request');
      assert.deepEqual(x.events.filter((q) => q[1] === key), [['on', key, layer], ['off', key, layer], ['on', key, '']], 'offTile/onTile fired together at the swap');
    } finally { restore(); }
  });
  test(layer + ': a half tile is never persisted; recovery persists the complete tile and re-entry is free', async () => {
    try {
      const x = setup(layer, true);
      await x.at(center);
      assert.deepEqual(x.city.live.get(key).tile.missing, [layer]);
      assert.equal(x.client.map.size, 0, 'the half tile never entered Cache Storage');
      x.recover(); x.advance(61_000); await x.at(center);
      assert.deepEqual(x.city.live.get(key).tile.missing, []); assert.equal(x.targetCalls(), 2);
      const stored = x.client.map.get('/api/kc/tile/' + c + '/' + r);
      assert.ok(stored, 'the complete tile is persisted after recovery'); assert.deepEqual((await stored.clone().json()).missing, []);
      await x.at(away); assert.ok(!x.city.live.has(key)); await x.at(center);
      assert.deepEqual(x.city.live.get(key).tile.missing, []); assert.equal(x.targetCalls(), 2, 'leaving and returning costs no new request');
    } finally { restore(); }
  });
  test(layer + ': while the source stays down the partial scene stands and retries stay bounded', async () => {
    try {
      const x = setup(layer, false);
      await x.at(center);
      const first = x.city.live.get(key); assert.deepEqual(first.tile.missing, [layer]);
      x.advance(61_000); await x.at(center);
      assert.strictEqual(x.city.live.get(key), first, 'usable partial geometry is kept, not torn down');
      assert.equal(x.targetCalls(), 2, 'one bounded retry');
      x.advance(120_000); await x.at(center);
      assert.strictEqual(x.city.live.get(key), first); assert.equal(x.targetCalls(), 3, 'the next retry waits for the doubled backoff');
    } finally { restore(); }
  });
}
test('the store itself: a stale in-memory half tile reloads, a fresh store is served by the persisted complete tile', async () => {
  try {
    let failed = true, calls = 0, wall = 1_000_000;
    const client = mockCache(), server = mockCache();
    globalThis.fetch = () => { throw Error('external network forbidden'); };
    Date.now = () => wall; performance.now = () => 1000;
    globalThis.caches = {open: async () => client};
    const open = () => new G.TileStore((a, b) => geo.toMeters(a, b), {fetcher: async (path) => { calls++; return S.kcMap(new Request('https://fixture.invalid' + path), {cache: server, fetch: fakeSources({onlyReal: true, fail: failed ? ['buildings'] : []})}); }});
    const s = open();
    assert.deepEqual((await s.load(c, r)).missing, ['buildings']);
    assert.equal(client.map.size, 0, 'partial not persisted');
    assert.deepEqual((await s.load(c, r)).missing, ['buildings'], 'the fresh partial is still served - no request storm');
    assert.equal(calls, 1);
    failed = false; wall += 61_000;
    assert.deepEqual((await s.load(c, r)).missing, [], 'once stale, the same store asks again and heals');
    assert.equal(calls, 2);
    assert.deepEqual((await open().load(c, r)).missing, [], 'a fresh store loads the complete tile');
    assert.equal(calls, 2, 'served by the persisted complete tile');
    assert.equal(client.map.size, 1);
  } finally { restore(); }
});
