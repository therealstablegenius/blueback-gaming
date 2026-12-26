// Howard's hyper-aerospace kernel: deterministic, physically sane, allocation-free in step(), and shipped to the floor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const F = 'axiom0-casino/floor/', read = (f) => readFileSync(f, 'utf8'), inline = (c) => 'data:text/javascript;base64,' + Buffer.from(c).toString('base64');
const A = await import(inline(read(F + 'aerospace-core.js'))), S = await import(inline(read(F + 'aerospace-subsystems.js')));

test('the 1976 standard atmosphere at sea level and 11 km', () => {
  const at = new A.AtmosphereAeroSolver(); const e0 = [...at.sampleAtmosphere(0)]; assert.ok(Math.abs(e0[0] - 288.15) < 1e-9 && Math.abs(e0[1] - 101325) < 1 && Math.abs(e0[2] - 1.225) < 0.001 && Math.abs(e0[3] - 340.3) < 0.2);
  const e11 = [...at.sampleAtmosphere(11000)]; assert.ok(Math.abs(e11[0] - 216.65) < 0.01 && Math.abs(e11[1] - 22632) < 30);
  assert.ok(at.computeDragCoefficient(0.028, 1.0) > at.computeDragCoefficient(0.028, 0.3), 'transonic drag rise');
});
test('WGS-84: the origin maps to the origin, and a point east of it maps east', () => {
  const g = new A.GeodesyFrame(39.0997, -94.5786, 270), o = new Float64Array(3); g.geodeticToLocalENU(39.0997, -94.5786, 270, o); assert.ok(Math.hypot(...o) < 1e-6);
  g.geodeticToLocalENU(39.0997, -94.5686, 270, o); assert.ok(o[0] > 800 && o[0] < 900 && Math.abs(o[2]) < 5);
});
test('the same flight gives the same hash, every time (lockstep and replays)', () => {
  const fly = () => { const c = new A.HyperAerospaceCore(1 / 120); c.autopilotEngaged = true; c.gnc.setTargetWaypoint(200, 120, -300); for (let i = 0; i < 1200; i++) c.step(); return [c.telemetry[5], [...c.state]]; };
  const [h1, s1] = fly(), [h2, s2] = fly(); assert.equal(h1, h2); assert.deepEqual(s1, s2);
  assert.ok(Math.abs(Math.hypot(s1[6], s1[7], s1[8], s1[9]) - 1) < 1e-9, 'attitude stays a unit quaternion');
});
test('the autopilot flies toward its waypoint and climbs; the ground stops a fall', () => {
  const c = new A.HyperAerospaceCore(1 / 120); c.autopilotEngaged = true; c.gnc.setTargetWaypoint(150, 100, -150); const d0 = Math.hypot(150, 100, 150);
  for (let i = 0; i < 120 * 20; i++) c.step(); const d = Math.hypot(150 - c.state[0], 100 - c.state[1], -150 - c.state[2]); assert.ok(d < d0 * 0.25, 'closer: ' + d.toFixed(1)); assert.ok(c.state[1] > 50);
  const f = new A.HyperAerospaceCore(1 / 120); f.state[1] = 30; for (let i = 0; i < 120 * 6; i++) f.step(); assert.equal(f.state[1], 0);
});
test('subsystems: reaction wheels saturate, slosh settles, sensors repeat from the same seed', () => {
  const w = new S.ReactionWheelArray(2.5, 5); for (let i = 0; i < 1000; i++) w.step(10, 0, 0, 0.01); assert.equal(w.momentum[0], 5); assert.equal(w.bodyTorque[0], -0);
  const s = new S.PropellantSloshModel(); for (let i = 0; i < 400; i++) s.step(i < 50 ? 3 : 0, 0, 0, 0.01); const a = Math.abs(s.state[1]); for (let i = 0; i < 4000; i++) s.step(0, 0, 0, 0.01); assert.ok(Math.abs(s.state[1]) < a);
  const k1 = new S.AerospaceSensorSuite(7), k2 = new S.AerospaceSensorSuite(7), st = new Float64Array(13); st[6] = 1; k1.sampleSensors(st); k2.sampleSensors(st); assert.deepEqual([...k1.measuredOmega], [...k2.measuredOmega]);
});
test('the floor ships the kernel, and nothing asks for headers that would break the site', () => {
  const build = read('deploy/build-casino.mjs'); for (const f of ['aerospace-core.js', 'aerospace-subsystems.js', 'aerospace-rig.js', 'aerospace-starship.js', 'aerospace-bridge.js', 'aerospace-bridge-slots.js', 'aerospace-worker.js', 'aerospace-hud.js']) assert.ok(build.includes(`'${f}'`), f);
  for (const f of ['aerospace-rig.js', 'aerospace-starship.js']) assert.doesNotMatch(read(F + f), /from 'three/); assert.doesNotMatch(read('src/site-assets.ts'), /require-corp/); assert.doesNotMatch(read(F + 'aerospace-hud.js'), /fillText\('[^']*(NASA|SpaceX|G3000)/, 'no maker or agency named on screen');
});
