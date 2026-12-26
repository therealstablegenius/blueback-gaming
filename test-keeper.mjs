// Keeper of the Rage: every run can be won, none wins itself, and the words, maps and doors are all there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { load, pad, unzip, MACRO, WORST } from './tools/keeper-solve.mjs';
import { SITE_REDIRECTS, sitePagePolicy } from './src/site-assets.ts';
import { GAMES, policyHtml } from './deploy/policies.mjs';
const F = 'axiom0-casino/floor/', C = await load(F + 'keeper-core.js'), B = await load(F + 'keeper-book.js'), G = await load(F + 'keeper-gps.js'), TAPES = JSON.parse(readFileSync('keeper-tapes.json')), PACK = JSON.parse(readFileSync('assets/packs/blueback_keeper_rage_pack.json'));
const all = Array.from({ length: 81 }, (_, i) => [Math.floor(i / 9), i % 9]), id = (k, n) => `S${k + 1}E${n + 1}`;

test('all 81 runs can be finished from the worst state a player can be sent in with', () => {
  assert.equal(Object.keys(TAPES).length, 81);
  for (const [k, n] of all) for (const [j, scars] of (k === 8 ? [0, 5] : [0]).entries()) { const r = new C.Run(k, n, { carry: WORST, scars, choir: 0 }); for (const c of unzip(TAPES[id(k, n)][j])) { const i = pad(c); for (let q = 0; q < MACRO; q++) r.step(i); } assert.ok(r.done && !r.lost, `${id(k, n)} scars ${scars}: ${r.lost || 'did not finish'}`); assert.ok(r.got >= r.L.need); }
});
test('standing still or leaning on one key never wins', () => {
  for (const [k, n] of all) for (const i of [{}, { r: true }, { r: true, j: true }]) { const r = new C.Run(k, n, { carry: C.START }); for (let t = 0; t < 60 * 120 && !r.done && !r.lost; t++) r.step(i); assert.ok(!r.done, id(k, n) + ' won itself with ' + JSON.stringify(i)); }
});
test('his stages, series and numbers are the ones in the pack', () => {
  const text = JSON.stringify(PACK); for (const [name, beat] of B.STAGES) { assert.ok(text.includes(JSON.stringify(name).slice(1, -1)), name); assert.ok(text.includes(JSON.stringify(beat).slice(1, -1)), beat); } for (const [name] of B.SERIES) assert.ok(text.includes(JSON.stringify(name).slice(1, -1)), name);
  const m = { rage: 50, composure: 50, heat: 50, receipts: 1 }; assert.deepEqual(C.choose(m, 'hold'), { rage: 44, composure: 58, heat: 55, receipts: 1 }); assert.deepEqual(C.choose(m, 'receipt'), { rage: 57, composure: 46, heat: 50, receipts: 2 }); assert.deepEqual(C.choose(m, 'mark'), { rage: 66, composure: 38, heat: 68, receipts: 1 });
});
test('81 openings, no two alike, and every ending has words', () => {
  const l = B.INTROS.flat(); assert.equal(l.length, 81); assert.equal(new Set(l).size, 81); assert.equal(B.SERIES_ENDS.length, 9); assert.ok(B.OUTCOMES.length === 9 && B.OUTCOMES.every((o) => o.length === 3)); for (const v of [C.verdict(80), C.verdict(10), C.verdict(10, { receipt: 41 })]) assert.ok(B.VERDICTS[v], v); assert.ok(B.LOSSES.broke && B.LOSSES.boxed);
});
test('nine real places, each with the squares of city around its start', () => {
  assert.equal(G.PLACES.length, 9);
  for (const [n, p] of G.PLACES.entries()) { assert.ok(p.lat > 39 && p.lat < 39.2 && p.lon > -94.65 && p.lon < -94.4, p.name); assert.ok(Math.abs(Math.hypot(...p.dir) - 1) < 0.001); const t = JSON.parse(readFileSync(`${F}keeper-map/${n + 1}.json`)), c = Math.floor((p.lon + 94.784) / 0.005), r = Math.floor((p.lat - 38.82) / 0.004); assert.equal(t.length, 9); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) assert.ok(t.some((q) => q.c === c + a && q.r === r + b), `${p.name}: ${c + a}/${r + b}`); assert.ok(t.some((q) => q.s.some((s) => s[0] === p.street)), p.street);
    const f = G.fix(n, 0), g = G.fix(n, 3100), m = Math.hypot((g.lat - f.lat) * 111130, (g.lon - f.lon) * 111320 * Math.cos(p.lat * Math.PI / 180)); assert.ok(Math.abs(f.lat - p.lat) < 1e-6 && Math.abs(m - 100) < 1, `${p.name}: ${m}`); assert.equal(G.from(p.lat, p.lon)[0].n, n); }
});
test('Crossroads changes from west to east 19th at Main Street in either direction', () => {
  const stage = 5;
  const [mainLon, mainLat] = [-94.583637, 39.090420];
  const [eastLon, eastLat] = [-94.582548, 39.090380];
  const [westLon, westLat] = [-94.584789, 39.090414];
  const geo = G.geoOf(stage);
  const main = geo.toMeters(mainLat, mainLon);
  const east = geo.toMeters(eastLat, eastLon);
  const west = geo.toMeters(westLat, westLon);
  const headingEast = G.PLACES[stage].dir[0];
  const crossing = main.x / headingEast * G.PX;

  for (const [delta, expected] of [[-1, 'W 19th St'], [1, 'E 19th St'], [-1, 'W 19th St']]) {
    assert.equal(G.streetAt(stage, G.fix(stage, crossing + delta * G.PX).lon), expected);
  }
  for (let series = 0; series < 9; series++) {
    const run = new C.Run(series, stage);
    const end = run.L.len - 5;
    for (let pixels = run.p.x; pixels <= end; pixels = pixels === end ? end + 1 : Math.min(end, pixels + G.PX)) {
      const { lat, lon } = G.fix(stage, pixels);
      const point = geo.toMeters(lat, lon);
      const expected = lon < mainLon ? 'W 19th St' : 'E 19th St';
      const tip = lon < mainLon ? west : east;
      const onSourceZ = main.z + (point.x - main.x) * (tip.z - main.z) / (tip.x - main.x);
      assert.equal(G.streetAt(stage, lon), expected);
      assert.ok(Math.abs(point.z - onSourceZ) < 1, `series ${series + 1}, ${pixels} px`);
    }
  }
  assert.equal(G.streetAt(2, mainLon), 'Troost Ave');
});
test('the page ships with everything it asks for', () => {
  const build = readFileSync('deploy/build-casino.mjs', 'utf8'), html = readFileSync(F + 'keeper.html', 'utf8'); for (const f of ['keeper.html', 'keeper.css', 'keeper.js', 'keeper-core.js', 'keeper-levels.js', 'keeper-book.js', 'keeper-places.js', 'keeper-gps.js', 'keeper-view.js', 'keeper-art.js', 'keeper-sound.js', 'keeper-city.json', 'keeper-floor.mp4', 'keeper-floor.jpg', 'keeper-share.jpg']) { assert.ok(existsSync(F + f), f); assert.ok(build.includes(`'${f}'`), 'build: ' + f); }
  assert.ok(build.includes('keeper-map')); assert.doesNotMatch(html, /<style| style=|<script(?! type="module" src=)/); assert.ok(html.indexOf('id="warn"') < html.indexOf('id="reel"'), 'the warning comes before the film');
  for (const p of ['/keeper-of-the-rage', '/keeper']) assert.equal(SITE_REDIRECTS[p], '/casino-floor/keeper.html'); assert.ok(sitePagePolicy('/casino-floor/keeper.html'));
  const g = GAMES.find((q) => q.slug === 'keeper-of-the-rage'); assert.match(policyHtml(g), /your location is not sent to us or saved/); assert.doesNotMatch(policyHtml(GAMES.find((q) => q.slug === 'paseo')), /How far am I/);
});
test('fully narrated: every word of the story, every number and every moment has a line for the voice worker', async () => {
  const V = await load(F + 'keeper-say.js'), { said, name } = await import('./deploy/narrate-lines.mjs'), plan = said(), page = readFileSync(F + 'keeper.html', 'utf8'), js = readFileSync(F + 'keeper.js', 'utf8'), voiced = (list) => { for (const t of list) assert.ok(plan.has(name(V.spoken(t))), t); };
  for (const x of [B.PROLOGUE, B.INTROS, B.OUTCOMES, B.SERIES_ENDS, B.SERIES, B.STAGES, B.HINTS, Object.values(B.LINES), Object.entries(B.VERDICTS), Object.values(B.LOSSES)]) voiced(x.flat(3));
  for (const [k, n] of all) { voiced(V.briefing(k, n)); assert.ok(V.briefing(k, n).includes(B.INTROS[k][n])); voiced(V.paused(k, n)); voiced(V.lost('broke', n)); voiced(V.lost('boxed', n)); }
  for (let q = 0; q <= 100; q++) voiced(V.score({ cleared: Array(Math.min(81, q)), rage: q, composure: 100 - q, heat: q + 0.4, receipts: q })); for (const [lat, lon] of [[39.0998, -94.5785], [39.09, -94.5], [38.95, -94.75], [39.3, -94.9], [39.1, -90]]) for (let n = 0; n < 9; n++) voiced(V.distance(n, G.from(lat, lon)));
  const log = ['>>> 81-RUN CYCLE COMPLETE. Verdict: UNBROKEN WITNESS.', '>>> Advanced to Cold Iron.', '[S1E1] Held composure at I-70 Overpass Gridlock.', '[S2E9] Filed receipt #4 into the ledger.', '[S3E2] BLACK MARK stamped on Prospect & 31st Corner Store.', 'Run initialized on I-70. Keep the ledger straight.']; assert.equal(V.ledger(log, 9).length, 11); voiced(V.ledger(log, 9));
  for (const t of [...V.WELCOME, ...V.WARNING, V.NEAR.kept, V.CONTROLS.join(' ')]) assert.ok(page.includes(t), t); assert.match(page, /<main id="game" data-noread>/); for (const w of ['briefing(', 'paused(', 'lost(', 'CHOICES)', 'WARNING)', 'PROLOGUE[i]]', '[m].flat()', 'distance(', 'score(']) assert.ok(js.includes(w), w);
});
