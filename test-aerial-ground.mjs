import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('./axiom0-casino/floor/geo-tiles.js', import.meta.url), 'utf8');
const crop = new Function(src.match(/export (function tileCrop[\s\S]*?\n})/)[1] + '; return tileCrop;')();

test('no detail ring asks for photos the USGS service does not have (past zoom 16)', () => {
  const zooms = [...src.matchAll(/\{ z: (\d+), r:/g)].map((m) => +m[1]);
  assert.ok(zooms.length >= 5); assert.ok(Math.max(...zooms) <= 16, `zooms ${zooms}`);
});
test('a missing photo is replaced by exactly its own piece of the coarser one', () => {
  assert.deepEqual(crop(10, 20, 16, 16), { x: 10, y: 20, repeat: 1, u: 0, v: 0 });
  assert.deepEqual(crop(10, 20, 16, 15), { x: 5, y: 10, repeat: 0.5, u: 0, v: 0.5 }); // north-west quarter
  assert.deepEqual(crop(11, 21, 16, 15), { x: 5, y: 10, repeat: 0.5, u: 0.5, v: 0 }); // south-east quarter
  assert.deepEqual(crop(11, 21, 16, 14), { x: 2, y: 5, repeat: 0.25, u: 0.75, v: 0.5 });
});

test('Kansas City in 3D asks for a zoom the photo service has', () => {
  const src = readFileSync(new URL('./axiom0-casino/floor/kc-3d.js', import.meta.url), 'utf8');
  const line = src.split('\n').find((l) => /const z = .*merc\(/.test(l));
  assert.ok(line, 'imagery zoom line found');
  assert.match(line, /const z = 1[0-6],/);
});
