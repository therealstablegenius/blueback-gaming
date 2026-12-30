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
test('Blueback Estates flies on the kernel: every aircraft steps a HyperAerospaceCore, real air above the tropopause, transonic drag, autoland still lands, and the page still loads', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { join, resolve } = await import('node:path'), { pathToFileURL } = await import('node:url');
  const dir = mkdtempSync(join(tmpdir(), 'jet-aero-')), three = pathToFileURL(resolve('node_modules/three/build/three.module.js')).href;
  for (const f of ['aerospace-core', 'jet-core']) writeFileSync(join(dir, f + '.mjs'), read(F + f + '.js').replaceAll("'./three.module.js'", `'${three}'`).replace(/from '\.\/([\w-]+)\.js'/g, "from './$1.mjs'"));
  const J = await import(pathToFileURL(join(dir, 'jet-core.mjs')).href);
  // without the option the core is unchanged for the other games; with it the kernel moves the jet
  assert.equal(new J.JetCore('sj50').aero, undefined);
  const j = new J.JetCore('sj50', { kernel: true }); j.msl0 = 244; j.place(0, 0, 0); assert.ok(j.aero instanceof Object && !Object.keys(j).includes('aero'), 'kept off the run record walk');
  j.onGround = false; j.gear = false; j.pos.y = 3000; j.vel.set(0, 0, -150); j.throttle = 0.7; j.n1 = 0.7;
  for (let i = 0; i < 120; i++) j.step(1 / 60, {});
  assert.equal(j.aero.tickCount, 240n, 'two kernel ticks per frame at 120 Hz');
  assert.ok(Math.abs(j.aero.state[0] - j.pos.x) < 1e-9 && Math.abs(j.aero.state[1] - (j.pos.y + 244)) < 1e-9 && Math.abs(j.aero.state[2] - j.pos.z) < 1e-9, 'the kernel state is the jet');
  assert.ok(j.aeroHash > 0 && j.aeroHash === j.aero.telemetry[5]);
  // same inputs, same flight, same hash
  const fly = () => { const k = new J.JetCore('longbow', { kernel: true }); k.msl0 = 244; k.place(-560, 0, Math.PI / 2); k.flaps = 1; k.setAutopilot({ mode: 'hold', hdg: Math.PI / 2, alt: 2000, spd: 250 / J.KT }); for (let i = 0; i < 60 * 40; i++) k.step(1 / 60, {}); return [k.aeroHash, k.pos.toArray()]; };
  assert.deepEqual(fly(), fly());
  // air from the 1976 standard atmosphere: above the tropopause it keeps thinning (the old fit held 11 km's density)
  const hi = new J.JetCore('longbow', { kernel: true }); hi.pos.y = 13500; hi.airData(); assert.ok(hi.rho < J.airDensity(13500) * 0.85 && Math.abs(hi.tempK - 216.65) < 0.01 && Math.abs(hi.sos - 295.07) < 0.1, `rho ${hi.rho}`);
  // drag rise past Mach 0.75: the same dive at Mach 0.9 pulls harder with the kernel
  const dragAt = (kernel) => { const d = new J.JetCore('longbow', { kernel }); d.onGround = false; d.gear = false; d.pos.set(0, 9000, 0); d.vel.set(0, 0, -0.9 * 303.8); d.n1 = 0; d.updateQuat(); if (kernel) d.airData(); const a = new (d.pos.constructor)(); d.accel(d.pos, d.vel, a); return a.z; };
  assert.ok(dragAt(true) > dragAt(false) + 0.2, `transonic drag rise ${dragAt(true)} vs ${dragAt(false)}`);
  // every aircraft still takes off, cruises and autolands on the 1,200 m strip
  for (const type of Object.keys(J.AIRCRAFT)) {
    const k = new J.JetCore(type, { kernel: true }); k.place(-560, 0, Math.PI / 2); k.flaps = 1; k.msl0 = 244;
    const dest = { x: 50000, z: 6000, heading: Math.PI / 2, length: 1200 };
    k.setAutopilot({ mode: 'nav', to: dest, alt: Math.min(9000, k.ac.ceiling - 2000) / J.FT - 244, spd: k.ac.vcruise }); let phase = 'nav';
    for (let i = 0; i < 60 * 1800 && !k.crashed; i++) { k.step(1 / 60, {}); if (phase === 'nav' && Math.hypot(dest.x - k.pos.x, dest.z - k.pos.z) < 22000) { phase = 'land'; k.setAutopilot({ mode: 'land', rwy: dest }); } if (phase === 'land' && k.onGround && !k.ap) break; }
    assert.ok(!k.crashed && k.touchdown?.ok && Math.abs(k.pos.x - dest.x) < 600 && Math.abs(k.pos.z - dest.z) < 15, type + ' landed on the strip: ' + JSON.stringify(k.touchdown));
  }
  const G = read(F + 'estates.js'), C = read(F + 'jet-core.js');
  assert.match(C, /from '\.\/aerospace-core\.js'/); assert.match(G, /new JetCore\(type, \{ kernel: true \}\)/); assert.match(G, /from '\.\/aerospace-hud\.js'/); assert.match(G, /new AerospaceTelemetryHUD\(/);
  assert.doesNotMatch(G + C, /from 'three'/); assert.doesNotMatch(G + C, /NASA[- ]certified|flight[- ]ready|endorsed by NASA/i);
});
test('the floor ships the kernel, and nothing asks for headers that would break the site', () => {
  const build = read('deploy/build-casino.mjs'); for (const f of ['aerospace-core.js', 'aerospace-subsystems.js', 'aerospace-rig.js', 'aerospace-starship.js', 'aerospace-bridge.js', 'aerospace-bridge-slots.js', 'aerospace-worker.js', 'aerospace-hud.js']) assert.ok(build.includes(`'${f}'`), f);
  for (const f of ['aerospace-rig.js', 'aerospace-starship.js']) assert.doesNotMatch(read(F + f), /from 'three/); assert.doesNotMatch(read('src/site-assets.ts'), /require-corp/); assert.doesNotMatch(read(F + 'aerospace-hud.js'), /fillText\('[^']*(NASA|SpaceX|G3000)/, 'no maker or agency named on screen');
});
test('Sky Run flies on the kernel: RK4 track, real air with altitude, GNC route autopilot, the HUD, and the page still loads', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { join } = await import('node:path'), { pathToFileURL } = await import('node:url');
  const dir = mkdtempSync(join(tmpdir(), 'sky-aero-')); for (const f of ['aerospace-core', 'paramotor-core']) writeFileSync(join(dir, f + '.mjs'), read(F + f + '.js').replace(/from '\.\/([\w-]+)\.js'/g, "from './$1.mjs'"));
  const P = await import(pathToFileURL(join(dir, 'paramotor-core.mjs')).href);
  const inp = (o = {}) => ({ bl: 0, br: 0, bar: 0, ws: 0, run: false, thrUp: false, thrDown: false, ...o });
  const fly = (y) => { const p = new P.Paramotor(() => 0, { msl0: 244 }); p.onGround = false; p.inflate = 1; p.pos.y = y; p.v = P.WING.vTrim; p.motor = false; p.wind.ms = 0; p.wind.gust = 0; p.syncAero(); return p; };
  // the airborne track is the kernel's: its tick count advances and its state is the pilot's position
  const a = fly(300); const t0 = a.aero.tickCount; for (let i = 0; i < 100; i++) a.step(0.05, inp());
  assert.ok(a.aero.tickCount - t0 === 100n, 'one HyperAerospaceCore step per flight step'); assert.ok(a.aero instanceof Object && !Object.keys(a).includes('aero'), 'the core stays off the run-record walk');
  assert.ok(Math.abs(a.aero.state[0] - a.pos.x) < 1e-9 && Math.abs(a.aero.state[1] - (a.pos.y + 244)) < 1e-9 && Math.abs(a.aero.state[2] - a.pos.z) < 1e-9);
  assert.ok(Math.abs(Math.hypot(a.aero.state[6], a.aero.state[7], a.aero.state[8], a.aero.state[9]) - 1) < 1e-9 && a.aeroHash > 0);
  // the same flight gives the same kernel hash
  const b = fly(300); for (let i = 0; i < 100; i++) b.step(0.05, inp()); assert.equal(a.aeroHash, b.aeroHash);
  // thin air: higher up the wing flies faster through the air at the same indicated speed and sinks faster; the glide stays ~9:1
  const lo = fly(50), hi = fly(3000); for (const p of [lo, hi]) for (let i = 0; i < 400; i++) p.step(0.05, inp());
  assert.ok(hi.sigma < lo.sigma && hi.v > lo.v * 1.1 && hi.vy < lo.vy, `TAS ${lo.v.toFixed(2)} → ${hi.v.toFixed(2)}`);
  assert.ok(Math.abs(hi.ias - lo.ias) < 0.05, 'indicated airspeed is the same'); assert.ok(hi.v / -hi.vy > 7 && hi.v / -hi.vy < 11);
  assert.ok(Math.abs(lo.sos - 339.9) < 1 && hi.mach > 0 && hi.mach < 0.05 && hi.qBar > 50 && hi.qBar < 90, 'speed of sound and dynamic pressure from the 1976 atmosphere');
  // the route autopilot turns a northbound wing toward a waypoint 3 km east, and a brake input takes it back
  const r = fly(500); r.hdg = 0; r.syncAero(); r.setRoute(3000, 0); r.autopilot = true; for (let i = 0; i < 600; i++) r.step(0.05, inp());
  assert.ok(Math.abs(r.hdg - Math.PI / 2) < 0.25 && r.pos.x > 300, 'heads east: ' + r.hdg.toFixed(2));
  const h = r.hdg; for (let i = 0; i < 40; i++) r.step(0.05, inp({ bl: 1 })); assert.ok(r.hdg < h - 0.3, 'the pilot can always take it back');
  // the page: kernel imports by relative path, the HUD, the controls line, and no bare three import
  const G = read(F + 'paramotor.js'), C = read(F + 'paramotor-core.js');
  assert.match(C, /from '\.\/aerospace-core\.js'/); assert.match(G, /from '\.\/aerospace-hud\.js'/); assert.match(G, /new AerospaceTelemetryHUD\(/); assert.match(G, /new Paramotor\(ground, \{ msl0: MSL0 \}\)/);
  assert.doesNotMatch(G + C, /from 'three'/); assert.match(read(F + 'paramotor.html'), /N route autopilot/); assert.doesNotMatch(G + C, /NASA[- ]certified|flight[- ]ready|endorsed by NASA/i);
});
test('Kansas City in 3D flies on the kernel: the Apex 300 and the paraglider step a HyperAerospaceCore, real air with height, the HUD, and the page still loads', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { join } = await import('node:path'), { pathToFileURL } = await import('node:url');
  const dir = mkdtempSync(join(tmpdir(), 'kc-aero-')); for (const f of ['aerospace-core', 'aero-models', 'kc-flight']) writeFileSync(join(dir, f + '.mjs'), read(F + f + '.js').replace(/from '\.\/([\w-]+)\.js'/g, "from './$1.mjs'"));
  const M = await import(pathToFileURL(join(dir, 'aero-models.mjs')).href), K = await import(pathToFileURL(join(dir, 'kc-flight.mjs')).href);
  const flat = () => 0, open = () => false;
  const ship = (y = 100) => { const c = new M.DuctedCraft(0, y, 0, 0).withTrack(new K.KernelTrack({ mass: 1450, msl0: 225 })); c.landed = false; return c; };
  // every move is the kernel's: its tick count advances and its state is the craft
  const a = ship(); for (let i = 0; i < 300; i++) a.step(1 / 60, { ahead: 1 }, flat, open);
  assert.ok(a.track.core.tickCount >= 300n && a.track && !Object.keys(a).includes('track') && !Object.keys(a.track).includes('core'), 'kernel ticks, kept off object walks');
  const s = a.track.core.state; assert.ok(Math.abs(s[0] - a.x) < 1e-9 && Math.abs(s[1] - (a.y + 225)) < 1e-9 && Math.abs(s[2] - a.z) < 1e-9 && a.z > 50, 'the kernel state is the craft');
  assert.ok(Math.abs(Math.hypot(s[6], s[7], s[8], s[9]) - 1) < 1e-9 && a.track.hash > 0);
  // same inputs, same flight, same hash
  const b = ship(); for (let i = 0; i < 300; i++) b.step(1 / 60, { ahead: 1 }, flat, open); assert.equal(a.track.hash, b.track.hash);
  // jets still reach 300 mph down low; the fans lift less in thinner air higher up; it still lands
  const j = ship(50); for (let i = 0; i < 60 * 40; i++) j.step(1 / 60, { ahead: 1, jets: true }, flat, open); assert.ok(Math.abs(j.speed * 2.237 - 300) < 6, `top ${j.speed * 2.237} mph`);
  assert.ok(Math.abs(j.track.sos - 339.4) < 1 && j.track.mach > 0.38 && j.track.mach < 0.41, `Mach ${j.track.mach}`);
  const climb = (y) => { const c = ship(y); for (let i = 0; i < 30; i++) c.step(1 / 60, { up: 1 }, flat, open); return c.vy; };
  assert.ok(climb(4000) < climb(0) * 0.8, `climb ${climb(0)} → ${climb(4000)}`);
  const l = ship(20); for (let i = 0; i < 60 * 20 && !l.landed; i++) l.step(1 / 60, { up: -1 }, flat, open); assert.ok(l.landed && l.y === 0);
  // without a track the craft is unchanged (the old straight-line move)
  const o = new M.DuctedCraft(0, 100, 0, 0); o.landed = false; o.step(1 / 60, { ahead: 1 }, flat, open); assert.ok(Math.abs(o.z - o.vz / 60) < 1e-12 && o.track === undefined);
  // the paraglider's track: true airspeed over the ground grows with height for the same move
  const g = (y) => { const t = new K.KernelTrack({ mass: 110 }); t.place(0, y, 0); let z = 0; for (let i = 0; i < 60; i++) { const tas = 1 / Math.sqrt(t.air(y).sigma) / (1 / 60); z = t.move(1 / 60, 0, y, z, 0, 0, (11 / 60) * tas, Math.PI, 0, 0)[2]; } return z; };
  assert.ok(g(3000) > g(0) * 1.12 && Math.abs(g(0) - 11 / Math.sqrt(new K.KernelTrack().air(0).sigma)) < 0.15, `${g(0)} → ${g(3000)}`);
  // the page: kernel imports by relative path, the HUD, the module shipped, no bare three import, no claims
  const G = read(F + 'kc-3d.js'), T = read(F + 'kc-tour.js'), C = read(F + 'kc-flight.js');
  assert.match(C, /from '\.\/aerospace-core\.js'/); assert.match(G, /from '\.\/kc-flight\.js'/); assert.match(G, /\.withTrack\(new KernelTrack\(/); assert.match(G, /new AerospaceTelemetryHUD\(/); assert.match(T, /this\.airTrack \|\|= new KernelTrack\(/);
  assert.ok(read('deploy/build-casino.mjs').includes("'kc-flight.js'")); assert.doesNotMatch(G + T + C, /from 'three'/); assert.doesNotMatch(G + T + C, /NASA[- ]certified|flight[- ]ready|endorsed by NASA/i);
});
test('Truth Ave rounds fly on the kernel: each round steps a HyperAerospaceCore, real air at the city height, Mach drag, the guns keep their tuning, Killa City unchanged, and the page still loads', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { join, resolve } = await import('node:path'), { pathToFileURL } = await import('node:url');
  const dir = mkdtempSync(join(tmpdir(), 'ta-aero-')), three = pathToFileURL(resolve('node_modules/three/build/three.module.js')).href;
  for (const f of ['aerospace-core', 'truth-ave-ballistics', 'truth-ave-core', 'truth-ave-arsenal', 'truth-ave-armory']) writeFileSync(join(dir, f + '.mjs'), read(F + f + '.js').replaceAll("'./three.module.js'", `'${three}'`).replace(/from '\.\/([\w-]+)\.js'/g, "from './$1.mjs'"));
  const B = await import(pathToFileURL(join(dir, 'truth-ave-ballistics.mjs')).href), AR = await import(pathToFileURL(join(dir, 'truth-ave-armory.mjs')).href), THREE = await import(three);
  const round = (v, grav = 9.81) => ({ pos: { x: 0, y: 1.6, z: 0 }, vel: { x: 0, y: 0, z: -v }, grav });
  const fly = (msl, v, n = 60, splash = false, grav) => { const k = new B.KernelBallistics(msl), p = k.arm(round(v, grav), v, splash); for (let i = 0; i < n; i++) k.step(p, 1 / 60); return [k, p]; };
  // every move is the kernel's RK4 step, and the same shot gives the same hash
  const [k1, p1] = fly(268.4, 900), [k2] = fly(268.4, 900); const s = k1.core.state;
  assert.ok(k1.core.tickCount === 60n && k1.steps === 60 && k1.hash > 0 && k1.hash === k2.hash, 'kernel ticks, lockstep hash');
  assert.ok(Math.abs(s[2] - p1.pos.z) < 1e-9 && Math.abs(s[1] - 268.4 - p1.pos.y) < 1e-9, 'the kernel state is the round');
  // tuned like before at the muzzle: 8% of speed a second in sea-level air
  const [, q] = fly(0, 900, 1); assert.ok(Math.abs((900 - Math.hypot(q.vel.x, q.vel.y, q.vel.z)) * 60 / 900 - B.MUZZLE_DRAG) < 0.004);
  // thinner air drags less (London 20 m vs a 3 km peak); supersonic rounds meet the Mach rise (drag grows faster than v²)
  const loss = (msl) => 900 - Math.abs(fly(msl, 900)[1].vel.z); assert.ok(loss(3000) < loss(20) * 0.8, `${loss(20)} → ${loss(3000)}`);
  const k = new B.KernelBallistics(0), rise = k.core.atmo.computeDragCoefficient(1, 900 / 340.294) / k.core.atmo.computeDragCoefficient(1, 150 / 340.294); assert.ok(rise > 1.5, `rise ${rise}`);
  // the plasma launcher keeps its 14 m/s² arc and flies drag-free, as before
  const [, pl] = fly(268.4, 48, 60, true, 14); assert.ok(Math.abs(pl.vel.y + 14) < 0.02 && Math.abs(pl.vel.z + 48) < 1e-3, `${pl.vel.y} ${pl.vel.z}`);
  // the armory: opt-in (Killa City never calls it); with it, fired rounds move on the kernel
  const hadDoc = 'document' in globalThis, ctx = new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  if (!hadDoc) globalThis.document = { createElement: () => ({ getContext: () => ctx }) }; // the muzzle-flash sprite's canvas, for node only
  try {
  const cam = new THREE.PerspectiveCamera(), scene = new THREE.Scene(), off = new AR.AxiomArmorySystem(scene, cam), on = new AR.AxiomArmorySystem(new THREE.Scene(), new THREE.PerspectiveCamera());
  assert.equal(off.ballistics, undefined); on.useKernel(268.4); assert.ok(on.ballistics instanceof B.KernelBallistics);
  const gun = AR.AXIOM_ARMORY_CATALOG.find((w) => w.ballistics && w.ballistics.muzzleVelMps && !w.ballistics.melee);
  for (const a of [off, on]) { a.equipWeapon(gun); a.ammoInMag = 5; a.fireCooldown = 0; a.reloadTimer = 0; assert.ok(a.fire(true)); a.update(1 / 60, 0, null, null, []); }
  const live = (a) => a.projectiles.find((p) => p.active); const pOn = live(on), pOff = live(off);
  assert.ok(on.ballistics.steps >= 1 && pOn.cd0 > 0 && Math.abs(on.ballistics.core.state[2] - pOn.pos.z) < 1e-9, 'round stepped by the kernel');
  assert.ok(pOff && pOff.cd0 === undefined && off.ballistics === undefined, 'the original solver without the kernel');
  } finally { if (!hadDoc) delete globalThis.document; }
  // the page: Truth Ave switches it on at its city's height; relative imports, shipped, no bare three, no claims
  const G = read(F + 'truth-ave.js'), K = read(F + 'truth-ave-ballistics.js'), R = read(F + 'truth-ave-armory.js');
  assert.match(K, /from '\.\/aerospace-core\.js'/); assert.match(R, /from '\.\/truth-ave-ballistics\.js'/); assert.match(G, /armory\.useKernel\(CITY\.anchor/);
  assert.doesNotMatch(read(F + 'killa-city.js'), /useKernel/); assert.ok(read('deploy/build-casino.mjs').includes("'truth-ave-ballistics.js'"));
  assert.doesNotMatch(G + K + R, /from 'three'/); assert.doesNotMatch(K + R, /NASA[- ]certified|flight[- ]ready|endorsed by NASA/i);
});

test('flight kernel exports its public API and resolves relative wind in body axes', () => {
  for (const name of ['ISA', 'WGS84', 'AtmosphereAeroSolver', 'GeodesyFrame', 'HyperAerospaceCore', 'AerospaceGNC', 'FixedQ32']) {
    assert.ok(A[name], 'missing flight export ' + name);
  }
  function moments(q, velocity, enabled = true) {
    const core = new A.HyperAerospaceCore(1 / 120);
    core.wind.set([3, 4, 5]);
    core.state.set(velocity.map((v, i) => v + core.wind[i]), 3);
    core.state.set(q, 6);
    if (enabled) core.cmAlpha = core.cnBeta = core.clBeta = 0.1;
    const out = new Float64Array(13);
    core._evalDerivative(core.state, out);
    return Array.from(out.slice(10));
  }
  const identity = [1, 0, 0, 0], roll = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
  const expected = moments(identity, [20, 10, 80]);
  assert.ok(expected.every(v => Number.isFinite(v) && v !== 0));
  // Rotate both the air-relative vector and the aircraft 90 degrees about Z.
  const rotated = moments(roll, [-10, 20, 80]);
  rotated.forEach((v, i) => assert.ok(Math.abs(v - expected[i]) < 1e-10));
  assert.deepEqual(moments(roll, [0, 0, 0]), [0, 0, 0]);
  assert.deepEqual(moments(roll, [20, 10, 80], false), moments(identity, [20, 10, 80], false));
});


function windScenario(altitude = 2000) {
  const flight = new A.HyperAerospaceCore();
  flight.state.set([0, altitude, 0, 125, 3, -35], 0);
  flight.setWind(5, -1, 4);
  return flight;
}

test('altitude wind shear changes airspeed, Mach and dynamic pressure at the same simulated flight state', () => {
  const shear = [0.006, 0.002, -0.004];
  const flight = windScenario();
  flight.setWindShear(...shear);
  flight.step();

  const [, altitude, , vx, vy, vz] = flight.state;
  const trueAirspeed = Math.hypot(vx - (5 + shear[0] * altitude),
    vy - (-1 + shear[1] * altitude), vz - (4 + shear[2] * altitude));
  const [, , density, soundSpeed] = flight.atmo.sampleAtmosphere(altitude);
  assert.equal(flight.telemetry[0], altitude);
  assert.ok(Math.abs(flight.telemetry[1] - trueAirspeed) < 1e-9);
  assert.ok(Math.abs(flight.telemetry[2] - trueAirspeed / soundSpeed) < 1e-12);
  assert.ok(Math.abs(flight.telemetry[3] - 0.5 * density * trueAirspeed ** 2) < 1e-8);
});

test('a simulated altitude headwind slows the craft more than a tailwind', () => {
  const speedAfterShear = (eastShear) => {
    const flight = windScenario(3000);
    flight.setWindShear(eastShear, 0, 0);
    for (let i = 0; i < 360; i++) flight.step();
    assert.ok(flight.state[1] > 2900);
    return flight.state[3];
  };
  const headwind = speedAfterShear(-0.008);
  const constant = speedAfterShear(0);
  const tailwind = speedAfterShear(0.008);
  assert.ok(headwind < constant && constant < tailwind, [headwind, constant, tailwind].join(' < '));
});

test('altitude-shear scenarios repeat with identical state and telemetry', () => {
  const replay = () => {
    const flight = windScenario();
    flight.setWindShear(0.008, 0, -0.002);
    const checkpoints = [];
    for (let i = 1; i <= 1200; i++) {
      flight.step();
      if (i % 120 === 0) {
        checkpoints.push({
          tick: flight.tickCount,
          state: [...flight.state],
          fixedState: [...flight.fixedState],
          telemetry: [...flight.telemetry],
        });
      }
    }
    return checkpoints;
  };
  assert.deepEqual(replay(), replay());
});

test('nonfinite shear components become zero and sea-level contact excludes shear', () => {
  const plain = windScenario();
  const invalid = windScenario();
  invalid.setWindShear(NaN, Infinity, -Infinity);
  for (let i = 0; i < 120; i++) {
    plain.step();
    invalid.step();
  }
  assert.deepEqual(invalid.state, plain.state);
  assert.deepEqual(invalid.telemetry, plain.telemetry);

  // Negative initial altitude exercises the floor clamp at every RK4 stage.
  const atFloor = windScenario(-1);
  const withShear = windScenario(-1);
  withShear.setWindShear(0.008, 0.002, -0.004);
  atFloor.step();
  withShear.step();
  assert.equal(withShear.state[1], 0);
  assert.deepEqual(withShear.state, atFloor.state);
  assert.deepEqual(withShear.telemetry, atFloor.telemetry);
});

test('tick-locked vertical gust contributes to forecast-free simulated airspeed with mean wind and altitude shear', () => {
  const flight = windScenario();
  const amp = 8, omega = Math.PI / 60, shear = [0.006, 0.002, -0.004];
  flight.setWindShear(...shear);
  flight.setGust(amp, omega);
  for (let tick = 0; tick < 121; tick++) {
    assert.equal(flight.tickCount, BigInt(tick));
    flight.step();
    if (tick % 30 !== 0) continue;
    const [, altitude, , vx, vy, vz] = flight.state;
    const gust = amp * Math.sin(tick * omega);
    const speed = Math.hypot(vx - (5 + shear[0] * altitude),
      vy - (-1 + shear[1] * altitude + gust), vz - (4 + shear[2] * altitude));
    const [, , density, soundSpeed] = flight.atmo.sampleAtmosphere(altitude);
    assert.ok(Math.abs(flight.telemetry[1] - speed) < 1e-9, 'airspeed at tick ' + tick);
    assert.ok(Math.abs(flight.telemetry[2] - speed / soundSpeed) < 1e-12, 'Mach at tick ' + tick);
    assert.ok(Math.abs(flight.telemetry[3] - 0.5 * density * speed ** 2) < 1e-8, 'dynamic pressure at tick ' + tick);
  }
});

test('a vertical gust changes the simulated flight trajectory and repeats at fixed tick checkpoints', () => {
  const run = (amp) => {
    const flight = windScenario();
    flight.setWindShear(0.006, 0.002, -0.004);
    flight.setGust(amp, Math.PI / 60);
    const checkpoints = [];
    for (let i = 1; i <= 1200; i++) {
      flight.step();
      if (i % 120 === 0) checkpoints.push([flight.tickCount, [...flight.state], [...flight.fixedState], [...flight.telemetry]]);
    }
    return checkpoints;
  };
  const gust = run(8);
  assert.deepEqual(gust, run(8));
  assert.notDeepEqual(gust, run(0));
  assert.ok(Math.abs(gust[0][1][4] - run(0)[0][1][4]) > 1e-5, 'vertical motion responds to gust');
});

test('zero or invalid gust settings are inert and extreme settings are flagged', () => {
  const reference = windScenario();
  const variants = [windScenario(), windScenario(), windScenario(), windScenario()];
  variants[0].setGust(0, 0.1);
  variants[1].setGust(8, 0);
  variants[2].setGust(NaN, Infinity);
  variants[3].setGust(8, -Infinity);
  for (let i = 0; i < 120; i++) {
    reference.step();
    for (const f of variants) {
      f.step();
      assert.deepEqual(f.state, reference.state);
      assert.deepEqual(f.fixedState, reference.fixedState);
      assert.deepEqual(f.telemetry, reference.telemetry);
    }
  }
  const extreme = windScenario();
  extreme.setGust(31, 1.01);
  assert.ok(extreme.validate().includes('gust amplitude extreme'));
  assert.ok(extreme.validate().includes('gust frequency extreme'));
});

test('simulated gust stays isolated per aircraft and never defeats the kernel floor clamp', () => {
  const plain = windScenario(-1), windy = windScenario(-1), control = windScenario(-1);
  windy.setGust(8, Math.PI / 60);
  for (let i = 0; i < 240; i++) {
    plain.step();
    windy.step();
    control.step();
    assert.ok(windy.state[1] >= 0 && windy.state.every(Number.isFinite));
    assert.deepEqual(plain.state, control.state);
    assert.deepEqual(plain.telemetry, control.telemetry);
  }
});

test('quadrature lateral gust affects simulated airspeed, Mach and pressure at fixed phases', () => {
  const flight = windScenario();
  const lateralAmplitude = 6;
  const verticalAmplitude = 3;
  const omega = Math.PI / 60;
  flight.setGust(verticalAmplitude, omega, lateralAmplitude);

  for (let tick = 0; tick <= 120; tick++) {
    flight.step();
    if (tick % 30 !== 0) continue;
    const [, altitude, , vx, vy, vz] = flight.state;
    const horizontal = lateralAmplitude * Math.cos(tick * omega) / Math.sqrt(2);
    const vertical = verticalAmplitude * Math.sin(tick * omega);
    const expectedSpeed = Math.hypot(vx - (5 + horizontal), vy - (-1 + vertical), vz - (4 + horizontal));
    const [, , density, soundSpeed] = flight.atmo.sampleAtmosphere(altitude);
    assert.ok(Math.abs(flight.telemetry[1] - expectedSpeed) < 1e-9, 'airspeed at tick ' + tick);
    assert.ok(Math.abs(flight.telemetry[2] - expectedSpeed / soundSpeed) < 1e-12);
    assert.ok(Math.abs(flight.telemetry[3] - 0.5 * density * expectedSpeed ** 2) < 1e-8);
  }
});

test('lateral gust changes simulated motion and reproduces the same flight at fixed ticks', () => {
  const replay = (amplitude) => {
    const flight = windScenario();
    flight.setGust(3, Math.PI / 60, amplitude);
    const checkpoints = [];
    for (let tick = 1; tick <= 1200; tick++) {
      flight.step();
      if (tick % 120 === 0) {
        checkpoints.push({ state: [...flight.state], fixed: [...flight.fixedState], telemetry: [...flight.telemetry] });
      }
    }
    return checkpoints;
  };
  const withGust = replay(6);
  const control = replay(0);
  assert.deepEqual(withGust, replay(6));
  assert.deepEqual(control, replay(Infinity), 'nonfinite lateral input is disabled');
  assert.ok(Math.abs(withGust[0].state[3] - control[0].state[3]) > 1e-5, 'east velocity responds');
  assert.ok(Math.abs(withGust[0].state[5] - control[0].state[5]) > 1e-5, 'north-plane velocity responds');
});

test('modeled lift is perpendicular to air-relative velocity with the expected magnitude', () => {
  const flight = windScenario();
  const withoutLift = new Float64Array(13);
  const withLift = new Float64Array(13);
  const coefficient = 0.4;

  for (const relativeVelocity of [[125, 16, -35], [80, -21, 45], [0, 45, 0]]) {
    const [east, up, northPlane] = relativeVelocity;
    flight.state.set([east + 5, up - 1, northPlane + 4], 3);
    flight.setCl0(0);
    flight._evalDerivative(flight.state, withoutLift);
    flight.setCl0(coefficient);
    flight._evalDerivative(flight.state, withLift);
    const forceDelta = [3, 4, 5].map(i => (withLift[i] - withoutLift[i]) * flight.mass);
    const speed = Math.hypot(...relativeVelocity);
    const flow = relativeVelocity.map(component => component / speed);
    // Lift is the component normal to the flow. Changing Cl also changes induced drag.
    const parallelForce = forceDelta.reduce((sum, component, i) => sum + component * flow[i], 0);
    const lift = forceDelta.map((component, i) => component - parallelForce * flow[i]);
    const magnitude = Math.hypot(...lift);
    if (east === 0 && northPlane === 0) {
      assert.ok(magnitude < 1e-8, 'vertical flow has no preferred up-projected lift axis');
      continue;
    }
    const [, , density] = flight.atmo.sampleAtmosphere(flight.state[1]);
    assert.ok(lift[1] > 0, 'positive lift coefficient biases upward');
    assert.ok(Math.abs(magnitude - 0.5 * density * speed ** 2 * flight.refArea * coefficient) < 1e-8);
  }
});
test('induced drag opposes flight and follows the square of the signed lift coefficient', () => {
  const flight = windScenario();
  const velocity = [80, 20, -40];
  flight.state.set([85, 19, -36], 3);
  const derivative = new Float64Array(13);
  flight._evalDerivative(flight.state, derivative);
  const reference = derivative.slice(3, 6);
  const speed = Math.hypot(...velocity);
  const [, , density] = flight.atmo.sampleAtmosphere(flight.state[1]);
  const pressureArea = 0.5 * density * speed ** 2 * flight.refArea;
  const airfoilFactor = 1 / (Math.PI * flight.aspectRatio * flight.oswaldE);

  function measuredDrag(coefficient) {
    flight.setCl0(coefficient);
    flight._evalDerivative(flight.state, derivative);
    return -velocity.reduce((sum, component, i) =>
      sum + component * (derivative[i + 3] - reference[i]), 0) * flight.mass / speed;
  }

  for (const coefficient of [0.25, -0.25, 0.5, -0.5]) {
    const expected = pressureArea * airfoilFactor * coefficient ** 2;
    assert.ok(Math.abs(measuredDrag(coefficient) - expected) < 1e-8, 'default polar, Cl=' + coefficient);
  }

  flight.setInducedDrag(0.1);
  assert.ok(Math.abs(measuredDrag(0.5) - pressureArea * 0.1 * 0.5 ** 2) < 1e-8);
  for (const invalid of [-0.1, NaN, Infinity]) {
    flight.setInducedDrag(invalid);
    assert.ok(Math.abs(measuredDrag(0.5) - pressureArea * airfoilFactor * 0.5 ** 2) < 1e-8);
  }
});

test('flight-path slope changes signed lift and clips the coefficient in the fictional model', () => {
  const flight = windScenario();
  const reference = new Float64Array(13);
  const response = new Float64Array(13);
  const [, , density] = flight.atmo.sampleAtmosphere(flight.state[1]);
  for (const vertical of [-30, 0, 30]) {
    flight.state.set([105, vertical - 1, 4], 3);
    const speed = Math.hypot(100, vertical);
    const liftNormal = [-vertical / speed, 100 / speed];
    for (const slope of [2, 100, Infinity]) {
      flight.setCla(0);
      flight._evalDerivative(flight.state, reference);
      flight.setCla(slope);
      flight._evalDerivative(flight.state, response);
      const lift = ((response[3] - reference[3]) * liftNormal[0]
        + (response[4] - reference[4]) * liftNormal[1]) * flight.mass;
      const raw = Number.isFinite(slope) ? slope * Math.atan2(vertical, 100) : 0;
      const expected = 0.5 * density * speed ** 2 * flight.refArea * Math.max(-2.5, Math.min(2.5, raw));
      assert.ok(Math.abs(lift - expected) < 1e-8, 'vertical=' + vertical + ', slope=' + slope);
    }
  }
});

test('simulated polar replay preserves float state, fixed state and telemetry at every tick', () => {
  const configured = () => {
    const flight = windScenario();
    flight.setCl0(0.3);
    flight.setCla(1.25);
    flight.setInducedDrag(0.09);
    flight.setGust(2, Math.PI / 60, 3);
    return flight;
  };
  const first = configured();
  const replay = configured();
  const reference = configured();
  reference.setInducedDrag(0);
  for (let tick = 0; tick < 1200; tick++) {
    first.step();
    replay.step();
    reference.step();
    assert.deepEqual(first.state, replay.state, 'float state at tick ' + tick);
    assert.deepEqual(first.fixedState, replay.fixedState, 'fixed state at tick ' + tick);
    assert.deepEqual(first.telemetry, replay.telemetry, 'telemetry at tick ' + tick);
    assert.ok(first.state.every(Number.isFinite));
  }
  assert.notDeepEqual(first.fixedState, reference.fixedState, 'custom polar affects the trajectory');
});

// These checks exercise the fictional world-axis side-force approximation.
// A body-relative sideslip model would also need to use aircraft attitude.
test('v5.0 simulated side force is horizontal, normal to flow and bounded', () => {
  const flight = windScenario();
  const baseline = new Float64Array(13);
  const response = new Float64Array(13);
  const [, , density] = flight.atmo.sampleAtmosphere(flight.state[1]);

  for (const [east, up, north] of [[80, 20, -40], [-80, 20, -40], [0, 20, -40], [0, 20, 0], [0, 0, 0]]) {
    flight.state.set([east + 5, up - 1, north + 4], 3);
    flight.setCyBeta(0);
    flight._evalDerivative(flight.state, baseline);
    const horiz = Math.hypot(east, north);
    for (const slope of [2, -2, 100, Infinity]) {
      flight.setCyBeta(slope);
      flight._evalDerivative(flight.state, response);
      const force = [3, 4, 5].map(i => (response[i] - baseline[i]) * flight.mass);
      const beta = horiz > 0 ? Math.atan2(east, horiz) : 0;
      const cy = Number.isFinite(slope) ? Math.max(-1.5, Math.min(1.5, slope * beta)) : 0;
      const side = 0.5 * density * (east ** 2 + up ** 2 + north ** 2) * flight.refArea * cy;
      assert.ok(force.every(Number.isFinite));
      assert.ok(Math.abs(force[1]) < 1e-8, 'no vertical force');
      assert.ok(Math.abs(force[0] * east + force[2] * north) < 1e-6, 'normal to airflow');
      assert.ok(Math.abs(force[0] - (horiz ? -north / horiz * side : 0)) < 1e-8);
      assert.ok(Math.abs(force[2] - (horiz ? east / horiz * side : 0)) < 1e-8);
    }
  }
  flight.setCyBeta(5.1);
  assert.ok(flight.validate().includes('cyBeta extreme'));
});

test('v5.0 simulated side force responds to wind and repeats at every tick', () => {
  const configured = (slope) => {
    const flight = windScenario();
    flight.setCyBeta(slope);
    flight.setWindShear(0.006, 0.002, -0.004);
    flight.setGust(3, Math.PI / 60, 3);
    flight.setCl0(0.3);
    return flight;
  };
  const first = configured(2);
  const replay = configured(2);
  const disabled = configured(0);
  const invalid = configured(NaN);
  for (let tick = 1; tick <= 1200; tick++) {
    for (const flight of [first, replay, disabled, invalid]) flight.step();
    for (const key of ['state', 'fixedState', 'telemetry']) {
      assert.deepEqual(first[key], replay[key], key + ' at ' + tick);
      assert.deepEqual(disabled[key], invalid[key], key + ' at ' + tick);
    }
    assert.ok(first.state.every(Number.isFinite));
  }
  assert.notDeepEqual(first.fixedState, disabled.fixedState);
});

// v5.1 fictional Euler-like moment approximation. This is not a calibrated
// aircraft stability model: alpha and beta use world-relative flow, not attitude.
test('v5.1 simulated pitch and yaw moment response is bounded and isolated', () => {
  const flight = windScenario();
  assert.equal(flight.cmAlpha, 0);
  assert.equal(flight.cnBeta, 0);
  const baseline = new Float64Array(13), changed = new Float64Array(13);
  const [, , density] = flight.atmo.sampleAtmosphere(flight.state[1]);
  const clamp = x => Math.max(-1, Math.min(1, x));
  for (const relative of [[100, 20, -50], [-100, -20, -50], [0, 25, 0], [0, 0, 0]]) {
    const [east, up, north] = relative;
    flight.state.set([east + 5, up - 1, north + 4], 3);
    flight.setCmAlpha(0); flight.setCnBeta(0);
    flight._evalDerivative(flight.state, baseline);
    const speed = Math.hypot(...relative), horizontal = Math.hypot(east, north);
    const alpha = speed > 1e-5 ? Math.atan2(up, horizontal) : 0;
    const beta = speed > 1e-5 ? Math.atan2(east, Math.max(horizontal, 1e-5)) : 0;
    const q = 0.5 * density * speed ** 2;
    for (const [pitch, yaw] of [[-1, 0], [0, 1], [-3, 3], [100, -100], [Infinity, NaN]]) {
      flight.setCmAlpha(pitch); flight.setCnBeta(yaw);
      flight._evalDerivative(flight.state, changed);
      assert.deepEqual(changed.slice(0, 10), baseline.slice(0, 10), 'moment does not directly change linear force or initial quaternion derivative');
      const expectedPitch = q > 1e-3 ? q * flight.refArea * flight.refChord * clamp((Number.isFinite(pitch) ? pitch : 0) * alpha) * flight.invInertia[0] : 0;
      const expectedYaw = q > 1e-3 ? q * flight.refArea * flight.refSpan * clamp((Number.isFinite(yaw) ? yaw : 0) * beta) * flight.invInertia[1] : 0;
      assert.ok(Math.abs(changed[10] - baseline[10] - expectedPitch) < 1e-9, 'pitch response');
      assert.ok(Math.abs(changed[11] - baseline[11] - expectedYaw) < 1e-9, 'yaw response');
      assert.equal(changed[12], baseline[12]);
      assert.ok(changed.every(Number.isFinite));
    }
  }
  flight.setCmAlpha(5.1); flight.setCnBeta(-5.1);
  assert.ok(flight.validate().includes('cmAlpha extreme'));
  assert.ok(flight.validate().includes('cnBeta extreme'));
});

test('v5.1 simulated opt-in moment replay preserves normalized attitude and disabled defaults', () => {
  const configured = (pitch, yaw) => {
    const flight = windScenario();
    flight.setCmAlpha(pitch); flight.setCnBeta(yaw);
    flight.setWindShear(0.006, 0.002, -0.004);
    flight.setGust(3, Math.PI / 60, 3);
    flight.setCl0(0.3);
    return flight;
  };
  const first = configured(-0.12, 0.09), replay = configured(-0.12, 0.09);
  const disabled = configured(0, 0), invalid = configured(NaN, Infinity);
  for (let tick = 1; tick <= 1200; tick++) {
    for (const flight of [first, replay, disabled, invalid]) flight.step();
    for (const key of ['state', 'fixedState', 'telemetry']) {
      assert.deepEqual(first[key], replay[key], key + ' at ' + tick);
      assert.deepEqual(disabled[key], invalid[key], key + ' at ' + tick);
    }
    assert.ok(first.state.every(Number.isFinite));
    assert.ok(Math.abs(Math.hypot(...first.state.slice(6, 10)) - 1) < 1e-9);
  }
  assert.notDeepEqual(first.state.slice(6, 13), disabled.state.slice(6, 13));
});

test('v5.2 fictional roll response follows signed east airflow and clips the coefficient', () => {
  const c = new A.HyperAerospaceCore();
  c.state[1] = 2000;
  const initial = new Float64Array(13), result = new Float64Array(13);
  const [, , density] = c.atmo.sampleAtmosphere(c.state[1]);
  for (const east of [-80, 0, 80]) {
    c.state.set([east, 0, 60], 3);
    c.setClBeta(0);
    c._evalDerivative(c.state, initial);
    for (const slope of [0.2, -0.2, 100, NaN]) {
      c.setClBeta(slope);
      c._evalDerivative(c.state, result);
      const speed = Math.hypot(east, 60);
      const beta = Math.atan2(east, speed);
      const coefficient = Math.max(-1, Math.min(1, (Number.isFinite(slope) ? slope : 0) * beta));
      const expected = 0.5 * density * speed ** 2 * c.refArea * c.refSpan * coefficient * c.invInertia[2];
      assert.deepEqual(result.slice(0, 12), initial.slice(0, 12));
      assert.ok(Math.abs(result[12] - initial[12] - expected) < 1e-9);
    }
  }
});

test('v5.3 fictional rate damping opposes each rotation independently and is bounded', () => {
  const c = new A.HyperAerospaceCore();
  c.state[1] = 2000;
  const before = new Float64Array(13), after = new Float64Array(13);
  const [, , density] = c.atmo.sampleAtmosphere(c.state[1]);
  const lengths = [c.refChord, c.refSpan, c.refSpan];
  for (const speed of [0, 40, 120]) {
    c.state[5] = speed;
    for (const axis of [0, 1, 2]) {
      for (const rate of [-0.4, 0.4]) {
        c.state.fill(0, 10, 13);
        c.state[10 + axis] = rate;
        c.setDamping(0, 0, 0);
        c._evalDerivative(c.state, before);
        for (const gain of [-0.6, -1000, NaN]) {
          // Setter order is roll, pitch, yaw. State order is pitch, yaw, roll.
          const gains = [0, 0, 0];
          gains[(axis + 1) % 3] = gain;
          c.setDamping(...gains);
          c._evalDerivative(c.state, after);
          const qBar = 0.5 * density * speed ** 2;
          const coefficient = (Number.isFinite(gain) ? gain : 0) * rate * lengths[axis] / (2 * Math.max(speed, 1));
          const expected = qBar * c.refArea * lengths[axis] * Math.max(-1, Math.min(1, coefficient)) * c.invInertia[axis];
          for (let i = 0; i < after.length; i++) {
            const delta = i === 10 + axis ? expected : 0;
            assert.ok(Math.abs(after[i] - before[i] - delta) < 1e-9, 'rate response only on configured axis');
          }
          if (speed && Number.isFinite(gain)) assert.ok((after[10 + axis] - before[10 + axis]) * rate < 0);
        }
      }
    }
  }
});

test('v5.3 fictional roll and damping replay is deterministic and opt-in', () => {
  const configure = (roll, damping) => {
    const c = windScenario();
    c.state.set([0.15, -0.12, 0.2], 10);
    c.setClBeta(roll);
    c.setDamping(...damping);
    c.setGust(3, Math.PI / 60, 2);
    return c;
  };
  const enabled = configure(-0.12, [-0.3, -0.4, -0.2]);
  const replay = configure(-0.12, [-0.3, -0.4, -0.2]);
  const disabled = configure(0, [0, 0, 0]);
  const invalid = configure(NaN, [NaN, Infinity, -Infinity]);
  for (let tick = 1; tick <= 1200; tick++) {
    for (const c of [enabled, replay, disabled, invalid]) c.step();
    for (const key of ['state', 'fixedState', 'telemetry']) {
      assert.deepEqual(enabled[key], replay[key], key + ' at ' + tick);
      assert.deepEqual(disabled[key], invalid[key], key + ' at ' + tick);
    }
    assert.ok(enabled.state.every(Number.isFinite));
    assert.ok(Math.abs(Math.hypot(...enabled.state.slice(6, 10)) - 1) < 1e-9);
  }
  assert.notDeepEqual(enabled.state.slice(6, 13), disabled.state.slice(6, 13));
});
