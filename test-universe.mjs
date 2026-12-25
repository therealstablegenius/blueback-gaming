import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SITE_REDIRECTS, siteAssetPath } from './src/site-assets.ts';
const dir = mkdtempSync(join(tmpdir(), 'uni-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true })); for (const f of readdirSync('axiom0-casino/floor')) if (f.endsWith('.js')) copyFileSync('axiom0-casino/floor/' + f, join(dir, f)); writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const floor = (f) => import(pathToFileURL(join(dir, f)).href), U = await floor('universe.js'), M = await floor('howard-mall-core.js'), S = await floor('howard-shift.js'), D = await import('./src/drag-core.mjs'), F = await floor('fleet-core.js');
const rnd = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('every door in the universe opens onto a page the build ships, and the lobby and hallway have it too', () => {
  const lobby = readFileSync('public/index.html', 'utf8'), hall = readFileSync('axiom0-casino/floor/index.html', 'utf8'), build = readFileSync('deploy/build-casino.mjs', 'utf8'); assert.ok(U.DOORS.length >= 35); assert.equal(new Set(U.DOORS.map((d) => d.id)).size, U.DOORS.length);
  for (const d of U.DOORS) { const p = d.href.split(/[?#]/)[0], to = siteAssetPath((SITE_REDIRECTS[p] || p).split('?')[0]), file = to.replace(/^\/casino-floor\//, ''); assert.ok(to.startsWith('/casino-floor/') ? existsSync('axiom0-casino/floor/' + file) && build.includes(`'${file}'`) : existsSync('public' + to) || build.includes(to.slice(1)), d.name + ' → ' + to); assert.ok(d.line && d.name); assert.ok(lobby.includes(`href="${d.href}"`) || d.id === 'tables', 'lobby door: ' + d.href); }
  for (const href of ['/causeway', '/mall', '/kc-3d', '/drag', '/fleet', '/prison-sim', '/court-3d', '/underground', '/courtroom', '/dungeon', '/cave-world', '/cave-kit', '/crossing', '/last-exit', '/prison-werewolf', '/london', '/dubai', '/cape-town', '/tokyo', '/anchorage', '/werewolf']) assert.ok(hall.includes(`href="${href}"`), 'hallway door: ' + href);
});
test('one employee: he is at the counter you reach, never at two, and never seen moving', () => {
  const st = Array.from({ length: 20 }, (_, i) => ({ x: i % 2 ? 9 : -9, z: -4 - Math.floor(i / 2) * 8 })), h = new S.HowardShift(st, { reach: 10, far: 13 }), r = rnd(4); let e = { x: 0, z: 2, dx: 0, dz: -1 }, prev = h.at, prevUp = 0, met = new Set();
  for (let k = 0; k < 6000; k++) { const a = Math.sin(k / 190) * 2.6, tz = -40 + 40 * Math.cos(k / 900); e = { x: Math.sin(k / 77) * 3, z: tz, dx: -Math.sin(a), dz: -Math.cos(a) }; const o = h.update(1 / 60, e); assert.ok(o.up >= 0 && o.up <= 1);
    if (o.at !== prev && prev >= 0 && prevUp > 0.05) assert.ok(!S.inView(e, st[prev], 0.95, 13), 'left a counter while watched'); if (o.moved && o.up > 0.05) assert.ok(!S.inView(e, st[o.at], 0.95, 13), 'appeared while watched'); prev = o.at; prevUp = o.up; if (o.up === 1) met.add(o.at); void r; }
  assert.ok(met.size > 6); for (let k = 0; k < 200; k++) h.update(1 / 60, { x: 5, z: -20, dx: 1, dz: 0 }); assert.equal(h.up, 1); assert.ok(Math.hypot(st[h.at].x - 5, st[h.at].z + 20) < 6, 'staring at an empty counter: he stands up'); for (let k = 0; k < 200; k++) h.update(1 / 60, { x: 5, z: -20, dx: 1, dz: 0 }, true); assert.equal(h.at, -1);
});
test('the mall can always be finished: nine kinds, nine receipts, $3.69, unit 369', () => {
  assert.equal(M.UNITS, 400); assert.equal(M.TOTAL * 9, 369); assert.equal(M.unit(369).level, 3); assert.equal(M.RECEIPTS.length, 9); assert.equal(new Set(M.RECEIPTS.map((r) => r.title)).size, 9);
  for (let level = 0; level < 4; level++) assert.equal(new Set(M.unitsOn(level).map((u) => M.kindOf(u.n)?.id).filter(Boolean)).size, 9, 'every level sells all nine');
  const v = new M.Visit(); assert.equal(v.finish('leave'), null); let n = 0; while (v.stage < 9) { const t = v.talk(n++); assert.ok(t.line); if (t.receipt) assert.equal(t.receipt.total, '$0.41'); assert.ok(n < 400); } assert.equal(M.money(v.sum), '$3.69'); assert.equal(v.talk(3), null, 'nobody is at the counters now'); assert.equal(M.signOf(369, 9), ''); assert.ok(v.finish('leave').text.includes('18th')); assert.equal(v.finish('stay'), null);
  const w = new M.Visit(); w.talk(0); const again = w.talk(9 * 1); assert.ok(again.line); for (let i = 0; i < 9; i++) { const r = w.talk(0); assert.equal(r.receipt, null); assert.doesNotMatch(r.line, /undefined|NaN/); }
  for (let i = 0; i < 400; i++) { const u = M.unit(i); let x = 0, z = u.z; for (let k = 0; k < 200; k++) ({ x, z } = M.step(x, z, x + u.side * 0.08, z)); assert.equal(M.storeAt(x, z, u.level), i, 'you can walk into ' + i); assert.ok(Math.hypot(u.x - x, u.z - z) < 1.6, 'and reach the counter'); }
  assert.deepEqual(M.step(0, 4.5, 0, 9), { x: 0, z: 4.5 }); assert.deepEqual(M.step(7.5, -0.2, 9, -0.2), { x: 7.5, z: -0.2 }, 'no walking through walls');
});
function run(car, drive, seed = 1) { const r = new D.Racer(D.carById(car)); let t = 0; const d = new D.Driver(r, drive, seed); while (r.time === null && t < 60) { t += 1 / 120; d.step(t); r.step(1 / 120, t); } return r; }
test('drag: every car finishes, better driving is quicker, red lights lose, Howard can be beaten', () => {
  for (const c of D.CARS) { const a = run(c.id, 1), b = run(c.id, 0.2); assert.ok(a.time > 6.5 && a.time < 14, c.id + ' ' + a.time); assert.ok(a.left + a.time < b.left + b.time); assert.ok(a.trap > 90 && a.trap < 300, c.id + ' trap ' + a.trap); }
  const totals = D.LADDER.map((o) => { const r = run(o.car, o.skill, o.city.length); return +(r.left + r.time).toFixed(2); }); console.log('# ladder', totals.join(' ')); assert.ok(totals[0] > totals.at(-1) + 0.8, 'it gets harder'); const him = totals.at(-1), quick = Math.min(...D.CARS.map((c) => { const r = run(c.id, 0.97, 5); return r.left + r.time; })); assert.ok(quick < him, `a clean run in a quick car beats him: ${quick} vs ${him}`);
  const red = new D.Racer(D.CARS[0]); red.go(-0.1); const ok = run('dually', 0.2); assert.equal(D.result(red, ok), 'lose'); assert.equal(D.result(ok, red), 'win');
  const p = run('orbiter', 1), g = D.unpack(D.pack(p)); assert.equal(g.car, 'orbiter'); assert.ok(Math.abs(D.ghostAt(g, g.left + g.time) - D.QUARTER) < 1e-6); for (const bad of ['', 'ufo_0.100_9.000', 'orbiter_0.1_0.001', 'orbiter_0.100_1.000', '<b>', 'orbiter_0.100_9.000_x']) assert.equal(D.unpack(bad), null);
});
test('fleet: boards are legal, Howard never repeats or peeks, and games end', () => {
  let shots = 0; for (let s = 1; s <= 60; s++) { const r = rnd(s), b = new F.Board().random(r); const cells = b.ships.flatMap((q) => q.cells); assert.equal(cells.length, 17); assert.equal(new Set(cells).size, 17); let n = 0; while (!b.lost) { const i = F.howardAims(b, r); assert.ok(b.fire(i), 'fresh square'); n++; assert.ok(n <= 100); } shots += n; }
  assert.ok(shots / 60 < 55 && shots / 60 > 30, 'he is good, not psychic: ' + shots / 60); const b = new F.Board(); assert.equal(b.put(0, 6, false), false); assert.equal(b.put(0, 5, false), true); assert.equal(b.put(1, 7, true), false); assert.equal(b.fire(5).hit, true); assert.equal(b.fire(5), null); assert.equal(b.fire(-1), null); assert.equal(b.fire(1.5), null);
});
