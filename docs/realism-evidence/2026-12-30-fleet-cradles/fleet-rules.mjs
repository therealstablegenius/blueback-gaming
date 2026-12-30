import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const F=await import('data:text/javascript;base64,'+(await readFile(process.argv[2])).toString('base64'));
const rnd = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
test('fleet: boards are legal, Howard never repeats or peeks, and games end', () => {
  let shots = 0; for (let s = 1; s <= 60; s++) { const r = rnd(s), b = new F.Board().random(r); const cells = b.ships.flatMap((q) => q.cells); assert.equal(cells.length, 17); assert.equal(new Set(cells).size, 17); let n = 0; while (!b.lost) { const i = F.howardAims(b, r); assert.ok(b.fire(i), 'fresh square'); n++; assert.ok(n <= 100); } shots += n; }
  assert.ok(shots / 60 < 55 && shots / 60 > 30, 'he is good, not psychic: ' + shots / 60); const b = new F.Board(); assert.equal(b.put(0, 6, false), false); assert.equal(b.put(0, 5, false), true); assert.equal(b.put(1, 7, true), false); assert.equal(b.fire(5).hit, true); assert.equal(b.fire(5), null); assert.equal(b.fire(-1), null); assert.equal(b.fire(1.5), null);
});
