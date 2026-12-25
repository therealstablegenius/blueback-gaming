// THE THINGS WE KEEP, the Keeper-style rebuild: every house is winnable from a fresh start and carrying everything,
// standing still never wins, every tale is Howard's text word for word, and every line the game says can be narrated.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { load, STARTS, unzip } from './tools/keep-solve.mjs';
const require = createRequire(import.meta.url);
const OLD = require('./axiom0-casino/floor/the-things-we-keep.js');
const C = await load('keep-core.js'), B = await load('keep-book.js'), L = await load('keep-levels.js'), SAY = await load('keep-say.js');
const tapes = JSON.parse(readFileSync(new URL('./keep-tapes.json', import.meta.url)));
const flat = (t) => (Array.isArray(t) ? t.join(' ') : t);

test('every house is won on its recorded tape, from both starts', () => {
  for (let n = 1; n <= 13; n++) STARTS.forEach((s, k) => {
    const r = new C.Run(n, s); for (const f of unzip(tapes[n][k])) { r.step(f); if (r.done || r.lost) break; }
    assert.equal(r.done, 'decided', `house ${n} start ${k}: ${r.done || r.lost || 'timeout'}`); const res = r.results(); assert.equal(res.clean, 100); assert.equal(res.truths, 3);
  });
});
test('standing still, or holding steady forever, never wins a house', () => {
  for (const n of [1, 5, 9, 13]) for (const i of [{}, { h: true }]) { const r = new C.Run(n); for (let k = 0; k < 60 * 200 && !r.done && !r.lost; k++) r.step(i); assert.notEqual(r.done, 'decided', `house ${n}`); }
});
test('the tales are Howard\u2019s, word for word', () => {
  assert.equal(B.TALES.length, 12);
  B.TALES.forEach((t, i) => { const o = OLD.EPISODES[i]; for (const k of ['title', 'thing', 'item', 'line', 'keep', 'leave', 'destroy', 'place', 'city']) assert.equal(t[k], o[k], `tale ${i + 1} ${k}`); assert.equal(flat(t.body), flat(o.body), `tale ${i + 1} body`); });
  assert.equal(B.FINALE.title, OLD.FINALE.title);
  for (const [kept, want] of [[0, 'clean-hands'], [6, 'the-shelf'], [12, 'the-house-keeps-you']]) assert.equal(C.ending(kept, { fled: 0, score: 2000 }), want);
});
test('every house has three truths, a thing, and its tale read as beats', () => {
  for (let n = 1; n <= 13; n++) { const lv = L.level(n, { kept: 0 }); assert.ok(lv.truths.length >= 3, `house ${n} truths`); assert.ok(lv.thing, `house ${n} thing`); assert.ok(lv.beats.length >= 2, `house ${n} beats`); }
  const said = new Set(SAY.ALL); for (let n = 1; n <= 13; n++) for (const s of L.sentences(n)) assert.ok(said.has(s), `narrated: ${s.slice(0, 40)}`);
  for (const t of B.TALES) for (const k of ['thing', 'item', 'line', 'keep', 'leave', 'destroy']) assert.ok(said.has(t[k]), `narrated tale ${k}`);
});
test('the page ships every file it loads', () => {
  const build = readFileSync(new URL('./deploy/build-casino.mjs', import.meta.url), 'utf8');
  for (const f of ['keep-book.js', 'keep-core.js', 'keep-levels.js', 'keep-view.js', 'keep-say.js', 'keep-game.js', 'keeper-sound.js', 'truth-ave-humans.js', 'narrator.js']) assert.ok(build.includes(`'${f}'`), f);
});
