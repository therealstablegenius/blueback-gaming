// Africa plays on Truth Ave's own physics, drives the living map's garage and goes to all 54 countries (Howard, 2027-01-01).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const A = 'public/africa/', F = 'axiom0-casino/floor/', read = (f) => readFileSync(f, 'utf8'), dir = mkdtempSync(join(tmpdir(), 'africa-')), three = pathToFileURL('node_modules/three/build/three.module.js').href;
writeFileSync(join(dir, 'package.json'), '{"type":"module"}'); writeFileSync(join(dir, 'core.js'), read(F + 'truth-ave-core.js'));
for (const f of ['truth-physics', 'places', 'city']) writeFileSync(join(dir, f + '.js'), read(`${A}js/${f}.js`).replace('/casino-floor/truth-ave-core.js', './core.js').replace('https://esm.sh/three@0.170.0', three));
const load = (f) => import(pathToFileURL(join(dir, f + '.js')).href), C = await load('core'), { TruthPhysics } = await load('truth-physics'), P = await load('places'), City = await load('city');
const run = (body, secs, input) => { for (let i = 0; i < secs * 60; i++) body.step(1 / 60, typeof input === 'function' ? input(i) : input); return body; };
const make = (heightAt, boxes = []) => { const b = new TruthPhysics({ heightAt }); b.place(0, 0); b.setBoxes(boxes); return b; };

