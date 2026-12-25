// Scoped, read-only floor plan checks. Run after the root npm install:
// node --test tests/realism/keep-floor.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { load } from '../../tools/keep-solve.mjs';
const root = new URL('../../axiom0-casino/floor/', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const inline = (code) => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
const three = import.meta.resolve('three');
const deep = (file) => inline(read(file).replace(/'\.\/(keep-[\w-]+\.js)'/g, (_, name) => "'" + deep(name) + "'"));
const human = inline(read('truth-ave-humans.js').replace("'./three.module.js'", "'" + three + "'"));
globalThis.matchMedia = () => ({ matches: false });
globalThis.innerWidth = 1280;
const view = await import(inline(read('keep-view.js')
  .replace("'./three.module.js'", "'" + three + "'")
  .replace("'./truth-ave-humans.js'", "'" + human + "'")
  .replace("'./keep-core.js'", "'" + deep('keep-core.js') + "'")));
const { level } = await load('keep-levels.js');
const { floorSections, floorFinish } = view;

test('all 13 houses preserve every authored solid interval, hole and room-specific finish', () => {
  for (let n = 1; n <= 13; n++) {
    const L = level(n), sections = floorSections(L);
    // Every 1/40 m authored cell: exactly one surface on solid floor, else none.
    for (let x = 0; x < L.len; x++) {
      const solid = L.floors.some(([a,b]) => x >= a && x < b);
      const hits = sections.filter(s => x >= s.a && x < s.b);
      assert.equal(hits.length, +solid, 'house ' + n + ' cell ' + x);
      if (solid) assert.equal(hits[0].kind, L.rooms.find(r => x >= r.x0 && x < r.x1).floor);
    }
    for (let i=1;i<sections.length;i++) {
      const a=sections[i-1], b=sections[i];
      assert.ok(a.b <= b.a);
      assert.ok(a.b !== b.a || a.kind !== b.kind, 'adjacent same-finish pieces should be coalesced');
    }
  }
});

test('Tale 3 rotten opening is not filled; ceramic and rotten flooring meet at 47 m', () => {
  const L = level(3);
  assert.deepEqual(floorSections(L), [
    {a:0,b:520,kind:'boards'},
    {a:520,b:1484,kind:'boards_rot'},
    {a:1584,b:1880,kind:'boards_rot'},
    {a:1880,b:2400,kind:'tile'},
  ]);
  assert.equal((1584-1484)/40, 2.5);
  assert.equal(1880/40, 47);
});

test('eight tile courses and sixteen plank courses have physical dimensions; all surfaces are dielectric', () => {
  assert.equal(floorFinish('tile').x / 8, 0.30);
  assert.equal(floorFinish('tile').z / 8, 0.30);
  assert.equal(floorFinish('boards').z / 16, 0.14);
  assert.equal(floorFinish('boards_rot').z / 16, 0.14);
  assert.ok(floorFinish('boards_wet').roughness < floorFinish('boards').roughness);
  assert.ok(floorFinish('linoleum').roughness < floorFinish('carpet').roughness);
  // Confirm the material factory, not an invented material in the test.
  assert.match(read('keep-view.js'), /roughness: finish\.roughness, metalness: 0/);
  assert.match(read('keep-view.js'), /map\.offset\.x = M\(a\) \/ finish\.x/);
});
