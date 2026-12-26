// Real roofs: the picture route, and the picture landing on the right roof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {GRID, kcMap, tileBox} from './src/kc-tiles.ts';
const dir = mkdtempSync(join(tmpdir(), 'roof-')); process.on('exit', () => rmSync(dir, {recursive: true, force: true})); writeFileSync(join(dir, 'r.mjs'), readFileSync('axiom0-casino/floor/kc-roofs.js', 'utf8').replace(/^import .*$/mg, ''));
const R = await import(pathToFileURL(join(dir, 'r.mjs')).href), jpg = new Uint8Array(5000).fill(7); jpg[0] = 0xff; jpg[1] = 0xd8;
test('the state is asked once for the exact square, in its own proportions, and errors are never kept', async () => {
  const asked = [], saved = new Map(), cache = {match: async (k) => saved.get(k)?.clone(), put: async (k, v) => { saved.set(k, v); }}, get = (p, fetch, init) => kcMap(new Request('https://x.test' + p, init), {fetch, cache});
  const good = async (u) => { asked.push(new URL(u)); return new Response(jpg); }, [a, b] = await Promise.all([get('/api/kc/photo/46/64?w=2000', good), get('/api/kc/photo/46/64?w=2000', good)]);
  assert.equal(a.headers.get('Content-Type'), 'image/jpeg'); assert.equal((await b.arrayBuffer()).byteLength, 5000); await get('/api/kc/photo/46/64?w=2000', good); assert.equal(asked.length, 1);
  const q = asked[0].searchParams, box = q.get('bbox').split(',').map(Number), [w, h] = q.get('size').split(',').map(Number); assert.deepEqual(box, tileBox(46, 64).map((n) => +n.toFixed(6))); assert.ok(Math.abs((box[2] - box[0]) / (box[3] - box[1]) - w / h) < 1e-6, 'or the service widens it'); assert.equal(asked[0].hostname, 'stateimagery.msdis.missouri.edu');
  await get('/api/kc/photo/46/65?w=99999', good); assert.equal(asked[1].searchParams.get('size'), '1000,800');
  const n = saved.size; for (const bad of [async () => new Response('{"error":{}}'), async () => new Response(jpg, {status: 500}), async () => { throw Error('down'); }]) assert.equal((await get('/api/kc/photo/1/1', bad)).status, 502); assert.equal(saved.size, n);
  for (const p of ['/api/kc/photo/88/1', '/api/kc/photo/1/145', '/api/kc/photo/x/1', '/api/kc/photo/1']) assert.equal((await get(p, good)).status, 404); assert.equal((await get('/api/kc/photo/1/1', good, {method: 'POST'})).status, 405); assert.ok(GRID.cols === 88);
});
test('a roof gets the part of the picture it stands on, and an empty picture is not used', () => {
  const uv = R.roofUV([10, 5, -20, 110, 5, -120], {x: 100, z: 50}, {x: 0, z: 130}, {x: 400, z: -270}); assert.deepEqual([...uv].map((v) => +v.toFixed(4)), [0.275, 0.25, 0.525, 0.5]);
  assert.equal(R.blank(new Uint8ClampedArray(1024).fill(0)), true); assert.equal(R.blank(Uint8ClampedArray.from({length: 1024}, (_, i) => (i * 37) % 255)), false);
});
test('the photo of a house is centred on it, and never runs off its picture', () => {
  const sw = {lat: 39.076, lon: -94.554}, g = {dLat: 0.004, dLon: 0.005}, f = R.frameAt(39.078, -94.5515, sw, g); assert.ok(Math.abs(f.x + f.w / 2 - 0.5) < 1e-9 && Math.abs(f.y + f.h / 2 - 0.5) < 1e-9 && f.w > 0.1 && f.w < 0.11);
  const n = R.frameAt(39.07999, -94.55399, sw, g); assert.ok(n.x === 0 && n.y === 0); const s = R.frameAt(39.07601, -94.54901, sw, g); assert.ok(s.x + s.w <= 1 && s.y + s.h <= 1);
});
test('the map opens as it always has: photo views are choices on a building card', () => {
  const m = readFileSync('axiom0-casino/floor/kc-3d.js', 'utf8'); assert.match(m, /roofs\.show\(false\);/); assert.equal((m.match(/real\.start\(\)/g) || []).length, 1); assert.match(m, /if \(real\.key\) add\('Whole house in 3D'/); assert.match(m, /b \? \[photoChoices\(c\)\]/);
});
