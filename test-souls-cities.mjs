// The living map's population, Howard's table (2026-12-27): Kansas City 50,000 ·
// St. Louis 75,000 · Chicago 100,000 · Oklahoma 75,000 = 300,000 semi-souls on one
// continuous map. Semi-souls = statistical citizens with wake-on-talk lives —
// deterministic character records, never sentience. Every city runs the exact
// Kansas City process (kc-souls makeSouls + a living core at its own scale);
// Kansas City's own people are pinned to their pre-expansion values below, so
// growing the world cannot quietly rewrite a single Kansas Citian.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'souls-'));
const floor = async (n) => { writeFileSync(join(dir, n + '.mjs'), readFileSync(`axiom0-casino/floor/${n}.js`, 'utf8').replaceAll(".js'", ".mjs'")); return import(pathToFileURL(join(dir, n + '.mjs')).href); };
const G = await floor('kc-grid');
await floor('kc-society'); await floor('kc-living-core'); await floor('kc-municipal-justice');
const t0 = performance.now();
const S = await floor('kc-souls');
const buildMs = performance.now() - t0;

test('Kansas City is exactly who it was before the world grew', () => {
  assert.equal(S.POP, 50000);
  assert.equal(S.TILES.length, 313);
  assert.equal(S.TILES[0], '46,64');
  assert.equal(S.TILES[S.TILES.length - 1], '52,55');
  assert.deepEqual(S.blockOf(46, 64), [0, 160]);
  const s0 = S.soul(0), s42 = S.soul(42), sLast = S.soul(49999);
  assert.deepEqual({ name: s0.name, age: s0.age, job: s0.job, workplace: s0.workplace }, { name: 'Brianna Gaines', age: 49, job: 'Hospital technician', workplace: 'hospital' });
  assert.deepEqual({ name: s42.name, age: s42.age, job: s42.job, workplace: s42.workplace }, { name: 'Elijah Moten', age: 82, job: 'Electrician', workplace: 'city' });
  assert.deepEqual({ name: sLast.name, age: sLast.age, job: sLast.job, workplace: sLast.workplace }, { name: 'Keisha Bell', age: 38, job: 'Mechanic', workplace: 'city' });
  assert.deepEqual(S.ties(42, [43, 44]), [{ id: 43, kind: 'partner' }, { id: 44, kind: 'partner' }, { id: 4138, kind: 'sibling across town' }, { id: 49, kind: 'friend' }, { id: 35, kind: 'friend' }, { id: 73, kind: 'friend' }, { id: 11, kind: 'friend' }, { id: 48, kind: 'coworker' }, { id: 36, kind: 'coworker' }, { id: 106, kind: 'rival' }]);
  assert.equal(S.line(S.soul(7), 'god', true), "Howard the Oracle, in person. Fine. Fix the potholes and I'll believe.");
});

test("Howard's table: four cities, 300,000 semi-souls, each city's blocks partition its count exactly", () => {
  assert.deepEqual(S.SOUL_CITIES.map((c) => [c.key, c.POP]), [['KC', 50000], ['STL', 75000], ['CHI', 100000], ['OK', 75000]]);
  assert.equal(S.POP_TOTAL, 300000);
  assert.deepEqual(S.SOUL_CITIES.map((c) => c.TILES.length), [313, 469, 625, 469]);
  for (const city of S.SOUL_CITIES) {
    let covered = 0;
    for (const k of city.TILES) {
      const [c, r] = k.split(',').map(Number);
      assert.ok(G.onGrid(c, r), `${city.key} tile ${k} is on the map`);
      const b = city.blockOf(c, r);
      covered += b[1] - b[0];
    }
    assert.equal(covered, city.POP, `${city.key} blocks cover its whole population, no overlaps, no gaps`);
    assert.equal(city.soul(city.POP), null);
    assert.equal(city.soul(-1), null);
  }
});

