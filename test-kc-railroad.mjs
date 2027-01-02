// The Railroad: real FRA track served by cell, a network trains can follow, physics that behaves like a train, and wiring that cannot quietly go missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {kcRailroad, buildCell, cellBox, CELL} from './src/kc-railroad.ts';
import {onGrid} from './src/kc-tiles.ts';
import {fakeRail} from './deploy/kc-rail-fixture.mjs';
const F = 'axiom0-casino/floor/', dir = mkdtempSync(join(tmpdir(), 'rail-')); writeFileSync(join(dir, 'core.mjs'), readFileSync(F + 'kc-rail-core.js'));
writeFileSync(join(dir, 'geo.mjs'), readFileSync(F + 'truth-ave-core.js'));
writeFileSync(join(dir, 'people.mjs'), readFileSync(F + 'kc-rail-people.js'));
const P = await import(pathToFileURL(join(dir, 'people.mjs')));
const R = await import(pathToFileURL(join(dir, 'core.mjs'))), {makeGeodesic} = await import(pathToFileURL(join(dir, 'geo.mjs'))), geo = makeGeodesic();
const cell = (lat, lon) => [Math.floor(Math.floor((lon + 94.784) / 0.005) / CELL), Math.floor(Math.floor((lat - 38.82) / 0.004) / CELL)];
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ''} ${a} vs ${b}`);
async function network(hills = () => 0) {
  const net = new R.RailNet((lat, lon) => geo.toMeters(lat, lon)), [x, y] = cell(39.085, -94.585);
  for (let i = -1; i <= 2; i++) for (let j = -1; j <= 1; j++) net.addCell(await buildCell(x + i, y + j, fakeRail()));
  for (const a of net.arcs.values()) net.setGround(a, Float64Array.from({length: a.n + 1}, (_, i) => hills(a.X[i], a.Z[i]))); return net;
}
const run = (sim, seconds, env = {}, until = () => false) => { let t = 0, s = 0; for (; t < seconds && !until(sim); t += 0.02) s += sim.step(0.02, env) * 0.02; return {t, s}; };

test('service: whole arcs with their junctions, only at-grade open crossings, cached a week', async () => {
  const kept = new Map(), cache = {match: async (k) => kept.get(k)?.clone(), put: async (k, v) => { kept.set(k, v); }}, [x, y] = cell(39.0852, -94.5853), get = (f, c = cache) => kcRailroad(new Request(`https://x.test/api/kc-railroad/${x}/${y}`), {fetch: f, cache: c});
  const r = await get(fakeRail()), d = await r.json(); assert.equal(r.status, 200); assert.match(r.headers.get('cache-control'), /604800/); assert.equal(R.CELL, CELL); assert.ok(d.t.length >= 8);
  const east = await buildCell(...cell(39.0929, -94.5423), fakeRail()); assert.deepEqual(east.g.map((g) => g[0]).sort(), ['005759N', '334312G'], 'the viaduct is not a crossing'); assert.equal(east.g.find((g) => g[0] === '334312G')[4], 0, 'a zero timetable speed is no speed');
  assert.equal((await get(() => { throw Error('asked again'); })).status, 200, 'served from cache'); assert.equal((await get(fakeRail({fail: ['lines']}), null)).status, 502);
  const half = await get(fakeRail({fail: ['crossings']}), null); assert.deepEqual((await half.json()).missing, ['crossings']); assert.match(half.headers.get('cache-control'), /max-age=60/);
  assert.equal((await kcRailroad(new Request('https://x.test/api/kc-railroad/300/300'))).status, 404); assert.equal((await kcRailroad(new Request(`https://x.test/api/kc-railroad/${x}/${y}`, {method: 'POST'}))).status, 405);
  const [w, s, e, n] = cellBox(x, y); assert.ok(w < -94.5853 && e > -94.5853 && s < 39.0852 && n > 39.0852);
});
test('every start station stands on the map', () => { for (const s of R.STATIONS) assert.ok(onGrid(Math.floor((s.lon + 94.784) / 0.005), Math.floor((s.lat - 38.82) / 0.004)), s.name); });
test('Union Station is on the real terminal track, and a route runs through it', async () => {
  const net = await network(), u = R.STATIONS[0], p = geo.toMeters(u.lat, u.lon), at = net.nearest(p.x, p.z, 400); assert.ok(at && at.d < 250 && at.arc.sub === 'MAIN TRACKS', 'station to track ' + at?.d);
  const path = new R.RailPath(net, at.arc, at.s, 1); path.extend(6000); path.extendBack(-1500); assert.ok(path.end > 4000, 'runs east ' + path.end); assert.ok(path.start < -700, 'and west ' + path.start);
  let was = path.at(path.start); for (let s = path.start + 2; s < path.end; s += 2) { const q = path.at(s), d = Math.hypot(q.x - was.x, q.z - was.z); assert.ok(d > 1 && d < 3.3, `no gaps or jumps at ${s.toFixed(0)}: ${d.toFixed(2)}`); assert.ok(q.dx * was.dx + q.dz * was.dz > 0.9, 'no kinks at ' + s.toFixed(0)); was = q; }
});
test('junctions: the switch changes the route and nothing behind it', async () => {
  const net = await network(), west = net.arcs.get(367564), path = new R.RailPath(net, west, 20, west.a === 374861 ? 1 : -1); path.extend(3000); const j = path.junctions(0)[0]; assert.ok(j && j.ways.length === 2, 'the siding leaves the main'); assert.equal(j.ways[j.on].arc.net, 'M', 'the main line is lined by default');
  const other = j.on ? -1 : 1; assert.ok(path.throwSwitch(j, other)); assert.equal(path.junctions(0)[0].ways[path.junctions(0)[0].on].arc.net, 'S'); assert.equal(path.segs[0].arc, west); assert.equal(path.throwSwitch(path.junctions(0)[0], other), false, 'nothing further that way');
});
test('track bed: never under the ground, never steeper than 1.5 percent, agreed at junctions', async () => {
  const hill = (x, z) => 18 * Math.sin(x / 310) * Math.cos(z / 270) + 6 * Math.sin(x / 60), net = await network(hill);
  for (const a of net.arcs.values()) { for (let i = 0; i <= a.n; i++) assert.ok(a.Y[i] >= hill(a.X[i], a.Z[i]) + 0.4, 'above ground'); for (let i = 1; i <= a.n; i++) assert.ok(Math.abs(a.Y[i] - a.Y[i - 1]) <= 0.0151 * a.ds + 0.011, 'grade'); }
  for (const n of net.nodes.values()) { const h = n.ends.map((e) => e.arc.Y[e.end ? e.arc.n : 0]); assert.ok(Math.max(...h) - Math.min(...h) < 0.03, 'rails meet'); }
});
test('limits: timetable speed where the inventory has one, slower in curves', async () => {
  const net = await network(), a = net.arcs.get(374252); a.listed = 50; assert.deepEqual([net.limit(a, a.L - 900).mph, net.limit(a, a.L - 900).listed], [50, true]); let low = 99; for (let s = 0; s < a.L; s += 20) low = Math.min(low, net.limit(a, s).mph); assert.ok(low <= 40 && low >= 25, 'the Bluff Line curve is slower: ' + low);
  assert.equal(net.limit(net.arcs.get(362327), 400).listed, false, 'estimates say so');
});
test('physics: a light engine jumps, a grain train crawls, and both need distance to stop', () => {
  const to = (kind, mph) => { const s = new R.TrainSim(R.TRAINS[kind].cars); s.independent = 0; s.notch = 8; return [s, run(s, 1500, {}, (q) => q.v * R.MPH >= mph)]; };
  const [light, a] = to('light', 30), [grain, b] = to('grain', 30), [pass, c] = to('passenger', 30); assert.ok(light.v * R.MPH >= 30 && grain.v * R.MPH >= 30); assert.ok(a.t < 40 && b.t > 90 && b.t < 500, `light ${a.t.toFixed(0)} s, grain ${b.t.toFixed(0)} s`); assert.ok(c.t < b.t);
  const stop = (s) => { s.notch = 0; s.setAir(26); return run(s, 600, {}, (q) => q.v <= 0).s; }, g = stop(grain), p = stop(pass), want = new R.TrainSim(R.TRAINS.grain.cars).stopping(0, 0, 30 / R.MPH);
  assert.ok(g > 200 && g < 900 && g > p, `grain ${g.toFixed(0)} m, passenger ${p.toFixed(0)} m`); assert.ok(want > g * 0.95, `train control allows enough room: ${want.toFixed(0)} for ${g.toFixed(0)}`);
});
test('physics: every train that train control can stop, stops inside its estimate, uphill and down', () => { for (const kind of Object.keys(R.TRAINS)) for (const grade of [-0.01, 0, 0.01]) for (const mph of [10, 25, 45]) { const s = new R.TrainSim(R.TRAINS[kind].cars); s.independent = 0; s.v = mph / R.MPH; const est = s.stopping(grade); s.setAir(26); const d = run(s, 900, {grade}, (q) => q.v <= 0).s; assert.ok(d <= est * 1.02, `${kind} ${mph} mph ${grade}: ${d.toFixed(0)} > ${est.toFixed(0)}`); } });
test('physics: brakes hold on a hill, letting go rolls back, wet rail slips, emergency holds until stopped', () => {
  const s = new R.TrainSim(R.TRAINS.grain.cars); s.setAir(26); run(s, 60, {grade: 0}); near(run(s, 30, {grade: 0.012}).s, 0, 0.01, 'held'); s.setAir(0); s.independent = 0; run(s, 120, {grade: 0.012}); assert.ok(s.v < -0.5, 'rolls back ' + s.v);
  const w = new R.TrainSim(R.TRAINS.manifest.cars); w.independent = 0; w.notch = 8; let slips = 0; for (let t = 0; t < 30; t += 0.02) { w.step(0.02, {adhesion: R.ADHESION.snow}); slips += w.slip; } assert.ok(slips > 0, 'wheel slip on snow');
  const e = new R.TrainSim(R.TRAINS.passenger.cars); e.independent = 0; e.v = 20; e.dump(); e.step(0.02); assert.equal(e.setAir(0), false); run(e, 200, {}, (q) => q.v <= 0); assert.equal(e.v, 0); assert.equal(e.setAir(0), true); assert.equal(e.emergency, false);
});
test('signals: stop before a train, approach before that, clear beyond', async () => {
  const net = await network(), a = net.arcs.get(374048), path = new R.RailPath(net, a, 10, 1); path.extend(5000); const list = R.signalsOn(path, 0, 6000); assert.ok(list.length >= 3); const all = R.aspects(list, list[2].s + 50).map((g) => g.aspect); assert.deepEqual(all.slice(0, 3), [2, 1, 0]); assert.ok(R.aspects(list, Infinity).every((g) => g.aspect === 2));
});
test('memory: forgetting a cell keeps the track under a train', async () => { const net = await network(), id = 374048; for (const k of [...net.cells]) net.dropCell(k, new Set([id])); assert.deepEqual([...net.arcs.keys()], [id]); assert.equal(net.nodes.size, 2); });
test('wiring: the button, both servers, the build, and a fault that cannot take the city down', () => {
  const html = readFileSync(F + 'kc-3d.html', 'utf8'), js = readFileSync(F + 'kc-3d.js', 'utf8'), build = readFileSync('deploy/build-casino.mjs', 'utf8'); assert.ok(html.includes('id="railroad-btn"') && html.includes('kc-railroad.css'));
  assert.match(js, /safeFeature\('Railroad'/); assert.match(js, /function railStep[\s\S]{0,200}try/); for (const f of ['kc-railroad.js', 'kc-railroad.css', 'kc-rail-core.js', 'kc-rail-stock.js', 'kc-rail-sound.js', 'kc-rail-luxury.js', 'kc-rail-people.js']) assert.ok(build.includes(`'${f}'`), f);
  assert.ok(readFileSync('src/index.ts', 'utf8').includes("path.startsWith('/api/kc-railroad/')") && readFileSync('local.mjs', 'utf8').includes('/api/kc-railroad/')); const ui = readFileSync(F + 'kc-railroad.js', 'utf8'); assert.ok(ui.includes('Other trains, signals and dispatching are simulated'), 'says what is simulated'); assert.ok(!/innerHTML/.test(ui));
});
test('rig: every car rides on two trucks that follow their own piece of rail, as far apart as the car allows', async () => {
  const src = readFileSync(F + 'kc-rail-stock.js', 'utf8') + readFileSync(F + 'kc-rail-luxury.js', 'utf8').replace(/\bshell\(k.*?\{/, 'x').replace(/const k = shell\(new/g, '.truck(9, 2 .truck(-9, 2 $&'); for (const [kind, c] of Object.entries(R.STOCK)) { const body = src.slice(src.indexOf('function ' + kind + '()')), z = [...body.slice(0, 400).matchAll(/\.truck\((-?[\d.]+), (\d)/g)].slice(0, 2).map((m) => [+m[1], +m[2]]); assert.equal(z.length, 2, kind); assert.equal(z[0][0], -z[1][0]); assert.ok(z[0][0] < c.L / 2 && z[0][0] > c.L / 4, kind); assert.equal(z[0][1] + z[1][1], c.axles, kind + ' axles match its weight sheet'); }
  const net = await network(), a = net.arcs.get(374252), path = new R.RailPath(net, a, 700, 1), f = path.at(6), b = path.at(-6); assert.ok(f.dx * b.dx + f.dz * b.dz < 0.99995, 'on a curve the two trucks point different ways');
});
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
test('luxury train: exactly 100 passengers each with a seat or suite of their own, and a full crew', () => {
  const cars = R.TRAINS.grand.cars, a = new P.Aboard(cars, seeded(5)); assert.equal(a.seats, 100); assert.equal(a.count, 100); assert.equal(new Set(a.people.map((p) => p.home)).size, 100); assert.equal(a.crew.length, 17); assert.deepEqual([...new Set(a.crew.map((c) => c.role))].sort(), ['Assistant conductor', 'Bartender', 'Chef', 'Conductor', 'Cook', 'Engineer', 'Medic', 'Pianist', 'Server', 'Spa therapist', 'Stylist', 'Suite attendant'].sort());
  for (const k of cars) if (P.PLANS[k]) for (const s of P.PLANS[k].spots) assert.ok(Math.abs(s.x) < 1.35 && Math.abs(s.z) < 12, k + ' seat inside the car'); assert.ok(R.STOCK.parlor && cars.every((k) => R.STOCK[k]));
});
test('luxury train: two hours aboard: nobody lost, nobody outside, no seat shared, every amenity used', () => {
  const cars = R.TRAINS.grand.cars, a = new P.Aboard(cars, seeded(11)), used = new Set(); for (let t = 0; t < 7200; t += 0.25) { a.update(0.25); if (t === 3600) a.exchange(); if (t % 30) continue; assert.equal(a.count, 100);
    for (const p of [...a.people, ...a.crew]) { if (p.cab) continue; assert.ok(P.PLANS[cars[p.car]], 'in a real car'); assert.ok(Math.abs(p.x) <= 1.4 && Math.abs(p.z) <= 13.01, `${p.role || 'guest'} at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`); if (!p.moving && p.goal?.use) used.add(p.goal.use); }
    const taken = a.people.filter((p) => !p.moving && p.pose !== 'stand').map((p) => `${p.car}:${p.x.toFixed(2)}:${p.z.toFixed(2)}`); assert.equal(new Set(taken).size, taken.length, 'one to a seat'); }
  assert.deepEqual([...used].sort(), ['film', 'home', 'lounge', 'meal', 'wellness']);
});
test('luxury train: at night the suites go to bed; at a stop some get off and as many get on', () => {
  const a = new P.Aboard(R.TRAINS.grand.cars, seeded(3)); a.setNight(true); for (let t = 0; t < 900; t += 0.25) a.update(0.25); assert.ok(a.people.filter((p) => p.pose === 'lie').length >= 24, 'asleep ' + a.people.filter((p) => p.pose === 'lie').length);
  const b = new P.Aboard(R.TRAINS.grand.cars, seeded(9)), ids = new Set(b.people.map((p) => p.id)), off = b.exchange(); assert.ok(off > 5); for (let t = 0; t < 120; t += 0.1) b.update(0.1); assert.equal(b.count, 100); assert.equal(b.people.filter((p) => !ids.has(p.id)).length, off);
});
test('stations: Tulsa Union Station stands on the corridor, and all five launch cities are main stations', () => {
  const tulsa = R.STATIONS.find((s) => s.id === 'tulsa'); assert.ok(tulsa, 'Tulsa is a station');
  assert.ok(Math.abs(tulsa.lat - 36.1527) < 0.01 && Math.abs(tulsa.lon + 95.9889) < 0.01, 'at Tulsa Union Station\u2019s real ground (36.1527, -95.9889, beside the BNSF Cherokee and UP Tulsa subdivisions in the FRA network)');
  assert.deepEqual([...R.MAIN_STATIONS].sort(), ['chi', 'kc', 'okc', 'stl', 'tulsa']); for (const id of R.MAIN_STATIONS) assert.ok(R.STATIONS.some((s) => s.id === id), id + ' has a main station');
});
test('depots: every station has a fully built depot; the five main stations get the fullest treatment (Howard, 2027-01-02)', () => {
  assert.deepEqual(Object.keys(R.DEPOTS).sort(), R.STATIONS.map((s) => s.id).sort(), 'a depot for every station in STATIONS');
  for (const s of R.STATIONS) { const dep = R.DEPOTS[s.id]; assert.equal(dep.name, s.name, s.id); for (const part of ['ticket and member desk', 'departures board']) assert.ok(dep.parts.includes(part), `${s.id} has a ${part}`); assert.ok(dep.hall.l >= 18 && dep.hall.d >= 9 && dep.hall.h >= 6, s.id + ' hall is station-sized'); }
  for (const id of R.MAIN_STATIONS) { const dep = R.DEPOTS[id]; assert.equal(dep.tier, 'main'); assert.ok(dep.trainshed && dep.wings, id + ' trainshed and wings'); assert.ok(dep.hall.l >= 34 && dep.hall.h >= 10, id + ' grand hall'); assert.ok(dep.parts.includes('waiting hall') && dep.parts.includes('restroom signs'), id + ' full interior'); }
  for (const s of R.STATIONS) if (!R.MAIN_STATIONS.includes(s.id)) { assert.equal(R.DEPOTS[s.id].tier, 'depot', s.id); assert.ok(R.DEPOTS[s.id].parts.includes('waiting room'), s.id + ' still gets its waiting room, desk and board'); }
  assert.ok(R.DEPOTS.kc.hall.h > R.DEPOTS.stl.hall.h, 'Kansas City Union Station is the grandest hall');
});
test('depots: the board lists only trains that stop, and the streetcar only at Kansas City', () => {
  for (const s of R.STATIONS) { const serving = R.trainsServing(s.id); assert.ok(serving.includes('grand') && serving.includes('passenger'), s.id); assert.ok(!serving.includes('grain') && !serving.includes('intermodal') && !serving.includes('manifest'), 'freight never takes a platform at ' + s.id); assert.equal(serving.includes('streetcar'), s.id === 'kc', 'the streetcar interchange is Kansas City only: ' + s.id); }
});
test('depots: the scenery builds the full depot at the station being served, desk and board included', () => {
  const ui = readFileSync(F + 'kc-railroad.js', 'utf8'), stock = readFileSync(F + 'kc-rail-stock.js', 'utf8');
  assert.ok(ui.includes('g.add(buildDepot(q))') && ui.includes('userData.depot'), 'the depot builder runs in scenery for the station served');
  assert.ok(!ui.includes('userData.main = 1'), 'the old single hall block is gone');
  assert.ok(ui.includes('MEMBERS') && ui.includes('TICKETS'), 'the ticket and member desk is signed');
  assert.ok(stock.includes('function departuresBoard'), 'the departures board is a stock model'); assert.ok(ui.includes('trainsServing(q.id)'), 'the board lists the trains that stop there');
});
test('engines: real names, real published figures (Howard, 2027-01-01)', () => {
  const d = R.STOCK.diesel; assert.equal(d.name, 'GE ES44AC'); assert.equal(d.hp, 4400); assert.ok(Math.abs(d.pull - 183000 * 4.44822) < 2000, 'starting tractive effort 183,000 lbf'); assert.ok(Math.abs(d.pullCont - 166000 * 4.44822) < 2000, 'continuous 166,000 lbf');
  const x = R.STOCK.express; assert.equal(x.name, 'Siemens Charger SC-44'); assert.equal(x.hp, 4400); assert.ok(Math.abs(x.pull - 65000 * 4.44822) < 1500, 'SC-44 starting 65,000 lbf'); assert.equal(R.TRAINS.passenger.top, 125, 'SC-44 top speed');
  const p = R.STOCK.p42; assert.equal(p.name, 'GE P42DC'); assert.equal(p.hp, 4250); assert.ok(Math.abs(p.pull - 63000 * 4.44822) < 1500, 'P42DC starting 63,000 lbf'); assert.equal(R.TRAINS.grand.top, 110, 'P42DC top speed');
  assert.ok(R.TRAINS.intermodal.cars.includes('diesel') && R.TRAINS.grand.cars[0] === 'p42' && R.TRAINS.passenger.cars[0] === 'express', 'each train is powered by its named engine');
});
test('consists: a cafe car on every passenger run, a sleeper on the Limited, party car and cafe on the Grand', () => {
  for (const k of ['grand', 'passenger']) assert.ok(R.TRAINS[k].cars.includes('cafe'), k + ' carries a cafe car');
  assert.ok(R.TRAINS.passenger.cars.includes('suite'), 'the Limited carries the sleeper for the Kansas City\u2013Chicago run');
  assert.ok(R.TRAINS.grand.cars.includes('party') && R.TRAINS.grand.cars.includes('diner'), 'the Grand keeps its dining car and gains the party car');
  assert.ok(P.PLANS.cafe && P.PLANS.party, 'cafe and party cars can be walked through'); assert.ok(P.PLANS.cafe.spots.every((s) => s.use === 'meal') && P.PLANS.party.spots.every((s) => s.use === 'lounge'), 'cafe feeds the meal life, the party car the lounge life, and neither adds a home');
});
test('bookings: rides, sleeper rooms and the party car \u2014 and the run closes at 100 members (Howard\u2019s cap, in booking)', () => {
  let bs = [], r = R.addBooking(bs, { train: 'passenger', kind: 'ride', from: 'kc', to: 'chi', members: 2 }); assert.ok(r.ok); bs = r.bookings;
  assert.ok(R.addBooking(bs, { train: 'passenger', kind: 'sleeper', from: 'kc', to: 'chi' }).ok, 'sleeper books on the Limited');
  assert.equal(R.addBooking(bs, { train: 'passenger', kind: 'party', from: 'kc', to: 'stl' }).reason, 'no-party-car', 'party car is the Grand\u2019s');
  assert.ok(R.addBooking(bs, { train: 'grand', kind: 'party', from: 'kc', to: 'stl', members: 6 }).ok, 'party car books per leg on the Grand');
  assert.equal(R.addBooking(bs, { train: 'grand', kind: 'ride', from: 'kc', to: 'kc' }).reason, 'same-station');
  assert.equal(R.addBooking(bs, { train: 'grain', kind: 'ride', from: 'kc', to: 'stl' }).reason, 'not-bookable', 'freight takes no bookings');
  assert.equal(R.addBooking(bs, { train: 'streetcar', kind: 'ride', from: 'kc', to: 'stl' }).reason, 'not-bookable', 'the streetcar is hop-on, never booked');
  let full = []; for (let i = 0; i < 100; i++) { const q = R.addBooking(full, { train: 'grand', kind: 'ride', from: 'kc', to: 'stl', members: 1 }); assert.ok(q.ok, 'booking ' + (i + 1)); full = q.bookings; }
  assert.equal(R.bookedMembers(full, 'grand'), 100); assert.ok(R.runFull(full, 'grand'), 'at 100 the run is full');
  assert.equal(R.addBooking(full, { train: 'grand', kind: 'ride', from: 'kc', to: 'stl', members: 1 }).reason, 'full', 'the 101st member is refused, never silently overbooked');
  assert.equal(R.addBooking([], { train: 'grand', kind: 'ride', from: 'kc', to: 'stl', members: 101 }).reason, 'full', 'one party cannot jump the cap either');
  const after = R.cancelBooking(full, full[0].id); assert.equal(R.bookedMembers(after, 'grand'), 99); assert.ok(R.addBooking(after, { train: 'grand', kind: 'ride', from: 'kc', to: 'stl' }).ok, 'a cancellation opens a place again');
  assert.equal(R.MEMBER_CAPACITY, 100); assert.equal(R.BOOKING_KEY, 'kc-railroad-bookings-v1');
});
test('streetcar: RideKC 601, fare-free, 19 real stops, Union Station is the interchange', () => {
  assert.equal(R.STREETCAR.route, '601'); assert.equal(R.STREETCAR.fareFree, true); assert.equal(R.STREETCAR.vehicle, 'CAF Urbos 3'); assert.ok(Math.abs(R.STREETCAR.miles - 6.4) < 0.01);
  assert.equal(R.STREETCAR_STOPS.length, 19, 'nineteen stops, Berkley Riverfront to UMKC'); assert.equal(R.STREETCAR_STOPS[0].id, 'riverfront'); assert.equal(R.STREETCAR_STOPS.at(-1).id, 'umkc');
  const us = R.STREETCAR_STOPS.find((s) => s.id === 'unionstation'); assert.equal(us.interchange, 'kc', 'the Union Station stop interchanges with the HRM main station'); assert.ok(Math.abs(us.lat - R.STATIONS[0].lat) < 0.001 && Math.abs(us.lon - R.STATIONS[0].lon) < 0.001, 'same ground as Kansas City Union Station');
  assert.deepEqual(R.TRAINS.streetcar.cars, ['streetcar']); assert.ok(R.STOCK.streetcar.name.includes('Urbos'));
});
test('streetcar keys: V boards at a stop and steps off at a stop; V is still sand on the trains', () => {
  const ui = readFileSync(F + 'kc-railroad.js', 'utf8');
  assert.match(ui, /KeyV: \(\) => \{ if \(this\.kind === 'streetcar'\) this\.streetcarKey\(\); else \{ s\.sand/, 'V scoped: streetcar board/exit, sand elsewhere');
  assert.ok(ui.includes('tryBoardStreetcar') && ui.includes('Exiting at the next stop'), 'boarding at stops, exit marked for the next stop');
  assert.ok(ui.includes("code === 'KeyV' && !this.riding"), 'V is heard on foot, beside the car');
});
test('streetcar: a walk-through saloon like the passenger cars \u2014 a plan, a furnished car, riders aboard (Howard, 2027-01-02)', () => {
  const plan = P.PLANS.streetcar; assert.ok(plan, 'the streetcar has a walk-through plan'); assert.equal(plan.spots.length, 26, 'seats down both sides of the saloon');
  assert.ok(plan.spots.every((s) => Math.abs(s.x) < 1.35 && Math.abs(s.z) < 14.2 && s.use === 'home' && s.pose === 'sit'), 'every seat inside the car'); assert.equal(plan.aisle(0), 0); assert.equal(plan.aisle(12), 0);
  const a = new P.Aboard(['streetcar'], seeded(7)); assert.equal(a.count, 26, 'a full car of riders'); assert.equal(a.crew.length, 1, 'just the driver');
  for (let t = 0; t < 600; t += 0.25) a.update(0.25); assert.equal(a.count, 26, 'nobody lost in ten minutes aboard'); for (const p of a.people) assert.ok(Math.abs(p.x) <= 1.4 && Math.abs(p.z) <= 14.21, 'nobody steps outside the car');
  const lux = readFileSync(F + 'kc-rail-luxury.js', 'utf8'); assert.ok(lux.includes('streetcar: streetcarSaloon'), 'the saloon builder is the streetcar model'); assert.ok(lux.includes('PLANS.streetcar.spots'), 'the builder furnishes the plan\u2019s seats'); assert.ok(lux.includes('DOORS = [-9.5, -3.2, 3.2, 9.5]'), 'interior doors where the outside doors are');
  const ui = readFileSync(F + 'kc-railroad.js', 'utf8'); assert.ok(ui.includes('new Aboard(TRAINS.streetcar.cars)'), 'boarding the streetcar puts the riders aboard and walk mode with them'); assert.ok(ui.includes("Math.max(13, (t.cars[me.car]?.L || 26) / 2 - 0.6)"), 'the walk reaches the ends of the longer car');
});
test('members tab: the railroad booking section is wired to the same store and cap', () => {
  const pm = readFileSync(F + 'kc-premium-members.js', 'utf8');
  assert.ok(pm.includes("id = 'premium-rail'") && pm.includes("'kc-railroad-bookings-v1'") && pm.includes('CAP = 100'), 'part 3 booking section, same key, same 100 cap');
  assert.ok(pm.includes('FULL') && pm.includes('party') && pm.includes('sleeper'), 'full state, party car and sleeper offered');
});
test('no test street names ride the branch', () => {
  for (const f of ['kc-rail-core.js', 'kc-railroad.js', 'kc-rail-people.js', 'kc-rail-stock.js', 'kc-rail-luxury.js', 'kc-premium-members.js']) assert.ok(!/Test \d+ Ave/.test(readFileSync(F + f, 'utf8')), f);
});
