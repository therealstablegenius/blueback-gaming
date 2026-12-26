import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const floor = name => import(pathToFileURL(resolve('axiom0-casino/floor',name)));
// Exact two Start Yo Diesel test bodies from test-truth-ave.mjs; unrelated top-level floor modules excluded.
test('Start Yo Diesel: Truck It Up! rules match the board (all 288 moves), a full game, the truck, the page', async () => {
 const fs = await import('node:fs');
 const D = await floor('diesel-core.js');
 const rows = fs.readFileSync('start-yo-diesel/board-moves.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(','));
 assert.equal(rows.length, 288);
 for (const r of rows) { const s = D.settle(+r[0] - 1, +r[2]); assert.deepEqual([s.pos, s.freight, s.go, s.repair, s.skip], [+r[5] - 1, +r[6], +r[7], +r[8], r[10] === 'true'], r.join(',')); }
 assert.equal(D.ROUTE.length, 24); assert.equal(D.CARDS.length, 8); assert.equal(D.START_CASH, 50000); assert.equal(D.WIN_CASH, 1000000);
 // a whole game with AI drivers ends with a millionaire, and skips are honored
 let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
 const T = new D.Table([{ name: 'A', ai: true }, { name: 'B', ai: true }], rng); let turns = 0;
 while (T.phase !== 'win' && turns < 3000) { T.roll(); T.move(T.aiChoose()); if (T.phase === 'quiz') T.answer(T.aiAnswer()); turns++; }
 assert.equal(T.phase, 'win'); assert.ok(T.winner.cash >= 1000000);
 const J = new D.Table([{ name: 'A' }, { name: 'B' }]); J.drivers[0].pos = 10; J.dice = [2, 5]; J.phase = 'move'; J.move(2); assert.equal(J.drivers[0].pos, 18, 'go to jail'); assert.ok(J.drivers[0].skip); assert.equal(J.turn, 1);
 J.dice = [1, 1]; J.phase = 'move'; J.move(1); if (J.phase === 'quiz') J.answer('x'); assert.equal(J.turn, 1, 'A misses the turn, B goes again'); assert.equal(J.drivers[0].skip, false);
 assert.throws(() => { const X = new D.Table([{ name: 'A' }, { name: 'B' }]); X.dice = [2, 3]; X.phase = 'move'; X.move(4); }, /illegal/);
 // the truck: a loaded rig takes about a minute to 60 and ~300 ft to stop
 const k = new D.Truck(18000); let t = 0; while (k.mph < 60 && t < 200) { k.step(0.05, { throttle: 1, brake: 0, steer: 0 }); t += 0.05; } assert.ok(t > 35 && t < 90, '0-60 ' + t);
 const o = k.odo; while (k.v > 0.1) k.step(0.05, { throttle: 0, brake: 1, steer: 0 }); const ft = (k.odo - o) * 3.28; assert.ok(ft > 220 && ft < 450, 'stopping ' + ft);
 const m = new D.Truck(); for (let i = 0; i < 400; i++) m.step(0.05, { throttle: 0.3, brake: 0, steer: 0.5 }); assert.ok(Math.abs(m.hitch) > 0.1 && !m.jackknifed, 'the trailer follows the kingpin');
 // the page
 const html = fs.readFileSync('axiom0-casino/floor/diesel.html', 'utf8'); assert.doesNotMatch(html, /<style|style="/); assert.match(html, /START YO DIESEL/);
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); for (const r of ['/start-yo-diesel', '/diesel']) assert.ok(site.includes(`'${r}':'/casino-floor/diesel.html'`), r);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['diesel.html', 'diesel.js', 'diesel.css', 'diesel-core.js', 'truck-it-up-board.webp']) assert.ok(build.includes(`'${f}'`), f);
 assert.match(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), /wc-diesel" href="\/start-yo-diesel"/); assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('Start Yo Diesel'));
});

test('Start Yo Diesel installs as its own app and its offline worker stays inside its own page', async () => {
 const fs = await import('node:fs'), F = 'axiom0-casino/floor/', m = JSON.parse(fs.readFileSync(F + 'diesel.webmanifest', 'utf8')), sw = fs.readFileSync(F + 'diesel-sw.js', 'utf8');
 assert.equal(m.scope, '/casino-floor/diesel.html'); assert.equal(m.start_url, m.scope);
 for (const i of m.icons) { const b = fs.readFileSync(F + i.src.split('/').pop()); assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes); }
 assert.ok(m.icons.some((i) => i.purpose === 'maskable')); assert.match(fs.readFileSync(F + 'diesel-pwa.js', 'utf8'), /scope: '\/casino-floor\/diesel\.html'/);
 assert.match(sw, /startsWith\('diesel-'\)/); assert.doesNotMatch(sw, /axiom-shell/);
});