test('the same process in every city: deterministic souls, ties, lines, stories; no two cities share a person', () => {
  for (const city of S.SOUL_CITIES) {
    for (const id of [0, 1, 42, 4096, Math.floor(city.POP / 2), city.POP - 1]) {
      assert.deepEqual(city.soul(id), city.soul(id), `${city.key} soul ${id} is the same person every time`);
      const s = city.soul(id);
      assert.ok(s.name && s.job && s.workplace && s.age >= 19, `${city.key} soul ${id} has a name, a job, an age`);
      assert.ok(city.ties(id).length >= 4, `${city.key} soul ${id} has ties`);
      assert.ok(city.line(s, 'work').length > 0 && city.story(s).includes(s.name), `${city.key} soul ${id} speaks and has a story`);
    }
  }
  const fives = S.SOUL_CITIES.map((c) => c.soul(5).name);
  assert.equal(new Set(fives).size, 4, 'resident number 5 is a different person in each city: ' + fives.join(' / '));
});

test('residents settle onto a tile of real houses in every city', () => {
  const tile = (c, r) => ({
    c, r,
    streets: [{ cls: 2, width: 10, pts: Array.from({ length: 17 }, (_, i) => ({ x: 0, z: -400 + i * 50 })) }],
    addresses: Array.from({ length: 24 }, (_, i) => ({ num: String(100 + i * 100), street: 'Test Ave', x: 8, z: -380 + i * 33 })),
    buildings: Array.from({ length: 24 }, (_, i) => ({ kind: 1, pts: [{ x: 10, z: -380 + i * 33 }] })),
  });
  for (const city of S.SOUL_CITIES) {
    const [c, r] = city.TILES[0].split(',').map(Number);
    const settled = city.settle(tile(c, r));
    assert.equal(settled.length, 160, `${city.key} first block settles its 160 residents`);
    assert.ok(settled.every((p) => p.id >= 0 && p.id < 160 && p.home.block.endsWith('block of Test Ave')), `${city.key} residents hold homes on the block, never a house number`);
    assert.ok(city.households(settled).size > 0, `${city.key} households form under shared roofs`);
  }
});

test('a map square routes to its own city, and open country to nobody', () => {
  assert.equal(S.soulsForTile(46, 64)?.key, 'KC');
  assert.equal(S.soulsForTile(917, -47)?.key, 'STL');
  assert.equal(S.soulsForTile(1430, 764)?.key, 'CHI');
  assert.equal(S.soulsForTile(-547, -839)?.key, 'OK');
  assert.equal(S.soulsForTile(500, 0), null);
  assert.equal(S.citySouls('CHI').POP, 100000);
  assert.equal(S.citySouls('NOWHERE'), null);
});

test('step cost at 300,000: full-population soul generation and whereNow pass, measured', () => {
  let soulMs = 0, stepMs = 0, total = 0;
  const per = [];
  for (const city of S.SOUL_CITIES) {
    let t = performance.now();
    const souls = new Array(city.POP);
    for (let id = 0; id < city.POP; id++) souls[id] = city.soul(id);
    const gMs = performance.now() - t; soulMs += gMs;
    t = performance.now();
    let awake = 0;
    for (const s of souls) { const w = city.whereNow(s, 14, 3); if (w !== 'asleep') awake++; }
    const wMs = performance.now() - t; stepMs += wMs;
    total += city.POP;
    per.push(`${city.key}: soul ${(gMs / city.POP * 1000).toFixed(2)} ms/1k, whereNow ${(wMs / city.POP * 1000).toFixed(2)} ms/1k, awake@14:00 ${awake}`);
    assert.equal(souls.filter(Boolean).length, city.POP, `${city.key} generated every citizen`);
  }
  console.log(`[souls] registry build (4 spirals + 4 living cores): ${buildMs.toFixed(1)} ms`);
  console.log(`[souls] ${per.join('\n[souls] ')}`);
  console.log(`[souls] TOTAL ${total}: soul generation ${soulMs.toFixed(1)} ms (${(soulMs / total * 1000).toFixed(2)} ms/1k), full whereNow step ${stepMs.toFixed(1)} ms (${(stepMs / total * 1000).toFixed(2)} ms/1k citizens)`);
  assert.equal(total, 300000);
});
