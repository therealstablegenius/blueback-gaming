import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
// The floor files are browser modules: run a copy that sits next to Three.js and is marked as modules.
const dir = mkdtempSync(join(tmpdir(), 'aero-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
for (const f of readdirSync('axiom0-casino/floor')) if (f.endsWith('.js')) copyFileSync('axiom0-casino/floor/' + f, join(dir, f));
for (const f of ['three.module.js', 'three.core.js']) try { copyFileSync('node_modules/three/build/' + f, join(dir, f)); } catch { /* one file in this release */ }
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const floor = (f) => import(pathToFileURL(join(dir, f)).href);
const M = await floor('aero-models.js');

test('unknown vehicle names are refused, whatever a link or a save says', () => {
  assert.equal(M.AERO_IDS.length, 5); for (const id of M.AERO_IDS) assert.equal(M.aeroModel(id).id, id);
  for (const bad of ['', 'ufo', '__proto__', 'constructor', 'toString', null, 7, {}, undefined]) assert.equal(M.aeroModel(bad), null);
});
test('a ride keeps its model from one game to the next', async () => {
  const T = await floor('truth-ave-travel.js'); let kept = null; const S = new Map(); globalThis.window = { sessionStorage: { getItem: (k) => S.get(k) ?? null, setItem: (k, v) => S.set(k, v), removeItem: (k) => S.delete(k) } };
  T.arriveCity('kc', { veh: 'car', model: 'valkyrie', color: 0xffffff, hp: 90, heat: 0 }, (u) => { kept = u; }); assert.ok(kept); const a = T.takeArrival('kc'); assert.equal(a.model, 'valkyrie'); assert.equal(a.veh, 'bike', 'the model decides which rules apply');
  T.arriveCity('kc', { veh: 'car', model: '__proto__', hp: 90 }, () => {}); const b = T.takeArrival('kc'); assert.equal(b.model, undefined); assert.equal(b.veh, 'car'); delete globalThis.window;
});
test('ducted craft: lifts off, reaches 300 mph and no more, stops for buildings, lands', () => {
  const c = new M.DuctedCraft(), run = (s, i, g, w) => { for (let t = 0; t < s; t += 1 / 60) c.step(1 / 60, i, g, w); };
  run(1, { ahead: 1 }); assert.ok(c.landed && c.z === 0, 'thrust alone does not drag it along the street');
  run(3, { up: 1 }); assert.ok(c.y > 15 && !c.landed); run(30, { ahead: 1 }); assert.ok(Math.abs(c.speed - 65) < 1.5, 'cruise ' + c.speed);
  run(40, { ahead: 1, jets: true }); assert.ok(c.speed > 131 && c.speed < 134.6, 'top ' + c.speed); assert.ok(c.tilt > 0.98);
  const wall = c.z + 300; run(6, { ahead: 1, jets: true }, () => 0, (x, y, z) => z > wall && z < wall + 5 && y < 500); assert.ok(c.z < wall, 'never through a five-metre wall at 300 mph');
  run(14, { up: -1 }, () => 3); assert.equal(c.y, 3); assert.ok(c.landed);
  assert.ok([c.x, c.y, c.z, c.yaw, c.vx, c.vz].every(Number.isFinite));
});
test('Truth Ave: the garage is on the street, drives, boosts and gets out of the way', async () => {
  const V = await floor('truth-ave-vehicle.js'), added = new Set(), vs = new V.VehicleSystem({ add: (o) => added.add(o), remove: (o) => added.delete(o) });
  assert.ok(vs.cars.some((c) => c.model === 'orbiter') && vs.cars.some((c) => !c.model && c.kind === 'car') && vs.cars.some((c) => c.kind === 'bike'));
  const none = { queryRadius: (x, z, r, out) => { out.length = 0; return out; } }, top = {};
  vs.cars = [];
  for (const id of M.AERO_IDS) for (const boost of [false, true]) {
    const car = vs.add(0, 0, 0, undefined, 'car', id); assert.equal(car.kind, M.AERO[id].family); assert.equal(car.mesh.userData.wheels.length, 4, 'tire smoke needs four wheel spots'); assert.ok(car.mesh.userData.tailMat); vs.enter(car);
    for (let i = 0; i < 60 * 30; i++) vs.drive(1 / 60, { throttle: 1, steer: 0, handbrake: false, boost }, none, [], Infinity);
    top[id + (boost ? '+' : '')] = car.v; assert.ok(Number.isFinite(car.v) && car.v > 25, id + ' ' + car.v); assert.ok(car.v < M.AERO[id].top * 1.2, id + ' stays under its governor: ' + car.v);
    for (let i = 0; i < 60 * 3; i++) vs.drive(1 / 60, { throttle: 0.4, steer: 1, handbrake: false }, none, [], Infinity);
    assert.ok([car.x, car.z, car.yaw].every(Number.isFinite)); vs.place(car, 500, -900, 1); vs.drive(1 / 60, { throttle: 0, steer: 0 }, none, [], Infinity); assert.ok(Math.hypot(car.x - 500, car.z + 900) < 1, 'a moved car stays where it was put');
    vs.exit(() => true); assert.ok(car.mesh.userData.aero.opened); for (let i = 0; i < 700; i++) vs.idle(1 / 60); assert.ok(!car.mesh.userData.aero.opened); vs.remove(car); assert.ok(!added.has(car.mesh));
  }
  console.log('# top speeds m/s', JSON.stringify(Object.fromEntries(Object.entries(top).map(([k, v]) => [k, +v.toFixed(1)]))));
  for (const id of M.AERO_IDS) assert.ok(top[id + '+'] > top[id], id + ' thrusters help');
});
test('every model is finite, sits on the road and is about its stated size', async () => {
  const A = await floor('aero-vehicles.js'), THREE = await floor('three.module.js');
  for (const id of [...M.AERO_IDS, 'craft']) {
    const g = id === 'craft' ? A.buildCraft() : A.buildAero(id); if (M.AERO[id]?.family === 'bike') { g.userData.body.rotation.set(0, 0, 0); g.userData.body.position.y = 0; } let n = 0; g.updateMatrixWorld(true); const b = new THREE.Box3();
    g.traverse((o) => { if (!o.isMesh || !o.visible) return; n++; assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), id); assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite), id); b.expandByObject(o, true); });
    const s = b.getSize(new THREE.Vector3()); assert.ok(b.min.y > -0.05 && b.min.y < 0.06, id + ' bottom ' + b.min.y); assert.ok(Math.abs(s.z - g.userData.L) < 0.45, id + ' length ' + s.z); assert.ok(n < 45, id + ' draws ' + n);
    assert.ok(g.userData.seat || id === 'craft');
  }
});

