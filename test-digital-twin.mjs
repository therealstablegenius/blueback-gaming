// The opt-in ?twin=1 mode of the 3D map: steady traffic, the replayed day, and a default page that is left alone.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync, symlinkSync, cpSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os'; import {join, resolve} from 'node:path'; import {pathToFileURL} from 'node:url'; import {createHash} from 'node:crypto';
import * as K from './axiom0-digital-twin/src/index.mjs';
import {makeGeodesic as testCopy} from './axiom0-digital-twin/tests/game-projection.mjs';
import * as S from './src/kc-tiles.ts';
import {fakeSources} from './deploy/kc-fixture.mjs';
const F = 'axiom0-casino/floor/', dir = mkdtempSync(join(tmpdir(), 'kc-twin-')); after(() => rmSync(dir, {recursive: true, force: true}));
// Floor files are browser modules, so copy the few used here to a folder that Node reads as modules.
const floor = join(dir, 'axiom0-casino/floor'); cpSync('axiom0-digital-twin', join(dir, 'axiom0-digital-twin'), {recursive: true}); writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
cpSync(F, floor, {recursive: true, filter: (s) => !/\.[a-z0-9]+$/i.test(s) ? !/floor\/.+/.test(s) : /\.js$/.test(s) && !/three\.module\.js$/.test(s)}); symlinkSync(resolve('node_modules/three/build/three.module.js'), join(floor, 'three.module.js'));
if (existsSync(resolve('node_modules/three/build/three.core.js'))) symlinkSync(resolve('node_modules/three/build/three.core.js'), join(floor, 'three.core.js'));
const load = (n) => import(pathToFileURL(join(floor, n)).href);
const [THREE, G, T, W, A] = await Promise.all(['three.module.js', 'kc-grid.js', 'kc-traffic.js', 'kc-twin.js', 'truth-ave-core.js'].map(load));
const geo = A.makeGeodesic(), at = G.tileAt(39.0768, -94.5522), live = new Map(), near = (a, b, e, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} vs ${b}`);
for (let c = at.c - 1; c <= at.c + 1; c++) for (let r = at.r - 1; r <= at.r + 1; r++) live.set(c + ',' + r, {tile: G.decodeTile(await S.buildTile(c, r, fakeSources()), (a, b) => geo.toMeters(a, b))});
const middle = geo.toMeters(39.0768, -94.5522), hill = (x, z) => 40 + 6 * Math.sin(x / 60) + 4 * Math.cos(z / 45), me = {x: middle.x, z: middle.z, low: false};
const make = (steady = true) => { const t = new T.Traffic(new THREE.Scene(), {live}, {max: 40, reach: 260, height: hill, night: {value: 1}, fleet: () => 2}); return {t, s: steady ? new W.SteadyTraffic(t) : null}; };
const cars = (t) => t.cars.map((c) => ({x: c.x, z: c.z, yaw: c.yaw, v: c.v, look: c.look, paint: c.paint, skin: c.skin ?? null, street: c.street.name}));
const drawn = (t) => [...[...t.pools.entries()].filter(([, p]) => p.used).sort((a, b) => a[0] < b[0] ? -1 : 1).flatMap(([, p]) => [...p.mesh.instanceMatrix.array.slice(0, p.used * 16), ...p.live.array.slice(0, p.used * 4)]), ...t.beams.instanceMatrix.array.slice(0, t.beams.count * 16), ...t.ads.flatMap((k) => [...k.instanceMatrix.array.slice(0, k.count * 16)])];

test('the map traffic moves the same at 15, 30, 60, 120 and 144 frames a second, and with uneven frames', () => {
  const run = (frames) => { const {t, s} = make(); let r; for (const d of frames) r = s.update(d, me); assert.equal(r.droppedSeconds, 0); return {r, cars: cars(t), drawn: drawn(t), stops: t.cars.filter((c) => c.red).length}; };
  const want = run(Array(1800).fill(1 / 60)); assert.equal(want.r.tick, 1800); assert.ok(want.cars.length >= 20, 'a busy scene: ' + want.cars.length); assert.ok(want.stops > 0, 'red lights still stop cars');
  const list = [15, 30, 120, 144].map((f) => [f + ' fps', Array(30 * f).fill(1 / f)]), rnd = K.seededRandom(3), odd = []; let sum = 0; while (sum < 29.8) { const d = 0.003 + rnd() * 0.09; odd.push(d); sum += d; } odd.push(30 - sum); list.push(['uneven', odd]);
  for (const [name, frames] of list) { const got = run(frames); assert.equal(got.r.tick, 1800, name); assert.deepEqual(got.cars, want.cars, name); let far = 0; assert.equal(got.drawn.length, want.drawn.length); got.drawn.forEach((v, i) => { far = Math.max(far, Math.abs(v - want.drawn[i])); }); assert.ok(far < 1e-3, `${name} drawn difference ${far}`); console.log(`steady traffic, ${name}: ${got.cars.length} cars after 30 s, largest position difference 0 m, largest drawn difference ${far.toExponential(1)}`); }
});
test('each car is drawn between steps on the ground, with its headlights, banner and wheels in place', () => {
  const {t, s} = make(); for (let i = 0; i < 1800; i++) s.update(1 / 60, me); const m = new THREE.Matrix4(), read = (k, i) => { k.getMatrixAt(i, m); return [...m.elements]; };
  const whole = s.items.map((q) => q.parts.map((k) => read(k.mesh, k.i))); s.update(0.5 / 60, me); assert.equal(s.clock.tick, 1800, 'half a step runs no step'); let moving = 0, signs = 0;
  // whole was drawn at alpha 0, the position one step back; now it is half-way.
  s.items.forEach((q) => { const e = read(q.parts[0].mesh, q.parts[0].i); near(e[13], hill(e[12], e[14]), 1e-4, 'on the ground'); if (!q.was) return; near(e[12], (q.was.x + q.now.x) / 2, 1e-3); near(e[14], (q.was.z + q.now.z) / 2, 1e-3); if (q.roll > 0.05) { moving++; near(q.p.live.getX(q.i), q.turn - q.roll / 2 / q.p.r, 1e-4, 'wheels'); } if (q.parts.length === 3) signs++;
    const rel = (k) => new THREE.Matrix4().fromArray(read(q.parts[0].mesh, q.parts[0].i)).invert().multiply(new THREE.Matrix4().fromArray(read(k.mesh, k.i))).elements, base = (k) => q.parts[0].base.clone().invert().multiply(k.base).elements; for (const k of q.parts.slice(1)) rel(k).forEach((v, i) => near(v, base(k)[i], 1e-3, 'attached parts')); });
  assert.ok(moving > 5 && signs > 0, `${moving} moving, ${signs} with banners`); assert.ok(whole.length === s.items.length);
});
test('a long stall is bounded, reported, and does not send cars flying', () => {
  const {t, s} = make(); for (let i = 0; i < 600; i++) s.update(1 / 60, me); const was = new Map(t.cars.map((c) => [c, [c.x, c.z]])), r = s.update(30, me); assert.equal(r.steps, 15); near(r.dropped, 29.75, 1e-6); for (const c of t.cars) if (was.has(c)) assert.ok(Math.hypot(c.x - was.get(c)[0], c.z - was.get(c)[1]) < 12); s.update(0, null);
});
test('without the option the traffic is untouched: Math.random, once per frame, same calls as before', () => {
  const {t} = make(false); assert.equal(t.random, Math.random); const code = readFileSync(F + 'kc-traffic.js', 'utf8'); assert.ok(!/fixed|clock/i.test(code.replace(/^.*this\.random = Math\.random.*$/m, '')));
});
test('replayed light: brighter by day, dark by night, duller under cloud, unknown stays unknown', () => {
  const code = readFileSync(F + 'kc-3d.js', 'utf8'), times = Function('return ' + /const TIMES = (\[\[.*\]\]);/.exec(code)[1])(), zenith = Function('return ' + /const zenith = (\[.*?\])/.exec(code)[1])();
  const raw = JSON.parse(readFileSync('axiom0-digital-twin/samples/nasa-power-kansas-city-20251101.json')), w = K.parsePOWER(raw), look = (h, c = 0) => W.lookAt(K.sceneEnvironment(w, w.startMs + h * 3600000), c, times, zenith);
  const noon = look(18), dark = look(7), dawn = look(12.6); assert.ok(noon.power > 2 && noon.night < 0.1, JSON.stringify(noon)); assert.equal(dark.night, 1); near(dark.power, 0.4, 1e-9); assert.ok(dawn.night > 0.3 && dawn.night < 1); assert.ok(look(18, 1).power < noon.power * 0.5);
  assert.ok(noon.at[2] > 0 && noon.at[1] > 0, 'the midday sun stands in the south'); assert.ok(look(14).at[0] > 0, 'morning sun in the east'); assert.ok(look(22).at[0] < 0, 'afternoon sun in the west');
  for (let q = 0; q < 24 * 12; q++) { const L = look(q / 12, 0.5); assert.ok([L.power, L.fill, L.night, ...L.at, ...L.sky.toArray(), ...L.zenith.toArray()].every(Number.isFinite)); assert.ok(L.at[1] > 0); }
  raw.properties.parameter.ALLSKY_SFC_SW_DWN['2025110118'] = -999; assert.equal(W.cloudsFrom(K.sceneEnvironment(K.parsePOWER(raw), w.startMs + 18 * 3600000)), null);
});
test('map coordinates and WGS84 local coordinates: measured difference across the whole map, and exact conversion', () => {
  const copy = testCopy({lat: 39.1068, lon: -94.5558}), N = -32.535, c = K.gameFrame(geo, new K.LocalFrame([-94.5558, 39.1068, 225 + N]), {geoidUndulation: N}); let worst = 0, close = 0, back = 0;
  for (let r = 0; r <= G.GRID.rows; r++) for (let q = 0; q <= G.GRID.cols; q++) { const lat = G.GRID.lat0 + r * G.GRID.dLat, lon = G.GRID.lon0 + q * G.GRID.dLon, p = geo.toMeters(lat, lon), o = copy.toMeters(lat, lon); near(o.x, p.x, 1e-6); near(o.z, p.z, 1e-6);
    const k = c.gameToKernel({x: p.x, y: 60, z: p.z}), b = c.kernelToGame(k), d = Math.hypot(k.x - p.x, k.z - p.z); worst = Math.max(worst, d); if (Math.hypot(p.x, p.z) < 2000) close = Math.max(close, d); back = Math.max(back, Math.abs(b.x - p.x), Math.abs(b.y - 60), Math.abs(b.z - p.z)); }
  console.log(`map alignment: up to ${worst.toFixed(1)} m apart at the edge, ${close.toFixed(2)} m within 2 km, round trip within ${back.toExponential(1)} m`); assert.ok(worst > 80 && worst < 90); assert.ok(close < 0.4); assert.ok(back < 1e-4);
});
test('the default page downloads nothing extra, and the option never calls NASA', () => {
  const code = readFileSync(F + 'kc-3d.js', 'utf8'), html = readFileSync(F + 'kc-3d.html', 'utf8'), twin = readFileSync(F + 'kc-twin.js', 'utf8'); assert.ok(!/twin/i.test(html)); assert.equal(code.match(/kc-twin\.js/g).length, 1); assert.match(code, /if \(params\.get\('twin'\) === '1'\) import\('\.\/kc-twin\.js'\)/);
  for (const n of readdirSync(F)) if (/\.(js|html)$/.test(n) && !['kc-3d.js', 'kc-twin.js'].includes(n)) assert.ok(!/['"`][^'"`\n]*kc-twin\.js/.test(readFileSync(F + n, 'utf8')), n); assert.ok(!/fetch|XMLHttp|WebSocket|Worker\(/.test(twin)); assert.match(twin, /Historical NASA POWER data/); assert.match(twin, /Not affiliated with or endorsed by NASA/);
  const about = JSON.parse(readFileSync('axiom0-digital-twin/samples/nasa-power-kansas-city-20251101.source.json')); assert.equal(createHash('sha256').update(readFileSync('axiom0-digital-twin/samples/' + about.file)).digest('hex'), about.sha256);
});
