// Misfits Theater games on the story engine: each script is in its game word for word, every page ships with a door,
// and the saga carries Crossroads into Slaughterhaus 8.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const F = 'axiom0-casino/floor/', read = (f) => readFileSync(f, 'utf8'), inline = (c) => 'data:text/javascript;base64,' + Buffer.from(c).toString('base64');
const { parse } = await import('./tools/script-book.mjs');
const LIVE = ['slaughterhaus-8', 'alone', 'magic-girl-black', 'doobeflunkin'];
const src = (id) => { const d = 'docs/scripts/' + id + '/'; const md = readdirSync(d).find((f) => f.endsWith('.md') && !/Conversion/.test(f)); return read(d + md); };

for (const id of [...LIVE, 'the-gay-area']) test(`${id}: the game holds every line of the script, in order`, async () => {
  const { BOOK } = await import(inline(read(F + id + '-book.js'))), again = parse(src(id), read('docs/scripts/' + id + '/Scene-Camera-Breakdown.csv'));
  assert.deepEqual(BOOK.chapters.map((c) => c.beats), again.chapters.map((c) => c.beats), 'book is the script, regenerated');
  const s = src(id), body = s.slice(0, s.search(/^## (Production|Continuity)/im) > 0 ? s.search(/^## (Production|Continuity)/im) : s.length);
  const spoken = [...body.matchAll(/^\*\*([A-Z][A-Z0-9 .,'"’()\-&]*(?:, [A-Z ]+)?):\*\* (.+)$/gm)].filter((m) => m[1] !== 'CAMERA').length + [...body.matchAll(/^\*\*NARRATOR:\*\*\s*$/gm)].length;
  const lines = [...BOOK.chapters.flatMap((c) => c.beats), ...BOOK.finale].filter((b) => b.k === 'line');
  assert.equal(lines.length, spoken); for (const l of lines) if (l.who !== 'NARRATOR') assert.ok(s.includes(l.text), l.text.slice(0, 50));
  assert.ok(BOOK.chapters.length >= 8);
});
test('the four games ship, each with a route, a door, a page and the engine', () => {
  const build = read('deploy/build-casino.mjs'), routes = read('src/site-assets.ts'), uni = read(F + 'universe.js'), lobby = read('public/index.html');
  for (const f of ['story-engine.js', 'misfits.css', 'misfits-world.js']) assert.ok(build.includes(`'${f}'`), f);
  for (const id of LIVE) { for (const f of [id + '.html', id + '.js', id + '-book.js']) assert.ok(build.includes(`'${f}'`), f); assert.ok(routes.includes(`'/${id}':'/casino-floor/${id}.html'`)); assert.ok(uni.includes(`'/${id}'`)); assert.ok(lobby.includes(`href="/${id}"`)); assert.match(read(F + id + '.js'), /run\(\{ id: '/); }
  assert.ok(routes.includes("'/the-gay-area':'/casino-floor/the-gay-area.html'"));
  assert.ok(lobby.includes('href="/the-gay-area"'));
  for(const ext of ['.html','.css','.js','-city.js','-book.js'])assert.ok(build.includes("'the-gay-area"+ext+"'"));
});
test('the saga: Slaughterhaus 8 reads the Crossroads choice and plays the branch that is true', () => {
  assert.match(read(F + 'slaughterhaus-8.js'), /reads: 'crossroads'/);
  const eng = read(F + 'story-engine.js'); assert.match(eng, /crossroads\.choice/); assert.match(eng, /If the \(\\w\+\) save carried/);
  const { BOOK } = { BOOK: JSON.parse(read(F + 'slaughterhaus-8-book.js').replace(/^[\s\S]*?export const BOOK = /, '').replace(/;\s*$/, '')) };
  assert.ok(BOOK.chapters[0].beats.some((b) => b.k === 'stage' && /^If the Crossroads save carried Remember/.test(b.text)));
});
test('every objective in every live game becomes something to do', () => {
  for (const id of LIVE) { const { chapters } = JSON.parse(read(F + id + '-book.js').replace(/^[\s\S]*?export const BOOK = /, '').replace(/;\s*$/, '')); const items = chapters.flatMap((c) => c.beats.filter((b) => b.k === 'list').flatMap((b) => b.items)); assert.ok(items.length >= 8, id + ' objectives'); }
});