test('people keep to the sidewalk, are the same for everyone, and thin out at night', async () => {
  const P = await floor('kc-people.js'), mk = () => ({ name: 'Prospect Ave', cls: 3, width: 14, arterial: true, pts: [{ x: 0, z: 0 }, { x: 0, z: 200 }, { x: 60, z: 380 }] });
  const a = mk(), b = mk(), who = P.regulars(a, '1,2'), twin = P.regulars(b, '1,2'); assert.ok(who.length >= 9);
  for (const t of [0, 1, 777.7, 1.8e9]) who.forEach((w, i) => { const p = P.walkerAt(a, w, t, {}), q = P.walkerAt(b, twin[i], t, {}); assert.deepEqual(p, q); let d = 1e9; for (let k = 1; k < a.pts.length; k++) { const A = a.pts[k - 1], B = a.pts[k], L2 = (B.x - A.x) ** 2 + (B.z - A.z) ** 2, u = Math.max(0, Math.min(1, ((p.x - A.x) * (B.x - A.x) + (p.z - A.z) * (B.z - A.z)) / L2)); d = Math.min(d, Math.hypot(p.x - A.x - (B.x - A.x) * u, p.z - A.z - (B.z - A.z) * u)); } assert.ok(d > 7.4 && d < 9.6, 'on the walk: ' + d); });
  const w = who[0], p0 = P.walkerAt(a, w, 100, {}), p1 = P.walkerAt(a, w, 101, {}), step = Math.hypot(p1.x - p0.x, p1.z - p0.z); assert.ok(step > 0.9 && step < 1.8 || step > 5, 'walking pace ' + step);
  assert.equal(P.regulars({ name: 'I-70', cls: 1, width: 20, pts: a.pts }).length, 0, 'nobody walks on the interstate'); assert.ok(P.outNow(3) < P.outNow(12)); assert.ok(P.kcHour() >= 0 && P.kcHour() < 24);
  const scene = { add() {} }, tile = { c: 1, r: 2, colliders: [], streets: [mk()] }, S = new P.StreetPeople(scene, { near: () => [tile] }, { max: 8, reach: 400, clock: () => 50, hour: () => 12 }); S.update(0.016, 0, 100); assert.equal(S.mesh.count, 8); assert.ok(S.mesh.instanceMatrix.array.every(Number.isFinite));
});
