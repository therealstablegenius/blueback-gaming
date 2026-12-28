// The balloon and boat modes of KC-3D (Howard, 2026-12-27: "Add hot air balloon as
// transportation next to fly" · "Add boat rental — travel all waterways" · "cars can
// drive all roads and highways"). The physics modules are pure: these tests fly and
// float the numbers, and pin the wiring in kc-3d.js / kc-3d.html so the modes cannot
// quietly fall out of the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'modes-'));
const floor = async (n) => { writeFileSync(join(dir, n + '.mjs'), readFileSync(`axiom0-casino/floor/${n}.js`, 'utf8')); return import(pathToFileURL(join(dir, n + '.mjs')).href); };
const B = await floor('kc-balloon');
const BT = await floor('kc-boat');
const kc3d = readFileSync('axiom0-casino/floor/kc-3d.js', 'utf8');
const kcHtml = readFileSync('axiom0-casino/floor/kc-3d.html', 'utf8');
const step = (b, input, seconds, minute = 600) => { for (let t = 0; t < seconds; t += 0.05) b = B.stepBalloon(b, input, 0.05, minute, 0); return b; };

test('balloon: the burner climbs, the vent descends, doing nothing settles down gently', () => {
  let b = step(B.newBalloon(0, 0), { burn: true }, 20);
  assert.ok(b.alt > 60 && !b.landed, 'under power it leaves the ground: alt ' + b.alt.toFixed(1));
  const top = b.alt;
  b = step(b, { vent: true }, 30);
  assert.ok(b.alt < top - 40, 'venting spends the altitude: ' + b.alt.toFixed(1));
  let c = step(B.newBalloon(0, 0), { burn: true }, 20);
  const cruise = c.alt; c = step(c, {}, 60);
  assert.ok(c.alt < cruise && c.alt > 0, 'a cooling envelope sinks slowly, it does not drop: ' + c.alt.toFixed(1));
  const landed = step(c, { vent: true }, 240);
  assert.ok(landed.landed && landed.alt === B.BALLOON.basket, 'it comes to rest on the surface');
});

test('balloon: altitude is the steering — the high layers run faster and veer', () => {
  const low = B.windAt(30, 600), high = B.windAt(1100, 600);
  assert.ok(high.speed > low.speed * 1.8, `wind strengthens with height: ${low.speed.toFixed(1)} → ${high.speed.toFixed(1)} m/s`);
  assert.ok(Math.abs(high.dir - low.dir) > 0.5, `wind veers with height: ${low.dir.toFixed(2)} → ${high.dir.toFixed(2)} rad`);
  assert.deepEqual(B.windAt(400, 600), B.windAt(400, 600), 'the wind field is deterministic');
  // Ten minutes aloft, flown like a pilot flies it — burner pulses to hold a working
  // altitude (an unattended envelope cools and settles, as the first test shows) —
  // covers real ground downwind.
  let b = step(B.newBalloon(0, 0), { burn: true }, 90);
  const x0 = b.x, z0 = b.z;
  for (let t = 0; t < 600; t += 5) b = step(b, { burn: b.alt < 340 }, 5);
  const flown = Math.hypot(b.x - x0, b.z - z0);
  assert.ok(!b.landed && flown > 1500, 'ten piloted minutes aloft carry it kilometres downwind: ' + Math.round(flown) + ' m');
});

test('boat: throttle moves it on water, shores beach it, reverse frees it', () => {
  const river = (x, z) => (Math.abs(z) < 60 ? 12.5 : null); // a 120 m wide river running along x at z=0, level 12.5
  let b = BT.newBoat(0, 0, 12.5, Math.PI / 2); // bow east, down the river
  for (let t = 0; t < 10; t += 0.05) b = BT.stepBoat(b, { ahead: 1, turn: 0 }, 0.05, river);
  assert.ok(b.v > 6 && b.x > 40 && Math.abs(b.z) < 2 && !b.beached, `under way: ${b.v.toFixed(1)} m/s, ${b.x.toFixed(0)} m along the river`);
  let ashore = BT.newBoat(0, 55, 12.5, 0); // bow north, straight at the bank
  for (let t = 0; t < 10; t += 0.05) ashore = BT.stepBoat(ashore, { ahead: 1, turn: 0 }, 0.05, river);
  assert.ok(ashore.beached && ashore.z <= 60, 'the shore stops it instead of letting it cross land: z ' + ashore.z.toFixed(1));
  for (let t = 0; t < 10; t += 0.05) ashore = BT.stepBoat(ashore, { ahead: -1, turn: 0 }, 0.05, river);
  assert.ok(!ashore.beached && ashore.z < 55, 'reverse backs it off the shore');
  const turned = BT.stepBoat({ ...BT.newBoat(0, 0, 12.5, 0), v: 6 }, { ahead: 1, turn: -1 }, 0.5, river);
  assert.ok(turned.yaw < 0, 'the rudder answers at speed');
});

