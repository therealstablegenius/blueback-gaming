// The photographed city (Google Photorealistic 3D Tiles): key handling, page policy, and that it stands where our map stands.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import * as THREE from 'three'; import {kcMap} from './src/kc-tiles.ts'; import {sitePagePolicy} from './src/site-assets.ts';
const src = readFileSync('axiom0-casino/floor/kc-real.js', 'utf8').replace("'./three.module.js'", JSON.stringify(import.meta.resolve('three')));
const {placeEarth} = await import('data:text/javascript,' + encodeURIComponent(src));
const ask = async (realKey, method = 'GET') => { const r = await kcMap(new Request('https://x.test/api/kc/real', {method}), {realKey}); return [r.status, await r.json()]; };
test('the key route answers only with a well-formed browser key', async () => {
  const key = 'AIza' + 'a'.repeat(35);
  assert.deepEqual(await ask(key), [200, {key}]); assert.deepEqual(await ask(undefined), [200, {key: null}]); assert.deepEqual(await ask('some-secret'), [200, {key: null}]); assert.equal((await ask(key, 'POST'))[0], 405);
});
test('only the 3D map page may start the mesh decoder worker', () => {
  assert.match(sitePagePolicy('/casino-floor/kc-3d.html'), /worker-src 'self' blob:/); assert.doesNotMatch(sitePagePolicy('/casino-floor/truth-ave.html') || '', /worker-src[^;]*blob:/);
});
test('earth-centred points land on our map: x east, y up, z south', async () => {
  const {Ellipsoid} = await import('3d-tiles-renderer/three'), e = new Ellipsoid(6378137, 6378137, 6356752.314245), D = Math.PI / 180, m = placeEarth(e, 39.0766, -94.5521, 1000, -2000, 225);
  const at = (lat, lon, sea) => e.getCartographicToPosition(lat * D, lon * D, sea - 30.5, new THREE.Vector3()).applyMatrix4(m);
  const p = at(39.0766, -94.5521, 225); assert.ok(p.distanceTo(new THREE.Vector3(1000, 0, -2000)) < 0.01);
  const n = at(39.0776, -94.5521, 225), q = at(39.0766, -94.5511, 225), up = at(39.0766, -94.5521, 235); assert.ok(Math.abs(n.z + 2111) < 1 && Math.abs(q.x - 1086.5) < 1 && Math.abs(up.y - 10) < 0.01);
});
test('photographs are streamed, credited and never stored by us', () => {
  const page = readFileSync('axiom0-casino/floor/kc-3d.html', 'utf8'), map = readFileSync('axiom0-casino/floor/kc-3d.js', 'utf8');
  assert.match(page, /id="google"[^>]*><b translate="no">Google Maps<\/b>/); assert.match(map, /real\.words\(\)/); assert.doesNotMatch(src, /caches|indexedDB|localStorage/); assert.doesNotMatch(readFileSync('src/kc-tiles.ts', 'utf8'), /tile\.googleapis/);
  assert.doesNotMatch(src + map + page, /AIza[\w-]{35}/);
});
