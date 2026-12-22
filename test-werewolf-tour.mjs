// The werewolf tour cities (Dubai, Cape Town, Tokyo, Anchorage): every stage and nightmare sits inside the city's
// map, the Fold holds stages 8 and 9, the engine has the two east-west and two north-south roads it needs, and
// each city tells all nine nightmares in its own words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'tour-'));
copyFileSync('axiom0-casino/floor/werewolf-tour.js', join(dir, 'werewolf-tour.mjs'));
const { tourCities, TOUR_ORDER } = await import(pathToFileURL(join(dir, 'werewolf-tour.mjs')).href);
const raw = tourCities((d) => ({ ...d, transit: [{ lane: 0 }, { lane: 0 }, { lane: 0 }] }), () => null);

const inside = (box, lat, lon) => lat >= box[0] && lat <= box[2] && lon >= box[1] && lon <= box[3];

test('four cities, in tour order, all werewolf games', () => {
  assert.deepEqual(Object.keys(raw), TOUR_ORDER);
  for (const c of Object.values(raw)) { assert.equal(c.werewolf, true); assert.match(c.title, /WEREWOLF IN /); }
});

for (const id of TOUR_ORDER) {
  test(`${id}: stages, roads, Fold and nightmares fit the map`, () => {
    const c = raw[id], box = c.offline;
    assert.equal(c.landmarks.length, 9); assert.equal(c.tasks.length, 9);
    for (const l of c.landmarks) assert.ok(inside(box, l.lat, l.lon), `${l.name} is inside the map`);
    assert.ok(c.arterials.filter((a) => a.lat1 === a.lat2).length >= 2, 'two east-west roads');
    assert.ok(c.arterials.filter((a) => a.lon1 === a.lon2).length >= 2, 'two north-south roads');
    for (const i of [7, 8]) {
      const l = c.landmarks[i];
      assert.ok(Math.abs(l.lon - c.truth.lon) < 1e-9 && l.lat >= c.truth.lat1 && l.lat <= c.truth.lat2, `stage ${i + 1} is in the Fold`);
    }
    assert.match(c.tasks[8].title, /^9\. CURSE BREAKER: /);
    assert.equal(c.nightmares.length, 9);
    for (const n of c.nightmares) {
      for (const k of ['title', 'place', 'say', 'win', 'fact']) assert.ok(n[k] && !/London|Thames|Soho|Piccadilly|Big Ben/.test(n[k]), `nightmare ${n.id} ${k} is this city's`);
      if (n.id < 9) assert.ok(inside(box, n.lat, n.lon), `nightmare ${n.id} is inside the map`);
    }
    for (const s of Object.values(c.story.scripts)) assert.ok(!/London|Thames|Big Ben/.test(s));
    assert.equal(c.set.food.length, 3);
  });
}