test('wiring: both modes sit beside Fly in the mode set, with pads, help and HUD', () => {
  for (const m of ['balloon', 'boat']) assert.ok(kcHtml.includes(`data-mode="${m}"`), m + ' button in the mode group');
  assert.ok(kcHtml.includes('data-for="walk drive fly balloon"'), 'Space pad burns');
  assert.ok(kcHtml.includes('data-for="fly balloon"'), 'C pad vents');
  assert.ok(kc3d.includes("from './kc-balloon.js'") && kc3d.includes("from './kc-boat.js'"), 'kc-3d imports both physics modules');
  assert.ok(kc3d.includes("m === 'balloon'") && kc3d.includes("m === 'boat'"), 'setMode seats both modes');
  assert.ok(kc3d.includes("cam.mode === 'balloon'") && kc3d.includes("cam.mode === 'boat'"), 'the frame loop steps both modes');
  assert.ok(kc3d.includes('waterSurfaceAt') && kc3d.includes('findWater'), 'the boat launches from real map water');
  assert.ok(kc3d.includes('waterAt(e.tile, x, z)'), 'the surface test reads the tile hydrography');
});

test('trip selector: one button, three destinations, Kansas City always the start', () => {
  assert.ok(kcHtml.includes('id="trip-btn"'), 'Trip button in the actions strip');
  assert.ok(kcHtml.includes('<dialog id="trip"'), 'one trip dialog');
  assert.ok(kcHtml.includes('Every trip starts in Kansas City'), 'the dialog says KC is the start');
  for (const name of ['St. Louis', 'Chicago', 'Oklahoma City']) assert.ok(kc3d.includes(`name: '${name}'`), name + ' is a trip destination');
  assert.ok(kc3d.includes('KC_HOME') && kc3d.includes('39.0998') && kc3d.includes('-94.5783'), 'the KC home anchor (City Hall) is the start point');
  assert.ok(kc3d.includes('go(KC_HOME.lat, KC_HOME.lon, KC_HOME.label)'), 'picking a destination places you in Kansas City first');
  assert.ok(kc3d.includes('tripTarget = t'), 'the destination is recorded as the trip target');
});

test('freedom of movement: no airspace blocks anywhere; the drive start takes every road class', () => {
  assert.ok(!/noFly|no-fly|restricted airspace|prohibited area|\bTFR\b/i.test(kc3d), 'kc-3d carries no airspace restriction structure');
  assert.ok(kc3d.includes('q.cls <= 5'), 'the drive spawn snap accepts all served road classes (1–5)');
  assert.ok(!kc3d.includes('q.cls <= 4'), 'the old class-4 snap cap is gone');
});

// Static entry-point dependencies must survive the explicit publish allowlist.
// The build's module verifier remains the final, independent integrity gate.
test('build inventory ships the two mode modules and the public safety manager', () => {
  const build = readFileSync('deploy/build-casino.mjs', 'utf8');
  const lists = [...build.matchAll(/^(?:const floorFiles\s*=\s*\[([^\]]*)\]|floorFiles\.push\(([^)]*)\))/gm)];
  const names = new Set(lists.flatMap(([, array, pushed]) =>
    [...(array ?? pushed).matchAll(/['"]([^'"]+)['"]/g)].map(([, name]) => name)));
  const required = ['kc-balloon.js', 'kc-boat.js', 'public-safety-manager.js'];
  for (const name of required) {
    assert.ok(kc3d.includes("from './" + name + "'"), name + ' imported by KC-3D');
  }
  assert.deepEqual(required.filter(name => !names.has(name)), [],
    'missing static KC-3D imports in the casino build inventory');
});
