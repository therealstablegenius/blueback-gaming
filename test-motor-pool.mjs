// Every vehicle in the games is a true-size shape from one motor pool.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const F = 'axiom0-casino/floor/', dir = mkdtempSync(join(tmpdir(), 'pool-')); writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
for (const n of readdirSync(F).filter((f) => /^(motor-pool|i70-.*)\.js$/.test(f))) writeFileSync(join(dir, n), readFileSync(F + n, 'utf8').replaceAll('./three.module.js', pathToFileURL('node_modules/three/build/three.module.js').href));
const P = await import(pathToFileURL(join(dir, 'motor-pool.js')).href);
// [length, height] in metres: the range the real class of vehicle comes in
const REAL = {sedan: [4.6, 5.1, 1.4, 1.55], taxi: [4.6, 5.1, 1.4, 1.75], suv: [4.5, 5.1, 1.6, 1.85], minivan: [4.9, 5.4, 1.7, 1.95], coupe: [4.8, 5.2, 1.2, 1.4], fastback: [4.3, 4.6, 1.2, 1.4], bigsuv: [5.5, 5.9, 1.85, 2.05], pickup: [5.6, 6.2, 1.8, 2.05], cargo: [5.6, 6.2, 2.4, 2.8], hearse: [5.9, 6.5, 1.6, 1.85], ambulance: [5.6, 6.3, 2.4, 3.1], police: [4.7, 5.3, 1.4, 1.8], bike: [2.0, 2.6, 1.2, 1.9], roadster: [2.0, 2.6, 1.0, 1.4], boxtruck: [6.5, 9, 3, 4], bus: [12, 12.6, 3, 3.5], coach: [12, 14, 3.3, 4], schoolbus: [10, 12.5, 2.9, 3.4], fire: [8.5, 13, 2.8, 3.8], streetcar: [19, 24.5, 3.2, 5], semi: [18, 23, 3.8, 4.4], semishort: [15, 18.5, 3.8, 4.4], loco: [16, 23, 4, 5.2], antique: [3.6, 4.3, 1.7, 2], boat: [8, 10, 2, 3]};
test('every kind in the pool builds, with sound geometry and its real size', () => {
  for (const k of P.POOL_KINDS) { const d = P.shape(k), s = P.sizeOf(k), n = d.position.length / 3; assert.ok(n > 300 && n % 3 === 0, k); assert.ok(d.position.every(Number.isFinite) && d.normal.every(Number.isFinite), k + ': whole numbers'); assert.ok(n / 3 < 16000, `${k}: ${n / 3} triangles`); assert.ok(s.W < 3.6 || k === 'plane', k + ' fits its lane or track: ' + s.W); }
  for (const [k, [a, b, c, e]] of Object.entries(REAL)) { const s = P.sizeOf(k); assert.ok(s.L >= a && s.L <= b, `${k} is ${s.L.toFixed(2)} m long`); assert.ok(s.H >= c && s.H <= e, `${k} is ${s.H.toFixed(2)} m tall`); }
  assert.throws(() => P.shape('spaceship'), /motor pool/);
});
test('the everyday mix adds up and only names kinds that exist', () => {
  assert.ok(Math.abs(P.EVERYDAY.reduce((n, [, s]) => n + s, 0) - 1) < 1e-9); for (const [k] of P.EVERYDAY) assert.ok(P.POOL_KINDS.includes(k)); assert.equal(P.pickEveryday(0), 'sedan'); assert.ok(P.POOL_KINDS.includes(P.pickEveryday(0.9999)));
});
test('no real makes on them, and no block cars left where the pool took over', () => {
  const read = (f) => readFileSync(F + f, 'utf8'); assert.ok(!/Ford|Chevy|Chevrolet|Dodge|Toyota|Honda|Nissan|Datsun|Pontiac|Cadillac|Freightliner|Peterbilt|Kenworth|Amtrak|Union Pacific|BNSF/i.test(read('motor-pool.js')));
  for (const f of ['kc-vehicles.js', 'kc-traffic.js', 'kc-rides.js', 'paseo.js', 'truth-ave-traffic.js', 'truth-ave-police.js', 'truth-ave-vehicle.js', 'truth-ave-transit.js', 'bullet-train.js', 'gate70.js', 'ales-models.js', 'noir-models.js', 'heavell-kit.js', 'ozark-dive.js']) assert.ok(read(f).includes("from './motor-pool.js'"), f);
  assert.ok(!/carBody|carCabin/.test(read('truth-ave-traffic.js') + read('truth-ave.js') + read('gate70.js')));
  assert.ok(readFileSync('deploy/build-casino.mjs', 'utf8').includes("'motor-pool.js'"), 'the file ships');
});
