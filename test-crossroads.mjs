// CROSSROADS: The Ninth Frequency — Howard's script is in the game word for word, every act plays, the choice carries forward.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const F = 'axiom0-casino/floor/', read = (f) => readFileSync(f, 'utf8');
const inline = (code) => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
const { BOOK, ACTS } = await import(inline(read(F + 'crossroads-book.js')));
const C = await import(inline(read(F + 'crossroads-core.js')));
const script = read('docs/scripts/crossroads/CROSSROADS-The-Ninth-Frequency.md');

test('nine acts, his titles, his order', () => {
  assert.deepEqual(ACTS.map((a) => a.title), ['Dead Air', 'The Man in the Photograph', 'Echoes of 18th and Vine', 'G in Yo Troost', 'The Other Kansas City', 'Everybody Knows Your Name', 'The Voice Beneath the City', 'Midnight on Troost', 'Slaughterhowze 8']);
  assert.equal(BOOK.cast.length, 8); assert.equal(BOOK.tagline, 'Every street remembers something.');
});
test('every spoken line and stage direction in the script is in the game, word for word', () => {
  const all = [...ACTS.flatMap((a) => a.beats), ...BOOK.finale]; let lines = 0;
  for (const b of all) { const t = b.text ?? b.items?.join('\n'); if (!t) continue; for (const piece of (b.items || [t])) assert.ok(script.includes(piece), piece.slice(0, 60)); if (b.k === 'line') lines++; }
  const spoken = [...script.matchAll(/^\*\*([A-Z][A-Z .,'"’]+(?:, [A-Z ]+)?):\*\* (.+)$/gm)].filter((m) => m[1] !== 'CAMERA').length + [...script.matchAll(/^> /gm)].length;
  assert.equal(lines, spoken, 'every line of dialogue and narration');
});
test('the three choices are his, and the choice is saved for Slaughterhaus 8', () => {
  assert.deepEqual(ACTS[7].beats.filter((b) => b.k === 'choice').map((b) => b.name), ['Remember', 'Forget', 'Cross']);
  const c = C.carry('cross', 7); assert.equal(c.choice, 'cross'); assert.equal(c.self, 7); assert.equal(C.carry('nonsense', 99).choice, 'remember'); assert.equal(C.CHOICE, 'crossroads.choice');
});
test('the rules: detector, photographs, the two years, nine witnesses, seven transmissions, the flood', () => {
  assert.ok(C.signal(5) > C.signal(60) && C.signal(200) === 0);
  assert.equal(C.seen(0, 0, 0, 0, -5), true); assert.equal(C.seen(0, 0, 0, 0, 5), false); assert.equal(C.seen(0, 0, 0, 0, 5, 0.6, true), true);
  const gl = new C.Gallery(); assert.ok(gl.fire()); assert.ok(!gl.fire()); for (let i = 0; i < 60; i++) gl.step(1 / 60); assert.ok(gl.charge < 1 && !gl.fire()); for (let i = 0; i < 90; i++) gl.step(1 / 60); assert.ok(gl.fire());
  const L = new C.Layers(); const m56 = C.MEMORIES.find((m) => m.layer === 1956); assert.ok(!L.take(m56)); L.flip(); assert.ok(L.take(m56));
  const w = new C.Witnesses(); C.WITNESSES.forEach((q, i) => w.judge(i, q.true)); assert.ok(w.done); assert.equal(w.self, 9); assert.equal(C.WITNESSES.length, 9);
  const ch = new C.Chamber(); assert.equal(ch.tune(1, 1), ''); [0, 1, 2].forEach((i) => ch.throwBreaker(i)); assert.ok(ch.lit);
  for (const f of C.TRANSMISSIONS) { ch.dial = f; for (let i = 0; i < 80; i++) ch.tune(0, 1 / 60); } assert.equal(ch.decoded, 7); assert.equal(C.TRANSMISSIONS.length, 7);
  for (let i = 0; i < 60 * 95; i++) ch.step(1 / 60); assert.ok(ch.drowned, 'the flood rises in 90 seconds');
});
test('Act V travels the nine districts his script names, on the shared Kansas City atlas', () => {
  assert.deepEqual(C.DISTRICTS.map((d) => d.name), ['Crossroads', 'Downtown and City Hall', 'West Bottoms', 'River Market', 'Southwest Boulevard', 'Troost Avenue', 'Prospect Avenue', 'Independence Avenue', 'I-70 and connecting corridors']);
  for (const d of C.DISTRICTS) assert.ok(d.lat > 39 && d.lat < 39.2 && d.lon > -94.7 && d.lon < -94.4, d.name);
  assert.match(read(F + 'crossroads.js'), /from '\.\/kc-live\.js'/);
});
test('it ships, has a door on the causeway, and leads to the next game', () => {
  const build = read('deploy/build-casino.mjs'); for (const f of ['crossroads.html', 'crossroads.js', 'crossroads.css', 'crossroads-book.js', 'crossroads-core.js']) assert.ok(build.includes(`'${f}'`), f);
  assert.match(read('src/site-assets.ts'), /'\/crossroads':'\/casino-floor\/crossroads\.html'/); assert.match(read(F + 'universe.js'), /'\/crossroads'/);
  assert.match(read(F + 'crossroads.html'), /href="\/slaughterhaus-8"/); assert.match(read(F + 'crossroads.html'), /href="\/slaughterhouse9\/"/);
});