test('on flat ground it moves exactly as Truth Ave does: sprint, slide, jump, strafe', () => {
  const a = new C.AxiomHyperGeodesicCore(), b = make(() => 0); a.setPosition(0, 0);
  const play = (i) => ({ forward: i < 200 ? 1 : 0, right: i > 120 ? 1 : 0, sprint: i < 150, crouch: i > 80 && i < 110, jumpPressed: i === 60 || i === 160, jumpHeld: false });
  for (let i = 0; i < 260; i++) { const p = a.step(1 / 60, play(i)), q = b.step(1 / 60, play(i)); for (const k of ['x', 'y', 'z', 'fov']) assert.ok(Math.abs(p.pose[k] - q.pose[k]) < 1e-9, `${k} at frame ${i}`); assert.equal(p.biometrics.stamina, q.biometrics.stamina); }
});
test('it follows hills up and down, and sprints at the same speed on them', () => {
  const hill = (x, z) => Math.sin(z * 0.05) * 6 + 100, b = make(hill);
  for (let i = 0; i < 400; i++) { b.step(1 / 60, { forward: 1, sprint: i < 200 }); assert.ok(Math.abs(b.y - C.EYE - hill(b.x, b.z)) < 1e-6, 'feet on the ground at frame ' + i); assert.ok(b.grounded); }
  const c = run(make(hill), 2, { forward: 1, sprint: true }); assert.ok(Math.abs(c.getHyperTelemetry().biometrics.speedMps - c.sprintSpeed) < 0.05);
});
test('jumps land on the hill, and a cliff drops you', () => {
  const up = make((x, z) => Math.max(0, -z) * 0.5); run(up, 1, { forward: 1, sprint: true }); up.step(1 / 60, { forward: 1, jumpPressed: true }); let air = 0; for (let i = 0; i < 120; i++) { up.step(1 / 60, { forward: 1 }); if (!up.grounded) air++; assert.ok(up.y - C.EYE >= up.heightAt(up.x, up.z) - 1e-6); } assert.ok(air > 5 && up.grounded);
  const edge = make((x, z) => (z > -5 ? 20 : 0)); let fell = false; for (let i = 0; i < 180; i++) { edge.step(1 / 60, { forward: 1 }); if (!edge.grounded) fell = true; } assert.ok(fell && edge.grounded && Math.abs(edge.y - C.EYE) < 1e-6);
});
test('walls stop you, roofs hold you, and the grapple reaches them, all on high ground', () => {
  const box = { minX: -6, maxX: 6, minZ: -20, maxZ: -10, topY: 58 }, b = run(make(() => 50, [box]), 3, { forward: 1 }); assert.ok(b.z > -10 && b.z < -9);
  b.place(0, -15, 58.5); run(b, 1, {}); assert.ok(b.grounded && Math.abs(b.y - C.EYE - 58) < 1e-6, 'standing on the roof');
  const g = make(() => 50, [box]); g.pitch = 0.3; g.step(1 / 60, { grappleHeld: true }); assert.ok(g.grappleActive && g.grappleAnchor.y > 52 && g.grappleAnchor.y < 58, 'hooked at its true height');
  const t = new C.AxiomHyperGeodesicCore(); t.setPosition(0, 0); t.indexWorldColliders([{ ...box, maxY: 8 }]); t.pitch = 0.3; t.step(1 / 60, { grappleHeld: true });
  for (let i = 0; i < 90; i++) { const q = { grappleHeld: i < 60, jumpHeld: i < 40 }; g.step(1 / 60, q); t.step(1 / 60, q); for (const k of ['x', 'z']) assert.ok(Math.abs(g[k] - t[k]) < 1e-6); assert.ok(Math.abs(g.y - 50 - t.y) < 1e-6, 'the same pull as Truth Ave'); }
});
test('you cannot run off the edge of the ground', () => { const b = new TruthPhysics({ heightAt: () => 0, limit: () => 30 }); b.place(0, 0); run(b, 6, { forward: 1 }); assert.ok(Math.abs(b.z) <= 30); });
test('all 54 countries are there once, in Africa, and every street map named is there with its credit', () => {
  assert.equal(P.COUNTRIES.length, 54); assert.equal(new Set(P.COUNTRIES.map((c) => c.name)).size, 54);
  for (const c of P.COUNTRIES) { assert.ok(P.REGIONS.includes(c.region), c.name); assert.ok(c.lat > -35 && c.lat < 38 && c.lon > -26 && c.lon < 58, c.name); }
  const listed = new Map(JSON.parse(read('maps/places.json')).map((p) => [p[0], p]));
  for (const p of [...P.COUNTRIES, ...P.LANDMARKS].filter((q) => q.streets)) { const d = JSON.parse(read(`${A}js/streets/${p.streets}.json`)), m = listed.get(p.streets); assert.match(d.credit, /OpenStreetMap/); assert.ok(d.ways.length > 15, p.name); assert.ok(Math.abs(m[3] - p.lat) < 0.01 && Math.abs(m[4] - p.lon) < 0.01, p.name); }
  assert.match(read(A + 'index.html'), /OpenStreetMap contributors/);
});
test('no building stands in a street, in any city', () => {
  for (const p of P.COUNTRIES.filter((c) => c.streets)) {
    const { ways } = JSON.parse(read(`${A}js/streets/${p.streets}.json`)), boxes = City.planBuildings(ways, () => 0); assert.ok(boxes.length > 20, `${p.name}: ${boxes.length}`);
    for (const [, , l] of ways) for (let i = 0; i + 3 < l.length; i += 2) for (let k = 0; k <= 4; k++) { const x = l[i] + (l[i + 2] - l[i]) * k / 4, z = l[i + 1] + (l[i + 3] - l[i + 1]) * k / 4; for (const b of boxes) assert.ok(!(x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ), p.name); }
  }
});
test('it uses the shared physics and garage, which ship with the site, and has no missions', () => {
  const main = read(A + 'js/main.js'), build = read('deploy/build-casino.mjs');
  assert.match(main, /enabled: false/); assert.match(read(A + 'js/rides.js'), /import\('\/casino-floor\/kc-drive\.js'\)/); assert.ok(!/Active Safari Mission|next-mission/.test(read(A + 'index.html')));
  for (const f of ['truth-ave-core.js', 'kc-drive.js', 'kc-rides.js', 'motor-pool.js']) { assert.ok(existsSync(F + f)); assert.ok(build.includes(`'${f}'`), f + ' ships'); }
});
test('the Google key is used only when Stream is pressed, and its box is not one browsers fill with passwords', () => {
  const html = read(A + 'index.html'), main = read(A + 'js/main.js'); assert.ok(!/type="password"/.test(html)); assert.equal(main.split("getElementById('api-key-input')").length, 2); assert.match(main, /load-tiles-btn'\)\.addEventListener\('click', \(\) => \{\s+tilesKey = /);
});
test('the finished vehicles ship where every server can reach them, and the simple ones stay as the fallback', () => {
  const kit = read(A + 'js/fleet-models.js'), v = read(A + 'js/vehicles.js'), main = read(A + 'js/main.js');
  for (const f of ['jeep.glb', 'plane.glb', 'heli.glb', 'crew.glb']) { const b = readFileSync(`${A}js/fleet/${f}`); assert.equal(b.toString('ascii', 0, 4), 'glTF', f); assert.equal(b.readUInt32LE(8), b.length, f + ' is whole'); assert.ok(b.length < 2.5e6, f + ' stays light'); }
  assert.ok(existsSync(A + 'js/fleet/fleet-marks.png')); assert.equal(v.split('craft.dressed = dressCraft(craft)').length, 4); assert.match(kit, /keeping the built-in one/); assert.match(main, /!ranger\.isExternalGLB \? ranger\.root\.parent : null/);
});
